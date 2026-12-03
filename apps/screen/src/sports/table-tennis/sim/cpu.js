// Tennis tavolo · avversario. Puro e con seme: stesso seme e stesse situazioni → stesse decisioni. Tre livelli che
// cambiano per errore di reazione, piazzamento, velocità delle risposte e probabilità di sbagliare. Gli errori sono
// «da persona»: manca la pallina, la manda in rete, lunga o larga; più facile sbagliare su palline veloci, lontane
// dalla racchetta, con effetto, e quando lo scambio si allunga.
import { TABLE, cloneBall, solveShot, nextEvent } from './physics.js';

export const LEVELS = Object.freeze({
  facile: Object.freeze({ id: 'facile', name: 'Facile', note: 'Risposte lente, sbaglia spesso',
    missBase: .15, missSpeed: .12, missReach: .1, missRally: .014, timingSdMs: 55,
    flight: [.64, .72], depth: [.7, 1.0], spread: .26, spinChance: 0, serveFault: .05 }),
  normale: Object.freeze({ id: 'normale', name: 'Normale', note: 'Piazza la pallina, sbaglia ogni tanto',
    missBase: .07, missSpeed: .1, missReach: .08, missRally: .009, timingSdMs: 35,
    flight: [.56, .66], depth: [.65, 1.1], spread: .4, spinChance: .15, serveFault: .03 }),
  difficile: Object.freeze({ id: 'difficile', name: 'Difficile', note: 'Veloce e preciso, sbaglia poco',
    missBase: .03, missSpeed: .07, missReach: .05, missRally: .005, timingSdMs: 20,
    flight: [.48, .58], depth: [.62, 1.18], spread: .52, spinChance: .3, serveFault: .015 }),
});
export const LEVEL_IDS = Object.freeze(Object.keys(LEVELS));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const MISS_KINDS = [['whiff', .3], ['net', .3], ['long', .25], ['wide', .15]];

/** Probabilità di sbagliare la risposta in una situazione. */
export function missChance(L, { speed = 4, reach = 0, spin = 0, hits = 0 } = {}){
  return clamp(L.missBase + L.missSpeed*clamp((speed - 3)/3, 0, 1) + L.missReach*clamp(reach, 0, 1) + L.missRally*hits + .06*Math.abs(spin), .01, .85);
}

export function createCpu({ level = 'facile', rng }){
  const L = LEVELS[level] || LEVELS.facile;
  if (!rng) throw new TypeError('createCpu: serve un rng con seme');
  /**
   * Decide la risposta. situation: { speed (m/s della pallina in arrivo), reach (m da fare di lato), spin, hits }.
   * serve: true per il servizio (niente «mancata»).
   * → { kind: 'return' | 'whiff' | 'net' | 'long' | 'wide', target: {x, y}, flightS, spin, timingErrMs, p }
   * Le estrazioni sono sempre le stesse e nello stesso ordine: la sequenza non dipende dall'esito.
   */
  function plan(situation = {}, { serve = false } = {}){
    const r = [rng.next(), rng.next(), rng.next(), rng.next(), rng.next(), rng.next()];
    const timingErrMs = rng.normal(0, L.timingSdMs), place = rng.normal(0, L.spread*.5);
    const p = serve ? L.serveFault : missChance(L, situation);
    let kind = 'return';
    if (r[0] < p){
      if (serve) kind = r[1] < .6 ? 'net' : 'long';
      else { let acc = 0; kind = 'wide'; for (const [k, w] of MISS_KINDS){ acc += w; if (r[1] < acc){ kind = k; break; } } }
    }
    const side = r[2] < .5 ? -1 : 1;
    // l'errore di tempo sposta la pallina di lato (in anticipo o in ritardo, come per chi gioca)
    let x = clamp(place, -L.spread, L.spread) + timingErrMs/1000*1.6;
    let y = -(L.depth[0] + (L.depth[1] - L.depth[0])*r[3]);
    let flightS = L.flight[0] + (L.flight[1] - L.flight[0])*r[4];
    if (serve){ x *= .6; flightS = Math.max(flightS, .6); }
    if (kind === 'long'){ y = -(TABLE.halfL + .12 + r[3]*.35); flightS = Math.min(flightS, .5); }
    else if (kind === 'wide'){ x = side*(TABLE.halfW + .1 + r[3]*.25); y = -.95; }
    else if (kind === 'net'){ y = -.5; flightS = .46; }
    const spin = kind === 'return' && r[5] < L.spinChance ? (r[2] < .7 ? .45 : -.4) : 0;
    return { kind, target: { x, y }, flightS, spin, timingErrMs, p };
  }
  return { level: L, plan };
}

/**
 * Dal piano alla velocità di partenza della pallina (da `from` = posizione della pallina al colpo).
 * Per l'errore «rete» il colpo viene abbassato finché la traiettoria finisce davvero nella rete.
 */
export function realize(plan, from){
  const v = solveShot(from, plan.target, plan.flightS, plan.spin);
  if (plan.kind !== 'net') return v;
  for (let k = 0; k < 14; k++){
    const e = nextEvent({ ...cloneBall(from), ...v, spin: 0, left: false }, 2);
    if (e?.ev.type === 'net') break;
    v.vz -= .22;
  }
  return v;
}
