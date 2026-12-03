// Tennis tavolo · dal gesto al colpo: tempo corretto e voto, direzione = tempo × lato × mano, forza relativa al colpo
// tipico, lato dal giroscopio attorno alla verticale, rientro della mano, orologio del telefono.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WINDOW, RHYTHM, AIM, SIDE, POWER, ARBITER, SWING, SHOT, windowFor, forehandDirOf, createRhythm, timingOf, aimFromTiming, pushFromTiming,
  sideFromBall, sideFromTurn, powerFromPeak, createPowerModel, powerKind, spinFromTwist, shotFromSwing, replaces, netTurn, createSwingInput,
  createClockMap, strengthText, strengthFromPeak, dirOfX, DIR_TEXT, GRADE_TEXT,
} from '../../apps/screen/src/sports/table-tennis/input/swing.js';
import { TABLE } from '../../apps/screen/src/sports/table-tennis/sim/physics.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const unit = v => { const l = Math.hypot(...v); return v.map(x => x/l); };

test('finestre: generose, e più strette salendo di livello; un livello sconosciuto vale Facile', () => {
  const f = windowFor('facile'), n = windowFor('normale'), d = windowFor('difficile');
  assert.ok(f.dirS > n.dirS && n.dirS > d.dirS); assert.ok(f.earlyS > n.earlyS && n.earlyS > d.earlyS); assert.ok(f.lateS > n.lateS && n.lateS > d.lateS);
  assert.ok(d.earlyS >= .3, 'anche a Difficile uno swing 0,3 s in anticipo è accettato');
  assert.ok(d.earlyS > d.dirS*1.5, 'la finestra dell\'anticipo è ben più larga di quella della direzione');
  assert.deepEqual(windowFor('boh'), f);
  assert.ok(WINDOW.whiffCooldownMs <= 200);
});

test('tempo corretto: si tolgono l\'anticipo umano e il ritmo; voto perfetto / presto / tardi', () => {
  const d = WINDOW.dirS.facile;
  const exact = timingOf(WINDOW.anticipationS);
  near(exact.ecS, 0); assert.equal(exact.grade, 'perfetto'); assert.equal(exact.t, 0);
  assert.equal(timingOf(WINDOW.anticipationS + WINDOW.centerU*d - .001).grade, 'perfetto');
  assert.equal(timingOf(WINDOW.anticipationS + WINDOW.centerU*d + .001).grade, 'presto');
  assert.equal(timingOf(WINDOW.anticipationS - WINDOW.centerU*d - .001).grade, 'tardi');
  const far = timingOf(.6); assert.equal(far.t, 1); assert.ok(far.tRaw > 2, 'tRaw non è limitato: serve per la spinta in fuori');
  const r = timingOf(.2, { rhythmS: .08 }); near(r.ecS, .02); assert.equal(r.grade, 'perfetto');
  const key = timingOf(.03, { anticipationS: WINDOW.keyAnticipationS }); near(key.ecS, 0);
  near(timingOf(.27, { dirS: .17 }).tRaw, 1);
  assert.equal(timingOf(NaN).grade, 'tardi');
});

test('ritmo: mediana degli ultimi 8 scarti × 0,8, da 4 colpi, limitata', () => {
  const r = createRhythm();
  for (const e of [.05, .2, .1]) r.add(e);
  assert.equal(r.value, 0);
  r.add(.15); near(r.value, .8*.125);
  for (let i = 0; i < 8; i++) r.add(-.02);
  near(r.value, -.016); assert.equal(r.count, RHYTHM.last);
  for (let i = 0; i < 8; i++) r.add(-1);
  assert.equal(r.value, -RHYTHM.capS);
  r.add(NaN); assert.equal(r.count, RHYTHM.last);
  r.reset(); assert.equal(r.value, 0);
});

test('direzione: segno per dritto/rovescio × mano destra/sinistra × anticipo/ritardo', () => {
  // c = lato × mano. Dritto di un destrimano (c = +1): in anticipo incrociato = a sinistra (mira < 0), in ritardo a destra.
  for (const hand of ['right', 'left']) for (const side of [1, -1]){
    const c = side*forehandDirOf(hand);
    assert.equal(Math.sign(aimFromTiming(.6, c)), -c, `${hand} ${side} in anticipo`);
    assert.equal(Math.sign(aimFromTiming(-.6, c)), c, `${hand} ${side} in ritardo`);
    near(aimFromTiming(0, c), -c*AIM.natural);                          // a tempo: appena incrociato
    assert.equal(aimFromTiming(1, c), -c); assert.equal(aimFromTiming(-1, c), c); assert.equal(aimFromTiming(5, c), -c);
  }
  assert.equal(forehandDirOf('right'), 1); assert.equal(forehandDirOf('left'), -1); assert.equal(forehandDirOf(undefined), 1);
  // il rovescio specchia il dritto, il mancino specchia il destrimano
  for (const t of [-.8, -.2, .3, .9]){ near(aimFromTiming(t, -1), -aimFromTiming(t, 1)); }
  // monotòna nel tempo
  let prev = Infinity; for (let t = -1; t <= 1; t += .1){ const a = aimFromTiming(t, 1); assert.ok(a <= prev + 1e-9); prev = a; }
});

test('spinta in fuori: niente dentro la finestra della direzione, poi cresce fino a mandare la pallina oltre il bordo', () => {
  assert.equal(pushFromTiming(0), 1); assert.equal(pushFromTiming(1), 1); assert.equal(pushFromTiming(-1), 1);
  assert.ok(pushFromTiming(1.2) > 1 && pushFromTiming(1.2) < pushFromTiming(1.5));
  near(pushFromTiming(-1.3), pushFromTiming(1.3));
  assert.ok(SHOT.maxX*pushFromTiming(1.25) < TABLE.halfW, 'poco oltre la finestra: ancora dentro');
  assert.ok(SHOT.maxX*pushFromTiming(1.5) > TABLE.halfW, 'una finestra e mezza: fuori');
  assert.equal(pushFromTiming(99), 1 + AIM.pushOut*AIM.pushMax);
});

test('lato dalla posizione della pallina: dritto dal lato della mano (e al centro), rovescio dall\'altro', () => {
  assert.equal(sideFromBall(.3, 1), 1); assert.equal(sideFromBall(-.3, 1), -1); assert.equal(sideFromBall(0, 1), 1);
  assert.equal(sideFromBall(.3, -1), -1); assert.equal(sideFromBall(-.3, -1), 1); assert.equal(sideFromBall(0, -1), 1);
  assert.equal(sideFromBall(NaN, 1), 1);
  assert.equal(sideFromTurn(1, 1), SIDE.forehandTurn); assert.equal(sideFromTurn(1, -1), -SIDE.forehandTurn); assert.equal(sideFromTurn(0, 1), 0);
});

test('forza: metà assoluta e metà relativa al colpo tipico; crescente e limitata', () => {
  const p = powerFromPeak(600, 600);
  near(p.abs, (600 - POWER.lowDps)/(POWER.highDps - POWER.lowDps)); near(p.rel, POWER.relBase); near(p.power, .5*p.abs + .5*p.rel);
  let prev = -1; for (let dps = 100; dps <= 2000; dps += 50){ const v = powerFromPeak(dps, 600).power; assert.ok(v >= prev && v >= 0 && v <= 1); prev = v; }
  // lo stesso picco vale di più per chi di solito colpisce piano
  assert.ok(powerFromPeak(600, 400).power > powerFromPeak(600, 600).power);
  assert.ok(powerFromPeak(600, 900).power < powerFromPeak(600, 600).power);
  assert.equal(powerFromPeak(NaN, 600).abs, 0);
  near(powerFromPeak(700, 0).rel, powerFromPeak(700, POWER.refDps).rel);
  assert.equal(strengthFromPeak(POWER.highDps + 500), 1); assert.equal(strengthFromPeak(100), 0);
});

test('colpo tipico imparato giocando: mediana degli ultimi 24 picchi ≥ 200 °/s, da 3 colpi; prima vale quello di partenza', () => {
  const m = createPowerModel();
  assert.equal(m.ref, POWER.refDps);
  m.add(400); m.add(150); m.add(500);                                   // 150 è sotto il minimo: non conta
  assert.equal(m.count, 2); assert.equal(m.ref, POWER.refDps);
  m.add(450); assert.equal(m.ref, 450);
  // chi colpisce piano: il suo colpo normale vale un colpo medio, non «troppo piano»
  const soft = createPowerModel(); for (let i = 0; i < 10; i++) soft.add(330);
  const hard = createPowerModel(); for (let i = 0; i < 10; i++) hard.add(950);
  assert.ok(soft.power(330).power > .3); assert.equal(powerKind(soft.power(330).power), 'ok');
  assert.ok(hard.power(950).power < POWER.longAbove); assert.equal(powerKind(hard.power(950).power), 'ok');
  assert.ok(soft.power(500).power > hard.power(500).power, 'lo stesso picco è forte per uno e piano per l\'altro');
  for (let i = 0; i < 40; i++) soft.add(800);
  assert.equal(soft.count, POWER.refLast); assert.equal(soft.ref, 800);
  soft.reset(); assert.equal(soft.ref, POWER.refDps);
});

test('troppo piano e troppo forte sono rari per sbaglio: servono un picco estremo E lontano dal colpo tipico', () => {
  for (const ref of [350, 520, 700, 900]){
    for (let k = .5; k <= 1.35; k += .05){
      const peak = Math.max(POWER.lowDps + 20, ref*k);
      assert.equal(powerKind(powerFromPeak(peak, ref).power), 'ok', `tipico ${ref}, picco ${Math.round(peak)}`);
    }
  }
  assert.equal(powerKind(powerFromPeak(POWER.lowDps, 700).power), 'soft');          // al minimo e sotto metà del tipico
  assert.equal(powerKind(powerFromPeak(1400, 700).power), 'hard');                  // al massimo e il doppio del tipico
  assert.equal(powerKind(powerFromPeak(1400, 1100).power), 'ok', 'chi colpisce sempre forte non va lungo per questo');
});

test('dal colpo al bersaglio: mira di lato, profondità dalla forza con curva dolce, estremi fuori', () => {
  const mid = shotFromSwing({ aim: 0, power: .5 });
  assert.equal(mid.kind, 'ok'); assert.equal(mid.target.x, 0); assert.ok(mid.target.y > SHOT.depthNear && mid.target.y < SHOT.depthFar);
  near(shotFromSwing({ aim: -1, power: .5 }).target.x, -SHOT.maxX); near(shotFromSwing({ aim: 1, power: .5 }).target.x, SHOT.maxX);
  assert.ok(SHOT.maxX < TABLE.halfW - .1, 'a mira piena la pallina resta dentro');
  assert.ok(shotFromSwing({ aim: 1, push: 1.6, power: .5 }).target.x > TABLE.halfW, 'con la spinta esce di lato');
  assert.equal(shotFromSwing({ aim: 1, push: .2, power: .5 }).target.x, SHOT.maxX, 'la spinta non stringe mai');
  let prev = 0; for (let p = POWER.softBelow; p <= POWER.longAbove; p += .05){ const s = shotFromSwing({ power: p }); assert.ok(s.target.y >= prev && s.target.y <= SHOT.depthFar + 1e-9); prev = s.target.y; }
  // curva dolce: a metà forza si è già oltre metà profondità
  assert.ok(mid.target.y > (SHOT.depthNear + SHOT.depthFar)/2);
  const soft = shotFromSwing({ power: 0 }), hard = shotFromSwing({ power: 1 });
  assert.equal(soft.kind, 'soft'); assert.ok(soft.target.y < 0); assert.equal(hard.kind, 'hard'); assert.ok(hard.target.y > TABLE.halfL);
  assert.ok(hard.flightS < soft.flightS);
  assert.ok(Math.abs(shotFromSwing({ power: .5, spin: 9 }).spin) <= SWING.maxSpin);
});

test('effetto leggero: zona morta, limite, segno', () => {
  assert.equal(spinFromTwist(0), 0); assert.equal(spinFromTwist(SWING.twistDeadDeg), 0); assert.equal(spinFromTwist(-SWING.twistDeadDeg + 1), 0);
  assert.equal(spinFromTwist(400), SWING.maxSpin); assert.equal(spinFromTwist(-400), -SWING.maxSpin);
  assert.ok(spinFromTwist(60) > 0 && spinFromTwist(60) < SWING.maxSpin);
});

test('sostituzione dello swing in attesa: più forte di 1,15×, o più vicino con almeno 0,6× la forza', () => {
  const old = { force: 500, ecS: .2 };
  assert.equal(replaces({ force: 580, ecS: .3 }, old), true);
  assert.equal(replaces({ force: 560, ecS: .3 }, old), false);
  assert.equal(replaces({ force: 310, ecS: .05 }, old), true);
  assert.equal(replaces({ force: 290, ecS: .05 }, old), false);
  assert.equal(replaces({ force: 500, ecS: -.25 }, old), false, 'conta la distanza dal momento giusto, non il segno');
  assert.equal(ARBITER.replaceStronger, 1.15); assert.equal(ARBITER.replaceCloser, .6);
});

// ── telefono sintetico: fermo, poi uno swing attorno a un asse (nel riferimento del mondo: y in alto) ──
// up0 = verticale nel riferimento del telefono all'inizio. Il telefono ruota: la verticale vista dal telefono si muove
// con dv/dt = −ω × v, e accelG la segue (gravità soltanto: nessuna accelerazione della mano).
function synth({ up0 = [0, 0, 1], axis = null, peak = 700, durMs = 160, stillMs = 400, t0 = 1000, hz = 60, wobble = null } = {}){
  let up = unit(up0); const ax = axis ? unit(axis) : up, frames = [], dt = 1000/hz, tPeak = t0 + stillMs + durMs/2;
  for (let t = t0; t <= t0 + stillMs + durMs + 80; t += dt){
    const k = (t - (t0 + stillMs))/durMs, mag = k > 0 && k < 1 ? peak*Math.sin(Math.PI*k)**2 : 0;
    let w = ax.map(x => x*mag);
    if (wobble && mag > 0) w = w.map((x, i) => x + wobble[i]*Math.sin(k*Math.PI*4));
    const r = w.map(x => x*Math.PI/180*dt/1000);
    up = unit([up[0] - (r[1]*up[2] - r[2]*up[1]), up[1] - (r[2]*up[0] - r[0]*up[2]), up[2] - (r[0]*up[1] - r[1]*up[0])]);
    frames.push({ t, gyro: w, accelG: up.map(x => x*9.80665) });
  }
  return { frames, tPeak, cand: { kind: 'angular-peak', phase: 'peak', t: tPeak, data: { peakDps: peak, axis: ax } } };
}
const feedAll = (inp, frames) => { for (const f of frames) inp.feed(f); };

test('lato dal giroscopio: rotazione attorno alla verticale, antioraria vista dall\'alto = +1, oraria = −1', () => {
  for (const sign of [1, -1]){
    const inp = createSwingInput(), s = synth({ up0: [0, 0, 1], axis: [0, 0, sign] });
    feedAll(inp, s.frames);
    const read = inp.read(s.cand);
    assert.equal(read.turnSign, sign); assert.ok(Math.abs(read.turn.netDeg) > 30); assert.ok(read.turn.ratio > .95);
    assert.equal(read.peakDps, 700); assert.equal(read.recovery, false);
    assert.equal(sideFromTurn(read.turnSign, forehandDirOf('right')), sign); assert.equal(sideFromTurn(read.turnSign, forehandDirOf('left')), -sign);
  }
});

test('lato con il telefono inclinato: conta la verticale vera (da accelG), non un asse del telefono', () => {
  for (const up0 of [[1, 0, 0], [0, 1, 0], [.5, .7, .5], [-.6, .3, .74], [0, -.8, .6]]){
    for (const sign of [1, -1]){
      const inp = createSwingInput(), u = unit(up0), s = synth({ up0, axis: u.map(x => x*sign) });
      feedAll(inp, s.frames);
      assert.equal(inp.read(s.cand).turnSign, sign, `alto = ${up0}, verso ${sign}`);
    }
  }
  // asse dello swing a 60° dalla verticale: la rotazione netta attorno alla verticale basta ancora (rapporto 0,5 ≥ 0,2)
  const tilted = createSwingInput(), s = synth({ up0: [0, 0, 1], axis: [Math.sin(Math.PI/3), 0, Math.cos(Math.PI/3)] });
  feedAll(tilted, s.frames); assert.equal(tilted.read(s.cand).turnSign, 1);
  // con un po' di tremolio del polso sugli altri assi il verso resta quello
  const wob = createSwingInput(), w = synth({ up0: [.5, .7, .5], axis: unit([.5, .7, .5]).map(x => -x), wobble: [120, -90, 60] });
  feedAll(wob, w.frames); assert.equal(wob.read(w.cand).turnSign, -1);
});

test('lato incerto: rotazione attorno a un asse orizzontale (colpo dall\'alto in basso) → 0, deciderà la pallina', () => {
  const inp = createSwingInput(), s = synth({ up0: [0, 0, 1], axis: [1, 0, 0] });
  feedAll(inp, s.frames);
  const read = inp.read(s.cand);
  assert.equal(read.turnSign, 0); assert.ok(read.turn.ratio < SIDE.minRatio);
  // rotazione netta troppo piccola: incerto anche attorno alla verticale
  const small = netTurn([{ t: 0, w: [0, 0, 100], up: [0, 0, 1] }, { t: 16, w: [0, 0, 100], up: [0, 0, 1] }], 8);
  assert.equal(small.sign, 0); assert.ok(Math.abs(small.netDeg) < SIDE.minTurnDeg);
  assert.equal(netTurn([], 0).sign, 0); assert.equal(netTurn(null, 0).n, 0);
});

test('lato senza i campioni del picco (candidato arrivato prima dei campioni): asse del picco · verticale', () => {
  const inp = createSwingInput(), still = synth({ up0: [0, .6, .8], peak: 0 });
  feedAll(inp, still.frames);
  const tLate = still.frames.at(-1).t + 500, up = unit([0, .6, .8]);
  assert.equal(inp.read({ t: tLate, data: { peakDps: 600, axis: up } }).turnSign, 1);
  assert.equal(inp.read({ t: tLate + 2000, data: { peakDps: 600, axis: up.map(x => -x) } }).turnSign, -1);
  assert.equal(inp.read({ t: tLate + 4000, data: { peakDps: 600, axis: [1, 0, 0] } }).turnSign, 0);
  assert.equal(createSwingInput().read({ t: 5, data: { peakDps: 600, axis: [0, 0, 1] } }).turnSign, 0, 'verticale sconosciuta: lato sconosciuto');
  assert.equal(inp.read({ t: 1, data: {} }), null); assert.equal(inp.read(null), null);
});

test('la finestra del lato segue il picco: una preparazione nel verso opposto poco prima non cambia il lato', () => {
  const inp = createSwingInput();
  const prep = synth({ up0: [0, 0, 1], axis: [0, 0, -1], peak: 260, durMs: 200, stillMs: 300 });
  const tEnd = prep.frames.at(-1).t;
  const main = synth({ up0: [0, 0, 1], axis: [0, 0, 1], peak: 800, durMs: 150, stillMs: 0, t0: tEnd + 1000/60 });
  feedAll(inp, prep.frames); feedAll(inp, main.frames);
  assert.equal(inp.read(main.cand).turnSign, 1);
});

test('rientro della mano: verso opposto entro 600 ms e non più forte di 1,2× non è un colpo nuovo', () => {
  const c = (t, peakDps, axis) => ({ t, data: { peakDps, axis } });
  const inp = createSwingInput();
  assert.equal(inp.read(c(1000, 700, [0, 0, 1])).recovery, false);
  assert.equal(inp.read(c(1300, 600, [0, 0, -1])).recovery, true, 'il braccio che torna');
  assert.equal(inp.read(c(1700, 650, [0, 0, 1])).recovery, false, 'stesso verso del colpo: colpo nuovo');
  assert.equal(inp.read(c(2000, 650*1.25, [0, 0, -1])).recovery, false, 'verso opposto ma più forte di 1,2×: colpo nuovo');
  assert.equal(inp.read(c(2700, 500, [0, 0, 1])).recovery, false, 'oltre 600 ms: colpo nuovo');
  assert.equal(inp.read(c(2900, 500, [1, 0, 0])).recovery, false, 'asse diverso (non opposto): colpo nuovo');
  inp.reset();
  assert.equal(inp.read(c(3000, 400, [0, 0, -1])).recovery, false);
});

test('inclinazione del telefono per la racchetta in scena: da accelG, in radianti', () => {
  const inp = createSwingInput();
  assert.equal(inp.tilt(), null);
  feedAll(inp, synth({ up0: [0, 0, 1], peak: 0 }).frames);
  near(inp.tilt().roll, 0, 1e-6); near(inp.tilt().pitch, 0, 1e-6);
  const side = createSwingInput(); feedAll(side, synth({ up0: [1, 0, 0], peak: 0 }).frames);
  near(side.tilt().roll, Math.PI/2, 1e-6);
  const tip = createSwingInput(); feedAll(tip, synth({ up0: [0, 1, 0], peak: 0 }).frames);
  near(tip.tilt().pitch, Math.PI/2, 1e-6);
  // durante un gesto la verticale è portata avanti con il giroscopio: resta unitaria e torna dov'era la gravità
  const mv = createSwingInput(), s = synth({ up0: [0, .6, .8], axis: [1, 0, 0], peak: 500 });
  feedAll(mv, s.frames);
  const g = unit(s.frames.at(-1).accelG), up = mv.up;
  near(Math.hypot(...up), 1, 1e-9); assert.ok(up[0]*g[0] + up[1]*g[1] + up[2]*g[2] > .995);
});

test('effetto dal polso: rotazione attorno all\'asse lungo prima del picco; campioni fuori ordine scartati', () => {
  const inp = createSwingInput(); let t = 0;
  for (let i = 0; i < 40; i++){ t += 10; inp.feed({ t, gyro: [0, i >= 20 ? 400 : 0, 0], accelG: [0, 0, 9.81] }); }
  const deg = inp.twist(t);
  assert.ok(deg > 70 && deg < 90, `gradi ${deg}`);
  inp.feed({ t: t - 50, gyro: [0, 9999, 0] });
  near(inp.twist(t), deg);
  const read = inp.read({ t, data: { peakDps: 700, axis: [0, 1, 0] } });
  assert.ok(read.spin > 0 && read.spin <= SWING.maxSpin);
  inp.feed({ t: t - 5000, gyro: [0, 0, 0], accelG: [0, 0, 9.81] });     // orologio ripartito: si ricomincia
  assert.equal(inp.twist(t - 5000), 0);
});

test('orologio del telefono → schermo: scarto minimo degli ultimi secondi; mai dopo l\'arrivo, mai troppo indietro', () => {
  const m = createClockMap();
  assert.equal(m.toWall(100, 200), null);
  // telefono = schermo − 5000; ritardo di rete 8…40 ms
  for (let i = 0; i < 300; i++){ const tp = 1000 + i*16.7; m.feed(tp, tp + 5000 + 8 + (i*7 % 33)); }
  near(m.offset, 5008, 1e-6);
  const peak = 4000;
  near(m.toWall(peak, peak + 5000 + 60), peak + 5008, 1e-6);            // picco 52 ms prima dell'arrivo del candidato
  assert.equal(m.toWall(peak, peak + 5000), peak + 5000, 'mai dopo l\'arrivo');
  assert.equal(m.toWall(peak, peak + 5008 + 5000), peak + 5008 + 5000 - WINDOW.staleMs, 'un picco vecchio non torna indietro oltre il limite');
  // orologio del telefono ripartito: lo scarto vecchio si dimentica
  m.feed(10, 90000); near(m.offset, 89990);
  m.reset(); assert.equal(m.offset, null);
});

test('parole', () => {
  assert.equal(strengthText(.1), 'piano'); assert.equal(strengthText(.5), 'medio'); assert.equal(strengthText(.9), 'forte');
  assert.equal(dirOfX(-.3), -1); assert.equal(dirOfX(0), 0); assert.equal(dirOfX(.3), 1);
  for (const k of [-1, 0, 1]) assert.ok(DIR_TEXT[k]);
  for (const k of ['perfetto', 'presto', 'tardi']) assert.ok(GRADE_TEXT[k]);
});
