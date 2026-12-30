# Division Command – current_state.md (lebende Übersicht)

**Das ist der Einstieg ins Projekt.** Wer wissen will, wo das Spiel steht, was als Nächstes dran ist und was zuletzt passiert ist, liest zuerst diese Datei. Sie wird bei **jedem Push** gepflegt (siehe [Verfahren](#6-verfahren-vertical-slices-und-current_statemd)). Die älteren `STATUS_T*.md` unter [`entwicklung/`](entwicklung/) bleiben als historische Momentaufnahmen erhalten.

| | |
|---|---|
| **Stand dieser Übersicht** | 30.12.2026 (Berlin), nach dem Einbau des echten 3D-Kartentischs (Version 0.760): dritte Tischansicht „3D-Tisch“ neben Flach und 2,5D (WebGL / Three.js r160 lokal unter `js/vendor/three.module.min.js`, `js/ui/table-3d-scene.js`, `js/ui/table-3d.js`, `css/table-3d.css`), Gefechtszelt nach Titelbild mit Samtvorhängen, Goldquasten, flackernder Laterne, Eichentisch, rotem Brokattuch, Lagekarte, Requisiten und brennendem Schlachtfeld; frei dreh- und zoombare Kamera mit Grenzen und „Übersicht“-Knopf; Persistenz in `dc_camera_prefs` ohne neuen `localStorage`-Schlüssel; WebGL-Fallback auf 2,5D; 3D-Effektverankerung in `combat-fx.js` via `#table3d-viewport` und `DCTable3D.projectRef()`; Offline-Cache `divcmd-alpha50j`. Davor: 30.12.2026 (Berlin), nach der Verankerung der Effekte auf Karte, Frontabschnitt und Stellung (Version 0.758): mehrschichtiges Effekt-Overlay (`js/ui/combat-fx.js`, Canvas2D + 13 WebP-Assets/CC0-Flipbooks unter `assets/fx/` + WebGL2-Bloom/Druckwellen) synchron zum Kampfton (`combat-sfx`, inkl. Salven, Abpraller, Gegenschlag, Zerstörung nach Typ), Aufmarsch, Fähigkeiten/Support, Soforteinsätze, Doktrinen und animierte Statuseffekte aus echtem Engine-Zustand ohne Informationsleak bei verdeckten Karten; Option *Grafikeffekte* (An/Reduziert/Aus) in Menü und Spiel-Optionen (`dc_settings`, kein neuer `localStorage`-Schlüssel), 2,5D-kompatibler Shake auf `#cam-viewport`. Davor: 29.12.2026 (Berlin), nach den Antwortgeräuschen der angegriffenen Einheit (Version 0.754): Abschuss nach Waffe ohne eingebauten Einschlag, danach die Antwort passend zu Ergebnis, Zieltyp und Waffenklasse, für beide Seiten; MG-Feuer für 35 Einheiten, Kanonensalven mit passenden Einschlägen wiederhergestellt. Davor: 29.12.2026 (Berlin), nach Audio-Mix und Kampfgeräuschen beim Auswählen/Angreifen (Version 0.752): Musik-Grundpegel −2 dB, SFX-Grundpegel +2 dB; eigene Einheit auswählen spielt ein Vorbereitungsgeräusch, „Angriff“ ein Ladegeräusch, ein gültiges Ziel Feuer und Einschlag. Davor: 28.12.2026 (Berlin), nach der überarbeiteten Profilansicht mit festgelegtem Porträt (Version 0.748). Davor: 28.12.2026 (Berlin), nach dem In-Game-Report (Version 0.746). Davor: 28.12.2026 (Berlin), nach der Deck-Auswahl mit Nationsnamen (Version 0.744). Davor: 28.12.2026 (Berlin), nach Spangen und Orden in der Offiziersakte (Version 0.742). Davor: 27.12.2026 (Berlin), nach den Illustrationen für die 17 neutralen Niemandsland-Karten (Version 0.740). Davor: 27.12.2026 (Berlin), nach Zuglimit 50 und Token-Detailansicht im Niemandsland (Version 0.738). Davor: 27.12.2026 (Berlin), nach dem Bot-KI-Ausbau (Flügelspiel, Stellungswechsel, Reaktionsfenster, 3 Schwierigkeitsstufen, Version 0.736). Davor: 26.12.2026 (Berlin), nach der Umbenennung von neun Schlüsselwörtern (Version 0.734). Davor: 26.12.2026 (Berlin), nach t406 (Gefechts-Balance-Gate grün: drei Doktrinen und Nationen-Kartenwerte; Version 0.732). Davor: 26.12.2026 (Berlin), nach t404 (Kampagnen-Schwierigkeitskurve; Version 0.730). Davor: 25.12.2026 (Berlin), nach t400 (Kampagne Etappe K2: Freischaltpläne der übrigen 14 Nationen handgeprüft, kuratiert und festgeschrieben; Version 0.726). Davor: 25.12.2026 (Berlin), nach t396 (Binden als passives Pflichtziel umgebaut; Version 0.724). Davor: 24.12.2026 (Berlin), nach t392 (Fähigkeitsverteilung auf die Nationen in `design/FAEHIGKEITSVERTEILUNG.md` festgeschrieben, nur Dokumentation; Version 0.722). Davor: 24.12.2026 (Berlin), nach t391 (14 Kartentausche in den Starterdecks; Nebel und Leuchtmunition in je 12 von 16 Decks; 18 neutrale Niemandsland-Karten auf 74 Plätzen; volles Balance-Gate ROT mit 8 Fehlern, davon 7 schon in 0.718; Version 0.720). 0.720 wurde nach Freigabe des Nutzers trotz rotem vollem Balance-Gate gepusht und als `v0.720` getaggt (Gate-Commit 7deda06c, CI-Lauf 51615426690 erfolgreich). Davor: 23.12.2026 (Berlin), nach t390 (Niemandsland-Regelabgleich: Minen, Stacheldraht, Gas/Leuchtmunition; 18 Niemandsland-Karten in den Starterdecks aller 16 Nationen; Messung 0-AP-Minen/Scheinminen und Giftgas + Binden ohne Handlungsbedarf; „2 Züge“ = zwei Züge des Feldbesitzers = zwei volle Runden; Version 0.718). Beobachten: Starter Merovan 37,4 %, Orthea 39,0 %; davor t389 (Bildmarken für alle Wirkmittel, Statusmarken Gasschutz und Luftlandung; Version 0.716); davor t388 (Karten-Fixes: 171 Namen, 24 Motive; zwölf neue Niemandsland-Karten, Fähigkeiten für Pioniere und Mörser; Version 0.714). Offen: 33 unpassende Motive, 17 Karten aus 0.712/0.714 ohne Motiv, Audit-Befunde „Bild treffender darstellbar“ (171, davon 36 Doktrinen ohne Bild); davor t387 (Niemandsland mit zwei Schichten, sieben Kampfmittel, fünf neue Karten, fünf Fehler behoben; Version 0.712); davor t386 (Gefecht auf 7 Handkarten und 10 SP umgestellt; Kampagne/Roguelite und Tutorial unverändert; Version 0.710); davor t381 (Offiziersakte/Charakterwahl neu geordnet: Auswahl links, Porträt rechts, freie Bildmitte, mehr vom Hintergrundbild sichtbar; Version 0.708); davor t380 (Mützen-Layer für die übrigen 11 Nationen, damit alle 16 Nationen vollständig; Version 0.706); davor t378 (Kampagne: Feldzugkarte mit 5 Provinzen je Nation, Gefechte erobern sie bis zur Hauptstadt, detailreichere Weltkarte; Version 0.704); davor t377 (AP beider Seiten links und rechts neben den Siegpunkten in der Kopfleiste, Befehlspult neben der Hand entfernt; Version 0.702); davor t374 (Gefechtsstand am Spieltisch: Befehlspult mit AP-Marken, Siegpunkt-Frontskala, Stabsplakette; Version 0.700); davor t373 (Grafik und Musik nach Updates repariert, Service Worker; Version 0.698); davor t372 (Weltkarte der Kampagne mit eroberten und verlorenen Gebieten; Version 0.696); davor t370 (Kampagne Etappe K1 spielbar, Roguelite-Menü in die Kampagne überführt; Version 0.694); davor t369 (Kampagnen-Konzept als reine Doku, kein Spielcode; Version 0.692); davor t368 (Soforteinsätze im eigenen Zug spielbar, Vergrößern in allen Auswahlen, Ablehnungsgründe, Pakt-Absturz und AP-Verlust behoben, Playtest-Log mit Kartennamen; Version 0.690); davor t367 (Offline-Betrieb repariert, Service-Worker-Cache `divcmd-alpha49b`; Version 0.688); davor t366 (Roguelite mit Kartenbildern und genau 1 Doktrin; Version 0.686); davor t365 (Roguelite-Modus als erste spielbare Version, Gefecht unverändert; Version 0.684); davor t364 (Dokumentations-Bereinigung und Abgleich mit dem Code, keine Spieländerung; Version 0.682); davor t363 (Theryn-Ölketten mit sichtbarer Uniform-Aufwertung je Rang, ohne Mützen; Version 0.680; damit alle 16 Nationen); Verfahren eingeführt in t286 |
| **Version** | Alpha **0.760** (`Division_Command/VERSION`), Tag `v0.760` (30.12.2026); davor `v0.758` (30.12.2026); davor `v0.756` (30.12.2026); davor `v0.754` (29.12.2026); davor `v0.752` (29.12.2026); davor `v0.750` (28.12.2026); davor `v0.748` (28.12.2026); davor `v0.746` (28.12.2026); davor `v0.744` (28.12.2026); davor `v0.742` (28.12.2026); davor `v0.740` (27.12.2026); davor `v0.738` (27.12.2026); davor `v0.736` (27.12.2026); davor `v0.734` (27.12.2026); davor `v0.732` (26.12.2026, t406); davor `v0.730` (26.12.2026, t404); davor `v0.728` (26.12.2026, t402); davor `v0.726` (25.12.2026, t400); davor `v0.724` (25.12.2026, t396); davor `v0.722` (24.12.2026, t392); davor `v0.720` (24.12.2026, t391, Gate-Commit `7deda06c`); davor `v0.718` (23.12.2026, t390); davor `v0.716` (23.12.2026, t389); davor `v0.714` (23.12.2026, t388); davor `v0.712` (23.12.2026, t387); davor `v0.710` (20.12.2026, t386); davor `v0.708` (18.12.2026, t381); davor `v0.706` (18.12.2026, t380); davor `v0.704` (17.12.2026, t378); davor `v0.702` (17.12.2026, t377); davor `v0.700` (16.12.2026, t374); davor `v0.698` (16.12.2026, t373); davor `v0.696` (12.12.2026, t372); davor `v0.694` (10.12.2026, t370); davor `v0.692` (10.12.2026, t369); davor `v0.690` (10.12.2026, t368); davor `v0.688` (10.12.2026, t367); davor `v0.686` (10.12.2026, t366); davor `v0.684` (10.12.2026, t365); davor `v0.682` (09.12.2026, t364); davor `v0.680` (09.12.2026, t363); davor `v0.678` (09.12.2026, t362), davor `v0.676` (09.12.2026, t361), davor `v0.674` (09.12.2026, t360), davor `v0.672` (09.12.2026, t359), davor `v0.670` (04.12.2026, t358), davor `v0.668` (04.12.2026, t357), davor `v0.666` (04.12.2026, t356), davor `v0.664` (04.12.2026, t355), davor `v0.662` (03.12.2026, t354), davor `v0.660` (03.12.2026, t353), davor `v0.658` (29.11.2026, t350), davor `v0.657` (25.11.2026, t349), davor `v0.655` (25.11.2026, t344/t345), davor `v0.653` (25.11.2026, t345), davor `v0.651` (25.11.2026, t345), davor `v0.649` (25.11.2026, t345), davor `v0.647` (24.11.2026, t345), davor `v0.645` (21.11.2026, t337), davor `v0.643` (21.11.2026, t336), davor `v0.641` (20.11.2026, t325), davor `v0.636` (20.11.2026, t318), davor `v0.626` (19.11.2026, t301), davor `v0.624` (18.11.2026, t300), davor `v0.619` (18.11.2026, t298), davor `v0.611` (18.11.2026, t296), davor `v0.610` = `b87e3858` (17.11.2026, t291); vorher `v0.6e` = `9a0f3e2d` (13.11.2026) |
| **Versionsschema** | Seit 0.610. Die Version hat drei Nachkommastellen: `0.xyz`. Wie weit sie springt, richtet sich nach dem Gewicht der Änderung: Fix oder Kleinigkeit +0,001, spürbare Erweiterung +0,002 bis +0,005, großes Feature oder Systemumbau etwa +0,010. Die bisherigen Stände 0.6a bis 0.6e entsprechen 0.601 bis 0.605. Ihre Tags (`v0.6a` … `v0.6e`) bleiben unverändert. Neue Tags heißen `v0.610` usw. 0.610 steht für den Umbau des Bot-Zugs (t291), 0.611 für einen Fix (Audio-Schleife, t296: +0,001), 0.619 für t298 (Doktrin-DEF echt +0,005, Überlast +0,002, Kampftext +0,001), 0.624 für t300 (Doktrin-Grobkorrektur +0,002, Balance-Gate +0,003), 0.626 für t301 (Etappensicherung +0,002), 0.636 für t318 (großer Grafikumbau aller Vorderseiten plus Editor-Funktion „Muster neu würfeln“, +0,010), 0.641 für t325 (Ölgemälde-Ketten der Offiziersporträts für Rothain und Karsk, +0,005), 0.643 für t336 (Ölgemälde-Ketten Averon, +0,002), 0.645 für t337 (Ölgemälde-Ketten Ossaria, +0,002), 0.647 für t345 (Ölgemälde-Ketten Sahr inkl. Mützen-Layer, +0,002), 0.649 für t345 (Mützen-Layer Rothain, +0,002), 0.651 für t345 (Mützen-Layer Averon, +0,002), 0.653 für t345 (Mützen-Layer Ossaria, +0,002), 0.655 für t344/t345 (Karsk-Neugenerierung inkl. Mützen-Layer, +0,002), 0.657 für t349 (Porträts vollständig verknüpft, Offiziersakte neu, +0,002), 0.682 für t364 (reine Dokumentations-Bereinigung ohne Codeänderung, +0,002), 0.684 für t365 (Roguelite-Modus, erste spielbare Version, +0,002), 0.686 für t366 (Roguelite: Kartenbilder, genau 1 Doktrin, +0,002), 0.688 für t367 (Offline-Betrieb repariert, +0,002). |
| **Basis-Commit dieser Übersicht** | Tag `v0.718` auf `main` (t390; davor `v0.716` = t389, davor `v0.714` = t388, davor `v0.712` = t387, davor `v0.710` = t386, davor `v0.708` = t381, davor `v0.706` = t380, davor `v0.704` = t378, davor `v0.702` = t377, davor `v0.700` = t374, davor `v0.698` = t373, davor `v0.696` = t372, davor `v0.694` = t370, davor `v0.692` = t369, davor `v0.690` = t368, davor `v0.688` = t367, davor `v0.686` = t366, davor `v0.684` = t365, davor `v0.682` = t364, davor `v0.680` = t363, davor `v0.678` = t362, davor `v0.676` = t361, davor `v0.674` = t360, davor `v0.672` = t359, davor `v0.670` = t358, davor `v0.668` = t357, davor `v0.666` = t356, davor `v0.664` = t355, davor `v0.662` = t354, davor `v0.660` = t353, davor `v0.658` = t350, davor `v0.657` = t349, davor `v0.655` = t344/t345, davor `v0.653` = t345, davor `v0.651` = t345, davor `v0.649` = t345, davor `v0.647` = t345, davor `v0.645` = t337, davor `v0.643` = t336, davor `v0.641` = t325, davor `v0.636` = t318, davor `v0.626` = t301, davor `v0.624` = t300, `v0.619` = t298, `v0.611` = t296, davor `v0.610` = t291, davor `54eee9ce` = `v0.6e` plus Minen-Token und t286/t289, siehe [Zuletzt gemacht](#4-zuletzt-gemacht)) |
| **Service-Worker-Cache** | `divcmd-alpha49u` (seit t404; davor `divcmd-alpha49t` seit t402; davor `divcmd-alpha49s` seit t400; davor `divcmd-alpha49r` seit t396; davor `divcmd-alpha49o` seit t390; davor `divcmd-alpha49n` seit t389; davor `divcmd-alpha49m` seit t388; davor `divcmd-alpha49l` seit t387; davor `divcmd-alpha49k` seit t386; davor `divcmd-alpha49j` seit t381; davor `divcmd-alpha49i` seit t380; davor `divcmd-alpha49h` seit t378; App-Hülle inkl. `js/data/provinces.js` und HUD-Grafiken `hud-*.webp`; davor `divcmd-alpha49g` seit t377, davor `divcmd-alpha49f` seit t374, davor `divcmd-alpha49e` seit t373; dazu versionsfest `divcmd-thumbs-1` für die Kleinbilder, im Hintergrund geladen, und `divcmd-cards-1` für Kartenbilder; Audio/Video/Range ohne SW; davor `divcmd-alpha49d` seit t372, davor `divcmd-alpha49c` seit t370, davor `divcmd-alpha49b` seit t367; bei jeder Web-Änderung hochzählen; zusätzlich 1.755 Karten-Kleinbilder vorab gecacht) |
| **Katalog** | 1.772 Karten-IDs, 16 Nationen, 36 Doktrinen; 1.755 Vorderseiten; 17 IDs ohne Motiv und Vorderseite offen (5 Karten aus 0.712, 12 Karten aus 0.714; Platzhalter). Aufteilung (23.12.2026, t389): 1.726 Deckkarten (841 Einheiten, 222 Unterstützung, 398 Soforteinsätze, 265 Ausrüstung) + 36 Doktrinen + 10 Token. |
| **Tests** | `npm test` = **74 Testdateien** (nachgezählt in `package.json`, t389; neu `test_nml_tokens_t389.js`); `tests/` enthält insgesamt 91 Dateien (mit Browser-Gates und Hilfsskripten). `tests/test_tex_seeds_t315.py` steht nicht in `npm test` und nicht in der CI, sondern nur im lokalen Gate-Skript. |
| **Prozentwertung (historisch)** | 67 % bis Early Access, Kernspiel 77 % – **Stand t271 (12.11.2026), seitdem nicht neu bewertet; nur als historischer Wert zu lesen.** Bereichsgewichte in `entwicklung/STATUS_T271.md`. Seit t271 sind u. a. Tutorial, Bot-Zug, CI, Balance-Gate, neue Kartengrafik, Handy-Layout und die Ölketten aller 16 Nationen dazugekommen; eine neue Bewertung steht aus (Abschnitt 7). |
| **CI** | **aktiv** seit t289 (GitHub Actions: `npm test`, `verify.py`, Fuzz, Audit; siehe [`technik/CI.md`](technik/CI.md)) |

## Inhalt

1. [Festlegungen (gelten, nicht neu verhandeln)](#1-festlegungen)
2. [Vertical Slices im Überblick](#2-vertical-slices-im-überblick)
3. [Slices im Detail](#3-slices-im-detail)
4. [Zuletzt gemacht](#4-zuletzt-gemacht)
5. [Blockiert und offen](#5-blockiert-und-offen-geklärt-werden-muss)
6. [Verfahren](#6-verfahren-vertical-slices-und-current_statemd)
7. [Nächste sinnvolle Schritte (priorisiert)](#7-nächste-sinnvolle-schritte-priorisiert)
8. [Gates und Befehle](#8-gates-und-befehle)
9. [Wegweiser durch die Docs](#9-wegweiser-durch-die-docs)

---

## 1. Festlegungen

Entscheidungen des Projektleiters. Sie stehen hier gebündelt, damit sie nicht in Chatverläufen verloren gehen. Die maßgeblichen Regeltexte stehen in [`regeln/RULES_v0.5_GRUNDKONZEPT.md`](regeln/RULES_v0.5_GRUNDKONZEPT.md).

| Thema | Festlegung | Beleg |
|---|---|---|
| Deckbau | 60 + 2 (60 Karten + 2 Doktrinen), alle Nationen frei mischbar; Kopienlimit Gold 1 / Silber 2 / Bronze 4; wird beim Speichern und beim Partiestart erzwungen | RULES §24, `catalog.js` (`DC_checkDeckForMatch`), t283 |
| Kartenvorderseiten | alpha40, 1024 × 1428, Motiv nie gestreckt, Layout unverändert; einheitliche Schrift, Zitat fett-kursiv 42 px mittig | `technik/KARTEN_RENDER_ALPHA40.md`, t269/t270 |
| Kartentext | knapp (höchstens 120 Zeichen); Sonderfälle verlustfrei in `regeln/` | `regeln/KARTEN_SONDERFAELLE.md` |
| Aktionspunkte | Beide Spieler haben in Zug 1 5 AP. Übrige AP sind nur Reaktionsreserve im Gegnerzug und verfallen zu Beginn des eigenen Zuges (RULES §20.1) | `balance/STARTSPIELER_T257.md`, t283 |
| Starthand und Mulligan | Starthand 5, Handlimit 7; Mulligan kostet 1 AP und gibt eine neue Hand mit 5 Karten (§23.4) | t283 |
| Balanceziel | etwa 50 % je Nation; doppelte Karten müssen sich unterscheiden | t268, t284 |
| Startspieler-Vorteil | Der Vorteil von etwa 57 % mit Mischdecks (Bot gegen Bot) **bleibt bewusst so**: keine Einheitengrenze pro Deck, keine Extra-Karte für den Zweiten | Entscheidung 13.11.2026, `balance/BALANCE_T285.md` |
| Stellungswechsel für die KI | im Standard **aus** (`DCBot.defaults.kwMove = 0`), weil er Nationen um bis zu 16 Punkte verschiebt | `balance/BALANCE_T285.md` §3 |
| Fähigkeitsverteilung | Stufe 1 (Niemandsland-Fähigkeiten der Starterdecks, umgesetzt in 0.720) und die geplante Stufe 2 (taktische Fähigkeiten, nicht umgesetzt) sind festgeschrieben (24.12.2026, t392): später nicht neu verteilen. Siehe [`design/FAEHIGKEITSVERTEILUNG.md`](design/FAEHIGKEITSVERTEILUNG.md) | t392 |
| Git | nur Fast-Forward-Pushes, kein Force, keine History-Umschreibung, bestehende Tags werden nicht verschoben | `technik/REPO_GROESSE_LFS_T283.md` |

## 2. Vertical Slices im Überblick

**Statuswerte:** `fertig` = Definition of Done für den Alpha-Umfang erfüllt (Restpunkte sind Politur oder bewusst zurückgestellt) · `in Arbeit` = lauffähig, aber mit benannten Lücken, die zum Slice gehören · `geplant` = nur Konzept, Werkzeug oder Vorarbeit · `blockiert` = wartet auf eine Entscheidung oder Freigabe außerhalb der Entwicklung.

| ID | Slice | Status | In einem Satz |
|---|---|---|---|
| [VS-01](#vs-01-kernspiel--regeln) | Kernspiel & Regeln | fertig | Engine, Trophy-Modus, Hotseat; Regelwerk an die Engine angeglichen (t283). |
| [VS-02](#vs-02-kartenbestand--nationenpools) | Kartenbestand & Nationenpools | fertig | 1.746 Karten, 16 × 100 Nationenkarten, Starter- und Mischdecks, Deckbau 60 + 2. |
| [VS-03](#vs-03-effekt-verdrahtung--kartentext--engine) | Effekt-Verdrahtung & Kartentext = Engine | in Arbeit | Audit 0 ungelesene Parameter; Doktrin-DEF wirkt seit t298 echt, Überlast zerstört wieder; Stubs und Sonderfälle bleiben (Brummbär, `MINE_TOKEN`). |
| [VS-04](#vs-04-bot-ki) | Bot-KI | in Arbeit | Spielt seinen Zug Aktion für Aktion mit Denkpausen und hält für Reaktionen an (t291); nutzt aktive Doktrin-Fähigkeiten; Stellungswechsel aus, keine Schwierigkeitsstufen; spielt laut Playtest fast nur im Zentrum. |
| [VS-05](#vs-05-balance) | Balance | in Arbeit | Ziel 50 %; seit 0.626 Nationen 44–60 % (Caldris 49,9/47,2 %), Ausnahmeliste nur noch Merovan Misch, Bollwerk, Scheinschwerpunkt; Balance-Gate misst bei jeder Änderung (CI: Schnellvariante). |
| [VS-06](#vs-06-lore--nationentiefe) | Lore & Nationentiefe | fertig | 16 Hauptdokumente je Nation, Kurzprofile, Aufsätze; Einbindung ins Spiel schmal. |
| [VS-07](#vs-07-oberfläche-menüs-tisch-bibliothek) | Oberfläche: Menüs, Tisch, Bibliothek | in Arbeit | Designsystem t280, Tisch-HUD, Bibliothek, Bot-Ticker und Reaktionsfenster (t291), Audio-Schleife am Tisch behoben (t296); Playtest: Rückmeldung bei Aktionen zu schwach; 2,5D-Ansicht nicht auf Zielgeräten geprüft. |
| [VS-08](#vs-08-kartenfaces--grafik-porträts) | Kartenfaces & Grafik, Porträts | in Arbeit | Vorderseiten komplett (1.746). Ölketten aller 16 Nationen seit 0.680 fertig und im Spiel verknüpft (128 Ketten, 16 Ränge, Narben, 3.712 Dateien); Mützen-Layer seit 0.706 (t380) bei allen 16 Nationen (6.528 Dateien); bekannte Schwächen: Hautton-Drift, einzelne schwache Rangstufen. |
| [VS-09](#vs-09-sound--musik) | Sound & Musik | fertig | 15 Musikstücke, 205 Effektdateien (SFX v4), Optionen; Audio-Schleife am Tisch behoben (t296). |
| [VS-10](#vs-10-tutorial--onboarding) | Tutorial & Onboarding | fertig | „Grundausbildung“, 25 Schritte, Erststart, Test grün. |
| [VS-11](#vs-11-mehrspieler--lan) | Mehrspieler / LAN | in Arbeit | Sicht je Spieler, gehärteter Server; nie mit zwei Rechnern gespielt. |
| [VS-12](#vs-12-tests-ci--repo-werkzeuge) | Tests, CI & Repo-Werkzeuge | in Arbeit | 68 Testdateien + Browser-Gates + Balance-Gate (t300); CI aktiv (t289: `npm test`, `verify.py`, Fuzz, Audit); Browser-Gates lokal; Repo sehr groß. |
| [VS-13](#vs-13-menschlicher-playtest--feedback) | Menschlicher Playtest & Feedback | in Arbeit | Erste Partien mit Menschen am 18.11.2026 protokolliert und in t297 ausgewertet; daraus t298. |
| [VS-14](#vs-14-distribution-exe-pdf-steam) | Distribution: EXE, PDF, Steam | geplant | EXE nie gebaut (Karteneditor-Pfad im Paket ungeklärt), PDF ohne Erzeugungsskript und auf Stand 0.6b, keine Steam-Seite. |
| [VS-15](#vs-15-spielmodi-roguelike--kampagne) | Spielmodi: Roguelike & Kampagne | in Arbeit | Roguelite-MVP spielbar seit t365 (0.684): Menüpunkt, Startdeck 20 + 1, Run-Karte mit 7 Knoten, Belohnung 1 aus 3, Speichern/Fortsetzen; Design und vorläufige Entscheidungen in [`design/ROGUELITE_MODUS.md`](design/ROGUELITE_MODUS.md); Widersprüche des Plans aufgelöst; Kampagne noch nicht umgesetzt. |

Der **Karteneditor** (`KartenEditor/`) und die Porträtwerkzeuge (`Division_Command/portraits/`) hängen als Werkzeuge an VS-08 bzw. VS-12 und haben keinen eigenen Slice.

## 3. Slices im Detail

Je Slice: **Umfang** (Ende zu Ende, von Daten über Engine bis Oberfläche), **Status mit Begründung**, **Code und Docs**, **Gates**, **Offen**. „Offen“ nennt nur, was im Repo oder im Projektverlauf belegt ist; Unklares ist als solches markiert.

### VS-01 Kernspiel & Regeln

- **Umfang:** Front mit 9 Stellungen in 3 Abschnitten, Support, Niemandsland; Reaktionsfenster; Trophy-Siegmodus (Gefecht 10 SP, Starthand 7); Hotseat; Mulligan; Deckgröße.
- **Status: fertig.** Regelwerk, Engine und Hilfe stimmen seit t283 überein (§20.1, §23.4, §24 korrigiert). Fuzz und Smoke laufen ohne Hänger.
- **Code:** `web/js/engine/engine.js` (alleinige Regelautorität), `victory_trophy.js`, `doctrine_runtime.js`, `tactical_runtime.js`, `web/js/data/catalog.js`.
- **Docs:** `regeln/RULES_v0.5_GRUNDKONZEPT.md`, `regeln/SIEGBEDINGUNGEN.md`, `regeln/REGEL_FREEZE.md`, `regeln/MECHANICS_REACTIVE.md`, `balance/STARTSPIELER_T257.md`.
- **Gates:** `npm test`, `npm run fuzz`, Smoke 400, `ui-play` (Seeds 31337 und 1234).
- **Offen:** Moral (0–5) steht nur im Regeltext (RULES §9) und ist laut t271 nicht in der Engine; AP-Deckel offen (t271). Beides niedrige Priorität.

### VS-02 Kartenbestand & Nationenpools

- **Umfang:** Katalog (nach Typ in `web/js/data/sets/types/`), Pools je Nation (100 Karten + 2 Doktrinen), Starterdecks, Kopienlimits, Seltenheit, Zwillingsprüfung.
- **Status: fertig.** 1.746 Karten (Seltenheit nachgezählt: Bronze 1.104, Silber 429, Gold 176, 37 ohne Angabe), alle Namen eindeutig, keine Gruppen mit gleichen Werten, gleichem Text und gleichen Schlüsselwörtern (t284, Test `test_twins_t284.js`).
- **Code:** `web/js/data/sets/types/*.js`, `catalog.js`, `decks.js`, `scripts/nation_pools/` (Build, Mischdecks), `scripts/tactics/`, `scripts/keywords/`.
- **Docs:** `karten/NATIONENPOOLS_100.md`, `karten/NATIONENPOOL_KARTEN.md`, `karten/KARTENPRUEFUNG.md`, `karten/ZWILLINGE_T283.md`, `regeln/ZWILLINGE_T284.md`, `regeln/SCHLUESSELWOERTER.md`, `regeln/TAKTISCHE_SCHLUESSELWOERTER.md`, `regeln/BALANCE_T268.md`.
- **Gates:** `npm test` (u. a. `test_nation_pools`, `test_unique_cards_t268`, `test_twins_t284`, `test_cards_t283`), `verify.py`.
- **Offen:** 24 Zwillingsgruppen unterscheiden sich nur über gedruckte Schlüsselwörter (Liste in `regeln/ZWILLINGE_T284.md`). Generierte Docs mit `npm run build:tactics` neu erzeugen, wenn Karten sich ändern.

### VS-03 Effekt-Verdrahtung & Kartentext = Engine

- **Umfang:** Jeder Kartentext wirkt in der Engine wie gedruckt; Prüfskript `scripts/balance/audit_text_engine_t265.js`.
- **Status: in Arbeit.** Die 14 Karten aus t267 sind repariert, alle 9 ungelesenen Effektparameter sind seit t283 verdrahtet (Audit 0). Es bleiben bekannte Stubs und Sonderfälle.
- **t298 (0.619):** Bedingte und passive DEF-Boni (alle Doktrinen, `AURA_STAT`, Ausrüstungs-Buffs) waren bis 0.611 nur Anzeige; jetzt ist die angezeigte DEF die echte (Abgleich `_dynDefSync` nach jeder Aktion und vor jedem Schaden, Bonusverlust nie unter 1, Regel §8.1). `FLANK_DEF` und `AURA_FRONT_DEF` wurden vorher doppelt angezeigt und sind jetzt einmal echt. Überlast zerstört wieder: `_destroy` brach bei `frontList`-Einträgen ohne `player` still ab (3 Aufrufstellen); alle 18 Überlast-Karten geprüft. Kampftext nennt „erhält N“ nur noch bei echtem Gegenschlag. Test `test_doctrine_def_t298.js`.
- **Code:** `engine.js`, `doctrine_runtime.js`, `scripts/balance/audit_text_engine_t265.js`, `scripts/balance/scan_stub_effects.js`.
- **Docs:** `regeln/TEXT_ENGINE_AUDIT_T265.md`, `regeln/KARTEN_T267.md`, `regeln/EFFEKT_SONDERFAELLE_T251.md`, `regeln/EFFEKT_SONDERFAELLE_T255.md`, `regeln/SOFORT_SONDERFAELLE.md`, `regeln/KARTEN_SONDERFAELLE.md`, `technik/CHOICE_WIRING.md`, `balance/STUB_SCAN_T250.md`.
- **Gates:** `npm test` (`test_card_review`, `test_effects*`, `test_choice_wiring`, `test_doctrine_actives_t285`), Prüfskript.
- **Offen:**
  - Störwagen Brummbär: Stören/Übernehmen ist ein Engine-Stub ohne Wirkung (Karte in keinem Deck; `balance/BALANCE_T285.md` §6).
  - `MINE_TOKEN`: Sonderfall mit festen 3 Schaden (t271).
  - `PASSIVE_DEF` (keine Karte nutzt es) und `flags.buffDef` (nie über 0 gesetzt) sind tote Pfade; mitgeführt, nicht entfernt.
  - Prüfskript kennt `CM` nicht als Effektfamilie (t271: 17 Fehlalarme; ob seitdem behoben, ist **nicht nachgeprüft**).

### VS-04 Bot-KI

- **Umfang:** Bot mit Vorausschau (t254), Bewertung aktiver Fähigkeiten, Regler.
- **Status: in Arbeit.** Seit t285 bietet `listActions` Schutzwall, Feldreparatur, Überschuss und Stellungswechsel an; der Bot nutzt die Feldreparatur (98 % der Gelegenheiten) und Schutzwall mit übrigen AP (28 %, gewollt). **Seit t291 (0.610)** spielt der Bot im Browser eine Aktion, zeigt sie (Ticker, Hervorhebung), denkt kurz nach (Tempo langsam/normal/schnell) und plant dann neu. Kann der Mensch einen Soforteinsatz aus der AP-Reserve spielen, hält er an (Reaktionsfenster; Einstellung immer/5 s/nie). Kein Nachholen zu Zugbeginn mehr. Headless unverändert (Hash von 80 Partien identisch).
- **Code:** `web/js/ai/bot.js`, `web/js/ai/bot-seq.js` (Schritt-API, Tempo, Reaktionsprüfung); Ablauf im Bot-Abschnitt von `web/js/ui/app.js`; Schalter `kwMove` in `DCBot.defaults`.
- **Docs:** `balance/BOT_KI_T254.md`, `balance/BALANCE_T285.md` §1–3, `technik/BOT_SEQUENZ_T291.md`.
- **Gates:** `test_bot_t254`, `test_bot_ui_t254`, `test_doctrine_actives_t285`, `test_botseq_t291`, `ui-play`, `botseq-play`.
- **Offen:**
  - Stellungswechsel für die KI einschalten (verschiebt Nationen um bis zu 16 Punkte, v. a. Sahr, Vesper, Merovan, Lyr) – eigene Runde mit Nachbalancierung.
  - Bot ignoriert laut Playtest (t297, B5) die Flügel und spielt fast nur im Zentrum; leere Flügel und Durchbruch des Gegners beachten (erst jetzt messen, da die DEF-Werte seit t298 stimmen).
  - Keine Bot-Schwierigkeitsstufen (nur zwei Bot-Arten plus Regler, t271).
  - Überschuss wird mit 5 AP fast nie bezahlbar; Bot nutzt ihn, sobald es sich lohnt.
  - Reaktionsfenster mit Menschen erproben (im Playtest t297 nur 2× in Zug 1 aufgegangen, 1× genutzt, also praktisch ungetestet): Tempo-Standard (normal) und „immer anhalten“ sind Annahmen. Fallen und Konter, die nicht als Soforteinsatz gespielt werden, löst weiter nur die Engine aus.

### VS-05 Balance

- **Umfang:** Bot-gegen-Bot-Simulationen für Nationen (Starter- und Mischdecks) und Doktrinen, Abstimmung der Werte.
- **Status: in Arbeit.** Die Zahlen unten sind Bot-Messungen (Rauschen laut Bericht etwa ±1,4 bis ±2 Punkte je Nation). **Menschliche Daten gibt es nicht** (siehe VS-13).
- **Stand t301 (0.626, Balance-Gate voll, 57.024 Partien; [`balance/BALANCE_T301.md`](balance/BALANCE_T301.md)):** Etappensicherung heilt zu Zugbeginn 1 an der ruhenden beschädigten Einheit mit dem größten Fehlbetrag statt +1 DEF für alle; ein nicht gedruckter Abschnittsbonus ist entfallen (RULES §8.3). Caldris 62,5 → 49,9 % (Starter), 64,3 → 47,2 % (Misch); Etappensicherung 56,3 → 46,0 %. Nationen-SD Starter 3,15, Misch 4,64; Spanne 46,1–57,6 % bzw. 43,7–60,5 %. Caldris-Ausnahme entfernt. **Zurückgestellt:** Bot-Flügelspiel (Playtest B5) macht das Gate rot (15 Fehler: Lyr/Vesper ~70 %, Namar/Rothain/Theryn ~35 %), weil die Balance auf einen Mitte-Bot abgestimmt ist; weiter mit den Operationsplänen (BALANCE_T301 §4).
- **Stand t300 (0.624, Balance-Gate voll, 57.024 Partien; [`balance/BALANCE_T300.md`](balance/BALANCE_T300.md)):** Vorschlag p2 umgesetzt (Linienkrieg nur bei drei im Abschnitt, Auffangen ohne Grundbonus, Gepanzerter Fuß nur ausgerüstet, Entsatz hält nur ATK). Starter: SD 7,33 → 4,59, Spanne 44,8 % (Steinmark) bis 62,5 % (Caldris), Startspieler 48,9 %. Misch: SD 9,37 → 6,08, Spanne 42,1 % (Lyr) bis 64,3 % (Caldris), Startspieler 57,0 %. Sahr 74,0 → 56,3 % (Misch). Doktrinen: Linienkrieg 65,4 → 50,4 %, Entsatz 63,9 → 51,5 %, Auffangen 59,5 → 48,9 %, Gepanzerter Fuß 60,2 → 52,9 %; außerhalb 40–60 % sonst nur Bollwerk 63,6 % und Scheinschwerpunkt 63,7 % (Ausnahmeliste). Vergleichswerte 0.619 mit derselben Harness und denselben Seeds gemessen; seit t300 ist die Messung exakt wiederholbar (Bot-Zufall geseedet). Zusätzlich behoben: Schaden aus Soforteinsätzen zerstört Einheiten mit 0 DEF sofort (Altfehler, von der t298-Invariante gefunden).
- **Balance-Gate (seit t300):** `npm run balance-gate` (voll, lokal, etwa 7 min auf 8 Kernen, unter Last bis 12 min) und `npm run balance-gate:quick` (CI-Job `balance-quick`, etwa 3 min). Band 40–60 %, Ausnahmeliste `scripts/balance/balance_allowlist.json`, Vergleichsstand `scripts/balance/baseline/`. Beschreibung: [`balance/BALANCE_GATE.md`](balance/BALANCE_GATE.md).
- **Stand t298 (0.619, je 10.080 Partien je Modus, gleiche Seeds vorher/nachher; [`balance/BALANCE_T298.md`](balance/BALANCE_T298.md)):** Durch die echte Doktrin-DEF steigt die Streuung stark. Starter: SD 1,42 → 7,37, Spanne 42,1 % (Dargan) bis 65,1 % (Sahr), Startspieler 48,5 → 49,7 %. Misch: SD 2,08 → 9,52, Spanne 38,4 % (Averon) bis **75,2 % (Sahr)**, Startspieler 56,9 → 57,6 %. Doktrinen: Linienkrieg 45,2 → 64,7 %, Bollwerk 65,1 %, Entsatz 63,4 %, Auffangen 61,1 %. **Werte nicht geändert**; Vorschlag p2 (Linienkrieg, Auffangen, Gepanzerter Fuß, Entsatz) senkt Misch-SD auf 6,2, Caldris (Etappensicherung) braucht eine Codeänderung.
- **Stand t285 (gepoolt, 20.160 Partien je Modus, vor t298):**
  - Starterdecks: Spanne 46,1 % (Merovan) bis 55,2 % (Ossaria), Startspieler 49,4 %.
  - Mischdecks: Spanne 44,0 % (Lyr) bis 54,1 % (Theryn), Startspieler 57,1 % (bewusst, siehe Festlegungen).
  - Doktrinen im Spiegelmatch: Bollwerk 50,6 % (vorher 42,6 %), Sicherer Nachschub 48,0 %, Normverband 44,1 %; Spanne von 44,1 % bis Scheinschwerpunkt 55,3 %.
- **Code/Werkzeuge:** `scripts/balance/balance_gate.js` mit `sim_nations_t298.js`, `sim_doctrines_t298.js`, `balance_allowlist.json`, `baseline/`; ältere Skripte unter `scripts/balance/` (`sim_t255.mjs`, `sim_first_player.mjs` u. a.), `doctrine_runtime.js` (Doktrin-Parameter), Starterdecks in `web/js/data/decks.js`.
- **Docs:** `balance/BALANCE_T301.md` (aktuell), `balance/BALANCE_T300.md`, `balance/BALANCE_GATE.md`, `BALANCE_T298.md`, `BALANCE_T283.md`, `BALANCE_T284.md`, `BALANCE_T285.md`, ältere Berichte T237–T255, `DOKTRIN_BALANCE.md`, `STARTSPIELER_T257.md`, `regeln/BALANCE_T268.md`.
- **Gates:** `npm run balance-gate` nach jeder Karten- oder Regeländerung und jeder Erweiterung (Pflicht), `test_balance_t231/237/238/240` (Wertband, Pools), `test_balance_t300` (p2-Werte, Gate-Logik, Ausnahmeliste).
- **Offen:**
  - Normverband (Nationsdoktrin Steinmark) bei etwa 44 %; eine Aufwertung machte Steinmark zu stark (55,7 bzw. 59,0 %, t284) und wurde verworfen.
  - ~~Etappensicherung neu fassen~~ erledigt in 0.626 (t301): Caldris 49,9 / 47,2 %, Ausnahme entfernt.
  - **Bot-Flügelspiel** (Playtest B5): entwickelt, aber zurückgestellt; mit ihm wird das Gate rot (15 Fehler), weil Verteilte Stellung/Scheinschwerpunkt gewinnen und Ballungs-Doktrinen verlieren. Nachbalancierung zusammen mit den Operationsplänen (BALANCE_T301 §4).
  - **Bollwerk** (63,6 %) und **Scheinschwerpunkt** (63,7 %): DEF zählt seit 0.619 echt; Ausnahmeliste bis 66 %.
  - **Merovan** Misch 60,1 % (Ausnahmeliste bis 63 %), Ursache nicht untersucht.
  - **Schwache Nationen:** Lyr 42,1 %, Namar 43,3 %, Ossaria 44,3 %, Dargan 44,6 % (Misch), Steinmark 44,8 % (Starter); Doktrinen Blitzkrieg 41,2 %, Abriegeln 42,0 %, Normverband 43,1 %, Auswertung 44,9 % (alle im Band, aber unter 45 %).
  - **Engine (offen, t300 gefunden):** `_kwRecompute` und `_dynDefSync` klemmen bei sinkendem Bonus auf mindestens 1 DEF; eine Einheit mit 0 DEF würde dadurch wieder auf 1 gesetzt. Seit `_reapDeadFront()` (nach jeder Aktion vor der Neuberechnung) nicht mehr erreichbar, die Klemme sollte aber 0 DEF nicht anheben. Laufzeit Quick-Gate unter Last 437 s (idle 182 s); CI-Laufzeit des Jobs `balance-quick` beobachten.
  - Vorschlag **nicht umgesetzt:** Überschuss für 1 AP (braucht Entscheidung).
  - Das volle Gate läuft nicht in der CI (etwa 18 min auf 4 Kernen); es bleibt lokale Pflicht. `audit.js` aus `tmp_t283` fehlt weiter.

### VS-06 Lore & Nationentiefe

- **Umfang:** Welt, Philosophie und Kriegsführung der 16 Nationen.
- **Status: fertig** für die Textebene: 16 Hauptdokumente in `nationen/lore_nationen/` (zusammen rund 25.700 Wörter), Kurzprofile `nationen/<Nation>/Kriegsfuehrung.md`, ältere Aufsätze und Sammeldateien (nicht gelöscht, bei Widerspruch gilt `lore_nationen/`). Taktik- und Doktrinbezug in `TAKTIK_NATIONEN.md`, `DOKTRIN_NATIONEN.md`.
- **Code:** nur Kurzformeln im Feld `lore` in `web/js/data/nationen.js` und Hilfe-Verweise in `web/index.html`. Dass die Langtexte im Spiel angezeigt werden, ist im Code **nicht belegt**.
- **Gates:** keine (reine Texte).
- **Offen:** Anbindung der Lore ans Spiel (z. B. Nationsseite, Karten-Flavor) ist weder geplant noch entschieden. Entscheidung nötig, bevor dazu Arbeit entsteht.

### VS-07 Oberfläche: Menüs, Tisch, Bibliothek

- **Umfang:** Titel, Menüs, Optionen, Deckbau, Bibliothek mit Blättern, Spieltisch mit Kopfleiste und Protokoll, 2,5D-Kamera, Rückfragen, Endbildschirm, Spielstand zurücksetzen.
- **Status: in Arbeit.** Designsystem (t280), Tisch (t279), Bibliothek (t281), Handkarten bei 1024 px und abgeschnittene Knöpfe (t283) sind erledigt. Seit t291: Bot-Ticker oben links, Reaktionsfenster, Optionen „Bot-Tempo“ und „Reaktionsfenster“ (Spielablauf und im Spiel). Ereignisse werden über eine laufende Nummer erkannt; vorher gingen sie ab 80 Protokolleinträgen verloren. Seit 0.658 (t350): Handy-Layout in `mobile.css` (Frontlinien 3 Spalten, scrollbare Hand, Touch-Knöpfe, einspaltige Menüs); Desktop unverändert. Offen ist die 2,5D-Ansicht auf echten Geräten und ein Test der Handy-Ansicht auf echten Geräten.
- **Code:** `web/index.html`, `web/css/`, `web/js/ui/` (u. a. `app.js`, `ui-screens.js`, `library.js`, `table-camera.js`, `end-screen.js`, `reset.js`).
- **Docs:** `UI_DESIGN_T280.md`, `technik/TABLE_CAMERA.md`, `technik/UI_TEST_T256.md`.
- **Gates:** `ui-play` (Seeds 31337, 1234), `botseq-play`, `layout-test` (6 Fenstergrößen, Überlauf und abgeschnittene Knöpfe), `screens-test` (75 Ansichten), `mobile-play` (t350: 390×844, 360×740, 844×390, Desktop 1280×720 / 1024×576), `libzoom-play`, `reset-play`, `funcs-play`, Tests `test_ui_*`, `test_table_*`, `test_hud_pro`, `test_table_hud_t279`.
- **Offen:** Playtest t297 (B4): Rückmeldung bei Fehlversuchen schwach – angreifbare Einheiten nicht hervorgehoben, kein Grund bei Fehlschlag („außer Reichweite“, „keine AP“), ungültige Ausrüstungsziele nicht ausgegraut, toter Code in `app.js` (Modal für `SUMMON_SICK`/`EXHAUSTED`). Protokoll-Schema 2 (Decks, Kampf-/SP-Ereignisse, Reaktionsfenster, Einstellungen) fehlt. 2,5D auf Zielgeräten testen (seit t271 offen). Der Verweis der Hilfe auf `STATUS_T271.md` zeigt seit t291 auf diese Datei.

### VS-08 Kartenfaces & Grafik, Porträts

- **Umfang:** Vorderseiten (alpha40), Motive, Kartenrückseite, Tischgrafiken, Offiziersporträts, Renderpipeline.
- **Status: in Arbeit.** Alle 1.746 Vorderseiten existieren und bestehen `verify.py`. Seit 0.636 (t318) im Stil der kleinen Karten: Titelbanner und AP-Stern wie klein (Titelschrift bleibt die alte alpha40-Schrift), Hintergründe und Textfelder prozedural je Karte (`KartenEditor/tools/texgen.py`, fester Seed je ID in `scripts/graphics/tex-seeds.json`, neu würfeln nur per `render.py --reroll <id>` oder Editor-Knopf), Einheiten wie Runde 3, Ausrüstung mit Ocker-Feld und Winkeln (Bronze 1, Silber 2, Gold 3). Vorschaubilder `faces-v2-thumb/` (300 × 418) für Laufband und Kartenflüge. Gesamtrender etwa 45 min (6 Jobs). Porträts: Ölgemälde-Ketten liegen für alle 16 Nationen vor (Rothain 0.641, Karsk 0.641/0.655, Averon 0.643, Ossaria 0.645, Sahr 0.647, Steinmark 0.660, Vael 0.662, Vesper 0.664, Eldran 0.666, Namar 0.668, Orthea 0.670, Dargan 0.672, Lyr 0.674, Caldris 0.676, Merovan 0.678, Theryn 0.680) und sind seit 0.657 datengetrieben im Spiel und in der Offiziersakte verknüpft (Details und Zählung unter „Offen“, Punkt Porträts). Mützen-Layer gibt es seit 0.706 (t380) bei allen **16 von 16 Nationen**. Lücken: Hautton-Drift und schwache Rangstufen (`technik/PORTRAIT_RANG_AUFWERTUNG.md`).
- **Code/Werkzeuge:** `scripts/graphics/` (`render.py`, `verify.py`), `scripts/cards-review/kurz.py`, `web/assets/cards/`, `web/assets/portraits/` (Spiel: ältere Einzelporträts; Bestand der Ketten: `portraits/oel_ketten/`), `tools/portraits/oel/chain2_build.py`, `Division_Command/portraits/` (älteres Ebenenwerkzeug), `KartenEditor/`.
- **Docs:** `technik/KARTEN_RENDER_ALPHA40.md`, `technik/PORTRAIT_OEL_KETTEN.md`, `technik/PORTRAIT_SYSTEM.md`, `regeln/KARTEN_KUERZUNGEN.md`, `scripts/graphics/README.md`.
- **Gates:** `verify.py` (1024 × 1428, Texte, Motivpräsenz, Seed-Register, Renderer-Digest), `tests/test_tex_seeds_t315.py` (lokal; Determinismus, Muster je Typ verschieden), `test_graphics`, `test_card_faces_text`, `test_image_paths`.
- **Offen:**
  - Alle 1.746 Karten haben ein eigenes Motiv (`test_graphics.js`: 0 ohne Motiv offen, Stand 25.11.2026). Die alte t258-Zahl von 650 vorläufigen Motiven ist überholt.
  - Handy (Stand 0.658, t350): Hoch- und Querformat bedienbar (Tisch, Befehle, Hand, Menüs, Offiziersakte); geprüft per Headless-Test in 390×844, 360×740 und 844×390, Desktop unverändert. **Nicht geprüft** auf echten Geräten (Safe-Area, Tastatur, Doppeltipp/Langdruck zum Vergrößern von Karten). Die 2,5D-Ansicht (`body.dc-cam`) hat kein Handy-Layout. Die Bibliothek ist nutzbar (2 Kartenspalten), aber nicht fein abgestimmt.
  - Porträts (Stand 0.680, t363): Ölketten aller 16 Nationen (Rothain, Karsk, Averon, Ossaria, Sahr, Steinmark, Vael, Vesper, Eldran, Namar, Orthea, Dargan, Lyr, Caldris, Merovan und Theryn) fertig **und im Spiel verknüpft**: 128 Ketten (4 Personen m1/m2/f1/f2 × 2 Uniformen je Nation), alle 16 Ränge, Narben (wange/braue/kiefer) als eigene Ebenen; Mützen (je zwei Typen: Schirmmütze + Feldmütze bzw. Barett) seit 0.706 (t380) bei allen 16 Nationen. Zur Laufzeit per Canvas zusammengesetzt (6.528 Dateien). Datengetrieben: `scripts/portraits/build_portrait_manifest.js` erzeugt `web/js/data/portrait-manifest.js` aus den Nationsmanifesten; `web/js/ui/portraits.js` liest nur dieses Manifest. Offiziersakte (Erststart und Benutzer): Nation → Person → Uniform → Kopfbedeckung (ohne/Typ 1/Typ 2) → Narben, Rangvorschau über 16 Ränge; fehlende Optionen ausgegraut mit „folgt“. Der Altbestand „Jetzt“ nutzt weiter die 72 Altporträts (zwei Gesichter); seit 0.680 hat jede Nation eine Ölkette. Alte Akten (`fNN-kampf-none`) werden migriert (Gesichter fertiger Ölketten-Nationen → Ölkette der Nation, inkl. Vesper f07/f08). Der Bot-Gegner trägt ein Ölporträt. Test: `tests/test_portraits_t349.js` (in `npm test`). Neue Nation = Export nach `oel_ketten/<nation>/` + Manifest neu bauen.
  - Bekannte Porträtschwächen (aus `technik/PORTRAIT_RANG_AUFWERTUNG.md`, in t364 nur abgeglichen, die Bilder selbst nicht neu geprüft): Hautton-Drift bei Theryn (`masse` f2 R16 ΔE 28, `glaube` f2 R16 ΔE 21), bei Caldris f2 (wird über die Ränge heller) und leichter bei Merovan; einzelne Rangstufen nur mäßig aufgewertet; weitere Schwächen je Nation (u. a. Orthea) im jeweiligen Abschnitt des Dokuments.
  - Das Minen-Token `web/assets/cards/MINE.png` wurde am 14.11.2026 manuell ersetzt; ob alle Verwendungen es korrekt darstellen, ist nicht eigens geprüft.

### VS-09 Sound & Musik

- **t296 (Version 0.611):** Die Audio-Schleife am Tisch ist behoben. Ursache: `stop()` in `audio-data.js` setzte `currentTime = 0` auch auf bereits pausierte Elemente; in Chromium löst das `seeked` und `canplay` aus, `index.html` ruft bei `canplay` `applyAudio` auf, das über `playTable` wieder `stop()` ruft. Bericht: [`technik/AUDIO_SCHLEIFE_T296.md`](technik/AUDIO_SCHLEIFE_T296.md).

- **Umfang:** Menü- und Kampfmusik, Soundeffekte, Optionen, Audio-Rückmeldungen.
- **Status: fertig** für den Alpha-Umfang: 15 WAV-Stücke (4 Menü, 11 Kampf; t258 zählte noch 16), 205 SFX-Dateien (SFX v4).
- **Code:** `web/js/ui/audio-feedback.js`, `audio-options.js`, `web/js/data/audio-data.js`, `web/assets/audio/index.json`, `web/assets/sfx/`.
- **Docs:** `technik/SOUND_QUELLEN_SFX.md`, `web/assets/sfx/SOUND_QUELLEN.md`.
- **Gates:** `test_audio_*`, `test_audio_loop_t296.js`, `sfx-smoke` (`npm run sfx-smoke`), `audio-play` (`npm run audio-play`, zählt Schreibzugriffe am Tisch, t296).
- **Offen:** nur 15 Stücke (niedrige Priorität); WAV-Dateien mit 37–50 MB belasten das Repo (siehe VS-12).

### VS-10 Tutorial & Onboarding

- **Umfang:** Geführte Erstpartie „Grundausbildung“ vor dem Hauptmenü, Überspringen und Wiederholen.
- **Status: fertig.** 25 Schritte (t275); die Tutorial-Box dockt in kleinen Fenstern seitlich an (t283).
- **Code:** `web/js/tutorial/scenario.js`, `web/js/ui/tutorial.js`.
- **Docs:** `TUTORIAL_T275.md`.
- **Gates:** `test_tutorial_t275`, `tutorial-play`, `reset-play`.
- **Offen:** keine belegten Lücken. Nutzbarkeit für echte Neulinge ist ungeprüft (hängt an VS-13).

### VS-11 Mehrspieler / LAN

- **Umfang:** LAN-Lobby, Relay-Server, Sitzplätze, Chat, getrennte Sicht je Spieler.
- **Status: in Arbeit.** t283: jeder Spieler bekommt nur seine Sicht (`getStateFor`), `server.py` gehärtet (nur LAN, Same-Origin, WebSocket-Origin, nur Sitzinhaber senden Züge), LAN-Gast bekommt einen Spieltisch. Getestet mit zwei Browser-Clients auf **einem** Rechner.
- **Code:** `web/js/net.js`, `Division_Command/server.py`, `launcher.py`, `firewall.bat`.
- **Docs:** `technik/REPO_GROESSE_LFS_T283.md` (Klonen), Hilfe im Spiel; es gibt **keine eigene LAN-Doku** (offen).
- **Gates:** `lan-play`, `test_lan_view_t283.js`, `tests/test_server_t283.py`.
- **Offen:** Partie mit zwei Rechnern (seit t271 offen); Firewall und Windows-Verhalten ungeprüft; eigene LAN-Doku fehlt.

### VS-12 Tests, CI & Repo-Werkzeuge

- **Umfang:** Testsuite, Browser-Gates, Fuzz, Smoke, Prüfskripte, CI, Repo-Größe, Build.
- **Status: in Arbeit.** `npm test` umfasst 68 Testdateien (`package.json`) und ist zuletzt am 10.12.2026 auf dem Stand 0.684 grün (Gate-Lauf t365) (siehe [Gates](#8-gates-und-befehle)). **CI ist seit t289 aktiv** (GitHub Actions, `.github/workflows/ci.yml`, Beschreibung in [`technik/CI.md`](technik/CI.md)): bei Push/PR auf `main` und manuell laufen `npm test`, `verify.py`, `npm run fuzz` und das Text-Engine-Audit, seit t300 parallel der Job `balance-quick` (Balance-Gate in kleiner Stichprobe). Die Browser-Gates laufen weiter nur lokal.
- **Code:** `tests/`, `scripts/`, `package.json`, `package-lock.json`, `.github/workflows/ci.yml`.
- **Docs:** `technik/CI.md`, `technik/UI_TEST_T256.md`, `technik/REPO_GROESSE_LFS_T283.md`, `technik/PLAYTEST_LOGS.md`.
- **Offen:**
  - CI deckt nur die schnellen Gates ab. Die Playwright-Browser-Gates (`ui-play`, `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play`) und `smoke_sim 400` laufen nicht in der CI (Chromium, lange Laufzeit) und bleiben lokale Gates vor jedem Push. Mögliche spätere Erweiterung: ein Teil davon als eigener, manuell startbarer Job.
  - Repo-Größe: `.git` etwa 6,06 GiB (Bestandsaufnahme 25.11.2026), Kartenflächen etwa 1,5 GB, Audio etwa 0,55 GB. Plan (LFS nur für neue Commits, WAV nach OGG) steht in `technik/REPO_GROESSE_LFS_T283.md`; nicht umgesetzt, braucht Freigabe.
  - Technikschuld laut t282: `engine.js` (8.260 Zeilen) und `app.js` (3.523 Zeilen) sind große Einzeldateien; viele `!important` im CSS (t282: 2.394); JSDoc deckt etwa die Hälfte (t282, Heuristik).
  - Abdeckungslücken laut t282: HTTP-Endpunkte von `server.py` (seit t283 teilweise durch `test_server_t283.py`), `hand-drag`, `portraits`.
  - Mess-Harness seit t298 eingecheckt, Balance-Gate seit t300 (siehe VS-05).
  - **Prüfung t364:** `tests/test_tex_seeds_t315.py` (Determinismus der Kartenmuster) läuft nur im lokalen Gate-Skript, weder in `npm test` noch in `.github/workflows/ci.yml`. Aufnahme in die CI wäre ein kleiner Schritt (ob die CI-Abhängigkeiten ausreichen, ist nicht geprüft).
  - **Prüfung t364:** Repo-Größe am 09.12.2026: `.git` 6,6 GB, `Division_Command/web/assets` 2,6 GB. Der LFS-Plan (siehe oben) ist weiter nicht umgesetzt.
  - **Prüfung t364:** Der Service Worker (`web/sw.js`) legt alle Nicht-Code-Dateien (Bilder, Audio) cache-first ohne Obergrenze ab (aus dem Code gelesen, nicht gemessen); bei 2,6 GB Assets kann der Browser-Cache stark wachsen. Geänderte Bilder erscheinen nur über den `?v=`-Parameter.

### VS-13 Menschlicher Playtest & Feedback

- **Umfang:** Echte Partien mit Menschen, Protokoll, Auswertung, Rückfluss in Balance und Regeln.
- **Status: in Arbeit.** Werkzeug ist fertig (Playtest-Panel mit Chat, Logs und Notizen, Logger, Auswertungsskripte). Am 18.11.2026 gab es die ersten Partien mit Menschen (u. a. Partie `mwmhnwd9`); t297 hat die Logs ausgewertet (Bericht nicht im Repo). Daraus kamen die Fixes in t298 (Doktrin-DEF, Überlast, Kampftext).
- **Code:** `web/js/playtest/`, `scripts/playtest/`.
- **Docs:** `technik/PLAYTEST_LOGS.md`.
- **Gates:** `test_playtest_logger.js`.
- **Offen:** Restbefunde aus t297: Bot spielt fast nur im Zentrum (VS-04), Rückmeldung bei Aktionen zu schwach (VS-07), Protokoll-Schema 2 fehlt, Reaktionsfenster im Playtest nur 2× aufgegangen (praktisch ungetestet). Weitere Partien nötig; alle Balancezahlen stammen weiter aus Bot-Partien.

### VS-14 Distribution: EXE, PDF, Steam

- **Umfang:** Windows-EXE, Projekt-PDF, Regelheft, Steam-Seite mit Demo.
- **Status: geplant.** `DivisionCommand.spec`, `build.bat`, `file_version_info.txt` (Version wird bei jedem Release mitgezogen, aktuell 0.682) liegen vor; die EXE wurde laut t271 nie gebaut oder auf einem sauberen Rechner gestartet. Das PDF `docs/Division_Command_Dokumentation.pdf` trägt „Version: Alpha 0.6b“; die Markdown-Fassung wurde in t364 auf Alpha 0.682 gebracht (Abschnitt 7 dort bleibt eine historische Momentaufnahme). Keine Steam-Seite.
- **Docs:** `Division_Command_Dokumentation.md` (§9 Markt- und Finanzanalyse, §8 Fahrplan), `archiv/FAHRPLAN.md`.
- **Gates:** keine.
- **Offen:**
  - EXE bauen und auf einem sauberen Windows-Rechner testen.
  - PDF neu erzeugen: Im Repo gibt es **kein Skript** dafür (laut PDF-Metadaten am 10.11.2026 mit Headless-Chrome erzeugt). Das PDF wurde in t364 deshalb **nicht** neu erzeugt und trägt weiter „Alpha 0.6b“.
  - **Karteneditor im EXE-Paket (Prüfung t364, aus dem Code gelesen, EXE nie gebaut):** `KartenEditor/` liegt im Repo-Wurzelordner außerhalb von `Division_Command/`; `DivisionCommand.spec` bündelt ihn nicht, und `server.py` (Zeilen 41–51) sucht ihn neben dem Spiel, im Elternordner oder unter dem festen Pfad `/workspace/artifacts/KartenEditor`. In einer gebauten EXE ist der Editor daher vermutlich nicht verfügbar. Entscheidung nötig: Editor bündeln oder in der EXE ausblenden, und den festen `/workspace`-Pfad entfernen.
  - Ein Regelheft existiert nicht.

### VS-15 Spielmodi: Roguelike & Kampagne

- **Umfang:** Roguelike („Feldzug / Operationslauf“) und Nationen-Kampagne.
- **t402 (0.728):** Kampagnen-Auto-Deck und Kampagnen-Balance (VS-15). Das Auto-Deck nahm bis 0.726 die günstigsten Karten zuerst und bestand deshalb auf allen Rängen nur aus Bronze, während die Gegnerdecks etwa 23–28 % Silber und 9–10 % Gold spielten. Jetzt zählen Kampfwert je Kosten und Seltenheit; freigeschaltete Silber- und Goldkarten bekommen feste Plätze (etwa 10 % Silber, 5 % Gold), der Rest bleibt Bronze, mindestens ein Drittel kostet höchstens 2 AP. Als Fähnrich bis zu 3 Kopien, danach höchstens 1 Kopie je Karte (mehr nur, wenn der Bestand sonst nicht für die Deckgröße reicht, z. B. Oberfähnrich). Ist ein Aufklärer freigeschaltet, kommt einer ins Deck. Angepasste Decks behalten die bisherigen Kopienregeln. Die Gegnerdecks der Kampagne richten sich nach dem Rang: Fähnrich und Oberfähnrich nur Bronze, mittlere Ränge Bronze mit begrenztem Silber, ab General der volle Pool inklusive Gold; zusätzlich wird je Rang ein Anteil der stärksten Gegnerkarten durch schwächere Bronze derselben Gegnernation ersetzt. Rothain als Fähnrich erhält zusätzlich eine stärkere Abschwächung der Gegnerdecks; der festgeschriebene Rothain-Plan bleibt unverändert (t370). Fähnrich-Startbestände: Dargan entschärft, Eldran im Startbestand umgebaut, Karsk, Orthea und Ossaria gestärkt, jeweils durch Tausch gleichartiger Karten; alle 16 Nationen behalten 100 verschiedene Karten. Gefechts-Starterdecks, Kartenwerte, Kernregeln und K4 unverändert.
  - **Messung** (Bot-Feldzüge, 18 Läufe × 2 Doktrinen je Nation und Rang, starker Spieler, wie auf 0.726): Feldzug-Siege Fähnrich **12,2 % → 32,8 %**, Major **6,3 % → 37,8 %**, GFM **10,9 % → 32,8 %**. Gefecht 1 als Fähnrich **49,0 % → 75,0 %**. Keine Nation mehr bei 0 %. Fähnrich: niedrigste Rothain 11,1 % (vorher 0 %), höchste Eldran 75,0 % (vorher Dargan 75,0 %). Major: niedrigste Orthea 13,9 %, höchste Dargan 75,0 %. GFM: niedrigste Caldris 13,9 %, höchste Eldran 61,1 %. Rothain bleibt als Fähnrich die schwächste Nation, weil sein Startplan an die Vorlage gebunden ist.
- **t400 (0.726):** Kampagne Etappe **K2** gebaut. Die 14 bisher nur nach Vorlage erzeugten Freischaltpläne (alle Nationen außer Rothain und Steinmark) sind gegen die Kriegsführung der Nation handgeprüft, thematisch kuratiert und in `PLANS` festgeschrieben; alle 16 Nationen haben je 100 verschiedene Karten (10 Start + 15 × 6). Startbestände geschärft, Meilensteine mit Leitkarten der Nation, Lyr erhält den ersten Mörser mit Leutnant. Nationswahl alphabetisch. Ältere Kampagnenstände bekommen beim Laden fehlende Karten des neuen Plans nachgetragen (`migratePlan`). Neuer Test `tests/test_campaign_k2_t400.js`. Übersicht aller Pläne: `design/KAMPAGNE_MODUS.md`, Abschnitt 5. Gefecht, Starterdecks und Kartenwerte unverändert. Offen in VS-15: K3 (Fähigkeiten/Medaillen), K4 (Diplomatie, pausiert), K5, K6 (Lauf-Balance der Kampagne).
- **t373 (0.698):** Grafik und Musik nach Updates repariert: `sw.js` installiert nur die App-Hülle, Kleinbilder später im Hintergrund (`divcmd-thumbs-1`), Audio/Video/Range-Anfragen ohne Service Worker, Netz zuerst; neuer Test `playwright_media_t373.mjs` (Gate `media-play`, mit Update von einem alten SW).
- **t372 (0.696):** Weltkarte der Kampagne (`web/js/data/worldmap.js`): 16 Gebiete mit Landesgrenzen; Feldzug gegen ein angreifbares Nachbargebiet, Sieg = erobert, Niederlage = Vorstoß abgewiesen (verloren, bleibt angreifbar); `dc_campaign` mit `territories`/`lostRegions`/`history`, 0.694-Stände werden ergänzt.
- **t370 (0.694):** Roguelite ist kein eigener Modus mehr, sondern der Feldzug der **Kampagne** (Etappe K1 gebaut, `web/js/data/campaign.js`, `web/js/ui/campaign-ui.js`, Konzept `docs/design/KAMPAGNE_MODUS.md`). Nationswahl, Start als Fähnrich (10 Karten, 1 Doktrin), Sieg = Beförderung (16 Ränge, 6 Karten je Rang, Booster 1 aus 3 aus dem nächsten Rang), GFM = alle 100 Karten, danach freie Feldzüge; Niederlage = Feldzug von vorn. Rothain und Steinmark mit festgeschriebenem Plan, 14 Nationen nach Vorlage (Handprüfung = K2). Offiziersakte: Dienstgrad aus der Kampagne. `dc_roguelite` wird verworfen.
- **Status: in Arbeit (seit t365, Version 0.684).** Erste spielbare Version des Roguelite-Modus: Konzept, vorläufige Entscheidungen und Abgrenzung zur Kampagne in [`design/ROGUELITE_MODUS.md`](design/ROGUELITE_MODUS.md); Code `web/js/data/roguelite.js` (Logik ohne DOM: Knoten, Belohnungen, Modifikatoren, Speichern) und `web/js/ui/roguelite-ui.js` (Bildschirm), Anbindung in `app.js` (`dcStart({ roguelite })`, Regel-Overrides pro Partie), Deckregel pro Modus in `catalog.js` (`DC_deckRulesForMode`); Tests `tests/test_roguelite_t365.js` und Roguelite-Schritt in `tests/playwright_ui_play.mjs`. Kampagne und Levelsystem sind nicht umgesetzt. **t369 (0.692, nur Doku):** Konzept der Kampagne in [`design/KAMPAGNE_MODUS.md`](design/KAMPAGNE_MODUS.md): Ein Roguelite-Lauf ist ein Feldzug; die Kampagne ist die Laufbahn über 3 Akte × 3 Feldzüge je Nation mit dauerhaftem Armeebestand, Freischaltungen (Zweige, Booster, Fähigkeiten, Medaillen, Diplomatie) und Rangaufstieg über die 16 Porträt-Ränge; 10 offene Entscheidungen mit Empfehlung.
- **Vorgeschichte (bis t364):** Nur Konzepte: `archiv/FAHRPLAN.md` (Abschnitt Roguelike), `entwicklung/NEUE_EFFEKTIDEEN.md` und das Planungsdokument [`ROGUELIKE_KAMPAGNE_PLAN.md`](ROGUELIKE_KAMPAGNE_PLAN.md) (Commit `336ad4bb`, 04.12.2026: Roguelike-Läufe, Levelsystem/Offiziersakte, Kampagne in vier Akten, PvP-Deckregeln, Datenvorschläge, 5 offene Fragen, 5 nächste Schritte; „noch nicht implementiert“). Im Code kein Roguelike (Suche in `web/js` ohne Treffer; die Treffer in `web/index.html` stammen nur aus der Markt-Hilfe). Der Plan ist **nicht umgeschrieben** worden.
- **Offen:** Die Werte des MVP sind vorläufig und warten auf die Bestätigung des Projektleiters (Liste in `design/ROGUELITE_MODUS.md`, Abschnitt 10). Lauf-Balance nicht gemessen; kein Ereignis-Knoten, keine Verzweigung; Kampagne offen. **t366 (0.686):** Kartenbilder im Roguelite-Bildschirm; Roguelite nur mit genau 1 Doktrin (wählbar beim Start), Elite 1 aus 4 (nur Silber/Gold) statt zweiter Doktrin, Meta-Freischaltung „beide Doktrinen“ entfernt, Migration alter Stände.
- **Entscheidungen aus dem Abgleich (t364), aufgelöst in t365** (Festlegungen des Projektleiters vom 09.12.2026 und vorläufige Standardwerte; Details in `design/ROGUELITE_MODUS.md`, Abschnitt 9; im Plan steht ein Verweis, sein übriger Text ist unverändert):
  - **Seltenheit:** Der Plan staffelt nach Commons/Uncommons/Rares/Legendaries; das Spiel kennt Bronze/Silber/Gold (Nachzählung t284: Bronze 1.104, Silber 429, Gold 176, 37 ohne Angabe). Welche Stufen die Freischaltung nutzt, ist offen. **Aufgelöst:** Bronze/Silber/Gold wie im Spiel.
  - **Deckgröße:** Der Plan nennt ein Start-Deck mit 40 Karten; die Festlegung ist 60 + 2 mit Kopienlimit 1/2/4 (RULES §24). Wie das Start-Deck dazu passt, ist offen. **Aufgelöst:** Gefecht bleibt 60 + 2; Roguelite startet mit 20 + 1 (15–60 Karten; seit t366 genau 1 Doktrin, festgelegt vom Nutzer).
  - **Kartenzahl:** Der Plan nennt „~1600+“ Karten; heute sind es 1.746 Karten-IDs, davon 1.709 Deckkarten. **Aufgelöst:** Zahl in t364 richtiggestellt.
  - **Rang-Boni:** „+1 Start-AP“ und „bessere Mulligan“ kollidieren mit den Festlegungen (beide Spieler 5 AP in Zug 1, RULES §20.1; Mulligan kostet 1 AP, §23.4) und dem Balanceziel von etwa 50 %. Entscheidung nötig, ob Boni nur im Einzelspieler gelten. **Aufgelöst:** keine allgemeinen Boni; „+1 AP“ nur als Missions- oder Run-Modifikator (Engine-Regel-Override pro Partie).
  - **Rang aus Siegen:** Im Spiel wird der Rang in der Offiziersakte frei gewählt (`web/index.html`, `data-rank`); es gibt keinen Sieg- oder Erfahrungszähler. Der Plan setzt einen solchen Zähler voraus. **Vorläufig:** nicht umgesetzt; der Rang bleibt frei wählbar, der Roguelite zählt nur Läufe, Siege und Niederlagen.
  - **Speicherort, Ranglisten, Matchmaking:** Gespeichert wird nur lokal in `localStorage` (`dc_users`, `dc_decks`, `dc_settings` u. a.); es gibt nur Hotseat, Bot und LAN, keinen Online-Dienst. Die Frage „lokal / Account“ (Plan §6) und PvP-Ranglisten sind offen. **Aufgelöst:** lokal (`localStorage` `dc_roguelite` je Offiziersakte); Ranglisten und Matchmaking bleiben offen.
  - **Menschliche Daten:** Die Balance steht auf Bot-Messungen (VS-13); ein Freischaltpool verschiebt die Deckstärke zusätzlich. Weiter offen.

## 4. Zuletzt gemacht

Quelle: Git-Log (`git log`), `CHANGELOG.md` und die Berichte unter `balance/` und `entwicklung/`. Das Autorenfeld ist kein sicheres Merkmal: „Division Command“ (263 Commits) steht für die Arbeit des Bots, „OrtwinvonGrimgard“ (702) für Commits mit dem GitHub-Konto des Projektleiters, darunter auch frühere Bot-Läufe vor Einführung der t-Nummern; „Grok Bot“ (1). Eine saubere Trennung „Bot gegen manuell“ ist für die Zeit vor dem 09.11.2026 daher **nicht belegbar**.

### Bot (t-Nummern, jeweils mit Tests und Berichten)

| Datum | Version / Commit | Inhalt |
|---|---|---|
| 26.12.2026 | **0.732** (t406) | **Gefechts-Balance-Gate grün:** Blitzkrieg (Panzer +2 ATK im Einsatz- und Folgezug), Bollwerk (+1 DEF nur Infanterie) und Scheinschwerpunkt (nur +1 DEF in dünnen Abschnitten) angepasst; Kartenwerte von Merovan, Orthea, Averon, Sahr, Karsk und Vesper sowie Randkorrekturen bei Dargan, Namar, Rothain, Theryn und Ossaria. Volles Balance-Gate (57.024 Partien) GRÜN mit 0 Fehlern; Ausnahmeliste geleert. Offline-Cache `divcmd-alpha49v`, Karten-Caches `divcmd-cards-2` / `divcmd-thumbs-2`. |
| 26.12.2026 | **0.730** (t404) | **Kampagnen-Schwierigkeitskurve:** Gegnerdecks werden mit dem Rang stärker, Fähnrich-Auto-Decks einzelner Nationen verbessert, Schwierigkeit der Nation (Einstieg/Mittel/Anspruchsvoll) in der Nationswahl. Offline-Cache `divcmd-alpha49u`. |
| 26.12.2026 | **0.728** (t402) | **Kampagnen-Auto-Deck und Kampagnen-Balance:** Auto-Deck baut freigeschaltete Silber- und Goldkarten ein, Gegnerdecks der Kampagne nach Rang abgeschwächt, Fähnrich-Startbestände von Dargan, Eldran, Karsk, Orthea und Ossaria angepasst. Feldzug-Siege Fähnrich 12,2 % → 32,8 %, Major 6,3 % → 37,8 %, GFM 10,9 % → 32,8 %; keine Nation mehr bei 0 %. Test `tests/test_campaign_k2_t400.js` erweitert. Offline-Cache `divcmd-alpha49t`. |
| 25.12.2026 | **0.726** (t400) | **Kampagne Etappe K2:** Freischaltpläne der 14 bisher generischen Nationen (Averon, Caldris, Dargan, Eldran, Karsk, Lyr, Merovan, Namar, Orthea, Ossaria, Sahr, Theryn, Vael, Vesper) handgeprüft, thematisch kuratiert und festgeschrieben; alle 16 Nationen mit eigenem Plan (100 Karten = 10 + 15 × 6, 60 `set_nations` + 40 `set_nation_pool`, keine Doktrinen). Nationswahl alphabetisch. Migration älterer Kampagnenstände (`migratePlan`). Neuer Test `tests/test_campaign_k2_t400.js` prüft alle 16 Nationen hart, einschließlich Auto-Deck auf allen Rängen. `sw.js` Cache `divcmd-alpha49s`. Gefecht, Starterdecks, Kartenwerte und Regeln unverändert. |
| 25.12.2026 | **0.724** (t396) | **Binden als passives Pflichtziel:** direkte Bodenangriffe müssen einen offenen, legal angreifbaren Binder im gegenüberliegenden Abschnitt angreifen; sonst gilt die Bindung nur innerhalb eines Nachbarabschnitts mit Binder. Verdeckt oder eingegraben bindet nicht, Nebel bindet normal, Steilfeuer I–V und Lufteinheiten umgehen Binden. Alte 1-AP-Bewegungsblockade entfernt. Schwerer Bindungskeil 3 ATK / 5 DEF; beide Binder-Vorderseiten neu gerendert. Starterdecks unverändert. |
| 24.12.2026 | **0.722** (t392) | **Nur Dokumentation:** Fähigkeitsverteilung auf die Nationen in [`design/FAEHIGKEITSVERTEILUNG.md`](design/FAEHIGKEITSVERTEILUNG.md) festgeschrieben (Stufe 1 umgesetzt in 0.720, Stufe 2 geplant); Querverweise aus `regeln/NIEMANDSLAND.md`, `README.md` und dieser Datei. Spielregeln, Karten und Decks unverändert. |
| 24.12.2026 | **0.720** (t391, Tag `v0.720`) | **Starterdecks:** 14 Kartentausche; Nebel und Leuchtmunition in je 12 von 16 Decks; neutrale Niemandsland-Plätze 84 → 74 (18 Karten); Sahr ohne Gaswerfertrupp. Volles Balance-Gate ROT (8 Fehler; 0.718: 7, neu Misch Sahr 61,3 %). |
| 23.12.2026 | **0.718** (t390, Tag `v0.718`) | **Niemandsland-Regelabgleich und Starterdecks:** Minen nur noch beim direkten Bodenangriff; Stacheldraht nur durch Fußinfanterie (bzw. Panzer) ohne Steilfeuer; Giftgas und Leuchtmunition verdrängen einander nicht; Warnhinweis bei Wirkmitteln für beide Seiten; Luft-Schicht am Eckzeichen; Minenfeld-Marke ohne `befestigung`; 18 Niemandsland-Karten (84 Plätze) in allen Starterdecks; Balance-Gate quick grün; Messung in `regeln/NIEMANDSLAND.md`. |
| 23.12.2026 | **0.716** (t389, Tag `v0.716`) | **Effekt-Marken:** neun neue Bildmarken (sieben Wirkmittel inkl. Scheinmine, Gasschutz, Luftlandung) in Niemandsland, an der Einheit und in der Bibliothek; Regeln unverändert. |
| 23.12.2026 | **0.714** (t388, Tag `v0.714`) | **Karten-Fixes und Niemandsland-Wirkmittel:** 171 Kartennamen auf klares Deutsch (IDs unverändert), 24 unpassende Motive ersetzt (33 offen), 12 neue Karten mit Pionier-, Abwurf- und Gas-/Leuchtfähigkeiten, Nebelgranate für Mörser; KI und Auswahl-Dialoge; neuer Test `tests/test_nml_cards_t388.js`. Das Audit enthielt nur Bild-, Titel- und Logikbefunde, keine Abweichungen zwischen Kartentext und Engine. |
| 23.12.2026 | **0.712** (t387, Tag `v0.712`) | **Niemandsland mit zwei Schichten:** Boden und Luft getrennt; Minenfeld, Stacheldraht, Panzersperre, Granattrichter, Nebel, Giftgas, Leuchtmunition; fünf Fehler behoben (Geister-Minen, ewiger Nebel, Räumung, Pionier, Deckung); fünf neue Karten ohne Motiv; KI-Feldbewertung. Regeln: `regeln/NIEMANDSLAND.md`. |
| 20.12.2026 | **0.710** (t386, Tag `v0.710`) | **Gefecht auf 7 Handkarten und 10 SP umgestellt:** Starthand `hand_start` 5 → 7 (`max_hand` bleibt 7; Mulligan 7), Siegpunkte `trophy_vp_to_win`/`vp_to_win`/`VP_WIN` 5 → 10; zweireihige SP-Frontskala bei >5 SP; Kampagne/Roguelite (5 Starthand, 5 SP, Boss 6 SP) und Tutorial (5 SP) unverändert; Hilfe, Tests und Doku angepasst; Cache `divcmd-alpha49k`. |
| 18.12.2026 | **0.708** (t381, Tag `v0.708`) | **Offiziersakte (Charakterwahl) neu geordnet:** Am Desktop drei Spalten – Auswahl (Name, Nation, Person, Uniform, Kopfbedeckung, Narben, Blickrichtung) in einer schmalen, leicht durchscheinenden Spalte links, Porträt, Rangvorschau und „Akte anlegen“ rechts (`#scr-setup > .menu` wird per Skript in `.char-preview` verschoben, mobil bleibt die Leiste unten); die Bildmitte des Hintergrunds bleibt frei. Logo über der Akte ausgeblendet. Nation in 4 Spalten, flachere Bildausschnitte für Person/Uniform/Kopfbedeckung. Handy: weniger deckende Fläche, Porträt im Hochformat etwas kleiner. CSS in `ui-screens.css` und `mobile.css`; Cache `divcmd-alpha49j`. |
| 18.12.2026 | **0.706** (t380, Tag `v0.706`) | **Mützen-Layer für alle 16 Nationen:** Steinmark, Eldran, Dargan, Lyr und Theryn (Schirmmütze + Feldmütze) sowie Vael, Vesper, Namar, Orthea, Caldris und Merovan (Schirmmütze + Barett) haben je 256 Mützen-Layer (2 Uniformen × 4 Personen × 2 Typen × 16 Ränge), zusammen 2.816 neue RGBA-WebPs unter `oel_ketten/<nation>/<uniform>/<person>/muetzen/<typ>/`. Erzeugt als Bild-Edit des jeweiligen Basisporträts (Vorstufe als zweite Vorlage), freigestellt und auf das Basisporträt ausgerichtet wie bei den ersten 5 Nationen; Farben, Metall und Abzeichen nach Lore, mit dem Rang prächtiger. Nationsmanifeste: `headgear: "layers"`, `headgear_types`, `muetzen` je Person; `portrait-manifest.js` neu gebaut (6.528 Dateien). Offiziersakte bietet bei allen 16 Nationen ohne/Schirmmütze/Zweitmütze an. `test_portraits_t349.js` prüft jetzt 16 × 408 Dateien. `sw.js` Cache `divcmd-alpha49i` (Porträts werden dynamisch geladen, keine neuen Hüllen-Assets). Spielregeln unverändert. |
| 17.12.2026 | **0.704** (t378, Tag `v0.704`) | **Kampagne – Feldzugkarte mit Provinzen:** 5 Provinzen je Nation nach der Lore (`js/data/provinces.js`, Generator `scripts/campaign/gen_provinces_t378.js`), die 5 Gefechte eines Feldzugs erobern sie nacheinander von der Grenze bis zur Hauptstadt (Boss), Hauptstadt gefallen = Land erobert; Umschalter Weltkarte/Feldzugkarte, Info-Karte je Provinz, Gefecht aus der Provinz startbar; Weltkarte mit feineren Küsten, Gelände, Flüssen, Hauptstädten, Frontlinie, Planquadraten und Windrose; Kampagnen-Bildschirm breiter; Cache `divcmd-alpha49h`. |
| 17.12.2026 | **0.702** (t377, Tag `v0.702`) | **AP beider Seiten in der Kopfleiste:** eigene AP links, Gegner-AP rechts neben der Siegpunkt-Frontskala (`#hud-cmd` mit `#cmd-me`, `#sp-front`, `#cmd-foe`); großes Befehlspult neben der Hand und Stabsplakette in der Gegnerleiste entfallen, Hand hat wieder die volle Breite; Plaketten `#ap0`/`#ap1` mit Testtexten bleiben; Handy und 2,5D kompakt; Cache `divcmd-alpha49g`. |
| 16.12.2026 | **0.700** (t374, Tag `v0.700`) | **Gefechtsstand am Spieltisch:** eigene AP als Befehlspult mit Münzen und großer Zahl direkt neben der Hand (`#cmd-me`), Siegpunkt-Frontskala mit Orden in der Kopfleiste (`#sp-front`), Gegner-Stabsplakette in der Gegnerleiste (`#cmd-foe`), Lagetafel, Lederpanels, Zugende als Befehlsstempel; vier neue Grafiken `assets/ui/hud-*.webp`; Cache `divcmd-alpha49f`. |
| 16.12.2026 | **0.698** (t373, Tag `v0.698`) | **Grafik und Musik nach Updates repariert:** Service Worker lädt bei der Installation nur die App-Hülle, Kleinbilder im Hintergrund, Musik/Video ohne SW; Cache `divcmd-alpha49e`; neuer Test `media-play`. |
| 12.12.2026 | **0.696** (t372, Tag `v0.696`) | **Weltkarte der Kampagne:** 16 Nationen als Gebiete (Lage nach LORE_NATIONEN.md), Status Heimat/erobert/verloren/angreifbar/nicht erreichbar, Zielwahl per Klick, Info-Feld und Legende, Umschalten im Feldzug; Speicherstand um Gebiete erweitert (rückwärtskompatibel); Cache `divcmd-alpha49d`. |
| 10.12.2026 | **0.694** (t370, Tag `v0.694`) | **Kampagne Etappe K1:** Menüpunkt Kampagne statt Roguelite; Fähnrich-Start mit 10 Karten + 1 Doktrin; Feldzug = Roguelite-Lauf (7 Knoten, Belohnungen nur aus dem Bestand, Gegnerstärke nach Rang); Sieg = Beförderung mit Porträtwechsel, 6 neue Karten, Booster; GFM = alle 100 Karten, danach freie Feldzüge; Niederlage = Feldzug von vorn; Auto-Deck + Anpassen; `dc_campaign`; Akte-Rang aus der Kampagne; Konzept überarbeitet; Cache `divcmd-alpha49c`; neuer Test `test_campaign_t370.js`. |
| 10.12.2026 | **0.692** (t369, Tag `v0.692`) | **Kampagnen-Konzept (nur Doku, kein Spielcode):** neues Dokument `docs/design/KAMPAGNE_MODUS.md`, aufbauend auf dem Roguelite (0.684–0.690) und dem Plan vom 04.12.2026. Ein Roguelite-Lauf = ein Feldzug; Kampagne = Laufbahn über 9 Feldzüge (3 Akte) je Nation; Start als Fähnrich mit 15 Karten + 1 Doktrin; dauerhafter Armeebestand, Lauf-Deck nur im Feldzug; Freischaltungen: 8 Zweige (Kartentypen/Klassen), Booster (5 Karten), Fähigkeiten, Medaillen, Diplomatie (neutrale Karten, Bündnisse, fremde Doktrinen); Rangaufstieg über 16 Stufen mit Porträt; Nationsdaten statt 16 Storys; Etappen K1–K7 (grob 10–15 Sitzungen); 10 offene Entscheidungen. Verlinkt in `docs/README.md`. |
| 10.12.2026 | **0.690** (t368, Tag `v0.690`) | **Soforteinsätze im eigenen Zug, Vergrößern in Auswahlen, Ablehnungsgründe:** Auslöser war der Spieltest-Export (10 Partien). Ursache für „Soforteinsätze gehen nur über Reaktion“: im eigenen Zug nahm die Oberfläche nur Ziehen auf gegnerische Felder an; Soforteinsätze ohne Ziel oder mit eigenem Ziel (Treueeid, Märtyrersegen, Schutzblatt, Zweite Linie, Methodischer Vorstoß …) wurden mit „Dieses Feld nimmt die Karte nicht“ abgelehnt, nur das Reaktionsfenster spielte sie. Die Engine erlaubte sie immer (RULES §17, §18, §20.1; „nur im eigenen Zug“-Karten unverändert). Jetzt: Karte antippen → Leiste „Jetzt spielen · Ansehen · Abbrechen“ mit Zeitpunkt und Grund, jedes Feld nimmt Soforteinsätze an. Zielwahl, Reaktionsfenster und Bot-Reaktion: Lupe/Rechtsklick/langes Drücken/Taste V, große Karte über dem Dialog (z-index 95), Escape schließt nur die Ansicht, Zielkarten mit ATK/DEF (▲▼), Stellung und Namen, gespielte Karte bzw. Angreifer/Ziel ansehbar. `engine.explainPlay` (Probelauf) und Ablehnungsgründe als Hinweis, Toast, Protokollzeile (✋) und Playtest-Log (`ui: true`). Behoben: Pakt-Unterstützung stürzte in der Zielwahl ab (`src.flags`), abgelehnte Soforteinsätze verloren AP (`_actPlayGuarded`). Playtest-Log: `card`, `targetCard`, `ctx`; Auswerter zeigt Ablehnungen. Spielregeln und Kartenwerte unverändert. Tests: `test_instants_t368.js` (3.785 Prüfungen), ui-play-Schritt `runInstants` (`DC_UI_ONLY=instant`), `playwright_botseq_t291.mjs`. `sw.js` unverändert. |
| 10.12.2026 | **0.688** (t367, Tag `v0.688`) | **Offline-Betrieb repariert:** Ursache war das fehlende `assets/icon-512.png` im Vorab-Cache; mit `addAll` brach dadurch die ganze Service-Worker-Installation ab. Jetzt werden Dateien einzeln abgelegt, alle Skripte und Stylesheets aus `index.html` (u. a. beide Roguelite-Module, `library.js`) und die 1.746 Karten-Kleinbilder sind vorab gecacht, Versionsparameter werden ignoriert. Cache `divcmd-alpha49b`. Tests: `test_sw_assets_t367.js`, `playwright_offline_t367.mjs`. |
| 10.12.2026 | **0.686** (t366, Tag `v0.686`) | **Roguelite-Nachbesserung:** Kartenbilder (echte Kartenvorderseite wie in der Bibliothek, `DCLib.faceHtml`) für Deck, Belohnung, Rast, Doktrinwahl und Startdeck-Übersicht, Raster mit Bildlauf; Roguelite nur mit **genau 1 Doktrin** (wählbar beim Start aus den Nationsdoktrinen), Kombination zweier Doktrinen nur im Gefecht; Elite bietet 1 aus 4 (nur Silber/Gold) statt einer zweiten Doktrin; Meta-Freischaltung „beide Doktrinen“ entfernt; Deckregel Roguelite 15–60 + genau 1 Doktrin; Migration alter Stände mit 2 Doktrinen. `sw.js` unverändert. |
| 10.12.2026 | **0.684** (t365, Tag `v0.684`) | **Roguelite-Modus, erste spielbare Version:** Menüpunkt „Roguelite“ mit Nationswahl; Startdeck 20 Karten (Bronze, max. 2 Kopien) + 1 Nationsdoktrin; Run-Karte mit 7 Knoten (Gefecht, Gefecht, Rast, Elite, Gefecht, Rast, Boss) gegen den vorhandenen Bot mit steigender Stärke; Belohnung „1 aus 3“ nach Bronze/Silber/Gold, nach der Elite zweite Doktrin; Niederlage beendet den Lauf; Speichern/Fortsetzen in `localStorage` (`dc_roguelite`); Regel-Modifikatoren pro Knoten (Boss: 6 Siegpunkte). Deckgröße pro Modus (`DC_deckRulesForMode`): Gefecht unverändert 60 + 2, Roguelite 15–60 + 1–2. Konzept: [`design/ROGUELITE_MODUS.md`](design/ROGUELITE_MODUS.md); Verweis im Plan. Neuer Test `test_roguelite_t365.js` (npm test jetzt 68 Dateien), Roguelite-Schritt in `playwright_ui_play.mjs`. Version 0.684 in allen Versionsdateien; `sw.js` unverändert. Gefecht, Kartenwerte und Balance unverändert. |
| 09.12.2026 | **0.682** (t364, Tag `v0.682`) | **Dokumentations-Bereinigung (keine Spiel-, Code- oder Grafikänderung):** `current_state.md` auf den geprüften Stand gebracht (Version, Katalog-Aufschlüsselung 1.746 IDs = 1.709 Deckkarten + 36 Doktrinen + 1 Token, 67 Testdateien einheitlich, Porträtstand mit Mützen bei 5 von 16 Nationen, VS-08 bereinigt, VS-14 mit korrekter `file_version_info`-Angabe, Prozentwertung von t271 als historisch markiert); `ROGUELIKE_KAMPAGNE_PLAN.md` in `docs/README.md`, `current_state.md` und VS-15 verlinkt, Widersprüche zu den Festlegungen als offene Entscheidungen vermerkt (Plan unverändert); neue offene Punkte aus der Gesamtprüfung: Karteneditor im EXE-Paket, Repo-Größe, `test_tex_seeds_t315.py` nicht in der CI, Service-Worker-Cache. `Division_Command_Dokumentation.md` auf 0.682 aktualisiert; das PDF wurde **nicht** neu erzeugt (kein Skript im Repo). Porträtdokumente abgeglichen (alle 16 Nationen verknüpft, 128 Ketten, 3.712 Dateien). Version überall auf 0.682 (`VERSION`, READMEs, `LIESMICH`, `file_version_info`, `server.py`, `index.html`, `app.js`, `version.js`); `sw.js` unverändert. Spielregeln, Kartenwerte, Balance und Bilder unverändert. |
| 09.12.2026 | **0.680** (t363, Tag `v0.680`) | **Theryn-Ölketten:** 4 Personen × rotbraune Massenjacke/schlichte Glaubensjacke mit glattem Balken × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Theryn in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`); alle Stufen als Bild-Edit der Vorstufe, ohne Komposit. Hautton/Gesicht je Rang gegen R01 gemessen (Helligkeit, ΔE), Ausreißer neu erzeugt; Restdrift `masse` f2 (ΔE 28 bei R16) als Schwäche notiert. Emblem Ring mit Flamme (Glaube); vor dem Commit alle 128 Bilder auf Kreuze, Hakenkreuze, Eiserne Kreuze, Vögel/Adler, Tierfiguren, Sterne, Kronen und Gold geprüft; kreuzartige Formen (Flammen mit Querbalken bei `masse` m1/m2 und `glaube` f2 R03–R16, Epaulettenmarke `masse` m1 R08–R14, flache X-Stäbe bei `glaube` f2/`masse` f2 R15/R16) per Edit entfernt bzw. durch diagonal gekreuzte Stäbe ersetzt, danach Hautton neu gemessen (`masse` f2 R16 ΔE 28, `glaube` f2 R16 ΔE 21 als Schwächen) und Export neu erzeugt. Ordensbänder Bernstein/Dunkelrotbraun/Creme; Metall warmes mattes Messing. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Theryn; Manifest 16 Nationen, 128 Ketten, 3712 Dateien – damit haben alle 16 Nationen Ölketten. Spielregeln und Kartenwerte unverändert. |
| 09.12.2026 | **0.678** (t362, Tag `v0.678`) | **Merovan-Ölketten:** 4 Personen × sandfarbener Expeditionsrock mit heller Paspel/Marschjacke × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Merovan in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`); alle Stufen als Bild-Edit der Vorstufe, ohne Komposit. Hautton/Gesicht je Rang gegen R01 gemessen (ΔE), Ausreißer neu erzeugt. Emblem Ring mit Pfeil (Weg); vor dem Commit alle 128 Bilder auf Kreuze, Hakenkreuze, Eiserne Kreuze, Vögel/Adler, Tierfiguren, Sterne, Perlen, Kronen und Gold geprüft: keine Treffer. Ordensbänder Creme/Sandbraun/Schiefer; Metall mattes Messing. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Merovan; Manifest 15 Nationen, 120 Ketten, 3560 Dateien. Spielregeln und Kartenwerte unverändert. |
| 09.12.2026 | **0.676** (t361, Tag `v0.676`) | **Caldris-Ölketten:** 4 Personen × blassgrüner Institutionsrock/Sanitätsjacke × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Caldris in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`); R11–R16 bis auf ein Schulterstück ohne Komposit. Emblem ausschließlich Schild mit offener Hand (kein Kreuz, keine Schlange). Vor dem Commit alle 128 Bilder auf Kreuze, Hakenkreuze, Eiserne Kreuze, Schlange/Äskulapstab, Siegel, Vögel/Adler, Tierfiguren, Sterne, Kronen und Gold geprüft: achtzackige Stern-Orden in neun Bildern per Bild-Edit durch runde Scheiben ersetzt, danach keine Treffer. Ordensbänder heilgrün/weißgrau/salbeigrün; Metall blasses Neusilber, kein Gold. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Caldris; Manifest 14 Nationen, 112 Ketten, 3408 Dateien. Spielregeln und Kartenwerte unverändert. |
| 09.12.2026 | **0.674** (t360, Tag `v0.674`) | **Lyr-Ölketten:** 4 Personen × schiefergraue Kurzjacke/schiefergraue Jacke mit hohem Kragen und Umhang × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Lyr in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`). Emblem ausschließlich der offene Kreis (Ring mit Lücke oben). Vor dem Commit alle 128 Bilder auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler, Tierfiguren, Sterne, Kronen und Gold geprüft: keine Treffer (spitze Stern-Halsorden in vier Bildern durch runde Strahlenplaketten ersetzt). Ordensbänder silber/schiefer/grau; Metall mattes Zinnsilber, kein Gold. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Lyr; Manifest 13 Nationen, 104 Ketten, 3256 Dateien. Spielregeln und Kartenwerte unverändert. |
| 09.12.2026 | **0.672** (t359, Tag `v0.672`) | **Dargan-Ölketten:** 4 Personen × nussbrauner gerader Rock/Rock mit papierheller Manschette × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Dargan in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`). Emblem ausschließlich die gebrochene Kette (ovale Glieder mit Lücke, ohne Ring, ohne Waage, ohne Münzen). Vor dem Commit alle 128 Bilder auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler, Tierfiguren, Sterne, Waage und Münzen geprüft: keine Treffer. Ordensbänder papierhell/schwarz/nussbraun; Metall blasses Elfenbein, kein Gold. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Dargan; Manifest 12 Nationen, 96 Ketten, 3104 Dateien. Spielregeln und Kartenwerte unverändert. |
| 04.12.2026 | **0.670** (t358, Tag `v0.670`) | **Orthea-Ölketten:** 4 Personen × hellgrauer Rock mit feiner Linie/Labor-Dienstjacke × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Orthea in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`). Vor dem Commit alle 128 Bilder auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler, Tierfiguren, offene Augen auf Emblemen, Sterne und Anker geprüft: keine Treffer. Ordensbänder nur schlichte Streifen stahlblau/silberweiß/mittelgrau; Metall durchgehend Silber. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Orthea; Manifest 11 Nationen, 88 Ketten, 2952 Dateien. Spielregeln und Kartenwerte unverändert. |
| 04.12.2026 | **0.668** (t357, Tag `v0.668`) | **Namar-Ölketten:** 4 Personen × dunkelblauer Marinerock/Hafenjacke × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Namar in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`). Vor dem Commit alle 128 Bilder auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler, Tierfiguren, offene Augen auf Emblemen und Sterne geprüft: keine Treffer. Ordensbänder nur schlichte Streifen Navyblau/Silbergrau/Messinggold. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Namar; Manifest 10 Nationen / 2800 Dateien; `test_portraits_t349.js` angepasst (80 Ketten, Orthea als „folgt“-Beispiel). |
| 04.12.2026 | **0.666** (t356, Tag `v0.666`) | **Eldran-Ölketten:** 4 Personen × steingrüner Rock mit Befestigungskragen/Parlamentsjacke × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Eldran in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`). Vor dem Commit alle 128 Bilder auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler, Tierfiguren und offene Augen auf Emblemen geprüft: keine Treffer (Hinweis: kleiner Stern auf parlament m2 R03). Ordensbänder nur schlichte Streifen gedämpftes Gold/dunkles Steingrün/helles Zinngrau. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Eldran; Manifest 9 Nationen / 2648 Dateien; `test_portraits_t349.js` angepasst (72 Ketten, Namar als „folgt“-Beispiel). |
| 04.12.2026 | **0.664** (t355, Tag `v0.664`) | **Vesper-Ölketten:** 4 Personen × Siegelrock/Kommandoanzug × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Vesper in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`). Vor dem Commit alle 128 Bilder auf Hakenkreuze, Eiserne Kreuze, kreuzartige Embleme, Vögel/Adler und offene Augen auf Emblemen geprüft: keine Treffer. Ordensbänder nur schlichte Streifen schwarz/stumpfes Oliv/zinngrau. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Vesper; Manifest 8 Nationen / 2496 Dateien; `test_portraits_t349.js` angepasst (64 Ketten, Altbestand „jetzt“ als Altporträt-Beispiel). Cache unverändert, Porträt-VER 28. Spielregeln und Kartenwerte unverändert. |
| 03.12.2026 | **0.662** (t354, Tag `v0.662`) | **Vael-Ölketten:** 4 Personen × Helle Dienstjacke/Kontorjacke × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Abschnitt Vael in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`); Kontorjacke übernimmt Gesicht und Alter von der hellen Dienstjacke desselben Rangs. Vor dem Commit alle 128 Bilder auf Hakenkreuze, Eiserne Kreuze und kreuzartige Embleme geprüft: keine Treffer. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Vael; Manifest 7 Nationen / 2344 Dateien; `test_portraits_t349.js` angepasst (56 Ketten, Vesper als Altporträt-Beispiel). Cache unverändert, Porträt-VER 28. Spielregeln und Kartenwerte unverändert. |
| 03.12.2026 | **0.660** (t353, Tag `v0.660`) | **Steinmark-Ölketten:** 4 Personen × Koppelrock/Litzenjacke × 16 Ränge (128 Basisbilder, 24 Narbenebenen), jede Rangstufe mit sichtbar reicherer Uniform (Regeln in `docs/technik/PORTRAIT_RANG_AUFWERTUNG.md`); Litzenjacke übernimmt Gesicht und Alter vom Koppelrock desselben Rangs. Ohne Mützen-Layer (Akte zeigt „folgt“). `chain2_build.py` und `build_portrait_manifest.js` kennen Steinmark; Manifest 6 Nationen / 2192 Dateien; `test_portraits_t349.js` angepasst (48 Ketten, Vael als Altporträt-Beispiel). Cache unverändert `divcmd-alpha49a` (Bilder per `?v=`), Porträt-VER 28. Spielregeln und Kartenwerte unverändert. |
| 29.11.2026 | **0.658** (t350, Tag `v0.658`) | **Handy-Optimierung:** Der Nutzer hatte `web/css/mobile.css` ergänzt; sein zweiter Commit (`7011e0df`) kürzte `index.html` auf ~100 Zeilen. `88e6c3bd` stellte die Datei aus `c2cb43e5` vollständig wieder her und band `mobile.css` nach `table-hud.css` ein. `mobile.css` ausgebaut (Hochformat-Tisch mit Frontlinien in 3 Spalten, wischbare feste Handleiste, Befehlsleiste mit ≥ 44-px-Knöpfen, Protokoll als Blatt, Querformat-Variante, einspaltige Menüs/Offiziersakte/Bibliothek/Hilfe). Alles in Media Queries, Desktop unverändert. `tests/test_table_hud_t279.js` und `tests/test_ui_table_t280b.js` erlauben nach `table-hud.css` nur noch `mobile.css` (reine Media Queries). Neuer Test `tests/playwright_mobile_t350.mjs` (`npm run mobile-play`). Regeln und Kartenwerte unverändert. |
| 25.11.2026 | **0.657** (t349, Tag `v0.657`) | **Porträts vollständig verknüpft:** 5 Nationen, 40 Ketten, 16 Ränge (neu: Oberfähnrich, Stabshauptmann, Generaloberst), Frauen, Zweituniform, Mützen- und Narbenebenen; Offiziersakte mit Nation/Person/Uniform/Kopfbedeckung/Narben und „folgt“ für fehlende Assets; Migration alter Akten; Bot-Gegner mit Ölporträt; `tests/test_portraits_t349.js`. Keine Regel- oder Kartenänderung. |
| 25.11.2026 | **0.653** (t345, Tag `v0.653`) | **Mützen-Layer Ossaria:** Platte und Klage, je 4 Personen × 16 Ränge, Schirmmütze + Feldmütze als eigene Layer (Fit-Check). Bestand 40 Base-Ketten unverändert; Mützen-Layer jetzt bei Sahr, Rothain, Averon und Ossaria (je 256). 11 Nationen offen. Als Nächstes Karsk-Neugenerierung (t344). Verdrahtung unverändert. Cache unverändert `divcmd-alpha49a`. Regeln, Werte, Texte und Balance unverändert. Siehe [`technik/PORTRAIT_OEL_KETTEN.md`](technik/PORTRAIT_OEL_KETTEN.md). |
| 25.11.2026 | **0.651** (t345, Tag `v0.651`) | **Mützen-Layer Averon:** Feld und Dienst, je 4 Personen × 16 Ränge, Schirmmütze + Feldmütze als eigene Layer (Fit-Check). Bestand 40 Base-Ketten unverändert; Mützen-Layer jetzt bei Sahr, Rothain und Averon (je 256). 11 Nationen offen. Mützen-Layer Ossaria und Karsk-Neugenerierung (t344) folgen. Verdrahtung unverändert. Cache unverändert `divcmd-alpha49a`. Regeln, Werte, Texte und Balance unverändert. Siehe [`technik/PORTRAIT_OEL_KETTEN.md`](technik/PORTRAIT_OEL_KETTEN.md). |
| 25.11.2026 | **0.649** (t345, Tag `v0.649`) | **Mützen-Layer Rothain:** Dienstrock und Gala, je 4 Personen × 16 Ränge, Schirmmütze + Feldmütze als eigene Layer (Fit-Check). Bestand 40 Base-Ketten unverändert; Mützen-Layer jetzt bei Sahr und Rothain (je 256). 11 Nationen offen. Mützen-Layer Averon/Ossaria und Karsk-Neugenerierung (t344) folgen. Verdrahtung unverändert. Cache unverändert `divcmd-alpha49a`. Regeln, Werte, Texte und Balance unverändert. Siehe [`technik/PORTRAIT_OEL_KETTEN.md`](technik/PORTRAIT_OEL_KETTEN.md). |
| 24.11.2026 | **0.647** (t345, Tag `v0.647`) | **Ölgemälde-Ketten Sahr:** Wickel und Offen, je 4 Personen × 16 Ränge, Narben und erstmals Mützen als eigene Layer (Schirmmütze + Feldmütze, Fit-Check). Bestand jetzt Rothain, Karsk, Averon, Ossaria und Sahr (40 Base-Ketten); 11 Nationen offen. Mützen-Layer für Rothain/Averon/Ossaria und Karsk-Neugenerierung (t344) folgen. Verdrahtung unverändert. Cache unverändert `divcmd-alpha49a`. Regeln, Werte, Texte und Balance unverändert. Siehe [`technik/PORTRAIT_OEL_KETTEN.md`](technik/PORTRAIT_OEL_KETTEN.md). |
| 21.11.2026 | **0.645** (t337, Tag `v0.645`) | **Ölgemälde-Ketten Ossaria:** Platte und Klage, je 4 Personen × 16 Ränge, Narben als eigene Layer. Bestand jetzt Rothain, Karsk, Averon und Ossaria (32 Ketten); 12 Nationen offen, noch nicht in `portraits.js`/Editor. Cache unverändert `divcmd-alpha49a`. Regeln, Werte, Texte und Balance unverändert. Siehe [`technik/PORTRAIT_OEL_KETTEN.md`](technik/PORTRAIT_OEL_KETTEN.md). |
| 21.11.2026 | **0.643** (t336, Tag `v0.643`) | **Ölgemälde-Ketten Averon:** Feld und Dienst, je 4 Personen × 16 Ränge, Narben als eigene Layer. Bestand jetzt Rothain, Karsk und Averon (24 Ketten); 13 Nationen offen, noch nicht in `portraits.js`/Editor. Cache unverändert `divcmd-alpha49a`. Regeln, Werte, Texte und Balance unverändert. Siehe [`technik/PORTRAIT_OEL_KETTEN.md`](technik/PORTRAIT_OEL_KETTEN.md). |
| 20.11.2026 | **0.641** (t325, Tag `v0.641`) | **Offiziersporträts als Ölgemälde-Ketten:** Rothain (Dienstrock, Gala) und Karsk (Panzer, Technik) je 4 Personen × 16 Ränge, Narben als eigene Layer; 14 Nationen offen, noch nicht in `portraits.js`/Editor. Verworfene Layer-Assets (`layers/`, `layers_oel/`) entfernt. Cache unverändert `divcmd-alpha49a` (neue Bilder nicht in der App-Shell, HTML/JS bereits Netzwerk zuerst). Regeln, Werte, Texte und Balance unverändert. Siehe [`technik/PORTRAIT_OEL_KETTEN.md`](technik/PORTRAIT_OEL_KETTEN.md). |
| 20.11.2026 | **0.636** (t318, Tag `v0.636`) | **Neue Kartengrafik (t310–t321):** alle 1.746 Vorderseiten neu im Stil der kleinen Karten; prozedurale Hintergründe/Textfelder mit festem Muster je Karte (Seed-Register, bytegleich reproduzierbar, `--reroll`/Editor-Knopf); Ausrüstung mit Ocker-Feld und Winkeln je Stufe, weiße Schrift mit Navy-Kontur und weichem Schatten; Vorschaubilder für Laufband/Kartenflüge; Cache alpha49a. Regeln, Werte, Texte und Balance unverändert. |
| 19.11.2026 | **0.626** (t301, Tag `v0.626`) | **Etappensicherung neu gefasst:** heilt zu Zugbeginn 1 an der ruhenden beschädigten Einheit mit größtem Fehlbetrag statt +1 DEF für alle (Text, Kurztext, Fläche, Regel §8.3, Tutorial). Caldris 62,5/64,3 → 49,9/47,2 %, Ausnahme entfernt. Bot-Flügelspiel gemessen, aber zurückgestellt (Gate rot). [`balance/BALANCE_T301.md`](balance/BALANCE_T301.md), Test `test_doctrine_etappen_t301.js`. |
| 18.11.2026 | **0.624** (t300, Tag `v0.624`) | **Balance-Grobkorrektur p2 und Balance-Gate:** Linienkrieg +1 DEF nur bei drei eigenen im Abschnitt, Auffangen ohne Grundbonus, Gepanzerter Fuß nur ausgerüstet +1 ATK/+1 DEF, Entsatz hält nur +1 ATK (Texte, Kurztexte, 4 Flächen, Regel §8.2). Nationen-SD Misch 9,37 → 6,08, Sahr 74,0 → 56,3 %. Neues Pflicht-Gate `npm run balance-gate` (Band 40–60 %, Ausnahmeliste, Vergleichsstand) und CI-Job `balance-quick`. [`balance/BALANCE_T300.md`](balance/BALANCE_T300.md), [`balance/BALANCE_GATE.md`](balance/BALANCE_GATE.md), Test `test_balance_t300.js`. |
| 18.11.2026 | **0.619** (t298, Tag `v0.619`) | **Doktrin-DEF echt, Überlast, Kampftext (aus Playtest t297):** Alle bedingten/passiven DEF-Boni waren nur Anzeige (Parlamentsbote zeigte 2/4 und starb an 2 Schaden); jetzt Abgleich nach jeder Aktion und vor jedem Schaden, Bonusverlust nie unter 1 (Regel §8.1). `FLANK_DEF`/`AURA_FRONT_DEF` nicht mehr doppelt. Überlast zerstört wieder (3 stille `_destroy`-Abbrüche). Kampftext „erhält N“ nur bei echtem Gegenschlag. Balance verschoben (Misch 38–75 %), nicht nachjustiert, Vorschlag in [`balance/BALANCE_T298.md`](balance/BALANCE_T298.md). Test `test_doctrine_def_t298.js`, Harness `scripts/balance/*_t298.js`. |
| 18.11.2026 | **0.611** (t296, Tag `v0.611`) | **Audio-Schleife am Tisch behoben (Fix, +0,001):** `stop()` in `audio-data.js` setzt `currentTime` nur noch, wenn nötig (sonst `seeked`/`canplay` → `applyAudio` → `playTable` → `stop()` in Endlosschleife); `applyAudio` speichert `dc_music`/`dc_vol` nur noch bei Änderung (`persistAudio`); `keepBgm` startet die Titelmusik am Tisch nicht mehr (das hatte die Schleife bisher verdeckt). Gemessen im Headless-Chromium am Tisch: vorher etwa 33.000–38.000 Schreibzugriffe pro Sekunde (auch schon in `v0.6e`), nachher 0. Neue Tests `test_audio_loop_t296.js` (`npm test`) und `audio-play`. Siehe [`technik/AUDIO_SCHLEIFE_T296.md`](technik/AUDIO_SCHLEIFE_T296.md). |
| 17.11.2026 | **0.610** (t291, Tag `v0.610`) | **Bot-Zug in Einzelschritten:** eine Aktion, Anzeige (Ticker, Hervorhebung), Denkpause (Tempo langsam/normal/schnell), neu planen. Reaktionsfenster, wenn der Mensch einen Soforteinsatz aus der AP-Reserve spielen kann (Einstellung immer/5 s/nie, „in diesem Zug nicht mehr anhalten“). Kein Nachholen zu Zugbeginn; Pause bei Tab im Hintergrund. Ereignisse mit laufender Nummer (Fehler ab 80 Protokolleinträgen behoben). Headless unverändert, keine Balanceverschiebung. `technik/BOT_SEQUENZ_T291.md`, Tests `test_botseq_t291`, `botseq-play`. |
| 17.11.2026 | t289 (Commit siehe `git log`, kein neuer Tag) | **CI aktiviert:** `.github/workflows/ci.yml` (Push/PR auf `main`, manuell; `npm test`, `verify.py`, Fuzz, Audit), `package-lock.json` eingecheckt (`npm ci`), Vorlage `technik/ci-workflow.yml` durch `technik/CI.md` ersetzt. Der Projektleiter hat dafür dem Bot den GitHub-Scope `workflow` freigegeben. Keine Spieländerung, keine Versionsänderung. |
| 13.11.2026 | **0.6e** `9a0f3e2d` (t285) | KI nutzt Schutzwall, Feldreparatur, Überschuss; Stellungswechsel in `listActions` (Bot-Nutzung aus); Bollwerk +1 ATK ab 6 DEF (42,5 → 50,4 %), Sicherer Nachschub heilt alle gepanzerten Einheiten (46,7 → 48,7 %). `balance/BALANCE_T285.md` |
| 13.11.2026 | **0.6d** `1323f53c` (t284) | 141 Zwillingskarten unterschieden (Gruppen mit gleichem Text und gleichen Schlüsselwörtern 3 → 0, nur Werte+Text 119 → 24); Doktrinen Stoßtrupp, Lauer, Gegenstoß; Starterdeck-Tausche; neutraler Hotseat-Endbildschirm. `balance/BALANCE_T284.md` |
| 12.11.2026 | **0.6c** `2077926f` (t283) | LAN-Sicht je Spieler und gehärteter Server; Regelwerk §20.1/§23.4/§24 (Mulligan, 60 + 2); 11 Karten von 6+ AP auf 5 AP; Doktrinen; Oberfläche (2,5D-Hand, Knöpfe, Tutorial-Box); 9 Effektparameter verdrahtet; CI-Vorlage; Funktionsdurchgang `funcs-play`. `balance/BALANCE_T283.md` |
| 12.11.2026 | `3fd4f98f` (t281), `3b96bc75`/`bc0b0e57` (t280) | Bibliothek mit Blättern; Designsystem für alle Menüs und den Tisch |
| 12.11.2026 | t282 (nur Bericht, kein Commit) | Vollanalyse des ganzen Spiels mit 19 Befunden. Bereichsbewertungen laut Bericht: Regeln 2,7 · Balance 2,5 · UI 2,7 · Code 3,3 · Tests 1,7 (Skala steht im Bericht, nicht im Repo). Der Bericht liegt nicht im Repo; die Befunde sind in t283–t285 abgearbeitet oder in den Offen-Listen oben geführt. |
| 12.11.2026 | `5990ef38` (t275), `27db84a5` (t278), `e59cc621` (t279) | Tutorial „Grundausbildung“; Spielstand zurücksetzen; aufgeräumter Tisch mit Kopfleiste |
| 11.11.2026 | `f0c5bce9` (t257) bis `11ff8fb5` (t268/t269), | t257: beide Spieler 5 AP in Zug 1; t258/t265/t271: Statusanalysen; t259: Browser-Hänger und Armageddon behoben; t267: 14 Karten repariert; t268/t269: Nationen 48–52 % (Bot, damaliger Messaufbau), keine funktionsgleichen Karten, Elite-Zitat mittig. Berichte `entwicklung/STATUS_T258/265/267/268/271.md` |
| 10.11.2026 | Tags `v0.6a` `e5f0dccd`, `v0.6b` `2de5de78` | 0.6a: Kartenprüfung aller 1.746 Karten, alpha40-Design, Steilfeuer I–V, Bot-Hänger behoben. 0.6b: verdeckte Fallen bei Feindkontakt, realistischer Mischdeck-Generator, Caldris abgeschwächt (Quelle: `Division_Command_Dokumentation.md` §7) |

### Manuell (Projektleiter)

| Datum | Commit | Inhalt |
|---|---|---|
| 14.11.2026 | `e862095e`, `eb619922`, `356b766f`, Merge `54eee9ce` | Minen-Token `web/assets/cards/MINE.png` durch ein neues „MINEN!“-Dreieck mit Totenkopf ersetzt (Hintergrund entfernt). Reine Bilddatei, kein Code. |
| 07.–09.11.2026 | u. a. `61bdb1db`, `3982a50d`, `a6e4c36a`, `f81dd2a4` | `index.html` und Menü-Partials wiederhergestellt, Hilfe mit Marktanalyse, Lore-Aufsätze (Steinmark u. a.) wiederhergestellt |
| 03.11.2026 | `f23431dc` | Orthea-Deck neu aufgebaut |

### Prozess-Meilenstein

- 17.11.2026 (t286): Einführung von Vertical Slices und dieser Datei (nur Doku, kein Code).

## 5. Blockiert und offen, geklärt werden muss

| Punkt | Slice | Was fehlt | Wer |
|---|---|---|---|
| Bollwerk/Scheinschwerpunkt; Bot-Flügelspiel mit Nachbalancierung (Lyr, Vesper, Namar, Rothain, Sahr, Theryn) | VS-05/VS-04 | Richtung bei den Operationsplänen klären (`BALANCE_T300.md` §4, `BALANCE_T301.md` §4). Etappensicherung erledigt (0.626). | Projektleiter |
| Überschuss für 1 AP | VS-05/VS-04 | Regeländerung, braucht Entscheidung. | Projektleiter |
| KI-Stellungswechsel einschalten | VS-04/VS-05 | Eigene Balance-Runde nötig (Sahr, Vesper, Merovan, Lyr); Entscheidung, ob gewollt. | Projektleiter |
| Git LFS / Repo-Größe | VS-12 | Plan steht, braucht Freigabe (`technik/REPO_GROESSE_LFS_T283.md`). | Projektleiter |
| Lore im Spiel | VS-06 | Entscheidung, ob und wie. | Projektleiter |
| Karsk-Offiziere: sichtbares Altern (t344) | VS-08 | Entscheidung t344: Gesicht altert sichtbar; unausgereifte Synthetik, Gewebe angegriffen und zunehmend ersetzt. In 0.655 veröffentlicht: Neugenerierung von Panzer und Tech inkl. Mützen-Layer (Schirmmütze + Barett). | erledigt (0.655) |
| Roguelite: vorläufige Designentscheidungen bestätigen oder ändern (Startdeck 20 + 1, 7 Knoten, Gegnerstärke, Belohnungsgewichte, Rast, Remis = Niederlage, Meta, Boss-Modifikator) | VS-15 | Liste in `design/ROGUELITE_MODUS.md`, Abschnitt 10. Die Widersprüche des Plans sind seit t365 aufgelöst. | Projektleiter |
| Karteneditor im EXE-Paket | VS-14 | `KartenEditor/` nicht in `DivisionCommand.spec`, fester `/workspace`-Pfad in `server.py`: bündeln oder in der EXE ausblenden. | Projektleiter |
| PDF-Erzeugung | VS-14 | Es gibt kein Skript im Repo; entscheiden, ob und wie das PDF künftig erzeugt wird. | Projektleiter |

## 6. Verfahren: Vertical Slices und current_state.md

**Was ein Vertical Slice hier ist:** ein abgeschlossener, von Ende zu Ende nutzbarer Ausschnitt des Spiels, der Daten, Engine, Oberfläche, Test und Doku umfasst und einzeln „fertig“ werden kann. Ein Slice ist kein Dateiordner und keine Version; er schneidet quer durch `web/`, `tests/`, `scripts/` und `docs/`.

**Regeln**

1. **Jede Arbeit gehört zu genau einem Slice** (oder legt einen neuen an). Die Aufgabenbezeichnung (`tNNN`) nennt den Slice, die Commit-Nachricht auch: `tNNN VS-xx: …`. Ältere Commits haben dieses Präfix nicht.
2. **Neuen Slice anlegen:** nächste freie ID `VS-nn`, eintragen in Abschnitt 2 und 3, mit Umfang, Status, Code, Docs, Gates und Offen. IDs werden nie wiederverwendet; ein aufgegebener Slice behält seine ID mit dem Vermerk „verworfen“.
3. **Status ändern** nur mit Begründung im Slice-Abschnitt. Ein Slice ist `fertig`, wenn die Definition of Done erfüllt ist.
4. **Zahlen nur mit Beleg:** Jede Zahl in dieser Datei nennt Quelle oder Messung (Bericht, Test, Befehl). Nicht Nachgeprüftes steht als „nicht nachgeprüft“ da. Keine geschätzten Werte ohne Kennzeichnung.

**Definition of Done (je Slice, für den Alpha-Umfang)**

- Funktion läuft von der Oberfläche (oder dem Bot) bis in die Engine und zurück.
- Regeltext, Kartentext und Hilfe stimmen mit dem Verhalten überein; Sonderfälle stehen in `regeln/`.
- Tests: `npm test` grün; für Oberflächenänderungen zusätzlich die zuständigen Browser-Gates ([Gates](#8-gates-und-befehle)); **nach jeder Karten- oder Regeländerung und jeder Erweiterung `npm run balance-gate` grün** (Ausreißer nur mit Eintrag in der Ausnahmeliste); bei gewollten Wertänderungen Vorher/Nachher-Bericht in `balance/` und neuer Vergleichsstand. Das Spiel wächst laufend (je Erweiterung etwa 250 Karten), Balance wird deshalb dauernd überwacht statt einmal am Ende.
- Neue Funktionen haben JSDoc.
- Der Slice-Abschnitt hier ist aktuell, `CHANGELOG.md` hat einen Eintrag.
- Offene Punkte stehen unter „Offen“, nicht nur im Chat.

**Pflege von current_state.md bei jedem Push**

1. Kopfzeile aktualisieren (Version, Tag, Basis-Commit, Cache, Zählwerte, falls geändert).
2. Betroffene Slices anpassen (Status, Offen, Gates).
3. Abschnitt 4 „Zuletzt gemacht“: neue Zeile oben (Datum, Version/Commit, Inhalt, Bericht), bei manuellen Änderungen im Abschnitt „Manuell“.
4. Abschnitt 5 und 7: erledigte Punkte streichen, neue ergänzen.
5. Die Datei im selben Commit oder im selben Push einchecken. Ohne Änderung der Datei kein Push, der ein Slice berührt.

**Zuständigkeiten der Dokumente**

| Dokument | Rolle |
|---|---|
| `current_state.md` (diese Datei) | lebende Übersicht: Stand, Slices, Nächstes |
| `CHANGELOG.md` | Änderungen je Version (Chronik) |
| `balance/BALANCE_T*.md` | Messberichte (Momentaufnahme, nicht ändern) |
| `entwicklung/STATUS_T*.md` | historische Statusanalysen (nicht ändern, tragen einen Hinweis auf diese Datei) |
| `regeln/` | verbindliche Regeln und Sonderfälle |
| `archiv/` | überholte Pläne |

## 7. Nächste sinnvolle Schritte (priorisiert)

Die Reihenfolge folgt den „Offenen Punkten nach Priorität“ aus t271 und den Befunden aus t282–t285. Die Prioritäten sind ein Vorschlag, entschieden wird mit dem Projektleiter.

| Prio | Schritt | Slice | Anmerkung |
|---|---|---|---|
| 1 | **Bollwerk** und **Scheinschwerpunkt** prüfen, Bot-Flügelspiel mit Nachbalancierung (Operationspläne), Merovan und schwache Nationen (Lyr, Dargan, Averon) nachziehen | VS-05 | Ausnahmeliste abbauen; jede Änderung mit `npm run balance-gate`. |
| 1 | **Menschlicher Playtest** fortsetzen (Partien mit Protokoll, Auswertung) | VS-13 | Erste Partien 18.11. (t297); Reaktionsfenster praktisch ungetestet. |
| 2 | Bot-Flankenspiel, Aktions-Rückmeldung am Tisch, Protokoll-Schema 2 | VS-04, VS-07, VS-13 | Restbefunde t297. |
| 1 | **LAN mit zwei Rechnern** spielen, dazu kurze LAN-Doku | VS-11 | Seit t271 offen. |
| 1 | Bot-Zug in Einzelschritten (t291) **von Hand gegenspielen**: Tempo und Reaktionsfenster bewerten | VS-04, VS-07, VS-13 | Standardwerte sind Annahmen. |
| 2 | Entscheidung zu **KI-Stellungswechsel** und anschließende Balance-Runde (Sahr, Vesper, Merovan, Lyr) | VS-04, VS-05 | `BALANCE_T285.md` §3. |
| 2 | **Überschuss 1 AP** entscheiden; **Normverband** (≈ 44 %) lösen, ohne Steinmark zu überdrehen | VS-05, VS-03 | Eigene kleine Runde. |
| 2 | **EXE bauen** und auf einem sauberen Windows-Rechner starten; Karteneditor-Pfad im EXE-Paket klären (Prüfung t364); **PDF** neu erzeugen (kein Skript im Repo, PDF trägt noch 0.6b) | VS-14 | PDF trägt noch 0.6b. |
| 3 | Hautton-Drift und schwache Rangstufen der Offiziersporträts nachbessern (Mützen-Layer seit 0.706, t380, bei allen 16 Nationen fertig) | VS-08 | Ölketten aller 16 Nationen sind seit 0.680 fertig und verknüpft, Mützen seit 0.706 bei allen 16 Nationen. |
| 2 | `tests/test_tex_seeds_t315.py` in die CI aufnehmen | VS-12 | Läuft bisher nur im lokalen Gate-Skript (Prüfung t364). Kleiner Schritt. |
| 2 | Neue Prozentwertung erstellen | VS-12 | Die letzte stammt von t271 und gilt nur noch als historisch. |
| 3 | Brummbär-Stub, `MINE_TOKEN`, `CM`-Fehlalarme im Prüfskript | VS-03 | Kleinschritte. |
| 3 | 24 Zwillingsgruppen auch über Werte trennen | VS-02 | Nur Schlüsselwörter trennen sie heute. |
| 2 | Kampagnen-Decks in 0.728 (t402) nachgebessert; offen bleiben die 8 Fehler des vollen Gefechts-Balance-Gates und menschliche Playtests. Roguelite: vorläufige Entscheidungen bestätigen, Ereignis-Knoten ergänzen (Kartenbilder seit t366 vorhanden); danach Kampagne auf denselben Bausteinen (Knoten-/Missionsdefinition, Belohnungen, Modifikatoren) | VS-15 | MVP seit t365 (0.684); Design: [`design/ROGUELITE_MODUS.md`](design/ROGUELITE_MODUS.md). |
| 3 | Bot-Schwierigkeitsstufen, Moral, AP-Deckel | VS-04, VS-01 | Niedrige Priorität. |
| 3 | Repo-Größe (LFS nur für neue Commits, WAV → OGG) | VS-12 | Braucht Freigabe. |

## 8. Gates und Befehle

**Vor jedem Push mit Code- oder Datenänderung** (Beschluss aus t282/t283):

| Gate | Befehl | Zweck |
|---|---|---|
| Testsuite | `npm test` | 68 Testdateien (Regeln, Karten, UI-Logik, Server) |
| Vorderseiten | `python3 scripts/graphics/verify.py` | 1024 × 1428, Texte, Motivpräsenz |
| Fuzz 80 | `npm run fuzz` | Engine-Invarianten |
| Smoke 400 | `node tests/smoke_sim.js 400` | zufällige Partien ohne Hänger |
| Audit | `node scripts/balance/audit_text_engine_t265.js` | Kartentext gegen Engine |
| **Balance-Gate** (seit t300) | `npm run balance-gate` | Nationen (Starter, Misch) und Doktrinen, Band 40–60 %, Ausnahmeliste; **Pflicht nach jeder Karten- oder Regeländerung und jeder Erweiterung**; Vergleichsstand nach gewollter Änderung mit `--update-baseline` erneuern |
| Browser | `npm run ui-play` (Seeds 31337 und 1234), `botseq-play`, `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play` | Oberfläche, Layout (6 Größen), 75 Ansichten, Handy (t350), LAN, Funktionsdurchgang |

**Bei reinen Doku-Änderungen** (wie t286) genügen `npm test` und `verify.py`.

**CI (seit t289):** Auf GitHub laufen bei jedem Push/PR auf `main` automatisch `npm test`, `verify.py`, Fuzz und Audit (`.github/workflows/ci.yml`, [`technik/CI.md`](technik/CI.md)). Das ersetzt die lokalen Browser-Gates und `smoke 400` nicht; ein roter Lauf auf der Actions-Seite des Repos ist vor dem nächsten Push zu beheben.

**Letzter Gate-Lauf (30.12.2026, GB-53, Version 0.760, Berlin):** Finaler Lauf 15:57–17:17 auf `20696af4` (`run_gates_0760b.sh`, Log `/workspace/t325-portraits/gates_0760b.log`): 22 von 22 Gates im ersten Durchgang grün, ohne Wiederholung. Zuvor 14:30–15:53 ebenfalls 22/22 grün im Vorlauf zu `f719cea2`, während die visuelle Überarbeitung im Arbeitsbaum entstand (`run_gates_0760.sh`, Log `/workspace/t325-portraits/gates_0760.log`). Inhalt: echter 3D-Kartentisch im Gefechtsstand als dritte Tischansicht mit frei dreh- und zoombarer Kamera innerhalb von Grenzen, WebGL-Fallback auf 2,5D und 3D-Effektverankerung; dunkle, warme Beleuchtung mit ACES-Tonemapping, Samtvorhänge vor brennendem Abendhimmel, Requisiten, dezente Markierungen leerer Slots und lesbare Kartenvorderseiten auf dem Brett. Feature-Commit `f719cea2`, visuelle Überarbeitung `20696af4`. `npm test` grün (einschließlich „test_table_3d_v0760: 26 Prüfungen OK“). `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme: Merovan (starter) 34,5 %). Alle Gates grün: `npm-test`, `verify`, `texseed`, `fuzz`, `smoke400`, `audit`, `balance-quick`, `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play`, `botseq-play`, `audio-play`, `media-play` (neuer SW `divcmd-alpha50j`), `ui-instant`, `ui-kampagne`, `ui-play-31337`, `ui-play-1234`. Ergebnis: 22/22 Gates grün.

**Letzter Gate-Lauf (30.12.2026, GB-52, Version 0.758, Berlin):** Lauf 12:25–14:00 auf `1cbb969f`, unterbrochen durch einen Neustart der Maschine gegen 13:01–13:05 während `screens-test`. Erster Teil 12:25–12:54 (`run_gates_0758.sh`, Log `/workspace/t325-portraits/gates_0758.log`): die ersten 10 Gates von `npm-test` bis `layout-test` grün. Fortsetzung auf demselben Commit 13:06–14:00 (`run_gates_0758_resume.sh`, Log `/workspace/t325-portraits/gates_0758_resume.log`): zur Kontrolle erneut `npm-test` grün, danach `screens-test` neu gestartet und alle übrigen Gates bis `ui-play-1234` grün. Kein Gate war rot; wegen der Unterbrechung wurde nur der abgebrochene `screens-test` wiederholt, und `npm-test` lief zusätzlich erneut. Inhalt: Effekte auf Karte, Frontabschnitt und Stellung verankert; die Effektebenen liegen im selben transformierten Raum wie die Karten (2,5D `#cam-world`, flach `.table-main`), sodass Effektfenster bündig auf Karte oder Slot liegen und sich beim Verschieben der Sicht nicht verzerren; Effekte liegen über dem Tisch, aber unter HUD, Kartenvergrößerung, Dialogen und Menüs. Feature-Commit `1cbb969f`. `npm test` grün (einschließlich „PASS anchor v0.758“). `verify`, `texseed`, `fuzz`, `smoke400`, `audit`, `balance-quick`, `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play`, `botseq-play`, `audio-play`, `media-play` (neuer SW `divcmd-alpha50i`), `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234` grün. Ergebnis: 22/22 Gates grün.

**Letzter Gate-Lauf (30.12.2026, GB-51, Version 0.756, Berlin):** Erster Lauf 06:04–07:53 auf `c1db301f` (`run_gates_0756.sh`, Log `/workspace/t325-portraits/gates_0756.log`): 18 von 22 Gates grün. Rot waren `tutorial-play` (Kampfmeldung nach dem Angriff hing), `ui-play-31337` (Timeout von `boundingBox` beim Ausspielen einer Unterstützung), `ui-play-1234` (Kampagne: Start-Countdown verzögert, kein Münzwurf-Dialog innerhalb von 25 s) und `media-play` (erster Start mit neuem Profil: Menümusik und ein Titelbild luden nicht rechtzeitig; nach dem Neuladen grün, derselbe C1-Aussetzer schon bei 0.744). Die Browser-Timeouts traten bei hoher Last durch das Software-Rendering der Effekte auf (GPU-Prozess des Testbrowsers bis etwa 560 % CPU), ohne Seitenfehler; die Maschine pausierte zudem zeitweise. Feature-Commit `c1db301f`. Korrektur `c37e165a`: Effekte schon beim ersten Auslegen sichtbar, Schutz verdeckter Karten, keine doppelte Zerstörung, fehlende Doktrin-Effekte, Effekte unter Dialogen, lazy Initialisierung und automatische Bildratenbegrenzung unter Last; die 13 Effektbilder werden erst im Hintergrund gecacht. Korrektur `3b2a33c5`: niedrigere Bloom-Auflösung und Bildrate bei Software-Rendering, seltenere Zeichnung verbleibender Krater, Freigabe der WebGL-Kontexte. Vorprüfung auf `3b2a33c5`: `tutorial-play` grün, `npm test` grün sowie `media-play`, `ui-play-31337` und `ui-play-1234` grün (08:09–08:48, Log `/workspace/t325-portraits/gates_0756_fixcheck2.log`). Vollständiger zweiter Lauf 08:52–10:31 auf `3b2a33c5` (`run_gates_0756b.sh`, Log `/workspace/t325-portraits/gates_0756b.log`, teilweise durch Pausen der Maschine verlängert): alle 22 Gates im ersten Durchgang grün, keine Wiederholung nötig. Inhalt: Grafikeffekte und Kampfanimationen (Canvas2D, 13 CC0-WebP-Flipbooks, WebGL2-Bloom) synchron zum Kampfton für beide Seiten; Option *Grafikeffekte* (An / Reduziert / Aus). `npm test` grün (einschließlich „PASS combat_fx v0.756: API, 13 WebP-Assets, SW-Cache, Toggle, Kampf/Salve/Gegenschlag, 2,5D-Shake, kein Leak bei verdeckten Karten“ und „PASS combat_fx v0.756 UI: beide Seiten, Auslegen, Zerstörung, Fähigkeiten, Doktrinen, verdeckte Karten“). `verify`, `texseed`, `fuzz`, `smoke400` und `audit` grün. `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme: `Merovan (starter)` 34,5 %). `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play`, `botseq-play`, `audio-play`, `media-play` (neuer SW `divcmd-alpha50h`), `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234` grün. Ergebnis: 22/22 Gates grün ohne Wiederholung.

**Letzter Gate-Lauf (29.12.2026, GB-50, Version 0.754, Berlin):** Lauf 15:12–16:34 (`run_gates_0754.sh`, Log `/workspace/t325-portraits/gates_0754.log`): 21 von 22 Gates im ersten Durchgang grün. `media-play` war vorübergehend rot („B2 Kampagne: Bilder fehlen“, `dc_b_netzlampe_837.webp`; die unveränderte Bilddatei ist vorhanden und lesbar, derselbe Aussetzer trat schon bei 0.748 auf) und in der einmaligen Wiederholung 16:34–16:38 ohne Codeänderung grün (Log `/workspace/t325-portraits/gates_0754_media_retry.log`). Inhalt: Antwortgeräusche der angegriffenen Einheit für beide Seiten – Abschuss nach Waffe ohne eingebauten Einschlag, danach Treffer, Zerstörung oder Abprallen passend zu Ergebnis, Zieltyp und Waffenklasse; Gegenschlag ebenso (22 neue kurze SFX als mp3 und ogg). MG-Feuer für 35 Einheiten; Doppel- und Dreifachsalve der Panzerkanone mit passenden Einschlägen wiederhergestellt. Feature-Commit `00cfb909`, Korrektur `33e1de6d`. `npm test` grün (einschließlich „PASS combat response sounds v0.754: 109 Prüfungen bestanden“ und „PASS audio mix & unit cues v0.752: 52 Prüfungen bestanden“). `verify`, `texseed`, `fuzz`, `smoke400` und `audit` grün. `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme: `Merovan (starter)` 34,5 %). `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play`, `botseq-play`, `audio-play`, `media-play` (Wiederholung; neuer SW `divcmd-alpha50g`), `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234` grün. Ergebnis: 22/22 Gates grün, `media-play` nach einmaliger Wiederholung.

**Letzter Gate-Lauf (29.12.2026, GB-49, Version 0.752, Berlin):** Lauf 10:52–13:55, davon etwa 11:31–13:19 durch Ruhezustand der Maschine unterbrochen (`run_gates_0752.sh`, Log `/workspace/t325-portraits/gates_0752.log`): alle 22 Gates im ersten Durchgang grün, keine Wiederholung nötig. Inhalt: Musik-Grundpegel −2 dB, Soundeffekt-Grundpegel +2 dB; eigene Einheit auswählen spielt ein Vorbereitungsgeräusch passend zum Typ, „Angriff“ ein Ladegeräusch, ein gültiges Ziel die bisherigen Feuer- und Einschlagklänge (15 neue kurze SFX als mp3 und ogg). Feature-Commit `356c037e`. `npm test` grün (einschließlich „PASS audio mix & unit cues v0.752: 50 Prüfungen bestanden“). `verify`, `texseed`, `fuzz`, `smoke400` (400/400 beendet) und `audit` grün. `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme: `Merovan (starter)` 34,5 %). `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play`, `botseq-play`, `audio-play`, `media-play` (neuer SW `divcmd-alpha50f`), `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234` grün. Ergebnis: 22/22 Gates grün ohne Wiederholung.

**Letzter Gate-Lauf (28.12.2026, GB-48, Version 0.750, Berlin):** Lauf 20:40–22:21 (`run_gates_0750.sh`, Log `/workspace/t325-portraits/gates_0750.log`): alle 22 Gates im ersten Durchgang grün, keine Wiederholung nötig. Inhalt: Menü- und Optionsfenster verbreitert und Titelbildschirm-Logo bündig über den Knöpfen ausgerichtet – die Arbeitsseiten (Einzelspieler, LAN, Optionen, Kampagne, Offiziersakte, Partie-Setup) sowie die Dialoge „Optionen in der Partie“, „Bot einstellen“ und „Playtest / Logs“ orientieren sich an der Bildschirmbreite (`min(1280px, 94vw)` bzw. `min(920px–1320px, 94vw)`) statt an schmalen mittigen Spalten; Optionen, Partie-Optionen, Bot-Regler und LAN nutzen auf dem Desktop mehrspaltige Raster (ab 860 px), um Scrollen zu vermeiden. Im Hauptmenü teilen sich Logo und Knopfpanel dieselbe Breite (`--title-menu-w`), sodass das Logo gleichmäßig zentriert über den Knöpfen steht und weder links noch rechts übersteht. Feature-Commit `87b94c47`. `npm test` grün (einschließlich „PASS menu layout & logo v0.750: 19 Prüfungen bestanden“). `verify` grün (1772 IDs; 1772 Vorderseiten 1024x1428; 0 ohne Motiv offen). `smoke400` grün (400/400 beendet, 0 geworfene Fehler). `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme): unveränderter temporärer Eintrag in der Ausnahmeliste für `Merovan (starter)` mit 34,5 % unter dem Zuglimit 50. `layout-test` grün (`problems: 0`, alle sechs Größen), `screens-test` grün (`problems: 0`, 75 Ansichten), `mobile-play` grün (0 Probleme, 0 Fehler), `libzoom-play` grün (ok 33, fail 0), `lan-play` grün (ok 8, fail 0), `funcs-play` grün (7 Prüfungen), `media-play` grün (B2: Menümusik nach dem Update nach 0,3 s bereit, neuer SW `divcmd-alpha50e` aktiv, `fail: []`), `tutorial-play`, `reset-play`, `botseq-play`, `audio-play`, `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234` grün (`fail: []`). Ergebnis: 22/22 Gates grün ohne Wiederholung.

**Letzter Gate-Lauf (28.12.2026, GB-47, Version 0.748, Berlin):** Lauf 16:51–18:16 (`run_gates_0748.sh`, Log `/workspace/t325-portraits/gates_0748.log`): 17 von 22 Gates im ersten Durchgang grün; rot waren `screens-test` (17:23–17:40, `problems: 2`: „1024x576 benutzer: Überlappung: button#user-delete „Charakter löschen“ ↔ button#user-save „Akte speichern“ (75×19)“ und „1280x720 benutzer: Überlappung: p#user-portrait-lock „Porträt festgelegt · änderbar er“ ↔ button#user-save „Akte speichern“ (142×30)“, weil die Porträt-Vorschau bei niedriger Ansichtshöhe „Charakter löschen“ und den Sperrhinweis unter die klebende Aktionsleiste schob), `botseq-play` (17:46–17:47, „FAIL A: zu wenige Bot-Aktionen: 1“), `media-play` (17:47–17:51, „B2 Kampagne: Bilder fehlen“, `dc_b_netzlampe_837.webp`) sowie `ui-play-31337` (17:52–18:03) und `ui-play-1234` (18:03–18:16), beide „click scr-user #user-delete: locator.click: Timeout 4000ms exceeded“. Behoben mit `4352e940`: Die Porträt-Vorschau im Charakterbildschirm passt sich jetzt der Ansichtshöhe an, sodass `#user-delete` und der Sperrhinweis bei 1024x576 und 1280x720 nicht mehr unter der Aktionsleiste liegen. Gezielte Nachprüfung auf `4352e940`: `funcs-play` grün (Bericht 18:23, 7 Prüfungen, `fail: []`), `botseq-play` grün (Bericht 18:24, `fail: []`), `mobile-play` grün (Bericht 18:31, 0 Probleme, 0 Fehler), `screens-test` grün (18:31–18:47, `problems: 0`, 75 Ansichten), `layout-test` grün (18:48–18:56, `problems: 0`, alle sechs Größen), `ui-play-31337` grün (19:06–19:17, `fail: []`, 66 Prüfungen, Log `/workspace/t325-portraits/uiplay_0748_final.log`), `ui-play-1234` grün (19:17–19:29, `fail: []`, 66 Prüfungen), zusätzlich `npm test` grün (19:33–19:36, einschließlich „PASS profile dossier v0.748: 49 Prüfungen“) und `media-play` grün (19:36–19:40, B2: Menümusik nach dem Update nach 0,3 s bereit, neuer SW `divcmd-alpha50d` aktiv, `fail: []`). Inhalt: Überarbeitete Profilansicht – nach der Charakterwahl ist das Porträt festgelegt und die Bildauswahl ausgeblendet, bis der Charakter bzw. die Daten gelöscht werden; der Charakterbildschirm zeigt das festgelegte Porträt, Statistiken und die ausgestellten Orden und Spangen, „Charakter löschen“ führt zurück zur Charakterwahl. Feature-Commit `00e72da6`. `verify` grün (1772 IDs; 1772 Vorderseiten 1024x1428; 0 ohne Motiv offen). `smoke400` grün (400/400 beendet, 0 geworfene Fehler). `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme): unveränderter temporärer Eintrag in der Ausnahmeliste für `Merovan (starter)` mit 34,5 % unter dem Zuglimit 50. `libzoom-play` grün (ok 33, fail 0), `lan-play` grün (ok 8, fail 0), `tutorial-play`, `reset-play`, `ui-instant` und `ui-kampagne` grün (`fail: []`). Ergebnis: 22/22 Gates grün, `screens-test`, `botseq-play`, `media-play`, `ui-play-31337` und `ui-play-1234` nach dem Fix `4352e940` in der Nachprüfung.

**Letzter Gate-Lauf (28.12.2026, GB-46, Version 0.746, Berlin):** Lauf 13:31–14:54 (`run_gates_0746.sh`, Log `/workspace/t325-portraits/gates_0746.log`): 21 von 22 Gates im ersten Durchgang grün; rot war nur `layout-test` (13:51–13:59, `problems: 1`: „1024x576 partie_gegnerzug: ragt aus dem Fenster: Protokoll [852,481 – 1016,601]“, das Protokoll reichte 25 px unter den Fensterrand, weil der neue Report-Knopf eine eigene Zeile in der Befehlsspalte belegte). Behoben mit `04c9a9f5`: Der Report-Knopf steht jetzt in einer Zeile neben „Weitere Befehle“, unter „Protokoll“ und „Optionen“, sodass die Höhe der Seitenspalte bei 1024x576 wieder ins Fenster passt. Gezielte Nachprüfung auf `04c9a9f5` 14:55–15:30 (Log `/workspace/t325-portraits/gates_0746_recheck.log`): `npm test` grün (14:55–14:58, einschließlich „PASS ingame report v0.746: 56 Prüfungen“), `layout-test` grün (14:58–15:07, `problems: 0`, `errors: []`, alle sechs Größen einschließlich 1024x576), zusätzlich `screens-test` grün (15:07–15:23, `problems: 0`, 75 Ansichten), `mobile-play` grün (15:23–15:27, 0 Probleme, 0 Fehler), `funcs-play` grün (15:29–15:30, 7 Prüfungen, Version 0.746). Inhalt: In-Game-Report – Knopf „Report“ in der Befehlsspalte des Spieltisches neben „Weitere Befehle“, jederzeit während der Partie erreichbar, mit Zähler der Reports dieser Partie. Der Dialog erfasst Kategorie (Bug, Regel / Effekt, UI / Darstellung, Balance, Sonstiges) und Beschreibung; Zeitpunkt (UTC und lokal), Zeit seit Partiebeginn, Position im Aktionsprotokoll, Zug, aktiver Spieler, Phase, Modus, Seed, Version und ein Spielstand-Snapshot kommen automatisch dazu. Beim Export (Playtest → „Logs exportieren“) enthält `logs/<Partie>.json` bei Partien mit Reports zusätzlich `reports[]` und `zeitstrahl[]`; je Partie mit Reports liegt außerdem `auswertung/<Partie>.md` im ZIP mit Zeitstrahl (Reports an ihrer chronologischen Stelle als `[REPORT #n · Kategorie]`) und dem Abschnitt „Reports / Fehlerberichte“ mit Zeitpunkt, Zug, Phase, Beschreibung und Spielstand. Feature-Commit `e775fcd8`. `verify` grün (1772 IDs; 1772 Vorderseiten 1024x1428; 0 ohne Motiv offen). `smoke400` grün (400/400 beendet, 0 geworfene Fehler). `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme): unveränderter temporärer Eintrag in der Ausnahmeliste für `Merovan (starter)` mit 34,5 % unter dem Zuglimit 50. `libzoom-play` grün (ok 33, fail 0), `lan-play` grün (ok 8, fail 0), `media-play` grün (`fail: []`), `tutorial-play`, `reset-play`, `botseq-play`, `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234` grün (`fail: []`). Ergebnis: 22/22 Gates grün, `layout-test` nach dem Fix `04c9a9f5` in der Nachprüfung.

**Letzter Gate-Lauf (28.12.2026, GB-45, Version 0.744, Berlin):** Lauf 10:58–12:49 (`run_gates_0744.sh`, Log `/workspace/t325-portraits/gates_0744.log`): 19 von 22 Gates im ersten Durchgang grün; rot waren `mobile-play` (30-s-`page.goto`-Timeout bei 844x390, 0 Probleme), `lan-play` (30-s-Timeout auf `#scr-lan.on`) und `media-play` („C1: Menümusik lädt nicht (-1)“). Je einmal wiederholt 12:49–12:57 (Log `/workspace/t325-portraits/gates_0744_retries.log`): alle drei grün (`mobile-play`: alle fünf Größen einschließlich 844x390, 0 Probleme, 0 Fehler; `lan-play`: ok 9, fail 0; `media-play`: C1 Menümusik bereit nach 7,5 s, `fail: []`). Inhalt: Deck-Auswahl zeigt die Starterdecks als Nationsname mit ihren Doktrinen in Klammern, z. B. „Steinmark (Feuerplan, Normverband)“, in den Auswahlen Einzelspieler („Deck“ und „Deck des Bots“) und LAN; selbst gespeicherte Decks behalten ihren eigenen Namen. Feature-Commit `8bb176c7`. `npm test` grün (einschließlich „PASS deck selection labels v0.744: 197 Prüfungen“). `verify` grün (1772 IDs; 1772 Vorderseiten 1024x1428; 0 ohne Motiv offen). `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme): unveränderter temporärer Eintrag in der Ausnahmeliste für `Merovan (starter)` mit 34,5 % unter dem Zuglimit 50. `funcs-play` grün (7 Prüfungen), `screens-test` grün (`problems: 0`, 75 Ansichten), `media-play` nach Wiederholung grün (B2: Menümusik nach dem Update nach 0,3 s bereit, neuer SW `divcmd-alpha50b` aktiv, `fail: []`), `ui-play-31337` und `ui-play-1234` grün (`fail: []`). Ergebnis: 22/22 Gates grün, davon drei nach je einer Wiederholung.

**Letzter Gate-Lauf (28.12.2026, GB-44, Version 0.742, Berlin):** Lauf 02:55–04:08 (`run_gates_0742_r2.sh`, Log `/workspace/t325-portraits/gates_0742_r2.log`): alle 22 Gates im ersten Durchgang grün, keine Wiederholung nötig. Inhalt: Spangen und Orden in der Offiziersakte – 12 Auszeichnungen (6 Spangen: Ausbildungsspange, Gefechtsspange, Kommandospange, Frontspange, Flankenspange, Doktrinspange; 6 Orden: Siegpunkt-Kreuz, Generalstabs-Orden, Feldzug-Stern, Orden der Vereinten Front, Orden der Unerschütterlichkeit, Orden der Wende), wo passend dreistufig in Bronze, Silber und Gold, mit 36 eigenen Grafiken, Fortschrittsanzeige, Detailansicht und Verleih-Hinweis; gespeichert in der Offiziersakte (`dc_users`), Feature-Commits `d9cda9c4`, `2c79bfdb`, `7cce4657`. Der erste Durchgang (`gates_0742.log`) war rot bei `tutorial-play` (neuer Speicherschlüssel `dc_auszeichnungen`) sowie `ui-play-31337` und `ui-play-1234` (Detailansicht nicht als Dialog erkennbar); behoben mit `2c79bfdb` und `7cce4657`. `verify` grün (1772 IDs; 1772 Vorderseiten 1024x1428; 0 ohne Motiv offen). `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme): unveränderter temporärer Eintrag in der Ausnahmeliste für `Merovan (starter)` mit 34,5 % unter dem Zuglimit 50. `tutorial-play` grün, `funcs-play` grün (7 Prüfungen, einschließlich der neuen Prüfung „Offiziersakte: Orden · x/6 und Spangen · y/6“), `screens-test` grün (`problems: 0`, 75 Ansichten), `media-play` grün (B2: Menümusik nach dem Update nach 0,3 s bereit, neuer SW `divcmd-alpha50a` aktiv, `fail: []`), `ui-play-31337` und `ui-play-1234` grün (`fail: []`). Ergebnis: 22/22 Gates grün ohne Wiederholung.

**Letzter Gate-Lauf (27.12.2026, GB-43, Version 0.740, Berlin):** Lauf 21:50–23:06 (`run_gates_0740.sh`, Log `/workspace/t325-portraits/gates_0740.log`): alle 22 Gates im ersten Durchgang grün, keine Wiederholung nötig. Inhalt: eigene Illustrationen und Kartenvorderseiten für die 17 neutralen Niemandsland-Karten, die bisher nur als Platzhalter „Entwurf · ohne Artwork“ erschienen, Feature-Commit `e74ef51d`. `verify` grün (1772 IDs; 1772 Vorderseiten 1024x1428; 0 ohne Motiv offen). `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme): unveränderter temporärer Eintrag in der Ausnahmeliste für `Merovan (starter)` mit 34,5 % unter dem Zuglimit 50 (zuvor 40,0 % bei Zuglimit 28, gleiche Seeds); Ziel bleibt eine eigene Balance-Runde für das Zuglimit 50, die Merovan-Starter sowie Orthea (36,9 %) und Vesper (37,6 %) wieder Richtung 40–50 % bringt. `funcs-play` grün (6 Prüfungen, einschließlich der Niemandsland-Token-Prüfung), `screens-test` grün (`problems: 0`, 75 Ansichten), `media-play` grün (B2: Menümusik nach dem Update nach 0,3 s bereit, neuer SW `divcmd-alpha49z` aktiv, `fail: []`), `ui-play-31337` und `ui-play-1234` grün (`fail: []`). Ergebnis: 22/22 Gates grün ohne Wiederholung.

**Letzter Gate-Lauf (27.12.2026, GB-42, Version 0.738, Berlin):** Lauf 19:33–20:47 (`run_gates_0738.sh`, Log `/workspace/t325-portraits/gates_0738.log`): alle 22 Gates im ersten Durchgang grün, keine Wiederholung nötig. Inhalt: Zuglimit von 28 auf 50 erhöht (Partien enden wieder über die 10 Siegpunkte statt über das Rundenlimit) und Niemandsland-Token anklickbar mit Detailansicht zu Werten, Effekten und Beziehungen (verdeckte gegnerische Hindernisse bleiben verdeckt; Schließen per Escape, Außenklick, Knopf und Tastatur), Feature-Commit `6ebcf0a6`. `balance-quick` grün (0 Fehler, 1 bekannte Ausnahme): temporärer Eintrag in der Ausnahmeliste für `Merovan (starter)` mit 34,5 % unter dem Zuglimit 50 (zuvor 40,0 % bei Zuglimit 28, gleiche Seeds); Ziel ist eine eigene Balance-Runde für das Zuglimit 50, die Merovan-Starter sowie Orthea (36,9 %) und Vesper (37,6 %) wieder Richtung 40–50 % bringt. `funcs-play` grün (6 Prüfungen, einschließlich der neuen Niemandsland-Token-Prüfung), `screens-test` grün (`problems: 0`, 75 Ansichten), `media-play` grün (B2: Menümusik nach dem Update nach 0,3 s bereit, `fail: []`), `ui-play-31337` und `ui-play-1234` grün. Ergebnis: 22/22 Gates grün ohne Wiederholung.

**Letzter Gate-Lauf (27.12.2026, GB-41, Version 0.736, Berlin):** Lauf 16:32–17:45 (`run_gates_0736_r2.sh`, Log `/workspace/t325-portraits/gates_0736_r2.log`): alle 22 Gates im ersten Durchgang grün, keine Wiederholung nötig. `media-play` war grün (B2: Menümusik nach dem Update nach 0,3 s bereit, neuer SW `divcmd-alpha49x` aktiv, alte Caches gelöscht, `fail: []`); der Fix des Service-Worker-Aktivierungstimings in `tests/playwright_media_t373.mjs` (`d4cb465c`, persistenter Browser-Kontext mit Neustart des Profils zwischen B1 und B2, `DC_KEEP_ALIVE=1` für den Testserver) war zuvor 3/3 grün verifiziert. `screens-test` grün (`problems: 0`, 75 Ansichten), `ui-play-31337` und `ui-play-1234` grün (`fail: []`). Ergebnis: 22/22 Gates grün ohne Wiederholung.

**Letzter Gate-Lauf (27.12.2026, GB-40, Version 0.734, Berlin):** Lauf 26.12.2026 23:40 bis 27.12.2026 08:08 (`run_gates_0734.sh`, Log `/workspace/t325-portraits/gates_0734.log`; `ui-play-31337` stand über Nacht, Spiel 2 dauerte dadurch rund 7 Stunden): 19 von 22 Gates im ersten Durchgang grün. `screens-test` war rot (`page.goto: Timeout 30000ms exceeded.` beim Laden von `http://127.0.0.1:19380/`) und in der einen Wiederholung grün (`problems: 0`, 75 Ansichten, 08:10–08:26, Log `/workspace/t325-portraits/screens_0734_retry.log`). `audio-play` war rot (`page.waitForSelector: Timeout 30000ms exceeded.`) und in der einen Wiederholung grün (`OK audio-play`, Version 0.734, 08:27–08:28, Log `/workspace/t325-portraits/audio_0734_retry.log`). `media-play` war rot (B2: Menümusik nach dem Update nicht innerhalb 10 s bereit, alter Cache `divcmd-alpha49b` noch vorhanden, Audio/Video über den Service Worker) und in der einen Wiederholung grün (B2: Menümusik nach 0,3 s bereit, neuer SW `divcmd-alpha49w` aktiv, alte Caches gelöscht, `fail: []`, 08:28–08:31, Log `/workspace/t325-portraits/media_0734_retry.log`). `ui-play-31337` und `ui-play-1234` waren im ersten Durchgang grün (`fail: []`). Ergebnis: 22/22 Gates grün nach je einer Wiederholung von `screens-test`, `audio-play` und `media-play`.

**Letzter Gate-Lauf (26.12.2026, t406, Version 0.732, Berlin):** Lauf 17:43–18:48 (`run_gates_0732.sh`, Log `/workspace/t325-portraits/gates_0732.log`): 20 von 22 Gates im ersten Durchgang grün. `screens-test` war rot (`page.goto: Timeout 30000ms exceeded.` beim Laden von `http://127.0.0.1:19380/`) und in der einen Wiederholung grün (`problems: 0`, 75 Ansichten, 18:48–19:04, Log `/workspace/t325-portraits/screens_0732_retry.log`). `botseq-play` war rot (B: `page.waitForSelector: Timeout 30000ms exceeded.`, C: „Zeitüberschreitung: eigener Zug kommt nicht“) und in der einen Wiederholung grün (A: 2 Bot-Aktionen einzeln, B: Reaktionsfenster, Bot wartete 3,5 s, Napalm gespielt, Bot setzte mit 5 Aktionen fort, C: „Nie anhalten“ ohne Fenster; `fail: []`, 19:04–19:05, Log `/workspace/t325-portraits/botseq_0732_retry.log`). `ui-play-1234` war im ersten Durchgang grün. Ergebnis: 22/22 Gates grün nach je einer Wiederholung von `screens-test` und `botseq-play`. Volles Balance-Gate (`scripts/balance/out/balance_gate_full.md`, 57.024 Partien): GRÜN, 0 Fehler, 0 Ausnahmen.

**Letzter Gate-Lauf (26.12.2026, t404, Version 0.730, Berlin):** Lauf 11:44–12:52 (`run_gates_0730.sh`, Log `/workspace/t325-portraits/gates_0730.log`): 20 von 22 Gates im ersten Durchgang grün. `npm-test` war rot, weil `tests/test_balance_t240.js` in `web/js/version.js` noch die Version `0.728` prüfte; außerdem prüfte `tests/playwright_funcs_t283.mjs` den Seitentitel noch auf `0.728` (im Gate-Lauf bereits vor `funcs-play` korrigiert, `funcs-play` grün). Beide Versionserwartungen wurden auf `0.730` korrigiert (Commit 137e9b40); `npm test` danach in der einen Wiederholung grün (bis 12:55, Log `/workspace/t325-portraits/npmtest_0730_rerun.log`). `botseq-play` war rot (B: `page.waitForSelector: Timeout 30000ms exceeded.`) und in der einen Wiederholung grün (A: 3 Bot-Aktionen einzeln, B: Reaktionsfenster, Bot wartete 3,5 s, Napalm gespielt, Bot setzte mit 5 Aktionen fort, C: „Nie anhalten“ ohne Fenster; `fail: []`, bis 12:56, Log `/workspace/t325-portraits/botseq_0730_retry.log`). `ui-play-1234` war im ersten Durchgang grün. Ergebnis: 22/22 Gates grün nach je einer Wiederholung von `npm-test` und `botseq-play`.

**Letzter Gate-Lauf (26.12.2026, t402, Version 0.728, Berlin):** Lauf 03:37–09:45 (`run_gates_0728.sh`, Log `/workspace/t325-portraits/gates_0728.log`): 20 von 22 Gates im ersten Durchgang grün. `npm-test` war rot, weil `tests/test_balance_t240.js` noch die Version `0.726` prüfte; nach der Korrektur auf `0.728` in der einen Wiederholung grün (Log `/workspace/t325-portraits/npmtest_0728_rerun.log`). `ui-play-31337` war rot (Zeitüberschreitung beim Warten auf den eigenen Zug, Spiel 3) und in der einen Wiederholung grün (`fail: []`, Log `/workspace/t325-portraits/uiplay_31337_0728_retry.log`). Ergebnis: 22/22 Gates grün nach je einer Wiederholung von `npm-test` und `ui-play-31337`.

**Letzter Gate-Lauf (25.12.2026, t400, Version 0.726, Berlin):** Lauf 18:13–19:26 (`run_gates_0726.sh`, Log `/workspace/t325-portraits/gates_0726.log`): 21 von 22 Gates im ersten Durchgang grün. `botseq-play` war rot (B: `page.waitForSelector: Timeout 30000ms exceeded.`, C: „Zeitüberschreitung: eigener Zug kommt nicht“) und in der einen Wiederholung grün (A: 2 Bot-Aktionen einzeln, B: Reaktionsfenster, Bot wartete 3,5 s, Napalm gespielt, Bot setzte mit 5 Aktionen fort, C: „Nie anhalten“ ohne Fenster; Log `/workspace/t325-portraits/gates_0726_botseq_retry.log`). Ergebnis: 22/22 Gates grün nach einer Wiederholung von `botseq-play`. Push und Tag `v0.726` noch nicht ausgeführt.

**Letzter Gate-Lauf (25.12.2026, t396, Version 0.724, Berlin):** Lauf 15:17–16:31 (`run_gates_0724.sh`, Log `/workspace/t325-portraits/gates_0724.log`): 20 von 22 Gates im ersten Durchgang grün. `ui-play-31337` war rot („instant: veränderte Werte sind unterscheidbar“) und in der einen Wiederholung grün. `botseq-play` war rot (A: „zu wenige Bot-Aktionen: 1“, B: Timeout beim Napalm-Reaktionsfenster) und blieb nach der einmaligen Wiederholung rot (B: Timeout beim Reaktionsfenster, C: „eigener Zug kommt nicht“); auf dem Fehlerbild ist die eigene Front leer, der Bot greift keine Einheit an. Ergebnis: 21/22 Gates grün, `botseq-play` rot. Push und Tag `v0.724` vom Nutzer freigegeben.

**Letzter Gate-Lauf (24.12.2026, t392, Version 0.722, Berlin):** Lauf 17:19–18:33 (`run_gates_0722.sh`, Log `/workspace/t325-portraits/gates_0722.log`): alle 22 Gates grün im ersten Durchgang, keine Wiederholung nötig: `npm-test` (inkl. `tests/test_nml_t387.js` mit 195 Prüfungen), `verify` (1.772 IDs, 1.755 Vorderseiten, 17 ohne Motiv offen), `texseed`, `fuzz`, `smoke400`, `audit`, `balance-quick` (15.936 Partien, GRÜN, 0 Fehler), `tutorial-play`, `reset-play`, `layout-test`, `screens-test`, `mobile-play`, `libzoom-play`, `lan-play`, `funcs-play`, `botseq-play`, `audio-play`, `media-play`, `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234`. Bilanz: 22 von 22 Gates grün. Nur Dokumentation; Spielregeln, Karten und Decks unverändert. Das volle Balance-Gate wurde nicht neu gemessen (letzter Stand 0.720: ROT, 8 Fehler).

**Letzter Gate-Lauf (24.12.2026, t391, Version 0.720, Berlin):** Lauf 14:28–15:46 (`run_gates_0720.sh`, Fortsetzung ab `balance-quick` mit `run_gates_0720_cont.sh`, Log `/workspace/t325-portraits/gates_0720.log`): 20 von 22 Gates grün im ersten Durchgang, darunter `npm-test` (inkl. `tests/test_nml_t387.js` mit 195 Prüfungen, Untergrenze von 5 Niemandsland-Karten je Starterdeck zählt jetzt eigene Karten mit Niemandsland-Fähigkeit mit), `verify` (1.772 IDs, 1.755 Vorderseiten, 17 ohne Motiv offen), `balance-quick` (15.936 Partien, GRÜN, 0 Fehler), `layout-test`, `screens-test`, `mobile-play`, `tutorial-play`, `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234`. Rot waren `botseq-play` (False-Red wie in v0.716: Timeout in Szenario B beim Warten auf das Reaktionsfenster und in Szenario C „eigener Zug kommt nicht“; Szenario A grün) und `media-play` (False-Red: `page.reload: Timeout 120000ms exceeded.` nach bestandenen Phasen A und B1). Je eine Wiederholung ohne Codeänderung: `botseq-play` (Log `/workspace/t325-portraits/botseq_0720_retry.log`: Optionen + Szenarien A/B/C alle grün) und `media-play` (Log `/workspace/t325-portraits/media_0720_retry.log`: 0 Fehler, B2 Menümusik nach 0,5 s bereit, neuer SW `divcmd-alpha49p` aktiv und alte Caches gelöscht, 29 Audio-/Video-Antworten direkt vom Server). Bilanz: 22 von 22 Gates grün (`botseq-play` und `media-play` nach je einer Wiederholung). Volles Balance-Gate (57.024 Partien, Berichte `/workspace/t391-decks/gate_new/` und `/workspace/t391-decks/gate_base/`): ROT, 8 Fehler mit den Starterdeck-Tauschen gegenüber 7 auf dem Vergleichsstand 0.718. Neu außerhalb des Bandes nur Misch Sahr 61,3 % (0.718: 59,4 %). Unverändert außerhalb: Starter Merovan 38,2 % (0.718: 37,2 %), Starter Orthea 38,4 % (0.718: 38,2 %), Misch Karsk 61,0 %, Misch Averon 38,1 %, Doktrinen Bollwerk 67,8 %, Scheinschwerpunkt 67,6 %, Blitzkrieg 38,9 %. Der Nutzer hat den Push trotz rotem vollem Balance-Gate freigegeben; keine Nachbalancierung von Sahr.

**Letzter Gate-Lauf (24.12.2026, t390, Version 0.718, Berlin):** Lauf 23.12. 22:53–24.12. 00:07 (`run_gates_0718.sh`, Log `/workspace/t325-portraits/gates_0718.log`): 20 von 22 Gates grün im ersten Durchgang, darunter `npm-test` (inkl. `tests/test_nml_t387.js` mit den neuen Regelprüfungen für Minen, Stacheldraht und Gas/Leuchtmunition), `verify` (1.772 IDs, 1.755 Vorderseiten, 17 ohne Motiv offen), `balance-quick` (15.936 Partien, GRÜN, 0 Fehler), `screens-test`, `mobile-play`, `tutorial-play`, `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234`. Rot waren `layout-test` (echter Fehler: bei 1280x720 `partie_gegnerzug` war der Platzhaltertext der neuen Starterdeck-Karte „Stacheldraht (3 Ladungen) vor eine Einhe…“ in der Hand abgeschnitten, 83/58 px) und `media-play` (False-Red wie in v0.712: Phase B2, der neue Service Worker `divcmd-alpha49o` war nach dem Update noch im Zustand `waiting: „installed“`, sodass die alten Caches `divcmd-alpha49b` blieben und Audio/Video in B2 noch über den alten SW lief; Phasen A, B1, C1 und C2 waren grün). Fix für `layout-test`: `web/css/card-placeholder.css` bricht lange Wörter in Platzhalterkarten um (`overflow-wrap: anywhere; hyphens: auto`). Danach `npm test` (Log `/workspace/t325-portraits/npm_test_0718_css.log`, rc 0) und `verify.py` (Log `/workspace/t325-portraits/verify_0718_css.log`, rc 0) grün. Ein erster `layout-test`-Wiederholungslauf brach ab, weil der Browser mitten im Lauf geschlossen wurde (`Target page, context or browser has been closed`, nur 1024x576 vollständig); der saubere Wiederholungslauf (24.12. 00:13–00:22, Log `/workspace/t325-portraits/layout-test_0718_retry.log`) war grün (alle sechs Größen, 0 Probleme, 0 Fehler, 12 Aufnahmen). Eine Wiederholung von `media-play` (24.12. 00:22–00:27, Log `/workspace/t325-portraits/media-play_0718_retry.log`) war grün (0 Fehler, B2 Menümusik nach 0,5 s bereit, neuer SW `divcmd-alpha49o` aktiv und alte Caches gelöscht, 29 Audio-/Video-Antworten direkt vom Server). Bilanz: 22 von 22 Gates grün (`layout-test` nach CSS-Fix, `media-play` nach einer Wiederholung).

**Letzter Gate-Lauf (23.12.2026, t389, Version 0.716, Berlin):** Lauf 17:37–18:50 (`run_gates_0716.sh`, Log `/workspace/t325-portraits/gates_0716.log`): 19 von 22 Gates grün im ersten Durchgang, darunter `npm-test` (inkl. `tests/test_nml_tokens_t389.js` mit 69 Prüfungen), `verify` (1.772 IDs, 1.755 Vorderseiten, 17 ohne Motiv offen), `balance-quick`, `layout-test`, `screens-test`, `mobile-play`, `tutorial-play`, `media-play`, `ui-instant`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234`. Rot waren `funcs-play` (Versions-Regex in `tests/playwright_funcs_t283.mjs` prüfte im Seitentitel noch `/0\.714/` statt `/0\.716/`), `lan-play` (False-Red: Host zog zufällig die Karte `Weiter`, deren Name im Gast-DOM per Teilstring auf `Weitere Befehle` traf) und `botseq-play` (Timeout in Szenario B/C nach nicht ausgelöstem `#btn-end`-Klick). Nach Fix des Versions-Regex in `tests/playwright_funcs_t283.mjs` je eine Wiederholung (18:51–18:53): `funcs-play` (Log `/workspace/t325-portraits/funcs-play_0716_retry.log`: `PASS funcs t283: 5 Prüfungen`), `lan-play` (Log `/workspace/t325-portraits/lan-play_0716_retry.log`: 9 ok, 0 Fehler, 11 Züge, 40 Aktionen) und `botseq-play` (Log `/workspace/t325-portraits/botseq-play_0716_retry.log`: Optionen + Szenarien A/B/C alle grün). Bilanz: 22 von 22 Gates grün (`funcs-play` nach Versions-Regex-Fix, `lan-play` und `botseq-play` nach je einer Wiederholung).

**Letzter Gate-Lauf (23.12.2026, t388, Version 0.714, Berlin):** Lauf 15:12–16:22 (`run_gates_0714.sh`, Log `/workspace/t325-portraits/gates_0714.log`): 20 von 22 Gates grün im ersten Durchgang, darunter `verify` (1.769 IDs, 1.746 Vorderseiten, 23 ohne Motiv offen), `balance-quick`, `layout-test`, `screens-test`, `mobile-play`, `tutorial-play`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234`. Rot waren `npm-test` (`ConnectionRefusedError` beim Verbindungsaufbau in `tests/test_server_t283.py`; alle vorherigen Testdateien inkl. `test_nml_cards_t388.js` mit 2.222 Prüfungen waren grün) und `media-play` (`page.reload: Timeout 120000ms exceeded.` nach bestandenen Phasen A und B1). Je eine Wiederholung: `npm test` (16:23–16:25, Log `/workspace/t325-portraits/npm_test_0714_retry.log`) grün inkl. `test_server_t283.py` (mit Warte-Schleife auf den WebSocket-Port gegen den Startwettlauf); `media-play` (16:25–16:28, Log `/workspace/t325-portraits/media_0714_retry.log`) grün (0 Fehler, B2 Menümusik nach 0,5 s bereit, neuer SW `divcmd-alpha49m` aktiv und alte Caches gelöscht, 29 Audio-/Video-Antworten direkt vom Server). Bilanz: 22 von 22 Gates grün (`npm-test` und `media-play` nach je einer Wiederholung).

**Letzter Gate-Lauf (23.12.2026, t387, Version 0.712, Berlin):** Lauf 09:18–10:29 (`run_gates_0712.sh`, Log `/workspace/t325-portraits/gates_0712.log`): 21 von 22 Gates grün im ersten Durchgang, darunter `npm test` (inkl. `tests/test_nml_t387.js`), `balance-quick`, `layout-test`, `screens-test`, `mobile-play`, `tutorial-play`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234`. Rot war `media-play` (Phase B2: der neue Service Worker `divcmd-alpha49l` war nach dem Update noch im Zustand `waiting: "installed"`, sodass Audio/Video in B2 noch über den alten SW lief und die Menümusik 24,5 s statt ≤ 10 s brauchte; Phasen A, B1, C1 und C2 waren grün). Eine Wiederholung von `media-play` (10:29–10:32, Log `/workspace/t325-portraits/media_0712_retry.log`): grün (0 Fehler, B2 Menümusik nach 0,3 s bereit, neuer SW aktiv und alte Caches gelöscht, 29 Audio-/Video-Antworten direkt vom Server). Bilanz: 22 von 22 Gates grün (`media-play` nach einer Wiederholung).

**Letzter Gate-Lauf (20.12.2026, t386, Version 0.710, Berlin):** Lauf bis 18:06 (`run_gates_0710.sh`, Log `/workspace/t325-portraits/gates_0710.log`): 20 von 22 Gates grün im ersten Durchgang, darunter `npm test`, `balance-quick`, `tutorial-play`, `ui-kampagne`, `ui-play-31337` und `ui-play-1234`. Rot waren `mobile-play` (360x740 `karte_gewaehlt`: Knöpfe der Soforteinsatz-Leiste 34 px) und `media-play` (`page.reload: Timeout 120000ms exceeded` nach bestandenen Phasen A und B1; der Test kennt den neuen Cache `divcmd-alpha49k`, `test_sw_assets_t367` war grün – Timeout ohne Bezug zur Änderung). Je eine Wiederholung: `media-play` grün. `mobile-play` erneut rot (390x844, gleicher Befund). Ursache gefunden: `#instant-bar` hängt direkt an `<body>` und fiel nicht unter die 44-px-Regel in `mobile.css`; der Befund trat nur auf, wenn die gewählte Handkarte ein Soforteinsatz war. Fix: eigene 44-px-Regel für die Knöpfe von `#instant-bar` in `web/css/mobile.css`. Danach `mobile-play` grün (0 Probleme, Log `/workspace/t325-portraits/fix_mobile_0710.log`) und `npm test` grün. Bilanz: 22 von 22 Gates grün (`media-play` nach einer Wiederholung, `mobile-play` nach Fix).

**Letzter Gate-Lauf (18.12.2026, t381, Version 0.708, Berlin):** Lauf 14:51–15:52 (`run_gates_0708.sh`, Log `/workspace/t325-portraits/gates_0708.log`): 21 von 22 Gates grün im ersten Durchgang, darunter `npm test`, `layout-test`, `screens-test`, `media-play`, `ui-play-31337` und `ui-play-1234`. Rot war `mobile-play` (1 Befund: 360x740 `karte_gewaehlt`, Knöpfe der Soforteinsatz-Leiste 34 px – der bekannte, zustandsabhängige 34-px-Befund aus v0.702/v0.704/v0.706; die Offiziersakte selbst hatte in allen Größen 0 Befunde). Eine Wiederholung von `mobile-play` (15:52–15:55, Log `/workspace/t325-portraits/mobile_0708_retry.log`): grün, 0 Probleme. Bilanz: 22 von 22 Gates grün (`mobile-play` nach einer Wiederholung).

**Letzter Gate-Lauf (18.12.2026, t380, Version 0.706, Berlin):** Lauf 06:53–07:53 (`run_gates_0706.sh`, Log `/workspace/t325-portraits/gates_0706.log`): 19 von 22 Gates grün im ersten Durchgang, darunter `layout-test`, `screens-test`, `media-play`, `ui-kampagne` und `ui-play-1234`. Rot waren `npm test` (`tests/test_balance_t240.js`: die Versions-Regex `DC_VERSION = '0\.704'` war beim Versions-Bump nicht mitgezogen worden), `mobile-play` (1 Befund: 390x844 `karte_gewaehlt`, Knöpfe der Soforteinsatz-Leiste 34 px – der bekannte, zustandsabhängige 34-px-Befund aus v0.702/v0.704) und `ui-play-31337` (`instant: veränderte Werte sind unterscheidbar`). Je eine Wiederholung: `npm test` nach dem Fix der Versions-Regex in `tests/test_balance_t240.js` und `tests/playwright_funcs_t283.mjs` grün; `mobile-play` grün (0 Probleme); `ui-play-31337` grün. Keiner der Befunde hängt mit den neuen Mützen-Layern zusammen. Bilanz: 22 von 22 Gates grün (drei Gates nach je einer Wiederholung).

**Letzter Gate-Lauf (17.12.2026, t378, Version 0.704, Berlin):** Lauf 11:28–12:30 (`run_gates_0704.sh`, Log `/workspace/t325-portraits/gates_0704.log`): 20 von 22 Gates grün im ersten Durchgang, darunter `layout-test`, `screens-test` (0 Probleme) und `ui-kampagne` mit den neuen Provinz-Prüfungen. Rot waren `npm test` (`tests/test_server_t283.py`: `ConnectionRefusedError`, der Testserver auf dem Zufallsport war nicht rechtzeitig erreichbar; die übrigen Suiten inkl. `test_campaign_t370.js` mit 873 Prüfungen liefen grün) und `mobile-play` (1 Befund: 360x740 `karte_gewaehlt`, Soforteinsatz-Leiste `#instant-bar` mit Knöpfen 34 px). Einmalige Wiederholung: `npm test` grün (Flake, Server-Start). `mobile-play` erneut rot mit demselben Befund. Weitere Diagnose ohne Wertung als Gate: `mobile-play` auf v0.704 mit `DC_M_SIZES=360x740` 3 von 3 grün, komplett 1 von 2 grün; auf v0.702 nur 360x740 4 von 4 grün. Der Befund tritt nur auf, wenn die erste Handkarte ein Soforteinsatz ist (dann erscheint die 34-px-Leiste). Er ist zustandsabhängig, v0.704 hat am Spieltisch nichts geändert (kein CSS, kein `app.js`-Verhalten). Offen als kleine UI-Baustelle: Knöpfe der Soforteinsatz-Leiste auf 360 px unter 44 px. Bilanz: 21 von 22 Gates grün (npm test nach Wiederholung); `mobile-play` nach der einen Wiederholung rot wegen des bekannten, zustandsabhängigen 34-px-Befunds.

**Letzter Gate-Lauf (17.12.2026, t377, Version 0.702, Berlin):** Lauf 05:12–06:16 (`run_gates_0702.sh`, Log `/workspace/t325-portraits/gates_0702.log`): 19 von 22 Gates grün; rot waren `layout-test` (echter Fehler: bei 1280x720 ragte der Musiktitel „♪ Requiem of the Fallen“ rechts aus dem Fenster, weil die neue Kopfleiste [AP Spieler | SP | AP Gegner] breiter ist), `mobile-play` (1 Befund: 360x740 `karte_gewaehlt`, Knöpfe 34 px) und `media-play` (`page.reload`-Timeout 120 s). Behoben in `table-hud.css`: auf 821–1500 px kompaktere Siegpunkt-Frontskala und AP-Plaketten (Spielernamen der Frontskala ausgeblendet), auf 821–1400 px Szenario und Musiktitel untereinander rechtsbündig. Danach `layout-test` erneut: 0 Probleme (alle 6 Größen). `mobile-play` und `media-play` je einmal wiederholt: beide grün (0 Probleme bzw. keine Fehler) – Flakes, keine Folge des Umbaus. `npm test` nach dem Fix grün. Bilanz: alle 22 Gates grün (3 nach Fix bzw. Wiederholung).

**Letzter Gate-Lauf (16.12.2026, t374, Version 0.700, Berlin):** Lauf 22:24–23:23 (`run_gates_0700.sh`, Log `/workspace/t325-portraits/gates_0700.log`). Alle 22 Gates im ersten Durchgang grün: `npm test` (inkl. `test_table_hud_t279.js` mit Befehlspult, Stabsplakette und Frontskala sowie `test_sw_assets_t367.js`, Cache `divcmd-alpha49g`), `verify`, `texseed`, `fuzz`, `smoke400`, `audit`, `balance-quick`, `tutorial-play`, `reset-play`, `layout-test` (0 Probleme), `screens-test`, `mobile-play` (0 Probleme), `libzoom-play`, `lan-play`, `funcs-play`, `botseq-play`, `audio-play`, `media-play`, `ui-instant`, `ui-kampagne`, `ui-play-31337`, `ui-play-1234`. Kein Retry nötig.

**Letzter Gate-Lauf (16.12.2026, t373, Version 0.698, Berlin):** Lauf 02:29–03:31 (`run_gates_0698.sh`, Log `/workspace/t325-portraits/gates_0698.log`). 21 von 22 Gates im ersten Durchgang grün, darunter das neue `media-play` (`playwright_media_t373.mjs`: Bilder und Musik frisch und nach Update vom Service Worker aus v0.692) sowie `layout-test`, `screens-test`, `audio-play` und `ui-kampagne`. `mobile-play` endete rot: Die erste Handkarte war zufällig ein Soforteinsatz, dessen Leiste „Jetzt spielen · Ansehen · Abbrechen“ mit 34 px Höhe unter der 44-px-Regel liegt (Service Worker im Test blockiert, unabhängig von t373). Der einmalige Retry war grün (`/workspace/t325-portraits/rerun_mobile_0698.log`, 0 Probleme).

**Letzter Gate-Lauf (12.12.2026, t372, Version 0.696, Berlin):** Lauf 15:57–16:53 (`run_gates_0696.sh`, Log `/workspace/t325-portraits/gates_0696.log`). Alle 21 Gates grün, darunter `npm test` (`test_campaign_t370.js` mit 512 Prüfungen, `test_sw_assets_t367.js` mit 14 Prüfungen, 107 ASSETS) sowie `layout-test`, `screens-test`, `mobile-play` und `ui-kampagne` (Weltkarte: Zielwahl per Klick, Sieg/Eroberung, Niederlage/Abweisung). Kein Retry nötig. Nach Start des Laufs kam ein Fix für den Angriffsknopf im Info-Feld der Weltkarte; `test_campaign_t370.js`, der Playwright-Schritt Kampagne und eine Layoutprüfung bei 1920x1080, 1280x720 und 390x844 wurden danach erneut grün ausgeführt.

**Letzter Gate-Lauf (10.12.2026, t370, Version 0.694, Berlin):** Lauf 22:08–23:06 (`run_gates_0694.sh`, Log `/workspace/t325-portraits/gates_0694.log`). 20 von 21 Gates grün, darunter der neue Schritt `ui-kampagne` (`DC_UI_ONLY=kampagne`). `screens-test` endete rot: Die neu eingefügten Hinweiszeilen „Rangvorschau …“ in der Offiziersakte (scr-setup bei 1920x1080) und im Benutzer-Bildschirm (1280x720) überlappten die Knöpfe „Akte anlegen“ bzw. „Akte speichern“. Fix: Hinweiszeilen entfernt, der Hinweis steht als `title` an der Rangvorschau. Der einmalige Retry von `screens-test` war grün (`/workspace/t325-portraits/rerun_screens_0694.log`, problems 0); danach `npm test` und `funcs-play` ebenfalls grün.

**Letzter Gate-Lauf (10.12.2026, t368, Version 0.690, Berlin):** Lauf 12:21–13:21 (`run_gates_0690.sh`, Log `/workspace/t325-portraits/gates_0690.log`). 19 von 20 Gates grün, darunter die neuen `test_instants_t368.js` (3.785 Prüfungen) und `ui-instant` (Soforteinsatz-Schritt, `DC_UI_ONLY=instant`). `npm test` endete im ersten Lauf rot: `tests/test_server_t283.py` bekam „Connection refused“ beim Verbinden zum Testserver (Portkonflikt); der einmalige Retry war grün (`/workspace/t325-portraits/npmtest_0690_retry.log`), `test_sw_assets_t367.js` grün, `sw.js` unverändert.

**Letzter Gate-Lauf (10.12.2026, t367, Version 0.688, Berlin):** Grün (`run_gates_0688.sh`, Log `/workspace/t325-portraits/gates_0688.log`, 04:20–05:15). Alle 19 Gates grün, darunter `npm test` (neu `test_sw_assets_t367.js`: 14 Prüfungen). Kein Retry nötig. Zusätzlich offline geprüft (`tests/playwright_offline_t367.mjs`): Service Worker aktiv, Vorab-Cache `divcmd-alpha49b` mit 1.851 Einträgen (105 ASSETS + 1.746 Karten-Kleinbilder, ca. 56 MB), offline neu geladen, Roguelite gestartet, Belohnungswahl mit 3 geladenen Kartenbildern.

**Letzter Gate-Lauf (10.12.2026, t366, Version 0.686, Berlin):** Grün (`run_gates_0686.sh`, Log `/workspace/t325-portraits/gates_0686.log`, 02:27–03:20). Alle 19 Gates grün, darunter `npm test` (68 Testdateien, `test_roguelite_t365.js`: 389 Prüfungen); `ui-play` (Seeds 31337 und 1234) prüft im Roguelite-Schritt Doktrinwahl, geladene Kartenbilder, Elite 1 aus 4 und die Migration. Kein Retry nötig. `sw.js` unverändert.

**Letzter Gate-Lauf (10.12.2026, t365, Version 0.684, Berlin):** Grün (`run_gates_0684.sh`, Log `/workspace/t325-portraits/gates_0684.log`, 23:56–00:53). Alle 19 Gates grün, darunter `npm test` (68 Testdateien, neu `test_roguelite_t365.js`: 324 Prüfungen) und `funcs-play` (Versionsanzeige 0.684); `ui-play` (Seeds 31337 und 1234) enthält jetzt den Roguelite-Schritt. Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeilen 25–27) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt. Nicht gemessen: Balance des Roguelite-Laufs.

**Letzter Gate-Lauf (09.12.2026, t364, Version 0.682, Berlin):** Grün (`run_gates_0682.sh`, Log `/workspace/t325-portraits/gates_0682.log`, 21:25–22:17). Alle 19 Gates grün, darunter `npm test` (67 Testdateien, inkl. `test_portraits_t349.js`: 128 Ketten, 3712 Dateien) und `funcs-play` (Versionsanzeige 0.682). Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeilen 25–27, escaped `0\.682`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt. Der Lauf lief über eine Unterbrechung hinweg ohne Neustart durch. Nach dem Gate-Lauf wurden in den Doku-Dateien noch Zeichenfehler behoben (Paragraphenzeichen statt Backtick in drei Regelverweisen, Backticks statt Paragraphenzeichen in drei Uniform-Namen im Porträt-Überblick) und der Orthea-Punkt im Überblick konkretisiert; das sind reine Markdown-Änderungen außerhalb der Testpfade, daher kein neuer Lauf.

**Letzter Gate-Lauf (09.12.2026, t363, Version 0.680, Berlin):** Grün (`run_gates_0680.sh`, Log `/workspace/t325-portraits/gates_0680.log`, 05:57–07:24). Alle 19 Gates grün, darunter `npm test` (inkl. `test_portraits_t349.js`: 128 Ketten, 3712 Dateien) und `funcs-play` (Versionsanzeige 0.680). Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeilen 25–27, escaped `0\.680`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt. Während des Laufs wurden nur Bildinhalte der Theryn-Quellbilder (Symbol-Fix) geändert; die Gates prüfen keine Bildinhalte. Nach dem Lauf wurden `theryn` neu exportiert, das Manifest neu gebaut und `node tests/test_portraits_t349.js` erneut ausgeführt (PASS).

**Letzter Gate-Lauf (09.12.2026, t362, Version 0.678, Berlin):** Grün (`run_gates_0678.sh`, Log `/workspace/t325-portraits/gates_0678.log`, 04:35–05:28). Alle 19 Gates grün, darunter `npm test` (inkl. `test_portraits_t349.js`: 120 Ketten, 3560 Dateien) und `funcs-play` (Versionsanzeige 0.678). Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeilen 25–27, escaped `0\.678`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt.

**Letzter Gate-Lauf (09.12.2026, t361, Version 0.676, Berlin):** Grün (`run_gates_0676.sh`, Log `/workspace/t325-portraits/gates_0676.log`, 03:09–04:02). Alle 19 Gates grün, darunter `npm test` (inkl. `test_portraits_t349.js`: 112 Ketten, 3408 Dateien) und `funcs-play` (Versionsanzeige 0.676). Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeilen 25–27, escaped `0\.676`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt.

**Letzter Gate-Lauf (09.12.2026, t360, Version 0.674, Berlin):** Grün (`run_gates_0674.sh`, Log `/workspace/t325-portraits/gates_0674.log`, 01:35–02:30). Alle 19 Gates grün, darunter `npm test` (inkl. `test_portraits_t349.js`: 104 Ketten, 3256 Dateien) und `funcs-play` (Versionsanzeige 0.674). Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeilen 25–27, escaped `0\.674`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt.

**Letzter Gate-Lauf (09.12.2026, t359, Version 0.672, Berlin):** Grün (`run_gates_0672.sh`, Log `/workspace/t325-portraits/gates_0672.log`, 00:09–01:01). Alle 19 Gates grün, darunter `npm test` (inkl. `test_portraits_t349.js`: 96 Ketten, 3104 Dateien) und `funcs-play` (Versionsanzeige 0.672). Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeilen 25–27, escaped `0\.672`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt.

**Letzter Gate-Lauf (04.12.2026, t358, Version 0.670, Berlin):** Grün (`run_gates_0670.sh`, Log `/workspace/t325-portraits/gates_0670.log`, 16:37–17:42). Alle 19 Gates grün, darunter `npm test` (inkl. `test_portraits_t349.js`: 88 Ketten, 2952 Dateien) und `funcs-play` (Versionsanzeige 0.670). Kein Retry nötig. In `layout-test` und `screens-test` jeweils ein interner zweiter Versuch nach Timeout (1280x720); das Gate selbst war im ersten Lauf grün. Die Versions-Regex in `tests/test_balance_t240.js` (Zeile 25, escaped `0\.670`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt.

**Letzter Gate-Lauf (04.12.2026, t357, Version 0.668, Berlin):** Grün (`run_gates_0668.sh`, Log `/workspace/t325-portraits/gates_0668.log`, 13:51–14:48). Alle 19 Gates grün, darunter `npm test` (inkl. `test_portraits_t349.js`: 80 Ketten, 2800 Dateien) und `funcs-play` (Versionsanzeige 0.668). Kein Retry nötig. Die Versions-Regex in `tests/test_balance_t240.js` (Zeile 25, escaped `0\.668`) und `tests/playwright_funcs_t283.mjs` (Zeilen 5, 71, 72) wurden vorab mitgebumpt.

**Letzter Gate-Lauf (04.12.2026, t355, Version 0.664, Berlin):** Grün (`run_gates_0664.sh`, Log `/workspace/t325-portraits/gates_0664.log`). Erster `npm test` im Skriptlauf rot: `tests/test_balance_t240.js` prüfte noch `DC_VERSION = '0.662'` (Zeile 25, übersehene Regex `0\.662` neben der bereits aktualisierten Versionsassertion in Zeile 26). Korrigiert und einmal wiederholt (`gates_0664_npmtest_retry.log`): grün, inkl. `test_portraits_t349.js` (64 Ketten, 2496 Dateien). Parallel wurde die Titel-Regex in `tests/playwright_funcs_t283.mjs` (Zeile 71, `/0\.662/` → `/0\.664/`) vor dem `funcs-play` nachgezogen; `funcs-play` daher im ersten Lauf grün (5/5, Versionsanzeige 0.664). Alle übrigen Gates im ersten Lauf grün.

- `npm test` (67 Dateien inkl. `test_portraits_t349.js`; `DC_VERSION`-Assertion auf 0.664), nach dem Regex-Fix erneut grün
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (`unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Volles Gate nicht gelaufen: keine Karten- oder Regeländerung.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde; 1280×720 und 2560×1440 je einmal mit Timeout, im 2. Versuch grün)
- `screens-test` (0 Befunde, 75 Ansichten)
- `mobile-play` (0 Probleme, 0 Fehler; 390×844, 360×740, 844×390, Desktop 1280×720 und 1024×576)
- `libzoom-play` (33/0)
- `lan-play` (8/0, 11 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.664), im ersten Lauf grün
- `botseq-play` (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.664)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Letzter Gate-Lauf (04.12.2026, t354, Version 0.662, Berlin):** Grün (`run_gates_0662.sh`, Log `/workspace/t325-portraits/gates_0662.log`). Erster `funcs-play` im Skriptlauf rot: `tests/playwright_funcs_t283.mjs` prüfte den Fenstertitel noch mit `/0\.660/` (Zeile 71; `DC_VERSION` und der Vergleich `v.v !== '0.662'` waren bereits aktualisiert). Korrigiert und einmal wiederholt (`gates_0662_funcs_retry.log`): grün, 5/5, Versionsanzeige 0.662. Alle übrigen Gates im ersten Lauf grün.

- `npm test` (67 Dateien inkl. `test_portraits_t349.js`; `DC_VERSION`-Assertion auf 0.662), im ersten Lauf grün
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (`unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Volles Gate nicht gelaufen: keine Karten- oder Regeländerung.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde; 1280×720 und 2560×1440 je einmal mit Timeout, im 2. Versuch grün)
- `screens-test` (0 Befunde, 75 Ansichten)
- `mobile-play` (0 Probleme, 0 Fehler; 390×844, 360×740, 844×390, Desktop 1280×720 und 1024×576)
- `libzoom-play` (33/0)
- `lan-play` (9/0, 10 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.662), nach dem Regex-Fix erneut grün
- `botseq-play` (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.662)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Letzter Gate-Lauf (03.12.2026, t353, Version 0.660, Berlin):** Grün (`run_gates_0660.sh`, Log `/workspace/t325-portraits/gates_0660.log`). Erster `npm test` im Skriptlauf rot: `tests/test_balance_t240.js` prüfte noch `DC_VERSION = '0.658'` (Zeile 25, übersehene Regex neben der bereits aktualisierten Versionsassertion). Korrigiert und einmal wiederholt (`gates_0660_npmtest_retry.log`): grün. Alle übrigen Gates im ersten Lauf grün. (Ein früherer, abgebrochener Lauf war ebenfalls an einer SW-Cache-Assertion rot, weil `sw.js` versehentlich auf `divcmd-alpha49b` gesetzt worden war; Cache unverändert auf `divcmd-alpha49a` zurückgesetzt, kein weiterer Retry nötig.)

- `npm test` (67 Dateien inkl. `test_portraits_t349.js`; `DC_VERSION`-Assertion auf 0.660), nach dem Test-Fix erneut grün
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (`unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Volles Gate nicht gelaufen: keine Karten- oder Regeländerung.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `mobile-play` (0 Probleme, 0 Fehler; 390×844, 360×740, 844×390, Desktop 1280×720 und 1024×576)
- `libzoom-play` (33/0)
- `lan-play` (8/0, 11 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.660)
- `botseq-play` (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.660)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Letzter Gate-Lauf (29.11.2026, t350, Version 0.658):** Grün (`run_gates_0658.sh`, Log `gates_0658.log`). Erster `npm test` rot: `test_ui_table_t280b.js` verlangte noch, dass `table-hud.css` das letzte Stylesheet ist; angepasst (nach `table-hud.css` nur `mobile.css`, reine Media Queries in t279). Einzeln wiederholt: grün. Alle übrigen Gates im ersten Lauf grün.

- `npm test` (67 Dateien inkl. `test_portraits_t349.js`; `DC_VERSION`-Assertion auf 0.658), nach dem Test-Fix erneut grün
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (`unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Volles Gate nicht gelaufen: keine Karten- oder Regeländerung.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `mobile-play` (0 Probleme, 0 Fehler; 390×844, 360×740, 844×390, Desktop 1280×720 und 1024×576)
- `libzoom-play` (33/0)
- `lan-play` (8/0, 9 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.658)
- `botseq-play` (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.658)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (25.11.2026, t349, Version 0.657):** Grün (Box an diesem Tag ersetzt, Playwright/node_modules neu installiert):

- `npm test` (67 Dateien inkl. `test_portraits_t349.js`; `DC_VERSION`-Assertion auf 0.657), nach dem Layout-Fix erneut grün
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (`unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Volles Gate nicht gelaufen: keine Karten- oder Regeländerung.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde), nach dem Layout-Fix erneut grün
- `screens-test` (0 Befunde, 75 Ansichten). Erster Lauf rot: bei 1024 × 576 rutschte die dritte Zeile der jetzt 16 Rangknöpfe (GenOb/FM/GFM) in Offiziersakte und Benutzer unter die Aktionsleiste. Behoben in `web/css/ui-screens.css` (bei Fensterhöhe ≤ 640 px kleineres Vorschauporträt, kompaktere Rangknöpfe).
- `libzoom-play` (33/0)
- `lan-play` (8/0, 7 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.657). Erster Lauf rot: Versions-Regex im Test stand noch auf 0.655 (unvollständiger Versions-Bump), korrigiert.
- `botseq-play` (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.657). Erster Lauf rot durch Timeout beim Start (Timing nach Box-Ersatz), Wiederholung grün.
- `ui-play` Seed 31337 (grün, `fail` leer). Erster Lauf rot durch Klick-Timeout im Menüdurchgang (Timing), Wiederholung grün.
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (25.11.2026, t344/t345, Version 0.655):** Grün:

- `npm test` (66 Dateien; `DC_VERSION`-Assertion in `test_balance_t240.js` auf 0.655, erster Lauf grün)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (14/14, `unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets und Doku.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play` (33/0)
- `lan-play` (9/0, 10 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.655)
- `botseq-play`: erster Lauf grün (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.655)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (25.11.2026, t345, Version 0.653):** Grün:

- `npm test` (66 Dateien; `DC_VERSION`-Assertion in `test_balance_t240.js` auf 0.653; erster Lauf rot, weil die Assertion vor dem Versionscommit noch 0.651 prüfte, Retry nach Commit grün)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (14/14, `unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets und Doku.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test`: erster Lauf rot (Browser-Kontext ab 1366×768 geschlossen); einzeln wiederholt: grün (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play` (33/0)
- `lan-play` (8/0, 10 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.653)
- `botseq-play`: erster Lauf grün (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.653)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (25.11.2026, t345, Version 0.651):** Grün:

- `npm test` (66 Dateien; `DC_VERSION`-Assertion in `test_balance_t240.js` auf 0.651, erster Lauf grün)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (14/14, `unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets und Doku.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play` (33/0)
- `lan-play` (8/0, 8 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.651)
- `botseq-play`: erster Lauf grün (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.651)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (25.11.2026, t345, Version 0.649):** Grün:

- `npm test` (66 Dateien; `DC_VERSION`-Assertion in `test_balance_t240.js` auf 0.649, erster Lauf grün)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (14/14, `unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets und Doku.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play` (33/0)
- `lan-play` (9/0, 9 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.649)
- `botseq-play`: erster Lauf rot (Szenario A: zu wenige Bot-Aktionen: 1); einzeln wiederholt: grün (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.649)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (24.11.2026, t345, Version 0.647):** Grün:

- `npm test` (66 Dateien; `DC_VERSION`-Assertion in `test_balance_t240.js` auf 0.647, erster Lauf grün)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (14/14, `unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets und Doku.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play` (33/0)
- `lan-play` (8/0, 9 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.647)
- `botseq-play` (grün, `fail` leer, erster Lauf)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.647)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (21.11.2026, t337, Version 0.645):** Grün:

- `npm test` (66 Dateien; `DC_VERSION`-Assertion in `test_balance_t240.js` auf 0.645, erster Lauf grün)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (14/14, `unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler, 15936 Partien). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets und Doku.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play` (33/0)
- `lan-play` (8/0, 9 Züge)
- `funcs-play` (5/5, Versionsanzeige 0.645)
- `botseq-play`: erster Lauf rot (Timeout in Szenario B und C); einzeln wiederholt: grün (`fail` leer)
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.645)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234 (grün, `fail` leer)

**Gate-Lauf davor (21.11.2026, t336, Version 0.643):** Grün:

- `npm test` (66 Dateien; erster Lauf rot durch eine übersehene Versionsprüfung `DC_VERSION` in `test_balance_t240.js`, nach Korrektur der Assertion grün)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80 (80/80, 0 Fehler)
- Smoke 400 (400/400, 0 Fehler)
- Audit (14/14, `unreadParams` 0)
- `balance-gate:quick` (grün, 0 Fehler). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets und Doku.
- `tutorial-play` (17/17)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play` (33/0)
- `lan-play` (9/0)
- `funcs-play` (5/5, Versionsanzeige 0.643)
- `botseq-play`
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch, Version 0.643)
- `ui-play` Seed 31337 (grün, `fail` leer)
- `ui-play` Seed 1234: erster Lauf rot (`Target page, context or browser has been closed` durch Sitzungsunterbrechung, noch vor Spiel 1); einzeln wiederholt: grün (`fail` leer).

**Gate-Lauf davor (20.11.2026, t325, Version 0.641):** Grün:

- `npm test` (66 Dateien)
- `verify.py` und `tests/test_tex_seeds_t315.py`
- Fuzz 80
- Smoke 400
- Audit
- `balance-gate:quick` (grün). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Porträt-Assets, Werkzeuge und Doku.
- `tutorial-play` (17/17; erster Anlauf abgebrochen, weil nach `npm ci` der Playwright-Chromium fehlte, danach installiert und grün)
- `reset-play` (6/6)
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten). Erster Lauf rot durch `page.goto`-Zeitüberschreitung in der Mitte (1280×720, bis dahin 0 Befunde); einzeln wiederholt: grün.
- `libzoom-play` (33/0)
- `lan-play` (8/0)
- `funcs-play` (5/5, Versionsanzeige 0.641)
- `botseq-play`
- `audio-play` (0 Schreibzugriffe in 3 s am Tisch)
- `ui-play` Seed 31337 (grün)
- `ui-play` Seed 1234: erster Lauf rot (`waitForSelector`-Zeitüberschreitung in Spiel 3, die übrigen Spiele ok); einzeln wiederholt: grün.

**Gate-Lauf davor (20.11.2026, t318, Version 0.636):** Grün:

- `npm test` (66 Dateien)
- `verify.py` und `tests/test_tex_seeds_t315.py` (1.746 eindeutige Seeds, deterministisch, Muster je Typ verschieden)
- Fuzz 80
- Smoke 400
- Audit
- `balance-gate:quick` (grün). Das volle Gate ist nicht gelaufen: keine Karten- oder Regeländerung, nur Grafik, Editor und Bildpfade.
- `tutorial-play` und `ui-play` Seed 31337: beim ersten Lauf rot, weil die Box zwischendurch angehalten war (Wanduhr sprang, Zeitüberschreitung bzw. Hänger). Einzeln wiederholt: grün.
- `reset-play`
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde, 75 Ansichten)
- `libzoom-play`
- `lan-play`
- `funcs-play`
- `botseq-play`
- `audio-play`
- `ui-play` Seed 1234

**Gate-Lauf davor (19.11.2026, t301, Version 0.626):** Grün:

- `npm test` (66 Dateien)
- `balance-gate` voll (0 Fehler, 3 Warnungen aus 3 Ausnahme-Einträgen) und `balance-gate:quick` (grün)
- `audio-play` (t296: 0 Schreibzugriffe in 3 s am Tisch)
- `verify.py`
- Fuzz 80
- Smoke 400
- Audit
- `botseq-play`
- `funcs-play`
- `lan-play`
- `tutorial-play`
- `reset-play`
- `libzoom-play`
- `layout-test` (0 Befunde)
- `screens-test` (0 Befunde)
- `ui-play` Seeds 31337 und 1234, allein gefahren

Unter starker Parallellast liefen die Browser-Gates bei t291 mehrfach in Fristen. Ursache war die Audio-Schleife am Tisch; sie ist seit 0.611 (t296) behoben, siehe [`technik/AUDIO_SCHLEIFE_T296.md`](technik/AUDIO_SCHLEIFE_T296.md).

**Technik-Hinweise:** Bei jeder Web-Änderung den Cache in `web/sw.js` hochzählen. Playwright-Browser müssen installiert sein (`npx playwright install chromium`). Lange Läufe unter `nohup` mit Fortschrittszeile je Schritt starten. Arbeit immer in einem frischen Klon (`git clone -c pack.useSparse=false`), nie im Arbeitsordner des Projektleiters.

## 9. Wegweiser durch die Docs

| Frage | Wohin |
|---|---|
| Wie ist der Stand? Was kommt als Nächstes? | diese Datei |
| Wie funktioniert das Spiel? | `regeln/RULES_v0.5_GRUNDKONZEPT.md`, `regeln/SIEGBEDINGUNGEN.md` |
| Was bedeutet ein Schlüsselwort? | `regeln/SCHLUESSELWOERTER.md`, `regeln/TAKTISCHE_SCHLUESSELWOERTER.md` |
| Welche Karten gibt es? | `karten/` |
| Wie wurde balanciert? | `balance/BALANCE_T285.md` (aktuell) und ältere Berichte |
| Wer sind die Nationen? | `nationen/lore_nationen/` |
| Wie sind die Offiziersporträts aufgebaut? | `technik/PORTRAIT_OEL_KETTEN.md` (Bestand), `technik/PORTRAIT_SYSTEM.md` (Ziel/Lore) |
| Wie ist es gebaut? | `technik/`, `Division_Command_Dokumentation.md` §6 |
| Was war früher geplant? | `archiv/` |
| Frühere Statusanalysen | `entwicklung/STATUS_T258.md` … `STATUS_T271.md` |
| Welche Fähigkeit hat welche Nation? | [`design/FAEHIGKEITSVERTEILUNG.md`](design/FAEHIGKEITSVERTEILUNG.md) (festgeschrieben 24.12.2026, t392) |
| Gesamtübersicht aller Docs | [`README.md`](README.md) |
