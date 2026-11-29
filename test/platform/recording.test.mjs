// Prove delle registrazioni etichettate (packages/platform/src/recording.js) e dell'analisi (tools/lab/analisi.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRecorder, parseRecording, framesFromRecording, scoreWindows, REC_KIND } from '../../packages/platform/src/recording.js';
import { analyze, report, parseParams } from '../../tools/lab/analisi.js';
import { simulate } from '../helpers/sim.mjs';
import { createAngularPeakDetector } from '../../packages/platform/src/motion-primitives.js';
import { runDetector } from '../../packages/platform/src/replay.js';

const meta = { created: '2026-11-29T17:00:00Z', anonSid: 'abc123', device: { platform: 'android', browser: 'chrome 158', name: 'Mario' },
  caps: { hz: 60, axisOrder: 'xyz', accSign: 1 }, axes: { order: 'xyz', sign: 1 }, clock: { offsetMs: 1234.5, rttMs: 9 },
  plan: { game: 'table-tennis', title: 'Tennis tavolo' }, app: '0.2.0' };

test('registrazione: andata e ritorno, solo la data, nessun campo in più (niente dati personali)', () => {
  const r = createRecorder(meta);
  r.frame({ t: 1000.5, seq: 7, gyro: [1, 2, 3], accel: [0, 0, 0], accelG: [0, 9.8, 0], quality: 0 }, 50);
  r.cand({ t: 1001, kind: 'angular-peak', phase: 'peak', confidence: .5, reasons: ['peak>=minPeak'], data: { peakDps: 400, html: '<b>', axis: [0, 1, 0] } }, 51);
  r.label({ game: 'table-tennis', gesture: 'dritto-corto', n: 1, cue: 10, t0: 900, t1: 1100 });
  r.mark(1200, 'fine');
  const p = parseRecording(r.toJSONL());
  assert.equal(p.meta.kind, REC_KIND);
  assert.equal(p.meta.created, '2026-11-29');
  assert.deepEqual(p.meta.device, { platform: 'android', browser: 'chrome 158' });   // «name» non entra
  assert.deepEqual(p.cands[0].data, { peakDps: 400, axis: [0, 1, 0] });
  assert.equal(p.frames.length, 1); assert.equal(p.labels.length, 1); assert.equal(p.marks.length, 1); assert.equal(p.errors, 0);
  assert.deepEqual(framesFromRecording(p)[0].gyro, [1, 2, 3]);
  assert.deepEqual(r.stats(), { frames: 1, cands: 1, labels: 1 });
  assert.equal(parseRecording('non json\n{"k":"x"}\n').errors, 2);
});

test('punteggio a finestre: riconosciuti, mancati, doppi, reazione; finestre «nessun colpo» contano i falsi positivi', () => {
  const labels = [
    { gesture: 'dritto', t0: 0, t1: 1000 }, { gesture: 'dritto', t0: 2000, t1: 3000 }, { gesture: 'dritto', t0: 4000, t1: 5000 },
    { gesture: 'nessun-colpo', t0: 6000, t1: 36000, neg: true },
  ];
  const peaks = [{ t: 300 }, { t: 2400 }, { t: 2600 }, { t: 5500 }, { t: 10000 }, { t: 20000 }];
  const s = scoreWindows(labels, peaks);
  const d = s.gestures.find(g => g.gesture === 'dritto'), n = s.gestures.find(g => g.gesture === 'nessun-colpo');
  assert.deepEqual([d.n, d.hit, d.miss, d.double, d.reactionP50], [3, 2, 1, 1, 400]);
  assert.equal(Math.round(d.recall*100), 67);
  assert.equal(n.falsePos, 2);
  assert.equal(n.falsePosPerMin, 4);
  assert.equal(s.outside, 1);                                  // 5500: tra due finestre
});

test('analisi: rigioca i campioni, confronta con il telefono, accetta solo parametri noti', () => {
  // sessione sintetica: 3 colpi chiesti (finestre) e colpiti
  const bell = (t, at) => { const d = (t - at)/70; return Math.abs(d) < 3 ? 800*Math.exp(-d*d) : 0; };
  const frames = simulate({ durationMs: 6000, gravity0: [0, 1, 0], omega: t => [0, bell(t, 1500) + bell(t, 3500) + bell(t, 5300), 0] });
  const r = createRecorder(meta);
  for (const f of frames) r.frame(f, 0);
  for (const c of runDetector(frames, createAngularPeakDetector())) r.cand(c, 0);
  const t0 = frames[0].t;
  for (const [i, at] of [1000, 3000, 5000].entries()) r.label({ game: 'table-tennis', gesture: 'dritto-corto', n: i + 1, cue: 0, t0: t0 + at, t1: t0 + at + 1000 });
  const a = analyze(r.toJSONL(), { compare: { minPeak: 900 } });
  assert.equal(a.replay.gestures[0].hit, 3);
  assert.equal(a.live.gestures[0].hit, 3);
  assert.equal(a.other.gestures[0].hit, 0);                     // soglia oltre il picco: nessun colpo
  assert.ok(Math.abs(a.hz - 60) < 1);
  assert.match(report(a), /dritto-corto\s+3\/3 100%/);
  assert.deepEqual(parseParams('minPeak=200, on=120'), { minPeak: 200, on: 120 });
  assert.throws(() => parseParams('boh=1'), /parametro sconosciuto/);
  assert.throws(() => analyze('{"k":"f","t":1}\n'), /non è una registrazione/);
});
