// Bowling · dal telefono al tiro: velocità dal picco, effetto dalla rotazione del polso, mira dal rollio, armamento.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THROW, speedFromPeak, hookFromTwist, aimFromRoll, createThrowInput } from '../../apps/screen/src/sports/bowling/input/throw.js';

const peak = (dps, t = 1000) => ({ kind: 'angular-peak', phase: 'peak', t, confidence: .8, reasons: [], data: { peakDps: dps, angleDeg: 80, durMs: 300 } });
// swing sintetico: campioni a 60 Hz fino a t, con rotazione costante gy (°/s) attorno all'asse lungo; cima in alto o in basso
function swing(inp, { gy = 0, until = 1000, top = 1, aiming = false } = {}){
  for (let t = until - 600; t <= until; t += 1000/60) inp.feed({ t, seq: 0, gyro: [300, gy, 0], accel: null, accelG: [0, 9.81*top, 0], quality: 1 }, aiming);
}
const still = (t, rollDeg) => ({ t, gyro: [0, 0, 0], accel: null, accelG: [-9.81*Math.sin(rollDeg*Math.PI/180), 9.81*Math.cos(rollDeg*Math.PI/180), 0], quality: 1 });

test('velocità: crescente con il picco e limitata', () => {
  let prev = -Infinity;
  for (let d = 100; d <= 1400; d += 25){ const v = speedFromPeak(d); assert.ok(v >= prev); prev = v; }
  assert.equal(speedFromPeak(230), THROW.minSpeed); assert.equal(speedFromPeak(50), THROW.minSpeed);
  assert.equal(speedFromPeak(900), THROW.maxSpeed); assert.equal(speedFromPeak(5000), THROW.maxSpeed);
  assert.ok(speedFromPeak(600) > speedFromPeak(400));
  assert.equal(speedFromPeak(NaN), THROW.minSpeed);
});

test('effetto: zona morta, segno della rotazione, limite', () => {
  assert.equal(hookFromTwist(0), 0); assert.equal(hookFromTwist(10), 0); assert.equal(hookFromTwist(-10), 0);
  assert.ok(hookFromTwist(40) > 0); assert.ok(hookFromTwist(-40) < 0);
  assert.equal(hookFromTwist(40), -hookFromTwist(-40));
  assert.equal(hookFromTwist(200), 1); assert.equal(hookFromTwist(-200), -1);
  assert.ok(hookFromTwist(60) > hookFromTwist(30));
});

test('il segno dell\'effetto segue il segno della rotazione attorno a y integrata prima del picco', () => {
  const run = (gy, top = 1) => { const i = createThrowInput(); swing(i, { gy, top }); i.arm(); return i.release(peak(500)); };
  const ccw = run(200), cw = run(-200), none = run(0);
  assert.ok(ccw.twistDeg > 50 && ccw.twistDeg < 70, `300 ms a 200 °/s ≈ 60°, letto ${ccw.twistDeg}`);
  assert.ok(Math.abs(cw.twistDeg + ccw.twistDeg) < 1e-9);
  assert.equal(Math.sign(ccw.hook), -Math.sign(cw.hook));
  assert.ok(ccw.hook < 0, 'cima in alto, rotazione positiva (antioraria vista dall\'alto) → la palla curva a sinistra');
  assert.ok(cw.hook > 0);
  assert.equal(none.hook, 0);
  // telefono con la cima in basso: la stessa rotazione del polso ha segno opposto attorno a y
  assert.ok(run(200, -1).hook > 0); assert.ok(run(-200, -1).hook < 0);
});

test('nessun tiro se il gioco non è armato; un solo tiro per armamento', () => {
  const i = createThrowInput(); swing(i, {});
  assert.equal(i.release(peak(500)), null, 'non armato');
  i.arm();
  assert.equal(i.release({ ...peak(500), phase: 'cancel' }), null);
  assert.equal(i.release({ ...peak(500), kind: 'still' }), null);
  assert.equal(i.release(peak(120)), null, 'sotto il picco minimo');
  assert.equal(i.armed, true);
  const r = i.release(peak(500));
  assert.ok(r && r.speed > THROW.minSpeed && r.speed < THROW.maxSpeed);
  assert.equal(r.kmh, Math.round(r.speed*3.6));
  assert.equal(i.armed, false);
  assert.equal(i.release(peak(700)), null, 'secondo picco dello stesso gesto: ignorato');
});

test('mira: il rollio a telefono calmo sposta la partenza; lo swing e il telefono capovolto no', () => {
  assert.equal(aimFromRoll(0), 0); assert.equal(aimFromRoll(2), 0);
  assert.ok(aimFromRoll(15) > 0 && aimFromRoll(-15) < 0);
  assert.equal(aimFromRoll(80), THROW.aimMaxX); assert.equal(aimFromRoll(-80), -THROW.aimMaxX);
  const i = createThrowInput(); i.arm();
  let t = 0;
  for (let k = 0; k < 120; k++) i.feed(still(t += 16, 20));
  assert.ok(i.aim > .2, `inclinato a destra: ${i.aim}`);
  const held = i.aim;
  for (let k = 0; k < 60; k++) i.feed({ ...still(t += 16, -40), gyro: [400, 0, 0] });        // swing: non si mira
  assert.equal(i.aim, held);
  for (let k = 0; k < 60; k++) i.feed(still(t += 16, 170));                                    // capovolto
  assert.equal(i.aim, held);
  for (let k = 0; k < 60; k++) i.feed({ t: t += 16, gyro: [0, 0, 0], accelG: [0, 0, 9.81] });  // steso: rollio non definito
  assert.equal(i.aim, held);
  for (let k = 0; k < 200; k++) i.feed(still(t += 16, -25));
  assert.ok(i.aim < -.25);
  const j = createThrowInput();                                                               // non armato e non in mira: fermo
  for (let k = 0; k < 60; k++) j.feed(still(k*16 + 16, 25));
  assert.equal(j.aim, 0);
});

test('buchi nei campioni: nessuna rotazione inventata', () => {
  const i = createThrowInput();
  i.feed({ t: 100, gyro: [0, 900, 0], accelG: [0, 9.81, 0] });
  i.feed({ t: 900, gyro: [0, 900, 0], accelG: [0, 9.81, 0] });
  i.arm();
  assert.equal(i.release(peak(500, 900)).hook, 0);
});
