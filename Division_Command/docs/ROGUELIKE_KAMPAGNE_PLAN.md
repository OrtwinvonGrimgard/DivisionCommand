# Division Command – Roguelike, Levelsystem & Kampagne

**Stand:** Dezember 2026  
**Status:** Konzept & Ausplanung (noch nicht implementiert)

> **Hinweis (t365, 09.12.2026):** Der Roguelike-Teil (Abschnitt 1) ist als **Roguelite-Modus** in [`design/ROGUELITE_MODUS.md`](design/ROGUELITE_MODUS.md) neu gefasst und als erste spielbare Version umgesetzt (Version 0.684). Die Widersprüche dieses Plans zu den Festlegungen (Seltenheit, Start-Deck 40, Rang-Boni „+1 Start-AP“/Mulligan, Rang aus Siegen, Speicherort) sind dort in Abschnitt 9 aufgelöst: Bronze/Silber/Gold; Gefecht bleibt 60 + 2, Roguelite startet mit etwa 20 Karten; „+1 AP“ nur als Missions-/Run-Modifikator; Speichern lokal. Wo sich beide Dokumente widersprechen, gilt `design/ROGUELITE_MODUS.md`. Levelsystem und Kampagne (Abschnitte 2 und 3) sind weiterhin nicht umgesetzt; die Kampagne soll auf denselben Bausteinen aufsetzen. Der übrige Text dieses Plans ist unverändert.

## Ziel

Ein progressives Freischaltsystem, das den Spieler schrittweise in den vollen Kartenpool (aktuell ~1600+ Karten, Ziel deutlich höher) einführt. Der Spieler soll Decks aus dem gesamten Pool bauen können, nicht nur nationenrein. Gleichzeitig soll es eine lore-konforme Kampagne geben, die die Nationen und ihre Philosophie erlebbar macht.

## 1. Roguelike-Modus (Kartenpool freispielen)

### Grundidee
- Der Spieler startet mit einem kleinen, festen Starter-Pool (z. B. 40–60 Karten).
- Pro Run (Gefecht gegen Bot oder spezielle Gegner) kann er neue Karten freischalten.
- Freigeschaltete Karten werden dauerhaft dem persönlichen Pool hinzugefügt.
- Runs sind relativ kurz (15–30 Minuten) und haben klare Ziele.

### Mechanik-Vorschlag
- **Start-Deck:** 40 Karten (Mix aus Basis-Einheiten, Support, Ausrüstung).
- **Run-Struktur:**
  - 5–8 Gefechte pro Run.
  - Nach jedem Gefecht: Belohnung (1–3 Karten zur Auswahl aus einem Angebot).
  - Angebot basiert auf Nation, bisherigem Deck und Schwierigkeit.
- **Risiko/Reward:**
  - Höhere Schwierigkeit → bessere Karten im Angebot.
  - Tod / Niederlage beendet den Run, behält aber bereits freigeschaltete Karten.
- **Meta-Progression:**
  - Freigeschaltete Karten bleiben.
  - Zusätzlich: Erfahrungspunkte / Ressourcen für permanente Upgrades (z. B. Start-AP, bessere Angebote, Unlock-Slots).

### Freischalt-Logik
- Karten werden nach Rarity / Power-Level gestaffelt.
- Frühe Runs: Commons + Uncommons.
- Spätere Runs: Rares, Legendaries, nationenspezifische Karten.
- Manche Karten nur über bestimmte Nationen oder Events freischaltbar.

## 2. Levelsystem & Offiziersakte

### Verbindung zur bestehenden Offiziersakte
- Der Spieler hat bereits eine Offiziersakte mit Rang (Fähnrich → Generalfeldmarschall).
- Rang beeinflusst:
  - Verfügbare Startkarten.
  - Maximalen Kartenpool.
  - Zugang zu höheren Schwierigkeitsgraden.
- Rangaufstieg durch Siege in Roguelike-Runs und Kampagne.

### Vorschlag
- **Rangstufen:** 16 Ränge (wie bereits definiert).
- Pro Rang: +X neue Karten freischaltbar + kleinere Boni (z. B. +1 Start-AP, bessere Mulligan).
- Visuell: Porträt-Layer (Narben, Auszeichnungen) passen sich dem Rang und den Gefechten an.

## 3. Kampagne

### Grundidee
- Eine größere, storygetriebene Kampagne, die die Nationen und ihre Philosophie erlebbar macht.
- Der Spieler nutzt ein selbstgebautes Deck (aus dem freigeschalteten Pool).
- Missionen haben feste Gegner, Ziele und lore-bezogene Ereignisse.

### Struktur-Vorschlag
- **Akt 1 – Einführung (Rothain / Averon):**
  - Disziplinierte Kriegsführung, Verteidigung, Aufbau.
  - Freischaltung von Basis-Einheiten und Support.
- **Akt 2 – Eskalation (Karsk, Ossaria):**
  - Synthetische Verbesserungen, aggressive Medizin, Opfer.
  - Freischaltung von Spezialkarten und Ausrüstung.
- **Akt 3 – Großkonflikt:**
  - Mehrere Nationen, Allianzen, Verrat.
  - Freischaltung von Legendaries und einzigartigen Ereigniskarten.
- **Akt 4 – Endgame:**
  - Offene Missionen, hohe Schwierigkeit, freie Deck-Wahl.

### Kampagnen-Features
- Feste Missionen mit spezifischen Zielen (z. B. „Halte die Front 5 Züge“, „Zerstöre Artillerie“).
- Lore-Texte und kurze Cutscenes / Text-Ereignisse zwischen Missionen.
- Belohnungen: Karten, Ressourcen, Rangaufstieg, Porträt-Anpassungen.
- Möglichkeit, mit einem „lore-konformen“ Deck zu spielen oder frei zu mischen.

## 4. PvP & Deck-Regeln

- **Freier Pool:** Spieler kann aus allen freigeschalteten Karten bauen.
- **Optionale Einschränkungen:**
  - „Lore-konform“: Nur Karten einer Nation oder einer Allianz.
  - „Standard“: Beliebige Mischung.
- Ranglisten / Matchmaking können diese Modi berücksichtigen.

## 5. Technische Umsetzung (Vorschlag)

### Daten
- `unlocked_cards.json` pro Spieler (oder in der Offiziersakte).
- `campaign_progress.json`.
- Karten haben Metadaten: `rarity`, `nation`, `unlock_requirement`.

### UI
- Roguelike-Menü: Run starten, aktueller Pool anzeigen, Belohnungen wählen.
- Kampagnen-Karte: Missionen, Fortschritt, Lore-Texte.
- Deck-Builder: Filter nach freigeschaltet / Nation / Typ.

### Balancing
- Start-Pool muss spielbar sein, aber nicht übermächtig.
- Freischalt-Rate so wählen, dass der Pool über viele Stunden wächst.
- Kampagne als Hauptweg für seltene Karten.

## 6. Offene Fragen

- Wie viele Karten soll der Start-Pool haben?
- Sollen Runs procedural generiert werden oder feste Kartenfolgen haben?
- Wie stark soll die Nation in der Kampagne den verfügbaren Pool beeinflussen?
- Soll es permanente Meta-Upgrades geben (außer Rang)?
- Wie wird der Fortschritt gespeichert (lokal / Account)?

## Nächste Schritte

1. Start-Pool definieren (konkrete Kartenliste).
2. Erste 5 Roguelike-Belohnungs-Pools entwerfen.
3. Kampagnen-Akt 1 grob skizzieren (Missionen + Lore).
4. Technische Datenstruktur festlegen.
5. UI-Mockups für Run-Belohnung und Kampagnen-Karte.

---

*Dieses Dokument ist ein lebendes Konzept. Änderungen und Ergänzungen sind erwünscht.*
