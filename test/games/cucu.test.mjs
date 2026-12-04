import test from 'node:test';
import assert from 'node:assert/strict';
import game, { OPT } from '../../games/cucu/rules.js';
import { chooseMove } from '../../games/cucu/bot.js';
import ui, { colsFor } from '../../games/cucu/ui.js';
import { createMatch, replay, RuleError, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const seatsOf = (n) => Array.from({ length: n }, (_, i) => i);

/** Stato preparato: carte decise dalla prova (cards[posto]), mazzo dato, vite date. */
function rigged({ seats = 4, options = {}, cards, stock = ['C5', 'S6', 'B7'], lives, dealer }){
  const opts = resolveOptions(game, options);
  const s = structuredClone(game.setup({ seats, options: opts, rng: createRng(SEED) }));
  if (lives) s.lives = lives.slice();
  if (dealer != null) s.dealer = dealer;
  s.order = [];
  for (let k = 1; k <= seats; k++){ const p = (s.dealer + k) % seats; if (s.lives[p] > 0) s.order.push(p); }
  s.cards = Array(seats).fill(null);
  s.order.forEach((p) => { s.cards[p] = cards[p]; });
  s.stock = stock.slice();
  s.shown = Array(seats).fill(false); s.acts = Array(seats).fill(null);
  s.phase = 'giro'; s.turn = s.order[0]; s.summary = null; s.last = null; s.final = false;
  return s;
}
const run = (s, moves) => moves.reduce((st, [seat, type]) => game.apply(st, seat, { type }), s);

/** Gioca fino alla fine; pick(legal, seat, m) sceglie la mossa. */
function playOut(m, pick){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    const seat = turn ?? seatsOf(m.seats).find((i) => m.legal(i).length);
    assert.ok(seat != null, 'partita ferma: nessuno può muovere');
    m.act(seat, pick(m.legal(seat), seat, m));
    assert.ok(++guard < 20000, 'la partita non finisce');
  }
  return m.status().result;
}

test('cucù: distribuzione, una carta a testa, mazziere ultimo, comincia il posto 0', () => {
  for (let n = 3; n <= 20; n++){
    const s = createMatch(game, { seats: n, seed: seedOf(n) }).state();
    assert.equal(s.dealer, n - 1);
    assert.deepEqual(s.order, seatsOf(n));
    assert.equal(s.turn, 0);
    assert.ok(s.cards.every((c) => typeof c === 'string'));
    assert.equal(s.stock.length, 40 - n);
    assert.equal(new Set([...s.stock, ...s.cards]).size, 40, 'mazzo da 40 senza doppioni');
    assert.deepEqual(s.lives, Array(n).fill(3));
  }
  assert.deepEqual(createMatch(game, { seats: 5, seed: SEED, options: { vite: 5 } }).state().lives, Array(5).fill(5));
  assert.throws(() => createMatch(game, { seats: 2, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 21, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 4, seed: SEED, options: { vite: 4 } }), RuleError);
});

test('cucù: mosse valide, solo a chi tocca; il mazziere cambia con il mazzo', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  assert.deepEqual(m.legal(0), [{ type: 'tengo' }, { type: 'scambio' }]);
  for (const p of [1, 2, 3]) assert.deepEqual(m.legal(p), []);
  assert.throws(() => m.act(1, { type: 'tengo' }), RuleError, 'non è il suo turno');
  assert.throws(() => m.act(0, { type: 'mazzo' }), RuleError, 'solo il mazziere cambia con il mazzo');
  m.act(0, { type: 'tengo' }); m.act(1, { type: 'tengo' }); m.act(2, { type: 'tengo' });
  assert.deepEqual(m.legal(3), [{ type: 'tengo' }, { type: 'mazzo' }]);
  assert.throws(() => game.apply(m.state(), 3, { type: 'scambio' }), RuleError, 'dopo il mazziere non c’è nessuno');
});

test('cucù: lo scambio con il vicino e il re che lo blocca («cucù»)', () => {
  let s = rigged({ cards: ['C2', 'S5', 'B10', 'D4'] });
  s = game.apply(s, 0, { type: 'scambio' });
  assert.deepEqual(s.cards, ['S5', 'C2', 'B10', 'D4'], 'scambio fatto: il vicino non può rifiutare');
  assert.equal(s.last.type, 'scambia');
  s = game.apply(s, 1, { type: 'scambio' });
  assert.deepEqual(s.cards, ['S5', 'C2', 'B10', 'D4'], 'il re blocca lo scambio');
  assert.equal(s.last.type, 'cucu');
  assert.ok(s.shown[2], 'il re si mostra');
  assert.equal(game.view(s, null).players[2].card, 'B10', 'la TV vede il re mostrato');
  assert.equal(game.view(s, null).players[1].card, null, 'non la carta di chi ha chiesto');
  assert.equal(s.turn, 2);
});

test('cucù: chi ha il re può comunque scambiare (nessuna fonte lo vieta)', () => {
  let s = rigged({ cards: ['C10', 'S5', 'B3', 'D4'] });
  s = game.apply(s, 0, { type: 'scambio' });
  assert.deepEqual(s.cards.slice(0, 2), ['S5', 'C10']);
});

test('cucù: il mazziere taglia il mazzo; se esce un re tiene la sua carta', () => {
  let s = rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['C3', 'S2'] });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.equal(s.cards[3], 'C3', 'prende la carta del mazzo');
  assert.equal(s.phase, 'scoperta');
  assert.deepEqual(s.summary.losers, [3], 'il 3 è il più basso');
  let k = rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['S10', 'C3'] });
  k = run(k, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.equal(k.cards[3], 'D1', 'con il re dal mazzo tiene la sua');
  assert.equal(k.cut, 'S10');
  assert.equal(game.view(k, null).cut, 'S10', 'il re pescato si vede');
  assert.deepEqual(k.summary.losers, [3]);
  assert.deepEqual(k.lives, [3, 3, 3, 2]);
});

test('cucù: la carta più bassa perde una vita, a pari merito tutti; ordine dall’asso al re', () => {
  let s = rigged({ cards: ['C1', 'S8', 'B9', 'D10'] });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(s.summary.low, 1, 'l’asso è la carta più bassa');
  assert.deepEqual(s.lives, [2, 3, 3, 3]);
  let f = rigged({ cards: ['C8', 'S9', 'B10', 'D8'] });
  f = run(f, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(f.summary.losers, [0, 3], 'i due fanti: fante sotto cavallo e re');
  assert.deepEqual(f.lives, [2, 3, 3, 2]);
  let t = rigged({ cards: ['C7', 'S6', 'B5', 'D5'] });
  t = run(t, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(t.summary.losers, [2, 3], 'parità tra semi diversi: il seme non conta');
});

test('cucù: eliminazione, chi è fuori non riceve carte, vince l’ultimo rimasto', () => {
  let s = rigged({ cards: ['C1', 'S8', 'B9', 'D10'], lives: [1, 3, 3, 1] });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(s.summary.out, [0]);
  assert.equal(s.final, false);
  s = game.apply(s, 2, { type: 'avanti' });
  assert.equal(s.dealer, 1, 'il mazzo passa al primo ancora in gioco dopo il mazziere (3 → 0 fuori → 1)');
  assert.deepEqual(s.order, [2, 3, 1]);
  assert.equal(s.cards[0], null, 'chi è fuori non ha carta');
  assert.deepEqual(game.legal(s, 0), [], 'chi è fuori non gioca');
  // ultima mano: in due
  let e = rigged({ cards: [null, 'S2', null, 'D9'], lives: [0, 1, 0, 2], dealer: 3 });
  e = run(e, [[1, 'tengo'], [3, 'tengo']]);
  assert.ok(e.final);
  assert.deepEqual(e.summary.winners, [3]);
  assert.equal(game.status(e).over, false, 'la scoperta resta in vista fino ad «avanti»');
  e = game.apply(e, 0, { type: 'avanti' });
  const r = game.status(e);
  assert.ok(r.over);
  assert.deepEqual(r.result.winners, [3]);
  assert.equal(r.result.ranking[0], 3);
  assert.equal(r.result.draw, false);
});

test('cucù: pari all’ultima vita — si rigioca (predefinito) oppure vincono insieme', () => {
  const cards = [null, 'S2', 'C2', null];
  let s = rigged({ cards, lives: [0, 1, 1, 0], dealer: 2 });
  s = run(s, [[1, 'tengo'], [2, 'tengo']]);
  assert.ok(s.summary.replay);
  assert.deepEqual(s.lives, [0, 1, 1, 0], 'nessuno perde: si rigioca');
  assert.equal(s.final, false);
  let t = rigged({ cards, lives: [0, 1, 1, 0], dealer: 2, options: { ultimaParita: OPT.insieme } });
  t = run(t, [[1, 'tengo'], [2, 'tengo'], [0, 'avanti']]);
  const r = game.status(t).result;
  assert.deepEqual(r.winners, [1, 2]);
  assert.ok(r.draw);
});

test('cucù: varianti — mazziere con il re, asso di denari, re di denari', () => {
  // la variante agisce alla distribuzione: il re al mazziere chiude subito la mano
  const opts = resolveOptions(game, { mazziereRe: true });
  let found2 = null;
  for (let k = 1; k < 400 && !found2; k++){
    const st = game.setup({ seats: 4, options: opts, rng: createRng(seedOf(k)) });
    if (st.phase === 'scoperta') found2 = st;
  }
  assert.ok(found2, 'qualche distribuzione dà il re al mazziere');
  assert.equal(Number(found2.cards[found2.dealer].slice(1)), 10);
  assert.equal(found2.last.type, 'mazziere-re');
  assert.ok(found2.shown[found2.dealer]);
  assert.ok(found2.acts.every((a) => a == null), 'nessuno scambio');
  let a = rigged({ cards: ['D1', 'S1', 'B9', 'D9'], options: { assoDenari: true } });
  a = run(a, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(a.lives, [1, 2, 3, 3], 'l’asso di denari toglie due vite, l’altro asso una');
  let d = rigged({ cards: ['C2', 'D10', 'B9', 'S9'], lives: [3, 2, 3, 3], options: { dieciDenari: true } });
  d = run(d, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(d.lives, [2, 3, 3, 3], 'il re di denari regala una vita');
  let full = rigged({ cards: ['C2', 'D10', 'B9', 'S9'], options: { dieciDenari: true } });
  full = run(full, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(full.lives[1], 3, 'chi ha tutte le vite non ne guadagna');
  let off = rigged({ cards: ['D1', 'S1', 'B9', 'D9'] });
  off = run(off, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(off.lives, [2, 2, 3, 3], 'senza variante l’asso di denari vale come gli altri');
});

test('cucù: viste — la propria carta sì, quelle altrui solo alla scoperta; il mazziere guarda al suo turno', () => {
  for (const n of [3, 4, 5, 8, 13, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 40) });
    let guard = 0;
    while (!m.status().over && guard++ < 160){
      const st = m.state();
      const open = st.phase === 'scoperta';
      for (const seat of [null, ...seatsOf(n)]){
        const v = m.view(seat);
        const json = JSON.stringify(v);
        assert.ok(!json.includes('"stock"') && !json.includes('rng'), 'mai il mazzo');
        for (const c of st.stock) if (c !== st.cut) assert.ok(!json.includes(`"${c}"`), `carta del mazzo ${c} visibile`);
        for (let p = 0; p < n; p++){
          const c = st.cards[p];
          if (!c || open || st.shown[p]) continue;
          if (seat === p && !(p === st.dealer && st.turn !== p)) assert.equal(v.card, c, 'la propria carta');
          else assert.ok(!json.includes(`"${c}"`), `carta di ${p} visibile a ${seat}`);
        }
        if (open && seat == null) for (const p of st.order) assert.equal(v.players[p].card, st.cards[p], 'alla scoperta si vede tutto');
      }
      const seat = m.status().turn ?? 0;
      m.act(seat, m.legal(seat)[guard % m.legal(seat).length]);
    }
  }
});

test('cucù: partite complete casuali e con il computer, da 3 a 20 giocatori, e replay', () => {
  for (let n = 3; n <= 20; n++){
    for (const [k, mode] of [[0, 'caso'], [1, 'facile'], [2, 'normale'], [3, 'bravo']]){
      const seed = seedOf(n * 10 + k);
      const options = k === 1 ? { vite: 5, dieciDenari: true } : k === 2 ? { assoDenari: true, mazziereRe: true } : k === 3 ? { ultimaParita: OPT.insieme } : {};
      const m = createMatch(game, { seats: n, seed, options });
      const rng = createRng(seedOf(n * 10 + k + 5));
      let lifeTotal = m.state().lives.reduce((a, b) => a + b, 0);
      const result = playOut(m, (legal, seat, mm) => {
        if (mode === 'caso') return legal[rng.int(legal.length)];
        const mv = chooseMove(mm.view(seat), legal, { level: mode, rnd: rng.next });
        assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(mv)), 'il computer sceglie una mossa valida');
        const total = mm.state().lives.reduce((a, b) => a + b, 0);
        if (!options.dieciDenari) assert.ok(total <= lifeTotal, 'le vite non crescono'); lifeTotal = total;
        return mv;
      });
      assert.ok(result.winners.length >= 1);
      assert.equal(result.ranking.length, n);
      assert.equal(new Set(result.ranking).size, n);
      if (!result.draw) assert.ok(result.lives[result.winners[0]] > 0, 'il vincitore ha ancora vite');
      const again = replay(game, { seats: n, options, seed, log: m.log() });
      assert.deepEqual(again.status(), m.status(), 'il replay dà lo stesso risultato');
    }
  }
});

test('cucù: apply non modifica lo stato in ingresso; stato solo JSON; mosse sconosciute rifiutate', () => {
  const m = createMatch(game, { seats: 5, seed: SEED });
  const before = JSON.stringify(m.state());
  const after = game.apply(m.state(), 0, { type: 'scambio' });
  assert.equal(JSON.stringify(m.state()), before);
  assert.deepEqual(JSON.parse(JSON.stringify(after)), after);
  assert.throws(() => game.apply(m.state(), 0, { type: 'vola' }), RuleError);
  assert.throws(() => game.apply(m.state(), 0, { type: 'avanti' }), RuleError, 'la mano non è finita');
  assert.throws(() => m.act(0, { type: 'tengo', extra: 1 }), RuleError, 'solo mosse in forma esatta');
});

test('cucù: il computer non chiede lo scambio a chi ha mostrato il re e tiene il re', () => {
  let s = rigged({ cards: ['C2', 'S10', 'B3', 'D4'] });
  s = game.apply(s, 0, { type: 'scambio' });                 // cucù: il posto 1 mostra il re
  const v1 = game.view(s, 1);
  assert.deepEqual(chooseMove(v1, game.legal(s, 1), { level: 'normale', rnd: () => 0.5 }), { type: 'tengo' }, 'tiene il re');
  const t = rigged({ cards: ['C2', 'S10', 'B3', 'D4'] });
  t.shown[1] = true;                                          // il vicino del posto 0 ha già mostrato il re
  assert.deepEqual(chooseMove(game.view(t, 0), game.legal(t, 0), { level: 'bravo', rnd: () => 0.5 }), { type: 'tengo' });
  const low = rigged({ cards: ['C2', 'S3', 'B9', 'D4'] });
  assert.deepEqual(chooseMove(game.view(low, 0), game.legal(low, 0), { level: 'normale', rnd: () => 0.5 }), { type: 'scambio' });
  assert.equal(chooseMove(game.view(low, 1), [], {}), null);
});

// ---------- interfaccia ----------
const membersOf = (n) => seatsOf(n).map((seat) => ({ id: `g${seat}`, name: seat === 1 ? '<b>Pino' : `Gioc ${seat}`, seat, bot: null }));
const stFor = (m, seat) => ({ table: { members: membersOf(m.seats), options: m.options, game: 'cucu' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });

test('cucù: interfaccia — TV senza carte coperte, telefono con la propria, pulsanti e azioni', () => {
  const m = createMatch(game, { seats: 6, seed: SEED });
  const st = m.state();
  const tv = ui.table(stFor(m, null));
  for (const c of st.cards) assert.ok(!tv.includes(`data-card="${c}"`), 'la TV non disegna carte coperte');
  assert.ok(tv.includes('&lt;b&gt;Pino') && !tv.includes('<b>Pino'), 'i nomi sono protetti');
  assert.match(tv, /segnalini senza alcun valore/);
  assert.ok(!/soldi|scommess|vincit/i.test(tv));
  assert.ok(ui.hand(stFor(m, 2)).includes(`data-card="${st.cards[2]}"`), 'il telefono mostra la propria carta');
  assert.ok(!ui.hand(stFor(m, 5)).includes(`data-card="${st.cards[5]}"`), 'il mazziere non la vede ancora');
  const h0 = ui.hand(stFor(m, 0));
  // 10 §4: niente pulsanti «Tengo» e «Scambio»: la carta si tocca e si trascina sul posto del vicino
  assert.ok(h0.includes(`data-play="${st.cards[0]}"`), 'la propria carta si tocca e si trascina');
  assert.ok(!/data-act="(tengo|scambio)"/.test(h0));
  assert.match(ui.table(stFor(m, 0)), /data-drop="posto:1"/, 'il posto del vicino è il punto d\'arrivo dello scambio');
  assert.deepEqual(ui.act(stFor(m, 0), 'scambio'), { type: 'scambio' });
  assert.equal(ui.act(stFor(m, 1), 'scambio'), null, 'non è il suo turno');
  assert.equal(ui.act(stFor(m, 0), 'mazzo'), null);
  assert.deepEqual(ui.tap(), { sel: null });
  assert.deepEqual(ui.frames(null, stFor(m, null)).map((f) => f.ms), [0]);
  for (const p of [0, 1, 2, 3, 4]) m.act(p, { type: 'tengo' });
  assert.match(ui.hand(stFor(m, 5)), /data-act="mazzo"/);
  assert.ok(ui.hand(stFor(m, 5)).includes(`data-card="${st.cards[5]}"`), 'al suo turno il mazziere vede la carta');
  m.act(5, { type: 'tengo' });
  const open = ui.table(stFor(m, null));
  for (const c of st.cards) assert.ok(open.includes(`data-card="${c}"`), 'alla scoperta la TV mostra tutte le carte');
  assert.match(ui.hand(stFor(m, 3)), /data-act="avanti"/);
  assert.deepEqual(ui.act(stFor(m, 3), 'avanti'), { type: 'avanti' });
});

test('cucù: interfaccia — tutte le fasi con ogni numero di giocatori, fino al risultato', () => {
  assert.deepEqual([3, 4, 6, 8, 10, 12, 15, 20].map(colsFor), [3, 4, 3, 4, 5, 4, 5, 5]);
  for (const n of [3, 7, 12, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 99), options: { vite: 3 } });
    let guard = 0;
    while (!m.status().over && guard++ < 3000){
      for (const seat of [null, ...seatsOf(n)]){
        const st = stFor(m, seat);
        const html = ui.table(st) + ui.hand(st);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), html.slice(0, 200));
        for (const a of st.legal) assert.deepEqual(ui.act(st, a.type), a, 'ogni mossa valida ha il suo pulsante');
      }
      const seat = m.status().turn ?? 0;
      const legal = m.legal(seat);
      m.act(seat, chooseMove(m.view(seat), legal, { level: 'normale', rnd: () => 0.3 }));
    }
    assert.ok(m.status().over);
    for (const seat of [null, 0]){
      const res = ui.result(stFor(m, seat));
      assert.match(res, /fine-titolo/);
      assert.ok(!res.includes('undefined'));
    }
  }
});
