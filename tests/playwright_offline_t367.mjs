#!/usr/bin/env node
/**
 * t367 – Offline-Prüfung (Version 0.688): Seite online laden, bis der Service Worker aktiv ist und der
 * Vorab-Cache gefüllt ist; dann offline schalten, neu laden, Roguelite starten und die Belohnungswahl
 * mit Kartenbildern erreichen (Bilder aus dem Cache oder als Kleinbild-Ersatz).
 * Eigener Server auf DC_OFFLINE_PORT (Standard 19790 + Zufall). Aufruf: node tests/playwright_offline_t367.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.DC_OFFLINE_PORT || (19790 + Math.floor(Math.random() * 150)));
const BASE = 'http://127.0.0.1:' + PORT;
const OUT = process.env.DC_OFFLINE_OUT || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn('python3', [path.join(ROOT, 'Division_Command', 'server.py'), '--port', String(PORT)], { cwd: path.join(ROOT, 'Division_Command'), stdio: 'ignore' });
const report = { ok: [], fail: [] };
const fail = (m) => report.fail.push(m);

async function waitServer() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(BASE + '/'); if (r.ok) return; } catch (e) { /* noch nicht bereit */ }
    await sleep(500);
  }
  throw new Error('Server nicht erreichbar');
}

async function toTitle(p) {
  await sleep(1500);
  if (await p.locator('#go-start').isVisible().catch(() => false)) await p.click('#go-start').catch(() => {});
  await p.waitForSelector('#scr-title.on', { timeout: 15000 });
}

let browser;
try {
  await waitServer();
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('dc_tutorial_done', '1');
      localStorage.setItem('dc_users', JSON.stringify([{ id: 'u1', name: 'Test', portrait: 'f01-kampf-none' }]));
      localStorage.setItem('dc_user_active', 'u1');
    } catch (e) { /* Speicher gesperrt */ }
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror ' + e.message.slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|audio|ERR_ABORTED|ERR_INTERNET_DISCONNECTED/i.test(m.text())) errors.push('console ' + m.text().slice(0, 160)); });

  // 1. Online laden, Service Worker aktiv, Vorab-Cache gefüllt
  await p.goto(BASE + '/', { waitUntil: 'load' });
  await toTitle(p);
  let sw = null;
  const t0 = Date.now();
  for (let i = 0; i < 45; i++) {
    sw = await p.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      const keys = await caches.keys();
      const out = { active: !!(r && r.active && r.active.state === 'activated'), ctrl: !!navigator.serviceWorker.controller, keys };
      for (const k of keys) out[k] = (await (await caches.open(k)).keys()).length;
      return out;
    });
    if (sw.ctrl && i % 3 === 0) await p.evaluate(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.postMessage({ type: 'dc-warm' }));
    if (sw.ctrl && (sw['divcmd-alpha49r'] || 0) > 100 && (sw['divcmd-thumbs-1'] || 0) > 1700) break;
    await sleep(2000);
  }
  if (!sw.active || !sw.ctrl) fail('Service Worker nicht aktiv/kontrollierend: ' + JSON.stringify(sw));
  else report.ok.push('Service Worker aktiv nach ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s, Caches ' + JSON.stringify(sw.keys) + ', App-Hülle ' + sw['divcmd-alpha49r'] + ', Kleinbilder ' + sw['divcmd-thumbs-1']);
  if ((sw['divcmd-alpha49r'] || 0) < 100 || (sw['divcmd-thumbs-1'] || 0) < 1700) fail('Vorab-Cache unvollständig: ' + JSON.stringify(sw));

  // 2. Offline neu laden
  await ctx.setOffline(true);
  errors.length = 0;
  await p.reload({ waitUntil: 'load' }).catch((e) => fail('Offline-Neuladen: ' + e.message.split('\n')[0]));
  await toTitle(p).catch((e) => fail('Offline kein Titelmenü: ' + e.message.split('\n')[0]));
  const mods = await p.evaluate(() => ({ title: !!document.querySelector('#scr-title.on'), roguelite: !!window.DCRoguelite && !!window.DCCampaign, ui: !!window.DCCampaignUI, lib: !!(window.DCLib && DCLib.faceHtml), engine: !!window.DCEngine }));
  if (!mods.roguelite || !mods.ui || !mods.lib || !mods.engine) fail('Offline fehlen Module: ' + JSON.stringify(mods));
  else report.ok.push('offline neu geladen, Titelmenü da, Module geladen (Roguelite, UI, Bibliothek, Engine)');

  // 3. Roguelite starten, Belohnungswahl erreichen
  await p.click('#go-kampagne', { timeout: 8000 }).catch((e) => fail('Kampagnen-Menü: ' + e.message.split('\n')[0]));
  await sleep(1500);
  await p.click('#km-begin', { timeout: 8000 }).catch((e) => fail('Kampagne beginnen: ' + e.message.split('\n')[0]));
  await sleep(800);
  await p.click('#rl-start', { timeout: 8000 }).catch((e) => fail('Lauf starten: ' + e.message.split('\n')[0]));
  await sleep(800);
  await p.evaluate(() => { DCCampaignUI.matchEnded(true); DCCampaignUI.paint(); }).catch((e) => fail('Belohnung: ' + e.message.split('\n')[0]));
  await sleep(3000);
  const rw = await p.evaluate(() => {
    const im = [...document.querySelectorAll('#rl-panel .rl-face img')];
    return { choices: document.querySelectorAll('#rl-panel .rl-choice').length, imgs: im.length, loaded: im.filter((i) => i.naturalWidth > 0).length, src: im.map((i) => i.currentSrc.replace(location.origin, '')) };
  });
  if (rw.choices !== 3 || rw.imgs !== 3 || rw.loaded !== 3) fail('Belohnung offline: ' + JSON.stringify(rw));
  else report.ok.push('offline Belohnungswahl: 3 Karten, 3 Bilder geladen ' + JSON.stringify(rw.src));
  if (OUT) await p.screenshot({ path: path.join(OUT, 'offline_roguelite_belohnung.png') }).catch(() => {});
  if (errors.length) fail('Fehler offline: ' + errors.slice(0, 3).join(' | '));
  await ctx.close();
} catch (e) {
  fail('Ausnahme: ' + e.message.split('\n')[0]);
} finally {
  if (browser) await browser.close();
  srv.kill('SIGTERM');
}
console.log(JSON.stringify(report, null, 2));
process.exit(report.fail.length ? 1 : 0);
