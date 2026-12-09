/**
 * t365 – Roguelite-Bildschirm (Version 0.684): Nationswahl, Run-Karte, Belohnung „1 aus 3“, Rast,
 * Fortsetzen nach Neuladen. Logik in js/data/roguelite.js (DCRoguelite), Partie über window.dcStart({ roguelite }).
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
  var ui = { removing: false, abandonArmed: false, showDeck: false };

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
    var s = c.typ + ' · ' + (RAR[R.rarityOf(c)] || '');
    if (c.ap != null) s += ' · ' + c.ap + ' AP';
    if (c.typ === 'Einheit') s += ' · ' + (c.atk || 0) + '/' + (c.def || 0);
    return s;
  }
  function cardChoice(id, onPick, idx) {
    var c = byId[id] || { name: id };
    var b = btn(null, '', 'rl-choice rl-r-' + R.rarityOf(c), onPick);
    b.setAttribute('data-card', id);
    b.setAttribute('data-k', String(idx));
    b.appendChild(el('b', '', c.name));
    b.appendChild(el('small', '', cardLine(id)));
    if (c.text) b.appendChild(el('span', 'rl-text', c.text));
    return b;
  }
  function deckSummary(run) {
    var counts = {};
    run.deck.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    var ul = el('ul', 'rl-deck-list');
    Object.keys(counts).sort(function (a, b) { return String((byId[a] || {}).name).localeCompare(String((byId[b] || {}).name)); }).forEach(function (id) {
      ul.appendChild(el('li', '', counts[id] + '× ' + ((byId[id] || {}).name || id) + ' · ' + cardLine(id)));
    });
    return ul;
  }
  function nodeLabel(n) {
    var t = R.NODE_TYPES[n.type];
    var s = (n.i + 1) + '. ' + t.label;
    if (n.enemy) s += ' – ' + n.enemy.nation;
    return s;
  }

  /** Zeichnet den Bildschirm aus dem gespeicherten Stand. */
  function paint() {
    var root = document.getElementById('rl-root');
    if (!root) return;
    var p = loadP();
    var run = p.run;
    root.innerHTML = '';
    var meta = el('p', 'rl-meta tiny', 'Läufe: ' + p.meta.runs + ' · Siege: ' + p.meta.wins + ' · Niederlagen: ' + p.meta.losses +
      (p.meta.unlocked.length ? ' · Freigeschaltet: ' + p.meta.unlocked.map(function (k) { return R.UNLOCKS[k] ? R.UNLOCKS[k].label : k; }).join(', ') : ''));
    if (!run) {
      root.appendChild(el('p', 'rl-intro', 'Ein Lauf: ' + R.MAP.length + ' Knoten (Gefechte, Elite, Rast, Boss) mit einem kleinen Startdeck von ' +
        R.START.size + ' Karten. Nach jedem Sieg wählst du 1 aus 3 Karten. Eine Niederlage beendet den Lauf. Der Stand wird automatisch gespeichert.'));
      var lab = el('label', '', 'Nation ');
      var sel = el('select');
      sel.id = 'rl-nation';
      R.nations().forEach(function (n) {
        var o = el('option', '', n + ' – ' + ((window.DC_NATION_DECKS[n] || {}).theme || ''));
        o.value = n;
        sel.appendChild(o);
      });
      lab.appendChild(sel);
      root.appendChild(lab);
      root.appendChild(meta);
      var bar = el('div', 'menu');
      bar.appendChild(btn('rl-start', 'Lauf starten', 'primary', function () {
        var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
        var prof = loadP();
        prof.run = R.newRun(CAT, sel.value, seed, prof.meta);
        saveP(prof);
        ui.removing = false; ui.abandonArmed = false;
        paint();
      }));
      root.appendChild(bar);
      return;
    }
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
      panel.appendChild(el('h2', '', run.pending.kind === 'doctrine' ? 'Zweite Doktrin wählen' : 'Belohnung: wähle 1 aus 3'));
      var row = el('div', 'rl-choices');
      run.pending.options.forEach(function (id, k) {
        row.appendChild(cardChoice(id, function () {
          var prof = loadP();
          R.chooseReward(CAT, prof.run, id);
          saveP(prof);
          paint();
        }, k));
      });
      panel.appendChild(row);
      panel.appendChild(btn('rl-skip', 'Überspringen', '', function () {
        var prof = loadP();
        R.chooseReward(CAT, prof.run, null);
        saveP(prof);
        paint();
      }));
    } else if (node.type === 'rast') {
      panel.appendChild(el('h2', '', 'Rast'));
      if (!ui.removing) {
        panel.appendChild(el('p', '', 'Nachschub (1 aus 3, meist Bronze) oder eine Karte abgeben (Deck nicht unter ' + R.MIN_DECK + ').'));
        panel.appendChild(btn('rl-rest-supply', 'Nachschub', 'primary', function () {
          var prof = loadP();
          R.rest(CAT, prof.run, 'supply');
          saveP(prof);
          paint();
        }));
        var rm = btn('rl-rest-remove', 'Karte abgeben', '', function () { ui.removing = true; paint(); });
        if (run.deck.length <= R.MIN_DECK) rm.disabled = true;
        panel.appendChild(rm);
      } else {
        panel.appendChild(el('p', '', 'Welche Karte soll das Deck verlassen?'));
        var list = el('div', 'rl-choices rl-remove-list');
        var seen = {};
        run.deck.forEach(function (id, k) {
          if (seen[id]) return;
          seen[id] = 1;
          list.appendChild(cardChoice(id, function () {
            var prof = loadP();
            R.rest(CAT, prof.run, 'remove', id);
            saveP(prof);
            ui.removing = false;
            paint();
          }, k));
        });
        panel.appendChild(list);
        panel.appendChild(btn('rl-rest-cancel', 'Abbrechen', '', function () { ui.removing = false; paint(); }));
      }
    } else {
      var enc = R.encounterFor(run);
      panel.appendChild(el('h2', '', 'Nächster Knoten: ' + R.NODE_TYPES[node.type].label));
      panel.appendChild(el('p', '', 'Gegner: ' + enc.enemyName + ' · Deck ' + enc.deck1.length + ' Karten, ' + enc.doctrine1.length +
        ' Doktrin(en) · Bot: ' + (BOT[enc.botCfg.model] || enc.botCfg.model) + (enc.botCfg.model === 'test' && !enc.botCfg.lookahead ? ' ohne Vorausschau' : '')));
      if (enc.modifiers.length) panel.appendChild(el('p', 'rl-mods', 'Modifikator: ' + enc.modifiers.join(' · ')));
      panel.appendChild(btn('rl-fight', 'Gefecht beginnen', 'primary', function () {
        var e = R.encounterFor(loadP().run);
        if (e && window.dcStart) window.dcStart({ roguelite: e });
      }));
    }
    var tools = el('div', 'rl-tools');
    tools.appendChild(btn('rl-deck-toggle', ui.showDeck ? 'Deck ausblenden' : 'Deck ansehen', '', function () { ui.showDeck = !ui.showDeck; paint(); }));
    if (run.status === 'active') {
      tools.appendChild(btn('rl-abandon', ui.abandonArmed ? 'Wirklich aufgeben?' : 'Lauf aufgeben', ui.abandonArmed ? 'rl-armed' : '', function () {
        if (!ui.abandonArmed) { ui.abandonArmed = true; paint(); return; }
        ui.abandonArmed = false;
        var prof = loadP();
        R.abandon(prof);
        saveP(prof);
        paint();
      }));
    }
    root.appendChild(tools);
    if (ui.showDeck) root.appendChild(deckSummary(run));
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
      '#scr-roguelite .rl-map{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:10px 0}',
      '#scr-roguelite .rl-node{padding:6px 10px;border:1px solid rgba(255,255,255,.25);border-radius:4px;opacity:.7;font-size:.9em}',
      '#scr-roguelite .rl-node.done{opacity:.45;text-decoration:line-through}',
      '#scr-roguelite .rl-node.current{opacity:1;border-color:#d9b45a;box-shadow:0 0 0 1px #d9b45a}',
      '#scr-roguelite .rl-node.rl-boss{font-weight:bold}',
      '#scr-roguelite .rl-choices{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}',
      '#scr-roguelite .rl-choice{display:flex;flex-direction:column;align-items:flex-start;text-align:left;max-width:260px;min-width:180px;white-space:normal}',
      '#scr-roguelite .rl-choice small{opacity:.8}',
      '#scr-roguelite .rl-choice .rl-text{font-size:.8em;opacity:.85;margin-top:4px}',
      '#scr-roguelite .rl-r-silver{border-color:#c0c6cc}',
      '#scr-roguelite .rl-r-gold{border-color:#d9b45a}',
      '#scr-roguelite .rl-tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '#scr-roguelite .rl-armed{border-color:#c44}',
      '#scr-roguelite .rl-deck-list{columns:2;font-size:.85em;padding-left:18px}',
      '#scr-roguelite #rl-root{max-height:calc(100vh - 220px);overflow:auto}'
    ].join('\n');
    document.head.appendChild(s);
  })();

  window.DCRogueliteUI = { paint: paint, matchEnded: matchEnded, open: open };
})();
