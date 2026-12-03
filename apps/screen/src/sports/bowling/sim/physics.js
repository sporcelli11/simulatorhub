// Bowling · fisica della pista, pura e deterministica (niente DOM, niente three, niente Math.random, niente orologio).
// Piano della pista: x a destra di chi gioca, y in avanti (0 alla linea di fallo, birillo 1 a 18,29 m). Palla e birilli
// sono dischi; gli urti sono impulsi tra cerchi. Un birillo «cade» quando un urto gli dà abbastanza velocità; cadendo il
// suo ingombro cresce (il corpo steso spazza i vicini): la catena nasce dalla geometria, non da un dado. Il seme serve
// solo ai millimetri di posa dei birilli a ogni rastrelliera: stesso seme e stessi tiri → stessa partita.
import { createRng } from '../../../shared/rng.js';

export const LANE = Object.freeze({
  length: 18.29,            // linea di fallo → birillo 1
  halfWidth: .527,          // mezza pista (41½ in)
  gutterW: .235,            // canale
  deckEnd: 19.75,           // oltre: fossa
  ballR: .108, ballM: 6.8,
  pinR: .0605, pinM: 1.59,
  pinLieR: .075,            // quanto cresce l'ingombro di un birillo steso
  stepS: 1/240,
});

export const PHYS = Object.freeze({
  ballDecel: .32,           // m/s² (attrito lungo la pista)
  skidEnd: 8,               // m: prima la palla scivola dritta, poi aggancia
  hookAcc: .46,             // m/s² di accelerazione laterale a effetto pieno e 7 m/s
  eBallPin: .7, ePinPin: .67, eWall: .5,
  pinDecel: 2.4,            // m/s² di attrito dei birilli a terra
  fallSpeed: .28,           // m/s: sotto questa velocità un birillo urtato oscilla e resta in piedi
  fallTime: .38,            // s per stendersi
  sweepOverlap: .012,       // m: un birillo steso che invade di tanto un vicino in piedi lo fa cadere
  sweepSpeed: .45,          // m/s dati al vicino spazzato
  wallX: .78,               // sponde ai lati del piano dei birilli
  jitter: .004,             // m: posa dei birilli (seme)
  maxS: 16,                 // s: oltre, il tiro è chiuso comunque
});

const ROW = .264, GAP = .1524;
/** Posizioni dei birilli 1…10 (triangolo di lato 30,48 cm). */
export const PIN_SPOTS = Object.freeze([
  [0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2], [-3, 3], [-1, 3], [1, 3], [3, 3],
].map(([i, r], k) => Object.freeze({ id: k + 1, x: i*GAP, y: LANE.length + r*ROW })));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Un passo della palla da sola (usato anche per la traccia di mira). Modifica b. */
function stepBall(b, dt, P){
  if (!b.gutter){
    if (b.y > P.skidEnd && b.y < LANE.length - .3) b.vx += b.hook*P.hookAcc*(b.vy/7)*dt;
  }
  if (b.vy > 1) b.vy -= P.ballDecel*dt;
  b.x += b.vx*dt; b.y += b.vy*dt;
  if (!b.gutter && Math.abs(b.x) > LANE.halfWidth){
    b.gutter = true; b.x = Math.sign(b.x)*(LANE.halfWidth + LANE.gutterW/2); b.vx = 0;
  }
}

/** Traccia prevista della palla senza birilli: punti [x, y] ogni `everyM` metri fino ai birilli o al canale. */
export function predictPath({ x = 0, speed = 7, hook = 0 } = {}, everyM = 1, P = PHYS){
  const b = { x: clamp(x, -LANE.halfWidth + .01, LANE.halfWidth - .01), y: 0, vx: 0, vy: speed, hook: clamp(hook, -1, 1), gutter: false };
  const out = [[b.x, 0]];
  let next = everyM;
  for (let i = 0; i < 240*8 && b.y < LANE.length - .2; i++){
    stepBall(b, LANE.stepS, P);
    if (b.y >= next){ out.push([b.x, b.y]); next += everyM; }
    if (b.gutter) break;
  }
  return out;
}

export function createLaneSim({ seed = 1, jitter = PHYS.jitter, ...opts } = {}){
  const P = { ...PHYS, ...opts, jitter };
  const rng = createRng(seed);
  let pins = [], ball = null, phase = 'idle', t = 0, before = [], rolls = 0;

  function rack(){
    pins = PIN_SPOTS.map(s => ({
      id: s.id, x: s.x + (jitter ? rng.range(-jitter, jitter) : 0), y: s.y + (jitter ? rng.range(-jitter, jitter) : 0),
      vx: 0, vy: 0, down: false, fall: 0, dx: 0, dy: 1, out: false, gone: false,
    }));
    ball = null; phase = 'idle';
  }
  /** tra il primo e il secondo tiro: la spazzola toglie i birilli caduti; quelli in piedi restano dove sono */
  function clearFallen(){
    for (const p of pins) if (p.down){ p.gone = true; p.vx = p.vy = 0; }
    ball = null; phase = 'idle';
  }
  const standing = () => pins.filter(p => !p.down).map(p => p.id);

  function release({ x = 0, speed = 7, hook = 0 } = {}){
    if (phase === 'rolling') return false;
    ball = { x: clamp(x, -LANE.halfWidth + .01, LANE.halfWidth - .01), y: 0, vx: 0, vy: clamp(speed, 2, 12), hook: clamp(hook, -1, 1),
      gutter: false, active: true, dist: 0 };
    before = standing(); phase = 'rolling'; t = 0; rolls++;
    return true;
  }

  function knock(p, nx, ny){
    p.down = true;
    const v = Math.sqrt(p.vx*p.vx + p.vy*p.vy);
    if (v > 1e-6){ p.dx = p.vx/v; p.dy = p.vy/v; } else { p.dx = nx; p.dy = ny; }
  }
  const radius = p => LANE.pinR + LANE.pinLieR*p.fall;

  // urto tra due dischi a e b (masse ma, mb; un birillo in piedi è un ostacolo fermo finché l'urto non lo abbatte)
  function collide(a, ra, ma, aPin, b, rb, mb, e){
    const dx = b.x - a.x, dy = b.y - a.y, rr = ra + rb, d2 = dx*dx + dy*dy;
    if (d2 >= rr*rr || d2 === 0) return;
    const d = Math.sqrt(d2), nx = dx/d, ny = dy/d, over = rr - d;
    const aFixed = aPin && !a.down, bFixed = !b.down;
    const vn = (b.vx - a.vx)*nx + (b.vy - a.vy)*ny;
    if (vn < 0){
      const j = -(1 + e)*vn/(1/ma + 1/mb);
      // prova: se l'urto dà a un birillo in piedi più della soglia, cade e l'urto è tra due corpi liberi
      const aFalls = aFixed && j/ma > P.fallSpeed, bFalls = bFixed && j/mb > P.fallSpeed;
      const ia = aFixed && !aFalls ? 0 : 1/ma, ib = bFixed && !bFalls ? 0 : 1/mb;
      if (ia + ib > 0){
        const k = -(1 + e)*vn/(ia + ib);
        a.vx -= k*ia*nx; a.vy -= k*ia*ny; b.vx += k*ib*nx; b.vy += k*ib*ny;
      }
      if (aFalls) knock(a, -nx, -ny);
      if (bFalls) knock(b, nx, ny);
    }
    // un corpo steso che invade un birillo in piedi lo spazza
    if (!b.down && over > P.sweepOverlap && (!aPin || a.down)){ b.vx += nx*P.sweepSpeed; b.vy += ny*P.sweepSpeed; knock(b, nx, ny); }
    if (aPin && !a.down && over > P.sweepOverlap && b.down){ a.vx -= nx*P.sweepSpeed; a.vy -= ny*P.sweepSpeed; knock(a, -nx, -ny); }
    const ia = aPin && !a.down ? 0 : 1/ma, ib = !b.down ? 0 : 1/mb;
    if (ia + ib > 0){ const c = over/(ia + ib); a.x -= nx*c*ia; a.y -= ny*c*ia; b.x += nx*c*ib; b.y += ny*c*ib; }
  }

  function step(){
    if (phase !== 'rolling') return;
    const dt = LANE.stepS;
    t += dt;
    if (ball.active){
      const y0 = ball.y;
      stepBall(ball, dt, P);
      ball.dist += ball.y - y0;
      if (ball.y > LANE.deckEnd + .5 || Math.sqrt(ball.vx*ball.vx + ball.vy*ball.vy) < .3) ball.active = false;
    }
    for (const p of pins){
      if (p.gone || p.out || !p.down) continue;
      if (p.fall < 1) p.fall = Math.min(1, p.fall + dt/P.fallTime);
      const v = Math.sqrt(p.vx*p.vx + p.vy*p.vy);
      if (v > 0){
        const k = Math.max(0, v - P.pinDecel*dt)/v;
        p.vx *= k; p.vy *= k; p.x += p.vx*dt; p.y += p.vy*dt;
      }
      if (Math.abs(p.x) > P.wallX){ p.x = Math.sign(p.x)*P.wallX; p.vx = -p.vx*P.eWall; }
      if (p.y > LANE.deckEnd || p.y < LANE.length - 1.2) { if (p.y > LANE.deckEnd) p.out = true; else { p.y = LANE.length - 1.2; p.vy = Math.abs(p.vy)*P.eWall; } }
    }
    if (ball.active && !ball.gutter){
      for (const p of pins){ if (!p.gone && !p.out) collide(ball, LANE.ballR, LANE.ballM, false, p, radius(p), LANE.pinM, P.eBallPin); }
    }
    for (let i = 0; i < pins.length; i++){
      const a = pins[i];
      if (a.gone || a.out) continue;
      for (let j = i + 1; j < pins.length; j++){
        const b = pins[j];
        if (b.gone || b.out || (!a.down && !b.down)) continue;
        collide(a, radius(a), LANE.pinM, true, b, radius(b), LANE.pinM, P.ePinPin);
      }
    }
    let moving = ball.active;
    if (!moving) for (const p of pins){ if (!p.gone && !p.out && p.down && (p.fall < 1 || p.vx*p.vx + p.vy*p.vy > .0025)){ moving = true; break; } }
    if (!moving || t > P.maxS) phase = 'done';
  }

  rack();
  return {
    rack, clearFallen, release, step, standing,
    get pins(){ return pins; },
    get ball(){ return ball; },
    get phase(){ return phase; },
    get time(){ return t; },
    get rolls(){ return rolls; },
    /** esito dell'ultimo tiro: birilli abbattuti da questo tiro, quelli rimasti in piedi, palla nel canale prima dei birilli */
    result(){
      const st = standing();
      return { knocked: before.filter(id => !st.includes(id)), standing: st, gutter: !!ball?.gutter && before.length === st.length };
    },
  };
}

/** Un tiro completo, per prove e taratura. */
export function simulateThrow(thr, { seed = 1, standing = null, ...opts } = {}){
  const sim = createLaneSim({ seed, ...opts });
  if (standing){ for (const p of sim.pins) if (!standing.includes(p.id)){ p.down = true; p.fall = 1; p.gone = true; } }
  sim.release(thr);
  let n = 0;
  while (sim.phase === 'rolling' && n++ < 240*20) sim.step();
  return { ...sim.result(), steps: n, time: sim.time };
}
