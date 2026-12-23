import test from 'node:test';
import assert from 'node:assert/strict';
import scopa, { captures, primiera, scoreDeal } from '../../games/scopa/rules.js';
import { chooseMove } from '../../games/scopa/bot.js';
import ui, { disponi, scenePresa } from '../../games/scopa/ui.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40, rankOf } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => k.toString(16).padStart(32, '0');
const play = (card, ...take) => ({ type: 'gioca', card, take });

/** Stato costruito a mano (due giocatori, mazzo finito se non detto altrimenti). */
const state = (over = {}) => ({ n: 2, options: { punti: 11, treRe: true }, phase: 'play', dealer: 1, turn: 0, dealNo: 1, moveNo: 0,
  stock: [], hands: [[], []], table: [], won: [[], []], sweeps: [0, 0], lastTaker: null, last: null,
  scores: [0, 0], summary: null, rng: [1, 2, 3, 4], ...over });

const allCards = (s) => [...s.stock, ...s.hands.flat(), ...s.table, ...s.won.flat()];
function checkCards(s){
  const all = allCards(s);
  assert.equal(all.length, 40, 'le carte sono sempre 40');
  assert.equal(new Set(all).size, 40, 'nessuna carta doppia');
}

/** Gioca fino alla fine; pick(legal, seat) sceglie la mossa. Tra le smazzate il posto 0 dà le carte. */
function playOut(m, pick = (legal) => legal[0], each = () => {}){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    if (turn == null) m.act(0, { type: 'avanti' }); else m.act(turn, pick(m.legal(turn), turn));
    each(m);
    assert.ok(++guard < 5000, 'la partita non finisce');
  }
  return m.status().result;
}

test('scopa: prese — la carta uguale è obbligatoria rispetto alla somma', () => {
  assert.deepEqual(captures('D7', ['C7', 'S3', 'B4']), [['C7']]);
  assert.deepEqual(captures('D7', ['C7', 'S7', 'B4', 'B3']), [['C7'], ['S7']], 'due carte uguali: se ne sceglie una');
  assert.deepEqual(captures('D10', ['C10', 'S4', 'B6']), [['C10']]);
});

test('scopa: prese — somme, scelte multiple, nessuna presa', () => {
  assert.deepEqual(captures('D7', ['S3', 'B4']), [['B4', 'S3']]);
  assert.deepEqual(captures('D7', ['S3', 'B4', 'C5', 'C2']), [['B4', 'S3'], ['C2', 'C5']]);
  assert.deepEqual(captures('D10', ['C1', 'C2', 'C3', 'C4']), [['C1', 'C2', 'C3', 'C4']], 'il re prende quattro carte');
  assert.deepEqual(captures('D9', ['C1', 'C2', 'S6', 'B8']), [['B8', 'C1'], ['C1', 'C2', 'S6']]);
  assert.deepEqual(captures('D2', ['C5', 'S6']), []);
  assert.deepEqual(captures('D8', ['C9', 'C10']), [], 'fante 8: non prende cavallo e re');
  for (const take of captures('D10', ['C1', 'C2', 'C3', 'C4', 'S5', 'S6', 'B7', 'B9'])){
    assert.equal(take.reduce((t, c) => t + rankOf(c), 0), 10);
    assert.deepEqual(take, take.slice().sort(), 'presa in ordine alfabetico');
  }
});

test('scopa: mosse valide — chi può prendere deve prendere, altrimenti la carta resta in tavola', () => {
  const s = state({ hands: [['D7', 'D2', 'S10'], ['C1']], table: ['S3', 'B4', 'C5', 'C2'], stock: ['B1'] });
  assert.deepEqual(scopa.legal(s, 0), [play('D7', 'B4', 'S3'), play('D7', 'C2', 'C5'), play('D2', 'C2'), play('S10', 'C2', 'C5', 'S3')]);
  assert.deepEqual(scopa.legal(s, 1), []);
  assert.throws(() => scopa.apply(s, 0, play('D7')), RuleError, 'non si lascia una carta che prende');
  assert.throws(() => scopa.apply(s, 0, play('D7', 'S3')), RuleError, 'somma sbagliata');
  assert.throws(() => scopa.apply(s, 0, play('C1')), RuleError, 'carta di un altro');
  assert.throws(() => scopa.apply(s, 1, play('C1')), RuleError, 'non è il suo turno');
  const s2 = state({ hands: [['D8'], ['C1']], table: ['S3', 'B9'], stock: ['B1'] });
  assert.deepEqual(scopa.legal(s2, 0), [play('D8')]);
  assert.throws(() => scopa.apply(s2, 0, play('D8', 'S3')), RuleError);
  const after = scopa.apply(s2, 0, play('D8'));
  assert.deepEqual(after.table, ['S3', 'B9', 'D8']);
  assert.deepEqual(s2.table, ['S3', 'B9'], 'apply non modifica lo stato in ingresso');
  assert.equal(after.turn, 1);
});

test('scopa: chi svuota la tavola fa scopa; non con l’ultima carta della smazzata', () => {
  const s = state({ hands: [['D7'], ['C1']], table: ['S3', 'B4'] });
  const a = scopa.apply(s, 0, play('D7', 'B4', 'S3'));
  assert.deepEqual(a.sweeps, [1, 0]);
  assert.equal(a.last.sweep, true);
  assert.deepEqual(a.table, []);
  assert.deepEqual(a.won[0], ['D7', 'B4', 'S3']);
  // ultima carta dell'ultima mano: prende tutto ma non è scopa
  const fin = state({ hands: [[], ['C7']], turn: 1, table: ['S3', 'B4'], won: [deck40().filter((c) => !['C7', 'S3', 'B4'].includes(c)), []], lastTaker: 0 });
  const b = scopa.apply(fin, 1, play('C7', 'B4', 'S3'));
  assert.deepEqual(b.sweeps, [0, 0]);
  assert.equal(b.last.sweep, false);
  assert.equal(b.summary.sweeps[1], 0);
  assert.notEqual(b.phase, 'play');
  // con il mazzo ancora da dare l'ultima carta della mano fa scopa
  const mid = state({ hands: [[], ['C7']], turn: 1, table: ['S3', 'B4'], stock: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'] });
  const c = scopa.apply(mid, 1, play('C7', 'B4', 'S3'));
  assert.deepEqual(c.sweeps, [0, 1]);
  assert.deepEqual(c.hands.map((h) => h.length), [3, 3], 'finite le carte se ne danno altre tre');
  assert.deepEqual(c.hands[0], ['D1', 'D3', 'D5'], 'una carta a testa cominciando da chi segue il mazziere');
});

test('scopa: a fine smazzata le carte in tavola vanno a chi ha preso per ultimo (non è scopa)', () => {
  const rest = ['C7', 'S3', 'B9', 'B10'];
  const s = state({ hands: [[], ['C7']], turn: 1, table: ['S3', 'B9', 'B10'], lastTaker: 0, won: [deck40().filter((c) => !rest.includes(c)), []] });
  const a = scopa.apply(s, 1, play('C7'));
  assert.equal(a.won[0].length, 40);
  assert.deepEqual(a.table, []);
  assert.deepEqual(a.sweeps, [0, 0]);
  assert.deepEqual(a.summary.rest, { seat: 0, cards: ['S3', 'B9', 'B10', 'C7'] });
  checkCards(a);
});

test('scopa: primiera — valori, carta migliore per seme, seme mancante', () => {
  assert.equal(primiera(['D7', 'C7', 'S7', 'B7']).total, 84);
  assert.equal(primiera(['D7', 'C6', 'S1', 'B5', 'B2', 'D10']).total, 21 + 18 + 16 + 15);
  assert.equal(primiera(['D8', 'C9', 'S10', 'B2']).total, 10 + 10 + 10 + 12);
  assert.equal(primiera(['D4', 'C3', 'S2', 'B1']).total, 14 + 13 + 12 + 16);
  assert.deepEqual(primiera(['D1', 'D6', 'D5', 'C2']).best, { D: 'D6', C: 'C2' }, 'il sei batte l’asso, l’asso batte il cinque');
  assert.equal(primiera(['D7', 'C7', 'S7']).total, null, 'senza un seme la primiera non si fa');
  assert.equal(primiera([]).total, null);
});

test('scopa: punteggio di smazzata e parità', () => {
  const D = deck40();
  // 20 pari di carte, 5 pari di denari, primiera pari: solo settebello e scope
  const a = ['D1', 'D2', 'D3', 'D4', 'D7', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'C5', 'S1', 'S2', 'S3', 'S4', 'S5', 'B1', 'B2'];
  const b = D.filter((c) => !a.includes(c));
  assert.equal(primiera(a).total, 21 * 3 + 18);
  assert.equal(primiera(b).total, 18 * 3 + 21);
  const r = scoreDeal({ won: [a, b], sweeps: [0, 2] });
  assert.deepEqual(r.cards, [20, 20]);
  assert.deepEqual(r.coins, [5, 5]);
  assert.deepEqual(r.winners, { cards: null, coins: null, settebello: 0, primiera: 0 });
  assert.deepEqual(r.points, [2, 2]);
  // primiera pari: nessuno
  const p = scoreDeal({ won: [['D7', 'C7', 'S6', 'B6'], ['D6', 'C6', 'S7', 'B7']], sweeps: [0, 0] });
  assert.equal(p.winners.primiera, null);
  assert.deepEqual(p.points, [1, 0], 'solo il settebello');
  // cappotto: tutte le carte a uno
  const all = scoreDeal({ won: [D, []], sweeps: [3, 0] });
  assert.deepEqual(all.points, [7, 0]);
  assert.equal(all.primiera[1], null);
  // chi non ha un seme non fa primiera anche con più sette
  const miss = scoreDeal({ won: [['D7', 'C7', 'S7'], ['D2', 'C2', 'S2', 'B2']], sweeps: [0, 0] });
  assert.equal(miss.winners.primiera, 1);
  // nessuno ha i quattro semi: il punto non si assegna
  assert.equal(scoreDeal({ won: [['D7'], ['C7']], sweeps: [0, 0] }).winners.primiera, null);
  // in tre: parità tra i primi due, nessun punto di carte
  const tre = scoreDeal({ won: [D.slice(0, 15), D.slice(15, 30), D.slice(30)], sweeps: [0, 0, 0] });
  assert.equal(tre.winners.cards, null);
  assert.equal(tre.winners.coins, 0);
});

test('scopa: distribuzione a due, tre e quattro giocatori; comincia chi segue il mazziere', () => {
  for (const [n, stock] of [[2, 30], [3, 27], [4, 24]]){
    const s = createMatch(scopa, { seats: n, seed: SEED }).state();
    assert.deepEqual(s.hands.map((h) => h.length), Array(n).fill(3));
    assert.equal(s.table.length, 4);
    assert.equal(s.stock.length, stock);
    assert.equal(s.dealer, n - 1);
    assert.equal(s.turn, 0);
    checkCards(s);
  }
});

test('scopa: numero di giocatori e varianti non previste sono rifiutati', () => {
  assert.throws(() => createMatch(scopa, { seats: 5, seed: SEED }), RuleError);
  assert.throws(() => createMatch(scopa, { seats: 1, seed: SEED }), RuleError);
  assert.throws(() => createMatch(scopa, { seats: 2, seed: SEED, options: { punti: 12 } }), RuleError);
  assert.throws(() => createMatch(scopa, { seats: 2, seed: SEED, options: { scopaDAssi: true } }), RuleError);
  assert.equal(createMatch(scopa, { seats: 2, seed: SEED, options: { punti: 21 } }).view(null).target, 21);
});

test('scopa: con tre o quattro re in tavola si ridanno le carte (variante)', () => {
  const kings = (s) => s.table.filter((c) => rankOf(c) === 10).length;
  let found = null;
  for (let k = 0; k < 20000 && !found; k++){
    const seed = seedOf(k * 31 + 5);
    if (kings(createMatch(scopa, { seats: 2, seed, options: { treRe: false } }).state()) >= 3) found = seed;
  }
  assert.ok(found, 'nessun seme con tre re in tavola tra quelli provati');
  const s = createMatch(scopa, { seats: 2, seed: found }).state();
  assert.ok(kings(s) < 3);
  checkCards(s);
});

test('scopa: fine smazzata — riepilogo, «avanti» da qualunque posto, il mazziere gira', () => {
  const m = createMatch(scopa, { seats: 3, seed: SEED });
  let guard = 0;
  while (m.state().phase === 'play'){ const t = m.status().turn; m.act(t, m.legal(t)[0]); assert.ok(++guard < 100); }
  assert.equal(guard, 36, 'in tre si giocano 36 carte');
  const s = m.state();
  if (s.phase === 'smazzata'){
    assert.equal(m.status().turn, null);
    assert.deepEqual(m.status().over, false);
    for (const seat of [0, 1, 2]) assert.deepEqual(m.legal(seat), [{ type: 'avanti' }]);
    const v = m.view(null);
    assert.deepEqual(v.summary.points, s.summary.points);
    assert.deepEqual(v.scores, s.summary.points, 'dopo la prima smazzata i punti nella partita sono quelli della smazzata');
    assert.equal(v.summary.cards.reduce((a, b) => a + b, 0) + s.table.length, 40);
    assert.throws(() => m.act(1, play('D1')), RuleError);
    m.act(2, { type: 'avanti' });
    const n = m.state();
    assert.equal(n.phase, 'play');
    assert.equal(n.dealer, 0);
    assert.equal(n.turn, 1, 'gioca per primo chi segue il mazziere');
    assert.equal(n.dealNo, 2);
    assert.deepEqual(n.scores, s.scores, 'i punti nella partita restano');
    assert.deepEqual(n.sweeps, [0, 0, 0]);
    assert.equal(m.view(0).summary, null);
    assert.notDeepEqual(n.hands, createMatch(scopa, { seats: 3, seed: SEED }).state().hands, 'la nuova smazzata è mescolata di nuovo');
    checkCards(n);
  }
});

test('scopa: partita a più smazzate fino al punteggio; in parità si continua', () => {
  // 10 pari, poi la smazzata dà 1 punto a testa (settebello e una scopa): 11 pari, si gioca ancora
  const rest = ['C5', 'S5'];
  const a = ['D1', 'D2', 'D3', 'D4', 'D7', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'S1', 'S2', 'S3', 'S4', 'B1', 'B2', 'B3'];
  const b = deck40().filter((c) => !a.includes(c) && !rest.includes(c));
  const mk = (scores, sweeps) => state({ scores, sweeps, hands: [[], ['C5']], turn: 1, table: ['S5'], won: [a.slice(), b.slice()], lastTaker: 0 });
  const even = scopa.apply(mk([9, 9], [0, 1]), 1, play('C5', 'S5'));
  assert.deepEqual(even.summary.cards, [19, 21]);
  assert.deepEqual(even.summary.points, [2, 2], 'settebello e primiera contro carte e una scopa');
  assert.deepEqual(even.scores, [11, 11]);
  assert.equal(even.phase, 'smazzata', '11 pari: un’altra smazzata');
  assert.equal(scopa.status(even).over, false);
  const next = scopa.apply(even, 0, { type: 'avanti' });
  assert.equal(next.phase, 'play');
  checkCards(next);
  // entrambi oltre la soglia: vince chi ne ha di più
  const both = scopa.apply(mk([10, 9], [0, 1]), 1, play('C5', 'S5'));
  assert.deepEqual(both.scores, [12, 11]);
  assert.equal(both.phase, 'over');
  assert.deepEqual(scopa.status(both).result.winners, [0]);
  assert.deepEqual(scopa.legal(both, 0), []);
  // sotto la soglia non finisce
  assert.equal(scopa.apply(mk([3, 4], [0, 0]), 1, play('C5', 'S5')).phase, 'smazzata');
  // variante a 21: a 12 non è finita
  const long = { ...mk([10, 9], [0, 1]), options: { punti: 21, treRe: true } };
  assert.equal(scopa.apply(long, 1, play('C5', 'S5')).phase, 'smazzata');
});

test('scopa: partite complete casuali a 2, 3 e 4 giocatori, 40 carte sempre contate', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < 12; k++){
    const seed = seedOf(k * 7919 + n);
    const rng = createRng(seed);
    const m = createMatch(scopa, { seats: n, seed, options: { punti: k % 3 === 0 ? 16 : 11 } });
    let moves = 0;
    const r = playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
      const s = mm.state();
      checkCards(s);
      moves++;
      assert.equal(s.sweeps.length, n === 4 ? 2 : n);
      if (s.phase === 'play') assert.ok(s.hands[s.turn].length > 0, 'chi è di turno ha carte');
    });
    const s = m.state();
    assert.equal(r.points.length, n === 4 ? 2 : n);
    const top = Math.max(...r.points);
    assert.ok(top >= m.options.punti);
    assert.equal(r.points.filter((p) => p === top).length, 1, 'un solo vincitore');
    assert.equal(r.points[r.winners[0]], top);
    assert.equal(s.won.flat().length + s.table.length, 40);
    assert.ok(moves > 36);
    assert.throws(() => m.act(0, { type: 'avanti' }), RuleError, 'a partita finita non si gioca');
  }
});

test('scopa: le viste non mostrano le carte degli altri, il mazzo, i mazzetti o il generatore', () => {
  for (const n of [2, 3, 4]){
    const seed = seedOf(n * 97 + 3);
    const rng = createRng(seed);
    const m = createMatch(scopa, { seats: n, seed });
    for (let step = 0; step < 60 && !m.status().over; step++){
      const s = m.state();
      const tv = JSON.stringify(m.view(null));
      assert.equal(m.view(null).hand, undefined);
      const hidden = [...s.stock, ...s.won.flat()];
      for (let seat = 0; seat < n; seat++){
        const v = m.view(seat), json = JSON.stringify(v);
        assert.deepEqual(v.hand, s.hands[seat]);
        // a fine smazzata le prese si contano in chiaro (view.conto, backlog #7); durante la smazzata il conto non c'è
        if (s.phase === 'play') assert.equal(v.conto, null, 'durante la smazzata niente conto');
        const visible = new Set([...s.table, ...s.hands[seat], ...(s.last ? [s.last.card, ...s.last.take] : []), ...(v.summary ? [...Object.values(v.summary.primieraCards).flatMap((b) => Object.values(b)), ...(v.summary.rest?.cards || [])] : []), ...(s.phase === 'play' ? [] : s.won.flat())]);
        for (const c of [...s.hands.flatMap((h, i) => (i === seat ? [] : h)), ...hidden]) if (!visible.has(c)) assert.ok(!json.includes(`"${c}"`), `la vista del posto ${seat} contiene ${c}`);
        for (const c of s.hands[seat]) assert.ok(!tv.includes(`"${c}"`), `la vista della TV contiene ${c}`);
        for (const key of ['"stock"', '"rng"', '"hands"', '"won"']) assert.ok(!json.includes(key) && !tv.includes(key), `la vista contiene ${key}`);
      }
      const t = m.status().turn;
      if (t == null) m.act(0, { type: 'avanti' }); else { const l = m.legal(t); m.act(t, l[rng.int(l.length)]); }
    }
  }
});

test('scopa: stessa partita dal seme e dal registro (anche oltre una smazzata), ripresa da salvataggio', () => {
  const m = createMatch(scopa, { seats: 2, seed: SEED });
  while (m.state().dealNo < 2 || m.state().moveNo % 36 < 7){
    const t = m.status().turn;
    if (t == null) m.act(1, { type: 'avanti' }); else m.act(t, m.legal(t).at(-1));
    assert.ok(!m.status().over);
  }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  assert.deepEqual(snap.state, m.state(), 'lo stato è solo JSON');
  const again = replay(scopa, snap);
  assert.deepEqual(again.state(), m.state());
  const other = createMatch(scopa, { seats: 2, seed: seedOf(99) });
  assert.notDeepEqual(other.state().hands, createMatch(scopa, { seats: 2, seed: SEED }).state().hands);
  const resumed = createMatch(scopa, { saved: snap });
  assert.deepEqual(playOut(resumed), playOut(m));
  assert.deepEqual(resumed.state(), m.state());
});

test('scopa: il computer gioca solo mosse valide e batte mosse a caso', () => {
  let wins = 0;
  const games = 40;
  for (let k = 0; k < games; k++){
    const seed = seedOf(k * 104729 + 17);
    const rng = createRng(seed);
    const m = createMatch(scopa, { seats: 2, seed });
    const bot = k % 2;                                   // una volta di mano, una volta mazziere
    const r = playOut(m, (legal, seat) => (seat === bot ? chooseMove(m.view(bot), legal, { level: k % 4 < 2 ? 'normale' : 'bravo', rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (r.winners[0] === bot) wins++;
  }
  assert.ok(wins >= games * 0.7, `il computer ha vinto ${wins}/${games} contro mosse a caso`);
  // tutti i livelli, a 3 e 4 giocatori: createMatch.act rifiuta le mosse non valide
  for (const n of [3, 4]) for (const level of ['facile', 'normale', 'bravo']){
    const seed = seedOf(n * 1000 + level.length);
    const rng = createRng(seed);
    const m = createMatch(scopa, { seats: n, seed });
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { level, rnd: rng.next }));
  }
});

test('scopa: il computer fa scopa, prende il settebello, non regala la scopa', () => {
  const view = (over) => ({ seats: 2, seat: 0, teams: [0, 1], stockCount: 20, handCounts: [3, 3], table: [], hand: [], ...over });
  const legalOf = (v) => v.hand.flatMap((card) => { const c = captures(card, v.table); return c.length ? c.map((take) => ({ type: 'gioca', card, take })) : [{ type: 'gioca', card, take: [] }]; });
  let v = view({ table: ['S3', 'B4'], hand: ['C7', 'B3', 'S10'] });
  assert.deepEqual(chooseMove(v, legalOf(v)), play('C7', 'B4', 'S3'), 'scopa');
  v = view({ table: ['D7', 'C5', 'S2', 'B10'], hand: ['C7', 'B5', 'S9'] });
  assert.deepEqual(chooseMove(v, legalOf(v)), play('C7', 'D7'), 'settebello');
  v = view({ table: ['C5', 'S2', 'B10', 'B9'], hand: ['D7', 'S10', 'C1'] });
  assert.deepEqual(chooseMove(v, legalOf(v)), play('D7', 'C5', 'S2'), 'con il settebello in mano prende appena può');
  v = view({ table: [], hand: ['C2', 'S10', 'B9'] });
  assert.equal(rankOf(chooseMove(v, legalOf(v)).card) <= 10, true);
  v = view({ table: ['B10'], hand: ['C2', 'S4', 'B8'] });
  assert.ok(chooseMove(v, legalOf(v)).take.length === 0);
  v = view({ table: ['S3'], hand: ['C2', 'S9', 'B8'] });
  assert.notEqual(chooseMove(v, legalOf(v)).card, 'C2', 'tre più due fa cinque: regala la scopa');
  assert.deepEqual(chooseMove(v, [{ type: 'avanti' }]), { type: 'avanti' });
  assert.equal(chooseMove(v, []), null);
});

test('scopa: interfaccia — tocchi, scelta della presa, fotogrammi', () => {
  const members = [{ seat: 0, name: 'Ada' }, { seat: 1, name: 'Pino <b>' }];
  const m = createMatch(scopa, { seats: 2, seed: SEED });
  const base = scopa.view(state({ hands: [['D7', 'D2', 'S10', 'B8'], ['C1']], table: ['S3', 'B4', 'C5', 'C2'], stock: ['B1'] }), 0);
  const s0 = state({ hands: [['D7', 'D2', 'S10', 'B8'], ['C1']], table: ['S3', 'B4', 'C5', 'C2'], stock: ['B1'] });
  const st = { table: { members, phase: 'partita' }, me: { seat: 0 }, view: base, legal: scopa.legal(s0, 0), status: scopa.status(s0) };
  // una sola mossa: primo tocco sceglie, secondo gioca
  assert.deepEqual(ui.tap(st, 'D2', null), { sel: 'D2' });
  assert.deepEqual(ui.tap(st, 'D2', 'D2'), { action: play('D2', 'C2'), sel: null });
  assert.deepEqual(ui.tap(st, 'B8', 'B8'), { action: play('B8', 'C5', 'S3'), sel: null });
  // più prese: il secondo tocco non gioca; la presa si sceglie lasciando (o toccando) la carta da prendere (10 §4)
  assert.deepEqual(ui.tap(st, 'D7', 'D7'), { sel: 'D7' });
  assert.deepEqual(ui.tap(st, 'C1', null), { sel: null }, 'carta non mia');
  assert.deepEqual(ui.bersagli(st, ['D7']), ['t:B4', 't:S3', 't:C2', 't:C5', 'g:0', 'g:1']);
  assert.deepEqual(ui.lascia(st, ['D7'], 't:C5', 'D7'), { action: play('D7', 'C2', 'C5'), sel: null });
  assert.deepEqual(ui.lascia(st, ['D7'], 't:S3', null), { action: play('D7', 'B4', 'S3'), sel: null }, 'trascinata senza tocco');
  assert.equal(ui.lascia(st, ['D7'], 'tavolo', null), null, 'chi può prendere deve prendere: sul tavolo torna in mano');
  assert.equal(ui.lascia(st, ['D7'], 'g:7', null), null);
  assert.deepEqual(ui.bersagli(st, ['D7', 'D2']), [], 'una carta alla volta');
  const hand = ui.hand(st, 'D7');
  assert.ok(!hand.includes('data-play="D7#') && !/>Prendi|Lasciala/.test(hand) && !hand.includes('data-drop'), 'niente pulsanti di presa');
  assert.ok(hand.includes('Scegli la presa'));
  const punti = ui.table(st, 'D7');
  for (const k of ['tavolo', 't:S3', 't:B4', 't:C5', 't:C2']) assert.ok(punti.includes(`data-drop="${k}"`), k);
  // la carta in tavola sta in più prese: la carta resta alzata e sopra la mano compaiono i gruppi (solo facce)
  const s2 = state({ hands: [['D7', 'D2'], ['C1']], table: ['S3', 'B4', 'C5', 'C2', 'B1'], stock: ['B9'] });
  const st2 = { ...st, view: scopa.view(s2, 0), legal: scopa.legal(s2, 0), status: scopa.status(s2) };
  const scelta = { carta: 'D7', su: 'B4' };
  assert.deepEqual(ui.lascia(st2, ['D7'], 't:B4', null), { sel: scelta });
  assert.deepEqual(ui.lascia(st2, ['D7'], 't:B1', null), { action: play('D7', 'B1', 'B4', 'C2'), sel: null }, 'B1 sta in una presa sola');
  assert.deepEqual(ui.alzate(scelta), ['D7']);
  const gruppi = ui.hand(st2, scelta);
  assert.deepEqual([...gruppi.matchAll(/data-drop="(g:\d+)"/g)].map((x) => x[1]), ['g:0', 'g:1'], 'le due prese con il quattro');
  assert.ok(gruppi.includes('Scegli la presa') && !/>Prendi/.test(gruppi) && gruppi.includes('aria-label="Prendi '));
  assert.ok(!/mini-faccia[^"]*" data-card/.test(gruppi) && gruppi.includes('data-faccia="B1"'), 'le facce nei gruppi non sono carte');
  assert.ok(/class="carta[^"]*scelta[^"]*" data-card="D7"/.test(gruppi), 'la carta resta alzata');
  assert.deepEqual(ui.lascia(st2, ['D7'], 'g:1', scelta), { action: play('D7', 'B4', 'S3'), sel: null });
  assert.deepEqual(ui.lascia(st2, ['D7'], 'g:0', scelta), { action: play('D7', 'B1', 'B4', 'C2'), sel: null });
  assert.deepEqual(ui.tap(st2, 'D7', scelta), { sel: 'D7' }, 'toccata di nuovo: via i gruppi, resta alzata');
  // la scelta dopo un aggiornamento del tavolo
  assert.deepEqual(ui.keep(st2, scelta), scelta);
  assert.equal(ui.keep(st, scelta), 'D7', 'il quattro è in una presa sola: resta la carta');
  assert.equal(ui.keep({ ...st2, legal: [] }, scelta), null);
  assert.equal(ui.keep(st2, 'D2'), 'D2');
  // la carta che non prende niente va sul tavolo
  const s3 = state({ hands: [['B8', 'D2'], ['C1']], table: ['S3'], stock: ['B9'] });
  const st3 = { ...st, view: scopa.view(s3, 0), legal: scopa.legal(s3, 0), status: scopa.status(s3) };
  assert.deepEqual(ui.bersagli(st3, ['B8']), ['tavolo']);
  assert.deepEqual(ui.lascia(st3, ['B8'], 'tavolo', null), { action: play('B8'), sel: null });
  assert.equal(ui.lascia(st3, ['B8'], 't:S3', null), null);
  assert.ok(ui.hand(st3, 'B8').includes('Non prendi niente'));
  assert.ok(ui.hand(st, 'D2').includes('Tocca di nuovo'));
  assert.ok(ui.hand(st, null).includes('Tocca a te'));
  const html = ui.table(st);
  assert.ok(html.includes('Pino &lt;b&gt;') && !html.includes('Pino <b>'), 'i nomi sono protetti');
  for (const c of base.table) assert.ok(html.includes(`data-card="${c}"`));
  assert.ok(ui.table({ ...st, me: null, legal: [], view: m.view(null) }).includes('sc-tavola'));
  // fotogrammi: dopo una presa si rivede la tavola di prima con la presa in evidenza
  const s1 = scopa.apply(s0, 0, play('D7', 'C2', 'C5'));
  const next = { ...st, view: scopa.view(s1, 0), legal: scopa.legal(s1, 0), status: scopa.status(s1) };
  const fr = ui.frames(st, next);
  assert.equal(fr.length, 2);
  assert.ok(fr[0].ms > 0);
  // lo stato dopo è quello vero, con in più la disposizione della tavola (i buchi delle carte prese)
  assert.deepEqual({ ...fr[1].state, view: { ...fr[1].state.view, posti: undefined } }, { ...next, view: { ...next.view, posti: undefined } });
  assert.deepEqual(fr[1].state.view.posti.filter(Boolean).sort(), [...next.view.table].sort());
  assert.equal(fr[1].state.view.posti.filter((c) => c == null).length, 2, 'due buchi: le carte prese');
  assert.equal((ui.table(fr[1].state).match(/sc-buco/g) || []).length, 2);
  assert.deepEqual(fr[0].state.view.table, base.table);
  assert.ok(ui.table(fr[0].state).includes('sc-presa'));
  assert.equal(ui.frames(next, next).length, 1, 'stesso stato: nessuna attesa');
  const drop = scopa.apply(state({ hands: [['B8'], ['C1']], table: ['S3'], stock: ['B1'] }), 0, play('B8'));
  assert.equal(ui.frames(st, { ...st, view: scopa.view(drop, 0) }).length, 1, 'senza presa nessuna attesa');
  assert.equal(ui.frames(null, next).length, 1);
  // fine smazzata: riepilogo sul tavolo, «avanti» sul telefono
  const end = createMatch(scopa, { seats: 2, seed: SEED });
  while (end.state().phase === 'play'){ const t = end.status().turn; end.act(t, end.legal(t)[0]); }
  const es = { table: { members, phase: end.status().over ? 'fine' : 'partita' }, me: { seat: 1 }, view: end.view(1), legal: end.legal(1), status: end.status() };
  const sum = ui.table(es);
  for (const word of ['Carte', 'Denari', 'Settebello', 'Primiera', 'Scope']) assert.ok(sum.includes(word), word);
  if (!end.status().over){
    assert.ok(ui.hand(es, null).includes('data-act="avanti"'));
    assert.deepEqual(ui.act(es, 'avanti'), { type: 'avanti' });
    assert.equal(ui.act(st, 'avanti'), null);
  }
  const fin = createMatch(scopa, { seats: 4, seed: SEED });
  playOut(fin);
  const four = [0, 1, 2, 3].map((seat) => ({ seat, name: `G${seat}` }));
  const res = ui.result({ table: { members: four, phase: 'fine' }, me: { seat: fin.status().result.winners[0] }, view: fin.view(0), legal: [], status: fin.status() });
  assert.ok(res.includes('Avete vinto') && res.includes('G0 e G2'));
});

// Backlog #7 (01-voce-degli-utenti.md §6.1, P02 e P18): a fine smazzata le prese si contano in chiaro, come al tavolo
// vero. Le regole mandano le carte di ogni parte per seme (in ogni seme dalla carta migliore per la primiera), le carte
// che hanno fatto punto (settebello, le quattro della primiera di chi la vince) e il contatore che fa 40 carte. Durante
// la smazzata il conto non c'è.
const VALORE_PRIMIERA = (c) => ({ 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12 })[rankOf(c)] ?? 10;
function controllaConto(s, v){
  const c = v.conto, sum = s.summary;
  assert.equal(c.unita, 'carte');
  assert.equal(c.totale, 40, 'il contatore fa 40 carte');
  assert.deepEqual(c.parti.map((p) => p.n), sum.cards, 'le carte di ognuno sono quelle del riepilogo');
  c.parti.forEach((p, t) => {
    assert.deepEqual(Object.keys(p.semi), ['D', 'C', 'S', 'B']);
    assert.deepEqual(Object.values(p.semi).flat().sort(), s.won[t].slice().sort(), 'tutte le carte prese dalla parte');
    for (const [seme, carte] of Object.entries(p.semi)){
      assert.ok(carte.every((x) => x[0] === seme));
      const val = carte.map(VALORE_PRIMIERA);
      assert.deepEqual(val, val.slice().sort((a, b) => b - a), `${seme}: dalla carta migliore per la primiera`);
      if (carte.length) assert.equal(VALORE_PRIMIERA(carte[0]), VALORE_PRIMIERA(sum.primieraCards[t][seme]), `${seme}: la prima è quella della primiera`);
    }
    const attese = [...(sum.settebello === t ? ['D7'] : []), ...(sum.winners.primiera === t ? Object.values(sum.primieraCards[t]) : [])];
    assert.deepEqual(p.fanno, [...new Set(attese)].sort(), 'fanno punto il settebello e le quattro carte della primiera vinta');
  });
}
test('scopa: le prese in chiaro a fine smazzata (view.conto), mai durante la smazzata', () => {
  let fini = 0;
  for (const n of [2, 3, 4]) for (let k = 0; k < 3; k++){
    const seed = seedOf(k * 6151 + n);
    const rng = createRng(seed);
    const m = createMatch(scopa, { seats: n, seed });
    const posti = [null, ...Array.from({ length: n }, (_, i) => i)];
    playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
      const s = mm.state();
      for (const seat of posti){
        const v = mm.view(seat);
        if (s.phase === 'play') assert.equal(v.conto, null, `in ${n}, durante la smazzata il posto ${seat} non vede il conto`);
        else { controllaConto(s, v); fini++; }
      }
    });
  }
  assert.ok(fini > 20, 'si arriva a molte fini di smazzata');
});

test('scopa: interfaccia del conto — «Le prese» per seme, settebello e primiera accesi, 19 + 21 = 40; la primiera con le sue carte', () => {
  const a = ['D1', 'D2', 'D3', 'D4', 'D7', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'S1', 'S2', 'S3', 'S4', 'B1', 'B2', 'B3'];
  const b = deck40().filter((c) => !a.includes(c) && !['C5', 'S5'].includes(c));
  const s = scopa.apply(state({ scores: [0, 0], sweeps: [0, 1], hands: [[], ['C5']], turn: 1, table: ['S5'], won: [a.slice(), b.slice()], lastTaker: 0 }), 1, play('C5', 'S5'));
  assert.equal(s.phase, 'smazzata');
  const members = [{ seat: 0, name: 'Anna' }, { seat: 1, name: 'Bruno' }];
  const st = (seat) => ({ table: { members, phase: 'partita' }, me: seat == null ? null : { seat }, view: scopa.view(s, seat), legal: scopa.legal(s, seat ?? 0), status: scopa.status(s) });
  const html = ui.prese(st(0));
  const accese = ['D7', 'C7', 'S7', 'B6'];   // settebello e primiera (7, 7, 7, 6) di Anna
  for (const c of deck40()){
    const f = html.match(new RegExp(`<span class="carta[^"]*" data-faccia="${c}"`, 'g')) || [];
    assert.equal(f.length, 1, `${c}: una volta`);
    assert.equal(/prese-punto/.test(f[0]), accese.includes(c), `${c}: accesa solo se ha fatto punto`);
  }
  assert.match(html, /19 \+ 21 =/);
  assert.match(html, /aria-label="In tutto 40 carte prese: Anna 19, Bruno 21"/);
  // a fine smazzata chi ha preso i punti (R1, studio «Dove e contro chi»); i numeri in «Dettagli», chiusi, e la primiera
  // con le sue quattro carte
  const t = ui.table(st(0));
  assert.match(t, /<ul class="sc-parti n2">/);
  assert.match(t, /<details class="dettagli"><summary>Dettagli<\/summary>/);
  const prim = t.match(/<tr><th scope="row">Primiera<\/th>([\s\S]*?)<\/tr>/)[1];
  for (const c of ['D7', 'C7', 'S7', 'B6']) assert.ok(prim.includes(`data-faccia="${c}"`), `primiera di Anna: ${c}`);
  assert.ok(prim.includes('Primiera di Anna: sette di denari, sette di coppe, sette di spade, sei di bastoni'), 'il lettore di schermo sente le quattro carte');
  // sul telefono «Le prese» è un pulsante vicino a «Dai le carte»; sulla TV il conto sta aperto accanto ai punti
  assert.match(ui.hand(st(0), null), /data-act="avanti"[\s\S]*data-act="prese"/);
  assert.match(ui.hand(st(1), null), /data-act="prese"/);
  assert.ok(!/data-act="prese"/.test(ui.table(st(null))) && ui.table(st(null)).includes('prese-tv'), 'TV: il conto aperto, niente pulsante');
  assert.ok(!ui.table(st(0)).includes('prese-tv'), 'telefono: il conto è nel foglio');
  // durante la smazzata niente conto
  const mid = createMatch(scopa, { seats: 2, seed: SEED });
  assert.equal(ui.prese({ ...st(0), view: mid.view(0), legal: mid.legal(0), status: mid.status() }), '');
});

// Backlog #7 sulla TV a fine partita: il tavolo mostra il conto dell'ultima smazzata (la tabella e le prese, come a ogni
// fine smazzata) sotto la fascia della fine (tv.js); la fascia ha la classifica e non ripete la tabella, la tabella non
// ripete il totale della partita. Sul telefono «Le prese» resta nel foglio.
test('scopa: a fine partita la TV ha il conto dell’ultima smazzata sotto la fascia della fine', async () => {
  const { tvScreen } = await import('../../apps/hub/src/tv.js');
  for (const n of [2, 3, 4]){
    const seed = seedOf(n * 7307 + 11), rng = createRng(seed);
    const m = createMatch(scopa, { seats: n, seed });
    playOut(m, (legal) => legal[rng.int(legal.length)]);
    const members = Array.from({ length: n }, (_, i) => ({ seat: i, name: ['Anna', 'Bruno', 'Carla', 'Dario'][i] }));
    const st = (seat) => ({ table: { code: 'ABCDE', game: 'scopa', members, phase: 'fine' }, me: seat == null ? null : { seat }, view: m.view(seat), legal: [], status: m.status() });
    const tv = tvScreen({ code: 'ABCDE' }, st(null), ui).html;
    const fascia = tv.slice(tv.indexOf('<div class="tv-fine fascia">'));
    assert.ok(tv.includes('<div class="tv-fine fascia">'), `in ${n}: la fine è una fascia`);
    assert.match(fascia, /<ol class="fine-punti">/);
    assert.doesNotMatch(fascia, /<table|prese-tv/, 'la fascia non ripete la tabella né le prese');
    const tavolo = tv.slice(tv.indexOf('<main class="tv-tavolo">'), tv.indexOf('</main>'));
    assert.match(tavolo, /<ul class="sc-parti n/);
    assert.doesNotMatch(tavolo, /sc-partita|<table/, 'il totale della partita sta nella classifica, una volta; i numeri solo sul telefono');
    const prese = tavolo.slice(tavolo.indexOf('class="prese prese-tv'));
    const cards = m.view(null).summary.cards;
    assert.equal((prese.match(/data-faccia="/g) || []).length, 40, `in ${n}: tutte le 40 carte`);
    assert.match(prese, new RegExp(`${cards.join(' \\+ ')} =`), 'gli addendi sono le carte del riepilogo');
    assert.match(prese, /<b class="conta-n">40<\/b> <span class="conta-parola">carte prese<\/span>/);
    // telefono: la tabella dell'ultima smazzata nei dettagli, senza il totale; le prese nel foglio
    const tel = ui.result(st(0));
    assert.match(tel, /<summary>Ultima smazzata<\/summary>/);
    assert.ok(!tel.includes('sc-partita') && !tel.includes('prese-tv'));
    assert.match(ui.prese(st(0)), /<b class="conta-n">40<\/b>/);
  }
});

// ---------- re bello e napola (varianti-regionali.md §4, 3 e 4): le stesse opzioni e lo stesso conto dello Scopone ----------

test('scopa: «Vale il re bello?» e «Napola?» come nello Scopone, spente di base', async () => {
  const { default: scopone } = await import('../../games/scopone/rules.js');
  for (const k of ['reBello', 'napola']){
    assert.equal(scopa.options[k], scopone.options[k], `${k}: la stessa opzione dello Scopone, non una copia`);
    assert.equal(scopa.options[k].default, false);
  }
  assert.equal(scopa.options.napoleone, undefined, 'il napoleone resta solo nello Scopone');
});

test('scopa: re bello e napola danno i loro punti solo se scelti; il conto in chiaro le mostra fra le carte che fanno punto', () => {
  const D = deck40();
  const a = ['D1', 'D2', 'D3', 'D4', 'D10', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'C5', 'S1', 'S2', 'S3', 'S4', 'S5', 'B1', 'B2'];
  const b = D.filter((c) => !a.includes(c));
  const plain = scoreDeal({ won: [a, b], sweeps: [0, 1] });
  assert.equal(plain.reBello, null);
  assert.deepEqual(plain.napola, [0, 0]);
  const rich = scoreDeal({ won: [a, b], sweeps: [0, 1] }, { reBello: true, napola: true });
  assert.equal(rich.reBello, 0);
  assert.deepEqual(rich.napola, [4, 0], 'asso, due, tre e quattro di denari: 4');
  assert.deepEqual(rich.points, [plain.points[0] + 1 + 4, plain.points[1]]);
  // in tre la napola va a chi ha la fila
  const tre = scoreDeal({ won: [['D2', 'D3'], ['D1', 'D10'], D.filter((c) => !['D1', 'D2', 'D3', 'D10'].includes(c))], sweeps: [0, 0, 0] }, { reBello: true, napola: true });
  assert.deepEqual(tre.napola, [0, 0, 0], 'senza asso, due e tre insieme niente napola');
  assert.equal(tre.reBello, 1);
  // a fine smazzata, partita vera: punti, riepilogo e conto
  const won = [a.filter((c) => c !== 'B2'), b.filter((c) => c !== 'S6')];
  const s = state({ options: { punti: 21, treRe: true, reBello: true, napola: true }, hands: [['B2'], []], table: ['S6'], won, lastTaker: 1 });
  const end = scopa.apply(s, 0, play('B2'));
  assert.equal(end.phase, 'smazzata');
  assert.equal(end.summary.reBello, 0);
  assert.deepEqual(end.summary.napola, [4, 0]);
  const v = scopa.view(end, null);
  assert.deepEqual(v.rules, { reBello: true, napola: true });
  for (const c of ['D10', 'D1', 'D2', 'D3', 'D4']) assert.ok(v.conto.parti[0].fanno.includes(c), `${c} fa punto`);
  const members = [{ seat: 0, name: 'Anna' }, { seat: 1, name: 'Bruno' }];
  const tv = ui.table({ table: { members, phase: 'partita' }, me: null, view: v, legal: [], status: scopa.status(end) });
  assert.match(tv, /<span class="sc-preso">Re bello<\/span>/);
  assert.match(tv, /<span class="sc-preso">Napola \+4<\/span>/);
  const tel = ui.table({ table: { members, phase: 'partita' }, me: { seat: 0 }, view: scopa.view(end, 0), legal: [], status: scopa.status(end) });
  assert.match(tel, /<th scope="row">Re bello<\/th>/);
  assert.match(tel, /fino al 4 <span class="sc-punto">\+4<\/span>/);
  // senza le varianti le righe non ci sono
  const off = scopa.apply(state({ hands: [['B2'], []], table: ['S6'], won, lastTaker: 1 }), 0, play('B2'));
  assert.equal(off.summary.reBello, null);
  assert.doesNotMatch(ui.table({ table: { members, phase: 'partita' }, me: null, view: scopa.view(off, null), legal: [], status: scopa.status(off) }), /Re bello|Napola/);
});

test('scopa: con il re bello il computer prende il re di denari', () => {
  const view = (reBello) => ({ seats: 2, seat: 0, table: ['D10', 'C7'], hand: ['S10', 'B7'], stockCount: 10, handCounts: [2, 3], rules: { reBello, napola: false } });
  const legal = [play('B7', 'C7'), play('S10', 'D10')];
  assert.deepEqual(chooseMove(view(true), legal), play('S10', 'D10'), 'con il re bello prende il re di denari');
  assert.deepEqual(chooseMove(view(false), legal), play('B7', 'C7'), 'senza, i due sette della primiera');
  // e con le partite intere gioca solo mosse valide
  for (let k = 0; k < 6; k++){
    const m = createMatch(scopa, { seats: 2 + (k % 3), seed: seedOf(k + 900), options: { reBello: true, napola: true } });
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { level: 'bravo' }));
    assert.ok(m.status().over);
  }
});

test('scopa: la tavola non si ridispone dopo una presa (disponi, studio del 07/12)', () => {
  assert.deepEqual(disponi(null, ['A', 'B']), ['A', 'B'], 'senza disposizione di prima: la tavola com’è');
  assert.deepEqual(disponi(['A', 'B', 'C', 'D'], ['A', 'D']), ['A', null, null, 'D'], 'le carte prese lasciano un buco');
  assert.deepEqual(disponi(['A', null, null, 'D'], ['A', 'D', 'E']), ['A', 'E', null, 'D'], 'la carta nuova va nel primo buco');
  assert.deepEqual(disponi(['A', 'B'], ['A', 'B', 'C']), ['A', 'B', 'C'], 'senza buchi va in fondo');
  assert.deepEqual(disponi(['A', null], []), [], 'tavola vuota (scopa): si ricomincia');
  assert.deepEqual(disponi(['A', null, 'C'], ['C', 'X', 'Y']), ['X', 'Y', 'C']);
});

test('scopa: «Prendi» e «Scopa!» a chi ha preso, «Prende Anna» agli altri', () => {
  const view = { seats: 2, teams: [0, 1], wonCounts: [2, 0], sweeps: [1, 0], scores: [0, 0], handCounts: [2, 3], table: [], phase: 'play', turn: 1, deal: 1, stockCount: 20, target: 11,
    hand: ['C1', 'C2'], showMove: { seat: 0, card: 'D7', take: ['S3', 'B4'], sweep: true, n: 4 } };
  const members = [{ name: 'Anna', seat: 0 }, { name: 'Ada', seat: 1, bot: true }];
  const mio = { table: { members, phase: 'partita' }, me: { seat: 0 }, view, legal: [] };
  assert.match(ui.hand(mio), />Scopa!</);
  assert.doesNotMatch(ui.hand(mio), /Scopa di Anna/);
  assert.match(ui.hand({ ...mio, me: { seat: 1 } }), /Scopa di Anna!/);
  const presa = { ...view, showMove: { ...view.showMove, sweep: false } };
  assert.match(ui.hand({ ...mio, view: presa }), />Prendi 3 \+ 4</);
  assert.match(ui.moment({ ...mio, me: null, view: presa }), />Anna prende 3 \+ 4 con il 7</);
  // la presa resta scritta sotto la tavola fino alla giocata successiva; le carte prese hanno il colore di chi prende
  const dopo = { ...view, showMove: null, last: { ...view.showMove, sweep: false }, table: ['C6'] };
  assert.match(ui.table({ ...mio, me: { seat: 1 }, view: dopo }), /<span class="sc-presa-riga">[\s\S]*?Anna prende 3 \+ 4 con il 7/);
  assert.doesNotMatch(ui.table({ ...mio, me: { seat: 1 }, view: { ...dopo, last: { seat: 1, card: 'C1', take: [], sweep: false, n: 5 } } }), /sc-presa-riga/, 'una giocata senza presa la toglie');
  assert.match(ui.table({ ...mio, view: { ...presa, table: ['S3', 'B4'] } }), /class="sc n2" style="--chi-prende: var\(--giocatore-1\)"/);
  assert.match(ui.moment({ ...mio, me: null, view: { ...presa, showMove: { seat: 1, card: 'B10', take: ['C1', 'S9'], sweep: false, n: 5 } } }), />Ada prende asso \+ cavallo con il re</);
});

// Studio «Dove e contro chi» (07/12), R1: a fine smazzata un numero per persona e i punti che ha preso, i pari in grigio,
// la partita come barra, le carte rimaste in una frase corta, i numeri in «Dettagli»; sul telefono un solo «Dai le carte».
test('scopa: riepilogo R1 — chi ha preso i punti, i pari, «Partita a 11», «Dettagli»', () => {
  const summary = { deal: 1, cards: [20, 20], coins: [4, 6], settebello: 1, primiera: [69, 76], primieraCards: [{}, {}],
    sweeps: [1, 1], points: [1, 4], winners: { cards: null, coins: 1, primiera: 1 }, rest: { seat: 1, cards: ['S3', 'B9', 'C7'] }, reBello: null, napola: null };
  const view = { phase: 'smazzata', seats: 2, teams: [0, 1], scores: [1, 4], wonCounts: [20, 20], sweeps: [1, 1], target: 11, deal: 1, summary, table: [], handCounts: [0, 0], hand: [], stockCount: 0 };
  const members = [{ seat: 0, name: 'Anna' }, { seat: 1, name: 'Nonna Ada', bot: 'normale' }];
  const st = { table: { members, phase: 'partita' }, me: { seat: 0 }, view, legal: [{ type: 'avanti' }], status: {} };
  const t = ui.table(st);
  const parti = t.match(/<li class="sc-parte[\s\S]*?<\/li>/g);
  assert.equal(parti.length, 2);
  assert.match(parti[0], /<b class="sc-parte-n" aria-hidden="true">1<\/b>/);
  assert.deepEqual([...parti[0].matchAll(/<span class="sc-preso">([^<]+)</g)].map((x) => x[1]), ['Scopa']);
  assert.match(parti[1], /class="sc-parte vince"/);
  assert.deepEqual([...parti[1].matchAll(/<span class="sc-preso">([^<]+)</g)].map((x) => x[1]), ['Denari', 'Settebello', 'Primiera', 'Scopa']);
  assert.match(t, /<p class="sc-pari">Carte: 20 a 20, parità<\/p>/);
  assert.match(t, /<p class="sc-sez">Partita a 11<\/p>/);
  assert.match(t, /style="width:36%"/, 'Nonna Ada a 4 su 11');
  assert.match(t, /<p class="sc-nota">Le 3 carte rimaste vanno a Nonna Ada\.<\/p>/);
  assert.match(t, /<details class="dettagli"><summary>Dettagli<\/summary><table class="sc-conti">/);
  assert.ok(!/Punti della smazzata|si vince a/.test(t), 'niente righe ripetute');
  const mano = ui.hand(st, null);
  assert.equal((mano.match(/data-act="avanti"/g) || []).length, 1, 'un solo «Dai le carte»');
  assert.doesNotMatch(mano, /Tocca a te/);
});

// Studio «Dove e contro chi» (07/12, P2): il computer aspetta che la presa di chi ha appena giocato finisca sui telefoni
// (rules.pausa uguale al fotogramma di ui.frames), poi mezzo secondo (services/table/src/table.js, dopoPausaMs).
test('scopa: pausa dopo una presa = il fotogramma della presa sul telefono', () => {
  const members = [{ seat: 0, name: 'Anna' }, { seat: 1, name: 'Bruno' }];
  const prima = state({ hands: [['B3', 'C5'], ['C1', 'S2']], table: ['S3', 'D6'], stock: ['B1', 'B2'] });
  for (const [mossa, attesa] of [[play('B3', 'S3'), 900], [play('C5'), 0]]){
    const dopo = scopa.apply(prima, 0, mossa);
    assert.equal(scopa.pausa(dopo), attesa);
    const st = (s) => ({ table: { members, phase: 'partita' }, me: { seat: 1 }, view: scopa.view(s, 1), legal: [], status: scopa.status(s) });
    const f = ui.frames(st(prima), st(dopo));
    assert.equal(f.length > 1 ? f[0].ms : 0, attesa);
  }
  const scopaPiena = scopa.apply(state({ hands: [['B3', 'C5'], ['C1', 'S2']], table: ['S3'], stock: ['B1', 'B2'] }), 0, play('B3', 'S3'));
  assert.equal(scopa.pausa(scopaPiena), 1600, 'la scopa resta di più');
});

test('pausa: Scopone e Rubamazzo dicono quanto dura il fotogramma della presa (P2)', async () => {
  const scopone = (await import('../../games/scopone/rules.js')).default;
  const rubamazzo = (await import('../../games/rubamazzo/rules.js')).default;
  assert.equal(scopone.pausa({ phase: 'play', last: { take: ['D3'], sweep: false } }), 900);
  assert.equal(scopone.pausa({ phase: 'play', last: { take: ['D3'], sweep: true } }), 1600);
  assert.equal(scopone.pausa({ phase: 'play', last: { take: [] } }), 0);
  assert.equal(rubamazzo.pausa({ phase: 'play', last: { take: [], ruba: 1 } }), 1900);
  assert.equal(rubamazzo.pausa({ phase: 'play', last: { take: ['D3'], ruba: null } }), 1300);
  assert.equal(rubamazzo.pausa({ phase: 'over', last: { take: ['D3'], ruba: null } }), 0);
});

// ---------- regia della TV (13 §5): inizio e carte nuove al centro, la striscia delle coppie in quattro, re bello e napola ----------

/** I segni di scena di un pezzo di HTML: { chiave: { livello, titolo, sotto, carte } }. */
const segni = (html) => Object.fromEntries([...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
  return [at.k.replace(/^scena-/, ''), { livello: Number(at.livello), titolo: at.titolo, sotto: at.sotto ?? '', carte: at.carte ?? '' }];
}));
const gente = (n) => Array.from({ length: n }, (_, seat) => ({ seat, name: ['Anna', 'Bruno', 'Carla', 'Dario'][seat] }));
const vista = (m, seat, n) => ({ table: { members: gente(n), phase: 'partita' }, me: seat == null ? null : { seat }, view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });

test('scopa, regia: «Smazzata N» e «Comincia …» al centro finché nella smazzata nessuno ha giocato («Cominci tu» sul telefono di chi comincia)', () => {
  const m = createMatch(scopa, { seats: 2, seed: SEED });
  for (const seat of [null, 0, 1]){
    const html = ui.table(vista(m, seat, 2));
    const centro = html.slice(html.indexOf('sc-centro'));
    assert.deepEqual(segni(centro)['scopa-avvio-1'], { livello: 2, titolo: 'Smazzata 1', sotto: seat === 0 ? 'Cominci tu' : 'Comincia Anna', carte: '' }, `posto ${seat}: al centro, con chi gioca per primo`);
  }
  m.act(0, m.legal(0)[0]);
  assert.equal(segni(ui.table(vista(m, null, 2)))['scopa-avvio-1'], undefined, 'dopo la prima carta non c’è più');
  // la smazzata dopo: comincia chi segue il nuovo mazziere
  while (m.state().phase === 'play'){ const t = m.status().turn; m.act(t, m.legal(t)[0]); }
  if (m.state().phase === 'smazzata'){
    assert.equal(Object.keys(segni(ui.table(vista(m, null, 2)))).filter((k) => /avvio/.test(k)).length, 0, 'a fine smazzata nessun inizio');
    m.act(0, { type: 'avanti' });
    assert.deepEqual(segni(ui.table(vista(m, null, 2)))['scopa-avvio-2'], { livello: 2, titolo: 'Smazzata 2', sotto: 'Comincia Bruno', carte: '' });
  }
});

test('scopa, regia: «Carte nuove» quando si ridanno le carte a metà smazzata, «Ultima mano» quando il mazzo finisce; mai nel fotogramma della presa', () => {
  const tv = (s) => ({ table: { members: gente(2), phase: 'partita' }, me: null, view: scopa.view(s, null), legal: [], status: scopa.status(s) });
  // l'ultima carta della mano non prende: si ridanno tre carte a testa e nel mazzo ne restano due
  const a = scopa.apply(state({ hands: [[], ['C1']], turn: 1, table: ['S3'], stock: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D8', 'D9'], last: { seat: 0, card: 'B2', take: [], sweep: false, n: 5 }, moveNo: 5 }), 1, play('C1'));
  assert.deepEqual(a.hands.map((h) => h.length), [3, 3]);
  assert.deepEqual(segni(ui.table(tv(a)))['sc-1-nuove-2'], { livello: 2, titolo: 'Carte nuove', sotto: '', carte: '' });
  const b = scopa.apply(a, 0, play(a.hands[0][0], ...(scopa.legal(a, 0)[0].take)));
  assert.deepEqual(Object.keys(segni(ui.table(tv(b)))).filter((k) => /nuove|ultima/.test(k)), [], 'dopo la prima carta della mano nuova non c’è più');
  // con le ultime carte del mazzo: «Ultima mano»
  const c = scopa.apply(state({ hands: [[], ['C1']], turn: 1, table: ['S3'], stock: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'], last: { seat: 0, card: 'B2', take: [], sweep: false, n: 5 }, moveNo: 5 }), 1, play('C1'));
  assert.equal(c.stock.length, 0);
  const sc = segni(ui.table(tv(c)));
  assert.deepEqual(sc['sc-1-ultima-mano'], { livello: 2, titolo: 'Ultima mano', sotto: '', carte: '' });
  assert.equal(Object.keys(sc).filter((k) => /nuove/.test(k)).length, 0, 'l’ultima mano non è anche «Carte nuove»');
  // la presa che chiude la mano: nel fotogramma della presa niente, le carte nuove si annunciano dopo
  const prima = state({ hands: [[], ['C3']], turn: 1, table: ['S3', 'B9'], stock: ['D1', 'D2', 'D4', 'D5', 'D6', 'D8', 'D9', 'D10'], last: { seat: 0, card: 'B2', take: [], sweep: false, n: 5 }, moveNo: 5 });
  const dopo = scopa.apply(prima, 1, play('C3', 'S3'));
  const fr = ui.frames(tv(prima), tv(dopo));
  assert.equal(fr.length, 2);
  assert.equal(Object.keys(segni(ui.table(fr[0].state))).filter((k) => /nuove/.test(k)).length, 0, 'nel fotogramma della presa no');
  assert.ok(segni(ui.table(fr[1].state))['sc-1-nuove-2'], 'dopo sì');
});

test('scopa, regia: in quattro sulla TV i conti di ogni coppia una volta sola, con i nomi; ai posti i dorsi. In due, in tre e sul telefono come prima', () => {
  const m = createMatch(scopa, { seats: 4, seed: SEED });
  for (let k = 0; k < 5; k++){ const t = m.status().turn; m.act(t, m.legal(t)[0]); }
  const html = ui.table(vista(m, null, 4));
  assert.match(html, /class="sc n4 sc-con-striscia"/);
  const striscia = html.match(/<div class="sc-punteggio">([\s\S]*?)<\/div>/)[1];
  const coppie = striscia.match(/<span class="sc-coppia-tv">[\s\S]*?(?=<span class="sc-coppia-tv">|$)/g);
  assert.equal(coppie.length, 2, 'una pillola per coppia');
  assert.match(coppie[0], /class="squadra" role="img" aria-label="Coppia gialla"><\/span>Anna e Carla/);
  assert.match(coppie[1], /class="squadra b" role="img" aria-label="Coppia azzurra"><\/span>Bruno e Dario/);
  const v = m.view(null);
  for (const t of [0, 1]){
    assert.match(coppie[t], new RegExp(`aria-label="${v.sweeps[t]} scop[ae]"`), 'le scope');
    assert.match(coppie[t], new RegExp(`aria-label="${v.wonCounts[t]} cart[ae] pres[ae]"`), 'le carte prese');
    assert.match(coppie[t], new RegExp(`aria-label="${v.scores[t]} punt[oi]"`), 'i punti');
  }
  assert.doesNotMatch(html, /sc-prese/, 'ai posti niente conti');
  assert.equal((html.match(/class="t-posto sc-posto/g) || []).length, 4, 'i quattro posti restano, con i dorsi');
  // sul telefono, in due e in tre: com'era
  assert.doesNotMatch(ui.table(vista(m, 0, 4)), /sc-punteggio/);
  for (const n of [2, 3]){
    const t = ui.table(vista(createMatch(scopa, { seats: n, seed: SEED }), null, n));
    assert.doesNotMatch(t, /sc-punteggio|sc-con-striscia/, `in ${n} niente striscia`);
    assert.equal((t.match(/class="sc-prese conti-riga"/g) || []).length, n, `in ${n} i conti ai posti`);
  }
  // a fine smazzata il riepilogo dice tutto: niente striscia
  while (m.state().phase === 'play'){ const t = m.status().turn; m.act(t, m.legal(t)[0]); }
  assert.doesNotMatch(ui.table(vista(m, null, 4)), /sc-punteggio/);
});

test('scopa, regia: «Re bello» (livello 2, come il settebello) solo con l’opzione; «Napola» nel riepilogo, non a fine partita', () => {
  const mv = { seat: 1, card: 'C10', take: ['D10'], sweep: false, n: 7 };
  const conRe = (reBello) => ({ table: { members: gente(2), phase: 'partita' }, me: null, view: { rules: { reBello, napola: false } } });
  assert.deepEqual(segni(scenePresa(conRe(true), mv, 'sc-1'))['sc-1-7-rebello'], { livello: 2, titolo: 'Re bello', sotto: 'Bruno', carte: 'D10' });
  assert.deepEqual(segni(scenePresa(conRe(false), mv, 'sc-1')), {}, 'senza l’opzione niente');
  assert.deepEqual(segni(scenePresa(conRe(true), { ...mv, take: [], card: 'D10' }, 'sc-1')), {}, 'il re calato senza prendere no');
  assert.equal(segni(scenePresa({ ...conRe(true), me: { seat: 1 } }, mv, 'sc-1'))['sc-1-7-rebello'].sotto, '', 'a chi l’ha preso, senza il nome');
  // il re di denari che prende il settebello: tutti e due, prima il settebello
  assert.deepEqual(Object.keys(segni(scenePresa(conRe(true), { ...mv, card: 'D10', take: ['D7', 'C3'] }, 'sc-1'))), ['sc-1-7-sette', 'sc-1-7-rebello']);
  // la napola: nel riepilogo della smazzata, accanto a chi l'ha fatta
  const a = ['D1', 'D2', 'D3', 'D4', 'D7', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'S1', 'S2', 'S3', 'S4', 'B1', 'B2', 'B3'];
  const b = deck40().filter((c) => !a.includes(c) && !['C5', 'S5'].includes(c));
  const mk = (scores, napola = true) => state({ options: { punti: 11, treRe: true, napola }, scores, sweeps: [0, 0], hands: [[], ['C5']], turn: 1, table: ['S5'], won: [a.slice(), b.slice()], lastTaker: 0 });
  const tv = (s) => ({ table: { members: gente(2), phase: s.phase === 'over' ? 'fine' : 'partita' }, me: null, view: scopa.view(s, null), legal: [], status: scopa.status(s) });
  const napole = (s) => Object.keys(segni(ui.table(tv(s)))).filter((k) => /napola/.test(k));
  const mano = scopa.apply(mk([0, 0]), 1, play('C5', 'S5'));
  assert.equal(mano.phase, 'smazzata');
  const t = ui.table(tv(mano));
  assert.deepEqual(segni(t)['sc-1-napola-0'], { livello: 2, titolo: 'Napola', sotto: 'Anna', carte: 'D1 D2 D3' });
  assert.match(t, /<li class="sc-parte[^"]*"[^>]*>(?:(?!<\/li>)[\s\S])*scena-sc-1-napola-0/, 'nella parte di chi l’ha fatta');
  assert.deepEqual(napole(scopa.apply(mk([0, 0], false), 1, play('C5', 'S5'))), [], 'senza l’opzione niente');
  const fine = scopa.apply(mk([10, 9]), 1, play('C5', 'S5'));
  assert.equal(fine.phase, 'over');
  assert.deepEqual(napole(fine), [], 'a fine partita c’è il pannello: nessuna scena');
});
