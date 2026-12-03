// Tennis tavolo · fisica della pallina. Pura (niente DOM, niente three): punto materiale in 3D con gravità, attrito
// dell'aria, rimbalzo sul tavolo con restituzione, urto con la rete, un effetto leggero (topspin/backspin).
// Passo fisso (STEP_S), stessi ingressi → stessa traiettoria.
// Assi: x di lato (+ a destra di chi gioca), y lungo il tavolo (− lato di chi gioca, + lato dell'avversario, rete a 0),
// z altezza sopra il piano del tavolo (pavimento a −0,76 m). Lati: 0 = chi gioca (y < 0), 1 = avversario (y > 0).

export const TABLE = Object.freeze({
  length: 2.74, width: 1.525,        // m, misure regolamentari
  halfL: 1.37, halfW: .7625,
  netH: .1525, netOver: .1525,       // altezza della rete e sporgenza oltre i lati
  height: .76,                       // piano del tavolo sopra il pavimento
  ballR: .02,
});

export const PHYS = Object.freeze({
  g: 9.81,
  drag: .1,            // 1/m: a = −drag·|v|·v (pallina da 2,7 g e 40 mm: circa 0,11)
  restitution: .88,    // rimbalzo sul tavolo
  tableGrip: .96,      // velocità orizzontale conservata al rimbalzo
  magnus: 2.2,         // m/s² verso il basso con topspin pieno (spin = 1), verso l'alto con backspin
  spinKick: .5,        // m/s in avanti al rimbalzo con topspin pieno (indietro con backspin)
  spinBounce: .12,     // il topspin abbassa il rimbalzo, il backspin lo alza
  spinKeep: .4,        // effetto che resta dopo un rimbalzo
  floorRestitution: .6,
  edgeTol: .008,       // tolleranza sul bordo del tavolo
});

export const STEP_S = 1/240;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** side del tavolo da y */
export const sideOf = y => (y < 0 ? 0 : 1);

export function createBall(p = {}){
  return { x: p.x ?? 0, y: p.y ?? 0, z: p.z ?? .3, vx: p.vx ?? 0, vy: p.vy ?? 0, vz: p.vz ?? 0, spin: p.spin ?? 0, left: false };
}
export const cloneBall = b => ({ ...b });

// volo libero di un passo (gravità, aria, effetto): Eulero semi-implicito
function fly(b, dt){
  const v = Math.hypot(b.vx, b.vy, b.vz), k = PHYS.drag*v;
  b.vx -= k*b.vx*dt; b.vy -= k*b.vy*dt;
  b.vz += (-PHYS.g - PHYS.magnus*b.spin - k*b.vz)*dt;
  b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt;
}

/**
 * Avanza la pallina di un passo. Restituisce null oppure un evento:
 *  { type: 'bounce', side, x, y }  rimbalzo sul tavolo
 *  { type: 'net' }                  urto con la rete (la pallina resta dal lato di chi ha colpito)
 *  { type: 'out', x, y }            la pallina scende sotto il piano fuori dal tavolo (una sola volta)
 *  { type: 'floor', x, y }          tocca il pavimento (rimbalza ancora, solo per la vista)
 */
export function stepBall(b, dt = STEP_S){
  const py = b.y, pz = b.z, r = TABLE.ballR;
  fly(b, dt);
  // rete: la pallina attraversa il piano y = 0 sotto il nastro
  if ((py < 0) !== (b.y < 0) && py !== 0){
    const f = py/(py - b.y), zc = pz + (b.z - pz)*f, xc = b.x - b.vx*dt*(1 - f);
    if (zc < TABLE.netH + r*.5 && zc > -.02 && Math.abs(xc) < TABLE.halfW + TABLE.netOver){
      b.y = Math.sign(py)*(r + .002); b.x = xc; b.z = zc;
      b.vy = -b.vy*.12; b.vx *= .3; b.vz = Math.min(b.vz, 0)*.4; b.spin = 0;
      return { type: 'net' };
    }
  }
  // tavolo
  if (b.vz < 0 && b.z < r && pz >= r - 1e-9 && !b.left){
    if (Math.abs(b.x) <= TABLE.halfW + PHYS.edgeTol && Math.abs(b.y) <= TABLE.halfL + PHYS.edgeTol){
      const dir = Math.sign(b.vy) || 1;
      b.z = r;
      b.vz = -b.vz*PHYS.restitution*(1 - PHYS.spinBounce*b.spin);
      b.vx *= PHYS.tableGrip;
      b.vy = b.vy*PHYS.tableGrip + dir*PHYS.spinKick*b.spin;
      if (Math.sign(b.vy) !== dir) b.vy = dir*.05;           // il taglio non rimanda indietro la pallina
      b.spin *= PHYS.spinKeep;
      return { type: 'bounce', side: sideOf(b.y), x: b.x, y: b.y };
    }
    b.left = true;
    return { type: 'out', x: b.x, y: b.y };
  }
  // pavimento
  const floor = -TABLE.height + r;
  if (b.z < floor && b.vz < 0){
    b.z = floor; b.vz = -b.vz*PHYS.floorRestitution; b.vx *= .8; b.vy *= .8; b.spin = 0;
    if (Math.abs(b.vz) < .4){ b.vz = 0; b.vx *= .5; b.vy *= .5; }
    return { type: 'floor', x: b.x, y: b.y };
  }
  return null;
}

/** Prossimo evento della pallina (copia: l'originale non cambia). { ev, t } oppure null entro maxS. */
export function nextEvent(ball, maxS = 3){
  const b = cloneBall(ball);
  for (let i = 1, n = Math.round(maxS/STEP_S); i <= n; i++){ const ev = stepBall(b); if (ev) return { ev, t: i*STEP_S, ball: b }; }
  return null;
}

/**
 * Dove e quando la pallina sarà da colpire per `side`: primo rimbalzo sul suo campo, poi il punto più alto dell'arco.
 * Tempi in secondi da adesso. null se la pallina non arriva (rete, fuori, rimbalzo dall'altra parte).
 * { tBounce, bounce: {x, y}, tApex, apex: {x, y, z}, tEnd, speed }  (tEnd: secondo rimbalzo o uscita; speed: m/s all'arrivo)
 */
export function predictContact(ball, side, maxS = 3){
  const b = cloneBall(ball), n = Math.round(maxS/STEP_S);
  let i = 1, out = null;
  for (; i <= n; i++){
    const ev = stepBall(b);
    if (!ev) continue;
    if (ev.type !== 'bounce' || ev.side !== side) return null;
    out = { tBounce: i*STEP_S, bounce: { x: ev.x, y: ev.y }, speed: Math.hypot(b.vx, b.vy) };
    break;
  }
  if (!out) return null;
  for (i++; i <= n; i++){
    const ev = stepBall(b);
    if (!out.apex && (b.vz <= 0 || ev)){ out.tApex = i*STEP_S; out.apex = { x: b.x, y: b.y, z: b.z }; }
    if (ev){ out.tEnd = i*STEP_S; break; }
  }
  if (!out.apex){ out.tApex = out.tBounce; out.apex = { x: b.x, y: b.y, z: b.z }; }
  if (out.tEnd == null) out.tEnd = maxS;
  return out;
}

/** Punto in cui la pallina tocca il piano del tavolo in volo libero (senza rete né bordi): { x, y, t }. */
function landing(from, v, spin, maxS = 2.5){
  const b = createBall({ ...from, ...v, spin }), r = TABLE.ballR;
  for (let i = 1, n = Math.round(maxS/STEP_S); i <= n; i++){
    const pz = b.z; fly(b, STEP_S);
    if (b.vz < 0 && b.z <= r){ const f = pz > b.z ? (pz - r)/(pz - b.z) : 1; return { x: b.x - b.vx*STEP_S*(1 - f), y: b.y - b.vy*STEP_S*(1 - f), t: (i - 1 + f)*STEP_S }; }
  }
  return { x: b.x, y: b.y, t: maxS };
}

/**
 * Velocità di partenza perché la pallina, da `from`, tocchi il piano nel punto `target` {x, y} dopo `flightS` secondi,
 * con l'effetto dato. Parte dalla soluzione senza aria e la corregge per tentativi (aria ed effetto compresi).
 */
export function solveShot(from, target, flightS, spin = 0){
  const T = clamp(flightS, .2, 1.6), r = TABLE.ballR;
  const v = { vx: (target.x - from.x)/T, vy: (target.y - from.y)/T, vz: (r - from.z + .5*PHYS.g*T*T)/T };
  for (let k = 0; k < 10; k++){
    const l = landing(from, v, spin);
    v.vx += (target.x - l.x)/T; v.vy += (target.y - l.y)/T; v.vz += .5*PHYS.g*(T - l.t);
  }
  return v;
}
