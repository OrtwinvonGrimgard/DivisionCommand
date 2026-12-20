#!/usr/bin/env node
/**
 * t365 – Roguelite-Modus (Version 0.684): Startdeck, Deckgrößen-Regel pro Modus, Run-Karte,
 * Belohnung „1 aus 3“, Rast, Niederlage, Meta, Speichern/Laden, Partie mit kleinen Decks (headless).
 * t366 (0.686): genau 1 Doktrin im Roguelite (wählbar aus den Nationsdoktrinen), Elite 1 aus 4 (Silber/Gold),
 * Migration alter Stände mit 2 Doktrinen, Kartenbilder im Bildschirm (DCLib.faceHtml).
 * Aufruf von der Repo-Wurzel: node tests/test_roguelite_t365.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('../scripts/nation_pools/load_game.js');
const w = L.loadGame({ quiet: true });
const G = { window: w, console: { log() {}, warn() {} }, Math, JSON, Object, Array, String, Number, Error, Date };
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/ai/bot.js'), 'utf8'), G);
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/roguelite.js'), 'utf8'), G);
const R = w.DCRoguelite, Bot = w.DCBot, C = w.DC_CATALOG;
assert.ok(R && Bot, 'DCRoguelite/DCBot geladen');
const byId = {}; C.cards.forEach((c) => { byId[c.id] = c; });
const nations = R.nations();
assert.strictEqual(nations.length, 16, '16 Nationen');
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };

/* ---------- 1. Startdeck ---------- */
for (const n of nations) {
  const d = R.generateStarterDeck(C, n, 4242);
  ok(d.cards.length === 20, n + ': 20 Karten, ist ' + d.cards.length);
  ok(d.doctrines.length === 1 && d.doctrines[0] === w.DC_NATION_DECKS[n].doktrinen[0], n + ': 1 Nationsdoktrin');
  ok(d.cards.every((id) => byId[id] && byId[id].nation === n), n + ': nur Nationskarten');
  ok(d.cards.every((id) => R.rarityOf(byId[id]) === 'bronze'), n + ': nur Bronze');
  const cnt = {}; d.cards.forEach((id) => { cnt[id] = (cnt[id] || 0) + 1; });
  ok(Object.values(cnt).every((v) => v <= 2), n + ': höchstens 2 Kopien');
  ok(w.DC_validateDeck(d.cards, d.doctrines).ok, n + ': Kopienlimits');
  const typ = {}; d.cards.forEach((id) => { typ[byId[id].typ] = (typ[byId[id].typ] || 0) + 1; });
  ok(typ['Einheit'] >= 8, n + ': genug Einheiten ' + JSON.stringify(typ));
  assert.deepStrictEqual(R.generateStarterDeck(C, n, 4242), d, n + ': deterministisch');
  const nd = w.DC_NATION_DECKS[n].doktrinen;
  const pick = R.generateStarterDeck(C, n, 4242, { doctrine: nd[1] });
  ok(pick.doctrines.length === 1 && pick.doctrines[0] === nd[1], n + ': Doktrin wählbar');
  ok(JSON.stringify(pick.cards) === JSON.stringify(d.cards), n + ': Doktrinwahl ändert die Karten nicht');
  ok(R.generateStarterDeck(C, n, 1, { doctrine: 'dc_gibt_es_nicht' }).doctrines[0] === nd[0], n + ': fremde Doktrin → erste Nationsdoktrin');
  ok(R.generateStarterDeck(C, n, 1, { doctrines: 2 }).doctrines.length === 1, n + ': nie 2 Doktrinen');
}
ok(nations.some((n) => JSON.stringify(R.generateStarterDeck(C, n, 1).cards) !== JSON.stringify(R.generateStarterDeck(C, n, 2).cards)), 'Seed ändert das Startdeck');

/* ---------- 2. Deckgröße pro Modus ---------- */
const sd = w.DC_NATION_DECKS.Steinmark;
const g60 = w.DC_checkDeckForMatch(sd.cards, sd.doktrinen);
ok(g60.ok && g60.need === 60 && g60.mode === 'gefecht', 'Gefecht: Starterdeck 60 + 2 gültig');
ok(w.DC_checkDeckForMatch(sd.cards, sd.doktrinen, C, 'gefecht').ok, 'Gefecht explizit: 60 + 2 gültig');
const small = R.generateStarterDeck(C, 'Steinmark', 7);
const g20 = w.DC_checkDeckForMatch(small.cards, small.doctrines);
ok(!g20.ok, 'Gefecht: 20 + 1 ungültig');
ok(g20.notices.includes('Hauptdeck: 20 Karten (genau 60 nötig)') && g20.notices.includes('Doktrinen: 1 (genau 2 verschiedene nötig)'), 'Gefecht-Meldungen unverändert: ' + g20.notices.join(' | '));
ok(!w.DC_checkDeckForMatch(sd.cards.slice(0, 40), sd.doktrinen, C, 'gefecht').ok, 'Gefecht: 40 + 2 ungültig (40 ist keine Regel)');
ok(!w.DC_checkDeckForMatch(sd.cards, sd.doktrinen.slice(0, 1)).ok, 'Gefecht: 60 + 1 ungültig');
ok(w.DC_checkDeckForMatch(sd.cards, sd.doktrinen, C, 'unbekannt').ok, 'Unbekannter Modus = Gefecht (60 + 2 gültig)');
ok(!w.DC_checkDeckForMatch(small.cards, small.doctrines, C, 'unbekannt').ok, 'Unbekannter Modus prüft wie Gefecht');
const r20 = w.DC_checkDeckForMatch(small.cards, small.doctrines, C, 'roguelite');
ok(r20.ok && r20.mode === 'roguelite', 'Roguelite: 20 + 1 gültig ' + r20.notices.join(' | '));
ok(!w.DC_checkDeckForMatch(small.cards, sd.doktrinen, C, 'roguelite').ok, 'Roguelite: 20 + 2 ungültig (2 Doktrinen nur im Gefecht)');
ok(!w.DC_checkDeckForMatch(sd.cards, sd.doktrinen, C, 'roguelite').ok, 'Roguelite: 60 + 2 ungültig');
ok(w.DC_checkDeckForMatch(sd.cards, sd.doktrinen.slice(0, 1), C, 'roguelite').ok, 'Roguelite: 60 + 1 gültig');
ok(w.DC_checkDeckForMatch(small.cards, sd.doktrinen.slice(1, 2), C, 'roguelite').ok, 'Roguelite: andere Nationsdoktrin gültig');
ok(w.DC_checkDeckForMatch(small.cards, sd.doktrinen, C, 'roguelite').notices.includes('Doktrinen: 2 (1–1 verschiedene nötig)'), 'Roguelite-Meldung Doktrinen');
ok(w.DC_deckRulesForMode('roguelite').docMin === 1 && w.DC_deckRulesForMode('roguelite').docMax === 1, 'Roguelite: genau 1 Doktrin');
ok(w.DC_deckRulesForMode('gefecht').docMin === 2 && w.DC_deckRulesForMode('gefecht').docMax === 2, 'Gefecht: genau 2 Doktrinen');
ok(!w.DC_checkDeckForMatch(small.cards.slice(0, 14), small.doctrines, C, 'roguelite').ok, 'Roguelite: 14 Karten ungültig');
ok(w.DC_checkDeckForMatch(small.cards.slice(0, 15), small.doctrines, C, 'roguelite').ok, 'Roguelite: 15 Karten gültig');
ok(!w.DC_checkDeckForMatch(sd.cards.concat(small.cards.slice(0, 1)), sd.doktrinen, C, 'roguelite').ok, 'Roguelite: 61 Karten ungültig');
ok(!w.DC_checkDeckForMatch(small.cards, [], C, 'roguelite').ok, 'Roguelite: 0 Doktrinen ungültig');
ok(!w.DC_checkDeckForMatch(small.cards, [sd.doktrinen[0], sd.doktrinen[0]], C, 'roguelite').ok, 'Roguelite: doppelte Doktrin ungültig');
const docs3 = C.cards.filter((c) => c.typ === 'Doktrin').slice(0, 3).map((c) => c.id);
ok(!w.DC_checkDeckForMatch(small.cards, docs3, C, 'roguelite').ok, 'Roguelite: 3 Doktrinen ungültig');
const gold = C.cards.find((c) => c.nation === 'Steinmark' && c.rarity === 'gold' && c.typ === 'Einheit');
ok(!w.DC_checkDeckForMatch(small.cards.concat([gold.id, gold.id]), small.doctrines, C, 'roguelite').ok, 'Roguelite: Kopienlimit gilt weiter');
ok(w.DC_deckRulesForMode('roguelite').min === 15 && w.DC_deckRulesForMode().min === 60, 'DC_deckRulesForMode');

/* ---------- 3. Lauf und Knoten ---------- */
const run = R.newRun(C, 'Karsk', 99);
ok(run.nodes.length === 7 && run.nodes.map((n) => n.type).join(',') === 'gefecht,gefecht,rast,elite,gefecht,rast,boss', 'Run-Karte 7 Knoten');
ok(run.deck.length === 20 && run.doctrines.length === 1 && run.status === 'active' && run.current === 0, 'Laufstart');
const fights = run.nodes.filter((n) => n.enemy);
ok(fights.length === 5, '5 Kampfknoten');
fights.forEach((n) => {
  ok(n.enemy.nation !== 'Karsk' && nations.includes(n.enemy.nation), 'Gegnernation fremd');
  ok(n.enemy.cards.length === R.TIERS[n.tier].deckSize, 'Gegnerdeckgröße Stufe ' + n.tier);
  ok(w.DC_checkDeckForMatch(n.enemy.cards, n.enemy.doctrines, C, 'roguelite').ok && n.enemy.doctrines.length === 1, 'Gegnerdeck gültig (Roguelite, 1 Doktrin)');
  ok(n.bot && (n.bot.model === 'schloter' || n.bot.model === 'test'), 'Bot-Modell');
});
ok(fights[0].bot.model === 'schloter' && run.nodes[6].bot.model === 'test', 'Schwierigkeit steigt: Schloter → Test');
ok(fights[0].enemy.cards.length < run.nodes[6].enemy.cards.length, 'Gegnerdeck wächst bis zum Boss');
const enc = R.encounterFor(run);
ok(enc && enc.deck0.length === 20 && enc.deck1.length === 20 && enc.botCfg.model === 'schloter' && enc.rules.trophy_vp_to_win === 5 && enc.rules.hand_start === 5, 'encounterFor Knoten 1 (Roguelite-Grundregeln 5 SP / 5 Starthand)');
const boss = JSON.parse(JSON.stringify(run)); boss.current = 6;
ok(R.encounterFor(boss).rules.trophy_vp_to_win === 6, 'Boss-Modifikator als Regel-Override');
ok(R.rulesFor({ modifiers: ['plus_ap'] }).ap_per_turn === 6, '+1 AP nur als Modifikator');
ok(C.rules.ap_per_turn === 5 && C.rules.deck_size === 60, 'Katalogregeln unverändert (5 AP, 60 Karten)');

/* ---------- 4. Belohnungen ---------- */
let prof = R.emptyProfile(); prof.run = R.newRun(C, 'Vael', 5);
R.recordResult(C, prof, true);
let p = prof.run.pending;
ok(p && p.kind === 'cards' && p.options.length === 3 && new Set(p.options).size === 3, 'Sieg → 3 verschiedene Karten');
ok(p.options.every((id) => byId[id] && (byId[id].nation === 'Vael' || byId[id].nation === 'neutral')), 'Angebot aus Nations-/Neutralpool');
ok(R.encounterFor(prof.run) === null, 'Kein Gefecht, solange Belohnung offen');
ok(!R.chooseReward(C, prof.run, 'gibt_es_nicht'), 'Fremde ID abgelehnt');
ok(R.chooseReward(C, prof.run, p.options[1]) && prof.run.deck.length === 21 && prof.run.deck.includes(p.options[1]), 'Wahl landet im Deck');
ok(prof.run.current === 1 && !prof.run.pending, 'Weiter zu Knoten 2');
R.recordResult(C, prof, true);
ok(R.chooseReward(C, prof.run, null) && prof.run.deck.length === 21 && prof.run.current === 2, 'Überspringen');
// Gewichte: viele Würfe
const tally = { bronze: 0, silver: 0, gold: 0 };
const rnd = R.rng(1);
for (let i = 0; i < 200; i++) R.rollRewards(C, prof.run, { bronze: 80, silver: 20, gold: 0 }, 3, rnd).forEach((id) => { tally[R.rarityOf(byId[id])]++; });
ok(tally.gold === 0 && tally.bronze > tally.silver && tally.silver > 0, 'Seltenheitsgewichte ' + JSON.stringify(tally));
const tally2 = { bronze: 0, silver: 0, gold: 0 };
for (let i = 0; i < 200; i++) R.rollRewards(C, prof.run, R.NODE_TYPES.elite.reward.weights, 3, rnd).forEach((id) => { tally2[R.rarityOf(byId[id])]++; });
ok(tally2.bronze === 0 && tally2.gold > 100 && tally2.silver > tally2.gold, 'Elite-Gewichte (nur Silber/Gold) ' + JSON.stringify(tally2));
// Kopienlimit: volle Goldkarte wird nicht mehr angeboten
const gl = C.cards.find((c) => c.nation === 'Vael' && c.rarity === 'gold' && c.typ !== 'Doktrin');
const fake = { nation: 'Vael', deck: [gl.id] };
for (let i = 0; i < 100; i++) ok(!R.rollRewards(C, fake, { gold: 100 }, 3, rnd).includes(gl.id), 'Gold-Limit im Angebot');

/* ---------- 5. Rast ---------- */
ok(R.currentNode(prof.run).type === 'rast', 'Knoten 3 = Rast');
ok(!R.rest(C, prof.run, 'remove', 'gibt_es_nicht'), 'Rast: unbekannte Karte');
const rm = prof.run.deck[0];
ok(R.rest(C, prof.run, 'remove', rm) && prof.run.deck.length === 20 && prof.run.current === 3, 'Rast: Karte abgeben');
const small15 = { status: 'active', pending: null, current: 0, nodes: [{ i: 0, type: 'rast' }], deck: small.cards.slice(0, 15) };
ok(!R.rest(C, small15, 'remove', small15.deck[0]), 'Rast: nicht unter 15 Karten');
// Elite: 1 aus 4, nur Silber/Gold, keine zweite Doktrin (t366)
R.recordResult(C, prof, true);
const eo = prof.run.pending.options;
ok(prof.run.pending.kind === 'cards' && eo.length === 4 && new Set(eo).size === 4 && !prof.run.pendingNext, 'Elite: 1 aus 4, keine Doktrinwahl');
ok(eo.every((id) => R.rarityOf(byId[id]) !== 'bronze' && byId[id].typ !== 'Doktrin'), 'Elite-Angebot nur Silber/Gold');
R.chooseReward(C, prof.run, eo[3]);
ok(!prof.run.pending && prof.run.current === 4 && prof.run.doctrines.length === 1 && prof.run.deck.includes(eo[3]), 'Nach Elite weiter mit 1 Doktrin');
ok(!R.chooseReward(C, prof.run, null), 'Keine offene Wahl mehr');
R.recordResult(C, prof, true); R.chooseReward(C, prof.run, null);
ok(R.rest(C, prof.run, 'supply') && prof.run.pending && prof.run.pending.options.length === 3, 'Rast: Nachschub 1 aus 3');
R.chooseReward(C, prof.run, prof.run.pending.options[0]);
ok(prof.run.current === 6 && R.currentNode(prof.run).type === 'boss', 'Boss erreicht');
R.recordResult(C, prof, true);
ok(prof.run.status === 'won' && prof.meta.wins === 1 && prof.meta.runs === 1, 'Boss besiegt → Lauf gewonnen');
ok(prof.meta.unlocked.length === 0 && Object.keys(R.UNLOCKS).length === 0, 'Meta: keine Doktrin-Freischaltung mehr');
ok(R.newRun(C, 'Lyr', 3, prof.meta).doctrines.length === 1, 'Nach Sieg weiter 1 Doktrin');
const lyrD = w.DC_NATION_DECKS.Lyr.doktrinen;
ok(R.newRun(C, 'Lyr', 3, prof.meta, { doctrine: lyrD[1] }).doctrines.join() === lyrD[1], 'Laufstart mit gewählter Doktrin');
ok(R.encounterFor(R.newRun(C, 'Lyr', 3, null, { doctrine: lyrD[1] })).doctrine0.join() === lyrD[1], 'Gewählte Doktrin geht in die Partie');

/* ---------- 6. Niederlage ---------- */
const lp = R.emptyProfile(); lp.run = R.newRun(C, 'Sahr', 11);
R.recordResult(C, lp, true); R.chooseReward(C, lp.run, null);
R.recordResult(C, lp, false);
ok(lp.run.status === 'lost' && lp.meta.losses === 1 && lp.meta.runs === 1 && lp.meta.bestNode === 1, 'Niederlage beendet den Lauf');
ok(R.encounterFor(lp.run) === null, 'Nach Niederlage kein Gefecht');
R.recordResult(C, lp, true);
ok(lp.run.status === 'lost' && lp.meta.runs === 1, 'Nach Ende keine weiteren Ergebnisse');
const ap = R.emptyProfile(); ap.run = R.newRun(C, 'Sahr', 12); R.abandon(ap);
ok(ap.run.status === 'lost' && ap.meta.losses === 1, 'Aufgeben = Niederlage');

/* ---------- 7. Speichern/Laden ---------- */
function store() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; }
const s = store();
ok(R.KEY === 'dc_roguelite', 'Speicherschlüssel');
const empty = R.load(s, 'u1');
ok(empty.run === null && empty.meta.runs === 0, 'Leerer Stand');
const sp = R.emptyProfile(); sp.run = R.newRun(C, 'Orthea', 21); R.recordResult(C, sp, true);
R.save(s, 'u1', sp);
const back = R.load(s, 'u1');
ok(JSON.stringify(back) === JSON.stringify(sp), 'Laden = Speichern');
ok(back.run.pending.options.join() === sp.run.pending.options.join(), 'Offene Belohnung bleibt nach Neuladen');
ok(R.load(s, 'u2').run === null, 'Benutzer getrennt');
R.save(s, 'u2', lp);
ok(R.load(s, 'u1').run.nation === 'Orthea' && R.load(s, 'u2').run.nation === 'Sahr', 'Zwei Benutzer nebeneinander');
R.chooseReward(C, back.run, back.run.pending.options[0]); R.save(s, 'u1', back);
ok(R.load(s, 'u1').run.deck.length === 21 && R.load(s, 'u1').run.current === 1, 'Fortsetzen nach Wahl');
R.clearRun(s, 'u2');
ok(R.load(s, 'u2').run === null && R.load(s, 'u2').meta.losses === 1, 'clearRun behält Meta');
s.setItem('dc_roguelite', '{kaputt');
ok(R.load(s, 'u1').run === null, 'Kaputter Stand → leer');
s.setItem('dc_roguelite', JSON.stringify({ v: 99, users: { u1: sp } }));
ok(R.load(s, 'u1').run === null, 'Fremde Version → leer');
s.setItem('dc_roguelite', JSON.stringify({ v: 1, users: { u1: { run: { v: 1, deck: 'x' }, meta: { runs: 2 } } } }));
const half = R.load(s, 'u1');
ok(half.run === null && half.meta.runs === 2 && Array.isArray(half.meta.unlocked), 'Unvollständiger Lauf verworfen, Meta ergänzt');
// Weiterwürfeln nach Laden bleibt deterministisch
const a1 = R.emptyProfile(); a1.run = R.newRun(C, 'Namar', 31);
const a2 = JSON.parse(JSON.stringify(a1));
R.recordResult(C, a1, true); R.recordResult(C, a2, true);
ok(a1.run.pending.options.join() === a2.run.pending.options.join(), 'Belohnung reproduzierbar aus Seed + Zähler');

/* ---------- 7b. Migration (Stände aus 0.684 mit 2 Doktrinen) ---------- */
{
  const ms = store();
  const old = R.emptyProfile();
  old.run = R.newRun(C, 'Vael', 41);
  const vd = w.DC_NATION_DECKS.Vael.doktrinen;
  old.run.doctrines = [vd[0], vd[1]];
  old.run.current = 3; old.run.nodes[0].done = old.run.nodes[1].done = old.run.nodes[2].done = old.run.nodes[3].done = true;
  old.run.pending = { kind: 'doctrine', options: [vd[1], 'dc_x', 'dc_y'] };
  old.run.nodes[6].enemy.doctrines = vd.slice();
  old.meta.unlocked = ['zweite_doktrin']; old.meta.wins = 1;
  ms.setItem('dc_roguelite', JSON.stringify({ v: 1, users: { u1: old } }));
  const m = R.load(ms, 'u1');
  ok(m.run.doctrines.length === 1 && m.run.doctrines[0] === vd[0], 'Migration: auf erste Doktrin gekürzt');
  ok(!m.run.pending && !m.run.pendingNext && m.run.current === 4, 'Migration: offene Doktrinwahl verworfen, weiter zum nächsten Knoten');
  ok(m.run.nodes[6].enemy.doctrines.length === 1, 'Migration: Gegnerdeck 1 Doktrin');
  ok(m.meta.unlocked.length === 0 && m.meta.wins === 1, 'Migration: Freischaltung entfernt, Zähler bleiben');
  ok(w.DC_checkDeckForMatch(m.run.deck, m.run.doctrines, C, 'roguelite').ok, 'Migrierter Lauf spielbar');
  const old2 = R.emptyProfile(); old2.run = R.newRun(C, 'Vael', 42);
  old2.run.doctrines = vd.slice(); old2.run.current = 3;
  old2.run.pending = { kind: 'cards', options: old2.run.deck.slice(0, 3) };
  old2.run.pendingNext = { kind: 'doctrine', options: [vd[1]] };
  ms.setItem('dc_roguelite', JSON.stringify({ v: 1, users: { u2: old2 } }));
  const m2 = R.load(ms, 'u2');
  ok(m2.run.pending && m2.run.pending.kind === 'cards' && !m2.run.pendingNext && m2.run.current === 3 && m2.run.doctrines.length === 1, 'Migration: Kartenwahl bleibt, Doktrinwahl entfällt');
  R.save(ms, 'u2', m2);
  ok(JSON.parse(ms.getItem('dc_roguelite')).users.u2.run.doctrines.length === 1, 'Migration wird gespeichert');
  const fin = R.emptyProfile(); fin.run = R.newRun(C, 'Vael', 43); fin.run.status = 'lost'; fin.run.doctrines = vd.slice(); fin.run.pending = { kind: 'doctrine', options: [vd[1]] };
  ms.setItem('dc_roguelite', JSON.stringify({ v: 1, users: { u3: fin } }));
  const m3 = R.load(ms, 'u3');
  ok(m3.run.status === 'lost' && !m3.run.pending && m3.run.current === 0, 'Migration: beendeter Lauf bleibt beendet');
}

/* ---------- 8. Partie mit kleinen Decks (Engine + Bot, headless) ---------- */
function play(e, seed) {
  const eng = new w.DCEngine.Engine(C, { seed, rules: e.rules });
  eng.createMatch({ seed, mode: 'bot', name0: 'Spieler', name1: e.enemyName, deck0: e.deck0, deck1: e.deck1, doctrine0: e.doctrine0, doctrine1: e.doctrine1 });
  const fail = {}; let steps = 0, stuck = 0;
  while (eng.state.winner == null && steps < 6000 && eng.state.turn <= 40) {
    const pend = eng.state.pending, pid = pend && typeof pend.player === 'number' ? pend.player : eng.state.active;
    Bot.useDefaults(); Bot.applyCfg(pid === 1 ? e.botCfg : { model: 'test' });
    let act; try { act = Bot.step(eng, pid, fail) || { type: 'END_TURN', player: pid }; } catch (x) { act = { type: 'END_TURN', player: pid }; }
    if (act.player == null) act.player = pid;
    const res = eng.dispatch(act);
    if (!res || !res.ok) { fail[Bot.actKey(act)] = 1; if (++stuck > 40) { eng.dispatch({ type: 'END_TURN', player: eng.state.active }); stuck = 0; } } else { stuck = 0; for (const k in fail) delete fail[k]; }
    steps++;
  }
  return eng;
}
const pr = R.newRun(C, 'Merovan', 77);
const e1 = play(R.encounterFor(pr), 5001);
ok(e1.state.winner === 0 || e1.state.winner === 1, 'Knoten 1 (20 gegen 20) endet mit Sieger, Zug ' + e1.state.turn);
pr.current = 6;
const eb = play(R.encounterFor(pr), 5002);
ok(eb.rules.trophy_vp_to_win === 6 && eb.rules.ap_per_turn === 5, 'Boss: Override nur für diese Partie');
ok(eb.state.winner === 0 || eb.state.winner === 1, 'Boss (20 gegen 40) endet mit Sieger, Zug ' + eb.state.turn);
ok(new w.DCEngine.Engine(C, { seed: 1 }).rules.trophy_vp_to_win === 10, 'Ohne Override Standardregeln (Gefecht 10 SP)');

/* ---------- 9. Einbindung (statisch) ---------- */
const html = fs.readFileSync(path.join(L.WEB, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(L.WEB, 'js/ui/app.js'), 'utf8');
// t370: kein eigener Roguelite-Menüpunkt mehr – Feldzüge der Kampagne sind die Läufe.
ok(!/id="go-roguelite"/.test(html) && /id="go-kampagne"/.test(html) && /id="scr-kampagne"/.test(html) && /id="back-kampagne"/.test(html), 'Menüpunkt Kampagne statt Roguelite');
const at = (f) => html.indexOf('<script src="' + f);
ok(at('js/data/roguelite.js') > at('js/data/catalog.js') && at('js/data/catalog.js') > 0 && at('js/ui/campaign-ui.js') > at('js/ui/app.js') && at('js/ui/app.js') > 0, 'Skriptreihenfolge');
ok(/DC_checkDeckForMatch\(deck0, doctrine0, CATALOG, 'roguelite'\)/.test(app), 'app.js prüft Roguelite-Decks nach Modus');
const lib = fs.readFileSync(path.join(L.WEB, 'js/ui/library.js'), 'utf8');
const rui = fs.readFileSync(path.join(L.WEB, 'js/ui/campaign-ui.js'), 'utf8');
ok(/faceHtml: faceHtml/.test(lib) && /DCLib\.faceHtml\(id\)/.test(rui) && /DCLib\.zoom\(id\)/.test(rui), 'Roguelite nutzt die Kartendarstellung der Bibliothek');
ok(at('js/ui/campaign-ui.js') > at('js/ui/library.js') && at('js/ui/library.js') > 0, 'library.js vor campaign-ui.js');
ok((app.match(/DC_checkDeckForMatch\(b?built, (mine|botd)\.doctrines \|\| \[\]\)/g) || []).length === 2, 'Gefecht-Prüfung (Bibliotheksdecks) unverändert ohne Modus');
const rs = fs.readFileSync(path.join(L.WEB, 'js/ui/reset.js'), 'utf8');
ok(/dc_roguelite:/.test(rs) && /dc_campaign:/.test(rs), 'Zurücksetzen kennt dc_campaign und dc_roguelite');

console.log('test_roguelite_t365: ' + checks + ' Prüfungen OK');
