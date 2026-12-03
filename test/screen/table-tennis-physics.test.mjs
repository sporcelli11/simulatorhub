// Tennis tavolo · fisica della pallina: misure vere, colpi tipo (medio, troppo piano, troppo forte), rete, rimbalzo,
// determinismo, e il calcolo del colpo verso un bersaglio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLE, PHYS, STEP_S, createBall, stepBall, nextEvent, predictContact, solveShot } from '../../apps/screen/src/sports/table-tennis/sim/physics.js';

const from = { x: 0, y: -1.45, z: .3 };
const shot = (vx, vy, vz, spin = 0) => createBall({ ...from, vx, vy, vz, spin });

test('misure regolamentari del tavolo e della rete', () => {
  assert.equal(TABLE.length, 2.74); assert.equal(TABLE.width, 1.525); assert.equal(TABLE.netH, .1525); assert.equal(TABLE.height, .76);
  assert.equal(TABLE.halfL*2, TABLE.length); assert.equal(TABLE.halfW*2, TABLE.width);
});

test('un colpo medio passa la rete e rimbalza nel campo dell\'avversario', () => {
  const b = shot(0, 4.2, 2), e = nextEvent(b);
  assert.equal(e.ev.type, 'bounce'); assert.equal(e.ev.side, 1);
  assert.ok(e.ev.y > .1 && e.ev.y < TABLE.halfL, `rimbalzo a y = ${e.ev.y}`);
  // sopra la rete al passaggio
  const c = shot(0, 4.2, 2); let zNet = null;
  for (let i = 0; i < 400 && zNet == null; i++){ const py = c.y; stepBall(c); if (py < 0 && c.y >= 0) zNet = c.z; }
  assert.ok(zNet > TABLE.netH + TABLE.ballR, `altezza sulla rete ${zNet}`);
});

test('un colpo troppo piano finisce in rete o resta corto (rimbalza nel proprio campo)', () => {
  const short = nextEvent(shot(0, 2.2, 1.2));
  assert.equal(short.ev.type, 'bounce'); assert.equal(short.ev.side, 0);
  const b = shot(0, 5.5, .55), net = nextEvent(b);
  assert.equal(net.ev.type, 'net');
  assert.ok(net.ball.y < 0, 'dopo la rete la pallina resta dal lato di chi ha colpito');
  assert.ok(Math.abs(net.ball.vy) < 1, 'la rete ferma la pallina');
});

test('un colpo troppo forte va lungo: esce oltre il fondo senza toccare il tavolo', () => {
  const e = nextEvent(shot(0, 7.5, 2.2));
  assert.equal(e.ev.type, 'out'); assert.ok(e.ev.y > TABLE.halfL);
  const wide = nextEvent(shot(3.4, 4.2, 2));
  assert.equal(wide.ev.type, 'out'); assert.ok(Math.abs(wide.ev.x) > TABLE.halfW);
});

test('determinismo: stessi ingressi, stessa traiettoria passo per passo', () => {
  const a = shot(.7, 4.4, 2.1, .3), b = shot(.7, 4.4, 2.1, .3), evA = [], evB = [];
  for (let i = 0; i < 1200; i++){ const x = stepBall(a), y = stepBall(b); if (x) evA.push(x); if (y) evB.push(y); assert.deepEqual(a, b); }
  assert.deepEqual(evA, evB);
  assert.ok(evA.length >= 2);
  assert.deepEqual(nextEvent(shot(.2, 4, 2)), nextEvent(shot(.2, 4, 2)));
  assert.equal(STEP_S, 1/240);
});

test('rimbalzo con restituzione: la pallina risale meno di quanto è scesa, e l\'aria la frena', () => {
  const b = createBall({ x: 0, y: .5, z: .32 }); let top = 0, bounced = false;
  for (let i = 0; i < 400; i++){ if (stepBall(b)) bounced = true; if (bounced) top = Math.max(top, b.z); }
  assert.ok(bounced);
  assert.ok(top > .32*PHYS.restitution**2*.85 && top < .32*PHYS.restitution**2 + .02, `rimbalzo a ${top}`);
  const fast = shot(0, 6, 0); for (let i = 0; i < 24; i++) stepBall(fast);
  assert.ok(fast.vy < 6 && fast.vy > 5, 'attrito dell\'aria leggero');
});

test('la pallina che cade fuori dal tavolo arriva al pavimento', () => {
  const b = createBall({ x: 1.2, y: 0.4, z: .2 }), seen = [];
  for (let i = 0; i < 600; i++){ const e = stepBall(b); if (e) seen.push(e.type); }
  assert.equal(seen[0], 'out'); assert.equal(seen[1], 'floor');
  assert.ok(b.z >= -TABLE.height, 'non scende sotto il pavimento');
});

test('solveShot: la pallina tocca il bersaglio nel tempo chiesto, con e senza effetto', () => {
  for (const spin of [-.6, 0, .6]) for (const [x, y, T] of [[-.4, .9, .5], [.5, .55, .62], [0, 1.1, .42], [-.3, -.9, .6]]){
    const f = y > 0 ? { x: .2, y: -1.6, z: .4 } : { x: -.1, y: 1.7, z: .35 };
    const v = solveShot(f, { x, y }, T, spin), e = nextEvent(createBall({ ...f, ...v, spin }));
    assert.equal(e.ev.type, 'bounce', `bersaglio ${x},${y}`);
    assert.ok(Math.hypot(e.ev.x - x, e.ev.y - y) < .02, `errore ${Math.hypot(e.ev.x - x, e.ev.y - y)}`);
    assert.ok(Math.abs(e.t - T) < .02, `tempo ${e.t} invece di ${T}`);
  }
});

test('predictContact: rimbalzo sul campo giusto, poi il punto più alto, poi la fine dell\'arco', () => {
  const f = { x: 0, y: 1.5, z: .3 }, v = solveShot(f, { x: .2, y: -.9 }, .66);
  const p = predictContact(createBall({ ...f, ...v }), 0);
  assert.ok(p && p.bounce.y < 0 && Math.abs(p.bounce.x - .2) < .02);
  assert.ok(p.tBounce < p.tApex && p.tApex < p.tEnd);
  assert.ok(p.apex.z > .2 && p.apex.y < p.bounce.y, 'il punto più alto è dopo il rimbalzo, verso chi gioca');
  assert.ok(p.tApex - p.tBounce > .2 && p.tEnd - p.tApex > .2, 'l\'arco lascia spazio alla finestra di ±180 ms');
  assert.equal(predictContact(createBall({ ...f, ...v }), 1), null, 'dall\'altra parte non arriva');
  assert.equal(predictContact(shot(0, 5.5, .55), 1), null, 'un colpo in rete non arriva');
});

test('effetto leggero: il topspin allunga il rimbalzo, il taglio lo accorcia', () => {
  const f = { x: 0, y: -1.5, z: .35 }, far = spin => predictContact(createBall({ ...f, ...solveShot(f, { x: 0, y: .8 }, .5, spin), spin }), 1);
  const top = far(.6), flat = far(0), back = far(-.6);
  assert.ok(top.speed > flat.speed && flat.speed > back.speed);
  assert.ok(top.apex.y > back.apex.y);
  assert.ok(Math.abs(top.apex.y - back.apex.y) < .3, 'l\'effetto resta leggero');
});
