#!/usr/bin/env node
/**
 * t367 – Offline-Cache (Version 0.688): Jede per <script>, <link>, <img>, <video> in index.html oder per import in den JS-Dateien geladene
 * Datei und jedes in CSS referenzierte Bild muss im Vorab-Cache (ASSETS) von web/sw.js stehen; alle Einträge
 * müssen auf der Platte existieren (sonst scheitert das Vorab-Cachen). Hintergrund t367: assets/icon-512.png
 * stand in ASSETS, fehlte aber; cache.addAll brach ab, der Service Worker wurde nie aktiv, offline lief nichts.
 * Aufruf von der Repo-Wurzel: node tests/test_sw_assets_t367.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');
const WEB = path.join(__dirname, '..', 'Division_Command', 'web');
const sw = fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8');
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');

function listOf(name) {
  const m = sw.match(new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\];'));
  assert.ok(m, name + ' in sw.js');
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}
const assets = listOf('ASSETS');
const thumbs = listOf('THUMBS');
const set = new Set(assets.concat(thumbs));
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };

ok(/const CACHE = 'divcmd-alpha49k'/.test(sw), 'Cache-Name divcmd-alpha49k');
ok(/keys\.filter\(k => KEEP\.indexOf\(k\) < 0\)/.test(sw) && /caches\.delete/.test(sw), 'alte Caches werden beim activate gelöscht');
ok(!/cache\.addAll/.test(sw), 'kein addAll (eine fehlende Datei darf nicht die ganze Installation verhindern)');
ok(/ignoreSearch: true/.test(sw), 'Cache-Treffer ohne Rücksicht auf ?v=');
// t373 (0.698): Installation nur App-Hülle, Kleinbilder im Hintergrund, Audio/Video/Range ohne Service Worker
ok(/ASSETS\.map\(u =>/.test(sw) && !/ASSETS\.concat\(THUMBS\)/.test(sw), 'Installation lädt nur ASSETS, nicht die 1.746 Kleinbilder');
ok(/'dc-warm'/.test(sw) && /'dc-warm'/.test(html), 'Kleinbilder werden per dc-warm im Hintergrund geladen');
ok(/request\.headers\.has\('range'\)/.test(sw) && /function isMedia/.test(sw), 'Range-Anfragen und Medien gehen am Service Worker vorbei');
ok(/const KEEP = \[CACHE, THUMB_CACHE, CARD_CACHE\]/.test(sw), 'versionsfeste Caches für Kleinbilder und Kartenbilder');

// Alle Vorab-Einträge existieren
const missingDisk = assets.concat(thumbs).filter((a) => a !== './' && !fs.existsSync(path.join(WEB, a.slice(2))));
ok(missingDisk.length === 0, 'Vorab-Einträge ohne Datei: ' + missingDisk.join(', '));
ok(new Set(assets).size === assets.length, 'keine doppelten ASSETS');

// index.html: script/link/img/video/source/audio
const refs = [];
for (const m of html.matchAll(/<(script|link|img|video|source|audio)\b[^>]*?\s(?:src|href|poster)="([^"]+)"/g)) {
  const u = m[2];
  if (/^(https?:|data:|blob:|#)/.test(u) || u.includes("'")) continue; // extern oder per JS zusammengesetzt
  refs.push('./' + decodeURIComponent(u.split('?')[0].split('#')[0]));
}
const scripts = refs.filter((r) => r.endsWith('.js'));
ok(scripts.length >= 40, 'Skripte in index.html: ' + scripts.length);
const missingRefs = [...new Set(refs)].filter((r) => !set.has(r));
// Titelvideo (6 MB) und Menümusik werden bewusst nicht vorab gecacht.
// Bewusst nicht vorab gecacht: Titelvideo (6 MB) und Menümusik (26 MB WAV).
const OPTIONAL = new Set(['./assets/title-back.mp4', './assets/audio/menue/Division Command (Remastered).wav']);
const miss = missingRefs.filter((r) => !OPTIONAL.has(r));
ok(miss.length === 0, 'In index.html geladen, aber nicht im Offline-Cache: ' + miss.join(', '));

// CSS: url(...)
const cssMiss = [];
for (const f of fs.readdirSync(path.join(WEB, 'css')).filter((x) => x.endsWith('.css'))) {
  const css = fs.readFileSync(path.join(WEB, 'css', f), 'utf8');
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) {
    const u = m[1].trim().replace(/^["']|["']$/g, '');
    if (/^(data:|https?:)/.test(u)) continue;
    const rel = './' + path.posix.normalize(path.posix.join('css', u.split('?')[0].split('#')[0]));
    if (!set.has(rel)) cssMiss.push(f + ': ' + rel);
  }
}
ok(cssMiss.length === 0, 'In CSS referenziert, aber nicht im Offline-Cache: ' + cssMiss.join(', '));

// ES-Modul-Importe (import … from './x.js' bzw. import('./x.js')) in allen ausgelieferten JS-Dateien
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out); else if (e.name.endsWith('.js')) out.push(f);
  }
  return out;
}
const impMiss = [];
for (const file of walk(path.join(WEB, 'js'), []).concat([path.join(WEB, 'sw.js')])) {
  const src = fs.readFileSync(file, 'utf8');
  const specs = [];
  // Modul-Spezifizierer: import ./x.js, import ... from ./x.js, export ... from ./x.js, import(./x.js)
  const reImp = /(?:^|[^\w$.])(?:import|export)\b\s*(?:\(\s*)?(?:[^;'"]*?\bfrom\s*)?(['"])(\.{1,2}\/[^'"]+)\1/g;
  for (const m of src.matchAll(reImp)) specs.push(m[2]);
  for (const spec of specs) {
    const dir = path.posix.relative(WEB, path.dirname(file)).split(path.sep).join('/');
    const rel = './' + path.posix.normalize(path.posix.join(dir, spec.split('?')[0]));
    if (!set.has(rel)) impMiss.push(path.relative(WEB, file) + ' -> ' + rel);
  }
}
ok(impMiss.length === 0, 'Per import geladen, aber nicht im Offline-Cache: ' + impMiss.join(', '));

// Roguelite ausdrücklich
ok(set.has('./js/data/roguelite.js') && set.has('./js/data/campaign.js') && set.has('./js/data/worldmap.js') && set.has('./js/ui/campaign-ui.js'), 'Kampagnen-Module im Offline-Cache');
ok(set.has('./js/ui/library.js'), 'library.js (Kartendarstellung) im Offline-Cache');

// Kleinbilder aller Karten für den Offline-Ersatz
const diskThumbs = fs.readdirSync(path.join(WEB, 'assets/cards/faces-v2-thumb')).filter((f) => f.endsWith('.webp'));
ok(thumbs.length === diskThumbs.length && thumbs.length > 1700, 'Kleinbilder: ' + thumbs.length + ' / Platte ' + diskThumbs.length);

// manifest.json: Icons existieren
const man = JSON.parse(fs.readFileSync(path.join(WEB, 'manifest.json'), 'utf8'));
const badIcons = (man.icons || []).filter((i) => !fs.existsSync(path.join(WEB, i.src)));
ok(badIcons.length === 0, 'manifest-Icons fehlen: ' + badIcons.map((i) => i.src).join(', '));

console.log('test_sw_assets_t367: ' + checks + ' Prüfungen OK (' + assets.length + ' ASSETS, ' + thumbs.length + ' Kleinbilder)');
