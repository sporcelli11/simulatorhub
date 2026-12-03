// Pickleball · campo e palla: misure, linee, rete, rimbalzo, volo previsto e colpo risolto.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COURT, STEP_S, AIR, netHeightAt, inCourt, inKitchen, sideOfY, signOf, serveSideOf, serveBoxSign, judgeServe,
  createBall, stepBall, predict, solveShot, launch, launchIntoNet,
} from '../../apps/screen/src/sports/pickleball/sim/physics.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} atteso ${b} ± ${tol}, trovato ${a}`);

test('campo: misure ufficiali', () => {
  near(COURT.halfL*2, 13.41, .01, 'lunghezza');
  near(COURT.halfW*2, 6.10, .01, 'larghezza');
  near(COURT.kitchen, 2.13, .01, 'cucina');
  near(netHeightAt(0), .86, .01, 'rete al centro');
  near(netHeightAt(COURT.halfW), .91, .01, 'rete ai pali');
  assert.ok(netHeightAt(1.5) > netHeightAt(0) && netHeightAt(1.5) < netHeightAt(3));
  assert.equal(netHeightAt(-2), netHeightAt(2));
});

test('campo: la linea è buona, oltre è fuori; la linea della cucina è cucina', () => {
  assert.ok(inCourt(COURT.halfW, COURT.halfL));
  assert.ok(inCourt(-COURT.halfW - .02, -COURT.halfL - .02));
  assert.ok(!inCourt(COURT.halfW + .1, 0));
  assert.ok(!inCourt(0, COURT.halfL + .1));
  assert.ok(inKitchen(COURT.kitchen) && inKitchen(-COURT.kitchen) && inKitchen(.5));
  assert.ok(!inKitchen(COURT.kitchen + .1) && !inKitchen(-3));
  assert.equal(sideOfY(-1), 0); assert.equal(sideOfY(1), 1);
  assert.equal(signOf(0), -1); assert.equal(signOf(1), 1);
});

test('servizio: da destra con punteggio pari, in diagonale', () => {
  assert.equal(serveSideOf(0), 1); assert.equal(serveSideOf(3), -1); assert.equal(serveSideOf(10), 1);
  // chi gioca serve da destra (x > 0): il quadrato buono è in x < 0; da sinistra: x > 0
  assert.equal(serveBoxSign(0, 1), -1); assert.equal(serveBoxSign(0, -1), 1);
  // l'avversario guarda dall'altra parte: la sua destra è x < 0, il quadrato buono è in x > 0
  assert.equal(serveBoxSign(1, 1), 1); assert.equal(serveBoxSign(1, -1), -1);
});

test('servizio: giudizio del rimbalzo', () => {
  assert.equal(judgeServe(-1.5, 4.5, 0, 1), 'ok');
  assert.equal(judgeServe(0, 4.5, 0, 1), 'ok', 'l\'asse è buono');
  assert.equal(judgeServe(-1.5, COURT.halfL, 0, 1), 'ok', 'il fondo è buono');
  assert.equal(judgeServe(-COURT.halfW, 4.5, 0, 1), 'ok', 'il lato è buono');
  assert.equal(judgeServe(-1.5, COURT.kitchen, 0, 1), 'kitchen', 'la linea della cucina è corta');
  assert.equal(judgeServe(-1.5, 1, 0, 1), 'kitchen');
  assert.equal(judgeServe(-1.5, COURT.halfL + .2, 0, 1), 'long');
  assert.equal(judgeServe(-COURT.halfW - .2, 4.5, 0, 1), 'wide');
  assert.equal(judgeServe(1.5, 4.5, 0, 1), 'box', 'quadrato sbagliato');
  // servizio dell'avversario verso chi gioca (y < 0)
  assert.equal(judgeServe(1.5, -4.5, 1, 1), 'ok');
  assert.equal(judgeServe(-1.5, -4.5, 1, 1), 'box');
  assert.equal(judgeServe(1.5, -1, 1, 1), 'kitchen');
  assert.equal(judgeServe(1.5, -7, 1, 1), 'long');
});

test('palla: cade, rimbalza meno alta di prima e alla fine rotola senza altri eventi', () => {
  const b = createBall({ x: 1, y: -3, z: 1.2 });
  const tops = []; let bounces = 0, top = 0, afterRoll = 0;
  for (let i = 0; i < 240*8; i++){
    const wasRolling = b.rolling, ev = stepBall(b);
    if (wasRolling && ev) afterRoll++;
    if (ev?.type === 'bounce'){ if (bounces) tops.push(top); bounces++; top = 0; assert.equal(ev.side, 0); assert.ok(ev.in); }
    top = Math.max(top, b.z);
  }
  assert.ok(bounces >= 3 && bounces < 30, `rimbalzi ${bounces}`);
  assert.ok(tops[0] < 1.2*AIR.bounce*AIR.bounce + .05 && tops[0] > .3, `primo rimbalzo alto ${tops[0]}`);
  for (let i = 1; i < tops.length; i++) assert.ok(tops[i] < tops[i - 1]);
  assert.ok(b.rolling); assert.equal(afterRoll, 0);
  near(b.z, COURT.ballR, 1e-9);
});

test('palla: l\'aria la frena', () => {
  const b = createBall({ x: 0, y: -6, z: 1, vx: 0, vy: 14, vz: 3 });
  for (let i = 0; i < 120; i++) stepBall(b);
  assert.ok(b.vy < 12.6 && b.vy > 9, `velocità dopo mezzo secondo ${b.vy}`);
});

test('rete: la palla bassa si ferma, quella alta passa, fuori dai pali passa', () => {
  const low = createBall({ x: 0, y: -1, z: .5, vy: 8, vz: 0 }); let ev = null;
  for (let i = 0; i < 240 && !ev; i++) ev = stepBall(low);
  assert.equal(ev.type, 'net'); assert.ok(low.dead && low.y < 0 && Math.abs(low.vy) < 2);
  const high = createBall({ x: 0, y: -1, z: 1.3, vy: 8, vz: 1 }); ev = null;
  for (let i = 0; i < 480 && !ev; i++) ev = stepBall(high);
  assert.equal(ev.type, 'bounce'); assert.equal(ev.side, 1);
  const around = createBall({ x: 3.6, y: -1, z: .5, vy: 8, vz: 1 }); ev = null;
  for (let i = 0; i < 480 && !ev; i++) ev = stepBall(around);
  assert.equal(ev.type, 'bounce'); assert.ok(!ev.in);
  // al centro passa una palla che vicino al palo si ferma
  const mk = x => { const b = createBall({ x, y: -.2, z: .93, vy: 9, vz: 0 }); let e = null; for (let i = 0; i < 240 && !e; i++) e = stepBall(b); return e.type; };
  assert.equal(mk(0), 'bounce'); assert.equal(mk(3), 'net');
});

test('evento di rimbalzo: lato, dentro o fuori, cucina', () => {
  const drop = (x, y) => { const b = createBall({ x, y, z: .5 }); let e = null; for (let i = 0; i < 240 && !e; i++) e = stepBall(b); return e; };
  assert.deepEqual((({ side, in: i, kitchen }) => ({ side, i, kitchen }))(drop(1, 1)), { side: 1, i: true, kitchen: true });
  assert.deepEqual((({ side, in: i, kitchen }) => ({ side, i, kitchen }))(drop(-2, -5)), { side: 0, i: true, kitchen: false });
  assert.equal(drop(3.3, 4).in, false); assert.equal(drop(0, 6.9).in, false);
  assert.equal(drop(COURT.halfW, COURT.halfL).in, true, 'sulla linea è buona');
});

test('predict: coerente con la simulazione passo per passo', () => {
  const b0 = createBall({ x: -1, y: -6.5, z: .7, vx: 1.2, vy: 11, vz: 4.2 });
  const p = predict(b0), b = createBall({ ...b0 });
  let t = 0, first = null, second = null;
  for (let i = 0; i < 240*6 && second == null; i++){
    const ev = stepBall(b); t += STEP_S;
    if (ev?.type === 'bounce'){ if (first == null) first = { t, x: ev.x, y: ev.y }; else second = t; }
  }
  assert.ok(!p.net);
  near(p.tBounce, first.t, 1e-9); near(p.bounce.x, first.x, 1e-9); near(p.bounce.y, first.y, 1e-9); near(p.tSecond, second, 1e-9);
  assert.ok(p.apex.t > p.tBounce && p.apex.t < p.tSecond && p.apex.z > COURT.ballR);
  assert.ok(p.clearance > 0, 'passa sopra la rete');
  const mid = p.at(p.tBounce); near(mid.z, COURT.ballR, .02);
  assert.equal(b0.y, -6.5, 'predict non tocca la palla');
});

test('solveShot: la palla cade dove si è mirato, nel tempo chiesto, anche con l\'aria', () => {
  for (const [from, target, T] of [[{ x: 0, y: -6.9, z: .6 }, { x: 1.8, y: 5.5 }, 1.1], [{ x: -1, y: -2.6, z: .4 }, { x: .5, y: 1.3 }, .95],
    [{ x: 2, y: 6.5, z: .8 }, { x: -2, y: -5 }, 1.3], [{ x: 0, y: -3, z: .9 }, { x: -1, y: 5.9 }, 1.8]]){
    const v = solveShot(from, target, T), p = predict(createBall({ ...from, ...v }));
    assert.ok(!p.net, 'non in rete');
    near(p.bounce.x, target.x, .03, 'x'); near(p.bounce.y, target.y, .03, 'y'); near(p.tBounce, T, .02, 'tempo');
  }
});

test('launch: un colpo troppo teso si alza da solo finché passa la rete', () => {
  const from = { x: 0, y: -2.6, z: .3 }, target = { x: 0, y: 5.5 };
  const flat = solveShot(from, target, .55);
  assert.ok(predict(createBall({ ...from, ...flat })).net, 'il colpo teso da vicino e dal basso finirebbe in rete');
  const v = launch(from, target, .55, .13), p = predict(createBall({ ...from, ...v }));
  assert.ok(!p.net && p.clearance >= .13 && v.flightS > .55);
  near(p.bounce.y, 5.5, .05);
  // un colpo che passa già non cambia
  const easy = launch({ x: 0, y: -6.8, z: .7 }, { x: 0, y: 5 }, 1.4, .13);
  near(easy.flightS, 1.4, 1e-9);
});

test('launchIntoNet: la palla si ferma davvero nella rete', () => {
  for (const [from, target] of [[{ x: 0, y: -6.9, z: .6 }, { x: 1, y: 3 }], [{ x: -1.5, y: -2.5, z: .4 }, { x: 0, y: .6 }], [{ x: 1, y: 5, z: .7 }, { x: -1, y: -2.5 }]]){
    const v = launchIntoNet(from, target, .8);
    assert.ok(predict(createBall({ ...from, ...v })).net);
  }
});
