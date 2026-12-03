// Tennis tavolo · lo scambio. Puro (niente DOM): macchina a stati di un punto, dal servizio alla fine. Tiene la
// pallina, giudica rimbalzi, rete e uscite, fa giocare l'avversario (se c'è) e riceve gli swing di chi gioca.
// Lati: 0 = chi gioca, 1 = avversario. Fasi: 'ready' (si aspetta il servizio) → 'toss' (pallina alzata per chi gioca)
// → 'live' (pallina in gioco) → 'over' (punto finito: { winner, reason, by }).
// Motivi: 'net' rete · 'short' rimbalzo nel proprio campo · 'long' oltre il fondo · 'wide' fuori di lato ·
// 'missed' pallina non presa · 'timing' swing a vuoto (troppo presto o troppo tardi) e pallina passata · 'returned' (solo allenamento: risposta buona).
import { TABLE, STEP_S, createBall, stepBall, predictContact, solveShot } from './physics.js';
import { realize } from './cpu.js';
import { WINDOW, ARBITER, POWER, windowFor, createRhythm, timingOf, aimFromTiming, pushFromTiming, sideFromBall, shotFromSwing, replaces, dirOfX } from '../input/swing.js';

export const RALLY = Object.freeze({
  servePos: Object.freeze([Object.freeze({ x: 0, y: -1.52, z: .16 }), Object.freeze({ x: 0, y: 1.5, z: .3 })]),
  tossVz: 2.9,          // la pallina del servizio sale da sola (circa 0,4 m) e torna in mano
  readyS: Object.freeze([.9, 1.15]),   // attesa prima del servizio: chi gioca, avversario
  retossS: .55,         // se nessuno colpisce, la pallina torna in mano e si rialza: nessun fallo
  cpuEdgeS: .04,        // l'avversario colpisce almeno tanto dopo il rimbalzo e prima della fine dell'arco
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// lancio del servizio di chi gioca: sempre uguale, calcolato una volta (secondi dal lancio)
const TOSS = (() => {
  const b = createBall({ ...RALLY.servePos[0], vz: RALLY.tossVz });
  let i = 0, tApex = 0, zApex = b.z;
  for (; i < 600; i++){ stepBall(b); if (!tApex && b.vz <= 0){ tApex = (i + 1)*STEP_S; zApex = b.z; } if (b.vz < 0 && b.z <= RALLY.servePos[0].z) break; }
  return Object.freeze({ tApex, zApex, tEnd: (i + 1)*STEP_S });
})();

/**
 * Regole del colpo di chi gioca (numeri in input/swing.js, ripresi dal simulatore di tennis NATPF, dati di fiera):
 *  · il momento di contatto è il punto più alto dopo il rimbalzo (al servizio: il punto più alto del lancio);
 *  · uno swing fino a `earlyS` prima resta IN ATTESA e la pallina parte al contatto; uno swing dopo colpisce subito,
 *    fino a `lateS` dopo e comunque prima del secondo rimbalzo; prima di `earlyS` è uno swing a vuoto (pausa breve);
 *  · voto e direzione usano lo scarto corretto: − anticipo umano − ritmo di chi gioca (+ ritardo dello schermo);
 *  · direzione = tempo × lato (dritto/rovescio) × mano; oltre la finestra della direzione la pallina è spinta in fuori;
 *  · per scambio (dal proprio colpo al successivo) contano due swing (preparazione + colpo): ogni swing in più,
 *    anche con la pallina dall'altra parte, sporca il colpo verso l'esterno;
 *  · le finestre si allargano con le palline lente e si stringono con le veloci.
 *
 * @param {object} o
 * @param {0|1} o.server        chi serve
 * @param {object|null} o.cpu   avversario (createCpu) oppure null: nessun colpo automatico (prove delle regole)
 * @param {boolean} o.feeder    allenamento: una macchina lancia la pallina, la risposta buona chiude lo scambio
 * @param {string} o.level      livello: sceglie le finestre di chi gioca (WINDOW)
 * @param {object} o.win        finestre esplicite { dirS, earlyS, lateS } (prove)
 * @param {object} o.rhythm     ritmo di chi gioca (createRhythm): vive oltre il punto, lo tiene chi crea gli scambi
 * @param {1|-1} o.forehandDir  mano: +1 destra, −1 sinistra (forehandDirOf)
 */
export function createRally({ server = 0, cpu = null, feeder = false, level = 'facile', win = null, rhythm = createRhythm(), forehandDir = 1,
  latencyMs = WINDOW.latencyMs, anticipationS = WINDOW.anticipationS } = {}){
  if (feeder) server = 1;
  const W = { ...windowFor(level), ...(win || {}) }, latS = latencyMs/1000;
  const ball = createBall(RALLY.servePos[server]);
  const S = {
    t: 0, phase: 'ready', server, lastHitter: null, bounced: 0, hits: 0, over: null, timer: RALLY.readyS[server],
    swungBad: false, coolUntil: 0, pending: null, queued: null, swings: 0, incoming: null, cpuDue: null, cpuAim: null, cpuX: 0, lastShot: null, lastSide: 1,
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
    S.pending = null; S.queued = null; if (side === 0) S.swings = 0; S.cpuDue = null; S.cpuAim = null; S.incoming = null; S.swungBad = false; S.coolUntil = 0;
    if (side === 1){
      S.cpuX = ball.x;
      const p = predictContact(ball, 0);
      // pallina lenta: finestre più larghe; veloce: più strette (tennis: finestra × 15/|vz| fino a × 1,8)
      const k = !p ? 1 : clamp(WINDOW.speedRef/Math.max(.1, p.speed), WINDOW.speedMin, WINDOW.speedMax);
      if (p) S.incoming = { t0: S.t + p.tApex, tBounce: S.t + p.tBounce, tEnd: S.t + p.tEnd, apex: p.apex, bounce: p.bounce, serve: false, speed: p.speed, dirS: W.dirS*k, lateS: W.lateS*k };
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
    const p = S.pending, extra = Math.max(0, S.swings - ARBITER.cleanSwings);
    const side = p.side || sideFromBall(ball.x, forehandDir), c = side*forehandDir;
    let shot, aim, tRaw = p.tRaw;
    if (p.serve){
      // servizio: semplice e largo di manica. Niente spinta in fuori, niente errori di forza, il ritmo non impara.
      aim = aimFromTiming(clamp(p.tRaw/2, -1, 1), c);
      shot = shotFromSwing({ aim, power: clamp(p.power, POWER.softBelow, POWER.longAbove), spin: p.spin });
    } else {
      // agitare a caso: ogni swing oltre i due «puliti» sposta il tempo verso l'esterno di mezza finestra
      tRaw = p.tRaw + (p.tRaw < 0 ? -1 : 1)*ARBITER.mashPush*extra;
      aim = aimFromTiming(tRaw, c);
      shot = shotFromSwing({ aim, push: pushFromTiming(tRaw), power: p.power, spin: p.spin });
      if (!p.noLearn && !extra) rhythm.add(p.errS - p.anticipS);   // agitando a caso il ritmo non si impara
    }
    const v = solveShot(ball, shot.target, shot.flightS, shot.spin);
    hit(0, v, shot.spin);
    S.lastSide = side;
    S.lastShot = { ...shot, t: p.t, tRaw, ecS: p.ecS, errS: p.errS, grade: p.grade, aim, side, dir: dirOfX(shot.target.x), power: p.power, strength: p.power, extra, serve: p.serve, u: -p.t };
    evs.push({ ...S.lastShot, type: 'hit', side: 0, stroke: side });
  }
  function cpuHit(plan, evs, serve = false){
    const v = realize(plan, ball);
    hit(1, v, plan.spin);
    evs.push({ type: 'hit', side: 1, kind: plan.kind, serve });
  }

  /** dallo swing al colpo in attesa: scarto, tempo corretto, istante in cui la pallina parte */
  function make({ t, power, force, spin, side, anticipS, noLearn }){
    const inc = S.incoming, errS = inc.t0 - t + latS;
    const tm = timingOf(errS, { dirS: inc.dirS, anticipationS: anticipS, rhythmS: inc.serve ? 0 : rhythm.value });
    return { ...tm, tSwing: t, at: Math.max(t, inc.t0), errS, anticipS, power, force, spin, side, serve: inc.serve, noLearn };
  }

  function step(dt = STEP_S){
    const evs = [];
    S.t += dt;
    if (S.phase === 'ready'){
      S.timer -= dt;
      if (S.timer > 0) return evs;
      if (S.server === 0){
        Object.assign(ball, createBall({ ...RALLY.servePos[0], vz: RALLY.tossVz }));
        S.phase = 'toss'; S.swungBad = false; S.coolUntil = 0; S.swings = 0;
        S.incoming = { t0: S.t + TOSS.tApex, tBounce: S.t, tEnd: S.t + TOSS.tEnd, apex: { x: ball.x, y: ball.y, z: TOSS.zApex }, bounce: null, serve: true, dirS: W.dirS, lateS: W.lateS };
        // uno swing fatto poco prima del lancio resta in attesa fino al punto più alto
        if (S.queued){ S.pending = make(S.queued); S.queued = null; }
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
   * Swing di chi gioca.
   *  t      istante dello swing sull'orologio dello scambio (di base adesso; può essere poco nel passato: è il picco)
   *  power  forza 0…1 · force: misura per confrontare due swing (picco in °/s; di base la forza) · spin
   *  side   +1 dritto, −1 rovescio, 0 non letto (decide la posizione della pallina)
   *  anticipationS  anticipo costante da togliere (tastiera: più piccolo)
   * → { ignored: true }                   non è il momento (pallina dall'altra parte, punto finito, pausa dopo un vuoto)
   * → { ignored: true, kept: true }       c'è già uno swing in attesa migliore di questo
   * → { hit: false, early, errS }         a vuoto: troppo presto o troppo tardi
   * → { hit: true, held, replaced, errS, ecS, t, tRaw, grade, u }   preso: parte subito (held: false) o al contatto
   */
  function swing({ t = S.t, power = .5, force = null, spin = 0, side = 0, anticipationS: ant = anticipationS, noLearn = false } = {}){
    const sw = { t, power, force: Number.isFinite(force) ? force : power, spin, side: Math.sign(side) || 0, anticipS: ant, noLearn };
    // servizio di chi gioca: lo swing fatto prima che la pallina si alzi aspetta il lancio (l'ultimo vale)
    // (solo se manca poco al punto più alto: prima non conta e non costa nulla)
    if (S.phase === 'ready' && S.server === 0){
      if (S.t + Math.max(0, S.timer) + TOSS.tApex - t > WINDOW.serveEarlyS) return { ignored: true };
      S.queued = sw; return { hit: true, held: true, queued: true, serve: true };
    }
    // ogni swing dello scambio conta, anche con la pallina dall'altra parte: chi agita a caso si riconosce da lì
    // (corretto il 03/12: contano solo gli swing con la pallina in arrivo; uno swing di prova a pallina lontana non costa)
    if ((S.phase === 'live' && S.lastHitter === 1) || (S.phase === 'ready' && S.server === 1)) S.swings++;
    const mine = S.phase === 'toss' || (S.phase === 'live' && S.lastHitter === 1);
    if (!mine || !S.incoming) return { ignored: true };
    if (t < S.coolUntil) return { ignored: true, cooling: true };
    const inc = S.incoming, p = make(sw);
    if (inc.serve){
      // servizio: nessuno swing a vuoto. Prima del punto più alto aspetta, dopo colpisce subito.
      if (S.pending && !replaces(p, S.pending)) return { ignored: true, kept: true };
      const replaced = !!S.pending; S.pending = p;
      return { hit: true, held: p.at > S.t, replaced, serve: true, errS: p.errS, ecS: p.ecS, t: p.t, tRaw: p.tRaw, grade: p.grade, u: -p.t };
    }
    const tLate = Math.min(inc.t0 + inc.lateS, inc.tEnd - WINDOW.lateEdgeS);
    if (p.errS > W.earlyS || t > tLate){
      // a vuoto. Troppo presto: uno swing in attesa buono resta dov'è; la pausa è breve, si può riprovare.
      S.swungBad = true; S.coolUntil = t + WINDOW.whiffCooldownMs/1000;
      return { hit: false, early: p.errS > 0, errS: p.errS, u: -clamp(p.tRaw, -1.5, 1.5) };
    }
    if (S.pending && !replaces(p, S.pending)) return { ignored: true, kept: true };
    const replaced = !!S.pending; S.pending = p;
    return { hit: true, held: p.at > S.t, replaced, errS: p.errS, ecS: p.ecS, t: p.t, tRaw: p.tRaw, grade: p.grade, u: -p.t };
  }

  return {
    ball, step, swing, hit, canHit, win: W, forehandDir,
    get t(){ return S.t; }, get phase(){ return S.phase; }, get server(){ return S.server; }, get over(){ return S.over; },
    get hits(){ return S.hits; }, get lastHitter(){ return S.lastHitter; }, get bounced(){ return S.bounced; },
    /** pallina in arrivo per chi gioca: { t0, tBounce, tEnd, apex, bounce, serve } (tempi assoluti dello scambio) */
    get incoming(){ return S.incoming; },
    /**
     * Per la barra e l'anello del tempo: istante t rispetto al contatto, in finestre della direzione (< 0 prima del
     * contatto). È il tempo VERO della pallina: l'anticipo umano si toglie solo nel voto dello swing.
     */
    u(t = S.t){ return S.incoming ? (t - S.incoming.t0 - latS)/S.incoming.dirS : null; },
    /** mira (−1…1) e lato se lo swing arrivasse all'istante t: per l'anteprima della direzione */
    aimAt(t = S.t, side = 0, ant = anticipationS){
      if (!S.incoming) return null;
      const tm = timingOf(S.incoming.t0 - t + latS, { dirS: S.incoming.dirS, anticipationS: ant, rhythmS: S.incoming.serve ? 0 : rhythm.value });
      const sd = Math.sign(side) || sideFromBall(S.incoming.apex.x, forehandDir);
      return { aim: aimFromTiming(S.incoming.serve ? tm.tRaw/2 : tm.t, sd*forehandDir), side: sd, t: tm.t, grade: tm.grade };
    },
    /** lato atteso per la pallina in arrivo (o l'ultimo giocato) */
    get side(){ return S.pending?.side || (S.incoming && !S.incoming.serve ? sideFromBall(S.incoming.apex.x, forehandDir) : S.lastSide); },
    get pending(){ return S.pending || S.queued; }, get swings(){ return S.swings; },
    get cpuAim(){ return S.cpuAim; }, get cpuX(){ return S.cpuX; }, get lastShot(){ return S.lastShot; },
    get cooling(){ return S.t < S.coolUntil; }, get rhythmS(){ return rhythm.value; },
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
