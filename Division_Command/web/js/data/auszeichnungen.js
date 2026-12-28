/**
 * v0.742: Spangen & Orden – Auszeichnungen der Offiziersakte.
 * Katalog (6 Spangen für einfachere/fortlaufende Leistungen, 6 Orden für schwierige Errungenschaften),
 * Offiziersstatistik je Benutzer (Feld „auszeichnungen“ in der Offiziersakte dc_users), Gefechtsverfolgung, Freischaltung,
 * rückwirkende Auswertung (Tutorial, Kampagne) und die Anzeige in der Offiziersakte samt Detailansicht.
 * Export: window.DCAwards (auch per require in Node-Tests).
 */
(function (root) {
  'use strict';
  var TIERS = ['bronze', 'silber', 'gold'];
  var TIER_LABEL = { bronze: 'Bronze', silber: 'Silber', gold: 'Gold' };

  var CATALOG = [
    { id: 'spange_ausbildung', kind: 'spange', name: 'Ausbildungsspange', stat: 'tutorial', tiers: [{ tier: 'bronze', need: 1 }],
      desc: 'Das Tutorial abgeschlossen.' },
    { id: 'spange_gefecht', kind: 'spange', name: 'Gefechtsspange', stat: 'wins', tiers: [{ tier: 'bronze', need: 1 }, { tier: 'silber', need: 10 }, { tier: 'gold', need: 25 }],
      desc: 'Gefechte gewonnen.' },
    { id: 'spange_kommando', kind: 'spange', name: 'Kommandospange', stat: 'played', tiers: [{ tier: 'bronze', need: 5 }, { tier: 'silber', need: 25 }, { tier: 'gold', need: 50 }],
      desc: 'Gefechte vollständig gespielt.' },
    { id: 'spange_front', kind: 'spange', name: 'Frontspange', stat: 'nml', tiers: [{ tier: 'bronze', need: 5 }, { tier: 'silber', need: 25 }, { tier: 'gold', need: 75 }],
      desc: 'Niemandsland-Karten und -Effekte ausgespielt.' },
    { id: 'spange_flanke', kind: 'spange', name: 'Flankenspange', stat: 'flank', tiers: [{ tier: 'bronze', need: 3 }, { tier: 'silber', need: 15 }, { tier: 'gold', need: 40 }],
      desc: 'Angriffe über die Flanken (links/rechts) geführt oder Siege mit eigenem Flanken-Durchbruch.' },
    { id: 'spange_doktrin', kind: 'spange', name: 'Doktrinspange', stat: 'doctrines', tiers: [{ tier: 'bronze', need: 3 }, { tier: 'silber', need: 9 }, { tier: 'gold', need: 18 }],
      desc: 'Siege mit verschiedenen Doktrinen errungen.' },
    { id: 'orden_siegpunkt', kind: 'orden', name: 'Siegpunkt-Kreuz', stat: 'vpWins', tiers: [{ tier: 'bronze', need: 1 }, { tier: 'silber', need: 5 }, { tier: 'gold', need: 15 }],
      desc: 'Siege durch Erreichen der Siegpunkte.' },
    { id: 'orden_generalstab', kind: 'orden', name: 'Generalstabs-Orden', stat: 'generalstabWins', tiers: [{ tier: 'bronze', need: 1 }, { tier: 'silber', need: 5 }, { tier: 'gold', need: 15 }],
      desc: 'Siege gegen den Bot auf Schwierigkeit „Generalstab“.' },
    { id: 'orden_feldzug', kind: 'orden', name: 'Feldzug-Stern', stat: 'campaignWins', tiers: [{ tier: 'bronze', need: 1 }, { tier: 'silber', need: 3 }, { tier: 'gold', need: 9 }],
      desc: 'Komplette Feldzüge gewonnen.' },
    { id: 'orden_vereint', kind: 'orden', name: 'Orden der Vereinten Front', stat: 'nations', tiers: [{ tier: 'bronze', need: 3 }, { tier: 'silber', need: 6 }, { tier: 'gold', need: 9 }],
      desc: 'Siege mit verschiedenen Nationen.' },
    { id: 'orden_unerschuetterlich', kind: 'orden', name: 'Orden der Unerschütterlichkeit', stat: 'cleanWins', tiers: [{ tier: 'gold', need: 1 }],
      desc: 'Ein Gefecht gewonnen, ohne einen gegnerischen Frontdurchbruch zu erleiden.' },
    { id: 'orden_wende', kind: 'orden', name: 'Orden der Wende', stat: 'comebackWins', tiers: [{ tier: 'gold', need: 1 }],
      desc: 'Ein Gefecht gewonnen nach einem Rückstand von mindestens 4 Siegpunkten.' }
  ];

  function emptyStats() {
    return { tutorial: 0, played: 0, wins: 0, nml: 0, flank: 0, doctrines: [], nations: [], vpWins: 0, generalstabWins: 0,
      campaignWins: 0, cleanWins: 0, comebackWins: 0, awards: {} };
  }
  function normStats(s) {
    var e = emptyStats();
    if (!s || typeof s !== 'object') return e;
    Object.keys(e).forEach(function (k) {
      if (k === 'awards') return;
      if (Array.isArray(e[k])) e[k] = Array.isArray(s[k]) ? s[k].filter(function (x, i, a) { return typeof x === 'string' && a.indexOf(x) === i; }) : [];
      else e[k] = Math.max(0, Number(s[k]) || 0);
    });
    if (s.awards && typeof s.awards === 'object') {
      Object.keys(s.awards).forEach(function (id) {
        var a = s.awards[id];
        if (a && typeof a === 'object') e.awards[id] = { tier: a.tier || null, dates: Object.assign({}, a.dates || {}) };
      });
    }
    return e;
  }
  function storageOf(storage) {
    if (storage) return storage;
    try { return root.localStorage || null; } catch (e) { return null; }
  }
  /* Gespeichert wird im Benutzerobjekt der Offiziersakte (dc_users[i].auszeichnungen), damit kein neuer
     Speicherschlüssel entsteht (das Tutorial darf nur seinen eigenen Merker schreiben). Ohne angelegten
     Offizier wird nichts gespeichert; die rückwirkende Auswertung holt Tutorial/Kampagne später nach. */
  function usersOf(st) {
    try { var l = JSON.parse((st && st.getItem('dc_users')) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function activeUid(storage) {
    var st = storageOf(storage);
    var list = usersOf(st);
    var id = null;
    try { id = st && st.getItem('dc_user_active'); } catch (e) { id = null; }
    var u = list.filter(function (x) { return x && x.id === id; })[0] || list[0];
    return (u && u.id) || '_';
  }
  function loadStats(storage, uid) {
    var st = storageOf(storage);
    uid = uid || activeUid(storage);
    var u = usersOf(st).filter(function (x) { return x && x.id === uid; })[0];
    return normStats(u && u.auszeichnungen);
  }
  function saveStats(storage, uid, stats) {
    var st = storageOf(storage);
    if (!st) return;
    uid = uid || activeUid(storage);
    var list = usersOf(st);
    var u = list.filter(function (x) { return x && x.id === uid; })[0];
    if (!u) return; // noch keine Offiziersakte angelegt
    u.auszeichnungen = stats;
    try { st.setItem('dc_users', JSON.stringify(list)); } catch (e) { /* Speicher voll/gesperrt */ }
  }

  function byId(id) { for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i]; return null; }
  function valueOf(stats, def) {
    var v = stats[def.stat];
    return Array.isArray(v) ? v.length : (Number(v) || 0);
  }
  function tierIndex(t) { return t ? TIERS.indexOf(t) : -1; }
  /** Höchste erreichte Stufe laut Wert (oder null). */
  function tierFor(def, value) {
    var best = null;
    def.tiers.forEach(function (t) { if (value >= t.need) best = t.tier; });
    return best;
  }
  function nextTier(def, tier) {
    var i = tierIndex(tier);
    return def.tiers[i + 1] || null;
  }
  function assetFor(def, tier) {
    return 'assets/medals/' + def.id + '_' + (tier || def.tiers[0].tier) + '.webp';
  }

  /** Rückwirkend: Tutorial-Merker und Kampagnenstand des Benutzers einrechnen. */
  function retro(storage, uid, stats) {
    var st = storageOf(storage);
    try {
      var t = JSON.parse((st && st.getItem('dc_tutorial_done')) || 'null');
      if (t && t.how === 'done') stats.tutorial = 1;
    } catch (e) { /* ignorieren */ }
    try {
      if (root.DCCampaign && st) {
        var p = root.DCCampaign.load(st, uid || activeUid(storage));
        var wins = 0;
        Object.keys((p && p.nations) || {}).forEach(function (n) {
          var w = Number(p.nations[n] && p.nations[n].stats && p.nations[n].stats.wins) || 0;
          wins += w;
          if (w > 0 && stats.nations.indexOf(n) < 0) stats.nations.push(n);
        });
        if (wins > stats.campaignWins) stats.campaignWins = wins;
      }
    } catch (e2) { /* ignorieren */ }
    return stats;
  }

  /**
   * Stufen neu bestimmen; neu erreichte Stufen mit Datum vermerken.
   * @returns {Array<{id:string,name:string,kind:string,tier:string}>} neu freigeschaltete Stufen
   */
  function evaluate(stats, now) {
    var fresh = [];
    var at = now || new Date().toISOString();
    CATALOG.forEach(function (def) {
      var v = valueOf(stats, def);
      var want = tierFor(def, v);
      var cur = stats.awards[def.id] || { tier: null, dates: {} };
      def.tiers.forEach(function (t) {
        if (v >= t.need && !cur.dates[t.tier]) {
          cur.dates[t.tier] = at;
          if (tierIndex(t.tier) > tierIndex(cur.tier)) fresh.push({ id: def.id, name: def.name, kind: def.kind, tier: t.tier });
        }
      });
      if (tierIndex(want) > tierIndex(cur.tier)) cur.tier = want;
      stats.awards[def.id] = cur;
    });
    return fresh;
  }

  /** Stand laden, rückwirkend ergänzen, auswerten, speichern. */
  function refresh(storage, uid) {
    uid = uid || activeUid(storage);
    var stats = loadStats(storage, uid);
    retro(storage, uid, stats);
    var fresh = evaluate(stats);
    saveStats(storage, uid, stats);
    return { stats: stats, fresh: fresh, uid: uid };
  }

  /* ---------------- Gefechtsverfolgung ---------------- */
  var track = null;
  var lastFresh = [];
  var pendingFresh = [];

  function isNmlCard(def) {
    if (!def) return false;
    if (/^dc_nml_/.test(def.id || '')) return true;
    if (/^dc_so_(minenfeld|stacheldraht|panzersperre|giftgas|leuchtmunition|scheinmine|krater|nebel)/.test(def.id || '')) return true;
    return (def.effects || []).some(function (e) { return /^(NML_|LAY_NML|LAY_MINE|MINE_TOKEN|FOG_TOKEN|NML_DROP)/.test(String(e && e.code || '')); });
  }
  function deckNation(engine, ids) {
    var count = {}, best = null;
    (ids || []).forEach(function (id) {
      var c = engine.byId && engine.byId[id];
      var n = c && c.nation;
      if (!n || String(n).toLowerCase() === 'neutral') return;
      count[n] = (count[n] || 0) + 1;
      if (!best || count[n] > count[best]) best = n;
    });
    return best;
  }
  function vpOf(st, pid) { return Number(st.players[pid] && st.players[pid].vp) || 0; }
  function sample(st) {
    if (!track || !st || !st.players) return;
    var d = vpOf(st, track.opp) - vpOf(st, track.you);
    if (d > track.maxDeficit) track.maxDeficit = d;
  }
  function breakthroughsBy(st, pid) {
    var p = st.players[pid];
    return Number(p && p.trophy && p.trophy.sources && p.trophy.sources.durchbruch) || 0;
  }
  function flankBreakthroughsBy(st, pid) {
    var p = st.players[pid];
    var c = p && p.trophy && p.trophy.durchbruchClaims;
    return c ? (Number(c.L) || 0) + (Number(c.R) || 0) : 0;
  }

  function observe(engine, action, res) {
    if (!track || track.engine !== engine || !action) return;
    try {
      var ok = !res || res.ok !== false;
      var b = track.pending;
      track.pending = null;
      if (ok && b && action.player === track.you) {
        if (action.type === 'PLAY' && b.card && isNmlCard(b.card)) track.nml++;
        if (action.type === 'ATTACK' && (b.section === 'L' || b.section === 'R')) track.flank++;
      }
      sample(engine.state);
    } catch (e) { /* Auszeichnungen dürfen das Spiel nie stören */ }
  }
  function before(engine, action) {
    if (!track || track.engine !== engine || !action) return;
    try {
      var info = {};
      if (action.type === 'PLAY' && action.uid) {
        var p = engine.player(action.player);
        var c = p && p.hand.filter(function (x) { return x.uid === action.uid; })[0];
        info.card = c ? engine.defOf(c) : null;
      }
      if (action.type === 'ATTACK' && action.uid) {
        var loc = engine.findInst(action.uid);
        info.section = loc && loc.section;
      }
      track.pending = info;
      sample(engine.state);
    } catch (e) { track.pending = null; }
  }
  function hook(engine) {
    if (!engine || engine._dcAwardsHooked) return;
    var raw = engine.dispatch;
    engine.dispatch = function (action) {
      before(engine, action);
      var res = raw.apply(this, arguments);
      observe(engine, action, res);
      return res;
    };
    engine._dcAwardsHooked = true;
  }

  /**
   * Neue Partie beginnt.
   * @param {object} engine
   * @param {{mode:string, you:number, difficulty?:string, deck?:string[], doctrines?:string[], nation?:string, campaign?:boolean}} ctx
   */
  function beginMatch(engine, ctx) {
    track = null;
    lastFresh = [];
    pendingFresh = [];
    if (!engine || !engine.state) return;
    ctx = ctx || {};
    if (ctx.mode === 'tutorial' || ctx.mode === 'hotseat') return; // Tutorial hat eigene Spange; Hotseat ohne eindeutigen Offizier
    var you = ctx.you === 1 ? 1 : 0;
    var doctrines = (ctx.doctrines || (engine.state.players[you].doctrines || []).map(function (d) { return d.id || d.cardId; })).slice();
    var nation = ctx.nation || deckNation(engine, ctx.deck) || null;
    if (!nation && ctx.campaign) {
      try { var cp = root.DCCampaign.load(root.localStorage, activeUid()); nation = cp && cp.active; } catch (e) { /* ignorieren */ }
    }
    track = { engine: engine, you: you, opp: 1 - you, mode: ctx.mode, difficulty: ctx.difficulty || null, doctrines: doctrines,
      nation: nation, campaign: !!ctx.campaign, nml: 0, flank: 0, maxDeficit: 0, pending: null, recorded: false };
    hook(engine);
    sample(engine.state);
  }

  /** Partie beendet: Statistik fortschreiben und neue Stufen zurückgeben. */
  function endMatch(st, storage) {
    if (!track || track.recorded || !st) return [];
    var engine = track.engine;
    if (engine && engine.state && engine.state !== st && engine.state.winner == null && st.winner == null) return [];
    track.recorded = true;
    sample(st);
    var uid = activeUid(storage);
    var stats = loadStats(storage, uid);
    retro(storage, uid, stats);
    stats.played++;
    var won = st.winner === track.you;
    if (won) {
      stats.wins++;
      var reason = String(st.endReason || '');
      if (/Siegpunkte/.test(reason)) stats.vpWins++;
      if (track.mode === 'bot' && String(track.difficulty || '').toLowerCase() === 'generalstab') stats.generalstabWins++;
      track.doctrines.forEach(function (d) { if (d && stats.doctrines.indexOf(d) < 0) stats.doctrines.push(d); });
      if (track.nation && stats.nations.indexOf(track.nation) < 0) stats.nations.push(track.nation);
      if (breakthroughsBy(st, track.opp) === 0) stats.cleanWins++;
      if (track.maxDeficit >= 4) stats.comebackWins++;
      if (flankBreakthroughsBy(st, track.you) > 0) stats.flank++;
    }
    stats.nml += track.nml;
    stats.flank += track.flank;
    var fresh = evaluate(stats);
    saveStats(storage, uid, stats);
    pendingFresh.forEach(function (f) { if (!fresh.some(function (x) { return x.id === f.id && x.tier === f.tier; })) fresh.push(f); });
    pendingFresh = [];
    lastFresh = fresh;
    return fresh;
  }

  /** Tutorial abgeschlossen (nicht übersprungen). */
  function tutorialDone(storage) {
    var uid = activeUid(storage);
    var stats = loadStats(storage, uid);
    stats.tutorial = 1;
    retro(storage, uid, stats);
    var fresh = evaluate(stats);
    saveStats(storage, uid, stats);
    if (fresh.length) showToast(fresh);
    return fresh;
  }
  /** Kampagnenstand geändert (Feldzug gewonnen o. ä.). */
  function campaignChanged(storage) {
    var r = refresh(storage);
    r.fresh.forEach(function (f) { if (!pendingFresh.some(function (x) { return x.id === f.id && x.tier === f.tier; })) pendingFresh.push(f); });
    if (r.fresh.length) lastFresh = r.fresh;
    return r.fresh;
  }

  /* ---------------- Anzeige ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
  }
  function kindLabel(k) { return k === 'orden' ? 'Orden' : 'Spange'; }

  function tileHtml(def, stats) {
    var a = stats.awards[def.id] || { tier: null, dates: {} };
    var v = valueOf(stats, def);
    var nx = nextTier(def, a.tier);
    var base = nx ? (a.tier ? def.tiers[tierIndex(a.tier)].need : 0) : 0;
    var pct = nx ? Math.max(0, Math.min(100, Math.round(((v - base) / Math.max(1, nx.need - base)) * 100))) : 100;
    var prog = nx ? (Math.min(v, nx.need) + ' / ' + nx.need + ' → ' + TIER_LABEL[nx.tier]) : 'Höchste Stufe erreicht';
    if (def.tiers.length === 1) prog = a.tier ? 'Verliehen' : (Math.min(v, 1) + ' / 1');
    return '<button type="button" class="aw-tile' + (a.tier ? ' aw-earned aw-' + a.tier : ' aw-locked') + ' aw-kind-' + def.kind + '" data-award="' + def.id + '" aria-haspopup="dialog">' +
      '<span class="aw-imgwrap"><img class="aw-img" src="' + assetFor(def, a.tier) + '" alt="' + esc(def.name) + '" loading="lazy" decoding="async"></span>' +
      '<span class="aw-name">' + esc(def.name) + '</span>' +
      '<span class="aw-tier">' + (a.tier ? TIER_LABEL[a.tier] : 'Gesperrt') + '</span>' +
      '<span class="aw-bar" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
      '<span class="aw-prog">' + esc(prog) + '</span>' +
      '</button>';
  }

  function renderAkte(storage) {
    var scr = typeof document !== 'undefined' && document.getElementById('scr-user');
    if (!scr) return;
    var sec = document.getElementById('aw-section');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'aw-section';
      sec.className = 'aw-section';
      sec.setAttribute('aria-labelledby', 'aw-title');
      var row = scr.querySelector('.ui-user-new');
      var bar = scr.querySelector('.menu.ui-actionbar');
      scr.insertBefore(sec, row || bar || null);
    }
    var r = refresh(storage);
    var stats = r.stats;
    function group(kind, label) {
      var defs = CATALOG.filter(function (d) { return d.kind === kind; });
      var n = defs.filter(function (d) { var a = stats.awards[d.id]; return a && a.tier; }).length;
      return '<div class="aw-group" data-kind="' + kind + '"><h3 class="aw-group-title">' + label + ' · ' + n + '/' + defs.length + '</h3>' +
        '<div class="aw-grid aw-grid-' + kind + '">' + defs.map(function (d) { return tileHtml(d, stats); }).join('') + '</div></div>';
    }
    sec.innerHTML = '<h2 class="aw-title" id="aw-title">Auszeichnungen</h2>' + group('orden', 'Orden') + group('spange', 'Spangen');
    Array.prototype.forEach.call(sec.querySelectorAll('.aw-tile'), function (b) {
      b.addEventListener('click', function () { openDetail(b.getAttribute('data-award'), storage); });
    });
  }

  var detailPrev = null;
  function openDetail(id, storage) {
    var def = byId(id);
    if (!def) return;
    closeDetail();
    var stats = loadStats(storage);
    var a = stats.awards[id] || { tier: null, dates: {} };
    var v = valueOf(stats, def);
    detailPrev = document.activeElement;
    var ov = document.createElement('div');
    ov.id = 'aw-detail';
    ov.className = 'aw-detail modal-layer'; // modal-layer: generische Dialogbehandlung (Schließen/Ausblenden) erkennt die Detailansicht
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'aw-detail-title');
    var rows = def.tiers.map(function (t) {
      var got = !!a.dates[t.tier] || v >= t.need;
      return '<li class="aw-step' + (got ? ' got' : '') + ' aw-' + t.tier + '"><span class="aw-check" aria-hidden="true">' + (got ? '✓' : '○') + '</span>' +
        '<img src="assets/medals/' + def.id + '_' + t.tier + '.webp" alt="">' +
        '<span class="aw-step-txt"><b>' + TIER_LABEL[t.tier] + '</b> · ' + t.need + (def.tiers.length === 1 ? '' : '') +
        (got && a.dates[t.tier] ? ' · verliehen am ' + fmtDate(a.dates[t.tier]) : (got ? ' · verliehen' : '')) + '</span></li>';
    }).join('');
    var unit = Array.isArray(stats[def.stat]) ? 'verschieden' : '';
    ov.innerHTML = '<div class="aw-detail-panel">' +
      '<button type="button" class="aw-close" aria-label="Schließen">×</button>' +
      '<div class="aw-detail-img"><img src="' + assetFor(def, a.tier) + '" alt="' + esc(def.name) + '"></div>' +
      '<div class="aw-detail-txt">' +
      '<p class="aw-detail-kind">' + kindLabel(def.kind) + ' · ' + (def.tiers.length === 3 ? 'Bronze, Silber, Gold' : TIER_LABEL[def.tiers[0].tier]) + '</p>' +
      '<h2 id="aw-detail-title">' + esc(def.name) + '</h2>' +
      '<p class="aw-detail-desc">' + esc(def.desc) + '</p>' +
      '<p class="aw-detail-tier">Aktuelle Stufe: <b>' + (a.tier ? TIER_LABEL[a.tier] : 'Gesperrt') + '</b></p>' +
      '<p class="aw-detail-prog">Fortschritt: ' + v + (unit ? ' (' + unit + ')' : '') + '</p>' +
      '<ul class="aw-steps">' + rows + '</ul>' +
      '</div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (ev) { if (ev.target === ov || (ev.target.closest && ev.target.closest('.aw-close'))) closeDetail(); });
    ov.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeDetail(); }
      if (ev.key === 'Tab') { ev.preventDefault(); var c = ov.querySelector('.aw-close'); if (c) c.focus(); }
    });
    var c = ov.querySelector('.aw-close');
    if (c) c.focus();
  }
  function closeDetail() {
    var ov = typeof document !== 'undefined' && document.getElementById('aw-detail');
    if (ov) ov.remove();
    if (detailPrev && detailPrev.focus && detailPrev.isConnected !== false) { try { detailPrev.focus(); } catch (e) { /* ignorieren */ } }
    detailPrev = null;
  }

  /** Hinweis auf dem Endbildschirm (nicht blockierend, ohne neue Knöpfe). */
  function showEndNotice(fresh) {
    fresh = fresh || lastFresh;
    if (!fresh || !fresh.length || typeof document === 'undefined') return;
    var panel = document.querySelector('#dc-end-screen .dc-end-panel');
    if (!panel || panel.querySelector('.aw-end-notice')) return;
    var n = document.createElement('div');
    n.className = 'aw-end-notice';
    n.setAttribute('role', 'status');
    n.innerHTML = '<span class="aw-end-title">Neue Auszeichnung' + (fresh.length > 1 ? 'en' : '') + '</span>' + fresh.map(function (f) {
      return '<span class="aw-end-item"><img src="' + assetFor(byId(f.id), f.tier) + '" alt="">' + esc(f.name) + ' · ' + TIER_LABEL[f.tier] + '</span>';
    }).join('');
    var btns = panel.querySelector('.dc-end-buttons');
    panel.insertBefore(n, btns || null);
  }
  var toastTimer = null;
  function showToast(fresh) {
    if (!fresh || !fresh.length || typeof document === 'undefined') return;
    var old = document.getElementById('aw-toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.id = 'aw-toast';
    t.className = 'aw-end-notice aw-toast';
    t.setAttribute('role', 'status');
    t.innerHTML = '<span class="aw-end-title">Neue Auszeichnung' + (fresh.length > 1 ? 'en' : '') + '</span>' + fresh.map(function (f) {
      return '<span class="aw-end-item"><img src="' + assetFor(byId(f.id), f.tier) + '" alt="">' + esc(f.name) + ' · ' + TIER_LABEL[f.tier] + '</span>';
    }).join('');
    document.body.appendChild(t);
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (t.parentNode) t.remove(); }, 7000);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && document.getElementById('aw-detail')) { closeDetail(); }
    });
  }

  var api = { CATALOG: CATALOG, TIERS: TIERS, TIER_LABEL: TIER_LABEL, emptyStats: emptyStats, loadStats: loadStats, saveStats: saveStats,
    activeUid: activeUid, valueOf: valueOf, tierFor: tierFor, evaluate: evaluate, retro: retro, refresh: refresh, isNmlCard: isNmlCard,
    beginMatch: beginMatch, endMatch: endMatch, tutorialDone: tutorialDone, campaignChanged: campaignChanged, renderAkte: renderAkte,
    openDetail: openDetail, closeDetail: closeDetail, showEndNotice: showEndNotice, showToast: showToast, assetFor: assetFor,
    _track: function () { return track; }, _lastFresh: function () { return lastFresh; } };
  root.DCAwards = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
