#!/usr/bin/env node
/**
 * t388: Kartenkorrekturen aus der Bibliotheksprüfung und Niemandsland-Wirkmittel in Einheiten,
 * Unterstützungen und Soforteinsätzen. Läuft über npm test von der Repo-Wurzel. Keine Produktlogik.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const L = require('../scripts/nation_pools/load_game.js');

const w = L.loadGame({ quiet: true });
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/ai/bot.js'), 'utf8'), { window: w, console, Math, JSON, Date, Object, Array, String, Number, Boolean, isFinite, parseInt, RegExp, Error });
const Bot = w.DCBot;
let checks = 0;
const ok = (c, m) => { checks += 1; assert.ok(c, m); };
const eq = (a, b, m) => { checks += 1; assert.equal(a, b, m); };
const C = w.DC_CATALOG.cards;
const card = (id) => C.find((c) => c.id === id);

const UNIT = (id, klasse, tags) => ({ id, typ: 'Einheit', klasse, name: id, ap: 1, atk: 4, def: 9, tags: ['einheit'].concat(tags), text: '', effects: [], keywords: [] });
const DEFS = [UNIT('t_inf', 'Infanterie', ['infanterie']), UNIT('t_tank', 'Panzer', ['panzer', 'kette', 'gepanzert'])];

/** Leeres Gefecht: Spieler 0 am Zug, keine Hand. */
function game() {
  const eng = L.newMatch(w, 'Steinmark', 11);
  DEFS.forEach((d) => { eng.byId[d.id] = d; });
  L.clearBoard(eng);
  eng.state.players.forEach((p) => { p.hand = []; p.doctrines = []; });
  eng.player(0).ap = 5;
  return eng;
}
const act = (eng, a) => { const r = eng.dispatch(a); assert.ok(r.ok, JSON.stringify(a) + ' → ' + r.error); return r; };
const put = (eng, pid, id, s, r) => L.put(eng, pid, id, s || 'C', r || 0);
const support = (eng, pid, id) => { const i = eng.instFromId(id, pid); eng.player(pid).support[0] = i; return i; };
const lay = (eng, pid, s, r, type, by) => eng.placeNml(eng.player(pid), s, r, eng.byId['dc_tok_' + type].layer, eng._makeNmlToken('dc_tok_' + type, by == null ? 1 - pid : by));
const type = (eng, pid, layer, s, r) => eng._nmlType(eng[layer === 'air' ? 'nmlAir' : 'nmlGround'](eng.player(pid), s || 'C', r || 0));
const acts = (eng) => eng.listActions(0);
const listed = (eng, uid) => acts(eng).some((a) => a.uid === uid && a.ability === 'NML');
function use(eng, inst, pick) {
  act(eng, { type: 'USE_ABILITY', player: 0, uid: inst.uid });
  eq(eng.state.pending.kind, 'nml-ability', 'Auswahl offen');
  const c = eng.state.pending.choices.find(pick);
  ok(c, 'Wahl vorhanden: ' + eng.state.pending.choices.map((x) => x.label).join(' | '));
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: c.target });
}
function playCard(eng, id) {
  const inst = eng.instFromId(id, 0);
  eng.player(0).hand.push(inst);
  eng.player(0).ap = 5;
  return { inst, r: eng.dispatch({ type: 'PLAY', player: 0, uid: inst.uid }) };
}

// ---- 1) Kartenkorrekturen
const renames = require('../scripts/cards-review/renames_t388.json');
eq(Object.keys(renames).length, 171, 'Umbenennungen');
for (const id of Object.keys(renames)) eq(card(id) && card(id).name, renames[id], 'neuer Name ' + id);
const names = C.map((c) => c.name.trim().toLowerCase());
Object.values(renames).forEach((n) => eq(names.filter((x) => x === n.toLowerCase()).length, 1, 'Name eindeutig: ' + n));
C.forEach((c) => ok(!/\[[A-ZÄÖÜ][^\]]*\]/.test(c.text || ''), 'kein Klammer-Vermerk im Text: ' + c.id));
const newArt = fs.readdirSync(path.join(L.WEB, 'assets/cards/art-v2'));
['dc_b_auenheim_hof_904', 'dc_b_lydon_traeger_791', 'dc_b_volle_kolonne_488'].forEach((id) => ok(newArt.includes(id + '.jpg'), 'neues Motiv ' + id));
eq(C.length, 1772, 'Katalog');

// ---- 2) Pioniere
{
  const eng = game();
  const pio = put(eng, 0, 'dc_nml_pionierzug'); put(eng, 1, 't_inf');
  eq(listed(eng, pio.uid), true, 'als Aktion gelistet');
  use(eng, pio, (c) => c.op === 'lay' && c.owner === 1);
  eq(type(eng, 1, 'ground'), 'stacheldraht', 'Draht verlegt');
  eq(eng.player(0).ap, 4, '1 AP');
  eq(pio.attackUsed, true, 'statt Angriff');
  eq(eng.dispatch({ type: 'USE_ABILITY', player: 0, uid: pio.uid }).ok, false, 'nur einmal');
}
for (const id of ['dc_nml_pionierzug', 'dc_np_eldran_pioniere_der_grenzmark']) {
  const eng = game();
  const pio = put(eng, 0, id); put(eng, 1, 't_inf');
  lay(eng, 0, 'C', 0, 'panzersperre', 1);
  use(eng, pio, (c) => c.op === 'clear' && c.owner === 0);
  eq(type(eng, 0, 'ground'), '', id + ' räumt');
}
{
  const eng = game();
  const park = support(eng, 0, 'dc_nml_pionierpark'); put(eng, 1, 't_tank', 'L');
  use(eng, park, (c) => c.token === 'dc_tok_panzersperre' && c.section === 'L');
  eq(type(eng, 1, 'ground', 'L'), 'panzersperre', 'Pionierpark, jeder Abschnitt');
  eq(eng.dispatch({ type: 'ACTIVATE_SUPPORT', player: 0, uid: park.uid }).ok, false, '1× je Zug');
}

// ---- 3) Abwurf und Luftlande
{
  const eng = game();
  const para = put(eng, 0, 'dc_nml_fallschirmjaeger'), foe = put(eng, 1, 't_inf');
  lay(eng, 0, 'C', 0, 'stacheldraht', 1); lay(eng, 1, 'C', 0, 'minenfeld', 1);
  const a = eng.findInst(para.uid), t = eng.findInst(foe.uid);
  eq(eng._nmlAttackMods(a, t).ap, 0, 'kein AP-Aufschlag');
  act(eng, { type: 'ATTACK', player: 0, uid: para.uid, target: foe.uid });
  eq(type(eng, 1, 'ground'), 'minenfeld', 'Mine zündet nicht');
  eq(type(eng, 0, 'ground'), 'stacheldraht', 'Draht bleibt liegen');
}
{
  const eng = game();
  const inst = eng.instFromId('dc_nml_fallschirmjaeger', 0); eng.player(0).hand.push(inst); put(eng, 1, 't_inf');
  act(eng, { type: 'PLAY', player: 0, uid: inst.uid });
  act(eng, { type: 'CHOOSE_SLOT', player: 0, slot: { section: 'C', row: 0 } });
  eq(eng.state.pending.kind, 'nml-place', 'Abwurf-Auswahl');
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: inst.uid });
  eq(type(eng, 0, 'air'), 'nebel', 'Nebel abgeworfen');
}
ok(card('dc_eh_eingreif').effects.some((e) => e.code === 'LUFTLANDUNG'), 'Eingreiftruppe überwindet Hindernisse');

// ---- 4) Mörser, Gas, Leuchtmunition, Gasschutz
const moerser = C.filter((c) => c.klasse === 'Artillerie' && /moerser$/.test(c.id)).map((c) => c.id).concat('dc_eh_moerser');
eq(moerser.length, 16, '15 Nationenmörser und Mörser-Team');
for (const id of moerser) {
  const eng = game();
  const m = put(eng, 0, id); put(eng, 1, 't_inf');
  use(eng, m, (c) => c.op === 'lay' && c.owner === 1);
  eq(type(eng, 1, 'air'), 'nebel', id + ' Nebelgranate');
}
{
  const eng = game();
  const g = put(eng, 0, 'dc_nml_gaswerfer'); put(eng, 1, 't_inf'); put(eng, 0, 't_inf', 'C', 1);
  act(eng, { type: 'USE_ABILITY', player: 0, uid: g.uid });
  ok(eng.state.pending.choices.every((c) => c.owner === 1), 'Gas nur auf den Gegner');
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: eng.state.pending.choices[0].target });
  eq(type(eng, 1, 'air'), 'giftgas', 'Gas verschossen');
  eq(eng.player(0).ap, 3, '2 AP');
}
{
  const eng = game();
  const s = put(eng, 0, 'dc_nml_leuchtspaeher'), foe = put(eng, 1, 't_inf');
  foe.facedown = true;
  use(eng, s, (c) => c.op === 'lay');
  eq(type(eng, 1, 'air'), 'leuchtmunition', 'Leuchtkugel');
  eq(foe.facedown, false, 'aufgedeckt');
  const eng2 = game();
  const bat = support(eng2, 0, 'dc_nml_leuchtbatterie'); put(eng2, 1, 't_inf', 'R');
  use(eng2, bat, (c) => c.owner === 1);
  eq(type(eng2, 1, 'air', 'R'), 'leuchtmunition', 'Leuchtbatterie');
}
{
  const eng = game();
  const trupp = put(eng, 0, 'dc_nml_gasschutztrupp'), mate = put(eng, 0, 't_inf', 'C', 1);
  lay(eng, 0, 'C', 0, 'giftgas', 1); lay(eng, 0, 'C', 1, 'giftgas', 1);
  const d0 = trupp.def, d1 = mate.def;
  eng._tickNml(eng.player(0));
  eq(trupp.def, d0, 'Gasmaske schützt');
  eq(mate.def, d1 - 1, 'ohne Maske 1 Schaden');
  use(eng, trupp, (c) => c.op === 'clear_air' && c.row === 1);
  eq(type(eng, 0, 'air', 'C', 1), '', 'Gas vertrieben');
  const eng2 = game();
  support(eng2, 0, 'dc_nml_gasschutzlager');
  const u = put(eng2, 0, 't_inf'); lay(eng2, 0, 'C', 0, 'giftgas', 1);
  const before = u.def; eng2._tickNml(eng2.player(0));
  eq(u.def, before, 'Gasschutzlager schützt');
}

// ---- 5) Soforteinsätze
{
  const eng = game();
  put(eng, 1, 't_inf', 'L', 0); put(eng, 1, 't_inf', 'L', 1);
  const { inst } = playCard(eng, 'dc_nml_nebelteppich');
  eq(eng.state.pending.kind, 'nml-section', 'Abschnittswahl');
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: 'sec:enemy:L' });
  eq(type(eng, 1, 'air', 'L', 0) + type(eng, 1, 'air', 'L', 1), 'nebelnebel', 'Nebelteppich');
  ok(eng.player(0).grave.some((c) => c.uid === inst.uid), 'Karte im Ablagestapel');
}
{
  const eng = game();
  put(eng, 1, 't_inf', 'R');
  playCard(eng, 'dc_nml_leuchtschirm');
  ok(eng.state.pending.choices.every((c) => c.side === 'enemy'), 'nur Gegner');
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: 'sec:enemy:R' });
  eq(type(eng, 1, 'air', 'R'), 'leuchtmunition', 'Leuchtschirm');
}
{
  const eng = game();
  put(eng, 1, 't_inf', 'C', 0); lay(eng, 1, 'C', 0, 'stacheldraht', 1); lay(eng, 1, 'C', 1, 'minenfeld', 1);
  const h = eng.player(0).hand.length;
  playCard(eng, 'dc_nml_sprenggasse');
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: 'sec:enemy:C' });
  eq(type(eng, 1, 'ground', 'C', 0) + type(eng, 1, 'ground', 'C', 1), '', 'Sprenggasse räumt');
  eq(eng.player(0).hand.length, h + 1, 'zieht 1');
}
{
  const eng = game();
  const u = put(eng, 0, 't_inf'); u.defMax = u.def; u.def -= 3; lay(eng, 0, 'C', 0, 'giftgas', 1);
  const def = u.def, h = eng.player(0).hand.length;
  playCard(eng, 'dc_nml_versorgungsabwurf');
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: 'sec:own:C' });
  eq(type(eng, 0, 'air'), '', 'Gas weg');
  eq(u.def, def + 1, 'heilt 1');
  eq(eng.player(0).hand.length, h + 1, 'zieht 1');
}
{
  const eng = game();
  put(eng, 0, 't_inf'); lay(eng, 0, 'C', 0, 'stacheldraht', 1);
  playCard(eng, 'dc_b_pioniereinsatz_584');
  act(eng, { type: 'CHOOSE_TARGET', player: 0, target: 'sec:own:C' });
  eq(type(eng, 0, 'ground'), '', 'Pioniereinsatz räumt');
}
{
  const eng = game();
  const r = playCard(eng, 'dc_nml_nebelteppich').r;
  eq(r.ok, false, 'ohne Ziel nicht spielbar');
  eq(eng.player(0).hand.length, 1, 'Karte bleibt auf der Hand');
}

// ---- 6) KI
{
  const eng = game();
  const pio = put(eng, 0, 'dc_nml_pionierzug'); put(eng, 0, 't_inf', 'C', 1);
  const gas = put(eng, 0, 'dc_nml_gasschutztrupp', 'L'); put(eng, 0, 't_inf', 'L', 1); lay(eng, 0, 'L', 1, 'giftgas', 1);
  put(eng, 1, 't_tank', 'R');
  const before = JSON.stringify(eng.state.players[0].nml);
  let used = false;
  for (let i = 0; i < 12 && eng.state.active === 0; i++) {
    const a = Bot.step(eng, 0);
    const res = eng.dispatch(a);
    ok(res.ok, 'Bot-Zug legal: ' + JSON.stringify(a) + ' ' + res.error);
    if (a.type === 'USE_ABILITY' && a.uid === gas.uid) used = true;
    if (a.type === 'END_TURN') break;
  }
  ok(used && JSON.stringify(eng.state.players[0].nml) !== before, 'Bot vertreibt Gas');
  ok(pio, 'Pionier im Feld');
}

console.log('PASS t388 Niemandsland-Karten: ' + checks + ' Prüfungen');
