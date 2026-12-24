#!/usr/bin/env node
/**
 * t387: Zwei-Schichten-Niemandsland (p.nml = { ground, air }): 5 Bugfixes, 7 Kampfmittel, Karten, KI.
 * Läuft über npm test von der Repo-Wurzel. Keine Produktlogik.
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

const UNIT = (id, klasse, tags, extra) => Object.assign({ id, typ: 'Einheit', klasse, name: id, ap: 1, atk: 4, def: 9, tags: ['einheit'].concat(tags), text: '', effects: [], keywords: [] }, extra || {});
const DEFS = [
  UNIT('t_inf', 'Infanterie', ['infanterie']),
  UNIT('t_tank', 'Panzer', ['panzer', 'kette', 'gepanzert']),
  UNIT('t_truck', 'Fahrzeug', ['fahrzeug']),
  UNIT('t_arty2', 'Artillerie', ['artillerie', 'steilfeuer-ii']),
  UNIT('t_arty4', 'Artillerie', ['artillerie', 'steilfeuer-iv'], { effects: [{ code: 'ATTACK_ANY_FRONT' }] }),
  UNIT('t_scout', 'Aufklärung', ['aufklaerung'], { effects: [{ code: 'AUFKLAERUNG', param: { n: 1 } }] }),
  UNIT('t_ambush', 'Infanterie', ['infanterie'], { keywords: ['Hinterhalt'] }),
  UNIT('t_ready', 'Infanterie', ['infanterie'], { keywords: ['Gefechtsbereit'] }),
  UNIT('t_move', 'Infanterie', ['infanterie'], { keywords: ['Stellungswechsel'] }),
  UNIT('t_movetank', 'Panzer', ['panzer', 'kette'], { keywords: ['Stellungswechsel'] }),
  UNIT('t_absetzen', 'Infanterie', ['infanterie'], { effects: [{ code: 'RELOCATE_HIDE' }], keywords: ['Absetzen'] }),
];

/** Leeres Gefecht: Spieler 0 am Zug, keine Hand, keine Unterstützung. */
function game() {
  const eng = L.newMatch(w, 'Steinmark', 11);
  DEFS.forEach((d) => { eng.byId[d.id] = d; });
  L.clearBoard(eng);
  eng.state.players.forEach((p) => { p.hand = []; p.doctrines = []; });
  eng.player(0).ap = 5;
  return eng;
}
const act = (eng, a) => { const r = eng.dispatch(a); assert.ok(r.ok, JSON.stringify(a) + ' → ' + r.error); return r; };
const attack = (eng, a, t) => act(eng, { type: 'ATTACK', player: a.owner, uid: a.uid, target: t.uid });
const lay = (eng, pid, s, r, type, by, over) => eng.placeNml(eng.player(pid), s, r, eng.byId['dc_tok_' + type].layer, eng._makeNmlToken('dc_tok_' + type, by == null ? 1 - pid : by, over));
const ground = (eng, pid, s, r) => eng.nmlGround(eng.player(pid), s || 'C', r || 0);
const air = (eng, pid, s, r) => eng.nmlAir(eng.player(pid), s || 'C', r || 0);
const cost = (eng, a, t) => eng._attackCost(eng.findInst(a.uid), eng.findInst(t.uid));
const endTurn = (eng) => act(eng, { type: 'END_TURN', player: eng.state.active });
const ready = (eng, u) => { u.attackUsed = false; u.flags.exhausted = false; eng.player(0).ap = 5; };
function duel(a, t) {
  const eng = game();
  return { eng, a: L.put(eng, 0, a || 't_inf', 'C', 0), t: L.put(eng, 1, t || 't_inf', 'C', 0) };
}
function playCard(eng, pid, id) {
  const card = eng.instFromId(id, pid);
  eng.player(pid).hand.push(card);
  eng.player(pid).ap = 5;
  const r = eng.dispatch({ type: 'PLAY', player: pid, uid: card.uid });
  return { r, card };
}
const choose = (eng, pid, uid) => act(eng, { type: 'CHOOSE_TARGET', player: pid, target: uid });

/* Datenmodell */
{
  const eng = game();
  const p = eng.player(0);
  ['L', 'C', 'R'].forEach((s) => { eq(p.nml[s].length, 3); p.nml[s].forEach((c) => ok(c.ground === null && c.air === null, 'leeres Feld')); });
  const mine = lay(eng, 0, 'L', 1, 'minenfeld');
  lay(eng, 0, 'L', 1, 'nebel');
  eq(eng.nmlCell(p, 'L', 1).ground, mine, 'Boden und Luft liegen getrennt');
  eq(eng.findInst(mine.uid).layer, 'ground');
  eq(eng.findInst(air(eng, 0, 'L', 1).uid).zone, 'nml');
  eng.clearNml(p, 'L', 1, 'air');
  eq(eng.nmlGround(p, 'L', 1), mine);
}

/* Bug 1: Mine mit charges 0 verschwindet (keine Geister-Mine). */
{
  const { eng, a, t } = duel();
  t.def = t.defMax = 40; a.def = a.defMax = 40;
  lay(eng, 1, 'C', 0, 'minenfeld', 1, { facedown: true });
  attack(eng, a, t);
  eq(ground(eng, 1).flags.charges, 1);
  eq(ground(eng, 1).facedown, false, 'ausgelöste Mine liegt offen');
  ready(eng, a);
  attack(eng, a, t);
  eq(ground(eng, 1), null, 'Mine nach der zweiten Auslösung entfernt');
  const hp = a.def;
  ready(eng, a); t.def = 40;
  const before = eng.state.events.length;
  attack(eng, a, t);
  ok(hp - a.def <= 4 && !eng.state.events.slice(before).some((e) => /Minenfeld zündet/.test(e.text || '')), 'keine dritte Zündung');
}

/* Bug 2: Räumkommando entfernt nur die Boden-Schicht. */
{
  const eng = game();
  L.put(eng, 1, 't_inf', 'C', 0);
  lay(eng, 1, 'C', 0, 'minenfeld', 1); lay(eng, 1, 'C', 0, 'nebel', 1);
  const { r } = playCard(eng, 0, 'dc_so_raeum');
  ok(r.ok, 'Räumkommando');
  eq(ground(eng, 1), null);
  eq(air(eng, 1).flags.type, 'nebel', 'Nebel bleibt');
  lay(eng, 1, 'C', 0, 'giftgas', 0);
  eq(playCard(eng, 0, 'dc_so_raeum').r.ok, false, 'nur Luft-Token: nichts zu räumen');
  eq(air(eng, 1).flags.type, 'giftgas');
}
/* Räumkommando: feindlich gelegtes Hindernis vor der eigenen Front, nie die eigene Mine; Auswahl bei mehreren. */
{
  const eng = game();
  L.put(eng, 0, 't_inf', 'C', 0); L.put(eng, 1, 't_inf', 'C', 0);
  lay(eng, 0, 'C', 0, 'stacheldraht', 1);
  lay(eng, 0, 'L', 0, 'minenfeld', 0);
  lay(eng, 1, 'C', 0, 'panzersperre', 0);
  const { r } = playCard(eng, 0, 'dc_so_raeum');
  eq(r.need, 'target');
  eq(eng.state.pending.choices.length, 2);
  choose(eng, 0, ground(eng, 0).uid);
  eq(ground(eng, 0), null);
  ok(ground(eng, 0, 'L', 0), 'eigene Mine bleibt');
}

/* Bug 3: Nebel und Gas ticken auch ohne Einheit ab (kein ewiger Nebel). */
{
  const eng = game();
  lay(eng, 0, 'R', 2, 'nebel', 0); lay(eng, 1, 'L', 0, 'giftgas', 0); lay(eng, 1, 'R', 0, 'krater', 0); lay(eng, 1, 'C', 2, 'leuchtmunition', 0);
  endTurn(eng); // Zugbeginn Spieler 1
  eq(air(eng, 1, 'L', 0).flags.turns, 1);
  eq(air(eng, 1, 'C', 2), null, 'Leuchtmunition 1 Zug');
  endTurn(eng); // Zugbeginn Spieler 0
  eq(air(eng, 0, 'R', 2).flags.turns, 1);
  endTurn(eng);
  eq(air(eng, 1, 'L', 0), null, 'Gas weg');
  eq(ground(eng, 1, 'R', 0).flags.turns, 1, 'Krater 3 Züge');
  endTurn(eng);
  eq(air(eng, 0, 'R', 2), null, 'Nebel weg ohne Einheit dahinter');
  endTurn(eng);
  eq(ground(eng, 1, 'R', 0), null, 'Krater weg');
}

/* Bug 4: Pionier-Räumung entfernt das Boden-Token. */
{
  const eng = game();
  const u = L.put(eng, 0, 't_inf', 'C', 0);
  lay(eng, 0, 'C', 0, 'minenfeld', 1); lay(eng, 0, 'C', 0, 'nebel', 0);
  ok(eng._engineerAction(eng.player(0), u.uid, 'clear_mine'));
  eq(ground(eng, 0), null);
  ok(air(eng, 0), 'Luft bleibt');
}

/* Bug 5: Deckung nur bei grantsCover oder Support mit Tag befestigung. */
{
  const eng = game();
  const p = eng.player(0);
  for (const [type, cover] of [['minenfeld', false], ['stacheldraht', false], ['panzersperre', true], ['krater', true]]) {
    lay(eng, 0, 'C', 0, type);
    eq(eng._hasCover(p, 'C', 0), cover, type);
    eng.clearNml(p, 'C', 0, 'ground');
  }
  lay(eng, 0, 'C', 0, 'nebel');
  eq(eng._hasCover(p, 'C', 0), false, 'Nebel ist keine Deckung');
  eng.byId.t_fort = { id: 't_fort', typ: 'Unterstützung', klasse: '', name: 'Bunker', tags: ['befestigung'], effects: [] };
  p.support[0] = eng.instFromId('t_fort', 0);
  eq(eng._hasCover(p, 'L', 2), true, 'Support befestigung');
}

/* Stacheldraht: +1 AP, Ladungen, kein Gefechtsbereit/Hinterhalt/Stellungswechsel; Panzer walzt. */
{
  const { eng, a, t } = duel('t_inf', 't_inf');
  eq(cost(eng, a, t), 1);
  lay(eng, 1, 'C', 0, 'stacheldraht', 0);
  eq(cost(eng, a, t), 2, '+1 AP hindurch');
  a.def = a.defMax = t.def = t.defMax = 90;
  for (let i = 2; i >= 0; i--) {
    ready(eng, a);
    attack(eng, a, t);
    eq(eng.player(0).ap, 3);
    eq(ground(eng, 1) ? ground(eng, 1).flags.charges : 0, i, 'Ladung');
  }
}
{
  const { eng, a, t } = duel('t_tank', 't_inf');
  lay(eng, 1, 'C', 0, 'stacheldraht', 0); lay(eng, 0, 'C', 0, 'stacheldraht', 1);
  eq(cost(eng, a, t), 1, 'Panzer ohne Aufschlag');
  attack(eng, a, t);
  eq(ground(eng, 1), null); eq(ground(eng, 0), null, 'niedergewalzt');
}
{
  const eng = game();
  const a = L.put(eng, 0, 't_ready', 'C', 0); const t = L.put(eng, 1, 't_inf', 'C', 0);
  a.summonedTurn = eng.state.turn;
  eq(eng._canAct(a, 0), true, 'Gefechtsbereit ohne Draht');
  lay(eng, 0, 'C', 0, 'stacheldraht', 1);
  eq(eng._canAct(a, 0), false, 'Draht vor der eigenen Einheit');
  eng.clearNml(eng.player(0), 'C', 0, 'ground');
  lay(eng, 1, 'C', 0, 'stacheldraht', 0);
  ok(!eng.legalAttackTargets(eng.findInst(a.uid)).some((x) => x.inst.uid === t.uid), 'Draht vor dem Ziel');
}
{
  const plain = duel('t_ambush', 't_inf'); plain.a.flags.kwAmbushReady = true; plain.t.def = plain.t.defMax = 90;
  attack(plain.eng, plain.a, plain.t);
  const wired = duel('t_ambush', 't_inf'); wired.a.flags.kwAmbushReady = true; wired.t.def = wired.t.defMax = 90;
  lay(wired.eng, 0, 'C', 0, 'stacheldraht', 1);
  attack(wired.eng, wired.a, wired.t);
  eq(wired.t.def - plain.t.def, 2, 'Draht negiert Hinterhalt (+2)');
}
{
  const eng = game();
  const inf = L.put(eng, 0, 't_move', 'C', 0); const tank = L.put(eng, 0, 't_movetank', 'C', 1);
  ok(eng.kwMoveSlots(inf.uid).length > 0 && eng.kwMoveSlots(tank.uid).length > 0);
  lay(eng, 0, 'C', 0, 'stacheldraht', 1); lay(eng, 0, 'C', 1, 'stacheldraht', 1);
  eq(eng.kwMoveSlots(inf.uid).length, 0, 'Infanterie festgehalten');
  ok(eng.kwMoveSlots(tank.uid).length > 0, 'Panzer frei');
}

/* Panzersperre: Fahrzeuge +1 AP und −2 ATK, Infanterie ignoriert sie. */
for (const [unit, ap, atk] of [['t_tank', 2, 2], ['t_truck', 2, 2], ['t_inf', 1, 4]]) {
  const { eng, a, t } = duel(unit, 't_inf');
  lay(eng, 1, 'C', 0, 'panzersperre', 0);
  eq(cost(eng, a, t), ap, unit + ' AP');
  attack(eng, a, t);
  eq(9 - t.def, atk, unit + ' Schaden');
  ok(ground(eng, 1), 'Sperre bleibt');
}

/* Schweres Steilfeuer III–V: Krater, sprengt Mine und Draht; II nicht; Panzersperre hält. */
for (const before of [null, 'minenfeld', 'stacheldraht', 'panzersperre']) {
  const { eng, a, t } = duel('t_arty4', 't_inf');
  t.def = t.defMax = 90;
  if (before) lay(eng, 1, 'C', 0, before, 1);
  attack(eng, a, t);
  eq(ground(eng, 1).flags.type, before === 'panzersperre' ? 'panzersperre' : 'krater', 'nach Einschlag auf ' + before);
}
{
  const { eng, a, t } = duel('t_arty2', 't_inf');
  attack(eng, a, t);
  eq(ground(eng, 1), null, 'Stufe II macht keinen Krater');
}
/* Krater: Infanterie +1 DEF gegen Steilfeuer, Fahrzeuge +1 AP, kein Stellungswechsel. */
{
  const { eng, a, t } = duel('t_arty2', 't_inf');
  lay(eng, 1, 'C', 0, 'krater', 0);
  attack(eng, a, t);
  eq(9 - t.def, 3, 'ein Schaden weniger');
  const d = duel('t_tank', 't_inf');
  lay(d.eng, 1, 'C', 0, 'krater', 0);
  eq(cost(d.eng, d.a, d.t), 2);
  const g = game();
  const m = L.put(g, 0, 't_move', 'C', 0); const mt = L.put(g, 0, 't_movetank', 'C', 1);
  lay(g, 0, 'C', 0, 'krater', 1); lay(g, 0, 'C', 1, 'krater', 1);
  eq(g.kwMoveSlots(m.uid).length + g.kwMoveSlots(mt.uid).length, 0, 'Krater sperrt Stellungswechsel');
}

/* Nebel: Verteidiger-Erstschlag, blockiert Aufklärungs-Trigger. */
{
  const { eng, a, t } = duel('t_inf', 't_inf');
  a.def = a.defMax = 4; t.def = t.defMax = 4;
  lay(eng, 1, 'C', 0, 'nebel', 1);
  attack(eng, a, t);
  ok(!eng.findInst(a.uid) || eng.findInst(a.uid).zone !== 'front', 'Angreifer fällt durch Erstschlag');
  eq(eng.findInst(t.uid).inst.def, 4, 'Verteidiger unverletzt');
}
{
  const eng = game();
  const scout = L.put(eng, 0, 't_scout', 'C', 0); const hid = L.put(eng, 1, 't_inf', 'C', 0);
  hid.facedown = true;
  lay(eng, 1, 'C', 0, 'nebel', 1);
  const r = eng.dispatch({ type: 'USE_ABILITY', player: 0, uid: scout.uid });
  eq(r.ok, false, 'Aufklärung im Nebel'); eq(hid.facedown, true);
  eng.clearNml(eng.player(1), 'C', 0, 'air');
  act(eng, { type: 'USE_ABILITY', player: 0, uid: scout.uid });
}
/* Rauchgranate: Nebel nur für diesen Kampf, ohne Rückstand. */
{
  const { eng, a, t } = duel('t_inf', 't_inf');
  a.def = a.defMax = 4; t.def = t.defMax = 4;
  t.attachments = [eng.instFromId('dc_eq_rauch', 1)];
  attack(eng, a, t);
  eq(t.def, 4); eq(air(eng, 1), null); ok(!(t.tokens || []).length);
}
/* Kriegsnebel legt ein Luft-Token (einzige Wahrheitsquelle). */
{
  const eng = game();
  const u = L.put(eng, 0, 't_inf', 'C', 0);
  const sup = eng.instFromId('dc_su_nebel', 0); sup.summonedTurn = -9; eng.player(0).support[0] = sup;
  act(eng, { type: 'USE_ABILITY', player: 0, uid: sup.uid });
  choose(eng, 0, u.uid);
  eq(air(eng, 0).flags.type, 'nebel'); eq(air(eng, 0).flags.turns, 2);
  ok(!(u.tokens || []).length && !u.flags.fogTurns, 'kein Doppelspeicher');
}

/* Giftgas: 1 nicht verhinderbarer Schaden und −1 ATK; Panzer, Maskenplatte und verdeckte Einheiten immun. */
{
  const eng = game();
  const inf = L.put(eng, 1, 't_inf', 'C', 0); const tank = L.put(eng, 1, 't_tank', 'L', 0);
  const masked = L.put(eng, 1, 't_inf', 'R', 0); masked.attachments = [eng.instFromId('dc_b_maskenplatte_300', 1)];
  const hidden = L.put(eng, 1, 't_inf', 'R', 1); hidden.facedown = true;
  const shielded = L.put(eng, 1, 't_inf', 'L', 1); shielded.flags.angelUntil = eng.state.turn + 1;
  [['C', 0], ['L', 0], ['R', 0], ['R', 1], ['L', 1]].forEach(([s, r]) => lay(eng, 1, s, r, 'giftgas', 0));
  endTurn(eng);
  eq(inf.def, 8); eq(eng.currentAtkDef(inf).atk, 3, '−1 ATK bis Zugende');
  eq(tank.def, 9); eq(masked.def, 9); eq(hidden.def, 9); eq(shielded.def, 8, 'nicht verhinderbar');
  endTurn(eng);
  eq(eng.currentAtkDef(inf).atk, 4, 'Malus nur bis Zugende');
}

/* Leuchtmunition: überschreibt Nebel, deckt auf, kein Absetzen/Hinterhalt, eigenes Steilfeuer +1. */
{
  const eng = game();
  const hid = L.put(eng, 1, 't_ambush', 'C', 0); hid.facedown = true; hid.flags.kwHidden = true;
  lay(eng, 1, 'C', 0, 'nebel', 1);
  const { r } = playCard(eng, 0, 'dc_so_leuchtmunition');
  eq(r.need, 'target'); choose(eng, 0, hid.uid);
  eq(air(eng, 1).flags.type, 'leuchtmunition'); eq(hid.facedown, false); ok(!hid.flags.kwAmbushReady, 'kein Hinterhalt');
  ok(!eng._deployNml(eng.findInst(hid.uid), 'dc_tok_nebel', 1), 'Nebel verdrängt Leuchtmunition nicht');
  const a = L.put(eng, 0, 't_arty2', 'C', 0); hid.def = hid.defMax = 20;
  attack(eng, a, hid);
  eq(20 - hid.def, 5, 'Steilfeuer +1');
}
for (const lit of [false, true]) {
  const { eng, a, t } = duel('t_absetzen', 't_inf');
  t.def = t.defMax = 90; a.def = a.defMax = 90;
  if (lit) lay(eng, 0, 'C', 0, 'leuchtmunition', 1);
  attack(eng, a, t);
  eq(a.facedown, !lit, 'Absetzen ' + (lit ? 'verhindert' : 'greift'));
}

/* Karten: Drahtverhau, Höckersperre, Gasangriff; Zielseiten und belegte Felder. */
for (const [id, type, side] of [['dc_so_stacheldraht', 'stacheldraht', 1], ['dc_so_panzersperre', 'panzersperre', 1], ['dc_so_giftgas', 'giftgas', 1]]) {
  const eng = game();
  L.put(eng, 0, 't_inf', 'C', 0); const foe = L.put(eng, 1, 't_inf', 'C', 0);
  const { r, card } = playCard(eng, 0, id);
  eq(r.need, 'target', id);
  if (id === 'dc_so_giftgas') ok(eng.state.pending.choices.every((c) => c.owner === 1), 'Gas nur beim Gegner');
  choose(eng, 0, foe.uid);
  eq((ground(eng, side) || air(eng, side)).flags.type, type);
  ok(eng.player(0).grave.some((c) => c.uid === card.uid), 'Karte auf dem Ablagestapel');
}
{
  const eng = game();
  L.put(eng, 1, 't_inf', 'C', 0);
  lay(eng, 1, 'C', 0, 'krater', 0);
  const { r, card } = playCard(eng, 0, 'dc_so_panzersperre');
  eq(r.ok, false); eq(eng.player(0).ap, 5, 'AP zurück'); ok(eng.player(0).hand.some((c) => c.uid === card.uid));
}

/* Minenfeld und Scheinmine sehen für den Gegner gleich aus; die Karte bleibt bis zum Auslösen verborgen. */
{
  const views = ['dc_so_minenfeld', 'dc_so_scheinmine'].map((id) => {
    const eng = game();
    const u = L.put(eng, 0, 't_inf', 'C', 0); const foe = L.put(eng, 1, 't_inf', 'C', 0);
    const { card } = playCard(eng, 0, id);
    choose(eng, 0, u.uid);
    const v = eng.getStateFor(1).players[0];
    ok(!JSON.stringify(v).includes(card.cardId) && !JSON.stringify(v).includes('dc_tok_minenfeld'), id + ' verborgen');
    ok(!eng.player(0).grave.length, 'Karte noch nicht offen');
    endTurn(eng);
    const hp = foe.def = foe.defMax = 20; u.def = u.defMax = 20; eng.player(1).hand = [];
    attack(eng, foe, u);
    if (id === 'dc_so_scheinmine') {
      eq(ground(eng, 0), null, 'Attrappe weg'); ok(eng.player(0).grave.some((c) => c.uid === card.uid));
    } else {
      eq(ground(eng, 0).facedown, false);
    }
    const c = v.nml.C[0].ground;
    return { keys: Object.keys(c).sort().join(), id: c.cardId, taken: hp - foe.def };
  });
  eq(views[0].keys, views[1].keys); eq(views[0].id, views[1].id);
  ok(views[0].taken - views[1].taken === 3, 'nur die echte Mine zündet');
}

/* Armageddon räumt beide Schichten. */
{
  const eng = game();
  lay(eng, 0, 'L', 0, 'krater'); lay(eng, 1, 'R', 2, 'giftgas');
  const { r } = playCard(eng, 0, 'dc_so_armageddon');
  ok(r.ok, 'Armageddon ' + r.error); eq(ground(eng, 0, 'L', 0), null); eq(air(eng, 1, 'R', 2), null);
}

/* KI: Feldwahl und Stellungswechsel aus dem Gas. */
{
  const eng = game();
  L.put(eng, 1, 't_inf', 'L', 0); L.put(eng, 1, 't_tank', 'C', 0); const h = L.put(eng, 1, 't_inf', 'R', 0); h.facedown = true;
  L.put(eng, 0, 't_inf', 'C', 0);
  const sc = (s, type) => Bot.scoreNmlCell(eng, 0, s, 0, type);
  ok(sc('L', 'stacheldraht') > sc('C', 'stacheldraht'), 'Draht vor Infanterie');
  ok(sc('L', 'giftgas') > 0 && sc('C', 'giftgas') < 0, 'Gas vor Infanterie');
  ok(sc('C', 'panzersperre') > sc('L', 'panzersperre'), 'Sperre vor Panzer');
  ok(sc('R', 'leuchtmunition') > 0 && sc('L', 'leuchtmunition') < 0, 'Leuchtkugeln gegen Verdeckte');
  const g = game();
  const m = L.put(g, 0, 't_move', 'C', 0); lay(g, 0, 'C', 0, 'giftgas', 1);
  ok(Bot.scoreKwMove(g, 0, { uid: m.uid, slot: { section: 'L', row: 0 } }) > 4, 'raus aus dem Gas');
  lay(g, 0, 'L', 0, 'giftgas', 1); g.clearNml(g.player(0), 'C', 0, 'air');
  ok(Bot.scoreKwMove(g, 0, { uid: m.uid, slot: { section: 'L', row: 0 } }) < 0, 'nicht hinein');
}

/* t390: Nur direkter Bodenangriff ohne Steilfeuer zündet Minen. */
{
  DEFS.push(UNIT('t_air', 'Luft', ['luft', 'flugzeug']), UNIT('t_mortar', 'Infanterie', ['infanterie', 'steilfeuer-i']));
  const zuendet = (id) => {
    const { eng, a, t } = duel(id, 't_inf');
    lay(eng, 1, 'C', 0, 'minenfeld', 1, { facedown: true });
    attack(eng, a, t);
    return ground(eng, 1).flags.charges === 1;
  };
  eq(zuendet('t_inf'), true, 'Direktangriff zündet');
  eq(zuendet('t_tank'), true, 'Panzer zündet');
  ['t_air', 't_mortar', 't_arty2'].forEach((id) => eq(zuendet(id), false, id + ' zündet keine Mine'));
}

/* t390: Draht nutzt sich nur durch Fußinfanterie ohne Steilfeuer ab. */
{
  const nachAngriff = (id) => {
    const { eng, a, t } = duel(id, 't_inf');
    lay(eng, 0, 'C', 0, 'stacheldraht', 1); lay(eng, 1, 'C', 0, 'stacheldraht', 0);
    attack(eng, a, t);
    return [ground(eng, 0), ground(eng, 1)].map((x) => (x ? x.flags.charges : 0));
  };
  assert.deepEqual(nachAngriff('t_inf'), [2, 2]); checks += 1;
  ['t_air', 't_mortar', 't_arty2', 't_truck'].forEach((id) => { assert.deepEqual(nachAngriff(id), [3, 3], id + ' nutzt Draht nicht ab'); checks += 1; });
  assert.deepEqual(nachAngriff('t_tank'), [0, 0], 'Panzer walzt'); checks += 1;
}

/* t390: Leuchtmunition und Giftgas verdrängen einander nicht; Nebel wird wie dokumentiert ersetzt. */
{
  const eng = game();
  const u = L.put(eng, 1, 't_inf', 'C', 0);
  const deploy = (type) => eng._deployNml(eng.findInst(u.uid), 'dc_tok_' + type, 0);
  const typ = () => eng._nmlType(air(eng, 1));
  ok(deploy('giftgas'), 'Gas liegt');
  eq(deploy('leuchtmunition'), null, 'Leuchtmunition nicht in Gas'); eq(typ(), 'giftgas');
  ok(deploy('nebel'), 'Nebel ersetzt Gas'); ok(deploy('giftgas'), 'Gas ersetzt Nebel'); ok(deploy('nebel'));
  ok(deploy('leuchtmunition'), 'Leuchtmunition hebt Nebel auf');
  eq(deploy('giftgas'), null, 'Gas nicht in Leuchtmunition'); eq(deploy('nebel'), null); eq(typ(), 'leuchtmunition');
  ok(deploy('leuchtmunition'), 'auffrischen');
  const lk = playCard(eng, 0, 'dc_so_giftgas');
  eq(lk.r.code, 'NO_NML_SLOT', 'Gasangriff bietet das ausgeleuchtete Feld nicht an');
}

/* t390: Warnhinweis bei Karten, die beide Seiten wählen dürfen. */
{
  const eng = game();
  L.put(eng, 0, 't_inf', 'C', 0); L.put(eng, 1, 't_inf', 'C', 0);
  let p = playCard(eng, 0, 'dc_so_stacheldraht');
  ok(p.r.ok && /eigene und gegnerische Seite/.test(eng.state.pending.hint) && /Draht/.test(eng.state.pending.hint), 'Hinweis Drahtverhau');
  act(eng, { type: 'CANCEL_PENDING', player: 0 });
  p = playCard(eng, 0, 'dc_nml_nebelteppich');
  ok(p.r.ok && /eigene Angriffe|eigenen Angriffe/.test(eng.state.pending.hint), 'Hinweis Nebelteppich');
  act(eng, { type: 'CANCEL_PENDING', player: 0 });
  p = playCard(eng, 0, 'dc_so_giftgas');
  ok(p.r.ok && !eng.state.pending.hint, 'nur Gegnerseite: kein Hinweis');
}

/* t390: Daten, Anzeige und Sichtbarkeit in den Starterdecks. */
{
  const tags = w.DC_CATALOG.cards.find((c) => c.id === 'dc_tok_minenfeld').tags;
  ok(tags.indexOf('befestigung') < 0, 'Minenfeld ohne befestigung');
  const app = fs.readFileSync(path.join(L.WEB, 'js/ui/app.js'), 'utf8');
  ok(/engine\.nmlAir\(locu\.player, locu\.section, locu\.row\)/.test(app) && /class="token-air/.test(app), 'Eckzeichen zeigt Luft-Schicht');
  ok(/class="nml-warn"/.test(app), 'Zielauswahl zeigt den Hinweis');
  const by = {}; w.DC_CATALOG.cards.forEach((c) => { by[c.id] = c; });
  const gesehen = new Set();
  Object.entries(w.DC_NATION_DECKS).forEach(([n, d]) => {
    // t391: eigene Nationskarten mit Niemandsland-Fähigkeit (Mörser mit Nebelgranate, Pioniere der Grenzmark) zählen mit.
    const nml = d.cards.filter((id) => /^dc_(nml_|so_(stacheldraht|panzersperre|giftgas|leuchtmunition|minenfeld|scheinmine))/.test(id)
      || (by[id].effects || []).some((e) => e.code === 'NML_ABILITY'));
    ok(nml.length >= 5, n + ' hat ' + nml.length + ' Niemandsland-Karten');
    nml.forEach((id) => gesehen.add(id));
  });
  ['dc_nml_pionierzug', 'dc_nml_pionierpark', 'dc_nml_fallschirmjaeger', 'dc_nml_versorgungsabwurf', 'dc_nml_leuchtschirm', 'dc_so_stacheldraht',
    'dc_so_panzersperre', 'dc_so_giftgas', 'dc_nml_gaswerfer', 'dc_nml_nebelteppich', 'dc_so_leuchtmunition', 'dc_so_scheinmine', 'dc_so_minenfeld']
    .forEach((id) => ok(gesehen.has(id), id + ' kommt in einem Starterdeck vor'));
}

console.log('test_nml_t387: ' + checks + ' Prüfungen OK');
