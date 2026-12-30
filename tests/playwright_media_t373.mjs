#!/usr/bin/env node
/**
 * t373 – Bilder und Musik mit Service Worker (Version 0.698), auch nach einem Update von einer alten SW-Version.
 * Ablauf: server.py hinter einem kleinen Proxy (30 ms Verzögerung je Anfrage wie ein langsamer Rechner; liefert in
 * Phase A die alte sw.js aus Tag v0.692 = Cache divcmd-alpha49b, ab Phase B die aktuelle).
 *   A: alter Stand installiert, Seite kontrolliert.
 *   B: Update auf den aktuellen sw.js; neu laden (Übergang) und noch einmal neu laden (neuer SW kontrolliert).
 *   C: frischer Browser-Kontext nur mit aktuellem SW.
 * Geprüft: Titel, Kampagne, Einzelspiel und Bibliothek ohne Bild mit naturalWidth 0, Menümusik lädt und spielt,
 * Schlachtmusik und Menütitel lassen sich laden und ans Ende springen, Audio und Video laufen nicht über den
 * Service Worker, alte Caches sind gelöscht, die Musik ist nach dem Update schnell bereit.
 * Aufruf: node tests/playwright_media_t373.mjs (eigene Ports, Chrome falls vorhanden, sonst Chromium)
 */
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'child_process';
import http from 'http';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DC = path.join(ROOT, 'Division_Command');
const SPORT = 19400 + Math.floor(Math.random() * 150);
const PPORT = SPORT + 200;
const BASE = 'http://127.0.0.1:' + PPORT;
const DELAY = Number(process.env.DC_MEDIA_DELAY || 30);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { ok: [], fail: [], skip: [] };
const ok = (m) => report.ok.push(m);
const fail = (m) => report.fail.push(m);

let oldSw = '';
try { oldSw = execFileSync('git', ['show', 'v0.692:Division_Command/web/sw.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 24 }); } catch (e) { /* kein Git-Verlauf */ }
let phase = oldSw ? 'old' : 'new';
if (!oldSw) report.skip.push('Tag v0.692 nicht verfügbar – Update-Phase übersprungen');

/* v0.736: Schließt der Test die Seite (B1 → B2), sendet sie /api/quit; ohne neue Anfrage binnen 4 s beendet sich
   server.py. Damit zwischen Schließen und Neuöffnen auf die Aktivierung des neuen SW gewartet werden kann,
   läuft der Testserver mit DC_KEEP_ALIVE=1 (kein Selbstbeenden). Die Prüfungen bleiben unverändert. */
const srv = spawn('python3', [path.join(DC, 'server.py'), '--port', String(SPORT)], { cwd: DC, stdio: 'ignore', env: { ...process.env, DC_KEEP_ALIVE: '1' } });
/** v0.736: Laufende Proxy-Anfragen (inkl. der 30-ms-Verzögerung) mitzählen, damit zwischen B1 und B2
 *  abgewartet bzw. abgebrochen werden kann, bis der alte SW keine Streams mehr über den Proxy hält. */
const inflight = new Set();
const proxy = http.createServer((req, res) => {
  const it = { req, res, up: null, timer: null };
  inflight.add(it);
  const done = () => inflight.delete(it);
  res.on('close', done);
  res.on('finish', done);
  it.timer = setTimeout(() => {
    it.timer = null;
    if (res.destroyed || res.writableEnded) { done(); return; }
    if (phase === 'old' && req.url.split('?')[0] === '/sw.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
      res.end(oldSw);
      return;
    }
    const up = http.request({ host: '127.0.0.1', port: SPORT, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    it.up = up;
    up.on('error', () => { try { res.writeHead(502); res.end(); } catch (e) { /* schon gesendet */ } });
    req.pipe(up);
  }, DELAY);
});
proxy.listen(PPORT, '127.0.0.1');

async function waitServer() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch('http://127.0.0.1:' + SPORT + '/'); if (r.ok) return; } catch (e) { /* noch nicht bereit */ }
    await sleep(500);
  }
  throw new Error('Server nicht erreichbar');
}

function watch(p) {
  const st = { media: [], errors: [], bad: [] };
  p.on('response', (r) => {
    const u = decodeURIComponent(r.url());
    if (/\.(wav|mp3|ogg|mp4|webm)(\?|$)/i.test(u)) st.media.push((r.fromServiceWorker() ? 'SW ' : '') + r.status() + ' ' + u.split('/').pop());
    if (r.status() >= 400 && !/favicon/.test(u)) st.bad.push(r.status() + ' ' + u.replace(BASE, ''));
  });
  p.on('pageerror', (e) => st.errors.push('pageerror ' + e.message.slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_ABORTED|Failed to load resource/i.test(m.text())) st.errors.push('console ' + m.text().slice(0, 160)); });
  return st;
}

async function toTitle(p) {
  await sleep(1200);
  if (await p.locator('#go-start').isVisible().catch(() => false)) await p.click('#go-start').catch(() => {});
  await p.waitForSelector('#scr-title.on', { timeout: 30000 });
}

/** Wartet, bis die Menümusik spielbereit ist; Rückgabe: Sekunden oder -1. */
async function bgmReady(p, maxS) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxS * 1000) {
    const s = await p.evaluate(() => { const a = document.getElementById('bgm'); return a ? { rs: a.readyState, err: a.error ? a.error.code : 0 } : null; }).catch(() => null);
    if (s && s.err) return -2;
    if (s && s.rs >= 3) return (Date.now() - t0) / 1000;
    await sleep(250);
  }
  return -1;
}

/** Alle sichtbaren Bilder des Bildschirms fertig geladen und keines mit naturalWidth 0. */
async function images(p, tag, maxS) {
  const t0 = Date.now();
  let s;
  while (Date.now() - t0 < maxS * 1000) {
    s = await p.evaluate(() => {
      const im = [...document.images].filter((i) => i.offsetParent !== null && i.getAttribute('src'));
      return { n: im.length, pend: im.filter((i) => !i.complete).length, zero: im.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src')).slice(0, 5) };
    });
    if (!s.pend) break;
    await sleep(500);
  }
  if (s.zero.length || s.pend) fail(tag + ': Bilder fehlen ' + JSON.stringify(s));
  else ok(tag + ': ' + s.n + ' Bilder geladen');
}

async function music(p, tag) {
  const r = await p.evaluate(async () => {
    const out = {};
    for (const t of ['menue/Parade%20Drill%20(Remastered).wav', 'menue/Division%20Command%20(Remastered).wav']) {
      const a = new Audio('assets/audio/' + t);
      out[decodeURIComponent(t).split('/').pop()] = await new Promise((res) => {
        const to = setTimeout(() => res('Zeitüberschreitung readyState ' + a.readyState), 30000);
        a.addEventListener('error', () => { clearTimeout(to); res('Fehler ' + (a.error && a.error.code)); }, { once: true });
        a.addEventListener('canplay', () => {
          a.currentTime = Math.max(0, a.duration - 4);
          a.addEventListener('seeked', () => { clearTimeout(to); a.play().then(() => { a.pause(); res('ok'); }).catch((e) => res('play ' + e.message)); }, { once: true });
        }, { once: true });
      });
    }
    const b = document.getElementById('bgm');
    out.bgm = b ? (b.error ? 'Fehler ' + b.error.code : (b.paused ? 'pausiert' : 'spielt') + ' rs' + b.readyState) : 'fehlt';
    return out;
  });
  const bad = Object.entries(r).filter(([k, v]) => k === 'bgm' ? !/^spielt rs[34]/.test(v) : v !== 'ok');
  if (bad.length) fail(tag + ': Musik ' + JSON.stringify(r)); else ok(tag + ': Musik lädt, springt und spielt ' + JSON.stringify(r));
}

async function tour(p, tag, lib) {
  await toTitle(p);
  await images(p, tag + ' Titel', 30);
  await p.click('#go-kampagne').catch((e) => fail(tag + ' Kampagne: ' + e.message.split('\n')[0]));
  await images(p, tag + ' Kampagne', 30);
  await p.click('#back-kampagne').catch(() => {});
  await sleep(500);
  if (lib) {
    await p.click('#go-library').catch((e) => fail(tag + ' Bibliothek: ' + e.message.split('\n')[0]));
    await images(p, tag + ' Bibliothek', 120);
    await p.click('#back-library').catch(() => p.evaluate(() => { const b = document.querySelector('.screen.on .back'); if (b) b.click(); }));
    await sleep(500);
  }
}

/** Hält Audio/Video der Seite an und bricht ihre Ladevorgänge ab, damit der alte SW keine Medien mehr streamt
 *  und der wartende neue SW aktivieren kann (Aktivierung wartet, bis der alte SW keine laufenden Anfragen mehr hat). */
async function stopMedia(p) {
  await p.evaluate(() => {
    for (const m of document.querySelectorAll('audio, video')) {
      try { m.pause(); m.removeAttribute('src'); m.querySelectorAll('source').forEach((s) => s.remove()); m.load(); } catch (e) { /* schon entladen */ }
    }
  }).catch(() => {});
}

/** Wartet, bis keine Proxy-Anfrage mehr läuft; bleiben Streams hängen, werden sie abgebrochen. */
async function drainProxy(waitMs, abortMs) {
  let t0 = Date.now();
  while (inflight.size && Date.now() - t0 < waitMs) await sleep(200);
  if (!inflight.size) return true;
  for (const it of [...inflight]) {
    if (it.timer) { clearTimeout(it.timer); it.timer = null; }
    try { if (it.up) it.up.destroy(); } catch (e) { /* schon beendet */ }
    try { it.res.destroy(); } catch (e) { /* schon beendet */ }
    try { it.req.destroy(); } catch (e) { /* schon beendet */ }
    inflight.delete(it);
  }
  t0 = Date.now();
  while (inflight.size && Date.now() - t0 < abortMs) await sleep(200);
  return inflight.size === 0;
}

async function swState(p) {
  return p.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    return { ctrl: !!navigator.serviceWorker.controller, active: r && r.active ? r.active.state : '', installing: r && r.installing ? r.installing.state : '', waiting: r && r.waiting ? r.waiting.state : '', keys: await caches.keys() };
  });
}

let profileB = null;
let profileC = null;
const openContexts = new Set();
try {
  await waitServer();
  const opts = { headless: true, viewport: { width: 1600, height: 900 }, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] };
  /* v0.736: Persistente Profile, damit Service-Worker-Registrierung und Cache Storage einen Browser-Neustart
     zwischen B1 und B2 überstehen (wie beim Nutzer: Spiel/Browser schließen und neu öffnen). */
  profileB = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-media-t373-b-'));
  profileC = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-media-t373-c-'));
  const mkPersistent = async (dir) => {
    const ctx = await chromium.launchPersistentContext(dir, { ...opts, channel: 'chrome' }).catch(() => chromium.launchPersistentContext(dir, opts));
    openContexts.add(ctx);
    ctx.on('close', () => openContexts.delete(ctx));
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('dc_tutorial_done', '1');
        localStorage.setItem('dc_users', JSON.stringify([{ id: 'u1', name: 'Test', portrait: 'f01-kampf-none' }]));
        localStorage.setItem('dc_user_active', 'u1');
      } catch (e) { /* Speicher gesperrt */ }
    });
    return ctx;
  };
  const firstPage = async (ctx) => ctx.pages()[0] || await ctx.newPage();

  if (oldSw) {
    // A: alter Stand
    let ctx = await mkPersistent(profileB);
    let p = await firstPage(ctx);
    let w = watch(p);
    await p.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
    await toTitle(p);
    for (let i = 0; i < 90; i++) { const s = await swState(p); if (s.ctrl && s.keys.includes('divcmd-alpha49b')) break; await sleep(1000); }
    await sleep(20000); // alter Vorab-Cache (1.851 Dateien) füllt sich
    await p.reload({ waitUntil: 'commit', timeout: 120000 });
    await toTitle(p);
    const a = await swState(p);
    if (!a.keys.includes('divcmd-alpha49b')) fail('A: alter SW nicht installiert ' + JSON.stringify(a)); else ok('A: alter SW (divcmd-alpha49b) kontrolliert die Seite');
    // B: Update
    phase = 'new';
    await p.reload({ waitUntil: 'commit', timeout: 120000 });
    await toTitle(p).catch(() => {});
    const tB1 = await bgmReady(p, 90);
    ok('B1 (erstes Laden nach dem Update, noch alter SW): Menümusik bereit nach ' + tB1.toFixed(1) + ' s');
    // Der alte SW streamt Titelvideo und Musik selbst; solange diese Seite offen ist, wartet der neue SW (installed).
    // Wie beim Nutzer: Spiel schließen und neu öffnen – dann übernimmt der neue SW.
    for (let i = 0; i < 60; i++) { const s = await swState(p); if (s.waiting || s.keys.includes('divcmd-alpha50h') && !s.keys.includes('divcmd-alpha49b')) break; await sleep(1000); }
    if (w.errors.length) fail('B1: Fehler ' + w.errors.slice(0, 3).join(' | '));
    // v0.736: Der alte SW (v0.692) leitet große .wav/.mp4 über den Proxy und hält diese Streams auch nach dem
    // Schließen der Seite noch offen (fetch/cache.put). Solange er dadurch läuft, bleibt der neue SW
    // (divcmd-alpha50h) trotz skipWaiting() im Zustand "waiting: installed", und die nächste Seite hängt sich
    // wieder an den alten SW. Deshalb: Medien anhalten, Seite schließen, restliche Proxy-Streams aus B1 abwarten
    // bzw. abbrechen und erst B2 öffnen, wenn höchstens noch ein Service Worker läuft.
    // v0.736: Nur die Seite zu schließen genügt nicht zuverlässig: Der alte SW (v0.692) kann noch Arbeit offen haben
    // (z. B. ein nicht abgeschlossenes cache.put() großer .wav/.mp4 aus B1). Dann aktiviert Chromium den wartenden
    // neuen SW (divcmd-alpha50h) trotz skipWaiting() nicht, und die nächste Seite hängt sich wieder an den alten SW.
    // Deshalb wie bei einem echten Neustart den ganzen Browser-Kontext schließen und mit demselben persistenten
    // Profil neu starten: Der alte SW wird dabei sauber beendet, Registrierung und Caches bleiben erhalten.
    await stopMedia(p);
    await ctx.close();
    await drainProxy(10000, 5000);
    await sleep(2000);
    ctx = await mkPersistent(profileB);
    p = await firstPage(ctx);
    w = watch(p);
    await p.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
    // Hat doch noch der alte SW die neue Seite übernommen, dessen Medienstreams anhalten und begrenzt auf die
    // Aktivierung des neuen SW warten (divcmd-alpha50h aktiv, kein wartender SW, alte Caches entfernt).
    // Aktiviert der neue SW nie, läuft die Schleife aus und die strenge B2-Prüfung unten schlägt fehl.
    for (let i = 0; i < 45; i++) {
      const s = await swState(p).catch(() => null);
      if (s && s.ctrl && !s.waiting && !s.installing && s.keys.includes('divcmd-alpha50h') && !s.keys.some((k) => k.startsWith('divcmd-alpha49b'))) break;
      if (s && s.keys.includes('divcmd-alpha49b')) await stopMedia(p);
      await sleep(1000);
    }
    // Vor dem Neuladen Medien anhalten: streamt der alte SW noch, kann p.reload sonst bis zum Timeout hängen.
    await stopMedia(p);
    w.media.length = 0;
    await p.reload({ waitUntil: 'commit', timeout: 120000 });
    const tB2 = await bgmReady(p, 60);
    if (tB2 < 0 || tB2 > 10) fail('B2: Menümusik nach dem Update nicht innerhalb 10 s bereit (' + tB2 + ')'); else ok('B2: Menümusik nach dem Update bereit nach ' + tB2.toFixed(1) + ' s');
    const b = await swState(p);
    const stale = b.keys.filter((k) => !['divcmd-alpha50h', 'divcmd-thumbs-4', 'divcmd-cards-4'].includes(k));
    if (!b.ctrl || !b.keys.includes('divcmd-alpha50h') || stale.length) fail('B2: Caches nach dem Update ' + JSON.stringify(b)); else ok('B2 (Spiel neu geöffnet): neuer SW aktiv, alte Caches gelöscht ' + JSON.stringify(b.keys));
    await tour(p, 'B2', process.env.DC_MEDIA_LIB !== '0');
    await music(p, 'B2');
    const viaSw = w.media.filter((m) => m.startsWith('SW '));
    if (viaSw.length) fail('B2: Audio/Video über den Service Worker: ' + viaSw.slice(0, 3).join(' | ')); else ok('B2: ' + w.media.length + ' Audio-/Video-Antworten direkt vom Server');
    if (w.errors.length) fail('B: Fehler ' + w.errors.slice(0, 3).join(' | '));
    if (w.bad.length) fail('B: Fehlerantworten ' + w.bad.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // C: frisch nur mit neuem SW
  phase = 'new';
  const ctx = await mkPersistent(profileC);
  const p = await firstPage(ctx);
  const w = watch(p);
  await p.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
  const tC1 = await bgmReady(p, 60);
  if (tC1 < 0) fail('C1: Menümusik lädt nicht (' + tC1 + ')'); else ok('C1: Menümusik bereit nach ' + tC1.toFixed(1) + ' s');
  await tour(p, 'C1', false);
  for (let i = 0; i < 30; i++) { const s = await swState(p); if (s.ctrl && s.keys.includes('divcmd-alpha50h')) break; await sleep(1000); }
  await p.reload({ waitUntil: 'commit', timeout: 120000 });
  const tC2 = await bgmReady(p, 60);
  if (tC2 < 0 || tC2 > 10) fail('C2: Menümusik mit SW nicht innerhalb 10 s bereit (' + tC2 + ')'); else ok('C2: Menümusik mit SW bereit nach ' + tC2.toFixed(1) + ' s');
  await tour(p, 'C2', false);
  await music(p, 'C2');
  if (w.media.some((m) => m.startsWith('SW '))) fail('C: Audio/Video über den Service Worker'); else ok('C: Audio/Video direkt vom Server');
  if (w.errors.length) fail('C: Fehler ' + w.errors.slice(0, 3).join(' | '));
  if (w.bad.length) fail('C: Fehlerantworten ' + w.bad.slice(0, 3).join(' | '));
  await ctx.close();
} catch (e) {
  fail('Ausnahme: ' + e.message.split('\n')[0]);
} finally {
  for (const c of [...openContexts]) await c.close().catch(() => {});
  for (const d of [profileB, profileC].filter(Boolean)) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* schon entfernt */ } }
  proxy.close();
  srv.kill('SIGTERM');
}
console.log(JSON.stringify(report, null, 2));
process.exit(report.fail.length ? 1 : 0);
