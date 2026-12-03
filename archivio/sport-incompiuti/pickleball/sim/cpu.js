// Pickleball · avversario. Puro e con seme: stesso seme e stesse situazioni → stesse decisioni. I tre livelli cambiano
// per velocità di spostamento, velocità dei colpi, piazzamento e probabilità di sbagliare. Gli errori sono «da persona»:
// non ci arriva, la manda in rete, lunga o larga, e ogni tanto colpisce al volo dentro la cucina (fallo).
import { COURT, launch, launchIntoNet } from './physics.js';

export const LEVELS = Object.freeze({
  facile: Object.freeze({ id: 'facile', name: 'Facile', note: 'Colpi lenti, sbaglia spesso',
    move: 3.4, pace: 8.4, missBase: .15, missSpeed: .12, missReach: .16, missRally: .012, timingSdMs: 60,
    spread: 1.0, away: .15, dinkChance: .16, lobChance: .05, kitchenFault: .12, serveFault: .06 }),
  normale: Object.freeze({ id: 'normale', name: 'Normale', note: 'Piazza la palla, sbaglia ogni tanto',
    move: 4.4, pace: 10.2, missBase: .075, missSpeed: .1, missReach: .12, missRally: .008, timingSdMs: 40,
    spread: .8, away: .5, dinkChance: .26, lobChance: .1, kitchenFault: .05, serveFault: .035 }),
  difficile: Object.freeze({ id: 'difficile', name: 'Difficile', note: 'Veloce e preciso, sbaglia poco',
    move: 5.4, pace: 12, missBase: .022, missSpeed: .05, missReach: .08, missRally: .003, timingSdMs: 22,
    spread: .55, away: .85, dinkChance: .34, lobChance: .14, kitchenFault: .015, serveFault: .015 }),
});
export const LEVEL_IDS = Object.freeze(Object.keys(LEVELS));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a)*k;
const MISS_KINDS = [['whiff', .2], ['net', .36], ['long', .26], ['wide', .18]];
const MAX_X = 2.35;

/** Probabilità di sbagliare la risposta in una situazione. */
export function missChance(L, { speed = 8, reach = 0, hits = 0, volley = false } = {}){
  return clamp(L.missBase + L.missSpeed*clamp((speed - 7)/8, 0, 1) + L.missReach*clamp(reach, 0, 1) + L.missRally*hits + (volley ? .04 : 0), .01, .85);
}

export function createCpu({ level = 'facile', rng }){
  const L = LEVELS[level] || LEVELS.facile;
  if (!rng) throw new TypeError('createCpu: serve un rng con seme');
  /**
   * Decide il colpo. situation: { speed (m/s della palla in arrivo), reach (0…1: quanto è al limite lo spostamento),
   * hits, volley (la prende al volo), short (colpisce vicino alla rete, dopo il rimbalzo), rivalX (dove sta chi gioca),
   * rivalAtNet, from {x, y} (punto del colpo, y > 0) }. serve: { boxSign } per il servizio.
   * → { kind: 'drive' | 'dink' | 'lob' | 'whiff' | 'net' | 'long' | 'wide' | 'kitchen', target {x, y} (y < 0: campo di
   *     chi gioca), flightS, clearM, timingErrMs, p }
   * Le estrazioni sono sempre le stesse e nello stesso ordine: la sequenza non dipende dall'esito.
   */
  function plan(situation = {}, { serve = null } = {}){
    const r = [rng.next(), rng.next(), rng.next(), rng.next(), rng.next(), rng.next()];
    const timingErrMs = rng.normal(0, L.timingSdMs), noise = rng.normal(0, L.spread);
    const from = situation.from || { x: 0, y: COURT.halfL };
    const p = serve ? L.serveFault : missChance(L, situation);
    let kind = 'drive';
    if (r[0] < p){
      if (serve) kind = r[1] < .5 ? 'net' : 'long';
      else if (situation.volley && r[1] < L.kitchenFault*1.5) kind = 'kitchen';
      else { let acc = 0; kind = 'wide'; for (const [k, w] of MISS_KINDS){ acc += w; if (r[1] < acc){ kind = k; break; } } }
    } else if (!serve){
      const dink = situation.short ? .55 : situation.volley ? L.dinkChance*.8 : L.dinkChance;
      const lob = situation.rivalAtNet && !situation.volley ? L.lobChance*2 : L.lobChance*.4;
      kind = r[5] < dink ? 'dink' : r[5] < dink + lob ? 'lob' : 'drive';
    }
    // piazzamento: lontano da chi gioca quanto più il livello è alto, con il suo errore
    const awayX = -Math.sign(situation.rivalX || (r[2] < .5 ? -1 : 1))*L.away*1.7;
    let x = clamp(awayX + noise + timingErrMs/1000*4, -MAX_X, MAX_X), d, flightS, clearM = .14;
    const dist = dd => Math.hypot(x - from.x, -dd - from.y);
    if (serve){
      x = serve.boxSign*(1.5 + clamp(noise, -1, 1)*.9); d = lerp(4.2, 6.0, r[3]);
      flightS = dist(d)/(L.pace*.92); clearM = .3;
      if (kind === 'long') d = COURT.halfL + .35 + r[3]*.8;
    } else if (kind === 'dink'){ d = lerp(.9, 1.85, r[3]); x *= .8; flightS = .74 + dist(d)*.062; clearM = .18; }
    else if (kind === 'lob'){ d = lerp(4.9, 6.1, r[3]); x *= .7; flightS = 1.5 + dist(d)*.03; clearM = .5; }
    else {
      d = lerp(3.6, 6.0, Math.sqrt(r[3]));
      flightS = dist(d)/(L.pace*(situation.volley ? 1.1 : 1)*lerp(.9, 1.1, r[4]));
      if (kind === 'long') d = COURT.halfL + .35 + r[3]*.9;
      else if (kind === 'wide'){ x = (r[2] < .5 ? -1 : 1)*(COURT.halfW + .3 + r[3]*.6); d = lerp(3, 5.4, r[4]); }
      else if (kind === 'net'){ d = lerp(1.5, 4, r[3]); }
    }
    return { kind, target: { x, y: -d }, flightS, clearM, timingErrMs, p };
  }
  return { level: L, plan };
}

/** Dal piano alla velocità di partenza della palla (da `from` = posizione della palla al colpo). */
export function realize(plan, from){
  if (plan.kind === 'net') return launchIntoNet(from, plan.target, Math.min(plan.flightS, .8));
  return launch(from, plan.target, plan.flightS, plan.clearM);
}
