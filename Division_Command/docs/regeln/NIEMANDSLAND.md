# Niemandsland mit zwei Schichten (seit v0.712, t387)

Jedes Feld vor einer Fronteinheit (`p.nml[Abschnitt][Reihe]`) hat zwei Schichten: **Boden** (`ground`) und **Luft** (`air`). Je Schicht liegt höchstens ein Token. Züge-Zähler laufen zu Beginn **jedes** Zuges ab, auch ohne Einheit dahinter.

Ein Hindernis wirkt auf Angriffe, die durch sein Feld gehen: das Feld vor dem Angreifer und, bei direktem Angriff (ohne Steilfeuer), das Feld vor dem Ziel. Lufteinheiten überfliegen Boden-Hindernisse. Mehrere AP-Aufschläge addieren sich nicht (höchstens +1 AP).

## Boden

| Token | Dauer | Wirkung |
|---|---|---|
| Minenfeld | 2 Ladungen | Verdeckt gelegt. Der Angreifer erleidet vor dem Kampf 3 Schaden. Keine Deckung. Bei 0 Ladungen entfernt. |
| Scheinmine | bis ausgelöst oder geräumt | Liegt wie ein Minenfeld verdeckt, richtet nichts an. |
| Stacheldraht | 3 Ladungen | Infanterie im Angriff: +1 AP, kein Gefechtsbereit, kein Hinterhalt; je Angriff 1 Ladung. Infanterie dahinter: kein Stellungswechsel. Gepanzerte Angreifer ignorieren ihn und walzen ihn nieder. |
| Panzersperre | dauerhaft | Deckung. Gepanzerte und Fahrzeuge (Kette, Rad): +1 AP und −2 ATK. Infanterie ignoriert sie. |
| Granattrichter | 3 Züge | Deckung. Fahrzeuge und Panzer: +1 AP. Kein Stellungswechsel. Infanterie dahinter +1 DEF gegen Steilfeuer. |

**Deckung** geben nur Panzersperre, Granattrichter und Unterstützungskarten mit dem Schlagwort `befestigung`.

**Schweres Steilfeuer (III–V)** reißt nach dem Einschlag einen Granattrichter und sprengt dabei Minenfeld und Stacheldraht. Eine Panzersperre hält stand.

## Luft

| Token | Dauer | Wirkung |
|---|---|---|
| Nebel | 2 Züge | Der Verteidiger schlägt zuerst. Blockiert Aufklärungs-Trigger (Aufklärung, Vorpostenmeldung). |
| Giftgas | 2 Züge | Zu Zugbeginn erleidet offene, ungepanzerte Infanterie 1 nicht verhinderbaren Schaden und hat −1 ATK bis Zugende. Gasmaske (Ausrüstung `gasmaske`, z. B. Maskenplatte) und Panzerung schützen. |
| Leuchtmunition | 1 Zug | Hebt Nebel auf, deckt die verdeckte Einheit dahinter auf, verhindert Absetzen und Hinterhalt. Eigenes Steilfeuer auf das Feld +1 ATK. |

## Räumen und Karten

- **Räumkommando** und die Pionier-Räumung entfernen nur die Boden-Schicht.
- Karten: Minenfeld, Scheinmine, Drahtverhau, Höckersperre, Gasangriff, Leuchtkugeln, Kriegsnebel. Die Rauchgranate erzeugt Nebel nur für den laufenden Kampf.

## Wirkmittel aus Einheiten, Unterstützung und Abwürfen (seit v0.714, t388)

- **Einheitenfähigkeit:** AP werden erst nach der Wahl von Wirkmittel und Feld bezahlt, nur im eigenen Abschnitt; steht „statt Angriff“ dabei, verbraucht sie den Angriff.
- **Unterstützung:** einmal je Zug, jedes Feld; die Karte ist danach erschöpft.
- **Luftlandung:** ignoriert beim Angriff Boden-Hindernisse, auch Minenfelder.
- **Gasschutz:** Einheiten oder Ausrüstung mit `gasmaske` sind gegen Giftgas immun; das Gasschutzlager schützt die gesamte eigene Infanterie.

| Karte | AP | Wirkung |
|---|---|---|
| Pionierzug | 2 | 1 AP statt Angriff: Stacheldraht verlegen oder Boden-Hindernis im Abschnitt räumen. |
| Fallschirmjägerzug | 3 | Luftlandung; beim Ausspielen Nebel. |
| Gasschutztrupp | 2 | Gasmaske. 1 AP statt Angriff: Gas und feindlichen Nebel im Abschnitt räumen. |
| Gaswerfer | 3 | Gasmaske. 2 AP statt Angriff: Giftgas auf den Gegner im Abschnitt. |
| Leuchtspäher | 2 | 1 AP: Leuchtmunition auf den Gegner im Abschnitt. |
| Pionierpark (Unterstützung) | 3 | 1 AP je Zug: Stacheldraht oder Panzersperre legen oder räumen. |
| Leuchtbatterie (Unterstützung) | 2 | 1 AP je Zug: Leuchtmunition. |
| Gasschutzlager (Unterstützung) | 2 | Eigene Infanterie ist gegen Gas immun. |
| Nebelteppich (Soforteinsatz) | 2 | Nebel über einen Abschnitt. |
| Sprenggasse (Soforteinsatz) | 1 | Boden im Abschnitt räumen, 1 Karte ziehen. |
| Leuchtschirm-Abwurf (Soforteinsatz) | 1 | Leuchtmunition über einen gegnerischen Abschnitt. |
| Versorgungsabwurf (Soforteinsatz) | 2 | Eigener Abschnitt: Gas entfernen, 1 heilen, 1 Karte ziehen. |

Mörser erhalten die **Nebelgranate** (1 AP statt Angriff). Die Eldran-Grenzpioniere legen Stacheldraht oder räumen (1 AP statt Angriff).

## Marken (seit v0.716, t389)

Jedes Wirkmittel hat eine Bildmarke unter `web/assets/cards/tokens/`: Dreieck = Boden, Kreis = Luft oder Status. Rohmotive liegen in `web/assets/cards/art-v2/dc_tok_*.jpg`; `python3 scripts/graphics/build_tokens.py` setzt den Rahmen, `npm run build:graphics` erzeugt die Vorderseiten. Die Minenfeld-Marke `MINE.png` ist unverändert.

| Marke | Datei | Wo sichtbar |
|---|---|---|
| Minenfeld | `MINE.png` | Niemandsland, Eckzeichen an der Einheit |
| Scheinmine | `SCHEINMINE.png` | nur für den Leger; der Gegner sieht ein verdecktes Token |
| Stacheldraht, Panzersperre, Granattrichter | `STACHELDRAHT.png`, `PANZERSPERRE.png`, `KRATER.png` | Niemandsland, Eckzeichen an der Einheit |
| Nebel, Giftgas, Leuchtmunition | `NEBEL.png`, `GIFTGAS.png`, `LEUCHTMUNITION.png` | Niemandsland (Luft-Schicht) |
| Gasschutz | `GASSCHUTZ.png` | Einheit mit Gasmaske, oder durch das Gasschutzlager geschützt bei Gas im Feld davor |
| Luftlandung | `LUFTLANDUNG.png` | Einheit mit Luftlandung |

Gasschutz und Luftlandung sind reine Anzeige und ändern keine Regel.
