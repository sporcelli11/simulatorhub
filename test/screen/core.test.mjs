// Prove del nucleo dei giochi (apps/screen/src/shared): ciclo a passo fisso, numeri casuali con seme, punteggio a punti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFixedLoop } from '../../apps/screen/src/shared/loop.js';
import { createRng, seedFrom } from '../../apps/screen/src/shared/rng.js';
import { createPointsMatch } from '../../apps/screen/src/shared/points.js';

// una «palla» semplice: la simulazione deve dare lo stesso risultato qualunque sia la frequenza dello schermo
function simulate(frameMs, totalMs, jitter = 0){
  let x = 0, v = 1;                                       // m, m/s
  const rng = createRng(3);
  const loop = createFixedLoop({ step: dt => { v -= 9.81*dt/1000*.1; x += v*dt/1000; } });
  let t = 1000; loop.tick(t);
  while (t < 1000 + totalMs){ t += frameMs + (jitter ? (rng.next() - .5)*jitter : 0); loop.tick(Math.min(t, 1000 + totalMs)); }
  return { x, ticks: loop.ticks };
}

test('ciclo a passo fisso: stessa simulazione a 30, 60, 144 Hz e con fotogrammi irregolari', () => {
  const a = simulate(1000/60, 2000), b = simulate(1000/144, 2000), c = simulate(1000/30, 2000), d = simulate(1000/60, 2000, 12);
  assert.ok(Math.abs(a.ticks - 480) <= 1, `${a.ticks}`);   // 2 s a 240 passi al secondo (l'ultimo può restare nell'accumulatore)
  for (const r of [b, c, d]){ assert.ok(Math.abs(r.ticks - a.ticks) <= 1, `${r.ticks}`); assert.ok(Math.abs(r.x - a.x) < 1e-2); }
});

test('ciclo a passo fisso: una pausa lunga non fa una valanga di passi; computer lento: passi al massimo, tempo saltato contato', () => {
  let n = 0;
  const loop = createFixedLoop({ step: () => n++, maxSteps: 24 });
  loop.tick(0); loop.tick(10_000);                         // scheda tornata dopo 10 s
  assert.equal(n, 24);
  assert.ok(loop.droppedMs > 9000);
  const alphas = [];
  const l2 = createFixedLoop({ step: () => {}, render: a => alphas.push(a), stepMs: 10 });
  l2.tick(0); l2.tick(15); l2.tick(15);
  assert.deepEqual(alphas.map(a => Math.round(a*100)/100), [0, .5, .5]);
  l2.resetClock(); assert.equal(l2.tick(5000), 0);           // dopo la pausa riparte senza recuperare
  assert.throws(() => createFixedLoop({}), TypeError);
});

test('numeri casuali: stesso seme stessa sequenza; stato salvato e ripreso; limiti rispettati', () => {
  const a = createRng(42), b = createRng(42);
  const sa = Array.from({ length: 5 }, a.next), sb = Array.from({ length: 5 }, b.next);
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, Array.from({ length: 5 }, createRng(43).next));
  const r = createRng(7); r.next(); const saved = r.state; const x = r.next(); r.state = saved; assert.equal(r.next(), x);
  const ints = Array.from({ length: 2000 }, () => r.int(1, 6));
  assert.ok(ints.every(v => v >= 1 && v <= 6) && new Set(ints).size === 6);
  assert.equal(seedFrom('partita-1'), seedFrom('partita-1'));
  assert.notEqual(seedFrom('partita-1'), seedFrom('partita-2'));
});

test('punteggio: tennis tavolo a 11 con 2 di scarto, servizio ogni 2 punti e ai vantaggi ogni punto', () => {
  const m = createPointsMatch({ target: 11, winBy: 2, serveEvery: 2, deuceServeEvery: 1 });
  const servers = [];
  const play = side => { servers.push(m.state.server); return m.point(side); };
  for (let i = 0; i < 10; i++){ play(0); play(1); }          // 10-10
  assert.deepEqual(m.state.points, [10, 10]);
  assert.equal(m.state.deuce, true);
  assert.deepEqual(servers.slice(0, 6), ['p1', 'p1', 'cpu', 'cpu', 'p1', 'p1']);
  const s1 = m.state.server; play(0); const s2 = m.state.server; play(1); const s3 = m.state.server;
  assert.notEqual(s1, s2); assert.notEqual(s2, s3);          // ai vantaggi il servizio cambia a ogni punto
  play(0); const end = play(0);
  assert.deepEqual(end.points, [13, 11]);
  assert.equal(end.over, true); assert.equal(end.winner, 'p1');
});

test('punteggio: al meglio di 3 game, chi serve per primo si alterna; a partita finita i punti non contano più', () => {
  const m = createPointsMatch({ games: 3, target: 11 });
  for (let i = 0; i < 11; i++) m.point(1);
  assert.deepEqual(m.state.games, [0, 1]);
  assert.equal(m.state.server, 'cpu');                       // il secondo game lo apre l'altro
  for (let i = 0; i < 11; i++) m.point(1);
  assert.equal(m.state.winner, 'cpu');
  assert.deepEqual(m.point(0).games, [0, 2]);
});
