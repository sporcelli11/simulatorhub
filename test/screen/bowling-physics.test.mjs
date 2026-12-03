// Bowling · fisica: determinismo, tiri plausibili, canale, simmetria, spazzola tra primo e secondo tiro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLaneSim, simulateThrow, predictPath, PIN_SPOTS, LANE } from '../../apps/screen/src/sports/bowling/sim/physics.js';

const MIRROR = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };
const mirror = ids => ids.map(i => MIRROR[i]).sort((a, b) => a - b);

test('rastrelliera: triangolo regolare, birillo 1 a 18,29 m', () => {
  assert.equal(PIN_SPOTS.length, 10);
  assert.deepEqual([PIN_SPOTS[0].x, PIN_SPOTS[0].y], [0, 18.29]);
  const d = (a, b) => Math.hypot(PIN_SPOTS[a].x - PIN_SPOTS[b].x, PIN_SPOTS[a].y - PIN_SPOTS[b].y);
  for (const [a, b] of [[0, 1], [0, 2], [1, 2], [3, 4], [6, 7], [5, 9]]) assert.ok(Math.abs(d(a, b) - .3048) < .001);
  assert.ok(PIN_SPOTS[9].x < LANE.halfWidth);
});

test('stesso seme e stesso tiro: stesso esito, passo per passo', () => {
  const thr = { x: .06, speed: 7.2, hook: -.3 };
  const a = simulateThrow(thr, { seed: 42 }), b = simulateThrow(thr, { seed: 42 });
  assert.deepEqual(a, b);
  const s1 = createLaneSim({ seed: 9 }), s2 = createLaneSim({ seed: 9 });
  s1.release(thr); s2.release(thr);
  while (s1.phase === 'rolling'){ s1.step(); s2.step(); }
  assert.deepEqual(JSON.parse(JSON.stringify(s1.pins)), JSON.parse(JSON.stringify(s2.pins)));
  assert.deepEqual(s1.ball, s2.ball);
});

test('una partita intera rigiocata con lo stesso seme è identica', () => {
  const play = () => {
    const sim = createLaneSim({ seed: 2026 }), out = [];
    const throws = [{ x: .05, speed: 7 }, { x: -.2, speed: 6, hook: .4 }, { x: 0, speed: 9 }, { x: .3, speed: 5, hook: -1 }, { x: -.05, speed: 8 }, { x: .1, speed: 7 }];
    for (let i = 0; i < throws.length; i++){
      if (i % 2 === 0) sim.rack(); else sim.clearFallen();
      sim.release(throws[i]);
      while (sim.phase === 'rolling') sim.step();
      out.push(sim.result());
    }
    return out;
  };
  assert.deepEqual(play(), play());
});

test('palla centrale dritta a velocità media: almeno 6 birilli, con ogni seme provato', () => {
  for (let seed = 1; seed <= 40; seed++){
    const r = simulateThrow({ x: 0, speed: 7, hook: 0 }, { seed });
    assert.ok(r.knocked.length >= 6 && r.knocked.length <= 10, `seme ${seed}: ${r.knocked.length}`);
    assert.ok(r.knocked.includes(1));
    assert.equal(r.gutter, false);
    assert.ok(r.time < 12);
  }
});

test('nel pocket con un po\' di effetto si fa spesso strike; lo strike esiste', () => {
  let strikes = 0, sum = 0;
  for (let seed = 1; seed <= 40; seed++){
    const r = simulateThrow({ x: .15, speed: 7, hook: -.5 }, { seed });
    sum += r.knocked.length; if (r.knocked.length === 10) strikes++;
  }
  assert.ok(sum/40 >= 8.5, `media ${sum/40}`);
  assert.ok(strikes >= 12, `strike ${strikes}/40`);
});

test('palla nel canale: zero birilli', () => {
  for (const thr of [{ x: .5, speed: 6, hook: 1 }, { x: -.5, speed: 6, hook: -1 }, { x: .3, speed: 4.5, hook: 1 }]){
    const r = simulateThrow(thr, { seed: 3 });
    assert.equal(r.knocked.length, 0, JSON.stringify(thr)); assert.equal(r.gutter, true); assert.equal(r.standing.length, 10);
  }
});

test('ai lati cadono pochi birilli: il risultato dipende dalla mira', () => {
  const avg = x => { let s = 0; for (let seed = 1; seed <= 20; seed++) s += simulateThrow({ x, speed: 7, hook: 0 }, { seed }).knocked.length; return s/20; };
  assert.ok(avg(.5) <= 3); assert.ok(avg(.05) > avg(.35)); assert.ok(avg(.35) > avg(.5));
});

test('tiri speculari: birilli speculari (posa senza scarti)', () => {
  for (const thr of [{ x: .05, speed: 7, hook: 0 }, { x: .2, speed: 6, hook: -.5 }, { x: .4, speed: 8, hook: 0 }, { x: .12, speed: 5.5, hook: -.25 }, { x: .3, speed: 9, hook: -1 }]){
    const a = simulateThrow(thr, { seed: 1, jitter: 0 }), b = simulateThrow({ ...thr, x: -thr.x, hook: -thr.hook }, { seed: 1, jitter: 0 });
    assert.equal(a.knocked.length, b.knocked.length, JSON.stringify(thr));
    assert.deepEqual(mirror(a.knocked), [...b.knocked].sort((p, q) => p - q), JSON.stringify(thr));
  }
});

test('effetto: positivo curva a destra, negativo a sinistra; la palla lenta curva di più', () => {
  const end = thr => predictPath(thr, 1).at(-1)[0];
  assert.equal(end({ x: 0, speed: 7, hook: 0 }), 0);
  assert.ok(end({ x: 0, speed: 7, hook: .5 }) > .1); assert.ok(end({ x: 0, speed: 7, hook: -.5 }) < -.1);
  assert.ok(Math.abs(end({ x: 0, speed: 5.5, hook: -.5 })) > Math.abs(end({ x: 0, speed: 9, hook: -.5 })));
  const p = predictPath({ x: .1, speed: 7, hook: -1 }, 1);
  assert.ok(p.slice(0, 8).every(q => q[0] === .1), 'prima scivola dritta');
});

test('secondo tiro: la spazzola toglie i caduti, i birilli in piedi restano e si può chiudere', () => {
  const sim = createLaneSim({ seed: 5 });
  sim.release({ x: .4, speed: 7, hook: 0 });
  while (sim.phase === 'rolling') sim.step();
  const first = sim.result();
  assert.ok(first.knocked.length > 0 && first.standing.length > 0);
  const where = sim.pins.filter(p => !p.down).map(p => [p.id, p.x, p.y]);
  sim.clearFallen();
  assert.deepEqual(sim.pins.filter(p => !p.down).map(p => [p.id, p.x, p.y]), where);
  assert.equal(sim.release({ x: -.12, speed: 7, hook: 0 }), true);
  assert.equal(sim.release({ x: 0, speed: 7 }), false, 'un tiro alla volta');
  while (sim.phase === 'rolling') sim.step();
  const second = sim.result();
  assert.ok(second.knocked.every(id => first.standing.includes(id)), 'contano solo i birilli che erano in piedi');
  assert.equal(second.standing.length, first.standing.length - second.knocked.length);
  sim.rack();
  assert.equal(sim.standing().length, 10);
});

test('ogni tiro finisce: nessuna simulazione infinita', () => {
  for (let seed = 1; seed <= 12; seed++) for (const x of [-.44, -.2, 0, .2, .44]) for (const speed of [4.5, 9.5]){
    const r = simulateThrow({ x, speed, hook: (seed % 5 - 2)/2 }, { seed });
    assert.ok(r.time <= 16.01 && r.steps < 240*17, `seme ${seed} x ${x} v ${speed}: ${r.time}`);
  }
});
