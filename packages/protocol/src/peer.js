// Protocollo · messaggi tra telefono e schermo sul collegamento diretto (canale «ctl», JSON),
// docs/MULTISPORT_ARCHITECTURE.md §6. I campioni viaggiano a parte, in binario (frame.js). Modulo puro.

import { checkGestureCandidate } from '../../platform/src/motion-contracts.js';

export const PEER_VERSION = 1;
export const MAX_PEER_TEXT = 8192;
export const PHASES = Object.freeze(['menu', 'calibrate', 'address', 'aim', 'play', 'pause', 'over']);
export const GAMES = Object.freeze(['debug', 'table-tennis', 'pickleball', 'golf', 'bowling']);
const AXIS_ORDERS = ['xyz', 'zxy'];

const plain = o => o != null && typeof o === 'object' && !Array.isArray(o);
const str = (s, max) => typeof s === 'string' && s.length <= max;
const num = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi;
const optNum = (x, lo, hi) => x == null || num(x, lo, hi);

/**
 * Capacità del telefono dichiarate nel `hello` (tutte misurate o rilevate, mai supposte):
 * hz frequenza misurata; platform/browser classe aggregata (es. 'android', 'chrome 142'); axisOrder e accSign rilevati
 * dai dati (null finché non decisi); gyroFS/accelFS fondo scala se noto; wakeLock/vibrate disponibilità delle API.
 */
export function checkCaps(c){
  const e = [];
  if (!plain(c)) return ['caps mancanti'];
  if (!optNum(c.hz, 0, 1000)) e.push('hz');
  if (!str(c.platform ?? '', 32)) e.push('platform');
  if (!str(c.browser ?? '', 32)) e.push('browser');
  if (!(c.axisOrder == null || AXIS_ORDERS.includes(c.axisOrder))) e.push('axisOrder');
  if (!(c.accSign == null || c.accSign === 1 || c.accSign === -1)) e.push('accSign');
  if (!optNum(c.gyroFS, 1, 1e5)) e.push('gyroFS');
  if (!optNum(c.accelFS, 1, 1e4)) e.push('accelFS');
  for (const k of ['wakeLock', 'vibrate']) if (!(c[k] == null || typeof c[k] === 'boolean')) e.push(k);
  return e;
}

// Validatori per tipo: restituiscono la copia pulita del messaggio o null.
const V = {
  hello: m => Number.isInteger(m.v) && !checkCaps(m.caps).length
    ? { t: 'hello', v: m.v, caps: { ...m.caps } } : null,
  welcome: m => Number.isInteger(m.v) && GAMES.includes(m.game) && str(m.role, 4) && (m.cfg == null || plain(m.cfg))
    ? { t: 'welcome', v: m.v, game: m.game, role: m.role, cfg: m.cfg ?? {} } : null,
  deny: m => str(m.why, 32) ? { t: 'deny', why: m.why } : null,
  // candidato di una primitiva calcolata sul telefono; n per togliere i doppioni (1 copia affidabile + copie veloci).
  // Validato come contratto (GestureCandidate) e ripulito: lo schermo lo mostra, quindi niente testo arbitrario.
  gc: m => {
    if (!Number.isInteger(m.n) || m.n < 0 || !plain(m.c) || checkGestureCandidate(m.c).length || m.c.reasons.length > 8) return null;
    const data = {};
    for (const [k, x] of Object.entries(plain(m.c.data) ? m.c.data : {}).slice(0, 24)){
      if (k.length > 24) continue;
      if (Number.isFinite(x) || typeof x === 'boolean' || x === null) data[k] = x;
      else if (Array.isArray(x) && x.length <= 4 && x.every(Number.isFinite)) data[k] = [...x];
    }
    return { t: 'gc', n: m.n, c: { v: m.c.v, kind: m.c.kind, phase: m.c.phase, t: m.c.t, confidence: m.c.confidence, reasons: [...m.c.reasons], data } };
  },
  // passi della calibrazione comune: step ('pose', 'axes', 'done'), con i numeri misurati
  cal: m => str(m.step, 16) && (m.data == null || plain(m.data)) ? { t: 'cal', step: m.step, data: m.data ?? {} } : null,
  fb: m => ['status', 'error', 'hint', 'confirm'].includes(m.kind) && str(m.code, 32) && str(m.text ?? '', 80)
    ? { t: 'fb', kind: m.kind, code: m.code, text: m.text ?? '', haptic: Array.isArray(m.haptic) ? m.haptic.slice(0, 5) : [] } : null,
  // fase del gioco; game (facoltativo): il campo scelto nell'hub, che il telefono mostra con il suo colore
  ph: m => PHASES.includes(m.p) && (m.game == null || GAMES.includes(m.game)) ? { t: 'ph', p: m.p, ...(m.game ? { game: m.game } : {}) } : null,
  // orologio: lo schermo manda ping { id, a: suo tempo }, il telefono risponde pong { id, a, b: suo tempo }
  ping: m => Number.isInteger(m.id) && Number.isFinite(m.a) ? { t: 'ping', id: m.id, a: m.a } : null,
  pong: m => Number.isInteger(m.id) && Number.isFinite(m.a) && Number.isFinite(m.b) ? { t: 'pong', id: m.id, a: m.a, b: m.b } : null,
  hb: () => ({ t: 'hb' }),
  vis: m => (m.on === true || m.on === false) ? { t: 'vis', on: m.on } : null,
  bye: () => ({ t: 'bye' }),
};
export const PEER_TYPES = Object.freeze(Object.keys(V));

/** { ok: true, msg } · { ok: true, unknown: true } per i tipi nuovi (si ignorano) · { ok: false, why }. */
export function parsePeerMessage(text){
  if (typeof text !== 'string' || text.length > MAX_PEER_TEXT) return { ok: false, why: 'grande' };
  let m;
  try { m = JSON.parse(text); } catch { return { ok: false, why: 'json' }; }
  if (!plain(m) || typeof m.t !== 'string') return { ok: false, why: 'tipo' };
  if (!(m.t in V)) return { ok: true, unknown: true, t: m.t };
  const msg = V[m.t](m);
  return msg ? { ok: true, msg } : { ok: false, why: 'campi' };
}

/** Lo schermo decide la versione: la più alta che conosce, se il telefono la parla; altrimenti `deny version`. */
export function negotiate(helloV, known = [PEER_VERSION]){
  return known.includes(helloV) ? { ok: true, v: helloV } : { ok: false, why: 'version' };
}

/** Toglie i doppioni dei candidati (stesso n) tenendo memoria degli ultimi `max`. */
export function createDedupe(max = 64){
  const seen = new Set(), order = [];
  return n => {
    if (seen.has(n)) return false;
    seen.add(n); order.push(n);
    if (order.length > max) seen.delete(order.shift());
    return true;
  };
}
