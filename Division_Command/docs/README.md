# Division Command – Dokumentation

Alle Regeln, Lore-Texte, Planungen und technischen Erklärungen zu Division Command an einem Ort. Der Ordner liegt bewusst direkt neben dem Spiel (`Division_Command/`), damit Spiel und Dokumentation zusammen versioniert und ausgeliefert werden. Pfade in Code-Kommentaren und Dokumenten beziehen sich, wenn nicht anders angegeben, auf `Division_Command/`.

## Einstieg: aktueller Stand (current_state.md)

| Dokument | Inhalt |
|---|---|
| [**current_state.md**](current_state.md) | **Lebende Übersicht:** Stand (Version, Tag, Commit), die 15 Vertical Slices VS-01 bis VS-15 mit Status, Gates und offenen Punkten, priorisierte nächste Schritte, „Zuletzt gemacht“ (Bot und manuell) und das Arbeitsverfahren. Wird bei jedem Push gepflegt. Hier beginnen. |
| [ROGUELIKE_KAMPAGNE_PLAN.md](ROGUELIKE_KAMPAGNE_PLAN.md) | Planungsdokument zu Roguelike, Levelsystem/Offiziersakte und Kampagne (Konzept vom 04.12.2026). Der Roguelike-Teil ist durch [design/ROGUELITE_MODUS.md](design/ROGUELITE_MODUS.md) abgelöst (t365); Levelsystem und Kampagne sind nicht implementiert. |
| [design/ROGUELITE_MODUS.md](design/ROGUELITE_MODUS.md) | Roguelite-Modus: Ablauf, Startdeck, Run-Karte, Belohnungen, Deckgröße pro Modus, Speichern, Abgrenzung zur Kampagne, vorläufige Entscheidungen; erste spielbare Version seit 0.684 (t365). |
| [design/KAMPAGNE_MODUS.md](design/KAMPAGNE_MODUS.md) | Kampagnen-Modus: Konzept (t369, 0.692, kein Spielcode) auf dem Roguelite-Kern: Feldzüge, dauerhafter Armeebestand, Freischaltungen (Zweige, Booster, Fähigkeiten, Medaillen, Diplomatie), Rangaufstieg über 16 Stufen mit Porträt, Nationsdaten, Etappen, offene Entscheidungen. |
| [design/FAEHIGKEITSVERTEILUNG.md](design/FAEHIGKEITSVERTEILUNG.md) | Fähigkeitsverteilung auf die Nationen (t392, 0.722): Stufe 1 (Niemandsland-Fähigkeiten der Starterdecks, umgesetzt in 0.720) je Nation und Stufe 2 (taktische Fähigkeiten, geplant, nicht umgesetzt). Festgeschrieben (24.12.2026, t392): später nicht neu verteilen. |

Die Statusanalysen `entwicklung/STATUS_T258.md` bis `STATUS_T271.md` und die Balanceberichte sind historische Momentaufnahmen; sie bleiben unverändert und werden von `current_state.md` verlinkt.

## Gesamtdokumentation

| Dokument | Inhalt |
|---|---|
| [`Division_Command_Dokumentation.md`](Division_Command_Dokumentation.md) | Vollständige Projektdokumentation (Alpha 0.682, Stand Dezember 2026; Abschnitt 7 dort ist eine historische Momentaufnahme). |
| [`Division_Command_Dokumentation.pdf`](Division_Command_Dokumentation.pdf) | PDF-Fassung der Projektdokumentation. |

## Regeln – `regeln/`

| Dokument | Inhalt |
|---|---|
| [SIEGBEDINGUNGEN.md](regeln/SIEGBEDINGUNGEN.md) | Aktive Siegbedingungen im Trophy-Modus und Legacy-Modus `classic`. |
| [REGEL_FREEZE.md](regeln/REGEL_FREEZE.md) | Eingefrorener Regelstand für die Playtests (Phase 0). |
| [MECHANICS_REACTIVE.md](regeln/MECHANICS_REACTIVE.md) | Grundsätze für reaktive Mechaniken, die Karten aufeinander reagieren lassen. |
| [SCHLUESSELWOERTER.md](regeln/SCHLUESSELWOERTER.md) | Alle implementierten Schlüsselwörter mit Regeltext (generiert aus den Spieldaten). |
| [TAKTISCHE_SCHLUESSELWOERTER.md](regeln/TAKTISCHE_SCHLUESSELWOERTER.md) | Taktisches Vokabular aus t203: Abgrenzungen, Quellen, Sonderfälle und Konfliktentscheidungen (generiert). |
| [RULES_v0.5_GRUNDKONZEPT.md](regeln/RULES_v0.5_GRUNDKONZEPT.md) | Ausführliches Arbeitsregelwerk v0.5 mit festen und offenen Regeln. |
| [KARTEN_SONDERFAELLE.md](regeln/KARTEN_SONDERFAELLE.md) | Volltexte zu Flächentexten, die auf der Karte gekürzt sind. |
| [KARTEN_KUERZUNGEN.md](regeln/KARTEN_KUERZUNGEN.md) | Bewusst gestrichene Teilsätze der Prüfung t212 (147 Sätze, 143 Karten). |
| [TEXT_ENGINE_AUDIT_T265.md](regeln/TEXT_ENGINE_AUDIT_T265.md) | Prüfung t265: Kartentext gegen Engine, 10 Abweichungen und 4 widersinnige Texte (in t267 behoben). |
| [KARTEN_T267.md](regeln/KARTEN_T267.md) | Reparatur t267: die 14 Karten wirken wie gedruckt; neue Engine-Regeln (Bonus negieren, eigener Bonus nach Feindziel, Zielbedingungen, Opfern) und Lesarten je Karte. |

## Nationen und Lore – `nationen/`

### Hauptdokumente: Lore je Nation (aktuell)

Die Dateien in [nationen/lore_nationen/](nationen/lore_nationen/) sind die **maßgebliche Lore**. Jede fasst eine Nation zusammen: Philosophie, Kriegsführung, Preis, interne Strömungen, Alltag, Regionen, Städte und Gesellschaft (je ≥1500 Wörter). Sie ersetzen die alte Sammeldatei als erste Anlaufstelle.

| Nation | Hauptdokument | Ergänzend | Älterer Aufsatz |
|---|---|---|---|
| **Steinmark** | [01_Steinmark.md](nationen/lore_nationen/01_Steinmark.md) – Steinmark – Recht | [Kurzprofil](nationen/Steinmark/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/01-steinmark.md) |
| **Eldran** | [02_Eldran.md](nationen/lore_nationen/02_Eldran.md) – Eldran – Krone und Parlament | [Kurzprofil](nationen/Eldran/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/02-eldran.md) |
| **Rothain** | [03_Rothain.md](nationen/lore_nationen/03_Rothain.md) – Rothain – Erbe | [Kurzprofil](nationen/Rothain/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/03-rothain.md) |
| **Averon** | [04_Averon.md](nationen/lore_nationen/04_Averon.md) – Averon – Zeit | [Kurzprofil](nationen/Averon/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/04-averon.md) |
| **Orthea** | [05_Orthea.md](nationen/lore_nationen/05_Orthea.md) – Orthea – Erkenntnis | [Kurzprofil](nationen/Orthea/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/05-orthea.md) |
| **Vesper** | [06_Vesper.md](nationen/lore_nationen/06_Vesper.md) – Vesper – System | [Kurzprofil](nationen/Vesper/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/06-vesper.md) |
| **Karsk** | [07_Karsk.md](nationen/lore_nationen/07_Karsk.md) – Karsk – Körper | [Kurzprofil](nationen/Karsk/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/07-karsk.md) |
| **Caldris** | [08_Caldris.md](nationen/lore_nationen/08_Caldris.md) – Caldris – Fürsorge | [Kurzprofil](nationen/Caldris/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/08-caldris.md) |
| **Theryn** | [09_Theryn.md](nationen/lore_nationen/09_Theryn.md) – Theryn – Glaube | [Kurzprofil](nationen/Theryn/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/09-theryn.md) |
| **Vael** | [10_Vael.md](nationen/lore_nationen/10_Vael.md) – Vael – Geschäft | [Kurzprofil](nationen/Vael/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/10-vael.md) |
| **Sahr** | [11_Sahr.md](nationen/lore_nationen/11_Sahr.md) – Sahr – Fluss | [Kurzprofil](nationen/Sahr/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/11-sahr.md) |
| **Namar** | [12_Namar.md](nationen/lore_nationen/12_Namar.md) – Namar – Häfen | [Kurzprofil](nationen/Namar/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/12-namar.md) |
| **Merovan** | [13_Merovan.md](nationen/lore_nationen/13_Merovan.md) – Merovan – Weg | [Kurzprofil](nationen/Merovan/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/13-merovan.md) |
| **Dargan** | [14_Dargan.md](nationen/lore_nationen/14_Dargan.md) – Dargan – Schuld | [Kurzprofil](nationen/Dargan/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/14-dargan.md) |
| **Lyr** | [15_Lyr.md](nationen/lore_nationen/15_Lyr.md) – Lyr – Eid | [Kurzprofil](nationen/Lyr/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/15-lyr.md) |
| **Ossaria** | [16_Ossaria.md](nationen/lore_nationen/16_Ossaria.md) – Ossaria – Tote | [Kurzprofil](nationen/Ossaria/Kriegsfuehrung.md) | [Aufsatz](nationen/aufsaetze/16-ossaria.md) |

### Übergreifend

| Dokument | Inhalt |
|---|---|
| [TAKTIK_NATIONEN.md](nationen/TAKTIK_NATIONEN.md) | Taktische Lore der Nationen nach den 60er-Nationendecks (Spielbezug). |
| [DOKTRIN_NATIONEN.md](nationen/DOKTRIN_NATIONEN.md) | Doktrinen und ihre Anwendung bei den Nationen. |
| [KRIEGSFUEHRUNG_UND_PHILOSOPHIE.md](nationen/KRIEGSFUEHRUNG_UND_PHILOSOPHIE.md) | Kurzüberblick über Kriegsführung und Philosophie aller Nationen; ergänzt die Hauptdokumente. |
| `nationen/<Nation>/Kriegsfuehrung.md` | Kurzprofil je Nation (Philosophie, Kriegsführung, Preis, Spannungen); siehe Tabelle oben. |

### Ältere bzw. ergänzende Lore (Stand vor den Hauptdokumenten, nicht gelöscht)

Diese Texte überschneiden sich mit den Hauptdokumenten. Bei Widersprüchen gilt die Datei in `lore_nationen/`.

| Dokument | Inhalt |
|---|---|
| [LORE_NATIONEN.md](nationen/LORE_NATIONEN.md) | *Älter:* alte Sammeldatei, Lore-Grundlage v0.3 aller sechzehn Nationen. |
| [LORE_NATIONEN_DETAILLIERT.md](nationen/LORE_NATIONEN_DETAILLIERT.md) | *Älter/ergänzend:* verdichtete Sammelfassung v0.5 mit Tonalität und Strömungen. |
| [KRIEGSPHILOSOPHIEN_NATIONEN.md](nationen/KRIEGSPHILOSOPHIEN_NATIONEN.md) | *Ergänzend:* Arbeitsfassung, wie jede Gesellschaft den Krieg versteht. |
| [aufsaetze/](nationen/aufsaetze/) | *Älter/ergänzend:* lange Aufsätze je Staat (~5000 Wörter); Lesereihenfolge in [00-lesen.md](nationen/aufsaetze/00-lesen.md). |

## Karten, Decks und Pools – `karten/`

Grundregel: Jede Nation hat einen schlüssigen Pool aus 100 Karten + 2 Doktrinen. Eigene Decks dürfen Karten aller Nationen frei mischen (60 + 2, Kopienlimits 1/2/4, Doktrinen frei aus allen 36). Verbindlicher Regeltext: [RULES §24.0](regeln/RULES_v0.5_GRUNDKONZEPT.md#240-nationen-pools-und-mischen-verbindlich).

| Dokument | Inhalt |
|---|---|
| [NATIONENPOOLS_100.md](karten/NATIONENPOOLS_100.md) | Nationenpools mit 100 Karten je Nation, Deckformat 60 + 2 und Zahlentabelle. |
| [NATIONENPOOL_KARTEN.md](karten/NATIONENPOOL_KARTEN.md) | Vollständige Liste der 640 neuen Poolkarten (generiert). |

## Balance – `balance/`

| Dokument | Inhalt |
|---|---|
| [BALANCE_T240.md](balance/BALANCE_T240.md) | Zweiter Caldris-Schritt (t240), Mischdeck-Ergebnis 0.6b. |
| [BALANCE_T238.md](balance/BALANCE_T238.md) | Realistischer Mischdeck-Generator, Caldris/Namar-Poolwerte. |
| [BALANCE_T237.md](balance/BALANCE_T237.md) | Erster Balance-Durchgang t237 (Doktrinen, Starterdeck-Tausche). |
| [BALANCE_FRONT.md](balance/BALANCE_FRONT.md) | Diagnose des Front-Snowballs und Anti-Snowball-Prototypen. |
| [DOKTRIN_BALANCE.md](balance/DOKTRIN_BALANCE.md) | Balance-Pass der Doktrinen mit Methode und Ergebnissen. |
| [FP_VORTEIL_ANALYSE.md](balance/FP_VORTEIL_ANALYSE.md) | Analyse des Vorteils für den ersten Spieler (Simulation). |
| [BALANCE_AP_STUFEN_v0.1.md](balance/BALANCE_AP_STUFEN_v0.1.md) | AP-Bepreisung und Stufeneinstufung, erster Balancepass. |
| [DESIGN_BALANCE_UND_KARTENPLAN_v0.1.md](balance/DESIGN_BALANCE_UND_KARTENPLAN_v0.1.md) | Zentrale Grundlage für Kartenset-Aufbau und Neubewertung. |

## Entwicklung – `entwicklung/`

Ideen, die nicht (vollständig) im Spiel stecken. Übersicht: [entwicklung/README.md](entwicklung/README.md).

| Dokument | Inhalt |
|---|---|
| [NEUE_EFFEKTIDEEN.md](entwicklung/NEUE_EFFEKTIDEEN.md) | Entwürfe für nationale Sondermechaniken, nicht implementiert. |
| [ROGUELIKE_KAMPAGNE_PLAN.md](ROGUELIKE_KAMPAGNE_PLAN.md) | Konzept Roguelike, Levelsystem, Kampagne (liegt direkt in `docs/`); Roguelike-Teil abgelöst durch `design/ROGUELITE_MODUS.md` (t365), Rest nicht implementiert. |
| [design/ROGUELITE_MODUS.md](design/ROGUELITE_MODUS.md) | Roguelite-Modus (Konzept und MVP, t365). |
| [design/KAMPAGNE_MODUS.md](design/KAMPAGNE_MODUS.md) | Kampagnen-Modus: Konzept (t369, 0.692, kein Spielcode) auf dem Roguelite-Kern: Feldzüge, dauerhafter Armeebestand, Freischaltungen (Zweige, Booster, Fähigkeiten, Medaillen, Diplomatie), Rangaufstieg über 16 Stufen mit Porträt, Nationsdaten, Etappen, offene Entscheidungen. |
| `entwicklung/STATUS_T258.md` … `STATUS_T271.md` | Historische Statusanalysen (11.–12.11.2026). Der aktuelle Stand steht in [current_state.md](current_state.md). |

## Archiv – `archiv/`

Überholte Pläne und Konzeptlisten, nur zur Nachvollziehbarkeit. Übersicht: [archiv/README.md](archiv/README.md).

| Dokument | Inhalt |
|---|---|
| [GESAMTPLAN.md](archiv/GESAMTPLAN.md) | Historischer Arbeitsplan (Bestand und Phasen nicht mehr aktuell). |
| [FAHRPLAN.md](archiv/FAHRPLAN.md) | Historischer Fahrplan bis zur Vollversion. |
| [DECKS_SITZT.md](archiv/DECKS_SITZT.md) | Konzeptlisten der sitzenden Nationen (Oktober 2026), nicht der lebende Katalog. |
| [packete_0.30.json](archiv/packete_0.30.json) | Altes Split-Paket der Version 0.30. |

## Technik – `technik/`

| Dokument | Inhalt |
|---|---|
| [CI.md](technik/CI.md) | GitHub-Actions-CI: Trigger, geprüfte Gates, was lokal bleibt. |
| [BOT_SEQUENZ_T291.md](technik/BOT_SEQUENZ_T291.md) | Bot-Zug in Einzelschritten (Tempo, Denkpausen), Reaktionsfenster für Soforteinsätze, Einstellungen (t291). |
| [TABLE_CAMERA.md](technik/TABLE_CAMERA.md) | 2,5D-Tischkamera: Einstellungen und CSS-Technik. |
| [PORTRAIT_SYSTEM.md](technik/PORTRAIT_SYSTEM.md) | Porträtsystem für Offiziere und Ebenen (Ziel/Lore). |
| [PORTRAIT_OEL_KETTEN.md](technik/PORTRAIT_OEL_KETTEN.md) | Ölgemälde-Ketten der Offiziersporträts (Bestand, Pfade, Manifest; t325). Die ältere Layer-Spezifikation `PORTRAIT_LAYERS_V2.md` ist überholt. |
| [CHOICE_WIRING.md](technik/CHOICE_WIRING.md) | Verdrahtung von Wahl-Karten und Doktrinen, Bot-Faustregel. |
| [PLAYTEST_LOGS.md](technik/PLAYTEST_LOGS.md) | Partie-Protokollierung im Browser, Export und Auswertung. |
| [SOUND_QUELLEN_SFX.md](technik/SOUND_QUELLEN_SFX.md) | Herkunft und Stil der Soundeffekte (SFX v4). |
| [KARTEN_RENDER_ALPHA40.md](technik/KARTEN_RENDER_ALPHA40.md) | Old-Alpha-Vorderseiten: 40 %-Motiv, Schriftstufen, Elite-Einzug, Bollwerk-Doktrinen. |

## Bewusst außerhalb von `docs/`

| Datei | Grund |
|---|---|
| [`../../README.md`](../../README.md) | Repo-Einstieg und Ordnerbaum (t245). |
| [`../README.md`](../README.md) | Einstieg ins Spiel (Starten, Ordner); bleibt im Spielordner. |
| `../web/assets/sfx/SOUND_QUELLEN.md` | Quellennachweis direkt bei den Sounddateien; inhaltsgleich mit `technik/SOUND_QUELLEN_SFX.md`. |
| `../portraits/README.md`, `../portraits/layers/README.md` | Anleitung zum Porträtwerkzeug, gehört zum Werkzeugordner. |
| `../../scripts/graphics/README.md` | Anleitung zur Grafik-Pipeline, gehört zu den Skripten. |

Generierte Dokumente (`SCHLUESSELWOERTER.md`, `TAKTISCHE_SCHLUESSELWOERTER.md`, `NATIONENPOOL_KARTEN.md`, Tabelle in `NATIONENPOOLS_100.md`) werden mit `npm run build:tactics` direkt hier neu geschrieben.
