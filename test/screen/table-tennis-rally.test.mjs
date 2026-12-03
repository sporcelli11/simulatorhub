// Tennis tavolo · lo scambio: chi vince il punto e perché, servizio, swing di chi gioca, e il punteggio a 11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRally, reasonText, REASON_WORD, RALLY } from '../../apps/screen/src/sports/table-tennis/sim/rally.js';
import { WINDOW, RHYTHM, createRhythm } from '../../apps/screen/src/sports/table-tennis/input/swing.js';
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

// uno swing con il telefono «a tempo» per le regole: in anticipo di quanto le persone anticipano (0,1 s)
const A = WINDOW.anticipationS;
const hitEv = evs => evs.find(e => e.type === 'hit' && e.side === 0);

test('swing troppo presto o troppo tardi: colpo a vuoto, poi il punto è «fuori tempo»', () => {
  const r = fromCpu();
  const res = r.swing({ t: r.incoming.t0 - WINDOW.earlyS.facile - .05 });
  assert.equal(res.hit, false); assert.equal(res.early, true);
  run(r);
  assert.equal(r.over.winner, 1); assert.equal(r.over.reason, 'timing'); assert.equal(r.over.by, 0);
  const late = fromCpu(); run(late, x => x.t > x.incoming.t0 + x.incoming.lateS + .02);
  const lr = late.swing(); assert.equal(lr.hit, false); assert.equal(lr.early, false); run(late);
  assert.equal(late.over.reason, 'timing');
});

test('dopo uno swing a vuoto si può riprovare: una pausa breve (0,16 s), poi lo swing buono colpisce', () => {
  const r = fromCpu(), t0 = r.incoming.t0;
  assert.equal(r.swing({ t: t0 - .7 }).hit, false);
  assert.equal(r.swing({ t: t0 - .6 }).ignored, true, 'dentro la pausa lo swing non conta');
  assert.equal(r.swing({ t: t0 - .7 + WINDOW.whiffCooldownMs/1000 + .01 }).hit, false, 'dopo la pausa conta di nuovo (ancora troppo presto)');
  run(r, x => x.t >= t0 - A);
  assert.equal(r.swing().hit, true);
  const evs = run(r, x => x.lastHitter === 0);
  assert.equal(r.lastHitter, 0); assert.ok(hitEv(evs));
});

test('swing in anticipo: resta in attesa e la pallina parte al contatto, mai al volo', () => {
  const r = fromCpu({ x: 0, y: -.9 }, .66), inc = r.incoming, t0 = inc.t0;
  assert.ok(t0 - .38 < inc.tBounce, 'lo swing arriva prima del rimbalzo');
  run(r, x => x.t >= t0 - .38);
  const res = r.swing();
  assert.equal(res.hit, true); assert.equal(res.held, true); assert.equal(res.grade, 'presto');
  assert.ok(r.pending); assert.equal(r.lastHitter, 1, 'la pallina non è ancora partita');
  const evs = run(r, x => x.lastHitter === 0);
  assert.ok(Math.abs(r.t - t0) < 2/240, `colpita al contatto: ${r.t} contro ${t0}`);
  assert.ok(r.t > inc.tBounce);
  assert.equal(hitEv(evs).grade, 'presto');
});

test('swing in ritardo: colpisce subito, finché la pallina è prendibile', () => {
  const r = fromCpu(), t0 = r.incoming.t0;
  run(r, x => x.t >= t0 + .08);
  const res = r.swing();
  assert.equal(res.hit, true); assert.equal(res.held, false); assert.equal(res.grade, 'tardi');
  const evs = run(r, x => x.lastHitter === 0);
  assert.ok(r.t - (t0 + .08) < 3/240, 'parte subito');
  assert.equal(hitEv(evs).kind, 'ok');
  // l'istante dello swing può essere poco nel passato (è il picco sul telefono, non l'arrivo del messaggio)
  const p = fromCpu(), tp = p.incoming.t0; run(p, x => x.t >= tp + .03);
  const pr = p.swing({ t: tp - A });
  assert.equal(pr.hit, true); assert.equal(pr.grade, 'perfetto'); assert.ok(Math.abs(pr.ecS) < 1e-9);
});

test('direzione = tempo × lato × mano: dritto di un destrimano in anticipo va incrociato (a sinistra), in ritardo lungolinea', () => {
  // [mano, lato del colpo, scarto corretto (s, > 0 in anticipo), segno atteso di x al rimbalzo]
  const cases = [];
  for (const hand of [1, -1]) for (const side of [1, -1]) for (const e of [.12, -.12]) cases.push([hand, side, e, -Math.sign(e)*side*hand]);
  for (const [hand, side, e, sign] of cases){
    const r = fromCpu({ x: 0, y: -.9 }, .66, { forehandDir: hand }), t0 = r.incoming.t0;
    run(r, x => x.t >= t0 - A - e);
    const res = r.swing({ t: t0 - A - e, power: .5, side });
    assert.equal(res.hit, true); assert.equal(res.grade, e > 0 ? 'presto' : 'tardi');
    const evs = run(r, x => x.bounced === 1 && x.lastHitter === 0);
    const hit = hitEv(evs), b = evs.findLast(ev => ev.type === 'bounce');
    assert.equal(hit.stroke, side); assert.equal(hit.kind, 'ok'); assert.equal(hit.dir, sign);
    assert.equal(b.side, 1); assert.equal(Math.sign(b.x), sign, `mano ${hand} lato ${side} scarto ${e}: x = ${b.x}`);
    assert.ok(Math.abs(b.x) < TABLE.halfW, 'dentro il tavolo');
    run(r); assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [0, 'missed', 1]);
  }
  // a tempo: quasi al centro, appena incrociato (dritto di un destrimano: poco a sinistra)
  const c = fromCpu(), tc = c.incoming.t0; run(c, x => x.t >= tc - A); c.swing({ t: tc - A, side: 1 });
  const hc = hitEv(run(c, x => x.lastHitter === 0));
  assert.equal(hc.grade, 'perfetto'); assert.equal(hc.dir, 0); assert.ok(hc.target.x < 0 && hc.target.x > -.1);
});

test('lato non letto: lo decide la posizione della pallina (e la mano)', () => {
  for (const [x, hand, side] of [[.35, 1, 1], [-.35, 1, -1], [.35, -1, -1], [-.35, -1, 1]]){
    const r = fromCpu({ x, y: -.9 }, .66, { forehandDir: hand }), t0 = r.incoming.t0;
    assert.equal(r.side, side, 'lato atteso già prima dello swing');
    run(r, v => v.t >= t0 - A); r.swing({ t: t0 - A });
    assert.equal(hitEv(run(r, v => v.lastHitter === 0)).stroke, side, `pallina a ${x}, mano ${hand}`);
    assert.equal(r.side, side, 'poi resta l\'ultimo lato giocato');
  }
});

test('molto in anticipo dentro la finestra: «presto», angolo estremo, la pallina finisce fuori di lato', () => {
  const r = fromCpu({ x: 0, y: -.9 }, .66), inc = r.incoming, e = WINDOW.earlyS.facile - .01;
  run(r, x => x.t >= inc.t0 - e);
  const res = r.swing({ side: 1 });
  assert.equal(res.hit, true); assert.equal(res.grade, 'presto'); assert.ok(res.tRaw > 1.37);
  run(r);
  assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [1, 'wide', 0]);
});

test('swing in attesa: lo sostituisce uno ≥ 1,15× più forte, o uno più vicino al momento giusto con ≥ 0,6× la forza', () => {
  const mk = () => { const r = fromCpu(), t0 = r.incoming.t0; run(r, x => x.t >= t0 - .35); return [r, t0]; };
  let [r, t0] = mk();
  assert.equal(r.swing({ t: t0 - .35, force: 600 }).held, true);
  const closer = r.swing({ t: t0 - .15, force: 400 });                 // più vicino, 0,67× la forza
  assert.equal(closer.hit, true); assert.equal(closer.replaced, true);
  assert.equal(r.swing({ t: t0 - .14, force: 200 }).kept, true, 'troppo debole (0,5×): resta quello di prima');
  [r, t0] = mk();
  r.swing({ t: t0 - .12, force: 500 });
  assert.equal(r.swing({ t: t0 - .3, force: 560 }).kept, true, 'più lontano e non abbastanza più forte');
  assert.equal(r.swing({ t: t0 - .3, force: 580 }).replaced, true, 'più lontano ma 1,16× più forte');
});

test('agitare a caso: gli swing in più dello scambio (anche con la pallina dall\'altra parte) mandano il colpo fuori', () => {
  // tre swing per scambio sono puliti (uno di prova, preparazione, colpo)
  const ok = fromCpu(), t0 = ok.incoming.t0;
  ok.swing({ t: t0 - .35, force: 300, side: 1 }); run(ok, x => x.t >= t0 - A); ok.swing({ t: t0 - A, force: 600, side: 1 });
  const h = hitEv(run(ok, x => x.lastHitter === 0));
  assert.equal(h.extra, 0); assert.equal(h.grade, 'perfetto'); assert.equal(h.dir, 0);
  // sei swing: tre in più → una finestra e mezza verso l'esterno → fuori di lato, anche con l'ultimo a tempo
  const m = createRally({ server: 1, cpu: null });
  for (let i = 0; i < 4; i++) assert.equal(m.swing().ignored, true);  // mentre serve l'avversario
  m.hit(1, solveShot(m.ball, { x: .1, y: -.9 }, .66));
  const tm = m.incoming.t0; m.swing({ t: tm - .3, side: 1 }); run(m, x => x.t >= tm - A); m.swing({ t: tm - A, side: 1 });
  assert.equal(m.swings, 6);
  const hm = hitEv(run(m, x => x.lastHitter === 0));
  assert.equal(hm.extra, 3); assert.equal(m.swings, 0, 'il conto riparte dal proprio colpo');
  run(m); assert.deepEqual([m.over.winner, m.over.reason, m.over.by], [1, 'wide', 0]);
});

test('ritmo di chi gioca: dopo 4 colpi la mediana degli scarti (× 0,8) si toglie dal tempo', () => {
  const rhythm = createRhythm();
  const shot = () => { const r = fromCpu({ x: .1, y: -.9 }, .66, { rhythm }), t0 = r.incoming.t0; run(r, x => x.t >= t0 - A - .1); const res = r.swing({ t: t0 - A - .1 }); run(r, x => x.lastHitter === 0); return res; };
  for (let i = 0; i < 4; i++){ const res = shot(); assert.equal(res.grade, 'presto', `colpo ${i + 1}: ancora senza correzione`); assert.ok(Math.abs(res.ecS - .1) < 1e-9); }
  assert.ok(Math.abs(rhythm.value - .08) < 1e-9);
  const res = shot();
  assert.ok(Math.abs(res.ecS - .02) < 1e-9); assert.equal(res.grade, 'perfetto', 'lo stesso anticipo ora è a tempo');
  // la correzione è limitata e riparte da zero con pochi colpi
  const big = createRhythm(); for (let i = 0; i < 8; i++) big.add(.5);
  assert.equal(big.value, RHYTHM.capS);
  const few = createRhythm(); for (let i = 0; i < 3; i++) few.add(.1);
  assert.equal(few.value, 0);
});

test('pallina lenta: finestre più larghe; pallina veloce: più strette (entro i limiti)', () => {
  const slow = fromCpu({ x: 0, y: -.8 }, .9), fast = fromCpu({ x: 0, y: -1.1 }, .4);
  assert.ok(slow.incoming.speed < fast.incoming.speed);
  assert.ok(slow.incoming.dirS > fast.incoming.dirS);
  for (const r of [slow, fast]){
    const k = r.incoming.dirS/WINDOW.dirS.facile;
    assert.ok(k >= WINDOW.speedMin - 1e-9 && k <= WINDOW.speedMax + 1e-9); assert.ok(Math.abs(r.incoming.lateS/WINDOW.lateS.facile - k) < 1e-9);
  }
  const d = fromCpu({ x: 0, y: -.9 }, .66, { level: 'difficile' }), f = fromCpu({ x: 0, y: -.9 }, .66, { level: 'facile' });
  assert.ok(d.incoming.dirS < f.incoming.dirS, 'a Difficile la finestra della direzione è più stretta');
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

test('servizio di chi gioca: la pallina si alza da sola; uno swing prima del punto più alto aspetta, dopo colpisce subito', () => {
  const r = createRally({ server: 0, cpu: null });
  assert.equal(r.phase, 'ready'); assert.equal(r.swing().ignored, true, 'troppo presto: non conta e non costa nulla');
  let evs = run(r, x => x.phase === 'toss');
  assert.equal(evs.at(-1).type, 'toss'); assert.equal(r.incoming.serve, true);
  assert.ok(r.incoming.apex.z > RALLY.servePos[0].z + .3);
  evs = run(r, x => x.phase === 'ready');
  assert.equal(evs.at(-1).type, 'retoss'); assert.equal(r.over, null); assert.equal(r.hits, 0);
  // swing durante la salita: in attesa fino al punto più alto
  run(r, x => x.phase === 'toss');
  const t0 = r.incoming.t0, res = r.swing({ power: .5 });
  assert.equal(res.hit, true); assert.equal(res.held, true); assert.equal(res.serve, true);
  evs = run(r, x => x.lastHitter === 0);
  assert.ok(Math.abs(r.t - t0) < 2/240, 'il servizio parte dal punto più alto');
  evs.push(...run(r, x => x.bounced === 1));
  assert.ok(evs.some(e => e.type === 'hit' && e.side === 0 && e.serve));
  assert.equal(evs.findLast(e => e.type === 'bounce').side, 1, 'il servizio rimbalza nel campo dell\'avversario');
  // swing poco prima del lancio: resta in attesa, la pallina si alza e parte dal punto più alto
  const q = createRally({ server: 0, cpu: null }); run(q, x => x.t >= RALLY.readyS[0] - .3);
  const qr = q.swing(); assert.equal(qr.hit, true); assert.equal(qr.queued, true); assert.ok(q.pending);
  run(q, x => x.lastHitter === 0); assert.equal(q.hits, 1);
  // swing dopo il punto più alto: colpisce subito; nessuno swing a vuoto sul lancio
  const w = createRally({ server: 0, cpu: null }); run(w, x => x.phase === 'toss'); run(w, x => x.t >= x.incoming.t0 + .15);
  const wr = w.swing(); assert.equal(wr.hit, true); assert.equal(wr.held, false);
  run(w, x => x.lastHitter === 0); assert.equal(w.hits, 1);
  // la forza non fa sbagliare il servizio: né il più forte né il più debole
  for (const power of [1, 0]){
    const f = createRally({ server: 0, cpu: null }); run(f, x => x.phase === 'toss'); f.swing({ power }); run(f);
    assert.deepEqual([f.over.winner, f.over.reason, f.over.by], [0, 'missed', 1], `forza ${power}`);
  }
});

test('forza nello scambio: solo gli estremi sbagliano (troppo forte lunga, troppo debole corta o in rete)', () => {
  const play = power => { const r = fromCpu(), t0 = r.incoming.t0; run(r, x => x.t >= t0 - A); r.swing({ t: t0 - A, power }); run(r); return r.over; };
  assert.deepEqual([play(1).winner, play(1).reason], [1, 'long']);
  assert.ok(['net', 'short'].includes(play(0).reason)); assert.equal(play(0).by, 0);
  for (const p of [.08, .3, .5, .8, .94]) assert.deepEqual([play(p).winner, play(p).reason, play(p).by], [0, 'missed', 1], `forza ${p}`);
});

test('con l\'avversario: serve da solo, risponde, e lo scambio finisce sempre con un vincitore e un motivo', () => {
  const cpu = createCpu({ level: 'normale', rng: createRng(5) }), seen = new Set();
  for (let k = 0; k < 60; k++){
    const r = createRally({ server: k % 2, cpu }); let cpuHits = 0;
    for (let i = 0; i < 240*90 && !r.over; i++){
      for (const e of r.step()) if (e.type === 'hit' && e.side === 1) cpuHits++;
      const inc = r.incoming;
      if (inc && !r.pending && r.t >= inc.t0 - A) r.swing({ power: .2 + (k % 7)*.1 });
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
    run(r, x => x.incoming && x.t >= x.incoming.t0 - A);
    assert.ok(r.incoming, 'la macchina non sbaglia il lancio');
    r.swing({ power: .5 }); run(r);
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
      if (inc && inc !== seen){ seen = inc; at = inc.t0 - A + noise.normal(0, .08); }
      if (inc && !r.pending && r.t >= at) r.swing({ t: at, power: noise.range(.15, .85) });
    }
    assert.ok(r.over); m.point(r.over.winner); points++;
  }
  const s = m.state;
  assert.equal(s.over, true); assert.equal(Math.max(...s.games), 2); assert.ok(s.games[0] + s.games[1] <= 3);
  assert.ok(points >= 22);
});
