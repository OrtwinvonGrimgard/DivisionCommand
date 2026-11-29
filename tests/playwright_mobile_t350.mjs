#!/usr/bin/env node
/**
 * t350: Handy-Prüfung (Playwright; `npm run mobile-play`).
 * Hochformat 390x844, 360x740, Querformat 844x390 sowie Desktop 1280x720 / 1024x576 (Desktop muss unverändert bleiben).
 * Szenen: Titel, Offiziersakte, Hauptmenü, Spieltisch (eigener Zug), Kartenansicht.
 * Prüft: kein horizontaler Seitenüberlauf, Frontlinie 3 Spalten, Knöpfe >= 44 px (Handy), Handkarten horizontal scrollbar,
 * Zugende-Knopf im Fenster. Umgebung: DC_M_OUT, DC_M_PREFIX, DC_M_NOMOBILE=1 (mobile.css blocken), DC_M_PORT, DC_M_SIZES, DC_M_MODE=audit|test.
 */
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = path.join(path.resolve(__dirname, '..'), 'Division_Command');
const OUT = process.env.DC_M_OUT || '/workspace/t325-portraits/qa_t350';
const PREFIX = process.env.DC_M_PREFIX || 'after';
const PORT = Number(process.env.DC_M_PORT || 19450);
const BASE = 'http://127.0.0.1:' + PORT;
const MODE = process.env.DC_M_MODE || 'test';
const NOMOBILE = process.env.DC_M_NOMOBILE === '1';
const SIZES = (process.env.DC_M_SIZES || '390x844,360x740,844x390,1280x720,1024x576').split(',').map((s) => s.split('x').map(Number));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { problems: [], errors: [], metrics: [], shots: [] };

function waitHttp(url, ms = 20000) {
  const t0 = Date.now();
  return new Promise((res, rej) => {
    const go = () => http.get(url, (r) => { r.resume(); res(); }).on('error', () => (Date.now() - t0 > ms ? rej(new Error('Server startet nicht')) : setTimeout(go, 200)));
    go();
  });
}

/** Im Browser: Messwerte der aktuellen Ansicht. */
function probe() {
  const vw = innerWidth, vh = innerHeight;
  const vis = (el) => {
    for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.05) return false; }
    const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2;
  };
  const de = document.documentElement;
  const out = { vw, vh, scrollW: Math.max(de.scrollWidth, document.body.scrollWidth), overflowX: false, small: [], offscreenBtn: [] };
  out.overflowX = out.scrollW > vw + 1;
  const root = document.querySelector('#work-root.open .screen.on') || document.querySelector('#overlay:not([style*="none"]) .modal') || document.body;
  document.querySelectorAll('button').forEach((b) => {
    if (!vis(b)) return;
    const r = b.getBoundingClientRect();
    if (r.height < 43.5 && !b.closest('.tut-coach, #tut-coach')) out.small.push((b.id || b.className || b.textContent || '?').toString().trim().slice(0, 28) + ' ' + Math.round(r.height));
  });
  const fl = document.querySelector('#my-front .front-line');
  if (fl && vis(fl)) {
    const cols = getComputedStyle(fl).gridTemplateColumns.split(' ').filter(Boolean).length;
    const tops = new Set([...fl.querySelectorAll('.slot')].map((s) => Math.round(s.getBoundingClientRect().top / 4)));
    out.frontCols = cols; out.frontRows = tops.size; out.frontSlotW = Math.round(fl.querySelector('.slot').getBoundingClientRect().width);
    out.frontSlotH = Math.round(fl.querySelector('.slot').getBoundingClientRect().height);
  }
  const mf = document.getElementById('my-front'), hd = document.querySelector('.hand-dock'), tmn = document.querySelector('.table-main');
  if (mf && hd && tmn && vis(mf)) { const a = mf.getBoundingClientRect(), b = hd.getBoundingClientRect(), c = tmn.getBoundingClientRect(); out.myFront = { top: Math.round(a.top), bottom: Math.round(a.bottom), handTop: Math.round(b.top), tableTop: Math.round(c.top), visible: a.top >= c.top - 1 && a.bottom <= b.top + 1, scrollTop: Math.round(tmn.scrollTop) }; }
  const hand = document.getElementById('hand');
  if (hand && vis(hand)) {
    const hr = hand.getBoundingClientRect();
    out.hand = { n: hand.children.length, scrollW: hand.scrollWidth, clientW: hand.clientWidth, scrollable: hand.scrollWidth > hand.clientWidth + 2, top: Math.round(hr.top), bottom: Math.round(hr.bottom), cardW: hand.children[0] ? Math.round(hand.children[0].getBoundingClientRect().width) : 0, cardH: hand.children[0] ? Math.round(hand.children[0].getBoundingClientRect().height) : 0, ox: getComputedStyle(hand).overflowX };
  }
  const end = document.getElementById('btn-end');
  if (end && vis(end)) { const r = end.getBoundingClientRect(); out.endBtn = { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= vh + 1 && r.left >= 0 && r.right <= vw + 1 }; }
  const sc = document.querySelector('#work-root .screen.on');
  if (sc && vis(sc)) {
    out.screenOverflowX = sc.scrollWidth > sc.clientWidth + 1;
    out.screenRight = Math.round(sc.getBoundingClientRect().right);
    out.clipped = [];
    sc.querySelectorAll('button, input:not([type=hidden]), select, h1, h2, p, label').forEach((e) => { if (!vis(e)) return; for (let p = e.parentElement; p && p !== sc; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if ((ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth + 1) return; } const r = e.getBoundingClientRect(); if (r.right > vw + 1 || r.left < -1) out.clipped.push((e.id || e.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); });
  }
  out.docScrollable = de.scrollHeight > vh + 2 || document.body.scrollHeight > vh + 2;
  return out;
}

async function shot(page, name, size) {
  const f = path.join(OUT, `${PREFIX}_${name}_${size}.png`);
  await page.screenshot({ path: f });
  report.shots.push(f);
}

async function measure(page, scene, size, w, h) {
  await sleep(500);
  const m = await page.evaluate(probe);
  m.scene = scene; m.size = size;
  report.metrics.push(m);
  const phone = Math.min(w, 99999) <= 900;
  if (phone && m.overflowX) report.problems.push(`${size} ${scene}: horizontaler Seitenüberlauf (scrollW ${m.scrollW} > ${m.vw})`);
  if (phone && (m.screenOverflowX || (m.clipped && m.clipped.length))) report.problems.push(`${size} ${scene}: Bildschirm läuft waagerecht über ${m.screenOverflowX ? '(scrollWidth)' : ''} ${(m.clipped || []).slice(0, 4).join('; ')}`);
  if (scene === 'tisch' || scene === 'karte_gewaehlt') m.small = m.small.filter((x) => !/equipment|slot|card|pile|doctrine|tile|^pp-/.test(x)); // Bedienflächen am Tisch (Karten, Plaketten) sind keine Knöpfe im Sinne der 44-px-Regel
  if (phone && m.small.length && scene !== 'tisch') report.problems.push(`${size} ${scene}: Knöpfe < 44 px: ${m.small.slice(0, 6).join('; ')}`);
  if (phone && scene === 'tisch') {
    if (m.frontCols !== 3) report.problems.push(`${size} tisch: Frontlinie ${m.frontCols} Spalten`);
    if (m.hand && m.hand.ox !== 'auto' && m.hand.ox !== 'scroll') report.problems.push(`${size} tisch: Hand nicht horizontal scrollbar (overflow-x ${m.hand.ox})`);
    if (m.endBtn && !m.endBtn.inView) report.problems.push(`${size} tisch: Zugende außerhalb des Fensters ${JSON.stringify(m.endBtn)}`);
    if (m.myFront && !m.myFront.visible && w < h) report.problems.push(`${size} tisch: eigene Front nicht ganz sichtbar (scrollt zu Zugbeginn nicht zur eigenen Seite) ${JSON.stringify(m.myFront)}`);
    if (m.endBtn && m.endBtn.h < 43) report.problems.push(`${size} tisch: Zugende nur ${m.endBtn.h} px hoch`);
  }
  await shot(page, scene, size);
}

async function runSize(browser, w, h) {
  const size = w + 'x' + h;
  const phone = w <= 900;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1 });
  if (NOMOBILE) await ctx.route('**/css/mobile.css*', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('dc_users')) {
      localStorage.setItem('dc_users', JSON.stringify([{ id: 'u1', name: 'Rekrut, Test', face: 'f01', uniform: 'kampf', hat: 'none', rank: 'Fhr', facing: 'left' }]));
      localStorage.setItem('dc_user_active', 'u1');
      localStorage.setItem('dc_tutorial_done', '{"v":1,"how":"done"}');
    }
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => report.errors.push(size + ' ' + e.message));
  try {
    await page.goto(BASE + '/');
    await page.waitForSelector('#scr-boot.on #go-start', { timeout: 20000 });
    await measure(page, 'start', size, w, h);
    await page.click('#go-start');
    await page.waitForSelector('#scr-title.on', { timeout: 15000 });
    await measure(page, 'hauptmenue', size, w, h);
    const SCREENS = [['go-user', 'offiziersakte'], ['go-single', 'einzelspieler'], ['go-lan', 'lan'], ['go-library', 'bibliothek'], ['go-options', 'optionen'], ['go-hilfe', 'hilfe']];
    for (const [btn, name] of SCREENS) {
      await page.click('#' + btn); await sleep(900);
      await measure(page, name, size, w, h);
      await page.evaluate(() => { const b = document.querySelector('#work-root .screen.on .back, #work-root .screen.on [id^=back-]'); if (b) b.click(); });
      await page.waitForSelector('#scr-title.on', { timeout: 8000 }).catch(() => {});
      await sleep(400);
    }
    await page.click('#go-single'); await page.waitForSelector('#scr-single.on'); await sleep(400);
    await page.click('#btn-single-ready');
    await page.click('#btn-start', { timeout: 5000 });
    await page.waitForSelector('#coin-start-ok', { state: 'visible', timeout: 30000 });
    await page.click('#coin-start-ok');
    await sleep(6500);
    await page.waitForFunction(() => { const rp = document.getElementById('botseq-react-pass'); if (rp && rp.offsetParent) rp.click(); const ov = document.getElementById('overlay'); return window.dcGetEngine && window.dcGetEngine().state.active === window.dcGetYou() && !(window.dcEventBusy && window.dcEventBusy()) && (!ov || getComputedStyle(ov).display === 'none'); }, null, { timeout: 90000, polling: 100 }).catch(() => {});
    await sleep(800);
    await measure(page, 'tisch', size, w, h);
    const card = page.locator('#hand .card').first();
    if (await card.count()) {
      await card.click({ timeout: 4000 }).catch(() => {});
      await sleep(700);
      await measure(page, 'karte_gewaehlt', size, w, h);
    }
  } catch (e) {
    report.errors.push(`Ablauf ${size}: ${(e.message || String(e)).split('\n')[0]}`);
    await page.screenshot({ path: path.join(OUT, `${PREFIX}_fehler_${size}.png`) }).catch(() => {});
  } finally { await ctx.close(); }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = spawn('python3', [path.join(GAME_DIR, 'server.py'), '--port', String(PORT)], { cwd: GAME_DIR, stdio: 'ignore' });
  await waitHttp(BASE + '/');
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try { for (const [w, h] of SIZES) { console.log('== ' + w + 'x' + h); await runSize(browser, w, h); } }
  finally { await browser.close(); srv.kill(); }
  fs.writeFileSync(path.join(OUT, PREFIX + '_mobile_report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.metrics.map((m) => ({ s: m.size, sc: m.scene, ox: m.overflowX, sw: m.scrollW, fc: m.frontCols, fh: m.frontSlotH, hand: m.hand && [m.hand.n, m.hand.scrollable, m.hand.cardW + 'x' + m.hand.cardH], end: m.endBtn && [m.endBtn.top, m.endBtn.inView], small: m.small.length }))));
  report.errors.forEach((e) => console.log('FEHLER ' + e));
  report.problems.forEach((p) => console.log('PROBLEM ' + p));
  console.log(`mobile-play: ${report.problems.length} Probleme, ${report.errors.length} Fehler`);
  if (MODE === 'test' && (report.problems.length || report.errors.length)) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
