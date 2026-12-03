import test from 'node:test';
import assert from 'node:assert/strict';
import game, { handValue, isReale, betChoices, MATTA } from '../../games/sette-e-mezzo/rules.js';
import { chooseMove } from '../../games/sette-e-mezzo/bot.js';
import ui, { pointsText } from '../../games/sette-e-mezzo/ui.js';
import { createMatch, replay, RuleError, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40 } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const sum = (list) => list.reduce((a, b) => a + b, 0);
const seatsOf = (m) => Array.from({ length: m.seats }, (_, i) => i);

/** Gioca fino alla fine: a ogni passo sceglie tra i posti che hanno una mossa valida. */
function playOut(m, pick, { each, seatPick = (seats) => seats[0] } = {}){
  let guard = 0;
  while (!m.status().over){
    const can = seatsOf(m).filter((i) => m.legal(i).length);
    assert.ok(can.length, 'partita ferma: nessuno può muovere');
    const seat = seatPick(can);
    m.act(seat, pick(m.legal(seat), seat));
    each?.(m);
    assert.ok(++guard < 5000, 'la partita non finisce');
  }
  return m.status().result;
}

/** Stato preparato: carte coperte e mazzo decisi dalla prova; tutti puntano `bet`. hidden[posto] = carta coperta. */
function rigged({ seats = 3, options = {}, hidden, stock, bet = 5, bets }){
  const m = createMatch(game, { seats, seed: SEED, options });
  let s = structuredClone(m.state());
  hidden.forEach((c, i) => { s.hands[i].cards = [c]; });
  s.stock = stock.slice();
  for (const p of s.order) s = game.apply(s, p, { type: 'punta', amount: bets?.[p] ?? bet });
  return s;
}
const run = (s, moves) => moves.reduce((st, [seat, type]) => game.apply(st, seat, { type }), s);

test('sette e mezzo: valori delle carte', () => {
  assert.equal(handValue(['C1']), 1);
  assert.equal(handValue(['S7']), 7);
  for (const c of ['C8', 'S9', 'B10', 'D8', 'D9']) assert.equal(handValue([c]), 0.5, c);
  assert.equal(handValue(['C3', 'S4', 'B8']), 7.5);
  assert.equal(handValue(['C5', 'S5']), 10);
  const noMatta = deck40().filter((c) => c !== MATTA);
  assert.equal(sum(noMatta.map((c) => handValue([c]))), 4 * 28 + 11 * 0.5);
});

test('sette e mezzo: la matta prende il valore più conveniente senza sballare', () => {
  assert.equal(handValue([MATTA]), 7, 'da sola: fino a 7');
  assert.equal(handValue([MATTA], true), 0.5, 'variante: da sola vale mezzo');
  assert.equal(handValue([MATTA, 'C8']), 7.5, 'con una figura: 7 + mezzo');
  assert.equal(handValue([MATTA, 'C8'], true), 7.5, 'la variante vale solo per la matta da sola');
  assert.equal(handValue(['C7', MATTA]), 7.5, 'con un sette: mezzo');
  assert.equal(handValue(['C4', MATTA]), 7, 'con un quattro: 3');
  assert.equal(handValue(['C4', 'S8', MATTA]), 7.5, '4 e mezzo + 3');
  assert.equal(handValue(['C6', 'S1', MATTA]), 7.5, 'a 7 la matta vale mezzo');
  assert.equal(handValue(['C6', 'S8', 'B8', MATTA]), 7.5, 'a 7 con due figure: mezzo');
  assert.equal(handValue(['C5', 'S4', MATTA]), 9.5, 'già oltre: resta sballato');
});

test('sette e mezzo: il reale è fatto con due carte', () => {
  assert.ok(isReale(['C7', 'S8']));
  assert.ok(isReale([MATTA, 'S9']));
  assert.ok(isReale(['B7', MATTA]));
  assert.ok(!isReale(['C3', 'S4', 'B8']), 'tre carte: non è reale');
  assert.ok(!isReale(['C7', 'S1']));
  assert.ok(!isReale(['C7', 'S8'], true), 'variante: semi diversi');
  assert.ok(isReale(['C7', 'C8'], true));
  assert.ok(isReale([MATTA, 'S8'], true), 'la matta sta con ogni seme');
});

test('sette e mezzo: puntate possibili, finite e dentro i limiti', () => {
  assert.deepEqual(betChoices(10, 100), [1, 2, 5, 10]);
  assert.deepEqual(betChoices(50, 100), [1, 2, 5, 10, 20, 50]);
  assert.deepEqual(betChoices(10, 3), [1, 2, 3]);
  assert.deepEqual(betChoices(20, 7), [1, 2, 5, 7]);
  assert.deepEqual(betChoices(10, 0), []);
});

test('sette e mezzo: distribuzione, una carta coperta a testa, banco al posto 0', () => {
  for (let n = 2; n <= 12; n++){
    const s = createMatch(game, { seats: n, seed: SEED }).state();
    assert.equal(s.banco, 0);
    assert.equal(game.rotateDeal, false);
    assert.deepEqual(s.order, Array.from({ length: n - 1 }, (_, i) => i + 1));
    assert.ok(s.hands.every((h) => h.cards.length === 1));
    assert.equal(s.stock.length, 40 - n);
    assert.equal(new Set([...s.stock, ...s.hands.flatMap((h) => h.cards)]).size, 40);
    assert.deepEqual(s.chips, Array(n).fill(100));
  }
  assert.throws(() => createMatch(game, { seats: 13, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 1, seed: SEED }), RuleError);
});

test('sette e mezzo: puntate contemporanee in qualunque ordine; il banco non punta', () => {
  const m = createMatch(game, { seats: 5, seed: SEED });
  assert.deepEqual(m.legal(0), [], 'il banco non punta');
  for (const p of [1, 2, 3, 4]) assert.deepEqual(m.legal(p).map((a) => a.amount), [1, 2, 5, 10]);
  assert.throws(() => m.act(2, { type: 'carta' }), RuleError, 'prima si punta');
  assert.throws(() => m.act(2, { type: 'punta', amount: 3 }), RuleError, 'valore non previsto');
  m.act(3, { type: 'punta', amount: 5 });
  m.act(1, { type: 'punta', amount: 1 });
  assert.deepEqual(m.legal(3), [], 'chi ha puntato aspetta');
  assert.throws(() => m.act(3, { type: 'punta', amount: 5 }), RuleError);
  assert.deepEqual(m.view(null).waiting, [2, 4]);
  assert.equal(m.status().turn, 2, 'turn indica il primo che manca');
  m.act(4, { type: 'punta', amount: 10 });
  assert.equal(m.state().phase, 'puntate');
  m.act(2, { type: 'punta', amount: 2 });
  assert.equal(m.state().phase, 'giro');
  assert.equal(m.status().turn, 1, 'comincia il primo dopo il banco');
  assert.deepEqual(m.state().bets, [null, 1, 2, 5, 10]);
  assert.deepEqual(m.legal(1), [{ type: 'carta' }, { type: 'sto' }]);
  assert.deepEqual(m.legal(2), []);
});

test('sette e mezzo: apply non modifica lo stato in ingresso', () => {
  const m = createMatch(game, { seats: 3, seed: SEED });
  const before = JSON.stringify(m.state());
  const after = game.apply(m.state(), 1, { type: 'punta', amount: 5 });
  assert.equal(JSON.stringify(m.state()), before);
  assert.notEqual(JSON.stringify(after), before);
  assert.deepEqual(JSON.parse(JSON.stringify(after)), after, 'stato solo JSON');
});

test('sette e mezzo: chi sballa scopre le carte e il banco ritira subito la puntata', () => {
  let s = rigged({ hidden: ['B2', 'C5', 'S6'], stock: ['C4', 'S3', 'B1', 'C1'] });
  s = run(s, [[1, 'carta']]);                       // 5 + 4 = 9
  assert.equal(s.hands[1].state, 'sballato');
  assert.ok(s.hands[1].shown);
  assert.deepEqual(s.chips, [105, 95, 100]);
  assert.equal(s.turn, 2, 'tocca al prossimo');
  assert.deepEqual(game.view(s, null).players[1].cards, ['C5', 'C4'], 'sballato: carte scoperte a tutti');
  assert.throws(() => game.apply(s, 1, { type: 'carta' }), RuleError);
});

test('sette e mezzo: se sballano tutti il banco non gioca', () => {
  let s = rigged({ hidden: ['B2', 'C5', 'S6'], stock: ['C4', 'S3', 'B1'] });
  s = run(s, [[1, 'carta'], [2, 'carta']]);         // 9 e 9
  assert.equal(s.phase, 'riepilogo');
  assert.deepEqual(s.chips, [110, 95, 95]);
  assert.deepEqual(s.summary.esiti, [null, 'sballato', 'sballato']);
  assert.deepEqual(s.summary.deltas, [10, -5, -5]);
});

test('sette e mezzo: pagamento semplice, parità al banco, banco che sballa', () => {
  // banco 6; il posto 1 sta a 7 (vince), il posto 2 sta a 6 (pari: vince il banco)
  let s = rigged({ hidden: ['B6', 'C7', 'S6'], stock: ['C4', 'S3'] });
  s = run(s, [[1, 'sto'], [2, 'sto']]);
  assert.equal(s.phase, 'banco');
  assert.equal(s.turn, 0);
  assert.ok(s.hands[0].shown, 'il banco gioca a carte scoperte');
  s = run(s, [[0, 'sto']]);
  assert.deepEqual(s.summary.esiti, [null, 'vince', 'perde']);
  assert.deepEqual(s.chips, [100, 105, 95]);

  // variante: a parità la puntata torna al giocatore
  s = rigged({ hidden: ['B6', 'C7', 'S6'], stock: ['C4'], options: { pari: 'puntata restituita' } });
  s = run(s, [[1, 'sto'], [2, 'sto'], [0, 'sto']]);
  assert.deepEqual(s.summary.esiti, [null, 'vince', 'pari']);
  assert.deepEqual(s.chips, [95, 105, 100]);

  // il banco sballa: paga alla pari tutti i rimasti
  s = rigged({ hidden: ['B6', 'C1', 'S2'], stock: ['C4'] });
  s = run(s, [[1, 'sto'], [2, 'sto'], [0, 'carta']]);
  assert.equal(s.hands[0].state, 'sballato');
  assert.equal(s.phase, 'riepilogo');
  assert.deepEqual(s.chips, [90, 105, 105]);
});

test('sette e mezzo: sette e mezzo con più carte ferma il giocatore, pagato alla pari, il banco resta', () => {
  let s = rigged({ hidden: ['B5', 'C3', 'S6'], stock: ['C4', 'S8', 'B1'] });
  s = run(s, [[1, 'carta']]);                       // 3 + 4 = 7: può chiedere ancora
  assert.equal(s.turn, 1);
  s = run(s, [[1, 'carta']]);                       // + figura = 7 e mezzo
  assert.equal(s.hands[1].state, 'settemezzo');
  assert.ok(s.hands[1].shown);
  assert.equal(s.turn, 2);
  s = run(s, [[2, 'sto'], [0, 'sto']]);
  assert.deepEqual(s.summary.esiti, [null, 'vince', 'vince']);
  assert.equal(s.summary.passa, null);
  assert.deepEqual(s.chips, [90, 105, 105]);
  // il banco fa 7 e mezzo con due carte: batte il 7 e mezzo fatto con tre
  s = rigged({ hidden: ['B7', 'C3', 'S6'], stock: ['C4', 'S8', 'B9'] });
  s = run(s, [[1, 'carta'], [1, 'carta'], [2, 'sto'], [0, 'carta']]);
  assert.equal(s.phase, 'riepilogo', 'il banco a 7 e mezzo si ferma da solo');
  assert.deepEqual(s.summary.esiti, [null, 'perde', 'perde']);
});

test('sette e mezzo: il reale paga doppio e fa passare il banco', () => {
  let s = rigged({ hidden: ['B5', 'C7', 'S6'], stock: ['C9', 'S1', 'B1', 'D1'] });
  s = run(s, [[1, 'carta']]);                       // 7 + figura
  assert.equal(s.hands[1].state, 'settemezzo');
  s = run(s, [[2, 'sto'], [0, 'carta']]);           // banco 5 + 1 = 6
  s = run(s, [[0, 'carta']]);                       // 7
  assert.equal(s.phase, 'banco');
  s = run(s, [[0, 'sto']]);
  assert.deepEqual(s.summary.esiti, [null, 'doppio', 'perde']);
  assert.deepEqual(s.chips, [95, 110, 95]);
  assert.equal(s.summary.passa, 1);
  assert.ok(game.view(s, null).players[1].reale);
  assert.deepEqual(game.legal(s, 1), [], 'la mano nuova la dà ancora il banco di questa mano');
  const next = game.apply(s, 0, { type: 'avanti' });
  assert.equal(next.banco, 1);
  assert.equal(next.hand, 2);
  assert.deepEqual(next.order, [2, 0], 'si comincia dal primo dopo il banco nuovo');
  assert.equal(next.phase, 'puntate');

  // il reale batte il 7 e mezzo del banco fatto con più carte
  s = rigged({ hidden: ['B3', 'C8', 'S1'], stock: ['C7', 'S4', 'B9'] });
  s = run(s, [[1, 'carta'], [2, 'sto'], [0, 'carta'], [0, 'carta']]);
  assert.equal(s.hands[0].state, 'settemezzo');
  assert.deepEqual(s.summary.esiti, [null, 'doppio', 'perde']);
  assert.equal(s.summary.passa, 1);
});

test('sette e mezzo: reale anche del banco: parità, niente doppio, il banco resta; più reali: banco al primo', () => {
  let s = rigged({ hidden: ['B7', 'C7', 'S6'], stock: ['C9', 'S9'] });
  s = run(s, [[1, 'carta'], [2, 'sto'], [0, 'carta']]);
  assert.deepEqual(s.summary.esiti, [null, 'perde', 'perde']);
  assert.equal(s.summary.passa, null);
  assert.deepEqual(s.chips, [110, 95, 95]);

  s = rigged({ seats: 4, hidden: ['B5', 'C1', 'S7', MATTA], stock: ['C9', 'S9', 'B1'] });
  s = run(s, [[1, 'sto'], [2, 'carta'], [3, 'carta'], [0, 'carta']]);   // banco 6
  s = run(s, [[0, 'sto']]);
  assert.deepEqual(s.summary.esiti, [null, 'perde', 'doppio', 'doppio']);
  assert.equal(s.summary.passa, 2, 'il primo in ordine di gioco');
  assert.deepEqual(s.chips, [85, 95, 110, 110]);

  // variante «stesso seme»: sette e figura di semi diversi è un 7 e mezzo semplice
  s = rigged({ hidden: ['B5', 'C7', 'S6'], stock: ['S9', 'B1'], options: { reale: 'sette e figura dello stesso seme' } });
  s = run(s, [[1, 'carta'], [2, 'sto'], [0, 'carta'], [0, 'sto']]);
  assert.deepEqual(s.summary.esiti, [null, 'vince', 'perde']);
  assert.equal(s.summary.passa, null);
});

test('sette e mezzo: il banco paga finché ha gettoni; chi resta senza esce dal giro e il banco passa', () => {
  let s = rigged({ seats: 4, hidden: ['B1', 'C7', 'S7', 'B7'], stock: ['C2'], bet: 10 });
  s.chips = [15, 100, 100, 85];
  s = run(s, [[1, 'sto'], [2, 'sto'], [3, 'sto'], [0, 'sto']]);
  assert.deepEqual(s.chips, [0, 110, 105, 85], 'pagati in ordine di gioco, fin dove arrivano i gettoni');
  assert.ok(s.summary.saltato);
  assert.equal(sum(s.chips), 300);
  const next = game.apply(s, 0, { type: 'avanti' });
  assert.equal(next.banco, 1, 'banco senza gettoni: passa al primo che ne ha');
  assert.deepEqual(next.order, [2, 3]);
  assert.equal(next.hands[0], null, 'chi è senza gettoni non riceve carte');
  assert.deepEqual(game.legal(next, 0), []);
  assert.equal(game.view(next, 0).players[0].state, 'fuori');
});

test('sette e mezzo: fine dopo il numero di mani, chiusura, un solo giocatore con i gettoni', () => {
  const m = createMatch(game, { seats: 2, seed: SEED, options: { mani: 10 } });
  let hands = 0;
  const r = playOut(m, (legal) => { const a = legal.find((x) => x.type === 'avanti'); if (a) hands++; return a || legal[0]; });
  assert.ok(hands <= 10 && r.hands <= 10);
  assert.equal(sum(r.chips), 200);
  assert.equal(r.ranking.length, 2);
  assert.ok(r.chips[r.ranking[0]] >= r.chips[r.ranking[1]]);
  assert.throws(() => m.act(0, { type: 'avanti' }), RuleError, 'a partita finita non si gioca');

  // «finché si vuole»: chiude il banco o il capotavola, solo dal riepilogo
  const f = createMatch(game, { seats: 3, seed: SEED, options: { mani: 0 } });
  assert.deepEqual(f.legal(0).filter((a) => a.type === 'chiudi'), []);
  let s = rigged({ hidden: ['B5', 'C7', 'S6'], stock: ['C9', 'S1', 'B1'], options: { mani: 0 } });
  s = run(s, [[1, 'carta'], [2, 'sto'], [0, 'sto']]);
  s = game.apply(s, 0, { type: 'avanti' });         // ora il banco è il posto 1
  assert.equal(s.banco, 1);
  s = game.apply(game.apply(s, 2, { type: 'punta', amount: 1 }), 0, { type: 'punta', amount: 1 });
  s = run(s, [[2, 'sto'], [0, 'sto'], [1, 'sto']]);
  assert.deepEqual(game.legal(s, 1), [{ type: 'avanti' }, { type: 'chiudi' }], 'il banco');
  assert.deepEqual(game.legal(s, 0), [{ type: 'chiudi' }], 'il capotavola');
  assert.deepEqual(game.legal(s, 2), []);
  assert.throws(() => game.apply(s, 2, { type: 'chiudi' }), RuleError);
  const over = game.apply(s, 0, { type: 'chiudi' });
  assert.equal(game.status(over).over, true);
  assert.equal(sum(game.status(over).result.chips), 300);

  // resta un solo giocatore con i gettoni: la partita finisce
  let t = rigged({ seats: 2, hidden: ['B7', 'C5'], stock: ['C1'], bet: 5, options: { mani: 0 } });
  t.chips = [195, 5];
  t = run(t, [[1, 'sto'], [0, 'sto']]);
  assert.deepEqual(t.chips, [200, 0]);
  assert.ok(game.view(t, null).last);
  assert.equal(game.status(game.apply(t, 0, { type: 'avanti' })).over, true);
});

test('sette e mezzo: le viste non contengono le carte coperte degli altri', () => {
  for (let n = 2; n <= 12; n++){
    const rng = createRng(seedOf(n));
    const m = createMatch(game, { seats: n, seed: seedOf(n), options: { mani: 10 } });
    playOut(m, (legal) => legal[rng.int(legal.length)], { seatPick: (seats) => seats[rng.int(seats.length)], each(mm){
      const s = mm.state();
      if (s.phase === 'riepilogo' || s.phase === 'over') return;
      for (const viewer of [null, ...seatsOf(mm)]){
        const json = JSON.stringify(mm.view(viewer));
        s.hands.forEach((h, i) => {
          if (!h || h.shown || i === viewer) return;
          assert.ok(!json.includes(`"${h.cards[0]}"`), `la carta coperta del posto ${i} è nella vista di ${viewer}`);
        });
        for (const c of s.stock) assert.ok(!json.includes(`"${c}"`), 'una carta del mazzo è nella vista');
        assert.ok(!json.includes('"rng"') && !json.includes('"stock"'));
      }
    } });
  }
});

test('sette e mezzo: la propria carta coperta si vede, quella degli altri no; a fine mano si scoprono tutte', () => {
  let s = rigged({ hidden: ['B5', 'C7', 'S6'], stock: ['C1', 'S1', 'B1'] });
  assert.deepEqual(game.view(s, 1).players.map((p) => p.cards), [[null], ['C7'], [null]]);
  assert.deepEqual(game.view(s, 0).players.map((p) => p.cards), [['B5'], [null], [null]], 'il banco vede la sua');
  assert.deepEqual(game.view(s, null).players.map((p) => p.cards), [[null], [null], [null]], 'la TV nessuna');
  assert.equal(game.view(s, 1).players[1].total, 7);
  assert.equal(game.view(s, 2).players[1].total, null);
  s = run(s, [[1, 'sto'], [2, 'carta']]);           // 6 + 1: carta chiesta scoperta
  assert.deepEqual(game.view(s, null).players[2].cards, [null, 'C1']);
  assert.equal(game.view(s, null).players[2].open, 1);
  s = run(s, [[2, 'sto']]);
  assert.deepEqual(game.view(s, null).players[0].cards, ['B5'], 'il banco scopre la carta quando tocca a lui');
  assert.deepEqual(game.view(s, null).players[1].cards, [null], 'chi sta resta coperto finché gioca il banco');
  s = run(s, [[0, 'sto']]);
  assert.deepEqual(game.view(s, null).players.map((p) => p.cards), [['B5'], ['C7'], ['S6', 'C1']]);
  assert.deepEqual(game.view(s, null).players.map((p) => p.total), [5, 7, 7]);
});

test('sette e mezzo: variante «si punta prima di vedere la carta»', () => {
  const m = createMatch(game, { seats: 3, seed: SEED, options: { puntata: 'prima di vedere la carta' } });
  assert.deepEqual(m.view(1).players[1].cards, [null]);
  assert.ok(!JSON.stringify(m.view(1)).includes(`"${m.state().hands[1].cards[0]}"`));
  m.act(1, { type: 'punta', amount: 1 }); m.act(2, { type: 'punta', amount: 1 });
  assert.deepEqual(m.view(1).players[1].cards, m.state().hands[1].cards);
});

test('sette e mezzo: variante «la matta da sola vale mezzo» e varianti sconosciute rifiutate', () => {
  let s = rigged({ hidden: ['B5', MATTA, 'S6'], stock: ['C1'], options: { mattaDaSola: 'mezzo punto' } });
  assert.equal(game.view(s, 1).players[1].total, 0.5);
  s = rigged({ hidden: ['B5', MATTA, 'S6'], stock: ['C1'] });
  assert.equal(game.view(s, 1).players[1].total, 7);
  assert.throws(() => resolveOptions(game, { gettoni: 75 }), RuleError);
  assert.throws(() => resolveOptions(game, { tripla: true }), RuleError);
});

test('sette e mezzo: mazzo finito, non si può più chiedere carta', () => {
  let s = rigged({ hidden: ['B5', 'C1', 'S6'], stock: ['C2'] });
  s = run(s, [[1, 'carta']]);
  assert.deepEqual(game.legal(s, 1), [{ type: 'sto' }]);
  assert.throws(() => game.apply(s, 1, { type: 'carta' }), RuleError);
});

test('sette e mezzo: partite complete casuali da 2 a 12 giocatori, i gettoni si conservano sempre', () => {
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 6; k++){
    const seed = seedOf(n * 100 + k);
    const rng = createRng(seed);
    const options = { gettoni: [50, 100, 200][k % 3], puntataMassima: [5, 10, 20, 50][k % 4], mani: k === 5 ? 0 : 10,
      pari: k % 2 ? 'puntata restituita' : 'vince il banco' };
    const m = createMatch(game, { seats: n, seed, options });
    const total = n * options.gettoni;
    let steps = 0;
    const r = playOut(m, (legal) => {
      // «finché si vuole»: si chiude dopo un po', altrimenti le mosse a caso possono durare a lungo
      const moves = legal.filter((a) => a.type !== 'chiudi' || (options.mani === 0 && steps > 300));
      return (moves.length ? moves : legal)[rng.int((moves.length ? moves : legal).length)];
    }, { seatPick: (seats) => seats[rng.int(seats.length)], each(mm){
      steps++;
      const s = mm.state();
      assert.equal(sum(s.chips), total, 'la somma dei gettoni non cambia mai');
      assert.ok(s.chips.every((c) => Number.isInteger(c) && c >= 0), 'nessuno va sotto zero');
      assert.equal(sum(s.deltas), 0);
      if (s.phase !== 'over') assert.equal(new Set([...s.stock, ...s.hands.flatMap((h) => (h ? h.cards : []))]).size, s.stock.length + s.hands.reduce((t, h) => t + (h ? h.cards.length : 0), 0), 'nessuna carta doppia');
    } });
    assert.equal(sum(r.chips), total);
    assert.equal(r.chips[r.ranking[0]], Math.max(...r.chips));
    assert.deepEqual(r.winners, r.ranking.filter((i) => r.chips[i] === Math.max(...r.chips)));
    assert.equal(r.draw, r.winners.length > 1);
    assert.deepEqual(JSON.parse(JSON.stringify(m.state())), m.state());
  }
});

test('sette e mezzo: stessa partita dal seme e dal registro (anche le mescolate delle mani successive), ripresa', () => {
  const pick = (legal) => legal.find((a) => a.type === 'avanti') || legal.at(-1);
  const m = createMatch(game, { seats: 4, seed: SEED });
  let guard = 0;
  while (m.state().hand < 4 && !m.status().over){ const seat = seatsOf(m).find((i) => m.legal(i).length); m.act(seat, pick(m.legal(seat))); assert.ok(++guard < 500); }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  const again = replay(game, snap);
  assert.deepEqual(again.state(), m.state());
  const other = createMatch(game, { seats: 4, seed: seedOf(999) });
  assert.notDeepEqual(other.state().stock, createMatch(game, { seats: 4, seed: SEED }).state().stock);
  const resumed = createMatch(game, { saved: snap });
  assert.deepEqual(playOut(resumed, pick), playOut(m, pick));
  const first = createMatch(game, { seats: 4, seed: SEED }).state();
  assert.notDeepEqual(m.state().stock.slice(0, 10), first.stock.slice(0, 10), 'ogni mano ha la sua mescolata');
});

test('sette e mezzo: il computer fa solo mosse valide, usa solo la vista e non chiude la partita', () => {
  for (const level of ['facile', 'normale', 'bravo']) for (let n = 2; n <= 12; n += 2){
    const seed = seedOf(n * 31 + level.length);
    const rng = createRng(seed);
    const m = createMatch(game, { seats: n, seed, options: { mani: 10 } });
    const r = playOut(m, (legal, seat) => {
      const a = chooseMove(m.view(seat), legal, { level, rnd: rng.next });
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)), `mossa non valida: ${JSON.stringify(a)}`);
      assert.notEqual(a.type, 'chiudi');
      return a;
    }, { seatPick: () => m.status().turn });          // come fa il tavolo: gioca il posto indicato da status().turn
    assert.equal(sum(r.chips), n * 100);
  }
  assert.equal(chooseMove({}, []), null);
  assert.equal(chooseMove({}, [{ type: 'chiudi' }]), null, 'il capotavola-computer non chiude');
});

test('sette e mezzo: il computer sta a 7, chiede carta a 2, da banco chiede se perde di sicuro', () => {
  const base = { phase: 'giro', seat: 1, banco: 0, turn: 1, order: [1], chips: [100, 100], bets: [null, 5] };
  const legal = [{ type: 'carta' }, { type: 'sto' }];
  const me = (total) => ({ ...base, players: [{ cards: [null], total: null, open: 0, state: 'gioca' }, { cards: ['C7'], total, open: 0, state: 'gioca' }] });
  assert.equal(chooseMove(me(7), legal).type, 'sto');
  assert.equal(chooseMove(me(2), legal).type, 'carta');
  const bank = { phase: 'banco', seat: 0, banco: 0, turn: 0, order: [1], chips: [100, 100], bets: [null, 5],
    players: [{ cards: ['C6'], total: 6, open: 0, state: 'gioca' }, { cards: [null, 'S7'], total: null, open: 7, state: 'sta' }] };
  assert.equal(chooseMove(bank, legal).type, 'carta', 'il giocatore ha almeno 7 e mezzo scoperto');
});

test('sette e mezzo: interfaccia, azioni dei pulsanti e testi', () => {
  const members = [0, 1, 2].map((seat) => ({ id: `g${seat}`, name: ['Ada', 'Pino', '<b>Lella'][seat], seat, bot: null }));
  const stFor = (m, seat) => ({ table: { members, options: m.options, game: 'sette-e-mezzo' }, me: seat == null ? null : { seat, id: `g${seat}` },
    view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });
  const m = createMatch(game, { seats: 3, seed: SEED, options: { mani: 10 } });
  assert.deepEqual(ui.act(stFor(m, 1), 'punta:5'), { type: 'punta', amount: 5 });
  assert.equal(ui.act(stFor(m, 1), 'punta:3'), null);
  assert.equal(ui.act(stFor(m, 1), 'carta'), null, 'non è una mossa valida adesso');
  assert.equal(ui.act(stFor(m, 0), 'punta:5'), null, 'il banco non punta');
  assert.match(ui.hand(stFor(m, 1)), /data-act="punta:10"/);
  assert.ok(ui.table(stFor(m, null)).includes('&lt;b&gt;Lella') && !ui.table(stFor(m, null)).includes('<b>Lella'), 'i nomi sono protetti');
  const hidden = m.state().hands.map((h) => h.cards[0]);
  for (const c of hidden) assert.ok(!ui.table(stFor(m, null)).includes(`data-card="${c}"`), 'la TV non disegna carte coperte');
  assert.ok(ui.hand(stFor(m, 1)).includes(`data-card="${hidden[1]}"`), 'il telefono mostra la propria carta');
  assert.deepEqual(ui.tap(), { sel: null });
  assert.equal(pointsText(0.5), 'mezzo'); assert.equal(pointsText(7.5), '7 e mezzo'); assert.equal(pointsText(4), '4');

  const html = [];
  playOut(m, (legal) => legal.find((a) => a.type === 'avanti') || legal[0], { each(mm){
    for (const seat of [null, 0, 1, 2]){
      const st = stFor(mm, seat);
      html.push(ui.table(st));
      if (mm.status().over) html.push(ui.result(st)); else html.push(ui.hand(st));
    }
    const st = stFor(mm, mm.status().turn ?? 0);
    for (const a of st.legal) assert.deepEqual(ui.act(st, a.type === 'punta' ? `punta:${a.amount}` : a.type), a);
  } });
  const all = html.join('\n');
  assert.ok(!/undefined|NaN|\[object/.test(all), 'testi incompleti');
  assert.ok(!/denaro|soldi|euro|scommess|vincita/i.test(all), 'solo gettoni e puntate');
  assert.match(all, /data-act="carta"/); assert.match(all, /data-act="sto"/); assert.match(all, /data-act="avanti"/);
  assert.deepEqual(ui.frames(null, stFor(m, null)).map((f) => f.ms), [0]);
});
