// Pickleball · lo scambio. Puro (niente DOM): macchina a stati di un punto, dal servizio alla fine. Tiene la palla,
// sposta da sola le due racchette (chi gioca non cammina: decide tempo e forma del colpo), applica le regole e fa
// giocare l'avversario. Lati: 0 = chi gioca (y < 0), 1 = avversario.
// Fasi: 'ready' (si aspetta il servizio) → 'toss' (la palla del servizio di chi gioca cade e rimbalza da sola) → 'live'
// → 'over' ({ winner, reason, by, detail }).
// Regole, semplificate ma vere nello spirito:
//  · servizio dal basso, in diagonale, oltre la linea della cucina (la linea è corta): un solo tentativo;
//  · due rimbalzi: la risposta al servizio e il colpo dopo devono essere giocati dopo il rimbalzo;
//  · niente colpi al volo dentro la cucina (la zona di 2,13 m vicino alla rete);
//  · la palla è buona se tocca la linea; rete, fuori, secondo rimbalzo: punto all'altro.
// Motivi: 'net' rete · 'short' caduta nel proprio campo · 'long' · 'wide' · 'serve' servizio sbagliato (detail:
// 'kitchen' corto | 'long' | 'wide' | 'box') · 'kitchen' al volo nella cucina · 'twoBounce' al volo troppo presto ·
// 'missed' non presa · 'timing' swing a vuoto · 'returned' (solo allenamento: risposta buona).
import { COURT, STEP_S, createBall, stepBall, predict, launch, launchIntoNet, signOf, inKitchen, judgeServe, serveBoxSign } from './physics.js';
import { realize } from './cpu.js';
import { WINDOW, SHOT, ARBITER, windowFor, createRhythm, timingOf, aimFromTiming, pushFromTiming, sideFromBall, replaces, shotFromSwing, serveFromSwing, dirOfX } from '../input/swing.js';

export const RALLY = Object.freeze({
  readyS: Object.freeze([1.0, 1.25]),  // attesa prima del servizio: chi gioca, avversario
  retossS: .6,            // se nessuno colpisce, la palla torna in mano e risale: nessun fallo
  dropZ: 1.05,            // servizio: la palla cade dalla mano, rimbalza e si colpisce dopo il rimbalzo, dal basso
  serveX: 1.5,            // dove sta chi serve, a destra o a sinistra del centro
  backY: COURT.halfL + .35, netY: COURT.kitchen + .5,   // dove si aspetta: a fondo campo o dietro la linea della cucina
  volleyY: COURT.kitchen + .35,                         // al volo si colpisce qui, mai dentro la cucina
  volleyZ: Object.freeze([.35, 2.25]),                  // altezze a cui si può prendere al volo
  overheadZ: 1.9, overheadHitZ: 1.65,                   // palla molto alta dopo il rimbalzo: si colpisce mentre scende
  deepY: COURT.halfL + 2.6,                             // non si arretra oltre tanto dal fondo
  playerMove: 9, arm: 1.0, reactS: .22,                 // chi gioca arriva sempre; l'avversario ha la sua velocità
  cpuEdgeS: .05,
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// servizio di chi gioca: la palla cade, rimbalza e risale. Sempre uguale, calcolato una volta (secondi dalla caduta)
const TOSS = (() => {
  const b = createBall({ x: 0, y: -8, z: RALLY.dropZ });
  let tBounce = 0, tHit = 0, zHit = 0, tEnd = 0;
  for (let i = 1; i < 900; i++){
    const ev = stepBall(b);
    if (ev?.type === 'bounce'){ if (!tBounce) tBounce = i*STEP_S; else { tEnd = i*STEP_S; break; } }
    else if (tBounce && !tHit && b.vz <= 0){ tHit = i*STEP_S; zHit = b.z; }
  }
  return Object.freeze({ tBounce, tHit, zHit, tEnd });
})();

/**
 * Dove e quando `side` può colpire una palla di cui si conosce il volo previsto `p` (predict).
 * → { t (secondi da adesso), x, y, z, volley, tBounce, tEnd } oppure null (palla in rete o fuori: si lascia andare).
 *  mayVolley: le regole lo permettono (dal quarto colpo dello scambio) · atNet: la racchetta è vicino alla rete
 *  kitchen: true = entra nella cucina e colpisce al volo lì (errore dell'avversario)
 */
export function planContact(p, side, { mayVolley = false, atNet = false, kitchen = false } = {}){
  if (p.net) return null;
  const s = signOf(side), path = p.path, nB = p.tBounce != null ? Math.round(p.tBounce/STEP_S) : path.length - 1;
  if (mayVolley && atNet){
    const yP = kitchen ? 1.2 : RALLY.volleyY;
    for (let i = 1; i <= nB && i < path.length; i++){
      if (path[i][1]*s >= yP){
        const [x, y, z] = path[i];
        if (i < nB && z >= RALLY.volleyZ[0] && z <= RALLY.volleyZ[1] && Math.abs(x) < COURT.halfW + .8) return { t: i*STEP_S, x, y, z, volley: true, tBounce: null, tEnd: i*STEP_S + .3 };
        break;
      }
    }
  }
  if (kitchen) return null;
  if (!p.bounce || p.bounce.side !== side || !p.bounce.in || !p.apex) return null;
  const nEnd = p.tSecond != null ? Math.round(p.tSecond/STEP_S) : path.length - 1;
  let n = Math.round(p.apex.t/STEP_S);
  if (p.apex.z > RALLY.overheadZ) while (n < nEnd - 12 && path[n][2] > RALLY.overheadHitZ) n++;
  while (n > nB + 24 && Math.abs(path[n][1]) > RALLY.deepY) n--;
  n = clamp(n, nB + 20, Math.max(nB + 20, nEnd - 14));
  n = Math.min(n, path.length - 1);
  const [x, y, z] = path[n];
  return { t: n*STEP_S, x, y, z, volley: false, tBounce: p.tBounce, tEnd: p.tSecond ?? p.tEnd };
}

/**
 * @param {object} o
 * @param {0|1} o.server        chi serve · o.serveFrom: +1 dalla sua destra, −1 dalla sua sinistra (punteggio pari/dispari)
 * @param {object|null} o.cpu   avversario (createCpu) oppure null: nessun colpo automatico (prove delle regole)
 * @param {boolean} o.feeder    allenamento: una macchina lancia la palla, la risposta buona chiude lo scambio
 * @param {string} o.level      livello: sceglie le finestre di chi gioca
 * @param {object} o.win        finestre esplicite { dirS, earlyS, lateS } (prove)
 * @param {object} o.rhythm     ritmo di chi gioca: vive oltre il punto
 * @param {1|-1} o.forehandDir  mano: +1 destra, −1 sinistra
 */
export const SERVE_DROP = TOSS;

export function createRally({ server = 0, serveFrom = 1, cpu = null, feeder = false, level = 'facile', win = null, rhythm = createRhythm(),
  forehandDir = 1, anticipationS = WINDOW.anticipationS } = {}){
  if (feeder) server = 1;
  const W = { ...windowFor(level), ...(win || {}) };
  const xServer = feeder ? 0 : (server === 0 ? 1 : -1)*serveFrom*RALLY.serveX;                           // chi riceve sta in diagonale
  const pos = [{ x: server === 0 ? xServer : -xServer, y: -RALLY.backY }, { x: server === 1 ? xServer : -xServer, y: RALLY.backY }];
  const goal = [{ ...pos[0] }, { ...pos[1] }];
  const servePoint = side => ({ x: pos[side].x, y: signOf(side)*(COURT.halfL + .3), z: RALLY.dropZ });
  const ball = createBall(feeder ? { x: 0, y: COURT.halfL - .6, z: .95 } : servePoint(server));
  const S = {
    t: 0, phase: 'ready', server, lastHitter: null, bounced: 0, hits: 0, over: null, timer: RALLY.readyS[server],
    swungBad: false, coolUntil: 0, pending: null, queued: null, swings: 0, incoming: null, cpuDue: null, cpuAim: null,
    lastShot: null, lastSide: 1, atNet: [false, false], lastKind: [null, null], mark: null,
  };
  const moveSpeed = [RALLY.playerMove, cpu?.level?.move ?? 4.4];
  const boxSign = serveBoxSign(server, serveFrom);

  function end(winner, reason, by, evs, detail = null){
    if (S.phase === 'over') return;
    S.phase = 'over'; S.over = { winner, reason, by, hits: S.hits, detail };
    S.incoming = null; S.pending = null; S.cpuDue = null;
    evs?.push({ type: 'over', ...S.over });
  }
  const home = side => { goal[side] = { x: 0, y: signOf(side)*(S.atNet[side] ? RALLY.netY : RALLY.backY) }; };

  /**
   * Colpo «a mano» (prove, e base dei colpi veri): la palla parte da dove si trova con la velocità data.
   * Qui si applicano le regole del colpo: due rimbalzi e cucina. → false se il colpo è un fallo o lo scambio è finito.
   */
  function hit(side, v, { kind = 'drive', evs = null } = {}){
    if (S.phase === 'over') return false;
    const volley = S.hits >= 1 && S.bounced === 0, at = { x: ball.x, y: ball.y, z: ball.z };
    ball.vx = v.vx; ball.vy = v.vy; ball.vz = v.vz; ball.dead = false;
    S.phase = 'live';
    S.pending = null; S.queued = null; S.cpuDue = null; S.cpuAim = null; S.incoming = null; S.swungBad = false; S.coolUntil = 0; S.mark = null;
    if (side === 0) S.swings = 0;
    if (volley && !feeder && S.hits < 3){ S.lastHitter = side; S.hits++; end(1 - side, 'twoBounce', side, evs); return false; }
    if (volley && inKitchen(at.y)){ S.lastHitter = side; S.hits++; end(1 - side, 'kitchen', side, evs); return false; }
    S.lastHitter = side; S.bounced = 0; S.hits++; S.lastKind[side] = kind;
    const p = predict(ball), R = 1 - side;
    const good = !p.net && p.bounce && p.bounce.side === R && (S.hits === 1 && !feeder ? judgeServe(p.bounce.x, p.bounce.y, server, serveFrom) === 'ok' : p.bounce.in);
    // chi ha colpito: a rete dopo la risposta al servizio e dopo una palla corta, altrimenti resta dov'è
    if (!feeder && (S.hits === 2 || (S.hits > 2 && (kind === 'dink' || volley)))) S.atNet[side] = true;
    else if (kind === 'lob' && !volley && Math.abs(at.y) > 4) S.atNet[side] = false;
    home(side);
    if (!good){ goal[R] = { ...pos[R] }; return true; }
    S.mark = { x: p.bounce.x, y: p.bounce.y, t: S.t + p.tBounce };
    const near = Math.abs(pos[R].y) < COURT.kitchen + 2.2;
    const mayVolley = feeder ? false : S.hits >= 3;
    if (R === 0){
      const c = planContact(p, 0, { mayVolley, atNet: S.atNet[0] && near });
      if (c){
        // palla lenta: finestre più larghe; veloce: più strette
        const sp = p.speedAfter || Math.hypot(ball.vx, ball.vy), k = clamp(WINDOW.speedRef/Math.max(.1, c.volley ? Math.hypot(ball.vx, ball.vy)*.8 : sp), WINDOW.speedMin, WINDOW.speedMax);
        S.incoming = { t0: S.t + c.t, tBounce: c.tBounce != null ? S.t + c.tBounce : null, tEnd: S.t + c.tEnd, pos: { x: c.x, y: c.y, z: c.z }, bounce: c.volley ? null : p.bounce,
          volley: c.volley, serve: false, dirS: W.dirS*k, lateS: W.lateS*k };
        goal[0] = { x: c.x, y: c.y };
        if (!c.volley && Math.abs(c.y) > COURT.kitchen + 2.5) S.atNet[0] = false;
      }
    } else if (cpu && !feeder){
      const sp = Math.hypot(ball.vx, ball.vy);
      let c = planContact(p, 1, { mayVolley, atNet: S.atNet[1] && near });
      if (c){
        const need = Math.max(0, Math.hypot(c.x - pos[1].x, c.y - pos[1].y) - RALLY.arm), can = moveSpeed[1]*Math.max(.05, c.t - RALLY.reactS);
        const reach = clamp(need/Math.max(.1, can), 0, 2);
        let plan = cpu.plan({ speed: sp, reach, hits: S.hits, volley: c.volley, short: !c.volley && Math.abs(c.y) < COURT.kitchen + 1.2, rivalX: pos[0].x, rivalAtNet: S.atNet[0], from: { x: c.x, y: c.y } });
        if (reach > 1.12) plan = { ...plan, kind: 'whiff' };                 // non ci arriva
        if (plan.kind === 'kitchen'){
          const k = planContact(p, 1, { mayVolley, atNet: true, kitchen: true });
          if (k) c = k; else plan = { ...plan, kind: 'net' };
        }
        goal[1] = plan.kind === 'whiff' ? { x: pos[1].x + (c.x - pos[1].x)*.55, y: pos[1].y + (c.y - pos[1].y)*.55 } : { x: c.x, y: c.y };
        if (!c.volley && Math.abs(c.y) > COURT.kitchen + 2.5) S.atNet[1] = false;
        S.cpuAim = { x: c.x, y: c.y, z: c.z, t: S.t + c.t, whiff: plan.kind === 'whiff', volley: c.volley };
        if (plan.kind !== 'whiff'){
          const dtErr = c.volley ? 0 : clamp(plan.timingErrMs/1000, -RALLY.cpuEdgeS*2, RALLY.cpuEdgeS*2);
          const at2 = c.volley ? c.t : clamp(c.t + dtErr, c.tBounce + RALLY.cpuEdgeS, Math.max(c.tBounce + RALLY.cpuEdgeS, c.tEnd - RALLY.cpuEdgeS));
          S.cpuDue = { t: S.t + at2, plan, volley: c.volley };
        }
      }
    }
    return true;
  }

  function judge(ev, evs){
    const H = S.lastHitter, R = 1 - H;
    const receiverFails = () => end(H, R === 0 && S.swungBad ? 'timing' : 'missed', R, evs);
    if (S.bounced === 1){ receiverFails(); return; }        // la palla era buona: secondo rimbalzo o rete da dietro
    if (ev.type === 'net'){ end(R, S.hits === 1 && !feeder ? 'serve' : 'net', H, evs, S.hits === 1 && !feeder ? 'net' : null); return; }
    if (ev.side === H){ end(R, 'short', H, evs); return; }
    if (S.hits === 1 && !feeder){
      const j = judgeServe(ev.x, ev.y, server, serveFrom);
      if (j !== 'ok'){ end(R, 'serve', H, evs, j); return; }
    } else if (!ev.in){ end(R, Math.abs(ev.y) > COURT.halfL + COURT.lineTol ? 'long' : 'wide', H, evs); return; }
    S.bounced = 1;
    if (feeder && H === 0) end(0, 'returned', 0, evs);
  }

  function playerHit(evs){
    const p = S.pending, extra = Math.max(0, S.swings - ARBITER.cleanSwings);
    const side = p.side || sideFromBall(ball.x - (p.serve ? pos[0].x : 0), forehandDir), c = side*forehandDir;
    let shot, aim, tRaw = p.tRaw;
    const from = { x: ball.x, y: ball.y, z: ball.z }, volley = !p.serve && S.bounced === 0;
    if (p.serve){
      // servizio: semplice e largo di manica. Niente spinta in fuori, niente errori di forza, il ritmo non impara.
      aim = aimFromTiming(clamp(p.tRaw/2, -1, 1), c);
      shot = serveFromSwing({ aim, power: p.power, boxSign, from });
    } else {
      // agitare a caso: ogni swing oltre quelli «puliti» sposta il tempo verso l'esterno di mezza finestra
      tRaw = p.tRaw + (p.tRaw < 0 ? -1 : 1)*ARBITER.mashPush*extra;
      aim = aimFromTiming(tRaw, c);
      shot = shotFromSwing({ aim, push: pushFromTiming(tRaw), power: p.power, lift: p.lift, volley, from });
      if (!p.noLearn && !extra) rhythm.add(p.errS - p.anticipS);
    }
    const v = shot.kind === 'net' ? launchIntoNet(from, shot.target, shot.flightS) : launch(from, shot.target, shot.flightS, shot.clearM);
    S.lastSide = side;
    S.lastShot = { ...shot, t: p.t, tRaw, ecS: p.ecS, errS: p.errS, grade: p.grade, aim, side, dir: dirOfX(shot.target.x), power: p.power, extra, serve: p.serve, volley };
    const ok = hit(0, v, { kind: shot.shot, evs });
    evs.push({ ...S.lastShot, type: 'hit', side: 0, stroke: side, fault: !ok });
  }
  function cpuHit(plan, evs, serve = false){
    const volley = !serve && S.hits >= 1 && S.bounced === 0;
    const v = realize(plan, ball);
    const kind = ['dink', 'lob'].includes(plan.kind) ? plan.kind : 'drive';
    const ok = hit(1, v, { kind, evs });
    evs.push({ type: 'hit', side: 1, kind, plan: plan.kind, serve, volley, fault: !ok });
  }

  /** dallo swing al colpo in attesa: scarto, tempo corretto, istante in cui la palla parte */
  function make({ t, power, force, lift, side, anticipS, noLearn }){
    const inc = S.incoming, errS = inc.t0 - t;
    const tm = timingOf(errS, { dirS: inc.dirS, anticipationS: anticipS, rhythmS: inc.serve ? 0 : rhythm.value });
    return { ...tm, tSwing: t, at: Math.max(t, inc.t0), errS, anticipS, power, force, lift, side, serve: inc.serve, noLearn };
  }

  function move(dt){
    for (const s of [0, 1]){
      const dx = goal[s].x - pos[s].x, dy = goal[s].y - pos[s].y, d = Math.hypot(dx, dy), m = moveSpeed[s]*dt;
      if (d <= m){ pos[s].x = goal[s].x; pos[s].y = goal[s].y; } else { pos[s].x += dx/d*m; pos[s].y += dy/d*m; }
    }
  }

  function step(dt = STEP_S){
    const evs = [];
    S.t += dt;
    if (S.phase === 'ready'){
      S.timer -= dt;
      if (S.timer > 0) return evs;
      if (S.server === 0){
        Object.assign(ball, createBall(servePoint(0)));
        S.phase = 'toss'; S.swungBad = false; S.coolUntil = 0; S.swings = 0;
        S.incoming = { t0: S.t + TOSS.tHit, tBounce: S.t + TOSS.tBounce, tEnd: S.t + TOSS.tEnd, pos: { x: ball.x, y: ball.y, z: TOSS.zHit }, bounce: null, volley: false, serve: true, dirS: W.dirS, lateS: W.lateS };
        if (S.queued){ S.pending = make(S.queued); S.queued = null; }     // uno swing fatto poco prima resta in attesa
        evs.push({ type: 'toss' });
      } else if (cpu){
        if (feeder){
          // la macchina non sbaglia mai: palle tese, corte e alte, sempre dentro
          const plan = cpu.plan({ from: { x: ball.x, y: ball.y } });
          const kind = ['dink', 'lob'].includes(plan.kind) ? plan.kind : 'drive', x = clamp(plan.target.x*.8, -2, 2), y = plan.target.y;
          const target = kind === 'drive' ? { x, y: clamp(y, -5.6, -3.8) } : kind === 'lob' ? { x, y: clamp(y, -6, -4.9) } : { x, y: clamp(y, -1.85, -.9) };
          cpuHit({ ...plan, kind, target, flightS: kind === 'drive' ? clamp(plan.flightS, 1.15, 1.6) : kind === 'lob' ? 1.75 : 1.2, clearM: kind === 'drive' ? .2 : plan.clearM }, evs, true);
        } else {
          Object.assign(ball, createBall({ ...servePoint(1), z: .6 }));
          cpuHit(cpu.plan({ from: { x: ball.x, y: ball.y } }, { serve: { boxSign } }), evs, true);
        }
      }
      return evs;
    }
    if (S.phase === 'toss'){
      const ev = stepBall(ball, dt);
      if (ev?.type === 'bounce' && S.t < S.incoming.tEnd - .05) evs.push({ ...ev, drop: true });
      if (S.pending && S.t >= S.pending.at) playerHit(evs);
      else if (S.t >= S.incoming.tEnd - .02){
        Object.assign(ball, createBall(servePoint(0)));
        S.phase = 'ready'; S.timer = RALLY.retossS; S.incoming = null; S.pending = null;
        evs.push({ type: 'retoss' });
      }
      return evs;
    }
    move(dt);
    const ev = stepBall(ball, dt);
    if (ev) evs.push(S.phase === 'live' && ev.type === 'bounce' ? { ...ev, first: S.bounced === 0 } : ev);
    if (S.phase !== 'live') return evs;
    if (ev) judge(ev, evs);
    if (S.phase !== 'live') return evs;
    const inc = S.incoming;
    if (S.pending && S.lastHitter === 1 && S.t >= S.pending.at && (inc?.volley ? S.bounced === 0 : S.bounced === 1)) playerHit(evs);
    else if (S.cpuDue && S.t >= S.cpuDue.t && S.lastHitter === 0 && (S.cpuDue.volley ? S.bounced === 0 : S.bounced === 1)) cpuHit(S.cpuDue.plan, evs);
    return evs;
  }

  /**
   * Swing di chi gioca.
   *  t      istante dello swing sull'orologio dello scambio (di base adesso; può essere poco nel passato: è il picco)
   *  power  forza 0…1 · force: misura per confrontare due swing (picco in °/s; di base la forza)
   *  lift   true: dal basso verso l'alto (pallonetto) · side: +1 dritto, −1 rovescio, 0 non letto
   * → { ignored: true } | { ignored: true, kept: true } | { hit: false, early, errS } |
   *   { hit: true, held, replaced, errS, ecS, t, tRaw, grade }
   */
  function swing({ t = S.t, power = .5, force = null, lift = false, side = 0, anticipationS: ant = anticipationS, noLearn = false } = {}){
    const sw = { t, power, force: Number.isFinite(force) ? force : power, lift: !!lift, side: Math.sign(side) || 0, anticipS: ant, noLearn };
    if (S.phase === 'ready' && S.server === 0){
      if (S.t + Math.max(0, S.timer) + TOSS.tHit - t > WINDOW.serveEarlyS) return { ignored: true };
      S.queued = sw; return { hit: true, held: true, queued: true, serve: true };
    }
    // ogni swing con la palla in arrivo conta: chi agita a caso si riconosce da lì
    if ((S.phase === 'live' && S.lastHitter === 1) || (S.phase === 'ready' && S.server === 1)) S.swings++;
    const mine = S.phase === 'toss' || (S.phase === 'live' && S.lastHitter === 1);
    if (!mine || !S.incoming) return { ignored: true };
    if (t < S.coolUntil) return { ignored: true, cooling: true };
    const inc = S.incoming, p = make(sw);
    if (inc.serve){
      if (t > inc.tEnd - .04) return { ignored: true };                  // la palla è già a terra: torna in mano, si riprova
      if (S.pending && !replaces(p, S.pending)) return { ignored: true, kept: true };
      const replaced = !!S.pending; S.pending = p;
      return { hit: true, held: p.at > S.t, replaced, serve: true, errS: p.errS, ecS: p.ecS, t: p.t, tRaw: p.tRaw, grade: p.grade };
    }
    const tLate = Math.min(inc.t0 + inc.lateS, inc.tEnd - WINDOW.lateEdgeS);
    if (p.errS > W.earlyS || t > tLate){
      S.swungBad = true; S.coolUntil = t + WINDOW.whiffCooldownMs/1000;
      return { hit: false, early: p.errS > 0, errS: p.errS };
    }
    if (S.pending && !replaces(p, S.pending)) return { ignored: true, kept: true };
    const replaced = !!S.pending; S.pending = p;
    return { hit: true, held: p.at > S.t, replaced, errS: p.errS, ecS: p.ecS, t: p.t, tRaw: p.tRaw, grade: p.grade };
  }

  return {
    ball, step, swing, hit, win: W, forehandDir, pos, boxSign, serveFrom,
    get t(){ return S.t; }, get phase(){ return S.phase; }, get server(){ return S.server; }, get over(){ return S.over; },
    get hits(){ return S.hits; }, get lastHitter(){ return S.lastHitter; }, get bounced(){ return S.bounced; },
    /** palla in arrivo per chi gioca: { t0, tBounce, tEnd, pos, bounce, volley, serve, dirS, lateS } (tempi assoluti) */
    get incoming(){ return S.incoming; },
    /** istante t rispetto al momento giusto, in finestre della direzione (< 0: prima) */
    u(t = S.t){ return S.incoming ? (t - S.incoming.t0)/S.incoming.dirS : null; },
    /** lato atteso per la palla in arrivo (o l'ultimo giocato) */
    get side(){ return S.pending?.side || (S.incoming && !S.incoming.serve ? sideFromBall(S.incoming.pos.x, forehandDir) : S.incoming?.serve ? 1 : S.lastSide); },
    get pending(){ return S.pending || S.queued; }, get swings(){ return S.swings; },
    get cpuAim(){ return S.cpuAim; }, get lastShot(){ return S.lastShot; }, get atNet(){ return S.atNet; },
    /** dove rimbalzerà la palla in volo (segno piccolo sul campo), finché non rimbalza */
    get mark(){ return S.mark && S.bounced === 0 && S.phase === 'live' ? S.mark : null; },
    get cooling(){ return S.t < S.coolUntil; }, get rhythmS(){ return rhythm.value; },
  };
}

/** Parole per il motivo del punto, viste da chi gioca. by = chi ha sbagliato (0 chi gioca, 1 avversario). */
export function reasonText(reason, by, detail = null){
  const you = by === 0;
  switch (reason){
    case 'net': return you ? 'La palla è finita in rete' : 'Rete dell\'avversario';
    case 'short': return you ? 'La palla non ha passato la rete' : 'L\'avversario non ha passato la rete';
    case 'long': return you ? 'Lunga: colpo troppo forte' : 'Lunga: l\'avversario ha esagerato';
    case 'wide': return you ? 'Fuori di lato' : 'Fuori di lato: sbaglia l\'avversario';
    case 'serve': return (you ? 'Servizio sbagliato' : 'Servizio sbagliato dell\'avversario') + (detail === 'kitchen' ? ': troppo corto' : detail === 'net' ? ': in rete' : detail === 'long' ? ': lungo' : detail === 'box' ? ': deve andare in diagonale' : ': fuori');
    case 'kitchen': return you ? 'Vicino alla rete la palla deve prima rimbalzare' : 'L\'avversario ha colpito al volo troppo vicino alla rete';
    case 'twoBounce': return you ? 'All\'inizio la palla deve prima rimbalzare' : 'L\'avversario doveva aspettare il rimbalzo';
    case 'timing': return 'Fuori tempo';
    case 'missed': return you ? 'Non l\'hai colpita' : 'L\'avversario non ci è arrivato';
    case 'returned': return 'Risposta buona';
    default: return '';
  }
}
/** Una parola o due, per il telefono e le chiamate. */
export const REASON_WORD = Object.freeze({ net: 'Rete', short: 'Rete', long: 'Lunga', wide: 'Fuori', serve: 'Servizio sbagliato', kitchen: 'Fallo a rete', twoBounce: 'Fallo', timing: 'Fuori tempo', missed: 'Mancata', returned: 'Buona' });
