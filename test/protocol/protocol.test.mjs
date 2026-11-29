// Prove del protocollo (packages/protocol/src): frame binario, messaggi della segnalazione e del collegamento diretto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeFrame, decodeFrame, FRAME_BYTES } from '../../packages/protocol/src/frame.js';
import { parseClientMessage, randomToken, isToken, isRoomId, MAX_SIGNAL_TEXT, S, ERR } from '../../packages/protocol/src/signal.js';
import { parsePeerMessage, checkCaps, negotiate, createDedupe, PEER_VERSION } from '../../packages/protocol/src/peer.js';
import { QUALITY } from '../../packages/platform/src/motion-contracts.js';

const f32 = x => Math.fround(x);

test('frame: andata e ritorno identici a meno del float32', () => {
  const f = { t: 123456.789, seq: 4294967295, quality: QUALITY.SAT_GYRO | QUALITY.GAP_BEFORE, gyro: [1.1, -2000.5, 0.3], accel: [0.01, -9.5, 3], accelG: [0, 9.81, -0.2] };
  const buf = encodeFrame(f);
  assert.equal(buf.byteLength, FRAME_BYTES);
  const r = decodeFrame(buf);
  assert.ok(r.ok);
  assert.equal(r.frame.t, f.t);                 // f64: esatto
  assert.equal(r.frame.seq, f.seq);
  assert.equal(r.frame.quality, f.quality);
  for (const k of ['gyro', 'accel', 'accelG']) assert.deepEqual(r.frame[k], f[k].map(f32));
});

test('frame: vettori assenti restano null; accetta anche una vista sul buffer', () => {
  const buf = encodeFrame({ t: 5, seq: 1, gyro: [1, 2, 3] });
  const big = new Uint8Array(FRAME_BYTES + 8); big.set(new Uint8Array(buf), 4);
  const r = decodeFrame(big.subarray(4, 4 + FRAME_BYTES));
  assert.ok(r.ok);
  assert.equal(r.frame.accel, null);
  assert.equal(r.frame.accelG, null);
  assert.deepEqual(r.frame.gyro, [1, 2, 3]);
});

test('frame: rifiuti con motivo (lunghezza, magia, versione, vuoto, tipo, tempo)', () => {
  assert.equal(decodeFrame(new ArrayBuffer(51)).why, 'lunghezza');
  const bad = encodeFrame({ t: 1, gyro: [0, 0, 0] }); new DataView(bad).setUint8(0, 0x00);
  assert.equal(decodeFrame(bad).why, 'magia');
  const v = encodeFrame({ t: 1, gyro: [0, 0, 0] }); new DataView(v).setUint8(1, 9);
  assert.equal(decodeFrame(v).why, 'versione');
  assert.equal(decodeFrame(encodeFrame({ t: 1 })).why, 'vuoto');
  assert.equal(decodeFrame('ciao').why, 'tipo');
  const nt = encodeFrame({ t: 1, gyro: [0, 0, 0] }); new DataView(nt).setFloat64(8, NaN, true);
  assert.equal(decodeFrame(nt).why, 'tempo');
  assert.throws(() => encodeFrame({ gyro: [0, 0, 0] }), TypeError);
});

test('segnalazione: token casuali a 128 bit in base64url, mai uguali', () => {
  const a = randomToken(), b = randomToken();
  assert.ok(isToken(a) && isToken(b) && isRoomId(a));
  assert.notEqual(a, b);
  assert.equal(randomToken(x => x.fill(255)), '_____________________w');
});

test('segnalazione: ogni messaggio solo dal ruolo giusto, con la versione giusta', () => {
  const k = randomToken();
  assert.deepEqual(parseClientMessage(JSON.stringify({ t: 'host', v: 1, secret: k }), 'screen'), { ok: true, msg: { t: 'host', v: 1, secret: k } });
  assert.equal(parseClientMessage(JSON.stringify({ t: 'host', v: 1, secret: k }), 'ctl').why, 'ruolo');
  assert.equal(parseClientMessage(JSON.stringify({ t: 'join', v: 2, k }), 'ctl').why, 'versione');
  assert.equal(parseClientMessage(JSON.stringify({ t: 'join', v: 1, k, r: k }), 'ctl').why, 'campi');
  assert.equal(parseClientMessage(JSON.stringify({ t: 'join', v: 1 }), 'ctl').why, 'campi');
  assert.deepEqual(parseClientMessage(JSON.stringify({ t: 'join', v: 1, r: k }), 'ctl').msg, { t: 'join', v: 1, r: k });
  assert.equal(parseClientMessage('{', 'ctl').why, 'json');
  assert.equal(parseClientMessage(JSON.stringify({ t: 'boh' }), 'ctl').why, 'tipo');
  assert.equal(parseClientMessage('x'.repeat(MAX_SIGNAL_TEXT + 1), 'ctl').why, 'grande');
});

test('segnalazione: sig dallo schermo solo verso un posto valido; dal telefono sempre verso lo schermo', () => {
  const data = { sdp: { type: 'offer', sdp: 'v=0' } };
  assert.deepEqual(parseClientMessage(JSON.stringify({ t: 'sig', to: 'p2', data }), 'screen').msg, { t: 'sig', to: 'p2', data });
  assert.equal(parseClientMessage(JSON.stringify({ t: 'sig', to: 'p9', data }), 'screen').why, 'campi');
  assert.equal(parseClientMessage(JSON.stringify({ t: 'sig', to: 'p3', data }), 'ctl').msg.to, 'screen');
  assert.equal(parseClientMessage(JSON.stringify({ t: 'sig', data: [1] }), 'ctl').why, 'campi');
});

test('segnalazione: testi d\'errore per chi gioca entro 80 caratteri e costruttori con la versione', () => {
  for (const [k, txt] of Object.entries(ERR)) assert.ok(txt.length <= 80, k);
  assert.equal(S.joined({ seat: 'p1', r: 'x' }).v, 1);
  assert.deepEqual(S.err({ why: 'pieno' }), { t: 'err', why: 'pieno' });
});

test('collegamento: hello con capacità valide; capacità sbagliate rifiutate', () => {
  const caps = { hz: 59.8, platform: 'android', browser: 'chrome 142', axisOrder: 'xyz', accSign: 1, gyroFS: null, wakeLock: true, vibrate: true };
  const r = parsePeerMessage(JSON.stringify({ t: 'hello', v: 1, caps }));
  assert.ok(r.ok); assert.deepEqual(r.msg.caps, caps);
  assert.deepEqual(checkCaps({ ...caps, axisOrder: 'yxz', accSign: 0, hz: -1 }).sort(), ['accSign', 'axisOrder', 'hz']);
  assert.deepEqual(checkCaps({ axisOrder: null, accSign: null }), []);   // non ancora rilevati: ammesso
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'hello', v: 1 })).why, 'campi');
});

test('collegamento: tipi sconosciuti ignorati, campi sbagliati rifiutati, testi lunghi tagliati fuori', () => {
  assert.deepEqual(parsePeerMessage(JSON.stringify({ t: 'nuovo', x: 1 })), { ok: true, unknown: true, t: 'nuovo' });
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'fb', kind: 'status', code: 'ok', text: 'x'.repeat(81) })).why, 'campi');
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'ph', p: 'boh' })).why, 'campi');
  assert.deepEqual(parsePeerMessage(JSON.stringify({ t: 'ph', p: 'menu', game: 'golf' })).msg, { t: 'ph', p: 'menu', game: 'golf' });
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'ph', p: 'menu', game: 'calcio' })).why, 'campi');
  assert.deepEqual(parsePeerMessage(JSON.stringify({ t: 'pong', id: 3, a: 10, b: 20 })).msg, { t: 'pong', id: 3, a: 10, b: 20 });
  assert.deepEqual(parsePeerMessage(JSON.stringify({ t: 'vis', on: false })).msg, { t: 'vis', on: false });
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'fb', kind: 'confirm', code: 'x', haptic: [1, 2, 3, 4, 5, 6, 7] })).msg.haptic.length, 5);
});

test('collegamento: versione decisa dallo schermo; doppioni dei candidati tolti', () => {
  assert.deepEqual(negotiate(PEER_VERSION), { ok: true, v: 1 });
  assert.deepEqual(negotiate(7), { ok: false, why: 'version' });
  const fresh = createDedupe(3);
  assert.deepEqual([1, 1, 2, 3, 4, 1].map(fresh), [true, false, true, true, true, true]);  // 1 dimenticato dopo 3 nuovi
});

test('collegamento: candidato validato come contratto e ripulito (niente testo arbitrario da mostrare)', () => {
  const c = { v: 1, kind: 'angular-peak', phase: 'peak', t: 100, confidence: .5, reasons: ['peak>=minPeak'],
    data: { peakDps: 900, axis: [0, 1, 0], html: '<img src=x onerror=alert(1)>', nested: { a: 1 } } };
  const r = parsePeerMessage(JSON.stringify({ t: 'gc', n: 1, c }));
  assert.ok(r.ok);
  assert.deepEqual(r.msg.c.data, { peakDps: 900, axis: [0, 1, 0] });
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'gc', n: 1, c: { ...c, kind: '<b>' } })).why, 'campi');
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'gc', n: 1, c: { ...c, reasons: ['x'.repeat(41)] } })).why, 'campi');
  assert.equal(parsePeerMessage(JSON.stringify({ t: 'gc', n: 1, c: { ...c, reasons: [] } })).why, 'campi');
});
