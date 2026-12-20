// Immagini piccole e vere per le prove della libreria (backoffice, fase 8).
import { deflateSync } from 'node:zlib';

const crc = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return (b) => { let c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
const blocco = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };

/** Un PNG vero, a tinta unita. */
export function png(larghezza, altezza, [r, g, b] = [200, 40, 30]){
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(larghezza, 0); ihdr.writeUInt32BE(altezza, 4); ihdr[8] = 8; ihdr[9] = 2;
  const riga = Buffer.alloc(1 + larghezza * 3); for (let x = 0; x < larghezza; x++){ riga[1 + x * 3] = r; riga[2 + x * 3] = g; riga[3 + x * 3] = b; }
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), blocco('IHDR', ihdr), blocco('IDAT', deflateSync(Buffer.concat(Array(altezza).fill(riga)))), blocco('IEND', Buffer.alloc(0))]));
}

/** L'inizio di un WebP esteso (VP8X) con le misure: basta per leggere formato e misure. */
export function testaWebp(larghezza, altezza){
  const b = Buffer.alloc(40); b.write('RIFF', 0); b.writeUInt32LE(32, 4); b.write('WEBP', 8); b.write('VP8X', 12); b.writeUInt32LE(10, 16);
  b.writeUIntLE(larghezza - 1, 24, 3); b.writeUIntLE(altezza - 1, 27, 3); return new Uint8Array(b);
}

/** L'inizio di un JPEG con APP0 e SOF0. */
export function testaJpeg(larghezza, altezza){
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, altezza >> 8, altezza & 255, larghezza >> 8, larghezza & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof, 0xff, 0xd9]);
}
