// Tennis tavolo · lo scambio: chi vince il punto e perché, servizio, swing di chi gioca, e il punteggio a 11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRally, reasonText, REASON_WORD, RALLY } from '../../apps/screen/src/sports/table-tennis/sim/rally.js';
import { createCpu } from '../../apps/screen/src/sports/table-tennis/sim/cpu.js';
import { solveShot, TABLE } from '../../apps/screen/src/sports/table-tennis/sim/physics.js';
import { createRng } from '../../apps/screen/src/shared/rng.js';
import { createPointsMatch } from '../../apps/screen/src/shared/points.js';

const run = (r, until = () => false, max = 240*20) => { const evs = []; for (let i = 0; i < max && !r.over && !until(r); i++) evs.push(...r.step()); return evs; };
// scambio senza avversario automatico: la pallina parte dal lato dell'avversario verso chi gioca
const fromCpu = (target = { x: .1, y: -.9 }, T = .66, opts = {}) => { const r = createRally({ server: 1, cpu: null, ...opts }); r.hit(1, solveShot(r.ball, target, T)); return r; };
const fromMe = (v, spin = 0) => { const r = createRally({ server: 1, cpu: null }); Object.assign(r.ball, RALLY.servePos[0], { z: .3 }); r.hit(0, v, spin); return r; };
const aim = (target, T = .5) => solveShot({ ...RALLY.servePos[0], z: .3 }, target, T);

test('pallina non presa: doppio rimbalzo, punto all\'avversario, motivo «mancata»', () => {
  const r = fromCpu(), evs = run(r);
  assert.deepEqual(r.over, { winner: 1, reason: 'missed', by: 0, hits: 1 });
  assert.equal(evs.filter(e => e.type === 'bounce' && e.side === 0).length >= 1, true);
  assert.equal(evs.at(-1).type, 'over');
});

test('swing fuori dalla finestra: colpo a vuoto, poi il punto è «fuori tempo»', () => {
  const r = fromCpu();
  const res = r.swing({ t: r.incoming.t0 - .4 });
  assert.equal(res.hit, false); assert.equal(res.early, true);
  run(r);
  assert.equal(r.over.winner, 1); assert.equal(r.over.reason, 'timing'); assert.equal(r.over.by, 0);
  const late = fromCpu(); run(late, x => x.t > x.incoming.t0 + .25);
  assert.equal(late.swing().hit, false); run(late);
  assert.equal(late.over.reason, 'timing');
});

test('dopo uno swing a vuoto si può riprovare: una pausa breve, poi lo swing buono colpisce', () => {
  const r = fromCpu(), t0 = r.incoming.t0;
  assert.equal(r.swing({ t: t0 - .5 }).hit, false);
  assert.equal(r.swing({ t: t0 - .4 }).ignored, true, 'dentro la pausa lo swing non conta');
  run(r, x => x.t >= t0);
  assert.equal(r.swing().hit, true);
  const evs = run(r, x => x.lastHitter === 0);
  assert.equal(r.lastHitter, 0); assert.ok(evs.some(e => e.type === 'hit' && e.side === 0));
});

test('swing dentro la finestra: la pallina torna di là, dal lato deciso dal tempo', () => {
  for (const [dt, sign] of [[-.12, -1], [0, 0], [.12, 1]]){
    const r = fromCpu(), t0 = r.incoming.t0;
    run(r, x => x.t >= t0 + dt);
    const res = r.swing({ t: t0 + dt, strength: .5 });
    assert.equal(res.hit, true); assert.equal(res.dir, sign);
    const evs = run(r, x => x.bounced === 1 && x.lastHitter === 0);
    const hit = evs.find(e => e.type === 'hit'), b = evs.findLast(e => e.type === 'bounce');
    assert.equal(hit.side, 0); assert.equal(hit.kind, 'ok');
    assert.equal(b.side, 1); assert.equal(Math.sign(Math.round(b.x*20)) || 0, sign, `rimbalzo a x = ${b.x}`);
    assert.equal(r.hits, 2);
    run(r);                                                            // nessuno risponde: punto a chi gioca
    assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [0, 'missed', 1]);
  }
});

test('uno swing buono arrivato prima del rimbalzo aspetta il rimbalzo: mai al volo', () => {
  const r = fromCpu({ x: 0, y: -.9 }, .66, { halfMs: 420 }), inc = r.incoming;
  assert.ok(inc.t0 - .4 < inc.tBounce);
  run(r, x => x.t >= inc.t0 - .4);
  const res = r.swing();
  assert.equal(res.hit, true); assert.equal(res.queued, true);
  assert.equal(r.swing().ignored, true, 'un colpo è già in attesa');
  run(r, x => x.lastHitter === 0);
  assert.ok(r.t > inc.tBounce, 'il colpo parte dopo il rimbalzo');
});

test('swing ignorati: pallina che va verso l\'avversario, attesa del servizio, punto finito', () => {
  const away = fromMe(aim({ x: 0, y: .8 }));
  assert.equal(away.swing().ignored, true);
  const wait = createRally({ server: 1, cpu: null });
  assert.equal(wait.swing().ignored, true);
  const done = fromCpu(); run(done);
  assert.equal(done.swing().ignored, true); assert.equal(done.hit(0, { vx: 0, vy: 3, vz: 2 }), false);
});

test('errori di chi colpisce: rete, corta, lunga, larga → punto all\'altro con il motivo giusto', () => {
  const net = fromMe({ vx: 0, vy: 5.5, vz: .55 }); run(net);
  assert.deepEqual([net.over.winner, net.over.reason, net.over.by], [1, 'net', 0]);
  const short = fromMe({ vx: 0, vy: 2.2, vz: 1.2 }); run(short);
  assert.deepEqual([short.over.winner, short.over.reason, short.over.by], [1, 'short', 0]);
  const long = fromMe(aim({ x: 0, y: TABLE.halfL + .3 }, .42)); run(long);
  assert.deepEqual([long.over.winner, long.over.reason, long.over.by], [1, 'long', 0]);
  const wide = fromMe(aim({ x: TABLE.halfW + .25, y: .8 })); run(wide);
  assert.deepEqual([wide.over.winner, wide.over.reason, wide.over.by], [1, 'wide', 0]);
  // lo stesso vale per l'avversario
  const cpuLong = createRally({ server: 1, cpu: null }); cpuLong.hit(1, solveShot(cpuLong.ball, { x: 0, y: -TABLE.halfL - .3 }, .45)); run(cpuLong);
  assert.deepEqual([cpuLong.over.winner, cpuLong.over.reason, cpuLong.over.by], [0, 'long', 1]);
  assert.equal(cpuLong.incoming, null, 'una pallina che non arriva non apre la finestra');
});

test('servizio di chi gioca: la pallina si alza da sola, si colpisce in alto; senza swing si rialza, nessun fallo', () => {
  const r = createRally({ server: 0, cpu: null });
  assert.equal(r.phase, 'ready'); assert.equal(r.swing().ignored, true);
  let evs = run(r, x => x.phase === 'toss');
  assert.equal(evs.at(-1).type, 'toss'); assert.equal(r.incoming.serve, true);
  assert.ok(r.incoming.apex.z > RALLY.servePos[0].z + .3);
  evs = run(r, x => x.phase === 'ready');
  assert.equal(evs.at(-1).type, 'retoss'); assert.equal(r.over, null); assert.equal(r.hits, 0);
  run(r, x => x.phase === 'toss'); run(r, x => x.t >= x.incoming.t0);
  const res = r.swing({ strength: .5 });
  assert.equal(res.hit, true); assert.equal(res.dir, 0);
  evs = run(r, x => x.bounced === 1);
  assert.ok(evs.some(e => e.type === 'hit' && e.side === 0 && e.serve));
  assert.equal(evs.findLast(e => e.type === 'bounce').side, 1, 'il servizio rimbalza nel campo dell\'avversario');
  // uno swing a vuoto sul lancio non è un fallo
  const w = createRally({ server: 0, cpu: null }); run(w, x => x.phase === 'toss');
  assert.equal(w.swing({ t: w.incoming.t0 + .5 }).hit, false); run(w, x => x.phase === 'ready');
  assert.equal(w.over, null);
  // servizio troppo forte: fallo, punto all'avversario
  const f = createRally({ server: 0, cpu: null }); run(f, x => x.phase === 'toss'); run(f, x => x.t >= x.incoming.t0);
  f.swing({ strength: 1 }); run(f);
  assert.deepEqual([f.over.winner, f.over.reason], [1, 'long']);
});

test('con l\'avversario: serve da solo, risponde, e lo scambio finisce sempre con un vincitore e un motivo', () => {
  const cpu = createCpu({ level: 'normale', rng: createRng(5) }), seen = new Set();
  for (let k = 0; k < 60; k++){
    const r = createRally({ server: k % 2, cpu }); let cpuHits = 0;
    for (let i = 0; i < 240*90 && !r.over; i++){
      for (const e of r.step()) if (e.type === 'hit' && e.side === 1) cpuHits++;
      const inc = r.incoming;
      if (inc && !r.pending && r.t >= inc.t0) r.swing({ strength: .2 + (k % 7)*.1 });
    }
    assert.ok(r.over, `scambio ${k} senza fine`);
    assert.ok([0, 1].includes(r.over.winner) && [0, 1].includes(r.over.by));
    assert.ok(REASON_WORD[r.over.reason]); assert.ok(reasonText(r.over.reason, r.over.by).length > 3);
    assert.equal(r.over.winner, r.over.by === 0 ? 1 : 0, 'vince chi non ha sbagliato');
    if (k % 2 === 1) assert.ok(cpuHits >= 1, 'l\'avversario serve da solo');
    seen.add(r.over.reason);
  }
  assert.ok(seen.size >= 3, `motivi visti: ${[...seen]}`);
});

test('allenamento: la macchina lancia, la risposta buona chiude lo scambio; nessun avversario risponde', () => {
  const cpu = createCpu({ level: 'facile', rng: createRng(3) });
  for (let k = 0; k < 20; k++){
    const r = createRally({ feeder: true, cpu });
    assert.equal(r.server, 1);
    run(r, x => x.incoming && x.t >= x.incoming.t0);
    assert.ok(r.incoming, 'la macchina non sbaglia il lancio');
    r.swing({ strength: .5 }); run(r);
    assert.deepEqual([r.over.winner, r.over.reason], [0, 'returned']);
  }
  const miss = createRally({ feeder: true, cpu }); run(miss);
  assert.deepEqual([miss.over.winner, miss.over.reason], [1, 'missed']);
});

test('punteggio del gioco: a 11 con 2 di scarto, servizio ogni 2 punti e ogni punto ai vantaggi, al meglio di 3', () => {
  const mk = games => createPointsMatch({ players: ['p1', 'cpu'], target: 11, winBy: 2, games, serveEvery: 2, deuceServeEvery: 1, firstServer: 0 });
  const m = mk(3), servers = [];
  for (let i = 0; i < 8; i++){ servers.push(m.state.serverSide); m.point(i % 2); }
  assert.deepEqual(servers, [0, 0, 1, 1, 0, 0, 1, 1]);
  for (let i = 0; i < 12; i++) m.point(i % 2);                          // 10 pari
  assert.deepEqual(m.state.points, [10, 10]); assert.equal(m.state.deuce, true);
  const s0 = m.state.serverSide; m.point(0); assert.equal(m.state.serverSide, 1 - s0, 'ai vantaggi si cambia a ogni punto');
  m.point(1); assert.deepEqual(m.state.points, [11, 11]); assert.equal(m.state.over, false);
  m.point(0); m.point(0);
  assert.deepEqual(m.state.games, [1, 0]); assert.deepEqual(m.state.points, [0, 0]);
  assert.equal(m.state.serverSide, 1, 'nel secondo game serve per primo l\'altro');
  for (let i = 0; i < 11; i++) m.point(0);
  assert.equal(m.state.over, true); assert.equal(m.state.winner, 'p1'); assert.deepEqual(m.state.games, [2, 0]);
  const short = mk(1); for (let i = 0; i < 11; i++) short.point(1);
  assert.equal(short.state.over, true); assert.equal(short.state.winner, 'cpu');
});

test('una partita al meglio di 3 giocata tutta: scambi veri, punti, game, vincitore', () => {
  const cpu = createCpu({ level: 'facile', rng: createRng(11) }), noise = createRng(4);
  const m = createPointsMatch({ players: ['p1', 'cpu'], target: 11, winBy: 2, games: 3, serveEvery: 2, deuceServeEvery: 1 });
  let points = 0;
  while (!m.state.over && points < 200){
    const r = createRally({ server: m.state.serverSide, cpu }); let seen = null, at = 0;
    for (let i = 0; i < 240*90 && !r.over; i++){
      r.step();
      const inc = r.incoming;
      if (inc && inc !== seen){ seen = inc; at = inc.t0 + noise.normal(0, .08); }
      if (inc && !r.pending && r.t >= at) r.swing({ t: at, strength: noise.range(.15, .85) });
    }
    assert.ok(r.over); m.point(r.over.winner); points++;
  }
  const s = m.state;
  assert.equal(s.over, true); assert.equal(Math.max(...s.games), 2); assert.ok(s.games[0] + s.games[1] <= 3);
  assert.ok(points >= 22);
});
