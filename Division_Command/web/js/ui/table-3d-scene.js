/* Division Command — 3D-Gefechtsfeld-Diorama (v0.76.3)
 * Per-Slot 2D-Geländeraster (6 Reihen × 9 Spalten = 54 Kartenpositionen) im RTS-Miniatur-Stil:
 *  - Multi-Layer PBR-Boden-Splat-Shader mit gekachelter Normalmap & Anti-Tiling-Dual-UV
 *  - 2D-Nachbar-Merging (links/rechts & vorn/hinten, auch über Gräben hinweg) für
 *    dichte Kleinstadt-Blöcke mit Höfen & Straßen, geschlossene Wälder, Äcker, Weiden & Kraterfelder
 *  - Deterministische, räumlich kohärente Seed-Belegung (LAN-identisch, kein Hidden-Info-Leak)
 *  - Backwards-kompatibles sectionTerrain-Fallback + volle slotTerrain-API
 */
(function (global) {
  'use strict';

  var ASSET_BASE = 'assets/table3d/';
  var TERRAIN_TYPES = ['stadt', 'wald', 'weide', 'acker', 'krater'];
  var NML_TYPES = TERRAIN_TYPES;
  var SLOT_ZONES = ['enemy:support', 'enemy:front', 'enemy:nml', 'my:nml', 'my:front', 'my:support'];
  var SECTION_NAMES = ['L', 'C', 'R'];
  var SECTION_X = [-3.65, 0.0, 3.65];
  var SECTION_W = 3.30;

  var DEFAULT_LAYOUT = {
    cardW: 0.90,
    cardH: 1.26,
    supportX0: -4.8,
    supportStep: 1.20,
    enemySupportZ: -4.28,
    enemyFrontZ: -2.55,
    enemyNmlZ: -1.14,
    myNmlZ: 0.54,
    myFrontZ: 1.92,
    mySupportZ: 3.48,
    sectionX: { L: -3.65, C: 0, R: 3.65 },
    sectionSlotStep: 1.06
  };

  function mulberry32(a) {
    return function () {
      var t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, z) {
    var h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  }
  function valueNoise2D(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z);
    var fx = x - ix, fz = z - iz;
    var ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    var a = hash2(ix, iz), b = hash2(ix + 1, iz);
    var c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  function fbm(x, z) {
    return valueNoise2D(x, z) * 0.55 + valueNoise2D(x * 2.13 + 7.3, z * 2.13 - 4.1) * 0.30 + valueNoise2D(x * 4.7 - 2.2, z * 4.7 + 9.1) * 0.15;
  }

  function slotIdFor(row, col) {
    if (row === 0 || row === 5) return String(col);
    var sec = SECTION_NAMES[Math.floor(col / 3)] || 'C';
    return sec + String(col % 3);
  }

  function buildSlotMeta(layout) {
    var L = layout || DEFAULT_LAYOUT;
    var secX = L.sectionX || DEFAULT_LAYOUT.sectionX;
    var stepFront = L.sectionSlotStep || 1.06;
    var supX0 = typeof L.supportX0 === 'number' ? L.supportX0 : -4.8;
    var supStep = typeof L.supportStep === 'number' ? L.supportStep : 1.20;

    var grid = [];
    var all = [];
    for (var r = 0; r < 6; r++) {
      var zone = SLOT_ZONES[r];
      var rowArr = [];
      for (var c = 0; c < 9; c++) {
        var sec = SECTION_NAMES[Math.floor(c / 3)];
        var colInSec = c % 3;
        var id = slotIdFor(r, c);
        var x, z, terrainZ, hw, hd;
        if (r === 0) {
          x = supX0 + c * supStep;
          z = L.enemySupportZ != null ? L.enemySupportZ : -4.28;
          terrainZ = z; hw = 0.60; hd = 0.78;
        } else if (r === 1) {
          x = secX[sec] + (colInSec - 1) * stepFront;
          z = L.enemyFrontZ != null ? L.enemyFrontZ : -2.55;
          terrainZ = z; hw = 0.56; hd = 0.76;
        } else if (r === 2) {
          x = secX[sec] + (colInSec - 1) * 0.96;
          z = L.enemyNmlZ != null ? L.enemyNmlZ : -1.14;
          terrainZ = -0.58; hw = 0.56; hd = 0.62;
        } else if (r === 3) {
          x = secX[sec] + (colInSec - 1) * 0.96;
          z = L.myNmlZ != null ? L.myNmlZ : 0.54;
          terrainZ = 0.36; hw = 0.56; hd = 0.62;
        } else if (r === 4) {
          x = secX[sec] + (colInSec - 1) * stepFront;
          z = L.myFrontZ != null ? L.myFrontZ : 1.92;
          terrainZ = z; hw = 0.56; hd = 0.76;
        } else {
          x = supX0 + c * supStep;
          z = L.mySupportZ != null ? L.mySupportZ : 3.48;
          terrainZ = z; hw = 0.60; hd = 0.78;
        }
        var meta = {
          row: r, col: c, zone: zone, slotId: id, key: zone + ':' + id,
          section: sec, colInSec: colInSec,
          x: x, z: z, terrainZ: terrainZ, hw: hw, hd: hd,
          isNml: (r === 2 || r === 3),
          isFront: (r === 1 || r === 4),
          isSupport: (r === 0 || r === 5)
        };
        rowArr.push(meta);
        all.push(meta);
      }
      grid.push(rowArr);
    }
    return { grid: grid, all: all };
  }

  function sanitizeType(t, fallback) {
    return TERRAIN_TYPES.indexOf(t) >= 0 ? t : (TERRAIN_TYPES.indexOf(fallback) >= 0 ? fallback : 'weide');
  }

  function cloneSlotTerrain(st) {
    var out = {};
    SLOT_ZONES.forEach(function (z) {
      out[z] = {};
      var src = (st && st[z]) || {};
      Object.keys(src).forEach(function (k) { out[z][k] = src[k]; });
    });
    return out;
  }

  function deriveSectionsFromSlotTerrain(st) {
    var secs = [];
    for (var s = 0; s < 3; s++) {
      var counts = {};
      var best = 'weide', bestN = -1;
      ['enemy:nml', 'my:nml'].forEach(function (z) {
        var rowObj = (st && st[z]) || {};
        for (var k = 0; k < 3; k++) {
          var t = sanitizeType(rowObj[SECTION_NAMES[s] + k], 'weide');
          counts[t] = (counts[t] || 0) + 1;
          if (counts[t] > bestN) { bestN = counts[t]; best = t; }
        }
      });
      secs.push(best);
    }
    return secs;
  }

  /* Deterministische, räumlich kohärente Per-Slot-Belegung aus Match-Seed (LAN-identisch, kein Hidden-Info-Leak) */
  function deriveTerrainFromSeed(seed, baseBiome) {
    var s = (Number(seed) || 1944) | 0;
    var base = sanitizeType(baseBiome, 'weide');
    var rng = mulberry32(s ^ 0x51f23a91);

    // 7 räumlich verteilte Cluster-Zentren auf dem 6×9-Raster -> organische 2–6-Slot-Blöcke statt Rauschen
    var palette = ['stadt', 'wald', base, 'acker', 'krater', 'weide', 'wald'];
    // Seed-abhängige Durchmischung der Cluster-Typen (aber immer kohärente Vielfalt)
    for (var pi = palette.length - 1; pi > 0; pi--) {
      var pj = Math.floor(rng() * (pi + 1));
      var tmp = palette[pi]; palette[pi] = palette[pj]; palette[pj] = tmp;
    }
    // Sicherstellen, dass mindestens ein Stadt-Cluster zentral/NML-nah liegt
    var anchors = [];
    for (var ai = 0; ai < 7; ai++) {
      var t = palette[ai];
      var ar, ac;
      if (t === 'krater') {
        ar = 1.6 + rng() * 2.8; // Krater bevorzugt an Front & Niemandsland
        ac = 0.8 + rng() * 7.4;
      } else if (t === 'stadt') {
        ar = 1.2 + rng() * 3.4;
        ac = 1.0 + rng() * 7.0;
      } else {
        ar = rng() * 5.4;
        ac = rng() * 8.4;
      }
      anchors.push({ r: ar, c: ac, type: t });
    }

    var mat = [];
    for (var r = 0; r < 6; r++) {
      var row = [];
      for (var c = 0; c < 9; c++) {
        var bestDist = 1e9, bestType = base;
        for (var k = 0; k < anchors.length; k++) {
          var dr = (r - anchors[k].r) * 1.15;
          var dc = (c - anchors[k].c) * 0.85;
          var jitter = (hash2(c * 3.7 + k * 11.3 + (s & 255), r * 5.1 + k * 7.9) - 0.5) * 0.45;
          var d = Math.sqrt(dr * dr + dc * dc) + jitter;
          if (d < bestDist) { bestDist = d; bestType = anchors[k].type; }
        }
        row.push(bestType);
      }
      mat.push(row);
    }

    // 1 Glättungsdurchgang gegen isolierte 1-Slot-Ausreißer (erhält natürliche Kleingruppen)
    var smoothed = mat.map(function (row) { return row.slice(); });
    for (var sr = 0; sr < 6; sr++) {
      for (var sc = 0; sc < 9; sc++) {
        var cur = mat[sr][sc];
        var same = 0, nbrs = {};
        [[-1,0],[1,0],[0,-1],[0,1]].forEach(function (d) {
          var nr = sr + d[0], nc = sc + d[1];
          if (nr >= 0 && nr < 6 && nc >= 0 && nc < 9) {
            var nt = mat[nr][nc];
            if (nt === cur) same++;
            nbrs[nt] = (nbrs[nt] || 0) + 1;
          }
        });
        if (same === 0) {
          var topT = cur, topC = 0;
          Object.keys(nbrs).forEach(function (nt) {
            if (nbrs[nt] > topC) { topC = nbrs[nt]; topT = nt; }
          });
          if (topC >= 2) smoothed[sr][sc] = topT;
        }
      }
    }

    var slotTerrain = {};
    for (var zr = 0; zr < 6; zr++) {
      var zName = SLOT_ZONES[zr];
      slotTerrain[zName] = {};
      for (var zc = 0; zc < 9; zc++) {
        slotTerrain[zName][slotIdFor(zr, zc)] = smoothed[zr][zc];
      }
    }

    return {
      seed: s,
      baseBiome: base,
      slotTerrain: slotTerrain,
      sections: deriveSectionsFromSlotTerrain(slotTerrain)
    };
  }

  /* 2D-Nachbar-Analyse (4-Nachbarschaft: links/rechts & vorn/hinten) + Zusammenhangskomponenten */
  function analyzeSlotGrid(slotTerrain, baseBiome) {
    var types = [];
    var compIds = [];
    var comps = [];
    for (var r = 0; r < 6; r++) {
      var zName = SLOT_ZONES[r];
      var zObj = (slotTerrain && slotTerrain[zName]) || {};
      var tRow = [], cRow = [];
      for (var c = 0; c < 9; c++) {
        tRow.push(sanitizeType(zObj[slotIdFor(r, c)], baseBiome));
        cRow.push(-1);
      }
      types.push(tRow);
      compIds.push(cRow);
    }

    for (var sr = 0; sr < 6; sr++) {
      for (var sc = 0; sc < 9; sc++) {
        if (compIds[sr][sc] !== -1) continue;
        var t = types[sr][sc];
        var cid = comps.length;
        var queue = [[sr, sc]];
        var cells = [];
        compIds[sr][sc] = cid;
        while (queue.length > 0) {
          var cur = queue.shift();
          var cr = cur[0], cc = cur[1];
          cells.push({ r: cr, c: cc });
          [[-1,0],[1,0],[0,-1],[0,1]].forEach(function (d) {
            var nr = cr + d[0], nc = cc + d[1];
            if (nr >= 0 && nr < 6 && nc >= 0 && nc < 9 && compIds[nr][nc] === -1 && types[nr][nc] === t) {
              compIds[nr][nc] = cid;
              queue.push([nr, nc]);
            }
          });
        }
        comps.push({ id: cid, type: t, cells: cells, size: cells.length });
      }
    }

    var info = [];
    for (var ir = 0; ir < 6; ir++) {
      var iRow = [];
      for (var ic = 0; ic < 9; ic++) {
        var ct = types[ir][ic];
        var cid2 = compIds[ir][ic];
        iRow.push({
          type: ct,
          compId: cid2,
          compSize: comps[cid2].size,
          sameL: ic > 0 && types[ir][ic - 1] === ct,
          sameR: ic < 8 && types[ir][ic + 1] === ct,
          sameN: ir > 0 && types[ir - 1][ic] === ct,
          sameS: ir < 5 && types[ir + 1][ic] === ct
        });
      }
      info.push(iRow);
    }
    return { types: types, info: info, comps: comps };
  }

  /* Kurvende Feldweg-Mittellinie (für Radspuren & Schotter-Blend) */
  function roadCenterX(z) {
    return -0.55 + Math.sin(z * 0.24) * 1.15 + Math.cos(z * 0.13) * 0.45;
  }

  /* Sammelt alle 60 ebenen Karten-/Token-/Stapel-Pads aus dem Layout */
  function buildAllPads(slotMeta, layout) {
    var L = layout || DEFAULT_LAYOUT;
    var cw = (L.cardW || 0.90) * 0.5 + 0.04;
    var ch = (L.cardH || 1.26) * 0.5 + 0.04;
    var nmlHalf = (L.cardW || 0.90) * 0.36 + 0.04;
    var pads = [];
    slotMeta.all.forEach(function (m) {
      pads.push({
        key: m.key,
        cx: m.x,
        cz: m.z,
        hw: m.isNml ? nmlHalf : cw,
        hd: m.isNml ? nmlHalf : ch,
        isNml: m.isNml,
        isFront: m.isFront,
        isSupport: m.isSupport,
        padY: 0
      });
    });
    // Decks, Friedhöfe & Doktrinen-Stapel
    var deckX = L.deckX != null ? L.deckX : 6.08;
    var docX  = L.doctrineX != null ? L.doctrineX : -6.08;
    [
      { key: 'pile:enemy-deck',  cx: deckX, cz: -3.45, hw: cw, hd: ch },
      { key: 'pile:enemy-grave', cx: deckX, cz: -2.00, hw: cw, hd: ch },
      { key: 'pile:my-grave',    cx: deckX, cz:  2.00, hw: cw, hd: ch },
      { key: 'pile:my-deck',     cx: deckX, cz:  3.45, hw: cw, hd: ch },
      { key: 'doc:enemy',        cx: docX,  cz: -2.60, hw: cw, hd: 1.55 },
      { key: 'doc:my',           cx: docX,  cz:  2.60, hw: cw, hd: 1.55 }
    ].forEach(function (p) {
      p.isNml = false; p.isFront = false; p.isSupport = false; p.padY = 0;
      pads.push(p);
    });
    return pads;
  }

  /* Deterministische Heightmap-Krater für alle Krater-Slots (garantiert außerhalb aller Pads!) */
  function buildSlotCraters(seed, slotMeta, analysis, pads) {
    var craters = [];
    function clearOfPads(wx, wz, r) {
      for (var i = 0; i < pads.length; i++) {
        var p = pads[i];
        var extra = p.isNml ? 0.04 : 0.10;
        if (Math.abs(wx - p.cx) < p.hw + r * (p.isNml ? 0.80 : 0.98) + extra && Math.abs(wz - p.cz) < p.hd + r * (p.isNml ? 0.80 : 0.98) + extra) return false;
      }
      return true;
    }
    for (var sr = 0; sr < 6; sr++) {
      for (var sc = 0; sc < 9; sc++) {
        if (analysis.types[sr][sc] !== 'krater') continue;
        var m = slotMeta.grid[sr][sc];
        var inf = analysis.info[sr][sc];
        var cRng = mulberry32(seed + sr * 1009 + sc * 277 + 55);
        var count = m.isNml ? (inf.compSize >= 2 ? 3 : 2) : 1;
        for (var ki = 0; ki < count; ki++) {
          var rad = m.isNml ? (0.25 + cRng() * 0.12) : (0.20 + cRng() * 0.07);
          var baseZ = m.isNml ? (sr === 2 ? -0.58 : 0.16) : (sr === 0 ? -5.32 : (sr === 1 ? -3.40 : (sr === 4 ? 2.70 : 4.24)));
          for (var tries = 0; tries < 18; tries++) {
            var kx = m.x + (cRng() - 0.5) * (m.isNml ? 0.96 : 0.56);
            var kz = baseZ + (cRng() - 0.5) * (m.isNml ? 0.68 : 0.18);
            if (clearOfPads(kx, kz, rad)) {
              craters.push({
                x: kx,
                z: kz,
                r: rad,
                depth: 0.135 + cRng() * 0.04,
                rimH: 0.046 + cRng() * 0.018
              });
              break;
            }
          }
        }
      }
    }
    return craters;
  }

  /* Deterministisches WWII-Zickzack-Schützengraben-Profil (klar aus Übersicht 01 lesbare Feuerbuchten & Traversen!) */
  function frontTrenchZ(x, isEnemy) {
    var base = isEnemy ? -1.64 : 1.16;
    var zig = Math.tanh(Math.sin(x * 4.4 + (isEnemy ? 1.3 : 0.0)) * 3.4) * 0.082;
    return base + zig;
  }

  /* Kontinuierliches 3D-Höhenfeld mit ebenen Karten-Pads & in die Heightmap eingelassenen Kratern */
  function makeHeightFn(seed, pads, craters) {
    var ox = ((seed % 97) - 48) * 0.13;
    var oz = (((seed * 7) % 89) - 44) * 0.13;
    var padList = pads || [];
    var craterList = craters || [];

    function rawBaseHeight(x, z) {
      var nx = Math.max(0, Math.abs(x) - 5.2);
      var nzNorth = Math.max(0, -z - 4.3);
      var nzSouth = Math.max(0, z - 6.6);
      var rimDist = Math.sqrt(nx * nx * 0.65 + nzNorth * nzNorth * 1.15 + nzSouth * nzSouth * 0.35);

      var hill = 0;
      if (rimDist > 0.01) {
        var n1 = fbm((x + ox) * 0.16, (z + oz) * 0.16);
        var n2 = valueNoise2D((x - ox) * 0.38, (z + oz) * 0.38);
        hill = Math.min(2.85, Math.pow(rimDist, 1.24) * (0.14 + n1 * 0.22) + n2 * 0.28 * Math.min(1, rimDist * 0.35));
      }

      var inBoard = (Math.abs(x) < 5.6 && z > -5.6 && z < 4.8) ? 1.0 : 0.0;
      var micro = (fbm((x + ox) * 0.46, (z + oz) * 0.46) - 0.5) * (inBoard ? 0.085 : 0.16);
      // Durchgehende, scharf eingeschnittene WWII-Zickzack-Schützengräben vor den Front-Slots
      var inSecX = 0;
      for (var si0 = 0; si0 < 3; si0++) {
        var dsx = Math.abs(x - SECTION_X[si0]);
        if (dsx < 1.56) inSecX = Math.max(inSecX, Math.min(1, (1.56 - dsx) * 4.5));
      }
      var zpT = frontTrenchZ(x, false);
      var zeT = frontTrenchZ(x, true);
      var tPlayer = Math.exp(-Math.pow((z - zpT) / 0.112, 2)) * inSecX;
      var tEnemy  = Math.exp(-Math.pow((z - zeT) / 0.112, 2)) * inSecX;
      // Verbindungsgräben (Communication Trenches) zwischen Front & Support in den Abschnitts-Gassen (x = ±1.825)
      var commX = Math.exp(-Math.pow((Math.abs(x) - 1.825) / 0.102, 2));
      var commZ = ((z > 1.12 && z < 2.86) ? Math.min(1, Math.min(z - 1.12, 2.86 - z) * 5.0) : 0) +
                  ((z < -1.60 && z > -3.58) ? Math.min(1, Math.min(-1.60 - z, z + 3.58) * 5.0) : 0);
      var tComm = commX * commZ;
      var trenchCut = -(Math.max(tPlayer, tEnemy, tComm)) * 0.215;

      var bPlayer = Math.exp(-Math.pow((z - (zpT - 0.135)) / 0.085, 2)) * inSecX;
      var bEnemy  = Math.exp(-Math.pow((z - (zeT + 0.135)) / 0.085, 2)) * inSecX;
      var berm = (bPlayer + bEnemy) * 0.044;

      var dRoad = Math.abs(x - roadCenterX(z));
      var rut = (Math.exp(-Math.pow((dRoad - 0.24) / 0.08, 2)) + Math.exp(-Math.pow((dRoad + 0.24) / 0.08, 2))) * -0.024;
      return hill + micro + trenchCut + berm + rut;
    }

    // Einheitliche, exakt ebene Referenz-Höhe pro Reihe (0 Stufen zwischen Nachbar-Pads, 0 Clipping!)
    for (var pi = 0; pi < padList.length; pi++) {
      var pp = padList[pi];
      if (pp.isFront) pp.padY = -0.015;
      else if (pp.isNml) pp.padY = 0.00;
      else if (pp.isSupport) pp.padY = 0.02;
      else pp.padY = 0.05; // Decks, Friedhöfe & Doktrinen
    }

    return function getHeightAt(x, z) {
      var h = rawBaseHeight(x, z);

      // Passender Heightmap-Ausschnitt unter den modellierten Krater-Meshes (kein Z-Fighting im Trichter!)
      var maxCraterCut = 0.0;
      for (var ci = 0; ci < craterList.length; ci++) {
        var cr = craterList[ci];
        var dx = x - cr.x, dz = z - cr.z;
        var d2 = dx * dx + dz * dz;
        var cutR = cr.r * 0.90;
        if (d2 >= cutR * cutR) continue;
        var t = 1.0 - d2 / (cutR * cutR);
        var cut = (cr.depth + 0.03) * Math.pow(t, 1.25);
        if (cut > maxCraterCut) maxCraterCut = cut;
      }
      h -= maxCraterCut;

      // Exakte Pad-Glättung: innerhalb jedes Karten-/Token-/Stapel-Footprints ist y === p.padY!
      var bestW = 0;
      var targetY = h;
      var skirt = 0.22;
      for (var i = 0; i < padList.length; i++) {
        var p = padList[i];
        var oxp = Math.max(0, Math.abs(x - p.cx) - p.hw);
        var ozp = Math.max(0, Math.abs(z - p.cz) - p.hd);
        if (oxp >= skirt || ozp >= skirt) continue;
        var distOut = Math.sqrt(oxp * oxp + ozp * ozp);
        if (distOut >= skirt) continue;
        var u = 1.0 - distOut / skirt;
        var w = u * u * (3.0 - 2.0 * u); // smoothstep, = 1.0 überall im Pad!
        if (w > bestW) {
          bestW = w;
          targetY = p.padY;
          if (bestW >= 0.9999) return targetY;
        }
      }
      return bestW > 0 ? (h * (1.0 - bestW) + targetY * bestW) : h;
    };
  }

  /* =========================================================================
   * 3D-PARTIKEL-FX (Explosionen, Rauch, Mündungsfeuer, Leuchtkugel)
   * ========================================================================= */
  function createFx3DSystem(THREE, scene, disposables) {
    var fxGroup = new THREE.Group();
    scene.add(fxGroup);

    var spriteTex = null;
    if (typeof document !== 'undefined' && document.createElement) {
      var c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      var ctx = c.getContext && c.getContext('2d');
      if (ctx && ctx.createRadialGradient) {
        var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.45, 'rgba(255,245,220,0.65)');
        g.addColorStop(1, 'rgba(255,220,180,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      }
      spriteTex = new THREE.CanvasTexture(c);
      disposables.textures.push(spriteTex);
    }

    var particles = [];
    var flashes = [];

    function spawnBurst(x, y, z, colorHex, count, speed, size, life, gravity) {
      for (var i = 0; i < count; i++) {
        var mat = new THREE.SpriteMaterial({
          map: spriteTex,
          color: colorHex,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: (colorHex > 0x777777) ? THREE.AdditiveBlending : THREE.NormalBlending
        });
        var sp = new THREE.Sprite(mat);
        sp.position.set(x + (Math.random() - 0.5) * 0.18, y + 0.08, z + (Math.random() - 0.5) * 0.18);
        sp.scale.setScalar(size * (0.65 + Math.random() * 0.7));
        fxGroup.add(sp);
        var ang = Math.random() * Math.PI * 2;
        var spd = speed * (0.4 + Math.random() * 0.8);
        particles.push({
          sp: sp, mat: mat,
          vx: Math.cos(ang) * spd, vy: speed * (0.7 + Math.random() * 0.9), vz: Math.sin(ang) * spd,
          g: gravity, age: 0, life: life * (0.7 + Math.random() * 0.5),
          baseScale: sp.scale.x, grow: colorHex <= 0x666666 ? 1.8 : 0.6
        });
      }
    }

    function spawnExplosion(x, y, z, intensity) {
      var k = intensity || 1.0;
      spawnBurst(x, y, z, 0xff9b36, Math.round(10 * k), 1.2 * k, 0.52 * k, 0.48, -0.4);
      spawnBurst(x, y + 0.1, z, 0x3b342e, Math.round(12 * k), 0.75 * k, 0.78 * k, 1.35, 0.35);
      var light = new THREE.PointLight(0xff8c2b, 5.2 * k, 6.5, 1.8);
      light.position.set(x, y + 0.55, z);
      fxGroup.add(light);
      flashes.push({ light: light, age: 0, life: 0.45, maxI: 5.2 * k });
    }

    function update(dt) {
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          fxGroup.remove(p.sp);
          p.mat.dispose();
          particles.splice(i, 1);
          continue;
        }
        var t = p.age / p.life;
        p.vy += p.g * dt;
        p.sp.position.x += p.vx * dt;
        p.sp.position.y += p.vy * dt;
        p.sp.position.z += p.vz * dt;
        p.sp.scale.setScalar(p.baseScale * (1 + t * p.grow));
        p.mat.opacity = (1 - t) * (1 - t * 0.4);
      }
      for (var j = flashes.length - 1; j >= 0; j--) {
        var f = flashes[j];
        f.age += dt;
        if (f.age >= f.life) {
          fxGroup.remove(f.light);
          flashes.splice(j, 1);
          continue;
        }
        f.light.intensity = f.maxI * Math.pow(1 - f.age / f.life, 2);
      }
    }

    return { spawnExplosion: spawnExplosion, update: update, group: fxGroup };
  }

  /* =========================================================================
   * HAUPT-BUILDER: buildEnvironment(THREE, scene, opts)
   * ========================================================================= */
  function buildEnvironment(THREE, scene, opts) {
    opts = opts || {};
    var quality = opts.quality || 'high';
    var software = !!opts.software;
    var mobile = !!opts.mobile;
    var addons = opts.addons || {};
    var loaders = opts.loaders || {
      gltf: addons.GLTFLoader ? new addons.GLTFLoader() : null,
      rgbe: addons.RGBELoader ? new addons.RGBELoader() : null
    };
    var onReady = typeof opts.onReady === 'function' ? opts.onReady : (typeof opts.onAssetsReady === 'function' ? opts.onAssetsReady : null);
    var onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;
    var Props = global.DCTable3DProps || null;

    var disposables = { geometries: [], materials: [], textures: [] };
    var slotMeta = buildSlotMeta(opts.layout || DEFAULT_LAYOUT);
    var allPads = buildAllPads(slotMeta, opts.layout || DEFAULT_LAYOUT);
    // Einheitlicher Weltmaßstab: 1 Welteinheit = 18 m (1 m = 0.0556 u; Hausgeschoss ~3 m = 0.167 u, Sandsack ~0.061x0.020x0.031 u)
    var WORLD_METRES_PER_UNIT = 18.0;
    var SCALE_M = 1.0 / WORLD_METRES_PER_UNIT;
    var SANDBAG_SCALE_XZ = 0.145; // bagGeo (0.42x0.145x0.215) -> 0.061 x 0.020 x 0.031 u (~3.4x kleiner als vorher!)
    var SANDBAG_SCALE_Y  = 0.138;

    var activeCraters = [];
    var currentTerrainMesh = null;
    var destructionHits = [];
    var destructibleItems = [];
    var destructiblePools = { stone: null, brick: null, sandbag: null };
    var rubbleBlockIM = null;
    var rubbleBagIM = null;
    var activeDebris = [];
    var lastElapsedSec = 0;
    var nmlProps = [];
    var lastOccupiedNml = [];
    var supportSlots = [];
    var scenerySites = (function () {
      var L = opts.layout || DEFAULT_LAYOUT;
      var myZ = L.mySupportZ != null ? L.mySupportZ : 3.48;
      var enZ = L.enemySupportZ != null ? L.enemySupportZ : -4.28;
      var sites = [];
      var layouts = {
        '1': [
          {kind:'tent',form:'ridge',fabric:'olive',tent:true,garnish:false},
          {kind:'artillery',form:'leanto',fabric:'grey',tent:false,garnish:false},
          {kind:'tent',form:'pup',fabric:'splinter',tent:true,garnish:false},
          {kind:'mortar',form:'aframe',fabric:'brown',tent:false,garnish:true},
          {kind:'dugout',form:'leanto',fabric:'olive',tent:false,garnish:false}
        ],
        '-1': [
          {kind:'ammo',form:'leanto',fabric:'brown',tent:false,garnish:true},
          {kind:'tent',form:'ridge',fabric:'splinter',tent:true,garnish:false},
          {kind:'artillery',form:'aframe',fabric:'olive',tent:false,garnish:true},
          {kind:'tent',form:'ridge',fabric:'brown',tent:true,garnish:true},
          {kind:'tent',form:'pup',fabric:'grey',tent:true,garnish:false}
        ]
      };
      [1, -1].forEach(function (side) {
        [-4.2, -1.8, 1.8, 4.2].forEach(function (x, i) {
          var q = layouts[String(side)][i];
          sites.push(Object.assign({}, q, {
            key: (side > 0 ? 'my' : 'enemy') + ':scenery:' + i,
            cx: x, cz: side > 0 ? myZ + 1.18 : enZ - 1.18,
            hx: 0.48, hz: 0.29, yaw: (i % 2 === 0 ? -.62 : .62)
          }));
        });
        sites.push(Object.assign({}, layouts[String(side)][4], {
          key: (side > 0 ? 'my' : 'enemy') + ':scenery:4',
          cx: side > 0 ? 6.05 : -6.05,
          cz: side > 0 ? 4.78 : -5.05,
          hx: 0.48, hz: 0.29, yaw: side > 0 ? -.62 : .62
        }));
      });
      return sites;
    })();
    function inScenerySite(x, z, margin) {
      var m = margin || 0;
      for (var i = 0; i < scenerySites.length; i++) {
        var q = scenerySites[i];
        var lx = (x - q.cx) * (q.cz < 0 ? -1 : 1);
        if (lx > -q.hx - 0.085 - m && lx < 0.79 + m && Math.abs(z - q.cz) < q.hz + 0.085 + m) return true;
      }
      return false;
    }
    // Vor dem ersten buildWorld(): die Tarnnetz-Streifen werden bereits beim Aufbau geschrieben.
    var TENT_DEFS = {
      ridge:     { form:'tent',   length:4.6/18, width:3.2/18, height:2.45/18 },
      pup:       { form:'tent',   length:2.0/18, width:1.35/18,height:1.10/18 },
      leanto:    { form:'leanto', length:4.4/18, width:3.6/18, height:2.35/18 },
      aframe:    { form:'aframe', length:4.8/18, width:3.8/18, height:2.50/18 }
    };

    var clothClock = 0, clothAccum = 0, clothLastEl = null;
    var clothManual = false;
    var supportWindLevel = 1.0;
    var CLOTH_DT = 1.0 / 60.0;
    var CLOTH_MAX_Y = 0.0365; // bleibt unter dem Kartenboden (+0.040)
    var clothFrustum = new THREE.Frustum();
    var clothProj = new THREE.Matrix4();
    var clothSphere = new THREE.Sphere();
    var occupiedSupport = [];
    var supportAssets = null;
    var supportFrames = [];
    var currentConfig = deriveTerrainFromSeed(opts.seed || 1944, opts.baseBiome || 'weide');
    if (opts.sections && opts.sections.length === 3) currentConfig.sections = opts.sections.slice();
    var currentTod = (opts.timeOfDay === 'night') ? 'night' : 'day';
    var currentGrassMat = null;
    var getHeightAt = makeHeightFn(currentConfig.seed);

    /* ---------- 1. PBR-TEXTUREN LADEN ---------- */
    var texLoader = new THREE.TextureLoader();
    var maxAniso = (opts.renderer && opts.renderer.capabilities && opts.renderer.capabilities.getMaxAnisotropy)
      ? Math.min(16, opts.renderer.capabilities.getMaxAnisotropy()) : 4;

    function loadTex(rel, isSRGB, repX, repY) {
      if (typeof document === 'undefined' || typeof document.createElementNS !== 'function') return null;
      var t = texLoader.load(ASSET_BASE + rel);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (repX || repY) t.repeat.set(repX || 1, repY || 1);
      if (isSRGB && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      disposables.textures.push(t);
      return t;
    }
    function loadPBR(folder, rx, ry) {
      return {
        albedo: loadTex('textures/' + folder + '/albedo.webp', true, rx, ry),
        normal: loadTex('textures/' + folder + '/normal.webp', false, rx, ry),
        roughness: loadTex('textures/' + folder + '/roughness.webp', false, rx, ry)
      };
    }

    var pbr = {
      grass:   loadPBR('grass_ground', 1, 1),
      groundNormal: loadTex('textures/grass_ground/normal.webp', false, 28, 22),
      mud:     loadPBR('brown_mud_02', 1, 1),
      forest:  loadPBR('forest_floor', 1, 1),
      cobble:  loadPBR('cobblestone_01', 1, 1),
      brick:   loadPBR('brick_moss_001', 2, 2),
      plaster: loadPBR('plaster_wall', 2, 2),
      roof:    loadPBR('roof_tiles', 2, 2),
      bark:    loadPBR('bark_brown_01', 1, 2),
      jute:    loadPBR('hessian_jute', 2, 2),
      facades: {
        townGrey:      loadTex('textures/facades/town_plaster_grey.webp',  true, 1, 1),
        townOchre:     loadTex('textures/facades/town_plaster_ochre.webp', true, 1, 1),
        townBrick:     loadTex('textures/facades/town_brick.webp',         true, 1, 1),
        farmStone:     loadTex('textures/facades/farm_stone.webp',         true, 1, 1),
        fachwerk:      loadTex('textures/facades/fachwerk_wall.webp',      true, 1, 1),
        ruinWall:      loadTex('textures/facades/ruin_wall.webp',          true, 1, 1),
        roofClayRed:   loadTex('textures/facades/roof_clay_red.webp',      true, 2, 1.5),
        roofClayBrown: loadTex('textures/facades/roof_clay_brown.webp',    true, 2, 1.5),
        roofSlate:     loadTex('textures/facades/roof_slate_grey.webp',    true, 2, 1.5)
      },
      foliage: {
        barkBirch: loadTex('textures/foliage/bark_birch.webp', true, 1, 2)
      }
    };

    /* ---------- 2. BELEUCHTUNG, HIMMEL, STERNE & ATMOSPHÄRE ---------- */
    // Fotografische RTS-Nachmittagssonne (~26° Höhe -> lange, weiche, diagonale Schlagschatten!)
    var sunLight = new THREE.DirectionalLight(0xffe9c8, 2.85);
    sunLight.position.set(-16.5, 9.2, 8.8);
    sunLight.castShadow = true;
    if (sunLight.shadow) {
      var smSize = (quality === 'low' || software) ? 1024 : 2048;
      if (sunLight.shadow.mapSize && sunLight.shadow.mapSize.set) sunLight.shadow.mapSize.set(smSize, smSize);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 48;
      var d = 12.8;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.024;
      sunLight.shadow.radius = 3.4;
    }
    scene.add(sunLight);

    // Kühle Himmels-Hemisphäre + warmer Erd-Bounce (malerische Tiefe in den Schatten!)
    var hemiLight = new THREE.HemisphereLight(0x84add8, 0x5a513c, 0.92);
    scene.add(hemiLight);

    // Dezentes Gegenlicht für Silhouetten & Baumkronen-Plastizität
    var rimLight = new THREE.DirectionalLight(0xa8c6e8, 0.52);
    rimLight.position.set(12, 7.5, -13);
    scene.add(rimLight);

    // Subtile lokale Beleuchtung der Kartenplätze im Nachtmodus (Lesbarkeit!)
    var nightCardLights = [];
    [-3.05, 0, 3.05].forEach(function (sx) {
      var lp = new THREE.PointLight(0xffcf88, 0.0, 5.2, 1.6);
      lp.position.set(sx, 1.35, 1.92);
      scene.add(lp);
      nightCardLights.push(lp);
      var le = new THREE.PointLight(0x8fb4e8, 0.0, 4.8, 1.7);
      le.position.set(sx, 1.25, -1.92);
      scene.add(le);
      nightCardLights.push(le);
    });

    // Lagerlaternen-Lichter (Nacht)
    var campLights = [];
    [[-5.0, 2.3], [5.0, 2.3], [-4.8, -2.2], [4.8, -2.2]].forEach(function (pos) {
      var cl = new THREE.PointLight(0xffa644, 0.0, 4.5, 1.8);
      cl.position.set(pos[0], 0.9, pos[1]); cl.castShadow = false;
      scene.add(cl);
      campLights.push(cl);
    });

    // Sternenhimmel (nur im Nachtmodus sichtbar)
    var starGeo = new THREE.BufferGeometry();
    var starPos = new Float32Array(320 * 3);
    var sRng = mulberry32(4409);
    for (var si = 0; si < 320; si++) {
      var th = sRng() * Math.PI * 2;
      var ph = Math.acos(0.12 + sRng() * 0.86);
      var sr = 36 + sRng() * 8;
      starPos[si * 3] = Math.sin(ph) * Math.cos(th) * sr;
      starPos[si * 3 + 1] = Math.cos(ph) * sr;
      starPos[si * 3 + 2] = Math.sin(ph) * Math.sin(th) * sr;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    var starMat = new THREE.PointsMaterial({ color: 0xdce8ff, size: 0.16, transparent: true, opacity: 0.85, fog: false });
    disposables.geometries.push(starGeo);
    disposables.materials.push(starMat);
    var stars = new THREE.Points(starGeo, starMat);
    stars.visible = false;
    scene.add(stars);

    // HDRI-Umgebungslicht (PMREM)
    var envMapDay = null;
    if (loaders.rgbe && opts.renderer && THREE.PMREMGenerator) {
      loaders.rgbe.load(ASSET_BASE + 'hdri/sky_battlefield_1k.hdr', function (hdrTex) {
        try {
          var pmrem = new THREE.PMREMGenerator(opts.renderer);
          envMapDay = pmrem.fromEquirectangular(hdrTex).texture;
          disposables.textures.push(envMapDay);
          hdrTex.dispose();
          pmrem.dispose();
          applyTimeOfDay(currentTod);
        } catch (e) {}
      });
    }

    var houseMats = Props ? Props.createHouseMaterials(THREE, pbr, disposables) : null;
    var barkMats = Props ? Props.createBarkMaterials(THREE, pbr, disposables) : null;

    function applyTimeOfDay(mode) {
      currentTod = (mode === 'night') ? 'night' : 'day';
      if (typeof ambience !== 'undefined' && ambience) ambience.setTimeOfDay(currentTod);
      var isNight = currentTod === 'night';
      if (isNight) {
        scene.background = new THREE.Color(0x1f304a);
        scene.fog = new THREE.FogExp2(0x14243a, 0.009);
        scene.environment = null;
        sunLight.color.setHex(0xb8d4ff);
        sunLight.intensity = 2.05;
        sunLight.position.set(13, 13.5, -9);
        hemiLight.color.setHex(0x6c8fc4);
        hemiLight.groundColor.setHex(0x2a3548);
        hemiLight.intensity = 1.15;
        rimLight.color.setHex(0x8cb2e8);
        rimLight.intensity = 0.78;
        stars.visible = true;
        if (houseMats && houseMats.windowLit) houseMats.windowLit.emissiveIntensity = 2.8;
        if (currentGrassMat) { currentGrassMat.emissiveIntensity = 0.0; currentGrassMat.envMapIntensity = 0.0; currentGrassMat.color.setHex(0x243028); }
        nightCardLights.forEach(function (l, idx) { l.intensity = (idx % 2 === 0) ? 1.25 : 0.90; });
        campLights.forEach(function (l) { l.intensity = 2.6; });
      } else {
        scene.background = new THREE.Color(0x9fb3c4);
        scene.fog = new THREE.FogExp2(0xa9b4b6, 0.0085);
        scene.environment = envMapDay || null;
        sunLight.color.setHex(0xffe4bc);
        sunLight.intensity = 2.95;
        sunLight.position.set(-15.8, 10.4, 9.2);
        hemiLight.color.setHex(0x88acd0);
        hemiLight.groundColor.setHex(0x5c5340);
        hemiLight.intensity = 1.38;
        rimLight.color.setHex(0xa8c6e8);
        rimLight.intensity = 0.55;
        stars.visible = false;
        if (houseMats && houseMats.windowLit) houseMats.windowLit.emissiveIntensity = 0.0;
        if (currentGrassMat) { currentGrassMat.emissiveIntensity = 0.05; currentGrassMat.envMapIntensity = 0.0; currentGrassMat.color.setHex(0xffffff); }
        nightCardLights.forEach(function (l) { l.intensity = 0.0; });
        campLights.forEach(function (l) { l.intensity = 0.0; });
      }
      return currentTod;
    }

    /* Bodennachtlicht wird direkt auf Gelände, Kratern und Gras berechnet,
       ohne flache Lichtflächen, die das unebene Gelände schneiden. */
    var groundLightUniforms = {
      uGroundLights: { value: Array.from({ length: 32 }, function () { return new THREE.Vector4(0, 0, 1, 0); }) },
      uGroundLightCount: { value: 0 },
      uGroundLightEnabled: { value: 0 }
    };
    function attachGroundLights(material) {
      var previous = material.onBeforeCompile;
      var previousKey = material.customProgramCacheKey;
      material.onBeforeCompile = function (shader, renderer) {
        if (previous) previous.call(this, shader, renderer);
        shader.uniforms.uGroundLights = groundLightUniforms.uGroundLights;
        shader.uniforms.uGroundLightCount = groundLightUniforms.uGroundLightCount;
        shader.uniforms.uGroundLightEnabled = groundLightUniforms.uGroundLightEnabled;
        shader.vertexShader = 'varying vec2 vGroundLightXZ;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', [
          '#include <project_vertex>',
          'vec4 groundLightWorld = vec4(transformed, 1.0);',
          '#ifdef USE_INSTANCING',
          'groundLightWorld = instanceMatrix * groundLightWorld;',
          '#endif',
          'vGroundLightXZ = (modelMatrix * groundLightWorld).xz;'
        ].join('\n'));
        shader.fragmentShader = [
          'varying vec2 vGroundLightXZ;',
          'uniform vec4 uGroundLights[32];',
          'uniform int uGroundLightCount;',
          'uniform float uGroundLightEnabled;',
          ''
        ].join('\n') + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          'if (uGroundLightEnabled > 0.5) {',
          '  float groundLightSum = 0.0;',
          '  for (int gi = 0; gi < 32; gi++) {',
          '    if (gi >= uGroundLightCount) break;',
          '    vec4 gl = uGroundLights[gi];',
          '    vec2 gd = vGroundLightXZ - gl.xy;',
          '    float gr = dot(gd, gd) / (gl.z * gl.z);',
          '    if (gr < 1.0) {',
          '      float gf = 1.0 - gr;',
          '      groundLightSum += gl.w * gf * gf;',
          '    }',
          '  }',
          '  totalEmissiveRadiance += vec3(1.0, 0.36, 0.075) * groundLightSum * (0.65 + min(diffuseColor.rgb * 2.0, vec3(0.65)));',
          '}'
        ].join('\n'));
      };
      material.customProgramCacheKey = function () {
        return (previousKey ? previousKey.call(this) : '') + '|ground-lights-v1';
      };
    }

    /* ---------- 3. MULTI-LAYER PBR BODEN-SPLAT-SHADER (2D Per-Slot + Anti-Tiling) ---------- */
    // Deterministische Feldparzellen & Feldwege in der Umgebung (Seed-gebunden, LAN-identisch)
    function sampleOuterParcel(x, z) {
      var seedOff = (currentConfig && typeof currentConfig.seed === 'number') ? (currentConfig.seed | 0) : 1337;
      var rx = x * 0.9925 + z * 0.1219;
      var rz = -x * 0.1219 + z * 0.9925;
      var pw = 3.8, pd = 3.1;
      var fx = Math.floor((rx + 28.0) / pw);
      var fz = Math.floor((rz + 24.0) / pd);
      var h = Math.abs((fx * 73 + fz * 31 + seedOff * 17) ^ (fx * 19 - fz * 43));
      var crop = h % 5; // 0=Goldener Weizen, 1=Dunkel gepflügt, 2=Helle Weide, 3=Blasses Stoppelfeld, 4=Dunkler Klee
      var lx = ((rx + 28.0) % pw + pw) % pw;
      var lz = ((rz + 24.0) % pd + pd) % pd;
      var edgeDist = Math.min(Math.min(lx, pw - lx), Math.min(lz, pd - lz));
      return { crop: crop, rx: rx, rz: rz, edgeDist: edgeDist };
    }

    function outerFieldMask(x, z) {
      var jitter = (fbm(x * 0.34 + 3.1, z * 0.34 - 1.7) - 0.5) * 1.15;
      var mx = Math.max(0, Math.min(1, (Math.abs(x) + jitter - 5.45) / 1.15));
      var mn = Math.max(0, Math.min(1, (-4.55 - z + jitter) / 1.15));
      var ms = Math.max(0, Math.min(1, (z - 4.15 + jitter) / 1.15));
      var m = Math.max(mx, Math.max(mn, ms));
      return m * m * (3 - 2 * m);
    }

    function outerPathFactor(x, z, outerM) {
      if (outerM < 0.15) return 0;
      var dNorth = Math.abs(z - (-6.35 + Math.sin(x * 0.20) * 0.42));
      var dWest  = Math.abs(x - (-7.85 + Math.sin(z * 0.22) * 0.34));
      var dEast  = Math.abs(x - ( 7.95 - Math.sin(z * 0.21) * 0.34));
      var d = Math.min(dNorth, Math.min(dWest, dEast));
      if (d > 0.44) return 0;
      return Math.max(0, 1.0 - d / 0.36) * outerM;
    }

    function buildTerrainMesh(analysis) {
      var segX = quality === 'low' ? 110 : 204;
      var segZ = quality === 'low' ? 88 : 160;
      var geo = new THREE.PlaneGeometry(48, 38, segX, segZ);
      geo.rotateX(-Math.PI * 0.5);

      var pos = geo.attributes.position;
      var count = pos.count;
      var splat = new Float32Array(count * 4); // r=grass, g=mud, b=forestFloor, a=gravel/cobble
      var vcol = new Float32Array(count * 3);  // Makro-Farbvariation & Vertex-AO
      var cells = slotMeta.all;

      for (var i = 0; i < count; i++) {
        var x = pos.getX(i), z = pos.getZ(i);
        var y = getHeightAt(x, z);
        pos.setY(i, y);

        // Ruhige, fotografische Makro-Variation (kein welliges/streifiges Rauschen!)
        var nMacro = fbm(x * 0.09 + 3.1, z * 0.09 - 1.7);
        var nDetail = valueNoise2D(x * 0.36 - 5.2, z * 0.36 + 2.4);

        // Lebendiges, seed-deterministisches Feld-Patchwork & Feldwege rund um das Spielfeld
        var oMask = outerFieldMask(x, z);
        var outerTintR = 0.0, outerTintG = 0.0, outerTintB = 0.0;
        var wGrass = 2.25 + (nMacro - 0.5) * 0.14;
        var wMud = 0.0;
        var wForest = Math.max(0, (nMacro - 0.78) * 0.20);
        var wCobble = 0.0;
        var marginAo = 0.0;
        if (oMask > 0.01) {
          var op = sampleOuterParcel(x, z);
          var stripe = Math.sin(op.rx * 22.0) * 0.085;
          var furrowOut = 0.5 + 0.5 * Math.sin(op.rz * 24.0);
          if (op.crop === 0) {
            // Goldener Weizen mit sichtbarer Erntereihen-Textur
            wGrass *= (1.0 - oMask * 0.76);
            wCobble += oMask * 0.85;
            wForest += oMask * 0.90;
            wMud += oMask * 0.55;
            outerTintR = (0.34 + stripe) * oMask;
            outerTintG = (0.24 + stripe * 0.80) * oMask;
            outerTintB = -0.14 * oMask;
          } else if (op.crop === 1) {
            // Dunkelbraun gepflügte Furchen
            wGrass *= (1.0 - oMask * 0.55);
            wMud += oMask * (1.30 + furrowOut * 1.60);
            wForest += oMask * 0.20;
            outerTintR = (0.10 + (furrowOut - 0.5) * 0.14) * oMask;
            outerTintG = (0.04 + (furrowOut - 0.5) * 0.10) * oMask;
            outerTintB = -0.10 * oMask;
          } else if (op.crop === 2) {
            // Helle, frische Sommerweide
            outerTintR = 0.02 * oMask;
            outerTintG = 0.14 * oMask;
            outerTintB = -0.02 * oMask;
          } else if (op.crop === 3) {
            // Blasses Stoppelfeld / Brache
            wGrass *= (1.0 - oMask * 0.68);
            wCobble += oMask * 1.15;
            wForest += oMask * 0.75;
            wMud += oMask * 0.45;
            outerTintR = (0.24 + stripe * 0.65) * oMask;
            outerTintG = (0.21 + stripe * 0.55) * oMask;
            outerTintB = 0.04 * oMask;
          } else {
            // Sattes dunkleres Klee-/Wiesengrün
            wForest += oMask * 0.45;
            outerTintR = -0.12 * oMask;
            outerTintG = -0.03 * oMask;
            outerTintB = -0.10 * oMask;
          }
          // Klarer Feldrain- / Hecken-Saum als Parzellengrenze (gut lesbares Patchwork in der Übersicht!)
          if (op.edgeDist < 0.24) {
            var eW = (1.0 - op.edgeDist / 0.24) * oMask;
            wForest += eW * 2.40;
            wGrass *= (1.0 - eW * 0.55);
            marginAo = eW * 0.10;
            outerTintR -= eW * 0.08;
            outerTintG -= eW * 0.03;
            outerTintB -= eW * 0.06;
          }
          // Feldwege mit Fahrspuren zwischen den Parzellen
          var pFac = outerPathFactor(x, z, oMask);
          if (pFac > 0.01) {
            wMud += pFac * 1.10;
            wCobble += pFac * 1.25;
            wGrass *= (1.0 - pFac * 0.78);
            outerTintR += pFac * 0.10;
            outerTintG += pFac * 0.07;
          }
        }
        var ackerWeight = 0.0;
        var kraterWeight = 0.0;
        var waldWeight = 0.0;
        var stadtWeight = 0.0;
        var craterBowlW = 0.0;
        var craterRimW = 0.0;

        // Durchgehende WWII-Zickzack-Schützengräben (dunkle Grabensohle + hellere Brüstungs-Krone, aus Übersicht lesbar!)
        var inSecSplat = 0;
        for (var si1 = 0; si1 < 3; si1++) {
          var dsx1 = Math.abs(x - SECTION_X[si1]);
          if (dsx1 < 1.56) inSecSplat = Math.max(inSecSplat, Math.min(1, (1.56 - dsx1) * 4.5));
        }
        var zpS = frontTrenchZ(x, false);
        var zeS = frontTrenchZ(x, true);
        var commXS = Math.exp(-Math.pow((Math.abs(x) - 1.825) / 0.105, 2));
        var commZS = ((z > 1.14 && z < 2.84) ? 1 : 0) + ((z < -1.62 && z > -3.56) ? 1 : 0);
        var trenchW = Math.min(1.0, (Math.exp(-Math.pow((z - zpS) / 0.115, 2)) + Math.exp(-Math.pow((z - zeS) / 0.115, 2))) * inSecSplat + commXS * commZS * 0.92);
        var bermW = Math.min(1.0, (Math.exp(-Math.pow((z - (zpS - 0.175)) / 0.095, 2)) + Math.exp(-Math.pow((z - (zeS + 0.175)) / 0.095, 2))) * inSecSplat);
        // Eng begrenzte Erde NUR direkt in kleinen Grabenbuchten — Umfeld bleibt ruhige grüne Wiese!
        var frontBayW = 0.0;
        var pitWarpX = (nDetail - 0.5) * 0.12;
        var pitWarpZ = (nMacro - 0.5) * 0.12;
        if (Math.abs(x) < 5.2 && ((z > 1.15 && z < 4.40) || (z < -1.65 && z > -4.90))) {
          for (var spi = 0; spi < allPads.length; spi++) {
            var sp = allPads[spi];
            if (sp.isFront) {
              var fBayZ = sp.cz > 0 ? (frontTrenchZ(sp.cx, false) + 0.18) : (frontTrenchZ(sp.cx, true) - 0.18);
              var fdx = (x + pitWarpX - sp.cx) / 0.28;
              var fdz = (z + pitWarpZ - fBayZ) / 0.20;
              var fd = Math.sqrt(fdx * fdx + fdz * fdz);
              if (fd < 0.90) frontBayW = Math.max(frontBayW, (1.0 - fd / 0.90) * 0.55);
            }
          }
        }
        wMud += trenchW * 7.50 + bermW * 1.20 + frontBayW * 2.10;
        wGrass *= (1.0 - Math.min(0.96, trenchW * 0.96 + bermW * 0.30 + frontBayW * 0.58));

        // Sauber definierter Feld-/Dorfweg mit klaren Fahrspuren
        var dRoad = Math.abs(x - roadCenterX(z));
        if (dRoad < 0.56) {
          var roadCore = Math.max(0, 1.0 - dRoad / 0.42);
          var rutW = Math.exp(-Math.pow((Math.abs(dRoad - 0.14)) / 0.055, 2));
          wMud += roadCore * 0.48 + rutW * 0.85;
          wCobble += roadCore * 0.92;
        }

        // 2D Per-Slot Terrain-Splatting mit weicher Nachbar-Überblendung (6 Reihen × 9 Spalten)
        if (Math.abs(x) < 6.2 && z > -5.9 && z < 4.9) {
          var wSum = 0.0;
          var sStadt = 0.0, sWald = 0.0, sKrater = 0.0, sAcker = 0.0;
          var warpX = x + (nDetail - 0.5) * 0.56;
          var warpZ = z + (nMacro - 0.5) * 0.56;
          for (var ci = 0; ci < cells.length; ci++) {
            var m = cells[ci];
            var dx = (warpX - m.x) / (m.hw * 1.38);
            var dz = (warpZ - m.terrainZ) / (m.hd * 1.38);
            var d2 = dx * dx + dz * dz;
            if (d2 > 2.6) continue;
            var w = Math.exp(-d2 * 1.65);
            wSum += w;
            var ct = analysis.types[m.row][m.col];
            if (ct === 'stadt') {
              var inf = analysis.info[m.row][m.col];
              // Durchgehende Straßen & Höfe bei verschmolzenen Stadt-Nachbarn
              var streetBoost = (inf.sameL || inf.sameR || inf.sameN || inf.sameS) ? 1.35 : 0.95;
              sStadt += w * streetBoost;
            } else if (ct === 'wald') {
              sWald += w;
            } else if (ct === 'krater') {
              sKrater += w;
            } else if (ct === 'acker') {
              sAcker += w;
            }
          }
          if (wSum > 0.01) {
            var norm = Math.min(1.0, wSum);
            sStadt = (sStadt / wSum) * norm;
            sWald = (sWald / wSum) * norm;
            sKrater = (sKrater / wSum) * norm;
            sAcker = (sAcker / wSum) * norm;

            // Ruhige Wiesen-Mitte: Per-Slot-Terraintypen bleiben lesbar, aber subtil (keine dunklen Schmutz-/Schlammflecken!)
            var nonWeide = Math.min(1.0, sStadt * 0.74 + sWald * 0.48 + sKrater * 0.16 + sAcker * 0.54);
            wGrass *= (1.0 - nonWeide);
            wCobble += sStadt * 3.10;
            wMud += sStadt * 0.10;
            wForest += sWald * 2.10;
            // Krater-Slots: Untergrund bleibt ruhige Wiese mit minimalem Erdton; die modellierten Krater-Meshes liefern Trichter & Rand!
            wMud += sKrater * 0.32;
            // Acker: dezente Pflugfurchen & warmer Ton NUR in Acker-Slots
            var furrow = 0.5 + 0.5 * Math.sin(z * 21.0);
            wMud += sAcker * (0.55 + furrow * 1.15);
            wForest += sAcker * 0.35;
            ackerWeight = sAcker;
            kraterWeight = sKrater;
            waldWeight = sWald;
            stadtWeight = sStadt;
          }
        }

        // Dezenter Waldboden unter den fernen Hügelwäldern
        if (z < -6.4 || Math.abs(x) > 8.2) {
          wForest += Math.max(0, nMacro - 0.52) * 0.55;
        }

        var sum = wGrass + wMud + wForest + wCobble + 0.0001;
        splat[i * 4]     = wGrass / sum;
        splat[i * 4 + 1] = wMud / sum;
        splat[i * 4 + 2] = wForest / sum;
        splat[i * 4 + 3] = wCobble / sum;

        // Natürliche, helle Wiesen-Tonung im Zentrum; dunkle AO NUR eng im Grabenboden (keine Krater-Schmutzflecken!)
        var ao = 1.0 - trenchW * 0.58 - frontBayW * 0.18 - waldWeight * 0.05 - marginAo - Math.max(0, (0.22 - nDetail) * 0.03);
        var furrowTint = ackerWeight * (Math.sin(z * 21.0)) * 0.10;
        var fieldTintR = outerTintR + ackerWeight * 0.18 + furrowTint - waldWeight * 0.06 + stadtWeight * 0.08 - trenchW * 0.16 + bermW * 0.12;
        var fieldTintG = outerTintG + ackerWeight * 0.10 + furrowTint * 0.65 - waldWeight * 0.03 + stadtWeight * 0.06 - trenchW * 0.18 + bermW * 0.09;
        var fieldTintB = outerTintB - ackerWeight * 0.12 - waldWeight * 0.06 + stadtWeight * 0.05 - trenchW * 0.18 + bermW * 0.03;
        var warmShift = (nMacro - 0.5) * 0.035;
        // Einheitliche Olivpalette: Felder und Stellungen bleiben erkennbar, Übergänge wirken ruhiger.
        var coherentR = fieldTintR - outerTintR * 0.38 - ackerWeight * 0.08;
        var coherentG = fieldTintG - outerTintG * 0.38 - ackerWeight * 0.03;
        var coherentB = fieldTintB - outerTintB * 0.50 + ackerWeight * 0.06;
        vcol[i * 3]     = Math.max(0.28, Math.min(1.18, (0.97 + warmShift * 0.6 + coherentR) * ao));
        vcol[i * 3 + 1] = Math.max(0.26, Math.min(1.18, (1.05 + warmShift * 0.2 + coherentG) * ao));
        vcol[i * 3 + 2] = Math.max(0.22, Math.min(1.08, (0.93 - warmShift * 0.2 + coherentB) * ao));
      }

      geo.setAttribute('aSplat', new THREE.BufferAttribute(splat, 4));
      geo.setAttribute('color', new THREE.BufferAttribute(vcol, 3));
      geo.computeVertexNormals();
      disposables.geometries.push(geo);

      var mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pbr.grass.albedo,
        normalMap: pbr.groundNormal || pbr.grass.normal,
        normalScale: new THREE.Vector2(0.16, 0.16),
        envMapIntensity: 0.16,
        roughness: 0.96,
        metalness: 0.02,
        vertexColors: true
      });

      mat.onBeforeCompile = function (shader) {
        shader.uniforms.uGrassMap = { value: pbr.grass.albedo };
        shader.uniforms.uMudMap = { value: pbr.mud.albedo };
        shader.uniforms.uForestMap = { value: pbr.forest.albedo };
        shader.uniforms.uCobbleMap = { value: pbr.cobble.albedo };

        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', [
            '#include <common>',
            'attribute vec4 aSplat;',
            'varying vec4 vSplat;',
            'varying vec3 vWorldXZ;'
          ].join('\n'))
          .replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'vSplat = aSplat;',
            'vWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xyz;'
          ].join('\n'));

        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', [
            '#include <common>',
            'uniform sampler2D uGrassMap;',
            'uniform sampler2D uMudMap;',
            'uniform sampler2D uForestMap;',
            'uniform sampler2D uCobbleMap;',
            'varying vec4 vSplat;',
            'varying vec3 vWorldXZ;',
            'vec3 sampleAntiTile(sampler2D tex, vec2 p, float scale) {',
            '  vec2 uv1 = p * scale;',
            '  vec2 uv2 = (mat2(0.80, -0.60, 0.60, 0.80) * p) * (scale * 0.63) + vec2(3.7, 1.9);',
            '  float b = 0.5 + 0.5 * sin(p.x * 0.55 + p.y * 0.43) * cos(p.x * 0.37 - p.y * 0.61);',
            '  return mix(texture2D(tex, uv1).rgb, texture2D(tex, uv2).rgb, b * 0.46);',
            '}'
          ].join('\n'))
          .replace('#include <map_fragment>', [
            'vec2 wp = vWorldXZ.xz;',
            'vec3 cG = sampleAntiTile(uGrassMap, wp, 1.35) * vec3(0.76, 1.06, 0.62);',
            'vec3 cM = sampleAntiTile(uMudMap, wp, 1.45) * vec3(0.96, 0.83, 0.61);',
            'vec3 cF = sampleAntiTile(uForestMap, wp, 1.30) * vec3(0.72, 0.70, 0.46);',
            'vec3 cC = sampleAntiTile(uCobbleMap, wp, 2.35) * vec3(0.87, 0.84, 0.78);',
            'vec4 sw = vSplat / max(0.0001, vSplat.x + vSplat.y + vSplat.z + vSplat.w);',
            'float terrainDist = length(cameraPosition - vWorldXZ);',
            'float terrainFar = smoothstep(4.5, 14.0, terrainDist);',
            'vec3 calmG = vec3(0.145, 0.181, 0.082);',
            'vec3 calmM = vec3(0.151, 0.139, 0.087);',
            'vec3 calmF = vec3(0.132, 0.158, 0.077);',
            'vec3 calmC = vec3(0.184, 0.177, 0.126);',
            'float detailG = clamp(dot(cG, vec3(0.299, 0.587, 0.114)) / 0.116, 0.45, 1.65) - 1.0;',
            'float detailM = clamp(dot(cM, vec3(0.299, 0.587, 0.114)) / 0.056, 0.45, 1.65) - 1.0;',
            'float detailF = clamp(dot(cF, vec3(0.299, 0.587, 0.114)) / 0.181, 0.45, 1.65) - 1.0;',
            'float detailC = clamp(dot(cC, vec3(0.299, 0.587, 0.114)) / 0.127, 0.45, 1.65) - 1.0;',
            'float detail = detailG * sw.x + detailM * sw.y + detailF * sw.z + detailC * sw.w;',
            'vec3 palette = calmG * sw.x + calmM * sw.y + calmF * sw.z + calmC * sw.w;',
            'float broad = sin(wp.x * 0.43 + sin(wp.y * 0.31) * 1.4) * sin(wp.y * 0.37 - wp.x * 0.16);',
            'float detailAmount = mix(0.88, 0.25, terrainFar);',
            'vec3 blended = palette * (1.0 + detail * detailAmount + broad * 0.035) * 1.04;',
            'diffuseColor.rgb *= blended;'
          ].join('\n'))
          .replace('#include <roughnessmap_fragment>', [
            '#include <roughnessmap_fragment>',
            'roughnessFactor = mix(0.96, 0.90, clamp(vSplat.y, 0.0, 1.0));'
          ].join('\n'))
          .replace('#include <normal_fragment_maps>', [
            'vec3 terrainNormal = normal;',
            '#include <normal_fragment_maps>',
            'normal = normalize(mix(normal, terrainNormal, 0.75 * smoothstep(4.5, 14.0, length(cameraPosition - vWorldXZ))));'
          ].join('\n'));
      };
      disposables.materials.push(mat);

      attachGroundLights(mat);
      var mesh = new THREE.Mesh(geo, mat);
      mesh.name = 'terrain';
      mesh.receiveShadow = true;
      return mesh;
    }

    /* ---------- 4. CC0 GLTF-MODELLE LADEN & CACHEN ---------- */
    var gltfTemplates = {};
    var pendingGltfSpawns = [];
    var modelSpecs = [
      { key: 'shrub02',  url: 'models/shrub_02/shrub_02.gltf' },
      { key: 'shrub03',  url: 'models/shrub_03/shrub_03.gltf' },
      { key: 'shrub04',  url: 'models/shrub_04/shrub_04.gltf' },
      { key: 'fern',     url: 'models/fern_02/fern_02.gltf' },
      { key: 'grass',    url: 'models/grass_medium_01/grass_medium_01.gltf' },
      { key: 'boulder',  url: 'models/boulder_01/boulder_01.gltf' },
      { key: 'stump',    url: 'models/tree_stump_01/tree_stump_01.gltf' },
      { key: 'log',      url: 'models/dead_tree_trunk/dead_tree_trunk.gltf' },
      { key: 'crate',    url: 'models/wooden_military_crate/wooden_military_crate.gltf' },
      { key: 'ammo',     url: 'models/ammo_box/ammo_box.gltf' },
      { key: 'jerrycan', url: 'models/metal_jerrycan_green/metal_jerrycan_green.gltf' }
    ];

    var worldGroup = new THREE.Group();
    scene.add(worldGroup);
    var dynamicCratersGroup = new THREE.Group();
    scene.add(dynamicCratersGroup);
    var windUniforms = { uTime: { value: 0 }, uGust: { value: 0 } };
    var spawnedTrees = []; // { group, crownAnchors, species, scale, rngSeed }

    // Clont ein CC0-Modell mit sauberer Farbtönung (für verschiedene Baumarten!)
    var tintedMatCache = {};
    function cloneModel(key, tintHex) {
      var tpl = gltfTemplates[key];
      if (!tpl) return null;
      var cl = tpl.clone(true);
      if (tintHex != null) {
        var cKey = key + '_' + tintHex;
        cl.traverse(function (n) {
          if (!n.isMesh || !n.material) return;
          var mKey = cKey + '_' + (n.material.name || n.name || 'm');
          if (!tintedMatCache[mKey]) {
            var nm = n.material.clone();
            nm.color = new THREE.Color(tintHex);
            nm.roughness = Math.max(0.72, nm.roughness || 0.85);
            if (nm.alphaMap || (nm.map && key !== 'boulder' && key !== 'stump' && key !== 'crate')) {
              nm.alphaTest = 0.35;
              nm.alphaToCoverage = true;
              nm.side = THREE.DoubleSide;
            }
            tintedMatCache[mKey] = nm;
            disposables.materials.push(nm);
          }
          n.material = tintedMatCache[mKey];
          n.castShadow = true;
          n.receiveShadow = true;
        });
      }
      return cl;
    }

    function queueGltf(key, x, z, scale, rotY, yOff, tintHex) {
      if (gltfTemplates[key]) {
        var obj = cloneModel(key, tintHex);
        if (!obj) return;
        obj.scale.setScalar(scale);
        obj.position.set(x, getHeightAt(x, z) + (yOff || 0), z);
        obj.rotation.y = rotY || 0;
        // Auch nachträglich geladene Modelle dürfen die Tarnnetze nicht durchdringen.
        if (obj.updateMatrixWorld) {
          obj.updateMatrixWorld(true);
          var modelBox = new THREE.Box3().setFromObject(obj);
          if (!modelBox.isEmpty()) {
            for (var mi = 0; mi < scenerySites.length; mi++) {
              var ms = scenerySites[mi];
              var minX = ms.cz < 0 ? ms.cx - 0.79 : ms.cx - ms.hx - 0.085;
              var maxX = ms.cz < 0 ? ms.cx + ms.hx + 0.085 : ms.cx + 0.79;
              if (modelBox.max.x > minX && modelBox.min.x < maxX &&
                  modelBox.max.z > ms.cz - ms.hz - 0.085 && modelBox.min.z < ms.cz + ms.hz + 0.085) {
                obj.visible = false;
                break;
              }
            }
          }
        }
        worldGroup.add(obj);
      } else {
        pendingGltfSpawns.push({ key: key, x: x, z: z, scale: scale, rotY: rotY || 0, yOff: yOff || 0, tintHex: tintHex });
      }
    }

    /* ---------- 4b. EUROPÄISCHE WK-II-VEGETATION (Ast-Skelette, volumetrische Laubcluster, Vertex-Wind & Bocage-Instancing) ---------- */
    var vegStats = {
      heroTrees: 0, heroBySpecies: {}, bgTrees: 0,
      hedgeBanks: 0, hedgeBushes: 0, undergrowth: 0, fallenLogs: 0,
      cropRows: 0, grassTufts: 0, weedClumps: 0, wildflowers: 0,
      minTreeH: 99, maxTreeH: 0
    };
    var vegCollectors = { hedgeBanks: [], hedgeBushes: [], forestLogs: [], cropRows: [] };

    var foliageSunDir = { value: new THREE.Vector3(-16.5, 9.2, 8.8).normalize() };
    function attachFoliageShader(mat, swayAmp) {
      var amp = swayAmp || 0.032;
      mat.onBeforeCompile = function (shader) {
        shader.uniforms.uTime = windUniforms.uTime;
        shader.uniforms.uFolSun = foliageSunDir;
        shader.uniforms.uGust = windUniforms.uGust;
        shader.vertexShader = 'uniform float uTime;\nuniform float uGust;\nvarying vec3 vFolN;\nvarying vec3 vFolW;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'vec4 fWPos = modelMatrix * vec4(transformed, 1.0);',
            '#ifdef USE_INSTANCING',
            '  fWPos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);',
            '#endif',
            'float fFlex = clamp((transformed.y + 0.12) * 1.15, 0.0, 1.4);',
            'float fPhase = uTime * 1.35 + fWPos.x * 0.72 + fWPos.z * 0.58;',
            'float fWave = (sin(fPhase) * 0.68 + sin(fPhase * 2.13 + fWPos.z * 0.9) * 0.32) * fFlex * ' + amp.toFixed(4) + ' * (1.0 + uGust);',
            'transformed.x += fWave;',
            'transformed.z += fWave * 0.55;',
         'vec3 fN = objectNormal;',
         '#ifdef USE_INSTANCING',
         '  fN = mat3(instanceMatrix) * fN;',
         '#endif',
         'vFolN = normalize(mat3(modelMatrix) * fN);',
         'vFolW = fWPos.xyz;'
          ].join('\n')
        );
        shader.fragmentShader = 'uniform vec3 uFolSun;\nvarying vec3 vFolN;\nvarying vec3 vFolW;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          [
            '{',
            '  vec3 fNw = normalize(vFolN);',
            '  if (!gl_FrontFacing) fNw = -fNw;',
            '  float fHemi = clamp(fNw.y * 0.5 + 0.5, 0.0, 1.0);',
            '  float fSun = dot(fNw, uFolSun);',
            '  float fLit = smoothstep(-0.45, 0.70, fSun);',
            '  float fShade = 0.78 + 0.28 * fHemi + 0.46 * fLit;',
            '  float fFar = smoothstep(5.0, 16.0, length(cameraPosition - vFolW));',
            '  fShade = mix(fShade, 1.04, 0.18 + 0.42 * fFar);',
            '  gl_FragColor.rgb *= fShade;',
            '  vec3 fV = normalize(cameraPosition - vFolW);',
            '  float fBack = pow(clamp(dot(fV, -uFolSun), 0.0, 1.0), 2.0);',
            '  float fRim = pow(1.0 - abs(dot(fNw, fV)), 2.2);',
            '  gl_FragColor.rgb += diffuseColor.rgb * (vec3(0.05, 0.058, 0.022) + vec3(0.20, 0.21, 0.08) * fBack * (0.35 + 0.65 * fRim) * (1.0 - 0.45 * fFar));',
            '  float fLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));',
            '  vec3 fOlive = clamp(fLum * vec3(1.03, 1.08, 0.76), 0.0, 1.0);',
            '  gl_FragColor.rgb = mix(gl_FragColor.rgb, fOlive, 0.12 + 0.30 * fFar);',
            '}',
            '#include <dithering_fragment>'
          ].join('\n')
        );
      };
      return mat;
    }

    // Einheitliche, entsättigte WK-II-Europa-Palette (gedämpftes Oliv-/Salbeigrün, 0 Neon/Emissive!)
    var foliageTextures = {
      oak:   loadTex('textures/foliage/oak.webp',   true, 1, 1),
      beech: loadTex('textures/foliage/beech.webp', true, 1, 1),
      birch: loadTex('textures/foliage/birch.webp', true, 1, 1),
      pine:  loadTex('textures/foliage/pine.webp',  true, 1, 1)
    };
    var foliageBaseTints = {
      oak:    [0xdfe6b4, 0xd0d8a6, 0xe8ecbe, 0xc6cf9c, 0xd8dcae, 0xcbd6a2],
      beech:  [0xd6deb0, 0xc8d2a2, 0xe0e6b8, 0xbec99a, 0xd2d8aa, 0xc2cca0],
      birch:  [0xeaedbc, 0xdde2b0, 0xf0f1c4, 0xd4daa8, 0xe4e8b6, 0xd8dead],
      poplar: [0xdde4b2, 0xd0d8a6, 0xe6eabc, 0xc8d2a0],
      pine:   [0xb4c09a, 0xa8b48e, 0xbcc8a2, 0xa0ac86, 0xb0bc96],
      fruit:  [0xe2e6b6, 0xd6dcaa, 0xeaeabe, 0xcdd4a2]
    };
    var rtsFoliageVariants = {};
    Object.keys(foliageBaseTints).forEach(function (spKey) {
      var texKey = (spKey === 'poplar') ? 'birch' : (spKey === 'fruit' ? 'beech' : spKey);
      var tex = foliageTextures[texKey] || foliageTextures.oak;
      rtsFoliageVariants[spKey] = foliageBaseTints[spKey].map(function (hex) {
        var m = attachFoliageShader(new THREE.MeshStandardMaterial({
          map: tex,
          alphaTest: spKey === 'pine' ? 0.30 : 0.32, alphaToCoverage: true,
          side: THREE.DoubleSide,
          roughness: 0.92,
          metalness: 0.0,
          envMapIntensity: 0.05,
          vertexColors: true,
          color: hex
        }), spKey === 'pine' ? 0.018 : (spKey === 'poplar' ? 0.036 : 0.026));
        disposables.materials.push(m);
        return m;
      });
    });
    // Rückwärtskompatible Referenz
    var rtsFoliageMats = {
      oak: rtsFoliageVariants.oak[0],
      beech: rtsFoliageVariants.beech[0],
      birch: rtsFoliageVariants.birch[0],
      pine: rtsFoliageVariants.pine[0]
    };

    var damagedBarkMat = new THREE.MeshStandardMaterial({ color: 0x3b3228, roughness: 0.97, metalness: 0.0, envMapIntensity: 0.04 });
    var hedgeBankMat = new THREE.MeshStandardMaterial({ color: 0x574c3b, map: pbr.mud.albedo, roughness: 0.97, metalness: 0.0, envMapIntensity: 0.04 });
    var hedgeBushMat = attachFoliageShader(new THREE.MeshStandardMaterial({
      map: foliageTextures.beech,
      alphaTest: 0.36, alphaToCoverage: true,
      side: THREE.DoubleSide,
      roughness: 0.93,
      metalness: 0.0,
      envMapIntensity: 0.04,
      vertexColors: true,
      color: 0xffffff
    }), 0.016);
    var fallenLogMat = new THREE.MeshStandardMaterial({ color: 0x4b3f31, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.04 });
    disposables.materials.push(damagedBarkMat, hedgeBankMat, hedgeBushMat, fallenLogMat);

    // Hilfsfunktion: fügt einen volumetrischen Laub-Cluster (geneigte Radial-Karten + Kuppeldach-Karten) mit sphärischen Normalen & AO hinzu
    function appendVolumetricClump(out, cx, cy, cz, rx, ry, rz, isLow, aoBase) {
      var radialCards = isLow ? 2 : 4;
      var capCards = isLow ? 1 : 2;
      function pushCard(p0, p1, p2, p3) {
        var pts = [p0, p1, p2, p0, p2, p3];
        var uvs = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
        for (var k = 0; k < 6; k++) {
          var p = pts[k];
          var vx = cx + p[0], vy = cy + p[1], vz = cz + p[2];
          out.v.push(vx, vy, vz);
          out.uv.push(uvs[k * 2], uvs[k * 2 + 1]);
          // Sphärische Kronen-Normale für weiche, plastische Schattierung aus jeder Kamerarichtung
          var nx = p[0] / Math.max(0.05, rx) * 0.62;
          var ny = (p[1] / Math.max(0.05, ry)) * 0.58 + 0.52;
          var nz = p[2] / Math.max(0.05, rz) * 0.62;
          var nl = Math.hypot(nx, ny, nz) || 1;
          out.n.push(nx / nl, ny / nl, nz / nl);
          // Vertikales + radiales Kronen-AO (dunkler innen/unten, heller außen/oben)
          var hNorm = Math.max(0, Math.min(1, (p[1] / Math.max(0.05, ry) + 0.7) / 1.55));
          var rNorm = Math.min(1, Math.hypot(p[0] / Math.max(0.05, rx), p[2] / Math.max(0.05, rz)));
          var ao = 0.58 + hNorm * 0.42 + rNorm * 0.14;
          if (ao > 1.10) ao = 1.10;
          out.c.push(ao, ao * 1.01, ao * 0.96);
        }
      }
      // Kleine Aussen-Bueschel: jede Karte traegt einen Blattcluster mit transparentem Rand,
      // damit die Kronensilhouette gelappt und ausgefranst ist statt Kugel oder Platte.
      var shellN = isLow ? 10 : 20;
      for (var sh = 0; sh < shellN; sh++) {
        var sa1 = sh * 2.39996 + cx * 2.3 + cz * 1.7;
        var sy = 0.55 - (sh / Math.max(1, shellN - 1)) * 1.15 + ((sh % 3) - 1) * 0.08;
        var sr = Math.sqrt(Math.max(0.05, 1 - sy * sy * 0.72));
        var dx = Math.cos(sa1) * sr, dz = Math.sin(sa1) * sr, dy = sy;
        var px = cx + dx * rx * 0.62, py = cy + dy * ry * 0.58, pz = cz + dz * rz * 0.62;
        var hw = rx * (0.56 + (sh % 3) * 0.05);
        var hh = ry * (0.46 + (sh % 2) * 0.06);
        // horizontale Achse senkrecht zur Auswaertsrichtung
        var hx = -dz, hz = dx;
        var hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
        // fast waagerecht, leicht nach aussen gekippt, damit die Blattcluster von der Spielkamera als Flaeche lesbar sind
        var vx2 = dx * 0.86, vy2 = 0.42, vz2 = dz * 0.86;
        var pA = [px - hx * hw - vx2 * hh, py - vy2 * hh, pz - hz * hw - vz2 * hh];
        var pB = [px + hx * hw - vx2 * hh, py - vy2 * hh, pz + hz * hw - vz2 * hh];
        var pC = [px + hx * hw + vx2 * hh, py + vy2 * hh, pz + hz * hw + vz2 * hh];
        var pD = [px - hx * hw + vx2 * hh, py + vy2 * hh, pz - hz * hw + vz2 * hh];
        var baseLen = out.v.length;
        pushCard(
          [pA[0]-cx, pA[1]-cy, pA[2]-cz],
          [pB[0]-cx, pB[1]-cy, pB[2]-cz],
          [pC[0]-cx, pC[1]-cy, pC[2]-cz],
          [pD[0]-cx, pD[1]-cy, pD[2]-cz]
        );
        // Normale vom Kronenzentrum nach aussen, leicht nach oben
        var nnx = dx, nny = dy * 0.6 + 0.55, nnz = dz;
        var nnl = Math.hypot(nnx, nny, nnz) || 1;
        for (var q = 0; q < 6; q++) {
          out.n[baseLen + q * 3] = nnx / nnl;
          out.n[baseLen + q * 3 + 1] = nny / nnl;
          out.n[baseLen + q * 3 + 2] = nnz / nnl;
        }
      }
      for (var cp = 0; cp < radialCards; cp++) {
        var ang = (cp / radialCards) * Math.PI + (cx * 3.1 + cz * 2.7);
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var tilt = (cp % 2 === 0 ? 0.34 : -0.34);
        var ox = sa * rx * 0.14 * (cp % 2 === 0 ? 1 : -1);
        var oz = -ca * rz * 0.14 * (cp % 2 === 0 ? 1 : -1);
        pushCard(
          [(ox - ca * rx) * 0.55, -ry * 0.55 * 0.62, (oz - sa * rz) * 0.55],
          [(ox + ca * rx) * 0.55, -ry * 0.55 * 0.62, (oz + sa * rz) * 0.55],
          [(ox + ca * rx * 0.88 + sa * rx * tilt) * 0.55,  ry * 0.78 * 0.62, (oz + sa * rz * 0.88 - ca * rz * tilt) * 0.55],
          [(ox - ca * rx * 0.88 + sa * rx * tilt) * 0.55,  ry * 0.78 * 0.62, (oz - sa * rz * 0.88 - ca * rz * tilt) * 0.55]
        );
      }
      // Geneigte Kuppel-/Dach-Karten verhindern jeden flachen "X-Karten"-Eindruck von oben!
      for (var cc = 0; cc < capCards; cc++) {
        var a2 = (cc / capCards) * Math.PI * 2 + 0.55;
        var c2 = Math.cos(a2), s2 = Math.sin(a2);
        var w = rx * 0.46, d = rz * 0.46;
        var yLow = ry * (0.06 + cc * 0.08);
        var yHi  = ry * (0.52 + cc * 0.09);
        pushCard(
          [-c2 * w - s2 * d * 0.7, yLow, -s2 * w + c2 * d * 0.7],
          [ c2 * w - s2 * d * 0.7, yLow,  s2 * w + c2 * d * 0.7],
          [ c2 * w + s2 * d * 0.7, yHi,   s2 * w - c2 * d * 0.7],
          [-c2 * w + s2 * d * 0.7, yHi,  -s2 * w - c2 * d * 0.7]
        );
      }
    }

    // Blattkarten indiziert (4 statt 6 Vertices je Karte): gleiche Dreiecke, weniger Vertex-Arbeit.
    function finalizeLeafCards(out) {
      var g = finalizeFoliageGeo(out);
      var quads = out.v.length / 12;
      var idx = quads > 16000 ? new Uint32Array(quads * 6) : new Uint16Array(quads * 6);
      for (var q = 0; q < quads; q++) {
        var b = q * 4, o = q * 6;
        idx[o] = b; idx[o + 1] = b + 1; idx[o + 2] = b + 2;
        idx[o + 3] = b; idx[o + 4] = b + 2; idx[o + 5] = b + 3;
      }
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      return g;
    }
    function finalizeFoliageGeo(out) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(out.v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(out.c, 3));
      disposables.geometries.push(g);
      return g;
    }

    function makeMergedCrownGeo(lobes, isLow) {
      var out = { v: [], uv: [], n: [], c: [] };
      for (var i = 0; i < lobes.length; i++) {
        var lb = lobes[i];
        appendVolumetricClump(out, lb[0], lb[1], lb[2], lb[3], lb[4], lb[5], isLow, lb[6] || 0.72);
      }
      return finalizeFoliageGeo(out);
    }

    // Prozedurale Ast-Skelette (Wurzelanlauf + gebogener Hauptstamm + 4-6 Äste / abgebrochene Kriegsstümpfe)
    function appendBranchTube(out, x0, y0, z0, x1, y1, z1, r0, r1, segs) {
      var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      var len = Math.hypot(dx, dy, dz);
      if (len < 1e-4) return;
      var ux = dx / len, uy = dy / len, uz = dz / len;
      var refX = Math.abs(uy) > 0.9 ? 1 : 0, refY = Math.abs(uy) > 0.9 ? 0 : 1, refZ = 0;
      var tx = refY * uz - refZ * uy, ty = refZ * ux - refX * uz, tz = refX * uy - refY * ux;
      var tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      var bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;
      var nSeg = segs || 5;
      for (var s = 0; s < nSeg; s++) {
        var a0 = (s / nSeg) * Math.PI * 2, a1 = ((s + 1) / nSeg) * Math.PI * 2;
        var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var nx0 = tx * c0 + bx * s0, ny0 = ty * c0 + by * s0, nz0 = tz * c0 + bz * s0;
        var nx1 = tx * c1 + bx * s1, ny1 = ty * c1 + by * s1, nz1 = tz * c1 + bz * s1;
        var p00 = [x0 + nx0 * r0, y0 + ny0 * r0, z0 + nz0 * r0];
        var p01 = [x0 + nx1 * r0, y0 + ny1 * r0, z0 + nz1 * r0];
        var p10 = [x1 + nx0 * r1, y1 + ny0 * r1, z1 + nz0 * r1];
        var p11 = [x1 + nx1 * r1, y1 + ny1 * r1, z1 + nz1 * r1];
        out.v.push(
          p00[0], p00[1], p00[2], p01[0], p01[1], p01[2], p11[0], p11[1], p11[2],
          p00[0], p00[1], p00[2], p11[0], p11[1], p11[2], p10[0], p10[1], p10[2]
        );
        out.n.push(
          nx0, ny0, nz0, nx1, ny1, nz1, nx1, ny1, nz1,
          nx0, ny0, nz0, nx1, ny1, nz1, nx0, ny0, nz0
        );
        out.uv.push(s / nSeg, 0, (s + 1) / nSeg, 0, (s + 1) / nSeg, 1, s / nSeg, 0, (s + 1) / nSeg, 1, s / nSeg, 1);
      }
    }

    function makeBranchingTrunkGeo(kind) {
      var out = { v: [], n: [], uv: [] };
      var segs = quality === 'low' ? 4 : 6;
      if (kind === 'broadleaf') {
        // Wurzelanlauf + leicht geschwungener Eichen-/Buchenstamm + 5 Hauptäste + 3 Nebenäste
        appendBranchTube(out, 0, -0.02, 0,  0.008, 0.10, 0.004,  0.070, 0.046, segs);
        appendBranchTube(out, 0.008, 0.10, 0.004,  -0.006, 0.34, 0.010,  0.046, 0.032, segs);
        appendBranchTube(out, -0.006, 0.34, 0.010,  0.004, 0.50, -0.006,  0.032, 0.016, segs);
        var boughs = [
          [-0.004, 0.31, 0.008,  0.22, 0.50,  0.12, 0.022, 0.008],
          [-0.004, 0.33, 0.008, -0.21, 0.52,  0.11, 0.022, 0.008],
          [-0.002, 0.35, 0.006,  0.04, 0.54, -0.22, 0.021, 0.008],
          [ 0.002, 0.40, 0.002, -0.15, 0.62, -0.14, 0.018, 0.007],
          [ 0.002, 0.42, 0.000,  0.16, 0.64, -0.08, 0.017, 0.006]
        ];
        boughs.forEach(function (b) { appendBranchTube(out, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], 4); });
      } else if (kind === 'birch') {
        appendBranchTube(out, 0, -0.02, 0,  0.018, 0.24, 0.008,  0.044, 0.028, segs);
        appendBranchTube(out, 0.018, 0.24, 0.008,  0.030, 0.56, -0.006,  0.028, 0.014, segs);
        appendBranchTube(out, 0.030, 0.56, -0.006,  0.018, 0.78, -0.010,  0.014, 0.006, 4);
        appendBranchTube(out, 0.022, 0.38, 0.002,  0.16, 0.60,  0.09, 0.014, 0.005, 4);
        appendBranchTube(out, 0.025, 0.44, -0.002, -0.14, 0.66,  0.08, 0.013, 0.005, 4);
        appendBranchTube(out, 0.027, 0.50, -0.005,  0.02, 0.72, -0.15, 0.012, 0.004, 4);
      } else if (kind === 'poplar') {
        appendBranchTube(out, 0, -0.02, 0,  0.004, 0.38, 0,  0.048, 0.030, segs);
        appendBranchTube(out, 0.004, 0.38, 0,  0, 0.88, 0,  0.030, 0.010, segs);
        for (var pb = 0; pb < 4; pb++) {
          var pa = pb * 1.57 + 0.4;
          var py0 = 0.24 + pb * 0.14;
          appendBranchTube(out, 0, py0, 0, Math.cos(pa) * 0.11, py0 + 0.24, Math.sin(pa) * 0.11, 0.014, 0.005, 4);
        }
      } else if (kind === 'pine') {
        appendBranchTube(out, 0, -0.02, 0,  0, 0.40, 0,  0.056, 0.034, segs);
        appendBranchTube(out, 0, 0.40, 0,  0, 0.86, 0,  0.034, 0.009, segs);
        for (var pt = 0; pt < 4; pt++) {
          var py = 0.24 + pt * 0.15;
          var pr = 0.22 - pt * 0.04;
          for (var pj = 0; pj < 3; pj++) {
            var pAng = pj * 2.094 + pt * 0.75;
            appendBranchTube(out, 0, py, 0, Math.cos(pAng) * pr, py - 0.02, Math.sin(pAng) * pr, 0.013, 0.004, 4);
          }
        }
      } else if (kind === 'fruit') {
        appendBranchTube(out, 0, -0.02, 0,  0.010, 0.22, 0.005,  0.052, 0.032, segs);
        appendBranchTube(out, 0.010, 0.22, 0.005,  0.16, 0.36,  0.09, 0.020, 0.007, 4);
        appendBranchTube(out, 0.010, 0.22, 0.005, -0.15, 0.37,  0.08, 0.020, 0.007, 4);
        appendBranchTube(out, 0.010, 0.23, 0.005,  0.01, 0.38, -0.16, 0.019, 0.007, 4);
      } else if (kind === 'damaged') {
        // Zerschossener / abgesplitterter Front-Baum mit gezackter Bruchstelle & gebrochenem Ast
        appendBranchTube(out, 0, -0.02, 0,  0.016, 0.18, 0.008,  0.068, 0.044, segs);
        appendBranchTube(out, 0.016, 0.18, 0.008,  0.032, 0.44, -0.014,  0.044, 0.024, segs);
        // Splitter-Zacken oben an der Bruchstelle
        appendBranchTube(out, 0.026, 0.42, -0.010,  0.052, 0.54, -0.026,  0.014, 0.003, 4);
        appendBranchTube(out, 0.034, 0.43, -0.016,  0.012, 0.51,  0.008,  0.011, 0.003, 4);
        // Abgeknickter kahler Seitenast
        appendBranchTube(out, 0.022, 0.31, -0.004,  0.17, 0.38, 0.09,  0.018, 0.008, 4);
        appendBranchTube(out, 0.17, 0.38, 0.09,  0.24, 0.26, 0.15,  0.008, 0.003, 4);
        appendBranchTube(out, 0.020, 0.27, 0.002, -0.14, 0.36, -0.06,  0.015, 0.005, 4);
      } else {
        // Zersplitterter Baumstumpf für Kraterfelder
        appendBranchTube(out, 0, -0.02, 0,  0.006, 0.16, 0.004,  0.066, 0.042, segs);
        appendBranchTube(out, 0.006, 0.15, 0.004,  0.026, 0.23, -0.012,  0.018, 0.004, 4);
        appendBranchTube(out, 0.004, 0.15, 0.006, -0.018, 0.21,  0.014,  0.015, 0.004, 4);
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(out.v, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
      disposables.geometries.push(g);
      return g;
    }

    var isLowVeg = (quality === 'low');
    var trunkGeos = {
      broadleaf: makeBranchingTrunkGeo('broadleaf'),
      birch:     makeBranchingTrunkGeo('birch'),
      poplar:    makeBranchingTrunkGeo('poplar'),
      pine:      makeBranchingTrunkGeo('pine'),
      fruit:     makeBranchingTrunkGeo('fruit'),
      damaged:   makeBranchingTrunkGeo('damaged'),
      stump:     makeBranchingTrunkGeo('stump')
    };


    // Feine prozedurale Baeume: rekursive Verzweigung (Stamm -> Primaer -> Sekundaer -> Zweige) + einzelne Blattkarten an den Zweigen.
    // Deterministisch ueber Seed; Geometrie einmal je Art/Variante erzeugt und danach wiederverwendet (Hero-Meshes + Hintergrund-Instanzen).
    function buildFineTree(kind, seed, lod) {
      var rng = mulberry32(seed >>> 0);
      var bark = { v: [], n: [], uv: [] };
      var leaf = { v: [], uv: [], n: [], c: [] };
      var sides = lod === 0 ? 3 : (lod === 1 ? 4 : 5);
      var leafScale = lod === 0 ? 1.7 : (lod === 1 ? 1.3 : 1.0);
      var leafKeep = lod === 0 ? 0.34 : (lod === 1 ? 0.62 : 1.0);
      var pine = kind === 'pine';
      var shrub = kind === 'shrub';
      var birch = kind === 'birch';
      var poplar = kind === 'poplar';
      var leafLen = (pine ? 0.056 : (birch ? 0.040 : (poplar ? 0.040 : (kind === 'beech' ? 0.040 : (kind === 'shrub' ? 0.034 : 0.042))))) * leafScale;
      var leafWid = leafLen * (pine ? 0.62 : 0.78);

      function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
      function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
      function rotAxis(v, ax, ang) {
        var c = Math.cos(ang), s = Math.sin(ang);
        var d = v[0] * ax[0] + v[1] * ax[1] + v[2] * ax[2];
        var cr = cross(ax, v);
        return [v[0] * c + cr[0] * s + ax[0] * d * (1 - c), v[1] * c + cr[1] * s + ax[1] * d * (1 - c), v[2] * c + cr[2] * s + ax[2] * d * (1 - c)];
      }
      function basis(dir) {
        var ref = Math.abs(dir[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
        var t = norm(cross(dir, ref));
        var b = norm(cross(dir, t));
        return [t, b];
      }
      function addLeaf(px, py, pz, dir, outDir) {
        if (rng() > leafKeep) return;
        var bb = basis(dir);
        var roll = rng() * Math.PI * 2;
        var side = norm([
          bb[0][0] * Math.cos(roll) + bb[1][0] * Math.sin(roll),
          bb[0][1] * Math.cos(roll) + bb[1][1] * Math.sin(roll),
          bb[0][2] * Math.cos(roll) + bb[1][2] * Math.sin(roll)
        ]);
        var L = leafLen * (0.78 + rng() * 0.44);
        var W = leafWid * (0.80 + rng() * 0.40);
        // Blatt zeigt vom Zweig weg, leicht nach unten haengend
        var fwd = norm([dir[0] * 0.55 + outDir[0] * 0.6, dir[1] * 0.55 + outDir[1] * 0.6 - 0.25, dir[2] * 0.55 + outDir[2] * 0.6]);
        var nrm = norm(cross(side, fwd));
        // Normale nach aussen/oben biegen (weiche Kronenbeleuchtung)
        var bend = norm([nrm[0] * 0.45 + outDir[0] * 0.55, nrm[1] * 0.45 + outDir[1] * 0.55 + 0.45, nrm[2] * 0.45 + outDir[2] * 0.55]);
        var p0 = [px - side[0] * W * 0.5, py - side[1] * W * 0.5, pz - side[2] * W * 0.5];
        var p1 = [px + side[0] * W * 0.5, py + side[1] * W * 0.5, pz + side[2] * W * 0.5];
        var p2 = [p1[0] + fwd[0] * L, p1[1] + fwd[1] * L, p1[2] + fwd[2] * L];
        var p3 = [p0[0] + fwd[0] * L, p0[1] + fwd[1] * L, p0[2] + fwd[2] * L];
        var pts = [p0, p1, p2, p0, p2, p3];
        var uvs = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
        var hue = 0.78 + rng() * 0.40;
        var warm = rng() * 0.10;
        var hgt = Math.max(0, Math.min(1, py / 0.95));
        var radN = Math.min(1, Math.hypot(px, pz) / 0.42);
        var ao = (0.46 + hgt * 0.34 + radN * 0.28) * hue;
        for (var k = 0; k < 6; k++) {
          leaf.v.push(pts[k][0], pts[k][1], pts[k][2]);
          leaf.uv.push(uvs[k * 2], uvs[k * 2 + 1]);
          leaf.n.push(bend[0], bend[1], bend[2]);
          leaf.c.push(ao * (1 + warm), ao, ao * (0.92 - warm * 0.5));
        }
      }

      var tips = [];
      var segsAll = [];
      function grow(p, dir, len, r0, level, maxLevel) {
        var segs = level === 0 ? 6 : (level === 1 ? 4 : 3);
        var cur = p.slice();
        var d = dir.slice();
        var pts = [cur.slice()];
        for (var s = 0; s < segs; s++) {
          var bendAmt = level === 0 ? 0.04 : (level === 1 ? 0.10 : 0.16);
          var grav = 0;
          if (!pine && level >= 2) grav = birch ? -0.16 : (shrub ? -0.02 : 0.02);
          if (kind === 'oak' && level === 1) grav = -0.02;
          if (pine && level >= 1) grav = -0.02;
          d = norm([d[0] + (rng() - 0.5) * bendAmt, d[1] + (rng() - 0.5) * bendAmt * 0.5 + grav, d[2] + (rng() - 0.5) * bendAmt]);
          var sl = len / segs;
          var nxt = [cur[0] + d[0] * sl, cur[1] + d[1] * sl, cur[2] + d[2] * sl];
          var ra = r0 * (1 - (s / segs) * 0.30);
          var rb = r0 * (1 - ((s + 1) / segs) * 0.30);
          if (level >= maxLevel) rb = Math.max(0.0009, rb * 0.6);
          appendBranchTube(bark, cur[0], cur[1], cur[2], nxt[0], nxt[1], nxt[2], Math.max(0.0011, ra), Math.max(0.0008, rb), level >= 2 ? 3 : sides);
          segsAll.push({ a: cur.slice(), b: nxt.slice(), d: d.slice(), level: level, t: (s + 0.5) / segs });
          cur = nxt;
          pts.push(cur.slice());
        }
        if (level >= maxLevel) {
          tips.push({ p: cur.slice(), d: d.slice(), pts: pts, level: level });
          return;
        }
        var childN;
        if (pine) childN = level === 0 ? 0 : 3;
        else if (level === 0) childN = poplar ? 8 : (birch ? 6 : 7);
        else if (level === 1) childN = lod === 0 ? 3 : 4;
        else if (level === 2) childN = lod === 0 ? 2 : 3;
        else childN = 2;
        if (pine && level === 0) {
          var whorls = lod === 0 ? 7 : 9;
          for (var w = 0; w < whorls; w++) {
            var t = 0.22 + (w / (whorls - 1)) * 0.74;
            var idx = Math.min(pts.length - 1, Math.round(t * (pts.length - 1)));
            var base = pts[idx];
            var arms = lod === 0 ? 5 : 6;
            var reach = 0.34 * (1 - (w / (whorls - 1)) * 0.84) + 0.035;
            for (var a = 0; a < arms; a++) {
              var ang = (a / arms) * Math.PI * 2 + w * 0.7 + rng() * 0.3;
              var cd = norm([Math.cos(ang), -0.22 + rng() * 0.10, Math.sin(ang)]);
              grow(base.slice(), cd, reach * (0.85 + rng() * 0.3), r0 * 0.20 * (1 - t * 0.5) + 0.0025, 1, lod === 0 ? 2 : 3);
            }
          }
          tips.push({ p: cur.slice(), d: [0, 1, 0], pts: [cur.slice(), [cur[0], cur[1] + 0.05, cur[2]]], level: 2 });
          return;
        }
        for (var c = 0; c < childN; c++) {
          var along = level === 0 ? (0.48 + (c / Math.max(1, childN - 1)) * 0.52) : (0.25 + rng() * 0.75);
          var pi = Math.min(pts.length - 1, Math.round(along * (pts.length - 1)));
          var bp = pts[pi];
          var bb2 = basis(d);
          var az = (c / childN) * Math.PI * 2 + rng() * 0.9 + level * 1.3;
          var spread = level === 0 ? (poplar ? 0.40 : (birch ? 0.62 : (kind === 'oak' || shrub ? 0.98 : 0.74))) : (poplar ? 0.42 : (kind === 'oak' ? 0.82 : 0.66));
          spread += (rng() - 0.5) * 0.22;
          var axis = norm([bb2[0][0] * Math.cos(az) + bb2[1][0] * Math.sin(az), bb2[0][1] * Math.cos(az) + bb2[1][1] * Math.sin(az), bb2[0][2] * Math.cos(az) + bb2[1][2] * Math.sin(az)]);
          var cd2 = norm(rotAxis(d, axis, spread));
          if (poplar) cd2 = norm([cd2[0], Math.abs(cd2[1]) + 0.7, cd2[2]]);
          var cl = len * (level === 0 ? (poplar ? 0.40 : 0.58) : (level === 1 ? 0.55 : 0.48)) * (0.8 + rng() * 0.4);
          if (level === 0) cl *= 0.78 + (1 - along) * 0.45;
          grow(bp.slice(), cd2, cl, r0 * (level === 0 ? 0.40 : 0.46), level + 1, maxLevel);
        }
        if (level >= 1) tips.push({ p: cur.slice(), d: d.slice(), pts: pts, level: level });
      }

      var trunkR = shrub ? 0.012 : (pine ? 0.024 : (birch ? 0.018 : (poplar ? 0.020 : (kind === 'oak' ? 0.034 : 0.028))));
      var trunkH = shrub ? 0.16 : (pine ? 0.98 : (birch ? 0.92 : (poplar ? 1.05 : (kind === 'oak' ? 0.40 : 0.50))));
      var maxLevel = lod === 0 ? 3 : 4;
      if (pine) maxLevel = lod === 0 ? 2 : 3;
      if (shrub) maxLevel = lod === 0 ? 2 : 3;
      grow([0, -0.02, 0], norm([(rng() - 0.5) * 0.06, 1, (rng() - 0.5) * 0.06]), trunkH, trunkR, 0, maxLevel);

      function placeOn(sg, count, spreadR) {
        var ax = sg.a, bx = sg.b;
        var bb3 = basis(sg.d);
        for (var li = 0; li < count; li++) {
          var f = rng();
          var px = ax[0] + (bx[0] - ax[0]) * f, py = ax[1] + (bx[1] - ax[1]) * f, pz = ax[2] + (bx[2] - ax[2]) * f;
          var roll = rng() * Math.PI * 2;
          var off = spreadR * (0.25 + rng() * 0.75);
          var ox = bb3[0][0] * Math.cos(roll) + bb3[1][0] * Math.sin(roll);
          var oy = bb3[0][1] * Math.cos(roll) + bb3[1][1] * Math.sin(roll);
          var oz = bb3[0][2] * Math.cos(roll) + bb3[1][2] * Math.sin(roll);
          var qx = px + ox * off, qy = py + oy * off - off * 0.25, qz = pz + oz * off;
          var out = norm([qx + ox * 0.4, (qy - 0.40) * 0.7 + 0.25, qz + oz * 0.4]);
          var ld = norm([sg.d[0] * 0.6 + ox * 0.8, sg.d[1] * 0.6 + oy * 0.8 - 0.2, sg.d[2] * 0.6 + oz * 0.8]);
          addLeaf(qx, qy, qz, ld, out);
        }
      }
      var dens = pine ? (lod === 0 ? 2 : (lod === 1 ? 3 : 4)) : (lod === 0 ? 2 : (lod === 1 ? 3 : 4));
      if (shrub) dens = Math.max(2, Math.round(dens * 0.7));
      if (birch) dens = Math.round(dens * 2.1);
      for (var si = 0; si < segsAll.length; si++) {
        var sg = segsAll[si];
        if (sg.level === 0) continue;
        var outer = sg.level >= maxLevel ? 1.0 : (sg.level === maxLevel - 1 ? 0.8 : (sg.t > 0.45 ? 0.45 : 0.0));
        if (pine && sg.level === 1) outer = Math.max(outer, 0.7);
        if (outer <= 0) continue;
        var n = Math.round(dens * outer * (pine ? 1.3 : 1.0));
        placeOn(sg, n, pine ? 0.016 : (0.016 + sg.level * 0.006));
      }
      var tipN = pine ? 3 : (lod === 0 ? 2 : (lod === 1 ? 3 : 4));
      if (birch) tipN = Math.round(tipN * 2.1);
      for (var ti = 0; ti < tips.length; ti++) {
        var tp = tips[ti];
        var bb4 = basis(tp.d);
        for (var k2 = 0; k2 < tipN; k2++) {
          var roll2 = rng() * Math.PI * 2;
          var off2 = (pine ? 0.014 : 0.022) * rng();
          var ox2 = bb4[0][0] * Math.cos(roll2) + bb4[1][0] * Math.sin(roll2);
          var oy2 = bb4[0][1] * Math.cos(roll2) + bb4[1][1] * Math.sin(roll2);
          var oz2 = bb4[0][2] * Math.cos(roll2) + bb4[1][2] * Math.sin(roll2);
          var fwd2 = rng() * 0.03;
          var qx2 = tp.p[0] + ox2 * off2 + tp.d[0] * fwd2, qy2 = tp.p[1] + oy2 * off2 + tp.d[1] * fwd2, qz2 = tp.p[2] + oz2 * off2 + tp.d[2] * fwd2;
          var out2 = norm([qx2, (qy2 - 0.40) * 0.7 + 0.3, qz2]);
          var ld2 = norm([tp.d[0] * 0.5 + ox2, tp.d[1] * 0.5 + oy2 - 0.25, tp.d[2] * 0.5 + oz2]);
          addLeaf(qx2, qy2, qz2, ld2, out2);
        }
      }

      function finishBark(o) {
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(o.v, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
        disposables.geometries.push(g);
        return g;
      }
      return { bark: finishBark(bark), leaves: finalizeFoliageGeo(leaf), leafCount: leaf.v.length / 18 };
    }
    // Detailstufen einmal je LOD erzeugen (deterministisch). Auswahl zur Platzierungszeit,
    // damit ein spaeterer Qualitaetswechsel (buildWorld) die passende Stufe nutzt.
    var fineCache = {};
    function lodForQuality() { return quality === 'low' ? 0 : (quality === 'medium' ? 1 : 2); }
    function fineSetFor(lod) {
      if (fineCache[lod]) return fineCache[lod];
      var set = {};
      ['oak', 'beech', 'birch', 'poplar', 'pine', 'fruit'].forEach(function (k, ki) {
        set[k] = [0, 1].map(function (v) { return buildFineTree(k === 'fruit' ? 'beech' : k, 1944 + ki * 131 + v * 17, lod); });
      });
      fineCache[lod] = set;
      return set;
    }
    var shrubCache = {};
    function shrubsFor(lod) {
      var l = Math.max(1, lod);
      if (!shrubCache[l]) shrubCache[l] = [0, 1, 2].map(function (v) { return buildFineTree('shrub', 771 + v * 29, l); });
      return shrubCache[l];
    }
    var fineLeafTex = {
      oak: loadTex('textures/foliage/leaf_oak.webp', true, 1, 1),
      beech: loadTex('textures/foliage/leaf_beech.webp', true, 1, 1),
      birch: loadTex('textures/foliage/leaf_birch.webp', true, 1, 1),
      pine: loadTex('textures/foliage/leaf_pine.webp', true, 1, 1)
    };
    function fineLeafMat(texKey, tint, sway) {
      var m = attachFoliageShader(new THREE.MeshStandardMaterial({
        map: fineLeafTex[texKey], alphaTest: 0.40, alphaToCoverage: true, side: THREE.DoubleSide,
        roughness: 0.88, metalness: 0.0, envMapIntensity: 0.05, vertexColors: true, color: tint
      }), sway);
      disposables.materials.push(m);
      return m;
    }
    var fineLeafMats = {
      oak: fineLeafMat('oak', 0xf2f4cc, 0.020),
      beech: fineLeafMat('beech', 0xeef2c8, 0.020),
      birch: fineLeafMat('birch', 0xe6eab8, 0.026),
      poplar: fineLeafMat('birch', 0xd6deb0, 0.028),
      pine: fineLeafMat('pine', 0xb6c29c, 0.012),
      fruit: fineLeafMat('beech', 0xdce0b4, 0.020)
    };
    function attachLeafDepth(mat) {
      var d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: Math.max(0.3, mat.alphaTest || 0.4) });
      d.side = THREE.DoubleSide;
      mat.customDepthMaterial = d;
      disposables.materials.push(d);
    }
    Object.keys(fineLeafMats).forEach(function (k) { attachLeafDepth(fineLeafMats[k]); });
    attachLeafDepth(hedgeBushMat);

    // Pro-Art vorgemergte, volumetrische Kronen (1 Draw-Call pro Baum!)
    var crownGeos = {
      oak: makeMergedCrownGeo([
        [ 0.00, 0.64,  0.00, 0.27, 0.23, 0.27, 0.78],
        [ 0.25, 0.49,  0.09, 0.19, 0.16, 0.19, 0.72],
        [-0.23, 0.52,  0.12, 0.19, 0.16, 0.19, 0.72],
        [ 0.06, 0.51, -0.24, 0.19, 0.16, 0.19, 0.70],
        [-0.16, 0.64, -0.16, 0.17, 0.15, 0.17, 0.75],
        [ 0.18, 0.66, -0.10, 0.17, 0.15, 0.17, 0.76],
        [-0.05, 0.79,  0.05, 0.18, 0.14, 0.18, 0.82]
      ], isLowVeg),
      oakB: makeMergedCrownGeo([
        [-0.03, 0.63,  0.02, 0.26, 0.22, 0.26, 0.78],
        [ 0.23, 0.55, -0.11, 0.19, 0.16, 0.19, 0.72],
        [-0.25, 0.47, -0.06, 0.18, 0.15, 0.18, 0.70],
        [ 0.11, 0.49,  0.23, 0.19, 0.16, 0.19, 0.72],
        [-0.13, 0.61,  0.19, 0.17, 0.15, 0.17, 0.75],
        [ 0.04, 0.78, -0.04, 0.18, 0.15, 0.18, 0.82]
      ], isLowVeg),
      beech: makeMergedCrownGeo([
        [ 0.00, 0.64,  0.00, 0.25, 0.26, 0.25, 0.76],
        [ 0.17, 0.50,  0.09, 0.19, 0.19, 0.19, 0.72],
        [-0.17, 0.52,  0.08, 0.19, 0.19, 0.19, 0.72],
        [ 0.02, 0.52, -0.18, 0.19, 0.19, 0.19, 0.70],
        [ 0.00, 0.82,  0.01, 0.18, 0.19, 0.18, 0.82],
        [ 0.01, 0.97,  0.00, 0.11, 0.12, 0.11, 0.86]
      ], isLowVeg),
      beechB: makeMergedCrownGeo([
        [ 0.02, 0.62, -0.02, 0.24, 0.25, 0.24, 0.76],
        [ 0.18, 0.55, -0.07, 0.18, 0.19, 0.18, 0.72],
        [-0.16, 0.48,  0.11, 0.18, 0.18, 0.18, 0.70],
        [-0.04, 0.54, -0.18, 0.18, 0.18, 0.18, 0.70],
        [ 0.03, 0.80,  0.03, 0.18, 0.20, 0.18, 0.82],
        [-0.02, 0.96,  0.02, 0.10, 0.12, 0.10, 0.86]
      ], isLowVeg),
      birch: makeMergedCrownGeo([
        [ 0.02, 0.76, -0.01, 0.18, 0.23, 0.18, 0.80],
        [ 0.14, 0.59,  0.07, 0.15, 0.18, 0.15, 0.74],
        [-0.12, 0.63,  0.07, 0.15, 0.18, 0.15, 0.74],
        [ 0.02, 0.66, -0.13, 0.14, 0.17, 0.14, 0.72],
        [ 0.01, 0.90, -0.01, 0.12, 0.15, 0.12, 0.84]
      ], isLowVeg),
      poplar: makeMergedCrownGeo([
        [ 0.00, 0.34,  0.00, 0.16, 0.20, 0.16, 0.70],
        [ 0.02, 0.54, -0.01, 0.17, 0.22, 0.17, 0.74],
        [-0.02, 0.74,  0.01, 0.15, 0.22, 0.15, 0.78],
        [ 0.00, 0.94,  0.00, 0.12, 0.20, 0.12, 0.82],
        [ 0.00, 1.09,  0.00, 0.08, 0.14, 0.08, 0.86]
      ], isLowVeg),
      pine: makeMergedCrownGeo([
        [ 0.00, 0.28,  0.00, 0.30, 0.16, 0.30, 0.66],
        [ 0.00, 0.44,  0.00, 0.26, 0.16, 0.26, 0.70],
        [ 0.00, 0.60,  0.00, 0.21, 0.16, 0.21, 0.74],
        [ 0.00, 0.75,  0.00, 0.16, 0.15, 0.16, 0.78],
        [ 0.00, 0.89,  0.00, 0.10, 0.14, 0.10, 0.82]
      ], isLowVeg),
      fruit: makeMergedCrownGeo([
        [ 0.00, 0.42,  0.00, 0.22, 0.17, 0.22, 0.78],
        [ 0.14, 0.35,  0.08, 0.17, 0.14, 0.17, 0.72],
        [-0.13, 0.36,  0.07, 0.17, 0.14, 0.17, 0.72],
        [ 0.01, 0.37, -0.14, 0.16, 0.14, 0.16, 0.70]
      ], isLowVeg)
    };


    // Geschlossene Kronenkerne: gefuellte, gelappte Volumina unter den Blattkarten, damit jede Krone als eigene Masse lesbar ist
    function makeCrownCoreGeo(lobes, shrink) {
      var src = new THREE.IcosahedronGeometry(1, 2);
      var pos = src.getAttribute('position');
      var idx = src.getIndex();
      var out = { v: [], n: [], c: [], uv: [] };
      var uvAttr = src.getAttribute('uv');
      var triCount = idx ? idx.count : pos.count;
      for (var li = 0; li < lobes.length; li++) {
        var lb = lobes[li];
        var rx = lb[3] * shrink, ry = lb[4] * shrink, rz = lb[5] * shrink;
        for (var t = 0; t < triCount; t++) {
          var vi = idx ? idx.getX(t) : t;
          var px = pos.getX(vi), py = pos.getY(vi), pz = pos.getZ(vi);
          // leichte Unregelmaessigkeit, damit der Kern nicht als glatte Kugel wirkt
          var wob = 1 + 0.16 * Math.sin(px * 4.4 + li * 1.9) * Math.cos(pz * 3.7 - li * 0.7) + 0.11 * Math.sin(py * 5.3 + px * 2.2 + li);
          var vx = lb[0] + px * rx * wob;
          var vy = lb[1] + py * ry * wob;
          var vz = lb[2] + pz * rz * wob;
          out.v.push(vx, vy, vz);
          var nx = px / rx, ny = py / ry, nz = pz / rz;
          var nl = Math.hypot(nx, ny, nz) || 1;
          out.n.push(nx / nl, ny / nl, nz / nl);
          if (uvAttr) out.uv.push(uvAttr.getX(vi) * 1.7 + li * 0.19, uvAttr.getY(vi) * 1.7 + li * 0.13);
          var hN = Math.max(0, Math.min(1, py * 0.5 + 0.5));
          var ao = 0.52 + hN * 0.46;
          if (li > 0 && hN < 0.45) ao *= 0.92;
          out.c.push(ao, ao * 1.02, ao * 0.94);
        }
      }
      src.dispose();
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(out.v, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(out.c, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
      g.scale(0.62, 0.60, 0.62);
      disposables.geometries.push(g);
      return g;
    }
    var crownCoreGeos = {
      oak: makeCrownCoreGeo([
        [ 0.00, 0.64,  0.00, 0.27, 0.23, 0.27, 0.78],
        [ 0.25, 0.49,  0.09, 0.19, 0.16, 0.19, 0.72],
        [-0.23, 0.52,  0.12, 0.19, 0.16, 0.19, 0.72],
        [ 0.06, 0.51, -0.24, 0.19, 0.16, 0.19, 0.70],
        [-0.16, 0.64, -0.16, 0.17, 0.15, 0.17, 0.75],
        [ 0.18, 0.66, -0.10, 0.17, 0.15, 0.17, 0.76],
        [-0.05, 0.79,  0.05, 0.18, 0.14, 0.18, 0.82]
      ], 0.70),
      oakB: makeCrownCoreGeo([
        [-0.03, 0.63,  0.02, 0.26, 0.22, 0.26, 0.78],
        [ 0.23, 0.55, -0.11, 0.19, 0.16, 0.19, 0.72],
        [-0.25, 0.47, -0.06, 0.18, 0.15, 0.18, 0.70],
        [ 0.11, 0.49,  0.23, 0.19, 0.16, 0.19, 0.72],
        [-0.13, 0.61,  0.19, 0.17, 0.15, 0.17, 0.75],
        [ 0.04, 0.78, -0.04, 0.18, 0.15, 0.18, 0.82]
      ], 0.70),
      beech: makeCrownCoreGeo([
        [ 0.00, 0.64,  0.00, 0.25, 0.26, 0.25, 0.76],
        [ 0.17, 0.50,  0.09, 0.19, 0.19, 0.19, 0.72],
        [-0.17, 0.52,  0.08, 0.19, 0.19, 0.19, 0.72],
        [ 0.02, 0.52, -0.18, 0.19, 0.19, 0.19, 0.70],
        [ 0.00, 0.82,  0.01, 0.18, 0.19, 0.18, 0.82],
        [ 0.01, 0.97,  0.00, 0.11, 0.12, 0.11, 0.86]
      ], 0.68),
      beechB: makeCrownCoreGeo([
        [ 0.02, 0.62, -0.02, 0.24, 0.25, 0.24, 0.76],
        [ 0.18, 0.55, -0.07, 0.18, 0.19, 0.18, 0.72],
        [-0.16, 0.48,  0.11, 0.18, 0.18, 0.18, 0.70],
        [-0.04, 0.54, -0.18, 0.18, 0.18, 0.18, 0.70],
        [ 0.03, 0.80,  0.03, 0.18, 0.20, 0.18, 0.82],
        [-0.02, 0.96,  0.02, 0.10, 0.12, 0.10, 0.86]
      ], 0.68),
      birch: makeCrownCoreGeo([
        [ 0.02, 0.76, -0.01, 0.18, 0.23, 0.18, 0.80],
        [ 0.14, 0.59,  0.07, 0.15, 0.18, 0.15, 0.74],
        [-0.12, 0.63,  0.07, 0.15, 0.18, 0.15, 0.74],
        [ 0.02, 0.66, -0.13, 0.14, 0.17, 0.14, 0.72],
        [ 0.01, 0.90, -0.01, 0.12, 0.15, 0.12, 0.84]
      ], 0.66),
      poplar: makeCrownCoreGeo([
        [ 0.00, 0.34,  0.00, 0.16, 0.20, 0.16, 0.70],
        [ 0.02, 0.54, -0.01, 0.17, 0.22, 0.17, 0.74],
        [-0.02, 0.74,  0.01, 0.15, 0.22, 0.15, 0.78],
        [ 0.00, 0.94,  0.00, 0.12, 0.20, 0.12, 0.82],
        [ 0.00, 1.09,  0.00, 0.08, 0.14, 0.08, 0.86]
      ], 0.64),
      pine: makeCrownCoreGeo([
        [ 0.00, 0.28,  0.00, 0.30, 0.16, 0.30, 0.66],
        [ 0.00, 0.44,  0.00, 0.26, 0.16, 0.26, 0.70],
        [ 0.00, 0.60,  0.00, 0.21, 0.16, 0.21, 0.74],
        [ 0.00, 0.75,  0.00, 0.16, 0.15, 0.16, 0.78],
        [ 0.00, 0.89,  0.00, 0.10, 0.14, 0.10, 0.82]
      ], 0.62),
      fruit: makeCrownCoreGeo([
        [ 0.00, 0.42,  0.00, 0.22, 0.17, 0.22, 0.78],
        [ 0.14, 0.35,  0.08, 0.17, 0.14, 0.17, 0.72],
        [-0.13, 0.36,  0.07, 0.17, 0.14, 0.17, 0.72],
        [ 0.01, 0.37, -0.14, 0.16, 0.14, 0.16, 0.70]
      ], 0.68)
    };
    var crownCoreTex = {
      oak: loadTex('textures/foliage/core_oak.webp', true, 1, 1),
      beech: loadTex('textures/foliage/core_beech.webp', true, 1, 1),
      birch: loadTex('textures/foliage/core_birch.webp', true, 1, 1),
      pine: loadTex('textures/foliage/core_pine.webp', true, 1, 1)
    };
    var crownCoreMats = {
      oak:   new THREE.MeshStandardMaterial({ color: 0x4e5c3a, map: crownCoreTex.oak, roughness: 0.96, metalness: 0.0, vertexColors: true }),
      beech: new THREE.MeshStandardMaterial({ color: 0x4a5838, map: crownCoreTex.beech, roughness: 0.96, metalness: 0.0, vertexColors: true }),
      birch: new THREE.MeshStandardMaterial({ color: 0x5c6840, map: crownCoreTex.birch, roughness: 0.96, metalness: 0.0, vertexColors: true }),
      poplar:new THREE.MeshStandardMaterial({ color: 0x52603a, map: crownCoreTex.birch, roughness: 0.96, metalness: 0.0, vertexColors: true }),
      pine:  new THREE.MeshStandardMaterial({ color: 0x3a4830, map: crownCoreTex.pine, roughness: 0.96, metalness: 0.0, vertexColors: true }),
      fruit: new THREE.MeshStandardMaterial({ color: 0x4c5a38, map: crownCoreTex.beech, roughness: 0.96, metalness: 0.0, vertexColors: true })
    };
    Object.keys(crownCoreMats).forEach(function (k) { disposables.materials.push(crownCoreMats[k]); });

    var rtsHedgeGeo = makeMergedCrownGeo([[0, 0.05, 0, 0.13, 0.10, 0.13, 0.70]], isLowVeg);
    var hedgeBankGeo = new THREE.CylinderGeometry(0.055, 0.082, 0.042, 6);
    hedgeBankGeo.translate(0, 0.016, 0);
    var fallenLogGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.28, 5);
    fallenLogGeo.rotateZ(Math.PI * 0.5);
    fallenLogGeo.translate(0, 0.016, 0);
    disposables.geometries.push(hedgeBankGeo, fallenLogGeo);

    function attachTreeCrown(treeEntry) {
      if (treeEntry) treeEntry.crowned = true;
    }

    function placeHeroTree(x, z, species, scale, seed, treeOpts) {
      var rng = mulberry32((seed || 1944) ^ 0x4a7b11);
      var sc = (scale || 0.72);
      var sp = species || 'oak';
      if (sp === 'dead') sp = 'damaged';
      var g = new THREE.Group();

      var trunkKey = (sp === 'oak' || sp === 'beech') ? 'broadleaf' : (trunkGeos[sp] ? sp : 'broadleaf');
      var trunkMat = (sp === 'damaged' || sp === 'stump')
        ? damagedBarkMat
        : ((barkMats && sp === 'birch' && barkMats.birch) ? barkMats.birch : (barkMats && barkMats.dark ? barkMats.dark : damagedBarkMat));

      var trunk = new THREE.Mesh(trunkGeos[trunkKey], trunkMat);
      var wVar = 0.90 + rng() * 0.22;
      var hVar = 0.92 + rng() * 0.18;
      trunk.scale.set(sc * wVar, sc * hVar, sc * wVar);
      trunk.rotation.z = (rng() - 0.5) * 0.07;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      var fineTrees = fineSetFor(lodForQuality());
      var fineKey = fineTrees[sp] ? sp : ((sp === 'damaged' || sp === 'stump') ? null : 'oak');
      var fineVar = Math.floor(rng() * 2);
      var fine = fineKey ? fineTrees[fineKey][fineVar] : null;
      if (fine) trunk.geometry = fine.bark;
      g.add(trunk);

      if (sp !== 'damaged' && sp !== 'stump') {
        var cGeo = crownGeos[sp] || crownGeos.oak;
        if ((sp === 'oak' || sp === 'beech') && rng() < 0.5 && crownGeos[sp + 'B']) cGeo = crownGeos[sp + 'B'];
        var variants = rtsFoliageVariants[sp] || rtsFoliageVariants.oak;
        var cMat = variants[Math.floor(rng() * variants.length)];
        var crown = new THREE.Mesh(cGeo, cMat);
        var cw = (treeOpts && treeOpts.crownW) || 1.0;
        var lobX = 0.86 + rng() * 0.28, lobZ = 0.86 + rng() * 0.28;
        var lobY = 0.90 + rng() * 0.22;
        crown.scale.set(sc * wVar * (0.94 + rng() * 0.14) * cw * lobX, sc * hVar * lobY, sc * wVar * (0.94 + rng() * 0.14) * cw * lobZ);
        crown.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
        crown.castShadow = true;
        crown.receiveShadow = false;
        if (fine) {
          crown.geometry = fine.leaves;
          crown.material = fineLeafMats[fineKey] || fineLeafMats.oak;
          crown.scale.copy(trunk.scale);
          crown.rotation.set(0, 0, trunk.rotation.z);
        }
        g.add(crown);
        var coreKey = cGeo === crownGeos.oakB ? 'oakB' : (cGeo === crownGeos.beechB ? 'beechB' : sp);
        var coreGeo = crownCoreGeos[coreKey] || crownCoreGeos[sp] || crownCoreGeos.oak;
        var coreMatKey = (sp === 'oak' || sp === 'beech' || sp === 'birch' || sp === 'poplar' || sp === 'pine' || sp === 'fruit') ? sp : 'oak';
        var core = new THREE.Mesh(coreGeo, crownCoreMats[coreMatKey]);
        core.scale.copy(crown.scale);
        core.rotation.copy(crown.rotation);
        core.castShadow = true;
        core.receiveShadow = true;
        core.name = 'tree';
        core.visible = false;
        g.add(core);
      }

      g.name = 'tree'; g.traverse(function (n) { if (n.isMesh) n.name = 'tree'; });
      g.position.set(x, getHeightAt(x, z) - 0.018, z);
      g.rotation.y = rng() * Math.PI * 2;
      worldGroup.add(g);
      spawnedTrees.push({ group: g, species: sp, scale: sc, rngSeed: seed || 1944, crowned: true });

      vegStats.heroTrees++;
      vegStats.heroBySpecies[sp] = (vegStats.heroBySpecies[sp] || 0) + 1;
      var estH = (sp === 'poplar' ? 1.15 : (sp === 'pine' ? 1.00 : (sp === 'fruit' ? 0.56 : (sp === 'damaged' ? 0.54 : (sp === 'stump' ? 0.24 : 0.90))))) * sc * hVar;
      if (sp !== 'stump' && sp !== 'damaged') {
        if (estH < vegStats.minTreeH) vegStats.minTreeH = estH;
        if (estH > vegStats.maxTreeH) vegStats.maxTreeH = estH;
      }
    }

    // Bocage-Hecken (Normandie/Europa): Erdwall + dichte oliv-dunkle Strauchreihe (~1.8–2.4 m = 0.10–0.13 u), komplett instanziert!
    function buildBocageHedge(x0, z0, x1, z1, rng) {
      var len = Math.hypot(x1 - x0, z1 - z0);
      var bankSteps = Math.max(3, Math.round(len / 0.16));
      var bushSteps = Math.max(4, Math.round(len / (quality === 'low' ? 0.22 : 0.14)));
      var ang = Math.atan2(z1 - z0, x1 - x0);
      for (var bi = 0; bi <= bankSteps; bi++) {
        var tb = bi / bankSteps;
        var bx = x0 + (x1 - x0) * tb + (rng() - 0.5) * 0.02;
        var bz = z0 + (z1 - z0) * tb + (rng() - 0.5) * 0.02;
        if (!isNonNmlPadClear(bx, bz, 0.06)) continue;
        vegCollectors.hedgeBanks.push({
          x: bx, y: getHeightAt(bx, bz) - 0.008, z: bz,
          ry: -ang + (rng() - 0.5) * 0.3,
          sx: 1.25 + rng() * 0.35, sy: 0.85 + rng() * 0.30, sz: 0.85 + rng() * 0.25
        });
      }
      var hedgePalette = [0x9ea87c, 0xa8b284, 0x929d72, 0xb0b88c, 0x98a277];
      for (var i = 0; i <= bushSteps; i++) {
        var t = i / bushSteps;
        var hx = x0 + (x1 - x0) * t + (rng() - 0.5) * 0.04;
        var hz = z0 + (z1 - z0) * t + (rng() - 0.5) * 0.04;
        if (!isNonNmlPadClear(hx, hz, 0.06)) continue;
        var hs = 0.72 + rng() * 0.34;
        vegCollectors.hedgeBushes.push({
          x: hx, y: getHeightAt(hx, hz) + 0.018, z: hz,
          rx: (rng() - 0.5) * 0.18, ry: rng() * Math.PI * 2, rz: (rng() - 0.5) * 0.18,
          sx: hs * 1.05, sy: hs * 0.86, sz: hs * 1.02,
          hex: hedgePalette[Math.floor(rng() * hedgePalette.length)],
          isUndergrowth: false
        });
      }
    }

    function addForestUndergrowth(cx, cz, radius, count, rngLocal) {
      var underPalette = [0x8f9a70, 0x99a378, 0x859067, 0xa1aa80];
      var n = quality === 'low' ? Math.max(2, Math.floor(count * 0.45)) : count;
      for (var u = 0; u < n; u++) {
        var a = rngLocal() * Math.PI * 2;
        var r = Math.sqrt(rngLocal()) * radius;
        var ux = cx + Math.cos(a) * r;
        var uz = cz + Math.sin(a) * r;
        if (!isNonNmlPadClear(ux, uz, 0.08)) continue;
        var us = 0.52 + rngLocal() * 0.42;
        vegCollectors.hedgeBushes.push({
          x: ux, y: getHeightAt(ux, uz) - 0.004, z: uz,
          rx: (rngLocal() - 0.5) * 0.22, ry: rngLocal() * Math.PI * 2, rz: (rngLocal() - 0.5) * 0.22,
          sx: us * 1.15, sy: us * 0.62, sz: us * 1.10,
          hex: underPalette[Math.floor(rngLocal() * underPalette.length)],
          isUndergrowth: true
        });
      }
      // 1-2 umgestürzte bemooste Baumstämme im Waldboden
      if (quality !== 'low' && rngLocal() < 0.72) {
        var lx = cx + (rngLocal() - 0.5) * radius * 0.9;
        var lz = cz + (rngLocal() - 0.5) * radius * 0.9;
        if (isNonNmlPadClear(lx, lz, 0.10)) {
          vegCollectors.forestLogs.push({
            x: lx, y: getHeightAt(lx, lz) - 0.004, z: lz,
            ry: rngLocal() * Math.PI,
            sx: 0.8 + rngLocal() * 0.65, sy: 0.85 + rngLocal() * 0.35, sz: 0.85 + rngLocal() * 0.35
          });
        }
      }
    }

    function addAckerCropRows(cx, cz, rngLocal, isStubble) {
      if (quality === 'low') return;
      var rowStep = quality === 'medium' ? 0.11 : 0.075;
      var halfSpan = 0.40;
      for (var rz = -halfSpan; rz <= halfSpan; rz += rowStep) {
        for (var rx = -halfSpan; rx <= halfSpan; rx += (quality === 'medium' ? 0.14 : 0.095)) {
          var wx = cx + rx + (rngLocal() - 0.5) * 0.025;
          var wz = cz + rz + (rngLocal() - 0.5) * 0.020;
          if (!isPadClear(wx, wz, 0.08)) continue;
          if (Math.abs(wx - roadCenterX(wz)) < 0.48) continue;
          vegCollectors.cropRows.push({
            x: wx, y: getHeightAt(wx, wz) - 0.005, z: wz,
            ry: (rngLocal() - 0.5) * 0.25,
            sx: 0.85 + rngLocal() * 0.35,
            sy: isStubble ? (0.38 + rngLocal() * 0.16) : (0.85 + rngLocal() * 0.32),
            sz: 0.85 + rngLocal() * 0.35,
            hex: isStubble
              ? (rngLocal() < 0.5 ? 0x9b8e64 : 0x8e825a)
              : (rngLocal() < 0.5 ? 0xa59258 : (rngLocal() < 0.5 ? 0x9a8850 : 0xb09d62))
          });
        }
      }
    }

    /* ---------- 5. HEIGHTMAP-EINGELASSENE KRATER (keine aufgesetzten Ringe!) ---------- */
    function isNonNmlPadClear(px, pz, margin) {
      var pad = margin || 0.08;
      for (var i = 0; i < allPads.length; i++) {
        var p = allPads[i];
        if (p.isNml) continue;
        if (Math.abs(px - p.cx) < p.hw + pad && Math.abs(pz - p.cz) < p.hd + pad) return false;
      }
      return true;
    }

    function isPadClear(px, pz, margin) {
      var pad = margin || 0.08;
      for (var i = 0; i < allPads.length; i++) {
        var p = allPads[i];
        if (Math.abs(px - p.cx) < p.hw + pad && Math.abs(pz - p.cz) < p.hd + pad) return false;
      }
      return true;
    }

    var sharedCraterEarthMat = null;
    var sharedCraterClodGeo = null;
    var sharedCraterClodMat = null;
    function getCraterMaterials() {
      if (!sharedCraterEarthMat) {
        sharedCraterEarthMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pbr.mud.albedo,
          normalMap: pbr.mud.normal,
          normalScale: new THREE.Vector2(1.2, 1.2),
          roughness: 0.98,
          metalness: 0.0,
          envMapIntensity: 0.0,
          vertexColors: true
        });
        sharedCraterClodGeo = new THREE.DodecahedronGeometry(0.015, 0);
        sharedCraterClodMat = new THREE.MeshStandardMaterial({
          color: 0x6f5d47,
          map: pbr.mud.albedo,
          roughness: 0.98,
          metalness: 0.0,
          envMapIntensity: 0.0
        });
        attachGroundLights(sharedCraterEarthMat);
        disposables.materials.push(sharedCraterEarthMat, sharedCraterClodMat);
        disposables.geometries.push(sharedCraterClodGeo);
      }
      return { earthMat: sharedCraterEarthMat, clodGeo: sharedCraterClodGeo, clodMat: sharedCraterClodMat };
    }

    function createModelledCrater(cr, rng, safeRimCap) {
      var mats = getCraterMaterials();
      var group = new THREE.Group();
      var segs = 24;
      var ringFracs = [0.0, 0.42, 0.74, 0.98, 1.22, 1.48];
      var rimH = Math.max(0.018, Math.min(cr.rimH || 0.048, safeRimCap != null ? safeRimCap : 0.065));
      var depth = Math.max(0.09, cr.depth || 0.14);
      var ph1 = rng() * Math.PI * 2;
      var ph2 = rng() * Math.PI * 2;
      var ph3 = rng() * Math.PI * 2;

      var positions = [];
      var uvs = [];
      var colors = [];
      var indices = [];

      // Basis-Geländehöhe ohne Krater-Absenkung für glatten Rand-Übergang
      var baseYCenter = getHeightAt(cr.x + cr.r * 1.45, cr.z);
      var baseYRef = (
        getHeightAt(cr.x + cr.r * 1.45, cr.z) +
        getHeightAt(cr.x - cr.r * 1.45, cr.z) +
        getHeightAt(cr.x, cr.z + cr.r * 1.45) +
        getHeightAt(cr.x, cr.z - cr.r * 1.45)
      ) * 0.25;
      if (!isFinite(baseYRef)) baseYRef = baseYCenter || 0;

      // Ring-Farben: dunkler feuchter Trichterboden -> hellere trockene Erdkrone -> weicher Wiesen-Übergang am Saum
      var ringCols = [
        [0.11, 0.085, 0.060],
        [0.19, 0.150, 0.105],
        [0.44, 0.365, 0.265],
        [1.00, 0.890, 0.700],
        [0.72, 0.640, 0.480],
        [0.52, 0.600, 0.360]
      ];

      for (var ri = 0; ri < ringFracs.length; ri++) {
        var rf = ringFracs[ri];
        var rc = ringCols[ri];
        for (var si = 0; si <= segs; si++) {
          var ang = (si / segs) * Math.PI * 2;
          var irreg = 1.0 + 0.12 * Math.sin(ang * 3 + ph1) + 0.08 * Math.cos(ang * 5 + ph2) + 0.05 * Math.sin(ang * 7 + ph3);
          var dist = cr.r * rf * (ri === 0 ? 0 : irreg);
          var vx = cr.x + Math.cos(ang) * dist;
          var vz = cr.z + Math.sin(ang) * dist;
          var rimVar = 0.84 + 0.32 * (0.5 + 0.5 * Math.sin(ang * 4 + ph2) * Math.cos(ang * 3 - ph1));
          var vy;
          if (ri === 0) {
            vy = baseYRef - depth;
          } else if (ri === 1) {
            vy = baseYRef - depth * 0.74;
          } else if (ri === 2) {
            vy = baseYRef - depth * 0.14;
          } else if (ri === 3) {
            vy = getHeightAt(vx, vz) + rimH * rimVar;
          } else if (ri === 4) {
            vy = getHeightAt(vx, vz) + rimH * 0.30 * rimVar;
          } else {
            vy = getHeightAt(vx, vz) - 0.008;
          }
          positions.push(vx, vy, vz);
          uvs.push(vx * 2.2, vz * 2.2);
          var cVar = 0.94 + 0.12 * Math.sin(ang * 5 + ph3 + ri);
          colors.push(rc[0] * cVar, rc[1] * cVar, rc[2] * cVar);
        }
      }
      var stride = segs + 1;
      for (var ri2 = 0; ri2 < ringFracs.length - 1; ri2++) {
        for (var si2 = 0; si2 < segs; si2++) {
          var a = ri2 * stride + si2;
          var b = a + 1;
          var c = (ri2 + 1) * stride + si2;
          var d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      disposables.geometries.push(geo);

      var mesh = new THREE.Mesh(geo, mats.earthMat);
      mesh.name = 'craterMesh';
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      group.add(mesh);

      // Verstreute Erdklumpen & Schutt rund um den Kraterrand (strictly low, keine Okklusion)
      if (quality !== 'low') {
        var clodCount = quality === 'high' ? 7 : 4;
        for (var ci = 0; ci < clodCount; ci++) {
          var cAng = rng() * Math.PI * 2;
          var cDist = cr.r * (0.86 + rng() * 0.44);
          var cx = cr.x + Math.cos(cAng) * cDist;
          var cz = cr.z + Math.sin(cAng) * cDist;
          if (!isPadClear(cx, cz, 0.06)) continue;
          var clod = new THREE.Mesh(mats.clodGeo, mats.clodMat);
          clod.name = 'craterClod';
          var cs = 0.65 + rng() * 0.95;
          clod.scale.set(cs * (0.9 + rng() * 0.4), cs * 0.52, cs * (0.9 + rng() * 0.4));
          clod.position.set(cx, getHeightAt(cx, cz) + (cDist < cr.r * 1.12 ? rimH * 0.65 : 0.006), cz);
          clod.rotation.set(rng() * 3, rng() * 3, rng() * 3);
          clod.receiveShadow = true;
          group.add(clod);
        }
      }
      return group;
    }

    var _debrisDummy = new THREE.Object3D();
    var _debrisZero = new THREE.Matrix4().makeScale(0, 0, 0);
    var _debrisColor = new THREE.Color();

    function isDebrisSpotSafe(rx, rz, halfH) {
      if (!isPadClear(rx, rz, 0.09)) return false;
      var tanPitch = 0.7265;
      var tanYaw = 0.7002;
      for (var i = 0; i < allPads.length; i++) {
        var p = allPads[i];
        if (Math.abs(rx - p.cx) < p.hw + 0.10 && Math.abs(rz - p.cz) < p.hd + 0.10) return false;
        if (!p.isNml && rz > p.cz - p.hd) {
          var dz = Math.max(0, (rz - 0.05) - (p.cz + p.hd));
          var maxLat = p.hw + 0.08 + (rz - (p.cz - p.hd)) * tanYaw;
          if (Math.abs(rx - p.cx) < maxLat && (halfH * 2.2) > 0.025 + dz * tanPitch) return false;
        }
      }
      return true;
    }

    function applyDestructionHit(wx, wz, radius, hitSeed, opts) {
      opts = opts || {};
      var r = Math.max(0.18, Math.min(0.85, radius || 0.36));
      var hitR = r * 1.48;
      var seedInt = (hitSeed != null)
        ? (hitSeed | 0)
        : (((Math.round(wx * 100) * 73856093) ^ (Math.round(wz * 100) * 19349663) ^ (currentConfig.seed * 83492791)) | 0);
      var dRng = mulberry32((currentConfig.seed ^ (seedInt * 2654435761)) >>> 0);
      var hitId = 'hit_' + Math.round(wx * 100) + '_' + Math.round(wz * 100) + '_' + (seedInt >>> 0);

      if (!opts.isReplay) {
        destructionHits.push({ wx: wx, wz: wz, radius: r, hitSeed: seedInt });
        if (!opts.instantSettle) triggerSupportBlast(wx, wz, r);
      }

      var removedIds = [];
      var rubbleOut = [];
      var touchedPools = { stone: false, brick: false, sandbag: false };
      var maxSpawn = quality === 'low' ? 14 : (quality === 'medium' ? 28 : 48);
      var spawned = 0;

      for (var i = 0; i < destructibleItems.length; i++) {
        var it = destructibleItems[i];
        if (!it.intact) continue;
        var dx = it.x - wx;
        var dz = it.z - wz;
        var dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > hitR) continue;
        var tDist = dist / hitR;
        if (tDist > 0.58 && dRng() > (1.0 - (tDist - 0.58) / 0.42)) continue;

        it.intact = false;
        removedIds.push(it.id);
        var srcIM = destructiblePools[it.pool];
        if (srcIM) {
          srcIM.setMatrixAt(it.idx, _debrisZero);
          touchedPools[it.pool] = true;
        }

        if (spawned < maxSpawn) {
          spawned++;
          var isBag = (it.pool === 'sandbag');
          var targetIM = isBag ? rubbleBagIM : rubbleBlockIM;
          if (!targetIM) continue;
          var cap = isBag ? 240 : 360;
          var rIdx = targetIM.count;
          if (rIdx >= cap) continue;

          // Deterministische Fixed-Step Ballistik (dt = 1/60s -> bit-identische Ruhelage auf jedem LAN-Client!)
          var outAng = (dist > 0.005) ? Math.atan2(dz, dx) + (dRng() - 0.5) * 0.65 : (dRng() * Math.PI * 2);
          var speedXZ = (0.35 + dRng() * 0.72) * (1.15 - tDist * 0.45);
          var vx = Math.cos(outAng) * speedXZ;
          var vz = Math.sin(outAng) * speedXZ;
          var vy = 0.85 + dRng() * 1.15;
          var px = it.x, py = Math.max(getHeightAt(it.x, it.z) + 0.015, it.y), pz = it.z;
          var rxA = it.rx || 0, ryA = it.ry || 0, rzA = it.rz || 0;
          var wxR = (dRng() - 0.5) * 10.0;
          var wyR = (dRng() - 0.5) * 10.0;
          var wzR = (dRng() - 0.5) * 10.0;
          var halfH = isBag ? (0.072 * it.sy) : (0.5 * it.sy);
          var dt = 1.0 / 60.0;
          var g = -4.6;
          var frames = [{ x: px, y: py, z: pz, rx: rxA, ry: ryA, rz: rzA }];
          var totalT = 0;

          for (var step = 1; step <= 150; step++) {
            vy += g * dt;
            px += vx * dt;
            py += vy * dt;
            pz += vz * dt;
            rxA += wxR * dt;
            ryA += wyR * dt;
            rzA += wzR * dt;
            var gnd = getHeightAt(px, pz) + halfH * 0.75;
            if (py <= gnd) {
              py = gnd;
              if (Math.abs(vy) < 0.14 && Math.hypot(vx, vz) < 0.08) {
                vx = 0; vy = 0; vz = 0;
                rxA = Math.round(rxA / (Math.PI * 0.5)) * (Math.PI * 0.5) * 0.15;
                rzA = Math.round(rzA / (Math.PI * 0.5)) * (Math.PI * 0.5) * 0.15;
                totalT = step * dt;
                frames.push({ x: px, y: py, z: pz, rx: rxA, ry: ryA, rz: rzA });
                break;
              }
              vy = -vy * 0.30;
              vx *= 0.54;
              vz *= 0.54;
              wxR *= 0.45; wyR *= 0.45; wzR *= 0.45;
            }
            if (step % 2 === 0) {
              frames.push({ x: px, y: py, z: pz, rx: rxA, ry: ryA, rz: rzA });
            }
            totalT = step * dt;
          }

          if (!isDebrisSpotSafe(px, pz, halfH)) {
            var foundSafe = false;
            for (var tryS = 1; tryS <= 6; tryS++) {
              var candX = wx + Math.cos(outAng + tryS * 0.9) * (0.12 + tryS * 0.07);
              var candZ = wz + Math.sin(outAng + tryS * 0.9) * (0.12 + tryS * 0.07);
              if (isDebrisSpotSafe(candX, candZ, halfH)) {
                px = candX; pz = candZ; py = getHeightAt(px, pz) + halfH * 0.65;
                foundSafe = true; break;
              }
            }
            if (!foundSafe) {
              px = wx; pz = wz; py = getHeightAt(wx, wz) - 0.012;
            }
            frames[frames.length - 1] = { x: px, y: py, z: pz, rx: rxA, ry: ryA, rz: rzA };
          }

          px = Math.round(px * 10000) / 10000;
          py = Math.round(py * 10000) / 10000;
          pz = Math.round(pz * 10000) / 10000;
          rxA = Math.round(rxA * 10000) / 10000;
          ryA = Math.round(ryA * 10000) / 10000;
          rzA = Math.round(rzA * 10000) / 10000;

          var settled = !!opts.instantSettle;
          var deb = {
            id: it.id,
            pool: it.pool,
            im: targetIM,
            rIdx: rIdx,
            sx: it.sx, sy: it.sy, sz: it.sz,
            frames: frames,
            restX: px, restY: py, restZ: pz,
            restRx: rxA, restRy: ryA, restRz: rzA,
            startTime: lastElapsedSec,
            duration: Math.max(0.05, totalT),
            settled: settled
          };
          activeDebris.push(deb);

          var f0 = settled ? { x: px, y: py, z: pz, rx: rxA, ry: ryA, rz: rzA } : frames[0];
          _debrisDummy.position.set(f0.x, f0.y, f0.z);
          _debrisDummy.rotation.set(f0.rx, f0.ry, f0.rz);
          _debrisDummy.scale.set(it.sx, it.sy, it.sz);
          _debrisDummy.updateMatrix();
          targetIM.setMatrixAt(rIdx, _debrisDummy.matrix);
          _debrisColor.setRGB(it.r * 0.88, it.g * 0.88, it.b * 0.88);
          targetIM.setColorAt(rIdx, _debrisColor);
          targetIM.count = rIdx + 1;
          targetIM.instanceMatrix.needsUpdate = true;
          if (targetIM.instanceColor) targetIM.instanceColor.needsUpdate = true;

          rubbleOut.push({ id: it.id, pool: it.pool, x: px, y: py, z: pz, rx: rxA, ry: ryA, rz: rzA });
        }
      }

      if (touchedPools.stone && destructiblePools.stone) destructiblePools.stone.instanceMatrix.needsUpdate = true;
      if (touchedPools.brick && destructiblePools.brick) destructiblePools.brick.instanceMatrix.needsUpdate = true;
      if (touchedPools.sandbag && destructiblePools.sandbag) destructiblePools.sandbag.instanceMatrix.needsUpdate = true;

      return { hitId: hitId, removedCount: removedIds.length, removedIds: removedIds, rubble: rubbleOut };
    }

    function addTerrainCrater(wx, wz, radius, hitSeed) {
      var r = Math.max(0.18, Math.min(0.48, radius || 0.30));
      var destRes = applyDestructionHit(wx, wz, r, hitSeed);
      if (activeCraters.length > 64) return destRes;
      if (!isPadClear(wx, wz, r + 0.12)) return destRes;
      var cr = { x: wx, z: wz, r: r, depth: 0.125, rimH: 0.044 };
      activeCraters.push(cr);
      if (currentTerrainMesh && currentTerrainMesh.geometry && currentTerrainMesh.geometry.attributes && currentTerrainMesh.geometry.attributes.position) {
        var pos = currentTerrainMesh.geometry.attributes.position;
        var maxR = r * 1.1;
        for (var i = 0; i < pos.count; i++) {
          var vx = pos.getX(i), vz = pos.getZ(i);
          if (Math.abs(vx - wx) > maxR || Math.abs(vz - wz) > maxR) continue;
          pos.setY(i, getHeightAt(vx, vz));
        }
        pos.needsUpdate = true;
        currentTerrainMesh.geometry.computeVertexNormals();
      }
      var dynRng = mulberry32(((wx * 1000) | 0) ^ ((wz * 1000) | 0) ^ (activeCraters.length * 7919));
      dynamicCratersGroup.add(createModelledCrater(cr, dynRng, 0.044));
      return destRes;
    }

    /* ---------- 6. INSTANZIERTES WK-II-WIESENGRAS, UNKRAUT, WILDBLUMEN & STEINE ---------- */
    function buildGroundClutter(rng, analysis) {
      function trenchRoadMudDist(px, pz) {
        var dMin = 9.0;
        if (Math.abs(px) < 5.35) {
          var dF0 = Math.abs(pz - frontTrenchZ(px, false));
          var dF1 = Math.abs(pz - frontTrenchZ(px, true));
          if (dF0 < dMin) dMin = dF0;
          if (dF1 < dMin) dMin = dF1;
        }
        if ((pz > 1.05 && pz < 2.95) || (pz < -1.52 && pz > -3.65)) {
          var dC = Math.abs(Math.abs(px) - 1.825);
          if (dC < dMin) dMin = dC;
        }
        var dRoad = Math.abs(px - roadCenterX(pz)) - 0.34;
        if (dRoad < dMin) dMin = dRoad;
        for (var ci0 = 0; ci0 < activeCraters.length; ci0++) {
          var hc = activeCraters[ci0];
          var dCr = Math.hypot(px - hc.x, pz - hc.z) - hc.r * 0.96;
          if (dCr < dMin) dMin = dCr;
        }
        return dMin;
      }

      // A) Feines, farblich exakt an die Wiese angepasstes WK-II-Rasengras (0 dunkle Tupfen, weicher Übergang zu Matsch/Gräben/Kratern!)
      var bladeCount = quality === 'low' ? 0 : (quality === 'medium' ? 10000 : 28000);
      if (bladeCount > 0) {
        var tuftGeo = new THREE.BufferGeometry();
        var verts = [], norms = [], cols = [];
        for (var b = 0; b < 6; b++) {
          var ang = (b / 6) * Math.PI * 2 + b * 0.41;
          var ca = Math.cos(ang), sa = Math.sin(ang);
          var ox = ca * 0.025, oz = sa * 0.025;
          var w0 = 0.0068, w1 = 0.0030;
          var h = 0.040 + (b % 3) * 0.010;
          var dx0 = -sa * w0, dz0 = ca * w0;
          var dx1 = -sa * w1, dz1 = ca * w1;
          var midX = ox + ca * 0.016, midZ = oz + sa * 0.016, midY = h * 0.56;
          var tipX = ox + ca * 0.038, tipZ = oz + sa * 0.038, tipY = h;
          verts.push(
            ox - dx0, 0, oz - dz0,   ox + dx0, 0, oz + dz0,     midX + dx1, midY, midZ + dz1,
            ox - dx0, 0, oz - dz0,   midX + dx1, midY, midZ + dz1, midX - dx1, midY, midZ - dz1
          );
          norms.push(0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0);
          cols.push(
            0.228, 0.278, 0.168,   0.228, 0.278, 0.168,   0.268, 0.324, 0.194,
            0.228, 0.278, 0.168,   0.268, 0.324, 0.194,   0.268, 0.324, 0.194
          );
          verts.push(midX - dx1, midY, midZ - dz1,  midX + dx1, midY, midZ + dz1,  tipX, tipY, tipZ);
          norms.push(0, 1, 0,  0, 1, 0,  0, 1, 0);
          cols.push(0.250, 0.302, 0.182,  0.250, 0.302, 0.182,  0.262, 0.316, 0.190);
        }
        tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
        tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
        disposables.geometries.push(tuftGeo);

        var grassMat = new THREE.MeshStandardMaterial({
          color: currentTod === 'night' ? 0x243028 : 0xffffff,
          vertexColors: true,
          roughness: 0.98,
          metalness: 0.0,
          envMapIntensity: 0.0,
          side: THREE.DoubleSide
        });
        currentGrassMat = grassMat;
        grassMat.onBeforeCompile = function (shader) {
          shader.uniforms.uTime = windUniforms.uTime;
          shader.uniforms.uGust = windUniforms.uGust;
          shader.vertexShader = 'uniform float uTime;\nuniform float uGust;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            [
              '#include <begin_vertex>',
              'vec4 gWorld = instanceMatrix * vec4(transformed, 1.0);',
              'float gSway = sin(uTime * 1.65 + gWorld.x * 0.78 + gWorld.z * 0.62) * transformed.y * 0.26 * (1.0 + uGust);',
              'transformed.x += gSway;',
              'transformed.z += gSway * 0.45;',
              '#ifdef USE_INSTANCING',
              'vec3 gRoot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;',
              'float gFar = smoothstep(5.0, 15.0, length(cameraPosition - gRoot));',
              'transformed *= mix(1.0, 0.48, gFar);',
              '#endif'
            ].join('\n')
          );
          shader.vertexShader = 'varying float vGrassFar;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace(
            '#include <project_vertex>',
            [
              '#include <project_vertex>',
              'vec4 grassWorld = modelMatrix * vec4(transformed, 1.0);',
              '#ifdef USE_INSTANCING',
              'grassWorld = modelMatrix * instanceMatrix * vec4(transformed, 1.0);',
              '#endif',
              'vGrassFar = smoothstep(5.0, 15.0, length(cameraPosition - grassWorld.xyz));'
            ].join('\n')
          );
          shader.fragmentShader = 'varying float vGrassFar;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <color_fragment>',
            [
              '#include <color_fragment>',
              'vec3 grassCalm = diffuse * vec3(0.282, 0.342, 0.164);',
              'diffuseColor.rgb = mix(diffuseColor.rgb, grassCalm, vGrassFar * 0.72);'
            ].join('\n')
          );
        };
        attachGroundLights(grassMat);
        disposables.materials.push(grassMat);

        var grassIM = new THREE.InstancedMesh(tuftGeo, grassMat, bladeCount);
        grassIM.name = 'grass';
        grassIM.receiveShadow = true;
        grassIM.castShadow = false;

        var cells = slotMeta.all;
        var dummy = new THREE.Object3D();
        var cTmp = new THREE.Color();
        var placed = 0;
        var maxAttempts = bladeCount * 3;
        for (var gi = 0; gi < maxAttempts && placed < bladeCount; gi++) {
          var gx, gz;
          if (gi % 10 < 7) {
            gx = (rng() - 0.5) * 18.0;
            gz = -6.8 + rng() * 12.2;
          } else {
            gx = (rng() - 0.5) * 28.0;
            gz = -11.5 + rng() * 18.0;
          }

          var cardClear = true;
          var padBlend = 0.0;
          for (var pi0 = 0; pi0 < allPads.length; pi0++) {
            var cp = allPads[pi0];
            var isPileOrDoc = cp.key && (cp.key.indexOf('pile:') === 0 || cp.key.indexOf('doc:') === 0);
            var oxG = Math.max(0, Math.abs(gx - cp.cx) - cp.hw);
            var ozG = Math.max(0, Math.abs(gz - cp.cz) - cp.hd);
            if (oxG < 0.22 && ozG < 0.22) {
              var dOutG = Math.sqrt(oxG * oxG + ozG * ozG);
              if (dOutG < 0.22) {
                if (isPileOrDoc && dOutG < 0.04) { cardClear = false; break; }
                var bW = 1.0 - dOutG / 0.22;
                bW = bW * bW * (3.0 - 2.0 * bW);
                if (bW > padBlend) padBlend = bW;
              }
            }
          }
          if (!cardClear) continue;

          // Sanftes Ausdünnen und Verkürzen zu Gräben, Kratern & Straßen (keine harte Rasenkante!)
          var dMud = trenchRoadMudDist(gx, gz);
          if (dMud < 0.11) continue;
          var edgeFade = Math.max(0.0, Math.min(1.0, (dMud - 0.11) / 0.26));
          if (edgeFade < 1.0 && rng() > edgeFade * edgeFade) continue;

          var keepProb = 1.0;
          var tintR = 0.96, tintG = 0.98, tintB = 0.88;
          var oM = outerFieldMask(gx, gz);
          if (oM > 0.35) {
            if (outerPathFactor(gx, gz, oM) > 0.16) continue;
            var op = sampleOuterParcel(gx, gz);
            if (op.crop === 1) continue;
            if (op.crop === 0) { keepProb = 0.28; tintR = 1.24; tintG = 1.10; tintB = 0.74; }
            else if (op.crop === 3) { keepProb = 0.20; tintR = 1.18; tintG = 1.08; tintB = 0.80; }
            else if (op.crop === 4) { keepProb = 0.82; tintR = 0.86; tintG = 0.93; tintB = 0.80; }
            else { keepProb = 1.0; tintR = 0.96; tintG = 1.00; tintB = 0.88; }
          } else if (analysis && Math.abs(gx) < 5.8 && gz > -5.0 && gz < 4.4) {
            var bestD2 = 999, bestType = 'weide';
            for (var si = 0; si < cells.length; si++) {
              var m = cells[si];
              var sdx = gx - m.x, sdz = gz - m.terrainZ;
              var sd2 = sdx * sdx + sdz * sdz;
              if (sd2 < bestD2) { bestD2 = sd2; bestType = analysis.types[m.row][m.col]; }
            }
            if (bestD2 < 1.35) {
              if (bestType === 'stadt') { keepProb = 0.04; tintR = 0.92; tintG = 0.94; tintB = 0.86; }
              else if (bestType === 'krater') { keepProb = 0.52; tintR = 0.96; tintG = 0.94; tintB = 0.82; }
              else if (bestType === 'acker') { keepProb = 0.24; tintR = 1.04; tintG = 0.96; tintB = 0.74; }
              else if (bestType === 'wald') { keepProb = 0.50; tintR = 0.82; tintG = 0.88; tintB = 0.76; }
              else { keepProb = 1.0; tintR = 0.96; tintG = 1.00; tintB = 0.88; }
            }
          }
          if (keepProb < 1.0 && rng() > keepProb) continue;

          var mudMix = 1.0 - edgeFade;
          tintR = tintR * (1.0 - mudMix * 0.10) + 0.98 * (mudMix * 0.10);
          tintG = tintG * (1.0 - mudMix * 0.14) + 0.88 * (mudMix * 0.14);
          tintB = tintB * (1.0 - mudMix * 0.18) + 0.70 * (mudMix * 0.18);

          var gs = (0.90 - padBlend * 0.08) + rng() * 0.18;
          var ghFull = (0.76 + rng() * 0.20) * (0.42 + 0.58 * edgeFade);
          var ghPad  = 0.22 + rng() * 0.06;
          var gh = ghFull * (1.0 - padBlend) + ghPad * padBlend;

          dummy.position.set(gx, getHeightAt(gx, gz) - 0.008, gz);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(gs, gh, gs);
          dummy.updateMatrix();
          grassIM.setMatrixAt(placed, dummy.matrix);
          var jitter = 0.96 + (rng() - 0.5) * 0.08;
          cTmp.setRGB(
            Math.max(0.55, Math.min(1.08, tintR * jitter)),
            Math.max(0.58, Math.min(1.08, tintG * jitter)),
            Math.max(0.45, Math.min(1.02, tintB * jitter))
          );
          grassIM.setColorAt(placed, cTmp);
          placed++;
        }
        grassIM.count = placed;
        grassIM.instanceMatrix.needsUpdate = true;
        if (grassIM.instanceColor) grassIM.instanceColor.needsUpdate = true;
        worldGroup.add(grassIM);
        vegStats.grassTufts = placed;

        // A2) Hohes Wildgras & Unkrautbüschel entlang Grabenrändern, Feldrainen, Ruinen & Kraterrändern
        var weedMax = quality === 'medium' ? 650 : 1650;
        var weedGeo = new THREE.BufferGeometry();
        var wv = [], wn = [], wc = [];
        for (var wb = 0; wb < 7; wb++) {
          var wa = (wb / 7) * Math.PI * 2 + wb * 0.53;
          var wca = Math.cos(wa), wsa = Math.sin(wa);
          var wox = wca * 0.018, woz = wsa * 0.018;
          var ww0 = 0.0085, ww1 = 0.0032;
          var wh = 0.050 + (wb % 3) * 0.014;
          var wdx0 = -wsa * ww0, wdz0 = wca * ww0;
          var wdx1 = -wsa * ww1, wdz1 = wca * ww1;
          var wmx = wox + wca * 0.022, wmz = woz + wsa * 0.022, wmy = wh * 0.55;
          var wtx = wox + wca * 0.052, wtz = woz + wsa * 0.052, wty = wh;
          wv.push(
            wox - wdx0, 0, woz - wdz0,  wox + wdx0, 0, woz + wdz0,  wmx + wdx1, wmy, wmz + wdz1,
            wox - wdx0, 0, woz - wdz0,  wmx + wdx1, wmy, wmz + wdz1,  wmx - wdx1, wmy, wmz - wdz1,
            wmx - wdx1, wmy, wmz - wdz1,  wmx + wdx1, wmy, wmz + wdz1,  wtx, wty, wtz
          );
          for (var wni = 0; wni < 9; wni++) wn.push(0, 1, 0);
          wc.push(
            0.22, 0.25, 0.14,  0.22, 0.25, 0.14,  0.28, 0.31, 0.17,
            0.22, 0.25, 0.14,  0.28, 0.31, 0.17,  0.28, 0.31, 0.17,
            0.28, 0.31, 0.17,  0.28, 0.31, 0.17,  0.35, 0.36, 0.20
          );
        }
        weedGeo.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3));
        weedGeo.setAttribute('normal', new THREE.Float32BufferAttribute(wn, 3));
        weedGeo.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
        disposables.geometries.push(weedGeo);

        var weedIM = new THREE.InstancedMesh(weedGeo, grassMat, weedMax);
        weedIM.name = 'weeds';
        weedIM.receiveShadow = true;
        var weedPlaced = 0;
        var weedPalette = [0x848d63, 0x7c865b, 0x909266, 0x747e54, 0x8a8a60];
        for (var wi = 0; wi < weedMax * 4 && weedPlaced < weedMax; wi++) {
          var wx, wz;
          if (wi % 3 === 0) {
            wx = (rng() - 0.5) * 10.2;
            var isEn = rng() > 0.5;
            wz = frontTrenchZ(wx, isEn) + (rng() > 0.5 ? 1 : -1) * (0.19 + rng() * 0.24);
          } else {
            wx = (rng() - 0.5) * 20.0;
            wz = -7.5 + rng() * 13.0;
          }
          if (!isPadClear(wx, wz, 0.12)) continue;
          var wd = trenchRoadMudDist(wx, wz);
          if (wd < 0.13) continue;
          if (wi % 3 !== 0 && wd > 0.72 && rng() > 0.22) continue;
          var ws = 0.75 + rng() * 0.55;
          dummy.position.set(wx, getHeightAt(wx, wz) - 0.006, wz);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(ws, 0.75 + rng() * 0.50, ws);
          dummy.updateMatrix();
          weedIM.setMatrixAt(weedPlaced, dummy.matrix);
          cTmp.setHex(weedPalette[weedPlaced % weedPalette.length]);
          weedIM.setColorAt(weedPlaced, cTmp);
          weedPlaced++;
        }
        weedIM.count = weedPlaced;
        weedIM.instanceMatrix.needsUpdate = true;
        if (weedIM.instanceColor) weedIM.instanceColor.needsUpdate = true;
        worldGroup.add(weedIM);
        vegStats.weedClumps = weedPlaced;

        // A3) Sehr sparsame, gedeckte Wildblumen (staubiges Ocker, blasse Kamille, gedämpfter Feldmohn — nie bunt/grell!)
        var flwMax = quality === 'medium' ? 140 : 320;
        var flwGeo = new THREE.OctahedronGeometry(0.011, 0);
        flwGeo.translate(0, 0.036, 0);
        var flwMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.0 });
        disposables.geometries.push(flwGeo);
        disposables.materials.push(flwMat);
        var flwIM = new THREE.InstancedMesh(flwGeo, flwMat, flwMax);
        flwIM.name = 'wildflowers';
        var flwPalette = [0x8d8a5c, 0x96936a, 0x7d6a52, 0x88845a, 0x918c64];
        var flwPlaced = 0;
        for (var fi = 0; fi < flwMax * 4 && flwPlaced < flwMax; fi++) {
          var fx = (rng() - 0.5) * 18.0;
          var fz = -6.6 + rng() * 11.2;
          if (!isPadClear(fx, fz, 0.16)) continue;
          if (trenchRoadMudDist(fx, fz) < 0.28) continue;
          var fs = 0.72 + rng() * 0.52;
          dummy.position.set(fx, getHeightAt(fx, fz) - 0.004, fz);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(fs, fs * 0.85, fs);
          dummy.updateMatrix();
          flwIM.setMatrixAt(flwPlaced, dummy.matrix);
          cTmp.setHex(flwPalette[flwPlaced % flwPalette.length]);
          flwIM.setColorAt(flwPlaced, cTmp);
          flwPlaced++;
        }
        flwIM.count = flwPlaced;
        flwIM.instanceMatrix.needsUpdate = true;
        if (flwIM.instanceColor) flwIM.instanceColor.needsUpdate = true;
        worldGroup.add(flwIM);
        vegStats.wildflowers = flwPlaced;
      }

      // B) Maßstabsgerechte Steine & Erdbrocken (max ~30 cm = 0.017 u, keine riesigen Findlinge!)
      var pebbleCount = quality === 'low' ? 60 : 140;
      var pebGeo = new THREE.DodecahedronGeometry(0.016, 0);
      var pebMat = new THREE.MeshStandardMaterial({ color: 0x7e7668, roughness: 0.96, metalness: 0.01 });
      disposables.geometries.push(pebGeo);
      disposables.materials.push(pebMat);
      var pebIM = new THREE.InstancedMesh(pebGeo, pebMat, pebbleCount);
      pebIM.receiveShadow = true;
      var pebDummy = new THREE.Object3D();
      var pCol = new THREE.Color();
      var pebPlaced = 0;
      for (var pi = 0; pi < pebbleCount * 2 && pebPlaced < pebbleCount; pi++) {
        var px = (rng() - 0.5) * 12.0;
        var pz = -4.5 + rng() * 8.5;
        if (!isPadClear(px, pz, 0.14)) continue;
        pebDummy.position.set(px, getHeightAt(px, pz) + 0.005, pz);
        pebDummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
        pebDummy.scale.set(0.7 + rng() * 0.9, 0.35 + rng() * 0.40, 0.7 + rng() * 0.9);
        pebDummy.updateMatrix();
        pebIM.setMatrixAt(pebPlaced, pebDummy.matrix);
        pCol.setHex(pebPlaced % 3 === 0 ? 0x6c6254 : (pebPlaced % 3 === 1 ? 0x827a6d : 0x5a4d3d));
        pebIM.setColorAt(pebPlaced, pCol);
        pebPlaced++;
      }
      pebIM.count = pebPlaced;
      pebIM.instanceMatrix.needsUpdate = true;
      if (pebIM.instanceColor) pebIM.instanceColor.needsUpdate = true;
      worldGroup.add(pebIM);
    }

    /* ---------- 7. GESAMTE WELT AUFBAUEN ---------- */
    function clearWorldGroup() {
      pendingGltfSpawns = [];
      spawnedTrees = [];
      vegStats = { heroTrees: 0, heroBySpecies: {}, bgTrees: 0, hedgeBanks: 0, hedgeBushes: 0, undergrowth: 0, fallenLogs: 0, cropRows: 0, grassTufts: 0, weedClumps: 0, wildflowers: 0, minTreeH: 99, maxTreeH: 0 };
      vegCollectors = { hedgeBanks: [], hedgeBushes: [], forestLogs: [], cropRows: [] };
      nmlProps = [];
      supportSlots = [];
      supportFrames = [];
      while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);
      while (dynamicCratersGroup.children.length > 0) dynamicCratersGroup.remove(dynamicCratersGroup.children[0]);
    }

    function buildWorld() {
      clearWorldGroup();
      destructibleItems = [];
      destructiblePools = { stone: null, brick: null, sandbag: null };
      rubbleBlockIM = null;
      rubbleBagIM = null;
      activeDebris = [];
      var masonryPools = { stone: [], brick: [] };
      var useInstancedMasonry = (quality !== 'low');
      var coarseMasonry = (quality === 'medium');
      var blockDummy = new THREE.Object3D();
      var blockCol = new THREE.Color();
      var rng = mulberry32(currentConfig.seed ^ 0x13579bdf);
      var analysis = analyzeSlotGrid(currentConfig.slotTerrain, currentConfig.baseBiome);
      activeCraters = buildSlotCraters(currentConfig.seed, slotMeta, analysis, allPads).filter(function (cr) {
        return !inScenerySite(cr.x, cr.z, cr.r * 1.25);
      });
      getHeightAt = makeHeightFn(currentConfig.seed, allPads, activeCraters);
      (function () {
        var baseHeight = getHeightAt;
        // Flache, niedrige Terrassen statt erhöhter Netze am Hang.
        var levels = scenerySites.map(function (q) { return Math.max(0, Math.min(0.02, baseHeight(q.cx, q.cz))); });
        scenerySites.forEach(function (q, i) { q.y = levels[i]; });
        getHeightAt = function (x, z) {
          var h = baseHeight(x, z);
          var best = 0, level = h;
          for (var i = 0; i < scenerySites.length; i++) {
            var q = scenerySites[i];
            var lx = (x - q.cx) * (q.cz < 0 ? -1 : 1);
            var dx = Math.max(0, -q.hx - 0.09 - lx, lx - 0.80);
            var dz = Math.max(0, Math.abs(z - q.cz) - q.hz - 0.09);
            var d = Math.sqrt(dx * dx + dz * dz);
            if (d >= 0.55) continue;
            var w = 1 - d / 0.55;
            w = w * w * (3 - 2 * w);
            if (w > best) { best = w; level = levels[i]; }
          }
          if (best <= 0) return h;
          var padFade = 1;
          for (var j = 0; j < allPads.length; j++) {
            var pd = allPads[j];
            var px = Math.max(0, Math.abs(x - pd.cx) - pd.hw);
            var pz = Math.max(0, Math.abs(z - pd.cz) - pd.hd);
            var pdn = Math.sqrt(px * px + pz * pz);
            if (pdn >= 0.12) continue;
            var f = pdn / 0.12;
            f = f * f * (3 - 2 * f);
            if (f < padFade) padFade = f;
            if (padFade <= 0) return h;
          }
          best *= padFade;
          return h * (1 - best) + level * best;
        };
      })();

      // A) Multi-Layer PBR-Terrain (2D Per-Slot + ebene Pads + Heightmap-Krater)
      currentTerrainMesh = buildTerrainMesh(analysis);
      worldGroup.add(currentTerrainMesh);

      // B) Feldtisch-Basen (Deck/Friedhof/Doktrinen) + vereinzelte schmale, variierte Duckboard-Streifen in Front-Grabenbuchten
      //    KEINE Paletten-/Leiter-Gitter auf leeren Slots! Leere Front-Slots = Grabenbuchten, Support = flache Holzrahmen mit Tarnnetz, NML = reines Terrain!
      (function buildSlotEmplacements() {
        var plankGeo = new THREE.BoxGeometry(1.0, 1.0, 1.0);
        var stripMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pbr.bark.albedo,
          normalMap: pbr.bark.normal,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughnessMap: pbr.bark.roughness,
          roughness: 0.95,
          metalness: 0.02
        });
        var baseMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pbr.bark.albedo,
          normalMap: pbr.bark.normal,
          normalScale: new THREE.Vector2(0.7, 0.7),
          roughness: 0.88,
          metalness: 0.04
        });
        var brassTrimMat = new THREE.MeshStandardMaterial({
          color: 0xa68e58,
          roughness: 0.46,
          metalness: 0.52
        });
        disposables.geometries.push(plankGeo);
        disposables.materials.push(stripMat, baseMat, brassTrimMat);

        var stripMats = [], stripCols = [];
        var baseMats = [], baseCols = [];
        var trimMats = [];
        var dObj = new THREE.Object3D();
        var col = new THREE.Color();

        function pushP(arrM, arrC, x, y, z, sx, sy, sz, ry, r, g, b) {
          dObj.position.set(x, y, z);
          dObj.rotation.set(0, ry || 0, 0);
          dObj.scale.set(sx, sy, sz);
          dObj.updateMatrix();
          arrM.push(dObj.matrix.clone());
          if (arrC) {
            col.setRGB(r, g, b);
            arrC.push(col.clone());
          }
        }

        for (var fi = 0; fi < allPads.length; fi++) {
          var fp = allPads[fi];
          if (fp.isNml) continue;

          var isPile = fp.key && (fp.key.indexOf('pile:') === 0 || fp.key.indexOf('doc:') === 0);
          var fx = fp.cx, fz = fp.cz, fy = fp.padY;
          var isEnemySide = fz < 0;

          if (isPile) {
            // Deck, Friedhof & Doktrinen: dezente niedrige Feldtisch-/Munitionskisten-Basis
            var bw = fp.hw * 1.90, bd = fp.hd * 1.90;
            pushP(baseMats, baseCols, fx, fy + 0.007, fz, bw, 0.014, bd, 0, 0.50, 0.41, 0.30);
            pushP(baseMats, baseCols, fx, fy + 0.0145, fz - bd * 0.46, bw * 0.98, 0.004, 0.036, 0, 0.42, 0.34, 0.25);
            pushP(baseMats, baseCols, fx, fy + 0.0145, fz + bd * 0.46, bw * 0.98, 0.004, 0.036, 0, 0.42, 0.34, 0.25);
            [-1, 1].forEach(function (sx) {
              [-1, 1].forEach(function (sz) {
                pushP(trimMats, null, fx + sx * (bw * 0.47), fy + 0.0155, fz + sz * (bd * 0.47), 0.052, 0.004, 0.052, 0);
              });
            });
          }
          // Front-Slots bleiben kleine Grabenbuchten; leere Support-Slots erhalten weiter unten Holzrahmen mit Tarnnetz.
        }

        var baseIM = new THREE.InstancedMesh(plankGeo, baseMat, baseMats.length);
        baseIM.name = 'fieldBase';
        baseIM.castShadow = false;
        baseIM.receiveShadow = true;
        for (var bi3 = 0; bi3 < baseMats.length; bi3++) {
          baseIM.setMatrixAt(bi3, baseMats[bi3]);
          baseIM.setColorAt(bi3, baseCols[bi3]);
        }
        baseIM.instanceMatrix.needsUpdate = true;
        if (baseIM.instanceColor) baseIM.instanceColor.needsUpdate = true;
        worldGroup.add(baseIM);

        if (trimMats.length > 0) {
          var trimIM = new THREE.InstancedMesh(plankGeo, brassTrimMat, trimMats.length);
          trimIM.name = 'fieldBaseTrim';
          trimIM.castShadow = false;
          trimIM.receiveShadow = true;
          for (var ti3 = 0; ti3 < trimMats.length; ti3++) trimIM.setMatrixAt(ti3, trimMats[ti3]);
          trimIM.instanceMatrix.needsUpdate = true;
          worldGroup.add(trimIM);
        }
      })();

      // C) Detaillierte WWII-Feldstellungen (verplankte Gräben, Sandsack-Brüstungen, MG-Nester, Unterstände,
      //    Stacheldraht, Laufstege, Verbindungsgräben, Geschützstellungen, Schützenlöcher & Munitionskisten)
      //    Variiert nach Seite (Spieler/Gegner) und Slot-Terrain (Stadt: Trümmermauer, Wald: Rundholz, Feld: Erde/Sandsack)
      (function buildDetailedFortifications() {
        var isLow = quality === 'low';
        var isHigh = quality === 'high';
        var dummy = new THREE.Object3D();
        var cTmpF = new THREE.Color();

        function slotTypeNear(x, isEnemy) {
          var row = isEnemy ? 1 : 4;
          var best = 'weide', bestD = 999;
          for (var c = 0; c < 9; c++) {
            var sm = slotMeta.grid[row][c];
            var d = Math.abs(x - sm.x);
            if (d < bestD) { bestD = d; best = analysis.types[row][c] || 'weide'; }
          }
          return best;
        }
        function clearFort(x, z, margin) {
          if (inScenerySite(x, z, 0.03)) return false;
          var m = margin == null ? 0.055 : margin;
          for (var i = 0; i < allPads.length; i++) {
            var p = allPads[i];
            if (Math.abs(x - p.cx) < p.hw + m && Math.abs(z - p.cz) < p.hd + m) return false;
          }
          return true;
        }
        function safeFortY(x, z, desiredH) {
          var sh = maxSafePropHeight(x, z, desiredH);
          return Math.max(0.0, sh);
        }

        // 1) Sandsäcke (Brüstungen, MG-Nester, Geschützstellungen, Unterstand-Dächer)
        var bagGeo = Props ? Props.createSandbagGeometry(THREE) : new THREE.BoxGeometry(0.42, 0.14, 0.21);
        var bagMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pbr.jute.albedo,
          normalMap: pbr.jute.normal,
          normalScale: new THREE.Vector2(1.15, 1.15),
          roughnessMap: pbr.jute.roughness,
          roughness: 0.95,
          metalness: 0.01
        });
        disposables.geometries.push(bagGeo);
        disposables.materials.push(bagMat);

        var bagMats = [], bagCols = [], bagMeta = [];
        function addBag(x, z, yOff, yaw, scaleXZ, scaleY, isEnemy, lumaBoost) {
          if (!clearFort(x, z, 0.04)) return;
          var sXZ = (scaleXZ || SANDBAG_SCALE_XZ) * (0.93 + rng() * 0.14);
          var sY  = (scaleY  || SANDBAG_SCALE_Y)  * (0.90 + rng() * 0.18);
          var sh = safeFortY(x, z, yOff + 0.075 * sY);
          if (sh < yOff + 0.012) return;
          var gy = getHeightAt(x, z);
          var rxB = (rng() - 0.5) * 0.05;
          var ryB = yaw + (rng() - 0.5) * 0.09;
          var rzB = (rng() - 0.5) * 0.04;
          var wyB = gy + yOff;
          dummy.position.set(x, wyB, z);
          dummy.rotation.set(rxB, ryB, rzB);
          dummy.scale.set(sXZ, sY, sXZ);
          dummy.updateMatrix();
          var bIdx = bagMats.length;
          bagMats.push(dummy.matrix.clone());
          var lb = (lumaBoost || 0.94) + (rng() - 0.5) * 0.10;
          var br = isEnemy ? lb * 0.80 : lb * 0.90;
          var bg = isEnemy ? lb * 0.77 : lb * 0.81;
          var bb = isEnemy ? lb * 0.66 : lb * 0.61;
          cTmpF.setRGB(br, bg, bb);
          bagCols.push(cTmpF.clone());
          bagMeta.push({
            id: 'bag_' + bIdx,
            pool: 'sandbag',
            idx: bIdx,
            x: x, y: wyB, z: z,
            sx: sXZ, sy: sY, sz: sXZ,
            rx: rxB, ry: ryB, rz: rzB,
            r: br, g: bg, b: bb,
            intact: true,
            ownerObj: null
          });
        }
        function addBagCourseWall(x0, z0, x1, z1, courses, isEnemy, lumaBase) {
          var dx = x1 - x0, dz = z1 - z0;
          var len = Math.hypot(dx, dz);
          if (len < 0.04) return;
          var yaw = -Math.atan2(dz, dx);
          var step = 0.064;
          var nCourses = isLow ? Math.min(2, courses) : courses;
          for (var c = 0; c < nCourses; c++) {
            var stagger = (c % 2 === 1) ? step * 0.5 : 0;
            var count = Math.max(1, Math.floor((len - stagger) / step));
            var yOff = 0.009 + c * 0.0175;
            for (var k = 0; k < count; k++) {
              var t = (stagger + (k + 0.5) * step) / len;
              if (t < 0 || t > 1) continue;
              addBag(x0 + dx * t, z0 + dz * t, yOff, yaw, SANDBAG_SCALE_XZ, SANDBAG_SCALE_Y, isEnemy, (lumaBase || 0.90) + c * 0.07);
            }
          }
        }
        function addBagArc(cx, cz, radX, radZ, a0, a1, courses, isEnemy, lumaBase, flipCos) {
          var arcLen = Math.abs(a1 - a0) * Math.max(radX, radZ);
          var step = 0.064;
          var nCourses = isLow ? Math.min(2, courses) : courses;
          for (var c = 0; c < nCourses; c++) {
            var count = Math.max(3, Math.round(arcLen / step));
            var yOff = 0.009 + c * 0.0175;
            for (var k = 0; k < count; k++) {
              var frac = (k + (c % 2 === 1 ? 0.5 : 0.0)) / Math.max(1, count);
              if (frac > 1.0) continue;
              var ang = a0 + frac * (a1 - a0);
              var bx = cx + Math.sin(ang) * radX;
              var bz = cz + Math.cos(ang) * radZ * (flipCos || 1);
              addBag(bx, bz, yOff, -ang, SANDBAG_SCALE_XZ, SANDBAG_SCALE_Y, isEnemy, (lumaBase || 0.86) + c * 0.07);
            }
          }
        }

        // 2) Verplankungen, Faschinen, Rundholz & Trümmer-Deckungsmauern (InstancedMesh)
        var plankGeo = new THREE.BoxGeometry(1.0, 1.0, 1.0);
        var plankMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pbr.bark.albedo,
          normalMap: pbr.bark.normal,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughnessMap: pbr.bark.roughness,
          roughness: 0.92,
          metalness: 0.02
        });
        var logGeo = new THREE.CylinderGeometry(0.016, 0.018, 1.0, 6);
        logGeo.rotateZ(Math.PI * 0.5);
        var logMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pbr.bark.albedo,
          normalMap: pbr.bark.normal,
          normalScale: new THREE.Vector2(0.95, 0.95),
          roughness: 0.94,
          metalness: 0.01
        });
        var stakeGeo = new THREE.CylinderGeometry(0.006, 0.008, 0.11, 5);
        var stakeMat = new THREE.MeshStandardMaterial({ color: 0x3f3021, roughness: 0.96, metalness: 0.01 });
        disposables.geometries.push(plankGeo, logGeo, stakeGeo);
        disposables.materials.push(plankMat, logMat, stakeMat);

        var revMats = [], revCols = [];
        var logMats = [], logCols = [];
        var stakeMats = [];
        var duckMats = [], duckCols = [];
        var crateMats = [], crateCols = [];
        var wireMats = [];
        var metalMats = [];

        function pushBox(arrM, arrC, x, y, z, sx, sy, sz, ry, r, g, b, rx, rz) {
          dummy.position.set(x, y, z);
          dummy.rotation.set(rx || 0, ry || 0, rz || 0);
          dummy.scale.set(sx, sy, sz);
          dummy.updateMatrix();
          arrM.push(dummy.matrix.clone());
          if (arrC) {
            cTmpF.setRGB(r, g, b);
            arrC.push(cTmpF.clone());
          }
        }

        // --- 0) Modellierte Krater-Meshes für alle Krater-Slots (Trichter + erhabener Erdrand + Klumpen, kein dunkler Schmutzfleck!) ---
        for (var mci = 0; mci < activeCraters.length; mci++) {
          var mcr = activeCraters[mci];
          var safeRim = Math.max(0.018, safeFortY(mcr.x, mcr.z, mcr.rimH) - 0.010);
          var cMeshGrp = createModelledCrater(mcr, rng, safeRim);
          worldGroup.add(cMeshGrp);
        }

        // --- 0b) Modellierte Schützengraben- & Verbindungsgraben-Kanäle (dunkler versenkter Boden, steile Wände, Parados) ---
        var trenchEarthMat = getCraterMaterials().earthMat;
        function buildTrenchRibbon(pts, halfFloorW, lipW, paradosW, frontW, floorDepth, paradosH, frontH) {
          // pts: [{x, z, nx, nz}] where (nx, nz) points toward the REAR (parados/friendly side)
          var nPts = pts.length;
          if (nPts < 2) return;
          // 8 Profil-Stützpunkte quer zum Graben:
          // 0: hinterer Saum, 1: Parados-Krone, 2: hintere Grabenkante, 3: hintere Sohle,
          // 4: vordere Sohle, 5: vordere Grabenkante, 6: vordere Erd-Brüstung, 7: vorderer Saum
          var prof = [
            { off:  paradosW + 0.10, dy: -0.008, col: [0.36, 0.42, 0.25] },
            { off:  paradosW,        dy:  paradosH, col: [0.49, 0.42, 0.31] },
            { off:  lipW,            dy:  0.006, col: [0.25, 0.20, 0.14] },
            { off:  halfFloorW,      dy: -floorDepth, col: [0.085, 0.070, 0.055] },
            { off: -halfFloorW,      dy: -floorDepth, col: [0.085, 0.070, 0.055] },
            { off: -lipW,            dy:  0.010, col: [0.27, 0.22, 0.15] },
            { off: -frontW,          dy:  frontH, col: [0.47, 0.40, 0.30] },
            { off: -frontW - 0.10,   dy: -0.008, col: [0.36, 0.42, 0.25] }
          ];
          var pLen = prof.length;
          var posArr = [], uvArr = [], colArr = [], idxArr = [];
          for (var i = 0; i < nPts; i++) {
            var pt = pts[i];
            var refY = (getHeightAt(pt.x + pt.nx * (paradosW + 0.14), pt.z + pt.nz * (paradosW + 0.14)) +
                        getHeightAt(pt.x - pt.nx * (frontW + 0.14), pt.z - pt.nz * (frontW + 0.14))) * 0.5;
            for (var j = 0; j < pLen; j++) {
              var pr = prof[j];
              var vx = pt.x + pt.nx * pr.off;
              var vz = pt.z + pt.nz * pr.off;
              var vy;
              if (j === 0 || j === pLen - 1) {
                vy = getHeightAt(vx, vz) - 0.008;
              } else if (j === 3 || j === 4) {
                vy = refY + pr.dy;
              } else {
                var capY = pr.dy > 0 ? Math.min(pr.dy, Math.max(0.0, safeFortY(vx, vz, pr.dy) - 0.008)) : pr.dy;
                vy = refY + capY;
              }
              posArr.push(vx, vy, vz);
              uvArr.push(i * 0.35, j * 0.35);
              colArr.push(pr.col[0], pr.col[1], pr.col[2]);
            }
          }
          var dpx = pts[1].x - pts[0].x, dpz = pts[1].z - pts[0].z;
          // prof[1].off - prof[0].off ist negativ; (b-a) = (-nx, -nz), (c-a) = (dpx, dpz)
          // y-Komponente von (c-a) x (b-a) = dpz*(-nx) - dpx*(-nz) = dpx*nz - dpz*nx
          var flipWind = (dpx * pts[0].nz - dpz * pts[0].nx) < 0;
          for (var i2 = 0; i2 < nPts - 1; i2++) {
            for (var j2 = 0; j2 < pLen - 1; j2++) {
              var a = i2 * pLen + j2;
              var b = a + 1;
              var c = (i2 + 1) * pLen + j2;
              var d = c + 1;
              if (flipWind) idxArr.push(a, b, c, b, d, c);
              else idxArr.push(a, c, b, b, c, d);
            }
          }
          var tGeo = new THREE.BufferGeometry();
          tGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
          tGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
          tGeo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
          tGeo.setIndex(idxArr);
          tGeo.computeVertexNormals();
          disposables.geometries.push(tGeo);
          var tMesh = new THREE.Mesh(tGeo, trenchEarthMat);
          tMesh.name = 'trenchChannel';
          tMesh.receiveShadow = true;
          tMesh.castShadow = false;
          worldGroup.add(tMesh);
        }

        // Front-Zickzack-Grabenkanäle (6 Abschnitte) + Verbindungsgraben-Kanäle (4 Gassen)
        [false, true].forEach(function (isEnemy) {
          var sgn = isEnemy ? -1 : 1;
          SECTION_X.forEach(function (sx) {
            var pts = [];
            var steps = 26;
            for (var ti = 0; ti <= steps; ti++) {
              var px = sx + ((ti / steps) - 0.5) * 2.86;
              var pz = frontTrenchZ(px, isEnemy);
              var dzdx = (frontTrenchZ(px + 0.02, isEnemy) - frontTrenchZ(px - 0.02, isEnemy)) / 0.04;
              var len = Math.hypot(dzdx, 1.0);
              var nx = (-dzdx / len) * sgn;
              var nz = (1.0 / len) * sgn;
              pts.push({ x: px, z: pz, nx: nx, nz: nz });
            }
            buildTrenchRibbon(pts, 0.072, 0.098, 0.165, 0.160, 0.135, 0.026, 0.020);
          });
          [-1.825, 1.825].forEach(function (cx) {
            var z0 = isEnemy ? -1.72 : 1.24;
            var z1 = isEnemy ? -3.48 : 2.80;
            var cPts = [];
            for (var ci = 0; ci <= 12; ci++) {
              var cz = z0 + (z1 - z0) * (ci / 12);
              cPts.push({ x: cx, z: cz, nx: 1, nz: 0 });
            }
            buildTrenchRibbon(cPts, 0.062, 0.086, 0.145, 0.145, 0.120, 0.018, 0.018);
          });
        });

        // --- 0c) Flache kartenformatige Holzrahmen mit Tarnnetz auf leeren Support-Slots.
        //     Alles bleibt unter dem Kartenboden (+0.040); der Boden darunter ist normales Gelände.
        (function buildSupportCamoFrames() {
          if (!supportAssets || supportAssets.quality !== quality) {
            var tr = mulberry32(194403);
            function canvasTex(w, h, draw) {
              if (typeof document === 'undefined' || !document.createElement) return null;
              var c = document.createElement('canvas');
              c.width = w; c.height = h;
              var ctx = c.getContext ? c.getContext('2d') : null;
              if (!ctx) return null;
              draw(ctx, w, h);
              var t = new THREE.CanvasTexture(c);
              t.wrapS = t.wrapT = THREE.RepeatWrapping;
              if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
              t.anisotropy = maxAniso;
              disposables.textures.push(t);
              return t;
            }
            var woodTex = canvasTex(512, 128, function (ctx, w, h) {
              ctx.fillStyle = '#c9ad84';
              ctx.fillRect(0, 0, w, h);
              for (var i = 0; i < 150; i++) {
                var y = tr() * h;
                var light = tr() > 0.52;
                ctx.strokeStyle = light ? 'rgba(211,190,153,0.32)' : 'rgba(65,49,33,0.30)';
                ctx.lineWidth = 0.6 + tr() * 2.2;
                ctx.beginPath();
                ctx.moveTo(0, y);
                for (var x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.018 + i) * 2.0 + Math.sin(x * 0.051 + i * 0.7) * 0.8);
                ctx.stroke();
              }
              for (var k = 0; k < 5; k++) {
                var kx = 40 + tr() * (w - 80), ky = 15 + tr() * (h - 30);
                ctx.strokeStyle = 'rgba(69,51,34,0.42)';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.ellipse(kx, ky, 12 + tr() * 10, 4 + tr() * 3, 0, 0, Math.PI * 2); ctx.stroke();
              }
            });
            var netTex = canvasTex(1024, 1024, function (ctx, w, h) {
              var img = ctx.createImageData(w, h);
              // Feines geknotetes Tarnnetz: 16 Maschen je Kachel, duenne gedrehte Kordeln, Knoten an den Kreuzungen
              var cells = 16;
              var px = w / cells;
              function segDist(qx, qy, ax, ay, bx, by) {
                var vx = bx - ax, vy = by - ay;
                var t = ((qx - ax) * vx + (qy - ay) * vy) / (vx * vx + vy * vy);
                t = Math.max(0, Math.min(1, t));
                var dx = qx - (ax + vx * t), dy = qy - (ay + vy * t);
                return Math.sqrt(dx * dx + dy * dy);
              }
              for (var y = 0; y < h; y++) {
                for (var x = 0; x < w; x++) {
                  var qx = x + 0.5, qy = y + 0.5;
                  var cx = Math.floor(qx / px), cy = Math.floor(qy / px);
                  var best = 1e9, along = 0, which = 0;
                  for (var oy = -1; oy <= 1; oy++) {
                    for (var ox = -1; ox <= 1; ox++) {
                      var gx = cx + ox, gy = cy + oy;
                      var kx = gx * px, ky = gy * px;
                      // zwei Diagonalen je Zelle: Knoten -> rechte/untere Nachbarn
                      var d1 = segDist(qx, qy, kx, ky, kx + px, ky + px);
                      var d2 = segDist(qx, qy, kx + px, ky, kx, ky + px);
                      if (d1 < best) { best = d1; which = 1; along = (qx - kx + qy - ky); }
                      if (d2 < best) { best = d2; which = 2; along = (qx - kx - (qy - ky)); }
                    }
                  }
                  var knotD = 1e9;
                  for (var oy2 = -1; oy2 <= 1; oy2++) {
                    for (var ox2 = -1; ox2 <= 1; ox2++) {
                      var ddx = qx - (cx + ox2) * px, ddy = qy - (cy + oy2) * px;
                      knotD = Math.min(knotD, Math.sqrt(ddx * ddx + ddy * ddy));
                    }
                  }
                  var halfW = 1.55;
                  var knot = knotD < 3.1;
                  var cover = knot ? Math.min(1, (3.1 - knotD) + 0.5) : Math.min(1, (halfW - best) + 0.5);
                  var o = (y * w + x) * 4;
                  var twist = 0.86 + 0.14 * Math.sin(along * 1.35 + which);
                  var shade = (0.80 + 0.20 * Math.max(0, 1 - best / halfW)) * twist;
                  if (knot) shade = 0.98 + 0.08 * Math.max(0, 1 - knotD / 3.1);
                  shade *= 0.94 + (tr() - 0.5) * 0.12;
                  img.data[o] = Math.min(255, 176 * shade);
                  img.data[o + 1] = Math.min(255, 166 * shade);
                  img.data[o + 2] = Math.min(255, 118 * shade);
                  img.data[o + 3] = Math.round(255 * Math.max(0, Math.min(1, cover)));
                }
              }
              ctx.putImageData(img, 0, 0);
            });
            if (netTex) {
              netTex.generateMipmaps = true;
              netTex.minFilter = THREE.LinearMipmapLinearFilter;
              netTex.magFilter = THREE.LinearFilter;
            }

            var woodMat = new THREE.MeshStandardMaterial({
              map: woodTex || pbr.bark.albedo, color: 0xffffff, vertexColors: true,
              roughness: 0.91, metalness: 0, envMapIntensity: 0.03
            });
            var netMat = new THREE.MeshStandardMaterial({
              map: null, color: 0xffffff, vertexColors: true,
              alphaTest: 0.01, transparent: false, side: THREE.DoubleSide,
              roughness: 0.96, metalness: 0, envMapIntensity: 0
            });
            var netDepth = new THREE.MeshDepthMaterial({
              depthPacking: THREE.RGBADepthPacking, map: null, alphaTest: 0, side: THREE.DoubleSide
            });
            // Atlas 4x2: Jutestreifen (ausgefranste Raender) und geschnittene Blatt-/Stoffstuecke
            var scrimTex = canvasTex(512, 256, function (ctx, w, h) {
              var img = ctx.createImageData(w, h);
              var cw = w / 4, ch = h / 2;
              for (var y = 0; y < h; y++) {
                for (var x = 0; x < w; x++) {
                  var cell = Math.floor(x / cw) + 4 * Math.floor(y / ch);
                  var u = ((x % cw) + 0.5) / cw, v = ((y % ch) + 0.5) / ch;
                  var uu = u * 2 - 1, vv = v * 2 - 1;
                  var inside = 0;
                  var kind = cell % 4;
                  if (kind === 0 || kind === 3) {
                    // Streifen mit ausgefransten Enden und leicht gewellten Kanten
                    var fray = 0.95 - 0.10 * Math.abs(Math.sin(vv * 17.0 + cell)) * (Math.abs(uu) > 0.7 ? 1 : 0);
                    var edge = 0.78 + 0.08 * Math.sin(uu * 9.0 + cell * 2.0) + 0.05 * Math.sin(uu * 23.0);
                    inside = (Math.abs(uu) < fray && Math.abs(vv) < edge) ? 1 : 0;
                    if (Math.abs(uu) > 0.78 && Math.abs(uu) < fray && ((Math.floor(vv * 14 + 20) + cell) % 3 === 0)) inside = 0;
                  } else if (kind === 1) {
                    // Blattform
                    var lf = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(uu), 3.0)), 0.48) * 0.91;
                    lf *= 1 - 0.08 * Math.abs(Math.sin(uu * 11.0));
                    inside = Math.abs(vv) < lf ? 1 : 0;
                  } else {
                    // unregelmaessiges Stoffstueck
                    var rr2 = Math.pow(Math.pow(Math.abs(uu), 3.0) + Math.pow(Math.abs(vv), 3.0), 1.0 / 3.0);
                    var lim = 0.82 + 0.09 * Math.sin(Math.atan2(vv, uu) * 5.0 + cell) + 0.05 * Math.sin(Math.atan2(vv, uu) * 9.0);
                    inside = rr2 < lim ? 1 : 0;
                  }
                  var o = (y * w + x) * 4;
                  var weave = 0.90 + 0.10 * (((Math.floor(x / 2) + Math.floor(y / 2)) % 2) ? 1 : 0);
                  var shade2 = weave * (0.94 + (tr() - 0.5) * 0.10);
                  if (kind === 1 && Math.abs(vv) < 0.05) shade2 *= 1.12;
                  img.data[o] = Math.min(255, 255 * shade2);
                  img.data[o + 1] = Math.min(255, 255 * shade2);
                  img.data[o + 2] = Math.min(255, 255 * shade2);
                  img.data[o + 3] = inside ? 255 : 0;
                }
              }
              ctx.putImageData(img, 0, 0);
            });
            if (scrimTex) {
              scrimTex.wrapS = scrimTex.wrapT = THREE.ClampToEdgeWrapping;
              scrimTex.generateMipmaps = true;
              scrimTex.minFilter = THREE.LinearMipmapLinearFilter;
            }

            var scrimMat = new THREE.MeshStandardMaterial({
              map: scrimTex, color: 0xffffff, vertexColors: true,
              alphaTest: 0.50, transparent: false, alphaToCoverage: false,
              polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
              side: THREE.DoubleSide, roughness: 0.98, metalness: 0, envMapIntensity: 0
            });
            var scrimDepth = new THREE.MeshDepthMaterial({
              depthPacking: THREE.RGBADepthPacking, map: scrimTex, alphaTest: 0.50, side: THREE.DoubleSide
            });
            var sceneryPropMat = new THREE.MeshStandardMaterial({
              color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0,
              side: THREE.DoubleSide, envMapIntensity: 0.03
            });
            disposables.materials.push(woodMat, netMat, netDepth, scrimMat, scrimDepth, sceneryPropMat);

            function buf() { return { v: [], uv: [], c: [] }; }
            function col(hex, mul) {
              var c = new THREE.Color(hex);
              var m = mul == null ? 1 : mul;
              return [c.r * m, c.g * m, c.b * m];
            }
            function tri(o, a, b, c, ua, ub, uc, cc) {
              [a, b, c].forEach(function (p, i) {
                var uv = [ua, ub, uc][i];
                o.v.push(p[0], p[1], p[2]);
                o.uv.push(uv[0], uv[1]);
                o.c.push(cc[0], cc[1], cc[2]);
              });
            }
            // Viereck mit Gegenuhrzeig-Umlauf von der gewünschten Außenseite gesehen
            function quad(o, a, b, c, d, cc, uv) {
              uv = uv || [[0, 0], [0, 1], [1, 1], [1, 0]];
              tri(o, a, b, c, uv[0], uv[1], uv[2], cc);
              tri(o, a, c, d, uv[0], uv[2], uv[3], cc);
            }
            function beam(o, x, z, length, width, y0, y1, ang, cc, taperTop) {
              var cs = Math.cos(ang), sn = Math.sin(ang);
              function p(l, w, y, top) {
                var t = top && taperTop ? taperTop : 1;
                l *= t; w *= t;
                return [x + l * cs - w * sn, y, z + l * sn + w * cs];
              }
              var L = length / 2, W = width / 2;
              var b0 = p(-L, -W, y0), b1 = p(-L, W, y0), b2 = p(L, W, y0), b3 = p(L, -W, y0);
              var t0 = p(-L, -W, y1, true), t1 = p(-L, W, y1, true), t2 = p(L, W, y1, true), t3 = p(L, -W, y1, true);
              var U = Math.max(0.25, length / 1.1);
              quad(o, t0, t1, t2, t3, cc, [[0, 0], [0, 1], [U, 1], [U, 0]]);
              var side = [cc[0] * 0.78, cc[1] * 0.78, cc[2] * 0.78];
              quad(o, b0, t0, t3, b3, side, [[0, 0], [0, 0.25], [U, 0.25], [U, 0]]);
              quad(o, b1, b2, t2, t1, side, [[0, 0], [U, 0], [U, 0.25], [0, 0.25]]);
              quad(o, b0, b1, t1, t0, side, [[0, 0], [0.1, 0], [0.1, 0.25], [0, 0.25]]);
              quad(o, b3, t3, t2, b2, side, [[0, 0], [0, 0.25], [0.1, 0.25], [0.1, 0]]);
            }
            function finish(o) {
              var g = new THREE.BufferGeometry();
              g.setAttribute('position', new THREE.Float32BufferAttribute(o.v, 3));
              g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
              g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
              g.computeVertexNormals();
              g.computeBoundingSphere();
              disposables.geometries.push(g);
              return g;
            }

            var L = opts.layout || DEFAULT_LAYOUT;
            var hw = (L.cardW || 0.90) * 0.5;
            var hd = (L.cardH || 1.26) * 0.5;
            var bw = 0.72 * SCALE_M; // Rand aus zwei nebeneinanderliegenden Bohlen (je 36 cm)

            var woodColors = [0xfff3df, 0xe9dfcc, 0xd8ccb8, 0xf4e6cc, 0xcfc8b8];
            function makeVariant(vi) {
              var rr = mulberry32(7710 + vi * 101);
              var wood = buf(), net = buf(), scrim = buf();
              function wc() { return col(woodColors[Math.floor(rr() * woodColors.length)], 0.92 + rr() * 0.16); }

              // Lange Seitenbalken, jeweils aus zwei gestoßenen Hölzern
              [-1, 1].forEach(function (sx) {
                var split = (rr() - 0.5) * 0.24;
                var z0 = -hd, z1 = hd;
                [[z0, split - 0.002], [split + 0.002, z1]].forEach(function (seg) {
                  var len = seg[1] - seg[0];
                  for (var pl = 0; pl < 2; pl++) {
                    var pw = bw / 2;
                    beam(wood, sx * (hw - pw * (pl + 0.5)), (seg[0] + seg[1]) / 2, len, pw - 0.0018,
                      0.001, 0.015 + rr() * 0.0015, Math.PI / 2, wc());
                  }
                });
              });
              // Kurze Stirnbalken zwischen den Längsbalken
              [-1, 1].forEach(function (sz) {
                for (var pl2 = 0; pl2 < 2; pl2++) {
                  var pw2 = bw / 2;
                  beam(wood, 0, sz * (hd - pw2 * (pl2 + 0.5)), hw * 2 - bw * 2, pw2 - 0.0018, 0.001, 0.0155, 0, wc());
                }
              });
              var nx = 0.48, nz = 0.29;
              function netY(x, z) {
                var u = Math.max(-1, Math.min(1, x / nx));
                var v = Math.max(-1, Math.min(1, z / nz));
                var sag = Math.cos(u * Math.PI / 2) * Math.cos(v * Math.PI / 2);
                return 0.0170 - sag * 0.0080;
              }
              // Physik-Raster: high 16x10, medium 11x7, low statisch (nur Vertex-Shader-Wiegen)
              var clothOn = quality !== 'low';
              var gx = quality === 'high' ? 10 : (quality === 'medium' ? 7 : 10);
              var gz = quality === 'high' ? 16 : (quality === 'medium' ? 11 : 14);
              var tile = 0.085; // Kachel 1.53 m, 16 Maschen -> Maschenweite ca. 9.5 cm
              function np(i, j) {
                var x = -nx + (2 * nx) * i / gx;
                var z = -nz + (2 * nz) * j / gz;
                return [x, netY(x, z), z];
              }
              function nuv(q) { return [(q[0] + nx) / tile, (q[2] + nz) / tile]; }
              var netPos = [], netUv = [], netCol = [], netIdx = [];
              var tone = mulberry32(3301 + vi * 17);
              for (var j = 0; j <= gz; j++) {
                for (var i = 0; i <= gx; i++) {
                  var q = np(i, j);
                  netPos.push(q[0], q[1], q[2]);
                  var uv = nuv(q);
                  netUv.push(uv[0], uv[1]);
                  var tv = 0.90 + tone() * 0.16;
                  netCol.push(tv, tv * (0.99 + tone() * 0.02), tv * 0.97);
                }
              }
              var stride = gx + 1;
              for (var ci2 = 0; ci2 < gx; ci2++) {
                for (var cj = 0; cj < gz; cj++) {
                  var a0 = ci2 + cj * stride, b0 = a0 + stride, c0 = b0 + 1, d0 = a0 + 1;
                  netIdx.push(a0, b0, c0, a0, c0, d0);
                }
              }

              // Dichte, ueberlappende Garnierung in zusammenhaengenden Tarnflecken.
              var palette = [0x3e4b26, 0x6b7b43, 0x7d5838, 0xb39e6b, 0x292b20];
              var strips = [];
              function camoHash(i, j, salt) {
                var h = Math.sin(i * 127.1 + j * 311.7 + salt * 74.7 + vi * 19.19) * 43758.5453;
                return h - Math.floor(h);
              }
              function camoNoise(x, z, salt) {
                var i = Math.floor(x), j = Math.floor(z);
                var fx = x - i, fz = z - j;
                fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
                var a0 = camoHash(i, j, salt), a1 = camoHash(i + 1, j, salt);
                var b0 = camoHash(i, j + 1, salt), b1 = camoHash(i + 1, j + 1, salt);
                return (a0 + (a1 - a0) * fx) * (1 - fz) + (b0 + (b1 - b0) * fx) * fz;
              }
              var cols3 = quality === 'low' ? 22 : (quality === 'medium' ? 27 : 32);
              var rows3 = quality === 'low' ? 13 : (quality === 'medium' ? 16 : 19);
              var size3 = quality === 'low' ? 1.40 : (quality === 'medium' ? 1.18 : 1.0);
              for (var layer3 = 0; layer3 < 1; layer3++) {
                for (var gz3 = 0; gz3 < rows3; gz3++) {
                  for (var gx3 = 0; gx3 < cols3; gx3++) {
                    var sx3 = -nx + 0.014 + (2 * nx - 0.028) * (gx3 + 0.12 + rr() * 0.76) / cols3;
                    var sz3 = -nz + 0.014 + (2 * nz - 0.028) * (gz3 + 0.12 + rr() * 0.76) / rows3;
                    var warp = camoNoise(sx3 * 5.0 + 3.1, sz3 * 5.0 + 1.7, 7) - 0.5;
                    var qx3 = sx3 * 4.3 + warp * 0.85, qz3 = sz3 * 3.5 - warp * 0.65;
                    var gapN = camoNoise(sx3 * 9.0 + 2.0, sz3 * 9.0 + 4.0, 11);
                    var edgeDist = Math.min(nx - Math.abs(sx3), nz - Math.abs(sz3));
                    var keep = 1.0;
                    if (gapN < 0.30) keep = 0.22;
                    else if (gapN < 0.36) keep = 0.65;

                    if (rr() > keep) continue;

                    var scores = [
                      camoNoise(qx3 + 1.3, qz3 + 2.1, 1) + 0.015,
                      camoNoise(qx3 + 7.7, qz3 + 0.4, 2) + 0.025,
                      camoNoise(qx3 + 3.9, qz3 + 8.3, 3) + 0.010,
                      camoNoise(qx3 + 9.2, qz3 + 6.8, 4) - 0.015,
                      camoNoise(qx3 + 5.4, qz3 + 4.6, 5) - 0.145
                    ];
                    var ci3 = 0;
                    for (var pc3 = 1; pc3 < scores.length; pc3++) if (scores[pc3] > scores[ci3]) ci3 = pc3;
                    var rType = rr();
                    var hang = false;
                    var twisted = !hang && rType < 0.15;
                    var len2 = (0.052 + rr() * 0.050) * size3;
                    var wid2 = (0.034 + rr() * 0.034) * size3;
                    if (rType > 0.88) { len2 *= 1.25; wid2 *= 0.65; }
                    var kind2 = Math.floor(rr() * 4);
                    var cellId = kind2 + (rr() < 0.5 ? 0 : 4);
                    var flow = camoNoise(sx3 * 3.0, sz3 * 3.0, 9) * Math.PI;
                    var ang3 = flow + (rr() - 0.5) * 2.2;
                    if (gapN < 0.36) { len2 *= 0.76; wid2 *= 0.76; }
                    strips.push({
                      x: sx3, z: sz3,
                      ang: ang3,
                      len: len2, wid: wid2, hang: hang, twisted: twisted,
                      cell: cellId,
                      flip: rr() < 0.5,
                      phase: rr() * 6.283,
                      layer: rr() * 0.0018,
                      twist: rr() < 0.5 ? -1 : 1,
                      col: col(palette[ci3], 0.93 + rr() * 0.13)
                    });
                  }
                }
              }
              strips.sort(function (a3, b3) { return a3.layer - b3.layer; });
              return {
                wood: finish(wood),
                gx: gx, gz: gz, nx: nx, nz: nz, cloth: clothOn,
                netPos: netPos, netUv: netUv, netCol: netCol, netIdx: netIdx,
                strips: strips
              };
            }
            var tentMats = {};
            ['olive','grey','brown','splinter'].forEach(function(fabric) {
              var size = quality === 'low' ? 256 : 512;
              var tex = canvasTex(size, size / 2, function(ctx,w,h) { drawTentCanvas(ctx,w,h,fabric); });
              var fallback = {olive:0x5b6339,grey:0x707467,brown:0x8b6c49,splinter:0x77784b};
              var mat = new THREE.MeshStandardMaterial({
                map:tex,color:tex?0xffffff:fallback[fabric],vertexColors:true,
                side:THREE.DoubleSide,roughness:.97,metalness:0,envMapIntensity:0
              });
              tex && (function(){tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;})();
              tentMats[fabric]=mat;
              disposables.materials.push(mat);
            });
            var ropeMat = new THREE.MeshStandardMaterial({
              color:0xd8c9a4,roughness:1,metalness:0,side:THREE.DoubleSide,envMapIntensity:0
            });
            disposables.materials.push(ropeMat);

            supportAssets = {
              tentMats: tentMats, ropeMat: ropeMat, tents: {},
              woodMat: woodMat, netMat: netMat, netDepth: netDepth, scrimMat: scrimMat, scrimDepth: scrimDepth, sceneryPropMat: sceneryPropMat,
              quality: quality,
              variants: [makeVariant(0), makeVariant(1), makeVariant(2)]
            };
          }

          var A = supportAssets;
          var n = 0;
          allPads.forEach(function (p) {
            if (!p.isSupport) return;
            var V = A.variants[(n + Math.abs(currentConfig.seed || 0)) % A.variants.length];
            n++;
            var group = new THREE.Group();
            group.name = 'supportCamoPosition';
            group.position.set(p.cx, p.padY, p.cz);
            group.userData.slotKey = p.key;
            var frame = new THREE.Mesh(V.wood, A.woodMat);
            frame.name = 'supportCamoFrame';
            frame.castShadow = false;
            frame.receiveShadow = true;
            group.add(frame);
            worldGroup.add(group);
            supportFrames.push({ pad: p, frame: frame, group: group });
          });

          scenerySites.forEach(function (site, siteIndex) {
            buildTentSite(A, site, siteIndex);
          });
          applySupportOccupancy();
        })();

        // --- A) Front-Zickzack-Schützengräben (beide Seiten, alle 3 Abschnitte) mit terrainabhängiger Befestigung ---
        var frontSpecs = [
          { isEnemy: false, trenchZ: 1.16, bermZ: 1.02, wireZ: 0.93, backZ: 1.28, sign: 1 },
          { isEnemy: true,  trenchZ: -1.64, bermZ: -1.50, wireZ: -1.41, backZ: -1.76, sign: -1 }
        ];
        frontSpecs.forEach(function (fs) {
          var woodR = fs.isEnemy ? 0.44 : 0.56, woodG = fs.isEnemy ? 0.37 : 0.45, woodB = fs.isEnemy ? 0.28 : 0.31;
          SECTION_X.forEach(function (sx) {
            var segs = 13;
            for (var si = 0; si < segs; si++) {
              var frac = (si / (segs - 1)) - 0.5;
              var px = sx + frac * 2.68;
              var st = slotTypeNear(px, fs.isEnemy);
              var tZ = frontTrenchZ(px, fs.isEnemy);
              var dzdxT = (frontTrenchZ(px + 0.03, fs.isEnemy) - frontTrenchZ(px - 0.03, fs.isEnemy)) / 0.06;
              var tYaw = -Math.atan2(dzdxT, 1.0);
              var bZ = tZ - 0.122 * fs.sign;
              var wZ = tZ - 0.195 * fs.sign;
              var refGroundY = (getHeightAt(px, tZ + 0.26 * fs.sign) + getHeightAt(px, tZ - 0.26 * fs.sign)) * 0.5;
              var ty = refGroundY - 0.135;

              if (clearFort(px, tZ + 0.045 * fs.sign, 0.02)) {
                var wallTopMax = Math.min(refGroundY + 0.012, getHeightAt(px, tZ) + safeFortY(px, tZ, 0.15));
                var revH = Math.max(0.045, Math.min(0.135, wallTopMax - ty));
                if (st === 'wald') {
                  pushBox(logMats, logCols, px, ty + 0.036, tZ - 0.078 * fs.sign, 0.23, 0.90, 0.90, tYaw, woodR * 0.85, woodG * 0.78, woodB * 0.68);
                  pushBox(logMats, logCols, px, ty + 0.084, tZ - 0.078 * fs.sign, 0.23, 0.90, 0.90, tYaw, woodR * 0.98, woodG * 0.90, woodB * 0.76);
                  pushBox(logMats, logCols, px, ty + 0.055, tZ + 0.078 * fs.sign, 0.23, 0.86, 0.86, tYaw, woodR * 0.80, woodG * 0.74, woodB * 0.65);
                } else {
                  pushBox(revMats, revCols, px, ty + revH * 0.50, tZ - 0.078 * fs.sign, 0.23, revH, 0.014, tYaw, woodR * 0.92, woodG * 0.88, woodB * 0.82);
                  pushBox(revMats, revCols, px, ty + revH * 0.48, tZ + 0.078 * fs.sign, 0.23, revH * 0.94, 0.014, tYaw, woodR * 0.82, woodG * 0.78, woodB * 0.74);
                }
                if (si % 2 === 0 && clearFort(px - 0.08, tZ - 0.078 * fs.sign, 0.02)) {
                  dummy.position.set(px - 0.08, ty + revH * 0.52, tZ - 0.078 * fs.sign);
                  dummy.rotation.set(0, 0, (rng() - 0.5) * 0.05);
                  dummy.scale.set(1, 0.92, 1);
                  stakeMats.push(dummy.matrix.clone());
                }
              }

              if (!isLow && clearFort(px, tZ, 0.02)) {
                pushBox(duckMats, duckCols, px, ty + 0.008, tZ, 0.21, 0.008, 0.095, tYaw, woodR * 0.58, woodG * 0.54, woodB * 0.46);
              }

              var segX0 = px - 0.112, segX1 = px + 0.112;
              var segZ0 = frontTrenchZ(segX0, fs.isEnemy) - 0.122 * fs.sign;
              var segZ1 = frontTrenchZ(segX1, fs.isEnemy) - 0.122 * fs.sign;
              if (st === 'stadt') {
                if (clearFort(px, bZ, 0.025)) {
                  var wallH = Math.min(0.058 + (si % 3) * 0.008, safeFortY(px, bZ, 0.075) * 0.85);
                  if (wallH > 0.022) {
                    var by = getHeightAt(px, bZ);
                    var isBrick = (si + (fs.isEnemy ? 1 : 0)) % 3 === 0;
                    pushBox(revMats, revCols, px, by + wallH * 0.5, bZ, 0.21, wallH, 0.042, tYaw,
                      isBrick ? 0.58 : 0.54, isBrick ? 0.39 : 0.51, isBrick ? 0.30 : 0.46);
                  }
                }
                if (si % 2 === 0) addBagCourseWall(segX0, segZ0, segX1, segZ1, 2, fs.isEnemy, 0.92);
              } else if (st === 'wald') {
                if (clearFort(px, bZ, 0.025)) {
                  var byW = getHeightAt(px, bZ);
                  var logSafe = safeFortY(px, bZ, 0.075);
                  if (logSafe > 0.028) {
                    pushBox(logMats, logCols, px, byW + 0.018, bZ, 0.23, 0.95, 0.95, tYaw, 0.42, 0.33, 0.23);
                    if (logSafe > 0.052 && si % 2 === 0) {
                      pushBox(logMats, logCols, px, byW + 0.042, bZ + 0.008 * fs.sign, 0.21, 0.90, 0.90, tYaw, 0.48, 0.38, 0.27);
                    }
                  }
                }
                if (si % 2 === 1) addBagCourseWall(segX0, segZ0, segX1, segZ1, 2, fs.isEnemy, 0.90);
              } else {
                addBagCourseWall(segX0, segZ0, segX1, segZ1, isHigh ? 3 : 2, fs.isEnemy, 0.88);
              }

              if (!isLow && st !== 'stadt' && si % 2 === 0 && clearFort(px, wZ, 0.015)) {
                var wy = getHeightAt(px, wZ);
                var wSafe = safeFortY(px, wZ, 0.072);
                if (wSafe > 0.032) {
                  var pH = Math.min(0.060, wSafe * 0.90);
                  pushBox(revMats, revCols, px, wy + pH * 0.42, wZ, 0.008, pH, 0.008, 0, 0.36, 0.29, 0.21, 0.45, 0.32);
                  pushBox(revMats, revCols, px, wy + pH * 0.42, wZ, 0.008, pH, 0.008, 0, 0.36, 0.29, 0.21, -0.45, -0.32);
                  if (si < segs - 2) {
                    pushBox(wireMats, null, px + 0.22, wy + pH * 0.56, wZ, 0.44, 0.004, 0.004, (rng() - 0.5) * 0.05);
                    pushBox(wireMats, null, px + 0.22, wy + pH * 0.30, wZ + 0.012, 0.44, 0.004, 0.004, (rng() - 0.5) * 0.06);
                  }
                }
              }
            }
          });

          // --- B) Verbindungsgräben (Communication Trenches) in den Abschnitts-Gassen (x = ±1.825) ---
          [-1.825, 1.825].forEach(function (cx) {
            var zStart = fs.isEnemy ? -1.78 : 1.30;
            var zEnd   = fs.isEnemy ? -3.42 : 2.74;
            var steps  = 7;
            for (var ci = 0; ci < steps; ci++) {
              var cz = zStart + (zEnd - zStart) * (ci / (steps - 1));
              if (!clearFort(cx, cz, 0.04)) continue;
              var cRefY = (getHeightAt(cx + 0.24, cz) + getHeightAt(cx - 0.24, cz)) * 0.5;
              var cty = cRefY - 0.120;
              var cSafe = safeFortY(cx, cz, 0.075);
              if (cSafe < 0.025) continue;
              pushBox(revMats, revCols, cx - 0.068, cty + 0.060, cz, 0.013, 0.118, 0.22, 0, woodR * 0.90, woodG * 0.86, woodB * 0.80);
              pushBox(revMats, revCols, cx + 0.068, cty + 0.060, cz, 0.013, 0.118, 0.22, 0, woodR * 0.82, woodG * 0.78, woodB * 0.74);
              if (!isLow) {
                pushBox(duckMats, duckCols, cx, cty + 0.008, cz, 0.088, 0.008, 0.20, (rng() - 0.5) * 0.04, woodR * 0.58, woodG * 0.54, woodB * 0.46);
              }
            }

            var mgZ = fs.isEnemy ? -1.46 : 1.00;
            if (clearFort(cx, mgZ, 0.04)) {
              addBagArc(cx, mgZ, 0.15, 0.11, -Math.PI * 0.76, Math.PI * 0.76, isHigh ? 3 : 2, fs.isEnemy, 0.86, -fs.sign);
              if (!isLow && safeFortY(cx, mgZ, 0.075) > 0.045) {
                var my = getHeightAt(cx, mgZ);
                pushBox(metalMats, null, cx, my + 0.036, mgZ - 0.02 * fs.sign, 0.011, 0.011, 0.085, 0);
                pushBox(metalMats, null, cx, my + 0.020, mgZ + 0.01 * fs.sign, 0.008, 0.036, 0.008, 0);
              }
            }

            var dugZ = fs.isEnemy ? -1.86 : 1.38;
            if (!isLow && clearFort(cx + 0.24, dugZ, 0.04)) {
              var dxD = cx + (cx < 0 ? -0.18 : 0.18);
              var dyD = getHeightAt(dxD, dugZ);
              var dSafe = safeFortY(dxD, dugZ, 0.095);
              if (dSafe > 0.055) {
                var dh = Math.min(0.082, dSafe * 0.86);
                pushBox(revMats, revCols, dxD, dyD + dh * 0.44, dugZ, 0.095, dh * 0.84, 0.070, 0, 0.06, 0.05, 0.04);
                pushBox(revMats, revCols, dxD - 0.058, dyD + dh * 0.48, dugZ - 0.03 * fs.sign, 0.018, dh, 0.022, 0, woodR * 1.05, woodG * 1.0, woodB * 0.92);
                pushBox(revMats, revCols, dxD + 0.058, dyD + dh * 0.48, dugZ - 0.03 * fs.sign, 0.018, dh, 0.022, 0, woodR * 1.05, woodG * 1.0, woodB * 0.92);
                pushBox(revMats, revCols, dxD, dyD + dh + 0.008, dugZ - 0.02 * fs.sign, 0.145, 0.018, 0.085, 0, woodR * 1.15, woodG * 1.08, woodB * 0.95);
                addBag(dxD - 0.035, dugZ, dh + 0.016, 0.08, SANDBAG_SCALE_XZ, SANDBAG_SCALE_Y, fs.isEnemy, 0.86);
                addBag(dxD + 0.035, dugZ, dh + 0.016, -0.08, SANDBAG_SCALE_XZ, SANDBAG_SCALE_Y, fs.isEnemy, 0.88);
              }
            }
          });

          var supRearZ = fs.isEnemy ? -5.12 : 4.32;
          [-3.60, 0.0, 3.60].forEach(function (gx, gi) {
            if (!isHigh && gi === 1) return;
            if (!clearFort(gx, supRearZ, 0.05)) return;
            addBagArc(gx, supRearZ, 0.24, 0.17, -Math.PI * 0.72, Math.PI * 0.72, isHigh ? 3 : 2, fs.isEnemy, 0.82, -fs.sign);
            var gy2 = getHeightAt(gx, supRearZ);
            if (safeFortY(gx, supRearZ, 0.095) > 0.055) {
              pushBox(metalMats, null, gx, gy2 + 0.042, supRearZ - 0.03 * fs.sign, 0.016, 0.016, 0.155, 0, 0, 0, 0, fs.isEnemy ? 0.18 : -0.18, 0);
              pushBox(metalMats, null, gx, gy2 + 0.024, supRearZ + 0.02 * fs.sign, 0.085, 0.034, 0.038, 0);
            }
            var crX = gx + 0.32, crZ = supRearZ + 0.05 * fs.sign;
            if (clearFort(crX, crZ, 0.03) && safeFortY(crX, crZ, 0.07) > 0.035) {
              var cy2 = getHeightAt(crX, crZ);
              pushBox(crateMats, crateCols, crX, cy2 + 0.015, crZ, 0.056, 0.028, 0.038, 0.18, 0.40, 0.45, 0.28);
              pushBox(crateMats, crateCols, crX + 0.055, cy2 + 0.014, crZ + 0.02, 0.052, 0.026, 0.036, -0.24, 0.46, 0.48, 0.32);
              if (isHigh) pushBox(crateMats, crateCols, crX + 0.022, cy2 + 0.040, crZ + 0.01, 0.048, 0.024, 0.034, 0.08, 0.28, 0.32, 0.20);
            }
          });

          [-5.22, 5.22].forEach(function (fx) {
            var fz = fs.isEnemy ? -2.35 : 1.72;
            if (!clearFort(fx, fz, 0.05)) return;
            addBagArc(fx, fz, 0.13, 0.12, 0, Math.PI * 2, 2, fs.isEnemy, 0.80, 1);
            if (!isLow && clearFort(fx, fz + 0.26 * fs.sign, 0.03)) {
              var fy3 = getHeightAt(fx, fz + 0.26 * fs.sign);
              pushBox(crateMats, crateCols, fx, fy3 + 0.014, fz + 0.26 * fs.sign, 0.052, 0.026, 0.036, 0.35, 0.31, 0.35, 0.22);
            }
          });
        });

        function buildIM(name, geo, mat, mats, cols, cast) {
          if (!mats.length) return;
          var im = new THREE.InstancedMesh(geo, mat, mats.length);
          im.name = name;
          im.castShadow = !!cast;
          im.receiveShadow = true;
          for (var ii = 0; ii < mats.length; ii++) {
            im.setMatrixAt(ii, mats[ii]);
            if (cols && cols[ii]) im.setColorAt(ii, cols[ii]);
          }
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
          worldGroup.add(im);
          return im;
        }

                // --- F) Individuelle Support-Stellungen pro Slot (Geschützstellung / Mörsergrube / Holz-Unterstand) + Front-Bucht-Flanken ---
        for (var esi = 0; esi < allPads.length; esi++) {
          var ep = allPads[esi];
          var isEn = ep.cz < 0;
          var eSign = isEn ? -1 : 1;
          var wR = isEn ? 0.52 : 0.64, wG = isEn ? 0.44 : 0.52, wB = isEn ? 0.34 : 0.37;

          if (ep.isSupport) {
            // 3 deterministische Varianten pro Support-Slot: 0 = Sandsack-Geschützstellung, 1 = Mörsergrube, 2 = Holz-Unterstand
            var variant = Math.abs(Math.round(ep.cx * 3) + (isEn ? 2 : 0) + (currentConfig.seed % 3)) % 3;
            var rxE = ep.hw + 0.075;
            var rzE = ep.hd + 0.075;
            if (variant === 0) {
              addBagArc(ep.cx, ep.cz + eSign * (rzE * 0.65), rxE * 0.92, 0.24, -Math.PI * 0.44, Math.PI * 0.44, isHigh ? 3 : 2, isEn, 0.88, eSign);
              if (clearFort(ep.cx + 0.54, ep.cz + eSign * (rzE + 0.04), 0.02)) {
                var cy0 = getHeightAt(ep.cx + 0.54, ep.cz + eSign * (rzE + 0.04));
                var cs0 = safeFortY(ep.cx + 0.54, ep.cz + eSign * (rzE + 0.04), 0.055);
                if (cs0 > 0.02) pushBox(crateMats, crateCols, ep.cx + 0.54, cy0 + 0.014, ep.cz + eSign * (rzE + 0.04), 0.056, 0.028, 0.038, 0.22, 0.34, 0.38, 0.24);
              }
            } else if (variant === 1) {
              addBagArc(ep.cx, ep.cz - eSign * (rzE * 0.62), rxE * 0.86, 0.20, -Math.PI * 0.42, Math.PI * 0.42, 2, isEn, 0.86, -eSign);
              if (clearFort(ep.cx, ep.cz + eSign * (rzE + 0.02), 0.02)) {
                var my1 = getHeightAt(ep.cx, ep.cz + eSign * (rzE + 0.02));
                var ms1 = Math.min(0.052, safeFortY(ep.cx, ep.cz + eSign * (rzE + 0.02), 0.052));
                if (ms1 > 0.02) pushBox(revMats, revCols, ep.cx, my1 + ms1 * 0.45, ep.cz + eSign * (rzE + 0.02), 0.64, ms1, 0.018, 0, wR, wG, wB);
              }
              if (clearFort(ep.cx - 0.52, ep.cz + eSign * (rzE + 0.03), 0.02)) {
                var cy1 = getHeightAt(ep.cx - 0.52, ep.cz + eSign * (rzE + 0.03));
                var cs1 = safeFortY(ep.cx - 0.52, ep.cz + eSign * (rzE + 0.03), 0.055);
                if (cs1 > 0.02) pushBox(crateMats, crateCols, ep.cx - 0.52, cy1 + 0.014, ep.cz + eSign * (rzE + 0.03), 0.054, 0.026, 0.036, -0.18, 0.36, 0.39, 0.25);
              }
            } else {
              var by2 = getHeightAt(ep.cx, ep.cz + eSign * (rzE + 0.02));
              var bs2 = Math.min(0.056, safeFortY(ep.cx, ep.cz + eSign * (rzE + 0.02), 0.056));
              if (bs2 > 0.022 && clearFort(ep.cx, ep.cz + eSign * (rzE + 0.02), 0.02)) {
                pushBox(logMats, logCols, ep.cx, by2 + 0.016, ep.cz + eSign * (rzE + 0.02), 0.82, 0.90, 0.90, 0, wR * 0.92, wG * 0.88, wB * 0.82);
                if (bs2 > 0.042) pushBox(logMats, logCols, ep.cx, by2 + 0.038, ep.cz + eSign * (rzE + 0.025), 0.78, 0.88, 0.88, 0, wR * 1.04, wG * 0.98, wB * 0.88);
              }
              [-1, 1].forEach(function (sideX) {
                var fx2 = ep.cx + sideX * (rxE + 0.02);
                var fz2 = ep.cz + eSign * 0.22;
                if (clearFort(fx2, fz2, 0.02)) {
                  var sy2 = getHeightAt(fx2, fz2);
                  var ss2 = Math.min(0.048, safeFortY(fx2, fz2, 0.048));
                  if (ss2 > 0.02) pushBox(revMats, revCols, fx2, sy2 + ss2 * 0.45, fz2, 0.016, ss2, 0.52, 0, wR * 0.95, wG * 0.92, wB * 0.88);
                }
              });
              addBagArc(ep.cx, ep.cz + eSign * (rzE * 0.68), 0.34, 0.16, -Math.PI * 0.38, Math.PI * 0.38, 2, isEn, 0.86, eSign);
            }
          } else if (ep.isFront) {
            // Front-Grabenbucht: niedrige verplankte Rück-Brüstung bindet die Plattform in den Frontgraben ein
            var fzBack = ep.cz + eSign * (ep.hd + 0.065);
            if (clearFort(ep.cx, fzBack, 0.02)) {
              var fby = getHeightAt(ep.cx, fzBack);
              var fbs = Math.min(0.056, safeFortY(ep.cx, fzBack, 0.056));
              if (fbs > 0.022) {
                pushBox(revMats, revCols, ep.cx, fby + fbs * 0.45, fzBack, 0.72, fbs, 0.026, 0, wR * 0.92, wG * 0.88, wB * 0.82);
              }
            }
          }
        }

        var sandbagIM = buildIM('sandbag', bagGeo, bagMat, bagMats, bagCols, true);
        if (sandbagIM) {
          destructiblePools.sandbag = sandbagIM;
          for (var bmi = 0; bmi < bagMeta.length; bmi++) destructibleItems.push(bagMeta[bmi]);
        }
        buildIM('revetment', plankGeo, plankMat, revMats, revCols, true);
        buildIM('logRevetment', logGeo, logMat, logMats, logCols, true);
        buildIM('stake', stakeGeo, stakeMat, stakeMats, null, true);
        buildIM('duckboard', plankGeo, plankMat, duckMats, duckCols, false);
        buildIM('ammoCrate', plankGeo, plankMat, crateMats, crateCols, true);
        if (wireMats.length) {
          var wireMat = new THREE.MeshStandardMaterial({ color: 0x585d62, roughness: 0.65, metalness: 0.60 });
          disposables.materials.push(wireMat);
          buildIM('barbedWire', plankGeo, wireMat, wireMats, null, false);
        }
        if (metalMats.length) {
          var metalMat = new THREE.MeshStandardMaterial({ color: 0x2d3033, roughness: 0.52, metalness: 0.65 });
          disposables.materials.push(metalMat);
          buildIM('mgNest', plankGeo, metalMat, metalMats, null, true);
        }
      })();

      // D) Miniatur-Kommandeur-Lager, Bunker & WWII-Feld-Props auf den äußeren Flanken (abseits aller Kartenslots!)
      if (Props) {
        var tentP = Props.buildCommandTent(THREE, pbr, disposables);
        tentP.scale.setScalar(0.58);
        tentP.position.set(-8.8, getHeightAt(-8.8, 2.72) - 0.01, 2.72);
        tentP.rotation.y = 0.52;
        worldGroup.add(tentP);

        var tentE = Props.buildCommandTent(THREE, pbr, disposables);
        tentE.scale.setScalar(0.58);
        tentE.position.set(-8.8, getHeightAt(-8.8, -2.88) - 0.01, -2.88);
        tentE.rotation.y = -0.62;
        worldGroup.add(tentE);

        var bnkP = Props.buildBunker(THREE, pbr, disposables);
        bnkP.scale.setScalar(0.60);
        bnkP.position.set(8.8, getHeightAt(8.8, 2.52) - 0.02, 2.52);
        bnkP.rotation.y = -0.45;
        worldGroup.add(bnkP);

        var bnkE = Props.buildBunker(THREE, pbr, disposables);
        bnkE.scale.setScalar(0.60);
        bnkE.position.set(8.8, getHeightAt(8.8, -2.72) - 0.02, -2.72);
        bnkE.rotation.y = 2.65;
        worldGroup.add(bnkE);
      }

      queueGltf('crate',    -8.20, 2.45, 0.30, 0.4, 0);
      queueGltf('ammo',     -8.05, 2.25, 0.72, 0.9, 0);
      queueGltf('jerrycan', -8.35, 2.05, 0.34, 1.2, 0);
      queueGltf('crate',     8.20,-2.15, 0.30,-0.7, 0);
      queueGltf('jerrycan',  8.35, 2.38, 0.34,-0.5, 0);

      // E) PER-SLOT 2D-GELÄNDE-GENERATOR (alle 54 Kartenpositionen + 2D-Merging + dichte Kleinstadt-Blöcke!)
      // Hilfsfunktion: prüft, ob (x,z) frei von Front-/Support-Karten-Footprints ist (Karten bleiben 100% lesbar!)
      function isCardClear(px, pz, margin) {
        var pad = margin || 0.06;
        var cw = (DEFAULT_LAYOUT.cardW * 0.5) + pad;
        var ch = (DEFAULT_LAYOUT.cardH * 0.5) + pad;
        for (var ci = 0; ci < slotMeta.all.length; ci++) {
          var sm = slotMeta.all[ci];
          if (sm.isNml) continue;
          if (Math.abs(px - sm.x) < cw && Math.abs(pz - sm.z) < ch) return false;
        }
        return true;
      }

      // Gemeinsame Materialien & Geometrien für Per-Slot-Props
      var stoneWallMat = new THREE.MeshStandardMaterial({ color: 0x8e887d, map: pbr.cobble.albedo, normalMap: pbr.cobble.normal, roughness: 0.95 });
      var wallLongGeo = new THREE.BoxGeometry(0.40, 0.072, 0.028);
      var wallShortGeo = new THREE.BoxGeometry(0.24, 0.068, 0.026);
      var hayMat = new THREE.MeshStandardMaterial({ color: 0x998048, map: pbr.jute.albedo, normalMap: pbr.jute.normal, roughness: 0.97 });
      var baleGeo = new THREE.BoxGeometry(0.10, 0.062, 0.072);
      var fenceMat = new THREE.MeshStandardMaterial({ color: 0x564330, roughness: 0.95 });
      var fPostGeo = new THREE.CylinderGeometry(0.006, 0.007, 0.075, 5);
      var fRailGeo = new THREE.BoxGeometry(0.68, 0.008, 0.008);
      disposables.materials.push(stoneWallMat, hayMat, fenceMat);
      disposables.geometries.push(wallLongGeo, wallShortGeo, baleGeo, fPostGeo, fRailGeo);

      // Größte NML-Stadt-Komponente für die Dorfkirche bestimmen
      var churchCellKey = null;
      var bestStadtSize = 0;
      analysis.comps.forEach(function (comp) {
        if (comp.type !== 'stadt') return;
        var nmlCells = comp.cells.filter(function (c) { return c.r === 2 || c.r === 3; });
        if (nmlCells.length > 0 && comp.size > bestStadtSize) {
          bestStadtSize = comp.size;
          var pick = nmlCells[Math.floor(nmlCells.length / 2)];
          churchCellKey = pick.r + ':' + pick.c;
        }
      });

      var archCycle = ['townblock', 'farmhouse', 'fachwerk', 'cottage', 'barn', 'ruin', 'townblock', 'farmhouse'];

      // Lokaler, präziser Sichtlinien-Check gegen alle Brett-Pads (Support, Front, Deck, Doktrin) für pitch >= 36°, yaw ±35°!
      // NML-Tokens blockieren dynamisch NUR dort, wo tatsächlich ein Token liegt (syncOccupiedNmlPads).
      function maxSafePropHeight(px, pz, propR) {
        var r = propR || 0.12;
        var tanPitch = 0.7265; // tan(36°)
        var tanYaw = 0.7002;   // tan(35°)
        var minH = 9.0;
        for (var i = 0; i < allPads.length; i++) {
          var p = allPads[i];
          if (p.isNml) continue; // NML-Token-Sichtlinie wird dynamisch nur für belegte Tokens geprüft!
          var cardHW = 0.46;
          var cardHD = 0.64;
          if (Math.abs(px - p.cx) < cardHW + r + 0.04 && Math.abs(pz - p.cz) < cardHD + r + 0.04) return 0;
          var propNorth = pz - r;
          var cardSouth = p.cz + cardHD;
          if (pz + r > p.cz - cardHD) {
            var dz = Math.max(0, propNorth - cardSouth);
            var maxLat = cardHW + r + (pz - (p.cz - cardHD)) * tanYaw;
            if (Math.abs(px - p.cx) < maxLat) {
              var allowed = 0.03 + dz * tanPitch;
              if (allowed < minH) minH = allowed;
            }
          }
        }
        return minH;
      }

      function isSightlineSafe(px, pz, propH, propR) {
        return maxSafePropHeight(px, pz, propR) >= propH;
      }

      function registerNmlProp(obj, x, z, h, r) {
        if (z > -1.55 && z < 1.08) {
          nmlProps.push({ obj: obj, x: x, z: z, h: h, r: r });
        }
      }

      function emitHouseMasonryWorld(blocks, hx, hy, hz, rotY, sc, ownerObj) {
        if (!blocks || !blocks.length) return;
        var cosR = Math.cos(rotY || 0), sinR = Math.sin(rotY || 0);
        for (var bi = 0; bi < blocks.length; bi++) {
          var b = blocks[bi];
          var lx = b.x * sc, ly = b.y * sc, lz = b.z * sc;
          var wx = hx + lx * cosR + lz * sinR;
          var wy = hy + ly;
          var wz = hz - lx * sinR + lz * cosR;
          var poolArr = masonryPools[b.pool === 'brick' ? 'brick' : 'stone'];
          var idx = poolArr.length;
          poolArr.push({
            id: (b.pool === 'brick' ? 'brk_' : 'stn_') + idx,
            pool: b.pool === 'brick' ? 'brick' : 'stone',
            idx: idx,
            x: wx, y: wy, z: wz,
            sx: b.sx * sc, sy: b.sy * sc, sz: b.sz * sc,
            rx: 0, ry: (rotY || 0) + (b.ry || 0), rz: 0,
            r: b.r, g: b.g, b: b.b,
            intact: true,
            ownerObj: ownerObj || null
          });
        }
      }

      function addSafeHouse(h, hx, hz, hs, rotY, isChurch, masonryBlocks) {
        if (inScenerySite(hx, hz, 0.40 * hs)) return false;
        var baseH = isChurch ? 1.15 : 0.62;
        var estR = 0.36 * hs;
        var allowed = maxSafePropHeight(hx, hz, estR);
        if (allowed < 0.16) return false;
        var fitScale = Math.min(hs, (allowed - 0.015) / baseH);
        if (fitScale < 0.26) return false;
        h.name = 'house';
        h.traverse(function (n) { if (n.isMesh) n.name = 'house'; });
        var hy = getHeightAt(hx, hz) - 0.012;
        h.scale.setScalar(fitScale);
        h.position.set(hx, hy, hz);
        h.rotation.y = rotY;
        worldGroup.add(h);
        if (masonryBlocks && masonryBlocks.length) {
          emitHouseMasonryWorld(masonryBlocks, hx, hy, hz, rotY, fitScale, h);
        }
        registerNmlProp(h, hx, hz, baseH * fitScale, 0.36 * fitScale);
        return true;
      }

      var forestPlacedPts = [];
      function forestClearOfOthers(x, z, minD) {
        for (var fi = 0; fi < forestPlacedPts.length; fi++) {
          var fp = forestPlacedPts[fi];
          var dx = x - fp[0], dz = z - fp[1];
          if (dx * dx + dz * dz < minD * minD) return false;
        }
        return true;
      }
      function placeSafeTree(tx, tz, sp, sc, seed, treeOpts) {
        if (inScenerySite(tx, tz, 0.25)) return false;
        var spNorm = sp === 'dead' ? 'damaged' : (sp || 'oak');
        var baseH = spNorm === 'poplar' ? 1.38 : (spNorm === 'pine' ? 1.18 : (spNorm === 'fruit' ? 0.72 : (spNorm === 'damaged' ? 0.68 : (spNorm === 'stump' ? 0.30 : 1.12))));
        var estR = (spNorm === 'poplar' ? 0.24 : (spNorm === 'stump' ? 0.12 : 0.48)) * sc;
        var allowed = maxSafePropHeight(tx, tz, estR);
        if (allowed < 0.18) return false;
        var fitScale = Math.min(sc, (allowed - 0.03) / baseH);
        if (fitScale < 0.26) return false;
        var prevLen = worldGroup.children.length;
        placeHeroTree(tx, tz, spNorm, fitScale, seed, treeOpts);
        if (worldGroup.children.length > prevLen) {
          registerNmlProp(worldGroup.children[worldGroup.children.length - 1], tx, tz, baseH * fitScale, estR);
        }
        if (treeOpts && treeOpts.forest) forestPlacedPts.push([tx, tz]);
        return true;
      }

      function placeWall(wx, wz, rotY, shortOne) {
        var r = shortOne ? 0.13 : 0.21;
        if (!isSightlineSafe(wx, wz, 0.078, r)) return;
        var gy = getHeightAt(wx, wz);
        if (useInstancedMasonry) {
          var anchor = new THREE.Group();
          anchor.name = 'wall';
          anchor.position.set(wx, gy, wz);
          worldGroup.add(anchor);
          var wLen = shortOne ? 0.24 : 0.40;
          var courses = coarseMasonry ? 2 : 3;
          var bH = 0.070 / courses;
          var bL = coarseMasonry ? 0.056 : 0.044;
          var cosR = Math.cos(rotY || 0), sinR = Math.sin(rotY || 0);
          for (var cr = 0; cr < courses; cr++) {
            var stag = (cr % 2 === 1) ? bL * 0.5 : 0;
            var cols = Math.max(2, Math.ceil((wLen + stag) / bL));
            for (var cc = 0; cc < cols; cc++) {
              var s0 = Math.max(0, cc * bL - stag) - wLen * 0.5;
              var s1 = Math.min(wLen, (cc + 1) * bL - stag) - wLen * 0.5;
              var segL = s1 - s0;
              if (segL < bL * 0.28) continue;
              var mid = (s0 + s1) * 0.5;
              var bx = wx + mid * cosR;
              var bz = wz - mid * sinR;
              var shade = 0.72 + rng() * 0.16;
              var idx = masonryPools.stone.length;
              masonryPools.stone.push({
                id: 'stn_' + idx,
                pool: 'stone',
                idx: idx,
                x: bx, y: gy + (cr + 0.5) * bH, z: bz,
                sx: segL - 0.002, sy: bH - 0.0015, sz: 0.028,
                rx: 0, ry: rotY || 0, rz: 0,
                r: shade * 0.96, g: shade * 0.93, b: shade * 0.87,
                intact: true,
                ownerObj: anchor
              });
            }
          }
          registerNmlProp(anchor, wx, wz, 0.075, r);
        } else {
          var wm = new THREE.Mesh(shortOne ? wallShortGeo : wallLongGeo, stoneWallMat);
          wm.name = 'wall';
          wm.position.set(wx, gy + 0.036, wz);
          wm.rotation.y = rotY || 0;
          wm.castShadow = true; wm.receiveShadow = true;
          worldGroup.add(wm);
          registerNmlProp(wm, wx, wz, 0.075, r);
        }
      }

      var hayCockBaseGeo = new THREE.CylinderGeometry(0.064, 0.074, 0.056, 8);
      hayCockBaseGeo.translate(0, 0.028, 0);
      var hayCockCapGeo = new THREE.ConeGeometry(0.070, 0.064, 8);
      hayCockCapGeo.translate(0, 0.086, 0);
      disposables.geometries.push(hayCockBaseGeo, hayCockCapGeo);

      function placeHayStack(ax, az, rngLocal) {
        if (!isSightlineSafe(ax, az, 0.13, 0.12)) return;
        var stack = new THREE.Group();
        var hs = 0.84 + rngLocal() * 0.30;
        var base = new THREE.Mesh(hayCockBaseGeo, hayMat);
        var cap  = new THREE.Mesh(hayCockCapGeo, hayMat);
        base.castShadow = true; base.receiveShadow = true;
        cap.castShadow = true; cap.receiveShadow = true;
        stack.add(base, cap);
        stack.scale.set(hs, hs * (0.90 + rngLocal() * 0.22), hs * (0.92 + rngLocal() * 0.16));
        stack.position.set(ax, getHeightAt(ax, az) - 0.005, az);
        stack.rotation.y = rngLocal() * Math.PI * 2;
        worldGroup.add(stack);
        registerNmlProp(stack, ax, az, 0.13 * hs, 0.10 * hs);
      }

      function placePastureFence(fx, fz, rotY) {
        if (!isSightlineSafe(fx, fz, 0.085, 0.34)) return;
        var fg = new THREE.Group();
        for (var pi = -1; pi <= 1; pi++) {
          var fp = new THREE.Mesh(fPostGeo, fenceMat);
          fp.position.set(pi * 0.30, 0.037, 0);
          fp.castShadow = true;
          fg.add(fp);
        }
        [0.026, 0.056].forEach(function (ry) {
          var fr = new THREE.Mesh(fRailGeo, fenceMat);
          fr.position.set(0, ry, 0);
          fg.add(fr);
        });
        fg.position.set(fx, getHeightAt(fx, fz), fz);
        fg.rotation.y = rotY || 0;
        worldGroup.add(fg);
        registerNmlProp(fg, fx, fz, 0.080, 0.34);
      }

      // Alle 54 Slots (6 Reihen × 9 Spalten) rendern
      for (var sr = 0; sr < 6; sr++) {
        for (var sc = 0; sc < 9; sc++) {
          var m = slotMeta.grid[sr][sc];
          var inf = analysis.info[sr][sc];
          var cellSeed = currentConfig.seed + sr * 997 + sc * 131;
          var cRng = mulberry32(cellSeed);
          var cx = m.x, cz = m.terrainZ;

          /* ----- A) NIEMANDSLAND-SLOTS (Reihen 2 & 3 -> volle RTS-Dichte!) ----- */
          if (m.isNml) {
            if (inf.type === 'stadt' && Props && houseMats) {
              var isChurchCell = (churchCellKey === (sr + ':' + sc));
              var isMerged = (inf.compSize >= 2);
              // Dichtere Kleinstadt-Blöcke mit Innenhöfen & durchgehenden Straßen!
              // Jede NML-Stadtzelle erhält 2–3 eng gestaffelte Gebäude (Hauptgebäude + Hof-Flügel/Nebengebäude)
              var faceStreetRot = (sr === 2) ? 0.02 : (Math.PI - 0.02);
              var mainZ = (sr === 2) ? -0.96 : 0.62;
              var yardZ = (sr === 2) ? -0.38 : 0.08;

              if (isChurchCell) {
                var churchMc = useInstancedMasonry ? { blocks: [], coarse: coarseMasonry } : null;
                var church = Props.buildEuropeanHouse(THREE, { seed: cellSeed + 7, archetype: 'church', masonryCollector: churchMc }, houseMats, disposables);
                addSafeHouse(church, cx, mainZ, 0.54, faceStreetRot, true, churchMc && churchMc.blocks);
                // Kirchhof-Bäume & niedrige Steinmauer
                placeWall(cx - 0.34, yardZ, 0, true);
                placeWall(cx + 0.34, yardZ, 0, true);
                placeSafeTree(cx - 0.38, cz, 'oak', 0.44, cellSeed + 19);
              } else {
                // 2 eng stehende Straßenfront-Häuser pro Zelle (echter dichter Altstadt-Block!)
                var pairOffsets = isMerged ? [-0.25, 0.25] : [-0.22, 0.24];
                pairOffsets.forEach(function (ox, bi) {
                  var hx = cx + ox + (cRng() - 0.5) * 0.04;
                  var hz = mainZ + (cRng() - 0.5) * 0.05;
                  var arch = isMerged
                    ? archCycle[(sc * 3 + sr * 5 + bi * 2) % archCycle.length]
                    : (bi === 0 ? 'farmhouse' : 'barn');
                  var hMc = useInstancedMasonry ? { blocks: [], coarse: coarseMasonry } : null;
                  var h = Props.buildEuropeanHouse(THREE, { seed: cellSeed + bi * 41, archetype: arch, masonryCollector: hMc }, houseMats, disposables);
                  var hs = isMerged ? (0.45 + cRng() * 0.06) : (0.44 + cRng() * 0.05);
                  addSafeHouse(h, hx, hz, hs, faceStreetRot + (cRng() - 0.5) * 0.08, false, hMc && hMc.blocks);
                });

                // Hof-Flügel / Nebengebäude / Querhaus Richtung Straße (schafft echte Innenhöfe!)
                if (isMerged || cRng() < 0.72) {
                  var sideSign = ((sr + sc) % 2 === 0) ? -1 : 1;
                  var wx = cx + sideSign * 0.27;
                  var wz = yardZ + (cRng() - 0.5) * 0.04;
                  var wingArch = cRng() < 0.25 ? 'ruin' : (cRng() < 0.65 ? 'cottage' : 'barn');
                  var wingMc = useInstancedMasonry ? { blocks: [], coarse: coarseMasonry } : null;
                  var wing = Props.buildEuropeanHouse(THREE, { seed: cellSeed + 113, archetype: wingArch, masonryCollector: wingMc }, houseMats, disposables);
                  addSafeHouse(wing, wx, wz, 0.38 + cRng() * 0.05, Math.PI * 0.5 + (cRng() - 0.5) * 0.08, false, wingMc && wingMc.blocks);
                  // Hofmauer gegenüber + kleiner Hofbaum
                  placeWall(cx - sideSign * 0.16, wz, 0, true);
                  if (cRng() < 0.65) {
                    placeSafeTree(cx - sideSign * 0.24, wz + (sr === 2 ? -0.14 : 0.14), (sc % 2 === 0) ? 'oak' : 'birch', 0.36 + cRng() * 0.08, cellSeed + 71);
                  }
                }
              }

              // Verschmelzungs-Brücken: bei linkem/rechtem Stadt-Nachbar verbindende Hofmauer oder Eckhaus!
              if (inf.sameR && sc % 3 !== 2) {
                placeWall(cx + 0.48, mainZ, 0, true);
              } else if (inf.sameR && (sc === 2 || sc === 5)) {
                // Sektions-Naht (L2<->C0 oder C2<->R0): echtes Eckhaus + Hofmauer schließt die Lücke zur durchgehenden Stadt!
                var nextM = slotMeta.grid[sr][sc + 1];
                var midX = (cx + nextM.x) * 0.5;
                var bArch = (sr === 2) ? 'townblock' : 'fachwerk';
                var bhMc = useInstancedMasonry ? { blocks: [], coarse: coarseMasonry } : null;
                var bh = Props.buildEuropeanHouse(THREE, { seed: cellSeed + 613, archetype: bArch, masonryCollector: bhMc }, houseMats, disposables);
                addSafeHouse(bh, midX, mainZ, 0.46, faceStreetRot, false, bhMc && bhMc.blocks);
                placeWall(midX, yardZ, 0, false);
              }
              // Außenkante (nicht-Stadt-Nachbar): niedrige Gartenhecke oder Feldmauer
              if (!inf.sameN && sr === 2) buildBocageHedge(cx - 0.42, -1.16, cx + 0.42, -1.16, cRng);
              if (!inf.sameS && sr === 3) buildBocageHedge(cx - 0.42, 1.14, cx + 0.42, 1.14, cRng);

            } else if (inf.type === 'wald') {
              // Lichter Mischwald: Kronen berühren sich nur teilweise, Lücken zeigen Waldboden/Unterholz.
              // Schichtung: einzelne Überhälter, mittlere Kronenschicht, Jungbäume & Sträucher am unregelmäßigen Rand.
              var wCenterZ = (sr === 2 ? -0.66 : 0.28);
              var forestSpecies = ['beech', 'oak', 'beech', 'oak', 'birch', 'pine', 'beech', 'oak'];
              var canopyN = quality === 'low' ? 3 : 4;
              var placedHere = 0;
              // Überhälter (emergent) im Inneren
              if (quality !== 'low') {
                var ex = cx + (cRng() - 0.5) * 0.30, ez = wCenterZ + (cRng() - 0.5) * 0.30;
                if (forestClearOfOthers(ex, ez, 0.40) && placeSafeTree(ex, ez, (sc % 2 === 0) ? 'beech' : 'oak', 0.92 + cRng() * 0.10, cellSeed + 7, { forest: true, crownW: 1.00 })) placedHere++;
              }
              for (var ti = 0; ti < canopyN * 4 && placedHere < canopyN + (quality !== 'low' ? 1 : 0); ti++) {
                var angT = (ti / (canopyN * 4)) * Math.PI * 2 + cRng() * 0.9 + sc * 1.3;
                var radT = 0.16 + cRng() * 0.26;
                var tx = cx + Math.cos(angT) * radT * 1.15;
                var tz = wCenterZ + Math.sin(angT) * radT;
                if (!forestClearOfOthers(tx, tz, 0.37)) continue;
                var sp = forestSpecies[(ti + sc * 3 + sr) % forestSpecies.length];
                var layer = cRng();
                var tScale = layer < 0.25 ? (0.80 + cRng() * 0.10) : (0.62 + cRng() * 0.14);
                if (placeSafeTree(tx, tz, sp, tScale, cellSeed + ti * 29, { forest: true, crownW: 1.02 })) placedHere++;
              }
              addForestUndergrowth(cx, wCenterZ, 0.50, inf.compSize >= 2 ? 8 : 6, cRng);
              // Unregelmäßiger Waldrand: Jungbäume & Sträucher nur an offenen Seiten
              var edgeDirs = [];
              if (!inf.sameN || sr !== 2) edgeDirs.push([0, -1]);
              if (!inf.sameS || sr !== 3) edgeDirs.push([0, 1]);
              if (!inf.sameL) edgeDirs.push([-1, 0]);
              if (!inf.sameR) edgeDirs.push([1, 0]);
              var sapN = quality === 'low' ? 1 : 2;
              edgeDirs.forEach(function (ed, ei) {
                for (var sj = 0; sj < sapN; sj++) {
                  var along = (sj - (sapN - 1) * 0.5) * 0.42 + (cRng() - 0.5) * 0.26;
                  var out = 0.46 + cRng() * 0.12;
                  var sx2 = cx + ed[0] * out + (-ed[1]) * along;
                  var sz2 = wCenterZ + ed[1] * out + ed[0] * along;
                  if (!forestClearOfOthers(sx2, sz2, 0.26)) continue;
                  var ssp = cRng() < 0.35 ? 'birch' : (cRng() < 0.5 ? 'beech' : 'oak');
                  placeSafeTree(sx2, sz2, ssp, 0.34 + cRng() * 0.12, cellSeed + 300 + ei * 17 + sj, { forest: true, crownW: 1.00 });
                }
                var bx2 = cx + ed[0] * 0.56 + (-ed[1]) * (cRng() - 0.5) * 0.6;
                var bz2 = wCenterZ + ed[1] * 0.56 + ed[0] * (cRng() - 0.5) * 0.6;
                addForestUndergrowth(bx2, bz2, 0.12, 2, cRng);
              });
              if (cRng() < 0.40) {
                var ddx = cx + (cRng() - 0.5) * 0.6;
                var ddz = wCenterZ + (sr === 2 ? -0.40 : 0.40);
                // Beschaedigte Baeume nur nahe Kraterfeldern/Front, nicht im normalen Wald.
              }
              // Verbindung zu Wald-Nachbarn: genau ein Baum in der Lücke, nur wenn Platz ist
              if (inf.sameR) {
                var wNext = slotMeta.grid[sr][sc + 1];
                var wMidX = (cx + wNext.x) * 0.5;
                var wMidZ = cz + (cRng() - 0.5) * 0.30;
                if (forestClearOfOthers(wMidX, wMidZ, 0.36)) {
                  placeSafeTree(wMidX, wMidZ, (sc % 2 === 0) ? 'oak' : 'beech', 0.66 + cRng() * 0.14, cellSeed + 211, { forest: true, crownW: 1.02 });
                }
                addForestUndergrowth(wMidX, cz, 0.22, 2, cRng);
              }
              if (inf.sameS && sr === 2) {
                var sMidZ = -0.10 + (cRng() - 0.5) * 0.10;
                var sMidX = cx + (cRng() - 0.5) * 0.30;
                if (forestClearOfOthers(sMidX, sMidZ, 0.36)) {
                  placeSafeTree(sMidX, sMidZ, 'beech', 0.64 + cRng() * 0.14, cellSeed + 223, { forest: true, crownW: 1.02 });
                }
              }

            } else if (inf.type === 'krater' && Props) {
              if (cRng() < 0.78) {
                placeSafeTree(cx + (cRng() - 0.5) * 0.58, cz + (cRng() - 0.5) * 0.58, 'damaged', 0.64 + cRng() * 0.24, cellSeed + 311);
              }
              if (cRng() < 0.85) {
                placeSafeTree(cx + (cRng() - 0.5) * 0.64, cz + (cRng() - 0.5) * 0.64, 'stump', 0.78 + cRng() * 0.32, cellSeed + 317);
              }
              if (inf.sameR && cRng() < 0.65 && isSightlineSafe(cx + 0.46, cz, 0.16, 0.42)) {
                var wire = Props.buildBarbedWire(THREE, 0.86, disposables);
                wire.scale.set(1, 0.62, 0.62);
                wire.position.set(cx + 0.46, getHeightAt(cx + 0.46, cz) + 0.01, cz);
                worldGroup.add(wire);
                registerNmlProp(wire, cx + 0.46, cz, 0.16, 0.40);
              }

            } else if (inf.type === 'acker') {
              addAckerCropRows(cx, cz, cRng, (sc + sr) % 2 === 1);
              placeHayStack(cx + (cRng() - 0.5) * 0.34, cz + (cRng() - 0.5) * 0.34, cRng);
              if (cRng() < 0.48) {
                placeHayStack(cx + (cRng() - 0.5) * 0.42, cz + (cRng() - 0.5) * 0.42, cRng);
              }
              if (!inf.sameN && sr === 2) buildBocageHedge(cx - 0.40, -1.14, cx + 0.40, -1.14, cRng);
              if (!inf.sameS && sr === 3) buildBocageHedge(cx - 0.40, 1.12, cx + 0.40, 1.12, cRng);
              if (!inf.sameL && cRng() < 0.55) placeSafeTree(cx - 0.44, cz, cRng() < 0.45 ? 'poplar' : 'oak', 0.62 + cRng() * 0.18, cellSeed + 401);

            } else {
              if (!inf.sameN && sr === 2 && cRng() < 0.6) placePastureFence(cx, -1.06, 0);
              if (!inf.sameS && sr === 3 && cRng() < 0.6) placePastureFence(cx, 1.06, 0);
              if (cRng() < 0.32) {
                placeSafeTree(cx + (cRng() - 0.5) * 0.55, cz + (cRng() - 0.5) * 0.55, (sc % 2 === 0) ? 'birch' : 'oak', 0.58 + cRng() * 0.20, cellSeed + 503);
              }
            }

          /* ----- B) FRONT- & SUPPORT-SLOTS (streng sichtlinien-sicher aus allen Kamerawinkeln!) ----- */
          } else {
            // Hinter enemy:support (sr === 0, z = -5.36) liegt keine Karte dahinter -> volle Häuser & Bäume!
            // In den Zwischenreihen (sr === 1, 4, 5) liegen Karten direkt nördlich davon -> nur flache Props (<= 0.11), 0% Okklusion selbst bei pitch=26°!
            var propZ = (sr === 0) ? -5.36 : (sr === 1 ? -3.40 : (sr === 4 ? 2.70 : 4.24));

            if (inf.type === 'stadt' && Props && houseMats) {
              if (sr === 0 && isPadClear(cx, propZ, 0.14)) {
                var archF = archCycle[(sc * 2 + 1) % archCycle.length];
                var hf = Props.buildEuropeanHouse(THREE, { seed: cellSeed + 17, archetype: archF }, houseMats, disposables);
                addSafeHouse(hf, cx + (cRng() - 0.5) * 0.16, propZ, 0.46, (cRng() - 0.5) * 0.14);
              } else if (isPadClear(cx, propZ, 0.06)) {
                // Niedrige Garten-/Hofmauer (h=0.09) -> klare Stadt-Zuordnung ohne jemals eine Karte zu verdecken!
                placeWall(cx, propZ, 0, false);
              }
            } else if (inf.type === 'wald') {
              if (sr === 0) {
                for (var fti = 0; fti < 3; fti++) {
                  var ftx = cx + (fti - 1) * 0.40 + (cRng() - 0.5) * 0.14;
                  var ftz = propZ + (cRng() - 0.5) * 0.18;
                  if (isPadClear(ftx, ftz, 0.14)) {
                    placeSafeTree(ftx, ftz, (fti % 2 === 0) ? 'oak' : 'pine', 0.48 + cRng() * 0.10, cellSeed + fti * 31);
                  }
                }
              } else if (isPadClear(cx, propZ, 0.06)) {
                // Flache Unterholz-Hecke (h<=0.10) zwischen den Kartenreihen -> 0% Okklusion!
                buildBocageHedge(cx - 0.24, propZ, cx + 0.24, propZ, cRng);
              }
            } else if (inf.type === 'krater') {
              // Heightmap-Krater bereits eingearbeitet
            } else if (inf.type === 'acker') {
              if (isCardClear(cx, propZ, 0.05)) {
                placeHayStack(cx + (cRng() - 0.5) * 0.25, propZ, cRng);
              }
            } else {
              if (sr === 0 && cRng() < 0.45 && isCardClear(cx, propZ, 0.05)) {
                placePastureFence(cx, propZ, 0);
              }
            }
          }
        }
      }

      // F) BELEBTE RTS-UMGEBUNG (Felder, Hecken, Baumgruppen/Wäldchen, Einzelbäume an Wegen, Gehöfte & Heuhaufen)
      //    Streng außerhalb aller Kartenzonen und mit maxSafePropHeight gegen jede Karten-Sichtlinie abgesichert!
      var hedgeSegs = [
        // Nördliche Feldparzellen (hinter Gegner-Support)
        [-12.8, -5.9, -7.8, -5.9], [-7.4, -5.9, -4.4, -5.9], [-4.4, -5.9, -4.4, -9.8],
        [-3.4, -6.7,  2.6, -6.7], [ 2.6, -6.7,  2.6, -10.2],
        [ 4.2, -6.0,  9.6, -6.0], [ 6.8, -6.0,  6.8, -9.8], [ 9.8, -6.0, 13.4, -6.0],
        [-10.2, -9.2, -5.0, -9.2], [ 3.4, -9.6,  8.8, -9.6],
        // West- & Ostflanken
        [-9.2, -4.6, -9.2,  0.4], [-9.2,  1.2, -9.2,  4.8], [-12.6, -1.8, -9.4, -1.8],
        [ 9.2, -4.4,  9.2,  0.6], [ 9.2,  1.4,  9.2,  4.8], [  9.4, -1.6, 12.8, -1.6],
        // Ferne südliche Ecken (außerhalb Handkarten- & Kamera-Sichtlinie)
        [-12.2, 5.8, -8.4, 5.8], [ 8.6, 5.8, 12.4, 5.8]
      ];
      hedgeSegs.forEach(function (seg) {
        var mx = (seg[0] + seg[2]) * 0.5, mz = (seg[1] + seg[3]) * 0.5;
        if (maxSafePropHeight(mx, mz, 0.25) >= 0.26) {
          buildBocageHedge(seg[0], seg[1], seg[2], seg[3], rng);
        }
      });

      // Gehöfte (Bauernhaus + Scheune + Hofhecke + Heuhaufen) auf Nordhügeln & Außenflanken
      if (Props && houseMats) {
        [
          { x: -9.8, z: -7.2, rot:  0.42 },
          { x: -5.8, z: -7.0, rot:  0.22 },
          { x: -1.6, z: -7.8, rot:  0.10 },
          { x:  3.8, z: -7.3, rot: -0.24 },
          { x:  8.4, z: -6.8, rot: -0.44 },
          { x: -10.8, z: -0.8, rot:  1.42 },
          { x:  10.9, z: -0.4, rot: -1.38 }
        ].forEach(function (fh, idx) {
          if (maxSafePropHeight(fh.x, fh.z, 0.55) < 0.65) return;
          var h1 = Props.buildEuropeanHouse(THREE, {
            seed: currentConfig.seed + 900 + idx * 17,
            archetype: idx % 2 === 0 ? 'farmhouse' : 'fachwerk',
            width: 0.56, depth: 0.40, floors: 2
          }, houseMats, disposables);
          h1.scale.setScalar(0.62);
          h1.position.set(fh.x, getHeightAt(fh.x, fh.z) - 0.02, fh.z);
          h1.rotation.y = fh.rot;
          worldGroup.add(h1);

          var bx2 = fh.x + Math.cos(fh.rot) * 0.68, bz2 = fh.z + Math.sin(fh.rot) * 0.36 + 0.18;
          if (maxSafePropHeight(bx2, bz2, 0.45) >= 0.48) {
            var barn = Props.buildEuropeanHouse(THREE, {
              seed: currentConfig.seed + 940 + idx * 19,
              archetype: 'barn',
              width: 0.48, depth: 0.34, floors: 1
            }, houseMats, disposables);
            barn.scale.setScalar(0.58);
            barn.position.set(bx2, getHeightAt(bx2, bz2) - 0.02, bz2);
            barn.rotation.y = fh.rot + Math.PI * 0.48;
            worldGroup.add(barn);
          }

          if (maxSafePropHeight(fh.x, fh.z + 0.62, 0.25) >= 0.26) {
            buildBocageHedge(fh.x - 1.0, fh.z + 0.62, fh.x + 1.2, fh.z + 0.62, rng);
          }
          for (var ot = 0; ot < 3; ot++) {
            var ox = fh.x + 0.42 + ot * 0.32 + (rng() - 0.5) * 0.08;
            var oz = fh.z - 0.38 - (ot % 2) * 0.26;
            if (maxSafePropHeight(ox, oz, 0.24) >= 0.42) {
              placeHeroTree(ox, oz, 'fruit', 0.58 + rng() * 0.16, currentConfig.seed + 1300 + idx * 31 + ot * 7);
            }
          }
          placeHayStack(fh.x - 0.72, fh.z + 0.22, rng);
          placeHayStack(fh.x - 0.52, fh.z + 0.40, rng);
        });
      }

      // Verstreute Heuhaufen auf goldenen Weizen- & Stoppelparzellen der Umgebung (deterministisch)
      for (var hi = 0; hi < 24; hi++) {
        var hx = (rng() - 0.5) * 25.0;
        var hz = -10.8 + rng() * 15.8;
        if (outerFieldMask(hx, hz) < 0.75) continue;
        var hp = sampleOuterParcel(hx, hz);
        if (hp.crop !== 0 && hp.crop !== 3) continue;
        if (maxSafePropHeight(hx, hz, 0.22) < 0.24) continue;
        placeHayStack(hx, hz, rng);
      }

      // Organische Baumgruppen / Wäldchen + Pappel-Alleen entlang der Feldwege (multi-species, instanziert, 100 % sichtlinien-geprüft!)
      var bgCount = quality === 'low' ? 150 : (quality === 'medium' ? 280 : 420);
      var bgTrunkMat = new THREE.MeshStandardMaterial({ color: 0x473a2c, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.04 });
      var bgBroadMat = attachFoliageShader(new THREE.MeshStandardMaterial({
        map: foliageTextures.oak, alphaTest: 0.38, alphaToCoverage: true, side: THREE.DoubleSide,
        roughness: 0.92, metalness: 0.0, envMapIntensity: 0.05, vertexColors: true, color: 0xffffff
      }), 0.024);
      var bgPineMat = attachFoliageShader(new THREE.MeshStandardMaterial({
        map: foliageTextures.pine, alphaTest: 0.34, alphaToCoverage: true, side: THREE.DoubleSide,
        roughness: 0.93, metalness: 0.0, envMapIntensity: 0.04, vertexColors: true, color: 0xffffff
      }), 0.016);
      var bgPoplarMat = attachFoliageShader(new THREE.MeshStandardMaterial({
        map: foliageTextures.birch, alphaTest: 0.38, alphaToCoverage: true, side: THREE.DoubleSide,
        roughness: 0.92, metalness: 0.0, envMapIntensity: 0.05, vertexColors: true, color: 0xffffff
      }), 0.032);
      disposables.materials.push(bgTrunkMat, bgBroadMat, bgPineMat, bgPoplarMat);

      // Hohe Stufe: Hintergrundwald in voller Detailgeometrie (kein reduziertes LOD).
      var fineBgTrees = fineSetFor(lodForQuality());
      var bgBroadTrunksIM = new THREE.InstancedMesh(fineBgTrees.beech[0].bark, bgTrunkMat, bgCount);
      var bgBroadCrownsIM = new THREE.InstancedMesh(fineBgTrees.beech[0].leaves, fineLeafMats.beech, bgCount);
      var bgOakCrownsIM = new THREE.InstancedMesh(fineBgTrees.oak[1].leaves, fineLeafMats.oak, bgCount);
      var bgBirchTrunksIM = new THREE.InstancedMesh(fineBgTrees.birch[0].bark, bgTrunkMat, bgCount);
      var bgBirchCrownsIM = new THREE.InstancedMesh(fineBgTrees.birch[0].leaves, fineLeafMats.birch, bgCount);
      var bgPineTrunksIM  = new THREE.InstancedMesh(fineBgTrees.pine[0].bark, bgTrunkMat, bgCount);
      var bgPineCrownsIM  = new THREE.InstancedMesh(fineBgTrees.pine[0].leaves, fineLeafMats.pine, bgCount);
      var bgPoplarTrunksIM = new THREE.InstancedMesh(fineBgTrees.poplar[0].bark, bgTrunkMat, 80);
      var bgPoplarCrownsIM = new THREE.InstancedMesh(fineBgTrees.poplar[0].leaves, fineLeafMats.poplar, 80);
      var bgCoreBroadIM = new THREE.InstancedMesh(crownCoreGeos.beech, crownCoreMats.beech, bgCount);
      var bgCoreOakIM = new THREE.InstancedMesh(crownCoreGeos.oak, crownCoreMats.oak, bgCount);
      var bgCoreBirchIM = new THREE.InstancedMesh(crownCoreGeos.birch, crownCoreMats.birch, bgCount);
      var bgCorePineIM = new THREE.InstancedMesh(crownCoreGeos.pine, crownCoreMats.pine, bgCount);
      var bgCorePoplarIM = new THREE.InstancedMesh(crownCoreGeos.poplar, crownCoreMats.poplar, 80);
      [bgCoreBroadIM, bgCoreOakIM, bgCoreBirchIM, bgCorePineIM, bgCorePoplarIM].forEach(function (im) { im.castShadow = true; im.receiveShadow = true; });
      [bgCoreBroadIM, bgCoreOakIM, bgCoreBirchIM, bgCorePineIM, bgCorePoplarIM].forEach(function (im) { im.visible = false; });
      [bgBroadTrunksIM, bgPineTrunksIM, bgPoplarTrunksIM, bgBirchTrunksIM].forEach(function (im) { im.castShadow = true; im.receiveShadow = true; });
      [bgBroadCrownsIM, bgPineCrownsIM, bgPoplarCrownsIM, bgOakCrownsIM, bgBirchCrownsIM].forEach(function (im) { im.castShadow = true; im.receiveShadow = false; });

      var bgDummy = new THREE.Object3D();
      var bgCol = new THREE.Color();
      var broadIdx = 0, pineIdx = 0, poplarIdx = 0, oakIdx = 0, birchIdx = 0;
      var bgPlacedPts = [];
      var broadPalette = [0xd4dcae, 0xc8d2a2, 0xe0e6b8, 0xbec99a, 0xdce0b4, 0xcdd6a6];
      var pinePalette  = [0xb0bc96, 0xa4b08a, 0xb8c49e, 0x9ca884];
      var birchPalette = [0xe6eabc, 0xdce2b0, 0xeef0c4];
      var poplarPalette = [0xdde4b2, 0xe4eabc, 0xd0d8a6];

      var copseCenters = [
        [-12.2, -6.2, 2.6], [-8.8, -6.6, 2.4], [-4.6, -7.4, 2.5], [-0.4, -8.8, 2.8],
        [  4.4, -7.6, 2.4], [ 8.8, -6.5, 2.5], [12.4, -6.4, 2.6],
        [-10.6, -3.2, 2.0], [10.6, -3.0, 2.0], [-10.4,  1.6, 2.1], [10.5,  1.8, 2.1],
        [-11.8,  5.2, 2.0], [11.8,  5.2, 2.0],
        [ -7.2, -10.4, 3.0], [-2.4, -10.8, 3.0], [ 3.2, -10.6, 3.0], [ 8.2, -10.2, 3.0], [ 0.4, -12.6, 3.4]
      ];
      var roadsideSlots = [];
      for (var rx0 = -11.4; rx0 <= 11.4; rx0 += 1.35) {
        roadsideSlots.push({ x: rx0 + (rng() - 0.5) * 0.18, z: -6.25 + Math.sin(rx0 * 0.20) * 0.36 + 0.44, isPoplar: true });
      }
      for (var rz0 = -4.2; rz0 <= 4.4; rz0 += 1.9) {
        roadsideSlots.push({ x: -9.45 + (rng() - 0.5) * 0.35, z: rz0, isPoplar: (Math.abs(rz0) < 2.2) });
        roadsideSlots.push({ x:  9.55 + (rng() - 0.5) * 0.35, z: rz0, isPoplar: (Math.abs(rz0) < 2.2) });
      }

      for (var bt = 0; bt < bgCount; bt++) {
        var bx, bz, isPoplar = false;
        if (bt < roadsideSlots.length) {
          bx = roadsideSlots[bt].x;
          bz = roadsideSlots[bt].z;
          isPoplar = roadsideSlots[bt].isPoplar;
        } else if (bt < bgCount * 0.80) {
          var cc = copseCenters[bt % copseCenters.length];
          var ang = rng() * Math.PI * 2;
          var rad = Math.sqrt(rng()) * cc[2];
          bx = cc[0] + Math.cos(ang) * rad;
          bz = cc[1] + Math.sin(ang) * rad * 0.85;
        } else {
          var lane = ((bt - bgCount * 0.80) / (bgCount * 0.20)) - 0.5;
          bx = lane * 30.0 + (rng() - 0.5) * 1.8;
          bz = -11.8 - rng() * 5.0;
        }
        if (bz > -5.3 && Math.abs(bx) < 9.2) continue;
        var bgTooClose = false;
        var bgMinD = quality === 'low' ? 0.62 : 0.54;
        if (!isPoplar) {
          for (var bq = 0; bq < bgPlacedPts.length; bq++) {
            var bdx = bx - bgPlacedPts[bq][0], bdz = bz - bgPlacedPts[bq][1];
            if (bdx * bdx + bdz * bdz < bgMinD * bgMinD) { bgTooClose = true; break; }
          }
        }
        if (bgTooClose) continue;
        bgPlacedPts.push([bx, bz]);
        var bgLayer = rng();
        var bsc = isPoplar ? (0.88 + rng() * 0.28) : (bgLayer < 0.18 ? (1.02 + rng() * 0.20) : (bgLayer < 0.82 ? (0.76 + rng() * 0.20) : (0.52 + rng() * 0.14)));
        var bBaseH = isPoplar ? 1.38 : 1.16;
        if (maxSafePropHeight(bx, bz, 0.48 * bsc) < bsc * bBaseH + 0.04) continue;

        var by = getHeightAt(bx, bz) - 0.025;
        var wSc = bsc * (0.90 + rng() * 0.22);
        var hSc = bsc * (0.92 + rng() * 0.18);
        bgDummy.position.set(bx, by, bz);
        bgDummy.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.06);
        bgDummy.scale.set(wSc, hSc, wSc);
        bgDummy.updateMatrix();

        if (isPoplar && poplarIdx < 80) {
          bgPoplarTrunksIM.setMatrixAt(poplarIdx, bgDummy.matrix);
          bgPoplarCrownsIM.setMatrixAt(poplarIdx, bgDummy.matrix);
          bgCorePoplarIM.setMatrixAt(poplarIdx, bgDummy.matrix);
          bgCol.setHex(poplarPalette[poplarIdx % poplarPalette.length]);
          bgPoplarCrownsIM.setColorAt(poplarIdx, bgCol);
          poplarIdx++;
        } else {
          var bgKind = rng();
          var crownScaleX = 0.92 + rng() * 0.18;
          var crownScaleZ = 0.92 + rng() * 0.18;
          var crownScaleY = 0.90 + rng() * 0.24;
          bgDummy.scale.set(wSc * crownScaleX, hSc * crownScaleY, wSc * crownScaleZ);
          bgDummy.updateMatrix();
          var crownMat4 = bgDummy.matrix.clone();
          bgDummy.scale.set(wSc, hSc, wSc);
          bgDummy.updateMatrix();
          crownMat4 = bgDummy.matrix.clone();
          if (bgKind < 0.22) {
            bgPineTrunksIM.setMatrixAt(pineIdx, bgDummy.matrix);
            bgPineCrownsIM.setMatrixAt(pineIdx, crownMat4);
            bgCorePineIM.setMatrixAt(pineIdx, crownMat4);
            bgCol.setHex(pinePalette[pineIdx % pinePalette.length]);
            var pj = 0.92 + rng() * 0.16;
            bgPineCrownsIM.setColorAt(pineIdx, bgCol.multiplyScalar(pj));
            pineIdx++;
          } else if (bgKind < 0.38) {
            bgBirchTrunksIM.setMatrixAt(birchIdx, bgDummy.matrix);
            bgBirchCrownsIM.setMatrixAt(birchIdx, crownMat4);
            bgCoreBirchIM.setMatrixAt(birchIdx, crownMat4);
            bgCol.setHex(birchPalette[birchIdx % birchPalette.length]);
            bgBirchCrownsIM.setColorAt(birchIdx, bgCol.multiplyScalar(0.92 + rng() * 0.16));
            birchIdx++;
          } else if (bgKind < 0.68) {
            bgBroadTrunksIM.setMatrixAt(broadIdx + oakIdx, bgDummy.matrix);
            bgOakCrownsIM.setMatrixAt(oakIdx, crownMat4);
            bgCoreOakIM.setMatrixAt(oakIdx, crownMat4);
            bgCol.setHex(broadPalette[(oakIdx + 2) % broadPalette.length]);
            bgOakCrownsIM.setColorAt(oakIdx, bgCol.multiplyScalar(0.90 + rng() * 0.18));
            oakIdx++;
          } else {
            bgBroadTrunksIM.setMatrixAt(broadIdx, bgDummy.matrix);
            bgBroadCrownsIM.setMatrixAt(broadIdx, crownMat4);
            bgCoreBroadIM.setMatrixAt(broadIdx, crownMat4);
            bgCol.setHex(broadPalette[broadIdx % broadPalette.length]);
            bgBroadCrownsIM.setColorAt(broadIdx, bgCol.multiplyScalar(0.90 + rng() * 0.18));
            broadIdx++;
          }
        }
      }
      bgBroadTrunksIM.count = broadIdx + oakIdx; bgBroadCrownsIM.count = broadIdx;
      bgOakCrownsIM.count = oakIdx;
      bgBirchTrunksIM.count = birchIdx; bgBirchCrownsIM.count = birchIdx;
      bgPineTrunksIM.count  = pineIdx;  bgPineCrownsIM.count  = pineIdx;
      bgPoplarTrunksIM.count = poplarIdx; bgPoplarCrownsIM.count = poplarIdx;
      bgCoreBroadIM.count = broadIdx; bgCoreOakIM.count = oakIdx; bgCoreBirchIM.count = birchIdx; bgCorePineIM.count = pineIdx; bgCorePoplarIM.count = poplarIdx;
      [bgBroadTrunksIM, bgBroadCrownsIM, bgPineTrunksIM, bgPineCrownsIM, bgPoplarTrunksIM, bgPoplarCrownsIM, bgOakCrownsIM, bgBirchTrunksIM, bgBirchCrownsIM, bgCoreBroadIM, bgCoreOakIM, bgCoreBirchIM, bgCorePineIM, bgCorePoplarIM].forEach(function (im) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        if (im.count > 0) worldGroup.add(im);
      });
      vegStats.bgTrees = broadIdx + oakIdx + birchIdx + pineIdx + poplarIdx;

      var vDummy = new THREE.Object3D();
      var vCol = new THREE.Color();
      if (vegCollectors.hedgeBanks.length > 0) {
        var hbIM = new THREE.InstancedMesh(hedgeBankGeo, hedgeBankMat, vegCollectors.hedgeBanks.length);
        hbIM.name = 'hedgeBank';
        hbIM.receiveShadow = true;
        for (var hbi = 0; hbi < vegCollectors.hedgeBanks.length; hbi++) {
          var hb = vegCollectors.hedgeBanks[hbi];
          vDummy.position.set(hb.x, hb.y, hb.z);
          vDummy.rotation.set(0, hb.ry, 0);
          vDummy.scale.set(hb.sx, hb.sy, hb.sz);
          vDummy.updateMatrix();
          hbIM.setMatrixAt(hbi, vDummy.matrix);
        }
        hbIM.instanceMatrix.needsUpdate = true;
        worldGroup.add(hbIM);
        vegStats.hedgeBanks = vegCollectors.hedgeBanks.length;
      }
      if (vegCollectors.hedgeBushes.length > 0) {
        var ugCount = 0;
        var shrubBarkMat = (barkMats && barkMats.dark) ? barkMats.dark : damagedBarkMat;
        var fineShrubs = shrubsFor(lodForQuality());
        var nVar = fineShrubs.length;
        var buckets = [];
        for (var bv = 0; bv < nVar; bv++) buckets.push([]);
        for (var bsi0 = 0; bsi0 < vegCollectors.hedgeBushes.length; bsi0++) {
          buckets[bsi0 % nVar].push(vegCollectors.hedgeBushes[bsi0]);
          if (vegCollectors.hedgeBushes[bsi0].isUndergrowth) ugCount++;
        }
        for (var bv2 = 0; bv2 < nVar; bv2++) {
          var list = buckets[bv2];
          if (!list.length) continue;
          var shrubLeafIM = new THREE.InstancedMesh(fineShrubs[bv2].leaves, fineLeafMats.beech, list.length);
          var shrubBarkIM = new THREE.InstancedMesh(fineShrubs[bv2].bark, shrubBarkMat, list.length);
          shrubLeafIM.name = 'hedge';
          shrubBarkIM.name = 'hedge';
          shrubLeafIM.castShadow = true;
          shrubBarkIM.castShadow = true;
          shrubLeafIM.receiveShadow = true;
          for (var bsi = 0; bsi < list.length; bsi++) {
            var bs = list[bsi];
            // Strauch-Geometrie ist ~0.45 hoch; Hecken-/Unterholz-Skalierung an die bisherige Buschgroesse anpassen
            var k = bs.isUndergrowth ? 0.34 : 0.30;
            vDummy.position.set(bs.x, bs.y, bs.z);
            vDummy.rotation.set(bs.rx * 0.5, bs.ry, bs.rz * 0.5);
            vDummy.scale.set(bs.sx * k * 1.15, bs.sy * k * 1.25, bs.sz * k * 1.15);
            vDummy.updateMatrix();
            shrubLeafIM.setMatrixAt(bsi, vDummy.matrix);
            shrubBarkIM.setMatrixAt(bsi, vDummy.matrix);
            vCol.setHex(bs.hex);
            shrubLeafIM.setColorAt(bsi, vCol);
          }
          shrubLeafIM.instanceMatrix.needsUpdate = true;
          shrubBarkIM.instanceMatrix.needsUpdate = true;
          if (shrubLeafIM.instanceColor) shrubLeafIM.instanceColor.needsUpdate = true;
          worldGroup.add(shrubLeafIM);
          worldGroup.add(shrubBarkIM);
        }
        vegStats.hedgeBushes = vegCollectors.hedgeBushes.length - ugCount;
        vegStats.undergrowth = ugCount;
      }
      if (vegCollectors.forestLogs.length > 0) {
        var logIM = new THREE.InstancedMesh(fallenLogGeo, fallenLogMat, vegCollectors.forestLogs.length);
        logIM.name = 'fallenLog';
        logIM.castShadow = true;
        logIM.receiveShadow = true;
        for (var fli = 0; fli < vegCollectors.forestLogs.length; fli++) {
          var fl = vegCollectors.forestLogs[fli];
          vDummy.position.set(fl.x, fl.y, fl.z);
          vDummy.rotation.set(0, fl.ry, 0);
          vDummy.scale.set(fl.sx, fl.sy, fl.sz);
          vDummy.updateMatrix();
          logIM.setMatrixAt(fli, vDummy.matrix);
        }
        logIM.instanceMatrix.needsUpdate = true;
        worldGroup.add(logIM);
        vegStats.fallenLogs = vegCollectors.forestLogs.length;
      }
      if (vegCollectors.cropRows.length > 0) {
        var cropGeo = new THREE.BufferGeometry();
        var cv = [], cn = [], ccArr = [];
        for (var cb = 0; cb < 5; cb++) {
          var ca = (cb / 5) * Math.PI * 2 + cb * 0.4;
          var cca = Math.cos(ca), csa = Math.sin(ca);
          var cox = cca * 0.014, coz = csa * 0.014;
          var ch = 0.056 + (cb % 2) * 0.014;
          var cdx = -csa * 0.007, cdz = cca * 0.007;
          cv.push(cox - cdx, 0, coz - cdz,  cox + cdx, 0, coz + cdz,  cox + cca * 0.012, ch, coz + csa * 0.012);
          cn.push(0, 1, 0,  0, 1, 0,  0, 1, 0);
          ccArr.push(0.76, 0.72, 0.56,  0.76, 0.72, 0.56,  1.0, 0.96, 0.80);
        }
        cropGeo.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3));
        cropGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
        cropGeo.setAttribute('color', new THREE.Float32BufferAttribute(ccArr, 3));
        var cropMat = attachFoliageShader(new THREE.MeshStandardMaterial({
          color: 0xffffff, vertexColors: true, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.0, side: THREE.DoubleSide
        }), 0.022);
        disposables.geometries.push(cropGeo);
        disposables.materials.push(cropMat);
        var cropIM = new THREE.InstancedMesh(cropGeo, cropMat, vegCollectors.cropRows.length);
        cropIM.name = 'crops';
        cropIM.receiveShadow = true;
        for (var cri = 0; cri < vegCollectors.cropRows.length; cri++) {
          var crItem = vegCollectors.cropRows[cri];
          vDummy.position.set(crItem.x, crItem.y, crItem.z);
          vDummy.rotation.set(0, crItem.ry, 0);
          vDummy.scale.set(crItem.sx, crItem.sy, crItem.sz);
          vDummy.updateMatrix();
          cropIM.setMatrixAt(cri, vDummy.matrix);
          vCol.setHex(crItem.hex);
          cropIM.setColorAt(cri, vCol);
        }
        cropIM.instanceMatrix.needsUpdate = true;
        if (cropIM.instanceColor) cropIM.instanceColor.needsUpdate = true;
        worldGroup.add(cropIM);
        vegStats.cropRows = vegCollectors.cropRows.length;
      }

      var masonryGeo = new THREE.BoxGeometry(1.0, 1.0, 1.0);
      var masonryStoneMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pbr.cobble.albedo,
        normalMap: pbr.cobble.normal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.95,
        metalness: 0.01,
        envMapIntensity: 0.06
      });
      var masonryBrickMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pbr.brick.albedo,
        normalMap: pbr.brick.normal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.94,
        metalness: 0.01,
        envMapIntensity: 0.06
      });
      disposables.geometries.push(masonryGeo);
      disposables.materials.push(masonryStoneMat, masonryBrickMat);

      function buildMasonryPoolIM(name, poolKey, mat, list) {
        if (!list.length) return null;
        var im = new THREE.InstancedMesh(masonryGeo, mat, list.length);
        im.name = name;
        im.castShadow = true;
        im.receiveShadow = true;
        for (var i = 0; i < list.length; i++) {
          var it = list[i];
          blockDummy.position.set(it.x, it.y, it.z);
          blockDummy.rotation.set(it.rx, it.ry, it.rz);
          blockDummy.scale.set(it.sx, it.sy, it.sz);
          blockDummy.updateMatrix();
          im.setMatrixAt(i, blockDummy.matrix);
          blockCol.setRGB(it.r, it.g, it.b);
          im.setColorAt(i, blockCol);
          destructibleItems.push(it);
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        worldGroup.add(im);
        destructiblePools[poolKey] = im;
        return im;
      }

      buildMasonryPoolIM('masonryStone', 'stone', masonryStoneMat, masonryPools.stone);
      buildMasonryPoolIM('masonryBrick', 'brick', masonryBrickMat, masonryPools.brick);

      rubbleBlockIM = new THREE.InstancedMesh(masonryGeo, masonryStoneMat, 360);
      rubbleBlockIM.name = 'rubbleBlock';
      rubbleBlockIM.count = 0;
      rubbleBlockIM.castShadow = true;
      rubbleBlockIM.receiveShadow = true;
      rubbleBlockIM.frustumCulled = false;
      worldGroup.add(rubbleBlockIM);

      var rubbleBagGeo = Props ? Props.createSandbagGeometry(THREE) : new THREE.BoxGeometry(0.42, 0.14, 0.21);
      var rubbleBagMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pbr.jute.albedo,
        normalMap: pbr.jute.normal,
        roughness: 0.96,
        metalness: 0.01,
        envMapIntensity: 0.04
      });
      disposables.geometries.push(rubbleBagGeo);
      disposables.materials.push(rubbleBagMat);
      rubbleBagIM = new THREE.InstancedMesh(rubbleBagGeo, rubbleBagMat, 240);
      rubbleBagIM.name = 'rubbleBag';
      rubbleBagIM.count = 0;
      rubbleBagIM.castShadow = true;
      rubbleBagIM.receiveShadow = true;
      rubbleBagIM.frustumCulled = false;
      worldGroup.add(rubbleBagIM);

      // Verlustfreie Optimierung: Hero-Baeume gleicher Variante instanzieren,
      // grosse Instanzgruppen raeumlich in Cluster teilen (Frustum-Culling je Cluster).
      // Deaktiviert: Diese nachträgliche Instanzierung erstellt nur eine statische Kopie der Bäume und
      // Instanzen. Spätere Einzeländerungen durch Zerstörung und das Freiräumen der Lagerplätze werden
      // nicht auf die neuen Instanz-Meshes übertragen; deshalb bleiben die ursprünglichen Objekte aktiv.
      if (false) (function optimizeTreeDraws() {
        worldGroup.updateMatrixWorld(true);
        var groups = {};
        spawnedTrees.forEach(function (entry) {
          var g = entry.group;
          if (!g) return;
          g.children.forEach(function (m) {
            if (!m.isMesh || m.isInstancedMesh || !m.visible) return;
            if (!m.geometry || !m.material) return;
            var key = m.geometry.uuid + '|' + m.material.uuid;
            (groups[key] = groups[key] || []).push(m);
          });
        });
        Object.keys(groups).forEach(function (key) {
          var list = groups[key];
          if (list.length < 2) return;
          var src = list[0];
          var im = new THREE.InstancedMesh(src.geometry, src.material, list.length);
          im.name = 'tree';
          im.castShadow = src.castShadow;
          im.receiveShadow = src.receiveShadow;
          if (src.customDepthMaterial) im.customDepthMaterial = src.customDepthMaterial;
          for (var i = 0; i < list.length; i++) {
            im.setMatrixAt(i, list[i].matrixWorld);
            list[i].visible = false;
          }
          im.instanceMatrix.needsUpdate = true;
          im.computeBoundingSphere();
          worldGroup.add(im);
        });

        var CELL = 4.0;
        var candidates = [];
        worldGroup.children.forEach(function (o) {
          if (o.isInstancedMesh && o.count >= 12 && o.visible && o.geometry && o.geometry.getAttribute('color')) candidates.push(o);
        });
        candidates.forEach(function (im) {
          var buckets = {};
          var m = new THREE.Matrix4();
          var col = new THREE.Color();
          for (var i = 0; i < im.count; i++) {
            im.getMatrixAt(i, m);
            var cx = Math.floor(m.elements[12] / CELL);
            var cz = Math.floor(m.elements[14] / CELL);
            var bk = cx + ':' + cz;
            (buckets[bk] = buckets[bk] || []).push(i);
          }
          var keys = Object.keys(buckets);
          if (keys.length < 2) return;
          keys.forEach(function (bk) {
            var ids = buckets[bk];
            var part = new THREE.InstancedMesh(im.geometry, im.material, ids.length);
            part.name = im.name || 'tree';
            part.castShadow = im.castShadow;
            part.receiveShadow = im.receiveShadow;
            if (im.customDepthMaterial) part.customDepthMaterial = im.customDepthMaterial;
            for (var j = 0; j < ids.length; j++) {
              im.getMatrixAt(ids[j], m);
              part.setMatrixAt(j, m);
              if (im.instanceColor) {
                im.getColorAt(ids[j], col);
                part.setColorAt(j, col);
              }
            }
            part.instanceMatrix.needsUpdate = true;
            if (part.instanceColor) part.instanceColor.needsUpdate = true;
            part.computeBoundingSphere();
            worldGroup.add(part);
          });
          im.visible = false;
          worldGroup.remove(im);
        });
      })();

      if (destructionHits.length > 0) {
        for (var rhi = 0; rhi < destructionHits.length; rhi++) {
          var rh = destructionHits[rhi];
          applyDestructionHit(rh.wx, rh.wz, rh.radius, rh.hitSeed, { isReplay: true, instantSettle: true });
        }
      }

      buildGroundClutter(rng, analysis);
      (function clearSceneryAreas() {
        var zero = new THREE.Matrix4();
        zero.makeScale(0, 0, 0);
        var m = new THREE.Matrix4();
        worldGroup.updateMatrixWorld(true);
        worldGroup.children.slice().forEach(function (o) {
          if (o === currentTerrainMesh || o.name === 'supportCamoScenery' || o.name === 'supportCamoPosition') return;
          if (o.name === 'tree' || o.name === 'hedge' || o.name === 'house') {
            if (!o.isInstancedMesh) {
              if (inScenerySite(o.position.x, o.position.z, o.name === 'tree' ? 0.18 : 0.03)) o.visible = false;
              return;
            }
          }
          // Kleine zusammengesetzte Objekte wie Heuhaufen, Zäune und Felsen entfernen.
          if (!o.isInstancedMesh && o.isGroup && o.name !== 'tree') {
            var groupBox = new THREE.Box3().setFromObject(o);
            if (!groupBox.isEmpty() && groupBox.max.x - groupBox.min.x < 2.0 && groupBox.max.z - groupBox.min.z < 2.0) {
              for (var gi = 0; gi < scenerySites.length; gi++) {
                var gs = scenerySites[gi];
                var gx0 = gs.cz < 0 ? gs.cx - 0.79 : gs.cx - gs.hx - 0.085;
                var gx1 = gs.cz < 0 ? gs.cx + gs.hx + 0.085 : gs.cx + 0.79;
                if (groupBox.max.x > gx0 && groupBox.min.x < gx1 &&
                    groupBox.max.z > gs.cz - gs.hz - 0.085 && groupBox.min.z < gs.cz + gs.hz + 0.085) {
                  o.visible = false;
                  return;
                }
              }
            }
          }
          o.traverse(function (im) {
            if (!im.isInstancedMesh) return;
            var changed = false;
            var margin = im.name === 'tree' ? 0.16 : (im.name === 'hedge' || im.name === 'hedgeBank' ? 0.08 : 0.015);
            if (!im.geometry.boundingBox) im.geometry.computeBoundingBox();
            var ib = new THREE.Box3();
            for (var i = 0; i < im.count; i++) {
              im.getMatrixAt(i, m);
              m.premultiply(im.matrixWorld);
              var e = m.elements;
              var overlaps = inScenerySite(e[12], e[14], margin);
              if (!overlaps && im.geometry.boundingBox) {
                ib.copy(im.geometry.boundingBox).applyMatrix4(m);
                var smallInstance = ib.max.y - ib.min.y < 0.30 && ib.max.x - ib.min.x < 0.65 && ib.max.z - ib.min.z < 0.65;
                for (var qi = 0; smallInstance && qi < scenerySites.length; qi++) {
                  var q = scenerySites[qi];
                  var minX = q.cz < 0 ? q.cx - 0.79 : q.cx - q.hx - 0.085;
                  var maxX = q.cz < 0 ? q.cx + q.hx + 0.085 : q.cx + 0.79;
                  if (ib.max.x > minX && ib.min.x < maxX &&
                      ib.max.z > q.cz - q.hz - 0.085 && ib.min.z < q.cz + q.hz + 0.085) {
                    overlaps = true; break;
                  }
                }
              }
              if (!overlaps) continue;
              // Bäume haben oft einen unbenannten Stamm und eigene Kronen.
              im.setMatrixAt(i, zero);
              changed = true;
            }
            if (changed) im.instanceMatrix.needsUpdate = true;
          });
        });
      })();
      if (lastOccupiedNml.length) syncOccupiedNmlPads(lastOccupiedNml);
    }

    buildWorld();
    applyTimeOfDay(currentTod);

    // Asynchrones Lazy-Loading aller CC0-glTF-Modelle -> sobald geladen, sofort Kronen & Props einhängen!
    if (loaders.gltf) {
      var totalModels = modelSpecs.length;
      var loadedCount = 0;
      var doneOne = function () {
        loadedCount++;
        if (onProgress) onProgress(loadedCount, totalModels);
        if (gltfTemplates.shrub02 && gltfTemplates.shrub03) {
          spawnedTrees.forEach(attachTreeCrown);
        }
        if (loadedCount >= totalModels && onReady) onReady();
      };
      modelSpecs.forEach(function (spec) {
        loaders.gltf.load(ASSET_BASE + spec.url, function (gltf) {
          var root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
          if (root) {
            root.traverse(function (n) {
              if (n.isMesh) {
                n.castShadow = true;
                n.receiveShadow = true;
              }
            });
            gltfTemplates[spec.key] = root;
            for (var i = pendingGltfSpawns.length - 1; i >= 0; i--) {
              var sp = pendingGltfSpawns[i];
              if (sp.key === spec.key) {
                queueGltf(sp.key, sp.x, sp.z, sp.scale, sp.rotY, sp.yOff, sp.tintHex);
                pendingGltfSpawns.splice(i, 1);
              }
            }
          }
          doneOne();
        }, undefined, doneOne);
      });
    } else if (onReady) {
      setTimeout(onReady, 0);
    }

    var fx = createFx3DSystem(THREE, scene, disposables);

    var ambience = null;
    if (global.DCTable3DAmbience && typeof document !== 'undefined') {
      try {
        ambience = global.DCTable3DAmbience.create({
          THREE: THREE, scene: scene, disposables: disposables, quality: quality, timeOfDay: currentTod,
          getHeightAt: function (x, z) { return getHeightAt(x, z); },
          scenerySites: scenerySites, windUniforms: windUniforms, groundLightUniforms: groundLightUniforms,
          onBlast: function (x, z, r) { triggerSupportBlast(x, z, r); }
        });
      } catch (eAmb) { ambience = null; if (global.console) console.warn('ambience', eAmb); }
    }

    var lastElapsed = 0;
    function update(elapsedSec, rm) {
      var el = typeof elapsedSec === 'number' ? elapsedSec : 0;
      var dt = Math.min(0.08, Math.max(0.004, el - lastElapsed || 0.016));
      var ambienceDt = lastElapsed > 0 && el > lastElapsed ? el - lastElapsed : dt;
      lastElapsed = el;
      lastElapsedSec = el;
      if (activeDebris.length > 0) {
        var dirtyBlock = false, dirtyBag = false;
        for (var ai = 0; ai < activeDebris.length; ai++) {
          var d = activeDebris[ai];
          if (d.settled) continue;
          var t = el - d.startTime;
          var f;
          if (t >= d.duration) {
            d.settled = true;
            f = { x: d.restX, y: d.restY, z: d.restZ, rx: d.restRx, ry: d.restRy, rz: d.restRz };
          } else {
            var u = Math.max(0, t / d.duration) * (d.frames.length - 1);
            var i0 = Math.floor(u), i1 = Math.min(d.frames.length - 1, i0 + 1);
            var frac = u - i0;
            var f0 = d.frames[i0], f1 = d.frames[i1];
            f = {
              x: f0.x + (f1.x - f0.x) * frac,
              y: f0.y + (f1.y - f0.y) * frac,
              z: f0.z + (f1.z - f0.z) * frac,
              rx: f0.rx + (f1.rx - f0.rx) * frac,
              ry: f0.ry + (f1.ry - f0.ry) * frac,
              rz: f0.rz + (f1.rz - f0.rz) * frac
            };
          }
          _debrisDummy.position.set(f.x, f.y, f.z);
          _debrisDummy.rotation.set(f.rx, f.ry, f.rz);
          _debrisDummy.scale.set(d.sx, d.sy, d.sz);
          _debrisDummy.updateMatrix();
          d.im.setMatrixAt(d.rIdx, _debrisDummy.matrix);
          if (d.im === rubbleBlockIM) dirtyBlock = true;
          else if (d.im === rubbleBagIM) dirtyBag = true;
        }
        if (dirtyBlock && rubbleBlockIM) rubbleBlockIM.instanceMatrix.needsUpdate = true;
        if (dirtyBag && rubbleBagIM) rubbleBagIM.instanceMatrix.needsUpdate = true;
      }
      windUniforms.uTime.value = rm ? 0.0 : el;
      updateSupportCloth(el, rm, arguments.length > 2 ? arguments[2] : null);
      fx.update(dt);
      if (currentTod === 'night' && typeof campLights !== 'undefined') {
        for (var cli = 0; cli < campLights.length; cli++) {
          var camp = campLights[cli];
          camp.position.y = getHeightAt(camp.position.x, camp.position.z) + 0.9;
        }
      }
      if (ambience) {
        var pxScale = 600;
        if (opts.renderer && arguments.length > 2 && arguments[2]) {
          var cam3 = arguments[2];
          var vh = (opts.renderer.domElement && opts.renderer.domElement.height) || 760;
          pxScale = vh / (2 * Math.tan(THREE.MathUtils.degToRad(cam3.fov || 44) / 2));
        }
        ambience.update(ambienceDt, rm, pxScale, arguments.length > 2 ? arguments[2] : null);
      }
    }
    function spawnFx3D(kind, pos, fxOpts) {
      if (!pos) return;
      var k = (fxOpts && fxOpts.intensity) || 1.0;
      fx.spawnExplosion(pos.x, getHeightAt(pos.x, pos.z) + 0.1, pos.z, k);
      if (kind === 'explosion' || kind === 'artillery' || kind === 'heavy') {
        addTerrainCrater(pos.x, pos.z, 0.42 * k);
      } else {
        triggerSupportBlast(pos.x, pos.z, 0.36 * k);
      }
    }

    // ---------- Tarnnetz-Tuchphysik (rein visuell, Fixed-Step 1/60, Seed = Brett-Seed) ----------


    // Robuste Netzdarstellung: echte, duenne Kordel-Geometrie (Rautennetz) statt Alpha-Textur.
    // Die Alpha-Textur verschwand im Renderer vollstaendig; Kordeln aus Geometrie bleiben sichtbar.
    function buildSupportCordGeometry(V) {
      var nx = V.nx, nz = V.nz;
      var gx = V.gx, gz = V.gz;
      var spacing = 0.20 / WORLD_METRES_PER_UNIT; // 20 cm Maschenweite
      var halfW = 0.00110;  // ~4 cm Kordelbreite
      var pos = [], col = [], bind = [], indices = [];
      function restAt(x, z) {
        var fx = (x + nx) / (2 * nx) * gx;
        var fz = (z + nz) / (2 * nz) * gz;
        var i0 = Math.max(0, Math.min(gx - 1, Math.floor(fx)));
        var j0 = Math.max(0, Math.min(gz - 1, Math.floor(fz)));
        var tx = Math.max(0, Math.min(1, fx - i0)), tz = Math.max(0, Math.min(1, fz - j0));
        var stride = gx + 1;
        var ids = [i0 + j0 * stride, i0 + 1 + j0 * stride, i0 + (j0 + 1) * stride, i0 + 1 + (j0 + 1) * stride];
        var w = [(1 - tx) * (1 - tz), tx * (1 - tz), (1 - tx) * tz, tx * tz];
        var y = 0;
        for (var q = 0; q < 4; q++) y += V.netPos[ids[q] * 3 + 1] * w[q];
        return { y: y, ids: ids, w: w };
      }
      function pushV(x, y, z, b, shade) {
        var cx = Math.max(-nx, Math.min(nx, x)), cz = Math.max(-nz, Math.min(nz, z));
        if (cx !== x || cz !== z) {
          x = cx; z = cz; b = restAt(x, z); y = b.y + 0.00025;
        }
        pos.push(x, y, z);
        col.push(0.78 * shade, 0.72 * shade, 0.50 * shade);
        bind.push(b.ids[0], b.ids[1], b.ids[2], b.ids[3], b.w[0], b.w[1], b.w[2], b.w[3], y - b.y);
      }
      function clipDiag(c, sign) {
        // sign +1: x - z = c ; sign -1: x + z = c
        var pts = [];
        function add(x, z) {
          if (x < -nx - 1e-6 || x > nx + 1e-6 || z < -nz - 1e-6 || z > nz + 1e-6) return;
          for (var i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] - x) < 1e-6 && Math.abs(pts[i][1] - z) < 1e-6) return;
          pts.push([x, z]);
        }
        if (sign > 0) {
          add(-nx, -nx - c); add(nx, nx - c); add(c - nz, -nz); add(c + nz, nz);
        } else {
          add(-nx, c + nx); add(nx, c - nx); add(c + nz, -nz); add(c - nz, nz);
        }
        if (pts.length < 2) return null;
        return [pts[0], pts[1]];
      }
      var diag = Math.sqrt(2);
      var cMin = -(nx + nz), cMax = nx + nz;
      for (var fam = 0; fam < 2; fam++) {
        var sign = fam === 0 ? 1 : -1;
        for (var c = cMin; c <= cMax; c += spacing * diag) {
          var seg = clipDiag(c, sign);
          if (!seg) continue;
          var ax = seg[0][0], az = seg[0][1], bx = seg[1][0], bz = seg[1][1];
          var len = Math.hypot(bx - ax, bz - az);
          if (len < 0.004) continue;
          var steps = Math.max(1, Math.ceil(len / 0.075));
          var dx = (bx - ax) / len, dz = (bz - az) / len;
          var px = -dz * halfW, pz = dx * halfW;
          var shade = 0.92 + ((Math.round(c * 1000) % 7) + 7) % 5 * 0.03;
          for (var k = 0; k < steps; k++) {
            var t0 = k / steps, t1 = (k + 1) / steps;
            var x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
            var x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
            var b00 = restAt(x0 - px, z0 - pz), b01 = restAt(x0 + px, z0 + pz);
            var b10 = restAt(x1 - px, z1 - pz), b11 = restAt(x1 + px, z1 + pz);
            var baseIndex = pos.length / 3;
            pushV(x0 - px, b00.y + 0.00025, z0 - pz, b00, shade);
            pushV(x0 + px, b01.y + 0.00025, z0 + pz, b01, shade);
            pushV(x1 + px, b11.y + 0.00025, z1 + pz, b11, shade);
            pushV(x1 - px, b10.y + 0.00025, z1 - pz, b10, shade);
            indices.push(baseIndex, baseIndex + 2, baseIndex + 1, baseIndex, baseIndex + 3, baseIndex + 2);
          }
        }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      g.userData.cordBind = new Float32Array(bind);
      disposables.geometries.push(g);
      return g;
    }

    function initSupportCloth(slot) {
      var V = slot.variant;
      var gx = V.gx, gz = V.gz;
      var count = (gx + 1) * (gz + 1);
      var rest = new Float32Array(V.netPos);
      var c = {
        gx: gx, gz: gz, count: count, stride: gx + 1,
        rest: rest,
        pos: new Float32Array(rest),
        prev: new Float32Array(rest),
        pin: new Uint8Array(count),
        cons: [],
        strips: V.strips,
        active: V.cloth,
        blasts: [],
        maxLift: 0
      };
      for (var j = 0; j <= gz; j++) {
        for (var i = 0; i <= gx; i++) {
          var k = i + j * c.stride;
          if (V.tent ? V.pins[k] : (i === 0 || j === 0 || i === gx || j === gz)) c.pin[k] = 1;
        }
      }
      function addCon(a, b, stiff) {
        var dx = rest[a * 3] - rest[b * 3], dy = rest[a * 3 + 1] - rest[b * 3 + 1], dz = rest[a * 3 + 2] - rest[b * 3 + 2];
        c.cons.push(a, b, Math.sqrt(dx * dx + dy * dy + dz * dz), stiff);
      }
      for (var j2 = 0; j2 <= gz; j2++) {
        for (var i2 = 0; i2 <= gx; i2++) {
          var k2 = i2 + j2 * c.stride;
          if (i2 < gx) addCon(k2, k2 + 1, 1.0);
          if (j2 < gz) addCon(k2, k2 + c.stride, 1.0);
          if (i2 < gx && j2 < gz) { addCon(k2, k2 + c.stride + 1, 0.9); addCon(k2 + 1, k2 + c.stride, 0.9); }
          if (i2 + 2 <= gx) addCon(k2, k2 + 2, 0.35);
          if (j2 + 2 <= gz) addCon(k2, k2 + 2 * c.stride, 0.35);
        }
      }
      slot.cloth = c;
      writeSupportCloth(slot, 0);
    }

    function clothSurface(c, x, z, V, out) {
      var fx = (x + V.nx) / (2 * V.nx) * c.gx;
      var fz = (z + V.nz) / (2 * V.nz) * c.gz;
      var i0 = Math.max(0, Math.min(c.gx - 1, Math.floor(fx)));
      var j0 = Math.max(0, Math.min(c.gz - 1, Math.floor(fz)));
      var tx = Math.max(0, Math.min(1, fx - i0)), tz = Math.max(0, Math.min(1, fz - j0));
      var ids = [i0 + j0 * c.stride, i0 + 1 + j0 * c.stride, i0 + (j0 + 1) * c.stride, i0 + 1 + (j0 + 1) * c.stride];
      var w = [(1 - tx) * (1 - tz), tx * (1 - tz), (1 - tx) * tz, tx * tz];
      out[0] = out[1] = out[2] = 0;
      for (var q = 0; q < 4; q++) {
        out[0] += c.pos[ids[q] * 3] * w[q];
        out[1] += c.pos[ids[q] * 3 + 1] * w[q];
        out[2] += c.pos[ids[q] * 3 + 2] * w[q];
      }
    }

    function fastClothNormals(g) {
      var p = g.attributes.position.array;
      var na = g.attributes.normal;
      if (!na) {
        na = new THREE.Float32BufferAttribute(new Float32Array(p.length), 3);
        g.setAttribute('normal', na);
      }
      var n = na.array;
      n.fill(0);
      var idx = g.index ? g.index.array : null;
      var count = idx ? idx.length : p.length / 3;
      for (var i = 0; i < count; i += 3) {
        var a = (idx ? idx[i] : i) * 3;
        var b = (idx ? idx[i + 1] : i + 1) * 3;
        var c = (idx ? idx[i + 2] : i + 2) * 3;
        var ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
        var vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        var x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        n[a] += x; n[a + 1] += y; n[a + 2] += z;
        n[b] += x; n[b + 1] += y; n[b + 2] += z;
        n[c] += x; n[c + 1] += y; n[c + 2] += z;
      }
      for (var j = 0; j < n.length; j += 3) {
        var l = Math.sqrt(n[j] * n[j] + n[j + 1] * n[j + 1] + n[j + 2] * n[j + 2]);
        if (l > 0) { n[j] /= l; n[j + 1] /= l; n[j + 2] /= l; }
        else { n[j] = 0; n[j + 1] = 1; n[j + 2] = 0; }
      }
      na.needsUpdate = true;
    }

    // Traeger und Stoff bleiben auch bei der Druckwelle getrennt; die Woelbung bleibt erhalten.
    function supportCarrierY(y) {
      if (y <= 0.018) return y;
      return 0.018 + (Math.min(y, CLOTH_MAX_Y + 0.00025) - 0.018) * (0.010 / (CLOTH_MAX_Y + 0.00025 - 0.018));
    }

    // Streifen werden einmalig exakt am Netzrand zugeschnitten und anschließend an das Tuch gebunden.
    function buildSupportScrimGeometry(V) {
      if (!V.scrimData) {
        var vertices = [], indices = [];
        var gx = V.gx, gz = V.gz, stride = gx + 1;
        function clip(poly, axis, limit, sign) {
          var out = [];
          for (var i = 0; i < poly.length; i++) {
            var a = poly[i], b = poly[(i + 1) % poly.length];
            var da = sign * a[axis] - limit, db = sign * b[axis] - limit;
            var ia = da <= 1e-10, ib = db <= 1e-10;
            if (ia) out.push(a);
            if (ia !== ib) {
              var t = da / (da - db);
              var q = {};
              for (var k = 0; k < 5; k++) q[k] = a[k] + (b[k] - a[k]) * t;
              out.push(q);
            }
          }
          return out;
        }
        V.strips.forEach(function (st, si) {
          var ca = Math.cos(st.ang), sa = Math.sin(st.ang);
          var cu = (st.cell % 4) / 4, cv = Math.floor(st.cell / 4) / 2;
          function vertex(u, v) {
            var along = (u * 2 - 1) * st.len / 2;
            var across = (v * 2 - 1) * st.wid / 2;
            if (st.twisted) across *= 1 - 0.48 * u;
            var uu = st.flip ? 1 - u : u, vv = st.flip ? 1 - v : v;
            return [
              st.x + along * ca - across * sa,
              st.z + along * sa + across * ca,
              cu + (0.02 + 0.96 * uu) * 0.25,
              1 - (cv + (0.02 + 0.96 * vv) * 0.5),
              u
            ];
          }
          for (var part = 0; part < 2; part++) {
            var u0 = part / 2, u1 = (part + 1) / 2;
            var poly = [vertex(u0, 0), vertex(u1, 0), vertex(u1, 1), vertex(u0, 1)];
            poly = clip(poly, 0, V.nx - 0.003, 1);
            poly = clip(poly, 0, V.nx - 0.003, -1);
            poly = clip(poly, 1, V.nz - 0.003, 1);
            poly = clip(poly, 1, V.nz - 0.003, -1);
            if (poly.length < 3) continue;
            var base = vertices.length;
            poly.forEach(function (q) {
              var fx = (q[0] + V.nx) / (2 * V.nx) * gx;
              var fz = (q[1] + V.nz) / (2 * V.nz) * gz;
              var i0 = Math.max(0, Math.min(gx - 1, Math.floor(fx)));
              var j0 = Math.max(0, Math.min(gz - 1, Math.floor(fz)));
              var tx = Math.max(0, Math.min(1, fx - i0)), tz = Math.max(0, Math.min(1, fz - j0));
              var b0 = i0 + j0 * stride, b1 = b0 + stride;
              vertices.push({
                u: q[2], v: q[3], f: q[4], st: si,
                ids: [b0 * 3, (b0 + 1) * 3, b1 * 3, (b1 + 1) * 3],
                w: [(1 - tx) * (1 - tz), tx * (1 - tz), (1 - tx) * tz, tx * tz]
              });
            });
            for (var j = 1; j < poly.length - 1; j++) {
              var a = poly[0], b = poly[j], c = poly[j + 1];
              var area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
              if (Math.abs(area) < 1e-12) continue;
              if (area < 0) indices.push(base, base + j, base + j + 1);
              else indices.push(base, base + j + 1, base + j);
            }
          }
        });

        var count = vertices.length;
        var ids = new Uint32Array(count * 4), weights = new Float32Array(count * 4);
        var uv = new Float32Array(count * 2), colors = new Float32Array(count * 3);
        var lift = new Float32Array(count), flutter = new Float32Array(count), phases = new Float32Array(count);
        vertices.forEach(function (q, i) {
          var st = V.strips[q.st];
          for (var k = 0; k < 4; k++) { ids[i * 4 + k] = q.ids[k]; weights[i * 4 + k] = q.w[k]; }
          uv[i * 2] = q.u; uv[i * 2 + 1] = q.v;
          var shade = st.twisted ? 1 - 0.16 * q.f : 1;
          colors[i * 3] = st.col[0] * shade;
          colors[i * 3 + 1] = st.col[1] * shade;
          colors[i * 3 + 2] = st.col[2] * shade;
          lift[i] = 0.0010 + st.layer + (st.twisted ? 0.0008 * q.f : 0);
          flutter[i] = (st.twisted ? 0.0020 : 0.0010) * (0.2 + 0.8 * q.f);
          phases[i] = st.phase + st.x * 9;
        });
        V.scrimData = { count: count, ids: ids, weights: weights, uv: uv, colors: colors, lift: lift, flutter: flutter, phases: phases, indices: indices };
      }
      var d = V.scrimData;
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(d.count * 3), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv.slice(), 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(d.colors.slice(), 3));
      g.setIndex(d.indices.slice());
      disposables.geometries.push(g);
      return g;
    }

    // Feldzelte und abgespannte Planen. Maßstab: 1 u = 18 m.
    function drawTentCanvas(ctx, w, h, fabric) {
      var rng = mulberry32(1940 + fabric.length * 31 + fabric.charCodeAt(0));
      var img = ctx.createImageData(w, h);
      var bases = { olive:[91,99,57], grey:[112,116,103], brown:[139,108,73], splinter:[150,139,91] };
      var base = bases[fabric] || bases.olive;
      function shard(x, y, salt) {
        var a = x * 5.0 + y * 1.7, b = -x * 1.9 + y * 4.3;
        var ix = Math.floor(a), iy = Math.floor(b);
        var s = Math.sin(ix * 127.1 + iy * 311.7 + salt * 74.7) * 43758.5453;
        var r = s - Math.floor(s);
        var fx = a - ix, fy = b - iy;
        return (fx + fy * (r > .5 ? .75 : -.55)) > .48 ? r : 1-r;
      }
      for (var py = 0; py < h; py++) {
        for (var px = 0; px < w; px++) {
          var panel = px < w / 2 ? 0 : 1;
          var u = (px % (w / 2)) / (w / 2), v = py / h;
          var c = base.slice();
          if (fabric === 'splinter') {
            var s1 = shard(u * 2.2 + panel * .37, v * 2.2, 1);
            var s2 = shard(u * 1.8 + .21, v * 1.9 + panel * .29, 3);
            if (s1 < .34) c = [80, 91, 53];
            else if (s1 > .69) c = [111, 79, 52];
            if (s2 > .72 && s1 >= .34 && s1 <= .69) c = [104, 106, 65];
            var rain = Math.sin((u * 150 + Math.floor(v * 18) * 1.7) * Math.PI) ;
            var dash = Math.sin(v * 113 + Math.floor(u * 35) * 2.3);
            if (rain > .82 && dash > .15) { c[0] *= .76; c[1] *= .78; c[2] *= .74; }
          }
          var weave = ((px + py) % 2 === 0 ? 1.025 : .975) * (py % 3 === 0 ? .975 : 1);
          var grain = 1 + (rng() - .5) * .09;
          var wash = 1 + .045 * Math.sin(u * 17 + v * 8) * Math.sin(v * 13 - u * 5);
          var f = weave * grain * wash;
          var ds = [];
          if (panel === 0) {
            ds.push(Math.abs(u - .5) * 2);
            [.02, .25, .5, .75, .98].forEach(function (q) { ds.push(Math.abs(v - q)); });
            ds.push(Math.abs(u - .035) * 1.4, Math.abs(u - .965) * 1.4);
          } else {
            ds.push(Math.abs(u - .5), Math.abs(u - .25), Math.abs(u - .75));
            ds.push(Math.abs(v - .06), Math.abs(v - .95));
          }
          for (var di = 0; di < ds.length; di++) {
            var d = ds[di];
            if (d < .0035) f *= .68;
            else if (d < .010) f *= .88;
            else if (d < .017 && ((px + py) % 8 < 4)) f *= 1.13;
          }
          var hem = panel === 0 ? Math.min(u, 1-u) : 1-v;
          if (hem < .11) {
            var damp = Math.pow(1 - hem / .11, 1.4);
            f *= 1 - .30 * damp;
            c[0] *= 1 - .04 * damp;
          }
          var k = (py * w + px) * 4;
          img.data[k] = Math.min(255, c[0] * f);
          img.data[k+1] = Math.min(255, c[1] * f);
          img.data[k+2] = Math.min(255, c[2] * f);
          img.data[k+3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    function makeTentVariant(type, fabric, formOverride) {
      var D = TENT_DEFS[formOverride || type];
      var gx = quality === 'high' ? 12 : (quality === 'medium' ? 8 : 4);
      var gz = quality === 'high' ? 12 : (quality === 'medium' ? 8 : 4);
      var nx = D.width / 2, nz = D.length / 2, H = D.height;
      var stride = gx + 1;
      var netPos = [], pins = [], normals = [];
      var sideLow = D.form === 'aframe' ? H * .43 : 0;
      function idx(i,j) { return i + j * stride; }
      for (var j=0;j<=gz;j++) {
        for (var i=0;i<=gx;i++) {
          var u=i/gx*2-1, v=j/gz*2-1;
          var au=Math.abs(u), x=u*nx, z=v*nz, y;
          var along=Math.sin(Math.PI*j/gz);
          if (D.form === 'leanto') {
            var q=j/gz;
            y=H*(.30+.70*q);
            var env=Math.sin(Math.PI*i/gx)*Math.sin(Math.PI*q);
            y -= H*.045*env;
            y += H*.009*Math.sin(i/gx*Math.PI*8 + q*2)*env;
            normals.push(0, (D.length)/Math.hypot(D.length,H*.70), -H*.70/Math.hypot(D.length,H*.70));
          } else {
            y=sideLow + (H-sideLow)*(1-au);
            var pan=Math.sin(Math.PI*au);
            y -= H*.055*pan*(.45+.55*along);
            y -= H*.025*along*(1-au);
            y += H*.010*Math.sin(j/gz*Math.PI*10 + au*3)*pan*along;
            x -= (u===0?0:(u<0?-1:1)) * H*.018*pan;
            var sl=(H-sideLow)/nx, ll=Math.hypot(1,sl);
            var sg=u<0?-1:(u>0?1:0);
            if(sg===0) normals.push(0,1,0);
            else normals.push(sg*sl/ll,1/ll,0);
          }
          netPos.push(x,Math.max(.0008,y),z);
          var pin=false;
          if(D.form==='leanto') {
            pin=(j===0)||(j===gz&&(i===0||i===gx||i===gx/2))||((i===0||i===gx)&&(j===gz/2));
          } else {
            var ridge=i===gx/2;
            pin=ridge || i===0 || i===gx;
            if(D.form==='aframe') pin=ridge || ((i===0||i===gx)&&(j===0||j===gz/2||j===gz));
            if(D.form==='tent') {
              pin=ridge || i===0 || i===gx || j===0 || j===gz;
            }
          }
          pins.push(pin?1:0);
        }
      }

      var V={ tent:true,type:type,form:D.form,fabric:fabric,gx:gx,gz:gz,nx:nx,nz:nz,H:H,
        cloth:quality!=='low',netPos:netPos,pins:pins,normals:normals,strips:[] };
      function binding(fu,fv,offset,shade) {
        fu=Math.max(0,Math.min(gx,fu)); fv=Math.max(0,Math.min(gz,fv));
        var i0=Math.min(gx-1,Math.floor(fu)),j0=Math.min(gz-1,Math.floor(fv));
        var tx=fu-i0,tz=fv-j0;
        return {ids:[idx(i0,j0),idx(i0+1,j0),idx(i0,j0+1),idx(i0+1,j0+1)],
          w:[(1-tx)*(1-tz),tx*(1-tz),(1-tx)*tz,tx*tz],
          off:offset||[0,0,0],shade:shade==null?1:shade};
      }
      function restOf(b) {
        var p=[b.off[0],b.off[1],b.off[2]];
        for(var k=0;k<4;k++)for(var a=0;a<3;a++)p[a]+=netPos[b.ids[k]*3+a]*b.w[k];
        return p;
      }
      function combine(list,target,shade) {
        var p=[0,0,0], ids=[],w=[];
        list.forEach(function(e) {
          ids.push(e[0]);w.push(e[1]);
          for(var a=0;a<3;a++)p[a]+=netPos[e[0]*3+a]*e[1];
        });
        while(ids.length<4){ids.push(ids[0]);w.push(0);}
        return {ids:ids,w:w,off:[target[0]-p[0],target[1]-p[1],target[2]-p[2]],shade:shade==null?1:shade};
      }
      var canvas={verts:[],uv:[],index:[]};
      function add(mesh,b,u,v) {
        mesh.verts.push(b);mesh.uv.push(u,v);return mesh.verts.length-1;
      }
      function quad(mesh,a,b,c,d,up) {
        // a,b,c,d: Umfang a(i,j), b(i+1,j), c(i+1,j+1), d(i,j+1)
        if(up===false) mesh.index.push(a,b,c,a,c,d);
        else mesh.index.push(a,c,b,a,d,c);
      }

      // Getrennte Dachflächen ergeben einen klaren First.
      var cuts=D.form==='leanto'?[[0,gx]]:[[0,gx/2],[gx/2,gx]];
      cuts.forEach(function(cut) {
        var start=canvas.verts.length, width=cut[1]-cut[0]+1;
        for(var j=0;j<=gz;j++)for(var i=cut[0];i<=cut[1];i++) {
          var k=idx(i,j), yy=netPos[k*3+1];
          var damp=1-.24*Math.max(0,1-yy/.022);
          add(canvas,binding(i,j,null,damp),.005+.49*i/gx,.005+.99*(j/gz));
        }
        for(var j2=0;j2<gz;j2++)for(var i2=0;i2<width-1;i2++) {
          var a=start+j2*width+i2;
          quad(canvas,a,a+1,a+1+width,a+width,true);
        }
      });

      if(D.form==='tent') {
        var mid=gx/2, seg=quality==='low'?4:8;
        function endPoint(j,k,s) {
          var left=idx(k,j),right=idx(gx-k,j);
          var p=[0,1,2].map(function(a){return netPos[left*3+a]*(1-s)+netPos[right*3+a]*s;});
          return {list:[[left,1-s],[right,s]],p:p};
        }
        function endMesh(j,s0,s1,kind) {
          var start=canvas.verts.length, sign=j===0?-1:1;
          for(var k=0;k<=mid;k++)for(var m=0;m<=seg;m++) {
            var t=m/seg,s=s0+(s1-s0)*t;
            var e=endPoint(j,k,s),p=e.p.slice(),shade=1;
            if(kind==='inside') {
              p[0]*=.94;p[1]*=.94;p[2]-=sign*.006;shade=.13;
            } else if(kind==='flap') {
              var anchor=endPoint(j,k,s0).p;
              var open=Math.sin(Math.PI*Math.min(1,k/mid*.95+.025));
              p[0]=anchor[0]+t*nx*.48*(1-k/mid+.15);
              p[2]=sign*(nz+.002)+sign*(.002+.012*t*Math.min(1,H/.10))*(.35+.65*(1-k/mid));
              p[1]=anchor[1]*(1-.04*t)+.0005;
              shade=.90+.12*t;
              if(open<0)shade=1;
            } else {
              p[2]+=sign*.0007;
            }
            shade*=1-.22*Math.max(0,1-p[1]/.018);
            add(canvas,combine(e.list,p,shade),.505+.49*s,.005+.99*(1-k/mid));
          }
          for(var k2=0;k2<mid;k2++)for(var m2=0;m2<seg;m2++) {
            var a=start+k2*(seg+1)+m2,b=a+1,d=a+seg+1,c=d+1;
            if(sign>0)canvas.index.push(a,b,c,a,c,d);
            else canvas.index.push(a,c,b,a,d,c);
          }
        }
        endMesh(0,0,1,'closed');
        endMesh(gz,0,1,'inside');
        endMesh(gz,0,.43,'closed');
        endMesh(gz,.73,1,'closed');
        endMesh(gz,.73,1,'flap');

        // Dunkler Saum liegt direkt am Boden auf.
        [0,gx].forEach(function(i) {
          var start=canvas.verts.length,side=i===0?-1:1;
          for(var j=0;j<=gz;j++) {
            add(canvas,binding(i,j,null,.57),.005+.49*(i/gx),.005+.99*j/gz);
            var p=[netPos[idx(i,j)*3],netPos[idx(i,j)*3+1],netPos[idx(i,j)*3+2]];
            add(canvas,binding(i,j,[side*.005,.0003-p[1],0],.43),.005+.49*(i/gx),.005+.99*j/gz);
          }
          for(var jj=0;jj<gz;jj++) {
            var a=start+jj*2;
            canvas.index.push(a,a+2,a+1,a+1,a+2,a+3);
          }
        });
      }

      if(D.form==='leanto') {
        var bs=canvas.verts.length;
        for(var bi=0;bi<=gx;bi++) {
          var bp=netPos[idx(bi,0)*3+1];
          add(canvas,binding(bi,0,[0,0,-.0005],1),.505+.49*bi/gx,.995);
          add(canvas,binding(bi,0,[0,.0005-bp,0],.62),.505+.49*bi/gx,.005);
        }
        for(var bj=0;bj<gx;bj++) {
          var ba=bs+bj*2;
          canvas.index.push(ba,ba+1,ba+2,ba+2,ba+1,ba+3);
        }
      }

      // Spärliche Tarnstreifen liegen auf einem Teil der Dachfläche.
      var garnish={verts:[],uv:[],index:[],colors:[]};
      var gr=mulberry32(881+type.length*17+fabric.length);
      var palette=[0x39491f,0x5d6933,0x6b4e30,0x8d7b50].map(function(hex){var c=new THREE.Color(hex);return [c.r,c.g,c.b];});
      var gcount=quality==='low'?18:(quality==='medium'?32:46);
      for(var g=0;g<gcount;g++) {
        var gu,gv;
        if(D.form==='leanto'){gu=.12+.48*gr();gv=.30+.48*gr();}
        else{gu=.30+.40*gr();gv=.12+.53*gr();}
        var du=(.035+.035*gr()),dv=(.035+.035*gr());
        // Streifen unterteilen, damit sie dem First folgen.
        var st=garnish.verts.length;
        var color=palette[Math.floor(gr()*palette.length)];
        for(var part=0;part<=2;part++) {
          for(var e2=0;e2<2;e2++) {
            var uu=gu-du+du*part, vv=gv+(e2?dv:-dv)+(part-1)*du*.35;
            var cell=g%4, cu=cell/4, cv=0;
            var b=binding(uu*gx,vv*gz,null,1);
            var center=idx(Math.max(0,Math.min(gx,Math.round(uu*gx))),Math.max(0,Math.min(gz,Math.round(vv*gz))));
            b.off=[normals[center*3]*.0025,normals[center*3+1]*.0025+.0008,normals[center*3+2]*.0025];
            garnish.verts.push(b);
            garnish.uv.push(cu+(part/2)*.24+.0025,cv+.03+(e2?.44:0));
            garnish.colors.push(color[0],color[1],color[2]);
          }
        }
        for(var pp=0;pp<2;pp++) {
          var ga=st+pp*2;
          garnish.index.push(ga,ga+1,ga+2,ga+2,ga+1,ga+3);
        }
      }

      var o={v:[],uv:[],c:[]};
      function cc(hex){var c=new THREE.Color(hex);return [c.r,c.g,c.b];}
      var wood=cc(0x80613d),woodDark=cc(0x513b27),metal=cc(0x4b5139),metalDark=cc(0x292c24);
      var crate=cc(0x8b794c),sand=cc(0xa28d65),dark=cc(0x24231c);
      function pt(a,b,c,color){o.v.push.apply(o.v,a);o.v.push.apply(o.v,b);o.v.push.apply(o.v,c);for(var q=0;q<3;q++){o.uv.push(0,0);o.c.push.apply(o.c,color);}}
      function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
      function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
      function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}
      function rod(a,b,r,color,sides,r2) {
        sides=sides||6; if(r2==null)r2=r;
        var axis=norm(sub(b,a)),ref=Math.abs(axis[1])<.9?[0,1,0]:[1,0,0];
        var u=norm(cross(axis,ref)),v=cross(axis,u);
        function ring(base,t,rr){return [base[0]+rr*(u[0]*Math.cos(t)+v[0]*Math.sin(t)),base[1]+rr*(u[1]*Math.cos(t)+v[1]*Math.sin(t)),base[2]+rr*(u[2]*Math.cos(t)+v[2]*Math.sin(t))];}
        for(var j=0;j<sides;j++) {
          var t0=j/sides*Math.PI*2,t1=(j+1)/sides*Math.PI*2;
          var p0=ring(a,t0,r),p1=ring(a,t1,r),p2=ring(b,t1,r2),p3=ring(b,t0,r2);
          pt(p0,p1,p2,color);pt(p0,p2,p3,color);pt(b,p3,p2,color);pt(a,p1,p0,color);
        }
      }
      function box(x,y,z,sx,sy,sz,color) {
        var p=[];
        for(var j=0;j<8;j++)p.push([x+((j&1)?1:-1)*sx/2,y+((j&2)?1:-1)*sy/2,z+((j&4)?1:-1)*sz/2]);
        [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]].forEach(function(f,fi) {
          var sh=fi===3?1.08:(fi%2?.82:.91),c=color.map(function(q){return q*sh;});
          pt(p[f[0]],p[f[1]],p[f[2]],c);pt(p[f[0]],p[f[2]],p[f[3]],c);
        });
      }
      function crateAt(x,z,y) {
        y=y||0;
        box(x,y+.012,z,.052,.024,.034,crate);
        [-.016,.016].forEach(function(d){box(x+d,y+.0125,z,.005,.026,.036,woodDark);});
      }
      function P(i,j){var k=idx(i,j)*3;return [netPos[k],netPos[k+1],netPos[k+2]];}
      var guys=[];
      function guy(i,j,dx,dz,ratio) {
        var k=idx(i,j);pins[k]=1;
        var p=P(i,j),l=Math.hypot(dx,dz)||1;
        dx/=l;dz/=l;
        var run=Math.max(type==='pup'?.012:.020,p[1]*(ratio||1.15));
        var sx=p[0]+dx*run,sz=p[2]+dz*run;
        var attach=[sx, type==='pup'?.0045:.0065,sz];
        rod([sx-dx*.002,-.004,sz-dz*.002],[sx+dx*.003,type==='pup'?.008:.011,sz+dz*.003],type==='pup'?.0015:.0024,woodDark,5,.0014);
        guys.push({id:k,stake:attach});
      }

      var pr=type==='pup'?.0018:.0030;
      if(D.form==='leanto') {
        [0,gx].forEach(function(i) {
          var p=P(i,gz),side=i===0?-1:1;
          rod([p[0],-.004,p[2]],[p[0],p[1]+.004,p[2]],pr,wood,6);
          guy(i,gz,side*.72,.70,1.05);
          guy(i,0,side*.70,-.70,1);
          guy(i,gz/2,side,0,1.05);
        });
        rod([-nx-.006,H-.0035,nz],[nx+.006,H-.0035,nz],pr*.8,wood,6);
        [0,gx].forEach(function(i) {
          var bp=P(i,0);
          rod([bp[0],-.004,bp[2]-.003],[bp[0],bp[1]+.003,bp[2]-.003],pr*.85,wood,6);
        });
      } else {
        [0,gz].forEach(function(j) {
          var p=P(gx/2,j),sign=j===0?-1:1;
          var frontDoor=D.form==='tent'&&j===gz;
          // Vorderer Zeltpfosten steht am Rand des Eingangs leicht im Inneren.
          var px=frontDoor?-nx*.12:0;
          var pz=p[2]+(frontDoor?-.012:sign*.0025);
          rod([px,-.004,pz],[0,p[1]+.006,p[2]+sign*.004],pr,wood,6);
          guy(gx/2,j,0,sign,1.20);
        });
        rod([0,H-.003,-nz-.012],[0,H-.003,nz+.012],pr*.72,wood,6);
        [0,gx].forEach(function(i) {
          var side=i===0?-1:1;
          if(D.form==='tent') {
            [0,gz/2,gz].forEach(function(j) {
              var p=P(i,j);
              // Kurze Bodenschlaufen; Seitenabspannung weiter oben am Tuch.
              guy(i,j,side,j===0?-.25:(j===gz?.25:0),1);
            });
            var si=side<0?gx/4:gx*3/4;
            [gz/4,gz*3/4].forEach(function(j){guy(si,j,side,0,1.25);});
          } else {
            [0,gz/2,gz].forEach(function(j){guy(i,j,side,j===0?-.55:(j===gz?.55:0),1.35);});
          }
        });
      }

      if(type==='artillery') {
        [-1,1].forEach(function(sg) {
          rod([sg*.040,.023,.015],[sg*.049,.023,.015],.023,metalDark,12);
          rod([sg*.049,.023,.015],[sg*.052,.023,.015],.009,wood,8);
          rod([sg*.012,.019,.015],[sg*.043,.005,-.100],.005,metal,6);
        });
        rod([-.045,.022,.015],[.045,.022,.015],.005,metal,6);
        box(0,.035,.035,.076,.041,.006,metal);
        rod([0,.034,-.025],[0,.044,.145],.007,metal,8,.0055);
        rod([0,.044,.145],[0,.045,.158],.0075,metalDark,8);
      } else if(type==='mortar') {
        rod([0,-.001,0],[0,.004,0],.025,metalDark,12);
        rod([0,.004,-.012],[0,.057,.025],.010,metal,10);
        rod([0,.035,.009],[-.026,.001,.035],.003,metal,5);
        rod([0,.035,.009],[.026,.001,.035],.003,metal,5);
        crateAt(-.047,.055);crateAt(.048,.060);
        for(var mb=0;mb<5;mb++)box(-.064+mb*.032,.009,-.070,.030,.018,.017,sand);
      } else if(type==='ammo') {
        [-.028,.028].forEach(function(x,i) {
          crateAt(x,.025+i%2*.008,0);
          if(i<2)crateAt(x,.025,.026);
        });
        crateAt(-.02,.078,0);
        [-.04,.005].forEach(function(x){rod([x,.015,-.035],[x,.015,-.005],.014,metal,10);});
      } else if(type==='dugout') {
        var dugStart=o.v.length;
        box(0,.031,-.065,.135,.062,.024,dark);
        [-1,1].forEach(function(sg) {
          box(sg*.064,.030,-.005,.018,.060,.135,woodDark);
          rod([sg*.047,-.002,.066],[sg*.047,.064,.066],.006,wood,6);
          for(var db=0;db<3;db++)box(sg*.083,.010,-.048+db*.043,.025,.020,.039,sand);
        });
        box(0,.063,.066,.110,.013,.020,wood);
        for(var dl=0;dl<6;dl++)box(-.060+dl*.024,.064,-.025,.021,.010,.145,dl%2?wood:woodDark);
        for(var df=0;df<5;df++)box(0,.002,-.045+df*.030,.100,.004,.025,dlColor(df));
        for(var dv=dugStart;dv<o.v.length;dv+=3) {
          o.v[dv]*=.82;
          o.v[dv+1]*=.72;
          o.v[dv+2]=o.v[dv+2]*.85+.023;
        }
      }
      function dlColor(n){return n%2?wood:woodDark;}

      V.canvas=canvas;V.garnish=garnish;V.guys=guys;
      V.props=new THREE.BufferGeometry();
      V.props.setAttribute('position',new THREE.Float32BufferAttribute(o.v,3));
      V.props.setAttribute('uv',new THREE.Float32BufferAttribute(o.uv,2));
      V.props.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));
      V.props.computeVertexNormals();V.props.computeBoundingSphere();
      disposables.geometries.push(V.props);
      return V;
    }

    function tentGeometry(data,colors) {
      var g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(data.verts.length*3),3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));
      var c=[];
      data.verts.forEach(function(b,i) {
        if(colors)c.push(colors[i*3]*b.shade,colors[i*3+1]*b.shade,colors[i*3+2]*b.shade);
        else c.push(b.shade,b.shade,b.shade);
      });
      g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
      g.setIndex(data.verts.length>65535?new THREE.Uint32BufferAttribute(data.index,1):data.index);
      disposables.geometries.push(g);
      return g;
    }

    function buildTentSite(A,site,n) {
      var group=new THREE.Group();
      group.name='supportCamoScenery';
      group.position.set(site.cx,site.y,site.cz);
      group.rotation.y=site.yaw;
      group.userData.slotKey=site.key;
      group.userData.sceneryKind=site.kind;
      group.userData.shelterType=site.tent?'tent':'tarp';
      group.userData.shelterForm=site.form;
      worldGroup.add(group);
      var count=site.form==='pup'?2:1;
      for(var m=0;m<count;m++) {
        var type=site.tent?site.form:site.kind;
        var fabric=site.fabric;
        var key=[type,fabric,site.form].join(':');
        if(!A.tents[key])A.tents[key]=makeTentVariant(type,fabric,site.form);
        var V=A.tents[key];
        var unit=new THREE.Group();
        if(count===2) {
          unit.position.x=(m===0?-1:1)*.105;
          unit.position.z=(m===0?.018:-.018);
        }
        group.add(unit);
        var props=new THREE.Mesh(V.props,A.sceneryPropMat);
        props.name='supportTentPoles';
        var canvas=new THREE.Mesh(tentGeometry(V.canvas),A.tentMats[fabric]);
        canvas.name=site.tent?'supportTentCanvas':'supportTarpCanvas';
        canvas.customDepthMaterial=A.netDepth;
        var ropes=new THREE.BufferGeometry();
        var sides=4,rv=V.guys.length*sides*2,ri=[];
        for(var r=0;r<V.guys.length;r++)for(var s=0;s<sides;s++) {
          var a=r*sides*2+s,b=r*sides*2+(s+1)%sides;
          ri.push(a,b,a+sides,b,b+sides,a+sides);
        }
        ropes.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(rv*3),3));
        ropes.setIndex(ri);
        disposables.geometries.push(ropes);
        var ropeMesh=new THREE.Mesh(ropes,A.ropeMat);
        ropeMesh.name='supportTentGuys';
        ropeMesh.userData.guys=V.guys.map(function(g){return {stake:g.stake.slice(),id:g.id};});
        ropeMesh.userData.sides=sides;
        unit.add(props,canvas,ropeMesh);
        var slot={pad:site,group:group,frame:props,net:canvas,scrim:null,ropes:ropeMesh,variant:V,occupied:false};
        if(site.garnish) {
          var garnish=new THREE.Mesh(tentGeometry(V.garnish,V.garnish.colors),A.scrimMat);
          garnish.name='supportCamoScrim';
          garnish.customDepthMaterial=A.scrimDepth;
          unit.add(garnish);slot.scrim=garnish;
        }
        unit.children.forEach(function(mesh){mesh.castShadow=quality!=='low'&&mesh!==ropeMesh;mesh.receiveShadow=true;});
        supportSlots.push(slot);
        initSupportCloth(slot);
      }
    }

    function writeTentCloth(slot) {
      var c=slot.cloth,V=slot.variant;
      function skin(mesh,data) {
        if(!mesh)return;
        var arr=mesh.geometry.attributes.position.array;
        for(var i=0;i<data.verts.length;i++) {
          var b=data.verts[i];
          for(var a=0;a<3;a++) {
            var val=b.off[a];
            for(var k=0;k<4;k++)val+=c.pos[b.ids[k]*3+a]*b.w[k];
            arr[i*3+a]=a===1?Math.max(.0002,val):val;
          }
        }
        mesh.geometry.attributes.position.needsUpdate=true;
        fastClothNormals(mesh.geometry);
        mesh.geometry.computeBoundingSphere();
      }
      skin(slot.net,V.canvas);
      if(slot.scrim)skin(slot.scrim,V.garnish);
      var rp=slot.ropes.geometry.attributes.position.array,sides=4;
      V.guys.forEach(function(g,r) {
        var k=g.id*3,a=[c.pos[k],c.pos[k+1],c.pos[k+2]],b=g.stake;
        var dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;
        dx/=l;dy/=l;dz/=l;
        var ux=-dz,uz=dx,ul=Math.hypot(ux,uz);
        if(ul<1e-6){ux=1;uz=0;ul=1;}
        ux/=ul;uz/=ul;
        var vx=-dz*0+dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux;
        // orthogonale zweite Achse: Richtung × u
        vx=dy*uz; vy=dz*ux-dx*uz; vz=-dy*ux;
        var radius=V.type==='pup'?.00085:.00125;
        for(var s=0;s<sides;s++) {
          var t=s/sides*Math.PI*2,cs=Math.cos(t)*radius,sn=Math.sin(t)*radius;
          var ox=ux*cs+vx*sn,oy=vy*sn,oz=uz*cs+vz*sn;
          var o0=(r*sides*2+s)*3,o1=(r*sides*2+s+sides)*3;
          rp[o0]=a[0]+ox;rp[o0+1]=a[1]+oy;rp[o0+2]=a[2]+oz;
          rp[o1]=b[0]+ox;rp[o1+1]=b[1]+oy;rp[o1+2]=b[2]+oz;
        }
      });
      slot.ropes.geometry.attributes.position.needsUpdate=true;
      fastClothNormals(slot.ropes.geometry);
      slot.ropes.geometry.computeBoundingSphere();
    }

    function stepTentCloth(slot,t) {
      var c=slot.cloth,V=slot.variant,dt=CLOTH_DT;
      var seed=(currentConfig.seed||1944)*.013+slot.pad.cx*.37+slot.pad.cz*.11;
      var gust=.55+.45*clothNoise(t*.35+seed);
      var blast=0;
      for(var b=c.blasts.length-1;b>=0;b--) {
        var bl=c.blasts[b];
        if(t>=bl.t0) {
          var age=t-bl.t0;
          if(age<.22)blast+=bl.amp*Math.sin(Math.PI*age/.22);
          else c.blasts.splice(b,1);
        }
      }
      var scale=V.type==='pup'?.65:1;
      for(var k=0;k<c.count;k++) {
        if(c.pin[k])continue;
        var o=k*3;
        // Abstandskoordinaten ergeben fortlaufende Wellen auf gespanntem Stoff.
        var i=k%c.stride,j=Math.floor(k/c.stride);
        var wave=Math.sin(t*6.1+i*.83+j*.61+seed)*.72+Math.sin(t*9.3-i*.47+j*.92+seed)*.28;
        var pressure=(.10+.90*wave)*supportWindLevel*gust*.105 + blast*.22;
        pressure*=scale;
        for(var a=0;a<3;a++) {
          var q=o+a,x=c.pos[q];
          var vel=(x-c.prev[q])*.94;
          var acc=(c.rest[q]-x)*145 + V.normals[q]*pressure;
          c.prev[q]=x;
          c.pos[q]=x+vel+acc*dt*dt;
        }
      }
      var iters=quality==='high'?3:2;
      for(var it=0;it<iters;it++) {
        for(var ci=0;ci<c.cons.length;ci+=4) {
          var ia=c.cons[ci],ib=c.cons[ci+1],len=c.cons[ci+2];
          var wa=c.pin[ia]?0:1,wb=c.pin[ib]?0:1;
          if(!wa&&!wb)continue;
          var pa=ia*3,pb=ib*3;
          var dx=c.pos[pb]-c.pos[pa],dy=c.pos[pb+1]-c.pos[pa+1],dz=c.pos[pb+2]-c.pos[pa+2];
          var d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-8;
          var f=(d-len)/d*.85/(wa+wb);
          if(wa){c.pos[pa]+=dx*f*wa;c.pos[pa+1]+=dy*f*wa;c.pos[pa+2]+=dz*f*wa;}
          if(wb){c.pos[pb]-=dx*f*wb;c.pos[pb+1]-=dy*f*wb;c.pos[pb+2]-=dz*f*wb;}
        }
      }
      var lift=0;
      for(var k2=0;k2<c.count;k2++) {
        var o2=k2*3;
        if(!c.pin[k2]) {
          var ex=c.pos[o2]-c.rest[o2],ey=c.pos[o2+1]-c.rest[o2+1],ez=c.pos[o2+2]-c.rest[o2+2];
          var normal=ex*V.normals[o2]+ey*V.normals[o2+1]+ez*V.normals[o2+2];
          var minN=-.003*scale,maxN=.020*scale;
          var limited=Math.max(minN,Math.min(maxN,normal));
          if(limited!==normal) {
            for(var a2=0;a2<3;a2++) {
              var correction=V.normals[o2+a2]*(limited-normal);
              c.pos[o2+a2]+=correction;
              c.prev[o2+a2]+=correction;
            }
          }
          if(c.pos[o2+1]<.0008){c.pos[o2+1]=.0008;c.prev[o2+1]=.0008;}
        }
        lift=Math.max(lift,Math.hypot(c.pos[o2]-c.rest[o2],c.pos[o2+1]-c.rest[o2+1],c.pos[o2+2]-c.rest[o2+2]));
      }
      c.maxLift=lift;
    }

    function writeSupportCloth(slot, t) {
      if (slot.variant.tent) { writeTentCloth(slot); return; }
      var c = slot.cloth, V = slot.variant;
      var posAttr = slot.net.geometry.attributes.position;
      var bind = slot.net.geometry.userData.cordBind;
      if (bind) {
        var arr = posAttr.array;
        var vc = arr.length / 3;
        for (var vi2 = 0; vi2 < vc; vi2++) {
          var bo = vi2 * 9;
          var yy = 0, xx = 0, zz = 0;
          for (var bq = 0; bq < 4; bq++) {
            var id = bind[bo + bq];
            var ww = bind[bo + 4 + bq];
            xx += c.pos[id * 3] * ww;
            yy += c.pos[id * 3 + 1] * ww;
            zz += c.pos[id * 3 + 2] * ww;
          }
          arr[vi2 * 3] = xx;
          arr[vi2 * 3 + 1] = supportCarrierY(yy + bind[bo + 8]);
          arr[vi2 * 3 + 2] = zz;
        }
      } else {
        posAttr.array.set(c.pos);
      }
      posAttr.needsUpdate = true;
      fastClothNormals(slot.net.geometry);

      var sp = slot.scrim.geometry.attributes.position.array;
      var d = V.scrimData;
      var cp = c.pos;
      var motion = Math.min(1, c.maxLift / 0.010);
      var wind = 0.30 + 0.70 * motion + 0.20 * supportWindLevel;
      for (var i = 0; i < d.count; i++) {
        var k = i * 4;
        var a0 = d.ids[k], a1 = d.ids[k + 1], a2 = d.ids[k + 2], a3 = d.ids[k + 3];
        var w0 = d.weights[k], w1 = d.weights[k + 1], w2 = d.weights[k + 2], w3 = d.weights[k + 3];
        var x = cp[a0] * w0 + cp[a1] * w1 + cp[a2] * w2 + cp[a3] * w3;
        var y = cp[a0 + 1] * w0 + cp[a1 + 1] * w1 + cp[a2 + 1] * w2 + cp[a3 + 1] * w3;
        var z = cp[a0 + 2] * w0 + cp[a1 + 2] * w1 + cp[a2 + 2] * w2 + cp[a3 + 2] * w3;
        var wave = 0.5 + 0.5 * Math.sin(t * 4.2 + d.phases[i]);
        sp[i * 3] = Math.max(-V.nx + 0.003, Math.min(V.nx - 0.003, x));
        sp[i * 3 + 1] = Math.min(CLOTH_MAX_Y, supportCarrierY(y + 0.00025) + d.lift[i] + d.flutter[i] * wave * wind);
        sp[i * 3 + 2] = Math.max(-V.nz + 0.003, Math.min(V.nz - 0.003, z));
      }
      slot.scrim.geometry.attributes.position.needsUpdate = true;
      fastClothNormals(slot.scrim.geometry);
      slot.scrim.geometry.computeBoundingSphere();
      slot.net.geometry.computeBoundingSphere();
    }

    function clothNoise(x) {
      var i = Math.floor(x), f = x - i;
      function h(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
      var u = f * f * (3 - 2 * f);
      return h(i) * (1 - u) + h(i + 1) * u;
    }

    function stepSupportCloth(slot, t) {
      if (slot.variant.tent) { stepTentCloth(slot, t); return; }
      var c = slot.cloth;
      var dt = CLOTH_DT;
      var seed = (currentConfig.seed || 1944) * 0.013 + slot.pad.cx * 0.37 + slot.pad.cz * 0.11;
      var gust = 0.45 + 0.55 * clothNoise(t * 0.35 + seed) * (0.6 + 0.4 * clothNoise(t * 1.1 + seed * 2.0));
      var windAmp = 0.55 * supportWindLevel * gust;
      var damp = 0.965;
      var blastAx = 0, blastAz = 0, blastUp = 0;
      for (var b = c.blasts.length - 1; b >= 0; b--) {
        var bl = c.blasts[b];
        if (t >= bl.t0) {
          var age = t - bl.t0;
          if (age < 0.22) {
            var env = Math.sin(Math.PI * age / 0.22);
            blastUp += bl.amp * env;
            blastAx += bl.dx * bl.amp * env * 0.55;
            blastAz += bl.dz * bl.amp * env * 0.55;
          } else {
            c.blasts.splice(b, 1);
          }
        }
      }
      for (var k = 0; k < c.count; k++) {
        if (c.pin[k]) continue;
        var o = k * 3;
        var x = c.pos[o], y = c.pos[o + 1], z = c.pos[o + 2];
        var vx = (x - c.prev[o]) * damp;
        var vy = (y - c.prev[o + 1]) * damp;
        var vz = (z - c.prev[o + 2]) * damp;
        var ph = x * 7.0 + z * 5.0 + seed;
        var flut = Math.sin(t * 5.3 + ph) * 0.6 + Math.sin(t * 8.9 + ph * 1.7) * 0.4;
        // leichte Rueckstellkraft zur Ruheform, damit das Netz nach Boeen/Druckwelle zurueckkehrt
        var ay = -0.55 + (c.rest[o + 1] - y) * 38.0 + windAmp * (0.55 + flut) * 1.35 + blastUp;
        var ax = (c.rest[o] - x) * 30.0 + windAmp * 0.35 * Math.sin(t * 2.1 + seed) + blastAx + windAmp * flut * 0.25;
        var az = (c.rest[o + 2] - z) * 30.0 + windAmp * 0.22 * Math.cos(t * 1.7 + seed * 1.3) + blastAz;
        var nx2 = x + vx + ax * dt * dt;
        var ny2 = y + vy + ay * dt * dt;
        var nz2 = z + vz + az * dt * dt;
        c.prev[o] = x; c.prev[o + 1] = y; c.prev[o + 2] = z;
        c.pos[o] = nx2; c.pos[o + 1] = ny2; c.pos[o + 2] = nz2;
      }
      var iters = quality === 'high' ? 5 : 4;
      var V = slot.variant;
      for (var it = 0; it < iters; it++) {
        for (var ci = 0; ci < c.cons.length; ci += 4) {
          var a = c.cons[ci], b2 = c.cons[ci + 1], restL = c.cons[ci + 2], stiff = c.cons[ci + 3];
          var pa = a * 3, pb = b2 * 3;
          var dx = c.pos[pb] - c.pos[pa], dy = c.pos[pb + 1] - c.pos[pa + 1], dz = c.pos[pb + 2] - c.pos[pa + 2];
          var dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-8;
          var diff = (dist - restL) / dist * stiff * 0.5;
          var wa = c.pin[a] ? 0 : 1, wb = c.pin[b2] ? 0 : 1;
          var ws = wa + wb;
          if (!ws) continue;
          var cx = dx * diff * 2 / ws, cy = dy * diff * 2 / ws, cz = dz * diff * 2 / ws;
          if (wa) { c.pos[pa] += cx * wa; c.pos[pa + 1] += cy * wa; c.pos[pa + 2] += cz * wa; }
          if (wb) { c.pos[pb] -= cx * wb; c.pos[pb + 1] -= cy * wb; c.pos[pb + 2] -= cz * wb; }
        }
        for (var k2 = 0; k2 < c.count; k2++) {
          if (c.pin[k2]) continue;
          var o2 = k2 * 3;
          if (c.pos[o2 + 1] < 0.0045) { c.pos[o2 + 1] = 0.0045; c.prev[o2 + 1] = c.pos[o2 + 1]; }
          if (c.pos[o2 + 1] > CLOTH_MAX_Y) { c.pos[o2 + 1] = CLOTH_MAX_Y; c.prev[o2 + 1] = Math.min(c.prev[o2 + 1], CLOTH_MAX_Y); }
          if (c.pos[o2] < -V.nx) c.pos[o2] = -V.nx;
          if (c.pos[o2] > V.nx) c.pos[o2] = V.nx;
          if (c.pos[o2 + 2] < -V.nz) c.pos[o2 + 2] = -V.nz;
          if (c.pos[o2 + 2] > V.nz) c.pos[o2 + 2] = V.nz;
        }
      }
      var lift = 0;
      for (var k3 = 0; k3 < c.count; k3++) {
        lift = Math.max(lift, c.pos[k3 * 3 + 1] - c.rest[k3 * 3 + 1]);
      }
      c.maxLift = lift;
    }

    function triggerSupportBlast(wx, wz, radius) {
      var reach = 4.2 + radius * 3.0;
      for (var i = 0; i < supportSlots.length; i++) {
        var sl = supportSlots[i];
        if (!sl.cloth || !sl.cloth.active) continue;
        var dx = sl.pad.cx - wx, dz = sl.pad.cz - wz;
        var dist = Math.sqrt(dx * dx + dz * dz);
        if (dist > reach) continue;
        var fall = Math.pow(1 - dist / reach, 1.35);
        var amp = (9.0 + radius * 8.0) * fall;
        var inv = dist > 1e-4 ? 1 / dist : 0;
        sl.cloth.blasts.push({
          t0: clothClock + dist / 9.0,
          amp: amp,
          dx: dx * inv,
          dz: dz * inv
        });
      }
    }

    function updateSupportCloth(elapsedSec, rm, camera) {
      if (clothLastEl == null) clothLastEl = elapsedSec;
      var dt = elapsedSec - clothLastEl;
      clothLastEl = elapsedSec;
      if (!(dt > 0)) dt = 0;
      if (dt > 0.5) dt = 0.5;
      if (clothManual) return;
      if (rm) {
        for (var r0 = 0; r0 < supportSlots.length; r0++) {
          var sr = supportSlots[r0];
          if (sr.cloth && sr.cloth.active) {
            sr.cloth.pos.set(sr.cloth.rest);
            sr.cloth.prev.set(sr.cloth.rest);
            writeSupportCloth(sr, 0);
          }
        }
        return;
      }
      clothAccum += dt;
      var steps = 0;
      var useFrustum = false;
      if (camera && camera.projectionMatrix && camera.matrixWorldInverse) {
        clothProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        clothFrustum.setFromProjectionMatrix(clothProj);
        useFrustum = true;
      }
      while (clothAccum >= CLOTH_DT && steps < 36) {
        clothAccum -= CLOTH_DT;
        clothClock += CLOTH_DT;
        steps++;
        for (var i = 0; i < supportSlots.length; i++) {
          var sl = supportSlots[i];
          var c = sl.cloth;
          if (!c || !c.active) continue;
          if (!sl.net.visible || sl.occupied) continue;
          if (useFrustum && sl.net.geometry.boundingSphere) {
            clothSphere.copy(sl.net.geometry.boundingSphere).applyMatrix4(sl.net.matrixWorld);
            clothSphere.radius += 0.2;
            if (!clothFrustum.intersectsSphere(clothSphere)) continue;
          }
          stepSupportCloth(sl, clothClock);
          sl.clothRenderDirty = true;
        }
      }
      for (var fi4 = 0; fi4 < supportSlots.length; fi4++) {
          var sf4 = supportSlots[fi4];
          if (sf4.clothRenderDirty) {
            sf4.clothRenderDirty = false;
            writeSupportCloth(sf4, clothClock);
          }
        }
      if (steps === 36) clothAccum = 0;
    }

    function stepSupportClothFrames(n) {
      clothManual = true;
      n = Math.max(0, Math.min(600, n | 0));
      for (var s = 0; s < n; s++) {
        clothClock += CLOTH_DT;
        for (var i = 0; i < supportSlots.length; i++) {
          var sl = supportSlots[i];
          var c = sl.cloth;
          if (!c || !c.active) continue;
          if (!sl.net.visible || sl.occupied) continue;
          stepSupportCloth(sl, clothClock);
          sl.clothRenderDirty = true;
        }
      }
      for (var fi4 = 0; fi4 < supportSlots.length; fi4++) {
          var sf4 = supportSlots[fi4];
          if (sf4.clothRenderDirty) {
            sf4.clothRenderDirty = false;
            writeSupportCloth(sf4, clothClock);
          }
        }
      return clothClock;
    }

    function getSupportClothDebug() {
      return supportSlots.map(function (sl) {
        var c = sl.cloth;
        var maxY = -Infinity, minY = Infinity, nan = false, dev = 0;
        if (c) {
          for (var k = 0; k < c.count; k++) {
            var y = c.pos[k * 3 + 1];
            if (!isFinite(y) || !isFinite(c.pos[k * 3]) || !isFinite(c.pos[k * 3 + 2])) nan = true;
            maxY = Math.max(maxY, y); minY = Math.min(minY, y);
            dev = Math.max(dev, sl.variant.tent
              ? Math.hypot(c.pos[k*3]-c.rest[k*3], y-c.rest[k*3+1], c.pos[k*3+2]-c.rest[k*3+2])
              : Math.abs(y - c.rest[k * 3 + 1]));
          }
          var sp = sl.scrim ? sl.scrim.geometry.attributes.position.array : [];
          for (var q = 0; q < sp.length; q++) if (!isFinite(sp[q])) nan = true;
        }
        return {
          key: sl.group.userData.slotKey, visible: sl.net.visible, occupied: !!sl.occupied,
          active: !!(c && c.active), maxY: maxY, minY: minY, dev: dev, lift: c ? c.maxLift : 0,
          nan: nan, blasts: c ? c.blasts.length : 0, x: sl.pad.cx, z: sl.pad.cz,
          tent: !!sl.variant.tent,
          guysPinned: !!(sl.variant.tent && c && sl.variant.guys.every(function(g) {
            var k=g.id*3;
            return c.pin[g.id] && Math.abs(c.pos[k]-c.rest[k])+Math.abs(c.pos[k+1]-c.rest[k+1])+Math.abs(c.pos[k+2]-c.rest[k+2])<1e-7;
          }))
        };
      });
    }

    // Nur der flache Holzrahmen verschwindet, wenn eine Karte den Support-Slot belegt.
    // Die Tarnnetze stehen außerhalb der Slots und bleiben sichtbar.
    function applySupportOccupancy() {
      for (var i = 0; i < supportFrames.length; i++) {
        var sf = supportFrames[i];
        var occupied = false;
        for (var j = 0; j < occupiedSupport.length; j++) {
          var o = occupiedSupport[j];
          if (Math.abs(o.x - sf.pad.cx) < 0.05 && Math.abs(o.z - sf.pad.cz) < 0.05) { occupied = true; break; }
        }
        sf.frame.visible = !occupied;
      }
      for (var k = 0; k < supportSlots.length; k++) {
        var sl = supportSlots[k];
        sl.occupied = false;
        sl.net.visible = true;
        if (sl.scrim) sl.scrim.visible = true;
        sl.frame.visible = true;
      }
    }
    function syncOccupiedSupportSlots(list) {
      occupiedSupport = Array.isArray(list) ? list.map(function (o) { return { x: o.x, z: o.z }; }) : [];
      applySupportOccupancy();
    }

    function syncOccupiedNmlPads(occupiedList) {
      lastOccupiedNml = Array.isArray(occupiedList) ? occupiedList : [];
      var tanPitch = 0.7265; // tan(36°)
      var tanYaw = 0.7002;   // tan(35°)
      var cardHW = 0.34;
      var cardHD = 0.34;
      for (var i = 0; i < nmlProps.length; i++) {
        var pr = nmlProps[i];
        var blocked = false;
        for (var j = 0; j < lastOccupiedNml.length; j++) {
          var tok = lastOccupiedNml[j];
          // 1. Direkter Token-Footprint
          if (Math.abs(pr.x - tok.x) < cardHW + pr.r + 0.16 && Math.abs(pr.z - tok.z) < cardHD + pr.r + 0.16) {
            blocked = true; break;
          }
          // 2. Südliche Sichtlinie des belegten Tokens (pitch >= 36°, yaw ±35°)
          var propNorth = pr.z - pr.r;
          var cardSouth = tok.z + cardHD;
          if (pr.z + pr.r > tok.z - cardHD) {
            var dz = Math.max(0, propNorth - cardSouth);
            var maxLat = cardHW + pr.r + 0.18 + (pr.z - (tok.z - cardHD)) * tanYaw;
            if (Math.abs(pr.x - tok.x) < maxLat && pr.h * 1.25 > 0.02 + dz * tanPitch) {
              blocked = true; break;
            }
          }
        }
        pr.obj.visible = !blocked;
      }
      var touchedS = false, touchedB = false;
      for (var di = 0; di < destructibleItems.length; di++) {
        var it = destructibleItems[di];
        if (!it.ownerObj || !it.intact) continue;
        var im = destructiblePools[it.pool];
        if (!im) continue;
        if (!it.ownerObj.visible) {
          im.setMatrixAt(it.idx, _debrisZero);
        } else {
          _debrisDummy.position.set(it.x, it.y, it.z);
          _debrisDummy.rotation.set(it.rx, it.ry, it.rz);
          _debrisDummy.scale.set(it.sx, it.sy, it.sz);
          _debrisDummy.updateMatrix();
          im.setMatrixAt(it.idx, _debrisDummy.matrix);
        }
        if (it.pool === 'stone') touchedS = true;
        else if (it.pool === 'brick') touchedB = true;
      }
      if (touchedS && destructiblePools.stone) destructiblePools.stone.instanceMatrix.needsUpdate = true;
      if (touchedB && destructiblePools.brick) destructiblePools.brick.instanceMatrix.needsUpdate = true;
    }

    function setTerrainConfig(cfg) {
      if (!cfg) return getTerrainConfig();
      var nextSeed = (typeof cfg.seed === 'number') ? (cfg.seed | 0) : currentConfig.seed;
      var nextBiome = (typeof cfg.baseBiome === 'string' && TERRAIN_TYPES.indexOf(cfg.baseBiome) >= 0) ? cfg.baseBiome : currentConfig.baseBiome;
      if (typeof cfg.seed === 'number' || typeof cfg.baseBiome === 'string') {
        currentConfig = deriveTerrainFromSeed(nextSeed, nextBiome);
      }

      // Backwards-kompatibles Fallback: sectionTerrain / sections / nml ([L, C, R]) -> füllt beide NML-Reihen
      var secs = Array.isArray(cfg.sectionTerrain) ? cfg.sectionTerrain : (Array.isArray(cfg.sections) ? cfg.sections : (Array.isArray(cfg.nml) ? cfg.nml : null));
      if (secs && secs.length === 3) {
        for (var s = 0; s < 3; s++) {
          var stype = sanitizeType(secs[s], currentConfig.baseBiome);
          for (var k = 0; k < 3; k++) {
            var sid = SECTION_NAMES[s] + k;
            currentConfig.slotTerrain['enemy:nml'][sid] = stype;
            currentConfig.slotTerrain['my:nml'][sid] = stype;
          }
        }
      }

      // Primäre Per-Slot-Konfiguration: slotTerrain keyed by zone & slot id (oder flach 'zone:slotId')
      if (cfg.slotTerrain && typeof cfg.slotTerrain === 'object') {
        Object.keys(cfg.slotTerrain).forEach(function (k) {
          var val = cfg.slotTerrain[k];
          if (SLOT_ZONES.indexOf(k) >= 0 && val && typeof val === 'object') {
            if (Array.isArray(val)) {
              var rIdx = SLOT_ZONES.indexOf(k);
              for (var ci = 0; ci < Math.min(9, val.length); ci++) {
                currentConfig.slotTerrain[k][slotIdFor(rIdx, ci)] = sanitizeType(val[ci], currentConfig.baseBiome);
              }
            } else {
              Object.keys(val).forEach(function (sid) {
                if (currentConfig.slotTerrain[k].hasOwnProperty(sid)) {
                  currentConfig.slotTerrain[k][sid] = sanitizeType(val[sid], currentConfig.baseBiome);
                }
              });
            }
          } else if (typeof val === 'string') {
            // Flacher Key z.B. 'enemy:front:L0' oder 'my:support:3'
            var lastColon = k.lastIndexOf(':');
            if (lastColon > 0) {
              var zKey = k.slice(0, lastColon);
              var sKey = k.slice(lastColon + 1);
              if (currentConfig.slotTerrain[zKey] && currentConfig.slotTerrain[zKey].hasOwnProperty(sKey)) {
                currentConfig.slotTerrain[zKey][sKey] = sanitizeType(val, currentConfig.baseBiome);
              }
            }
          }
        });
      }

      destructionHits = [];
      currentConfig.sections = deriveSectionsFromSlotTerrain(currentConfig.slotTerrain);
      buildWorld();
      return getTerrainConfig();
    }

    function getTerrainConfig() {
      return {
        seed: currentConfig.seed,
        baseBiome: currentConfig.baseBiome,
        slotTerrain: cloneSlotTerrain(currentConfig.slotTerrain),
        sections: currentConfig.sections.slice()
      };
    }

    function dispose() {
      clearWorldGroup();
      disposables.geometries.forEach(function (g) { try { g.dispose(); } catch (e) {} });
      disposables.materials.forEach(function (m) { try { m.dispose(); } catch (e) {} });
      disposables.textures.forEach(function (t) { try { t.dispose(); } catch (e) {} });
    }

    return {
      update: update,
      dispose: dispose,
      getHeightAt: function (x, z) { return getHeightAt(x, z); },
      setTimeOfDay: applyTimeOfDay,
      getTimeOfDay: function () { return currentTod; },
      setTerrainConfig: setTerrainConfig,
      getTerrainConfig: getTerrainConfig,
      getTerrainMesh: function () { return currentTerrainMesh; },
      syncOccupiedNmlPads: syncOccupiedNmlPads,
      syncOccupiedSupportSlots: syncOccupiedSupportSlots,
      getSupportClothDebug: getSupportClothDebug,
      stepSupportClothFrames: stepSupportClothFrames,
      setSupportWind: function (level) { supportWindLevel = (level === 'strong' || level === 2) ? 2.6 : ((level === 'calm' || level === 0) ? 0.25 : 1.0); return supportWindLevel; },
      setQuality: function (tier) {
        if (tier !== 'high' && tier !== 'medium' && tier !== 'low') return quality;
                if (tier === quality) return quality;
        quality = tier;
        if (ambience) ambience.setQuality(quality);
        buildWorld();
        return quality;
      },
      addTerrainCrater: addTerrainCrater,
      applyDestructionHit: applyDestructionHit,
      getVegetationStats: function () { return JSON.parse(JSON.stringify(vegStats)); },
      getDestructionState: function () {
        return {
          hitCount: destructionHits.length,
          totalDestructibles: destructibleItems.length,
          intactCount: destructibleItems.filter(function (it) { return it.intact; }).length,
          removedCount: destructibleItems.filter(function (it) { return !it.intact; }).length,
          rubbleCount: activeDebris.length,
          rubble: activeDebris.map(function (d) {
            return { id: d.id, pool: d.pool, x: d.restX, y: d.restY, z: d.restZ, rx: d.restRx, ry: d.restRy, rz: d.restRz, settled: d.settled };
          })
        };
      },
      getScaleInfo: function () {
        return {
          metresPerUnit: WORLD_METRES_PER_UNIT,
          unitsPerMetre: SCALE_M,
          houseStoreyU: 3.0 * SCALE_M,
          sandbagLengthU: 0.42 * SANDBAG_SCALE_XZ,
          sandbagHeightU: 0.145 * SANDBAG_SCALE_Y,
          sandbagWidthU: 0.215 * SANDBAG_SCALE_XZ,
          trenchWidthU: 0.144
        };
      },
      spawnExplosion: fx.spawnExplosion,
      getAmbience: function () { return ambience; },
      spawnFx3D: spawnFx3D,
      setAuxVisible: function (v) { if (fx && fx.group) fx.group.visible = !!v; if (stars) stars.visible = !!v && currentTod === 'night'; }
    };
  }

  global.DCTable3DScene = {
    buildEnvironment: buildEnvironment,
    deriveTerrainFromSeed: deriveTerrainFromSeed,
    analyzeSlotGrid: analyzeSlotGrid,
    buildSlotMeta: buildSlotMeta,
    SLOT_ZONES: SLOT_ZONES,
    TERRAIN_TYPES: TERRAIN_TYPES,
    NML_TYPES: NML_TYPES
  };
})(typeof window !== 'undefined' ? window : globalThis);
