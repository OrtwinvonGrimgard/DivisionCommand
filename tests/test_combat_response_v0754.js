/**
 * v0.754: Abschuss nach Waffe des Angreifers, Antwort der angegriffenen Einheit nach Ergebnis
 * (Treffer, Zerstörung, abgewehrt), Zieltyp und Waffenklasse; Gegenschlag; beide Seiten.
 * Läuft über npm test von der Repo-Wurzel. Keine Produktlogik.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setup } = require('./test_audio_actions.js');
const WEB = path.join(__dirname, '../Division_Command/web');
let checks = 0;
const ok = (c, m) => { assert(c, m); checks++; };

function board(atkTag, tgtTag, tgtDef, side) {
  const h = setup('on'); const { w, eng } = h;
  const cards = w.DC_CATALOG.cards;
  const pick = (tag) => cards.find(c => c.typ === 'Einheit' && (c.tags || []).map(t => String(t).toLowerCase()).includes(tag) && !(c.effects || []).length);
  const aSide = side === 'bot' ? 1 : 0, tSide = 1 - aSide;
  const u = eng.instFromId(pick(atkTag).id, aSide); u.summonedTurn = -99; eng.player(aSide).front.C[1] = u;
  const e = eng.instFromId(pick(tgtTag).id, tSide); e.summonedTurn = -99;
  if (tgtDef) { e.def = tgtDef; e.defMax = tgtDef; }
  eng.player(tSide).front.C[1] = e;
  eng.player(aSide).ap = 10; eng.state.active = aSide; w.dcRender();
  w.__DC_SFX_LOG = []; w.__DC_COMBAT_LOG = [];
  const timers = [];
  w.setTimeout = (fn, ms) => { timers.push([fn, ms]); return timers.length; };
  w.clearTimeout = (id) => { if (timers[id - 1]) timers[id - 1][0] = () => {}; };
  const flush = () => { for (let k = 0; k < 10 && timers.length; k++) { const t = timers.splice(0); t.forEach(([fn]) => { try { fn(); } catch (err) {} }); } };
  return { h, w, eng, u, e, aSide, flush, ids: () => w.__DC_SFX_LOG.map(x => x.id), plan: () => w.__DC_COMBAT_LOG, timers };
}
function fight(b) {
  b.eng.dispatch({ type: 'ATTACK', player: b.aSide, uid: b.u.uid });
  if (b.eng.state.pending && b.eng.state.pending.kind === 'attack-target') b.eng.dispatch({ type: 'CHOOSE_TARGET', player: b.aSide, target: b.e.uid });
  b.w.dcRender(); b.w.dcPresentNewEvents();
  b.flush();
}

{
  const b = board('panzer', 'infanterie', 9);
  const A = b.w.DCAudio;
  ok(A.weaponClass({ tags: ['infanterie'] }) === 'rifle', 'Infanterie = Gewehr');
  ok(A.weaponClass({ tags: ['infanterie', 'mg'] }) === 'mg', 'MG-Tag = MG');
  ok(A.weaponClass({ tags: ['aufklaerung'] }) === 'mg', 'Aufklärung = MG/SMG');
  ok(A.weaponClass({ tags: ['fahrzeug'] }) === 'mg', 'Fahrzeug = MG');
  ok(A.weaponClass({ tags: ['panzer'] }) === 'cannon', 'Panzer = Kanone');
  ok(A.weaponClass({ tags: ['artillerie', 'steilfeuer-ii'] }) === 'artillery', 'Artillerie');
  ok(A.weaponClass({ tags: ['luft'] }) === 'air', 'Luft');
  ok(A.targetClass({ tags: ['elite', 'panzer'] }) === 'tank', 'Elite-Panzer nutzt Grundtyp Panzer');
  ok(A.targetClass({ tags: ['fahrzeug'] }) === 'vehicle' && A.targetClass({ tags: ['luft'] }) === 'aircraft', 'Fahrzeug/Luft als Zieltyp');
  const rs = (o, t, wpn) => A.responseSounds(o, t, wpn).ids.join('+');
  ok(rs('hit', { tags: ['infanterie'] }, 'rifle') === 'hit-infanterie', 'Treffer Infanterie durch Gewehr');
  ok(rs('hit', { tags: ['infanterie'] }, 'cannon') === 'hit-infanterie-schwer', 'Treffer Infanterie durch Kanone');
  ok(rs('hit', { tags: ['panzer'] }, 'mg') === 'hit-fahrzeug-leicht', 'Treffer Panzer durch MG');
  ok(rs('hit', { tags: ['panzer'] }, 'artillery') === 'hit-panzer', 'Treffer Panzer durch Artillerie');
  ok(rs('hit', { tags: ['fahrzeug'] }, 'rifle') === 'hit-fahrzeug-leicht' && rs('hit', { tags: ['fahrzeug'] }, 'cannon') === 'hit-metall', 'Treffer Fahrzeug leicht/schwer');
  ok(rs('destroy', { tags: ['infanterie'] }, 'rifle') === 'death-infanterie', 'Zerstörung Infanterie');
  ok(rs('destroy', { tags: ['infanterie'] }, 'artillery') === 'death-infanterie+hit-explosion', 'Zerstörung Infanterie durch Artillerie mit Explosion');
  ok(rs('destroy', { tags: ['panzer'] }, 'cannon') === 'death-panzer', 'Zerstörung Panzer');
  ok(rs('destroy', { tags: ['fahrzeug'] }, 'cannon').indexOf('death-fahrzeug') === 0, 'Zerstörung Fahrzeug eigener Klang');
  ok(rs('destroy', { tags: ['luft'] }, 'mg') === 'death-luft', 'Zerstörung Flugzeug eigener Klang');
  ok(rs('destroy', { tags: ['artillerie'] }, 'rifle') === 'death-artillerie', 'Zerstörung Artillerie');
  ok(rs('deflect', { tags: ['panzer'] }, 'rifle') === 'deflect-metal' && rs('deflect', { tags: ['infanterie'] }, 'mg') === 'deflect-earth' && rs('deflect', { tags: ['infanterie'] }, 'artillery') === 'deflect-heavy', 'Abprallen/Abwehr je Ziel und Waffe');
  ok(rs('hit', { tags: ['infanterie'] }, 'rifle') !== rs('destroy', { tags: ['infanterie'] }, 'rifle'), 'Zerstörung klingt anders als Treffer');
}
{
  const b = board('panzer', 'infanterie', 1);
  fight(b);
  const p = b.plan()[0];
  ok(p && /^fire-panzer/.test(p.fire) && p.outcome === 'destroy', 'Panzer zerstört: Plan ' + JSON.stringify(p));
  const ids = b.ids(); 
  ok(ids.some(id => /^fire-panzer/.test(id)), 'Abschuss fire-panzer');
  ok(!ids.some(id => /^attack-panzer/.test(id)), 'kein alter Angriffsklang mit eingebautem Einschlag');
  ok(ids.filter(id => /^death-infanterie/.test(id)).length === 1, 'Zerstörung genau einmal ' + JSON.stringify(ids));
  ok(b.eng.state.events.some(e => e.kind === 'combat-sfx' && e.combat && e.combat.deadT), 'Kampf-Klangereignis mit Zerstörung');
}
{
  const b = board('infanterie', 'infanterie', 30);
  fight(b);
  const p = b.plan()[0];
  ok(p && p.outcome === 'hit' && p.response[0] === 'hit-infanterie', 'Treffer ohne Zerstörung ' + JSON.stringify(p));
  const resp = b.ids().slice(1, 1 + p.response.length);
  ok(!resp.some(id => /^death-/.test(id)), 'Antwort auf bloßen Treffer ist kein Zerstörungsklang ' + JSON.stringify(b.ids()));
  ok(b.ids().some(id => /^fire-infanterie/.test(id)), 'Gewehrabschuss ohne Einschlag');
}
{
  const b = board('infanterie', 'panzer', 30);
  fight(b);
  const p = b.plan()[0];
  ok(p && p.response[0] === 'hit-fahrzeug-leicht', 'Gewehr gegen Panzer: leichter Metalltreffer');
  ok(p && p.counter && p.counter.weapon === 'cannon', 'Gegenschlag des Panzers mit Kanonenabschuss ' + JSON.stringify(p && p.counter));
}
{
  const b = board('artillerie', 'panzer', 30, 'bot');
  fight(b);
  const p = b.plan()[0];
  ok(p && p.weapon === 'artillery' && p.fire === 'fire-artillerie', 'Bot-Artillerie: Abschuss mit Pfeifen ohne Einschlag ' + JSON.stringify(p));
  ok(p && p.response[0] === 'hit-panzer', 'Bot-Artillerie gegen Panzer: Panzertreffer');
  ok(b.ids().some(id => /^fire-artillerie/.test(id)), 'Bot-Abschuss gespielt');
  ok(!b.ids().some(id => /^attack-artillerie/.test(id)), 'Bot spielt keinen alten Artillerieklang mit Einschlag');
}
{
  const b = board('panzer', 'infanterie', 9);
  b.w.DCAudio.playCombat({ attacker: { uid: 'a', tags: ['panzer'] }, target: { uid: 't', tags: ['infanterie'] }, dmgT: 0, dmgA: 0, deadT: false, deadA: false, blocked: true });
  const p = b.plan()[0];
  ok(p.outcome === 'deflect' && p.response[0] === 'deflect-heavy', 'abgewehrt: Abprallen statt Treffer');
}
{
  const b = board('panzer', 'infanterie', 9);
  b.w.DCAudio.playCombat({ attacker: { uid: 'a', tags: ['artillerie'] }, target: { uid: 't', tags: ['panzer'] }, dmgT: 2, dmgA: 0, deadT: false, deadA: false });
  b.w.DCAudio.stopSfx();
  b.flush();
  ok(!b.ids().some(id => /^fire-|^hit-/.test(id)), 'stopSfx stoppt geplante Abschuss-/Antwortklänge ' + JSON.stringify(b.ids()));
}
{
  const b = board('panzer', 'infanterie', 9);
  const sfx = b.w.document.getElementById('opt-sfx');
  if (sfx) sfx.value = '0';
  fight(b);
  ok(b.ids().length === 0, 'SFX 0 %: keine Kampfklänge ' + JSON.stringify(b.ids()));
}

// MG-Feuer muss im echten Katalog regelmäßig vorkommen, nicht nur bei der einzigen Karte mit MG-Tag.
{
  const b = board('infanterie', 'infanterie', 30);
  const cards = b.w.DC_CATALOG.cards.filter(c => c.typ === 'Einheit');
  const planFor = (c, extra) => b.w.DCAudio.playCombat(Object.assign({
    attacker: { uid: 'a', cardId: c.id, name: c.name, tags: (c.tags || []).slice(), klasse: c.klasse || '', typ: c.typ || '' },
    target: { uid: 't', tags: ['infanterie'] }, dmgT: 1
  }, extra || {}));
  const mg = cards.filter(c => planFor(c).fire === 'fire-mg');
  ok(mg.length >= 20, 'mindestens 20 echte Einheiten nutzen fire-mg: ' + mg.length);
  ok(mg.some(c => c.klasse === 'Infanterie' && !(c.tags || []).includes('mg')), 'Infanterie ohne MG-Tag nutzt MG-Feuer');
  ok(mg.some(c => (c.tags || []).includes('panzer')), 'leichte gepanzerte Fahrzeuge nutzen MG-Feuer');
  for (const name of ['MG-Nest', 'Maschinengewehrtrupp', 'Schnellfeuertrupp', 'Lyr Schwere Infanterie']) {
    const p = planFor({ id: 'test', name, typ: 'Einheit', tags: ['infanterie', name.includes('Schwere') ? 'schwer' : 'mittel'] });
    ok(p.fire === 'fire-mg' && p.weapon === 'mg', name + ' = MG-Feuer');
  }
  for (const c of cards.filter(c => (c.tags || []).includes('artillerie') || (c.tags || []).includes('scharfschuetze'))) {
    assert.notEqual(planFor(c).fire, 'fire-mg', c.name + ' behält eigenen Klang');
  }
  ok(true, 'Artillerie und Scharfschützen behalten eigenen Klang');
}
for (const side of ['human', 'bot']) {
  const b = board('infanterie', 'panzer', 30, side);
  const card = b.w.DC_CATALOG.cards.find(c => c.name === 'Schwere Stoßgruppe');
  ok(!!card, 'Schwere Stoßgruppe vorhanden');
  const u = b.eng.instFromId(card.id, b.aSide); u.summonedTurn = -99;
  b.eng.player(b.aSide).front.C[1] = u; b.u = u; b.w.dcRender();
  fight(b);
  ok(b.plan().length === 1 && b.plan()[0].fire === 'fire-mg', side + ': echte Stoßgruppe spielt MG-Feuer ' + JSON.stringify(b.plan()));
  ok(b.ids().includes('fire-mg'), side + ': MG-Feuer tatsächlich abgespielt');
}

// Kanonensalven: jeder Schuss hat einen passend getimten Einschlag; Zerstörung nur beim letzten.
for (const [value, wanted, shots] of [[0, 'fire-panzer', [0]], [0.5, 'fire-panzer-02', [0, 1730]], [0.9, 'fire-panzer-03', [0, 1930, 3860]]]) {
  for (const dead of [false, true]) {
    const b = board('panzer', 'infanterie', 30);
    b.timers.splice(0);
    b.w.eval('Math').random = () => value;
    const p = b.w.DCAudio.playCombat({
      attacker: { uid: 'a', tags: ['panzer'] },
      target: { uid: 't', tags: ['infanterie'] },
      dmgT: 2, dmgA: 1, deadT: dead, deadA: false
    });
    ok(p.fire === wanted, 'Kanonenvariante ' + wanted + ': ' + p.fire);
    ok(p.delay === shots[shots.length - 1] + 620, wanted + ': letzter Einschlag ' + p.delay);
    const timed = [];
    while (b.timers.length) {
      const batch = b.timers.splice(0).sort((x, y) => x[1] - y[1]);
      for (const [fn, ms] of batch) {
        const before = b.w.__DC_SFX_LOG.length;
        fn();
        b.w.__DC_SFX_LOG.slice(before).forEach(x => timed.push([x.id, ms]));
      }
    }
    const hitTimes = timed.filter(([id]) => ['hit-infanterie-schwer', 'death-infanterie', 'death-infanterie-01', 'death-infanterie-02', 'death-infanterie-03'].includes(id)).map(x => x[1]);
    ok(JSON.stringify(hitTimes) === JSON.stringify(shots.map(ms => ms + 620 + p.start)), wanted + ': Einschläge ' + JSON.stringify(timed));
    ok(timed.filter(([id]) => /^death-infanterie/.test(id)).length === (dead ? 1 : 0), wanted + ': Zerstörung höchstens einmal');
    const counter = timed.find(([id]) => /^fire-infanterie/.test(id));
    ok(counter && counter[1] === p.start + p.delay + 380, wanted + ': Gegenschlag nach letztem Einschlag');
    ok(b.ids().includes(wanted), wanted + ': Datei abgespielt');
  }
}
{
  const b = board('infanterie', 'panzer', 30);
  b.timers.splice(0);
  b.w.eval('Math').random = () => 0.5;
  const p = b.w.DCAudio.playCombat({
    attacker: { uid: 'a', tags: ['infanterie'] },
    target: { uid: 't', tags: ['panzer'] },
    dmgT: 2, dmgA: 2
  });
  ok(p.counter.fire === 'fire-panzer-02' && p.counter.impacts.length === 2, 'Gegenschlag mit Kanonensalve ' + JSON.stringify(p.counter));
  b.w.DCAudio.stopSfx();
  b.flush();
  ok(b.ids().length === 0, 'stopSfx bricht auch Kanonensalven ab');
}

// Über die LAN-Schnittstelle übertragener Kampf erreicht den Gast genau einmal.
{
  const b = board('panzer', 'infanterie', 30);
  b.eng._resolveCombat(0, b.u.uid, b.e.uid);
  const st = JSON.parse(JSON.stringify(b.eng.getStateFor(1)));
  const ev = st.events.filter(e => e.kind === 'combat-sfx');
  ok(ev.length === 1 && ev[0].combat && ev[0].combat.target.uid === b.e.uid, 'LAN: Kampfklang im Gaststand');
  b.w.dcSetState(st);
  b.w.dcPresentNewEvents();
  b.w.dcPresentNewEvents();
  b.flush();
  ok(b.plan().length === 1, 'LAN: Kampfklang genau einmal ' + JSON.stringify(b.plan()));
}

for (const n of ['fire-infanterie', 'fire-mg', 'fire-panzer', 'fire-panzer-02', 'fire-panzer-03', 'fire-artillerie', 'fire-luft', 'fire-fahrzeug', 'fire-aufklaerung-01', 'deflect-metal', 'deflect-earth', 'deflect-heavy', 'hit-infanterie-schwer', 'hit-fahrzeug-leicht', 'death-fahrzeug', 'death-luft']) {
  ok(fs.existsSync(path.join(WEB, 'assets/sfx/' + n + '.mp3')) && fs.existsSync(path.join(WEB, 'assets/sfx/ogg/' + n + '.ogg')), 'Datei ' + n);
}
console.log('PASS combat response sounds v0.754: ' + checks + ' Prüfungen bestanden');
