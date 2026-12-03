// Golf · dal telefono al colpo: mira inclinando, «pronto» prima dello swing (gli swing di prova non contano), forza dal
// picco rispetto allo swing tipico, faccia dalla rotazione attorno all'asse lungo, putt dolce letto dai campioni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SWING, POWER, CHARGE, TWIST_SIGN, DOWN_SIGN, powerFromPeak, puttPowerFromPeak, sideFromTwist, aimRateFromRoll, createPowerModel, createSwingInput, chargeFromHold, powerWord, sideWord } from '../../apps/screen/src/sports/golf/input/swing.js';

const G = 9.81, DT = 1000/60;
const peak = (dps, t, axis = [1, 0, 0]) => ({ kind: 'angular-peak', phase: 'peak', t, confidence: .8, reasons: [], data: { peakDps: dps, angleDeg: 80, durMs: 200, axis } });
const upright = (rollDeg = 0) => [-G*Math.sin(rollDeg*Math.PI/180), G*Math.cos(rollDeg*Math.PI/180), 0];
const DOWN = [0, G*DOWN_SIGN, 0];
// alimenta campioni a 60 Hz da t0 per ms; gyro può essere una funzione del tempo trascorso
function run(inp, t0, ms, accelG, gyro = [0, 0, 0]){
  const ev = [];
  let t = t0;
  for (; t <= t0 + ms + 1e-6; t += DT) ev.push(...inp.feed({ t, gyro: typeof gyro === 'function' ? gyro(t - t0) : gyro, accelG }));
  return { ev, t };
}
const types = ev => ev.map(e => e.type);
function addressed(mode = 'full'){
  const inp = createSwingInput(); inp.setMode(mode); inp.setEnabled(true);
  const { ev, t } = run(inp, 0, SWING.addrHoldMs + 60, DOWN);
  assert.deepEqual(types(ev), ['ready']);
  return { inp, t };
}

test('forza: crescente con il picco, relativa allo swing tipico, limitata', () => {
  let prev = -1;
  for (let d = 0; d <= 2000; d += 25){ const p = powerFromPeak(d, 650); assert.ok(p >= prev && p >= POWER.minPower && p <= 1); prev = p; }
  assert.ok(Math.abs(powerFromPeak(650, 650) - POWER.refPower) < 1e-9, 'lo swing tipico vale la forza di riferimento');
  assert.equal(powerFromPeak(5000, 650), 1);
  assert.equal(powerFromPeak(NaN, 650), POWER.minPower);
  assert.ok(powerFromPeak(500, 500) > powerFromPeak(500, 800), 'stesso swing, giocatore più forte: vale meno');
  assert.ok(powerFromPeak(325, 650) < .5);
});

test('putt: scala molto più dolce di uno swing pieno', () => {
  let prev = -1;
  for (let d = 0; d <= 800; d += 10){ const p = puttPowerFromPeak(d); assert.ok(p >= prev && p <= 1); prev = p; }
  assert.ok(puttPowerFromPeak(120) > .1 && puttPowerFromPeak(120) < .3);
  assert.equal(puttPowerFromPeak(POWER.puttFullDps), 1);
  assert.equal(puttPowerFromPeak(10), POWER.puttMinPower);
  // un pendolo lento che per lo swing pieno sarebbe quasi nulla
  assert.ok(powerFromPeak(120, 650) <= .16);
});

test('swing tipico: mediana dei primi tre colpi pieni, poi fermo', () => {
  const m = createPowerModel();
  assert.equal(m.ref, POWER.refDps); assert.equal(m.fixed, false);
  m.seed(900); assert.equal(m.ref, 900);
  assert.equal(m.add(100), false, 'un movimento debole non entra');
  m.add(500); assert.equal(m.ref, 500);
  m.add(700); m.add(600);
  assert.equal(m.ref, 600); assert.equal(m.fixed, true);
  assert.equal(m.add(1500), false); assert.equal(m.ref, 600, 'dopo i primi colpi non cambia più');
  assert.ok(m.power(900) > m.power(600), 'uno swing più deciso vale di più');
  const tiny = createPowerModel(); tiny.add(240); assert.equal(tiny.ref, POWER.refMinDps, 'mai sotto il minimo');
  m.reset(); assert.equal(m.count, 0);
});

test('faccia: zona morta larga, segno in un solo numero, limite', () => {
  assert.equal(sideFromTwist(0), 0); assert.equal(sideFromTwist(SWING.twistDeadDeg), 0); assert.equal(sideFromTwist(-9), 0);
  assert.equal(Math.sign(sideFromTwist(30)), TWIST_SIGN); assert.equal(sideFromTwist(30), -sideFromTwist(-30));
  assert.equal(Math.abs(sideFromTwist(300)), 1);
  assert.ok(Math.abs(sideFromTwist(25)) < Math.abs(sideFromTwist(40)));
  assert.equal(sideWord(.5), 'curva a destra'); assert.equal(sideWord(-.5), 'curva a sinistra'); assert.equal(sideWord(0), 'dritto');
  assert.equal(powerWord(.2), 'piano'); assert.equal(powerWord(.95), 'pieno');
});

test('mira: inclinando a destra la mira gira a destra, a telefono dritto resta ferma', () => {
  assert.equal(aimRateFromRoll(0), 0); assert.equal(aimRateFromRoll(SWING.aimDeadDeg), 0);
  assert.ok(aimRateFromRoll(20) > 0 && aimRateFromRoll(-20) < 0);
  assert.equal(aimRateFromRoll(30), SWING.aimRateDps); assert.equal(aimRateFromRoll(45), SWING.aimRateDps);
  assert.equal(aimRateFromRoll(80), 0, 'telefono di lato: non è una mira');
  const inp = createSwingInput(); inp.setEnabled(true);
  run(inp, 0, 1000, upright(0));
  assert.equal(inp.aim, 0); assert.equal(inp.aimSeen, false);
  let r = run(inp, 1100, 1000, upright(30));
  assert.ok(Math.abs(inp.aim - SWING.aimRateDps) < 1, `un secondo tutto inclinato: ${inp.aim.toFixed(1)}°`);
  assert.equal(inp.aimSeen, true);
  const kept = inp.aim;
  r = run(inp, r.t + DT, 800, upright(0));
  assert.equal(inp.aim, kept, 'rimesso dritto, la mira resta');
  r = run(inp, r.t + DT, 500, upright(-30));
  assert.ok(inp.aim < kept);
  // durante un movimento veloce la mira non si sposta
  const before = inp.aim;
  r = run(inp, r.t + DT, 400, upright(30), [0, 0, 300]);
  assert.equal(inp.aim, before);
  // limite
  run(inp, r.t + DT, 20000, upright(30));
  assert.equal(inp.aim, SWING.aimMaxDeg);
  // spento: niente mira
  const off = createSwingInput(); run(off, 0, 1000, upright(30)); assert.equal(off.aim, 0);
});

test('pronto: serve il telefono fermo verso il basso per ~0,6 s', () => {
  const inp = createSwingInput(); inp.setEnabled(true);
  let r = run(inp, 0, SWING.addrHoldMs - 100, DOWN);
  assert.equal(inp.ready, false, 'non ancora');
  r = run(inp, r.t, 200, DOWN);
  assert.deepEqual(types(r.ev), ['ready']); assert.equal(inp.ready, true);
  // dritto: mai pronto
  const up = createSwingInput(); up.setEnabled(true);
  assert.deepEqual(run(up, 0, 2000, upright(0)).ev, []); assert.equal(up.ready, false);
  // verso il basso ma in movimento: mai pronto
  const mv = createSwingInput(); mv.setEnabled(true);
  assert.deepEqual(run(mv, 0, 2000, DOWN, [0, 0, 90]).ev, []);
  // un movimento a metà fa ripartire il conto
  const br = createSwingInput(); br.setEnabled(true);
  let q = run(br, 0, 400, DOWN); q = run(br, q.t, 60, DOWN, [200, 0, 0]); q = run(br, q.t, 400, DOWN);
  assert.equal(br.ready, false); q = run(br, q.t, 300, DOWN); assert.equal(br.ready, true);
  // di traverso (steso sul tavolo): mai pronto
  const fl = createSwingInput(); fl.setEnabled(true);
  assert.deepEqual(run(fl, 0, 2000, [0, 0, G]).ev, []);
});

test('lo swing di prova non conta: senza «pronto» il candidato non diventa un colpo', () => {
  const inp = createSwingInput(); inp.setEnabled(true);
  let r = run(inp, 0, 500, upright(0));
  assert.deepEqual(inp.cand(peak(800, r.t)), [{ type: 'practice', peakDps: 800 }]);
  r = run(inp, r.t + DT, 1500, upright(0));
  assert.deepEqual(r.ev, []); assert.deepEqual(inp.flush(), []);
  // spento del tutto (palla in volo, menu): nemmeno «prova»
  inp.setEnabled(false);
  assert.deepEqual(inp.cand(peak(800, r.t)), []);
});

test('pronto, poi swing con caricamento: un colpo solo, con forza e faccia', () => {
  const { inp, t } = addressed();
  // caricamento all'indietro (asse −x) e poi discesa (asse +x) con rotazione attorno all'asse lungo
  let r = run(inp, t, 400, DOWN, () => [-150, 0, 0]);
  r = run(inp, r.t, 150, DOWN, ms => [800*Math.sin(Math.PI*ms/150), 200, 0]);
  const tp = r.t - 75;
  assert.deepEqual(inp.cand(peak(800, tp)), [], 'il colpo parte dopo l\'accompagnamento');
  assert.equal(inp.pending, true);
  r = run(inp, r.t, SWING.twistAfterMs + 40, DOWN, [0, 200, 0]);
  const shots = r.ev.filter(e => e.type === 'shot');
  assert.equal(shots.length, 1);
  assert.equal(shots[0].mode, 'full'); assert.equal(shots[0].peakDps, 800);
  assert.ok(shots[0].twistDeg > 30 && shots[0].twistDeg < 80, `rotazione ${shots[0].twistDeg.toFixed(0)}°`);
  assert.equal(Math.sign(shots[0].side), TWIST_SIGN);
  assert.equal(inp.ready, false, 'un colpo per ogni «pronto»');
  // un secondo swing subito dopo è di nuovo «prova»
  assert.equal(inp.cand(peak(900, r.t))[0].type, 'practice');
});

test('swing senza rotazione del polso: dritto', () => {
  const { inp, t } = addressed();
  let r = run(inp, t, 400, DOWN, [-150, 0, 0]);
  r = run(inp, r.t, 150, DOWN, [700, 3, 0]);
  inp.cand(peak(700, r.t - 60));
  r = run(inp, r.t, 300, DOWN);
  const s = r.ev.find(e => e.type === 'shot');
  assert.ok(s); assert.equal(s.side, 0);
});

test('caricamento veloce: il primo picco aspetta, il colpo vero è il secondo (verso opposto)', () => {
  const { inp, t } = addressed();
  // caricamento veloce: picco sull'asse −x senza nulla prima
  let r = run(inp, t, 200, DOWN, [-300, 0, 0]);
  assert.deepEqual(inp.cand(peak(300, r.t - 100, [-1, 0, 0])), []);
  r = run(inp, r.t, 250, DOWN, [700, 0, 0]);
  assert.deepEqual(r.ev, [], 'il primo picco non è ancora partito');
  inp.cand(peak(900, r.t - 100, [1, 0, 0]));
  r = run(inp, r.t, 400, DOWN);
  const shots = r.ev.filter(e => e.type === 'shot');
  assert.equal(shots.length, 1); assert.equal(shots[0].peakDps, 900);
});

test('swing in avanti soltanto: parte lo stesso, dopo una breve attesa', () => {
  const { inp, t } = addressed();
  let r = run(inp, t, 150, DOWN, [600, 0, 0]);
  inp.cand(peak(600, r.t - 75));
  r = run(inp, r.t, SWING.backWaitMs - 200, DOWN);
  assert.deepEqual(r.ev, []);
  r = run(inp, r.t, 400, DOWN);
  assert.equal(r.ev.filter(e => e.type === 'shot').length, 1);
  // e se i campioni non arrivano più, flush() chiude il colpo
  const b = addressed();
  b.inp.cand(peak(600, b.t + 50));
  const f = b.inp.flush();
  assert.equal(f.length, 1); assert.equal(f[0].type, 'shot'); assert.equal(f[0].peakDps, 600);
  assert.deepEqual(b.inp.flush(), []);
});

test('candidato troppo debole dopo «pronto»: niente colpo, si resta pronti', () => {
  const { inp, t } = addressed();
  assert.deepEqual(inp.cand(peak(150, t)), []);
  assert.equal(inp.pending, false); assert.equal(inp.ready, true);
});

test('telefono rimesso dritto e calmo: si torna a mirare, e lo swing dopo è di prova', () => {
  const { inp, t } = addressed();
  let r = run(inp, t, 300, upright(0), [200, 0, 0]);            // lo alzo
  r = run(inp, r.t, SWING.cancelUpMs + 80, upright(0));
  assert.deepEqual(types(r.ev), ['unready']); assert.equal(inp.ready, false);
  assert.equal(inp.cand(peak(800, r.t))[0].type, 'practice');
  r = run(inp, r.t + DT, 500, upright(30));
  assert.ok(inp.aim > 3, 'si può di nuovo mirare');
});

test('putt: un pendolo lento, indietro e avanti, è un colpo dolce letto dai campioni', () => {
  const { inp, t } = addressed('putt');
  let r = run(inp, t, 350, DOWN, [-60, 0, 0]);                  // indietro
  r = run(inp, r.t, 300, DOWN, ms => [140*Math.sin(Math.PI*ms/300), 0, 0]);   // avanti
  assert.equal(r.ev.length, 0);
  r = run(inp, r.t, SWING.puttEndMs + 60, DOWN);
  const s = r.ev.filter(e => e.type === 'shot');
  assert.equal(s.length, 1); assert.equal(s[0].mode, 'putt'); assert.equal(s[0].side, 0);
  assert.ok(s[0].peakDps > 125 && s[0].peakDps <= 140);
  assert.ok(puttPowerFromPeak(s[0].peakDps) < .35);
  assert.equal(inp.ready, false);
});

test('putt: il solo caricamento aspetta il ritorno; il colpo è il movimento che segue', () => {
  const { inp, t } = addressed('putt');
  let r = run(inp, t, 300, DOWN, [-70, 0, 0]);                  // indietro e fermo in cima
  r = run(inp, r.t, 400, DOWN);
  assert.deepEqual(r.ev, [], 'il caricamento da solo non colpisce subito');
  r = run(inp, r.t, 250, DOWN, [180, 0, 0]);                    // avanti
  r = run(inp, r.t, 400, DOWN);
  const s = r.ev.filter(e => e.type === 'shot');
  assert.equal(s.length, 1); assert.equal(s[0].peakDps, 180);
});

test('putt: un solo movimento in avanti conta, dopo una breve attesa; un tremolio no', () => {
  const a = addressed('putt');
  let r = run(a.inp, a.t, 250, DOWN, [100, 0, 0]);
  r = run(a.inp, r.t, SWING.puttEndMs + SWING.puttWaitMs + 150, DOWN);
  assert.equal(r.ev.filter(e => e.type === 'shot').length, 1);
  const b = addressed('putt');
  r = run(b.inp, b.t, 60, DOWN, [45, 0, 0]);                    // tremolio: pochi gradi
  r = run(b.inp, r.t, 2000, DOWN);
  assert.deepEqual(r.ev, []); assert.equal(b.inp.ready, true);
  // in modalità putt il candidato del telefono non spara un secondo colpo
  const c = addressed('putt');
  assert.deepEqual(c.inp.cand(peak(400, c.t)), []);
});

test('accensione e modalità: riaccendere chiede un nuovo «pronto»', () => {
  const { inp, t } = addressed();
  inp.setEnabled(false); inp.setEnabled(true);
  assert.equal(inp.ready, false);
  inp.aim = 999; assert.equal(inp.aim, SWING.aimMaxDeg);
  inp.setMode('putt'); assert.equal(inp.mode, 'putt'); inp.setMode('boh'); assert.equal(inp.mode, 'full');
  // campioni fuori ordine o rotti: ignorati
  assert.deepEqual(inp.feed({ t: t - 5, gyro: [0, 0, 0], accelG: DOWN }), []);
  assert.deepEqual(inp.feed(null), []); assert.deepEqual(inp.feed({ t: NaN, gyro: [0, 0, 0] }), []);
  inp.reset(); assert.equal(inp.enabled, false); assert.equal(inp.aim, 0);
});

test('tastiera: tocco breve = colpo consigliato; tenendo premuto la forza sale e poi torna giù', () => {
  assert.equal(chargeFromHold(50), null);
  assert.equal(chargeFromHold(CHARGE.tapMs), 0);
  assert.ok(Math.abs(chargeFromHold(CHARGE.tapMs + CHARGE.riseMs/2) - .5) < 1e-9);
  assert.equal(chargeFromHold(CHARGE.tapMs + CHARGE.riseMs), 1);
  assert.ok(Math.abs(chargeFromHold(CHARGE.tapMs + CHARGE.riseMs*1.5) - .5) < 1e-9);
  assert.ok(chargeFromHold(CHARGE.tapMs + CHARGE.riseMs*2.2) > 0);
});
