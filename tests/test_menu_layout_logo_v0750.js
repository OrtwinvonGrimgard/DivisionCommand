#!/usr/bin/env node
/**
 * v0.750: Bildschirmbreite Menü- und Optionsfenster sowie bündiges Titelbildschirm-Logo.
 * Prüft die CSS-Regeln in Division_Command/web/css/ui-screens.css und die HTML-Struktur in index.html.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CSS_PATH = path.join(ROOT, 'Division_Command', 'web', 'css', 'ui-screens.css');
const HTML_PATH = path.join(ROOT, 'Division_Command', 'web', 'index.html');

const css = fs.readFileSync(CSS_PATH, 'utf8');
const html = fs.readFileSync(HTML_PATH, 'utf8');

let checks = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}

// 1. Titelbildschirm-Logo teilt sich die Breite mit dem Knopf-Panel (#menu-panel)
ok(css.includes('--title-menu-w:'), 'Gemeinsame Breiten-Variable --title-menu-w für Titel-Logo und Knopf-Panel');
ok(
  /#title-root:has\(#scr-title\.on\)\s*>\s*\.title-brand\s*\{[\s\S]*?width:\s*var\(--title-menu-w\)\s*!important;[\s\S]*?max-width:\s*var\(--title-menu-w\)\s*!important;[\s\S]*?padding:\s*0\s+var\(--sp-4\)\s*!important;[\s\S]*?align-items:\s*center\s*!important;/.test(css),
  'title-brand übernimmt exakt --title-menu-w, Innenabstand der Knöpfe und zentrierte Ausrichtung'
);
ok(
  /#title-root:has\(#scr-title\.on\)\s*#menu-panel\s*\{[\s\S]*?box-sizing:\s*border-box\s*!important;[\s\S]*?width:\s*var\(--title-menu-w\)\s*!important;/.test(css),
  '#menu-panel nutzt border-box und exakt --title-menu-w'
);
ok(
  /#title-root:has\(#scr-title\.on\)\s*>\s*\.title-brand\s+\.title-logo\s*\{[\s\S]*?max-width:\s*100%\s*!important;[\s\S]*?object-fit:\s*contain\s*!important;/.test(css),
  'title-logo passt sich ohne Überstand ein (max-width: 100%, object-fit: contain)'
);
ok(
  !/#title-root:has\(#scr-title\.on\)\s*>\s*\.title-brand\s*\{[\s\S]*?width:\s*min\(640px,\s*36vw/.test(css),
  'Alte breitere Logo-Regel (36vw) ist entfernt'
);

// 2. Menü- und Optionsfenster orientieren sich an der Bildschirmbreite statt an 760/620/520 px
ok(
  /\.screen\.on:not\(#scr-library\):not\(#scr-hilfe\)\s*\{\s*width:\s*min\(1280px,\s*94vw\)\s*!important;/.test(css),
  'Arbeitsseiten-Panels verbreitert auf min(1280px, 94vw)'
);
ok(!css.includes('width: min(760px, 94vw)'), 'Schmale 760px-Begrenzung der Menüfenster ist entfernt');
ok(
  /#bot-modal\s+\.modal\.bot-dlg\s*\{[\s\S]*?width:\s*min\(920px,\s*94vw\)\s*!important;[\s\S]*?max-width:\s*none\s*!important;/.test(css),
  'Bot-Dialog auf min(920px, 94vw) verbreitert und ohne 420px-Deckel'
);
ok(
  /#ingame-opts#ingame-opts\s*>\s*\.modal\s*\{[\s\S]*?width:\s*min\(1120px,\s*94vw\)\s*!important;/.test(css),
  'Optionen in der Partie auf min(1120px, 94vw) verbreitert'
);
ok(
  /\.playtest-overlay\s+\.playtest-modal\s*\{[\s\S]*?width:\s*min\(1040px,\s*94vw\)\s*!important;/.test(css),
  'Playtest-Dialog auf min(1040px, 94vw) verbreitert'
);
ok(
  /#scr-setup\.on,[\s\S]*?#scr-user\.screen\.on\s*\{[\s\S]*?width:\s*min\(1320px,\s*94vw\)\s*!important;/.test(css),
  'Offiziersakte und Benutzerprofil auf min(1320px, 94vw) verbreitert'
);

// 3. Mehrspaltige Desktop-Raster ab 860 px gegen Scrollen in Optionen, Partie-Optionen, Bot-Dialog und LAN
ok(/@media\s*\(min-width:\s*860px\)/.test(css), 'Desktop-Breakpoint @media (min-width: 860px) vorhanden');
ok(
  /#scr-options\.screen\.on\s*>\s*\.opt-pane:not\(\[style\*="none"\]\)\s*\{[\s\S]*?display:\s*grid\s*!important;[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)\s*!important;/.test(css),
  'Options-Reiter nutzen zweispaltiges Raster auf Desktop'
);
ok(
  /#ingame-opts#ingame-opts\s*>\s*\.modal\s*\{[\s\S]*?grid-template-columns:\s*repeat\(6,\s*minmax\(0,\s*1fr\)\)\s*!important;/.test(css),
  'Optionen in der Partie nutzen 6-Spalten-Raster (2 Spalten Regler/Auswahl, 3 Spalten Haken)'
);
ok(
  /#bot-modal\s+\.bot-sliders:not\(\[style\*="none"\]\)\s*\{[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)\s*!important;/.test(css),
  'Bot-Dialog ordnet Regler zweispaltig an'
);
ok(
  /#scr-lan\.screen\.on\s+#lan-pick\s*\{[\s\S]*?display:\s*grid\s*!important;[\s\S]*?grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)\s*!important;/.test(css),
  'LAN-Ansicht ordnet Name und Deck zweispaltig an'
);

// 4. HTML-Anker für Titel-Logo und Optionsdialoge vorhanden
ok(html.includes('class="title-brand"') && html.includes('class="title-logo"'), 'title-brand und title-logo in index.html');
ok(html.includes('id="menu-panel"') && html.includes('id="scr-title"'), 'menu-panel und scr-title in index.html');
ok(html.includes('id="scr-options"') && html.includes('id="ingame-opts"'), 'scr-options und ingame-opts in index.html');

console.log('PASS menu layout & logo v0.750: ' + checks + ' Prüfungen bestanden');
