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
    minPitchDeg: 26,
    maxPitchDeg: 74,
    minDistance: 6.2,
    maxDistance: 16.5,
    minTargetX: -3.2,
    maxTargetX: 3.2,
    minTargetZ: -2.2,
    maxTargetZ: 2.6
  };

  var DEFAULT_CAM = {
    yawDeg: 0,
    pitchDeg: 35,
    distance: 14.8,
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
    enemySupportZ: -3.95,
    enemyFrontZ: -2.20,
    enemyNmlZ: -0.80,
    myNmlZ: 0.20,
    myFrontZ: 1.55,
    mySupportZ: 3.18,
    handZ: 4.72,
    handY: 0.78,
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

  /* ---------- Zustand ---------- */
  var active = false;
  var mounting = false;
  var softwareMode = false;
  var mobileMode = false;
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

  function createCardMesh(key, info, geo, pos, rot, domEl, meta) {
    var topTex = getCardTexture(info);
    var botTex = getBackTexture();
    var edgeColor = info.picked ? 0xffcf5c : (info.targetable ? 0xff6b4a : 0x3b2d20);
    var edgeMat = new THREE.MeshStandardMaterial({ color: edgeColor, roughness: 0.65, metalness: info.picked ? 0.5 : 0.1 });
    var topMat = new THREE.MeshStandardMaterial({ map: topTex || null, color: 0xffffff, emissive: 0xffffff, emissiveMap: topTex || null, emissiveIntensity: 0.72, roughness: 0.52, metalness: 0.05 });
    var botMat = new THREE.MeshStandardMaterial({ map: botTex || null, color: 0xffffff, roughness: 0.6, metalness: 0.05 });
    /* BoxGeometry faces: +x, -x, +y (top), -y (bottom), +z, -z */
    var mesh = new THREE.Mesh(geo, [edgeMat, edgeMat, topMat, botMat, edgeMat, edgeMat]);
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);
    /* Einheiten auf dem Brett leicht zur Kamera aufrichten und etwas groesser,
       damit Vorderseite (Bild, Name, ATK/DEF) in der Uebersicht lesbar bleibt. */
    var boardKind = meta && (meta.kind === 'card' || meta.kind === 'support');
    if (boardKind) {
      mesh.rotation.x = (rot.x || 0) + 0.46;
      mesh.scale.set(1.16, 1, 1.16);
      mesh.position.y = pos.y + 0.16;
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
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3.2;
    var m = 8, L = 22;
    // Dezente Bleistift-/Tusche-Eckwinkel
    [[m, m, 1, 1], [128 - m, m, -1, 1], [m, 176 - m, 1, -1], [128 - m, 176 - m, -1, -1]].forEach(function (k) {
      ctx.beginPath();
      ctx.moveTo(k[0] + k[2] * L, k[1]);
      ctx.lineTo(k[0], k[1]);
      ctx.lineTo(k[0], k[1] + k[3] * L);
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(m + 2, m + 2, 128 - 2 * m - 4, 176 - 2 * m - 4);
    slotInkTex = new THREE.CanvasTexture(c);
    return slotInkTex;
  }

  function createEmptySlotMesh(pos, domEl, meta) {
    var highlight = domEl && (domEl.classList.contains('drop-ok') || domEl.classList.contains('valid-target') || domEl.classList.contains('targetable'));
    var inkTex = getSlotInkTexture();
    var mat = new THREE.MeshBasicMaterial({
      color: highlight ? 0xffcf5c : 0x3b2412,
      map: inkTex || null,
      transparent: true,
      opacity: highlight ? 0.88 : 0.42,
      depthWrite: false
    });
    var mesh = new THREE.Mesh(sharedSlotGeo, mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(pos.x, 0.044, pos.z);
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
    mesh.position.set(pos.x, 0.036 + height * 0.5, pos.z);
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
          createCardMesh(
            'uid:' + info.uid,
            info,
            sharedCardGeo,
            { x: x, y: 0.055, z: cfg.z },
            { x: 0, y: 0, z: 0 },
            el,
            { kind: 'card', side: cfg.side, section: 'support', row: i }
          );
        } else {
          createEmptySlotMesh({ x: x, z: cfg.z }, el, { side: cfg.side, section: 'support', row: i });
        }
      }
    });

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
            { x: x, y: 0.058 + subRow * 0.02, z: z },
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
        createCardMesh(
          'uid:' + info.uid,
          info,
          sharedNmlGeo,
          { x: x, y: 0.056, z: cfg.z },
          { x: 0, y: 0, z: 0 },
          el,
          { kind: 'nml', side: cfg.side, section: sec, row: row }
        );
      }
    });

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
          { x: LAYOUT.doctrineX, y: 0.08, z: cfg.zs[i] },
          { x: 0.16, y: 0, z: 0 },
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

    /* Karten-Hover sanft anheben & zur Kamera neigen */
    var keys = Object.keys(cardMeshes);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var cm = cardMeshes[k];
      var isHov = (k === hoveredKey);
      var targetLift = isHov ? (cm.kind === 'hand' ? 0.48 : 0.34) : 0;
      cm.curLift += (targetLift - cm.curLift) * lerpK;
      cm.mesh.position.y = cm.basePos.y + ((cm.kind === 'card' || cm.kind === 'support') ? 0.16 : 0) + cm.curLift;
      var sc = 1 + (cm.curLift > 0.01 ? (cm.kind === 'hand' ? 0.16 : 0.10) * (cm.curLift / (cm.kind === 'hand' ? 0.48 : 0.34)) : 0);
      var baseSc = (cm.kind === 'card' || cm.kind === 'support') ? 1.16 : 1;
      cm.mesh.scale.set(sc * baseSc, 1, sc * baseSc);
      if (cm.kind !== 'hand') {
        var tilt = (cm.kind === 'card' || cm.kind === 'support') ? 0.46 : 0;
        cm.mesh.rotation.x = cm.baseRot.x + tilt + (cm.curLift / 0.34) * 0.28;
      }
    }

    if (envHandle && envHandle.update) {
      envHandle.update((ts - startMs) / 1000, rm);
    }

    renderer.render(scene, camera);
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

    return loadThree().then(function (T) {
      THREE = T;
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

      if (THREE.ACESFilmicToneMapping != null) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.96;
      }
      if (!softwareMode && !mobileMode && renderer.shadowMap) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
      if (global.DCTable3DScene && global.DCTable3DScene.buildEnvironment) {
        envHandle = global.DCTable3DScene.buildEnvironment(THREE, scene, {
          software: softwareMode || mobileMode,
          shadows: !softwareMode && !mobileMode,
          assetBase: 'assets/'
        });
      }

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
    resize: resize,
    isActive: function () { return active; },
    isSoftware: function () { return softwareMode; },
    projectRef: projectRef,
    raycastAt: raycastAt,
    getCardMesh: function (uid) { return cardMeshes['uid:' + uid] ? cardMeshes['uid:' + uid].mesh : null; },
    getCameraState: function () { return clampOrbit(camTarget); },
    setCameraState: function (o) { camTarget = clampOrbit(o); camCurrent = clampOrbit(o); applyCamera(); },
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
