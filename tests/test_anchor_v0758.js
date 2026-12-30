#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const WEB = path.join(ROOT, 'Division_Command', 'web');
const fx = fs.readFileSync(path.join(WEB, 'js/ui/combat-fx.js'), 'utf8');
const app = fs.readFileSync(path.join(WEB, 'js/ui/app.js'), 'utf8');

assert(fx.includes("document.getElementById('cam-world')"), '2,5D-Wirt ist #cam-world');
assert(fx.includes('function localRectOfEl'), 'lokale Kartenrechtecke');
assert(fx.includes('function screenToHost'), 'Rueckprojektion');
assert(fx.includes('function followAnchors'), 'Effekte folgen ihrem Anker');
assert(!fx.includes('z-index:68;'), 'Leinwand nicht mehr auf body z 68');
assert(app.includes('function fxInstantAnchor'), 'Zuordnung der Soforteinsaetze');

const MAP = [
  ['Einheitenziel', "kind: 'card'"],
  ['sec:', "kind: 'section'"],
  ['BUFF_SECTION', 'BUFF_SECTION'],
  ['DAMAGE_SECTION', 'DAMAGE_SECTION'],
  ['NML_SECTION', 'NML_SECTION'],
  ['BUFF_ALL_OWN', 'BUFF_ALL_OWN'],
  ['MASS_DAMAGE', 'MASS_DAMAGE'],
  ['CLEAR_ENEMY_SUPPORT', 'CLEAR_ENEMY_SUPPORT'],
  ['DRAW', 'DRAW'],
  ['ARMAGEDDON', 'ARMAGEDDON']
];
for (const [ev, needle] of MAP) assert(app.includes(needle), 'Zuordnung ' + ev);
console.log('mapping ok: Karte, Frontabschnitt (sec:/BUFF_SECTION/DAMAGE_SECTION/NML_SECTION), Stellung (BUFF_ALL_OWN/MASS_DAMAGE/CLEAR_ENEMY_SUPPORT), global (DRAW/ARMAGEDDON)');

(async () => {
  const { chromium } = require('playwright');
  const PORT = 19558;
  const srv = spawn('python3', [path.join(ROOT, 'Division_Command', 'server.py'), '--port', String(PORT)], { cwd: path.join(ROOT, 'Division_Command'), stdio: 'ignore' });
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  await sleep(1200);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  try {
    for (const cam of [false, true]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
      await ctx.addInitScript((cam) => {
        localStorage.setItem('dc_users', JSON.stringify([{ id: 'u1', name: 'Rekrut, Test', face: 'f01', uniform: 'kampf', hat: 'none', rank: 'Fhr', facing: 'left' }]));
        localStorage.setItem('dc_user_active', 'u1');
        localStorage.setItem('dc_tutorial_done', '{"v":1,"how":"done"}');
        if (cam) localStorage.setItem('dc_camera_prefs', JSON.stringify({ enabled: true, autoFocus: false }));
      }, cam);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://127.0.0.1:' + PORT + '/');
      await page.waitForSelector('#scr-boot.on #go-start', { timeout: 20000 });
      await sleep(1200);
      await page.click('#go-start');
      await page.waitForSelector('#scr-title.on', { timeout: 15000 });
      await page.click('#go-single');
      await page.click('#btn-single-ready');
      await page.click('#btn-start', { timeout: 5000 });
      await page.waitForSelector('#coin-start-ok', { state: 'visible', timeout: 30000 });
      await page.click('#coin-start-ok');
      await sleep(4500);
      const res = await page.evaluate(async () => {
        const fx = window.DCCombatFx;
        fx.playInstant('@sec:mine:C', { area: 'section', color: '#ff00ff', accent: '#ff00ff' });
        await new Promise(r => setTimeout(r, 350));
        const c = document.getElementById('dc-fx-canvas');
        const host = c && c.parentNode;
        const slot = document.querySelector('#my-front .slot[data-section="C"]');
        function local(el) {
          let x = 0, y = 0, n = el, g = 0;
          while (n && n !== host && g++ < 40) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
          return { x, y, w: el.offsetWidth, h: el.offsetHeight, inside: n === host };
        }
        const l0 = slot ? local(slot) : null;
        const bb0 = slot ? slot.getBoundingClientRect() : null;
        return {
          parentId: host && (host.id || String(host.className)),
          inBody: !!(c && c.parentNode === document.body),
          z: c && getComputedStyle(c).zIndex,
          l0, bb0: bb0 && { left: bb0.left, top: bb0.top, width: bb0.width, height: bb0.height },
          appZ: getComputedStyle(document.getElementById('app')).zIndex,
          canvasTop: c && c.getBoundingClientRect().top,
          hostTop: host && host.getBoundingClientRect().top
        };
      });
      assert(!res.inBody, 'Effektebene nicht auf body');
      if (cam) assert(res.parentId === 'cam-world', '2,5D: Effektebene in #cam-world, ist ' + res.parentId);
      else assert(String(res.parentId).includes('table-main'), 'flach: Effektebene in .table-main, ist ' + res.parentId);
      assert(Number(res.z) < 30, 'Effektebene unter Kartenvergroesserung');
      assert(Number(res.appZ) < 30, '#app unter Vergroesserung');
      assert(Math.abs(res.canvasTop - res.hostTop) < 2, 'Leinwand buendig mit Wirt ' + res.canvasTop + ' vs ' + res.hostTop);
      if (cam) {
        const pan = await page.evaluate(async () => {
          const slot = document.querySelector('#my-front .slot[data-section="C"]');
          const host = document.getElementById('cam-world');
          function local(el) {
            let x = 0, y = 0, n = el, g = 0;
            while (n && n !== host && g++ < 40) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
            return { x, y, w: el.offsetWidth, h: el.offsetHeight };
          }
          const before = local(slot);
          const bbBefore = slot.getBoundingClientRect();
          return { before, bbBefore: { left: bbBefore.left, width: bbBefore.width } };
        });
        await page.keyboard.down('d');
        await sleep(700);
        await page.keyboard.up('d');
        await sleep(400);
        const after = await page.evaluate(() => {
          const slot = document.querySelector('#my-front .slot[data-section="C"]');
          const host = document.getElementById('cam-world');
          const c = document.getElementById('dc-fx-canvas');
          let x = 0, y = 0, n = slot, g = 0;
          while (n && n !== host && g++ < 40) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
          const bb = slot.getBoundingClientRect();
          return { local: { x, y, w: slot.offsetWidth, h: slot.offsetHeight }, bb: { left: bb.left, width: bb.width }, parent: c.parentNode.id };
        });
        assert(after.parent === 'cam-world', 'nach Verschieben weiter in #cam-world');
        assert(Math.abs(after.local.x - pan.before.x) < 0.5 && Math.abs(after.local.w - pan.before.w) < 0.5, 'lokaler Anker bleibt bei Kamerabewegung gleich');
        console.log('pan screenLeft', pan.bbBefore.left.toFixed(1), '->', after.bb.left.toFixed(1), 'localX', pan.before.x, '->', after.local.x);
      }
      assert.deepStrictEqual(errors, [], 'keine Seitenfehler');
      console.log((cam ? '2,5D' : 'flach') + ' parent=' + res.parentId + ' z=' + res.z);
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.kill();
  }
  console.log('PASS anchor v0.758: Zuordnung, Verankerung flach/2,5D, Ebene unter HUD und Vergroesserung');
})().catch((e) => { console.error('FAIL', e && e.stack || e); process.exit(1); });
