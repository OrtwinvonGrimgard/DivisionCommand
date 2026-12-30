#!/usr/bin/env node
/**
 * v0.756: Grafikeffekte und Kampfanimationen (combat-fx.js).
 * Prüft: Modul-API, Asset-Präsenz & SW-Cache, Kampf-/Zerstörungs-Hooks (inkl. Salven, Gegenschlag,
 * keine Doppelzerstörung), Grafik-Option in Menü & Ingame-Optionen (dc_settings, kein neuer
 * localStorage-Schlüssel), 2,5D-Shake-Ziel (#cam-viewport statt #cam-world) und Null-Leak bei
 * verdeckten gegnerischen Karten.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const WEB = path.join(ROOT, 'Division_Command', 'web');

function ok(cond, msg) {
  if (!cond) { console.error('FAIL:', msg); process.exit(1); }
}

// 1. Assets & QUELLEN.md & SW precache
const EXPECTED_ASSETS = [
  'fx_cloud01.webp', 'fx_crater_sheet.webp', 'fx_exp00.webp', 'fx_exp01.webp',
  'fx_exp02.webp', 'fx_fireball.webp', 'fx_flame02.webp', 'fx_flame03.webp',
  'fx_muzzle_sheet.webp', 'fx_plume01.webp', 'fx_shield_hex.webp',
  'fx_wispy01.webp', 'fx_wispy02.webp'
];
const fxDir = path.join(WEB, 'assets', 'fx');
for (const f of EXPECTED_ASSETS) {
  const fp = path.join(fxDir, f);
  ok(fs.existsSync(fp) && fs.statSync(fp).size > 1000, 'FX-Asset vorhanden: ' + f);
}
ok(fs.existsSync(path.join(fxDir, 'QUELLEN.md')), 'QUELLEN.md vorhanden');

const sw = fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8');
ok(/const CACHE = 'divcmd-alpha50h'/.test(sw), 'SW-Cache divcmd-alpha50h');
ok(sw.includes("'./js/ui/combat-fx.js'"), 'combat-fx.js im SW-Precache');
for (const f of EXPECTED_ASSETS) {
  ok(sw.includes("'./assets/fx/" + f + "'"), 'Asset im SW-Precache: ' + f);
}

// 2. index.html script tag & options toggles (menu + ingame)
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
ok(html.includes('js/ui/combat-fx.js'), 'index.html lädt combat-fx.js');
ok(html.includes('id="opt-fx"') && html.includes('id="opt-fx-ingame"'), 'Grafikeffekte-Option in Menü und Ingame-Optionen');
ok(/fx:\s*\(document\.getElementById\('opt-fx'\)/.test(html), 'Grafikeffekte in dc_settings gespeichert');

// 3. Load combat-fx.js & table-effects.js in minimal DOM sandbox
function makeMockCtx() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    save: noop, restore: noop, clearRect: noop, fillRect: noop, strokeRect: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop,
    quadraticCurveTo: noop, clip: noop, fill: noop, stroke: noop, translate: noop,
    rotate: noop, scale: noop, setTransform: noop, drawImage: noop, fillText: noop,
    strokeText: noop, createLinearGradient: () => grad, createRadialGradient: () => grad,
    globalAlpha: 1, globalCompositeOperation: 'source-over', fillStyle: '', strokeStyle: '',
    lineWidth: 1, lineCap: 'butt', font: '', textAlign: 'left', shadowColor: '', shadowBlur: 0
  };
}
const createdEls = [];
const camViewport = { id: 'cam-viewport', nodeType: 1, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720 }) };
const camWorld = { id: 'cam-world', nodeType: 1, style: { transform: 'rotateX(24deg)' }, getBoundingClientRect: () => ({ left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720 }) };
const unitEls = {
  'u-atk': { nodeType: 1, style: {}, isConnected: true, getAttribute: (k) => k === 'data-uid' ? 'u-atk' : null, getBoundingClientRect: () => ({ left: 200, top: 500, right: 320, bottom: 660, width: 120, height: 160 }) },
  'u-tgt': { nodeType: 1, style: {}, isConnected: true, getAttribute: (k) => k === 'data-uid' ? 'u-tgt' : null, getBoundingClientRect: () => ({ left: 200, top: 180, right: 320, bottom: 340, width: 120, height: 160 }) },
  'u-hid': { nodeType: 1, style: {}, isConnected: true, getAttribute: (k) => k === 'data-uid' ? 'u-hid' : null, getBoundingClientRect: () => ({ left: 360, top: 180, right: 480, bottom: 340, width: 120, height: 160 }) }
};
const mockBody = {
  appendChild: (el) => { el.parentNode = mockBody; el.isConnected = true; createdEls.push(el); return el; },
  removeChild: (el) => { el.parentNode = null; el.isConnected = false; return el; },
  style: {}
};
const sandbox = {
  console, Math, Date, Array, Object, Number, String, Boolean, JSON, RegExp, Promise,
  Float32Array, setTimeout, clearTimeout,
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => {},
  __DC_FX_LOG: [],
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  addEventListener: () => {}, removeEventListener: () => {},
  matchMedia: () => ({ matches: false, addEventListener: () => {} }),
  document: {
    hidden: false,
    body: mockBody,
    addEventListener: () => {}, removeEventListener: () => {},
    createElement: (tag) => ({
      tagName: tag.toUpperCase(), nodeType: 1, style: {}, width: 0, height: 0,
      getContext: (kind) => kind === '2d' ? makeMockCtx() : null
    }),
    getElementById: (id) => {
      if (id === 'cam-viewport') return camViewport;
      if (id === 'cam-world') return camWorld;
      return unitEls[id] || null;
    },
    querySelector: (sel) => {
      const m = /\[data-uid="([^"]+)"\]/.exec(sel);
      if (m && unitEls[m[1]]) return unitEls[m[1]];
      if (sel === '.table') return { nodeType: 1, style: {} };
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === '[data-uid]') return Object.values(unitEls);
      return [];
    }
  }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(WEB, 'js', 'ui', 'table-effects.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(WEB, 'js', 'ui', 'combat-fx.js'), 'utf8'), sandbox);

const fx = sandbox.DCCombatFx;
ok(fx && typeof fx.create === 'function' && typeof fx.playCombatEvent === 'function' && typeof fx.syncStatuses === 'function', 'DCCombatFx API vollständig');

// 4. Mount, pointer-events: none, mode toggle
const inst = fx.create({ manualClock: true, seed: 42, assetBase: 'assets/fx' });
inst.mount(mockBody);
ok(createdEls.length >= 1 && /pointer-events:\s*none/.test(createdEls[0].style.cssText), 'Canvas hat pointer-events: none');

inst.setMode('reduced');
ok(inst.getMode() === 'reduced' && inst.isEnabled() && inst.isReducedMotion(), 'Modus reduced aktiv');
inst.setMode('off');
ok(inst.getMode() === 'off' && !inst.isEnabled(), 'Modus off deaktiviert Effekte');
inst.setMode('on');
ok(inst.getMode() === 'on' && inst.isEnabled() && !inst.isReducedMotion(), 'Modus on aktiv');

// 5. Combat event hook: salvos, counter, no duplicate destruction, 2.5D shake targets #cam-viewport (NEVER #cam-world)
const rec = inst.playCombatEvent({
  attacker: { uid: 'u-atk', name: 'Panzer IV', tags: ['panzer'] },
  target: { uid: 'u-tgt', name: 'Schützentrupp', tags: ['infanterie'] },
  dmgT: 3, dmgA: 1, deadT: true, deadA: false, blocked: false
}, { weapon: 'cannon', outcome: 'destroy', start: 0, delay: 2350, impacts: [620, 2350], counter: { weapon: 'rifle', outcome: 'hit' } });
ok(rec && rec.weapon === 'cannon' && rec.salvos === 2 && rec.counter === true, 'playCombatEvent plant Salve + Gegenschlag');
ok(inst.combatDeathHandled('u-tgt') === true, 'Zerstörung durch Kampf als behandelt markiert');
ok(inst.combatDeathHandled('u-tgt') === false, 'Doppelabfrage liefert false (keine Dauerblockade)');
ok(inst.combatDeathHandled('u-noncombat') === false, 'Nicht-Kampf-Zerstörung nicht unterdrückt');

// Step through impact and verify shake hits #cam-viewport and NEVER mutates #cam-world
for (let t = 0; t < 25; t++) { inst.step(40); inst.render(); }
ok(camWorld.style.transform === 'rotateX(24deg)', '2,5D #cam-world bleibt von Shake unberührt');

// 6. Hidden enemy card status sync: ZERO information leak!
const fakeEngine = {
  state: { turn: 2, players: [{ id: 0 }, { id: 1 }] },
  byId: {},
  defOf: () => ({ name: 'Verdeckt', tags: ['infanterie'] }),
  frontList: (p) => p.id === 0
    ? [{ inst: { uid: 'u-atk', facedown: false, flags: { napalm: true } } }]
    : [
        { inst: { uid: 'u-tgt', facedown: false, flags: { suppressed: 2 } } },
        { inst: { uid: 'u-hid', facedown: true, flags: { napalm: true, suppressed: 2, angelUntil: 2 } } }
      ],
  _isDeployProtected: () => false
};
inst.syncStatuses(fakeEngine, 0);
const st = inst._state();
ok(st.statuses.includes('u-atk'), 'Eigene brennende Einheit hat Status');
ok(st.statuses.includes('u-tgt'), 'Sichtbare gegnerische Einheit hat Status');
ok(!st.statuses.includes('u-hid'), 'Verdeckte gegnerische Karte erhält KEINEN Statuseffekt (kein Leak)');

// 7. Cleanup & unmount
inst.clear();
ok(inst._state().statuses.length === 0 && inst._state().particles === 0 && inst._state().decals === 0, 'clear() räumt vollständig auf');
inst.unmount();

console.log('PASS combat_fx v0.756: API, 13 WebP-Assets, SW-Cache, Toggle, Kampf/Salve/Gegenschlag, 2,5D-Shake, kein Leak bei verdeckten Karten');
