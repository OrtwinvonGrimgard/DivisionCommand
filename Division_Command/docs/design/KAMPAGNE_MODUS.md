# Kampagnen-Modus – Konzept (Stand v0.730, Etappe K2, Freischaltpläne aller 16 Nationen handgeprüft und festgeschrieben; Kampagnen-Auto-Deck und Kampagnen-Balance t402)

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

1. **Nationswahl**: alle 16 Nationen, alphabetisch sortiert (seit K2 sind alle ausgearbeitet; bis 0.724 standen Rothain und Steinmark oben). Jede Option zeigt den Nationsnamen, bei begonnener Kampagne den Rang, sonst das Thema der Nation. Vor dem ersten Feldzug wählt der Spieler 1 der 2 Nationsdoktrinen. Bereits begonnene Nationen zeigen ihren Rang und werden fortgesetzt.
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

### 5.3 Die übrigen 14 Nationen (festgeschrieben in K2, t400, v0.726)

Bis 0.724 liefen diese 14 Nationen mit der **generischen Vorlage** (`DCCampaign.planFor`). In K2 wurde jeder Plan gegen die Kriegsführung der Nation (`docs/nationen/<Nation>/Kriegsfuehrung.md`, `docs/nationen/TAKTIK_NATIONEN.md`) handgeprüft und kuratiert, dann in `PLANS` festgeschrieben. `planFor()` bleibt nur Rückfall für unbekannte Nationen.

**Schema wie Rothain und Steinmark:** 10 Startkarten (4 Infanterien, 1 Aufklärer, 2 Soforteinsätze, 2 Ausrüstungen, 1 Unterstützung, alle Bronze, höchstens 2 AP je Karte), danach 15 Beförderungen mit je 3 Einheiten + 3 anderen Karten; erstes Geschütz mit Leutnant, erster Panzer mit Oberleutnant; Bronze bis Oberst, Silber ab Brigadegeneral, Gold ab Generaloberst, Generalfeldmarschall nur Gold.

**Kuratierung (Tausch zweier Karten gleicher Art, damit Stufen, Typen und Seltenheit erhalten bleiben):**

| Nation | Leitgedanke | Änderungen gegenüber der Vorlage |
|---|---|---|
| Averon | Aufklärungsschlag: erst orten, dann schlagen | Start: Ortung statt Bürger-Ruf, Sensorhelm statt Nov-Werkzeug; Leutnant: Netzmörser statt Werkhofgeschütz |
| Caldris | Schützen und ruhen | Start: Verbandskasten statt Biometrieband; Leutnant: Ruhebatterie statt Seren-Kaliber |
| Dargan | Zielangriff und Abschluss | Start: Registerpanzerung statt Nussbrauner Uniformrock; Leutnant: Zielbatterie statt Mahr-Geschütz |
| Eldran | Auffangen und Gegenstoß | Start: Sperrzug Weißdorn statt Landsturm Kronfeld; Leutnant: Auffangbatterie statt Lafettenwacht |
| Karsk | Der eine Stoß | Start: Durchbruch statt Blutstiller; Leutnant: Durchbruchsfeuer statt Schmerzfeuer; Oberleutnant: Stoßkeil statt Knochenkette |
| Lyr | Auflauern und verteilen | Bergmörser von Oberfähnrich auf Leutnant verschoben (Tausch mit Steinwerfer), damit der Mörser-Meilenstein wie bei allen Nationen mit Leutnant kommt |
| Merovan | Schieben und halten | Leutnant: Postenmörser statt Verzögerungsfeuer; Oberleutnant: Haltepanzer statt Etappenkeil |
| Namar | Nachschub und Entsatz | Start: Hafenposten statt Hafenarbeiter-Miliz; Kaibatterie und Entsatzkolonne als Meilensteine bestätigt |
| Orthea | Präzision und Aufdecken | Leutnant: Punktfeuerbatterie statt Probenheim-Rohr; Oberleutnant: Messpanzer statt Leichter Probenwagen |
| Ossaria | Verlust wird Deckung | Leutnant: Abnutzungsbatterie statt Kareth-Kaliber; Oberleutnant: Plattenwagen statt Eron-Träger |
| Sahr | Fließen und Umgehen | Start: Umwegbefehl statt Umschlagbefehl; Leutnant: Linienfeuer statt Marktgeschütz; Oberleutnant: Flankenkeil statt Pfadkeil |
| Theryn | Masse und der eine Schlag | Leutnant: Sturmfeuer statt Glockenbatterie; Oberleutnant: Wellenpanzer statt Balkenwagen |
| Vael | Feuer und Materialersatz | Start: Schichttrupp statt Lieferkompanie; Leutnant: Dauerfeuer statt Nachschubbatterie; Oberleutnant: Serienpanzer statt Auftragskette |
| Vesper | Scheinschwerpunkt und Abriegeln | Leutnant: Scheinfeuerstellung statt Ämterlande-Geschütz; Oberleutnant: Attrappenwagen statt Aktenwagen |

Theryn, Ossaria, Caldris, Lyr, Merovan, Namar, Orthea und Vesper behalten ihren Startbestand, wo er die Nationsidentität schon trägt; geprüft wurden alle 14 Startbestände.

**Spielstände:** Ein Stand aus 0.724 behält seine freien Karten und bekommt beim Laden alle Karten nachgetragen, die der neue Plan bis zum erreichten Rang vorsieht (`migratePlan`); offene Booster-Angebote verlieren Karten, die dadurch schon frei sind.

**Prüfung:** `tests/test_campaign_k2_t400.js` (npm test) prüft alle 16 Nationen hart.

#### 5.3.1 Averon (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Knotenwache, Reservisten-Zug, Bürgerwehr Averon, Eigeninitiative-Zug, Quellenläufer, Stille Woche, Ortung, Netzlampe, Sensorhelm, Parlamentsraster |
| Oberfähnrich | Sensordrohne, Korridorläufer, Nordfall-Posten, Frühe Meldung, Halt in Oliv, Musterungsbefehl |
| Leutnant | **Netzmörser**, Netztrupp Novaris, Sensorschützen, Erstschlag nach Ortung, Funkgerät Novaris, Lagebild aktualisieren |
| Oberleutnant | **Sensorwagen**, Ed-Ruh-Pfad, Lina-Melder, Leichtweste, Bürger-Ruf, Nov-Werkzeug |
| Hauptmann | Lauschposten, Westhaven-Sicherung, Werkhofgeschütz, Tarnnetz Averon, Arven-Widerspruch, Knotenhalle |
| Stabshauptmann | Knotenrohr, Kurzes Rohr, Lagefeuer, Melderband, Neue Lage, Offenes Gerät |
| Major | Nordmark-Rohr, Frühwarnbatterie, Lokalisierungsbatterie, Sandtarnstreifen, Sensor-Knoten, Verlustliste |
| Oberstleutnant | Schnellfeuerwerfer, Kurzkrieg-Wagen, Lydon-Träger, Werkhöfe Novaris, Datenflut, Netzimpuls |
| Oberst | Olivgrüner Panzerkeil, Verbindungskette, Aufklärungsspähwagen, Schnelle Verlegung, Land vor See, Lydon-Werk |
| Brigadegeneral | Funkpanzer, Leichter Netzwagen, Offenes Feuer, Kurzer Befehl, Kurzer Schlag, Westhaven-Lager |
| Generalmajor | Lageoffizier, Frühwarntrupp, Bodenlinie, Plattenträger, Schnellfeuergewehr, Netzprüfung |
| Generalleutnant | Schnelle Hand, Verbindungskompanie, Rasterpanzer, Quellenmappe, Zielmarker, Nordfall-Übung |
| General | Lokalisierbatterie, Westhaven-Batterie, Zeitgesteuerte Präzisionsrakete, Frühwarnnetz, Initiative ergreifen, Sensorkette |
| Generaloberst | Ed Ruh, Frühstoß, Lina Nov, Zeitgewinn, Spähschlag, Offene Lagezentrale |
| Feldmarschall | Zeitkeil, Werkhof-Nov, Netzkommando, Ortungsbefehl, Verbindungssiegel, Kurzer Schutz |
| Generalfeldmarschall | Aufklärungspanzer, Novaris-Kolonne, Republikanische Antwort, Gebundene Verbindung, Lokalisierter Großschlag, Verbindungsnetz |

#### 5.3.2 Caldris (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Ruheposten, Wachablösung, Registrierter Schützenzug, Meldezug, Formularspäher, Verbandswechsel, Erholung, Aktenzeichen, Verbandskasten, Aktenlage |
| Oberfähnrich | Biometrie-Melder, Etappenwache, Sanitätstrupp, Frist, Anstaltsstoff, Feind aufgeklärt |
| Leutnant | **Ruhebatterie**, Schildwall-Zug, Aktenblick, Stabilität, Verband, Biometrieband |
| Oberleutnant | **Etappenwagen**, Meldeläufer, Sanitätsaufklärer, Fürsorgemeldung, Nachtlager, Ruheabzeichen |
| Hauptmann | Ruhezug, Deckungsfeuer, Lückenhof-Geschütz, Schild heben, Schutzschild leicht, Feldbäckerei |
| Stabshauptmann | Seren-Kaliber, Abschnittsmörser, Schutzfeuerbatterie, Lagergepäck, Gemeinschaftsküche, Notfallpack |
| Major | Versorgungskeil, Wohnblock-Riegel, Zuteilungsräumer, Rastabzeichen, Sanitätszelt, Sicherheitsforum |
| Oberstleutnant | Bergepanzer Caldris, Sanitätspanzer, Grünfeld-Rohr, Umverteilung, Wohnzuteilung, Genesene zurück an die Front |
| Oberst | Notfallträger, Pia Lück, Etappenpanzer, Schildplatte, Schutzfeuer, Verbandspäckchen |
| Brigadegeneral | Schildreihe, Sperrfeuer Fürsorge, Ringwächter, Rückruf, Versorgungspunkt, Zuteilung |
| Generalmajor | Etappenbeobachter, Seren-Zug, Genesene Kompanie, Bajonett der Genesenen, Lücke schließen, Meldung |
| Generalleutnant | Schildträger, Sperrfeuer-Etappe, Defensivbatterie, Rastpause, Rastgepäck, Schutzplane |
| General | Alm Ser, Forumspanzer, Klinikschild, Etappe sichern, Genesung, Ruhe vor dem Schlag |
| Generaloberst | Schildwagen, Kontrollsalve, Schildgarde, Vollschutzweste, Gesundheim, Feldklinik |
| Feldmarschall | Schlag nach der Genesung, Vollschutz, Genesener Hauptmann, Ruhezone, Etappenschutz, Ruhezeichen |
| Generalfeldmarschall | Schildwall, Panzerschild Caldris, Oberste Fürsorge, Wall aus Schilden, Vollständige Ruhe, Unantastbare Etappe |

#### 5.3.3 Dargan (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Hauswächter Brunn, Zeilenträger, Schuldner-Kompanie, Hofwache Auenheim, Selm-Läufer, Aufruf der Pflicht, Abstrich, Registerpanzerung, Kaderabzeichen, Abschrift |
| Oberfähnrich | Buchprüfer, Vorleser Kalden, Kaderzug, Stundung, Haftung übernehmen, Kader nachführen |
| Leutnant | **Zielbatterie**, Zeilenvollstrecker, Abschriftleser, Nussbrauner Uniformrock, Schuldmarke, Aufgelaufene Schuld |
| Oberleutnant | **Haftungspanzer**, Datums-Melder, Feldregistrator, Fällige Zahlung, Fälligkeitsmarke, Halle Kalden |
| Hauptmann | Registerwache, Fälligkeitsfeuer, Manschetten-Batterie, Hausblatt, Kai Brunn, Keine Streichung |
| Stabshauptmann | Vorlesefeuer, Zeilenrohr, Registermörser, Lehrbach, Manschette des Hauses Still, Stellung halten |
| Major | Mahr-Geschütz, Eintreibungsbatterie, Brunn-Keil, Haftungsschild, Registerprüfung, Zeile setzen |
| Oberstleutnant | Kai-Keil, Nussbrauner Panzerwagen, Kadersturm, Schuldakte, Haussiegel, Offene Rechnung |
| Oberst | Tilgungswagen, Namenschuss, Aufrufpanzer, Staffelung, Versorgungszeile, Diktiergerät |
| Brigadegeneral | Haftungsstoß, Gegenaufklärer, Haus Still, Vorlesehof, Tilgung, Namenhof |
| Generalmajor | Schuldeneintreiber, Namenhof-Schütze, Schuldnerzug, Abschriftmappe, Buchungsstempel, Aufruf |
| Generalleutnant | Haftungsgemeinschaft, Vollstrecker, Terminkeil, Kal-Feder, Markierter Schlag, Vollstreckungsklinge |
| General | Abschlussgeschütz, Kalden-Batterie, Abschlussfeuer, Herberge Kalden, Markt Mahr, Haftungskasse |
| Generaloberst | Abschlusswagen, Hauptmann Kader, Schreiberin Kal, Zeile schließen, Abschlussbuchung, Gezielter Zugriff |
| Feldmarschall | Schuldbrecher, Hauptbuchhalter, Batterie der gebundenen Häuser, Schuldregister, Ältere Forderung, Schuldzeichen |
| Generalfeldmarschall | Zielangriff-Keil, Buchhalterpanzer, Kaderkolonne, Schuldblatt, Endabrechnung, Das Große Buch |

#### 5.3.4 Eldran (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Kronenwache, Parlamentsbote, Sperrzug Weißdorn, Auffangposten, Schulrain-Läufer, Kronweisung, Auffangbefehl, Spiegel der Krone, Kronhelm, Zeughaus Brückenau |
| Oberfähnrich | Markenläufer, Kronlinie, Landsturm Kronfeld, Zwei Hände, Halten und warten, Kronsiegel der Wacht |
| Leutnant | **Auffangbatterie**, Gassenmelder, Markenspäher, Pionierschaufel, Sperrdraht-Satz, Kronakte |
| Oberleutnant | **Stellungspanzer**, Wachtturmposten, Pioniere der Grenzmark, Doppelhaus, Flusshof, Haushaltsdebatte |
| Hauptmann | Gegenstoßreserve, Grenzreiter, Lafettenwacht, Markenkragen, Ölflasche, Halt in Steingrün |
| Stabshauptmann | Dauerrohr, Markengeschütz, Zeughausrohr, Auffangstellung, Feldlazarett der Krone, Hofbericht |
| Major | Grenzhaubitze, Kronmörser, Sperrfeuerbatterie, Sperre verstärken, Gegenruf, Gleichmäßiger Ruf |
| Oberstleutnant | Auffangkeil, Flussufer-Keil, Gegenstoßwagen, Grenzmarke, Kronland-Hof, Lichthofen |
| Oberst | Markenwagen, Kronwagen Wacht, Tomas Lenn, Parlamentsgasse, Sperrenkette, Steingrünmantel |
| Brigadegeneral | Reservekette Erlen, Auffangfeuer, Grenzaufklärer, Zeughausschlüssel, Mine im Weg, Bindungszeichen |
| Generalmajor | Doppelhaus-Linie, Zeughauszug, Gebundene Kompanie, Bajonett der Garde, Kronbanner, Bindungstag |
| Generalleutnant | Haustruppe, Kundschafter der Krone, Kronland-Panzer, Nachtstellung, Parlamentsstempel, Stille Ämter |
| General | Brückenau-Batterie, Sperrfeuer, Burgfeuerstellung, Gegenstoß aus der Reserve, Königlicher Befehl, Kronrat tagt |
| Generaloberst | Doppelstellung, Marei Aure, Bollwerkwagen, Auffanglinie, Kronengegenstoß, Pionierdepot |
| Feldmarschall | Zeughausmeister, Garde der Kontinuität, Kronarsenal, Sperrgürtel, Doppelhaus-Siegel, Später Stoß |
| Generalfeldmarschall | Gegenstoßkeil, Königliche Antwort, Marschall des Hauses, Dauerstellung, Antwort der Krone, Gebundene Front |

#### 5.3.5 Karsk (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Maßtrupp, Maßzug, Keilspitze, Verbindungstrupp, Kunstauge, Wundverschluss, Durchbruch, Blutbeutel, Feldverband, Implantatlager |
| Oberfähnrich | Leistungszähler, Leistungsmesser, Stoßgruppe, Blutstiller, Filterpatrone, Maßplakette |
| Leutnant | **Durchbruchsfeuer**, Ausfallreserve, Filtergrenadiere, Nervenklemme, Notimplantat, Schmerzstoß |
| Oberleutnant | **Stoßkeil**, Optimierter Stoßtrupp, Nervenspäher, Schnittkabel, Sezierstation, Kampfimplantat |
| Hauptmann | Kurzfeuerwerfer, Filterstellung, Filterwerk-Rohr, Prothesen-Nachlieferung, Stimulans, Stoßbajonett |
| Stabshauptmann | Implantatrohr, Maßbatterie, Schmerzfeuer, Verlustquote, Durchbruchspunkt, Prioritätsmedizin |
| Major | Öffnungsbatterie, Ersatzkeil, Filterpanzer, Schmerzchip, Servogurt, Weiter |
| Oberstleutnant | Nervenpanzer, Knochenkette, Biometriespäher, Weiterkämpfen-Protokoll, Zweiter Stoß, Filtermaske Karsk |
| Oberst | Leichter Stoßwagen, Maßpanzer, Knochenbatterie, Körper über Gewissen, Leistungsprotokoll, Nervenimpuls |
| Brigadegeneral | Keilspitze Karsk, Schnitt-Melder, Stoßlotse, Nervenverstärker, Leistungstafel, Offene Wunde |
| Generalmajor | Vermessungszug, Schwere Stoßgruppe, Durchbruchszug, Notersatz, Keilbefehl, Stoßklinge |
| Generalleutnant | Implantatkompanie, Maßschlagrohr, Chirurgenrat, Stoßleitung, Wartungsplatte, Durchbruch erzwingen |
| General | Leistungspanzer, Wartungskolonne, Durchbruchwagen, Endoskelett, Lücke reißen, Dosierter Schlag |
| Generaloberst | Stoßfeuer, Chefarzt der Optimierung, Unermüdliche, Muskelservo, Offene Front, Implantatwerk |
| Feldmarschall | Massenstoß, Stoßleitfeuer, Systemstoß, Medizinisch-technische Kette, Stoßtruppbefehl, Weiter vorwärts |
| Generalfeldmarschall | Stoßleitpanzer, Maßoffizier, Letzter Stoß, Der eine Stoß, Körper als System, Stoßzentrale |

#### 5.3.6 Lyr (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Passmiliz, Talwache, Passhüter, Wächter am Grat, Abschriftblick, Signalfeuer, Stilltal abriegeln, Leseklammer, Talposten, Hangstellung |
| Oberfähnrich | Hochweide-Zug, Weideposten, Steinwerfer, Warnschuss, Engenkette, Ruf der Leser |
| Leutnant | Eidgenossen, **Bergmörser**, Bergführer, Rückzug nach Hause, Schieferumhang, Schonung |
| Oberleutnant | **Tunnelkeil**, Hangläufer, Gamsjäger, Steinwall, Tunnelnetz, Bundesnadel |
| Hauptmann | Eidhof-Kaliber, Nachtengen, Signalfeuer-Rohr, Verteilte Vorräte, Warnfeuer, Zweite Linie |
| Stabshauptmann | Steinschlag-Batterie, Talbatterie, Aschen-Kette, Aus der Deckung, Bergmantel, Bergquelle |
| Major | Engenwalze, Hangpanzer, Bergkette, Eidring, Pass entdeckt, Steinschleuder |
| Oberstleutnant | Talpanzer, Zugangswächter, Passzoll-Rohr, Talabzeichen, Talruf hören, Eidkopie |
| Oberst | Warnfeuerstellung, Leserbach-Keil, Mar Aschen, Eidstempel, Hangladung, Nachbarhilfe |
| Brigadegeneral | Felskeil, Stilltal-Schützen, Lauernde Schützen, Pass öffnen, Tunnelplatte, Geröllhagel |
| Generalmajor | Pfadwächter, Schieferjackenzug, Verteilte Posten, Zerstreute Posten, Steinwurf, Nadelöhr |
| Generalleutnant | Talrufer, Talbruck-Geschütz, Warnsalve, Passbüchse, Hinterhalt, Passoptik |
| General | Jona Leserbach, Passhaus-Schild, Steinriegel, Steinschlag, Kletterausrüstung, Passsperre |
| Generaloberst | Engpasswagen, Passfeuer, Eidträger, Aus dem Hinterhalt, Lesehof, Engen und Pässe |
| Feldmarschall | Enger Weg, Echo der Täler, Letzter Pass, Talbund, Auf der Lauer, Verstreute Posten |
| Generalfeldmarschall | Talruf, Pass ohne Wiederkehr, Passwache Ältester, Passwache, Lawine, Der Eid der Täler |

#### 5.3.7 Merovan (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Staubrain-Zug, Ablösungstrupp, Kaikompanie, Südmark-Schützen, Fahrplanblick, Schichtablösung, Wachwechsel, Lizenzsiegel, Wartezettel, Feldküche |
| Oberfähnrich | Wegkundschafter, Garnison Weg Sieben, Kolonnenschützen, Lizenzhof, Warteblatt, Aktenklammer Kronenhof |
| Leutnant | **Postenmörser**, Verlegungskompanie, Warteblatt-Läufer, Etappenplatte, Kai halten, Fernkampf-Munitionskiste |
| Oberleutnant | **Haltepanzer**, Wegspäher, Verzögerungsfeuer, Geleitfahrt, Marschkette, Neuviertel-Tisch |
| Hauptmann | Wegposten, Etappenmelder, Kai-Batterie, Sofortgenehmigung, Erreichbarkeitsstempel, Fehlstimme |
| Stabshauptmann | Nachtkai, Straßenfeuer, Achsenfeuer, Wegweiser, Erneute Verzögerung, Ader offen halten |
| Major | Kolonnenpanzer, Port-Meris-Keil, Achsenkolonne, Garnison versorgen, Garnisonsgewehr, Haltespaten |
| Oberstleutnant | Etappenkeil, Staubrain-Rohre, Wegbatterie, Kolonne nachziehen, Marschgepäck, Posten halten |
| Oberst | Hafenring-Walze, Abgeordneter Luc, Reservelinie, Postenhelm, Umgruppieren, Wegpunkt melden |
| Brigadegeneral | Achsenkeil, Wartebach-Wache, Lizenzmelder, Wegsperre, Sandtarnung, Ersatzpaspel |
| Generalmajor | Achsenbeobachter, Paspelzug, Ausharrende, Verbindungsstraße, Kai-Optik, Kolonnenpanzerung |
| Generalleutnant | Keilhaltzug, Kronenhof-Kaliber, Lizenzsalve, Wegkarte, Haltepunkt, Marschordnung |
| General | Haltefeuer, Brückenkopf, Kai-Leutnant, Munitionskai, Umgruppierung, Keil gestoppt |
| Generaloberst | Neuport-Schild, Wegsperrwagen, Garnisonsälteste, Nachdrücken, Straßenfreigabe, Postenkette |
| Feldmarschall | Wegschlag, Stellung am Wegende, Letzte Stellung, Wegdepot, Durchhaltebefehl, Truppenverlegung |
| Generalfeldmarschall | Offener Weg, Freigehaltene Achse, Wegpunktkommando, Nachschubader, Halt um jeden Preis, Lebensader Merovan |

#### 5.3.8 Namar (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Entsatzposten, Entsatztrupp, Kaiwache, Hafenposten, Restzähler, Ohne Rangabzeichen, Anteil abgeben, Dunkelblauer Rock, Kaikiste, Bahnstadt-Lager |
| Oberfähnrich | Schnelle Entsatzgruppe, Hafenlotse, Hafenarbeiter-Miliz, Gemeinsamer Feind, Kranzeichen, Markt halten |
| Leutnant | **Kaibatterie**, Kaischützen, Konvoiaufklärer, Mole schließen, Volle Ladung, Logistikchaos |
| Oberleutnant | **Entsatzkolonne**, Lagerwurf, Schiffsmörser, Hafenfeuer, Konvoi durchbringen, Restlieferung |
| Hauptmann | Schmugglerzug, Wegmelder, Zollspäher, Bahn frei, Fahrplan, Hafenlieferung |
| Stabshauptmann | Bahnfeuer, Hintermark-Rohr, Hafenbatterie, Marinekragen, Maris-Halle, Restgutschein |
| Major | Konvoifeuer, Bahnstadt-Keil, Lagerwagen, Versorgungsschiff, Aus vollen Lagern, Hafenhelm |
| Oberstleutnant | Solkai-Träger, Straßenriegel, Kaipanzer, Kaipanzerung, Nachschub, Schmuggelware |
| Oberst | Lieferketten-Panzer, Gassenfeuer, Volle Front, Signalpistole, Nachschubboot, Solkai-Werft |
| Brigadegeneral | Ren Zoll, Containerpanzer, Kaihof-Zug, Zollsäckchen, Kai verteidigen, Lieferung eingetroffen |
| Generalmajor | Wegtruppe, Kaihof-Auge, Konvoischutz, Ladungsliste, Hafenkran-Haken, Gelieferte Waffe |
| Generalleutnant | Kaispitzel, Hafenregiment, Entsatzpanzer-Bataillon, Entlastung, Entsatz rufen, Wegjacke |
| General | Volle Kolonne, Entsatzrohr, Kleinkai-Salve, Ganze Schiffsladung, Hilfe vom Kai, Lager der Vollen Front |
| Generaloberst | Ada Mar, Entsatzwagen, Hafengeschütz, Hafenkontor, Speicher am Hafen, Gewaltmarsch |
| Feldmarschall | Hafenbund-Garde, Schlag der Ankunft, Entsatzschlag, Nachschubstrang, Letzte Lieferung, Entsatzpaket |
| Generalfeldmarschall | Hafenmeister, Kaiherr-Panzer, Lieferung trotz allem, Offener Kai, Großer Konvoi, Unverschlossener Kai |

#### 5.3.9 Orthea (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Messau-Fuß, Probenzug, Kreuzpeilungstrupp, Fachtrupp, Trotzmelder, Quelle nennen, Trotz, Messgerät, Zielmarkierer, Messau-Bank |
| Oberfähnrich | Unterschriftswache, Messkette Alpha, Probenträger, Nachmessen, Aufdecken, Irrtum eingestehen |
| Leutnant | **Punktfeuerbatterie**, Lokalisierer, Klinikwache, Zielmarkierung, Abbruchregel, Fachprüfung |
| Oberleutnant | **Messpanzer**, Nachmessbatterie, Probenheim-Rohr, Feldprotokoll, Institutsgürtel, Ortungsband |
| Hauptmann | Beobachter, Peilstation mobil, Abbruchsalve, Probenkoffer, Sensorbrille, Technische Linie |
| Stabshauptmann | Punktrohr, Randmess-Kaliber, Präzisionsmörser, Befehl abzeichnen, Zahlenhof, Zweite Messung |
| Major | Messwagen, Modellträger, Sensorkeil, Einzelziel-Salve, Feldlaborkoffer, Klarstellung |
| Oberstleutnant | Werkbach-Riegel, Feldversuch Kette, Leichter Probenwagen, Laborversorgung, Messgewehr, Messung |
| Oberst | Colin Abweich, Fachoffizier, Probenpanzer, Nachbesetzung nach Maß, Optik Feinmessung, Peilantenne |
| Brigadegeneral | Linieninfanterie, Modellprüfer, Methodenspäher, Zielkorrektur, Laborzelt, Methodenblatt |
| Generalmajor | Beobachterkette, Abweich-Zug, Präzisionsschützen, Probennetz, Abbruchsiegel, Leitrechner |
| Generalleutnant | Feuerleitbatterie, Feuerleitstand, Zielrechnungsrohr, Versuchsabbruch, Verdeckte Prüfung, Erkenntnisvorsprung |
| General | Abbruchkeil, Asteron-Schild, Nera Aster, Gemessener Schlag, Laborpanzerung, Zielrechner tragbar |
| Generaloberst | Zielrechner-Wagen, Leitender Vermesser, Institut der Erkenntnis, Tiefklinik, Saal der Unterschrift, Klinikverfahren |
| Feldmarschall | Gesamtlagebild, Zielrechnung, Volle Sicht, Messnetz, Peilung, Punktvisier |
| Generalfeldmarschall | Zentrale Feuerleitung, Einzelschuss, Einzelschusspanzer, Punktziel, Volltreffer berechnet, Rechenzentrum Orthea |

#### 5.3.10 Ossaria (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Namenszug, Totenwache, Erbzug der Toten, Grabwacht, Namensblick, Verlust wird Deckung, Abberufung, Erinnerungsmarke, Namensschild, Bergungspunkt |
| Oberfähnrich | Grabsucher, Namensträger, Wallbauer, Korrigieren, Schmiedehammer, Schutzblatt |
| Leutnant | **Abnutzungsbatterie**, Grenzmelder, Linsenläufer, Gedenkmarke, Bergung, Feldschmied |
| Oberleutnant | **Plattenwagen**, Grenzhof-Schützen, Trauerzug, Grenze halten, Helles Amt, Hof der Namen |
| Hauptmann | Kareth-Kaliber, Nahbereichsmörser, Totenglocke, Knochenplatte, Linse, Maskenplatte |
| Stabshauptmann | Bergungsbatterie, Marenfeld-Geschütz, Schmiedefeuer-Rohr, Personalvorschrift, Panzerplattenausgabe, Reihenfolge |
| Major | Grenzplatte, Knochenkeil, Werkhof-Schild, Schmiedefeuer, Ahnen rufen, Grabklinge |
| Oberstleutnant | Eron-Träger, Stellungsbeobachter, Valeris-Rohr, Namensplatte, Prozession der Namen, Rüstung flicken |
| Oberst | Linsenpanzer, Retter Grenz, Abnutzungskette, Jeder Meter zählt, Totenehre, Totenschild |
| Brigadegeneral | Ahnenschmiedwagen, Steinbrunn-Lehrling, Hofspäher, Plattenrüstung, Werkvertrag, Gepanzerter Vorstoß |
| Generalmajor | Totenwall-Keil, Plattenzug, Ahnenkompanie, Kein Heldengedenken, Knochennagel, Untersuchung |
| Generalleutnant | Plattenträger-Zug, Zeichendeuter, Schutzsalve, Ahnenrüstung, Aufruf der Namen, Plattenschutz |
| General | Wallfeuer, Altenfeld-Riegel, Ina Oss, Rüstkammer der Toten, Ahnentafel, Wall verstärken |
| Generaloberst | Ossar-Walze, Totenwallpanzer, Untersuchungssalve, Namensliste, Schwere Platte, Ahnenhalle |
| Feldmarschall | Wächter der Namen, Letzte Platte, Namensruf-Batterie, Namensruf, Zermürbung, Panzerstiefel |
| Generalfeldmarschall | Ahnenschmied, Unbrechbare Platte, Schmied der Erinnerung, Die Toten auf der Rüstung, Totenwall, Wall der Gefallenen |

#### 5.3.11 Sahr (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Flankenläufer, Kolonnenwache, Karawanenzug, Straßenmeister, Abseitsläufer, Stoß von der Seite, Umwegbefehl, Marktvertrag, Packsattel, Doppelkolonne |
| Oberfähnrich | Navigator, Flussläufer, Handelsfrontmiliz, Sandmantel, Tuchknoten, Umschlagbefehl |
| Leutnant | **Linienfeuer**, Linienzug Sahr, Pfadfinder, Handelsrabatt, Strömung nutzen, Uferversorgung |
| Oberleutnant | **Flankenkeil**, Karawanenspäher, Flusskundschafter, Durchlass, Fristtafel, Handelskette |
| Hauptmann | Flussmörser, Marktgeschütz, Routenwache, Linienknoten, Meilenstein, Pfadöffnung |
| Stabshauptmann | Umschlagwagen, Flusskette, Linienrohr, Umschlagplatz, Wasserstelle, Zollzeichen |
| Major | Sarun-Batterie, Straßenwurf, Routenbatterie, Flankenklinge, Flussmantel, Leichtes Gepäck |
| Oberstleutnant | Pfadkeil, Knotenwagen, Lagerkeil, Neue Route, Routenkarte, Doppelumgehung |
| Oberst | Handelswagen, Durchlassfeuer, Umgehungsbatterie, Satteltasche, Passdurchlass, Vorratshalle |
| Brigadegeneral | Hesse Sar, Meldekarawane, Uferkeil, Wegmarke, Fluss überqueren, Linie binden |
| Generalmajor | Hauptkolonne, Straßenbataillon, Flankenstoß-Kompanie, Handelsschild, Weg abschneiden, Nachtumgehung |
| Generalleutnant | Umgehungstrupp, Routenspäher, Flankenpanzer, Offener Knotenpunkt, Passschlüssel, Umschlagzentrale |
| General | Vorratsrohr, Doppelkolonnen-Keil, Lotte Knoten, Routennetz, Schwimmpanzerung, Seitenweg |
| Generaloberst | Linienbatterie, Wegsperrenbatterie, Karawanenmeister, Linienhalt, Umgehungsmarsch, Vertragsnetz |
| Feldmarschall | Umgehungspanzer, Flankenmeister, Batterie der weiten Wege, Flusssperre, Endlose Kolonne, Weite Umgehung |
| Generalfeldmarschall | Flankenstoß, Kolonne ohne Ende, Herr der Routen, Die große Umgehung, Handelsfront, Gilde der Routen |

#### 5.3.12 Theryn (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Speerspitzenwelle, Pflichtzug, Nachfolgende Welle, Vorderste Welle, Wellenmelder, Kampfruf, Marschorder, Feldabzeichen, Gebetswimpel, Lagerprediger |
| Oberfähnrich | Nachrückzug, Dritte Welle, Eiferer, Rekrutenwelle, Sammelsignal, Feldstandarte |
| Leutnant | **Sturmfeuer**, Passläufer, Ritusspäher, Eifer, Lücke füllen, Märtyrersegen |
| Oberleutnant | **Wellenpanzer**, Glaubensmelder, Pilgerkundschafter, Pilgerschild, Feldaltar, Kettengebet |
| Hauptmann | Glockenbatterie, Sammelfeuer, Glaubenskette, Nachrückbefehl, Opfergabe, Sammelfahne |
| Stabshauptmann | Maßfeuer, Ordnungsbatterie, Pflichtsalve, Sammelplatz, Werkhof, Alle sind gerufen |
| Major | Werkbatterie, Wellenmörser, Genossenschaftskette, Bannerstange, Eiferklinge, Gebet vor der Schlacht |
| Oberstleutnant | Pflichtpanzer, Balkenwagen, Werkspanzer, Glaubenszeichen, Breite Front, Genossenschaftslager |
| Oberst | Pilgerwagen, Weihegeschütz, Wellenkeil, Glaubenssegen, Ritusnennung, Volkszorn |
| Brigadegeneral | Reliquienpanzer, Folgewelle, Bannerträger, Zentralratsplan, Welle binden, Blutzeugnis |
| Generalmajor | Seher der Pflicht, Sturmkolonne, Geweihte Linie, Sturm der Gläubigen, Blutbanner, Sturmglocke |
| Generalleutnant | Bannerläufer, Maßkommandant, Brandungsbatterie, Sturmleiter, Gebetsband, Pflichtruf |
| General | Vorbereitungsfeuer, Glaubenszeuge, Pflichtkeil, Balkenschild, Glaubensfahne, Der eine Schlag |
| Generaloberst | Sturmwagen, Eifererzug, Sturmführer, Reliquie, Volksaufgebot, Stiller Widerstand |
| Feldmarschall | Heilige Front, Massenschlag, Ruf über das Feld, Sturmlauf, Ruf zum Aufgebot, Banner der Pflicht |
| Generalfeldmarschall | Rituspanzer, Panzer des Aufrufs, Hohe Priesterschaft, Letzter Ruf, Heilige Woge, Glaubensaufgebot |

#### 5.3.13 Vael (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Werkschutz, Schichttrupp, Depotwache, Kontingentlinie, Lagebild, Nachschubstoß, Kettentausch, Ersatzkette, Liefermarke, Auftragsring |
| Oberfähnrich | Lieferkompanie, Stellungshalter, Verbrauchsspäher, Nüchterne Jacke, Werkalarme, Werkssiegel |
| Leutnant | **Dauerfeuer**, Zielmesser, Zielerfasser, Munitionsschub, Reparatur im Feld, Splitterhagel |
| Oberleutnant | **Serienpanzer**, Reparaturtrupp, Werkschutzzug, Werkspanzerung, Auftragsstempel, Bilanzrede |
| Hauptmann | Verbrauchsprüfer, Nachschubbatterie, Nachtlieferung, Dauerfeuerbefehl, Erzfall-Bericht, Kaliberkiste |
| Stabshauptmann | Rohrpark, Industrierohr, Munitionsmörser, Munitionsregen, Panzerplatte Serie, Lieferstopp |
| Major | Ersatzwalze, Auftragskette, Fabrikpanzer Serie Neun, Puppenstaat, Schichtplan, Sofortbestellung |
| Oberstleutnant | Industriekette, Flächenbeschuss, Walzenbatterie, Vertragsklammer, Auftragsbuch, Ersatz ab Lager |
| Oberst | Industriewalze, Quartalspanzer, Materialkeil, Ersatzrohr, Schwere Munition, Vertragsgewehr |
| Brigadegeneral | Depotläufer, Werkmeister Front, Wirtschaftsspäher, Schwarze Liste, Lieferschein eingetroffen, Quartalsende |
| Generalmajor | Bilanzsoldaten, Lieferkordon, Vertragssoldaten, Feuerleitcomputer, Zieloptik Konzern, Reaktivpanzerung |
| Generalleutnant | Aktionärsgarde, Kaliberbatterie, Werksbatterie, Rollende Walze, Feuerleitung, Flächensalve |
| General | Feuerwalzen-Rohr, Konzernverbindungsoffizier, Werkskeil, Kolonnenbruch, Endloser Munitionsgurt, Werksanzeige |
| Generaloberst | Nachlieferungswagen, Schwere Lieferung, Konzernstab, Bezahlter Treffer, Großlieferung, Munitionslager |
| Feldmarschall | Volltreffer-Haubitze, Industrieschlag, Konzernbevollmächtigter, Rüstungswerk, Materialnachschub, Nachlieferung |
| Generalfeldmarschall | Volltreffer, Kriegsaktie Panzer, Konzernfaust, Walzenfeuer, Industrielle Walze, Kriegsbörse |

#### 5.3.14 Vesper (festgeschrieben, t400)

| Rang | Neue Karten |
|---|---|
| Fähnrich (Start) | Frontwache, Täuschungszug, Scheinkompanie, Grenzwächter, Überwachungsposten, Enttarnung, Aktenbefehl, Gefälschte Marke, Schwarzes Siegel, Archive |
| Oberfähnrich | Siegelposten, Hinterhaltszug Velis, Unsichtbare Wache, Vorbereitete Lage, Olivfarbener Halt, Geheime Quote |
| Leutnant | **Scheinfeuerstellung**, Aktenleser, Stillrain-Läufer, Versorgungsnacht, Schalldämpfer, Schattenoperation |
| Oberleutnant | **Attrappenwagen**, Ämterlande-Geschütz, Systemmörser, Doppelzüngigkeit, Gegenzug, Ohne Befehlshaber |
| Hauptmann | Systemtreue Linie, Gegenlage-Melder, Aktenwagen, Lesegerät, Markt von Velis, Siegelwerk |
| Stabshauptmann | Schattenmelder, Falschfeuer, Grenzfeuer, Kragen der Familie Still, Unscheinbarer Mantel, Velis-Front |
| Major | Siegelrohr, Kurzrohrgeschütz, Archivkeil, Falsche Meldung, Falsche Papiere, Systemausweis |
| Oberstleutnant | Lagepanzer, Siegelwagen, Scheinkeil, Verdeckte Vergünstigung, Fallakte, Grenzsiegel |
| Oberst | Täuschungspanzer, Leerschuss, Abriegelungsbatterie, Hinterraum, Siegelstadt, Ausgelegter Köder |
| Brigadegeneral | Schattenkeil, Desinformanten, Falschmeldungsspäher, Systemzugriff, Tarnanzug Velis, Aktenmappe |
| Generalmajor | Siegelmeister, Doppelrede-Linie, Stillheim-Wache, Verborgener Zug, Vel-Stempel, Zwei Lagebilder |
| Generalleutnant | Abriegelungstrupp, Doppelagent, Doppelaktenwagen, Doppeltes Spiel, Hinterhaltsmesser, Kessel schließen |
| General | Abriegelbatterie, Riegelfeuer, Abriegelwagen, Störsender, Ämterlande, Stillheim |
| Generaloberst | Ivo Vel, Nila Still, Riegelwagen, Abriegelungsbefehl, Scheinangriff, Systemarchiv |
| Feldmarschall | Velis-Batterie, Operationsleitung Vesper, Systemantwort, Desinformationsnetz, Falsche Akte, Lagezeichen |
| Generalfeldmarschall | Scheinschwerpunkt-Keil, Velis-Kolonne, Spielmeister, Der große Bluff, Lagebrett, Das Spiel des Systems |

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
| K2 | Handgeprüfte Pläne für die übrigen 14 Nationen, Kampagnen-Übersicht aller Nationen (Tabellen 5.1–5.3), Nationswahl alphabetisch | **v0.726 gebaut** (t400) |
| K3 | Fähigkeiten und Medaillen (Belohnungen außerhalb der Karten), Kartenfreischaltung sichtbar in der Bibliothek | offen |
| K4 | Diplomatie-Soforteinsätze (neue Karten und Effekte) | offen |
| K5 | Feldzug-Karte mit Verzweigungen, Missions-Modifikatoren je Rang | offen |
| K6 | Balance-Läufe der Kampagne (Bot gegen Bot je Rang) | **v0.728 gemessen und nachgebessert** (t402): Auto-Deck mit Silber/Gold, Gegnerdecks nach Rang; Feldzug-Siege Fähnrich 12,2 % → 32,8 %, Major 6,3 % → 37,8 %, GFM 10,9 % → 32,8 % |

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
