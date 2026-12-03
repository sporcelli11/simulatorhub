// Pickleball · punteggio: ogni scambio un punto, si vince a 11 (o 7) con 2 di scarto, serve chi ha vinto lo scambio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createScore } from '../../apps/screen/src/sports/pickleball/sim/scoring.js';

const play = (score, seq) => { let s = score.state; for (const w of seq) s = score.point(w); return s; };

test('ogni scambio vale un punto e chi lo vince serve', () => {
  const sc = createScore();
  assert.deepEqual(sc.state.points, [0, 0]); assert.equal(sc.state.server, 0); assert.equal(sc.state.serveFrom, 1);
  let s = sc.point(1);
  assert.deepEqual(s.points, [0, 1]); assert.equal(s.server, 1); assert.equal(s.serveFrom, -1, 'punteggio dispari: da sinistra');
  s = sc.point(1);
  assert.deepEqual(s.points, [0, 2]); assert.equal(s.serveFrom, 1, 'punteggio pari: da destra');
  s = sc.point(0);
  assert.deepEqual(s.points, [1, 2]); assert.equal(s.server, 0); assert.equal(s.serveFrom, -1);
  assert.deepEqual(sc.log, [[0, 1], [0, 2], [1, 2]]);
});

test('si vince a 11', () => {
  const sc = createScore({ target: 11 });
  let s = play(sc, Array(10).fill(0));
  assert.equal(s.over, false); assert.equal(s.gamePoint, 0);
  s = sc.point(0);
  assert.equal(s.over, true); assert.equal(s.winner, 0); assert.deepEqual(s.points, [11, 0]); assert.equal(s.gamePoint, null);
  assert.deepEqual(sc.point(1).points, [11, 0], 'a partita finita non si segna più');
});

test('servono due punti di scarto', () => {
  const sc = createScore({ target: 11 });
  let s = play(sc, [...Array(10).fill(0), ...Array(10).fill(1)]);
  assert.deepEqual(s.points, [10, 10]); assert.equal(s.gamePoint, null, 'sul 10 pari nessuno è a un punto dalla fine');
  s = sc.point(0); assert.equal(s.over, false); assert.equal(s.gamePoint, 0);
  s = sc.point(1); assert.deepEqual(s.points, [11, 11]); assert.equal(s.over, false); assert.equal(s.gamePoint, null);
  s = sc.point(1); assert.equal(s.gamePoint, 1); assert.equal(s.over, false);
  s = sc.point(1); assert.equal(s.over, true); assert.equal(s.winner, 1); assert.deepEqual(s.points, [11, 13]);
});

test('partita breve a 7 e primo servizio all\'avversario', () => {
  const sc = createScore({ target: 7, firstServer: 1 });
  assert.equal(sc.state.server, 1); assert.equal(sc.state.target, 7);
  let s = play(sc, [0, 0, 0, 0, 0, 1, 0]);
  assert.equal(s.over, false); assert.deepEqual(s.points, [6, 1]); assert.equal(s.gamePoint, 0);
  s = sc.point(0);
  assert.equal(s.over, true); assert.equal(s.winner, 0);
});

test('tetto opzionale e lato sbagliato', () => {
  const sc = createScore({ target: 3, cap: 5 });
  const s = play(sc, [0, 1, 0, 1, 0, 1, 0, 1, 0]);
  assert.equal(s.over, true); assert.deepEqual(s.points, [5, 4]); assert.equal(s.winner, 0);
  assert.throws(() => createScore().point(2), RangeError);
});
