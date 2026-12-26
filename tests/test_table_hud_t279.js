/**
 * t279: aufgeräumter Tisch – Kopfleiste, Spielerplaketten, angedocktes Protokoll, Höhenraster.
 * Läuft über `npm test` von der Repo-Wurzel. Kein Browser (die Pixelprüfung macht `npm run layout-test`).
 */
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { setup } = require('./test_audio_actions');
const web = path.join(__dirname, '../Division_Command/web');
const html = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(web, 'css/table-hud.css'), 'utf8');
const sw = fs.readFileSync(path.join(web, 'sw.js'), 'utf8');

// table-hud.css muss als letztes allgemeines Stylesheet laden, damit die HUD-Regeln gelten.
// Danach darf nur mobile.css folgen, und nur wenn sie ausschließlich Media Queries enthält (Desktop unverändert).
const links = [...html.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map(m => m[1]);
const hudIdx = links.indexOf('css/table-hud.css');
assert(hudIdx >= 0, 'table-hud.css eingebunden');
const afterHud = links.slice(hudIdx + 1);
assert(afterHud.every((h) => h === 'css/mobile.css'), 'nach table-hud.css nur mobile.css erlaubt, gefunden: ' + afterHud.join(', '));
function cssOnlyMediaQueries(src) {
  const noComments = src.replace(/\/\*[\s\S]*?\*\//g, '');
  let i = 0, n = noComments.length;
  while (i < n) {
    while (i < n && /\s/.test(noComments[i])) i++;
    if (i >= n) return true;
    if (!noComments.startsWith('@media', i)) return false;
    const brace = noComments.indexOf('{', i);
    if (brace < 0) return false;
    let depth = 1, j = brace + 1;
    while (j < n && depth) {
      const ch = noComments[j++];
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
    if (depth) return false;
    i = j;
  }
  return true;
}
if (afterHud.includes('css/mobile.css')) {
  const mobileCss = fs.readFileSync(path.join(web, 'css/mobile.css'), 'utf8');
  assert(cssOnlyMediaQueries(mobileCss), 'mobile.css darf nur Media Queries enthalten (keine Desktop-Regeln außerhalb von @media)');
}
assert(sw.includes("'./css/table-hud.css'") && sw.includes("'divcmd-alpha49v'"), 'Offline-Cache alpha49a mit table-hud.css');
assert(html.includes('js/ui/app.js?v=alpha49a'));

// Musiktitel nicht mehr absolut über der Kopfleiste, Höhenraster mit allen sieben Zeilen
assert(/\.hud-scn \.nowplay \{[^}]*position: static !important/.test(css), 'Musiktitel im Fluss');
assert(/grid-template-rows: var\(--strip-h\) var\(--es-h\) var\(--ef-h\) var\(--nml-h\) var\(--mf-h\) var\(--ms-h\) var\(--bottom-h\)/.test(css), 'Höhenraster');
assert(/body:has\(#app \.table\) #dc-version \{ display: none !important; \}/.test(css), 'Versionsschild im Spiel aus');
assert(/body:not\(\.dc-cam\)/.test(css), '2.5D-Ansicht unberührt');

const h = setup('off'), { w, eng, click } = h, $ = s => w.document.querySelector(s);
w.dcRender();
// Kopfleiste: Logo | Mitte (Partie + Zug) | Plaketten
const top = $('#app .topbar');
assert(top.querySelector(':scope > h1') && top.querySelector(':scope > .hud-center #turnmeta') && top.querySelector('.hud-center #nowplay'), 'Kopfleiste dreiteilig');
assert(/Zug \d+ · am Zug: /.test($('#turnmeta').textContent));
assert($('#hud-scn').textContent.length > 3, 'Partiename gesetzt');
// Plaketten: Name, AP-Punkte, SP-Balken, Hand/Deck – Text bleibt lesbar für Tests/Tutorial
const st = eng.state;
[0, 1].forEach(i => {
  const el = $('#ap' + i), p = st.players[i];
  assert(el.classList.contains('pplate'));
  assert.equal(el.querySelector('.pp-name').textContent, p.name);
  assert(el.querySelectorAll('.pp-pip').length >= 5, 'AP-Punkte');
  assert.equal(el.querySelectorAll('.pp-pip.on').length, Math.min(8, p.ap), 'gefüllte AP-Punkte = AP');
  assert(el.querySelector('.pp-bar > i'), 'SP-Balken');
  assert(new RegExp(p.ap + ' AP').test(el.textContent) && /SP \d+\/\d+/.test(el.textContent) && /Hand \d+ · Deck \d+/.test(el.textContent));
  assert.equal(el.classList.contains('active'), st.active === i, 'aktiver Spieler markiert');
});
// t374: Gefechtsstand – eigene Plakette als Befehlspult neben der Hand, Gegner als Stabsplakette in seiner Leiste
assert.equal(w.document.querySelectorAll('#cmd-me .pplate.you').length, 1, 'genau eine eigene Plakette (Befehlspult)');
assert.equal(w.document.querySelectorAll('#cmd-foe .pplate:not(.you)').length, 1, 'Gegnerplakette in der Gegnerleiste');
assert($('#cmd-me').parentElement.id === 'hud-cmd' && $('#cmd-foe').parentElement.id === 'hud-cmd' && $('#hud-cmd').parentElement.classList.contains('topbar'), 'AP-Plaketten in der Kopfleiste');
assert.equal($('#cmd-me .pp-apn').textContent, String(st.players[w.dcViewer].ap), 'große AP-Zahl');
// Siegpunkt-Frontskala: eigene Seite, Ziel, Gegner; Orden je SP bis zum Ziel
const spf = $('#sp-front');
assert(spf && spf.parentElement.id === 'hud-cmd' && spf.parentElement.parentElement.classList.contains('topbar'), 'Frontskala in der Kopfleiste');
assert(spf.querySelector('.spf-side.me') && spf.querySelector('.spf-side.foe') && spf.querySelector('.spf-goal b'), 'Frontskala dreiteilig');
const need = Number(spf.querySelector('.spf-goal b').textContent);
assert.equal(spf.querySelectorAll('.spf-side.me .spf-m').length, Math.min(need, 10), 'Ordensplätze = Ziel');
assert.equal(spf.querySelectorAll('.spf-side.me .spf-m.on').length, Math.min(need, st.players[w.dcViewer].vp), 'eigene Orden = SP');
assert(/Siegpunkte: .* – Sieg bei \d+/.test(spf.title), 'Frontskala-Titel');
const tcss = css;
assert(/hud-token\.webp/.test(tcss) && /hud-medal\.webp/.test(tcss), 'Befehlsmarken- und Ordensgrafik');
['hud-token', 'hud-medal', 'hud-brass', 'hud-leather'].forEach((n) => {
  assert(sw.includes("'./assets/ui/" + n + ".webp'"), n + ' im Offline-Cache');
  assert(fs.statSync(path.join(web, 'assets/ui/' + n + '.webp')).size < 40000, n + ' kompakt');
});
// Zonenbeschriftung: Besitzer und Zone getrennt (flach nur Zone, 2.5D „Name — Zone“)
const lab = $('#enemy-front-label');
assert(lab.querySelector('.rl-who') && lab.querySelector('.rl-zone').textContent === 'Front' && / — Front$/.test(lab.title));
assert.equal($('#enemy-nml-label .rl-short').textContent, 'NML');
// Protokoll angedockt in der Befehlsspalte, nicht verschiebbar, weiter ein-/ausblendbar
const lw = $('#log-win');
assert(lw.classList.contains('docked') && lw.parentElement.classList.contains('table-side'), 'Protokoll in der Befehlsspalte');
const d0 = lw.classList.contains('off'); click('#btn-log'); assert.notEqual(lw.classList.contains('off'), d0); click('#btn-log');
// Hinweise landen nur noch in #hint, nicht in der Zonenbeschriftung
const before = $('#my-front-label').innerHTML;
w.dcRender();
assert.equal($('#my-front-label').innerHTML, before);
assert.equal(h.errors.filter(e => !/requestAnimationFrame/.test(String(e))).length, 0, h.errors.join('\n'));
console.log('PASS table hud t279: Kopfleiste dreiteilig, Befehlspult/Stabsplakette mit AP/SP/Hand, Frontskala, Protokoll angedockt, Höhenraster, Cache alpha49a');
