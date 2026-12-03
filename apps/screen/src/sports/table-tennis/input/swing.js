// Tennis tavolo · dal gesto al colpo. Puro (niente DOM): tempo dello swing → direzione, picco → forza, rotazione del
// polso → effetto. Tutte le soglie sono qui e sono scelte a tavolino: DA TARARE CON IL TELEFONO VERO (L2).
// Regola del gioco: si colpisce quando la pallina è nel punto più alto dopo il rimbalzo. In anticipo la pallina va a
// sinistra, a tempo al centro, in ritardo a destra.

/** Finestra del colpo · da tarare con il telefono vero (L2). */
export const WINDOW = Object.freeze({
  // metà finestra attorno al momento ideale, per livello dell'avversario (ms): a Facile ±180 ms
  halfMs: Object.freeze({ facile: 180, normale: 150, difficile: 125 }),
  trainingHalfMs: 180,
  centerU: .34,        // |u| sotto cui il colpo è «al centro» (u = scarto/metà finestra, −1…1)
  // ritardo medio atteso tra il picco sul telefono e l'arrivo sullo schermo (rete di casa), tolto dallo scarto.
  // 0 finché non c'è una misura: il tempo si giudica sull'ora di arrivo del candidato.
  latencyMs: 0,
  whiffCooldownMs: 450,// dopo uno swing fuori tempo, per tanto gli swing non contano: era 280, ma agitando a caso si vinceva 11 a 0 (prova L1 del 03/12)
  queueLeadMs: 25,     // uno swing buono arrivato prima del rimbalzo colpisce subito dopo il rimbalzo
});

/** Forza ed effetto · da tarare con il telefono vero (L2). */
export const SWING = Object.freeze({
  minDps: 230, maxDps: 1250,          // picco dello swing in °/s → forza 0…1 (lineare, limitata)
  softBelow: .08,                     // sotto: troppo piano (corta o in rete) ≈ picco < 312 °/s
  longAbove: .9,                      // sopra: troppo forte (lunga) ≈ picco > 1148 °/s
  keyStrength: .5, keyStrong: .8,     // tastiera: Spazio, Maiusc + Spazio
  twistWindowMs: 200,                 // prima del picco si integra la rotazione attorno all'asse lungo del telefono (y)
  twistDeadDeg: 25, twistFullDeg: 90, // sotto 25° niente effetto; a 90° effetto pieno
  maxSpin: .6,                        // l'effetto resta leggero e non serve mai per giocare
  bufferMs: 600,
});

/** Dove va il colpo · misure in metri sul campo dell'avversario. */
export const SHOT = Object.freeze({
  maxX: .56,                          // ai bordi della finestra la pallina va a 56 cm dal centro (mezzo tavolo: 76 cm)
  depthNear: .5, depthFar: 1.12,      // profondità oltre la rete, dal colpo più piano al più forte tra quelli buoni
  flightSlow: .62, flightFast: .42,   // secondi di volo fino al rimbalzo
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a)*k;

/**
 * Giudizio sul tempo. dtMs = istante dello swing − istante ideale (negativo: in anticipo).
 * Dentro la finestra: { hit: true, u (−1…1), dir (−1 sinistra, 0 centro, +1 destra), zone }.
 * Fuori: { hit: false, early }.
 */
export function judgeTiming(dtMs, halfMs = WINDOW.halfMs.facile){
  if (!Number.isFinite(dtMs) || !(halfMs > 0)) return { hit: false, early: false, u: 0 };
  const u = dtMs/halfMs;
  if (Math.abs(u) > 1) return { hit: false, early: u < 0, u };
  const dir = u < -WINDOW.centerU ? -1 : u > WINDOW.centerU ? 1 : 0;
  return { hit: true, u, dir, zone: dir < 0 ? 'early' : dir > 0 ? 'late' : 'center' };
}

/** Forza 0…1 dal picco di velocità angolare: crescente e limitata. */
export function strengthFromPeak(peakDps, C = SWING){
  return clamp(((Number.isFinite(peakDps) ? peakDps : C.minDps) - C.minDps)/(C.maxDps - C.minDps), 0, 1);
}

/** Effetto (−maxSpin…maxSpin) dalla rotazione del polso in gradi, con zona morta. Positivo: topspin. */
export function spinFromTwist(deg, C = SWING){
  const a = Math.abs(deg);
  if (!(a > C.twistDeadDeg)) return 0;
  return Math.sign(deg)*C.maxSpin*clamp((a - C.twistDeadDeg)/(C.twistFullDeg - C.twistDeadDeg), 0, 1);
}

export const strengthKind = (s, C = SWING) => (s < C.softBelow ? 'soft' : s > C.longAbove ? 'hard' : 'ok');

/**
 * Dal giudizio (u), dalla forza e dall'effetto al bersaglio del colpo, per chi gioca dal lato 0.
 * { target: {x, y}, flightS, spin, kind: 'soft' | 'ok' | 'hard' }. Troppo piano: il bersaglio è prima della rete
 * (corta o in rete); troppo forte: oltre il fondo (lunga).
 */
export function shotFromSwing({ u = 0, strength = .5, spin = 0 } = {}, half = 1.37){
  const s = clamp(strength, 0, 1), kind = strengthKind(s);
  const x = clamp(u, -1, 1)*SHOT.maxX;
  const sp = clamp(spin, -SWING.maxSpin, SWING.maxSpin);
  if (kind === 'soft') return { target: { x, y: -.3 + s/SWING.softBelow*.22 }, flightS: SHOT.flightSlow, spin: sp, kind };
  if (kind === 'hard') return { target: { x, y: half + .12 + (s - SWING.longAbove)/(1 - SWING.longAbove)*.45 }, flightS: SHOT.flightFast, spin: sp, kind };
  const k = (s - SWING.softBelow)/(SWING.longAbove - SWING.softBelow);
  return { target: { x, y: lerp(SHOT.depthNear, SHOT.depthFar, k) }, flightS: lerp(SHOT.flightSlow, SHOT.flightFast, k), spin: sp, kind };
}

/** Parole per chi gioca. */
export const DIR_TEXT = Object.freeze({ '-1': 'A sinistra', 0: 'Al centro', 1: 'A destra' });
export function strengthText(s){ return s < .3 ? 'piano' : s < .65 ? 'medio' : 'forte'; }

/**
 * Finestra dei campioni del telefono per l'effetto: tiene gli ultimi `bufferMs` di rotazione attorno all'asse lungo.
 * twist(tPeak) = gradi ruotati nei `twistWindowMs` prima del picco.
 * SEGNO DA RILEVARE DAI DATI (L2): qui rotazione positiva attorno a y = topspin, per ipotesi.
 */
export function createSwingInput(opts = {}){
  const C = { ...SWING, ...opts };
  let buf = [];
  return {
    feed(f){
      if (!f || !Number.isFinite(f.t) || !Array.isArray(f.gyro)) return;
      const last = buf[buf.length - 1];
      if (last && f.t <= last.t){ if (f.t < last.t - 2000) buf = []; else return; }
      buf.push({ t: f.t, gy: Number(f.gyro[1]) || 0 });
      while (buf.length && f.t - buf[0].t > C.bufferMs) buf.shift();
    },
    twist(tPeak){
      const end = Number.isFinite(tPeak) ? tPeak : buf[buf.length - 1]?.t;
      if (!Number.isFinite(end)) return 0;
      let deg = 0;
      for (let i = 1; i < buf.length; i++){
        const a = buf[i - 1], b = buf[i];
        if (b.t <= end - C.twistWindowMs || a.t >= end) continue;
        const dt = Math.min(b.t, end) - Math.max(a.t, end - C.twistWindowMs);
        if (dt > 0 && dt < 100) deg += b.gy*dt/1000;
      }
      return deg;
    },
    /** candidato «angular-peak» → { strength, spin, twistDeg, peakDps } */
    read(c){
      const peakDps = Number(c?.data?.peakDps);
      if (!Number.isFinite(peakDps)) return null;
      const twistDeg = this.twist(c.t);
      return { peakDps, strength: strengthFromPeak(peakDps, C), twistDeg, spin: spinFromTwist(twistDeg, C) };
    },
    reset(){ buf = []; },
  };
}
