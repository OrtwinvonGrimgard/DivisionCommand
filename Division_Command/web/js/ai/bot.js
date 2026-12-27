/**
 * Bots: „Schloter“ (gewichteter Zufall) und „Test“ (Brett- und Handbewertung).
 *
 * t254: Der Test-Bot ordnet seinen Zug in Stufen (dringende Neutralisierung, Ausrüstung und
 * starke Fähigkeiten, Angriffe mit Vernichtung, übrige Ausspielungen, Rest), findet aktivierbare
 * Fähigkeiten eigener Karten, bewertet lageabhängige Soforteinsätze durch Vorausschau auf einer
 * Kopie (nur `dispatch`, keine nachgebauten Regeln) und prüft jede gewählte Aktion vorab.
 * Doku: docs/balance/BOT_KI_T254.md.
 *
 * Einziger erlaubter Regelzugriff ist `engine.listActions` / `engine.dispatch`
 * bzw. `Bot.step(engine, playerId)`. Keine eigenen Regeln.
 * Export: `window.DCBot`.
 */
(function (global) {
  'use strict';

  var DIFFICULTIES = {
    rekrut: {
      label: 'Rekrut',
      hint: 'Einsteiger: einfachere Bewertung, seltener Flanken- und Stellungswechsel.',
      aggression: 35,
      tiered: 0,
      lookahead: 0,
      vpLook: 0,
      kwMove: 0,
      flankWeight: 0.35,
      reactionSkill: 0.35,
      mistakeNoise: 10,
      holdAp: 0,
      probe: 1
    },
    veteran: {
      label: 'Veteran',
      hint: 'Standard: bespielt alle drei Abschnitte (L/C/R), nutzt Stellungswechsel und Reaktionen.',
      aggression: 45,
      tiered: 1,
      lookahead: 1,
      vpLook: 1,
      kwMove: 2,
      flankWeight: 1.0,
      reactionSkill: 0.85,
      mistakeNoise: 1.0,
      holdAp: 1,
      probe: 1
    },
    generalstab: {
      label: 'Generalstab',
      hint: 'Schwer: schärfste Flanken-, Durchbruch-, Stellungswechsel- und Bedrohungsbewertung.',
      aggression: 58,
      tiered: 1,
      lookahead: 1,
      vpLook: 1,
      kwMove: 2,
      flankWeight: 1.35,
      reactionSkill: 1.0,
      mistakeNoise: 0.1,
      holdAp: 1,
      probe: 1
    }
  };

  var DEFAULTS = {
    playChance: 75,
    instantChance: 30,
    delayMs: 350,
    model: 'test',
    difficulty: 'veteran',
    aggression: 45,
    allowUnit: 1,
    allowSupport: 1,
    allowEquip: 1,
    allowInstant: 1,
    allowAttack: 1,
    holdAp: 1,
    // t254: Zugreihenfolge in Stufen (1) statt „erst alles ausspielen“ (0).
    tiered: 1,
    // t254: Sonder-Soforteinsätze und Fähigkeiten auf einer Kopie durchspielen und bewerten.
    lookahead: 1,
    // t254: gewählte Aktion vorher auf einer Kopie prüfen; scheitert sie, die nächstbeste nehmen.
    probe: 1,
    // t254: Bewertungspunkte, die ein AP in der Vorausschau kostet.
    apWeight: 4,
    // t254: Angriffe auf einer Kopie ausführen und Siegpunkt-Gewinne (Doktrinziele, Durchbruch) einpreisen.
    vpLook: 1,
    // v0.736: Stellungswechsel standardmäßig aktiv (2 auf Veteran/Generalstab: Durchbruch blockieren & Flanken besetzen; 0 auf Rekrut).
    kwMove: 2,
    // v0.736: Flanken-Gewichtung, Reaktionsgüte und Bewertungsrauschen je Schwierigkeitsstufe.
    flankWeight: 1.0,
    reactionSkill: 0.85,
    mistakeNoise: 1.0
  };

  var cfg = {};
  Object.keys(DEFAULTS).forEach(function (k) { cfg[k] = DEFAULTS[k]; });

  /** v0.736: Letzte Bewegungen je Partie-Zustand (Schleifenschutz ohne State-Mutation). */
  var moveHistory = typeof WeakMap === 'function' ? new WeakMap() : null;
  function getMoveHist(engine) {
    if (!moveHistory || !engine || !engine.state) return null;
    var h = moveHistory.get(engine.state);
    if (!h) { h = {}; moveHistory.set(engine.state, h); }
    return h;
  }
  function recordMove(engine, uid, fromSec, toSec) {
    var h = getMoveHist(engine);
    if (!h || !uid || !fromSec || !toSec) return;
    h[uid] = { from: fromSec, to: toSec, turn: Number(engine.state.turn || 0) };
  }
  function isReverseMoveLoop(engine, uid, fromSec, toSec) {
    var h = getMoveHist(engine);
    if (!h || !uid || !h[uid]) return false;
    var prev = h[uid];
    var curTurn = Number((engine.state && engine.state.turn) || 0);
    return prev.from === toSec && prev.to === fromSec && (curTurn - prev.turn) <= 2;
  }

  /**
   * Zufälliges Element oder null.
   * @param {Array} arr
   * @returns {*}
   */
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /**
   * Ganzzahl aus der Bot-Konfiguration, begrenzt auf [min, max].
   * @param {string} key
   * @param {number} min
   * @param {number} max
   * @param {number} fallback
   * @returns {number}
   */
  function n(key, min, max, fallback) {
    var v = Number(cfg[key]);
    if (!isFinite(v)) v = fallback;
    return Math.max(min, Math.min(max, v));
  }

  /**
   * Katalogdefinition einer Hand- oder Feldkarte.
   * @param {object} engine
   * @param {object} card
   * @returns {object|null}
   */
  function defOf(engine, card) {
    try { return engine.defOf(card); } catch (e) { return {}; }
  }

  /**
   * Effektcodes der Definition.
   * @param {object} d
   * @returns {string[]}
   */
  function codes(d) {
    return ((d && d.effects) || []).map(function (x) { return x.code; });
  }

  /**
   * True, wenn die Definition den Effektcode besitzt.
   * @param {object} d
   * @param {string} code
   * @returns {boolean}
   */
  function hasCode(d, code) {
    return codes(d).indexOf(code) >= 0;
  }

  /* ------------------------------------------------------------------
   * t254: Vorausschau auf einer Kopie der Partie.
   * Der Bot rechnet keine Regeln nach: er spielt eine legale Aktion auf
   * einer tiefen Kopie über `dispatch` durch und bewertet das Brett danach.
   * ------------------------------------------------------------------ */

  /** Soforteinsätze, deren Wert stark von der Lage abhängt (Vorausschau statt Pauschalwert). */
  var LOOK_CODES = ['MASS_DEPLOY', 'EMPTY_STREETS', 'COMMAND_ATTACK', 'LAST_STAND', 'MOBILIZE_INF'];

  /** Effektcodes, hinter denen eine aktivierbare Fähigkeit stehen kann (Einheit, Unterstützung, Ausrüstung). */
  var ABILITY_CODES = ['FIRE_MISSION', 'DRONE_STRIKE', 'FEINT', 'HOSPITAL', 'REATTACK', 'SCOUT_DECK',
    'FETCH_EQUIP', 'SAT_PEEK', 'FOG_TOKEN', 'VERSCHIEBEN', 'JAM_DRONE', 'HIJACK_DRONE', 'TACTIC_DISCOUNT',
    'NEST_BED', 'REVEAL_STRIKE', 'AUFKLAERUNG', 'EQUIP_ONCE_PAIN_ATK', 'EQUIP_ONCE_DRAW_PAIN',
    'TACTICAL_INTERDICT', 'TACTICAL_COVER', 'NML_ABILITY'];

  /** t285: Grundset-Fähigkeiten, die eine Unterstützung mehrfach tragen kann (Auswahl über `ability`). */
  var MULTI_CODES = ['FIRE_MISSION', 'DRONE_STRIKE', 'FEINT', 'HOSPITAL', 'REATTACK', 'SCOUT_DECK', 'FETCH_EQUIP', 'SAT_PEEK'];

  /** Rekursionssperre: in der Vorausschau keine weitere Vorausschau und keine Probe. */
  var depth = 0;

  /**
   * True, wenn die Definition einen der Codes trägt.
   * @param {object} d
   * @param {string[]} list
   * @returns {boolean}
   */
  function hasAny(d, list) {
    return codes(d).some(function (c) { return list.indexOf(c) >= 0; });
  }

  /**
   * True, wenn die ausliegende Karte (oder eine angehängte Ausrüstung) eine Fähigkeit haben kann.
   * @param {object} engine
   * @param {object} inst
   * @returns {boolean}
   */
  function mayHaveAbility(engine, inst) {
    if (!inst || inst.facedown) return false;
    if (hasAny(defOf(engine, inst), ABILITY_CODES)) return true;
    return (inst.attachments || []).some(function (eq) { return hasAny(defOf(engine, eq), ABILITY_CODES); });
  }

  /**
   * Aktuelle Werte einer Instanz (Auren eingerechnet, wenn die Engine sie liefert).
   * @param {object} engine
   * @param {object} inst
   * @returns {{atk: number, def: number}}
   */
  function statsOf(engine, inst) {
    var d = defOf(engine, inst);
    var atk = inst.atk != null ? inst.atk : (Number(d.atk) || 0);
    var dv = inst.def != null ? inst.def : (Number(d.def) || 0);
    try {
      if (engine.currentAtkDef) {
        var c = engine.currentAtkDef(inst);
        if (c && isFinite(c.atk)) atk = c.atk;
        if (c && isFinite(c.def)) dv = c.def;
      }
    } catch (e) { /* Werte aus der Instanz genügen */ }
    return { atk: Number(atk) || 0, def: Number(dv) || 0 };
  }

  /**
   * Grober Materialwert einer Seite: Front, Unterstützung, Hand, Siegpunkte.
   * @param {object} engine
   * @param {object} p Spieler
   * @returns {number}
   */
  function sideValue(engine, p) {
    var v = 0;
    engine.frontList(p).forEach(function (l) {
      var st = statsOf(engine, l.inst);
      v += 8 + st.atk * 3 + Math.max(0, st.def) * 2;
      // „Der Letzte der steht“: fällt sie, bekommt der Gegner 1 SP.
      if (l.inst.flags && l.inst.flags.letzterDerSteht) v -= 14;
    });
    (p.support || []).forEach(function (s) { if (s) v += 7; });
    v += (p.hand || []).length * 3;
    v += (Number(p.vp) || 0) * 30;
    return v;
  }

  /**
   * Brettbewertung aus Sicht von `pid` (eigener minus gegnerischer Wert, Sieg/Niederlage dominiert).
   * @param {object} engine
   * @param {number} pid
   * @returns {number}
   */
  function evalBoard(engine, pid) {
    var st = engine.state;
    if (st && st.winner != null) return st.winner === pid ? 1e4 : (st.winner === null ? 0 : -1e4);
    return sideValue(engine, engine.player(pid)) - sideValue(engine, engine.opponent(pid));
  }

  /**
   * Tiefe Kopie der Partie für Proben. Gleicher Prototyp, eigener Zustand, eigener Zufall,
   * stumme Ereignisse; der echte Spielstand und sein Zufallsstrom bleiben unberührt.
   * @param {object} engine
   * @returns {object}
   */
  function cloneEngine(engine) {
    var c = Object.create(Object.getPrototypeOf(engine));
    // t256: Keine eigenen Funktions-Properties übernehmen. Die Oberfläche hängt Hooks als
    // eigenes `dispatch` an (Playtest-Logger, LAN). Kopiert, liefen Proben über den an die
    // ECHTE Engine gebundenen Hook: der Bot veränderte den echten Stand, und der Logger rief
    // bei jeder Probe erneut DCBot.step auf (Rekursion → Browser hing beim Ausspielen).
    Object.keys(engine).forEach(function (k) {
      if (typeof engine[k] === 'function') return;
      if (k === '_playLogHooked' || k === '_dcNetHooked') return;
      c[k] = engine[k];
    });
    c.state = JSON.parse(JSON.stringify(engine.state));
    c.state._muteEvents = true;
    c.log = [];
    var s = (((engine.state && engine.state.seq) || 1) * 2654435761) >>> 0 || 1;
    c.rand = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    return c;
  }

  /**
   * Prüft eine Aktion auf einer Kopie. Ändert den echten Stand nicht.
   * @param {object} engine
   * @param {object} act
   * @returns {boolean} true, wenn `dispatch` die Aktion annimmt
   */
  function probeOk(engine, act) {
    try {
      var c = cloneEngine(engine);
      var r = c.dispatch(act);
      return !!(r && r.ok);
    } catch (e) { return false; }
  }


  /**
   * t254: Siegpunkt-Saldo einer Aktion (eigene minus gegnerische SP-Änderung) auf einer Kopie.
   * Erfasst Doktrinziele, Elite-Abschüsse, Durchbruch und den SP aus „Der Letzte der steht“ ohne eigene Regeln.
   * @param {object} engine
   * @param {number} pid
   * @param {object} act
   * @returns {number|null} null, wenn `dispatch` die Aktion ablehnt
   */
  function vpSwing(engine, pid, act) {
    try {
      var c = cloneEngine(engine);
      var me0 = Number(engine.player(pid).vp) || 0, op0 = Number(engine.opponent(pid).vp) || 0;
      var r = c.dispatch(act);
      if (!r || !r.ok) return null;
      if (c.state.winner === pid) return 10;
      var d = (Number(c.player(pid).vp) || 0) - me0 - ((Number(c.opponent(pid).vp) || 0) - op0);
      if (c.state.winner != null && c.state.winner !== pid) d -= 10;
      return d;
    } catch (e) { return null; }
  }

  /**
   * Spielt `act` auf einer Kopie und löst eigene Folgewahlen mit dem Bot selbst auf.
   * @param {object} engine
   * @param {number} pid
   * @param {object} act
   * @returns {{ok: boolean, delta?: number, apSpent?: number}}
   */
  function lookahead(engine, pid, act) {
    if (depth > 0) return { ok: false };
    var before = evalBoard(engine, pid);
    var ap0 = engine.player(pid).ap;
    depth++;
    try {
      var c = cloneEngine(engine);
      var r = c.dispatch(act);
      if (!r || !r.ok) return { ok: false };
      var steps = 0;
      while (c.state.winner == null && c.state.pending && c.state.pending.player === pid && steps++ < 40) {
        var a = stepTest(c, pid, {});
        if (!a || a.type === 'END_TURN') break;
        if (a.player == null) a.player = pid;
        var r2 = c.dispatch(a);
        if (!r2 || !r2.ok) { try { c.dispatch({ type: 'CANCEL_PENDING', player: pid }); } catch (e2) { /* egal */ } break; }
      }
      return { ok: true, delta: evalBoard(c, pid) - before, apSpent: ap0 - c.player(pid).ap };
    } catch (e) {
      return { ok: false };
    } finally {
      depth--;
    }
  }

  /**
   * Vorausschau-Ergebnis in die Bewertungsskala von `scorePlay` übersetzen.
   * Eine 2/3-Einheit für 2 AP liegt dort bei etwa 30 Punkten.
   * @param {{delta: number, apSpent: number}} la
   * @returns {number}
   */
  function lookScore(la) {
    var w = n('apWeight', 0, 20, 4);
    return 10 + 1.4 * la.delta - w * Math.max(0, la.apSpent);
  }

  /**
   * Anzahl eigener Fronteinheiten.
   * @param {object} engine
   * @param {number} pid
   * @returns {number}
   */
  function frontCount(engine, pid) {
    var p = engine.player(pid);
    return engine.frontList(p).length;
  }

  /**
   * Anzahl leerer eigener Frontstellungen.
   * @param {object} engine
   * @param {number} pid
   * @returns {number}
   */
  function emptyFront(engine, pid) {
    return 9 - frontCount(engine, pid);
  }

  /**
   * Grobe Bedrohungsschätzung (gegnerische Frontstärke).
   * @param {object} engine
   * @param {number} pid
   * @returns {number}
   */
  function threat(engine, pid) {
    var opp = engine.opponent(pid);
    var t = 0;
    engine.frontList(opp).forEach(function (l) {
      var d = defOf(engine, l.inst);
      t += (Number(d.atk) || 0) + (Number(d.def) || 0) * 0.4;
    });
    return t;
  }

  /**
   * Wie sehr der Bot noch Einheiten nachlegen sollte.
   * @param {object} engine
   * @param {number} pid
   * @returns {number}
   */
  function reserveNeed(engine, pid) {
    var p = engine.player(pid);
    var need = 1;
    p.hand.forEach(function (c) {
      var d = defOf(engine, c);
      if (d.typ !== 'Soforteinsatz') return;
      if (hasCode(d, 'CANCEL_AIR_DAMAGE') || hasCode(d, 'PAUSE_UNIT') || hasCode(d, 'AMMO_COOK') ||
        (hasCode(d, 'LAY_MINE') && bestNmlScore(engine, pid, { token: 'dc_tok_minenfeld', side: 'own' }) > 0)) need = Math.max(need, 1);
    });
    return need;
  }


  /**
   * t254: Schlagwert gegen ein feindliches Ziel bei `dmg` Schaden (Vernichtung zählt am meisten).
   * @param {object} engine
   * @param {object} loc Ziel (findInst)
   * @param {number} dmg
   * @returns {number}
   */
  function hitValue(engine, loc, dmg) {
    var st = statsOf(engine, loc.inst);
    var v = st.atk * 2 + 2;
    if (dmg >= st.def) v += 20 + st.atk * 2 + Math.min(st.def, 6);
    else v += Math.max(0, 6 - (st.def - dmg) * 2);
    if (loc.inst.facedown) v += 3;
    if (loc.zone === 'support') v += 4;
    return v;
  }

  /**
   * t254: Antworten auf Wahlfenster mit eigener Logik (Überlebende, befohlene Angriffe, Schadensziele).
   * Liefert null, wenn die allgemeine Bewertung greifen soll.
   * @param {object} engine
   * @param {number} pid
   * @param {object} act
   * @param {object} pend
   * @returns {number|null}
   */
  function scorePendingKind(engine, pid, act, pend) {
    if (!pend || act.confirm || !act.target) return null;
    // Deck-Suchen (Mobilisierung, Einsame Gassen): stärkste Einheiten aus dem Pool nehmen.
    var poolCard = (pend.pool || []).find(function (c) { return c && typeof c === 'object' && c.uid === act.target; });
    if (poolCard) {
      var pd = defOf(engine, poolCard);
      return 10 + (Number(pd.atk) || 0) * 3 + (Number(pd.def) || 0) * 2;
    }
    var loc = engine.findInst(act.target);
    if (!loc) return null;
    var mine = loc.player && loc.player.id === pid;
    var st = statsOf(engine, loc.inst);
    if (pend.kind === 'last-stand' && mine) {
      // Überlebende: stärkste Einheit, Elite bevorzugt.
      var d = defOf(engine, loc.inst);
      return 10 + st.atk * 3 + st.def * 2 + (d.klasse === 'Elite' ? 4 : 0);
    }
    if ((pend.kind === 'command-atk' || pend.kind === 'attack-target') && !mine) {
      var aUid = pend.attackerUid || pend.attacker;
      var aLoc = aUid ? engine.findInst(aUid) : null;
      var dmg = aLoc ? statsOf(engine, aLoc.inst).atk : 0;
      var v = 10 + hitValue(engine, loc, dmg);
      // Gegenschlag einer überlebenden Einheit einpreisen.
      if (aLoc && dmg < st.def) v -= st.atk * 1.2;
      if (act.cost != null && pend.baseCostSpent != null && act.cost > pend.baseCostSpent) v -= (act.cost - pend.baseCostSpent) * 3;
      return v;
    }
    if (pend.kind === 'own-bonus' && mine) {
      // t267: Eigen-Bonus nach Feindziel – Heilung auf die am stärksten beschädigte, ATK auf eine noch angriffsbereite Einheit.
      var fx = pend.effects || [];
      var heal = fx.some(function (e) { return e.code === 'HEAL'; });
      var atkB = fx.reduce(function (s2, e) { return s2 + (Number((e.param || {}).atk) || 0); }, 0);
      var miss = Math.max(0, (loc.inst.defMax || st.def) - (loc.inst.def || 0));
      var ready = !loc.inst.attackUsed && !(loc.inst.flags && (loc.inst.flags.noAttack || loc.inst.flags.exhausted));
      return 10 + (heal ? miss * 3 : 0) + (atkB > 0 ? (ready ? atkB * 3 + st.atk : st.atk * 0.5) : st.atk) + st.def * 0.5;
    }
    if (pend.kind === 'fire-mission' && !mine) {
      return 10 + hitValue(engine, loc, Number(pend.dmg || 3));
    }
    if (pend.kind === 'kw-swap') {
      var fwSwap = n('flankWeight', 0, 2, 1);
      if (act.target === 'kw:none') return 14;
      if (!mine || loc.zone !== 'front') return 0;
      var revLoc = pend.uid ? engine.findInst(pend.uid) : null;
      if (!revLoc || revLoc.zone !== 'front') return 10;
      var scSwap = sectionStats(engine, pid);
      var revSt = statsOf(engine, revLoc.inst);
      var hidSt = statsOf(engine, loc.inst);
      var revDef = defOf(engine, revLoc.inst);
      var swapScore = 10;
      // Aus Giftgas/Minenfeld auf ein sauberes Feld tauschen
      if (isFootDef(revDef)) {
        var gasA = !!(engine.nmlAir && engine.nmlAir(revLoc.player, revLoc.section, revLoc.row) && engine.nmlAir(revLoc.player, revLoc.section, revLoc.row).flags && engine.nmlAir(revLoc.player, revLoc.section, revLoc.row).flags.type === 'giftgas');
        var gasB = !!(engine.nmlAir && engine.nmlAir(loc.player, loc.section, loc.row) && engine.nmlAir(loc.player, loc.section, loc.row).flags && engine.nmlAir(loc.player, loc.section, loc.row).flags.type === 'giftgas');
        if (gasA && !gasB) swapScore += 18;
        if (gasB && !gasA) swapScore -= 18;
      }
      // Kampfstarke aufgedeckte Einheit auf einen bedrängten Abschnitt bringen
      if (scSwap.foe[loc.section] > scSwap.foe[revLoc.section] && revSt.atk >= Math.max(2, hidSt.atk)) {
        swapScore += ((scSwap.foe[loc.section] - scSwap.foe[revLoc.section]) * 5 + (revSt.atk - hidSt.atk) * 1.5) * fwSwap;
      }
      // Angeschlagene/fragile Einheit aus einem bedrohten Abschnitt in einen ruhigen Abschnitt ziehen
      if (revSt.def <= 2 && scSwap.foe[revLoc.section] > 0 && scSwap.foe[loc.section] === 0) {
        swapScore += 9 * fwSwap;
      }
      return swapScore;
    }
    return null;
  }

  /* Niemandsland: Wert eines Kampfmittels vor einem Feld. Verdeckte gegnerische Einheiten werden nicht eingesehen. */
  var NML_HOSTILE = { stacheldraht: 1, panzersperre: 1, giftgas: 1, leuchtmunition: 1 };
  function tagsOf(d) {
    return [].concat((d && d.tags) || [], String((d && d.klasse) || '').split(','), (d && d.typ) || '').map(function (x) { return String(x).trim().toLowerCase(); });
  }
  function anyTag(d, names) { var t = tagsOf(d); return names.some(function (x) { return t.indexOf(x) >= 0; }); }
  function isArmorDef(d) { return anyTag(d, ['gepanzert', 'kette', 'panzer']); }
  function isVehicleDef(d) { return isArmorDef(d) || anyTag(d, ['rad', 'fahrzeug']); }
  function isFootDef(d) { return anyTag(d, ['infanterie']) && !isArmorDef(d); }
  /**
   * Wie lohnend ist ein Token vor Feld (s, r)? > 0 sinnvoll, < 0 schädlich oder wirkungslos.
   * @param {object} engine
   * @param {number} pid legender Spieler
   * @param {string} s Abschnitt
   * @param {number} r Reihe
   * @param {string} tokenType minenfeld|scheinmine|stacheldraht|panzersperre|giftgas|leuchtmunition|nebel
   * @param {number} [ownerId] Seite des Feldes; Vorgabe: Hindernisse beim Gegner, Minen und Nebel vorne bei sich
   * @returns {number}
   */
  function scoreNmlCell(engine, pid, s, r, tokenType, ownerId) {
    if (ownerId == null) ownerId = NML_HOSTILE[tokenType] ? engine.opponent(pid).id : pid;
    var pl = engine.player(ownerId);
    var u = pl.front[s] && pl.front[s][r];
    if (!u) return -20;
    var own = ownerId === pid;
    var hidden = !own && !!u.facedown;
    var d = hidden ? {} : defOf(engine, u);
    var st = hidden ? { atk: 2, def: 2 } : statsOf(engine, u);
    var air = engine.nmlAir(pl, s, r);
    var airType = (air && air.flags && air.flags.type) || '';
    if (tokenType === airType) return -20;
    if (tokenType === 'minenfeld' || tokenType === 'scheinmine') {
      if (!own) return -20;
      if (!frontCount(engine, engine.opponent(pid).id)) return 1;
      return (tokenType === 'minenfeld' ? 8 : 4) + Math.min(10, (st.atk + st.def) / 2);
    }
    if (tokenType === 'stacheldraht') {
      if (hidden) return 3;
      if (own) return isFootDef(d) ? -6 : -2;
      if (isArmorDef(d)) return -15;
      return isFootDef(d) ? 12 + st.atk * 2 : -8;
    }
    if (tokenType === 'panzersperre') {
      if (own) return isVehicleDef(d) ? -8 : 4;
      if (hidden) return 1;
      return isVehicleDef(d) ? 14 + st.atk * 2 : -8;
    }
    if (tokenType === 'giftgas') {
      if (own) return -30;
      if (hidden) return 2;
      var mask = engine._gasProtected(engine.player(ownerId), u);
      return isFootDef(d) && !mask ? 16 + st.atk + (st.def <= 1 ? 8 : 0) : -20;
    }
    if (tokenType === 'leuchtmunition') {
      var fog = airType === 'nebel' ? 12 : 0;
      if (own) return fog ? fog - 4 : -15;
      var v = (hidden ? 14 : 0) + fog + (!hidden && (hasCode(d, 'RELOCATE_HIDE') || hasCode(d, 'GUERRILLA_HIDE')) ? 8 : 0);
      return v || -10;
    }
    if (tokenType === 'nebel') return own ? 6 + st.atk : -10;
    return 0;
  }
  /** Bestes Zielfeld einer Kampfmittel-Karte (-40, wenn es keines gibt). */
  function bestNmlScore(engine, pid, param) {
    var type = nmlParamType(engine, param);
    return engine._nmlCardTargets(engine.player(pid), param).reduce(function (best, c) {
      return Math.max(best, scoreNmlCell(engine, pid, c.section, c.row, type, c.owner));
    }, -40);
  }
  function nmlParamType(engine, param) {
    if (param.decoy) return 'scheinmine';
    var d = engine.byId[param.token];
    return (d && d.nml && d.nml.type) || '';
  }
  /** Räumung: hoch, wenn danach ein eigener Angriff durch das Feld möglich ist oder die eigene Einheit freikommt. */
  function scoreNmlClear(engine, pid, m) {
    var u = m.player.front[m.section][m.row];
    var type = m.tok.facedown ? 'minenfeld' : (m.tok.flags && m.tok.flags.type);
    if (m.player.id === pid) return u ? 10 : 1;
    if (!u) return 1;
    var ready = frontCount(engine, pid) && engine.frontList(engine.player(pid)).some(function (l) {
      return !l.inst.facedown && !l.inst.attackUsed && engine._canAct(l.inst, pid) &&
        engine.legalAttackTargets(l).some(function (t) { return t.inst.uid === u.uid; });
    });
    if (type === 'minenfeld') return ready ? 24 : 6;
    if (type === 'krater') return ready ? 4 : 0;
    return ready ? 8 : 2;
  }
  /** t388: Wert einer Wahl einer Niemandsland-Fähigkeit (verlegen, räumen, Gas vertreiben). */
  function scoreNmlChoice(engine, pid, c) {
    if (c.op === 'lay') return scoreNmlCell(engine, pid, c.section, c.row, nmlParamType(engine, { token: c.token }), c.owner);
    var owner = engine.player(c.owner);
    if (c.op === 'clear_air') {
      var air = engine._nmlType(engine.nmlAir(owner, c.section, c.row));
      if (air === 'giftgas') return c.owner === pid ? 18 : -10;
      return c.owner === pid ? -4 : 9;
    }
    var tok = engine.nmlGround(owner, c.section, c.row);
    return tok ? scoreNmlClear(engine, pid, { player: owner, section: c.section, row: c.row, tok: tok }) : -10;
  }
  /** t388: Wert eines Abschnitts für eine NML_SECTION-Karte (Summe über die betroffenen Felder). */
  function scoreNmlSection(engine, pid, param, choice) {
    var ownerId = choice.side === 'own' ? pid : 1 - pid;
    var owner = engine.player(ownerId);
    var p = engine.player(pid);
    return engine._nmlSectionFields(p, param, ownerId, choice.section).reduce(function (sum, r) {
      if (param.token) return sum + scoreNmlCell(engine, pid, choice.section, r, nmlParamType(engine, param), ownerId) / 2;
      if (param.clear === 'ground') return sum + scoreNmlChoice(engine, pid, { op: 'clear', owner: ownerId, section: choice.section, row: r }) / 2 + 2;
      var u = owner.front[choice.section][r];
      var gas = engine._nmlType(engine.nmlAir(owner, choice.section, r)) === 'giftgas';
      return sum + (gas ? 10 : 0) + (u.def < (u.defMax || u.def) ? 5 : 0);
    }, 0);
  }
  /** t388: Beste Abschnittswahl einer NML_SECTION-Karte (-40, wenn es keine gibt). */
  function bestNmlSection(engine, pid, param) {
    return engine._nmlSectionChoices(engine.player(pid), param).reduce(function (best, c) {
      return Math.max(best, scoreNmlSection(engine, pid, param, c));
    }, -40);
  }
  /**
   * t388: Aktive Niemandsland-Fähigkeit bewerten. Eine Einheit gibt dafür ihren Angriff auf,
   * deshalb zählt ein möglicher Angriff als Verlust. Rückgabe: Kandidatenzeile oder null.
   */
  function nmlAbilityCandidate(engine, pid, src) {
    var st;
    try { st = engine._nmlAbilityState(pid, src.uid); } catch (e) { return null; }
    var best = st.choices.reduce(function (m, c) { return Math.max(m, scoreNmlChoice(engine, pid, c)); }, -40);
    if (st.loc.zone === 'front' && engine.legalAttackTargets(st.loc).length) best -= 12;
    if (best < 8) return null;
    return { act: src, score: best, tier: best >= 24 ? 3 : 1, probed: true };
  }

  /**
   * Bewertet eine Antwort auf ein offenes `pending`.
   * @param {object} engine
   * @param {number} pid
   * @param {object} act
   * @returns {number}
   */
  function scorePending(engine, pid, act) {
    var s = 1;
    var pend = engine.state && engine.state.pending;
    var special = scorePendingKind(engine, pid, act, pend);
    if (special != null) return special + Math.random() * 0.5;
    if (act.confirm) {
      // Massen/Mobilisierung: erst Einheiten wählen, wenn noch welche offen sind.
      var left = ((pend && pend.choices) || []).some(function (c) {
        return c.target && ((pend.selected || []).indexOf(c.target) < 0);
      });
      if (pend && (pend.kind === 'mass-pick' || pend.kind === 'mob-pick') && left) return -3 + Math.random();
      return 4 + Math.random();
    }
    if (pend && act.target && (pend.kind === 'lay-mine' || pend.kind === 'nml-place' || pend.kind === 'fog-place')) {
      var at = engine.findInst(act.target);
      if (at && at.zone === 'front') {
        var type = pend.kind === 'fog-place' ? 'nebel' : pend.kind === 'lay-mine' ? 'minenfeld' : nmlParamType(engine, pend.param);
        return 40 + scoreNmlCell(engine, pid, at.section, at.row, type, at.player.id) + Math.random() * 0.5;
      }
    }
    if (pend && act.target && (pend.kind === 'nml-ability' || pend.kind === 'nml-section')) {
      var pick = (pend.choices || []).find(function (c) { return c.target === act.target; });
      if (pick) return 40 + (pend.kind === 'nml-ability' ? scoreNmlChoice(engine, pid, pick) : scoreNmlSection(engine, pid, pend.param, pick)) + Math.random() * 0.5;
    }
    if (pend && act.target && pend.kind === 'clear-mine') {
      var hit = engine._nmlClearTargets(engine.player(pid)).find(function (m) { return m.tok.uid === act.target; });
      if (hit) return 40 + scoreNmlClear(engine, pid, hit) + Math.random() * 0.5;
    }
    var loc = act.target ? engine.findInst(act.target) : null;
    if (!loc && act.target && engine.player) {
      var pl = engine.player(pid);
      var handC = (pl.hand || []).find(function (c) { return c.uid === act.target; });
      if (handC) {
        var hd = defOf(engine, handC);
        return 10 + (Number(hd.atk) || 0) + (Number(hd.def) || 0) * 0.5 + Math.random();
      }
    }
    if (act.slot) {
      var deployDef = null;
      if (pend && pend.uid && engine.player) {
        var plD = engine.player(pid);
        var hcD = plD && (plD.hand || []).find(function (c) { return c.uid === pend.uid; });
        if (hcD) deployDef = defOf(engine, hcD);
      }
      var slotNoise = n('flankWeight', 0, 2, 1) <= 0 ? 1 : Math.min(2, n('mistakeNoise', 0, 20, 1) * 0.25);
      return scoreDeploySlot(engine, pid, act.slot, deployDef) + Math.random() * slotNoise;
    }
    if (!loc) return s + Math.random();
    var mine = loc.player && loc.player.id === pid;
    var d = defOf(engine, loc.inst);
    if (mine) {
      s += (Number(d.atk) || 0) + (Number(d.def) || 0) * 0.5;
    } else {
      s += (Number(d.atk) || 0) * 2 + (Number(d.def) || 0);
      if (loc.inst.facedown) s += 6;
      if ((loc.inst.def || 0) <= 3) s += 8;
    }
    return s + Math.random();
  }


  /**
   * t254: True, wenn der Spieler eine Doktrin mit dem Effektcode hat.
   * @param {object} engine
   * @param {object} p
   * @param {string} code
   * @returns {boolean}
   */
  function ownDoctrine(engine, p, code) {
    try { return !!(engine._hasDoctrine && engine._hasDoctrine(p, code)); } catch (e) { return false; }
  }

  /**
   * t254: Anzahl offener gegnerischer Unterstützungskarten mit aktivierbarer Fähigkeit.
   * @param {object} engine
   * @param {number} pid
   * @returns {number}
   */
  function foeActiveSupports(engine, pid) {
    var opp = engine.opponent(pid);
    return (opp.support || []).filter(function (x) { return x && mayHaveAbility(engine, x); }).length;
  }

  /**
   * t254: True, wenn die Blitzkrieg-Sperre gegen den Gegner schon für seinen nächsten Zug steht.
   * @param {object} engine
   * @param {number} pid
   * @returns {boolean}
   */
  function lockAlreadySet(engine, pid) {
    var opp = engine.opponent(pid);
    return !!(opp.flags && opp.flags.blitzLock > 1);
  }

  /**
   * t259: Bewertet „Armageddon“ nach dem vollständigen Kartentext: Spielfeld beider Seiten
   * leer, beide Hände abgeworfen, beide ziehen 5. Lohnt nur, wenn der Gegner auf dem Brett
   * klar vorne liegt; der Handsaldo zählt mit (eigene Resthand geht verloren, Gegner bekommt
   * ebenfalls 5 frische Karten).
   * @param {object} engine
   * @param {number} pid
   * @param {object} act PLAY-Aktion mit Armageddon
   * @returns {number} Wert; deutlich negativ = Karte behalten
   */
  function scoreArmageddon(engine, pid, act) {
    var p = engine.player(pid), o = engine.opponent(pid);
    var board = evalBoard(engine, pid); // > 0: eigenes Brett stärker → Armageddon schadet
    var ownRest = Math.max(0, p.hand.length - 1); // ohne Armageddon selbst
    var handSwing = (5 - ownRest) - (5 - o.hand.length);
    var s = -board * 1.2 + handSwing * 3 - 10;
    if (frontCount(engine, o.id) === 0 && (o.support || []).every(function (x) { return !x; })) s -= 60;
    return s > 0 ? 10 + s : -150;
  }

  /**
   * Bewertet eine PLAY-Aktion (Test-Bot).
   * @param {object} engine
   * @param {number} pid
   * @param {object} act
   * @returns {number}
   */
  function scorePlay(engine, pid, act) {
    var p = engine.player(pid);
    var d = engine.byId ? engine.byId[act.cardId] : null;
    if (!d) {
      var card = p.hand.find(function (c) { return c.uid === act.uid; });
      d = card ? defOf(engine, card) : {};
    }
    var cost = Number(act.cost || d.ap || 0);
    var apAfter = p.ap - cost;
    var empty = emptyFront(engine, pid);
    var s = 0;
    var tag = (d.tags || []).join(' ');

    if (d.typ === 'Einheit') {
      s += 18 + (Number(d.atk) || 0) * 3.2 + (Number(d.def) || 0) * 2.2;
      if (empty <= 0) s -= 90;
      else if (empty >= 6) s += 10;
      if (tag.indexOf('artillerie') >= 0) s += 7;
      if (tag.indexOf('aufklaerung') >= 0 && threat(engine, pid) > 8) s += 6;
      if (hasCode(d, 'ATTACK_ANY_FRONT')) s += 8;
      if (frontCount(engine, pid) === 0) s += 14;
    } else if (d.typ === 'Unterstützung') {
      s += 16;
      if (empty >= 7 && frontCount(engine, pid) === 0) s -= 6;
    } else if (d.typ === 'Ausrüstung') {
      s += frontCount(engine, pid) ? 20 : -50;
      if (hasCode(d, 'EQUIP_STAT') || hasCode(d, 'SCHANZEN') || hasCode(d, 'MEDIZIN')) s += 6;
    } else if (d.typ === 'Soforteinsatz') {
      s += 4;
      if (hasCode(d, 'CANCEL_AIR_DAMAGE')) s -= 25;
      if (hasCode(d, 'PAUSE_UNIT') && frontCount(engine, engine.opponent(pid).id) > 0) s += 8;
      if (hasCode(d, 'LAY_MINE')) {
        var mineScore = bestNmlScore(engine, pid, { token: 'dc_tok_minenfeld', side: 'own' });
        s += mineScore > 0 ? Math.min(14, mineScore) : -30;
      }
      if (hasCode(d, 'LAY_NML')) {
        var nmlScore = bestNmlScore(engine, pid, d.effects.find(function (x) { return x.code === 'LAY_NML'; }).param || {});
        s += nmlScore > 0 ? Math.min(24, nmlScore) : -60;
      }
      if (hasCode(d, 'NML_SECTION')) {
        var secScore = bestNmlSection(engine, pid, d.effects.find(function (x) { return x.code === 'NML_SECTION'; }).param || {});
        s += secScore > 0 ? Math.min(24, secScore) : -60;
      }
      if (hasCode(d, 'CLEAR_MINE')) {
        var clearScore = engine._nmlClearTargets(engine.player(pid)).reduce(function (best, m) { return Math.max(best, scoreNmlClear(engine, pid, m)); }, -60);
        s += clearScore;
      }
      if (hasCode(d, 'NAPALM') || hasCode(d, 'AIR_STRIKE')) s += threat(engine, pid) > 12 ? 12 : 2;
      if (hasCode(d, 'ARMAGEDDON')) return Number(cfg.allowInstant) ? scoreArmageddon(engine, pid, act) : -200;
    }

    // t254: Doktrin Blitzkrieg — Panzer ausspielen sperrt im nächsten gegnerischen Zug dessen Unterstützungsfähigkeiten.
    if (d.typ === 'Einheit' && tag.toLowerCase().indexOf('panzer') >= 0 && ownDoctrine(engine, p, 'BLITZ_LOCK_SUPPORT')) {
      s += 5;
      if (foeActiveSupports(engine, pid) > 0 && !lockAlreadySet(engine, pid)) s += 12;
      if ((d.keywords || []).indexOf('Gefechtsbereit') >= 0 && frontCount(engine, engine.opponent(pid).id) > 0) s += 4;
      // Trophy-Doktrinziel „Kill mit Panzer innerhalb von 2 Zügen nach Einrücken“ noch offen: frische Panzer bringen es.
      var row = p.trophy && p.trophy.doctrineProg && p.trophy.doctrineProg.dc_dok_blitzkrieg;
      if (row && !row.done && frontCount(engine, engine.opponent(pid).id) > 0) s += 6;
    }
    // t254: Vertragsclip (Soforteinsätze −1 AP) lohnt sich mit Soforteinsätzen auf der Hand.
    if (hasCode(d, 'EQUIP_DISCOUNT_AURA')) {
      var inst = 0;
      p.hand.forEach(function (c) { if (c.uid !== act.uid && defOf(engine, c).typ === 'Soforteinsatz') inst++; });
      s += inst ? inst * 4 - 8 : -30;
    }
    // t254: lageabhängige Soforteinsätze auf einer Kopie durchspielen statt pauschal bewerten.
    if (d.typ === 'Soforteinsatz' && Number(cfg.lookahead) && depth === 0 && hasAny(d, LOOK_CODES)) {
      var la = lookahead(engine, pid, { type: 'PLAY', player: pid, uid: act.uid });
      if (!la.ok) return -500;
      // Bringt der Einsatz auf dem Brett nichts (z. B. Massen ohne Einheiten auf der Hand), Karte behalten.
      if (la.delta <= 0) return -150;
      s = lookScore(la);
      if (!Number(cfg.allowInstant)) s = -200;
      return s;
    }

    var agg = n('aggression', 1, 100, 45);
    var hold = Number(cfg.holdAp) ? reserveNeed(engine, pid) : 0;
    if (agg >= 90) hold = 0;
    hold = Math.round(hold * (100 - agg) / 100);
    if (apAfter < hold) s -= (hold - apAfter) * 7;
    if (p.ap <= 2 && cost >= 3 && empty > 2 && agg < 70) s -= 12;
    if (d.typ === 'Einheit' && !Number(cfg.allowUnit)) s = -200;
    if (d.typ === 'Unterstützung' && !Number(cfg.allowSupport)) s = -200;
    if (d.typ === 'Ausrüstung' && !Number(cfg.allowEquip)) s = -200;
    if (d.typ === 'Soforteinsatz' && !Number(cfg.allowInstant)) s = -200;
    try {
      if (engine._trophyActive && engine._trophyActive() && d.typ === 'Einheit') {
        var frontN = 0;
        engine.frontList(p).forEach(function () { frontN++; });
        if (frontN === 0) s += 40; // avoid empty-front safety / get board presence
        else if (frontN <= 2) s += 12;
        var needVp2 = engine._trophyVpToWin ? engine._trophyVpToWin() : 5;
        if ((p.vp || 0) >= needVp2 - 2) s += 8;
      }
    } catch (eP) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] bot.js: ignorierter Fehler', eP); }
    return s;
  }

  /**
   * Bewertet einen Angriff (Test-Bot).
   * @param {object} engine
   * @param {number} pid
   * @param {object} act
   * @returns {number}
   */
  function scoreAttack(engine, pid, act) {
    var p = engine.player(pid);
    var aLoc = engine.findInst(act.uid);
    if (!aLoc) return -1;
    var ad = defOf(engine, aLoc.inst);
    var isArtyAtk = false;
    try {
      isArtyAtk = !!(engine._isArtilleryAttacker && engine._isArtilleryAttacker(aLoc.inst));
    } catch (eAr) { isArtyAtk = ((ad.tags || []).join(' ').toLowerCase().indexOf('artillerie') >= 0); }
    var best = null;
    var bestS = -99;
    var bestKill = false;
    (act.targets || []).forEach(function (t) {
      var tCost = Number(t.cost != null ? t.cost : (act.cost || 1));
      if (p.ap < tCost) return;
      var loc = engine.findInst(t.uid);
      var ts = 6;
      var tk = false;
      if (tCost > 1) ts -= (tCost - 1) * 2;
      if (loc) {
        var td = defOf(engine, loc.inst);
        var atk = Number((engine.currentAtkDef && engine.currentAtkDef(aLoc.inst).atk) || ad.atk || 0);
        var defv = Number(loc.inst.def || td.def || 0);
        var tAtk = Number((engine.currentAtkDef && engine.currentAtkDef(loc.inst).atk) || td.atk || 0);
        ts += atk;
        if (atk >= defv) ts += 28;
        else ts += Math.max(0, 10 - (defv - atk));
        ts += tAtk * 1.4;
        if (loc.inst.facedown) ts += 5;
        tk = atk >= defv;
        // Trophy mode: actively pursue VP (elite, Durchbruch, doctrine, race)
        try {
          if (engine._trophyActive && engine._trophyActive()) {
            var me = engine.player(pid);
            var needVp = engine._trophyVpToWin ? engine._trophyVpToWin() : 5;
            var myVp = (me && me.vp) || 0;
            var race = myVp >= needVp - 2;
            var elite = engine._isEliteDef ? engine._isEliteDef(td) : ((td.tags || []).join(' ').toLowerCase().indexOf('elite') >= 0 || td.klasse === 'Elite');
            if (elite && atk >= defv) ts += 48 + (race ? 20 : 0);
            else if (elite) ts += 18;
            if (atk >= defv) {
              ts += 10 + (race ? 14 : 0); // any kill advances doctrine / tempo
              var bagA = ((ad.tags || []).join(' ') + ' ' + (ad.klasse || '')).toLowerCase();
              if (bagA.indexOf('infanterie') >= 0) ts += 10;
              if (engine._isArtilleryAttacker && engine._isArtilleryAttacker(aLoc.inst)) ts += 8;
            }
            if (loc.zone === 'front') {
              var foeLeft = 0;
              engine.frontList(engine.player(loc.player.id)).forEach(function (l) {
                if (l.section === loc.section) foeLeft++;
              });
              if (foeLeft <= 1 && atk >= defv) ts += 22 + (race ? 12 : 0); // Durchbruch clear
              else if (foeLeft <= 2 && atk >= defv) ts += 8;
            }
            if (me && me.trophy && me.trophy.doctrineProg) {
              Object.keys(me.trophy.doctrineProg).forEach(function (k) {
                var row = me.trophy.doctrineProg[k];
                if (!row || row.done) return;
                if (row.cur >= row.need - 1) ts += 12;
                else if (row.cur >= row.need - 2) ts += 5;
              });
            }
          }
        } catch (eT) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] bot.js: ignorierter Fehler', eT); }
        var canCounter = true;
        if (isArtyAtk && engine._canReachForCounter) {
          try { canCounter = !!engine._canReachForCounter(loc, aLoc); } catch (e2) { canCounter = true; }
        } else if (!isArtyAtk) {
          canCounter = true;
        }
        if (isArtyAtk && !canCounter) {
          tk = true;
          ts += 22; // sicherer Artillerieschuss außer Reichweite
        } else if (canCounter && atk < defv) {
          ts -= tAtk * 1.6; // Gegenschlag-Risiko bei Nicht-Kill
        }
      }
      if (ts > bestS) { bestS = ts; best = t; bestKill = tk; }
    });
    var agg = n('aggression', 1, 100, 45);
    bestS += (agg - 50) * 0.55;
    if (agg >= 85) bestS += 12;
    var hold = Number(cfg.holdAp) && agg < 90 ? reserveNeed(engine, pid) : 0;
    if (p.ap - 1 < hold && bestS < 30) bestS -= 10;
    if (!Number(cfg.allowAttack)) bestS = -200;
    return { score: bestS, target: best && best.uid, kill: bestKill };
  }

  /**
   * True, wenn die Aktion ein Ausspielen von der Hand ist.
   * @param {object} a
   * @returns {boolean}
   */
  function playable(a) {
    if (!a || a.type !== 'PLAY') return false;
    if (a.typ === 'Einheit' && !Number(cfg.allowUnit)) return false;
    if (a.typ === 'Unterstützung' && !Number(cfg.allowSupport)) return false;
    if (a.typ === 'Ausrüstung' && !Number(cfg.allowEquip)) return false;
    if (a.typ === 'Soforteinsatz' && !Number(cfg.allowInstant)) return false;
    return true;
  }

  /**
   * Baut eine Bot-Aktion mit gesetztem `player`.
   * @param {number} pid
   * @param {object} row
   * @returns {object}
   */
  function emit(pid, row) {
    if (!row) return { type: 'END_TURN', player: pid };
    if (row.act.type === 'ATTACK') return { type: 'ATTACK', player: pid, uid: row.act.uid, target: row.target };
    return Object.assign({ player: pid }, row.act);
  }

  /**
   * Stabile Signatur einer Aktion, um Wiederholungen zu sperren.
   * @param {object} a
   * @returns {string}
   */
  function actKey(a) {
    if (!a) return '';
    var slot = a.slot ? (a.slot.section + ':' + a.slot.row) : '';
    return [a.type || '', a.uid || '', a.cardId || '', a.target || '', slot].join('|') + (a.ability ? '|' + a.ability : '');
  }


  /**
   * Gibt eine legale Pass-/Weiter-Aktion zurück, sonst Ende des Zugs.
   * @param {object[]} acts
   * @param {object} [skip]
   * Weitergeben/Schließen offener Fenster (REACT_PASS, PEEK_DONE …), von der Engine als pass:true geliefert.
   * @returns {object|null}
   */
  function passAction(acts, skip) {
    return (acts || []).find(function (a) { return a.pass && !(skip && skip[actKey(a)]); }) || null;
  }

  /**
   * Wählt unter den legalen Antworten auf `pending`.
   * @param {object} engine
   * @param {number} pid
   * @param {object[]} pendingActs
   * @returns {object|null}
   */
  function pickPending(engine, pid, pendingActs) {
    var pend = engine.state && engine.state.pending;
    var selected = (pend && pend.selected) || [];
    var need = (pend && pend.needCount) || 1;
    var candidates = pendingActs.slice();
    // Mehrfachwahl ohne upto: bereits gewählte Ziele nicht wieder antippen (sonst Soft-Lock durch Toggle).
    if (pend && !pend.upto && need > 1 && selected.length < need) {
      var unsel = pendingActs.filter(function (a) {
        return a.target && selected.indexOf(a.target) < 0;
      });
      if (unsel.length) candidates = unsel;
    }
    // upto: wenn schon etwas gewählt und Confirm verfügbar, abschließen
    if (pend && pend.upto && selected.length > 0) {
      var conf = pendingActs.find(function (a) { return a.confirm; });
      if (conf && (selected.length >= need || !pendingActs.some(function (a) {
        return a.target && selected.indexOf(a.target) < 0;
      }))) {
        return [conf];
      }
      var unsel2 = pendingActs.filter(function (a) {
        return a.target && selected.indexOf(a.target) < 0;
      });
      if (unsel2.length && selected.length < need) candidates = unsel2;
    }
    return candidates;
  }

  /**
   * True, wenn die Aktion eine gegnerische Schläferzelle neutralisiert.
   * @param {object} a
   * @returns {boolean}
   */
  function isNeutralize(a) {
    return a && (a.ability === 'NEUTRALIZE' || ((a.type === 'ACTIVATE_SUPPORT' || a.type === 'USE_ABILITY' || a.type === 'NEUTRALIZE') && a.label === 'Neutralisieren'));
  }

  /**
   * Bewertung: gegnerische Schläferzelle für 2 AP entfernen, bevor sie zündet.
   * t254: Dringlichkeit als Stufe. Zündet sie zu Beginn des nächsten gegnerischen Zuges
   * (Restzähler 1) und steht eine eigene Einheit mit AP ≤ 3 an der Front, kommt sie vor allem anderen.
   * @param {object} engine
   * @param {number} pid
   * @param {object} a
   * @returns {{score: number, tier: number}}
   */
  function scoreNeutralize(engine, pid, a) {
    var loc = engine.findInst(a.uid);
    var left = loc && loc.inst && loc.inst.flags && loc.inst.flags.sleeper != null ? Number(loc.inst.flags.sleeper) : 3;
    var vuln = 0;
    var best = 0;
    engine.frontList(engine.player(pid)).forEach(function (l) {
      var d = defOf(engine, l.inst);
      if (Number(d.ap != null ? d.ap : 99) <= 3) {
        vuln += 1;
        var st = statsOf(engine, l.inst);
        best = Math.max(best, st.atk * 3 + st.def * 2);
      }
    });
    var cost = Number(a.cost || 2);
    if (!vuln) return { score: 3 - cost, tier: 0 };
    if (left <= 1) return { score: 60 + best + vuln * 4 - cost, tier: 4 };
    if (left === 2) return { score: 30 + vuln * 4 - cost, tier: 1 };
    return { score: 12 + vuln * 3 - cost, tier: 0 };
  }

  /**
   * t254: Aktivierbare Fähigkeiten eigener offener Karten finden, die `listActions` nicht aufzählt
   * (Grundset-Unterstützungen, Aufklärung, Einmal-Ausrüstung). Jede Kandidatin wird auf einer Kopie
   * durchgespielt; nur was `dispatch` annimmt, kommt in die Auswahl.
   * @param {object} engine
   * @param {number} pid
   * @param {object[]} acts bereits gelistete Aktionen
   * @param {object} [skip]
   * @returns {object[]} Zeilen {act, score, tier}
   */
  function abilityCandidates(engine, pid, acts, skip) {
    if (!Number(cfg.lookahead) || depth > 0) return [];
    var p = engine.player(pid);
    var seen = {};
    var out = [];
    var srcs = [];
    acts.forEach(function (a) {
      if (a.type === 'USE_ABILITY' && a.uid) { seen[a.uid] = 1; srcs.push({ type: 'USE_ABILITY', uid: a.uid }); }
    });
    engine.frontList(p).forEach(function (l) {
      if (!seen[l.inst.uid] && mayHaveAbility(engine, l.inst)) { seen[l.inst.uid] = 1; srcs.push({ type: 'USE_ABILITY', uid: l.inst.uid }); }
    });
    (p.support || []).forEach(function (x) {
      if (x && !seen[x.uid] && mayHaveAbility(engine, x)) {
        seen[x.uid] = 1;
        // t285: Unterstützungen mit mehreren Fähigkeiten (Kommunikationszentrum: Koordination oder Aufklärung) je Fähigkeit prüfen.
        var multi = codes(defOf(engine, x)).filter(function (c) { return MULTI_CODES.indexOf(c) >= 0; });
        if (multi.length > 1) multi.forEach(function (c) { srcs.push({ type: 'ACTIVATE_SUPPORT', uid: x.uid, ability: c }); });
        else srcs.push({ type: 'ACTIVATE_SUPPORT', uid: x.uid });
      }
    });
    srcs.forEach(function (src) {
      var act = { type: src.type, player: pid, uid: src.uid };
      if (src.ability) act.ability = src.ability;
      if (skip && skip[actKey(act)]) return;
      var srcLoc = engine.findInst(src.uid);
      if (srcLoc && engine._nmlAbilityParam(defOf(engine, srcLoc.inst))) {
        var row = nmlAbilityCandidate(engine, pid, src);
        if (row) out.push(row);
        return;
      }
      var la = lookahead(engine, pid, act);
      if (!la.ok) return;
      var sc = lookScore(la);
      // Aufklärung/Blick: Information hat einen kleinen Eigenwert, den die Materialbewertung nicht sieht.
      if (la.apSpent <= 1) sc += 2;
      if (sc <= 4) return;
      out.push({ act: src, score: sc, tier: sc >= 24 ? 3 : 1, probed: true });
    });
    return out;
  }

  /**
   * t285: Eigene und gegnerische Fronteinheiten je Abschnitt.
   * @param {object} engine
   * @param {number} pid
   * @returns {{own: Object<string, number>, foe: Object<string, number>}}
   */
  function sectionCounts(engine, pid) {
    var own = { L: 0, C: 0, R: 0 }, foe = { L: 0, C: 0, R: 0 };
    engine.frontList(engine.player(pid)).forEach(function (l) { own[l.section] = (own[l.section] || 0) + 1; });
    engine.frontList(engine.opponent(pid)).forEach(function (l) { foe[l.section] = (foe[l.section] || 0) + 1; });
    return { own: own, foe: foe };
  }

  /**
   * v0.736: Abschnitts-Übersicht (Einheitenanzahl und Angriffskraft je L/C/R).
   * @param {object} engine
   * @param {number} pid
   */
  function sectionStats(engine, pid) {
    var own = { L: 0, C: 0, R: 0 }, foe = { L: 0, C: 0, R: 0 };
    var ownAtk = { L: 0, C: 0, R: 0 }, foeAtk = { L: 0, C: 0, R: 0 };
    engine.frontList(engine.player(pid)).forEach(function (l) {
      own[l.section] = (own[l.section] || 0) + 1;
      ownAtk[l.section] += statsOf(engine, l.inst).atk;
    });
    engine.frontList(engine.opponent(pid)).forEach(function (l) {
      foe[l.section] = (foe[l.section] || 0) + 1;
      if (!l.inst.facedown) foeAtk[l.section] += statsOf(engine, l.inst).atk;
      else foeAtk[l.section] += 2;
    });
    return { own: own, foe: foe, ownAtk: ownAtk, foeAtk: foeAtk };
  }

  /**
   * v0.736: Taktische Bewertung einer Zielstellung beim Ausspielen (L/C/R + Reihe + Niemandsland).
   * Verhindert das stumpfe Stapeln im Zentrum und bespielt gezielt beide Flügel.
   * @param {object} engine
   * @param {number} pid
   * @param {{section:string, row:number}} slot
   * @param {object|null} [cardDef]
   * @returns {number}
   */
  function scoreDeploySlot(engine, pid, slot, cardDef) {
    if (!slot || !slot.section) return 8;
    var sec = slot.section;
    var row = Number(slot.row || 0);
    var fw = n('flankWeight', 0, 2, 1);
    if (fw <= 0) return 9 + (sec === 'C' ? 2 : 0);
    var st = sectionStats(engine, pid);
    var s = 10;
    var ownHere = st.own[sec] || 0;
    var foeHere = st.foe[sec] || 0;

    // 1. Gegenerischen Durchbruch auf diesem Abschnitt sofort abriegeln
    if (ownHere === 0 && foeHere > 0) {
      s += (14 + Math.min(6, (st.foeAtk[sec] || 0) * 0.6)) * fw;
    } else if (ownHere === 0 && foeHere === 0) {
      // 2. Unbesetzten Abschnitt (Flanke oder Zentrum) für eigenen Durchbruch öffnen
      s += 9 * fw;
    } else if (foeHere > ownHere) {
      // 3. Unterlegenen Abschnitt verstärken
      s += (5 + (foeHere - ownHere) * 2.5) * fw;
    }
    if ((st.foeAtk[sec] || 0) > (st.ownAtk[sec] || 0)) {
      s += Math.min(5, ((st.foeAtk[sec] || 0) - (st.ownAtk[sec] || 0)) * 0.5) * fw;
    }

    // 4. Nicht in einem Abschnitt stapeln, solange andere Abschnitte leer oder unbewacht sind
    var anyEmptyOwn = ['L', 'C', 'R'].some(function (k) { return k !== sec && !st.own[k]; });
    var anyUnblockedFoe = ['L', 'C', 'R'].some(function (k) { return k !== sec && !st.own[k] && st.foe[k] > 0; });
    if (ownHere >= 2 && anyEmptyOwn) s -= 7 * fw;
    if (ownHere >= 1 && anyUnblockedFoe) s -= 6 * fw;

    // Leichtes Zentrum-Tiebreak nur bei sonst gleicher Lage (auf Rekrut etwas stärker)
    if (sec === 'C') s += fw < 0.5 ? 1.8 : 0.6;

    // 5. Kartenprofil & Reihe (Artillerie/Steilfeuer nach hinten, robuste Einheiten nach vorn, Flankensynergie)
    if (cardDef) {
      var kws = cardDef.keywords || [];
      var isRanged = anyTag(cardDef, ['artillerie']) || kws.indexOf('Steilfeuer') >= 0;
      var defVal = Number(cardDef.def || 0);
      if (isRanged || defVal <= 2) {
        s += row === 2 ? 2.5 : (row === 1 ? 1.0 : -1.0);
      } else if (defVal >= 5) {
        s += row === 0 ? 1.5 : 0;
      }
      if (sec !== 'C' && (kws.indexOf('Stellungswechsel') >= 0 || kws.indexOf('Hinterhalt') >= 0 || kws.indexOf('Umgruppieren') >= 0 || kws.indexOf('Tarnen') >= 0)) {
        s += 2.0 * fw;
      }
    }

    // 6. Niemandsland-Gefahren auf dieser Stellung meiden
    try {
      var pl = engine.player(pid);
      var air = engine.nmlAir && engine.nmlAir(pl, sec, row);
      var airType = air && air.flags && air.flags.type;
      var gnd = engine.nmlGround && engine.nmlGround(pl, sec, row);
      var gndType = gnd && gnd.flags && gnd.flags.type;
      if (airType === 'giftgas' && (!cardDef || isFootDef(cardDef))) s -= 16;
      if (airType === 'nebel') s += 3;
      if (gndType === 'minenfeld') s -= 10;
      if (gndType === 'stacheldraht' && (!cardDef || isFootDef(cardDef))) s -= 9;
      if (gndType === 'krater' && cardDef && (cardDef.keywords || []).indexOf('Stellungswechsel') >= 0) s -= 5;
    } catch (eNml) { /* ohne NML-Helfer weiter */ }

    return s;
  }

  /**
   * t285: Durchbruch-Lage: +1 je Abschnitt, den nur wir halten, −1 je Abschnitt, den nur der Gegner hält.
   * @param {Object<string, number>} own
   * @param {Object<string, number>} foe
   * @returns {number}
   */
  function breachBalance(own, foe) {
    var v = 0;
    ['L', 'C', 'R'].forEach(function (s) {
      if (own[s] > 0 && !foe[s]) v += 1;
      if (!own[s] && foe[s] > 0) v -= 1;
    });
    return v;
  }

  /**
   * t285/v0.736: Stellungswechsel bewerten. Nutzt Flanken- und Durchbruch-Taktik, weicht Giftgas/Minen aus,
   * verhindert Hin-und-Her-Schleifen und verschiebt bevorzugt nach dem Angriff (da KW_MOVE den Angriff im Zug sperrt).
   * @param {object} engine
   * @param {number} pid
   * @param {object} a KW_MOVE-Aktion aus listActions
   * @returns {number} Wert; ≤ 0 heißt auslassen
   */
  function scoreKwMove(engine, pid, a) {
    var loc = engine.findInst(a.uid);
    if (!loc || !a.slot) return 0;
    var uDef = defOf(engine, loc.inst);
    var toSec = a.slot.section;
    var toRow = a.slot.row;
    // Aus dem Giftgas ziehen, nie hinein (nur ungepanzerte Infanterie leidet darunter).
    if (isFootDef(uDef)) {
      var gasAt = function (s, r) { var t = engine.nmlAir && engine.nmlAir(loc.player, s, r); return !!(t && t.flags && t.flags.type === 'giftgas'); };
      var fromGas = gasAt(loc.section, loc.row), toGas = gasAt(toSec, toRow);
      if (fromGas && !toGas) return 24;
      if (toGas && !fromGas) return -24;
    }
    // Nicht in Minenfeld oder (für Infanterie) Stacheldraht wechseln
    try {
      var toGnd = engine.nmlGround && engine.nmlGround(loc.player, toSec, toRow);
      var toGndType = toGnd && toGnd.flags && toGnd.flags.type;
      if (toGndType === 'minenfeld') return -16;
      if (toGndType === 'stacheldraht' && isFootDef(uDef)) return -12;
    } catch (eG) { /* ignorieren */ }

    var mode = Number(cfg.kwMove);
    if (!mode) return 0;
    var fw = n('flankWeight', 0, 2, 1);
    var sc = sectionCounts(engine, pid);
    var before = breachBalance(sc.own, sc.foe);
    var blocks = !sc.own[toSec] && sc.foe[toSec] > 0;
    if (mode < 2 && !blocks) return 0;

    // Schleifenschutz: unmittelbares Zurückziehen auf den Herkunftsabschnitt innerhalb von 2 Zügen unterbinden,
    // außer wenn dort jetzt ein neuer gegnerischer Durchbruch geblockt wird.
    if (isReverseMoveLoop(engine, a.uid, loc.section, toSec) && !blocks) return 0;

    var afterOwn = { L: sc.own.L, C: sc.own.C, R: sc.own.R };
    afterOwn[loc.section] -= 1;
    afterOwn[toSec] = (afterOwn[toSec] || 0) + 1;
    var delta = breachBalance(afterOwn, sc.foe) - before;

    var score = 0;
    if (delta > 0) {
      score = (18 * delta + (blocks ? 6 : 0)) * fw;
    } else if (delta === 0 && mode >= 2 && sc.own[loc.section] >= 2 && sc.foe[loc.section] === 0 && sc.foe[toSec] > sc.own[toSec]) {
      // Überschüssige Einheit von sicherem Abschnitt auf eine bedrängte Flanke verlegen
      score = 10 * fw;
    } else {
      return 0;
    }

    var alreadyAttacked = !!loc.inst.attackUsed;
    var canStillAttack = !alreadyAttacked && !(loc.inst.flags && loc.inst.flags.exhausted) && engine.legalAttackTargets(loc).length > 0 &&
      engine.player(pid).ap >= Number((engine.rules && engine.rules.attack_ap) || 1);
    if (alreadyAttacked) score += 6;
    else if (canStillAttack) score -= 15;
    return score;
  }

  /**
   * v0.736: Doktrin-Verlegung (DOK_SHIFT) taktisch über Flanken/Durchbruch und Schleifenschutz bewerten.
   * @param {object} engine
   * @param {number} pid
   * @param {object} a
   * @returns {number}
   */
  function scoreDokShift(engine, pid, a) {
    var loc = engine.findInst(a.uid);
    if (!loc || !a.slot) return -10;
    var toSec = a.slot.section;
    var fw = n('flankWeight', 0, 2, 1);
    var sc = sectionCounts(engine, pid);
    var blocks = !sc.own[toSec] && sc.foe[toSec] > 0;
    if (isReverseMoveLoop(engine, a.uid, loc.section, toSec) && !blocks) return -10;
    var before = breachBalance(sc.own, sc.foe);
    var afterOwn = { L: sc.own.L, C: sc.own.C, R: sc.own.R };
    afterOwn[loc.section] -= 1;
    afterOwn[toSec] = (afterOwn[toSec] || 0) + 1;
    var delta = breachBalance(afterOwn, sc.foe) - before;
    var cost = Number(a.cost || 0);
    if (delta > 0) return (16 * delta + (blocks ? 5 : 0)) * fw - 4 * cost;
    if (delta === 0 && sc.own[loc.section] >= 2 && sc.foe[loc.section] === 0 && sc.foe[toSec] > sc.own[toSec]) {
      return 9 * fw - 4 * cost;
    }
    return -5;
  }

  /**
   * t285: Feldreparatur (Sicherer Nachschub) bewerten: kostenlos, 1× pro Zug, also vor den Angriffen
   * die wertvollste beschädigte gepanzerte Einheit heilen.
   * @param {object} engine
   * @param {object} a HEAL_ARMORED-Aktion
   * @returns {number}
   */
  function scoreHealArmored(engine, a) {
    var loc = engine.findInst(a.uid);
    if (!loc) return 0;
    var st = statsOf(engine, loc.inst);
    var d = defOf(engine, loc.inst);
    var max = loc.inst.defMax != null ? loc.inst.defMax : (Number(d.def) || 0);
    var missing = Math.max(0, max - (loc.inst.def || 0));
    return 14 + st.atk * 2 + Math.min(missing, 3) + (st.def <= 1 ? 4 : 0) + (a.all ? 6 * Math.max(0, Number(a.count || 1) - 1) : 0);
  }

  /**
   * t285: Schutzwall (Bollwerk) bewerten: 2 AP für eine Befestigung zurück auf die Hand. Kleiner Eigenwert,
   * damit sonst ungenutzte AP am Zugende dafür fließen, aber kein Ausspielen oder Angriff verdrängt wird.
   * @param {object} engine
   * @param {object} a SCHUTZWALL-Aktion
   * @returns {number}
   */
  function scoreSchutzwall(engine, a) {
    var d = engine.byId ? engine.byId[a.cardId] : null;
    var ap = d ? Number(d.ap) || 0 : 0;
    return 5 + Math.min(ap, 3);
  }

  /**
   * t285: Eine Folge von Aktionen auf einer Kopie spielen (eigene Folgewahlen löst der Bot selbst) und
   * wie {@link lookahead} bewerten. Für Überschuss: erst bereit machen, dann die Fähigkeit erneut nutzen.
   * @param {object} engine
   * @param {number} pid
   * @param {object[]} seq
   * @returns {{ok: boolean, delta?: number, apSpent?: number}}
   */
  function chainLook(engine, pid, seq) {
    if (depth > 0) return { ok: false };
    var before = evalBoard(engine, pid);
    var ap0 = engine.player(pid).ap;
    depth++;
    try {
      var c = cloneEngine(engine);
      for (var i = 0; i < seq.length; i++) {
        var r = c.dispatch(seq[i]);
        if (!r || !r.ok) return { ok: false };
        var steps = 0;
        while (c.state.winner == null && c.state.pending && c.state.pending.player === pid && steps++ < 40) {
          var a = stepTest(c, pid, {});
          if (!a || a.type === 'END_TURN') break;
          if (a.player == null) a.player = pid;
          var r2 = c.dispatch(a);
          if (!r2 || !r2.ok) { try { c.dispatch({ type: 'CANCEL_PENDING', player: pid }); } catch (e2) { /* egal */ } break; }
        }
      }
      return { ok: true, delta: evalBoard(c, pid) - before, apSpent: ap0 - c.player(pid).ap };
    } catch (e) {
      return { ok: false };
    } finally {
      depth--;
    }
  }

  /**
   * t285: Überschuss (Sicherer Nachschub) bewerten: lohnt nur, wenn die erneute Fähigkeit der Unterstützung
   * nach allen Kosten (2 AP plus Fähigkeit) sichtbar Wert schafft.
   * @param {object} engine
   * @param {number} pid
   * @param {object} a UEBERSCHUSS-Aktion
   * @returns {{score: number, tier: number}|null}
   */
  function scoreUeberschuss(engine, pid, a) {
    if (!Number(cfg.lookahead)) return null;
    var la = chainLook(engine, pid, [{ type: 'UEBERSCHUSS', player: pid, uid: a.uid }, { type: 'ACTIVATE_SUPPORT', player: pid, uid: a.uid }]);
    if (!la.ok) return null;
    var sc = lookScore(la);
    if (sc <= 4) return null;
    return { score: sc, tier: sc >= 24 ? 3 : 1 };
  }

  /**
   * t254: Stufe einer Hauptphasen-Aktion. Höhere Stufen kommen zuerst:
   * 4 dringend (Schläferzelle kurz vor dem Zünden), 3 Vorbereitung (Ausrüstung, starke Fähigkeiten und
   * Sondereinsätze), 2 Angriffe mit Vernichtung, 1 übrige Ausspielungen, 0 Rest.
   * @param {object} engine
   * @param {number} pid
   * @param {object} row
   * @returns {number}
   */
  function tierOf(engine, pid, row) {
    var a = row.act;
    if (row.tier != null) return row.tier;
    if (!Number(cfg.tiered)) return a.type === 'PLAY' ? 1 : 0;
    if (a.type === 'PLAY') {
      var d = engine.byId ? engine.byId[a.cardId] : null;
      if (!d) d = {};
      // Kampfausrüstung vor den Angriffen; der Kosten-Rabatt (Vertragsclip) zählt nicht dazu.
      if (d.typ === 'Ausrüstung' && frontCount(engine, pid) > 0 && !hasCode(d, 'EQUIP_DISCOUNT_AURA')) return 3;
      if (d.typ === 'Soforteinsatz' && hasAny(d, LOOK_CODES) && row.score >= 24) return 3;
      return 1;
    }
    if (a.type === 'ATTACK') return row.kill ? 2 : 0;
    return 0;
  }

  /**
   * Ein Schritt des Test-Bots (Bewertung).
   * t254: alle Hauptphasen-Optionen (Ausspielen, Angriff, Fähigkeit, Neutralisieren, Verlegung) in einer
   * Liste nach Stufe und Wert; die beste wird vorab auf einer Kopie geprüft.
   * @param {object} engine
   * @param {number} pid
   * @param {object} [skip]
   * @returns {object|null} Aktion oder null
   */
  function stepTest(engine, pid, skip) {
    var acts = engine.listActions(pid);
    if (!acts.length) return { type: 'END_TURN', player: pid };

    var pending = acts.filter(function (a) {
      return a.type === 'RESOLVE_PENDING' && !(skip && skip[actKey(a)]);
    });
    if (!pending.length) {
      // v0.736: Reaktionsfenster (z. B. SAM-Abwehr) nach Schwierigkeitsstufe statt blindem Passen bewerten.
      var samBlock = acts.find(function (a) { return a.type === 'SAM_BLOCK' && !(skip && skip[actKey(a)]); });
      if (samBlock) {
        var rSkill = n('reactionSkill', 0, 1, 0.85);
        if (Math.random() < rSkill) return Object.assign({ player: pid }, samBlock);
      }
      var passT = passAction(acts, skip);
      if (passT) return Object.assign({ player: pid }, passT);
    }
    if (pending.length) {
      pending = pickPending(engine, pid, pending);
      var bestP = pending[0];
      var bestPs = -1e9;
      pending.forEach(function (a) {
        var s = scorePending(engine, pid, a);
        if (s > bestPs) { bestPs = s; bestP = a; }
      });
      return Object.assign({ player: pid }, bestP);
    }

    var scored = [];
    acts.forEach(function (a) {
      if (skip && skip[actKey(a)]) return;
      if (a.type === 'CONCEDE' || a.type === 'PROPOSE_PEACE' || a.type === 'ACCEPT_PEACE') return;
      if (a.type === 'END_TURN') return;
      if (a.type === 'PLAY') {
        if (!playable(a)) return;
        var ps = scorePlay(engine, pid, a);
        // t254: klar schädliche Ausspielungen (volle Front, aussichtsloser Sondereinsatz) auslassen.
        if (Number(cfg.tiered) && ps <= -100) return;
        scored.push({ act: a, score: ps });
        return;
      }
      if (a.type === 'ATTACK') {
        if (!Number(cfg.allowAttack)) return;
        var ev = scoreAttack(engine, pid, a);
        if (!ev.target) return;
        if (Number(cfg.vpLook) && depth === 0) {
          var vp = vpSwing(engine, pid, { type: 'ATTACK', player: pid, uid: a.uid, target: ev.target });
          if (vp == null) return;
          ev.score += vp * 35;
          if (vp > 0) ev.kill = true;
        }
        if (skip && skip[actKey({ type: 'ATTACK', uid: a.uid, target: ev.target })]) return;
        scored.push({ act: a, score: ev.score, target: ev.target, kill: ev.kill });
        return;
      }
      if (a.type === 'REVEAL_UNIT') scored.push({ act: a, score: 3 });
      if (a.type === 'DOK_SHIFT') {
        if (n('flankWeight', 0, 2, 1) <= 0) {
          var sc0 = 6 - 3 * Number(a.cost || 0);
          if (a.slot && a.slot.section === 'C') sc0 += 4;
          scored.push({ act: a, score: sc0 });
        } else {
          var dsc = scoreDokShift(engine, pid, a);
          if (dsc > 2) scored.push({ act: a, score: dsc, tier: 0 });
        }
      }
      // t285: aktive Doktrin-Fähigkeiten und Stellungswechsel.
      if (a.type === 'HEAL_ARMORED') { scored.push({ act: a, score: scoreHealArmored(engine, a), tier: Number(cfg.tiered) ? 3 : 0 }); return; }
      if (a.type === 'SCHUTZWALL') { scored.push({ act: a, score: scoreSchutzwall(engine, a), tier: 0 }); return; }
      if (a.type === 'UEBERSCHUSS') { var us = scoreUeberschuss(engine, pid, a); if (us) scored.push({ act: a, score: us.score, tier: Number(cfg.tiered) ? us.tier : 0, probed: true }); return; }
      if (a.type === 'KW_MOVE') { var ks = scoreKwMove(engine, pid, a); if (ks > 4) scored.push({ act: a, score: ks, tier: 0 }); return; }
      if (isNeutralize(a)) {
        var nz = scoreNeutralize(engine, pid, a);
        scored.push({ act: a, score: nz.score, tier: Number(cfg.tiered) ? nz.tier : 0 });
      }
    });
    if (Number(cfg.tiered)) abilityCandidates(engine, pid, acts, skip).forEach(function (r) { scored.push(r); });
    if (!scored.length) return { type: 'END_TURN', player: pid };
    var mNoise = depth === 0 ? n('mistakeNoise', 0, 20, 1) : 0;
    scored.forEach(function (r) {
      r.tierN = tierOf(engine, pid, r);
      if (mNoise > 0) r.sortScore = r.score + (Math.random() - 0.5) * mNoise;
      else r.sortScore = r.score;
    });
    scored.sort(function (x, y) { return (y.tierN - x.tierN) || (y.sortScore - x.sortScore); });
    var useProbe = Number(cfg.probe) && depth === 0;
    var probeMax = cfg.difficulty === 'generalstab' ? 8 : 6;
    for (var i = 0; i < scored.length; i++) {
      var out = emit(pid, scored[i]);
      if (!useProbe || scored[i].probed || i >= probeMax || probeOk(engine, out)) {
        if (depth === 0 && (out.type === 'KW_MOVE' || out.type === 'DOK_SHIFT') && out.uid && out.slot) {
          var mvLoc = engine.findInst(out.uid);
          if (mvLoc) recordMove(engine, out.uid, mvLoc.section, out.slot.section);
        }
        return out;
      }
      // Probe gescheitert: die nächstbeste Aktion versuchen (die Sperrliste des Aufrufers bleibt unberührt).
    }
    return { type: 'END_TURN', player: pid };
  }

  /**
   * Ein Schritt des Schloter-Bots (gewichteter Zufall).
   * @param {object} engine
   * @param {number} pid
   * @param {object} [skip]
   * @returns {object|null}
   */
  function stepSchloter(engine, pid, skip) {
    var acts = engine.listActions(pid);
    if (!acts.length) return { type: 'END_TURN', player: pid };
    var pendingChoices = acts.filter(function (a) {
      return a.type === 'RESOLVE_PENDING' && !(skip && skip[actKey(a)]);
    });
    if (!pendingChoices.length) {
      var passS = passAction(acts, skip);
      if (passS) return Object.assign({ player: pid }, passS);
    }
    if (pendingChoices.length) {
      pendingChoices = pickPending(engine, pid, pendingChoices);
      return Object.assign({ player: pid }, pick(pendingChoices));
    }
    var plays = acts.filter(function (a) { return playable(a) && !(skip && skip[actKey(a)]); });
    var attacks = acts.filter(function (a) { return a.type === 'ATTACK' && Number(cfg.allowAttack) && !(skip && skip[actKey(a)]); });
    if (plays.length) return Object.assign({ player: pid }, pick(plays));
    if (attacks.length) {
      var at = pick(attacks);
      var me = engine.player(pid);
      var affordable = (at.targets || []).filter(function (t) {
        return me.ap >= Number(t.cost != null ? t.cost : (at.cost || 1));
      });
      var target = affordable.length ? pick(affordable).uid : null;
      if (!target) return { type: 'END_TURN', player: pid };
      return { type: 'ATTACK', player: pid, uid: at.uid, target: target };
    }
    var shifts = acts.filter(function (a) { return a.type === 'DOK_SHIFT'; });
    if (shifts.length) return Object.assign({ player: pid }, pick(shifts));
    var reveal = acts.find(function (a) { return a.type === 'REVEAL_UNIT'; });
    if (reveal) return Object.assign({ player: pid }, reveal);
    var neut = acts.filter(function (a) { return isNeutralize(a) && !(skip && skip[actKey(a)]); });
    if (neut.length) return Object.assign({ player: pid }, pick(neut));
    var end = acts.find(function (a) { return a.type === 'END_TURN'; });
    return end ? { type: 'END_TURN', player: pid } : Object.assign({ player: pid }, pick(acts));
  }

  /**
   * Öffentliche Bot-API: nächste Aktion für `playerId`, oder null wenn nichts legal ist.
   * Liest nur `listActions` und erzeugt ein Aktionsobjekt — der Aufrufer macht `dispatch`.
   * @param {object} engine
   * @param {number} pid
   * @param {object} [skip] bereits gescheiterte Aktions-Schlüssel
   * @returns {object|null}
   */
  function step(engine, pid, skip) {
    var act;
    if ((cfg.model || 'test') === 'schloter') act = stepSchloter(engine, pid, skip);
    else act = stepTest(engine, pid, skip);
    var pend = engine.state && engine.state.pending;
    if (pend && pend.player === pid) {
      // Nie Zug beenden solange eigene Wahl offen — sonst Soft-Lock.
      if (!act || act.type === 'END_TURN' || act.type === 'CANCEL_PENDING') {
        var acts = engine.listActions(pid) || [];
        var opts = acts.filter(function (a) {
          return a.type === 'RESOLVE_PENDING' && !(skip && skip[actKey(a)]);
        });
        opts = pickPending(engine, pid, opts);
        if (!opts.length) {
          // Skip-Karte erschöpft: trotzdem irgendein Ziel erzwingen (besser als Abbruch-Schleife).
          opts = pickPending(engine, pid, acts.filter(function (a) {
            return a.type === 'RESOLVE_PENDING' && (a.target || a.slot || a.confirm);
          }));
        }
        var passF = passAction(acts, null);
        if (opts.length) act = Object.assign({ player: pid }, opts[0]);
        else if (passF) act = Object.assign({ player: pid }, passF);
        else act = { type: 'CANCEL_PENDING', player: pid };
      }
    }
    return act;
  }

  /**
   * Überschreibt Bot-Parameter (Chancen, erlaubte Aktionstypen).
   * @param {object} next
   */
  function normalizeDifficulty(level) {
    var k = String(level || '').toLowerCase();
    return DIFFICULTIES[k] ? k : 'veteran';
  }

  /**
   * v0.736: Setzt eine der 3 Schwierigkeitsstufen ('rekrut' | 'veteran' | 'generalstab').
   * @param {string} level
   * @returns {string} aktive Stufe
   */
  function setDifficulty(level) {
    var k = normalizeDifficulty(level);
    var preset = DIFFICULTIES[k];
    cfg.difficulty = k;
    Object.keys(preset).forEach(function (pk) {
      if (pk === 'label' || pk === 'hint') return;
      cfg[pk] = preset[pk];
    });
    return k;
  }

  function applyCfg(next) {
    if (!next) return;
    if (next.difficulty != null) setDifficulty(next.difficulty);
    Object.keys(DEFAULTS).forEach(function (k) {
      if (k === 'difficulty') return;
      if (next[k] != null) cfg[k] = k === 'model' ? String(next[k]) : Number(next[k]);
    });
    if (next.model) cfg.model = String(next.model);
  }

  /**
   * Setzt die Bot-Konfiguration auf die Standardwerte zurück (erhält Modell und Schwierigkeitsstufe).
   */
  function useDefaults() {
    var m = cfg.model;
    var d = cfg.difficulty || DEFAULTS.difficulty;
    Object.keys(DEFAULTS).forEach(function (k) { cfg[k] = DEFAULTS[k]; });
    setDifficulty(d);
    cfg.model = m;
  }

  global.DCBot = {
    name: 'Test',
    defaults: DEFAULTS,
    DIFFICULTIES: DIFFICULTIES,
    cfg: cfg,
    step: step,
    actKey: actKey,
    scoreNmlCell: scoreNmlCell,
    scoreDeploySlot: scoreDeploySlot,
    scoreKwMove: scoreKwMove,
    setDifficulty: setDifficulty,
    applyCfg: applyCfg,
    useDefaults: useDefaults
  };
})(window);
