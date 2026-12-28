/**
 * v0.742: Spangen & Orden in der Offiziersakte.
 * Katalog (6 Spangen, 6 Orden, alle Grafiken vorhanden), Stufen Bronze → Silber → Gold, einstufige Auszeichnungen,
 * Rückstand (Orden der Wende) und kein gegnerischer Durchbruch (Unerschütterlichkeit), Speichern je Benutzer,
 * rückwirkende Tutorial-/Kampagnenwertung, Zurücksetzen.
 * Aufruf von der Repo-Wurzel: node tests/test_auszeichnungen_v0742.js
 */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const L = require('../scripts/nation_pools/load_game.js');
const w = L.loadGame({ quiet: true });
const WEB = path.join(__dirname, '..', 'Division_Command', 'web');
require(path.join(WEB, 'js', 'data', 'auszeichnungen.js'));
const A = global.DCAwards || w.DCAwards;
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };

function memStorage(init) {
  const m = Object.assign({}, init || {});
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, _m: m,
    key: (i) => Object.keys(m)[i], get length() { return Object.keys(m).length; } };
}

// --- Katalog ---
ok(A && Array.isArray(A.CATALOG), 'DCAwards geladen');
const sp = A.CATALOG.filter((d) => d.kind === 'spange'), or = A.CATALOG.filter((d) => d.kind === 'orden');
ok(A.CATALOG.length === 12 && sp.length === 6 && or.length === 6, '6 Spangen + 6 Orden');
const names = A.CATALOG.map((d) => d.name);
['Ausbildungsspange', 'Gefechtsspange', 'Kommandospange', 'Frontspange', 'Flankenspange', 'Doktrinspange', 'Siegpunkt-Kreuz', 'Generalstabs-Orden', 'Feldzug-Stern',
  'Orden der Vereinten Front', 'Orden der Unerschütterlichkeit', 'Orden der Wende'].forEach((n) => ok(names.includes(n), 'Katalog enthält ' + n));
A.CATALOG.forEach((d) => {
  ['bronze', 'silber', 'gold'].forEach((t) => ok(fs.existsSync(path.join(WEB, 'assets', 'medals', d.id + '_' + t + '.webp')), 'Grafik ' + d.id + '_' + t));
  ok(d.kind === 'spange' ? d.id.startsWith('spange_') : d.id.startsWith('orden_'), 'Art passt zur ID ' + d.id);
});
ok(A.CATALOG.find((d) => d.id === 'spange_ausbildung').tiers.length === 1, 'Ausbildungsspange einstufig');
ok(A.CATALOG.find((d) => d.id === 'orden_wende').tiers[0].tier === 'gold' && A.CATALOG.find((d) => d.id === 'orden_unerschuetterlich').tiers.length === 1, 'Wende/Unerschütterlichkeit einstufig Gold');
const sw = fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8');
ok(sw.includes("'./js/data/auszeichnungen.js'") && sw.includes("'./assets/medals/orden_wende_gold.webp'"), 'SW-Cache enthält Modul und Grafiken');

// --- Stufen ---
const st = memStorage({ dc_users: JSON.stringify([{ id: 'u1', name: 'A' }, { id: 'u2', name: 'B' }]), dc_user_active: 'u1' });
let s = A.emptyStats();
s.wins = 9;
let fresh = A.evaluate(s, '2026-12-28T00:00:00Z');
ok(s.awards.spange_gefecht.tier === 'bronze' && fresh.some((f) => f.id === 'spange_gefecht' && f.tier === 'bronze'), 'Gefechtsspange Bronze bei 1..9 Siegen');
s.wins = 10; fresh = A.evaluate(s);
ok(s.awards.spange_gefecht.tier === 'silber' && fresh.length === 1 && fresh[0].tier === 'silber', 'Silber bei 10 Siegen');
s.wins = 25; A.evaluate(s);
ok(s.awards.spange_gefecht.tier === 'gold' && s.awards.spange_gefecht.dates.bronze && s.awards.spange_gefecht.dates.silber && s.awards.spange_gefecht.dates.gold, 'Gold bei 25 Siegen, alle Daten vermerkt');
ok(A.evaluate(s).length === 0, 'keine doppelte Freischaltung');
s.tutorial = 1; A.evaluate(s);
ok(s.awards.spange_ausbildung.tier === 'bronze', 'Ausbildungsspange Bronze');
s.comebackWins = 1; s.cleanWins = 1; A.evaluate(s);
ok(s.awards.orden_wende.tier === 'gold' && s.awards.orden_unerschuetterlich.tier === 'gold', 'einstufige Orden Gold');

// --- Speichern je Benutzer ---
A.saveStats(st, 'u1', s);
ok(A.loadStats(st, 'u1').wins === 25 && A.loadStats(st, 'u2').wins === 0, 'Statistik je Benutzer getrennt');
ok(A.activeUid(st) === 'u1', 'aktiver Benutzer');

// --- Gefecht: Rückstand, Durchbruch, Niemandsland, Flanke ---
function mk() {
  const eng = new w.DCEngine.Engine(w.DC_CATALOG, { seed: 7 });
  const d = w.DC_NATION_DECKS.Steinmark;
  eng.createMatch({ seed: 7, startPlayer: 0, deck0: d.cards.slice(), deck1: d.cards.slice(), doctrine0: d.doktrinen.slice(), doctrine1: d.doktrinen.slice(), name0: 'A', name1: 'B' });
  return eng;
}
const store2 = memStorage({ dc_users: JSON.stringify([{ id: 'u1', name: 'A' }]), dc_user_active: 'u1' });
let eng = mk();
A.beginMatch(eng, { mode: 'bot', you: 0, difficulty: 'generalstab', deck: w.DC_NATION_DECKS.Steinmark.cards.slice(), doctrines: w.DC_NATION_DECKS.Steinmark.doktrinen.slice() });
ok(A._track() && A._track().nation === 'Steinmark', 'Nation aus dem Deck erkannt: ' + (A._track() || {}).nation);
eng.player(0).vp = 1; eng.player(1).vp = 5;
eng.dispatch({ type: 'CANCEL_PENDING', player: 0 });
// Niemandsland-Karte ausspielen
const nml = w.DC_CATALOG.cards.find((c) => c.id === 'dc_so_stacheldraht');
ok(A.isNmlCard(nml) && A.isNmlCard(w.DC_CATALOG.cards.find((c) => c.id === 'dc_nml_nebelteppich')), 'Niemandsland-Karten erkannt');
ok(!A.isNmlCard(w.DC_CATALOG.cards.find((c) => c.typ === 'Einheit' && !/^dc_nml_/.test(c.id) && !(c.effects || []).some((e) => /NML/.test(e.code)))), 'normale Einheit nicht als Niemandsland gezählt');
const tr = A._track();
tr.nml = 0;
// Flankenangriff simulieren: Zähler direkt über einen Angriff von L
const inf = w.DC_CATALOG.cards.find((c) => c.typ === 'Einheit' && eng.byId[c.id] && !c.nation === false);
eng.player(0).front.L[0] = eng.instFromId(inf.id, 0);
eng.player(1).front.L[0] = eng.instFromId(inf.id, 1);
eng.state.active = 0; eng.player(0).ap = 5;
const r = eng.dispatch({ type: 'ATTACK', player: 0, uid: eng.player(0).front.L[0].uid, target: eng.player(1).front.L[0] && eng.player(1).front.L[0].uid });
ok(A._track().flank >= 1, 'Flankenangriff gezählt (' + A._track().flank + ', Ergebnis ' + JSON.stringify(r).slice(0, 80) + ')');
ok(A._track().maxDeficit >= 4, 'größter Rückstand erfasst: ' + A._track().maxDeficit);
const stb = eng.state;
stb.winner = 0; stb.endReason = '10 Siegpunkte (Trophy)'; stb.phase = 'gameover';
if (stb.players[1].trophy) stb.players[1].trophy.sources.durchbruch = 0;
fresh = A.endMatch(stb, store2);
let ls = A.loadStats(store2, 'u1');
ok(ls.played === 1 && ls.wins === 1 && ls.vpWins === 1 && ls.generalstabWins === 1, 'Sieg, Siegpunkt-Sieg, Generalstab gezählt ' + JSON.stringify([ls.played, ls.wins, ls.vpWins, ls.generalstabWins]));
ok(ls.comebackWins === 1 && ls.cleanWins === 1, 'Wende und Unerschütterlichkeit erkannt');
ok(ls.nations.includes('Steinmark') && ls.doctrines.length >= 1, 'Nation und Doktrinen des Sieges gespeichert');
ok(ls.awards.orden_wende.tier === 'gold' && ls.awards.spange_gefecht.tier === 'bronze', 'Orden der Wende und Gefechtsspange freigeschaltet');
ok(A.endMatch(stb, store2).length === 0 && A.loadStats(store2, 'u1').played === 1, 'Partie nur einmal verbucht');

// Niederlage mit gegnerischem Durchbruch: kein Unerschütterlichkeits-Zuwachs, gespielt zählt
eng = mk();
A.beginMatch(eng, { mode: 'bot', you: 0, difficulty: 'veteran' });
eng.state.winner = 1; eng.state.endReason = 'Aufgabe'; eng.state.phase = 'gameover';
A.endMatch(eng.state, store2);
ls = A.loadStats(store2, 'u1');
ok(ls.played === 2 && ls.wins === 1 && ls.generalstabWins === 1, 'Niederlage zählt als gespielt, nicht als Sieg');

// Sieg trotz gegnerischem Durchbruch und ohne Rückstand
eng = mk();
A.beginMatch(eng, { mode: 'bot', you: 0, difficulty: 'veteran' });
if (eng.state.players[1].trophy) eng.state.players[1].trophy.sources.durchbruch = 1;
eng.state.winner = 0; eng.state.endReason = 'Zuglimit 50 (mehr SP)'; eng.state.phase = 'gameover';
A.endMatch(eng.state, store2);
ls = A.loadStats(store2, 'u1');
ok(ls.wins === 2 && ls.cleanWins === 1 && ls.vpWins === 1 && ls.comebackWins === 1, 'Durchbruch verhindert Unerschütterlichkeit, Zuglimit ist kein Siegpunkt-Sieg');

// Hotseat wird nicht gewertet
eng = mk();
A.beginMatch(eng, { mode: 'hotseat', you: 0 });
eng.state.winner = 0; eng.state.phase = 'gameover';
A.endMatch(eng.state, store2);
ok(A.loadStats(store2, 'u1').played === 3, 'Hotseat nicht gewertet');

// --- Rückwirkend: Tutorial + Kampagne ---
const store3 = memStorage({ dc_users: JSON.stringify([{ id: 'u1', name: 'A' }]), dc_user_active: 'u1', dc_tutorial_done: JSON.stringify({ v: 1, how: 'done', at: 'x' }) });
if (w.DCCampaign) {
  const prof = w.DCCampaign.emptyProfile();
  ['Steinmark', 'Karsk', 'Vael'].forEach((n) => { prof.nations[n] = { rank: 1, unlocked: [], stats: { runs: 2, wins: 1, losses: 1, free: 0 }, promotions: [] }; });
  w.DCCampaign.save(store3, 'u1', prof);
}
let rr = A.refresh(store3, 'u1');
ok(rr.stats.tutorial === 1 && rr.stats.awards.spange_ausbildung.tier === 'bronze', 'Tutorial rückwirkend gewertet');
if (w.DCCampaign) {
  ok(rr.stats.campaignWins === 3 && rr.stats.awards.orden_feldzug.tier === 'silber', 'Feldzugsiege rückwirkend: ' + rr.stats.campaignWins);
  ok(rr.stats.awards.orden_vereint.tier === 'bronze', 'drei Nationen rückwirkend → Vereinte Front Bronze');
}
const store4 = memStorage({ dc_users: JSON.stringify([{ id: 'u1', name: 'A' }]), dc_user_active: 'u1', dc_tutorial_done: JSON.stringify({ v: 1, how: 'skip' }) });
ok(A.refresh(store4, 'u1').stats.tutorial === 0, 'übersprungenes Tutorial zählt nicht');
A.tutorialDone(store4);
ok(A.loadStats(store4, 'u1').awards.spange_ausbildung.tier === 'bronze', 'tutorialDone schaltet Ausbildungsspange frei');

// --- Zurücksetzen ---
const reset = fs.readFileSync(path.join(WEB, 'js', 'ui', 'reset.js'), 'utf8');
ok(reset.includes("var PREFIX = 'dc_'") && reset.includes("var PREFIX = 'dc_'") && !fs.readFileSync(path.join(WEB, 'js', 'data', 'auszeichnungen.js'), 'utf8').includes("setItem(KEY"), 'Zurücksetzen löscht dc_users samt Auszeichnungen; kein eigener Speicherschlüssel');
ok(fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').includes('js/data/auszeichnungen.js'), 'Modul in index.html eingebunden');

console.log('PASS auszeichnungen v0.742: ' + checks + ' Prüfungen');
