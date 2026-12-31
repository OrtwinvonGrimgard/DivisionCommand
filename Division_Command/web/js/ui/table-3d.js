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

    var cw = softwareMode ? 128 : 256;
    var ch = softwareMode ? 180 : 360;
    var c = (typeof document !== 'undefined' && document.createElement) ? document.createElement('canvas') : null;
    if (!c) return null;
    c.width = cw; c.height = ch;

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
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
    var topMat = new THREE.MeshStandardMaterial({
      map: topTex || null,
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveMap: topTex || null,
      emissiveIntensity: 0.42,
      roughness: 0.64,
      metalness: 0.06,
      envMapIntensity: 0.45
    });
    var botMat = new THREE.MeshStandardMaterial({ map: botTex || null, color: 0xffffff, roughness: 0.66, metalness: 0.06 });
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
    mesh.receiveShadow = !softwareMode;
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
    var topMat = new THREE.MeshStandardMaterial({ map: getBackTexture(), roughness: 0.58 });
    var mesh = new THREE.Mesh(geo, [edgeMat, edgeMat, topMat, edgeMat, edgeMat, edgeMat]);
    mesh.position.set(pos.x, groundY(pos.x, pos.z) + 0.022 + height * 0.5, pos.z);
    mesh.castShadow = !softwareMode;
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

    /* 6. Handkarten des Spielers (gefächert am vorderen Tischrand, zur Kamera geneigt) */
    var handCont = document.getElementById('hand');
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
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (composer) composer.setSize(w, h);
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
      comp.setSize(w, h);
      comp.addPass(new addonsCache.RenderPass(scene, camera));

      if (qualityTier === 'high' && addonsCache.SSAOPass) {
        var ssao = new addonsCache.SSAOPass(scene, camera, w, h);
        ssao.kernelRadius = 0.42;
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
          qualityTier === 'high' ? 0.24 : 0.20,
          0.42,
          0.88
        );
        comp.addPass(bloom);
      }

      if (addonsCache.ShaderPass) {
        var CinemaShader = {
          uniforms: {
            tDiffuse: { value: null },
            uTime: { value: 0 },
            uResolution: { value: new THREE.Vector2(w, h) },
            uDof: { value: qualityTier === 'high' ? 1.0 : 0.0 },
            uGrain: { value: qualityTier === 'high' ? 0.022 : 0.012 }
          },
          vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
          fragmentShader: [
            'uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uResolution; uniform float uDof; uniform float uGrain;',
            'varying vec2 vUv;',
            'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
            'void main() {',
            '  vec4 base = texture2D(tDiffuse, vUv);',
            '  vec3 col = base.rgb;',
            '  if (uDof > 0.5) {',
            '    float blurAmt = smoothstep(0.32, 0.52, abs(vUv.y - 0.52)) * 1.4;',
            '    if (blurAmt > 0.05) {',
            '      vec2 px = blurAmt / uResolution;',
            '      vec3 b = (texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb) * 0.25;',
            '      col = mix(col, b, 0.35);',
            '    }',
            '  }',
            '  // Subtiles Film-Grading: kühle Schatten, warme Lichter',
            '  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));',
            '  vec3 coolShadow = vec3(0.94, 0.98, 1.08);',
            '  vec3 warmHi = vec3(1.05, 1.00, 0.94);',
            '  col *= mix(coolShadow, warmHi, smoothstep(0.08, 0.65, lum));',
            '  // Dezente Vignette',
            '  float dist = length((vUv - vec2(0.5, 0.48)) * vec2(1.15, 1.0));',
            '  col *= mix(1.0, smoothstep(1.28, 0.46, dist * 0.72 + 0.12), 0.26);',
            '  // Subtiles Filmkorn',
            '  float g = (hash(vUv * uResolution + fract(uTime) * 31.7) - 0.5) * uGrain;',
            '  col = max(vec3(0.0), col + g);',
            '  gl_FragColor = vec4(col, base.a);',
            '}'
          ].join('\n')
        };
        cinemaPass = new addonsCache.ShaderPass(CinemaShader);
        comp.addPass(cinemaPass);
      }

      comp.addPass(new addonsCache.OutputPass());
      composer = comp;
    } catch (e) {
      disposeComposer();
    }
  }

  function setQuality(tier) {
    if (tier !== 'high' && tier !== 'medium' && tier !== 'low') return qualityTier;
    qualityTier = tier;
    if (viewportEl) viewportEl.setAttribute('data-quality', qualityTier);
    if (envHandle && envHandle.setQuality) envHandle.setQuality(qualityTier);
    if (renderer && viewportEl) {
      var w = Math.max(320, viewportEl.clientWidth || 1280);
      var h = Math.max(240, viewportEl.clientHeight || 720);
      var dprCap = qualityTier === 'high' ? 2 : (qualityTier === 'medium' ? 1.5 : 1);
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, dprCap));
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
    if (cinemaPass && cinemaPass.uniforms && cinemaPass.uniforms.uTime) {
      cinemaPass.uniforms.uTime.value = elapsedSec;
    }

    if (composer) composer.render();
    else renderer.render(scene, camera);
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

      try {
        renderer = new THREE.WebGLRenderer({
          canvas: canvasEl,
          antialias: !softwareMode && !mobileMode,
          alpha: false,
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
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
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
    }).catch(function () {
      mounting = false;
      teardown();
      document.body.setAttribute('data-table3d-fallback', '1');
      return { ok: false, fallback: 'cam', reason: 'three-load-failed' };
    });
  }

  function teardown() {
    active = false;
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
    viewportEl = null;
    canvasEl = null;
    hoverPillEl = null;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('dc-3d');
    }
  }

  function afterRender() {
    if (active) syncBoard();
  }

  global.DCTable3D = {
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
