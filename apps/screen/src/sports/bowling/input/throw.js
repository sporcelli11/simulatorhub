// Bowling · dal telefono al tiro. Puro (niente DOM): riceve i campioni del telefono e il candidato «angular-peak»,
// restituisce mira, velocità ed effetto. Soglie scelte a tavolino: DA VERIFICARE SU UN TELEFONO VERO (L2).
// Il rilascio è virtuale: il telefono resta in mano; il «picco» dello swing è il momento del tiro.
import { rollDeg } from '../../../hub/tilt-menu.js';

export const THROW = Object.freeze({
  minDps: 230, maxDps: 900,          // picco dello swing in °/s → velocità della palla (lineare, limitata)
  minSpeed: 4.5, maxSpeed: 9.5,      // m/s (16–34 km/h)
  // rotazione del polso attorno all'asse lungo (y): si integra da 250 ms prima a 180 ms DOPO il picco. Prova L2 del
  // 03/12: con la sola finestra prima del picco e soglie 12°–70° l'effetto non usciva mai (il polso gira al rilascio e
  // nell'accompagnamento, non prima). Soglie abbassate: sotto 8° niente effetto, a 40° effetto pieno. Da riprovare.
  twistWindowMs: 250, twistAfterMs: 180,
  twistDeadDeg: 8, twistFullDeg: 40,
  upMinG: 3,                         // |accelG.y| medio oltre cui si sa se la cima del telefono guarda in alto o in basso
  aimDeadDeg: 3, aimFullDeg: 28,     // rollio → posizione di partenza
  aimMaxX: .44,                      // m dal centro della pista (mezza pista: 0,527 m)
  aimCalmDps: 70,                    // si mira solo a telefono quasi fermo: lo swing non sposta la mira
  aimMaxRollDeg: 60,                 // rollii oltre questo valore non sono una mira (telefono capovolto o di lato)
  aimSmooth: .16,                    // filtro della mira per campione (~60 Hz)
  bufferMs: 900,
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Velocità della palla (m/s) dal picco di velocità angolare: crescente e limitata. */
export function speedFromPeak(peakDps, C = THROW){
  const k = clamp(((Number.isFinite(peakDps) ? peakDps : C.minDps) - C.minDps)/(C.maxDps - C.minDps), 0, 1);
  return C.minSpeed + (C.maxSpeed - C.minSpeed)*k;
}

/** Effetto normalizzato (−1…1) da una rotazione in gradi, con zona morta. Stesso segno della rotazione. */
export function hookFromTwist(deg, C = THROW){
  const a = Math.abs(deg);
  if (!(a > C.twistDeadDeg)) return 0;
  return Math.sign(deg)*clamp((a - C.twistDeadDeg)/(C.twistFullDeg - C.twistDeadDeg), 0, 1);
}

/** Posizione di partenza (m, + a destra) dal rollio del telefono. */
export function aimFromRoll(deg, C = THROW){
  const a = Math.abs(deg);
  if (a <= C.aimDeadDeg) return 0;
  return Math.sign(deg)*C.aimMaxX*clamp((a - C.aimDeadDeg)/(C.aimFullDeg - C.aimDeadDeg), 0, 1);
}

export function createThrowInput(opts = {}){
  const C = { ...THROW, ...opts };
  let buf = [], aim = 0, armed = false, aimSeen = false;
  return {
    get aim(){ return aim; },
    set aim(v){ aim = clamp(v, -C.aimMaxX, C.aimMaxX); },
    /** true dopo il primo campione che ha mosso la mira (il telefono sta comandando) */
    get aimSeen(){ return aimSeen; },
    get armed(){ return armed; },
    arm(){ armed = true; },
    disarm(){ armed = false; },
    /** un campione del telefono: tiene la finestra per l'effetto e, se si sta mirando, a telefono calmo e dritto aggiorna la mira */
    feed(f, aiming = armed){
      if (!f || !Number.isFinite(f.t) || !Array.isArray(f.gyro)) return;
      if (buf.length && f.t <= buf[buf.length - 1].t) { if (f.t < buf[buf.length - 1].t - 2000) buf = []; else return; }
      buf.push({ t: f.t, gy: f.gyro[1] || 0, ay: Array.isArray(f.accelG) ? f.accelG[1] : null });
      while (buf.length && f.t - buf[0].t > C.bufferMs) buf.shift();
      if (!aiming) return;
      const r = rollDeg(f.accelG);
      if (r == null || Math.abs(r) > C.aimMaxRollDeg || Math.hypot(...f.gyro) > C.aimCalmDps) return;
      aim += (aimFromRoll(r, C) - aim)*C.aimSmooth;
      aimSeen = true;
    },
    /** Rotazione (gradi) attorno all'asse lungo nei twistWindowMs prima di t, e verso della cima del telefono (+1 su, −1 giù). */
    twistBefore(t){
      let deg = 0, ay = 0, n = 0;
      for (let i = 1; i < buf.length; i++){
        const a = buf[i - 1], b = buf[i];
        const end = t + (C.twistAfterMs || 0);
        if (b.t <= t - C.twistWindowMs || a.t >= end) continue;
        const dt = Math.min(b.t, end) - Math.max(a.t, t - C.twistWindowMs);
        if (dt <= 0 || dt > 120) continue;                       // buco di rete: non si inventa rotazione
        deg += .5*(a.gy + b.gy)*dt/1000;
        if (b.ay != null){ ay += b.ay; n++; }
      }
      const up = n && ay/n < -C.upMinG ? -1 : 1;
      return { deg, up };
    },
    /**
     * Il candidato del telefono diventa un tiro solo se il gioco è armato; un tiro per armamento (niente doppio scatto).
     * hook: + verso destra sulla pista. Rotazione antioraria vista dall'alto (polso del destrorso) → effetto a sinistra.
     */
    release(c){
      if (!armed || !c || c.kind !== 'angular-peak' || c.phase !== 'peak') return null;
      const peak = c.data?.peakDps;
      if (!Number.isFinite(peak) || peak < C.minDps) return null;
      armed = false;
      const { deg, up } = this.twistBefore(Number.isFinite(c.t) ? c.t : (buf[buf.length - 1]?.t ?? 0));
      const speed = speedFromPeak(peak, C);
      return { speed, kmh: Math.round(speed*3.6), twistDeg: deg, up, hook: -up*hookFromTwist(deg, C) || 0, aim, peakDps: peak };
    },
    reset(){ buf = []; aim = 0; armed = false; aimSeen = false; },
  };
}
