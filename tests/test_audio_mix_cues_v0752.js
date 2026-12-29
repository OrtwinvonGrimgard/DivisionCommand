/**
 * v0.752: Audio-Mix (Musik -2 dB, Soundeffekte +2 dB) und Klangfolge
 * Einheit auswählen (Vorbereitung) -> Angriff klicken (Laden) -> gültiges Ziel wählen (Feuer + Einschlag).
 * Läuft über npm test von der Repo-Wurzel. Keine Produktlogik.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { setup } = require('./test_audio_actions.js');
const WEB = path.join(__dirname, '../Division_Command/web');
let checks = 0;
const ok = (c, m) => { assert(c, m); checks++; };
const near = (a, b) => Math.abs(a - b) < 1e-6;

// ---------- Mix ----------
function mixFixture() {
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
  const w = dom.window, media = [], gestures = [];
  w.localStorage.setItem('dc_settings', JSON.stringify({ vol: '55', sfxVol: '55', music: '1' }));
  const native = w.document.addEventListener.bind(w.document);
  w.document.addEventListener = (type, fn, opts) => { if (type === 'pointerdown') gestures.push(fn); native(type, fn, opts); };
  w.Audio = function (src) { const a = { src, paused: false, ended: false, play() { return Promise.resolve(); }, load() {}, addEventListener() {}, pause() { this.paused = true; } }; media.push(a); return a; };
  w.HTMLMediaElement.prototype.canPlayType = () => 'probably';
  const load = f => w.eval(fs.readFileSync(path.join(WEB, f), 'utf8'));
  load('js/data/audio-data.js'); load('js/ui/audio-feedback.js'); load('js/ui/audio-options.js');
  gestures.forEach(fn => fn({ isTrusted: true }));
  const input = (id, val) => { const el = w.document.getElementById(id); el.value = String(val); el.dispatchEvent(new w.Event('input', { bubbles: true })); };
  return { w, media, input, dom };
}
{
  const { w, media, input, dom } = mixFixture();
  const MB = w.DCAudio.musicBase, SB = w.DCAudio.sfxBase;
  ok(near(20 * Math.log10(MB), -2) || Math.abs(20 * Math.log10(MB) + 2) < 0.01, 'Musik-Grundpegel -2 dB');
  ok(Math.abs(20 * Math.log10(SB) - 2) < 0.01, 'SFX-Grundpegel +2 dB');
  // Gespeicherte Regler 55/55: Grundpegel wirkt trotzdem.
  w.DCAudio.refreshVolumes();
  ok(near(w.document.getElementById('bgm').volume, 0.55 * MB), 'gespeicherte Musiklautstärke 55 % wird um 2 dB gesenkt');
  for (const v of [10, 30, 55, 70]) {
    input('opt-sfx', v); w.DCAudio.playSfx('ui-click', { gain: 1 });
    ok(near(media.at(-1).volume, Math.min(1, v / 100 * SB)), 'SFX ' + v + ' % um 2 dB angehoben');
    input('opt-vol', v); w.DCAudio.refreshVolumes();
    ok(near(w.document.getElementById('bgm').volume, v / 100 * MB), 'Musik ' + v + ' % um 2 dB gesenkt');
  }
  input('opt-sfx', 100); w.DCAudio.playSfx('attack', { gain: 1.05 });
  ok(media.at(-1).volume <= 1 && media.at(-1).volume === 1, 'SFX bei 100 % höchstens 1 (kein Clipping)');
  input('opt-vol', 100); w.DCAudio.refreshVolumes();
  ok(w.document.getElementById('bgm').volume <= 1, 'Musik nie über 1');
  input('opt-sfx', 0); const n = media.length; w.DCAudio.playSfx('attack');
  ok(media.length === n, 'SFX 0 % bleibt stumm');
  input('opt-vol', 0); w.DCAudio.refreshVolumes();
  ok(w.document.getElementById('bgm').volume === 0, 'Musik 0 % bleibt stumm');
  // Regler selbst bleiben unverändert gespeichert (kein Umschreiben der Nutzerwerte).
  const saved = JSON.parse(w.localStorage.getItem('dc_settings'));
  ok(saved.vol === '0' && saved.sfxVol === '0', 'Reglerwerte unverändert gespeichert');
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  ok(/bgm\.volume = Math\.max\(0, Math\.min\(1, Number\(volEl\.value\) \/ 100\)\) \* \(\(window\.DCAudio && DCAudio\.musicBase\) \|\| 0\.7943\)/.test(html), 'applyAudio nutzt Musik-Grundpegel');
}

// ---------- Klangfolge ----------
function ids(w) { return (w.__DC_SFX_LOG || []).map(x => x.id); }
function board(tagA, enemies, enemyTag = 'infanterie') {
  const h = setup('on'); const { w, eng } = h;
  const cards = w.DC_CATALOG.cards;
  const pick = (tag) => cards.find(c => c.typ === 'Einheit' && (c.tags || []).map(t => String(t).toLowerCase()).includes(tag) && !(c.effects || []).length);
  const u = eng.instFromId(pick(tagA).id, 0); u.summonedTurn = -99; eng.player(0).front.C[1] = u;
  const foe = [];
  for (let i = 0; i < enemies; i++) { const e = eng.instFromId(pick(enemyTag).id, 1); e.summonedTurn = -99; eng.player(1).front.C[i] = e; foe.push(e); }
  eng.player(0).ap = 10; w.dcRender();
  w.__DC_SFX_LOG = [];
  const timers = [];
  w.setTimeout = (fn, ms) => { timers.push([fn, ms]); return timers.length; };
  const flush = (all) => { const t = timers.splice(0); t.forEach(([fn, ms]) => { if (!all && ms !== 280) { timers.push([fn, ms]); return; } try { fn(); } catch (e) {} }); };
  const flushAll = () => { for (let k = 0; k < 8 && timers.length; k++) { const t = timers.splice(0); t.forEach(([fn]) => { try { fn(); } catch (e) {} }); } };
  return { h, w, eng, u, foe, flush, flushAll };
}
{
  const b = board('panzer', 3);
  const { w, eng, u } = b;
  const slot = w.document.querySelector('#my-front [data-uid="' + u.uid + '"]');
  slot.click();
  ok(ids(w).includes('prep-panzer'), 'Panzer auswählen: prep-panzer (fährt auf)');
  ok(!ids(w).some(id => /^attack|^load/.test(id)), 'Auswahl spielt kein Laden/Feuer');
  const n1 = ids(w).filter(id => id === 'prep-panzer').length;
  slot.click(); // zweiter Klick des Doppelklicks kurz danach
  ok(ids(w).filter(id => id === 'prep-panzer').length === n1, 'Doppelklick spielt Vorbereitung nicht doppelt');
  b.flush();
  const atk = w.document.getElementById('ac-atk');
  ok(atk, 'Aktionsmenü mit Angriff');
  atk.click();
  ok(ids(w).includes('load-panzer'), 'Angriff klicken: load-panzer (Verschluss laden)');
  ok(!ids(w).some(id => /^attack-panzer/.test(id)), 'vor der Zielwahl kein Feuer');
  ok(eng.state.pending && eng.state.pending.kind === 'attack-target', 'Zielwahl offen');
  const before = ids(w).length;
  w.document.querySelector('#my-front [data-uid="' + u.uid + '"]').click(); // ungültiges Ziel
  ok(!ids(w).slice(before).some(id => /^attack-panzer/.test(id)), 'ungültiges Ziel: kein Feuer');
  ok(eng.state.pending && eng.state.pending.kind === 'attack-target', 'ungültiges Ziel lässt Zielwahl offen');
  w.dcRender();
  ok(!ids(w).slice(before).some(id => /^(attack-panzer|prep-|load-)/.test(id)), 'Neuzeichnen spielt keine Hinweise');
  const tgt = w.document.querySelector('#enemy-front [data-uid="' + b.foe[0].uid + '"]');
  tgt.click();
  b.flushAll(); // v0.754: Abschuss und Antwort folgen bei der Kampfauflösung
  const fire = ids(w).filter(id => /^fire-panzer/.test(id));
  ok(fire.length === 1, 'gültiges Ziel: Feuer + Einschlag genau einmal (' + fire.join(',') + ')');
  b.flush();
  ok(ids(w).filter(id => /^fire-panzer/.test(id)).length === 1, 'auch nach Zeitablauf kein zweites Feuer');
  ok(ids(w).some(id => /^(hit-|death-|deflect-)/.test(id)), 'Antwort der getroffenen Einheit nach dem Abschuss ' + JSON.stringify(ids(w)));
  ok(b.h.errors.length === 0, 'keine Handler-Fehler');
}
{
  // Infanterie, nur ein Ziel: Angriff wird sofort ausgeführt -> Laden, dann Feuer einmal.
  const b = board('infanterie', 1);
  const { w, u } = b;
  w.document.querySelector('#my-front [data-uid="' + u.uid + '"]').click();
  ok(ids(w).includes('prep-infanterie'), 'Infanterie auswählen: prep-infanterie');
  b.flush();
  w.document.getElementById('ac-atk').click();
  b.flushAll();
  const l = ids(w);
  ok(l.includes('load-infanterie'), 'Infanterie Angriff: load-infanterie (durchladen)');
  ok(l.filter(id => /^fire-infanterie/.test(id)).length >= 1, 'ein Ziel: Abschuss ' + JSON.stringify(l));
  ok(l.some(id => /^(hit-|death-|deflect-)/.test(id)), 'ein Ziel: Antwort der getroffenen Einheit');
  ok(!l.some(id => /^attack/.test(id)), 'kein alter Angriffsklang mit eingebautem Einschlag');
}
{
  // Typzuordnung
  const b = board('panzer', 1);
  const cb = b.w.DCAudio.cueBucket;
  ok(cb({ tags: ['panzer'] }) === 'panzer' && cb({ tags: ['artillerie', 'fahrzeug'] }) === 'artillerie' && cb({ tags: ['luft'] }) === 'luft' && cb({ tags: ['infanterie'] }) === 'infanterie' && cb({ tags: ['aufklaerung'] }) === 'aufklaerung' && cb({ tags: ['elite'] }) === 'elite', 'Einheitentypen zugeordnet');
}
// Dateien vorhanden
for (const t of ['panzer', 'fahrzeug', 'infanterie', 'artillerie', 'luft', 'aufklaerung', 'elite', 'unterstuetzung']) {
  ok(fs.existsSync(path.join(WEB, 'assets/sfx/prep-' + t + '.mp3')) && fs.existsSync(path.join(WEB, 'assets/sfx/ogg/prep-' + t + '.ogg')), 'prep-' + t);
}
for (const t of ['infanterie', 'aufklaerung', 'elite', 'fahrzeug', 'panzer', 'artillerie', 'luft']) {
  ok(fs.existsSync(path.join(WEB, 'assets/sfx/load-' + t + '.mp3')) && fs.existsSync(path.join(WEB, 'assets/sfx/ogg/load-' + t + '.ogg')), 'load-' + t);
}
console.log('PASS audio mix & unit cues v0.752: ' + checks + ' Prüfungen bestanden');
