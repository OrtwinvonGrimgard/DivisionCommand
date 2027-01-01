#!/usr/bin/env node
/**
 * v0.760 – 3D-Tisch: Unit- und Integrationstest (Optionen/Persistenz ohne neue localStorage-Keys,
 * Fallback ohne WebGL, Raycasting auf Karte & Frontabschnitt, kein Hidden-Info-Leak,
 * 3D-Effektverankerung inkl. @-Zonen, Kamera-Grenzen, Teardown und Offline-Cache).
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const WEB = path.join(ROOT, 'Division_Command', 'web');

class FakeEl {
  constructor(tag, id, cls) {
    this.tagName = String(tag || 'DIV').toUpperCase();
    this.nodeType = 1;
    this.id = id || '';
    this.className = cls || '';
    this.attrs = {};
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.textContent = '';
    this._innerHTML = '';
    this.hidden = false;
    this.value = '';
    this.checked = false;
    this.listeners = {};
    this.clicked = 0;
    this.clientWidth = 1280;
    this.clientHeight = 720;
    this.clientLeft = 0;
    this.clientTop = 0;
    this.offsetWidth = 1280;
    this.offsetHeight = 720;
    this.offsetLeft = 0;
    this.offsetTop = 0;
    this.scrollLeft = 0;
    this.scrollTop = 0;
    this.isConnected = true;
    const self = this;
    this.classList = {
      add(...xs) {
        const s = new Set(self.className.split(/\s+/).filter(Boolean));
        xs.forEach((x) => s.add(x));
        self.className = [...s].join(' ');
      },
      remove(...xs) {
        const s = new Set(self.className.split(/\s+/).filter(Boolean));
        xs.forEach((x) => s.delete(x));
        self.className = [...s].join(' ');
      },
      toggle(x, on) {
        if (on) this.add(x); else this.remove(x);
      },
      contains(x) {
        return self.className.split(/\s+/).includes(x);
      }
    };
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) {
    this._innerHTML = String(v || '');
    for (const m of this._innerHTML.matchAll(/<([a-z0-9-]+)[^>]*\bid="([^"]+)"/gi)) {
      this.appendChild(new FakeEl(m[1], m[2]));
    }
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(ch) {
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    ch.parentNode = this;
    this.children.push(ch);
    return ch;
  }
  insertBefore(ch, ref) {
    if (ch.parentNode) ch.parentNode.removeChild(ch);
    ch.parentNode = this;
    const idx = ref ? this.children.indexOf(ref) : -1;
    if (idx < 0) this.children.push(ch); else this.children.splice(idx, 0, ch);
    return ch;
  }
  removeChild(ch) {
    const idx = this.children.indexOf(ch);
    if (idx >= 0) this.children.splice(idx, 1);
    ch.parentNode = null;
    return ch;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  get firstChild() { return this.children[0] || null; }
  contains(el) {
    let n = el;
    while (n) { if (n === this) return true; n = n.parentNode; }
    return false;
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  removeEventListener(type, fn) {
    if (!this.listeners[type]) return;
    this.listeners[type] = this.listeners[type].filter((f) => f !== fn);
  }
  dispatchEvent(ev) {
    (this.listeners[ev.type] || []).forEach((fn) => fn(ev));
    return true;
  }
  click() { this.clicked++; }
  getBoundingClientRect() {
    return { left: 0, top: 46, width: 1280, height: 720, right: 1280, bottom: 766 };
  }
  matches(sel) {
    if (sel.startsWith('#')) return this.id === sel.slice(1);
    if (sel === '[data-cam-view]') return this.getAttribute('data-cam-view') !== null;
    if (sel === '[data-cam-auto]') return this.getAttribute('data-cam-auto') !== null;
    if (sel === '[data-uid]') return this.getAttribute('data-uid') !== null;
    if (sel === '.slot') return this.classList.contains('slot');
    if (sel === '.table-main' || sel === '#app .table-main') return this.classList.contains('table-main');
    if (sel === '.bottom-bar') return this.classList.contains('bottom-bar');
    if (sel === '.nml-band') return this.classList.contains('nml-band');
    if (sel === '.doctrine-card') return this.classList.contains('doctrine-card');
    if (sel === '.nml-cell.filled[data-uid]') return this.classList.contains('nml-cell') && this.classList.contains('filled') && !!this.getAttribute('data-uid');
    if (sel === 'img') return this.tagName === 'IMG';
    if (sel.includes('.unit-name')) return this.classList.contains('unit-name') || this.classList.contains('card-name') || this.classList.contains('dn');
    if (sel.includes('.unit-stats')) return this.classList.contains('unit-stats') || this.classList.contains('card-stats');
    const uidM = sel.match(/^\[data-uid="([^"]+)"\]$/);
    if (uidM) return this.getAttribute('data-uid') === uidM[1];
    return false;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) {
        if (ch.matches(sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) {
    let cur = this;
    while (cur) { if (cur.matches && cur.matches(sel)) return cur; cur = cur.parentNode; }
    return null;
  }
}

async function main() {
  let checks = 0;
  const ok = (c, m) => { assert.ok(c, m); checks++; };

  /* 1. Statische Prüfungen: HTML-Optionen, SW-Cache, combat-fx Integration */
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8');
  const fxSrc = fs.readFileSync(path.join(WEB, 'js/ui/combat-fx.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(WEB, 'js/ui/app.js'), 'utf8');

  ok(new RegExp('id="opt-table-view"[^>]*>[\\s\\S]*?<option value="3d">3D-Gelände</option>').test(html), 'Menü-Option 3D-Tisch vorhanden');
  ok(new RegExp('id="opt-table-view-ingame"[^>]*>[\\s\\S]*?<option value="3d">3D-Gelände</option>').test(html), 'Ingame-Option 3D-Tisch vorhanden');
  ok(html.includes('css/table-3d.css') && html.includes('js/ui/table-3d-scene.js') && html.includes('js/ui/table-3d.js'), '3D-Assets in index.html eingebunden');
  ok(/const CACHE = 'divcmd-alpha50l'/.test(sw), 'SW-Cache divcmd-alpha50l');
  ['./css/table-3d.css', './js/vendor/three.module.min.js', './js/ui/table-3d-scene.js', './js/ui/table-3d.js'].forEach((a) => {
    ok(sw.includes("'" + a + "'"), 'SW-Asset ' + a);
  });
  ok(fxSrc.includes('DCTable3D.projectRef') && fxSrc.includes('table3d-viewport'), 'combat-fx.js nutzt DCTable3D.projectRef und #table3d-viewport');
  ok(appSrc.includes('DCTable3D.teardown'), 'app.js räumt 3D-Tisch bei leaveMatch auf');

  /* 2. Virtuelle DOM-Umgebung mit echtem Three.js (r160) & lokalem Mock-Storage */
  const threeCode = fs.readFileSync(path.join(WEB, 'js/vendor/three.module.min.js'), 'utf8');
  const THREE = await import('data:text/javascript;base64,' + Buffer.from(threeCode).toString('base64'));
  let disposeCount = 0;
  let loseContextCount = 0;
  const THREE_PATCHED = Object.assign({}, THREE, {
    WebGLRenderer: class FakeWebGLRenderer {
      constructor(opts) { this.domElement = opts.canvas; this.shadowMap = {}; }
      setPixelRatio() {}
      setSize() {}
      render() {}
      dispose() { disposeCount++; }
      getContext() {
        return { getExtension: (name) => (name === 'WEBGL_lose_context' ? { loseContext: () => { loseContextCount++; } } : null) };
      }
    }
  });

  const lsMap = { dc_settings: '{}' };
  const localStorage = {
    getItem(k) { return Object.prototype.hasOwnProperty.call(lsMap, k) ? lsMap[k] : null; },
    setItem(k, v) { lsMap[k] = String(v); },
    removeItem(k) { delete lsMap[k]; },
    get length() { return Object.keys(lsMap).length; },
    key(i) { return Object.keys(lsMap)[i] || null; }
  };

  const doc = {
    readyState: 'complete',
    hidden: false,
    body: new FakeEl('body'),
    listeners: {},
    createElement(tag) {
      const el = new FakeEl(tag);
      if (tag === 'canvas') el.getContext = (type) => type === '2d' ? {
        fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left',
        fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
        bezierCurveTo() {}, arc() {}, ellipse() {}, closePath() {}, stroke() {}, fill() {},
        save() {}, restore() {}, setLineDash() {}, fillText() {}, drawImage() {},
        createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }, putImageData() {},
        createLinearGradient() { return { addColorStop() {} }; },
        createRadialGradient() { return { addColorStop() {} }; }
      } : null;
      return el;
    },
    getElementById(id) { return this.body.querySelector('#' + id); },
    querySelector(sel) { return this.body.querySelector(sel); },
    querySelectorAll(sel) { return this.body.querySelectorAll(sel); },
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    removeEventListener(type, fn) {
      if (!this.listeners[type]) return;
      this.listeners[type] = this.listeners[type].filter((f) => f !== fn);
    }
  };

  const optMenu = new FakeEl('select', 'opt-table-view');
  optMenu.setAttribute('data-cam-view', '');
  const optIngame = new FakeEl('select', 'opt-table-view-ingame');
  optIngame.setAttribute('data-cam-view', '');
  doc.body.appendChild(optMenu);
  doc.body.appendChild(optIngame);

  const tableMain = new FakeEl('div', '', 'table-main');
  const enemySup = new FakeEl('div', 'enemy-support');
  const mySup = new FakeEl('div', 'my-support');
  const enemyFront = new FakeEl('div', 'enemy-front');
  const myFront = new FakeEl('div', 'my-front');
  const enemyNml = new FakeEl('div', 'enemy-nml');
  const myNml = new FakeEl('div', 'my-nml');
  const hand = new FakeEl('div', 'hand');
  const bottomBar = new FakeEl('div', '', 'bottom-bar');

  // Offene eigene Karte in Front C
  const mySlot = new FakeEl('div', '', 'slot filled');
  mySlot.setAttribute('data-section', 'C');
  mySlot.setAttribute('data-row', '1');
  mySlot.setAttribute('data-uid', 'u_my_c1');
  const myName = new FakeEl('div', '', 'unit-name'); myName.textContent = 'Sturmpioniere';
  const myStats = new FakeEl('div', '', 'unit-stats'); myStats.textContent = '2 AP · A3/V4';
  mySlot.appendChild(myName); mySlot.appendChild(myStats);
  myFront.appendChild(mySlot);

  // Verdeckte Gegnerkarte in Front L (darf NICHTS leaken!)
  const foeSlot = new FakeEl('div', '', 'slot filled facedown enemy');
  foeSlot.setAttribute('data-section', 'L');
  foeSlot.setAttribute('data-row', '0');
  foeSlot.setAttribute('data-uid', 'u_foe_secret');
  const foeImg = new FakeEl('img'); foeImg.setAttribute('src', 'assets/cards/faces-v2/secret_tank.webp');
  const foeName = new FakeEl('div', '', 'unit-name'); foeName.textContent = 'GEHEIMPANZER';
  const foeStats = new FakeEl('div', '', 'unit-stats'); foeStats.textContent = '5 AP · A9/V9';
  foeSlot.appendChild(foeImg); foeSlot.appendChild(foeName); foeSlot.appendChild(foeStats);
  enemyFront.appendChild(foeSlot);

  [enemySup, enemyFront, enemyNml, myNml, myFront, mySup, hand, bottomBar].forEach((e) => tableMain.appendChild(e));
  doc.body.appendChild(tableMain);

  const sandbox = {
    window: null,
    globalThis: null,
    document: doc,
    localStorage,
    console,
    Math, Date, Number, String, Object, Array, JSON, Promise, Set, Map, RegExp, Error,
    performance: { now: () => 1000 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    setTimeout, clearTimeout,
    addEventListener: () => {},
    removeEventListener: () => {},
    THREE: THREE_PATCHED
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  vm.runInContext(fs.readFileSync(path.join(WEB, 'js/ui/table-3d-scene.js'), 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(path.join(WEB, 'js/ui/table-3d.js'), 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(path.join(WEB, 'js/ui/table-camera.js'), 'utf8'), sandbox);

  const T3D = sandbox.DCTable3D;
  const CAM = sandbox.DCCamera;
  ok(!!T3D && !!CAM, 'DCTable3D und DCCamera geladen');

  /* 3. Kamera-Grenzen (yaw ±35°, pitch 26–74°, distance 6.2–16.5) */
  const clamped = T3D.math.clampOrbit({ yawDeg: 99, pitchDeg: 5, distance: 1, targetX: 99, targetZ: -99 });
  assert.strictEqual(clamped.yawDeg, 35);
  assert.strictEqual(clamped.pitchDeg, 36);
  assert.strictEqual(clamped.distance, 6.2);
  checks++;

  /* 4. Fallback ohne WebGL & Umschalten via DCCamera.setMode('3d') ohne neuen localStorage-Key */
  T3D._setWebGLDetector(() => ({ supported: false, webgl2: false, software: false, renderer: '' }));
  CAM.setMode('3d');
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(T3D.isActive(), false, '3D bleibt aus ohne WebGL');
  assert.strictEqual(doc.body.getAttribute('data-table3d-fallback'), '1', 'Fallback-Attribut gesetzt');
  assert.strictEqual(CAM.prefs().mode, 'cam', 'Fallback auf 2,5D (cam)');
  assert.strictEqual(CAM.prefs().enabled, true, 'enabled=true im 2,5D-Fallback');
  assert.deepStrictEqual(Object.keys(lsMap).sort(), ['dc_camera_prefs', 'dc_settings'], 'Keine neuen localStorage-Keys!');
  checks++;

  /* 5. Umschalten auf 3D mit WebGL, Persistenz in dc_camera_prefs */
  T3D._setWebGLDetector(() => ({ supported: true, webgl2: true, software: false, renderer: 'TestGPU' }));
  CAM.setMode('3d');
  await new Promise((r) => setTimeout(r, 20));
  assert.strictEqual(T3D.isActive(), true, '3D aktiv');
  assert.strictEqual(doc.body.classList.contains('dc-3d'), true, 'body.dc-3d gesetzt');
  assert.strictEqual(optMenu.value, '3d', 'Menü-Select synchron auf 3d');
  assert.strictEqual(optIngame.value, '3d', 'Ingame-Select synchron auf 3d');
  const stored = JSON.parse(lsMap.dc_camera_prefs);
  assert.strictEqual(stored.mode, '3d', 'dc_camera_prefs.mode === 3d');
  assert.strictEqual(stored.enabled, false, 'dc_camera_prefs.enabled === false (Abwärtskompatibilität)');
  assert.deepStrictEqual(Object.keys(lsMap).sort(), ['dc_camera_prefs', 'dc_settings'], 'Weiterhin keine neuen localStorage-Keys');
  checks++;

  /* 6. Kein Hidden-Info-Leak für verdeckte Gegnerkarte */
  const foeMesh = T3D.getCardMesh('u_foe_secret');
  ok(!!foeMesh, 'Mesh für verdeckte Gegnerkarte existiert');
  assert.strictEqual(foeMesh.userData.facedown, true);
  assert.strictEqual(foeMesh.userData.label, 'Verdeckte Karte');
  assert.strictEqual(foeMesh.userData.statsText, '');
  const foeSafe = JSON.stringify(Object.assign({}, foeMesh.userData, { domEl: null }));
  assert.ok(!foeSafe.includes('GEHEIMPANZER'), 'Kein Name geleakt');
  assert.ok(!foeSafe.includes('secret_tank'), 'Kein Bild geleakt');
  checks++;

  /* 7. Raycasting auf exakte Karte & Frontabschnitt + 3D-Effektverankerung (@-Zonen) */
  const cardRect = T3D.projectRef('u_my_c1');
  ok(cardRect && cardRect.width > 10 && cardRect.height > 10, 'Karten-Projektion gültig');
  const hit = T3D.raycastAt(cardRect.cx, cardRect.cy);
  ok(hit && hit.uid === 'u_my_c1' && hit.section === 'C' && hit.domEl === mySlot, 'Raycast trifft exakt u_my_c1 in Abschnitt C');

  ['@sec:mine:C', '@sec:foe:L', '@front:foe', '@support:mine', '@zone:foe', '@nml:mine', '@global'].forEach((ref) => {
    const r = T3D.projectRef(ref);
    ok(r && r.width > 12 && r.height > 12, '3D-Projektion für ' + ref);
  });


  /* 7b. Per-Slot Terrain: Determinismus, 54-Slot-Abdeckung, 2D-Merging & Fallback */
  const SceneMod = sandbox.DCTable3DScene;
  ok(!!SceneMod && typeof SceneMod.deriveTerrainFromSeed === 'function', 'DCTable3DScene.deriveTerrainFromSeed vorhanden');
  const d1 = SceneMod.deriveTerrainFromSeed(1944, 'weide');
  const d2 = SceneMod.deriveTerrainFromSeed(1944, 'weide');
  const d3 = SceneMod.deriveTerrainFromSeed(1945, 'weide');
  assert.deepStrictEqual(d1, d2, 'slotTerrain-Determinismus: gleicher Seed liefert exakt identisches Raster (LAN-identisch)');
  assert.notDeepStrictEqual(d1.slotTerrain, d3.slotTerrain, 'Verschiedene Seeds liefern unterschiedliche Geländeraster');
  let totalSlots = 0;
  SceneMod.SLOT_ZONES.forEach((z) => {
    const keys = Object.keys(d1.slotTerrain[z] || {});
    assert.strictEqual(keys.length, 9, 'Zone ' + z + ' hat exakt 9 Slots');
    totalSlots += keys.length;
  });
  assert.strictEqual(totalSlots, 54, 'Gesamtraster deckt alle 54 Kartenpositionen ab');
  checks++;

  // setTerrainConfig mit verschachtelten & flachen slotTerrain-Keys + 2D-Merging prüfen
  const mergedCfg = T3D.setTerrainConfig({
    seed: 1944,
    baseBiome: 'weide',
    slotTerrain: {
      'enemy:front': { L0: 'stadt', L1: 'stadt' },
      'enemy:nml':   { L0: 'stadt', L1: 'stadt' },
      'my:nml':      { L0: 'stadt', L1: 'stadt' },
      'my:support:4': 'wald'
    }
  });
  ok(mergedCfg && mergedCfg.slotTerrain['enemy:front'].L0 === 'stadt' && mergedCfg.slotTerrain['my:support']['4'] === 'wald',
    'setTerrainConfig übernimmt verschachtelte und flache slotTerrain-Keys');
  const gridAna = SceneMod.analyzeSlotGrid(mergedCfg.slotTerrain, mergedCfg.baseBiome);
  // (row 2, col 0) = enemy:nml:L0 muss nach links/rechts (L1) UND nach Norden (enemy:front:L0) & Süden (my:nml:L0) verschmelzen!
  ok(gridAna.info[2][0].sameR && gridAna.info[2][0].sameN && gridAna.info[2][0].sameS && gridAna.info[2][0].compSize >= 6,
    '2D-Merging erkennt Nachbarn links/rechts und vorn/hinten über Gräben hinweg');

  // Backwards-kompatibles sectionTerrain-Fallback
  const fbCfg = T3D.setTerrainConfig({ seed: 1944, sectionTerrain: ['wald', 'stadt', 'krater'] });
  ok(fbCfg.slotTerrain['enemy:nml'].L0 === 'wald' && fbCfg.slotTerrain['my:nml'].C1 === 'stadt' && fbCfg.slotTerrain['enemy:nml'].R2 === 'krater',
    'Backwards-kompatibles sectionTerrain-Fallback belegt alle NML-Slots korrekt');
  assert.ok(!JSON.stringify(mergedCfg).includes('GEHEIMPANZER'), 'slotTerrain leakt keine verdeckten Kartendaten');
  checks++;

  /* 8. Teardown gibt WebGL-Kontext sauber frei */
  CAM.setMode('flat');
  assert.strictEqual(T3D.isActive(), false, '3D inaktiv nach Wechsel auf flach');
  assert.strictEqual(doc.body.classList.contains('dc-3d'), false, 'dc-3d entfernt');
  assert.strictEqual(disposeCount, 1, 'renderer.dispose aufgerufen');
  assert.strictEqual(loseContextCount, 1, 'WEBGL_lose_context aufgerufen');
  checks++;

  console.log('test_table_3d_v0760: ' + checks + ' Prüfungen OK');
}

main().catch((err) => { console.error(err); process.exit(1); });
