/**
 * Audiokatalog: welche Stücke und SFX auf welchem Schirm laufen.
 * Keine Spiellogik; die Wiedergabe liegt in der UI.
 */
(function (global) {
  'use strict';

  var A = 'assets/audio/';
  function wav(rel) { return A + encodeURI(rel); }
  var TITLE = { id: 'title', src: wav('menue/Division Command (Remastered).wav'), title: 'Division Command' };
  var SETUP = { id: 'setup', src: wav('menue/Parade Drill (Remastered).wav'), title: 'Parade Drill' };
  var MENU = [
    TITLE,
    SETUP,
    { id: 'cadence', src: wav('menue/Regimental Cadence (Remastered).wav'), title: 'Regimental Cadence' },
    { id: 'last-charge', src: wav('menue/The Last Charge (Remastered).wav'), title: 'The Last Charge' }
  ];
  var BATTLE = [
    { id: 'airforce', src: wav('kampf/Airforce (Remastered).wav'), title: 'Airforce' },
    { id: 'artillery', src: wav('kampf/Artillery (Remastered).wav'), title: 'Artillery' },
    { id: 'business', src: wav('kampf/Business As Usual (Remastered).wav'), title: 'Business As Usual' },
    { id: 'chemicals', src: wav('kampf/Chemicals (Remastered).wav'), title: 'Chemicals' },
    { id: 'contested', src: wav('kampf/Contested Grounds (Remastered).wav'), title: 'Contested Grounds' },
    { id: 'decisions', src: wav('kampf/Decisions (Remastered).wav'), title: 'Decisions' },
    { id: 'enemy-lines', src: wav('kampf/Enemy Lines (Remastered).wav'), title: 'Enemy Lines' },
    { id: 'inside-out', src: wav('kampf/Inside Out (Remastered).wav'), title: 'Inside Out' },
    { id: 'over-the-hill', src: wav('kampf/Over the Hill (Remastered).wav'), title: 'Over the Hill' },
    { id: 'requiem', src: wav('kampf/Requiem of the Fallen (Remastered).wav'), title: 'Requiem of the Fallen' },
    { id: 'winter', src: wav('kampf/Winter March (Remastered).wav'), title: 'Winter March' }
  ];
  var TABLE = BATTLE;

  var SFX = [
    { id: 'attack', src: 'assets/sfx/attack.mp3', ogg: 'assets/sfx/ogg/attack.ogg' },
    { id: 'attack-artillerie', src: 'assets/sfx/attack-artillerie.mp3', ogg: 'assets/sfx/ogg/attack-artillerie.ogg' },
    { id: 'attack-artillerie-02', src: 'assets/sfx/attack-artillerie-02.mp3', ogg: 'assets/sfx/ogg/attack-artillerie-02.ogg' },
    { id: 'attack-artillerie-03', src: 'assets/sfx/attack-artillerie-03.mp3', ogg: 'assets/sfx/ogg/attack-artillerie-03.ogg' },
    { id: 'attack-aufklaerung-01', src: 'assets/sfx/attack-aufklaerung-01.mp3', ogg: 'assets/sfx/ogg/attack-aufklaerung-01.ogg' },
    { id: 'attack-aufklaerung-02', src: 'assets/sfx/attack-aufklaerung-02.mp3', ogg: 'assets/sfx/ogg/attack-aufklaerung-02.ogg' },
    { id: 'attack-aufklaerung-03', src: 'assets/sfx/attack-aufklaerung-03.mp3', ogg: 'assets/sfx/ogg/attack-aufklaerung-03.ogg' },
    { id: 'attack-elite-layer-01', src: 'assets/sfx/attack-elite-layer-01.mp3', ogg: 'assets/sfx/ogg/attack-elite-layer-01.ogg' },
    { id: 'attack-elite-layer-02', src: 'assets/sfx/attack-elite-layer-02.mp3', ogg: 'assets/sfx/ogg/attack-elite-layer-02.ogg' },
    { id: 'attack-elite-layer-03', src: 'assets/sfx/attack-elite-layer-03.mp3', ogg: 'assets/sfx/ogg/attack-elite-layer-03.ogg' },
    { id: 'attack-fahrzeug', src: 'assets/sfx/attack-fahrzeug.mp3', ogg: 'assets/sfx/ogg/attack-fahrzeug.ogg' },
    { id: 'attack-infanterie', src: 'assets/sfx/attack-infanterie.mp3', ogg: 'assets/sfx/ogg/attack-infanterie.ogg' },
    { id: 'attack-infanterie-02', src: 'assets/sfx/attack-infanterie-02.mp3', ogg: 'assets/sfx/ogg/attack-infanterie-02.ogg' },
    { id: 'attack-infanterie-03', src: 'assets/sfx/attack-infanterie-03.mp3', ogg: 'assets/sfx/ogg/attack-infanterie-03.ogg' },
    { id: 'attack-infanterie-04', src: 'assets/sfx/attack-infanterie-04.mp3', ogg: 'assets/sfx/ogg/attack-infanterie-04.ogg' },
    { id: 'attack-luft', src: 'assets/sfx/attack-luft.mp3', ogg: 'assets/sfx/ogg/attack-luft.ogg' },
    { id: 'attack-panzer', src: 'assets/sfx/attack-panzer.mp3', ogg: 'assets/sfx/ogg/attack-panzer.ogg' },
    { id: 'attack-panzer-02', src: 'assets/sfx/attack-panzer-02.mp3', ogg: 'assets/sfx/ogg/attack-panzer-02.ogg' },
    { id: 'attack-panzer-03', src: 'assets/sfx/attack-panzer-03.mp3', ogg: 'assets/sfx/ogg/attack-panzer-03.ogg' },
    { id: 'card-play', src: 'assets/sfx/card-play.mp3', ogg: 'assets/sfx/ogg/card-play.ogg' },
    { id: 'cast-einsatz-01', src: 'assets/sfx/cast-einsatz-01.mp3', ogg: 'assets/sfx/ogg/cast-einsatz-01.ogg' },
    { id: 'cast-einsatz-02', src: 'assets/sfx/cast-einsatz-02.mp3', ogg: 'assets/sfx/ogg/cast-einsatz-02.ogg' },
    { id: 'coin', src: 'assets/sfx/coin.mp3', ogg: 'assets/sfx/ogg/coin.ogg' },
    { id: 'death-artillerie-01', src: 'assets/sfx/death-artillerie-01.mp3', ogg: 'assets/sfx/ogg/death-artillerie-01.ogg' },
    { id: 'death-artillerie-02', src: 'assets/sfx/death-artillerie-02.mp3', ogg: 'assets/sfx/ogg/death-artillerie-02.ogg' },
    { id: 'death-aufklaerung-01', src: 'assets/sfx/death-aufklaerung-01.mp3', ogg: 'assets/sfx/ogg/death-aufklaerung-01.ogg' },
    { id: 'death-aufklaerung-02', src: 'assets/sfx/death-aufklaerung-02.mp3', ogg: 'assets/sfx/ogg/death-aufklaerung-02.ogg' },
    { id: 'death-elite', src: 'assets/sfx/death-elite.mp3', ogg: 'assets/sfx/ogg/death-elite.ogg' },
    { id: 'death-infanterie-01', src: 'assets/sfx/death-infanterie-01.mp3', ogg: 'assets/sfx/ogg/death-infanterie-01.ogg' },
    { id: 'death-infanterie-02', src: 'assets/sfx/death-infanterie-02.mp3', ogg: 'assets/sfx/ogg/death-infanterie-02.ogg' },
    { id: 'death-infanterie-03', src: 'assets/sfx/death-infanterie-03.mp3', ogg: 'assets/sfx/ogg/death-infanterie-03.ogg' },
    { id: 'death-panzer-01', src: 'assets/sfx/death-panzer-01.mp3', ogg: 'assets/sfx/ogg/death-panzer-01.ogg' },
    { id: 'death-panzer-02', src: 'assets/sfx/death-panzer-02.mp3', ogg: 'assets/sfx/ogg/death-panzer-02.ogg' },
    { id: 'deploy-artillerie', src: 'assets/sfx/deploy-artillerie.mp3', ogg: 'assets/sfx/ogg/deploy-artillerie.ogg' },
    { id: 'deploy-artillerie-02', src: 'assets/sfx/deploy-artillerie-02.mp3', ogg: 'assets/sfx/ogg/deploy-artillerie-02.ogg' },
    { id: 'deploy-aufklaerung-01', src: 'assets/sfx/deploy-aufklaerung-01.mp3', ogg: 'assets/sfx/ogg/deploy-aufklaerung-01.ogg' },
    { id: 'deploy-aufklaerung-02', src: 'assets/sfx/deploy-aufklaerung-02.mp3', ogg: 'assets/sfx/ogg/deploy-aufklaerung-02.ogg' },
    { id: 'deploy-aufklaerung-03', src: 'assets/sfx/deploy-aufklaerung-03.mp3', ogg: 'assets/sfx/ogg/deploy-aufklaerung-03.ogg' },
    { id: 'deploy-elite-01', src: 'assets/sfx/deploy-elite-01.mp3', ogg: 'assets/sfx/ogg/deploy-elite-01.ogg' },
    { id: 'deploy-elite-02', src: 'assets/sfx/deploy-elite-02.mp3', ogg: 'assets/sfx/ogg/deploy-elite-02.ogg' },
    { id: 'deploy-fahrzeug', src: 'assets/sfx/deploy-fahrzeug.mp3', ogg: 'assets/sfx/ogg/deploy-fahrzeug.ogg' },
    { id: 'deploy-infanterie', src: 'assets/sfx/deploy-infanterie.mp3', ogg: 'assets/sfx/ogg/deploy-infanterie.ogg' },
    { id: 'deploy-infanterie-02', src: 'assets/sfx/deploy-infanterie-02.mp3', ogg: 'assets/sfx/ogg/deploy-infanterie-02.ogg' },
    { id: 'deploy-infanterie-03', src: 'assets/sfx/deploy-infanterie-03.mp3', ogg: 'assets/sfx/ogg/deploy-infanterie-03.ogg' },
    { id: 'deploy-luft', src: 'assets/sfx/deploy-luft.mp3', ogg: 'assets/sfx/ogg/deploy-luft.ogg' },
    { id: 'deploy-panzer', src: 'assets/sfx/deploy-panzer.mp3', ogg: 'assets/sfx/ogg/deploy-panzer.ogg' },
    { id: 'deploy-panzer-02', src: 'assets/sfx/deploy-panzer-02.mp3', ogg: 'assets/sfx/ogg/deploy-panzer-02.ogg' },
    { id: 'deploy-panzer-03', src: 'assets/sfx/deploy-panzer-03.mp3', ogg: 'assets/sfx/ogg/deploy-panzer-03.ogg' },
    { id: 'deploy-unterstuetzung-01', src: 'assets/sfx/deploy-unterstuetzung-01.mp3', ogg: 'assets/sfx/ogg/deploy-unterstuetzung-01.ogg' },
    { id: 'deploy-unterstuetzung-02', src: 'assets/sfx/deploy-unterstuetzung-02.mp3', ogg: 'assets/sfx/ogg/deploy-unterstuetzung-02.ogg' },
    { id: 'deploy-unterstuetzung-03', src: 'assets/sfx/deploy-unterstuetzung-03.mp3', ogg: 'assets/sfx/ogg/deploy-unterstuetzung-03.ogg' },
    { id: 'discard-card', src: 'assets/sfx/discard-card.mp3', ogg: 'assets/sfx/ogg/discard-card.ogg' },
    { id: 'doktrin-activate', src: 'assets/sfx/doktrin-activate.mp3', ogg: 'assets/sfx/ogg/doktrin-activate.ogg' },
    { id: 'doktrin-proc-01', src: 'assets/sfx/doktrin-proc-01.mp3', ogg: 'assets/sfx/ogg/doktrin-proc-01.ogg' },
    { id: 'doktrin-proc-02', src: 'assets/sfx/doktrin-proc-02.mp3', ogg: 'assets/sfx/ogg/doktrin-proc-02.ogg' },
    { id: 'doktrin-shift', src: 'assets/sfx/doktrin-shift.mp3', ogg: 'assets/sfx/ogg/doktrin-shift.ogg' },
    { id: 'draw', src: 'assets/sfx/draw.mp3', ogg: 'assets/sfx/ogg/draw.ogg' },
    { id: 'equip-01', src: 'assets/sfx/equip-01.mp3', ogg: 'assets/sfx/ogg/equip-01.ogg' },
    { id: 'equip-02', src: 'assets/sfx/equip-02.mp3', ogg: 'assets/sfx/ogg/equip-02.ogg' },
    { id: 'equip-03', src: 'assets/sfx/equip-03.mp3', ogg: 'assets/sfx/ogg/equip-03.ogg' },
    { id: 'equip-proc-01', src: 'assets/sfx/equip-proc-01.mp3', ogg: 'assets/sfx/ogg/equip-proc-01.ogg' },
    { id: 'equip-proc-02', src: 'assets/sfx/equip-proc-02.mp3', ogg: 'assets/sfx/ogg/equip-proc-02.ogg' },
    { id: 'hit', src: 'assets/sfx/hit.mp3', ogg: 'assets/sfx/ogg/hit.ogg' },
    { id: 'hit-artillerie', src: 'assets/sfx/hit-artillerie.mp3', ogg: 'assets/sfx/ogg/hit-artillerie.ogg' },
    { id: 'hit-explosion', src: 'assets/sfx/hit-explosion.mp3', ogg: 'assets/sfx/ogg/hit-explosion.ogg' },
    { id: 'hit-infanterie', src: 'assets/sfx/hit-infanterie.mp3', ogg: 'assets/sfx/ogg/hit-infanterie.ogg' },
    { id: 'hit-metall', src: 'assets/sfx/hit-metall.mp3', ogg: 'assets/sfx/ogg/hit-metall.ogg' },
    { id: 'hit-panzer', src: 'assets/sfx/hit-panzer.mp3', ogg: 'assets/sfx/ogg/hit-panzer.ogg' },
    { id: 'lose', src: 'assets/sfx/lose.mp3', ogg: 'assets/sfx/ogg/lose.ogg' },
    { id: 'mine-01', src: 'assets/sfx/mine-01.mp3', ogg: 'assets/sfx/ogg/mine-01.ogg' },
    { id: 'mine-02', src: 'assets/sfx/mine-02.mp3', ogg: 'assets/sfx/ogg/mine-02.ogg' },
    { id: 'remove-unterstuetzung', src: 'assets/sfx/remove-unterstuetzung.mp3', ogg: 'assets/sfx/ogg/remove-unterstuetzung.ogg' },
    { id: 'reveal-01', src: 'assets/sfx/reveal-01.mp3', ogg: 'assets/sfx/ogg/reveal-01.ogg' },
    { id: 'reveal-02', src: 'assets/sfx/reveal-02.mp3', ogg: 'assets/sfx/ogg/reveal-02.ogg' },
    { id: 'select-artillerie-01', src: 'assets/sfx/select-artillerie-01.mp3', ogg: 'assets/sfx/ogg/select-artillerie-01.ogg' },
    { id: 'select-artillerie-02', src: 'assets/sfx/select-artillerie-02.mp3', ogg: 'assets/sfx/ogg/select-artillerie-02.ogg' },
    { id: 'select-aufklaerung-01', src: 'assets/sfx/select-aufklaerung-01.mp3', ogg: 'assets/sfx/ogg/select-aufklaerung-01.ogg' },
    { id: 'select-aufklaerung-02', src: 'assets/sfx/select-aufklaerung-02.mp3', ogg: 'assets/sfx/ogg/select-aufklaerung-02.ogg' },
    { id: 'select-ausruestung-01', src: 'assets/sfx/select-ausruestung-01.mp3', ogg: 'assets/sfx/ogg/select-ausruestung-01.ogg' },
    { id: 'select-ausruestung-02', src: 'assets/sfx/select-ausruestung-02.mp3', ogg: 'assets/sfx/ogg/select-ausruestung-02.ogg' },
    { id: 'select-doktrin-01', src: 'assets/sfx/select-doktrin-01.mp3', ogg: 'assets/sfx/ogg/select-doktrin-01.ogg' },
    { id: 'select-doktrin-02', src: 'assets/sfx/select-doktrin-02.mp3', ogg: 'assets/sfx/ogg/select-doktrin-02.ogg' },
    { id: 'select-einsatz-01', src: 'assets/sfx/select-einsatz-01.mp3', ogg: 'assets/sfx/ogg/select-einsatz-01.ogg' },
    { id: 'select-einsatz-02', src: 'assets/sfx/select-einsatz-02.mp3', ogg: 'assets/sfx/ogg/select-einsatz-02.ogg' },
    { id: 'select-elite-01', src: 'assets/sfx/select-elite-01.mp3', ogg: 'assets/sfx/ogg/select-elite-01.ogg' },
    { id: 'select-elite-02', src: 'assets/sfx/select-elite-02.mp3', ogg: 'assets/sfx/ogg/select-elite-02.ogg' },
    { id: 'select-infanterie-01', src: 'assets/sfx/select-infanterie-01.mp3', ogg: 'assets/sfx/ogg/select-infanterie-01.ogg' },
    { id: 'select-infanterie-02', src: 'assets/sfx/select-infanterie-02.mp3', ogg: 'assets/sfx/ogg/select-infanterie-02.ogg' },
    { id: 'select-infanterie-03', src: 'assets/sfx/select-infanterie-03.mp3', ogg: 'assets/sfx/ogg/select-infanterie-03.ogg' },
    { id: 'select-panzer-01', src: 'assets/sfx/select-panzer-01.mp3', ogg: 'assets/sfx/ogg/select-panzer-01.ogg' },
    { id: 'select-panzer-02', src: 'assets/sfx/select-panzer-02.mp3', ogg: 'assets/sfx/ogg/select-panzer-02.ogg' },
    { id: 'select-unterstuetzung-01', src: 'assets/sfx/select-unterstuetzung-01.mp3', ogg: 'assets/sfx/ogg/select-unterstuetzung-01.ogg' },
    { id: 'select-unterstuetzung-02', src: 'assets/sfx/select-unterstuetzung-02.mp3', ogg: 'assets/sfx/ogg/select-unterstuetzung-02.ogg' },
    // v0.752: Vorbereitung beim Auswaehlen einer eigenen Einheit (prep-*) und Laden beim Klick auf Angriff (load-*).
    // v0.754: reine Abschussklaenge (fire-*, ohne Einschlag) und Antwort-/Abprallgeraeusche der getroffenen Einheit.
    { id: 'death-fahrzeug', src: 'assets/sfx/death-fahrzeug.mp3', ogg: 'assets/sfx/ogg/death-fahrzeug.ogg' },
    { id: 'death-luft', src: 'assets/sfx/death-luft.mp3', ogg: 'assets/sfx/ogg/death-luft.ogg' },
    { id: 'deflect-earth', src: 'assets/sfx/deflect-earth.mp3', ogg: 'assets/sfx/ogg/deflect-earth.ogg' },
    { id: 'deflect-heavy', src: 'assets/sfx/deflect-heavy.mp3', ogg: 'assets/sfx/ogg/deflect-heavy.ogg' },
    { id: 'deflect-metal', src: 'assets/sfx/deflect-metal.mp3', ogg: 'assets/sfx/ogg/deflect-metal.ogg' },
    { id: 'fire-artillerie', src: 'assets/sfx/fire-artillerie.mp3', ogg: 'assets/sfx/ogg/fire-artillerie.ogg' },
    { id: 'fire-artillerie-02', src: 'assets/sfx/fire-artillerie-02.mp3', ogg: 'assets/sfx/ogg/fire-artillerie-02.ogg' },
    { id: 'fire-artillerie-03', src: 'assets/sfx/fire-artillerie-03.mp3', ogg: 'assets/sfx/ogg/fire-artillerie-03.ogg' },
    { id: 'fire-aufklaerung-01', src: 'assets/sfx/fire-aufklaerung-01.mp3', ogg: 'assets/sfx/ogg/fire-aufklaerung-01.ogg' },
    { id: 'fire-aufklaerung-02', src: 'assets/sfx/fire-aufklaerung-02.mp3', ogg: 'assets/sfx/ogg/fire-aufklaerung-02.ogg' },
    { id: 'fire-aufklaerung-03', src: 'assets/sfx/fire-aufklaerung-03.mp3', ogg: 'assets/sfx/ogg/fire-aufklaerung-03.ogg' },
    { id: 'fire-fahrzeug', src: 'assets/sfx/fire-fahrzeug.mp3', ogg: 'assets/sfx/ogg/fire-fahrzeug.ogg' },
    { id: 'fire-infanterie', src: 'assets/sfx/fire-infanterie.mp3', ogg: 'assets/sfx/ogg/fire-infanterie.ogg' },
    { id: 'fire-infanterie-02', src: 'assets/sfx/fire-infanterie-02.mp3', ogg: 'assets/sfx/ogg/fire-infanterie-02.ogg' },
    { id: 'fire-infanterie-03', src: 'assets/sfx/fire-infanterie-03.mp3', ogg: 'assets/sfx/ogg/fire-infanterie-03.ogg' },
    { id: 'fire-luft', src: 'assets/sfx/fire-luft.mp3', ogg: 'assets/sfx/ogg/fire-luft.ogg' },
    { id: 'fire-mg', src: 'assets/sfx/fire-mg.mp3', ogg: 'assets/sfx/ogg/fire-mg.ogg' },
    { id: 'fire-panzer', src: 'assets/sfx/fire-panzer.mp3', ogg: 'assets/sfx/ogg/fire-panzer.ogg' },
    { id: 'fire-panzer-02', src: 'assets/sfx/fire-panzer-02.mp3', ogg: 'assets/sfx/ogg/fire-panzer-02.ogg' },
    { id: 'fire-panzer-03', src: 'assets/sfx/fire-panzer-03.mp3', ogg: 'assets/sfx/ogg/fire-panzer-03.ogg' },
    { id: 'hit-fahrzeug-leicht', src: 'assets/sfx/hit-fahrzeug-leicht.mp3', ogg: 'assets/sfx/ogg/hit-fahrzeug-leicht.ogg' },
    { id: 'hit-infanterie-schwer', src: 'assets/sfx/hit-infanterie-schwer.mp3', ogg: 'assets/sfx/ogg/hit-infanterie-schwer.ogg' },
    { id: 'load-artillerie', src: 'assets/sfx/load-artillerie.mp3', ogg: 'assets/sfx/ogg/load-artillerie.ogg' },
    { id: 'load-aufklaerung', src: 'assets/sfx/load-aufklaerung.mp3', ogg: 'assets/sfx/ogg/load-aufklaerung.ogg' },
    { id: 'load-elite', src: 'assets/sfx/load-elite.mp3', ogg: 'assets/sfx/ogg/load-elite.ogg' },
    { id: 'load-fahrzeug', src: 'assets/sfx/load-fahrzeug.mp3', ogg: 'assets/sfx/ogg/load-fahrzeug.ogg' },
    { id: 'load-infanterie', src: 'assets/sfx/load-infanterie.mp3', ogg: 'assets/sfx/ogg/load-infanterie.ogg' },
    { id: 'load-luft', src: 'assets/sfx/load-luft.mp3', ogg: 'assets/sfx/ogg/load-luft.ogg' },
    { id: 'load-panzer', src: 'assets/sfx/load-panzer.mp3', ogg: 'assets/sfx/ogg/load-panzer.ogg' },
    { id: 'prep-artillerie', src: 'assets/sfx/prep-artillerie.mp3', ogg: 'assets/sfx/ogg/prep-artillerie.ogg' },
    { id: 'prep-aufklaerung', src: 'assets/sfx/prep-aufklaerung.mp3', ogg: 'assets/sfx/ogg/prep-aufklaerung.ogg' },
    { id: 'prep-elite', src: 'assets/sfx/prep-elite.mp3', ogg: 'assets/sfx/ogg/prep-elite.ogg' },
    { id: 'prep-fahrzeug', src: 'assets/sfx/prep-fahrzeug.mp3', ogg: 'assets/sfx/ogg/prep-fahrzeug.ogg' },
    { id: 'prep-infanterie', src: 'assets/sfx/prep-infanterie.mp3', ogg: 'assets/sfx/ogg/prep-infanterie.ogg' },
    { id: 'prep-luft', src: 'assets/sfx/prep-luft.mp3', ogg: 'assets/sfx/ogg/prep-luft.ogg' },
    { id: 'prep-panzer', src: 'assets/sfx/prep-panzer.mp3', ogg: 'assets/sfx/ogg/prep-panzer.ogg' },
    { id: 'prep-unterstuetzung', src: 'assets/sfx/prep-unterstuetzung.mp3', ogg: 'assets/sfx/ogg/prep-unterstuetzung.ogg' },
    { id: 'trigger-unterstuetzung-01', src: 'assets/sfx/trigger-unterstuetzung-01.mp3', ogg: 'assets/sfx/ogg/trigger-unterstuetzung-01.ogg' },
    { id: 'trigger-unterstuetzung-02', src: 'assets/sfx/trigger-unterstuetzung-02.mp3', ogg: 'assets/sfx/ogg/trigger-unterstuetzung-02.ogg' },
    { id: 'trigger-unterstuetzung-03', src: 'assets/sfx/trigger-unterstuetzung-03.mp3', ogg: 'assets/sfx/ogg/trigger-unterstuetzung-03.ogg' },
    { id: 'trophy', src: 'assets/sfx/trophy.mp3', ogg: 'assets/sfx/ogg/trophy.ogg' },
    { id: 'turn', src: 'assets/sfx/turn.mp3', ogg: 'assets/sfx/ogg/turn.ogg' },
    { id: 'ui-click', src: 'assets/sfx/ui-click.mp3', ogg: 'assets/sfx/ogg/ui-click.ogg' },
    { id: 'unequip-01', src: 'assets/sfx/unequip-01.mp3', ogg: 'assets/sfx/ogg/unequip-01.ogg' },
    { id: 'unequip-02', src: 'assets/sfx/unequip-02.mp3', ogg: 'assets/sfx/ogg/unequip-02.ogg' },
    { id: 'win', src: 'assets/sfx/win.mp3', ogg: 'assets/sfx/ogg/win.ogg' }
  ];

  // Tag-Priorität für Kartentypen (länger/spezifischer zuerst).
  var DEPLOY_BY_TAG = [
    ['luftschlag', 'deploy-luft'], ['luft', 'deploy-luft'],
    ['artillerie', 'deploy-artillerie'],
    ['panzer', 'deploy-panzer'],
    ['elite', 'deploy-elite'],
    ['aufklaerung', 'deploy-aufklaerung'], ['aufklärung', 'deploy-aufklaerung'],
    ['unterstuetzung', 'deploy-unterstuetzung'], ['unterstützung', 'deploy-unterstuetzung'],
    ['ausruestung', 'equip'], ['ausrüstung', 'equip'],
    ['einsatz', 'cast-einsatz'], ['soforteinsatz', 'cast-einsatz'],
    ['doktrin', 'doktrin-activate'],
    ['fahrzeug', 'deploy-fahrzeug'],
    ['infanterie', 'deploy-infanterie']
  ];
  var ATTACK_BY_TAG = [
    ['luftschlag', 'attack-luft'], ['luft', 'attack-luft'],
    ['artillerie', 'attack-artillerie'],
    ['panzer', 'attack-panzer'],
    ['elite', 'attack-elite'],
    ['aufklaerung', 'attack-aufklaerung'], ['aufklärung', 'attack-aufklaerung'],
    ['fahrzeug', 'attack-fahrzeug'],
    ['infanterie', 'attack-infanterie']
  ];
  var SELECT_BY_TAG = [
    ['doktrin', 'select-doktrin'],
    ['elite', 'select-elite'],
    ['aufklaerung', 'select-aufklaerung'], ['aufklärung', 'select-aufklaerung'],
    ['unterstuetzung', 'select-unterstuetzung'], ['unterstützung', 'select-unterstuetzung'],
    ['ausruestung', 'select-ausruestung'], ['ausrüstung', 'select-ausruestung'],
    ['einsatz', 'select-einsatz'], ['soforteinsatz', 'select-einsatz'],
    ['artillerie', 'select-artillerie'],
    ['panzer', 'select-panzer'],
    ['infanterie', 'select-infanterie']
  ];
  var DEATH_BY_TAG = [
    ['elite', 'death-elite'],
    ['aufklaerung', 'death-aufklaerung'], ['aufklärung', 'death-aufklaerung'],
    ['artillerie', 'death-artillerie'],
    ['panzer', 'death-panzer'],
    ['infanterie', 'death-infanterie']
  ];
  var HIT_BY_TAG = [
    ['panzer', 'hit-panzer'], ['gepanzert', 'hit-panzer'],
    ['artillerie', 'hit-artillerie'],
    ['infanterie', 'hit-infanterie'],
    ['elite', 'hit-infanterie']
  ];
  // Attack-Sounds enthalten bereits den Einschlag — kein extra hit danach.
  var ATTACK_HAS_IMPACT = true;


  var cache = {};
  var sfxEmbed = {};
  var ready = false;
  var tableEl = null;
  var titleEl = null;
  var lastTableSrc = '';
  var tableN = 0;
  var menuScene = '';
  var menuQ = [];
  var menuI = 0;

  function make(src) {
    var a = new Audio();
    a.preload = 'auto';
    a.src = src;
    try { a.load(); } catch (e) {}
    return a;
  }

  function preloadTitle() {
    if (!cache[TITLE.id]) cache[TITLE.id] = make(TITLE.src);
  }
  function preloadTable() {
    TABLE.forEach(function (t) {
      if (!cache[t.id]) cache[t.id] = make(t.src);
    });
  }
  function preload() {
    preloadTitle();
  }
  function preloadSfx() {
    ['ui-click', 'card-play', 'draw', 'turn', 'attack-infanterie', 'deploy-infanterie', 'hit', 'win', 'lose'].forEach(function (id) {
      try {
        var rec = SFX.filter(function (s) { return s.id === id; })[0];
        if (!rec) return;
        var src = rec.ogg || rec.src;
        var a = new Audio();
        a.preload = 'auto';
        a.src = src;
        try { a.load(); } catch (e) {}
      } catch (e2) {}
    });
  }

  // v0.752: Grundpegel. Musik insgesamt 2 dB leiser (Faktor 10^(-2/20)), Soundeffekte 2 dB lauter
  // (Faktor 10^(2/20)). Wirkt zusaetzlich zu den gespeicherten Reglern; 0 % bleibt stumm, SFX nie ueber 1.
  var MUSIC_BASE = 0.7943;
  var SFX_BASE = 1.2589;

  function vol() {
    var el = document.getElementById('opt-vol') || document.getElementById('opt-vol-ingame');
    var v = el ? Number(el.value) / 100 : 0.55;
    if (!isFinite(v)) v = 0.55;
    return Math.max(0, Math.min(1, v)) * MUSIC_BASE;
  }

  function musicOn() {
    var el = document.getElementById('opt-music');
    return !el || el.checked;
  }

  /**
   * Haelt ein Audio-Element an und setzt es an den Anfang. t296: Nur schreiben, was sich aendert.
   * Ein `currentTime = 0` auf ein bereits pausiertes Element am Anfang loest in Chromium trotzdem
   * `seeking`/`seeked`/`canplay` aus; `index.html` ruft bei `canplay` wieder `applyAudio` auf, das
   * ueber `playTable` erneut `stop` ruft. Das war die Audio-Schleife (zehntausende Aufrufe pro Sekunde).
   * @param {HTMLMediaElement|null} el
   */
  function stop(el) {
    if (!el) return;
    try {
      if (!el.paused) el.pause();
      if (el.currentTime !== 0) el.currentTime = 0;
    } catch (e) {}
  }

  function byId(id) {
    var i;
    for (i = 0; i < MENU.length; i++) if (MENU[i].id === id) return MENU[i];
    for (i = 0; i < BATTLE.length; i++) if (BATTLE[i].id === id) return BATTLE[i];
    return TITLE;
  }

  function bindMenuEnded() {
    titleEl = document.getElementById('bgm');
    if (!titleEl || titleEl._dcMenuBound) return;
    titleEl.addEventListener('ended', function () {
      if (titleEl._dcMenu === 'queue') nextMenu();
    });
    titleEl._dcMenuBound = true;
  }

  function playTrack(rec, loop) {
    titleEl = document.getElementById('bgm') || cache[TITLE.id];
    tableEl = document.getElementById('bgm-battle');
    stop(tableEl);
    if (!musicOn()) { stop(titleEl); return; }
    bindMenuEnded();
    titleEl.loop = !!loop;
    titleEl.volume = vol();
    if (titleEl.src.indexOf(rec.src.replace('assets/audio/', '')) < 0) titleEl.src = rec.src;
    titleEl.play().catch(function () {});
    var label = document.getElementById('nowplay');
    if (label && titleEl._dcMenu === 'queue') label.textContent = '♪ ' + rec.title;
  }

  function playOnly(id) {
    var rec = byId(id);
    titleEl = document.getElementById('bgm');
    if (titleEl && titleEl._dcMenu === 'only' && titleEl.src.indexOf(rec.src.replace('assets/audio/', '')) >= 0 && !titleEl.paused) {
      titleEl.volume = vol();
      return;
    }
    menuScene = 'only-' + id;
    if (titleEl) titleEl._dcMenu = 'only';
    playTrack(rec, true);
  }

  function playFrom(startId, scene) {
    titleEl = document.getElementById('bgm');
    if (menuScene === scene && titleEl && !titleEl.paused && titleEl._dcMenu === 'queue') {
      titleEl.volume = vol();
      return;
    }
    menuScene = scene;
    var first = byId(startId);
    var rest = MENU.filter(function (t) { return t.id !== startId; });
    rest = shuffle(rest, (Date.now() % 100000) + MENU.length);
    menuQ = [first].concat(rest);
    menuI = 0;
    if (titleEl) titleEl._dcMenu = 'queue';
    playTrack(menuQ[0], false);
  }

  function nextMenu() {
    if (!menuQ.length) return;
    menuI += 1;
    if (menuI >= menuQ.length) {
      menuQ = shuffle(MENU.slice(), (Date.now() % 100000) + menuI);
      menuI = 0;
    }
    playTrack(menuQ[menuI], false);
  }

  function playTitle() { playFrom('title', 'menu'); }
  function playSetup() { playFrom('setup', 'setup'); }

  function shuffle(arr, seed) {
    var a = arr.slice();
    var x = (seed >>> 0) || 1;
    function rnd() { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function playTable() {
    preloadTable();
    titleEl = document.getElementById('bgm');
    tableEl = document.getElementById('bgm-battle');
    if (!tableEl) return;
    stop(titleEl);
    if (!musicOn()) { stop(tableEl); return; }
    tableEl.loop = false;
    tableEl.volume = vol();
    if (!tableEl._dcBound) {
      tableEl.addEventListener('ended', function () {
        if (tableEl._dcOn) nextTable();
      });
      tableEl._dcBound = true;
    }
    if (tableEl._dcOn && !tableEl.paused && tableEl.src) {
      tableEl.volume = vol();
      return;
    }
    tableEl._dcOn = true;
    nextTable();
  }

  function nextTable() {
    if (!tableEl) tableEl = document.getElementById('bgm-battle');
    if (!tableEl) return;
    var seed = (window.dcMusicSeed || 1) >>> 0;
    try {
      var eng = window.dcGetEngine && window.dcGetEngine();
      if (eng && eng.state && eng.state.seed) seed = eng.state.seed >>> 0;
    } catch (e) {}
    tableN += 1;
    var list = shuffle(TABLE, seed + tableN * 9973);
    var tr = list[0];
    if (list.length > 1 && tr.src === lastTableSrc) tr = list[1];
    lastTableSrc = tr.src;
    stop(document.getElementById('bgm'));
    tableEl.pause();
    tableEl.src = tr.src;
    tableEl.volume = vol();
    var label = document.getElementById('nowplay');
    if (label) label.textContent = '♪ ' + tr.title;
    tableEl.play().catch(function () {});
  }

  function stopTable() {
    tableEl = document.getElementById('bgm-battle');
    if (tableEl) { tableEl._dcOn = false; stop(tableEl); }
    var label = document.getElementById('nowplay');
    if (label) label.textContent = '';
  }


  // SFX start only inside/after an actual trusted user gesture, never from initial hover.
  var sfxUnlocked = false;
  function unlockSfx(ev) {
    if (ev && ev.isTrusted) sfxUnlocked = true;
  }
  ['pointerdown', 'keydown', 'click'].forEach(function (type) {
    document.addEventListener(type, unlockSfx, true);
  });
  var sfxBusy = [];
  var MAX_SFX = 6;
  var lastSelectAt = 0;
  var lastAttackHadImpact = false;
  var lastAttackAt = 0;
  var VARIANT_POOLS = {};

  function sfxVol() {
    var el = document.getElementById('opt-sfx') || document.getElementById('opt-sfx-ingame') || document.getElementById('opt-vol') || document.getElementById('opt-vol-ingame');
    var value = el ? Number(el.value) / 100 : 0.55;
    return isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  }

  function duckMusic(amount, ms) {
    try {
      var battle = document.getElementById('bgm-battle');
      var bgm = document.getElementById('bgm');
      var targets = [];
      if (battle && !battle.paused) targets.push(battle);
      if (bgm && !bgm.paused) targets.push(bgm);
      targets.forEach(function (el) {
        if (el._dcDuckTimer) clearTimeout(el._dcDuckTimer);
        var base = vol();
        el.volume = Math.max(0, base * (1 - amount));
        el._dcDuckTimer = setTimeout(function () {
          try { el.volume = vol(); } catch (e) {}
        }, ms || 700);
      });
    } catch (e) {}
  }

  function pruneBusy() {
    sfxBusy = sfxBusy.filter(function (a) {
      return a && !a.ended && !a.paused;
    });
  }

  function resolveVariant(baseId) {
    if (!VARIANT_POOLS[baseId]) {
      var have = {};
      SFX.forEach(function (s) { have[s.id] = true; });
      var pool = [];
      if (have[baseId]) pool.push(baseId);
      SFX.forEach(function (s) {
        if (s.id.indexOf(baseId + '-') === 0) pool.push(s.id);
      });
      if (!pool.length && have[baseId]) pool.push(baseId);
      VARIANT_POOLS[baseId] = pool;
    }
    var pool = VARIANT_POOLS[baseId];
    if (!pool.length) return baseId;
    if (pool.length === 1) return pool[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function pickSrc(rec) {
    if (!rec) return null;
    // Prefer ogg when supported
    var a = document.createElement('audio');
    if (rec.ogg && a.canPlayType && a.canPlayType('audio/ogg; codecs="vorbis"')) return rec.ogg;
    return rec.src || rec.ogg || null;
  }

  function playSfx(id, opts) {
    opts = opts || {};
    try {
      if (!id || !sfxUnlocked || sfxVol() <= 0) return;
      // Expand variant groups
      if (id === 'deploy-elite') id = resolveVariant('deploy-elite');
      else if (id === 'attack-elite') id = resolveVariant('attack-elite-layer');
      else if (id === 'deploy-aufklaerung') id = resolveVariant('deploy-aufklaerung');
      else if (id === 'attack-aufklaerung') id = resolveVariant('attack-aufklaerung');
      else if (id === 'deploy-unterstuetzung') id = resolveVariant('deploy-unterstuetzung');
      else if (id === 'deploy-infanterie') id = resolveVariant('deploy-infanterie');
      else if (id === 'deploy-panzer') id = resolveVariant('deploy-panzer');
      else if (id === 'deploy-artillerie') id = resolveVariant('deploy-artillerie');
      else if (id === 'attack-infanterie') id = resolveVariant('attack-infanterie');
      else if (id === 'attack-panzer') id = resolveVariant('attack-panzer');
      else if (id === 'attack-artillerie') id = resolveVariant('attack-artillerie');
      else if (id === 'cast-einsatz') id = resolveVariant('cast-einsatz');
      else if (id === 'equip') id = resolveVariant('equip');
      else if (id === 'select-infanterie') id = resolveVariant('select-infanterie');
      else if (id === 'select-panzer') id = resolveVariant('select-panzer');
      else if (id === 'select-artillerie') id = resolveVariant('select-artillerie');
      else if (id === 'select-aufklaerung') id = resolveVariant('select-aufklaerung');
      else if (id === 'select-elite') id = resolveVariant('select-elite');
      else if (id === 'select-unterstuetzung') id = resolveVariant('select-unterstuetzung');
      else if (id === 'select-einsatz') id = resolveVariant('select-einsatz');
      else if (id === 'select-ausruestung') id = resolveVariant('select-ausruestung');
      else if (id === 'select-doktrin') id = resolveVariant('select-doktrin');
      else if (id === 'death-infanterie') id = resolveVariant('death-infanterie');
      else if (id === 'death-panzer') id = resolveVariant('death-panzer');
      else if (id === 'death-artillerie') id = resolveVariant('death-artillerie');
      else if (id === 'death-aufklaerung') id = resolveVariant('death-aufklaerung');
      else if (id === 'mine') id = resolveVariant('mine');
      else if (id === 'reveal') id = resolveVariant('reveal');
      else if (id === 'trigger-unterstuetzung') id = resolveVariant('trigger-unterstuetzung');
      else if (id === 'doktrin-proc') id = resolveVariant('doktrin-proc');
      else if (id === 'unequip') id = resolveVariant('unequip');
      else if (id === 'fire-infanterie') id = resolveVariant('fire-infanterie');
      else if (id === 'fire-aufklaerung') id = resolveVariant('fire-aufklaerung');
      else if (id === 'fire-artillerie') id = resolveVariant('fire-artillerie');

      var src = sfxEmbed[id];
      if (!src) {
        var rec = SFX.filter(function (s) { return s.id === id; })[0];
        src = pickSrc(rec);
      }
      if (!src) return; // fehlende Datei = still

      pruneBusy();
      var prio = opts.prio || 2;
      if (sfxBusy.length >= MAX_SFX) {
        if (prio >= 3) return;
        // drop oldest low-prio
        var drop = null; var di = -1;
        for (var i = 0; i < sfxBusy.length; i++) {
          if ((sfxBusy[i]._prio || 2) >= 2) { drop = sfxBusy[i]; di = i; break; }
        }
        if (drop) {
          try { drop.pause(); } catch (e) {}
          sfxBusy.splice(di, 1);
        } else if (prio > 1) return;
      }

      var a = new Audio(src);
      a._prio = prio;
      a._sfxGain = (opts.gain != null ? opts.gain : 1.05) * SFX_BASE;
      a.volume = Math.min(1, sfxVol() * a._sfxGain);
      a.addEventListener('ended', function () {
        var ix = sfxBusy.indexOf(a);
        if (ix >= 0) sfxBusy.splice(ix, 1);
      });
      sfxBusy.push(a);
      var p = a.play();
      if (p && p.catch) p.catch(function () {});

      if (opts.duck) duckMusic(opts.duck, opts.duckMs || 700);

      if (typeof window !== 'undefined' && window.__DC_SFX_LOG) {
        window.__DC_SFX_LOG.push({ id: id, t: Date.now(), prio: prio });
      }
    } catch (e) {
      // nie Fehler nach außen
    }
  }

  function tagsOf(def) {
    var tags = ((def && def.tags) || []).map(function (x) { return String(x).toLowerCase(); });
    if (def && def.klasse) tags.push(String(def.klasse).toLowerCase());
    if (def && def.typ) tags.push(String(def.typ).toLowerCase());
    return tags;
  }
  function pickByTag(tags, table, fallback) {
    var i, j;
    for (i = 0; i < table.length; i++) {
      for (j = 0; j < tags.length; j++) {
        if (tags[j].indexOf(table[i][0]) >= 0) return table[i][1];
      }
    }
    return fallback;
  }
  function unitBucket(def) {
    var tags = tagsOf(def);
    if (tags.some(function (t) { return t.indexOf('luft') >= 0; })) return 'luft';
    if (tags.some(function (t) { return t.indexOf('artillerie') >= 0; })) return 'artillerie';
    if (tags.some(function (t) { return t.indexOf('panzer') >= 0; })) return 'panzer';
    if (tags.some(function (t) { return t.indexOf('aufklaer') >= 0 || t.indexOf('aufklär') >= 0; })) return 'aufklaerung';
    if (tags.some(function (t) { return t.indexOf('elite') >= 0; })) return 'elite';
    if (tags.some(function (t) { return t.indexOf('fahrzeug') >= 0; })) return 'fahrzeug';
    if (tags.some(function (t) { return t.indexOf('infanterie') >= 0; })) return 'infanterie';
    return 'infanterie';
  }

  function playForCard(kind, def) {
    var tags = tagsOf(def);
    var typ = String((def && def.typ) || '').toLowerCase();
    var name = String((def && def.name) || '');
    if (kind === 'deploy' || kind === 'play') {
      if (/minenfeld|mine/i.test(name) || tags.some(function (t) { return t.indexOf('mine') >= 0 || t.indexOf('befestigung') >= 0; })) {
        playSfx('mine', { prio: 1, duck: 0.4, duckMs: 800 });
        return;
      }
      if (typ === 'doktrin' || tags.some(function (t) { return t.indexOf('doktrin') >= 0; })) {
        playSfx('doktrin-activate', { prio: 2 });
        return;
      }
      if (typ.indexOf('ausr') >= 0 || tags.some(function (t) { return t.indexOf('ausruest') >= 0 || t.indexOf('ausrüst') >= 0; })) {
        playSfx('equip', { prio: 2 });
        return;
      }
      if (typ.indexOf('sofort') >= 0 || typ.indexOf('einsatz') >= 0 || tags.some(function (t) { return t.indexOf('einsatz') >= 0; })) {
        playSfx('cast-einsatz', { prio: 2, duck: 0.35, duckMs: 600 });
        return;
      }
      if (typ.indexOf('unterstüt') >= 0 || typ.indexOf('unterstuetz') >= 0 ||
          tags.some(function (t) { return t.indexOf('unterstuetz') >= 0 || t.indexOf('unterstütz') >= 0; })) {
        playSfx('deploy-unterstuetzung', { prio: 2 });
        return;
      }
      var isElite = tags.some(function (t) { return t.indexOf('elite') >= 0; }) || typ === 'elite';
      // Basis ohne Elite-Tag wählen
      var baseTags = tags.filter(function (t) { return t.indexOf('elite') < 0; });
      if (!baseTags.length) baseTags = tags;
      var id = pickByTag(baseTags, DEPLOY_BY_TAG, 'card-play');
      if (id === 'deploy-elite') id = pickByTag(baseTags.filter(function (t) { return t.indexOf('elite') < 0; }), [
        ['luft', 'deploy-luft'], ['artillerie', 'deploy-artillerie'], ['panzer', 'deploy-panzer'],
        ['fahrzeug', 'deploy-fahrzeug'], ['infanterie', 'deploy-infanterie']
      ], 'deploy-infanterie');
      playSfx(id, { prio: 2 });
      if (isElite) playSfx('deploy-elite', { prio: 2, gain: 0.7 });
      if (id.indexOf('luft') >= 0) duckMusic(0.35, 600);
    } else if (kind === 'attack') {
      var isEliteA = tags.some(function (t) { return t.indexOf('elite') >= 0; });
      var baseTagsA = tags.filter(function (t) { return t.indexOf('elite') < 0; });
      if (!baseTagsA.length) baseTagsA = tags;
      var aid = pickByTag(baseTagsA, ATTACK_BY_TAG, 'attack');
      if (aid.indexOf('elite') >= 0) {
        aid = pickByTag(baseTagsA, [
          ['luft', 'attack-luft'], ['artillerie', 'attack-artillerie'], ['panzer', 'attack-panzer'],
          ['aufklaerung', 'attack-aufklaerung'], ['fahrzeug', 'attack-fahrzeug'], ['infanterie', 'attack-infanterie']
        ], 'attack-infanterie');
      }
      playSfx(aid, { prio: 1 });
      if (isEliteA) playSfx('attack-elite', { prio: 2, gain: 0.55 });
      lastAttackHadImpact = ATTACK_HAS_IMPACT;
      lastAttackAt = Date.now();
      if (aid.indexOf('artillerie') >= 0 || aid.indexOf('panzer') >= 0 || aid.indexOf('luft') >= 0) {
        duckMusic(0.45, 900);
      }
    } else if (kind === 'select') {
      var now = Date.now();
      if (now - lastSelectAt < 120) return;
      lastSelectAt = now;
      playSfx(pickByTag(tags, SELECT_BY_TAG, 'ui-click'), { prio: 3, gain: 0.7 });
    } else if (kind === 'death') {
      var did = pickByTag(tags, DEATH_BY_TAG, 'death-infanterie');
      playSfx(did, { prio: 1 });
      if (tags.some(function (t) { return t.indexOf('elite') >= 0; }) && did.indexOf('elite') < 0) {
        playSfx('death-elite', { prio: 2, gain: 0.6 });
      }
    } else if (kind === 'hit') {
      var recent = Date.now() - lastAttackAt < 2500;
      if (recent && lastAttackHadImpact && !optsForceHit(def)) return;
      playSfx(pickByTag(tags, HIT_BY_TAG, 'hit'), { prio: 1 });
    } else {
      playSfx(kind, { prio: 2 });
    }
  }

  // ---- v0.754: Abschuss nach Waffe, Antwort nach Ergebnis, Zieltyp und Waffenklasse ----
  function tagList(d) {
    var tags = ((d && d.tags) || []).map(function (x) { return String(x).toLowerCase(); });
    if (d && d.klasse) tags.push(String(d.klasse).toLowerCase());
    return tags;
  }
  function hasAny(tags, keys) {
    return tags.some(function (t) { return keys.some(function (k) { return t === k || t.indexOf(k) === 0; }); });
  }
  /** MG-Waffe: explizites Tag/Name oder passende Sturm-, Unterstützungsinfanterie und leichte Fahrzeuge. Nur Klang. */
  function isMgUnit(d) {
    if (!d) return false;
    var t = tagList(d);
    var name = String(d.name || '').toLowerCase();
    var id = String(d.cardId || d.id || '').toLowerCase();
    var explicit = /(^|[^a-z0-9äöü])[sl]?mg[0-9]*(?=$|[^a-zäöü])/;
    if (hasAny(t, ['mg']) || explicit.test(name) || explicit.test(id) ||
        /maschinengewehr|maschinenpistole|sturmgewehr|schnellfeuer/.test(name)) return true;
    if (hasAny(t, ['scharfschuetze', 'scharfschütze'])) return false;
    if (d.typ && d.typ !== 'Einheit' && d.typ !== 'Token') return false;
    if (hasAny(t, ['panzer'])) {
      return /schützenpanzer|spähwagen|panzerwagen/.test(name) ||
        /sperrwagen|riegelwagen|engpasswagen|schildwagen/.test(name) ||
        (/leicht/.test(name) && /wagen/.test(name));
    }
    if (hasAny(t, ['fahrzeug'])) {
      // Reine Fahrzeuge behalten ihren Fahrzeugklang; Aufklärungsfahrzeuge mit MG nutzen das MG-Feuer.
      return hasAny(t, ['aufklaer', 'aufklär']);
    }
    if (hasAny(t, ['aufklaer', 'aufklär'])) {
      return /spähwagen|spähpanzer|motorrad|halbkette/.test(name);
    }
    if (!hasAny(t, ['infanterie'])) return false;
    if (t.indexOf('schwer') >= 0 || t.indexOf('grossverband') >= 0) return true;
    return /stoß(?!l)|sturmtrupp|sturmgruppe|sturmkolonne|grenadier|sicherung|sperrzug|abriegel|durchbruch|stellungshalter|unterstützungsgruppe|feuerunterstützung|lieferkordon/.test(name);
  }
  /** Waffe des Angreifers: artillery | air | cannon | mg | rifle */
  function weaponClass(d) {
    var t = tagList(d);
    if (hasAny(t, ['artillerie', 'steilfeuer'])) return 'artillery';
    if (hasAny(t, ['luft', 'luftschlag', 'flugzeug', 'drehfluegler'])) return 'air';
    if (isMgUnit(d)) return 'mg';
    if (hasAny(t, ['panzer'])) return 'cannon';
    if (hasAny(t, ['mg', 'fahrzeug', 'aufklaer', 'aufklär'])) return 'mg';
    return 'rifle';
  }
  /** Zieltyp ohne Elite-Sonderweg: aircraft | artillery | tank | vehicle | recon | infantry */
  function targetClass(d) {
    var t = tagList(d).filter(function (x) { return x !== 'elite'; });
    if (hasAny(t, ['luft', 'luftschlag', 'flugzeug', 'drehfluegler'])) return 'aircraft';
    if (hasAny(t, ['artillerie', 'steilfeuer'])) return 'artillery';
    if (hasAny(t, ['panzer'])) return 'tank';
    if (hasAny(t, ['fahrzeug'])) return 'vehicle';
    if (hasAny(t, ['aufklaer', 'aufklär'])) return 'recon';
    return 'infantry';
  }
  function fireSoundFor(weapon, attacker) {
    var t = tagList(attacker);
    if (weapon === 'artillery') return 'fire-artillerie';
    if (weapon === 'air') return 'fire-luft';
    if (weapon === 'cannon') return 'fire-panzer';
    if (weapon === 'mg') {
      if (isMgUnit(attacker)) return 'fire-mg';
      if (hasAny(t, ['aufklaer', 'aufklär'])) return 'fire-aufklaerung';
      if (hasAny(t, ['fahrzeug']) && !hasAny(t, ['mg'])) return 'fire-fahrzeug';
      return 'fire-mg';
    }
    return 'fire-infanterie';
  }
  /** Zeitpunkt des Einschlags nach Beginn des Abschussklangs (ms). */
  function impactDelay(weapon, fireId) {
    if (weapon === 'artillery') return 880;
    if (weapon === 'air') return 1000;
    if (weapon === 'cannon') return 620;
    if (weapon === 'mg') return /^fire-aufklaerung/.test(fireId || '') ? 950 : 1000;
    return 620;
  }
  /**
   * Antwort der getroffenen Einheit.
   * outcome: 'destroy' | 'hit' | 'deflect'
   * Liefert { ids: [...], elite: bool }.
   */
  function responseSounds(outcome, target, weapon) {
    var tc = targetClass(target);
    var heavy = weapon === 'cannon' || weapon === 'artillery' || weapon === 'air';
    var armored = tc === 'tank' || tc === 'vehicle' || tc === 'aircraft';
    var ids = [];
    if (outcome === 'deflect') {
      ids.push(heavy ? 'deflect-heavy' : (armored ? 'deflect-metal' : 'deflect-earth'));
    } else if (outcome === 'destroy') {
      if (tc === 'tank') ids.push('death-panzer');
      else if (tc === 'artillery') ids.push('death-artillerie');
      else if (tc === 'vehicle') ids.push('death-fahrzeug');
      else if (tc === 'aircraft') ids.push('death-luft');
      else if (tc === 'recon') ids.push('death-aufklaerung');
      else ids.push('death-infanterie');
      if (heavy && tc !== 'tank' && tc !== 'vehicle' && tc !== 'aircraft') ids.push('hit-explosion');
      else if (heavy && tc === 'vehicle') ids.push('hit-explosion');
    } else {
      if (tc === 'infantry' || tc === 'recon') ids.push(heavy ? 'hit-infanterie-schwer' : 'hit-infanterie');
      else if (tc === 'tank') ids.push(heavy ? 'hit-panzer' : 'hit-fahrzeug-leicht');
      else if (tc === 'vehicle') ids.push(heavy ? 'hit-metall' : 'hit-fahrzeug-leicht');
      else if (tc === 'aircraft') ids.push(heavy ? 'hit-metall' : 'hit-fahrzeug-leicht');
      else if (tc === 'artillery') ids.push(heavy ? 'hit-artillerie' : 'hit-metall');
      else ids.push('hit');
    }
    return { ids: ids, elite: !!(target && target.elite) };
  }
  // Kanonensalven: Beginn jedes weiteren Schusses in fire-panzer-02 bzw. fire-panzer-03 (ms).
  var CANNON_SALVOS = {
    'fire-panzer-02': [0, 1730],
    'fire-panzer-03': [0, 1930, 3860]
  };
  var combatTimers = [];
  var combatDestroyed = {};
  var combatQueueAt = 0;
  function later(fn, ms) {
    var h = setTimeout(function () {
      combatTimers = combatTimers.filter(function (x) { return x !== h; });
      try { fn(); } catch (e) {}
    }, ms);
    combatTimers.push(h);
  }
  function clearCombatTimers() {
    combatTimers.forEach(function (h) { clearTimeout(h); });
    combatTimers = [];
    combatQueueAt = 0;
  }
  /**
   * Spielt einen Kampf: Abschuss des Angreifers, danach Antwort des Ziels (und ggf. Gegenschlag auf den Angreifer).
   * Mehrere Kaempfe kurz hintereinander werden gestaffelt (kein Klangbrei).
   * @returns {object} Plan (fuer Tests)
   */
  function playCombat(c) {
    if (!c || !c.attacker || !c.target) return null;
    var weapon = weaponClass(c.attacker);
    var fireId = fireSoundFor(weapon, c.attacker);
    if (fireId === 'fire-panzer') fireId = resolveVariant('fire-panzer');
    var now = Date.now();
    var start = Math.max(0, combatQueueAt - now);
    if (start > 1600) start = 1600;
    combatQueueAt = now + start + 450;
    var salvo = CANNON_SALVOS[fireId] || [0];
    var delay = impactDelay(weapon, fireId) + salvo[salvo.length - 1];
    var outcome = c.blocked || !(c.dmgT > 0) ? (c.deadT ? 'destroy' : 'deflect') : (c.deadT ? 'destroy' : 'hit');
    var resp = responseSounds(outcome, c.target, weapon);
    var plan = { weapon: weapon, fire: fireId, outcome: outcome, response: resp.ids.slice(), counter: null, delay: delay, start: start };
    if (salvo.length > 1) {
      plan.impacts = salvo.map(function (ms) { return ms + impactDelay(weapon, fireId); });
      // Vor dem letzten Schuss: Treffer je Schuss; Zerstörung erklingt erst mit dem letzten Einschlag.
      var early = outcome === 'destroy' ? responseSounds('hit', c.target, weapon) : resp;
      for (var si = 0; si < salvo.length - 1; si++) {
        (function (ms) {
          later(function () {
            early.ids.forEach(function (id) { playSfx(id, { prio: 1, gain: 0.85 }); });
          }, start + ms);
        })(plan.impacts[si]);
      }
    }
    if (c.deadT) combatDestroyed[c.target.uid] = now;
    if (c.deadA) combatDestroyed[c.attacker.uid] = now;
    later(function () {
      playSfx(fireId, { prio: 1 });
      if (c.attacker.elite) playSfx('attack-elite', { prio: 2, gain: 0.45 });
      if (weapon === 'artillery' || weapon === 'cannon' || weapon === 'air') duckMusic(0.45, 900);
    }, start);
    later(function () {
      resp.ids.forEach(function (id) { playSfx(id, { prio: 1 }); });
      if (resp.elite && outcome === 'destroy') playSfx('death-elite', { prio: 2, gain: 0.5 });
    }, start + delay);
    if (c.dmgA > 0 || c.deadA) {
      // Gegenschlag: die verteidigende Einheit feuert zurueck, der Angreifer antwortet.
      var cw = weaponClass(c.target);
      var cfire = fireSoundFor(cw, c.target);
      var cout = c.deadA ? 'destroy' : 'hit';
      var cresp = responseSounds(cout, c.attacker, cw);
      if (cfire === 'fire-panzer') cfire = resolveVariant('fire-panzer');
      plan.counter = { weapon: cw, fire: cfire, outcome: cout, response: cresp.ids.slice() };
      var csalvo = CANNON_SALVOS[cfire] || [0];
      var cstart = start + delay + 380;
      var cdelay = Math.min(impactDelay(cw, cfire), 800);
      if (csalvo.length > 1) {
        plan.counter.impacts = csalvo.map(function (ms) { return delay + 380 + ms + cdelay; });
        var cearly = cout === 'destroy' ? responseSounds('hit', c.attacker, cw) : cresp;
        for (var ci = 0; ci < csalvo.length - 1; ci++) {
          (function (ms) {
            later(function () {
              cearly.ids.forEach(function (id) { playSfx(id, { prio: 1, gain: 0.8 }); });
            }, start + ms);
          })(plan.counter.impacts[ci]);
        }
      }
      later(function () { playSfx(cfire, { prio: 2, gain: 0.8 }); }, cstart);
      later(function () {
        cresp.ids.forEach(function (id) { playSfx(id, { prio: 1, gain: 0.9 }); });
        if (cresp.elite && cout === 'destroy') playSfx('death-elite', { prio: 2, gain: 0.5 });
      }, cstart + csalvo[csalvo.length - 1] + cdelay);
    }
    lastAttackHadImpact = true;
    lastAttackAt = now + start + delay;
    if (typeof window !== 'undefined' && window.__DC_COMBAT_LOG) window.__DC_COMBAT_LOG.push(plan);
    return plan;
  }
  /** True, wenn die Zerstoerung dieser Einheit schon als Kampfantwort erklang. */
  function combatDeathHandled(uid) {
    var t = uid && combatDestroyed[uid];
    if (!t) return false;
    if (Date.now() - t > 6000) { delete combatDestroyed[uid]; return false; }
    delete combatDestroyed[uid];
    return true;
  }

  function optsForceHit(def) { return !!(def && def._forceHit); }

  /**
   * v0.752: Einheitentyp fuer Vorbereitungs- und Ladegeraeusche.
   * Luft > Artillerie > Panzer > Aufklaerung > Fahrzeug > Unterstuetzung > Infanterie; reine Elite ohne Grundtyp = elite.
   */
  function cueBucket(def) {
    var tags = tagsOf(def);
    var order = [
      [['luftschlag', 'luft'], 'luft'],
      [['artillerie'], 'artillerie'],
      [['panzer'], 'panzer'],
      [['aufklaer', 'aufklär'], 'aufklaerung'],
      [['fahrzeug'], 'fahrzeug'],
      [['unterstuetz', 'unterstütz'], 'unterstuetzung'],
      [['infanterie'], 'infanterie']
    ];
    for (var i = 0; i < order.length; i++) {
      var keys = order[i][0];
      if (tags.some(function (t) { return keys.some(function (k) { return t.indexOf(k) >= 0; }); })) return order[i][1];
    }
    if (tags.some(function (t) { return t.indexOf('elite') >= 0; })) return 'elite';
    return 'infanterie';
  }
  var lastPrepAt = 0;
  var lastPrepUid = null;
  /**
   * v0.752: Kurze Hinweise fuer den menschlichen Spieler.
   * step 'prep' = eigene Einheit ausgewaehlt (Vorbereitung, z. B. Panzer faehrt auf),
   * step 'load' = Angriff angeklickt (Laden/Durchladen),
   * step 'fire' = gueltiges Ziel gewaehlt bzw. Angriff sofort ausgefuehrt (Feuer + Einschlag, vorhandene Angriffsklaenge).
   * @returns {string|null} gespielte Klang-ID (Basis)
   */
  function playUnitCue(step, def, uid) {
    try {
      if (step === 'fire') {
        playForCard('attack', def);
        return 'attack';
      }
      if (step !== 'prep' && step !== 'load') return null;
      var now = Date.now();
      if (step === 'prep') {
        // Doppelklick/erneutes Oeffnen derselben Einheit kurz hintereinander nicht doppelt.
        if (uid != null && uid === lastPrepUid && now - lastPrepAt < 450) return null;
        if (now - lastPrepAt < 120) return null;
        lastPrepAt = now; lastPrepUid = uid == null ? null : uid;
      }
      var id = (step === 'prep' ? 'prep-' : 'load-') + cueBucket(def);
      playSfx(id, { prio: step === 'prep' ? 3 : 2, gain: step === 'prep' ? 0.8 : 0.9 });
      return id;
    } catch (e) { return null; }
  }

  function playEvent(ev) {
    if (!ev) return;
    try {
      var kind = ev.kind;
      var def = ev._def || null;
      if (!def && ev.cardId && global.DC_CATALOG && DC_CATALOG.cards) {
        for (var i = 0; i < DC_CATALOG.cards.length; i++) {
          if (DC_CATALOG.cards[i].id === ev.cardId) { def = DC_CATALOG.cards[i]; break; }
        }
      }
      if (!def && ev.name) def = { name: ev.name, tags: [], image: ev.image };
      if (kind === 'destroy') {
        var recent = Date.now() - lastAttackAt < 2800;
        if (!(recent && lastAttackHadImpact)) {
          playSfx(pickByTag(tagsOf(def), HIT_BY_TAG, 'hit'), { prio: 1 });
        }
        playForCard('death', def || { tags: ['infanterie'] });
        duckMusic(0.3, 500);
      } else if (kind === 'draw') {
        playSfx('draw', { prio: 3, gain: 0.75 });
      } else if (kind === 'attack') {
        // already handled via action; optional
      } else if (kind === 'deploy') {
        // already via PLAY
      } else if (kind === 'equip') {
        playSfx('equip', { prio: 2 });
      } else if (kind === 'coin') {
        playSfx('coin', { prio: 2 });
      } else if (kind === 'vp' || kind === 'trophy') {
        playSfx('trophy', { prio: 1 });
        duckMusic(0.5, 1000);
      } else if (kind === 'spell' || kind === 'instant') {
        playSfx('cast-einsatz', { prio: 2 });
      } else if (kind === 'shout') {
        playSfx('ui-click', { prio: 3 });
      }
    } catch (e) {}
  }

  function notifyGameEnd(winnerIsYou) {
    playSfx(winnerIsYou ? 'win' : 'lose', { prio: 1, duck: 0.7, duckMs: 2000 });
  }


  function stopSfx() {
    sfxBusy.forEach(function (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} });
    sfxBusy = [];
    clearCombatTimers();
    combatDestroyed = {};
    lastAttackAt = 0; lastAttackHadImpact = false; lastSelectAt = 0;
    [document.getElementById('bgm'), document.getElementById('bgm-battle')].forEach(function (a) {
      if (a && a._dcDuckTimer) { clearTimeout(a._dcDuckTimer); a._dcDuckTimer = null; }
    });
  }
  function refreshVolumes() {
    // Update already-playing effects too; zero must silence immediately.
    Object.keys(cache).forEach(function (id) {
      try { cache[id].volume = vol(); } catch (e) {}
    });
    [titleEl, tableEl, document.getElementById('bgm'), document.getElementById('bgm-battle')].forEach(function (a) {
      try { if (a) a.volume = vol(); } catch (e) {}
    });
    sfxBusy.forEach(function (a) {
      try { a.volume = Math.min(1, sfxVol() * a._sfxGain); } catch (e) {}
    });
  }

  global.DCAudio = {
    title: TITLE,
    table: TABLE,
    sfx: SFX,
    refreshVolumes: refreshVolumes,
    stopSfx: stopSfx,
    sfxEmbed: sfxEmbed,
    preload: function () { preload(); preloadSfx(); },
    playTitle: playTitle,
    playSetup: playSetup,
    playOnly: playOnly,
    playFrom: playFrom,
    playTable: playTable,
    stopTable: stopTable,
    playSfx: playSfx,
    playForCard: playForCard,
    playUnitCue: playUnitCue,
    playCombat: playCombat,
    combatDeathHandled: combatDeathHandled,
    weaponClass: weaponClass,
    targetClass: targetClass,
    responseSounds: responseSounds,
    cueBucket: cueBucket,
    musicBase: MUSIC_BASE,
    sfxBase: SFX_BASE,
    playEvent: playEvent,
    notifyGameEnd: notifyGameEnd,
    duckMusic: duckMusic,
    nextTable: nextTable,
    unitBucket: unitBucket
  };
})(window);
