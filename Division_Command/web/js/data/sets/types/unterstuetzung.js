/**
 * Unterstützungskarten (Katalog). Nur Daten, keine Spiellogik.
 *
 * Keine Kommentare pro Karte (zu umfangreich). Änderungen an Werten oder
 * Effekten sind Regeländerungen und gehören nicht in diese Aufräumung.
 */
window.DC_SET_TYPES = window.DC_SET_TYPES || {};
window.DC_SET_TYPES["Unterstützung"] = [
  {
    "id": "dc_su_sammelpunkt",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Sammelpunkt",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "logistik"
    ],
    "text": "Eigene Infanterie kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "AURA_COST_MOD",
        "param": {
          "filter": "infanterie",
          "delta": -1
        }
      }
    ],
    "flavor": "Hier wird gezählt, wer noch da ist. Und wer fehlt.",
    "image": "unterstuetzung/A034.jpg",
    "max_copies": 4,
    "collector": "A034",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_feldprediger",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Feldprediger",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "glaube"
    ],
    "text": "Einmal pro Zug: eine eigene Infanterie in diesem Abschnitt hat +1 ATK.",
    "effects": [
      {
        "code": "ONCE_SECTION_INFANTRY_ATK",
        "param": {
          "atk": 1
        }
      }
    ],
    "flavor": "Er sagt, es hat Sinn. Sie glauben ihm, weil sie müssen.",
    "image": "unterstuetzung/A038.jpg",
    "max_copies": 4,
    "collector": "A038",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_glaubensbanner",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Glaubensbanner",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "glaube"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Infanterie dort +1 DEF.",
    "effects": [
      {
        "code": "TACTICAL_SECTION_INF_DEF",
        "param": {
          "amount": 1
        }
      }
    ],
    "flavor": "Es hält niemanden am Leben. Es hält sie nur zusammen.",
    "image": "unterstuetzung/A042.jpg",
    "max_copies": 2,
    "collector": "A042",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_artillerie",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Artilleriestellung",
    "ap": 4,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "artillerie",
      "stellung"
    ],
    "text": "Eigene Front +1 ATK. Feuerkommando (2 AP): einer feindlichen Fronteinheit 3 Schaden.",
    "effects": [
      {
        "code": "AURA_FRONT_ATK",
        "param": {
          "atk": 1
        }
      },
      {
        "code": "FIRE_MISSION",
        "param": {
          "ap": 2,
          "dmg": 3
        }
      }
    ],
    "flavor": "Es flieeegen mit Pulver die Kugeln so weit! Ja, so weit!",
    "image": "unterstuetzung/A071.jpg",
    "max_copies": 2,
    "collector": "A071",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_satellit",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Aufklärungssatellit",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Front +2 DEF. Satellitenbild (3 AP): feindliche verdeckte Front kurz aufdecken, nach Bestätigung wieder verdeckt.",
    "effects": [
      {
        "code": "AURA_FRONT_DEF",
        "param": {
          "def": 2
        }
      },
      {
        "code": "SAT_PEEK",
        "param": {
          "ap": 3
        }
      }
    ],
    "flavor": "Wir könnten sogar dein Haus von hier sehen.",
    "image": "unterstuetzung/A072.jpg",
    "max_copies": 2,
    "collector": "A072",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_ausland",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Auslandsvertretung",
    "ap": 5,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "diplomatie"
    ],
    "text": "Zugbeginn +1 AP. Diplomatischer Schutz: nur durch Schattenspiele zerstörbar.",
    "effects": [
      {
        "code": "TURN_AP",
        "param": {
          "ap": 1
        }
      },
      {
        "code": "DIPLO_IMMUNE"
      }
    ],
    "flavor": "Sie können sich nicht vorstellen was man mit einem Gespräch alles erreichen kann.",
    "image": "unterstuetzung/A073.jpg",
    "max_copies": 2,
    "collector": "A073",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_niemand",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Bis niemand mehr lebt",
    "ap": 5,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zugbeginn: zerstöre eine gegnerische Front- oder Supportkarte. Bleibt, bis der Gegner keine solchen Karten mehr hat.",
    "effects": [
      {
        "code": "ATTRITION"
      }
    ],
    "flavor": "Wir werden Frieden haben!",
    "image": "unterstuetzung/A074.jpg",
    "max_copies": 2,
    "collector": "A074",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_drohne",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Drohnenkommando",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "luft"
    ],
    "text": "Drohnenangriff (2 AP): 6 Schaden an feindlicher Front, -1 je feindlicher Luftverteidigung.",
    "effects": [
      {
        "code": "DRONE_STRIKE",
        "param": {
          "ap": 2,
          "dmg": 6
        }
      }
    ],
    "flavor": "Artillerie war gestern.",
    "image": "unterstuetzung/A075.jpg",
    "max_copies": 2,
    "collector": "A075",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_general",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Erfahrener General",
    "ap": 4,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Front +2 DEF. Mehr als zwei Elite an der Front: Zugende +1 Karte. Finte (2 AP): Feind außer Gefecht diesen Zug.",
    "effects": [
      {
        "code": "AURA_FRONT_DEF_GEN",
        "param": {
          "def": 2
        }
      },
      {
        "code": "ELITE_DRAW"
      },
      {
        "code": "FEINT",
        "param": {
          "ap": 2
        }
      }
    ],
    "flavor": "Im Chaos des Krieges bringt Erfahrung den entscheidenden Vorteil.",
    "image": "unterstuetzung/A076.jpg",
    "max_copies": 2,
    "collector": "A076",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_feldlager",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Feldlager",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn jedes deiner Züge: Ziehe 1 zusätzliche Karte, solange diese Unterstützung liegt. Das Handlimit gilt unverändert.",
    "effects": [
      {
        "code": "TURN_DRAW",
        "param": {
          "n": 1
        }
      }
    ],
    "flavor": "Die Operation verläuft genau nach Plan!",
    "image": "unterstuetzung/A077.jpg",
    "max_copies": 2,
    "collector": "A077",
    "rules": [],
    "rarity": "bronze"
  },
  {
    "id": "dc_su_festung",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Festungsanlage",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "befestigung"
    ],
    "text": "Eigene Front +2 Verteidigung.",
    "effects": [
      {
        "code": "AURA_FRONT_DEF",
        "param": {
          "def": 2
        }
      }
    ],
    "flavor": "Das Wunder von Zement!",
    "image": "unterstuetzung/A078.jpg",
    "max_copies": 2,
    "collector": "A078",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_flak",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Flugabwehr",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "luftverteidigung",
      "stellung"
    ],
    "text": "Eigene Front erleidet 1 Luftschaden weniger.",
    "effects": [
      {
        "code": "AA_REDUCE",
        "param": {
          "n": 1
        }
      }
    ],
    "flavor": "Haltet die Augen offen!",
    "image": "unterstuetzung/A079.jpg",
    "max_copies": 2,
    "collector": "A079",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_komm",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Kommunikationszentrum",
    "ap": 4,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Koordination (1 AP): eigene Front greift erneut. Aufklärung (2 AP): 3 Oberste des gegnerischen Decks ordnen.",
    "effects": [
      {
        "code": "REATTACK",
        "param": {
          "ap": 1
        }
      },
      {
        "code": "SCOUT_DECK",
        "param": {
          "ap": 2,
          "n": 3
        }
      }
    ],
    "flavor": "Halten sie Fühlung zum Feind!",
    "image": "unterstuetzung/A080.jpg",
    "max_copies": 2,
    "collector": "A080",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_nebel",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Kriegsnebel",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Nebelwerfer (2 AP): Token vor eigene Front, 2 eigene Züge. Verteidiger Erstschlag. Stapelt mit Mine.",
    "effects": [
      {
        "code": "FOG_TOKEN",
        "param": {
          "ap": 2,
          "turns": 2
        }
      }
    ],
    "flavor": "Die sehen gleich nichts mehr.",
    "image": "unterstuetzung/A081.jpg",
    "max_copies": 2,
    "collector": "A081",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_lager",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Lagerhaus",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Ausrüstungen -1 AP (min. 1). Logistikzentrum (2 AP): erste Ausrüstung im Deck auf die Hand.",
    "effects": [
      {
        "code": "EQUIP_DISCOUNT",
        "param": {
          "n": 1
        }
      },
      {
        "code": "FETCH_EQUIP",
        "param": {
          "ap": 2
        }
      }
    ],
    "flavor": "Logistik ist die Lebenskraft einer Legion.",
    "image": "unterstuetzung/A082.jpg",
    "max_copies": 2,
    "collector": "A082",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_lazarett",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Lazarett",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Heilung (1 AP): Infanterie auf diese Karte, heilt 1 DEF/Zug, zurück nur auf denselben Slot. Stirbt das Lazarett, stirbt der Patient.",
    "effects": [
      {
        "code": "HOSPITAL",
        "param": {
          "ap": 1
        }
      }
    ],
    "flavor": "Dieser darf sein Bein behalten.",
    "image": "unterstuetzung/A083.jpg",
    "max_copies": 2,
    "collector": "A083",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_prop",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Propaganda",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Fronteinheiten kosten 1 AP weniger (min. 1).",
    "effects": [
      {
        "code": "UNIT_DISCOUNT",
        "param": {
          "n": 1
        }
      }
    ],
    "flavor": "Wahrheit? Ihr kennt die Wahrheit! Ihre Lügen sind unser Untergang!",
    "image": "unterstuetzung/A084.jpg",
    "max_copies": 2,
    "collector": "A084",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_radar",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Radarstation",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "luftverteidigung"
    ],
    "text": "Eigene Unterstützungen erleiden 2 Luftschaden weniger.",
    "effects": [
      {
        "code": "RADAR_AA",
        "param": {
          "n": 2
        }
      }
    ],
    "flavor": "Wir haben sie auf dem Schirm",
    "image": "unterstuetzung/A085.jpg",
    "max_copies": 2,
    "collector": "A085",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_schlaefer",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Schläferzelle",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Nach 3 eigenen Zügen: zufällige gegnerische Einheit mit AP ≤ 3 zerstören. Danach auf den Friedhof. Neutralisierung 2 AP (Gegner).",
    "effects": [
      {
        "code": "SLEEPER",
        "param": {
          "turns": 3,
          "maxAp": 3
        }
      },
      {
        "code": "NEUTRALIZE",
        "param": {
          "ap": 2
        }
      }
    ],
    "flavor": "Auch ein schwacher Geist kann eine starke Waffe sein.",
    "image": "unterstuetzung/A086.jpg",
    "max_copies": 2,
    "collector": "A086",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_spion",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Spionagenetzwerk",
    "ap": 4,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zugstart: oberste Feindkarte sehen, optional unters Deck. Taktik (1 AP): nächste Nicht-Sofort-Karte -1 AP.",
    "effects": [
      {
        "code": "PEEK_ENEMY_TOP"
      },
      {
        "code": "TACTIC_DISCOUNT",
        "param": {
          "ap": 1
        }
      }
    ],
    "flavor": "Wissen ist Macht.",
    "image": "unterstuetzung/A087.jpg",
    "max_copies": 2,
    "collector": "A087",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_staat",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Staatspropaganda",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zugstart: +1 Karte je gegnerischer Einheit, die seit dem letzten eigenen Zugstart zerstört wurde.",
    "effects": [
      {
        "code": "KILL_DRAW"
      }
    ],
    "flavor": "Der Erfolg gibt uns Recht.",
    "image": "unterstuetzung/A088.jpg",
    "max_copies": 2,
    "collector": "A088",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_brumm",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Störwagen Brummbär",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "fahrzeug"
    ],
    "text": "Feindliche Front -1 ATK. Funkfeuer (1 AP): fliegende Drohne zerstören. Fehlfunktion (3 AP): Drohne greift Flanke an.",
    "effects": [
      {
        "code": "AURA_ENEMY_ATK",
        "param": {
          "atk": -1
        }
      },
      {
        "code": "JAM_DRONE",
        "param": {
          "ap": 1
        }
      },
      {
        "code": "HIJACK_DRONE",
        "param": {
          "ap": 3
        }
      }
    ],
    "flavor": "Sie hätten bei Kabeln bleiben sollen.",
    "image": "unterstuetzung/A089.jpg",
    "max_copies": 2,
    "collector": "A089",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_auge",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Totale Überwachung",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Gegnerische Einheiten können nicht verdeckt liegen. Fallen bleiben erlaubt.",
    "effects": [
      {
        "code": "NO_FACE_DOWN"
      }
    ],
    "flavor": "Es kann nicht sein, was nicht sein darf.",
    "image": "unterstuetzung/A090.jpg",
    "max_copies": 2,
    "collector": "A090",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_pakt",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Uralter Pakt",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Fronteinheit +2 ATK/+2 DEF. Besiegt sie eine Einheit: 2 Karten ziehen.",
    "effects": [
      {
        "code": "PACT_BOND"
      }
    ],
    "flavor": "Wenn man seit Jahrhunderten wartet, kommt es nicht auf ein paar Stunden an.",
    "image": "unterstuetzung/A091.jpg",
    "max_copies": 2,
    "collector": "A091",
    "rarity": "bronze"
  },
  {
    "id": "dc_su_nest",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Verwundeten-Sammelstelle",
    "ap": 1,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Front -1 Schaden. Lazarett (2 AP): Einheit auf diese Karte, nächsten Zug volle V auf alten Slot.",
    "effects": [
      {
        "code": "REDUCE_DAMAGE",
        "param": {
          "n": 1
        }
      },
      {
        "code": "NEST_BED",
        "param": {
          "ap": 2
        }
      }
    ],
    "flavor": "Sie kämpfen mit dem Leben. Wir gegen den Tod.",
    "image": "unterstuetzung/A092.jpg",
    "max_copies": 2,
    "collector": "A092",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_feuerleitung_153",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Feuerleitung",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Artillerie +1 ATK, weitere +1 ATK, wenn du in diesem Zug einen Soforteinsatz gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "all",
          "filter": "artillerie",
          "atk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "all",
          "filter": "artillerie",
          "atk": 1,
          "when": "played:Soforteinsatz"
        }
      }
    ],
    "flavor": "Wer misst, trifft härter.",
    "image": "unterstuetzung/B153.jpg",
    "max_copies": 1,
    "collector": "B153",
    "rarity": "silver"
  },
  {
    "id": "dc_b_auftragsring_154",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Auftragsring",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 2 an einem beschädigten eigenen Panzer oder einer Artillerie.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2,
          "when": "is:panzer_art"
        }
      }
    ],
    "flavor": "Der Ring sitzt fester als das Ministerium.",
    "image": "unterstuetzung/B154.jpg",
    "max_copies": 1,
    "collector": "B154",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_schichtplan_155",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Schichtplan",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1). Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Die Schicht ist schon eingeteilt.",
    "image": "unterstuetzung/B155.jpg",
    "max_copies": 1,
    "collector": "B155",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_bilanzrede_156",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Bilanzrede",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK, Artillerie dort +2 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "filter": "artillerie"
        }
      }
    ],
    "flavor": "Zwei Wahrheiten — eine für die Straße.",
    "image": "unterstuetzung/B156.jpg",
    "max_copies": 1,
    "collector": "B156",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_werksanzeige_157",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Werksanzeige",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 2 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2
        }
      }
    ],
    "flavor": "Anzeige grün heißt: weiter verbrauchen.",
    "image": "unterstuetzung/B157.jpg",
    "max_copies": 1,
    "collector": "B157",
    "rarity": "silver"
  },
  {
    "id": "dc_b_puppenstaat_158",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Puppenstaat",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 2
        }
      }
    ],
    "flavor": "Der Staat hält die Begründung. Nicht die Stückzahl.",
    "image": "unterstuetzung/B158.jpg",
    "max_copies": 1,
    "collector": "B158",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_erzfall-bericht_159",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Erzfall-Bericht",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Die Halde lügt nicht. Die Stadt schon.",
    "image": "unterstuetzung/B159.jpg",
    "max_copies": 1,
    "collector": "B159",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_dunkle_zeile_160",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Schwarze Liste",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 1
        }
      }
    ],
    "flavor": "Schwarz im Buch, bevor die Begründung kommt.",
    "image": "unterstuetzung/B160.jpg",
    "max_copies": 1,
    "collector": "B160",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_quartalsende_161",
    "set": "set_nations",
    "nation": "Vael",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Quartalsende",
    "ap": 5,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 2 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2
        }
      }
    ],
    "flavor": "Abgeschrieben — nachgeliefert.",
    "image": "unterstuetzung/B161.jpg",
    "max_copies": 1,
    "collector": "B161",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_sammelpunkt_111",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Sammelplatz",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Infanterie kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "AURA_COST_MOD",
        "param": {
          "filter": "infanterie",
          "delta": -1
        }
      }
    ],
    "flavor": "Hier formiert sich die Pflicht.",
    "image": "unterstuetzung/B111.jpg",
    "max_copies": 1,
    "collector": "B111",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_feldprediger_112",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Lagerprediger",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Infanterie dort +1 ATK und +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "filter": "infanterie",
          "def": 1
        }
      }
    ],
    "flavor": "Worte für die, die nicht eifern.",
    "image": "unterstuetzung/B112.jpg",
    "max_copies": 1,
    "collector": "B112",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_glaubensbanner_113",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Glaubensfahne",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Infanterie dort +1 DEF.",
    "effects": [
      {
        "code": "TACTICAL_SECTION_INF_DEF",
        "param": {
          "amount": 1
        }
      }
    ],
    "flavor": "Der Balken hält die Reihe.",
    "image": "unterstuetzung/B113.jpg",
    "max_copies": 1,
    "collector": "B113",
    "rarity": "silver"
  },
  {
    "id": "dc_b_zentralratsplan_114",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Zentralratsplan",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Malen Voss liest nur das Maß.",
    "image": "unterstuetzung/B114.jpg",
    "max_copies": 1,
    "collector": "B114",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_werkhof_115",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Werkhof",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 an bis zu zwei beschädigten eigenen Infanterien.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1,
          "count": 2,
          "when": "is:infanterie"
        }
      }
    ],
    "flavor": "Reparatur ist auch Pflicht.",
    "image": "unterstuetzung/B115.jpg",
    "max_copies": 1,
    "collector": "B115",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_leises_nein_116",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Stiller Widerstand",
    "ap": 4,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 2
        }
      }
    ],
    "flavor": "Elena Miren streitet die Zugabe ab.",
    "image": "unterstuetzung/B116.jpg",
    "max_copies": 1,
    "collector": "B116",
    "rarity": "silver"
  },
  {
    "id": "dc_b_ritusnennung_117",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Ritusnennung",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug, wenn eine andere eigene Einheit zerstört wird: ziehe 2 Karten.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "own_destroyed",
          "do": "draw",
          "n": 2
        }
      }
    ],
    "flavor": "Der Name bleibt im Ritus.",
    "image": "unterstuetzung/B117.jpg",
    "max_copies": 1,
    "collector": "B117",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_genossenschaftslager_118",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Genossenschaftslager",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Infanterie kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true,
          "filter": "infanterie"
        }
      }
    ],
    "flavor": "Das Land ist die Reserve.",
    "image": "unterstuetzung/B118.jpg",
    "max_copies": 1,
    "collector": "B118",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_breite_front_119",
    "set": "set_nations",
    "nation": "Theryn",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Breite Front",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 1
        }
      }
    ],
    "flavor": "Breite vor Tiefe.",
    "image": "unterstuetzung/B119.jpg",
    "max_copies": 1,
    "collector": "B119",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_schwurprotokoll_627",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Schwurprotokoll",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 1
        }
      }
    ],
    "flavor": "Schwurprotokoll. Treue bindet Füße.",
    "image": "unterstuetzung/B627.jpg",
    "max_copies": 1,
    "collector": "B627",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_depot_erbe_628",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Depot Erbe",
    "ap": 1,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Deine Einheiten kosten 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": false
        }
      }
    ],
    "flavor": "Die alten Magazine öffnen sich nicht von allein.",
    "image": "unterstuetzung/B628.jpg",
    "max_copies": 1,
    "collector": "B628",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_abloesungsplan_629",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Ablösungsplan",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK; stehen zwei oder mehr dort, auch +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "when": "pair",
          "def": 1
        }
      }
    ],
    "flavor": "Ablösungsplan. Die Linie reißt nicht.",
    "image": "unterstuetzung/B629.jpg",
    "max_copies": 1,
    "collector": "B629",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_schwerpunktkarte_630",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Schwerpunktkarte",
    "ap": 4,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 2
        }
      }
    ],
    "flavor": "Ein Kreis auf der Karte. Darunter sterben Leute.",
    "image": "unterstuetzung/B630.jpg",
    "max_copies": 1,
    "collector": "B630",
    "rarity": "silver"
  },
  {
    "id": "dc_b_flussrot_umschlag_631",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Flussrot-Umschlag",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Kai, Kran, Befehl — in dieser Reihenfolge.",
    "image": "unterstuetzung/B631.jpg",
    "max_copies": 1,
    "collector": "B631",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_regimentsarchiv_632",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Regimentsarchiv",
    "ap": 1,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug, wenn eine eigene Einheit zerstört wird: ziehe 1 Karte.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "own_destroyed",
          "do": "draw",
          "n": 1
        }
      }
    ],
    "flavor": "Namen bleiben. Körper nicht.",
    "image": "unterstuetzung/B632.jpg",
    "max_copies": 1,
    "collector": "B632",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_kronrat_633",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Kronrat",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Elite und Panzer +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "all",
          "filter": "elite_panzer",
          "def": 1
        }
      }
    ],
    "flavor": "Der Rat tagt, bis der Abschnitt hält.",
    "image": "unterstuetzung/B633.jpg",
    "max_copies": 1,
    "collector": "B633",
    "rarity": "silver"
  },
  {
    "id": "dc_b_werkstattbefehl_634",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Werkstattbefehl",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 2 an einer beschädigten eigenen Einheit, die nicht allein im Abschnitt steht.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2,
          "when": "pair"
        }
      }
    ],
    "flavor": "Werkrott schläft nicht.",
    "image": "unterstuetzung/B634.jpg",
    "max_copies": 1,
    "collector": "B634",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_unfehlbarer_erlass_635",
    "set": "set_nations",
    "nation": "Rothain",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Unfehlbarer Erlass",
    "ap": 4,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 1
        }
      }
    ],
    "flavor": "Unfehlbarer Erlass. Die Krone wankt nicht — du schon.",
    "image": "unterstuetzung/B635.jpg",
    "max_copies": 1,
    "collector": "B635",
    "rarity": "gold"
  },
  {
    "id": "dc_b_durchbruchspunkt_387",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Durchbruchspunkt",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug, wenn eine eigene Einheit zerstört wird: ziehe 1 Karte.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "own_destroyed",
          "do": "draw",
          "n": 1
        }
      }
    ],
    "flavor": "Durchbruchspunkt. Durchbruch frisst Nachschub.",
    "image": "unterstuetzung/B387.jpg",
    "max_copies": 1,
    "collector": "B387",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_implantatlager_388",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Implantatlager",
    "ap": 1,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Ausrüstung kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "EQUIP_DISCOUNT"
      }
    ],
    "flavor": "Teile vor Menschen.",
    "image": "unterstuetzung/B388.jpg",
    "max_copies": 1,
    "collector": "B388",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_weiterkaempfen_protokoll_389",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Weiterkämpfen-Protokoll",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: ziehe 1 Karte, wenn eine eigene Fronteinheit beschädigt ist.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "draw",
          "n": 1,
          "when": "wounded"
        }
      }
    ],
    "flavor": "Weiterkämpfen-Protokoll. Pause ist Ausschuss.",
    "image": "unterstuetzung/B389.jpg",
    "max_copies": 1,
    "collector": "B389",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_leistungsboard_390",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Leistungstafel",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 2 Karten, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 2,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Leistungsboard. Schmerz ist Kennzahl.",
    "image": "unterstuetzung/B390.jpg",
    "max_copies": 1,
    "collector": "B390",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_sezierstation_391",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Sezierstation",
    "ap": 1,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Ausfallanalyse als Ritual.",
    "image": "unterstuetzung/B391.jpg",
    "max_copies": 1,
    "collector": "B391",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_prioritaetsmedizin_393",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Prioritätsmedizin",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Nutzen vor Nähe.",
    "image": "unterstuetzung/B393.jpg",
    "max_copies": 1,
    "collector": "B393",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_offene_front_394",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Offene Front",
    "ap": 3,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Beschädigte eigene Einheiten +1 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "all",
          "atk": 1,
          "when": "damaged"
        }
      }
    ],
    "flavor": "Die Wunde ist der Motor.",
    "image": "unterstuetzung/B394.jpg",
    "max_copies": 1,
    "collector": "B394",
    "rarity": "silver"
  },
  {
    "id": "dc_b_stossleitung_395",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Stoßleitung",
    "ap": 2,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK, beschädigte dort +2 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "when": "damaged"
        }
      }
    ],
    "flavor": "Leitung heiß. Körper heiß.",
    "image": "unterstuetzung/B395.jpg",
    "max_copies": 1,
    "collector": "B395",
    "rarity": "silver"
  },
  {
    "id": "dc_b_koerper_als_system_396",
    "set": "set_nations",
    "nation": "Karsk",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Körper als System",
    "ap": 4,
    "atk": null,
    "def": null,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Körper als System. Der Preis ist die Person.",
    "image": "unterstuetzung/B396.jpg",
    "max_copies": 1,
    "collector": "B396",
    "rarity": "gold"
  },
  {
    "id": "dc_b_knotenhalle_810",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Knotenhalle",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK gegen beobachtete Ziele.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "vs": "observed",
          "vsAtk": 1
        }
      }
    ],
    "flavor": "Halle sieht. Ersetzt das Raster nicht.",
    "image": "unterstuetzung/B810.jpg",
    "max_copies": 1,
    "collector": "B810",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_parlamentsraster_811",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Parlamentsraster",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      }
    ],
    "flavor": "Raster neben der Halle. Mandat zählt.",
    "image": "unterstuetzung/B811.jpg",
    "max_copies": 1,
    "collector": "B811",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_werkhoefe_novaris_812",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Werkhöfe Novaris",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF; stehen zwei oder mehr dort, auch +1 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "when": "pair"
        }
      }
    ],
    "flavor": "Werkhof: Gerät das man auseinandernehmen kann.",
    "image": "unterstuetzung/B812.jpg",
    "max_copies": 1,
    "collector": "B812",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_nordfall_uebung_813",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Nordfall-Übung",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF. Zu Beginn deines Zuges: markiere 1 Feind als beobachtet.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 1
        }
      }
    ],
    "flavor": "Übung schaltet ab. Keine heimliche Leitung.",
    "image": "unterstuetzung/B813.jpg",
    "max_copies": 1,
    "collector": "B813",
    "rarity": "silver"
  },
  {
    "id": "dc_b_lage_offen_desk_814",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Offene Lagezentrale",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 ATK, wenn die Einheit seit deinem letzten Zug nicht versetzt wurde.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 2,
          "when": "still"
        }
      }
    ],
    "flavor": "Korrektur laut. Kontrolle gehört dazu.",
    "image": "unterstuetzung/B814.jpg",
    "max_copies": 1,
    "collector": "B814",
    "rarity": "silver"
  },
  {
    "id": "dc_b_verbindungsnetz_815",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Verbindungsnetz",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK gegen beobachtete Ziele. Zu Beginn deines Zuges: markiere 1 Feind als beobachtet.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "vs": "observed",
          "vsAtk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 1
        }
      }
    ],
    "flavor": "Netz der Bürgerwehr. Knoten vor See.",
    "image": "unterstuetzung/B815.jpg",
    "max_copies": 1,
    "collector": "B815",
    "rarity": "gold"
  },
  {
    "id": "dc_b_westhaven_lager_816",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Westhaven-Lager",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +2 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 2
        }
      }
    ],
    "flavor": "Lager versorgt. Eröffnet keine Front zur See.",
    "image": "unterstuetzung/B816.jpg",
    "max_copies": 1,
    "collector": "B816",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_lydon_werk_817",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lydon-Werk",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug einen Soforteinsatz gespielt hast. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Soforteinsatz"
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Ohne Lydon wird die Halle dunkel.",
    "image": "unterstuetzung/B817.jpg",
    "max_copies": 1,
    "collector": "B817",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_arven_widerspruch_818",
    "set": "set_nations",
    "nation": "Averon",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Arven-Widerspruch",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: markiere 1 Feind als beobachtet.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 1
        }
      }
    ],
    "flavor": "Südland widerspricht der Hauptstadt.",
    "image": "unterstuetzung/B818.jpg",
    "max_copies": 1,
    "collector": "B818",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_velis_front_870",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Velis-Front",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF, solange sie allein im Abschnitt stehen.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "when": "alone",
          "def": 1
        }
      }
    ],
    "flavor": "Velis-Front. Doppelte Linie, eine Wahrheit.",
    "image": "unterstuetzung/B870.jpg",
    "max_copies": 1,
    "collector": "B870",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_archive_871",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Archive",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1
        }
      }
    ],
    "flavor": "Archive dichter als jede Tribüne.",
    "image": "unterstuetzung/B871.jpg",
    "max_copies": 1,
    "collector": "B871",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_siegelstadt_872",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Siegelstadt",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 2 Karten, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 2,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Regal schieben ist ein Zug.",
    "image": "unterstuetzung/B872.jpg",
    "max_copies": 1,
    "collector": "B872",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_stillheim_873",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Stillheim",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Preis gepflegt. Keine Front.",
    "image": "unterstuetzung/B873.jpg",
    "max_copies": 1,
    "collector": "B873",
    "rarity": "silver"
  },
  {
    "id": "dc_b_aemterlande_874",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Ämterlande",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Ämter lesen einander.",
    "image": "unterstuetzung/B874.jpg",
    "max_copies": 1,
    "collector": "B874",
    "rarity": "silver"
  },
  {
    "id": "dc_b_lagebrett_875",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lagebrett",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1, wenn du in diesem Zug einen Soforteinsatz gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "when": "played:Soforteinsatz",
          "scope": "section"
        }
      }
    ],
    "flavor": "Lagebrett. Die Karte lügt nützlich.",
    "image": "unterstuetzung/B875.jpg",
    "max_copies": 1,
    "collector": "B875",
    "rarity": "gold"
  },
  {
    "id": "dc_b_marktvel_876",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Markt von Velis",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 ATK. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 2,
          "def": 0
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Ruf angreifen ist Spielen.",
    "image": "unterstuetzung/B876.jpg",
    "max_copies": 1,
    "collector": "B876",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_siegelwerk_877",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Siegelwerk",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Aufklärung gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Aufklärung"
        }
      }
    ],
    "flavor": "Gerät für den nächsten Zug.",
    "image": "unterstuetzung/B877.jpg",
    "max_copies": 1,
    "collector": "B877",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_hinterraum_878",
    "set": "set_nations",
    "nation": "Vesper",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Hinterraum",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 DEF, solange eine weitere eigene Einheit im Abschnitt steht.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 2,
          "when": "pair"
        }
      }
    ],
    "flavor": "Raum ohne Karte. Trotzdem echt.",
    "image": "unterstuetzung/B878.jpg",
    "max_copies": 1,
    "collector": "B878",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_halle_kalden_930",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Halle Kalden",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: beschädigte eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "when": "damaged",
          "def": 1
        }
      }
    ],
    "flavor": "Halle Kalden. Einzige Änderung — vor den Namen.",
    "image": "unterstuetzung/B930.jpg",
    "max_copies": 1,
    "collector": "B930",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_abschrift_931",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Abschrift",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Abschrift gegen Vorlesung.",
    "image": "unterstuetzung/B931.jpg",
    "max_copies": 1,
    "collector": "B931",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_vorlesehof_932",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Vorlesehof",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Laut gesagt. Gültig.",
    "image": "unterstuetzung/B932.jpg",
    "max_copies": 1,
    "collector": "B932",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_herberge_kalden_933",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Herberge Kalden",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK, wenn die Einheit seit deinem letzten Zug nicht versetzt wurde.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "when": "still"
        }
      }
    ],
    "flavor": "Herberge zur Eintragung.",
    "image": "unterstuetzung/B933.jpg",
    "max_copies": 1,
    "collector": "B933",
    "rarity": "silver"
  },
  {
    "id": "dc_b_markt_mahr_934",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Markt Mahr",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Mahr fordert. Wird nicht Halle.",
    "image": "unterstuetzung/B934.jpg",
    "max_copies": 1,
    "collector": "B934",
    "rarity": "silver"
  },
  {
    "id": "dc_b_schuldblatt_935",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Schuldblatt",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Schuldblatt. Offene Posten. Kein Thron.",
    "image": "unterstuetzung/B935.jpg",
    "max_copies": 1,
    "collector": "B935",
    "rarity": "gold"
  },
  {
    "id": "dc_b_kai_brunn_936",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Kai Brunn",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug einen Soforteinsatz gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Soforteinsatz"
        }
      }
    ],
    "flavor": "Kai unter Hausnamen.",
    "image": "unterstuetzung/B936.jpg",
    "max_copies": 1,
    "collector": "B936",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_lehrbach_937",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lehrbach",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Infanterie kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true,
          "filter": "infanterie"
        }
      }
    ],
    "flavor": "Lehre endet. Neue Zeile.",
    "image": "unterstuetzung/B937.jpg",
    "max_copies": 1,
    "collector": "B937",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_namenhof_938",
    "set": "set_nations",
    "nation": "Dargan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Namenhof",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1). Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Hof mit Schild. Datum bleibt.",
    "image": "unterstuetzung/B938.jpg",
    "max_copies": 1,
    "collector": "B938",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_doppelhaus_750",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Doppelhaus",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Berg und Gasse. Beide echt.",
    "image": "unterstuetzung/B750.jpg",
    "max_copies": 1,
    "collector": "B750",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_zeughaus_brueckenau_751",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Zeughaus Brückenau",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Zeughaus pflegt Gerät, nicht Siege.",
    "image": "unterstuetzung/B751.jpg",
    "max_copies": 1,
    "collector": "B751",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_parlamentsgasse_752",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Parlamentsgasse",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 0
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Gasse bremst. Berg führt.",
    "image": "unterstuetzung/B752.jpg",
    "max_copies": 1,
    "collector": "B752",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_bindungstag_753",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Bindungstag",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Bindung gehalten — morgens beide Häuser.",
    "image": "unterstuetzung/B753.jpg",
    "max_copies": 1,
    "collector": "B753",
    "rarity": "silver"
  },
  {
    "id": "dc_b_stille_aemter_754",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Stille Ämter",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug einen Soforteinsatz gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Soforteinsatz"
        }
      }
    ],
    "flavor": "Akten vor Trinkspruch.",
    "image": "unterstuetzung/B754.jpg",
    "max_copies": 1,
    "collector": "B754",
    "rarity": "silver"
  },
  {
    "id": "dc_b_dauerstellung_755",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Dauerstellung",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1
        }
      }
    ],
    "flavor": "Stellung bleibt. Name bleibt.",
    "image": "unterstuetzung/B755.jpg",
    "max_copies": 1,
    "collector": "B755",
    "rarity": "gold"
  },
  {
    "id": "dc_b_kronland_hof_756",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Kronland-Hof",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 2 Karten, sobald du in diesem Zug einen Soforteinsatz gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 2,
          "when": "played:Soforteinsatz"
        }
      }
    ],
    "flavor": "Hof im Kronland — Staat behält Namen.",
    "image": "unterstuetzung/B756.jpg",
    "max_copies": 1,
    "collector": "B756",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_flusshof_757",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Flusshof",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      }
    ],
    "flavor": "Hof liefert. Keine eigene Front.",
    "image": "unterstuetzung/B757.jpg",
    "max_copies": 1,
    "collector": "B757",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_lichthofen_758",
    "set": "set_nations",
    "nation": "Eldran",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lichthofen",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 DEF. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 2
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Schule lehrt Dauer, nicht Feldzug.",
    "image": "unterstuetzung/B758.jpg",
    "max_copies": 1,
    "collector": "B758",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_wegweiser_192",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Wegweiser",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: dein nächster Panzer kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true,
          "filter": "panzer"
        }
      }
    ],
    "flavor": "Einheiten in diesem Abschnitt kosten 1 weniger zum Schieben.",
    "image": "unterstuetzung/B192.jpg",
    "max_copies": 1,
    "collector": "B192",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_feldkueche_193",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Feldküche",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Im Kern voll. In der Ferne die letzte Ladung.",
    "image": "unterstuetzung/B193.jpg",
    "max_copies": 1,
    "collector": "B193",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_verbindungsstrasse_194",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Verbindungsstraße",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 ATK und +1 DEF. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 2,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Der Zusammenhalt sitzt nicht in der Nähe zu Fuß.",
    "image": "unterstuetzung/B194.jpg",
    "max_copies": 1,
    "collector": "B194",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_haltepunkt_195",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Haltepunkt",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF, solange du eine offene Unterstützung hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1,
          "when": "support"
        }
      }
    ],
    "flavor": "Halten ohne auszunehmen.",
    "image": "unterstuetzung/B195.jpg",
    "max_copies": 1,
    "collector": "B195",
    "rarity": "silver"
  },
  {
    "id": "dc_b_marschordnung_196",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Marschordnung",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 2
        }
      }
    ],
    "flavor": "Schieben und halten — nicht entlassen.",
    "image": "unterstuetzung/B196.jpg",
    "max_copies": 1,
    "collector": "B196",
    "rarity": "silver"
  },
  {
    "id": "dc_b_lizenzhof_197",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lizenzhof",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 0
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Familien zählen Ladung und Verantwortung getrennt.",
    "image": "unterstuetzung/B197.jpg",
    "max_copies": 1,
    "collector": "B197",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_neuviertel_tisch_198",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Neuviertel-Tisch",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 DEF. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 2
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Leerer Platz am Tisch ist Entfernung, kein Ausland.",
    "image": "unterstuetzung/B198.jpg",
    "max_copies": 1,
    "collector": "B198",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_warteblatt_199",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Warteblatt",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug einen Soforteinsatz gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Soforteinsatz"
        }
      }
    ],
    "flavor": "Beschwerde geht denselben Weg wie die Stimme.",
    "image": "unterstuetzung/B199.jpg",
    "max_copies": 1,
    "collector": "B199",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_nachschubader_200",
    "set": "set_nations",
    "nation": "Merovan",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Nachschubader",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Der Staat zahlt, wenn gefahren werden muss.",
    "image": "unterstuetzung/B200.jpg",
    "max_copies": 1,
    "collector": "B200",
    "rarity": "gold"
  },
  {
    "id": "dc_b_linienknoten_690",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Linienknoten",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: stehen dort zwei oder mehr eigene Einheiten, haben sie +1 ATK und +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "when": "pair",
          "def": 1
        }
      }
    ],
    "flavor": "Knoten offen. Linie hält.",
    "image": "unterstuetzung/B690.jpg",
    "max_copies": 1,
    "collector": "B690",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_vorratshalle_691",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Vorratshalle",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1). Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Halle voll — und sie leert sich.",
    "image": "unterstuetzung/B691.jpg",
    "max_copies": 1,
    "collector": "B691",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_umschlagplatz_692",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Umschlagplatz",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 1
        }
      }
    ],
    "flavor": "Umschlag vor Stellung.",
    "image": "unterstuetzung/B692.jpg",
    "max_copies": 1,
    "collector": "B692",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_vertragsnetz_693",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Vertragsnetz",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 1
        }
      }
    ],
    "flavor": "Netz der Städte. Kein Thron.",
    "image": "unterstuetzung/B693.jpg",
    "max_copies": 1,
    "collector": "B693",
    "rarity": "silver"
  },
  {
    "id": "dc_b_umschlagzentrale_694",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Umschlagzentrale",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 ATK. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 2,
          "def": 0
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Zentrale in Sarun — höflich, laut.",
    "image": "unterstuetzung/B694.jpg",
    "max_copies": 1,
    "collector": "B694",
    "rarity": "silver"
  },
  {
    "id": "dc_b_handelsfront_695",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Handelsfront",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      }
    ],
    "flavor": "Front ist der Weg. Nicht die Fahne.",
    "image": "unterstuetzung/B695.jpg",
    "max_copies": 1,
    "collector": "B695",
    "rarity": "gold"
  },
  {
    "id": "dc_b_doppelkolonne_696",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Doppelkolonne",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF, solange eine weitere eigene Einheit im Abschnitt steht.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1,
          "when": "pair"
        }
      }
    ],
    "flavor": "Zwei Kolonnen nebeneinander.",
    "image": "unterstuetzung/B696.jpg",
    "max_copies": 1,
    "collector": "B696",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_wasserstelle_697",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Wasserstelle",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 2 Karten, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 2,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Wasser für den, der fährt.",
    "image": "unterstuetzung/B697.jpg",
    "max_copies": 1,
    "collector": "B697",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_meilenstein_698",
    "set": "set_nations",
    "nation": "Sahr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Meilenstein",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK, bei eigener Überzahl dort +2 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "when": "superior"
        }
      }
    ],
    "flavor": "Stein zählt Strecke, nicht Sieg.",
    "image": "unterstuetzung/B698.jpg",
    "max_copies": 1,
    "collector": "B698",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_feuerplanstelle_570",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Feuerplanstelle",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: decke 1 verdeckte gegnerische Fronteinheit auf.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "reveal",
          "n": 1
        }
      }
    ],
    "flavor": "Drei Schlüssel. Eine Karte.",
    "image": "unterstuetzung/B570.jpg",
    "max_copies": 1,
    "collector": "B570",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_stabskarte_571",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Stabskarte",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: decke 1 verdeckte gegnerische Fronteinheit auf.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "reveal",
          "n": 1
        }
      }
    ],
    "flavor": "Karte ohne Denkmal.",
    "image": "unterstuetzung/B571.jpg",
    "max_copies": 1,
    "collector": "B571",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_depotfreigabe_572",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Depotfreigabe",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF. Eigene Einheiten im gewählten Abschnitt: Der erste Schaden je Zug sinkt um 1.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "def": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "negate",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Freigabe vor Wagen.",
    "image": "unterstuetzung/B572.jpg",
    "max_copies": 1,
    "collector": "B572",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_feuerleitblatt_573",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Feuerleitblatt",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK gegen beobachtete Ziele.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "vs": "observed",
          "vsAtk": 1
        }
      }
    ],
    "flavor": "Leitblatt teilen.",
    "image": "unterstuetzung/B573.jpg",
    "max_copies": 1,
    "collector": "B573",
    "rarity": "silver"
  },
  {
    "id": "dc_b_kommissionsdepot_574",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Kommissionsdepot",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      }
    ],
    "flavor": "Depot der Kommission.",
    "image": "unterstuetzung/B574.jpg",
    "max_copies": 1,
    "collector": "B574",
    "rarity": "silver"
  },
  {
    "id": "dc_b_grossfeuerplan_575",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Großfeuerplan",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: decke 1 verdeckte gegnerische Fronteinheit auf.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "reveal",
          "n": 1
        }
      }
    ],
    "flavor": "Plan vor Schuss. Nicht danach.",
    "image": "unterstuetzung/B575.jpg",
    "max_copies": 1,
    "collector": "B575",
    "rarity": "gold"
  },
  {
    "id": "dc_b_lagerordnung_576",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lagerordnung",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF, solange eine weitere eigene Einheit im Abschnitt steht. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 1,
          "when": "pair"
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Ordnung vor Marsch.",
    "image": "unterstuetzung/B576.jpg",
    "max_copies": 1,
    "collector": "B576",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_lagebericht_577",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lagebericht",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug aufgedeckt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "revealed"
        }
      }
    ],
    "flavor": "Bericht neben dem Amtsblatt.",
    "image": "unterstuetzung/B577.jpg",
    "max_copies": 1,
    "collector": "B577",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_landesfreigabe_578",
    "set": "set_nations",
    "nation": "Steinmark",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Landesfreigabe",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      }
    ],
    "flavor": "Land gibt Straße — oder nicht.",
    "image": "unterstuetzung/B578.jpg",
    "max_copies": 1,
    "collector": "B578",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_hafenlieferung_510",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Hafenlieferung",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Artillerie kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true,
          "filter": "artillerie"
        }
      }
    ],
    "flavor": "Lieferung vor Meinung.",
    "image": "unterstuetzung/B510.jpg",
    "max_copies": 1,
    "collector": "B510",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_nachschubboot_511",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Nachschubboot",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, solange du eine offene Unterstützung hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "support"
        }
      }
    ],
    "flavor": "Boot trägt. Es hält keine Stellung.",
    "image": "unterstuetzung/B511.jpg",
    "max_copies": 1,
    "collector": "B511",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_versorgungsschiff_512",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Versorgungsschiff",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK, wenn du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Schiff ist Weg. Nicht Einheit.",
    "image": "unterstuetzung/B512.jpg",
    "max_copies": 1,
    "collector": "B512",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_nachschubader_513",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Nachschubstrang",
    "ap": 5,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1). Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Ader zwischen den Kais.",
    "image": "unterstuetzung/B513.jpg",
    "max_copies": 1,
    "collector": "B513",
    "rarity": "silver"
  },
  {
    "id": "dc_b_volle_front_lager_514",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lager der Vollen Front",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      }
    ],
    "flavor": "Lager der vollen Front.",
    "image": "unterstuetzung/B514.jpg",
    "max_copies": 1,
    "collector": "B514",
    "rarity": "silver"
  },
  {
    "id": "dc_b_offener_kai_515",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Offener Kai",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      }
    ],
    "flavor": "Offener Kai — Bund, kein Hof.",
    "image": "unterstuetzung/B515.jpg",
    "max_copies": 1,
    "collector": "B515",
    "rarity": "gold"
  },
  {
    "id": "dc_b_solkai_werft_516",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Solkai-Werft",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt. Zu Beginn deines Zuges: heile 2 an einer beschädigten eigenen Einheit dort.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2,
          "scope": "section"
        }
      }
    ],
    "flavor": "Werft repariert Achsen. Keine Sterne.",
    "image": "unterstuetzung/B516.jpg",
    "max_copies": 1,
    "collector": "B516",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_maris_halle_517",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Maris-Halle",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit und eine Ausrüstung gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit&played:Ausrüstung"
        }
      }
    ],
    "flavor": "Halle spricht. Sie setzt den Marktpreis nicht.",
    "image": "unterstuetzung/B517.jpg",
    "max_copies": 1,
    "collector": "B517",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_bahnstadt_lager_518",
    "set": "set_nations",
    "nation": "Namar",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Bahnstadt-Lager",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 1
        }
      }
    ],
    "flavor": "Fahrplan wird Stellung.",
    "image": "unterstuetzung/B518.jpg",
    "max_copies": 1,
    "collector": "B518",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_steinwall_231",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Steinwall",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK gegen Einheiten, die seit dem letzten Zug eingerückt sind.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "vs": "entering",
          "vsAtk": 1
        }
      }
    ],
    "flavor": "Stein, nicht Sitz.",
    "image": "unterstuetzung/B231.jpg",
    "max_copies": 1,
    "collector": "B231",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_hangstellung_232",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Hangstellung",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK gegen Einheiten, die seit dem letzten Zug eingerückt sind.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "vs": "entering",
          "vsAtk": 1
        }
      }
    ],
    "flavor": "Stellung in der Enge.",
    "image": "unterstuetzung/B232.jpg",
    "max_copies": 1,
    "collector": "B232",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_passsperre_233",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Passsperre",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK gegen Einheiten, die seit dem letzten Zug eingerückt sind.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "vs": "entering",
          "vsAtk": 1
        }
      }
    ],
    "flavor": "Sperre ohne gemeinsamen Befehl.",
    "image": "unterstuetzung/B233.jpg",
    "max_copies": 1,
    "collector": "B233",
    "rarity": "silver"
  },
  {
    "id": "dc_b_verteilte_vorraete_234",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Verteilte Vorräte",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 2 an einer beschädigten eigenen Einheit, die allein im Abschnitt steht.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2,
          "when": "alone"
        }
      }
    ],
    "flavor": "Vorräte im Tal. Kein gemeinsames Lager.",
    "image": "unterstuetzung/B234.jpg",
    "max_copies": 1,
    "collector": "B234",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_lesehof_235",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Lesehof",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Einheit gespielt hast. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Einheit"
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Getagt wird jedes Mal woanders.",
    "image": "unterstuetzung/B235.jpg",
    "max_copies": 1,
    "collector": "B235",
    "rarity": "silver"
  },
  {
    "id": "dc_b_tunnelnetz_236",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Tunnelnetz",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 DEF, solange sie allein im Abschnitt stehen.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "when": "alone",
          "def": 2
        }
      }
    ],
    "flavor": "Leichte Geräte, die ein Tal selbst tragen kann.",
    "image": "unterstuetzung/B236.jpg",
    "max_copies": 1,
    "collector": "B236",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_eidkopie_237",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Eidkopie",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "def": 2
        }
      }
    ],
    "flavor": "Dasselbe Recht an mehr als einem Ort.",
    "image": "unterstuetzung/B237.jpg",
    "max_copies": 1,
    "collector": "B237",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_nachbarhilfe_238",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Nachbarhilfe",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 1,
          "atk": 1
        }
      }
    ],
    "flavor": "Hilfe bleibt Hilfe und wird nicht Besatzung.",
    "image": "unterstuetzung/B238.jpg",
    "max_copies": 1,
    "collector": "B238",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_passwache_239",
    "set": "set_nations",
    "nation": "Lyr",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Passwache",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Infanterie dort +1 ATK gegen Einheiten, die seit dem letzten Zug eingerückt sind.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "vs": "entering",
          "vsAtk": 1,
          "filter": "infanterie"
        }
      }
    ],
    "flavor": "Die Stellung gehört trotzdem nur diesem Tal.",
    "image": "unterstuetzung/B239.jpg",
    "max_copies": 1,
    "collector": "B239",
    "rarity": "gold"
  },
  {
    "id": "dc_b_sanitaetszelt_330",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Sanitätszelt",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit im gewählten Abschnitt.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1,
          "scope": "section"
        }
      }
    ],
    "flavor": "Weiße Plane, ruhige Stimmen.",
    "image": "unterstuetzung/B330.jpg",
    "max_copies": 1,
    "collector": "B330",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_feldbaeckerei_331",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Feldbäckerei",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 0,
          "atk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Tellersatz vor dem Angriffssatz.",
    "image": "unterstuetzung/B331.jpg",
    "max_copies": 1,
    "collector": "B331",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_versorgungspunkt_332",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Versorgungspunkt",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit. Einmal pro Zug: deine nächste Einheit kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": true
        }
      }
    ],
    "flavor": "Zuteilung hält die Front.",
    "image": "unterstuetzung/B332.jpg",
    "max_copies": 1,
    "collector": "B332",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_gesundheim_333",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Gesundheim",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit im gewählten Abschnitt, die in deinem letzten Zug nicht angegriffen hat.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1,
          "scope": "section",
          "when": "rested"
        }
      }
    ],
    "flavor": "Klinik und Liste — dieselbe Tür.",
    "image": "unterstuetzung/B333.jpg",
    "max_copies": 1,
    "collector": "B333",
    "rarity": "silver"
  },
  {
    "id": "dc_b_wohnzuteilung_334",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Wohnzuteilung",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK; wer zuletzt nicht angriff, auch +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 0,
          "when": "rested",
          "def": 1
        }
      }
    ],
    "flavor": "Schlüssel und Akte aus einer Hand.",
    "image": "unterstuetzung/B334.jpg",
    "max_copies": 1,
    "collector": "B334",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_sicherheitsforum_335",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Sicherheitsforum",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 an bis zu zwei beschädigten eigenen Einheiten.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1,
          "count": 2
        }
      }
    ],
    "flavor": "Aufruhr und Mangel sind dieselbe dünne Stelle.",
    "image": "unterstuetzung/B335.jpg",
    "max_copies": 1,
    "collector": "B335",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_gemeinschaftskueche_336",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Gemeinschaftsküche",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Grünfeld meldet. Die Küche hält.",
    "image": "unterstuetzung/B336.jpg",
    "max_copies": 1,
    "collector": "B336",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_aktenlage_337",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Aktenlage",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 1
        }
      }
    ],
    "flavor": "Leistung gegen Zugriff.",
    "image": "unterstuetzung/B337.jpg",
    "max_copies": 1,
    "collector": "B337",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_vollstaendige_ruhe_338",
    "set": "set_nations",
    "nation": "Caldris",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Vollständige Ruhe",
    "ap": 5,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Rasten als Doktrin. Nicht als Faulheit.",
    "image": "unterstuetzung/B338.jpg",
    "max_copies": 1,
    "collector": "B338",
    "rarity": "gold"
  },
  {
    "id": "dc_b_feldschmied_270",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Feldschmied",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Ausrüstung kostet 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "EQUIP_DISCOUNT"
      }
    ],
    "flavor": "Stück, Glas, Dichtung — nicht Heiligkeit.",
    "image": "unterstuetzung/B270.jpg",
    "max_copies": 1,
    "collector": "B270",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_schmiedefeuer_271",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Schmiedefeuer",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Eigene Einheiten mit Ausrüstung +1 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "all",
          "def": 1,
          "when": "equipped"
        }
      }
    ],
    "flavor": "Ernst ohne Liturgie.",
    "image": "unterstuetzung/B271.jpg",
    "max_copies": 1,
    "collector": "B271",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_ahnentafel_272",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Ahnentafel",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug, wenn eine eigene Einheit zerstört wird: ziehe 1 Karte.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "own_destroyed",
          "do": "draw",
          "n": 1
        }
      }
    ],
    "flavor": "Name im Dienst. Nicht als Forderung.",
    "image": "unterstuetzung/B272.jpg",
    "max_copies": 1,
    "collector": "B272",
    "rarity": "silver"
  },
  {
    "id": "dc_b_namensliste_273",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Namensliste",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +2 ATK.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "atk": 2
        }
      }
    ],
    "flavor": "Liste der Lebenden zuerst.",
    "image": "unterstuetzung/B273.jpg",
    "max_copies": 1,
    "collector": "B273",
    "rarity": "silver"
  },
  {
    "id": "dc_b_hof_der_namen_274",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Hof der Namen",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 an einer beschädigten eigenen Einheit mit Ausrüstung.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1,
          "when": "equipped"
        }
      }
    ],
    "flavor": "Valeris setzt Zeichen. Nicht die Politik.",
    "image": "unterstuetzung/B274.jpg",
    "max_copies": 1,
    "collector": "B274",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_helles_amt_275",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Helles Amt",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug: ziehe 1 Karte, sobald du in diesem Zug eine Ausrüstung gespielt hast.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "played",
          "do": "draw",
          "n": 1,
          "when": "played:Ausrüstung"
        }
      }
    ],
    "flavor": "Regierung ohne Maske.",
    "image": "unterstuetzung/B275.jpg",
    "max_copies": 1,
    "collector": "B275",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_bergungspunkt_276",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Bergungspunkt",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 an einer beschädigten eigenen Infanterie.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1,
          "when": "is:infanterie"
        }
      }
    ],
    "flavor": "Zuerst bergen. Zuletzt das Zeichen.",
    "image": "unterstuetzung/B276.jpg",
    "max_copies": 1,
    "collector": "B276",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_werkvertrag_277",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Werkvertrag",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Wähle beim Ausspielen einen Abschnitt: eigene Einheiten dort +1 ATK und +2 DEF.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "aura",
          "scope": "section",
          "def": 2,
          "atk": 1
        }
      }
    ],
    "flavor": "Vertrag mit dem Amt. Kein Rohling der Truppe.",
    "image": "unterstuetzung/B277.jpg",
    "max_copies": 1,
    "collector": "B277",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_totenwall_278",
    "set": "set_nations",
    "nation": "Ossaria",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Totenwall",
    "ap": 5,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Einmal pro Zug, wenn eine eigene Einheit zerstört wird: ziehe 2 Karten.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "trigger",
          "on": "own_destroyed",
          "do": "draw",
          "n": 2
        }
      }
    ],
    "flavor": "Abnutzung als Deckung. Nicht als Hunger.",
    "image": "unterstuetzung/B278.jpg",
    "max_copies": 1,
    "collector": "B278",
    "rarity": "gold"
  },
  {
    "id": "dc_b_laborzelt_450",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Laborzelt",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: markiere 2 Feind als beobachtet.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 2
        }
      }
    ],
    "flavor": "Zelt misst. Es unterschreibt nicht.",
    "image": "unterstuetzung/B450.jpg",
    "max_copies": 1,
    "collector": "B450",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_institutsguertel_451",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Institutsgürtel",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Deine Aufklärung kosten 1 AP weniger (mind. 1).",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "discount",
          "delta": -1,
          "once": false,
          "filter": "aufklaerung"
        }
      }
    ],
    "flavor": "Gürtel der Institute — neben dem Saal.",
    "image": "unterstuetzung/B451.jpg",
    "max_copies": 1,
    "collector": "B451",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_saal_der_unterschrift_452",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Saal der Unterschrift",
    "ap": 4,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 2 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2
        }
      }
    ],
    "flavor": "Unterschrift sichtbar. Nicht hinter der Zahl.",
    "image": "unterstuetzung/B452.jpg",
    "max_copies": 1,
    "collector": "B452",
    "rarity": "silver"
  },
  {
    "id": "dc_b_kliniktief_453",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Tiefklinik",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Behandelt. Bewertet Leben nicht.",
    "image": "unterstuetzung/B453.jpg",
    "max_copies": 1,
    "collector": "B453",
    "rarity": "silver"
  },
  {
    "id": "dc_b_methodenblatt_454",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Methodenblatt",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: markiere 1 Feind als beobachtet. Zu Beginn deines Zuges: heile 1 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      }
    ],
    "flavor": "Ergebnis ohne Verfahren ist Gerücht.",
    "image": "unterstuetzung/B454.jpg",
    "max_copies": 1,
    "collector": "B454",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_zahlenhof_455",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Zahlenhof",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 2 DEF an einer beschädigten eigenen Einheit.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 2
        }
      }
    ],
    "flavor": "Hof zählt zweimal — und sagt warum.",
    "image": "unterstuetzung/B455.jpg",
    "max_copies": 1,
    "collector": "B455",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_messau_bank_456",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Messau-Bank",
    "ap": 1,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: markiere 1 Feind als beobachtet.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 1
        }
      }
    ],
    "flavor": "Gerät ohne Herrschaft.",
    "image": "unterstuetzung/B456.jpg",
    "max_copies": 1,
    "collector": "B456",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_probennetz_457",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Probennetz",
    "ap": 3,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: markiere 1 Feind als beobachtet.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 1
        }
      }
    ],
    "flavor": "Netz der Proben. Kein Netz des Werts.",
    "image": "unterstuetzung/B457.jpg",
    "max_copies": 1,
    "collector": "B457",
    "rarity": "bronze"
  },
  {
    "id": "dc_b_abbruchregel_458",
    "set": "set_nations",
    "nation": "Orthea",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "Unterstützung",
    "name": "Abbruchregel",
    "ap": 2,
    "atk": 0,
    "def": 0,
    "verdeckt_ok": false,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Zu Beginn deines Zuges: heile 1 an einer beschädigten eigenen Einheit und markiere 1 Feind als beobachtet.",
    "effects": [
      {
        "code": "CM",
        "param": {
          "k": "turnheal",
          "n": 1
        }
      },
      {
        "code": "CM",
        "param": {
          "k": "turn",
          "do": "observe",
          "n": 1
        }
      }
    ],
    "flavor": "Abbruch ist Lehre. Nicht Schwäche.",
    "image": "unterstuetzung/B458.jpg",
    "max_copies": 1,
    "collector": "B458",
    "rarity": "bronze"
  },
  {
    "id": "dc_nml_pionierpark",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Pionierpark",
    "ap": 3,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "pionier"
    ],
    "text": "1×/Zug, 1 AP: Stacheldraht oder Panzersperre verlegen oder ein Boden-Hindernis räumen.",
    "effects": [
      {
        "code": "NML_ABILITY",
        "param": {
          "ap": 1,
          "reach": "all",
          "ops": [
            {
              "op": "lay",
              "token": "dc_tok_stacheldraht",
              "side": "any"
            },
            {
              "op": "lay",
              "token": "dc_tok_panzersperre",
              "side": "any"
            },
            {
              "op": "clear"
            }
          ]
        }
      }
    ],
    "flavor": "Alles auf Lager, nichts davon leicht.",
    "art_status": "platzhalter",
    "max_copies": 4,
    "collector": "A211",
    "rarity": "silver"
  },
  {
    "id": "dc_nml_leuchtbatterie",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Leuchtbatterie",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung",
      "aufklaerung"
    ],
    "text": "1×/Zug, 1 AP: Leuchtmunition vor eine Einheit.",
    "effects": [
      {
        "code": "NML_ABILITY",
        "param": {
          "ap": 1,
          "reach": "all",
          "ops": [
            {
              "op": "lay",
              "token": "dc_tok_leuchtmunition",
              "side": "any"
            }
          ]
        }
      }
    ],
    "flavor": "Licht ist auch Munition.",
    "art_status": "platzhalter",
    "max_copies": 4,
    "collector": "A212",
    "rarity": "bronze"
  },
  {
    "id": "dc_nml_gasschutzlager",
    "set": "set_alpha",
    "status": "live",
    "typ": "Unterstützung",
    "klasse": "",
    "name": "Gasschutzlager",
    "ap": 2,
    "atk": null,
    "def": null,
    "tags": [
      "unterstuetzung"
    ],
    "text": "Deine Infanterie ist gegen Giftgas immun.",
    "effects": [
      {
        "code": "GAS_SHIELD",
        "param": {}
      }
    ],
    "flavor": "Größe S ist aus.",
    "art_status": "platzhalter",
    "max_copies": 4,
    "collector": "A213",
    "rarity": "bronze"
  }
];
