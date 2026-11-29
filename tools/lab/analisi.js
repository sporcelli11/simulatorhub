// Laboratorio · analisi di una registrazione etichettata (MS-P3-06, replay lab da riga di comando). Pura: riceve il
// testo del file, rigioca i campioni con le primitive della piattaforma (oggi il picco della velocità angolare, con i
// parametri dati) e misura, per ogni gesto chiesto, riconosciuti, mancati, doppi, reazione e falsi positivi; mette
// accanto quello che il telefono ha deciso dal vivo. Così una modifica alle soglie si valuta senza rifare i gesti.

import { parseRecording, framesFromRecording, scoreWindows } from '../../packages/platform/src/recording.js';
import { createAngularPeakDetector, PEAK_DEFAULTS } from '../../packages/platform/src/motion-primitives.js';
import { runDetector } from '../../packages/platform/src/replay.js';

/** Parametri «chiave=valore,chiave=valore» → oggetto di numeri (solo chiavi note del picco). */
export function parseParams(text = ''){
  const out = {};
  for (const part of String(text).split(',').map(x => x.trim()).filter(Boolean)){
    const [k, v] = part.split('=');
    if (!(k in PEAK_DEFAULTS)) throw new Error(`parametro sconosciuto: ${k} (noti: ${Object.keys(PEAK_DEFAULTS).join(', ')})`);
    const n = Number(v);
    if (!Number.isFinite(n)) throw new Error(`valore non numerico per ${k}: ${v}`);
    out[k] = n;
  }
  return out;
}

export function analyze(text, { params = {}, compare = null } = {}){
  const rec = parseRecording(text);
  if (!rec.meta) throw new Error('non è una registrazione di SimulatorHub (manca la riga meta)');
  const frames = framesFromRecording(rec);
  const durationMs = frames.length > 1 ? frames[frames.length - 1].t - frames[0].t : 0;
  const peaksOf = p => runDetector(frames, createAngularPeakDetector(p)).filter(c => c.phase === 'peak').map(c => ({ t: c.t, peakDps: c.data.peakDps }));
  const gaps = frames.slice(1).filter((f, i) => f.t - frames[i].t > 40).length;
  const hz = durationMs ? (frames.length - 1)*1000/durationMs : 0;
  const live = scoreWindows(rec.labels, rec.cands.filter(c => c.phase === 'peak'));
  const replay = scoreWindows(rec.labels, peaksOf(params));
  const other = compare ? scoreWindows(rec.labels, peaksOf(compare)) : null;
  return { meta: rec.meta, frames: frames.length, durationMs, hz, gaps, errors: rec.errors, labels: rec.labels.length, live, replay, other, params, compare };
}

/** Testo leggibile del risultato (italiano). */
export function report(a){
  const pct = x => (x == null ? '—' : `${Math.round(x*100)}%`);
  const line = g => (g.neg
    ? `  ${g.gesture.padEnd(16)} falsi positivi ${g.falsePos} (${g.falsePosPerMin?.toFixed(1) ?? '—'}/min)`
    : `  ${g.gesture.padEnd(16)} ${String(g.hit).padStart(2)}/${g.n} ${pct(g.recall).padStart(4)} · doppi ${g.double} · reazione p50 ${g.reactionP50 ?? '—'} ms, p90 ${g.reactionP90 ?? '—'} ms`);
  const block = (title, s) => [title, ...s.gestures.map(line), `  fuori dalle finestre: ${s.outside}`].join('\n');
  const m = a.meta;
  return [
    `Registrazione: ${m.plan?.title ?? '—'} · ${m.created ?? '—'} · ${m.device?.platform ?? '—'} ${m.device?.browser ?? ''} · app ${m.app ?? '—'}`,
    `Campioni: ${a.frames} in ${(a.durationMs/1000).toFixed(1)} s (${a.hz.toFixed(1)} Hz, buchi > 40 ms: ${a.gaps}) · etichette ${a.labels} · righe scartate ${a.errors}`,
    `Assi usati dal telefono: ordine ${m.axes?.order ?? 'non verificato'}, segno ${m.axes?.sign ?? '—'}`,
    block('Deciso dal telefono dal vivo:', a.live),
    block(`Rigiocato con ${Object.keys(a.params).length ? JSON.stringify(a.params) : 'i parametri di base'}:`, a.replay),
    ...(a.other ? [block(`Rigiocato con ${JSON.stringify(a.compare)}:`, a.other)] : []),
  ].join('\n');
}
