// Pickleball · avversario con seme, equilibrio dei livelli e prova «agitare a caso non batte Normale».
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, STEP_S, predict, createBall, judgeServe } from '../../apps/screen/src/sports/pickleball/sim/physics.js';
import { createCpu, realize, missChance, LEVELS, LEVEL_IDS } from '../../apps/screen/src/sports/pickleball/sim/cpu.js';
import { createRally } from '../../apps/screen/src/sports/pickleball/sim/rally.js';
import { createRhythm, WINDOW } from '../../apps/screen/src/sports/pickleball/input/swing.js';
import { createRng } from '../../apps/screen/src/shared/rng.js';

const SITS = [
  { speed: 8, reach: .2, hits: 2, from: { x: 1, y: 6.5 }, rivalX: -1 },
  { speed: 12, reach: .7, hits: 5, from: { x: -2, y: 6 }, rivalX: 1.5 },
  { speed: 10, reach: .4, hits: 7, volley: true, from: { x: 0, y: 2.6 }, rivalX: 0, rivalAtNet: true },
  { speed: 6, reach: .1, hits: 4, short: true, from: { x: .5, y: 1.6 }, rivalX: -.5 },
];
const GOOD = ['drive', 'dink', 'lob'];

test('livelli: tre, ognuno più veloce e più preciso del precedente', () => {
  assert.deepEqual(LEVEL_IDS, ['facile', 'normale', 'difficile']);
  const [f, n, d] = LEVEL_IDS.map(k => LEVELS[k]);
  for (const k of ['move', 'pace', 'away']) assert.ok(f[k] < n[k] && n[k] < d[k], k);
  for (const k of ['missBase', 'missSpeed', 'missReach', 'missRally', 'timingSdMs', 'spread', 'kitchenFault', 'serveFault']) assert.ok(f[k] > n[k] && n[k] > d[k], k);
  for (const L of [f, n, d]) assert.ok(L.name && L.note);
});

test('probabilità di errore: cresce con velocità, distanza e durata; il livello alto sbaglia meno', () => {
  for (const s of SITS) assert.ok(missChance(LEVELS.facile, s) > missChance(LEVELS.normale, s) && missChance(LEVELS.normale, s) > missChance(LEVELS.difficile, s));
  const L = LEVELS.normale, base = { speed: 8, reach: .2, hits: 2 };
  assert.ok(missChance(L, { ...base, speed: 14 }) > missChance(L, base));
  assert.ok(missChance(L, { ...base, reach: .9 }) > missChance(L, base));
  assert.ok(missChance(L, { ...base, hits: 12 }) > missChance(L, base));
  assert.ok(missChance(L, { ...base, volley: true }) > missChance(L, base));
  assert.ok(missChance(L, { speed: 99, reach: 9, hits: 999 }) <= .85 && missChance(LEVELS.difficile, {}) >= .01);
});

test('stesso seme, stesse decisioni; seme diverso, decisioni diverse', () => {
  const seq = seed => { const c = createCpu({ level: 'normale', rng: createRng(seed) }); return Array.from({ length: 60 }, (_, i) => c.plan(SITS[i % SITS.length])); };
  assert.deepEqual(seq(7), seq(7));
  assert.notDeepEqual(seq(7), seq(8));
  assert.throws(() => createCpu({ level: 'facile' }), TypeError);
});

test('la sequenza casuale non dipende dall\'esito: ogni piano consuma le stesse estrazioni', () => {
  const a = createRng(3), b = createRng(3);
  const ca = createCpu({ level: 'facile', rng: a }), cb = createCpu({ level: 'difficile', rng: b });
  for (let i = 0; i < 25; i++){ ca.plan(SITS[i % 4]); cb.plan(SITS[(i + 1) % 4], i % 5 ? {} : { serve: { boxSign: 1 } }); }
  assert.equal(a.next(), b.next());
});

test('su tante palle uguali il livello più alto sbaglia meno', () => {
  const rate = level => {
    const c = createCpu({ level, rng: createRng(11) }); let miss = 0;
    for (let i = 0; i < 4000; i++) if (!GOOD.includes(c.plan(SITS[i % SITS.length]).kind)) miss++;
    return miss/4000;
  };
  const f = rate('facile'), n = rate('normale'), d = rate('difficile');
  assert.ok(f > n*1.4 && n > d*1.6, `errori: facile ${f}, normale ${n}, difficile ${d}`);
  assert.ok(f < .45 && d > .01, 'né disastroso né perfetto');
});

test('i colpi buoni cadono nel campo di chi gioca, gli errori no', () => {
  for (const level of LEVEL_IDS){
    const c = createCpu({ level, rng: createRng(21) }); const seen = {};
    for (let i = 0; i < 600; i++){
      const s = SITS[i % SITS.length], plan = c.plan(s), from = { ...s.from, z: s.volley ? 1.1 : .55 };
      seen[plan.kind] = (seen[plan.kind] || 0) + 1;
      if (plan.kind === 'whiff' || plan.kind === 'kitchen') continue;
      const p = predict(createBall({ ...from, ...realize(plan, from) }));
      if (GOOD.includes(plan.kind)){
        assert.ok(!p.net && p.bounce.side === 0 && p.bounce.in, `${level} ${plan.kind}: ${p.net ? 'rete' : p.bounce.x.toFixed(2) + ', ' + p.bounce.y.toFixed(2)}`);
        if (plan.kind === 'dink') assert.ok(p.bounce.kitchen, 'la palla corta cade nella cucina');
        if (plan.kind === 'lob') assert.ok(p.bounce.y < -4.5 && p.clearance > 1);
      } else if (plan.kind === 'net') assert.ok(p.net);
      else if (plan.kind === 'long') assert.ok(p.bounce.y < -COURT.halfL - .1);
      else if (plan.kind === 'wide') assert.ok(Math.abs(p.bounce.x) > COURT.halfW + .1);
    }
    for (const k of GOOD) assert.ok(seen[k] > 0, `${level}: mai ${k}`);
  }
});

test('servizio dell\'avversario: quasi sempre nel quadrato in diagonale, a volte sbagliato', () => {
  for (const level of LEVEL_IDS) for (const serveFrom of [1, -1]){
    const c = createCpu({ level, rng: createRng(31) }); let faults = 0;
    const boxSign = serveFrom, from = { x: -serveFrom*1.5, y: COURT.halfL + .3, z: .6 };
    for (let i = 0; i < 300; i++){
      const plan = c.plan({ from }, { serve: { boxSign } });
      const p = predict(createBall({ ...from, ...realize(plan, from) }));
      if (plan.kind === 'drive') assert.equal(judgeServe(p.bounce.x, p.bounce.y, 1, serveFrom), 'ok', `${level}: ${p.bounce.x.toFixed(2)}, ${p.bounce.y.toFixed(2)}`);
      else { faults++; assert.ok(p.net || judgeServe(p.bounce.x, p.bounce.y, 1, serveFrom) !== 'ok'); }
    }
    assert.ok(faults < 300*LEVELS[level].serveFault*2.5 + 3, `${level}: servizi sbagliati ${faults}/300`);
  }
});

test('il livello alto piazza la palla più lontano da chi gioca', () => {
  const away = level => {
    const c = createCpu({ level, rng: createRng(41) }); let sum = 0, n = 0;
    for (let i = 0; i < 1500; i++){ const p = c.plan({ speed: 8, reach: .2, hits: 3, rivalX: 1.5, from: { x: 0, y: 6.5 } }); if (p.kind === 'drive'){ sum += 1.5 - p.target.x; n++; } }
    return sum/n;
  };
  const f = away('facile'), n = away('normale'), d = away('difficile');
  assert.ok(f < n && n < d, `distanza media: ${f}, ${n}, ${d}`);
});

// ── partite intere ──────────────────────────────────────────────────────────────────────────────────────────────────
/** una persona: swing vicino al momento giusto, con il suo errore (anticipo medio 0,11 s) */
const human = sd => rng => { let done = null, at = 0, power = .5; return { step(r){
  const inc = r.incoming; if (!inc || done === inc) return;
  if (at === 0){ at = inc.t0 - rng.normal(.11, sd); power = rng.range(.2, .85); }
  if (r.t >= at){ r.swing({ t: r.t, power }); done = inc; at = 0; } } }; };
/** chi agita a caso: uno swing ogni lo…hi millisecondi, senza guardare la palla */
const masher = (lo, hi) => rng => { let next = 0, last = 0; return { start(){ next = Math.max(0, next - last); last = 0; }, step(r){
  last = r.t; if (r.t >= next){ r.swing({ t: r.t, power: .5, anticipationS: WINDOW.keyAnticipationS }); next = r.t + (lo + (hi - lo)*rng.next())/1000; } } }; };
function game(seed, level, player, target = 7){
  const cpu = createCpu({ level, rng: createRng(seed) }), rhythm = createRhythm(), pl = player(createRng(seed + 17));
  const pts = [0, 0]; let server = 0, n = 0, hits = 0;
  while (!((pts[0] >= target || pts[1] >= target) && Math.abs(pts[0] - pts[1]) >= 2)){
    const r = createRally({ server, serveFrom: pts[server] % 2 ? -1 : 1, cpu, level, rhythm });
    pl.start?.();
    for (let i = 0; i < 240*120 && !r.over; i++){ pl.step(r); r.step(STEP_S); }
    assert.ok(r.over, 'lo scambio deve finire');
    pts[r.over.winner]++; server = r.over.winner; n++; hits += r.over.hits;
    assert.ok(n < 400, 'la partita deve finire');
  }
  return { pts, won: pts[0] > pts[1], hits: hits/n };
}
const series = (level, player, N) => {
  let won = 0, a = 0, b = 0, hits = 0;
  for (let g = 0; g < N; g++){ const r = game(100 + g*7919, level, player); won += r.won; a += r.pts[0]; b += r.pts[1]; hits += r.hits; }
  return { won, a, b, hits: hits/N };
};

test('agitare a caso non batte Normale (e nemmeno Facile)', () => {
  for (const [lo, hi] of [[120, 200], [250, 400], [500, 800]]){
    const n = series('normale', masher(lo, hi), 5);
    assert.equal(n.won, 0, `uno swing ogni ${lo}–${hi} ms contro Normale: vinte ${n.won}/5 (${n.a}–${n.b})`);
    assert.ok(n.a < n.b*.5, `punti ${n.a}–${n.b}`);
  }
  const f = series('facile', masher(250, 400), 5);
  assert.ok(f.won <= 1, `contro Facile: vinte ${f.won}/5`);
});

test('chi gioca a tempo batte Facile e Normale; Difficile gli fa più punti', () => {
  const f = series('facile', human(.1), 5), n = series('normale', human(.1), 5), d = series('difficile', human(.1), 5);
  assert.ok(f.won >= 4, `Facile: vinte ${f.won}/5`);
  assert.ok(n.won >= 3, `Normale: vinte ${n.won}/5`);
  assert.ok(f.b < n.b && n.b < d.b, `punti dell'avversario: ${f.b}, ${n.b}, ${d.b}`);
  assert.ok(n.hits > 2.5, `gli scambi durano (colpi per scambio ${n.hits})`);
});

test('chi è impreciso soffre di più contro Difficile che contro Facile', () => {
  const f = series('facile', human(.14), 5), d = series('difficile', human(.14), 5);
  assert.ok(f.a/(f.a + f.b) > d.a/(d.a + d.b) + .1, `quota punti: Facile ${f.a}/${f.a + f.b}, Difficile ${d.a}/${d.a + d.b}`);
});
