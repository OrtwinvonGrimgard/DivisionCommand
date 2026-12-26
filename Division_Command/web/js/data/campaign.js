/**
 * t370 – Kampagne (Version 0.694, Etappe K1): reine Spiellogik ohne DOM.
 *
 * Der Spieler wählt eine Nation und beginnt als Fähnrich mit 10 Karten seiner Nation und 1 Doktrin.
 * Jeder Feldzug ist ein Roguelite-Lauf (DCRoguelite, 7 Knoten). Sieg = Beförderung um einen der 16 Ränge
 * und Freischaltung der Karten dieses Rangs (dazu ein Booster „1 aus 3“ aus dem nächsten Rang).
 * Niederlage = der Feldzug beginnt von vorn; Rang und Freischaltungen bleiben.
 * Als Generalfeldmarschall (Rang 16) sind alle 100 Nationskarten frei; danach folgen „freie Feldzüge“
 * (gleicher Ablauf, komplette Division, keine neuen Freischaltungen, nur Statistik).
 * Freischaltplan: PLANS – alle 16 Nationen festgeschrieben (Rothain und Steinmark seit K1, die übrigen 14 seit
 * t400, Etappe K2: handgeprüft und thematisch kuratiert). planFor() bleibt nur Rückfall für unbekannte Nationen.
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

  /* PLANS_BEGIN (Rothain, Steinmark: erzeugt mit planFor() und von Hand geprüft; die übrigen 14 Nationen: t400, Etappe K2,
     aus der Vorlage erzeugt, handgeprüft und thematisch kuratiert – Startbestand, Meilensteine Mörser/Panzer; Index = Rang 0–15) */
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
    ],
    Averon: [
      ['dc_b_knotenwache_781', 'dc_b_reservisten_zug_782', 'dc_np_averon_buergerwehr_averon', 'dc_np_averon_eigeninitiative_zug', 'dc_b_quellenlaeufer_806', 'dc_b_stille_woche_824', 'dc_np_averon_ortung', 'dc_b_netzlampe_837', 'dc_np_averon_sensorhelm', 'dc_b_parlamentsraster_811'],
      ['dc_np_averon_sensordrohne', 'dc_b_korridorlaeufer_784', 'dc_b_nordfall_posten_783', 'dc_b_fruehe_meldung_819', 'dc_b_oliv_halt_830', 'dc_b_rasterfrage_827'],
      ['dc_np_averon_netzmoerser', 'dc_np_averon_netztrupp_novaris', 'dc_np_averon_sensorschuetzen', 'dc_np_averon_erstschlag_nach_ortung', 'dc_np_averon_funkgeraet_novaris', 'dc_np_averon_lagebild_aktualisieren'],
      ['dc_b_sensorwagen_787', 'dc_b_ed_ruh_pfad_804', 'dc_b_lina_melder_803', 'dc_np_averon_leichtweste', 'dc_b_buerger_ruf_825', 'dc_b_nov_werkzeug_835'],
      ['dc_np_averon_lauschposten', 'dc_b_westhaven_sicherung_785', 'dc_b_werkhofgeschuetz_798', 'dc_np_averon_tarnnetz_averon', 'dc_b_arven_widerspruch_818', 'dc_b_knotenhalle_810'],
      ['dc_b_knotenrohr_795', 'dc_b_kurzes_rohr_801', 'dc_b_lagefeuer_796', 'dc_b_melderband_838', 'dc_b_neue_lage_820', 'dc_b_offenes_geraet_831'],
      ['dc_b_nordmark_rohr_799', 'dc_np_averon_fruehwarnbatterie', 'dc_np_averon_lokalisierungsbatterie', 'dc_b_sandstreifen_833', 'dc_b_sensor_knoten_834', 'dc_b_verlustliste_840'],
      ['dc_np_averon_schnellfeuerwerfer', 'dc_b_kurzkrieg_wagen_790', 'dc_b_lydon_traeger_791', 'dc_b_werkhoefe_novaris_812', 'dc_np_averon_datenflut', 'dc_np_averon_netzimpuls'],
      ['dc_b_olivkeil_789', 'dc_b_verbindungskette_788', 'dc_np_averon_aufklaerungsspaehwagen', 'dc_np_averon_schnelle_verlegung', 'dc_b_boden_vor_see_829', 'dc_b_lydon_werk_817'],
      ['dc_np_averon_funkpanzer', 'dc_np_averon_leichter_netzwagen', 'dc_b_offenes_feuer_802', 'dc_b_zwei_saetze_828', 'dc_np_averon_kurzer_schlag', 'dc_b_westhaven_lager_816'],
      ['dc_b_lage_offen_805', 'dc_np_averon_fruehwarntrupp', 'dc_b_bodenlinie_786', 'dc_b_plattentraeger_832', 'dc_np_averon_schnellfeuergewehr', 'dc_b_netz_check_826'],
      ['dc_np_averon_schnelle_hand', 'dc_np_averon_verbindungskompanie', 'dc_b_rasterpanzer_792', 'dc_b_quellenmappe_836', 'dc_np_averon_zielmarker', 'dc_b_nordfall_uebung_813'],
      ['dc_b_lokalisierbatterie_797', 'dc_b_westhaven_batterie_800', 'dc_np_averon_praezisionsrakete_zeit', 'dc_np_averon_fruehwarnnetz', 'dc_np_averon_initiative_ergreifen', 'dc_np_averon_sensorkette'],
      ['dc_b_ed_ruh_808', 'dc_b_fruehstoss_793', 'dc_b_lina_nov_807', 'dc_np_averon_zeitgewinn', 'dc_b_aufklaerungsschlag_822', 'dc_b_lage_offen_desk_814'],
      ['dc_np_averon_zeitkeil', 'dc_b_werkhof_nov_809', 'dc_np_averon_netzkommando', 'dc_b_lokalisierung_823', 'dc_b_verbindungssiegel_839', 'dc_b_kurzer_schutz_821'],
      ['dc_b_aufklaerungspanzer_794', 'dc_np_averon_novaris_kolonne', 'dc_np_averon_republikanische_antwort', 'dc_np_averon_gebundene_verbindung', 'dc_np_averon_lokalisierter_grossschlag', 'dc_b_verbindungsnetz_815']
    ],
    Caldris: [
      ['dc_b_ruheposten_301', 'dc_b_wachabloesung_302', 'dc_b_listenfuss_303', 'dc_b_meldezug_305', 'dc_b_formularspaeher_326', 'dc_np_caldris_verbandswechsel', 'dc_b_erholung_339', 'dc_b_aktenzeichen_352', 'dc_b_verbandskasten_351', 'dc_b_aktenlage_337'],
      ['dc_np_caldris_biometrie_melder', 'dc_np_caldris_etappenwache', 'dc_np_caldris_sanitaetstrupp', 'dc_b_frist_345', 'dc_b_institutionsstoff_353', 'dc_b_sichtbarkeit_350'],
      ['dc_b_ruhebatterie_316', 'dc_np_caldris_schildwall_zug', 'dc_b_aktenblick_324', 'dc_b_stabilitaet_349', 'dc_b_verband_343', 'dc_b_biometrieband_355'],
      ['dc_b_etappenwagen_308', 'dc_b_meldelaeufer_323', 'dc_np_caldris_sanitaetsaufklaerer', 'dc_np_caldris_fuersorgemeldung', 'dc_np_caldris_nachtlager', 'dc_np_caldris_ruheabzeichen'],
      ['dc_np_caldris_ruhezug', 'dc_b_deckungsfeuer_315', 'dc_b_lueckenhof_geschuetz_322', 'dc_np_caldris_schild_heben', 'dc_np_caldris_schutzschild_leicht', 'dc_b_feldbaeckerei_331'],
      ['dc_b_seren_kaliber_318', 'dc_np_caldris_abschnittsmoerser', 'dc_np_caldris_schutzfeuerbatterie', 'dc_b_feldlager_354', 'dc_b_gemeinschaftskueche_336', 'dc_b_notfallpack_358'],
      ['dc_b_versorgungskeil_307', 'dc_b_wohnblock_riegel_310', 'dc_b_zuteilungsraeumer_313', 'dc_b_rastenmarke_360', 'dc_b_sanitaetszelt_330', 'dc_b_sicherheitsforum_335'],
      ['dc_np_caldris_bergepanzer_caldris', 'dc_np_caldris_sanitaetspanzer', 'dc_b_gruenfeld_rohr_319', 'dc_b_umverteilung_344', 'dc_b_wohnzuteilung_334', 'dc_np_caldris_genesene_zurueck_an_die_front'],
      ['dc_b_notfalltraeger_311', 'dc_b_pia_lueck_328', 'dc_np_caldris_etappenpanzer', 'dc_np_caldris_schildplatte', 'dc_np_caldris_schutzfeuer', 'dc_np_caldris_verbandspaeckchen'],
      ['dc_b_schildreihe_306', 'dc_np_caldris_sperrfeuer_fuersorge', 'dc_b_ringwaechter_325', 'dc_b_rueckruf_348', 'dc_b_versorgungspunkt_332', 'dc_b_zuteilung_347'],
      ['dc_np_caldris_etappenbeobachter', 'dc_b_seren_zug_304', 'dc_np_caldris_genesene_kompanie', 'dc_np_caldris_genesungsbajonett', 'dc_b_kein_loch_346', 'dc_b_meldung_342'],
      ['dc_np_caldris_schildtraeger', 'dc_b_sperrfeuer_etappe_317', 'dc_np_caldris_defensivbatterie', 'dc_b_rasten_341', 'dc_b_ruhegeschirr_357', 'dc_b_schutzplane_356'],
      ['dc_b_alm_ser_327', 'dc_b_forumspanzer_312', 'dc_b_klinikschild_309', 'dc_np_caldris_etappe_sichern', 'dc_np_caldris_genesung', 'dc_np_caldris_ruhe_vor_dem_schlag'],
      ['dc_np_caldris_schildwagen', 'dc_b_kontrollsalve_321', 'dc_np_caldris_schildgarde', 'dc_np_caldris_vollschutzweste', 'dc_b_gesundheim_333', 'dc_np_caldris_feldklinik'],
      ['dc_np_caldris_schlag_nach_der_genesung', 'dc_b_vollschutz_320', 'dc_b_genesener_schlag_329', 'dc_np_caldris_ruhezone', 'dc_b_etappensicherung_340', 'dc_b_rasten_359'],
      ['dc_b_schildwall_314', 'dc_np_caldris_panzerschild_caldris', 'dc_np_caldris_oberste_fuersorge', 'dc_np_caldris_wall_aus_schilden', 'dc_b_vollstaendige_ruhe_338', 'dc_np_caldris_unantastbare_etappe']
    ],
    Dargan: [
      ['dc_np_dargan_zeilenvollstrecker', 'dc_b_zeilentraeger_901', 'dc_np_dargan_schuldner_kompanie', 'dc_b_auenheim_hof_904', 'dc_b_selm_laeufer_926', 'dc_b_stundung_944', 'dc_b_kurzer_strich_950', 'dc_np_dargan_schuldmarke', 'dc_b_nussrock_953', 'dc_b_halle_kalden_930'],
      ['dc_np_dargan_buchpruefer', 'dc_b_vorleser_kalden_903', 'dc_np_dargan_kaderzug', 'dc_np_dargan_aufruf_der_pflicht', 'dc_np_dargan_haftung_uebernehmen', 'dc_np_dargan_kader_nachfuehren'],
      ['dc_np_dargan_zielbatterie', 'dc_b_hauswaechter_brunn_902', 'dc_b_abschriftleser_923', 'dc_np_dargan_kaderabzeichen', 'dc_np_dargan_registerpanzer', 'dc_np_dargan_zinseszins'],
      ['dc_b_haftwagen_907', 'dc_b_datums_melder_924', 'dc_np_dargan_feldregistrator', 'dc_b_faellige_zeile_939', 'dc_b_faelligkeitsmarke_957', 'dc_b_abschrift_931'],
      ['dc_np_dargan_registerwache', 'dc_b_faelligkeitsfeuer_919', 'dc_b_manschettenrohr_921', 'dc_b_hausblatt_947', 'dc_b_kai_brunn_936', 'dc_b_kein_streichen_948'],
      ['dc_b_vorlesefeuer_916', 'dc_b_zeilenrohr_915', 'dc_np_dargan_registermoerser', 'dc_b_lehrbach_937', 'dc_b_stillmanschette_955', 'dc_b_tausch_945'],
      ['dc_b_mahr_geschuetz_918', 'dc_np_dargan_zinsbatterie', 'dc_b_brunn_keil_911', 'dc_np_dargan_haftungsschild', 'dc_np_dargan_registerpruefung', 'dc_np_dargan_zeile_setzen'],
      ['dc_b_kai_keil_908', 'dc_b_nussbraun_wagen_909', 'dc_np_dargan_kadersturm', 'dc_b_fallakte_960', 'dc_b_haussiegel_958', 'dc_b_offene_zeile_951'],
      ['dc_np_dargan_tilgungswagen', 'dc_b_namenschuss_922', 'dc_b_aufrufpanzer_910', 'dc_b_staffelung_940', 'dc_b_versorgungszeile_949', 'dc_b_vorlesegeraet_954'],
      ['dc_np_dargan_haftungsstoss', 'dc_b_gegenrechnung_925', 'dc_b_haus_still_929', 'dc_b_vorlesehof_932', 'dc_np_dargan_tilgung', 'dc_b_namenhof_938'],
      ['dc_np_dargan_schuldeneintreiber', 'dc_b_namenhof_schuetze_905', 'dc_b_stillschuld_zug_906', 'dc_b_abschriftmappe_952', 'dc_np_dargan_buchungsstempel', 'dc_b_aufruf_946'],
      ['dc_np_dargan_haftende_haeuser', 'dc_np_dargan_vollstrecker', 'dc_b_zwei_daten_912', 'dc_b_kal_feder_956', 'dc_np_dargan_markierter_schlag', 'dc_np_dargan_vollstreckungsklinge'],
      ['dc_b_abschlussgeschuetz_917', 'dc_b_kalden_batterie_920', 'dc_np_dargan_abschlussfeuer', 'dc_b_herberge_kalden_933', 'dc_b_markt_mahr_934', 'dc_np_dargan_haftungskasse'],
      ['dc_b_abschlusswagen_913', 'dc_b_hauptmann_kader_928', 'dc_b_schreiberin_kal_927', 'dc_np_dargan_zeile_schliessen', 'dc_b_abschluss_943', 'dc_b_zielangriff_942'],
      ['dc_np_dargan_schuldbrecher', 'dc_np_dargan_hauptbuchhalter', 'dc_np_dargan_gebundene_haeuser', 'dc_np_dargan_schuldregister', 'dc_b_frueheres_datum_941', 'dc_b_schuldzeichen_959'],
      ['dc_b_zielangriff_keil_914', 'dc_np_dargan_buchkrieg', 'dc_np_dargan_kaderkolonne', 'dc_b_schuldblatt_935', 'dc_np_dargan_endabrechnung', 'dc_np_dargan_das_grosse_buch']
    ],
    Eldran: [
      ['dc_np_eldran_kronlinie', 'dc_b_parlamentsbote_722', 'dc_np_eldran_sperrzug_weissdorn', 'dc_np_eldran_landsturm_kronfeld', 'dc_b_schulrain_laeufer_746', 'dc_b_aktenbefehl_767', 'dc_b_auffangbefehl_759', 'dc_b_kronenspiegel_771', 'dc_np_eldran_kronsiegel_der_wacht', 'dc_b_zeughaus_brueckenau_751'],
      ['dc_b_markenlaeufer_724', 'dc_b_kronenwache_721', 'dc_b_auffangposten_723', 'dc_b_zwei_haende_768', 'dc_np_eldran_halten_und_warten', 'dc_np_eldran_kronhelm'],
      ['dc_b_auffangbatterie_736', 'dc_b_gassenmelder_744', 'dc_b_markenspaeher_743', 'dc_np_eldran_pionierschaufel', 'dc_np_eldran_sperrdraht_kit', 'dc_b_aktenmappe_780'],
      ['dc_b_stellungspanzer_727', 'dc_np_eldran_wachtturmposten', 'dc_np_eldran_pioniere_der_grenzmark', 'dc_b_doppelhaus_750', 'dc_b_flusshof_757', 'dc_b_haushaltsfrage_764'],
      ['dc_np_eldran_gegenstossreserve', 'dc_np_eldran_grenzreiter', 'dc_b_lafettenwacht_738', 'dc_b_markenkragen_775', 'dc_b_oelflasche_777', 'dc_b_steingruen_halt_770'],
      ['dc_b_dauerrohr_741', 'dc_b_markengeschuetz_739', 'dc_b_zeughausrohr_735', 'dc_np_eldran_auffangstellung', 'dc_np_eldran_feldlazarett_der_krone', 'dc_np_eldran_hofbericht'],
      ['dc_np_eldran_grenzhaubitze', 'dc_np_eldran_kronmoerser', 'dc_np_eldran_sperrfeuerbatterie', 'dc_np_eldran_sperre_verstaerken', 'dc_b_gegenruf_760', 'dc_b_gleichmaessiger_ruf_765'],
      ['dc_b_auffangkeil_728', 'dc_b_flussufer_keil_731', 'dc_b_gegenstosswagen_730', 'dc_b_grenzmarke_778', 'dc_b_kronland_hof_756', 'dc_b_lichthofen_758'],
      ['dc_b_markenwagen_729', 'dc_np_eldran_kronwagen_wacht', 'dc_b_tomas_lenn_748', 'dc_b_parlamentsgasse_752', 'dc_b_sperrenkette_769', 'dc_b_steingruenmantel_773'],
      ['dc_np_eldran_reservekette_erlen', 'dc_b_auffangfeuer_742', 'dc_b_grenzlese_745', 'dc_b_zeughausschluessel_774', 'dc_np_eldran_mine_im_weg', 'dc_b_bindungszeichen_772'],
      ['dc_b_doppelhaus_linie_726', 'dc_b_zeughauszug_725', 'dc_np_eldran_gebundene_kompanie', 'dc_np_eldran_bajonett_der_garde', 'dc_np_eldran_kronbanner', 'dc_b_bindungstag_753'],
      ['dc_np_eldran_haushaltstruppe', 'dc_np_eldran_kundschafter_der_krone', 'dc_b_kronland_panzer_732', 'dc_b_nachtstellung_766', 'dc_b_parlamentsstempel_776', 'dc_b_stille_aemter_754'],
      ['dc_b_brueckenau_batterie_740', 'dc_b_sperrfeuer_737', 'dc_np_eldran_burgfeuerstellung', 'dc_np_eldran_gegenstoss_aus_der_reserve', 'dc_np_eldran_koeniglicher_befehl', 'dc_np_eldran_kronrat_tagt'],
      ['dc_b_doppelstellung_733', 'dc_b_marei_aure_747', 'dc_np_eldran_bollwerkwagen', 'dc_b_auffangen_762', 'dc_b_gegenstoss_763', 'dc_np_eldran_pionierdepot'],
      ['dc_b_zeughausmeister_749', 'dc_np_eldran_garde_der_kontinuitaet', 'dc_np_eldran_kronarsenal', 'dc_np_eldran_sperrguertel', 'dc_b_doppelhaus_siegel_779', 'dc_b_spaeter_stoss_761'],
      ['dc_b_gegenstosskeil_734', 'dc_np_eldran_koenigliche_antwort', 'dc_np_eldran_marschall_des_hauses', 'dc_b_dauerstellung_755', 'dc_np_eldran_antwort_der_krone', 'dc_np_eldran_gebundene_front']
    ],
    Karsk: [
      ['dc_b_masstrupp_362', 'dc_np_karsk_filtergrenadiere', 'dc_b_keilspitze_364', 'dc_np_karsk_optimierter_stosstrupp', 'dc_b_kunstauge_380', 'dc_np_karsk_wundverschluss', 'dc_b_durchbruch_401', 'dc_np_karsk_kampfimplantat', 'dc_b_feldverband_407', 'dc_b_implantatlager_388'],
      ['dc_b_leistungszaehler_382', 'dc_np_karsk_leistungsmesser', 'dc_b_stossgruppe_361', 'dc_b_blutstiller_400', 'dc_b_filterpatrone_410', 'dc_b_massplakette_416'],
      ['dc_np_karsk_durchbruchsfeuer', 'dc_np_karsk_ausfallreserve', 'dc_np_karsk_masszug', 'dc_b_nervenklemme_409', 'dc_b_notimplantat_402', 'dc_b_schmerzstoss_398'],
      ['dc_b_stosskeil_371', 'dc_b_schnittstelle_363', 'dc_b_nervenspaeher_381', 'dc_b_schnittkabel_415', 'dc_b_sezierstation_391', 'dc_b_blutbeutel_414'],
      ['dc_np_karsk_kurzfeuerwerfer', 'dc_b_filterstellung_377', 'dc_b_filterwerk_rohr_392', 'dc_np_karsk_nachlieferung_koerperteile', 'dc_np_karsk_stimulans', 'dc_np_karsk_stossbajonett'],
      ['dc_b_implantatrohr_408', 'dc_b_massbatterie_375', 'dc_b_schmerzfeuer_376', 'dc_b_ausfallquote_403', 'dc_b_durchbruchspunkt_387', 'dc_b_prioritaetsmedizin_393'],
      ['dc_np_karsk_oeffnungsbatterie', 'dc_b_ersatzkeil_366', 'dc_b_filterpanzer_365', 'dc_b_schmerzchip_412', 'dc_b_servogurt_413', 'dc_b_weiter_397'],
      ['dc_b_nervenpanzer_369', 'dc_b_knochenkette_370', 'dc_np_karsk_biometriespaeher', 'dc_b_weiterkaempfen_protokoll_389', 'dc_b_zweiter_stoss_399', 'dc_np_karsk_filtermaske_karsk'],
      ['dc_np_karsk_leichter_stosswagen', 'dc_np_karsk_masspanzer', 'dc_b_knochenbatterie_411', 'dc_np_karsk_koerper_ueber_gewissen', 'dc_np_karsk_leistungsprotokoll', 'dc_np_karsk_nervenboost'],
      ['dc_np_karsk_keilspitze_karsk', 'dc_b_schnitt_melder_383', 'dc_np_karsk_stosslotse', 'dc_np_karsk_nervenverstaerker', 'dc_b_leistungsboard_390', 'dc_b_offene_wunde_404'],
      ['dc_b_masseinheit_368', 'dc_b_schwere_stossgruppe_367', 'dc_np_karsk_durchbruchszug', 'dc_b_ersatzgriff_406', 'dc_b_keilbefehl_405', 'dc_b_stossklinge_417'],
      ['dc_np_karsk_implantatkompanie', 'dc_np_karsk_massschlagrohr', 'dc_b_chirurgenrat_385', 'dc_b_stossleitung_395', 'dc_b_wartungsplatte_418', 'dc_np_karsk_durchbruch_erzwingen'],
      ['dc_b_leistungspanzer_373', 'dc_b_wartungskolonne_372', 'dc_np_karsk_durchbruchwagen', 'dc_np_karsk_endoskelett', 'dc_np_karsk_luecke_reissen', 'dc_np_karsk_massschlag'],
      ['dc_b_stossfeuer_378', 'dc_b_optimat_384', 'dc_np_karsk_unermuedliche', 'dc_np_karsk_muskelservo', 'dc_b_offene_front_394', 'dc_np_karsk_implantatwerk'],
      ['dc_b_massenschlag_379', 'dc_np_karsk_stossleitfeuer', 'dc_b_systemstoss_374', 'dc_np_karsk_medizinisch_technische_kette', 'dc_b_stosstrupp_419', 'dc_b_weiterkaempfen_420'],
      ['dc_np_karsk_stossleitpanzer', 'dc_b_masskommandant_386', 'dc_np_karsk_letzter_stoss', 'dc_np_karsk_der_eine_stoss', 'dc_b_koerper_als_system_396', 'dc_np_karsk_stosszentrale']
    ],
    Lyr: [
      ['dc_b_passmiliz_65', 'dc_b_talwache_64', 'dc_np_lyr_passhueter', 'dc_np_lyr_waechter_am_grat', 'dc_b_abschriftblick_227', 'dc_b_signalfeuer_240', 'dc_b_tuer_zu_stilltal_245', 'dc_b_leserklammer_257', 'dc_b_talposten_252', 'dc_b_hangstellung_232'],
      ['dc_b_hochweide_zug_68', 'dc_b_weideposten_66', 'dc_np_lyr_steinwerfer', 'dc_np_lyr_schuss_vor_den_bug', 'dc_b_engenkette_258', 'dc_b_leserruf_244'],
      ['dc_np_lyr_eidgenossen', 'dc_np_lyr_bergmoerser', 'dc_b_bergfuehrer_224', 'dc_b_nachhausegehen_251', 'dc_b_schieferumhang_254', 'dc_b_schonung_247'],
      ['dc_b_tunnelkeil_70', 'dc_b_hanglaeufer_225', 'dc_np_lyr_gamsjaeger', 'dc_b_steinwall_231', 'dc_b_tunnelnetz_236', 'dc_b_verbundnadel_261'],
      ['dc_b_eidhof_kaliber_81', 'dc_b_nachtengen_84', 'dc_b_signalfeuer_rohr_78', 'dc_b_verteilte_vorraete_234', 'dc_b_warnfeuer_242', 'dc_b_zweite_linie_248'],
      ['dc_b_steinschlag_batterie_79', 'dc_np_lyr_talbatterie', 'dc_b_aschen_kette_76', 'dc_np_lyr_aus_der_deckung', 'dc_np_lyr_bergmantel', 'dc_np_lyr_bergquelle'],
      ['dc_b_engenwalze_71', 'dc_b_hangpanzer_73', 'dc_np_lyr_bergkette', 'dc_np_lyr_eidring', 'dc_np_lyr_pass_entdeckt', 'dc_np_lyr_steinschleuder'],
      ['dc_np_lyr_talpanzer', 'dc_np_lyr_zugangswaechter', 'dc_b_passzoll_rohr_82', 'dc_np_lyr_talabzeichen', 'dc_np_lyr_talruf_hoeren', 'dc_b_eidkopie_237'],
      ['dc_np_lyr_warnfeuerstellung', 'dc_b_leserbach_keil_74', 'dc_b_mar_aschen_229', 'dc_b_eidstempel_260', 'dc_b_hangladung_259', 'dc_b_nachbarhilfe_238'],
      ['dc_np_lyr_felskeil', 'dc_b_stilltal_fuss_67', 'dc_np_lyr_lauernde_schuetzen', 'dc_b_passoeffnen_246', 'dc_b_tunnelplatte_256', 'dc_np_lyr_geroellhagel'],
      ['dc_b_pfadwaechter_226', 'dc_b_schieferjacke_69', 'dc_np_lyr_verteilte_posten', 'dc_np_lyr_zerstreute_posten', 'dc_b_steinwurf_253', 'dc_np_lyr_nadeloehr'],
      ['dc_np_lyr_talrufer', 'dc_b_talbruck_geschuetz_83', 'dc_b_warnsalve_80', 'dc_np_lyr_passbuechse', 'dc_b_hinterhalt_241', 'dc_b_passoptik_255'],
      ['dc_b_jona_leserbach_228', 'dc_b_passhaus_schild_72', 'dc_b_steinriegel_75', 'dc_b_steinschlag_243', 'dc_np_lyr_kletterausruestung', 'dc_b_passsperre_233'],
      ['dc_np_lyr_engpasswagen', 'dc_np_lyr_passfeuer', 'dc_np_lyr_eidtraeger', 'dc_np_lyr_aus_dem_hinterhalt', 'dc_b_lesehof_235', 'dc_np_lyr_engen_und_paesse'],
      ['dc_b_enger_weg_223', 'dc_np_lyr_echo_der_taeler', 'dc_b_letzter_pass_77', 'dc_np_lyr_talbund', 'dc_b_lauer_249', 'dc_b_verteilte_stellung_250'],
      ['dc_b_talruf_230', 'dc_np_lyr_pass_ohne_wiederkehr', 'dc_np_lyr_passwache_aeltester', 'dc_b_passwache_239', 'dc_np_lyr_lawine', 'dc_np_lyr_der_eid_der_taeler']
    ],
    Merovan: [
      ['dc_b_staubrain_zug_44', 'dc_b_abloesungstrupp_45', 'dc_b_kaikompanie_43', 'dc_b_suedmark_fuss_47', 'dc_b_fahrplanblick_188', 'dc_b_abloesung_204', 'dc_b_wachwechsel_201', 'dc_b_lizenzsiegel_216', 'dc_b_wartezettel_219', 'dc_b_feldkueche_193'],
      ['dc_np_merovan_wegkundschafter', 'dc_np_merovan_garnison_weg_sieben', 'dc_np_merovan_kolonnenschuetzen', 'dc_b_lizenzhof_197', 'dc_b_warteblatt_199', 'dc_b_clip_kronenhof_221'],
      ['dc_np_merovan_postenmoerser', 'dc_np_merovan_verlegungskompanie', 'dc_b_warteblatt_laeufer_186', 'dc_b_etappenplatte_217', 'dc_b_kaihalten_205', 'dc_b_kaliberkiste_ferne_220'],
      ['dc_np_merovan_haltepanzer', 'dc_b_wegspaeher_185', 'dc_b_verspaetungsfeuer_60', 'dc_b_lizenzfahrt_203', 'dc_b_marschkette_214', 'dc_b_neuviertel_tisch_198'],
      ['dc_np_merovan_wegposten', 'dc_np_merovan_etappenmelder', 'dc_b_kai_batterie_57', 'dc_b_sofortlizenz_209', 'dc_b_stempel_erreichbar_222', 'dc_b_stimmloch_206'],
      ['dc_b_nachtkai_63', 'dc_b_strassenfeuer_58', 'dc_np_merovan_achsenfeuer', 'dc_b_wegweiser_192', 'dc_b_zweite_verspaetung_212', 'dc_np_merovan_ader_offen_halten'],
      ['dc_b_kolonnenpanzer_50', 'dc_b_port_meris_keil_55', 'dc_np_merovan_achsenkolonne', 'dc_np_merovan_garnison_versorgen', 'dc_np_merovan_garnisonsgewehr', 'dc_np_merovan_haltespaten'],
      ['dc_b_etappenkeil_49', 'dc_b_staubrain_rohre_61', 'dc_np_merovan_wegbatterie', 'dc_np_merovan_kolonne_nachziehen', 'dc_np_merovan_marschgepaeck', 'dc_np_merovan_posten_halten'],
      ['dc_b_hafenring_walze_53', 'dc_b_lucs_sitz_190', 'dc_b_reservelinie_52', 'dc_np_merovan_postenhelm', 'dc_np_merovan_umgruppieren', 'dc_np_merovan_wegpunkt_melden'],
      ['dc_np_merovan_achsenkeil', 'dc_b_wartebach_wache_46', 'dc_b_lizenzmelder_187', 'dc_np_merovan_wegsperre', 'dc_b_sandfarbe_208', 'dc_b_spare_paspel_213'],
      ['dc_np_merovan_achsenbeobachter', 'dc_b_paspelhell_48', 'dc_np_merovan_ausharrende', 'dc_b_verbindungsstrasse_194', 'dc_b_kai_optik_215', 'dc_np_merovan_kolonnenpanzerung'],
      ['dc_np_merovan_keilhaltzug', 'dc_b_kronenhof_kaliber_62', 'dc_b_lizenzsalve_59', 'dc_np_merovan_wegkarte', 'dc_b_haltepunkt_195', 'dc_b_marschordnung_196'],
      ['dc_np_merovan_haltefeuer', 'dc_b_brueckenkopf_51', 'dc_b_kai_leutnant_189', 'dc_b_munitionskai_218', 'dc_b_umgruppierung_202', 'dc_np_merovan_keilhalt'],
      ['dc_b_neuport_schild_54', 'dc_np_merovan_wegsperrwagen', 'dc_np_merovan_garnisonsaelteste', 'dc_np_merovan_schieben', 'dc_b_strassenoeffnen_207', 'dc_np_merovan_postenkette'],
      ['dc_b_wegschlag_184', 'dc_np_merovan_stellung_am_wegende', 'dc_b_letzte_stellung_56', 'dc_np_merovan_wegdepot', 'dc_b_ausharren_211', 'dc_b_verlegung_210'],
      ['dc_b_offener_weg_191', 'dc_np_merovan_freigehaltene_achse', 'dc_np_merovan_wegpunktkommando', 'dc_b_nachschubader_200', 'dc_np_merovan_halt_um_jeden_preis', 'dc_np_merovan_lebensader_merovan']
    ],
    Namar: [
      ['dc_b_entsatzposten_483', 'dc_b_entsatztrupp_482', 'dc_b_kaiwache_481', 'dc_b_hafenposten_484', 'dc_b_restzaehler_506', 'dc_b_keine_sterne_529', 'dc_b_anteil_lassen_527', 'dc_b_dunkelblau_533', 'dc_b_kaikiste_531', 'dc_b_bahnstadt_lager_518'],
      ['dc_np_namar_schnelle_entsatzgruppe', 'dc_np_namar_hafenlotse', 'dc_np_namar_hafenarbeiter_miliz', 'dc_b_gemeinsamer_feind_523', 'dc_b_kranzeichen_535', 'dc_b_markt_bleibt_530'],
      ['dc_np_namar_kaibatterie', 'dc_np_namar_kaischuetzen', 'dc_np_namar_konvoiaufklaerer', 'dc_b_mole_schliessen_525', 'dc_b_volle_ladung_519', 'dc_np_namar_chaoslogistik'],
      ['dc_b_entsatzkolonne_487', 'dc_b_lagerwurf_498', 'dc_np_namar_schiffsmoerser', 'dc_np_namar_hafenfeuer', 'dc_np_namar_konvoi_durchbringen', 'dc_b_angekommener_rest_524'],
      ['dc_np_namar_schmugglerzug', 'dc_b_wegmelder_504', 'dc_b_zollspaeher_503', 'dc_b_bahn_frei_528', 'dc_b_fahrplan_538', 'dc_b_hafenlieferung_510'],
      ['dc_b_bahnfeuer_496', 'dc_b_hintermark_rohr_501', 'dc_b_kai_batterie_495', 'dc_b_marinekrause_534', 'dc_b_maris_halle_517', 'dc_b_restschein_540'],
      ['dc_np_namar_konvoifeuer', 'dc_b_bahnstadt_keil_489', 'dc_b_lagerwagen_492', 'dc_b_versorgungsschiff_512', 'dc_np_namar_aus_vollen_lagern', 'dc_np_namar_hafenhelm'],
      ['dc_b_solkai_traeger_490', 'dc_b_strassenriegel_491', 'dc_np_namar_kaipanzer', 'dc_np_namar_kaipanzerung', 'dc_np_namar_nachschub', 'dc_np_namar_schmuggelware'],
      ['dc_np_namar_lieferkette', 'dc_b_strassenfeuer_499', 'dc_b_volle_front_502', 'dc_np_namar_signalpistole', 'dc_b_nachschubboot_511', 'dc_b_solkai_werft_516'],
      ['dc_b_ren_zoll_508', 'dc_np_namar_containerpanzer', 'dc_b_kaihof_zug_485', 'dc_b_zollsaeckchen_537', 'dc_np_namar_kai_verteidigen', 'dc_np_namar_lieferung_eingetroffen'],
      ['dc_b_wegtruppe_486', 'dc_b_kaihof_auge_505', 'dc_np_namar_konvoischutz', 'dc_b_ladungsliste_532', 'dc_np_namar_hafenkran_haken', 'dc_np_namar_lieferwaffe'],
      ['dc_np_namar_kaispitzel', 'dc_np_namar_hafenregiment', 'dc_b_entsatzbataillon_493', 'dc_b_entlastung_520', 'dc_b_entsatz_rufen_526', 'dc_b_wegjacke_536'],
      ['dc_b_volle_kolonne_488', 'dc_b_entsatzrohr_497', 'dc_b_kleinkai_salve_500', 'dc_np_namar_ganze_schiffsladung', 'dc_np_namar_hilfe_vom_kai', 'dc_b_volle_front_lager_514'],
      ['dc_b_ada_mar_507', 'dc_np_namar_entsatzwagen', 'dc_np_namar_hafengeschuetz', 'dc_np_namar_hafenkontor', 'dc_np_namar_speicher_am_hafen', 'dc_b_marsch_aus_dem_vollen_522'],
      ['dc_np_namar_hafenbund_garde', 'dc_np_namar_schlag_der_ankunft', 'dc_b_entsatzschlag_494', 'dc_b_nachschubader_513', 'dc_b_letzte_lieferung_521', 'dc_b_entsatz_539'],
      ['dc_b_hafenmeister_509', 'dc_np_namar_herr_der_kais', 'dc_np_namar_lieferung_trotz_allem', 'dc_b_offener_kai_515', 'dc_np_namar_die_grosse_flotte', 'dc_np_namar_kai_ohne_schloss']
    ],
    Orthea: [
      ['dc_b_messau_fuss_422', 'dc_np_orthea_messkette_alpha', 'dc_np_orthea_probentraeger', 'dc_b_fachlauf_425', 'dc_b_trotzmelder_446', 'dc_b_quelle_nennen_466', 'dc_b_trotz_465', 'dc_b_messgeraet_471', 'dc_np_orthea_feldlaborkoffer', 'dc_b_messau_bank_456'],
      ['dc_b_unterschriftswache_423', 'dc_b_probenzug_421', 'dc_np_orthea_kreuzpeilungstrupp', 'dc_np_orthea_nachmessen', 'dc_b_aufdecken_459', 'dc_b_irrtum_sagen_469'],
      ['dc_np_orthea_punktfeuerbatterie', 'dc_b_lokalisierer_444', 'dc_np_orthea_klinikwache', 'dc_b_zielmarkierung_462', 'dc_b_abbruchregel_458', 'dc_b_fachpruefung_470'],
      ['dc_np_orthea_messpanzer', 'dc_np_orthea_nachmessbatterie', 'dc_b_probenheim_rohr_441', 'dc_b_feldprotokoll_478', 'dc_b_institutsguertel_451', 'dc_b_lokalisierung_480'],
      ['dc_b_beobachter_443', 'dc_np_orthea_peilstation_mobil', 'dc_b_abbruchsalve_442', 'dc_b_probenkoffer_475', 'dc_b_sensorbrille_474', 'dc_b_technische_linie_473'],
      ['dc_b_punktrohr_437', 'dc_b_randmess_kaliber_438', 'dc_np_orthea_praezisionsmoerser', 'dc_b_unterschreiben_468', 'dc_b_zahlenhof_455', 'dc_b_zweite_messung_464'],
      ['dc_b_messwagen_433', 'dc_b_modelltraeger_428', 'dc_b_sensorkeil_427', 'dc_np_orthea_einzelziel_salve', 'dc_b_zielmarkierer_472', 'dc_np_orthea_klarstellung'],
      ['dc_b_werkbach_riegel_430', 'dc_np_orthea_feldversuch_kette', 'dc_np_orthea_leichter_probenwagen', 'dc_np_orthea_laborversorgung', 'dc_np_orthea_messgewehr', 'dc_np_orthea_messung'],
      ['dc_b_colin_abweich_448', 'dc_b_fachoffizier_449', 'dc_b_probenpanzer_431', 'dc_np_orthea_nachbesetzung_nach_mass', 'dc_np_orthea_optik_feinmessung', 'dc_np_orthea_peilantenne'],
      ['dc_b_linieninfanterie_426', 'dc_np_orthea_modellpruefer', 'dc_b_methodenspaeher_445', 'dc_np_orthea_zielkorrektur', 'dc_b_laborzelt_450', 'dc_b_methodenblatt_454'],
      ['dc_np_orthea_beobachterkette', 'dc_b_abweich_zug_424', 'dc_np_orthea_praezisionsschuetzen', 'dc_b_probennetz_457', 'dc_b_abbruchsiegel_477', 'dc_b_leitrechner_476'],
      ['dc_b_feuerleit_439', 'dc_b_feuerleitstand_440', 'dc_np_orthea_zielrechnungsrohr', 'dc_b_modellstopp_463', 'dc_b_stillprobe_467', 'dc_np_orthea_erkenntnisvorsprung'],
      ['dc_b_abbruchkeil_432', 'dc_b_asteron_schild_429', 'dc_b_nera_aster_447', 'dc_np_orthea_gemessener_schlag', 'dc_np_orthea_laborpanzerung', 'dc_np_orthea_zielrechner_tragbar'],
      ['dc_np_orthea_zielrechner_wagen', 'dc_np_orthea_chefmesser', 'dc_np_orthea_institut_der_erkenntnis', 'dc_b_kliniktief_453', 'dc_b_saal_der_unterschrift_452', 'dc_np_orthea_klinikverfahren'],
      ['dc_np_orthea_gesamtlagebild', 'dc_b_zielrechnung_436', 'dc_b_volle_sicht_435', 'dc_np_orthea_messnetz', 'dc_b_lokalisierung_461', 'dc_b_punktfeuer_479'],
      ['dc_np_orthea_zentrale_feuerleitung', 'dc_b_einzelschuss_434', 'dc_np_orthea_einzelschusspanzer', 'dc_b_punktfeuer_460', 'dc_np_orthea_volltreffer_berechnet', 'dc_np_orthea_rechenzentrum_orthea']
    ],
    Ossaria: [
      ['dc_np_ossaria_namenstraeger', 'dc_b_totenwache_86', 'dc_np_ossaria_erbzug_der_toten', 'dc_np_ossaria_grabwacht', 'dc_b_namensblick_266', 'dc_np_ossaria_verlust_wird_deckung', 'dc_b_absetzung_289', 'dc_np_ossaria_gedenkmarke', 'dc_np_ossaria_namensplatte', 'dc_b_bergungspunkt_276'],
      ['dc_np_ossaria_grabsucher', 'dc_b_namenszug_85', 'dc_np_ossaria_wallbauer', 'dc_b_korrigieren_283', 'dc_b_schmiedehammer_295', 'dc_b_schutzblatt_285'],
      ['dc_np_ossaria_abnutzungsbatterie', 'dc_b_grenzmelder_264', 'dc_b_linsenlaeufer_263', 'dc_b_erinnerungsmarke_293', 'dc_b_bergung_281', 'dc_b_feldschmied_270'],
      ['dc_np_ossaria_plattenwagen', 'dc_b_grenzhof_fuss_89', 'dc_b_trauerzug_87', 'dc_b_grenze_halten_288', 'dc_b_helles_amt_275', 'dc_b_hof_der_namen_274'],
      ['dc_b_kareth_kaliber_102', 'dc_np_ossaria_nahdruckmoerser', 'dc_np_ossaria_totenglocke', 'dc_b_knochenplatte_291', 'dc_b_linse_298', 'dc_b_maskenplatte_300'],
      ['dc_b_bergungsbatterie_100', 'dc_b_marenfeld_geschuetz_105', 'dc_b_schmiedefeuer_rohr_99', 'dc_b_personalregel_286', 'dc_b_plattenfreigabe_282', 'dc_b_reihenfolge_287'],
      ['dc_b_grenzplatte_94', 'dc_b_knochenkeil_91', 'dc_b_werkhof_schild_92', 'dc_b_schmiedefeuer_271', 'dc_np_ossaria_ahnen_rufen', 'dc_np_ossaria_grabklinge'],
      ['dc_b_eron_traeger_97', 'dc_np_ossaria_stellungsbeobachter', 'dc_b_valeris_rohr_103', 'dc_b_namensschild_292', 'dc_np_ossaria_prozession_der_namen', 'dc_np_ossaria_ruestung_flicken'],
      ['dc_b_linsenpanzer_95', 'dc_b_retter_grenz_268', 'dc_np_ossaria_abnutzungskette', 'dc_np_ossaria_teurer_meter', 'dc_np_ossaria_totenehre', 'dc_np_ossaria_totenschild'],
      ['dc_np_ossaria_ahnenschmiedwagen', 'dc_b_steinbrunn_lehrling_90', 'dc_b_hofspaeher_265', 'dc_b_plattenruestung_294', 'dc_b_werkvertrag_277', 'dc_np_ossaria_gepanzerter_vorstoss'],
      ['dc_b_totenwall_keil_98', 'dc_b_plattenzug_88', 'dc_np_ossaria_ahnenkompanie', 'dc_b_kein_schrein_284', 'dc_b_knochennagel_297', 'dc_b_untersuchung_280'],
      ['dc_np_ossaria_plattentraeger_zug', 'dc_np_ossaria_zeichendeuter', 'dc_b_schutzsalve_104', 'dc_np_ossaria_ahnenruestung', 'dc_np_ossaria_aufruf_der_namen', 'dc_np_ossaria_plattenschutz'],
      ['dc_np_ossaria_wallfeuer', 'dc_b_altenfeld_riegel_96', 'dc_b_ina_oss_267', 'dc_np_ossaria_ruestkammer_der_toten', 'dc_b_ahnentafel_272', 'dc_np_ossaria_wall_verstaerken'],
      ['dc_b_ossar_walze_93', 'dc_np_ossaria_totenwallpanzer', 'dc_b_untersuchungsalve_101', 'dc_b_namensliste_273', 'dc_b_schwere_platte_296', 'dc_np_ossaria_ahnenhalle'],
      ['dc_np_ossaria_waechter_der_namen', 'dc_b_letzte_platte_262', 'dc_np_ossaria_namensruf_batterie', 'dc_b_namensruf_279', 'dc_b_abnutzung_290', 'dc_b_gepanzerter_fuss_299'],
      ['dc_b_ahnenschmied_269', 'dc_np_ossaria_unbrechbare_platte', 'dc_np_ossaria_schmied_der_erinnerung', 'dc_np_ossaria_die_toten_auf_der_ruestung', 'dc_b_totenwall_278', 'dc_np_ossaria_wall_der_gefallenen']
    ],
    Sahr: [
      ['dc_b_flankenlaeufer_662', 'dc_b_kolonnenwache_661', 'dc_b_karawanenzug_664', 'dc_b_strassenmeister_663', 'dc_b_abseitslaeufer_686', 'dc_np_sahr_stoss_von_der_seite', 'dc_b_umwegbefehl_699', 'dc_b_marktvertrag_711', 'dc_b_packsattel_715', 'dc_b_doppelkolonne_696'],
      ['dc_np_sahr_navigator', 'dc_np_sahr_flusslaeufer', 'dc_np_sahr_handelsfrontmiliz', 'dc_b_sandmantel_713', 'dc_b_tuchknoten_717', 'dc_b_umschlagbefehl_707'],
      ['dc_np_sahr_linienfeuer', 'dc_np_sahr_linienzug_sahr', 'dc_b_pfadfinder_683', 'dc_np_sahr_handelsrabatt', 'dc_np_sahr_stroemung_nutzen', 'dc_np_sahr_uferversorgung'],
      ['dc_b_flankenkeil_668', 'dc_b_zollspaeher_684', 'dc_np_sahr_flusskundschafter', 'dc_b_durchlass_700', 'dc_b_fristtafel_704', 'dc_b_handelskette_709'],
      ['dc_np_sahr_flussmoerser', 'dc_b_marktgeschuetz_678', 'dc_np_sahr_routenwache', 'dc_b_linienknoten_690', 'dc_b_meilenstein_698', 'dc_b_pfadoeffnung_710'],
      ['dc_b_umschlagwagen_667', 'dc_np_sahr_flusskette', 'dc_b_linienrohr_675', 'dc_b_umschlagplatz_692', 'dc_b_wasserstelle_697', 'dc_b_zollzeichen_714'],
      ['dc_b_sarun_batterie_681', 'dc_b_strassenwurf_679', 'dc_np_sahr_routenbatterie', 'dc_np_sahr_flankenklinge', 'dc_np_sahr_flussmantel', 'dc_np_sahr_leichtes_gepaeck'],
      ['dc_b_pfadkeil_671', 'dc_b_knotenwagen_670', 'dc_b_lagerkeil_669', 'dc_np_sahr_neue_route', 'dc_np_sahr_routenkarte', 'dc_b_doppelumgehung_708'],
      ['dc_np_sahr_handelswagen', 'dc_b_durchlassfeuer_682', 'dc_b_umgehungsbatterie_676', 'dc_b_satteltasche_720', 'dc_b_schnellpass_705', 'dc_b_vorratshalle_691'],
      ['dc_b_hesse_sar_688', 'dc_b_meldekarawane_685', 'dc_np_sahr_uferkeil', 'dc_b_wegmarke_718', 'dc_np_sahr_fluss_ueberqueren', 'dc_np_sahr_linie_binden'],
      ['dc_b_hauptkolonne_665', 'dc_b_strassenbataillon_666', 'dc_np_sahr_flankenstoss_kompanie', 'dc_np_sahr_handelsschild', 'dc_np_sahr_wegschnitt', 'dc_b_nachtumgehung_706'],
      ['dc_np_sahr_umgehungstrupp', 'dc_np_sahr_routenspaeher', 'dc_b_flankenpanzer_672', 'dc_b_offener_knoten_712', 'dc_b_passschluessel_716', 'dc_b_umschlagzentrale_694'],
      ['dc_b_vorratsrohr_680', 'dc_b_doppelkolonnen_keil_673', 'dc_b_lotte_knoten_687', 'dc_np_sahr_routennetz', 'dc_np_sahr_ruderpanzer', 'dc_np_sahr_seitenweg'],
      ['dc_b_linienbatterie_677', 'dc_np_sahr_wegschliesser', 'dc_b_karawanenmeister_689', 'dc_b_linienkrieg_702', 'dc_b_umgehen_703', 'dc_b_vertragsnetz_693'],
      ['dc_np_sahr_umgehungspanzer', 'dc_np_sahr_flankenmeister', 'dc_np_sahr_batterie_der_weiten_wege', 'dc_np_sahr_flusssperre', 'dc_b_endlose_kolonne_719', 'dc_b_weite_umgehung_701'],
      ['dc_b_flankenstoss_674', 'dc_np_sahr_kolonne_ohne_ende', 'dc_np_sahr_herr_der_routen', 'dc_np_sahr_die_grosse_umgehung', 'dc_b_handelsfront_695', 'dc_np_sahr_gilde_der_routen']
    ],
    Theryn: [
      ['dc_b_erste_welle_2', 'dc_b_pflichtzug_1', 'dc_np_theryn_nachfolgende_welle', 'dc_np_theryn_vorderste_welle', 'dc_b_wellenmelder_20', 'dc_b_kampfruf_125', 'dc_b_marschbefehl_121', 'dc_b_feldzeichen_135', 'dc_b_gebetsfahne_132', 'dc_b_feldprediger_112'],
      ['dc_b_nachruecker_4', 'dc_np_theryn_dritte_welle', 'dc_np_theryn_eiferer', 'dc_b_rekrutenwelle_129', 'dc_b_sammelruf_123', 'dc_b_standarte_131'],
      ['dc_b_sturmfeuer_16', 'dc_b_passlaeufer_21', 'dc_b_ritusspaeher_106', 'dc_np_theryn_eifer', 'dc_np_theryn_luecke_fuellen', 'dc_np_theryn_maertyrersegen'],
      ['dc_b_wellenpanzer_7', 'dc_np_theryn_glaubensmelder', 'dc_np_theryn_pilgerkundschafter', 'dc_np_theryn_pilgerschild', 'dc_b_feldaltar_138', 'dc_b_kettengebet_141'],
      ['dc_np_theryn_glockenbatterie', 'dc_np_theryn_sammelfeuer', 'dc_np_theryn_glaubenskette', 'dc_b_nachruckbefehl_124', 'dc_b_opfergabe_126', 'dc_b_sammelfahne_137'],
      ['dc_b_massfeuer_134', 'dc_b_ordnungsbatterie_120', 'dc_b_pflichtsalve_17', 'dc_b_sammelpunkt_111', 'dc_b_werkhof_115', 'dc_np_theryn_alle_sind_gerufen'],
      ['dc_b_werkbatterie_15', 'dc_np_theryn_wellenmoerser', 'dc_b_genossenschaftskette_11', 'dc_np_theryn_bannerstange', 'dc_np_theryn_eiferklinge', 'dc_np_theryn_gebet_vor_der_schlacht'],
      ['dc_b_pflichtpanzer_3', 'dc_b_balkenwagen_10', 'dc_b_werkspanzer_9', 'dc_np_theryn_glaubenszeichen', 'dc_b_breite_front_119', 'dc_b_genossenschaftslager_118'],
      ['dc_np_theryn_pilgerwagen', 'dc_b_weihegeschuetz_139', 'dc_b_wellenkeil_13', 'dc_b_glaubenssegen_140', 'dc_b_ritusnennung_117', 'dc_b_volkszorn_128'],
      ['dc_np_theryn_reliquienpanzer', 'dc_b_zweite_welle_5', 'dc_np_theryn_bannertraeger', 'dc_b_zentralratsplan_114', 'dc_np_theryn_welle_binden', 'dc_b_blutzeuge_122'],
      ['dc_np_theryn_seher_der_pflicht', 'dc_b_stosskolonne_6', 'dc_np_theryn_geweihte_linie', 'dc_np_theryn_sturm_der_glaeubigen', 'dc_b_blutbanner_136', 'dc_b_sturmglocke_127'],
      ['dc_b_bannerlaeufer_107', 'dc_b_masskommandant_110', 'dc_b_wellenbrecher_18', 'dc_b_sturmleitern_133', 'dc_np_theryn_gebetsband', 'dc_np_theryn_pflichtruf'],
      ['dc_np_theryn_vorbereitungsfeuer', 'dc_b_glaubenszeuge_108', 'dc_b_pflichtbrecher_12', 'dc_b_balkenschild_142', 'dc_b_glaubensbanner_113', 'dc_np_theryn_der_eine_schlag'],
      ['dc_np_theryn_sturmwagen', 'dc_b_eifererzug_109', 'dc_np_theryn_sturmfuehrer', 'dc_np_theryn_reliquie', 'dc_b_breites_aufgebot_143', 'dc_b_leises_nein_116'],
      ['dc_b_heilige_front_8', 'dc_b_massenschlag_19', 'dc_np_theryn_ruf_ueber_das_feld', 'dc_b_sturmangriff_144', 'dc_np_theryn_ruf_zum_aufgebot', 'dc_np_theryn_banner_der_pflicht'],
      ['dc_b_rituspanzer_14', 'dc_np_theryn_der_wagen_des_rufes', 'dc_np_theryn_hohe_priesterschaft', 'dc_b_letzter_ruf_130', 'dc_np_theryn_heilige_woge', 'dc_np_theryn_glaubensaufgebot']
    ],
    Vael: [
      ['dc_b_werkschutz_22', 'dc_b_schichttrupp_24', 'dc_b_depotwache_23', 'dc_b_kontingentlinie_26', 'dc_b_lagebild_149', 'dc_b_nachschubstoss_162', 'dc_b_kettentausch_164', 'dc_b_ersatzkette_174', 'dc_b_liefermarke_180', 'dc_b_auftragsring_154'],
      ['dc_np_vael_lieferkompanie', 'dc_np_vael_bodenhalter', 'dc_b_verbrauchsspaeher_147', 'dc_b_nuechterne_jacke_181', 'dc_b_werkalarme_167', 'dc_b_werkssiegel_176'],
      ['dc_b_dauerfeuer_37', 'dc_b_zielmesser_146', 'dc_np_vael_zielerfasser', 'dc_np_vael_munitionsschub', 'dc_np_vael_reparatur_im_feld', 'dc_np_vael_splitterhagel'],
      ['dc_b_serienpanzer_28', 'dc_np_vael_reparaturtrupp', 'dc_np_vael_werkschutzzug', 'dc_np_vael_werkspanzerung', 'dc_b_auftragsstempel_183', 'dc_b_bilanzrede_156'],
      ['dc_np_vael_verbrauchspruefer', 'dc_b_munitionskehle_39', 'dc_b_nachtlieferung_42', 'dc_b_dauerfeuerbefehl_170', 'dc_b_erzfall-bericht_159', 'dc_b_kaliberkiste_175'],
      ['dc_b_rohrpark_36', 'dc_np_vael_industrierohr', 'dc_np_vael_munitionsmoerser', 'dc_b_munitionsregen_163', 'dc_b_panzerplatte_serie_178', 'dc_b_preisdruck_168'],
      ['dc_b_ersatzwalze_31', 'dc_b_auftragskette_29', 'dc_np_vael_fabrikpanzer_serie_neun', 'dc_b_puppenstaat_158', 'dc_b_schichtplan_155', 'dc_b_sofortbestellung_165'],
      ['dc_np_vael_industriekette', 'dc_b_flaechenauftrag_40', 'dc_np_vael_walzenbatterie', 'dc_b_vertragsclip_182', 'dc_np_vael_auftragsbuch', 'dc_np_vael_ersatz_ab_lager'],
      ['dc_b_industriewalze_34', 'dc_b_quartalspanzer_32', 'dc_np_vael_materialkeil', 'dc_np_vael_ersatzrohr', 'dc_np_vael_schwere_munition', 'dc_np_vael_vertragsgewehr'],
      ['dc_b_depotlaeufer_148', 'dc_b_werkmeister_front_151', 'dc_np_vael_wirtschaftsspaeher', 'dc_b_dunkle_zeile_160', 'dc_np_vael_lieferschein_eingetroffen', 'dc_b_quartalsende_161'],
      ['dc_b_bilanzsoldaten_27', 'dc_b_lieferkordon_25', 'dc_np_vael_vertragssoldaten', 'dc_np_vael_feuerleitcomputer', 'dc_b_zieloptik_konzern_177', 'dc_np_vael_reaktivpanzer'],
      ['dc_np_vael_aktionaersgarde', 'dc_b_kaliberzeile_38', 'dc_b_werksbatterie_41', 'dc_np_vael_rollende_walze', 'dc_b_feuerleitung_153', 'dc_b_flaechensalve_166'],
      ['dc_np_vael_feuerwalzen_rohr', 'dc_b_konzernsekundant_150', 'dc_b_werkskeil_30', 'dc_b_kolonnenbruch_169', 'dc_b_munitionsgurt_endlos_179', 'dc_b_werksanzeige_157'],
      ['dc_np_vael_nachlieferungswagen', 'dc_b_schwere_lieferung_33', 'dc_np_vael_konzernstab', 'dc_np_vael_bezahlter_treffer', 'dc_np_vael_grosslieferung', 'dc_np_vael_munitionslager'],
      ['dc_np_vael_volltreffer_haubitze', 'dc_b_industrieschlag_145', 'dc_b_kriegsaktie_152', 'dc_np_vael_ruestungswerk', 'dc_b_materialersatz_173', 'dc_b_nachlieferung_171'],
      ['dc_b_volltreffer_35', 'dc_np_vael_kriegsaktie_panzer', 'dc_np_vael_konzernfaust', 'dc_b_feuerwalze_172', 'dc_np_vael_industrielle_walze', 'dc_np_vael_kriegsboerse']
    ],
    Vesper: [
      ['dc_b_frontwache_841', 'dc_b_spielkorps_zug_842', 'dc_np_vesper_scheinkompanie', 'dc_b_grenzspieler_844', 'dc_np_vesper_ueberwachungsposten', 'dc_np_vesper_enttarnung', 'dc_b_aktenbefehl_887', 'dc_b_falschmarke_897', 'dc_b_schwarzes_siegel_891', 'dc_b_archive_871'],
      ['dc_b_siegelposten_843', 'dc_np_vesper_hinterhaltszug_velis', 'dc_np_vesper_unsichtbare_wache', 'dc_b_gesetzte_lage_879', 'dc_b_oliv_halt_890', 'dc_b_stille_quote_884'],
      ['dc_np_vesper_scheinfeuerstellung', 'dc_b_aktenleser_863', 'dc_b_stillrain_laeufer_866', 'dc_b_versorgungsnacht_889', 'dc_np_vesper_schalldaempfer', 'dc_np_vesper_schattenoperation'],
      ['dc_np_vesper_attrappenwagen', 'dc_b_aemterlande_geschuetz_858', 'dc_np_vesper_systemmoerser', 'dc_b_doppelrede_885', 'dc_b_gegenzug_880', 'dc_b_kein_herr_888'],
      ['dc_np_vesper_systemtreue_linie', 'dc_b_gegenlage_melder_864', 'dc_b_aktenwagen_847', 'dc_b_lesegeraet_894', 'dc_b_marktvel_876', 'dc_b_siegelwerk_877'],
      ['dc_np_vesper_schattenmelder', 'dc_b_falschfeuer_856', 'dc_b_grenzfeuer_859', 'dc_b_stillkragen_895', 'dc_b_stumpfmantel_893', 'dc_b_velis_front_870'],
      ['dc_b_siegelrohr_855', 'dc_b_stumpfrohr_861', 'dc_b_archive_keil_851', 'dc_np_vesper_falsche_meldung', 'dc_np_vesper_falsche_papiere', 'dc_np_vesper_systemausweis'],
      ['dc_b_lagepanzer_850', 'dc_b_olivsiegel_wagen_849', 'dc_b_scheinkeil_848', 'dc_np_vesper_verdeckter_rabatt', 'dc_b_fallakte_900', 'dc_b_grenzsiegel_898'],
      ['dc_np_vesper_taeuschungspanzer', 'dc_b_leerschuss_862', 'dc_np_vesper_abriegelungsbatterie', 'dc_b_hinterraum_878', 'dc_b_siegelstadt_872', 'dc_np_vesper_gefuetterter_koeder'],
      ['dc_np_vesper_schattenkeil', 'dc_np_vesper_desinformanten', 'dc_b_doppelversion_865', 'dc_np_vesper_systemzugriff', 'dc_np_vesper_tarnanzug_velis', 'dc_b_aktenmappe_892'],
      ['dc_b_siegelmeister_869', 'dc_b_doppelrede_linie_845', 'dc_b_stillheim_wache_846', 'dc_np_vesper_zug_im_spiel', 'dc_b_vel_stempel_896', 'dc_b_zwei_lagen_886'],
      ['dc_np_vesper_abriegelungstrupp', 'dc_np_vesper_doppelagent', 'dc_b_zwei_versionen_852', 'dc_np_vesper_doppeltes_spiel', 'dc_np_vesper_hinterhaltsmesser', 'dc_np_vesper_raum_schliessen'],
      ['dc_b_abriegelbatterie_857', 'dc_np_vesper_riegelfeuer', 'dc_b_abriegelwagen_853', 'dc_np_vesper_stoersender', 'dc_b_aemterlande_874', 'dc_b_stillheim_873'],
      ['dc_b_ivo_vel_867', 'dc_b_nila_still_868', 'dc_np_vesper_riegelwagen', 'dc_b_abriegeln_883', 'dc_b_scheinschwerpunkt_882', 'dc_np_vesper_systemarchiv'],
      ['dc_b_velis_batterie_860', 'dc_np_vesper_operationsleitung_vesper', 'dc_np_vesper_systemantwort', 'dc_np_vesper_desinformationsnetz', 'dc_b_falsche_akte_881', 'dc_b_lagezeichen_899'],
      ['dc_b_scheinschwerpunkt_keil_854', 'dc_np_vesper_velis_kolonne', 'dc_np_vesper_spielmeister', 'dc_np_vesper_der_grosse_bluff', 'dc_b_lagebrett_875', 'dc_np_vesper_das_spiel_des_systems']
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
  /** Freischaltplan einer Nation (PLANS für alle 16 Nationen, sonst Vorlage). */
  function plan(catalog, nation) {
    return PLANS[nation] ? PLANS[nation].map(function (l) { return l.slice(); }) : planFor(catalog, nation);
  }
  /** Alle Karten bis einschließlich Rang r. */
  function unlockedUpTo(catalog, nation, r) {
    var p = plan(catalog, nation), out = [];
    for (var i = 0; i <= Math.min(r, MAX_RANK); i++) out = out.concat(p[i]);
    return out;
  }
  var autoCopyCap = DECK.maxCopies;
  function copyLimit(c) {
    var lim = root.DC_deckCopyLimit ? root.DC_deckCopyLimit(c) : ({ gold: 1, silver: 2 }[rarity(c)] || 4);
    return Math.min(lim, DECK.maxCopies);
  }
  /** Kopienlimit des Auto-Decks (kann strenger sein als die Deckregel). */
  function autoCopyLimit(c) { return Math.min(copyLimit(c), autoCopyCap); }
  /** Deckgröße je Rang: 20 als Fähnrich, +2 je 3 Ränge, höchstens 30. */
  function deckSize(rank) { return Math.min(30, 20 + 2 * Math.floor(rank / 3)); }

  /**
   * Kartenwert für das Auto-Deck (t402, 0.728): Einheiten nach Kampfwerten je Kosten, Nicht-Einheiten nach
   * Grundwert; Silber und Gold erhalten einen Seltenheitsbonus. Höher = besser.
   */
  function deckValue(c) {
    var rar = RAR[rarity(c)] || 0;
    var ap = Number(c.ap) || 0;
    if (c.typ === 'Einheit') return ((Number(c.atk) || 0) + (Number(c.def) || 0)) / (ap + 1) + rar * 0.35;
    return 1.6 + rar * 0.3 - ap * 0.08;
  }
  function pool0(ids, byId) { var seen = {}, n = 0; ids.forEach(function (id) { if (byId[id] && !seen[id]) { seen[id] = 1; n++; } }); return n; }
  function byValue(a, b) { return (deckValue(b) - deckValue(a)) || String(a.id).localeCompare(String(b.id)); }
  /** Anteil Silber/Gold im Auto-Deck, sobald solche Karten freigeschaltet sind. */
  var AUTO_MAX_COPIES = 1;
  var AUTO_SHARE = { silver: 0.10, gold: 0.05 };

  /**
   * Ausgewogenes Deck aus dem Bestand (t402, 0.728): Typ-Mischung nach DECK.mix, innerhalb eines Typs die
   * stärksten Karten zuerst (Kartenwert), beste Karten bis zum Kopienlimit (als Fähnrich Bronze bis 3,
   * danach höchstens 1 Kopie je Karte, damit das Deck breiter wird).
   * Freigeschaltete Silber- und Goldkarten bekommen feste Plätze (AUTO_SHARE), damit sie nicht von billigen
   * Bronze-Karten verdrängt werden. Mindestens ein Drittel des Decks kostet höchstens 2 AP (Kurve).
   * Vorher (bis 0.726): günstigste Karten zuerst, dadurch auf allen Rängen nur Bronze.
   * @returns {string[]}
   */
  /**
   * t404 (0.730): Fähnrich-Auto-Deck einzelner Nationen. Das allgemeine Auto-Deck wählt nach Kampfwert und
   * Typ-Mischung und nahm dabei schwache Heil-/Bedingungskarten, während stärkere Karten des Startbestands
   * liegen blieben (Rothain, Karsk, Namar, Averon, Vael, Theryn, Ossaria). Nur der Startbestand (10 Karten),
   * nur wenn alle Karten zum Startbestand der Nation gehören. Kopien bis 3 wie bisher als Fähnrich.
   */
  var START_AUTO = {
    Rothain: ['dc_b_kronwache_602', 'dc_np_rothain_kolonne_flussrot', 'dc_b_schwurzug_601', 'dc_b_abloesungskette_604', 'dc_b_kronreiter_620', 'dc_np_rothain_frische_kraefte', 'dc_b_notdepot_643', 'dc_b_depot_erbe_628', 'dc_b_kronplakette_652'],
    Karsk: ['dc_b_masstrupp_362', 'dc_np_karsk_filtergrenadiere', 'dc_b_keilspitze_364', 'dc_np_karsk_optimierter_stosstrupp', 'dc_b_kunstauge_380', 'dc_b_durchbruch_401', 'dc_np_karsk_kampfimplantat'],
    Namar: ['dc_b_entsatzposten_483', 'dc_b_entsatztrupp_482', 'dc_b_kaiwache_481', 'dc_b_hafenposten_484', 'dc_b_restzaehler_506', 'dc_b_anteil_lassen_527', 'dc_b_kaikiste_531', 'dc_b_bahnstadt_lager_518'],
    Averon: ['dc_b_knotenwache_781', 'dc_b_reservisten_zug_782', 'dc_np_averon_buergerwehr_averon', 'dc_np_averon_eigeninitiative_zug', 'dc_b_quellenlaeufer_806', 'dc_b_stille_woche_824', 'dc_b_netzlampe_837'],
    Vael: ['dc_b_werkschutz_22', 'dc_b_schichttrupp_24', 'dc_b_depotwache_23', 'dc_b_kontingentlinie_26', 'dc_b_lagebild_149', 'dc_b_liefermarke_180', 'dc_b_kettentausch_164'],
    Orthea: ['dc_b_messau_fuss_422', 'dc_np_orthea_messkette_alpha', 'dc_np_orthea_probentraeger', 'dc_b_fachlauf_425', 'dc_b_trotzmelder_446', 'dc_b_quelle_nennen_466', 'dc_b_messgeraet_471', 'dc_b_messau_bank_456'],
    Theryn: ['dc_b_erste_welle_2', 'dc_b_pflichtzug_1', 'dc_np_theryn_nachfolgende_welle', 'dc_b_wellenmelder_20', 'dc_b_marschbefehl_121', 'dc_b_feldzeichen_135', 'dc_b_feldprediger_112'],
    Ossaria: ['dc_np_ossaria_namenstraeger', 'dc_b_totenwache_86', 'dc_np_ossaria_erbzug_der_toten', 'dc_np_ossaria_grabwacht', 'dc_b_namensblick_266', 'dc_np_ossaria_verlust_wird_deckung', 'dc_np_ossaria_namensplatte', 'dc_b_bergungspunkt_276']
  };
  var START_AUTO_COPIES = {
    Rothain: { dc_b_abloesungskette_604: 2, dc_b_kronreiter_620: 1, dc_np_rothain_frische_kraefte: 2, dc_b_notdepot_643: 2, dc_b_kronplakette_652: 1 },
    Karsk: { dc_b_kunstauge_380: 3, dc_b_durchbruch_401: 3, dc_np_karsk_kampfimplantat: 2 },
    Namar: { dc_b_hafenposten_484: 1, dc_b_restzaehler_506: 1, dc_b_kaikiste_531: 3 },
    Averon: { dc_np_averon_buergerwehr_averon: 3, dc_np_averon_eigeninitiative_zug: 3, dc_b_quellenlaeufer_806: 3, dc_b_netzlampe_837: 2 },
    Vael: { dc_b_kontingentlinie_26: 3, dc_b_lagebild_149: 2 },
    Orthea: { dc_np_orthea_messkette_alpha: 2, dc_b_fachlauf_425: 3, dc_b_trotzmelder_446: 2, dc_b_quelle_nennen_466: 2, dc_b_messgeraet_471: 2 },
    Ossaria: { dc_np_ossaria_namenstraeger: 2, dc_np_ossaria_grabwacht: 2, dc_b_namensblick_266: 1 }
  };
  function startAutoDeck(catalog, ids, size) {
    var byId = byIdMap(catalog), nation = null;
    var uniq = ids.filter(function (id, i) { return ids.indexOf(id) === i && byId[id]; });
    if (uniq.length !== START_CARDS || size !== deckSize(0)) return null;
    nation = byId[uniq[0]].nation;
    var list = START_AUTO[nation];
    if (!list || !uniq.every(function (id) { return byId[id].nation === nation; })) return null;
    var deck = [], copies = START_AUTO_COPIES[nation] || {};
    list.forEach(function (id) {
      if (uniq.indexOf(id) < 0) return;
      var n = copies[id] || 3;
      for (var k = 0; k < n && deck.length < size; k++) deck.push(id);
    });
    return deck.length === size ? deck : null;
  }

  function autoDeck(catalog, ids, size) {
    var fixed = startAutoDeck(catalog, ids, size);
    if (fixed) return fixed;
    var byId = byIdMap(catalog);
    // Fähnrich (nur die 10 Startkarten): bis zu 3 Kopien; danach höchstens 2, damit einzelne starke Karten
    // das Deck nicht dominieren.
    autoCopyCap = ids.length <= START_CARDS ? DECK.maxCopies : AUTO_MAX_COPIES;
    // Reicht der Bestand mit dieser Kopienzahl nicht für die Deckgröße (Oberfähnrich: 16 Karten, Deck 20),
    // sind mehr Kopien erlaubt, bis zu den Deckregeln.
    while (autoCopyCap < DECK.maxCopies && pool0(ids, byId) * autoCopyCap < size) autoCopyCap++;
    var pool = ids.map(function (id) { return byId[id]; }).filter(Boolean).sort(byValue);
    var deck = [], cnt = {};
    function add(c) { cnt[c.id] = (cnt[c.id] || 0) + 1; deck.push(c.id); }
    function copiesOf(c) {
      var nm = String(c.name || c.id).trim().toLowerCase(), n = 0;
      deck.forEach(function (id) { var o = byId[id]; if (id === c.id || (o && String(o.name || o.id).trim().toLowerCase() === nm)) n++; });
      return n;
    }
    function canTake(c) { return copiesOf(c) < autoCopyLimit(c); }
    /** Beste Karten der Liste auffüllen: je Karte bis zum Limit, dann die nächste. */
    function fillBest(list, want) {
      var added = 0;
      for (var i = 0; i < list.length && added < want && deck.length < size; i++) {
        while (added < want && deck.length < size && canTake(list[i])) { add(list[i]); added++; }
      }
      return added;
    }
    function typeCount(t) { return deck.filter(function (id) { return byId[id].typ === t; }).length; }
    // 1) Silber/Gold-Plätze, verteilt nach Typ-Mischung
    ['gold', 'silver'].forEach(function (rar) {
      var avail = pool.filter(function (c) { return rarity(c) === rar; });
      if (!avail.length) return;
      var want = Math.max(1, Math.round(size * AUTO_SHARE[rar]));
      TYPES.forEach(function (t) {
        var list = avail.filter(function (c) { return c.typ === t; });
        if (list.length) fillBest(list, Math.round(want * DECK.mix[t]));
      });
      var have = deck.filter(function (id) { return rarity(byId[id]) === rar; }).length;
      if (have < want) fillBest(avail, want - have);
    });
    // 2) Typ-Mischung mit den stärksten übrigen Karten; Silber/Gold nur bis zu ihrem Anteil, Rest Bronze
    var rest = pool.filter(function (c) { return rarity(c) === 'bronze'; });
    if (!rest.length) rest = pool;
    TYPES.forEach(function (t) {
      var want = Math.round(size * DECK.mix[t]) - typeCount(t);
      if (want > 0) fillBest(rest.filter(function (c) { return c.typ === t; }), want);
    });
    fillBest(rest, size - deck.length);
    fillBest(pool, size - deck.length);
    // 3) Kurve: mindestens ein Drittel kostet höchstens 2 AP
    var cheap = function () { return deck.filter(function (id) { return (Number(byId[id].ap) || 0) <= 2; }).length; };
    var need = Math.ceil(size / 3), guard = 0;
    while (cheap() < need && guard++ < size) {
      var worst = -1;
      deck.forEach(function (id, i) {
        var c = byId[id];
        if ((Number(c.ap) || 0) <= 2) return;
        if (worst < 0 || deckValue(c) < deckValue(byId[deck[worst]])) worst = i;
      });
      if (worst < 0) break;
      var out = byId[deck[worst]];
      deck.splice(worst, 1); cnt[out.id]--;
      var repl = pool.filter(function (c) { return (Number(c.ap) || 0) <= 2 && c.typ === out.typ && canTake(c); })[0] ||
        pool.filter(function (c) { return (Number(c.ap) || 0) <= 2 && canTake(c); })[0];
      if (!repl) { add(out); break; }
      add(repl);
    }
    // 1b) Aufklärung: ist ein Aufklärer freigeschaltet, kommt er ins Deck (Startbestände haben genau einen).
    var scouts = pool.filter(function (c) { return c.typ === 'Einheit' && /Aufkl/.test(String(c.klasse || '')); });
    if (scouts.length && !deck.some(function (id) { return byId[id].typ === 'Einheit' && /Aufkl/.test(String(byId[id].klasse || '')); })) {
      var units = deck.map(function (id, i) { return i; }).filter(function (i) { return byId[deck[i]].typ === 'Einheit' && rarity(byId[deck[i]]) === 'bronze'; });
      if (units.length && canTake(scouts[0])) {
        var wi = units.sort(function (a, b) { return deckValue(byId[deck[a]]) - deckValue(byId[deck[b]]); })[0];
        cnt[deck[wi]]--; deck.splice(wi, 1); add(scouts[0]);
      }
    }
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
  /**
   * t405 (0.730): Schwierigkeit der Nation in der Kampagne nach Kriegsführung und Fähigkeitskomplexität,
   * nicht nach Deckstärke. 1 Einstieg = direkte Front, Sturm, Panzerung; 2 Mittel = kombinierte Doktrin;
   * 3 Anspruchsvoll = Timing, Flanken, Zermürbung und Spezialmechaniken.
   */
  var DIFFICULTY_LABEL = { 1: 'Einstieg', 2: 'Mittel', 3: 'Anspruchsvoll' };
  var NATION_DIFFICULTY = {
    Karsk: { difficulty: 1, hint: 'Direkte Front und Körper als Waffe' },
    Namar: { difficulty: 1, hint: 'Vormarsch mit Nachschub und Entsatz' },
    Dargan: { difficulty: 1, hint: 'Zielangriff und Abschluss' },
    Vael: { difficulty: 1, hint: 'Feuerwalze und Nachlieferung' },
    Eldran: { difficulty: 1, hint: 'Auffangen und Gegenstoß' },
    Steinmark: { difficulty: 2, hint: 'Feuerplan und Normverband' },
    Caldris: { difficulty: 2, hint: 'Schild, Akte und Etappensicherung' },
    Theryn: { difficulty: 2, hint: 'Wellen und Pflichtglaube' },
    Averon: { difficulty: 2, hint: 'Aufklärungsschlag und Auswertung' },
    Vesper: { difficulty: 2, hint: 'Scheinschwerpunkt und Abriegeln' },
    Rothain: { difficulty: 3, hint: 'Ablösung, Schwur und Last' },
    Lyr: { difficulty: 3, hint: 'Lauer und verteilte Stellung' },
    Merovan: { difficulty: 3, hint: 'Verlegung, Nachschub und Ausharren' },
    Orthea: { difficulty: 3, hint: 'Messung, Punktfeuer und Lokalisierung' },
    Sahr: { difficulty: 3, hint: 'Fließen, Umgehen und Flanken' },
    Ossaria: { difficulty: 3, hint: 'Abnutzung und Erinnerung als Schutz' }
  };
  function nationDifficulty(nation) {
    var d = NATION_DIFFICULTY[nation];
    if (!d) return null;
    return { nation: nation, difficulty: d.difficulty, label: DIFFICULTY_LABEL[d.difficulty], hint: d.hint };
  }

  /** Gegnerstärke nach Rang: Fähnrich bis Tier 2, ab Major bis Tier 4, ab Generalmajor voll. */
  function tierCap(rank) { return rank < 3 ? 2 : rank < 6 ? 3 : rank < 10 ? 4 : 5; }
  /**
   * Gegnerdeck-Seltenheit nach Kampagnen-Rang (t402, 0.728): Anteil Silber und Gold im Gegnerdeck.
   * Niedrige Ränge (Bronze-Bestand) treffen überwiegend auf Bronze, mittlere auf Bronze + Silber,
   * hohe Ränge auf den vollen Pool inklusive Gold (bisheriges Verhalten).
   */
  /* Zusätzliche Abschwächung der Gegnerdecks je Spielernation und Rang (t402). */
  var NATION_EASE = { Rothain: [0.30], Orthea: [0.45], Eldran: [-0.08], Steinmark: [-0.04] };
  var ENEMY_RARITY = [
    {silver: 0, gold: 0, downgrade: 0.72}, // 0 Fähnrich
    {silver: 0, gold: 0, downgrade: 0.55}, // 1 Oberfähnrich
    {silver: 0.08, gold: 0, downgrade: 0.4}, // 2 Leutnant
    {silver: 0.12, gold: 0, downgrade: 0.4}, // 3 Oberleutnant
    {silver: 0.16, gold: 0, downgrade: 0.38}, // 4 Hauptmann
    {silver: 0.2, gold: 0, downgrade: 0.32}, // 5 Stabshauptmann
    {silver: 0.25, gold: 0, downgrade: 0.24}, // 6 Major
    {silver: 0.25, gold: 0.03, downgrade: 0.18}, // 7 Oberstleutnant
    {silver: 0.28, gold: 0.05, downgrade: 0.12}, // 8 Oberst
    {silver: 0.28, gold: 0.06, downgrade: 0.08}, // 9 Brigadegeneral
    {silver: 0.28, gold: 0.08, downgrade: 0.04}, // 10 Generalmajor
    {silver: 0.28, gold: 0.09, downgrade: 0}, // 11 Generalleutnant
    {silver: 1, gold: 1, downgrade: 0}, // 12 General
    {silver: 1, gold: 1, downgrade: 0}, // 13 Generaloberst
    {silver: 1, gold: 1, downgrade: 0}, // 14 Feldmarschall
    {silver: 1, gold: 1, downgrade: 0}, // 15 Generalfeldmarschall
  ];
  function enemyRarity(rank) { return ENEMY_RARITY[Math.max(0, Math.min(MAX_RANK, rank | 0))]; }
  /**
   * Gegnerdecks eines Kampagnenlaufs an den Rang anpassen: zuerst wird ein rangabhängiger Anteil der
   * stärksten Gegnerkarten durch schwächere Bronze derselben Gegnernation ersetzt (downgrade), danach werden
   * Silber-/Goldkarten über dem erlaubten Anteil durch Bronze (bzw. Silber, wenn Bronze fehlt) ersetzt,
   * möglichst gleichen Typs. Nur die Seltenheit zu senken reichte nicht: billige, effiziente Bronze machte
   * die Gegner eher stärker. Deckgröße und Kopienlimits (auch namensgleich) bleiben erhalten.
   */
  function scaleEnemyDecks(catalog, run, rank, nation) {
    var lim = enemyRarity(rank);
    var extra = (NATION_EASE[nation] || [])[Math.max(0, Math.min(MAX_RANK, rank | 0))] || 0;
    if (extra > 0) lim = Object.assign({}, lim, { downgrade: Math.min(0.9, (lim.downgrade || 0) + extra) });
    if (extra < 0) lim = Object.assign({}, lim, { downgrade: Math.max(0, (lim.downgrade || 0) + extra), upgrade: (lim.upgrade || 0) + (-extra) });
    if (!run || !Array.isArray(run.nodes) || (lim.silver >= 1 && lim.gold >= 1 && !(lim.downgrade > 0) && !(lim.upgrade > 0))) return run;
    var byId = byIdMap(catalog);
    var nm = function (c) { return String((c && c.name) || (c && c.id) || '').trim().toLowerCase(); };
    var weakness = function (c) {
      if (c.typ === 'Einheit') return (Number(c.atk) || 0) + (Number(c.def) || 0) - 0.5 * (Number(c.ap) || 0);
      return 2.5 - 0.3 * (Number(c.ap) || 0);
    };
    run.nodes.forEach(function (node) {
      if (!node.enemy || !Array.isArray(node.enemy.cards)) return;
      var deck = node.enemy.cards;
      var size = deck.length;
      var allow = { silver: Math.floor(size * lim.silver + 1e-9), gold: Math.floor(size * lim.gold + 1e-9) };
      var pool = nationCards(catalog, node.enemy.nation).slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
      // Ersatz: schwächere Bronze zuerst (Kampfwert, günstige Karten), damit das Gegnerdeck nicht durch billige,
      // effiziente Bronze sogar stärker wird; Gleichstand über die ID.
      pool.sort(function (a, b) { return (weakness(a) - weakness(b)) || String(a.id).localeCompare(String(b.id)); });
      var fits = function (c) {
        var nId = 0, nName = 0;
        deck.forEach(function (id) { if (id === c.id) nId++; var o = byId[id]; if (o && nm(o) === nm(c)) nName++; });
        var l = root.DC_deckCopyLimit ? root.DC_deckCopyLimit(c) : ({ gold: 1, silver: 2 }[rarity(c)] || 4);
        return nId < l && nName < l;
      };
      var pick = function (typ, rars) {
        for (var a = 0; a < rars.length; a++) {
          var same = pool.filter(function (c) { return rarity(c) === rars[a] && c.typ === typ && fits(c); });
          if (same.length) return same[0];
          var any = pool.filter(function (c) { return rarity(c) === rars[a] && fits(c); });
          if (any.length) return any[0];
        }
        return null;
      };
      var downgrade = lim.downgrade || 0;
      if (downgrade > 0) {
        // stärkste verbliebene Karten des Gegnerdecks durch schwächere Bronze ersetzen
        var order = deck.map(function (id, k) { return k; }).filter(function (k) { return byId[deck[k]]; })
          .sort(function (a, b) { return (weakness(byId[deck[b]]) - weakness(byId[deck[a]])) || a - b; });
        var nDown = Math.round(size * downgrade);
        for (var q = 0; q < nDown && q < order.length; q++) {
          var kk = order[q], oldc = byId[deck[kk]];
          deck[kk] = '__removed__';
          var rp = pool.filter(function (c) { return rarity(c) === 'bronze' && c.typ === oldc.typ && fits(c) && weakness(c) < weakness(oldc); })[0] ||
            pool.filter(function (c) { return rarity(c) === 'bronze' && fits(c) && weakness(c) < weakness(oldc); })[0];
          deck[kk] = rp ? rp.id : oldc.id;
        }
      }
      var upgrade = lim.upgrade || 0;
      if (upgrade > 0) {
        var strong = pool.slice().sort(function (a, b) { return (weakness(b) - weakness(a)) || String(a.id).localeCompare(String(b.id)); });
        var allowedRar = function (c) {
          var rr = rarity(c);
          if (rr === 'gold') return deck.filter(function (id) { return byId[id] && rarity(byId[id]) === 'gold'; }).length < allow.gold;
          if (rr === 'silver') return deck.filter(function (id) { return byId[id] && rarity(byId[id]) === 'silver'; }).length < allow.silver;
          return true;
        };
        var orderW = deck.map(function (id, k) { return k; }).filter(function (k) { return byId[deck[k]]; })
          .sort(function (a, b) { return (weakness(byId[deck[a]]) - weakness(byId[deck[b]])) || a - b; });
        var nUp = Math.round(size * upgrade);
        for (var u = 0; u < nUp && u < orderW.length; u++) {
          var ku = orderW[u], oldU = byId[deck[ku]];
          deck[ku] = '__removed__';
          var best = strong.filter(function (c) { return fits(c) && allowedRar(c) && weakness(c) > weakness(oldU); })[0];
          deck[ku] = best ? best.id : oldU.id;
        }
      }
      var trim = lim.trim || 0;
      if (trim > 0) {
        var keep = Math.max(15, size - Math.round(size * trim));
        while (deck.length > keep) {
          var bi = -1;
          for (var t2 = 0; t2 < deck.length; t2++) if (byId[deck[t2]] && (bi < 0 || weakness(byId[deck[t2]]) > weakness(byId[deck[bi]]))) bi = t2;
          if (bi < 0) break;
          deck.splice(bi, 1);
        }
      }
      ['gold', 'silver'].forEach(function (rar) {
        var idx = [];
        deck.forEach(function (id, k) { if (byId[id] && rarity(byId[id]) === rar) idx.push(k); });
        var extra = idx.length - allow[rar];
        for (var e = 0; e < extra; e++) {
          var k = idx[idx.length - 1 - e];
          var old = byId[deck[k]];
          deck[k] = '__removed__';
          var rep = rar === 'gold' && allow.silver > deck.filter(function (id) { return byId[id] && rarity(byId[id]) === 'silver'; }).length
            ? pick(old.typ, ['silver', 'bronze']) : pick(old.typ, ['bronze', 'silver']);
          if (rep) deck[k] = rep.id; else deck[k] = old.id;
        }
      });
    });
    return run;
  }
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
    scaleEnemyDecks(catalog, run, st.rank, st.nation);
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

  /**
   * t400 (K2): Neue Freischaltpläne. Ein älterer Stand behält seine bereits freien Karten und bekommt alle Karten
   * nachgetragen, die der neue Plan bis zum erreichten Rang vorsieht (Bestand dadurch nie kleiner). Offene
   * Booster-Angebote werden auf Karten begrenzt, die nach dem neuen Plan noch nicht frei sind.
   */
  function migratePlan(st, nation) {
    if (!st || !Array.isArray(st.unlocked) || !PLANS[nation]) return false;
    var want = unlockedUpTo(null, nation, st.rank | 0), changed = false;
    want.forEach(function (id) { if (st.unlocked.indexOf(id) < 0) { st.unlocked.push(id); changed = true; } });
    if (Array.isArray(st.booster)) {
      var b = st.booster.filter(function (id) { return st.unlocked.indexOf(id) < 0; });
      if (b.length !== st.booster.length) { st.booster = b.length ? b : null; changed = true; }
    }
    return changed;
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
      migratePlan(st, n);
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
    ENEMY_RARITY: ENEMY_RARITY, enemyRarity: enemyRarity, scaleEnemyDecks: scaleEnemyDecks,
    emptyProfile: emptyProfile, NATION_DIFFICULTY: NATION_DIFFICULTY, nationDifficulty: nationDifficulty, begin: begin, state: state, rankOf: rankOf, isFree: isFree, tierCap: tierCap, deckFor: deckFor,
    startCampaign: startCampaign, recordResult: recordResult, chooseBooster: chooseBooster, closeRun: closeRun, abandon: abandon,
    setDeck: setDeck, bestRank: bestRank, territoryStatus: territoryStatus, canAttack: canAttack, attackable: attackable,
    targetOf: targetOf, setTarget: setTarget, territoryInfo: territoryInfo, migrateTerritories: migrateTerritories,
    provinceOrder: provinceOrder, fightNodes: fightNodes, ensureRunProvinces: ensureRunProvinces, nodeProvince: nodeProvince, provincesTaken: provincesTaken, campaignMap: campaignMap, load: load, save: save, migrateLegacy: migrateLegacy, userRankId: userRankId
  };
})(typeof window !== 'undefined' ? window : this);
