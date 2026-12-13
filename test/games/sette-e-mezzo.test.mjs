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
const LIBERA = { posta: 'libera', monete: 100, puntataMassima: 10 };   // parametri interni: non sono tra le varianti
/** Partita guidata chiamando le regole direttamente (per i parametri interni che createMatch rifiuta). */
function direct({ seats, options = {}, seed = SEED }){
  let s = game.setup({ seats, options: { ...resolveOptions(game, {}), ...options }, rng: createRng(seed) });
  return { seats, options: s.options, state: () => s, status: () => game.status(s), legal: (i) => game.legal(s, i), view: (i) => game.view(s, i ?? null),
    act(i, a){
      if (game.status(s).over) throw new RuleError('la partita è finita', 'finita');
      if (!game.legal(s, i).some((x) => JSON.stringify(x) === JSON.stringify(a))) throw new RuleError('mossa non valida in questo momento');
      s = game.apply(s, i, a); return game.status(s);
    } };
}

/** Stato preparato (posta libera, 100 monete, salvo `fixed`): carte coperte e mazzo decisi dalla prova. */
function rigged({ seats = 3, options = {}, hidden, stock, bet = 5, bets, fixed = false }){
  let s = structuredClone(direct({ seats, options: fixed ? options : { ...LIBERA, ...options } }).state());
  hidden.forEach((c, i) => { s.hands[i].cards = [c]; });
  s.stock = stock.slice();
  if (!fixed) for (const p of s.order) s = game.apply(s, p, { type: 'punta', amount: bets?.[p] ?? bet });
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
    assert.deepEqual(s.chips, Array(n).fill(20), '20 monete a testa');
    assert.equal(s.phase, 'giro', 'posta fissa: niente puntate, si comincia dal giro');
    assert.equal(s.turn, 1);
    assert.deepEqual(s.bets, [null, ...Array(n - 1).fill(1)], 'una moneta a testa, il banco non mette niente');
  }
  assert.throws(() => createMatch(game, { seats: 13, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 1, seed: SEED }), RuleError);
});

test('sette e mezzo: puntate contemporanee in qualunque ordine; il banco non punta', () => {
  const m = direct({ seats: 5, options: LIBERA });
  assert.equal(m.state().phase, 'puntate');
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
  const after = game.apply(m.state(), 1, { type: 'carta' });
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
  s = rigged({ hidden: ['B6', 'C7', 'S6'], stock: ['C4'], options: { pari: 'nessuno paga' } });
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
  assert.equal(sum(r.chips), 40);
  assert.equal(r.ranking.length, 2);
  assert.ok(r.chips[r.ranking[0]] >= r.chips[r.ranking[1]]);
  assert.throws(() => m.act(0, { type: 'avanti' }), RuleError, 'a partita finita non si gioca');

  // «finché si vuole»: chiude il banco o il capotavola, solo dal riepilogo
  const f = createMatch(game, { seats: 3, seed: SEED, options: { mani: 0 } });
  assert.deepEqual(seatsOf(f).flatMap((i) => f.legal(i)).filter((a) => a.type === 'chiudi'), []);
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

test('sette e mezzo: posta libera (interna), si punta prima di vedere la carta', () => {
  const m = direct({ seats: 3, options: { ...LIBERA, puntata: 'prima di vedere la carta' } });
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
  assert.throws(() => resolveOptions(game, { monete: 75 }), RuleError);
  assert.throws(() => resolveOptions(game, { tripla: true }), RuleError);
  assert.deepEqual(Object.keys(game.options), ['monete', 'mani', 'pari', 'reale', 'mattaDaSola', 'cambio'], 'solo le varianti utili con la posta fissa');
  for (const k of ['posta', 'puntataMassima', 'puntata']) assert.throws(() => createMatch(game, { seats: 3, seed: SEED, options: { [k]: 'libera' } }), RuleError, `${k} non si può scegliere`);
  assert.deepEqual(resolveOptions(game, {}), { monete: 20, mani: 10, pari: 'vince il banco', reale: 'sette e figura', mattaDaSola: 'da 1 a 7', cambio: 'no' });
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
    const options = { monete: [10, 20, 50][k % 3], mani: k === 5 ? 0 : 10, pari: k % 2 ? 'nessuno paga' : 'vince il banco' };
    // metà con la posta fissa (come si gioca), metà con la posta libera (parametro interno)
    const m = k % 2 ? direct({ seats: n, seed, options: { ...options, posta: 'libera', puntataMassima: [5, 10, 20, 50][k % 4] } }) : createMatch(game, { seats: n, seed, options });
    const total = n * options.monete;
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
      if (k % 2 === 0){ assert.notEqual(s.phase, 'puntate'); assert.ok(s.bets.every((b) => b == null || b === 1), 'posta fissa: sempre 1'); assert.ok(seatsOf(mm).every((i) => mm.legal(i).every((a) => a.type !== 'punta'))); }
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
    assert.equal(sum(r.chips), n * 20);
    // posta libera (interna): il computer punta solo valori validi
    const f = direct({ seats: n, seed, options: LIBERA });
    playOut(f, (legal, seat) => {
      const a = chooseMove(f.view(seat), legal, { level, rnd: rng.next });
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)), `mossa non valida: ${JSON.stringify(a)}`);
      return a;
    }, { seatPick: () => f.status().turn });
    assert.equal(sum(f.state().chips), n * 100);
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

test('sette e mezzo: posta fissa, una moneta a mano: semplice, doppio, banco che passa, chi finisce le monete', () => {
  // banco 5; posto 1 fa il reale (7 + figura), posto 2 sta a 6, posto 3 sballa
  let s = rigged({ seats: 4, fixed: true, hidden: ['B5', 'C7', 'S6', 'B4'], stock: ['C9', 'S5', 'B1'] });
  assert.equal(s.phase, 'giro');
  assert.throws(() => game.apply(s, 1, { type: 'punta', amount: 1 }), RuleError, 'con la posta fissa non si punta');
  s = run(s, [[1, 'carta'], [2, 'sto'], [3, 'carta']]);
  assert.deepEqual(s.chips, [21, 20, 20, 19], 'chi sballa lascia subito la sua moneta');
  s = run(s, [[0, 'sto']]);
  assert.deepEqual(s.summary.esiti, [null, 'doppio', 'vince', 'sballato']);
  assert.deepEqual(s.chips, [18, 22, 21, 19], 'reale: 2 monete; chi vince: 1');
  assert.equal(s.summary.passa, 1);
  s = game.apply(s, 0, { type: 'avanti' });
  assert.equal(s.banco, 1);
  assert.equal(s.phase, 'giro', 'la mano nuova comincia subito dal giro');
  assert.equal(s.turn, 2);
  assert.deepEqual(s.bets, [1, null, 1, 1]);

  // l'ultima moneta: chi la perde esce dal giro; la partita continua finché due ne hanno
  s = rigged({ seats: 3, fixed: true, hidden: ['B7', 'C5', 'S6'], stock: ['C1'] });
  s.chips = [30, 1, 29];
  s = run(s, [[1, 'sto'], [2, 'sto'], [0, 'sto']]);
  assert.deepEqual(s.chips, [32, 0, 28]);
  s = game.apply(s, 0, { type: 'avanti' });
  assert.equal(s.hands[1], null);
  assert.deepEqual(s.order, [2]);
  assert.equal(game.view(s, 1).players[1].state, 'fuori');
  assert.equal(game.status(s).over, false);
});

test('sette e mezzo: posta fissa, fine dopo N mani e classifica per monete', () => {
  for (const mani of [10, 20]){
    const m = createMatch(game, { seats: 5, seed: seedOf(mani), options: { mani } });
    let deals = 1;
    const r = playOut(m, (legal) => { const a = legal.find((x) => x.type === 'avanti'); if (a && !m.view(null).last) deals++; return a || legal.find((x) => x.type === 'sto'); },
      { each(mm){ assert.ok(mm.state().hand <= mani); } });
    assert.equal(deals, mani, 'si giocano tutte le mani');
    assert.equal(r.hands, mani);
    assert.equal(sum(r.chips), 100);
    for (let i = 1; i < r.ranking.length; i++) assert.ok(r.chips[r.ranking[i - 1]] >= r.chips[r.ranking[i]], 'classifica in ordine di monete');
  }
});

const members = [0, 1, 2].map((seat) => ({ id: `g${seat}`, name: ['Ada', 'Pino', '<b>Lella'][seat], seat, bot: null }));
/** Una «partita» finta intorno a uno stato preparato, per disegnarlo con stFor. */
const matchOf = (s) => ({ options: s.options, view: (seat) => game.view(s, seat), legal: (seat) => game.legal(s, seat), status: () => game.status(s) });
const stFor = (m, seat) => ({ table: { members, options: m.options, game: 'sette-e-mezzo' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });
/** Gioca tutta la partita raccogliendo ciò che disegnano TV e telefoni, e controlla i nomi dei pulsanti. */
function drawAll(m){
  const html = [];
  const snap = (mm) => { for (const seat of [null, 0, 1, 2]){ const st = stFor(mm, seat); html.push(ui.table(st), mm.status().over ? ui.result(st) : ui.hand(st)); } };
  snap(m);
  playOut(m, (legal) => legal.find((a) => a.type === 'avanti') || legal[0], { each(mm){
    snap(mm);
    const st = stFor(mm, mm.status().turn ?? 0);
    // «chiudi» chiede conferma (PL-B, B10): la prova è in test/hub/partita.test.mjs
    for (const a of st.legal) if (a.type !== 'chiudi') assert.deepEqual(ui.act(st, a.type === 'punta' ? `punta:${a.amount}` : a.type), a);
  } });
  const all = html.join('\n');
  assert.ok(!/undefined|NaN|\[object/.test(all), 'testi incompleti');
  assert.ok(!/denaro|soldi|euro|scommess|vincita|azzardo|monet/i.test(all.replace(/<[^>]*>/g, ' ')), 'solo gettoni di gioco nel testo (PL-B, B10; le classi sono .sm-gettoni)');
  return all;
}

test('sette e mezzo: interfaccia con la posta fissa: monete, nessuna puntata, pulsanti', () => {
  const m = createMatch(game, { seats: 3, seed: SEED, options: { mani: 10 } });
  assert.equal(m.view(null).posta, 'fissa');
  assert.equal(ui.act(stFor(m, 1), 'punta:1'), null, 'non esiste la mossa di puntata');
  assert.deepEqual(ui.act(stFor(m, 1), 'carta'), { type: 'carta' });
  assert.equal(ui.act(stFor(m, 2), 'carta'), null, 'non è il suo turno');
  assert.ok(ui.table(stFor(m, null)).includes('&lt;b&gt;Lella') && !ui.table(stFor(m, null)).includes('<b>Lella'), 'i nomi sono protetti');
  const hidden = m.state().hands.map((h) => h.cards[0]);
  for (const c of hidden) assert.ok(!ui.table(stFor(m, null)).includes(`data-card="${c}"`), 'la TV non disegna carte coperte');
  assert.ok(ui.hand(stFor(m, 1)).includes(`data-card="${hidden[1]}"`), 'il telefono mostra la propria carta');
  assert.match(ui.table(stFor(m, null)), /Gettoni di gioco, senza valore/);
  assert.deepEqual(ui.tap(), { sel: null });
  assert.equal(pointsText(0.5), 'mezzo'); assert.equal(pointsText(7.5), '7 e mezzo'); assert.equal(pointsText(4), '4');
  const all = drawAll(m);
  // la parola dell'unità nella pillola dei punti della mano («½ punto», «9 punti», valutazione 39b) è un nome, non il verbo
  const text = all.replace(/<span class="conta-parola">punt[oi]<\/span>/g, '').replace(/<[^>]*>/g, ' ');
  assert.ok(!/punt(a|o|i|ate|ata|are|ato)\b/i.test(text), `con la posta fissa non si parla di puntate: ${text.match(/.{30}punt.{20}/i)}`);
  assert.ok(!/data-act="punta/.test(all), 'nessun pulsante di puntata');
  assert.match(all, /data-act="carta"/); assert.match(all, /data-act="sto"/); assert.match(all, /data-act="avanti"/);
  assert.match(text, /1 gettone/); assert.match(text, /gettoni/);
  assert.deepEqual(ui.frames(null, stFor(m, null)).map((f) => f.ms), [0]);

  // il reale: «dà il doppio: 2 gettoni» (decisione del coordinatore per P3)
  let s = rigged({ fixed: true, hidden: ['B6', 'C7', 'S6'], stock: ['C9', 'S1'] });
  s = run(s, [[1, 'carta'], [2, 'sto'], [0, 'sto']]);
  const fake = { seats: 3, options: s.options, view: (i) => game.view(s, i ?? null), legal: (i) => game.legal(s, i), status: () => game.status(s) };
  assert.match(ui.table(stFor(fake, null)), /il reale dà il doppio: 2 gettoni/);
  // l'esito è una targhetta (parola e tono), i gettoni una pillola con il segno, il numero e la parola
  assert.match(ui.table(stFor(fake, null)), /<span class="stato-etichetta tono-errore targhetta"><span>Perde<\/span><\/span><span class="conta piccola conta-meno" data-k="conta-gettone" role="img" aria-label="[^"]+ perde 1 gettone">[^]*?<b class="conta-n">−1<\/b> <span class="conta-parola">gettone<\/span>/);
  assert.match(ui.hand(stFor(fake, 1)), /Il reale dà il doppio<span class="conta conta-piu conta-momento" data-k="conta-gettone" role="img" aria-label="Prendi 2 gettoni">[^]*?<b class="conta-n">\+2<\/b> <span class="conta-parola">gettoni<\/span><\/span><\/span> <small>il banco passa a te/);
  assert.match(ui.hand(stFor(fake, 2)), /aria-label="Perdi 1 gettone"/);
  // nei posti stretti della TV con molti giocatori c'è anche la forma breve (style.css sceglie quale si vede)
  assert.match(ui.table(stFor(fake, null)), /<span class="sm-breve"><span class="stato-etichetta tono-ok targhetta"><span>Doppio<\/span><\/span><span class="conta piccola conta-piu" data-k="conta-gettone" role="img" aria-label="[^"]+ prende 2 gettoni">/);
});

test('sette e mezzo: sulla TV fino a 6 posti in una fila, da 7 a 11 in due file compatte; le carte dicono quante sono', () => {
  for (const [n, cls] of [[3, 'sm-c2 '], [5, 'sm-c4 '], [7, 'sm-c6 '], [8, 'sm-c4 sm-molti'], [10, 'sm-c5 sm-molti'], [12, 'sm-c6 sm-molti']]){
    const m = createMatch(game, { seats: n, seed: SEED, options: { mani: 10 } });
    const html = ui.table(stFor(m, null));
    assert.ok(html.includes(`class="sm ${cls}`), `${n} giocatori: ${html.match(/class="sm [^"]*"/)}`);
    assert.equal((html.match(/class="sm-carte sm-k1"/g) || []).length, n, `${n} giocatori: una carta a testa, banco compreso`);
  }
});

test('sette e mezzo: interfaccia con la posta libera (interna): pulsanti di puntata', () => {
  const m = direct({ seats: 3, options: LIBERA });
  assert.equal(m.view(null).posta, 'libera');
  assert.deepEqual(ui.act(stFor(m, 1), 'punta:5'), { type: 'punta', amount: 5 });
  assert.equal(ui.act(stFor(m, 1), 'punta:3'), null);
  assert.equal(ui.act(stFor(m, 1), 'carta'), null, 'non è una mossa valida adesso');
  assert.equal(ui.act(stFor(m, 0), 'punta:5'), null, 'il banco non punta');
  assert.match(ui.hand(stFor(m, 1)), /data-act="punta:10"/);
  assert.match(drawAll(m), /data-act="punta:1"/);
});

// Variante `cambio` (varianti-regionali.md §2.8 e §4.1 n. 9; Wikipedia, pagat): chi ha come carta coperta un 4 (o un
// 3) la può cambiare al suo turno. La carta cambiata la vedono solo lui e il banco, gli altri a fine mano.
test('sette e mezzo cambio: di base no; «Solo il 4», «Il 3 e il 4»; solo al primo turno, mai il banco', () => {
  assert.equal(game.options.cambio.default, 'no');
  const fx = (cambio, hidden, stock = ['C6', 'S1', 'B2', 'D2']) => rigged({ hidden, stock, fixed: true, options: cambio ? { cambio } : {} });
  assert.ok(!game.legal(fx(null, ['B5', 'C4', 'S3']), 1).some((a) => a.type === 'cambia'), 'di base non si cambia');
  assert.throws(() => game.apply(fx(null, ['B5', 'C4', 'S3']), 1, { type: 'cambia' }), RuleError);
  let s = fx('solo il 4', ['B4', 'C4', 'S3']);
  assert.ok(game.legal(s, 1).some((a) => a.type === 'cambia'), 'il 4 si cambia');
  assert.ok(!game.legal(s, 2).some((a) => a.type === 'cambia'), 'non è il suo turno');
  s = game.apply(s, 1, { type: 'cambia' });
  assert.deepEqual(s.hands[1].cards, ['C6'], 'la carta nuova dal mazzo prende il posto della coperta');
  assert.equal(s.hands[1].bruciata, 'C4');
  assert.equal(s.turn, 1, 'poi chiede carta o sta, come sempre');
  assert.ok(!game.legal(s, 1).some((a) => a.type === 'cambia'), 'una volta sola');
  assert.deepEqual(game.legal(s, 1), [{ type: 'carta' }, { type: 'sto' }]);
  s = game.apply(s, 1, { type: 'sto' });
  assert.ok(!game.legal(s, 2).some((a) => a.type === 'cambia'), 'con «Solo il 4» il 3 non si cambia');
  s = game.apply(s, 2, { type: 'sto' });
  assert.equal(s.phase, 'banco');
  assert.ok(!game.legal(s, 0).some((a) => a.type === 'cambia'), 'il banco (posto 0, con un 4) non cambia');
  const t = fx('il 3 e il 4', ['B5', 'C1', 'S3']);
  assert.ok(!game.legal(t, 1).some((a) => a.type === 'cambia'), 'l’asso no');
  const t2 = game.apply(t, 1, { type: 'sto' });
  assert.ok(game.legal(t2, 2).some((a) => a.type === 'cambia'), 'con «Il 3 e il 4» anche il 3');
  // dopo aver chiesto carta non si cambia più
  const u = game.apply(fx('il 3 e il 4', ['B5', 'C4', 'S3']), 1, { type: 'carta' });
  assert.ok(!game.legal(u, 1).some((a) => a.type === 'cambia'));
  // un 3 o un 4 ricevuto chiedendo carta non si cambia (SCELTA NOSTRA, in testa a rules.js)
  const r = game.apply(fx('il 3 e il 4', ['B5', 'C1', 'S3'], ['C3', 'S4', 'B2']), 1, { type: 'carta' });
  assert.deepEqual(r.hands[1].cards, ['C1', 'C3']);
  assert.equal(r.turn, 1, 'può ancora chiedere carta');
  assert.ok(!game.legal(r, 1).some((a) => a.type === 'cambia'), 'il 3 chiesto non si cambia');
  assert.throws(() => game.apply(r, 1, { type: 'cambia' }), RuleError);
  // mazzo finito: niente cambio
  assert.ok(!game.legal(fx('solo il 4', ['B5', 'C4', 'S3'], []), 1).some((a) => a.type === 'cambia'));
});

test('sette e mezzo cambio: la carta cambiata la vedono chi l’ha cambiata e il banco; gli altri e la TV a fine mano', () => {
  let s = rigged({ hidden: ['B5', 'C4', 'S6'], stock: ['C6', 'S1', 'B2'], fixed: true, options: { cambio: 'solo il 4' } });
  s = game.apply(s, 1, { type: 'cambia' });
  const v = (seat) => game.view(s, seat);
  assert.equal(v(1).players[1].bruciata, 'C4', 'chi l’ha cambiata');
  assert.equal(v(0).players[1].bruciata, 'C4', 'il banco');
  assert.equal(v(2).players[1].bruciata, null, 'gli altri giocatori no');
  assert.equal(v(null).players[1].bruciata, null, 'la TV no');
  for (const seat of [2, null]){
    const json = JSON.stringify(v(seat));
    assert.ok(!json.includes('"C4"') && !json.includes('"C6"'), `posto ${seat}: né la carta cambiata né la nuova`);
    assert.equal(v(seat).players[1].cambiata, true, 'che ci sia stato un cambio lo sanno tutti');
  }
  assert.ok(!JSON.stringify(v(0)).includes('"C6"'), 'il banco non vede la carta nuova');
  // la TV e il telefono di un altro giocatore: la targhetta, mai la carta
  const tv = ui.table(stFor(matchOf(s), null));
  assert.ok(tv.includes('Cambiata') && !tv.includes('data-card="C4"'));
  const banco = ui.table(stFor(matchOf(s), 0));
  assert.ok(banco.includes('data-card="C4"'), 'il banco la vede al posto di chi ha cambiato');
  // a fine mano tutti
  s = game.apply(game.apply(game.apply(s, 1, { type: 'sto' }), 2, { type: 'sto' }), 0, { type: 'sto' });
  assert.equal(s.phase, 'riepilogo');
  assert.equal(game.view(s, null).players[1].bruciata, 'C4');
  assert.equal(game.view(s, 2).players[1].bruciata, 'C4');
});

test('sette e mezzo cambio: il computer cambia il 4 e gioca solo mosse valide; partite intere senza carte altrui nella vista', () => {
  const s = rigged({ hidden: ['B5', 'C4', 'S6'], stock: ['C6', 'S1', 'B2'], fixed: true, options: { cambio: 'il 3 e il 4' } });
  assert.deepEqual(chooseMove(game.view(s, 1), game.legal(s, 1), { level: 'normale', rnd: () => 0.5 }), { type: 'cambia' });
  let swaps = 0;
  for (const cambio of ['solo il 4', 'il 3 e il 4']) for (let n = 3; n <= 9; n += 3){
    const seed = seedOf(n * 13 + cambio.length);
    const rng = createRng(seed);
    const m = createMatch(game, { seats: n, seed, options: { mani: 10, cambio } });
    const r = playOut(m, (legal, seat) => {
      const a = chooseMove(m.view(seat), legal, { level: ['facile', 'normale', 'bravo'][seat % 3], rnd: rng.next });
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)), `mossa non valida: ${JSON.stringify(a)}`);
      if (a.type === 'cambia') swaps++;
      return a;
    }, { seatPick: () => m.status().turn, each(mm){
      const st = mm.state();
      if (st.phase === 'riepilogo' || st.phase === 'over') return;
      for (const viewer of [null, ...seatsOf(mm)]){
        const json = JSON.stringify(mm.view(viewer));
        st.hands.forEach((h, i) => {
          if (!h || i === viewer) return;
          if (!h.shown) assert.ok(!json.includes(`"${h.cards[0]}"`), `la coperta del posto ${i} nella vista di ${viewer}`);
          if (h.bruciata && viewer !== st.banco) assert.ok(!json.includes(`"${h.bruciata}"`), `la cambiata del posto ${i} nella vista di ${viewer}`);
        });
      }
    } });
    assert.equal(sum(r.chips), n * 20, 'i gettoni si conservano');
  }
  assert.ok(swaps > 0, 'il computer ha cambiato davvero');
  // il telefono: «Cambia» tra le mosse
  const st = stFor(matchOf(s), 1);
  assert.ok(ui.hand(st).includes('data-act="cambia"'));
  assert.deepEqual(ui.act(st, 'cambia'), { type: 'cambia' });
});

// ---- regia del tavolo (13 §5, 13/12): momento, punti scoperti di chi è di turno, il banco che passa e che sballa,
// «Ultima mano» nella barra, da 8 giocatori il posto di turno più grande (fuoco.js)
/** Il segno nascosto di una scena (scena.js) con la sua chiave, o ''. */
const segnoSm = (html, k) => html.match(new RegExp(`<i class="scena-segno[^"]*" hidden aria-hidden="true" data-k="scena-${k}"[^>]*></i>`))?.[0] || '';
/** Il pezzo di HTML del posto di una persona (dal suo <div class="sm-posto…"> al posto dopo). */
const postoSm = (html, nome) => html.split('<div class="sm-posto').find((p) => p.includes(`chi-nome">${nome}<`)) || '';
const testaSm = (html) => html.slice(html.indexOf('class="sm-info"'), html.indexOf('class="sm-giocatori'));

test('sette e mezzo regia: il momento dice che cosa si fa; quando gioca il banco, «Tocca al banco» e sotto chi lo tiene', () => {
  let s = rigged({ fixed: true, hidden: ['B5', 'C2', 'S6'], stock: ['S3', 'B7'] });
  const st = (x, seat = null) => stFor(matchOf(x), seat);
  assert.match(ui.moment(st(s)), /^<span class="chi-fa">[^]*<span class="chi-fa-testo">Tocca a Pino<\/span><\/span> <small>carta o sta<\/small>$/);
  assert.equal(ui.moment(st(s, 1)), 'Tocca a te <small>carta o sta</small>');
  s = run(s, [[1, 'sto'], [2, 'sto']]);
  assert.equal(s.phase, 'banco');
  // la pedina del banco con l'anello del turno, come tocca(): la TV non ne aggiunge un'altra
  assert.match(ui.moment(st(s)), /^<span class="chi-fa"><span class="pedina avatar g\d turno" aria-hidden="true">[^<]+<\/span><span class="chi-fa-testo">Tocca al banco<\/span><\/span> <small>Ada<\/small>$/);
  assert.equal(ui.moment(st(s, 0)), 'Tocca a te <small>carta o sta</small>', 'sul telefono del banco');
  // il nome sotto è protetto
  const t = run(rigged({ fixed: true, hidden: ['C2', 'B5', 'S6'], stock: [] }), [[1, 'sto'], [2, 'sto']]);
  const banco2 = { ...st(t), view: { ...st(t).view, banco: 2, turn: 2 } };
  assert.match(ui.moment(banco2), /Tocca al banco<\/span><\/span> <small>&lt;b&gt;Lella<\/small>$/);
});

test('sette e mezzo regia: al posto di chi è di turno la pillola con i punti delle carte scoperte', () => {
  let s = rigged({ fixed: true, hidden: ['B5', 'C2', 'S6'], stock: ['S3', 'B9', 'C1'] });
  const tv = () => ui.table(stFor(matchOf(s), null));
  assert.doesNotMatch(tv(), /sm-scoperti/, 'con la sola carta coperta niente');
  s = run(s, [[1, 'carta']]);                                   // Pino: coperto il 2, scoperto il 3
  assert.equal(s.turn, 1);
  assert.equal(game.view(s, null).players[1].open, 3);
  let pino = postoSm(tv(), 'Pino');
  assert.match(pino, /<span class="sm-stato"><span class="conta piccola sm-scoperti" data-k="conta-punti" role="img" aria-label="3 punti nelle carte scoperte">[^]*?<b class="conta-n">3<\/b> <span class="conta-parola">scoperti<\/span><\/span><\/span>/);
  assert.doesNotMatch(postoSm(tv(), '&lt;b&gt;Lella'), /sm-scoperti/, 'solo chi è di turno');
  assert.ok(!tv().includes('data-card="C2"'), 'la carta coperta resta coperta');
  // la figura vale mezzo punto: «3½»
  s = run(s, [[1, 'carta']]);
  pino = postoSm(tv(), 'Pino');
  assert.match(pino, /aria-label="3 punti e mezzo nelle carte scoperte">[^]*?<b class="conta-n">3½<\/b> <span class="conta-parola">scoperti<\/span>/);
  // la stessa pillola sul telefono di chi guarda il suo turno; sul suo telefono il suo posto non c'è
  assert.match(postoSm(ui.table(stFor(matchOf(s), 2)), 'Pino'), /sm-scoperti/);
  assert.doesNotMatch(ui.table(stFor(matchOf(s), 1)), /sm-scoperti/);
  // quando sta, il turno passa: niente pillola
  s = run(s, [[1, 'sto']]);
  assert.doesNotMatch(tv(), /sm-scoperti/);
});

test('sette e mezzo regia: «Il banco sballa» (livello 3) a mano finita, al posto dell’etichetta «Sballato» del banco', () => {
  // il posto 2 sballa (resta la sua etichetta), poi sballa il banco
  let s = rigged({ fixed: true, hidden: ['B5', 'C2', 'S6'], stock: ['S7', 'C6'] });
  s = run(s, [[1, 'sto'], [2, 'carta']]);
  assert.equal(s.hands[2].state, 'sballato');
  assert.match(segnoSm(ui.table(stFor(matchOf(s), null)), 'sm-sb-1-2'), /data-titolo="Sballato"/);
  s = run(s, [[0, 'carta']]);                                    // il banco: 5 e 6
  assert.equal(s.phase, 'riepilogo');
  assert.equal(s.hands[0].state, 'sballato');
  for (const seat of [null, 0, 1]){
    const html = ui.table(stFor(matchOf(s), seat));
    assert.equal(segnoSm(testaSm(html), 'sm-1-banco-sballa'), '<i class="scena-segno" hidden aria-hidden="true" data-k="scena-sm-1-banco-sballa" data-livello="3" data-titolo="Il banco sballa" data-sotto="Ada" data-figura="sballato"></i>', `${seat}`);
    assert.equal(segnoSm(html, 'sm-sb-1-0'), '', 'non anche «Sballato» al posto del banco');
  }
  // il banco che non sballa: niente
  const t = run(rigged({ fixed: true, hidden: ['B5', 'C2', 'S6'], stock: [] }), [[1, 'sto'], [2, 'sto'], [0, 'sto']]);
  assert.equal(t.phase, 'riepilogo');
  assert.doesNotMatch(ui.table(stFor(matchOf(t), null)), /banco-sballa/);
});

test('sette e mezzo regia: «Il banco passa a Pino» (livello 2) all’inizio della mano con un banco nuovo, finché nessuno muove', () => {
  let s = rigged({ fixed: true, hidden: ['B6', 'C7', 'S6'], stock: ['C9', 'S1'] });
  s = run(s, [[1, 'carta'], [2, 'sto'], [0, 'sto']]);            // il reale di Pino: il banco passa a lui
  assert.equal(s.summary.passa, 1);
  const s2 = game.apply(s, 0, { type: 'avanti' });
  assert.equal(s2.banco, 1); assert.equal(s2.hand, 2);
  const prima = stFor(matchOf(s), null), dopo = stFor(matchOf(s2), null);
  const fr = ui.frames(prima, dopo);
  assert.deepEqual(fr.map((f) => f.ms), [0]);
  assert.equal(fr[0].state.bancoPrima, 0, 'il fotogramma ricorda chi teneva il banco');
  assert.equal(fr[0].state.view, dopo.view, 'la vista è quella vera');
  assert.equal(segnoSm(testaSm(ui.table(fr[0].state)), 'sette-e-mezzo-banco-2-1'),
    '<i class="scena-segno" hidden aria-hidden="true" data-k="scena-sette-e-mezzo-banco-2-1" data-livello="2" data-titolo="Il banco passa a Pino"></i>');
  // la stessa scena su ogni telefono, anche su quello di Pino (mai «tu» nelle scene)
  for (const seat of [0, 1, 2]){
    const f = ui.frames(stFor(matchOf(s), seat), stFor(matchOf(s2), seat));
    assert.match(ui.table(f.at(-1).state), /data-k="scena-sette-e-mezzo-banco-2-1" data-livello="2" data-titolo="Il banco passa a Pino"/, `${seat}`);
  }
  assert.doesNotMatch(ui.table(dopo), /scena-sette-e-mezzo-banco/, 'senza il fotogramma niente scena');
  // la prima mossa della mano: lo stato dopo arriva senza; un segno rimasto non vale più
  const s3 = game.apply(s2, s2.turn, { type: 'sto' });
  const f3 = ui.frames(fr[0].state, stFor(matchOf(s3), null)).at(-1).state;
  assert.equal(f3.bancoPrima, undefined);
  assert.doesNotMatch(ui.table(f3), /scena-sette-e-mezzo-banco/);
  assert.doesNotMatch(ui.table({ ...stFor(matchOf(s3), null), bancoPrima: 0 }), /scena-sette-e-mezzo-banco/);
  // il banco del computer: il riepilogo resta 3,5 secondi, poi la mano nuova con la scena
  const bot = (x) => ({ ...x, table: { ...x.table, members: members.map((mb) => (mb.seat === 0 ? { ...mb, bot: 'normale' } : mb)) } });
  const fb = ui.frames(bot(prima), bot(dopo));
  assert.deepEqual(fb.map((f) => f.ms), [3500, 0]);
  assert.equal(fb[1].state.bancoPrima, 0);
  // il banco resta lo stesso: niente
  const t = run(rigged({ fixed: true, hidden: ['B6', 'C5', 'S6'], stock: [] }), [[1, 'sto'], [2, 'sto'], [0, 'sto']]);
  const t2 = game.apply(t, 0, { type: 'avanti' });
  assert.equal(t2.banco, 0);
  assert.equal(ui.frames(stFor(matchOf(t), null), stFor(matchOf(t2), null))[0].state.bancoPrima, undefined);
  // posta libera: finché nessuno ha scelto i gettoni («Il banco passa ad Ada»)
  const l = structuredClone(direct({ seats: 3, options: LIBERA }).state());
  l.hand = 2;
  assert.match(ui.table({ ...stFor(matchOf(l), null), bancoPrima: 2 }), /data-titolo="Il banco passa ad Ada"/);
  const l2 = game.apply(l, 1, { type: 'punta', amount: 5 });
  assert.doesNotMatch(ui.table({ ...stFor(matchOf(l2), null), bancoPrima: 2 }), /Il banco passa/);
  // alla prima mano mai
  assert.doesNotMatch(ui.table({ ...stFor(matchOf(rigged({ fixed: true, hidden: ['B6', 'C5', 'S6'], stock: [] })), null), bancoPrima: 2 }), /Il banco passa/);
});

test('sette e mezzo regia: «Ultima mano» nella barra quando view.last è vero', () => {
  const m = createMatch(game, { seats: 3, seed: SEED, options: { mani: 10 } });
  assert.equal(ui.avanza(stFor(m, null)).length, 1);
  const s = structuredClone(m.state());
  s.hand = 10;
  assert.equal(game.view(s, null).last, true);
  assert.deepEqual(ui.avanza(stFor(matchOf(s), null)).slice(1), ['<span class="avanza-traguardo">Ultima mano</span>']);
  // «Finché volete»: l'ultima mano è quando uno solo ha ancora gettoni
  const f = structuredClone(m.state());
  f.options = { ...f.options, mani: 0 };
  f.chips = [29, 1, 0];
  assert.equal(ui.avanza(stFor(matchOf(f), null)).length, 1);
  f.chips = [30, 0, 0];
  assert.match(ui.avanza(stFor(matchOf(f), null)).join(''), /Ultima mano/);
});

test('sette e mezzo regia: da 8 giocatori sulla TV il posto di chi è di turno è segnato per crescere (fuoco.js)', () => {
  for (const [n, folla] of [[3, false], [7, false], [8, true], [12, true]]){
    const m = createMatch(game, { seats: n, seed: SEED, options: { mani: 10 } });
    const html = ui.table(stFor(m, null));
    const radice = html.match(/class="sm [^"]*"/)[0];
    assert.equal(radice.includes(' fu-folla'), folla, `${n}: ${radice}`);
    if (folla){
      assert.equal((html.match(/class="sm-posto turno sm-st-gioca t-posto fu-turno"/g) || []).length, 1, `${n}: chi è di turno`);
      assert.equal((html.match(/ t-posto fu-quieto"/g) || []).length, n - 2, `${n}: gli altri (senza il banco)`);
      assert.doesNotMatch(html, /fu-extra/, 'chi aspetta non perde niente');
    } else assert.doesNotMatch(html, /fu-quieto/);
  }
  // a mano finita tutto torna come prima
  const m = createMatch(game, { seats: 8, seed: SEED, options: { mani: 10 } });
  while (m.view(null).phase !== 'riepilogo') m.act(m.status().turn, { type: 'sto' });
  assert.doesNotMatch(ui.table(stFor(m, null)), /fu-folla|fu-turno/);
});
