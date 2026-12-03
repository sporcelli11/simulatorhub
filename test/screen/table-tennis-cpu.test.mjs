// Tennis tavolo · avversario: decisioni ripetibili con lo stesso seme, tre livelli davvero diversi, errori da persona.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LEVEL_IDS, createCpu, missChance, realize } from '../../apps/screen/src/sports/table-tennis/sim/cpu.js';
import { createRally } from '../../apps/screen/src/sports/table-tennis/sim/rally.js';
import { TABLE, createBall, nextEvent } from '../../apps/screen/src/sports/table-tennis/sim/physics.js';
import { WINDOW } from '../../apps/screen/src/sports/table-tennis/input/swing.js';
import { createRng } from '../../apps/screen/src/shared/rng.js';

const situations = n => { const r = createRng(99); return Array.from({ length: n }, (_, i) => ({ speed: r.range(2.5, 6.5), reach: r.range(0, 1.1), spin: r.range(-.6, .6), hits: i % 14 })); };

test('tre livelli: Facile, Normale, Difficile', () => {
  assert.deepEqual(LEVEL_IDS, ['facile', 'normale', 'difficile']);
  assert.deepEqual(LEVEL_IDS.map(id => LEVELS[id].name), ['Facile', 'Normale', 'Difficile']);
  assert.throws(() => createCpu({ level: 'facile' }), /rng/);
});

test('stesso seme, stesse decisioni; seme diverso, decisioni diverse', () => {
  for (const level of LEVEL_IDS){
    const a = createCpu({ level, rng: createRng(1234) }), b = createCpu({ level, rng: createRng(1234) }), c = createCpu({ level, rng: createRng(77) });
    const S = situations(300), pa = S.map(s => a.plan(s)), pb = S.map(s => b.plan(s)), pc = S.map(s => c.plan(s));
    assert.deepEqual(pa, pb);
    assert.notDeepEqual(pa, pc);
  }
});

test('lo stesso seme dà lo stesso scambio, colpo per colpo', () => {
  const play = seed => {
    const cpu = createCpu({ level: 'normale', rng: createRng(seed) }), log = [];
    for (let k = 0; k < 12; k++){
      const r = createRally({ server: k % 2, cpu });
      for (let i = 0; i < 240*90 && !r.over; i++){ for (const e of r.step()) if (e.type !== 'floor') log.push([k, i, e.type, e.side ?? '', e.x ?? '']); const inc = r.incoming; if (inc && !r.pending && r.t >= inc.t0) r.swing({ strength: .5 }); }
      log.push([k, r.over.winner, r.over.reason, r.ball.x, r.ball.y]);
    }
    return log;
  };
  assert.deepEqual(play(2026), play(2026));
  assert.notDeepEqual(play(2026), play(2027));
});

test('probabilità di errore: cresce con velocità, distanza, effetto e durata dello scambio; cala con il livello', () => {
  for (const L of Object.values(LEVELS)){
    assert.ok(missChance(L, { speed: 6 }) > missChance(L, { speed: 3 }));
    assert.ok(missChance(L, { reach: .9 }) > missChance(L, { reach: 0 }));
    assert.ok(missChance(L, { spin: .6 }) > missChance(L, { spin: 0 }));
    assert.ok(missChance(L, { hits: 20 }) > missChance(L, { hits: 2 }));
    assert.ok(missChance(L, { speed: 99, reach: 99, hits: 999 }) <= .85);
  }
  for (const s of situations(50)){
    assert.ok(missChance(LEVELS.facile, s) > missChance(LEVELS.normale, s));
    assert.ok(missChance(LEVELS.normale, s) > missChance(LEVELS.difficile, s));
  }
  assert.ok(LEVELS.facile.timingSdMs > LEVELS.difficile.timingSdMs, 'errore di reazione');
  assert.ok(LEVELS.facile.flight[0] > LEVELS.difficile.flight[1], 'a Facile le risposte sono più lente');
  assert.ok(LEVELS.facile.spread < LEVELS.difficile.spread, 'a Difficile piazza di più');
});

// chi gioca è un robot che colpisce a tempo, al centro, con forza media: contano solo gli errori dell'avversario
function tally(level, seed, rallies = 300, noiseMs = 0){
  const cpu = createCpu({ level, rng: createRng(seed) }), noise = createRng(seed + 1), out = { cpuHits: 0, cpuErrors: 0, won: 0, kinds: {}, hits: 0 };
  for (let k = 0; k < rallies; k++){
    const r = createRally({ server: k % 2, cpu, level }); let seen = null, at = 0;
    for (let i = 0; i < 240*120 && !r.over; i++){
      for (const e of r.step()) if (e.type === 'hit' && e.side === 1) out.cpuHits++;
      const inc = r.incoming;
      if (inc && inc !== seen){ seen = inc; at = inc.t0 - WINDOW.anticipationS + noise.normal(0, noiseMs)/1000; }   // le persone anticipano di 0,1 s
      if (inc && inc === seen && !r.pending && r.t >= at){ r.swing({ t: at, power: noiseMs ? noise.range(.2, .8) : .5 }); seen = r.incoming ? inc : seen; at = Infinity; }
    }
    assert.ok(r.over, 'ogni scambio finisce');
    out.hits += r.over.hits;
    if (r.over.by === 1){ out.cpuErrors++; out.kinds[r.over.reason] = (out.kinds[r.over.reason] || 0) + 1; }
    if (r.over.winner === 0) out.won++;
  }
  out.rate = out.cpuErrors/(out.cpuHits + (out.kinds.missed || 0));
  return out;
}

test('su molti scambi con seme Difficile sbaglia meno di Normale, che sbaglia meno di Facile', () => {
  for (const seed of [1, 42, 2026]){
    const f = tally('facile', seed), n = tally('normale', seed), d = tally('difficile', seed);
    assert.ok(f.rate > n.rate*1.15 && n.rate > d.rate*1.15, `seme ${seed}: ${f.rate.toFixed(3)} > ${n.rate.toFixed(3)} > ${d.rate.toFixed(3)}`);
    assert.ok(f.hits/300 < d.hits/300, 'a Difficile gli scambi durano di più');
    assert.ok(d.rate > .03, 'anche Difficile sbaglia: si può battere');
  }
});

test('errori da persona: a Facile si vedono mancate, reti, lunghe e larghe', () => {
  const f = tally('facile', 7, 400);
  for (const k of ['missed', 'net', 'long', 'wide']) assert.ok(f.kinds[k] >= 5, `${k}: ${f.kinds[k]}`);
});

test('Facile si batte anche con un tempo impreciso (errore di 70 ms) e forza variabile', () => {
  const f = tally('facile', 5, 300, 70), d = tally('difficile', 5, 300, 70);
  assert.ok(f.won/300 > .75, `punti vinti a Facile: ${f.won}/300`);
  assert.ok(d.won < f.won, 'a Difficile se ne vincono meno');
});

test('gli errori decisi diventano errori veri nella fisica; il servizio non manca la pallina', () => {
  const cpu = createCpu({ level: 'facile', rng: createRng(8) }), from = { x: .1, y: 1.8, z: .4 }, seen = {};
  for (let i = 0; i < 600; i++){
    const plan = cpu.plan({ speed: 4.5, reach: .4, hits: 6 });
    seen[plan.kind] = (seen[plan.kind] || 0) + 1;
    if (plan.kind === 'whiff') continue;
    const ev = nextEvent(createBall({ ...from, ...realize(plan, from), spin: plan.spin })).ev;
    if (plan.kind === 'net') assert.ok(ev.type === 'net' || (ev.type === 'bounce' && ev.side === 1), `rete: ${ev.type}`);
    else if (plan.kind === 'long'){ assert.equal(ev.type, 'out'); assert.ok(ev.y < -TABLE.halfL); }
    else if (plan.kind === 'wide'){ assert.equal(ev.type, 'out'); assert.ok(Math.abs(ev.x) > TABLE.halfW); }
    else if (Math.abs(plan.target.x) < TABLE.halfW - .03){ assert.equal(ev.type, 'bounce'); assert.equal(ev.side, 0); }
  }
  for (const k of ['return', 'whiff', 'net', 'long', 'wide']) assert.ok(seen[k] > 0, k);
  for (let i = 0; i < 400; i++) assert.notEqual(cpu.plan({}, { serve: true }).kind, 'whiff');
});
