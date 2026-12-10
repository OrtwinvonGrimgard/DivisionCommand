# Roguelite-Modus – Konzept und erste spielbare Version

> **Ab 0.694 (t370):** Kein eigener Menüpunkt mehr. Der Roguelite-Lauf ist der **Feldzug** der Kampagne (siehe [KAMPAGNE_MODUS.md](KAMPAGNE_MODUS.md)); Bildschirm jetzt `web/js/ui/campaign-ui.js`, alte `dc_roguelite`-Stände werden verworfen. Die Lauf-Regeln unten gelten weiter.

**Stand:** 10.12.2026 (Berlin), t366, Version 0.686 (vorher t365, 0.684)
**Status:** erste spielbare Version (MVP) im Spiel; Werte mit **(vorläufig)** sind Standardentscheidungen des Bots und können vom Projektleiter geändert werden.
**Code:** `web/js/data/roguelite.js` (Logik, ohne DOM), `web/js/ui/roguelite-ui.js` (Bildschirm), Anbindung in `web/js/ui/app.js` (`dcStart({ roguelite })`), Deckregel in `web/js/data/catalog.js` (`DC_deckRulesForMode`). Tests: `tests/test_roguelite_t365.js` (in `npm test`), Roguelite-Schritt in `tests/playwright_ui_play.mjs`.
**Vorgänger:** [`ROGUELIKE_KAMPAGNE_PLAN.md`](../ROGUELIKE_KAMPAGNE_PLAN.md) (Konzept vom 04.12.2026). Abschnitt 9 unten löst dessen Widersprüche auf.

## 1. Festlegungen des Projektleiters (09.12.2026)

- Drei getrennte Modi: **Gefecht** (bisheriges Einzelspieler/LAN/Hotseat), **Roguelite**, **Kampagne**. Der Roguelite kommt zuerst.
- Das **Gefecht bleibt unverändert**: 60 Karten + 2 Doktrinen, 5 AP pro Zug. 40 + 2 ist höchstens eine spätere Option, keine Regel.
- Im Roguelite startet man mit **etwa 20 Karten**.
- Die **Kampagne** kommt später und setzt auf denselben Bausteinen auf: Missions-/Knotendefinitionen, Belohnungssystem, Regel-Modifikatoren pro Mission.
- **„+1 AP“ ist nur ein Missions- oder Run-Modifikator**, keine allgemeine Regel.

## 2. Ablauf eines Laufs

1. Hauptmenü → **Roguelite** → Nation und **genau 1 Doktrin** (aus den beiden Nationsdoktrinen) wählen; darunter die Startdeck-Übersicht als Kartenbilder → **Lauf starten** (Knopf direkt unter der Nationswahl).
2. Das Spiel erzeugt das Startdeck (Abschnitt 3) und die Run-Karte (Abschnitt 4) aus einem Zufalls-Seed.
3. Am aktuellen Knoten: **Gefecht beginnen** (Kampfknoten) oder **Rast** wählen.
4. Sieg → Belohnung „1 aus 3“ (Abschnitt 5; Elite: „1 aus 4“), danach der nächste Knoten.
5. **Niederlage beendet den Lauf.** Ein Remis (Frieden) zählt als Niederlage **(vorläufig)**. „Lauf aufgeben“ (zweimal klicken) zählt ebenfalls als Niederlage.
6. Boss besiegt → Lauf gewonnen. Danach „Neuer Lauf“.

Partie verlassen ohne Ende (Menü, Neuladen): Der Knoten bleibt offen, das Gefecht kann neu gestartet werden; es gibt dafür keine Strafe **(vorläufig)**. Aufgeben in der Partie beendet sie regulär als Niederlage.

## 3. Startdeck pro Nation

- **20 Karten + genau 1 Doktrin.** Die Doktrin wählt man beim Laufstart aus den beiden Nationsdoktrinen aus `DC_NATION_DECKS` (voreingestellt: `doktrinen[0]`; **vorläufig**, t366). Sie bleibt den ganzen Lauf über dieselbe.
- Karten nur aus dem 100er-Pool der gewählten Nation, **nur Bronze** **(vorläufig)**, höchstens **2 Kopien** je Karte.
- Mischung: 11 Einheiten, 3 Unterstützung, 3 Soforteinsätze, 3 Ausrüstung **(vorläufig)**.
- **Keine zweite Doktrin im Roguelite** (Nutzerentscheidung 10.12.2026): Die Kombination zweier Doktrinen gibt es nur im Gefecht.
- Deterministisch aus Nation + Seed (Test prüft alle 16 Nationen).

## 4. Run-Karte, Knoten, Schwierigkeit

Linear, 7 Knoten **(vorläufig; keine Verzweigung im MVP)**:

| # | Knoten | Stufe | Gegnerdeck | Doktrinen | Bot | Modifikator |
|---|---|---|---|---|---|---|
| 1 | Gefecht | 1 | 20 | 1 | Schloter (Ausspielen 60 %, Soforteinsatz 15 %, Aggression 35) | – |
| 2 | Gefecht | 2 | 24 | 1 | Schloter (80 %, 30 %, 50) | – |
| 3 | Rast | – | – | – | – | – |
| 4 | Elite | 4 | 32 | 1 | Test mit Vorausschau | – |
| 5 | Gefecht | 3 | 30 | 1 | Test ohne Vorausschau | – |
| 6 | Rast | – | – | – | – | – |
| 7 | Boss | 5 | 40 | 1 | Test mit Vorausschau, Aggression 55 | Zähe Verteidigung: 6 Siegpunkte zum Sieg (beide Seiten) |

- Gegnernation: zufällig, nie die eigene **(vorläufig)**. Gegnerdeck aus dem Starterdeck der Nation (alle Seltenheiten, Kopienlimits), Doktrinen der Nation.
- **Rast:** entweder **Nachschub** (1 aus 3, Bronze 80 / Silber 20 / Gold 0) oder **Karte abgeben** (Deck nicht unter 15).
- **Ereignis-Knoten:** im MVP nicht enthalten (laut Auftrag optional); der Knotentyp lässt sich in `NODE_TYPES` ergänzen.
- Die Bot-Einstellung des Knotens gilt nur für diese Partie; beim Verlassen der Partie stellt `app.js` die vorherige Bot-Einstellung wieder her. Das Bot-Tempo (Denkpause) bleibt die des Spielers.
- Kurzer Headless-Lauf (t365, Bot „Test“ als Spieler gegen den Knoten-Bot, 8 Seeds): Knoten 1 endete in 12–24 Zügen, 6 von 8 für den Spieler; Boss 20 gegen 40 mit 6 SP endete in Zug 27. Das ist **keine Balance-Messung**.

## 5. Belohnung „1 aus 3“ (Elite: „1 aus 4“)

- Nach jedem Kampfsieg (außer Boss) drei **verschiedene** Karten zur Wahl, oder **Überspringen**. Nach dem Elite-Sieg **vier** Karten, nur Silber/Gold (t366, ersetzt die zweite Doktrin).
- Pro Platz wird erst die Seltenheit nach Gewicht gewürfelt, dann eine Karte dieser Seltenheit aus **Nationspool + neutrale Karten** **(vorläufig)**, die das Kopienlimit (Bronze 4, Silber 2, Gold 1) im Deck nicht verletzt.

| Knoten | Bronze | Silber | Gold |
|---|---|---|---|
| Gefecht | 70 | 25 | 5 |
| Elite (1 aus 4) | 0 | 60 | 40 |
| Rast (Nachschub) | 80 | 20 | 0 |

- **Elite-Belohnung (vorläufig, t366):** Der Elite-Sieg ist die schwierigste Partie vor dem Boss. Damit sie sich lohnt, ohne eine zweite Doktrin zu geben, bietet sie **1 aus 4** statt 1 aus 3, und das Angebot enthält **kein Bronze** (Gewichte Silber 60 / Gold 40). Alternativen, die nicht gewählt wurden: 2 Karten gleichzeitig nehmen, oder eine Karte aufwerten. Die Zahl der Angebote (`choices`) und die Gewichte stehen in `NODE_TYPES.elite.reward`.
- Würfe sind reproduzierbar (Lauf-Seed + Zähler); Neuladen ändert ein offenes Angebot nicht.

## 6. Deckgröße pro Modus

| Modus | Hauptdeck | Doktrinen | Kopienlimit |
|---|---|---|---|
| Gefecht (Einzelspieler, LAN, Hotseat) | genau 60 | genau 2 verschiedene | 1/2/4 |
| Roguelite | 15–60 **(vorläufig)** | **genau 1** (t366) | 1/2/4 |

`DC_checkDeckForMatch(cards, doctrines, catalog, mode)` nimmt den Modus als viertes Argument. Ohne Modus (alle bisherigen Aufrufe) und bei unbekanntem Modus gilt das Gefecht mit den unveränderten Meldungen. Die Engine selbst prüft keine Deckgröße.

## 7. Meta-Fortschritt (leicht)

- Gezählt werden Läufe, Siege, Niederlagen und der beste erreichte Knoten.
- Freischaltungen: **keine** (t366). Die frühere Freischaltung „nach dem ersten Sieg Start mit beiden Nationsdoktrinen“ ist entfernt, weil der Roguelite mit genau 1 Doktrin läuft.
- Keine dauerhaften Karten-, AP- oder Mulligan-Boni.

## 8. Speichern

- `localStorage`-Schlüssel `dc_roguelite`: `{ v: 1, users: { <Benutzer-ID>: { run, meta } } }`, je Offiziersakte getrennt (`dc_user_active`).
- Gespeichert wird nach jedem Schritt (Start, Ergebnis, Wahl, Rast). Ein kaputter Stand oder eine fremde Version wird verworfen (leerer Stand).
- „Spielstand zurücksetzen“ löscht den Schlüssel mit (`reset.js` kennt ihn).
- **Migration alter Stände (t366):** Beim Laden (`DCRoguelite.load`) werden Stände aus 0.684 angeglichen: Ein Lauf mit 2 Doktrinen behält nur die **erste**; eine offene Doktrinwahl wird verworfen (danach geht es zum nächsten Knoten, eine gleichzeitig offene Kartenwahl bleibt); Gegnerdecks mit 2 Doktrinen werden auf 1 gekürzt; die entfernte Freischaltung wird gestrichen, die Zähler bleiben. Das Speicherformat bleibt Version 1. Der Roguelite-Bildschirm schreibt die Migration sofort zurück.

## 9. Abgrenzung zur Kampagne und Auflösung der Widersprüche aus dem Plan

| Punkt im Plan (04.12.2026) | Auflösung (t365) |
|---|---|
| Seltenheit Commons/Uncommons/Rares/Legendaries | Es gilt **Bronze/Silber/Gold** wie im Spiel. |
| Start-Deck 40 Karten bzw. 40–60 | Roguelite: **20 + 1** (vorläufig). Gefecht unverändert **60 + 2**. |
| Run = 5–8 Gefechte | 7 Knoten, davon 5 Kämpfe und 2 Rasten (vorläufig). |
| Karten dauerhaft freischalten | Im MVP **nicht**: Belohnungen gelten nur im Lauf. Meta nur leicht (Abschnitt 7). |
| Rang-Boni „+1 Start-AP“, „bessere Mulligan“ | Keine allgemeinen Boni. „+1 AP“ gibt es nur als **Modifikator** (`plus_ap`, im MVP keinem Knoten zugeordnet). |
| Rang aus Siegen | Nicht umgesetzt; der Rang der Offiziersakte bleibt frei wählbar. |
| Speicherort lokal/Account | Lokal in `localStorage`. |
| Kartenzahl „~1600+“ | 1.746 Karten-IDs, davon 1.709 Deckkarten (t364). |

**Kampagne (später):** feste Missionen statt Zufallskarte, eigene Ziele und Texte. Sie soll nutzen:
- `buildNode(catalog, def, i, nation, seed, rand)`: eine Mission ist eine Knotendefinition `{ type, tier, nation?, deckSize?, doctrines?, bot?, modifiers? }`.
- `MODIFIERS`: `{ id, label, rules }`; `rules` überschreibt Katalogregeln nur für die Partie (`new DCEngine.Engine(CATALOG, { seed, rules })`).
- `rollRewards` / `chooseReward` für Belohnungen, `encounterFor` für das Partie-Setup, `load`/`save` für den Stand (eigener Schlüssel nötig).

## 10. Vorläufige Entscheidungen (zur Bestätigung)

1. Startdeck 20 Karten, nur Bronze, max. 2 Kopien, Mischung 11/3/3/3.
2. Genau 1 Doktrin im Roguelite (festgelegt vom Nutzer, 10.12.2026); die Doktrin ist beim Laufstart aus den beiden Nationsdoktrinen **wählbar**, voreingestellt die erste **(vorläufig, Entscheidung des Bots)**.
3. Deckgröße im Roguelite 15–60, genau 1 Doktrin; auch Gegnerdecks haben 1 Doktrin **(vorläufig)**.
4. Run-Karte linear, 7 Knoten: Gefecht, Gefecht, Rast, Elite, Gefecht, Rast, Boss; kein Ereignis-Knoten.
5. Gegner: fremde Zufallsnation, Deck 20 → 24 → 32 (Elite) → 30 → 40 (Boss); Bot Schloter → Test.
6. Boss-Modifikator: 6 statt 5 Siegpunkte (beide Seiten).
7. Belohnungsgewichte wie Tabelle in Abschnitt 5; Pool = Nation + neutral; Überspringen erlaubt.
8. Rast: Nachschub (1 aus 3) oder Karte abgeben (min. 15).
9. Remis und Aufgeben zählen als Niederlage; Partie verlassen ohne Ende kostet nichts.
10. Meta: nur Zähler (Läufe, Siege, Niederlagen, bester Knoten), keine Freischaltung.
12. Elite-Belohnung: 1 aus 4, nur Silber/Gold **(vorläufig)**.
11. Speichern pro Offiziersakte in `dc_roguelite`.

## 11. Offene Punkte

- Balance des Laufs ist **nicht gemessen** (nur technische Headless-Partien).
- Kein Ereignis-Knoten; keine Verzweigung.
- Kartenbilder (t366): siehe Abschnitt 12.
- Kampagne: noch nichts umgesetzt außer den gemeinsamen Bausteinen.

## 12. Kartendarstellung im Roguelite-Bildschirm (t366, 0.686)

- Deck („Deck ansehen“, inkl. Doktrin), Belohnungswahl (1 aus 3, Elite 1 aus 4), Rast (Nachschub-Angebot, „Karte abgeben“), Doktrinwahl und Startdeck-Übersicht zeigen die **echte Kartenvorderseite** wie in der Bibliothek/im Deckbau: neue Funktion `DCLib.faceHtml(id)` in `web/js/ui/library.js` (Bild, oder Entwurfs-Platzhalter `DCCardPh` wie dort).
- Unter jeder Karte Name, Typ und Seltenheit; gleiche Karten sind zusammengefasst (Zähler „2×“).
- **Wahl:** Klick auf die Karte nimmt sie (Belohnung) bzw. gibt sie ab (Rast) bzw. wählt die Doktrin. **Ansehen:** kleiner Knopf „Ansehen“ öffnet die große Kartenansicht der Bibliothek (`DCLib.zoom`), ohne zu wählen; bei Karten ohne Wahlhandlung (Deck, Startdeck) öffnet der Klick auf die Karte die große Ansicht.
- **Raster:** `grid-template-columns: repeat(auto-fill, …)`; Kartenbreite richtet sich nach der Fensterhöhe, damit bei Belohnung/Doktrinwahl die ganze Karte sichtbar ist; unter 700 px Breite kleinere Kacheln. Der Inhalt scrollt in `#rl-root`; der Knopf „Zurück“ bleibt darunter fest.
- Geprüft per Bildschirmfoto bei 1600×900, 1024×576 und 800×600; der `ui-play`-Schritt prüft, dass die Bilder geladen sind.
