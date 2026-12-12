/**
 * t370 – Kampagnen-Bildschirm (Version 0.694, Etappe K1). Ersetzt den eigenständigen Roguelite-Bildschirm:
 * Feldzüge sind Roguelite-Läufe innerhalb der Kampagne.
 * Nationswahl → Start als Fähnrich (10 Karten, 1 Doktrin) → Feldzug (7 Knoten) → Sieg = Beförderung mit
 * Porträtwechsel, neue Karten und Booster „1 aus 3“; Niederlage = Feldzug von vorn (Rang/Bestand bleiben).
 * Feldzug-Deck automatisch aus dem Bestand, anpassbar. Logik: js/data/campaign.js (DCCampaign) und
 * js/data/roguelite.js (DCRoguelite); Partie über window.dcStart({ roguelite }). Stand in localStorage „dc_campaign“.
 */
(function () {
  'use strict';
  var R = window.DCRoguelite;
  var K = window.DCCampaign;
  var CAT = window.DC_CATALOG;
  if (!R || !K || !CAT) return;
  var byId = {};
  (CAT.cards || []).forEach(function (c) { byId[c.id] = c; });
  var RAR = { bronze: 'Bronze', silver: 'Silber', gold: 'Gold' };
  var BOT = { schloter: 'Schloter (leicht)', test: 'Test (stark)' };
  var FEATURED = ['Rothain', 'Steinmark'];
  var ui = { removing: false, abandonArmed: false, showDeck: false, nation: null, doctrine: null, edit: null, seed: newSeed(), sel: null, view: 'run' };
  var MAP = window.DCWorldMap;
  var ST_LABEL = { home: 'Heimat', conquered: 'Erobert', lost: 'Verloren (Vorstoß abgewiesen)', attackable: 'Angreifbar', locked: 'Noch nicht erreichbar' };

  function newSeed() { return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0; }
  function uid() { try { return localStorage.getItem('dc_user_active') || '_'; } catch (e) { return '_'; } }
  function loadP() { try { K.migrateLegacy(localStorage); return K.load(localStorage, uid()); } catch (e) { return K.emptyProfile(); } }
  function saveP(p) { try { K.save(localStorage, uid(), p); } catch (e) { console.warn('[kampagne] speichern', e); } }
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
  function activeUser() {
    try {
      var list = JSON.parse(localStorage.getItem('dc_users') || '[]');
      var id = localStorage.getItem('dc_user_active');
      return list.filter(function (u) { return u.id === id; })[0] || list[0] || null;
    } catch (e) { return null; }
  }
  /** Rangzeile mit Porträt im aktuellen Rang (Porträtwechsel bei Beförderung). */
  function rankLine(st) {
    var rk = K.rankOf(st);
    var box = el('div', 'km-rank');
    box.id = 'km-rank';
    box.setAttribute('data-rank', rk.id);
    var u = activeUser();
    if (window.DCPortrait && u) {
      var img = document.createElement('img');
      img.alt = rk.title;
      img.id = 'km-portrait';
      try { DCPortrait.bindImg(img, DCPortrait.kitFromUser(u), rk.id); } catch (e) { /* ohne Bild */ }
      box.appendChild(img);
    }
    var txt = el('div');
    txt.appendChild(el('b', '', rk.title + ' · ' + st.nation));
    txt.appendChild(el('p', 'tiny', 'Rang ' + (rk.i + 1) + ' von 16 · Bestand ' + st.unlocked.length + ' von 100 Karten' +
      (K.isFree(st) ? ' · freie Feldzüge (alles frei)' : '')));
    var bar = el('div', 'km-bar'); var fillEl = el('i'); fillEl.style.width = Math.round(st.unlocked.length) + '%'; bar.appendChild(fillEl);
    txt.appendChild(bar);
    box.appendChild(txt);
    return box;
  }
  function doctrineName(d) { return (byId[d] || {}).name || d; }

  /**
   * t372: Weltkarte mit Gebietsstatus, Legende und Info-Panel. interactive = Ziel wählbar (Hauptquartier).
   * @returns {HTMLElement}
   */
  function mapBox(st, interactive) {
    var box = el('div', 'wm-box');
    box.id = 'wm-box';
    if (!MAP) return box;
    var status = K.territoryStatus(st);
    var t = st.territories || {};
    var badges = {}, losses = {};
    Object.keys(t).forEach(function (n) {
      if (t[n].rank) badges[n] = K.RANKS.filter(function (r) { return r.id === t[n].rank; }).map(function (r) { return r.id; })[0] || 'erobert';
      if (t[n].losses) losses[n] = t[n].losses;
    });
    var target = st.run ? st.run.target : K.targetOf(st);
    if (!ui.sel || !MAP.REGIONS[ui.sel]) ui.sel = target || st.nation;
    var mapEl = el('div', 'wm-map');
    mapEl.id = 'wm-map';
    mapEl.innerHTML = MAP.svg(status, { home: st.nation, target: target, selected: ui.sel, badges: badges, losses: losses });
    box.appendChild(mapEl);
    var side = el('div', 'wm-side');
    var info = el('div', 'wm-info');
    info.id = 'wm-info';
    side.appendChild(info);
    var leg = el('ul', 'wm-legend');
    leg.id = 'wm-legend';
    [['home', 'Heimat'], ['conquered', 'Erobert'], ['lost', 'Verloren / abgewiesen'], ['attackable', 'Angreifbar'], ['locked', 'Unbesetzt / nicht erreichbar']].forEach(function (l) {
      var li = el('li', 'wm-leg-' + l[0]);
      var sw = el('i', 'wm-sw wm-sw-' + l[0]);
      var hc = MAP.color(st.nation);
      if (l[0] === 'home') sw.style.background = hc;
      if (l[0] === 'conquered') sw.style.background = 'repeating-linear-gradient(45deg,' + hc + ' 0 3px,#d9b45a 3px 5px)';
      li.appendChild(sw);
      li.appendChild(document.createTextNode(l[1]));
      leg.appendChild(li);
    });
    side.appendChild(leg);
    var cnt = Object.keys(status).filter(function (n) { return status[n] === 'conquered'; }).length;
    side.appendChild(el('p', 'tiny wm-count', 'Erobert: ' + cnt + ' von 15 Gebieten' + (st.lostRegions && st.lostRegions.length ? ' · abgewiesen: ' + st.lostRegions.join(', ') : '')));
    box.appendChild(side);
    function fillInfo(n) {
      info.innerHTML = '';
      var i = K.territoryInfo(CAT, st, n);
      info.setAttribute('data-nation', n);
      info.setAttribute('data-status', i.status);
      info.appendChild(el('b', '', n + ((window.DC_NATION_DECKS[n] || {}).theme ? ' – ' + DC_NATION_DECKS[n].theme : '')));
      info.appendChild(el('p', 'wm-st wm-st-' + i.status, ST_LABEL[i.status] + (st.run && st.run.target === n ? ' · hier läuft der Feldzug' : '')));
      if (i.status !== 'home') {
        info.appendChild(el('p', 'tiny', 'Gegner-Stufe ' + i.tier + ' · Siege ' + i.wins + ' · Niederlagen ' + i.losses + (i.rank ? ' · erobert als ' + i.rank : '')));
        if (i.canAttack || i.status === 'attackable') info.appendChild(el('p', 'tiny', 'Belohnung: ' + i.reward));
      } else {
        info.appendChild(el('p', 'tiny', 'Deine Nation. Feldzüge starten von hier aus gegen angrenzende Gebiete.'));
      }
      if (interactive && i.canAttack && !st.run) {
        info.appendChild(btn('wm-attack', 'Feldzug gegen ' + n + ' beginnen', 'primary', function () {
          act(function (prof) { K.startCampaign(CAT, prof, ui.seed, n); });
          ui.seed = newSeed(); ui.view = 'run';
        }));
        var ab = info.lastChild;
        ['width:100%', 'min-width:0', 'max-width:100%', 'box-sizing:border-box', 'white-space:normal'].forEach(function (d) {
          var kv = d.split(':'); ab.style.setProperty(kv[0], kv[1], 'important');
        });
      }
    }
    fillInfo(ui.sel);
    var svgEl = mapEl.querySelector('svg');
    if (svgEl) {
      svgEl.addEventListener('click', function (ev) {
        var p = ev.target.closest && ev.target.closest('[data-nation]');
        if (!p) return;
        var n = p.getAttribute('data-nation');
        ui.sel = n;
        if (interactive && !st.run && K.canAttack(st, n)) { act(function (prof) { K.setTarget(prof, n); }); return; }
        paint();
      });
      svgEl.addEventListener('mouseover', function (ev) {
        var p = ev.target.closest && ev.target.closest('[data-nation]');
        if (p) fillInfo(p.getAttribute('data-nation'));
      });
      svgEl.addEventListener('mouseleave', function () { fillInfo(ui.sel); });
    }
    return box;
  }

  /** Nationswahl (nur vor dem ersten Feldzug einer Nation; Start immer als Fähnrich). */
  function paintStart(root, p) {
    var nations = R.nations().slice().sort(function (a, b) {
      var fa = FEATURED.indexOf(a), fb = FEATURED.indexOf(b);
      return (fa < 0 ? 99 : fa) - (fb < 0 ? 99 : fb) || a.localeCompare(b);
    });
    if (!ui.nation || nations.indexOf(ui.nation) < 0) ui.nation = nations[0];
    var docs = R.nationDoctrines(ui.nation);
    if (docs.indexOf(ui.doctrine) < 0) ui.doctrine = docs[0];
    var have = p.nations[ui.nation];
    root.appendChild(el('p', 'rl-intro', 'Wähle eine Nation. Du beginnst als Fähnrich mit wenigen Karten deiner Nation und 1 Doktrin. ' +
      'Jeder gewonnene Feldzug (7 Knoten: Gefechte, Elite, Rast, Boss) befördert dich um einen Rang und schaltet neue Einheiten frei – ' +
      'als Generalfeldmarschall hast du alle 100 Karten. Eine Niederlage setzt nur den Feldzug zurück; Rang und Karten bleiben.'));
    var lab = el('label', '', 'Nation ');
    var sel = el('select');
    sel.id = 'rl-nation';
    nations.forEach(function (n) {
      var st = p.nations[n];
      var o = el('option', '', n + (st ? ' – ' + K.rankOf(st).title : ' – ' + ((window.DC_NATION_DECKS[n] || {}).theme || '')));
      o.value = n;
      sel.appendChild(o);
    });
    sel.value = ui.nation;
    sel.addEventListener('change', function () { ui.nation = sel.value; ui.doctrine = null; paint(); });
    lab.appendChild(sel);
    root.appendChild(lab);
    var bar = el('div', 'menu');
    bar.appendChild(btn('km-begin', have ? 'Kampagne fortsetzen (' + K.rankOf(have).title + ')' : 'Kampagne beginnen (als Fähnrich)', 'primary', function () {
      act(function (prof) {
        var st = K.begin(CAT, prof, ui.nation);
        if (!have) st.doctrine = ui.doctrine;
      });
    }));
    root.appendChild(bar);
    if (have) return;
    root.appendChild(el('h2', 'rl-sub', 'Doktrin wählen (genau 1)'));
    var dg = el('div', 'rl-grid rl-docs');
    dg.id = 'rl-docs';
    docs.forEach(function (d, k) {
      dg.appendChild(tile(d, { cls: 'rl-doc', k: k, selected: d === ui.doctrine, pickLabel: 'Doktrin wählen',
        onPick: function () { ui.doctrine = d; paint(); } }));
    });
    root.appendChild(dg);
    var start = K.plan(CAT, ui.nation)[0];
    root.appendChild(el('h2', 'rl-sub', 'Startbestand als Fähnrich (' + start.length + ' Karten)'));
    var sg = grid(start, { cls: 'rl-start-deck' });
    sg.id = 'rl-start-deck';
    root.appendChild(sg);
  }

  /** Hauptquartier zwischen den Feldzügen: Rang, Booster, Deck, nächster Rang. */
  function paintHq(root, p, st) {
    root.appendChild(rankLine(st));
    if (st.booster) {
      var bx = el('div', 'km-promo');
      bx.id = 'km-booster';
      bx.appendChild(el('h2', '', 'Booster: wähle 1 aus ' + st.booster.length + ' (aus dem nächsten Rang, sofort frei)'));
      bx.appendChild(grid(st.booster, { cls: 'rl-choices', pickCls: 'rl-choice', pickLabel: 'Freischalten', sort: false,
        onPick: function (id) { act(function (prof) { K.chooseBooster(prof, id); }); } }));
      bx.appendChild(btn('km-booster-skip', 'Verzichten', '', function () { act(function (prof) { K.chooseBooster(prof, null); }); }));
      root.appendChild(bx);
    }
    if (ui.edit) { paintEdit(root, st); return; }
    root.appendChild(el('h2', 'rl-sub', 'Weltkarte – wähle das nächste Ziel (angreifbare Gebiete grenzen an deine)'));
    root.appendChild(mapBox(st, true));
    var deck = K.deckFor(CAT, st);
    var bar = el('div', 'menu');
    var tgt = K.targetOf(st);
    var sb = btn('rl-start', (K.isFree(st) ? 'Freien Feldzug beginnen' : 'Feldzug beginnen') + (tgt ? ': ' + tgt : ''), 'primary', function () {
      act(function (prof) { K.startCampaign(CAT, prof, ui.seed); });
      ui.removing = false; ui.abandonArmed = false; ui.seed = newSeed(); ui.view = 'run';
    });
    if (!tgt) sb.disabled = true;
    bar.appendChild(sb);
    bar.appendChild(btn('km-deck-edit', 'Deck anpassen', '', function () { ui.edit = deck.slice(); paint(); }));
    if (st.deck) bar.appendChild(btn('km-deck-auto', 'Deck automatisch', '', function () { act(function (prof) { K.setDeck(CAT, prof, null); }); }));
    bar.appendChild(btn('km-switch', 'Nation wechseln', '', function () { act(function (prof) { prof.active = null; }); }));
    root.appendChild(bar);
    root.appendChild(el('p', 'tiny', 'Doktrin: ' + doctrineName(st.doctrine) + ' · Feldzüge: ' + st.stats.runs + ' · Siege: ' + st.stats.wins +
      ' · Niederlagen: ' + st.stats.losses + (st.stats.free ? ' · freie Siege: ' + st.stats.free : '')));
    root.appendChild(el('h2', 'rl-sub', 'Feldzug-Deck (' + deck.length + ' Karten, ' + (st.deck ? 'angepasst' : 'automatisch') + ')'));
    var dk = grid(deck, { cls: 'rl-deck' });
    dk.id = 'rl-deck';
    root.appendChild(dk);
    if (!K.isFree(st)) {
      var next = K.plan(CAT, st.nation)[st.rank + 1].filter(function (id) { return st.unlocked.indexOf(id) < 0; });
      root.appendChild(el('h2', 'rl-sub', 'Nächste Beförderung: ' + K.RANKS[st.rank + 1].title + ' – schaltet frei'));
      var ng = grid(next, { cls: 'rl-next' });
      ng.id = 'km-next';
      root.appendChild(ng);
    }
  }
  /** Deck anpassen: Klick im Deck = eine Kopie raus, Klick im Bestand = eine Kopie rein. */
  function paintEdit(root, st) {
    var chk = K.checkDeck(CAT, st, ui.edit);
    root.appendChild(el('h2', 'rl-sub', 'Deck anpassen (' + ui.edit.length + ' Karten, ' + K.DECK.min + '–' + K.DECK.max + ')'));
    root.appendChild(el('p', 'tiny', chk.ok ? 'Deck gültig.' : chk.notices.join(' · ')));
    var bar = el('div', 'menu');
    var ok = btn('km-edit-save', 'Übernehmen', 'primary', function () {
      var d = ui.edit; ui.edit = null;
      act(function (prof) { K.setDeck(CAT, prof, d); });
    });
    if (!chk.ok) ok.disabled = true;
    bar.appendChild(ok);
    bar.appendChild(btn('km-edit-cancel', 'Abbrechen', '', function () { ui.edit = null; paint(); }));
    root.appendChild(bar);
    root.appendChild(el('p', 'tiny', 'Im Deck (Klick = entfernen):'));
    var dg = grid(ui.edit, { cls: 'rl-deck', pickCls: 'rl-choice', pickLabel: 'Entfernen', onPick: function (id) {
      var at = ui.edit.indexOf(id); if (at >= 0) ui.edit.splice(at, 1); paint();
    } });
    dg.id = 'km-edit-deck';
    root.appendChild(dg);
    root.appendChild(el('p', 'tiny', 'Bestand (Klick = hinzufügen):'));
    var pg = grid(st.unlocked, { cls: 'rl-deck', pickCls: 'rl-choice', pickLabel: 'Hinzufügen', onPick: function (id) {
      ui.edit.push(id);
      if (!K.checkDeck(CAT, st, ui.edit).ok && ui.edit.length <= K.DECK.max &&
        K.checkDeck(CAT, st, ui.edit).notices.some(function (n) { return /Kopien/.test(n); })) ui.edit.pop();
      paint();
    } });
    pg.id = 'km-edit-pool';
    root.appendChild(pg);
  }

  /** Zeichnet den Bildschirm aus dem gespeicherten Stand. */
  function paint() {
    var root = document.getElementById('rl-root');
    if (!root) return;
    var p = loadP();
    root.innerHTML = '';
    var st = K.state(p);
    if (!st) { paintStart(root, p); return; }
    var run = st.run;
    if (!run) { paintHq(root, p, st); return; }
    root.appendChild(rankLine(st));
    var head = el('p', 'rl-head', (run.campaign && run.campaign.free ? 'Freier Feldzug' : 'Feldzug') + ' · Deck ' + run.deck.length + ' Karten · Doktrin: ' +
      run.doctrines.map(doctrineName).join(', '));
    root.appendChild(head);
    var tline = el('div', 'wm-runbar');
    tline.appendChild(el('span', 'wm-runtarget', 'Ziel: ' + (run.target || '–')));
    tline.id = 'wm-runbar';
    tline.appendChild(btn('km-view-toggle', ui.view === 'map' ? 'Feldzug zeigen' : 'Weltkarte zeigen', 'tiny', function () { ui.view = ui.view === 'map' ? 'run' : 'map'; paint(); }));
    root.appendChild(tline);
    if (ui.view === 'map') { root.appendChild(mapBox(st, false)); return; }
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
    if (run.status === 'won') {
      panel.appendChild(el('h2', '', 'Feldzug gewonnen!'));
      if (run.target) panel.appendChild(el('p', 'wm-result wm-result-won', 'Gebiet ' + run.target + ' erobert – die Front rückt vor.'));
      if (run.promoted) {
        panel.appendChild(el('p', 'km-promo', 'Beförderung zum ' + K.RANKS[run.promoted.rank].title + '. Neu im Bestand:'));
        var pg = grid(run.promoted.cards, { cls: 'rl-next' });
        pg.id = 'km-promoted';
        panel.appendChild(pg);
      } else {
        panel.appendChild(el('p', '', 'Freier Feldzug gewonnen – alle Karten sind bereits frei.'));
      }
      panel.appendChild(btn('km-continue', 'Weiter', 'primary', function () { act(function (prof) { K.closeRun(prof); }); }));
    } else if (run.status === 'lost') {
      panel.appendChild(el('h2', '', 'Feldzug verloren'));
      if (run.target) panel.appendChild(el('p', 'wm-result wm-result-lost', 'Vorstoß auf ' + run.target + ' abgewiesen – das Gebiet ist auf der Karte als verloren markiert.'));
      panel.appendChild(el('p', '', 'Niederlage an Knoten ' + (run.current + 1) + ' (' + R.NODE_TYPES[node.type].label + '). Der Feldzug beginnt von vorn; Rang und freigeschaltete Karten bleiben.'));
      panel.appendChild(btn('rl-new', 'Feldzug neu beginnen', 'primary', function () { act(function (prof) { K.closeRun(prof); }); }));
    } else if (run.pending) {
      var n = run.pending.options.length;
      panel.appendChild(el('h2', '', 'Belohnung: wähle 1 aus ' + n));
      panel.appendChild(grid(run.pending.options, { cls: 'rl-choices', pickCls: 'rl-choice', pickLabel: 'Ins Deck nehmen', sort: false,
        onPick: function (id) { act(function (prof) { R.chooseReward(CAT, K.state(prof).run, id); }); } }));
      panel.appendChild(btn('rl-skip', 'Überspringen', '', function () { act(function (prof) { R.chooseReward(CAT, K.state(prof).run, null); }); }));
    } else if (node.type === 'rast') {
      panel.appendChild(el('h2', '', 'Rast'));
      if (!ui.removing) {
        panel.appendChild(el('p', '', 'Nachschub (1 aus 3 aus deinem Bestand) oder eine Karte abgeben (Deck nicht unter ' + R.MIN_DECK + ').'));
        panel.appendChild(btn('rl-rest-supply', 'Nachschub', 'primary', function () { act(function (prof) { R.rest(CAT, K.state(prof).run, 'supply'); }); }));
        var rm = btn('rl-rest-remove', 'Karte abgeben', '', function () { ui.removing = true; paint(); });
        if (run.deck.length <= R.MIN_DECK) rm.disabled = true;
        panel.appendChild(rm);
      } else {
        panel.appendChild(el('p', '', 'Welche Karte soll das Deck verlassen? (Klick auf die Karte)'));
        panel.appendChild(grid(run.deck, { cls: 'rl-remove-list', pickCls: 'rl-choice', pickLabel: 'Abgeben',
          onPick: function (id) { ui.removing = false; act(function (prof) { R.rest(CAT, K.state(prof).run, 'remove', id); }); } }));
        panel.appendChild(btn('rl-rest-cancel', 'Abbrechen', '', function () { ui.removing = false; paint(); }));
      }
    } else {
      var enc = R.encounterFor(run);
      panel.appendChild(el('h2', '', 'Nächster Knoten: ' + R.NODE_TYPES[node.type].label));
      panel.appendChild(el('p', '', 'Gegner: ' + enc.enemyName + ' · Deck ' + enc.deck1.length + ' Karten, Doktrin ' +
        enc.doctrine1.map(doctrineName).join(', ') + ' · Bot: ' + (BOT[enc.botCfg.model] || enc.botCfg.model) +
        (enc.botCfg.model === 'test' && !enc.botCfg.lookahead ? ' ohne Vorausschau' : '')));
      if (enc.modifiers.length) panel.appendChild(el('p', 'rl-mods', 'Modifikator: ' + enc.modifiers.join(' · ')));
      panel.appendChild(btn('rl-fight', 'Gefecht beginnen', 'primary', function () {
        var e = R.encounterFor(K.state(loadP()).run);
        if (e && window.dcStart) window.dcStart({ roguelite: e });
      }));
    }
    var tools = el('div', 'rl-tools');
    tools.appendChild(btn('rl-deck-toggle', ui.showDeck ? 'Deck ausblenden' : 'Deck ansehen (' + run.deck.length + ')', '', function () { ui.showDeck = !ui.showDeck; paint(); }));
    if (run.status === 'active') {
      tools.appendChild(btn('rl-abandon', ui.abandonArmed ? 'Wirklich aufgeben?' : 'Feldzug aufgeben', ui.abandonArmed ? 'rl-armed' : '', function () {
        if (!ui.abandonArmed) { ui.abandonArmed = true; paint(); return; }
        ui.abandonArmed = false;
        act(function (prof) { K.abandon(prof); });
      }));
    }
    root.appendChild(tools);
    if (ui.showDeck) {
      var dk = grid(run.doctrines.concat(run.deck), { cls: 'rl-deck' });
      dk.id = 'rl-deck';
      root.appendChild(dk);
    }
  }

  /** Von app.js beim Partieende gerufen (einmal je Partie). */
  function matchEnded(won) {
    var p = loadP();
    K.recordResult(CAT, p, !!won);
    saveP(p);
  }
  /** Bildschirm öffnen (nach der Partie). */
  function open() {
    ui.removing = false; ui.abandonArmed = false;
    if (window.dcShowScreen) window.dcShowScreen('scr-kampagne');
    else paint();
  }

  (function style() {
    if (document.getElementById('km-style')) return;
    var s = document.createElement('style');
    s.id = 'km-style';
    s.textContent = [
      '#scr-kampagne #rl-root{max-height:calc(100vh - 200px);overflow:auto;padding-right:6px;overscroll-behavior:contain}',
      '#scr-kampagne .rl-map{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:10px 0}',
      '#scr-kampagne .rl-node{padding:6px 10px;border:1px solid rgba(255,255,255,.25);border-radius:4px;opacity:.7;font-size:.9em}',
      '#scr-kampagne .rl-node.done{opacity:.45;text-decoration:line-through}',
      '#scr-kampagne .rl-node.current{opacity:1;border-color:#d9b45a;box-shadow:0 0 0 1px #d9b45a}',
      '#scr-kampagne .rl-node.rl-boss{font-weight:bold}',
      '#scr-kampagne .rl-sub{font-size:1em;margin:12px 0 6px}',
      '#scr-kampagne .rl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:12px 10px;margin:8px 0;align-items:start}',
      '#scr-kampagne .rl-grid.rl-choices{grid-template-columns:repeat(auto-fill,minmax(110px,min(165px,calc((100vh - 330px) * 0.717))))}',
      '#scr-kampagne .rl-grid.rl-docs{grid-template-columns:repeat(auto-fill,minmax(110px,min(170px,calc((100vh - 360px) * 0.717))))}',
      '#scr-kampagne .rl-card{display:flex;flex-direction:column;gap:3px;min-width:0}',
      '#scr-kampagne .rl-card > button:first-child{position:relative;display:block;width:100%;padding:0;margin:0;border:2px solid transparent;border-radius:8px;background:none;box-shadow:none;cursor:pointer;min-height:0;line-height:0}',
      '#scr-kampagne .rl-card > button:first-child:hover,#scr-kampagne .rl-card > button:first-child:focus-visible{border-color:#d9b45a}',
      '#scr-kampagne .rl-card.is-selected > button:first-child{border-color:#d9b45a;box-shadow:0 0 0 2px #d9b45a}',
      '#scr-kampagne .rl-face{display:block;width:100%;aspect-ratio:1024/1428;overflow:hidden;border-radius:6px}',
      '#scr-kampagne .rl-face img{display:block;width:100%;height:100%;object-fit:contain}',
      '#scr-kampagne .rl-face .card-ph{width:100%;height:100%;line-height:1.2;font-size:11px}',
      '#scr-kampagne .rl-count{position:absolute;right:4px;top:4px;line-height:1;padding:3px 6px;border-radius:10px;background:rgba(0,0,0,.75);color:#f0d58a;font-size:12px;font-weight:bold}',
      '#scr-kampagne .rl-cap{display:flex;flex-direction:column;line-height:1.2;font-size:.82em;min-width:0}',
      '#scr-kampagne .rl-cap b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#scr-kampagne .rl-cap small{opacity:.75}',
      '#scr-kampagne .rl-zoom{align-self:flex-start;padding:2px 8px;font-size:.78em;min-height:0}',
      '#scr-kampagne .rl-r-silver .rl-cap small{color:#c9d0d6}',
      '#scr-kampagne .rl-r-gold .rl-cap small{color:#e6c66e}',
      '#scr-kampagne .rl-tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '#scr-kampagne .rl-armed{border-color:#c44}',
      '@media (max-width:700px){#scr-kampagne .rl-grid{grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px 6px}#scr-kampagne .rl-grid.rl-choices{grid-template-columns:repeat(2,minmax(0,1fr))}#scr-kampagne .rl-grid.rl-docs{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}}',
      '@media (max-height:600px){#scr-kampagne #rl-root{max-height:calc(100vh - 150px)}}',
      '#scr-kampagne .km-rank{display:flex;gap:12px;align-items:center;margin:6px 0}',
      '#scr-kampagne .km-rank img{width:84px;height:84px;object-fit:cover;border-radius:6px;border:1px solid rgba(255,255,255,.3)}',
      '#scr-kampagne .km-rank b{font-size:1.15em}',
      '#scr-kampagne .km-bar{height:6px;background:rgba(255,255,255,.15);border-radius:3px;overflow:hidden;max-width:320px}',
      '#scr-kampagne .km-bar i{display:block;height:100%;background:#d9b45a}',
      '#scr-kampagne .wm-box{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:10px;align-items:start;margin:6px 0 10px}',
      '#scr-kampagne .wm-map{min-width:0;border:1px solid rgba(217,180,90,.45);border-radius:6px;overflow:hidden;background:#141e26}',
      '#scr-kampagne .wm-svg{display:block;width:100%;height:auto;max-height:min(60vh,560px)}',
      '#scr-kampagne .wm-region{stroke:#15110c;stroke-width:1.6;stroke-linejoin:round;cursor:pointer;transition:filter .15s}',
      '#scr-kampagne .wm-region:hover{filter:brightness(1.25)}',
      '#scr-kampagne .wm-locked{opacity:.55}',
      '#scr-kampagne .wm-attackable{stroke:#e8c66a;stroke-width:2.6;stroke-dasharray:7 4}',
      '#scr-kampagne .wm-lost{stroke:#e0604f;stroke-width:2.4}',
      '#scr-kampagne .wm-home{stroke:#f3ead6;stroke-width:3.4}',
      '#scr-kampagne .wm-selected{stroke:#ffffff;stroke-width:3.4;stroke-dasharray:none}',
      '#scr-kampagne .wm-target{stroke:#ffd36a;stroke-width:4.2;stroke-dasharray:none;animation:wmPulse 1.6s ease-in-out infinite}',
      '@keyframes wmPulse{50%{stroke-opacity:.35}}',
      '#scr-kampagne .wm-name{font:700 25px system-ui,sans-serif;fill:#f3ead6;paint-order:stroke;stroke:#0d0b08;stroke-width:3.2px}',
      '#scr-kampagne .wm-sub{font:700 17px system-ui,sans-serif;fill:#e9dcb8;paint-order:stroke;stroke:#0d0b08;stroke-width:3.4px}',
      '#scr-kampagne .wm-sub-lost{fill:#ff9a8a}#scr-kampagne .wm-sub-attackable{fill:#ffd36a}#scr-kampagne .wm-sub-conquered{fill:#f0d58a}',
      '#scr-kampagne .wm-target-mark{font:800 18px system-ui,sans-serif;fill:#ffd36a;paint-order:stroke;stroke:#0d0b08;stroke-width:3.6px}',
      '#scr-kampagne .wm-cmp{font:600 11px system-ui,sans-serif;fill:#d9c9a0}',
      '#scr-kampagne .wm-side{display:flex;flex-direction:column;gap:8px;min-width:0}',
      '#scr-kampagne .wm-info{border:1px solid rgba(217,180,90,.45);border-radius:6px;padding:8px 10px;background:rgba(0,0,0,.25);min-height:92px}',
      '#scr-kampagne .wm-info p{margin:4px 0}#scr-kampagne .wm-info button{margin-top:6px;width:100% !important;max-width:100% !important;min-width:0 !important;box-sizing:border-box !important;white-space:normal !important;font-size:.85em;line-height:1.2;padding:6px 8px !important}',
      '#scr-kampagne .wm-st-conquered{color:#f0d58a}#scr-kampagne .wm-st-lost{color:#ff9a8a}#scr-kampagne .wm-st-attackable{color:#ffd36a}',
      '#scr-kampagne .wm-legend{list-style:none;margin:0;padding:0;font-size:.82em;display:grid;gap:3px}',
      '#scr-kampagne .wm-legend li{display:flex;align-items:center;gap:6px}',
      '#scr-kampagne .wm-sw{display:inline-block;width:16px;height:11px;border:1px solid #15110c;border-radius:2px;flex:none}',
      '#scr-kampagne .wm-sw-home{background:#9a3b34;outline:1px solid #f3ead6}',
      '#scr-kampagne .wm-sw-conquered{background:repeating-linear-gradient(45deg,#9a3b34 0 3px,#d9b45a 3px 5px)}',
      '#scr-kampagne .wm-sw-lost{background:repeating-linear-gradient(-45deg,#4a2a26 0 3px,#c4483c 3px 5px)}',
      '#scr-kampagne .wm-sw-attackable{background:#555;outline:1px dashed #e8c66a}',
      '#scr-kampagne .wm-sw-locked{background:#555;opacity:.55}',
      '#scr-kampagne .wm-runbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:4px 0}',
      '#scr-kampagne .wm-runtarget{font-weight:bold;color:#ffd36a}',
      '#scr-kampagne .wm-result-won{color:#f0d58a}#scr-kampagne .wm-result-lost{color:#ff9a8a}',
      '@media (max-width:900px){#scr-kampagne .wm-box{grid-template-columns:1fr}#scr-kampagne .wm-svg{max-height:none}}',
      '#scr-kampagne .km-promo{border:1px solid #d9b45a;padding:8px 10px;border-radius:6px;margin:8px 0}'
    ].join('\n');
    document.head.appendChild(s);
  })();

  window.DCCampaignUI = { paint: paint, matchEnded: matchEnded, open: open };
})();
