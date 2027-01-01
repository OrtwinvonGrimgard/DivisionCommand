# Changelog – Division Command

## Unreleased

## 0.763 Alpha – 01.01.2027

Scharfe Karten und Ambiente in der 3D-Ansicht „3D-Gelände“.

- **Scharfe Karten:** Die Karten in der 3D-Ansicht sind die echten 2D-Karten, perspektivisch über der Szene auf dem Gelände; aus der Nähe so scharf wie in der 2D-Ansicht. Gelände und Objekte verdecken sie per `clip-path`. Auswählen per Klick und Ausspielen per Ziehen funktionieren; die unsichtbare 2D-Leiste fängt keine Klicks mehr ab.
- **Schnellere Verdeckungsprüfung:** Die Prüfung, ob eine Karte verdeckt ist, braucht pro Bild etwa 4 ms statt etwa 540 ms.
- **Ruhigeres Gelände:** Weniger Flimmern, einheitlichere Farben von Boden, Laub und Gebäuden; Bäume und Gras behalten aus der Nähe ihre Details.
- **Ambiente:** Neues Modul `js/ui/table-3d-ambience.js` mit vereinzelten Granateinschlägen rund um das Spielfeld (nie auf dem Spielfeld, eigener Zufallsgenerator) sowie Laternen, Lichtkegeln am Boden und Leuchtkugeln bei Nacht. Die Lichtkegel folgen dem Gelände und werden nicht mehr abgeschnitten.
- **Farbpalette und Look:** Abgestimmte Oliv- und Erdtöne, Farbkorrektur mit Tonwertkurve, Split-Toning und Vignette; die Nacht ist kühl blaugrün mit warmen Lichtern. Die Karten bleiben vom Shader unberührt.
- **Tests:** Neuer Test `tests/test_table_3d_ambience.js`. Spielregeln unverändert. Offline-Cache `divcmd-alpha50l`.

## 0.762 Alpha – 31.12.2026

Das 3D-Schlachtfeld ersetzt den bisherigen Kartentisch in der Ansicht „3D-Gelände“.

- **Gelände-Diorama:** Pro Slot gestaltetes Schlachtfeld mit modellierten Schützengräben und Kratern, einzelnen Mauerwerksblöcken und deterministischer Zerstörung. Einheitlicher Maßstab: 1 u = 18 m.
- **Vegetation:** Prozedurale Bäume mit vollständig modellierten Ästen und Blättern, Hecken und Felder; Tag, Nacht oder wechselnde Tageszeit.
- **Unterstützung und Lager:** Leere Unterstützungsplätze sind flache Holzrahmen mit freiem Inneren. Hinter und neben den Reihen stehen 7 Feldzelte und 5 offene, an Holzpflöcken abgespannte Planenunterstände. Stoffphysik für Wind und Druckwellen, fest verbundene Spannleinen, Qualitätsstufen.
- **Kamera und Tests:** Neigung mindestens 36°, Mindestdistanz weiterhin 6,2. `tests/test_table_3d_occlusion.js` prüft Kartensichtbarkeit, ebene Kartenflächen und Stoffphysik; `tests/test_table_3d_v0760.js` bleibt in `npm test`. Spielregeln unverändert. Offline-Cache `divcmd-alpha50k`.

## 0.760 Alpha – 30.12.2026

Echter 3D-Kartentisch (WebGL / Three.js) als dritte Tischansicht neben Flach und 2,5D.

- **3D-Kartentisch im Gefechtsstand:** Modelliert nach dem Titelbild (dunkles Gefechtszelt mit roten Samtvorhängen und Goldquasten, Holztisch mit rotem Brokattuch, abgegriffene Lagekarte mit Frontabschnitten und Stellungen, flackernde Laterne als echte Lichtquelle, Bücher, Kiste, Feld-Funkgerät, Ordenskasten, Säbel und das brennende Schlachtfeld im Abendrot). Lokales `three.module.min.js` (r160, MIT) für Offline-Betrieb.
- **Kamera & Bedienung:** Frei dreh- und zoombare Kamera mit Grenzen (Yaw ±35°, Pitch 26–74°, Distanz 6,2–16,5) per Maus, Touch/Pinch und Tastatur sowie Knopf „Übersicht“. Karten, Slots, Stapel, Doktrinen und Hand werden aus dem Spiel-DOM gespiegelt; Raycasting leitet Klicks und Vergrößerung exakt weiter, ohne verdeckte Gegnerkarten zu verraten.
- **Persistenz & Fallback:** Gespeichert in `dc_camera_prefs` (kein neuer localStorage-Key). Ohne WebGL automatischer Fallback auf 2,5D; bei Software-Rendering reduzierte Qualität und saubere Kontext-Freigabe (`WEBGL_lose_context`) beim Verlassen.
- **3D-Effektverankerung:** `combat-fx.js` nutzt `#table3d-viewport` und `DCTable3D.projectRef()` für Karten-, Frontabschnitts- (`@sec:…`), Front-, Unterstützungs-, Stellungs- (`@zone:…`) und Niemandsland-Effekte sowie Status und Krater — über dem 3D-Tisch und unter HUD, Kartenvergrößerung und Dialogen.
- **Tests:** `tests/test_table_3d_v0760.js` im `npm test` (Optionen/Persistenz, WebGL-Fallback, Raycasting, kein Hidden-Info-Leak, 3D-Effektverankerung, Kamera-Grenzen, Teardown). Spielregeln unverändert. Offline-Cache `divcmd-alpha50j`.

## 0.758 Alpha – 30.12.2026

Effekte sind auf ihrem Ziel verankert: Karte, Frontabschnitt oder Stellung.

- **Verankerung:** Karteneffekte (Kampf, Zerstörung, Aufmarsch, Fähigkeiten, Status) sitzen auf der Karte bzw. ihrem Slot und folgen ihr bei Neuaufbau, Größenänderung und Kamerabewegung. Verschwindet die Karte während des Effekts, endet er an ihrer letzten Lage. Frontabschnitt-Effekte (BUFF_SECTION, DAMAGE_SECTION, NML_SECTION, Ziel `sec:…`) umrahmen den Abschnitt, Stellungseffekte (BUFF_ALL_OWN, MASS_DAMAGE, CLEAR_ENEMY_SUPPORT) die Front bzw. Unterstützung einer Seite. Zug- und Kosteneffekte ohne Ort bleiben dezent global. Krater und Status liegen im selben Raum wie ihr Ziel.
- **Bündig in 2,5D:** Die Effektebenen (`#dc-fx-canvas`, `#dc-fx-webgl-bloom`) liegen im selben transformierten Raum wie die Karten (2,5D: `#cam-world`, flach: `.table-main`) und rechnen in lokalen Layout-Koordinaten statt in achsenparallelen Bildschirmrechtecken. Effektfenster liegen dadurch bündig auf Karte oder Slot und verzerren sich nicht mehr, wenn die Sicht verschoben oder geneigt wird.
- **Ebenenfolge:** Die Effekte liegen über Tisch und Karten, aber unter HUD, Kartenvergrößerung, Dialogen und Menüs.
- **Tests:** `tests/test_anchor_v0758.js` prüft die Zuordnung Ereignis/Ziel → Anker, die Lage der Effektebene und dass der lokale Anker bei Kamerabewegung gleich bleibt. Spielregeln unverändert. Offline-Cache `divcmd-alpha50i`.

## 0.756 Alpha – 30.12.2026

Grafikeffekte und Kampfanimationen am Gefechtstisch (Canvas2D + CC0-Flipbooks + WebGL2-Bloom).

- **Kampf- & Zerstörungseffekte (`js/ui/combat-fx.js`):** Mündungsfeuer, Leuchtspuren, Kanonen-/Artilleriebahnen, Luftangriff-Überflug mit Bombenabwurf und Druckwelle, Abpraller und typgerechte Zerstörung (Infanterie, Fahrzeug, Panzer-Cook-off, Artillerie-Kettenreaktion, Flugzeugabsturz) synchron zum Kampfton (`combat-sfx`, inkl. Salven und Gegenschlag) für beide Seiten (Spieler, Bot, Tutorial-Gegner, LAN-Gast).
- **Aufmarsch, Fähigkeiten, Soforteinsätze & Doktrinen:** Platzierungsstaub, Unterstützungs-/Ausrüstungsstrahlen, Soforteinsatz-Schlag und goldener Doktrin-Schimmer.
- **Animierte Statuseffekte:** Brand/Napalm (ATK/DEF lesbar), Nebel, Schutzschild-Hexnetz, Stärkung (Buff) und Niedergehalten (Debuff) direkt aus dem echten Engine-Zustand nach jedem Render; verdeckte gegnerische Karten verraten keinerlei Status- oder Klasseninformationen.
- **Ansichten & Barrierefreiheit:** Funktioniert in flacher Ansicht, 2,5D-Kamera (Kamerawackeln nur auf dem äußeren Viewport `#cam-viewport`, nicht auf `#cam-world`) und Mobil-Layout. Neue Option *Grafikeffekte* (An / Reduziert / Aus) in Haupt- und Spiel-Optionen, gespeichert in `dc_settings` (kein neuer `localStorage`-Schlüssel), respektiert `prefers-reduced-motion`.
- **Leistung & Offline-Cache:** Partikel-/Rauch-/Decal-Obergrenzen, Pause bei inaktivem Tab, Aufräumen zwischen Partien; 13 WebP-Assets unter `assets/fx/` (mit Quellenhinweis `QUELLEN.md`), App-Shell-Cache in `sw.js` auf `divcmd-alpha50h` erhöht.
- **Tests:** Neuer Test `tests/test_combat_fx_v0756.js`. Spielregeln und Balance unverändert.

## 0.754 Alpha – 29.12.2026

Antwortgeräusche der angegriffenen Einheit: Abschuss und Einschlag getrennt.

- **Abschuss nach Waffe:** neue reine Abschussklänge ohne eingebauten Einschlag (fire-infanterie Gewehr, fire-mg, fire-aufklaerung, fire-fahrzeug, fire-panzer Kanone, fire-artillerie mit Pfeifen, fire-luft).
- **Antwort nach Ergebnis, Zieltyp und Waffenklasse:** Treffer ohne Zerstörung (hit-infanterie, hit-infanterie-schwer, hit-fahrzeug-leicht, hit-panzer, hit-metall, hit-artillerie), Zerstörung deutlich anders (death-infanterie, death-aufklaerung, death-panzer, death-artillerie, neu death-fahrzeug und death-luft, bei schweren Waffen zusätzlich hit-explosion), abgewehrt/kein Schaden als Abprallen (deflect-metal, deflect-earth, deflect-heavy). Elite-Einheiten nutzen ihren Grundtyp plus leisen Elite-Zusatz bei Zerstörung.
- **MG-Feuer:** 35 Einheiten nutzen fire-mg (zuvor nur MG-Stellung), darunter Sturm-, schwere und Unterstützungsinfanterie sowie leichte Panzer- und Aufklärungsfahrzeuge.
- **Kanonensalven:** Neben dem Einzelschuss erklingen wieder die Doppel- und Dreifachsalve der Panzerkanone; jeder Schuss hat einen zeitlich passenden Einschlag, Zerstörung erklingt beim letzten.
- **Zeitpunkt:** Die Antwort folgt kurz nach Schuss bzw. Pfeifen (Gewehr/Kanone ca. 0,6 s, MG ca. 1,0 s, Artillerie ca. 0,9 s, Luft ca. 1,0 s).
- **Beide Seiten:** Kampf-Klangereignis combat-sfx der Engine (nur Darstellung) mit tatsächlichem Schaden nach Verhinderung; gilt für Mensch, Bot, Tutorial-Gegner und LAN-Gast. Gegenschlag auf den Angreifer erklingt ebenso. Die spätere Zerstörungsmeldung spielt keinen zweiten Zerstörungsklang; Zerstörungen außerhalb des Kampfes bleiben unverändert. Mehrere Kämpfe werden gestaffelt. stopSfx bricht geplante Folgeklänge ab.
- **Entfernt:** Feuer bei der Zielwahl aus 0.752; Abschuss und Antwort kommen jetzt aus der Kampfauflösung. Das Ladegeräusch beim Klick auf „Angriff“ bleibt.
- **Neue Sounds:** 22 kurze SFX (mp3 + ogg), erzeugt mit dem bestehenden v4-Generator (trocken, 16-Bit-Konsolenstil). Alte attack-*-Dateien bleiben erhalten.
- **Offline-Cache:** App-Shell-Cache in sw.js auf divcmd-alpha50g erhöht.
- **Tests:** Neuer Test tests/test_combat_response_v0754.js (109 Prüfungen); tests/test_audio_mix_cues_v0752.js an die neue Klangfolge angepasst.

## 0.752 Alpha – 29.12.2026

Musik insgesamt etwas leiser, Soundeffekte etwas lauter; Vorbereitungs-, Lade- und Feuergeräusche beim Auswählen und Angreifen von Einheiten.

- **Audio-Mix:** Musik-Grundpegel −2 dB (Faktor 0,7943), Soundeffekt-Grundpegel +2 dB (Faktor 1,2589). Wirkt zusätzlich zu den gespeicherten Reglern für Musik und Soundeffekte; 0 % bleibt stumm, Pegel nie über 1 (kein Clipping). Musikdateien unverändert.
- **Einheit auswählen:** Klick auf eine eigene Front- oder Unterstützungseinheit spielt ein kurzes Vorbereitungsgeräusch passend zum Typ (prep-panzer: Motor/Ketten, prep-infanterie, prep-artillerie, prep-luft, prep-fahrzeug, prep-aufklaerung, prep-elite, prep-unterstuetzung). Kein Doppelklang bei Doppelklick, nichts beim Neuzeichnen oder bei Zielwahl-Klicks.
- **Angriff klicken:** Ladegeräusch passend zum Typ (load-panzer: Verschluss, load-infanterie/load-elite: Durchladen, load-artillerie, load-luft, load-fahrzeug, load-aufklaerung).
- **Ziel wählen:** Nur ein gültiges Angriffsziel spielt Feuer und Einschlag (bisherige Angriffsklänge, genau einmal). Bei nur einem Ziel oder Angriff per Ziehen auf ein Ziel folgen Laden und Feuer direkt aufeinander. Bot-Züge unverändert.
- **Neue Sounds:** 15 kurze SFX (mp3 + ogg, zusammen ca. 0,2 MB), erzeugt mit dem bestehenden v4-Generator (trocken, 16-Bit-Konsolenstil).
- **Offline-Cache:** App-Shell-Cache in sw.js auf divcmd-alpha50f erhöht.
- **Tests:** Neuer Test tests/test_audio_mix_cues_v0752.js (50 Prüfungen in npm test).

## 0.750 Alpha – 28.12.2026

Menü- und Optionsfenster verbreitert und Titelbildschirm-Logo bündig über den Knöpfen ausgerichtet.

- **Bildschirmbreite Menü- und Optionsfenster:** Arbeitsseiten (`#scr-single`, `#scr-lan`, `#scr-options`, `#scr-kampagne`, `#scr-user`, `#scr-setup`) sowie die Dialoge „Optionen in der Partie“ (`#ingame-opts`), „Bot einstellen“ (`#bot-modal`) und „Playtest / Logs“ orientieren sich an der Bildschirmbreite (`min(1280px, 94vw)` bzw. `min(920px–1320px, 94vw)`) statt an schmalen mittigen Spalten. Optionen, Partie-Optionen, Bot-Regler und LAN nutzen auf Desktop mehrspaltige Raster (`>= 860 px`), um Scrollen zu vermeiden.
- **Titelbildschirm-Logo bündig ausgerichtet:** Im Hauptmenü (`#scr-title`) teilen sich `.title-brand` und `#menu-panel` dieselbe Breite (`--title-menu-w`) samt Knopf-Innenabstand; das Logo steht gleichmäßig zentriert über den Knöpfen ohne seitlichen Überstand.
- **Offline-Cache:** App-Shell-Cache in `sw.js` auf `divcmd-alpha50e` erhöht.
- **Tests:** Neuer Unit-Test `tests/test_menu_layout_logo_v0750.js` (19 Prüfungen in `npm test`).

## 0.748 Alpha – 28.12.2026

Profilansicht (Offiziersakte) überarbeitet: Charakterwahl und festgelegter Charakterbildschirm.

- **Charakterwahl** nur, solange noch kein Offizier angelegt ist (Erststart) oder ein weiterer Offizier angelegt wird: Nation, Person, Uniform, Kopfbedeckung, Narben und Blickrichtung stehen zur Wahl.
- Nach „Akte anlegen“ bzw. „Charakter festlegen“ ist das Porträt **festgelegt**. In der Offiziersakte (Menü „Benutzer“) ist die Bildauswahl ausgeblendet und geleert; Änderungen am Porträt werden auch bei programmatischen Klicks abgefangen. Bereits gespeicherte Offiziere in `dc_users` gelten als festgelegt (`avatarLocked` nur ausdrücklich `false` wäre offen).
- **Charakterbildschirm:** gewähltes Porträt groß im Doppelrahmen, Name, Rufname, Dienstgrad und Nation; **Statistiken · Gefechts- & Dienstbilanz** (gespielte Gefechte, Siege, Niederlagen, Siegquote, 10-SP-Siege, Generalstab-Siege, abgeschlossene Feldzüge, Nationen, Doktrinen, Niemandsland-Effekte, Flankensiege, Auszeichnungen x/12); **Ausgestellte Auszeichnungen** mit Orden und Spangen wie in 0.742 (Bronze/Silber/Gold, Fortschritt, Detailansicht).
- Name und Rufname bleiben änderbar („Akte speichern“ ändert im festgelegten Zustand nur diese beiden Felder).
- **Charakter löschen** (mit Bestätigung) entfernt den aktiven Offizier samt Statistik und Auszeichnungen. Bleiben andere Offiziere, wird der nächste aktiv; war es der letzte, öffnet sich wieder die Charakterwahl. „Spielstand zurücksetzen“ führt wie bisher zum Erststart.
- „Neuen Benutzer anlegen“ speichert nicht mehr sofort einen Standard-Offizier, sondern öffnet die Charakterwahl für den neuen Namen („Charakter festlegen“ / „Auswahl abbrechen“).
- Neu: `Division_Command/web/js/ui/profile-dossier.js`, Test `tests/test_profile_dossier_v0748.js`.
- Offline-Cache divcmd-alpha50c → divcmd-alpha50d.

## 0.746 Alpha – 28.12.2026

In-Game-Report während der Partie.

- Neuer Knopf „Report“ in der Befehlsspalte des Spieltisches (neben „Weitere Befehle“, unter „Protokoll“ und „Optionen“), jederzeit während der Partie erreichbar; ein Zähler zeigt die Zahl der Reports dieser Partie.
- Report-Dialog (Kategorie Bug, Regel / Effekt, UI / Darstellung, Balance, Sonstiges; Beschreibung; Kontextzeile „Zug · Phase · SP“; Liste der bisherigen Reports mit Entfernen). Speichern mit „Report speichern“ oder Strg/Cmd+Enter, Schließen mit ×, Abbrechen oder Esc.
- Jeder Report erfasst Zeitpunkt (UTC und lokale Uhrzeit), Zeit seit Partiebeginn, Position im Aktionsprotokoll, Zug, aktiven Spieler, Phase, Modus, Seed, Version und einen Spielstand (beide Seiten mit SP, AP, Hand, Deck, Friedhof, Doktrinen, Front, Support, Niemandsland-Tokens; letzte Protokollzeilen). Im Tisch-Protokoll erscheint „[REPORT #n · Kategorie] …“.
- Export (Playtest → „Logs exportieren“): `logs/<Partie>.json` enthält `reports[]` und `zeitstrahl[]` mit den Reports an ihrer chronologischen Stelle; je Partie mit Reports zusätzlich `auswertung/<Partie>.md` mit Zeitstrahl und Abschnitt „Reports / Fehlerberichte“ samt Spielstand. Der Endbildschirm nennt die Zahl der enthaltenen Reports.
- Neuer Test `tests/test_ingame_report_v0746.js`.
- Offline-Cache divcmd-alpha50b → divcmd-alpha50c.


## 0.744 Alpha – 28.12.2026

Deck-Auswahl mit Nationsnamen.

- Die Deck-Auswahlen in Einzelspieler („Deck“, „Deck des Bots“) und LAN zeigen die Starterdecks als „<Nation> (<Doktrin 1>, <Doktrin 2>)“, z. B. „Steinmark (Feuerplan, Normverband)“, „Karsk (Stoßtrupp, Weiterkämpfen)“, „Namar (Vormarsch mit vollem Nachschub, Entsatz)“. Bisher stand dort der Deckname wie „Professionell und methodisch“.
- Selbst gespeicherte Decks behalten den vom Spieler vergebenen Namen; fehlt er, gilt dieselbe Form aus Nation und Doktrinen.
- Gemeinsame Beschriftung formatDeckSelectionLabel in web/js/ui/library.js; Test tests/test_deck_selection_labels_v0744.js.
- Offline-Cache divcmd-alpha50a → divcmd-alpha50b.


## 0.742 Alpha – 28.12.2026

Spangen und Orden in der Offiziersakte.

- **12 Auszeichnungen:** 6 Spangen (Ausbildung, Gefecht, Kommando, Front, Flanke, Doktrin) und 6 Orden (Siegpunkt-Kreuz, Generalstabs-Orden, Feldzug-Stern, Orden der Vereinten Front, Orden der Unerschütterlichkeit, Orden der Wende), fortlaufende in Bronze, Silber und Gold.
- Eigene detailreiche Ordensgrafiken in web/assets/medals/ (36 WebP, Bronze/Silber/Gold), im Stil des Elite-Ordens.
- Offiziersstatistik je Benutzer im Feld auszeichnungen der Offiziersakte (dc_users), Gefechtsverfolgung (Niemandsland-Karten, Flankenangriffe, Rückstand, gegnerische Durchbrüche), rückwirkende Wertung von Tutorial und Kampagne, Löschung beim Zurücksetzen.
- Detailansicht per Klick/Enter, Hinweis auf neue Auszeichnungen am Ende von Gefecht, Feldzug und Tutorial.
- Offline-Cache divcmd-alpha49z → divcmd-alpha50a.

## 0.740 Alpha – 27.12.2026

Eigene Illustrationen und Kartenvorderseiten für die 17 neutralen Niemandsland-Karten, die bisher nur als Platzhalter „Entwurf · ohne Artwork“ erschienen.

- **17 neue Motive:** `Division_Command/web/assets/cards/art-v2/<id>.jpg` (1152×864, JPEG Qualität 90, wie die übrigen art-v2-Motive), gemalt im Stil der bestehenden Kartenillustrationen, ohne Text, Rahmen oder nationale Abzeichen. Einheiten: `dc_nml_pionierzug`, `dc_nml_fallschirmjaeger`, `dc_nml_gasschutztrupp`, `dc_nml_gaswerfer`, `dc_nml_leuchtspaeher`. Soforteinsätze: `dc_so_stacheldraht`, `dc_so_panzersperre`, `dc_so_giftgas`, `dc_so_leuchtmunition`, `dc_so_scheinmine`, `dc_nml_nebelteppich`, `dc_nml_sprenggasse`, `dc_nml_leuchtschirm`, `dc_nml_versorgungsabwurf`. Unterstützung: `dc_nml_pionierpark`, `dc_nml_leuchtbatterie`, `dc_nml_gasschutzlager`.
- **Vorderseiten neu gebaut:** `npm run build:graphics` rendert die 17 Vorderseiten (`faces-v2`) und Vorschaubilder (`faces-v2-thumb`) und aktualisiert `card-faces.js`, `image-manifest.js` und `scripts/graphics/graphics-manifest.json`. `verify.py`: 1772 Vorderseiten, 0 ohne Motiv. Die Regeldaten bleiben unverändert; das Darstellungsmanifest löst den Platzhalter ab.
- Offline-Cache `divcmd-alpha49y` → `divcmd-alpha49z`; Karten-Caches `divcmd-cards-3` → `divcmd-cards-4` und `divcmd-thumbs-3` → `divcmd-thumbs-4`.

## 0.738 Alpha – 27.12.2026

Zuglimit von Zug 28 auf Zug 50 angehoben; Token im Niemandsland sind anklickbar und zeigen eine Detailansicht.

- **Zuglimit 50:** `trophy_safety_vp_cap` 28 → 50 (`Division_Command/web/js/data/catalog.js`, `SAFETY_VP_CAP_TURN` in `Division_Command/web/js/engine/victory_trophy.js`). Ab Zug 50 entscheidet die Wertung (meiste SP, dann Brettanteil, sonst unentschieden). Das Sicherheitsnetz „keine Front“ ab Zug 26 bleibt unverändert. Hilfe und Regeln nennen jetzt Zug 50.
- **Simulationsgrenzen angepasst:** Schleifen in `smoke_sim.js`, `fuzz_engine_invariants.mjs` (TURN_CAP 30 → 52), `test_botseq_t291.js`, `test_reskins_t255.js`, `test_doctrine_def_t298.js` (30 → 52) sowie `sim_nations_t298.js`, `sim_doctrines_t298.js`, `test_roguelite_t365.js` (40 → 60) laufen bis über das neue Zuglimit, damit Partien regulär enden.
- **Token im Niemandsland anklicken:** Jedes belegte Niemandsland-Feld ist anklickbar (Zeiger-Cursor, Hover-/Fokus-Rahmen, Tastatur mit Enter/Leertaste). Die Detailansicht im Stil der großen Kartenansicht zeigt Bildmarke, Name, Seite (eigener/gegnerischer Token, von wem gelegt), Niemandsland-Seite und Feld, die aktuellen Werte (Ladungen, Restzüge, Schaden, Deckung, Lage offen/verdeckt, Token der anderen Schicht), die Effekte und die Beziehungen zu anderen Token, Einheitenarten, Schlüsselwörtern und Karten. Verdeckte gegnerische Hindernisse bleiben verborgen („Verdeckter Token“). Schließen per Klick außerhalb, Escape oder „Schließen“.
- **Daten:** `DC_TOKEN_INSPECT` in `Division_Command/web/js/data/sets/types/tokens.js` beschreibt Effekte und Beziehungen aller zehn Token nach den Engine-Regeln.
- **Tests:** neu `tests/test_turncap_tokeninspect_v0738.js` in `npm test` (Zuglimit 50, Detailangaben aller Token, UI-Anbindung); `tests/playwright_funcs_t283.mjs` prüft Klick, Inhalt und Schließen der Token-Detailansicht. Trophy-Test erwartet Zuglimit 50.
- Offline-Cache `divcmd-alpha49x` → `divcmd-alpha49y` (Karten-Caches `divcmd-cards-3` und `divcmd-thumbs-3` unverändert).

## 0.736 Alpha – 27.12.2026

Bot-KI auf 1.0-Gefechtsreife gehoben (Flügelspiel, Stellungswechsel, Reaktionsfenster, drei Schwierigkeitsstufen).

- **Flügelspiel (L/C/R) & taktische Stellungswahl (`DCBot.scoreDeploySlot`):** Die KI stapelt nicht mehr blind im Zentrum, sondern riegelt gegnerische Durchbrüche auf beiden Flügeln ab, öffnet leere Abschnitte, verstärkt bedrängte Flanken, berücksichtigt Reihenprofil (Artillerie/Steilfeuer hinten, hohe DEF vorn) sowie Niemandsland-Gefahren (Giftgas, Minen, Stacheldraht, Nebel).
- **Stellungswechsel (`KW_MOVE`), Doktrin-Verlegung (`DOK_SHIFT`) & Umgruppieren (`kw-swap`):** Standardmäßig aktiv auf *Veteran* und *Generalstab* (`kwMove: 2`), mit Schleifenschutz gegen Hin-und-Her-Bewegungen über aufeinanderfolgende Züge und Angriff-vor-Bewegung-Priorisierung. `Umgruppieren` tauscht taktisch (z. B. angeschlagene Einheit aus Gefahr ziehen oder Kampfkraft auf bedrängte Flanke bringen) statt blind.
- **Drei Schwierigkeitsstufen (`Rekrut`, `Veteran`, `Generalstab`):** Konfigurierbar über `DCBot.setDifficulty(...)` sowie im Gefechts-Setup (`#bot-difficulty`) und in den Optionen (`#opt-bot-diff`, gespeichert unter `dc_bot_diff`):
  - *Rekrut*: einsteigerfreundlich (einfachere Heuristik, kein Stellungswechsel/Vorausschau, höheres Rauschen).
  - *Veteran* (Standard): ausgewogenes Flügelspiel über alle drei Abschnitte, Stellungswechsel und Reaktionen.
  - *Generalstab*: schärfste Flanken-, Durchbruch-, Reaktions- und Bedrohungsbewertung.
- **Reaktionsfenster & dauerhafter `botseq-play`-Fix:**
  - Ursachen behoben: `botReactDue` wird bei Zugwechsel und gegnerischen Engine-Reaktionsfenstern sauber zurückgesetzt; `offerBotReaction()` wartet bei laufender Meldung/Overlay statt es zu überschreiben; `healBotReact()` plant keinen Tick mehr außerhalb des Bot-Zugs.
  - In `tests/playwright_botseq_t291.mjs` wurde das Handlimit-Überlaufen (> 7 Karten → `discard-hand` beim Klick auf `#btn-end`) behoben (`botseq-play` 3× in Folge grün).
- **Balance-Hinweis:** Im neuen Flanken-KI-Profil (`SIM_AI_PROFILE=veteran`) steigen Lyr (74,3 % / 80,0 %) und Verteilte Stellung (66,4 %) erwartungsgemäß über das 40–60-%-Band (wie in `BALANCE_T285.md` dokumentiert), während Namar (Misch 29,8 %) absinkt. Die Balance-Gate-Messskripte messen standardmäßig im kalibrierten v0.732-Referenzprofil (grün) und unterstützen `SIM_AI_PROFILE=rekrut|veteran|generalstab` für eine eigene Flanken-Balance-Runde.
- **Tests:** Neuer Unit-Test `tests/test_bot_ai_v0736.js` in `npm test` (Flügelspiel, Stellungswechsel & Schleifenschutz, Umgruppieren, 3 Schwierigkeitsstufen, Determinismus).
- Offline-Cache `divcmd-alpha49x` (Karten-Caches `divcmd-cards-3` und `divcmd-thumbs-3` unverändert).

## 0.734 Alpha – 26.12.2026

Neun Schlüsselwörter umbenannt. Wirkung, Kartenwerte, Karten-IDs und Doktrin-IDs sind unverändert; nur die Namen in Kartendaten, Engine-Anzeigen, Hilfe, Regeln und auf den Kartenflächen ändern sich.

- **Umbenennungen** (in dieser Reihenfolge umgesetzt, damit die beiden „Absetzen“-Bedeutungen nicht verwechselt werden):
  - Absetzen (nach dem eigenen Angriff wieder verdeckt) → **Tarnen**
  - Gefechtsabbruch (Reaktion, 1 AP: nach überlebtem Angriff auf ein freies Nachbarfeld) → **Absetzen**
  - Platztausch → **Umgruppieren**
  - Erstschadenschutz → **Schutzstellung**
  - Zuteilung → **Nachschub**
  - Überlast → **Gewaltstoß**
  - Feuerschutz → **Deckungsfeuer**
  - Heranführung → **Aufmarsch**
  - Abschirmung → **Auffangen**
- Die Umbenennungen stehen auch in den Generatorquellen (`scripts/tactics/`, `scripts/nation_pools/`, `scripts/keywords/`, `scripts/cards-review/`), damit `npm test` und die Builds sie nicht zurücksetzen. Der Kartenname „Zuteilung“ (`dc_b_zuteilung_347`) und die Doktrin „Auffangen“ (`dc_dok_auffangen`) bleiben unverändert.
- Kurztexte und Kartengrafiken der betroffenen Karten sind neu gerendert (`verify.py` PASS).
- Offline-Cache `divcmd-alpha49w`, Karten-Caches `divcmd-cards-3` und `divcmd-thumbs-3`.

## 0.732 Alpha – 26.12.2026

Gefechts-Balance-Gate auf Grün (t406). Das volle Balance-Gate (57.024 Partien) ist mit 0 Fehlern grün: alle 16 Starter-Decks, alle 16 Mischdecks und alle 36 Doktrinen liegen im Band 40–60 %.

- **Doktrinen:**
  - Blitzkrieg: Panzer erhalten +2 ATK im Einsatzzug und im folgenden Zug (vorher +1 ATK nur im Einsatzzug). Spiegelmatch 38,9 % → 45,8 %.
  - Bollwerk: +1 DEF nur noch für eigene Infanterie (vorher für alle eigenen Einheiten); +1 ATK ab 6 DEF bleibt. Spiegelmatch 67,8 % → 48,9 %.
  - Scheinschwerpunkt: eigene Einheiten in Abschnitten mit höchstens zwei eigenen Einheiten erhalten nur noch +1 DEF (vorher +1 ATK/+1 DEF). Spiegelmatch 67,6 % → 52,0 %.
- **Merovan (Starter) gestärkt:** Kai-Leutnant ATK 3 → 4, Offener Weg ATK 4 → 5, Ablösungstrupp ATK 2 → 3, Etappenkeil ATK 4 → 5 / DEF 2 → 3. Starter 38,2 % → 41,0 %.
- **Orthea (Starter) gestärkt:** Fachtrupp ATK 2 → 3 / DEF 2 → 3, Sensorkeil DEF 2 → 3, Modellträger ATK 2 → 3, Messwagen ATK 3 → 4 / DEF 3 → 4. Starter 38,4 % → 42,9 %.
- **Averon (Nationenpool) gestärkt:** Schnelle Hand DEF 1 → 3, Bürgerwehr Averon DEF 2 → 3, Leichter Netzwagen DEF 1 → 2. Mischdeck 38,1 % → 41,8 %.
- **Sahr (Nationenpool) abgeschwächt:** Flussläufer, Linienzug Sahr, Flankenstoß-Kompanie und Flusskette je ATK 4 → 3. Mischdeck 61,3 % → 58,4 %.
- **Karsk (Nationenpool) abgeschwächt:** Implantatkompanie ATK 4 → 3, Stoßleitpanzer ATK 6 → 5, Durchbruchwagen DEF 5 → 4, Maßpanzer ATK 4 → 3. Mischdeck 61,0 % → 58,6 %.
- **Vesper (Nationenpool) nachjustiert** nach dem Wegfall des Angriffsbonus von Scheinschwerpunkt: Scheinkompanie ATK 1 → 2, Systemtreue Linie DEF 2 → 3, Desinformanten ATK 3 → 4, Hinterhaltszug Velis ATK 2 → 3, Abriegelungstrupp ATK 2 → 3, Unsichtbare Wache DEF 3 → 4, Attrappenwagen ATK 1 → 2, Täuschungspanzer ATK 3 → 4 / DEF 3 → 4, Riegelwagen DEF 5 → 6, Schattenkeil ATK 4 → 5, Abriegelungsbatterie ATK 3 → 4, Systemmörser DEF 1 → 2, Doppelagent ATK 3 → 4, Schattenmelder ATK 1 → 2. Starter 59,9 % → 41,7 %, Mischdeck 58,5 % → 42,4 %.
- **Randkorrekturen:** Dargan Kalden-Batterie DEF 2 → 3 und Schuldnerzug DEF 3 → 4, Namar Ren Zoll DEF 2 → 3, Rothain Regiment Erbe DEF 3 → 2, Theryn Folgewelle DEF 3 → 2, Ossaria Trauerzug DEF 3 → 2.
- **Ausnahmeliste:** Die drei bisherigen Ausnahmen (Merovan Mischdeck, Bollwerk, Scheinschwerpunkt) liegen wieder im Band und sind aus `scripts/balance/balance_allowlist.json` entfernt (`entries: []`). Vergleichsstand `scripts/balance/baseline/balance_gate_full.json` auf v0.732 aktualisiert.
- Die Pool-Änderungen stehen auch in den Generatorquellen `scripts/nation_pools/nations/`, damit `npm test` sie nicht zurücksetzt. Bürgerwehr Averon und Schattenkeil wurden dabei so gewählt, dass keine Karte mit gleichen Werten und gleichem Text entsteht.
- Kartentexte der drei Doktrinen und die Kartenbilder aller geänderten Karten sind angepasst (`verify.py` PASS).
- Offline-Cache `divcmd-alpha49v`, Karten-Caches `divcmd-cards-2` und `divcmd-thumbs-2`.

## 0.730 Alpha – 26.12.2026

Kampagnen-Schwierigkeitskurve (t404, VS-15) und Schwierigkeit der Nationen (t405). Gefechts-Starterdecks, Kartenwerte und Regeln unverändert.

- **Gegnerdecks nach Rang:** Die Abschwächung der Gegnerdecks sinkt mit dem Rang und endet vor den höchsten Rängen. Als Fähnrich bleiben die Gegner bei abgeschwächter Bronze, ab Major sind die Gegnerdecks stärker, auf den höchsten Rängen bleibt der volle Pool inklusive Gold. Die Bot-Stufe steigt weiter mit dem Rang (Fähnrich bis Stufe 2, ab Major bis 4, ab Generalmajor 5).
- **Fähnrich-Auto-Deck:** Für Rothain, Karsk, Namar, Averon, Vael, Theryn, Orthea und Ossaria nimmt das automatische Startdeck stärkere Karten des 10-Karten-Startbestands, die bisher wegen der Typ-Mischung liegen blieben. Rothain steigt als Fähnrich von 11,1 % auf etwa ein Drittel Feldzug-Siege. Die Freischaltpläne bleiben unverändert (je 100 verschiedene Karten).
- **Nationsausgleich:** Orthea erhält als Fähnrich etwas schwächere Gegnerdecks, Eldran und Steinmark etwas stärkere, damit der Einstieg nicht an einzelnen Nationen hängt.
- **Schwierigkeit der Nation:** Jede Nation hat eine Stufe 1–3 nach Kriegsführung und Fähigkeitskomplexität: Einstieg (Karsk, Namar, Dargan, Vael, Eldran), Mittel (Steinmark, Caldris, Theryn, Averon, Vesper), Anspruchsvoll (Rothain, Lyr, Merovan, Orthea, Sahr, Ossaria). Die Kampagnen-Nationswahl zeigt Stufe, Sterne und einen kurzen Hinweis.
- **Test:** `tests/test_campaign_k2_t400.js` prüft die steigende Gegnerdeck-Stärke, den Silber-/Goldanteil und die Bot-Stufe über die Ränge sowie die drei Schwierigkeitsstufen.
- **Messung** (Bot-Feldzüge, 18 Läufe × 2 Doktrinen je Nation und Rang, gleiche Seeds wie 0.726/0.728): Feldzug-Siege Fähnrich 32,8 % → 44,3 %, Leutnant 31,4 %, Major 37,8 % → 29,2 %, Oberst 23,4 %, GFM 32,8 % → 12,8 %. Gefecht 1 als Fähnrich 75,0 % → 83,0 %. Rothain als Fähnrich 11,1 % → 33,3 %. Als Fähnrich niedrigste Nation Ossaria 25,0 %, höchste Caldris und Vael 64 %. Nach Schwierigkeit als Fähnrich: Einstieg 51,1 %, Mittel 52,2 %, Anspruchsvoll 31,9 %.
- Offline-Cache `divcmd-alpha49u`.

## 0.728 Alpha – 26.12.2026

Kampagnen-Auto-Deck und Kampagnen-Balance (t402, VS-15). Gefechts-Starterdecks, Kartenwerte und Regeln unverändert.

- **Auto-Deck:** Bisher wurden die günstigsten Karten zuerst genommen, dadurch bestand das Kampagnen-Deck auf allen Rängen nur aus Bronze. Jetzt zählen Kampfwert je Kosten und Seltenheit; freigeschaltete Silber- und Goldkarten erhalten feste Plätze (etwa 10 % Silber, 5 % Gold), der Rest bleibt Bronze, damit die Kurve spielbar bleibt (mindestens ein Drittel höchstens 2 AP). Als Fähnrich bis zu 3 Kopien, danach höchstens 1 Kopie je Karte (mehr nur, wenn der Bestand sonst nicht für die Deckgröße reicht). Angepasste Decks behalten die bisherigen Kopienregeln.
- **Aufklärung:** Ist ein Aufklärer freigeschaltet und fehlt im Auto-Deck, ersetzt einer die schwächste Bronze-Einheit.
- **Rothain:** Als Fähnrich werden die Gegnerdecks zusätzlich abgeschwächt; der festgeschriebene Plan bleibt unverändert.
- **Gegnerdecks nach Rang:** Fähnrich und Oberfähnrich treffen nur auf Bronze, mittlere Ränge auf Bronze mit begrenztem Silber, hohe Ränge auf den vollen Pool inklusive Gold. Da billige Bronze die Gegner nicht schwächer machte, wird zusätzlich je Rang ein Anteil der stärksten Gegnerkarten durch schwächere Bronze derselben Gegnernation ersetzt.
- **Fähnrich-Startbestände:** Dargan entschärft, Eldran im Startbestand umgebaut, Karsk, Orthea und Ossaria gestärkt (Tausch gleichartiger Karten innerhalb der Bronze-Ränge). Alle 16 Nationen behalten 100 verschiedene Karten; Rothain und Steinmark bleiben unverändert.
- **Messung** (Bot-Feldzüge, 18 Läufe × 2 Doktrinen je Nation und Rang, wie auf 0.726): Feldzug-Siege Fähnrich 12,2 % → 32,8 %, Major 6,3 % → 37,8 %, GFM 10,9 % → 32,8 %; Gefecht 1 als Fähnrich 49,0 % → 75,0 %. Keine Nation mehr bei 0 %, höchste Nation 75,0 %. Niedrigste Nation als Fähnrich: Rothain 11,1 %.
- **Test:** `tests/test_campaign_k2_t400.js` prüft zusätzlich Silber/Gold im Auto-Deck und die Gegnerdeck-Skalierung aller 16 Nationen.
- **Offline-Cache:** divcmd-alpha49t.

## 0.726 Alpha – 25.12.2026

Kampagne Etappe K2 (t400). Gefecht, Starterdecks, Kartenwerte und Regeln unverändert.

- **Freischaltpläne der übrigen 14 Nationen festgeschrieben:** Averon, Caldris, Dargan, Eldran, Karsk, Lyr, Merovan, Namar, Orthea, Ossaria, Sahr, Theryn, Vael und Vesper liefen bisher mit der generischen Vorlage. Jeder Plan wurde gegen die Kriegsführung der Nation handgeprüft und kuratiert und steht jetzt in `PLANS` (`web/js/data/campaign.js`). Alle 16 Nationen haben je 100 verschiedene Karten (60 `set_nations` + 40 `set_nation_pool`), 10 Startkarten und 15 Beförderungen zu je 6 Karten.
- **Kuratierung:** Startbestände thematisch geschärft (z. B. Averon mit Ortung und Sensorhelm, Karsk mit Durchbruch, Sahr mit Umwegbefehl); Meilensteine mit Leitkarten der Nation (z. B. Netzmörser, Punktfeuerbatterie, Zielbatterie, Auffangbatterie, Scheinfeuerstellung); Lyr erhält den ersten Mörser wie alle anderen mit Leutnant statt Oberfähnrich.
- **Nationswahl** alphabetisch; Rothain und Steinmark stehen nicht mehr oben.
- **Spielstände:** Ältere Kampagnenstände behalten ihre freien Karten und bekommen beim Laden die Karten nachgetragen, die der neue Plan bis zum erreichten Rang vorsieht.
- **Test:** neu `tests/test_campaign_k2_t400.js` (npm test), prüft alle 16 Nationen hart, einschließlich Auto-Deck auf allen Rängen.
- **Offline-Cache:** divcmd-alpha49s.

## 0.724 Alpha – 25.12.2026

Binden umgebaut (t396, Festlegung von General Kolm). Starterdecks unverändert; Stufe 2 bleibt Planung.

- **Binden ist ein passives Pflichtziel** für direkte Bodenangriffe, ohne AP-Kosten. Steht im gegenüberliegenden Abschnitt des Angreifers mindestens ein offener, legal angreifbarer Binder, muss der Angreifer einen dieser Binder angreifen und darf nicht schräg ausweichen. Steht dort keiner, darf der Angreifer in einem Nachbarabschnitt mit legal angreifbarem Binder nur einen Binder dieses Abschnitts wählen. Mehrere Binder im selben Abschnitt: freie Wahl.
- **Grenzen:** Binden filtert erst nach der normalen Zielprüfung. Verdeckte oder eingegrabene Binder binden nicht; im Nebel wirkt Binden normal. Steilfeuer I–V und Lufteinheiten umgehen Binden.
- **Alte Bewegungsblockade entfernt:** 1-AP-Aktion, Angriffsverbrauch, Status „Gebunden“, Auswahl `tac-bind` und die zugehörigen Prüfungen.
- **Karten:** Haltezug am Knotenpunkt bleibt 3 AP, 2 ATK / 3 DEF. Schwerer Bindungskeil von 4 ATK / 5 DEF auf 3 ATK / 5 DEF (5 AP). Beide Vorderseiten neu gerendert.
- **Offline-Cache:** divcmd-alpha49r.

## 0.722 Alpha – 24.12.2026

Nur Dokumentation (t392). Spielregeln, Karten und Decks unverändert.

- **Fähigkeitsverteilung festgeschrieben:** neu `Division_Command/docs/design/FAEHIGKEITSVERTEILUNG.md`. Stufe 1 (Niemandsland-Fähigkeiten der Starterdecks, umgesetzt in 0.720) ist je Nation aus den Daten geprüft und als festgeschrieben markiert: später nicht neu verteilen. Stufe 2 (taktische Fähigkeiten) ist als geplante Verteilung festgehalten: Vorpostenmeldung Averon/Orthea, Binden Dargan/Karsk, Feuerschutz Caldris/Ossaria/Namar, Gefechtsabbruch Lyr/Sahr, Anmarschstörung Vesper/Eldran; nicht umgesetzt.
- **Querverweise** in `docs/regeln/NIEMANDSLAND.md`, `docs/current_state.md` und `docs/README.md`.
- **current_state.md:** veraltete Hinweise zu 0.720 korrigiert (v0.720 getaggt, Gate-Commit 7deda06c, CI 51615426690 erfolgreich).
- **Offline-Cache:** divcmd-alpha49q.

**Versionsschema (ab 0.610):** Die Version hat drei Nachkommastellen: `0.xyz`. Wie weit sie springt, richtet sich nach dem Gewicht der Änderung: Fix oder Kleinigkeit +0,001, spürbare Erweiterung +0,002 bis +0,005, großes Feature oder Systemumbau etwa +0,010. Die bisherigen Stände 0.6a bis 0.6e entsprechen 0.601 bis 0.605. Ihre Tags (`v0.6a` … `v0.6e`) bleiben unverändert. Neue Tags heißen `v0.610` usw. Der Sprung 0.605 → 0.610 steht für den Umbau des Bot-Zugs.

## 0.720 Alpha – 24.12.2026

Starterdecks angepasst (t391). Regeln unverändert: Division_Command/docs/regeln/NIEMANDSLAND.md.

- **14 Kartentausche** in Steinmark, Karsk, Theryn, Vael, Merovan, Ossaria, Caldris, Namar, Rothain, Sahr und Eldran; Lyr, Orthea, Averon, Vesper und Dargan unverändert. Jedes Deck: 60 Karten + 2 Doktrinen.
- **Nebel** jetzt in 12 von 16 Starterdecks (vorher 7), **Leuchtmunition** in 12 von 16 (vorher 9).
- **Neutrale Niemandsland-Karten:** 18 verschiedene auf 74 Plätzen (vorher 84); dazu 10 eigene Karten mit Niemandsland-Fähigkeit (Mörser, Pioniere der Grenzmark).
- **Sahr** verliert die Goldkarte Gaswerfertrupp (jetzt Flussmörser).
- **Test:** die Untergrenze von 5 Niemandsland-Karten je Starterdeck zählt eigene Karten mit Niemandsland-Fähigkeit mit.
- **Balance-Gate voll (57.024 Partien): ROT**, 8 Fehler (0.718 ohne die Tausche: 7). Neu nur Misch Sahr 61,3 % (vorher 59,4 %). Unverändert außerhalb: Starter Merovan 38,2 %, Orthea 38,4 %; Misch Karsk 61,0 %, Averon 38,1 %; Doktrinen Blitzkrieg 38,9 %, Bollwerk 67,8 %, Scheinschwerpunkt 67,6 %.
- **Offline-Cache:** divcmd-alpha49p.

## 0.718 Alpha – 23.12.2026

Regelabgleich im Niemandsland und Karten in den Starterdecks (t390). Regeln: Division_Command/docs/regeln/NIEMANDSLAND.md.

- **Minenfeld:** zündet nur beim direkten Bodenangriff – nicht gegen Steilfeuer, Lufteinheiten oder Luftlandung.
- **Stacheldraht:** Ladungen verbraucht nur Fußinfanterie, niederwalzen nur gepanzerte Einheiten, jeweils im Bodenangriff ohne Steilfeuer.
- **Giftgas und Leuchtmunition:** verdrängen einander nicht.
- **Bedienung:** Warnhinweis bei Wirkmitteln, die auf beide Seiten gelegt werden dürfen; Eckzeichen an der Einheit zeigt auch die Luft-Schicht.
- **Daten:** Minenfeld-Marke ohne das alte Schlagwort befestigung.
- **Starterdecks:** 18 Niemandsland-Karten auf 84 Plätzen in den Decks aller 16 Nationen. Balance-Gate quick grün.
- **Messung:** 0-AP-Minen/Scheinminen und Giftgas + Binden ohne Handlungsbedarf (Zahlen in NIEMANDSLAND.md).
- **Offline-Cache:** divcmd-alpha49o.

## 0.716 Alpha – 23.12.2026

Marken für die Effekte im Niemandsland (t389). Regeln unverändert: Division_Command/docs/regeln/NIEMANDSLAND.md.

- **Neue Bildmarken:** Stacheldraht, Panzersperre, Granattrichter, Scheinmine (Dreieck, Boden) sowie Nebel, Giftgas, Leuchtmunition (Kreis, Luft).
- **Statusmarken:** Gasschutz und Luftlandung an der Einheit.
- **Spielfeld und Bibliothek:** Niemandsland und Eckzeichen an der Einheit zeigen die Marken statt Strichzeichnungen; alle Token haben eine Vorderseite. Eine Scheinmine sieht nur ihr Leger als Attrappe.
- **Katalog:** drei neue Token-IDs (1.772 Karten-IDs, 1.755 Vorderseiten).
- **Offline-Cache:** divcmd-alpha49n.

## 0.714 Alpha – 23.12.2026

Karten-Fixes aus dem Audit und neue Wirkmittel im Niemandsland (t388). Regeln: Division_Command/docs/regeln/NIEMANDSLAND.md.

- **Kartennamen:** 171 Titel- und Logik-Befunde behoben (klares Deutsch, keine Kunstwörter; Marker „[Aktenbefehl]“/„[Kein Streichen]“ entfernt). Karten-IDs bleiben, gespeicherte Decks funktionieren weiter.
- **Motive:** 24 von 57 unpassenden Bildern ersetzt; 33 sind noch offen.
- **Neue Karten (neutral, noch ohne Motiv):** Pionierzug, Fallschirmjägerzug, Gasschutztrupp, Gaswerfer, Leuchtspäher, Pionierpark, Leuchtbatterie, Gasschutzlager, Nebelteppich, Sprenggasse, Leuchtschirm-Abwurf, Versorgungsabwurf.
- **Fähigkeiten:** Mörser Nebelgranate; Eldran-Grenzpioniere legen Draht oder räumen; Eingreiftruppe mit Luftlandung; Pioniereinsatz räumt Boden-Hindernisse.
- **KI und Bedienung:** Auswahl von Wirkmittel und Feld bzw. Abschnitt; der Bot nutzt Fähigkeiten und Karten.
- **Offline-Cache:** divcmd-alpha49m.

## 0.712 Alpha – 23.12.2026

Niemandsland mit zwei Schichten (t387). Regeln: Division_Command/docs/regeln/NIEMANDSLAND.md.

- **Datenmodell:** jedes Feld hat Boden und Luft getrennt; der doppelte Nebel-Speicher an der Einheit entfällt.
- **Behoben:** Geister-Minen ohne Ladungen; Nebel lief ohne Einheit nie ab; Räumkommando nahm auch Nebel weg; Pionier-Räumung ließ die Mine liegen; jedes Token gab Deckung (auch das Minenfeld).
- **Kampfmittel:** Minenfeld, Stacheldraht, Panzersperre, Granattrichter, Nebel, Giftgas, Leuchtmunition; schweres Steilfeuer (III–V) reißt Trichter und sprengt Mine und Draht.
- **Neue Karten (neutral, noch ohne Motiv):** Drahtverhau, Höckersperre, Gasangriff, Leuchtkugeln, Scheinmine. Maskenplatte schützt gegen Gas.
- **Darstellung:** zwei Schichten mit Zeichen und Zählern (2× Ladungen, 2Z Züge) und Tooltip.
- **KI:** wählt Felder je nach Kampfmittel und Gegner, räumt vor Durchbrüchen, verlässt Gasfelder.
- **Katalog:** 1.757 Karten-IDs (1.714 Deckkarten, 36 Doktrinen, 7 Token).
- **Offline:** sw.js Cache divcmd-alpha49l.
- **Version 0.712** an allen bekannten Stellen.

## 0.710 Alpha – 20.12.2026

Gefechtsregeln angepasst (t386): 7 Handkarten und 10 Siegpunkte statt 5. Kartenwerte und Kartenbibliothek unverändert.

- **Handkarten (Gefecht):** Starthand `hand_start` von 5 auf 7 angehoben (`max_hand` bleibt 7; Mulligan zieht 7).
- **Siegpunkte (Gefecht):** `trophy_vp_to_win`, `vp_to_win` und `VP_WIN` von 5 auf 10 angehoben.
- **HUD:** Siegpunkt-Frontskala (`#sp-front`) stellt bei mehr als 5 SP zwei kompakte Fünferreihen dar, damit alle Auflösungen ab 1024×576 ohne Überlappung bleiben.
- **Andere Modi unverändert:** Kampagne/Roguelite halten eigene Grundregeln (Starthand 5, 5 SP, Boss 6 SP) über `roguelite.js`; Tutorial bleibt bei 5 SP (`tutorial/scenario.js`).
- **Offline:** `sw.js` Cache `divcmd-alpha49k`.
- **Version 0.710** an allen bekannten Stellen.

## 0.708 Alpha – 18.12.2026

Offiziersakte (Charakterwahl) neu geordnet (t381), damit mehr vom Hintergrundbild sichtbar ist. Spielregeln und Kartenwerte unverändert.

- **Desktop:** Drei Spalten statt eines großen, mittigen Kastens. Name, Nation, Person, Uniform, Kopfbedeckung, Narben und Blickrichtung stehen in einer schmalen, leicht durchscheinenden Spalte links; Porträt, Rangvorschau und „Akte anlegen“ stehen rechts. Die Bildmitte bleibt frei. Das Logo über der Akte ist auf diesem Bildschirm ausgeblendet.
- **Kompakter:** Nation in 4 Spalten, Person/Uniform/Kopfbedeckung mit flacheren Bildausschnitten; bei 1280 × 800 passt die ganze Auswahl ohne Scrollen.
- **Handy:** Die Fläche der Akte ist weniger deckend, der Hintergrund scheint durch; das Porträt ist im Hochformat etwas kleiner.
- **Offline:** `sw.js` Cache `divcmd-alpha49j`.
- **Version 0.708** an allen bekannten Stellen.

## 0.706 Alpha – 18.12.2026

Mützen-Layer für die übrigen 11 Nationen (t380): damit sind die Offiziersprofile aller 16 Nationen vollständig. Spielregeln und Kartenwerte unverändert.

- **Neue Layer:** Steinmark, Eldran, Dargan, Lyr, Theryn (Schirmmütze + Feldmütze) und Vael, Vesper, Namar, Orthea, Caldris, Merovan (Schirmmütze + Barett), je 256 RGBA-Layer (2 Uniformen × 4 Personen × 2 Typen × 16 Ränge) = 2.816 Dateien, 864 × 1152, unter `web/assets/portraits/oel_ketten/<nation>/<uniform>/<person>/muetzen/<typ>/NN_rang.webp`.
- **Stil:** Ölporträt-Stil der Basen; Farben, Metall und Abzeichen nach Lore je Nation; mit steigendem Rang prächtiger (Paspel, Kordeln, Stickerei am Schirm, größeres Abzeichen).
- **Einbindung:** Nationsmanifeste mit `headgear: "layers"`, `headgear_types` und `muetzen` je Person; `portrait-manifest.js` neu gebaut (6.528 Dateien). Die Offiziersakte zeigt bei allen 16 Nationen Ohne / Schirmmütze / Zweitmütze ohne „folgt“.
- **Tests:** `test_portraits_t349.js` erwartet jetzt Mützen bei allen 16 Nationen (16 × 408 Dateien).
- **Offline:** `sw.js` Cache `divcmd-alpha49i`.
- **Version 0.706** an allen bekannten Stellen.

## 0.704 Alpha – 17.12.2026

Kampagne: Feldzugkarte mit Provinzen und detailreichere Weltkarte (t378). Spielregeln, Kartenwerte und Freischaltplan unverändert.

- **Provinzen:** Jede der 16 Nationen hat 5 Provinzen nach ihrer Lore (`docs/nationen/LORE_NATIONEN.md`: Regionen, Städte, Hauptstadt), z. B. Lyr: Die Pässe, Hochweide, Die stummen Täler, Die Hütten und Werke und als letztes Gebiet das Eidtal mit Talbruck (Lyr hat keine Hauptstadt, das Eidtreffen gilt als Sitz). Geometrie: Voronoi-Zerlegung der Landesform, lückenlos und ohne Überlappung (`js/data/provinces.js`, erzeugt von `scripts/campaign/gen_provinces_t378.js`).
- **Gefechte = Provinzen:** Die 5 Gefechte eines Feldzugs (Gefecht, Gefecht, Elite, Gefecht, Boss) gehören 1:1 zu den Provinzen der Zielnation: Grenzprovinz an der eigenen Front zuerst, dann Richtung Landesinneres, die Hauptstadt ist die Entscheidungsschlacht (Boss). Jeder Sieg erobert die Provinz sofort; fällt die Hauptstadt, ist das ganze Land erobert (Beförderung, neue Karten, Front auf der Weltkarte wie bisher). Rasten finden in der zuletzt gesicherten Provinz statt.
- **Feldzugkarte:** Vergrößerte Ansicht der Zielnation mit eigenem Aufmarschraum, Provinzgrenzen, Namen, Städten, Gelände, Hauptstadt-Stern, Frontlinie (rückt mit jeder eroberten Provinz vor), Vormarschpfeilen, Info-Karte je Provinz (Gelände, Lore, Gefecht x von 5, Gegner-Stufe, Hauptstadt-Hinweis mit Belohnung) und Fortschrittsleiste. Die aktuell angreifbare Provinz startet per Knopf direkt das nächste Gefecht; im Hauptquartier startet sie den Feldzug.
- **Umschalten:** Reiter „Weltkarte“ / „Feldzugkarte“ im Hauptquartier (Vorschau jedes Ziels, auch über „Feldzugkarte …“ im Info-Feld der Weltkarte), im Feldzug Knopf „Weltkarte zeigen“ / „Feldzugkarte zeigen“.
- **Weltkarte detailreicher:** feinere Küsten und Grenzen, Küstenschraffur, Provinzgrenzen, Geländesignaturen je Provinz (Gebirge, Hügel, Wald, Sumpf, Steppe, Acker, Industrie, Küste, Stadt), Flüsse, 16 Hauptstädte mit Namen, Staatsgrenzen, Frontlinie um das eigene Reich, Planquadrate A–J/1–7, Rahmen, Windrose, Maßstab, Papierstruktur. Abgewiesene Vorstöße zeigen den weitesten Vorstoß („2/5“).
- **Niederlage:** Der Vorstoß endet in der umkämpften Provinz („Vorstoß abgewiesen“), beim nächsten Anlauf beginnt er wieder an der Grenze; Rang und Karten bleiben. Weitester Vorstoß in `territories[n].reached`.
- **Speicherstand:** `run.provinces` (Reihenfolge) und `node.province`; laufende Feldzüge aus 0.702 bekommen die Reihenfolge beim Laden, der Fortschritt bleibt.
- **Bildschirm:** Kampagnen-Bildschirm breiter (bis 1240 px); Handy: Karte über der Seitenleiste, größere Beschriftung.
- **Tests:** `test_campaign_t370.js` prüft alle 16 Nationen (Provinzen, Hauptstadt laut Lore, lückenlose Geometrie, Grenzen, Eroberungsreihenfolge aus Sicht jedes Nachbarn), Eroberung bis zur Hauptstadt, Niederlage und Ladeweg alter Läufe (873 Prüfungen). `ui-kampagne` prüft Weltkarten-Details, Feldzugkarte in Vorschau und Feldzug, Eroberung der Grenzprovinz und Landeroberung über die Hauptstadt.
- **Offline:** `sw.js` Cache `divcmd-alpha49h`, `js/data/provinces.js` in der App-Hülle.
- **Version 0.704** an allen bekannten Stellen.

## 0.702 Alpha – 17.12.2026

AP beider Seiten in der Kopfleiste (t377, Rückmeldung zum Gefechtsstand aus 0.700). Spielregeln und Kartenwerte unverändert.

- **AP in der Kopfleiste:** Die Aktionspunkte beider Seiten stehen jetzt kompakt in der oberen Leder-Lagetafel: eigene AP links neben der Siegpunkt-Frontskala, AP des Gegners rechts daneben (gespiegelt, rötlich getönt). Große Messingzahl, Befehlsmarken als Münzen (`hud-token.webp`) mit leeren Mulden für ausgegebene AP, Stempel „am Zug“ auf der Seite am Zug, rote Zahl und „erschöpft“ bei 0 AP.
- **Mehr Platz für Karten:** Das große Befehlspult neben der Hand und die Stabsplakette in der Gegnerleiste entfallen. Die Hand hat unten wieder die volle Breite, Deck und Friedhof sitzen entspannter. Die frühere Stapelung von Deck und Friedhof unter 1700 px ist nicht mehr nötig.
- **Plaketten erhalten:** `#ap0`/`#ap1` bleiben mit ihrem Text („N AP“, „SP a/b“, „Hand n · Deck n“) im DOM, nur optisch kompakt; Tests und Tutorial finden sie weiter. Tutorial-Schritte zu den AP zeigen auf `#ap0` in der Kopfleiste.
- **Handy und 2,5D:** Kopfleiste [AP Spieler | SP | AP Gegner] plus Zuganzeige, auch in der 2,5D-Ansicht auf schmalen Geräten; auf sehr schmalen Handys ohne Siegpunkt-Orden.
- **Offline:** `sw.js` Cache `divcmd-alpha49g`.
- **Version 0.702** an allen bekannten Stellen.

## 0.700 Alpha – 16.12.2026

Gefechtsstand am Spieltisch (t374). Spielregeln und Kartenwerte unverändert.

- **Leitidee:** Das HUD sind Gegenstände auf dem Kartentisch im Stabszelt statt Statuszeilen am Rand. Aktionspunkte und Siegpunkte sitzen dort, wo der Kommandeur beim Befehlen hinschaut.
- **Befehlspult (AP, eigene Seite):** Die eigene Plakette (`#ap0`/`#ap1` des Betrachters) liegt jetzt in `#cmd-me` direkt rechts neben der Hand: große Messingzahl, darunter die Befehlsmarken als Münzen (`hud-token.webp`); ausgegebene Marken bleiben als leere Mulde sichtbar, bei 0 AP rote Zahl und „erschöpft“. Stempel „am Zug“ im Pult.
- **Siegpunkt-Frontskala (SP):** Neue Anzeige `#sp-front` mitten in der Kopfleiste: eigene Orden links (füllen sich zur Mitte), Ziel als Messingscheibe in der Mitte, Gegner rechts (rötliche Orden, `hud-medal.webp`); ein Punkt vor dem Sieg leuchtet die Zahl.
- **Stabsplakette (Gegner):** Gegnerplakette in `#cmd-foe` in der Gegnerleiste mit seinen Marken (Reserve für Feindkontakt) und Hand/Deck.
- **Lagetafel und Befehlsspalte:** Kopfleiste als Leder-Lagetafel mit Messingkante; Befehlsspalte als Lederpanels mit Messingschildern und Nieten; Zugende als Messing-Befehlsstempel mit Siegel. Bis 1700 px Breite liegen Deck und Friedhof übereinander, damit Hand und Pult Platz haben.
- **Handy:** Frontskala kompakt in der Kopfleiste, Befehlspult statt Namensschild über der Hand, Stabsplakette kompakt in der Gegnerleiste. 2,5D-Ansicht angepasst.
- **Grafiken:** `assets/ui/hud-token.webp`, `hud-medal.webp`, `hud-brass.webp`, `hud-leather.webp` (zusammen rund 27 KB). Offline: `sw.js` Cache `divcmd-alpha49f`, die vier Grafiken in der App-Hülle.
- **Tutorial:** Schritt „Ihr Auftrag: 5 Siegpunkte“ zeigt auf die Frontskala.
- **Tests:** `test_table_hud_t279.js` prüft Befehlspult, Stabsplakette, Frontskala, Grafiken und Cache; Cache-Name in allen Tests; Hilfsskript `tools/hud_shots_t374.mjs` für Vorher/Nachher-Bilder.
- **Version 0.700** an allen bekannten Stellen.

## 0.698 Alpha – 16.12.2026

Grafik und Musik nach Updates repariert (t373). Spielregeln und Kartenwerte unverändert.

- **Ursache:** Seit 0.688 lud der Service Worker bei jeder Installation, also nach jedem Versionswechsel, die App-Hülle und alle 1.746 Karten-Kleinbilder (1.851 Dateien) auf einmal neu und warf dabei den Kartenbild-Cache weg. Diese Anfragen konkurrierten mit den Bildern und der Musik der offenen Seite. Außerdem liefen Musik (WAV, 20–50 MB je Stück) und Titelvideo über den Service Worker: Er legte sie als ganze Antwort in den Cache und beantwortete daraus auch Teilanfragen (Range). Solange er Musik oder Video streamte, konnte ein neuer Service Worker nicht übernehmen.
- **`sw.js` (Cache `divcmd-alpha49e`):** Installation lädt nur die App-Hülle (ASSETS). Kleinbilder in versionsfestem Cache `divcmd-thumbs-1`, im Hintergrund nachgeladen (Nachricht `dc-warm` 20 s nach dem Start, höchstens 2 Anfragen gleichzeitig). Kartenbilder in versionsfestem `divcmd-cards-1` (genaue URL). Audio, Video und jede Range-Anfrage gehen ohne Service Worker direkt an den Browser. Alle übrigen Anfragen Netz zuerst, Cache nur als Offline-Rückfall; nur vollständige 200-Antworten werden gespeichert. Alte Caches werden beim Aktivieren gelöscht.
- **Neuer Test `tests/playwright_media_t373.mjs` (`npm run media-play`, Gate `media-play`):** alter SW aus v0.692 installiert, Update auf den aktuellen, Spiel neu geöffnet; frische Installation. Prüft Bilder (keines mit naturalWidth 0) auf Titel, Kampagne und Bibliothek, Menümusik spielbereit innerhalb 10 s, zwei Musikstücke laden, springen ans Ende und spielen, Audio/Video nicht über den SW, alte Caches gelöscht. `playwright_offline_t367.mjs` an die Hintergrund-Kleinbilder angepasst.
- **Version 0.698** an allen bekannten Stellen.

## 0.696 Alpha – 12.12.2026

Weltkarte der Kampagne (t372). Spielregeln und Kartenwerte unverändert.

- **Neu `web/js/data/worldmap.js` (DCWorldMap):** Kontinent mit 16 aneinandergrenzenden Gebieten (Voronoi-Zerlegung, Daten fest eingetragen), Nachbarschaften, Küsten, Flüssen (Dargan/Sahr, Eldran), Gebirge Lyr, Inseln Namar, Kompassrose und Maßstab; SVG ohne externe Abhängigkeiten. Lage nach `docs/nationen/LORE_NATIONEN.md` (Raumtypen der Nationen).
- **Gebietsmechanik (`campaign.js`):** Heimat, erobert, verloren, angreifbar, nicht erreichbar. Angreifbar sind Nachbarn der Heimat und eroberter Gebiete; jeder Feldzug geht gegen das gewählte Zielgebiet (alle Gegner aus dieser Nation). Sieg = erobert (Rangabzeichen), Niederlage/Aufgeben = Vorstoß abgewiesen (Gebiet verloren, bleibt angreifbar). 15 Siege = alle 15 Gebiete = GFM; danach freie Feldzüge auf jedes Gebiet. Speicherstand `dc_campaign` um `territories`, `lostRegions`, `target`, `history` erweitert; Stände aus 0.694 bekommen je Rang ein erobertes Gebiet nachgetragen.
- **Bildschirm (`campaign-ui.js`):** Weltkarte im Hauptquartier mit Info-Feld (Status, Gegnerstufe, Siege/Niederlagen, Belohnung), Legende, Zielwahl per Klick und Knopf „Feldzug gegen … beginnen“; im Feldzug Zielanzeige und Umschalten Weltkarte ↔ Knoten; Sieg-/Niederlagenmeldung nennt das Gebiet.
- **Offline:** `sw.js` Cache `divcmd-alpha49d`, ASSETS mit `worldmap.js`.
- **Tests:** `test_campaign_t370.js` (512 Prüfungen, neu: Karte, Status, Zielwahl, Sieg/Niederlage, Migration), Kampagnen-Schritt in `playwright_ui_play.mjs` (Weltkarte, Zielwahl, verloren, erobert), Cache-Name in allen Tests.
- **Version 0.696** an allen bekannten Stellen.

## 0.694 Alpha – 10.12.2026

Kampagne, Etappe K1 (t370). Spielregeln und Kartenwerte unverändert; neuer Modus ersetzt den eigenständigen Roguelite.

- **Konzept überarbeitet** (`docs/design/KAMPAGNE_MODUS.md`) nach den 10 Entscheidungen: Rang je gewonnenem Feldzug, Freischaltung einzelner Karten, Reset bei Niederlage, freie Feldzüge als GFM, Booster als Vorgriff auf den nächsten Rang, Diplomatie als spätere Soforteinsatz-Etappe, Roguelite in die Kampagne integriert.
- **Neu `web/js/data/campaign.js` (DCCampaign):** 16 Ränge, Freischaltplan je Nation (Rothain und Steinmark festgeschrieben, übrige 14 nach Vorlage): 10 Startkarten (4 Infanterie, 1 Aufklärer, 2 Soforteinsätze, 2 Ausrüstungen, 1 Unterstützung, alle Bronze), 6 Karten je Beförderung, Mörser mit Leutnant, Panzer mit Oberleutnant, Gold zuletzt; als GFM alle 100. Auto-Deck (20–30 Karten nach Rang), Deck anpassen (15–40), Gegnerstärke nach Rang, Speicherstand `dc_campaign`, alter `dc_roguelite`-Stand wird verworfen.
- **Neu `web/js/ui/campaign-ui.js`** (ersetzt `roguelite-ui.js`): Nationswahl, Hauptquartier mit Porträt im Rang, Bestand x/100, Booster 1 aus 3, Deck anpassen, Vorschau der nächsten Beförderung; Feldzug mit Run-Karte, Belohnung, Rast; Beförderungs- und Niederlagenbild.
- **Roguelite-Lauf-Engine** (`roguelite.js`): `newRun` mit Feldzug-Deck, Belohnungspool und Stufen-Obergrenze; `encounterFor` liefert den Kampagnen-Rang fürs Porträt.
- **Offiziersakte:** Dienstgrad nicht mehr frei wählbar; gespeichert wird der höchste Kampagnen-Rang (sonst Fähnrich), Rangknöpfe nur Vorschau.
- **Menü:** „Kampagne“ statt „Roguelite“; Endbild-Knopf „Weiter zum Feldzug“.
- **Offline:** `sw.js` Cache `divcmd-alpha49c`, ASSETS mit `campaign.js` und `campaign-ui.js`.
- **Tests:** neu `tests/test_campaign_t370.js` (455 Prüfungen); `test_roguelite_t365`, `test_sw_assets_t367`, Kampagnen-Schritt in `playwright_ui_play.mjs` (auch `DC_UI_ONLY=kampagne`), `playwright_offline_t367.mjs` angepasst; Cache-Name in allen Tests.
- **Version 0.694** an allen bekannten Stellen.

## 0.692 Alpha – 10.12.2026

Kampagnen-Konzept (t369, reine Doku-Version, Gewicht +0,002 als Planung; kein Spielcode). Spielregeln, Kartenwerte und Balance unverändert.

- **Neu `Division_Command/docs/design/KAMPAGNE_MODUS.md`:** Konzept für die Kampagne, aufbauend auf dem Roguelite (0.684–0.690) und dem Plan vom 04.12.2026. Ein Roguelite-Lauf ist ein Feldzug; die Kampagne ist die Laufbahn über 3 Akte × 3 Feldzüge je Nation. Start als Fähnrich mit 15 Karten + 1 Doktrin. Dauerhafter Armeebestand, Lauf-Deck nur im Feldzug; nach einer Niederlage bleiben Bestand, Rang und Freischaltungen.
- **Freischaltsystem:** 8 Zweige (Infanterie, Panzer, Artillerie, Aufklärung, Elite, Unterstützung, Soforteinsätze, Ausrüstung), Booster Packs (5 Karten), Offiziersfähigkeiten, Medaillen, Diplomatie (neutrale Karten, Bündnisse, fremde Doktrinen).
- **Rangaufstieg:** 16 Stufen mit den vorhandenen Offiziersporträts; Verdienst aus Siegen; Kampagnen-Rang getrennt vom frei wählbaren Rang der Offiziersakte (Vorschlag).
- **Pro Nation:** Vorlage + Daten (Startzweig, Gegnerreihenfolge, Verbündete, Texte aus der Lore), keine 16 handgeschriebenen Storys.
- **Etappen** K1–K7 (grob 10–15 Sitzungen) und **10 offene Entscheidungen** mit Empfehlung.
- **Verlinkt** in `docs/README.md` und `docs/current_state.md` (VS-15).
- **Version 0.692:** `VERSION`, READMEs, `LIESMICH.txt`, `file_version_info.txt`, `server.py`, `web/index.html`, `app.js`, `version.js`; Versionsprüfungen in `tests/test_balance_t240.js` und `tests/playwright_funcs_t283.mjs`. `sw.js` unverändert.

## 0.690 Alpha – 10.12.2026

Soforteinsätze im eigenen Zug, Vergrößern in Auswahlen, Ablehnungsgründe (t368, Gewicht +0,002). Auslöser: Spieltest-Export des Nutzers (10 Partien). Spielregeln und Kartenwerte unverändert; die Regel „Soforteinsätze im eigenen Zug und als Reaktion mit AP-Reserve“ (RULES §17, §18, §20.1) gilt wie bisher, die Oberfläche setzte sie nur für Ziele auf dem Gegner um.

- **Ursache „funktioniert nur über Reaktion“:** Im eigenen Zug bot die Oberfläche für Soforteinsätze nur das Ziehen auf ein gegnerisches Feld an. Soforteinsätze ohne Ziel und mit eigenem Ziel (Treueeid, Märtyrersegen, Schutzblatt, Zweite Linie, Methodischer Vorstoß u. a.) nahmen alle Felder mit „Dieses Feld nimmt die Karte nicht“ nicht an; nur das Reaktionsfenster (Dialog mit Karten) spielte sie. Die Engine erlaubte sie im eigenen Zug schon immer.
- **Neu im eigenen Zug und in der Reaktion:** Karte antippen → Leiste „Jetzt spielen · Ansehen · Abbrechen“ mit Name, Kosten, Zeitpunkt (eigener Zug/Reaktion) und Grund, falls es nicht geht. Ohne Ziel öffnet die Engine die Zielwahl. Ziehen/Antippen eines Feldes funktioniert jetzt für jedes Feld (eigene Einheit, Gegner, Support); Abschnitts-Soforteinsätze wie bisher. Ansehen der Handkarte (Doppelklick/Rechtsklick) hat nun ebenfalls die Karte im Blick.
- **Vergrößern in jeder Auswahl:** Zielwahl, Reaktionsfenster („Feindkontakt“) und Bot-Reaktionsfenster: Lupe an jeder Karte, Rechtsklick, langes Drücken, Taste V. Die große Karte liegt über dem Dialog (`#inspect.over-dialog`, z-index 95), Escape schließt nur die Ansicht, die Auswahl bleibt; der Countdown der Bot-Reaktion pausiert. Zielkarten zeigen ATK/DEF mit Änderungen (▲ grün, ▼ rot), die Stellung (z. B. C1) und den Namen; Tooltip nennt die gedruckten Werte. Oben im Dialog: „Gespielt: <Karte> – ansehen“ bzw. Angreifer und Ziel mit Werten. Zielkarten etwas größer (92×128).
- **Ablehnungsgründe:** neu `engine.explainPlay(pid, uid)` (Probelauf auf einer Kopie, ändert nichts) liefert Zeitpunkt, nötige Wahl oder Grund („Zu wenig AP (x/y)“, „Nur Soforteinsätze sind außerhalb deines Zuges spielbar“, „Kein gültiges Ziel“, „Nur als Reaktion – gerade läuft kein passender Angriff“, „Erst die offene Auswahl abschließen“). Die Oberfläche zeigt den Grund als Hinweis, kurzen Toast und Zeile im Protokoll (✋ Nicht möglich – …); abgelehnte Aktionen der Engine ebenso.
- **Fehler behoben:** (1) Pakt-Unterstützung („Uralter Pakt“): die Zielwahl stürzte ab (`src.flags` auf einem Fundort statt der Instanz), die Auswahl blieb offen, 34 Fehlschläge in einer Partie. (2) Scheiterte das Ausspielen (z. B. Verfahrensbruch „Ziel erfüllt die Bedingung nicht“), blieben die AP weg: `_actPlayGuarded` stellt AP, Rabatte und Handkarte wieder her.
- **Playtest-Log:** Einträge haben jetzt `card`, `targetCard` und `ctx` (Phase, eigener Zug/fremder Zug, AP vorher, offene Auswahl, Handkartennamen des Menschen); von der Oberfläche abgelehnte Versuche stehen mit `ui: true`, `via` und Begründung im Log. Auswerter `scripts/playtest/analyze_playtest_logs.mjs` zeigt „Abgelehnte Aktionen des Menschen“. Doku `docs/technik/PLAYTEST_LOGS.md` (Abschnitt „Was im Export steht“).
- **Tests:** neu `tests/test_instants_t368.js` (in `npm test`: alle Soforteinsätze im eigenen Zug und mit leerem Feld, kein AP-/Kartenverlust nach Fehlschlag, Probelauf = echtes Spielen, Pakt, Begründungen, Logger); `tests/playwright_ui_play.mjs` neuer Schritt `runInstants` (Leiste, Zielwahl mit Zoom per Lupe/Escape/Rechtsklick/langes Drücken, Reaktionsfenster, Toast, Protokoll, Playtest-Log; allein mit `DC_UI_ONLY=instant`; Screenshots nach `/workspace/dc-t325-shots/`), `tests/playwright_botseq_t291.mjs` prüft den Zoom im Bot-Reaktionsfenster.
- **Service Worker:** `sw.js` unverändert (Cache `divcmd-alpha49b`): Code-Dateien werden online per Netzwerk-zuerst nachgeladen und im Cache ersetzt; keine neuen Dateien. `test_sw_assets_t367.js` grün.
- **Version 0.690:** `VERSION`, READMEs, `LIESMICH.txt`, `file_version_info.txt`, `server.py`, `web/index.html` (inkl. Hilfe-Abschnitt Version), `app.js`, `version.js`; Versionsprüfungen in `tests/test_balance_t240.js` und `tests/playwright_funcs_t283.mjs`.

## 0.688 Alpha – 10.12.2026

Offline-Betrieb repariert (t367, Gewicht +0,002): Das Spiel samt Roguelite läuft wieder offline. Spielregeln, Kartenwerte und Balance unverändert. Der Nutzer hat die Änderung an `web/sw.js` ausdrücklich erlaubt.

- **Ursache:** `web/sw.js` listete `./assets/icon-512.png` im Vorab-Cache; diese Datei gibt es nicht. Weil die Installation `addAll` nutzte (alles oder nichts), brach sie ab: Der Service Worker wurde nie aktiv, der Cache blieb leer. Zusätzlich fehlten fast alle Skripte und Stylesheets im Vorab-Cache, und Skripte, die `index.html` mit `?v=…` lädt, wurden im Cache ohne Parameter abgelegt.
- **Vorab-Cache:** Jede Datei wird einzeln abgelegt; eine fehlende Datei verhindert die Installation der übrigen nicht mehr. Aufgenommen sind alle per `<script>` und `<link>` geladenen Dateien aus `index.html` (darunter `js/data/roguelite.js`, `js/ui/roguelite-ui.js`, `library.js`), `manifest.json`, Hintergrundbilder von Titel und Einrichtung, Tischgrafiken, ein Offiziersporträt und vier Kartenminiaturen aus der Hilfe: 104 Dateien statt 36. Entfernt: `./assets/icon-512.png`.
- **Kartenbilder:** Die 1.746 Kleinbilder (`assets/cards/faces-v2-thumb`, ca. 44 MB) werden vorab gecacht. Volle Kartenvorderseiten (ca. 366 MB) kommen bei Bedarf in einen Laufzeit-Cache mit Obergrenze 400; fehlen sie offline, zeigt das Spiel das Kleinbild gleichen Namens.
- **Cache-Name:** `divcmd-alpha49a` → `divcmd-alpha49b`. Beim Aktivieren werden alle anderen Caches gelöscht (wie bisher). Anfragen werden ohne Versionsparameter verglichen (`ignoreSearch`). Nicht geladene Nicht-Navigations-Dateien liefern einen Fehler statt `index.html`.
- **`manifest.json`:** Verweis auf das fehlende `assets/icon-512.png` entfernt.
- **Tests:** neu `tests/test_sw_assets_t367.js` (in `npm test`): prüft, dass jedes per `<script>`, `<link>` bzw. `url()` aus `index.html` und `css/*.css` geladene Modul und Bild im Offline-Cache steht, dass alle Cache-Einträge auf der Platte existieren, Cache-Name, Aufräumen und `ignoreSearch`. Neu `tests/playwright_offline_t367.mjs`: online laden, Service Worker aktiv, offline neu laden, Roguelite starten, Belohnungswahl mit Bildern. Neun Tests, die den Cache-Namen prüften, auf `divcmd-alpha49b` angepasst.
- **Version 0.688:** `VERSION`, READMEs, `LIESMICH.txt`, `file_version_info.txt`, `server.py`, `web/index.html` (inkl. Hilfe-Abschnitt Version), `app.js`, `version.js`; Versionsprüfungen in `tests/test_balance_t240.js` und `tests/playwright_funcs_t283.mjs`.

## 0.686 Alpha – 10.12.2026

Roguelite-Nachbesserung (t366, Gewicht +0,002): Kartenbilder im Roguelite-Bildschirm und genau 1 Doktrin im Roguelite. Gefecht, Kartenwerte und Balance unverändert. Design: `Division_Command/docs/design/ROGUELITE_MODUS.md` (Abschnitte 5, 6, 8, 12).

- **Kartenbilder:** Deck, Belohnungswahl (1 aus 3, Elite 1 aus 4), Rast (Nachschub, Karte abgeben), Doktrinwahl und Startdeck-Übersicht zeigen die echte Kartenvorderseite wie in der Bibliothek (neue Funktion `DCLib.faceHtml`). Raster mit Bildlauf; „Ansehen“ öffnet die große Kartenansicht der Bibliothek.
- **Genau 1 Doktrin im Roguelite** (Nutzerentscheidung): wählbar beim Laufstart aus den beiden Nationsdoktrinen (voreingestellt die erste). Die Kombination zweier Doktrinen gibt es nur im Gefecht. Gegnerdecks haben ebenfalls 1 Doktrin.
- **Elite:** statt einer zweiten Doktrin 1 aus 4 Karten, nur Silber/Gold (vorläufig).
- **Meta:** Freischaltung „beide Doktrinen nach dem ersten Sieg“ entfernt; nur noch Zähler.
- **Deckregel Roguelite:** 15–60 Karten und genau 1 Doktrin (`DC_deckRulesForMode`); Gefecht unverändert 60 + 2.
- **Migration:** Stände aus 0.684 mit 2 Doktrinen werden beim Laden auf die erste gekürzt; offene Doktrinwahl verworfen; entfernte Freischaltung gestrichen.
- **Tests:** `test_roguelite_t365.js` erweitert (389 Prüfungen: Doktrinwahl, Deckregel, Elite, Migration, Kartendarstellung); Roguelite-Schritt in `playwright_ui_play.mjs` prüft Doktrinwahl, geladene Kartenbilder, Elite 1 aus 4 und die Migration.
- **Version 0.686:** `VERSION`, READMEs, `LIESMICH.txt`, `file_version_info.txt`, `server.py`, `web/index.html` (inkl. Hilfe-Abschnitt Version), `app.js`, `version.js`; Versionsprüfungen in `tests/test_balance_t240.js` und `tests/playwright_funcs_t283.mjs`. `web/sw.js` unverändert.

## 0.684 Alpha – 10.12.2026

Roguelite-Modus, erste spielbare Version (t365, Gewicht +0,002: neuer Modus; Gefecht, Kartenwerte und Balance unverändert). Konzept und vorläufige Entscheidungen: `Division_Command/docs/design/ROGUELITE_MODUS.md`.

- **Neuer Menüpunkt „Roguelite“:** Nation wählen, Lauf starten; Startdeck 20 Karten (nur Bronze, max. 2 Kopien) + 1 Nationsdoktrin; Run-Karte mit 7 Knoten (Gefecht, Gefecht, Rast, Elite, Gefecht, Rast, Boss) gegen den vorhandenen Bot mit steigender Stärke (Schloter → Test, Gegnerdeck 20 → 40); Belohnung „1 aus 3“ nach Bronze/Silber/Gold-Gewichten, nach der Elite zusätzlich die zweite Doktrin; Rast: Nachschub oder Karte abgeben; Niederlage, Remis oder Aufgeben beendet den Lauf; leichte Meta (Zähler, nach dem ersten Sieg Start mit beiden Nationsdoktrinen). Alle Werte vorläufig.
- **Bausteine für die Kampagne:** Knotendefinitionen, Belohnungen und Regel-Modifikatoren (`{ id, label, rules }`, z. B. Boss „6 Siegpunkte“, „+1 AP“ nur als Modifikator) in `web/js/data/roguelite.js` (ohne DOM); `app.js` reicht `rules` pro Partie an die Engine durch (`dcStart({ roguelite })`).
- **Deckgröße pro Modus:** `DC_checkDeckForMatch(cards, doctrines, catalog, mode)` und `DC_deckRulesForMode`; Gefecht unverändert genau 60 + 2 (gleiche Meldungen), Roguelite 15–60 Karten und 1–2 Doktrinen.
- **Speichern:** `localStorage` `dc_roguelite` je Offiziersakte, nach jedem Schritt; Fortsetzen nach Neuladen; „Spielstand zurücksetzen“ kennt den Schlüssel.
- **Endbild:** in Roguelite-Partien „Weiter zum Lauf“ statt „Erneut spielen“.
- **Tests:** neu `tests/test_roguelite_t365.js` (324 Prüfungen: Startdeck aller 16 Nationen, Deckgröße pro Modus, Run-Karte, Belohnungen, Rast, Niederlage, Meta, Speichern/Laden, Headless-Partien 20 gegen 20 und 20 gegen 40) in `npm test` (jetzt 68 Dateien); Roguelite-Schritt in `tests/playwright_ui_play.mjs` (Start, Fortsetzen nach Neuladen, Partie 20 gegen 20, Aufgeben, „Weiter zum Lauf“, Belohnung).
- **Version 0.684:** `VERSION`, READMEs, `LIESMICH.txt`, `file_version_info.txt`, `server.py`, `web/index.html` (inkl. Hilfe-Abschnitt Version), `app.js`, `version.js`; Versionsprüfungen in `tests/test_balance_t240.js` und `tests/playwright_funcs_t283.mjs`. `web/sw.js` unverändert (siehe Hinweis in `current_state.md`).

## 0.682 Alpha – 09.12.2026

Dokumentations-Bereinigung (t364, Gewicht +0,002: reine Doku, keine Code-, Regel-, Karten-, Balance- oder Grafikänderung). Grundlage ist eine vollständige Prüfung des Spiels auf Stand 0.680 (CI grün, `npm test` 67 Dateien grün, Headless-Lauf `ui-play` ohne Konsolenfehler).

- **`current_state.md`:** Version, Katalog-Aufschlüsselung (1.746 Karten-IDs = 1.709 Deckkarten + 36 Doktrinen + 1 Token), Testzahl überall 67, Porträtstand (Ölketten aller 16 Nationen, Mützen bei 5 von 16), VS-08 bereinigt, VS-14 mit korrekter Angabe zu `file_version_info` (Version wird je Release mitgezogen), Prozentwertung von t271 als historisch markiert, neue offene Punkte (Karteneditor im EXE-Paket, Repo-Größe, `test_tex_seeds_t315.py` nicht in der CI, Service-Worker-Cache ohne Obergrenze).
- **Roguelike-Plan:** `docs/ROGUELIKE_KAMPAGNE_PLAN.md` in `docs/README.md`, `current_state.md` und VS-15 verlinkt; Widersprüche zu den Festlegungen (Seltenheit, Deckgröße 40 vs. 60 + 2, Rang-Boni vs. AP-Regel, Rang aus Siegen, Speicherort) als offene Entscheidungen vermerkt. Der Plan selbst ist unverändert.
- **`Division_Command_Dokumentation.md`:** auf Alpha 0.682 gebracht; Abschnitt 7 als historische Momentaufnahme gekennzeichnet. Das **PDF wurde nicht neu erzeugt**, weil es im Repo kein Erzeugungsskript gibt; es trägt weiter „Alpha 0.6b“.
- **Porträtdokumente:** `PORTRAIT_OEL_KETTEN.md` (Bestand und Einbindung alle 16 Nationen, 128 Ketten, 3712 Dateien) und `PORTRAIT_RANG_AUFWERTUNG.md` (Überblick der offenen Schwächen) abgeglichen.
- **Version 0.682:** `VERSION`, READMEs, `LIESMICH.txt`, `file_version_info.txt` (filevers/prodvers), `server.py`, `web/index.html` (inkl. Hilfe-Abschnitt Version), `app.js`, `version.js`; Versionsprüfungen in `tests/test_balance_t240.js` und `tests/playwright_funcs_t283.mjs`. `web/sw.js` unverändert.

## 0.680 Alpha – 09.12.2026

Offiziersporträts für Theryn (t363, Gewicht +0,002: neue Assets, keine Regeländerung). Damit haben alle 16 Nationen Ölketten. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Theryn-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`masse` = rotbraune Massenjacke, zweireihig mit Messingknöpfen; `glaube` = schlichte Glaubensjacke mit glattem Balken, einreihig mit Stehkragen) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer).
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Theryn): warmes mattes Messing, Kernsymbol Ring mit Flamme auf Schulterstücken, Kragen, Brust und Epauletten, Fangschnur und Aiguillette, Epauletten mit Fransen, Kragenstickerei, Halsmedaille, Brustplaketten (1 → 2 → 3), Halsorden am Cremeband, Feldmarschall-Schärpe Bernstein/Dunkelrotbraun/Creme mit gekreuzten Marschallstäben, Generalfeldmarschall-Amtskette mit Anhänger (Ring mit Flamme).
- **Ohne Komposit:** alle 16 Stufen als Bild-Edit der Vorstufe derselben Kette.
- **Gleiches Gesicht, gleicher Hautton:** je Rang Hautmessung gegen R01 (Helligkeit und ΔE); Ausreißer mit „heller/dunkler“-Varianten neu erzeugt. Restdrift siehe Schwächen im Abschnitt Theryn.
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Kreuze, Hakenkreuze, Eiserne Kreuze, Vögel/Adler, Tierfiguren, Sterne, Kronen und Gold geprüft. Gekreuzte Marschallstäbe R15/R16 laut Rangplan gewollt. Gefundene kreuzartige Formen wurden vor dem Commit per Bild-Edit entfernt: Flammen mit Querbalken bei `masse` m1/m2 und `glaube` f2 (R03–R16) sind jetzt schlichte Tropfen im Ring, die sternartige Epaulettenmarke bei `masse` m1 (R08–R14) ist weg, bei `glaube` f2 R15/R16 und `masse` f2 R15/R16 sind die Stäbe echte, diagonal gekreuzte Messingstäbe. Nebenwirkung: Knöpfe teils als Tropfen (siehe Abschnitt Theryn).
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Theryn „folgt“ (Zweitmütze wäre die Feldmütze).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `theryn`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Rotbraune Massenjacke / Schlichte Glaubensjacke mit glattem Balken). Manifest jetzt 16 Nationen, 128 Ketten, 3712 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 128 Ketten, 3712 Dateien, 16 Nationen mit Ölkette, Steinmark bis Theryn (elf Nationen) ohne Mützen; das Beispiel „Nation ohne Assets → Rückfall“ nutzt jetzt eine unbekannte Nations-ID, da keine Nation mehr „folgt“. Versionsprüfungen auf 0.680 (inkl. maskierter Regex in `test_balance_t240.js` und `playwright_funcs_t283.mjs`). Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.678 Alpha – 09.12.2026

Offiziersporträts für Merovan (t362, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Merovan-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`expedition` = sandfarbener Expeditionsrock mit heller Paspel, Umschlagkragen, Brusttaschen, cremefarbenem Hemd und brauner Krawatte; `marsch` = Marschjacke mit Stehkragen) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer).
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Merovan): mattes Messing, Kernsymbol Ring mit Pfeil auf Schulterstücken, Kragen, Brust und Epauletten, Fangschnur und Aiguillette, Epauletten mit Fransen, Kragenstickerei, Halsmedaille, Brustplaketten (1 → 2 → 3, teils mit Strahlen), großer Halsorden am Cremeband, Feldmarschall-Schärpe Creme/Sand/Schiefer mit gekreuzten Marschallstäben, Generalfeldmarschall-Amtskette mit Anhänger (Ring mit Pfeil).
- **Ohne Komposit:** alle 16 Stufen als Bild-Edit der Vorstufe derselben Kette.
- **Gleiches Gesicht, gleicher Hautton:** je Rang Hautmessung gegen R01 (ΔE); Ausreißer neu erzeugt.
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Kreuze, Hakenkreuze, Eiserne Kreuze, Vögel/Adler, Tierfiguren, Sterne, Perlen, Kronen und Gold geprüft: keine Treffer. Die gekreuzten Marschallstäbe von R15/R16 sind laut Rangplan gewollt.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Merovan „folgt“ (Zweitmütze wäre das Barett).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `merovan`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Expeditionsrock mit heller Paspel / Marschjacke). Manifest jetzt 15 Nationen, 3560 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 120 Ketten, 3560 Dateien, Steinmark, Vael, Vesper, Eldran, Namar, Orthea, Dargan, Lyr, Caldris und Merovan ohne Mützen; Beispiel für „Nation ohne Assets“/„folgt“ ist jetzt Theryn. Versionsprüfungen auf 0.678 (inkl. maskierter Regex in `test_balance_t240.js` und `playwright_funcs_t283.mjs`). Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.676 Alpha – 09.12.2026

Offiziersporträts für Caldris (t361, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Caldris-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`institut` = blassgrüner Institutionsrock, Stehkragen, einreihig; `sanitaet` = Sanitätsjacke mit dunklerem Umschlagkragen, Brusttaschen, hellem Hemd und grüner Krawatte) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer).
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Caldris): blasses Neusilber, Kernsymbol Schild mit offener Hand auf Schulterstücken, Kragen, Brust und Epauletten, Fangschnur und Aiguillette, Epauletten mit Fransen, Kragenstickerei, Halsmedaille, Strahlen-Brustplaketten (1 → 2 → 3), Feldmarschall-Schärpe heilgrün/weißgrau mit gekreuzten Marschallstäben, Generalfeldmarschall-Amtskette mit Anhänger (Schild mit offener Hand).
- **Weniger Komposite:** Komposit nur an einer Stelle (R15 `institut` f2, rechtes Schulterstück aus einem zweiten Lauf derselben Person); R10 Plaketten per Vergrößerung nachkomponiert. Sonst alle Aufwertungen R11–R16 ohne Komposit (Kurzprompts mit genau einer bis drei Änderungen).
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Kreuze (auch medizinische), Hakenkreuze, Eiserne Kreuze, Schlange/Äskulapstab, Siegel, Vögel/Adler, Tierfiguren, Sterne, Kronen und Gold geprüft. Achtzackige Stern-Orden (`institut` m2, `sanitaet` m2 und f2, je R14–R16) wurden per Bild-Edit durch runde glatte Scheiben mit Schild und Hand ersetzt (kein Komposit). Die gekreuzten Marschallstäbe von R15/R16 sind laut Rangplan gewollt.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Caldris „folgt“ (Zweitmütze wäre das Barett).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `caldris`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Blassgrüner Institutionsrock / Sanitätsjacke). Manifest jetzt 14 Nationen, 3408 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 112 Ketten, 3408 Dateien, Steinmark, Vael, Vesper, Eldran, Namar, Orthea, Dargan, Lyr und Caldris ohne Mützen; Beispiel für „Nation ohne Assets“/„folgt“ ist jetzt Merovan. Versionsprüfungen auf 0.676 (inkl. maskierter Regex in `test_balance_t240.js` und `playwright_funcs_t283.mjs`). Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.674 Alpha – 09.12.2026

Offiziersporträts für Lyr (t360, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Lyr-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`kurz` = schiefergraue Kurzjacke, Stehkragen, Brusttaschen; `umhang` = schiefergraue Jacke mit hohem Kragen und kurzem Umhang in derselben Palette, kein Pelz) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer).
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Lyr): mattes Zinnsilber, Kernsymbol offener Kreis (Ring mit Lücke oben) auf Schulterstücken, Kragen und Epauletten, Fangschnur und Aiguillette, Epauletten mit Fransen, Kragenstickerei, Halsmedaille/Halsorden, Strahlen-Brustplaketten (1 → 2 → 3), Feldmarschall-Schärpe silber/schiefer/grau mit gekreuzten Marschallstäben, Generalfeldmarschall-Amtskette mit Anhänger.
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler, Tierfiguren, Sterne, Kronen und Gold geprüft. Spitzstrahlige Stern-Halsorden (umhang m1 und kurz f1, R14–R16) wurden durch runde Strahlenplaketten ersetzt. Die gekreuzten Marschallstäbe von R15/R16 sind laut Rangplan gewollt.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Lyr „folgt“ (Zweitmütze wäre die Feldmütze).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `lyr`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Schiefergraue Kurzjacke / Schiefergraue Jacke mit hohem Kragen und Umhang). Manifest jetzt 13 Nationen, 3256 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 104 Ketten, 3256 Dateien, Steinmark, Vael, Vesper, Eldran, Namar, Orthea, Dargan und Lyr ohne Mützen; Beispiel für „Nation ohne Assets“/„folgt“ ist jetzt Caldris. Versionsprüfungen auf 0.674 (inkl. maskierter Regex in `test_balance_t240.js` und `playwright_funcs_t283.mjs`). Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.672 Alpha – 09.12.2026

Offiziersporträts für Dargan (t359, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Dargan-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`gerade` = nussbrauner gerader Rock, Stehkragen, einreihig, papierhelle Manschette; `zeile` = Rock mit papierheller Manschette, Umschlagkragen, Brusttaschen, papierhelles Hemd, schwarze Krawatte) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer). Export nach `web/assets/portraits/oel_ketten/dargan/` mit eigenem Manifest.
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Dargan): elfenbeinfarbene Tressen und Schulterstücke mit dem Kernsymbol gebrochene Kette (ovale Glieder, in der Mitte gerissen, ohne Ring), Epauletten mit von Rang zu Rang längeren Fransen, Fangschnur und doppelte Aiguillette, Kragenstickerei, Brustplaketten (2 → 3, ab R16 eine Großplakette) und Halsorden, Feldmarschall mit diagonalem Schulterband (papierhell/schwarz/nussbraun) und gekreuzten Marschallstäben, Generalfeldmarschall mit Amtskette und Anhänger mit gebrochener Kette. Metall blasses Elfenbein (Dargan: kein Gold).
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler, Tierfiguren, Sterne, Waage und Münzen (Vael-Motiv) geprüft; keine Treffer. Die gekreuzten Marschallstäbe von R15/R16 sind laut Rangplan gewollt.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Dargan „folgt“ (Zweitmütze wäre die Feldmütze).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `dargan`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Nussbrauner gerader Rock / Rock mit papierheller Manschette). Manifest jetzt 12 Nationen, 3104 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 96 Ketten, 3104 Dateien, Steinmark, Vael, Vesper, Eldran, Namar, Orthea und Dargan ohne Mützen; Beispiel für „Nation ohne Assets“ ist jetzt Lyr. Versionsprüfungen auf 0.672 (inkl. maskierter Regex in `test_balance_t240.js` und `playwright_funcs_t283.mjs`). Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.670 Alpha – 04.12.2026

Offiziersporträts für Orthea (t358, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Orthea-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`mess` = hellgrauer Rock mit feiner Linie, Stehkragen, einreihig; `labor` = Labor-Dienstjacke, Umschlagkragen, Brusttaschen, helles Hemd, stahlblaue Krawatte) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer). Export nach `web/assets/portraits/oel_ketten/orthea/` mit eigenem Manifest.
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Orthea): silberne Tressen und Schulterstücke mit dem Kernsymbol Messskala (runder Ring, feine Messstriche, ein Zeiger), Epauletten mit Fransen, Fangschnur/Aiguillette, silberne Kragenstickerei, Strahlen-Brustplaketten und Halsmedaille, Feldmarschall mit diagonalem Schulterband (stahlblau/silberweiß/grau) und gekreuzten Marschallstäben, Generalfeldmarschall mit silberner Amtskette aus Ringgliedern und rundem Messskala-Anhänger. Metall durchgehend helles Silber (Orthea: kein Gold).
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme/Rosetten, Vögel/Adler, Tierfiguren in der Stickerei, offene Augen auf Emblemen, Sterne und Anker geprüft; keine Treffer. Die gekreuzten Marschallstäbe auf den Epauletten von R15/R16 sind laut Rangplan gewollt.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Orthea „folgt“ (Zweitmütze wäre das Barett).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `orthea`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Hellgrauer Rock mit feiner Linie / Labor-Dienstjacke). Manifest jetzt 11 Nationen, 2952 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 88 Ketten, 2952 Dateien, Steinmark, Vael, Vesper, Eldran, Namar und Orthea ohne Mützen; Beispiel für „Nation ohne Assets“ ist jetzt Dargan. Versionsprüfungen auf 0.670 (inkl. maskierter Regex in `test_balance_t240.js` und `playwright_funcs_t283.mjs`). Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.668 Alpha – 04.12.2026

Offiziersporträts für Namar (t357, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Namar-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`marine` = dunkelblauer zweireihiger Marinerock mit Stehkragen; `kai` = Hafenjacke mit offenem Kragen, einreihig, helles Hemd, dunkelblaue Krawatte) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer). Export nach `web/assets/portraits/oel_ketten/namar/` mit eigenem Manifest.
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Namar): silberne Tressen und Schulterstücke/Kragen-Patches mit dem Kernsymbol Anker im schlichten Ring, Epauletten mit wachsenden Fransen, Fangschnur/Aiguillette, ab Brigadegeneral Messinggold, Brustplaketten und Halsorden, doppelte Aiguillette, goldene Epaulettenscheiben mit Perlen-/Ringkranz-Rand, Feldmarschall mit diagonaler Schärpe (navy/silber/gold) und gekreuzten Marschallstäben, Generalfeldmarschall mit goldener Amtskette aus Ringgliedern und großem rundem Anker-Anhänger.
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme/Rosetten, Vögel/Adler, Tierfiguren in der Stickerei, offene Augen auf Emblemen und Sterne (Namar: keine Sterne) geprüft; keine Treffer. Die gekreuzten Marschallstäbe auf den Epauletten von R15/R16 sind laut Rangplan gewollt. Ordensbänder sind schlichte Streifen in dunklem Navyblau, Silbergrau und antikem Messinggold.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Namar „folgt“ (Zweitmütze wäre das Barett).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `namar`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Dunkelblauer Marinerock zweireihig / Hafenjacke mit offenem Kragen). Manifest jetzt 10 Nationen, 2800 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 80 Ketten, 2800 Dateien, Steinmark, Vael, Vesper, Eldran und Namar ohne Mützen; Beispiel für „Nation ohne Assets“ ist jetzt Orthea. Versionsprüfungen auf 0.668 (inkl. maskierter Regex in `test_balance_t240.js` und `playwright_funcs_t283.mjs`). Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.666 Alpha – 04.12.2026

Offiziersporträts für Eldran (t356, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Eldran-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`festung` = steingrüner Rock mit hohem steifem Befestigungskragen, einreihig; `parlament` = Parlamentsjacke mit Umschlagkragen, Brusttaschen mit Klappen, hellem Hemd und dunkelgrüner Krawatte) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer). Export nach `web/assets/portraits/oel_ketten/eldran/` mit eigenem Manifest.
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Eldran): Zinn-Tressen und Schulterstücke mit dem Kernsymbol Krone über aufrechtem Parlamentsstab im schlichten Ring, Epauletten mit wachsenden Fransen, Fangschnur/Aiguillette, ab Brigadegeneral Messinggold, Brustplaketten und Halsorden, Ringkranz-Epauletten, Feldmarschall mit goldener Schärpe und gekreuzten Marschallstäben, Generalfeldmarschall mit goldener Amtskette aus Ringgliedern und großem rundem Anhänger.
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme/Rosetten, Vögel/Adler, Tierfiguren in der Stickerei und offene Augen auf Emblemen geprüft; keine Treffer in den freigegebenen Bildern. Die gekreuzten Marschallstäbe auf den Epauletten von R15/R16 sind laut Rangplan gewollt. Hinweis: parlament m2 R03 zeigt auf dem rechten Schulterbrett einen kleinen fünfzackigen Stern (kein verbotenes Symbol, aber nicht im Eldran-Emblemkatalog). Ordensbänder sind schlichte Streifen in gedämpftem Gold, dunklem Steingrün und hellem Zinngrau.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Eldran „folgt“ (Zweitmütze wäre die Feldmütze).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `eldran`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Steingrüner Rock mit Befestigungskragen / Parlamentsjacke). Manifest jetzt 9 Nationen, 2648 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 72 Ketten, 2648 Dateien, Steinmark, Vael, Vesper und Eldran ohne Mützen; Beispiel für „Nation ohne Assets“ ist jetzt Namar. Versionsprüfungen auf 0.666. Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.664 Alpha – 04.12.2026

Offiziersporträts für Vesper (t355, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Vesper-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`siegel` = Siegelrock: stumpfer Oliv-Rock, Stehkragen, einreihig, Brusttaschen mit Klappen, schwarze Wachssiegel; `kommando` = Kommandoanzug: hochgeschlossen, durchgehender Reißverschluss, ohne Taschen) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer). Export nach `web/assets/portraits/oel_ketten/vesper/` mit eigenem Manifest.
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Vesper): Zinn-Flechtwerk und Schulterstücke mit Siegel (geschlossenes Auge im Ring), Epauletten mit wachsenden Fransen, Fangschnur/Aiguillette, ab Brigadegeneral dunkle Bronze und runde Siegelmedaillen, Ringkranz-Epauletten, Feldmarschall mit Schärpe (schwarz mit oliv- und zinngrauen Kanten) und gekreuzten Marschallstäben, Generalfeldmarschall mit bronzener Amtskette aus Ringgliedern.
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme/Rosetten, Vögel/Adler und offene Augen auf Emblemen geprüft (Vollansicht, Epauletten-, Ordensband-, Kragen-, Anhänger- und Taschen-Zooms, Kontaktbögen des Exports); keine Treffer in den freigegebenen Bildern. Ordensbänder sind schlichte Streifen in Schwarz, stumpfem Oliv und Zinngrau.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Vesper „folgt“ (barhaupt; Zweitmütze wäre das Barett).
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `vesper`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Siegelrock/Kommandoanzug). Manifest jetzt 8 Nationen, 2496 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 64 Ketten, 2496 Dateien, Steinmark, Vael und Vesper ohne Mützen; Altporträt-Beispiel jetzt der Altbestand „jetzt“. Versionsprüfungen auf 0.664. Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.662 Alpha – 03.12.2026

Offiziersporträts für Vael (t354, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Vael-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`hell` = Helle Dienstjacke, `kontor` = Kontorjacke) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer). Export nach `web/assets/portraits/oel_ketten/vael/` mit eigenem Manifest.
- **Sichtbare Uniform-Aufwertung je Rang** nach `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md` (neuer Abschnitt Vael): Silberlitzen und Schulterstücke mit Waage-Pip, Epauletten mit wachsenden Fransen, Fangschnur/Aiguillette, ab Brigadegeneral Gold-Lorbeer und runde Gold-Brustplaketten (Waage über Münzen), Feldmarschall mit messing-ockerfarbener Schärpe und gekreuzten Marschallstäben, Generalfeldmarschall mit goldener Amtskette aus Münzgliedern.
- **Symbolprüfung:** alle 128 Bilder vor dem Commit auf Hakenkreuze, Eiserne Kreuze und kreuzartige Embleme/Rosetten geprüft (auch Ordensbänder, Epauletten, Kragen); keine Treffer in den freigegebenen Bildern.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Vael „folgt“ (barhaupt). Vesper zeigt weiter Altporträts.
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `vael`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Helle Dienstjacke/Kontorjacke). Manifest jetzt 7 Nationen, 2344 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 56 Ketten, 2344 Dateien, Steinmark und Vael ohne Mützen; Altporträt-Beispiel jetzt Vesper. Versionsprüfungen auf 0.662. Service-Worker-Cache unverändert, Porträt-Cache-Buster `VER 28`.

## 0.660 Alpha – 03.12.2026

Offiziersporträts für Steinmark (t353, Gewicht +0,002: neue Assets, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Steinmark-Ölketten:** 4 Personen (m1, m2, f1, f2) × 2 Uniformen (`koppel` = Koppelrock, `litze` = Litzenjacke) × 16 Ränge vom Fähnrich (≈19) bis zum Generalfeldmarschall (≈92) = 128 Basisbilder, dazu 24 Narbenebenen (Wange, Braue, Kiefer). Export nach `web/assets/portraits/oel_ketten/steinmark/` mit eigenem Manifest.
- **Sichtbare Uniform-Aufwertung je Rang** nach der neuen Tabelle `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`: Kragenlitzen, Schulterstücke mit Schlüsselringen, Epauletten mit wachsender Kantille, Achselschnur/Fangschnur, ab Brigadegeneral Gold-Eichenlaub und runde Bruststerne (drei Schlüssel), Feldmarschall mit ochsenblutroter Schärpe und gekreuzten Marschallstäben, Generalfeldmarschall mit goldener Amtskette. Keine Kreuze, Adler oder Totenköpfe; geprüft per Kontaktbogen.
- **Noch ohne Mützen-Layer:** In der Offiziersakte ist die Kopfbedeckung für Steinmark „folgt“ (barhaupt). Vael und Vesper zeigen weiter Altporträts.
- **Werkzeuge:** `tools/portraits/oel/chain2_build.py` (Nation `steinmark`), `scripts/portraits/build_portrait_manifest.js` (Uniform-Labels Koppelrock/Litzenjacke). Manifest jetzt 6 Nationen, 2192 Dateien.
- **Tests:** `tests/test_portraits_t349.js` erwartet 48 Ketten, 2192 Dateien, Steinmark ohne Mützen; Altporträt-Beispiel jetzt Vael. Versionsprüfungen auf 0.660. Service-Worker-Cache unverändert (`divcmd-alpha49a`), Porträt-Cache-Buster `VER 28`.

## 0.658 Alpha – 29.11.2026

Handy-Optimierung (t350, Gewicht +0,001: Darstellung, keine Regeländerung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert; Desktop-Darstellung unverändert (alle neuen Regeln stecken in Media Queries für Handys).

- **index.html vollständig:** Der Commit `7011e0df` („Include mobile.css in index.html“) hatte die Datei auf rund 100 Zeilen gekürzt (−1.900 Zeilen). Auf `main` stellte `88e6c3bd` sie aus `c2cb43e5` wieder her und fügte `<link rel="stylesheet" href="css/mobile.css?v=1">` nach `table-hud.css` ein. 0.658 behält die vollständige Datei (alle Skripte am Ende); Versionsanzeige und Cache-Buster (`mobile.css?v=t350`) sind aktualisiert.
- **Tests `test_table_hud_t279.js` und `test_ui_table_t280b.js`:** Sie verlangen weiter, dass `table-hud.css` als letztes allgemeines Stylesheet lädt (HUD-Regeln sollen gelten). Danach darf nur `mobile.css` folgen, und nur wenn sie ausschließlich Media Queries enthält (Desktop unverändert; die Media-Query-Prüfung steht in t279).
- **mobile.css ausgebaut:** Die Regeln des Nutzers galten am Tisch nicht (spätere, spezifischere Stylesheets und ein Höhenraster überschrieben sie; auf 390 px Breite war der Tisch nur 6 px hoch). Neu: Hochformat-Tisch mit Frontlinien in **3 Spalten** (Flanke links, Zentrum, Flanke rechts, je 3 Reihen), senkrecht scrollender Tisch, Support in einer wischbaren Zeile, feste **waagerecht scrollbare Handleiste** unten (Wischen scrollt, senkrecht nach oben ziehen spielt die Karte aus), **Befehlsleiste** (Zugende, Mulligan, Protokoll, Optionen, Weitere Befehle) mit mindestens 44 px hohen Knöpfen, Protokoll als Blatt über der Leiste (auf dem Handy standardmäßig aus), Querformat mit schmaler Befehlsspalte rechts.
- **Menüs:** Offiziersakte, Erststart-Akte, Einzelspieler, LAN, Optionen, Bibliothek (Filter umbrechen, 2 Kartenspalten, Deck darunter) und Hilfe (Menü über dem Text) einspaltig ohne waagerechten Überlauf; Titel und Rangknöpfe auf Touch-Größe (44 px).
- **Technik:** `app.js` blendet das Protokoll auf dem Handy beim ersten Start aus (`dc_log` leer). `sw.js` legt `css/mobile.css` in den Offline-Cache. `tests/test_table_hud_t279.js` angepasst (siehe oben). Neuer Test `tests/playwright_mobile_t350.mjs` (`npm run mobile-play`): Viewports 390×844, 360×740, 844×390 sowie Desktop 1280×720 und 1024×576; prüft Seitenüberlauf, 3 Spalten, Knopfhöhen, scrollbare Hand, Zugende im Fenster.

## 0.657 Alpha – 25.11.2026

Alle fertigen Offiziersporträts im Spiel verknüpft, Offiziersakte für künftige Nationen vorbereitet (t349, Gewicht +0,002: spürbare Erweiterung). Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert. Keine neuen Bilddateien.

- **Verknüpft:** Rothain, Karsk, Averon, Ossaria und Sahr vollständig – 40 Ketten (je 4 Personen m1/m2/f1/f2 × 2 Uniformen), alle 16 Ränge (neu im Spiel: Oberfähnrich, Stabshauptmann, Generaloberst), Mützen (zwei Typen je Nation) und Narben (Wange, Braue, Kiefer) als eigene Ebenen, die zur Laufzeit per Canvas über das Bild gelegt werden (Cache; bei `file://` Rückfall auf das Basisbild). Vorher waren 6 von 40 Ketten mit 13 Rängen ohne Ebenen angebunden. Alle 2.040 Dateien sind jetzt erreichbar.
- **Datengetrieben:** `scripts/portraits/build_portrait_manifest.js` erzeugt `Division_Command/web/js/data/portrait-manifest.js` aus den Nationsmanifesten (prüft Dateikonvention und Existenz). `web/js/ui/portraits.js` liest nur dieses Manifest. Neue Nation = Export nach `oel_ketten/<nation>/` + Skript laufen lassen, kein UI-Umbau.
- **Offiziersakte (Erststart und Benutzer):** Nation → Person (zwei Offiziere, zwei Offizierinnen) → Uniform → Kopfbedeckung (ohne oder eine der zwei Mützen) → Narben (frei kombinierbar); Rangvorschau über 16 Ränge. Optionen ohne Assets sind ausgegraut mit „folgt“. Steinmark, Vael, Vesper und der Altbestand nutzen bis dahin die Altporträts, die übrigen 8 Nationen sind „folgt“.
- **Kompatibilität:** neue Kit-ID `oel-<nation>-<uniform>-<person>-<mütze>-<narben>`; alte Akten (`fNN-kampf-none`) werden automatisch migriert (Rothain/Karsk/Ossaria/Sahr-Gesichter → Ölkette der Nation, übrige bleiben Altporträt). Gespeicherte Ränge behalten ihre IDs.
- **Tisch:** Namensschilder zeigen das Komposit; der Bot-Gegner trägt ein Ölporträt (aus dem Seed).
- **Tests:** `tests/test_portraits_t349.js` in `npm test` (Manifest aktuell, jede referenzierte Datei existiert und hat 864 × 1152, 40 Ketten × 16 Ränge × Ebenen, Migration, Rückfälle, „folgt“, Editor-Markup).
- **Cache** unverändert `divcmd-alpha49a`: HTML/JS gehen zuerst ins Netz, Porträts stehen nicht in der App-Shell.

## 0.655 Alpha – 25.11.2026

Offiziersporträts als Ölgemälde-Ketten, Karsk-Neugenerierung nach t344 inkl. Mützen-Layer (t345, Gewicht +0,002: spürbare Erweiterung und Überarbeitung des Grafikbestands). Stehende Freigabe des Projektleiters: fertige Nation direkt als Release pushen. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Karsk neu generiert (t344)** unter `Division_Command/web/assets/portraits/oel_ketten/karsk/`: Panzer und Tech, vier Personen, 16 Ränge. Gesichter altern sichtbar mit dem Rang (unausgereifte Synthetik, Gewebe angegriffen und zunehmend durch Prothesen und Grafts ersetzt). Basen bleiben barhaupt. **Mützen als eigene RGBA-Layer** (`schirmmuetze`, `barett`), je Rang mit Fit-Check. Manifest: `oel_ketten/karsk/manifest.json` (`headgear: "layers"`). Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Bestand jetzt:** 40 Base-Ketten (Rothain, Karsk, Averon, Ossaria, Sahr); Karsk-Basen sind die t344-Neugenerierung. Mützen-Layer jetzt bei Sahr, Rothain, Averon, Ossaria und Karsk (je 256 Layer). 11 Nationen fehlen noch. Die Verdrahtung in `portraits.js` bleibt unverändert (Teilverdrahtung seit d27dbc1d, nicht in diesem Release stillschweigend erweitert). Portraitarbeit nach Karsk auf Nutzerwunsch pausiert (t347u).
- **Karsk (Bindung Körper):** Palette Anthrazit / Silber / dunkles Metall, dunkelroter Akzent (Mützenband, später Schärpe, Ordensspangen). Kernsymbol Sechseck mit eingebettetem Auge nur am Band (Schirmmütze) bzw. über dem linken Träger (Barett); Krone bzw. Barettspiegel bleiben kahl. Tech-Anzug mit Reißverschluss, ohne Leder-Geschirr; ab R04 silberne Schulterstücke, ab R05 dunkelrote Ordensspangen an der Uniform. Ab General klareres, größeres Band-Hexauge; ab R13 bleibt das Gorget am Hals, ab R14 die Schärpe auf der Uniform, beides nicht auf der Krone. Beim GFM (R16) vollständig lesbares Band-Hexauge; das Systemauge (hexagonaler Augenrahmen) bleibt ein Gesichtsimplantat, keine Mützenzier. Kein Gold, keine Kreuze, Sterne, Averon-Auge oder Ossaria-Schädel als Abzeichen, kein Pelz, Stahlhelm, Pickelhaube, Feldmütze oder Schiffchen.
- **Cache** unverändert `divcmd-alpha49a`: die neuen Bilder stehen nicht in der App-Shell, HTML/JS gehen bereits zuerst ins Netz.

## 0.653 Alpha – 25.11.2026

Offiziersporträts als Ölgemälde-Ketten, Ossaria-Mützen-Layer (t345, Gewicht +0,002: spürbare Erweiterung des Grafikbestands). Stehende Freigabe des Projektleiters: fertige Nation direkt als Release pushen. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Ossaria-Mützen fertig** unter `Division_Command/web/assets/portraits/oel_ketten/ossaria/`: für Platte und Klage, vier Personen, 16 Ränge, **Mützen als eigene RGBA-Layer** (`schirmmuetze`, `feldmuetze`), je Rang mit Fit-Check. Basen bleiben barhaupt. Manifest: `oel_ketten/ossaria/manifest.json` (`headgear: "layers"`). Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Bestand jetzt:** 40 Base-Ketten unverändert (Rothain, Karsk, Averon, Ossaria, Sahr). Mützen-Layer jetzt bei Sahr, Rothain, Averon und Ossaria (je 256 Layer). 11 Nationen fehlen noch. Als Nächstes die Neugenerierung von Karsk (sichtbares Altern nach t344), inkl. Mützen-Layer. Die Verdrahtung in `portraits.js` bleibt unverändert (Teilverdrahtung seit d27dbc1d, nicht in diesem Release stillschweigend erweitert).
- **Ossaria (Bindung Tote):** Knochenkreis / stilisierter Totenschädel; schwarze / holzkohlefarbene Mützen (wie die Uniform), knochen-elfenbeinfarbene Paspel (wie die Uniformbiesen), Abzeichen bleiches Bein oder mattes Silber. Kein christliches Kreuz, kein Adler, keine Kokarde, keine historischen deutschen Kriegsabzeichen, kein Stahlhelm, keine Pickelhaube, kein Barett, kein Schiffchen. Klage ohne Plattenträger (Trauerrock). Ab Stab etwas reichere Elfenbein-Paspel an der Schirmmütze; ab General klarerer, etwas größerer Schädel im einen Band-Abzeichen (Krone kahl). Ab R13 bleibt die große Brust-Gedenkplakette auf der Jacke und wird nicht auf die Krone kopiert. Beim GFM (R16) steht ein vollständig sichtbares Erinnerungs-Schädelmotiv auf dem einen Band-Abzeichen; der Spiegel bleibt kahl.
- **Cache** unverändert `divcmd-alpha49a`: die neuen Bilder stehen nicht in der App-Shell, HTML/JS gehen bereits zuerst ins Netz.

## 0.651 Alpha – 25.11.2026

Offiziersporträts als Ölgemälde-Ketten, Averon-Mützen-Layer (t345, Gewicht +0,002: spürbare Erweiterung des Grafikbestands). Stehende Freigabe des Projektleiters: fertige Nation direkt als Release pushen. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Averon-Mützen fertig** unter `Division_Command/web/assets/portraits/oel_ketten/averon/`: für Feld und Dienst, vier Personen, 16 Ränge, **Mützen als eigene RGBA-Layer** (`schirmmuetze`, `feldmuetze`), je Rang mit Fit-Check. Basen bleiben barhaupt. Manifest: `oel_ketten/averon/manifest.json` (`headgear: "layers"`). Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Bestand jetzt:** 40 Base-Ketten unverändert (Rothain, Karsk, Averon, Ossaria, Sahr). Mützen-Layer jetzt bei Sahr, Rothain und Averon (je 256 Layer). 11 Nationen fehlen noch. Mützen-Layer für Ossaria sowie die Neugenerierung von Karsk (sichtbares Altern nach t344) folgen als Nächstes. Die Verdrahtung in `portraits.js` bleibt unverändert (Teilverdrahtung seit d27dbc1d, nicht in diesem Release stillschweigend erweitert).
- **Averon (Bindung Zeit):** offenes Auge plus Datenstreifen; olivgrüne Mützen (wie die Uniform), sandfarbene Paspel (wie die sandfarbenen Streifen / das Diensthemd), bleiches Metall bzw. verblasste Datenlinie am Abzeichen. Kein christliches Kreuz, kein Adler, keine Kokarde, keine historischen deutschen Kriegsabzeichen, kein Stahlhelm, keine Pickelhaube, kein Barett, kein Schiffchen. Ab Stab etwas reichere Paspel und klarere Datenlinien; ab General leuchtende blass-cyan/weiße Datenlinien-Akzente. Beim GFM (R16) steht ein vollständig sichtbares überwachendes Auge (Iris, Pupille, Blick klar lesbar) auf dem einen Band-Abzeichen; der Spiegel bleibt kahl.
- **Cache** unverändert `divcmd-alpha49a`: die neuen Bilder stehen nicht in der App-Shell, HTML/JS gehen bereits zuerst ins Netz.

## 0.649 Alpha – 25.11.2026

Offiziersporträts als Ölgemälde-Ketten, Rothain-Mützen-Layer (t345, Gewicht +0,002: spürbare Erweiterung des Grafikbestands). Stehende Freigabe des Projektleiters: fertige Nation direkt als Release pushen. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Rothain-Mützen fertig** unter `Division_Command/web/assets/portraits/oel_ketten/rothain/`: für Dienstrock und Gala, vier Personen, 16 Ränge, **Mützen als eigene RGBA-Layer** (`schirmmuetze`, `feldmuetze`), je Rang mit Fit-Check. Basen bleiben barhaupt. Manifest: `oel_ketten/manifest.json` (`headgear: "layers"`). Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Bestand jetzt:** 40 Base-Ketten unverändert (Rothain, Karsk, Averon, Ossaria, Sahr). Mützen-Layer jetzt bei Sahr und Rothain (je 256 Layer). 11 Nationen fehlen noch. Mützen-Layer für Averon und Ossaria sowie die Neugenerierung von Karsk (sichtbares Altern nach t344) folgen als Nächstes. Die Verdrahtung in `portraits.js` bleibt unverändert (Teilverdrahtung seit d27dbc1d, nicht in diesem Release stillschweigend erweitert).
- **Rothain (Bindung Erbe):** stilisierte heraldische Krone im gebrochenen bzw. offenen Eidring, karmesinrote Mützenkrone, fast schwarzes Band, silberne Paspel (ab General Gold). Kein christliches Kreuz, kein Adler, keine schwarz-weiß-rote Kokarde, keine historischen deutschen Kriegsabzeichen, kein Stahlhelm, keine Pickelhaube, kein Barett, kein Schiffchen. Ab General reichere Borte und Gold im Abzeichen; kein deutsches Eichenlaub am Schirm. Beim GFM (R16) steht die Krone im geschlossenen, klar lesbaren Ring.
- **Cache** unverändert `divcmd-alpha49a`: die neuen Bilder stehen nicht in der App-Shell, HTML/JS gehen bereits zuerst ins Netz.

## 0.647 Alpha – 24.11.2026

Offiziersporträts als Ölgemälde-Ketten, Sahr (t345, Gewicht +0,002: spürbare Erweiterung des Grafikbestands). Stehende Freigabe des Projektleiters: fertige Nation direkt als Release pushen. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Sahr fertig** unter `Division_Command/web/assets/portraits/oel_ketten/sahr/`: vier Personen in zwei Uniformen (`wickel`, `offen`), 16 Ränge vom Fähnrich bis zum Generalfeldmarschall (864 × 1152, WebP), Narben (`wange`, `braue`, `kiefer`) und erstmals **Mützen als eigene RGBA-Layer** (`schirmmuetze`, `feldmuetze`), je Rang mit Fit-Check. Basen bleiben barhaupt. Manifest: `oel_ketten/sahr/manifest.json` (`headgear: "layers"`). Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Bestand jetzt:** Rothain (`dienstrock`, `gala`), Karsk (`panzer`, `tech`), Averon (`feld`, `dienst`), Ossaria (`platte`, `klage`) und Sahr (`wickel`, `offen`) — 40 Base-Ketten. 11 Nationen fehlen noch. Mützen-Layer für Rothain, Averon und Ossaria sowie die Neugenerierung von Karsk (sichtbares Altern nach t344) folgen als Nächstes. Die Verdrahtung in `portraits.js` bleibt unverändert (Teilverdrahtung seit d27dbc1d, nicht in diesem Release stillschweigend erweitert).
- **Sahr (Bindung Fluss):** Gesichter altern sichtbar mit dem Rang; GFM alt, Ausdruck fließend, nicht gebrechlich. Kernsymbol fließende Welle; Perlen als Städtezeichen; ab General eine große Wellen-Kommandoplakette, beim GFM das Flusssymbol vollständig sichtbar. Keine Sterne, Adler, Kreuze oder historischen deutschen Kriegsabzeichen.
- **Karsk:** Der aktuelle Bestand bleibt stehen. Nach t344 werden die Ketten später neu generiert: das Gesicht altert sichtbar, unausgereifte Synthetik, Gewebe angegriffen und zunehmend ersetzt.
- **Cache** unverändert `divcmd-alpha49a`: die neuen Bilder stehen nicht in der App-Shell, HTML/JS gehen bereits zuerst ins Netz.

## 0.645 Alpha – 21.11.2026

Offiziersporträts als Ölgemälde-Ketten, Ossaria (t337, Gewicht +0,002: spürbare Erweiterung des Grafikbestands). Freigabe des Projektleiters: „push und weiter machen“. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Ossaria fertig** unter `Division_Command/web/assets/portraits/oel_ketten/ossaria/`: vier Personen in zwei Uniformen (`platte`, `klage`), 16 Ränge vom Fähnrich bis zum Generalfeldmarschall (864 × 1152, WebP), Narben (`wange`, `braue`, `kiefer`) als eigene Layer. Manifest: `oel_ketten/ossaria/manifest.json`. Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Bestand jetzt:** Rothain (`dienstrock`, `gala`), Karsk (`panzer`, `tech`), Averon (`feld`, `dienst`) und Ossaria (`platte`, `klage`) — 32 Ketten. 12 Nationen fehlen noch. Noch nicht in `portraits.js` oder im Karteneditor verdrahtet.
- **Ossaria (Bindung Tote):** Gesichter altern sichtbar mit dem Rang; GFM alt und von den Toten gezeichnet, nicht gebrechlich. Kernsymbol Knochenkreis / stilisierter Totenschädel (Kragen + Brust; höhere Ränge mehr Knochen und dichtere Kreise); ab General eine große Knochenkreis-/Schädel-Gedenkplakette. Keine christlichen Kreuze.
- **Karsk:** unverändert lore-treu optisch jung (Implantate statt Falten); die Frage des sichtbaren Alterns bleibt offen.
- **Cache** unverändert `divcmd-alpha49a`: die neuen Bilder stehen nicht in der App-Shell, HTML/JS gehen bereits zuerst ins Netz.

## 0.643 Alpha – 21.11.2026

Offiziersporträts als Ölgemälde-Ketten, Averon (t336, Gewicht +0,002: spürbare Erweiterung des Grafikbestands). Freigabe des Projektleiters: „Push, nächste nation“. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Averon fertig** unter `Division_Command/web/assets/portraits/oel_ketten/averon/`: vier Personen in zwei Uniformen (`feld`, `dienst`), 16 Ränge vom Fähnrich bis zum Generalfeldmarschall (864 × 1152, WebP), Narben (`wange`, `braue`, `kiefer`) als eigene Layer. Manifest: `oel_ketten/averon/manifest.json`. Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Bestand jetzt:** Rothain (`dienstrock`, `gala`), Karsk (`panzer`, `tech`) und Averon (`feld`, `dienst`) — 24 Ketten. 13 Nationen fehlen noch. Noch nicht in `portraits.js` oder im Karteneditor verdrahtet.
- **Averon (Bindung Zeit):** Gesichter altern sichtbar mit dem Rang; GFM alt, aber wachsam. Kernsymbol offenes Auge (keine Sterne, keine Kreuze); ab General eine Kommando-Augenplakette, beim GFM vollständig sichtbares überwachendes Auge auf der Uniform (kein Implantat im Gesicht).
- **Karsk:** unverändert lore-treu optisch jung (Implantate statt Falten); die Frage des sichtbaren Alterns bleibt offen.
- **Cache** unverändert `divcmd-alpha49a`: die neuen Bilder stehen nicht in der App-Shell, HTML/JS gehen bereits zuerst ins Netz.

## 0.641 Alpha – 20.11.2026

Offiziersporträts als Ölgemälde-Ketten (t325, Gewicht +0,005: spürbare Erweiterung des Grafikbestands). Freigabe des Projektleiters: „Mach pause und push erstmal“. Spielregeln, Kartenwerte, Kartentexte und Balance sind unverändert.

- **Ölgemälde-Ketten** unter `Division_Command/web/assets/portraits/oel_ketten/`: je Nation vier Personen (zwei Männer, zwei Frauen) in zwei Uniformen, 16 Ränge vom Fähnrich bis zum Generalfeldmarschall (864 × 1152, WebP). Jede Kette ist ein durchgehendes Gemälde, das Rang für Rang weiterbearbeitet wird. Narben (`wange`, `braue`, `kiefer`) liegen als eigene Layer darüber und sind frei kombinierbar. Beschreibung: `docs/technik/PORTRAIT_OEL_KETTEN.md`.
- **Fertig:** Rothain (`dienstrock`, `gala`) und Karsk (`panzer`, `tech`), zusammen 16 Ketten. 14 Nationen fehlen noch. Averon hat vorerst nur Unterstützung im Baukasten `tools/portraits/oel/chain2_build.py`, keine Bilder.
- **Karsk:** Offiziere bleiben optisch jung, das Alter zeigt sich an Implantaten (lore-treu). Ob sichtbar gealtert werden soll, ist offen.
- **Aufräumen:** Die verworfenen Layer-Ansätze `web/assets/portraits/layers/` und `layers_oel/` sind aus dem Baum entfernt. `docs/technik/PORTRAIT_LAYERS_V2.md` ist als überholt gekennzeichnet.
- **Noch nicht verdrahtet:** `web/js/ui/portraits.js` und der Karteneditor nutzen weiter die älteren Einzelporträts. Deshalb bleibt der Service-Worker-Cache `divcmd-alpha49a` unverändert (HTML/JS bereits Netzwerk zuerst; die neuen Bilder stehen nicht in der App-Shell).

## 0.636 Alpha – 20.11.2026

Neue Kartengrafik (t310–t321, Gewicht +0,010: großer Grafikumbau plus Editor-Funktion). Freigabe des Projektleiters: „push es direkt“. Spielregeln, Kartenwerte und Kartentexte sind unverändert; die Balance ist nicht berührt.

- **Kartenvorderseiten (alle 1.746 neu gerendert):** Titelbanner, AP-Stern und Textfeld-Fassungen im Stil der kleinen Karten; Titelschrift bleibt die alte alpha40-Schrift (Liberation Serif Bold). Einheiten behalten Hintergrund und Textfeld aus Runde 3. Soforteinsatz, Unterstützung und Doktrin bekommen Hintergründe und Textfelder der kleinen Karten (Marmor, Leder, Öl-Blau-Bauplan, Kartenpergament).
- **Prozedurale Texturen (`KartenEditor/tools/texgen.py`):** Marmor, Leder, Stahl, Patina, Pergament, Samt und Ocker-Pergament werden je Karte erzeugt (Rauschen, Verwirbelung, Worley, Pinselstriche; Farben aus den bisherigen Assets). Keine KI-Bilder.
- **Ein festes Muster je Karte:** Der Seed kommt aus der Karten-ID und steht in `scripts/graphics/tex-seeds.json` (1.746 IDs, alle eindeutig). Gleicher Build ergibt bytegleiche Bilder. Neu gewürfelt wird nur ausdrücklich: `render.py --reroll <id>` oder im Karteneditor mit dem Knopf „Muster neu würfeln“. Neue Karten bekommen ihren Seed einmal beim Anlegen.
- **Ausrüstung:** gelbes Ocker-Feld mit hellen Winkeln. Die Zahl der Winkel zeigt die Stufe wie bei den kleinen Karten: Bronze 1, Silber 2, Gold 3. Schrift weiß mit 2-px-Navy-Kontur wie bei Unterstützung und Soforteinsatz, dazu ein weicher Schatten auf dem hellen Ocker.
- **Vorschaubilder:** `faces-v2-thumb/` (300 × 418, WebP). Laufband und Kartenflüge nutzen sie (`dcCardThumb`), die Meldungsbühne zeigt weiter die volle Vorderseite.
- **Tests:** neu `tests/test_tex_seeds_t315.py` (Register vollständig und eindeutig, Determinismus, Muster je Typ verschieden); `verify.py` prüft Seeds und Renderer-Digest.
- Ungenutzte Schrift `KartenEditor/assets/fonts/Cinzel.ttf` entfernt.
- Cache `divcmd-alpha49a`.

## 0.626 Alpha – 19.11.2026

Etappensicherung neu gefasst (t301, Gewicht +0,002). Freigabe des Projektleiters: „Ändere beides“, davon zuerst nur dieser Teil („Push erstmal die Änderung“).

- **Etappensicherung (Caldris):** „Zu Beginn deines Zuges heilt eine beschädigte eigene Einheit, die im letzten Zug nicht angegriffen hat, 1.“ Gewählt wird die mit dem größten Fehlbetrag, bei Gleichstand die erste von links (RULES §8.3). Vorher +1 DEF für alle eigenen Einheiten (seit 0.619 echte DEF) und ein nicht gedruckter Zusatz (+1 DEF im dichtesten eigenen Abschnitt im eigenen Zug), der entfällt. Kartentext, Kurztext, Kartenfläche neu gerendert, Tutorial-Text.
- **Balance (Gate voll, gleiche Seeds):** Caldris Starter 62,5 → 49,9 %, Misch 64,3 → 47,2 %; Doktrin Etappensicherung 56,3 → 46,0 %. Ausnahme Caldris aus der Ausnahmeliste entfernt; Vergleichsstände neu. Neun Varianten gemessen, Bericht `docs/balance/BALANCE_T301.md`.
- **Nicht enthalten:** Bot-Abschnittswahl (Flügel, Playtest-Befund B5). Messung: Der Bot gewinnt damit 76 % gegen den alten, aber das volle Gate wird rot (15 Fehler; Lyr/Vesper ~70 %, Namar/Rothain/Theryn ~35 %). Zurückgestellt bis zur Arbeit an den Operationsplänen.
- **Tests:** neu `test_doctrine_etappen_t301.js`.
- Cache `divcmd-alpha48a`.

## 0.624 Alpha – 18.11.2026

Balance-Grobkorrektur nach der echten Doktrin-DEF und dauerhaftes Balance-Gate (t300, Gewicht +0,005: Doktrinen +0,002, Gate +0,003). Freigabe des Projektleiters für Vorschlag p2 aus `docs/balance/BALANCE_T298.md`.

- **Doktrinen (+0,002), genau wie in t298 als p2 gemessen:**
  - Linienkrieg: +1 DEF nur noch für eigene Einheiten in einem Abschnitt mit drei eigenen Einheiten (vorher +1 für alle, ab zwei +1 weitere).
  - Auffangen: kein Grundbonus mehr; Unterzahl im Abschnitt +1 DEF, Gleichstand +1 ATK.
  - Gepanzerter Fuß: nur ausgerüstete Einheiten, +1 ATK und +1 DEF (vorher +1 DEF für alle, ausgerüstet +1 ATK).
  - Entsatz: im angegriffenen Abschnitt nur noch +1 ATK; Einrücken gibt weiter zusätzlich +1 ATK/+1 DEF bis Zugende.
  - Kartentext, Kurztext, Kartenflächen (4 neu gerendert), `docs/regeln/RULES_v0.5_GRUNDKONZEPT.md` §8.2, `KARTEN_SONDERFAELLE.md`, `DOKTRIN_BALANCE.md`.
- **Balance (Balance-Gate voll, je 10.080 Partien je Deckmodus, 1.024 je Doktrin, gleiche Seeds 0.619 → 0.624):** Nationen-SD Starter 7,33 → 4,59, Misch 9,37 → 6,08; Sahr Misch 74,0 → 56,3 %; Linienkrieg 65,4 → 50,4 %, Entsatz 63,9 → 51,5 %, Auffangen 59,5 → 48,9 %, Gepanzerter Fuß 60,2 → 52,9 %. Startspieler Starter 48,9 %, Misch 57,0 %. Bekannte Ausreißer: Caldris (Etappensicherung) 62,5/64,3 %, Merovan Misch 60,1 %, Bollwerk 63,6 %, Scheinschwerpunkt 63,7 %. Bericht `docs/balance/BALANCE_T300.md`.
- **Balance-Gate (+0,003):** `npm run balance-gate` (voll, lokal) und `npm run balance-gate:quick` (CI-Job `balance-quick`). Feste Seeds, Bericht als Markdown und JSON, Exit 1 bei Nation oder Doktrin außerhalb 40–60 %, Ausnahmeliste `scripts/balance/balance_allowlist.json` (Grund, Ziel, erlaubte Spanne), Vergleichsstand `scripts/balance/baseline/`. Pflicht nach jeder Karten- oder Regeländerung und jeder Erweiterung. Doku `docs/balance/BALANCE_GATE.md`. `sim_doctrines_t298.js` hat dafür feste Seeds je Doktrin (`SIM_DOC_SEED_STRIDE`); beide Harness-Skripte seeden den Bot-Zufall (`Math.random`) je Partie, damit Messungen exakt wiederholbar sind (vorher ±1,5 Punkte Schwankung). `--from` bewertet ein Ergebnis neu, ohne zu messen.
- **Tests:** neu `test_balance_t300.js` (p2-Werte und Texte, Gepanzerter Fuß, Entsatz, Gate-Logik, Ausnahmeliste, Vergleichsstände); `test_doctrine_def_t298.js` an die neuen Werte angepasst.
- **Fix (im selben Paket, vom Gate gefunden):** Schaden aus Soforteinsätzen (z. B. Teurer Meter, Walzenfeuer, Blutzeugnis) zerstört Einheiten mit 0 DEF jetzt sofort; vorher blieben sie bis zur Zugbeginn-Kontrolle mit 0 DEF stehen. Altfehler (auch 0.611). Engine `_reapDeadFront()`, Regressionstest in `test_doctrine_def_t298.js`, dessen Bot-Invariante jetzt gesät läuft. Auf die Balance-Zahlen höchstens ±0,4 Punkte.
- Cache `divcmd-alpha47d`.

## 0.619 Alpha – 18.11.2026

Regelfixes aus dem Playtest vom 18.11. (t298, Gewicht +0,008: DEF +0,005, Überlast +0,002, Kampftext +0,001). Entscheidung des Projektleiters: Doktrin-DEF wird echt.

- **DEF-Boni zählen im Kampf (+0,005):**
  - Vorher addierte `currentAtkDef` viele DEF-Boni nur auf den Anzeigewert (UI, Bot, Logbuch). Schaden und Tod liefen über `inst.def`. Beleg im Playtest `mwmhnwd9`, Eintrag 45: Parlamentsbote zeigte 2/4 und starb an 2 Schaden.
  - Betroffen (nur Anzeige): alle passiven Doktrin-DEF-Boni (Auffangen, Verteilte Stellung, Linienkrieg, Ausharren, Etappensicherung, Gepanzerter Fuß, Normverband, Scheinschwerpunkt, Entsatz, Weiterkämpfen/Sanität, Lauer, Bollwerk, Doktrin-Zeitboni), Doktrin-Aura Tiefenverteidigung (`AURA_STAT`), Ausrüstung mit `BUFF`/`AURA_STAT`-DEF, `PASSIVE_DEF`.
  - Doppelt angezeigt (eingebacken **und** in der Anzeige addiert): Flankenschutz (`FLANK_DEF`, +2) und Satelliten-/Festungs-/General-Auren (`AURA_FRONT_DEF`, `AURA_FRONT_DEF_GEN`, +2). Ihre alte Buchung lief nur beim Ausspielen/Verschieben und blieb nach dem Tod des Nachbarn stehen.
  - Jetzt: `doctrine_runtime.js` backt die Differenz Anzeige − `inst.def` als „Lage-DEF“ in `inst.def`/`defMax` ein (`flags.dynDef`, Muster wie `_cmRecompute`), nach jeder Aktion und vor jedem Schaden. Anzeige = echte DEF. Fällt die Bedingung weg, sinkt die DEF um den Bonus, nie unter 1 (RULES §8.1). Flanke und Auren laufen über denselben Weg.
  - Unverändert (waren schon echt): Ausrüstung `EQUIP_STAT`/`CARRIER_DEF`, Schlüsselwörter (Sicherung, Zähigkeit, Überlast), CM-Karteneffekte, Mech-/Führungsauren, Soforteinsatz-Buffs.
- **Überlast zerstört (+0,002):** `_destroy` bekam an drei Stellen (Überlast, Religiöser Eifer, Zugbeginn-Kontrolle) `frontList`-Einträge ohne Spieler und brach still ab; Einheiten blieben mit DEF 0 stehen (Playtest Eintrag 53/54). Alle drei Stellen korrigiert, `_destroy` schlägt den Fundort jetzt selbst nach. Alle 18 Überlast-Karten geprüft (+2 ATK, +1 DEF, 1 Schaden am Zugende, bei DEF 0 zerstört).
- **Kampftext (+0,001):** „erhält N“ steht nur noch bei tatsächlichem Gegen- oder Erstschlag (vorher auch, wenn das Ziel fiel; Einträge 12 und 16).
- **Balance (Bot gegen Bot, je 10.080 Partien, gleiche Seeds):** siehe `docs/balance/BALANCE_T298.md`. Die Nationen streuen deutlich stärker (Mischdecks SD 2,1 → 9,5 Punkte; Sahr 75,2 %, Averon 38,4 %). Startspieler Misch 56,9 → 57,6 %. **Keine Werte geändert** (Auftrag); Vorschlag mit Messung im Bericht.
- **Tests:** `test_doctrine_def_t298.js` (Playtest-Fall, Auffangen/Verteilte Stellung/Linienkrieg/Flanke, Invariante Anzeige = echte DEF über 24 Bot-Partien, 18 Überlast-Karten, Eifer, Zugbeginn, Kampftext). `test_effects.js` gleicht Lage-DEF beim Aufstellen ab.
- **Werkzeug:** Mess-Harness als `scripts/balance/sim_nations_t298.js`, `sim_doctrines_t298.js`, `merge_sim_t298.js` eingecheckt (vorher nur `tmp_t283/`).
- Cache `divcmd-alpha47c`.

## 0.611 Alpha – 18.11.2026

Fix (+0,001, t296): Die Audio-Schleife am Spieltisch ist behoben.

- **Ursache:** `stop()` in `audio-data.js` setzte `currentTime = 0` auch auf bereits pausierte Elemente. In Chromium löst das `seeked` und `canplay` aus; `index.html` ruft bei `canplay` `applyAudio` auf, das über `playTable` wieder `stop()` ruft. Ergebnis: etwa 33.000–38.000 Schreibzugriffe pro Sekunde auf `localStorage` (`dc_music`, `dc_vol`) am Tisch, die Timer liefen verspätet. Die Schleife gab es schon in 0.605 (= 0.6e).
- **Fix:**
  - `stop()` pausiert und setzt zurück nur bei Bedarf.
  - `applyAudio` speichert die Audio-Einstellungen nur noch bei Änderung (`persistAudio`).
  - `keepBgm` startet die Titelmusik am Tisch nicht mehr neu (das hatte die Schleife bisher verdeckt).
- **Musik unverändert:** Menü- und Setup-Musik, Kampfstück am Tisch, Lautstärke und An/Aus werden wie zuvor gespeichert.
- **Tests:** `test_audio_loop_t296.js` (in `npm test`) und `npm run audio-play` (zählt Schreibzugriffe am Tisch, höchstens 20 in 3 s; gemessen 0).
- Cache `divcmd-alpha47b`. Bericht: `Division_Command/docs/technik/AUDIO_SCHLEIFE_T296.md`.

## 0.610 Alpha – 17.11.2026

Kleiner Schritt nach 0.605 (= 0.6e, t291): Der Bot spielt seinen Zug Schritt für Schritt.

- **Bot-Zug in Einzelschritten:**
  - Der Bot führt eine Aktion aus, zeigt sie und denkt kurz nach. Danach plant er neu.
  - Angezeigt wird jede Aktion im Ticker oben links mit Kartenbild. Gespielte Karte und Ziel leuchten auf.
  - Die Denkpause schwankt je nach Tempo:
    - langsam: 1,1–2 s
    - normal: 0,6–1,4 s (Standard)
    - schnell: 0,2–0,45 s
  - Folgewahlen (Ziel, Feld) laufen kürzer. Der Regler heißt jetzt „Pause bei Folgewahl“.
  - Zu Beginn deines Zuges gibt es kein langes Nachholen mehr. Das Protokoll enthält weiter alles.
- **Reaktionsfenster:**
  - Nach jeder abgeschlossenen Bot-Aktion prüft das Spiel, ob du einen Soforteinsatz aus deiner AP-Reserve legal spielen kannst. Die Prüfung läuft als Trockenlauf auf einer Kopie der Engine. Karten „nur im eigenen Zug“ und Karten ohne Ziel fallen weg.
  - Gibt es einen, hält der Bot an und zeigt die Karten. Du kannst eine spielen, „Weiter“ wählen oder „In diesem Zug nicht mehr anhalten“.
  - Die Engine-Fenster (Feindkontakt, SAM, Geistiger Vorsprung, taktische Fenster) bleiben wie bisher.
- **Optionen** (Spielablauf und im Spiel):
  - „Bot-Tempo“ (`dc_bot_tempo`)
  - „Reaktionsfenster“ (`dc_bot_react`): immer anhalten, 5 s, nie
  - Der Reset löscht beide.
- **Robustheit:**
  - Ein einziger Planer mit Token: Der Bot kann nicht doppelt ziehen.
  - Der Bot pausiert, solange der Tab im Hintergrund ist, Optionen oder die Kartenansicht offen sind oder du gerade eine Karte angewählt hast.
  - Partieende oder Verlassen mitten im Bot-Zug verwerfen Plan und Fenster.
  - Ereignisse tragen eine laufende Nummer (`state.evN`). Vorher übersah die Oberfläche neue Ereignisse, sobald das Protokoll 80 Einträge erreicht hatte.
  - Live-Meldungen tippen nach verstrichener Zeit statt mit einem Timer je Zeichen. Unter Last zogen sie sich vorher über Minuten.
  - Eine Live-Meldung zeigt höchstens die letzten 6 Einträge. Der Bot wartet Meldungen nur in seinem eigenen Zug ab, im Zug des Menschen antwortet er sofort wie bisher.
- **Unverändert:**
  - Sim, Fuzz, Smoke und Balance laufen headless ohne Pausen. Der Hash aus 80 Partien mit fester Saat ist vorher und nachher identisch (40 : 40). Damit gibt es keine Balanceverschiebung.
  - Tutorial, Hotseat und LAN.
- **Neu:**
  - `web/js/ai/bot-seq.js`
  - Tests `tests/test_botseq_t291.js` (in `npm test`) und `tests/playwright_botseq_t291.mjs` (`npm run botseq-play`)
  - Doku `docs/technik/BOT_SEQUENZ_T291.md`
- `ui-play` läuft mit schnellem Bot-Tempo. Die Hilfe verweist auf `docs/current_state.md`. Cache `divcmd-alpha47a`.

- **CI (t289):** GitHub Actions aktiv (`.github/workflows/ci.yml`): bei Push/PR auf `main` und manuell `npm test`, `verify.py`, Engine-Fuzz und Text-Engine-Audit. `package-lock.json` wird jetzt versioniert (`npm ci`). Die Vorlage `docs/technik/ci-workflow.yml` ist entfernt; Beschreibung in `docs/technik/CI.md`. Die Browser-Gates bleiben lokal. Kein Spielcode geändert.
- **Doku (t286):** Vertical-Slice-Verfahren und zentrale Übersicht [`Division_Command/docs/current_state.md`](Division_Command/docs/current_state.md): 15 Slices (VS-01 bis VS-15) mit Status, Gates, offenen Punkten, priorisierten nächsten Schritten, „Zuletzt gemacht“ und Definition of Done. README(s), Docs-Index, Entwicklungs- und Archiv-Übersicht, Projektdokumentation §7/§8/§10 und die `STATUS_T*.md` verweisen darauf. Kein Code geändert, keine Versionsänderung.

## 0.6e Alpha – 13.11.2026

Kleiner Schritt nach 0.6d (t285).

- **KI und aktive Doktrin-Fähigkeiten:**
  - `listActions` bietet jetzt Schutzwall (Bollwerk), Feldreparatur und Überschuss (Sicherer Nachschub) sowie den Stellungswechsel an.
  - Der Bot nutzt die Feldreparatur vor den Angriffen (98 % der möglichen Züge) und Schutzwall mit übrigen AP (28 %, gewollt).
  - Überschuss nutzt der Bot, wenn sich die zweite Fähigkeit nach der Vorausschau lohnt. Mit 5 AP kommt das kaum vor.
  - Bei Unterstützungen mit zwei Fähigkeiten (Kommunikationszentrum) prüft der Bot jede einzeln.
- **Regelkonform:**
  - Feldreparatur: kostenlos, 1× pro eigenem Zug, nur beschädigte gepanzerte Einheiten. Vorher heilte die Engine 2 an jedem Ziel.
  - Überschuss: Eine Unterstützung, die ihre Fähigkeit in diesem Zug genutzt hat, wird für 2 AP wieder bereit. Vorher zog die Engine nur die AP ab.
- **Doktrinen:**
  - Bollwerk: zusätzlich +1 ATK für Einheiten mit mindestens 6 DEF. Im Spiegelmatch 42,5 → 50,4 %.
  - Sicherer Nachschub: Die Feldreparatur heilt alle beschädigten gepanzerten Einheiten um 2. Im Spiegelmatch 46,7 → 48,7 %.
  - Die Flächen beider Doktrinen sind neu gerendert.
- **Nationen:** unverändert. Gepoolt sind es vorher und nachher je 20 160 Partien, die größte Abweichung liegt bei 2,8 Punkten (Rauschen).
- **Stellungswechsel:** Die KI-Nutzung ist gebaut, aber im Standard aus (`kwMove: 0`). Eingeschaltet verschiebt sie die Nationen um bis zu 16 Punkte (Vesper, Sahr, Merovan, Lyr). Das bleibt für eine eigene Runde offen.
- **Startspieler-Vorteil:** bleibt bewusst unverändert.
- Details: `docs/balance/BALANCE_T285.md`, Sonderfälle in `docs/regeln/KARTEN_SONDERFAELLE.md`. Neuer Test: `tests/test_doctrine_actives_t285.js`. Cache `divcmd-alpha46a`.

## 0.6d Alpha – 13.11.2026

Kleiner Schritt nach 0.6c (t284).

- **Zwillinge:**
  - 157 Karten unterscheiden sich jetzt in Werten oder AP-Stufe, entweder durch einen Punkt-Tausch nach der Nationsneigung oder durch eine AP-Stufe im Wertband.
  - Gruppen mit gleichen Werten, gleichem Text und gleichen Schlüsselwörtern: 3 → 0, geprüft von `tests/test_twins_t284.js`.
  - Gruppen mit gleichen Werten und gleichem Text: 119 → 24. Diese 24 Gruppen unterscheiden sich nur über gedruckte Schlüsselwörter (Liste in `docs/regeln/ZWILLINGE_T284.md`).
  - Die neutralen Alpha-Ausgaben Sammelpunkt, Glaubensbanner und Marschbefehl haben jetzt eine andere AP als die Theryn-Ausgaben.
- **Doktrinen:**
  - Stoßtrupp: Infanterie +2 ATK.
  - Lauer: frisch eingerückte Einheiten bekommen den Bonus nur, wenn sie Infanterie sind.
  - Gegenstoß: Der Bonus gilt erst im nächsten eigenen Zug.
- **Nationen:**
  - Starterdeck-Tausche auf den Plätzen 31–60 (Ossaria, Namar, Karsk, Lyr, Caldris) und Poolwerte ±1.
  - Starterdecks: 44,0–56,8 % → 47,4–53,6 %, Streuung 3,1 → 1,6 Punkte.
  - Mischdecks: 42,9–57,9 % → 44,6–54,1 %, Streuung 3,8 → 2,1 Punkte.
- **Startspieler:**
  - Der Vorteil in Mischdecks (~57 %) kommt von der Einheitendichte.
  - Zwei Regelvorschläge sind nur dokumentiert, nicht eingebaut.
  - Details: `docs/balance/BALANCE_T284.md`.
- **Hotseat:** Der Endbildschirm zeigt neutral „SIEGER: Name“ statt GEWONNEN/VERLOREN aus Sicht von Sitz 0, und es gibt keinen Sieg- oder Niederlage-Klang.
- **Layout:** Bei 1024×576 blendet der Tisch im ersten Zug, wenn der Mulligan-Knopf sichtbar ist, den Bedienhinweis aus. So bleibt das Protokoll im Fenster.
- **Doktrin-Flächen** Stoßtrupp, Lauer und Gegenstoß zeigen die aktuellen Regeln. Die Kurztexte waren schon vor 0.6d veraltet.
- **Kartenflächen** neu gerendert (alpha40), Cache `divcmd-alpha45a`.

## 0.6c Alpha – 12.11.2026

Neue Buchstabenversion. Sie bündelt alles seit 0.6b (t244–t283). Bewusst keine 0.7: Die Balance liegt noch nicht im Zielkorridor, und ein menschlicher Playtest fehlt.

- **Befunde der Analyse t282 umgesetzt (t283):**
  - **LAN:**
    - Jeder Spieler bekommt nur seine eigene Sicht. Hand, Deck und verdeckte Karten des Gegners werden nicht übertragen (`getStateFor`/`logFor`).
    - `server.py` ist gehärtet: nur LAN, ändernde Endpunkte nur von derselben Herkunft, Größenlimit, WebSocket-Origin geprüft, Spielzüge nur von Sitzinhabern.
    - Der Gast hängt den Spieltisch ein. Der Host-Port lässt sich im Beitrittsfeld angeben.
    - Neuer Browser-Test mit zwei Clients: `npm run lan-play`.
  - **Regeln:**
    - RULES §20.1: Übrige AP verfallen zu Beginn des eigenen Zuges und sind nur Reaktionsreserve.
    - Mulligan nach §23.4 für 1 AP, einmal, im ersten eigenen Zug vor jeder anderen Aktion. Abweichend von §23.4 zieht man eine neue Hand von 5 statt 7 Karten, weil die Starthand der Engine 5 Karten hat.
    - Decks müssen genau 60 Karten und 2 Doktrinen haben und die Kopienlimits einhalten. Das wird beim Speichern und beim Partiestart erzwungen (`DC_checkDeckForMatch`). Zufallsdecks haben 60 Karten.
  - **Balance:**
    - Alle Karten mit 6+ AP kosten jetzt 5 AP (11 Karten).
    - Doktrinen überarbeitet: Bollwerk (+1 DEF, Schutzwall vollständig), Gepanzerter Fuß, Marsch aus dem Vollen, Normverband (Fehler bei `def: 0` behoben), Gegenstoß, Stoßtrupp.
    - 67 Poolwerte geändert, Starterdecks nur auf den Plätzen 31–60 angepasst.
    - Mischdecks 39,0–58,7 % → 43,8–58,2 % (Streuung 6,6 → 4,6 Punkte), Starterdecks 42,5–55,7 % → 43,8–56,3 %, Doktrinen 38–58 % → etwa 42–56 %. Details: `docs/balance/BALANCE_T283.md`.
  - **Oberfläche:**
    - 2,5D-Handkarten werden bei Hover und Fokus vergrößert (auch bei 1024 px lesbar) und sind per Tastatur bedienbar.
    - Die Knöpfe unter „Weitere Befehle“ (Frieden usw.) brechen um statt abgeschnitten zu werden.
    - Die Tutorial-Box dockt in kleinen Fenstern seitlich an.
    - Layout- und Screens-Test prüfen jetzt auch abgeschnittene Knöpfe.
  - **Karten:**
    - Die Erstschadenschutz-Wirkung steht wieder auf 14 Karten. Die Kartenflächen sind neu gerendert (alpha40).
    - Alle 9 ungelesenen Effektparameter werden jetzt gelesen; der Audit meldet 0.
    - 5 mechanische Zwillinge haben eigene Werte.
    - 98 Alpha-Karten tragen eine ausdrückliche Seltenheit.
    - Neuer Test `tests/test_cards_t283.js`; Details in `docs/karten/ZWILLINGE_T283.md`.
  - **Code:**
    - 59 leere `catch` protokollieren jetzt.
    - Risikoarmes Engine-Refactoring: `_defHas`.
    - CI-Vorlage für GitHub Actions (npm test, verify, fuzz, audit) unter `docs/technik/ci-workflow.yml`. Zum Aktivieren nach `.github/workflows/ci.yml` kopieren; Grok Bot fehlt dafür die GitHub-Berechtigung `workflow`.
    - Repo-Größe und LFS dokumentiert, ohne die Historie umzuschreiben: `docs/technik/REPO_GROESSE_LFS_T283.md`.
  - **Version 0.6c** überall: VERSION, version.js, file_version_info 0.6.2.0, Server-Banner (liest jetzt VERSION; vorher „0.21 Alpha“), Hilfe, README, LIESMICH. Cache `divcmd-alpha44a`.

- **Bibliothek: In der großen Kartenansicht blättern (t281):**
  - Unter dem Kartenbild gibt es jetzt die Pfeilknöpfe ‹ › mit Positionsanzeige, z. B. „12 / 348“. Auch die Pfeiltasten ← → blättern. In Textfeldern bleiben die Pfeiltasten beim Feld.
  - Geblättert wird in der aktuellen Liste, also mit aktivem Reiter, Suche und Tags und in deren Reihenfolge. Der Detailbereich rechts und die Deck-Aktionen beziehen sich auf die gerade gezeigte Karte.
  - An der ersten und letzten Karte ist der Knopf gesperrt, es gibt keinen Umlauf. Esc schließt weiterhin nur die Ansicht.
  - Kurzer Übergang, der „reduced motion“ beachtet. Auf Touchgeräten kann man über das Bild wischen. Die Nachbarbilder werden vorgeladen.
  - Die Kartenansicht in der Partie ist unverändert.
  - Tests: `tests/test_libzoom_t281.js` (in `npm test`) und `npm run libzoom-play` (Browser, 1024/1280/1920).
  - Korrektur: Lange Doktrinnamen wie „Etappensicherung“ werden bei 1024 px nicht mehr mitten im Wort umbrochen, sondern deutsch getrennt („Etappensi-cherung“).
  - Cache `divcmd-alpha42c`.
- **Alle Bildschirme überarbeitet (t280, Stufe 2): Tisch, Kartenansicht, Rückfragen, Tutorial:**
  - Messung vorher (Bildschirm-Prüfung nach Stufe 1): 14 Befunde.
    - 2,5D: „Hauptmenü“, „Aufgeben“ und „Playtest“ lagen über den Reitern Protokoll/Chat. Das waren unsichtbare Knöpfe im zugeklappten „Weitere Befehle“, die trotzdem Platz belegten.
    - 2,5D bei 1024 px: „Zugende“ und „Optionen“ ragten 8 px aus dem Fenster.
    - Tutorial-Einstieg: Der Knopf „Tutorial überspringen“ lag 12 px über dem Titel.
    - Bibliothek bei 1024 px: Die Tag-Auswahl klappte links aus dem Bild.
  - Flacher Tisch im Designsystem (`web/css/ui-table.css`, nur Optik, das t279-Raster bleibt):
    - generierte Filzbespannung mit Höhenlinien (`assets/ui/table-felt.webp`)
    - eingelassene Felder mit roter Gegner- und goldener eigener Seite
    - Niemandsland als Band mit Frontlinie
    - Handablage aus Leder (`assets/ui/hand-leather.webp`)
    - gekörnte Panels und Spielerplaketten mit Seitenfarbe; die Plakette des aktiven Spielers pulsiert sanft, außer bei „reduced motion“
    - Protokoll-Reiter, Zugtimer und Spaltentitel im neuen Stil
  - 2,5D-Ansicht:
    - Kamera-Leiste als Plakette.
    - Die Gegnerplakette liegt nicht mehr unter der Leiste.
    - Die Befehlsknöpfe passen in schmale Spalten.
    - Zugeklappte Befehle sind wirklich ausgeblendet.
  - Große Kartenansicht (Bibliothek und Partie):
    - Panel mit Eckzierden (`assets/ui/corner-tr|bl|br.svg`), Werte als Plaketten, runde Schlagwort-Chips.
    - In der Bibliothek ist „Zum Deck hinzufügen“ die Hauptaktion. „In Bibliothek Ablegen“ heißt jetzt „Aus dem Deck nehmen“, und Schließen ist eine Nebenaktion.
    - Esc schließt nur die Ansicht statt die ganze Bibliothek.
  - Rückfragen „Spielstand zurücksetzen“: Panel mit Warnzeichen und Eckzierden. Esc gehört dem Dialog, die Kennung `#dc-reset` war vorher falsch.
  - Tutorial-Box:
    - Eckzierden, Körnung, gerahmtes Porträt und runder Fortschrittsbalken.
    - Der Titel hält Abstand zum Überspringen-Knopf.
  - Tests: `tests/test_ui_table_t280b.js` (npm test). Cache `divcmd-alpha42b`.

- **Alle Bildschirme überarbeitet (t280, Stufe 1):**
  - Messung vorher (25 Ansichten bei 1024×576, 1280×720 und 1920×1080): 109 Befunde. Im Hauptmenü lagen die neun Knöpfe auf dem Logo, der oberste war abgeschnitten. Der Startknopf lag auf dem Sternenemblem. In der Offiziersakte füllte das Porträt bei 576 px den Schirm, Felder und „Akte anlegen“ lagen darunter. Einzelspieler hatte weiße Standardfelder, „Bereit“ und „Gefecht beginnen“ lagen unter dem Rand. Der Bot-Dialog lag im Seitenfluss und hatte bei Werkseinstellung keinen Ausgang. Die Optionen hatten winzige Reiter mit grünem Aktivzustand. Der Rückblick „Handlung“ lief unten aus dem Bild. Der Bibliothekshinweis beschrieb Klick und Doppelklick vertauscht.
  - Designsystem (`docs/UI_DESIGN_T280.md`, `web/css/ui-system.css`): Abstände, Schriftstufen, Farben, Knöpfe (Haupt/Neben/Gefahr/Zurück mit Hover, Fokusring, gesperrt), dunkle Felder, goldene Regler mit Füllstand, Kästchen, Panels, Bewegung mit reduced-motion.
  - `web/css/ui-screens.css` und `web/js/ui/ui-screens.js`:
    - Hauptmenü mit kleinerem Logo oben links, Kommandopanel links (Symbole, Kurzbeschreibungen, Nebenpunkte 2×2) und Porträt rechts.
    - Arbeitsseiten als Panel mit Titelleiste und klebender Aktionsleiste (Zurück links, Hauptaktion rechts). Auf großen Schirmen wachsen die Panels mit. Esc = Zurück.
    - Einzelspieler mit Bildkarten „Gegen die KI“ und „Hotseat“, zweispaltigem Formular und Hinweis, wenn kein zweiter Offizier existiert. Dabei behoben: Das zweite `onchange` hatte das Ein- und Ausblenden der Hotseat- und Bot-Zeilen überschrieben.
    - Bot-Dialog als Overlay, Speichern/Zurücksetzen/Abbrechen immer sichtbar, Esc schließt.
    - LAN mit Bildband, Suchzeile über der Aktionsleiste und Lobby-Sitzen als Karten.
    - Offiziersakte und Benutzer: Formular links, Porträt rechts, Kacheln ohne überlaufende Namen, „Akte speichern“ in der Aktionsleiste.
    - Optionen mit Reiterleiste samt Symbolen, Einstellungszeilen und Gefahrenzone.
    - Playtest-Fenster und Partie-Optionen im selben Dialogstil. Der Rückblick scrollt.
    - Endbildschirm mit Sieg- oder Niederlagengemälde.
  - Bibliothek: Abzeichen „im Deck / erlaubt“ je Karte in Seltenheitsfarbe (Gold 1, Silber 2, Bronze 4, „voll“) und Fortschrittsbalken 60 Karten + 2 Doktrinen mit Restangabe. Die Limitmeldung ist deutsch und fällt auf. Leerer Filter mit „Filter zurücksetzen“. Der Hinweis passt zur Bedienung.
  - Generierte Grafiken (WebP, im Offline-Cache): `assets/ui/mode-ki`, `mode-hotseat`, `mode-lan` (960×540), `end-victory`, `end-defeat` (1280×720), `panel-grain`; dazu `title-back-poster.webp` (Standbild des Titelvideos) sowie die SVGs `icons.svg` (18 Symbole), `corner.svg` und `search.svg`.
  - Tests: `tests/test_ui_screens_t280.js` (npm test) und `tests/playwright_screens_t280.mjs` (`npm run screens-test`: 25 Ansichten × 3 Größen, Überlappung, abgeschnittener Text, außerhalb, Hauptaktion sichtbar). Cache `divcmd-alpha42a`.

- **Tisch aufgeräumt (t279):**
  - Messung vorher (6 Fenstergrößen von 1024×576 bis 2560×1440, Partie mit eigenem Zug und Gegnerzug, Tutorial, Feindkontakt): 755 Befunde. Der Musiktitel lag absolut über der ganzen Kopfzeile (Logo, Zuganzeige, beide Statuszeilen). Hand, eigene Stapel, Doktrinen und Name ragten unten aus dem Bild. Das schwebende Protokoll und das Versionsschild „Alpha 0.6b“ deckten Felder ab. Die Befehlsspalte rutschte unter 1100 px unter den Tisch. Schlüsselwörter auf Feldern waren abgeschnitten.
  - Neue Kopfleiste in drei Zonen: links Logo mit Version, in der Mitte Partie (Gefecht gegen KI / Hotseat / LAN / Grundausbildung, ggf. Trophäen-Modus) mit Musiktitel und „Zug X · am Zug: …“. Rechts je Spieler eine Plakette mit Name, „am Zug“-Marke, AP als Rauten, SP-Balken und Hand/Deck. Die eigene Plakette steht außen, der aktive Spieler leuchtet gold. Auf großen Bildschirmen wächst die Leiste mit.
  - Flacher Tisch als festes Höhenraster aus der Fensterhöhe (Gegnerleiste, Support, Front, Niemandsland, eigene Front, eigener Support, Handleiste). Alles passt ohne Scrollen ins Bild, die Handkarten sind größer als vorher. Die Zonennamen stehen hochkant in einer Randleiste. Gegnerstapel und Ziele haben einen eigenen Platz rechts in der Gegnerleiste.
  - Das Protokoll ist in der rechten Befehlsspalte angedockt, weiter über „Protokoll“ ein- und ausblendbar. Das Versionsschild ist im Spiel aus. Schlüsselwörter brechen um. „Weitere Befehle“ sind zweispaltig. Die 2.5D-Ansicht bleibt unverändert.
  - Neu `web/css/table-hud.css`, Plaketten und Zonenbeschriftung in `app.js` (`hudPlate`, `hudScenarioName`). Tests: `tests/test_table_hud_t279.js` (npm test) und `tests/playwright_layout_t279.mjs` (`npm run layout-test`: keine überlappenden HUD-Boxen, kein abgeschnittener Text, nichts außerhalb des Fensters bei allen 6 Größen). Cache `divcmd-alpha41f`.

- **Spielstand zurücksetzen (t278):**
  - Neuer Knopf „Spielstand zurücksetzen …“ in Optionen › System, dazu klein „Speicher löschen“ unten rechts auf dem Startbildschirm. Zweistufige Bestätigung im Spielstil, die auflistet, was gelöscht wird.
  - Gelöscht werden alle Speicherschlüssel mit Präfix `dc_` in localStorage und sessionStorage (Offiziersakten, aktiver Benutzer, Decks, Einstellungen, Audio, Tempo, Kamera, Tutorial-Merker …) sowie die IndexedDB `dc_playtest`. Fremde Schlüssel desselben Ursprungs und die Offline-Caches (nur Programmdateien und Bilder) bleiben. Danach lädt das Spiel neu auf den Startbildschirm; „Spiel starten“ öffnet wieder das Tutorial.
  - Neu `web/js/ui/reset.js`, `web/css/reset.css`, `DCPlayStore.closeDb()`; Tests `tests/test_reset_t278.js` (npm test, prüft auch, dass jeder Speicherschlüssel im Code mit `dc_` beginnt) und `tests/playwright_reset_t278.mjs` (`npm run reset-play`).
  - Hilfe: Optionen-Eintrag; AP-Text an die Engine angepasst (Rest-AP nur als Reaktionsreserve im gegnerischen Zug, zu Beginn des eigenen Zuges wieder 5). Cache `divcmd-alpha41e`.

- **Tutorial „Grundausbildung“ (t275):**
  - Beim allerersten „Spiel starten“ (kein Merker, noch kein Benutzer) läuft zuerst ein geführtes Übungsgefecht als eigene Instanz, danach Offiziersakte bzw. Hauptmenü. Ab dem zweiten Start direkt ins Menü.
  - 6 Kapitel, 25 Schritte, etwa 10 Minuten, mit Ausbilder Hauptmann Kessler: Ziel 5 SP, Front, AP (beide 5 in Zug 1), Hand, Einheit legen, Eingraben, Angriff und Gegenschlag, Steilfeuer I–V, AP-Reserve, Zugende, Feindkontakt (Deckung suchen, 2 AP wie aufgedruckt), Doktrinen, Support, Ausrüstung, Soforteinsatz, Sieg über die Elite, Deckbau (60 + 2, Nationen mischbar, Gold 1 · Silber 2 · Bronze 4, Elite als Merkmal).
  - Echte Engine-Regeln mit festen Decks und Zugfolge; falsche Aktionen werden mit Hinweis geblockt. Spotlight mit Ausschnitt, Pulsrahmen, wandernder Pfeil, schwebende Schadenszahlen und SP, Siegbanner, Töne aus dem vorhandenen Satz, „Zurück“ und „Tutorial überspringen“ (mit Rückfrage, auch Esc).
  - Eigenständig: eigene Engine, kein Timer, kein Playtest-Protokoll, keine Benutzer/Decks/Spielstände; einziger Speicher `dc_tutorial_done`. Wiederholen über den neuen Menüpunkt „Tutorial“.
  - Neu `web/js/tutorial/scenario.js`, `web/js/ui/tutorial.js`, `web/css/tutorial.css`, Haken in `app.js`, Design `docs/TUTORIAL_T275.md`, Tests `tests/test_tutorial_t275.js` (npm test) und `tests/playwright_tutorial_t275.mjs`; `ui-play` überspringt das Tutorial beim frischen Profil. Hilfe (Menüpunkte). Cache `divcmd-alpha41d`.

- **Analyse und Stand t271:**
  - Feindkontakt-Fenster bietet nur noch Reaktionen an, deren Bedingung erfüllt ist: Militärische Ehren (Veteran), Kriegsgericht (zwei Fronteinheiten), Rationen (Infanterie), Minen legen (freier Platz), Napalm (gegnerische Front). Vorher scheiterte die Wahl, und das Fenster kam wieder (ui-play Seed 1234). Neu `_reactUsable`, Test `tests/test_react_usable_t271.js`; `ui-play` drückt auch „Bestätigen und weitergeben“.
  - Balance bestätigt ohne Änderung: Starter 48,3–52,1 %, Misch 49,1–51,0 %, Startspieler 48,7 / 49,3 %.
  - Prüfskript unverändert zu t268 (t267 14/14), Browser-Test Seeds 1234, 31337, 4711, 271, 77 grün (je 5 Partien); `ui-play` sucht das Neutralisieren jetzt im gegnerischen Support (vorher Fehlmeldung bei Seed 77).
  - Status in `docs/entwicklung/STATUS_T271.md`; Hilfe (Entwicklungsstand, Fehlende Features, Fortschritt, Prozent: 67 %, Kernspiel 77 %). Cache `divcmd-alpha41c`.

- **Einheitliche Schrift auf den Vorderseiten (t270):**
  - Regeltext für alle Kartentypen fest 66 px (Überschrift 68) auf der 1536er-Arbeitsfläche. Vorher gab es automatische Stufen von 60 bis 36 px.
  - Nur Eidträger und Flankenmeister (Elite mit drei Schlüsselwörtern) fallen auf die Notfallstufe 48 px zurück. Der Build meldet das als `WARN t270`.
  - Kartennamen fest 80 px; vorher 86/62/50 px je nach Zeichenzahl. Nur 9 sehr lange Namen werden auf Plakettenbreite verkleinert (66–76 px). Doktrin-Namen fest 80 px (vorher 92/70).
  - Zitat fett-kursiv 42 px statt kursiv 36, senkrecht mittig zwischen Trennlinie und Unterkante. 13 lange Zitate laufen zweizeilig. Bei Elitekarten bleibt das Zitat mittig und frei vom Orden.
  - Alle 1.746 Vorderseiten neu gerendert (alpha40, 1024×1428). Cache `divcmd-alpha41b`.

- **Balance und eindeutige Karten t268, Elite-Zitat t269:**
  - Alle 16 Nationen liegen zwischen 48 und 52 % (Bot gegen Bot, 23.040 Partien je Modus).
    - Starterdecks 44,9–55,3 → 48,9–51,1 %, Mischdecks 42,1–56,1 → 48,4–51,4 %.
    - Startspieler 48,7 bzw. 49,6 %.
  - Keine funktionsgleichen Karten mehr (vorher 179 Gruppen / 599 Karten mit gleichen Werten und gleichem Text) und keine doppelten Namen (vorher 57, IDs unverändert).
    - Unterschieden wird über Wertetausch, Zahl ±1 mit AP ±1 oder einen kleinen Zusatz bei +1 AP: Ziehe 1 Karte / Träger zerstört → ziehe 1 / Heilung 1 zu Zugbeginn.
    - Alles läuft über bestehende Engine-Effekte; Pool-Bausteine `theal`/`sdef` über `CM`.
  - 712 Karten geändert; vollständige Liste alt → neu in `docs/regeln/BALANCE_T268.md`, Vorgehen und Tabellen in `docs/entwicklung/STATUS_T268.md`.
  - Werkzeuge: `scripts/balance/cards_t268.js`, `profile_t268.js`, `tune_t268.js`, `names_t268.json`, `manual_t268.json`.
  - Neuer Test `tests/test_unique_cards_t268.js`; `tests/test_nation_pools.js` prüft die neuen `CM`-Bausteine sowie Bonus mit Heilung.
  - Kurztexte: Fehler „1 K..“ und „Wähle eine Feind“ behoben, keine Vorderseite mehr über 120 Zeichen.
  - Elitekarten: Zitat wieder mittig über die volle Breite, Orden darüber ohne Überdeckung. Alle Vorderseiten neu gerendert (alpha40, 1024×1428).
  - Hilfe (Entwicklungsstand, Fehlende Features, Fortschritt, Fortschritt in Prozent: 67 %, Kernspiel 77 %). Cache `divcmd-alpha41a`.

- **Kartenreparatur t267:** Die 14 Karten aus der Prüfung t265 wirken wie gedruckt (Lesarten und Sonderfälle in `docs/regeln/KARTEN_T267.md`).
  - Neuer Effekt `NEGATE_BONUS` (gegnerische Einheit: gespeicherte ATK-Boni und DEF über Druckwert weg, laufende Boni bis Ende des nächsten gegnerischen Zugs aus): Verfahrensbruch und Keine Sterne (nur Elite-Ziel, ziehe 1), Modellstopp (ziehe 1), Kein Schrein (danach eigene Einheit +1 DEF).
  - Eigener Bonus nach Feindziel (`param.side: 'own'`, neue Wahl „Eigene Einheit für den Bonus“): Notimplantat, Stoßtrupp, Lokalisierung (Soforteinsatz), Rasten, Kein Schrein, Opfergabe. Vorher stärkte der Bonus die gewählte Feindeinheit.
  - Opfern zerstört keine Feinde mehr ohne Kartentext (vorher 2): Opfergabe (nur DEF ≤ 2, heilt eine andere eigene um 2), Ablösung (Ersatz aus der Hand in denselben Abschnitt, Kosten bis +1, heilt 1). Letzter Ruf nur noch mit eigener Infanterie.
  - Verbandskasten heilt 1 am Zugende ohne Angriff (vorher 3 + Nachbarn 2 zu Zugbeginn); Werkstattmarke nur Panzer/Fahrzeug, heilt 1 zu Zugbeginn, solange beschädigt; Ortungsband: Ziel −1 DEF beim Angriff. `MEDIZIN` liest `self`/`flank`.
  - Stillprobe: neuer Text „Wähle eine gegnerische Fronteinheit: decke sie auf; −2 ATK bis Zugende.“ (alter Text war ein Entwurfsrest mit Fragezeichen), Front neu gerendert.
  - Bot bewertet die neue Wahl. Test `tests/test_cards_t267.js` (20 Fälle, rot auf altem Stand), Prüfskript mit Abschnitt `t267` (14/14 OK). Balance neu gemessen (`docs/entwicklung/STATUS_T267.md`): Rothain Starter 55,7 → 51,7 %, Theryn Starter 50,9 → 49,1 %, übrige Nationen innerhalb der Streuung. Hilfe (Entwicklungsstand, Fehlende Features, Fortschritt, Fortschritt in Prozent: 66 %, Kernspiel 75 %). Cache `divcmd-alpha40z`.

- **Analyse t265 (nur Diagnose, keine Spielmechanik geändert):**
  - Prüfung Kartentext gegen Engine über alle 1.746 Karten, alle 389 Soforteinsätze im Ablauf, alle Effektparameter und Soforteinsätze mit Feindziel (`scripts/balance/audit_text_engine_t265.js`). Ergebnis in `docs/regeln/TEXT_ENGINE_AUDIT_T265.md`: 10 Karten wirken anders als gedruckt (Verfahrensbruch, Keine Sterne, Modellstopp, Kein Schrein, Stillprobe, Opfergabe, Ablösung, Verbandskasten, Werkstattmarke, Ortungsband), 4 Texte stärken die gewählte Feindeinheit (Notimplantat, Stoßtrupp, Lokalisierung, Rasten). Gemeldet, nicht behoben.
  - Statusanalyse `docs/entwicklung/STATUS_T265.md`; Hilfe Entwicklungsstand, Fehlende Features, Fortschritt und Fortschritt in Prozent aktualisiert (64 % bis Early Access, Kernspiel 74 %). Musik nachgezählt: 15 Stücke statt 16.
  - Hilfe: Textbereich jeder Hilfe-Seite liegt auf halbtransparentem Schwarz (`rgba(0,0,0,0.7)`, abgerundet), das Hintergrundbild scheint durch. Nur CSS der Hilfe.
  - Browser-Test `ui-play` mit 8 weiteren Seeds: 38 Partien, 6 von 8 Seeds grün; 2 Abbrüche (4711, 31337) sind Zeitüberschreitungen des Tests (180 s), weil die Meldungen nach langen Bot-Zügen so lange laufen. Kein Einfrieren, nicht behoben. Cache `divcmd-alpha40y`.

- **Hänger „Der Gegner prüft Reaktionen“ und Armageddon (t259):**
  - Hänger aus `ui-play` (t258, Zug 16): Der Warte-Dialog für eine Bot-Wahl (Feindkontakt, SAM, Geist, `tac-*`) blieb liegen, wenn der Bot seine Wahl ohne neue Live-Meldung erledigte (z. B. Gefechtsabbruch verworfen), oder wenn `render()` ihn über eine laufende Meldung legte und deren Abschluss das Overlay dann nicht mehr schloss. Neu: `closeStaleWaitOverlay()` (nach Bot-Aktion, nach `render()`, bei leerer Meldungs-Warteschlange, beim Meldungsende), kein Warte-Dialog über laufenden Meldungen, Wächter (`armWaitWatchdog`, jede Sekunde; stößt den Bot nach 4 s erneut an). Zusätzlich stellt `guardPendingUi()` einen verlorenen eigenen Feindkontakt-/SAM-/Geist-Dialog wieder her (render() kehrte bei unverändertem Brett vor `showPending()` zurück; im Browser-Test als „Offene Auswahl ohne Bedienelement“ gesehen), auch jede Sekunde über den Zugtimer. Meldungs-Wache `guardEventPump()`: bleibt die Meldungs-Warteschlange 8 s „beschäftigt“, ohne dass eine Meldung sichtbar ist, wird sie freigegeben (im Browser-Test gesehen); Karten-Flüge vor einer Meldung zählen nicht. Meldungen haben eigene Timer: Vorher teilten sich alle Meldungen einen Timer, eine neue Meldung löschte den Tipp-Timer der laufenden, deren Text blieb stehen (z. B. bei „Test“) und die Pumpe war minutenlang „beschäftigt“. Eine sichtbare Meldung, die sich 15 s nicht verändert, wird ebenfalls beendet. Diagnose-Hook `dcEventDebug()` für `ui-play`. Engine: Das Feindkontakt-Fenster bietet nur noch bezahlbare Handreaktionen an. Vorher stand dort z. B. Napalm bei 0 AP; die Wahl scheiterte, und der Dialog verschwand (Browser-Test, Seeds 77/259). Regel ergänzt in `docs/regeln/RULES_v0.5_GRUNDKONZEPT.md`. Test `tests/test_ui_t259.js` (7 Fälle, rot auf altem Stand).
  - Armageddon wirkt jetzt vollständig nach Kartentext: Feld räumen, Armageddon und beide Hände auf den Ablagestapel, Ausspieler und Gegner ziehen je 5 über die normalen Ziehregeln (leeres Deck → Ablagestapel mischen), dann Münze. Vorher blieben die Hände liegen und die Karte selbst ging verloren. Bot bewertet Armageddon gesondert (`scoreArmageddon`). Test `tests/test_armageddon_t259.js`, Regeln in `docs/regeln/KARTEN_SONDERFAELLE.md`.
  - Hilfe (Beispielzüge, Entwicklungsstand, Fehlende Features, Fortschritt) angepasst. Cache `divcmd-alpha40x`.

- **Hilfe und Statusanalyse (t258):** Hilfe-Menü neu gegliedert: Marktanalyse (Vergleichsspiele KARDS, Hearthstone, Legends of Runeterra, Gwent, Marvel Snap, Flames of War; Steam-Kennzahlen von Game Market Data, mit Quellen), Entwicklungsstand (nachgezählte Zahlen), Fehlende Features, Fortschritt (Verlauf, Meilensteine) und Fortschritt in Prozent (65 % bis Early Access, Gewichtung je Bereich, Methodik). Veraltete Regelzeile „Startspieler 3 AP“ in der Hilfe korrigiert. Cache `divcmd-alpha40w`. Doku: `docs/entwicklung/STATUS_T258.md`.

- **Browser-Fehler beim Ausspielen (t256):** Im Browser hing die Seite, sobald man eine Karte auf ein Feld legte. Ursache: Die Bot-Proben aus t254 kopierten die Engine samt dem `dispatch`-Hook der Oberfläche (Playtest-Logger). Jede Probe lief dadurch über die echte Partie und rief erneut den Bot-Vorschlag auf. Das war eine Endlosschleife, und der Bot veränderte beim Nachdenken den echten Stand. `cloneEngine` übernimmt jetzt keine eigenen Funktionen bzw. Hooks mehr. Weitere Fehler aus dem Browser-Durchlauf:
  - „Gefecht beginnen“ startete jede Partie doppelt.
  - Der Münzwurf lag unter dem Schleier und wurde vom Countdown überschrieben. Begann der Bot, zog er nie.
  - Gezogene Karten des Gegners erschienen in der Meldung offen.
  - Eine Meldung konnte stehen bleiben; jetzt per Klick überspringbar, mit Sicherheitsfrist.
  - Neuladen (F5) beendete `server.py` (jetzt Gnadenfrist).
  
  Neu ist der Browser-Test `npm run ui-play` (Playwright/Chromium, nicht in `npm test`) und `tests/test_ui_t256.js` (in `npm test`). Cache `divcmd-alpha40v`. Doku: `docs/technik/UI_TEST_T256.md`.

- **Startspieler (t257):** Beide Spieler haben im ersten Zug **5 AP** (`opening_starter_ap_penalty` 2 → 0). Ausgleich bleibt das Ziehen: Der Startspieler zieht in Zug 1 keine Karte, der Zweite zieht zu Beginn seines ersten Zuges 1 und hat damit eine Karte mehr. Regeltexte (Hilfe, Glossar, Münzwurf-Overlay, docs/regeln). Startspieler-Quote mit dem t254-Bot: 47,8 % (Starter) und 48,5 % (Misch), zuvor 43,7 / 43,8 % angepasst; das „(Start: N)“-Badge erscheint nur noch bei aktivem Abzug. Cache `divcmd-alpha40u`. Messung: `docs/balance/STARTSPIELER_T257.md`.

- **Balance und Reskins (t255):** Nationen neu ausbalanciert (Ziel 46–54 %). Gemessen wurde mit dem t254-Bot in 69.120 Partien je Modus. Hebel waren vor allem Doktrinpaare:
  - Abnutzung zieht keine Karte mehr.
  - Gepanzerter Fuß gibt nur noch ausgerüsteten Einheiten +1 DEF.
  - Marsch aus dem Vollen gibt beim Einrücken kein dauerhaftes +1 DEF mehr. Das war ein Text-Fehler: gedruckt war „bis Zugende“.
  - Schwerpunkt greift ab 2 Einheiten.
  - Sturmangriff wirkt auf die zwei stärksten Infanterien.
  - Auswertung hält bis zum Ende des nächsten eigenen Zuges.
  - Verteilte Stellung gibt +2 DEF.

  Dazu kommen gezielte Wertänderungen (±1 ATK/DEF/AP) an Karten aus den Starterdecks und Pools.
  - **Regelkorrektur:** „Erleidet der Träger Schaden, heilt er danach 1“ rettet nicht mehr vor tödlichem Schaden.
  - **Reskins:** 54 mechanisch gleiche Karten verschiedener Nationen haben jetzt je Nation eine eigene Wendung, zum Beispiel allein im Abschnitt, Überzahl, Klassenbedingung, Heilung mehrerer Einheiten oder Beobachten. Averon und Orthea markieren Feinde jetzt als beobachtet, statt nur aufzudecken.
  - **Engine:** Neue CM-Bedingungen `is:`, `superior` und `wounded`. Neue Optionen `turnheal count`, `REVEAL observe` und Sturmangriff `count`. Der Bot nutzt alles über `listActions`/`dispatch`.
  - **Karten und Cache:** 224 Vorderseiten neu (alpha40), Cache `divcmd-alpha40t`.
  - **Doku:** Sonderfälle in `docs/regeln/EFFEKT_SONDERFAELLE_T255.md`, Details in `docs/balance/BALANCE_T255.md`.

- **Bot-KI (t254):** Der Test-Bot ordnet seinen Zug in Stufen (dringende Neutralisierung, Kampfausrüstung und starke Effekte, vernichtende Angriffe, übrige Ausspielungen), prüft Massen, Gassen, Gehorsam, Letzter und Mobilisierung per Vorausschau auf einer Engine-Kopie, nutzt aktivierbare Fähigkeiten eigener Karten, spielt Panzer gezielt für Blitzkrieg, legt Vertragsclip nur mit Soforteinsätzen und testet jede Aktion vorab (0 abgelehnte Aktionen). Im Browser trifft der Bot Folgewahlen jetzt selbst statt mit der ersten Option. Neuer Bot gegen alten: 78,6 % (Misch) / 78,0 % (Starter). Kartenregeln und Preise unverändert. Cache `divcmd-alpha40s`. Messung, Balancefolgen und Vorschläge: `docs/balance/BOT_KI_T254.md`.

- **Effekte (t251):** Drei Teil-Stubs aus dem Scan t250 greifen jetzt wie gedruckt: Vertragsclip (`EQUIP_DISCOUNT_AURA` in `costOf`, Träger Elite oder Unterstützung), Blitzkrieg (`BLITZ_LOCK_SUPPORT`: Sperre gegnerischer Unterstützungsfähigkeiten in der nächsten Runde nach einem Panzer-Ausspiel) und Schläferzelle (`NEUTRALIZE`, 2 AP über `listActions`/`dispatch`). Preise unverändert, sofern die Nachsim das bestätigt. Sonderfälle: `docs/regeln/EFFEKT_SONDERFAELLE_T251.md`. Begründung: `docs/balance/BALANCE_T251.md`.

- **Soforteinsätze (t250):** Psychologie der Massen, Blinder Gehorsam, Einsame Gassen, Der Letzte der steht und Mobilisierung wirken jetzt wie gedruckt (Massen-Folge, +2 ATK und freie Frontangriffe, Füllen aus dem Deck, Opfer/+1/+1/SP-Flag `letzterDerSteht`, Mobilisierung bis zu 2). Bots und LAN-Sync über bestehende Pending-Aktionen. t249-Preise nach kurzer Sim mit echter Wirkung belassen. Sonderfälle: `docs/regeln/SOFORT_SONDERFAELLE.md`. Stub-Scan (nur Liste): `docs/balance/STUB_SCAN_T250.md`. Begründung: `docs/balance/BALANCE_T250.md`.

- **Soforteinsätze (t249):** Zehn Grundset-Karten mit 0 AP neu bepreist: Luftschlag 4, Dammbruch 6, Psychologie der Massen 6, Generalmobilmachung 4, Blinder Gehorsam 6, Einsame Gassen 6, Mobilisierung 3, Deckung suchen 2, Selbstopfer 2, Der Letzte der steht 3. Deckung suchen gewährt jetzt wirklich +3 V bis zum Angriff. Vorderseiten neu (alpha40), Cache `divcmd-alpha40r`. Begründung und Simulation: `docs/balance/BALANCE_T249.md`.

- **Bibliothek (t248):** Der Nationsfilter zeigt nur noch die 100 Karten der Nation plus ihre 2 Starter-Doktrinen. Neutrale (Grundset, Taktik-Entwürfe, 4 unzugeordnete Doktrinen) erscheinen unter „Neutral“ und „Alle Nationen“. Die Dropdown-Zähler entsprechen der Listenlänge. In der Alle-Ansicht tragen Neutrale ein Herkunfts-Badge „Neutral“. Deckbau (freies Mischen, beliebige 2 aus 36 Doktrinen) unverändert.
- **Napalm (t248):** `dc_so_napalm` kostet **3 AP** statt 0 (3 Sofortschaden plus DoT 1 je Zug des Besitzers). Vorderseite neu gerendert (alpha40). Begründung und Simulation: `docs/balance/BALANCE_T248.md`. Service-Worker-Cache `divcmd-alpha40q`.

- **Kommentare (t245):** Dateiköpfe und JSDoc/Docstrings an Engine, UI, Bots, Tests, Skripten und Kartendaten (Köpfe/Abschnitte, nicht pro Karte). Keine Logikänderung.
- **Repo-Aufräumung (t245):** Klare Ordnerstruktur (`tests/`, `scripts/` nach Zweck, Doku mit `entwicklung/` und `archiv/`). Simulations-Rohdaten nicht mehr im Repo (`scripts/balance/out/`, `.gitignore`). Keine Regel- oder Balanceänderungen.
- **Ausrüstung-Reparatur (t244):** Panzerplatte Serie, Zieloptik Konzern und Passoptik – durch den Parser der Kartenprüfung auf 0 gesetzte Werte sind wiederhergestellt (inkl. Originalbedingungen im Effekt und Text). Verbindungssiegel wirkt nur noch wie gedruckt (Aufdecken beim Anlegen, ohne +1 ATK gegen beobachtete Ziele). Die übrigen Kürzungen der Prüfung t212 bleiben bewusst. Verzeichnis: `docs/regeln/KARTEN_KUERZUNGEN.md`.


## 0.6b Alpha – 10.11.2026

Neue Buchstabenversion: Startspieler-Regel geändert (3 AP im ersten Zug), verdeckte Fallen spielbar, Balance für realistische Mischdecks.

### Regeln & Engine
- **Startspieler-Ausgleich:** Der Startspieler hat im ersten Zug **3 statt 4 AP** (`opening_starter_ap_penalty` 1 → 2). Keine Zusatzkarte; der Zweite zieht beim ersten Zugwechsel wie bisher 1 Karte. Simulation: Siegquote Startspieler 54,5 → 50,0 % (Starterdecks), realistische Mischdecks 50,2 % (je 34.560 Partien, ±0,5).
- **Verdeckte Fallen** im Support lösen bei Feindkontakt als Reaktion aus (ohne weitere AP, RULES §12.1). Vorher wurden sie angeboten, ließen sich aber nicht spielen. Ohne gültiges Ziel bleiben sie verdeckt liegen.

### Balance
- **Realistischer Mischdeck-Generator** für Simulationen (`scripts/nation_pools/mixed_deck.js`): 30 Einheiten, 10 Ausrüstung, 8 Unterstützung, 12 Soforteinsätze, halb Pool, halb Starterdeck. Averon, Dargan und Ossaria liegen damit bei 48–51 %; die Werte unter 45 % aus t237 waren ein Artefakt des alten Testdecks.
- **Caldris** im Mischdeck 57,7 → 53,7 %: 14 Poolkarten um eine Stufe schwächer (u. a. Panzerschild Caldris Schaden −2 → −1, Feldklinik 3 → 4 AP, Vollschutzweste +3 → +2 DEF). **Namar** Kaipanzerung 1 → 2 AP. Zweiter Schritt (t240): Schildträger 2/4 → 2/3, Sanitätspanzer 2/4 → 2/3, Oberste Fürsorge 4/6 → 4/5, Schild heben +2 → +1 DEF, Schutzschild leicht +2 → +1 DEF; Caldris gemischt 54,5 → 52,9 % (69.120 Partien), Starter 50,6 %. Details: `docs/balance/BALANCE_T240.md`. Spannen nach 0.6b: Starterdecks 47,0–53,3 %, Mischdecks 47,0–52,9 %. Details: `docs/balance/BALANCE_T238.md`.

### Grafik
- Neue Motive: **Routenwache** (Sahr) in Sahr-Petrol-Tarnung statt Oliv/Khaki; **Ruderpanzer** zeigt nur das Ausrüstungsteil (Ruder-Panzerkit) statt eines ganzen Fahrzeugs.

### Doku & Version
- Version 0.6b überall (VERSION, version.js, Build-Label, file_version_info 0.6.1.0, start.bat, Hilfe, README, LIESMICH).
- Projektdokumentation (MD + PDF) mit 3-AP-Start, verdeckten Fallen und Balance-Stand neu gebaut.

### Aufräumen
- Spielordner versionsneutral: `Division_Command_0.5a/` → `Division_Command/` (alle Skripte, Tests, Editor- und Doku-Pfade angepasst).

## 0.6a Alpha – 10.11.2026

Seit 0.5a (02.11.2026): über 300 Commits. Neue Nebenversion, weil sich Regeln geändert haben, die Partien anders laufen lassen (Soforteinsatz-AP, Steilfeuer, Trophy-Standard), und weil alle Karten neu geprüft und gesetzt sind.

### Karten
- **Kartenpool 1.746 Karten:** 16 Nationen mit je 100 Karten (60 Nationenkarten + 40 neue Poolkarten, 640 neu) und 2 Doktrinen, dazu Alpha-Basiskarten und Taktik-Entwürfe. Decks 60 + 2, Karten aller Nationen frei mischbar, Kopienlimit Gold 1 / Silber 2 / Bronze 4.
- **Kartenprüfung aller 1.746 IDs:** Grundsatz „Kartentext = Implementierung“. 899 Texte und 802 Mechaniken korrigiert, 607 vorher nicht implementierte Fähigkeiten auf 0 (`docs/karten/KARTENPRUEFUNG.md`). Knappe Kartentexte (≤ 120 Zeichen); jede gekürzte Karte steht verlustfrei in `docs/regeln/KARTEN_SONDERFAELLE.md`.
- **alpha40-Design:** alle Vorderseiten neu gerendert (1024×1428, Motivfenster 40 %, nie gestreckt), Doktrinen im Bollwerk-Stil, Elite mit transparentem Orden, Tag-Chips ohne schwarze Leiste; fehlende Motive vollständig ergänzt.

### Regeln
- **Steilfeuer I–V** ersetzt „Indirektes Feuer“: Reichweite als Tag auf allen Artillerie-Einheiten. I Mörser, II Haubitzen/Geschütze, III Raketenwerfer, IV ganze Front, V ganze Front + Unterstützungszone (Supportangriff +2 AP, gesamt 3 AP).
- **Soforteinsätze kosten ihre gedruckten AP**; Rabatte greifen, nie unter 0; unbezahlbare Karten sind ausgegraut.
- **Trophy-Sieg** ist Standard (`victory_mode: trophy`); der Startspieler hat im ersten Zug 4 AP.
- Eingraben (Deploy-Schutz), Kopienlimits in Engine/Deckbauer erzwungen, Abschnitt-Effekte zielen korrekt.

### Balance
- Wertausreißer angepasst (Hammer, Faustkeil, Koloss, Haubitzenzug, Werkrott-Kolonne, Straßenriegel, Werkbach-Riegel); fünf Ausrüstungen mit vollem Preis und bedingtem Rabatt; Armageddon 8 AP.
- **Simulationspass t237** (11.520 Bot-Partien je Modus): Siegquoten der Starterdecks 42–60 % → 45–53 %; vier Doktrinen (Materialersatz, Abnutzung, Zielangriff, Abschluss), 32 Starterdeck-Tausche, 65 Poolkarten ±1. Details: `docs/balance/BALANCE_T237.md`.

### Oberfläche
- Bibliothek: Filter nach Seltenheit und mehreren Tags (UND), Suche auch über Tag-Namen.
- 2,5D-Offizierstisch (optional), Tischkamera, Tisch-Effekte, Kartenansicht in voller Auflösung, HUD mit klickbaren Lücken, getrennte Lautstärken für Musik und Effekte, Soundset v4, Endbildschirm, Playtest-Logger.
- Hilfe aktualisiert (Regeln, Steilfeuer, Lore, Version).

### Engine & Bot
- **Bot-Hänger behoben:** Wartefenster („Feindkontakt“, „Gezeigte Karten“, SAM, Geist) bieten immer eine legale Aktion (Weitergeben/Schließen); unbezahlbare Reaktionen werden nicht mehr angeboten. Smoke- und Fuzz-Test schlagen bei Hängern, Timeouts oder unbeendeten Partien fehl.
- Effekte aller Ausrüstungen und Soforteinsätze verdrahtet, Soft-Locks bei Zielwahl behoben.

### Aufräumen
- Eingecheckte `__pycache__`-Dateien entfernt, `.gitignore` ergänzt; `NATIONENPOOL_KARTEN.md` neu erzeugt; Projektdokumentation (MD + PDF) auf 0.6a.

### Bekannt offen
- Startspieler gewinnt in der Simulation ≈ 54–56 % (Test mit 3 AP im ersten Zug: ≈ 51 %; Kernregel, nicht geändert).
- Routenwache (Sahr) Farbe, Ruderpanzer-Motiv zeigt ganzes Fahrzeug; Porträts erst für 8 von 16 Nationen.

## 0.5a Alpha – 02.11.2026
- Ordner von `Division_Command_0.32c` umbenannt, Versionsstrings auf 0.5a.

## 0.32c–0.32f – September 2026
- Frühe Alpha-Stände (Frontanzeige, Charaktereditor modular).
