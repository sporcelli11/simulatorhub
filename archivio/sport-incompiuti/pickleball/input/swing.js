// Pickleball · dal gesto al colpo. Puro (niente DOM). Il modello dello swing è quello del tennis tavolo (lezioni di
// fiera del simulatore di tennis: lo swing in anticipo resta in attesa e la palla parte al contatto, anticipo umano di
// 0,1 s, ritmo personale, direzione = tempo × lato, lato dal verso della rotazione attorno alla verticale, forza
// relativa al colpo tipico, mano in un punto solo, picco riportato sull'orologio dello schermo): le funzioni pure si
// prendono da table-tennis/input/swing.js senza modificarle. Qui ci sono i numeri del pickleball e la scelta del colpo:
// piano = palla corta nella cucina, deciso = colpo teso profondo, dal basso verso l'alto = pallonetto.
// TUTTI I NUMERI SONO SCELTI A TAVOLINO: DA VERIFICARE CON UN TELEFONO VERO (L2).
import { COURT } from '../sim/physics.js';
import { createSwingInput } from '../../table-tennis/input/swing.js';

export {
  HANDS, forehandDirOf, createRhythm, createPowerModel, createClockMap, timingOf, aimFromTiming, pushFromTiming, sideFromBall,
  sideFromTurn, replaces, powerFromPeak, strengthFromPeak, strengthText, GRADE_TEXT, SIDE_TEXT, POWER, ARBITER,
} from '../../table-tennis/input/swing.js';

/** Finestre di tempo (secondi sull'orologio dello scambio). La palla del pickleball è lenta: finestre un po' più larghe. */
export const WINDOW = Object.freeze({
  dirS: Object.freeze({ facile: .21, normale: .16, difficile: .135 }),    // scarto corretto che porta la mira al massimo
  earlyS: Object.freeze({ facile: .55, normale: .48, difficile: .42 }),  // anticipo massimo: prima è uno swing a vuoto
  lateS: Object.freeze({ facile: .26, normale: .22, difficile: .18 }),   // ritardo massimo dopo il momento giusto
  speedRef: 7.5, speedMin: .8, speedMax: 1.35,   // palla lenta: finestre più larghe; veloce: più strette
  lateEdgeS: .03,
  anticipationS: .10,      // anticipo umano tolto allo scarto di uno swing con il telefono
  keyAnticipationS: .03,   // tastiera e mouse
  whiffCooldownMs: 160,
  serveEarlyS: .9,         // servizio: uno swing fino a tanto prima del momento giusto resta in attesa
});
export function windowFor(level = 'facile'){
  const k = WINDOW.dirS[level] != null ? level : 'facile';
  return { dirS: WINDOW.dirS[k], earlyS: WINDOW.earlyS[k], lateS: WINDOW.lateS[k] };
}

/** Scelta e misura del colpo. Distanze in metri oltre la rete, nel campo dell'avversario. */
export const SHOT = Object.freeze({
  maxX: 2.6,                 // a mira piena la palla va a 2,6 m dal centro (metà campo: 3,05 m)
  softBelow: .025,           // sotto: troppo piano, la palla non passa la rete
  dinkBelow: .3,             // sotto: palla corta (cade nella cucina)
  longAbove: .97,            // sopra: troppo forte, lunga
  lobLongAbove: .88,         // il pallonetto esce prima: è un colpo delicato
  dinkDepth: Object.freeze([.9, 1.8]),
  driveDepth: Object.freeze([3.7, 6.05]),
  lobDepth: Object.freeze([5.0, 6.15]),
  serveDepth: Object.freeze([4.3, 6.0]),
  serveX: Object.freeze([1.52, 1.0]),   // centro del quadrato di servizio e quanto ci si sposta con il tempo
  driveSpeed: Object.freeze([9.2, 13.2]),   // velocità media orizzontale del colpo teso (m/s), dal più piano al più forte
  volleySpeed: Object.freeze([10.5, 14.5]),
  serveSpeed: Object.freeze([8.6, 11.4]),
  liftDeg: 34,               // pallonetto: la punta del telefono sale di almeno tanto nei 250 ms prima del picco
  liftWindowMs: 250,
  liftMaxTurn: .55,           // …e la rotazione attorno alla verticale è meno di tanto del percorso (non è un colpo di lato)
  sideX: .6,                 // parole: oltre 60 cm dal centro è «a sinistra» o «a destra»
  keyPower: .52, keyStrong: .82, keySoft: .18,
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a)*k;

/** tipo di colpo dalla forza e dal gesto: 'net' (troppo piano) | 'dink' | 'drive' | 'lob' */
export function shotKind({ power = .5, lift = false } = {}){
  if (power < SHOT.softBelow) return 'net';
  if (power < SHOT.dinkBelow) return 'dink';
  return lift ? 'lob' : 'drive';
}

/**
 * Dal colpo al bersaglio, per chi gioca dal lato 0 (bersaglio in y > 0).
 *  aim −1…1 (sinistra…destra), push ≥ 1 (spinta in fuori per un colpo fuori tempo), power 0…1, lift (pallonetto),
 *  volley (palla presa al volo), from {x, y} punto del colpo.
 * → { kind: 'dink'|'drive'|'lob'|'net'|'long', shot (nome del gesto: 'dink'|'drive'|'lob'), target {x, y}, flightS, clearM }
 */
export function shotFromSwing({ aim = 0, push = 1, power = .5, lift = false, volley = false, from = { x: 0, y: -COURT.halfL } } = {}){
  const p = clamp(power, 0, 1), shot = shotKind({ power: Math.max(p, SHOT.softBelow), lift });
  const x = clamp(aim, -1, 1)*SHOT.maxX*Math.max(1, push);
  const dist = d => Math.hypot(x - from.x, d - from.y);
  if (p < SHOT.softBelow) return { kind: 'net', shot: 'dink', target: { x, y: .6 }, flightS: .8, clearM: 0 };
  if (shot === 'dink'){
    const k = (p - SHOT.softBelow)/(SHOT.dinkBelow - SHOT.softBelow), d = lerp(SHOT.dinkDepth[0], SHOT.dinkDepth[1], k);
    return { kind: 'dink', shot, target: { x: x*.8, y: d }, flightS: .72 + dist(d)*.062, clearM: .18 };
  }
  if (shot === 'lob'){
    const long = p > SHOT.lobLongAbove, k = clamp((p - SHOT.dinkBelow)/(SHOT.lobLongAbove - SHOT.dinkBelow), 0, 1);
    const d = long ? COURT.halfL + .5 + (p - SHOT.lobLongAbove)/(1 - SHOT.lobLongAbove)*1.2 : lerp(SHOT.lobDepth[0], SHOT.lobDepth[1], k);
    return { kind: long ? 'long' : 'lob', shot, target: { x: x*.75, y: d }, flightS: 1.5 + dist(d)*.028, clearM: .5 };
  }
  const long = p > SHOT.longAbove, k = Math.pow(clamp((p - SHOT.dinkBelow)/(SHOT.longAbove - SHOT.dinkBelow), 0, 1), .8);
  const d = long ? COURT.halfL + .45 + (p - SHOT.longAbove)/(1 - SHOT.longAbove)*1.3 : lerp(SHOT.driveDepth[0], SHOT.driveDepth[1], k);
  const sp = volley ? SHOT.volleySpeed : SHOT.driveSpeed;
  return { kind: long ? 'long' : 'drive', shot, target: { x, y: d }, flightS: dist(d)/lerp(sp[0], sp[1], k), clearM: .13 };
}

/**
 * Servizio di chi gioca: dal basso, in diagonale, largo di manica (la forza non fa mai sbagliare, il tempo sposta la
 * palla dentro il quadrato). boxSign = segno di x del quadrato in cui deve cadere.
 */
export function serveFromSwing({ aim = 0, power = .5, boxSign = -1, from = { x: 1.5, y: -COURT.halfL } } = {}){
  const k = clamp((clamp(power, 0, 1) - .1)/.8, 0, 1), d = lerp(SHOT.serveDepth[0], SHOT.serveDepth[1], k);
  const x = boxSign*SHOT.serveX[0] + clamp(aim, -1, 1)*SHOT.serveX[1];
  return { kind: 'serve', shot: 'serve', target: { x, y: d }, flightS: Math.hypot(x - from.x, d - from.y)/lerp(SHOT.serveSpeed[0], SHOT.serveSpeed[1], k), clearM: .3 };
}

/**
 * Quanto è salita la punta del telefono prima del picco: campioni [{ t ms, pitch rad }] (pitch = alzata dell'asse lungo
 * del telefono, positiva verso l'alto), in ordine di tempo. → gradi (positivi: dal basso verso l'alto).
 */
export function liftFromPitch(samples, tPeak, windowMs = SHOT.liftWindowMs){
  if (!samples?.length || !Number.isFinite(tPeak)) return 0;
  let a = null, b = null;
  for (const s of samples){
    if (s.t <= tPeak - windowMs) a = s; else if (a == null) a = s;
    if (s.t <= tPeak + 40) b = s;
  }
  return a && b && b.t > a.t ? (b.pitch - a.pitch)*180/Math.PI : 0;
}

/**
 * Ingresso del telefono per il pickleball: quello del tennis tavolo (verticale, lato, rientro della mano) più la
 * salita della punta per il pallonetto. read(c) aggiunge { liftDeg, lift }.
 * SEGNO E SOGLIA DEL PALLONETTO DA RILEVARE DAI DATI (L2): qui «punta che sale» = asse lungo del telefono verso l'alto.
 */
export function createPaddleInput(opts = {}){
  const inner = createSwingInput(opts);
  let pitches = [];
  return {
    feed(f){
      inner.feed(f);
      const tl = inner.tilt();
      if (tl && Number.isFinite(f?.t)){
        if (pitches.length && f.t < pitches[pitches.length - 1].t - 2000) pitches = [];
        pitches.push({ t: f.t, pitch: tl.pitch });
        while (pitches.length && f.t - pitches[0].t > 1000) pitches.shift();
      }
    },
    read(c){
      const r = inner.read(c);
      if (!r) return null;
      const liftDeg = liftFromPitch(pitches, c.t);
      // pallonetto: la punta sale E il gesto non è una spazzata di lato (poca rotazione attorno alla verticale)
      return { ...r, liftDeg, lift: liftDeg >= SHOT.liftDeg && (r.turn?.ratio ?? 0) < SHOT.liftMaxTurn };
    },
    tilt: () => inner.tilt(),
    reset(){ inner.reset(); pitches = []; },
  };
}

/** Parole per chi gioca: semplici. */
export const SHOT_TEXT = Object.freeze({ drive: 'Colpo teso', dink: 'Palla corta', lob: 'Pallonetto', serve: 'Servizio', volley: 'Al volo' });
export const DIR_TEXT = Object.freeze({ '-1': 'a sinistra', 0: 'al centro', 1: 'a destra' });
export const dirOfX = x => (x < -SHOT.sideX ? -1 : x > SHOT.sideX ? 1 : 0);
