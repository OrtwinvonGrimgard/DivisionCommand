/**
 * t389 – Effekt-Token: Katalog, Bildmarken, Vorderseiten, Offline-Cache und Tisch-Anbindung.
 * Aufruf von der Repo-Wurzel: node tests/test_nml_tokens_t389.js
 */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { setup } = require('./test_audio_actions');
const h = setup('off'), { w, eng, add } = h;
const WEB = path.join(__dirname, '..', 'Division_Command', 'web');
const sw = fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8');
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };
const GROUND = ['minenfeld', 'stacheldraht', 'panzersperre', 'krater'], AIR = ['nebel', 'giftgas', 'leuchtmunition'];
const ALL = GROUND.concat(AIR, ['scheinmine', 'gasschutz', 'luftlandung']).map((k) => 'dc_tok_' + k);

const tokens = w.DC_CATALOG.cards.filter((c) => c.typ === 'Token');
ok(tokens.map((c) => c.id).sort().join() === ALL.slice().sort().join(), 'zehn Effekt-Token');
for (const c of tokens) {
  ok(c.image && c.art_status !== 'platzhalter', 'Bildpfad ' + c.id);
  const png = fs.readFileSync(path.join(WEB, 'assets/cards', c.image));
  ok(png.slice(1, 4).toString() === 'PNG', 'PNG ' + c.id);
  ok(sw.includes("'./assets/cards/" + c.image + "'"), 'Offline-Cache ' + c.id);
  const face = w.DC_CARD_FACES[c.id];
  ok(face && fs.existsSync(path.join(WEB, 'assets/cards', face.file)) && fs.existsSync(path.join(WEB, 'assets/cards', face.thumb)), 'Vorderseite ' + c.id);
  ok(face.art.src === 'assets/cards/' + c.image, 'Tischmotiv ' + c.id);
}

const front = (pid, id, row) => { const u = eng.instFromId(id, pid); eng.player(pid).front.L[row] = u; return u; };
const lay = (pid, row, type, over) => {
  const def = eng.byId['dc_tok_' + type];
  return eng.placeNml(eng.player(pid), 'L', row, def.layer, eng._makeNmlToken(def.id, 1 - pid, over));
};
const inf = 'dc_nml_pionierzug';
const cell = (tok) => w.document.querySelector('.nml-row [data-uid="' + tok.uid + '"]');
const src = (el, sel) => { const img = el.querySelector(sel); return img && img.getAttribute('src'); };

// Jedes Wirkmittel zeigt sein Bild im Niemandsland
for (const type of GROUND.concat(AIR)) {
  front(0, inf, 0);
  const tok = lay(0, 0, type);
  tok.facedown = false;
  w.dcRender();
  const el = cell(tok);
  ok(el, 'Feld ' + type);
  ok(src(el, 'img.nml-token') === 'assets/cards/' + eng.byId['dc_tok_' + type].image, 'Marke ' + type);
  eng.clearNml(eng.player(0), 'L', 0, eng.byId['dc_tok_' + type].layer);
}

// Scheinmine: der Leger sieht die Attrappe, der Gegner nur VERDECKT ohne Hinweis
{
  front(1, inf, 1);
  const tok = lay(1, 1, 'minenfeld', { decoy: true });
  tok.facedown = true; tok.flags.decoy = true; tok.flags.by = 0;
  w.dcRender();
  ok(src(cell(tok), 'img.nml-token') === 'assets/cards/tokens/SCHEINMINE.png', 'eigene Attrappe');
  tok.flags.by = 1;
  w.dcRender();
  const el = cell(tok);
  ok(!el.querySelector('img') && !/SCHEINMINE|Scheinmine/i.test(el.outerHTML), 'fremde Attrappe bleibt verdeckt');
  eng.clearNml(eng.player(1), 'L', 1, 'ground');
}

// Statusmarken an Einheiten
{
  const para = front(0, 'dc_nml_fallschirmjaeger', 1);
  const gas = front(0, 'dc_nml_gasschutztrupp', 2);
  w.dcRender();
  const badge = (u) => Array.from(w.document.querySelectorAll('#my-front [data-uid="' + u.uid + '"] img.fx-token'), (i) => i.getAttribute('src'));
  ok(badge(para).join() === 'assets/cards/tokens/LUFTLANDUNG.png', 'Marke Luftlandung');
  ok(badge(gas).join() === 'assets/cards/tokens/GASSCHUTZ.png', 'Marke Gasschutz');
}

console.log('PASS nml tokens t389: ' + checks + ' Prüfungen');
h.dom.window.close();
