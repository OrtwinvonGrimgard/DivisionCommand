#!/usr/bin/env node
/**
 * v0.748: Profilansicht (Offiziersakte) in zwei Zuständen.
 *  - Charakterwahl (#scr-setup bzw. weiterer Offizier) zeigt die Porträt-Auswahl.
 *  - Nach der Charakterwahl ist das Porträt festgelegt: Auswahl ausgeblendet und gesperrt, Charakterbildschirm mit
 *    gewähltem Porträt, Statistiken und ausgestellten Orden/Spangen.
 *  - „Charakter löschen“ bzw. gelöschte Daten führen zurück zur Charakterwahl.
 *  - Gespeicherte Offiziere in dc_users ohne Merkmal gelten als festgelegt.
 * Aufruf von der Repo-Wurzel: node tests/test_profile_dossier_v0748.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const WEB = path.join(__dirname, '..', 'Division_Command', 'web');
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };

function boot(store) {
  const vc = new VirtualConsole();
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', virtualConsole: vc, pretendToBeVisual: true });
  const w = dom.window;
  w.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  w.HTMLMediaElement.prototype.pause = function () {};
  w.matchMedia = function (q) { return { matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }; };
  w.HTMLCanvasElement.prototype.getContext = function () { return null; };
  Object.keys(store || {}).forEach((k) => w.localStorage.setItem(k, store[k]));
  // Skripte in Dokumentreihenfolge ausführen (externe und eingebettete).
  const re = /<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    const code = m[1] ? fs.readFileSync(path.join(WEB, m[1].split('?')[0]), 'utf8') : m[2];
    if (m[1] && !fs.existsSync(path.join(WEB, m[1].split('?')[0]))) continue;
    try { w.eval(code); } catch (e) { /* Medien/Canvas fehlen in jsdom; die Menülogik läuft weiter */ }
  }
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  return w;
}
const $ = (w, id) => w.document.getElementById(id);
const users = (w) => JSON.parse(w.localStorage.getItem('dc_users') || '[]');
const visible = (w, el) => !!el && w.getComputedStyle(el).display !== 'none';
const TUT = JSON.stringify({ v: 1, how: 'done' });
const PICKS = ['user-nations', 'user-faces', 'user-uniforms', 'user-hats', 'user-scars'];

function galleryShown(w) {
  const scr = $(w, 'scr-user');
  return !scr.classList.contains('dossier-locked') && PICKS.every((id) => $(w, id).children.length > 0);
}
function galleryHidden(w) {
  const scr = $(w, 'scr-user');
  return scr.classList.contains('dossier-locked') && scr.getAttribute('data-dossier') === 'akte' &&
    PICKS.every((id) => $(w, id).children.length === 0);
}

// Einbindung
ok(html.includes('js/ui/profile-dossier.js'), 'profile-dossier.js eingebunden');
ok(html.indexOf('window.DCKitBridge') > 0 && html.indexOf('<script src="js/ui/profile-dossier.js') > html.indexOf('window.DCKitBridge'), 'Dossier lädt nach der Brücke');
ok(fs.readFileSync(path.join(WEB, 'sw.js'), 'utf8').includes("'./js/ui/profile-dossier.js'"), 'Offline-Cache enthält profile-dossier.js');

// 1. Erststart: Charakterwahl mit allen Bildern
let w = boot({ dc_tutorial_done: TUT });
ok(w.DCKitBridge && w.DCProfile, 'Brücke und DCProfile vorhanden');
w.DCKitBridge.paintKit('setup'); w.DCKitBridge.show('scr-setup');
ok(['setup-nations', 'setup-faces', 'setup-uniforms', 'setup-hats'].every((id) => $(w, id).children.length > 0), 'Charakterwahl zeigt die Porträt-Auswahl');
$(w, 'setup-name').value = 'Kolm, Test';
$(w, 'setup-ok').click();
let list = users(w);
ok(list.length === 1 && list[0].avatarLocked === true, 'Charakterwahl legt den Offizier festgelegt an');
const chosen = JSON.stringify([list[0].portrait, list[0].nation, list[0].person, list[0].uniform, list[0].hat, list[0].facing]);

// 2. Charakterbildschirm: Galerie weg, Porträt, Statistiken, Auszeichnungen
w.dcShowScreen('scr-user');
w.DCProfile.apply();
ok(galleryHidden(w), 'Nach der Charakterwahl ist die Porträt-Auswahl ausgeblendet und geleert');
ok($(w, 'scr-user').querySelector('.char-preview #user-preview'), 'Gewähltes Porträt steht im Charakterbildschirm');
ok($(w, 'user-dossier-id') && /Kolm, Test/.test($(w, 'user-dossier-id').textContent), 'Name im Kopf der Offiziersakte');
ok($(w, 'user-delete') && /Charakter löschen/.test($(w, 'user-delete').textContent), 'Knopf „Charakter löschen“ vorhanden');
const stats = $(w, 'profile-stats');
ok(stats && /Statistiken/.test(stats.textContent), 'Statistikblock vorhanden');
ok(stats.querySelectorAll('.ps-cell').length >= 12, 'Statistikblock mit allen Kennzahlen');
['played', 'wins', 'losses', 'quote', 'vpWins', 'generalstabWins', 'campaignWins', 'nations', 'doctrines', 'nml', 'flank', 'awards'].forEach((k) => {
  ok(stats.querySelector('[data-stat="' + k + '"]'), 'Kennzahl ' + k);
});
ok(stats.nextElementSibling && stats.nextElementSibling.id === 'aw-section', 'Statistiken stehen vor den Auszeichnungen');
const aw = $(w, 'aw-section');
ok(aw && aw.querySelectorAll('.aw-group[data-kind="orden"] .aw-tile').length === 6 && aw.querySelectorAll('.aw-group[data-kind="spange"] .aw-tile').length === 6, 'Orden und Spangen ausgestellt (je 6)');
ok(/Ausgestellte Auszeichnungen/.test(aw.textContent), 'Überschrift „Ausgestellte Auszeichnungen“');

// 3. Festgelegter Charakter kann das Porträt nicht ändern
const draftBefore = JSON.stringify(w.DCKitBridge.draft.user);
w.DCKitBridge.draft.user.nation = 'vael';
w.DCKitBridge.draft.user.person = 'w1';
$(w, 'user-rename').value = 'Kolm, Neu';
$(w, 'user-save').click();
list = users(w);
const after = JSON.stringify([list[0].portrait, list[0].nation, list[0].person, list[0].uniform, list[0].hat, list[0].facing]);
ok(after === chosen, 'Speichern im festgelegten Zustand ändert das Porträt nicht');
ok(list[0].name === 'Kolm, Neu', 'Name bleibt änderbar');
ok(galleryHidden(w), 'Auswahl bleibt nach dem Speichern ausgeblendet');
void draftBefore;

// 4. Weiterer Offizier: Charakterwahl, dann festlegen
$(w, 'user-new').value = 'Zweiter';
$(w, 'user-add').click();
ok(users(w).length === 1, '„Anlegen“ speichert noch keinen Offizier vor der Wahl');
ok(w.DCProfile.mode() === 'wahl' && galleryShown(w), 'Weiterer Offizier beginnt in der Charakterwahl mit allen Bildern');
ok(!$(w, 'profile-stats') || $(w, 'scr-user').classList.contains('dossier-create'), 'Charakterwahl zeigt nicht die Akte des anderen Offiziers');
$(w, 'user-save').click();
list = users(w);
ok(list.length === 2 && list[1].name === 'Zweiter' && list[1].avatarLocked === true, '„Charakter festlegen“ speichert den neuen Offizier festgelegt');
ok(galleryHidden(w), 'Nach dem Festlegen wieder Charakterbildschirm ohne Auswahl');

// 5. Charakter löschen → anderer Offizier bleibt; letzter → Charakterwahl
w.DCProfile.openDeleteDialog();
ok($(w, 'dc-char-delete') && $(w, 'dc-char-delete').querySelector('.dc-char-cancel'), 'Löschen fragt vorher nach');
$(w, 'dc-char-delete').querySelector('.dc-char-go').click();
list = users(w);
ok(list.length === 1 && list[0].name === 'Kolm, Neu', 'Gelöscht wird nur der aktive Charakter');
ok(galleryHidden(w), 'Verbleibender Offizier bleibt festgelegt');
w.DCProfile.deleteCharacter();
ok(users(w).length === 0 && !w.localStorage.getItem('dc_users'), 'Letzter Charakter gelöscht');
ok($(w, 'scr-setup').classList.contains('on'), 'Nach dem Löschen wieder die Charakterwahl');
ok($(w, 'setup-faces').children.length > 0 && $(w, 'setup-nations').children.length > 0, 'Charakterwahl zeigt wieder alle Porträts');

// 6. Bestehende gespeicherte Offiziere (ohne Merkmal) laden direkt in den festgelegten Charakterbildschirm
w = boot({
  dc_tutorial_done: TUT,
  dc_users: JSON.stringify([{ id: 'u1', name: 'Rekrut, Test', face: 'f01', uniform: 'kampf', hat: 'none', rank: 'Fhr', facing: 'left',
    auszeichnungen: { played: 7, wins: 4, vpWins: 2, generalstabWins: 1, campaignWins: 0, nations: ['vael'], doctrines: ['a', 'b'], nml: 3, flank: 2, awards: {} } }]),
  dc_user_active: 'u1'
});
w.dcShowScreen('scr-user');
w.DCProfile.apply();
ok(galleryHidden(w), 'Bestehender Offizier ist festgelegt, Auswahl ausgeblendet');
const sv = (k) => $(w, 'profile-stats').querySelector('[data-stat="' + k + '"] .ps-val').textContent.trim();
ok(sv('played') === '7' && sv('wins') === '4' && sv('losses') === '3', 'Statistik: Gefechte, Siege, Niederlagen aus dem Profil (' + [sv('played'), sv('wins'), sv('losses')] + ')');
ok(sv('quote') === '57 %', 'Statistik: Siegquote ' + sv('quote'));
ok(sv('vpWins') === '2' && sv('generalstabWins') === '1' && sv('nml') === '3' && sv('flank') === '2', 'Statistik: SP-, Generalstab-, Niemandsland- und Flankenwerte');
ok(sv('nations') === '1' && sv('doctrines') === '2', 'Statistik: Nationen und Doktrinen');
ok(/\/ 12$/.test(sv('awards')), 'Statistik: verliehene Auszeichnungen ' + sv('awards'));
ok($(w, 'aw-section').querySelectorAll('.aw-tile').length === 12, 'Auszeichnungen im bestehenden Profil ausgestellt');

// 7. Daten gelöscht (Spielstand zurücksetzen) → Erststart mit Charakterwahl
w.DCReset.wipeStorage();
ok(!w.localStorage.getItem('dc_users'), 'Zurücksetzen löscht die Offiziersakten');

console.log('PASS profile dossier v0.748: ' + checks + ' Prüfungen');
process.exit(0);
