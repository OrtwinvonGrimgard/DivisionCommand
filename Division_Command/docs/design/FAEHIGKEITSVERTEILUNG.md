# Fähigkeitsverteilung auf die Nationen (festgeschrieben 24.12.2026, t392)

**Status: festgeschrieben (24.12.2026, t392): später nicht neu verteilen.**

Dieses Planungsdokument hält fest, welche Fähigkeiten welche Nation in ihrem Starterdeck bekommt bzw. bekommen soll. Der Nutzer hat am 24.12.2026 (t392) verlangt, die Verteilung in die Planungsdateien einzutragen, damit dieser Punkt später nicht überarbeitet wird. Regeln zu den Wirkmitteln stehen in [`regeln/NIEMANDSLAND.md`](../regeln/NIEMANDSLAND.md); die Zuordnung zu den Nationen steht nur hier.

## 1. Grundsätze

- Die Fähigkeiten sollen **logischer** auf die Nationen verteilt sein, passend zu deren Spielweise.
- **Nebel** und **Leuchtmunition** sind Standardausrüstung: Sie sind verbreitet, aber nicht für jede Nation Pflicht.
- Nebel kommt in die Starterdecks über den **eigenen Mörser der Nation mit Nebelgranate** (eigene Nationskarte mit Niemandsland-Fähigkeit) oder über die neutralen Nebelkarten (Nebelteppich, Fallschirmjägerzug).
- Leuchtmunition bleibt eine **neutrale Standardfähigkeit** (Leuchtkugeln, Leuchtspähtrupp, Leuchtbatterie, Leuchtschirm-Abwurf).
- **Besondere Werkzeuge bleiben bei den passenden Nationen:**
  - Gas: Karsk und Vael (dazu Dargan mit Gasangriff, siehe Tabelle).
  - Pioniere und Hindernisse: Eldran.
  - Täuschung: Vesper und Lyr (Scheinminen).
- **Orthea und Averon** bekommen Leuchtmunition, aber **keinen Nebel**, weil ihre Doktrinen Angriffe auf aufgedeckte Ziele belohnen.

## 2. Stufe 1 – Niemandsland-Fähigkeiten in den Starterdecks (umgesetzt in v0.720)

**Die umgesetzte Verteilung der Stufe 1 ist festgeschrieben (24.12.2026, t392): später nicht neu verteilen.**

### 2.1 Die 14 Tausche aus v0.720

| Nation | Raus | Rein |
|---|---|---|
| Steinmark | `dc_so_minenfeld` Minenfeld legen | `dc_np_steinmark_normmoerser` Normmörser (Nebel) |
| Steinmark | `dc_so_panzersperre` Höckersperre | `dc_so_leuchtmunition` Leuchtkugeln |
| Karsk | `dc_so_stacheldraht` Drahtverhau | `dc_so_panzersperre` Höckersperre |
| Theryn | `dc_so_stacheldraht` Drahtverhau | `dc_np_theryn_wellenmoerser` Wellenmörser (Nebel) |
| Vael | `dc_so_panzersperre` Höckersperre | `dc_np_vael_munitionsmoerser` Munitionsmörser (Nebel) |
| Merovan | `dc_so_panzersperre` Höckersperre | `dc_np_merovan_postenmoerser` Postenmörser (Nebel) |
| Ossaria | `dc_nml_gasschutztrupp` Gasschutztrupp | `dc_np_ossaria_nahdruckmoerser` Nahbereichsmörser (Nebel) |
| Caldris | `dc_so_stacheldraht` Drahtverhau | `dc_np_caldris_abschnittsmoerser` Abschnittsmörser (Nebel) |
| Caldris | `dc_nml_versorgungsabwurf` Versorgungsabwurf | `dc_so_leuchtmunition` Leuchtkugeln |
| Namar | `dc_nml_gasschutztrupp` Gasschutztrupp | `dc_np_namar_schiffsmoerser` Schiffsmörser (Nebel) |
| Rothain | `dc_so_panzersperre` Höckersperre | `dc_so_leuchtmunition` Leuchtkugeln |
| Sahr | `dc_nml_gaswerfer` Gaswerfertrupp | `dc_np_sahr_flussmoerser` Flussmörser (Nebel) |
| Eldran | `dc_nml_pionierzug` Pionierzug | `dc_np_eldran_pioniere_der_grenzmark` Pioniere der Grenzmark |
| Eldran | `dc_nml_versorgungsabwurf` Versorgungsabwurf | `dc_np_eldran_kronmoerser` Kronmörser (Nebel) |

Lyr, Orthea, Averon, Vesper und Dargan blieben unverändert.

### 2.2 Verteilung je Nation im Stand 0.720 (aus `web/js/data/decks.js` geprüft)

Genannt sind die Karten im Starterdeck, die das jeweilige Wirkmittel legen oder damit arbeiten. Pioniere legen Stacheldraht (Pionierpark auch Panzersperren) und räumen; sie stehen deshalb auch in diesen Spalten. „Räumen“ umfasst Pioniere, Sprenggasse (Boden räumen), Gasschutztrupp (Luftschicht räumen) und Pioniereinsatz (Boden-Hindernisse räumen).

| Nation | Nebel | Leuchtmunition | Gas | Gasschutz | Minen | Scheinmine | Stacheldraht | Panzersperre | Pioniere | Räumen | Versorgung |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Steinmark | Normmörser | Leuchtkugeln | – | – | – | – | Pionierzug, Pionierpark, Drahtverhau | Pionierpark | Pionierzug, Pionierpark | Pionierzug, Pionierpark, Pioniereinsatz | – |
| Karsk | – | Leuchtspähtrupp, Leuchtbatterie | Gasangriff, Gaswerfertrupp | Gasschutzlager | – | – | Pionierzug | Höckersperre | Pionierzug | Pionierzug | – |
| Theryn | Fallschirmjägerzug, Nebelteppich, Wellenmörser | Leuchtkugeln | – | – | – | – | Pionierzug | – | Pionierzug | Pionierzug | – |
| Vael | Munitionsmörser | Leuchtkugeln | Gaswerfertrupp, Gasangriff | Gasschutztrupp | – | – | – | – | – | Gasschutztrupp | – |
| Merovan | Postenmörser | – | – | – | Minenfeld legen | Scheinmine | Drahtverhau, Pionierzug | – | Pionierzug | Pionierzug | – |
| Lyr | Nebelteppich | Leuchtspähtrupp | – | – | Minenfeld legen | Scheinmine | Drahtverhau | – | – | – | – |
| Ossaria | Nahbereichsmörser, Nebelteppich | – | – | Versorgungsabwurf | – | – | Pionierzug | Höckersperre | Pionierzug | Pionierzug | Versorgungsabwurf |
| Caldris | Abschnittsmörser | Leuchtkugeln | – | Gasschutzlager | – | – | Pionierpark | Pionierpark, Höckersperre | Pionierpark | Pionierpark | – |
| Orthea | – | Leuchtspähtrupp, Leuchtbatterie, Leuchtkugeln, Leuchtschirm-Abwurf | – | – | – | – | – | – | – | Sprenggasse | – |
| Namar | Fallschirmjägerzug, Schiffsmörser | Leuchtschirm-Abwurf | – | Versorgungsabwurf | – | – | Drahtverhau | – | – | – | Versorgungsabwurf |
| Rothain | Fallschirmjägerzug, Nebelteppich | Leuchtkugeln | – | – | – | – | Pionierzug | – | Pionierzug | Pionierzug, Sprenggasse | – |
| Sahr | Flussmörser, Fallschirmjägerzug, Nebelteppich | Leuchtspähtrupp | – | – | – | Scheinmine | Pionierzug | – | Pionierzug | Pionierzug, Sprenggasse | – |
| Averon | – | Leuchtspähtrupp, Leuchtkugeln, Leuchtschirm-Abwurf | – | – | – | Scheinmine | – | – | – | Sprenggasse | – |
| Vesper | Nebelteppich, Fallschirmjägerzug | – | – | – | Minenfeld legen | Scheinmine | Drahtverhau | – | – | – | – |
| Dargan | – | Leuchtspähtrupp, Leuchtbatterie | Gasangriff | – | Minenfeld legen | – | Drahtverhau | – | – | – | – |
| Eldran | Kronmörser | – | – | – | – | – | Pioniere der Grenzmark, Pionierpark, Drahtverhau | Pionierpark, Höckersperre | Pioniere der Grenzmark, Pionierpark | Pioniere der Grenzmark, Pionierpark | – |

Zusammenfassung, geprüft an den Daten von 0.720:

- **Nebel in 12 von 16** Starterdecks: Steinmark, Theryn, Vael, Merovan, Lyr, Ossaria, Caldris, Namar, Rothain, Sahr, Vesper, Eldran. Ohne Nebel: Karsk, Orthea, Averon, Dargan.
- **Leuchtmunition in 12 von 16** Starterdecks: Steinmark, Karsk, Theryn, Vael, Lyr, Caldris, Orthea, Namar, Rothain, Sahr, Averon, Dargan. Ohne Leuchtmunition: Merovan, Ossaria, Vesper, Eldran.
- **Keine Nation hat weder Nebel noch Leuchtmunition.**
- **Gas:** Karsk (Gasangriff, Gaswerfertrupp), Vael (Gasangriff, Gaswerfertrupp), Dargan (Gasangriff). Sahr hat den Gaswerfertrupp mit 0.720 verloren.
- Hinweis zur Tabelle: Lyr hat zusätzlich „Lauernde Schützen“ und „Wächter am Grat“, die im Nebelfeld stärker kontern, aber selbst keinen Nebel legen; sie sind nicht als Nebelquelle gezählt.

## 3. Stufe 2 – taktische Fähigkeiten (geplant, nicht umgesetzt)

**Die Zuordnung Fähigkeit → Nation ist die festgeschriebene geplante Verteilung (24.12.2026, t392): später nicht neu verteilen.**

| Taktische Fähigkeit | Nationen |
|---|---|
| Vorpostenmeldung | Averon, Orthea |
| Binden | Dargan, Karsk |
| Feuerschutz | Caldris, Ossaria, Namar |
| Gefechtsabbruch | Lyr, Sahr |
| Anmarschstörung | Vesper, Eldran |

Steinmark, Theryn, Vael, Merovan und Rothain sind in Stufe 2 keiner taktischen Fähigkeit zugeordnet.

### 3.1 Vorgeschlagene Kartentausche (Vorschlag auf Kartenebene)

Diese Tausche sind der **Vorschlag**; umgesetzt ist davon nichts.

| Fähigkeit | Nation | Raus (Klasse, AP) | Rein (Klasse, AP) |
|---|---|---|---|
| Vorpostenmeldung | Averon | `dc_b_sensorwagen_787` Sensorwagen (Panzer, 2 AP) | `dc_tac_vorgeschobener_meldetrupp` Vorgeschobener Meldetrupp (Aufklärung, 2 AP) |
| Vorpostenmeldung | Orthea | `dc_b_fachlauf_425` Fachtrupp (Infanterie, 2 AP) | `dc_tac_vorgeschobener_meldetrupp` Vorgeschobener Meldetrupp (Aufklärung, 2 AP) |
| Binden | Dargan | `dc_b_brunn_keil_911` Brunn-Keil (Panzer, 3 AP) | `dc_tac_haltezug_am_knotenpunkt` Haltezug am Knotenpunkt (Infanterie, 3 AP) |
| Binden | Karsk | `dc_b_filterpanzer_365` Filterpanzer (Panzer, 3 AP) | `dc_tac_haltezug_am_knotenpunkt` Haltezug am Knotenpunkt (Infanterie, 3 AP) |
| Feuerschutz | Caldris | `dc_b_etappenwagen_308` Etappenwagen (Panzer, 3 AP) | `dc_tac_unterstutzungsgruppe_am_flugel` Unterstützungsgruppe am Flügel (Infanterie, 3 AP) |
| Feuerschutz | Ossaria | `dc_b_trauerzug_87` Trauerzug (Infanterie, 3 AP) | `dc_tac_unterstutzungsgruppe_am_flugel` Unterstützungsgruppe am Flügel (Infanterie, 3 AP) |
| Feuerschutz | Namar | `dc_b_bahnstadt_keil_489` Bahnstadt-Keil (Panzer, 3 AP) | `dc_tac_unterstutzungsgruppe_am_flugel` Unterstützungsgruppe am Flügel (Infanterie, 3 AP) |
| Gefechtsabbruch | Lyr | `dc_b_engenwalze_71` Engenwalze (Panzer, 3 AP) | `dc_tac_nachhutkompanie` Nachhutkompanie (Infanterie, 3 AP) |
| Gefechtsabbruch | Sahr | `dc_b_lagerkeil_669` Lagerkeil (Panzer, 3 AP) | `dc_tac_nachhutkompanie` Nachhutkompanie (Infanterie, 3 AP) |
| Anmarschstörung | Vesper | `dc_b_hinterraum_878` Hinterraum (Unterstützung, 3 AP) | `dc_tac_anmarschbeobachtung` Anmarschbeobachtung (Unterstützung, 3 AP) |
| Anmarschstörung | Eldran | `dc_b_parlamentsgasse_752` Parlamentsgasse (Unterstützung, 3 AP) | `dc_tac_anmarschbeobachtung` Anmarschbeobachtung (Unterstützung, 3 AP) |

Die AP-Kosten bleiben bei jedem Tausch gleich.

**Offene Frage zur Kartenebene:** Bei Averon, Dargan, Karsk, Caldris, Namar, Lyr und Sahr ersetzt im Vorschlag eine Infanterie- bzw. Aufklärungseinheit einen Panzer. Gefragt wurde, ob Stufe 2 so bleiben soll oder stattdessen eine Infanteriekarte statt eines Panzers ersetzt wird. **Diese Frage wurde gestellt und nicht beantwortet.** Bis zu einer Antwort gelten die vorgeschlagenen Kartentausche oben als geplante Kartentausche; die Zuordnung Fähigkeit → Nation bleibt davon unberührt.

### 3.2 Hinweise für die Umsetzung (offen)

- **Nicht umgesetzt.** Stufe 2 ist nur Planung.
- Die taktischen Karten sind **neutrale Probekarten** (`set_tactical_review`). `tests/test_nation_pools.js`, `tests/test_balance_t237.js` und `tests/test_balance_t238.js` lassen solche Karten in Starterdecks nicht zu; die Tests müssten bei einer Umsetzung angepasst werden.
- In einem lokalen Probelauf war `test_effects.js` für **Karsk** rot; die Ursache ist offen.
- Binden ist seit 0.724 ein passives Pflichtziel für direkte Bodenangriffe, ohne Bewegungsblockade (siehe [`regeln/TAKTISCHE_SCHLUESSELWOERTER.md`](../regeln/TAKTISCHE_SCHLUESSELWOERTER.md)). Die Zuordnung zu Dargan und Karsk bleibt festgeschrieben.
- Karsk und Dargan haben Gas. Kommt Binden in Starterdecks, ist **Gas + Binden** neu zu messen (siehe Messung in [`regeln/NIEMANDSLAND.md`](../regeln/NIEMANDSLAND.md)).
- Vor einem Push einer Umsetzung ist das volle Balance-Gate zu messen.

## 4. Nicht Teil dieser Verteilung

Die diplomatischen Soforteinsätze (K4) sind zurückgestellt und gehören nicht zu dieser Verteilung.
