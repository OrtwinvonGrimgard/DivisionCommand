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
      "befestigung",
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
    "art_status": "platzhalter",
    "max_copies": 99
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
    "art_status": "platzhalter",
    "max_copies": 99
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
    "art_status": "platzhalter",
    "max_copies": 99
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
    "art_status": "platzhalter",
    "max_copies": 99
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
    "art_status": "platzhalter",
    "max_copies": 99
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
    "text": "Kein Nebel, Absetzen oder Hinterhalt; deckt auf. Steilfeuer des Schützen +1 ATK. 1 Zug.",
    "effects": [],
    "layer": "air",
    "nml": {
      "type": "leuchtmunition",
      "turns": 1
    },
    "art_status": "platzhalter",
    "max_copies": 99
  }
];
