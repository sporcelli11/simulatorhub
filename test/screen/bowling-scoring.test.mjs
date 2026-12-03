// Bowling · punteggio: partita da 10 frame e variante veloce da 5, con l'ultimo frame a tre tiri.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreGame, nextRoll, canRoll } from '../../apps/screen/src/sports/bowling/sim/scoring.js';

const rep = (n, ...r) => Array.from({ length: n }, () => r).flat();

// oracolo indipendente e semplice: somma classica frame per frame
function oracle(rolls, n = 10){
  let i = 0, t = 0;
  for (let f = 0; f < n; f++){
    if (rolls[i] === 10){ t += 10 + rolls[i + 1] + rolls[i + 2]; i += 1; }
    else if (rolls[i] + rolls[i + 1] === 10){ t += 10 + rolls[i + 2]; i += 2; }
    else { t += rolls[i] + rolls[i + 1]; i += 2; }
  }
  return t;
}

test('partita perfetta: 300 con dodici strike', () => {
  const s = scoreGame(rep(12, 10));
  assert.equal(s.total, 300); assert.equal(s.complete, true); assert.equal(s.strikes, 12); assert.equal(s.spares, 0);
  assert.deepEqual(s.frames.map(f => f.total), [30, 60, 90, 120, 150, 180, 210, 240, 270, 300]);
  assert.deepEqual(s.frames[9].marks, ['X', 'X', 'X']);
});

test('tutti canali: 0', () => {
  const s = scoreGame(rep(20, 0));
  assert.equal(s.total, 0); assert.equal(s.complete, true);
  assert.deepEqual(s.frames[0].marks, ['–', '–']);
});

test('tutti spare 5/ con 5 finale: 150', () => {
  const s = scoreGame(rep(21, 5));
  assert.equal(s.total, 150); assert.equal(s.complete, true); assert.equal(s.spares, 10);
  assert.deepEqual(s.frames[9].marks, ['5', '/', '5']);
});

test('9 e canale a ogni frame: 90', () => {
  const s = scoreGame(rep(10, 9, 0));
  assert.equal(s.total, 90); assert.equal(s.complete, true); assert.equal(s.strikes, 0); assert.equal(s.spares, 0);
});

test('decimo frame: i casi', () => {
  const nine = rep(9, 0, 0);
  const cases = [
    [[10, 10, 10], 30, ['X', 'X', 'X']],
    [[10, 7, 3], 20, ['X', '7', '/']],
    [[10, 7, 2], 19, ['X', '7', '2']],
    [[10, 0, 10], 20, ['X', '–', '/']],
    [[10, 10, 4], 24, ['X', 'X', '4']],
    [[7, 3, 10], 20, ['7', '/', 'X']],
    [[7, 3, 4], 14, ['7', '/', '4']],
    [[0, 10, 6], 16, ['–', '/', '6']],
    [[7, 2], 9, ['7', '2']],
  ];
  for (const [last, total, marks] of cases){
    const s = scoreGame([...nine, ...last]);
    assert.equal(s.total, total, last.join(',')); assert.equal(s.complete, true, last.join(','));
    assert.deepEqual(s.frames[9].marks, marks);
  }
  assert.equal(scoreGame([...nine, 7, 3]).complete, false, 'dopo lo spare serve il terzo tiro');
  assert.equal(scoreGame([...nine, 10, 10]).complete, false);
});

test('totali parziali: si mostrano solo quando i bonus sono noti', () => {
  const s = scoreGame([10, 10, 7]);
  assert.equal(s.frames[0].total, 27); assert.equal(s.frames[1].total, null); assert.equal(s.frames[2].total, null);
  assert.equal(scoreGame([5, 5]).frames[0].total, null);
  assert.equal(scoreGame([5, 5, 3]).frames[0].total, 13);
  assert.equal(scoreGame([]).total, 0);
});

test('partita veloce da 5 frame: il quinto vale come il decimo', () => {
  assert.equal(scoreGame(rep(7, 10), 5).total, 150);
  assert.equal(scoreGame(rep(7, 10), 5).complete, true);
  assert.equal(scoreGame(rep(11, 5), 5).total, 75);
  assert.equal(scoreGame(rep(5, 9, 0), 5).total, 45);
  assert.equal(scoreGame(rep(10, 0), 5).complete, true);
  const s = scoreGame([10, 3, 4, 6, 4, 10, 10, 9, 1], 5);          // X, 34, 6/, X, X91
  assert.equal(s.total, 17 + 7 + 20 + 29 + 20); assert.equal(s.complete, true);
  assert.deepEqual(s.frames[4].marks, ['X', '9', '/']);
});

test('confronto con un oracolo indipendente su partite complete', () => {
  const games = [
    [10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1],         // 167
    [9, 1, 9, 1, 9, 1, 9, 1, 9, 1, 9, 1, 9, 1, 9, 1, 9, 1, 9, 1, 9],   // 190
    [8, 1, 0, 9, 2, 8, 10, 6, 3, 7, 0, 5, 2, 10, 0, 6, 2, 8, 10],
  ];
  assert.equal(scoreGame(games[0]).total, 167);
  assert.equal(scoreGame(games[1]).total, 190);
  for (const g of games){ const s = scoreGame(g); assert.equal(s.complete, true); assert.equal(s.total, oracle(g)); }
});

test('prossimo tiro: frame, birilli in piedi, rastrelliera nuova', () => {
  assert.deepEqual(nextRoll([]), { over: false, frame: 0, roll: 0, fresh: true, standing: 10 });
  assert.deepEqual(nextRoll([7]), { over: false, frame: 0, roll: 1, fresh: false, standing: 3 });
  assert.deepEqual(nextRoll([10]), { over: false, frame: 1, roll: 0, fresh: true, standing: 10 });
  const nine = rep(9, 0, 0);
  assert.equal(nextRoll([...nine, 10]).fresh, true);
  assert.deepEqual(nextRoll([...nine, 10, 6]), { over: false, frame: 9, roll: 2, fresh: false, standing: 4 });
  assert.deepEqual(nextRoll([...nine, 10, 0]), { over: false, frame: 9, roll: 2, fresh: false, standing: 10 });
  assert.equal(nextRoll([...nine, 10, 10]).fresh, true);
  assert.equal(nextRoll([...nine, 4, 6]).fresh, true);
  assert.equal(nextRoll([...nine, 4, 5]).over, true);
  assert.equal(nextRoll(rep(12, 10)).over, true);
  assert.equal(nextRoll(rep(4, 10), 5).frame, 4);
  assert.equal(nextRoll(rep(7, 10), 5).over, true);
  assert.equal(canRoll([7], 4), false); assert.equal(canRoll([7], 3), true); assert.equal(canRoll(rep(12, 10), 0), false);
});
