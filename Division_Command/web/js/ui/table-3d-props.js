/* Division Command — 3D-Gelände Prozedurale & Hybride WWII-Europa-Props (v0.76.2)
 * Stimmiger "Miniature Diorama" WWII-Europa-Stil (Company of Heroes 2 / Steel Division 2):
 *  - Skulptierte Sandsäcke mit geknoteten Ecken, Nahtkante, Durchbiegung & Jute-PBR
 *  - Detaillierte europäische Häuser (Stadthaus, Fachwerk-Gehöft, beschossene Backstein-Ruine)
 *    mit Steinsockel, Fensterläden, Sims, Sprossen, Dachüberstand, Sparren, Schornstein & Schutt
 *  - Skulptierte Baumstämme mit Wurzelanlauf & Astgabeln (bereit für echte CC0-3D-Laubkronen)
 *  - Kommandeur-Zelt mit Firststange & Abspannseilen, getarnter Betonbunker, Stacheldraht
 */
(function (global) {
  'use strict';

  function mulberry32(a) {
    return function () {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function applyVerticalVertexAO(geo, yMin, yMax, minAO, maxAO) {
    var pos = geo.attributes.position;
    if (!pos) return geo;
    var cols = new Float32Array(pos.count * 3);
    var span = Math.max(0.0001, yMax - yMin);
    for (var i = 0; i < pos.count; i++) {
      var t = Math.max(0, Math.min(1, (pos.getY(i) - yMin) / span));
      // Stärkere Boden-Verschmutzung & Moos-AO am Sockel
      var ao = minAO + (maxAO - minAO) * Math.pow(t, 0.58);
      cols[i * 3] = ao;
      cols[i * 3 + 1] = ao * (0.98 + t * 0.02);
      cols[i * 3 + 2] = ao * (0.94 + t * 0.06);
    }
    geo.setAttribute('color', new (pos.array.constructor === Float32Array ? Float32Array : Float32Array) ? new global.THREE.BufferAttribute(cols, 3) : null);
    return geo;
  }

  function setBoxAO(THREE, geo, h, minAO, maxAO) {
    var pos = geo.attributes.position;
    var cols = new Float32Array(pos.count * 3);
    for (var i = 0; i < pos.count; i++) {
      var t = Math.max(0, Math.min(1, (pos.getY(i) + h * 0.5) / Math.max(0.001, h)));
      var ao = minAO + (maxAO - minAO) * Math.pow(t, 0.62);
      cols[i * 3] = ao;
      cols[i * 3 + 1] = ao * (0.97 + t * 0.03);
      cols[i * 3 + 2] = ao * (0.92 + t * 0.08);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  }

  /* =========================================================================
   * 1. SKULPTIERTE SANDSÄCKE (geknotete Ecken, Durchbiegung, Mittelnaht, AO)
   * ========================================================================= */
  function createSandbagGeometry(THREE) {
    var geo = new THREE.BoxGeometry(0.42, 0.145, 0.215, 12, 5, 6);
    var pos = geo.attributes.position;
    var cols = new Float32Array(pos.count * 3);
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var nx = x / 0.21;   // -1..1
      var ny = y / 0.0725; // -1..1
      var nz = z / 0.1075; // -1..1
      var ax = Math.abs(nx);

      // Kissenform + abgeflachte Unterseite
      var bodyBulge = Math.sqrt(Math.max(0.18, 1.0 - nx * nx * 0.52));
      var zRound = Math.sqrt(Math.max(0.25, 1.0 - nz * nz * 0.42));

      // Geknotete, zusammengedrückte Sack-Enden ("Ohren")
      var pinchY = ax > 0.72 ? (1.0 - (ax - 0.72) * 1.95) : 1.0;
      pinchY = Math.max(0.28, pinchY);
      var earFlareZ = ax > 0.76 ? (1.0 + (ax - 0.76) * 0.35 * Math.abs(nz)) : 1.0;

      // Leichte Schwerkraft-Durchbiegung in der Mitte + sanfte Falte
      var sag = -0.011 * (1.0 - nx * nx);
      var crease = Math.sin(nx * Math.PI * 2.5) * 0.004 * (1.0 - Math.abs(ny));
      // Seitennaht-Wulst am Äquator
      var seam = Math.exp(-ny * ny * 18.0) * 0.007 * (Math.abs(nz) > 0.75 ? 1 : 0);

      var newY = y * bodyBulge * zRound * pinchY + sag + crease;
      if (ny < -0.5) newY *= 0.88; // leicht plattgedrückter Boden
      var newZ = z * (0.86 + 0.18 * bodyBulge) * earFlareZ + (nz >= 0 ? seam : -seam);
      var newX = x * (0.96 + 0.06 * (1.0 - ny * ny));

      pos.setXYZ(i, newX, newY, newZ);

      // Vertex-AO: Unterseite & geknotete Enden dunkler (Schmutz/Schatten)
      var ao = 0.62 + 0.38 * ((ny + 1) * 0.5);
      if (ax > 0.76) ao *= 0.84;
      cols[i * 3] = ao;
      cols[i * 3 + 1] = ao * 0.98;
      cols[i * 3 + 2] = ao * 0.94;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }

  /* =========================================================================
   * 2. MATERIALIEN FÜR REALISTISCHE EUROPÄISCHE WWII-GEBÄUDE (RTS-FOTOREALISMUS)
   * ========================================================================= */
  function createHouseMaterials(THREE, pbr, disposables) {
    function mk(mapTex, normTex, roughTex, color, rough, metal) {
      var opts = {
        color: color,
        roughness: rough,
        metalness: metal || 0.02
      };
      if (mapTex) opts.map = mapTex;
      if (normTex) {
        opts.normalMap = normTex;
        opts.normalScale = new THREE.Vector2(0.55, 0.55);
      }
      if (roughTex) opts.roughnessMap = roughTex;
      var m = new THREE.MeshStandardMaterial(opts);
      m.onBeforeCompile = function (shader) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          [
            '#include <color_fragment>',
            'float houseLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));',
            'vec3 houseWarm = houseLum * vec3(1.09, 1.00, 0.84);',
            'diffuseColor.rgb = mix(diffuseColor.rgb, houseWarm, 0.38);'
          ].join('\n')
        );
      };
      disposables.materials.push(m);
      return m;
    }

    var fac = (pbr && pbr.facades) ? pbr.facades : {};
    var winNightMat = new THREE.MeshStandardMaterial({
      color: 0x222628,
      emissive: 0xffb252,
      emissiveIntensity: 0.0,
      roughness: 0.25,
      metalness: 0.12
    });
    var winDarkMat = new THREE.MeshStandardMaterial({
      color: 0x262a2d,
      roughness: 0.30,
      metalness: 0.15
    });
    var timberMat = mk(pbr.bark && pbr.bark.albedo, pbr.bark && pbr.bark.normal, null, 0x6f5c49, 0.94, 0.01);
    var charredMat = new THREE.MeshStandardMaterial({ color: 0x2c2724, roughness: 0.97, metalness: 0.01 });
    var contactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x161512,
      transparent: true,
      opacity: 0.36,
      depthWrite: false
    });
    var stonePlinthMat = mk(pbr.cobble && pbr.cobble.albedo, pbr.cobble && pbr.cobble.normal, pbr.cobble && pbr.cobble.roughness, 0x9b968c, 0.95, 0.02);
    var rubbleMat = mk(pbr.brick && pbr.brick.albedo, pbr.brick && pbr.brick.normal, null, 0x8f8378, 0.98, 0.01);

    // Fotografische, entsättigte Dachziegel- & Schiefer-Materialien (KEIN vertexColors -> niemals schwarz!)
    var roofClayRed   = mk(fac.roofClayRed   || (pbr.roof && pbr.roof.albedo), pbr.roof && pbr.roof.normal, pbr.roof && pbr.roof.roughness, 0xd8c8be, 0.91, 0.02);
    var roofClayBrown = mk(fac.roofClayBrown || (pbr.roof && pbr.roof.albedo), pbr.roof && pbr.roof.normal, pbr.roof && pbr.roof.roughness, 0xd2c8c0, 0.92, 0.02);
    var roofSlate     = mk(fac.roofSlate     || (pbr.roof && pbr.roof.albedo), pbr.roof && pbr.roof.normal, pbr.roof && pbr.roof.roughness, 0xc8ccd0, 0.88, 0.04);

    // Fotografische, verwitterte Fassaden mit Fensterreihen, Schmutzfahnen & Steinsockel
    var townGrey  = mk(fac.townGrey  || (pbr.plaster && pbr.plaster.albedo), pbr.plaster && pbr.plaster.normal, null, 0xe8e4dc, 0.93, 0.01);
    var townOchre = mk(fac.townOchre || (pbr.plaster && pbr.plaster.albedo), pbr.plaster && pbr.plaster.normal, null, 0xe6dfd2, 0.93, 0.01);
    var townBrick = mk(fac.townBrick || (pbr.brick   && pbr.brick.albedo),   pbr.brick   && pbr.brick.normal,   null, 0xe4dcd6, 0.95, 0.01);
    var farmStone = mk(fac.farmStone || (pbr.cobble  && pbr.cobble.albedo),  pbr.cobble  && pbr.cobble.normal,  null, 0xdcd8d0, 0.96, 0.01);
    var fachwerk  = mk(fac.fachwerk  || (pbr.plaster && pbr.plaster.albedo), pbr.plaster && pbr.plaster.normal, null, 0xe6e0d4, 0.94, 0.01);
    var ruinWall  = mk(fac.ruinWall  || (pbr.brick   && pbr.brick.albedo),   pbr.brick   && pbr.brick.normal,   null, 0xd8d2ca, 0.97, 0.01);

    // Plain-Materialien für Giebeldreiecke, Kamine, Kirchenschiff & Dachgauben (ohne Fenster-Grid)
    var plasterGrey  = mk(pbr.plaster && pbr.plaster.albedo, pbr.plaster && pbr.plaster.normal, null, 0xc9c4b9, 0.94, 0.01);
    var plasterOchre = mk(pbr.plaster && pbr.plaster.albedo, pbr.plaster && pbr.plaster.normal, null, 0xc8b99c, 0.94, 0.01);
    var brickPlain   = mk(pbr.brick   && pbr.brick.albedo,   pbr.brick   && pbr.brick.normal,   null, 0xb8a092, 0.95, 0.01);
    var stonePlain   = mk(pbr.cobble  && pbr.cobble.albedo,  pbr.cobble  && pbr.cobble.normal,  null, 0xaba59a, 0.96, 0.01);

    disposables.materials.push(winNightMat, winDarkMat, charredMat, contactShadowMat);

    return {
      townGrey: townGrey,
      townOchre: townOchre,
      townBrick: townBrick,
      farmStone: farmStone,
      fachwerk: fachwerk,
      ruinWall: ruinWall,
      plasterGrey: plasterGrey,
      plasterOchre: plasterOchre,
      brick: brickPlain,
      stonePlinth: stonePlinthMat,
      stonePlain: stonePlain,
      roofClayRed: roofClayRed,
      roofClayBrown: roofClayBrown,
      roofSlate: roofSlate,
      roofTerracotta: roofClayRed,
      timber: timberMat,
      charred: charredMat,
      contactShadow: contactShadowMat,
      windowLit: winNightMat,
      windowDark: winDarkMat,
      rubble: rubbleMat
    };
  }

  /* =========================================================================
   * 3. REALISTISCHE EUROPÄISCHE WWII-GEBÄUDE (Altstadt-Block, Bauernhof, Scheune,
   *    Fachwerk, Dorfkirche mit Turm, beschossene Ruine — echte RTS-Proportionen!)
   * ========================================================================= */
  function buildEuropeanHouse(THREE, opts, mats, disposables) {
    var rng = mulberry32(opts.seed || 1944);
    var group = new THREE.Group();
    var archetype = opts.archetype || (rng() < 0.22 ? 'ruin' : (rng() < 0.45 ? 'townblock' : (rng() < 0.68 ? 'farmhouse' : (rng() < 0.84 ? 'fachwerk' : 'barn'))));
    var ruined = archetype === 'ruin' || !!opts.ruined;
    var mc = opts.masonryCollector || null;
    var blkLen = (mc && mc.coarse) ? 0.148 : 0.106;
    var blkH   = (mc && mc.coarse) ? 0.074 : 0.056;
    var blkT   = (mc && mc.coarse) ? 0.068 : 0.060;

    function emitMasonryWall(pool, x0, z0, x1, z1, yBase, hWall, baseRgb, winCols, winRows, jagged) {
      if (!mc) return;
      var dx = x1 - x0, dz = z1 - z0;
      var len = Math.sqrt(dx * dx + dz * dz);
      if (len < 0.04 || hWall < 0.03) return;
      var yaw = -Math.atan2(dz, dx);
      var rows = Math.max(1, Math.round(hWall / blkH));
      var rh = hWall / rows;
      var gap = 0.004;
      for (var r = 0; r < rows; r++) {
        var stagger = (r % 2 === 1) ? blkLen * 0.5 : 0;
        var cols = Math.max(1, Math.ceil((len + stagger) / blkLen));
        var rowY = yBase + (r + 0.5) * rh;
        for (var c = 0; c < cols; c++) {
          var s0 = Math.max(0, c * blkLen - stagger);
          var s1 = Math.min(len, (c + 1) * blkLen - stagger);
          var segL = s1 - s0;
          if (segL < blkLen * 0.25) continue;
          var tMid = (s0 + s1) * 0.5 / len;
          // Unregelmäßige Abbruchkante bei Ruinen
          if (jagged && r >= rows - 2) {
            var jagN = Math.sin(tMid * 13.7 + r * 2.1 + (opts.seed || 1)) * 0.5 + 0.5;
            if (r === rows - 1 && jagN < 0.58) continue;
            if (r === rows - 2 && jagN < 0.22) continue;
          }
          // Fensteröffnungen in intakten Fassaden
          if (winCols > 0 && winRows > 0 && r > 0 && r < rows - 1) {
            var inWinY = (rows <= 4) ? (r === 1 || r === 2) : (r % 3 === 1 || r % 3 === 2);
            if (inWinY) {
              var skipWin = false;
              for (var wi = 0; wi < winCols; wi++) {
                var wCenter = (wi + 0.5) / winCols;
                if (Math.abs(tMid - wCenter) < 0.085 && segL < len * 0.45) { skipWin = true; break; }
              }
              if (skipWin) continue;
            }
          }
          var px = x0 + dx * tMid;
          var pz = z0 + dz * tMid;
          var shade = 0.89 + rng() * 0.20;
          // Sockel-AO (untere Reihe etwas dunkler)
          if (r === 0) shade *= 0.84;
          var br = Math.min(1.0, baseRgb[0] * shade);
          var bg = Math.min(1.0, baseRgb[1] * shade * (0.98 + rng() * 0.04));
          var bb = Math.min(1.0, baseRgb[2] * shade * (0.96 + rng() * 0.05));
          mc.blocks.push({
            pool: pool,
            x: px, y: rowY, z: pz,
            sx: Math.max(0.02, segL - gap),
            sy: Math.max(0.015, rh - gap * 0.8),
            sz: blkT,
            ry: yaw,
            r: br, g: bg, b: bb
          });
        }
      }
    }

    function emitMasonryBox(pool, cx, cz, bw, bd, yBase, hWall, baseRgb, winFront, winSide, jagged) {
      var hw = bw * 0.5 - blkT * 0.5;
      var hd = bd * 0.5 - blkT * 0.5;
      emitMasonryWall(pool, cx - bw * 0.5, cz + hd, cx + bw * 0.5, cz + hd, yBase, hWall, baseRgb, winFront || 0, 1, jagged);
      emitMasonryWall(pool, cx + bw * 0.5, cz - hd, cx - bw * 0.5, cz - hd, yBase, hWall, baseRgb, winFront || 0, 1, jagged);
      emitMasonryWall(pool, cx - hw, cz - bd * 0.5 + blkT, cx - hw, cz + bd * 0.5 - blkT, yBase, hWall, baseRgb, winSide || 0, 1, jagged);
      emitMasonryWall(pool, cx + hw, cz + bd * 0.5 - blkT, cx + hw, cz - bd * 0.5 + blkT, yBase, hWall, baseRgb, winSide || 0, 1, jagged);
      if (!jagged && bw > 0.22 && bd > 0.20) {
        // Dunkler Innenkern (zurückgesetzt, damit Fenster tief wirken und Einschläge dunkle Breschen öffnen)
        addBox(bw - blkT * 2.2, hWall * 0.94, bd - blkT * 2.2, mats.charred, cx, yBase + hWall * 0.47, cz);
      }
    }

    function addBox(bw, bh, bd, mat, x, y, z, rx, ry, rz) {
      var geo = new THREE.BoxGeometry(bw, bh, bd);
      disposables.geometries.push(geo);
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (ry) m.rotation.y = ry;
      if (rz) m.rotation.z = rz;
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      return m;
    }

    function addContactShadow(sw, sd) {
      var sg = new THREE.PlaneGeometry(sw + 0.16, sd + 0.16);
      sg.rotateX(-Math.PI * 0.5);
      disposables.geometries.push(sg);
      var sm = new THREE.Mesh(sg, mats.contactShadow);
      sm.position.set(0.02, 0.008, 0.02);
      group.add(sm);
    }

    function addPitchedRoof(rw, rd, baseY, roofH, roofMat, gableMat) {
      // Giebeldreiecke links & rechts
      var gableShape = new THREE.Shape();
      gableShape.moveTo(-rd * 0.5, 0);
      gableShape.lineTo(rd * 0.5, 0);
      gableShape.lineTo(0, roofH);
      gableShape.closePath();
      var gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: rw, bevelEnabled: false });
      gableGeo.rotateY(Math.PI * 0.5);
      gableGeo.translate(-rw * 0.5, baseY, 0);
      disposables.geometries.push(gableGeo);
      var gableMesh = new THREE.Mesh(gableGeo, gableMat);
      gableMesh.castShadow = true;
      gableMesh.receiveShadow = true;
      group.add(gableMesh);

      // ~45°-Satteldach mit realistischem Trauf-Überstand & Firstziegel-Kamm
      var overhangZ = 0.055;
      var overhangX = 0.075;
      var halfSpan = rd * 0.5 + overhangZ;
      var slopeLen = Math.sqrt(halfSpan * halfSpan + roofH * roofH);
      var slopeAng = Math.atan2(roofH, halfSpan);
      var rThick = 0.032;
      addBox(rw + overhangX * 2, rThick, slopeLen, roofMat, 0, baseY + roofH * 0.5 - 0.008, halfSpan * 0.5, slopeAng, 0, 0);
      addBox(rw + overhangX * 2, rThick, slopeLen, roofMat, 0, baseY + roofH * 0.5 - 0.008, -halfSpan * 0.5, -slopeAng, 0, 0);
      // Firstziegel
      addBox(rw + overhangX * 2 + 0.01, 0.034, 0.044, roofMat, 0, baseY + roofH + 0.006, 0);
    }

    function addNightGlowWindows(w, d, wallH, count) {
      // Dezente, flache Nacht-Leuchtscheiben (tagsüber dunkles Glas, nachts warmes Licht)
      for (var i = 0; i < count; i++) {
        var wx = -w * 0.30 + (i / Math.max(1, count - 1)) * (w * 0.60);
        var wy = wallH * (0.40 + (i % 2) * 0.30);
        var side = (i % 2 === 0 ? 1 : -1);
        addBox(0.075, 0.095, 0.008, mats.windowLit, wx, wy, side * (d * 0.5 + 0.003));
      }
    }

    // ===== 1. DORFKIRCHE MIT KIRCHTURM (ikonischer Mittelpunkt für Städte) =====
    if (archetype === 'church') {
      var cw = 0.96, cd = 0.48, ch = 0.40, crh = 0.28;
      addContactShadow(cw + 0.26, cd + 0.14);
      // Steinschiff + Strebepfeiler (einzelne Quaderblöcke auf medium/high!)
      if (mc) {
        emitMasonryBox('stone', 0.08, 0, cw, cd, 0, ch, [0.76, 0.73, 0.67], 3, 1, false);
      } else {
        addBox(cw, ch, cd, mats.farmStone, 0.08, ch * 0.5, 0);
      }
      addPitchedRoof(cw, cd, ch, crh, mats.roofSlate, mats.stonePlain);
      for (var bi = -1; bi <= 1; bi++) {
        addBox(0.055, ch * 0.85, cd + 0.06, mats.stonePlain, 0.08 + bi * 0.30, ch * 0.42, 0);
      }
      // Quadratischer Glockenturm + schlanker spitzer Kirchturmhelm
      var tw = 0.32, th = 0.78;
      if (mc) {
        emitMasonryBox('stone', -cw * 0.5 + 0.04, 0, tw, tw, 0, th, [0.78, 0.75, 0.69], 1, 1, false);
      } else {
        addBox(tw, th, tw, mats.stonePlain, -cw * 0.5 + 0.04, th * 0.5, 0);
      }
      // Schallluken oben im Turm
      addBox(0.07, 0.13, tw + 0.015, mats.windowDark, -cw * 0.5 + 0.04, th - 0.13, 0);
      addBox(tw + 0.015, 0.13, 0.07, mats.windowDark, -cw * 0.5 + 0.04, th - 0.13, 0);
      // Pyramiden-Spitzhelm (4-seitig, Schiefer)
      var spireGeo = new THREE.ConeGeometry(tw * 0.74, 0.52, 4);
      spireGeo.rotateY(Math.PI * 0.25);
      disposables.geometries.push(spireGeo);
      var spire = new THREE.Mesh(spireGeo, mats.roofSlate);
      spire.position.set(-cw * 0.5 + 0.04, th + 0.25, 0);
      spire.castShadow = true;
      spire.receiveShadow = true;
      group.add(spire);
      addNightGlowWindows(cw * 0.7, cd, ch, 2);
      return group;
    }

    // ===== 2. BESCHOSSENE RUINE (aufgebrochene Mauern, Sparren, Schutthaufen) =====
    if (ruined) {
      var rw = opts.width || (0.78 + rng() * 0.26);
      var rd = opts.depth || (0.48 + rng() * 0.12);
      var wt = 0.055;
      var hFront = 0.24 + rng() * 0.14;
      var hBack  = 0.30 + rng() * 0.16;
      var hLeft  = 0.32 + rng() * 0.12;
      var hRight = 0.14 + rng() * 0.10;
      addContactShadow(rw, rd);

      // Steinsockel
      addBox(rw + 0.03, 0.05, rd + 0.03, mats.stonePlinth, 0, 0.025, 0);
      // 4 aufgebrochene Wände aus einzelnen Ziegel-/Steinblöcken (oder solide Boxen auf low)
      if (mc) {
        var rPool = rng() < 0.55 ? 'brick' : 'stone';
        var rCol = rPool === 'brick' ? [0.74, 0.47, 0.38] : [0.72, 0.69, 0.63];
        emitMasonryWall(rPool, -rw * 0.5, rd * 0.5 - blkT * 0.5, rw * 0.5, rd * 0.5 - blkT * 0.5, 0.04, hFront, rCol, 1, 1, true);
        emitMasonryWall(rPool, rw * 0.5, -rd * 0.5 + blkT * 0.5, -rw * 0.5, -rd * 0.5 + blkT * 0.5, 0.04, hBack, rCol, 1, 1, true);
        emitMasonryWall(rPool, -rw * 0.5 + blkT * 0.5, -rd * 0.5 + blkT, -rw * 0.5 + blkT * 0.5, rd * 0.5 - blkT, 0.04, hLeft, rCol, 0, 0, true);
        emitMasonryWall(rPool, rw * 0.5 - blkT * 0.5, rd * 0.5 - blkT, rw * 0.5 - blkT * 0.5, -rd * 0.5 + blkT, 0.04, hRight, rCol, 0, 0, true);
      } else {
        addBox(rw, hFront, wt, mats.ruinWall, 0, hFront * 0.5, rd * 0.5 - wt * 0.5);
        addBox(rw, hBack,  wt, mats.ruinWall, 0, hBack * 0.5, -rd * 0.5 + wt * 0.5);
        addBox(wt, hLeft,  rd - wt * 2, mats.ruinWall, -rw * 0.5 + wt * 0.5, hLeft * 0.5, 0);
        addBox(wt, hRight, rd - wt * 2, mats.ruinWall,  rw * 0.5 - wt * 0.5, hRight * 0.5, 0);
        for (var zi = 0; zi < 4; zi++) {
          var zx = -rw * 0.36 + zi * (rw * 0.24);
          var zh = 0.04 + rng() * 0.09;
          addBox(0.11, zh, wt, mats.brick, zx, hFront + zh * 0.45, rd * 0.5 - wt * 0.5);
        }
      }
      // Teilweise erhaltenes Restdach auf der linken Seite + verkohlte Dachsparren rechts
      var remRoofW = rw * 0.44;
      var remRoofH = rd * 0.38;
      var halfSpan = rd * 0.5 + 0.04;
      var sLen = Math.sqrt(halfSpan * halfSpan + remRoofH * remRoofH);
      var sAng = Math.atan2(remRoofH, halfSpan);
      var rMat = rng() < 0.65 ? mats.roofClayBrown : mats.roofSlate;
      addBox(remRoofW, 0.026, sLen, rMat, -rw * 0.28, hLeft + remRoofH * 0.46,  halfSpan * 0.48,  sAng, 0, 0);
      addBox(remRoofW, 0.026, sLen, rMat, -rw * 0.28, hLeft + remRoofH * 0.46, -halfSpan * 0.48, -sAng, 0, 0);
      for (var ri = 0; ri < 5; ri++) {
        var rx = -rw * 0.04 + ri * (rw * 0.11);
        addBox(0.022, 0.022, rd * 0.92, mats.charred, rx, Math.min(hFront, hBack) + 0.02 + rng() * 0.06, 0, (rng() - 0.5) * 0.35, (rng() - 0.5) * 0.18, (rng() - 0.5) * 0.28);
      }
      // Realistische Schutthaufen im Inneren & vor der eingestürzten Wand
      for (var bi = 0; bi < 7; bi++) {
        var bx = (rng() - 0.35) * rw * 0.85;
        var bz = (rng() - 0.5) * rd * 0.95;
        var bs = 0.07 + rng() * 0.11;
        addBox(bs * 1.4, bs * 0.55, bs * 1.2, bi % 2 === 0 ? mats.rubble : mats.stonePlinth, bx, bs * 0.24, bz, rng() * 0.4, rng() * 3.1, rng() * 0.4);
      }
      return group;
    }

    // ===== 3. INTACTE MITTELEUROPÄISCHE WWII-GEBÄUDE =====
    var isTownBlock = archetype === 'townblock';
    var isBarn      = archetype === 'barn';
    var isFachwerk  = archetype === 'fachwerk';
    var isCottage   = archetype === 'cottage';

    var w = opts.width || (isTownBlock ? (0.92 + rng() * 0.32) : (isBarn ? (0.84 + rng() * 0.22) : (isCottage ? (0.58 + rng() * 0.16) : (0.74 + rng() * 0.22))));
    var d = opts.depth || (isTownBlock ? (0.46 + rng() * 0.10) : (isBarn ? (0.50 + rng() * 0.10) : (0.42 + rng() * 0.10)));
    var floors = opts.floors || (isTownBlock ? (rng() < 0.55 ? 3 : 2) : (isCottage || isBarn ? 1 : (rng() < 0.55 ? 2 : 1)));
    var floorH = isTownBlock ? 0.175 : (isBarn ? 0.28 : 0.195);
    var wallH = 0.05 + floors * floorH;
    var roofH = d * (isBarn ? 0.46 : 0.48); // ~45° Steildach!

    var wallMat, gableMat;
    if (isFachwerk) {
      wallMat = mats.fachwerk;
      gableMat = mats.plasterOchre;
    } else if (isBarn) {
      wallMat = mats.farmStone;
      gableMat = mats.timber;
    } else if (isTownBlock) {
      var pick = rng();
      if (pick < 0.38) { wallMat = mats.townGrey;  gableMat = mats.plasterGrey; }
      else if (pick < 0.72) { wallMat = mats.townBrick; gableMat = mats.brick; }
      else { wallMat = mats.townOchre; gableMat = mats.plasterOchre; }
    } else {
      var pick2 = rng();
      if (pick2 < 0.40) { wallMat = mats.townOchre; gableMat = mats.plasterOchre; }
      else if (pick2 < 0.72) { wallMat = mats.farmStone; gableMat = mats.stonePlain; }
      else { wallMat = mats.townGrey; gableMat = mats.plasterGrey; }
    }

    var rPick = rng();
    var roofMat = rPick < 0.46 ? mats.roofClayRed : (rPick < 0.78 ? mats.roofClayBrown : mats.roofSlate);

    addContactShadow(w, d);

    // Hauptkörper aus einzelnen Stein-/Backstein-Blöcken auf medium/high (solide Box auf low)
    if (mc) {
      var hPool = (wallMat === mats.townBrick) ? 'brick' : 'stone';
      var hCol = hPool === 'brick'
        ? [0.76, 0.48, 0.38]
        : (wallMat === mats.townOchre || isFachwerk ? [0.82, 0.75, 0.62]
          : (wallMat === mats.townGrey ? [0.76, 0.76, 0.73] : [0.74, 0.71, 0.65]));
      var wf = isBarn ? 0 : (isTownBlock ? 3 : 2);
      var ws = isBarn ? 0 : 1;
      emitMasonryBox(hPool, 0, 0, w, d, 0, wallH, hCol, wf, ws, false);
    } else {
      addBox(w, wallH, d, wallMat, 0, wallH * 0.5, 0);
    }

    // Feines Traufgesims unter dem Dach
    addBox(w + 0.025, 0.022, d + 0.025, mats.stonePlinth, 0, wallH - 0.008, 0);

    // 45°-Satteldach
    addPitchedRoof(w, d, wallH, roofH, roofMat, gableMat);

    // Dachdetails: Gauben (Dormers), Kamine, Lüftungs-/Treppenhaus-Aufbauten (wie Referenz!)
    var chCount = isTownBlock ? 2 : 1;
    for (var ci = 0; ci < chCount; ci++) {
      var chX = chCount === 1 ? ((rng() < 0.5 ? -1 : 1) * w * 0.28) : (-w * 0.28 + ci * w * 0.56);
      var chZ = -d * 0.14;
      var chH = roofH + 0.12;
      addBox(0.085, chH, 0.085, mats.brick, chX, wallH + chH * 0.5, chZ);
      addBox(0.105, 0.020, 0.105, mats.stonePlinth, chX, wallH + chH + 0.008, chZ);
    }

    if ((isTownBlock || floors >= 2) && !isBarn) {
      var dCount = isTownBlock ? 2 : 1;
      for (var di = 0; di < dCount; di++) {
        var dx = dCount === 1 ? 0 : (-w * 0.22 + di * w * 0.44);
        addBox(0.14, 0.12, 0.14, gableMat, dx, wallH + roofH * 0.42, d * 0.22);
        addBox(0.17, 0.022, 0.17, roofMat, dx, wallH + roofH * 0.54, d * 0.23, 0.22, 0, 0);
        addBox(0.07, 0.075, 0.012, mats.windowDark, dx, wallH + roofH * 0.42, d * 0.295);
      }
    }

    // Scheune: großes Holztor vorn
    if (isBarn) {
      addBox(0.26, wallH * 0.72, 0.02, mats.timber, 0, wallH * 0.36, d * 0.5 + 0.006);
      addBox(0.29, 0.025, 0.035, mats.stonePlinth, 0, wallH * 0.74, d * 0.5 + 0.012);
    } else {
      // Optionaler kleiner Anbau / Schuppen an Bauernhöfen (L-Form, bricht Kasten-Optik auf!)
      if (archetype === 'farmhouse' && rng() < 0.65) {
        var sideS = rng() < 0.5 ? -1 : 1;
        var sw = 0.26, sd = d * 0.76, sh = wallH * 0.64;
        addBox(sw, sh, sd, gableMat, sideS * (w * 0.5 + sw * 0.48), sh * 0.5, -d * 0.06);
        addBox(sw + 0.05, 0.024, sd + 0.06, roofMat, sideS * (w * 0.5 + sw * 0.48), sh + 0.035, -d * 0.06, 0, 0, sideS * -0.26);
      }
      addNightGlowWindows(w, d, wallH, isTownBlock ? 3 : 2);
    }

    return group;
  }

  /* =========================================================================
   * 4. SKULPTIERTER BAUMSTAMM + WURZELANLAUF + ASTGABELN
   *    (Gibt { group, crownAnchors[] } zurück, damit echte CC0-3D-Laubkronen
   *     aus Poly Haven shrub_02 / shrub_03 / shrub_04 / fern_02 auf die
   *     Astspitzen gesetzt werden können!)
   * ========================================================================= */
  function createBarkMaterials(THREE, pbr, disposables) {
    var darkBark = new THREE.MeshStandardMaterial({
      color: 0x9b8b78,
      map: (pbr.bark && pbr.bark.albedo) || null,
      normalMap: (pbr.bark && pbr.bark.normal) || null,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: (pbr.bark && pbr.bark.roughness) || null,
      roughness: 0.96,
      metalness: 0.01,
      vertexColors: true
    });
    var birchBark = new THREE.MeshStandardMaterial({
      color: 0xe6e0d4,
      map: (pbr.foliage && pbr.foliage.barkBirch) || (pbr.bark && pbr.bark.albedo) || null,
      normalMap: (pbr.bark && pbr.bark.normal) || null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.90,
      metalness: 0.01,
      vertexColors: true
    });
    disposables.materials.push(darkBark, birchBark);
    return { dark: darkBark, birch: birchBark };
  }

  function buildTreeSkeleton(THREE, opts, barkMats, disposables) {
    var rng = mulberry32(opts.seed || 777);
    var species = opts.species || 'oak'; // 'oak' | 'beech' | 'pine' | 'birch' | 'dead'
    var scale = opts.scale || 1.0;
    var group = new THREE.Group();
    var mat = species === 'birch' ? barkMats.birch : barkMats.dark;
    var crownAnchors = [];

    var trunkH = (species === 'pine' ? 2.15 : (species === 'birch' ? 1.85 : (species === 'dead' ? 1.35 : 1.55))) * scale;
    var baseR = (species === 'birch' ? 0.085 : (species === 'pine' ? 0.115 : 0.135)) * scale;
    var topR = baseR * (species === 'pine' ? 0.22 : 0.36);

    // Stamm mit Wurzelanlauf & leichter natürlicher Krümmung
    var trunkGeo = new THREE.CylinderGeometry(topR, baseR, trunkH, 9, 6);
    var tp = trunkGeo.attributes.position;
    var tc = new Float32Array(tp.count * 3);
    var leanX = (rng() - 0.5) * 0.14 * scale;
    var leanZ = (rng() - 0.5) * 0.14 * scale;
    for (var i = 0; i < tp.count; i++) {
      var x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i);
      var t = Math.max(0, Math.min(1, (y + trunkH * 0.5) / Math.max(0.001, trunkH))); // 0..1 clamped -> ZERO NaN!
      // Wurzelanlauf ganz unten
      var flare = t < 0.18 ? (1.0 + Math.pow(1.0 - t / 0.18, 2.0) * 0.62 * (0.8 + 0.4 * Math.sin(Math.atan2(z, x) * 4))) : 1.0;
      var bend = Math.sin(t * Math.PI * 0.85);
      tp.setXYZ(i, x * flare + leanX * bend, y, z * flare + leanZ * bend);
      // Vertex AO: Wurzelbasis & Kronenansatz dunkler
      var ao = 0.80 + 0.20 * Math.pow(t, 0.55);
      tc[i * 3] = ao; tc[i * 3 + 1] = ao * 0.98; tc[i * 3 + 2] = ao * 0.94;
    }
    trunkGeo.setAttribute('color', new THREE.BufferAttribute(tc, 3));
    trunkGeo.computeVertexNormals();
    disposables.geometries.push(trunkGeo);

    var trunk = new THREE.Mesh(trunkGeo, mat);
    trunk.position.y = trunkH * 0.5 - 0.06;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    if (species === 'pine') {
      // Nadelbaum: 5 gestufte Ast-Quirle von Mitte bis Spitze
      for (var w = 0; w < 5; w++) {
        var wt = 0.36 + (w / 4) * 0.62;
        var wy = trunkH * wt;
        var spread = (1.08 - wt * 0.72) * 0.62 * scale;
        crownAnchors.push({ x: leanX * 0.6, y: wy, z: leanZ * 0.6, r: spread, tier: w, isPine: true });
      }
      crownAnchors.push({ x: leanX * 0.5, y: trunkH * 1.04, z: leanZ * 0.5, r: 0.24 * scale, tier: 5, isPine: true });
    } else if (species === 'dead') {
      // Zerfetzter toter Baum: 3 abgebrochene, kahle Äste
      for (var db = 0; db < 3; db++) {
        var da = (db / 3) * Math.PI * 2 + rng() * 0.9;
        var blen = (0.45 + rng() * 0.35) * scale;
        var bGeo = new THREE.CylinderGeometry(baseR * 0.14, baseR * 0.42, blen, 6);
        setBoxAO(THREE, bGeo, blen, 0.55, 0.95);
        disposables.geometries.push(bGeo);
        var bm = new THREE.Mesh(bGeo, mat);
        var by = trunkH * (0.58 + db * 0.14);
        bm.position.set(Math.cos(da) * blen * 0.36, by, Math.sin(da) * blen * 0.36);
        bm.rotation.z = -Math.cos(da) * 0.78;
        bm.rotation.x = Math.sin(da) * 0.78;
        bm.castShadow = true;
        group.add(bm);
      }
    } else {
      // Laubbaum (Eiche, Buche, Birke): 4-5 kräftige Hauptäste + Kronen-Anker
      var branchCount = species === 'birch' ? 4 : 5;
      for (var b = 0; b < branchCount; b++) {
        var ang = (b / branchCount) * Math.PI * 2 + (rng() - 0.5) * 0.55;
        var bLen = (0.58 + rng() * 0.34) * scale;
        var bTilt = 0.52 + rng() * 0.32;
        var bStartY = trunkH * (0.60 + (b % 3) * 0.12);
        var bGeo = new THREE.CylinderGeometry(topR * 0.38, topR * 0.85, bLen, 6);
        setBoxAO(THREE, bGeo, bLen, 0.52, 0.95);
        disposables.geometries.push(bGeo);
        var bMesh = new THREE.Mesh(bGeo, mat);
        var dx = Math.cos(ang) * Math.sin(bTilt) * bLen;
        var dy = Math.cos(bTilt) * bLen;
        var dz = Math.sin(ang) * Math.sin(bTilt) * bLen;
        bMesh.position.set(leanX * 0.7 + dx * 0.48, bStartY + dy * 0.48, leanZ * 0.7 + dz * 0.48);
        bMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
        bMesh.castShadow = true;
        group.add(bMesh);
        crownAnchors.push({
          x: leanX * 0.7 + dx * 0.92,
          y: bStartY + dy * 0.88,
          z: leanZ * 0.7 + dz * 0.92,
          r: (0.48 + rng() * 0.22) * scale,
          isPine: false
        });
      }
      // Zentraler Kronen-Gipfel
      crownAnchors.push({
        x: leanX * 0.7,
        y: trunkH * 1.12,
        z: leanZ * 0.7,
        r: 0.58 * scale,
        isPine: false
      });
    }

    return { group: group, crownAnchors: crownAnchors, species: species, scale: scale };
  }

  /* =========================================================================
   * 5. KOMMANDEUR-ZELT, GETARNTER BUNKER & STACHELDRAHT
   * ========================================================================= */
  function buildCommandTent(THREE, pbr, disposables) {
    var g = new THREE.Group();
    var tentMat = new THREE.MeshStandardMaterial({
      color: 0x525d42,
      map: (pbr.jute && pbr.jute.albedo) || null,
      normalMap: (pbr.jute && pbr.jute.normal) || null,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.95,
      metalness: 0.01
    });
    var darkInMat = new THREE.MeshStandardMaterial({ color: 0x161912, roughness: 0.98 });
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.92 });
    disposables.materials.push(tentMat, darkInMat, poleMat);

    var shape = new THREE.Shape();
    shape.moveTo(-0.56, 0);
    shape.lineTo(-0.50, 0.36);
    shape.lineTo(0, 0.76);
    shape.lineTo(0.50, 0.36);
    shape.lineTo(0.56, 0);
    shape.closePath();

    var bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.24, bevelEnabled: false });
    bodyGeo.translate(0, 0, -0.62);
    disposables.geometries.push(bodyGeo);
    var body = new THREE.Mesh(bodyGeo, tentMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Dunkler Zelteingang vorn
    var doorGeo = new THREE.PlaneGeometry(0.36, 0.48);
    disposables.geometries.push(doorGeo);
    var door = new THREE.Mesh(doorGeo, darkInMat);
    door.position.set(0, 0.24, 0.625);
    g.add(door);

    // Firststange & 2 Stützpfosten
    var ridgeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.38, 6);
    ridgeGeo.rotateX(Math.PI * 0.5);
    var postGeo = new THREE.CylinderGeometry(0.020, 0.024, 0.80, 6);
    disposables.geometries.push(ridgeGeo, postGeo);
    var ridge = new THREE.Mesh(ridgeGeo, poleMat);
    ridge.position.set(0, 0.76, 0);
    var p1 = new THREE.Mesh(postGeo, poleMat); p1.position.set(0, 0.40, 0.64);
    var p2 = new THREE.Mesh(postGeo, poleMat); p2.position.set(0, 0.40, -0.64);
    g.add(ridge, p1, p2);

    return g;
  }

  function buildBunker(THREE, pbr, disposables) {
    var g = new THREE.Group();
    var concMat = new THREE.MeshStandardMaterial({
      color: 0x76756f,
      map: (pbr.cobble && pbr.cobble.albedo) || null,
      normalMap: (pbr.cobble && pbr.cobble.normal) || null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.94,
      metalness: 0.04,
      vertexColors: true
    });
    var slitMat = new THREE.MeshStandardMaterial({ color: 0x0e0f10, roughness: 0.95 });
    var turfMat = new THREE.MeshStandardMaterial({
      color: 0x52633e,
      map: (pbr.grass && pbr.grass.albedo) || null,
      roughness: 0.98
    });
    disposables.materials.push(concMat, slitMat, turfMat);

    var baseGeo = new THREE.BoxGeometry(1.16, 0.48, 0.88);
    setBoxAO(THREE, baseGeo, 0.48, 0.55, 1.0);
    var roofGeo = new THREE.BoxGeometry(1.26, 0.14, 0.98);
    var turfGeo = new THREE.BoxGeometry(1.14, 0.07, 0.86);
    var slitGeo = new THREE.BoxGeometry(0.66, 0.10, 0.06);
    disposables.geometries.push(baseGeo, roofGeo, turfGeo, slitGeo);

    var base = new THREE.Mesh(baseGeo, concMat);
    base.position.y = 0.22; base.castShadow = true; base.receiveShadow = true;
    var roof = new THREE.Mesh(roofGeo, concMat);
    roof.position.y = 0.50; roof.castShadow = true; roof.receiveShadow = true;
    var turf = new THREE.Mesh(turfGeo, turfMat);
    turf.position.y = 0.59; turf.receiveShadow = true;
    var slit = new THREE.Mesh(slitGeo, slitMat);
    slit.position.set(0, 0.34, 0.43);

    g.add(base, roof, turf, slit);
    return g;
  }

  function buildBarbedWire(THREE, len, disposables) {
    var g = new THREE.Group();
    var postMat = new THREE.MeshStandardMaterial({ color: 0x453526, roughness: 0.94 });
    var wireMat = new THREE.MeshStandardMaterial({ color: 0x3b3d3e, roughness: 0.68, metalness: 0.55 });
    disposables.materials.push(postMat, wireMat);

    var count = Math.max(2, Math.round(len / 0.55) + 1);
    var postGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.36, 5);
    var coilGeo = new THREE.TorusGeometry(0.095, 0.008, 4, 10);
    disposables.geometries.push(postGeo, coilGeo);

    for (var i = 0; i < count; i++) {
      var x = -len * 0.5 + (i / (count - 1)) * len;
      var pA = new THREE.Mesh(postGeo, postMat);
      pA.position.set(x, 0.14, 0);
      pA.rotation.z = 0.36;
      var pB = new THREE.Mesh(postGeo, postMat);
      pB.position.set(x, 0.14, 0);
      pB.rotation.z = -0.36;
      g.add(pA, pB);
    }
    var coils = Math.max(4, Math.round(len * 5));
    for (var c = 0; c < coils; c++) {
      var cx = -len * 0.48 + (c / Math.max(1, coils - 1)) * len * 0.96;
      var cm = new THREE.Mesh(coilGeo, wireMat);
      cm.position.set(cx, 0.14 + (c % 2) * 0.03, (c % 2 === 0 ? -0.02 : 0.02));
      cm.rotation.set(0.3, c * 0.65, 0.25);
      g.add(cm);
    }
    return g;
  }

  global.DCTable3DProps = {
    createSandbagGeometry: createSandbagGeometry,
    createHouseMaterials: createHouseMaterials,
    buildEuropeanHouse: buildEuropeanHouse,
    createBarkMaterials: createBarkMaterials,
    buildTreeSkeleton: buildTreeSkeleton,
    buildCommandTent: buildCommandTent,
    buildBunker: buildBunker,
    buildBarbedWire: buildBarbedWire
  };
})(typeof window !== 'undefined' ? window : globalThis);
