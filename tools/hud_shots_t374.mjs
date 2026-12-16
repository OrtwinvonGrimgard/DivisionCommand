#!/usr/bin/env node
// t374: HUD-Screenshots einer laufenden Partie (Vorher/Nachher). Nicht Teil der Gates.
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = path.join(path.resolve(__dirname, '..'), 'Division_Command');
const PORT = Number(process.env.PORT || 19374);
const BASE = 'http://127.0.0.1:' + PORT;
const OUT = process.env.OUT || '/workspace/dc-t325-shots';
const PREFIX = process.env.PREFIX || 'hud_vorher';
const SIZES = (process.env.SIZES || '1920x1080,1280x720,mobil').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function waitHttp(url) { const t0 = Date.now(); return new Promise((res, rej) => { const tick = () => http.get(url, (r) => { r.resume(); res(); }).on('error', () => (Date.now() - t0 > 20000 ? rej(new Error('server')) : setTimeout(tick, 200))); tick(); }); }
async function shot(browser, size) {
  const phone = size === 'mobil';
  const [w, h] = phone ? [390, 844] : size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1 });
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('dc_users')) {
      localStorage.setItem('dc_users', JSON.stringify([{ id: 'u1', name: 'Rekrut, Test', face: 'f01', uniform: 'kampf', hat: 'none', rank: 'Fhr', facing: 'left' }]));
      localStorage.setItem('dc_user_active', 'u1');
      localStorage.setItem('dc_tutorial_done', '{"v":1,"how":"done"}');
    }
  });
  if (process.env.CAM) await ctx.addInitScript(() => { localStorage.setItem('dc_camera_prefs', JSON.stringify({ enabled: true, autoFocus: false })); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(BASE + '/');
  await page.waitForSelector('#scr-boot.on #go-start', { timeout: 20000 });
  await page.click('#go-start');
  await page.waitForSelector('#scr-title.on', { timeout: 15000 });
  await page.click('#go-single');
  await page.click('#btn-single-ready');
  await page.click('#btn-start', { timeout: 5000 });
  await page.waitForSelector('#coin-start-ok', { state: 'visible', timeout: 30000 });
  await page.click('#coin-start-ok');
  await sleep(6500);
  await page.waitForFunction(() => !(window.dcEventBusy && window.dcEventBusy()), null, { timeout: 30000 }).catch(() => {});
  // Wenn der Bot beginnt: warten bis wir dran sind
  await page.waitForFunction(() => { const e = window.dcGetEngine(); const rp = document.getElementById('botseq-react-pass'); if (rp && rp.offsetParent) rp.click(); return e.state.active === window.dcGetYou() && !(window.dcEventBusy && window.dcEventBusy()); }, null, { timeout: 60000, polling: 100 }).catch(() => {});
  if (process.env.VP) await page.evaluate(() => { const e = window.dcGetEngine(); e.state.players[window.dcGetYou()].vp = 2; e.state.players[1 - window.dcGetYou()].vp = 1; window.dcRender(); });
  await sleep(800);
  if (process.env.DBG) console.log(await page.evaluate(new Function('return (' + process.env.DBG + ')')));
  await page.mouse.move(2, 2);
  await page.screenshot({ path: path.join(OUT, PREFIX + '_' + (phone ? 'mobil' : w) + '.png') });
  if (phone) await page.screenshot({ path: path.join(OUT, PREFIX + '_mobil_full.png'), fullPage: true });
  if (process.env.ZOOM && !phone) {
    for (const sel of ['#ap0', '#ap1', '#btn-end']) {
      const el = await page.$(sel); if (el) await el.screenshot({ path: path.join(OUT, PREFIX + '_zoom_' + sel.slice(1) + '_' + w + '.png') }).catch(() => {});
    }
  }
  await ctx.close();
}
const srv = spawn('python3', [path.join(GAME_DIR, 'server.py'), '--port', String(PORT)], { cwd: GAME_DIR, stdio: 'ignore' });
await waitHttp(BASE + '/');
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
try { for (const s of SIZES) { try { await shot(browser, s); console.log('ok', s); } catch (e) { console.log('FAIL', s, e.message.split('\n')[0]); } } }
finally { await browser.close(); srv.kill(); }
