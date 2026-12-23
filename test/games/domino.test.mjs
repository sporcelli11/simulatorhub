import test from 'node:test';
import assert from 'node:assert/strict';
import domino, { TESSERE, RISERVA, aTesta, lati, estremi, conto, contoMano, tesseraDiApertura, punti, doppio } from '../../games/domino/rules.js';
import { chooseMove } from '../../games/domino/bot.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const AVANTI = { type: 'avanti' }, PESCA = { type: 'pesca' }, PASSA = { type: 'passa' };
const G = (tessera, lato = 'dx') => ({ type: 'gioca', tessera, lato });
/** La fila da un elenco di coppie orientate: [[6, 6], [6, 3]] → 6-6, 3-6 messa 6|3. */
const filaDi = (coppie) => coppie.map(([a, b]) => ({ tessera: a <= b ? `${a}-${b}` : `${b}-${a}`, a, b }));
/** Uno stato fatto a mano. */
function stato({ mani, fila = [], mucchio = [], turn = 0, gioco = 'blocco', obiettivo = 100, puntiGia, primo = 0, apertura = null }){
  const n = mani.length;
  return { n, options: { gioco, punti: obiettivo, apertura: 'sorte' }, phase: 'gioco', smazzata: 1, primo, turn, punti: puntiGia || Array(n).fill(0),
    fila: filaDi(fila), mani, mucchio, passi: mani.map(() => []), apertura, esito: null, last: null, mosse: 0, rng: createRng(seedOf(1)).state() };
}

test('domino: 28 tessere tutte diverse, 168 punti, sette doppi', () => {
  assert.equal(TESSERE.length, 28);
  assert.equal(new Set(TESSERE).size, 28);
  assert.ok(TESSERE.every((t) => /^[0-6]-[0-6]$/.test(t) && t[0] <= t[2]));
  assert.equal(conto(TESSERE), 168);
  assert.equal(TESSERE.filter(doppio).length, 7);
  assert.equal(punti('3-5'), 8);
});

test('domino: distribuzione (pagat): a blocco sette a testa in due, cinque in tre e in quattro; il resto nel mucchio', () => {
  assert.deepEqual([2, 3, 4].map((n) => aTesta(n, 'blocco')), [7, 5, 5]);
  for (const [n, k, resto, gioco] of [[2, 7, 14, 'pesca'], [3, 7, 7, 'pesca'], [4, 6, 4, 'pesca'], [2, 7, 14, 'blocco'], [3, 5, 13, 'blocco'], [4, 5, 8, 'blocco']]){
    const s = domino.setup({ seats: n, options: { gioco, punti: 100, apertura: 'sorte' }, rng: createRng(seedOf(n)) });
    assert.equal(s.mani.length, n);
    assert.ok(s.mani.every((m) => m.length === k));
    assert.equal(s.mucchio.length, resto);
    assert.deepEqual([...s.mani.flat(), ...s.mucchio].sort(), [...TESSERE].sort());
    assert.equal(s.turn, s.primo); assert.equal(s.phase, 'gioco'); assert.deepEqual(s.fila, []);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'lo stato è solo JSON');
  }
  assert.throws(() => createMatch(domino, { seats: 1, seed: seedOf(1) }), RuleError);
  assert.throws(() => createMatch(domino, { seats: 5, seed: seedOf(1) }), RuleError);
  assert.throws(() => createMatch(domino, { seats: 2, seed: seedOf(1), options: { punti: 75 } }), RuleError);
  assert.deepEqual(createMatch(domino, { seats: 2, seed: seedOf(1) }).options, { gioco: 'pesca', punti: 100, apertura: 'sorte' });
});

test('domino con la pesca (pagat, Draw Dominoes): sette tessere a testa in due e in tre, sei in quattro', () => {
  // audit del 18/12/2026: con la pesca il motore dava 5 tessere in tre e in quattro, come nel gioco a blocco
  assert.deepEqual([2, 3, 4].map((n) => aTesta(n, 'pesca')), [7, 7, 6]);
  for (const [n, k] of [[2, 7], [3, 7], [4, 6]]){
    const m = createMatch(domino, { seats: n, seed: seedOf(40 + n), options: { gioco: 'pesca' } });
    assert.deepEqual(m.state().mani.map((x) => x.length), Array(n).fill(k));
    assert.equal(m.view(null).mucchio, 28 - n * k);
    assert.equal(m.view(0).pescabili, 28 - n * k - RISERVA);
  }
});

test('domino: chi comincia a sorte gioca la tessera che vuole, da un lato solo; non pesca e non passa', () => {
  const primi = new Set();
  for (let k = 1; k <= 40; k++){
    const m = createMatch(domino, { seats: 4, seed: seedOf(k) });
    const t = m.status().turn;
    primi.add(t);
    assert.deepEqual(m.legal(t), m.state().mani[t].map((x) => G(x)));
    for (let p = 0; p < 4; p++) if (p !== t) assert.deepEqual(m.legal(p), []);
    assert.throws(() => domino.apply(m.state(), t, PESCA), RuleError);
    assert.throws(() => domino.apply(m.state(), t, PASSA), RuleError);
  }
  assert.equal(primi.size, 4);
});

test('domino: apertura con il doppio più alto; senza doppi la tessera più pesante', () => {
  assert.deepEqual(tesseraDiApertura([['0-1', '5-6'], ['4-4', '1-1'], ['3-6', '2-2']]), { seat: 1, tessera: '4-4' });
  assert.deepEqual(tesseraDiApertura([['0-1', '4-5'], ['3-6', '1-2']]), { seat: 1, tessera: '3-6' }, 'a pari punti il numero più alto');
  assert.deepEqual(tesseraDiApertura([['0-1', '5-6'], ['3-6', '1-2']]), { seat: 0, tessera: '5-6' });
  for (let k = 1; k <= 30; k++){
    const m = createMatch(domino, { seats: 2 + (k % 3), seed: seedOf(k), options: { apertura: 'doppio' } });
    const s = m.state(), a = tesseraDiApertura(s.mani);
    assert.equal(s.turn, a.seat);
    assert.deepEqual(m.legal(a.seat), [G(a.tessera)]);
    assert.equal(m.view(null).apertura, a.tessera);
    const altra = s.mani[a.seat].find((t) => t !== a.tessera);
    assert.throws(() => m.act(a.seat, G(altra)), /doppio più alto/);
    m.act(a.seat, G(a.tessera));
    assert.equal(m.view(null).apertura, null);
  }
});

test('domino: si attacca solo un numero uguale a un estremo; la tessera si gira dal verso giusto', () => {
  const fila = filaDi([[3, 6], [6, 6], [6, 2]]);
  assert.deepEqual(estremi(fila), [3, 2]);
  assert.deepEqual(lati(fila, '3-5'), ['sx']);
  assert.deepEqual(lati(fila, '2-2'), ['dx']);
  assert.deepEqual(lati(fila, '2-3'), ['sx', 'dx']);
  assert.deepEqual(lati(fila, '4-5'), []);
  assert.deepEqual(lati(filaDi([[4, 4]]), '1-4'), ['dx'], 'estremi uguali: un lato solo');
  assert.deepEqual(lati([], '1-4'), ['dx']);
  const s = stato({ mani: [['3-5', '2-3', '4-5', '0-2'], ['0-0', '1-1']], fila: [[3, 6], [6, 6], [6, 2]] });
  assert.deepEqual(domino.legal(s, 0), [G('3-5', 'sx'), G('2-3', 'sx'), G('2-3', 'dx'), G('0-2', 'dx')]);
  assert.deepEqual(domino.legal(s, 1), []);
  let a = domino.apply(s, 0, G('3-5', 'sx'));
  assert.deepEqual(a.fila[0], { tessera: '3-5', a: 5, b: 3 });
  assert.deepEqual(estremi(a.fila), [5, 2]);
  assert.deepEqual(a.last, { n: 1, seat: 0, type: 'gioca', tessera: '3-5', lato: 'sx' });
  assert.equal(a.turn, 1);
  a = domino.apply(s, 0, G('2-3', 'dx'));
  assert.deepEqual(a.fila.at(-1), { tessera: '2-3', a: 2, b: 3 });
  a = domino.apply(s, 0, G('2-3', 'sx'));
  assert.deepEqual(a.fila[0], { tessera: '2-3', a: 2, b: 3 });
  a = domino.apply(s, 0, G('0-2', 'dx'));
  assert.deepEqual(a.fila.at(-1), { tessera: '0-2', a: 2, b: 0 });
  // la fila resta sempre una catena
  for (let i = 1; i < a.fila.length; i++) assert.equal(a.fila[i - 1].b, a.fila[i].a);
});

test('domino: apply rifiuta le mosse fuori da legal e non tocca lo stato dato', () => {
  const s = stato({ mani: [['3-5', '4-5'], ['0-0', '1-2']], fila: [[3, 6], [6, 2]] });
  const prima = JSON.stringify(s);
  assert.throws(() => domino.apply(s, 0, G('4-5', 'dx')), /non si può attaccare/);
  assert.throws(() => domino.apply(s, 0, G('3-5', 'dx')), /dall’altra parte/);
  assert.throws(() => domino.apply(s, 0, G('0-0', 'dx')), /non è tra le tue/);
  assert.throws(() => domino.apply(s, 0, { type: 'gioca', tessera: '3-5' }), RuleError);
  assert.throws(() => domino.apply(s, 0, { type: 'gioca', tessera: '3-5', lato: 'su' }), RuleError);
  assert.throws(() => domino.apply(s, 0, PASSA), /Non puoi passare/);
  assert.throws(() => domino.apply(s, 0, PESCA), /non si pesca/);
  assert.throws(() => domino.apply(s, 0, AVANTI), RuleError);
  assert.throws(() => domino.apply(s, 0, { type: 'boh' }), RuleError);
  assert.throws(() => domino.apply(s, 0, null), RuleError);
  assert.throws(() => domino.apply(s, 1, G('1-2', 'dx')), /Non è il tuo turno/);
  domino.apply(s, 0, G('3-5', 'sx'));
  assert.equal(JSON.stringify(s), prima);
  const m = createMatch(domino, { seats: 2, seed: seedOf(4) });
  assert.throws(() => m.act(1 - m.status().turn, PASSA), RuleError);
  assert.throws(() => m.act(m.status().turn, G('9-9')), RuleError);
});

test('domino a blocco: chi non può passa (ed è l’unica mossa); il mucchio non si tocca', () => {
  let s = stato({ mani: [['4-5', '1-1'], ['2-5', '0-0'], ['3-3', '2-2']], fila: [[3, 6], [6, 2]], mucchio: ['0-1', '0-2', '0-3', '0-4'] });
  assert.deepEqual(domino.legal(s, 0), [PASSA]);
  s = domino.apply(s, 0, PASSA);
  assert.deepEqual(s.last, { n: 1, seat: 0, type: 'passa', estremi: [3, 2] });
  assert.deepEqual(s.passi, [[3, 2], [], []]);
  assert.equal(s.turn, 1); assert.equal(s.mucchio.length, 4);
  assert.deepEqual(domino.legal(s, 1), [G('2-5', 'dx')]);
  assert.throws(() => domino.apply(s, 1, PASSA), /hai una tessera che si può attaccare/);
  assert.throws(() => domino.apply(s, 1, PESCA), RuleError);
});

test('domino: chi gioca l’ultima tessera chiude e segna la somma dei punti degli altri', () => {
  let s = stato({ mani: [['2-5'], ['6-6', '0-1'], ['3-4', '5-5', '0-0']], fila: [[3, 6], [6, 2]], puntiGia: [10, 20, 30] });
  s = domino.apply(s, 0, G('2-5', 'dx'));
  assert.equal(s.phase, 'riepilogo');
  assert.deepEqual(s.esito, { motivo: 'domino', chi: 0, conti: [0, 13, 17], presi: 30, pari: false });
  assert.deepEqual(s.punti, [40, 20, 30]);
  for (let p = 0; p < 3; p++) assert.deepEqual(domino.legal(s, p), [AVANTI], '«avanti» vale per tutti');
  assert.deepEqual(domino.status(s), { over: false, turn: 1 });
  assert.throws(() => domino.apply(s, 1, G('0-1', 'dx')), RuleError);
  // la mano dopo: tessere nuove, comincia il posto dopo chi aveva cominciato
  const d = domino.apply(s, 2, AVANTI);
  assert.equal(d.phase, 'gioco'); assert.equal(d.smazzata, 2); assert.equal(d.primo, 1); assert.equal(d.turn, 1);
  assert.deepEqual(d.punti, [40, 20, 30]); assert.deepEqual(d.fila, []); assert.equal(d.esito, null);
  assert.ok(d.mani.every((m) => m.length === 5)); assert.equal(d.mucchio.length, 13);
  assert.deepEqual([...d.mani.flat(), ...d.mucchio].sort(), [...TESSERE].sort());
});

test('domino: gioco bloccato, chi ha meno punti segna la somma degli altri meno i suoi; a pari nessuno segna', () => {
  assert.deepEqual(contoMano([['1-1'], ['6-6', '0-1'], ['3-4']], 'blocco'), { motivo: 'blocco', chi: 0, conti: [2, 13, 7], presi: 18, pari: false });
  assert.deepEqual(contoMano([['1-1'], ['0-2'], ['3-4']], 'blocco'), { motivo: 'blocco', chi: null, conti: [2, 2, 7], presi: 0, pari: true });
  // tutti i 6 sono usciti tranne il 6-6 sulla fila: 6|…|6 e nessuno ha un 6
  const fila = [[6, 6], [6, 5]];
  let s = stato({ mani: [['5-5', '1-2'], ['1-1'], ['2-3', '4-4']], fila, turn: 0, mucchio: ['0-6', '1-6'] });
  s = domino.apply(s, 0, G('5-5', 'dx'));            // estremi 6 e 5: nessuno ha un 5 o un 6
  assert.equal(s.phase, 'riepilogo');
  assert.deepEqual(s.esito, { motivo: 'blocco', chi: 1, conti: [3, 2, 13], presi: 14, pari: false });
  assert.deepEqual(s.punti, [0, 14, 0]);
  // pari per il minimo: nessun punto, la mano gira lo stesso
  s = stato({ mani: [['5-5', '1-1'], ['0-2'], ['2-3', '4-4']], fila, primo: 2 });
  s = domino.apply(s, 0, G('5-5', 'dx'));
  assert.deepEqual(s.esito, { motivo: 'blocco', chi: null, conti: [2, 2, 13], presi: 0, pari: true });
  assert.deepEqual(s.punti, [0, 0, 0]); assert.equal(s.phase, 'riepilogo');
  assert.equal(domino.apply(s, 0, AVANTI).primo, 0);
  // finché uno può giocare non è bloccato: gli altri passano uno alla volta
  s = stato({ mani: [['5-5', '1-1'], ['0-2'], ['2-5', '4-4']], fila });
  s = domino.apply(s, 0, G('5-5', 'dx'));
  assert.equal(s.phase, 'gioco'); assert.deepEqual(domino.legal(s, 1), [PASSA]);
  s = domino.apply(s, 1, PASSA);
  assert.deepEqual(domino.legal(s, 2), [G('2-5', 'dx')]);
});

test('domino con la pesca: si pesca finché nel mucchio ne restano due; poi chi non può passa', () => {
  let s = stato({ gioco: 'pesca', mani: [['4-5'], ['2-5', '0-0']], fila: [[3, 6], [6, 2]], mucchio: ['1-1', '4-4', '0-3', '0-1', '5-5'] });
  assert.deepEqual(domino.legal(s, 0), [PESCA], 'non può giocare e non può passare');
  assert.throws(() => domino.apply(s, 0, PASSA), /gioca una tessera o pesca/);
  s = domino.apply(s, 0, PESCA);
  assert.deepEqual(s.mani[0], ['4-5', '1-1']); assert.equal(s.turn, 0, 'tocca ancora a lui');
  assert.deepEqual(s.last, { n: 1, seat: 0, type: 'pesca', tessera: '1-1', estremi: [3, 2] });
  assert.deepEqual(s.passi[0], [3, 2]);
  s = domino.apply(s, 0, PESCA);
  assert.deepEqual(domino.legal(s, 0), [PESCA]);
  s = domino.apply(s, 0, PESCA);                      // 0-3: ora può giocare, e nel mucchio ne restano due
  assert.equal(s.mucchio.length, RISERVA);
  assert.deepEqual(domino.legal(s, 0), [G('0-3', 'sx')], 'le ultime due non si pescano');
  assert.throws(() => domino.apply(s, 0, PESCA), /ultime due/);
  s = domino.apply(s, 0, G('0-3', 'sx'));
  assert.deepEqual(estremi(s.fila), [0, 2]);
  s = domino.apply(s, 1, G('0-0', 'sx'));
  assert.deepEqual(domino.legal(s, 0), [PASSA], 'mucchio a due: chi non può passa');
  s = domino.apply(s, 0, PASSA);
  assert.deepEqual(s.passi[0], [3, 2, 0]);
  assert.deepEqual(s.mucchio, ['0-1', '5-5'], 'la riserva resta coperta');
});

test('domino con la pesca: si può pescare anche avendo una tessera buona; pescando fino alla riserva la mano si blocca', () => {
  let s = stato({ gioco: 'pesca', mani: [['2-5', '4-5'], ['1-1']], fila: [[3, 6], [6, 2]], mucchio: ['4-4', '0-1', '5-5'] });
  assert.deepEqual(domino.legal(s, 0), [G('2-5', 'dx'), PESCA]);
  s = domino.apply(s, 0, PESCA);
  assert.equal(s.phase, 'gioco'); assert.deepEqual(domino.legal(s, 0), [G('2-5', 'dx')]);
  // nessuno può giocare e nel mucchio ci sono tre tessere: l'ultima pesca porta il mucchio a due e blocca la mano
  s = stato({ gioco: 'pesca', mani: [['4-5'], ['1-1']], fila: [[3, 6], [6, 2]], mucchio: ['4-4', '0-1', '5-5'] });
  s = domino.apply(s, 0, PESCA);
  assert.equal(s.phase, 'riepilogo');
  assert.deepEqual(s.esito, { motivo: 'blocco', chi: 1, conti: [17, 2], presi: 15, pari: false }, 'le tessere del mucchio non contano');
  assert.deepEqual(s.punti, [0, 15]);
});

test('domino: la partita finisce quando uno arriva ai punti scelti', () => {
  let s = stato({ mani: [['2-5'], ['6-6', '0-1']], fila: [[3, 6], [6, 2]], puntiGia: [40, 45], obiettivo: 50 });
  s = domino.apply(s, 0, G('2-5', 'dx'));
  assert.equal(s.phase, 'over');
  assert.deepEqual(domino.status(s), { over: true, turn: null, result: { points: [53, 45], winners: [0], draw: false, motivo: 'domino', smazzate: 1, obiettivo: 50 } });
  assert.deepEqual(domino.legal(s, 0), []); assert.deepEqual(domino.legal(s, 1), []);
  assert.throws(() => domino.apply(s, 0, AVANTI), /finita/);
  const v = domino.view(s, 1);
  assert.deepEqual(v.mani, [[], ['6-6', '0-1']]); assert.equal(v.esito.presi, 13);
  // sotto ai punti scelti si va al riepilogo
  s = stato({ mani: [['2-5'], ['6-6', '0-1']], fila: [[3, 6], [6, 2]], puntiGia: [36, 45], obiettivo: 50 });
  assert.equal(domino.apply(s, 0, G('2-5', 'dx')).phase, 'riepilogo');
});

const CAMPI = ['apertura', 'esito', 'estremi', 'fila', 'gioco', 'last', 'mani', 'mano', 'mucchio', 'obiettivo', 'passi', 'pescabili', 'phase', 'primo', 'punti', 'quante', 'seat', 'seats', 'smazzata', 'turn'];

test('domino: la vista non contiene mai le tessere degli altri né quelle del mucchio; la TV nessuna mano', () => {
  for (let k = 1; k <= 30; k++){
    const n = 2 + (k % 3), gioco = k % 2 ? 'pesca' : 'blocco';
    const m = createMatch(domino, { seats: n, seed: seedOf(k), options: { gioco, punti: 50 } });
    const rnd = createRng(seedOf(k + 500)).next;
    for (let i = 0; !m.status().over && i < 400; i++){
      const s = m.state();
      for (const seat of [null, ...s.mani.keys()]){
        const v = m.view(seat), testo = JSON.stringify(v);
        assert.deepEqual(Object.keys(v).sort(), CAMPI);
        assert.equal(v.rng, undefined);
        assert.equal(v.mucchio, s.mucchio.length);
        assert.deepEqual(v.quante, s.mani.map((x) => x.length));
        if (s.phase === 'gioco'){
          assert.equal(v.mani, null);
          assert.deepEqual(v.mano, seat == null ? [] : s.mani[seat]);
          const nascoste = [...s.mucchio, ...s.mani.flatMap((mano, p) => (p === seat ? [] : mano))];
          for (const t of nascoste) assert.ok(!testo.includes(`"${t}"`), `mano ${k}, posto ${seat}: la tessera ${t} non è sua`);
        } else {
          assert.deepEqual(v.mani, s.mani, 'a mano finita le mani sono scoperte');
          for (const t of s.mucchio) if (!s.mani.flat().includes(t)) assert.ok(!v.fila.some((f) => f.tessera === t));
          assert.deepEqual(v.esito.conti, s.mani.map(conto));
        }
      }
      const t = m.status().turn;
      m.act(t, chooseMove(m.view(t), m.legal(t), { level: 'facile', rnd }));
    }
  }
});

test('domino: la tessera pescata la vede solo chi l’ha pescata', () => {
  let s = stato({ gioco: 'pesca', mani: [['4-5'], ['2-5', '0-0'], ['1-2']], fila: [[3, 6], [6, 2]], mucchio: ['1-1', '4-4', '0-3', '0-1', '5-5'] });
  s = domino.apply(s, 0, PESCA);
  assert.equal(domino.view(s, 0).last.tessera, '1-1');
  for (const p of [null, 1, 2]){
    assert.deepEqual(domino.view(s, p).last, { n: 1, seat: 0, type: 'pesca', estremi: [3, 2] });
    assert.ok(!JSON.stringify(domino.view(s, p)).includes('"1-1"'));
  }
  assert.equal(domino.view(s, 1).pescabili, 2); assert.equal(domino.view(s, 1).mucchio, 4);
  assert.deepEqual(domino.view(s, 1).passi, [[3, 2], [], []]);
  assert.equal(s.last.tessera, '1-1', 'la vista non tocca lo stato');
});

test('domino: stesso numero di partenza, stessa partita', () => {
  const o = { gioco: 'pesca', punti: 100, apertura: 'sorte' };
  assert.deepEqual(domino.setup({ seats: 3, options: o, rng: createRng(seedOf(5)) }), domino.setup({ seats: 3, options: o, rng: createRng(seedOf(5)) }));
  assert.notDeepEqual(domino.setup({ seats: 3, options: o, rng: createRng(seedOf(6)) }).mani, domino.setup({ seats: 3, options: o, rng: createRng(seedOf(5)) }).mani);
});

test('domino, computer: sceglie sempre una mossa valida; il normale gioca la più pesante e preferisce i doppi', () => {
  const s = stato({ mani: [['3-5', '2-2', '0-2', '1-3'], ['0-0']], fila: [[3, 6], [6, 2]] });
  const v = domino.view(s, 0), l = domino.legal(s, 0);
  assert.deepEqual(chooseMove(v, l, { level: 'normale' }), G('3-5', 'sx'));
  const s2 = stato({ mani: [['1-3', '2-2', '0-2'], ['0-0']], fila: [[3, 6], [6, 2]] });
  assert.deepEqual(chooseMove(domino.view(s2, 0), domino.legal(s2, 0), { level: 'normale' }), G('2-2', 'dx'), 'a pari peso il doppio');
  for (const level of ['facile', 'normale', 'bravo']){ const scelta = JSON.stringify(chooseMove(v, l, { level })); assert.ok(l.some((x) => JSON.stringify(x) === scelta)); }
  assert.equal(chooseMove(v, [], { level: 'bravo' }), null);
  // con la pesca non pesca se può giocare; pesca se è l'unica cosa
  const p = stato({ gioco: 'pesca', mani: [['3-5', '4-4'], ['0-0']], fila: [[3, 6], [6, 2]], mucchio: ['1-1', '4-5', '0-3', '0-1'] });
  for (const level of ['facile', 'normale', 'bravo']) assert.deepEqual(chooseMove(domino.view(p, 0), domino.legal(p, 0), { level }), G('3-5', 'sx'));
  const q = stato({ gioco: 'pesca', mani: [['4-4'], ['0-0']], fila: [[3, 6], [6, 2]], mucchio: ['1-1', '4-5', '0-3', '0-1'] });
  assert.deepEqual(chooseMove(domino.view(q, 0), domino.legal(q, 0), { level: 'bravo' }), PESCA);
});

test('domino, computer bravo: lascia a chi gioca dopo i numeri su cui ha passato', () => {
  // il posto 1 ha passato su 3 e 2. Io posso lasciare estremi 3 e 2 (giocando 2-2) oppure aprire un 5 o un 4
  const s = stato({ mani: [['2-2', '2-4', '3-5', '1-3'], ['0-0', '0-1']], fila: [[3, 6], [6, 2]] });
  s.passi = [[], [3, 2]];
  assert.deepEqual(chooseMove(domino.view(s, 0), domino.legal(s, 0), { level: 'bravo' }), G('2-2', 'dx'));
});

test('domino: 240 partite intere computer contro computer, tutti i livelli, sempre con un risultato coerente; il rigioco dà lo stesso stato', () => {
  const LIVELLI = ['facile', 'normale', 'bravo'];
  let partite = 0, blocchi = 0, chiusure = 0, pari = 0, pesche = 0, lento = 0;
  for (let k = 1; k <= 240; k++){
    const n = 2 + (k % 3), seed = seedOf(k);
    const options = { gioco: k % 2 ? 'pesca' : 'blocco', punti: [50, 61, 100, 150][k % 4], apertura: k % 5 ? 'sorte' : 'doppio' };
    const m = createMatch(domino, { seats: n, seed, options });
    const rnd = createRng(seedOf(k + 1000)).next;
    let vista = 0;
    for (let i = 0; !m.status().over; i++){
      assert.ok(i < 6000, `partita ${k}: non finisce`);
      const s = m.state(), t = m.status().turn;
      assert.ok(Number.isInteger(t));
      // le 28 tessere ci sono sempre tutte, una volta sola
      assert.deepEqual([...s.mani.flat(), ...s.mucchio, ...s.fila.map((f) => f.tessera)].sort(), [...TESSERE].sort());
      for (let j = 1; j < s.fila.length; j++) assert.equal(s.fila[j - 1].b, s.fila[j].a);
      if (s.phase === 'gioco'){
        for (let p = 0; p < n; p++) if (p !== t) assert.deepEqual(m.legal(p), []);
        assert.ok(m.legal(t).length > 0);
        if (s.options.gioco === 'blocco') assert.equal(s.mucchio.length, 28 - n * aTesta(n, 'blocco'));
        else assert.ok(s.mucchio.length >= RISERVA);
      } else {
        if (s.smazzata !== vista){
          vista = s.smazzata;
          if (s.esito.motivo === 'blocco') blocchi++; else chiusure++;
          if (s.esito.pari) pari++;
        }
        for (let p = 0; p < n; p++) assert.deepEqual(m.legal(p), [AVANTI]);
      }
      const level = LIVELLI[(k + t) % 3], legal = m.legal(t);
      const t0 = performance.now();
      const mossa = chooseMove(m.view(t), legal, { level, rnd });
      lento = Math.max(lento, performance.now() - t0);
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(mossa)), `partita ${k}: il computer (${level}) sceglie una mossa valida`);
      if (mossa.type === 'pesca') pesche++;
      m.act(t, mossa);
    }
    const st = m.status(), r = st.result, s = m.state();
    assert.equal(st.turn, null);
    assert.equal(r.winners.length, 1); assert.equal(r.draw, false);
    assert.ok(r.points[r.winners[0]] >= options.punti);
    assert.ok(r.points.every((x, p) => p === r.winners[0] || x < options.punti), 'uno solo arriva ai punti');
    assert.equal(r.points.length, n);
    assert.equal(s.esito.chi, r.winners[0]);
    assert.ok(['domino', 'blocco'].includes(r.motivo));
    for (let p = 0; p < n; p++) assert.deepEqual(m.legal(p), []);
    assert.deepEqual(replay(domino, { seats: n, options, seed, log: m.log() }).state(), s);
    partite++;
  }
  assert.equal(partite, 240);
  assert.ok(blocchi > 0 && chiusure > 0 && pesche > 0, `blocchi ${blocchi}, chiusure ${chiusure}, pesche ${pesche}`);
  assert.ok(lento < 300, `il computer ci mette al più ${Math.round(lento)} ms`);
});

// ---------- regia del tavolo (13 §5): fila grande quanto lo spazio, estremi, etichette ai posti, fine della mano ----------
import ui, { tagliaFila, DUE_RIGHE } from '../../games/domino/ui.js';

/** Stato per l'interfaccia: Anna, Bruno, Carla, Dario ai posti 0-3; seat null = la TV. */
function uiState(s, seat = null){
  const members = ['Anna', 'Bruno', 'Carla', 'Dario'].slice(0, s.n).map((name, i) => ({ id: `g${i}`, name, seat: i }));
  return { table: { phase: 'partita', members }, me: seat == null ? null : { seat }, view: domino.view(s, seat), legal: seat == null ? [] : domino.legal(s, seat), status: domino.status(s) };
}
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Il pezzo di HTML del posto seat, fino al posto dopo (o al centro). */
const posto = (html, seat) => { const i = html.indexOf(`data-k="do-posto-${seat}"`); const j = html.indexOf('data-k="do-posto-', i + 10); return html.slice(i, j < 0 ? html.indexOf('do-centro', i) : j); };

test('domino regia: la fila ha cinque misure secondo quante tessere ha (5, 9, 13, 17, oltre)', () => {
  assert.deepEqual([0, 1, 5, 6, 9, 10, 13, 14, 17, 18, 28].map(tagliaFila), ['do-taglia-1', 'do-taglia-1', 'do-taglia-1', 'do-taglia-2', 'do-taglia-2', 'do-taglia-3', 'do-taglia-3', 'do-taglia-4', 'do-taglia-4', 'do-taglia-5', 'do-taglia-5']);
  const s = stato({ mani: [['4-5', '1-1'], ['2-5', '0-0']], fila: [[3, 6], [6, 6], [6, 2], [2, 2], [2, 1], [1, 4]] });
  assert.match(ui.table(uiState(s)), /<div class="do-linea do-taglia-2">/);
});

test('domino regia: da 14 tessere la fila è in due metà (righe sulla TV, una fila sola sul telefono); la fila e l’esito non si coprono', async () => {
  assert.equal(DUE_RIGHE, 14);
  // una catena vera di 15 tessere: 0-1, 1-2, … (ogni numero ripetuto dopo il 6 ricomincia con i doppi)
  const catena = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4], [4, 4], [4, 5], [5, 5], [5, 6], [6, 6], [6, 0], [0, 2]];
  const tredici = stato({ mani: [['3-5'], ['1-6']], fila: catena.slice(0, 13) });
  const t13 = ui.table(uiState(tredici));
  assert.doesNotMatch(t13, /do-fila-riga|do-due-righe/, '13 tessere: una riga');
  const quindici = stato({ mani: [['3-5'], ['1-6']], fila: catena });
  for (const seat of [null, 0]){
    const html = ui.table(uiState(quindici, seat));
    assert.match(html, /<div class="do-linea do-taglia-4 do-due-righe">/);
    const righe = [...html.matchAll(/<div class="do-fila-riga">(.*?)<\/div>(?=<div class="do-fila-riga">|<\/div>)/g)].map(([, r]) => (r.match(/data-k="do-f-/g) || []).length);
    assert.deepEqual(righe, [8, 7], 'la prima metà più lunga');
    // l'estremo sinistro prima delle righe, il destro dopo; la fila è da non coprire
    assert.match(html, /aria-label="Estremo sinistro: 0">0<\/b><div class="do-fila" data-evita role="group" aria-label="La fila"><div class="do-fila-riga">/);
    assert.match(html, /<\/div><\/div><b class="do-estremo do-estremo-dx" data-evita role="img" aria-label="Estremo destro: 2">2<\/b>/);
  }
  // l'esito della mano (riepilogo) è da non coprire
  const fine = domino.apply(stato({ mani: [['2-5'], ['6-6', '0-1']], fila: [[3, 6], [6, 2]] }), 0, G('2-5', 'dx'));
  assert.match(ui.table(uiState(fine)), /<p class="do-esito" data-evita>Domino: Anna prende <b>/);
  // il CSS: le righe solo sulla TV (sul telefono le tessere vanno a capo come prima), e sul telefono da 14 tessere
  // la misura non scende più sotto 8vw
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../games/domino/style.css', import.meta.url), 'utf8');
  assert.match(css, /^\.do-fila-riga \{ display: contents; \}$/m);
  assert.match(css, /^\.tv-tavolo \.do-due-righe \.do-fila-riga \{ display: flex;/m);
  assert.match(css, /^\.tel-tavolo \.do-linea\.do-taglia-4, \.tel-tavolo \.do-linea\.do-taglia-5 \{ --do-w: 8vw; \}$/m);
});

test('domino regia: i due estremi aperti ai lati della fila, solo mentre si gioca la mano', () => {
  const s = stato({ mani: [['4-5', '1-1'], ['2-5', '0-0']], fila: [[3, 6], [6, 2]] });
  for (const seat of [null, 0]){
    const html = ui.table(uiState(s, seat));
    assert.match(html, /<b class="do-estremo do-estremo-sx" data-evita role="img" aria-label="Estremo sinistro: 3">3<\/b><div class="do-fila"/);
    assert.match(html, /<\/div><b class="do-estremo do-estremo-dx" data-evita role="img" aria-label="Estremo destro: 2">2<\/b><\/div>/);
  }
  // fila vuota: nessun numero, la frase di sempre
  const vuota = stato({ mani: [['4-5'], ['2-5']] });
  assert.doesNotMatch(ui.table(uiState(vuota)), /do-estremo/);
  assert.match(ui.table(uiState(vuota)), /La prima tessera apre la fila/);
  // a mano finita i numeri non servono più
  const fine = domino.apply(stato({ mani: [['2-5'], ['6-6', '0-1']], fila: [[3, 6], [6, 2]] }), 0, G('2-5', 'dx'));
  assert.equal(fine.phase, 'riepilogo');
  assert.doesNotMatch(ui.table(uiState(fine)), /do-estremo/);
});

test('domino regia: «Passo», «Pesca», «Ultima tessera» al posto di chi ha mosso (livello 2), finché è l’ultima mossa', () => {
  // a blocco: Anna passa
  let s = stato({ mani: [['4-5', '1-1'], ['2-5', '0-0', '3-3'], ['3-4', '0-1']], fila: [[3, 6], [6, 2]] });
  s = domino.apply(s, 0, PASSA);
  const tv = ui.table(uiState(s));
  assert.deepEqual(segni(posto(tv, 0)), [{ k: 'scena-domino-1-1', livello: '2', titolo: 'Passo', sotto: 'Anna' }], 'al posto di Anna, con il nome');
  assert.equal(segni(tv).length, 1, 'nessun altro segno');
  assert.deepEqual(segni(ui.table(uiState(s, 0))), [{ k: 'scena-domino-1-1', livello: '2', titolo: 'Passo' }], 'sul telefono di Anna senza il nome');
  assert.equal(segni(ui.table(uiState(s, 1)))[0].sotto, 'Anna');
  // Bruno gioca e gli restano due tessere: nessuna etichetta; Carla gioca e gliene resta una: «Ultima tessera»
  s = domino.apply(s, 1, G('2-5', 'dx'));
  assert.equal(segni(ui.table(uiState(s))).length, 0, 'una giocata qualsiasi non ha etichetta');
  s = domino.apply(s, 2, G('3-4', 'sx'));
  assert.deepEqual(segni(posto(ui.table(uiState(s)), 2)), [{ k: 'scena-domino-1-3', livello: '2', titolo: 'Ultima tessera', sotto: 'Carla' }]);
  // con la pesca: ogni pescata ha la sua etichetta, senza la tessera pescata
  let p = stato({ gioco: 'pesca', mani: [['4-5'], ['2-5', '0-0']], fila: [[3, 6], [6, 2]], mucchio: ['1-1', '4-4', '0-3', '0-1', '5-5'] });
  p = domino.apply(p, 0, PESCA);
  const prima = segni(ui.table(uiState(p)));
  assert.deepEqual(prima, [{ k: 'scena-domino-1-1', livello: '2', titolo: 'Pesca', sotto: 'Anna' }]);
  p = domino.apply(p, 0, PESCA);
  assert.deepEqual(segni(ui.table(uiState(p))).map((x) => [x.k, x.titolo]), [['scena-domino-1-2', 'Pesca']], 'la seconda pescata ha una chiave nuova');
  assert.doesNotMatch(ui.table(uiState(p)), /data-carte/);
});

test('domino regia: a mano finita «Domino!» con chi ha chiuso, o «Gioco bloccato» (livello 3); a partita finita niente', () => {
  let s = stato({ mani: [['2-5'], ['6-6', '0-1'], ['3-4', '5-5', '0-0']], fila: [[3, 6], [6, 2]], puntiGia: [10, 20, 30] });
  s = domino.apply(s, 0, G('2-5', 'dx'));
  assert.equal(s.phase, 'riepilogo');
  for (const seat of [null, 0, 1]){
    assert.deepEqual(segni(ui.table(uiState(s, seat))), [{ k: 'scena-domino-1-fine', livello: '3', titolo: 'Domino!', sotto: 'Anna' }], `posto ${seat}: lo stesso testo per tutti`);
  }
  assert.ok(ui.table(uiState(s)).indexOf('scena-domino-1-fine') > ui.table(uiState(s)).indexOf('do-centro'), 'al centro');
  // chiuso con il doppio zero ancora in mano a un altro: pari per il minimo, ma il domino l'ha fatto Anna
  let z = stato({ mani: [['2-5'], ['0-0'], ['3-4']], fila: [[3, 6], [6, 2]] });
  z = domino.apply(z, 0, G('2-5', 'dx'));
  assert.equal(z.esito.pari, true);
  assert.equal(segni(ui.table(uiState(z)))[0].sotto, 'Anna');
  // gioco bloccato
  let b = stato({ mani: [['5-5', '1-2'], ['1-1'], ['2-3', '4-4']], fila: [[6, 6], [6, 5]], turn: 0 });
  b = domino.apply(b, 0, G('5-5', 'dx'));
  assert.equal(b.esito.motivo, 'blocco');
  assert.deepEqual(segni(ui.table(uiState(b))), [{ k: 'scena-domino-1-fine', livello: '3', titolo: 'Gioco bloccato' }]);
  // pescando fino alla riserva la mano si blocca: niente «Pesca» al posto, solo la fine della mano
  let q = stato({ gioco: 'pesca', mani: [['4-5'], ['1-1']], fila: [[3, 6], [6, 2]], mucchio: ['4-4', '0-1', '5-5'] });
  q = domino.apply(q, 0, PESCA);
  assert.equal(q.phase, 'riepilogo');
  assert.deepEqual(segni(ui.table(uiState(q))).map((x) => x.titolo), ['Gioco bloccato']);
  // la mano dopo: nessun segno finché nessuno muove
  assert.equal(segni(ui.table(uiState(domino.apply(s, 1, AVANTI)))).length, 0);
  // la partita finisce con questa mano: c'è il pannello della fine
  let f = stato({ mani: [['2-5'], ['6-6', '0-1']], fila: [[3, 6], [6, 2]], puntiGia: [40, 45], obiettivo: 50 });
  f = domino.apply(f, 0, G('2-5', 'dx'));
  assert.equal(f.phase, 'over');
  assert.equal(segni(ui.table(uiState(f))).length, 0);
});

test('domino regia: i testi nuovi senza parole vietate né trattini lunghi', () => {
  const s = domino.apply(stato({ mani: [['2-5'], ['6-6', '0-1']], fila: [[3, 6], [6, 2]] }), 0, G('2-5', 'dx'));
  const html = ui.table(uiState(s)) + ui.table(uiState(stato({ mani: [['4-5', '1-1'], ['2-5']], fila: [[3, 6], [6, 2]] })));
  assert.doesNotMatch(html, /soldi|scommess|vincit|—|–/i);
});
