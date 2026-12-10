# Kampagnen-Modus – Konzept (aufbauend auf dem Roguelite)

**Stand:** 10.12.2026 (Berlin), t369, als reine Doku-Version 0.692
**Status:** Konzept, **noch kein Spielcode**. Werte mit **(vorläufig)** sind Vorschläge des Bots und brauchen die Bestätigung des Projektleiters.
**Grundlage:** [ROGUELITE_MODUS.md](ROGUELITE_MODUS.md) (Roguelite-Kern, Versionen 0.684–0.690), [ROGUELIKE_KAMPAGNE_PLAN.md](../ROGUELIKE_KAMPAGNE_PLAN.md) (Plan vom 04.12.2026), der tatsächliche Datenbestand (Abschnitt 2) und die Vorgabe des Nutzers vom 10.12.2026 (sinngemäß): Der Roguelite ist der Kern; darum herum entsteht für jede der 16 Nationen eine Kampagne. Man startet als Fähnrich mit wenigen Truppen und erweitert sie von Sieg zu Sieg. Freigeschaltet werden Fähigkeiten, Einheiten, militärische Zweige (Truppengattungen) und diplomatische Optionen, dazu Karten, Booster Packs und Medaillen. Der Charakter steigt im Rang auf; die vorhandenen Offiziersporträts haben 16 Rangstufen je Nation mit sichtbarer Uniform-Aufwertung.

## 1. Kurzfassung

- **Der Roguelite bleibt der Kern.** Ein Roguelite-Lauf (7 Knoten, Startdeck 20 + 1 Doktrin) ist in der Kampagne ein **Feldzug**.
- **Die Kampagne ist eine Laufbahn über mehrere Feldzüge.** Sie ist an eine Nation und an eine Offiziersakte gebunden. Zwischen den Feldzügen bleiben ein **Armeebestand** (Karten, die man besitzt) und der **Rang**. Beides wächst von Sieg zu Sieg.
- **Start:** Fähnrich, **15 Karten + 1 Doktrin**, nur der Startzweig der Nation und Logistik.
- **Fortschritt:** Verdienst aus Siegen → Ränge (16 Stufen, das Porträt wird sichtbar prächtiger) → Freischaltungen (Zweige, Karten, Fähigkeiten, Diplomatie, Medaillen, Booster).
- **Niederlage:** Der Feldzug endet wie im Roguelite. **Alles Dauerhafte bleibt** (Bestand, Rang, Freischaltungen). Nur der Lauf-Fortschritt des gescheiterten Feldzugs ist verloren.
- **Pro Nation** gibt es eine Vorlage mit Daten (Startzweig, Gegnerreihenfolge, Texte aus der Lore). Es sind keine 16 handgeschriebenen Geschichten nötig.

## 2. Was es schon gibt (Datenbestand, geprüft am 10.12.2026)

| Baustein | Stand | Nutzen für die Kampagne |
|---|---|---|
| Roguelite-Logik `web/js/data/roguelite.js` | Lauf mit 7 Knoten, Startdeck 20 + 1 Doktrin, Belohnung „1 aus 3“ (Elite „1 aus 4“), Rast, Speichern je Offiziersakte (`dc_roguelite`) | Ein Feldzug = ein Lauf. Wiederverwendbar: `buildNode`, `MODIFIERS`, `rollRewards`, `chooseReward`, `encounterFor`, `load`/`save` |
| Knotendefinition | `{ type, tier, nation?, deckSize?, doctrines?, bot?, modifiers? }` | Eine Mission ist eine Knotendefinition; eine feste Gegnernation ist schon möglich (`nation`) |
| Modifikatoren | `boss_vp6` (6 Siegpunkte zum Sieg), `plus_ap` (+1 AP pro Zug, beide Seiten) | Missionsregeln, z. B. erschwerte Bosse; „+1 AP“ nur als Modifikator, keine allgemeine Regel |
| Nationen | 16: Steinmark, Eldran, Rothain, Averon, Orthea, Vesper, Karsk, Caldris, Theryn, Vael, Merovan, Lyr, Ossaria, Namar, Sahr, Dargan | Eine Kampagne je Nation |
| Karten je Nation | **100 Deckkarten je Nation** (60 aus dem Nationsset + 40 aus dem Nationspool), dazu 10 neutrale Karten | Freischaltbarer Kartenbestand je Nation |
| Seltenheiten je Nation | etwa Bronze 62–64, Silber 26–27, Gold 10–11 | Staffelung der Freischaltungen und Booster |
| Kartentypen je Nation | Einheiten 50, Unterstützung 12, Soforteinsätze 22, Ausrüstung 16 | Grundlage der Zweige |
| Zweige (Einheiten nach Klasse) | Infanterie etwa 12, Panzer etwa 13, Artillerie etwa 12–13, Aufklärung etwa 7, Elite etwa 5 (je Nation; Rothain/Karsk führen „Aufklärer“ und „Aufklärung“ getrennt) | Truppengattungen der Kampagne |
| Doktrinen | 36 insgesamt; jede Nation hat 2 Nationsdoktrinen (31 verschiedene); 5 weitere ohne Nation: Auswertung, Blitzkrieg, Bollwerk, Sicherer Nachschub, Tiefenverteidigung | Doktrinwahl; Diplomatie und Fähigkeiten können die 5 weiteren nutzen |
| Ränge | 16 Stufen: Fähnrich, Oberfähnrich, Leutnant, Oberleutnant, Hauptmann, Stabshauptmann, Major, Oberstleutnant, Oberst, Brigadegeneral, Generalmajor, Generalleutnant, General, Generaloberst, Feldmarschall, Generalfeldmarschall | Rangaufstieg |
| Porträts | Ölketten aller 16 Nationen, 4 Personen × 2 Uniformen × 16 Ränge, sichtbare Uniform-Aufwertung je Rang ([PORTRAIT_RANG_AUFWERTUNG.md](../technik/PORTRAIT_RANG_AUFWERTUNG.md)) | Rangaufstieg sichtbar machen |
| Offiziersakte | Der Rang ist heute **frei wählbar** (`dc_users`, Feld `rank`); es gibt keinen Erfahrungszähler | Kampagnen-Rang getrennt führen (Abschnitt 6) |
| Lore | `docs/nationen/lore_nationen/01…16`, `Raenge.md`, `Insignien.md` je Nation | Texte für Feldzüge, ohne neue Geschichten zu schreiben |
| Deckregel pro Modus | `DC_deckRulesForMode`: Gefecht 60 + 2, Roguelite 15–60 und 1 Doktrin | Die Kampagne kann die Roguelite-Regel nutzen oder eine eigene bekommen |

## 3. Begriffe

| Begriff | Bedeutung |
|---|---|
| **Lauf / Feldzug** | Ein Roguelite-Lauf: 7 Knoten (5 Kämpfe, 2 Rasten), Ende bei Niederlage oder Boss-Sieg. |
| **Kampagne** | Die Laufbahn einer Offiziersakte mit einer Nation: mehrere Feldzüge hintereinander, mit dauerhaftem Fortschritt. |
| **Armeebestand** (Bestand) | Alle Karten, die die Kampagne besitzt. Aus ihm wird das Lauf-Deck gebaut. |
| **Lauf-Deck** | Das Deck, mit dem ein Feldzug beginnt und das im Feldzug durch Belohnungen wächst. |
| **Verdienst** | Punkte für Siege; sie bestimmen den Rang. |
| **Zweig** | Truppengattung bzw. Kartengruppe (Infanterie, Panzer, Artillerie, Aufklärung, Elite, Unterstützung, Soforteinsätze, Ausrüstung), die freigeschaltet wird. |

## 4. Ablauf der Kampagne

### 4.1 Übersicht

1. Hauptmenü → **Kampagne** → Nation wählen (16). Je Nation und Offiziersakte gibt es einen eigenen Kampagnenstand.
2. Neue Kampagne: Der Offizier ist **Fähnrich**. Er erhält ein **Startkontingent** von **15 Karten + 1 Doktrin** (Abschnitt 4.2).
3. Die Kampagnenübersicht zeigt: Porträt mit aktuellem Rang, Bestand, freigeschaltete Zweige, Medaillen, den nächsten Feldzug.
4. **Feldzug starten:** Das Spiel baut das Lauf-Deck aus dem Bestand und erzeugt die Feldzugkarte (Knoten) mit fester Gegnerreihenfolge der Nation (Abschnitt 8).
5. Feldzug spielen wie im Roguelite: Gefechte, Belohnung „1 aus 3“, Rast, Elite, Boss.
6. **Feldzug gewonnen (Boss besiegt):** Belohnungen werden **dauerhaft** in den Bestand übernommen; Verdienst, Booster, Medaillen und ggf. Rangaufstieg und Freischaltungen (Abschnitte 5 und 6).
7. **Feldzug verloren:** Der Lauf endet. Bestand, Rang und Freischaltungen bleiben. Der Feldzug kann neu gestartet werden (Abschnitt 4.3).
8. Nach dem letzten Feldzug (Akt-Boss von Akt III) ist die Kampagne der Nation abgeschlossen; danach folgen freie Feldzüge (Abschnitt 4.5).

### 4.2 Start als Fähnrich

| Punkt | Vorschlag (vorläufig) |
|---|---|
| Rang | Fähnrich (R01) |
| Karten | **15 Karten + 1 Doktrin**; nur Bronze, höchstens 2 Kopien je Karte |
| Zusammensetzung | Einheiten des **Startzweigs** der Nation (Abschnitt 8) plus Logistik (Unterstützung/Ausrüstung/Soforteinsätze in kleiner Zahl), z. B. 8 Startzweig-Einheiten + 3 Unterstützung + 2 Soforteinsätze + 2 Ausrüstung |
| Doktrin | eine der beiden Nationsdoktrinen, beim Kampagnenstart wählbar (wie im Roguelite) |
| Untergrenze | Die Roguelite-Deckregel erlaubt 15–60 Karten; 15 ist die kleinste erlaubte Deckgröße. Deshalb **nicht kleiner als 15** ohne Regeländerung. |

Warum 15 statt 20: Der Roguelite startet mit 20. Die Kampagne soll mit „wenigen Truppen“ beginnen und über Feldzüge wachsen. 15 ist spürbar kleiner als 20 und bleibt innerhalb der bestehenden Deckregel.

### 4.3 Bestand und Lauf-Deck: Was bleibt nach einer Niederlage?

Vorschlag (vorläufig): **zwei Ebenen.**

| Ebene | Inhalt | Nach Sieg im Feldzug | Nach Niederlage im Feldzug |
|---|---|---|---|
| **Armeebestand (dauerhaft)** | alle Karten, die die Kampagne besitzt, mit Anzahl der Kopien | Belohnungen des Laufs, Booster und Freischaltungen kommen dazu | **bleibt unverändert** |
| **Lauf-Deck (nur im Feldzug)** | Startdeck des Feldzugs plus Belohnungen im Lauf | wird verworfen; die neuen Karten sind bereits im Bestand | **wird verworfen** (die Belohnungen des gescheiterten Laufs gehen verloren) |

- Zu Beginn eines Feldzugs wählt der Spieler sein Lauf-Deck **aus dem Bestand** (Vorschlag: automatisch ein ausgewogenes Deck aus dem Bestand, mit Knopf „Deck anpassen“). Startgröße 15; sie wächst mit dem Rang (Abschnitt 6).
- **Warum so:** Der Spieler verliert nie dauerhaft etwas; das passt zur Vorgabe „von Sieg zu Sieg erweitern“. Der Lauf selbst bleibt spannend, weil seine Belohnungen erst nach dem Boss-Sieg dauerhaft werden. Alternative (milder): Auch bei Niederlage werden die im Lauf gewonnenen Karten behalten. Siehe offene Entscheidungen.
- **Verdienst bei Niederlage:** Kleiner Trost-Verdienst für gewonnene Gefechte innerhalb des gescheiterten Feldzugs (z. B. 1 je gewonnenem Gefecht), damit kein Feldzug ganz umsonst ist (vorläufig).

### 4.4 Kampagnenstruktur: Feldzüge und Akte

Vorschlag (vorläufig): **3 Akte mit je 3 Feldzügen = 9 Feldzüge**, danach freie Feldzüge.

| Akt | Feldzüge | Rangbereich (Ziel) | Neues |
|---|---|---|---|
| Akt I – Aufstellung | 1–3 | Fähnrich → Leutnant | Startzweig, Logistik, erste Booster |
| Akt II – Erweiterung | 4–6 | Oberleutnant → Major | zweiter und dritter Zweig, Diplomatie, Fähigkeiten |
| Akt III – Entscheidung | 7–9 | Oberstleutnant → General/Marschall | Elite-Zweig, seltene Karten, Endgegner |

- Jeder Feldzug ist ein Roguelite-Lauf mit 7 Knoten. Der letzte Knoten jedes Aktes ist ein **Akt-Boss** (stärkerer Gegner, ggf. Modifikator).
- Feldzüge haben eine feste Gegnernation aus der Gegnerreihenfolge der eigenen Nation (Abschnitt 8).
- **Ein Feldzug dauert wie ein Roguelite-Lauf** (keine neue Messung).

### 4.5 Verhältnis zum freien Roguelite

| | Freier Roguelite | Kampagne |
|---|---|---|
| Start | 20 Karten + 1 Doktrin, jedes Mal neu | 15 Karten + 1 Doktrin, wächst über Feldzüge |
| Nach Niederlage | Lauf vorbei, nur Zähler | Lauf vorbei, Bestand/Rang/Freischaltungen bleiben |
| Dauerhafter Fortschritt | keiner (nur Zähler) | Bestand, Rang, Zweige, Fähigkeiten, Medaillen |
| Gegner | zufällige fremde Nation | feste Reihenfolge je Nation |
| Zweck | kurzer, wiederholbarer Lauf | lange Laufbahn mit sichtbarem Aufstieg |

- Der freie Roguelite bleibt **unverändert** und unabhängig.
- Optional (vorläufig, offene Entscheidung): Ein im freien Roguelite gewonnener Lauf gibt kleinen Verdienst für die Kampagne derselben Nation. Empfehlung: **nein** im MVP, damit die Kampagne ihr eigenes Tempo behält.

## 5. Freischaltsystem

Alle Freischaltungen hängen am **Rang** (Abschnitt 6) oder an **Feldzug-Siegen**. Der Rang ist die zentrale Leiter; Feldzug-Siege geben Verdienst und Belohnungen.

### 5.1 Truppengattungen / Zweige

Die Zweige werden auf vorhandene Kartentypen und Klassen abgebildet. Es gibt **acht Zweige**:

| Zweig | Abbildung auf vorhandene Daten | Karten je Nation (etwa) |
|---|---|---|
| Infanterie | Einheit mit Klasse Infanterie | 12 |
| Panzer | Einheit mit Klasse Panzer | 13 |
| Artillerie | Einheit mit Klasse Artillerie | 12–13 |
| Aufklärung | Einheit mit Klasse Aufklärung/Aufklärer | 7 |
| Elite | Einheit mit Klasse Elite | 5 |
| Nachschub (Unterstützung) | Typ Unterstützung | 12 |
| Befehle (Soforteinsätze) | Typ Soforteinsatz | 22 |
| Ausrüstung | Typ Ausrüstung | 16 |

- **Logistik** (Nachschub, Befehle, Ausrüstung) ist von Anfang an teilweise offen, damit das Startdeck gemischt ist. Die Einheitenzweige werden nach und nach geöffnet.
- **Start:** Startzweig der Nation (Abschnitt 8) + Logistik.
- **Freischaltung:** Mit bestimmten Rängen wird ein weiterer Zweig geöffnet (Vorschlag: Rang 3, 5, 7, 9 → vier weitere Einheitenzweige). Die Reihenfolge ist je Nation festgelegt (Abschnitt 8).
- **Wirkung:** Karten gesperrter Zweige erscheinen nicht in Belohnungen, Boostern und im Bestand. So wächst die Auswahl sichtbar.
- **Schlüsselwörter** (z. B. Stellungswechsel, Zuteilung, Staffelangriff) sind kein eigener Zweig; sie kommen mit den Karten.

### 5.2 Karten und Armeebestand

- Der Bestand enthält Karten der eigenen Nation (100) plus neutrale Karten (10).
- **Kopien:** Der Bestand darf mehrere Kopien einer Karte enthalten, höchstens das Kopienlimit (Bronze 4, Silber 2, Gold 1).
- **Quellen für neue Karten:** Belohnung im Feldzug (erst nach Boss-Sieg dauerhaft), Booster Packs, Freischaltung eines Zweigs (Grundausstattung, z. B. 3 Bronzekarten des Zweigs), Medaillen, Diplomatie.
- **Seltenheit nach Rang (vorläufig):** Früh nur Bronze; ab mittlerem Rang Silber; Gold erst in Akt III bzw. über Elite-Siege und besondere Booster.

### 5.3 Booster Packs

| Punkt | Vorschlag (vorläufig) |
|---|---|
| Inhalt | **5 Karten** je Pack |
| Herkunft | freigeschaltete Zweige der eigenen Nation + neutrale Karten |
| Seltenheit | mindestens 1 Silber ab Rang 5; Gold-Chance steigt mit dem Rang (z. B. Akt I: 0 %, Akt II: 10 %, Akt III: 20 % je Goldplatz) |
| Wann | 1 Pack nach jedem gewonnenen Feldzug; zusätzliches Pack für Akt-Boss und bestimmte Medaillen |
| Anzeige | Das Pack wird geöffnet und zeigt die Karten als Bilder (wie die Roguelite-Belohnung); alle Karten gehen in den Bestand. Optional später: 1 Karte darf gegen eine andere getauscht werden |
| Doppelte | Doppelte sind erlaubt (bis zum Kopienlimit); überzählige Kopien könnten später in eine kleine Ressource umgewandelt werden (optional) |
| Zufall | reproduzierbar aus Kampagnen-Seed + Zähler, wie im Roguelite |

Booster sind **Belohnung, kein Kauf**: Es gibt keine Echtgeld- oder Zufallskaufmechanik.

### 5.4 Fähigkeiten (Offiziersfähigkeiten)

„Fähigkeiten“ sind **Vorteile für den Feldzug**, keine Änderung der Grundregeln. Sie werden mit dem Rang freigeschaltet und vor einem Feldzug ausgewählt (Vorschlag: 1 Platz zu Beginn, bis zu 3 Plätze bei hohem Rang).

| Fähigkeit (Beispiel) | Wirkung | Umsetzung mit Vorhandenem |
|---|---|---|
| Aufklärung | Zu Feldzugbeginn eine zusätzliche Karte im Lauf-Deck aus dem Bestand | Deckaufbau |
| Nachschub | Eine zusätzliche Rast-Wahl oder bessere Rast-Gewichte | Rast-Logik |
| Planung | Einmal je Feldzug ein Belohnungsangebot neu würfeln | `rollRewards` |
| Verschanzen | Gegner-Modifikator abschwächen (z. B. Boss ohne „6 Siegpunkte“) | `MODIFIERS` |
| Doktrinlehre | Die zweite Nationsdoktrin als Alternative für den Feldzug wählen | Doktrinwahl |

- **Kein „+1 Start-AP“** und kein besserer Mulligan als Rangbonus: Das widerspricht den Festlegungen (beide Seiten 5 AP; Mulligan kostet 1 AP). Wenn überhaupt, dann nur als Missions-Modifikator.
- Fähigkeiten wirken **nur in der Kampagne** (Einzelspieler gegen Bot).

### 5.5 Medaillen

Medaillen sind **Auszeichnungen mit Bedingung**. Sie geben eine kleine Belohnung und sind in der Kampagnenübersicht sichtbar (optional später am Porträt; derzeit gibt es nur Narben-Layer).

| Medaille (Beispiel) | Bedingung | Belohnung (vorläufig) |
|---|---|---|
| Feuertaufe | erstes gewonnenes Gefecht | 1 Bronzekarte |
| Feldzug-Medaille | einen Feldzug gewonnen | Verdienst |
| Ohne Rückschlag | Feldzug ohne verlorenes Gefecht | Booster |
| Elite-Bezwinger | Elite-Knoten gewonnen | 1 Silberkarte |
| Akt-Abschluss | Akt-Boss besiegt | Booster + Freischaltung |
| Diplomat | erste diplomatische Option genutzt | kleine Belohnung |
| Ausdauer | 5 Feldzüge gespielt (auch verlorene) | Verdienst |

- Medaillen sind **einmalig** je Kampagne.
- Bedingungen nur aus vorhandenen Ereignissen (Sieg/Niederlage je Knoten, Elite, Boss), damit keine neue Auswertung im Gefecht nötig ist.

### 5.6 Diplomatie

Es gibt im Spiel **keine Diplomatie-Mechanik**. Vorschlag: Diplomatie ist ein **Freischalt- und Belohnungsweg** außerhalb des Gefechts.

| Diplomatische Option | Spielmechanisch | Vorhandene Daten |
|---|---|---|
| **Neutrale Unterstützung** | Neutrale Karten kommen in Belohnungen und Booster | 10 neutrale Karten (Bronze/Silber) |
| **Bündnis mit einer Nation** | Ein Teil der Karten einer verbündeten Nation wird freigeschaltet (z. B. 5 Karten, Bronze/Silber) und erscheint in Belohnungen/Boostern | Nationspools |
| **Fremde Doktrin** | Eine der 5 Doktrinen ohne Nation (Auswertung, Blitzkrieg, Bollwerk, Sicherer Nachschub, Tiefenverteidigung) wird als Alternative wählbar | Doktrinen |
| **Waffenstillstand** (optional) | Ein Knoten im Feldzug kann ohne Kampf gegen eine kleinere Belohnung übersprungen werden | Knotentyp „Ereignis“ (im Roguelite noch nicht vorhanden) |

- Diplomatie wird ab Akt II freigeschaltet (vorläufig).
- Verbündete Nationen: Es gibt **keine festgelegten Bündnisse** in den Daten. Vorschlag: Je Nation 2 Verbündete als Datenfeld (Abschnitt 8), vom Projektleiter zu bestätigen.
- Empfehlung: Verbündete Karten nur in kleiner Zahl zulassen, damit die eigene Nation erkennbar bleibt.

## 6. Rangaufstieg (16 Stufen)

### 6.1 Die 16 Ränge

| R | Rang | Gruppe | Sichtbar am Porträt (Kurzform) |
|---:|---|---|---|
| 01 | Fähnrich | Kadett | schlicht, matt |
| 02 | Oberfähnrich | Kadett | erste Litze, Bandschnalle |
| 03 | Leutnant | Kompanie | Offizierstuch, Silber |
| 04 | Oberleutnant | Kompanie | mehr Litzen |
| 05 | Hauptmann | Kompanie | Fangschnur, Medaille |
| 06 | Stabshauptmann | Kompanie→Stab | Stabszeichen |
| 07 | Major | Stab | Epauletten mit Fransen |
| 08 | Oberstleutnant | Stab | Halsorden |
| 09 | Oberst | Stab | Aiguillette |
| 10 | Brigadegeneral | Generalität | Gold, Bruststern |
| 11 | Generalmajor | Generalität | mehr Gold |
| 12 | Generalleutnant | Generalität | 2 Brustplaketten |
| 13 | General | Generalität | voller Goldkragen |
| 14 | Generaloberst | Generalität | 3 Plaketten |
| 15 | Feldmarschall | Marschälle | Schärpe, Marschallstäbe |
| 16 | Generalfeldmarschall | Marschälle | Amtskette |

### 6.2 Wodurch steigt man auf?

- **Verdienst** aus Siegen: gewonnenes Gefecht 1, Elite 2, Boss 3, gewonnener Feldzug zusätzlich 3 (vorläufig).
- Jeder Rang hat eine **Verdienstschwelle**. Die Schwellen steigen, damit der Aufstieg am Anfang schnell und später langsamer ist.
- Vorschlag zur Verteilung über 9 Feldzüge (vorläufig): Akt I endet etwa bei Leutnant/Oberleutnant, Akt II bei Major/Oberst, Akt III bei General bis Feldmarschall. Generalfeldmarschall ist ein Ziel für freie Feldzüge nach der Kampagne oder für sehr gute Spieler.

### 6.3 Was bringt ein Rang?

| Rang (Beispiel) | Freischaltung (vorläufig) |
|---|---|
| 02 Oberfähnrich | Lauf-Deck-Startgröße 16; 1 Booster |
| 03 Leutnant | zweiter Einheitenzweig |
| 04 Oberleutnant | 1 Fähigkeit freigeschaltet |
| 05 Hauptmann | dritter Einheitenzweig; Silber in Boostern |
| 06 Stabshauptmann | Diplomatie: neutrale Karten |
| 07 Major | vierter Einheitenzweig; 2. Fähigkeitsplatz |
| 08 Oberstleutnant | Bündnis mit verbündeter Nation |
| 09 Oberst | Elite-Zweig |
| 10 Brigadegeneral | fremde Doktrin wählbar |
| 11 Generalmajor | Gold in Boostern |
| 12–16 | größere Booster, Kosmetik, freie Feldzüge, Endauszeichnung |

- **Porträt:** Der Kampagnen-Rang bestimmt das angezeigte Porträt (Rangstufe der Ölkette). Die Uniform wird mit jedem Rang sichtbar prächtiger.
- **Wichtig:** Der Rang in der Offiziersakte ist heute frei wählbar. Vorschlag: Der **Kampagnen-Rang** wird getrennt gespeichert und nur in der Kampagne angezeigt; die freie Wahl in der Akte bleibt für Gefecht und Roguelite unverändert (offene Entscheidung).

## 7. Speichern

- Eigener Schlüssel, Vorschlag `dc_campaign`: je Offiziersakte und Nation ein Kampagnenstand mit Rang, Verdienst, Bestand (Karte → Anzahl), freigeschalteten Zweigen, Fähigkeiten, Medaillen, Diplomatie, Akt/Feldzug, laufendem Feldzug (Roguelite-Lauf) und Seed.
- Der Roguelite-Stand (`dc_roguelite`) bleibt unberührt.
- „Spielstand zurücksetzen“ muss den neuen Schlüssel kennen.
- Lokal in `localStorage` wie bisher.

## 8. Pro Nation: Unterschiede ohne 16 Storys

**Vorlage + Daten.** Jede Nation bekommt einen Datensatz; Texte stammen aus der vorhandenen Lore (Kurzprofil, Philosophie).

| Feld | Inhalt |
|---|---|
| `nation` | Name |
| `startZweig` | Einheitenzweig zu Beginn |
| `zweigFolge` | Reihenfolge der weiteren Zweige |
| `gegner` | Reihenfolge der Gegnernationen über die 9 Feldzüge |
| `verbuendete` | 2 Nationen für Diplomatie |
| `texte` | 3 kurze Akt-Texte (aus der Lore übernommen oder gekürzt) |
| `bossModifikator` | optionaler Modifikator für Akt-Bosse |

**Startzweig (Vorschlag, aus den Nationsdoktrinen und der Philosophie abgeleitet, vorläufig):**

| Nation | Philosophie (Kurz) | Startzweig (Vorschlag) |
|---|---|---|
| Steinmark | Verfahren und Freigabe | Artillerie |
| Eldran | Auffangen und Gegenstoß | Infanterie |
| Rothain | Unfehlbare Krone | Infanterie |
| Averon | Aufklärungsschlag | Aufklärung |
| Orthea | Messung und Unterschrift | Artillerie |
| Vesper | Scheinschwerpunkt und Abriegeln | Aufklärung |
| Karsk | Körper als System | Infanterie |
| Caldris | Schild und Akte | Logistik (Unterstützung) |
| Theryn | Pflichtglaube, Wellen | Infanterie |
| Vael | Krieg als Geschäft | Artillerie |
| Merovan | Weg im eigenen Land | Panzer |
| Lyr | Eid ohne Ort | Infanterie |
| Ossaria | Erinnerung als Schutz | Panzer |
| Namar | Häfen und Rest | Logistik (Ausrüstung) |
| Sahr | Fließen und Umgehen | Panzer |
| Dargan | Zielangriff und Abschluss | Artillerie |

**Gegnerreihenfolge:** Vorschlag: deterministisch aus der Nation (z. B. feste Rotation durch die übrigen 15 Nationen), damit jede Kampagne andere Gegner hat und wiederholbar bleibt. Keine Story nötig; kurze Feldzugtitel („Feldzug gegen …“) reichen.

**Texte:** Je Akt ein kurzer Text (2–4 Sätze) aus der Lore der Nation. Keine Zwischensequenzen im MVP.

## 9. Umfang und Etappen

Aufwand in **Arbeitssitzungen** (eine Sitzung = ein Arbeitsblock wie die bisherigen Releases; grobe Schätzung).

| Etappe | Inhalt | Umfang |
|---|---|---|
| K0 | Konzept (dieses Dokument) | erledigt |
| K1 | **MVP Kampagnengerüst:** Menüpunkt „Kampagne“, Nationswahl, Kampagnenstand (`dc_campaign`), Startkontingent 15 + 1, ein Feldzug = Roguelite-Lauf, Bestand dauerhaft, Niederlage ohne Verlust des Bestands; **1–2 Nationen** mit Daten, übrige Nationen gesperrt oder generisch | 2–3 Sitzungen |
| K2 | **Rang und Porträt:** Verdienst, 16 Rangschwellen, Rangaufstieg-Anzeige mit Porträt | 1–2 Sitzungen |
| K3 | **Zweige und Booster:** Zweig-Freischaltung, Booster Packs, Belohnungen in den Bestand | 2 Sitzungen |
| K4 | **Fähigkeiten und Medaillen** | 1–2 Sitzungen |
| K5 | **Diplomatie:** neutrale Karten, Bündnisse, fremde Doktrinen | 1–2 Sitzungen |
| K6 | **Alle 16 Nationen:** Datensätze, Gegnerreihenfolge, Texte; Akte und Akt-Bosse | 2 Sitzungen |
| K7 | Balance und Spieltests (Lauf-Balance, Fortschrittstempo) | 1–2 Sitzungen |

Summe grob **10–15 Sitzungen**. Empfehlung: **MVP mit allen 16 Nationen generisch, aber nur 2 Nationen mit ausgearbeiteten Daten** (Startzweig, Gegner, Texte). So ist die Technik für alle gleich, und die Feinheiten kommen später.

## 10. Technische Bausteine (für später, keine Umsetzung jetzt)

- Wiederverwenden: `buildNode`, `NODE_TYPES`, `TIERS`, `MODIFIERS`, `rollRewards`, `chooseReward`, `encounterFor`, `nationPool`, `generateStarterDeck` (angepasst auf 15 Karten und Zweigfilter).
- Neu: Kampagnenstand, Bestand, Rang/Verdienst, Freischaltregeln, Booster, Nationsdaten (`campaign_nations`), Kampagnenbildschirm.
- Die Engine und die Gefechtsregeln bleiben unverändert. Neue Modifikatoren nur als Missionsregeln.

## 11. Offene Entscheidungen für den Nutzer

1. **Startgröße:** 15 Karten + 1 Doktrin (kleinste erlaubte Deckgröße) — **Empfehlung: 15**.
2. **Niederlage im Feldzug:** Lauf-Belohnungen verfallen, Bestand/Rang bleiben — **Empfehlung: so** (kein dauerhafter Verlust, aber Spannung im Lauf). Alternative: Lauf-Belohnungen auch bei Niederlage behalten.
3. **Kampagnenlänge:** 3 Akte × 3 Feldzüge = 9 Feldzüge — **Empfehlung: 9**, danach freie Feldzüge.
4. **Rang und Offiziersakte:** Kampagnen-Rang getrennt vom frei wählbaren Rang der Akte — **Empfehlung: getrennt**.
5. **Rang-Boni:** keine AP-/Mulligan-Boni; Ränge schalten Zweige, Fähigkeiten, Booster frei — **Empfehlung: so**.
6. **Booster:** 5 Karten, nur Belohnung, kein Kauf — **Empfehlung: so**.
7. **Diplomatie:** neutrale Karten, Bündnisse (2 je Nation), fremde Doktrinen — **Empfehlung: ja, ab Akt II**; Verbündete je Nation vom Nutzer festlegen.
8. **MVP-Umfang:** alle 16 Nationen generisch, 2 Nationen ausgearbeitet — **Empfehlung: so**.
9. **Freier Roguelite:** bleibt unverändert und getrennt — **Empfehlung: ja**; kein Verdienst-Übertrag im MVP.
10. **Lauf-Deck aus dem Bestand:** automatisch ausgewogen plus „Deck anpassen“ — **Empfehlung: automatisch mit optionaler Anpassung**.
