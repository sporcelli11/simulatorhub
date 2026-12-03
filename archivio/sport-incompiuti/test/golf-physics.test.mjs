// Golf · fisica: volo, vento, curva, rimbalzo e rotolamento per superficie, putt e pendenza, buca, stime dei bastoni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PHYS, SURFACE, CLUBS, clubById, launch, createShot, estimate, powerFor, pickClub, AUTO_POWER, MIN_POWER } from '../../apps/screen/src/sports/golf/sim/physics.js';

const flat = (surface, extra = {}) => ({                       // buca di prova: tutta di una superficie
  tee: { x: 0, y: -500 }, pin: { x: 0, y: 5000 }, bunkers: [], water: [], slope: { x: 0, y: 0 },
  green: surface === 'green' ? { x: 0, y: 0, rx: 4000, ry: 4000 } : { x: 0, y: 9000, rx: 1, ry: 1 },
  fairway: surface === 'fairway' ? { pts: [[0, -900], [0, 900]], hw: 900 } : null,
  bunkersAll: null, ...extra,
  ...(surface === 'bunker' ? { bunkers: [{ x: 0, y: 0, rx: 4000, ry: 4000 }] } : {}),
});
const shot = (o, hole = null, wind = { x: 0, y: 0 }, from = { x: 0, y: 0 }) => createShot({ hole, from, wind, launch: launch(o) }).run();

test('volo balistico: a forza piena il volo vale la distanza del bastone, dritto, senza vento', () => {
  for (const c of CLUBS.filter(c => !c.putt)){
    const r = shot({ club: c, power: 1 });
    assert.ok(Math.abs(r.carryM - c.carry) < 1.2, `${c.name}: volo ${r.carryM.toFixed(1)} invece di ${c.carry}`);
    assert.ok(Math.abs(r.end.x) < 1e-6, 'senza vento e senza effetto la palla va dritta');
    assert.ok(r.totalM > r.carryM, 'dopo il volo la palla rimbalza e rotola');
    assert.ok(r.totalM < r.carryM*1.25, 'il rotolamento resta una parte piccola');
    assert.equal(r.outcome, 'rest');
    assert.ok(r.apexM > 4 && r.apexM < 45);
  }
});

test('distanze dei bastoni: crescenti con la forza e ordinate dal più corto al più lungo', () => {
  for (const c of CLUBS){
    let prev = -1;
    for (let p = 0; p <= 1.0001; p += .05){
      const d = estimate(c, p);
      assert.ok(d >= prev - 1e-9, `${c.name}: a forza ${p.toFixed(2)} la distanza scende`);
      prev = d;
    }
    assert.ok(estimate(c, 1) > estimate(c, .5)*1.5);
  }
  const full = CLUBS.filter(c => !c.putt).map(c => estimate(c, 1));
  for (let i = 1; i < full.length; i++) assert.ok(full[i] < full[i - 1], 'ogni bastone va meno lontano del precedente');
  // la stima corrisponde alla simulazione vera
  const r = shot({ club: 'i7', power: .7 });
  assert.ok(Math.abs(estimate('i7', .7) - r.totalM) < 2.5);
  // con la simulazione vera: più forza, più strada
  let last = 0;
  for (let p = .1; p <= 1.0001; p += .1){ const d = shot({ club: 'i5', power: p }).totalM; assert.ok(d > last); last = d; }
});

test('forza per una distanza e scelta del bastone', () => {
  const p = powerFor('i7', 100);
  assert.ok(p.reach && p.power > .5 && p.power < .9);
  assert.ok(Math.abs(estimate('i7', p.power) - 100) < .5);
  assert.equal(powerFor('sw', 400).reach, false);
  assert.equal(powerFor('sw', 400).power, 1);
  assert.ok(powerFor('sw', .2).power >= MIN_POWER);
  assert.equal(pickClub(5, 'green').id, 'putter');
  assert.equal(pickClub(20, 'fairway').id, 'sw');
  assert.equal(pickClub(400, 'tee').id, 'driver');
  assert.notEqual(pickClub(400, 'bunker').id, 'driver', 'dalla sabbia niente legni');
  let prevIdx = Infinity;
  for (let d = 10; d <= 230; d += 10){
    const c = pickClub(d, 'fairway'), i = CLUBS.indexOf(c);
    assert.ok(i <= prevIdx, 'più lontano: bastone uguale o più lungo'); prevIdx = i;
    if (d < 200) assert.ok(estimate(c, AUTO_POWER) >= d, `${c.name} arriva a ${d} m`);
  }
  // dall'erba alta serve più bastone
  assert.ok(CLUBS.indexOf(pickClub(120, 'rough')) <= CLUBS.indexOf(pickClub(120, 'fairway')));
});

test('vento: sposta la palla nel verso in cui soffia, solo in volo', () => {
  const calm = shot({ club: 'i7', power: 1 });
  const right = shot({ club: 'i7', power: 1 }, null, { x: 3, y: 0 });
  const tail = shot({ club: 'i7', power: 1 }, null, { x: 0, y: 3 });
  const head = shot({ club: 'i7', power: 1 }, null, { x: 0, y: -3 });
  assert.ok(right.end.x > 1.5 && right.end.x < 12, `deriva ${right.end.x.toFixed(1)} m: leggera`);
  assert.ok(tail.carryM > calm.carryM + 1 && head.carryM < calm.carryM - 1);
  const putt = createShot({ hole: flat('green'), wind: { x: 5, y: 0 }, launch: launch({ club: 'putter', power: .3 }) }).run();
  assert.ok(Math.abs(putt.end.x) < 1e-9, 'il vento non muove un putt');
});

test('effetto: la palla curva dal lato giusto, poco, e simmetrica', () => {
  const fade = shot({ club: 'driver', power: 1, side: 1 }), draw = shot({ club: 'driver', power: 1, side: -1 }), half = shot({ club: 'driver', power: 1, side: .5 });
  assert.ok(fade.end.x > 4 && fade.end.x < 30, `curva piena ${fade.end.x.toFixed(1)} m`);
  assert.ok(Math.abs(fade.end.x + draw.end.x) < 1e-6);
  assert.ok(half.end.x > 0 && half.end.x < fade.end.x);
  assert.ok(shot({ club: 'sw', power: .5, side: 1 }).end.x < 3, 'nei colpi corti la curva è piccola');
});

test('mira: la direzione gira la partenza', () => {
  const r = shot({ club: 'i9', power: .8, aim: 10*Math.PI/180 });
  assert.ok(r.end.x > 0 && Math.abs(Math.atan2(r.end.x, r.end.y)*180/Math.PI - 10) < .01);
  assert.ok(shot({ club: 'i9', power: .8, aim: -.2 }).end.x < 0);
});

test('rimbalzo e rotolamento per superficie: prato corto > erba alta > sabbia', () => {
  const run = s => { const r = shot({ club: 'i7', power: .9 }, flat(s)); return r.totalM - r.carryM; };
  const fw = run('fairway'), ro = run('rough'), bu = run('bunker'), gr = run('green');
  assert.ok(fw > ro && ro > bu, `prato ${fw.toFixed(1)}, erba alta ${ro.toFixed(1)}, sabbia ${bu.toFixed(1)}`);
  assert.ok(bu < 1.5, 'nella sabbia la palla si ferma quasi subito');
  assert.ok(gr > ro, 'sul green la palla corre');
  assert.equal(shot({ club: 'i7', power: .9 }, flat('bunker')).surface, 'bunker');
  assert.equal(shot({ club: 'i7', power: .9 }, flat('bunker')).bounces, 1);
  assert.ok(shot({ club: 'i7', power: .9 }, flat('fairway')).bounces >= 2);
});

test('la superficie di partenza toglie distanza: sabbia < erba alta < prato corto', () => {
  const d = lie => shot({ club: 'i7', power: .9, lie }).carryM;
  assert.ok(d(SURFACE.bunker.lie) < d(SURFACE.rough.lie) && d(SURFACE.rough.lie) < d(SURFACE.fairway.lie));
  assert.ok(Math.abs(d(SURFACE.rough.lie)/d(1) - SURFACE.rough.lie) < .01);
});

test('putt: in piano la palla si ferma dopo forza × strada del putter, senza mai alzarsi', () => {
  const g = flat('green');
  for (const p of [.1, .25, .5, 1]){
    const s = createShot({ hole: g, launch: launch({ club: 'putter', power: p }) });
    assert.equal(s.phase, 'roll');
    const r = s.run();
    assert.ok(Math.abs(r.totalM - clubById('putter').roll*p) < .12, `forza ${p}: ${r.totalM.toFixed(2)} m`);
    assert.equal(r.apexM, 0); assert.equal(r.outcome, 'rest');
  }
  // un putt è molto più dolce di un colpo pieno
  assert.ok(estimate('putter', .5) < estimate('sw', .5));
});

test('pendenza del green: la palla piega in discesa e si ferma comunque', () => {
  const g = flat('green', { slope: { x: .015, y: 0 } });          // sale verso destra → la palla scende a sinistra
  const r = createShot({ hole: g, launch: launch({ club: 'putter', power: .3 }) }).run();
  assert.equal(r.outcome, 'rest');
  assert.ok(r.end.x < -.15 && r.end.x > -3, `piega di ${r.end.x.toFixed(2)} m`);
  const up = createShot({ hole: flat('green', { slope: { x: 0, y: .015 } }), launch: launch({ club: 'putter', power: .3 }) }).run();
  const down = createShot({ hole: flat('green', { slope: { x: 0, y: -.015 } }), launch: launch({ club: 'putter', power: .3 }) }).run();
  assert.ok(up.totalM < down.totalM, 'in salita fa meno strada');
});

test('buca: entra se passa piano, la salta se passa forte, la manca se passa di lato', () => {
  const pin = { x: 0, y: 5 }, g = flat('green', { pin });
  const need = powerFor('putter', 5.6).power;
  const ok = createShot({ hole: g, launch: launch({ club: 'putter', power: need }) }).run();
  assert.equal(ok.outcome, 'holed'); assert.deepEqual(ok.end, pin); assert.equal(ok.toPinM, 0);
  const fast = createShot({ hole: g, launch: launch({ club: 'putter', power: 1 }) }).run();
  assert.equal(fast.outcome, 'rest'); assert.ok(fast.end.y > 15);
  const wide = createShot({ hole: g, launch: launch({ club: 'putter', power: need, aim: 6*Math.PI/180 }) }).run();
  assert.equal(wide.outcome, 'rest'); assert.ok(wide.toPinM > PHYS.cupR);
  const short = createShot({ hole: g, launch: launch({ club: 'putter', power: powerFor('putter', 3).power }) }).run();
  assert.equal(short.outcome, 'rest'); assert.ok(short.end.y < 5 - PHYS.cupR);
});

test('stessi ingressi, stesso colpo (ripetibile)', () => {
  const a = shot({ club: 'i5', power: .83, aim: .07, side: -.4 }, null, { x: 1.2, y: -.8 });
  const b = shot({ club: 'i5', power: .83, aim: .07, side: -.4 }, null, { x: 1.2, y: -.8 });
  assert.deepEqual(a, b);
  assert.ok(a.flightS < PHYS.maxS);
});
