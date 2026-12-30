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

// Browserlose Pruefung (auch in CI ohne Playwright-Browser): echte Zuordnung und Mitbewegung.
{
  const vm = require('vm');
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><body><div id="app"><div class="table-main">' +
    '<div id="cam-viewport" class="cam-viewport"><div class="cam-tilt"><div id="cam-world">' +
    '<div id="my-front"><div class="slot filled" data-uid="a" data-section="C"></div></div>' +
    '<div id="my-support"></div>' +
    '<div id="enemy-front"><div class="slot filled" data-uid="b" data-section="L"></div>' +
    '<div class="slot filled enemy facedown" data-uid="h" data-section="R"></div></div>' +
    '<div id="enemy-support"></div><div id="my-nml"></div><div id="enemy-nml"></div>' +
    '</div></div></div></div></div></body></html>');
  const document = dom.window.document;
  document.body.classList.add('dc-cam');
  const $ = (id) => document.getElementById(id);
  const world = $('cam-world');
  function lay(el, parent, x, y, w, h) {
    Object.defineProperties(el, {
      offsetParent: { configurable: true, get: () => parent },
      offsetLeft: { configurable: true, writable: true, value: x },
      offsetTop: { configurable: true, writable: true, value: y },
      offsetWidth: { configurable: true, writable: true, value: w },
      offsetHeight: { configurable: true, writable: true, value: h },
      clientWidth: { configurable: true, get: () => w },
      clientHeight: { configurable: true, get: () => h }
    });
  }
  lay(world, null, 0, 0, 1760, 1389);
  lay($('my-front'), world, 40, 800, 1680, 252);
  lay($('my-support'), world, 40, 1080, 1680, 252);
  lay($('enemy-front'), world, 40, 300, 1680, 252);
  lay($('enemy-support'), world, 40, 28, 1680, 252);
  const card = document.querySelector('[data-uid="a"]');
  lay(card, $('my-front'), 560, 0, 180, 252);
  lay(document.querySelector('[data-uid="b"]'), $('enemy-front'), 0, 0, 180, 252);
  lay(document.querySelector('[data-uid="h"]'), $('enemy-front'), 1400, 0, 180, 252);

  function between(s, a, b) {
    const i = s.indexOf(a), j = s.indexOf(b, i + a.length);
    assert(i >= 0 && j > i, 'Quellabschnitt gefunden: ' + a);
    return s.slice(i, j);
  }
  const ctx = vm.createContext({ document, Date, Math, Map, Set, console, global: {}, getComputedStyle: (e) => dom.window.getComputedStyle(e) });
  vm.runInContext(
    between(fx, '  var globalRectCache = {};', '  function snapshotRects()') +
    '\nvar decals=[], lights=[], bgSmoke=[], fgSmoke=[], effects=[], particles=[];\n' +
    between(fx, '    var anchorCtx = null;', '    var decals = [];      // ground craters') +
    '\n;this.api={pickFxHost, rectOf, setAnchor, trackArray, followAnchors, get effects(){return effects}};\n' +
    'trackArray(effects);' +
    between(app, '  var FX_SECTION_CODES =', '  function eventSfx') +
    '\nvar engine={findInst:function(u){return document.querySelector(\'[data-uid="\'+u+\'"]\')?{}:null;}};' +
    '\nthis.map=fxInstantAnchor;', ctx);
  const api = ctx.api;
  const table = [
    ['DEAL_DAMAGE', 'b', 'card', 'b'],
    ['HEAL', 'a', 'card', 'a'],
    ['BUFF_SECTION', 'sec:own:C', 'section', '@sec:mine:C'],
    ['DAMAGE_SECTION', 'sec:enemy:L', 'section', '@sec:foe:L'],
    ['NML_SECTION', 'sec:own:R', 'section', '@sec:mine:R'],
    ['BUFF_SECTION', 'a', 'section', '@sec:mine:C'],
    ['BUFF_ALL_OWN', undefined, 'stellung', '@zone:mine'],
    ['MASS_DAMAGE', undefined, 'stellung', '@front:foe'],
    ['CLEAR_ENEMY_SUPPORT', undefined, 'stellung', '@support:foe'],
    ['DRAW', undefined, 'global', '@global'],
    ['COST_NEXT', undefined, 'global', '@global'],
    ['ARMAGEDDON', undefined, 'global', '@global']
  ];
  for (const [code, targetUid, kind, ref] of table) {
    const got = ctx.map({ targetUid, text: '' }, { effects: [{ code }] }, true, 0, () => false);
    assert.strictEqual(got.kind, kind, code + ' kind');
    assert.strictEqual(got.ref, ref, code + ' ref');
  }
  assert.strictEqual(ctx.map({ targetUid: 'sec:own:C' }, { effects: [{ code: 'BUFF_SECTION' }] }, false, 0).ref, '@sec:foe:C', 'gegnerische eigene Seite');
  const hidden = ctx.map({ targetUid: 'h', text: '' }, { effects: [{ code: 'DEAL_DAMAGE' }] }, true, 0, (u) => u === 'h');
  assert.notStrictEqual(hidden.ref, 'h', 'verdeckte Karte nicht als Zielanker');

  assert.strictEqual(api.pickFxHost(), world, '2,5D: Wirt ist cam-world');
  const r0 = api.rectOf('a');
  assert.deepStrictEqual([r0.left, r0.top, r0.width, r0.height], [600, 800, 180, 252], 'Anker buendig mit Karte');
  card.getBoundingClientRect = () => ({ left: 10, top: 20, right: 400, bottom: 500, width: 390, height: 480 });
  assert.strictEqual(api.rectOf('a').width, 180, 'perspektivische Bildschirmbox verzerrt den Anker nicht');
  const sec = api.rectOf('@sec:mine:C');
  assert.deepStrictEqual([sec.left, sec.top, sec.width, sec.height], [600, 800, 180, 252], 'Frontabschnitt deckt seine Slots');

  api.setAnchor('a', null);
  const frame = { type: 'areaFrame', left: 600, top: 800, cw: 180, ch: 252 };
  api.effects.push(frame);
  card.offsetLeft += 100; card.offsetTop -= 40;
  api.followAnchors();
  assert.deepStrictEqual([frame.left, frame.top, frame.cw, frame.ch], [700, 760, 180, 252], 'Effekt folgt verschobener Karte');
  card.offsetWidth = 360; card.offsetHeight = 504;
  api.followAnchors();
  assert.deepStrictEqual([frame.cw, frame.ch], [360, 504], 'Effekt folgt Groessenaenderung');
  card.remove();
  api.followAnchors();
  assert.deepStrictEqual([frame.left, frame.top], [700, 760], 'nach Entfernen letzte Lage');

  const css = fs.readFileSync(path.join(WEB, 'css/app.css'), 'utf8');
  const zs = [...fx.matchAll(/canvas\.style\.cssText = '[^']*z-index:(\d+);/g)].map(m => Number(m[1]));
  assert.strictEqual(zs.length, 2, 'beide Effektebenen');
  for (const z of zs) {
    assert(z < 30, 'Effekte unter Hover-Vergroesserung');
    assert(z < 16, 'flach: Effekte unter Kopf- und Befehlsleiste');
    assert(z < 15, '2,5D: Effekte unter Befehlsleiste');
  }
  assert(/#hoverzoom \{ z-index: 30 !important; \}/.test(css), 'Hover-Vergroesserung');
  assert(/#app, \.table, \.slot, \.hand, \.card \{ z-index: 1; \}/.test(css), 'Tischkontext');
  document.body.classList.remove('dc-cam');
  assert.strictEqual(api.pickFxHost(), document.querySelector('#app .table-main'), 'flach: Wirt ist table-main');
  dom.window.close();
  console.log('PASS anchor v0.758 DOM: Zuordnungstabelle, buendige Lage, Folgen, letzte Lage, Ebenenfolge');
}

(async () => {
  const { chromium } = require('playwright');
  if (process.env.CI && !fs.existsSync(require('playwright').chromium.executablePath())) {
    console.log('SKIP anchor v0.758 Browserteil: CI ohne Playwright-Browser; browserlose Pruefung bestanden');
    return;
  }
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
