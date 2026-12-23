#!/usr/bin/env node
/**
 * t368 – Soforteinsätze im eigenen Zug, Fehlschläge ohne Verlust, Begründungen (Version 0.690).
 * Aufruf von der Repo-Wurzel: node tests/test_instants_t368.js
 */
'use strict';
const assert = require('assert');
const L = require('../scripts/nation_pools/load_game.js');
const w = L.loadGame({ quiet: true });
const cat = w.DC_CATALOG.cards;
let checks = 0;
const ok = (c, m) => { assert.ok(c, m); checks++; };
const idOf = (name) => { const c = cat.find((x) => x.name === name); assert.ok(c, 'Karte ' + name); return c.id; };
const unit = cat.find((c) => c.typ === 'Einheit' && (c.atk || 0) >= 2 && (c.def || 0) >= 3 && !(c.effects || []).length).id;

function board(seed) {
  const eng = L.newMatch(w, 'Steinmark', seed || 5);
  const st = eng.state; const pid = st.active; const p = eng.player(pid); const o = eng.opponent(pid);
  L.clearBoard(eng);
  L.put(eng, pid, unit, 'C', 0); L.put(eng, pid, unit, 'L', 1); L.put(eng, o.id, unit, 'C', 0); L.put(eng, o.id, unit, 'R', 1);
  st.phase = 'main'; st.pending = null; p.ap = 9; o.ap = 9; o.hand = [];
  return { eng, st, pid, p, o };
}

// 1) Pakt-Unterstützung: Ziel wählen darf nicht abstürzen (src war ein Fundort statt einer Instanz)
{
  const { eng, pid, p } = board();
  const card = eng.instFromId(idOf('Uralter Pakt'), pid); p.hand = [card];
  const r = eng.dispatch({ type: 'PLAY', player: pid, uid: card.uid });
  ok(r.ok && r.need === 'target', 'Pakt öffnet die Zielwahl');
  const tgt = eng.state.pending.choices[0].target;
  const r2 = eng.dispatch({ type: 'RESOLVE_PENDING', player: pid, target: tgt });
  ok(r2.ok && !eng.state.pending, 'Pakt-Ziel gewählt, Auswahl geschlossen');
  const src = eng.findInst(card.uid);
  ok(src && src.inst.flags.bonded === tgt, 'Pakt merkt sich die gebundene Einheit');
  ok(eng.findInst(tgt).inst.flags.pact === true, 'Pakt-Einheit markiert');
}

// 2) Fehlschlag verliert weder AP noch Karte (alle Soforteinsätze, viele Lagen)
let fails = 0; let playable = 0; let needTarget = 0; let noTarget = 0;
const instants = cat.filter((c) => c.typ === 'Soforteinsatz');
for (const d of instants) {
  for (const mode of ['voll', 'leer']) {
    const { eng, pid, p, o } = board(11);
    if (mode === 'leer') { L.clearBoard(eng); }
    const card = eng.instFromId(d.id, pid); p.hand = [card];
    const before = JSON.stringify({ ap: p.ap, hand: p.hand.map((x) => x.uid), grave: p.grave.length });
    const ex = eng.explainPlay(pid, card.uid);
    ok(typeof ex.ok === 'boolean' && (ex.ok || (ex.reason && ex.code)), d.name + ': explainPlay liefert Begründung');
    ok(JSON.stringify({ ap: p.ap, hand: p.hand.map((x) => x.uid), grave: p.grave.length }) === before, d.name + ': explainPlay ändert nichts');
    let r; try { r = eng.dispatch({ type: 'PLAY', player: pid, uid: card.uid }); } catch (e) { r = { ok: false, error: 'THROW ' + e.message }; }
    ok(!/THROW/.test(r.error || ''), d.name + ': kein Absturz (' + r.error + ')');
    if (r.ok) { if (mode === 'voll') { playable++; if (r.need) needTarget++; else noTarget++; } ok(ex.ok, d.name + ': explainPlay sagt spielbar, wenn es spielbar ist'); } else {
      fails++;
      ok(JSON.stringify({ ap: p.ap, hand: p.hand.map((x) => x.uid), grave: p.grave.length }) === before, d.name + ' (' + mode + '): nach Fehlschlag AP und Hand unverändert – ' + r.error);
      ok(!ex.ok, d.name + ': explainPlay sagt nicht spielbar, wenn es scheitert');
    }
    void o;
  }
}
ok(fails > 0, 'Fehlschläge kamen vor');
ok(playable >= 20 && needTarget >= 10 && noTarget >= 3, 'im eigenen Zug spielbar: ' + playable + ' (mit Ziel ' + needTarget + ', ohne ' + noTarget + ')');

// 3) Konkrete Karten aus dem Spieltest im eigenen Zug
for (const name of ['Abberufung', 'Befehl abzeichnen', 'Methodischer Vorstoß', 'Treueeid', 'Märtyrersegen', 'Schutzblatt', 'Zweite Linie', 'Napalm']) {
  const { eng, pid, p } = board(3);
  const card = eng.instFromId(idOf(name), pid); p.hand = [card];
  const ex = eng.explainPlay(pid, card.uid);
  ok(ex.timing === 'own', name + ': Zeitpunkt eigener Zug');
  const r = eng.dispatch({ type: 'PLAY', player: pid, uid: card.uid });
  ok(r.ok === ex.ok, name + ': Probelauf und echtes Spielen stimmen überein (' + (r.error || 'ok') + ')');
}

// 4) Begründungen
{
  const { eng, pid, p } = board();
  const card = eng.instFromId(idOf('Napalm'), pid); p.hand = [card]; p.ap = 0;
  const ex = eng.explainPlay(pid, card.uid);
  ok(!ex.ok && /Zu wenig AP/.test(ex.reason), 'AP-Mangel wird benannt: ' + ex.reason);
  const u = eng.instFromId(unit, pid); p.hand = [u]; p.ap = 9; eng.state.active = eng.opponent(pid).id;
  const ex2 = eng.explainPlay(pid, u.uid);
  ok(!ex2.ok && ex2.code === 'ONLY_INSTANT' && ex2.timing === 'reaction', 'Einheit außerhalb des eigenen Zugs: ' + ex2.reason);
  const ex3 = eng.explainPlay(pid, 'gibtsnicht');
  ok(!ex3.ok && ex3.code === 'NOT_IN_HAND', 'unbekannte Karte');
}
// 5) Verfahrensbruch ohne gültiges Ziel: AP bleiben, Karte bleibt, Begründung vorhanden
{
  const { eng, pid, p } = board(9);
  L.clearBoard(eng);
  const card = eng.instFromId(idOf('Verfahrensbruch'), pid); p.hand = [card];
  const ap0 = p.ap;
  const ex = eng.explainPlay(pid, card.uid);
  const r = eng.dispatch({ type: 'PLAY', player: pid, uid: card.uid });
  if (!r.ok) { ok(p.ap === ap0 && p.hand.some((c) => c.uid === card.uid), 'Verfahrensbruch ohne Ziel: AP und Karte zurück'); ok(!ex.ok && ex.reason, 'Grund: ' + ex.reason); } else ok(ex.ok, 'Verfahrensbruch spielbar');
}
// 6) Reaktion: Gegner am Zug, Soforteinsatz ohne Ziel mit AP-Reserve spielbar
{
  const { eng, pid, p, o } = board(5);
  eng.state.active = o.id; p.ap = 4;
  let any = 0;
  for (const d of instants) { const c = eng.instFromId(d.id, pid); p.hand = [c]; const ex = eng.explainPlay(pid, c.uid); if (ex.ok) { any++; ok(ex.timing === 'reaction', 'Reaktion: ' + d.name); } }
  ok(any >= 1, 'außerhalb des eigenen Zugs sind Soforteinsätze spielbar (' + any + ')');
}

// 7) Playtest-Logger: Kartennamen, Kontext, Ablehnungen der Oberfläche
{
  const vm = require('vm'); const fs = require('fs'); const path = require('path');
  const win = { DCPlayStore: { uid: (p) => p + '-t368', put: () => Promise.resolve() } };
  win.window = win;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Division_Command', 'web', 'js', 'playtest', 'logger.js'), 'utf8'), { window: win, globalThis: win, console, setTimeout: () => 0, Date, JSON });
  const Lg = win.DCPlayLogger;
  ok(Lg && typeof Lg.recordReject === 'function' && typeof Lg.actionContext === 'function', 'Logger bietet recordReject und actionContext');
  const { eng, pid, p } = (() => { const b = board(5); return { eng: b.eng, pid: b.pid, p: b.p }; })();
  Lg.beginMatch({ engine: eng, mode: 'bot', you: pid });
  const card = eng.instFromId(idOf('Napalm'), pid); p.hand = [card];
  const meta = Lg.actionContext(eng, { type: 'PLAY', player: pid, uid: card.uid });
  ok(meta.card === 'Napalm' && meta.ctx.timing === 'own' && meta.ctx.phase === 'main' && meta.ctx.hand.length === 1 && meta.ctx.apBefore === p.ap, 'Kontext vor dem Spielen: Name, Zeitpunkt, Phase, Hand, AP');
  Lg.recordAction({ engine: eng, action: { type: 'PLAY', player: pid, uid: card.uid }, result: { ok: true, need: 'target' }, actor: 'human', card: meta.card, ctx: meta.ctx });
  Lg.recordReject({ engine: eng, action: { type: 'PLAY', player: pid, uid: card.uid }, reason: 'Zu wenig AP (0/3)', code: 'AP', via: 'bar', card: 'Napalm', ctx: meta.ctx });
  const turns = Lg.getCurrent().turns;
  ok(turns.length === 2 && turns[0].card === 'Napalm' && turns[0].ctx.hand[0] === 'Napalm', 'recordAction speichert Kartenname und Kontext');
  ok(turns[1].ui === true && turns[1].via === 'bar' && turns[1].result.ok === false && turns[1].result.error === 'Zu wenig AP (0/3)' && turns[1].card === 'Napalm', 'recordReject speichert die Begründung der Oberfläche');
}
// 8) Oberfläche: Zoom in Auswahldialogen, Leiste, Begründungen sind verdrahtet
{
  const fs = require('fs'); const path = require('path');
  const app = fs.readFileSync(path.join(__dirname, '..', 'Division_Command', 'web', 'js', 'ui', 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'Division_Command', 'web', 'css', 'app.css'), 'utf8');
  ok(/function bindDialogZoom/.test(app) && /bindDialogZoom\(ov/.test(app), 'Zoom-Bindung in den Auswahldialogen');
  ok((app.match(/bindDialogZoom\(ov/g) || []).length >= 3, 'Zielwahl, Reaktionsfenster und Bot-Reaktion sind vergrößerbar');
  ok(/overDialog: true/.test(app) && /#inspect\.over-dialog \{ z-index: 95 !important/.test(css), 'große Karte liegt über dem Dialog');
  ok(/function playInstantFlow/.test(app) && /explainPlay/.test(app) && /id = 'instant-bar'/.test(app), 'Soforteinsatz-Leiste mit Begründung');
  ok(/DCPlayLogger\.recordReject/.test(app) && /function renderLog/.test(app), 'Ablehnungen gehen ins Protokoll und ins Playtest-Log');
}
console.log('test_instants_t368: ' + checks + ' Prüfungen, ' + playable + ' im eigenen Zug spielbar (' + needTarget + ' mit Ziel / ' + noTarget + ' ohne), ' + fails + ' Fehlschläge ohne Verlust');
