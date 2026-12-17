#!/usr/bin/env node
/**
 * t370 – Kampagne Etappe K1 (Version 0.694): Freischaltplan (16 Nationen, je 100 Karten bis GFM),
 * Fähnrich-Start, Feldzug als Roguelite-Lauf mit Belohnungen nur aus dem Bestand, Beförderung bei Sieg,
 * Reset bei Niederlage, Booster, freie Feldzüge, Auto-Deck und Anpassen, Speichern, Altstand verwerfen,
 * Einbindung (Menü, Akte-Rang, Service Worker).
 * t372 (0.696): Weltkarte (16 Gebiete, Nachbarschaften, Küsten), Gebietsstatus, Zielwahl, Sieg = erobert,
 * Niederlage = verloren (lostRegions), Migration von 0.694-Ständen.
 * t378 (0.704): Provinzen aller 16 Nationen (Lore, Geometrie lückenlos, Hauptstadt), Gefechte 1:1 auf Provinzen,
 * sequenzielle Eroberung bis zur Hauptstadt = Landeroberung, Niederlage/Vorstoß, Feldzugkarte, Abwärtskompatibilität.
 * Aufruf von der Repo-Wurzel: node tests/test_campaign_t370.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('../scripts/nation_pools/load_game.js');
const w = L.loadGame({ quiet: true });
const G = { window: w, console: { log() {}, warn() {} }, Math, JSON, Object, Array, String, Number, Error, Date };
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/roguelite.js'), 'utf8'), G);
vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/provinces.js'), 'utf8'), G);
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

/* 11. t378 (0.704): Provinzen, Hauptstadt, Feldzugkarte */
{
  const PV = w.DCProvinces, MP = w.DCWorldMap;
  const ns = MP.nations();
  const CAPS = { Steinmark: 'Steinburg', Eldran: 'Aurelien', Rothain: 'Rothenburg', Averon: 'Novaris', Orthea: 'Asteron', Vesper: 'Velis', Karsk: 'Varkesh',
    Caldris: 'Seren', Theryn: 'Novagrad', Vael: 'Vaalen', Sahr: 'Sarun', Namar: 'Maris', Merovan: 'Merovia', Dargan: 'Kalden', Lyr: null, Ossaria: 'Ossar' };
  const lore = fs.readFileSync(path.join(L.WEB, '..', 'docs/nationen/LORE_NATIONEN.md'), 'utf8');
  const pts = (d) => MP.parsePts(d);
  const area = (P) => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
  ok(PV && Object.keys(PV.NATIONS).length === 16 && ns.every((n) => PV.NATIONS[n]), 'Provinzen: 16 Nationen');
  const allIds = new Set();
  ns.forEach((n) => {
    const N = PV.NATIONS[n], pv = N.provinces;
    ok(pv.length === 5 && PV.PER_NATION === 5, n + ': 5 Provinzen (= 5 Gefechte eines Feldzugs)');
    ok(pv.filter((p) => p.capital).length === 1, n + ': genau 1 Hauptstadt-Provinz');
    ok(N.capital === CAPS[n] && (CAPS[n] === null || pv.find((p) => p.capital).city === CAPS[n]), n + ': Hauptstadt laut Lore (' + N.capital + ')');
    ok(pv.every((p) => p.name && p.city && p.desc && PV.TERRAIN[p.terrain] && /^M[\d.,L-]+Z$/.test(p.path)), n + ': Namen, Stadt, Gelände, Fläche');
    ok(pv.every((p) => lore.includes(p.city) || ['Hüttental'].includes(p.city)), n + ': Städte aus der Lore');
    pv.forEach((p) => allIds.add(p.id));
    ok(new Set(pv.map((p) => p.name)).size === 5, n + ': Provinznamen eindeutig');
    const O = pts(N.outline), A = area(O);
    const sum = pv.reduce((s, p) => s + area(pts(p.path)), 0);
    ok(Math.abs(sum - A) / A < 0.005, n + ': Provinzen füllen die Landesform lückenlos (Abweichung ' + (100 * Math.abs(sum - A) / A).toFixed(2) + ' %)');
    ok(pv.every((p) => area(pts(p.path)) / A > 0.08), n + ': keine Splitter-Provinz');
    ok(pv.every((p) => MP.pointIn(pts(p.path), p.center)), n + ': Stadtpunkt liegt in der Provinz');
    // Stichprobe: jeder Innenpunkt liegt in genau einer Provinz (keine Überlappung, keine Lücke)
    const b = MP.bbox(N.outline); let bad = 0, tot = 0;
    for (let x = b[0] + 1.3; x < b[2]; x += 6) for (let y = b[1] + 1.7; y < b[3]; y += 6) {
      if (!MP.pointIn(O, [x, y])) continue;
      tot++;
      if (pv.filter((p) => MP.pointIn(pts(p.path), [x, y])).length !== 1) bad++;
    }
    ok(tot > 50 && bad / tot < 0.01, n + ': Stichprobe ' + tot + ' Punkte, ' + bad + ' ohne eindeutige Provinz');
    ok(N.decor.length >= 15 && N.decor.every((d) => PV.TERRAIN[d[0]]), n + ': Geländesignaturen (' + N.decor.length + ')');
    // Grenzen zu allen Nachbarn vorhanden (Frontlinie)
    ok(MP.neighbors(n).every((m) => MP.border(n, m).length > 10), n + ': gemeinsame Grenzlinie zu jedem Nachbarn');
    // Eroberungsreihenfolge aus Sicht jedes Nachbarn: 5 Provinzen, Hauptstadt zuletzt, erste an der Front
    MP.neighbors(n).forEach((m) => {
      const pr = K.emptyProfile(); K.begin(C, pr, m);
      const o = K.provinceOrder(K.state(pr), n);
      const cap = pv.find((p) => p.capital).id;
      ok(o.length === 5 && new Set(o).size === 5 && o[4] === cap, n + ' aus ' + m + ': Reihenfolge, Hauptstadt zuletzt');
      const bp = pts(MP.border(m, n));
      const dist = (id) => Math.min(...bp.map((q) => Math.hypot(q[0] - pv.find((p) => p.id === id).center[0], q[1] - pv.find((p) => p.id === id).center[1])));
      ok(o.slice(0, 4).every((id) => dist(o[0]) <= dist(id) + 1e-9), n + ' aus ' + m + ': erste Provinz liegt an der Front');
    });
  });
  ok(allIds.size === 80, '80 Provinz-IDs eindeutig');

  // Sequenzielle Eroberung Rothain → Lyr: Gefechte 1:1 auf Provinzen, Hauptstadt = Landeroberung
  const pr = K.emptyProfile(); K.begin(C, pr, 'Rothain');
  const st = K.state(pr);
  K.setTarget(pr, 'Lyr');
  const run = K.startCampaign(C, pr, 77);
  const f = K.fightNodes(run);
  ok(f.join() === '0,1,3,4,6' && run.provinces.length === 5, 'Feldzug: 5 Gefechte (Knoten 1, 2, 4, 5, 7) = 5 Provinzen');
  ok(f.every((ni, k) => run.nodes[ni].province === run.provinces[k]) && run.nodes[6].province === PV.NATIONS.Lyr.provinces.find((p) => p.capital).id, 'Boss-Knoten = Hauptstadt-Provinz');
  let m0 = K.campaignMap(st, 'Lyr');
  ok(m0.phase === 'run' && m0.taken === 0 && m0.provinces[0].state === 'current' && m0.provinces.slice(1).every((p) => p.state === 'enemy') && m0.start, 'Start: erste Grenzprovinz ist das nächste Gefecht');
  ok(m0.provinces[4].capital && m0.provinces[4].type === 'boss', 'Hauptstadt als Entscheidungsschlacht (Boss)');
  let guard = 0;
  for (let k = 0; k < 5; k++) {
    while (!R.NODE_TYPES[run.nodes[run.current].type].fight && guard++ < 20) { R.rest(C, run, 'supply'); R.chooseReward(C, run, null); }
    const mk = K.campaignMap(st, 'Lyr');
    ok(mk.taken === k && mk.provinces[k].state === 'current' && mk.provinces[k].node === run.current, 'Vor Gefecht ' + (k + 1) + ': ' + k + ' Provinzen erobert, ' + mk.provinces[k].name + ' ist dran');
    ok(K.nodeProvince(run, run.current).id === run.provinces[k], 'Knoten ' + (run.current + 1) + ' gehört zu Provinz ' + (k + 1));
    K.recordResult(C, pr, true);
    if (k < 4) {
      ok(K.territoryStatus(st).Lyr === 'attackable' && st.rank === 0, 'Provinz ' + (k + 1) + ' erobert, Lyr noch nicht gefallen');
      R.chooseReward(C, run, null);
    }
  }
  const mw = K.campaignMap(st, 'Lyr');
  ok(run.status === 'won' && mw.phase === 'won' && mw.taken === 5 && mw.provinces.every((p) => p.state === 'taken'), 'Hauptstadt eingenommen: alle 5 Provinzen erobert');
  ok(K.territoryStatus(st).Lyr === 'conquered' && st.rank === 1 && st.territories.Lyr.reached === 5, 'Ganz Lyr erobert, Beförderung (Weltkarte)');
  const rs = MP.regionSvg({ home: 'Rothain', target: 'Lyr', status: K.territoryStatus(st), provinces: mw.provinces, start: mw.start });
  ok((rs.match(/class="rg-prov /g) || []).length === 5 && (rs.match(/data-state="taken"/g) || []).length === 5 && /rg-cap/.test(rs), 'Feldzugkarte: 5 Provinzen erobert, Hauptstadt markiert');
  K.chooseBooster(pr, null); K.closeRun(pr);
  const mc = K.campaignMap(st, 'Lyr');
  ok(mc.phase === 'conquered' && mc.taken === 5, 'Nach dem Feldzug: Lyr bleibt vollständig erobert');

  // Niederlage in Provinz 3: Vorstoß abgewiesen, weitester Vorstoß gemerkt, nächster Feldzug beginnt an der Grenze
  K.setTarget(pr, 'Sahr');
  const r2 = K.startCampaign(C, pr, 78);
  ok(r2.provinces[0] && K.campaignMap(st, 'Sahr').start, 'Sahr: Vormarsch ab der neuen Front (über Lyr)');
  K.recordResult(C, pr, true); R.chooseReward(C, r2, null);
  K.recordResult(C, pr, true); R.chooseReward(C, r2, null);
  R.rest(C, r2, 'supply'); R.chooseReward(C, r2, null);
  K.recordResult(C, pr, false);
  const ml = K.campaignMap(st, 'Sahr');
  ok(ml.phase === 'lost' && ml.taken === 2 && ml.provinces[2].state === 'repelled' && st.territories.Sahr.reached === 2 && K.territoryStatus(st).Sahr === 'lost', 'Niederlage in Provinz 3: 2 erobert, Vorstoß abgewiesen, Weltkarte „verloren“');
  const rsl = MP.regionSvg({ home: 'Rothain', target: 'Sahr', status: K.territoryStatus(st), provinces: ml.provinces, start: ml.start });
  ok(/data-state="repelled"/.test(rsl) && /rg-front/.test(rsl), 'Feldzugkarte: abgewiesene Provinz und Frontlinie');
  K.closeRun(pr);
  const mp = K.campaignMap(st, 'Sahr');
  ok(mp.phase === 'plan' && mp.taken === 0 && mp.reached === 2 && mp.provinces[0].state === 'current', 'Neuer Anlauf: Provinzen zurückgesetzt, weitester Vorstoß 2/5 sichtbar');
  const wsv = MP.svg(K.territoryStatus(st), { home: 'Rothain', reached: { Sahr: 2 }, losses: { Sahr: 1 } });
  ok((wsv.match(/class="wm-capital"/g) || []).length === 16 && /wm-frontline/.test(wsv) && /wm-decor/.test(wsv) && /wm-provlines/.test(wsv) && /2\/5/.test(wsv), 'Weltkarte: 16 Hauptstädte, Frontlinie, Gelände, Provinzgrenzen, Vorstoß 2/5');
  ok((wsv.match(/class="wm-region wm-/g) || []).length === 16, 'Weltkarte: weiterhin 16 klickbare Gebiete');

  // Abwärtskompatibel: laufender Feldzug aus 0.702 ohne Provinzen wird beim Laden ergänzt
  const old = K.emptyProfile(); K.begin(C, old, 'Steinmark'); K.setTarget(old, 'Rothain');
  const orun = K.startCampaign(C, old, 9);
  delete orun.provinces; orun.nodes.forEach((n) => { delete n.province; }); orun.nodes[0].done = true; orun.current = 1;
  const mem3 = { d: {}, getItem(k) { return k in this.d ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
  mem3.setItem('dc_campaign', JSON.stringify({ v: 1, users: { u: old } }));
  const lo = K.load(mem3, 'u').nations.Steinmark;
  ok(lo.run.provinces.length === 5 && lo.run.nodes[0].province === lo.run.provinces[0] && K.provincesTaken(lo.run) === 1, 'Stand 0.702 mit laufendem Feldzug: Provinzen ergänzt, Fortschritt 1/5');
}
const html3 = fs.readFileSync(path.join(L.WEB, 'index.html'), 'utf8');
ok(html3.indexOf('js/data/provinces.js') > 0 && html3.indexOf('js/data/provinces.js') < html3.indexOf('js/data/worldmap.js'), 'provinces.js vor worldmap.js');
ok(fs.readFileSync(path.join(L.WEB, 'sw.js'), 'utf8').includes("'./js/data/provinces.js'"), 'Provinzen im Offline-Cache');
console.log('test_campaign_t370: ' + checks + ' Prüfungen OK');
