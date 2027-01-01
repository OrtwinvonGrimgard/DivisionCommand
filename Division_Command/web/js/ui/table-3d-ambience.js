/* Division Command – Ambiente für die 3D-Geländeansicht (rein kosmetisch).
 * Verirrte Granateinschläge rund um das Spielfeld, Laternen, Lagerfeuer, Leuchtfallschirme
 * und ferne Mündungsfeuer bei Nacht. Eigener, lokaler Zufallsgenerator – nie der Spiel-Seed,
 * damit Spielzustand und LAN-Determinismus unberührt bleiben. */
(function (global) {
  'use strict';

  // Spielfeld inkl. Decks/Friedhöfe/Doktrin-Stapel und Zeltsäume dahinter (Weltkoordinaten).
  var PLAY_BOUNDS = { minX: -7.3, maxX: 7.3, minZ: -6.7, maxZ: 6.0 };
  var OUTER = { minX: -16.5, maxX: 16.5, minZ: -12.5, maxZ: 12.0 };
  var IMPACT_MARGIN = 0.9; // Radius von Krater/Auswurf

  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isInsidePlayArea(x, z, margin) {
    var m = margin || 0;
    return x > PLAY_BOUNDS.minX - m && x < PLAY_BOUNDS.maxX + m && z > PLAY_BOUNDS.minZ - m && z < PLAY_BOUNDS.maxZ + m;
  }

  /* Zufälliger Einschlagpunkt im Ring um das Spielfeld. */
  function pickImpactPoint(rng, avoid) {
    for (var tries = 0; tries < 40; tries++) {
      var side = Math.floor(rng() * 4);
      var x, z;
      if (side === 0) { x = PLAY_BOUNDS.minX - IMPACT_MARGIN - rng() * 7.5; z = OUTER.minZ + rng() * (OUTER.maxZ - OUTER.minZ); }
      else if (side === 1) { x = PLAY_BOUNDS.maxX + IMPACT_MARGIN + rng() * 7.5; z = OUTER.minZ + rng() * (OUTER.maxZ - OUTER.minZ); }
      else if (side === 2) { z = PLAY_BOUNDS.minZ - IMPACT_MARGIN - rng() * 5.0; x = PLAY_BOUNDS.minX - 4 + rng() * (PLAY_BOUNDS.maxX - PLAY_BOUNDS.minX + 8); }
      else { z = PLAY_BOUNDS.maxZ + IMPACT_MARGIN + rng() * 4.2; x = PLAY_BOUNDS.minX - 4 + rng() * (PLAY_BOUNDS.maxX - PLAY_BOUNDS.minX + 8); }
      if (x < OUTER.minX || x > OUTER.maxX || z < OUTER.minZ || z > OUTER.maxZ) continue;
      if (isInsidePlayArea(x, z, IMPACT_MARGIN)) continue;
      if (avoid && avoid.some(function (p) { return Math.hypot(p.x - x, p.z - z) < 1.6; })) continue;
      return { x: x, z: z };
    }
    return { x: PLAY_BOUNDS.maxX + 3.5, z: -1.0 };
  }

  function nextImpactDelay(rng, quality) {
    if (quality === 'low') return Infinity;
    var base = quality === 'medium' ? 11 : 6;
    var span = quality === 'medium' ? 22 : 16;
    return base + rng() * span; // high: 6–22 s, medium: 11–33 s
  }

  function makeRadialTexture(THREE, stops, size) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = c.height = size || 64;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx || !ctx.createRadialGradient) return null;
    var h = c.width / 2;
    var g = ctx.createRadialGradient(h, h, 0, h, h, h);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    var t = new THREE.CanvasTexture(c);
    return t;
  }

  function makeScorchTexture(THREE) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return null;
    var img = ctx.createImageData(128, 128);
    var rng = mulberry32(771);
    for (var y = 0; y < 128; y++) for (var x = 0; x < 128; x++) {
      var dx = (x - 64) / 64, dy = (y - 64) / 64;
      var r = Math.sqrt(dx * dx + dy * dy);
      var ang = Math.atan2(dy, dx);
      var wob = 0.78 + 0.10 * Math.sin(ang * 5.0 + 1.3) + 0.06 * Math.sin(ang * 9.0);
      var a = Math.max(0, Math.min(1, (wob - r) / 0.45));
      a = a * a * (3 - 2 * a);
      var core = Math.max(0, 1 - r / 0.35);
      var n = 0.85 + rng() * 0.3;
      var i = (y * 128 + x) * 4;
      img.data[i] = 34 * n + 40 * (1 - core); img.data[i + 1] = 27 * n + 30 * (1 - core); img.data[i + 2] = 20 * n + 18 * (1 - core);
      img.data[i + 3] = Math.round(215 * a * (0.55 + 0.45 * core));
    }
    ctx.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  }


  function makeSmokeTexture(THREE) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx || !ctx.createImageData) return null;
    var img = ctx.createImageData(128, 128);
    var lobes = [[0,0,0.61],[-0.30,-0.08,0.39],[0.30,-0.05,0.40],[-0.16,-0.30,0.39],[0.15,0.29,0.40],[-0.22,0.24,0.37],[0.18,-0.28,0.36],[0.33,0.20,0.32]];
    for (var y = 0; y < 128; y++) for (var x = 0; x < 128; x++) {
      var u = (x - 63.5) / 63.5, v = (y - 63.5) / 63.5;
      var density = 0;
      for (var l = 0; l < lobes.length; l++) {
        var L = lobes[l];
        var d = Math.hypot(u - L[0], v - L[1]) / L[2];
        var q = Math.max(0, Math.min(1, (1 - d) / 0.65));
        q = q * q * (3 - 2 * q);
        density = 1 - (1 - density) * (1 - q);
      }
      var n = Math.sin(u * 13.1 + Math.sin(v * 9.7) * 1.8) * Math.sin(v * 12.3 - u * 4.1);
      var edge = Math.max(0, Math.min(1, (0.98 - Math.hypot(u, v)) / 0.16));
      var alpha = Math.max(0, Math.min(1, density * 1.22)) * edge * (0.91 + 0.09 * n);
      var light = Math.max(0.62, Math.min(1, 0.85 - v * 0.14 - u * 0.06 + n * 0.045));
      var i = (y * 128 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(light * 255);
      img.data[i + 3] = Math.round(alpha * 255);
    }
    ctx.putImageData(img, 0, 0);
    var t = new THREE.CanvasTexture(c);
    return t;
  }

  function smooth(v) {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  }

  function create(opts) {
    var THREE = opts.THREE, scene = opts.scene;
    var getHeightAt = opts.getHeightAt;
    var quality = opts.quality || 'high';
    var disposables = opts.disposables || { geometries: [], materials: [], textures: [] };
    var seedLocal = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    var rng = mulberry32(seedLocal);
    var group = new THREE.Group();
    group.name = 'ambience';
    scene.add(group);

    var glowTex = makeRadialTexture(THREE, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,236,200,0.75)'], [0.6, 'rgba(255,200,130,0.22)'], [1, 'rgba(255,180,100,0)']]);
    var softTex = makeRadialTexture(THREE, [[0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
    var scorchTex = makeScorchTexture(THREE);
    var plumeTex = makeSmokeTexture(THREE) || makeRadialTexture(THREE, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.92)'], [0.75, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
    if (plumeTex && THREE.SRGBColorSpace) plumeTex.colorSpace = THREE.SRGBColorSpace;
    [glowTex, softTex, plumeTex, scorchTex].forEach(function (t) { if (t) disposables.textures.push(t); });

    function sprite(tex, color, blending, opacity) {
      var m = new THREE.SpriteMaterial({ map: tex, color: color, transparent: true, opacity: opacity == null ? 1 : opacity, depthWrite: false, blending: blending || THREE.NormalBlending, fog: true });
      disposables.materials.push(m);
      var s = new THREE.Sprite(m);
      s.raycast = function () {};
      return s;
    }

    /* ---------- Licht-Pool: genau 2 zusätzliche Punktlichter (Einschlag + Leuchtgranate) ---------- */
    var impactLight = new THREE.PointLight(0xffa24a, 0, 9, 1.7);
    var flareLight = new THREE.PointLight(0xdfe8ff, 0, 26, 1.25);
    impactLight.name = 'ambienceImpactLight'; flareLight.name = 'ambienceFlareLight';
    impactLight.castShadow = flareLight.castShadow = false;
    group.add(impactLight); group.add(flareLight);

    /* ---------- Nachtlichter ---------- */
    var nightGroup = new THREE.Group();
    nightGroup.name = 'ambienceNightLights';
    group.add(nightGroup);
    var daySmokeGroup = new THREE.Group();
    group.add(daySmokeGroup);

    var poleMat = new THREE.MeshStandardMaterial({ color: 0x3a2e22, roughness: 0.9 });
    var ironMat = new THREE.MeshStandardMaterial({ color: 0x23211d, roughness: 0.6, metalness: 0.5 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x3a2a14, emissive: 0xffb454, emissiveIntensity: 0, roughness: 0.35 });
    var emberMat = new THREE.MeshStandardMaterial({ color: 0x2a1408, emissive: 0xff6a1e, emissiveIntensity: 0, roughness: 0.8 });
    var logMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.95 });
    [poleMat, ironMat, glassMat, emberMat, logMat].forEach(function (m) { disposables.materials.push(m); });
    var poleGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.20, 6);
    var lampGeo = new THREE.BoxGeometry(0.034, 0.046, 0.034);
    var capGeo = new THREE.ConeGeometry(0.030, 0.018, 6);
    var stoneGeo = new THREE.DodecahedronGeometry(0.018, 0);
    var logGeo = new THREE.CylinderGeometry(0.009, 0.011, 0.11, 5);
    [poleGeo, lampGeo, capGeo, stoneGeo, logGeo].forEach(function (g) { disposables.geometries.push(g); });

    var poolTex = makeRadialTexture(THREE, [[0, 'rgba(255,255,255,0.85)'], [0.3, 'rgba(255,220,170,0.42)'], [0.7, 'rgba(255,190,120,0.10)'], [1, 'rgba(255,180,100,0)']]);
    if (poolTex) disposables.textures.push(poolTex);
    var groundLights = opts.groundLightUniforms || null;
    var groundLightEntries = [];
    function registerGroundLight(x, z, radius) {
      if (!groundLights || groundLightEntries.length >= groundLights.uGroundLights.value.length) return null;
      var v = groundLights.uGroundLights.value[groundLightEntries.length];
      v.set(x, z, radius, 0);
      groundLightEntries.push(v);
      groundLights.uGroundLightCount.value = groundLightEntries.length;
      return v;
    }
    function syncGroundLights() {
      if (groundLights) groundLights.uGroundLightEnabled.value = enabled && tod === 'night' ? 1 : 0;
    }

    /* Leuchtschein nur in der Tiefe zur Kamera versetzen: Bildposition bleibt gleich,
       nahe Bodenunebenheiten schneiden den Schein nicht mehr hart ab. */
    function softenGlow(sp, offset) {
      sp.material.onBeforeCompile = function (shader) {
        shader.vertexShader = shader.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', [
          'float glowLen = max(length(mvPosition.xyz), 0.001);',
          'float glowShift = min(' + offset.toFixed(3) + ', max(0.0, glowLen - 0.25));',
          'gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1.0 - glowShift / glowLen), 1.0);'
        ].join('\n'));
      };
      sp.material.customProgramCacheKey = function () { return 'ambience-soft-glow-' + offset.toFixed(3); };
      sp.renderOrder = 5;
    }

    var poolGeo = null;
    if (!groundLights) {
      poolGeo = new THREE.PlaneGeometry(1, 1);
      disposables.geometries.push(poolGeo);
    }
    var lanterns = [];
    function addLantern(x, z, kind) {
      var g = new THREE.Group();
      var y = getHeightAt(x, z);
      g.position.set(x, y, z);
      var lampY;
      if (kind === 'hang') {
        var post = new THREE.Mesh(poleGeo, poleMat); post.position.y = 0.10; g.add(post);
        var arm = new THREE.Mesh(poleGeo, poleMat); arm.scale.set(1, 0.32, 1); arm.rotation.z = Math.PI / 2; arm.position.set(0.03, 0.195, 0); g.add(arm);
        lampY = 0.15;
        var lamp = new THREE.Mesh(lampGeo, glassMat); lamp.position.set(0.06, lampY, 0); g.add(lamp);
        var cap = new THREE.Mesh(capGeo, ironMat); cap.position.set(0.06, lampY + 0.03, 0); g.add(cap);
        g.userData.lampX = 0.06;
      } else {
        var p2 = new THREE.Mesh(poleGeo, poleMat); p2.scale.y = 0.55; p2.position.y = 0.055; g.add(p2);
        lampY = 0.125;
        var lamp2 = new THREE.Mesh(lampGeo, glassMat); lamp2.scale.setScalar(0.85); lamp2.position.y = lampY; g.add(lamp2);
        g.userData.lampX = 0;
      }
      var glow = sprite(glowTex, 0xffb25a, THREE.AdditiveBlending, 0);
      glow.position.set(g.userData.lampX, lampY + 0.025, 0);
      glow.scale.setScalar(0.15);
      softenGlow(glow, 0.18);
      g.add(glow);
      g.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.raycast = function () {}; } });
      var lightEntry = registerGroundLight(x + g.userData.lampX, z, 0.62);
      var pool = null;
      if (!lightEntry) {
      if (!poolGeo) { poolGeo = new THREE.PlaneGeometry(1, 1); disposables.geometries.push(poolGeo); }
      pool = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffa24e, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
      disposables.materials.push(pool.material);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(g.userData.lampX, 0.012, 0);
      pool.scale.setScalar(0.95);
      pool.raycast = function () {};
      pool.renderOrder = 1;
      g.add(pool);
      }
      nightGroup.add(g);
      lanterns.push({ pool: pool, glow: glow, light: lightEntry, phase: rng() * 10, speed: 0.8 + rng() * 0.9 });
    }

    var fires = [];
    function addFire(x, z) {
      var g = new THREE.Group();
      var y = getHeightAt(x, z);
      g.position.set(x, y, z);
      for (var i = 0; i < 7; i++) {
        var st = new THREE.Mesh(stoneGeo, ironMat);
        var a = i / 7 * Math.PI * 2;
        st.position.set(Math.cos(a) * 0.055, 0.008, Math.sin(a) * 0.055);
        st.scale.setScalar(0.7 + (i % 3) * 0.15);
        g.add(st);
      }
      for (var l = 0; l < 3; l++) {
        var lg = new THREE.Mesh(logGeo, logMat);
        lg.rotation.set(Math.PI / 2, 0, l * 1.05);
        lg.position.y = 0.012;
        g.add(lg);
      }
      var ember = new THREE.Mesh(stoneGeo, emberMat); ember.scale.set(1.6, 0.6, 1.6); ember.position.y = 0.012; g.add(ember);
      var flame = sprite(glowTex, 0xff8a32, THREE.AdditiveBlending, 0);
      flame.position.y = 0.06; flame.scale.set(0.17, 0.24, 1); g.add(flame);
      var flameCore = sprite(glowTex, 0xffd58a, THREE.AdditiveBlending, 0);
      flameCore.position.y = 0.045; flameCore.scale.set(0.09, 0.13, 1); g.add(flameCore);
      var glow = sprite(glowTex, 0xff9440, THREE.AdditiveBlending, 0);
      glow.position.y = 0.05; glow.scale.setScalar(0.42); g.add(glow);
      glow.position.y = 0.10;
      softenGlow(glow, 0.42);
      softenGlow(flame, 0.18);
      softenGlow(flameCore, 0.14);
      var fireLight = registerGroundLight(x, z, 0.55);
      g.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.raycast = function () {}; } });
      nightGroup.add(g);
      var smoke = [];
      for (var s = 0; s < 5; s++) {
        var sp = sprite(softTex, 0x8a847a, THREE.NormalBlending, 0);
        sp.userData.t = s / 5;
        daySmokeGroup.add(sp);
        smoke.push(sp);
      }
      fires.push({ x: x, y: y, z: z, flame: flame, core: flameCore, glow: glow, smoke: smoke, light: fireLight, phase: rng() * 10 });
    }

    // Platzierung: Laternen an Zelten/Stellungen hinter den Support-Reihen, Feuer neben Zelten.
    var sites = opts.scenerySites || [];
    sites.forEach(function (q, i) {
      var sgn = q.cz < 0 ? -1 : 1;
      var lx = q.cx + (q.cz < 0 ? -1 : 1) * 0.62;
      var lz = q.cz + sgn * 0.10;
      if (!isInsidePlayArea(lx, lz, -0.0) || true) addLantern(lx, lz, (i % 3 === 0) ? 'post' : 'hang');
    });
    // Feuer: je Seite zwei, hinter den Zelten
    [[-3.0, 5.55], [3.0, 5.55], [-3.0, -6.35], [3.0, -6.35]].forEach(function (p) { addFire(p[0], p[1]); });
    // Laternen an den Gebäuderändern links/rechts
    [[-7.9, 3.9], [7.9, -3.6], [-7.8, -1.2], [7.8, 1.4]].forEach(function (p) { addLantern(p[0], p[1], 'hang'); });

    /* ---------- Leuchtfallschirm ---------- */
    var flare = { active: false, t: 0, dur: 26, x: 0, y: 0, z: 0, next: 14 + rng() * 16 };
    var flareSprite = sprite(glowTex, 0xf4f6ff, THREE.AdditiveBlending, 0);
    var flareHalo = sprite(glowTex, 0xc8d8ff, THREE.AdditiveBlending, 0);
    var chuteMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c0, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    disposables.materials.push(chuteMat);
    var chuteGeo = new THREE.SphereGeometry(0.11, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    disposables.geometries.push(chuteGeo);
    var chute = new THREE.Mesh(chuteGeo, chuteMat);
    chute.raycast = function () {};
    flareSprite.visible = flareHalo.visible = chute.visible = false;
    group.add(flareSprite); group.add(flareHalo); group.add(chute);

    /* ---------- Ferne Mündungsfeuer am Horizont ---------- */
    var horizon = [];
    for (var h = 0; h < 7; h++) {
      var hs = sprite(glowTex, 0xffc27a, THREE.AdditiveBlending, 0);
      var hx = -20 + rng() * 40, hz = -17.5 - rng() * 1.2;
      hs.position.set(hx, getHeightAt(Math.max(-23, Math.min(23, hx)), -18.5) + 0.25 + rng() * 0.2, hz);
      hs.scale.setScalar(0.5 + rng() * 0.5);
      hs.visible = false;
      group.add(hs);
      horizon.push({ sp: hs, t: 0, life: 0, next: 2 + rng() * 8 });
    }

    /* ---------- Einschläge ---------- */
    var MAXP = quality === 'high' ? 220 : 120;
    var pGeo = new THREE.BufferGeometry();
    var pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 4), pSize = new Float32Array(MAXP);
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(pCol, 4));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
    disposables.geometries.push(pGeo);
    var pMat = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: softTex }, uScale: { value: 600 } },
      vertexShader: [
        'attribute vec4 aColor; attribute float aSize; varying vec4 vC;',
        'uniform float uScale;',
        'void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position,1.0);',
        'gl_PointSize = aSize * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uTex; varying vec4 vC;',
        'void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a);',
        '#include <tonemapping_fragment>',
        '#include <colorspace_fragment>',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false
    });
    disposables.materials.push(pMat);
    var points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    points.raycast = function () {};
    group.add(points);
    var parts = [];
    for (var pi = 0; pi < MAXP; pi++) parts.push({ alive: false });

    function spawnParticle(x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav, drag, add) {
      for (var i = 0; i < MAXP; i++) {
        var p = parts[i];
        if (p.alive) continue;
        p.alive = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz;
        p.age = 0; p.life = life; p.size = size; p.grow = grow; p.r = r; p.g = g; p.b = b; p.a = a; p.grav = grav; p.drag = drag;
        return p;
      }
      return null;
    }

    var plume = [];
    for (var pli = 0; pli < 96; pli++) {
      var ps = sprite(plumeTex, 0x6b6258, THREE.NormalBlending, 0);
      ps.visible = false;
      group.add(ps);
      plume.push({ sp: ps, alive: false });
    }
    function spawnPlume(x, y, z, vx, vy, vz, life, size, grow, color, alpha, grav, drag, additive) {
      for (var i = 0; i < plume.length; i++) {
        var p = plume[i];
        if (p.alive) continue;
        p.alive = true; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz;
        p.age = 0; p.life = life; p.size = size; p.grow = grow; p.a = alpha; p.grav = grav; p.drag = drag;
        p.sp.visible = true;
        p.sp.material.color.setHex(color);
        p.sp.material.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        p.sp.material.opacity = 0;
        p.sp.position.set(x, y, z);
        p.sp.scale.setScalar(size);
        return;
      }
    }

    var flash = sprite(glowTex, 0xffd9a0, THREE.AdditiveBlending, 0);
    flash.visible = false;
    group.add(flash);
    var flashCore = sprite(glowTex, 0xfff4dc, THREE.AdditiveBlending, 0);
    flashCore.visible = false;
    group.add(flashCore);
    flash.material.color.setHex(0xffa32c);
    flashCore.material.color.setHex(0xfff1b5);
    flashCore.material.blending = THREE.NormalBlending;
    flash.material.toneMapped = flashCore.material.toneMapped = false;
    flash.material.fog = flashCore.material.fog = false;
    flash.renderOrder = 5;
    flashCore.renderOrder = 6;

    var decalGeo = new THREE.PlaneGeometry(1, 1);
    decalGeo.rotateX(-Math.PI / 2);
    disposables.geometries.push(decalGeo);
    var MAXD = 10;
    var decals = [];
    for (var di = 0; di < MAXD; di++) {
      var dm = new THREE.MeshBasicMaterial({ map: scorchTex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      disposables.materials.push(dm);
      var dmesh = new THREE.Mesh(decalGeo, dm);
      dmesh.visible = false;
      dmesh.raycast = function () {};
      dmesh.renderOrder = 1;
      group.add(dmesh);
      decals.push(dmesh);
    }
    var decalIdx = 0;

    var impacts = [];
    var impactLog = [];
    var nextImpact = 4 + rng() * 5;
    var clock = 0;
    var gust = 0;
    var enabled = true;

    var viewCamera = null;
    var viewVector = THREE.Vector3 ? new THREE.Vector3() : null;

    function impactBoundary(x, z) {
      var choices = [
        { axis: 'x', sign: -1, edge: PLAY_BOUNDS.minX, dist: PLAY_BOUNDS.minX - x },
        { axis: 'x', sign: 1, edge: PLAY_BOUNDS.maxX, dist: x - PLAY_BOUNDS.maxX },
        { axis: 'z', sign: -1, edge: PLAY_BOUNDS.minZ, dist: PLAY_BOUNDS.minZ - z },
        { axis: 'z', sign: 1, edge: PLAY_BOUNDS.maxZ, dist: z - PLAY_BOUNDS.maxZ }
      ];
      choices.sort(function (b, c) { return c.dist - b.dist; });
      return choices[0];
    }

    function containImpact(q, size) {
      var b = q.bound;
      if (!b) return;
      var margin = Math.min(Math.max(0.1, b.dist), Math.max(0.15, size * 0.42));
      var limit = b.edge + b.sign * margin;
      if (b.sign * (q[b.axis] - limit) < 0) {
        q[b.axis] = limit;
        if (b.axis === 'x') { if (q.vx * b.sign < 0) q.vx = 0; }
        else if (q.vz * b.sign < 0) q.vz = 0;
      }
    }

    function visibleImpact(p) {
      if (!viewCamera || !viewVector) return true;
      viewVector.set(p.x, getHeightAt(p.x, p.z) + 0.8, p.z);
      viewVector.project(viewCamera);
      return Math.abs(viewVector.x) < 0.82 && viewVector.y > -0.76 && viewVector.y < 0.60 && viewVector.z > -1 && viewVector.z < 1;
    }

    function pickAutomaticImpact() {
      var fallback = null;
      for (var i = 0; i < 60; i++) {
        var p = pickImpactPoint(rng, impactLog.slice(-3));
        if (!fallback) fallback = p;
        if (visibleImpact(p)) return p;
      }
      return fallback;
    }

    function addImpactPlume(b, age0, kind, x, y, z, ox, oz, height, life, size, grow, color, alpha) {
      for (var i = 0; i < plume.length; i++) {
        var q = plume[i];
        if (q.alive) continue;
        q.alive = true; q.kind = kind; q.bound = b;
        q.ox = x; q.oy = y; q.oz = z;
        q.dx = ox; q.dz = oz; q.height = height;
        q.age = age0; q.life = life; q.size = size; q.grow = grow; q.a = alpha;
        q.vx = q.vy = q.vz = 0; q.drag = 0; q.grav = 0;
        q.driftX = 0; q.driftZ = 0;
        q.spin = (rng() - 0.5) * 0.32;
        q.sp.material.rotation = rng() * Math.PI * 2;
        q.baseColor = new THREE.Color(color);
        q.sp.material.color.copy(q.baseColor);
        q.sp.material.blending = THREE.NormalBlending;
        q.sp.material.opacity = 0;
        q.sp.renderOrder = kind === 'earth' ? 4 : (kind === 'smoke' ? 3 : 2);
        q.sp.visible = true;
        return q;
      }
      return null;
    }

    function triggerImpact(at) {
      if (quality === 'low') return null;
      var p = at ? { x: at.x, z: at.z } : pickAutomaticImpact();
      if (isInsidePlayArea(p.x, p.z, IMPACT_MARGIN * 0.5)) return null;
      var y = getHeightAt(p.x, p.z);
      var k = 0.92 + rng() * 0.18;
      var b = impactBoundary(p.x, p.z);
      impactLog.push({ x: p.x, z: p.z, t: clock });
      if (impactLog.length > 50) impactLog.shift();
      impacts.push({ x: p.x, y: y, z: p.z, age: 0, k: k });
      flash.position.set(p.x, y + 0.30 * k, p.z);
      flashCore.position.set(p.x, y + 0.25 * k, p.z);
      impactLight.position.set(p.x, y + 0.6, p.z);

      var nDirt = quality === 'high' ? 32 : 16;
      for (var i = 0; i < nDirt; i++) {
        var a = rng() * Math.PI * 2, sp = (0.45 + rng() * 1.15) * k;
        var up = (2.7 + rng() * 2.3) * k;
        var shade = 0.018 + rng() * 0.035;
        var dp = spawnParticle(p.x, y + 0.05, p.z, Math.cos(a) * sp, up, Math.sin(a) * sp, 1.0 + rng() * 0.65, 0.10 + rng() * 0.13, 0.5, shade * 1.35, shade, shade * 0.65, 1.0, -4.8, 0.35);
        if (dp) { dp.bound = b; dp.smoke = false; dp.ground = y; }
      }
      for (var f = 0; f < (quality === 'high' ? 10 : 5); f++) {
        var a4 = rng() * Math.PI * 2;
        var fp = spawnParticle(p.x, y + 0.12, p.z, Math.cos(a4) * rng() * 1.5, 1.4 + rng() * 1.8, Math.sin(a4) * rng() * 1.5, 0.28 + rng() * 0.25, 0.045, -0.3, 1.0, 0.55, 0.12, 1.0, -3.0, 0.2);
        if (fp) { fp.bound = b; fp.smoke = false; fp.ground = y; }
      }

      var dm = decals[decalIdx++ % MAXD];
      dm.position.set(p.x, y + 0.012, p.z);
      dm.rotation.y = rng() * Math.PI;
      var ds = (0.95 + rng() * 0.25) * k;
      dm.scale.set(ds * 1.3, 1, ds * 1.3);
      dm.visible = true;
      dm.material.opacity = 0.35;

      var nDust = quality === 'high' ? 8 : 5;
      for (var pd = 0; pd < nDust; pd++) {
        var ad = pd / nDust * Math.PI * 2;
        addImpactPlume(b, 0, 'dust', p.x, y, p.z, Math.cos(ad), Math.sin(ad), 0.12, 1.6 + rng() * 0.6, 0.65 * k, 1.0, 0x786957, 0.42);
      }
      var nSmoke = quality === 'high' ? 14 : 10;
      for (var sm = 0; sm < nSmoke; sm++) {
        var h = (sm + rng() * 0.65) / nSmoke;
        var level = sm / (nSmoke - 1);
        var colors = [0x5b5044, 0x6a6054, 0x756b5e, 0x62594f, 0x7d7264];
        addImpactPlume(b, 0, 'smoke', p.x, y, p.z,
          (rng() - 0.5) * 0.65, (rng() - 0.5) * 0.5,
          (0.25 + h * 1.95) * k,
          sm === nSmoke - 1 ? 4.85 : 3.4 + rng() * 1.4,
          (0.82 + level * 0.30 + rng() * 0.18) * k,
          0.75 + rng() * 0.35,
          colors[sm % colors.length], 0.94);
      }
      var nEarth = quality === 'high' ? 11 : 7;
      for (var pc = 0; pc < nEarth; pc++) {
        var eh = pc / (nEarth - 1);
        addImpactPlume(b, 0, 'earth', p.x, y, p.z,
          (rng() - 0.5) * (0.18 + eh * 0.38), (rng() - 0.5) * 0.22,
          (0.12 + eh * 2.15) * k,
          1.35 + rng() * 0.35,
          (0.72 + Math.sin(eh * Math.PI) * 0.20 + eh * 0.12) * k,
          0.35,
          pc % 3 === 0 ? 0x3b2c1e : (pc % 3 === 1 ? 0x2b2118 : 0x453424), 0.98);
      }
      if (opts.onBlast) opts.onBlast(p.x, p.z, 0.5 * k);
      gust = Math.min(1.6, gust + 0.9 * k);
      return p;
    }

    function startFlare() {
      flare.active = true; flare.t = 0;
      flare.x = (rng() < 0.5 ? -1 : 1) * (8 + rng() * 6);
      flare.z = -9.5 - rng() * 4;
      flare.y = 6.5 + rng() * 1.5;
      flare.dur = 24 + rng() * 8;
      flareSprite.visible = flareHalo.visible = chute.visible = true;
    }

    var tod = 'day';
    function setTimeOfDay(mode) {
      tod = mode === 'night' ? 'night' : 'day';
      syncGroundLights();
    }
    setTimeOfDay(opts.timeOfDay);

    var paused = false;
    function updateStep(dt, rm, pixelScale) {
      if (!enabled) return;
      nightGroup.visible = tod === 'night';
      if (paused) return;
      dt = Math.min(0.1, Math.max(0, dt || 0.016));
      clock += dt;
      var night = tod === 'night';
      if (pixelScale) pMat.uniforms.uScale.value = pixelScale;

      // Einschläge planen
      if (quality !== 'low' && !rm) {
        nextImpact -= dt;
        if (nextImpact <= 0) { triggerImpact(); nextImpact = nextImpactDelay(rng, quality); }
      }

      var flashAmt = 0;
      for (var ii = impacts.length - 1; ii >= 0; ii--) {
        var im = impacts[ii];
        im.age += dt;
        if (im.age < 0.32) {
          var ft = im.age;
          var fa = Math.pow(1 - ft / 0.32, 1.35);
          flashAmt = Math.max(flashAmt, fa);
          flash.visible = flashCore.visible = true;
          flash.material.opacity = fa;
          flashCore.material.opacity = fa;
          flash.scale.setScalar((2.5 + ft * 1.5) * im.k);
          flashCore.scale.setScalar((1.35 + ft * 0.8) * im.k);
          impactLight.position.set(im.x, im.y + 0.6, im.z);
        }
        if (im.age > 4.8) impacts.splice(ii, 1);
      }
      if (flashAmt <= 0) { flash.visible = flashCore.visible = false; impactLight.intensity = 0; }
      else impactLight.intensity = flashAmt * (night ? 16 : 12) ;
      decals.forEach(function (d) { if (d.visible && d.material.opacity < 0.85) d.material.opacity = Math.min(0.85, d.material.opacity + dt * 2.5); });

      // Partikel
      var n = 0;
      for (var i = 0; i < MAXP; i++) {
        var p = parts[i];
        if (!p.alive) continue;
        p.age += dt;
        if (p.age >= p.life) { p.alive = false; continue; }
        var dr = Math.max(0, 1 - p.drag * dt);
        p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr + p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.ground != null && p.y < p.ground) { p.alive = false; continue; }
        var t = p.age / p.life;
        var alpha = p.a * (t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35));
        containImpact(p, p.size);
        pPos[n * 3] = p.x; pPos[n * 3 + 1] = p.y; pPos[n * 3 + 2] = p.z;
        pCol[n * 4] = p.r; pCol[n * 4 + 1] = p.g; pCol[n * 4 + 2] = p.b; pCol[n * 4 + 3] = alpha;
        pSize[n] = p.size * (1 + t * p.grow);
        n++;
      }
      pGeo.setDrawRange(0, n);
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.aColor.needsUpdate = true;
      pGeo.attributes.aSize.needsUpdate = true;

      var windStrength = 0.34 + 0.06 * Math.sin(clock * 0.73);
      for (var qi = 0; qi < plume.length; qi++) {
        var q = plume[qi];
        if (!q.alive) continue;
        q.age += dt;
        if (q.age >= q.life) { q.alive = false; q.sp.visible = false; continue; }
        var qt = q.age / q.life;
        var rise = 1 - Math.exp(-q.age * 7.5);
        var sizeNow, opacity;
        if (q.kind === 'earth') {
          var fall = Math.max(0, q.age - 0.65);
          q.x = q.ox + q.dx * (0.3 + rise * 0.7);
          q.z = q.oz + q.dz * (0.3 + rise * 0.7);
          q.y = q.oy + 0.10 + q.height * rise * Math.max(0.35, 1 - fall * fall * 0.45);
          sizeNow = q.size * (0.45 + 0.55 * rise + qt * q.grow);
          opacity = q.a * (q.age < 0.65 ? 1 : 1 - smooth((q.age - 0.65) / (q.life - 0.65)));
        } else if (q.kind === 'dust') {
          var spread = 1 - Math.exp(-q.age * 3.5);
          q.x = q.ox + q.dx * (0.15 + spread * 0.85);
          q.z = q.oz + q.dz * (0.15 + spread * 0.85);
          q.y = q.oy + q.height + q.age * 0.06;
          sizeNow = q.size * (0.65 + spread * q.grow);
          opacity = q.a * (1 - smooth(qt));
        } else {
          var drift = smooth((q.age - 0.15) / 1.1);
          q.driftX += dt * windStrength * drift * (0.65 + q.height * 0.22);
          q.driftZ += dt * windStrength * 0.22 * drift;
          q.x = q.ox + q.dx * (0.35 + 0.65 * rise + qt * 0.7) + q.driftX;
          q.z = q.oz + q.dz * (0.35 + 0.65 * rise + qt * 0.7) + q.driftZ;
          q.y = q.oy + 0.12 + q.height * rise + Math.min(q.age, 5) * 0.10;
          sizeNow = q.size * (0.40 + 0.60 * (1 - Math.exp(-q.age * 5.0)) + qt * q.grow);
          opacity = q.a * smooth(q.age / 0.22) * (1 - smooth((qt - 0.48) / 0.52));
        }
        containImpact(q, sizeNow);
        q.sp.position.set(q.x, q.y, q.z);
        q.sp.scale.setScalar(sizeNow);
        q.sp.material.rotation += q.spin * dt;
        q.sp.material.opacity = opacity;
        q.sp.material.color.copy(q.baseColor);
        if (night) q.sp.material.color.multiplyScalar(0.48);
      }

      // Laternen-Flackern
      nightGroup.visible = night;
      lanterns.forEach(function (L) {
        var fl = 0.86 + 0.09 * Math.sin(clock * 7.3 * L.speed + L.phase) + 0.05 * Math.sin(clock * 17.1 + L.phase * 2.3);
        L.glow.material.opacity = night ? 0.95 * fl : 0;
        if (L.pool) L.pool.material.opacity = night ? 0.55 * fl : 0;
        if (L.light) L.light.w = night ? 0.30 * fl : 0;
      });
      glassMat.emissiveIntensity = night ? 2.4 : 0.0;
      emberMat.emissiveIntensity = night ? 2.2 + 0.5 * Math.sin(clock * 9.0) : 0.25;
      fires.forEach(function (F) {
        var fl = 0.8 + 0.14 * Math.sin(clock * 11.0 + F.phase) + 0.08 * Math.sin(clock * 23.0 + F.phase * 1.7);
        if (F.light) F.light.w = night ? 0.22 * fl : 0;
        F.flame.material.opacity = night ? 0.95 * fl : 0.35 * fl;
        F.core.material.opacity = night ? fl : 0.3 * fl;
        F.flame.material.blending = night ? THREE.AdditiveBlending : THREE.NormalBlending;
        if (!night) F.flame.material.color.setHex(0xd8642a);
        else F.flame.material.color.setHex(0xff8a32);
        F.glow.material.opacity = night ? 0.7 * fl : 0;
        F.flame.scale.set(0.17 * (0.9 + 0.15 * fl), 0.24 * (0.85 + 0.25 * fl), 1);
        F.smoke.forEach(function (s) {
          s.userData.t += dt * 0.16;
          if (s.userData.t > 1) s.userData.t -= 1;
          var u = s.userData.t;
          s.position.set(F.x + 0.10 * u + Math.sin(u * 6 + F.phase) * 0.03, F.y + 0.06 + u * 0.75, F.z + 0.04 * u);
          s.scale.setScalar(0.08 + u * 0.30);
          s.material.opacity = (night ? 0.16 : 0.30) * Math.sin(Math.PI * u);
        });
      });

      // Leuchtgranate
      if (night && quality !== 'low' && !rm) {
        if (!flare.active) { flare.next -= dt; if (flare.next <= 0) startFlare(); }
      }
      if (flare.active) {
        flare.t += dt;
        var u = flare.t / flare.dur;
        if (u >= 1 || !night) {
          flare.active = false; flareSprite.visible = flareHalo.visible = chute.visible = false; flareLight.intensity = 0;
          flare.next = 28 + rng() * 30;
        } else {
          var fy = flare.y - u * 4.2;
          var fx = flare.x + Math.sin(flare.t * 0.25) * 0.6 + flare.t * 0.03;
          var env = Math.min(1, flare.t / 1.2) * Math.min(1, (1 - u) / 0.18);
          var flick = 0.92 + 0.08 * Math.sin(flare.t * 13.0);
          flareSprite.position.set(fx, fy, flare.z);
          flareSprite.scale.setScalar(0.55 + 0.1 * flick);
          flareSprite.material.opacity = env * flick;
          flareHalo.position.set(fx, fy, flare.z);
          flareHalo.scale.setScalar(1.1);
          flareHalo.material.opacity = 0.35 * env;
          chute.position.set(fx, fy + 0.42, flare.z);
          chute.rotation.z = Math.sin(flare.t * 0.7) * 0.08;
          flareLight.position.set(fx, fy - 0.3, flare.z);
          flareLight.intensity = 9.0 * env * flick;
        }
      } else flareLight.intensity = 0;

      // Mündungsfeuer
      horizon.forEach(function (H) {
        if (!night || quality === 'low') { H.sp.visible = false; return; }
        if (H.life > 0) {
          H.t += dt;
          var a = H.t < 0.05 ? H.t / 0.05 : Math.max(0, 1 - (H.t - 0.05) / H.life);
          H.sp.visible = a > 0;
          H.sp.material.opacity = a * 0.9;
          if (H.t > H.life + 0.05) { H.life = 0; H.sp.visible = false; H.next = 1.5 + rng() * 7; }
        } else {
          H.next -= dt;
          if (H.next <= 0) { H.life = 0.12 + rng() * 0.25; H.t = 0; }
        }
      });

      gust = Math.max(0, gust - dt * 1.1);
      if (opts.windUniforms) opts.windUniforms.uGust.value = rm ? 0 : gust;
    }

    function update(dt, rm, pixelScale, camera) {
      if (camera) viewCamera = camera;
      syncGroundLights();
      if (!enabled) return;
      dt = Math.min(2, Math.max(0, dt || 0.016));
      if (dt <= 0.1 || paused) { updateStep(dt, rm, pixelScale); return; }
      var steps = Math.ceil(dt / 0.05);
      for (var i = 0; i < steps; i++) updateStep(dt / steps, rm, pixelScale);
    }

    function setQuality(q) {
      quality = q;
      if (q === 'low') { impacts.length = 0; parts.forEach(function (p) { p.alive = false; }); plume.forEach(function (p) { p.alive = false; p.sp.visible = false; }); decals.forEach(function (d) { d.visible = false; }); }
    }

    lanterns.forEach(function (L) { if (L.light) L.light.w = 0.30; });
    fires.forEach(function (F) { if (F.light) F.light.w = 0.22; });
    syncGroundLights();

    return {
      group: group,
      update: update,
      setTimeOfDay: setTimeOfDay,
      setQuality: setQuality,
      triggerImpact: triggerImpact,
      setPaused: function (v) { paused = !!v; },
      setEnabled: function (v) { enabled = !!v; group.visible = enabled; if (groundLights) syncGroundLights(); },
      showFlare: function () { startFlare(); flare.t = flare.dur * 0.25; },
      getState: function () {
        return {
          quality: quality, tod: tod, impacts: impactLog.map(function (p) { return { x: p.x, z: p.z }; }),
          lanterns: lanterns.length, fires: fires.length, flareActive: flare.active, seedLocal: seedLocal,
          nextImpact: nextImpact, clock: clock,
          activeImpacts: impacts.map(function (im) { return { x: im.x, y: im.y, z: im.z, age: im.age }; }),
          plume: plume.filter(function (q) { return q.alive; }).length, particles: parts.filter(function (p) { return p.alive; }).length
        };
      },
      playBounds: PLAY_BOUNDS
    };
  }

  global.DCTable3DAmbience = {
    create: create,
    PLAY_BOUNDS: PLAY_BOUNDS,
    isInsidePlayArea: isInsidePlayArea,
    pickImpactPoint: pickImpactPoint,
    nextImpactDelay: nextImpactDelay,
    mulberry32: mulberry32
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.DCTable3DAmbience;
})(typeof window !== 'undefined' ? window : globalThis);
