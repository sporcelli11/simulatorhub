// Tennis tavolo · lo scambio. Puro (niente DOM): macchina a stati di un punto, dal servizio alla fine. Tiene la
// pallina, giudica rimbalzi, rete e uscite, fa giocare l'avversario (se c'è) e riceve gli swing di chi gioca.
// Lati: 0 = chi gioca, 1 = avversario. Fasi: 'ready' (si aspetta il servizio) → 'toss' (pallina alzata per chi gioca)
// → 'live' (pallina in gioco) → 'over' (punto finito: { winner, reason, by }).
// Motivi: 'net' rete · 'short' rimbalzo nel proprio campo · 'long' oltre il fondo · 'wide' fuori di lato ·
// 'missed' pallina non presa · 'timing' swing fuori tempo · 'returned' (solo allenamento: risposta buona).
import { TABLE, STEP_S, createBall, stepBall, predictContact, solveShot } from './physics.js';
import { realize } from './cpu.js';
import { WINDOW, judgeTiming, shotFromSwing } from '../input/swing.js';

export const RALLY = Object.freeze({
  servePos: Object.freeze([Object.freeze({ x: 0, y: -1.52, z: .16 }), Object.freeze({ x: 0, y: 1.5, z: .3 })]),
  tossVz: 2.9,          // la pallina del servizio sale da sola (circa 0,4 m) e torna in mano
  readyS: Object.freeze([.9, 1.15]),   // attesa prima del servizio: chi gioca, avversario
  retossS: .55,         // se nessuno colpisce, la pallina torna in mano e si rialza: nessun fallo
  cpuEdgeS: .04,        // l'avversario colpisce almeno tanto dopo il rimbalzo e prima della fine dell'arco
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * @param {object} o
 * @param {0|1} o.server        chi serve
 * @param {object|null} o.cpu   avversario (createCpu) oppure null: nessun colpo automatico (prove delle regole)
 * @param {boolean} o.feeder    allenamento: una macchina lancia la pallina, la risposta buona chiude lo scambio
 * @param {number} o.halfMs     metà finestra del colpo di chi gioca
 */
export function createRally({ server = 0, cpu = null, feeder = false, halfMs = WINDOW.halfMs.facile, latencyMs = WINDOW.latencyMs } = {}){
  if (feeder) server = 1;
  const ball = createBall(RALLY.servePos[server]);
  const S = {
    t: 0, phase: 'ready', server, lastHitter: null, bounced: 0, hits: 0, over: null, timer: RALLY.readyS[server],
    swungBad: false, coolUntil: 0, pending: null, incoming: null, cpuDue: null, cpuAim: null, cpuX: 0, lastShot: null,
  };

  const canHit = side => S.phase === 'live' && S.lastHitter === 1 - side && S.bounced === 1;

  function end(winner, reason, by, evs){
    S.phase = 'over'; S.over = { winner, reason, by, hits: S.hits };
    S.incoming = null; S.pending = null; S.cpuDue = null;
    evs?.push({ type: 'over', ...S.over });
  }

  /** colpo «a mano» (prove, e base dei colpi veri): la pallina parte da dove si trova con la velocità data */
  function hit(side, v, spin = 0){
    if (S.phase === 'over') return false;
    ball.vx = v.vx; ball.vy = v.vy; ball.vz = v.vz; ball.spin = spin; ball.left = false;
    S.phase = 'live'; S.lastHitter = side; S.bounced = 0; S.hits++;
    S.pending = null; S.cpuDue = null; S.cpuAim = null; S.incoming = null; S.swungBad = false; S.coolUntil = 0;
    if (side === 1){
      S.cpuX = ball.x;
      const p = predictContact(ball, 0);
      if (p) S.incoming = { t0: S.t + p.tApex, tBounce: S.t + p.tBounce, tEnd: S.t + p.tEnd, apex: p.apex, bounce: p.bounce, serve: false };
    } else if (cpu && !feeder){
      const p = predictContact(ball, 1);
      if (p){
        const plan = cpu.plan({ speed: p.speed, reach: Math.abs(p.apex.x - S.cpuX), spin, hits: S.hits });
        S.cpuAim = { x: p.apex.x, y: p.apex.y, z: p.apex.z, t: S.t + p.tApex, whiff: plan.kind === 'whiff' };
        if (plan.kind !== 'whiff'){
          const at = clamp(p.tApex + plan.timingErrMs/1000, p.tBounce + RALLY.cpuEdgeS, Math.max(p.tBounce + RALLY.cpuEdgeS, p.tEnd - RALLY.cpuEdgeS));
          S.cpuDue = { t: S.t + at, plan };
        }
      }
    }
    return true;
  }

  function judge(ev, evs){
    const H = S.lastHitter, R = 1 - H;
    const receiverFails = () => end(H, R === 0 && S.swungBad ? 'timing' : 'missed', R, evs);
    if (S.bounced === 1){
      // la pallina era buona: chi riceve non l'ha rimandata (secondo rimbalzo, uscita dal tavolo, rete da dietro)
      if (ev.type === 'bounce' || ev.type === 'out' || ev.type === 'net') receiverFails();
      return;
    }
    if (ev.type === 'net') end(R, 'net', H, evs);
    else if (ev.type === 'bounce'){
      if (ev.side === H) end(R, 'short', H, evs);
      else { S.bounced = 1; if (feeder && H === 0) end(0, 'returned', 0, evs); }
    } else if (ev.type === 'out'){
      end(R, Math.abs(ev.y) > TABLE.halfL ? 'long' : 'wide', H, evs);
    }
  }

  function playerHit(evs){
    const p = S.pending, shot = shotFromSwing(p);
    const v = solveShot(ball, shot.target, shot.flightS, shot.spin);
    hit(0, v, shot.spin);
    S.lastShot = { ...shot, u: p.u, dir: p.dir, strength: p.strength, serve: p.serve };
    evs.push({ type: 'hit', side: 0, ...S.lastShot });
  }
  function cpuHit(plan, evs, serve = false){
    const v = realize(plan, ball);
    hit(1, v, plan.spin);
    evs.push({ type: 'hit', side: 1, kind: plan.kind, serve });
  }

  function step(dt = STEP_S){
    const evs = [];
    S.t += dt;
    if (S.phase === 'ready'){
      S.timer -= dt;
      if (S.timer > 0) return evs;
      if (S.server === 0){
        const b = createBall({ ...RALLY.servePos[0], vz: RALLY.tossVz });
        let i = 0, tApex = 0, zApex = b.z;
        for (; i < 600; i++){ stepBall(b); if (!tApex && b.vz <= 0){ tApex = (i + 1)*STEP_S; zApex = b.z; } if (b.vz < 0 && b.z <= RALLY.servePos[0].z) break; }
        Object.assign(ball, createBall({ ...RALLY.servePos[0], vz: RALLY.tossVz }));
        S.phase = 'toss'; S.swungBad = false; S.coolUntil = 0;
        S.incoming = { t0: S.t + tApex, tBounce: S.t, tEnd: S.t + (i + 1)*STEP_S, apex: { x: ball.x, y: ball.y, z: zApex }, bounce: null, serve: true };
        evs.push({ type: 'toss' });
      } else if (cpu){
        const plan = cpu.plan({}, { serve: true });
        cpuHit(feeder ? { ...plan, kind: 'return', target: { x: plan.target.x, y: Math.max(plan.target.y, -1.1) } } : plan, evs, true);
      }
      return evs;
    }
    if (S.phase === 'toss'){
      stepBall(ball, dt);
      if (S.pending && S.t >= S.pending.at) playerHit(evs);
      else if (ball.vz < 0 && ball.z <= RALLY.servePos[0].z){
        Object.assign(ball, createBall(RALLY.servePos[0]));
        S.phase = 'ready'; S.timer = RALLY.retossS; S.incoming = null; S.pending = null;
        evs.push({ type: 'retoss' });
      }
      return evs;
    }
    const ev = stepBall(ball, dt);
    if (ev) evs.push(ev);
    if (S.phase !== 'live') return evs;
    if (ev) judge(ev, evs);
    if (S.phase !== 'live') return evs;
    if (S.pending && canHit(0) && S.t >= S.pending.at) playerHit(evs);
    else if (S.cpuDue && S.t >= S.cpuDue.t && canHit(1)) cpuHit(S.cpuDue.plan, evs);
    return evs;
  }

  /**
   * Swing di chi gioca. t = istante dello swing sull'orologio dello scambio (di base adesso).
   * → { ignored: true } se non è il momento (pallina dall'altra parte, punto finito, pausa dopo uno swing a vuoto)
   * → { hit: false, early, dtMs } fuori dalla finestra
   * → { hit: true, u, dir, zone, dtMs, queued } dentro: il colpo parte subito o appena la pallina ha rimbalzato
   */
  function swing({ t = S.t, strength = .5, spin = 0 } = {}){
    const mine = S.phase === 'toss' || (S.phase === 'live' && S.lastHitter === 1);
    if (!mine || !S.incoming || S.pending || t < S.coolUntil) return { ignored: true };
    const dtMs = (t - S.incoming.t0)*1000 - latencyMs;
    const j = judgeTiming(dtMs, halfMs);
    if (!j.hit){
      S.swungBad = true; S.coolUntil = t + WINDOW.whiffCooldownMs/1000;
      return { hit: false, early: j.early, dtMs };
    }
    const serve = S.phase === 'toss';
    S.pending = { at: serve ? t : Math.max(t, S.incoming.tBounce + WINDOW.queueLeadMs/1000), u: j.u, dir: j.dir, strength, spin, serve };
    return { ...j, dtMs, queued: !serve && !canHit(0) };
  }

  return {
    ball, step, swing, hit, canHit, halfMs,
    get t(){ return S.t; }, get phase(){ return S.phase; }, get server(){ return S.server; }, get over(){ return S.over; },
    get hits(){ return S.hits; }, get lastHitter(){ return S.lastHitter; }, get bounced(){ return S.bounced; },
    /** pallina in arrivo per chi gioca: { t0, tBounce, tEnd, apex, bounce, serve } (tempi assoluti dello scambio) */
    get incoming(){ return S.incoming; },
    /** scarto dal momento ideale in unità di finestra (−1…1 dentro la finestra) all'istante t; null se nulla in arrivo */
    u(t = S.t){ return S.incoming ? ((t - S.incoming.t0)*1000 - latencyMs)/halfMs : null; },
    get pending(){ return S.pending; }, get cpuAim(){ return S.cpuAim; }, get cpuX(){ return S.cpuX; }, get lastShot(){ return S.lastShot; },
    get cooling(){ return S.t < S.coolUntil; },
  };
}

/** Parole per il motivo del punto, viste da chi gioca. by = chi ha sbagliato (0 chi gioca, 1 avversario). */
export function reasonText(reason, by){
  const you = by === 0;
  switch (reason){
    case 'net': return you ? 'Rete: colpo troppo basso' : 'Rete dell\'avversario';
    case 'short': return you ? 'Corta: colpo troppo piano' : 'L\'avversario l\'ha messa nel suo campo';
    case 'long': return you ? 'Lunga: colpo troppo forte' : 'Lunga: l\'avversario ha esagerato';
    case 'wide': return you ? 'Fuori di lato' : 'Fuori: l\'avversario l\'ha allargata';
    case 'timing': return 'Fuori tempo';
    case 'missed': return you ? 'Mancata: nessun colpo' : 'L\'avversario l\'ha mancata';
    case 'returned': return 'Risposta buona';
    default: return '';
  }
}
/** Una parola sola, per il telefono e il tabellino. */
export const REASON_WORD = Object.freeze({ net: 'Rete', short: 'Corta', long: 'Lunga', wide: 'Fuori', timing: 'Fuori tempo', missed: 'Mancata', returned: 'Buona' });
