/** Ambiente-Test: Einschläge nie im Spielfeld, eigener Zufallsgenerator, Budget je Qualitätsstufe. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const A = require(path.join(__dirname, '..', 'Division_Command', 'web', 'js', 'ui', 'table-3d-ambience.js'));

let checks = 0;
function ok(c, m) { assert.ok(c, m); checks++; }

const rng = A.mulberry32(12345);
const placed = [];
for (let i = 0; i < 5000; i++) {
  const p = A.pickImpactPoint(rng, placed.slice(-3));
  ok(!A.isInsidePlayArea(p.x, p.z, 0.4), 'Einschlag im Spielfeld: ' + JSON.stringify(p));
  ok(Math.abs(p.x) <= 16.5 && p.z >= -12.5 && p.z <= 12.0, 'Einschlag außerhalb der Umgebung');
  placed.push(p);
}
// Kartenpads aus dem Standardlayout liegen innerhalb der Sperrzone
const pads = [];
for (let c = 0; c < 9; c++) { pads.push([-4.8 + c * 1.2, -4.28], [-4.8 + c * 1.2, 3.48]); }
[6.08, -6.08].forEach((x) => [-3.45, -2.0, 2.0, 3.45].forEach((z) => pads.push([x, z])));
pads.forEach(([x, z]) => ok(A.isInsidePlayArea(x, z), 'Pad nicht in Sperrzone ' + x + ',' + z));

// Abstände: high 6–22 s, medium 11–33 s, low keine
for (let i = 0; i < 500; i++) {
  const h = A.nextImpactDelay(rng, 'high'), m = A.nextImpactDelay(rng, 'medium');
  ok(h >= 6 && h <= 22, 'high delay');
  ok(m >= 11 && m <= 33, 'medium delay');
}
ok(A.nextImpactDelay(rng, 'low') === Infinity, 'low ohne Einschläge');

// Eigener RNG: Modul nutzt weder Math.random des Spiels noch den Seed-RNG der Szene
const src = fs.readFileSync(path.join(__dirname, '..', 'Division_Command', 'web', 'js', 'ui', 'table-3d-ambience.js'), 'utf8');
ok(!/currentConfig\.seed|opts\.seed/.test(src), 'Ambience darf den Spiel-Seed nicht verwenden');
const scene = fs.readFileSync(path.join(__dirname, '..', 'Division_Command', 'web', 'js', 'ui', 'table-3d-scene.js'), 'utf8');
ok(/DCTable3DAmbience\.create/.test(scene), 'Ambience in Szene eingebunden');
ok(!/ambience[\s\S]{0,400}seed: currentConfig/.test(scene), 'Kein Spiel-Seed an Ambience');
const r1 = A.mulberry32(7), r2 = A.mulberry32(7), r3 = A.mulberry32(8);
ok(r1() === r2() && A.mulberry32(7)() !== r3(), 'lokaler RNG');

console.log('test_table_3d_ambience: ' + checks + ' Prüfungen grün');
