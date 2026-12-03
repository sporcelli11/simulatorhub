// Pickleball · dal gesto al colpo: scelta del colpo, bersagli, servizio, pallonetto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, launch, predict, createBall, judgeServe } from '../../apps/screen/src/sports/pickleball/sim/physics.js';
import {
  SHOT, WINDOW, windowFor, shotKind, shotFromSwing, serveFromSwing, liftFromPitch, dirOfX, SHOT_TEXT, DIR_TEXT,
} from '../../apps/screen/src/sports/pickleball/input/swing.js';

const land = (from, s) => predict(createBall({ ...from, ...launch(from, s.target, s.flightS, s.clearM) }));

test('finestre: più strette al crescere del livello', () => {
  const f = windowFor('facile'), n = windowFor('normale'), d = windowFor('difficile');
  assert.ok(f.dirS > n.dirS && n.dirS > d.dirS);
  assert.ok(f.earlyS > n.earlyS && n.earlyS > d.earlyS);
  assert.ok(f.lateS > n.lateS && n.lateS > d.lateS);
  assert.deepEqual(windowFor('boh'), f);
  assert.ok(WINDOW.anticipationS > WINDOW.keyAnticipationS);
});

test('scelta del colpo: piano = corta, deciso = teso, dal basso verso l\'alto = pallonetto', () => {
  assert.equal(shotKind({ power: .01 }), 'net');
  assert.equal(shotKind({ power: .1 }), 'dink');
  assert.equal(shotKind({ power: SHOT.dinkBelow - .01, lift: true }), 'dink', 'il colpo piano resta una palla corta');
  assert.equal(shotKind({ power: .5 }), 'drive');
  assert.equal(shotKind({ power: .5, lift: true }), 'lob');
  assert.equal(shotKind({ power: 1 }), 'drive');
});

test('palla corta: cade nella cucina dell\'avversario, da fondo campo e da rete', () => {
  for (const from of [{ x: 0, y: -6.9, z: .5 }, { x: 1, y: -2.6, z: .4 }]) for (const power of [.03, .1, .2, .29]) for (const aim of [-1, 0, 1]){
    const s = shotFromSwing({ aim, power, from });
    assert.equal(s.kind, 'dink');
    const p = land(from, s);
    assert.ok(!p.net && p.bounce.side === 1 && p.bounce.in && p.bounce.kitchen, `forza ${power}, mira ${aim}: ${p.bounce.x.toFixed(2)}, ${p.bounce.y.toFixed(2)}`);
  }
});

test('colpo teso: più forte = più profondo e più veloce, sempre dentro fino al limite', () => {
  const from = { x: 0, y: -6.9, z: .6 };
  let prevY = 0, prevT = 9;
  for (const power of [.3, .45, .6, .75, .9, .97]){
    const s = shotFromSwing({ aim: .5, power, from }), p = land(from, s);
    assert.equal(s.kind, 'drive');
    assert.ok(!p.net && p.bounce.in && p.bounce.side === 1 && !p.bounce.kitchen);
    assert.ok(p.bounce.y > prevY, 'più profondo'); assert.ok(s.flightS/Math.hypot(s.target.x, s.target.y + 6.9) < prevT, 'più veloce');
    prevY = p.bounce.y; prevT = s.flightS/Math.hypot(s.target.x, s.target.y + 6.9);
  }
  assert.ok(prevY > 5.8 && prevY <= COURT.halfL);
  const long = shotFromSwing({ aim: 0, power: 1, from });
  assert.equal(long.kind, 'long'); assert.equal(long.shot, 'drive'); assert.ok(land(from, long).bounce.y > COURT.halfL + .2);
});

test('direzione: la mira piena resta dentro, il colpo fuori tempo esce di lato', () => {
  const from = { x: 0, y: -6.9, z: .6 };
  const l = shotFromSwing({ aim: -1, power: .6, from }), r = shotFromSwing({ aim: 1, power: .6, from }), c = shotFromSwing({ aim: 0, power: .6, from });
  assert.equal(l.target.x, -SHOT.maxX); assert.equal(r.target.x, SHOT.maxX); assert.equal(c.target.x, 0);
  assert.ok(SHOT.maxX < COURT.halfW && land(from, r).bounce.in);
  const pushed = shotFromSwing({ aim: 1, push: 1.4, power: .6, from });
  assert.ok(pushed.target.x > COURT.halfW && !land(from, pushed).bounce.in);
  assert.equal(dirOfX(-2), -1); assert.equal(dirOfX(.2), 0); assert.equal(dirOfX(1.5), 1);
  assert.ok(DIR_TEXT[-1] && DIR_TEXT[0] && DIR_TEXT[1]);
});

test('pallonetto: alto e profondo, esce se troppo forte', () => {
  const from = { x: 0, y: -3, z: .7 };
  const s = shotFromSwing({ aim: 0, power: .6, lift: true, from }), p = land(from, s);
  assert.equal(s.kind, 'lob');
  assert.ok(p.bounce.in && p.bounce.y > 4.8 && p.clearance > 1.2, `margine sulla rete ${p.clearance}`);
  const drive = land(from, shotFromSwing({ aim: 0, power: .6, from }));
  assert.ok(p.tBounce > drive.tBounce + .4, 'resta in aria molto più di un colpo teso');
  assert.equal(shotFromSwing({ aim: 0, power: .95, lift: true, from }).kind, 'long');
});

test('troppo piano: la palla non passa la rete', () => {
  const s = shotFromSwing({ aim: 0, power: .01 });
  assert.equal(s.kind, 'net');
});

test('al volo: più veloce del colpo dopo il rimbalzo', () => {
  const from = { x: 0, y: -2.5, z: 1.1 };
  const a = shotFromSwing({ power: .7, from }), b = shotFromSwing({ power: .7, volley: true, from });
  assert.ok(b.flightS < a.flightS); assert.deepEqual(a.target, b.target);
});

test('servizio: con qualunque tempo e forza cade nel quadrato in diagonale', () => {
  for (const serveFrom of [1, -1]){
    const boxSign = -serveFrom, from = { x: serveFrom*1.5, y: -COURT.halfL - .3, z: .4 };
    for (const aim of [-1, -.5, 0, .5, 1]) for (const power of [0, .2, .5, .8, 1]){
      const s = serveFromSwing({ aim, power, boxSign, from }), p = land(from, s);
      assert.ok(!p.net, 'non in rete');
      assert.equal(judgeServe(p.bounce.x, p.bounce.y, 0, serveFrom), 'ok', `mira ${aim}, forza ${power}: ${p.bounce.x.toFixed(2)}, ${p.bounce.y.toFixed(2)}`);
    }
  }
  const soft = serveFromSwing({ power: .1 }), hard = serveFromSwing({ power: .9 });
  assert.ok(hard.target.y > soft.target.y);
});

test('pallonetto dal telefono: di quanto è salita la punta prima del picco', () => {
  const up = [], flat = [], down = [];
  for (let t = 0; t <= 600; t += 16){
    const k = Math.max(0, Math.min(1, (t - 300)/200));
    up.push({ t, pitch: (-20 + 60*k)*Math.PI/180 }); flat.push({ t, pitch: .1 }); down.push({ t, pitch: (30 - 50*k)*Math.PI/180 });
  }
  assert.ok(liftFromPitch(up, 500) >= SHOT.liftDeg, `salita ${liftFromPitch(up, 500)}`);
  assert.ok(Math.abs(liftFromPitch(flat, 500)) < 1);
  assert.ok(liftFromPitch(down, 500) < -20);
  assert.ok(liftFromPitch(up, 250) < 10, 'prima del gesto non c\'è salita');
  assert.equal(liftFromPitch([], 500), 0); assert.equal(liftFromPitch(up, NaN), 0);
});

test('parole dei colpi', () => {
  for (const k of ['drive', 'dink', 'lob', 'serve', 'volley']) assert.ok(SHOT_TEXT[k]);
});
