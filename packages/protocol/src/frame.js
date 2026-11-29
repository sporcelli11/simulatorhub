// Protocollo · frame binario dei campioni (telefono → schermo, canale «fast»), docs/MULTISPORT_ARCHITECTURE.md §6.
// Little-endian, 52 byte:
//   0 u8 magia 0x53 · 1 u8 versione · 2 u8 vettori presenti (1 gyro, 2 accel, 4 accelG) · 3 u8 qualità (bit QUALITY)
//   4 u32 sequenza · 8 f64 t (ms, orologio monotono del telefono)
//   16 f32×3 gyro °/s (riferimento del dispositivo, ordine x,y,z GIÀ corretto) · 28 f32×3 accel m/s² · 40 f32×3 accelG m/s²
// Modulo puro: niente DOM, niente orologio.

export const FRAME_MAGIC = 0x53;
export const FRAME_VERSION = 1;
export const FRAME_BYTES = 52;
const HAS = Object.freeze({ gyro: 1, accel: 2, accelG: 4 });
const OFF = Object.freeze({ gyro: 16, accel: 28, accelG: 40 });

const isVec3 = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

/** Codifica un campione ({ t, seq, gyro, accel, accelG, quality }) in 52 byte. Vettori assenti: flag spento e zeri. */
export function encodeFrame(f, buf = new ArrayBuffer(FRAME_BYTES)){
  if (!f || !Number.isFinite(f.t)) throw new TypeError('encodeFrame: t (ms) obbligatorio');
  const dv = new DataView(buf);
  let flags = 0;
  dv.setUint8(0, FRAME_MAGIC);
  dv.setUint8(1, FRAME_VERSION);
  dv.setUint8(3, (f.quality | 0) & 0xff);
  dv.setUint32(4, (f.seq >>> 0), true);
  dv.setFloat64(8, f.t, true);
  for (const k of ['gyro', 'accel', 'accelG']){
    const v = isVec3(f[k]) ? f[k] : null;
    if (v) flags |= HAS[k];
    for (let i = 0; i < 3; i++) dv.setFloat32(OFF[k] + 4*i, v ? v[i] : 0, true);
  }
  dv.setUint8(2, flags);
  return buf;
}

/** Decodifica: { ok: true, frame } oppure { ok: false, why }. Accetta ArrayBuffer o una sua vista. */
export function decodeFrame(data){
  const buf = data instanceof ArrayBuffer ? data : ArrayBuffer.isView(data) ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : null;
  if (!buf) return { ok: false, why: 'tipo' };
  if (buf.byteLength !== FRAME_BYTES) return { ok: false, why: 'lunghezza' };
  const dv = new DataView(buf);
  if (dv.getUint8(0) !== FRAME_MAGIC) return { ok: false, why: 'magia' };
  if (dv.getUint8(1) !== FRAME_VERSION) return { ok: false, why: 'versione' };
  const flags = dv.getUint8(2);
  const frame = { t: dv.getFloat64(8, true), seq: dv.getUint32(4, true), quality: dv.getUint8(3), gyro: null, accel: null, accelG: null };
  if (!Number.isFinite(frame.t)) return { ok: false, why: 'tempo' };
  for (const k of ['gyro', 'accel', 'accelG']){
    if (!(flags & HAS[k])) continue;
    const v = [0, 1, 2].map(i => dv.getFloat32(OFF[k] + 4*i, true));
    if (!v.every(Number.isFinite)) return { ok: false, why: 'numero' };
    frame[k] = v;
  }
  if (!frame.gyro && !frame.accel && !frame.accelG) return { ok: false, why: 'vuoto' };
  return { ok: true, frame };
}
