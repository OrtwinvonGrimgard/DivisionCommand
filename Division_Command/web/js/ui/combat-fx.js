/* Division Command — Combat FX Engine v4 (Multi-Layer Canvas2D + Houdini CC0 Flipbooks + WebGL2 Bloom/Shockwave)
 * Public API: DCCombatFx.create({ seed, manualClock, assetBase })
 *   -> mount, unmount, whenReady, step, render, clear,
 *      playCombat, playDestroy, playDeploy, playAbility, playInstant, playDoctrine,
 *      setStatus, clearStatuses
 */
(function (global) {
  'use strict';

  var TWO_PI = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeOutQuad(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }
  function easeInQuad(t) { t = clamp(t, 0, 1); return t * t; }

  function makeRng(seed) {
    var s = (seed >>> 0) || 0x13579bdf;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var globalRectCache = {};

  /* v0.758: Effekte liegen im selben transformierten Raum wie die Karten.
     2,5D: #cam-world (mitbewegt mit Kamera und Neigung). Flach: #app .table-main.
     Koordinaten sind lokale Layout-Koordinaten des Wirts, keine Bildschirm-AABBs. */
  var fxHost = null;
  var areaRectCache = {};

  function pickFxHost() {
    if (typeof document === 'undefined') return null;
    if (document.body && document.body.classList && document.body.classList.contains('dc-3d')) {
      var vp3d = document.getElementById('table3d-viewport');
      if (vp3d) return vp3d;
    }
    var world = document.getElementById('cam-world');
    if (world && document.body && document.body.classList && document.body.classList.contains('dc-cam')) return world;
    return document.querySelector('#app .table-main') || document.querySelector('.table-main') || document.body;
  }

  function hostIsWorld(h) { return !!(h && h.id === 'cam-world'); }

  function offsetInHost(el, host) {
    var x = 0, y = 0, n = el, guard = 0;
    while (n && n !== host && guard++ < 64) {
      x += n.offsetLeft || 0;
      y += n.offsetTop || 0;
      n = n.offsetParent;
    }
    if (n !== host) return null;
    return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight };
  }

  function containsNode(host, el) {
    return !!(host && el && (host === el || (host.contains && host.contains(el))));
  }

  /* Bildschirmpunkt -> lokale Koordinaten des Wirts. In 2,5D Umkehrung von
     Perspektive (Viewport) + rotateX (.cam-tilt) + Kamera (#cam-world). */
  function screenToHost(sx, sy) {
    var host = fxHost;
    if (!host) return { x: sx, y: sy };
    if (!hostIsWorld(host)) {
      var hr = host.getBoundingClientRect();
      return { x: sx - hr.left - host.clientLeft + (host.scrollLeft || 0), y: sy - hr.top - host.clientTop + (host.scrollTop || 0) };
    }
    try {
      var vp = host.closest ? host.closest('.cam-viewport') : null;
      var tilt = host.parentNode;
      if (!vp || !tilt) throw new Error('cam');
      var vs = getComputedStyle(vp), ts = getComputedStyle(tilt), ws = getComputedStyle(host);
      var P = parseFloat(vs.perspective);
      if (!(P > 0)) throw new Error('persp');
      var po = vs.perspectiveOrigin.split(' ').map(parseFloat);
      var tm = new DOMMatrix(ts.transform);
      var cos = tm.m22, sin = tm.m23;
      if (Math.abs(cos) < 1e-4) throw new Error('tilt');
      var to = ts.transformOrigin.split(' ').map(parseFloat);
      var wm = new DOMMatrix(ws.transform);
      var sc = wm.a || 1, tx = wm.e, ty = wm.f;
      var vr = vp.getBoundingClientRect();
      sx -= vr.left + vp.clientLeft;
      sy -= vr.top + vp.clientTop;
      var px = po[0], py = po[1], oy = to[1], tn = sin / cos;
      var u = (sy - py) / P;
      var y2 = (py + u * P + u * tn * oy) / (1 + u * tn);
      var z2 = (y2 - oy) * tn;
      var x2 = px + (sx - px) * (P - z2) / P;
      var y1 = oy + (y2 - oy) / cos;
      return { x: (x2 - host.offsetLeft - tx) / sc, y: (y1 - host.offsetTop - ty) / sc };
    } catch (e) {
      var hb = host.getBoundingClientRect();
      var k = host.offsetWidth ? hb.width / host.offsetWidth : 1;
      return { x: (sx - hb.left) / (k || 1), y: (sy - hb.top) / (k || 1) };
    }
  }

  function outsideRect(el) {
    var b = el.getBoundingClientRect();
    if (!b || (b.width === 0 && b.height === 0)) return null;
    var pts = [[b.left, b.top], [b.right, b.top], [b.right, b.bottom], [b.left, b.bottom]].map(function (q) { return screenToHost(q[0], q[1]); });
    var xs = pts.map(function (q) { return q.x; }), ys = pts.map(function (q) { return q.y; });
    var l = Math.min.apply(null, xs), t = Math.min.apply(null, ys);
    return { left: l, top: t, width: Math.max.apply(null, xs) - l, height: Math.max.apply(null, ys) - t };
  }

  function localRectOfEl(el) {
    if (!el) return null;
    if (!fxHost || !fxHost.isConnected) fxHost = pickFxHost();
    var host = fxHost;
    if (containsNode(host, el)) {
      var o = offsetInHost(el, host);
      if (o && (o.width || o.height)) return o;
    }
    if (!el.getBoundingClientRect) return null;
    if (!host || host === document.body || typeof host.getBoundingClientRect !== 'function') return normRect(el.getBoundingClientRect());
    return outsideRect(el);
  }

  function unionEls(list) {
    var l = Infinity, t = Infinity, r = -Infinity, b = -Infinity, n = 0;
    for (var i = 0; i < list.length; i++) {
      var q = localRectOfEl(list[i]);
      if (!q) continue;
      n++;
      l = Math.min(l, q.left); t = Math.min(t, q.top);
      r = Math.max(r, q.left + q.width); b = Math.max(b, q.top + q.height);
    }
    if (!n) return null;
    return { left: l, top: t, width: r - l, height: b - t };
  }

  /* Bereichsanker: @sec:<mine|foe>:<L|C|R>, @front:<mine|foe>, @support:<mine|foe>,
     @zone:<mine|foe> (Stellung = Front + Unterstuetzung), @nml:<mine|foe>, @global */
  function areaRect(ref) {
    if (typeof document === 'undefined') return null;
    var parts = ref.slice(1).split(':');
    var kind = parts[0], side = parts[1] === 'foe' ? 'foe' : 'mine';
    var pre = side === 'foe' ? 'enemy' : 'my';
    var els = [];
    if (kind === 'sec') {
      var sec = parts[2] || 'C';
      els = Array.prototype.slice.call(document.querySelectorAll('#' + pre + '-front .slot[data-section="' + sec + '"]'));
      var nml = Array.prototype.slice.call(document.querySelectorAll('#' + pre + '-nml [data-section="' + sec + '"]'));
      els = els.concat(nml);
      if (!els.length) { var f = document.getElementById(pre + '-front'); if (f) els = [f]; }
    } else if (kind === 'front') {
      var fe = document.getElementById(pre + '-front'); if (fe) els = [fe];
    } else if (kind === 'support') {
      var se = document.getElementById(pre + '-support'); if (se) els = [se];
    } else if (kind === 'zone') {
      [pre + '-front', pre + '-support'].forEach(function (id) { var e = document.getElementById(id); if (e) els.push(e); });
    } else if (kind === 'nml') {
      var ne = document.getElementById(pre + '-nml'); if (ne) els = [ne];
    } else if (kind === 'global') {
      var host = fxHost || pickFxHost();
      if (!host) return null;
      return { left: host.clientWidth * 0.08, top: host.clientHeight * 0.08, width: host.clientWidth * 0.84, height: host.clientHeight * 0.84 };
    }
    var u = unionEls(els);
    if (u) areaRectCache[ref] = { r: u, t: Date.now() };
    else if (areaRectCache[ref] && Date.now() - areaRectCache[ref].t < 8000) u = areaRectCache[ref].r;
    return u;
  }


  function resolveEl(ref) {
    if (!ref || typeof document === 'undefined') return null;
    if (typeof ref === 'string') {
      try {
        if (ref[0] === '#' || ref[0] === '.' || ref[0] === '[') return document.querySelector(ref);
        var esc = ref.replace(/"/g, '');
        return document.querySelector('[data-uid="' + esc + '"]') || document.getElementById(ref);
      } catch (e) { return null; }
    }
    return ref.nodeType === 1 ? ref : null;
  }

  function normRect(r) {
    if (!r || (r.width === 0 && r.height === 0)) return null;
    return {
      left: r.left, top: r.top, right: r.right != null ? r.right : r.left + r.width,
      bottom: r.bottom != null ? r.bottom : r.top + r.height,
      width: r.width, height: r.height,
      cx: r.cx != null ? r.cx : r.left + r.width * 0.5,
      cy: r.cy != null ? r.cy : r.top + r.height * 0.5
    };
  }

  function rectOf(ref) {
    if (!ref) return null;
    if (typeof ref === 'object' && ref.nodeType !== 1 && typeof ref.left === 'number' && typeof ref.top === 'number') {
      return normRect(ref);
    }
    if (global.DCTable3D && global.DCTable3D.isActive && global.DCTable3D.isActive() && global.DCTable3D.projectRef) {
      var want3 = pickFxHost();
      if (want3 && fxHost !== want3) { fxHost = want3; globalRectCache = {}; areaRectCache = {}; }
      var p3 = global.DCTable3D.projectRef(ref);
      if (p3) {
        var tl = screenToHost(p3.left, p3.top);
        var br = screenToHost(p3.right != null ? p3.right : p3.left + p3.width, p3.bottom != null ? p3.bottom : p3.top + p3.height);
        var nr3 = normRect({ left: tl.x, top: tl.y, width: Math.max(12, br.x - tl.x), height: Math.max(12, br.y - tl.y) });
        if (nr3) {
          var ck3 = typeof ref === 'string' ? ref : (ref.getAttribute && ref.getAttribute('data-uid'));
          if (ck3) globalRectCache[ck3] = { r: nr3, t: Date.now() };
          return nr3;
        }
      }
      if (typeof ref === 'string' && globalRectCache[ref] && Date.now() - globalRectCache[ref].t < 8000) return globalRectCache[ref].r;
      return null;
    }
    if (typeof ref === 'string' && ref[0] === '@') return normRect(areaRect(ref));
    var el = resolveEl(ref);
    if (el) {
      var nr = normRect(localRectOfEl(el));
      if (nr) {
        var ck = typeof ref === 'string' ? ref : (el.getAttribute && el.getAttribute('data-uid'));
        if (ck) globalRectCache[ck] = { r: nr, t: Date.now() };
        return nr;
      }
    }
    if (typeof ref === 'string' && globalRectCache[ref]) {
      var c = globalRectCache[ref];
      if (Date.now() - c.t < 8000) return c.r;
      delete globalRectCache[ref];
    }
    return null;
  }

  function snapshotRects() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    try {
      var now = Date.now();
      var els = document.querySelectorAll('[data-uid]');
      for (var i = 0; i < els.length; i++) {
        var uid = els[i].getAttribute('data-uid');
        if (!uid) continue;
        var nr = normRect(localRectOfEl(els[i]));
        if (nr) globalRectCache[uid] = { r: nr, t: now };
      }
      var ks = Object.keys(globalRectCache);
      if (ks.length > 160) {
        for (var j = 0; j < ks.length; j++) {
          if (now - globalRectCache[ks[j]].t > 8000) delete globalRectCache[ks[j]];
        }
      }
    } catch (e) {}
  }

  /* ---------------- Audio-Mirror Classification Helpers ---------------- */
  function tagList(d) {
    var tags = ((d && d.tags) || []).map(function (x) { return String(x).toLowerCase(); });
    if (d && d.klasse) tags.push(String(d.klasse).toLowerCase());
    return tags;
  }
  function hasAnyTag(tags, keys) {
    return tags.some(function (t) { return keys.some(function (k) { return t === k || t.indexOf(k) === 0; }); });
  }
  function isMgUnit(d) {
    if (!d) return false;
    var t = tagList(d);
    var name = String(d.name || '').toLowerCase();
    var id = String(d.cardId || d.id || '').toLowerCase();
    var explicit = /(^|[^a-z0-9äöü])[sl]?mg[0-9]*(?=$|[^a-zäöü])/;
    if (hasAnyTag(t, ['mg']) || explicit.test(name) || explicit.test(id) ||
        /maschinengewehr|maschinenpistole|sturmgewehr|schnellfeuer/.test(name)) return true;
    if (hasAnyTag(t, ['scharfschuetze', 'scharfschütze'])) return false;
    if (hasAnyTag(t, ['artillerie', 'steilfeuer', 'luft', 'luftschlag', 'flugzeug', 'drehfluegler'])) return false;
    if (hasAnyTag(t, ['panzer'])) {
      return /späh|spaeh|aufklär|aufklaer|flak|gepard|schützen|schuetzen|halbkette|radpanzer|pumas?|luchs|marder/.test(name) ||
        (/leicht/.test(name) && /wagen/.test(name));
    }
    if (hasAnyTag(t, ['fahrzeug'])) return hasAnyTag(t, ['aufklaer', 'aufklär']);
    if (hasAnyTag(t, ['aufklaer', 'aufklär'])) return /spähwagen|spähpanzer|motorrad|halbkette/.test(name);
    if (!hasAnyTag(t, ['infanterie'])) return false;
    if (t.indexOf('schwer') >= 0 || t.indexOf('grossverband') >= 0) return true;
    return /stoß(?!l)|sturmtrupp|sturmgruppe|sturmkolonne|grenadier|sicherung|sperrzug|abriegel|durchbruch|stellungshalter|unterstützungsgruppe|feuerunterstützung|lieferkordon/.test(name);
  }
  function weaponClass(d) {
    var t = tagList(d);
    if (hasAnyTag(t, ['artillerie', 'steilfeuer'])) return 'artillery';
    if (hasAnyTag(t, ['luft', 'luftschlag', 'flugzeug', 'drehfluegler'])) return 'air';
    if (isMgUnit(d)) return 'mg';
    if (hasAnyTag(t, ['panzer'])) return 'cannon';
    if (hasAnyTag(t, ['mg', 'fahrzeug', 'aufklaer', 'aufklär'])) return 'mg';
    return 'rifle';
  }
  function targetClass(d) {
    var t = tagList(d).filter(function (x) { return x !== 'elite'; });
    if (hasAnyTag(t, ['luft', 'luftschlag', 'flugzeug', 'drehfluegler'])) return 'aircraft';
    if (hasAnyTag(t, ['artillerie', 'steilfeuer'])) return 'artillery';
    if (hasAnyTag(t, ['panzer'])) return 'tank';
    if (hasAnyTag(t, ['fahrzeug'])) return 'vehicle';
    if (hasAnyTag(t, ['aufklaer', 'aufklär'])) return 'recon';
    return 'infantry';
  }
  function defaultImpactDelay(weapon) {
    if (weapon === 'artillery') return 880;
    if (weapon === 'air') return 1000;
    if (weapon === 'cannon') return 620;
    if (weapon === 'mg') return 1000;
    return 620;
  }
  function prefersReducedSystem() {
    try {
      if (typeof global !== 'undefined' && global.DC_REDUCE_MOTION) return true;
      if (typeof global !== 'undefined' && global.matchMedia) {
        return !!global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
    } catch (e) {}
    return false;
  }

  /* ---------------- Sprite Bank (Unity Labs CC0 Houdini Flipbooks + Procedural Helpers) ---------------- */
  var SHEET_DEFS = {
    exp00:     { file: 'fx_exp00.webp',       cols: 5,  rows: 5,  frames: 25 },
    exp01:     { file: 'fx_exp01.webp',       cols: 5,  rows: 5,  frames: 25 },
    exp02:     { file: 'fx_exp02.webp',       cols: 5,  rows: 5,  frames: 25 },
    fireball:  { file: 'fx_fireball.webp',    cols: 8,  rows: 8,  frames: 64 },
    flame02:   { file: 'fx_flame02.webp',     cols: 16, rows: 4,  frames: 64 },
    flame03:   { file: 'fx_flame03.webp',     cols: 16, rows: 4,  frames: 64 },
    wispy01:   { file: 'fx_wispy01.webp',     cols: 8,  rows: 8,  frames: 64 },
    wispy02:   { file: 'fx_wispy02.webp',     cols: 8,  rows: 8,  frames: 64 },
    cloud01:   { file: 'fx_cloud01.webp',     cols: 8,  rows: 8,  frames: 64 },
    plume01:   { file: 'fx_plume01.webp',     cols: 16, rows: 4,  frames: 64 },
    crater:    { file: 'fx_crater_sheet.webp',cols: 4,  rows: 1,  frames: 4  },
    muzzle:    { file: 'fx_muzzle_sheet.webp',cols: 4,  rows: 1,  frames: 4  },
    shieldHex: { file: 'fx_shield_hex.webp',  cols: 1,  rows: 1,  frames: 1  }
  };

  function makeTinted(img, rgb, alphaMul) {
    var c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (alphaMul != null ? alphaMul : 0.72) + ')';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function createSpriteBank(basePath) {
    var base = (basePath || 'assets/fx').replace(/\/$/, '');
    var bank = { imgs: {}, tinted: {}, promises: [], started: false };
    bank.load = function () {
      if (bank.started || typeof Image === 'undefined') return bank.promises;
      bank.started = true;
      var keys = Object.keys(SHEET_DEFS);
      for (var i = 0; i < keys.length; i++) {
        (function (k) {
          var def = SHEET_DEFS[k];
          var img = new Image();
          img.decoding = 'async';
            img.fetchPriority = 'low';
          var p = new Promise(function (resolve) {
            img.onload = function () {
              try {
                bank.imgs[k] = img;
                if (k === 'wispy01' || k === 'wispy02' || k === 'cloud01' || k === 'plume01') {
                  bank.tinted[k + ':dust'] = makeTinted(img, [175, 148, 108], 0.72);
                  bank.tinted[k + ':dark'] = makeTinted(img, [18, 16, 15], 0.80);
                  bank.tinted[k + ':fog']  = makeTinted(img, [198, 214, 224], 0.62);
                  bank.tinted[k + ':warm'] = makeTinted(img, [235, 150, 75], 0.55);
                }
              } catch (e) {}
              resolve(true);
            };
            img.onerror = function () { resolve(false); };
          });
          img.src = base + '/' + def.file;
          bank.promises.push(p);
        })(keys[i]);
      }
      return bank.promises;
    };
    return bank;
  }

  /* ---------------- WebGL2 Bloom + Shockwave Post-FX Layer ---------------- */
  function createWebGLBloom() {
    var canvas = document.createElement('canvas');
    canvas.id = 'dc-fx-webgl-bloom';
    canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:14;mix-blend-mode:screen;';
    var gl = null;
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    } catch (e) { gl = null; }
    if (!gl) return { canvas: canvas, ok: false, resize: function(){}, render: function(){} };
    var software = false;
    try {
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      var rendererName = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
      software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(rendererName);
    } catch (e) {}
    var bloomScale = software ? 0.2 : 0.5;
    var blurW = 1, blurH = 1;

    var vsSrc = '#version 300 es\n' +
      'in vec2 aPos; out vec2 vUv;\n' +
      'void main(){ vUv = aPos * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(aPos, 0.0, 1.0); }';

    var fsSrc = '#version 300 es\n' +
      'precision highp float;\n' +
      'in vec2 vUv; out vec4 fragColor;\n' +
      'uniform sampler2D uTex;\n' +
      'uniform vec2 uTexel;\n' +
      'uniform vec2 uAspect;\n' +
      'uniform float uTime;\n' +
      'uniform vec4 uShocks[6];\n' +   // xy = uv, z = radius, w = intensity
      'uniform vec3 uShockCols[6];\n' +
      'uniform int uShockCount;\n' +
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }\n' +
      'float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);\n' +
      '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }\n' +
      'void main(){\n' +
      '  vec3 c0 = texture(uTex, vUv).rgb;\n' +
      '  // Dual-radius optical bloom (tight hot halo + wide atmospheric glow)\n' +
      '  vec3 tight = vec3(0.0);\n' +
      '  vec3 wide = vec3(0.0);\n' +
      '  const float ANG = 0.78539816;\n' + // pi/4 (8 directions)
      '  for(int i = 0; i < 8; i++){\n' +
      '    float a = float(i) * ANG;\n' +
      '    vec2 dir = vec2(cos(a), sin(a)) * uTexel;\n' +
      '    tight += texture(uTex, vUv + dir * 2.5).rgb * 0.65;\n' +
      '    tight += texture(uTex, vUv + dir * 5.5).rgb * 0.35;\n' +
      '    wide  += texture(uTex, vUv + dir * 11.0).rgb * 0.60;\n' +
      '    wide  += texture(uTex, vUv + dir * 20.0).rgb * 0.40;\n' +
      '  }\n' +
      '  tight /= 8.0; wide /= 8.0;\n' +
      '  vec3 bloom = c0 * 0.12 + tight * 0.38 + wide * 0.28;\n' +
      '  // Warm highlight boost for incandescent cores\n' +
      '  float lum = dot(bloom, vec3(0.299, 0.587, 0.114));\n' +
      '  bloom *= (0.68 + 0.30 * smoothstep(0.24, 0.92, lum));\n' +
      '  // GPU refractive/prismatic shockwave rings\n' +
      '  for(int s = 0; s < 6; s++){\n' +
      '    if(s >= uShockCount) break;\n' +
      '    vec4 sw = uShocks[s];\n' +
      '    vec2 d = (vUv - sw.xy) * uAspect;\n' +
      '    float dist = length(d);\n' +
      '    float n = (noise(d * 18.0 + uTime * 3.0) - 0.5) * 0.004;\n' +
      '    float r = sw.z;\n' +
      '    float w = max(0.006, r * 0.16);\n' +
      '    float ringR = exp(-pow((dist - (r + 0.003) + n) / w, 2.0));\n' +
      '    float ringG = exp(-pow((dist - r + n) / w, 2.0));\n' +
      '    float ringB = exp(-pow((dist - (r - 0.003) + n) / w, 2.0));\n' +
      '    vec3 col = uShockCols[s];\n' +
      '    bloom += vec3(ringR * col.r, ringG * col.g, ringB * col.b) * sw.w * 0.85;\n' +
      '  }\n' +
      '  float outA = clamp(max(bloom.r, max(bloom.g, bloom.b)), 0.0, 1.0);\n' +
      '  fragColor = vec4(bloom, outA);\n' +
      '}';

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('DCCombatFx WebGL2 shader err:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return { canvas: canvas, ok: false, resize: function(){}, render: function(){} };

    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('DCCombatFx WebGL2 link err:', gl.getProgramInfoLog(prog));
      return { canvas: canvas, ok: false, resize: function(){}, render: function(){} };
    }

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    var locPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    var uTex = gl.getUniformLocation(prog, 'uTex');
    var uTexel = gl.getUniformLocation(prog, 'uTexel');
    var uAspect = gl.getUniformLocation(prog, 'uAspect');
    var uTime = gl.getUniformLocation(prog, 'uTime');
    var uShocks = gl.getUniformLocation(prog, 'uShocks');
    var uShockCols = gl.getUniformLocation(prog, 'uShockCols');
    var uShockCount = gl.getUniformLocation(prog, 'uShockCount');

    var gw = 1, gh = 1;
    function resize(w, h) {
      gw = Math.max(2, Math.round(w * bloomScale));
      gh = Math.max(2, Math.round(h * bloomScale));
      blurW = Math.max(2, Math.round(w * 0.5));
      blurH = Math.max(2, Math.round(h * 0.5));
      canvas.width = gw;
      canvas.height = gh;
      gl.viewport(0, 0, gw, gh);
    }

    function render(emissiveCanvas, timeSec, shocks, vw, vh) {
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, emissiveCanvas);
      gl.uniform1i(uTex, 0);
      gl.uniform2f(uTexel, 1.0 / blurW, 1.0 / blurH);
      gl.uniform2f(uAspect, vw / vh, 1.0);
      gl.uniform1f(uTime, timeSec);

      var cnt = Math.min(6, shocks.length);
      gl.uniform1i(uShockCount, cnt);
      var swArr = new Float32Array(24);
      var colArr = new Float32Array(18);
      for (var i = 0; i < cnt; i++) {
        var s = shocks[i];
        swArr[i * 4 + 0] = s.x / vw;
        swArr[i * 4 + 1] = s.y / vh;
        swArr[i * 4 + 2] = s.radius / vh;
        swArr[i * 4 + 3] = s.intensity;
        colArr[i * 3 + 0] = s.col[0];
        colArr[i * 3 + 1] = s.col[1];
        colArr[i * 3 + 2] = s.col[2];
      }
      gl.uniform4fv(uShocks, swArr);
      gl.uniform3fv(uShockCols, colArr);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    return { canvas: canvas, ok: true, software: software, resize: resize, render: render };
  }

  /* ---------------- Main Overlay Engine ---------------- */
  function createOverlay(opts) {
    opts = opts || {};
    var rng = makeRng(opts.seed || 20261230);
    var manualClock = !!opts.manualClock;
    var mode = 'on'; // 'on' | 'reduced' | 'off'
    var enabled = true;
    var reducedMotion = prefersReducedSystem();
    var pausedHidden = false;
    var wasIdle = false;
    var combatDestroyed = {};
    var sprites = createSpriteBank(opts.assetBase || 'assets/fx');

    function rand(a, b) { return a + rng() * (b - a); }
    function randInt(a, b) { return Math.floor(rand(a, b + 0.9999)); }

    var canvas = null, ctx = null;
    var emCanvas = null, emCtx = null;
    var webgl = null;
    var dpr = 1, width = 1280, height = 720;
    var rafId = 0, lastTs = 0, elapsed = 0;
    var shakeEl = null;
    var shake = { mag: 0, ox: 0, oy: 0 };

    var scheduled = [];
    /* v0.758: Verankerung. Jedes gespawnte Objekt merkt sich seinen Anker (Karte/Bereich)
       und die Ankerlage beim Spawn; vor jedem Zeichnen wird es mit dem Anker mitgefuehrt. */
    var anchorCtx = null;

    function anchorSnap(ref) {
      if (ref == null) return null;
      var r = rectOf(ref);
      if (!r) return null;
      return { ref: ref, last: { left: r.left, top: r.top, width: r.width || 1, height: r.height || 1 } };
    }
    function setAnchor(a, b) {
      anchorCtx = { a: a == null ? null : a, b: b == null ? null : b, sa: null, sb: null };
    }
    function tagAnchored(o) {
      if (!o || !anchorCtx || o.__an) return o;
      var c = anchorCtx;
      if (!c.sa && c.a != null) c.sa = anchorSnap(c.a);
      if (!c.sb && c.b != null) c.sb = anchorSnap(c.b);
      if (!c.sa && !c.sb) return o;
      var copy = function (sn) { return sn ? { ref: sn.ref, last: { left: sn.last.left, top: sn.last.top, width: sn.last.width, height: sn.last.height } } : null; };
      if (c.sa && c.sb && c.sa.ref !== c.sb.ref) o.__an = { a: copy(c.sa), b: copy(c.sb) };
      else o.__an = { a: copy(c.sa || c.sb), b: null };
      return o;
    }
    function trackArray(arr) {
      var push = arr.push;
      arr.push = function () {
        for (var i = 0; i < arguments.length; i++) tagAnchored(arguments[i]);
        return push.apply(arr, arguments);
      };
      return arr;
    }
    function followOne(sn, o, keys) {
      if (!sn) return;
      var r = rectOf(sn.ref);
      if (!r) return; // Anker weg: letzte Lage behalten
      var L = sn.last;
      var sx = L.width ? (r.width || L.width) / L.width : 1;
      var sy = L.height ? (r.height || L.height) / L.height : 1;
      if (!isFinite(sx) || sx <= 0) sx = 1;
      if (!isFinite(sy) || sy <= 0) sy = 1;
      var moved = Math.abs(r.left - L.left) > 0.01 || Math.abs(r.top - L.top) > 0.01 || Math.abs(sx - 1) > 0.001 || Math.abs(sy - 1) > 0.001;
      if (moved) {
        for (var i = 0; i < keys.length; i += 2) {
          var kx = keys[i], ky = keys[i + 1];
          if (typeof o[kx] === 'number') o[kx] = r.left + (o[kx] - L.left) * sx;
          if (typeof o[ky] === 'number') o[ky] = r.top + (o[ky] - L.top) * sy;
        }
        var sk = Math.sqrt(sx * sy);
        ['radius', 'size', 'size0', 'size1', 'sizeEnd', 'r', 'r0', 'r1', 'w', 'h', 'cw', 'ch', 'width', 'tailLen', 'arc'].forEach(function (k) {
          if (typeof o[k] === 'number' && !(k === 'width' && o.type === 'pillar')) o[k] *= sk;
        });
        if (typeof o.vx === 'number') o.vx *= sx;
        if (typeof o.vy === 'number') o.vy *= sy;
      }
      L.left = r.left; L.top = r.top; L.width = r.width || L.width; L.height = r.height || L.height;
    }
    function followObj(o) {
      var an = o && o.__an;
      if (!an) return;
      if (an.b) {
        if (o.type === 'airstrike') {
          followOne(an.b, o, ['tx', 'ty']);
          return;
        }
        if (o.type === 'doctrineWave') {
          followOne(an.a, o, ['sx', 'sy']);
          followOne(an.b, o, ['fx0', 'fy']);
          if (typeof o.fx1 === 'number') {
            var rb = rectOf(an.b.ref);
            if (rb) o.fx1 = rb.right;
          }
          return;
        }
        if (typeof o.x0 === 'number') {
          followOne(an.a, o, ['x0', 'y0']);
          followOne(an.b, o, ['x1', 'y1']);
          return;
        }
        // Einzelpunkt: dem naeheren der beiden Anker folgen
        var pick = an.b;
        if (typeof o.x === 'number') {
          var da = Math.hypot(o.x - (an.a.last.left + an.a.last.width / 2), o.y - (an.a.last.top + an.a.last.height / 2));
          var db = Math.hypot(o.x - (an.b.last.left + an.b.last.width / 2), o.y - (an.b.last.top + an.b.last.height / 2));
          pick = da <= db ? an.a : an.b;
        }
        followOne(pick, o, ['x', 'y', 'left', 'top']);
        return;
      }
      followOne(an.a, o, ['x', 'y', 'x0', 'y0', 'x1', 'y1', 'left', 'top', 'tx', 'ty', 'sx', 'sy', 'fx0', 'fy']);
      if (o.type === 'doctrineWave' && typeof o.fx1 === 'number') {
        var rf = rectOf(an.a.ref);
        if (rf) o.fx1 = rf.right;
      }
    }
    function followAnchors() {
      var lists = [effects, particles, lights, decals, bgSmoke, fgSmoke];
      for (var li = 0; li < lists.length; li++) {
        var arr = lists[li];
        for (var i = 0; i < arr.length; i++) followObj(arr[i]);
      }
    }
    var decals = [];      // ground craters
    var lights = [];      // dynamic radial lighting
    var bgSmoke = [];     // behind active combat FX (ground dust, deploy dust)
    var fgSmoke = [];     // billowing smoke & rising plumes
    var effects = [];     // flipbook explosions, projectiles, beams, jets, shockwaves, text
    var particles = [];   // sparks, debris, embers, casings, motes
    [effects, particles, lights, decals, bgSmoke, fgSmoke].forEach(trackArray);
    var statuses = {};    // uid -> { ref, burn, fog, shield, buff, debuff, t, nextEmber, nextTracer }
    var cardAnims = {};   // key -> DOM card recoil/hit/deploy/destroy

    function pickShakeEl() {
      if (typeof document === 'undefined') return null;
      // In 2.5D camera mode, shake the outer #cam-viewport, NEVER the transformed #cam-world!
      var camVp = document.getElementById('cam-viewport');
      if (camVp) return camVp;
      return document.querySelector('.table') || document.getElementById('app') || document.body;
    }

    function resetShakeEl() {
      if (shakeEl && shakeEl.style) {
        try { shakeEl.style.transform = ''; } catch (e) {}
      }
      shakeEl = null;
    }

    function onVisibilityChange() {
      try {
        pausedHidden = !!(typeof document !== 'undefined' && document.hidden);
        if (pausedHidden) {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        } else if (canvas && canvas.isConnected && !manualClock) {
          startLoop();
        }
      } catch (e) {}
    }

    function mount(parent) {
      try {
        if (typeof document === 'undefined') return;
        sprites.load();
        if (canvas && canvas.isConnected) return;
        var host = parent || pickFxHost() || document.body;
        fxHost = host;
        if (!host) return;
        canvas = document.createElement('canvas');
        canvas.id = 'dc-fx-canvas';
        canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:14;';
        host.appendChild(canvas);
        ctx = canvas.getContext('2d');

        emCanvas = document.createElement('canvas');
        emCtx = emCanvas.getContext('2d');

        webgl = createWebGLBloom();
        if (webgl.ok) host.appendChild(webgl.canvas);

        shakeEl = pickShakeEl();
        wasIdle = false;
        resize();
        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', onVisibilityChange);
        pausedHidden = !!document.hidden;
        if (!manualClock && !pausedHidden) startLoop();
      } catch (e) {}
    }

    function unmount() {
      try {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (typeof window !== 'undefined') window.removeEventListener('resize', resize);
        if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange);
        resetAllCardAnims();
        resetShakeEl();
        if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
        if (webgl && webgl.canvas && webgl.canvas.parentNode) webgl.canvas.parentNode.removeChild(webgl.canvas);
        if (webgl && webgl.ok && webgl.canvas.getContext) {
          try {
            var oldGl = webgl.canvas.getContext('webgl2');
            var lose = oldGl && oldGl.getExtension('WEBGL_lose_context');
            if (lose) lose.loseContext();
          } catch (eLose) {}
        }
        canvas = null; ctx = null; emCanvas = null; emCtx = null; webgl = null;
      } catch (e) {}
    }

    function placeFxCanvas(cv) {
      if (!cv || !fxHost) return;
      if (fxHost === document.body) {
        cv.style.position = 'fixed'; cv.style.left = '0px'; cv.style.top = '0px';
        cv.style.width = '100%'; cv.style.height = '100%';
        return;
      }
      cv.style.position = 'absolute';
      if (cv.offsetParent === fxHost) {
        cv.style.left = '0px'; cv.style.top = '0px';
      } else {
        // Flacher Tisch: Lage per Messung korrigieren (kein Perspektiv-Transform im flachen Tisch).
        cv.style.left = '0px'; cv.style.top = '0px';
        var hr = fxHost.getBoundingClientRect();
        var cr = cv.getBoundingClientRect();
        var dx = (hr.left + fxHost.clientLeft) - cr.left;
        var dy = (hr.top + fxHost.clientTop) - cr.top;
        if (Math.abs(dx) > 0.5) cv.style.left = dx + 'px';
        if (Math.abs(dy) > 0.5) cv.style.top = dy + 'px';
      }
      cv.style.width = width + 'px';
      cv.style.height = height + 'px';
    }

    function syncFxHost() {
      if (typeof document === 'undefined' || !canvas) return;
      var want = pickFxHost();
      if (!want) return;
      if (want !== fxHost || canvas.parentNode !== want) {
        fxHost = want;
        globalRectCache = {};
        areaRectCache = {};
        want.appendChild(canvas);
        if (webgl && webgl.canvas) want.appendChild(webgl.canvas);
      }
    }

    function resize() {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      syncFxHost();
      if (fxHost && fxHost !== document.body) {
        width = Math.max(1, fxHost.clientWidth || fxHost.offsetWidth || window.innerWidth || 1280);
        height = Math.max(1, fxHost.clientHeight || fxHost.offsetHeight || window.innerHeight || 720);
      } else {
        width = window.innerWidth || 1280;
        height = window.innerHeight || 720;
      }
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Half-res emissive buffer for fast optical bloom
      emCanvas.width = Math.max(2, Math.round(width * 0.5));
      emCanvas.height = Math.max(2, Math.round(height * 0.5));
      emCtx.setTransform(0.5, 0, 0, 0.5, 0, 0);

      if (webgl && webgl.ok) webgl.resize(width, height);
      placeFxCanvas(canvas);
      if (webgl && webgl.canvas) placeFxCanvas(webgl.canvas);
    }

    function ensureMounted() {
      if (enabled && typeof document !== 'undefined' && document.getElementById('app') && (!canvas || !canvas.isConnected)) mount();
    }

    function schedule(delayMs, fn) {
      if (delayMs <= 0) fn();
      else {
        var ctxAtSchedule = anchorCtx;
        scheduled.push({ t: elapsed + delayMs, fn: function () {
          var prev = anchorCtx;
          anchorCtx = ctxAtSchedule;
          try { fn(); } finally { anchorCtx = prev; }
        } });
      }
    }

    function addShake(amount) {
      if (!enabled || reducedMotion) return;
      shake.mag = Math.min(18, Math.max(shake.mag, amount));
    }

    function resetAllCardAnims() {
      var ks = Object.keys(cardAnims);
      for (var i = 0; i < ks.length; i++) {
        var a = cardAnims[ks[i]];
        if (a && a.el) { a.el.style.transform = ''; a.el.style.filter = ''; a.el.style.opacity = ''; }
      }
      cardAnims = {};
    }

    function clear() {
      scheduled = []; decals = []; lights = []; bgSmoke = []; fgSmoke = [];
      effects = []; particles = []; statuses = {};
      resetAllCardAnims();
      shake.mag = 0; shake.ox = 0; shake.oy = 0;
      if (shakeEl) shakeEl.style.transform = '';
      if (ctx) ctx.clearRect(0, 0, width, height);
      if (emCtx) emCtx.clearRect(0, 0, width, height);
    }

    /* ---------------- Smooth Sub-Frame Flipbook Renderer ---------------- */
    function getSheetImg(key, tint) {
      if (tint && sprites.tinted[key + ':' + tint]) return sprites.tinted[key + ':' + tint];
      return sprites.imgs[key] || null;
    }

    function drawFlipbookSmooth(c, key, u, x, y, w, h, rot, alpha, additive, tint, anchorBottom) {
      var img = getSheetImg(key, tint);
      if (!img || alpha <= 0.004) return;
      var def = SHEET_DEFS[key];
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      var cw = iw / def.cols;
      var ch = ih / def.rows;
      var maxF = def.frames - 1;
      var fExact = clamp(u, 0, 0.9999) * maxF;
      var f0 = Math.floor(fExact);
      var f1 = Math.min(maxF, f0 + 1);
      var frac = fExact - f0;

      c.save();
      c.translate(x, y);
      if (rot) c.rotate(rot);
      if (additive) c.globalCompositeOperation = 'lighter';

      var dx = -w * 0.5;
      var dy = anchorBottom ? -h : -h * 0.5;

      // Draw frame f0
      var c0 = f0 % def.cols, r0 = Math.floor(f0 / def.cols);
      c.globalAlpha = alpha * (1 - frac * 0.85);
      c.drawImage(img, c0 * cw, r0 * ch, cw, ch, dx, dy, w, h);

      // Crossfade frame f1 for silky-smooth motion
      if (f1 !== f0 && frac > 0.03) {
        var c1 = f1 % def.cols, r1 = Math.floor(f1 / def.cols);
        c.globalAlpha = alpha * frac;
        c.drawImage(img, c1 * cw, r1 * ch, cw, ch, dx, dy, w, h);
      }
      c.restore();
    }

    /* ---------------- DOM Card Reactions (preserved & enhanced from v3) ---------------- */
    function triggerCardAnim(ref, kind, optsA) {
      if (!enabled || reducedMotion) return;
      var el = resolveEl(ref);
      if (!el) return;
      var key = el.getAttribute('data-uid') || ('el_' + Math.random());
      optsA = optsA || {};
      cardAnims[key] = {
        el: el, kind: kind, age: 0, life: optsA.life || 320,
        dx: optsA.dx || 0, dy: optsA.dy || 0, rot: optsA.rot || 0, power: optsA.power || 1, noFlash: !!optsA.noFlash
      };
    }

    function updateCardAnims(dt) {
      var keys = Object.keys(cardAnims);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], a = cardAnims[k];
        if (!a.el || !a.el.isConnected) { delete cardAnims[k]; continue; }
        a.age += dt;
        var u = clamp(a.age / a.life, 0, 1);

        if (a.kind === 'recoil') {
          var k1 = u < 0.22 ? easeOutQuad(u / 0.22) : Math.exp(-(u - 0.22) * 5.2) * Math.cos((u - 0.22) * 10);
          a.el.style.transform = 'translate(' + (a.dx * k1).toFixed(1) + 'px,' + (a.dy * k1).toFixed(1) + 'px) rotate(' + (a.rot * k1).toFixed(2) + 'deg)';
          a.el.style.filter = u < 0.25 ? 'brightness(' + (1 + 0.35 * (1 - u / 0.25)).toFixed(2) + ')' : '';
        } else if (a.kind === 'hit') {
          var hk = u < 0.18 ? easeOutQuad(u / 0.18) : Math.exp(-(u - 0.18) * 4.8) * Math.cos((u - 0.18) * 16);
          a.el.style.transform = 'translate(' + (a.dx * hk).toFixed(1) + 'px,' + (a.dy * hk).toFixed(1) + 'px) rotate(' + (a.rot * hk).toFixed(2) + 'deg)';
          if (a.noFlash) {
            a.el.style.filter = '';
          } else if (u < 0.38) {
            var fl = 1 - u / 0.38;
            a.el.style.filter = 'brightness(' + (1 + fl * 0.95 * a.power).toFixed(2) + ') saturate(' + (1 + fl * 0.5).toFixed(2) + ')';
          } else { a.el.style.filter = ''; }
        } else if (a.kind === 'deflect') {
          var dk = Math.exp(-u * 6.5) * Math.sin(u * 38);
          a.el.style.transform = 'translate(' + (dk * 4.5).toFixed(1) + 'px,' + (dk * -2).toFixed(1) + 'px)';
          a.el.style.filter = u < 0.4 ? 'brightness(' + (1 + (1 - u / 0.4) * 0.7).toFixed(2) + ') contrast(1.18)' : '';
        } else if (a.kind === 'flinch') {
          // Subtle hunker/flinch when suppressed by incoming stray rounds
          var fk = Math.sin(u * Math.PI);
          a.el.style.transform = 'translate(' + (a.dx * fk).toFixed(1) + 'px,' + (3.2 * fk).toFixed(1) + 'px) scale(' + (1 - 0.025 * fk).toFixed(3) + ')';
          a.el.style.filter = 'brightness(' + (1 - 0.18 * fk).toFixed(2) + ')';
        } else if (a.kind === 'deploy') {
          var dy2, sc;
          if (u < 0.45) {
            var du = easeInQuad(u / 0.45);
            dy2 = lerp(-26, 2.5, du); sc = lerp(1.16, 0.96, du);
          } else {
            var bu = (u - 0.45) / 0.55;
            dy2 = lerp(2.5, 0, easeOutCubic(bu)); sc = lerp(0.96, 1.0, easeOutCubic(bu));
          }
          a.el.style.transform = 'translateY(' + dy2.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
          a.el.style.filter = u < 0.45 ? 'brightness(' + (1.28 - u * 0.5).toFixed(2) + ')' : '';
        } else if (a.kind === 'destroy') {
          var shakeX = u < 0.35 ? Math.sin(u * 90) * (1 - u / 0.35) * 6.5 : 0;
          var sink = easeInQuad(clamp((u - 0.25) / 0.75, 0, 1));
          a.el.style.transform = 'translate(' + shakeX.toFixed(1) + 'px,' + (sink * 10).toFixed(1) + 'px) rotate(' + (a.rot * sink).toFixed(1) + 'deg) scale(' + lerp(1.0, 0.83, sink).toFixed(3) + ')';
          var br = lerp(1.45, 0.20, easeOutCubic(Math.min(1, u * 1.4)));
          a.el.style.filter = 'brightness(' + br.toFixed(2) + ') contrast(1.48) sepia(' + clamp(u * 1.2, 0, 0.88).toFixed(2) + ')';
          a.el.style.opacity = (u > 0.55 ? clamp(1 - (u - 0.55) / 0.45, 0, 1) : 1).toFixed(2);
        }

        if (u >= 1) {
          if (a.kind !== 'destroy') { a.el.style.transform = ''; a.el.style.filter = ''; a.el.style.opacity = ''; }
          delete cardAnims[k];
        }
      }
    }

    /* ---------------- Layer Helpers ---------------- */
    function addLight(x, y, radius, color, alpha, life) {
      lights.push({ x: x, y: y, radius: radius, color: color || '#ff9c38', alpha: alpha != null ? alpha : 0.45, age: 0, life: life || 300 });
    }

    function addCrater(x, y, size, life, glowing) {
      if (!enabled) return;
      if (decals.length >= 12) decals.shift();
      decals.push({
        x: x, y: y, size: size || 80, rot: rand(0, TWO_PI),
        variant: randInt(0, 3), age: 0, life: life || 11000, glowing: !!glowing
      });
    }

    function spawnSmokePuff(x, y, optsS) {
      if (!enabled) return;
      optsS = optsS || {};
      var arr = optsS.bg ? bgSmoke : fgSmoke;
      var maxS = optsS.bg ? (reducedMotion ? 22 : 45) : (reducedMotion ? 32 : 65);
      if (arr.length >= maxS) arr.shift();
      var sheets = optsS.sheet ? [optsS.sheet] : ['wispy01', 'wispy02', 'cloud01'];
      arr.push({
        sheet: sheets[randInt(0, sheets.length - 1)],
        tint: optsS.tint || 'dark',
        x: x, y: y,
        vx: optsS.vx || 0, vy: optsS.vy || -18,
        drag: optsS.drag || 1.8,
        size0: optsS.size0 || 48,
        size1: optsS.size1 || 118,
        rot: rand(0, TWO_PI),
        vrot: rand(-0.65, 0.65),
        alpha: optsS.alpha != null ? optsS.alpha : 0.68,
        age: 0, life: optsS.life || 1400,
        frameStart: rand(0, 0.25),
        frameSpan: optsS.frameSpan || 0.72,
        anchorBottom: !!optsS.anchorBottom,
        aspect: optsS.aspect || 1.0
      });
    }

    function spawnSmokeCloud(x, y, count, optsS) {
      optsS = optsS || {};
      for (var i = 0; i < count; i++) {
        var ang = rand(0, TWO_PI);
        var spd = rand(optsS.speedMin || 14, optsS.speedMax || 68);
        spawnSmokePuff(x + rand(-10, 10), y + rand(-10, 10), {
          bg: optsS.bg,
          sheet: optsS.sheet,
          tint: optsS.tint || 'dark',
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd + (optsS.rise != null ? optsS.rise : -24),
          drag: optsS.drag || 2.1,
          size0: rand((optsS.size || 56) * 0.7, (optsS.size || 56) * 1.15),
          size1: rand((optsS.sizeEnd || 126) * 0.85, (optsS.sizeEnd || 126) * 1.25),
          alpha: (optsS.alpha != null ? optsS.alpha : 0.62) * rand(0.8, 1.05),
          life: rand((optsS.life || 1300) * 0.75, (optsS.life || 1300) * 1.2)
        });
      }
    }

    function spawnParticle(p) {
      if (!enabled) return;
      if (reducedMotion && rng() > 0.45) return;
      var maxP = reducedMotion ? 160 : 360;
      if (particles.length >= maxP) particles.shift();
      particles.push({
        x: p.x, y: p.y, vx: p.vx || 0, vy: p.vy || 0,
        g: p.g != null ? p.g : 0, drag: p.drag != null ? p.drag : 0,
        size: p.size || 3, sizeEnd: p.sizeEnd != null ? p.sizeEnd : 0.5,
        color: p.color || '#ffb84d', color2: p.color2 || null,
        alpha: p.alpha != null ? p.alpha : 1,
        age: 0, life: p.life || 500,
        kind: p.kind || 'dot',
        rot: p.rot || rand(0, TWO_PI), vrot: p.vrot || rand(-7, 7),
        additive: !!p.additive,
        emissive: p.emissive != null ? !!p.emissive : !!p.additive
      });
    }

    function spawnSparks(x, y, count, optsSp) {
      optsSp = optsSp || {};
      var baseA = optsSp.angle != null ? optsSp.angle : 0;
      var spread = optsSp.spread != null ? optsSp.spread : TWO_PI;
      for (var i = 0; i < count; i++) {
        var a = baseA + rand(-spread * 0.5, spread * 0.5);
        var spd = rand(optsSp.speedMin || 110, optsSp.speedMax || 390);
        spawnParticle({
          x: x + rand(-4, 4), y: y + rand(-4, 4),
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - rand(15, 70),
          g: optsSp.g != null ? optsSp.g : 380, drag: 1.5,
          size: rand(1.6, 3.4), sizeEnd: 0.4,
          color: optsSp.color || (rng() < 0.45 ? '#fff7d6' : '#ffad38'),
          color2: '#ff5210',
          alpha: 1, life: rand(optsSp.lifeMin || 260, optsSp.lifeMax || 680),
          kind: 'spark', additive: true, emissive: true
        });
      }
    }

    function spawnDebris(x, y, count, optsD) {
      optsD = optsD || {};
      for (var i = 0; i < count; i++) {
        var a = rand(0, TWO_PI);
        var spd = rand(optsD.speedMin || 75, optsD.speedMax || 260);
        spawnParticle({
          x: x + rand(-8, 8), y: y + rand(-8, 8),
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - rand(50, 140),
          g: 520, drag: 0.65,
          size: rand(optsD.sizeMin || 3.2, optsD.sizeMax || 7.2),
          sizeEnd: rand(2.0, 4.2),
          color: optsD.color || (rng() < 0.5 ? '#262320' : '#4a4036'),
          alpha: 0.96, life: rand(520, 1150),
          kind: 'shard', additive: false, emissive: false
        });
      }
    }

    function spawnShellCasing(x, y, fireAngle) {
      var eject = fireAngle + Math.PI * 0.52 + rand(-0.28, 0.28);
      var spd = rand(55, 115);
      spawnParticle({
        x: x, y: y, vx: Math.cos(eject) * spd, vy: Math.sin(eject) * spd - rand(35, 75),
        g: 440, drag: 0.35, size: 3.6, sizeEnd: 3.2,
        color: '#f2ca68', alpha: 0.96, life: rand(500, 780),
        kind: 'casing', additive: false, emissive: false
      });
    }

    function spawnMuzzleFlash(x, y, angle, scale) {
      scale = scale || 1;
      effects.push({
        type: 'muzzle', x: x, y: y, angle: angle,
        size: 62 * scale, variant: randInt(0, 3),
        age: 0, life: 135 + 35 * scale
      });
      addLight(x + Math.cos(angle) * 16, y + Math.sin(angle) * 16, 110 * scale, '#ffbd54', 0.58, 170);
      spawnSmokePuff(x + Math.cos(angle) * 14, y + Math.sin(angle) * 14, {
        sheet: 'wispy01', tint: 'fog',
        vx: Math.cos(angle) * 52, vy: Math.sin(angle) * 52 - 14,
        drag: 2.8, size0: 26 * scale, size1: 72 * scale,
        alpha: 0.34, life: 680
      });
    }

    /* ---------------- AAA Multi-Stage Volumetric Explosion ---------------- */
    function spawnExplosion(x, y, power, optsE) {
      optsE = optsE || {};
      var sc = clamp(power || 1.0, 0.45, 2.2);
      var expKeys = ['exp00', 'exp01', 'exp02'];
      var expSheet = optsE.sheet || expKeys[randInt(0, expKeys.length - 1)];

      // Stage 1: Blinding core flash + dynamic ground light
      effects.push({
        type: 'flash', x: x, y: y, radius: 42 * sc,
        color: optsE.flashColor || '#fff4cc', age: 0, life: 64 + 12 * sc
      });
      addLight(x, y, 190 * sc, '#ff9432', Math.min(0.46, 0.32 * sc), 440 + 140 * sc);

      // Stage 1b: Refractive GPU + Canvas2D shockwave ring
      effects.push({
        type: 'shockwave', x: x, y: y,
        r0: 12 * sc, r1: 148 * sc,
        color: optsE.ringColor || '#ffcf78',
        rgb: [1.0, 0.80, 0.45],
        width: 4.5 * sc, age: 0, life: 380 + 80 * sc
      });

      // Stage 2a: Ground dust ring hugging the board (behind fireball)
      var ringCount = Math.round(7 + 5 * sc);
      for (var r = 0; r < ringCount; r++) {
        var ra = (r / ringCount) * TWO_PI + rand(-0.22, 0.22);
        var rSpd = rand(55, 130) * sc;
        spawnSmokePuff(x + Math.cos(ra) * 8 * sc, y + Math.sin(ra) * 8 * sc, {
          bg: true, sheet: (r % 2 === 0 ? 'cloud01' : 'wispy02'), tint: 'dust',
          vx: Math.cos(ra) * rSpd, vy: Math.sin(ra) * rSpd * 0.72,
          drag: 2.6, size0: 32 * sc, size1: 96 * sc,
          alpha: 0.46, life: rand(680, 1180)
        });
      }

      // Stage 2b: Blazing additive FireBall01 core (gives incandescent interior detail)
      effects.push({
        type: 'flipbook', sheet: 'fireball',
        x: x, y: y - 4 * sc,
        size0: 66 * sc, size1: 138 * sc,
        rot: rand(0, TWO_PI), vrot: rand(-0.8, 0.8),
        alpha: 0.36, additive: true, emissive: true,
        age: 0, life: 320 + 60 * sc,
        uStart: 0.0, uEnd: 0.85
      });

      // Stage 3: Primary Houdini volumetric explosion (fireball -> cooling billowing dark smoke!)
      effects.push({
        type: 'flipbook', sheet: expSheet,
        x: x, y: y - 8 * sc,
        size0: 128 * sc, size1: 218 * sc,
        rot: rand(-0.5, 0.5), vrot: rand(-0.2, 0.2),
        alpha: 0.98, additive: false, emissive: true, emissiveFadeEnd: 0.32,
        age: 0, life: 1080 + 260 * sc,
        uStart: 0.0, uEnd: 1.0
      });

      // Secondary offset rolling fireball lobe for large blasts
      if (sc >= 1.05) {
        var ox = rand(-18, 18) * sc, oy = rand(-16, 10) * sc;
        var altSheet = expKeys[(expKeys.indexOf(expSheet) + 1) % expKeys.length];
        schedule(55, function () {
          effects.push({
            type: 'flipbook', sheet: altSheet,
            x: x + ox, y: y + oy,
            size0: 94 * sc, size1: 175 * sc,
            rot: rand(0, TWO_PI), vrot: rand(-0.25, 0.25),
            alpha: 0.88, additive: false, emissive: true, emissiveFadeEnd: 0.38,
            age: 0, life: 980 + 220 * sc,
            uStart: 0.0, uEnd: 1.0
          });
        });
      }

      // Stage 2c: High-velocity glowing sparks + tumbling dark shrapnel
      spawnSparks(x, y, Math.round(18 + 20 * sc), { speedMin: 120 * sc, speedMax: 390 * sc, lifeMax: 760 });
      spawnDebris(x, y, Math.round(8 + 10 * sc), { speedMin: 85 * sc, speedMax: 270 * sc });

      // Stage 4: Scorched crater + rising vertical smoke plume (DiscSmoke01) + drifting embers
      if (optsE.crater !== false) {
        addCrater(x, y, (68 + 28 * sc), 12000, sc >= 0.95);
      }
      if (sc >= 0.85) {
        schedule(240, function () {
          spawnSmokePuff(x + rand(-8, 8), y + 10, {
            sheet: 'plume01', tint: 'dark',
            vx: rand(-6, 6), vy: -18 * sc, drag: 0.5,
            size0: 54 * sc, size1: 108 * sc, aspect: 1.9,
            alpha: 0.52, life: 2200 + 600 * sc, anchorBottom: true
          });
        });
      }
      // Floating glowing embers
      var embCnt = Math.round(6 + 8 * sc);
      for (var e = 0; e < embCnt; e++) {
        spawnParticle({
          x: x + rand(-24, 24) * sc, y: y + rand(-18, 12) * sc,
          vx: rand(-28, 28), vy: rand(-75, -28),
          g: -12, drag: 0.6, size: rand(1.6, 3.2), sizeEnd: 0.3,
          color: rng() < 0.45 ? '#ffe082' : '#ff6f1c',
          alpha: 0.95, life: rand(850, 1850),
          kind: 'ember', additive: true, emissive: true
        });
      }

      addShake(Math.min(16, 4.5 + 6.5 * sc));
    }

    function spawnFloatingText(x, y, text, color) {
      effects.push({
        type: 'text', x: x, y: y, text: text, color: color || '#ffd27d',
        age: 0, life: 1050
      });
    }

    function edgePoint(fromRect, toRect) {
      var dx = toRect.cx - fromRect.cx;
      var dy = toRect.cy - fromRect.cy;
      var dist = Math.hypot(dx, dy) || 1;
      var ux = dx / dist, uy = dy / dist;
      return {
        x: fromRect.cx + ux * (fromRect.width * 0.42),
        y: fromRect.cy + uy * (fromRect.height * 0.42),
        ux: ux, uy: uy, angle: Math.atan2(dy, dx), dist: dist
      };
    }

    /* ---------------- Combat Impact Resolver ---------------- */
    function spawnImpact(targetRef, targetRect, weapon, outcome, targetClass, dmg, ux, uy) {
      var x = targetRect.cx + rand(-8, 8);
      var y = targetRect.cy + rand(-6, 6);

      if (outcome === 'deflect') {
        // Metallic ricochet: angled bouncing tracer + white-hot spark shower + metallic flash
        effects.push({ type: 'flash', x: x, y: y, radius: 46, color: '#e6f5ff', age: 0, life: 110 });
        effects.push({
          type: 'shockwave', x: x, y: y, r0: 6, r1: 58,
          color: '#b8e8ff', rgb: [0.72, 0.91, 1.0], width: 2.8, age: 0, life: 250
        });
        addLight(x, y, 95, '#b8e8ff', 0.55, 190);
        // Ricochet streak bouncing off at a sharp angle
        var inAngle = Math.atan2(uy, ux);
        var ricAngle = inAngle + Math.PI + (rng() < 0.5 ? 0.65 : -0.65);
        effects.push({
          type: 'tracer',
          x0: x, y0: y,
          x1: x + Math.cos(ricAngle) * 165, y1: y + Math.sin(ricAngle) * 165,
          tailLen: 55, width: 2.4, color: '#eefaff', glowColor: '#88d8ff',
          age: 0, life: 240
        });
        spawnSparks(x, y, 24, { angle: ricAngle, spread: 1.05, speedMin: 140, speedMax: 420, color: '#e6f6ff', lifeMax: 520 });
        triggerCardAnim(targetRef, 'deflect', { life: 360 });
        spawnFloatingText(x, targetRect.top + 8, 'ABPRALLER', '#d6f0ff');
        return;
      }

      if (outcome === 'destroy') {
        playDestroy(targetRef, targetClass);
        if (dmg > 0) spawnFloatingText(x, targetRect.top + 6, '-' + dmg, '#ff7357');
        return;
      }

      // Normal hit scaled by weapon
      if (weapon === 'rifle' || weapon === 'mg') {
        effects.push({ type: 'flash', x: x, y: y, radius: weapon === 'mg' ? 38 : 30, color: '#ffe8a8', age: 0, life: 95 });
        addLight(x, y, 78, '#ffaa44', 0.44, 150);
        spawnSparks(x, y, weapon === 'mg' ? 14 : 9, { speedMin: 95, speedMax: 270, lifeMax: 400 });
        spawnSmokeCloud(x, y, weapon === 'mg' ? 3 : 2, { sheet: 'wispy02', tint: 'dust', size: 28, sizeEnd: 74, alpha: 0.48, life: 780, rise: -16 });
        triggerCardAnim(targetRef, 'hit', { dx: ux * 7, dy: uy * 7, rot: rand(-2.5, 2.5), life: 300, power: 0.85 });
      } else if (weapon === 'cannon') {
        spawnExplosion(x, y, 1.08, { sheet: 'exp01' });
        triggerCardAnim(targetRef, 'hit', { dx: ux * 13, dy: uy * 13, rot: rand(-4.5, 4.5), life: 380, power: 1.2 });
      } else if (weapon === 'artillery') {
        spawnExplosion(x, y, 1.48, { sheet: 'exp02' });
        triggerCardAnim(targetRef, 'hit', { dx: ux * 15, dy: uy * 15, rot: rand(-5.5, 5.5), life: 430, power: 1.35 });
      } else if (weapon === 'air') {
        spawnExplosion(x - 14, y - 6, 1.18, { sheet: 'exp00' });
        schedule(130, function () { spawnExplosion(x + 16, y + 8, 1.35, { sheet: 'exp02' }); });
        triggerCardAnim(targetRef, 'hit', { dx: ux * 14, dy: uy * 14, rot: rand(-5, 5), life: 440, power: 1.3, noFlash: true });
      }

      if (dmg > 0) spawnFloatingText(x, targetRect.top + 8, '-' + dmg, '#ff8d63');
    }

    /* ---------------- Public Combat Sequences ---------------- */
    function playCombat(cfg) {
      if (!enabled) return;
      cfg = cfg || {};
      setAnchor(cfg.attacker, cfg.target);
      var aRect = rectOf(cfg.attacker);
      var tRect = rectOf(cfg.target);
      if (!aRect || !tRect) return;

      var weapon = cfg.weapon || 'rifle';
      var outcome = cfg.outcome || 'hit';
      var targetClass = cfg.targetClass || 'infantry';
      var dmg = cfg.dmg != null ? cfg.dmg : 0;
      var impactDelay = cfg.impactDelayMs != null ? cfg.impactDelayMs : 620;
      var salvo = Array.isArray(cfg.salvo) && cfg.salvo.length ? cfg.salvo : [0];

      for (var s = 0; s < salvo.length; s++) {
        (function (sIdx, delay) {
          var isLast = (sIdx === salvo.length - 1);
          schedule(delay, function () {
            var ar = rectOf(cfg.attacker) || aRect;
            var tr = rectOf(cfg.target) || tRect;
            var ep = edgePoint(ar, tr);
            var tx = tr.cx + rand(-8, 8), ty = tr.cy + rand(-6, 6);

            if (weapon === 'rifle') {
              var travel = Math.min(240, impactDelay * 0.42);
              var fireWait = Math.max(0, impactDelay - travel);
              schedule(fireWait, function () {
                spawnMuzzleFlash(ep.x, ep.y, ep.angle, 0.85);
                spawnShellCasing(ep.x, ep.y, ep.angle);
                triggerCardAnim(cfg.attacker, 'recoil', { dx: -ep.ux * 5, dy: -ep.uy * 5, rot: rand(-1.5, 1.5), life: 240 });
                effects.push({
                  type: 'tracer', x0: ep.x, y0: ep.y, x1: tx, y1: ty,
                  tailLen: 70, width: 2.6, color: '#fff8dc', glowColor: '#ffad38',
                  age: 0, life: travel
                });
              });
              schedule(impactDelay, function () {
                spawnImpact(cfg.target, tr, weapon, isLast ? outcome : 'hit', targetClass, isLast ? dmg : 0, ep.ux, ep.uy);
              });
            } else if (weapon === 'mg') {
              // 7-round staggered MG burst leading into final impact
              var burstN = 7;
              var span = Math.max(360, impactDelay - 160);
              for (var b = 0; b < burstN; b++) {
                (function (bi) {
                  var bt = Math.round((bi / (burstN - 1)) * span);
                  var trv = 165;
                  schedule(bt, function () {
                    var jx = rand(-14, 14), jy = rand(-10, 10);
                    spawnMuzzleFlash(ep.x + rand(-3, 3), ep.y + rand(-3, 3), ep.angle + rand(-0.07, 0.07), 0.78);
                    if (bi % 2 === 0) spawnShellCasing(ep.x, ep.y, ep.angle);
                    triggerCardAnim(cfg.attacker, 'recoil', { dx: -ep.ux * 3.5, dy: -ep.uy * 3.5, rot: rand(-1.2, 1.2), life: 130 });
                    effects.push({
                      type: 'tracer', x0: ep.x, y0: ep.y, x1: tr.cx + jx, y1: tr.cy + jy,
                      tailLen: 64, width: 2.4, color: '#fff7d4', glowColor: '#ff9b2e',
                      age: 0, life: trv
                    });
                    if (bi < burstN - 1) {
                      schedule(trv, function () {
                        spawnSparks(tr.cx + jx, tr.cy + jy, 4, { speedMin: 70, speedMax: 185, lifeMax: 260 });
                        spawnSmokePuff(tr.cx + jx, tr.cy + jy, { sheet: 'wispy02', tint: 'dust', size0: 18, size1: 44, alpha: 0.34, life: 480 });
                      });
                    }
                  });
                })(b);
              }
              schedule(impactDelay, function () {
                spawnImpact(cfg.target, tr, weapon, isLast ? outcome : 'hit', targetClass, isLast ? dmg : 0, ep.ux, ep.uy);
              });
            } else if (weapon === 'cannon') {
              var cTrv = Math.min(270, impactDelay * 0.45);
              var cWait = Math.max(0, impactDelay - cTrv);
              schedule(cWait, function () {
                spawnMuzzleFlash(ep.x, ep.y, ep.angle, 1.55);
                addShake(5.5);
                triggerCardAnim(cfg.attacker, 'recoil', { dx: -ep.ux * 12, dy: -ep.uy * 12, rot: rand(-3.2, 3.2), life: 360 });
                effects.push({
                  type: 'shell', x0: ep.x, y0: ep.y, x1: tx, y1: ty,
                  arc: 0, width: 4.2, age: 0, life: cTrv, nextSmoke: 0
                });
              });
              schedule(impactDelay, function () {
                spawnImpact(cfg.target, tr, weapon, isLast ? outcome : 'hit', targetClass, isLast ? dmg : 0, ep.ux, ep.uy);
              });
            } else if (weapon === 'artillery') {
              var aTrv = Math.max(520, impactDelay - 60);
              var aWait = Math.max(0, impactDelay - aTrv);
              schedule(aWait, function () {
                spawnMuzzleFlash(ep.x, ep.y, ep.angle - 0.35, 1.7);
                addShake(6.5);
                triggerCardAnim(cfg.attacker, 'recoil', { dx: -ep.ux * 13, dy: -ep.uy * 13, rot: rand(-3.5, 3.5), life: 420 });
                effects.push({
                  type: 'shell', x0: ep.x, y0: ep.y, x1: tx, y1: ty,
                  arc: Math.max(150, ep.dist * 0.52), width: 4.8, age: 0, life: aTrv, nextSmoke: 0
                });
                effects.push({
                  type: 'reticle', x: tr.cx, y: tr.cy, r: Math.max(tr.width, tr.height) * 0.54,
                  age: 0, life: aTrv
                });
              });
              schedule(impactDelay, function () {
                spawnImpact(cfg.target, tr, weapon, isLast ? outcome : 'hit', targetClass, isLast ? dmg : 0, ep.ux, ep.uy);
              });
            } else if (weapon === 'air') {
              // Twin-engine strike aircraft flyover with offset shadow + falling bombs
              var flyDur = Math.max(1250, impactDelay + 420);
              effects.push({
                type: 'airstrike',
                x0: -140, y0: tr.cy + 140,
                x1: width + 180, y1: tr.cy - 180,
                tx: tr.cx, ty: tr.cy,
                dropAt: Math.max(260, impactDelay - 320),
                dropped: false,
                age: 0, life: flyDur
              });
              effects.push({
                type: 'reticle', x: tr.cx, y: tr.cy, r: Math.max(tr.width, tr.height) * 0.56,
                age: 0, life: impactDelay
              });
              schedule(Math.max(260, impactDelay - 320), function () {
                effects.push({
                  type: 'bomb', x0: tr.cx - 58, y0: tr.cy - 115, x1: tr.cx - 12, y1: tr.cy - 4,
                  age: 0, life: 320
                });
                effects.push({
                  type: 'bomb', x0: tr.cx - 32, y0: tr.cy - 130, x1: tr.cx + 16, y1: tr.cy + 8,
                  age: 0, life: 430
                });
              });
              schedule(impactDelay, function () {
                spawnImpact(cfg.target, tr, weapon, isLast ? outcome : 'hit', targetClass, isLast ? dmg : 0, ep.ux, ep.uy);
              });
            }
          });
        })(s, salvo[s]);
      }
    }

    function playDestroy(targetRef, unitClass) {
      if (!enabled) return;
      setAnchor(targetRef, null);
      var tr = rectOf(targetRef);
      if (!tr) return;
      var x = tr.cx, y = tr.cy;
      var cls = unitClass || 'infantry';
      if (['infantry','vehicle','tank','artillery','aircraft'].indexOf(cls) < 0) cls = 'infantry';

      triggerCardAnim(targetRef, 'destroy', { rot: rand(-9, 9), life: 1150 });

      if (cls === 'infantry') {
        spawnExplosion(x, y, 0.78, { sheet: 'exp00', ringColor: '#ff9658' });
        spawnSmokeCloud(x, y, 6, { sheet: 'wispy01', tint: 'dark', size: 42, sizeEnd: 110, alpha: 0.62, life: 1700, rise: -22 });
      } else if (cls === 'vehicle') {
        spawnExplosion(x, y, 1.25, { sheet: 'exp00' });
        // Fuel tank secondary fire burst + lingering oil smoke
        schedule(180, function () {
          effects.push({
            type: 'flipbook', sheet: 'fireball', x: x + rand(-12, 12), y: y - 10,
            size0: 68, size1: 140, rot: rand(0, TWO_PI), vrot: 0.5,
            alpha: 0.92, additive: true, emissive: true, age: 0, life: 580, uStart: 0, uEnd: 1
          });
          spawnSparks(x, y - 6, 22, { speedMin: 110, speedMax: 320, lifeMax: 750 });
        });
        schedule(360, function () {
          spawnSmokePuff(x, y + 8, { sheet: 'plume01', tint: 'dark', vy: -24, drag: 0.4, size0: 64, size1: 135, aspect: 2.0, alpha: 0.65, life: 2700, anchorBottom: true });
        });
      } else if (cls === 'tank') {
        // Massive primary blast + iconic vertical turret-hatch ammunition cook-off flame jet!
        spawnExplosion(x, y, 1.52, { sheet: 'exp02' });
        schedule(160, function () {
          addLight(x, y - 35, 210, '#ff8e2b', 0.36, 900);
          // Vertical cook-off flame jet (stacked Flame02 + FireBall01)
          effects.push({
            type: 'flipbook', sheet: 'flame02', x: x, y: y + 12,
            size0: 76, size1: 112, aspect: 2.15, anchorBottom: true,
            rot: rand(-0.08, 0.08), vrot: 0,
            alpha: 0.96, additive: true, emissive: true, age: 0, life: 920, uStart: 0, uEnd: 1
          });
          effects.push({
            type: 'flipbook', sheet: 'fireball', x: x, y: y - 22,
            size0: 54, size1: 122, rot: 0, vrot: -0.9,
            alpha: 0.9, additive: true, emissive: true, age: 0, life: 720, uStart: 0, uEnd: 1
          });
          // Fountain of white-hot cook-off sparks shooting straight up
          spawnSparks(x, y - 10, 38, { angle: -Math.PI * 0.5, spread: 0.85, speedMin: 170, speedMax: 460, color: '#fff4c8', lifeMax: 950 });
        });
        schedule(420, function () {
          spawnSmokePuff(x, y + 6, { sheet: 'plume01', tint: 'dark', vy: -26, drag: 0.35, size0: 78, size1: 158, aspect: 2.1, alpha: 0.72, life: 3000, anchorBottom: true });
        });
      } else if (cls === 'artillery') {
        // Primary blast + 3 staggered secondary ammunition-crate chain detonations!
        spawnExplosion(x, y, 1.38, { sheet: 'exp01' });
        var offsets = [[-36, -18, 150, 'exp00', 1.05], [34, 14, 310, 'exp02', 1.22], [-10, 26, 480, 'exp01', 0.98]];
        for (var j = 0; j < offsets.length; j++) {
          (function (ox, oy, dly, sh, pw) {
            schedule(dly, function () { spawnExplosion(x + ox, y + oy, pw, { sheet: sh }); });
          })(offsets[j][0], offsets[j][1], offsets[j][2], offsets[j][3], offsets[j][4]);
        }
      } else if (cls === 'aircraft') {
        // Flaming spiral crash + nose-in fireball impact + skidding fuel sparks
        effects.push({
          type: 'crash', x0: x - 48, y0: y - 72, x1: x + 28, y1: y + 18,
          age: 0, life: 520, nextSmoke: 0
        });
        schedule(480, function () {
          spawnExplosion(x + 24, y + 14, 1.48, { sheet: 'exp02' });
          spawnSparks(x + 24, y + 14, 32, { angle: 0.25, spread: 1.3, speedMin: 140, speedMax: 420, lifeMax: 850 });
        });
      }
    }

    function playDeploy(targetRef, unitClass) {
      if (!enabled) return;
      setAnchor(targetRef, null);
      var tr = rectOf(targetRef);
      if (!tr) return;
      var heavy = (unitClass === 'tank' || unitClass === 'artillery');
      triggerCardAnim(targetRef, 'deploy', { life: heavy ? 480 : 380 });
      schedule(170, function () {
        var r = rectOf(targetRef) || tr;
        if (heavy) addShake(3.8);
        // Ground settling dust ring using real Houdini Cloud01 / Wispy02 tinted warm earth
        var cnt = heavy ? 10 : 6;
        for (var i = 0; i < cnt; i++) {
          var a = (i / cnt) * TWO_PI + rand(-0.2, 0.2);
          var spd = rand(38, heavy ? 105 : 72);
          spawnSmokePuff(r.cx + Math.cos(a) * (r.width * 0.28), r.bottom - 10 + Math.sin(a) * 10, {
            bg: true, sheet: (i % 2 === 0 ? 'cloud01' : 'wispy02'), tint: 'dust',
            vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.45 - 8,
            drag: 2.8, size0: heavy ? 34 : 24, size1: heavy ? 84 : 60,
            alpha: heavy ? 0.50 : 0.38, life: rand(620, 980)
          });
        }
        effects.push({
          type: 'shockwave', x: r.cx, y: r.cy,
          r0: r.width * 0.22, r1: r.width * (heavy ? 1.15 : 0.88),
          color: '#e8cfa0', rgb: [0.92, 0.82, 0.62], width: heavy ? 3.2 : 2.0,
          age: 0, life: 360
        });
        addLight(r.cx, r.cy, heavy ? 120 : 88, '#f0d295', 0.35, 320);
      });
    }

    function playAbility(sourceRef, targetRef, optsA) {
      if (!enabled) return;
      setAnchor(sourceRef, targetRef);
      optsA = optsA || {};
      var sr = rectOf(sourceRef), tr = rectOf(targetRef);
      if (!sr || !tr) return;
      var col = optsA.color || '#66d9ff';
      var acc = optsA.accent || '#f5d27a';
      effects.push({
        type: 'abilityBeam', x0: sr.cx, y0: sr.cy, x1: tr.cx, y1: tr.cy,
        color: col, accent: acc, age: 0, life: 920
      });
      if (optsA.area === 'section' || optsA.area === 'stellung') {
        effects.push({ type: 'areaFrame', left: tr.left, top: tr.top, cw: tr.width, ch: tr.height, color: col, age: 0, life: 980 });
      }
      addLight(sr.cx, sr.cy, 120, col, 0.55, 650);
      schedule(320, function () {
        addLight(tr.cx, tr.cy, 165, col, 0.68, 720);
        effects.push({
          type: 'shockwave', x: tr.cx, y: tr.cy, r0: 12, r1: 112,
          color: col, rgb: [0.4, 0.86, 1.0], width: 3.8, age: 0, life: 480
        });
        for (var i = 0; i < 24; i++) {
          var a = rand(0, TWO_PI), spd = rand(45, 165);
          spawnParticle({
            x: tr.cx, y: tr.cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30,
            g: -25, drag: 1.8, size: rand(2.2, 4.4), sizeEnd: 0.4,
            color: i % 3 === 0 ? acc : col, alpha: 0.96, life: rand(480, 960),
            kind: 'mote', additive: true, emissive: true
          });
        }
      });
    }

    function playInstant(targetRef, optsI) {
      if (!enabled) return;
      setAnchor(targetRef, null);
      optsI = optsI || {};
      var tr = rectOf(targetRef);
      if (!tr) return;
      var col = optsI.color || '#ff9c38';
      var acc = optsI.accent || '#ffe28a';
      effects.push({
        type: 'instantStrike', x: tr.cx, y: tr.cy, color: col, accent: acc, age: 0, life: 920,
        subtle: !!optsI.subtle
      });
      if (optsI.area === 'section' || optsI.area === 'stellung') {
        effects.push({ type: 'areaFrame', left: tr.left, top: tr.top, cw: tr.width, ch: tr.height, color: col, age: 0, life: 980 });
      }
      addLight(tr.cx, tr.cy, optsI.subtle ? 120 : 210, col, optsI.subtle ? 0.28 : 0.72, 680);
      schedule(250, function () {
        spawnExplosion(tr.cx, tr.cy, 1.28, { sheet: 'exp00', ringColor: acc });
        triggerCardAnim(targetRef, 'hit', { dx: 0, dy: 12, rot: rand(-4, 4), life: 400, power: 1.25 });
      });
    }

    function playDoctrine(docRef, frontRef, optsD) {
      if (!enabled) return;
      setAnchor(docRef, frontRef);
      optsD = optsD || {};
      var dr = rectOf(docRef);
      var fr = rectOf(frontRef);
      var col = optsD.color || '#f4cc6c';
      var sx = dr ? dr.cx : 160, sy = dr ? dr.cy : height - 90;
      var fy = fr ? fr.cy : height * 0.56;
      var fx0 = fr ? fr.left : width * 0.12;
      var fx1 = fr ? fr.right : width * 0.82;

      effects.push({
        type: 'doctrineWave', sx: sx, sy: sy, fx0: fx0, fx1: fx1, fy: fy,
        color: col, age: 0, life: 1650
      });
      addLight(sx, sy, 180, col, 0.75, 950);

      // Rising golden command pillars & motes on friendly front units
      var frontSel = (typeof frontRef === 'string' && frontRef[0] === '#') ? frontRef : '#my-front';
      var slots = document.querySelectorAll(frontSel + ' .slot.filled');
      for (var i = 0; i < slots.length; i++) {
        (function (el, idx) {
          schedule(240 + idx * 95, function () {
            if (!el.isConnected && typeof el.isConnected !== 'undefined') return;
            if (el.classList && el.classList.contains('enemy') && el.classList.contains('facedown')) return;
            var r = rectOf(el);
            if (!r) return;
            var prevAn = anchorCtx;
            anchorCtx = { a: el, b: null, sa: null, sb: null };
            addLight(r.cx, r.cy, 130, col, 0.16, 850);
            effects.push({
              type: 'pillar', x: r.cx, y: r.bottom, w: r.width * 0.92, h: r.height * 1.45,
              left: r.left, top: r.top, cw: r.width, ch: r.height,
              color: col, age: 0, life: 920
            });
            for (var m = 0; m < 10; m++) {
              spawnParticle({
                x: r.left + rand(6, r.width - 6), y: r.bottom - rand(4, r.height * 0.6),
                vx: rand(-14, 14), vy: rand(-85, -35), g: -12, drag: 0.6,
                size: rand(2.2, 4.2), sizeEnd: 0.5, color: m % 2 === 0 ? '#fff2be' : col,
                alpha: 0.95, life: rand(700, 1250), kind: 'mote', additive: true, emissive: false
              });
            }
            anchorCtx = prevAn;
          });
        })(slots[i], i);
      }
    }

    /* ---------------- Status Management ---------------- */
    function setStatus(uid, ref, kinds) {
      if (!kinds || (!kinds.burn && !kinds.fog && !kinds.shield && !kinds.buff && !kinds.debuff)) {
        delete statuses[uid];
        return;
      }
      statuses[uid] = {
        uid: uid, ref: ref || uid,
        burn: !!kinds.burn, fog: !!kinds.fog, shield: !!kinds.shield,
        buff: !!kinds.buff, debuff: !!kinds.debuff,
        t: 0, nextEmber: 0, nextSmoke: 0, nextTracer: 250, nextMote: 0
      };
    }

    function clearStatuses() { statuses = {}; }

    /* ---------------- Simulation Step ---------------- */
    function updateSmokeList(arr, dt, dtSec) {
      for (var i = arr.length - 1; i >= 0; i--) {
        var s = arr[i];
        s.age += dt;
        if (s.age >= s.life) { arr.splice(i, 1); continue; }
        var damp = Math.exp(-s.drag * dtSec);
        s.vx *= damp; s.vy *= damp;
        s.x += s.vx * dtSec; s.y += s.vy * dtSec;
        s.rot += s.vrot * dtSec;
      }
    }

    function step(dtMs) {
      var dt = clamp(dtMs || 16.67, 0, 100);
      var dtSec = dt / 1000;
      elapsed += dt;

      // Run scheduled callbacks
      for (var i = scheduled.length - 1; i >= 0; i--) {
        if (scheduled[i].t <= elapsed) {
          var fn = scheduled[i].fn;
          scheduled.splice(i, 1);
          fn();
        }
      }

      // Screen shake decay (dynamically targets #cam-viewport in 2.5D mode, never #cam-world)
      if (shake.mag > 0.15) {
        var targetShake = pickShakeEl();
        if (shakeEl && shakeEl !== targetShake) resetShakeEl();
        shakeEl = targetShake;
        shake.ox = (rng() * 2 - 1) * shake.mag;
        shake.oy = (rng() * 2 - 1) * shake.mag;
        shake.mag *= Math.exp(-11 * dtSec);
        if (shakeEl && shakeEl.style) shakeEl.style.transform = 'translate(' + shake.ox.toFixed(1) + 'px,' + shake.oy.toFixed(1) + 'px)';
      } else if (shake.mag > 0) {
        shake.mag = 0; shake.ox = 0; shake.oy = 0;
        resetShakeEl();
      }

      updateCardAnims(dt);

      for (var d = decals.length - 1; d >= 0; d--) {
        decals[d].age += dt;
        if (decals[d].age >= decals[d].life) decals.splice(d, 1);
      }
      for (var l = lights.length - 1; l >= 0; l--) {
        lights[l].age += dt;
        if (lights[l].age >= lights[l].life) lights.splice(l, 1);
      }
      updateSmokeList(bgSmoke, dt, dtSec);
      updateSmokeList(fgSmoke, dt, dtSec);

      // Update active effects
      for (var e = effects.length - 1; e >= 0; e--) {
        var ef = effects[e];
        ef.age += dt;
        if (ef.age >= ef.life) { effects.splice(e, 1); continue; }
        var u = ef.age / ef.life;

        if (ef.type === 'shell') {
          ef.nextSmoke -= dt;
          if (ef.nextSmoke <= 0) {
            ef.nextSmoke = ef.arc > 0 ? 28 : 42;
            var sx = lerp(ef.x0, ef.x1, u);
            var sy = lerp(ef.y0, ef.y1, u) - Math.sin(u * Math.PI) * ef.arc;
            spawnSmokePuff(sx, sy, {
              sheet: 'wispy01', tint: ef.arc > 0 ? 'fog' : 'dust',
              vx: rand(-10, 10), vy: rand(-18, -4), drag: 2.2,
              size0: ef.arc > 0 ? 24 : 16, size1: ef.arc > 0 ? 64 : 44,
              alpha: ef.arc > 0 ? 0.44 : 0.30, life: ef.arc > 0 ? 820 : 480
            });
          }
        } else if (ef.type === 'crash') {
          ef.nextSmoke -= dt;
          if (ef.nextSmoke <= 0) {
            ef.nextSmoke = 32;
            var cx = lerp(ef.x0, ef.x1, u), cy = lerp(ef.y0, ef.y1, u);
            spawnSmokePuff(cx, cy, {
              sheet: 'wispy01', tint: 'dark', vx: rand(-15, 15), vy: rand(-30, -10),
              drag: 1.5, size0: 28, size1: 78, alpha: 0.64, life: 920
            });
            spawnParticle({
              x: cx, y: cy, vx: rand(-45, 45), vy: rand(-45, 25), g: 160,
              size: rand(2.5, 4.5), sizeEnd: 0.5, color: '#ff9030', alpha: 0.95,
              life: 320, kind: 'ember', additive: true, emissive: true
            });
          }
        } else if (ef.type === 'flipbook') {
          ef.rot = (ef.rot || 0) + (ef.vrot || 0) * dtSec;
        }
      }

      // Update particles
      for (var p = particles.length - 1; p >= 0; p--) {
        var pt = particles[p];
        pt.age += dt;
        if (pt.age >= pt.life) { particles.splice(p, 1); continue; }
        if (pt.drag) {
          var dm = Math.exp(-pt.drag * dtSec);
          pt.vx *= dm; pt.vy *= dm;
        }
        pt.vy += pt.g * dtSec;
        pt.x += pt.vx * dtSec; pt.y += pt.vy * dtSec;
        pt.rot += pt.vrot * dtSec;
      }

      // Update continuous status emitters
      var sKeys = Object.keys(statuses);
      for (var si = 0; si < sKeys.length; si++) {
        var st = statuses[sKeys[si]];
        st.t += dt;
        var r = rectOf(st.ref);
        if (!r) continue;

        if (st.burn) {
          st.nextEmber -= dt;
          if (st.nextEmber <= 0) {
            st.nextEmber = rand(45, 95);
            spawnParticle({
              x: r.left + rand(6, r.width - 6),
              y: r.bottom - rand(6, r.height * 0.55),
              vx: rand(-22, 22), vy: rand(-105, -45),
              g: -18, drag: 0.5,
              size: rand(1.8, 3.6), sizeEnd: 0.3,
              color: rng() < 0.45 ? '#fff0a8' : '#ff6c1a',
              alpha: 0.96, life: rand(650, 1350),
              kind: 'ember', additive: true, emissive: true
            });
          }
          st.nextSmoke -= dt;
          if (st.nextSmoke <= 0) {
            st.nextSmoke = rand(210, 340);
            spawnSmokePuff(r.left + rand(14, r.width - 14), r.top + rand(6, 26), {
              sheet: 'wispy01', tint: 'dark',
              vx: rand(-14, 14), vy: rand(-48, -26), drag: 0.9,
              size0: 34, size1: 86, alpha: 0.42, life: rand(950, 1500)
            });
          }
        }

        if (st.buff) {
          st.nextMote -= dt;
          if (st.nextMote <= 0) {
            st.nextMote = rand(95, 175);
            spawnParticle({
              x: r.left + rand(6, r.width - 6), y: r.bottom - rand(4, 24),
              vx: rand(-10, 10), vy: rand(-68, -32), g: -8, drag: 0.4,
              size: rand(2.0, 3.6), sizeEnd: 0.4,
              color: rng() < 0.45 ? '#fff3a8' : '#68f09c',
              alpha: 0.92, life: rand(700, 1250),
              kind: 'mote', additive: true, emissive: true
            });
          }
        }

        if (st.debuff) {
          // Periodic incoming stray suppression tracers skimming the card + dust/spark kicks!
          st.nextTracer -= dt;
          if (st.nextTracer <= 0) {
            st.nextTracer = rand(420, 780);
            var hitX = r.left + rand(10, r.width - 10);
            var hitY = r.top + rand(4, 24);
            var fromX = hitX + rand(-75, 75);
            var fromY = r.top - rand(75, 130);
            effects.push({
              type: 'tracer', x0: fromX, y0: fromY, x1: hitX, y1: hitY,
              tailLen: 46, width: 2.0, color: '#ffe5c4', glowColor: '#ff5c42',
              age: 0, life: 130
            });
            schedule(120, function () {
              spawnSparks(hitX, hitY, 5, { speedMin: 50, speedMax: 150, color: '#ffad66', lifeMax: 240 });
              spawnSmokePuff(hitX, hitY, {
                sheet: 'wispy02', tint: 'dust', vx: rand(-15, 15), vy: -18, drag: 2.2,
                size0: 16, size1: 42, alpha: 0.36, life: 420
              });
              triggerCardAnim(st.ref, 'flinch', { dx: rand(-2, 2), life: 220 });
            });
          }
        }
      }
    }

    /* ---------------- Render Passes ---------------- */
    function clearDecals() { decals = []; }

    function drawDecals() {
      var img = sprites.imgs.crater;
      if (!img || !decals.length) return;
      var cw = img.naturalWidth / 4, ch = img.naturalHeight;
      // Punch out live cards so leftover craters never sit on top of units
      var liveRects = [];
      var liveEls = document.querySelectorAll('.slot.filled');
      for (var li = 0; li < liveEls.length; li++) {
        var lr = rectOf(liveEls[li]);
        if (!lr) continue;
        if (lr.width > 0 && lr.height > 0) liveRects.push(lr);
      }
      ctx.save();
      if (liveRects.length) {
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        for (var lj = 0; lj < liveRects.length; lj++) {
          var q = liveRects[lj];
          ctx.rect(q.left - 2, q.top - 2, q.width + 4, q.height + 4);
        }
        ctx.clip('evenodd');
      }
      for (var i = 0; i < decals.length; i++) {
        var d = decals[i];
        var u = d.age / d.life;
        var al = u > 0.72 ? (1 - (u - 0.72) / 0.28) * 0.88 : 0.88;
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.globalAlpha = al;
        ctx.drawImage(img, d.variant * cw, 0, cw, ch, -d.size * 0.5, -d.size * 0.5, d.size, d.size);
        // Subtle cooling ember glow inside fresh crater
        if (d.glowing && d.age < 2800) {
          var gu = 1 - d.age / 2800;
          var g = ctx.createRadialGradient(0, 0, 1, 0, 0, d.size * 0.28);
          g.addColorStop(0, 'rgba(255, 130, 35, ' + (0.55 * gu).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(255, 60, 10, 0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, d.size * 0.28, 0, TWO_PI); ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    function drawLights() {
      for (var i = 0; i < lights.length; i++) {
        var l = lights[i];
        var u = l.age / l.life;
        var al = l.alpha * (u < 0.14 ? u / 0.14 : Math.pow(1 - (u - 0.14) / 0.86, 1.5));
        if (al <= 0.005) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = al;
        var g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.radius);
        g.addColorStop(0, l.color);
        g.addColorStop(0.28, l.color);
        g.addColorStop(0.62, 'rgba(255,140,40,0.18)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(l.x, l.y, l.radius, 0, TWO_PI); ctx.fill();
        ctx.restore();
      }
    }

    function drawSmokeList(arr) {
      for (var i = 0; i < arr.length; i++) {
        var s = arr[i];
        var u = clamp(s.age / s.life, 0, 1);
        var fadeIn = u < 0.16 ? u / 0.16 : 1;
        var fadeOut = u > 0.48 ? Math.pow(1 - (u - 0.48) / 0.52, 1.35) : 1;
        var al = s.alpha * fadeIn * fadeOut;
        var sz = lerp(s.size0, s.size1, easeOutQuad(u));
        var fu = (s.frameStart + u * s.frameSpan) % 1.0;
        drawFlipbookSmooth(ctx, s.sheet, fu, s.x, s.y, sz, sz * s.aspect, s.rot, al, false, s.tint, s.anchorBottom);
      }
    }

    function drawRoundedRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
      c.closePath();
    }

    function drawStatuses() {
      var in3d = !!(typeof document !== 'undefined' && document.body && document.body.classList && document.body.classList.contains('dc-3d'));
      if (in3d) return;
      var sKeys = Object.keys(statuses);
      var tSec = elapsed * 0.001;
      for (var i = 0; i < sKeys.length; i++) {
        var st = statuses[sKeys[i]];
        var statusEl = resolveEl(st.ref);
        if (statusEl && statusEl.classList && statusEl.classList.contains('enemy') && statusEl.classList.contains('facedown')) continue;
        var r = rectOf(st.ref);
        if (!r) continue;

        /* ---- 1. BRAND / NAPALM: Real Volumetric Rising Houdini Flames (NO flat edge bar!) ---- */
        if (st.burn) {
          var flick = 0.88 + 0.12 * Math.sin(tSec * 14.0 + i * 2.1);
          // Warm flickering firelight + dark charred lower vignette inside card
          ctx.save();
          drawRoundedRect(ctx, r.left, r.top, r.width, r.height, 6);
          ctx.clip();
          var charGrad = ctx.createLinearGradient(0, r.bottom, 0, r.top + r.height * 0.25);
          charGrad.addColorStop(0, 'rgba(38, 12, 4, 0.34)');
          charGrad.addColorStop(0.45, 'rgba(180, 52, 8, ' + (0.26 * flick).toFixed(3) + ')');
          charGrad.addColorStop(1, 'rgba(255, 120, 20, 0)');
          ctx.fillStyle = charGrad;
          ctx.fillRect(r.left, r.top, r.width, r.height);
          ctx.restore();

          // Cluster of 11 real Houdini Flame02 & Flame03 animated volumetric flames rising from bottom & sides!
          var flames = [
            // [xFrac, yOffsetFromBottom, widthScale, heightScale, speed, phase, sheet, sway]
            // Lower corners
            [0.07,  6, 0.30, 0.62, 0.90, 0.05, 'flame02', -0.12],
            [0.17,  4, 0.22, 0.40, 0.82, 0.31, 'flame03', -0.06],
            [0.93,  6, 0.30, 0.62, 0.94, 0.44, 'flame02',  0.12],
            [0.83,  4, 0.22, 0.40, 0.86, 0.72, 'flame03',  0.06],
            // Side-licking flames rising along left & right edges
            [0.02, -r.height * 0.34, 0.28, 0.84, 0.96, 0.22, 'flame03', -0.14],
            [0.98, -r.height * 0.32, 0.28, 0.84, 0.92, 0.81, 'flame03',  0.14],
            [0.03, -r.height * 0.08, 0.24, 0.66, 0.86, 0.58, 'flame02', -0.10],
            [0.97, -r.height * 0.06, 0.24, 0.66, 0.80, 0.14, 'flame02',  0.10]
          ];
          for (var f = 0; f < flames.length; f++) {
            var fl = flames[f];
            var fx = r.left + r.width * fl[0];
            var fy = r.bottom + fl[1];
            var fw = r.width * fl[2];
            var fh = r.height * fl[3];
            var fu = (tSec * fl[4] + fl[5]) % 1.0;
            var rot = fl[7] + Math.sin(tSec * 5.2 + f * 1.7) * 0.06;
            // Base volumetric Houdini flame (rich orange-gold internal tongues)
            drawFlipbookSmooth(ctx, fl[6], fu, fx, fy, fw, fh, rot, 0.84 * flick, false, null, true);
            // Subtle additive core + controlled WebGL2 bloom
            drawFlipbookSmooth(ctx, fl[6], fu, fx, fy, fw * 0.80, fh * 0.80, rot, 0.20 * flick, true, null, true);
            drawFlipbookSmooth(emCtx, fl[6], fu, fx, fy, fw * 0.84, fh * 0.84, rot, 0.30 * flick, true, null, true);
          }
        }

        /* ---- 2. NEBEL (FOG): Multi-layered swirling Houdini WispySmoke banks ---- */
        if (st.fog) {
          // Soft atmospheric mist veil inside card
          ctx.save();
          drawRoundedRect(ctx, r.left, r.top, r.width, r.height, 6);
          ctx.clip();
          var mist = ctx.createLinearGradient(r.left, r.bottom, r.right, r.top);
          mist.addColorStop(0, 'rgba(185, 204, 214, 0.34)');
          mist.addColorStop(0.5, 'rgba(195, 212, 222, 0.18)');
          mist.addColorStop(1, 'rgba(180, 198, 210, 0.28)');
          ctx.fillStyle = mist;
          ctx.fillRect(r.left, r.top, r.width, r.height);
          ctx.restore();

          // 5 counter-drifting volumetric wispy smoke layers (zero rectangular edges!)
          var layers = [
            { sh: 'wispy01', ox: -0.18, oy: 0.14, sx: 1.45, spd: 0.22, ph: 0.0, al: 0.56, drift: 16 },
            { sh: 'wispy02', ox:  0.18, oy: -0.10, sx: 1.40, spd: 0.18, ph: 0.35, al: 0.52, drift: -15 },
            { sh: 'wispy01', ox:  0.00, oy: 0.24, sx: 1.35, spd: 0.26, ph: 0.62, al: 0.48, drift: 12 },
            { sh: 'wispy02', ox: -0.10, oy: -0.22, sx: 1.25, spd: 0.20, ph: 0.80, al: 0.40, drift: -12 },
            { sh: 'cloud01', ox:  0.06, oy: 0.18, sx: 1.15, spd: 0.14, ph: 0.18, al: 0.34, drift: 10 }
          ];
          for (var li = 0; li < layers.length; li++) {
            var L = layers[li];
            var lx = r.cx + r.width * L.ox + Math.sin(tSec * 1.1 + li * 1.9) * L.drift;
            var ly = r.cy + r.height * L.oy + Math.cos(tSec * 0.8 + li * 1.3) * 6;
            var lsz = Math.max(r.width, r.height) * L.sx;
            var lu = (tSec * L.spd + L.ph) % 1.0;
            drawFlipbookSmooth(ctx, L.sh, lu, lx, ly, lsz, lsz, Math.sin(tSec * 0.4 + li) * 0.3, L.al, false, 'fog', false);
          }
        }

        /* ---- 3. SCHUTZSCHILD (SHIELD): Crisp Hex Grid + Energy Scan-Wave + Fresnel Rim ---- */
        if (st.shield) {
          var hex = sprites.imgs.shieldHex;
          ctx.save();
          drawRoundedRect(ctx, r.left - 3, r.top - 3, r.width + 6, r.height + 6, 8);
          ctx.clip();
          if (hex && !in3d) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.50 + 0.14 * Math.sin(tSec * 3.2);
            var driftY = (tSec * 16) % 90;
            ctx.drawImage(hex, r.left - 8, r.top - 90 + driftY, r.width + 16, r.height + 100);
          }
          // Diagonal glowing energy scan-wave sweeping across shield
          var scanPos = ((tSec * 0.65) % 1.6) - 0.3;
          if (!in3d) {
          var sx0 = r.left + (r.width + r.height) * scanPos;
          var sg = ctx.createLinearGradient(sx0 - 28, r.top, sx0 + 28, r.top + 60);
          sg.addColorStop(0, 'rgba(120, 225, 255, 0)');
          sg.addColorStop(0.5, 'rgba(195, 245, 255, 0.52)');
          sg.addColorStop(1, 'rgba(120, 225, 255, 0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 1;
          ctx.fillStyle = sg;
          ctx.fillRect(r.left - 3, r.top - 3, r.width + 6, r.height + 6);
          }
          ctx.restore();

          // Glowing cyan Fresnel border + emissive bloom
          var pulse = 0.72 + 0.25 * Math.sin(tSec * 4.2);
          for (var pass = 0; pass < 2; pass++) {
            var tc = pass === 0 ? ctx : emCtx;
            tc.save();
            drawRoundedRect(tc, r.left - 2.5, r.top - 2.5, r.width + 5, r.height + 5, 8);
            tc.strokeStyle = 'rgba(140, 230, 255, ' + (pulse * (pass === 0 ? 0.92 : 0.75)).toFixed(3) + ')';
            tc.lineWidth = pass === 0 ? 2.4 : 3.4;
            tc.stroke();
            tc.restore();
          }
        }

        /* ---- 4. STÄRKUNG (BUFF): Radiant Golden-Emerald Tactical Aura + Rising Chevrons ---- */
        if (st.buff) {
          var bp = 0.75 + 0.25 * Math.sin(tSec * 3.8);
          ctx.save();
          drawRoundedRect(ctx, r.left - 2, r.top - 2, r.width + 4, r.height + 4, 7);
          ctx.clip();
          if (!in3d) {
            var bg = ctx.createLinearGradient(0, r.bottom, 0, r.top);
            bg.addColorStop(0, 'rgba(72, 235, 130, ' + (0.34 * bp).toFixed(3) + ')');
            bg.addColorStop(0.55, 'rgba(110, 245, 165, 0.10)');
            bg.addColorStop(1, 'rgba(245, 224, 120, ' + (0.24 * bp).toFixed(3) + ')');
            ctx.fillStyle = bg;
            ctx.fillRect(r.left, r.top, r.width, r.height);
          }
          ctx.restore();

          // Glowing golden-emerald border
          for (var bpIdx = 0; bpIdx < 2; bpIdx++) {
            var bc = bpIdx === 0 ? ctx : emCtx;
            bc.save();
            drawRoundedRect(bc, r.left - 2, r.top - 2, r.width + 4, r.height + 4, 7);
            bc.strokeStyle = 'rgba(110, 245, 155, ' + (0.85 * bp).toFixed(3) + ')';
            bc.lineWidth = bpIdx === 0 ? 2.2 : 3.0;
            bc.stroke();

            // Rising glowing double chevrons on left & right flanks
            // Im 3D-Tisch nur der duenne Rahmen, damit die Kartenvorderseite frei bleibt.
            if (in3d) { bc.restore(); continue; }
            bc.strokeStyle = '#d8ff96';
            bc.lineWidth = 2.4;
            bc.lineCap = 'round';
            for (var cIdx = 0; cIdx < 3; cIdx++) {
              var cu = (tSec * 0.85 + cIdx / 3) % 1.0;
              var cy = r.bottom - 14 - cu * (r.height - 26);
              var cal = Math.sin(cu * Math.PI) * 0.92;
              bc.globalAlpha = cal;
              // Left chevron
              bc.beginPath();
              bc.moveTo(r.left + 8, cy + 5); bc.lineTo(r.left + 14, cy); bc.lineTo(r.left + 20, cy + 5);
              // Right chevron
              bc.moveTo(r.right - 20, cy + 5); bc.lineTo(r.right - 14, cy); bc.lineTo(r.right - 8, cy + 5);
              bc.stroke();
            }
            bc.restore();
          }
        }

        /* ---- 5. NIEDERGEHALTEN (PINNED / SUPPRESSED): Unmistakable Tactical Suppression ---- */
        if (st.debuff) {
          var sp = 0.72 + 0.28 * Math.sin(tSec * 6.5);
          ctx.save();
          drawRoundedRect(ctx, r.left, r.top, r.width, r.height, 6);
          ctx.clip();

          // Dark desaturated crimson-slate suppression veil
          if (!in3d) {
          var dg = ctx.createRadialGradient(r.cx, r.cy, r.width * 0.12, r.cx, r.cy, r.height * 0.72);
          dg.addColorStop(0, 'rgba(30, 10, 16, 0.26)');
          dg.addColorStop(1, 'rgba(135, 18, 38, ' + (0.64 * sp).toFixed(3) + ')');
          ctx.fillStyle = dg;
          ctx.fillRect(r.left, r.top, r.width, r.height);

          // Top & bottom diagonal military hazard/suppression stripes
          var stripeH = 8;
          ctx.fillStyle = 'rgba(255, 72, 92, ' + (0.78 * sp).toFixed(3) + ')';
          for (var sx = -r.height; sx < r.width + r.height; sx += 14) {
            ctx.beginPath();
            ctx.moveTo(r.left + sx, r.top);
            ctx.lineTo(r.left + sx + 7, r.top);
            ctx.lineTo(r.left + sx + 1, r.top + stripeH);
            ctx.lineTo(r.left + sx - 6, r.top + stripeH);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(r.left + sx, r.bottom - stripeH);
            ctx.lineTo(r.left + sx + 7, r.bottom - stripeH);
            ctx.lineTo(r.left + sx + 1, r.bottom);
            ctx.lineTo(r.left + sx - 6, r.bottom);
            ctx.closePath();
            ctx.fill();
          }
          }
          ctx.restore();

          // Bold pulsing tactical corner lock brackets + downward suppression chevrons
          for (var dp = 0; dp < 2; dp++) {
            var dc = dp === 0 ? ctx : emCtx;
            dc.save();
            dc.strokeStyle = 'rgba(255, 78, 102, ' + (0.95 * sp).toFixed(3) + ')';
            dc.lineWidth = dp === 0 ? 2.8 : 3.6;
            var brk = 16;
            // 4 corner brackets
            dc.beginPath();
            dc.moveTo(r.left - 2, r.top + brk); dc.lineTo(r.left - 2, r.top - 2); dc.lineTo(r.left + brk, r.top - 2);
            dc.moveTo(r.right - brk, r.top - 2); dc.lineTo(r.right + 2, r.top - 2); dc.lineTo(r.right + 2, r.top + brk);
            dc.moveTo(r.left - 2, r.bottom - brk); dc.lineTo(r.left - 2, r.bottom + 2); dc.lineTo(r.left + brk, r.bottom + 2);
            dc.moveTo(r.right - brk, r.bottom + 2); dc.lineTo(r.right + 2, r.bottom + 2); dc.lineTo(r.right + 2, r.bottom - brk);
            dc.stroke();

            // 3 bold animated downward-pressing suppression chevrons across center-top
            dc.lineCap = 'round';
            for (var ch = 0; ch < 3; ch++) {
              var chu = (tSec * 1.35 + ch / 3) % 1.0;
              var chy = r.top + 16 + chu * (r.height * 0.42);
              var cha = Math.sin(chu * Math.PI);
              if (dp === 0) {
                // Dark backing stroke for crisp legibility
                dc.globalAlpha = cha * 0.85;
                dc.strokeStyle = '#14060a';
                dc.lineWidth = 5.4;
                dc.beginPath();
                dc.moveTo(r.cx - 18, chy - 7); dc.lineTo(r.cx, chy + 5); dc.lineTo(r.cx + 18, chy - 7);
                dc.stroke();
              }
              dc.globalAlpha = cha * 0.98;
              dc.strokeStyle = '#ff6b81';
              dc.lineWidth = dp === 0 ? 2.8 : 3.6;
              dc.beginPath();
              dc.moveTo(r.cx - 18, chy - 7); dc.lineTo(r.cx, chy + 5); dc.lineTo(r.cx + 18, chy - 7);
              dc.stroke();
            }
            dc.restore();
          }
        }
      }
    }

    function drawJetSilhouette(c, sc, detailed) {
      c.beginPath();
      c.moveTo(38 * sc, 0);
      c.lineTo(14 * sc, -5 * sc);
      c.lineTo(-4 * sc, -36 * sc);
      c.lineTo(-14 * sc, -34 * sc);
      c.lineTo(-8 * sc, -7 * sc);
      c.lineTo(-24 * sc, -16 * sc);
      c.lineTo(-31 * sc, -14 * sc);
      c.lineTo(-24 * sc, 0);
      c.lineTo(-31 * sc, 14 * sc);
      c.lineTo(-24 * sc, 16 * sc);
      c.lineTo(-8 * sc, 7 * sc);
      c.lineTo(-14 * sc, 34 * sc);
      c.lineTo(-4 * sc, 36 * sc);
      c.lineTo(14 * sc, 5 * sc);
      c.closePath();
      if (detailed) {
        var g = c.createLinearGradient(0, -34 * sc, 0, 34 * sc);
        g.addColorStop(0, '#465058');
        g.addColorStop(0.48, '#232a30');
        g.addColorStop(1, '#12161a');
        c.fillStyle = g;
        c.fill();
        c.strokeStyle = 'rgba(245, 208, 138, 0.65)';
        c.lineWidth = 1.3;
        c.stroke();
        // Cockpit canopy glint
        c.fillStyle = 'rgba(188, 232, 255, 0.78)';
        c.beginPath(); c.ellipse(15 * sc, 0, 6.5 * sc, 2.3 * sc, 0, 0, TWO_PI); c.fill();
      } else {
        c.fill();
      }
    }

    function drawEffects(activeShocks) {
      for (var i = 0; i < effects.length; i++) {
        var ef = effects[i];
        var u = clamp(ef.age / ef.life, 0, 1);

        if (ef.type === 'muzzle') {
          var mImg = sprites.imgs.muzzle;
          if (!mImg) continue;
          var mcw = mImg.naturalWidth / 4, mch = mImg.naturalHeight;
          var mal = (1 - u) * (1 - u * 0.4);
          var msz = ef.size * lerp(0.85, 1.18, easeOutQuad(u));
          for (var mp = 0; mp < 2; mp++) {
            var mc = mp === 0 ? ctx : emCtx;
            mc.save();
            mc.translate(ef.x, ef.y);
            mc.rotate(ef.angle);
            mc.globalCompositeOperation = 'lighter';
            mc.globalAlpha = mal * (mp === 0 ? 1.0 : 0.9);
            mc.drawImage(mImg, ef.variant * mcw, 0, mcw, mch, -msz * 0.22, -msz * 0.5, msz, msz);
            mc.restore();
          }
        } else if (ef.type === 'flash') {
          var fal = Math.pow(1 - u, 1.8);
          var fr = ef.radius * lerp(0.6, 1.35, easeOutQuad(u));
          for (var fp = 0; fp < 2; fp++) {
            var fc = fp === 0 ? ctx : emCtx;
            fc.save();
            fc.globalCompositeOperation = 'lighter';
            fc.globalAlpha = fal;
            var fg = fc.createRadialGradient(ef.x, ef.y, 0, ef.x, ef.y, fr);
            fg.addColorStop(0, '#ffffff');
            fg.addColorStop(0.32, ef.color);
            fg.addColorStop(1, 'rgba(255,140,20,0)');
            fc.fillStyle = fg;
            fc.beginPath(); fc.arc(ef.x, ef.y, fr, 0, TWO_PI); fc.fill();
            fc.restore();
          }
        } else if (ef.type === 'shockwave') {
          var sr = lerp(ef.r0, ef.r1, easeOutCubic(u));
          var sal = Math.pow(1 - u, 1.5);
          // Push to WebGL2 GPU chromatic shockwave pass
          activeShocks.push({ x: ef.x, y: ef.y, radius: sr, intensity: sal, col: ef.rgb || [1, 0.85, 0.55] });
          // Crisp Canvas2D inner highlight ring
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = sal * 0.72;
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = Math.max(0.8, ef.width * (1 - u * 0.7));
          ctx.beginPath(); ctx.arc(ef.x, ef.y, sr, 0, TWO_PI); ctx.stroke();
          ctx.restore();
        } else if (ef.type === 'flipbook') {
          var fu = lerp(ef.uStart || 0, ef.uEnd || 1, u);
          var sz = lerp(ef.size0, ef.size1, easeOutQuad(u));
          var asp = ef.aspect || 1.0;
          var al = ef.alpha * (u > 0.82 ? (1 - (u - 0.82) / 0.18) : 1);
          drawFlipbookSmooth(ctx, ef.sheet, fu, ef.x, ef.y, sz, sz * asp, ef.rot || 0, al, !!ef.additive, ef.tint || null, !!ef.anchorBottom);
          if (ef.emissive) {
            var emMul = 1.0;
            if (ef.emissiveFadeEnd) emMul = clamp(1 - u / ef.emissiveFadeEnd, 0, 1);
            if (emMul > 0.02) {
              drawFlipbookSmooth(emCtx, ef.sheet, fu, ef.x, ef.y, sz, sz * asp, ef.rot || 0, al * emMul * 0.34, true, null, !!ef.anchorBottom);
            }
          }
        } else if (ef.type === 'tracer') {
          var hx = lerp(ef.x0, ef.x1, u), hy = lerp(ef.y0, ef.y1, u);
          var dist = Math.hypot(ef.x1 - ef.x0, ef.y1 - ef.y0) || 1;
          var tFrac = clamp(ef.tailLen / dist, 0.05, 0.85);
          var u0 = Math.max(0, u - tFrac);
          var tx = lerp(ef.x0, ef.x1, u0), ty = lerp(ef.y0, ef.y1, u0);
          for (var tp = 0; tp < 2; tp++) {
            var tc = tp === 0 ? ctx : emCtx;
            tc.save();
            tc.globalCompositeOperation = 'lighter';
            var tg = tc.createLinearGradient(tx, ty, hx, hy);
            tg.addColorStop(0, 'rgba(255, 140, 30, 0)');
            tg.addColorStop(0.55, ef.glowColor || '#ff9c38');
            tg.addColorStop(1, ef.color || '#ffffff');
            tc.strokeStyle = tg;
            tc.lineWidth = ef.width * (tp === 0 ? 1.0 : 2.1);
            tc.lineCap = 'round';
            tc.beginPath(); tc.moveTo(tx, ty); tc.lineTo(hx, hy); tc.stroke();
            tc.restore();
          }
        } else if (ef.type === 'shell') {
          var shx = lerp(ef.x0, ef.x1, u);
          var shy = lerp(ef.y0, ef.y1, u) - Math.sin(u * Math.PI) * ef.arc;
          var uPrev = Math.max(0, u - 0.09);
          var px = lerp(ef.x0, ef.x1, uPrev);
          var py = lerp(ef.y0, ef.y1, uPrev) - Math.sin(uPrev * Math.PI) * ef.arc;
          for (var sp2 = 0; sp2 < 2; sp2++) {
            var sc2 = sp2 === 0 ? ctx : emCtx;
            sc2.save();
            sc2.globalCompositeOperation = 'lighter';
            var shg = sc2.createLinearGradient(px, py, shx, shy);
            shg.addColorStop(0, 'rgba(255, 120, 20, 0)');
            shg.addColorStop(0.65, '#ff982e');
            shg.addColorStop(1, '#fffbe6');
            sc2.strokeStyle = shg;
            sc2.lineWidth = ef.width * (sp2 === 0 ? 1.0 : 2.0);
            sc2.lineCap = 'round';
            sc2.beginPath(); sc2.moveTo(px, py); sc2.lineTo(shx, shy); sc2.stroke();
            sc2.fillStyle = '#ffffff';
            sc2.beginPath(); sc2.arc(shx, shy, ef.width * 0.72, 0, TWO_PI); sc2.fill();
            sc2.restore();
          }
        } else if (ef.type === 'reticle') {
          var rp = 0.65 + 0.35 * Math.sin(ef.age * 0.025);
          var rr = ef.r * lerp(1.22, 0.88, easeOutCubic(u));
          ctx.save();
          ctx.translate(ef.x, ef.y);
          ctx.rotate(u * 1.4);
          ctx.strokeStyle = 'rgba(255, 155, 65, ' + (0.82 * rp).toFixed(3) + ')';
          ctx.lineWidth = 2.0;
          ctx.setLineDash([10, 7]);
          ctx.beginPath(); ctx.arc(0, 0, rr, 0, TWO_PI); ctx.stroke();
          ctx.setLineDash([]);
          for (var k = 0; k < 4; k++) {
            var ka = k * Math.PI * 0.5;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ka) * (rr - 8), Math.sin(ka) * (rr - 8));
            ctx.lineTo(Math.cos(ka) * (rr + 8), Math.sin(ka) * (rr + 8));
            ctx.stroke();
          }
          ctx.restore();
        } else if (ef.type === 'airstrike') {
          var jx = lerp(ef.x0, ef.x1, u), jy = lerp(ef.y0, ef.y1, u);
          var ang = Math.atan2(ef.y1 - ef.y0, ef.x1 - ef.x0);
          // Ground shadow offset for 3D altitude feel
          ctx.save();
          ctx.translate(jx + 34, jy + 56);
          ctx.rotate(ang);
          ctx.fillStyle = 'rgba(6, 8, 10, 0.38)';
          drawJetSilhouette(ctx, 1.38, false);
          ctx.restore();

          // Wingtip contrails
          ctx.save();
          ctx.translate(jx, jy);
          ctx.rotate(ang);
          var ctg = ctx.createLinearGradient(-150, 0, -14, 0);
          ctg.addColorStop(0, 'rgba(225, 238, 248, 0)');
          ctg.addColorStop(1, 'rgba(225, 238, 248, 0.38)');
          ctx.strokeStyle = ctg;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-14, -46); ctx.lineTo(-150, -46);
          ctx.moveTo(-14,  46); ctx.lineTo(-150,  46);
          ctx.stroke();
          // Twin glowing afterburner exhausts
          for (var ep2 = 0; ep2 < 2; ep2++) {
            var ec2 = ep2 === 0 ? ctx : emCtx;
            ec2.save();
            if (ep2 === 1) { ec2.translate(jx, jy); ec2.rotate(ang); }
            ec2.globalCompositeOperation = 'lighter';
            ec2.fillStyle = '#ffaa44';
            ec2.beginPath(); ec2.ellipse(-36, -6, 12, 3.2, 0, 0, TWO_PI); ec2.fill();
            ec2.beginPath(); ec2.ellipse(-36,  6, 12, 3.2, 0, 0, TWO_PI); ec2.fill();
            ec2.restore();
          }
          drawJetSilhouette(ctx, 1.52, true);
          ctx.restore();
        } else if (ef.type === 'bomb') {
          var bx = lerp(ef.x0, ef.x1, u);
          var by = lerp(ef.y0, ef.y1, easeInQuad(u));
          var scb = lerp(1.25, 0.55, u);
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(0.45);
          ctx.fillStyle = '#252a2e';
          ctx.strokeStyle = '#d9b56c';
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.ellipse(0, 0, 8 * scb, 3.4 * scb, 0, 0, TWO_PI); ctx.fill(); ctx.stroke();
          ctx.restore();
        } else if (ef.type === 'crash') {
          var crx = lerp(ef.x0, ef.x1, u), cry = lerp(ef.y0, ef.y1, easeInQuad(u));
          var cra = Math.atan2(ef.y1 - ef.y0, ef.x1 - ef.x0) + Math.sin(u * 14) * 0.28;
          drawFlipbookSmooth(ctx, 'flame03', (u * 2.2) % 1, crx, cry, 44, 72, cra + Math.PI * 0.5, 0.9, true, null, false);
          drawFlipbookSmooth(emCtx, 'flame03', (u * 2.2) % 1, crx, cry, 48, 76, cra + Math.PI * 0.5, 0.85, true, null, false);
          ctx.save();
          ctx.translate(crx, cry); ctx.rotate(cra);
          drawJetSilhouette(ctx, lerp(1.0, 0.65, u), true);
          ctx.restore();
        } else if (ef.type === 'abilityBeam') {
          var bal = u < 0.2 ? u / 0.2 : Math.pow(1 - (u - 0.2) / 0.8, 1.3);
          var mx = (ef.x0 + ef.x1) * 0.5 + (ef.y0 - ef.y1) * 0.22;
          var my = (ef.y0 + ef.y1) * 0.5 - 55;
          for (var ab = 0; ab < 2; ab++) {
            var ac = ab === 0 ? ctx : emCtx;
            ac.save();
            ac.globalCompositeOperation = 'lighter';
            ac.globalAlpha = bal;
            ac.strokeStyle = ef.color;
            ac.lineWidth = ab === 0 ? 5.5 : 10;
            ac.lineCap = 'round';
            ac.beginPath(); ac.moveTo(ef.x0, ef.y0); ac.quadraticCurveTo(mx, my, ef.x1, ef.y1); ac.stroke();
            ac.strokeStyle = '#ffffff';
            ac.lineWidth = 2.0;
            ac.stroke();
            // Traveling energy orb
            var ou = clamp(u * 1.45, 0, 1);
            var ox = (1 - ou) * (1 - ou) * ef.x0 + 2 * (1 - ou) * ou * mx + ou * ou * ef.x1;
            var oy = (1 - ou) * (1 - ou) * ef.y0 + 2 * (1 - ou) * ou * my + ou * ou * ef.y1;
            ac.fillStyle = ef.accent;
            ac.beginPath(); ac.arc(ox, oy, ab === 0 ? 8 : 14, 0, TWO_PI); ac.fill();
            ac.restore();
          }
        } else if (ef.type === 'areaFrame') {
          // Rahmen buendig um Frontabschnitt oder Stellung (lokale Koordinaten, folgt dem Bereich)
          var fal = Math.sin(Math.min(1, u) * Math.PI);
          ctx.save();
          drawRoundedRect(ctx, ef.left + 2, ef.top + 2, Math.max(2, ef.cw - 4), Math.max(2, ef.ch - 4), 10);
          ctx.strokeStyle = ef.color || '#ff9c38';
          ctx.globalAlpha = 0.75 * fal;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        } else if (ef.type === 'instantStrike') {
          var ial = (u < 0.28 ? u / 0.28 : Math.pow(1 - (u - 0.28) / 0.72, 1.6)) * (ef.subtle ? 0.35 : 1);
          var bw = lerp(42, 6, u);
          for (var ip = 0; ip < 2; ip++) {
            var ic = ip === 0 ? ctx : emCtx;
            ic.save();
            ic.globalCompositeOperation = 'lighter';
            ic.globalAlpha = ial;
            var ig = ic.createLinearGradient(ef.x - bw, 0, ef.x + bw, 0);
            ig.addColorStop(0, 'rgba(255, 140, 30, 0)');
            ig.addColorStop(0.5, ef.accent);
            ig.addColorStop(1, 'rgba(255, 140, 30, 0)');
            ic.fillStyle = ig;
            ic.fillRect(ef.x - bw * (ip === 0 ? 1 : 1.7), 0, bw * (ip === 0 ? 2 : 3.4), ef.y + 12);
            ic.restore();
          }
        } else if (ef.type === 'doctrineWave') {
          // Soft golden sheen sweeping across the front: elliptical radial falloff, no hard edges
          var wx = lerp(ef.fx0 - 40, ef.fx1 + 60, easeOutCubic(u));
          var wal = Math.sin(u * Math.PI);
          for (var dp2 = 0; dp2 < 1; dp2++) {
            var dc2 = dp2 === 0 ? ctx : emCtx;
            dc2.save();
            dc2.globalCompositeOperation = 'lighter';
            dc2.translate(wx - 30, ef.fy);
            dc2.scale(1.0, 1.25);
            var wg = dc2.createRadialGradient(0, 0, 0, 0, 0, 150);
            var wm = dp2 === 0 ? 1.0 : 0.55;
            wg.addColorStop(0, 'rgba(255, 238, 186, ' + (0.30 * wal * wm).toFixed(3) + ')');
            wg.addColorStop(0.35, 'rgba(244, 204, 108, ' + (0.18 * wal * wm).toFixed(3) + ')');
            wg.addColorStop(0.7, 'rgba(244, 204, 108, ' + (0.06 * wal * wm).toFixed(3) + ')');
            wg.addColorStop(1, 'rgba(244, 204, 108, 0)');
            dc2.fillStyle = wg;
            dc2.beginPath(); dc2.arc(0, 0, 150, 0, TWO_PI); dc2.fill();
            dc2.restore();
          }
        } else if (ef.type === 'pillar') {
          // Soft golden glow following the rounded card shape + diagonal sheen, art stays readable
          var pal = Math.sin(u * Math.PI);
          var pl = ef.left != null ? ef.left : ef.x - ef.w * 0.5;
          var pt = ef.top != null ? ef.top : ef.y - ef.h;
          var pw = ef.cw != null ? ef.cw : ef.w;
          var ph = ef.ch != null ? ef.ch : ef.h;
          for (var pp = 0; pp < 1; pp++) {
            var pc = pp === 0 ? ctx : emCtx;
            pc.save();
            drawRoundedRect(pc, pl, pt, pw, ph, 7);
            pc.clip();
            pc.globalCompositeOperation = 'lighter';
            // Warm inner glow, brighter toward the rim, faint in the middle
            var pg = pc.createRadialGradient(pl + pw * 0.5, pt + ph * 0.5, Math.min(pw, ph) * 0.18, pl + pw * 0.5, pt + ph * 0.5, Math.max(pw, ph) * 0.62);
            pg.addColorStop(0, 'rgba(244, 204, 108, ' + (0.015 * pal).toFixed(3) + ')');
            pg.addColorStop(0.65, 'rgba(244, 204, 108, ' + (0.04 * pal * (pp === 0 ? 1 : 0.6)).toFixed(3) + ')');
            pg.addColorStop(1, 'rgba(255, 214, 130, ' + (0.14 * pal * (pp === 0 ? 1 : 0.6)).toFixed(3) + ')');
            pc.fillStyle = pg;
            pc.fillRect(pl, pt, pw, ph);
            // Diagonal sheen band gliding across the card
            var spos = -0.35 + 1.7 * u;
            var scx = pl + pw * spos;
            var sg = pc.createLinearGradient(scx - pw * 0.28, pt + ph, scx + pw * 0.28, pt);
            sg.addColorStop(0, 'rgba(255, 240, 200, 0)');
            sg.addColorStop(0.5, 'rgba(255, 240, 200, ' + (0.16 * pal * (pp === 0 ? 1 : 0.5)).toFixed(3) + ')');
            sg.addColorStop(1, 'rgba(255, 240, 200, 0)');
            pc.fillStyle = sg;
            pc.fillRect(pl, pt, pw, ph);
            pc.restore();
            // Soft golden rim
            pc.save();
            pc.globalCompositeOperation = 'lighter';
            drawRoundedRect(pc, pl + 1, pt + 1, pw - 2, ph - 2, 7);
            pc.strokeStyle = 'rgba(255, 222, 146, ' + (0.70 * pal * (pp === 0 ? 1 : 0.7)).toFixed(3) + ')';
            pc.lineWidth = pp === 0 ? 2.0 : 4.0;
            if (pp === 1) { pc.shadowColor = 'rgba(255, 210, 120, 0.8)'; pc.shadowBlur = 10; }
            pc.stroke();
            pc.restore();
          }
        } else if (ef.type === 'text') {
          var fy2 = ef.y - easeOutCubic(u) * 34;
          var tal = u < 0.14 ? u / 0.14 : (u > 0.7 ? (1 - u) / 0.3 : 1);
          ctx.save();
          ctx.globalAlpha = tal;
          ctx.font = '800 18px "Cinzel", Georgia, serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 4.5;
          ctx.strokeStyle = 'rgba(10, 8, 6, 0.94)';
          ctx.strokeText(ef.text, ef.x, fy2);
          ctx.fillStyle = ef.color;
          ctx.fillText(ef.text, ef.x, fy2);
          ctx.restore();
        }
      }
    }

    function drawParticles() {
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var u = clamp(p.age / p.life, 0, 1);
        var sz = lerp(p.size, p.sizeEnd, u);
        var al = p.alpha * (u < 0.12 ? u / 0.12 : (1 - u) / 0.88);
        if (al <= 0.01) continue;

        if (p.kind === 'spark') {
          var lx = p.x - p.vx * 0.032, ly = p.y - p.vy * 0.032;
          for (var sp = 0; sp < (p.emissive ? 2 : 1); sp++) {
            var sc = sp === 0 ? ctx : emCtx;
            sc.save();
            if (p.additive) sc.globalCompositeOperation = 'lighter';
            sc.globalAlpha = al;
            sc.strokeStyle = (u > 0.55 && p.color2) ? p.color2 : p.color;
            sc.lineWidth = sz * (sp === 0 ? 1.0 : 1.7);
            sc.lineCap = 'round';
            sc.beginPath(); sc.moveTo(lx, ly); sc.lineTo(p.x, p.y); sc.stroke();
            sc.restore();
          }
        } else if (p.kind === 'shard') {
          ctx.save();
          ctx.globalAlpha = al;
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(-sz, -sz * 0.5); ctx.lineTo(sz * 0.9, -sz * 0.3);
          ctx.lineTo(sz * 0.6, sz * 0.7); ctx.lineTo(-sz * 0.7, sz * 0.4);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        } else if (p.kind === 'casing') {
          ctx.save();
          ctx.globalAlpha = al;
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-sz * 0.7, -sz * 0.3, sz * 1.4, sz * 0.6);
          ctx.restore();
        } else {
          // ember / mote / dot
          for (var ep3 = 0; ep3 < (p.emissive ? 2 : 1); ep3++) {
            var ec3 = ep3 === 0 ? ctx : emCtx;
            ec3.save();
            if (p.additive) ec3.globalCompositeOperation = 'lighter';
            ec3.globalAlpha = al;
            ec3.fillStyle = p.color;
            ec3.beginPath(); ec3.arc(p.x, p.y, sz * (ep3 === 0 ? 1.0 : 1.8), 0, TWO_PI); ec3.fill();
            ec3.restore();
          }
        }
      }
    }

    function isIdle() {
      return !scheduled.length && !decals.length && !lights.length && !bgSmoke.length &&
        !fgSmoke.length && !effects.length && !particles.length &&
        !Object.keys(statuses).length && !Object.keys(cardAnims).length && shake.mag <= 0;
    }

    function render() {
      var wantHost = pickFxHost();
      if (wantHost && (wantHost !== fxHost || (canvas && canvas.parentNode !== wantHost))) resize();
      try {
        if (!ctx) return;
        if (fxHost && fxHost !== document.body && canvas) {
          var hw = Math.max(1, fxHost.clientWidth || fxHost.offsetWidth);
          var hh = Math.max(1, fxHost.clientHeight || fxHost.offsetHeight);
          if (hw !== width || hh !== height || canvas.parentNode !== pickFxHost()) resize();
        } else if (canvas && pickFxHost() !== fxHost) resize();
        followAnchors();
        if (fxHost && fxHost !== document.body && canvas && canvas.offsetParent !== fxHost) {
          placeFxCanvas(canvas);
          if (webgl && webgl.canvas) placeFxCanvas(webgl.canvas);
        }
        if (!enabled || isIdle()) {
          if (!wasIdle) {
            ctx.clearRect(0, 0, width, height);
            emCtx.clearRect(0, 0, width, height);
            if (webgl && webgl.ok) webgl.render(emCanvas, elapsed * 0.001, [], width, height);
            wasIdle = true;
          }
          return;
        }
        wasIdle = false;
        ctx.clearRect(0, 0, width, height);
        emCtx.clearRect(0, 0, width, height);
        if (effects.length > 120) effects.splice(0, effects.length - 120);
        if (lights.length > 24) lights.splice(0, lights.length - 24);
        var activeShocks = [];
        drawDecals();
        drawLights();
        drawSmokeList(bgSmoke);
        drawStatuses();
        drawEffects(activeShocks);
        drawSmokeList(fgSmoke);
        drawParticles();
        if (webgl && webgl.ok) {
          if (reducedMotion) {
            webgl.render(emCanvas, elapsed * 0.001, [], width, height);
          } else {
            webgl.render(emCanvas, elapsed * 0.001, activeShocks, width, height);
          }
        }
      } catch (e) {}
    }

    var frameInterval = 0;
    var slowFrames = 0;
    function nowMs() {
      return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }
    function loop(ts) {
      if (pausedHidden) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      var dt = ts - lastTs;
      // Unter Last seltener zeichnen, damit Eingaben, Timer und Spielablauf Vorrang behalten.
      var minInterval = frameInterval;
      if (webgl && webgl.software) minInterval = Math.max(minInterval, 33);
      // Nur noch liegende Krater: diese ändern sich kaum, daher deutlich seltener zeichnen.
      if (decals.length && !scheduled.length && !lights.length && !bgSmoke.length && !fgSmoke.length &&
          !effects.length && !particles.length && !Object.keys(statuses).length &&
          !Object.keys(cardAnims).length && shake.mag <= 0) minInterval = Math.max(minInterval, 100);
      if (minInterval && dt < minInterval && !isIdle()) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastTs = ts;
      var t0 = nowMs();
      try {
        var remaining = Math.min(Math.max(dt, 0), 1000);
        if (remaining > 100) {
          while (remaining > 0) { var part = Math.min(100, remaining); step(part); remaining -= part; }
        } else step(dt);
        render();
        var cost = nowMs() - t0;
        if (cost > 30 || dt > 120 + frameInterval) {
          slowFrames++;
          if (slowFrames >= 2 || cost > 80) frameInterval = Math.min(150, Math.max(50, Math.round(cost * 3)));
        } else if (cost < 18 && dt < 60 + frameInterval) {
          slowFrames = 0;
          frameInterval = frameInterval > 50 ? 50 : 0;
        }
      } catch (e) {}
      rafId = requestAnimationFrame(loop);
    }

    function startLoop() {
      if (rafId || pausedHidden) return;
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    }

    function setMode(nextMode) {
      var m = (nextMode === 'off' || nextMode === 'reduced' || nextMode === 'on') ? nextMode : 'on';
      mode = m;
      if (m === 'off') {
        enabled = false;
        reducedMotion = true;
        clear();
      } else if (m === 'reduced') {
        enabled = true;
        reducedMotion = true;
      } else {
        enabled = true;
        reducedMotion = prefersReducedSystem();
      }
      wasIdle = false;
    }

    function combatDeathHandled(uid) {
      var t = uid && combatDestroyed[uid];
      if (!t) return false;
      if (Date.now() - t > 6500) { delete combatDestroyed[uid]; return false; }
      delete combatDestroyed[uid];
      return true;
    }

    /**
     * Mirrors DCAudio.playCombat(c) timing (salvos, deflection, destruction, counter-attack).
     */
    function playCombatEvent(c, audioPlan) {
      try {
        if (!c || !c.attacker || !c.target) return null;
        var weapon = (audioPlan && audioPlan.weapon) || weaponClass(c.attacker);
        var tc = targetClass(c.target);
        var outcome = (audioPlan && audioPlan.outcome) || (c.blocked || !(c.dmgT > 0) ? (c.deadT ? 'destroy' : 'deflect') : (c.deadT ? 'destroy' : 'hit'));
        var start = (audioPlan && typeof audioPlan.start === 'number') ? audioPlan.start : 0;
        var baseDelay = defaultImpactDelay(weapon);
        var delay = (audioPlan && typeof audioPlan.delay === 'number') ? audioPlan.delay : baseDelay;
        var impacts = (audioPlan && Array.isArray(audioPlan.impacts) && audioPlan.impacts.length > 1) ? audioPlan.impacts : null;
        var now = Date.now();
        if (c.deadT && c.target.uid) combatDestroyed[c.target.uid] = now;
        if (c.deadA && c.attacker.uid) combatDestroyed[c.attacker.uid] = now;
        var record = { kind: 'combat', weapon: weapon, targetClass: tc, outcome: outcome, attacker: c.attacker.uid, target: c.target.uid, salvos: impacts ? impacts.length : 1, counter: !!(c.dmgA > 0 || c.deadA) };
        if (typeof global !== 'undefined' && Array.isArray(global.__DC_FX_LOG)) global.__DC_FX_LOG.push(record);
        if (!enabled) return record;
        if (!canvas || !canvas.isConnected) mount();
        wasIdle = false;

        if (impacts) {
          for (var si = 0; si < impacts.length; si++) {
            (function (idx, impMs) {
              var isLast = idx === impacts.length - 1;
              var fireAt = start + Math.max(0, impMs - baseDelay);
              var shotDelay = Math.max(220, impMs - (fireAt - start));
              var shotOutcome = isLast ? outcome : (outcome === 'destroy' ? 'hit' : outcome);
              schedule(fireAt, function () {
                playCombat({
                  attacker: c.attacker.uid,
                  target: c.target.uid,
                  weapon: weapon,
                  outcome: shotOutcome,
                  targetClass: tc,
                  impactDelayMs: shotDelay,
                  dmg: isLast ? c.dmgT : 0
                });
              });
            })(si, impacts[si]);
          }
        } else {
          schedule(start, function () {
            playCombat({
              attacker: c.attacker.uid,
              target: c.target.uid,
              weapon: weapon,
              outcome: outcome,
              targetClass: tc,
              impactDelayMs: delay,
              dmg: c.dmgT
            });
          });
        }

        if (c.dmgA > 0 || c.deadA) {
          var cw = (audioPlan && audioPlan.counter && audioPlan.counter.weapon) || weaponClass(c.target);
          var cout = (audioPlan && audioPlan.counter && audioPlan.counter.outcome) || (c.deadA ? 'destroy' : 'hit');
          var ac = targetClass(c.attacker);
          var cstart = start + delay + 380;
          var cdelay = Math.min(defaultImpactDelay(cw), 800);
          schedule(cstart, function () {
            playCombat({
              attacker: c.target.uid,
              target: c.attacker.uid,
              weapon: cw,
              outcome: cout,
              targetClass: ac,
              impactDelayMs: cdelay,
              dmg: c.dmgA
            });
          });
        }
        return record;
      } catch (e) { return null; }
    }

    /**
     * Derives status effects from real engine state after each render.
     * Hidden/face-down enemy cards NEVER receive any status (no information leak).
     */
    function syncStatuses(engine, viewerPid) {
      try {
        snapshotRects();
        if (!engine || !engine.state || !engine.state.players || !engine.frontList) {
          clearStatuses();
          return;
        }
        var activeUids = {};
        for (var pi = 0; pi < engine.state.players.length; pi++) {
          var pl = engine.state.players[pi];
          var mine = (pl.id === viewerPid);
          var list = engine.frontList(pl) || [];
          for (var i = 0; i < list.length; i++) {
            var inst = list[i] && list[i].inst;
            if (!inst || !inst.uid) continue;
            var hidden = !mine && !!(inst.facedown || inst.hidden);
            if (hidden) {
              delete statuses[inst.uid];
              continue;
            }
            var cls = [];
            if (typeof global !== 'undefined' && global.DCTableFx && global.DCTableFx.unitFx) {
              var ufx = global.DCTableFx.unitFx(engine, inst, false);
              cls = (ufx && ufx.cls) || [];
            } else {
              var fl = inst.flags || {};
              if (fl.napalm) cls.push('fx-burn');
              if (fl.suppressed > 0 || fl.noAttack || fl.paused) cls.push('fx-debuff');
            }
            var kinds = {
              burn: cls.indexOf('fx-burn') >= 0,
              fog: cls.indexOf('fx-fog') >= 0,
              shield: cls.indexOf('fx-shield') >= 0,
              buff: cls.indexOf('fx-buff') >= 0,
              debuff: cls.indexOf('fx-debuff') >= 0
            };
            if (kinds.burn || kinds.fog || kinds.shield || kinds.buff || kinds.debuff) {
              activeUids[inst.uid] = true;
              var prevSt = statuses[inst.uid];
              if (prevSt) {
                prevSt.burn = kinds.burn; prevSt.fog = kinds.fog; prevSt.shield = kinds.shield;
                prevSt.buff = kinds.buff; prevSt.debuff = kinds.debuff;
              } else setStatus(inst.uid, inst.uid, kinds);
            } else {
              delete statuses[inst.uid];
            }
          }
        }
        var existing = Object.keys(statuses);
        for (var k = 0; k < existing.length; k++) {
          if (!activeUids[existing[k]]) delete statuses[existing[k]];
        }
        if (Object.keys(statuses).length) wasIdle = false;
        // Nicht schon während des Start-Countdowns initialisieren: das erste Ereignis hängt die Ebene über safePlay ein.
        if (Object.keys(statuses).length) ensureMounted();
      } catch (e) {}
    }

    function safePlay(fn) {
      return safeCall(function () {
        if (enabled) ensureMounted();
        return fn.apply(null, arguments);
      });
    }

    function safeCall(fn) {
      return function () {
        try {
          wasIdle = false;
          return fn.apply(null, arguments);
        } catch (e) { return null; }
      };
    }

    return {
      mount: mount,
      unmount: unmount,
      resize: safeCall(resize),
      whenReady: function () { return Promise.all(sprites.load()); },
      isWebGLActive: function () { return !!(webgl && webgl.ok); },
      setEnabled: function (v) { enabled = !!v; if (!enabled) clear(); else wasIdle = false; },
      isEnabled: function () { return enabled; },
      setReducedMotion: function (v) { reducedMotion = !!v; },
      isReducedMotion: function () { return reducedMotion; },
      setMode: setMode,
      getMode: function () { return mode; },
      step: safeCall(step),
      render: render,
      clear: safeCall(function () { clear(); combatDestroyed = {}; globalRectCache = {}; wasIdle = false; }),
      clearDecals: safeCall(clearDecals),
      rememberRects: snapshotRects,
      playCombat: safeCall(playCombat),
      playCombatEvent: playCombatEvent,
      combatDeathHandled: combatDeathHandled,
      playDestroy: safePlay(playDestroy),
      playDeploy: safePlay(playDeploy),
      playAbility: safePlay(playAbility),
      playInstant: safePlay(playInstant),
      playDoctrine: safePlay(playDoctrine),
      setStatus: safeCall(setStatus),
      clearStatuses: safeCall(clearStatuses),
      syncStatuses: syncStatuses,
      weaponClass: weaponClass,
      targetClass: targetClass,
      _state: function () { return { particles: particles.length, effects: effects.length, decals: decals.length, statuses: Object.keys(statuses), enabled: enabled, reducedMotion: reducedMotion, mode: mode }; }
    };
  }

  var singleton = createOverlay({});
  global.DCCombatFx = {
    create: createOverlay,
    mount: singleton.mount,
    unmount: singleton.unmount,
    resize: singleton.resize,
    whenReady: singleton.whenReady,
    isWebGLActive: singleton.isWebGLActive,
    setEnabled: singleton.setEnabled,
    isEnabled: singleton.isEnabled,
    setReducedMotion: singleton.setReducedMotion,
    isReducedMotion: singleton.isReducedMotion,
    setMode: singleton.setMode,
    getMode: singleton.getMode,
    step: singleton.step,
    render: singleton.render,
    clear: singleton.clear,
    clearDecals: singleton.clearDecals,
    rememberRects: singleton.rememberRects,
    playCombat: singleton.playCombat,
    playCombatEvent: singleton.playCombatEvent,
    combatDeathHandled: singleton.combatDeathHandled,
    playDestroy: singleton.playDestroy,
    playDeploy: singleton.playDeploy,
    playAbility: singleton.playAbility,
    playInstant: singleton.playInstant,
    playDoctrine: singleton.playDoctrine,
    setStatus: singleton.setStatus,
    clearStatuses: singleton.clearStatuses,
    syncStatuses: singleton.syncStatuses,
    weaponClass: weaponClass,
    targetClass: targetClass,
    _state: singleton._state
  };
})(typeof window !== 'undefined' ? window : this);
