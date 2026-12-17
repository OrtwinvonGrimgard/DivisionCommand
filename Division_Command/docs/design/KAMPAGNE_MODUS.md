# Kampagnen-Modus – Konzept (Stand v0.704, Etappe K1, Weltkarte und Feldzugkarte mit Provinzen gebaut)

Überarbeitet nach den zehn Entscheidungen des Nutzers vom 10.12.2026 (t370). Die Fassung v0.692 (3 Akte × 3 Feldzüge, Truppengattungs-Zweige, frei wählbarer Rang) ist damit ersetzt.

## 1. Kurzfassung

- Der Spieler wählt **eine Nation** und beginnt dort als **Fähnrich** mit einem kleinen Bestand (10 Karten der eigenen Nation) und **genau 1 Doktrin**.
- Ein **Feldzug** ist ein **Roguelite-Lauf** (7 Knoten: Gefecht, Gefecht, Rast, Elite, Gefecht, Rast, Boss). Den eigenständigen Roguelite-Modus gibt es nicht mehr; er ist der Kern der Kampagne.
- **Sieg im Feldzug = Beförderung** um einen der 16 Porträt-Ränge. Jede Beförderung schaltet neue **einzelne Karten** der eigenen Nation frei (15 Beförderungen bis Generalfeldmarschall).
- **Niederlage**: Der Feldzug beginnt von vorn. **Rang und freigeschaltete Karten bleiben.**
- Als **Generalfeldmarschall (GFM)** sind **alle 100 Karten der Nation** frei. Danach folgen **freie Feldzüge**.
- Das **Feldzug-Deck** wird automatisch ausgewogen aus dem Bestand gebaut und kann angepasst werden.
- Der **Rang ist nicht frei wählbar**. Porträt und Dienstgrad (auch in der Offiziersakte) kommen aus der Kampagne.

## 2. Datenbestand (geprüft)

- 16 Nationen mit je 100 Karten (60 aus set_nations, 40 aus set_nation_pool), Typen Einheit / Unterstützung / Soforteinsatz / Ausrüstung, Seltenheit Bronze / Silber / Gold.
- Je Nation 2 Doktrinen (Rothain: Schwerpunkt, Ablösung; Steinmark: Feuerplan, Normverband). Doktrinen zählen nicht zu den 100 Karten.
- 16 Ränge aus dem Porträt-Manifest: Fähnrich, Oberfähnrich, Leutnant, Oberleutnant, Hauptmann, Stabshauptmann, Major, Oberstleutnant, Oberst, Brigadegeneral, Generalmajor, Generalleutnant, General, Generaloberst, Feldmarschall, Generalfeldmarschall.

## 3. Begriffe

| Begriff | Bedeutung |
|---|---|
| Kampagne | Fortschritt eines Benutzers in einer Nation: Rang, Bestand, Doktrin, Feldzug-Deck, laufender Feldzug. Je Nation getrennt. |
| Bestand | Alle freigeschalteten Karten der Nation (10 am Start, 100 als GFM). |
| Feldzug | Ein Roguelite-Lauf über 7 Knoten. Belohnungen im Lauf kommen nur aus dem Bestand. |
| Feldzug-Deck | Startdeck eines Feldzugs, automatisch aus dem Bestand gebaut oder angepasst. Im Lauf wächst es durch Belohnungen. |
| Beförderung | Folge eines gewonnenen Feldzugs: Rang +1, neue Karten in den Bestand, Booster-Angebot. |
| Freier Feldzug | Feldzug als GFM (siehe 6). |

## 4. Ablauf

1. **Nationswahl**: alle 16 Nationen; Rothain und Steinmark stehen oben (ausgearbeitet). Vor dem ersten Feldzug wählt der Spieler 1 der 2 Nationsdoktrinen. Bereits begonnene Nationen zeigen ihren Rang und werden fortgesetzt.
2. **Hauptquartier** (zwischen Feldzügen): Rang mit Porträt im aktuellen Rang, Bestand x/100, offenes Booster-Angebot, Feldzug-Deck, Vorschau der Karten der nächsten Beförderung, Knöpfe „Feldzug beginnen“, „Deck anpassen“, „Deck automatisch“, „Nation wechseln“.
3. **Feldzug**: 7 Knoten wie im bisherigen Roguelite. Nach jedem Gefechtssieg Belohnung 1 aus 3 (Elite 1 aus 4), Rast mit Nachschub oder Karte abgeben (Deck nicht unter 15). Alle Angebote nur aus dem Bestand.
4. **Ende**: Boss-Sieg → Beförderung. Niederlage oder Aufgeben → „Feldzug verloren“, der nächste Feldzug beginnt wieder bei Knoten 1 mit dem Feldzug-Deck.
5. **Gegnerstärke nach Rang**: Fähnrich bis Leutnant höchstens Stufe 2 (Schloter-Bot), ab Oberleutnant Stufe 3, ab Major Stufe 4, ab Generalmajor volle Stufe 5 (Test-Bot mit Vorausschau). Gegnerdecks wie im Roguelite aus dem vollen Pool der Gegnernation.

## 5. Freischaltung je Einheit

- Freigeschaltet werden **einzelne Karten**, keine Truppengattungen.
- **Start (Fähnrich, 10 Karten, alle Bronze)**: 4 Infanterien, 1 Aufklärer, 2 Soforteinsätze, 2 Ausrüstungen, 1 Unterstützung (jeweils die günstigsten).
- **Jede Beförderung: 6 Karten**, je 3 Einheiten und 3 andere Karten (10 + 15 × 6 = 100).
- **Reihenfolge**: nach Seltenheit, dann Kosten, dann Klasse (Infanterie/Aufklärung vor Artillerie vor Panzer vor Elite). Dadurch steigen Kosten und Seltenheit; Gold kommt mit Feldmarschall und Generalfeldmarschall.
- **Meilensteine**: der erste Mörser mit Leutnant (Rang 3), der erste Panzer mit Oberleutnant (Rang 4).
- **Feldzug-Deck-Größe**: 20 Karten als Fähnrich, +2 je drei Ränge, höchstens 30. Höchstens 3 Kopien je Karte (Silber 2, Gold 1). Mischung etwa 55 % Einheiten und je 15 % Unterstützung, Soforteinsatz und Ausrüstung. Angepasste Decks: 15–40 Karten, nur Bestand, Kopienlimits.

### 5.1 Rothain (festgeschrieben, js/data/campaign.js PLANS)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Kronwache, Kolonne Flussrot, Ablösungskette, Schwurzug (Infanterie), Kronreiter (Aufklärer), Frische Kräfte, Notdepot (Soforteinsatz), Erbe-Gewehr, Kronplakette (Ausrüstung), Depot Erbe (Unterstützung) |
| Oberfähnrich | Neuhoff-Augen, Treuekompanie, Ablösungszug, Kronriemen, Regimentsarchiv, Sofortablösung |
| Leutnant | **Erbmörser**, Erbregiment Narbstadt, Treuewache Kronstraße, Treueeid, Werkstattmarke, Erbsäbel |
| Oberleutnant | **Erbpanzer Kronlinie**, Erbe-Späher, Achsenkundschafter, Regimentsabzeichen, Ablösungsplan, Druckpunkt |
| Hauptmann | Stabsmelder, Flussrot-Haubitzen, Erbe-Kette, Erbe-Marsch, Flussrot-Umschlag, Konzentrationsruf |
| Stabshauptmann | Dekretbatterie, Erlassbatterie, Glockenstellung, Patronengurt Erbe, Pelzkragen, Regimentsfarbe |
| Major | Schwurfeuer, Schwerpunktbatterie, Stabsrohr Neuhoff, Schwurprotokoll, Silberstern, Stabsplan |
| Oberstleutnant | Ablösungspanzer, Erlasswagen, Kronpanzer, Wachsiegel, Werkstattbefehl, Ablösung vorziehen |
| Oberst | Kronpanzer Narbstadt, Depotwagen Kronstraße, Silberstern-Rohr, Ablösungsgurt, Stabsbesprechung, Stabskarte Erbe |
| Brigadegeneral | Schwerpunktwagen, Stillnarbe-Melder, Erbkarte Späher, Gezieltes Feuer, Schwerpunkt setzen, Umschlag Flussrot |
| Generalmajor | Regiment Erbe, Schwerpunktlinie, Schwerpunktgrenadiere, Befehlskarte, Doppelschwur, Kronbefehl |
| Generalleutnant | Stabskompanie Erbe, Reservekette Erbfolge, Schwerpunktfeuer, Druck am Punkt, Kronstraßenpanzerung, Schwerpunktoptik |
| General | Ballungsfeuer, Schwerpunktkeil, Veteranenrat, Kronrat, Linienhalten, Ablösungsdepot |
| Generaloberst | Werkrott-Kolonne, Silberschwur, Regimentsälteste, Konzentrierter Stoß, Nachstoß, Schwerpunktkarte |
| Feldmarschall | Kronsalve, Ewige Batterie, Thronbruch, Stabszentrale Erbe, Ablösung der Wache, Schwerpunktbildung |
| Generalfeldmarschall | Geerbtes Arsenal, Kronmarschall, Erbmarschall Rothain, Ewige Ablösung, Unfehlbarer Erlass, Gebündelte Front |

### 5.2 Steinmark (festgeschrieben)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Bahnsteigwache, Normzug, Reservekompanie, Normschützen (Infanterie), Peiltrupp (Aufklärer), Synchronfeuer, Verfahrensbruch (Soforteinsatz), Normgewehr, Freigabeformular (Ausrüstung), Stabskarte (Unterstützung) |
| Oberfähnrich | Wachzug, Begleitzug Freigabe, Beobachtungsposten, Planmäßige Ablösung, Befehlskopien, Depotfreigabe |
| Leutnant | **Normmörser**, Feldmesser, Vermessungstrupp, Doppelbeobachtung, Feuerplanstelle, Freigabestempel |
| Oberleutnant | **Normwagen**, Messwurf, Feuerplanrohr, Lagebericht, Landesfreigabe, Messlatte |
| Hauptmann | Landwehr Bezirk Vier, Paragraphenzug, Lagebildmelder, Normhelm, Pioniereinsatz, Planfestigung |
| Stabshauptmann | Feuerleitblatt-Rohr, Normgeschütz, Synchronrohr, Reglement, Sichtlinie, Zielskizze |
| Major | Messbatterie Grenzstein, Bahnkeil, Depotkeil, Beschaffungsvorlauf, Beweisaufnahme, Dienstgewehr Muster Vier |
| Oberstleutnant | Kommissionswagen, Standardkeil, Bezirkskette, Dienstweg, Formale Freigabe, Prüfplakette |
| Oberst | Normpanzer Baureihe Zwei, Albensee-Batterie, Großfeuer, Stahlhelm Bundesnorm, Zielfernrohr Norm, Lagerordnung |
| Brigadegeneral | Konrad Berst, Prüfstandkeil, Feldwacht-Zug, Methodischer Vorstoß, Sachstandsbericht, Zielzuweisung |
| Generalmajor | Grenzstein-Posten, Akteneinsichtstrupp, Verfahrensriegel, Dienstbuch, Dienstmappe, Planungsrunde |
| Generalleutnant | Meldekette, Grenzbeobachter, Normpanzer, Reservistenruf, Feuerplan ausgelöst, Normverband schließen |
| General | Normartillerie, Planbatterie, Freigabebatterie, Schusstafel Bezirk, Schutzweste Klasse Drei, Feuerleitblatt |
| Generaloberst | Ida Holm, Vollverband-Keil, Freigabewagen, Kommissionsdepot, Bezirksarchiv, Ordnungsamt Front |
| Feldmarschall | Bundesrichter-Kompanie, Dreischlüssel-Haubitze, Methodenschlag, Planfeuer, Drei Schlüssel, Verbandsabzeichen |
| Generalfeldmarschall | Stabsoffizier, Bundesschild Neun, Kommission der Drei, Großfeuerplan, Großer Feuerplan, Verfahrenshoheit |

### 5.3 Die übrigen 14 Nationen

Sie laufen in K1 mit der **generischen Vorlage** (`DCCampaign.planFor`, gleiche Regeln wie oben, Mörser/Panzer-Meilenstein mit der jeweils günstigsten Bronze-Karte). Der Test prüft für alle 16: 16 Stufen, 10 Startkarten, alle 100 Karten genau einmal, Start nur Bronze mit Infanterie und genau 1 Aufklärer, steigende Seltenheit. Eine Handprüfung je Nation (thematische Meilenstein-Karten) folgt in Etappe K2.

## 6. Beförderung, Booster, freie Feldzüge

- **Beförderung**: Boss-Sieg → Rang +1, die 6 Karten des neuen Rangs kommen in den Bestand, das Feldzug-Deck wird neu automatisch gebaut (größerer Bestand). Das Porträt im Hauptquartier und in der Partie wechselt auf den neuen Rang.
- **Booster (Entscheidung zu Punkt 6)**: Nach jeder Beförderung bis Feldmarschall gibt es **1 aus 3 Karten aus dem nächsten Rang**, die sofort frei wird (Vorgriff). Wer verzichtet, bekommt die Karte regulär mit der nächsten Beförderung. Damit bleibt die Gesamtzahl 100 und der Plan unverändert; der Booster verschiebt nur den Zeitpunkt. Mit der Beförderung zum GFM entfällt der Booster.
- **Freie Feldzüge (Antwort auf Frage 3)**: Als GFM ist alles freigeschaltet. Feldzüge laufen weiter wie bisher (7 Knoten, Belohnungen, Rast, Boss), aber
  - mit der **kompletten Division** (Bestand 100, Deck bis 30 Karten automatisch oder bis 40 angepasst),
  - mit **voller Gegnerstärke** (Stufe 5),
  - **ohne** neue Freischaltungen, Beförderung oder Booster,
  - gezählt werden nur **Siege als freie Feldzüge** (Statistik). Spätere Etappen können hier Medaillen oder Ranglisten anhängen.
  Unterschied zum normalen Feldzug: Ein normaler Feldzug ist ein Schritt auf dem Weg zum nächsten Rang; ein freier Feldzug ist ein Spiel zum Selbstzweck mit allem, was die Nation hat.

## 6a. Weltkarte und Gebiete (v0.696)

**Was „Kampagnen-Etappe“ heißt:** Eine Etappe (K1, K2 …) ist ein Bauabschnitt der Entwicklung, kein Spielabschnitt. Im Spiel gibt es Feldzüge (Läufe), Ränge und jetzt Gebiete.

**Karte.** Ein Kontinent mit 16 aneinandergrenzenden Gebieten, eines je Nation (`web/js/data/worldmap.js`, SVG ohne externe Abhängigkeiten). Die Lage folgt den Raumtypen aus `docs/nationen/LORE_NATIONEN.md` („Geografie und Weltkarte“ und die Regionen der Nationen). Die Lore legt keine Nachbarschaften fest, die genaue Anordnung ist daher eine Eigenentscheidung:

| Raum | Nationen | Begründung aus der Lore |
|---|---|---|
| Nordwestküste | Averon | Westküste, Nordmark, Zentralkorridor |
| Südwestküste mit Inseln | Namar | Küsten- und Inselräume, Häfen |
| Südküste, Hafenachsen | Merovan, Sahr | internationale Hafenachsen; Sahr an der Mündung des großen Flusses |
| Flussaue Mitte | Dargan | fruchtbare Flusslande, gleich große Städte |
| Gebirge Mitte-Ost | Lyr | Gebirge und Pässe, grenzt an Rothain, Dargan, Sahr, Vael, Caldris |
| Westliche Flusslande, Marken | Eldran | Flusslande, Marken (Grenzkorridor) |
| Nord-Mitte | Steinmark, Orthea | Bundeskern mit Grenze; Institutsbogen (urbanes Zentrum) |
| Mitte | Rothain | alte Mitte, Werkmark; grenzt an Steinmark |
| Nordost-Korridor | Vesper | Grenz- und Sicherheitskorridor |
| Industrie Ost | Karsk, Theryn, Vael | industrielle Räume |
| Ost-Mitte | Caldris | Versorgungsring zwischen den Industrieräumen |
| Südost | Ossaria | westliche Ebenen, Grenzland |

Dekor: Flüsse (Eldran → Dargan → Sahr, ein Nebenfluss Eldran/Merovan), Gebirgszeichen in Lyr, Inseln vor Namar, Kompassrose, Maßstab.

**Gebietsstatus** (aus Sicht der eigenen Kampagne):

| Status | Darstellung | Bedeutung |
|---|---|---|
| Heimat | eigene Farbe, heller Rand, „★ Heimat“ | eigene Nation |
| Erobert | eigene Farbe mit goldener Schraffur, „⚑ Rang“ | Feldzug dort gewonnen; Abzeichen = Rang, der damit erreicht wurde |
| Verloren / abgewiesen | rot schraffiert, „✕ abgewiesen ×n“ | letzter Vorstoß dorthin verloren; bleibt angreifbar |
| Angreifbar | Nationsfarbe, gold gestrichelter Rand, „⚔ angreifbar“ | grenzt an Heimat oder ein erobertes Gebiet |
| Nicht erreichbar | blasse Nationsfarbe | noch keine gemeinsame Grenze |

**Ablauf.** Im Hauptquartier zeigt die Karte alle Gebiete. Ein Klick auf ein angreifbares Gebiet wählt es als Ziel („Feldzug beginnen: Ziel“ oder „Feldzug gegen … beginnen“ im Info-Feld). Ohne Wahl ist das nächstgelegene angreifbare Gebiet das Ziel. Alle Gefechte des Feldzugs gehen gegen die Nation des Zielgebiets.
- **Sieg:** Das Gebiet ist erobert, die Front rückt vor (seine Nachbarn werden angreifbar), dazu die Beförderung wie bisher. Jede Beförderung erobert genau ein Gebiet; 15 Siege = alle 15 fremden Gebiete = Generalfeldmarschall.
- **Niederlage oder Aufgeben:** Der Vorstoß ist abgewiesen. Das Gebiet wird als verloren markiert, der Niederlagenzähler steigt, Rang und Karten bleiben (Entscheidung 2). Ein erobertes Gebiet geht nicht wieder verloren; Gegenstöße auf eroberte Gebiete sind eine mögliche spätere Etappe.
- **Freie Feldzüge (GFM):** Jedes Gebiet ist wählbar; Siege zählen nur in der Statistik.
- **Info-Feld** (Hover oder Klick): Nation, Status, Gegnerstufe, Siege und Niederlagen dort, Belohnung (Beförderung und Zahl der neuen Karten).
- **Im Feldzug:** Zeile „Ziel: …“ und Knopf „Weltkarte zeigen“ / „Feldzug zeigen“; auf der Karte ist das umkämpfte Gebiet hervorgehoben („⚔ Feldzug“).

**Speicherstand** (`dc_campaign`, je Nation): `territories` = { Nation: { status: conquered | lost, wins, losses, rank, at } }, `lostRegions` (Liste der verlorenen Gebiete), `target` (gewähltes Ziel), `history` (letzte 60 Feldzüge: Ziel, Ergebnis, Rang). **Rückwärtskompatibel:** Stände aus 0.694 bekommen je erreichtem Rang ein erobertes Gebiet nachgetragen (nächstgelegene zuerst, markiert als `migrated`). Ein laufender Feldzug ohne Ziel wird beim Ergebnis dem ersten angreifbaren Gebiet zugeordnet.

## 6b. Feldzugkarte und Provinzen (v0.704, t378)

Wunsch des Nutzers (17.12.2026): Beim Feldzug gegen eine Nation (z. B. Rothain gegen Lyr) eine vergrößerte Ansicht beider Länder mit einzelnen Gebieten, die in den Schlachten nacheinander erobert werden; mit dem letzten Gebiet, der Hauptstadt, ist das Land besiegt.

**Provinzen.** Jede Nation hat **5 Provinzen** (`web/js/data/provinces.js`, window.DCProvinces, erzeugt von `scripts/campaign/gen_provinces_t378.js`, nicht von Hand ändern). Namen, Städte und Hauptstadt stammen aus `docs/nationen/LORE_NATIONEN.md` (vier Regionen plus Hauptstadt je Nation). **Lyr** hat laut Lore keine Hauptstadt; das letzte Gebiet ist das **Eidtal mit Talbruck** (Ort des Eidtreffens, „Eidstätte“). Einzige erfundene Stadt: Hüttental (Lyr).

**Geometrie.** Die groben Gebiete aus `worldmap.js` (REGIONS) bleiben die Grundlage. Der Generator verfeinert jede Kante deterministisch (gemeinsame Grenzen deckungsgleich) und zerlegt jede Landesform per k-Means und Voronoi in 5 zusammenhängende Provinzen (lückenlos, Summe = Landesfläche). Dazu Geländesignaturen je Provinz, Küstenlinien, Grenzlinien.

**Gefechte = Provinzen.** Ein Feldzug hat weiter 7 Knoten (Gefecht, Gefecht, Rast, Elite, Gefecht, Rast, Boss). Die **5 Gefechtsknoten** gehören 1:1 zu den 5 Provinzen in Eroberungsreihenfolge (`run.provinces`, `node.province`):

1. erste Provinz = die der eigenen Front (Heimat und eroberte Gebiete) am nächsten,
2. danach jeweils die nächste feindliche Provinz (Nähe zur Front plus Nähe zur zuletzt eroberten),
3. die **Hauptstadt-Provinz immer zuletzt** = Boss-Knoten („Entscheidungsschlacht“).

Die Reihenfolge wird beim Start aus der aktuellen Front berechnet. Rasten finden in der zuletzt gesicherten Provinz statt.

- **Sieg in einem Gefecht:** Provinz erobert, Frontlinie rückt vor, die nächste Provinz ist „⚔ nächstes Gefecht“.
- **Sieg in der Hauptstadt:** ganze Nation erobert; Beförderung, Freischaltung und Booster wie bisher; Front auf der Weltkarte erweitert sich.
- **Niederlage oder Aufgeben:** „✕ Vorstoß abgewiesen“; beim nächsten Anlauf wieder ab der Grenze (Entscheidung 2). Rang und Karten bleiben. Weitester Vorstoß in `territories[n].reached` und auf der Weltkarte („· 2/5“).

**Bedienung.** Hauptquartier: Reiter **„Weltkarte“** / **„Feldzugkarte: Ziel“** (Vorschau jedes Ziels; auch „🔍 Feldzugkarte …“ im Info-Feld). Klick auf eine Provinz zeigt ihre Info-Karte (Stadt, Gelände, Lore, Gefecht x von 5, Gegner-Stufe, bei der Hauptstadt die Belohnung). Im Feldzug: Feldzugkarte über der Knotenleiste (Knoten tragen Provinznamen); die Provinz des nächsten Gefechts startet per Knopf das Gefecht; „Weltkarte zeigen“ / „Feldzugkarte zeigen“ schaltet um. Seitenleiste mit Fortschrittsleiste, Provinzliste und Legende.

**Weltkarte (v0.704).** Feinere Küsten und Grenzen, Küstenschraffur, Provinzgrenzen, Gelände, Flüsse, 16 Hauptstädte, Frontlinie um das eigene Reich, Planquadrate A–J / 1–7, Rahmen, Windrose, Maßstab. Weiterhin 16 klickbare Gebiete mit Status und Zielwahl per Klick.

**Speicherstand.** Neu: `run.provinces`, `node.province`, `territories[n].reached`. Laufende Feldzüge aus 0.702 bekommen die Reihenfolge beim Laden (`ensureRunProvinces`).

## 7. Rang und Offiziersakte

- Kein frei wählbarer Rang. Neue Akten beginnen als Fähnrich.
- Die Akte speichert als Dienstgrad den **höchsten Kampagnen-Rang** des Benutzers über alle Nationen (sonst Fähnrich). Die Rangknöpfe bleiben eine reine **Vorschau** des Porträts; beim Speichern zählt der Kampagnen-Rang.
- In einer Feldzug-Partie zeigt das eigene Porträt den Rang der Kampagne dieser Nation; im Gefecht den höchsten Kampagnen-Rang.

## 8. Speichern und Migration

- localStorage `dc_campaign` = `{ v: 1, users: { <uid>: { active, nations: { <Nation>: { rank, unlocked, doctrine, deck, run, booster, stats, promotions } } } } }`. Gespeichert nach jedem Schritt; ein laufender Feldzug wird nach dem Neuladen fortgesetzt.
- **Alter Roguelite-Stand `dc_roguelite` wird verworfen** (beim Öffnen der Kampagne entfernt). Grund: Die alten Läufe nutzten den vollen Nationspool und passen nicht zum Freischaltplan; Fortschritt im alten Modus gab es nur als Zähler.
- „Speicher löschen“ kennt `dc_campaign` (und weiterhin `dc_roguelite`).

## 9. Diplomatie (spätere Etappe, nicht in K1)

Diplomatie meint **neue Soforteinsätze mit staatlichem Bezug**, z. B. „Nichtangriffspakt“ (der Gegner darf eine Runde lang einen Abschnitt nicht angreifen), „Feuerpause“ (beide Seiten: keine Angriffe bis zum nächsten eigenen Zug), „Gefangenenaustausch“, „Ultimatum“. Geprüft: Die vorhandene Karte „Uralter Pakt“ (dc_su_pakt) ist eine **Unterstützung** mit Effekt PACT_BOND und **kein** diplomatischer Soforteinsatz; sie bleibt unverändert. Die neuen Karten brauchen neue Effekte in der Engine und Balance-Läufe (Etappe K4).

## 10. Etappen

| Etappe | Inhalt | Stand |
|---|---|---|
| K0 | Konzept | v0.692, überarbeitet v0.694 |
| K1 | Spielbare Kampagne: Nationswahl, Fähnrich-Start, Feldzug = Roguelite-Lauf, Beförderung mit Porträt, Freischaltplan bis GFM (Rothain, Steinmark festgeschrieben, 14 Nationen generisch), Booster, Reset bei Niederlage, Auto-Deck plus Anpassen, Speicherstand, Roguelite-Menü entfernt, Akte-Rang aus der Kampagne | **v0.694 gebaut** |
| K1b | Weltkarte mit Gebieten (erobert/verloren), Zielwahl per Klick | **v0.696 gebaut** |
| K1c | Feldzugkarte: 5 Provinzen je Nation, Gefechte erobern sie bis zur Hauptstadt; detailreiche Weltkarte | **v0.704 gebaut** |
| K2 | Handgeprüfte Pläne für die übrigen 14 Nationen, Kampagnen-Übersicht aller Nationen | offen |
| K3 | Fähigkeiten und Medaillen (Belohnungen außerhalb der Karten), Kartenfreischaltung sichtbar in der Bibliothek | offen |
| K4 | Diplomatie-Soforteinsätze (neue Karten und Effekte) | offen |
| K5 | Feldzug-Karte mit Verzweigungen, Missions-Modifikatoren je Rang | offen |
| K6 | Balance-Läufe der Kampagne (Bot gegen Bot je Rang) | offen |

## 11. Technik

- `js/data/campaign.js` (window.DCCampaign): Ränge, Pläne (PLANS, planFor), autoDeck, checkDeck, begin, startCampaign, recordResult, chooseBooster, closeRun, abandon, setDeck, bestRank/userRankId, load/save, migrateLegacy.
- `js/data/roguelite.js` (window.DCRoguelite) bleibt die Lauf-Engine; neu: `newRun(..., { deck, pool, tierCap })`, Belohnungen aus `run.pool`, `encounterFor().rank`.
- `js/data/provinces.js` (window.DCProvinces, erzeugt): Landesformen, Küsten, Grenzlinien, 5 Provinzen je Nation, Gelände. `js/data/worldmap.js`: `svg()` (Weltkarte), `regionSvg()` (Feldzugkarte). `js/data/campaign.js`: `provinceOrder`, `fightNodes`, `nodeProvince`, `provincesTaken`, `campaignMap`, `ensureRunProvinces`.
- `js/ui/campaign-ui.js` (window.DCCampaignUI) ersetzt `js/ui/roguelite-ui.js`; Bildschirm `#scr-kampagne`, Menüknopf `#go-kampagne`.
- Tests: `tests/test_campaign_t370.js` (npm test), Kampagnen-Schritt in `tests/playwright_ui_play.mjs` (`DC_UI_ONLY=kampagne`), `tests/playwright_offline_t367.mjs` startet offline eine Kampagne.

## 12. Eigenentscheidungen in K1

1. Start mit 10 Karten (4 Infanterie, 1 Aufklärer, 2 Soforteinsätze, 2 Ausrüstungen, 1 Unterstützung), damit ein Deck von 20 Karten mit höchstens 2–3 Kopien entsteht.
2. 6 Karten je Beförderung (3 Einheiten + 3 andere), Mörser mit Leutnant, Panzer mit Oberleutnant.
3. Booster = Vorgriff 1 aus 3 aus dem nächsten Rang.
4. Gegnerstärke an den Rang gekoppelt (Stufe 2/3/4/5).
5. Alter Roguelite-Stand wird verworfen statt migriert.
6. Akte speichert den höchsten Kampagnen-Rang; Rangknöpfe nur Vorschau.
7. Neutrale Karten gehören nicht zum Kampagnen-Bestand.
