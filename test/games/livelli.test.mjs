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

/** Quante partite su GAMES_N vince «bravo» contro «facile». */
function duel(id, options = {}){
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
      const mv = bot(m.view(turn), legal, { level: turn === bravo ? 'bravo' : 'facile', rnd: rng[turn].next });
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

test.todo('livelli · burraco: «bravo» batte «facile» almeno nel 55% — oggi no: 53,5% su 600 mani, 48% su 200 partite a 505 (diario di PL-C, C9)');
