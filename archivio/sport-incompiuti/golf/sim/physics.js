// Golf · fisica della palla, semplice e ripetibile (2,5D). Puro: niente DOM, niente orologio, niente caso.
// Volo balistico senza resistenza dell'aria, con il vento come spinta leggera e costante; curva (draw o fade) come
// spinta di lato rispetto alla direzione; rimbalzo e rotolamento secondo la superficie; sul green una pendenza dolce.
// Unità: metri, secondi. x a destra, y in avanti, z in alto. Passo fisso di 1/120 s.
// Numeri scelti a tavolino per un gioco rilassato da salotto: non sono misure di golf vero.
import { surfaceAt } from './course.js';

export const PHYS = Object.freeze({
  stepS: 1/120, g: 9.81,
  windK: .13,          // m/s² di spinta per ogni m/s di vento, solo in volo
  curveAcc: 1.7,       // m/s² di spinta laterale con l'effetto al massimo (|side| = 1), a velocità piena
  curveFullSpeed: 35,  // m/s orizzontali oltre i quali l'effetto vale per intero
  rollFromVz: .9,      // rimbalzo più lento di così: la palla resta a terra e rotola
  stopSpeed: .06,
  cupR: .16,           // raggio in cui la buca «prende» la palla (più largo del vero: gioco da salotto)
  cupSpeed: 1.9,       // m/s: più veloce di così la palla passa sopra la buca
  maxS: 45,
});

/**
 * Superfici: e = rimbalzo verticale, keep = velocità orizzontale che resta a ogni rimbalzo, roll = frenata nel
 * rotolamento (m/s²), lie = quanta distanza dà un colpo giocato da lì (1 = piena).
 */
export const SURFACE = Object.freeze({
  tee:     { e: .32, keep: .36, roll: 2.2, lie: 1 },
  fairway: { e: .32, keep: .36, roll: 2.2, lie: 1 },
  rough:   { e: .2,  keep: .22, roll: 5.5, lie: .85 },
  green:   { e: .26, keep: .3,  roll: .62, lie: 1 },
  bunker:  { e: 0,   keep: .08, roll: 11,  lie: .7 },
  water:   { hazard: true, lie: 1 },
  out:     { hazard: true, lie: 1 },
});

/** Bastoni: carry = volo a forza piena su terreno piano (m), loft = angolo di partenza (gradi). Dal più lungo al più corto. */
export const CLUBS = Object.freeze([
  { id: 'driver', name: 'Driver', carry: 205, loft: 20 },
  { id: 'w3', name: 'Legno 3', carry: 182, loft: 23 },
  { id: 'i5', name: 'Ferro 5', carry: 158, loft: 27 },
  { id: 'i7', name: 'Ferro 7', carry: 134, loft: 32 },
  { id: 'i9', name: 'Ferro 9', carry: 110, loft: 38 },
  { id: 'pw', name: 'Pitch', carry: 82, loft: 46 },
  { id: 'sw', name: 'Sand', carry: 52, loft: 54 },
  { id: 'putter', name: 'Putter', putt: true, roll: 26 },          // roll = strada sul green a forza piena (m)
]);
export const clubById = id => CLUBS.find(c => c.id === id) || null;
export const MIN_POWER = .05;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const DEG = Math.PI/180;

/**
 * Velocità di partenza. power 0…1, aim = direzione in radianti (0 = in avanti, + verso destra), side = effetto −1…1
 * (+ = la palla curva a destra), lie = fattore della superficie di partenza.
 */
export function launch({ club, power = .8, aim = 0, side = 0, lie = 1 }){
  const c = typeof club === 'string' ? clubById(club) : club;
  const p = clamp(power, MIN_POWER, 1), sx = Math.sin(aim), sy = Math.cos(aim);
  if (c.putt){
    const v = Math.sqrt(2*SURFACE.green.roll*c.roll*p);              // sul green in piano si ferma dopo roll × forza metri
    return { vx: sx*v, vy: sy*v, vz: 0, side: 0, putt: true };
  }
  const th = c.loft*DEG, v = Math.sqrt(c.carry*clamp(lie, .3, 1)*p*PHYS.g/Math.sin(2*th));
  return { vx: sx*v*Math.cos(th), vy: sy*v*Math.cos(th), vz: v*Math.sin(th), side: clamp(side, -1, 1), putt: false };
}

/**
 * Un colpo: la palla parte da `from` con la velocità di `launch()` e la simulazione avanza a passi fissi.
 * hole = buca (o null: prato piano senza fine); wind = vettore del vento in m/s.
 * phase: 'fly' | 'roll' | 'done'. A fine corsa result() dice dove e come è finita.
 */
export function createShot({ hole = null, from = { x: 0, y: 0 }, launch: L, wind = { x: 0, y: 0 } }){
  const b = { x: from.x, y: from.y, z: 0, vx: L.vx, vy: L.vy, vz: L.vz, side: L.side || 0 };
  let phase = L.vz > 0 ? 'fly' : 'roll', outcome = null, t = 0, carry = null, apex = 0, bounces = 0, surface = surfaceAt(hole, b.x, b.y);
  const slope = hole?.slope || { x: 0, y: 0 }, pin = hole?.pin || null;
  const finish = o => { outcome = o; phase = 'done'; b.vx = b.vy = b.vz = 0; };

  function land(){
    b.z = 0;
    surface = surfaceAt(hole, b.x, b.y);
    if (carry == null) carry = { x: b.x, y: b.y };
    if (surface === 'water' || surface === 'out') return finish(surface);
    const S = SURFACE[surface];
    bounces++;
    b.side = 0;                                              // dopo il primo rimbalzo la palla non curva più
    b.vx *= S.keep; b.vy *= S.keep;
    const up = -b.vz*S.e;
    if (up < PHYS.rollFromVz){ b.vz = 0; phase = 'roll'; } else b.vz = up;
  }

  function step(){
    if (phase === 'done') return;
    const dt = PHYS.stepS;
    t += dt;
    if (t > PHYS.maxS) return finish(surface === 'water' || surface === 'out' ? surface : 'rest');
    if (phase === 'fly'){
      const vh = Math.hypot(b.vx, b.vy);
      let ax = wind.x*PHYS.windK, ay = wind.y*PHYS.windK;
      if (b.side && vh > .5){
        const k = b.side*PHYS.curveAcc*Math.min(1, vh/PHYS.curveFullSpeed)/vh;
        ax += b.vy*k; ay -= b.vx*k;                          // perpendicolare alla direzione, verso destra se side > 0
      }
      b.vx += ax*dt; b.vy += ay*dt; b.vz -= PHYS.g*dt;
      b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt;
      if (b.z > apex) apex = b.z;
      if (b.z <= 0 && b.vz < 0) land();
      return;
    }
    // rotolamento
    surface = surfaceAt(hole, b.x, b.y);
    if (surface === 'water' || surface === 'out') return finish(surface);
    const S = SURFACE[surface];
    let v = Math.hypot(b.vx, b.vy);
    if (pin && Math.hypot(b.x - pin.x, b.y - pin.y) <= PHYS.cupR && v <= PHYS.cupSpeed){ b.x = pin.x; b.y = pin.y; return finish('holed'); }
    const sx = surface === 'green' ? -slope.x*PHYS.g : 0, sy = surface === 'green' ? -slope.y*PHYS.g : 0;   // la pendenza spinge in discesa
    if (v <= PHYS.stopSpeed && Math.hypot(sx, sy) < S.roll) return finish('rest');
    b.vx += sx*dt; b.vy += sy*dt;
    v = Math.hypot(b.vx, b.vy);
    const dv = S.roll*dt;
    if (v <= dv){ b.vx = b.vy = 0; } else { b.vx -= b.vx/v*dv; b.vy -= b.vy/v*dv; }
    b.x += b.vx*dt; b.y += b.vy*dt;
  }

  return {
    step, ball: b,
    get phase(){ return phase; },
    get t(){ return t; },
    get surface(){ return surface; },
    get bounces(){ return bounces; },
    /** corre fino alla fine (per le prove e le stime) */
    run(){ let n = 0; while (phase !== 'done' && n++ < PHYS.maxS/PHYS.stepS + 10) step(); return this.result(); },
    result(){
      const end = { x: b.x, y: b.y };
      return {
        outcome, end, surface, flightS: t, apexM: apex, bounces,
        carryM: carry ? Math.hypot(carry.x - from.x, carry.y - from.y) : 0,
        totalM: Math.hypot(end.x - from.x, end.y - from.y),
        toPinM: pin ? Math.hypot(pin.x - end.x, pin.y - end.y) : null,
      };
    },
  };
}

// ---------- stime: quanto va lontano un bastone (volo più rotolamento) su prato corto in piano, senza vento ----------
const GRID = 40, tables = new Map();
function tableOf(c){
  let tb = tables.get(c.id);
  if (!tb){
    tb = [0];
    for (let i = 1; i <= GRID; i++) tb.push(createShot({ launch: launch({ club: c, power: Math.max(MIN_POWER/4, i/GRID), lie: 1 }) }).run().totalM);
    tables.set(c.id, tb);
  }
  return tb;
}

/** Distanza totale stimata (m) per bastone, forza 0…1 e superficie di partenza (lie). Crescente con la forza. */
export function estimate(club, power, lie = 1){
  const c = typeof club === 'string' ? clubById(club) : club, p = clamp(power, 0, 1);
  if (c.putt) return c.roll*p;
  const tb = tableOf(c), f = clamp(p*clamp(lie, .3, 1), 0, 1)*GRID, i = Math.min(GRID - 1, Math.floor(f));
  return tb[i] + (tb[i + 1] - tb[i])*(f - i);
}

/** Forza che serve per fare `dist` metri con quel bastone (bisezione). reach = false se non ci arriva nemmeno a forza piena. */
export function powerFor(club, dist, lie = 1){
  const max = estimate(club, 1, lie);
  if (dist >= max) return { power: 1, reach: dist <= max*1.02 };
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++){ const m = (lo + hi)/2; if (estimate(club, m, lie) < dist) lo = m; else hi = m; }
  return { power: clamp(hi, MIN_POWER, 1), reach: true };
}

export const AUTO_POWER = .9;     // il bastone scelto da solo arriva alla buca con uno swing un po' sotto il massimo

/** Bastone scelto da solo: putter sul green, altrimenti il più corto che arriva alla distanza con forza AUTO_POWER. */
export function pickClub(dist, surface = 'fairway'){
  if (surface === 'green') return clubById('putter');
  const lie = SURFACE[surface]?.lie ?? 1;
  const list = CLUBS.filter(c => !c.putt && !(surface === 'bunker' && (c.id === 'driver' || c.id === 'w3')));
  for (let i = list.length - 1; i >= 0; i--) if (estimate(list[i], AUTO_POWER, lie) >= dist) return list[i];
  return list[0];
}
