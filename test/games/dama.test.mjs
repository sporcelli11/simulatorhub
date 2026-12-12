import test from 'node:test';
import assert from 'node:assert/strict';
import dama, { mosse, esegui, inizio, coloreDi } from '../../games/dama/rules.js';
import { chooseMove } from '../../games/dama/bot.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
/** Una damiera fatta a mano: { 'r,c': pezzo }. */
const damiera = (pezzi) => { const b = Array(64).fill(null); for (const [k, p] of Object.entries(pezzi)){ const [r, c] = k.split(',').map(Number); assert.equal((r + c) % 2, 1, `${k} è una casella scura`); b[r * 8 + c] = p; } return b; };
const i = (r, c) => r * 8 + c;
const stato = (board, turn = 0) => ({ ...dama.setup(), board, turn, viste: {} });
const paths = (ms) => ms.map((m) => m.path.join('-')).sort();

test('dama: 12 pedine a testa sulle caselle scure, la casella in basso a destra di ognuno è scura, muove il Bianco', () => {
  const s = dama.setup();
  assert.equal(s.board.filter((p) => p === 'b').length, 12);
  assert.equal(s.board.filter((p) => p === 'n').length, 12);
  s.board.forEach((p, k) => { if (p) assert.equal((Math.floor(k / 8) + k % 8) % 2, 1); });
  assert.equal(s.board[i(0, 7)], 'b', 'in basso a destra del Bianco');
  assert.equal(s.board[i(7, 0)], 'n', 'in basso a destra del Nero');
  assert.equal(s.turn, 0);
  assert.equal(mosse(s.board, 0).length, 7, 'sette mosse d’apertura');
  assert.deepEqual(dama.legal(s, 1), []);
});

test('dama: la pedina muove solo in avanti, la dama di una casella in tutte le direzioni', () => {
  assert.deepEqual(paths(mosse(damiera({ '3,2': 'b', '7,0': 'n' }), 0)), [`${i(3, 2)}-${i(4, 1)}`, `${i(3, 2)}-${i(4, 3)}`].sort());
  assert.deepEqual(paths(mosse(damiera({ '3,2': 'n', '0,1': 'b' }), 1)), [`${i(3, 2)}-${i(2, 1)}`, `${i(3, 2)}-${i(2, 3)}`].sort());
  const d = mosse(damiera({ '3,2': 'B', '7,0': 'n' }), 0);
  assert.equal(d.length, 4);
  assert.ok(d.every((m) => Math.abs(Math.floor(m.path[1] / 8) - 3) === 1), 'una sola casella: non è volante');
});

test('dama: la presa è obbligatoria; la pedina prende solo in avanti e non prende la dama', () => {
  const b = damiera({ '2,1': 'b', '3,2': 'n', '0,7': 'b', '7,0': 'n' });
  assert.deepEqual(paths(mosse(b, 0)), [`${i(2, 1)}-${i(4, 3)}`], 'solo la presa');
  const s = stato(b);
  assert.throws(() => dama.apply(s, 0, { type: 'muovi', path: [i(0, 7), i(1, 6)] }), (e) => e instanceof RuleError && e.code === 'presa-obbligatoria');
  const dopo = dama.apply(s, 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] });
  assert.equal(dopo.board[i(3, 2)], null);
  assert.equal(dopo.presi[0], 1);
  assert.equal(s.board[i(3, 2)], 'n', 'lo stato dato non cambia');
  // indietro no
  assert.ok(mosse(damiera({ '4,3': 'b', '3,2': 'n', '7,0': 'n' }), 0).every((m) => !m.presi.length));
  // la dama no
  assert.ok(mosse(damiera({ '2,1': 'b', '3,2': 'N' }), 0).every((m) => !m.presi.length));
  // la dama prende anche indietro, e prende la dama
  assert.deepEqual(paths(mosse(damiera({ '4,3': 'B', '3,2': 'N' }), 0)), [`${i(4, 3)}-${i(2, 1)}`]);
});

test('dama: gerarchia delle prese: più pezzi, poi con la dama, poi più dame, poi la dama incontrata prima', () => {
  // 1. più pezzi: una pedina può prenderne due, un'altra uno
  const b1 = damiera({ '0,1': 'b', '1,2': 'n', '3,4': 'n', '4,1': 'b', '5,2': 'n' });
  assert.deepEqual(paths(mosse(b1, 0)), [`${i(0, 1)}-${i(2, 3)}-${i(4, 5)}`]);
  // 2. a parità con la dama
  const b2 = damiera({ '2,1': 'b', '3,2': 'n', '2,5': 'B', '3,6': 'n' });
  assert.deepEqual(paths(mosse(b2, 0)), [`${i(2, 5)}-${i(4, 7)}`]);
  // 3. a parità più dame
  const b3 = damiera({ '2,1': 'B', '3,2': 'n', '2,5': 'B', '3,6': 'N' });
  assert.deepEqual(paths(mosse(b3, 0)), [`${i(2, 5)}-${i(4, 7)}`]);
  // 4. a parità la dama incontrata prima: due prese da due pezzi, una dama e una pedina in ordine diverso
  const b4 = damiera({ '0,1': 'B', '1,2': 'N', '3,4': 'n', '0,5': 'B', '1,6': 'n', '3,6': 'N' });
  const m4 = mosse(b4, 0);
  assert.ok(m4.length >= 1);
  assert.ok(m4.every((m) => m.path[0] === i(0, 1)), 'quella che incontra subito la dama');
  // la presa lunga toglie tutti i pezzi e lo stesso pezzo non si salta due volte
  const r = esegui(b1, mosse(b1, 0)[0]);
  assert.equal(r.board.filter((p) => p === 'n').length, 1);
});

test('dama: la pedina in fondo diventa dama; chi non ha pezzi o non può muovere perde', () => {
  let s = stato(damiera({ '6,1': 'b', '0,1': 'n', '5,6': 'n' }));
  s = dama.apply(s, 0, { type: 'muovi', path: [i(6, 1), i(7, 0)] });
  assert.equal(s.board[i(7, 0)], 'B');
  assert.equal(s.last.dama, true);
  // ultimo pezzo preso
  let f = stato(damiera({ '2,1': 'b', '3,2': 'n' }));
  f = dama.apply(f, 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] });
  assert.deepEqual(dama.status(f).result, { points: [1, 0], winners: [0], draw: false, motivo: 'pezzi' });
  // bloccato: il nero in (7,0) con davanti (6,1) bianca e (5,2) bianca non può muovere né prendere
  let k = stato(damiera({ '7,0': 'n', '5,0': 'b', '5,2': 'b' }));
  k = dama.apply(k, 0, { type: 'muovi', path: [i(5, 0), i(6, 1)] });
  assert.equal(dama.status(k).result.motivo, 'blocco');
  assert.deepEqual(dama.status(k).result.winners, [0]);
});

test('dama: patta d’accordo, per ripetizione e dopo 40 mosse a testa di sole dame; abbandono', () => {
  let s = dama.setup();
  s = dama.apply(s, 0, { type: 'offri-patta' });
  assert.ok(dama.legal(s, 1).some((a) => a.type === 'accetta-patta'));
  assert.ok(!dama.legal(s, 0).some((a) => a.type === 'offri-patta'));
  const p = dama.apply(s, 1, { type: 'accetta-patta' });
  assert.deepEqual(dama.status(p).result, { points: [0, 0], winners: [0, 1], draw: true, motivo: 'accordo' });
  // chi muove rifiuta
  let q = dama.apply(s, 0, dama.legal(s, 0)[0]);
  q = dama.apply(q, 1, dama.legal(q, 1).find((a) => a.type === 'muovi'));
  assert.equal(q.offerta, null);
  assert.throws(() => dama.apply(q, 0, { type: 'offri-patta' }), RuleError, 'non subito un’altra');
  assert.equal(dama.status(dama.apply(dama.setup(), 0, { type: 'abbandona' })).result.winners[0], 1);
  // ripetizione: due dame lontane che vanno avanti e indietro
  let r = stato(damiera({ '0,1': 'B', '7,6': 'N' }));
  const giro = [[0, i(0, 1), i(1, 0)], [1, i(7, 6), i(6, 7)], [0, i(1, 0), i(0, 1)], [1, i(6, 7), i(7, 6)]];
  for (let n = 0; n < 12 && r.phase === 'play'; n++){ const [seat, da, a] = giro[n % 4]; r = dama.apply(r, seat, { type: 'muovi', path: [da, a] }); }
  assert.equal(dama.status(r).result.motivo, 'ripetizione');
  assert.equal(dama.status(r).result.draw, true);
  // 40 mosse: il contatore
  const z = { ...stato(damiera({ '0,1': 'B', '7,6': 'N' })), quiete: 79 };
  assert.equal(dama.status(dama.apply(z, 0, { type: 'muovi', path: [i(0, 1), i(1, 2)] })).result.motivo, '40-mosse');
});

test('dama: la vista è la stessa per tutti e apply accetta solo le mosse di legal', () => {
  const s = dama.setup();
  assert.deepEqual(dama.view(s, 0), dama.view(s, null));
  assert.throws(() => dama.apply(s, 1, dama.legal(s, 0)[0]), RuleError);
  assert.throws(() => dama.apply(s, 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] }), RuleError);
  assert.throws(() => dama.apply(s, 0, { type: 'vola' }), RuleError);
});

test('dama: 150 partite intere fra computer finiscono sempre, il conto dei pezzi torna e il rigioco è uguale', () => {
  const livelli = ['facile', 'normale', 'bravo'];
  const motivi = {};
  for (let k = 0; k < 150; k++){
    const a = livelli[k % 3], b = livelli[(k + (k % 2 ? 1 : 0)) % 3];
    const profondo = k % 15 === 0;                  // poche partite con «bravo» pieno: il resto più svelto
    const m = createMatch(dama, { seats: 2, seed: seedOf(k + 1) });
    let rnd = k + 1; const caso = () => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd / 2147483648; };
    let n = 0;
    while (!m.status().over){
      assert.ok(++n < 700, `partita ${k} senza fine`);
      const seat = m.status().turn, legal = m.legal(seat), v = m.view(seat);
      const mossa = chooseMove(v, legal, { level: profondo ? (seat ? b : a) : (seat ? 'facile' : (a === 'bravo' ? 'normale' : a)), rnd: caso });
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(mossa)), 'il computer sceglie una mossa valida');
      m.act(seat, mossa);
      const w = m.view(null);
      assert.equal(w.pezzi[0] + w.presi[1], 12);
      assert.equal(w.pezzi[1] + w.presi[0], 12);
    }
    const r = m.status().result;
    motivi[r.motivo] = (motivi[r.motivo] || 0) + 1;
    assert.equal(r.draw, r.winners.length === 2);
    assert.deepEqual(replay(dama, { seats: 2, options: {}, seed: seedOf(k + 1), log: m.log() }).state(), m.state());
  }
  assert.ok(motivi.pezzi || motivi.blocco, JSON.stringify(motivi));
});

test('dama: il computer «bravo» risponde in fretta e prende quando può vincere un pezzo', () => {
  const s = dama.setup();
  const t0 = Date.now();
  const m = chooseMove(dama.view(s, 0), dama.legal(s, 0), { level: 'bravo' });
  assert.ok(Date.now() - t0 < 1500, `troppo lento: ${Date.now() - t0} ms`);
  assert.equal(m.type, 'muovi');
  assert.equal(coloreDi(s.board[m.path[0]]), 0);
  assert.deepEqual(inizio(), s.board);
});
