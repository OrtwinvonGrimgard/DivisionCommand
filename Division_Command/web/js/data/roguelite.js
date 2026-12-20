/**
 * t365 – Roguelite-Modus (Version 0.684): reine Spiellogik ohne DOM.
 *
 * Bausteine, die die spätere Kampagne wiederverwenden soll:
 *  - Knotendefinitionen (NODE_TYPES, TIERS): Gegner (Nation, Deckgröße, Doktrinen, Bot-Einstellung),
 *    Belohnung (Auswahl „1 aus 3“ nach Seltenheitsgewichten) und Regel-Modifikatoren pro Knoten.
 *  - Modifikatoren: { id, label, rules } – rules überschreibt Katalogregeln nur für diese Partie
 *    (Engine-Option „rules“), z. B. { ap_per_turn: 6 } für „+1 AP“. Keine allgemeine Regeländerung.
 *  - encounterFor(): macht aus einem Knoten das Partie-Setup für app.js (dcStart({ roguelite })).
 *  - Speichern/Laden über einen beliebigen Storage (localStorage im Browser, Ersatz im Test).
 *
 * t366 (0.686): Roguelite läuft mit genau 1 Doktrin (Kombination zweier Doktrinen nur im Gefecht);
 * Doktrin beim Laufstart aus den Nationsdoktrinen wählbar; Elite bietet 1 aus 4 (nur Silber/Gold).
 * Design und vorläufige Entscheidungen: docs/design/ROGUELITE_MODUS.md.
 * Im Browser: window.DCRoguelite; in Node: in einen vm-Kontext mit window laden.
 */
(function (root) {
  'use strict';

  /** localStorage-Schlüssel (alle Benutzer, je Benutzer-ID ein Eintrag). */
  var KEY = 'dc_roguelite';
  /** Speicherformat. */
  var SAVE_VERSION = 1;
  /** Kartentypen, die ins Hauptdeck dürfen. */
  var DECK_TYPES = ['Einheit', 'Unterstützung', 'Soforteinsatz', 'Ausrüstung'];
  /** Startdeck: Größe und Zusammensetzung (vorläufig). */
  var START = { size: 20, silver: 0, mix: { 'Einheit': 11, 'Unterstützung': 3, 'Soforteinsatz': 3, 'Ausrüstung': 3 }, maxCopies: 2 };
  /** Kleinste Deckgröße im Roguelite (Rast „Karte abgeben“ geht nicht darunter). */
  var MIN_DECK = 15;
  /** Doktrinen im Roguelite: genau 1 (t366). */
  var DOCTRINES = 1;

  /**
   * Schwierigkeitsstufen: Gegnerdeck und Bot. Bot-Werte überschreiben DCBot-Standardwerte.
   * schloter = gewichteter Zufall (schwach), test = Analyse-Bot (stark).
   */
  var TIERS = {
    1: { deckSize: 20, doctrines: 1, bot: { model: 'schloter', playChance: 60, instantChance: 15, aggression: 35 } },
    2: { deckSize: 24, doctrines: 1, bot: { model: 'schloter', playChance: 80, instantChance: 30, aggression: 50 } },
    3: { deckSize: 30, doctrines: 1, bot: { model: 'test', lookahead: 0, vpLook: 0, probe: 1 } },
    4: { deckSize: 32, doctrines: 1, bot: { model: 'test', lookahead: 1, vpLook: 1, probe: 1 } },
    5: { deckSize: 40, doctrines: 1, bot: { model: 'test', lookahead: 1, vpLook: 1, probe: 1, aggression: 55 } }
  };

  /**
   * Knotentypen. reward.weights = Seltenheitsgewichte je angebotener Karte.
   * fight: Knoten mit Partie; rest: Rast; final: Sieg beendet den Lauf.
   */
  var NODE_TYPES = {
    gefecht: { label: 'Gefecht', fight: true, reward: { choices: 3, weights: { bronze: 70, silver: 25, gold: 5 } } },
    elite: { label: 'Elite', fight: true, reward: { choices: 4, weights: { bronze: 0, silver: 60, gold: 40 } } },
    rast: { label: 'Rast', fight: false, rest: true, reward: { choices: 3, weights: { bronze: 80, silver: 20, gold: 0 } } },
    boss: { label: 'Boss', fight: true, final: true, reward: null }
  };

  /** Regel-Modifikatoren (Beispiele, pro Knoten oder Mission). */
  var MODIFIERS = {
    boss_vp6: { id: 'boss_vp6', label: 'Zähe Verteidigung: 6 Siegpunkte zum Sieg (beide Seiten)', rules: { trophy_vp_to_win: 6 } },
    plus_ap: { id: 'plus_ap', label: '+1 AP pro Zug (beide Seiten)', rules: { ap_per_turn: 6 } }
  };

  /** Run-Karte (vorläufig linear, 7 Knoten). */
  var MAP = [
    { type: 'gefecht', tier: 1 },
    { type: 'gefecht', tier: 2 },
    { type: 'rast' },
    { type: 'elite', tier: 4 },
    { type: 'gefecht', tier: 3 },
    { type: 'rast' },
    { type: 'boss', tier: 5, modifiers: ['boss_vp6'] }
  ];

  /** Meta-Freischaltungen (leicht). t366: „zweite_doktrin“ entfernt (Roguelite = genau 1 Doktrin); derzeit keine. */
  var UNLOCKS = {};
  var REMOVED_UNLOCKS = ['zweite_doktrin'];

  /**
   * Deterministischer Zufall (mulberry32).
   * @param {number} seed
   * @returns {function(): number}
   */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Eigener Zufall pro Schritt: Lauf-Seed + Zähler, damit Speichern/Laden reproduzierbar bleibt. */
  function stepRand(run) {
    run.rolls = (run.rolls || 0) + 1;
    return rng((run.seed ^ Math.imul(run.rolls, 0x9E3779B1)) >>> 0);
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function rarityOf(c) {
    var r = String((c && c.rarity) || 'bronze').toLowerCase();
    return r === 'silber' ? 'silver' : (r === 'gold' || r === 'silver' ? r : 'bronze');
  }
  function catalogOf(catalog) { return catalog || (root && root.DC_CATALOG); }
  function byIdMap(catalog) {
    var m = {};
    (catalogOf(catalog).cards || []).forEach(function (c) { m[c.id] = c; });
    return m;
  }
  function copyLimit(c) {
    if (root && typeof root.DC_deckCopyLimit === 'function') return root.DC_deckCopyLimit(c);
    var r = rarityOf(c);
    return r === 'gold' ? 1 : (r === 'silver' ? 2 : 4);
  }
  /** Nationen mit Starterdeck und Doktrinen. */
  function nations() {
    var d = (root && root.DC_NATION_DECKS) || {};
    return Object.keys(d);
  }
  /** Doktrinen einer Nation (Reihenfolge wie im Starterdeck). */
  function nationDoctrines(nation) {
    var d = root && root.DC_NATION_DECKS && root.DC_NATION_DECKS[nation];
    return d && d.doktrinen ? d.doktrinen.slice() : [];
  }
  /** Spielbare Karten einer Nation (eigene 100) plus neutrale Karten. */
  function nationPool(catalog, nation, withNeutral) {
    return (catalogOf(catalog).cards || []).filter(function (c) {
      if (DECK_TYPES.indexOf(c.typ) < 0) return false;
      if (c.status && c.status !== 'live') return false;
      return c.nation === nation || (withNeutral && c.nation === 'neutral');
    });
  }
  /** Wie oft eine Karte (ID und Name) schon im Deck ist, gemessen am Kopienlimit. */
  function canAdd(deck, card, byId, extraCap) {
    var nm = String(card.name || card.id).trim().toLowerCase();
    var nId = 0, nName = 0;
    deck.forEach(function (id) {
      if (id === card.id) nId++;
      var o = byId[id];
      if (o && String(o.name || o.id).trim().toLowerCase() === nm) nName++;
    });
    var lim = copyLimit(card);
    if (extraCap != null) lim = Math.min(lim, extraCap);
    return nId < lim && nName < lim;
  }

  /**
   * Startdeck einer Nation: START.size Karten (vorläufig nur Bronze; START.silver > 0 ließe Silber zu) nach Kartentyp-Mischung, höchstens
   * START.maxCopies je Karte; genau 1 Doktrin (opts.doctrine, sonst die erste Nationsdoktrin).
   * @param {object} catalog
   * @param {string} nation
   * @param {number} seed
   * @param {{doctrine?: string, size?: number}} [opts]
   * @returns {{cards: string[], doctrines: string[]}}
   */
  function generateStarterDeck(catalog, nation, seed, opts) {
    opts = opts || {};
    var size = opts.size || START.size;
    var rand = rng(seed >>> 0);
    var byId = byIdMap(catalog);
    var pool = shuffle(nationPool(catalog, nation, false), rand);
    if (!pool.length) throw new Error('Roguelite: keine Karten für Nation ' + nation);
    var deck = [];
    var silverLeft = START.silver;
    function take(list, want) {
      var added = 0, pass, i;
      for (pass = 0; pass < START.maxCopies && added < want; pass++) {
        for (i = 0; i < list.length && added < want && deck.length < size; i++) {
          var c = list[i];
          var r = rarityOf(c);
          if (r === 'gold') continue;
          if (r === 'silver') { if (silverLeft <= 0) continue; }
          if (!canAdd(deck, c, byId, START.maxCopies)) continue;
          if (pass === 0 && deck.indexOf(c.id) >= 0) continue;
          deck.push(c.id); added++;
          if (r === 'silver') silverLeft--;
        }
      }
      return added;
    }
    var scale = size / START.size;
    Object.keys(START.mix).forEach(function (typ) {
      take(pool.filter(function (c) { return c.typ === typ && rarityOf(c) === 'bronze'; }), Math.round(START.mix[typ] * scale));
    });
    take(pool.filter(function (c) { return rarityOf(c) === 'silver'; }), silverLeft);
    if (deck.length < size) take(pool, size - deck.length);
    var own = nationDoctrines(nation);
    var doc = opts.doctrine && own.indexOf(opts.doctrine) >= 0 ? opts.doctrine : own[0];
    return { cards: deck, doctrines: doc ? [doc] : [] };
  }

  /**
   * Gegnerdeck für einen Knoten: Karten aus dem Nationspool (alle Seltenheiten, Kopienlimits).
   * @returns {{cards: string[], doctrines: string[]}}
   */
  function generateEnemyDeck(catalog, nation, seed, size, nDocs) {
    var rand = rng(seed >>> 0);
    var byId = byIdMap(catalog);
    var starter = (root.DC_NATION_DECKS[nation] && root.DC_NATION_DECKS[nation].cards) || [];
    var list = shuffle(starter, rand).map(function (id) { return byId[id]; }).filter(Boolean);
    var deck = [];
    list.forEach(function (c) { if (deck.length < size && DECK_TYPES.indexOf(c.typ) >= 0 && canAdd(deck, c, byId)) deck.push(c.id); });
    if (deck.length < size) {
      shuffle(nationPool(catalog, nation, false), rand).forEach(function (c) { if (deck.length < size && canAdd(deck, c, byId)) deck.push(c.id); });
    }
    return { cards: deck, doctrines: nationDoctrines(nation).slice(0, nDocs) };
  }

  /** Knoten aus einer Kartenzeile bauen (auch für Kampagnen-Missionen nutzbar). */
  function buildNode(catalog, def, i, playerNation, seed, rand, tierCap) {
    if (tierCap && def.tier > tierCap) def = Object.assign({}, def, { tier: tierCap });
    var node = { i: i, type: def.type, tier: def.tier || 0, done: false, modifiers: (def.modifiers || []).slice() };
    var nt = NODE_TYPES[def.type];
    if (nt && nt.fight) {
      var tier = TIERS[def.tier] || TIERS[1];
      var foes = nations().filter(function (n) { return n !== playerNation; });
      var nation = def.nation || foes[Math.floor(rand() * foes.length)];
      var d = generateEnemyDeck(catalog, nation, (seed + 7919 * (i + 1)) >>> 0, def.deckSize || tier.deckSize, Math.min(DOCTRINES, def.doctrines || tier.doctrines));
      node.enemy = { nation: nation, name: (nt.label === 'Gefecht' ? '' : nt.label + ' ') + nation, cards: d.cards, doctrines: d.doctrines };
      node.bot = Object.assign({}, tier.bot, def.bot || {});
    }
    return node;
  }

  /** Leerer Speicherstand eines Benutzers. */
  function emptyProfile() { return { run: null, meta: { runs: 0, wins: 0, losses: 0, bestNode: 0, unlocked: [] } }; }

  /**
   * Neuer Lauf.
   * @param {object} catalog
   * @param {string} nation
   * @param {number} seed
   * @param {object} [meta] Meta-Stand (Freischaltungen)
   * @param {{doctrine?: string, deck?: string[], pool?: string[], tierCap?: number}} [opts] gewählte Nationsdoktrin;
   *   t370 (Kampagne): deck = Feldzug-Deck statt Startdeck, pool = erlaubte Belohnungskarten (Bestand),
   *   tierCap = höchste Gegnerstufe (nach Rang); t372: enemy = Gegnernation aller Knoten (Zielgebiet der Weltkarte)
   */
  function newRun(catalog, nation, seed, meta, opts) {
    if (nations().indexOf(nation) < 0) throw new Error('Roguelite: unbekannte Nation ' + nation);
    seed = seed >>> 0;
    opts = opts || {};
    var start = opts.deck ? { cards: opts.deck.slice(), doctrines: [] } : generateStarterDeck(catalog, nation, seed, { doctrine: opts.doctrine });
    if (opts.deck) {
      var own = nationDoctrines(nation);
      var d0 = opts.doctrine && own.indexOf(opts.doctrine) >= 0 ? opts.doctrine : own[0];
      start.doctrines = d0 ? [d0] : [];
    }
    var rand = rng((seed ^ 0xA5A5A5A5) >>> 0);
    var nodes = MAP.map(function (def, i) {
      return buildNode(catalog, opts.enemy ? Object.assign({}, def, { nation: opts.enemy }) : def, i, nation, seed, rand, opts.tierCap);
    });
    var out = {
      v: SAVE_VERSION, seed: seed, rolls: 0, nation: nation, status: 'active',
      deck: start.cards, doctrines: start.doctrines, nodes: nodes, current: 0,
      pending: null, history: [], started: Date.now()
    };
    if (Array.isArray(opts.pool)) out.pool = opts.pool.slice();
    return out;
  }

  function currentNode(run) { return run && run.nodes[run.current] || null; }

  /**
   * Karten-Angebot „1 aus 3“: pro Platz eine Seltenheit nach Gewicht, dann eine Karte dieser Seltenheit
   * aus Nationspool + neutral, die das Kopienlimit im Deck nicht sprengt. Keine Dopplungen im Angebot.
   * @returns {string[]} Karten-IDs
   */
  function rollRewards(catalog, run, weights, n, rand) {
    var byId = byIdMap(catalog);
    var pool = (Array.isArray(run.pool) ? run.pool.map(function (id) { return byId[id]; }).filter(Boolean) : nationPool(catalog, run.nation, true))
      .filter(function (c) { return canAdd(run.deck, c, byId); });
    var out = [];
    var total = 0, k;
    for (k in weights) total += weights[k];
    for (var s = 0; s < (n || 3); s++) {
      var x = rand() * total, rar = 'bronze';
      for (k in weights) { if (x < weights[k]) { rar = k; break; } x -= weights[k]; }
      var cand = pool.filter(function (c) { return rarityOf(c) === rar && out.indexOf(c.id) < 0; });
      if (!cand.length) cand = pool.filter(function (c) { return out.indexOf(c.id) < 0; });
      if (!cand.length) break;
      out.push(cand[Math.floor(rand() * cand.length)].id);
    }
    return out;
  }
  /**
   * Ergebnis einer Partie am aktuellen Knoten eintragen.
   * Sieg: Knoten erledigt, Belohnung anbieten (Boss: Lauf gewonnen). Niederlage/Remis: Lauf verloren.
   * @param {object} catalog
   * @param {object} profile { run, meta }
   * @param {boolean} won
   * @returns {object} profile
   */
  function recordResult(catalog, profile, won) {
    var run = profile.run;
    if (!run || run.status !== 'active' || run.pending) return profile;
    var node = currentNode(run);
    if (!node || !NODE_TYPES[node.type].fight) return profile;
    run.history.push({ i: node.i, type: node.type, won: !!won, at: Date.now() });
    if (!won) {
      run.status = 'lost';
      finishMeta(profile, false);
      return profile;
    }
    node.done = true;
    var nt = NODE_TYPES[node.type];
    if (nt.final) {
      run.status = 'won';
      finishMeta(profile, true);
      return profile;
    }
    var rand = stepRand(run);
    run.pending = { kind: 'cards', options: rollRewards(catalog, run, nt.reward.weights, nt.reward.choices, rand) };
    return profile;
  }
  function finishMeta(profile, won) {
    var m = profile.meta;
    m.runs += 1;
    if (won) m.wins += 1; else m.losses += 1;
    m.bestNode = Math.max(m.bestNode || 0, profile.run.current + (won ? 1 : 0));
    Object.keys(UNLOCKS).forEach(function (k) {
      if (m.wins >= UNLOCKS[k].afterWins && m.unlocked.indexOf(k) < 0) m.unlocked.push(k);
    });
  }
  /** Lauf aufgeben: zählt als Niederlage (Meta), Lauf endet. */
  function abandon(profile) {
    if (!profile.run || profile.run.status !== 'active') return profile;
    profile.run.pending = null; profile.run.pendingNext = null;
    profile.run.status = 'lost';
    profile.run.history.push({ i: profile.run.current, type: 'aufgegeben', won: false, at: Date.now() });
    finishMeta(profile, false);
    return profile;
  }
  function advance(run) {
    run.pending = null;
    run.pendingNext = null;
    if (run.current < run.nodes.length - 1) run.current += 1;
  }

  /**
   * Belohnung wählen (ID aus run.pending.options) oder überspringen (null).
   * @returns {boolean} angenommen
   */
  function chooseReward(catalog, run, id) {
    if (!run || !run.pending) return false;
    var p = run.pending;
    if (id != null) {
      if (p.options.indexOf(id) < 0) return false;
      if (p.kind === 'cards') run.deck.push(id);
    }
    advance(run);
    return true;
  }

  /**
   * Rast am aktuellen Knoten: 'remove' (eine Karte abgeben, nicht unter MIN_DECK) oder 'supply' (Nachschub: 1 aus 3, meist Bronze).
   * @returns {boolean}
   */
  function rest(catalog, run, action, cardId) {
    var node = currentNode(run);
    if (!run || run.status !== 'active' || run.pending || !node || node.type !== 'rast') return false;
    if (action === 'remove') {
      var at = run.deck.indexOf(cardId);
      if (at < 0 || run.deck.length <= MIN_DECK) return false;
      run.deck.splice(at, 1);
      node.done = true; node.choice = 'remove';
      advance(run);
      return true;
    }
    if (action === 'supply') {
      node.done = true; node.choice = 'supply';
      run.pending = { kind: 'cards', options: rollRewards(catalog, run, NODE_TYPES.rast.reward.weights, 3, stepRand(run)) };
      return true;
    }
    return false;
  }

  /** Grundregeln im Roguelite/Kampagne (unabhängig vom Gefecht: 5 Starthand, 5 SP; Boss-Modifikator überschreibt auf 6 SP). */
  var BASE_RULES = { hand_start: 5, trophy_vp_to_win: 5, vp_to_win: 5 };

  /** Summe der Regel-Overrides aller Modifikatoren eines Knotens. */
  function rulesFor(node) {
    var out = Object.assign({}, BASE_RULES);
    (node && node.modifiers || []).forEach(function (id) {
      var m = MODIFIERS[id];
      if (m && m.rules) Object.keys(m.rules).forEach(function (k) { out[k] = m.rules[k]; });
    });
    return out;
  }

  /**
   * Partie-Setup für den aktuellen Kampfknoten (wird an dcStart({ roguelite }) übergeben).
   * @returns {object|null}
   */
  function encounterFor(run) {
    var node = currentNode(run);
    if (!run || run.status !== 'active' || run.pending || !node || !NODE_TYPES[node.type].fight) return null;
    return {
      node: node.i, type: node.type,
      deck0: run.deck.slice(), doctrine0: run.doctrines.slice(),
      deck1: node.enemy.cards.slice(), doctrine1: node.enemy.doctrines.slice(),
      rank: run.campaign ? run.campaign.rankId : null,
      enemyName: node.enemy.name, botCfg: Object.assign({}, node.bot), rules: rulesFor(node),
      modifiers: node.modifiers.map(function (id) { return MODIFIERS[id] ? MODIFIERS[id].label : id; })
    };
  }

  /* ---------- Speichern ---------- */
  function readAll(storage) {
    try {
      var raw = storage && storage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || o.v !== SAVE_VERSION || typeof o.users !== 'object' || !o.users) return { v: SAVE_VERSION, users: {} };
      return o;
    } catch (e) { return { v: SAVE_VERSION, users: {} }; }
  }
  /**
   * Stand eines Benutzers laden (fehlt/kaputt → leer).
   * @param {Storage} storage
   * @param {string} uid
   */
  function load(storage, uid) {
    var p = readAll(storage).users[uid || '_'];
    if (!p || typeof p !== 'object') return emptyProfile();
    var e = emptyProfile();
    p.meta = Object.assign(e.meta, p.meta || {});
    if (!Array.isArray(p.meta.unlocked)) p.meta.unlocked = [];
    if (p.run && (!Array.isArray(p.run.deck) || !Array.isArray(p.run.nodes) || p.run.v !== SAVE_VERSION)) p.run = null;
    if (!('run' in p)) p.run = null;
    migrate(p);
    return p;
  }
  /**
   * t366: Stände aus 0.684 angleichen – Lauf auf genau 1 Doktrin (die erste) kürzen, offene Doktrinwahl
   * verwerfen (der Lauf geht zum nächsten Knoten), entfernte Freischaltungen streichen.
   * @param {object} p Profil
   * @returns {boolean} geändert
   */
  function migrate(p) {
    var changed = false;
    var before = p.meta.unlocked.length;
    p.meta.unlocked = p.meta.unlocked.filter(function (k) { return REMOVED_UNLOCKS.indexOf(k) < 0; });
    if (p.meta.unlocked.length !== before) changed = true;
    var run = p.run;
    if (!run) return changed;
    if (!Array.isArray(run.doctrines)) { run.doctrines = []; changed = true; }
    if (run.doctrines.length > DOCTRINES) { run.doctrines = run.doctrines.slice(0, DOCTRINES); changed = true; }
    if (!run.doctrines.length && nationDoctrines(run.nation).length) { run.doctrines = nationDoctrines(run.nation).slice(0, 1); changed = true; }
    if (run.pendingNext) { run.pendingNext = null; changed = true; }
    if (run.pending && run.pending.kind === 'doctrine') {
      changed = true;
      if (run.status === 'active') advance(run); else run.pending = null;
    }
    (run.nodes || []).forEach(function (n) {
      if (n.enemy && n.enemy.doctrines && n.enemy.doctrines.length > DOCTRINES) { n.enemy.doctrines = n.enemy.doctrines.slice(0, DOCTRINES); changed = true; }
    });
    return changed;
  }
  /** Stand eines Benutzers speichern. */
  function save(storage, uid, profile) {
    var all = readAll(storage);
    all.users[uid || '_'] = profile;
    storage.setItem(KEY, JSON.stringify(all));
    return profile;
  }
  /** Lauf eines Benutzers verwerfen (Meta bleibt). */
  function clearRun(storage, uid) {
    var p = load(storage, uid);
    p.run = null;
    return save(storage, uid, p);
  }

  var api = {
    KEY: KEY, SAVE_VERSION: SAVE_VERSION, START: START, MIN_DECK: MIN_DECK, DOCTRINES: DOCTRINES, nationDoctrines: nationDoctrines, migrate: migrate, TIERS: TIERS, NODE_TYPES: NODE_TYPES,
    MODIFIERS: MODIFIERS, MAP: MAP, UNLOCKS: UNLOCKS,
    rng: rng, nations: nations, nationPool: nationPool, rarityOf: rarityOf,
    generateStarterDeck: generateStarterDeck, generateEnemyDeck: generateEnemyDeck, buildNode: buildNode,
    newRun: newRun, currentNode: currentNode, rollRewards: rollRewards,
    recordResult: recordResult, abandon: abandon, chooseReward: chooseReward, rest: rest, rulesFor: rulesFor, encounterFor: encounterFor,
    emptyProfile: emptyProfile, load: load, save: save, clearRun: clearRun
  };
  root.DCRoguelite = api;
})(typeof window !== 'undefined' ? window : this);
