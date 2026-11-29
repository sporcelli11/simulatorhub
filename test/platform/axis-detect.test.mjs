// Prove della rilevazione di ordine degli assi e segno (packages/platform/src/axis-detect.js, MS-A-01).
// Sintetici realistici (rumore, arrotondamento a 0,1 come i browser, 60 Hz con tremolio) per i 4 casi ordine × segno,
// e campioni VERI del 28/10: sui colpi veloci il rilevatore non deve mai decidere l'ordine sbagliato.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAxisDetector } from '../../packages/platform/src/axis-detect.js';
import { deviceToGyro, unit } from '../../packages/platform/src/motion-frames.js';
import { WINDOWS_2810 } from '../fixtures/campioni-reali-2026-10-28.mjs';
import { simulate, rng, gauss } from '../helpers/sim.mjs';

const r1 = x => Math.round(x*10)/10;
// campioni grezzi del browser da quelli del dispositivo: ordine del giroscopio e segno dell'accelerazione «sbagliati» apposta
function toBrowser(frames, { order, sign, seed = 3, betaOf = null }){
  const r = rng(seed);
  return frames.map(f => ({
    t: f.t,
    rot: deviceToGyro(f.gyro.map(x => x + 0.8*gauss(r)), order).map(r1),
    acc: f.accel.map(x => r1(sign*(x + 0.05*gauss(r)))),
    accG: f.accelG.map(x => r1(sign*(x + 0.05*gauss(r)))),
    beta: betaOf ? betaOf(f) : undefined,
  }));
}
// 0,7 s fermo in posa neutra (dritto, schermo verso chi gioca), poi 2,5 s di rotazione lenta su più assi
const session = () => simulate({ durationMs: 3200, gravity0: unit([.05, .98, .15]), jitterMs: 2, seed: 9,
  omega: t => (t < 700 ? [0, 0, 0] : [90*Math.sin(t/260), 70*Math.cos(t/330), 60*Math.sin(t/410)]) });
// beta come lo darebbe deviceorientation: angolo di inclinazione avanti-indietro (alto del telefono rispetto all'orizzonte)
const betaOf = f => Math.atan2(f.accelG[1], f.accelG[2])*180/Math.PI;

for (const order of ['xyz', 'zxy']) for (const sign of [1, -1]){
  test(`rileva ordine ${order} e segno ${sign > 0 ? '+' : '−'} da posa e rotazione lenta`, () => {
    const d = createAxisDetector();
    for (const s of toBrowser(session(), { order, sign })) d.feed(s);
    const r = d.result();
    assert.equal(r.order, order, JSON.stringify(r.scores));
    assert.equal(r.sign, sign);
    assert.equal(r.signFrom, 'posa');
    assert.equal(r.need, null);
  });
}

test('con beta di deviceorientation il segno si conferma; se posa e beta non concordano il segno resta indeciso', () => {
  const d = createAxisDetector();
  for (const s of toBrowser(session(), { order: 'xyz', sign: -1, betaOf })) d.feed(s);
  assert.equal(d.result().sign, -1);
  assert.equal(d.result().signFrom, 'posa+beta');
  const e = createAxisDetector();
  for (const s of toBrowser(session(), { order: 'xyz', sign: -1, betaOf: f => -betaOf(f) })) e.feed(s);
  assert.equal(e.result().sign, null);
  assert.equal(e.result().signConflict, true);
});

test('senza rotazione chiede di ruotare; senza posa ferma chiede la posa', () => {
  const still = simulate({ durationMs: 1500, gravity0: [0, 1, 0], seed: 2 });
  const d = createAxisDetector();
  for (const s of toBrowser(still, { order: 'xyz', sign: 1 })) d.feed(s);
  assert.deepEqual([d.result().order, d.result().sign, d.result().need], [null, 1, 'rotazione']);
  const moving = simulate({ durationMs: 2000, gravity0: [0, 1, 0], omega: t => [80*Math.sin(t/200), 60, 0] });
  const e = createAxisDetector();
  for (const s of toBrowser(moving, { order: 'xyz', sign: 1 })) e.feed(s);
  assert.equal(e.result().need, 'posa');
});

test('telefono steso in posa: il segno non si decide dalla posa (manca l\'alto lungo y)', () => {
  const flat = simulate({ durationMs: 1500, gravity0: [0, .1, 1], seed: 4 });
  const d = createAxisDetector();
  for (const s of toBrowser(flat, { order: 'xyz', sign: 1 })) d.feed(s);
  assert.equal(d.result().sign, null);
});

test('campioni VERI del 28/10 (colpi veloci): mai l\'ordine sbagliato, in nessuna finestra e con gli assi permutati', () => {
  for (const [name, rows] of Object.entries(WINDOWS_2810)){
    for (const order of ['xyz', 'zxy']){
      const d = createAxisDetector();
      for (const r of rows) d.feed({ t: r[0], rot: deviceToGyro(r.slice(1, 4), order), acc: r.slice(4, 7), accG: r.slice(7, 10) });
      const got = d.result().order;
      assert.ok(got === null || got === order, `${name}/${order}: deciso ${got} ${JSON.stringify(d.result().scores)}`);
    }
  }
});
