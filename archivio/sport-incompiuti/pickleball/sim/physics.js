// Pickleball · campo e palla. Puro (niente DOM), a passo fisso.
// Coordinate del gioco: x di lato (destra di chi gioca positiva), y lungo il campo (chi gioca sta in y < 0, la rete è
// in y = 0, l'avversario in y > 0), z altezza dal terreno. Lati: 0 = chi gioca, 1 = avversario.
// Misure ufficiali (docs/PICKLEBALL_GAME_DESIGN.md §4): campo 13,41 × 6,10 m, rete 0,86 m al centro e 0,91 ai pali,
// zona di non volée («cucina») 2,13 m per lato. Palla forata: l'aria la frena molto (resistenza quadratica), rimbalza
// poco (restituzione 0,66). Niente effetto in questa versione.

export const COURT = Object.freeze({
  length: 13.411, width: 6.096, halfL: 6.7055, halfW: 3.048,
  kitchen: 2.134,               // dalla rete alla linea della cucina
  netCenter: .8636, netPost: .9144,
  ballR: .037,
  lineTol: .03,                 // la palla che tocca la linea è buona (tolleranza del contatto)
});
export const STEP_S = 1/240;
export const AIR = Object.freeze({ g: 9.81, drag: .032, bounce: .66, grip: .84, netKeep: .12 });

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** lato del campo di un punto: 0 chi gioca (y < 0), 1 avversario */
export const sideOfY = y => (y < 0 ? 0 : 1);
/** segno di y per un lato: −1 per chi gioca, +1 per l'avversario */
export const signOf = side => (side === 0 ? -1 : 1);
/** altezza della rete a x metri dal centro: più bassa al centro, più alta ai pali */
export function netHeightAt(x){
  const k = clamp(Math.abs(x)/COURT.halfW, 0, 1);
  return COURT.netCenter + (COURT.netPost - COURT.netCenter)*k;
}
/** dentro il campo (linee comprese) */
export function inCourt(x, y, tol = COURT.lineTol){
  return Math.abs(x) <= COURT.halfW + tol && Math.abs(y) <= COURT.halfL + tol;
}
/** dentro la cucina (linea compresa): vale per i due lati */
export function inKitchen(y, tol = COURT.lineTol){
  return Math.abs(y) <= COURT.kitchen + tol;
}
/**
 * Lato da cui si serve: destra con punteggio pari, sinistra con punteggio dispari (+1 = destra di chi serve guardando
 * la rete). In coordinate del gioco la destra di chi gioca è x > 0, la destra dell'avversario è x < 0.
 */
export const serveSideOf = points => (points % 2 === 0 ? 1 : -1);
/** x (segno) del quadrato di servizio in cui deve cadere il servizio di `server` battuto dal suo lato `from` (±1) */
export function serveBoxSign(server, from){
  const xServer = server === 0 ? from : -from;   // dove sta chi serve, in coordinate del gioco
  return -Math.sign(xServer) || -1;              // in diagonale: dall'altra parte dell'asse
}
/**
 * Servizio buono? Deve cadere nel quadrato in diagonale: oltre la linea della cucina (la linea è cucina: corto),
 * entro il fondo e il lato, dalla parte giusta dell'asse (l'asse è buono).
 * → 'ok' | 'kitchen' (corto) | 'long' | 'wide' | 'box' (quadrato sbagliato)
 */
export function judgeServe(x, y, server, from){
  const s = signOf(1 - server), d = y*s, want = serveBoxSign(server, from);
  if (d <= COURT.kitchen + COURT.lineTol) return 'kitchen';
  if (d > COURT.halfL + COURT.lineTol) return 'long';
  if (Math.abs(x) > COURT.halfW + COURT.lineTol) return 'wide';
  if (x*want < -COURT.lineTol) return 'box';
  return 'ok';
}

export function createBall(o = {}){
  return { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, dead: false, rolling: false, ...o };
}
export const cloneBall = b => ({ x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, dead: b.dead, rolling: !!b.rolling });

/**
 * Un passo. Restituisce un evento oppure null:
 *  { type: 'bounce', x, y, side, in, kitchen, speed }   la palla tocca terra
 *  { type: 'net', x, z }                                 la palla finisce nella rete
 */
export function stepBall(b, dt = STEP_S){
  if (b.rolling){                                             // palla a terra: rotola e si ferma, nessun evento
    const f = Math.max(0, 1 - 2.2*dt); b.vx *= f; b.vy *= f; b.x += b.vx*dt; b.y += b.vy*dt;
    if ((b.y < 0) !== (b.y - b.vy*dt < 0) && Math.abs(b.x) <= COURT.halfW + .3){ b.y -= b.vy*dt; b.vy = 0; }   // si ferma contro la rete
    return null;
  }
  const sp = Math.hypot(b.vx, b.vy, b.vz), k = AIR.drag*sp;
  b.vx -= k*b.vx*dt; b.vy -= k*b.vy*dt; b.vz -= (AIR.g + k*b.vz)*dt;
  const y0 = b.y, x0 = b.x, z0 = b.z;
  b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt;
  // rete: attraversamento del piano y = 0 sotto il nastro (ai lati dei pali si passa)
  if ((y0 < 0) !== (b.y < 0) && y0 !== b.y){
    const f = y0/(y0 - b.y), x = x0 + (b.x - x0)*f, z = z0 + (b.z - z0)*f;
    if (Math.abs(x) <= COURT.halfW + .3 && z < netHeightAt(x) + COURT.ballR*.6){
      b.x = x; b.y = y0 < 0 ? -.03 : .03; b.z = z;
      b.vy = -b.vy*AIR.netKeep; b.vx *= .3; b.vz = Math.min(b.vz, 0)*.3; b.dead = true;
      return { type: 'net', x, z };
    }
  }
  if (b.z <= COURT.ballR && b.vz < 0){
    const speed = Math.hypot(b.vx, b.vy, b.vz);
    b.z = COURT.ballR; b.vz = -b.vz*AIR.bounce; b.vx *= AIR.grip; b.vy *= AIR.grip;
    if (b.vz < .6){ b.vz = 0; b.rolling = true; }             // palla ormai ferma: rotola
    return { type: 'bounce', x: b.x, y: b.y, side: sideOfY(b.y), in: inCourt(b.x, b.y), kitchen: inKitchen(b.y), speed };
  }
  return null;
}

/**
 * Volo previsto a partire da una palla: primo rimbalzo, colmo dopo il rimbalzo, secondo rimbalzo, rete.
 * → { net: bool, tBounce, bounce: {x, y}, apex: {x, y, z, t}, tSecond, clearance (m sopra il nastro), tNet,
 *     at(t) → {x, y, z} posizione al tempo t (campioni ogni passo, fino al secondo rimbalzo) }
 */
export function predict(ball, maxS = 6){
  const b = cloneBall(ball), path = [[b.x, b.y, b.z]];
  const out = { net: false, tBounce: null, bounce: null, apex: null, tSecond: null, clearance: null, tNet: null, path, speedAfter: 0 };
  let t = 0, prevY = b.y;
  for (let i = 0; i < maxS/STEP_S; i++){
    const z0 = b.z;
    const ev = stepBall(b); t += STEP_S; path.push([b.x, b.y, b.z]);
    if (out.tNet == null && (prevY < 0) !== (b.y < 0)){ out.tNet = t; out.clearance = (z0 + b.z)/2 - netHeightAt(b.x) - COURT.ballR; }
    prevY = b.y;
    if (ev?.type === 'net'){ out.net = true; out.tNet = t; out.clearance = ev.z - netHeightAt(ev.x) - COURT.ballR; break; }
    if (ev?.type === 'bounce'){
      if (out.tBounce == null){ out.tBounce = t; out.bounce = { x: ev.x, y: ev.y, in: ev.in, kitchen: ev.kitchen, side: ev.side }; out.speedAfter = Math.hypot(b.vx, b.vy); }
      else { out.tSecond = t; break; }
    } else if (out.tBounce != null && !out.apex && b.vz <= 0) out.apex = { x: b.x, y: b.y, z: b.z, t };
  }
  if (out.tBounce != null && !out.apex) out.apex = { x: b.x, y: b.y, z: b.z, t };
  out.tEnd = t;
  out.at = tt => { const p = path[clamp(Math.round(tt/STEP_S), 0, path.length - 1)]; return { x: p[0], y: p[1], z: p[2] }; };
  return out;
}

/**
 * Velocità di partenza perché la palla, da `from`, tocchi terra in `target` {x, y} dopo `flightS` secondi, con la
 * resistenza dell'aria (correzione a punto fisso sul volo simulato).
 */
export function solveShot(from, target, flightS){
  const T = Math.max(.25, flightS), zEnd = COURT.ballR;
  let vx = (target.x - from.x)/T, vy = (target.y - from.y)/T, vz = (zEnd - from.z)/T + .5*AIR.g*T;
  const n = Math.round(T/STEP_S);
  for (let it = 0; it < 9; it++){
    const b = { x: from.x, y: from.y, z: from.z, vx, vy, vz };
    for (let i = 0; i < n; i++){
      const sp = Math.hypot(b.vx, b.vy, b.vz), k = AIR.drag*sp;
      b.vx -= k*b.vx*STEP_S; b.vy -= k*b.vy*STEP_S; b.vz -= (AIR.g + k*b.vz)*STEP_S;
      b.x += b.vx*STEP_S; b.y += b.vy*STEP_S; b.z += b.vz*STEP_S;
    }
    const ex = target.x - b.x, ey = target.y - b.y, ez = zEnd - b.z;
    if (Math.abs(ex) + Math.abs(ey) + Math.abs(ez) < .004) break;
    vx += ex/T*1.12; vy += ey/T*1.12; vz += ez/T*1.05;
  }
  return { vx, vy, vz };
}

/**
 * Colpo «buono»: come solveShot, ma il volo si allunga finché la palla passa sopra la rete con almeno `clearM` di
 * margine (un colpo teso da vicino o da lontano diventa da solo più alto). → { vx, vy, vz, flightS, clearance }
 */
export function launch(from, target, flightS, clearM = .14){
  let T = flightS, v = null, c = null;
  for (let i = 0; i < 16; i++){
    v = solveShot(from, target, T);
    const p = predict({ ...from, ...v, dead: false }, T + .4);
    c = p.clearance;
    if ((from.y < 0) === (target.y < 0) || (!p.net && c != null && c >= clearM)) break;
    T *= 1.07;
  }
  return { ...v, flightS: T, clearance: c };
}

/** Colpo sbagliato in rete: il volo si accorcia finché la palla si ferma davvero nella rete. */
export function launchIntoNet(from, target, flightS){
  let T = flightS, v = solveShot(from, target, T);
  for (let i = 0; i < 24; i++){
    if (predict({ ...from, ...v, dead: false }, T + .4).net) break;
    T *= .92; v = solveShot(from, target, T);
    if (T < .3){ v.vz -= 1.2; }
  }
  return { ...v, flightS: T };
}
