# Niemandsland mit zwei Schichten (seit v0.712, t387)

Jedes Feld vor einer Fronteinheit (`p.nml[Abschnitt][Reihe]`) hat zwei Schichten: **Boden** (`ground`) und **Luft** (`air`). Je Schicht liegt höchstens ein Token. Züge-Zähler zählen nur zu Beginn eines Zuges **des Feldbesitzers** herunter, auch ohne Einheit dahinter: „2 Züge“ sind zwei Züge des Feldbesitzers, also zwei volle Runden („1 Zug“ eine, „3 Züge“ drei). Giftgas wirkt zum selben Zeitpunkt, vor dem Herunterzählen.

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

## Regelklarstellungen (seit v0.718, t390)

- **Minenfeld und Scheinmine** reagieren nur auf den direkten Bodenangriff gegen die Einheit dahinter. Steilfeuer (I–V), Lufteinheiten und Luftlandung lösen nichts aus; das Token bleibt verdeckt liegen. (Schweres Steilfeuer III–V sprengt das Minenfeld wie oben beschrieben durch den Einschlag, ohne es zu zünden.)
- **Stacheldraht** nutzt sich nur durch ungepanzerte Fußinfanterie im Bodenangriff ohne Steilfeuer ab; gepanzerte Einheiten walzen ihn unter derselben Bedingung nieder. Der AP-Aufschlag aus dem Feld vor dem Angreifer selbst gilt weiterhin auch für Fußinfanterie mit Steilfeuer.
- **Luft-Schicht:** Liegt Leuchtmunition, verdrängt sie weder Nebel noch Giftgas. Leuchtmunition kann nicht in Giftgas geschossen werden. Sonst ersetzt das neue Token das alte (Leuchtmunition hebt Nebel auf).
- **Beide Seiten wählbar** (z. B. Nebelteppich, Drahtverhau): Das ist Absicht; die Zielwahl warnt vor dem Selbstschaden.

## Messung (t390, Bot gegen Bot, feste Seeds, Starter- und Mischdecks)

Werkzeug: gezielte Auswertung außerhalb des Repos. Die Bots räumen und weichen nicht wie Menschen aus; die Zahlen sind Richtwerte.

**0-AP-Minen und Scheinminen** (je 3.600 Partien mit und ohne die Karte; ohne = an ihrem Platz die vorherige Starterkarte):

| Kennzahl | Minenfeld | Scheinmine |
|---|---|---|
| Ausgespielt in Partien | 37,6 % | 35,4 % |
| Siegquote mit / ohne Karte | 49,8 % / 48,2 % (+1,6) | 52,2 % / 52,9 % (−0,7) |

Über 5.040 Partien (alle Minen beider Seiten): 1.930 Minenzündungen mit 5.790 Schaden und 695 zerstörten Angreifern (0,38 Zündungen je Partie); 1.092 ausgelöste Attrappen. Kein Handlungsbedarf.

**Giftgas + Binden** (Messung mit der früheren Bewegungsblockade; seit 0.724 ist Binden ein passives Pflichtziel ohne Bewegungsblockade, daher neu zu messen, falls Binden in Starterdecks kommt) (Karsk, Vael, Dargan; Starterdecks um vier Binder-Testkarten und ein zweites Gas ergänzt, je 2.160 Partien). Binden gibt es nur auf den Testkarten aus `set_tactical_review`; in Starterdecks kommt die Kombination nicht vor.

| Kennzahl | Bot frei | jede Bindung im Gas erzwungen | Binden abgeschaltet |
|---|---|---|---|
| Gasschaden (Ticks) | 1.258 | 1.269 | 1.230 |
| davon auf gebundene Einheiten | 10 (0,8 %) | 46 (3,6 %) | 0 |
| Gas-Verluste gebundener Einheiten | 0 | 6 | 0 |
| Partien mit gebundener Einheit im Gas | 8 | 42 | 0 |
| Siegquote der Gas-Nation | 45,8 % | 45,8 % | 47,2 % |

Höchstens 2 Gas-Ticks je gebundener Einheit. Kein Handlungsbedarf; neu prüfen, falls Binden in Starterdecks kommt.

**Balance-Gate quick** (15.936 Partien): grün, 0 Fehler. Am Rand (innerhalb der Toleranz von 2 SE): Starter Merovan 37,4 %, Orthea 39,0 %; Misch Averon 38,6 %, Dargan 39,0 %, Rothain 61,9 %, Karsk 61,4 %, Sahr 60,5 %.

## Starterdecks (seit v0.720, t391)

18 verschiedene neutrale Niemandsland-Karten auf 74 Plätzen in den 16 Starterdecks. Dazu zählen eigene Nationskarten mit Niemandsland-Fähigkeit (Mörser mit Nebelgranate, Pioniere der Grenzmark; 10 Plätze). Jedes Starterdeck hat so mindestens 5 Niemandsland-Karten. Nebel in 12, Leuchtmunition in 12 von 16 Decks.

Welche Nation welche Niemandsland-Fähigkeit im Starterdeck hat, steht in [`design/FAEHIGKEITSVERTEILUNG.md`](../design/FAEHIGKEITSVERTEILUNG.md). Diese Verteilung ist festgeschrieben (24.12.2026, t392): später nicht neu verteilen. Dort steht auch die geplante, noch nicht umgesetzte Stufe 2 mit den taktischen Fähigkeiten.
