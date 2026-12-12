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

  /**
   * SVG der Karte. status[n] ∈ home | conquered | lost | attackable | locked; opts.home, opts.target, opts.selected,
   * opts.homeColor, opts.badges[n] (Text, z. B. Rang-Kürzel), opts.losses[n] (Zahl).
   * @returns {string}
   */
  /** Kartenfarbe einer Nation. */
  function color(n) { return (STYLE[n] || [0, '#9a3b34'])[1]; }
  function svg(status, opts) {
    opts = opts || {};
    var homeColor = (STYLE[opts.home] || [0, '#9a3b34'])[1];
    var o = [];
    o.push('<svg class="wm-svg" viewBox="0 0 ' + VIEW.w + ' ' + VIEW.h + '" role="img" aria-label="Weltkarte der Kampagne" xmlns="http://www.w3.org/2000/svg">');
    o.push('<defs>' +
      '<radialGradient id="wm-sea" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#2b3d4a"/><stop offset="1" stop-color="#141e26"/></radialGradient>' +
      '<pattern id="wm-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="' + homeColor + '"/><line x1="0" y1="0" x2="0" y2="12" stroke="#f0d58a" stroke-width="3" opacity=".7"/></pattern>' +
      '<pattern id="wm-lost" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="9" height="9" fill="#4a2a26"/><line x1="0" y1="0" x2="0" y2="9" stroke="#c4483c" stroke-width="2.4" opacity=".8"/></pattern>' +
      '</defs>');
    o.push('<rect class="wm-sea" width="' + VIEW.w + '" height="' + VIEW.h + '" fill="url(#wm-sea)"/>');
    // Wellenlinien im Meer
    o.push('<g class="wm-waves" stroke="#3d5566" stroke-width="1" fill="none" opacity=".5">' +
      '<path d="M20,40 q15,-6 30,0 t30,0"/><path d="M900,600 q15,-6 30,0 t30,0"/><path d="M40,610 q15,-6 30,0 t30,0"/><path d="M930,40 q15,-6 30,0 t30,0"/></g>');
    // Küstensaum (unter den Gebieten)
    o.push('<g class="wm-coast" fill="none" stroke="#7fa3b5" stroke-width="7" stroke-linejoin="round" opacity=".35">');
    nations().forEach(function (n) { o.push('<path d="' + REGIONS[n].path + '"/>'); });
    ISLANDS.forEach(function (d) { o.push('<path d="' + d + '"/>'); });
    o.push('</g>');
    // Gebiete
    o.push('<g class="wm-regions">');
    nations().forEach(function (n) {
      var st = status[n] || 'locked';
      var fill = st === 'home' ? homeColor : st === 'conquered' ? 'url(#wm-hatch)' : st === 'lost' ? 'url(#wm-lost)' : (STYLE[n] || [0, '#666'])[1];
      var cls = 'wm-region wm-' + st + (n === opts.target ? ' wm-target' : '') + (n === opts.selected ? ' wm-selected' : '');
      var fo = st === 'locked' ? ' fill-opacity=".38"' : st === 'attackable' ? ' fill-opacity=".8"' : '';
      o.push('<path class="' + cls + '" data-nation="' + esc(n) + '" data-status="' + st + '" d="' + REGIONS[n].path + '" fill="' + fill + '"' + fo + '><title>' + esc(n) + '</title></path>');
    });
    if (status.Namar || opts.home === 'Namar') {
      var ist = status.Namar || 'locked';
      var ifill = ist === 'home' ? homeColor : ist === 'conquered' ? 'url(#wm-hatch)' : ist === 'lost' ? 'url(#wm-lost)' : STYLE.Namar[1];
      ISLANDS.forEach(function (d) { o.push('<path class="wm-island wm-' + ist + '" data-nation="Namar" d="' + d + '" fill="' + ifill + '"/>'); });
    }
    o.push('</g>');
    // Dekor: Flüsse und Gebirge
    o.push('<g class="wm-rivers" fill="none" stroke="#6fa0c0" stroke-width="2.4" stroke-linecap="round" opacity=".75" pointer-events="none">');
    RIVERS.forEach(function (d) { o.push('<path d="' + d + '"/>'); });
    o.push('</g><g class="wm-mountains" fill="#d8d0bc" stroke="#3a3428" stroke-width="1" opacity=".7" pointer-events="none">');
    MOUNTAINS.forEach(function (m) { o.push('<path d="M' + (m[0] - 10) + ',' + (m[1] + 8) + ' L' + m[0] + ',' + (m[1] - 9) + ' L' + (m[0] + 10) + ',' + (m[1] + 8) + ' Z"/>'); });
    o.push('</g>');
    // Beschriftung, Abzeichen
    o.push('<g class="wm-labels" pointer-events="none">');
    nations().forEach(function (n) {
      var c = REGIONS[n].center, st = status[n] || 'locked';
      o.push('<text class="wm-name wm-name-' + st + '" x="' + c[0] + '" y="' + c[1] + '" text-anchor="middle">' + esc(n) + '</text>');
      var sub = st === 'home' ? '★ Heimat' : st === 'conquered' ? '⚑ ' + ((opts.badges && opts.badges[n]) || 'erobert') : st === 'lost' ? '✕ abgewiesen' + ((opts.losses && opts.losses[n]) ? ' ×' + opts.losses[n] : '') : st === 'attackable' ? '⚔ angreifbar' : '';
      if (sub) o.push('<text class="wm-sub wm-sub-' + st + '" x="' + c[0] + '" y="' + (c[1] + 22) + '" text-anchor="middle">' + esc(sub) + '</text>');
      if (n === opts.target) o.push('<text class="wm-target-mark" x="' + c[0] + '" y="' + (c[1] - 27) + '" text-anchor="middle">⚔ Feldzug</text>');
    });
    o.push('</g>');
    // Kompassrose und Maßstab
    o.push('<g class="wm-compass" transform="translate(948,96)" pointer-events="none"><circle r="30" fill="#1b252d" stroke="#b9a271" stroke-width="1.5"/>' +
      '<path d="M0,-26 L6,0 L0,26 L-6,0 Z" fill="#d9b45a"/><path d="M-26,0 L0,5 L26,0 L0,-5 Z" fill="#8a7a55"/>' +
      '<text y="-33" text-anchor="middle" class="wm-cmp">N</text></g>');
    o.push('<g class="wm-scale" transform="translate(800,618)" pointer-events="none"><rect width="60" height="5" fill="#d9b45a"/><rect x="60" width="60" height="5" fill="#3a3428" stroke="#d9b45a" stroke-width="1"/>' +
      '<text x="0" y="-5" class="wm-cmp">0</text><text x="120" y="-5" text-anchor="end" class="wm-cmp">300 km</text></g>');
    o.push('</svg>');
    return o.join('');
  }

  root.DCWorldMap = { color: color, VIEW: VIEW, REGIONS: REGIONS, STYLE: STYLE, nations: nations, neighbors: neighbors, distances: distances, svg: svg };
})(typeof window !== 'undefined' ? window : this);
