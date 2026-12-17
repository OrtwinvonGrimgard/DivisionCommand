#!/usr/bin/env node
/**
 * t378 (0.704) – Erzeugt web/js/data/provinces.js: verfeinerte Landesformen (Küsten und Grenzen mit
 * deterministischem Mittelpunkt-Versatz, gemeinsame Grenzen bleiben deckungsgleich), je Nation 5 Provinzen
 * (Voronoi-Zerlegung der Landesform, lückenlos, ohne Überlappung) mit Namen aus docs/nationen/LORE_NATIONEN.md,
 * Hauptstadt als letztem Gebiet, Geländesignaturen, gemeinsame Grenzlinien (Front) und Küstenlinien.
 * Aufruf von der Repo-Wurzel: node scripts/campaign/gen_provinces_t378.js
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const WEB = path.join(__dirname, '../../Division_Command/web');
const G = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(WEB, 'js/data/worldmap.js'), 'utf8'), G);
const MAP = G.window.DCWorldMap;

/* ---------- Provinzen je Nation (Lore: Regionen, Städte, Hauptstadt) ----------
 * [Name, Stadt, Gelände, Richtung (C/N/NE/E/SE/S/SW/W/NW), Hauptstadt?, Beschreibung]
 * Gelände: gebirge | huegel | wald | sumpf | steppe | acker | industrie | kueste | stadt */
const SPEC = {
  Steinmark: [
    ['Bundeskern', 'Steinburg', 'stadt', 'C', 1, 'Behörden und Gerichte. Hier liegen die Schlüssel.'],
    ['Seehafen-Küste', 'Seehafen', 'kueste', 'N', 0, 'Häfen und Lager an der Nordküste.'],
    ['Die Länder', 'Amtsbrück', 'huegel', 'W', 0, 'Eigene Parlamente, eigene Erinnerung an die Gründungskriege.'],
    ['Die Grenze', 'Grenzstein', 'wald', 'S', 0, 'Wo der Stab die Lage zuerst sieht.'],
    ['Das Hinterland', 'Feldwacht', 'acker', 'E', 0, 'Werkstätten und Höfe, die den Bund als fernes Recht kennen.']
  ],
  Eldran: [
    ['Kronland', 'Aurelien', 'stadt', 'C', 1, 'Um Aurelien. Hier ist die Dauer sichtbar.'],
    ['Die Flusslande', 'Brückenau', 'acker', 'N', 0, 'Höfe und Städte am Fluss, die den Staat als etwas erleben, das bleibt.'],
    ['Die Marken', 'Markenfels', 'huegel', 'E', 0, 'Ältere Grenzen. Stellungen, die gehalten werden, weil sie schon gehalten wurden.'],
    ['Die stillen Ämter', 'Lichthofen', 'wald', 'W', 0, 'Land ohne Garnison.'],
    ['Niederauer Senke', 'Niederau', 'sumpf', 'S', 0, 'Feuchte Niederung im Süden.']
  ],
  Rothain: [
    ['Die alte Mitte', 'Rothenburg', 'stadt', 'C', 1, 'Um Rothenburg. Ämter, Archive, die großen Werkstätten.'],
    ['Die Veteranenlande', 'Narbstadt', 'huegel', 'N', 0, 'Orte, aus denen überdurchschnittlich viele gedient haben.'],
    ['Die Werkmark', 'Werkrott', 'industrie', 'E', 0, 'Fertigung. Hier wird das Erbe zu Gerät.'],
    ['Die neuen Viertel', 'Neuhoff', 'acker', 'W', 0, 'Städte, die nach der Republik gewachsen sind.'],
    ['Flussrot-Niederung', 'Flussrot', 'wald', 'S', 0, 'Auwälder und Kolonnenwege am Fluss.']
  ],
  Averon: [
    ['Zentralkorridor', 'Novaris', 'stadt', 'C', 1, 'Die dichte Achse um die Netzstadt Novaris.'],
    ['Nordmark', 'Nordfall', 'wald', 'NE', 0, 'Kühler, dünner besiedelt, Energie und Forst.'],
    ['Westküste', 'Westhaven', 'kueste', 'W', 0, 'Häfen als Tore der Versorgung, nicht als Flotte.'],
    ['Südland', 'Arven', 'acker', 'S', 0, 'Jünger, landwirtschaftlich, ungeduldig.'],
    ['Lydoner Becken', 'Lydon', 'huegel', 'E', 0, 'Zweite Stadt der Achse, Knoten der Lager.']
  ],
  Orthea: [
    ['Institutsbogen', 'Asteron', 'stadt', 'C', 1, 'Um Asteron. Hier entsteht das Modell.'],
    ['Die Probenlande', 'Probenheim', 'acker', 'W', 0, 'Landstriche, die oft vermessen werden und das satt haben.'],
    ['Die Werkhöfe', 'Messau', 'industrie', 'E', 0, 'Bauen das Gerät der Messung.'],
    ['Die Abweichung', 'Randmess', 'steppe', 'N', 0, 'Regionen, deren Zahlen nie ganz zur Hauptstadt passen.'],
    ['Kliniktief', 'Kliniktief', 'sumpf', 'S', 0, 'Feuchtes Tiefland mit Kliniken und Messstationen.']
  ],
  Vesper: [
    ['Hauptstadtbezirk', 'Velis', 'stadt', 'C', 1, 'Das dichteste Spiel. Hier ist eine wahre Aussage schon ein Fehler.'],
    ['Die Ämterlande', 'Siegelstadt', 'huegel', 'N', 0, 'Behörden, die einander führen und einander lesen.'],
    ['Die stillen Häuser', 'Stillheim', 'wald', 'E', 0, 'Orte, an denen Menschen ruhiggestellt werden.'],
    ['Die Grenze', 'Grenzspiel', 'huegel', 'S', 0, 'Wo falsche Lagebilder zu echten Toten werden.'],
    ['Marktvel-Ebene', 'Marktvel', 'acker', 'W', 0, 'Märkte und Felder vor der Hauptstadt.']
  ],
  Karsk: [
    ['Zentralbezirk', 'Varkesh', 'industrie', 'C', 1, 'Varkesh. Hier wird die Zahl gemacht.'],
    ['Produktionsgürtel', 'Karsin', 'industrie', 'E', 0, 'Werke. Der Körper ist hier Schicht.'],
    ['Grenzsektoren', 'Grenzwerk', 'huegel', 'W', 0, 'Der Krieg als Dauerprüfung.'],
    ['Versorgungsprovinzen', 'Dravik', 'acker', 'N', 0, 'Essen, Grundmedizin, die niedrigen Zahlen.'],
    ['Sektor 7', 'Sektorstadt 7', 'steppe', 'S', 0, 'Rasterstadt am Rand der Werke.']
  ],
  Caldris: [
    ['Versorgungsring', 'Seren', 'stadt', 'C', 1, 'Um Seren. Hier ist das Schild dicht und sichtbar.'],
    ['Industriestädte', 'Werksstadt', 'industrie', 'N', 0, 'Arbeit, Wohnung und Leistung in einem Vertrag.'],
    ['Agrarprovinzen', 'Grünfeld', 'acker', 'E', 0, 'Staatliche Höfe, stabile Lieferungen, dichte Erfassung.'],
    ['Sicherheitsbezirk', 'Kontrollstadt', 'huegel', 'W', 0, 'Mehr Kontrolle, gleiche Leistung.'],
    ['Gesundheimer Wald', 'Gesundheim', 'wald', 'S', 0, 'Kurorte und Wälder an der Südgrenze.']
  ],
  Theryn: [
    ['Novagrad und die Werke', 'Novagrad', 'industrie', 'C', 1, 'Die Spitze und der Plan.'],
    ['Die Genossenschaften', 'Feldpflicht', 'steppe', 'N', 0, 'Land, das die Pflicht als Arbeit kennt.'],
    ['Die stillen Räte', 'Freiheim', 'acker', 'E', 0, 'Orte, in denen Elena Mirens Ton öfter gewinnt.'],
    ['Die heißen Häuser', 'Vossmark', 'huegel', 'S', 0, 'Orte, in denen Voss Gehör hat.'],
    ['Werknov', 'Werknov', 'industrie', 'W', 0, 'Werkstadt an der Westgrenze.']
  ],
  Vael: [
    ['Vaalen', 'Vaalen', 'stadt', 'C', 1, 'Die Entscheidung.'],
    ['Die Werkmark', 'Schichtheim', 'industrie', 'N', 0, 'Fertigung. Hier ist der Krieg ein Schichtplan.'],
    ['Die Vorzeigestädte', 'Blütestadt', 'acker', 'W', 0, 'Das Leben, das das Volk sehen soll.'],
    ['Die Entnahmefelder', 'Erzfall', 'steppe', 'E', 0, 'Rohstoff. Endlich, und in der Rede unerschöpflich genannt.'],
    ['Ringstadt-Küste', 'Ringstadt', 'kueste', 'S', 0, 'Häfen der Konzerne an der Südküste.']
  ],
  Sahr: [
    ['Sarun und der Korridor', 'Sarun', 'stadt', 'S', 1, 'Der dichteste Fluss, die Mündung, die Drehscheibe.'],
    ['Die Speicherstädte', 'Speich', 'acker', 'N', 0, 'Lager. Hier wird sichtbar, wenn nichts mehr weitergeht.'],
    ['Die Straßenlande', 'Knoten', 'steppe', 'E', 0, 'Dörfer am Weg. Sie leben vom Durchgang.'],
    ['Die abseits', 'Abseitsheim', 'steppe', 'W', 0, 'Orte abseits der Straße. Ärmer.'],
    ['Perlenauer Delta', 'Perlenau', 'sumpf', 'C', 0, 'Flussarme, Schilf und Furten vor der Mündung.']
  ],
  Namar: [
    ['Maris', 'Maris', 'stadt', 'C', 1, 'Der Ort, an dem die Häfen sprechen.'],
    ['Die Kais', 'Solkai', 'kueste', 'W', 0, 'Die anderen Häfen.'],
    ['Die Wege', 'Bahnstadt', 'acker', 'N', 0, 'Straßen und Bahnen zwischen den Häfen.'],
    ['Das Hinterland', 'Hintermark', 'wald', 'E', 0, 'Dunkel, ländlich, abhängig vom Kai.'],
    ['Kleinkai', 'Kleinkai', 'kueste', 'S', 0, 'Kleiner Hafen vor den Inseln.']
  ],
  Merovan: [
    ['Der Kern', 'Merovia', 'stadt', 'S', 1, 'Merovia und das Land dahinter. Lizenzen und Preise.'],
    ['Die fernen Häfen', 'Neuport', 'kueste', 'W', 0, 'Sie gehören dazu und leben von der nächsten Ladung.'],
    ['Port Meris', 'Port Meris', 'kueste', 'E', 0, 'Hafen an der Grenze zu Sahr.'],
    ['Das Land hinter dem Hafen', 'Südmark', 'acker', 'N', 0, 'Eine Unterbrechung kommt hier später und härter an.'],
    ['Kronenhof', 'Kronenhof', 'huegel', 'C', 0, 'Hügel und Handelshöfe im Landesinneren.']
  ],
  Dargan: [
    ['Kalden', 'Kalden', 'stadt', 'C', 1, 'Keine große Stadt. Sie ist der Sitz der Bücher.'],
    ['Die Auen', 'Auenheim', 'sumpf', 'S', 0, 'Fruchtbares Land in der Flussaue.'],
    ['Die Werke', 'Brunn', 'industrie', 'E', 0, 'Produktion mit einem Namen an der Tür.'],
    ['Die gleichen Städte', 'Mahr', 'acker', 'W', 0, 'Mehrere Städte ähnlicher Größe.'],
    ['Selmer Land', 'Selm', 'acker', 'N', 0, 'Höfe und Kontore im Norden.']
  ],
  Lyr: [
    ['Das Eidtal', 'Talbruck', 'gebirge', 'C', 1, 'Lyr hat keine Hauptstadt. Wer Talbruck hält, sprengt das Eidtreffen der Täler.'],
    ['Die Pässe', 'Passhaus', 'gebirge', 'N', 0, 'Wege, um die gestritten wird.'],
    ['Hochweide', 'Hochweide', 'gebirge', 'W', 0, 'Almen und Hochtäler.'],
    ['Die Hütten und Werke', 'Hüttental', 'gebirge', 'E', 0, 'Gehören dem Tal, in dem sie stehen.'],
    ['Die stummen Täler', 'Stilltal', 'gebirge', 'S', 0, 'Die, die Leser nicht eingelassen haben.']
  ],
  Ossaria: [
    ['Alte Kernstädte', 'Ossar', 'stadt', 'C', 1, 'Um Ossar. Hier ist die Erinnerung am dichtesten.'],
    ['Technologiebogen', 'Valeris', 'industrie', 'E', 0, 'Werkstätten des Schutzes.'],
    ['Westliche Ebenen', 'Marenfeld', 'steppe', 'W', 0, 'Leben, das die Rüstung selten sieht.'],
    ['Grenzland', 'Kareth', 'huegel', 'N', 0, 'Wo neue Namen entstehen, wenn der Schutz versagt.'],
    ['Eroner Küste', 'Eron', 'kueste', 'S', 0, 'Küste und Werften im Süden.']
  ]
};
/** Hauptstadt laut Lore (Lyr: kein Sitz). */
const CAPITAL = { Steinmark: 'Steinburg', Eldran: 'Aurelien', Rothain: 'Rothenburg', Averon: 'Novaris', Orthea: 'Asteron', Vesper: 'Velis',
  Karsk: 'Varkesh', Caldris: 'Seren', Theryn: 'Novagrad', Vael: 'Vaalen', Sahr: 'Sarun', Namar: 'Maris', Merovan: 'Merovia', Dargan: 'Kalden',
  Lyr: null, Ossaria: 'Ossar' };
const DIR = { C: [0, 0], N: [0, -1], NE: [0.7, -0.7], E: [1, 0], SE: [0.7, 0.7], S: [0, 1], SW: [-0.7, 0.7], W: [-1, 0], NW: [-0.7, -0.7] };

/* ---------- Geometrie ---------- */
const r1 = (v) => Math.round(v * 10) / 10;
const key = (p) => r1(p[0]) + ',' + r1(p[1]);
function parse(d) { return d.replace(/[MZ]/g, '').split('L').map((s) => s.split(',').map(Number)); }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function area(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function centroid(P) {
  let A = 0, x = 0, y = 0;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; const c = a[0] * b[1] - b[0] * a[1]; A += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }
  return [x / (3 * A), y / (3 * A)];
}
function inside(P, p) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1]; const L = dx * dx + dy * dy || 1;
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function edgeDist(P, p) { let m = 1e9; for (let i = 0; i < P.length; i++) m = Math.min(m, segDist(p, P[i], P[(i + 1) % P.length])); return m; }

// Kantenzählung: gemeinsame Kanten (zwei Gebiete) vs. Küste (ein Gebiet)
const coarse = {};
MAP.nations().forEach((n) => { coarse[n] = parse(MAP.REGIONS[n].path); });
const edgeUse = {};
MAP.nations().forEach((n) => { const P = coarse[n]; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; const k = [key(a), key(b)].sort().join('|'); (edgeUse[k] = edgeUse[k] || []).push(n); }); });
const refinedEdge = {};
function refine(a, b, coast) {
  const ka = key(a), kb = key(b);
  const fwd = ka < kb;
  const k = fwd ? ka + '|' + kb : kb + '|' + ka;
  if (!refinedEdge[k]) {
    const A = fwd ? a : b, B = fwd ? b : a;
    const rand = rng(hash(k));
    const amp = coast ? 0.2 : 0.13, minSeg = coast ? 4.5 : 6;
    const out = [];
    (function sub(p, q, depth) {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < minSeg || depth > 7) return;
      const nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len;
      const off = (rand() * 2 - 1) * amp * len;
      const m = [(p[0] + q[0]) / 2 + nx * off, (p[1] + q[1]) / 2 + ny * off];
      sub(p, m, depth + 1); out.push(m); sub(m, q, depth + 1);
    })(A, B, 0);
    refinedEdge[k] = out;
  }
  const pts = refinedEdge[k].map((p) => [r1(p[0]), r1(p[1])]);
  return fwd ? pts : pts.slice().reverse();
}
const outline = {}, coastLines = {}, borders = {};
MAP.nations().forEach((n) => {
  const P = coarse[n], out = [];
  const coast = [];
  let run = null;
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length];
    const k = [key(a), key(b)].sort().join('|');
    const isCoast = edgeUse[k].length === 1;
    const mid = refine(a, b, isCoast);
    out.push([r1(a[0]), r1(a[1])]); mid.forEach((p) => out.push(p));
    const seg = [[r1(a[0]), r1(a[1])]].concat(mid, [[r1(b[0]), r1(b[1])]]);
    if (isCoast) { if (run) seg.slice(1).forEach((p) => run.push(p)); else { run = seg; coast.push(run); } }
    else {
      run = null;
      const other = edgeUse[k].filter((m) => m !== n)[0];
      if (n < other) { const bk = n + '|' + other; (borders[bk] = borders[bk] || []).push(seg); }
    }
  });
  outline[n] = out;
  coastLines[n] = coast;
});
function pathOf(P) { return 'M' + P.map((p) => r1(p[0]) + ',' + r1(p[1])).join('L') + 'Z'; }
function lineOf(P) { return 'M' + P.map((p) => r1(p[0]) + ',' + r1(p[1])).join('L'); }
/** Halbebene: behält Punkte, die näher an s als an t liegen (Sutherland–Hodgman). */
function clip(P, s, t) {
  const m = [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2], d = [t[0] - s[0], t[1] - s[1]];
  const f = (p) => (p[0] - m[0]) * d[0] + (p[1] - m[1]) * d[1];
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t0 = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0]); }
  }
  return out;
}
function dedupe(P) { const o = []; P.forEach((p) => { const q = [r1(p[0]), r1(p[1])]; const l = o[o.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) o.push(q); }); if (o.length > 1 && o[0][0] === o[o.length - 1][0] && o[0][1] === o[o.length - 1][1]) o.pop(); return o; }
function permutations(a) { if (a.length <= 1) return [a]; const r = []; a.forEach((x, i) => permutations(a.slice(0, i).concat(a.slice(i + 1))).forEach((p) => r.push([x].concat(p)))); return r; }

const NATIONS = {};
MAP.nations().forEach((n) => {
  const P = outline[n];
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const pts = [];
  for (let x = bb[0]; x <= bb[2]; x += 2.5) for (let y = bb[1]; y <= bb[3]; y += 2.5) if (inside(P, [x, y])) pts.push([x, y]);
  const cen = centroid(P);
  // k-means (5) mit Startpunkten aus Richtungen der Spezifikation
  const spec = SPEC[n];
  const rad = Math.sqrt(Math.abs(area(P)) / Math.PI);
  let seeds = spec.map((s) => { const d = DIR[s[3]]; const want = [cen[0] + d[0] * rad * 0.7, cen[1] + d[1] * rad * 0.7]; let best = pts[0], bd = 1e9; pts.forEach((p) => { const q = Math.hypot(p[0] - want[0], p[1] - want[1]); if (q < bd) { bd = q; best = p; } }); return best.slice(); });
  for (let it = 0; it < 60; it++) {
    const acc = seeds.map(() => [0, 0, 0]);
    pts.forEach((p) => { let bi = 0, bd = 1e9; seeds.forEach((s, i) => { const q = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2; if (q < bd) { bd = q; bi = i; } }); acc[bi][0] += p[0]; acc[bi][1] += p[1]; acc[bi][2]++; });
    seeds = seeds.map((s, i) => acc[i][2] ? [acc[i][0] / acc[i][2], acc[i][1] / acc[i][2]] : s);
  }
  // Zuordnung Name ↔ Zelle (Richtung), beste Permutation
  const wants = spec.map((s) => { const d = DIR[s[3]]; return [cen[0] + d[0] * rad * 0.7, cen[1] + d[1] * rad * 0.7]; });
  let bestPerm = null, bestCost = 1e18;
  permutations([0, 1, 2, 3, 4]).forEach((perm) => { const c = perm.reduce((s, cell, i) => s + Math.hypot(seeds[cell][0] - wants[i][0], seeds[cell][1] - wants[i][1]) ** 2, 0); if (c < bestCost) { bestCost = c; bestPerm = perm; } });
  const cells = seeds.map((s, i) => { let C = P.slice(); seeds.forEach((t, j) => { if (j !== i) C = clip(C, s, t); }); return dedupe(C); });
  const provinces = spec.map((s, i) => {
    const cell = cells[bestPerm[i]];
    const c = centroid(cell);
    // Stadtpunkt: Innenpunkt nahe dem Schwerpunkt mit Abstand zum Rand
    let city = c, cd = 1e9;
    pts.forEach((p) => { if (!inside(cell, p)) return; const e = edgeDist(cell, p); if (e < 9) return; const q = Math.hypot(p[0] - c[0], p[1] - c[1]); if (q < cd) { cd = q; city = p; } });
    return { id: n.toLowerCase() + '_' + (i + 1), name: s[0], city: s[1], terrain: s[2], capital: !!s[4], desc: s[5], path: pathOf(cell),
      center: [r1(city[0]), r1(city[1])], area: Math.round(Math.abs(area(cell))) };
  });
  // Geländesignaturen: gejittertes Raster, Abstand zu Rand und Beschriftung
  const decor = [];
  const rand = rng(hash('decor:' + n));
  const step = Math.max(7, Math.min(13, Math.sqrt(Math.abs(area(P))) / 11));
  const exW = Math.min(22, step * 1.6), exH = Math.min(12, step * 0.9);
  for (let x = bb[0] + 4; x <= bb[2]; x += step) for (let y = bb[1] + 4; y <= bb[3]; y += step) {
    const p = [x + (rand() - 0.5) * 7, y + (rand() - 0.5) * 7];
    if (!inside(P, p)) continue;
    const pv = provinces.find((pr) => inside(parse(pr.path), p));
    if (!pv) continue;
    if (edgeDist(parse(pv.path), p) < Math.min(5, step * 0.4)) continue;
    if (Math.abs(p[0] - pv.center[0]) < exW && Math.abs(p[1] - pv.center[1]) < exH) continue;
    let t = pv.terrain;
    if (t === 'stadt') t = rand() < 0.5 ? 'acker' : 'stadt';
    if (t === 'kueste') t = rand() < 0.5 ? 'acker' : 'kueste';
    if (rand() < 0.15) continue;
    decor.push([t, r1(p[0]), r1(p[1])]);
  }
  const capP = provinces.find((p) => p.capital);
  NATIONS[n] = { capital: CAPITAL[n], capitalAt: capP.center, outline: pathOf(P), coast: coastLines[n].map(lineOf), provinces, decor, area: Math.round(Math.abs(area(P))) };
});
const BORDERS = Object.keys(borders).sort().map((k) => { const [a, b] = k.split('|'); return { a, b, d: borders[k].map(lineOf).join('') }; });

const TERRAIN = { gebirge: 'Gebirge und Pässe', huegel: 'Hügelland', wald: 'Wald', sumpf: 'Niederung und Sumpf', steppe: 'Steppe und offene Ebene',
  acker: 'Ackerland', industrie: 'Industrierevier', kueste: 'Küste und Häfen', stadt: 'Städtischer Kernraum' };
const out = '/**\n * t378 (0.704) – Provinzen und verfeinerte Kartografie der Kampagne. ERZEUGT von scripts/campaign/gen_provinces_t378.js\n' +
  ' * (nicht von Hand ändern). Je Nation: verfeinerte Landesform (outline), Küstenlinien (coast), 5 Provinzen nach der Lore\n' +
  ' * (docs/nationen/LORE_NATIONEN.md; die Hauptstadt-Provinz ist das letzte Gebiet eines Feldzugs), Geländesignaturen (decor).\n' +
  ' * BORDERS: gemeinsame Grenzlinien (für die Frontlinie). Im Browser window.DCProvinces.\n */\n' +
  '(function (root) {\n  \'use strict\';\n  root.DCProvinces = ' + JSON.stringify({ PER_NATION: 5, TERRAIN, NATIONS, BORDERS }) + ';\n})(typeof window !== \'undefined\' ? window : this);\n';
fs.writeFileSync(path.join(WEB, 'js/data/provinces.js'), out);
// Kurzbericht
let worst = 0;
MAP.nations().forEach((n) => { const s = NATIONS[n].provinces.reduce((a, p) => a + p.area, 0); worst = Math.max(worst, Math.abs(s - NATIONS[n].area) / NATIONS[n].area);
  console.log(n.padEnd(10), NATIONS[n].provinces.map((p) => p.name.slice(0, 14) + ':' + Math.round(100 * p.area / NATIONS[n].area) + '%').join('  '), 'decor', NATIONS[n].decor.length); });
console.log('provinces.js', out.length, 'Bytes; größte Flächenabweichung', (worst * 100).toFixed(2) + '%');
