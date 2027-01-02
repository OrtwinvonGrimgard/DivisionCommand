/**
 * Division Command – Echter 3D-Kartentisch (WebGL / Three.js).
 * Dritte Tischansicht neben Flach und 2,5D. Synchronisiert sich mit dem echten
 * Spiel-DOM ohne Spiellogik zu duplizieren und ohne verdeckte Karten zu verraten.
 */
(function (global) {
  'use strict';

  var LIMITS = {
    minYawDeg: -35,
    maxYawDeg: 35,
    minPitchDeg: 36,
    maxPitchDeg: 74,
    minDistance: 6.2,
    maxDistance: 19.8,
    minTargetX: -3.2,
    maxTargetX: 3.2,
    minTargetZ: -2.2,
    maxTargetZ: 3.2
  };

  var DEFAULT_CAM = {
    yawDeg: 0,
    pitchDeg: 48,
    distance: 16.5,
    targetX: 0,
    targetZ: -0.20
  };

  /* Zonen-Koordinaten auf der 13,4 × 9,4 Lagekarte (Weltkoordinaten) */
  var LAYOUT = {
    cardW: 0.90,
    cardH: 1.26,
    cardThick: 0.028,
    handW: 0.98,
    handH: 1.38,
    supportX0: -4.8,
    supportStep: 1.20,
    enemySupportZ: -4.28,
    enemyFrontZ: -2.55,
    enemyNmlZ: -1.14,
    myNmlZ: 0.54,
    myFrontZ: 1.92,
    mySupportZ: 3.48,
    handZ: 5.18,
    handY: 0.90,
    sectionX: { L: -3.65, C: 0, R: 3.65 },
    sectionSlotStep: 1.06,
    sectionHalfW: 1.62,
    sectionHalfD: 0.84,
    supportHalfW: 5.35,
    supportHalfD: 0.76,
    deckX: 6.08,
    doctrineX: -6.08
  };

  var CARD_BACK_SRC = 'assets/cards/thumbs/rueckseite-schwarz.png';

  /* ---------- Reine Kamera-Mathematik (direkt testbar) ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function clampOrbit(o) {
    return {
      yawDeg: clamp(Number(o.yawDeg) || 0, LIMITS.minYawDeg, LIMITS.maxYawDeg),
      pitchDeg: clamp(Number(o.pitchDeg) || DEFAULT_CAM.pitchDeg, LIMITS.minPitchDeg, LIMITS.maxPitchDeg),
      distance: clamp(Number(o.distance) || DEFAULT_CAM.distance, LIMITS.minDistance, LIMITS.maxDistance),
      targetX: clamp(Number(o.targetX) || 0, LIMITS.minTargetX, LIMITS.maxTargetX),
      targetZ: clamp(Number(o.targetZ) || 0, LIMITS.minTargetZ, LIMITS.maxTargetZ)
    };
  }

  function orbitToPosition(o) {
    var c = clampOrbit(o);
    var yaw = c.yawDeg * Math.PI / 180;
    var pitch = c.pitchDeg * Math.PI / 180;
    var horiz = Math.cos(pitch) * c.distance;
    return {
      x: c.targetX + Math.sin(yaw) * horiz,
      y: Math.sin(pitch) * c.distance,
      z: c.targetZ + Math.cos(yaw) * horiz,
      targetX: c.targetX,
      targetY: 0,
      targetZ: c.targetZ
    };
  }

  /* ---------- WebGL-Erkennung & Software-Fallback ---------- */
  var customWebGLDetector = null;
  function detectWebGL() {
    if (customWebGLDetector) return customWebGLDetector();
    if (typeof document === 'undefined' || !document.createElement) {
      return { supported: false, webgl2: false, software: false, renderer: '' };
    }
    var probe = document.createElement('canvas');
    var gl = null, webgl2 = false;
    try { gl = probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false }); if (gl) webgl2 = true; } catch (e) {}
    if (!gl) { try { gl = probe.getContext('webgl') || probe.getContext('experimental-webgl'); } catch (e) {} }
    if (!gl) return { supported: false, webgl2: false, software: false, renderer: '' };
    var rendererName = '';
    try {
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) rendererName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    } catch (e) {}
    var software = /SwiftShader|llvmpipe|Software|Mesa OffScreen|Microsoft Basic Render/i.test(rendererName);
    try {
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    } catch (e) {}
    return { supported: true, webgl2: webgl2, software: software, renderer: rendererName };
  }

  /* ---------- Three.js Lazy-Loader (Offline / Service Worker) ---------- */
  var threePromise = null;
  function resolveThreeUrl() {
    try {
      if (typeof document !== 'undefined' && document.baseURI) {
        return new URL('js/vendor/three.module.min.js', document.baseURI).href;
      }
    } catch (e) {}
    return './js/vendor/three.module.min.js';
  }
  function loadThree() {
    if (global.THREE) return Promise.resolve(global.THREE);
    if (!threePromise) {
      threePromise = import(resolveThreeUrl()).then(function (mod) {
        global.THREE = mod;
        return mod;
      }).catch(function (err) {
        threePromise = null;
        throw err;
      });
    }
    return threePromise;
  }


  /* ---------- Three.js Addons Lazy-Loader (nur im 3D-Modus) ---------- */
  var addonsPromise = null;
  function resolveAddonUrl(rel) {
    try {
      if (typeof document !== 'undefined' && document.baseURI) {
        return new URL('js/vendor/three-addons/' + rel, document.baseURI).href;
      }
    } catch (e) {}
    return './js/vendor/three-addons/' + rel;
  }
  function loadAddons() {
    if (addonsPromise) return addonsPromise;
    var list = [
      ['GLTFLoader', 'loaders/GLTFLoader.js'],
      ['RGBELoader', 'loaders/RGBELoader.js'],
      ['EffectComposer', 'postprocessing/EffectComposer.js'],
      ['RenderPass', 'postprocessing/RenderPass.js'],
      ['SSAOPass', 'postprocessing/SSAOPass.js'],
      ['UnrealBloomPass', 'postprocessing/UnrealBloomPass.js'],
      ['ShaderPass', 'postprocessing/ShaderPass.js'],
      ['OutputPass', 'postprocessing/OutputPass.js']
    ];
    addonsPromise = Promise.all(list.map(function (pair) {
      return import(resolveAddonUrl(pair[1])).then(function (m) {
        return [pair[0], m[pair[0]] || m.default || null];
      }).catch(function () { return [pair[0], null]; });
    })).then(function (entries) {
      var out = {};
      entries.forEach(function (e) { if (e[1]) out[e[0]] = e[1]; });
      return out;
    });
    return addonsPromise;
  }

  /* ---------- Zustand ---------- */
  var active = false;
  var mounting = false;
  var softwareMode = false;
  var mobileMode = false;
  var qualityTier = 'high';
  var addonsCache = {};
  var composer = null;
  /* Karten liegen auf Ebene 2 und werden nach dem Post-Processing noch einmal gezeichnet:
     SSAO, Bloom, Farbkorrektur und Korn veraendern sie dann nicht mehr. */
  var CARD_LAYER = 2;
  function renderSharpCards() {
    if (!renderer || !scene || !camera || !THREE) return;
    var prevMask = camera.layers.mask;
    var prevTone = renderer.toneMapping;
    var prevAuto = renderer.autoClear;
    var prevShadow = renderer.shadowMap ? renderer.shadowMap.autoUpdate : false;
    var prevBg = scene.background;
    try {
      /* Hintergrundfarbe wuerde sonst den Farbpuffer loeschen und das Gelaende uebermalen. */
      scene.background = null;
      camera.layers.set(CARD_LAYER);
      if (THREE.NoToneMapping != null) renderer.toneMapping = THREE.NoToneMapping;
      renderer.autoClear = false;
      if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
    } finally {
      scene.background = prevBg;
      camera.layers.mask = prevMask;
      renderer.toneMapping = prevTone;
      renderer.autoClear = prevAuto;
      if (renderer.shadowMap) renderer.shadowMap.autoUpdate = prevShadow;
    }
  }

  /* HTML-Karten: die echten 2D-Kartenelemente liegen perspektivisch ueber dem Canvas.
     Verdeckende Szenenteile werden je Karte per clip-path ausgeschnitten (Raycast-Raster). */
  /* HTML-Karten nur auf mittlerer/hoher Stufe; Software/niedrig nutzt den GL-Kartenpfad (renderSharpCards). */
  var htmlCardsActive = false;
  function htmlCardsWanted() { return qualityTier !== 'low'; }
  var htmlLayerEl = null;
  var htmlCameraEl = null;
  var htmlCardNodes = {};
  var _htmlMat = null;
  var HTML_CARD_PX = 512;

  function ensureHtmlLayer() {
    if (htmlLayerEl || !viewportEl) return;
    htmlLayerEl = document.createElement('div');
    htmlLayerEl.className = 'table3d-html-cards';
    htmlLayerEl.setAttribute('aria-hidden', 'true');
    htmlCameraEl = document.createElement('div');
    htmlCameraEl.className = 'table3d-html-camera';
    htmlLayerEl.appendChild(htmlCameraEl);
    viewportEl.insertBefore(htmlLayerEl, canvasEl);
  }

  function stripCloneIds(root) {
    if (root.removeAttribute) root.removeAttribute('id');
    var all = root.querySelectorAll ? root.querySelectorAll('[id]') : [];
    for (var i = 0; i < all.length; i++) all[i].removeAttribute('id');
    var focus = root.querySelectorAll ? root.querySelectorAll('[tabindex]') : [];
    for (var j = 0; j < focus.length; j++) focus[j].removeAttribute('tabindex');
  }

  function buildHtmlCard(cm) {
    var src = cm.domEl;
    var wrap = document.createElement('div');
    wrap.className = 'table3d-html-card';
    var hiddenEnemy = !!(cm.facedown && !cm.mine);
    if (src && !hiddenEnemy && typeof src.cloneNode === 'function') {
      var clone = src.cloneNode(true);
      stripCloneIds(clone);
      clone.classList.add('table3d-html-clone');
      if (clone.classList.contains('doctrine-card')) {
        var motif = clone.querySelector('.table-motif');
        if (motif) motif.style.setProperty('display', 'block', 'important');
      }
      if (cm.kind === 'hand') clone.classList.add('table3d-html-hand');
      else clone.classList.add('table3d-html-slot');
      wrap.appendChild(clone);
    } else if (src && hiddenEnemy) {
      var back = document.createElement('div');
      back.className = 'table3d-html-back';
      wrap.appendChild(back);
    } else {
      var img = document.createElement('img');
      img.className = 'table3d-html-face';
      img.alt = '';
      img.src = CARD_BACK_SRC;
      wrap.appendChild(img);
    }
    if (cm.facedown && cm.mine && cm.kind !== 'hand') {
      /* eigene verdeckte Karte: Rueckseite zeigen, falls das Slot-DOM die Vorderseite enthaelt */
    }
    htmlCameraEl.appendChild(wrap);
    return wrap;
  }

  function syncHtmlCards() {
    htmlCardsActive = htmlCardsWanted();
    if (!htmlCardsActive) {
      if (htmlLayerEl) htmlLayerEl.style.display = 'none';
      htmlCardNodes = {};
      if (htmlCameraEl) htmlCameraEl.innerHTML = '';
      return;
    }
    ensureHtmlLayer();
    if (htmlLayerEl) htmlLayerEl.style.display = '';
    if (!htmlCameraEl) return;
    htmlCameraEl.innerHTML = '';
    htmlCardNodes = {};
    Object.keys(cardMeshes).forEach(function (k) {
      var cm = cardMeshes[k];
      if (cm.kind === 'pile') return;
      var node = buildHtmlCard(cm);
      node.setAttribute('data-key', k);
      htmlCardNodes[k] = node;
    });
  }

  function objectCssMat(m) {
    var e = m.elements;
    function n(v) { return Math.abs(v) < 1e-10 ? 0 : v; }
    return 'matrix3d(' +
      n(e[0]) + ',' + n(e[1]) + ',' + n(e[2]) + ',' + n(e[3]) + ',' +
      n(-e[4]) + ',' + n(-e[5]) + ',' + n(-e[6]) + ',' + n(-e[7]) + ',' +
      n(e[8]) + ',' + n(e[9]) + ',' + n(e[10]) + ',' + n(e[11]) + ',' +
      n(e[12]) + ',' + n(e[13]) + ',' + n(e[14]) + ',' + n(e[15]) + ')';
  }

  function cssMat(m, cam) {
    var e = m.elements;
    function n(v) { return Math.abs(v) < 1e-10 ? 0 : v; }
    var out = 'matrix3d(' +
      n(e[0]) + ',' + n(-e[1]) + ',' + n(e[2]) + ',' + n(e[3]) + ',' +
      n(e[4]) + ',' + n(-e[5]) + ',' + n(e[6]) + ',' + n(e[7]) + ',' +
      n(e[8]) + ',' + n(-e[9]) + ',' + n(e[10]) + ',' + n(e[11]) + ',' +
      n(e[12]) + ',' + n(-e[13]) + ',' + n(e[14]) + ',' + n(e[15]) + ')';
    return out;
  }


  /* ---------- Verdeckung der HTML-Karten ---------- */
  var occRay = null;
  var occTargets = null;
  var occTargetsAge = -1000;
  var occFrame = 0;
  var OCC_COLS = 6;
  var OCC_ROWS = 8;
  function getOccluderTargets() {
    if (occTargets && (occFrame - occTargetsAge) < 30) return occTargets;
    var list = [];
    var cardSet = {};
    Object.keys(cardMeshes).forEach(function (k) { if (cardMeshes[k].mesh) cardSet[cardMeshes[k].mesh.id] = true; });
    scene.traverse(function (obj) {
      if (!obj || !obj.isMesh) return;
      if (cardSet[obj.id]) return;
      for (var anc = obj; anc; anc = anc.parent) { if (!anc.visible) return; }
      var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      var skip = mats.length > 0;
      for (var mi = 0; mi < mats.length; mi++) {
        var m = mats[mi];
        if (!m || !(m.transparent && m.depthWrite === false)) { skip = false; break; }
      }
      if (skip) return;
      list.push(obj);
    });
    occTargets = list;
    occTargetsAge = occFrame;
    return list;
  }

  function occNewBox() { return [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; }
  function occAddBox(b, c) {
    if (c[0] < b[0]) b[0] = c[0];
    if (c[1] < b[1]) b[1] = c[1];
    if (c[2] < b[2]) b[2] = c[2];
    if (c[3] > b[3]) b[3] = c[3];
    if (c[4] > b[4]) b[4] = c[4];
    if (c[5] > b[5]) b[5] = c[5];
  }
  function occBuildTree(items, leafSize) {
    if (!items.length) return null;
    var b = occNewBox();
    for (var i = 0; i < items.length; i++) occAddBox(b, items[i].b);
    if (items.length <= leafSize) return { b: b, items: items };
    var axis = 0;
    if (b[4] - b[1] > b[3] - b[0]) axis = 1;
    if (b[5] - b[2] > b[axis + 3] - b[axis]) axis = 2;
    items.sort(function (p, q) { return (p.b[axis] + p.b[axis + 3]) - (q.b[axis] + q.b[axis + 3]); });
    var mid = items.length >> 1;
    return { b: b, l: occBuildTree(items.slice(0, mid), leafSize), r: occBuildTree(items.slice(mid), leafSize) };
  }
  function occTreeBoxHit(b, o, d, far) {
    var lo = 0, hi = far, t1, t2, t;
    if (d.x === 0) { if (o.x < b[0] || o.x > b[3]) return false; }
    else {
      t1 = (b[0] - o.x) / d.x; t2 = (b[3] - o.x) / d.x;
      if (t1 > t2) { t = t1; t1 = t2; t2 = t; }
      if (t1 > lo) lo = t1;
      if (t2 < hi) hi = t2;
      if (lo > hi) return false;
    }
    if (d.y === 0) { if (o.y < b[1] || o.y > b[4]) return false; }
    else {
      t1 = (b[1] - o.y) / d.y; t2 = (b[4] - o.y) / d.y;
      if (t1 > t2) { t = t1; t1 = t2; t2 = t; }
      if (t1 > lo) lo = t1;
      if (t2 < hi) hi = t2;
      if (lo > hi) return false;
    }
    if (d.z === 0) { if (o.z < b[2] || o.z > b[5]) return false; }
    else {
      t1 = (b[2] - o.z) / d.z; t2 = (b[5] - o.z) / d.z;
      if (t1 > t2) { t = t1; t1 = t2; t2 = t; }
      if (t1 > lo) lo = t1;
      if (t2 < hi) hi = t2;
      if (lo > hi) return false;
    }
    return true;
  }
  function occTransformBox(box, matrix) {
    var tmp = box.clone().applyMatrix4(matrix);
    if (tmp.isEmpty()) return [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity];
    var e = 0.001;
    return [tmp.min.x - e, tmp.min.y - e, tmp.min.z - e, tmp.max.x + e, tmp.max.y + e, tmp.max.z + e];
  }
  var occAccelCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var occAccelTargets = null;
  var occAccelTree = null;
  var occAccelAge = -1000;

  function occObjectEntry(o) {
    var g = o.geometry;
    var fallback = { o: o, b: [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity] };
    if (!occAccelCache || !g || !g.attributes || !g.attributes.position) return fallback;
    var pos = g.attributes.position;
    var isInst = !!o.isInstancedMesh;
    var standard = isInst ? o.raycast === THREE.InstancedMesh.prototype.raycast : o.raycast === THREE.Mesh.prototype.raycast;
    if (!standard || o.isSkinnedMesh || o.morphTargetInfluences) return fallback;
    try {
      if (!g.boundingBox) g.computeBoundingBox();
      if (!g.boundingBox || g.boundingBox.isEmpty()) return fallback;
      var m = o.matrixWorld.elements;
      var signature = m.join(',') + '|' + g.uuid + '|' + pos.version + '|' + (g.index ? g.index.version : '') + '|' +
        (isInst ? o.instanceMatrix.version + '|' + o.count : '') + '|' + g.drawRange.start + ',' + g.drawRange.count;
      var cached = occAccelCache.get(o);
      if (cached && cached.signature === signature) return cached;
      var entry = { o: o, signature: signature };
      if (isInst) {
        var instances = [];
        var union = occNewBox();
        var im = new THREE.Matrix4();
        for (var i = 0; i < o.count; i++) {
          o.getMatrixAt(i, im);
          im.premultiply(o.matrixWorld);
          var ib = occTransformBox(g.boundingBox, im);
          instances.push({ b: ib, instance: i, matrix: im.clone() });
          occAddBox(union, ib);
        }
        entry.b = instances.length ? union : [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
        if (!instances.length) entry.b = [1e20, 1e20, 1e20, 1e20, 1e20, 1e20];
        entry.instances = occBuildTree(instances, 8);
        entry.proxy = new THREE.Mesh(g, o.material);
        entry.proxy.matrixWorldAutoUpdate = false;
      } else {
        entry.b = occTransformBox(g.boundingBox, o.matrixWorld);
        var count = g.index ? g.index.count : pos.count;
        if (o.name === 'terrain' && count > 3000 && !Array.isArray(o.material) &&
            g.drawRange.start === 0 && g.drawRange.count >= count) {
          var tris = [];
          var indices = g.index ? g.index.array : null;
          for (var ti = 0; ti + 2 < count; ti += 3) {
            var a = indices ? indices[ti] : ti, b = indices ? indices[ti + 1] : ti + 1, c = indices ? indices[ti + 2] : ti + 2;
            tris.push({
              a: a, v1: b, v2: c,
              b: [
                Math.min(pos.getX(a), pos.getX(b), pos.getX(c)),
                Math.min(pos.getY(a), pos.getY(b), pos.getY(c)),
                Math.min(pos.getZ(a), pos.getZ(b), pos.getZ(c)),
                Math.max(pos.getX(a), pos.getX(b), pos.getX(c)),
                Math.max(pos.getY(a), pos.getY(b), pos.getY(c)),
                Math.max(pos.getZ(a), pos.getZ(b), pos.getZ(c))
              ]
            });
          }
          entry.triangles = occBuildTree(tris, 12);
          entry.inverse = new THREE.Matrix4().copy(o.matrixWorld).invert();
        }
      }
      occAccelCache.set(o, entry);
      return entry;
    } catch (err) {
      return fallback;
    }
  }

  var occCheckedFrame = -1;
  function occCurrentTree() {
    var targets = getOccluderTargets();
    if (occAccelTree && occAccelTargets === targets && occCheckedFrame === occFrame) return occAccelTree;
    occCheckedFrame = occFrame;
    if (occAccelTree && occAccelTargets === targets && occFrame - occAccelAge < 30) {
      // Rebuild only entries whose transform or geometry changed.
      var changed = false;
      var entries = occAccelTree.entries;
      for (var i = 0; i < entries.length; i++) {
        var old = entries[i], o = old.o;
        if (!old.signature) continue;
        var g = o.geometry, pos = g && g.attributes && g.attributes.position;
        if (!pos) { changed = true; break; }
        var sig = o.matrixWorld.elements.join(',') + '|' + g.uuid + '|' + pos.version + '|' + (g.index ? g.index.version : '') + '|' +
          (o.isInstancedMesh ? o.instanceMatrix.version + '|' + o.count : '') + '|' + g.drawRange.start + ',' + g.drawRange.count;
        if (sig !== old.signature) { changed = true; break; }
      }
      if (!changed) return occAccelTree;
      entries = targets.map(occObjectEntry);
      occAccelTree = occBuildTree(entries, 8);
      if (occAccelTree) occAccelTree.entries = entries;
      occAccelAge = occFrame;
      return occAccelTree;
    }
    var list = targets.map(occObjectEntry);
    occAccelTree = occBuildTree(list, 8);
    if (occAccelTree) occAccelTree.entries = list;
    occAccelTargets = targets;
    occAccelAge = occFrame;
    return occAccelTree;
  }

  var occScratch = null;
  function occTerrainHit(entry) {
    var o = entry.o, g = o.geometry, pos = g.attributes.position;
    if (!occScratch) occScratch = {
      ray: new THREE.Ray(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(),
      hit: new THREE.Vector3(), world: new THREE.Vector3()
    };
    var s = occScratch;
    s.ray.copy(occRay.ray).applyMatrix4(entry.inverse);
    var mat = o.material;
    function visit(n) {
      if (!n || !occTreeBoxHit(n.b, s.ray.origin, s.ray.direction, Infinity)) return false;
      if (n.items) {
        for (var i = 0; i < n.items.length; i++) {
          var t = n.items[i];
          s.a.fromBufferAttribute(pos, t.a);
          s.b.fromBufferAttribute(pos, t.v1);
          s.c.fromBufferAttribute(pos, t.v2);
          var hit;
          if (mat.side === THREE.BackSide) hit = s.ray.intersectTriangle(s.c, s.b, s.a, true, s.hit);
          else hit = s.ray.intersectTriangle(s.a, s.b, s.c, mat.side === THREE.FrontSide, s.hit);
          if (hit) {
            s.world.copy(hit).applyMatrix4(o.matrixWorld);
            var dist = occRay.ray.origin.distanceTo(s.world);
            if (dist >= occRay.near && dist <= occRay.far) return true;
          }
        }
        return false;
      }
      return visit(n.l) || visit(n.r);
    }
    return visit(entry.triangles);
  }

  function occFastBlocked(root) {
    var origin = occRay.ray.origin, dir = occRay.ray.direction, far = occRay.far + 0.002;
    function testEntry(e) {
      var o = e.o;
      if (o.userData && o.userData.kind === 'hand') return false;
      if (!o.layers.test(occRay.layers)) return false;
      if (!occTreeBoxHit(e.b, origin, dir, far)) return false;
      if (e.triangles) return occTerrainHit(e);
      if (e.instances || (o.isInstancedMesh && e.proxy)) {
        if (!e.instances) return false;
        var proxy = e.proxy;
        proxy.geometry = o.geometry;
        proxy.material = o.material;
        proxy.layers.mask = o.layers.mask;
        function visitInst(n) {
          if (!n || !occTreeBoxHit(n.b, origin, dir, far)) return false;
          if (n.items) {
            for (var i = 0; i < n.items.length; i++) {
              var item = n.items[i];
              if (!occTreeBoxHit(item.b, origin, dir, far)) continue;
              proxy.matrixWorld.copy(item.matrix);
              if (occRay.intersectObject(proxy, false).length) return true;
            }
            return false;
          }
          return visitInst(n.l) || visitInst(n.r);
        }
        return visitInst(e.instances);
      }
      return occRay.intersectObject(o, false).length > 0;
    }
    function visit(n) {
      if (!n || !occTreeBoxHit(n.b, origin, dir, far)) return false;
      if (n.items) {
        for (var i = 0; i < n.items.length; i++) if (testEntry(n.items[i])) return true;
        return false;
      }
      return visit(n.l) || visit(n.r);
    }
    return visit(root);
  }

  function cardPointOccluded(lx, lz, topY, mesh, camPos, tmp) {
    tmp.set(lx, topY, lz).applyMatrix4(mesh.matrixWorld);
    var dir = tmp.clone().sub(camPos);
    var dist = dir.length();
    if (dist < 0.05) return false;
    dir.divideScalar(dist);
    occRay.set(camPos, dir);
    occRay.near = 0;
    occRay.far = dist - 0.012;
    return occFastBlocked(occCurrentTree());
  }

  function updateCardOcclusion(cm, el, worldW, worldH, pxH) {
    if (!occRay) occRay = new THREE.Raycaster();
    var camPos = camera.position;
    var tmp = new THREE.Vector3();
    var hw = worldW * 0.5, hh = worldH * 0.5;
    var topY = LAYOUT.cardThick * 0.5 + 0.004;
    var probe = [[0, 0], [-0.98, -0.98], [0.98, -0.98], [-0.98, 0.98], [0.98, 0.98], [0, -0.98], [0, 0.98], [-0.98, 0], [0.98, 0]];
    var blocked = 0;
    for (var pi = 0; pi < probe.length; pi++) {
      if (cardPointOccluded(probe[pi][0] * hw, probe[pi][1] * hh, topY, cm.mesh, camPos, tmp)) blocked++;
    }
    if (blocked === 0) {
      if (el.style.clipPath) el.style.clipPath = '';
      el.style.visibility = '';
      return;
    }
    if (blocked === probe.length) {
      el.style.visibility = 'hidden';
      return;
    }
    el.style.visibility = '';
    var d = '';
    var cw = HTML_CARD_PX / OCC_COLS, ch = pxH / OCC_ROWS;
    for (var r = 0; r < OCC_ROWS; r++) {
      for (var c = 0; c < OCC_COLS; c++) {
        var u = (c + 0.5) / OCC_COLS, v = (r + 0.5) / OCC_ROWS;
        var lx = (u - 0.5) * worldW;
        var lz = (v - 0.5) * worldH;
        if (cardPointOccluded(lx, lz, topY, cm.mesh, camPos, tmp)) continue;
        var x0 = (c * cw - 0.6).toFixed(1), y0 = (r * ch - 0.6).toFixed(1);
        var x1 = ((c + 1) * cw + 0.6).toFixed(1), y1 = ((r + 1) * ch + 0.6).toFixed(1);
        d += 'M' + x0 + ' ' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z';
      }
    }
    if (!d) { el.style.visibility = 'hidden'; return; }
    el.style.clipPath = "path('" + d + "')";
  }

  function updateHtmlCards() {
    if (!htmlCardsActive || !htmlCameraEl || !camera || !viewportEl || !THREE) return;
    var w = viewportEl.clientWidth || 1280;
    var h = viewportEl.clientHeight || 720;
    htmlLayerEl.style.width = w + 'px';
    htmlLayerEl.style.height = h + 'px';
    htmlCameraEl.style.width = w + 'px';
    htmlCameraEl.style.height = h + 'px';
    camera.updateMatrixWorld();
    var fov = camera.projectionMatrix.elements[5] * (h / 2);
    htmlCameraEl.style.transform = 'perspective(' + fov + 'px) translateZ(' + fov + 'px)' + cssMat(camera.matrixWorldInverse) + ' translate(' + (w / 2) + 'px,' + (h / 2) + 'px)';
    if (!_htmlMat) _htmlMat = new THREE.Matrix4();
    var face = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    var lift = new THREE.Matrix4();
    Object.keys(htmlCardNodes).forEach(function (k) {
      var cm = cardMeshes[k];
      var el = htmlCardNodes[k];
      if (!cm || !el) { if (el) el.style.display = 'none'; return; }
      el.style.display = '';
      cm.mesh.updateMatrixWorld();
      var worldW = (cm.kind === 'hand') ? LAYOUT.handW : ((cm.kind === 'nml') ? LAYOUT.cardW * 0.72 : LAYOUT.cardW);
      var worldH = (cm.kind === 'hand') ? LAYOUT.handH : ((cm.kind === 'nml') ? LAYOUT.cardW * 0.72 : LAYOUT.cardH);
      var pxH = HTML_CARD_PX * (worldH / worldW);
      el.style.width = HTML_CARD_PX + 'px';
      el.style.height = pxH + 'px';
      var sx = worldW / HTML_CARD_PX;
      var sy = worldH / pxH;
      lift.makeTranslation(0, LAYOUT.cardThick * 0.5 + 0.0015, 0);
      _htmlMat.copy(cm.mesh.matrixWorld).multiply(lift).multiply(face);
      _htmlMat.scale(new THREE.Vector3(sx, sy, 1));
      el.style.transform = 'translate(-50%,-50%)' + objectCssMat(_htmlMat);
      if (cm.mesh.visible === false) { el.style.visibility = 'hidden'; return; }
      updateCardOcclusion(cm, el, worldW, worldH, pxH);
    });
    occFrame++;
  }

  var cinemaPass = null;
  var loaderEl = null;
  var assetsReady = false;
  var fpsSamples = [];
  var lastFps = 0;
  var contactShadowTex = null;
  var THREE = null;
  var viewportEl = null;
  var canvasEl = null;
  var hoverPillEl = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var envHandle = null;
  var boardGroup = null;
  var raycaster = null;

  var camCurrent = clampOrbit(DEFAULT_CAM);
  var camTarget = clampOrbit(DEFAULT_CAM);
  var rafId = 0;
  var lastFrameMs = 0;
  var startMs = 0;
  var pausedHidden = false;

  /* Pools & Caches */
  var cardMeshes = {};          // key -> { mesh, basePos, baseRotX, baseRotY, baseRotZ, targetLift, curLift, kind, domEl, uid, facedown, mine, sig }
  var interactables = [];       // Mesh[] für Raycasting
  var slotMeshes = [];          // Klickbare leere Slots / Abschnitte
  var sectionBounds = {};       // 'enemy:L' | 'my:C' | 'enemy:support' | 'my:support' -> { cx, cz, halfW, halfD }
  var texCache = {};            // sig -> THREE.CanvasTexture
  var imgCache = {};            // src -> HTMLImageElement
  var backTex = null;
  var sharedCardGeo = null;
  var sharedHandGeo = null;
  var sharedSlotGeo = null;
  var sharedNmlGeo = null;

  /* Interaktion */
  var hoveredKey = null;
  var pointerState = null;      // { id, startX, startY, lastX, lastY, draggingCam, draggingHandKey, moved }
  var activeTouches = {};       // pointerId -> { x, y }
  var pinchStartDist = 0;
  var pinchStartZoom = 0;
  var keysHeld = {};
  var listeners = [];

  function nowMs() { return (global.performance && performance.now) ? performance.now() : Date.now(); }
  function reducedMotion() {
    try { return !!(global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function isMobileViewport() {
    return typeof window !== 'undefined' && (window.innerWidth <= 820 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 960));
  }
  function isTyping(t) {
    if (!t || !t.closest) return false;
    if (t.isContentEditable) return true;
    return !!t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
  }
  function modalOpen() {
    if (typeof document === 'undefined') return false;
    var ids = ['overlay', 'inspect', 'ingame-opts', 'playtest-panel'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && (el.style.display === 'flex' || el.style.display === 'block')) return true;
    }
    return !!document.getElementById('dc-end-screen');
  }

  function addEv(target, type, fn, opts) {
    if (!target || !target.addEventListener) return;
    target.addEventListener(type, fn, opts);
    listeners.push({ target: target, type: type, fn: fn, opts: opts });
  }
  function clearListeners() {
    for (var i = 0; i < listeners.length; i++) {
      var l = listeners[i];
      try { l.target.removeEventListener(l.type, l.fn, l.opts); } catch (e) {}
    }
    listeners = [];
  }

  /* ---------- Karten-Texturen (Komposit aus Thumb + Live-Werten) ---------- */
  function loadImageCached(src, onLoad) {
    if (!src || typeof Image === 'undefined') return null;
    if (imgCache[src]) {
      if (imgCache[src].complete && imgCache[src].naturalWidth > 0) return imgCache[src];
      if (onLoad) imgCache[src]._cbs.push(onLoad);
      return null;
    }
    var img = new Image();
    img._cbs = onLoad ? [onLoad] : [];
    img.onload = function () {
      var cbs = img._cbs.slice();
      img._cbs = [];
      cbs.forEach(function (cb) { try { cb(img); } catch (e) {} });
    };
    img.onerror = function () { img._cbs = []; };
    img.src = src;
    imgCache[src] = img;
    return null;
  }

  function drawCardCanvas(canvas, info, img) {
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    if (info.facedown && !info.mine) {
      /* Verdeckte gegnerische Karte: ausschließlich neutrale Rückseite, keinerlei Infos! */
      ctx.fillStyle = '#181412';
      ctx.fillRect(0, 0, w, h);
      if (img && img.naturalWidth > 0) {
        ctx.drawImage(img, 0, 0, w, h);
      } else {
        ctx.strokeStyle = '#9b7b3e';
        ctx.lineWidth = Math.max(3, w * 0.03);
        ctx.strokeRect(w * 0.07, h * 0.05, w * 0.86, h * 0.90);
        ctx.fillStyle = '#8b6d34';
        ctx.font = 'bold ' + Math.round(w * 0.12) + 'px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('DC', w * 0.5, h * 0.54);
      }
      return;
    }

    ctx.fillStyle = '#241c15';
    ctx.fillRect(0, 0, w, h);
    if (img && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#33271d';
      ctx.fillRect(w * 0.05, h * 0.05, w * 0.90, h * 0.90);
      if (info.name) {
        ctx.fillStyle = '#ebd7b0';
        ctx.font = 'bold ' + Math.round(w * 0.09) + 'px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(info.name.slice(0, 18), w * 0.5, h * 0.45);
      }
    }

    /* Live-Status-Overlays (Erschöpft, Eingegraben, Verdeckt-Eigen, Auswahl) */
    if (info.exhausted) {
      ctx.fillStyle = 'rgba(12, 10, 10, 0.36)';
      ctx.fillRect(0, 0, w, h);
    }
    if (info.statsText) {
      var barH = Math.round(h * 0.14);
      ctx.fillStyle = 'rgba(16, 11, 8, 0.82)';
      ctx.fillRect(0, h - barH, w, barH);
      ctx.fillStyle = '#f6dfaa';
      ctx.font = 'bold ' + Math.round(barH * 0.56) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.statsText.slice(0, 22), w * 0.5, h - Math.round(barH * 0.28));
    }
    if (info.digIn) {
      ctx.fillStyle = 'rgba(72, 110, 62, 0.88)';
      ctx.fillRect(w * 0.06, h * 0.04, w * 0.44, h * 0.09);
      ctx.fillStyle = '#eef7e6';
      ctx.font = 'bold ' + Math.round(h * 0.052) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EINGEGR.', w * 0.28, h * 0.102);
    }
    if (info.facedown && info.mine) {
      ctx.fillStyle = 'rgba(32, 24, 18, 0.82)';
      ctx.fillRect(w * 0.52, h * 0.04, w * 0.42, h * 0.09);
      ctx.fillStyle = '#e7c67b';
      ctx.font = 'bold ' + Math.round(h * 0.052) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VERDECKT', w * 0.73, h * 0.102);
    }
    if (info.picked || info.targetable) {
      ctx.strokeStyle = info.picked ? '#ffcf5c' : '#ff684a';
      ctx.lineWidth = Math.max(4, w * 0.04);
      ctx.strokeRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96);
    }
  }

  function getCardTexture(info) {
    /* Sicherheitsregel: verdeckte gegnerische Karte bekommt immer denselben neutralen Schlüssel */
    var isHiddenEnemy = !!(info.facedown && !info.mine);
    var sig = isHiddenEnemy
      ? 'BACK_ONLY'
      : [info.imgSrc || '', info.name || '', info.statsText || '', info.exhausted ? 1 : 0, info.digIn ? 1 : 0, info.picked ? 1 : 0, info.targetable ? 1 : 0, info.facedown ? 1 : 0].join('|');

    if (texCache[sig]) return texCache[sig];

    /* Volle Vorderseite (1024 x 1428) in hoher Aufloesung, damit die 3D-Karte so scharf wie die 2D-Karte ist. */
    var cw = (softwareMode || qualityTier === 'low') ? 512 : (qualityTier === 'medium' ? 768 : 1024);
    var ch = Math.round(cw * 1428 / 1024);
    sig += '|r' + cw;
    var c = (typeof document !== 'undefined' && document.createElement) ? document.createElement('canvas') : null;
    if (!c) return null;
    c.width = cw; c.height = ch;

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    texCache[sig] = tex;

    var srcToLoad = isHiddenEnemy ? CARD_BACK_SRC : (info.imgSrc || CARD_BACK_SRC);
    var loaded = loadImageCached(srcToLoad, function (img) {
      drawCardCanvas(c, info, img);
      tex.needsUpdate = true;
    });
    drawCardCanvas(c, info, loaded);
    tex.needsUpdate = true;
    return tex;
  }

  function getBackTexture() {
    if (backTex) return backTex;
    backTex = getCardTexture({ facedown: true, mine: false });
    return backTex;
  }

  /* ---------- DOM-Daten sicher auslesen (ohne Hidden-Info-Leak) ---------- */
  function readCardDomInfo(el, mine, zone) {
    var facedown = el.classList.contains('facedown');
    var uid = el.getAttribute('data-uid') || el.getAttribute('data-id') || '';
    var picked = el.classList.contains('picked') || el.classList.contains('selected') || el.classList.contains('armed');
    var targetable = el.classList.contains('targetable') || el.classList.contains('can-target') || el.classList.contains('valid-target');
    var exhausted = el.classList.contains('exhausted');
    var digIn = el.classList.contains('dig-in');

    if (facedown && !mine) {
      /* Strikter Schutz: keinerlei Name, Bild-URL oder Werte aus dem DOM übernehmen */
      return {
        uid: uid,
        mine: false,
        facedown: true,
        zone: zone,
        imgSrc: CARD_BACK_SRC,
        name: '',
        statsText: '',
        picked: picked,
        targetable: targetable,
        exhausted: exhausted,
        digIn: digIn
      };
    }

    /* Brett-Slots enthalten zuerst das Motiv (img.table-art, Ausschnitt) und danach die ganze
       Kartenvorderseite (img.slot-face-img). Fuer die 3D-Karte immer die ganze Vorderseite nehmen. */
    var imgEl = el.querySelector('img.slot-face-img') || el.querySelector('.slot-face img') || el.querySelector('img:not(.table-art)') || el.querySelector('img');
    var imgSrc = imgEl ? (imgEl.getAttribute('src') || '') : '';
    var nameEl = el.querySelector('.unit-name, .dn, .card-name');
    var statsEl = el.querySelector('.unit-stats, .card-stats');
    return {
      uid: uid,
      mine: mine,
      facedown: facedown,
      zone: zone,
      imgSrc: imgSrc || CARD_BACK_SRC,
      name: nameEl ? String(nameEl.textContent || '').trim() : '',
      statsText: statsEl ? String(statsEl.textContent || '').replace(/\s+/g, ' ').trim() : '',
      picked: picked,
      targetable: targetable,
      exhausted: exhausted,
      digIn: digIn
    };
  }

  /* ---------- Zonen-Grenzen für 3D-Effekt-Verankerung ---------- */
  function initSectionBounds() {
    var frontHalfW = Math.abs(LAYOUT.sectionX.R) + LAYOUT.sectionHalfW;
    ['L', 'C', 'R'].forEach(function (sec) {
      sectionBounds['enemy:' + sec] = { cx: LAYOUT.sectionX[sec], cz: LAYOUT.enemyFrontZ, halfW: LAYOUT.sectionHalfW, halfD: LAYOUT.sectionHalfD };
      sectionBounds['my:' + sec] = { cx: LAYOUT.sectionX[sec], cz: LAYOUT.myFrontZ, halfW: LAYOUT.sectionHalfW, halfD: LAYOUT.sectionHalfD };
    });
    sectionBounds['enemy:front'] = { cx: 0, cz: LAYOUT.enemyFrontZ, halfW: frontHalfW, halfD: LAYOUT.sectionHalfD };
    sectionBounds['my:front'] = { cx: 0, cz: LAYOUT.myFrontZ, halfW: frontHalfW, halfD: LAYOUT.sectionHalfD };
    sectionBounds['enemy:support'] = { cx: 0, cz: LAYOUT.enemySupportZ, halfW: LAYOUT.supportHalfW, halfD: LAYOUT.supportHalfD };
    sectionBounds['my:support'] = { cx: 0, cz: LAYOUT.mySupportZ, halfW: LAYOUT.supportHalfW, halfD: LAYOUT.supportHalfD };
    sectionBounds['enemy:zone'] = {
      cx: 0,
      cz: (LAYOUT.enemyFrontZ + LAYOUT.enemySupportZ) * 0.5,
      halfW: Math.max(frontHalfW, LAYOUT.supportHalfW),
      halfD: Math.abs(LAYOUT.enemyFrontZ - LAYOUT.enemySupportZ) * 0.5 + LAYOUT.sectionHalfD * 0.7
    };
    sectionBounds['my:zone'] = {
      cx: 0,
      cz: (LAYOUT.myFrontZ + LAYOUT.mySupportZ) * 0.5,
      halfW: Math.max(frontHalfW, LAYOUT.supportHalfW),
      halfD: Math.abs(LAYOUT.mySupportZ - LAYOUT.myFrontZ) * 0.5 + LAYOUT.sectionHalfD * 0.7
    };
    sectionBounds['enemy:nml'] = { cx: 0, cz: LAYOUT.enemyNmlZ, halfW: frontHalfW, halfD: 0.55 };
    sectionBounds['my:nml'] = { cx: 0, cz: LAYOUT.myNmlZ, halfW: frontHalfW, halfD: 0.55 };
    sectionBounds['global'] = { cx: 0, cz: 0, halfW: 5.8, halfD: 4.2 };
  }

  function clearBoardMeshes() {
    if (!boardGroup) return;
    while (boardGroup.children.length > 0) {
      var ch = boardGroup.children[0];
      boardGroup.remove(ch);
      if (ch.material) {
        if (Array.isArray(ch.material)) ch.material.forEach(function (m) { try { m.dispose(); } catch (e) {} });
        else try { ch.material.dispose(); } catch (e) {}
      }
      if (ch.userData && ch.userData.ownGeo && ch.geometry) {
        try { ch.geometry.dispose(); } catch (e) {}
      }
    }
    cardMeshes = {};
    slotMeshes = [];
    interactables = [];
  }

  function getContactShadowTexture() {
    if (contactShadowTex || !THREE || typeof document === 'undefined') return contactShadowTex;
    var c = document.createElement('canvas');
    c.width = 64; c.height = 96;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    var g = ctx.createRadialGradient(32, 48, 8, 32, 48, 34);
    g.addColorStop(0, 'rgba(6, 3, 1, 0.68)');
    g.addColorStop(0.62, 'rgba(8, 4, 2, 0.36)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 96);
    contactShadowTex = new THREE.CanvasTexture(c);
    return contactShadowTex;
  }

  function hashJitter(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1000) / 1000 - 0.5;
  }

  function groundY(x, z) {
    return (envHandle && envHandle.getHeightAt) ? envHandle.getHeightAt(x, z) : 0;
  }
  function resolveTimeOfDay(pref, seed) {
    if (pref === 'night') return 'night';
    if (pref === 'auto') return ((Number(seed) || 1944) % 2 === 1) ? 'night' : 'day';
    return 'day';
  }
  function readTimeOfDayPref() {
    try {
      var o = JSON.parse(localStorage.getItem('dc_settings') || '{}') || {};
      return o.timeOfDay || 'day';
    } catch (e) { return 'day'; }
  }
  function setTerrainConfig(cfg) {
    if (envHandle && envHandle.setTerrainConfig) {
      var res = envHandle.setTerrainConfig(cfg);
      if (active) syncBoard();
      return res;
    }
    return null;
  }
  function getTerrainConfig() {
    return (envHandle && envHandle.getTerrainConfig) ? envHandle.getTerrainConfig() : null;
  }
  function setTimeOfDay(mode) {
    var resolved = resolveTimeOfDay(mode, (getTerrainConfig() && getTerrainConfig().seed) || 1944);
    if (envHandle && envHandle.setTimeOfDay) return envHandle.setTimeOfDay(resolved);
    return resolved;
  }
  function getTimeOfDay() {
    return (envHandle && envHandle.getTimeOfDay) ? envHandle.getTimeOfDay() : 'day';
  }

  function createCardMesh(key, info, geo, pos, rot, domEl, meta) {
    var topTex = getCardTexture(info);
    var botTex = getBackTexture();
    var isPicked = !!info.picked;
    var isTarget = !!info.targetable;
    var edgeColor = isPicked ? 0xf5c85b : (isTarget ? 0xe85d3f : 0x352518);
    var edgeEmissive = isPicked ? 0xd99b26 : (isTarget ? 0xb8351e : 0x000000);
    var edgeMat = new THREE.MeshStandardMaterial({
      color: edgeColor,
      emissive: edgeEmissive,
      emissiveIntensity: (isPicked || isTarget) ? 0.85 : 0.0,
      roughness: (isPicked || isTarget) ? 0.28 : 0.62,
      metalness: (isPicked || isTarget) ? 0.78 : 0.14
    });
    /* Unbeleuchtet: Kartenvorderseite zeigt die Originalfarben, ohne Licht, Schatten und ACES-Verschiebung. */
    var topMat = new THREE.MeshBasicMaterial({ map: topTex || null, color: 0xffffff, toneMapped: false });
    var botMat = new THREE.MeshBasicMaterial({ map: botTex || null, color: 0xffffff, toneMapped: false });
    /* BoxGeometry faces: +x, -x, +y (top), -y (bottom), +z, -z */
    var mesh = new THREE.Mesh(geo, [edgeMat, edgeMat, topMat, botMat, edgeMat, edgeMat]);
    mesh.position.set(pos.x, pos.y, pos.z);
    var boardKind = meta && (meta.kind === 'card' || meta.kind === 'support' || meta.kind === 'nml' || meta.kind === 'doctrine');
    var jYaw = (meta && (meta.kind === 'card' || meta.kind === 'support')) ? hashJitter(key) * 0.022 : 0;
    mesh.rotation.set(rot.x || 0, (rot.y || 0) + jYaw, rot.z || 0);
    /* Alle Brettkarten liegen exakt plan & sauber auf ihrem ebenen Pad (kein Clipping, kein Z-Fighting) */
    if (boardKind) {
      mesh.rotation.x = 0;
      mesh.rotation.z = 0;
      mesh.scale.set(1.0, 1.0, 1.0);
      var csTex = getContactShadowTexture();
      if (csTex && sharedSlotGeo) {
        var csMat = new THREE.MeshBasicMaterial({ map: csTex, transparent: true, opacity: 0.65, depthWrite: false });
        var csMesh = new THREE.Mesh(sharedSlotGeo, csMat);
        csMesh.rotation.x = -Math.PI * 0.5;
        csMesh.rotation.z = -jYaw;
        csMesh.scale.set(meta.kind === 'nml' ? 0.78 : 1.04, meta.kind === 'nml' ? 0.56 : 1.04, 1);
        csMesh.position.set(pos.x + 0.02, groundY(pos.x, pos.z) + 0.014, pos.z + 0.02);
        boardGroup.add(csMesh);
      }
    }
    mesh.castShadow = !softwareMode;
    mesh.receiveShadow = false;
    mesh.layers.enable(CARD_LAYER);
    /* WICHTIG: Bei verdeckter Gegnerkarte keine sensiblen Daten in userData! */
    mesh.userData = {
      key: key,
      kind: meta.kind || 'card',
      uid: info.uid || '',
      section: meta.section || '',
      side: meta.side || '',
      row: meta.row != null ? meta.row : null,
      facedown: !!info.facedown,
      mine: !!info.mine,
      label: (info.facedown && !info.mine) ? 'Verdeckte Karte' : (info.name || ''),
      statsText: (info.facedown && !info.mine) ? '' : (info.statsText || ''),
      domEl: domEl || null
    };
    boardGroup.add(mesh);
    interactables.push(mesh);
    cardMeshes[key] = {
      mesh: mesh,
      basePos: { x: pos.x, y: pos.y, z: pos.z },
      baseRot: { x: rot.x || 0, y: rot.y || 0, z: rot.z || 0 },
      curLift: 0,
      kind: meta.kind || 'card',
      uid: info.uid || '',
      facedown: !!info.facedown,
      mine: !!info.mine,
      domEl: domEl || null
    };
    return mesh;
  }

  var slotInkTex = null;
  function getSlotInkTexture() {
    if (slotInkTex || !THREE || typeof document === 'undefined') return slotInkTex;
    var c = document.createElement('canvas');
    c.width = 128; c.height = 176;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 128, 176);
    // Sanfter goldener Stellungs-Glow (nur bei Hover/Drop/Ziel aktiv, sonst komplett unsichtbar)
    var g = ctx.createRadialGradient(64, 88, 22, 64, 88, 86);
    g.addColorStop(0.0, 'rgba(255, 228, 140, 0.14)');
    g.addColorStop(0.72, 'rgba(255, 212, 102, 0.28)');
    g.addColorStop(1.0, 'rgba(255, 198, 72, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(4, 4, 120, 168);
    ctx.strokeStyle = 'rgba(255, 232, 148, 0.96)';
    ctx.lineWidth = 4.2;
    ctx.shadowColor = 'rgba(255, 200, 72, 0.95)';
    ctx.shadowBlur = 10;
    ctx.strokeRect(8, 8, 112, 160);
    slotInkTex = new THREE.CanvasTexture(c);
    return slotInkTex;
  }

  function createEmptySlotMesh(pos, domEl, meta) {
    var highlight = domEl && (domEl.classList.contains('drop-ok') || domEl.classList.contains('valid-target') || domEl.classList.contains('targetable') || domEl.classList.contains('hover'));
    var inkTex = getSlotInkTexture();
    var mat = new THREE.MeshBasicMaterial({
      color: 0xf7cf66,
      map: inkTex || null,
      transparent: true,
      opacity: highlight ? 0.88 : 0.0,
      depthWrite: false
    });
    var mesh = new THREE.Mesh(sharedSlotGeo, mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(pos.x, groundY(pos.x, pos.z) + 0.020, pos.z);
    mesh.userData = {
      key: 'slot:' + meta.side + ':' + (meta.section || 'sup') + ':' + meta.row,
      kind: 'slot',
      uid: '',
      section: meta.section || '',
      side: meta.side || '',
      row: meta.row,
      domEl: domEl || null
    };
    boardGroup.add(mesh);
    slotMeshes.push(mesh);
    interactables.push(mesh);
  }

  function createPileStack(key, pos, count, domEl, label) {
    var n = Math.max(0, Number(count) || 0);
    var height = Math.max(0.04, Math.min(0.55, 0.03 + n * 0.008));
    var geo = new THREE.BoxGeometry(LAYOUT.cardW * 0.86, height, LAYOUT.cardH * 0.86);
    var edgeMat = new THREE.MeshStandardMaterial({ color: 0xb59c72, roughness: 0.8 });
    var topMat = new THREE.MeshBasicMaterial({ map: getBackTexture(), toneMapped: false });
    var mesh = new THREE.Mesh(geo, [edgeMat, edgeMat, topMat, edgeMat, edgeMat, edgeMat]);
    mesh.position.set(pos.x, groundY(pos.x, pos.z) + 0.022 + height * 0.5, pos.z);
    mesh.castShadow = !softwareMode;
    mesh.layers.enable(CARD_LAYER);
    mesh.userData = {
      key: key,
      kind: 'pile',
      uid: '',
      label: label + ' (' + n + ')',
      domEl: domEl || null,
      ownGeo: true
    };
    boardGroup.add(mesh);
    interactables.push(mesh);
  }

  /* ---------- Brettzustand aus DOM in 3D-Szene spiegeln ---------- */
  function syncBoard() {
    if (!active || !THREE || !boardGroup || typeof document === 'undefined') return;
    clearBoardMeshes();

    /* 1. Support / Stellung (Gegner & Spieler) */
    var occupiedSupportSlots = [];
    [
      { id: 'enemy-support', mine: false, side: 'enemy', z: LAYOUT.enemySupportZ },
      { id: 'my-support', mine: true, side: 'my', z: LAYOUT.mySupportZ }
    ].forEach(function (cfg) {
      var cont = document.getElementById(cfg.id);
      if (!cont) return;
      var slots = cont.querySelectorAll('.slot');
      var count = Math.min(slots.length, 9);
      for (var i = 0; i < count; i++) {
        var el = slots[i];
        var x = LAYOUT.supportX0 + i * LAYOUT.supportStep;
        if (el.classList.contains('filled') && el.getAttribute('data-uid')) {
          var info = readCardDomInfo(el, cfg.mine, 'support');
          occupiedSupportSlots.push({ x: x, z: cfg.z });
          createCardMesh(
            'uid:' + info.uid,
            info,
            sharedCardGeo,
            { x: x, y: groundY(x, cfg.z) + 0.040 + LAYOUT.cardThick * 0.5, z: cfg.z },
            { x: 0, y: 0, z: 0 },
            el,
            { kind: 'card', side: cfg.side, section: 'support', row: i }
          );
        } else {
          createEmptySlotMesh({ x: x, z: cfg.z }, el, { side: cfg.side, section: 'support', row: i });
        }
      }
    });

    if (envHandle && envHandle.syncOccupiedSupportSlots) envHandle.syncOccupiedSupportSlots(occupiedSupportSlots);

    /* 2. Frontabschnitte (L / C / R, Gegner & Spieler) */
    [
      { id: 'enemy-front', mine: false, side: 'enemy', z: LAYOUT.enemyFrontZ },
      { id: 'my-front', mine: true, side: 'my', z: LAYOUT.myFrontZ }
    ].forEach(function (cfg) {
      var cont = document.getElementById(cfg.id);
      if (!cont) return;
      var slots = cont.querySelectorAll('.slot');
      var secCounts = { L: 0, C: 0, R: 0 };
      for (var i = 0; i < slots.length; i++) {
        var el = slots[i];
        var sec = el.getAttribute('data-section') || 'C';
        if (!LAYOUT.sectionX.hasOwnProperty(sec)) sec = 'C';
        var rowAttr = el.getAttribute('data-row');
        var row = rowAttr != null && rowAttr !== '' ? Number(rowAttr) : secCounts[sec];
        secCounts[sec] = (secCounts[sec] || 0) + 1;
        var colInSec = row % 3;
        var subRow = Math.floor(row / 3);
        var x = LAYOUT.sectionX[sec] + (colInSec - 1) * LAYOUT.sectionSlotStep;
        var z = cfg.z + (subRow > 0 ? (cfg.mine ? 0.28 : -0.28) * subRow : 0);

        if (el.classList.contains('filled') && el.getAttribute('data-uid')) {
          var info = readCardDomInfo(el, cfg.mine, 'front');
          createCardMesh(
            'uid:' + info.uid,
            info,
            sharedCardGeo,
            { x: x, y: groundY(x, z) + 0.040 + LAYOUT.cardThick * 0.5 + subRow * 0.018, z: z },
            { x: 0, y: 0, z: 0 },
            el,
            { kind: 'card', side: cfg.side, section: sec, row: row }
          );
        } else {
          createEmptySlotMesh({ x: x, z: z }, el, { side: cfg.side, section: sec, row: row });
        }
      }
    });

    /* 3. Niemandsland (Token / Minen / Hindernisse / Luft) */
    var occupiedNml = [];
    [
      { id: 'enemy-nml', mine: false, side: 'enemy', z: LAYOUT.enemyNmlZ },
      { id: 'my-nml', mine: true, side: 'my', z: LAYOUT.myNmlZ }
    ].forEach(function (cfg) {
      var cont = document.getElementById(cfg.id);
      if (!cont) return;
      var cells = cont.querySelectorAll('.nml-cell.filled[data-uid]');
      for (var i = 0; i < cells.length; i++) {
        var el = cells[i];
        var sec = el.getAttribute('data-section') || 'C';
        var row = Number(el.getAttribute('data-row') || 0);
        if (!LAYOUT.sectionX.hasOwnProperty(sec)) sec = 'C';
        var x = LAYOUT.sectionX[sec] + ((row % 3) - 1) * 0.92;
        var info = readCardDomInfo(el, cfg.mine, 'nml');
        occupiedNml.push({ x: x, z: cfg.z });
        createCardMesh(
          'uid:' + info.uid,
          info,
          sharedNmlGeo,
          { x: x, y: groundY(x, cfg.z) + 0.040 + LAYOUT.cardThick * 0.7, z: cfg.z },
          { x: 0, y: 0, z: 0 },
          el,
          { kind: 'nml', side: cfg.side, section: sec, row: row }
        );
      }
    });

    if (envHandle && envHandle.syncOccupiedNmlPads) envHandle.syncOccupiedNmlPads(occupiedNml);

    /* 4. Decks & Friedhöfe */
    var piles = [
      { key: 'pile:enemy-deck', elId: 'pile-enemy-deck', nId: 'n-enemy-deck', x: LAYOUT.deckX, z: -3.45, label: 'Gegner-Deck' },
      { key: 'pile:enemy-grave', elId: 'pile-enemy-grave', nId: 'n-enemy-grave', x: LAYOUT.deckX, z: -2.00, label: 'Gegner-Friedhof' },
      { key: 'pile:my-grave', elId: 'pile-my-grave', nId: 'n-my-grave', x: LAYOUT.deckX, z: 2.00, label: 'Friedhof' },
      { key: 'pile:my-deck', elId: 'pile-my-deck', nId: 'n-my-deck', x: LAYOUT.deckX, z: 3.45, label: 'Deck' }
    ];
    piles.forEach(function (p) {
      var el = document.getElementById(p.elId);
      var nEl = document.getElementById(p.nId);
      var n = nEl ? Number(nEl.textContent) || 0 : 0;
      createPileStack(p.key, { x: p.x, z: p.z }, n, el, p.label);
    });

    /* 5. Doktrinen (links auf dem Tisch) */
    [
      { id: 'enemy-doctrine', mine: false, side: 'enemy', zs: [-3.35, -1.95] },
      { id: 'my-doctrine', mine: true, side: 'my', zs: [1.95, 3.35] }
    ].forEach(function (cfg) {
      var cont = document.getElementById(cfg.id);
      if (!cont) return;
      var docs = cont.querySelectorAll('.doctrine-card');
      for (var i = 0; i < docs.length && i < 2; i++) {
        var el = docs[i];
        var info = readCardDomInfo(el, true, 'doctrine'); // Doktrinen sind öffentlich
        createCardMesh(
          'doc:' + cfg.side + ':' + (info.uid || i),
          info,
          sharedCardGeo,
          { x: LAYOUT.doctrineX, y: groundY(LAYOUT.doctrineX, cfg.zs[i]) + 0.040 + LAYOUT.cardThick * 0.5, z: cfg.zs[i] },
          { x: 0, y: 0, z: 0 },
          el,
          { kind: 'doctrine', side: cfg.side, section: 'doctrine', row: i }
        );
      }
    });

    /* 6. Handkarten des Spielers: seit v0.763 nicht mehr perspektivisch im 3D-Raum,
       sondern als flache 2D-Leiste (.bottom-bar) am unteren Bildschirmrand wie in der 2D-Ansicht. */
    var handCont = null;
    if (handCont) {
      var cards = handCont.querySelectorAll('[data-uid]');
      var total = cards.length;
      if (total > 0) {
        var span = Math.min(mobileMode ? 7.8 : 9.2, total * (mobileMode ? 1.12 : 1.24));
        for (var h = 0; h < total; h++) {
          var cel = cards[h];
          var t = total === 1 ? 0 : (h / (total - 1)) - 0.5;
          var hx = t * span;
          var hz = LAYOUT.handZ + Math.abs(t) * 0.42;
          var hy = LAYOUT.handY - Math.abs(t) * 0.08 + h * 0.008;
          var infoH = readCardDomInfo(cel, true, 'hand');
          createCardMesh(
            'uid:' + infoH.uid,
            infoH,
            sharedHandGeo,
            { x: hx, y: hy, z: hz },
            { x: 0.72, y: -t * 0.24, z: -t * 0.06 },
            cel,
            { kind: 'hand', side: 'my', section: 'hand', row: h }
          );
        }
      }
    }
    if (boardGroup) boardGroup.updateMatrixWorld(true);
    syncHtmlCards();
  }

  /* ---------- 3D -> 2D Bildschirmprojektion (für combat-fx.js Verankerung) ---------- */
  function projectBox(cx, cy, cz, halfW, halfD) {
    if (!camera || !canvasEl || !THREE) return null;
    var rect = canvasEl.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    camera.updateMatrixWorld();
    var corners = [
      new THREE.Vector3(cx - halfW, cy, cz - halfD),
      new THREE.Vector3(cx + halfW, cy, cz - halfD),
      new THREE.Vector3(cx - halfW, cy, cz + halfD),
      new THREE.Vector3(cx + halfW, cy, cz + halfD)
    ];
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < corners.length; i++) {
      corners[i].project(camera);
      var sx = rect.left + (corners[i].x * 0.5 + 0.5) * rect.width;
      var sy = rect.top + (-corners[i].y * 0.5 + 0.5) * rect.height;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    var w = Math.max(12, maxX - minX);
    var h = Math.max(12, maxY - minY);
    return {
      left: minX,
      top: minY,
      right: minX + w,
      bottom: minY + h,
      width: w,
      height: h,
      cx: minX + w * 0.5,
      cy: minY + h * 0.5
    };
  }

  function projectRef(ref) {
    if (!active || !camera || !canvasEl || !ref) return null;
    var uid = null, side = null, section = null, zone = null;

    if (typeof ref === 'string') {
      if (ref[0] === '@') {
        var parts = ref.slice(1).split(':');
        var kind = parts[0];
        var atSide = parts[1] === 'foe' ? 'enemy' : 'my';
        if (kind === 'global' && sectionBounds['global']) {
          var bg = sectionBounds['global'];
          return projectBox(bg.cx, 0.08, bg.cz, bg.halfW, bg.halfD);
        }
        if (kind === 'sec') {
          var secKey = atSide + ':' + (parts[2] || 'C');
          if (sectionBounds[secKey]) {
            var bs0 = sectionBounds[secKey];
            return projectBox(bs0.cx, 0.08, bs0.cz, bs0.halfW, bs0.halfD);
          }
        }
        if (kind === 'front' || kind === 'support' || kind === 'zone' || kind === 'nml') {
          var zKey = atSide + ':' + kind;
          if (sectionBounds[zKey]) {
            var bz0 = sectionBounds[zKey];
            return projectBox(bz0.cx, 0.08, bz0.cz, bz0.halfW, bz0.halfD);
          }
        }
        return null;
      }
      if (cardMeshes['uid:' + ref]) uid = ref;
      else if (typeof document !== 'undefined' && document.querySelector('[data-uid="' + ref.replace(/"/g, '') + '"]')) {
        syncBoard();
        if (cardMeshes['uid:' + ref]) uid = ref;
      }
      else if (sectionBounds[ref]) {
        var sb0 = sectionBounds[ref];
        return projectBox(sb0.cx, 0.08, sb0.cz, sb0.halfW, sb0.halfD);
      } else if (ref === 'my-support' || ref === '#my-support') { side = 'my'; zone = 'support'; }
      else if (ref === 'enemy-support' || ref === '#enemy-support') { side = 'enemy'; zone = 'support'; }
      else if (ref === 'my-front' || ref === '#my-front') { side = 'my'; zone = 'front'; }
      else if (ref === 'enemy-front' || ref === '#enemy-front') { side = 'enemy'; zone = 'front'; }
      else if (ref === 'my-nml' || ref === '#my-nml') { side = 'my'; zone = 'nml'; }
      else if (ref === 'enemy-nml' || ref === '#enemy-nml') { side = 'enemy'; zone = 'nml'; }
    } else if (ref.nodeType === 1) {
      uid = ref.getAttribute && ref.getAttribute('data-uid');
      section = ref.getAttribute && ref.getAttribute('data-section');
      var id = ref.id || '';
      if (id === 'my-support' || (ref.closest && ref.closest('#my-support'))) { side = 'my'; zone = 'support'; }
      else if (id === 'enemy-support' || (ref.closest && ref.closest('#enemy-support'))) { side = 'enemy'; zone = 'support'; }
      else if (ref.closest && ref.closest('#enemy-front')) side = 'enemy';
      else if (ref.closest && ref.closest('#my-front')) side = 'my';
    } else if (typeof ref === 'object') {
      uid = ref.uid || null;
      side = ref.side || (ref.mine === true ? 'my' : (ref.mine === false ? 'enemy' : null));
      section = ref.section || null;
      zone = ref.zone || ref.kind || null;
    }

    if (uid && !cardMeshes['uid:' + uid]) syncBoard();
    if (uid && cardMeshes['uid:' + uid]) {
      var entry = cardMeshes['uid:' + uid];
      var p = entry.mesh.position;
      var hw = (entry.kind === 'hand' ? LAYOUT.handW : LAYOUT.cardW) * 0.5;
      var hd = (entry.kind === 'hand' ? LAYOUT.handH : LAYOUT.cardH) * 0.5;
      return projectBox(p.x, p.y + 0.04, p.z, hw, hd);
    }
    if ((zone === 'support' || zone === 'stellung') && side && sectionBounds[side + ':support']) {
      var bs = sectionBounds[side + ':support'];
      return projectBox(bs.cx, 0.08, bs.cz, bs.halfW, bs.halfD);
    }
    if ((zone === 'front' || zone === 'zone' || zone === 'nml') && side && sectionBounds[side + ':' + zone]) {
      var bz = sectionBounds[side + ':' + zone];
      return projectBox(bz.cx, 0.08, bz.cz, bz.halfW, bz.halfD);
    }
    if (section && side && sectionBounds[side + ':' + section]) {
      var bf = sectionBounds[side + ':' + section];
      return projectBox(bf.cx, 0.08, bf.cz, bf.halfW, bf.halfD);
    }
    return null;
  }

  /* ---------- Raycasting & Eingaben ---------- */
  function raycastAt(clientX, clientY) {
    if (!active || !camera || !canvasEl || !raycaster || !THREE) return null;
    var rect = canvasEl.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    var ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    camera.updateMatrixWorld(true);
    if (boardGroup) boardGroup.updateMatrixWorld(true);
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(interactables, false);
    if (!hits || !hits.length) return null;
    var ud = hits[0].object && hits[0].object.userData;
    return ud ? {
      key: ud.key,
      kind: ud.kind,
      uid: ud.uid || '',
      section: ud.section || '',
      side: ud.side || '',
      row: ud.row,
      facedown: !!ud.facedown,
      mine: !!ud.mine,
      label: ud.label || '',
      statsText: ud.statsText || '',
      domEl: ud.domEl || null,
      point: hits[0].point
    } : null;
  }

  function updateHoverPill(hit) {
    if (!hoverPillEl) return;
    if (!hit || !hit.label || (hit.facedown && !hit.mine)) {
      hoverPillEl.hidden = true;
      return;
    }
    hoverPillEl.textContent = hit.statsText ? (hit.label + ' · ' + hit.statsText) : hit.label;
    hoverPillEl.hidden = false;
  }

  function triggerDomClick(hit) {
    if (!hit || !hit.domEl) return false;
    try {
      hit.domEl.click();
      return true;
    } catch (e) { return false; }
  }

  function triggerDomInspect(hit) {
    if (!hit || !hit.domEl) return false;
    try {
      var ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
      hit.domEl.dispatchEvent(ev);
      return true;
    } catch (e) { return false; }
  }

  function onPointerDown(ev) {
    if (!active || modalOpen()) return;
    if (ev.target && ev.target.closest && ev.target.closest('.table3d-hud')) return;
    activeTouches[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    var ids = Object.keys(activeTouches);
    if (ids.length === 2) {
      var a = activeTouches[ids[0]], b = activeTouches[ids[1]];
      pinchStartDist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      pinchStartZoom = camTarget.distance;
      pointerState = null;
      return;
    }
    var hit = raycastAt(ev.clientX, ev.clientY);
    pointerState = {
      id: ev.pointerId,
      button: ev.button,
      startX: ev.clientX,
      startY: ev.clientY,
      lastX: ev.clientX,
      lastY: ev.clientY,
      hitDown: hit,
      draggingCam: false,
      draggingHand: !!(hit && hit.kind === 'hand' && ev.button === 0),
      moved: false
    };
  }

  function onPointerMove(ev) {
    if (!active) return;
    if (activeTouches[ev.pointerId]) {
      activeTouches[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(activeTouches);
      if (ids.length === 2 && pinchStartDist > 0) {
        var a = activeTouches[ids[0]], b = activeTouches[ids[1]];
        var dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        camTarget = clampOrbit({
          yawDeg: camTarget.yawDeg,
          pitchDeg: camTarget.pitchDeg,
          distance: pinchStartZoom * (pinchStartDist / dist),
          targetX: camTarget.targetX,
          targetZ: camTarget.targetZ
        });
        return;
      }
    }

    if (pointerState && pointerState.id === ev.pointerId) {
      var dx = ev.clientX - pointerState.lastX;
      var dy = ev.clientY - pointerState.lastY;
      var total = Math.hypot(ev.clientX - pointerState.startX, ev.clientY - pointerState.startY);
      if (total > 6) pointerState.moved = true;

      if (pointerState.moved && !pointerState.draggingHand) {
        pointerState.draggingCam = true;
        if (ev.shiftKey || pointerState.button === 1) {
          /* Sanftes Verschieben innerhalb der Grenzen */
          camTarget = clampOrbit({
            yawDeg: camTarget.yawDeg,
            pitchDeg: camTarget.pitchDeg,
            distance: camTarget.distance,
            targetX: camTarget.targetX - dx * 0.015,
            targetZ: camTarget.targetZ - dy * 0.015
          });
        } else {
          /* Freies Drehen innerhalb der Grenzen (±35° Yaw, 26°–74° Pitch) */
          camTarget = clampOrbit({
            yawDeg: camTarget.yawDeg - dx * 0.22,
            pitchDeg: camTarget.pitchDeg + dy * 0.18,
            distance: camTarget.distance,
            targetX: camTarget.targetX,
            targetZ: camTarget.targetZ
          });
        }
      }
      pointerState.lastX = ev.clientX;
      pointerState.lastY = ev.clientY;
      return;
    }

    if (!modalOpen()) {
      var hoverHit = raycastAt(ev.clientX, ev.clientY);
      hoveredKey = hoverHit ? hoverHit.key : null;
      if (canvasEl) canvasEl.style.cursor = hoverHit ? 'pointer' : 'grab';
      updateHoverPill(hoverHit);
      if (envHandle && envHandle.highlightZone) {
        var zKey = (hoverHit && hoverHit.side && hoverHit.section) ? (hoverHit.side + ':' + hoverHit.section) : '';
        envHandle.highlightZone(zKey);
      }
    }
  }

  function onPointerUp(ev) {
    delete activeTouches[ev.pointerId];
    if (Object.keys(activeTouches).length < 2) pinchStartDist = 0;
    if (!pointerState || pointerState.id !== ev.pointerId) return;
    var st = pointerState;
    pointerState = null;

    if (st.button === 2 && !st.moved && st.hitDown) {
      triggerDomInspect(st.hitDown);
      return;
    }
    if (st.draggingHand && st.moved) {
      /* Ziehen einer Handkarte auf ein 3D-Zielfeld */
      var dropHit = raycastAt(ev.clientX, ev.clientY);
      if (st.hitDown && dropHit && dropHit.key !== st.hitDown.key) {
        triggerDomClick(st.hitDown);
        setTimeout(function () { triggerDomClick(dropHit); }, 30);
        return;
      }
    }
    if (!st.moved && st.button === 0) {
      var upHit = raycastAt(ev.clientX, ev.clientY) || st.hitDown;
      if (upHit) triggerDomClick(upHit);
    }
  }

  function onWheel(ev) {
    if (!active || modalOpen()) return;
    ev.preventDefault();
    var step = (ev.deltaY > 0 ? 1 : -1) * 0.85;
    camTarget = clampOrbit({
      yawDeg: camTarget.yawDeg,
      pitchDeg: camTarget.pitchDeg,
      distance: camTarget.distance + step,
      targetX: camTarget.targetX,
      targetZ: camTarget.targetZ
    });
  }

  function onDblClick(ev) {
    if (!active || modalOpen()) return;
    var hit = raycastAt(ev.clientX, ev.clientY);
    if (hit && hit.domEl) triggerDomInspect(hit);
    else resetView();
  }

  function onContextMenu(ev) {
    if (!active || modalOpen()) return;
    var hit = raycastAt(ev.clientX, ev.clientY);
    if (hit && hit.domEl) {
      ev.preventDefault();
      triggerDomInspect(hit);
    }
  }

  function onKeyDown(ev) {
    if (!active || modalOpen() || isTyping(ev.target)) return;
    var k = String(ev.key || '').toLowerCase();
    if (k === 'r' || k === '0') { resetView(); return; }
    if (/^(w|a|s|d|arrowup|arrowdown|arrowleft|arrowright)$/.test(k)) {
      keysHeld[k] = true;
    }
  }
  function onKeyUp(ev) {
    delete keysHeld[String(ev.key || '').toLowerCase()];
  }

  function onVisibilityChange() {
    pausedHidden = !!(typeof document !== 'undefined' && document.hidden);
    if (!pausedHidden && active && !rafId) {
      lastFrameMs = nowMs();
      rafId = requestAnimationFrame(loop);
    }
  }

  function resize() {
    if (!active || !renderer || !camera || !viewportEl) return;
    var r = viewportEl.getBoundingClientRect();
    var w = Math.max(240, Math.round(r.width || viewportEl.clientWidth || 1000));
    var h = Math.max(180, Math.round(r.height || viewportEl.clientHeight || 600));
    mobileMode = isMobileViewport();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    var dpr = (softwareMode || mobileMode) ? 1 : Math.min(global.devicePixelRatio || 1, 2);
    /* Hohe Stufe: mindestens 2x zeichnen und herunterrechnen, damit Karten und Kanten scharf bleiben. */
    if (!softwareMode && !mobileMode && qualityTier === 'high') dpr = Math.max(dpr, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
    }
    if (cinemaPass && cinemaPass.uniforms && cinemaPass.uniforms.uResolution) cinemaPass.uniforms.uResolution.value.set(w, h);
  }

  function resetView() {
    camTarget = clampOrbit({
      yawDeg: DEFAULT_CAM.yawDeg,
      pitchDeg: DEFAULT_CAM.pitchDeg,
      distance: mobileMode ? 14.2 : DEFAULT_CAM.distance,
      targetX: DEFAULT_CAM.targetX,
      targetZ: DEFAULT_CAM.targetZ
    });
    if (reducedMotion()) camCurrent = clampOrbit(camTarget);
  }

  /* ---------- Render-Schleife ---------- */
  function stepKeys(dt) {
    if (!Object.keys(keysHeld).length) return;
    var rotSpd = 38 * dt;
    var panSpd = 3.2 * dt;
    var yaw = camTarget.yawDeg, pitch = camTarget.pitchDeg, tx = camTarget.targetX, tz = camTarget.targetZ;
    if (keysHeld.a || keysHeld.arrowleft) yaw -= rotSpd;
    if (keysHeld.d || keysHeld.arrowright) yaw += rotSpd;
    if (keysHeld.w || keysHeld.arrowup) tz -= panSpd;
    if (keysHeld.s || keysHeld.arrowdown) tz += panSpd;
    camTarget = clampOrbit({ yawDeg: yaw, pitchDeg: pitch, distance: camTarget.distance, targetX: tx, targetZ: tz });
  }

  function applyCamera() {
    if (!camera) return;
    var pos = orbitToPosition(camCurrent);
    camera.position.set(pos.x, pos.y, pos.z);
    camera.lookAt(pos.targetX, pos.targetY, pos.targetZ);
  }

  /* ---------- Post-Processing Pipeline (EffectComposer: SSAO, Bloom, Grade/Vignette/Grain/DoF) ---------- */
  function disposeComposer() {
    if (composer && composer.dispose) { try { composer.dispose(); } catch (e) {} }
    composer = null;
    cinemaPass = null;
  }

  function setupComposer(w, h) {
    disposeComposer();
    if (!renderer || !scene || !camera || !THREE) return;
    if (qualityTier === 'low' || !addonsCache.EffectComposer || !addonsCache.RenderPass || !addonsCache.OutputPass) {
      return;
    }
    try {
      var comp = new addonsCache.EffectComposer(renderer);
      comp.setPixelRatio(renderer.getPixelRatio());
      comp.setSize(w, h);
      /* MSAA im Composer: Das Standard-Renderziel hat sonst keine Mehrfachabtastung, Kanten und Blattwerk flimmern. */
      if (!softwareMode && qualityTier !== 'low') {
        comp.renderTarget1.samples = 4;
        comp.renderTarget2.samples = 4;
      }
      comp.addPass(new addonsCache.RenderPass(scene, camera));

      if (qualityTier === 'high' && addonsCache.SSAOPass) {
        var ssao = new addonsCache.SSAOPass(scene, camera, w, h);
        ssao.kernelRadius = 0.28;
        ssao.minDistance = 0.002;
        ssao.maxDistance = 0.055;
        var origSsaoRender = ssao.render.bind(ssao);
        ssao.render = function (r, wb, rb, dt, ma) {
          if (envHandle && envHandle.setAuxVisible) envHandle.setAuxVisible(false);
          try { origSsaoRender(r, wb, rb, dt, ma); } finally {
            if (envHandle && envHandle.setAuxVisible) envHandle.setAuxVisible(true);
          }
        };
        comp.addPass(ssao);
      }

      if (addonsCache.UnrealBloomPass) {
        var bloom = new addonsCache.UnrealBloomPass(
          new THREE.Vector2(w, h),
          qualityTier === 'high' ? 0.10 : 0.08,
          0.30,
          0.94
        );
        comp.addPass(bloom);
      }

      if (addonsCache.ShaderPass) {
        var CinemaShader = {
          uniforms: {
            tDiffuse: { value: null },
            uNight: { value: 0 },
            uResolution: { value: new THREE.Vector2(w, h) },
            uFxaa: { value: (!softwareMode && qualityTier !== 'low') ? 0.0 : 1.0 }
          },
          vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: [
            'uniform sampler2D tDiffuse; uniform float uNight; uniform vec2 uResolution; uniform float uFxaa;',
            'varying vec2 vUv;',
            'float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }',
            // Schlankes FXAA (nur wenn kein MSAA aktiv ist)
            'vec3 fxaa(vec2 uv){',
            '  vec2 px = 1.0 / uResolution;',
            '  vec3 m = texture2D(tDiffuse, uv).rgb;',
            '  vec3 nw = texture2D(tDiffuse, uv + vec2(-px.x, -px.y)).rgb;',
            '  vec3 ne = texture2D(tDiffuse, uv + vec2( px.x, -px.y)).rgb;',
            '  vec3 sw = texture2D(tDiffuse, uv + vec2(-px.x,  px.y)).rgb;',
            '  vec3 se = texture2D(tDiffuse, uv + vec2( px.x,  px.y)).rgb;',
            '  float lm = luma(m), lnw = luma(nw), lne = luma(ne), lsw = luma(sw), lse = luma(se);',
            '  float lmin = min(lm, min(min(lnw, lne), min(lsw, lse)));',
            '  float lmax = max(lm, max(max(lnw, lne), max(lsw, lse)));',
            '  vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), ((lnw + lsw) - (lne + lse)));',
            '  float red = max((lnw + lne + lsw + lse) * 0.03125, 0.0078125);',
            '  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);',
            '  dir = clamp(dir * rcp, vec2(-6.0), vec2(6.0)) * px;',
            '  vec3 a = 0.5 * (texture2D(tDiffuse, uv + dir * (1.0/3.0 - 0.5)).rgb + texture2D(tDiffuse, uv + dir * (2.0/3.0 - 0.5)).rgb);',
            '  vec3 b = a * 0.5 + 0.25 * (texture2D(tDiffuse, uv + dir * -0.5).rgb + texture2D(tDiffuse, uv + dir * 0.5).rgb);',
            '  float lb = luma(b);',
            '  return (lb < lmin || lb > lmax) ? a : b;',
            '}',
            'void main() {',
            '  vec4 base = texture2D(tDiffuse, vUv);',
            '  vec3 col = uFxaa > 0.5 ? fxaa(vUv) : base.rgb;',
            '  col = clamp(col, 0.0, 1.0);',
            '  // Schwarzpunkt absenken: nimmt den milchigen Grauschleier, Schatten bleiben tief, aber nicht abgesoffen',
            '  float bp = mix(0.058, 0.050, uNight);',
            '  col = max(col - bp, 0.0) / (1.0 - bp);',
            '  // Kraeftige S-Kurve',
            '  vec3 sc = col * col * (3.0 - 2.0 * col);',
            '  col = mix(col, sc, mix(0.42, 0.45, uNight));',
            '  col = clamp((col - 0.5) * mix(1.06, 1.08, uNight) + 0.5, 0.0, 1.0);',
            '  // Lichter anheben, damit echte Highlights entstehen',
            '  col = col + mix(0.30, 0.22, uNight) * col * col * (1.0 - col) * 2.0;',
            '  vec3 hk = clamp((col - 0.42) / 0.58, 0.0, 1.0);',
            '  col = col + mix(0.85, 0.45, uNight) * hk * hk * (1.0 - col);',
            '  col = clamp(col * mix(1.10, 1.16, uNight), 0.0, 1.0);',
            '  float lum = luma(col);',
            '  // Tag: gedaempfte WWII-Palette, Oliv/Erdbraun, ockerfarbene Lichter',
            '  vec3 dayLift = vec3(0.0, 0.0, 0.004);',
            '  vec3 dayGamma = vec3(1.16, 1.15, 1.08);',
            '  vec3 dayGain = vec3(1.00, 1.00, 1.14);',
            '  float daySat = 1.02;',
            '  // Nacht: kuehles, dunkles blaugruenes Mondlicht',
            '  vec3 nightLift = vec3(-0.006, 0.000, 0.010);',
            '  vec3 nightGamma = vec3(1.02, 0.98, 0.92);',
            '  vec3 nightGain = vec3(0.86, 0.96, 1.02);',
            '  float nightSat = 0.86;',
            '  vec3 lift = mix(dayLift, nightLift, uNight);',
            '  vec3 gam = mix(dayGamma, nightGamma, uNight);',
            '  vec3 gain = mix(dayGain, nightGain, uNight);',
            '  float sat = mix(daySat, nightSat, uNight);',
            '  col = col * gain + lift * (1.0 - col);',
            '  col = pow(max(col, 0.0), gam);',
            '  lum = luma(col);',
            '  col = mix(vec3(lum), col, sat);',
            '  // Split-Toning: Schatten oliv/blau, Lichter ocker bzw. warmes Lampenlicht',
            '  float sh = 1.0 - smoothstep(0.0, 0.42, lum);',
            '  float hi = smoothstep(0.50, 1.0, lum);',
            '  vec3 shTintDay = vec3(0.97, 1.00, 0.95);',
            '  vec3 shTintNight = vec3(0.86, 0.97, 1.10);',
            '  vec3 hiTintDay = vec3(1.02, 1.005, 0.98);',
            '  vec3 hiTintNight = vec3(1.10, 1.00, 0.86);',
            '  col *= mix(vec3(1.0), mix(shTintDay, shTintNight, uNight), sh);',
            '  col *= mix(vec3(1.0), mix(hiTintDay, hiTintNight, uNight), hi);',
            '  // Gruentoene Richtung entsaettigtes Oliv',
            '  float greenness = clamp((col.g - max(col.r, col.b)) * 4.0, 0.0, 1.0);',
            '  col.r += greenness * 0.03 * col.g;',
            '  col.b += greenness * 0.01 * col.g;',
            '  // Vignette',
            '  float dist = length((vUv - vec2(0.5, 0.5)) * vec2(1.1, 1.0));',
            '  float vig = smoothstep(0.95, 0.40, dist);',
            '  col *= mix(1.0, vig, mix(0.22, 0.38, uNight));',
            '  // Tag: Schwarzpunkt leicht tiefer, Lichter bis zu echten Highlights oeffnen',
            '  float dbp = 0.010 * (1.0 - uNight);',
            '  col = max(col - dbp, 0.0) / (1.0 - dbp);',
            '  vec3 hk2 = clamp((col - 0.42) / 0.58, 0.0, 1.0);',
            '  col = col + (1.0 - uNight) * 3.2 * hk2 * hk2 * (1.0 - col);',
            '  col.b *= mix(1.03, 1.0, uNight);',
            '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), base.a);',
            '}'
          ].join('\n')
        };
      }

      comp.addPass(new addonsCache.OutputPass());
      /* Farbkorrektur nach dem Tone-Mapping (AgX), im Ausgabefarbraum. HTML-Karten liegen als DOM darueber und bleiben unberuehrt. */
      if (addonsCache.ShaderPass) {
        cinemaPass = new addonsCache.ShaderPass(CinemaShader);
        comp.addPass(cinemaPass);
      }
      composer = comp;
    } catch (e) {
      disposeComposer();
    }
  }

  function setQuality(tier) {
    if (tier !== 'high' && tier !== 'medium' && tier !== 'low') return qualityTier;
    qualityTier = tier;
    if (viewportEl) viewportEl.setAttribute('data-quality', qualityTier);
    if (active && htmlCardsWanted() !== htmlCardsActive) syncBoard();
    if (envHandle && envHandle.setQuality) envHandle.setQuality(qualityTier);
    if (renderer && viewportEl) {
      var w = Math.max(320, viewportEl.clientWidth || 1280);
      var h = Math.max(240, viewportEl.clientHeight || 720);
      var dprCap = qualityTier === 'high' ? 2 : (qualityTier === 'medium' ? 1.5 : 1);
      var qDpr = Math.min(global.devicePixelRatio || 1, dprCap);
      if (!softwareMode && !mobileMode && qualityTier === 'high') qDpr = Math.max(qDpr, 2);
      renderer.setPixelRatio(qDpr);
      renderer.setSize(w, h, false);
      setupComposer(w, h);
    }
    return qualityTier;
  }

  function getQuality() { return qualityTier; }
  function getStats() {
    return {
      active: active,
      quality: qualityTier,
      software: softwareMode,
      mobile: mobileMode,
      assetsReady: assetsReady,
      fps: Math.round(lastFps * 10) / 10,
      composerActive: !!composer
    };
  }

  function resolveRefWorldPos(refOrPos) {
    if (!refOrPos) return { x: 0, y: 0.25, z: 0 };
    if (typeof refOrPos === 'object' && typeof refOrPos.x === 'number') return refOrPos;
    var s = String(refOrPos);
    if (cardMeshes['uid:' + s]) {
      var p = cardMeshes['uid:' + s].mesh.position;
      return { x: p.x, y: p.y + 0.15, z: p.z };
    }
    var m = s.match(/^sec:(enemy|my):(L|C|R)$/i) || s.match(/^(enemy|my):(L|C|R)$/i);
    if (m) {
      var key = m[1].toLowerCase() + ':' + m[2].toUpperCase();
      var b = sectionBounds[key];
      if (b) return { x: b.cx, y: 0.25, z: b.cz };
    }
    if (s.indexOf('enemy') >= 0 && sectionBounds['enemy:support']) return { x: 0, y: 0.25, z: sectionBounds['enemy:support'].cz };
    if (s.indexOf('my') >= 0 && sectionBounds['my:support']) return { x: 0, y: 0.25, z: sectionBounds['my:support'].cz };
    return { x: 0, y: 0.25, z: 0 };
  }

  function spawnFx3D(kind, refOrPos, opts) {
    if (!active || !envHandle || !envHandle.spawnFx3D) return false;
    var pos = resolveRefWorldPos(refOrPos);
    envHandle.spawnFx3D(kind, pos, opts);
    return true;
  }

  function loop(ts) {
    rafId = 0;
    if (!active || pausedHidden || !renderer || !scene || !camera) return;
    var minInterval = softwareMode ? (1000 / 22) : (1000 / 60);
    if (ts - lastFrameMs < minInterval) {
      rafId = requestAnimationFrame(loop);
      return;
    }
    var dt = Math.min(0.1, Math.max(0.004, (ts - lastFrameMs) / 1000));
    lastFrameMs = ts;

    stepKeys(dt);
    var rm = reducedMotion();
    var lerpK = rm ? 1 : Math.min(1, dt * 10);
    camCurrent.yawDeg += (camTarget.yawDeg - camCurrent.yawDeg) * lerpK;
    camCurrent.pitchDeg += (camTarget.pitchDeg - camCurrent.pitchDeg) * lerpK;
    camCurrent.distance += (camTarget.distance - camCurrent.distance) * lerpK;
    camCurrent.targetX += (camTarget.targetX - camCurrent.targetX) * lerpK;
    camCurrent.targetZ += (camTarget.targetZ - camCurrent.targetZ) * lerpK;
    applyCamera();

    /* Karten-Hover sanft anheben (unhovered: 100% plan auf Pad, hovered: sauber über dem Boden) */
    var keys = Object.keys(cardMeshes);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var cm = cardMeshes[k];
      var isHov = (k === hoveredKey);
      var targetLift = isHov ? (cm.kind === 'hand' ? 0.46 : 0.26) : 0;
      cm.curLift += (targetLift - cm.curLift) * lerpK;
      cm.mesh.position.y = cm.basePos.y + cm.curLift;
      var liftFrac = targetLift > 0 ? Math.min(1, cm.curLift / targetLift) : (cm.curLift / 0.26);
      var sc = 1 + (cm.curLift > 0.005 ? (cm.kind === 'hand' ? 0.14 : 0.08) * Math.min(1, liftFrac) : 0);
      cm.mesh.scale.set(sc, 1, sc);
      if (cm.kind !== 'hand') {
        cm.mesh.rotation.x = cm.baseRot.x + Math.min(1, cm.curLift / 0.26) * 0.18;
      }
    }

    var instFps = dt > 0.0001 ? (1 / dt) : 60;
    fpsSamples.push(instFps);
    if (fpsSamples.length > 30) fpsSamples.shift();
    var fpsSum = 0;
    for (var fi = 0; fi < fpsSamples.length; fi++) fpsSum += fpsSamples[fi];
    lastFps = fpsSum / fpsSamples.length;

    var elapsedSec = (ts - startMs) / 1000;
    if (envHandle && envHandle.update) {
      envHandle.update(elapsedSec, rm, camera);
    }
    if (cinemaPass && cinemaPass.uniforms && cinemaPass.uniforms.uNight) {
      var nightNow = (envHandle && envHandle.getTimeOfDay && envHandle.getTimeOfDay() === 'night') ? 1 : 0;
      cinemaPass.uniforms.uNight.value += (nightNow - cinemaPass.uniforms.uNight.value) * Math.min(1, dt * 3.0);
    }

    if (composer) composer.render();
    else renderer.render(scene, camera);
    if (htmlCardsActive) {
      updateHtmlCards();
    } else {
      renderSharpCards();
    }
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Mount & Teardown ---------- */
  function ensure() {
    if (typeof document === 'undefined') return Promise.resolve({ ok: false, reason: 'no-dom' });
    var main = document.querySelector('#app .table-main') || document.querySelector('.table-main');
    if (!main) return Promise.resolve({ ok: false, reason: 'no-table' });
    if (active && viewportEl && viewportEl.parentNode === main) {
      syncBoard();
      return Promise.resolve({ ok: true, software: softwareMode });
    }
    if (mounting) return Promise.resolve({ ok: true, pending: true });

    var glInfo = detectWebGL();
    if (!glInfo.supported) {
      document.body.setAttribute('data-table3d-fallback', '1');
      return Promise.resolve({ ok: false, fallback: 'cam', reason: 'no-webgl' });
    }
    document.body.removeAttribute('data-table3d-fallback');
    softwareMode = !!glInfo.software;
    mobileMode = isMobileViewport();
    mounting = true;

    return Promise.all([loadThree(), loadAddons()]).then(function (pair) {
      THREE = pair[0];
      addonsCache = pair[1] || {};
      mounting = false;
      var mainNow = document.querySelector('#app .table-main') || document.querySelector('.table-main');
      if (!mainNow) return { ok: false, reason: 'no-table' };

      viewportEl = document.createElement('div');
      viewportEl.id = 'table3d-viewport';
      viewportEl.className = 'table3d-viewport';
      viewportEl.setAttribute('data-software', softwareMode ? '1' : '0');

      canvasEl = document.createElement('canvas');
      canvasEl.className = 'table3d-canvas';
      viewportEl.appendChild(canvasEl);

      var hud = document.createElement('div');
      hud.className = 'table3d-hud';
      hud.innerHTML =
        '<button type="button" id="table3d-reset" title="Kamera zurücksetzen (R)">Übersicht</button>' +
        '<span class="table3d-hint">Ziehen: drehen · Rad/Pinch: zoomen · Rechtsklick: vergrößern</span>';
      viewportEl.appendChild(hud);

      hoverPillEl = document.createElement('div');
      hoverPillEl.className = 'table3d-hover-pill';
      hoverPillEl.hidden = true;
      viewportEl.appendChild(hoverPillEl);

      loaderEl = document.createElement('div');
      loaderEl.id = 'table3d-loader';
      loaderEl.className = 'table3d-loader';
      loaderEl.innerHTML =
        '<div class="table3d-loader-box">' +
        '<div class="table3d-loader-title">3D-Gefechtsstand wird geladen …</div>' +
        '<div class="table3d-loader-bar"><div class="table3d-loader-fill" style="width:12%"></div></div>' +
        '</div>';
      viewportEl.appendChild(loaderEl);
      assetsReady = false;
      qualityTier = softwareMode ? 'low' : (mobileMode ? 'medium' : 'high');
      viewportEl.setAttribute('data-quality', qualityTier);

      mainNow.insertBefore(viewportEl, mainNow.firstChild);
      document.body.classList.add('dc-3d');
      watchHandBar();

      try {
        renderer = new THREE.WebGLRenderer({
          canvas: canvasEl,
          antialias: !softwareMode && !mobileMode,
          alpha: true,
          preserveDrawingBuffer: false,
          powerPreference: softwareMode ? 'low-power' : 'high-performance'
        });
      } catch (eGl) {
        teardown();
        document.body.setAttribute('data-table3d-fallback', '1');
        return { ok: false, fallback: 'cam', reason: 'renderer-failed' };
      }

      if (THREE.SRGBColorSpace && renderer.outputColorSpace !== undefined) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      }
      if (THREE.ACESFilmicToneMapping != null) {
        renderer.toneMapping = THREE.AgXToneMapping != null ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.14;
      }
      if (!softwareMode && renderer.shadowMap) {
        renderer.shadowMap.enabled = true;
        if (THREE.PCFSoftShadowMap != null) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 60);
      raycaster = new THREE.Raycaster();
      boardGroup = new THREE.Group();
      boardGroup.name = 'board-cards';
      scene.add(boardGroup);

      sharedCardGeo = new THREE.BoxGeometry(LAYOUT.cardW, LAYOUT.cardThick, LAYOUT.cardH);
      sharedHandGeo = new THREE.BoxGeometry(LAYOUT.handW, LAYOUT.cardThick, LAYOUT.handH);
      sharedSlotGeo = new THREE.PlaneGeometry(LAYOUT.cardW * 0.92, LAYOUT.cardH * 0.92);
      sharedNmlGeo = new THREE.BoxGeometry(LAYOUT.cardW * 0.72, LAYOUT.cardThick * 1.4, LAYOUT.cardW * 0.72);

      initSectionBounds();
      function hideLoader() {
        assetsReady = true;
        if (loaderEl) {
          loaderEl.classList.add('is-done');
          setTimeout(function () { if (loaderEl && loaderEl.parentNode) loaderEl.parentNode.removeChild(loaderEl); loaderEl = null; }, 350);
        }
      }
      if (global.DCTable3DScene && global.DCTable3DScene.buildEnvironment) {
        envHandle = global.DCTable3DScene.buildEnvironment(THREE, scene, {
          layout: LAYOUT,
          software: softwareMode,
          quality: qualityTier,
          renderer: renderer,
          addons: addonsCache,
          assetBase: 'assets/',
          timeOfDay: resolveTimeOfDay(readTimeOfDayPref(), 1944),
          onProgress: function (done, total) {
            if (loaderEl) {
              var fill = loaderEl.querySelector('.table3d-loader-fill');
              if (fill) fill.style.width = Math.min(100, Math.round(12 + (done / Math.max(1, total)) * 88)) + '%';
            }
          },
          onReady: hideLoader
        });
      } else {
        hideLoader();
      }
      setTimeout(function () { if (!assetsReady) hideLoader(); }, 6000);
      var initW = Math.max(320, viewportEl.clientWidth || 1280);
      var initH = Math.max(240, viewportEl.clientHeight || 720);
      setupComposer(initW, initH);

      active = true;
      resetView();
      camCurrent = clampOrbit(camTarget);
      applyCamera();
      resize();
      syncBoard();

      var resetBtn = hud.querySelector('#table3d-reset');
      if (resetBtn) addEv(resetBtn, 'click', resetView);
      addEv(canvasEl, 'pointerdown', onPointerDown);
      addEv(document, 'pointermove', onPointerMove);
      addEv(document, 'pointerup', onPointerUp);
      addEv(document, 'pointercancel', onPointerUp);
      addEv(canvasEl, 'wheel', onWheel, { passive: false });
      addEv(canvasEl, 'dblclick', onDblClick);
      addEv(canvasEl, 'contextmenu', onContextMenu);
      addEv(document, 'keydown', onKeyDown);
      addEv(document, 'keyup', onKeyUp);
      addEv(document, 'visibilitychange', onVisibilityChange);
      addEv(global, 'resize', resize);

      startMs = nowMs();
      lastFrameMs = startMs;
      pausedHidden = !!(document.hidden);
      if (!pausedHidden && typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(loop);
      }
      return { ok: true, software: softwareMode };
    }).catch(function (errMount) {
      mounting = false;
      teardown();
      document.body.setAttribute('data-table3d-fallback', '1');
      return { ok: false, fallback: 'cam', reason: 'three-load-failed' };
    });
  }

  function teardown() {
    active = false;
    occTargets = null;
    occTargetsAge = -1000;
    occAccelTargets = null;
    occAccelTree = null;
    occAccelAge = -1000;
    occCheckedFrame = -1;
    if (occAccelCache) occAccelCache = new WeakMap();
    mounting = false;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      try { cancelAnimationFrame(rafId); } catch (e) {}
    }
    rafId = 0;
    keysHeld = {};
    activeTouches = {};
    pointerState = null;
    hoveredKey = null;
    clearListeners();
    clearBoardMeshes();

    [sharedCardGeo, sharedHandGeo, sharedSlotGeo, sharedNmlGeo].forEach(function (g) {
      if (g && g.dispose) try { g.dispose(); } catch (e) {}
    });
    sharedCardGeo = sharedHandGeo = sharedSlotGeo = sharedNmlGeo = null;

    Object.keys(texCache).forEach(function (k) {
      try { texCache[k].dispose(); } catch (e) {}
    });
    texCache = {};
    backTex = null;
    if (slotInkTex && slotInkTex.dispose) { try { slotInkTex.dispose(); } catch (e) {} }
    slotInkTex = null;
    if (contactShadowTex && contactShadowTex.dispose) { try { contactShadowTex.dispose(); } catch (e) {} }
    contactShadowTex = null;
    disposeComposer();
    loaderEl = null;
    assetsReady = false;

    if (envHandle && envHandle.dispose) {
      try { envHandle.dispose(); } catch (e) {}
    }
    envHandle = null;

    if (renderer) {
      try {
        var gl = renderer.getContext && renderer.getContext();
        renderer.dispose();
        if (gl) {
          var lose = gl.getExtension && gl.getExtension('WEBGL_lose_context');
          if (lose) lose.loseContext();
        }
      } catch (e) {}
    }
    renderer = null;
    scene = null;
    camera = null;
    boardGroup = null;
    raycaster = null;

    if (viewportEl && viewportEl.parentNode) viewportEl.parentNode.removeChild(viewportEl);
    if (handBarObserver) { try { handBarObserver.disconnect(); } catch (eOb) {} }
    handBarObserver = null;
    viewportEl = null;
    canvasEl = null;
    htmlLayerEl = null;
    htmlCameraEl = null;
    htmlCardNodes = {};
    hoverPillEl = null;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('dc-3d');
    }
  }

  function afterRender() {
    if (active) syncBoard();
  }

  /* Trefferprüfung für das Ziehen aus der 2D-Handleiste auf ein 3D-Feld.
     Liefert das zugehörige Slot-DOM-Element (leer oder belegt) oder null. */
  function slotAt(clientX, clientY) {
    if (!active) return null;
    var hit = raycastAt(clientX, clientY);
    if (!hit || !hit.domEl || hit.kind === 'hand' || hit.kind === 'pile') return null;
    var el = hit.domEl;
    if (el.classList && el.classList.contains('slot')) return el;
    if (el.closest) {
      var sl = el.closest('.slot');
      if (sl) return sl;
    }
    return null;
  }

  /* Die 3D-Fläche endet oberhalb der sichtbaren Handleiste, damit die vorderste Reihe frei bleibt. */
  var handBarObserver = null;
  function fitViewportAboveHandBar() {
    if (!viewportEl || typeof document === 'undefined') return;
    var main = viewportEl.parentNode;
    var bar = main && main.querySelector ? main.querySelector(':scope > .bottom-bar') : null;
    var h = 0;
    if (bar && main.getBoundingClientRect) {
      var br = bar.getBoundingClientRect();
      var mr = main.getBoundingClientRect();
      if (br.height > 4) h = Math.max(0, Math.round(mr.bottom - br.top));
    }
    viewportEl.style.bottom = h + 'px';
    resize();
  }
  function watchHandBar() {
    fitViewportAboveHandBar();
    if (typeof ResizeObserver === 'undefined' || !viewportEl) return;
    var main = viewportEl.parentNode;
    var bar = main && main.querySelector ? main.querySelector(':scope > .bottom-bar') : null;
    try {
      handBarObserver = new ResizeObserver(function () { fitViewportAboveHandBar(); });
      if (bar) handBarObserver.observe(bar);
      if (main) handBarObserver.observe(main);
    } catch (e) { handBarObserver = null; }
  }

  global.DCTable3D = {
    slotAt: slotAt,
    ensure: ensure,
    teardown: teardown,
    syncBoard: syncBoard,
    afterRender: afterRender,
    resetView: resetView,
    setQuality: setQuality,
    getQuality: getQuality,
    getStats: getStats,
    getScene: function () { return scene; },
    addTerrainCrater: function (wx, wz, radius, hitSeed) { return (envHandle && envHandle.addTerrainCrater) ? envHandle.addTerrainCrater(wx, wz, radius, hitSeed) : null; },
    applyDestructionHit: function (wx, wz, radius, hitSeed, opts) { return (envHandle && envHandle.applyDestructionHit) ? envHandle.applyDestructionHit(wx, wz, radius, hitSeed, opts) : null; },
    getSupportClothDebug: function () { return (envHandle && envHandle.getSupportClothDebug) ? envHandle.getSupportClothDebug() : []; },
    stepSupportClothFrames: function (n) { return (envHandle && envHandle.stepSupportClothFrames) ? envHandle.stepSupportClothFrames(n) : 0; },
    setSupportWind: function (level) { return (envHandle && envHandle.setSupportWind) ? envHandle.setSupportWind(level) : null; },
    getVegetationStats: function () { return (envHandle && envHandle.getVegetationStats) ? envHandle.getVegetationStats() : null; },
    getDestructionState: function () { return (envHandle && envHandle.getDestructionState) ? envHandle.getDestructionState() : null; },
    getScaleInfo: function () { return (envHandle && envHandle.getScaleInfo) ? envHandle.getScaleInfo() : null; },
    getAmbience: function () { return (envHandle && envHandle.getAmbience) ? envHandle.getAmbience() : null; },
    spawnFx3D: spawnFx3D,
    setTerrainConfig: setTerrainConfig,
    getTerrainConfig: getTerrainConfig,
    setTimeOfDay: setTimeOfDay,
    getTimeOfDay: getTimeOfDay,
    resize: resize,
    isActive: function () { return active; },
    isSoftware: function () { return softwareMode; },
    projectRef: projectRef,
    raycastAt: raycastAt,
    getCardMesh: function (uid) { return cardMeshes['uid:' + uid] ? cardMeshes['uid:' + uid].mesh : null; },
    getCameraState: function () { return clampOrbit(camTarget); },
    setCameraState: function (o) { camTarget = clampOrbit(o); camCurrent = clampOrbit(o); applyCamera(); },
    verifyCardClearance: function (poses) {
      if (!active || !THREE || !camera || !scene) return { ok: false, reason: 'inactive' };
      var savedTarget = clampOrbit(camTarget);
      var savedCurrent = clampOrbit(camCurrent);
      var poseList = Array.isArray(poses) && poses.length ? poses : [
        { yawDeg: 0, pitchDeg: 48, distance: 16.5, targetX: 0, targetZ: -0.20 },
        { yawDeg: -35, pitchDeg: 36, distance: 16.5, targetX: 0, targetZ: -0.20 },
        { yawDeg: 35, pitchDeg: 36, distance: 16.5, targetX: 0, targetZ: -0.20 },
        { yawDeg: 0, pitchDeg: 36, distance: 19.8, targetX: 0, targetZ: -0.20 },
        { yawDeg: -35, pitchDeg: 74, distance: 8.5, targetX: 0, targetZ: -0.20 },
        { yawDeg: 35, pitchDeg: 74, distance: 8.5, targetX: 0, targetZ: -0.20 }
      ];

      // Sammle alle Karten & Stapel, plus alle potenziellen Occluder aus der Welt (Terrain, Props, Bäume, Häuser, Sandsäcke)
      var cards = [];
      Object.keys(cardMeshes).forEach(function (k) { cards.push(cardMeshes[k]); });
      var allRaycastTargets = [];
      scene.traverse(function (obj) {
        if (!obj || !obj.isMesh) return;
        for (var anc = obj; anc; anc = anc.parent) { if (!anc.visible) return; }
        // Transparente Kontakt-Schatten, Slot-Marken & Partikel ignorieren (keine Occluder)
        if (obj.material && obj.material.transparent && obj.material.depthWrite === false) return;
        allRaycastTargets.push(obj);
      });

      var ray = new THREE.Raycaster();
      var violations = [];
      var padViolations = [];
      var checkedRays = 0;

      // 1. Pad-Höhen- & Terrain-Vertex-Check für alle Brettkarten
      var terrainMesh = (envHandle && envHandle.getTerrainMesh) ? envHandle.getTerrainMesh() : null;
      var tPos = terrainMesh && terrainMesh.geometry && terrainMesh.geometry.attributes && terrainMesh.geometry.attributes.position;

      cards.forEach(function (cm) {
        if (cm.kind === 'hand') return;
        var p = cm.mesh.position;
        var padY = groundY(p.x, p.z);
        var halfT = (cm.kind === 'nml' ? LAYOUT.cardThick * 0.7 : LAYOUT.cardThick * 0.5);
        var cardBottom = p.y - halfT;
        if (cardBottom < padY + 0.020 || cardBottom > padY + 0.095) {
          padViolations.push({ key: cm.mesh.userData.key, reason: 'pad-height-mismatch', cardBottom: cardBottom, padY: padY });
        }
        if (Math.abs(cm.mesh.rotation.x) > 0.01 || Math.abs(cm.mesh.rotation.z) > 0.01) {
          padViolations.push({ key: cm.mesh.userData.key, reason: 'card-tilted', rx: cm.mesh.rotation.x, rz: cm.mesh.rotation.z });
        }
        if (tPos) {
          var hw = (cm.kind === 'nml' ? LAYOUT.cardW * 0.36 : LAYOUT.cardW * 0.48);
          var hd = (cm.kind === 'nml' ? LAYOUT.cardW * 0.36 : LAYOUT.cardH * 0.48);
          for (var vi = 0; vi < tPos.count; vi++) {
            var vx = tPos.getX(vi), vz = tPos.getZ(vi), vy = tPos.getY(vi);
            if (Math.abs(vx - p.x) <= hw && Math.abs(vz - p.z) <= hd) {
              if (vy > padY + 0.008) {
                padViolations.push({ key: cm.mesh.userData.key, reason: 'terrain-vertex-above-pad', vy: vy, padY: padY, vx: vx, vz: vz });
                break;
              }
            }
          }
        }
      });

      // 2. Multi-Pose-Raycast-Okklusionscheck (alle 4 Ecken + Zentrum jeder Karte)
      poseList.forEach(function (pose, pIdx) {
        camCurrent = clampOrbit(pose);
        camTarget = clampOrbit(pose);
        applyCamera();
        camera.updateMatrixWorld(true);
        scene.updateMatrixWorld(true);

        cards.forEach(function (cm) {
          var m = cm.mesh;
          var hw = (cm.kind === 'hand' ? LAYOUT.handW * 0.42 : (cm.kind === 'nml' ? LAYOUT.cardW * 0.30 : LAYOUT.cardW * 0.42));
          var hd = (cm.kind === 'hand' ? LAYOUT.handH * 0.42 : (cm.kind === 'nml' ? LAYOUT.cardW * 0.30 : LAYOUT.cardH * 0.42));
          var topY = (cm.kind === 'nml' ? LAYOUT.cardThick * 0.7 : LAYOUT.cardThick * 0.5) + 0.002;
          var pts = [
            new THREE.Vector3(0, topY, 0),
            new THREE.Vector3(-hw, topY, -hd),
            new THREE.Vector3( hw, topY, -hd),
            new THREE.Vector3(-hw, topY,  hd),
            new THREE.Vector3( hw, topY,  hd)
          ];
          pts.forEach(function (lp, ptIdx) {
            var wp = lp.clone().applyMatrix4(m.matrixWorld);
            var dir = wp.clone().sub(camera.position);
            var dist = dir.length();
            if (dist < 0.05) return;
            dir.divideScalar(dist);
            ray.set(camera.position, dir);
            ray.far = dist + 0.5;
            var hits = ray.intersectObjects(allRaycastTargets, false);
            checkedRays++;
            if (!hits.length || hits[0].object !== m) {
              var firstObj = hits.length ? hits[0].object : null;
              // Handkarten (Vordergrund-HUD) sind kein Gelände-/Bewuchs-Occluder!
              if (firstObj && firstObj.userData && firstObj.userData.kind === 'hand') return;
              violations.push({
                poseIdx: pIdx,
                pose: pose,
                cardKey: m.userData.key,
                pointIdx: ptIdx,
                hitDist: hits.length ? hits[0].distance : null,
                cardDist: dist,
                occluder: firstObj ? ((firstObj.name || (firstObj.userData && firstObj.userData.key) || firstObj.type) + '@' + firstObj.position.x.toFixed(2) + ',' + firstObj.position.y.toFixed(2) + ',' + firstObj.position.z.toFixed(2) + ':' + (firstObj.geometry ? firstObj.geometry.type : '')) : 'none'
              });
            }
          });
        });
      });

      camTarget = savedTarget;
      camCurrent = savedCurrent;
      applyCamera();
      return {
        ok: violations.length === 0 && padViolations.length === 0,
        cardCount: cards.length,
        checkedRays: checkedRays,
        violations: violations,
        padViolations: padViolations
      };
    },
    detectWebGL: detectWebGL,
    _setWebGLDetector: function (fn) { customWebGLDetector = fn || null; },
    math: {
      clamp: clamp,
      clampOrbit: clampOrbit,
      orbitToPosition: orbitToPosition,
      LIMITS: LIMITS,
      DEFAULT_CAM: DEFAULT_CAM,
      LAYOUT: LAYOUT
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
