/**
 * v0.746: In-Game-Report – während der Partie jederzeit einen Fehlerbericht mit Zeitpunkt,
 * Zug, Phase, Spielstand und Position im Zeitstrahl erfassen. Die Reports hängen an der
 * laufenden Partie (DCPlayLogger.getCurrent().reports) und landen beim Export automatisch
 * in der Auswertungsdatei der Partie (logs/<id>.json mit reports[] + zeitstrahl[],
 * auswertung/<id>.md mit Zeitstrahl und Abschnitt „Reports / Fehlerberichte“).
 * Es wird kein localStorage benutzt; ohne Partie-Logger (Tutorial) bleiben Reports nur im Speicher.
 */
(function (global) {
  'use strict';

  var CATEGORIES = ['Bug', 'Regel / Effekt', 'UI / Darstellung', 'Balance', 'Sonstiges'];
  var PHASES = { main: 'Hauptphase', mulligan: 'Mulligan', coin: 'Münzwurf', gameover: 'Partie beendet', deploy: 'Aufstellung', react: 'Reaktion' };
  var SECTIONS = ['L', 'C', 'R'];
  var SEC_LABEL = { L: 'Links', C: 'Mitte', R: 'Rechts' };

  var reports = [];      // Reports der laufenden Partie
  var markers = [];      // Protokollzeilen der Reports { at, msg, id }
  var seq = 0;
  var boundEngine = null;
  var startedAtMs = 0;
  var startedAtIso = null;
  var matchMode = null;
  var matchYou = 0;
  var logged = false;     // Partie wird vom Partie-Logger aufgezeichnet (nicht im Tutorial)
  var loggedGameId = null;
  var modal = null;
  var prevFocus = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localTime(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m >= 60 ? Math.floor(m / 60) + ':' + pad(m % 60) : String(m)) + ':' + pad(s);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function clone(v) { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; } }
  function phaseLabel(st) {
    var p = PHASES[st.phase] || st.phase || '—';
    if (st.pending && st.pending.kind) p += ' (Auswahl: ' + st.pending.kind + ')';
    return p;
  }

  function loggerCurrent(engine) {
    try {
      if (!logged || !global.DCPlayLogger || !DCPlayLogger.getCurrent) return null;
      var cur = DCPlayLogger.getCurrent() || null;
      return cur && (!loggedGameId || cur.id === loggedGameId) ? cur : null;
    } catch (e) { return null; }
  }

  /** Neue Partie: Reports, Zähler und Startzeit zurücksetzen. */
  function beginMatch(engine, opts) {
    opts = opts || {};
    reports = [];
    markers = [];
    seq = 0;
    boundEngine = engine || null;
    matchMode = opts.mode || (engine && engine.state && engine.state.mode) || null;
    matchYou = opts.you != null ? opts.you : 0;
    logged = !!opts.logged;
    loggedGameId = null;
    var cur = loggerCurrent(engine);
    if (cur) loggedGameId = cur.id;
    startedAtIso = (cur && cur.startedAt) || new Date().toISOString();
    startedAtMs = Date.parse(startedAtIso) || Date.now();
    if (cur) { cur.reports = []; delete cur.zeitstrahl; }
    closeModal();
    updateBadge();
  }

  function ensureMatch(engine) {
    if (engine && engine !== boundEngine) beginMatch(engine, { mode: engine.state && engine.state.mode, you: global.dcViewer });
  }

  function viewerOf(engine) {
    if (global.dcViewer === 0 || global.dcViewer === 1) return global.dcViewer;
    return matchYou === 1 ? 1 : 0;
  }

  function cardInfo(engine, inst, hideFacedown) {
    if (!inst) return null;
    var def = engine.defOf(inst) || {};
    if (hideFacedown && inst.facedown) return { id: null, name: 'verdeckt', facedown: true };
    var ad = engine.currentAtkDef ? engine.currentAtkDef(inst) : { atk: inst.atk, def: inst.def };
    var out = { id: def.id || inst.cardId || null, name: def.name || '?', uid: inst.uid, atk: ad.atk, def: ad.def };
    if (inst.defMax != null && inst.def !== inst.defMax) out.defMax = inst.defMax;
    if (inst.facedown) out.facedown = true;
    if (inst.tapped) out.tapped = true;
    if (inst.attackUsed) out.attackUsed = true;
    var att = (inst.attachments || []).map(function (a) { var d = engine.defOf(a) || {}; return d.name || a.cardId || '?'; });
    if (att.length) out.attachments = att;
    if (inst.tokens && inst.tokens.length) out.tokens = clone(inst.tokens);
    var flags = {};
    Object.keys(inst.flags || {}).sort().forEach(function (k) {
      var v = inst.flags[k];
      if (k === 'srcCard') return;
      if (v == null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') flags[k] = v;
    });
    if (Object.keys(flags).length) out.flags = flags;
    return out;
  }

  function nmlInfo(engine, inst, viewer, owner) {
    if (!inst) return null;
    var o = cardInfo(engine, inst, owner !== viewer);
    if (inst.flags && inst.flags.type) o.type = inst.flags.type;
    if (inst.flags && inst.flags.turns != null) o.turnsLeft = inst.flags.turns;
    if (inst.flags && inst.flags.by != null) o.by = inst.flags.by;
    if (inst.charges != null) o.charges = inst.charges;
    return o;
  }

  /** Kompakter, deterministischer Spielstand aus Sicht des Spielers (gegnerische Hand nur als Anzahl). */
  function snapshot(engine, viewer) {
    var st = engine.state;
    if (viewer == null) viewer = viewerOf(engine);
    var snap = {
      turn: st.turn,
      activePlayer: st.active,
      phase: st.phase,
      pending: st.pending ? { kind: st.pending.kind, player: st.pending.player } : null,
      winner: st.winner != null ? st.winner : null,
      viewer: viewer,
      players: []
    };
    [0, 1].forEach(function (pid) {
      var p = engine.player(pid);
      var own = pid === viewer || matchMode === 'hotseat';
      var po = {
        id: pid,
        name: p.name,
        vp: p.vp || 0,
        ap: p.ap,
        apBank: p.apBank || 0,
        doctrines: (p.doctrines || []).map(function (d) { var x = engine.defOf(d) || {}; return { id: x.id || d.cardId, name: x.name || '?' }; }),
        handCount: (p.hand || []).length,
        deckCount: (p.deck || []).length,
        graveCount: (p.grave || []).length,
        hand: own ? (p.hand || []).map(function (c) { var d = engine.defOf(c) || {}; return { id: d.id || c.cardId, name: d.name || '?' }; }) : 'verdeckt',
        grave: (p.grave || []).map(function (c) { var d = engine.defOf(c) || {}; return d.name || '?'; }),
        front: {},
        support: [],
        nml: {}
      };
      SECTIONS.forEach(function (sec) {
        po.front[sec] = (p.front[sec] || []).map(function (inst, row) {
          var c = cardInfo(engine, inst, pid !== viewer && matchMode !== 'hotseat');
          return c ? Object.assign({ row: row }, c) : null;
        });
        po.nml[sec] = ((p.nml && p.nml[sec]) || []).map(function (cell, row) {
          if (!cell || (!cell.ground && !cell.air)) return null;
          return { row: row, ground: nmlInfo(engine, cell.ground, viewer, pid), air: nmlInfo(engine, cell.air, viewer, pid) };
        });
      });
      (p.support || []).forEach(function (inst, i) {
        if (!inst) return;
        po.support.push(Object.assign({ slot: i }, cardInfo(engine, inst, pid !== viewer && matchMode !== 'hotseat')));
      });
      if (p.operations && p.operations.length) po.operations = p.operations.length;
      if (p.delayed && p.delayed.length) po.delayed = p.delayed.length;
      snap.players.push(po);
    });
    if (st.tokensOnBoard && st.tokensOnBoard.length) snap.tokensOnBoard = clone(st.tokensOnBoard);
    var lines = [];
    try {
      var lg = engine.logFor ? engine.logFor(viewer) : (engine.log || []);
      lines = lg.slice(-8).map(function (l) { return { turn: l.t, active: l.a, msg: l.msg }; });
    } catch (e) { lines = []; }
    snap.recentLog = lines;
    return snap;
  }

  function contextLine(engine) {
    if (!engine || !engine.state) return 'Keine laufende Partie';
    var st = engine.state;
    var p0 = st.players[0], p1 = st.players[1];
    return 'Zug ' + st.turn + ' · ' + phaseLabel(st) + ' · SP ' + (p0.vp || 0) + ':' + (p1.vp || 0) +
      ' · am Zug: ' + ((st.players[st.active] && st.players[st.active].name) || ('Seite ' + (st.active + 1)));
  }

  function syncLogger(engine) {
    var cur = loggerCurrent(engine);
    if (!cur) return;
    cur.reports = reports.map(clone);
    try { if (DCPlayLogger.flush) DCPlayLogger.flush(); } catch (e) { /* optional */ }
  }

  function markerText(rep) {
    var d = rep.description.replace(/\s+/g, ' ');
    if (d.length > 140) d = d.slice(0, 137) + '…';
    return '[REPORT #' + rep.n + ' · ' + rep.category + '] ' + rep.localTime + ' · Zug ' + rep.turn + ': ' + d;
  }

  /**
   * Report anlegen.
   * @param {object} engine
   * @param {{category?: string, description: string}} input
   * @returns {object|null} der Report oder null (leere Beschreibung / keine Partie)
   */
  function addReport(engine, input) {
    input = input || {};
    var desc = String(input.description == null ? '' : input.description).trim();
    if (!engine || !engine.state || !desc) return null;
    ensureMatch(engine);
    var cat = CATEGORIES.indexOf(input.category) >= 0 ? input.category : 'Bug';
    var now = new Date();
    var st = engine.state;
    var cur = loggerCurrent(engine);
    var viewer = viewerOf(engine);
    seq += 1;
    var elapsedMs = Math.max(0, now.getTime() - startedAtMs);
    var rep = {
      id: 'rep_' + seq,
      n: seq,
      timestamp: now.toISOString(),
      localTime: localTime(now),
      elapsedMs: elapsedMs,
      elapsedSec: Math.round(elapsedMs / 1000),
      logIndex: cur ? cur.turns.length : null,
      engineLogIndex: (engine.log || []).length,
      turn: st.turn,
      zug: st.turn,
      activePlayer: st.active,
      phase: st.phase,
      pending: st.pending ? st.pending.kind : null,
      mode: (cur && cur.mode) || matchMode || st.mode || null,
      seed: st.seed != null ? st.seed : (cur ? cur.seed : null),
      version: global.DC_VERSION || '',
      gameId: cur ? cur.id : null,
      viewer: viewer,
      category: cat,
      description: desc,
      score: [st.players[0].vp || 0, st.players[1].vp || 0],
      snapshot: snapshot(engine, viewer)
    };
    reports.push(rep);
    var msg = markerText(rep);
    try { if (typeof engine._log === 'function') engine._log(msg, { report: rep.id }); } catch (e) { /* Protokoll optional */ }
    markers.push({ at: (engine.log || []).length, msg: msg, id: rep.id });
    syncLogger(engine);
    updateBadge();
    try { if (typeof global.dcRender === 'function') global.dcRender(); } catch (e2) { /* optional */ }
    return rep;
  }

  function removeReport(engine, id) {
    var idx = -1;
    reports.forEach(function (r, i) { if (r.id === id) idx = i; });
    if (idx < 0) return false;
    reports.splice(idx, 1);
    markers = markers.filter(function (m) {
      if (m.id !== id) return true;
      var lg = engine && engine.log;
      if (lg) for (var i = lg.length - 1; i >= 0; i--) { if (lg[i] && lg[i].extra && lg[i].extra.report === id) { lg.splice(i, 1); break; } }
      return false;
    });
    syncLogger(engine || boundEngine);
    updateBadge();
    try { if (typeof global.dcRender === 'function') global.dcRender(); } catch (e) { /* optional */ }
    return true;
  }

  function list() { return reports.slice(); }

  /** Protokollzeilen der Reports für die Anzeige (falls das Engine-Protokoll gekürzt wurde). */
  function logMarkers() { return markers.slice(); }

  /* ---------------- Zeitstrahl + Auswertung ---------------- */

  function actionLine(t) {
    var a = t.action || {};
    var who = 'P' + ((t.player != null ? t.player : t.active) + 1) + (t.actor ? ' (' + t.actor + ')' : '');
    var what = a.type || '?';
    if (t.card) what += ' · ' + t.card;
    if (t.targetCard) what += ' → ' + t.targetCard;
    var res = t.result || {};
    var ok = res.ok === false ? ' — abgelehnt' + (t.ui ? ' (Oberfläche)' : '') + (res.error ? ': ' + res.error : '') : '';
    var vp = t.vp ? ' · SP ' + t.vp[0] + ':' + t.vp[1] : '';
    return 'Zug ' + t.turn + ' · ' + who + ' · ' + what + ok + vp;
  }

  /**
   * Chronologischer Zeitstrahl einer Partie: Aktionen des Partielogs mit den Reports an ihrer Position.
   * @param {object} game Partie aus dem Partie-Logger
   * @returns {object[]}
   */
  function buildTimeline(game) {
    var turns = (game && game.turns) || [];
    var reps = ((game && game.reports) || []).slice().sort(function (a, b) {
      return (a.logIndex || 0) - (b.logIndex || 0) || (a.n || 0) - (b.n || 0);
    });
    var out = [];
    var ri = 0;
    function pushReportsBefore(i) {
      while (ri < reps.length && (reps[ri].logIndex == null ? turns.length : reps[ri].logIndex) <= i) {
        var r = reps[ri++];
        out.push({ kind: 'report', id: r.id, n: r.n, t: r.timestamp, localTime: r.localTime, elapsedSec: r.elapsedSec, turn: r.turn,
          logIndex: r.logIndex, category: r.category, text: '[REPORT #' + r.n + ' · ' + r.category + '] ' + r.description });
      }
    }
    for (var i = 0; i < turns.length; i++) {
      pushReportsBefore(i);
      var t = turns[i];
      out.push({ kind: 'action', i: i, t: t.t, turn: t.turn, text: actionLine(t) });
    }
    pushReportsBefore(turns.length);
    while (ri < reps.length) { // Reports hinter dem Ende (Sicherheitsnetz)
      var r = reps[ri++];
      out.push({ kind: 'report', id: r.id, n: r.n, t: r.timestamp, localTime: r.localTime, elapsedSec: r.elapsedSec, turn: r.turn,
        logIndex: r.logIndex, category: r.category, text: '[REPORT #' + r.n + ' · ' + r.category + '] ' + r.description });
    }
    return out;
  }

  function unitText(c) {
    if (!c) return '—';
    var s = c.name + (c.atk != null ? ' ' + c.atk + '/' + c.def : '');
    if (c.attachments && c.attachments.length) s += ' +' + c.attachments.join(', +');
    if (c.facedown) s += ' (verdeckt)';
    return s;
  }

  function snapshotLines(s) {
    if (!s) return ['(kein Spielstand)'];
    var L = [];
    L.push('Zug ' + s.turn + ' · am Zug: P' + (s.activePlayer + 1) + ' · Phase ' + (PHASES[s.phase] || s.phase) +
      (s.pending ? ' · offene Auswahl: ' + s.pending.kind : '') + (s.winner != null ? ' · Sieger P' + (s.winner + 1) : ''));
    (s.players || []).forEach(function (p) {
      L.push('');
      L.push('P' + (p.id + 1) + ' ' + p.name + ': SP ' + p.vp + ' · AP ' + p.ap + (p.apBank ? ' (+' + p.apBank + ' Bank)' : '') +
        ' · Hand ' + p.handCount + ' · Deck ' + p.deckCount + ' · Friedhof ' + p.graveCount);
      L.push('  Doktrinen: ' + ((p.doctrines || []).map(function (d) { return d.name; }).join(', ') || '—'));
      L.push('  Hand: ' + (p.hand === 'verdeckt' ? 'verdeckt (' + p.handCount + ')' : ((p.hand || []).map(function (c) { return c.name; }).join(', ') || '—')));
      SECTIONS.forEach(function (sec) {
        var row = (p.front[sec] || []).map(function (c, i) { return c ? unitText(c) : null; }).filter(Boolean);
        L.push('  Front ' + SEC_LABEL[sec] + ': ' + (row.join(' | ') || '—'));
      });
      L.push('  Support: ' + ((p.support || []).map(unitText).join(' | ') || '—'));
      var nml = [];
      SECTIONS.forEach(function (sec) {
        (p.nml[sec] || []).forEach(function (cell) {
          if (!cell) return;
          ['ground', 'air'].forEach(function (lay) {
            var c = cell[lay];
            if (c) nml.push(SEC_LABEL[sec] + ' ' + (cell.row + 1) + ' ' + (lay === 'ground' ? 'Boden' : 'Luft') + ': ' + c.name + (c.type ? ' [' + c.type + ']' : '') + (c.turnsLeft != null ? ' (' + c.turnsLeft + ' Züge)' : ''));
          });
        });
      });
      L.push('  Niemandsland: ' + (nml.join(' | ') || '—'));
    });
    if (s.recentLog && s.recentLog.length) {
      L.push('');
      L.push('Letzte Protokollzeilen:');
      s.recentLog.forEach(function (l) { L.push('  [Zug ' + l.turn + '] ' + l.msg); });
    }
    return L;
  }

  function reportHeading(r) {
    return '[REPORT #' + r.n + '] ' + (r.localTime || '') + ' (' + (r.timestamp || '') + ') · nach ' + fmtDur(r.elapsedSec) +
      ' · Zug ' + r.turn + ' · ' + (PHASES[r.phase] || r.phase) + ' · SP ' + (r.score ? r.score[0] + ':' + r.score[1] : '?') + ' · ' + r.category;
  }

  /** Lesbare Auswertungsdatei einer Partie (Markdown). */
  function buildMarkdown(game) {
    game = game || {};
    var reps = (game.reports || []).slice().sort(function (a, b) { return (a.n || 0) - (b.n || 0); });
    var tl = buildTimeline(game);
    var L = [];
    L.push('# Auswertung der Partie ' + (game.id || ''));
    L.push('');
    L.push('- Version: ' + (game.version || '') + (game.build ? ' (' + game.build + ')' : ''));
    L.push('- Modus: ' + (game.mode || '') + ' · Seed: ' + (game.seed != null ? game.seed : '—'));
    L.push('- Beginn: ' + (game.startedAt || '') + ' · Ende: ' + (game.endedAt || 'offen'));
    (game.players || []).forEach(function (p) {
      L.push('- P' + (p.id + 1) + ' ' + (p.name || '') + (p.nation ? ' · ' + p.nation : '') + ' [' + (p.controller || '') + '] · Doktrinen: ' +
        ((p.doctrines || []).map(function (d) { return d.name || d.id || d; }).join(', ') || '—'));
    });
    if (game.end) L.push('- Ergebnis: ' + (game.end.aborted ? 'Abbruch' : (game.end.winner != null ? 'Sieg P' + (game.end.winner + 1) : 'Unentschieden')) + (game.end.reason ? ' · ' + game.end.reason : ''));
    L.push('- Reports: ' + reps.length);
    L.push('');
    L.push('## Zeitstrahl');
    L.push('');
    if (!tl.length) L.push('(keine Einträge)');
    tl.forEach(function (e) {
      if (e.kind === 'report') L.push('- **>>> ' + e.text.replace(/\n+/g, ' ') + '** (' + (e.localTime || '') + ', nach ' + fmtDur(e.elapsedSec) + ', vor Aktion #' + (e.logIndex != null ? e.logIndex : '—') + ')');
      else L.push('- #' + e.i + ' ' + String(e.t || '').slice(11, 19) + ' UTC · ' + e.text);
    });
    L.push('');
    L.push('## Reports / Fehlerberichte (' + reps.length + ')');
    L.push('');
    if (!reps.length) L.push('Keine Reports in dieser Partie.');
    reps.forEach(function (r) {
      L.push('### ' + reportHeading(r));
      L.push('');
      L.push('- Zeitpunkt: ' + (r.timestamp || '') + ' · lokal ' + (r.localTime || '') + ' · ' + fmtDur(r.elapsedSec) + ' nach Partiebeginn');
      L.push('- Zug ' + r.turn + ' · am Zug: P' + (r.activePlayer + 1) + ' · Phase: ' + (PHASES[r.phase] || r.phase) + (r.pending ? ' · offene Auswahl: ' + r.pending : ''));
      L.push('- Position im Zeitstrahl: vor Aktion #' + (r.logIndex != null ? r.logIndex : '—') + ' · Modus: ' + (r.mode || '') + ' · Seed: ' + (r.seed != null ? r.seed : '—') + ' · Version: ' + (r.version || ''));
      L.push('- Kategorie: ' + r.category);
      L.push('');
      L.push('Beschreibung:');
      L.push('');
      String(r.description || '').split(/\r?\n/).forEach(function (line) { L.push('> ' + line); });
      L.push('');
      L.push('Spielstand:');
      L.push('');
      L.push('~~~');
      snapshotLines(r.snapshot).forEach(function (l) { L.push(l); });
      L.push('~~~');
      L.push('');
    });
    return L.join('\n') + '\n';
  }

  /** Export-Kopie einer Partie mit reports[] und zeitstrahl[] (nur wenn Reports vorhanden). */
  function decorateGame(game) {
    if (!game || !game.reports || !game.reports.length) return game;
    var g = clone(game) || game;
    g.reports = (g.reports || []).slice().sort(function (a, b) { return (a.n || 0) - (b.n || 0); });
    g.reportCount = g.reports.length;
    g.zeitstrahl = buildTimeline(g);
    return g;
  }

  /* ---------------- Oberfläche ---------------- */

  function updateBadge() {
    var btn = document.getElementById('btn-report');
    if (!btn) return;
    var n = reports.length;
    var b = btn.querySelector('.report-badge');
    if (n > 0) {
      if (!b) { b = document.createElement('span'); b.className = 'report-badge'; b.setAttribute('aria-hidden', 'true'); btn.appendChild(b); }
      b.textContent = String(n);
      btn.title = 'Fehler oder Problem an dieser Stelle melden (' + n + (n === 1 ? ' Report' : ' Reports') + ' in dieser Partie)';
    } else {
      if (b) b.remove();
      btn.title = 'Fehler oder Problem an dieser Stelle melden';
    }
  }

  function renderList() {
    if (!modal) return;
    var box = modal.querySelector('#igr-list');
    if (!reports.length) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<details class="igr-prev"' + (box._open ? ' open' : '') + '><summary>Reports dieser Partie (' + reports.length + ')</summary><ul>' +
      reports.map(function (r) {
        return '<li><span><b>#' + r.n + '</b> · ' + esc(r.localTime) + ' · Zug ' + r.turn + ' · ' + esc(r.category) + '<br>' + esc(r.description) + '</span>' +
          '<button type="button" class="igr-del" data-id="' + esc(r.id) + '" aria-label="Report #' + r.n + ' entfernen" title="Report entfernen">×</button></li>';
      }).join('') + '</ul></details>';
    var det = box.querySelector('details');
    det.addEventListener('toggle', function () { box._open = det.open; });
    box.querySelectorAll('.igr-del').forEach(function (b) {
      b.onclick = function () { removeReport(boundEngine, b.getAttribute('data-id')); renderList(); };
    });
  }

  function ensureModal() {
    if (modal && modal.isConnected) return modal;
    modal = document.createElement('div');
    modal.id = 'ingame-report';
    modal.className = 'modal-layer igr-layer';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'igr-title');
    modal.style.display = 'none';
    modal.innerHTML = '<div class="igr-panel">' +
      '<button type="button" class="igr-close" aria-label="Schließen">×</button>' +
      '<h2 id="igr-title">Report erstellen</h2>' +
      '<p class="igr-ctx" id="igr-ctx"></p>' +
      '<label class="igr-field">Kategorie<select id="igr-cat">' + CATEGORIES.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') + '</select></label>' +
      '<label class="igr-field">Beschreibung<textarea id="igr-text" rows="5" maxlength="2000" placeholder="Was ist passiert? Was hättest du erwartet?"></textarea></label>' +
      '<p class="igr-err" id="igr-err" hidden>Bitte eine Beschreibung eingeben.</p>' +
      '<p class="igr-note">Zeitpunkt, Zug, Phase und der aktuelle Spielstand werden automatisch mitgespeichert und in die Auswertung der Partie eingefügt.</p>' +
      '<div id="igr-list" class="igr-list" hidden></div>' +
      '<div class="igr-actions"><button type="button" id="igr-cancel">Abbrechen</button><button type="button" class="primary" id="igr-save">Report speichern</button></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (ev) {
      if (ev.target === modal || (ev.target.closest && ev.target.closest('.igr-close'))) closeModal();
    });
    modal.querySelector('#igr-cancel').onclick = closeModal;
    modal.querySelector('#igr-save').onclick = submit;
    modal.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeModal(); return; }
      if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); ev.stopPropagation(); submit(); }
    });
    return modal;
  }

  function isOpen() { return !!(modal && modal.style.display !== 'none' && modal.isConnected); }

  function openModal(engine) {
    engine = engine || boundEngine;
    if (!engine || !engine.state) return false;
    ensureMatch(engine);
    ensureModal();
    prevFocus = document.activeElement;
    modal.querySelector('#igr-ctx').textContent = contextLine(engine);
    modal.querySelector('#igr-cat').value = 'Bug';
    modal.querySelector('#igr-text').value = '';
    modal.querySelector('#igr-err').hidden = true;
    modal.querySelector('#igr-list')._open = false;
    renderList();
    modal.style.display = 'flex';
    modal._engine = engine;
    setTimeout(function () { var t = modal.querySelector('#igr-text'); if (t) t.focus(); }, 0);
    return true;
  }

  function closeModal() {
    if (!modal) return;
    modal.style.display = 'none';
    if (prevFocus && prevFocus.isConnected && prevFocus.focus) { try { prevFocus.focus(); } catch (e) { /* optional */ } }
    prevFocus = null;
  }

  function submit() {
    if (!isOpen()) return null;
    var engine = modal._engine || boundEngine;
    var text = modal.querySelector('#igr-text').value;
    var cat = modal.querySelector('#igr-cat').value;
    if (!String(text || '').trim()) {
      modal.querySelector('#igr-err').hidden = false;
      modal.querySelector('#igr-text').focus();
      return null;
    }
    var rep = addReport(engine, { category: cat, description: text });
    closeModal();
    return rep;
  }

  function bindButton(getEngine) {
    var btn = document.getElementById('btn-report');
    if (!btn || btn._igrBound) return;
    btn._igrBound = true;
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      var eng = typeof getEngine === 'function' ? getEngine() : boundEngine;
      openModal(eng);
    });
    updateBadge();
  }

  // Esc gehört dem Report-Dialog, solange er offen ist (sonst würde die Partie eine offene Auswahl abbrechen).
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && isOpen()) { ev.preventDefault(); ev.stopImmediatePropagation(); closeModal(); }
  }, true);

  global.DCIngameReport = {
    CATEGORIES: CATEGORIES,
    beginMatch: beginMatch,
    addReport: addReport,
    removeReport: removeReport,
    list: list,
    logMarkers: logMarkers,
    snapshot: snapshot,
    contextLine: contextLine,
    buildTimeline: buildTimeline,
    buildMarkdown: buildMarkdown,
    decorateGame: decorateGame,
    open: openModal,
    close: closeModal,
    submit: submit,
    isOpen: isOpen,
    bindButton: bindButton,
    updateBadge: updateBadge
  };
})(typeof window !== 'undefined' ? window : globalThis);
