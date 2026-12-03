// Golf · dal telefono al colpo. Puro (niente DOM, niente orologio: il tempo è quello dei campioni del telefono).
// Il colpo ha quattro momenti, tutti al ritmo di chi gioca:
//   1. MIRA: telefono dritto davanti a sé e calmo; inclinandolo a destra o a sinistra la linea di mira gira piano
//      (più è inclinato, più gira in fretta; rimesso dritto, la mira resta dov'è).
//   2. PRONTO: telefono fermo verso il basso per ~0,6 s. Solo da qui uno swing conta: gli swing di prova fatti prima
//      non colpiscono la palla.
//   3. SWING: la forza viene dal picco di velocità di rotazione, rispetto allo swing tipico di chi gioca (imparato dai
//      primi colpi e poi fermo, così uno swing più deciso vale davvero di più). Sul green la scala è molto più dolce.
//   4. FACCIA: la rotazione attorno all'asse lungo del telefono vicino all'impatto fa curvare la palla (poco, con una
//      zona morta larga). Sul green non conta.
// Soglie e segni scelti a tavolino: TUTTO DA VERIFICARE SU UN TELEFONO VERO (L2).
import { rollDeg } from '../../../hub/tilt-menu.js';

/**
 * ASSUNZIONE DA VERIFICARE SU UN TELEFONO VERO: verso della curva rispetto alla rotazione attorno all'asse lungo (y).
 * Con +1 una rotazione positiva attorno a y (antioraria vista dalla cima del telefono) manda la palla a destra.
 * Se sul telefono vero la curva esce al contrario, si cambia SOLO questo numero in −1.
 */
export const TWIST_SIGN = 1;
/**
 * ASSUNZIONE DA VERIFICARE: «telefono verso il basso» = il lato alto del telefono guarda il pavimento, cioè la gravità
 * misurata sull'asse lungo è negativa (accelG.y ≈ −9,81). Con +1 varrebbe la posa opposta.
 */
export const DOWN_SIGN = -1;

export const SWING = Object.freeze({
  // pronto (address)
  addrHoldMs: 600, addrCalmDps: 45, addrDownRatio: .7,   // fermo così a lungo, con almeno il 70% della gravità lungo l'asse
  cancelUpMs: 700, cancelUpRatio: .5,                    // telefono di nuovo dritto e calmo per tanto: si torna a mirare
  // mira
  aimDeadDeg: 6, aimFullDeg: 30, aimRateDps: 14,         // inclinazione → gradi di mira al secondo
  aimCalmDps: 70, aimMaxRollDeg: 60, aimMaxDeg: 50, aimMaxDtMs: 250,
  // swing pieno (dal candidato «angular-peak» del telefono)
  minDps: 230,
  backLookMs: 1300, backMinDeg: 25,                      // c'è stato un caricamento all'indietro prima del picco?
  backWaitMs: 700,                                       // se no, si aspetta tanto il colpo vero (il primo picco era il caricamento)
  replaceRatio: 1.15,
  // faccia
  twistWindowMs: 220, twistAfterMs: 160, twistDeadDeg: 10, twistFullDeg: 45, twistGapMs: 120,
  // putt (dai campioni: i movimenti lenti non diventano candidati sul telefono)
  puttOnDps: 35, puttCalmDps: 28, puttEndMs: 220, puttMaxMs: 1800,
  puttMinDps: 55, puttMinDeg: 5, puttBackDeg: 4, puttWaitMs: 900,
  bufferMs: 2200,
});

export const POWER = Object.freeze({
  refDps: 650,            // swing tipico finché non se ne è visto uno
  refMinDps: 380, refMaxDps: 1300,
  refShots: 3,            // dopo tanti colpi pieni il riferimento resta fermo
  refPower: .85,          // lo swing tipico vale l'85% della forza
  minPower: .12,
  puttZeroDps: 40, puttFullDps: 420, puttMinPower: .03,
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1)/2] : (s[n/2 - 1] + s[n/2])/2) : 0; };
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const isVec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

/** Forza 0…1 di uno swing pieno: picco rispetto allo swing tipico. Crescente, limitata: oltre il 100% non c'è premio. */
export function powerFromPeak(peakDps, refDps = POWER.refDps, C = POWER){
  const ref = refDps > 0 ? refDps : C.refDps;
  return clamp(C.refPower*(Number.isFinite(peakDps) ? peakDps : 0)/ref, C.minPower, 1);
}

/** Forza 0…1 di un putt: scala assoluta e dolce (un pendolo lento basta per pochi metri). */
export function puttPowerFromPeak(peakDps, C = POWER){
  return clamp(((Number.isFinite(peakDps) ? peakDps : 0) - C.puttZeroDps)/(C.puttFullDps - C.puttZeroDps), C.puttMinPower, 1);
}

/** Effetto −1…1 dalla rotazione (gradi) attorno all'asse lungo: zona morta larga, poi lineare. + = curva a destra. */
export function sideFromTwist(deg, C = SWING){
  const a = Math.abs(deg);
  if (!(a > C.twistDeadDeg)) return 0;
  return Math.sign(deg)*TWIST_SIGN*clamp((a - C.twistDeadDeg)/(C.twistFullDeg - C.twistDeadDeg), 0, 1);
}

/** Velocità con cui gira la mira (gradi al secondo, + verso destra) per un'inclinazione del telefono (gradi). */
export function aimRateFromRoll(deg, C = SWING){
  const a = Math.abs(deg);
  if (!(a > C.aimDeadDeg) || a > C.aimMaxRollDeg) return 0;
  return Math.sign(deg)*C.aimRateDps*clamp((a - C.aimDeadDeg)/(C.aimFullDeg - C.aimDeadDeg), 0, 1);
}

/** Parole semplici per la forza e per la curva. */
export const powerWord = p => (p < .3 ? 'piano' : p < .6 ? 'medio' : p < .9 ? 'deciso' : 'pieno');
export const sideWord = s => (s > .05 ? 'curva a destra' : s < -.05 ? 'curva a sinistra' : 'dritto');

/** Swing tipico di chi gioca: mediana dei primi `refShots` colpi pieni, poi fermo per tutta la sessione. */
export function createPowerModel(C = POWER){
  let peaks = [], seeded = null;
  const api = {
    /** riferimento già noto (sessione precedente) */
    seed(ref){ seeded = Number.isFinite(ref) && ref > 0 ? clamp(ref, C.refMinDps, C.refMaxDps) : null; },
    /** true se il picco è entrato nel riferimento */
    add(peakDps){ if (peaks.length >= C.refShots || !Number.isFinite(peakDps) || peakDps < SWING.minDps) return false; peaks.push(peakDps); return true; },
    get ref(){ return peaks.length ? clamp(median(peaks), C.refMinDps, C.refMaxDps) : seeded ?? C.refDps; },
    get fixed(){ return peaks.length >= C.refShots; },
    get count(){ return peaks.length; },
    power(peakDps){ return powerFromPeak(peakDps, api.ref, C); },
    reset(){ peaks = []; },
  };
  return api;
}

// ---------- tastiera: tenere premuto carica la forza ----------
export const CHARGE = Object.freeze({ tapMs: 240, riseMs: 1500 });
/** Forza per un tasto tenuto `heldMs`: null = tocco breve (colpo consigliato); poi sale a 1 e torna giù, avanti e indietro. */
export function chargeFromHold(heldMs, C = CHARGE){
  if (!(heldMs >= C.tapMs)) return null;
  const k = ((heldMs - C.tapMs)/C.riseMs) % 2;
  return clamp(k <= 1 ? k : 2 - k, 0, 1);
}

/**
 * Ingresso del colpo. Eventi restituiti da feed(), cand() e flush():
 *   { type: 'ready' }                       telefono fermo verso il basso: il prossimo swing conta
 *   { type: 'unready' }                     telefono tornato dritto: si mira di nuovo
 *   { type: 'practice', peakDps }           swing senza «pronto»: non conta
 *   { type: 'shot', mode, peakDps, twistDeg, side }   il colpo
 * mode: 'full' (forza dal candidato del telefono) oppure 'putt' (movimento lento letto dai campioni).
 */
export function createSwingInput(opts = {}){
  const C = { ...SWING, ...opts };
  let buf = [], enabled = false, ready = false, mode = 'full', aim = 0, aimSeen = false;
  let lastT = null, stillSince = null, upSince = null;
  let hold = null;        // swing pieno in attesa: { peak, axis, t, fireAt }
  let gest = null;        // movimento di putt in corso: { t0, lastMove, peak, peakW, afterBack }
  let puttHold = null;    // putt in una sola direzione, in attesa dell'eventuale ritorno: { peak, fireAt, axis }

  const clearSwing = () => { hold = null; gest = null; puttHold = null; };

  /** gradi ruotati attorno all'asse lungo vicino a t (salta i buchi di rete: non si inventa rotazione) */
  function twistAround(t){
    let deg = 0;
    const a0 = t - C.twistWindowMs, a1 = t + C.twistAfterMs;
    for (let i = 1; i < buf.length; i++){
      const a = buf[i - 1], b = buf[i];
      if (b.t <= a0 || a.t >= a1) continue;
      const dt = Math.min(b.t, a1) - Math.max(a.t, a0);
      if (dt <= 0 || b.t - a.t > C.twistGapMs) continue;
      deg += .5*(a.w[1] + b.w[1])*dt/1000;
    }
    return deg;
  }
  /** gradi ruotati nei due versi attorno a un asse tra t0 e t1: { pos, neg } */
  function sweep(axis, t0, t1){
    let pos = 0, neg = 0;
    for (let i = 1; i < buf.length; i++){
      const a = buf[i - 1], b = buf[i];
      if (b.t <= t0 || a.t >= t1 || b.t - a.t > C.twistGapMs) continue;
      const dt = Math.min(b.t, t1) - Math.max(a.t, t0);
      if (dt <= 0) continue;
      const s = .5*(dot(a.w, axis) + dot(b.w, axis))*dt/1000;
      if (s >= 0) pos += s; else neg -= s;
    }
    return { pos, neg };
  }
  function fire(out, m, peak, tPeak){
    const deg = m === 'full' ? twistAround(tPeak) : 0;
    ready = false; clearSwing(); stillSince = upSince = null;
    out.push({ type: 'shot', mode: m, peakDps: peak, twistDeg: deg, side: m === 'full' ? sideFromTwist(deg, C) : 0, t: tPeak });
  }

  const api = {
    get aim(){ return aim; },
    set aim(v){ aim = clamp(Number.isFinite(v) ? v : 0, -C.aimMaxDeg, C.aimMaxDeg); },
    /** true dopo il primo campione che ha mosso la mira (il telefono sta comandando) */
    get aimSeen(){ return aimSeen; },
    get ready(){ return ready; },
    get enabled(){ return enabled; },
    get mode(){ return mode; },
    get pending(){ return !!(hold || puttHold || gest); },
    /** 'full' o 'putt' */
    setMode(m){ const n = m === 'putt' ? 'putt' : 'full'; if (n !== mode){ mode = n; clearSwing(); } },
    /** acceso solo mentre si può colpire; spento, niente mira e niente colpi. Accendere chiede sempre un nuovo «pronto». */
    setEnabled(on){
      on = !!on;
      if (on === enabled) return;
      enabled = on; ready = false; clearSwing(); stillSince = upSince = null;
    },
    /** un campione del telefono: { t, gyro [°/s], accelG [m/s²] } */
    feed(f){
      const out = [];
      if (!f || !Number.isFinite(f.t) || !isVec(f.gyro)) return out;
      if (lastT != null && f.t <= lastT){ if (f.t < lastT - 2000){ buf = []; clearSwing(); stillSince = upSince = null; } else return out; }
      const dt = lastT == null ? 0 : f.t - lastT;
      lastT = f.t;
      buf.push({ t: f.t, w: f.gyro });
      while (buf.length && f.t - buf[0].t > C.bufferMs) buf.shift();
      if (!enabled) return out;
      const mag = Math.hypot(...f.gyro), g = isVec(f.accelG) ? f.accelG : null, gn = g ? Math.hypot(...g) : 0;
      const along = g && gn > 5 ? g[1]*DOWN_SIGN/gn : 0;                 // +1: telefono verso il basso, −1: dritto

      if (!ready){
        // pronto: fermo verso il basso
        if (along >= C.addrDownRatio && mag <= C.addrCalmDps){
          stillSince ??= f.t;
          if (f.t - stillSince >= C.addrHoldMs){ ready = true; stillSince = upSince = null; clearSwing(); out.push({ type: 'ready' }); }
        } else stillSince = null;
        // mira: dritto e calmo
        if (!ready && g && dt > 0 && dt <= C.aimMaxDtMs && mag <= C.aimCalmDps){
          const r = rollDeg(g);
          const rate = r == null ? 0 : aimRateFromRoll(r, C);
          if (rate){ aim = clamp(aim + rate*dt/1000, -C.aimMaxDeg, C.aimMaxDeg); aimSeen = true; }
        }
        return out;
      }

      // pronto: se il telefono torna dritto e calmo, si torna a mirare (mai durante uno swing)
      if (!hold && !gest && !puttHold && along <= -C.cancelUpRatio && mag <= C.addrCalmDps){
        upSince ??= f.t;
        if (f.t - upSince >= C.cancelUpMs){ ready = false; upSince = stillSince = null; out.push({ type: 'unready' }); return out; }
      } else upSince = null;

      if (mode === 'putt'){
        if (!gest){
          if (mag > C.puttOnDps){ gest = { t0: f.t, lastMove: f.t, peak: mag, peakW: f.gyro, peakT: f.t, afterBack: !!puttHold }; puttHold = null; }
        } else {
          if (mag > gest.peak){ gest.peak = mag; gest.peakW = f.gyro; gest.peakT = f.t; }
          if (mag > C.puttCalmDps) gest.lastMove = f.t;
          if (f.t - gest.lastMove >= C.puttEndMs || f.t - gest.t0 > C.puttMaxMs){
            const gg = gest; gest = null;
            const n = Math.hypot(...gg.peakW) || 1, axis = gg.peakW.map(v => v/n), sw = sweep(axis, gg.t0 - 20, f.t);
            if (gg.peak >= C.puttMinDps && sw.pos >= C.puttMinDeg){
              if (sw.neg >= C.puttBackDeg || gg.afterBack) fire(out, 'putt', gg.peak, gg.peakT);
              else puttHold = { peak: gg.peak, t: gg.peakT, fireAt: f.t + C.puttWaitMs };
            }
          }
        }
        if (puttHold && !gest && f.t >= puttHold.fireAt) fire(out, 'putt', puttHold.peak, puttHold.t);
        return out;
      }
      if (hold && f.t >= hold.fireAt) fire(out, 'full', hold.peak, hold.t);
      return out;
    },
    /** un candidato «angular-peak» del telefono */
    cand(c){
      const out = [];
      if (!enabled || !c || c.kind !== 'angular-peak' || c.phase !== 'peak') return out;
      const peak = c.data?.peakDps;
      if (!Number.isFinite(peak)) return out;
      if (!ready){ out.push({ type: 'practice', peakDps: peak }); return out; }
      if (mode !== 'full' || peak < C.minDps) return out;
      const axis = isVec(c.data.axis) ? c.data.axis : isVec(c.data.meanAxis) ? c.data.meanAxis : null;
      const t = Number.isFinite(c.t) ? c.t : (lastT ?? 0);
      if (hold){
        // secondo picco dopo un caricamento veloce: se va nel verso opposto o è più forte, il colpo vero è questo
        const opposite = axis && hold.axis && dot(axis, hold.axis) < -.3;
        if (opposite || peak > hold.peak*C.replaceRatio) hold = { peak, axis, t, fireAt: t + C.twistAfterMs };
        return out;
      }
      const hadBack = !axis || sweep(axis, t - C.backLookMs, t - 40).neg >= C.backMinDeg;
      hold = { peak, axis, t, fireAt: t + (hadBack ? C.twistAfterMs : C.backWaitMs) };
      return out;
    },
    /** chiude subito ciò che è in attesa (se i campioni del telefono non arrivano più) */
    flush(){
      const out = [];
      if (!enabled || !ready) return out;
      if (hold) fire(out, 'full', hold.peak, hold.t);
      else if (puttHold) fire(out, 'putt', puttHold.peak, puttHold.t);
      return out;
    },
    reset(){ buf = []; enabled = false; ready = false; aim = 0; aimSeen = false; lastT = stillSince = upSince = null; clearSwing(); },
  };
  return api;
}
