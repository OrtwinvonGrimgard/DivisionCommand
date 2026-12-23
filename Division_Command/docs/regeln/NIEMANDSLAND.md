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
