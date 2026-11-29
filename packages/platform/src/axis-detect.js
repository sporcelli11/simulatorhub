// Piattaforma · rilevazione dell'ordine degli assi del giroscopio e del segno dell'accelerazione dai DATI
// (MS-A-01, docs/MOTION_CONTROLLER_SPEC.md §1.1 R-SEN-1). Nessuna supposizione per browser o sistema: su iPhone è
// l'unico modo, perché nessuno dei due è verificato (docs/VALIDAZIONE.md I2, I3).
//
// Ordine: con il telefono ruotato PIANO, la gravità misurata deve seguire la rotazione integrata dal giroscopio;
// l'ordine con l'errore più basso vince (scoreGyroOrder). Si usano solo campioni lenti (poca accelerazione lineare):
// durante i colpi veloci la stima della gravità è sporca e il confronto non è affidabile (misurato sui campioni veri
// del 28/10: rapporto tra i due ordini solo 0,55–0,90). Il segno dell'accelerazione non cambia l'ordine.
// Segno: nella posa neutra (telefono dritto davanti, schermo verso chi gioca) l'alto del telefono è +y con il segno di
// Android; se il browser dà l'angolo beta di deviceorientation, si controlla anche con quello: y ≈ g·sin(beta).
// Modulo puro: i campioni sono quelli grezzi del browser { t, rot: [α, β, γ], acc, accG, beta? }.

import { scoreGyroOrder, GYRO_ORDERS } from './motion-frames.js';

export const AXIS_DETECT_DEFAULTS = Object.freeze({
  minDps: 25,         // rotazione minima per un campione utile all'ordine
  maxDps: 400,        // oltre: gesto troppo veloce, gravità stimata male
  maxLinear: 2.5,     // m/s² di accelerazione lineare oltre cui il campione non serve all'ordine
  maxStepMs: 40,      // buco oltre cui una sequenza si spezza
  needSteps: 45,      // finestre valutate prima di decidere (~1 s di rotazione lenta)
  ratio: .6,          // l'ordine vincente deve avere un errore sotto questa frazione dell'altro
  maxBestDeg: 8,      // e comunque sotto questi gradi
  stillDps: 15,       // posa ferma: rotazione sotto questa soglia
  stillMs: 400,       // per almeno tanto
  upRatio: .6,        // nella posa, la componente y deve essere almeno questa frazione della gravità
  betaMin: .5,        // |sin(beta)| minimo per usare l'angolo beta come controllo
  maxRunSamples: 900, // memoria massima (15 s a 60 Hz)
});

const norm = v => Math.hypot(v[0], v[1], v[2]);
const vec3 = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

export function createAxisDetector(opts = {}){
  const C = { ...AXIS_DETECT_DEFAULTS, ...opts };
  let runs, cur, lastT, still, poseSign, betaVotes;
  const reset = () => { runs = []; cur = []; lastT = null; still = []; poseSign = null; betaVotes = { plus: 0, minus: 0 }; };
  reset();

  function feed(s){
    if (!s || !Number.isFinite(s.t) || !vec3(s.rot) || !vec3(s.accG)) return;
    if (lastT != null && s.t <= lastT) return;
    const gap = lastT != null && s.t - lastT > C.maxStepMs;
    lastT = s.t;
    const w = norm(s.rot);
    const lin = vec3(s.acc) ? norm(s.acc) : 0;
    const gravity = vec3(s.acc) ? [s.accG[0] - s.acc[0], s.accG[1] - s.acc[1], s.accG[2] - s.acc[2]] : s.accG;

    // ordine: sequenze di campioni lenti e contigui
    const useful = w >= C.minDps && w <= C.maxDps && lin <= C.maxLinear;
    if (!useful || gap){ closeRun(); }
    if (useful) cur.push({ t: s.t, gyro: s.rot, gravity });

    // segno: posa ferma
    if (w < C.stillDps && !gap) still.push({ t: s.t, g: gravity, beta: s.beta });
    else still = [];
    if (still.length && s.t - still[0].t >= C.stillMs){
      const m = [0, 1, 2].map(i => still.reduce((a, k) => a + k.g[i], 0)/still.length);
      const g = norm(m);
      if (g > 5 && Math.abs(m[1]) >= C.upRatio*g) poseSign = m[1] > 0 ? 1 : -1;
      const betas = still.map(k => k.beta).filter(Number.isFinite);
      if (betas.length){
        const sb = Math.sin(betas.reduce((a, b) => a + b, 0)/betas.length*Math.PI/180);
        if (Math.abs(sb) >= C.betaMin && Math.abs(m[1]) > 4){ if (m[1]*sb > 0) betaVotes.plus++; else betaVotes.minus++; }
      }
      still = [];
    }
  }
  function closeRun(){
    if (cur.length >= 4){ runs.push(cur); while (runs.reduce((a, r) => a + r.length, 0) > C.maxRunSamples) runs.shift(); }
    cur = [];
  }
  function scores(){
    const all = [...runs, cur].filter(r => r.length >= 4);
    const out = {};
    for (const o of GYRO_ORDERS){
      let total = 0, n = 0;
      for (const r of all){ const s = scoreGyroOrder(r, o); if (s.n){ total += s.meanDeg*s.n; n += s.n; } }
      out[o] = n ? { meanDeg: total/n, n } : { meanDeg: NaN, n: 0 };
    }
    return out;
  }
  function result(){
    const sc = scores();
    const [a, b] = GYRO_ORDERS.map(o => ({ o, ...sc[o] })).sort((x, y) => (x.meanDeg || 1e9) - (y.meanDeg || 1e9));
    const steps = Math.min(a.n, b.n);
    const order = steps >= C.needSteps && a.meanDeg <= C.maxBestDeg && a.meanDeg <= C.ratio*b.meanDeg ? a.o : null;
    const betaSign = betaVotes.plus > betaVotes.minus ? 1 : betaVotes.minus > betaVotes.plus ? -1 : null;
    const conflict = poseSign != null && betaSign != null && poseSign !== betaSign;
    const sign = conflict ? null : (poseSign ?? betaSign);
    const signFrom = sign == null ? null : poseSign != null && betaSign != null ? 'posa+beta' : poseSign != null ? 'posa' : 'beta';
    return {
      order, sign, signFrom, signConflict: conflict,
      scores: { xyz: round(sc.xyz.meanDeg), zxy: round(sc.zxy.meanDeg), steps },
      need: sign == null ? 'posa' : order == null ? 'rotazione' : null,
    };
  }
  return { feed, result, reset };
}
const round = x => (Number.isFinite(x) ? Math.round(x*10)/10 : null);
