import test from 'node:test';
import assert from 'node:assert/strict';
import briscola, { cardPoints, trickWinner } from '../../games/briscola/rules.js';
import { chooseMove } from '../../games/briscola/bot.js';
import ui from '../../games/briscola/ui.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40 } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const t = (...cards) => cards.map((card, seat) => ({ seat, card }));

function playOut(m, pick = (legal) => legal[0]){
  let guard = 0;
  while (!m.status().over){
    const seat = m.status().turn;
    m.act(seat, pick(m.legal(seat), seat));
    assert.ok(++guard < 200, 'la partita non finisce');
  }
  return m.status().result;
}

test('briscola: i punti del mazzo sono 120', () => {
  assert.equal(deck40().reduce((s, c) => s + cardPoints(c), 0), 120);
});

test('briscola: chi prende la mano', () => {
  assert.equal(trickWinner(t('D2', 'D1'), 'C'), 1, 'stesso seme: asso batte due');
  assert.equal(trickWinner(t('D3', 'D10'), 'C'), 0, 'il tre batte il re');
  assert.equal(trickWinner(t('D1', 'S7'), 'C'), 0, 'seme diverso senza briscola: prende chi è uscito');
  assert.equal(trickWinner(t('D1', 'C2'), 'C'), 1, 'la briscola più piccola batte l’asso');
  assert.equal(trickWinner(t('C2', 'C3', 'D1', 'C1'), 'C'), 3, 'tra briscole vince la più alta');
  assert.equal(trickWinner(t('S4', 'S2', 'S7', 'S5'), 'C'), 2, 'scartine: 7 batte 5, 4, 2');
});

test('briscola: distribuzione a due, tre e quattro giocatori', () => {
  for (const [n, stock, total] of [[2, 34, 40], [3, 30, 39], [4, 28, 40]]){
    const m = createMatch(briscola, { seats: n, seed: SEED });
    const s = m.state();
    assert.deepEqual(s.hands.map((h) => h.length), Array(n).fill(3));
    assert.equal(s.stock.length, stock);
    assert.equal(s.stock.at(-1), s.briscola, 'la briscola scoperta si pesca per ultima');
    assert.equal(new Set([...s.stock, ...s.hands.flat()]).size, total, 'nessuna carta doppia o mancante');
  }
  const tre = createMatch(briscola, { seats: 3, seed: SEED, options: { dueTolto: 'S' } }).state();
  assert.ok(![...tre.stock, ...tre.hands.flat()].includes('S2'));
});

test('briscola: numero di giocatori e varianti non previste sono rifiutati', () => {
  assert.throws(() => createMatch(briscola, { seats: 5, seed: SEED }), RuleError);
  assert.throws(() => createMatch(briscola, { seats: 2, seed: SEED, options: { inventata: 1 } }), RuleError);
  assert.throws(() => createMatch(briscola, { seats: 3, seed: SEED, options: { dueTolto: 'X' } }), RuleError);
});

test('briscola: la vista del tavolo e degli altri non mostra carte in mano', () => {
  const m = createMatch(briscola, { seats: 4, seed: SEED });
  const table = m.view(null);
  assert.equal(table.hand, undefined);
  assert.equal(JSON.stringify(table).includes(m.state().hands[0][0]) && table.briscola !== m.state().hands[0][0], false);
  const mine = m.view(1);
  assert.deepEqual(mine.hand, m.state().hands[1]);
  for (const other of [0, 2, 3]) for (const c of m.state().hands[other]) assert.ok(!JSON.stringify(mine).includes(`"${c}"`), `la vista del posto 1 contiene ${c}`);
  assert.equal(mine.points, undefined, 'i punti non si vedono durante la partita');
  assert.equal(JSON.stringify(mine).includes('stock"'), false, 'il mazzo non è nella vista');
});

test('briscola: turni, mosse non valide e pescata', () => {
  const m = createMatch(briscola, { seats: 2, seed: SEED });
  assert.deepEqual(m.legal(1), []);
  assert.throws(() => m.act(1, { type: 'gioca', card: m.state().hands[1][0] }), RuleError);
  assert.throws(() => m.act(0, { type: 'gioca', card: m.state().hands[1][0] }), RuleError, 'carta di un altro');
  const before = m.state();
  m.act(0, m.legal(0)[0]);
  assert.equal(before.hands[0].length, 3, 'apply non modifica lo stato precedente');
  assert.equal(m.status().turn, 1);
  m.act(1, m.legal(1)[0]);
  const s = m.state();
  assert.equal(s.trick.length, 0);
  assert.deepEqual(s.hands.map((h) => h.length), [3, 3], 'dopo la presa si pesca');
  assert.equal(s.stock.length, 32);
  assert.equal(s.turn, s.lastTrick.winner, 'chi prende gioca per primo');
  assert.equal(s.hands[s.lastTrick.winner].at(-1), before.stock[0], 'chi prende pesca per primo');
});

test('briscola: partite complete, 120 punti distribuiti, risultato coerente', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < 20; k++){
    const seed = (k * 7919 + n).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const m = createMatch(briscola, { seats: n, seed });
    const r = playOut(m, (legal) => legal[rng.int(legal.length)]);
    const tolto = n === 3 ? 0 : 0;   // il due non vale punti
    assert.equal(r.points.reduce((a, b) => a + b, 0), 120 - tolto);
    assert.equal(r.points.length, n === 4 ? 2 : n);
    if (r.draw) assert.deepEqual(r.winners, []); else assert.equal(r.points[r.winners[0]], Math.max(...r.points));
    assert.equal(m.view(0).won.flat().length, n === 3 ? 39 : 40);
    assert.throws(() => m.act(0, { type: 'gioca', card: 'D1' }), RuleError, 'a partita finita non si gioca');
  }
});

// La regola scritta dice «Se i primi sono pari, è patta» (in 3 anche sotto 60): il titolo della fine dice i loro punti.
test('briscola: il titolo della patta dice i punti dei primi («Patta: 50 pari» in 3, «Patta: 60 pari» in 2 e in 4)', () => {
  const nomi = ['Anna', 'Bruno', 'Carla', 'Dario'];
  const fine = (n, won) => {
    const m = createMatch(briscola, { seats: n, seed: SEED });
    playOut(m);
    const s = { ...m.state(), won }, status = briscola.status(s);
    const members = nomi.slice(0, n).map((name, seat) => ({ seat, name }));
    const titolo = (seat) => ui.result({ table: { members, phase: 'fine' }, me: seat == null ? null : { seat }, view: briscola.view(s, seat), legal: [], status }).match(/<h2 class="fine-titolo">([^<]*)<\/h2>/)[1];
    return { r: status.result, titoli: [...Array.from({ length: n }, (_, seat) => titolo(seat)), titolo(null)] };
  };
  const zero = (tolto) => deck40().filter((c) => c !== tolto && !cardPoints(c));
  // in 3: 50, 50 e 20 (il due di coppe è fuori)
  const tre = fine(3, [['D1', 'C1', 'S1', 'B1', 'D10', 'D8'], ['D3', 'C3', 'S3', 'B3', 'C10', 'S10', 'C8'], ['B10', 'D9', 'C9', 'S9', 'B9', 'S8', 'B8', ...zero('C2')]]);
  assert.deepEqual(tre.r, { points: [50, 50, 20], winners: [], draw: true });
  assert.deepEqual(tre.titoli, Array(4).fill('Patta: 50 pari'), 'in 3 i primi sono pari a 50, non a 60');
  // in 2 e in 4: 60 a 60
  const meta = ['D1', 'C1', 'S1', 'B1', 'D3', 'D10', 'D8'];
  const resto = deck40().filter((c) => !meta.includes(c));
  for (const n of [2, 4]){
    const f = fine(n, [meta, resto]);
    assert.deepEqual(f.r, { points: [60, 60], winners: [], draw: true });
    assert.deepEqual(f.titoli, Array(n + 1).fill('Patta: 60 pari'));
  }
});

test('briscola: in quattro, a mazzo finito, i compagni vedono le carte (variante)', () => {
  for (const on of [true, false]){
    const m = createMatch(briscola, { seats: 4, seed: SEED, options: { carteDelCompagno: on } });
    while (m.state().stock.length) { const s = m.status().turn; m.act(s, m.legal(s)[0]); }
    while (m.state().trick.length) { const s = m.status().turn; m.act(s, m.legal(s)[0]); }
    if (m.status().over) continue;
    const v = m.view(0);
    if (on) assert.deepEqual(v.partnerHand, m.state().hands[2]); else assert.equal(v.partnerHand, undefined);
  }
});

test('briscola: stessa partita dal seme e dal registro (verificabilità), ripresa da salvataggio', () => {
  const m = createMatch(briscola, { seats: 2, seed: SEED });
  for (let i = 0; i < 9; i++){ const s = m.status().turn; m.act(s, m.legal(s).at(-1)); }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  const again = replay(briscola, snap);
  assert.deepEqual(again.state(), m.state());
  const resumed = createMatch(briscola, { saved: snap });
  assert.deepEqual(playOut(resumed), playOut(m));
});

test('briscola: il computer gioca solo mosse valide e il livello normale batte il caso', () => {
  let wins = 0, games = 60;
  for (let k = 0; k < games; k++){
    const seed = (k * 104729 + 17).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const m = createMatch(briscola, { seats: 2, seed });
    const r = playOut(m, (legal, seat) => (seat === 0 ? chooseMove(m.view(0), legal, { rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (r.winners[0] === 0) wins++;
  }
  assert.ok(wins >= games * 0.7, `il computer ha vinto ${wins}/${games} contro mosse a caso`);
});

test('briscola: il computer non spreca il carico quando non può prendere', () => {
  const view = { seats: 2, seat: 1, briscola: 'C5', stockCount: 20, teams: [0, 1], trick: [{ seat: 0, card: 'C1' }] };
  const legal = ['D1', 'S4', 'B10'].map((card) => ({ type: 'gioca', card }));
  assert.equal(chooseMove(view, legal).card, 'S4');
});
