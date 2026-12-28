# Playtest-Logs

Immer-an Partie-Protokollierung im Browser (IndexedDB), Export und Auswertung.

## Speicherung

- Datenbank: `dc_playtest` (Stores: `games`, `notes`, `meta`)
- Jede Partie startet automatisch beim Match-Beginn (`DCPlayLogger.beginMatch`).
- Persistenz über Sitzungen hinweg — **nicht im Inkognito** spielen und Websitedaten nicht löschen.
- Etwa alle **10 Partien** über das Playtest-Panel exportieren.

## Panel

Button **Playtest** am Spieltisch und **Playtest / Logs** im Titelmenü.

| Tab | Inhalt |
|-----|--------|
| Logs | Liste gespeicherter Partien, Export (ZIP), optional Löschen nach Export |
| Anmerkungen | Text max. 500 Zeichen, Kategorie Anmerkung / Idee / Bug, Liste |
| Chat | jetzt im Tisch-Protokoll (Tab „Chat“); nur Sitzung, kein Export |

## Exportformat (ZIP)

```
manifest.json          # schema, exportedAt, version, counts
logs/<gameId>.json     # eine Datei je Partie
notes/<noteId>.json    # Anmerkungen
notes/_index.json      # Kurzliste
```

### Partie-JSON (Schema 1)

- `id`, `startedAt`, `endedAt`, `version`, `build`, `mode`, `seed`
- `startPlayer`, `coin` (Münzwurf)
- `players[]`: `name`, `nation`, `doctrines[]`, `controller` (`human`/`bot`/`remote`)
- `turns[]`: je Aktion `t`, `thinkMs`, `player`, `actor`, `action`, `botSuggestion`, `botMatch`, `result`, `ap`, `vp`, `front`, optional `combat`
  - ab 0.690 zusätzlich (alle Felder optional, Schema bleibt 1): `card` (Name der gespielten Karte), `targetCard` (Name des Ziels), `ctx` = `{ phase, timing: 'own'|'foreign', apBefore, pending, hand[] }` (Handkartennamen nur bei Aktionen des Menschen; `pending` = offene Auswahl vor der Aktion, z. B. `react-window@0`)
  - ab 0.690: Versuche, die schon die Oberfläche abgelehnt hat (z. B. „Zu wenig AP“, „Nur Soforteinsätze sind außerhalb deines Zuges spielbar“, falsches Feld), stehen als Eintrag mit `ui: true`, `via` (`bar`, `drop`, `arm`), `result.ok = false`, `result.error` (Begründung auf Deutsch) und `result.code` im Log. Engine-Ablehnungen standen schon vorher mit `result.error` im Log.
- `end`: `kind`, `winner`, `reason`, `turns`, `durationMs`, `aborted`

## Auswertung

```bash
node scripts/playtest/analyze_playtest_logs.mjs pfad/zu/dc_playtest_….zip
# oder entpackter Ordner mit logs/ und notes/
```

Kennzahlen: WR je Nation/Doktrin, Kartennutzung, Siegarten, Partielänge, Mensch↔Bot-Abweichung, abgelehnte Aktionen des Menschen (Karte, Quelle, Grund; ab 0.690), Anmerkungen/Bugs.

## LAN-Chat (technisch)

- Transport: bestehende Raum-WebSocket (`server.py`, Port HTTP+1).
- Client: `DCNet.sendChat` / `DCNet.onChat` in `web/js/net.js`.
- Server leitet Nachrichten vom Typ `chat` an **alle anderen** Clients weiter (kein Echo an den Absender).
- Absender trägt die eigene Nachricht nur lokal in die UI ein (Tab „Chat“ im Tisch-Protokoll).
- Chat wird **nicht** gespeichert und **nicht** exportiert; der Verlauf gilt nur für die laufende Sitzung. Alte Partien mit `chat`-Feld werden beim Export rekursiv bereinigt.
- Einschränkungen: nur bei aktiver LAN-Verbindung; max. 400 Zeichen; kein Verlauf vor Verbindungsaufbau; Gast und Host speichern jeweils lokal (Host hat die vollständige Zugliste).

## API (Browser)

- `DCPlayStore` — IndexedDB + ZIP-Export
- `DCPlayLogger` — beginMatch / recordAction / recordReject / actionContext / botSuggest / addChat (No-op, Chat wird nicht geloggt) / finish / abort
- `DCPlayPanel` — show / hide / setTab

## Was im Export steht – und was nicht (Stand 0.690)

Enthalten: Partie-Kopf (Version, Modus, Seed, Münzwurf, Nationen, Doktrinen, Steuerung); je Aktion Zeit, Bedenkzeit, Akteur, Aktion (Typ, Karten-UID, Feld, Ziel), Bot-Vorschlag und Übereinstimmung, Ergebnis (ok, Fehlertext, Code, offene Auswahl), AP und Siegpunkte beider Seiten, beide Fronten mit aktuellen ATK/DEF, Gefechtsergebnis; ab 0.690 Kartennamen, Zeitpunkt, offene Auswahl, Handkartennamen des Menschen und von der Oberfläche abgelehnte Versuche; Anmerkungen aus dem Panel.

Nicht enthalten: Chat, Bildschirmaufnahmen, einzelne Klicks (z. B. Lupe/Vergrößern), die Protokollzeilen des Tisches (Texte wie „Napalm! …“), Handkarten des Gegners, die Liste der wählbaren Ziele einer Zielwahl.

## In-Game-Reports (ab 0.746)

- Knopf **Report** in der Befehlsspalte des Spieltisches. Der Dialog erfasst Kategorie und Beschreibung; Zeitpunkt, Zug, Phase, Position im Aktionsprotokoll und Spielstand kommen automatisch dazu.
- Reports hängen an der Partie (`reports[]` im Partie-JSON, IndexedDB `games`). Im Tutorial gibt es kein Partie-Protokoll; dort bleiben Reports nur im Speicher.
- Export: `logs/<gameId>.json` enthält bei Partien mit Reports zusätzlich `reports[]` (mit `snapshot`) und `zeitstrahl[]` (Aktionen und Reports in chronologischer Folge). Je Partie mit Reports liegt außerdem `auswertung/<gameId>.md` im ZIP: Kopf, **Zeitstrahl** mit `[REPORT #n · Kategorie]` an der jeweiligen Stelle und **Reports / Fehlerberichte** mit Zeitpunkt, Zug, Phase, Beschreibung und Spielstand.
