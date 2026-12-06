// I livelli del computer si distinguono davvero (00-direzione-creativa §7 e §9.4, C9): in 200 partite simulate con
// seme fisso, a due, con i posti alternati (una volta comincia uno, una volta l'altro), «bravo» batte «facile» almeno
// nel 55% dei casi. Le partite pari contano come non vinte. I computer vedono solo la propria vista.
// Burraco: il criterio oggi NON regge (misure nel diario di PL-C, passo C9): la prova resta «da fare», non si trucca.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { createMatch } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const GAMES_N = 200;
const seedOf = (k) => (k * 104729 + 7).toString(16).padStart(32, '0');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Quante partite su GAMES_N vince il livello strong (di base «bravo») contro weak (di base «facile»). */
function duel(id, options = {}, strong = 'bravo', weak = 'facile'){
  const { rules, bot } = GAMES[id];
  let wins = 0;
  for (let i = 0; i < GAMES_N; i++){
    const m = createMatch(rules, { seats: 2, seed: seedOf(i), options });
    const bravo = i % 2;
    const rng = [createRng(seedOf(i + 5000)), createRng(seedOf(i + 9000))];
    let guard = 0;
    while (!m.status().over){
      const turn = m.status().turn;
      if (turn == null){ m.act(0, m.legal(0)[0]); continue; }   // tra una mano e l'altra si ridanno le carte
      const legal = m.legal(turn);
      const mv = bot(m.view(turn), legal, { level: turn === bravo ? strong : weak, rnd: rng[turn].next });
      assert.ok(legal.some((a) => same(a, mv)), 'il computer sceglie una mossa valida');
      m.act(turn, mv);
      assert.ok(++guard < 5000, 'la partita non finisce');
    }
    const r = m.status().result;
    if (!r.draw && r.winners.length === 1 && r.winners[0] === bravo) wins++;
  }
  return wins;
}

for (const id of ['briscola', 'scopa']){
  test(`livelli · ${id}: in ${GAMES_N} partite «bravo» batte «facile» almeno nel 55%`, () => {
    const wins = duel(id);
    assert.ok(wins / GAMES_N >= 0.55, `${id}: «bravo» vince ${wins} su ${GAMES_N} (${(100 * wins / GAMES_N).toFixed(1)}%)`);
  });
}

/** In quattro a coppie: punteggio (vinte + metà delle pari) della coppia strong contro la coppia weak su GAMES_N partite.
 *  Ogni seme si gioca due volte con le coppie scambiate di posto: stesse carte per tutte e due. */
function duelCoppie(id, strong, weak){
  const { rules, bot } = GAMES[id];
  let score = 0;
  for (let i = 0; i < GAMES_N; i++){
    const m = createMatch(rules, { seats: 4, seed: seedOf(i >> 1) });
    const side = i % 2;
    const rng = [0, 1, 2, 3].map((s) => createRng(seedOf(i * 4 + s + 20000)));
    let guard = 0;
    while (!m.status().over){
      const turn = m.status().turn;
      if (turn == null){ m.act(0, m.legal(0)[0]); continue; }
      const legal = m.legal(turn);
      const mv = bot(m.view(turn), legal, { level: turn % 2 === side ? strong : weak, rnd: rng[turn].next });
      assert.ok(legal.some((a) => same(a, mv)), 'il computer sceglie una mossa valida');
      m.act(turn, mv);
      assert.ok(++guard < 5000, 'la partita non finisce');
    }
    const r = m.status().result;
    score += r.draw ? 0.5 : r.winners[0] === side ? 1 : 0;
  }
  return score / GAMES_N;
}

// Briscola a 4 (backlog 8): tutti e due seguono le convenzioni della coppia; per sapere se la presa del compagno è sicura
// il «normale» ricorda le briscole e i carichi usciti, il «bravo» tutte le carte; a mazzo finito il «bravo» prova i modi
// in cui sono divise le carte che non vede. Prima (8b982c5) «bravo» contro «normale» faceva 49,4% su 2000.
test(`livelli · briscola a coppie: in ${GAMES_N} partite «bravo» batte «normale» almeno nel 52% e «normale» batte «facile» almeno nel 60%`, () => {
  const bn = duelCoppie('briscola', 'bravo', 'normale'), nf = duelCoppie('briscola', 'normale', 'facile');
  assert.ok(bn >= 0.52, `«bravo» contro «normale»: ${(100 * bn).toFixed(1)}%`);
  assert.ok(nf >= 0.6, `«normale» contro «facile»: ${(100 * nf).toFixed(1)}%`);
});

// In due il «bravo» gioca come il «normale» finché c'è il mazzo; a mazzo finito conosce le carte dell'avversario (tutte
// le altre sono uscite). Prima: 50,0% su 2000.
test(`livelli · briscola a due: in ${GAMES_N} partite «bravo» batte «normale» almeno nel 52%`, () => {
  const wins = duel('briscola', {}, 'bravo', 'normale');
  assert.ok(wins / GAMES_N >= 0.52, `«bravo» vince ${wins} su ${GAMES_N} (${(100 * wins / GAMES_N).toFixed(1)}%)`);
});

test.todo('livelli · burraco: «bravo» batte «facile» almeno nel 55% — oggi no: 53,5% su 600 mani, 48% su 200 partite a 505 (diario di PL-C, C9)');
