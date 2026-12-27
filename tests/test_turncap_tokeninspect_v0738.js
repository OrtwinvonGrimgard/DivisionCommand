/**
 * v0.738: Zuglimit 50 (trophy_safety_vp_cap) und Detailangaben (Werte, Effekte, Beziehungen)
 * für alle Token aus tokens.js (Klick auf Token im Niemandsland).
 * Aufruf von der Repo-Wurzel: node tests/test_turncap_tokeninspect_v0738.js
 */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const L = require('../scripts/nation_pools/load_game.js');
const w = L.loadGame({ quiet: true });
const WEB = path.join(__dirname, '..', 'Division_Command', 'web');
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };

// --- Zuglimit ---
ok(w.DC_CATALOG.rules.trophy_safety_vp_cap === 50, 'Katalog: trophy_safety_vp_cap = 50');
ok(w.DC_TROPHY && w.DC_TROPHY.SAFETY_VP_CAP_TURN === 50, 'victory_trophy: SAFETY_VP_CAP_TURN = 50');

function mk() {
  const eng = new w.DCEngine.Engine(w.DC_CATALOG, { seed: 42 });
  const d = w.DC_NATION_DECKS.Steinmark;
  eng.createMatch({ seed: 42, startPlayer: 0, deck0: d.cards.slice(), deck1: d.cards.slice(), doctrine0: d.doktrinen.slice(), doctrine1: d.doktrinen.slice(), name0: 'A', name1: 'B' });
  eng.player(0).hand = []; eng.player(1).hand = [];
  const inf = w.DC_CATALOG.cards.find((c) => c.typ === 'Einheit' && eng.byId[c.id]);
  [0, 1].forEach((pid) => { ['L', 'C', 'R'].forEach((s) => { eng.player(pid).front[s][0] = eng.instFromId(inf.id, pid); }); });
  return eng;
}
function endTurnAt(turn) {
  const eng = mk();
  eng.state.turn = turn; eng.state.active = 0;
  eng.player(0).vp = 3; eng.player(1).vp = 1;
  eng.dispatch({ type: 'END_TURN', player: 0 });
  return eng;
}
for (const t of [27, 28, 29, 35, 49]) {
  const e = endTurnAt(t);
  ok(e.state.winner == null && !e.state.endReason, 'Zug ' + t + ': Partie läuft weiter (früher Zuglimit 28)');
}
{
  const e = endTurnAt(50);
  ok(e.state.winner === 0 && /Zuglimit 50/.test(e.state.endReason || ''), 'Zug 50: Wertung nach Zuglimit (' + e.state.endReason + ')');
}
ok(mk()._trophySafetyVpCap() === 50, 'Engine: _trophySafetyVpCap() = 50');

// --- Token-Detailangaben ---
const tokens = w.DC_CATALOG.cards.filter((c) => c.typ === 'Token');
ok(tokens.length === 10, 'zehn Token im Katalog');
const meta = w.DC_TOKEN_INSPECT || {};
for (const c of tokens) {
  const key = c.id.replace(/^dc_tok_/, '');
  const m = meta[key];
  ok(m, 'Detailangaben für ' + c.id);
  ok(Array.isArray(m.effects) && m.effects.length >= 1 && m.effects.every((x) => typeof x === 'string' && x.length > 10), 'Effekte ' + c.id);
  ok(Array.isArray(m.relations) && m.relations.length >= 2 && m.relations.every((x) => typeof x === 'string' && x.length > 10), 'Beziehungen ' + c.id);
  ok(typeof m.layer === 'string' && m.layer.length > 2, 'Schicht ' + c.id);
  ok(c.text && c.text.length > 5, 'Kartentext ' + c.id);
}
// Beziehungen nennen die tatsächlichen Gegenstücke
ok(meta.giftgas.relations.some((x) => /Gasschutz/.test(x)), 'Giftgas ↔ Gasschutz');
ok(meta.minenfeld.relations.some((x) => /Scheinmine/.test(x)) && meta.minenfeld.relations.some((x) => /Räum/.test(x)), 'Minenfeld ↔ Scheinmine/Räumen');
ok(meta.nebel.relations.some((x) => /Leuchtmunition/.test(x)), 'Nebel ↔ Leuchtmunition');
ok(meta.stacheldraht.relations.some((x) => /Infanterie/.test(x)) && meta.panzersperre.relations.some((x) => /Fahrzeuge/.test(x)), 'Draht/Sperre ↔ Infanterie/Fahrzeuge');
ok(meta.krater.relations.some((x) => /Deckung/.test(x)), 'Krater ↔ Deckung');

// --- UI-Anbindung ---
const app = fs.readFileSync(path.join(WEB, 'js/ui/app.js'), 'utf8');
ok(/role="button" tabindex="0"/.test(app) && /data-nml-owner/.test(app), 'Niemandsland-Felder sind Knöpfe (Tastatur)');
ok(/function openNmlInspect/.test(app) && /bindNmlInspect\(\)/.test(app), 'Detailansicht angebunden');
ok(/<h4>Werte<\/h4>/.test(app) && /<h4>Effekte<\/h4>/.test(app) && /<h4>Beziehungen<\/h4>/.test(app), 'Abschnitte Werte/Effekte/Beziehungen');
const css = fs.readFileSync(path.join(WEB, 'css/inspect-large.css'), 'utf8');
ok(/nml-cell \{ cursor: pointer/.test(css), 'Zeiger-Cursor für Token');

console.log('PASS v0.738 Zuglimit 50 + Token-Detailansicht: ' + checks + ' Prüfungen');
