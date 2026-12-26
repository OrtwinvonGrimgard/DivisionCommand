# Division Command – Rules v0.5 „Grundkonzept“

Stand: 2026-09-27

Dieses Dokument fasst den bisher im Design festgelegten Regelstand zusammen. Es ist ein Arbeitsregelwerk: Festgelegte Regeln und noch offene bzw. playtestabhängige Punkte werden ausdrücklich voneinander getrennt.

Es soll auch außerhalb des aktuellen Gesprächs verständlich bleiben und die Grundlage für spätere Regelversionen bilden.

---

## 1. Spielprinzip

Division Command ist ein taktisch-strategisches modernes Kriegskartenspiel.

Grundprinzip:

> Einfache Grundregeln, Tiefe durch Karteninteraktionen.

Die Spieler erhalten eine zentrale Aktionsressource und führen ihre Aktionen in einer freien Reihenfolge aus. Karten bestimmen dabei einen großen Teil der taktischen und strategischen Komplexität.

Es gibt keine Pflicht, normale Aktionen in einer langen festen Phasenfolge abzuarbeiten.

---

# 2. Spielfeld

## 2.1 Front

Die Front besteht aus drei Frontabschnitten:

- linke Flanke
- Zentrum
- rechte Flanke

Jeder Frontabschnitt besitzt drei Stellungen.

Damit gibt es insgesamt:

> 9 Frontstellungen

Einheiten werden auf diese Stellungen gespielt.

Eine zerstörte Einheit hinterlässt eine freie Stellung. Eine Einheit rückt nach einem Sieg nicht automatisch in die gegnerische Stellung vor.

## 2.2 Support-Zone

Hinter der Front liegt die Support-Zone.

Es gibt dort grundsätzlich keine unterschiedlichen festen Support-Slots. Unterstützungskarten liegen gemeinsam in dieser Zone; ihre Kartentexte bestimmen, welche Funktionen und Wechselwirkungen sie besitzen.

Typische Funktionen:

- Logistik
- Aufklärung
- Kommando
- Befestigung
- Reparatur
- Luftverteidigung
- Kommunikation
- Diplomatie
- elektronische Kriegsführung

Supportkarten können zerstört, entfernt oder vorübergehend deaktiviert werden.

## 2.3 Niemandsland / Schlachtfeld

> Seit v0.712 hat jedes Feld eine Boden- und eine Luft-Schicht. Verbindliche Regeln: [NIEMANDSLAND.md](NIEMANDSLAND.md).

Zwischen Front und Support liegt ein gemeinsamer Bereich für bestimmte Kampfmittel und Tokens, beispielsweise:

- Minenfelder
- Stacheldraht
- Hindernisse
- andere vom Kartentext definierte Marker

Dieser Bereich ist kein normaler Bewegungsraum für Einheiten.

---

# 3. Bewegung

Normale Bewegung ist nicht Teil des Grundspiels.

Einheiten werden direkt in eine Stellung gespielt und bleiben dort.

Bewegung bzw. Verlegung ist nur möglich, wenn eine Karte oder Fähigkeit dies ausdrücklich erlaubt.

Mögliche Sonderfälle:

- Verlegung auf eine andere freie Stellung
- Rückzug in die Support-Zone
- Rückkehr auf die frühere Frontstellung
- temporäre Verlegung zu Reparatur oder Wartung

---

# 4. Kartentypen

Der Kern des Spiels besteht aus:

1. Einheiten
2. Unterstützung
3. Einsätze / Soforteinsätze
4. Ausrüstung
5. Doktrinen

Weitere Kartentypen können später ergänzt werden.

---

# 5. Einheiten

Einheiten sind die Hauptkräfte der Front.

Aktuelle grundlegende militärische Klassen:

- Infanterie
- Rad
- Kette
- Schwere Kette

Weitere militärische Rollen können über Eigenschaften, Tags, Namen, Fähigkeiten und Kartentext dargestellt werden.

Beispiele:

- Aufklärung
- Panzerabwehr
- Artillerie
- mechanisierte Infanterie
- Kommando
- Scharfschützen
- Stellungen

Luftstreitkräfte werden zunächst überwiegend über Einsätze und Unterstützung dargestellt.

Schiffe werden zunächst eher als Unterstützung dargestellt.

---

# 6. Einheitenwerte

Eine Einheit besitzt insbesondere:

- Angriff
- Verteidigung / Stabilität
- AP-Kosten

Die Kampfwerte sollen grundsätzlich deterministisch verarbeitet werden.

Würfel sind nicht Teil des normalen Kampfkerns.

---

# 7. Angriff

## 7.0 Eingraben (Deploy-Schutz, verbindlich ab 0.5a digin)

Frisch gelegte Fronteinheiten kommen **offen** auf die Stellung (nicht verdeckt) und sind bis zum **Beginn des nächsten eigenen Zugs** eingegraben:

- Sichtbares **Schild**-Zeichen und leichter Rahmen-Glow in der UI.
- Nicht angreifbar durch Einheitenangriffe; erscheinen nicht als legale Angriffsziele.
- Gezielte feindliche Soforteffekte (z. B. einzelner Schaden / Zerstörung / Napalm / Luftschlag auf ein Ziel) greifen nicht.
- **Flächenschaden** („Allen Feinden … Schaden“ / `MASS_DAMAGE`) trifft weiterhin.
- +1 DEF für die Dauer des Schutzes.
- Der Bot respektiert dieselben Zielregeln.


Eine normale Front-Einheit kann grundsätzlich die gegnerische Stellung

- direkt gegenüber,
- links daneben,
- rechts daneben

angreifen.

Damit beträgt die normale Angriffsreichweite höchstens drei Stellungen.

Spezielle Einheiten können eine größere Reichweite besitzen.

Beispiele:

- Präzisionseinheiten können mehrere weiter entfernte Ziele erreichen.
- Artillerie kann durch Kartentext außergewöhnlich weit wirken.

Die endgültige Reichweitenstruktur einzelner Spezialtypen wird durch die entsprechenden Karten definiert.

## 7.1 Artillerie – Steilfeuer

Artillerie trägt das Tag **Steilfeuer I–V** (Chip auf der Kartenfläche). Die Stufe steuert die Angriffsreichweite entlang der neun Frontstellungen (Distanzformel: `dist ≤ floor((range−1)/2)`):

| Stufe | Reichweite | Ziele |
|-------|------------|-------|
| Steilfeuer I | 3 | Nahunterstützung (Mörser u. ä.) |
| Steilfeuer II | 5 | Standard-Rohrartillerie |
| Steilfeuer III | 7 | Weitreichende Werfer/Raketen |
| Steilfeuer IV | ganze Front | Jede gegnerische Fronteinheit (`ATTACK_ANY_FRONT`) |
| Steilfeuer V | ganze Front + Support | Wie IV, zusätzlich Supportzone (`ATTACK_SUPPORT`); Supportangriff kostet **+2 AP** (gesamt 3 AP), Frontangriff bleibt 1 AP |

**Fernschuss** (+1 Reichweite) wirkt nur bei Steilfeuer I–III. Das frühere Schlüsselwort *Indirektes Feuer* entfällt; nur IV/V nutzen `ATTACK_ANY_FRONT`. Spotter-Doktrin (`SPOTTER_SUPPORT_ATK`) bleibt ein eigener Pfad für Rohrartillerie mit Aufklärung.

Fehlt das Steilfeuer-Tag, greift die Engine-Heuristik (Mörser 3 / Artillerie 5 / schwer 7).

## 7.2 Gegenangriff

Wird eine Einheit angegriffen, schlägt sie zurück, **falls sie den Treffer übersteht** und kein Kartentext oder Status dies verhindert (`combat_counter: survivor_only`).

**Artillerie-Ausnahme:** Greift Artillerie (inkl. Steilfeuer I–V / Mörser/`ATTACK_ANY_FRONT`) an, gibt es **keinen** Gegenschlag, es sei denn, die angegriffene Einheit könnte die Artillerie selbst mit ihrer normalen Angriffsreichweite erreichen (gleiche Distanz-/Reihen-Logik wie legale Angriffsziele; Deploy-Schutz/Eingraben zählt hier nicht). Andere Angreifer unverändert.

---

# 8. Schaden und Zerstörung

Eine Einheit besitzt einen aktuellen Stabilitätswert und einen maximalen Stabilitätswert.

Eine Einheit ist:

- unbeschädigt, solange sie ihre maximale Stabilität besitzt;
- beschädigt, sobald ihre aktuelle Stabilität unter den Maximalwert fällt;
- zerstört, sobald ihre Stabilität 0 erreicht.

Bei 0 Stabilität wird die Einheit unmittelbar vom Spielfeld entfernt.

Normalerweise geht sie anschließend in den Ablagestapel/Friedhof.

Einheiten rücken durch das Zerstören eines Gegners nicht automatisch vor.

## 8.1 Bedingte DEF-Boni (verbindlich, t298 / 0.619)

DEF-Boni, die an eine Lage gebunden sind, zählen voll als Stabilität, solange die Bedingung gilt. Dazu gehören Doktrinen (z. B. Auffangen, Verteilte Stellung, Linienkrieg, Ausharren, Bollwerk), Flankenschutz benachbarter Einheiten, Auren aus der Unterstützung und Doktrin-Auren wie Tiefenverteidigung.

- **Die angezeigte DEF ist die echte DEF.** Schaden wird von diesem Wert abgezogen; die Einheit fällt erst, wenn er 0 erreicht.
- **Bedingung tritt ein:** aktuelle und maximale Stabilität steigen um den Bonus.
- **Bedingung fällt weg:** beide sinken um den Bonus, die aktuelle Stabilität aber **nie unter 1**. Der Wegfall eines Bonus allein zerstört keine Einheit (wie bei Karteneffekten „+X DEF, solange …“).
- Die Lage wird nach jeder Aktion und unmittelbar vor jedem Schaden neu bewertet. Beispiel: Eine Einheit mit 2 DEF unter „Verteilte Stellung“ (allein im Abschnitt +2) hat 4 DEF und übersteht 3 Schaden mit 1 DEF. Rückt danach eine zweite eigene Einheit in den Abschnitt, bleibt sie bei 1 DEF stehen.
- „Bonus negieren“ setzt die Einheit auf ihre gedruckte DEF zurück; bedingte Boni zählen bis zum Ende der Negierung nicht.

**Gewaltstoß** (Klarstellung): Der Schaden am Ende des eigenen Zuges kann nicht verhindert werden. Fällt die DEF dadurch auf 0, wird die Einheit sofort zerstört (vor 0.619 blieb sie fälschlich mit 0 DEF stehen).

**Kampftext:** „erhält N“ steht nur dort, wo der Angreifer wirklich Gegen- oder Erstschlag erlitten hat. Fällt das Ziel (§7.2), gibt es keinen Gegenschlag.

## 8.2 Doktrin-DEF nach der Grobkorrektur (verbindlich, t300 / 0.624)

Seit 0.619 zählen Doktrin-DEF-Boni echt. Pauschale „+1 DEF für alle eigenen Einheiten“ wurden dadurch zu stark (`balance/BALANCE_T298.md`). Vier Doktrinen sind darum enger gefasst; die Kartentexte sind knapp, hier stehen die Einzelheiten:

| Doktrin | Wirkung seit 0.624 | vorher (0.619) |
|---|---|---|
| **Linienkrieg** (Sahr) | +1 DEF für jede eigene Einheit in einem Abschnitt, in dem drei eigene Einheiten stehen (Frontstellungen; ein Abschnitt hat drei). Sonst kein Bonus. | +1 DEF für alle, ab zwei im Abschnitt +1 weitere |
| **Auffangen** (Eldran) | Hat der Gegner im Abschnitt mehr Einheiten als du: eigene Einheiten dort +1 DEF. Gleich viele (mindestens eine eigene): +1 ATK. | zusätzlich +1 DEF für alle |
| **Gepanzerter Fuß** (Ossaria) | Eigene Einheiten mit mindestens einer Ausrüstung: +1 ATK und +1 DEF. Ohne Ausrüstung kein Bonus. | +1 DEF für alle, ausgerüstet +1 ATK |
| **Entsatz** (Namar) | Eigene Einheiten in einem Abschnitt, den der Gegner im letzten Zug angegriffen hat: +1 ATK. Wer in diesem Zug in einen solchen Abschnitt einrückt, hat bis Zugende zusätzlich +1 ATK und +1 DEF (zusammen also +2 ATK/+1 DEF). | gehalten +1 ATK/+1 DEF |

Für alle gilt §8.1 (Bonusverlust senkt die DEF, nie unter 1). Bollwerk (+1 DEF für alle) ist als bekannter Ausreißer im Balance-Gate geführt (`balance/BALANCE_GATE.md`).

## 8.3 Etappensicherung heilt statt +1 DEF (verbindlich, t301 / 0.626)

Kartentext: „Zu Beginn deines Zuges heilt eine beschädigte eigene Einheit, die im letzten Zug nicht angegriffen hat, 1.“ (Caldris, mit Rasten: „Schützen und ruhen“.)

- **Zeitpunkt:** zu Beginn deines Zuges, vor allen Aktionen, zusammen mit den übrigen Zugbeginn-Doktrinen.
- **Wer kommt infrage:** eigene Fronteinheiten mit DEF unter ihrer Höchst-DEF, die in deinem letzten Zug **nicht angegriffen** haben (dieselbe Bedingung wie bei Rasten und Lauer). Wer in deinem letzten Zug eingerückt ist und nicht angegriffen hat, zählt mit. In deinem ersten Zug gibt es noch keinen „letzten Zug“: Es wird niemand geheilt.
- **Welche Einheit:** die mit dem größten Fehlbetrag (Höchst-DEF minus DEF); bei Gleichstand die erste von links (L vor C vor R, darin Stellung 1 vor 2 vor 3). Die Wahl ist automatisch, das Protokoll nennt die Einheit.
- **Wie viel:** 1 DEF, nie über die Höchst-DEF.
- **Vorher (bis 0.624):** +1 DEF für alle eigenen Einheiten; dazu ein nicht gedruckter Zusatz (zu Zugbeginn +1 DEF im dichtesten eigenen Abschnitt bis Zugende), der entfallen ist. Seit 0.619 zählte die DEF echt, Caldris lag dadurch bei 62–68 % (`balance/BALANCE_T301.md`).

---

# 9. Moral

Moral ist ein separates Merkmal einer Einheit.

Es gibt fünf normale Moralstufen:

1–5

Zusätzlich:

> 0 = gebrochen

Aktuelle Kampfmodifikatoren:

| Moral | Angriff | Verteidigung |
|---|---:|---:|
| 5 | +1 | +1 |
| 4 | +0 | +1 |
| 3 | +0 | +0 |
| 2 | -1 | +0 |
| 1 | -1 | -1 |
| 0 | gebrochen | gebrochen |

## 9.1 Moraländerungen

Aktuelle Auslöser:

- Einheit erleidet Schaden → Moral -1
- Einheit zerstört eine gegnerische Einheit → Moral +1
- benachbarte eigene Einheit wird zerstört → Moral -1
- beide Flanken einer Einheit werden unterstützt → Moral +1

Moral ist auf den Bereich 0–5 begrenzt.

## 9.2 Gebrochene Moral

Bei Moral 0 gilt die Einheit als gebrochen.

Aktuelle Arbeitsregel:

> Eine gebrochene Einheit wird auf den oben liegenden Platz des eigenen Nachziehstapels gelegt.

Sie wird nicht gemischt.

Die genaue Interaktion mit bereits bestehendem Schaden und zukünftiger Regeneration bleibt playtestabhängig.

---

# 10. Eigenschaften

Eigenschaften sind überwiegend passive Merkmale einer Karte.

Beispiele:

- Tarnung
- Deckung
- Standfest
- Schwer gepanzert
- Fanatisch
- Veteran
- Späher

Eigenschaften beschreiben, was eine Einheit ist oder welchen passiven Zustand sie besitzt.

Es gibt keine feste Pflichtzahl an Eigenschaften.

---

# 11. Fähigkeiten

Fähigkeiten beschreiben, was eine Karte tun kann.

Sie können aktiv oder automatisch/passiv ausgelöst sein.

Beispiele:

> Aufklärung (1 AP): Decke zwei verdeckte Feinde auf.

oder:

> Wenn diese Einheit gegen eine gepanzerte Einheit kämpft, erhält sie +2 Angriff.

Fähigkeiten können eigene Kosten, Bedingungen und Ausnahmen besitzen.

---

# 12. Verdeckte Karten

Karten können, sofern ihr Kartentext dies erlaubt, verdeckt gespielt werden.

Eine verdeckte Einheit:

- ist dem Gegner zunächst unbekannt;
- kann grundsätzlich nicht normal angreifen;
- kann durch Aufklärung aufgedeckt werden;
- kann durch spezielle Karteneffekte anders behandelt werden.

Verdeckte Einheiten bleiben Teil des Spiels und können durch bestimmte Effekte angegriffen oder beeinflusst werden.

Die genaue Behandlung eines Angriffs gegen ein nicht aufgeklärtes Ziel wird durch den endgültigen Kampfkern festgelegt.

## 12.1 Verdeckte Einsätze / Fallen

Bestimmte Einsätze können verdeckt in der Support-Zone liegen.

Sie werden durch Trigger oder einen geeigneten Zeitpunkt aufgedeckt und aktiviert.

**Verbindlich ab 0.6a (t238):** Wird eine eigene Einheit angegriffen, bietet das Fenster **Feindkontakt** neben passenden Soforteinsätzen der Hand auch passende verdeckte Fallen aus dem Support an. Eine Falle kostet beim Auslösen **keine AP** (bezahlt beim verdeckten Legen), wird aufgedeckt und wie ein Soforteinsatz abgehandelt. Hat sie gerade kein gültiges Ziel, bleibt sie verdeckt liegen.

**Ergänzung t259:** Soforteinsätze aus der Hand erscheinen im Feindkontakt-Fenster nur, wenn der Verteidiger ihre aktuellen Kosten mit seinen verbleibenden AP bezahlen kann. Ist danach keine Wahl übrig, öffnet sich kein Fenster und der Angriff läuft direkt weiter.

Es gibt keine allgemeine Beschränkung auf zwei Fallen.

---

# 13. Unterstützung

Unterstützung wird in der Support-Zone ausgespielt.

Sie bleibt grundsätzlich liegen, bis sie:

- zerstört,
- entfernt,
- zurückgenommen
- oder vorübergehend deaktiviert

wird.

Unterstützung kann dauerhaft wirken oder aktivierbare Fähigkeiten besitzen.

Beispiele:

- Artillerie
- Radar
- Aufklärung
- Logistik
- Reparatur
- Kommunikation
- Befestigung
- Luftverteidigung
- politische/diplomatische Einrichtungen

Eine Unterstützung kann gleichzeitig mehrere Funktionen besitzen.

---

# 14. Inaktiv

Eine Karte kann den Zustand inaktiv erhalten.

Eine inaktive Karte bleibt im Spiel, aber ihre Fähigkeiten bzw. definierten Effekte gelten vorübergehend nicht.

Beispiel:

> Diese Unterstützung ist inaktiv, solange …

Inaktiv ist nicht dasselbe wie zerstört.

---

# 15. Reparatur und Rückzug

Einheiten können durch Karteneffekte aus der Front in die Support-Zone zurückgezogen werden.

Dort können sie z. B.:

- repariert,
- geheilt,
- gewartet
- oder für einen Zeitraum aus dem Gefecht genommen

werden.

Ein Karteneffekt kann eine Rückkehr auf die frühere Stellung erlauben.

Wenn eine Einheit nur vorübergehend zur Reparatur zurückgezogen wird, bleibt ihre Ausrüstung grundsätzlich bei ihr.

---

# 16. Ausrüstung

Eine Einheit kann beliebig viele Ausrüstungskarten tragen.

Ausrüstung kann beispielsweise:

- Angriff erhöhen
- Verteidigung erhöhen
- Heilung ermöglichen
- Tarnung ermöglichen
- Mobilität verbessern
- besondere Reaktionen oder Schutzmechaniken erzeugen

Ausrüstung kostet AP.

Die endgültige Kostenstruktur für Ausrüstung ausspielen und Ausrüsten muss noch festgelegt werden.

## 16.1 Zerstörung des Trägers

Wird eine Einheit zerstört, wird ihre Ausrüstung grundsätzlich ebenfalls zerstört.

Ausnahmen können ausdrücklich durch:

- die Ausrüstung,
- die Einheit,
- oder den zerstörenden Effekt

definiert werden.

## 16.2 Rückkehr auf die Hand

Wird eine ausgerüstete Einheit auf die Hand zurückgebracht:

> Ihre Ausrüstung wird in die Support-Zone des Besitzers gelegt.

Die Ausrüstung muss nicht erneut als völlig neue Karte gespielt werden, kann aber später erneut ausgerüstet werden.

---

# 17. Einsätze / Soforteinsätze

Einsätze repräsentieren unmittelbare Handlungen und Ereignisse des Konflikts.

Beispiele:

- Luftschlag
- Raketenangriff
- Artillerieeinsatz
- Sabotage
- Aufklärung
- Mobilisierung
- Gegenmaßnahme
- Putsch
- Offensive
- Rückzug
- diplomatischer Eingriff

Einsatz bezeichnet vor allem eine mechanische Kategorie und nicht ausschließlich eine bestimmte militärische Handlung.

---

# 18. Reaktionen und Stack

Einsätze können Reaktionen auslösen.

Ein Spieler darf reagieren, wenn:

- ein passender Kartentext vorhanden ist;
- die nötigen Kosten bezahlt werden können;
- die Karte bzw. Fähigkeit unter den bestehenden Bedingungen gespielt werden darf.

Es gibt eine Reaktions-/Stack-Logik.

Der Gegner ist dabei nicht gezwungen, thematisch dieselbe Art von Einsatz zu spielen.

Beispiel:

Ein Spieler startet einen Luftangriff.

Der Gegner kann mit einer Luftabwehr reagieren oder – sofern Kartentext und AP dies erlauben – mit einer völlig anderen militärischen Maßnahme antworten.

Reaktionen benutzen grundsätzlich dieselbe AP-Ökonomie wie normale Aktionen.

---

# 19. Zugstruktur

Der Zug ist bewusst frei aufgebaut.

Grundstruktur:

## 1. AP erhalten

Der aktive Spieler erhält sein reguläres AP-Einkommen.

## 2. Karte ziehen

Der aktive Spieler zieht normalerweise eine Karte.

## 3. Freie Aktionsphase

Der aktive Spieler darf beliebig viele erlaubte Aktionen durchführen, solange Kosten und Bedingungen erfüllt sind.

Mögliche Aktionen:

- Einheit spielen
- Unterstützung spielen
- Ausrüstung spielen
- ausrüsten
- angreifen
- Fähigkeit aktivieren
- Einsatz spielen
- reagieren
- andere durch Kartentext definierte Aktionen

Die Reihenfolge ist frei.

Ein Spieler kann beispielsweise:

> Einheit → Angriff → Einsatz → Unterstützung → Fähigkeit → weitere Einheit

in demselben Zug durchführen.

Es gibt keine allgemeine Regel nur eine Aktion pro Kartentyp.

---

# 20. AP

AP ist die zentrale Aktionsressource.

Vorläufige Grundregel:

> Zu Beginn des eigenen Zuges erhält der Spieler 5 AP.

**Startspieler-Ausgleich (verbindlich ab t257):** Beide Spieler haben im ersten Zug **5 AP**. Der Startspieler (Münzwurf) zieht in Zug 1 keine Karte; der Zweite zieht beim eigenen ersten Zugbeginn normal 1 Karte und hat damit eine Karte mehr. Regelwert `opening_starter_ap_penalty: 0` (t238–t256: 2, also 3 AP; davor 1, also 4 AP).

AP kann für normale Kartenaktionen und Reaktionen verwendet werden.

AP kann durch Karten:

- gewonnen,
- zurückgewonnen,
- gespeichert,
- reduziert
- oder durch Kostenreduktion effizienter genutzt

werden.

## 20.1 AP-Reserve (verbindlich, t283)

Nicht ausgegebene AP bleiben **nur bis zum Beginn des eigenen nächsten Zuges** erhalten. Sie dienen im gegnerischen Zug als **Reaktionsreserve** (Reaktionen, Fallen, Konter). Zu Beginn des eigenen Zuges verfällt der Rest, dann gibt es wieder 5 AP (plus Kartenboni wie Feldtelegraf oder Tiefenverteidigung).

Beispiel:

Zug 1: 5 AP erhalten, 2 ausgegeben → 3 AP bleiben als Reserve im gegnerischen Zug.

Zug 2 (eigener): Rest verfällt → 5 AP verfügbar (nicht 8).

Es gibt kein Ansparen über mehrere Züge. Karten mit Kosten über 5 AP werden deshalb über Kostensenkungen, AP-Boni oder Effekte spielbar (t283: alle 6+-Karten geprüft, siehe `docs/balance/BALANCE_T283.md`).

Regelwerte: `ap_per_turn: 5`, `ap_expire_on_own_turn: true`, `ap_persist_through_opponent: true` (Engine `_actEnd`). Frühere Arbeitsstände (AP sparen, Limit 10) sind überholt.

**Reaktionsfenster gegen den Bot (t291):** Der Bot spielt seinen Zug Aktion für Aktion. Kann der Mensch nach einer abgeschlossenen Bot-Aktion einen Soforteinsatz aus seiner Reserve spielen, hält der Bot an. Ausgenommen sind Karten mit „nur im eigenen Zug“. Das ist eine Hilfe der Oberfläche, keine neue Regel: Soforteinsätze im gegnerischen Zug waren schon vorher erlaubt (§18). Ablauf und Einstellungen: `docs/technik/BOT_SEQUENZ_T291.md`.

## 20.2 AP-Kostenbereich

Der aktuelle Balance-Arbeitsrahmen:

| Kosten | grobe Funktion |
|---:|---|
| 0 | enge Reaktion / kleiner bzw. stark bedingter Effekt |
| 1 | einfache Aktion |
| 2 | kleine bis solide Wirkung |
| 3 | starke Standardkarte |
| 4 | starke/komplexe Karte |
| 5 | sehr starke Karte |
| 6 | große operative Wirkung |
| 7 | außergewöhnliche Schlüsselkarte |
| 8+ | seltene Großereignisse |

Diese Werte sind Balance-Richtwerte und keine verbindliche Kostenformel.

---

# 21. Bronze / Silber / Gold

Bronze, Silber und Gold sind zunächst mechanische Bedeutungsklassen, nicht automatisch Seltenheiten.

## Bronze

Typischerweise:

- lokal
- einfach
- stark situativ
- einzelne Einheit oder einzelnes Ziel
- kleine kurzfristige Wirkung

Grundgedanke:

> Ich mache eine konkrete Sache.

## Silber

Typischerweise:

- taktische Wirkung
- mehrere Einheiten
- Gefecht oder kleiner Frontbereich
- dauerhafter kleiner/mittlerer Vorteil
- relevante Informations- oder Ressourceneffekte

Grundgedanke:

> Ich beeinflusse ein Gefecht.

## Gold

Typischerweise:

- operative Wirkung
- große Teile der Front
- Support-Zone
- große Ressourcenwirkung
- großer Kartenvorteil
- erheblicher Board-Swing
- starke Masseneffekte
- starke Änderung des Spielzustandes

Grundgedanke:

> Ich verändere die operative Lage.

Gold muss nicht zwingend die gesamte Front betreffen. Auch die Veränderung einer zentralen Spielregel oder der gesamten Ressourcenökonomie kann Gold sein.

---

# 22. Elite

Elite ist keine vierte lineare Stufe oberhalb von Gold.

Elite ist eine separate Dimension.

Grundidee:

> Eine Elitekarte führt eine besondere Regel oder Kampfweise ein bzw. verändert die Art, wie Krieg geführt wird.

Eine Karte kann deshalb gleichzeitig sein:

- Bronze + Elite
- Silber + Elite
- Gold + Elite

Das bisherige Elite-Tag älterer Kartensätze gilt nicht automatisch als endgültige Elite-Einstufung.

---

# 23. Kartenhand und Deck

## 23.1 Starthand

Der Spieler beginnt mit:

> 5 Karten (`hand_start: 5`)

Der Startspieler zieht in Zug 1 keine Karte; der zweite Spieler zieht zu Beginn seines ersten Zuges 1 Karte.

## 23.2 Normales Ziehen

Normalerweise:

> 1 Karte pro eigenem Zug

Karteneffekte können zusätzliche Karten ziehen.

## 23.3 Handlimit

> 7 Karten (`max_hand: 7`)

Wer mit voller Hand zieht, legt die gezogene Karte direkt auf den Friedhof (Protokoll: „wirft … ab (Hand voll)“).

## 23.4 Mulligan (verbindlich, t283)

> Einmal je Partie darf ein Spieler im **ersten eigenen Zug, vor jeder anderen Aktion,** für **1 AP** seine ganze Hand ins Deck mischen und eine **neue Starthand** ziehen.

- Die neue Starthand hat so viele Karten wie die normale Starthand (`hand_start`, aktuell 5). Die frühere Arbeitsregel „7 Karten“ stammt aus der Zeit, als die Starthand 7 Karten hatte; mit 7 Karten wäre der Mulligan bei Starthand 5 immer ein Kartenvorteil.
- Reihenfolge: zuerst AP-Zuweisung (5 AP), dann Mulligan (−1 AP → 4 AP).
- Friedensangebot, Annahme und Aufgabe schließen den Mulligan nicht. Jede andere eigene Aktion (Karte, Angriff, Fähigkeit, Zugende) schließt ihn.
- Der zweite Spieler darf ihn im eigenen ersten Zug (Partiezug 2) nehmen; die zu Zugbeginn gezogene Karte geht dabei mit ins Deck.
- Bedienung: Knopf „Mulligan (1 AP)“ unter „Zugende“, nur sichtbar, wenn erlaubt. Im Tutorial wird er nicht angeboten.
- Regelwerte: `mulligan: true`, `mulligan_ap: 1`; Engine `canMulligan`, Aktion `MULLIGAN`.

## 23.5 Leerer Nachziehstapel

Wenn der Nachziehstapel leer ist:

> Ablagestapel mischen und als neuen Nachziehstapel verwenden.

Es gibt kein normales Deck-out-Verlieren.

## 23.6 Entfernen aus dem Spiel

Karten bleiben grundsätzlich im normalen Kreislauf, sofern ein Effekt nicht ausdrücklich sagt, dass sie entfernt und außerhalb des Spiels gehalten werden.

---

# 24. Deckbau

Hauptdeckgröße (verbindlich, t283):

> genau 60 Karten + genau 2 verschiedene Doktrinen

Deckbau (Speichern) und Partiestart prüfen das (`DC_checkDeckForMatch`): Ein Deck mit 59 oder 61 Karten, mit weniger oder mehr als 2 Doktrinen oder mit überzähligen Kopien wird nicht gespeichert und startet keine Partie. Zufallsdecks ohne Deckauswahl haben ebenfalls 60 Karten. Nur interne Test- und Bot-Werkzeuge nutzen weiter 40-Karten-Testdecks.

Das System soll grundsätzlich freie Deckkonstruktion erlauben, sofern der endgültige Kartentext keine zusätzlichen Beschränkungen erzeugt.

## 24.0 Nationen, Pools und Mischen (verbindlich)

- **Nationenpool:** Jede der 16 Nationen hat einen in sich schlüssigen Pool aus **100 spielbaren Karten + 2 Doktrinen**. Dazu kommen neutrale Karten ohne Nation (aktuell 109) und 4 übergreifende Doktrinen. Insgesamt: **1.709 Deckkarten und 36 Doktrinen**.
- **Wozu der Pool dient:** Identität und Lore der Nation, die Starterdecks (60 + 2, nationenrein), Bot-/Testdecks und der Nationenfilter in Bibliothek und Deckbau.
- **Deckbau ohne Poolsperre:** Ein eigenes Deck darf Karten **aller** Nationen und neutrale Karten frei mischen. Es gibt keine Mindest- oder Höchstzahl je Nation. Der Nationenfilter im Deckbau ist nur eine Ansicht (Standard „Alle Nationen“).
- **Doktrinen:** genau 2 **verschiedene** Doktrinen, frei wählbar aus allen 36 – auch nationsfremd oder aus zwei Nationen (siehe 24.2). Die Nationendoktrinen sind die Empfehlung für nationenreine Decks.
- **Unverändert gelten:** Kopienlimits nach Seltenheit (24.1, auch über Nationen hinweg nach Namen gezählt) und die Deckgröße 60 + 2.
- **Optionaler Modus (geplant, nicht umgesetzt):** Ein „thematischer“ Modus für Kampagne/Roguelike kann Decks später auf eine Nation plus Neutrale beschränken. Das ist eine Modusregel, nicht die Standardregel.

## 24.1 Seltenheitsstufen

Jede Spielkarte besitzt eine Seltenheitsstufe. Die Stufe bestimmt zwei Dinge:

1. die maximale Kopienzahl im Hauptdeck
2. die Sphäre (den Wirkungsbereich) des Kartentextes

| Stufe | Max. Kopien | Sphäre / Wirkungsbereich | Typische Gestaltung |
|-------|-------------|---------------------------|---------------------|
| **Bronze** | 4 | Klein – eine einzelne Einheit oder ein eng begrenzter Effekt | Grundeffekte, lokale Unterstützung, Einzelziel |
| **Silber** | 2 | Mittel – mehrere Einheiten oder ein Frontabschnitt | Bereichseffekte, Abschnittsunterstützung, koordinierte Aktionen |
| **Gold** | 1 | Groß – ganze Fronten, mehrere Abschnitte oder weitreichende Effekte | Frontweite Wirkung, starke Synergien, strategische Eingriffe |

**Verbindlich ab 0.5a (digin4):** Die Kopienlimits werden in Engine, Deckbauer und Partiestart erzwungen (`DC_validateDeck`). Zählung nach Karten-ID und zusätzlich nach **Namen** (gleicher Name = gemeinsame Kopiequote; es gilt das strengste Limit der beteiligten Seltenheiten). Karten ohne gesetzte Seltenheit zählen als Bronze.

Die Sphäre ist eine Gestaltungsrichtlinie für den Kartentext, keine harte mechanische Grenze. Ein Bronzekartentext wirkt typischerweise auf eine Einheit oder eine Stellung, ein Silberkartentext auf einen Abschnitt oder mehrere Einheiten, ein Goldkartentext auf eine ganze Front oder mehrere Abschnitte.

Doktrinen unterliegen dieser Regelung nicht und werden separat behandelt (siehe 24.2).

## 24.2 Doktrinen

Jedes Deck besitzt:

> genau 2 Doktrinen

Doktrinen befinden sich nicht im normalen Hauptdeck.

Beide Doktrinen sind zu Spielbeginn aktiv.

Sie müssen nicht erst bezahlt oder aus der Hand gespielt werden.

Die beiden Doktrinen dürfen frei kombiniert werden: beliebige 2 verschiedene aus allen 36, unabhängig davon, aus welchen Nationen die Karten des Decks stammen. Die Zuordnung „2 Doktrinen je Nation“ beschreibt den Nationenpool und die Starterdecks, sie ist keine Deckbausperre.

---

# 25. Doktrinen

Doktrinen bestimmen die strategische Identität eines Decks.

Sie können:

- dauerhafte Effekte verleihen
- Grundregeln verändern
- Kartensynergien erzeugen
- AP beeinflussen
- bestimmte Spielweisen fördern
- Siegpunktbedingungen definieren

Doktrinen können vorübergehend deaktiviert werden.

Sie können grundsätzlich nicht dauerhaft zerstört oder aus dem Spiel entfernt werden.

Endet die Deaktivierung, wird die Doktrin wieder aktiv.

---

# 26. Siegpunkte (Trophy — aktiv)

Der Sieg wird über Siegpunkte (SP) erreicht. Default: `victory_mode: 'trophy'` (Bot, Hotseat, LAN).

Jeder SP entsteht durch eine besondere Leistung:

- **Elite zerstört:** +2 SP
- **Durchbruch:** +1 SP (Abschnitt halten; bis 3× pro Abschnitt, Cooldown 2)
- **Doktrin-Ziel:** +1 SP (Need ×0,65, 1×/Partie)
- Karten mit ausdrücklicher SP-Bedingung

Einsätze sollen nicht einfach ohne Bedingung „+1 SP“ geben. Gewonnene SP bleiben, sofern kein Effekt sie ändert.

## 26.1 Siegschwelle

> **5 SP** (`trophy_vp_to_win`)

Sicherheitsnetz: ab Zug **26** keine Front → Niederlage; ab Zug **28** SP-Wertung (sonst Brettanteil / Frieden).

Legacy `classic` bleibt wählbar; siehe [SIEGBEDINGUNGEN.md](SIEGBEDINGUNGEN.md) (Status: aktiv).

---

# 27. Heimatfront / Wille des Volkes

Die Heimatfront bzw. der Wille des Volkes ist eine mögliche zusätzliche strategische Ressource bzw. Zustandsgröße.

Sie ist ausdrücklich nicht die alleinige Siegbedingung.

Sie kann durch Karteneffekte:

- erhöht
- gesenkt
- genutzt
- sabotiert
- manipuliert

werden.

Die endgültige Implementierung als feste Ressource ist noch offen.

---

# 28. Versorgung

Eine zweite Ressource namens Versorgung wurde als mögliche Erweiterung diskutiert.

Gedanke:

- AP bezahlt Aktionen;
- Versorgung könnte vor allem Kampfhandlungen und Fähigkeiten finanzieren;
- nicht verbrauchte Versorgung könnte gespeichert werden;
- Support kann Versorgung erzeugen oder verbrauchen.

Die konkrete Anwendung ist noch nicht endgültig entschieden.

Die aktuelle AP-Regelung bildet deshalb den primären Ressourcenrahmen.

---

# 29. Karteffekte und Komplexität

Karten dürfen:

- numerische Modifikatoren
- Bedingungen
- Trigger
- Reaktionen
- dauerhafte Effekte
- mehrere unabhängige Optionen

enthalten.

Die Grundregeln sollen trotzdem klein bleiben.

Komplexität soll überwiegend durch:

- Karteninteraktionen
- Synergien
- Positionierung
- Reaktionen
- Doktrinen
- Elitekarten

entstehen.

Eine Karte soll nicht unnötig zu einer Checkliste aus vielen Bedingungen werden.

---

# 30. Kartendesign – Stufen und Kosten getrennt

Die zentrale Balance-Regel lautet:

> Bronze/Silber/Gold und AP-Kosten sind zwei getrennte Achsen.

Eine Goldkarte kann aufgrund einer engen Bedingung relativ günstig sein.

Eine einfache Bronze-Karte kann aufgrund außergewöhnlich hoher Grundwerte relativ teuer sein.

AP-Kosten richten sich nach der tatsächlichen Gesamtwirkung.

Bei der Bewertung zählen insbesondere:

1. Grundwerte
2. Wirkungsumfang
3. Effektqualität
4. Dauer
5. Wiederholbarkeit
6. Karten-/AP-Vorteil
7. Tempo
8. Regeländerungen
9. Risiko und Gegenleistung
10. mögliche Synergien

---

# 31. Playtest-Grundlage

Der erste ernsthafte Testpool soll nicht sofort 500 Karten enthalten.

Arbeitsziel:

> 160–200 Karten

Zielverteilung:

| Kartentyp | Zielbereich |
|---|---:|
| Einheiten | 50–60 |
| Unterstützung | 40–50 |
| Einsätze | 45–55 |
| Ausrüstung | 15–20 |
| Doktrinen | 10–15 |
| Gesamt | 160–200 |

Die aktuell vorhandenen Karten sind deshalb zunächst Designanker und Prototypen.

Der Ausbau soll vor allem Varianten bestehender Mechaniken liefern, damit AP-Kosten und Effektstärke durch vergleichende Playtests kalibriert werden können.

---

# 32. Wichtige noch offene Punkte

## AP

- endgültige AP-Erzeugung
- endgültiges Speicherlimit
- genaue Wirkung von AP-Generierung
- endgültige Kostenkurve
- Kosten von Ausrüstung und Ausrüsten

## Kampf

- endgültige Schadensformel
- genaue Gegenangriffssequenz
- genaue Reichweitenregeln
- endgültiger Unsicherheits-/Verdecktheitsmalus

## Moral

- Feinabstimmung des Zustands gebrochen
- genaue Interaktion mit Heilung und Rückkehr

## Sieg

- endgültige SP-Schwelle
- finale SP-Bedingungen
- endgültige SP-Verlust-/Stehlmechaniken

## Versorgung

- Entscheidung, ob sie als zweites Ressourcensystem überhaupt eingeführt wird

## Deck

- ~~endgültige Mindestgröße~~ → genau 60 + 2 (t283, §24)
- ~~endgültige Kopienlimits~~ → Bronze 4 / Silber 2 / Gold 1 (digin4)
- ~~endgültiges Handlimit und Mulliganverfahren~~ → Handlimit 7, Mulligan 1 AP (t283, §23.3/§23.4)

## Elite

- endgültige Definition
- konkrete Elite-Regeln

## Bewegung

- endgültiger Umfang spezieller Bewegungsfähigkeiten

---

# 33. Leitgedanke des Regelwerks

Die zentrale Designidee lautet:

> Der Spieler soll viele Dinge tun können, aber nicht alles gleichzeitig bezahlen können.

AP bestimmt deshalb hauptsächlich das Tempo und die Menge der Aktionen.

Karten bestimmen:

- was möglich ist,
- welche Wechselwirkungen entstehen,
- wie Front und Support zusammenarbeiten,
- welche Risiken eingegangen werden,
- und welche strategischen Möglichkeiten ein Deck besitzt.

Die Tiefe des Spiels soll primär aus Entscheidungen und Karteninteraktionen entstehen und nicht aus einer großen Anzahl separater Grundsysteme.

---


# 34. Offizier, Nationen, Ränge

Stand dieser Planung: 2026-10-01. Das ist Umfang, keine Kampfregel. Die Doktrin bestimmt weiter, wie gekämpft wird.

## 34.1 Gesichter

32 Gesichter. Acht Nationen, vier Gesichter je Nation:

- eine aufrechte Frau
- eine düstere Frau
- ein aufrechter Mann
- ein düsterer Mann

Haarfarbe und Augenfarbe sind Teil des Gesichts, keine eigene Wahl. Jedes Gesicht darf jede Nation tragen. Die Kampagne wertet die Nation, nicht das Gesicht.

Bart und Schnauzer gibt es nur bei den 16 Männern. Acht Bartstufen und sechs Schnauzerstufen, getrennt, in drei Altersfarben. Bei den Frauen altert nur das Gesicht mit dem Rang.

## 34.2 Nationen

| Nation | Kampagnenton | Gegner in der Geschichte |
|---|---|---|
| Vael | hell, gemeinsam | viele kleine Verbündete, Schutz |
| Rothain | alte Ordnung | Aufmarsch, Rang, Strafe bei Regelbruch |
| Steinmark | nüchtern | zäh, wenig Effekt, hält die Stellung |
| Vesper | Eid und Fluch | Opfer, Flüche, Narben, die schlecht heilen |
| Karsk | Fläche und Sturm | Flächenschaden, rücksichtslose Stöße |
| Sahr | Gelände | Überfall, Nachschub abschneiden |
| Ossar | Schrecken | Angst, Reliquien, Knochen auf Schwarz |
| Jetzt | Gegenwart | Drohnen, Schlamm, knappe Munition |

Die Nation ist keine zweite Doktrin und keine Sperre im Deckbau.

## 34.3 Ränge

Dreizehn Ränge, in allen Nationen dieselben Namen. Zeichen, Farbe und Ort unterscheiden sich.

| Gruppe | Ränge | Zeichen |
|---|---|---|
| Kadett | Fähnrich | ein Kadettenzeichen |
| Kompanie | Leutnant, Oberleutnant, Hauptmann | 1, 2, 3 |
| Stab | Major, Oberstleutnant, Oberst | 1, 2, 3, neue Farbe |
| Generale | Brigadegeneral, Generalmajor, Generalleutnant, General | 1 bis 4, neue Farbe |
| Marschälle | Feldmarschall, Generalfeldmarschall | Marschallzeichen, dann dasselbe mit einem Zusatz |

Das Kadettenzeichen fällt beim Leutnant weg. Der Fähnrich trägt es schon, der Kragen ist nicht leer.

| Nation | Ort | Kadett | Kompanie | Stab | Generale | Feldmarschall | Generalfeldmarschall |
|---|---|---|---|---|---|---|---|
| Vael | Kragen | gebrochener Ring, weiße Schnur | Silberringe | blaustahlene Ringe | weißgoldene Ringe | Doppelring | Doppelring mit Punkt |
| Rothain | Kragen | leerer Silberrahmen, weiße Kordel | Silbersterne | Goldsterne | Gold auf Rot | Eichenlaub | Eichenlaub, zweiter Kranz |
| Steinmark | Ärmel | grauer Halbstreifen, offen | grüne Streifen | schwarze Streifen | Silberlitze | eine breite Litze | dieselbe, eine schmale darüber |
| Vesper | Kragen | ungesiegelter Faden, graues Wachs | schwarzes Wachs | rotes Wachs | Goldwachs | Doppelsiegel | Doppelsiegel mit goldener Schnur |
| Karsk | Kragen | dunkle Linse, leere Spiegel | ein roter Balken je Spiegel | rote Balken, mehr | Weiß auf Rot | weißer Ring | ein zweiter Ring |
| Sahr | Mantelschnur | offener Knoten | Sandknoten | Kupferknoten | Türkis | schwarzer Knoten | derselbe Knoten, zweite Perle |
| Ossar | Kragen | gerissener Knochenspan | kurze Knochenstriche | Knochen auf Rußrot | lange Rippen | Knochenring | Knochenring mit Quersteg |
| Jetzt | Ärmel | olivgrüner Halbstreifen, offen | sandfarbene Striche | schwarze Striche | graue Litze | eine breite gedeckte Litze | dieselbe, eine schmale darüber |

Rang und Orden teilen sich nie dieselbe Stelle. Die Brust bleibt für Orden frei. Das Grundbild ist die Kampfausstattung und endet am Bauch, nicht am Rocksaum. Bei Jetzt liegt der Rang am Ärmel, der Orden als schmales Band über der Weste.

## 34.4 Orden

Ein Orden wird nicht abgelegt. Dieselbe Tat kann reicher werden: Auflage, Fassung, tieferer Schnitt. Eine neue Tat kommt dazu. Wer als Fähnrich einen Orden erhält, trägt ihn als Generalfeldmarschall noch. Ab vielen Stücken rutschen die späteren in eine Schnalle. Das erste bleibt einzeln lesbar.

## 34.5 Narben

Narben sind keine Auswahl. Eine Niederlage gibt eine Wunde, eine schwere Niederlage zwei. Siege und Zeit bauen ab.

| Stufe | Aussehen |
|---|---|
| 0 | glatt |
| 1 | frische Wunde |
| 2 | Narbe |
| 3 | Augenklappe oder eingerissenes Ohr |
| 4 | entstellt |

Stufe 1 heilt ganz. Ab Stufe 2 bleibt ein feiner Strich. Maske und bionisches Auge bei Ossar, Atemmaske ab Hauptmann bei Karsk, gehören zur Uniform, nicht zur Wunde.

## 34.6 Bilder

Etwa 1.100 Bilder: 16 Männer mit Rang, Bart und Schnauzer, 16 Frauen nur mit dem alternden Gesicht, plus fünf Wundmasken für alle. Nicht jede Kombination wird gemalt. Gesicht, Uniform und Haar liegen übereinander.

---


## Versionsstatus

**v0.5 „Grundkonzept“**

Dieses Dokument ist eine Zusammenfassung des bisher diskutierten Regelstands. Es ersetzt keine späteren Playtest-Änderungen.

Bei Änderungen sollen möglichst neue Versionen angelegt werden, sodass die Entwicklung der Regeln nachvollziehbar bleibt.
