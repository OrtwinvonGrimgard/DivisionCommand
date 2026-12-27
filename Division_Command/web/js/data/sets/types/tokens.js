/**
 * Token-Karten (Minen, Nebel, …). Nur Daten.
 *
 * Keine Kommentare pro Karte (zu umfangreich). Änderungen an Werten oder
 * Effekten sind Regeländerungen und gehören nicht in diese Aufräumung.
 */
window.DC_SET_TYPES = window.DC_SET_TYPES || {};
window.DC_SET_TYPES["Token"] = [
  {
    "id": "dc_tok_minenfeld",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Minenfeld",
    "verdeckt_ok": true,
    "layer": "ground",
    "nml": {
      "type": "minenfeld",
      "charges": 2
    },
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "minenfeld",
      "token"
    ],
    "text": "Verdecktes Boden-Token vor einer Einheit. Angreifer: 3 Schaden vor dem Kampf. 2 Ladungen. Keine Deckung.",
    "effects": [
      {
        "code": "MINE_TOKEN",
        "param": {
          "dmg": 3
        }
      }
    ],
    "image": "tokens/MINE.png",
    "max_copies": 99
  },
  {
    "id": "dc_tok_stacheldraht",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Stacheldraht",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "stacheldraht",
      "token"
    ],
    "text": "Infanterie im Angriff hindurch: +1 AP, kein Gefechtsbereit/Hinterhalt/Stellungswechsel. 3 Ladungen.",
    "effects": [],
    "layer": "ground",
    "nml": {
      "type": "stacheldraht",
      "charges": 3
    },
    "max_copies": 99,
    "image": "tokens/STACHELDRAHT.png",
    "token_kind": "minenfeld"
  },
  {
    "id": "dc_tok_panzersperre",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Panzersperre",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "panzersperre",
      "token"
    ],
    "text": "Deckung. Fahrzeuge im Angriff hindurch: +1 AP und −2 ATK. Infanterie ignoriert sie.",
    "effects": [],
    "layer": "ground",
    "nml": {
      "type": "panzersperre",
      "grantsCover": true
    },
    "max_copies": 99,
    "image": "tokens/PANZERSPERRE.png",
    "token_kind": "minenfeld"
  },
  {
    "id": "dc_tok_krater",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Granattrichter",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "krater",
      "token"
    ],
    "text": "Deckung 3 Züge. Fahrzeuge +1 AP, kein Stellungswechsel, Infanterie +1 DEF gegen Steilfeuer.",
    "effects": [],
    "layer": "ground",
    "nml": {
      "type": "krater",
      "turns": 3,
      "grantsCover": true
    },
    "max_copies": 99,
    "image": "tokens/KRATER.png",
    "token_kind": "minenfeld"
  },
  {
    "id": "dc_tok_nebel",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Nebel",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "nebel",
      "token"
    ],
    "text": "Verteidiger schlägt zuerst. Blockiert Aufklärungs-Trigger. 2 Züge.",
    "effects": [],
    "layer": "air",
    "nml": {
      "type": "nebel",
      "turns": 2
    },
    "max_copies": 99,
    "image": "tokens/NEBEL.png",
    "token_kind": "nebel"
  },
  {
    "id": "dc_tok_giftgas",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Giftgas",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "giftgas",
      "token"
    ],
    "text": "Zugbeginn: offene, ungepanzerte Infanterie 1 Schaden (nicht verhinderbar) und −1 ATK. 2 Züge.",
    "effects": [],
    "layer": "air",
    "nml": {
      "type": "giftgas",
      "turns": 2
    },
    "max_copies": 99,
    "image": "tokens/GIFTGAS.png",
    "token_kind": "nebel"
  },
  {
    "id": "dc_tok_leuchtmunition",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Leuchtmunition",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "leuchtmunition",
      "token"
    ],
    "text": "Kein Nebel, Tarnen oder Hinterhalt; deckt auf. Steilfeuer des Schützen +1 ATK. Nicht in Giftgas. 1 Zug.",
    "effects": [],
    "layer": "air",
    "nml": {
      "type": "leuchtmunition",
      "turns": 1
    },
    "max_copies": 99,
    "image": "tokens/LEUCHTMUNITION.png",
    "token_kind": "nebel"
  },
  {
    "id": "dc_tok_scheinmine",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Scheinmine",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "scheinmine",
      "token"
    ],
    "text": "Attrappe im Niemandsland: liegt verdeckt wie ein Minenfeld und löst nichts aus.",
    "effects": [],
    "max_copies": 99,
    "layer": "ground",
    "image": "tokens/SCHEINMINE.png",
    "token_kind": "minenfeld"
  },
  {
    "id": "dc_tok_gasschutz",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Gasschutz",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "gasschutz",
      "token"
    ],
    "text": "Statusmarke: Diese Einheit ist gegen Giftgas geschützt (Gasmaske oder Gasschutzlager).",
    "effects": [],
    "max_copies": 99,
    "image": "tokens/GASSCHUTZ.png",
    "token_kind": "nebel"
  },
  {
    "id": "dc_tok_luftlandung",
    "set": "set_alpha",
    "status": "live",
    "typ": "Token",
    "klasse": "",
    "name": "Luftlandung",
    "ap": 0,
    "atk": null,
    "def": null,
    "tags": [
      "luftlandung",
      "token"
    ],
    "text": "Statusmarke: Angriffe dieser Einheit ignorieren Boden-Hindernisse im Niemandsland, auch Minenfelder.",
    "effects": [],
    "max_copies": 99,
    "image": "tokens/LUFTLANDUNG.png",
    "token_kind": "nebel"
  }
];

/* v0.738: Detailansicht der Niemandsland-Token (Klick auf ein Token im Niemandsland).
 * Effekte und Beziehungen stammen aus den Engine-Regeln (engine.js: _nml*, _tickNml, _nmlGas,
 * _hasCover, kwMoveSlots, Kampflogik). Nur Beschreibung, keine Spiellogik. */
window.DC_TOKEN_INSPECT = {
  minenfeld: {
    layer: 'Boden',
    effects: [
      'Liegt verdeckt im Niemandsland vor einer Einheit.',
      'Greift eine Einheit die Einheit dahinter direkt am Boden an, zündet das Minenfeld vor dem Kampf: Der Angreifer erleidet 3 Schaden.',
      'Jede Zündung verbraucht 1 Ladung; ohne Ladungen wird das Minenfeld entfernt.',
      'Gibt keine Deckung.'
    ],
    relations: [
      'Scheinmine: sieht verdeckt genauso aus, löst aber nichts aus.',
      'Luftlandung, Luftfahrzeuge und Steilfeuer zünden das Minenfeld nicht.',
      'Schweres Steilfeuer (III–V) sprengt das Minenfeld; ein Granattrichter bleibt zurück.',
      'Räumen: Räumkommando, Pionierzug, Pionierpark, Pioniere der Grenzmark, Sprenggasse und Pioniereinsatz entfernen Boden-Hindernisse.',
      'Doktrin Bollwerk: Befestigungsanlagen +1 auf ihre Effekte – das Minenfeld macht dann 4 Schaden.',
      'Gelegt von: Minenfeld legen.'
    ]
  },
  scheinmine: {
    layer: 'Boden',
    effects: [
      'Attrappe: liegt verdeckt wie ein Minenfeld.',
      'Wird sie durch einen direkten Bodenangriff ausgelöst, wird sie aufgedeckt und entfernt – es passiert nichts.'
    ],
    relations: [
      'Minenfeld: die Scheinmine tarnt sich als Minenfeld.',
      'Räumen: wie andere Boden-Hindernisse durch Räumkommando, Pioniere, Sprenggasse und Pioniereinsatz entfernbar.',
      'Schweres Steilfeuer (III–V) ersetzt sie durch einen Granattrichter.',
      'Gelegt von: Scheinmine (Soforteinsatz).'
    ]
  },
  stacheldraht: {
    layer: 'Boden',
    effects: [
      'Infanterie, die im Angriff hindurchgeht, zahlt +1 AP.',
      'Infanterie davor: kein Gefechtsbereit, kein Hinterhalt und kein Stellungswechsel.',
      '3 Ladungen: Jeder Infanterie-Bodenangriff hindurch verbraucht 1 Ladung; ohne Ladungen ist der Draht durchschnitten.',
      'Gepanzerte Einheiten walzen den Stacheldraht beim Bodenangriff nieder und entfernen ihn.'
    ],
    relations: [
      'Infanterie: wird gebremst. Gepanzerte Einheiten: walzen ihn nieder. Steilfeuer nutzt ihn nicht ab.',
      'Luftlandung und Luftfahrzeuge ignorieren Boden-Hindernisse.',
      'Schweres Steilfeuer (III–V) sprengt den Stacheldraht; ein Granattrichter bleibt zurück.',
      'Räumen: Räumkommando, Pionierzug, Pionierpark, Pioniere der Grenzmark, Sprenggasse und Pioniereinsatz.',
      'Gelegt von: Drahtverhau, Pionierzug, Pionierpark, Pioniere der Grenzmark.'
    ]
  },
  panzersperre: {
    layer: 'Boden',
    effects: [
      'Gibt der Stellung dahinter Deckung.',
      'Fahrzeuge, die im Angriff hindurchgehen, zahlen +1 AP und haben −2 ATK.',
      'Infanterie ignoriert die Panzersperre.',
      'Bleibt liegen, bis sie geräumt oder ersetzt wird.'
    ],
    relations: [
      'Fahrzeuge: gebremst und geschwächt. Infanterie: unberührt.',
      'Schweres Steilfeuer (III–V) sprengt die Panzersperre nicht.',
      'Deckung: zählt wie eine Befestigung (Boden-Token mit Deckung).',
      'Luftlandung und Luftfahrzeuge ignorieren Boden-Hindernisse.',
      'Räumen: Räumkommando, Pionierzug, Pionierpark, Pioniere der Grenzmark, Sprenggasse und Pioniereinsatz.',
      'Gelegt von: Höckersperre, Pionierpark.'
    ]
  },
  krater: {
    layer: 'Boden',
    effects: [
      'Granattrichter: gibt der Stellung dahinter 3 Züge lang Deckung.',
      'Fahrzeuge, die im Angriff hindurchgehen, zahlen +1 AP.',
      'Die Einheit dahinter kann keinen Stellungswechsel machen.',
      'Infanterie dahinter erhält +1 DEF gegen Steilfeuer (1 Schaden weniger).'
    ],
    relations: [
      'Entsteht durch schweres Steilfeuer (III–V) am Einschlag; dabei werden Minenfeld, Scheinmine und Stacheldraht gesprengt.',
      'Deckung: zählt wie eine Befestigung.',
      'Stellungswechsel: im Krater nicht möglich.',
      'Räumen: Räumkommando, Pioniere, Sprenggasse und Pioniereinsatz.'
    ]
  },
  nebel: {
    layer: 'Luft',
    effects: [
      'Im Kampf schlägt der Verteidiger zuerst.',
      'Blockiert Aufklärungs-Trigger (Vorpostenmeldung, Aufklärung, Aufklärungsschlag) gegen die Einheit dahinter.',
      'Hält 2 Züge.'
    ],
    relations: [
      'Leuchtmunition: Nebel kann nicht in ein ausgeleuchtetes Feld gelegt werden; Leuchtmunition hebt den Nebel-Vorteil auf.',
      'Gilt, sobald Nebel vor dem Angreifer oder vor dem Ziel liegt – auch gegen die eigenen Angriffe.',
      'Rauchgranate: wirkt im Kampf wie ein Nebelfeld.',
      'Überfall-Einheiten treffen im Nebelfeld mit +1 Gegenschlag.',
      'Vertreiben: Gasschutztrupp vertreibt gegnerisch gelegten Nebel.',
      'Gelegt von: Kriegsnebel, Nebelteppich, Mörser mit Nebelgranate, Fallschirmjägerzug.'
    ]
  },
  giftgas: {
    layer: 'Luft',
    effects: [
      'Zu Beginn des Zuges des Feldbesitzers: Offene, ungepanzerte Infanterie dahinter erleidet 1 Schaden (nicht verhinderbar) und hat −1 ATK bis Zugende.',
      'Verdeckte Einheiten, gepanzerte Einheiten und Nicht-Infanterie sind nicht betroffen.',
      'Hält 2 Züge.'
    ],
    relations: [
      'Gasschutz: Gasmaske (Einheit oder Ausrüstung) oder ein offenes Gasschutzlager schützt vor dem Giftgas; Gasschutztrupp und Gaswerfertrupp sind immun.',
      'Leuchtmunition: kann nicht in ein Feld mit Giftgas gelegt werden; Giftgas verdrängt Leuchtmunition nicht.',
      'Vertreiben: Gasschutztrupp und Versorgungsabwurf (eigener Abschnitt).',
      'Gelegt von: Gasangriff, Gaswerfertrupp.'
    ]
  },
  leuchtmunition: {
    layer: 'Luft',
    effects: [
      'Deckt die Einheit dahinter auf.',
      'Kein Nebel, kein Tarnen und kein Hinterhalt für die Einheit dahinter.',
      'Steilfeuer des Spielers, der die Leuchtmunition gelegt hat, macht gegen die Einheit dahinter +1 Schaden.',
      'Hält 1 Zug.'
    ],
    relations: [
      'Nebel: Leuchtmunition hebt den Nebel-Erstschlag auf; Nebel kann nicht in ein ausgeleuchtetes Feld gelegt werden.',
      'Giftgas: Leuchtmunition kann nicht in ein Feld mit Giftgas gelegt werden.',
      'Tarnen und Hinterhalt: durch Leuchtmunition verhindert.',
      'Gelegt von: Leuchtkugeln, Leuchtschirm-Abwurf, Leuchtbatterie, Leuchtspähtrupp.'
    ]
  },
  gasschutz: {
    layer: 'Statusmarke',
    effects: ['Statusmarke an einer Einheit: Diese Einheit ist gegen Giftgas geschützt (Gasmaske oder Gasschutzlager).'],
    relations: ['Giftgas: geschützte Einheiten erleiden weder Schaden noch −1 ATK.', 'Quellen: Gasmaske (Einheit oder Ausrüstung), offenes Gasschutzlager.']
  },
  luftlandung: {
    layer: 'Statusmarke',
    effects: ['Statusmarke an einer Einheit: Angriffe dieser Einheit ignorieren Boden-Hindernisse im Niemandsland, auch Minenfelder.'],
    relations: ['Minenfeld, Stacheldraht, Panzersperre, Granattrichter: werden beim Angriff übergangen.', 'Quelle: Fallschirmjägerzug.']
  }
};
