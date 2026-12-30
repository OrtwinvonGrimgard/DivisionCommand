/**
 * Division Command – 3D-Kartentisch: prozedurale Texturen und Gefechtsstand-Szene.
 * Orientiert am Titelbild (assets/title-back.jpg): dunkles Gefechtszelt mit roten
 * Samtvorhängen und Goldquasten, Holztisch mit rotem Brokattuch, abgenutzte Lagekarte,
 * flackernde Laterne, Bücher, Kiste, Feld-Funkgerät, Ordenskasten, Säbel und
 * brennendes Schlachtfeld im Sonnenuntergang.
 */
(function (global) {
  'use strict';

  /* Deterministischer PRNG für reproduzierbare Texturen ohne externe Bildlast. */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function createWoodTexture(THREE, software) {
    var sz = software ? 256 : 512;
    var c = makeCanvas(sz, sz);
    if (!c) return null;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    var rnd = mulberry32(7601);
    ctx.fillStyle = '#2b1910';
    ctx.fillRect(0, 0, sz, sz);
    for (var y = 0; y < sz; y += 2) {
      var wave = Math.sin(y * 0.045) * 10 + (rnd() - 0.5) * 8;
      var r = Math.max(18, Math.min(82, Math.round(46 + wave)));
      var g = Math.max(10, Math.min(50, Math.round(26 + wave * 0.55)));
      var b = Math.max(6, Math.min(30, Math.round(15 + wave * 0.35)));
      ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      ctx.fillRect(0, y, sz, 2);
    }
    ctx.strokeStyle = 'rgba(12, 6, 3, 0.32)';
    ctx.lineWidth = 1.5;
    for (var p = 1; p < 6; p++) {
      var py = Math.round((sz / 6) * p);
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(sz, py); ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createClothTexture(THREE, software) {
    var sz = software ? 256 : 512;
    var c = makeCanvas(sz, sz);
    if (!c) return null;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    var rnd = mulberry32(7602);
    var grad = ctx.createRadialGradient(sz * 0.5, sz * 0.5, sz * 0.08, sz * 0.5, sz * 0.5, sz * 0.72);
    grad.addColorStop(0, '#5a161e');
    grad.addColorStop(0.65, '#3d0d13');
    grad.addColorStop(1, '#24070a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sz, sz);

    /* Gewebtes Brokatmuster mit feinen Goldakzenten */
    var step = Math.round(sz / 12);
    ctx.strokeStyle = 'rgba(168, 124, 52, 0.16)';
    ctx.lineWidth = 1;
    for (var y = -step; y < sz + step; y += step) {
      for (var x = -step; x < sz + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + step * 0.5, y);
        ctx.lineTo(x + step, y + step * 0.5);
        ctx.lineTo(x + step * 0.5, y + step);
        ctx.lineTo(x, y + step * 0.5);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(180, 134, 56, 0.11)';
        ctx.beginPath();
        ctx.arc(x + step * 0.5, y + step * 0.5, step * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    /* Feine Stoffstruktur */
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (var i = 0; i < (software ? 600 : 1800); i++) {
      ctx.fillRect(rnd() * sz, rnd() * sz, 2, 1);
    }
    /* Goldborte am Rand */
    ctx.strokeStyle = 'rgba(196, 152, 68, 0.45)';
    ctx.lineWidth = Math.max(2, sz * 0.012);
    ctx.strokeRect(sz * 0.03, sz * 0.03, sz * 0.94, sz * 0.94);

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMapTexture(THREE, software) {
    var w = software ? 512 : 1024;
    var h = software ? 384 : 768;
    var c = makeCanvas(w, h);
    if (!c) return null;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    var rnd = mulberry32(7603);

    /* Gealtertes Pergament */
    var bg = ctx.createRadialGradient(w * 0.46, h * 0.52, w * 0.06, w * 0.5, h * 0.5, w * 0.68);
    bg.addColorStop(0, '#cfb584');
    bg.addColorStop(0.62, '#b69764');
    bg.addColorStop(1, '#81643c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    /* Altersflecken */
    for (var s = 0; s < 45; s++) {
      var sx = rnd() * w, sy = rnd() * h, sr = (0.02 + rnd() * 0.07) * w;
      var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, 'rgba(72, 46, 20, ' + (0.04 + rnd() * 0.07).toFixed(3) + ')');
      sg.addColorStop(1, 'rgba(72, 46, 20, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }

    /* Topographische Höhenlinien */
    ctx.strokeStyle = 'rgba(78, 54, 28, 0.24)';
    ctx.lineWidth = Math.max(1, w / 640);
    for (var k = 0; k < 14; k++) {
      var cx = (0.1 + rnd() * 0.8) * w;
      var cy = (0.1 + rnd() * 0.8) * h;
      var rx = (0.06 + rnd() * 0.14) * w;
      var ry = (0.05 + rnd() * 0.11) * h;
      for (var ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * (1 - ring * 0.26), ry * (1 - ring * 0.26), rnd() * Math.PI, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    /* Flusslauf */
    ctx.strokeStyle = 'rgba(68, 92, 96, 0.35)';
    ctx.lineWidth = Math.max(2, w / 220);
    ctx.beginPath();
    ctx.moveTo(w * 0.04, h * 0.56);
    ctx.bezierCurveTo(w * 0.28, h * 0.44, w * 0.52, h * 0.62, w * 0.72, h * 0.47);
    ctx.bezierCurveTo(w * 0.84, h * 0.39, w * 0.92, h * 0.50, w * 0.98, h * 0.44);
    ctx.stroke();

    /* Militärisches Planquadrat-Gitter */
    ctx.strokeStyle = 'rgba(58, 38, 18, 0.15)';
    ctx.lineWidth = 1;
    for (var gx = 1; gx < 12; gx++) {
      var x = (w / 12) * gx;
      ctx.beginPath(); ctx.moveTo(x, h * 0.03); ctx.lineTo(x, h * 0.97); ctx.stroke();
    }
    for (var gy = 1; gy < 8; gy++) {
      var y = (h / 8) * gy;
      ctx.beginPath(); ctx.moveTo(w * 0.03, y); ctx.lineTo(w * 0.97, y); ctx.stroke();
    }

    /* Knickfalten der Lagekarte */
    ctx.strokeStyle = 'rgba(42, 24, 10, 0.22)';
    ctx.lineWidth = 1.5;
    [0.33, 0.66].forEach(function (f) {
      ctx.beginPath(); ctx.moveTo(w * f, 0); ctx.lineTo(w * f, h); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();

    /* Taktische Frontlinie (Niemandsland-Mitte) */
    ctx.save();
    ctx.strokeStyle = 'rgba(138, 30, 24, 0.62)';
    ctx.lineWidth = Math.max(2, w / 280);
    ctx.setLineDash([w * 0.018, w * 0.012]);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, h * 0.475);
    ctx.lineTo(w * 0.92, h * 0.475);
    ctx.stroke();
    ctx.restore();

    /* Abschnitts-Trennlinien (Links | Mitte | Rechts) */
    ctx.save();
    ctx.strokeStyle = 'rgba(68, 42, 18, 0.40)';
    ctx.lineWidth = Math.max(1.5, w / 480);
    ctx.setLineDash([w * 0.01, w * 0.01]);
    [0.365, 0.635].forEach(function (fx) {
      ctx.beginPath();
      ctx.moveTo(w * fx, h * 0.16);
      ctx.lineTo(w * fx, h * 0.78);
      ctx.stroke();
    });
    ctx.restore();

    /* Äußerer Kartenrahmen + Kompassrose-Andeutung */
    ctx.strokeStyle = 'rgba(54, 34, 16, 0.65)';
    ctx.lineWidth = Math.max(2, w / 340);
    ctx.strokeRect(w * 0.025, h * 0.03, w * 0.95, h * 0.94);
    ctx.lineWidth = 1;
    ctx.strokeRect(w * 0.033, h * 0.04, w * 0.934, h * 0.92);

    /* Dezente Beschriftungen der Abschnitte auf der Karte */
    ctx.fillStyle = 'rgba(58, 34, 16, 0.48)';
    ctx.font = 'bold ' + Math.round(w * 0.016) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('LINKS', w * 0.23, h * 0.465);
    ctx.fillText('MITTE', w * 0.50, h * 0.465);
    ctx.fillText('RECHTS', w * 0.77, h * 0.465);
    ctx.font = 'bold ' + Math.round(w * 0.012) + 'px Georgia, serif';
    ctx.fillText('STELLUNG', w * 0.50, h * 0.09);
    ctx.fillText('STELLUNG', w * 0.50, h * 0.92);

    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createVelvetTexture(THREE, software) {
    var sz = software ? 128 : 256;
    var c = makeCanvas(sz, sz);
    if (!c) return null;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    for (var x = 0; x < sz; x++) {
      var fold = Math.sin((x / sz) * Math.PI * 10) * 0.5 + 0.5;
      var r = Math.round(34 + fold * 48);
      var g = Math.round(7 + fold * 11);
      var b = Math.round(10 + fold * 14);
      ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      ctx.fillRect(x, 0, 1, sz);
    }
    /* Goldborte unten */
    ctx.fillStyle = '#b98d3c';
    ctx.fillRect(0, sz - Math.round(sz * 0.08), sz, Math.round(sz * 0.05));
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createFallbackSunsetTexture(THREE) {
    var c = makeCanvas(512, 256);
    if (!c) return null;
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    var g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#160908');
    g.addColorStop(0.32, '#5c1f0e');
    g.addColorStop(0.62, '#d86618');
    g.addColorStop(0.76, '#ffb248');
    g.addColorStop(0.84, '#38190d');
    g.addColorStop(1, '#120806');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------- 3D-Requisiten am Tischrand (nie über Karten) ---------- */
  function buildLantern(THREE, disposables) {
    var g = new THREE.Group();
    var brass = new THREE.MeshStandardMaterial({ color: 0x9b7438, metalness: 0.72, roughness: 0.34 });
    var iron = new THREE.MeshStandardMaterial({ color: 0x26201c, metalness: 0.6, roughness: 0.55 });
    var glass = new THREE.MeshStandardMaterial({
      color: 0xffcf70, emissive: 0xff9a2e, emissiveIntensity: 1.55,
      transparent: true, opacity: 0.88, roughness: 0.2
    });
    var flameMat = new THREE.MeshBasicMaterial({ color: 0xffe49a });
    disposables.materials.push(brass, iron, glass, flameMat);

    var baseGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.24, 6);
    var glassGeo = new THREE.CylinderGeometry(0.34, 0.32, 0.82, 6);
    var roofGeo = new THREE.ConeGeometry(0.52, 0.42, 6);
    var capGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.18, 6);
    var ribGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.86, 5);
    var flameGeo = new THREE.SphereGeometry(0.14, 8, 8);
    disposables.geometries.push(baseGeo, glassGeo, roofGeo, capGeo, ribGeo, flameGeo);

    var base = new THREE.Mesh(baseGeo, iron); base.position.y = 0.12; g.add(base);
    var core = new THREE.Mesh(glassGeo, glass); core.position.y = 0.64; g.add(core);
    var flame = new THREE.Mesh(flameGeo, flameMat); flame.position.y = 0.60; flame.scale.set(0.8, 1.45, 0.8); g.add(flame);
    var roof = new THREE.Mesh(roofGeo, iron); roof.position.y = 1.24; g.add(roof);
    var cap = new THREE.Mesh(capGeo, brass); cap.position.y = 1.48; g.add(cap);

    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2;
      var rib = new THREE.Mesh(ribGeo, brass);
      rib.position.set(Math.cos(a) * 0.37, 0.64, Math.sin(a) * 0.37);
      g.add(rib);
    }
    g.userData.glassMat = glass;
    g.userData.flame = flame;
    return g;
  }

  function buildBooks(THREE, disposables) {
    var g = new THREE.Group();
    var covers = [0x3b1b16, 0x242b1d, 0x2d1e15];
    var pageMat = new THREE.MeshStandardMaterial({ color: 0xcab58a, roughness: 0.85 });
    disposables.materials.push(pageMat);
    var y = 0;
    for (var i = 0; i < 3; i++) {
      var w = 1.15 - i * 0.08, h = 0.18, d = 0.82 - i * 0.05;
      var covMat = new THREE.MeshStandardMaterial({ color: covers[i], roughness: 0.72, metalness: 0.08 });
      disposables.materials.push(covMat);
      var covGeo = new THREE.BoxGeometry(w, h, d);
      var pgGeo = new THREE.BoxGeometry(w * 0.94, h * 0.72, d * 0.94);
      disposables.geometries.push(covGeo, pgGeo);
      var book = new THREE.Group();
      var cov = new THREE.Mesh(covGeo, covMat);
      var pg = new THREE.Mesh(pgGeo, pageMat);
      pg.position.x = 0.03;
      book.add(cov); book.add(pg);
      book.position.y = y + h * 0.5;
      book.rotation.y = (i - 1) * 0.16;
      g.add(book);
      y += h;
    }
    return g;
  }

  function buildChest(THREE, disposables) {
    var g = new THREE.Group();
    var woodMat = new THREE.MeshStandardMaterial({ color: 0x2c1a10, roughness: 0.7 });
    var ironMat = new THREE.MeshStandardMaterial({ color: 0x2d2926, metalness: 0.7, roughness: 0.45 });
    var brassMat = new THREE.MeshStandardMaterial({ color: 0xb08a42, metalness: 0.78, roughness: 0.3 });
    disposables.materials.push(woodMat, ironMat, brassMat);

    var boxGeo = new THREE.BoxGeometry(1.25, 0.55, 0.85);
    var lidGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.25, 10, 1, false, 0, Math.PI);
    var strapGeo = new THREE.BoxGeometry(0.08, 0.58, 0.88);
    var lockGeo = new THREE.BoxGeometry(0.18, 0.18, 0.06);
    disposables.geometries.push(boxGeo, lidGeo, strapGeo, lockGeo);

    var box = new THREE.Mesh(boxGeo, woodMat); box.position.y = 0.275; g.add(box);
    var lid = new THREE.Mesh(lidGeo, woodMat);
    lid.rotation.z = Math.PI * 0.5;
    lid.rotation.y = Math.PI * 0.5;
    lid.position.y = 0.55;
    g.add(lid);
    [-0.44, 0.44].forEach(function (sx) {
      var strap = new THREE.Mesh(strapGeo, ironMat);
      strap.position.set(sx, 0.29, 0);
      g.add(strap);
    });
    var lock = new THREE.Mesh(lockGeo, brassMat);
    lock.position.set(0, 0.46, 0.44);
    g.add(lock);
    return g;
  }

  function buildFieldRadio(THREE, disposables) {
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0x262620, metalness: 0.55, roughness: 0.52 });
    var faceMat = new THREE.MeshStandardMaterial({ color: 0x1a1916, metalness: 0.45, roughness: 0.6 });
    var brassMat = new THREE.MeshStandardMaterial({ color: 0xa6813e, metalness: 0.78, roughness: 0.32 });
    var dialMat = new THREE.MeshStandardMaterial({ color: 0xffd078, emissive: 0xd98324, emissiveIntensity: 0.8 });
    disposables.materials.push(bodyMat, faceMat, brassMat, dialMat);

    var bodyGeo = new THREE.BoxGeometry(1.15, 0.76, 0.78);
    var faceGeo = new THREE.BoxGeometry(0.06, 0.62, 0.68);
    var knobGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.07, 10);
    var dialGeo = new THREE.BoxGeometry(0.04, 0.14, 0.36);
    var antGeo = new THREE.CylinderGeometry(0.012, 0.025, 2.9, 6);
    disposables.geometries.push(bodyGeo, faceGeo, knobGeo, dialGeo, antGeo);

    var body = new THREE.Mesh(bodyGeo, bodyMat); body.position.y = 0.38; g.add(body);
    var face = new THREE.Mesh(faceGeo, faceMat); face.position.set(-0.56, 0.38, 0); g.add(face);
    var dial = new THREE.Mesh(dialGeo, dialMat); dial.position.set(-0.58, 0.54, 0); g.add(dial);
    [-0.22, -0.07, 0.08, 0.23].forEach(function (kz) {
      var knob = new THREE.Mesh(knobGeo, brassMat);
      knob.rotation.z = Math.PI * 0.5;
      knob.position.set(-0.60, 0.26, kz);
      g.add(knob);
    });
    var ant = new THREE.Mesh(antGeo, brassMat);
    ant.position.set(0.25, 2.15, -0.18);
    ant.rotation.z = -0.16;
    ant.rotation.x = 0.08;
    g.add(ant);
    return g;
  }

  function buildMedalCase(THREE, disposables) {
    var g = new THREE.Group();
    var woodMat = new THREE.MeshStandardMaterial({ color: 0x2c160e, roughness: 0.55 });
    var velvetMat = new THREE.MeshStandardMaterial({ color: 0x260910, roughness: 0.92 });
    var goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a946, metalness: 0.85, roughness: 0.25 });
    var ribbonColors = [0x9e1b22, 0x1d4b82, 0x246b38, 0xa87c24, 0x6b2255];
    disposables.materials.push(woodMat, velvetMat, goldMat);

    var baseGeo = new THREE.BoxGeometry(1.25, 0.24, 1.55);
    var padGeo = new THREE.BoxGeometry(1.12, 0.06, 1.40);
    var lidGeo = new THREE.BoxGeometry(1.25, 0.10, 1.55);
    var ribGeo = new THREE.BoxGeometry(0.14, 0.03, 0.22);
    var medGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12);
    disposables.geometries.push(baseGeo, padGeo, lidGeo, ribGeo, medGeo);

    var base = new THREE.Mesh(baseGeo, woodMat); base.position.y = 0.12; g.add(base);
    var pad = new THREE.Mesh(padGeo, velvetMat); pad.position.y = 0.24; g.add(pad);

    /* Geöffneter Deckel schräg nach rechts hinten */
    var lid = new THREE.Mesh(lidGeo, woodMat);
    lid.position.set(0.70, 0.72, 0);
    lid.rotation.z = -1.25;
    g.add(lid);

    for (var row = 0; row < 2; row++) {
      for (var i = 0; i < 5; i++) {
        var rMat = new THREE.MeshStandardMaterial({ color: ribbonColors[(i + row * 2) % ribbonColors.length], roughness: 0.7 });
        disposables.materials.push(rMat);
        var rz = -0.52 + i * 0.26;
        var rx = row === 0 ? -0.24 : 0.22;
        var rib = new THREE.Mesh(ribGeo, rMat);
        rib.position.set(rx, 0.285, rz);
        g.add(rib);
        var med = new THREE.Mesh(medGeo, goldMat);
        med.position.set(rx - 0.11, 0.285, rz);
        g.add(med);
      }
    }
    return g;
  }

  function buildSabre(THREE, disposables) {
    var g = new THREE.Group();
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xbac4cc, metalness: 0.88, roughness: 0.22 });
    var brassMat = new THREE.MeshStandardMaterial({ color: 0xc29842, metalness: 0.82, roughness: 0.28 });
    var gripMat = new THREE.MeshStandardMaterial({ color: 0x24150e, roughness: 0.82 });
    disposables.materials.push(steelMat, brassMat, gripMat);

    var bladeGeo = new THREE.BoxGeometry(0.08, 0.025, 3.2);
    var guardGeo = new THREE.TorusGeometry(0.18, 0.028, 6, 12, Math.PI);
    var crossGeo = new THREE.BoxGeometry(0.38, 0.05, 0.07);
    var gripGeo = new THREE.CylinderGeometry(0.045, 0.052, 0.56, 8);
    disposables.geometries.push(bladeGeo, guardGeo, crossGeo, gripGeo);

    var blade = new THREE.Mesh(bladeGeo, steelMat); blade.position.set(0, 0.06, -0.45); g.add(blade);
    var cross = new THREE.Mesh(crossGeo, brassMat); cross.position.set(0, 0.07, 1.15); g.add(cross);
    var guard = new THREE.Mesh(guardGeo, brassMat);
    guard.position.set(0.08, 0.09, 1.42);
    guard.rotation.y = Math.PI * 0.5;
    g.add(guard);
    var grip = new THREE.Mesh(gripGeo, gripMat);
    grip.rotation.x = Math.PI * 0.5;
    grip.position.set(0, 0.07, 1.45);
    g.add(grip);
    return g;
  }

  function buildCurtains(THREE, software, disposables) {
    var g = new THREE.Group();
    var vTex = createVelvetTexture(THREE, software);
    if (vTex) disposables.textures.push(vTex);
    var velvetMat = new THREE.MeshStandardMaterial({
      color: 0x721922, map: vTex || null, roughness: 0.88, metalness: 0.05, side: THREE.DoubleSide
    });
    var goldMat = new THREE.MeshStandardMaterial({ color: 0xc89a3d, metalness: 0.72, roughness: 0.35 });
    disposables.materials.push(velvetMat, goldMat);

    var sideGeo = new THREE.CylinderGeometry(1.5, 2.2, 14.5, software ? 8 : 14, 1, true, -0.9, 1.8);
    var topGeo = new THREE.BoxGeometry(24, 2.2, 0.5);
    var trimGeo = new THREE.BoxGeometry(24, 0.16, 0.56);
    var tasselCordGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.75, 5);
    var tasselBulbGeo = new THREE.ConeGeometry(0.14, 0.42, 7);
    disposables.geometries.push(sideGeo, topGeo, trimGeo, tasselCordGeo, tasselBulbGeo);

    var leftCurt = new THREE.Mesh(sideGeo, velvetMat);
    leftCurt.position.set(-10.8, 3.8, -5.8);
    leftCurt.rotation.y = 0.6;
    g.add(leftCurt);

    var rightCurt = new THREE.Mesh(sideGeo, velvetMat);
    rightCurt.position.set(10.8, 3.8, -5.8);
    rightCurt.rotation.y = -0.6;
    g.add(rightCurt);

    var topValance = new THREE.Mesh(topGeo, velvetMat);
    topValance.position.set(0, 8.8, -7.2);
    g.add(topValance);

    var trim = new THREE.Mesh(trimGeo, goldMat);
    trim.position.set(0, 7.68, -7.15);
    g.add(trim);

    [-8.2, -5.2, -2.0, 2.0, 5.2, 8.2].forEach(function (tx) {
      var cord = new THREE.Mesh(tasselCordGeo, goldMat);
      cord.position.set(tx, 7.3, -7.1);
      g.add(cord);
      var bulb = new THREE.Mesh(tasselBulbGeo, goldMat);
      bulb.position.set(tx, 6.78, -7.1);
      g.add(bulb);
    });
    return g;
  }

  /* ---------- Hauptaufbau der Gefechtsstand-Szene ---------- */
  function buildEnvironment(THREE, scene, opts) {
    opts = opts || {};
    var software = !!opts.software;
    var assetBase = opts.assetBase || 'assets/';
    var disposables = { geometries: [], materials: [], textures: [] };

    /* 1. Hintergrund-Nebel & Beleuchtung */
    scene.background = new THREE.Color(0x130807);
    if (THREE.FogExp2) scene.fog = new THREE.FogExp2(0x1b0b08, 0.010);

    var ambient = new THREE.AmbientLight(0x6e4a38, 1.35);
    scene.add(ambient);

    var hemi = new THREE.HemisphereLight(0xffd2a4, 0x361d17, 1.35);
    scene.add(hemi);

    /* Sonnenuntergangs-Streiflicht aus der Zeltöffnung */
    var sunLight = new THREE.DirectionalLight(0xff9c48, 2.25);
    sunLight.position.set(0.8, 7.5, -10.5);
    if (!software && opts.shadows !== false) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 28;
      sunLight.shadow.camera.left = -10;
      sunLight.shadow.camera.right = 10;
      sunLight.shadow.camera.top = 9;
      sunLight.shadow.camera.bottom = -9;
      sunLight.shadow.bias = -0.0008;
    }
    scene.add(sunLight);

    /* Warmes Decken-Fülllicht für klare Kartenlesbarkeit */
    var fillLight = new THREE.DirectionalLight(0xffe9c8, 1.72);
    fillLight.position.set(0, 12.5, 4.5);
    scene.add(fillLight);

    /* Flackerndes Laternenlicht links */
    var lanternLight = new THREE.PointLight(0xffb446, 7.6, 24, 1.0);
    lanternLight.position.set(-7.6, 1.55, 2.4);
    scene.add(lanternLight);
    var rightRimLight = new THREE.PointLight(0xff9c4a, 3.4, 18, 1.0);
    rightRimLight.position.set(7.8, 2.4, 1.2);
    scene.add(rightRimLight);

    /* 2. Holztisch + rotes Brokattuch + abgenutzte Lagekarte */
    var woodTex = createWoodTexture(THREE, software);
    var clothTex = createClothTexture(THREE, software);
    var mapTex = createMapTexture(THREE, software);
    [woodTex, clothTex, mapTex].forEach(function (t) { if (t) disposables.textures.push(t); });

    var woodMat = new THREE.MeshStandardMaterial({ color: 0x4b2c1a, map: woodTex || null, roughness: 0.65, metalness: 0.08 });
    var clothMat = new THREE.MeshStandardMaterial({ color: 0xb42a36, map: clothTex || null, roughness: 0.82, metalness: 0.05 });
    var mapMat = new THREE.MeshStandardMaterial({ color: 0xe6cfa4, map: mapTex || null, roughness: 0.88, metalness: 0.02 });
    var brassMat = new THREE.MeshStandardMaterial({ color: 0xb68d3e, metalness: 0.78, roughness: 0.3 });
    disposables.materials.push(woodMat, clothMat, mapMat, brassMat);

    var tableGeo = new THREE.BoxGeometry(18.6, 0.62, 12.4);
    var clothGeo = new THREE.BoxGeometry(17.8, 0.04, 11.7);
    var mapGeo = new THREE.PlaneGeometry(13.4, 9.4);
    var pinGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.06, 10);
    disposables.geometries.push(tableGeo, clothGeo, mapGeo, pinGeo);

    var tableMesh = new THREE.Mesh(tableGeo, woodMat);
    tableMesh.position.set(0, -0.31, 0);
    tableMesh.receiveShadow = !software;
    tableMesh.name = 'table-wood';
    scene.add(tableMesh);

    var clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.position.set(0, 0.01, 0);
    clothMesh.receiveShadow = !software;
    clothMesh.name = 'table-cloth';
    scene.add(clothMesh);

    var mapMesh = new THREE.Mesh(mapGeo, mapMat);
    mapMesh.rotation.x = -Math.PI * 0.5;
    mapMesh.position.set(0, 0.036, -0.15);
    mapMesh.receiveShadow = !software;
    mapMesh.name = 'situation-map';
    scene.add(mapMesh);

    /* Vier Messing-Kartenbeschwerer an den Kartenecken */
    [[-6.45, -4.6], [6.45, -4.6], [-6.45, 4.3], [6.45, 4.3]].forEach(function (pt) {
      var pin = new THREE.Mesh(pinGeo, brassMat);
      pin.position.set(pt[0], 0.065, pt[1]);
      scene.add(pin);
    });


    /* 2b. Taktische Rahmen für Frontabschnitte (L/C/R) & Stellungen auf der Lagekarte */
    var zoneFrames = {};
    var frameMatBase = new THREE.MeshBasicMaterial({ color: 0xb68d3e, transparent: true, opacity: 0.24, depthWrite: false });
    disposables.materials.push(frameMatBase);
    function addZoneFrame(key, cx, cz, hw, hd) {
      var border = 0.045;
      var grp = new THREE.Group();
      var gH = new THREE.PlaneGeometry(hw * 2, border);
      var gV = new THREE.PlaneGeometry(border, hd * 2);
      disposables.geometries.push(gH, gV);
      var mat = frameMatBase.clone();
      disposables.materials.push(mat);
      var top = new THREE.Mesh(gH, mat); top.rotation.x = -Math.PI * 0.5; top.position.set(cx, 0.040, cz - hd); grp.add(top);
      var bot = new THREE.Mesh(gH, mat); bot.rotation.x = -Math.PI * 0.5; bot.position.set(cx, 0.040, cz + hd); grp.add(bot);
      var lft = new THREE.Mesh(gV, mat); lft.rotation.x = -Math.PI * 0.5; lft.position.set(cx - hw, 0.040, cz); grp.add(lft);
      var rgt = new THREE.Mesh(gV, mat); rgt.rotation.x = -Math.PI * 0.5; rgt.position.set(cx + hw, 0.040, cz); grp.add(rgt);
      grp.name = 'zone-frame-' + key;
      scene.add(grp);
      zoneFrames[key] = { group: grp, mat: mat };
    }
    [
      ['enemy:L', -3.65, -2.20, 1.62, 0.84],
      ['enemy:C',  0.00, -2.20, 1.62, 0.84],
      ['enemy:R',  3.65, -2.20, 1.62, 0.84],
      ['my:L',    -3.65,  1.55, 1.62, 0.84],
      ['my:C',     0.00,  1.55, 1.62, 0.84],
      ['my:R',     3.65,  1.55, 1.62, 0.84],
      ['enemy:support', 0, -3.95, 5.35, 0.76],
      ['my:support',    0,  3.18, 5.35, 0.76]
    ].forEach(function (z) { addZoneFrame(z[0], z[1], z[2], z[3], z[4]); });

    /* 3. Sonnenuntergangs-Hintergrund (Titelbild) + rote Samtvorhänge */
    var fallbackBgTex = createFallbackSunsetTexture(THREE);
    if (fallbackBgTex) disposables.textures.push(fallbackBgTex);
    var backdropMat = new THREE.MeshBasicMaterial({ map: fallbackBgTex || null, color: 0xf4cfa0, fog: false });
    disposables.materials.push(backdropMat);
    var backdropGeo = new THREE.PlaneGeometry(36, 19);
    disposables.geometries.push(backdropGeo);
    var backdrop = new THREE.Mesh(backdropGeo, backdropMat);
    backdrop.position.set(0, 3.9, -11.6);
    backdrop.name = 'sunset-backdrop';
    scene.add(backdrop);

    /* Echtes Titelbild nachladen, falls TextureLoader im Browser verfügbar */
    if (THREE.TextureLoader && typeof Image !== 'undefined') {
      try {
        var loader = new THREE.TextureLoader();
        loader.load(assetBase + 'title-back.jpg', function (loadedTex) {
          if (THREE.SRGBColorSpace) loadedTex.colorSpace = THREE.SRGBColorSpace;
          disposables.textures.push(loadedTex);
          backdropMat.map = loadedTex;
          backdropMat.color.setHex(0xffffff);
          backdropMat.needsUpdate = true;
        }, undefined, function () { /* Fallback-Sonnenuntergang bleibt aktiv */ });
      } catch (e) { /* headless/offline fallback */ }
    }

    var curtains = buildCurtains(THREE, software, disposables);
    scene.add(curtains);

    /* 4. Requisiten an den Tischrändern (außerhalb der Kartenfläche) */
    var lantern = buildLantern(THREE, disposables);
    lantern.position.set(-7.8, 0.03, 2.5);
    lantern.name = 'prop-lantern';
    scene.add(lantern);

    var books = buildBooks(THREE, disposables);
    books.position.set(-8.1, 0.03, 0.55);
    books.rotation.y = 0.25;
    books.name = 'prop-books';
    scene.add(books);

    var chest = buildChest(THREE, disposables);
    chest.position.set(-7.85, 0.03, -1.75);
    chest.rotation.y = 0.18;
    chest.name = 'prop-chest';
    scene.add(chest);

    var radio = buildFieldRadio(THREE, disposables);
    radio.position.set(7.85, 0.03, 0.45);
    radio.rotation.y = -0.22;
    radio.name = 'prop-radio';
    scene.add(radio);

    var medals = buildMedalCase(THREE, disposables);
    medals.position.set(7.95, 0.03, 2.75);
    medals.rotation.y = -0.28;
    medals.name = 'prop-medals';
    scene.add(medals);

    var sabre = buildSabre(THREE, disposables);
    sabre.position.set(8.35, 0.03, -2.15);
    sabre.rotation.y = -0.15;
    sabre.name = 'prop-sabre';
    scene.add(sabre);

    return {
      lantern: lantern,
      lanternLight: lanternLight,
      sunLight: sunLight,
      fillLight: fillLight,
      mapMesh: mapMesh,
      zoneFrames: zoneFrames,
      highlightZone: function (activeKey) {
        Object.keys(zoneFrames).forEach(function (k) {
          var zf = zoneFrames[k];
          if (!zf || !zf.mat) return;
          zf.mat.opacity = (k === activeKey) ? 0.68 : 0.24;
          zf.mat.color.setHex(k === activeKey ? 0xffcf5c : 0xb68d3e);
        });
      },
      update: function (timeSec, reducedMotion) {
        if (reducedMotion) {
          lanternLight.intensity = 7.4;
          if (lantern.userData.glassMat) lantern.userData.glassMat.emissiveIntensity = 1.5;
          return;
        }
        var flick = Math.sin(timeSec * 5.2) * 0.14 + Math.sin(timeSec * 12.7) * 0.07 + Math.sin(timeSec * 23.1) * 0.03;
        lanternLight.intensity = 7.5 + flick * 2.2;
        if (lantern.userData.glassMat) lantern.userData.glassMat.emissiveIntensity = 1.5 + flick * 0.55;
        if (lantern.userData.flame) lantern.userData.flame.scale.y = 1.42 + flick * 0.35;
      },
      dispose: function () {
        disposables.geometries.forEach(function (geo) { try { geo.dispose(); } catch (e) {} });
        disposables.materials.forEach(function (mat) { try { mat.dispose(); } catch (e) {} });
        disposables.textures.forEach(function (tex) { try { tex.dispose(); } catch (e) {} });
      }
    };
  }

  global.DCTable3DScene = {
    buildEnvironment: buildEnvironment,
    createWoodTexture: createWoodTexture,
    createClothTexture: createClothTexture,
    createMapTexture: createMapTexture,
    createVelvetTexture: createVelvetTexture
  };
})(typeof window !== 'undefined' ? window : globalThis);
