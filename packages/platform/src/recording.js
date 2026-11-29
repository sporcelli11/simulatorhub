// Piattaforma · registrazioni etichettate dei movimenti (MS-P3-05, docs/PLAYTEST_PROTOCOL.md §7). Pura e
// deterministica. Formato JSON Lines, una riga per oggetto:
//   meta  { k:'meta', v, kind, created (solo la data), anonSid, device {platform, browser}, caps, axes {order, sign},
//           clock {offsetMs, rttMs}, plan {game, title}, app }
//   f     campione: { k:'f', t (ms, orologio del telefono), s (sequenza), g, a, ag (riferimento del dispositivo, già
//           corretti con axes: si torna ai valori grezzi del browser con deviceToGyro e il segno), q (qualità), r (ricezione
//           sullo schermo, ms) }
//   c     candidato calcolato sul telefono: { k:'c', t, kind, phase, conf, reasons, data, r }
//   l     etichetta della prova guidata: { k:'l', game, gesture, n, cue (schermo), t0, t1 (finestra sull'orologio del
//           telefono) }
//   m     segno libero: { k:'m', t, what }
// Nessun dato personale: solo numeri, classi del dispositivo e codici brevi; anonSid è casuale e nuovo a ogni
// registrazione. Si registra solo con il consenso esplicito di chi gioca (lo controlla chi chiama).

import { makeSensorFrame } from './motion-contracts.js';

export const REC_VERSION = 1;
export const REC_KIND = 'simulatorhub-registrazione';

const fin = x => (Number.isFinite(x) ? Math.round(x*1000)/1000 : null);
const vec = v => (Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? v.map(x => Math.round(x*1000)/1000) : null);
const short = (s, n = 40) => (typeof s === 'string' ? s.slice(0, n) : null);
const cleanData = d => {
  const out = {};
  for (const [k, x] of Object.entries(d && typeof d === 'object' ? d : {})){
    if (k.length > 24) continue;
    if (Number.isFinite(x) || typeof x === 'boolean') out[k] = x;
    else if (Array.isArray(x) && x.length <= 4 && x.every(Number.isFinite)) out[k] = [...x];
  }
  return out;
};

export function createRecorder({ created, anonSid, device = {}, caps = {}, axes = {}, clock = {}, plan = {}, app = '' } = {}){
  const rows = [{
    k: 'meta', v: REC_VERSION, kind: REC_KIND, created: short(created, 10), anonSid: short(anonSid, 32),
    device: { platform: short(device.platform, 16), browser: short(device.browser, 24) },
    caps: { hz: fin(caps.hz), axisOrder: short(caps.axisOrder, 3), accSign: caps.accSign === 1 || caps.accSign === -1 ? caps.accSign : null },
    axes: { order: short(axes.order, 3), sign: axes.sign === 1 || axes.sign === -1 ? axes.sign : null },
    clock: { offsetMs: fin(clock.offsetMs), rttMs: fin(clock.rttMs) },
    plan: { game: short(plan.game, 16), title: short(plan.title, 60) },
    app: short(app, 16),
  }];
  let frames = 0, cands = 0, labels = 0;
  return {
    frame(f, r){ if (!f || !Number.isFinite(f.t)) return; rows.push({ k: 'f', t: fin(f.t), s: f.seq >>> 0, g: vec(f.gyro), a: vec(f.accel), ag: vec(f.accelG), q: f.quality | 0, r: fin(r) }); frames++; },
    cand(c, r){
      if (!c || !Number.isFinite(c.t)) return;
      rows.push({ k: 'c', t: fin(c.t), kind: short(c.kind, 20), phase: short(c.phase, 8), conf: fin(c.confidence),
        reasons: (c.reasons || []).slice(0, 8).map(x => short(x)), data: cleanData(c.data), r: fin(r) });
      cands++;
    },
    // neg: finestra in cui NON si chiede un gesto (movimenti normali): i picchi dentro sono falsi positivi
    label({ game, gesture, n, cue, t0, t1, neg = false }){ rows.push({ k: 'l', game: short(game, 16), gesture: short(gesture, 24), n: n | 0, cue: fin(cue), t0: fin(t0), t1: fin(t1), ...(neg ? { neg: true } : {}) }); labels++; },
    mark(t, what){ rows.push({ k: 'm', t: fin(t), what: short(what, 40) }); },
    stats(){ return { frames, cands, labels }; },
    toJSONL(){ return rows.map(r => JSON.stringify(r)).join('\n') + '\n'; },
  };
}

/** Legge una registrazione. Righe non valide contate in `errors`, mai un'eccezione. */
export function parseRecording(text){
  const out = { meta: null, frames: [], cands: [], labels: [], marks: [], errors: 0 };
  for (const line of String(text).split('\n')){
    if (!line.trim()) continue;
    let r; try { r = JSON.parse(line); } catch { out.errors++; continue; }
    if (r.k === 'meta' && r.kind === REC_KIND && r.v === REC_VERSION) out.meta = r;
    else if (r.k === 'f' && Number.isFinite(r.t)) out.frames.push(r);
    else if (r.k === 'c' && Number.isFinite(r.t)) out.cands.push(r);
    else if (r.k === 'l' && Number.isFinite(r.t0) && Number.isFinite(r.t1)) out.labels.push(r);
    else if (r.k === 'm') out.marks.push(r);
    else out.errors++;
  }
  return out;
}

/** Campioni della registrazione come SensorFrame (riferimento del dispositivo, già corretti). */
export function framesFromRecording(rec){
  return rec.frames.map(r => makeSensorFrame({ t: r.t, seq: r.s, gyro: r.g, accel: r.a, accelG: r.ag, quality: r.q, source: 'replay' })).filter(Boolean);
}

/**
 * Punteggio a finestre della prova guidata: per ogni etichetta [t0, t1] conta i picchi trovati dentro.
 * - riconosciuto: almeno un picco nella finestra; doppio: più di uno; mancato: nessuno;
 * - finestre «neg» (nessun gesto chiesto): ogni picco dentro è un falso positivo, contato anche al minuto;
 * - fuori: picchi fuori da tutte le finestre (tra un gesto e l'altro: non contati come errori, solo riportati);
 * - reazione: dal segnale (t0) al primo picco, mediana e p90.
 * peaks: [{ t }] sull'orologio del telefono. Risultato raggruppato per gesto.
 */
export function scoreWindows(labels, peaks){
  const byGesture = {};
  const used = new Set();
  for (const l of labels){
    const g = (byGesture[l.gesture] ||= { gesture: l.gesture, game: l.game, neg: !!l.neg, n: 0, hit: 0, double: 0, miss: 0, falsePos: 0, negMs: 0, reaction: [] });
    g.n++;
    const inside = peaks.filter(p => p.t >= l.t0 && p.t <= l.t1);
    inside.forEach(p => used.add(p));
    if (l.neg){ g.falsePos += inside.length; g.negMs += l.t1 - l.t0; continue; }
    if (!inside.length){ g.miss++; continue; }
    g.hit++;
    if (inside.length > 1) g.double++;
    g.reaction.push(inside[0].t - l.t0);
  }
  const q = (a, p) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return Math.round(b[Math.min(b.length - 1, Math.floor(p*(b.length - 1) + .5))]); };
  const gestures = Object.values(byGesture).map(({ reaction, negMs, ...g }) => (g.neg
    ? { ...g, falsePosPerMin: negMs ? g.falsePos/(negMs/60000) : null }
    : { ...g, recall: g.n ? g.hit/g.n : null, reactionP50: q(reaction, .5), reactionP90: q(reaction, .9) }));
  return { gestures, outside: peaks.filter(p => !used.has(p)).length };
}
