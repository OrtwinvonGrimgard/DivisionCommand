/**
 * v0.746: In-Game-Report – Report während der Partie, Zeitstrahl, Auswertungsdatei, Dialog.
 * Läuft über npm test von der Repo-Wurzel.
 */
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { setup } = require('./test_audio_actions');
const WEB = path.join(__dirname, '../Division_Command/web');
let checks = 0;
const ok = (c, m) => { checks++; assert.ok(c, m); };

const h = setup('off'), { w, eng } = h;
if (!w.TextEncoder) w.TextEncoder = TextEncoder;
if (!w.Blob) w.Blob = Blob;
const load = (f) => w.eval(fs.readFileSync(path.join(WEB, f), 'utf8'));
load('js/version.js'); load('js/playtest/store.js'); load('js/playtest/logger.js'); load('js/playtest/report.js');
const R = w.DCIngameReport;
ok(R && typeof R.addReport === 'function', 'DCIngameReport geladen');
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
ok(/id="btn-report"/.test(html) && html.indexOf('js/playtest/report.js') > html.indexOf('js/playtest/logger.js'), 'Report-Knopf und Skript in index.html');
ok(fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8').includes("'./js/playtest/report.js'"), 'report.js im Offline-Cache');

const lsKeys = () => Object.keys(w.localStorage).sort().join(',');
const ls0 = lsKeys();

w.DCPlayLogger.beginMatch({ engine: eng, mode: 'hotseat', you: 0 });
R.beginMatch(eng, { mode: 'hotseat', you: 0, logged: true });
R.bindButton(() => eng);
const btn = w.document.getElementById('btn-report');
ok(btn && btn._igrBound, 'Report-Knopf gebunden');
ok(!btn.querySelector('.report-badge'), 'ohne Reports kein Zähler');

function act(a) {
  const res = eng.dispatch(a);
  w.DCPlayLogger.recordAction({ engine: eng, action: a, result: res || { ok: true }, actor: 'human' });
  return res;
}
const cur = () => w.DCPlayLogger.getCurrent();

act({ type: 'END_TURN', player: eng.state.active });
const turnA = eng.state.turn;
const before = cur().turns.length;
ok(before >= 1, 'Aktionen protokolliert');

const r1 = R.addReport(eng, { category: 'Bug', description: '  Karte ließ sich nicht ausspielen.  ' });
ok(r1 && r1.id === 'rep_1' && r1.n === 1, 'erster Report rep_1');
ok(r1.category === 'Bug' && r1.description === 'Karte ließ sich nicht ausspielen.', 'Kategorie und getrimmte Beschreibung');
ok(/^\d{4}-\d\d-\d\dT.*Z$/.test(r1.timestamp) && /^\d\d:\d\d:\d\d$/.test(r1.localTime), 'Zeitstempel ISO + lokale Uhrzeit');
ok(r1.turn === turnA && r1.zug === turnA, 'Zug erfasst');
ok(r1.logIndex === before, 'logIndex = Anzahl bisheriger Aktionen');
ok(r1.elapsedMs >= 0 && r1.elapsedSec >= 0, 'Zeit seit Partiebeginn');
ok(r1.phase === eng.state.phase && r1.mode === 'hotseat' && r1.seed === eng.state.seed, 'Phase, Modus, Seed');
const s = r1.snapshot;
ok(s && s.players.length === 2 && s.turn === turnA, 'Spielstand mit beiden Spielern');
s.players.forEach((p, i) => {
  const ep = eng.player(i);
  ok(p.vp === (ep.vp || 0) && p.ap === ep.ap && p.handCount === ep.hand.length && p.deckCount === ep.deck.length && p.graveCount === ep.grave.length, 'Spielerwerte P' + i);
  ok(Array.isArray(p.hand) && p.hand.length === ep.hand.length && p.front.L && p.front.C && p.front.R && p.nml.L, 'Hand, Front, Niemandsland P' + i);
});
ok(Array.isArray(s.recentLog) && s.recentLog.length > 0, 'letzte Protokollzeilen im Spielstand');
ok(JSON.stringify(R.snapshot(eng, 0)) === JSON.stringify(R.snapshot(eng, 0)), 'Spielstand deterministisch');
ok(eng.log.some((l) => /^\[REPORT #1 · Bug\]/.test(l.msg)), 'Marker im Tisch-Protokoll');
ok(cur().reports && cur().reports.length === 1 && cur().reports[0].id === 'rep_1', 'Report hängt an der Partie');
ok(btn.querySelector('.report-badge') && btn.querySelector('.report-badge').textContent === '1', 'Zähler am Knopf');
ok(R.addReport(eng, { description: '   ' }) === null && R.list().length === 1, 'leere Beschreibung wird abgelehnt');

act({ type: 'END_TURN', player: eng.state.active });
act({ type: 'END_TURN', player: eng.state.active });
const mid = cur().turns.length;
const r2 = R.addReport(eng, { category: 'Regel / Effekt', description: 'Effekt hat zweimal ausgelöst.' });
ok(r2.id === 'rep_2' && r2.logIndex === mid && r2.turn > r1.turn, 'zweiter Report in späterem Zug');
act({ type: 'END_TURN', player: eng.state.active });
const r3 = R.addReport(eng, { category: 'Unbekannt', description: 'Anzeige abgeschnitten.' });
ok(r3.category === 'Bug', 'unbekannte Kategorie → Bug');
ok(btn.querySelector('.report-badge').textContent === '3', 'Zähler 3');

ok(R.removeReport(eng, 'rep_3') && R.list().length === 2 && cur().reports.length === 2, 'Report entfernen');
ok(!eng.log.some((l) => /^\[REPORT #3/.test(l.msg)), 'Marker des entfernten Reports verschwindet');

const game = JSON.parse(JSON.stringify(cur()));
const tl = R.buildTimeline(game);
const idx = (pred) => tl.findIndex(pred);
const i1 = idx((e) => e.kind === 'report' && e.n === 1), i2 = idx((e) => e.kind === 'report' && e.n === 2);
ok(i1 >= 0 && i2 > i1, 'beide Reports im Zeitstrahl');
ok(tl[i1 - 1] && tl[i1 - 1].kind === 'action' && tl[i1 - 1].i === r1.logIndex - 1, 'Report #1 direkt nach der letzten Aktion davor');
ok(tl[i1 + 1] && tl[i1 + 1].kind === 'action' && tl[i1 + 1].i === r1.logIndex, 'Report #1 direkt vor der nächsten Aktion');
ok(tl[i2 - 1].i === r2.logIndex - 1 && tl.filter((e) => e.kind === 'action').length === game.turns.length, 'Report #2 an seiner Position, alle Aktionen enthalten');

const md = R.buildMarkdown(game);
ok(/## Zeitstrahl/.test(md) && /## Reports \/ Fehlerberichte \(2\)/.test(md), 'Markdown mit Zeitstrahl und Report-Abschnitt');
ok(md.includes('[REPORT #1 · Bug] Karte ließ sich nicht ausspielen.') && md.includes('[REPORT #2 · Regel / Effekt]'), 'Marker im Markdown-Zeitstrahl');
ok(md.indexOf('[REPORT #1') < md.indexOf('[REPORT #2'), 'Markdown chronologisch');
ok(/### \[REPORT #1\]/.test(md) && /Spielstand:/.test(md) && /Front Mitte:/.test(md) && /> Karte ließ sich nicht ausspielen\./.test(md), 'Report-Block mit Beschreibung und Spielstand');

(async () => {
  const stored = JSON.parse(JSON.stringify(cur()));
  const plain = Object.assign({}, JSON.parse(JSON.stringify(cur())), { id: 'game_plain', reports: [] });
  w.DCPlayStore.getAll = async (store) => (store === 'games' ? [stored, plain] : []);
  const exp = await w.DCPlayStore.exportAll({ silent: true });
  const names = exp.files.map((f) => f.name);
  const safe = String(stored.id).replace(/[^\w.-]+/g, '_');
  ok(names.includes('logs/' + safe + '.json') && names.includes('auswertung/' + safe + '.md'), 'Export enthält Partie-JSON und Auswertung');
  ok(!names.includes('auswertung/game_plain.md'), 'Partie ohne Reports ohne Auswertungsdatei');
  const j = JSON.parse(exp.files.find((f) => f.name === 'logs/' + safe + '.json').text);
  ok(Array.isArray(j.reports) && j.reports.length === 2 && j.reportCount === 2, 'JSON: reports[]');
  ok(Array.isArray(j.zeitstrahl) && j.zeitstrahl.some((e) => e.kind === 'report' && e.n === 2), 'JSON: zeitstrahl[] mit Reports');
  ok(j.reports[0].snapshot && j.reports[0].snapshot.players.length === 2 && j.reports[0].timestamp, 'JSON: Spielstand und Zeitpunkt je Report');
  const mdFile = exp.files.find((f) => f.name === 'auswertung/' + safe + '.md').text;
  ok(mdFile.includes('[REPORT #2 · Regel / Effekt]'), 'Auswertungsdatei enthält Report');

  btn.click();
  const modal = w.document.getElementById('ingame-report');
  ok(modal && modal.classList.contains('modal-layer') && modal.style.display === 'flex' && R.isOpen(), 'Dialog öffnet über den Knopf');
  ok(modal.querySelector('.igr-close') && modal.querySelector('.igr-close').textContent === '×', 'sichtbarer Schließen-Knopf ×');
  ok(modal.querySelector('#igr-cat').value === 'Bug' && modal.querySelectorAll('#igr-cat option').length === 5, 'Kategorie-Auswahl, Standard Bug');
  ok(new RegExp('^Zug ' + eng.state.turn + ' · ').test(modal.querySelector('#igr-ctx').textContent) && /SP \d+:\d+/.test(modal.querySelector('#igr-ctx').textContent), 'Kontextzeile Zug · Phase · SP');
  ok(/Reports dieser Partie \(2\)/.test(modal.querySelector('#igr-list').textContent), 'Liste bisheriger Reports');
  modal.querySelector('#igr-save').click();
  ok(R.isOpen() && !modal.querySelector('#igr-err').hidden && R.list().length === 2, 'leere Beschreibung: Hinweis, Dialog bleibt offen');
  modal.querySelector('#igr-cat').value = 'Balance';
  modal.querySelector('#igr-text').value = 'Bot gewinnt zu schnell.';
  modal.querySelector('#igr-text').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }));
  ok(!R.isOpen() && R.list().length === 3 && R.list()[2].category === 'Balance', 'Strg+Enter speichert');
  btn.click();
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok(!R.isOpen(), 'Escape schließt');
  btn.click();
  modal.querySelector('.igr-close').click();
  ok(!R.isOpen(), '× schließt');
  btn.click();
  modal.querySelector('#igr-cancel').click();
  ok(!R.isOpen() && R.list().length === 3, 'Abbrechen schließt ohne Report');

  const decks = Object.values(w.DC_NATION_DECKS);
  const eng2 = new w.DCEngine.Engine(w.DC_CATALOG, { seed: 5 });
  eng2.createMatch({ seed: 5, mode: 'hotseat', startPlayer: 0, deck0: decks[0].cards.slice(), deck1: decks[1].cards.slice(), doctrine0: [], doctrine1: [] });
  w.DCPlayLogger.beginMatch({ engine: eng2, mode: 'hotseat', you: 0 });
  R.beginMatch(eng2, { mode: 'hotseat', you: 0, logged: true });
  ok(R.list().length === 0 && !btn.querySelector('.report-badge'), 'neue Partie: Reports leer, Zähler weg');
  ok(!w.DCPlayLogger.getCurrent().reports || w.DCPlayLogger.getCurrent().reports.length === 0, 'neue Partie im Logger ohne alte Reports');
  ok(lsKeys() === ls0, 'keine localStorage-Schlüssel geschrieben (' + lsKeys() + ')');
  console.log('PASS ingame report v0.746: ' + checks + ' Prüfungen');
})().catch((e) => { console.error(e); process.exit(1); });
