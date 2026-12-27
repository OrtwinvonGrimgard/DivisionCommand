/**
 * t285: Aktive Doktrin-Fähigkeiten und Stellungswechsel. Die Engine listet sie in `listActions`, setzt die
 * Regeln durch (1× pro Zug, Ziele, Kosten), und der Test-Bot setzt sie in passenden Lagen ein.
 * Szenarien direkt auf der Engine wie in test_bot_t254.js. Läuft über `npm test` von der Repo-Wurzel.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const L = require('../scripts/nation_pools/load_game.js');

const INF = 'dc_eh_freiwilligenzug'; // 1 AP, 2/2 Infanterie
const PANZER = 'dc_eh_donner'; // 3 AP, 4/4 Panzer (gepanzert)
const ART = 'dc_su_artillerie'; // Feuerauftrag 2 AP, 3 Schaden
const FESTUNG = 'dc_su_festung'; // Befestigung (Unterstützung)
const MOVER = 'dc_b_wartebach_wache_46'; // Infanterie 2/4 mit Stellungswechsel
const NACHSCHUB = 'dc_dok_sicherer_nachschub';
const BOLLWERK = 'dc_dok_bollwerk';

/**
 * Frische Partie mit leerem Brett, Spieler 0 am Zug, Bot geladen.
 * @returns {{eng: object, Bot: object}}
 */
function boot() {
  const w = L.loadGame({ quiet: true });
  vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/ai/bot.js'), 'utf8'), { window: w, console: { log() {}, warn() {} }, Math, JSON, Object, Array, String, Number, Error });
  const eng = L.newMatch(w, 'Steinmark', 21);
  L.clearBoard(eng);
  eng.state.players.forEach((p) => { p.hand = []; p.deck = []; p.grave = []; p.ap = 5; p.flags = p.flags || {}; p.doctrines = []; });
  eng.state.pending = null; eng.state.turn = 6; eng.state.active = 0; eng.state.phase = 'main';
  return { eng, Bot: w.DCBot };
}
/**
 * Doktrin für Spieler `pid` setzen.
 * @param {object} eng @param {number} pid @param {string} id
 */
function doctrine(eng, pid, id) { eng.player(pid).doctrines = [eng.instFromId(id, pid)]; }
/**
 * Karte in die Unterstützung (nicht frisch).
 * @param {object} eng @param {number} pid @param {string} id @returns {object}
 */
function support(eng, pid, id) {
  const inst = eng.instFromId(id, pid); inst.summonedTurn = -9; inst.playedTurn = -9; inst.flags = inst.flags || {};
  const p = eng.player(pid); const i = p.support.findIndex((x) => !x); if (i < 0) p.support.push(inst); else p.support[i] = inst;
  return inst;
}
/**
 * Bot-Schritt, der von dispatch angenommen werden muss.
 * @param {object} eng @param {object} Bot @param {number} pid @returns {object}
 */
function stepOk(eng, Bot, pid) {
  const a = Bot.step(eng, pid, {});
  const r = eng.dispatch(a);
  assert.ok(r && r.ok, 'Bot-Aktion legal: ' + JSON.stringify(a) + ' → ' + (r && r.error));
  return a;
}
/** @param {object} eng @param {string} type @returns {object[]} */
const listed = (eng, type) => eng.listActions(0).filter((a) => a.type === type);

// 1) Feldreparatur: heilt alle beschädigten gepanzerten eigenen Fronteinheiten um 2 (nicht über volle DEF),
//    kostenlos, 1× pro Zug; Infanterie ist kein Ziel. Der Bot nutzt sie vor den Angriffen.
{
  const { eng, Bot } = boot();
  doctrine(eng, 0, NACHSCHUB);
  const pz = L.put(eng, 0, PANZER, 'C', 0); pz.def = 1;
  const pz2 = L.put(eng, 0, PANZER, 'R', 0); pz2.def = 3;
  const inf = L.put(eng, 0, INF, 'L', 0); inf.def = 1;
  L.put(eng, 1, INF, 'R', 0);
  const max = Number(eng.defOf(pz2).def) || 4;
  assert.equal(listed(eng, 'HEAL_ARMORED').length, 1, 'ein Eintrag, der alle Panzer heilt');
  assert.equal(eng.dispatch({ type: 'HEAL_ARMORED', player: 0, uid: inf.uid }).code, 'HEAL_NONE', 'Infanterie ist kein Ziel');
  const a = stepOk(eng, Bot, 0);
  assert.equal(a.type, 'HEAL_ARMORED');
  assert.equal(pz.def, 3, 'heilt 2'); assert.equal(pz2.def, Math.min(max, 5), 'zweiter Panzer geheilt, nicht über volle DEF');
  assert.equal(inf.def, 1, 'Infanterie bleibt'); assert.equal(eng.player(0).ap, 5, 'kostenlos');
  assert.equal(listed(eng, 'HEAL_ARMORED').length, 0, 'danach nicht mehr gelistet');
  pz.def = 1;
  assert.equal(eng.dispatch({ type: 'HEAL_ARMORED', player: 0, uid: pz.uid }).code, 'HEAL_USED', '1× pro Zug');
  console.log('ok t285 Feldreparatur: Regeln und Bot-Nutzung');
}
{
  const { eng } = boot();
  const pz = L.put(eng, 0, PANZER, 'C', 0); pz.def = 2;
  assert.equal(listed(eng, 'HEAL_ARMORED').length, 0, 'ohne Doktrin keine Feldreparatur');
  assert.equal(eng.dispatch({ type: 'HEAL_ARMORED', player: 0, uid: pz.uid }).ok, false);
}

// 1b) Bollwerk: seit 0.732 (t406) +1 DEF nur für eigene Infanterie, +1 ATK ab 6 DEF (Bollwerk-Bonus eingerechnet) für alle.
{
  const { eng } = boot();
  const inf = L.put(eng, 0, INF, 'C', 0);
  const pz = L.put(eng, 0, PANZER, 'C', 1);
  const before = eng.currentAtkDef(inf), pzBefore = eng.currentAtkDef(pz);
  doctrine(eng, 0, BOLLWERK);
  const after = eng.currentAtkDef(inf);
  assert.equal(after.def, before.def + 1, 'Bollwerk +1 DEF für Infanterie');
  assert.equal(after.atk, before.atk + (before.def + 1 >= 6 ? 1 : 0), '+1 ATK nur ab 6 DEF');
  assert.equal(eng.currentAtkDef(pz).def, pzBefore.def, 'Panzer ohne DEF-Bonus (seit 0.732)');
  inf.defMax = 5; inf.def = 5;
  const big = eng.currentAtkDef(inf);
  assert.ok(big.def >= 6 && big.atk === before.atk + 1, 'mit 6 DEF +1 ATK');
  inf.def = 3;
  assert.equal(eng.currentAtkDef(inf).atk, before.atk, 'beschädigt unter 6 DEF: kein ATK-Bonus');
  console.log('ok t285 Bollwerk: Infanterie +1 DEF, +1 ATK ab 6 DEF');
}

// 2) Schutzwall: Befestigung aus dem Ablagestapel für 2 AP; Bot nutzt übrige AP dafür, 1× pro Zug.
{
  const { eng, Bot } = boot();
  doctrine(eng, 0, BOLLWERK);
  const f = eng.instFromId(FESTUNG, 0); eng.player(0).grave.push(f);
  eng.player(0).ap = 2;
  assert.equal(listed(eng, 'SCHUTZWALL').length, 1);
  const a = stepOk(eng, Bot, 0);
  assert.equal(a.type, 'SCHUTZWALL');
  assert.ok(eng.player(0).hand.some((c) => c.uid === f.uid), 'Festung auf der Hand'); assert.equal(eng.player(0).ap, 0);
  assert.equal(listed(eng, 'SCHUTZWALL').length, 0);
  console.log('ok t285 Schutzwall: Bot holt Befestigung mit übrigen AP');
}
{
  const { eng } = boot();
  doctrine(eng, 0, BOLLWERK);
  eng.player(0).ap = 5;
  assert.equal(listed(eng, 'SCHUTZWALL').length, 0, 'leerer Ablagestapel: nicht gelistet');
  assert.equal(eng.dispatch({ type: 'SCHUTZWALL', player: 0 }).code, 'SCHUTZWALL_EMPTY');
}

// 3) Überschuss: Unterstützung, die ihre Fähigkeit schon eingesetzt hat, wird für 2 AP wieder bereit.
{
  const { eng, Bot } = boot();
  doctrine(eng, 0, NACHSCHUB);
  const art = support(eng, 0, ART);
  const foe = L.put(eng, 1, INF, 'C', 0);
  assert.equal(listed(eng, 'UEBERSCHUSS').length, 0, 'bereite Unterstützung ist kein Ziel');
  art.flags.exhausted = true;
  eng.player(0).ap = 4;
  assert.equal(listed(eng, 'UEBERSCHUSS').map((a) => a.uid).join(','), art.uid);
  const a = stepOk(eng, Bot, 0);
  assert.equal(a.type, 'UEBERSCHUSS', 'Bot nutzt Überschuss für einen zweiten Feuerauftrag');
  assert.equal(art.flags.exhausted, false); assert.equal(eng.player(0).ap, 2);
  let n = 0;
  while (eng.frontList(eng.player(1)).some((l) => l.inst.uid === foe.uid) && n++ < 6) stepOk(eng, Bot, 0);
  assert.ok(!eng.frontList(eng.player(1)).some((l) => l.inst.uid === foe.uid), 'zweiter Feuerauftrag vernichtet das Ziel');
  art.flags.exhausted = true; eng.player(0).ap = 5;
  assert.equal(eng.dispatch({ type: 'UEBERSCHUSS', player: 0, uid: art.uid }).code, 'UEBER_USED', '1× pro Zug');
  console.log('ok t285 Überschuss: Regeln und Bot-Nutzung');
}
{
  const { eng, Bot } = boot();
  doctrine(eng, 0, NACHSCHUB);
  const art = support(eng, 0, ART); art.flags.exhausted = true;
  L.put(eng, 1, INF, 'C', 0);
  eng.player(0).ap = 3; // 2 AP Überschuss + 2 AP Feuerauftrag passen nicht
  const a = Bot.step(eng, 0, {});
  assert.notEqual(a.type, 'UEBERSCHUSS', 'kein Überschuss, wenn die zweite Fähigkeit nicht bezahlbar ist');
}

// 4) Stellungswechsel (v0.736: Standard Veteran kwMove=2, Rekrut kwMove=0): leeren Abschnitt besetzen,
//    wenn die Einheit schon angegriffen hat; nie eine Lücke vor dem Feind öffnen.
{
  const { eng, Bot } = boot();
  assert.equal(Number(Bot.cfg.kwMove), 2, 'Standard (Veteran): Stellungswechsel aktiv');
  Bot.setDifficulty('rekrut');
  assert.equal(Number(Bot.cfg.kwMove), 0, 'Rekrut: Stellungswechsel aus');
  const mv = L.put(eng, 0, MOVER, 'L', 0); mv.attackUsed = true;
  L.put(eng, 0, INF, 'L', 1); L.put(eng, 1, INF, 'L', 0); L.put(eng, 1, INF, 'R', 0);
  eng.player(0).ap = 0;
  assert.notEqual(Bot.step(eng, 0, {}).type, 'KW_MOVE', 'Rekrut: kein Stellungswechsel');
}
{
  const { eng, Bot } = boot();
  Bot.applyCfg({ kwMove: 2 });
  const mv = L.put(eng, 0, MOVER, 'L', 0); mv.attackUsed = true;
  L.put(eng, 0, INF, 'L', 1);
  L.put(eng, 1, INF, 'L', 0); L.put(eng, 1, INF, 'R', 0);
  eng.player(0).ap = 0;
  assert.ok(listed(eng, 'KW_MOVE').some((a) => a.uid === mv.uid && a.slot.section === 'C'), 'Stellungswechsel gelistet');
  const a = stepOk(eng, Bot, 0);
  assert.equal(a.type, 'KW_MOVE'); assert.equal(a.slot.section, 'C');
  assert.equal(eng.player(0).front.C[0] && eng.player(0).front.C[0].uid, mv.uid);
  console.log('ok t285 Stellungswechsel: Bot besetzt leeren Abschnitt');
}
{
  const { eng, Bot } = boot();
  Bot.applyCfg({ kwMove: 2 });
  const mv = L.put(eng, 0, MOVER, 'L', 0); mv.attackUsed = true;
  L.put(eng, 1, INF, 'L', 0);
  eng.player(0).ap = 0;
  const a = Bot.step(eng, 0, {});
  assert.notEqual(a.type, 'KW_MOVE', 'letzte Einheit verlässt den umkämpften Abschnitt nicht');
  console.log('ok t285 Stellungswechsel: keine Lücke vor dem Feind');
}
console.log('PASS doctrine actives t285');
