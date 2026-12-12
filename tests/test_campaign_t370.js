#!/usr/bin/env node
/**
 * t370 – Kampagne Etappe K1 (Version 0.694): Freischaltplan (16 Nationen, je 100 Karten bis GFM),
 * Fähnrich-Start, Feldzug als Roguelite-Lauf mit Belohnungen nur aus dem Bestand, Beförderung bei Sieg,
 * Reset bei Niederlage, Booster, freie Feldzüge, Auto-Deck und Anpassen, Speichern, Altstand verwerfen,
 * Einbindung (Menü, Akte-Rang, Service Worker).
 * t372 (0.696): Weltkarte (16 Gebiete, Nachbarschaften, Küsten), Gebietsstatus, Zielwahl, Sieg = erobert,
 * Niederlage = verloren (lostRegions), Migration von 0.694-Ständen.
 * Aufruf von der Repo-Wurzel: node tests/test_campaign_t370.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('../scripts/nation_pools/load_game.js');
const w = L.loadGame({ quiet: true });
const G = { window: w, console: { log() {}, warn() {} }, Math, JSON, Object, Array, String, Number, Error, Date };
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/roguelite.js'), 'utf8'), G);
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/worldmap.js'), 'utf8'), G);
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/campaign.js'), 'utf8'), G);
const R = w.DCRoguelite, K = w.DCCampaign, C = w.DC_CATALOG;
const byId = {}; C.cards.forEach((c) => { byId[c.id] = c; });
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };
const RAR = { bronze: 0, silver: 1, gold: 2 };

/* 1. Ränge */
ok(K.RANKS.length === 16 && K.RANKS[0].id === 'Fhr' && K.RANKS[15].id === 'Gfm', '16 Ränge Fhr … Gfm');

/* 2. Freischaltplan aller 16 Nationen */
const nations = R.nations();
ok(nations.length === 16, '16 Nationen');
for (const n of nations) {
  const p = K.plan(C, n);
  const all = [].concat(...p);
  const own = C.cards.filter((c) => c.nation === n && ['Einheit', 'Unterstützung', 'Soforteinsatz', 'Ausrüstung'].includes(c.typ));
  ok(p.length === 16, n + ': 16 Stufen');
  ok(p[0].length === 10, n + ': 10 Startkarten');
  ok(new Set(all).size === all.length && all.length === own.length && own.length === 100, n + ': alle 100 Karten genau einmal, ist ' + all.length);
  ok(all.every((id) => byId[id] && byId[id].nation === n), n + ': nur eigene Karten');
  const start = p[0].map((id) => byId[id]);
  ok(start.every((c) => R.rarityOf(c) === 'bronze'), n + ': Start nur Bronze');
  ok(start.filter((c) => c.typ === 'Einheit' && c.klasse === 'Infanterie').length >= 4, n + ': Start mit Infanterie');
  ok(start.filter((c) => c.typ === 'Einheit' && /Aufkl/.test(c.klasse)).length === 1, n + ': Start mit genau 1 Aufklärer');
  ok(!start.some((c) => c.typ === 'Einheit' && /Panzer|Artillerie|Elite/.test(c.klasse)), n + ': kein Panzer/Mörser/Elite am Start');
  for (let r = 1; r < 16; r++) ok(p[r].length >= 5 && p[r].length <= 8, n + ': Rang ' + r + ' bringt ' + p[r].length + ' Karten');
  const avg = (l) => l.reduce((s, id) => s + RAR[R.rarityOf(byId[id])], 0) / l.length;
  ok(avg(p[15]) > avg(p[1]) && avg(p[14]) >= avg(p[3]), n + ': Seltenheit steigt');
  ok(p.slice(0, 4).flat().some((id) => byId[id].klasse === 'Artillerie') && p.slice(0, 5).flat().some((id) => byId[id].klasse === 'Panzer'), n + ': Mörser/Panzer früh');
  ok(K.unlockedUpTo(C, n, 15).length === 100, n + ': als GFM alle 100');
}
ok(JSON.stringify(K.PLANS.Rothain) === JSON.stringify(K.planFor(C, 'Rothain')) && JSON.stringify(K.PLANS.Steinmark) === JSON.stringify(K.planFor(C, 'Steinmark')), 'Rothain/Steinmark: festgeschriebener Plan = Vorlage (Daten unverändert)');
ok(K.PLANS.Rothain[2].includes('dc_np_rothain_erbmoerser') && K.PLANS.Steinmark[2].includes('dc_np_steinmark_normmoerser'), 'Mörser mit Leutnant');

/* 3. Auto-Deck */
const st0 = K.begin(C, K.emptyProfile(), 'Rothain');
ok(st0.rank === 0 && st0.unlocked.length === 10 && st0.doctrine === w.DC_NATION_DECKS.Rothain.doktrinen[0], 'Start als Fähnrich mit 10 Karten und 1 Doktrin');
const d0 = K.deckFor(C, st0);
ok(d0.length === 20 && d0.every((id) => st0.unlocked.includes(id)), 'Auto-Deck 20 Karten aus dem Bestand');
ok(K.checkDeck(C, st0, d0).ok, 'Auto-Deck gültig: ' + K.checkDeck(C, st0, d0).notices.join('|'));
ok(d0.filter((id) => byId[id].typ === 'Einheit').length >= 10, 'Auto-Deck mit Einheiten-Schwerpunkt');
ok(w.DC_checkDeckForMatch(d0, [st0.doctrine], C, 'roguelite').ok, 'Auto-Deck erfüllt die Roguelite-Deckregel');
ok(K.deckSize(15) === 30 && K.deckSize(0) === 20, 'Deckgröße wächst mit dem Rang');

/* 4. Feldzug: Sieg, Beförderung, Booster */
const prof = K.emptyProfile();
K.begin(C, prof, 'Steinmark');
const run = K.startCampaign(C, prof, 4711);
ok(run.campaign && run.campaign.rankId === 'Fhr' && Array.isArray(run.pool) && run.pool.length === 10, 'Feldzug = Lauf mit Bestand als Pool');
ok(run.nodes.filter((n) => n.enemy).every((n) => n.tier <= 2), 'Fähnrich: Gegner höchstens Stufe 2');
ok(R.encounterFor(run).rank === 'Fhr', 'Encounter trägt den Kampagnen-Rang');
K.recordResult(C, prof, true);
ok(run.pending && run.pending.options.every((id) => run.pool.includes(id)), 'Belohnung nur aus dem Bestand');
R.chooseReward(C, run, run.pending.options[0]);
run.current = 6;
K.recordResult(C, prof, true);
let st = K.state(prof);
ok(st.rank === 1 && st.unlocked.length === 16 && run.promoted && run.promoted.rankId === 'OFhr', 'Boss-Sieg: Beförderung zum Oberfähnrich, 6 neue Karten');
ok(st.booster && st.booster.length === 3 && st.booster.every((id) => K.plan(C, 'Steinmark')[2].includes(id)), 'Booster 1 aus 3 aus dem nächsten Rang');
ok(K.chooseBooster(prof, st.booster[1]) && st.unlocked.length === 17 && !st.booster, 'Booster gewählt');
ok(K.closeRun(prof) && !st.run, 'Feldzug abgeschlossen');
ok(K.bestRank(prof).id === 'OFhr', 'Akte-Rang = höchster Kampagnen-Rang');

/* 5. Niederlage = Feldzug von vorn */
const r2 = K.startCampaign(C, prof, 99);
K.recordResult(C, prof, false);
ok(r2.status === 'lost' && st.rank === 1 && st.unlocked.length === 17 && st.stats.losses === 1, 'Niederlage: Lauf verloren, Rang/Bestand bleiben');
ok(K.closeRun(prof) && !st.run, 'Feldzug neu');
const r3 = K.startCampaign(C, prof, 100);
ok(r3.current === 0 && r3.status === 'active', 'Neuer Feldzug beginnt bei Knoten 1');
K.abandon(prof);
ok(r3.status === 'lost' && st.stats.losses === 2, 'Aufgeben = Niederlage');
K.closeRun(prof);

/* 6. Bis GFM und freie Feldzüge */
for (let i = 0; i < 20; i++) {
  const rr = K.startCampaign(C, prof, 1000 + i);
  rr.current = 6;
  K.recordResult(C, prof, true);
  K.chooseBooster(prof, null);
  K.closeRun(prof);
}
ok(st.rank === 15 && K.isFree(st) && st.unlocked.length === 100, 'GFM: alle 100 Karten frei');
ok(st.stats.free === 6, 'danach freie Feldzüge ohne Freischaltung: ' + st.stats.free);
const rf = K.startCampaign(C, prof, 5);
ok(rf.campaign.free && rf.nodes.filter((n) => n.enemy).some((n) => n.tier === 5), 'Freier Feldzug mit voller Gegnerstärke');
K.abandon(prof); K.closeRun(prof);

/* 7. Deck anpassen */
const pr2 = K.emptyProfile(); K.begin(C, pr2, 'Rothain');
const s2 = K.state(pr2);
const custom = K.deckFor(C, s2).slice(0, 16);
ok(K.setDeck(C, pr2, custom).ok && K.deckFor(C, s2).length === 16, 'Angepasstes Deck (16) wird benutzt');
ok(!K.setDeck(C, pr2, custom.slice(0, 10)).ok, 'Zu kleines Deck abgelehnt');
ok(!K.setDeck(C, pr2, custom.concat(['dc_b_thronbruch_613'])).ok, 'Nicht freigeschaltete Karte abgelehnt');
ok(K.startCampaign(C, pr2, 3).deck.length === 16, 'Feldzug startet mit angepasstem Deck');

/* 8. Speichern, Laden, Altstand */
const mem = { d: {}, getItem(k) { return k in this.d ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
K.save(mem, 'u1', prof);
const back = K.load(mem, 'u1');
ok(back.active === 'Steinmark' && back.nations.Steinmark.rank === 15 && back.nations.Steinmark.unlocked.length === 100, 'Laden stellt den Stand her');
ok(K.userRankId(mem, 'u1') === 'Gfm' && K.userRankId(mem, 'nix') === 'Fhr', 'Rang je Benutzer, sonst Fähnrich');
mem.setItem('dc_campaign', '{kaputt');
ok(K.load(mem, 'u1').active === null, 'Kaputter Stand → leer');
mem.setItem('dc_roguelite', JSON.stringify({ v: 1, users: { u1: { run: null, meta: {} } } }));
ok(K.migrateLegacy(mem) === true && mem.getItem('dc_roguelite') === null && K.migrateLegacy(mem) === false, 'Alter Roguelite-Stand wird verworfen');

/* 9. Einbindung */
const html = fs.readFileSync(path.join(L.WEB, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(L.WEB, 'js/ui/app.js'), 'utf8');
const sw = fs.readFileSync(path.join(L.WEB, 'sw.js'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f);
ok(at('js/data/campaign.js') > at('js/data/roguelite.js') && at('js/ui/campaign-ui.js') > at('js/data/campaign.js'), 'Skriptreihenfolge');
ok(/id="go-kampagne">Kampagne</.test(html) && !/go-roguelite/.test(html), 'Menü: Kampagne statt Roguelite');
ok(/rank: campaignRank\(uid\) \|\| 'Fhr'/.test(html), 'Offiziersakte speichert den Kampagnen-Rang statt einer freien Wahl');
ok(/rl && rl\.rank/.test(app) && /DCCampaignUI\.matchEnded/.test(app), 'app.js: Porträt im Kampagnen-Rang, Ergebnis an die Kampagne');
ok(sw.includes("'./js/data/campaign.js'") && sw.includes("'./js/ui/campaign-ui.js'") && !sw.includes('roguelite-ui'), 'Service Worker');

/* 10. t372 (0.696): Weltkarte und Gebiete */
{
  const MP = w.DCWorldMap;
  const ns = MP.nations();
  ok(ns.length === 16 && ns.slice().sort().join() === R.nations().slice().sort().join(), 'Weltkarte: 16 Gebiete = 16 Nationen');
  ns.forEach((n) => {
    ok(/^M[\d.,L]+Z$/.test(MP.REGIONS[n].path), n + ': Fläche');
    ok(MP.neighbors(n).length >= 2 && MP.neighbors(n).every((m) => MP.neighbors(m).includes(n)), n + ': Nachbarn symmetrisch');
  });
  ok(Object.keys(MP.distances('Rothain')).length === 16, 'Karte zusammenhängend');
  ok(MP.neighbors('Rothain').includes('Steinmark'), 'Rothain grenzt an Steinmark');
  ok(['Averon', 'Namar', 'Merovan', 'Sahr'].every((n) => MP.REGIONS[n].coast) && !MP.REGIONS.Lyr.coast && !MP.REGIONS.Dargan.coast, 'Küsten (Averon, Namar, Merovan, Sahr) und Binnenland (Lyr, Dargan) wie in der Lore');
  ok(MP.neighbors('Dargan').includes('Sahr') && MP.neighbors('Lyr').length >= 4, 'Flussaue Dargan an Sahr, Gebirge Lyr zwischen vielen Nationen');

  const pr = K.emptyProfile();
  K.begin(C, pr, 'Rothain');
  const st = K.state(pr);
  let ts = K.territoryStatus(st);
  ok(ts.Rothain === 'home', 'Heimatgebiet');
  ok(MP.neighbors('Rothain').every((n) => ts[n] === 'attackable'), 'Nachbarn angreifbar');
  ok(ns.filter((n) => ts[n] === 'locked').length === 15 - MP.neighbors('Rothain').length, 'Rest nicht erreichbar');
  ok(!K.setTarget(pr, 'Namar') && !K.canAttack(st, 'Rothain'), 'Nicht angrenzendes Gebiet / Heimat nicht wählbar');
  ok(K.setTarget(pr, 'Lyr') && K.targetOf(st) === 'Lyr', 'Ziel Lyr gewählt');
  const r1 = K.startCampaign(C, pr, 11);
  ok(r1.target === 'Lyr' && r1.nodes.filter((n) => n.enemy).every((n) => n.enemy.nation === 'Lyr'), 'Feldzug gegen Lyr: alle Gegner aus Lyr');
  K.recordResult(C, pr, false);
  ts = K.territoryStatus(st);
  ok(ts.Lyr === 'lost' && st.territories.Lyr.losses === 1 && st.lostRegions.join() === 'Lyr', 'Niederlage: Lyr als verloren markiert (lostRegions)');
  ok(st.history.length === 1 && st.history[0].target === 'Lyr' && st.history[0].won === false, 'Historie: abgewiesener Vorstoß');
  ok(K.canAttack(st, 'Lyr') && st.rank === 0, 'Verlorenes Gebiet bleibt angreifbar, Rang bleibt');
  K.closeRun(pr);
  const r2 = K.startCampaign(C, pr, 12, 'Lyr');
  r2.current = 6;
  K.recordResult(C, pr, true);
  ts = K.territoryStatus(st);
  ok(ts.Lyr === 'conquered' && st.territories.Lyr.wins === 1 && st.territories.Lyr.losses === 1 && st.territories.Lyr.rank === 'OFhr', 'Sieg: Lyr erobert (Rang-Abzeichen OFhr)');
  ok(st.lostRegions.length === 0, 'lostRegions geleert');
  ok(MP.neighbors('Lyr').filter((n) => n !== 'Rothain').every((n) => ts[n] === 'conquered' || ts[n] === 'attackable' || ts[n] === 'lost'), 'Front rückt vor: Nachbarn von Lyr angreifbar');
  ok(K.territoryInfo(C, st, 'Sahr').canAttack && /Beförderung zum Leutnant/.test(K.territoryInfo(C, st, 'Sahr').reward), 'Info-Panel: Belohnung');
  const svgS = MP.svg(ts, { home: 'Rothain', target: 'Sahr', selected: 'Sahr' });
  ok((svgS.match(/class="wm-region wm-/g) || []).length === 16 && /wm-compass/.test(svgS) && /wm-scale/.test(svgS), 'SVG: 16 Gebiete, Kompass, Maßstab');
  ok(/data-nation="Lyr" data-status="conquered"[^>]*fill="url\(#wm-hatch\)"/.test(svgS) && /wm-target/.test(svgS), 'SVG: erobert schraffiert, Ziel markiert');
  K.closeRun(pr);
  // Gesamtlauf: 15 Siege = alle Gebiete
  for (let i = 0; i < 14; i++) { const rr = K.startCampaign(C, pr, 100 + i); rr.current = 6; K.recordResult(C, pr, true); K.chooseBooster(pr, null); K.closeRun(pr); }
  ts = K.territoryStatus(st);
  ok(st.rank === 15 && ns.filter((n) => ts[n] === 'conquered').length === 15, 'GFM: alle 15 Gebiete erobert');
  ok(K.attackable(st).length === 15, 'Freie Feldzüge: jedes Gebiet wählbar');
  // Rückwärtskompatibel: Stand aus 0.694 ohne Gebiete
  const mem2 = { d: {}, getItem(k) { return k in this.d ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
  const old = K.emptyProfile(); K.begin(C, old, 'Steinmark');
  const os = K.state(old); delete os.territories; delete os.lostRegions; delete os.history; delete os.target; os.rank = 3;
  mem2.setItem('dc_campaign', JSON.stringify({ v: 1, users: { u: old } }));
  const back2 = K.load(mem2, 'u').nations.Steinmark;
  ok(Object.values(back2.territories).filter((t) => t.status === 'conquered').length === 3 && Array.isArray(back2.lostRegions) && back2.target === null, 'Stand 0.694: 3 Gebiete nachgetragen');
}
const html2 = fs.readFileSync(path.join(L.WEB, 'index.html'), 'utf8');
ok(html2.indexOf('js/data/worldmap.js') > 0 && html2.indexOf('js/data/worldmap.js') < html2.indexOf('js/data/campaign.js'), 'worldmap.js vor campaign.js');
ok(fs.readFileSync(path.join(L.WEB, 'sw.js'), 'utf8').includes("'./js/data/worldmap.js'"), 'Weltkarte im Offline-Cache');
console.log('test_campaign_t370: ' + checks + ' Prüfungen OK');
