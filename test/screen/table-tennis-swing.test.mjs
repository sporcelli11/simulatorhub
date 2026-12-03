// Tennis tavolo · dal gesto al colpo: tempo → direzione, picco → forza, rotazione del polso → effetto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WINDOW, SWING, SHOT, judgeTiming, strengthFromPeak, spinFromTwist, shotFromSwing, strengthKind, createSwingInput } from '../../apps/screen/src/sports/table-tennis/input/swing.js';
import { TABLE, createBall, nextEvent, solveShot } from '../../apps/screen/src/sports/table-tennis/sim/physics.js';

test('finestra: ±180 ms al livello più facile, più stretta salendo', () => {
  assert.equal(WINDOW.halfMs.facile, 180);
  assert.ok(WINDOW.halfMs.facile > WINDOW.halfMs.normale && WINDOW.halfMs.normale > WINDOW.halfMs.difficile);
  assert.ok(WINDOW.halfMs.difficile >= 100);
});

test('in anticipo a sinistra, a tempo al centro, in ritardo a destra', () => {
  const early = judgeTiming(-120), on = judgeTiming(10), late = judgeTiming(120);
  assert.deepEqual([early.hit, on.hit, late.hit], [true, true, true]);
  assert.deepEqual([early.dir, on.dir, late.dir], [-1, 0, 1]);
  assert.deepEqual([early.zone, on.zone, late.zone], ['early', 'center', 'late']);
  assert.ok(early.u < 0 && late.u > 0 && Math.abs(on.u) < .1);
  const xs = [early, on, late].map(j => shotFromSwing({ u: j.u, strength: .5 }).target.x);
  assert.ok(xs[0] < -.2, `in anticipo: x = ${xs[0]}`); assert.ok(Math.abs(xs[1]) < .05); assert.ok(xs[2] > .2);
  assert.equal(shotFromSwing({ u: -1 }).target.x, -SHOT.maxX); assert.equal(shotFromSwing({ u: 1 }).target.x, SHOT.maxX);
  assert.ok(SHOT.maxX < TABLE.halfW - .1, 'anche ai bordi della finestra la pallina resta in campo');
  // la direzione è continua: più tardi, più a destra
  let prev = -Infinity;
  for (let dt = -180; dt <= 180; dt += 15){ const x = shotFromSwing({ u: judgeTiming(dt).u }).target.x; assert.ok(x > prev); prev = x; }
});

test('fuori dalla finestra è un colpo a vuoto, con il verso dell\'errore', () => {
  assert.deepEqual([judgeTiming(-180).hit, judgeTiming(180).hit], [true, true]);
  const e = judgeTiming(-181), l = judgeTiming(260);
  assert.equal(e.hit, false); assert.equal(e.early, true);
  assert.equal(l.hit, false); assert.equal(l.early, false);
  assert.equal(judgeTiming(140, WINDOW.halfMs.difficile).hit, false, 'a Difficile la finestra è più stretta');
  assert.equal(judgeTiming(140, WINDOW.halfMs.facile).hit, true);
  assert.equal(judgeTiming(NaN).hit, false);
});

test('forza: crescente con il picco e limitata', () => {
  let prev = -1;
  for (let d = 0; d <= 2000; d += 25){ const s = strengthFromPeak(d); assert.ok(s >= prev && s >= 0 && s <= 1); prev = s; }
  assert.equal(strengthFromPeak(SWING.minDps), 0); assert.equal(strengthFromPeak(50), 0);
  assert.equal(strengthFromPeak(SWING.maxDps), 1); assert.equal(strengthFromPeak(9000), 1);
  assert.ok(strengthFromPeak(800) > strengthFromPeak(500));
  assert.equal(strengthFromPeak(NaN), 0);
});

test('forza → profondità e velocità: piano corta, medio in campo, troppo forte lunga', () => {
  assert.deepEqual([strengthKind(.02), strengthKind(.5), strengthKind(.97)], ['soft', 'ok', 'hard']);
  assert.ok(shotFromSwing({ strength: .02 }).target.y < 0, 'troppo piano: bersaglio prima della rete');
  assert.ok(shotFromSwing({ strength: .97 }).target.y > TABLE.halfL, 'troppo forte: bersaglio oltre il fondo');
  let prevY = 0, prevT = Infinity;
  for (let s = SWING.softBelow; s <= SWING.longAbove - 1e-9; s += .02){
    const sh = shotFromSwing({ strength: s });
    assert.ok(sh.target.y >= prevY && sh.target.y > .3 && sh.target.y < TABLE.halfL - .15, `forza ${s}: y = ${sh.target.y}`);
    assert.ok(sh.flightS <= prevT);
    prevY = sh.target.y; prevT = sh.flightS;
  }
  // tolleranze larghe: dal picco di 320 °/s a quello di 1140 °/s il colpo è buono
  assert.equal(strengthKind(strengthFromPeak(320)), 'ok'); assert.equal(strengthKind(strengthFromPeak(1140)), 'ok');
  assert.equal(strengthKind(strengthFromPeak(240)), 'soft'); assert.equal(strengthKind(strengthFromPeak(1240)), 'hard');
});

test('dal gesto alla fisica: i colpi buoni rimbalzano di là per ogni tempo e forza, quelli estremi no', () => {
  const contacts = [{ x: 0, y: -1.9, z: .45 }, { x: -.5, y: -1.5, z: .3 }, { x: .4, y: -2.2, z: .25 }, { x: 0, y: -1.52, z: .58 }];
  const fate = (c, sw) => { const sh = shotFromSwing(sw); return nextEvent(createBall({ ...c, ...solveShot(c, sh.target, sh.flightS, sh.spin), spin: sh.spin })).ev; };
  for (const c of contacts) for (const u of [-1, -.4, 0, .4, 1]) for (const strength of [.1, .3, .5, .7, .88]) for (const spin of [-.6, 0, .6]){
    const ev = fate(c, { u, strength, spin });
    assert.equal(ev.type, 'bounce', `contatto ${JSON.stringify(c)} u ${u} forza ${strength}: ${ev.type}`);
    assert.equal(ev.side, 1);
    assert.equal(Math.sign(Math.round(ev.x*100)) || 0, Math.sign(u), 'il lato segue il tempo');
  }
  for (const c of contacts){
    const soft = fate(c, { u: 0, strength: .02 }), hard = fate(c, { u: 0, strength: .98 });
    assert.ok(soft.type === 'net' || (soft.type === 'bounce' && soft.side === 0), `troppo piano: ${soft.type}`);
    assert.equal(hard.type, 'out'); assert.ok(hard.y > TABLE.halfL, 'troppo forte: lunga');
  }
});

test('effetto dal polso: zona morta, segno, limite; mai necessario', () => {
  assert.equal(spinFromTwist(0), 0); assert.equal(spinFromTwist(20), 0); assert.equal(spinFromTwist(-20), 0);
  assert.ok(spinFromTwist(50) > 0 && spinFromTwist(-50) < 0);
  assert.equal(spinFromTwist(50), -spinFromTwist(-50));
  assert.equal(spinFromTwist(300), SWING.maxSpin); assert.equal(spinFromTwist(-300), -SWING.maxSpin);
  assert.ok(SWING.maxSpin <= .6);
  assert.equal(shotFromSwing({ spin: 5 }).spin, SWING.maxSpin);
});

test('la rotazione si integra attorno all\'asse lungo nei 200 ms prima del picco', () => {
  const run = gy => { const i = createSwingInput(); for (let t = 400; t <= 1000; t += 1000/60) i.feed({ t, gyro: [400, gy, 0] }); return i.read({ t: 1000, data: { peakDps: 740 } }); };
  const a = run(300), b = run(-300), c = run(0);
  assert.ok(a.twistDeg > 52 && a.twistDeg < 64, `200 ms a 300 °/s ≈ 60°, letto ${a.twistDeg}`);
  assert.ok(Math.abs(a.twistDeg + b.twistDeg) < 1e-9);
  assert.ok(a.spin > 0 && b.spin < 0); assert.equal(c.spin, 0);
  assert.equal(a.strength, strengthFromPeak(740)); assert.equal(a.peakDps, 740);
  const i = createSwingInput();
  assert.equal(i.read({ t: 10, data: {} }), null, 'senza picco non c\'è colpo');
  assert.equal(i.read({ t: 10, data: { peakDps: 500 } }).spin, 0, 'senza campioni niente effetto');
  i.feed(null); i.feed({ t: NaN, gyro: [0, 0, 0] }); i.feed({ t: 5 });
  assert.equal(i.twist(100), 0);
});
