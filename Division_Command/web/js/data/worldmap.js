/**
 * t372 – Weltkarte der Kampagne (Version 0.696): 16 Nationen als aneinandergrenzende Gebiete eines Kontinents.
 * Reine Daten + SVG-Erzeugung ohne DOM-Abhängigkeit (im Browser window.DCWorldMap, in Node per vm).
 *
 * Lage nach docs/nationen/LORE_NATIONEN.md („Geografie und Weltkarte“, Regionen der Nationen):
 * Averon mit Westküste und Nordmark im Nordwesten; Namar mit Küsten- und Inselraum im Südwesten;
 * Merovan und Sahr mit den Hafenachsen an der Südküste (Sahr an der Mündung des großen Flusses);
 * Dargan als fruchtbare Flussaue in der Mitte; Lyr als Gebirge mit Pässen zwischen Rothain, Dargan, Sahr,
 * Vael und Caldris; Eldran mit Flusslanden und Marken im Westen; Vesper und Eldran als Grenzkorridore;
 * Industrieräume Vael, Karsk und Theryn im Osten; Averon und Orthea als Zentren im Norden;
 * Ossaria im Südosten mit „westlichen Ebenen“ und Grenzland. Die genaue Kartografie ist eine
 * Eigenentscheidung (die Lore legt nur Raumtypen fest) und in docs/design/KAMPAGNE_MODUS.md beschrieben.
 * Gebiete: Voronoi-Zerlegung des Kontinents (scripts erzeugt, Daten fest eingetragen); adj = gemeinsame Grenze.
 * t378 (0.704): Die Zeichnung nutzt die verfeinerten Formen, Provinzen und Geländesignaturen aus js/data/provinces.js
 * (DCProvinces, erzeugt von scripts/campaign/gen_provinces_t378.js); REGIONS bleibt die grobe Grundlage. regionSvg() zeichnet
 * die vergrößerte Feldzugkarte (Zielnation mit 5 Provinzen bis zur Hauptstadt, eigener Aufmarschraum, Vormarschpfeile).
 */
(function (root) {
  'use strict';
  var VIEW = { w: 1000, h: 640 };
  var REGIONS = {
    Averon: { path: 'M73.6,242L74.8,229.5L78.9,203.8L85.3,177.3L100.9,152.6L131,133.9L170.6,121.7L208.1,110.4L236.9,93.1L261.3,69.9L291.2,48.7L330.5,37.6L335.6,37.5L307.2,230.3L163.8,282.5Z', center: [213.2, 175], adj: ['Eldran', 'Namar', 'Steinmark'], coast: true },
    Steinmark: { path: 'M307.2,230.3L335.6,37.5L374.8,36.7L417.8,37.4L421.3,37L497.2,179.8L433.1,303.7L408.2,309.6Z', center: [396.1, 168.3], adj: ['Averon', 'Dargan', 'Eldran', 'Orthea', 'Rothain'], coast: true },
    Orthea: { path: 'M497.2,179.8L421.3,37L458.5,32.3L500,22.4L543.9,15.6L587.8,17.7L629.1,27.8L667.1,41.7L675.9,45.9L615.1,190.9Z', center: [553.7, 95.3], adj: ['Rothain', 'Steinmark', 'Vesper'], coast: true },
    Vesper: { path: 'M659.4,270.1L615.1,190.9L675.9,45.9L701.7,58.1L730.2,79L750.3,104.4L766.2,129.2L787.8,147.4L791.6,148.6L805.1,208.5Z', center: [704.2, 166.2], adj: ['Caldris', 'Karsk', 'Orthea', 'Rothain'], coast: true },
    Karsk: { path: 'M844.9,232.6L805.1,208.5L791.6,148.6L821.7,158.4L862.4,168.4L896.1,183.9L914.7,205.7L922.1,222.1Z', center: [851.4, 195.6], adj: ['Caldris', 'Theryn', 'Vesper'], coast: true },
    Eldran: { path: 'M238,440.2L163.8,282.5L307.2,230.3L408.2,309.6L339.5,435.4Z', center: [287, 336], adj: ['Averon', 'Dargan', 'Merovan', 'Namar', 'Steinmark'], coast: false },
    Rothain: { path: 'M433.1,303.7L497.2,179.8L615.1,190.9L659.4,270.1L656,291.9L543.9,368Z', center: [548.3, 268.3], adj: ['Caldris', 'Dargan', 'Lyr', 'Orthea', 'Steinmark', 'Vesper'], coast: false },
    Caldris: { path: 'M656,291.9L659.4,270.1L805.1,208.5L844.9,232.6L817.4,404.2L776.3,426.8L763.3,424.7Z', center: [763.4, 310.3], adj: ['Karsk', 'Lyr', 'Ossaria', 'Rothain', 'Theryn', 'Vael', 'Vesper'], coast: false },
    Theryn: { path: 'M1019.9,325L1017.1,352.9L1000.8,379.5L980.4,404.4L968.7,416.8L817.4,404.2L844.9,232.6L922.1,222.1L925.4,229.5L942.5,251.8L971.7,273.7L1002.7,297.9Z', center: [913.1, 328.3], adj: ['Caldris', 'Karsk', 'Ossaria'], coast: true },
    Namar: { path: 'M143.6,566L123.1,557.5L101.7,531.2L92.4,501.1L82,473.9L62.8,450.8L42.1,427.8L34.6,402L45.9,374.4L66.3,348.4L79.9,325L80.7,302.4L75,278.8L72.4,254.3L73.6,242L163.8,282.5L238,440.2Z', center: [133.4, 405.9], adj: ['Averon', 'Eldran', 'Merovan'], coast: true },
    Dargan: { path: 'M411.9,525.1L339.5,435.4L408.2,309.6L433.1,303.7L543.9,368L551.4,460.3Z', center: [448.2, 415.1], adj: ['Eldran', 'Lyr', 'Merovan', 'Rothain', 'Sahr', 'Steinmark'], coast: false },
    Lyr: { path: 'M622.3,515.3L551.4,460.3L543.9,368L656,291.9L763.3,424.7Z', center: [640.1, 407.2], adj: ['Caldris', 'Dargan', 'Rothain', 'Sahr', 'Vael'], coast: false },
    Ossaria: { path: 'M968.7,416.8L958.1,427.9L930.8,449L899.4,467.3L870.9,485.3L851,506.8L835.2,531.8L814.1,552.9L776.3,426.8L817.4,404.2Z', center: [851.5, 456], adj: ['Caldris', 'Theryn', 'Vael'], coast: true },
    Merovan: { path: 'M407.5,588.5L385.8,588L345.6,586.7L304.4,583.8L260.2,581.3L211.2,579.5L162,573.6L143.6,566L238,440.2L339.5,435.4L411.9,525.1Z', center: [290.7, 520.4], adj: ['Dargan', 'Eldran', 'Namar', 'Sahr'], coast: true },
    Sahr: { path: 'M627.9,592.8L618.1,596.9L581,608.6L540.4,610.1L500,602.4L462,593.3L424.6,588.9L407.5,588.5L411.9,525.1L551.4,460.3L622.3,515.3Z', center: [524.9, 545], adj: ['Dargan', 'Lyr', 'Merovan', 'Vael'], coast: true },
    Vael: { path: 'M814.1,552.9L812.3,554.7L776,568.2L731.3,572.2L688.4,574.3L652,582.7L627.9,592.8L622.3,515.3L763.3,424.7L776.3,426.8Z', center: [720.1, 517.3], adj: ['Caldris', 'Lyr', 'Ossaria', 'Sahr'], coast: true }
  };
  /** Kürzel und Grundfarbe je Nation (Kartenfarbe, gedämpft). */
  var STYLE = {
    Steinmark: ['STM', '#46689c'], Eldran: ['ELD', '#7d6a9a'], Rothain: ['ROT', '#9a3b34'], Averon: ['AVE', '#3a8fc4'],
    Orthea: ['ORT', '#4f9a94'], Vesper: ['VES', '#5c5f7a'], Karsk: ['KAR', '#8a6a3a'], Caldris: ['CAL', '#6c8a5a'],
    Theryn: ['THE', '#a07a3a'], Vael: ['VAE', '#8a8a4a'], Sahr: ['SAH', '#c09a5a'], Namar: ['NAM', '#2f4f7a'],
    Merovan: ['MER', '#4a7a6a'], Dargan: ['DAR', '#7a8a3a'], Lyr: ['LYR', '#6a6a6a'], Ossaria: ['OSS', '#8a5a6a']
  };
  /** Dekor: Flüsse, Gebirge (Lyr), Inseln (Namar). */
  var RIVERS = [
    'M372,236 C395,282 420,318 440,360 S470,440 492,488 S515,560 522,606',
    'M240,262 C262,300 300,338 312,386 S318,470 300,540',
    'M612,300 C600,340 575,380 560,430'
  ];
  var MOUNTAINS = [[602, 372], [632, 356], [662, 372], [690, 394], [620, 420], [652, 440], [682, 428], [598, 404]];
  var ISLANDS = ['M38,520 l14,-8 12,6 -2,12 -16,4 z', 'M74,575 l18,-6 10,9 -8,10 -18,-2 z', 'M128,606 l14,-5 9,7 -10,8 -12,-3 z', 'M22,456 l10,-6 8,7 -6,8 -10,-2 z'];

  function nations() { return Object.keys(REGIONS); }
  function neighbors(n) { return (REGIONS[n] && REGIONS[n].adj.slice()) || []; }
  /** Kürzeste Wege (Anzahl Grenzen) ab einer Nation. */
  function distances(from) {
    var d = {}; d[from] = 0; var q = [from];
    while (q.length) { var n = q.shift(); neighbors(n).forEach(function (m) { if (d[m] == null) { d[m] = d[n] + 1; q.push(m); } }); }
    return d;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /** Kartenfarbe einer Nation. */
  function color(n) { return (STYLE[n] || [0, '#9a3b34'])[1]; }
  /* ---------- t378 (0.704): detailreiche Kartografie ---------- */
  function P() { return root.DCProvinces || null; }
  /** Verfeinerte Landesform (Küsten/Grenzen) oder grobe Fläche. */
  function outline(n) { var p = P(); return (p && p.NATIONS[n] && p.NATIONS[n].outline) || REGIONS[n].path; }
  function provinces(n) { var p = P(); return (p && p.NATIONS[n] && p.NATIONS[n].provinces) || []; }
  function parsePts(d) {
    var out = [];
    String(d).split('M').forEach(function (part) {
      if (!part) return;
      part.replace(/Z/g, '').split('L').forEach(function (s) { var xy = s.split(','); if (xy.length === 2) out.push([+xy[0], +xy[1]]); });
    });
    return out;
  }
  function bbox(d) {
    var pts = parsePts(d), b = [1e9, 1e9, -1e9, -1e9];
    pts.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); });
    return b;
  }
  /** Gemeinsame Grenzlinie zweier Nationen (Pfad) oder ''. */
  function border(a, b) {
    var p = P(); if (!p) return '';
    var k = a < b ? [a, b] : [b, a];
    var f = p.BORDERS.filter(function (x) { return x.a === k[0] && x.b === k[1]; })[0];
    return f ? f.d : '';
  }
  var GLYPH = {
    gebirge: '<path d="M-5.5,3L-1.2,-4.6L0.9,-1.4L2.6,-3.4L6,3Z" fill="#d6ccb0" stroke="#2c241a" stroke-width=".7"/><path d="M-1.2,-4.6L0.1,-2.3L-0.6,-1.9L-1.6,-2.6L-2.4,-2.4Z" fill="#fffaf0"/>',
    huegel: '<path d="M-5,2.2Q-2.2,-2.8 0.8,2.2M-0.2,2.2Q2.6,-1.8 5,2.2" fill="none" stroke="#2c241a" stroke-width=".85"/>',
    wald: '<path d="M-1.6,3V1" stroke="#1d150e" stroke-width=".7"/><circle cx="-1.6" cy="-0.6" r="2.2" fill="#2f4c2c" stroke="#15221a" stroke-width=".5"/><circle cx="1.9" cy="-0.2" r="2.5" fill="#35552f" stroke="#15221a" stroke-width=".5"/>',
    sumpf: '<path d="M-4.2,1.6H4.2M-2.6,3.2H2.6M-2,1.6L-2.7,-1.6M0,1.6V-2.4M2,1.6L2.7,-1.6" fill="none" stroke="#1f3640" stroke-width=".75"/>',
    steppe: '<path d="M-3.2,2L-2.4,-1.2M-0.4,2L0,-2.2M2.2,2L3,-1M-4.4,3H4.4" fill="none" stroke="#4e4024" stroke-width=".7"/>',
    acker: '<path d="M-4.4,-2.6H4.4V2.6H-4.4Z" fill="rgba(240,220,160,.12)" stroke="#3e3320" stroke-width=".55"/><path d="M-4.4,-0.9H4.4M-4.4,0.9H4.4" stroke="#3e3320" stroke-width=".4"/>',
    industrie: '<path d="M-4.6,3V-0.4L-2,-2V0L0.6,-1.6V-4.8H2.3V3Z" fill="#231d18" stroke="#000" stroke-width=".3"/><path d="M1.4,-5.2q1.6,-1.4 3,-.4" fill="none" stroke="#6d665c" stroke-width=".6"/>',
    stadt: '<rect x="-3.6" y="-2.6" width="3" height="3" fill="#2a2420"/><rect x="0.2" y="-1.2" width="3" height="3" fill="#2a2420"/><rect x="-2" y="1" width="2.4" height="2.2" fill="#2a2420"/>',
    kueste: '<path d="M0,-3.4V2.8M-2.8,0.8Q0,4.2 2.8,0.8M-1.6,-2.2H1.6" fill="none" stroke="#17303d" stroke-width=".8"/><circle cx="0" cy="-3.9" r=".8" fill="none" stroke="#17303d" stroke-width=".6"/>'
  };
  function glyphDefs() {
    return Object.keys(GLYPH).map(function (k) { return '<symbol id="wm-g-' + k + '" overflow="visible">' + GLYPH[k] + '</symbol>'; }).join('');
  }
  function decorOf(n, scale) {
    var p = P(); if (!p || !p.NATIONS[n]) return '';
    var s = scale || 1;
    return p.NATIONS[n].decor.map(function (d) {
      return '<use href="#wm-g-' + d[0] + '" transform="translate(' + d[1] + ',' + d[2] + ')' + (s !== 1 ? ' scale(' + s + ')' : '') + '"/>';
    }).join('');
  }
  function starPath(cx, cy, r) {
    var pts = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push((cx + Math.cos(a) * rr).toFixed(1) + ',' + (cy + Math.sin(a) * rr).toFixed(1)); }
    return 'M' + pts.join('L') + 'Z';
  }
  function commonDefs(homeColor, idp, hs) {
    var h = hs || 12, h9 = h * 0.75;
    return '<radialGradient id="' + idp + 'sea" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#2e4452"/><stop offset=".7" stop-color="#1b2a34"/><stop offset="1" stop-color="#111a21"/></radialGradient>' +
      '<pattern id="' + idp + 'hatch" width="' + h + '" height="' + h + '" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="' + h + '" height="' + h + '" fill="' + homeColor + '"/><line x1="0" y1="0" x2="0" y2="' + h + '" stroke="#f0d58a" stroke-width="' + (h / 4) + '" opacity=".7"/></pattern>' +
      '<pattern id="' + idp + 'lost" width="' + h9 + '" height="' + h9 + '" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="' + h9 + '" height="' + h9 + '" fill="#4a2a26"/><line x1="0" y1="0" x2="0" y2="' + h9 + '" stroke="#c4483c" stroke-width="' + (h9 * 0.27) + '" opacity=".8"/></pattern>' +
      '<pattern id="' + idp + 'waves" width="40" height="18" patternUnits="userSpaceOnUse"><path d="M0,9 q5,-4 10,0 t10,0 t10,0 t10,0" fill="none" stroke="#3f5868" stroke-width=".8" opacity=".55"/></pattern>' +
      '<filter id="' + idp + 'paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .3  0 0 0 .55 0"/></filter>' +
      '<filter id="' + idp + 'shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-color="#000" flood-opacity=".55"/></filter>' +
      glyphDefs();
  }
  /** Küstenschraffur (gestaffelte Linien vor der Küste). */
  function coastLayer(sc) {
    var p = P(), o = [];
    var s = sc || 1;
    o.push('<g class="wm-coastlines" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">');
    [[16, '#6f97aa', 0.08], [10, '#8db3c3', 0.12], [5, '#a9c8d4', 0.22]].forEach(function (w) {
      o.push('<g stroke="' + w[1] + '" stroke-width="' + (w[0] * s) + '" opacity="' + w[2] + '">');
      nations().forEach(function (n) {
        var c = p && p.NATIONS[n] ? p.NATIONS[n].coast : null;
        if (c) c.forEach(function (d) { o.push('<path d="' + d + '"/>'); });
        else o.push('<path d="' + REGIONS[n].path + '"/>');
      });
      ISLANDS.forEach(function (d) { o.push('<path d="' + d + '"/>'); });
      o.push('</g>');
    });
    o.push('</g>');
    return o.join('');
  }

  /**
   * SVG der Weltkarte. status[n] ∈ home | conquered | lost | attackable | locked; opts.home, opts.target, opts.selected,
   * opts.badges[n] (Text, z. B. Rang-Kürzel), opts.losses[n] (Zahl), opts.reached[n] (eroberte Provinzen eines
   * abgewiesenen Vorstoßes). t378: verfeinerte Küsten und Grenzen, Provinzgrenzen, Geländesignaturen, Flüsse,
   * Hauptstädte, Frontlinie, Gitternetz, Windrose, Maßstab und Kartenrahmen.
   * @returns {string}
   */
  function svg(status, opts) {
    opts = opts || {};
    var homeColor = (STYLE[opts.home] || [0, '#9a3b34'])[1];
    var o = [];
    var own = function (n) { var s = status[n]; return s === 'home' || s === 'conquered'; };
    o.push('<svg class="wm-svg" viewBox="0 0 ' + VIEW.w + ' ' + VIEW.h + '" role="img" aria-label="Weltkarte der Kampagne" xmlns="http://www.w3.org/2000/svg">');
    o.push('<defs>' + commonDefs(homeColor, 'wm-') + '</defs>');
    o.push('<rect class="wm-sea" width="' + VIEW.w + '" height="' + VIEW.h + '" fill="url(#wm-sea)"/>');
    o.push('<rect width="' + VIEW.w + '" height="' + VIEW.h + '" fill="url(#wm-waves)" opacity=".5" pointer-events="none"/>');
    // Gitternetz (Planquadrate)
    o.push('<g class="wm-grid" stroke="#c9b27a" stroke-width=".6" opacity=".16" pointer-events="none">');
    for (var gx = 100; gx < VIEW.w; gx += 100) o.push('<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="' + VIEW.h + '"/>');
    for (var gy = 100; gy < VIEW.h; gy += 100) o.push('<line x1="0" y1="' + gy + '" x2="' + VIEW.w + '" y2="' + gy + '"/>');
    o.push('</g>');
    o.push(coastLayer(1));
    // Gebiete (verfeinerte Formen)
    o.push('<g class="wm-regions" filter="url(#wm-shadow)">');
    nations().forEach(function (n) {
      var st = status[n] || 'locked';
      var fill = st === 'home' ? homeColor : st === 'conquered' ? 'url(#wm-hatch)' : st === 'lost' ? 'url(#wm-lost)' : (STYLE[n] || [0, '#666'])[1];
      var cls = 'wm-region wm-' + st + (n === opts.target ? ' wm-target' : '') + (n === opts.selected ? ' wm-selected' : '');
      var fo = st === 'locked' ? ' fill-opacity=".42"' : st === 'attackable' ? ' fill-opacity=".85"' : '';
      o.push('<path class="' + cls + '" data-nation="' + esc(n) + '" data-status="' + st + '" d="' + outline(n) + '" fill="' + fill + '"' + fo + '><title>' + esc(n) + '</title></path>');
    });
    if (status.Namar || opts.home === 'Namar') {
      var ist = status.Namar || 'locked';
      var ifill = ist === 'home' ? homeColor : ist === 'conquered' ? 'url(#wm-hatch)' : ist === 'lost' ? 'url(#wm-lost)' : STYLE.Namar[1];
      ISLANDS.forEach(function (d) { o.push('<path class="wm-island wm-' + ist + '" data-nation="Namar" d="' + d + '" fill="' + ifill + '"/>'); });
    }
    o.push('</g>');
    // Provinzgrenzen (gepunktet) und Geländesignaturen
    o.push('<g class="wm-provlines" fill="none" stroke="#120d08" stroke-width=".7" stroke-dasharray="2 2.5" opacity=".45" pointer-events="none">');
    nations().forEach(function (n) { provinces(n).forEach(function (pv) { o.push('<path d="' + pv.path + '"/>'); }); });
    o.push('</g>');
    o.push('<g class="wm-decor" opacity=".5" pointer-events="none">');
    nations().forEach(function (n) { o.push(decorOf(n, 0.85)); });
    o.push('</g>');
    // Flüsse
    o.push('<g class="wm-rivers" fill="none" stroke-linecap="round" pointer-events="none"><g stroke="#1b2a34" stroke-width="4.2" opacity=".35">');
    RIVERS.forEach(function (d) { o.push('<path d="' + d + '"/>'); });
    o.push('</g><g stroke="#7fb0cc" stroke-width="2.2" opacity=".85">');
    RIVERS.forEach(function (d) { o.push('<path d="' + d + '"/>'); });
    o.push('</g></g>');
    // Staatsgrenzen und Frontlinie
    var p = P();
    if (p) {
      o.push('<g class="wm-borders" fill="none" stroke="#120d08" stroke-width="1.6" stroke-linejoin="round" opacity=".85" pointer-events="none">');
      p.BORDERS.forEach(function (b) { o.push('<path d="' + b.d + '"/>'); });
      o.push('</g>');
      var fronts = p.BORDERS.filter(function (b) { return own(b.a) !== own(b.b); });
      if (fronts.length) {
        o.push('<g class="wm-front" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">');
        fronts.forEach(function (b) { o.push('<path d="' + b.d + '" stroke="#3a0c08" stroke-width="5.4" opacity=".8"/>'); });
        fronts.forEach(function (b) { o.push('<path class="wm-frontline" d="' + b.d + '" stroke="#d8392b" stroke-width="2.6"/>'); });
        fronts.forEach(function (b) { o.push('<path d="' + b.d + '" stroke="#f0d58a" stroke-width="1" stroke-dasharray="5 7"/>'); });
        o.push('</g>');
      }
    }
    // Hauptstädte
    o.push('<g class="wm-capitals" pointer-events="none">');
    if (p) nations().forEach(function (n) {
      var nn = p.NATIONS[n]; if (!nn) return;
      var c = nn.capitalAt;
      if (nn.capital) o.push('<path class="wm-capital" d="' + starPath(c[0], c[1], 5.6) + '" fill="#f3d27a" stroke="#1a130b" stroke-width="1"/>');
      else o.push('<circle class="wm-capital" cx="' + c[0] + '" cy="' + c[1] + '" r="3.6" fill="none" stroke="#f3d27a" stroke-width="1.6"/>');
      o.push('<text class="wm-capname" x="' + c[0] + '" y="' + (c[1] + 14) + '" text-anchor="middle">' + esc(nn.capital || 'Talbruck') + '</text>');
    });
    o.push('</g>');
    // Beschriftung, Abzeichen
    o.push('<g class="wm-labels" pointer-events="none">');
    nations().forEach(function (n) {
      var c = REGIONS[n].center, st = status[n] || 'locked';
      var lp = labelAt(n);
      o.push('<text class="wm-name wm-name-' + st + '" x="' + lp[0] + '" y="' + lp[1] + '" text-anchor="middle">' + esc(n) + '</text>');
      // Beschriftungsblock: Name, darunter Zustand, darunter ggf. Feldzug-Marke
      var sub = st === 'home' ? '★ Heimat' : st === 'conquered' ? '⚑ ' + ((opts.badges && opts.badges[n]) || 'erobert') : st === 'lost' ? '✕ abgewiesen' + ((opts.losses && opts.losses[n]) ? ' ×' + opts.losses[n] : '') + ((opts.reached && opts.reached[n]) ? ' · ' + opts.reached[n] + '/5' : '') : st === 'attackable' ? '⚔ angreifbar' : '';
      if (sub) o.push('<text class="wm-sub wm-sub-' + st + '" x="' + lp[0] + '" y="' + (lp[1] + 19) + '" text-anchor="middle">' + esc(sub) + '</text>');
      if (n === opts.target) o.push('<text class="wm-target-mark" x="' + lp[0] + '" y="' + (lp[1] + (sub ? 39 : 21)) + '" text-anchor="middle">⚔ Feldzug</text>');
      void c;
    });
    o.push('</g>');
    // Papierstruktur, Rahmen mit Planquadrat-Beschriftung, Windrose, Maßstab
    o.push('<rect width="' + VIEW.w + '" height="' + VIEW.h + '" filter="url(#wm-paper)" opacity=".18" pointer-events="none"/>');
    o.push(frame(VIEW.w, VIEW.h));
    o.push(compass(940, 92, 1));
    o.push('<g class="wm-scale" transform="translate(790,616)" pointer-events="none"><rect x="-8" y="-17" width="148" height="30" rx="3" fill="#15110c" opacity=".6"/><rect width="40" height="5" fill="#d9b45a"/><rect x="40" width="40" height="5" fill="#3a3428" stroke="#d9b45a" stroke-width="1"/><rect x="80" width="40" height="5" fill="#d9b45a"/>' +
      '<text x="0" y="-5" class="wm-cmp">0</text><text x="60" y="-5" text-anchor="middle" class="wm-cmp">150</text><text x="124" y="-5" text-anchor="end" class="wm-cmp">300 km</text></g>');
    o.push('</svg>');
    return o.join('');
  }
  /** Beschriftungspunkt einer Nation: Block (Name, Zustand, Feldzug) so legen, dass die Hauptstadtmarke frei bleibt. */
  function labelAt(n) {
    var c = REGIONS[n].center, p = P();
    if (!p || !p.NATIONS[n]) return c;
    var cap = p.NATIONS[n].capitalAt;
    // Block: x ± 48, y − 20 … y + 44 (Name 25 px, Zustand, Feldzug-Marke); Hauptstadt mit Namen darunter (bis +18)
    if (Math.abs(cap[0] - c[0]) < 52 && cap[1] > c[1] - 40 && cap[1] < c[1] + 50) {
      var below = Math.round(cap[1] + 40), above = Math.round(cap[1] - 50);
      var bb = bbox(outline(n));
      return (below + 30 < bb[3] && (cap[1] <= c[1] + 5 || above - 20 < bb[1])) ? [c[0], below] : [c[0], above];
    }
    return c;
  }
  function frame(w, h) {
    var o = ['<g class="wm-frame" pointer-events="none">'];
    o.push('<rect x="3" y="3" width="' + (w - 6) + '" height="' + (h - 6) + '" fill="none" stroke="#5a4526" stroke-width="6"/>');
    o.push('<rect x="7" y="7" width="' + (w - 14) + '" height="' + (h - 14) + '" fill="none" stroke="#d9b45a" stroke-width="1.4"/>');
    o.push('<rect x="11" y="11" width="' + (w - 22) + '" height="' + (h - 22) + '" fill="none" stroke="#d9b45a" stroke-width=".5" opacity=".6"/>');
    var L = 'ABCDEFGHIJ';
    for (var i = 0; i < 10; i++) o.push('<text class="wm-gridlbl" x="' + (i * 100 + 50) + '" y="23" text-anchor="middle">' + L[i] + '</text>');
    for (var j = 0; j < 7; j++) o.push('<text class="wm-gridlbl" x="21" y="' + (j * 100 + 55) + '" text-anchor="middle">' + (j + 1) + '</text>');
    [[11, 11], [w - 11, 11], [11, h - 11], [w - 11, h - 11]].forEach(function (c) { o.push('<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4" fill="#b8913f" stroke="#3a2a14" stroke-width="1"/>'); });
    o.push('</g>');
    return o.join('');
  }
  function compass(x, y, s) {
    return '<g class="wm-compass" transform="translate(' + x + ',' + y + ') scale(' + s + ')" pointer-events="none">' +
      '<circle r="36" fill="#1b252d" fill-opacity=".85" stroke="#b9a271" stroke-width="1.5"/><circle r="30" fill="none" stroke="#b9a271" stroke-width=".6" stroke-dasharray="1.5 2.5"/>' +
      '<path d="M0,-32 L5,-5 L0,0 Z" fill="#f0d58a"/><path d="M0,-32 L-5,-5 L0,0 Z" fill="#a8873f"/>' +
      '<path d="M0,32 L5,5 L0,0 Z" fill="#a8873f"/><path d="M0,32 L-5,5 L0,0 Z" fill="#f0d58a"/>' +
      '<path d="M32,0 L5,5 L0,0 Z" fill="#a8873f"/><path d="M32,0 L5,-5 L0,0 Z" fill="#f0d58a"/>' +
      '<path d="M-32,0 L-5,5 L0,0 Z" fill="#f0d58a"/><path d="M-32,0 L-5,-5 L0,0 Z" fill="#a8873f"/>' +
      '<path d="M16,-16 L3,-3 L5,1 Z M-16,16 L-3,3 L-5,-1 Z M16,16 L3,3 L-1,5 Z M-16,-16 L-3,-3 L1,-5 Z" fill="#8a7a55"/>' +
      '<circle r="3" fill="#2a2016" stroke="#f0d58a" stroke-width="1"/>' +
      '<text y="-40" text-anchor="middle" class="wm-cmp">N</text></g>';
  }

  /**
   * t378: Feldzugkarte – vergrößerte Ansicht der Zielnation mit ihren Provinzen und dem eigenen Aufmarschraum.
   * o = { home, target, status (Weltkarten-Status je Nation), provinces: [{ id, state: taken|current|repelled|enemy, order }],
   *       start: [x,y] (Ausgangspunkt an der Grenze), selected: Provinz-ID, compact: bool }
   * @returns {string}
   */
  function regionSvg(o) {
    o = o || {};
    var p = P();
    var tgt = o.target, homeColor = (STYLE[o.home] || [0, '#9a3b34'])[1];
    if (!p || !tgt || !p.NATIONS[tgt]) return '<svg class="rg-svg" viewBox="0 0 100 60"></svg>';
    var status = o.status || {};
    var bb = bbox(p.NATIONS[tgt].outline);
    var w = bb[2] - bb[0], h = bb[3] - bb[1];
    var pad = Math.max(w, h) * 0.12 + 10;
    var vb = [bb[0] - pad, bb[1] - pad, w + 2 * pad, h + 2 * pad];
    var ar = o.aspect || (o.compact ? 1.15 : 1.75);
    if (vb[2] / vb[3] < ar) { var nw = vb[3] * ar; vb[0] -= (nw - vb[2]) / 2; vb[2] = nw; } else { var nh = vb[2] / ar; vb[1] -= (nh - vb[3]) / 2; vb[3] = nh; }
    var u = vb[2] / 100;
    var own = function (n) { var s = status[n]; return n === o.home || s === 'home' || s === 'conquered'; };
    var order = (o.provinces || []).slice();
    var byId = {}; order.forEach(function (x) { byId[x.id] = x; });
    var out = [];
    out.push('<svg class="rg-svg" viewBox="' + vb.map(function (v) { return v.toFixed(1); }).join(' ') + '" role="img" aria-label="Feldzugkarte ' + esc(tgt) + '" xmlns="http://www.w3.org/2000/svg" style="--u:' + u.toFixed(3) + '">');
    // Schraffur in Bildschirmgröße wie auf der Weltkarte
    var taken0 = (o.provinces || []).filter(function (x) { return x.state === 'taken'; }).map(function (x) { return x.id; });
    out.push('<defs>' + commonDefs(homeColor, 'rg-', 1.25 * u) +
      '<clipPath id="rg-ownclip">' + nations().filter(function (n) { return n !== tgt && own(n); }).map(function (n) { return '<path d="' + outline(n) + '"/>'; }).join('') +
      p.NATIONS[tgt].provinces.filter(function (x) { return taken0.indexOf(x.id) >= 0; }).map(function (x) { return '<path d="' + x.path + '"/>'; }).join('') + '</clipPath>' +
      '<marker id="rg-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#f0d58a" stroke="#3a0c08" stroke-width="1"/></marker>' +
      '<marker id="rg-arrow-red" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#e04a36" stroke="#2a0805" stroke-width="1"/></marker>' +
      '<marker id="rg-arrow-dim" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#d9c9a0" opacity=".8"/></marker>' +
      '</defs>');
    out.push('<rect x="' + (vb[0] - 50) + '" y="' + (vb[1] - 50) + '" width="' + (vb[2] + 100) + '" height="' + (vb[3] + 100) + '" fill="url(#rg-sea)"/>');
    out.push('<rect x="' + (vb[0] - 50) + '" y="' + (vb[1] - 50) + '" width="' + (vb[2] + 100) + '" height="' + (vb[3] + 100) + '" fill="url(#rg-waves)" opacity=".45"/>');
    // Gitter in Weltkoordinaten (Planquadrate wie auf der Weltkarte)
    out.push('<g stroke="#c9b27a" stroke-width="1" vector-effect="non-scaling-stroke" opacity=".14" pointer-events="none">');
    for (var gx = Math.ceil(vb[0] / 25) * 25; gx < vb[0] + vb[2]; gx += 25) out.push('<line x1="' + gx + '" y1="' + vb[1] + '" x2="' + gx + '" y2="' + (vb[1] + vb[3]) + '" vector-effect="non-scaling-stroke"/>');
    for (var gy = Math.ceil(vb[1] / 25) * 25; gy < vb[1] + vb[3]; gy += 25) out.push('<line x1="' + vb[0] + '" y1="' + gy + '" x2="' + (vb[0] + vb[2]) + '" y2="' + gy + '" vector-effect="non-scaling-stroke"/>');
    out.push('</g>');
    out.push(coastLayer(0.6));
    // Umliegende Nationen und eigener Aufmarschraum
    out.push('<g class="rg-context" filter="url(#rg-shadow)">');
    nations().forEach(function (n) {
      if (n === tgt) return;
      var st = status[n] || 'locked';
      var fill = n === o.home || st === 'home' ? homeColor : st === 'conquered' ? 'url(#rg-hatch)' : (STYLE[n] || [0, '#666'])[1];
      var fo = own(n) ? '.95' : '.32';
      out.push('<path class="rg-nation' + (own(n) ? ' rg-own' : '') + '" data-rg-nation="' + esc(n) + '" d="' + outline(n) + '" fill="' + fill + '" fill-opacity="' + fo + '"/>');
    });
    if (o.home === 'Namar' || status.Namar === 'conquered') ISLANDS.forEach(function (d) { out.push('<path d="' + d + '" fill="' + homeColor + '"/>'); });
    out.push('</g>');
    // Zielnation: Provinzen
    var pv = p.NATIONS[tgt].provinces;
    out.push('<g class="rg-provs">');
    pv.forEach(function (x) {
      var s = (byId[x.id] || {}).state || 'enemy';
      var fill = s === 'taken' ? 'url(#rg-hatch)' : s === 'repelled' ? 'url(#rg-lost)' : (STYLE[tgt] || [0, '#666'])[1];
      var fo = s === 'enemy' ? ' fill-opacity=".78"' : '';
      out.push('<path class="rg-prov rg-' + s + (x.capital ? ' rg-cap' : '') + (o.selected === x.id ? ' rg-selected' : '') + '" data-prov="' + x.id + '" data-state="' + s + '" d="' + x.path + '" fill="' + fill + '"' + fo + '><title>' + esc(x.name + ' (' + x.city + ')') + '</title></path>');
    });
    out.push('</g>');
    // Gelände (Ziel kräftig, Umgebung schwach)
    out.push('<g class="rg-decor" pointer-events="none"><g opacity=".3">');
    nations().forEach(function (n) { if (n !== tgt) out.push(decorOf(n, 1)); });
    out.push('</g><g opacity=".62">' + decorOf(tgt, 1.1) + '</g></g>');
    out.push('<g fill="none" stroke-linecap="round" pointer-events="none"><g stroke="#1b2a34" stroke-width="5" opacity=".3">');
    RIVERS.forEach(function (d) { out.push('<path d="' + d + '"/>'); });
    out.push('</g><g stroke="#7fb0cc" stroke-width="2.4" opacity=".9">');
    RIVERS.forEach(function (d) { out.push('<path d="' + d + '"/>'); });
    out.push('</g></g>');
    // Provinzgrenzen, Staatsgrenzen, Frontlinie
    out.push('<g fill="none" pointer-events="none">');
    pv.forEach(function (x) { out.push('<path d="' + x.path + '" stroke="#f3ead6" stroke-width="1.3" stroke-dasharray="6 4" opacity=".55" vector-effect="non-scaling-stroke"/>'); });
    p.BORDERS.forEach(function (b) { out.push('<path d="' + b.d + '" stroke="#120d08" stroke-width="2.4" opacity=".9" vector-effect="non-scaling-stroke"/>'); });
    out.push('<path d="' + p.NATIONS[tgt].outline + '" stroke="#f0d58a" stroke-width="2.2" opacity=".85" vector-effect="non-scaling-stroke"/>');
    out.push('</g>');
    // Frontlinie: Rand der noch feindlichen Provinzen, soweit er an Eigenes grenzt (Heimat, eroberte Gebiete und Provinzen).
    // Die Linie liegt auf der Grenze; der Ausschnitt (clipPath) zeigt nur die Hälfte auf eigener Seite.
    var enemyP = pv.filter(function (x) { return taken0.indexOf(x.id) < 0; });
    if (enemyP.length) {
      out.push('<g class="rg-frontline" fill="none" clip-path="url(#rg-ownclip)" pointer-events="none">');
      enemyP.forEach(function (x) { out.push('<path class="rg-front" d="' + x.path + '" stroke="#3a0c08" stroke-width="14" opacity=".75" vector-effect="non-scaling-stroke"/>'); });
      enemyP.forEach(function (x) { out.push('<path d="' + x.path + '" stroke="#d8392b" stroke-width="7" vector-effect="non-scaling-stroke"/>'); });
      enemyP.forEach(function (x) { out.push('<path d="' + x.path + '" stroke="#f0d58a" stroke-width="1.6" stroke-dasharray="6 8" vector-effect="non-scaling-stroke"/>'); });
      out.push('</g>');
    }
    // Vormarschpfeile
    var chain = order.slice().sort(function (a, b) { return a.order - b.order; });
    var prov = function (id) { return pv.filter(function (x) { return x.id === id; })[0]; };
    var origins = o.start ? [o.start] : [];
    out.push('<g class="rg-arrows" fill="none" stroke-linecap="round" pointer-events="none">');
    chain.forEach(function (c) {
      var x = prov(c.id); if (!x) return;
      var q = x.center;
      // Vorstoß aus der nächstgelegenen bereits erreichten Stellung (Grenze oder frühere Provinz)
      var prev = null, pd = 1e18;
      origins.forEach(function (g) { var dd = Math.hypot(g[0] - q[0], g[1] - q[1]); if (dd < pd) { pd = dd; prev = g; } });
      if (prev) {
        var mx = (prev[0] + q[0]) / 2, my = (prev[1] + q[1]) / 2;
        var dx = q[0] - prev[0], dy = q[1] - prev[1], len = Math.hypot(dx, dy) || 1;
        var bend = 0.18 * len;
        var cx = mx - dy / len * bend, cy = my + dx / len * bend;
        var sh = Math.min(0.32, 4.5 * u / len);
        var ex = q[0] - dx * sh, ey = q[1] - dy * sh;
        var sx = prev[0] + dx * 0.08, sy = prev[1] + dy * 0.08;
        var d = 'M' + sx.toFixed(1) + ',' + sy.toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ',' + ey.toFixed(1);
        if (c.state === 'taken') out.push('<path class="rg-arrow rg-arrow-done" d="' + d + '" stroke="#f0d58a" stroke-width="' + (0.9 * u).toFixed(2) + '" opacity=".9" marker-end="url(#rg-arrow)"/>');
        else if (c.state === 'current') {
          out.push('<path d="' + d + '" stroke="#2a0805" stroke-width="' + (1.9 * u).toFixed(2) + '" opacity=".55"/>');
          out.push('<path class="rg-arrow rg-arrow-now" d="' + d + '" stroke="#e04a36" stroke-width="' + (1.15 * u).toFixed(2) + '" marker-end="url(#rg-arrow-red)"/>');
        } else if (c.state === 'repelled') out.push('<path class="rg-arrow rg-arrow-repelled" d="' + d + '" stroke="#c4483c" stroke-width="' + (0.8 * u).toFixed(2) + '" stroke-dasharray="' + (1.4 * u).toFixed(1) + ' ' + (1 * u).toFixed(1) + '" marker-end="url(#rg-arrow-red)"/>');
        else out.push('<path class="rg-arrow rg-arrow-next" d="' + d + '" stroke="#d9c9a0" stroke-width="' + (0.45 * u).toFixed(2) + '" stroke-dasharray="' + (1 * u).toFixed(1) + ' ' + (0.9 * u).toFixed(1) + '" opacity=".75" marker-end="url(#rg-arrow-dim)"/>');
      }
      origins.push(q);
    });
    out.push('</g>');
    // Beschriftung der Umgebung
    out.push('<g class="rg-ctxlabels" pointer-events="none">');
    var ctxBoxes = [];
    nations().forEach(function (n) {
      if (n === tgt) return;
      var c = REGIONS[n].center;
      var lb = bbox(outline(n));
      // Beschriftung in den sichtbaren Teil der Fläche ziehen
      var cfs = o.compact ? 1.6 : (o.fontScale || 1);
      var isOwn0 = own(n), half = Math.max(n.length * (isOwn0 ? 2.6 : 2.1) * u * cfs * 0.42, isOwn0 ? 13 * u * cfs : 0) + 1.5 * u;
      var x = Math.max(vb[0] + half, Math.min(vb[0] + vb[2] - half, c[0])), y = Math.max(vb[1] + 4 * u, Math.min(vb[1] + vb[3] - 4 * u, c[1]));
      if (y < vb[1] + 12 * u && (x - half < vb[0] + 37 * u || x + half > vb[0] + vb[2] - 15 * u)) y = vb[1] + 14 * u;
      if (y > vb[1] + vb[3] - 8 * u && x + half > vb[0] + vb[2] - 22 * u) x = vb[0] + vb[2] - 23 * u - half;
      if (x < lb[0] || x > lb[2] || y < lb[1] || y > lb[3]) return;
      if (!pointIn(parsePts(outline(n)), [x, y])) return;
      if (pointIn(parsePts(p.NATIONS[tgt].outline), [x, y])) return;
      var isOwn = own(n);
      var hh = (isOwn ? 5.4 : 2.6) * u * cfs;
      if (ctxBoxes.some(function (q) { return Math.abs(q[0] - x) < q[2] + half && Math.abs(q[1] - y) < (q[3] + hh) / 1.6; })) return;
      ctxBoxes.push([x, y, half, hh]);
      out.push('<text class="rg-ctx' + (isOwn ? ' rg-ctx-own' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + (isOwn ? 2.6 : 2.1) * u * cfs + '">' + esc(n.toUpperCase()) + '</text>');
      if (isOwn) out.push('<text class="rg-ctx-sub" x="' + x.toFixed(1) + '" y="' + (y + 2.6 * u * cfs).toFixed(1) + '" text-anchor="middle" font-size="' + 1.6 * u * cfs + '">' + (n === o.home ? '★ Heimat · Aufmarschraum' : '⚑ erobert · Aufmarschraum') + '</text>');
    });
    out.push('</g>');
    // Provinzbeschriftung: Textblöcke gegen Überlappung auseinanderschieben (Stadtpunkt bleibt, ggf. Führungslinie)
    var fsc = o.compact ? 1.9 : (o.fontScale || 1);
    var fsN = 1.5 * u * fsc, fsC = 1.3 * u * fsc, fsT = 1.2 * u * fsc;
    var blocks = pv.map(function (x) {
      var c = byId[x.id] || {}, s = c.state || 'enemy';
      var num = c.order != null ? (x.capital ? '★ ' : (c.order + 1) + '. ') : '';
      var name = num + x.name;
      var city = x.city === x.name ? (x.capital ? '' : '') : x.city;
      if (x.capital) city = x.city + (p.NATIONS[tgt].capital ? ' · Hauptstadt' : ' · Eidstätte');
      var tag = s === 'taken' ? '✔ erobert' : s === 'current' ? (x.capital ? '⚔ Entscheidungsschlacht' : '⚔ nächstes Gefecht') : s === 'repelled' ? '✕ Vorstoß abgewiesen' : '';
      var bw = Math.max(name.length * fsN * 0.56, city.length * fsC * 0.5, tag.length * fsT * 0.58) + 1.2 * u;
      var bh = ((tag ? 5.6 : 3.6) + (city ? 2 : 0)) * u * fsc;
      // Block unter dem Stadtpunkt beginnen (Name, Stadt, Zustand)
      return { x: x, s: s, name: name, city: city, tag: tag, w: bw, h: bh, cx: x.center[0], cy: x.center[1] + 1.9 * u * fsc + bh / 2 };
    });
    var dots = pv.map(function (x) { return x.center; });
    for (var it = 0; it < 80; it++) {
      var moved = false;
      for (var i = 0; i < blocks.length; i++) {
        var A = blocks[i];
        for (var j = i + 1; j < blocks.length; j++) {
          var B = blocks[j];
          var ox = (A.w + B.w) / 2 + 0.6 * u - Math.abs(A.cx - B.cx), oy = (A.h + B.h) / 2 + 0.4 * u - Math.abs(A.cy - B.cy);
          if (ox > 0 && oy > 0) {
            moved = true;
            if (oy < ox) { var sy = (A.cy <= B.cy ? -1 : 1) * oy / 2; A.cy += sy; B.cy -= sy; }
            else { var sx = (A.cx <= B.cx ? -1 : 1) * ox / 2; A.cx += sx; B.cx -= sx; }
          }
        }
        // fremde Stadtpunkte nicht verdecken
        dots.forEach(function (d, k) {
          if (pv[k] === A.x) return;
          var ox2 = A.w / 2 + 1.2 * u - Math.abs(A.cx - d[0]), oy2 = A.h / 2 + 1.2 * u - Math.abs(A.cy - d[1]);
          if (ox2 > 0 && oy2 > 0) { moved = true; if (oy2 < ox2) A.cy += (A.cy <= d[1] ? -1 : 1) * oy2; else A.cx += (A.cx <= d[0] ? -1 : 1) * ox2; }
        });
        // im Bild halten (Titel oben links und Windrose oben rechts frei)
        A.cx = Math.max(vb[0] + A.w / 2 + 1.5 * u, Math.min(vb[0] + vb[2] - A.w / 2 - 1.5 * u, A.cx));
        A.cy = Math.max(vb[1] + (o.compact ? 3 : 11) * u + A.h / 2, Math.min(vb[1] + vb[3] - A.h / 2 - 6 * u, A.cy));
      }
      if (!moved) break;
    }
    out.push('<g class="rg-labels" pointer-events="none">');
    blocks.forEach(function (B) {
      var x = B.x, cx = x.center[0], cy = x.center[1];
      var top = B.cy - B.h / 2;
      if (Math.hypot(B.cx - cx, top - cy) > 3.2 * u) out.push('<path d="M' + cx + ',' + cy + 'L' + B.cx.toFixed(1) + ',' + (top + 0.4 * u).toFixed(1) + '" stroke="#f3ead6" stroke-width="1" vector-effect="non-scaling-stroke" opacity=".7"/>');
      if (x.capital) {
        if (p.NATIONS[tgt].capital) out.push('<path class="rg-capstar" d="' + starPath(cx, cy, 2.1 * u) + '" fill="#f3d27a" stroke="#1a130b" stroke-width="' + (0.25 * u).toFixed(2) + '"/>');
        else out.push('<circle class="rg-capstar" cx="' + cx + '" cy="' + cy + '" r="' + 1.4 * u + '" fill="#1a130b" fill-opacity=".5" stroke="#f3d27a" stroke-width="' + (0.45 * u).toFixed(2) + '"/>');
      } else {
        out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (0.7 * u).toFixed(2) + '" fill="#f3ead6" stroke="#1a130b" stroke-width="' + (0.25 * u).toFixed(2) + '"/>');
      }
      var y = top + fsN * 0.95;
      out.push('<text class="rg-pname" x="' + B.cx.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + fsN.toFixed(2) + '">' + esc(B.name) + '</text>');
      if (B.city) y += fsC * 1.3;
      if (B.city) out.push('<text class="rg-city' + (x.capital ? ' rg-city-cap' : '') + '" x="' + B.cx.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + fsC.toFixed(2) + '">' + esc(B.city) + '</text>');
      if (B.tag) { y += fsT * 1.45; out.push('<text class="rg-tag rg-tag-' + B.s + '" x="' + B.cx.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + fsT.toFixed(2) + '">' + B.tag + '</text>'); }
      if (B.s === 'taken') out.push('<path d="M' + (cx + 1.4 * u).toFixed(1) + ',' + (cy - 0.4 * u).toFixed(1) + 'v-' + (3.4 * u).toFixed(1) + 'l' + (2.6 * u).toFixed(1) + ',' + (0.9 * u).toFixed(1) + 'l-' + (2.6 * u).toFixed(1) + ',' + (0.9 * u).toFixed(1) + '" fill="' + homeColor + '" stroke="#f0d58a" stroke-width="' + (0.25 * u).toFixed(2) + '"/>');
    });
    out.push('</g>');
    // Rahmen, Titel, Windrose, Maßstab (in Bildschirmeinheiten u)
    var x0 = vb[0], y0 = vb[1];
    out.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + vb[2] + '" height="' + vb[3] + '" filter="url(#rg-paper)" opacity=".16" pointer-events="none"/>');
    out.push('<g pointer-events="none"><rect x="' + (x0 + 0.4 * u) + '" y="' + (y0 + 0.4 * u) + '" width="' + (vb[2] - 0.8 * u) + '" height="' + (vb[3] - 0.8 * u) + '" fill="none" stroke="#5a4526" stroke-width="' + 0.8 * u + '"/>' +
      '<rect x="' + (x0 + 1.1 * u) + '" y="' + (y0 + 1.1 * u) + '" width="' + (vb[2] - 2.2 * u) + '" height="' + (vb[3] - 2.2 * u) + '" fill="none" stroke="#d9b45a" stroke-width="' + 0.18 * u + '"/></g>');
    if (!o.compact) out.push('<g class="rg-title" pointer-events="none"><rect x="' + (x0 + 2 * u) + '" y="' + (y0 + 2 * u) + '" width="' + 34 * u + '" height="' + 7.4 * u + '" rx="' + 0.6 * u + '" fill="#15110c" fill-opacity=".82" stroke="#d9b45a" stroke-width="' + 0.15 * u + '"/>' +
      '<text x="' + (x0 + 3.4 * u) + '" y="' + (y0 + 5.2 * u) + '" font-size="' + 2.2 * u + '" class="rg-ttl">FELDZUGKARTE ' + esc(tgt.toUpperCase()) + '</text>' +
      '<text x="' + (x0 + 3.4 * u) + '" y="' + (y0 + 8.0 * u) + '" font-size="' + 1.45 * u + '" class="rg-ttl2">' + esc((o.home || '') + ' greift an · 5 Provinzen · Ziel: ' + (p.NATIONS[tgt].capital || 'Eidtreffen Talbruck')) + '</text></g>');
    out.push(compass(x0 + vb[2] - 6.5 * u, y0 + 7.5 * u, u * 0.13));
    // Maßstab wie auf der Weltkarte (300 km = 120 Karteneinheiten, 1 Einheit = 2,5 km)
    var km = Math.max(25, Math.round(14 * u * 2.5 / 25) * 25);
    var kmLen = km / 2.5;
    out.push('<g class="wm-scale" pointer-events="none" transform="translate(' + (x0 + vb[2] - kmLen - 5 * u).toFixed(1) + ',' + (y0 + vb[3] - 3.4 * u).toFixed(1) + ')"><rect x="' + (-1.5 * u) + '" y="' + (-3.2 * u) + '" width="' + (kmLen + 3 * u) + '" height="' + 4.6 * u + '" rx="' + 0.4 * u + '" fill="#15110c" opacity=".6"/>' +
      '<rect width="' + kmLen / 2 + '" height="' + 0.6 * u + '" fill="#d9b45a"/><rect x="' + kmLen / 2 + '" width="' + kmLen / 2 + '" height="' + 0.6 * u + '" fill="#3a3428" stroke="#d9b45a" stroke-width="' + 0.1 * u + '"/>' +
      '<text y="' + (-0.8 * u) + '" font-size="' + 1.3 * u + '" class="rg-cmp">0</text><text x="' + kmLen + '" y="' + (-0.8 * u) + '" text-anchor="end" font-size="' + 1.3 * u + '" class="rg-cmp">' + km + ' km</text></g>');
    out.push('</svg>');
    return out.join('').replace(/<text class="(rg-[^"]*)"/g, '<text stroke-width="' + (0.34 * u).toFixed(2) + '" class="$1"');
  }
  function pointIn(P0, pt) {
    var c = false;
    for (var i = 0, j = P0.length - 1; i < P0.length; j = i++) {
      var a = P0[i], b = P0[j];
      if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  root.DCWorldMap = { color: color, VIEW: VIEW, REGIONS: REGIONS, STYLE: STYLE, nations: nations, neighbors: neighbors, distances: distances, svg: svg,
    regionSvg: regionSvg, outline: outline, provinces: provinces, border: border, bbox: bbox, parsePts: parsePts, pointIn: pointIn };
})(typeof window !== 'undefined' ? window : this);
