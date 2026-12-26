#!/usr/bin/env node
/**
 * t400 – Kampagne Etappe K2 (Version 0.726): handgeprüfte und kuratierte Freischaltpläne aller 16 Nationen.
 * Prüft für jede Nation: Plan festgeschrieben (PLANS), 16 Stufen mit 10 + 15 × 6 Karten, genau die 100 Nationskarten
 * (60 set_nations + 40 set_nation_pool), gültige IDs, keine Doktrinen, keine Duplikate; Fähnrich-Start nur Bronze,
 * 4 Infanterien + 1 Aufklärer + Unterstützung/Soforteinsatz/Ausrüstung, AP-Kurve höchstens 2 AP je Karte und
 * höchstens 1,35 AP im Mittel; je Beförderung 3 Einheiten + 3 andere Karten; erster Mörser/Geschütz mit Leutnant,
 * erster Panzer mit Oberleutnant; Bronze früh, Silber in der Mitte, Gold erst ab Generaloberst;
 * automatischer Deckbau (autoDeck) für alle 16 Nationen auf allen 16 Rängen fehlerfrei und regelkonform;
 * ältere Spielstände bekommen nach dem neuen Plan fehlende Karten nachgetragen.
 * Aufruf von der Repo-Wurzel: node tests/test_campaign_k2_t400.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('../scripts/nation_pools/load_game.js');
const w = L.loadGame({ quiet: true });
const G = { window: w, console: { log() {}, warn() {} }, Math, JSON, Object, Array, String, Number, Error, Date };
for (const f of ['js/data/roguelite.js', 'js/data/campaign.js']) vm.runInNewContext(fs.readFileSync(path.join(L.WEB, f), 'utf8'), G);
const R = w.DCRoguelite, K = w.DCCampaign, C = w.DC_CATALOG;
const byId = {}; C.cards.forEach((c) => { byId[c.id] = c; });
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };
const RAR = { bronze: 0, silver: 1, gold: 2 };
const TYPES = ['Einheit', 'Unterstützung', 'Soforteinsatz', 'Ausrüstung'];
const nations = R.nations();
ok(nations.length === 16, '16 Nationen');
ok(Object.keys(K.PLANS).length === 16 && nations.every((n) => Array.isArray(K.PLANS[n])), 'alle 16 Nationen haben einen festgeschriebenen Plan');
const ui = fs.readFileSync(path.join(L.WEB, 'js/ui/campaign-ui.js'), 'utf8');
ok(!/FEATURED/.test(ui), 'Nationswahl: keine bevorzugten Nationen mehr (alphabetisch)');

const report = [];
for (const n of nations) {
  const p = K.plan(C, n);
  ok(JSON.stringify(p) === JSON.stringify(K.PLANS[n]), n + ': plan() liefert den festgeschriebenen Plan');
  const own = C.cards.filter((c) => c.nation === n && TYPES.includes(c.typ) && (!c.status || c.status === 'live'));
  const all = [].concat(...p);
  ok(p.length === 16, n + ': 16 Stufen');
  ok(p[0].length === 10 && p.slice(1).every((l) => l.length === 6), n + ': 10 + 15 × 6 Karten');
  ok(all.length === 100 && new Set(all).size === 100, n + ': 100 verschiedene Karten');
  ok(all.every((id) => byId[id]), n + ': alle IDs gültig');
  ok(all.every((id) => byId[id] && byId[id].nation === n && TYPES.includes(byId[id].typ)), n + ': nur eigene Spielkarten, keine Doktrinen');
  ok(own.every((c) => all.includes(c.id)) && own.length === 100, n + ': alle 100 Nationskarten enthalten');
  ok(all.filter((id) => byId[id].set === 'set_nations').length === 60 && all.filter((id) => byId[id].set === 'set_nation_pool').length === 40, n + ': 60 set_nations + 40 set_nation_pool');
  const start = p[0].map((id) => byId[id]);
  ok(start.every((c) => R.rarityOf(c) === 'bronze'), n + ': Start nur Bronze');
  ok(start.filter((c) => c.typ === 'Einheit' && c.klasse === 'Infanterie').length >= 4, n + ': Start mit mindestens 4 Infanterien');
  ok(start.filter((c) => c.typ === 'Einheit' && /Aufkl/.test(c.klasse)).length === 1, n + ': Start mit genau 1 Aufklärer');
  ok(start.filter((c) => c.typ === 'Einheit').length >= 5, n + ': Start mit mindestens 5 Einheiten');
  for (const t of ['Unterstützung', 'Soforteinsatz', 'Ausrüstung']) ok(start.some((c) => c.typ === t), n + ': Start mit ' + t);
  ok(!start.some((c) => c.typ === 'Einheit' && /Panzer|Artillerie|Elite/.test(c.klasse)), n + ': kein Panzer/Geschütz/Elite am Start');
  const startAP = start.reduce((s, c) => s + (Number(c.ap) || 0), 0) / 10;
  ok(start.every((c) => (Number(c.ap) || 0) <= 2), n + ': Startkarten höchstens 2 AP');
  ok(startAP <= 1.35, n + ': Start-AP im Mittel höchstens 1,35 (ist ' + startAP.toFixed(2) + ')');
  for (let r = 1; r < 16; r++) ok(p[r].filter((id) => byId[id].typ === 'Einheit').length === 3, n + ': Rang ' + r + ' bringt 3 Einheiten + 3 andere Karten');
  const firstK = (kl) => { for (let i = 0; i < 16; i++) if (p[i].some((id) => byId[id].klasse === kl)) return i; return -1; };
  ok(firstK('Artillerie') === 2, n + ': erstes Geschütz/Mörser mit Leutnant (Rang ' + firstK('Artillerie') + ')');
  ok(firstK('Panzer') === 3, n + ': erster Panzer mit Oberleutnant (Rang ' + firstK('Panzer') + ')');
  for (let r = 0; r <= 8; r++) ok(p[r].every((id) => R.rarityOf(byId[id]) === 'bronze'), n + ': Rang ' + r + ' nur Bronze');
  for (let r = 0; r < 13; r++) ok(p[r].every((id) => R.rarityOf(byId[id]) !== 'gold'), n + ': kein Gold vor Generaloberst (Rang ' + r + ')');
  ok(p[15].every((id) => R.rarityOf(byId[id]) === 'gold'), n + ': Generalfeldmarschall nur Gold');
  const avg = (l) => l.reduce((s, id) => s + RAR[R.rarityOf(byId[id])], 0) / l.length;
  ok(avg(p[15]) > avg(p[1]) && avg(p[14]) >= avg(p[3]), n + ': Seltenheit steigt');

  // Automatischer Deckbau auf allen Rängen, dazu eine Kampagne, die alle 15 Beförderungen durchläuft.
  const prof = K.emptyProfile();
  const st = K.begin(C, prof, n);
  let deckAP0 = 0, deckUnits0 = 0;
  for (let r = 0; r < 16; r++) {
    st.rank = r;
    st.unlocked = K.unlockedUpTo(C, n, r);
    const size = K.deckSize(r);
    const deck = K.autoDeck(C, st.unlocked, size);
    ok(deck.length === size, n + ': Auto-Deck Rang ' + r + ' hat ' + size + ' Karten (ist ' + deck.length + ')');
    ok(deck.every((id) => byId[id] && st.unlocked.includes(id) && byId[id].nation === n && TYPES.includes(byId[id].typ)), n + ': Auto-Deck Rang ' + r + ' nur aus dem Bestand');
    const chk = K.checkDeck(C, st, deck);
    ok(chk.ok, n + ': Auto-Deck Rang ' + r + ' regelkonform ' + JSON.stringify(chk.notices));
    ok(deck.filter((id) => byId[id].typ === 'Einheit').length >= Math.floor(size * 0.5), n + ': Auto-Deck Rang ' + r + ' mindestens halb Einheiten');
    if (r === 0) { deckAP0 = deck.reduce((s, id) => s + byId[id].ap, 0) / deck.length; deckUnits0 = deck.filter((id) => byId[id].typ === 'Einheit').length; }
  }
  ok(K.unlockedUpTo(C, n, 15).length === 100, n + ': als GFM alle 100');
  report.push(n.padEnd(10) + ' Start-APØ ' + startAP.toFixed(2) + '  Fähnrich-Deck APØ ' + deckAP0.toFixed(2) + '  Einheiten im Deck ' + deckUnits0 + '/20');
}

// Ältere Spielstände (Plan vor K2): fehlende Karten des neuen Plans werden nachgetragen, Bestand wird nie kleiner.
{
  const mem = { d: {}, getItem(k) { return k in this.d ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
  const old = K.emptyProfile();
  const st = K.begin(C, old, 'Lyr');
  st.rank = 2;
  const generic = K.planFor(C, 'Lyr');
  st.unlocked = generic[0].concat(generic[1], generic[2]);
  const before = st.unlocked.slice();
  mem.setItem('dc_campaign', JSON.stringify({ v: 1, users: { u: old } }));
  const back = K.load(mem, 'u').nations.Lyr;
  const want = K.unlockedUpTo(C, 'Lyr', 2);
  ok(want.every((id) => back.unlocked.includes(id)), 'Altstand Lyr: alle Karten des neuen Plans bis Leutnant frei');
  ok(before.every((id) => back.unlocked.includes(id)), 'Altstand Lyr: bisher freie Karten bleiben frei');
  ok(new Set(back.unlocked).size === back.unlocked.length, 'Altstand Lyr: keine doppelten Karten im Bestand');
}
console.log(report.join('\n'));
console.log('test_campaign_k2_t400: ' + checks + ' Prüfungen OK');

// t402 (0.728): Kampagnen-Auto-Deck und Gegnerdecks nach Rang.
{
  const M = (() => { vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/worldmap.js'), 'utf8'), G); return w.DCWorldMap; })();
  const rarCount = (deck, rar) => deck.filter((id) => R.rarityOf(byId[id]) === rar).length;
  for (const n of nations) {
    const prof = K.emptyProfile();
    const st = K.begin(C, prof, n);
    for (let r = 0; r < 16; r++) {
      st.rank = r;
      st.unlocked = K.unlockedUpTo(C, n, r);
      const deck = K.autoDeck(C, st.unlocked, K.deckSize(r));
      const silverFree = st.unlocked.some((id) => R.rarityOf(byId[id]) === 'silver');
      const goldFree = st.unlocked.some((id) => R.rarityOf(byId[id]) === 'gold');
      if (silverFree) ok(rarCount(deck, 'silver') >= 1, n + ': Auto-Deck Rang ' + r + ' baut freigeschaltetes Silber ein');
      if (goldFree) ok(rarCount(deck, 'gold') >= 1, n + ': Auto-Deck Rang ' + r + ' baut freigeschaltetes Gold ein');
      if (r >= 13) ok(rarCount(deck, 'silver') + rarCount(deck, 'gold') >= 3, n + ': Auto-Deck Rang ' + r + ' mit mehreren Silber-/Goldkarten');
      const cheap = deck.filter((id) => (Number(byId[id].ap) || 0) <= 2).length;
      ok(cheap >= Math.ceil(deck.length / 3), n + ': Auto-Deck Rang ' + r + ' Kurve: mindestens ein Drittel höchstens 2 AP');
      if (r > 0 && st.unlocked.length >= deck.length) {
        const cnt = {};
        deck.forEach((id) => { cnt[id] = (cnt[id] || 0) + 1; });
        ok(Object.values(cnt).every((k) => k <= 1), n + ': Auto-Deck Rang ' + r + ' höchstens 1 Kopie je Karte');
      }
      // Gegnerdecks des Feldzugs
      const target = M.neighbors(n)[0];
      const run = K.startCampaign(C, prof, 4000 + r * 17, target);
      const foes = run.nodes.filter((x) => x.enemy);
      ok(foes.length === 5, n + ': Feldzug Rang ' + r + ' mit 5 Gefechten');
      for (const nd of foes) {
        const chk = w.DC_checkDeckForMatch(nd.enemy.cards, nd.enemy.doctrines, C, 'roguelite');
        ok(chk.ok, n + ': Gegnerdeck Rang ' + r + ' gültig ' + JSON.stringify(chk.notices));
        ok(nd.enemy.cards.every((id) => !byId[id] || !byId[id].nation || byId[id].nation === target), n + ': Gegnerdeck Rang ' + r + ' nur Karten der Zielnation (plus Sonderkarten wie Leuchtmunition)');
        if (r <= 1) ok(nd.enemy.cards.every((id) => R.rarityOf(byId[id]) === 'bronze'), n + ': Fähnrich/Oberfähnrich: Gegnerdeck nur Bronze');
        if (r <= 6) ok(rarCount(nd.enemy.cards, 'gold') === 0, n + ': bis Major kein Gold im Gegnerdeck (Rang ' + r + ')');
        if (r >= 2 && r <= 11) ok(rarCount(nd.enemy.cards, 'silver') <= Math.floor(nd.enemy.cards.length * K.enemyRarity(r).silver + 1e-9), n + ': Gegnerdeck Rang ' + r + ' Silber höchstens nach Rangvorgabe');
      }
      if (r >= 12) ok(foes.some((nd) => rarCount(nd.enemy.cards, 'gold') >= 1), n + ': hohe Ränge: Gegnerdecks enthalten Gold (Rang ' + r + ')');
      st.run = null;
    }
    // Angepasstes Deck darf weiterhin bis zu 3 Bronze-Kopien enthalten (Deckregel unverändert).
    st.rank = 6;
    st.unlocked = K.unlockedUpTo(C, n, 6);
    const three = [];
    const bronzeIds = st.unlocked.filter((id) => R.rarityOf(byId[id]) === 'bronze');
    for (const id of bronzeIds.slice(0, 6)) three.push(id, id, id);
    ok(K.checkDeck(C, st, three.slice(0, 18)).ok, n + ': angepasstes Deck mit 3 Bronze-Kopien bleibt erlaubt');
  }
  console.log('t402: Auto-Deck mit Silber/Gold und Gegnerdeck-Skalierung für alle 16 Nationen OK');
}

// t404/t405 (0.730): monotone Gegnerdeck-Stärkeskalierung und Nationen-Schwierigkeit.
{
  const M = w.DCWorldMap || (() => { vm.runInNewContext(fs.readFileSync(path.join(L.WEB, 'js/data/worldmap.js'), 'utf8'), G); return w.DCWorldMap; })();
  const val = (id) => {
    const c = byId[id];
    if (!c) return 0;
    const rar = RAR[R.rarityOf(c)] || 0;
    if (c.typ === 'Einheit') return ((Number(c.atk) || 0) + (Number(c.def) || 0)) / ((Number(c.ap) || 0) + 1) + rar * 0.35;
    return 1.6 + rar * 0.3 - (Number(c.ap) || 0) * 0.08;
  };
  const avg = [];
  const silverGold = [];
  const tiers = [];
  for (let r = 0; r < 16; r++) {
    let sum = 0, n = 0, sg = 0;
    for (const nat of nations) {
      const prof = K.emptyProfile();
      const st = K.begin(C, prof, nat);
      st.rank = r;
      st.unlocked = K.unlockedUpTo(C, nat, r);
      st.deck = null;
      const target = M.neighbors(nat)[0];
      let sumN = 0;
      const nb = M.neighbors(nat);
      for (let k = 0; k < nb.length; k++) {
      const run = K.startCampaign(C, prof, 7300 + r * 19 + k * 101, nb[k]);
      let maxTier = 0;
      for (const nd of run.nodes) {
        if (!nd.enemy) continue;
        sum += nd.enemy.cards.reduce((s, id) => s + val(id), 0) / nd.enemy.cards.length;
        sg += nd.enemy.cards.filter((id) => byId[id] && R.rarityOf(byId[id]) !== 'bronze').length / nd.enemy.cards.length;
        n++;
        maxTier = Math.max(maxTier, nd.tier || 0);
      }
      st.run = null;
      }
    }
    avg.push(sum / n);
    silverGold.push(sg / n);
    tiers.push(K.tierCap(r));
  }
  for (let r = 1; r < 16; r++) {
    ok(avg[r] + 1e-9 >= avg[r - 1] - 0.015, 'Gegnerdeck-Wert steigt mit dem Rang (Rang ' + r + ': ' + avg[r].toFixed(3) + ' nach ' + avg[r - 1].toFixed(3) + ')');
    ok(tiers[r] >= tiers[r - 1], 'Bot-Stufe steigt nicht mit dem Rang (Rang ' + r + ')');
  }
  ok(avg[15] > avg[0] + 0.25, 'Generalfeldmarschall: Gegnerdecks deutlich stärker als als Fähnrich (' + avg[15].toFixed(3) + ' vs ' + avg[0].toFixed(3) + ')');
  ok(avg[6] > avg[0] + 0.08, 'Major: Gegnerdecks stärker als als Fähnrich (' + avg[6].toFixed(3) + ' vs ' + avg[0].toFixed(3) + ')');
  ok(silverGold[15] > silverGold[6] && silverGold[6] > silverGold[0], 'Silber-/Goldanteil der Gegnerdecks steigt vom Fähnrich über Major zum Generalfeldmarschall');
  ok(tiers[0] < tiers[6] && tiers[6] < tiers[15], 'Bot-Stufe steigt vom Fähnrich über Major zum Generalfeldmarschall');
  ok(K.enemyRarity(0).downgrade > K.enemyRarity(6).downgrade, 'Fähnrich: Gegnerdecks stärker abgeschwächt als als Major');

  const diffs = nations.map((n) => K.nationDifficulty(n));
  ok(diffs.every((d) => d && [1, 2, 3].includes(d.difficulty)), 'alle 16 Nationen haben eine Schwierigkeit 1–3');
  ok([1, 2, 3].every((k) => diffs.some((d) => d.difficulty === k)), 'alle drei Schwierigkeitsstufen sind besetzt');
  ok(diffs.every((d) => d.label && d.hint), 'jede Nation hat Schwierigkeitslabel und Hinweis zur Kriegsführung');
  ok(K.nationDifficulty('Rothain').difficulty === 3, 'Rothain ist Anspruchsvoll');
  const uiSrc = fs.readFileSync(path.join(L.WEB, 'js/ui/campaign-ui.js'), 'utf8');
  ok(/km-difficulty/.test(uiSrc) && /nationDifficulty/.test(uiSrc), 'Nationswahl zeigt die Schwierigkeit an');
  console.log('t404: Gegnerdeck-Wert je Rang ' + avg.map((v) => v.toFixed(3)).join(' '));
  console.log('t405: Schwierigkeit ' + nations.map((n) => n + ' ' + K.nationDifficulty(n).difficulty).join(', '));
}
