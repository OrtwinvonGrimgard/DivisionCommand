/**
 * v0.736: Bot-KI-Tests (Flügelspiel L/R, Stellungswechsel & Schleifenschutz,
 * Umgruppieren, Reaktionsfenster, 3 Schwierigkeitsstufen Rekrut/Veteran/Generalstab,
 * Determinismus).
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const L = require('../scripts/nation_pools/load_game.js');

function boot(seedVal = 736) {
  const w = L.loadGame({ quiet: true });
  let s = seedVal >>> 0;
  const SM = Object.create(Math);
  SM.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  vm.runInNewContext(
    fs.readFileSync(path.join(L.WEB, 'js/ai/bot.js'), 'utf8'),
    { window: w, console: { log() {}, warn() {} }, Math: SM, JSON, Object, Array, String, Number, Error, WeakMap }
  );
  vm.runInNewContext(
    fs.readFileSync(path.join(L.WEB, 'js/ai/bot-seq.js'), 'utf8'),
    { window: w, console: { log() {}, warn() {} }, Math: SM, JSON, Object, Array, String, Number, Error }
  );
  const Bot = w.DCBot, Seq = w.DCBotSeq, C = w.DC_CATALOG.cards;
  const plain = C.filter((c) => c.typ === 'Einheit' && !(c.effects || []).length && !(c.keywords || []).length && Number(c.ap) <= 2 && Number(c.atk) >= 1);
  const mover = C.find((c) => c.typ === 'Einheit' && (c.keywords || []).includes('Stellungswechsel'));
  assert.ok(plain.length >= 3, 'genug einfache Einheiten im Katalog');
  assert.ok(mover, 'Einheit mit Stellungswechsel im Katalog');
  const eng = L.newMatch(w, 'Steinmark', seedVal);
  L.clearBoard(eng);
  eng.state.players.forEach((p) => { p.hand = []; p.deck = []; p.grave = []; p.ap = 5; p.flags = p.flags || {}; p.doctrines = []; });
  eng.state.pending = null;
  eng.state.turn = 6;
  eng.state.active = 0;
  eng.state.phase = 'main';
  return { w, eng, Bot, Seq, plain, mover };
}

// 1. Flügelspiel: Gegner auf L → Bot blockt L statt blind C zu wählen
{
  const { eng, Bot, plain } = boot(7361);
  Bot.setDifficulty('veteran');
  L.put(eng, 1, plain[0].id, 'L', 0);
  const card = eng.instFromId(plain[1].id, 0);
  eng.player(0).hand = [card];
  eng.player(0).ap = 5;
  const a1 = Bot.step(eng, 0, {});
  assert.equal(a1.type, 'PLAY', 'Bot spielt Einheit aus');
  assert.ok(eng.dispatch(a1).ok);
  const a2 = Bot.step(eng, 0, {});
  assert.equal(a2.type, 'RESOLVE_PENDING');
  assert.equal(a2.slot && a2.slot.section, 'L', 'Bot blockt gegnerischen Durchbruch auf Flügel L');
  console.log('ok v0.736 Flügelspiel: Bot blockt Gegner auf L');
}

// 2. Flügelspiel: 3 Einheiten auf leerem Brett → Bot verteilt auf L, C, R (kein Stapeln im Zentrum)
{
  const { eng, Bot, plain } = boot(7362);
  Bot.setDifficulty('veteran');
  eng.player(0).hand = [
    eng.instFromId(plain[0].id, 0),
    eng.instFromId(plain[1].id, 0),
    eng.instFromId(plain[2].id, 0)
  ];
  eng.player(0).ap = 10;
  let guard = 0;
  while (eng.player(0).hand.length > 0 && guard++ < 15) {
    const a = Bot.step(eng, 0, {});
    if (a.type === 'END_TURN') break;
    assert.ok(eng.dispatch(a).ok, 'Aktion legal: ' + a.type);
  }
  const secs = new Set(eng.frontList(eng.player(0)).map((l) => l.section));
  assert.equal(secs.size, 3, 'Bot bespielt alle 3 Abschnitte (L, C, R), erhalten: ' + [...secs].join(','));
  console.log('ok v0.736 Flügelspiel: Verteilung über L, C, R');
}

// 3. Stellungswechsel + Schleifenschutz
{
  const { eng, Bot, plain, mover } = boot(7363);
  Bot.setDifficulty('veteran');
  const mv = L.put(eng, 0, mover.id, 'C', 0);
  mv.attackUsed = true;
  L.put(eng, 0, plain[0].id, 'C', 1);
  L.put(eng, 1, plain[1].id, 'L', 0); // Gegner droht Durchbruch auf L
  eng.player(0).ap = 0;
  const a1 = Bot.step(eng, 0, {});
  assert.equal(a1.type, 'KW_MOVE', 'Bot nutzt Stellungswechsel zum Blocken auf L');
  assert.equal(a1.slot.section, 'L');
  assert.ok(eng.dispatch(a1).ok);

  // Nächster Zug: auch wenn C nun leer wäre, soll Schleifenschutz ein sofortiges Zurück-Oszillieren verhindern
  // solange kein neuer gegnerischer Durchbruch auf C droht.
  eng.state.turn += 1;
  eng.player(0).front.C[1] = null;
  eng.player(1).front.L[0] = null; // kein Feind mehr auf L oder C
  mv.attackUsed = true;
  const a2 = Bot.step(eng, 0, {});
  assert.notEqual(a2.type, 'KW_MOVE', 'Schleifenschutz verhindert sofortiges Zurückziehen L->C ohne neuen Durchbruch');
  console.log('ok v0.736 Stellungswechsel & Schleifenschutz');
}

// 4. Umgruppieren (kw-swap): taktische Wahl statt blindem Tausch
{
  const { eng, Bot, plain } = boot(7364);
  Bot.setDifficulty('generalstab');
  const weak = L.put(eng, 0, plain[0].id, 'L', 0);
  weak.def = 1; // angeschlagene aufgedeckte Einheit auf bedrohtem Flügel L
  const hidden = L.put(eng, 0, plain[1].id, 'R', 0);
  hidden.facedown = true; // verdeckte Einheit auf sicherem Flügel R
  L.put(eng, 1, plain[2].id, 'L', 0); // Gegner auf L
  eng.state.pending = eng._sealPending({
    kind: 'kw-swap', player: 0, uid: weak.uid,
    prompt: 'Umgruppieren',
    choices: [
      { target: hidden.uid, label: 'Verdeckt R1' },
      { target: 'kw:none', label: 'Nicht tauschen' }
    ]
  });
  const a = Bot.step(eng, 0, {});
  assert.equal(a.type, 'RESOLVE_PENDING');
  assert.equal(a.target, hidden.uid, 'angeschlagene Einheit tauscht aus bedrohtem Abschnitt L auf sicheren Abschnitt R');
  console.log('ok v0.736 Umgruppieren: taktische Wahl');
}

// 5. 3 Schwierigkeitsstufen: Rekrut, Veteran, Generalstab + UI-Settings + Determinismus
{
  const { eng, Bot, Seq, plain } = boot(7365);
  assert.ok(Bot.DIFFICULTIES.rekrut && Bot.DIFFICULTIES.veteran && Bot.DIFFICULTIES.generalstab, 'alle 3 Stufen definiert');

  Bot.setDifficulty('rekrut');
  assert.equal(Bot.cfg.difficulty, 'rekrut');
  assert.equal(Number(Bot.cfg.kwMove), 0);
  assert.equal(Number(Bot.cfg.lookahead), 0);
  assert.ok(Number(Bot.cfg.flankWeight) < 0.5);

  Bot.setDifficulty('veteran');
  assert.equal(Bot.cfg.difficulty, 'veteran');
  assert.equal(Number(Bot.cfg.kwMove), 2);
  assert.equal(Number(Bot.cfg.lookahead), 1);

  Bot.setDifficulty('generalstab');
  assert.equal(Bot.cfg.difficulty, 'generalstab');
  assert.equal(Number(Bot.cfg.kwMove), 2);
  assert.ok(Number(Bot.cfg.flankWeight) > 1.2);
  assert.ok(Number(Bot.cfg.mistakeNoise) < 0.5);
  assert.equal(Number(Bot.cfg.reactionSkill), 1);

  // Slot-Bewertung unterscheidet sich klar zwischen Rekrut und Generalstab
  L.put(eng, 1, plain[0].id, 'R', 0);
  Bot.setDifficulty('rekrut');
  const sRek = Bot.scoreDeploySlot(eng, 0, { section: 'R', row: 0 }, plain[1]);
  Bot.setDifficulty('generalstab');
  const sGen = Bot.scoreDeploySlot(eng, 0, { section: 'R', row: 0 }, plain[1]);
  assert.ok(sGen > sRek + 8, 'Generalstab bewertet Flanken-Block deutlich schärfer als Rekrut (' + sGen + ' vs ' + sRek + ')');

  // Determinismus bei gleichem Seed
  const runSeq = (seed) => {
    const b = boot(seed);
    b.Bot.setDifficulty('generalstab');
    b.eng.player(0).hand = [b.eng.instFromId(b.plain[0].id, 0), b.eng.instFromId(b.plain[1].id, 0)];
    b.eng.player(0).ap = 5;
    const out = [];
    for (let i = 0; i < 6; i++) {
      const a = b.Bot.step(b.eng, 0, {});
      out.push(a.type + ':' + (a.slot ? a.slot.section + a.slot.row : a.target || ''));
      if (a.type === 'END_TURN') break;
      b.eng.dispatch(a);
    }
    return out;
  };
  assert.deepEqual(runSeq(9001), runSeq(9001), 'deterministisch bei gleichem Seed');

  // DCBotSeq liest dc_bot_diff sauber
  const mem = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });
  assert.equal(Seq.readSettings(mem({ dc_bot_diff: 'rekrut' })).diff, 'rekrut');
  assert.equal(Seq.readSettings(mem({ dc_bot_diff: 'generalstab' })).diff, 'generalstab');
  assert.equal(Seq.readSettings(mem({ dc_bot_diff: 'unbekannt' })).diff, 'veteran');
  console.log('ok v0.736 Schwierigkeitsstufen & Determinismus');
}

console.log('PASS bot ai v0.736');
