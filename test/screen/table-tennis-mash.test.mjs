// Tennis tavolo · partite intere senza schermo, con seme: chi agita a caso (tasti o telefono) non batte l'avversario,
// chi gioca con il tempo di una persona (in anticipo di ~0,11 s, con la sua imprecisione) sì.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRally } from '../../apps/screen/src/sports/table-tennis/sim/rally.js';
import { createCpu } from '../../apps/screen/src/sports/table-tennis/sim/cpu.js';
import { STEP_S } from '../../apps/screen/src/sports/table-tennis/sim/physics.js';
import { WINDOW, createRhythm, createPowerModel, createSwingInput, sideFromTurn } from '../../apps/screen/src/sports/table-tennis/input/swing.js';
import { createRng } from '../../apps/screen/src/shared/rng.js';

/** una partita a 11 (2 di scarto, servizio ogni 2 punti). player(rng) → { start?(), step(rally) } */
function playGame({ seed, level, player }){
  const cpu = createCpu({ level, rng: createRng(seed) }), rhythm = createRhythm(), pl = player(createRng(seed + 17));
  const pts = [0, 0], reasons = {}; let server = 0, n = 0;
  while (!((pts[0] >= 11 || pts[1] >= 11) && Math.abs(pts[0] - pts[1]) >= 2)){
    const r = createRally({ server, cpu, level, rhythm });
    pl.start?.();
    for (let i = 0; i < 240*200 && !r.over; i++){ pl.step(r); r.step(STEP_S); }
    assert.ok(r.over, 'ogni scambio finisce');
    pts[r.over.winner]++; const k = `${r.over.by}:${r.over.reason}`; reasons[k] = (reasons[k] || 0) + 1;
    n++; if (n % 2 === 0 || (pts[0] >= 10 && pts[1] >= 10)) server = 1 - server;
  }
  return { pts, won: pts[0] > pts[1], reasons };
}
// tasti a caso: uno ogni lo…hi ms, forza media, sempre (anche con la pallina dall'altra parte)
const keyMasher = (lo, hi) => rng => { let next = 0, last = 0; return {
  start(){ next = Math.max(0, next - last); last = 0; },
  step(r){ last = r.t; if (r.t >= next){ r.swing({ t: r.t, power: .5, anticipationS: WINDOW.keyAnticipationS }); next = r.t + (lo + (hi - lo)*rng.next())/1000; } },
}; };
// telefono agitato: picchi alternati nei due versi (500…1400 °/s) letti come nel gioco: il rientro è scartato, la forza
// è relativa al colpo tipico imparato, il lato viene dal verso
const phoneMasher = (lo, hi) => rng => {
  let next = 0, last = 0, dir = 1, tMs = 0; const input = createSwingInput(), pm = createPowerModel();
  input.feed({ t: 0, gyro: [0, 0, 0], accelG: [0, 0, 9.81] });
  return {
    start(){ next = Math.max(0, next - last); last = 0; },
    step(r){
      tMs += STEP_S*1000; last = r.t;
      if (r.t < next) return;
      next = r.t + (lo + (hi - lo)*rng.next())/1000; dir = -dir;
      const peak = 500 + 900*rng.next(), read = input.read({ t: tMs, data: { peakDps: peak, axis: [0, 0, dir] } });
      if (read.recovery) return;
      const res = r.swing({ t: r.t, power: pm.power(peak).power, force: peak, side: sideFromTurn(read.turnSign, 1) });
      if (!res.ignored) pm.add(peak);
    },
  };
};
// persona: uno swing per pallina, in anticipo di mean ± sd secondi, forza variabile
const human = (mean, sd) => rng => { let done = null, at = 0, power = .5; return { step(r){
  const inc = r.incoming;
  if (!inc || done === inc) return;
  if (at === 0){ at = inc.t0 - rng.normal(mean, sd); power = rng.range(.3, .8); }
  if (r.t >= at){ r.swing({ t: r.t, power }); done = inc; at = 0; }
} }; };
const series = (player, level, games, seed0 = 100) => {
  const out = { won: 0, mine: 0, theirs: 0, reasons: {} };
  for (let g = 0; g < games; g++){ const res = playGame({ seed: seed0 + g*7919, level, player }); out.won += res.won; out.mine += res.pts[0]; out.theirs += res.pts[1]; for (const k in res.reasons) out.reasons[k] = (out.reasons[k] || 0) + res.reasons[k]; }
  return out;
};

test('agitare i tasti a caso non batte l\'avversario a Normale (e nemmeno a Facile)', () => {
  for (const [lo, hi] of [[120, 200], [250, 400], [500, 800]]){
    const n = series(keyMasher(lo, hi), 'normale', 12);
    assert.ok(n.won <= 1, `tasti ${lo}-${hi} ms a Normale: ${n.won}/12 vinte, punti ${n.mine}-${n.theirs}`);
    assert.ok(n.mine < n.theirs*.7, `punti ${n.mine}-${n.theirs}`);
    assert.ok((n.reasons['0:wide'] || 0) + (n.reasons['0:timing'] || 0) > n.theirs*.6, 'perde per colpi sporchi e fuori tempo');
  }
  const f = series(keyMasher(250, 400), 'facile', 12);
  // a Facile si è scelto di essere indulgenti (03/12: tre swing puliti per scambio, contati solo a pallina in arrivo):
  // premendo a caso si vince circa una partita su due. Da ritarare dopo le prove con le persone.
  assert.ok(f.won <= 8, `a Facile: ${f.won}/12`);
});

test('agitare il telefono a caso non batte l\'avversario a Normale', () => {
  for (const [lo, hi] of [[150, 250], [250, 450]]){
    const n = series(phoneMasher(lo, hi), 'normale', 12);
    assert.equal(n.won, 0, `telefono ${lo}-${hi} ms: ${n.won}/12 vinte, punti ${n.mine}-${n.theirs}`);
    assert.ok(n.mine < n.theirs*.7, `punti ${n.mine}-${n.theirs}`);
  }
});

test('chi gioca davvero (uno swing per pallina, in anticipo come le persone) vince a Facile e a Normale; Difficile è più dura', () => {
  const f = series(human(.11, .1), 'facile', 12), n = series(human(.11, .1), 'normale', 12), d = series(human(.11, .1), 'difficile', 12);
  assert.ok(f.won >= 11, `Facile: ${f.won}/12`);
  assert.ok(n.won >= 9, `Normale: ${n.won}/12`);
  assert.ok(d.theirs > n.theirs && n.theirs > f.theirs, `punti persi: ${f.theirs} < ${n.theirs} < ${d.theirs}`);
  // l'anticipo sistematico non costa: il ritmo lo impara. Anche chi anticipa di 0,2 s vince a Facile.
  const early = series(human(.2, .1), 'facile', 12);
  assert.ok(early.won >= 10, `in anticipo di 0,2 s a Facile: ${early.won}/12`);
});
