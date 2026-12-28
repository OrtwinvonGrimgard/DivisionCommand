/**
 * v0.744: Deck-Auswahl zeigt Starterdecks als „<Nation> (<Doktrin 1>, <Doktrin 2>)“.
 * Alle 16 Starterdecks, Randfälle 0/1/2 Doktrinen, unbekannte Doktrin-IDs, eigene gespeicherte Decks
 * (eigener Name bleibt, ohne Namen Nation + Doktrinen) und die drei Auswahllisten
 * #deck-pick-single, #deck-pick-bot, #deck-pick-lan.
 * Aufruf von der Repo-Wurzel: node tests/test_deck_selection_labels_v0744.js
 */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const L = require('../scripts/nation_pools/load_game.js');
const G = L.loadGame({ quiet: true });
const WEB = path.join(__dirname, '..', 'Division_Command', 'web');
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };

const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only' });
const w = dom.window;
w.DC_CATALOG = G.DC_CATALOG; w.DC_NATION_DECKS = G.DC_NATION_DECKS; w.DC_IMAGES = {};
w.localStorage = { _m: {}, getItem(k) { return k in this._m ? this._m[k] : null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } };
w.eval(fs.readFileSync(path.join(WEB, 'js/ui/library.js'), 'utf8'));
const Lib = w.DCLib;
ok(typeof Lib.formatDeckSelectionLabel === 'function', 'formatDeckSelectionLabel exportiert');

const byId = {};
G.DC_CATALOG.cards.forEach((c) => { byId[c.id] = c; });
const starters = Lib.nationStarterDecks();
ok(starters.length === 16, '16 Starterdecks, gefunden ' + starters.length);
const labels = {};
starters.forEach((d) => {
  const nat = d.id.slice(7);
  const docs = (G.DC_NATION_DECKS[nat].doktrinen || []).map((id) => byId[id] && byId[id].name);
  ok(docs.length === 2 && docs.every(Boolean), nat + ': zwei Doktrinen mit Namen');
  const want = nat + ' (' + docs.join(', ') + ')';
  const got = Lib.formatDeckSelectionLabel(d);
  ok(got === want, nat + ': erwartet „' + want + '“, erhalten „' + got + '“');
  ok(!/dc_dok_/.test(got), nat + ': keine internen IDs');
  ok(got !== d.name || d.name === nat, nat + ': alter Deckname „' + d.name + '“ nicht mehr angezeigt');
  labels[nat] = got;
});
ok(labels.Steinmark === 'Steinmark (Feuerplan, Normverband)', 'Steinmark: ' + labels.Steinmark);
ok(labels.Namar === 'Namar (Vormarsch mit vollem Nachschub, Entsatz)', 'Namar: ' + labels.Namar);
ok(labels.Ossaria === 'Ossaria (Abnutzung, Gepanzerte Infanterie)', 'Ossaria: ' + labels.Ossaria);

// Randfälle
const fp = G.DC_NATION_DECKS.Steinmark.doktrinen[0];
ok(Lib.formatDeckSelectionLabel({ id: 'nation:Steinmark', builtin: true, doctrines: [] }) === 'Steinmark', '0 Doktrinen → nur Nation');
ok(Lib.formatDeckSelectionLabel({ id: 'nation:Steinmark', builtin: true, doctrines: [fp] }) === 'Steinmark (Feuerplan)', '1 Doktrin');
ok(Lib.formatDeckSelectionLabel({ id: 'nation:Steinmark', builtin: true }) === 'Steinmark', 'fehlende Doktrinenliste');
ok(Lib.formatDeckSelectionLabel({ id: 'nation:Steinmark', builtin: true, doctrines: ['dc_dok_gibt_es_nicht', fp] }) === 'Steinmark (Feuerplan)', 'unbekannte Doktrin-ID wird ausgelassen');
ok(Lib.formatDeckSelectionLabel({ id: 'nation:Steinmark', builtin: true, doctrines: ['dc_dok_gibt_es_nicht'] }) === 'Steinmark', 'nur unbekannte Doktrin → nur Nation');
ok(Lib.formatDeckSelectionLabel(null) === '', 'kein Deck → leer');

// Eigene gespeicherte Decks
const eld = G.DC_NATION_DECKS.Eldran.doktrinen;
ok(Lib.formatDeckSelectionLabel({ id: 'd1', name: 'Mein Lieblingsdeck', doctrines: eld.slice() }) === 'Mein Lieblingsdeck', 'eigener Name bleibt');
ok(Lib.formatDeckSelectionLabel({ id: 'd2', name: '  Rothain  ', doctrines: eld.slice() }) === 'Rothain', 'eigener Name wird nicht umgeschrieben');
ok(Lib.formatDeckSelectionLabel({ id: 'd3', name: '', doctrines: eld.slice() }) === 'Eldran (Auffangen, Gegenstoß)', 'ohne Namen: Nation über Doktrinen');
ok(Lib.formatDeckSelectionLabel({ id: 'd4', doctrines: [eld[0]] }) === 'Eldran (Auffangen)', 'ohne Namen, 1 Doktrin');
ok(Lib.formatDeckSelectionLabel({ id: 'd5', name: '   ', doctrines: [] }) === 'Eigenes Deck', 'ohne Namen und Doktrinen');
const mixed = [G.DC_NATION_DECKS.Eldran.doktrinen[0], G.DC_NATION_DECKS.Steinmark.doktrinen[0]];
ok(Lib.formatDeckSelectionLabel({ id: 'd6', doctrines: mixed }) === 'Eldran / Steinmark (Auffangen, Feuerplan)', 'ohne Namen, gemischte Doktrinen');

// Auswahllisten
w.localStorage.setItem('dc_decks', JSON.stringify({ anon: [
  { id: 'd10', name: 'Sturmtrupp Alpha', cards: {}, doctrines: eld.slice() },
  { id: 'd11', name: '', cards: {}, doctrines: eld.slice() }
] }));
Lib.fillSelects();
['deck-pick-single', 'deck-pick-bot', 'deck-pick-lan'].forEach((selId) => {
  const sel = w.document.getElementById(selId);
  ok(sel, selId + ' vorhanden');
  const opts = Array.from(sel.options);
  ok(opts[0].value === '' && opts[0].textContent === 'Zufälliges Testdeck', selId + ': erste Option unverändert');
  const texts = opts.slice(1).map((o) => o.textContent);
  starters.forEach((d) => {
    const o = opts.find((x) => x.value === d.id);
    ok(o && o.textContent === labels[d.id.slice(7)], selId + ': ' + d.id + ' → ' + (o && o.textContent));
    ok(o && o.title === o.textContent, selId + ': title für ' + d.id);
  });
  ok(texts.includes('Sturmtrupp Alpha'), selId + ': eigenes Deck mit eigenem Namen');
  ok(texts.includes('Eldran (Auffangen, Gegenstoß)'), selId + ': eigenes Deck ohne Namen');
  ok(opts.length === 1 + 16 + 2, selId + ': Anzahl Optionen ' + opts.length);
  const oldNames = Object.values(G.DC_NATION_DECKS).map((d) => d.name).filter((n) => !Object.keys(G.DC_NATION_DECKS).includes(n));
  ok(!texts.some((t) => oldNames.includes(t)), selId + ': keine alten Decknamen mehr');
});
// Auswahl bleibt nach erneutem Füllen erhalten
const s1 = w.document.getElementById('deck-pick-single');
s1.value = 'nation:Lyr';
Lib.fillSelects();
ok(s1.value === 'nation:Lyr', 'Auswahl bleibt erhalten');
ok(Lib.selectedDeck('deck-pick-single').id === 'nation:Lyr', 'selectedDeck unverändert über value');

console.log('PASS deck selection labels v0.744: ' + checks + ' Prüfungen');
