// Leghe · dal risultato al piazzamento e ai punti: forme dei risultati di tutti i giochi, con partite vere giocate dal computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { piazzamenti, puntiPartita, puntiPubblici, esitoDi, lati } from '../../packages/leghe/src/punti.js';
import { createMatch } from '../../packages/engine/src/match.js';
import { GAMES } from '../../games/index.js';

/** Gioca una partita intera con il computer a ogni posto (seme fisso) e restituisce il risultato. */
function giocaACaso(id, seats, seed = 7){
  const m = createMatch(GAMES[id].rules, { seats, seed: seed.toString(16).padStart(32, '0') });
  let x = seed;
  const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  for (let guard = 0; guard < 20000 && !m.status().over; guard++){
    const turni = Array.from({ length: seats }, (_, s) => s).filter((s) => m.legal(s).length);
    const bot = GAMES[id].bot;   // il computer chiude anche i giochi che a caso non finirebbero (Burraco)
    // come al tavolo: un computer che risponde null non ha niente da fare (un morto del Cucù che ha già indicato chi
    // perde può ancora cambiare idea, ma nessuno lo aspetta) e tocca al prossimo
    const mossa = turni.map((s) => [s, bot && bot(m.view(s), m.legal(s), { level: 'normale', rnd })]).find(([, a]) => a);
    const s = mossa ? mossa[0] : turni[0], legal = m.legal(s);
    m.act(s, mossa ? mossa[1] : legal[Math.floor(rnd() * legal.length)]);
  }
  assert.ok(m.status().over, `${id}: la partita a caso finisce`);
  return m.status().result;
}

test('piazzamenti: punti per posto, pari al primo posto, chi viene dopo salta', () => {
  assert.deepEqual(piazzamenti({ points: [70, 50], winners: [0] }, 2).posti, [1, 2]);
  assert.deepEqual(piazzamenti({ points: [60, 60], winners: [], draw: true }, 2).posti, [1, 1], 'briscola 60 a 60');
  assert.deepEqual(piazzamenti({ points: [5, 9, 9], winners: [1, 2], draw: true }, 3).posti, [3, 1, 1]);
  assert.deepEqual(piazzamenti({ points: [3, 8, 8, 1], winners: [1, 2] }, 4).posti, [3, 1, 1, 4]);
});

test('piazzamenti: a coppie la coppia di un posto è posto % coppie', () => {
  const p = piazzamenti({ points: [41, 66], winners: [1] }, 4);
  assert.equal(p.nLati, 2);
  assert.deepEqual(p.lati, [2, 1]);
  assert.deepEqual(p.posti, [2, 1, 2, 1]);
  assert.equal(lati({ points: [1, 2, 3] }, 3), 3);
  assert.equal(lati({ points: [1, 2] }, 4), 2);
});

test('piazzamenti: ranking (Scala 40, Cucù) e solo vincitori (Tombola)', () => {
  assert.deepEqual(piazzamenti({ winners: [2], ranking: [2, 0, 3, 1], points: [12, 80, 0, 30] }, 4).posti, [2, 4, 1, 3], 'in Scala 40 i punti sono penalità: vale il ranking');
  assert.deepEqual(piazzamenti({ winners: [0, 3], ranking: [0, 3, 1, 2] }, 4).posti, [1, 3, 4, 1]);
  assert.deepEqual(piazzamenti({ prizes: [], winners: [1] }, 3).posti, [2, 1, 2]);
});

test('punti: vittorie 3/1/0, posizione da n a 1, pubblici 3/2/1', () => {
  assert.equal(puntiPartita(1, [1, 2]), 3);
  assert.equal(puntiPartita(2, [1, 2]), 0);
  assert.equal(puntiPartita(1, [1, 1]), 1);
  assert.equal(esitoDi(1, [1, 1]), 'pari');
  assert.deepEqual([1, 2, 3, 4].map((r) => puntiPartita(r, [1, 2, 3, 4], 'posizione')), [4, 3, 2, 1]);
  assert.deepEqual([1, 2].map((r) => puntiPartita(r, [1, 2], 'posizione')), [2, 1]);
  assert.deepEqual([1, 2].map((r) => puntiPubblici(r, [1, 2])), [3, 1]);
  assert.equal(puntiPubblici(1, [1, 1]), 2);
  assert.deepEqual([1, 2, 3, 4].map((r) => puntiPubblici(r, [1, 2, 3, 4])), [3, 2.3, 1.7, 1]);
});

test('piazzamenti su partite vere di ogni gioco: un primo posto c’è sempre, e i posti sono coerenti con il risultato', () => {
  const casi = [['briscola', 2], ['briscola', 4], ['scopa', 2], ['scopone', 4], ['tressette', 4], ['rubamazzo', 3],
    ['scala-40', 3], ['burraco', 2], ['burraco', 4], ['cucu', 4], ['sette-e-mezzo', 3], ['tombola', 3]];
  for (const [id, n] of casi){
    const result = giocaACaso(id, n);
    const p = piazzamenti(result, n);
    assert.equal(p.posti.length, n, id);
    assert.ok(p.posti.includes(1), `${id} a ${n}: c’è un primo`);
    for (const w of result.winners || []) assert.equal(p.lati[w], 1, `${id}: chi vince è primo`);
    if (p.nLati < n) for (let s = 0; s < n; s++) assert.equal(p.posti[s], p.posti[s % p.nLati], `${id}: i compagni hanno lo stesso posto`);
  }
});
