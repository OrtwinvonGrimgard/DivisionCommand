/**
 * t370 – Kampagne (Version 0.694, Etappe K1): reine Spiellogik ohne DOM.
 *
 * Der Spieler wählt eine Nation und beginnt als Fähnrich mit 10 Karten seiner Nation und 1 Doktrin.
 * Jeder Feldzug ist ein Roguelite-Lauf (DCRoguelite, 7 Knoten). Sieg = Beförderung um einen der 16 Ränge
 * und Freischaltung der Karten dieses Rangs (dazu ein Booster „1 aus 3“ aus dem nächsten Rang).
 * Niederlage = der Feldzug beginnt von vorn; Rang und Freischaltungen bleiben.
 * Als Generalfeldmarschall (Rang 16) sind alle 100 Nationskarten frei; danach folgen „freie Feldzüge“
 * (gleicher Ablauf, komplette Division, keine neuen Freischaltungen, nur Statistik).
 * Freischaltplan: PLANS (handgeprüft für Rothain und Steinmark), sonst generische Vorlage planFor().
 * t372 (0.696): Weltkarte – jeder Feldzug geht gegen ein angreifbares Nachbargebiet (DCWorldMap); Sieg = Gebiet
 * erobert, Niederlage = Vorstoß abgewiesen (Gebiet „verloren“, territories/lostRegions/history im Speicherstand).
 * t378 (0.704): Provinzen – jede Zielnation hat 5 Provinzen (js/data/provinces.js, DCProvinces). Die 5 Gefechte eines
 * Feldzugs (Gefecht, Gefecht, Elite, Gefecht, Boss) gehören 1:1 zu den Provinzen in Eroberungsreihenfolge
 * (Grenzprovinzen an der eigenen Front zuerst, die Hauptstadt als Entscheidungsschlacht zuletzt; run.provinces).
 * Hauptstadt gefallen = Feldzug gewonnen = ganze Nation erobert. Niederlage: Provinzfortschritt zurück auf 0
 * (weitester Vorstoß bleibt als territories[n].reached sichtbar). Ältere Läufe bekommen die Reihenfolge beim Laden.
 * Design: docs/design/KAMPAGNE_MODUS.md. Im Browser: window.DCCampaign.
 */
(function (root) {
  'use strict';
  var KEY = 'dc_campaign';
  var SAVE_VERSION = 1;
  /** Altschlüssel des früheren eigenständigen Roguelite (wird verworfen, t370). */
  var LEGACY_KEY = 'dc_roguelite';
  /** 16 Ränge (ids wie DCPortrait.RANKS). */
  var RANKS = [
    ['Fhr', 'Fähnrich'], ['OFhr', 'Oberfähnrich'], ['Lt', 'Leutnant'], ['OLt', 'Oberleutnant'], ['Hptm', 'Hauptmann'],
    ['StHptm', 'Stabshauptmann'], ['Maj', 'Major'], ['Obstlt', 'Oberstleutnant'], ['Obst', 'Oberst'], ['Bg', 'Brigadegeneral'],
    ['Genmj', 'Generalmajor'], ['Genlt', 'Generalleutnant'], ['Gen', 'General'], ['GenOb', 'Generaloberst'],
    ['Fm', 'Feldmarschall'], ['Gfm', 'Generalfeldmarschall']
  ].map(function (r, i) { return { i: i, id: r[0], title: r[1] }; });
  var MAX_RANK = RANKS.length - 1;
  /** Startbestand: 10 Karten; je Beförderung 6 Karten (10 + 15 × 6 = 100). */
  var START_CARDS = 10;
  var PER_RANK = 6;
  /** Auto-Deck: Größe je Rang, Typ-Mischung, Kopien. */
  var DECK = { min: 15, max: 40, mix: { 'Einheit': 0.55, 'Unterstützung': 0.15, 'Soforteinsatz': 0.15, 'Ausrüstung': 0.15 }, maxCopies: 3 };
  var TYPES = ['Einheit', 'Unterstützung', 'Soforteinsatz', 'Ausrüstung'];
  var RAR = { bronze: 0, silver: 1, gold: 2 };
  var CLASS_BIAS = { 'Infanterie': 0, 'Aufklärung': 0.5, 'Aufklärer': 0.5, 'Artillerie': 1, 'Panzer': 1.5, 'Elite': 2.5 };

  /** Bevorzugte Meilenstein-Karten (Mörser/Panzer) je Nation. */
  var PREFER = { Rothain: { art: 'dc_np_rothain_erbmoerser', tank: 'dc_np_rothain_erbpanzer_kronlinie' }, Steinmark: { art: 'dc_np_steinmark_normmoerser', tank: 'dc_b_normwagen_547' } };

  /* PLANS_BEGIN (erzeugt mit planFor() und von Hand geprüft; Index = Rang 0–15) */
  var PLANS = {
    Rothain: [
      ['dc_b_kronwache_602', 'dc_np_rothain_kolonne_flussrot', 'dc_b_abloesungskette_604', 'dc_b_schwurzug_601', 'dc_b_kronreiter_620', 'dc_np_rothain_frische_kraefte', 'dc_b_notdepot_643', 'dc_b_erbe_gewehr_651', 'dc_b_kronplakette_652', 'dc_b_depot_erbe_628'],
      ['dc_b_neuhoff_augen_623', 'dc_b_treuekompanie_603', 'dc_np_rothain_abloesungszug', 'dc_b_kronriemen_648', 'dc_b_regimentsarchiv_632', 'dc_b_sofortabloesung_638'],
      ['dc_np_rothain_erbmoerser', 'dc_np_rothain_erbregiment_narbstadt', 'dc_np_rothain_treuewache_kronstrasse', 'dc_b_treueeid_637', 'dc_b_werkstattmarke_657', 'dc_np_rothain_erbsaebel'],
      ['dc_np_rothain_erbpanzer_kronlinie', 'dc_b_erbe_spaeher_621', 'dc_np_rothain_achsenkundschafter', 'dc_np_rothain_regimentsabzeichen', 'dc_b_abloesungsplan_629', 'dc_b_druckpunkt_645'],
      ['dc_np_rothain_stabsmelder', 'dc_b_flussrot_haubitzen_616', 'dc_b_erbe_kette_610', 'dc_b_erbe_marsch_642', 'dc_b_flussrot_umschlag_631', 'dc_b_konzentrationsruf_639'],
      ['dc_b_dekretbatterie_615', 'dc_b_erlassbatterie_636', 'dc_b_glockenstellung_618', 'dc_b_patronengurt_erbe_655', 'dc_b_pelzkragen_654', 'dc_b_regimentsfarbe_658'],
      ['dc_b_schwurfeuer_649', 'dc_np_rothain_schwerpunktbatterie', 'dc_np_rothain_stabsrohr_neuhoff', 'dc_b_schwurprotokoll_627', 'dc_b_silberstern_640', 'dc_b_stabskarte_656'],
      ['dc_b_abloesungspanzer_612', 'dc_b_erlasswagen_608', 'dc_b_kronpanzer_609', 'dc_b_wachsiegel_647', 'dc_b_werkstattbefehl_634', 'dc_np_rothain_abloesung_vorziehen'],
      ['dc_b_kronpanzer_narbstadt_607', 'dc_np_rothain_depotwagen_kronstrasse', 'dc_b_silberstern_rohr_650', 'dc_np_rothain_abloesungsgurt', 'dc_np_rothain_stabsbesprechung', 'dc_np_rothain_stabskarte_erbe'],
      ['dc_np_rothain_schwerpunktwagen', 'dc_b_stillnarbe_melder_622', 'dc_np_rothain_erbkarte_spaeher', 'dc_np_rothain_gezieltes_feuer', 'dc_np_rothain_schwerpunkt_setzen', 'dc_np_rothain_umschlag_flussrot'],
      ['dc_b_regiment_erbe_605', 'dc_b_schwerpunktlinie_606', 'dc_np_rothain_schwerpunktgrenadiere', 'dc_b_befehlskarte_653', 'dc_b_doppelschwur_644', 'dc_b_kronbefehl_641'],
      ['dc_np_rothain_stabskompanie_erbe', 'dc_np_rothain_reservekette_erbfolge', 'dc_b_schwerpunktfeuer_617', 'dc_np_rothain_druck_am_punkt', 'dc_np_rothain_kronstrassenpanzerung', 'dc_np_rothain_schwerpunktoptik'],
      ['dc_np_rothain_ballungsfeuer', 'dc_b_schwerpunktkeil_611', 'dc_b_veteranenrat_626', 'dc_b_kronrat_633', 'dc_b_linienhalten_646', 'dc_np_rothain_abloesungsdepot'],
      ['dc_b_werkrott_kolonne_614', 'dc_b_silberschwur_624', 'dc_np_rothain_regimentsaelteste', 'dc_np_rothain_konzentrierter_stoss', 'dc_np_rothain_nachstoss', 'dc_b_schwerpunktkarte_630'],
      ['dc_b_kronsalve_619', 'dc_np_rothain_ewige_batterie', 'dc_b_thronbruch_613', 'dc_np_rothain_stabszentrale_erbe', 'dc_b_abloesung_660', 'dc_b_schwerpunkt_659'],
      ['dc_np_rothain_geerbtes_arsenal', 'dc_b_kronmarschall_625', 'dc_np_rothain_erbmarschall_rothain', 'dc_np_rothain_ewige_abloesung', 'dc_b_unfehlbarer_erlass_635', 'dc_np_rothain_gebuendelte_front']
    ],
    Steinmark: [
      ['dc_b_bahnsteigwache_543', 'dc_b_normzug_541', 'dc_b_reservekompanie_542', 'dc_np_steinmark_normschuetzen', 'dc_b_peiltrupp_566', 'dc_b_synchronfeuer_588', 'dc_b_verfahrensbruch_589', 'dc_b_normgewehr_595', 'dc_b_freigabeformular_600', 'dc_b_stabskarte_571'],
      ['dc_b_wachzug_544', 'dc_np_steinmark_begleitzug_freigabe', 'dc_b_beobachtungsposten_563', 'dc_np_steinmark_planmaessige_abloesung', 'dc_b_befehlskopien_586', 'dc_b_depotfreigabe_572'],
      ['dc_np_steinmark_normmoerser', 'dc_b_feldmesser_564', 'dc_np_steinmark_vermessungstrupp', 'dc_b_doppelbeobachtung_587', 'dc_b_feuerplanstelle_570', 'dc_b_freigabestempel_594'],
      ['dc_b_normwagen_547', 'dc_b_messwurf_558', 'dc_np_steinmark_feuerplanrohr', 'dc_b_lagebericht_577', 'dc_b_landesfreigabe_578', 'dc_b_messlatte_597'],
      ['dc_np_steinmark_landwehr_bezirk_vier', 'dc_np_steinmark_paragraphenzug', 'dc_np_steinmark_lagebildmelder', 'dc_b_normhelm_593', 'dc_b_pioniereinsatz_584', 'dc_b_planfestigung_590'],
      ['dc_b_feuerleitblatt_rohr_556', 'dc_b_normgeschuetz_555', 'dc_b_synchronrohr_559', 'dc_b_reglement_579', 'dc_b_sichtlinie_583', 'dc_b_zielskizze_591'],
      ['dc_np_steinmark_messbatterie_grenzstein', 'dc_b_bahnkeil_549', 'dc_b_depotkeil_548', 'dc_np_steinmark_beschaffungsvorlauf', 'dc_np_steinmark_beweisaufnahme', 'dc_np_steinmark_dienstgewehr_muster_vier'],
      ['dc_b_kommissionswagen_550', 'dc_b_standardkeil_551', 'dc_np_steinmark_bezirkskette', 'dc_np_steinmark_dienstweg', 'dc_np_steinmark_formale_freigabe', 'dc_np_steinmark_pruefplakette'],
      ['dc_np_steinmark_normpanzer_baureihe_zwei', 'dc_b_albensee_batterie_561', 'dc_b_grossfeuer_562', 'dc_np_steinmark_stahlhelm_bundesnorm', 'dc_np_steinmark_zielfernrohr_norm', 'dc_b_lagerordnung_576'],
      ['dc_b_konrad_berst_568', 'dc_np_steinmark_pruefstandkeil', 'dc_b_feldwacht_zug_545', 'dc_np_steinmark_methodischer_vorstoss', 'dc_np_steinmark_sachstandsbericht', 'dc_b_zielzuweisung_598'],
      ['dc_b_grenzstein_posten_546', 'dc_np_steinmark_akteneinsichtstrupp', 'dc_np_steinmark_verfahrensriegel', 'dc_b_dienstbuch_592', 'dc_b_aktenmappe_596', 'dc_b_planungsrunde_580'],
      ['dc_b_meldekette_565', 'dc_np_steinmark_grenzbeobachter', 'dc_b_normpanzer_552', 'dc_b_reservistenruf_585', 'dc_np_steinmark_feuerplan_ausgeloest', 'dc_np_steinmark_normverband_schliessen'],
      ['dc_b_normartillerie_560', 'dc_b_planbatterie_557', 'dc_np_steinmark_freigabebatterie', 'dc_np_steinmark_schusstafel_bezirk', 'dc_np_steinmark_schutzweste_klasse_drei', 'dc_b_feuerleitblatt_573'],
      ['dc_b_ida_holm_567', 'dc_b_vollverband_keil_553', 'dc_np_steinmark_freigabewagen', 'dc_b_kommissionsdepot_574', 'dc_np_steinmark_bezirksarchiv', 'dc_np_steinmark_ordnungsamt_front'],
      ['dc_np_steinmark_bundesrichter_kompanie', 'dc_np_steinmark_dreischluessel_haubitze', 'dc_b_methodenschlag_554', 'dc_b_feuerplan_582', 'dc_b_drei_schluessel_581', 'dc_b_normverband_599'],
      ['dc_b_stabsoffizier_569', 'dc_np_steinmark_bundesschild_neun', 'dc_np_steinmark_kommission_der_drei', 'dc_b_grossfeuerplan_575', 'dc_np_steinmark_grosser_feuerplan', 'dc_np_steinmark_verfahrenshoheit']
    ]
  };
  /* PLANS_END */

  function R() { return root.DCRoguelite; }
  function M() { return root.DCWorldMap; }
  function PV() { return root.DCProvinces || null; }
  function cat(c) { return c || root.DC_CATALOG; }
  function byIdMap(catalog) { var m = {}; (cat(catalog).cards || []).forEach(function (c) { m[c.id] = c; }); return m; }
  function rarity(c) { return R() ? R().rarityOf(c) : String(c.rarity || 'bronze'); }
  function isScout(c) { return c.klasse === 'Aufklärung' || c.klasse === 'Aufklärer'; }
  function nationCards(catalog, nation) {
    return (cat(catalog).cards || []).filter(function (c) {
      return c.nation === nation && TYPES.indexOf(c.typ) >= 0 && (!c.status || c.status === 'live');
    });
  }
  function score(c) {
    return RAR[rarity(c)] * 4 + (Number(c.ap) || 0) + (c.typ === 'Einheit' ? (CLASS_BIAS[c.klasse] || 0) : 0.5);
  }
  function byScore(a, b) { return (score(a) - score(b)) || String(a.id).localeCompare(String(b.id)); }

  /**
   * Generische Vorlage: Start = 4 günstige Bronze-Infanterien, 1 Aufklärer, 2 Soforteinsätze, 2 Ausrüstungen,
   * 1 Unterstützung (alle Bronze, günstigste zuerst); Rest getrennt nach Einheiten und Nicht-Einheiten, je nach
   * Seltenheit, Kosten und Klasse (Infanterie/Aufklärung vor Artillerie vor Panzer vor Elite) sortiert, in
   * 15 Pakete zu je 3 Einheiten + 3 weiteren Karten. Erster Mörser mit Rang 2 (Leutnant), erster Panzer mit
   * Rang 3 (Oberleutnant). Gold kommt damit zuletzt.
   * @returns {string[][]} 16 Listen von Karten-IDs
   */
  function planFor(catalog, nation) {
    var cards = nationCards(catalog, nation).slice().sort(byScore);
    var used = {};
    var start = [];
    function pick(filter, n) {
      cards.forEach(function (c) { if (n > 0 && !used[c.id] && rarity(c) === 'bronze' && filter(c)) { used[c.id] = 1; start.push(c.id); n--; } });
    }
    pick(function (c) { return c.typ === 'Einheit' && c.klasse === 'Infanterie'; }, 4);
    pick(function (c) { return c.typ === 'Einheit' && isScout(c); }, 1);
    pick(function (c) { return c.typ === 'Soforteinsatz'; }, 2);
    pick(function (c) { return c.typ === 'Ausrüstung'; }, 2);
    pick(function (c) { return c.typ === 'Unterstützung'; }, 1);
    pick(function () { return true; }, START_CARDS - start.length);
    var units = cards.filter(function (c) { return !used[c.id] && c.typ === 'Einheit'; });
    var other = cards.filter(function (c) { return !used[c.id] && c.typ !== 'Einheit'; });
    // Meilensteine: erster Mörser/Geschütz mit Leutnant (Rang 2), erster Panzer mit Oberleutnant (Rang 3).
    function pull(pred, pos, prefer) {
      var k = -1, j;
      for (j = 0; j < units.length; j++) if (prefer && units[j].id === prefer) k = j;
      if (k < 0) for (j = 0; j < units.length; j++) if (pred(units[j]) && rarity(units[j]) === 'bronze') { k = j; break; }
      if (k < 0 || k <= pos) return;
      var c = units.splice(k, 1)[0];
      units.splice(pos, 0, c);
    }
    var pref = PREFER[nation] || {};
    pull(function (c) { return c.klasse === 'Artillerie'; }, 3, pref.art);
    pull(function (c) { return c.klasse === 'Panzer'; }, 6, pref.tank);
    var plan = [start];
    var uPer = Math.ceil(units.length / MAX_RANK), oPer = Math.ceil(other.length / MAX_RANK);
    for (var r = 1; r <= MAX_RANK; r++) {
      plan.push(units.slice((r - 1) * uPer, r * uPer).concat(other.slice((r - 1) * oPer, r * oPer)).map(function (c) { return c.id; }));
    }
    // Rest (ungleiche Verteilung) in den letzten Rang
    var seen = {}; plan.forEach(function (l) { l.forEach(function (id) { seen[id] = 1; }); });
    cards.forEach(function (c) { if (!seen[c.id]) plan[MAX_RANK].push(c.id); });
    return plan;
  }
  /** Freischaltplan einer Nation (PLANS, sonst Vorlage). */
  function plan(catalog, nation) {
    return PLANS[nation] ? PLANS[nation].map(function (l) { return l.slice(); }) : planFor(catalog, nation);
  }
  /** Alle Karten bis einschließlich Rang r. */
  function unlockedUpTo(catalog, nation, r) {
    var p = plan(catalog, nation), out = [];
    for (var i = 0; i <= Math.min(r, MAX_RANK); i++) out = out.concat(p[i]);
    return out;
  }
  function copyLimit(c) {
    var lim = root.DC_deckCopyLimit ? root.DC_deckCopyLimit(c) : ({ gold: 1, silver: 2 }[rarity(c)] || 4);
    return Math.min(lim, DECK.maxCopies);
  }
  /** Deckgröße je Rang: 20 als Fähnrich, +2 je 3 Ränge, höchstens 30. */
  function deckSize(rank) { return Math.min(30, 20 + 2 * Math.floor(rank / 3)); }

  /**
   * Ausgewogenes Deck aus dem Bestand: Typ-Mischung nach DECK.mix, günstige Karten zuerst, Kopien reihum
   * bis zum Limit (Gold 1, Silber 2, Bronze 3).
   * @returns {string[]}
   */
  function autoDeck(catalog, ids, size) {
    var byId = byIdMap(catalog);
    var pool = ids.map(function (id) { return byId[id]; }).filter(Boolean).sort(byScore);
    var deck = [], cnt = {};
    function fill(list, want) {
      var added = 0, progress = true;
      while (added < want && deck.length < size && progress) {
        progress = false;
        for (var i = 0; i < list.length && added < want && deck.length < size; i++) {
          var c = list[i];
          if ((cnt[c.id] || 0) >= copyLimit(c)) continue;
          cnt[c.id] = (cnt[c.id] || 0) + 1; deck.push(c.id); added++; progress = true;
        }
      }
    }
    TYPES.forEach(function (t) { fill(pool.filter(function (c) { return c.typ === t; }), Math.round(size * DECK.mix[t])); });
    fill(pool, size - deck.length);
    return deck;
  }
  /** Prüft ein angepasstes Feldzug-Deck gegen Bestand und Grenzen. */
  function checkDeck(catalog, st, cards) {
    var byId = byIdMap(catalog), cnt = {}, notes = [];
    if (cards.length < DECK.min || cards.length > DECK.max) notes.push('Deck: ' + cards.length + ' Karten (' + DECK.min + '–' + DECK.max + ' nötig)');
    cards.forEach(function (id) {
      cnt[id] = (cnt[id] || 0) + 1;
      if (st.unlocked.indexOf(id) < 0) notes.push('nicht freigeschaltet: ' + id);
    });
    Object.keys(cnt).forEach(function (id) { if (byId[id] && cnt[id] > copyLimit(byId[id])) notes.push('zu viele Kopien: ' + byId[id].name); });
    return { ok: !notes.length, notices: notes };
  }

  function emptyNation(catalog, nation) {
    var docs = R() ? R().nationDoctrines(nation) : [];
    return { nation: nation, rank: 0, unlocked: plan(catalog, nation)[0].slice(), doctrine: docs[0] || null, deck: null,
      run: null, booster: null, stats: { runs: 0, wins: 0, losses: 0, free: 0 }, promotions: [],
      territories: {}, lostRegions: [], target: null, history: [] };
  }

  /* ---------- Weltkarte und Gebiete (t372, 0.696) ---------- */
  /**
   * Status aller 16 Gebiete aus Sicht der Kampagne: home | conquered | lost | attackable | locked.
   * Angreifbar ist jedes noch nicht eroberte Gebiet, das an die Heimat oder ein erobertes Gebiet grenzt
   * (ein abgewiesenes Gebiet bleibt angreifbar und zeigt „verloren“). Als GFM ist jedes Gebiet wählbar.
   */
  function territoryStatus(st) {
    var out = {}, map = M();
    if (!st || !map) return out;
    var t = st.territories || {};
    var own = {}; own[st.nation] = 1;
    map.nations().forEach(function (n) { if (t[n] && t[n].status === 'conquered') own[n] = 1; });
    map.nations().forEach(function (n) {
      if (n === st.nation) out[n] = 'home';
      else if (own[n]) out[n] = 'conquered';
      else if (t[n] && t[n].status === 'lost') out[n] = 'lost';
      else out[n] = map.neighbors(n).some(function (m) { return own[m]; }) ? 'attackable' : 'locked';
    });
    return out;
  }
  /** Kann der nächste Feldzug gegen n gehen? */
  function canAttack(st, n) {
    if (!st || !n || n === st.nation || !M() || !M().REGIONS[n]) return false;
    if (isFree(st)) return true;
    var s0 = territoryStatus(st)[n];
    return s0 === 'attackable' || s0 === 'lost';
  }
  /** Angreifbare Gebiete, nahe zuerst (Grenzen ab Heimat), dann alphabetisch. */
  function attackable(st) {
    if (!st || !M()) return [];
    var d = M().distances(st.nation);
    return M().nations().filter(function (n) { return canAttack(st, n); })
      .sort(function (a, b) { return (d[a] - d[b]) || a.localeCompare(b); });
  }
  /** Ziel des nächsten Feldzugs: gewähltes Ziel, sonst das erste angreifbare Gebiet. */
  function targetOf(st) {
    if (st && st.target && canAttack(st, st.target)) return st.target;
    var l = attackable(st);
    return l[0] || null;
  }
  /** Ziel auf der Karte wählen. */
  function setTarget(profile, n) {
    var st = state(profile);
    if (!st || !canAttack(st, n)) return false;
    st.target = n;
    return true;
  }
  /** Kurzinfo eines Gebiets für das Info-Panel. */
  function territoryInfo(catalog, st, n) {
    var t = (st.territories || {})[n] || {};
    var stat = territoryStatus(st)[n] || 'locked';
    var next = !isFree(st) ? plan(catalog, st.nation)[st.rank + 1] : [];
    return { nation: n, status: stat, wins: t.wins || 0, losses: t.losses || 0, rank: t.rank || null,
      tier: tierCap(st.rank), canAttack: canAttack(st, n), free: isFree(st),
      reward: isFree(st) ? 'freier Feldzug: keine neuen Karten' : 'Beförderung zum ' + RANKS[st.rank + 1].title + ' und ' + (next ? next.length : 0) + ' neue Karten' };
  }

  /* ---------- Provinzen der Zielnation (t378, 0.704) ---------- */
  /** Eigene Nationen: Heimat und eroberte Gebiete. */
  function ownNations(st) {
    var t = st.territories || {};
    return [st.nation].concat(Object.keys(t).filter(function (n) { return t[n].status === 'conquered' && n !== st.nation; }));
  }
  /** Grenzpunkte zwischen Zielnation und eigenen Gebieten (Front), sonst Mittelpunkte der eigenen Gebiete. */
  function frontPoints(st, target) {
    var map = M(), pts = [];
    if (!map || !map.border) return pts;
    ownNations(st).forEach(function (n) { var d = n !== target ? map.border(n, target) : ''; if (d) pts = pts.concat(map.parsePts(d)); });
    if (!pts.length) ownNations(st).forEach(function (n) { if (n !== target && map.REGIONS[n]) pts.push(map.REGIONS[n].center); });
    return pts;
  }
  function nearest(pts, q) {
    var best = null, bd = 1e18;
    pts.forEach(function (p) { var d = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]); if (d < bd) { bd = d; best = p; } });
    return { p: best, d: Math.sqrt(bd) };
  }
  /**
   * Eroberungsreihenfolge der 5 Provinzen einer Zielnation aus Sicht der Kampagne: die Provinz an der eigenen
   * Front zuerst, dann jeweils die nächstgelegene noch feindliche Provinz, die Hauptstadt immer zuletzt.
   * @returns {string[]} Provinz-IDs
   */
  function provinceOrder(st, target) {
    var nat = PV() && PV().NATIONS[target];
    if (!st || !nat) return [];
    var pts = frontPoints(st, target);
    var rest = nat.provinces.filter(function (x) { return !x.capital; });
    var cap = nat.provinces.filter(function (x) { return x.capital; });
    var out = [];
    var dist = function (x) { return pts.length ? nearest(pts, x.center).d : 0; };
    // erste Provinz: nächste an der Front; danach Vormarsch zur nächstgelegenen (Mischung aus Frontnähe und Nähe zur letzten)
    while (rest.length) {
      var last = out.length ? nat.provinces.filter(function (x) { return x.id === out[out.length - 1]; })[0] : null;
      rest.sort(function (a, b) {
        var da = dist(a) + (last ? Math.hypot(a.center[0] - last.center[0], a.center[1] - last.center[1]) : 0);
        var db = dist(b) + (last ? Math.hypot(b.center[0] - last.center[0], b.center[1] - last.center[1]) : 0);
        return (da - db) || a.id.localeCompare(b.id);
      });
      out.push(rest.shift().id);
    }
    return out.concat(cap.map(function (x) { return x.id; }));
  }
  /** Indizes der Gefechtsknoten eines Laufs (5 bei 7 Knoten). */
  function fightNodes(run) {
    var NT = R() ? R().NODE_TYPES : {};
    return (run && run.nodes ? run.nodes : []).filter(function (n) { return NT[n.type] && NT[n.type].fight; }).map(function (n) { return n.i; });
  }
  /** Lauf mit Provinzreihenfolge versehen (auch für Läufe aus 0.696 ohne Provinzen). */
  function ensureRunProvinces(st) {
    var run = st && st.run;
    if (!run || !run.target || !PV() || !PV().NATIONS[run.target]) return false;
    var nat = PV().NATIONS[run.target];
    var ok = Array.isArray(run.provinces) && run.provinces.length === nat.provinces.length &&
      run.provinces.every(function (id) { return nat.provinces.some(function (x) { return x.id === id; }); });
    if (ok) return false;
    run.provinces = provinceOrder(st, run.target);
    var f = fightNodes(run);
    f.forEach(function (ni, k) { if (run.nodes[ni] && run.provinces[k]) run.nodes[ni].province = run.provinces[k]; });
    return true;
  }
  /** Provinz eines Knotens (Gefecht: eigene Provinz; Rast: zuletzt gesicherte Provinz). */
  function nodeProvince(run, i) {
    if (!run || !Array.isArray(run.provinces) || !PV() || !PV().NATIONS[run.target]) return null;
    var f = fightNodes(run), k = f.indexOf(i);
    if (k < 0) { k = -1; f.forEach(function (ni, j) { if (ni < i) k = j; }); }
    var id = run.provinces[k];
    var x = id ? PV().NATIONS[run.target].provinces.filter(function (p) { return p.id === id; })[0] : null;
    return x ? { id: x.id, name: x.name, city: x.city, capital: x.capital, terrain: x.terrain, order: k, fight: f.indexOf(i) >= 0 } : null;
  }
  /** Anzahl eroberter Provinzen eines Laufs. */
  function provincesTaken(run) {
    if (!run) return 0;
    if (run.status === 'won') return fightNodes(run).length;
    return fightNodes(run).filter(function (i) { return run.nodes[i].done; }).length;
  }
  /**
   * Feldzugkarte einer Zielnation: Provinzen in Eroberungsreihenfolge mit Zustand
   * taken (erobert) | current (nächstes Gefecht bzw. erstes Ziel) | repelled (Vorstoß abgewiesen) | enemy.
   * phase: plan (vor dem Feldzug) | run | won | lost | conquered (Nation bereits erobert).
   */
  function campaignMap(st, target) {
    var nat = PV() && target ? PV().NATIONS[target] : null;
    if (!st || !nat) return null;
    var run = st.run && st.run.target === target ? st.run : null;
    if (run) ensureRunProvinces(st);
    var t = (st.territories || {})[target] || {};
    var order = run ? run.provinces : provinceOrder(st, target);
    var f = run ? fightNodes(run) : [];
    var phase = run ? (run.status === 'active' ? 'run' : run.status) : (t.status === 'conquered' && target !== st.nation ? 'conquered' : 'plan');
    var firstOpen = -1;
    if (run) for (var k = 0; k < f.length; k++) { if (!run.nodes[f[k]].done) { firstOpen = k; break; } }
    var NT = R() ? R().NODE_TYPES : {};
    var provs = order.map(function (id, k) {
      var x = nat.provinces.filter(function (p) { return p.id === id; })[0];
      var state = 'enemy';
      if (phase === 'won' || phase === 'conquered') state = 'taken';
      else if (run) {
        var node = run.nodes[f[k]];
        state = node && node.done ? 'taken' : k === firstOpen ? (phase === 'lost' ? 'repelled' : 'current') : 'enemy';
      } else if (k === 0 && canAttack(st, target)) state = 'current';
      var node2 = run ? run.nodes[f[k]] : null;
      var tier = node2 ? node2.tier : Math.min(tierCap(st.rank), [1, 2, 4, 3, 5][k] || 5);
      var type = node2 ? node2.type : ['gefecht', 'gefecht', 'elite', 'gefecht', 'boss'][k];
      return { id: x.id, name: x.name, city: x.city, terrain: x.terrain, terrainLabel: (PV().TERRAIN || {})[x.terrain] || x.terrain,
        desc: x.desc, capital: !!x.capital, order: k, state: state, node: run ? f[k] : null, tier: tier, type: type, typeLabel: (NT[type] || {}).label || type };
    });
    var taken = provs.filter(function (p) { return p.state === 'taken'; }).length;
    var start = null;
    var pts = frontPoints(st, target);
    if (provs.length && pts.length) {
      var first = nat.provinces.filter(function (p) { return p.id === provs[0].id; })[0];
      start = nearest(pts, first.center).p;
      if (start) { var cx = first.center; start = [start[0] + (start[0] - cx[0]) * 0.35, start[1] + (start[1] - cx[1]) * 0.35]; }
    }
    return { target: target, home: st.nation, capital: nat.capital, phase: phase, provinces: provs, taken: taken, total: provs.length,
      reached: t.reached || 0, start: start, current: provs.filter(function (p) { return p.state === 'current' || p.state === 'repelled'; })[0] || null };
  }
  function syncLost(st) {
    var t = st.territories || {};
    st.lostRegions = Object.keys(t).filter(function (n) { return t[n].status === 'lost'; }).sort();
  }
  /** Ergebnis eines Feldzugs auf das Zielgebiet buchen. */
  function bookTerritory(st, won) {
    var n = (st.run && st.run.target) || targetOf(st);
    if (!n) return;
    if (st.run) st.run.target = n;
    var t = st.territories[n] || (st.territories[n] = { status: null, wins: 0, losses: 0 });
    if (st.run && st.run.target === n) t.reached = Math.max(won ? 5 : 0, provincesTaken(st.run));
    if (won) {
      t.wins += 1;
      if (t.status !== 'conquered') { t.status = 'conquered'; t.rank = RANKS[Math.min(MAX_RANK, st.rank + (isFree(st) ? 0 : 1))].id; t.at = Date.now(); }
    } else {
      t.losses += 1;
      if (t.status !== 'conquered') { t.status = 'lost'; t.lostAt = Date.now(); }
    }
    st.history.push({ target: n, won: !!won, rank: RANKS[st.rank].id, at: Date.now() });
    if (st.history.length > 60) st.history = st.history.slice(-60);
    if (won && st.target === n) st.target = null;
    syncLost(st);
  }
  /**
   * Stände aus 0.694 (ohne Gebiete): je erreichtem Rang ein Gebiet als erobert nachtragen (nächste zuerst).
   * @returns {boolean} geändert
   */
  function migrateTerritories(st) {
    var changed = false;
    if (!st.territories || typeof st.territories !== 'object') { st.territories = {}; changed = true; }
    if (!Array.isArray(st.history)) { st.history = []; changed = true; }
    if (!Array.isArray(st.lostRegions)) { st.lostRegions = []; changed = true; }
    if (st.target === undefined) { st.target = null; changed = true; }
    if (!M()) return changed;
    var conquered = function () { return Object.keys(st.territories).filter(function (n) { return st.territories[n].status === 'conquered'; }).length; };
    while (conquered() < Math.min(st.rank, MAX_RANK)) {
      var l = attackable(st);
      if (!l.length) break;
      st.territories[l[0]] = { status: 'conquered', wins: 1, losses: 0, rank: RANKS[conquered() + 1].id, at: 0, migrated: true };
      changed = true;
    }
    syncLost(st);
    return changed;
  }
  function emptyProfile() { return { active: null, nations: {} }; }
  /** Kampagne einer Nation beginnen oder fortsetzen (Start immer als Fähnrich). */
  function begin(catalog, profile, nation) {
    if (!profile.nations[nation]) profile.nations[nation] = emptyNation(catalog, nation);
    migrateTerritories(profile.nations[nation]);
    profile.active = nation;
    return profile.nations[nation];
  }
  function state(profile) { return profile && profile.active ? profile.nations[profile.active] || null : null; }
  function rankOf(st) { return RANKS[Math.max(0, Math.min(MAX_RANK, st ? st.rank : 0))]; }
  function isFree(st) { return st.rank >= MAX_RANK; }
  /** Gegnerstärke nach Rang: Fähnrich bis Tier 2, ab Major bis Tier 4, ab Generalmajor voll. */
  function tierCap(rank) { return rank < 3 ? 2 : rank < 6 ? 3 : rank < 10 ? 4 : 5; }
  /** Aktuelles Feldzug-Deck (angepasst, sonst automatisch). */
  function deckFor(catalog, st) {
    if (st.deck && checkDeck(catalog, st, st.deck).ok) return st.deck.slice();
    return autoDeck(catalog, st.unlocked, deckSize(st.rank));
  }
  /** Neuer Feldzug (Roguelite-Lauf) mit dem Feldzug-Deck; Belohnungen nur aus dem Bestand. */
  function startCampaign(catalog, profile, seed, target) {
    if (target) setTarget(profile, target);
    var st = state(profile);
    if (!st) throw new Error('Kampagne: keine Nation gewählt');
    var target = targetOf(st);
    var run = R().newRun(catalog, st.nation, seed >>> 0, null, {
      doctrine: st.doctrine, deck: deckFor(catalog, st), pool: st.unlocked.slice(), tierCap: tierCap(st.rank), enemy: target || undefined
    });
    run.target = target;
    st.target = target;
    st.run = run;
    run.provinces = null;
    ensureRunProvinces(st);
    run.campaign = { rank: st.rank, rankId: rankOf(st).id, free: isFree(st) };
    st.run = run;
    st.booster = null;
    return run;
  }
  /**
   * Partieergebnis eintragen. Boss-Sieg beendet den Feldzug: Beförderung, Freischaltung, Booster-Angebot.
   * Niederlage: Feldzug verloren (wird mit „Feldzug neu“ von vorn begonnen).
   */
  function recordResult(catalog, profile, won) {
    var st = state(profile);
    if (!st || !st.run) return profile;
    var tmp = { run: st.run, meta: { runs: 0, wins: 0, losses: 0, bestNode: 0, unlocked: [] } };
    R().recordResult(catalog, tmp, won);
    if (st.run.status === 'won') { bookTerritory(st, true); finishWon(catalog, st); }
    else if (st.run.status === 'lost') { st.stats.runs++; st.stats.losses++; bookTerritory(st, false); }
    return profile;
  }
  function finishWon(catalog, st) {
    st.stats.runs++; st.stats.wins++;
    if (isFree(st)) { st.stats.free++; st.run.promoted = null; return; }
    st.rank += 1;
    var p = plan(catalog, st.nation);
    var fresh = p[st.rank].filter(function (id) { return st.unlocked.indexOf(id) < 0; });
    st.unlocked = st.unlocked.concat(fresh);
    st.promotions.push({ rank: st.rank, at: Date.now() });
    st.run.promoted = { rank: st.rank, rankId: rankOf(st).id, cards: fresh };
    st.deck = null; // neues Auto-Deck mit größerem Bestand
    var next = st.rank < MAX_RANK ? p[st.rank + 1].filter(function (id) { return st.unlocked.indexOf(id) < 0; }) : [];
    if (next.length) {
      var rand = R().rng((st.run.seed ^ 0x5EED) >>> 0);
      var opts = [];
      while (opts.length < Math.min(3, next.length)) {
        var id = next[Math.floor(rand() * next.length)];
        if (opts.indexOf(id) < 0) opts.push(id);
      }
      st.booster = opts;
    }
  }
  /** Booster wählen (1 aus 3 des nächsten Rangs, sofort frei) oder verwerfen (null). */
  function chooseBooster(profile, id) {
    var st = state(profile);
    if (!st || !st.booster) return false;
    if (id != null) {
      if (st.booster.indexOf(id) < 0) return false;
      if (st.unlocked.indexOf(id) < 0) st.unlocked.push(id);
    }
    st.booster = null;
    return true;
  }
  /** Feldzug abschließen (nach Sieg oder Niederlage) – der nächste beginnt von vorn. */
  function closeRun(profile) {
    var st = state(profile);
    if (!st || !st.run || st.run.status === 'active') return false;
    st.run = null; // Booster bleibt offen bis zur Wahl im Hauptquartier
    return true;
  }
  /** Feldzug aufgeben = Niederlage. */
  function abandon(profile) {
    var st = state(profile);
    if (!st || !st.run || st.run.status !== 'active') return profile;
    R().abandon({ run: st.run, meta: { runs: 0, wins: 0, losses: 0, bestNode: 0, unlocked: [] } });
    st.stats.runs++; st.stats.losses++;
    bookTerritory(st, false);
    return profile;
  }
  /** Angepasstes Deck setzen (null = automatisch). */
  function setDeck(catalog, profile, cards) {
    var st = state(profile);
    if (!st) return { ok: false, notices: ['keine Kampagne'] };
    if (cards == null) { st.deck = null; return { ok: true, notices: [] }; }
    var chk = checkDeck(catalog, st, cards);
    if (chk.ok) st.deck = cards.slice();
    return chk;
  }
  /** Höchster Kampagnen-Rang eines Benutzers (für Offiziersakte und Porträt), sonst Fähnrich. */
  function bestRank(profile) {
    var best = 0;
    Object.keys((profile && profile.nations) || {}).forEach(function (n) { best = Math.max(best, profile.nations[n].rank || 0); });
    return RANKS[best];
  }

  /* ---------- Speichern ---------- */
  function readAll(storage) {
    try {
      var o = JSON.parse((storage && storage.getItem(KEY)) || 'null');
      if (!o || o.v !== SAVE_VERSION || !o.users || typeof o.users !== 'object') return { v: SAVE_VERSION, users: {} };
      return o;
    } catch (e) { return { v: SAVE_VERSION, users: {} }; }
  }
  function load(storage, uid) {
    var p = readAll(storage).users[uid || '_'];
    if (!p || typeof p !== 'object' || !p.nations) return emptyProfile();
    Object.keys(p.nations).forEach(function (n) {
      var st = p.nations[n];
      if (!st || !Array.isArray(st.unlocked) || typeof st.rank !== 'number') { delete p.nations[n]; return; }
      st.rank = Math.max(0, Math.min(MAX_RANK, st.rank | 0));
      st.stats = Object.assign({ runs: 0, wins: 0, losses: 0, free: 0 }, st.stats || {});
      if (!Array.isArray(st.promotions)) st.promotions = [];
      if (st.run && (!Array.isArray(st.run.deck) || !Array.isArray(st.run.nodes))) st.run = null;
      migrateTerritories(st);
      ensureRunProvinces(st);
    });
    if (p.active && !p.nations[p.active]) p.active = null;
    return p;
  }
  function save(storage, uid, profile) {
    var all = readAll(storage);
    all.users[uid || '_'] = profile;
    storage.setItem(KEY, JSON.stringify(all));
    return profile;
  }
  /**
   * Alte Stände des eigenständigen Roguelite (dc_roguelite) verwerfen: Deren Läufe nutzten den vollen
   * Nationspool und passen nicht zum Freischaltplan. Rückgabe: true, wenn etwas entfernt wurde.
   */
  function migrateLegacy(storage) {
    try {
      if (storage && storage.getItem(LEGACY_KEY) != null) { storage.removeItem(LEGACY_KEY); return true; }
    } catch (e) { /* ignorieren */ }
    return false;
  }
  /** Rang-ID für einen Benutzer direkt aus dem Speicher. */
  function userRankId(storage, uid) { return bestRank(load(storage, uid)).id; }

  root.DCCampaign = {
    KEY: KEY, LEGACY_KEY: LEGACY_KEY, SAVE_VERSION: SAVE_VERSION, RANKS: RANKS, MAX_RANK: MAX_RANK, START_CARDS: START_CARDS,
    PER_RANK: PER_RANK, DECK: DECK, PLANS: PLANS,
    planFor: planFor, plan: plan, unlockedUpTo: unlockedUpTo, deckSize: deckSize, autoDeck: autoDeck, checkDeck: checkDeck,
    emptyProfile: emptyProfile, begin: begin, state: state, rankOf: rankOf, isFree: isFree, tierCap: tierCap, deckFor: deckFor,
    startCampaign: startCampaign, recordResult: recordResult, chooseBooster: chooseBooster, closeRun: closeRun, abandon: abandon,
    setDeck: setDeck, bestRank: bestRank, territoryStatus: territoryStatus, canAttack: canAttack, attackable: attackable,
    targetOf: targetOf, setTarget: setTarget, territoryInfo: territoryInfo, migrateTerritories: migrateTerritories,
    provinceOrder: provinceOrder, fightNodes: fightNodes, ensureRunProvinces: ensureRunProvinces, nodeProvince: nodeProvince, provincesTaken: provincesTaken, campaignMap: campaignMap, load: load, save: save, migrateLegacy: migrateLegacy, userRankId: userRankId
  };
})(typeof window !== 'undefined' ? window : this);
