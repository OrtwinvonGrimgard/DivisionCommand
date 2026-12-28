/**
 * t370 – Kampagnen-Bildschirm (Version 0.694, Etappe K1). Ersetzt den eigenständigen Roguelite-Bildschirm:
 * Feldzüge sind Roguelite-Läufe innerhalb der Kampagne.
 * Nationswahl → Start als Fähnrich (10 Karten, 1 Doktrin) → Feldzug (7 Knoten) → Sieg = Beförderung mit
 * Porträtwechsel, neue Karten und Booster „1 aus 3“; Niederlage = Feldzug von vorn (Rang/Bestand bleiben).
 * Feldzug-Deck automatisch aus dem Bestand, anpassbar. Logik: js/data/campaign.js (DCCampaign) und
 * js/data/roguelite.js (DCRoguelite); Partie über window.dcStart({ roguelite }). Stand in localStorage „dc_campaign“.
 * t378 (0.704): Umschalter Weltkarte ↔ Feldzugkarte. Die Feldzugkarte (DCWorldMap.regionSvg) zeigt die Zielnation
 * vergrößert mit 5 Provinzen bis zur Hauptstadt, den eigenen Aufmarschraum und den Vormarsch; Klick auf eine Provinz
 * öffnet die Info-Karte, die aktuell angreifbare Provinz startet von dort das nächste Gefecht.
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
  var ui = { removing: false, abandonArmed: false, showDeck: false, nation: null, doctrine: null, edit: null, seed: newSeed(), sel: null, view: 'run', hqView: 'world', prov: null };
  var MAP = window.DCWorldMap;
  var PROV_LABEL = { taken: 'Erobert', current: 'Nächstes Gefecht', repelled: 'Vorstoß hier abgewiesen', enemy: 'Feindliches Hinterland' };
  /** Knopf im Info-Panel auf Panelbreite zwingen (gegen globale Knopfbreiten). */
  function fitBtn(b) {
    ['width:100%', 'min-width:0', 'max-width:100%', 'box-sizing:border-box', 'white-space:normal'].forEach(function (d) {
      var kv = d.split(':'); b.style.setProperty(kv[0], kv[1], 'important');
    });
    return b;
  }
  /** Seitenverhältnis der Feldzugkarte passend zum Platz (Breite neben der Seitenleiste, Höhe max. 62 vh / 620 px). */
  function regionAspect() {
    var r = document.getElementById('rl-root');
    var w = (r && r.clientWidth) || 900, vw = window.innerWidth || 1200, vh = window.innerHeight || 800;
    if (vw <= 900) return narrow() ? 1.15 : 1.5;
    var mapW = w - 290, mapH = Math.min(vh * 0.62, 620);
    return Math.max(1.3, Math.min(2.1, mapW / mapH));
  }
  function regionFont() {
    var r = document.getElementById('rl-root');
    var w = ((r && r.clientWidth) || 900) - ((window.innerWidth || 1200) <= 900 ? 0 : 290);
    return w < 700 ? 1.35 : w < 1000 ? 1.15 : 1;
  }
  function narrow() { return (window.innerWidth || 1200) <= 700; }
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
  function nodeLabel(n, run) {
    var t = R.NODE_TYPES[n.type];
    var s = (n.i + 1) + '. ' + t.label;
    var pv = run && K.nodeProvince ? K.nodeProvince(run, n.i) : null;
    if (pv && pv.fight) s += ' – ' + (pv.capital ? '★ ' : '') + pv.name;
    else if (pv) s += ' – ' + pv.name + ' (gesichert)';
    else if (n.enemy) s += ' – ' + n.enemy.nation;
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
    var badges = {}, losses = {}, reached = {};
    Object.keys(t).forEach(function (n) {
      if (t[n].rank) badges[n] = K.RANKS.filter(function (r) { return r.id === t[n].rank; }).map(function (r) { return r.id; })[0] || 'erobert';
      if (t[n].losses) losses[n] = t[n].losses;
      if (t[n].status === 'lost' && t[n].reached) reached[n] = t[n].reached;
    });
    var target = st.run ? st.run.target : K.targetOf(st);
    if (!ui.sel || !MAP.REGIONS[ui.sel]) ui.sel = target || st.nation;
    var mapEl = el('div', 'wm-map');
    mapEl.id = 'wm-map';
    mapEl.innerHTML = MAP.svg(status, { home: st.nation, target: target, selected: ui.sel, badges: badges, losses: losses, reached: reached });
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
      if (n !== st.nation && (!st.run || st.run.target === n)) {
        info.appendChild(fitBtn(btn('wm-zoom', '🔍 Feldzugkarte ' + n + ' (5 Provinzen)', '', function () {
          if (st.run) ui.view = 'run'; else { ui.hqView = 'region'; ui.sel = n; }
          ui.prov = null;
          paint();
        })));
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


  /**
   * t378: Feldzugkarte – Zielnation vergrößert mit 5 Provinzen bis zur Hauptstadt, eigener Aufmarschraum, Vormarsch.
   * inRun = laufender Feldzug (Gefecht aus der Provinz startbar), sonst Vorschau im Hauptquartier.
   * @returns {HTMLElement}
   */
  function regionBox(st, target, inRun) {
    var box = el('div', 'rg-box');
    box.id = 'rg-box';
    var m = K.campaignMap ? K.campaignMap(st, target) : null;
    if (!m || !MAP || !MAP.regionSvg) return box;
    box.setAttribute('data-target', target);
    box.setAttribute('data-phase', m.phase);
    if (!ui.prov || !m.provinces.some(function (p) { return p.id === ui.prov; })) ui.prov = (m.current || m.provinces[m.provinces.length - 1]).id;
    var mapEl = el('div', 'rg-map');
    mapEl.id = 'rg-map';
    mapEl.innerHTML = MAP.regionSvg({ home: st.nation, target: target, status: K.territoryStatus(st), start: m.start, selected: ui.prov, compact: narrow(), aspect: regionAspect(), fontScale: regionFont(),
      provinces: m.provinces.map(function (p) { return { id: p.id, order: p.order, state: p.state }; }) });
    box.appendChild(mapEl);
    var side = el('div', 'rg-side');
    var head = el('div', 'rg-head');
    head.id = 'rg-head';
    head.appendChild(el('b', '', (m.phase === 'conquered' || m.phase === 'won' ? target + ' erobert' : 'Feldzug gegen ' + target)));
    var pips = el('div', 'rg-pips');
    m.provinces.forEach(function (p) { var i = el('i', 'rg-pip rg-pip-' + p.state + (p.capital ? ' rg-pip-cap' : '')); i.title = p.name; pips.appendChild(i); });
    head.appendChild(pips);
    head.appendChild(el('small', '', m.taken + ' von ' + m.total + ' Provinzen erobert' + (m.phase === 'plan' && m.reached ? ' · weitester Vorstoß bisher: ' + m.reached + '/5' : '')));
    side.appendChild(head);
    var info = el('div', 'rg-info');
    info.id = 'rg-info';
    side.appendChild(info);
    var steps = el('ol', 'rg-steps');
    steps.id = 'rg-steps';
    m.provinces.forEach(function (p) {
      var li = el('li', 'rg-step rg-step-' + p.state + (p.capital ? ' rg-step-cap' : ''));
      li.setAttribute('data-prov', p.id);
      li.appendChild(el('span', 'rg-step-n', p.capital ? '★' : String(p.order + 1)));
      var tx = el('span', 'rg-step-t');
      tx.appendChild(el('b', '', p.name));
      tx.appendChild(el('small', '', (p.capital ? (m.capital ? 'Hauptstadt ' : 'Eidstätte ') : '') + p.city + ' · ' + PROV_LABEL[p.state]));
      li.appendChild(tx);
      li.addEventListener('click', function () { select(p.id); });
      steps.appendChild(li);
    });
    side.appendChild(steps);
    var leg = el('ul', 'wm-legend rg-legend');
    leg.id = 'rg-legend';
    [['taken', 'Erobert (Heimatfarbe)'], ['current', 'Nächstes Gefecht'], ['enemy', 'Feindliche Provinz'], ['cap', (m.capital ? 'Hauptstadt' : 'Eidstätte') + ' = letztes Gefecht']].forEach(function (l) {
      var li = el('li');
      var sw = el('i', 'wm-sw rg-sw-' + l[0]);
      if (l[0] === 'taken') sw.style.background = 'repeating-linear-gradient(45deg,' + MAP.color(st.nation) + ' 0 3px,#d9b45a 3px 5px)';
      if (l[0] === 'enemy') sw.style.background = MAP.color(target);
      li.appendChild(sw);
      li.appendChild(document.createTextNode(l[1]));
      leg.appendChild(li);
    });
    side.appendChild(leg);
    box.appendChild(side);
    function select(id) {
      ui.prov = id;
      [].forEach.call(mapEl.querySelectorAll('.rg-prov'), function (e) { e.classList.toggle('rg-selected', e.getAttribute('data-prov') === id); });
      [].forEach.call(steps.children, function (e) { e.classList.toggle('is-sel', e.getAttribute('data-prov') === id); });
      fillInfo(id);
    }
    function fillInfo(id) {
      var p = m.provinces.filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      info.innerHTML = '';
      info.setAttribute('data-prov', p.id);
      info.setAttribute('data-state', p.state);
      info.appendChild(el('b', 'rg-info-name', (p.capital ? '★ ' : (p.order + 1) + '. ') + p.name));
      info.appendChild(el('p', 'rg-info-city', (p.capital ? (m.capital ? 'Hauptstadt ' : 'Eidstätte (Lyr hat keine Hauptstadt) ') : 'Stadt ') + p.city + ' · ' + p.terrainLabel));
      info.appendChild(el('p', 'tiny rg-info-desc', p.desc));
      info.appendChild(el('p', 'wm-st rg-st-' + p.state, PROV_LABEL[p.state] + (p.capital && p.state !== 'taken' ? ' · Entscheidungsschlacht' : '')));
      if (p.state !== 'taken') {
        info.appendChild(el('p', 'tiny', 'Gefecht ' + (p.order + 1) + ' von ' + m.total + ' · ' + p.typeLabel + ' · Gegner-Stufe ' + p.tier + (p.capital ? ' · ' + (R.MODIFIERS && R.MODIFIERS.boss_vp6 ? R.MODIFIERS.boss_vp6.label : '6 Siegpunkte') : '')));
      }
      if (p.capital && p.state !== 'taken') {
        var ti = K.territoryInfo(CAT, st, target);
        info.appendChild(el('p', 'tiny rg-reward', 'Fällt ' + p.city + ', ist ganz ' + target + ' erobert: ' + ti.reward + '.'));
      }
      var run = st.run;
      if (inRun && run && run.status === 'active' && p.state === 'current') {
        if (!run.pending && run.current === p.node) {
          info.appendChild(fitBtn(btn('rg-fight', '⚔ ' + (p.capital ? 'Entscheidungsschlacht um ' : 'Gefecht um ') + p.name + ' beginnen', 'primary', function () {
            var e = R.encounterFor(K.state(loadP()).run);
            if (e && window.dcStart) window.dcStart({ roguelite: e });
          })));
        } else {
          info.appendChild(el('p', 'tiny', run.pending ? 'Zuerst die Belohnung unten wählen.' : 'Zuerst die Rast unten abschließen.'));
        }
      } else if (!inRun && !st.run && p.state === 'current' && K.canAttack(st, target)) {
        info.appendChild(fitBtn(btn('rg-begin', '⚔ Feldzug gegen ' + target + ' beginnen – erstes Ziel: ' + p.name, 'primary', function () {
          act(function (prof) { K.startCampaign(CAT, prof, ui.seed, target); });
          ui.seed = newSeed(); ui.view = 'run'; ui.prov = null; ui.hqView = 'world';
        })));
      }
    }
    select(ui.prov);
    var svgEl = mapEl.querySelector('svg');
    if (svgEl) svgEl.addEventListener('click', function (ev) {
      var pe = ev.target.closest && ev.target.closest('[data-prov]');
      if (pe) select(pe.getAttribute('data-prov'));
    });
    return box;
  }
  /** Ziel der Feldzugkarte im Hauptquartier: gewählte Nation (nicht die Heimat), sonst nächstes Ziel. */
  function hqRegionTarget(st) {
    if (ui.sel && ui.sel !== st.nation && MAP && MAP.REGIONS[ui.sel]) return ui.sel;
    return K.targetOf(st);
  }
  /** Umschalter Weltkarte ↔ Feldzugkarte. */
  function viewTabs(worldOn, regionLabel, onWorld, onRegion, disabled) {
    var tabs = el('div', 'km-tabs');
    tabs.id = 'km-tabs';
    var a = btn('km-tab-world', '🗺 Weltkarte', worldOn ? 'km-tab is-on' : 'km-tab', onWorld);
    var b = btn('km-tab-region', '🔍 ' + regionLabel, worldOn ? 'km-tab' : 'km-tab is-on', onRegion);
    if (disabled) b.disabled = true;
    tabs.appendChild(a); tabs.appendChild(b);
    return tabs;
  }
  /** Nationswahl (nur vor dem ersten Feldzug einer Nation; Start immer als Fähnrich). */
  function paintStart(root, p) {
    // t400 (K2): alle 16 Nationen sind ausgearbeitet – alphabetisch statt Rothain/Steinmark zuerst.
    var nations = R.nations().slice().sort(function (a, b) { return a.localeCompare(b); });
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
    var diff = K.nationDifficulty ? K.nationDifficulty(ui.nation) : null;
    if (diff) {
      var stars = diff.difficulty === 1 ? '★☆☆' : diff.difficulty === 2 ? '★★☆' : '★★★';
      var dp = el('p', 'tiny km-difficulty', 'Schwierigkeit: ' + stars + ' ' + diff.label + ' – ' + diff.hint);
      dp.id = 'km-difficulty';
      root.appendChild(dp);
    }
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
    var rt = hqRegionTarget(st);
    if (ui.hqView === 'region' && !rt) ui.hqView = 'world';
    root.appendChild(viewTabs(ui.hqView !== 'region', 'Feldzugkarte' + (rt ? ': ' + rt : ''),
      function () { ui.hqView = 'world'; paint(); }, function () { ui.hqView = 'region'; ui.sel = rt; ui.prov = null; paint(); }, !rt));
    if (ui.hqView === 'region') {
      root.appendChild(el('h2', 'rl-sub', 'Feldzugkarte ' + rt + ' – 5 Provinzen, von der Grenze bis zur ' + (rt === 'Lyr' ? 'Eidstätte' : 'Hauptstadt')));
      root.appendChild(regionBox(st, rt, false));
    } else {
      root.appendChild(el('h2', 'rl-sub', 'Weltkarte – wähle das nächste Ziel (angreifbare Gebiete grenzen an deine)'));
      root.appendChild(mapBox(st, true));
    }
    var deck = K.deckFor(CAT, st);
    var bar = el('div', 'menu');
    var tgt = K.targetOf(st);
    var sb = btn('rl-start', (K.isFree(st) ? 'Freien Feldzug beginnen' : 'Feldzug beginnen') + (tgt ? ': ' + tgt : ''), 'primary', function () {
      act(function (prof) { K.startCampaign(CAT, prof, ui.seed); });
      ui.removing = false; ui.abandonArmed = false; ui.seed = newSeed(); ui.view = 'run'; ui.prov = null; ui.hqView = 'world';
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
    tline.appendChild(btn('km-view-toggle', ui.view === 'map' ? '🔍 Feldzugkarte zeigen' : '🗺 Weltkarte zeigen', 'tiny', function () { ui.view = ui.view === 'map' ? 'run' : 'map'; paint(); }));
    var taken = K.provincesTaken ? K.provincesTaken(run) : 0;
    tline.appendChild(el('span', 'tiny wm-runprov', taken + '/5 Provinzen erobert'));
    root.appendChild(tline);
    if (ui.view === 'map') { root.appendChild(mapBox(st, false)); return; }
    if (run.target) root.appendChild(regionBox(st, run.target, true));
    var map = el('ol', 'rl-map');
    map.id = 'rl-map';
    run.nodes.forEach(function (n) {
      var li = el('li', 'rl-node rl-' + n.type + (n.done ? ' done' : '') + (n.i === run.current && run.status === 'active' ? ' current' : ''), nodeLabel(n, run));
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
      var capW = K.campaignMap ? K.campaignMap(st, run.target) : null;
      if (capW) panel.appendChild(el('p', 'tiny', (capW.capital ? 'Hauptstadt ' + capW.capital : 'Eidstätte Talbruck') + ' gefallen – alle 5 Provinzen von ' + run.target + ' gehören jetzt zu ' + st.nation + '.'));
      if (run.promoted) {
        panel.appendChild(el('p', 'km-promo', 'Beförderung zum ' + K.RANKS[run.promoted.rank].title + '. Neu im Bestand:'));
        var pg = grid(run.promoted.cards, { cls: 'rl-next' });
        pg.id = 'km-promoted';
        panel.appendChild(pg);
      } else {
        panel.appendChild(el('p', '', 'Freier Feldzug gewonnen – alle Karten sind bereits frei.'));
      }
      panel.appendChild(btn('km-continue', 'Weiter', 'primary', function () { ui.hqView = 'world'; ui.sel = null; ui.prov = null; act(function (prof) { K.closeRun(prof); }); }));
    } else if (run.status === 'lost') {
      panel.appendChild(el('h2', '', 'Feldzug verloren'));
      if (run.target) panel.appendChild(el('p', 'wm-result wm-result-lost', 'Vorstoß auf ' + run.target + ' abgewiesen – das Gebiet ist auf der Karte als verloren markiert.'));
      panel.appendChild(el('p', 'tiny', 'Bis zum Rückschlag erobert: ' + (K.provincesTaken ? K.provincesTaken(run) : 0) + ' von 5 Provinzen. Der nächste Vorstoß beginnt wieder an der Grenze.'));
      panel.appendChild(el('p', '', 'Niederlage an Knoten ' + (run.current + 1) + ' (' + R.NODE_TYPES[node.type].label + '). Der Feldzug beginnt von vorn; Rang und freigeschaltete Karten bleiben.'));
      panel.appendChild(btn('rl-new', 'Feldzug neu beginnen', 'primary', function () { ui.hqView = 'world'; ui.prov = null; act(function (prof) { K.closeRun(prof); }); }));
    } else if (run.pending) {
      var n = run.pending.options.length;
      panel.appendChild(el('h2', '', 'Belohnung: wähle 1 aus ' + n));
      panel.appendChild(grid(run.pending.options, { cls: 'rl-choices', pickCls: 'rl-choice', pickLabel: 'Ins Deck nehmen', sort: false,
        onPick: function (id) { act(function (prof) { R.chooseReward(CAT, K.state(prof).run, id); }); } }));
      panel.appendChild(btn('rl-skip', 'Überspringen', '', function () { act(function (prof) { R.chooseReward(CAT, K.state(prof).run, null); }); }));
    } else if (node.type === 'rast') {
      var rp = K.nodeProvince ? K.nodeProvince(run, run.current) : null;
      panel.appendChild(el('h2', '', 'Rast' + (rp ? ' – ' + rp.name + ' (gesichert)' : '')));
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
      var np = K.nodeProvince ? K.nodeProvince(run, run.current) : null;
      panel.appendChild(el('h2', '', 'Nächster Knoten: ' + R.NODE_TYPES[node.type].label + (np ? (np.capital ? ' – Entscheidungsschlacht um ' : ' – Provinz ') + np.name + ' (' + np.city + ')' : '')));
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
    try { if (window.DCAwards && DCAwards.campaignChanged) DCAwards.campaignChanged(); } catch (eAw) { console.warn('[auszeichnungen]', eAw); } // v0.742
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
      '#scr-kampagne .wm-capname{font:italic 600 12px Georgia,serif;fill:#f3ead6;paint-order:stroke;stroke:#0d0b08;stroke-width:3px}',
      '#scr-kampagne .wm-gridlbl{font:700 11px system-ui,sans-serif;fill:#d9b45a}',
      '#scr-kampagne .km-tabs{display:flex;gap:6px;margin:10px 0 0;flex-wrap:wrap;border-bottom:1px solid rgba(217,180,90,.55)}',
      '#scr-kampagne .km-tab{padding:7px 16px;border:1px solid rgba(217,180,90,.45);border-bottom:none;border-radius:6px 6px 0 0;background:rgba(0,0,0,.3);color:#e9dcb8;font-weight:600;min-height:0;margin:0}',
      '#scr-kampagne .km-tab.is-on{background:linear-gradient(#5a4526,#33270f);color:#ffd36a;border-color:#d9b45a;box-shadow:inset 0 -3px 0 #ffd36a}',
      '#scr-kampagne .km-tab:disabled{opacity:.45}',
      '#scr-kampagne .wm-runprov{color:#f0d58a;font-weight:600}',
      '/* t378: breiterer Kampagnen-Bildschirm für Welt- und Feldzugkarte (schlägt die 760-px-Regel aus ui-screens.css) */',
      'html.ui280 #work-root#work-root #scr-kampagne#scr-kampagne.screen.on{width:min(1240px,96vw) !important}',
      '@media (min-width:1600px) and (min-height:900px){html.ui280 #work-root#work-root #scr-kampagne#scr-kampagne.screen.on{width:min(1240px,calc(96vw / 1.25)) !important}}',
      '@media (min-width:2300px) and (min-height:1300px){html.ui280 #work-root#work-root #scr-kampagne#scr-kampagne.screen.on{width:min(1240px,calc(96vw / 1.6)) !important}}',
      '#scr-kampagne .rg-box{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:10px;align-items:start;margin:6px 0 10px}',
      '#scr-kampagne .rg-map{min-width:0;border:1px solid rgba(217,180,90,.55);border-radius:6px;overflow:hidden;background:#141e26;box-shadow:0 2px 10px rgba(0,0,0,.5)}',
      '#scr-kampagne .rg-svg{display:block;width:100%;height:auto;max-height:min(62vh,620px)}',
      '#scr-kampagne .rg-prov{cursor:pointer;stroke:transparent;transition:filter .15s}',
      '#scr-kampagne .rg-prov:hover{filter:brightness(1.2)}',
      '#scr-kampagne .rg-prov.rg-current{stroke:#ffd36a;stroke-width:3.6px;vector-effect:non-scaling-stroke;animation:wmPulse 1.6s ease-in-out infinite}',
      '#scr-kampagne .rg-prov.rg-repelled{stroke:#e0604f;stroke-width:3px;vector-effect:non-scaling-stroke}',
      '#scr-kampagne .rg-prov.rg-selected{stroke:#fff;stroke-width:3.6px;vector-effect:non-scaling-stroke}',
      '#scr-kampagne .rg-pname{font-family:Georgia,serif;font-weight:700;fill:#f3ead6;paint-order:stroke;stroke:#0d0b08;stroke-linejoin:round}',
      '#scr-kampagne .rg-city{font-family:Georgia,serif;font-style:italic;fill:#efe4c8;paint-order:stroke;stroke:#0d0b08;stroke-linejoin:round}',
      '#scr-kampagne .rg-city-cap{fill:#f3d27a;font-weight:700}',
      '#scr-kampagne .rg-tag{font-family:system-ui,sans-serif;font-weight:800;fill:#f0d58a;paint-order:stroke;stroke:#0d0b08;stroke-linejoin:round}',
      '#scr-kampagne .rg-tag-current{fill:#ffb19c}#scr-kampagne .rg-tag-repelled{fill:#ff8a7a}',
      '#scr-kampagne .rg-ctx{font-family:Georgia,serif;font-weight:700;fill:#d8cfb8;opacity:.8;letter-spacing:.14em;paint-order:stroke;stroke:#0d0b08}',
      '#scr-kampagne .rg-ctx-own{fill:#f3ead6;opacity:1}',
      '#scr-kampagne .rg-ctx-sub{font-family:system-ui,sans-serif;font-weight:700;fill:#f0d58a;paint-order:stroke;stroke:#0d0b08}',
      '#scr-kampagne .rg-ttl{font-family:Georgia,serif;font-weight:700;fill:#f0d58a;letter-spacing:.12em;stroke:none}#scr-kampagne .rg-ttl2{font-family:system-ui,sans-serif;fill:#e8dcc0;stroke:none}',
      '#scr-kampagne .rg-cmp{font-family:system-ui,sans-serif;font-weight:600;fill:#d9c9a0}',
      '#scr-kampagne .rg-side{display:flex;flex-direction:column;gap:8px;min-width:0}',
      '#scr-kampagne .rg-head{border:1px solid rgba(217,180,90,.55);border-radius:6px;padding:8px 10px;background:linear-gradient(rgba(90,69,38,.5),rgba(0,0,0,.3))}',
      '#scr-kampagne .rg-head b{display:block;color:#ffd36a;font-size:1.05em}#scr-kampagne .rg-head small{opacity:.85}',
      '#scr-kampagne .rg-pips{display:flex;gap:5px;margin:6px 0 4px}',
      '#scr-kampagne .rg-pip{flex:1;height:9px;border-radius:2px;border:1px solid #d9b45a;background:rgba(0,0,0,.4)}',
      '#scr-kampagne .rg-pip-taken{background:#d9b45a}#scr-kampagne .rg-pip-current{background:#c4483c;box-shadow:0 0 6px #ffd36a}#scr-kampagne .rg-pip-repelled{background:repeating-linear-gradient(-45deg,#4a2a26 0 3px,#c4483c 3px 5px)}',
      '#scr-kampagne .rg-pip-cap{flex:1.4}',
      '#scr-kampagne .rg-info{border:1px solid rgba(217,180,90,.45);border-radius:6px;padding:8px 10px;background:rgba(0,0,0,.28);min-height:110px}',
      '#scr-kampagne .rg-info p{margin:4px 0}#scr-kampagne .rg-info-name{color:#f3ead6;font-size:1.05em}#scr-kampagne .rg-info-city{color:#e6c66e;font-style:italic}',
      '#scr-kampagne .rg-info button{margin-top:6px;width:100%;max-width:100%;min-width:0;box-sizing:border-box;white-space:normal;font-size:.88em;line-height:1.2;padding:7px 8px}',
      '#scr-kampagne .rg-st-taken{color:#f0d58a}#scr-kampagne .rg-st-current{color:#ffb19c;font-weight:700}#scr-kampagne .rg-st-repelled{color:#ff8a7a}',
      '#scr-kampagne .rg-steps{list-style:none;margin:0;padding:0;display:grid;gap:3px}',
      '#scr-kampagne .rg-step{display:flex;gap:8px;align-items:center;padding:4px 6px;border:1px solid rgba(255,255,255,.12);border-radius:4px;cursor:pointer;font-size:.85em;background:rgba(0,0,0,.2)}',
      '#scr-kampagne .rg-step:hover,#scr-kampagne .rg-step.is-sel{border-color:#d9b45a}',
      '#scr-kampagne .rg-step-n{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#2a2016;border:1px solid #d9b45a;color:#f0d58a;font-weight:700}',
      '#scr-kampagne .rg-step-t{display:flex;flex-direction:column;min-width:0;line-height:1.15}#scr-kampagne .rg-step-t small{opacity:.75}',
      '#scr-kampagne .rg-step-taken .rg-step-n{background:#d9b45a;color:#2a2016}#scr-kampagne .rg-step-taken b{text-decoration:line-through;text-decoration-color:rgba(240,213,138,.6)}',
      '#scr-kampagne .rg-step-current{border-color:#c4483c;background:rgba(196,72,60,.18)}#scr-kampagne .rg-step-current .rg-step-n{background:#c4483c;color:#fff}',
      '#scr-kampagne .rg-sw-current{background:#555;outline:2px solid #ffd36a}#scr-kampagne .rg-sw-cap{background:#f3d27a;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}',
      '@media (max-width:900px){#scr-kampagne .rg-box{grid-template-columns:1fr}#scr-kampagne .rg-svg{max-height:none}#scr-kampagne .rg-steps{grid-template-columns:1fr 1fr}}',
      '#scr-kampagne .km-promo{border:1px solid #d9b45a;padding:8px 10px;border-radius:6px;margin:8px 0}'
    ].join('\n');
    document.head.appendChild(s);
  })();

  window.DCCampaignUI = { paint: paint, matchEnded: matchEnded, open: open };
})();
