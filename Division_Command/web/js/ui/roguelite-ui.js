/**
 * t365/t366 – Roguelite-Bildschirm: Nationswahl mit Doktrinwahl und Startdeck-Übersicht, Run-Karte,
 * Belohnung „1 aus 3“ (Elite 1 aus 4), Rast, Fortsetzen nach Neuladen.
 * t366: Karten als echte Vorderseiten (DCLib.faceHtml wie in der Bibliothek), große Ansicht über DCLib.zoom,
 * Raster mit Bildlauf. Logik in js/data/roguelite.js (DCRoguelite), Partie über window.dcStart({ roguelite }).
 * Stand je Benutzer in localStorage „dc_roguelite“ (gespeichert nach jedem Schritt).
 */
(function () {
  'use strict';
  var R = window.DCRoguelite;
  var CAT = window.DC_CATALOG;
  if (!R || !CAT) return;
  var byId = {};
  (CAT.cards || []).forEach(function (c) { byId[c.id] = c; });
  var RAR = { bronze: 'Bronze', silver: 'Silber', gold: 'Gold' };
  var BOT = { schloter: 'Schloter (leicht)', test: 'Test (stark)' };
  var ui = { removing: false, abandonArmed: false, showDeck: false, nation: null, doctrine: null, seed: newSeed() };

  function newSeed() { return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0; }
  function uid() { try { return localStorage.getItem('dc_user_active') || '_'; } catch (e) { return '_'; } }
  function loadP() { try { return R.load(localStorage, uid()); } catch (e) { return R.emptyProfile(); } }
  function saveP(p) { try { R.save(localStorage, uid(), p); } catch (e) { console.warn('[roguelite] speichern', e); } }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(id, text, cls, fn) {
    var b = el('button', cls || '', text);
    b.type = 'button';
    if (id) b.id = id;
    b.addEventListener('click', fn);
    return b;
  }
  function cardLine(id) {
    var c = byId[id];
    if (!c) return id;
    if (c.typ === 'Doktrin') return 'Doktrin';
    return c.typ + ' · ' + (RAR[R.rarityOf(c)] || '');
  }
  function zoom(id) { if (window.DCLib && DCLib.zoom) DCLib.zoom(id); }
  /** Kartenvorderseite (gleiche Darstellung wie Bibliothek/Deckbau). */
  function face(id) {
    var box = el('span', 'rl-face');
    var html = window.DCLib && DCLib.faceHtml ? DCLib.faceHtml(id) : '';
    if (html) box.innerHTML = html;
    else box.textContent = (byId[id] || {}).name || id;
    return box;
  }
  /**
   * Eine Karte im Raster: Hauptknopf (Vorderseite + Name), optional Zähler und „Ansehen“.
   * @param {string} id
   * @param {{cls?: string, count?: number, onPick?: function, k?: number, pickLabel?: string}} o
   */
  function tile(id, o) {
    var c = byId[id] || { name: id };
    var wrap = el('div', 'rl-card rl-r-' + (c.typ === 'Doktrin' ? 'doktrin' : R.rarityOf(c)) + (o.selected ? ' is-selected' : ''));
    var main = btn(null, '', o.cls || 'rl-view', o.onPick || function () { zoom(id); });
    main.setAttribute('data-card', id);
    if (o.k != null) main.setAttribute('data-k', String(o.k));
    main.title = o.pickLabel ? o.pickLabel + ': ' + c.name : c.name + ' – große Ansicht';
    main.appendChild(face(id));
    if (o.count > 1) main.appendChild(el('span', 'rl-count', o.count + '×'));
    wrap.appendChild(main);
    var cap = el('div', 'rl-cap');
    cap.appendChild(el('b', '', c.name));
    cap.appendChild(el('small', '', cardLine(id)));
    wrap.appendChild(cap);
    if (o.onPick) {
      var z = btn(null, 'Ansehen', 'rl-zoom tiny', function () { zoom(id); });
      wrap.appendChild(z);
    }
    return wrap;
  }
  /** Raster aus Karten-IDs (gleiche IDs zusammengefasst, sortiert nach Typ und Name). */
  function grid(ids, o) {
    o = o || {};
    var g = el('div', 'rl-grid' + (o.cls ? ' ' + o.cls : ''));
    var counts = {}, order = [];
    ids.forEach(function (id) { if (!counts[id]) order.push(id); counts[id] = (counts[id] || 0) + 1; });
    if (o.sort !== false) {
      var T = ['Einheit', 'Unterstützung', 'Soforteinsatz', 'Ausrüstung'];
      order.sort(function (a, b) {
        var ca = byId[a] || {}, cb = byId[b] || {};
        return (T.indexOf(ca.typ) - T.indexOf(cb.typ)) || String(ca.name).localeCompare(String(cb.name));
      });
    }
    order.forEach(function (id, k) {
      g.appendChild(tile(id, { count: counts[id], cls: o.pickCls, k: k, pickLabel: o.pickLabel,
        onPick: o.onPick ? function () { o.onPick(id); } : null }));
    });
    return g;
  }
  function nodeLabel(n) {
    var t = R.NODE_TYPES[n.type];
    var s = (n.i + 1) + '. ' + t.label;
    if (n.enemy) s += ' – ' + n.enemy.nation;
    return s;
  }
  function act(fn) { var prof = loadP(); fn(prof); saveP(prof); paint(); }

  /** Startbildschirm: Nation, Doktrin (genau 1), Startdeck-Übersicht. */
  function paintStart(root, p, meta) {
    var nations = R.nations();
    if (!ui.nation || nations.indexOf(ui.nation) < 0) ui.nation = nations[0];
    var docs = R.nationDoctrines(ui.nation);
    if (docs.indexOf(ui.doctrine) < 0) ui.doctrine = docs[0];
    root.appendChild(el('p', 'rl-intro', 'Ein Lauf: ' + R.MAP.length + ' Knoten (Gefechte, Elite, Rast, Boss) mit einem kleinen Startdeck von ' +
      R.START.size + ' Karten und genau 1 Doktrin. Nach jedem Sieg wählst du eine Karte (Elite: 1 aus 4). Eine Niederlage beendet den Lauf. Der Stand wird automatisch gespeichert.'));
    var lab = el('label', '', 'Nation ');
    var sel = el('select');
    sel.id = 'rl-nation';
    nations.forEach(function (n) {
      var o = el('option', '', n + ' – ' + ((window.DC_NATION_DECKS[n] || {}).theme || ''));
      o.value = n;
      sel.appendChild(o);
    });
    sel.value = ui.nation;
    sel.addEventListener('change', function () { ui.nation = sel.value; ui.doctrine = null; paint(); });
    lab.appendChild(sel);
    root.appendChild(lab);
    var bar = el('div', 'menu');
    bar.appendChild(btn('rl-start', 'Lauf starten', 'primary', function () {
      var prof = loadP();
      prof.run = R.newRun(CAT, ui.nation, ui.seed, prof.meta, { doctrine: ui.doctrine });
      saveP(prof);
      ui.removing = false; ui.abandonArmed = false; ui.seed = newSeed();
      paint();
    }));
    root.appendChild(bar);
    root.appendChild(el('h2', 'rl-sub', 'Doktrin wählen (genau 1)'));
    var dg = el('div', 'rl-grid rl-docs');
    dg.id = 'rl-docs';
    docs.forEach(function (d, k) {
      dg.appendChild(tile(d, { cls: 'rl-doc', k: k, selected: d === ui.doctrine, pickLabel: 'Doktrin wählen',
        onPick: function () { ui.doctrine = d; paint(); } }));
    });
    root.appendChild(dg);
    var start = R.generateStarterDeck(CAT, ui.nation, ui.seed, { doctrine: ui.doctrine });
    root.appendChild(el('h2', 'rl-sub', 'Startdeck (' + start.cards.length + ' Karten)'));
    var sg = grid(start.cards, { cls: 'rl-start-deck' });
    sg.id = 'rl-start-deck';
    root.appendChild(sg);
    root.appendChild(meta);
  }

  /** Zeichnet den Bildschirm aus dem gespeicherten Stand. */
  function paint() {
    var root = document.getElementById('rl-root');
    if (!root) return;
    var p = loadP();
    saveP(p); // t366: übernimmt eine Migration (2 → 1 Doktrin) sofort in den Speicher
    var run = p.run;
    root.innerHTML = '';
    var meta = el('p', 'rl-meta tiny', 'Läufe: ' + p.meta.runs + ' · Siege: ' + p.meta.wins + ' · Niederlagen: ' + p.meta.losses);
    if (!run) { paintStart(root, p, meta); return; }
    var head = el('p', 'rl-head', run.nation + ' · Deck ' + run.deck.length + ' Karten · Doktrin: ' +
      run.doctrines.map(function (d) { return (byId[d] || {}).name || d; }).join(', '));
    root.appendChild(head);
    var map = el('ol', 'rl-map');
    map.id = 'rl-map';
    run.nodes.forEach(function (n) {
      var li = el('li', 'rl-node rl-' + n.type + (n.done ? ' done' : '') + (n.i === run.current && run.status === 'active' ? ' current' : ''), nodeLabel(n));
      li.setAttribute('data-i', String(n.i));
      map.appendChild(li);
    });
    root.appendChild(map);
    var panel = el('div', 'rl-panel');
    panel.id = 'rl-panel';
    root.appendChild(panel);
    var node = R.currentNode(run);
    if (run.status !== 'active') {
      panel.appendChild(el('h2', '', run.status === 'won' ? 'Lauf gewonnen!' : 'Lauf verloren'));
      panel.appendChild(el('p', '', run.status === 'won' ? 'Der Boss ist geschlagen.' : 'Niederlage an Knoten ' + (run.current + 1) + ' (' + R.NODE_TYPES[node.type].label + ').'));
      panel.appendChild(btn('rl-new', 'Neuer Lauf', 'primary', function () {
        try { R.clearRun(localStorage, uid()); } catch (e) { console.warn('[roguelite]', e); }
        paint();
      }));
    } else if (run.pending) {
      var n = run.pending.options.length;
      panel.appendChild(el('h2', '', 'Belohnung: wähle 1 aus ' + n));
      panel.appendChild(grid(run.pending.options, { cls: 'rl-choices', pickCls: 'rl-choice', pickLabel: 'Ins Deck nehmen', sort: false,
        onPick: function (id) { act(function (prof) { R.chooseReward(CAT, prof.run, id); }); } }));
      panel.appendChild(btn('rl-skip', 'Überspringen', '', function () { act(function (prof) { R.chooseReward(CAT, prof.run, null); }); }));
    } else if (node.type === 'rast') {
      panel.appendChild(el('h2', '', 'Rast'));
      if (!ui.removing) {
        panel.appendChild(el('p', '', 'Nachschub (1 aus 3, meist Bronze) oder eine Karte abgeben (Deck nicht unter ' + R.MIN_DECK + ').'));
        panel.appendChild(btn('rl-rest-supply', 'Nachschub', 'primary', function () { act(function (prof) { R.rest(CAT, prof.run, 'supply'); }); }));
        var rm = btn('rl-rest-remove', 'Karte abgeben', '', function () { ui.removing = true; paint(); });
        if (run.deck.length <= R.MIN_DECK) rm.disabled = true;
        panel.appendChild(rm);
      } else {
        panel.appendChild(el('p', '', 'Welche Karte soll das Deck verlassen? (Klick auf die Karte)'));
        panel.appendChild(grid(run.deck, { cls: 'rl-remove-list', pickCls: 'rl-choice', pickLabel: 'Abgeben',
          onPick: function (id) { ui.removing = false; act(function (prof) { R.rest(CAT, prof.run, 'remove', id); }); } }));
        panel.appendChild(btn('rl-rest-cancel', 'Abbrechen', '', function () { ui.removing = false; paint(); }));
      }
    } else {
      var enc = R.encounterFor(run);
      panel.appendChild(el('h2', '', 'Nächster Knoten: ' + R.NODE_TYPES[node.type].label));
      panel.appendChild(el('p', '', 'Gegner: ' + enc.enemyName + ' · Deck ' + enc.deck1.length + ' Karten, Doktrin ' +
        enc.doctrine1.map(function (d) { return (byId[d] || {}).name || d; }).join(', ') + ' · Bot: ' + (BOT[enc.botCfg.model] || enc.botCfg.model) +
        (enc.botCfg.model === 'test' && !enc.botCfg.lookahead ? ' ohne Vorausschau' : '')));
      if (enc.modifiers.length) panel.appendChild(el('p', 'rl-mods', 'Modifikator: ' + enc.modifiers.join(' · ')));
      panel.appendChild(btn('rl-fight', 'Gefecht beginnen', 'primary', function () {
        var e = R.encounterFor(loadP().run);
        if (e && window.dcStart) window.dcStart({ roguelite: e });
      }));
    }
    var tools = el('div', 'rl-tools');
    tools.appendChild(btn('rl-deck-toggle', ui.showDeck ? 'Deck ausblenden' : 'Deck ansehen (' + run.deck.length + ')', '', function () { ui.showDeck = !ui.showDeck; paint(); }));
    if (run.status === 'active') {
      tools.appendChild(btn('rl-abandon', ui.abandonArmed ? 'Wirklich aufgeben?' : 'Lauf aufgeben', ui.abandonArmed ? 'rl-armed' : '', function () {
        if (!ui.abandonArmed) { ui.abandonArmed = true; paint(); return; }
        ui.abandonArmed = false;
        act(function (prof) { R.abandon(prof); });
      }));
    }
    root.appendChild(tools);
    if (ui.showDeck) {
      var dk = grid(run.doctrines.concat(run.deck), { cls: 'rl-deck' });
      dk.id = 'rl-deck';
      root.appendChild(dk);
    }
    root.appendChild(meta);
  }

  /**
   * Von app.js beim Partieende gerufen (einmal je Partie).
   * @param {boolean} won
   */
  function matchEnded(won) {
    var p = loadP();
    R.recordResult(CAT, p, !!won);
    saveP(p);
  }
  /** Bildschirm öffnen (nach der Partie). */
  function open() {
    ui.removing = false; ui.abandonArmed = false;
    if (window.dcShowScreen) window.dcShowScreen('scr-roguelite');
    else paint();
  }

  (function style() {
    if (document.getElementById('rl-style')) return;
    var s = document.createElement('style');
    s.id = 'rl-style';
    s.textContent = [
      '#scr-roguelite #rl-root{max-height:calc(100vh - 200px);overflow:auto;padding-right:6px;overscroll-behavior:contain}',
      '#scr-roguelite .rl-map{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:10px 0}',
      '#scr-roguelite .rl-node{padding:6px 10px;border:1px solid rgba(255,255,255,.25);border-radius:4px;opacity:.7;font-size:.9em}',
      '#scr-roguelite .rl-node.done{opacity:.45;text-decoration:line-through}',
      '#scr-roguelite .rl-node.current{opacity:1;border-color:#d9b45a;box-shadow:0 0 0 1px #d9b45a}',
      '#scr-roguelite .rl-node.rl-boss{font-weight:bold}',
      '#scr-roguelite .rl-sub{font-size:1em;margin:12px 0 6px}',
      '#scr-roguelite .rl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:12px 10px;margin:8px 0;align-items:start}',
      '#scr-roguelite .rl-grid.rl-choices{grid-template-columns:repeat(auto-fill,minmax(110px,min(165px,calc((100vh - 330px) * 0.717))))}',
      '#scr-roguelite .rl-grid.rl-docs{grid-template-columns:repeat(auto-fill,minmax(110px,min(170px,calc((100vh - 360px) * 0.717))))}',
      '#scr-roguelite .rl-card{display:flex;flex-direction:column;gap:3px;min-width:0}',
      '#scr-roguelite .rl-card > button:first-child{position:relative;display:block;width:100%;padding:0;margin:0;border:2px solid transparent;border-radius:8px;background:none;box-shadow:none;cursor:pointer;min-height:0;line-height:0}',
      '#scr-roguelite .rl-card > button:first-child:hover,#scr-roguelite .rl-card > button:first-child:focus-visible{border-color:#d9b45a}',
      '#scr-roguelite .rl-card.is-selected > button:first-child{border-color:#d9b45a;box-shadow:0 0 0 2px #d9b45a}',
      '#scr-roguelite .rl-face{display:block;width:100%;aspect-ratio:1024/1428;overflow:hidden;border-radius:6px}',
      '#scr-roguelite .rl-face img{display:block;width:100%;height:100%;object-fit:contain}',
      '#scr-roguelite .rl-face .card-ph{width:100%;height:100%;line-height:1.2;font-size:11px}',
      '#scr-roguelite .rl-count{position:absolute;right:4px;top:4px;line-height:1;padding:3px 6px;border-radius:10px;background:rgba(0,0,0,.75);color:#f0d58a;font-size:12px;font-weight:bold}',
      '#scr-roguelite .rl-cap{display:flex;flex-direction:column;line-height:1.2;font-size:.82em;min-width:0}',
      '#scr-roguelite .rl-cap b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#scr-roguelite .rl-cap small{opacity:.75}',
      '#scr-roguelite .rl-zoom{align-self:flex-start;padding:2px 8px;font-size:.78em;min-height:0}',
      '#scr-roguelite .rl-r-silver .rl-cap small{color:#c9d0d6}',
      '#scr-roguelite .rl-r-gold .rl-cap small{color:#e6c66e}',
      '#scr-roguelite .rl-tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '#scr-roguelite .rl-armed{border-color:#c44}',
      '@media (max-width:700px){#scr-roguelite .rl-grid{grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px 6px}#scr-roguelite .rl-grid.rl-choices{grid-template-columns:repeat(2,minmax(0,1fr))}#scr-roguelite .rl-grid.rl-docs{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}}',
      '@media (max-height:600px){#scr-roguelite #rl-root{max-height:calc(100vh - 150px)}}'
    ].join('\n');
    document.head.appendChild(s);
  })();

  window.DCRogueliteUI = { paint: paint, matchEnded: matchEnded, open: open };
})();
