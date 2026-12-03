// Pickleball · regole dello scambio: servizio dal basso in diagonale, due rimbalzi, cucina, rete, fuori, allenamento.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, STEP_S, launch, launchIntoNet, judgeServe } from '../../apps/screen/src/sports/pickleball/sim/physics.js';
import { createRally, planContact, RALLY, SERVE_DROP, reasonText, REASON_WORD } from '../../apps/screen/src/sports/pickleball/sim/rally.js';
import { createCpu } from '../../apps/screen/src/sports/pickleball/sim/cpu.js';
import { predict, createBall } from '../../apps/screen/src/sports/pickleball/sim/physics.js';
import { createRng } from '../../apps/screen/src/shared/rng.js';

/** avanza finché cond(r, eventi del passo) è vera; → tutti gli eventi */
function run(r, cond, maxS = 12){
  const all = [];
  for (let i = 0; i < maxS/STEP_S; i++){
    const evs = r.step(STEP_S); all.push(...evs);
    if (cond(r, evs)) return all;
  }
  assert.fail(`condizione mai raggiunta (fase ${r.phase}, t ${r.t.toFixed(2)})`);
}
const over = r => !!r.over;
const firstBounce = (r, evs) => evs.some(e => e.type === 'bounce' && e.first);
const shot = (r, target, T = 1.1, clear = .14) => launch(r.ball, target, T, clear);
/** servizio buono di chi gioca, fatto a mano, e primo rimbalzo */
function served(){
  const r = createRally({ server: 0, serveFrom: 1 });
  assert.equal(r.hit(0, shot(r, { x: -1.5, y: 4.8 }, 1.3, .3)), true);
  run(r, firstBounce);
  return r;
}

test('servizio di chi gioca: la palla cade, rimbalza, e lo swing la manda nel quadrato in diagonale', () => {
  for (const from of [1, -1]) for (const power of [.1, .5, .95]) for (const early of [.25, .1, 0, -.12]){
    const r = createRally({ server: 0, serveFrom: from });
    assert.equal(r.pos[0].x*from > 0, true, 'chi serve sta dal suo lato');
    assert.equal(r.pos[1].x*r.pos[0].x < 0, true, 'chi riceve sta in diagonale');
    let evs = run(r, x => x.phase === 'toss');
    assert.ok(evs.some(e => e.type === 'toss'));
    assert.ok(r.incoming.serve && r.incoming.t0 > r.t);
    run(r, x => x.t >= x.incoming.t0 - early);
    const res = r.swing({ power });
    assert.equal(res.hit, true);
    evs = run(r, firstBounce);
    const hit = evs.find(e => e.type === 'hit'), b = evs.find(e => e.type === 'bounce' && e.first);
    assert.ok(hit.serve && !hit.fault);
    assert.equal(judgeServe(b.x, b.y, 0, from), 'ok', `servizio da ${from}, forza ${power}, anticipo ${early}: rimbalzo ${b.x.toFixed(2)}, ${b.y.toFixed(2)}`);
    assert.equal(Math.sign(b.x), r.boxSign);
    assert.equal(r.over, null);
  }
});

test('servizio dal basso: si colpisce dopo il rimbalzo, sotto la vita', () => {
  assert.ok(SERVE_DROP.tHit > SERVE_DROP.tBounce && SERVE_DROP.tEnd > SERVE_DROP.tHit);
  assert.ok(SERVE_DROP.zHit > .25 && SERVE_DROP.zHit < .8, `altezza del colpo ${SERVE_DROP.zHit}`);
});

test('servizio: se non si colpisce la palla torna in mano, nessun fallo', () => {
  const r = createRally({ server: 0, serveFrom: 1 });
  const evs = run(r, (x, e) => e.some(v => v.type === 'retoss'));
  assert.ok(evs.some(e => e.type === 'toss'));
  assert.equal(r.over, null); assert.equal(r.phase, 'ready');
  run(r, x => x.phase === 'toss', 3);
  assert.equal(r.hits, 0);
});

test('servizio: uno swing fatto poco prima resta in attesa, uno troppo presto non conta', () => {
  const r = createRally({ server: 0, serveFrom: 1 });
  assert.deepEqual(r.swing({ power: .5 }), { ignored: true }, 'troppo presto');
  run(r, x => x.phase === 'ready' && x.t > RALLY.readyS[0] - .05);
  const res = r.swing({ power: .5 });
  assert.ok(res.hit && res.queued);
  const evs = run(r, firstBounce);
  assert.ok(evs.find(e => e.type === 'hit').serve);
});

test('servizio sbagliato: corto, quadrato sbagliato, lungo, largo, in rete', () => {
  const cases = [[{ x: -1.5, y: 1.4 }, 'kitchen'], [{ x: -1.5, y: COURT.kitchen - .01 }, 'kitchen'], [{ x: 1.5, y: 4.8 }, 'box'],
    [{ x: -1.5, y: 7.3 }, 'long'], [{ x: -3.6, y: 4.8 }, 'wide']];
  for (const [target, detail] of cases){
    const r = createRally({ server: 0, serveFrom: 1 });
    r.hit(0, shot(r, target, 1.3, .3));
    run(r, over);
    assert.deepEqual({ winner: r.over.winner, reason: r.over.reason, by: r.over.by, detail: r.over.detail }, { winner: 1, reason: 'serve', by: 0, detail });
  }
  const r = createRally({ server: 0, serveFrom: 1 });
  r.hit(0, launchIntoNet(r.ball, { x: -1.5, y: 3 }, .8));
  run(r, over);
  assert.deepEqual([r.over.winner, r.over.reason, r.over.detail], [1, 'serve', 'net']);
});

test('servizio buono non ripreso: punto a chi ha servito', () => {
  const r = served();
  run(r, over);
  assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [0, 'missed', 1]);
});

test('due rimbalzi: la risposta al servizio non si può prendere al volo', () => {
  const r = createRally({ server: 0, serveFrom: 1 });
  r.hit(0, shot(r, { x: -1.5, y: 4.8 }, 1.3, .3));
  run(r, x => x.ball.y > 3);
  assert.equal(r.bounced, 0);
  assert.equal(r.hit(1, shot(r, { x: 0, y: -5 })), false);
  assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [0, 'twoBounce', 1]);
});

test('due rimbalzi: anche il terzo colpo deve aspettare il rimbalzo, dal quarto si può al volo', () => {
  const r = served();
  assert.equal(r.hit(1, shot(r, { x: 0, y: -5 }, 1.3)), true);
  run(r, x => x.ball.y < -3);
  assert.equal(r.bounced, 0);
  assert.equal(r.hit(0, shot(r, { x: 0, y: 5 })), false);
  assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [1, 'twoBounce', 0]);

  const q = served();
  q.hit(1, shot(q, { x: 0, y: -5 }, 1.3)); run(q, firstBounce);
  assert.equal(q.hit(0, shot(q, { x: 0, y: 5.5 }, 1.3)), true);      // terzo colpo, dopo il rimbalzo
  run(q, x => x.ball.y > 3);
  assert.equal(q.bounced, 0);
  assert.equal(q.hit(1, shot(q, { x: 0, y: -5 })), true, 'quarto colpo al volo, fuori dalla cucina: buono');
  assert.equal(q.over, null); assert.equal(q.hits, 4);
});

test('cucina: niente colpi al volo vicino alla rete, dopo il rimbalzo sì', () => {
  const start = () => { const r = served(); r.hit(1, shot(r, { x: 0, y: -5 }, 1.3)); run(r, firstBounce); r.hit(0, shot(r, { x: 0, y: 1.4 }, 1.4, .3)); return r; };
  const r = start();
  run(r, x => x.ball.y > .8);
  assert.equal(r.bounced, 0);
  assert.equal(r.hit(1, shot(r, { x: 0, y: -4 }, 1.2)), false);
  assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [0, 'kitchen', 1]);
  // la stessa palla, lasciata rimbalzare, si può giocare dentro la cucina
  const q = start();
  run(q, firstBounce);
  assert.ok(Math.abs(q.ball.y) < COURT.kitchen);
  assert.equal(q.hit(1, shot(q, { x: 0, y: -4 }, 1.2, .2)), true);
  assert.equal(q.over, null);
});

test('scambio: rete, lunga, larga, nel proprio campo, secondo rimbalzo', () => {
  const cases = [[r => shot(r, { x: 0, y: -7.4 }, 1.3), 'long'], [r => shot(r, { x: 3.7, y: -4 }, 1.3), 'wide'],
    [r => launchIntoNet(r.ball, { x: 0, y: -3 }, .8), 'net'], [r => ({ vx: 0, vy: 0, vz: 2 }), 'short']];
  for (const [mk, reason] of cases){
    const r = served();
    r.hit(1, mk(r)); run(r, over);
    assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [0, reason, 1]);
  }
  const r = served();
  r.hit(1, shot(r, { x: 1, y: -5 }, 1.3)); run(r, over);
  assert.deepEqual([r.over.winner, r.over.reason, r.over.by], [1, 'missed', 0], 'palla buona non ripresa');
});

test('la palla sulla linea di fondo è buona', () => {
  const r = served();
  r.hit(1, shot(r, { x: 0, y: -COURT.halfL }, 1.4)); run(r, over);
  assert.equal(r.over.winner, 1);
});

test('chi gioca: lo swing a tempo rimanda la palla nel campo, quello molto in anticipo è a vuoto', () => {
  const r = served();
  r.hit(1, shot(r, { x: .6, y: -5 }, 1.3));
  const inc = r.incoming;
  assert.ok(inc && !inc.volley && inc.t0 > inc.tBounce && inc.tEnd > inc.t0, 'si colpisce dopo il rimbalzo');
  assert.ok(r.mark && Math.abs(r.mark.y + 5) < .1, 'segno del rimbalzo');
  run(r, x => x.t >= inc.t0 - .1);
  const res = r.swing({ power: .55 });
  assert.equal(res.hit, true); assert.ok(Math.abs(res.tRaw) < .2);
  const evs = run(r, firstBounce);
  const h = evs.find(e => e.type === 'hit' && e.side === 0), b = evs.find(e => e.type === 'bounce' && e.first);
  assert.equal(h.kind, 'drive'); assert.ok(b.side === 1 && b.in);
  assert.ok(Math.abs(r.pos[0].x - .6) < 1.2, 'la racchetta è andata sulla palla da sola');

  const q = served();
  q.hit(1, shot(q, { x: .6, y: -5 }, 1.3));
  run(q, x => x.t >= x.incoming.t0 - .75);
  const w = q.swing({ power: .5 });
  assert.equal(w.hit, false); assert.equal(w.early, true);
  run(q, over);
  assert.deepEqual([q.over.winner, q.over.reason], [1, 'timing']);
});

test('chi gioca: in anticipo va da una parte, in ritardo dall\'altra; piano = corta nella cucina; forte troppo = lunga', () => {
  const go = (lead, power, extra = {}) => {
    const r = served();
    r.hit(1, shot(r, { x: 0, y: -5 }, 1.3));
    run(r, x => x.t >= x.incoming.t0 - lead);
    r.swing({ power, side: 1, ...extra });
    const evs = run(r, (x, e) => e.some(v => v.type === 'bounce' || v.type === 'net'));
    return { b: evs.find(e => e.type === 'bounce'), h: evs.find(e => e.type === 'hit' && e.side === 0) };
  };
  const early = go(.1 + .12, .55), late = go(.1 - .12, .55), centre = go(.1, .55);
  assert.ok(Math.abs(centre.b.x) < .5, `a tempo: al centro (${centre.b.x})`);
  assert.ok(early.b.x*late.b.x < 0 && Math.abs(early.b.x) > .9 && Math.abs(late.b.x) > .9, `anticipo ${early.b.x}, ritardo ${late.b.x}`);
  assert.ok(early.b.x < 0, 'dritto di un destro in anticipo: incrociato, a sinistra');
  const soft = go(.1, .15);
  assert.equal(soft.h.kind, 'dink'); assert.ok(soft.b.side === 1 && soft.b.kitchen, 'palla corta: cade nella cucina');
  const hard = go(.1, .995);
  assert.equal(hard.h.kind, 'long'); assert.ok(hard.b.y > COURT.halfL);
  const lob = go(.1, .6, { lift: true });
  assert.equal(lob.h.kind, 'lob'); assert.ok(lob.b.in && lob.b.y > 4.5);
});

test('planContact: dopo il rimbalzo vicino al colmo; al volo solo a rete, mai dentro la cucina', () => {
  const from = { x: 0, y: 6, z: .9 }, v = launch(from, { x: .5, y: -4.5 }, 1.2);
  const p = predict(createBall({ ...from, ...v }));
  const c = planContact(p, 0);
  assert.ok(!c.volley && c.t > p.tBounce && c.t < p.tSecond && c.y < -4.5 && c.z > .25);
  const vol = planContact(p, 0, { mayVolley: true, atNet: true });
  assert.ok(vol.volley && vol.t < p.tBounce);
  assert.ok(Math.abs(vol.y) >= COURT.kitchen + .2, `al volo fuori dalla cucina (y ${vol.y})`);
  assert.equal(planContact(p, 0, { mayVolley: false, atNet: true }).volley, false);
  assert.equal(planContact(p, 1), null, 'non è una palla dell\'altro lato');
  const out = predict(createBall({ ...from, ...launch(from, { x: 0, y: -7.5 }, 1.2) }));
  assert.equal(planContact(out, 0), null, 'la palla che esce si lascia andare');
});

test('allenamento: la macchina non sbaglia mai e la risposta buona chiude lo scambio', () => {
  const cpu = createCpu({ level: 'facile', rng: createRng(5) });
  let returned = 0;
  for (let i = 0; i < 40; i++){
    const r = createRally({ feeder: true, cpu, level: 'facile' });
    let swung = false;
    run(r, x => {
      if (!swung && i % 2 === 0 && x.incoming && x.t >= x.incoming.t0 - .1){ x.swing({ power: .5 }); swung = true; }
      return !!x.over;
    });
    assert.equal(r.over.by, 0, `la macchina ha sbagliato: ${r.over.reason}`);
    if (i % 2 === 0){ if (r.over.reason === 'returned') returned++; } else assert.equal(r.over.reason, 'missed');
  }
  assert.ok(returned >= 17, `risposte buone ${returned}/20`);
});

test('partita vera: stesso seme, stesso scambio; lo scambio finisce sempre', () => {
  const once = seed => {
    const cpu = createCpu({ level: 'normale', rng: createRng(seed) }), out = [];
    for (let k = 0; k < 6; k++){
      const r = createRally({ server: k % 2, serveFrom: k % 3 ? 1 : -1, cpu, level: 'normale' });
      let done = null;
      run(r, x => {
        const inc = x.incoming;
        if (inc && done !== inc && x.t >= inc.t0 - .1){ x.swing({ power: .3 + .1*(k % 4) }); done = inc; }
        return !!x.over;
      }, 120);
      out.push([r.over.winner, r.over.reason, r.over.by, r.over.hits, +r.t.toFixed(4)]);
    }
    return out;
  };
  assert.deepEqual(once(42), once(42));
  assert.notDeepEqual(once(42), once(43));
});

test('parole per il punto: semplici, per tutti i motivi', () => {
  for (const reason of Object.keys(REASON_WORD)) for (const by of [0, 1]){
    const t = reasonText(reason, by, reason === 'serve' ? 'kitchen' : null);
    assert.ok(t.length > 3, reason);
    assert.ok(!/lancia|lascia|cima del telefono/i.test(t));
  }
  assert.match(reasonText('serve', 0, 'box'), /diagonale/);
  assert.match(reasonText('kitchen', 0), /rimbalzare/);
});
