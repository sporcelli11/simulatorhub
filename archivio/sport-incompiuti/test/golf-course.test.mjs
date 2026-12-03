// Golf · il campo: superfici, ostacoli, penalità (acqua e fuori campo), buche giocabili con i bastoni che ci sono.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HOLES, RANGE, STATIONS, COURSE, TEE_R, surfaceAt, inEllipse, nearPath, distToPin, holeLength, windVector, SURFACE_TEXT } from '../../apps/screen/src/sports/golf/sim/course.js';
import { launch, createShot, estimate, pickClub, powerFor, clubById, SURFACE } from '../../apps/screen/src/sports/golf/sim/physics.js';

test('tre buche: par 3, par 4, par 3; ognuna con tee, prato, green, bandiera e almeno un ostacolo', () => {
  assert.deepEqual(HOLES.map(h => h.par), [3, 4, 3]);
  assert.equal(COURSE.par, 10);
  for (const h of HOLES){
    assert.equal(surfaceAt(h, h.tee.x, h.tee.y), 'tee');
    assert.equal(surfaceAt(h, h.pin.x, h.pin.y), 'green');
    assert.ok(h.bunkers.length + h.water.length >= 1);
    assert.ok(h.fairway.pts.length >= 2);
    const L = holeLength(h);
    assert.ok(h.par === 3 ? L > 100 && L < 200 : L > 250 && L < 400, `${h.name}: ${L} m`);
    // la bandiera non sta sul bordo del green
    assert.ok(inEllipse(h.green, h.pin.x, h.pin.y, -3));
    // pendenza dolce: meno della frenata del green, la palla ferma resta ferma
    assert.ok(Math.hypot(h.slope.x, h.slope.y)*9.81 < SURFACE.green.roll*.5);
    assert.ok(h.wind.speed <= 4, 'vento leggero');
    for (const e of [...h.bunkers, ...h.water]) assert.ok(!inEllipse(e, h.pin.x, h.pin.y) && !inEllipse(e, h.tee.x, h.tee.y));
  }
});

test('superfici: ordine di precedenza e limiti', () => {
  const h = HOLES[0];
  const w = h.water[0], b = h.bunkers[0];
  assert.equal(surfaceAt(h, w.x, w.y), 'water');
  assert.equal(surfaceAt(h, b.x, b.y), 'bunker');
  assert.equal(surfaceAt(h, h.green.x, h.green.y), 'green');
  assert.equal(surfaceAt(h, h.fairway.pts[1][0], h.fairway.pts[1][1]), 'fairway');
  assert.equal(surfaceAt(h, TEE_R - .1, 0), 'tee');
  assert.equal(surfaceAt(h, 40, 40), 'rough');
  assert.equal(surfaceAt(h, h.bounds.x1 + 1, 50), 'out');
  assert.equal(surfaceAt(h, 0, h.bounds.y1 + 1), 'out');
  assert.equal(surfaceAt(h, 0, h.bounds.y0 - 1), 'out');
  assert.equal(surfaceAt(null, 1e6, -1e6), 'fairway');
  for (const k of ['tee', 'fairway', 'rough', 'green', 'bunker', 'water', 'out']) assert.ok(SURFACE_TEXT[k]);
});

test('geometria: ellisse ruotata e striscia del prato', () => {
  const e = { x: 0, y: 0, rx: 10, ry: 2, rot: Math.PI/2 };
  assert.ok(inEllipse(e, 0, 9) && !inEllipse(e, 9, 0));
  assert.ok(inEllipse({ x: 0, y: 0, rx: 10, ry: 2 }, 9, 0));
  const n = nearPath({ pts: [[0, 0], [0, 100]], hw: [10, 20] }, 5, 50);
  assert.ok(Math.abs(n.d - 5) < 1e-9 && Math.abs(n.hw - 15) < 1e-9 && Math.abs(n.u - .5) < 1e-9);
  assert.ok(Math.abs(nearPath({ pts: [[0, 0], [0, 100]], hw: 8 }, 0, 130).d - 30) < 1e-9);
});

test('acqua: la palla che ci cade dentro è persa (esito «water»)', () => {
  const h = HOLES[0], w = h.water[0];
  const aim = Math.atan2(w.x - h.tee.x, w.y - h.tee.y), d = Math.hypot(w.x, w.y);
  const club = pickClub(d, 'tee'), p = powerFor(club, d).power;
  const s = createShot({ hole: h, from: h.tee, launch: launch({ club, power: p*.95, aim }) }), r = s.run();
  assert.equal(r.outcome, 'water'); assert.equal(r.surface, 'water');
  assert.ok(inEllipse(w, r.end.x, r.end.y));
  assert.equal(s.phase, 'done');
});

test('acqua: ci si finisce anche rotolando', () => {
  const h = { ...HOLES[0], green: { x: 0, y: 0, rx: 30, ry: 30 }, water: [{ x: 0, y: 12, rx: 4, ry: 4 }], bunkers: [], pin: { x: 20, y: 0 }, slope: { x: 0, y: 0 } };
  const r = createShot({ hole: h, from: { x: 0, y: 0 }, launch: launch({ club: 'putter', power: .6 }) }).run();
  assert.equal(r.outcome, 'water'); assert.ok(r.end.y >= 8 && r.end.y < 9);
});

test('fuori campo: oltre i limiti il colpo è perso (esito «out»)', () => {
  const h = HOLES[0];
  const r = createShot({ hole: h, from: h.tee, launch: launch({ club: 'driver', power: 1, aim: Math.PI/2 }) }).run();
  assert.equal(r.outcome, 'out'); assert.ok(r.end.x > h.bounds.x1);
  const back = createShot({ hole: h, from: h.tee, launch: launch({ club: 'i5', power: 1, aim: Math.PI }) }).run();
  assert.equal(back.outcome, 'out');
});

test('sabbia: la palla ci resta, e da lì il colpo fa meno strada', () => {
  const h = HOLES[0], b = h.bunkers[0];
  const aim = Math.atan2(b.x, b.y), d = Math.hypot(b.x, b.y), club = pickClub(d, 'tee');
  // il volo deve finire dentro la sabbia: si cerca la forza che porta il volo (non il totale) al centro
  let p = .5; for (let i = 0; i < 30; i++){ const c = createShot({ launch: launch({ club, power: p }) }).run().carryM; p *= d/c; }
  const r = createShot({ hole: h, from: h.tee, launch: launch({ club, power: p, aim }) }).run();
  assert.equal(r.outcome, 'rest'); assert.equal(r.surface, 'bunker');
  assert.ok(Math.hypot(r.end.x - b.x, r.end.y - b.y) < 3);
  assert.ok(estimate('sw', 1, SURFACE.bunker.lie) < estimate('sw', 1, 1)*.8);
});

test('ogni buca si chiude in pochi colpi «consigliati» senza vento (bastone scelto da solo, forza giusta, mira alla bandiera)', () => {
  for (const h of HOLES){
    let pos = { ...h.tee }, strokes = 0, holed = false;
    while (strokes < 8 && !holed){
      const surf = surfaceAt(h, pos.x, pos.y), d = distToPin(h, pos.x, pos.y), club = pickClub(d, surf);
      const lie = SURFACE[surf].lie, power = powerFor(club, club.putt ? d + .45 : d, lie).power;
      const r = createShot({ hole: h, from: pos, launch: launch({ club, power, aim: Math.atan2(h.pin.x - pos.x, h.pin.y - pos.y), lie }) }).run();
      strokes++;
      assert.notEqual(r.outcome, 'out', `${h.name}: colpo ${strokes} fuori campo`);
      if (r.outcome === 'water'){ strokes++; continue; }
      pos = r.end; holed = r.outcome === 'holed';
    }
    assert.ok(holed, `${h.name}: non si chiude in 8 colpi`);
    assert.ok(strokes <= h.par + 2, `${h.name}: ${strokes} colpi per un par ${h.par}`);
  }
});

test('campo pratica: stazioni giocabili, bandiera sul green di pratica', () => {
  assert.equal(RANGE.range, true);
  assert.equal(surfaceAt(RANGE, RANGE.pin.x, RANGE.pin.y), 'green');
  for (const s of STATIONS){
    assert.ok(clubById(s.club));
    const surf = surfaceAt(RANGE, s.from.x, s.from.y);
    assert.equal(surf, s.club === 'putter' ? 'green' : 'tee');
    assert.notEqual(surfaceAt(RANGE, s.target.x, s.target.y), 'out');
  }
  const putt = STATIONS.find(s => s.club === 'putter');
  assert.ok(distToPin(RANGE, putt.from.x, putt.from.y) < 10);
  const r = createShot({ hole: RANGE, from: RANGE.tee, launch: launch({ club: 'driver', power: 1 }) }).run();
  assert.equal(r.outcome, 'rest');
});

test('vento come vettore: 0° in avanti, 90° verso destra', () => {
  const a = windVector({ speed: 2, deg: 0 }), b = windVector({ speed: 2, deg: 90 });
  assert.ok(Math.abs(a.x) < 1e-9 && Math.abs(a.y - 2) < 1e-9);
  assert.ok(Math.abs(b.x - 2) < 1e-9 && Math.abs(b.y) < 1e-9);
  assert.deepEqual(windVector(null), { x: 0, y: 0 });
});
