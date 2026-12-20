// Immagini della console (backoffice, fase 8; migrazione 0015, docs/backoffice/09-contenuti.md).
// GET /api/media/:id (pubblica): l'immagine con una cache di un anno (l'id è l'impronta del contenuto).
// Il server non si fida del browser: controlla il formato vero dai primi byte e legge lui larghezza e altezza.
import { sql } from 'kysely';
import { errore } from './http.js';
import { PUBBLICO } from './permessi.js';

export const MEDIA_MAX = 600_000;
export const ID_MEDIA = /^[0-9a-f]{24}$/;

const u16 = (b, i, le = false) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
const u24le = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const u32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];

/** Formato e misure dai byte: { mime, larghezza, altezza } o null se non è un'immagine che accettiamo. */
export function leggiImmagine(b){
  if (!(b instanceof Uint8Array) || b.length < 30) return null;
  // PNG: firma + IHDR
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[12] === 0x49 && b[13] === 0x48 && b[14] === 0x44 && b[15] === 0x52)
    return misure('image/png', u32(b, 16), u32(b, 20));
  // WebP: RIFF....WEBP + VP8 / VP8L / VP8X
  if (String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP'){
    const t = String.fromCharCode(...b.slice(12, 16));
    if (t === 'VP8 ' && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) return misure('image/webp', u16(b, 26, true) & 0x3fff, u16(b, 28, true) & 0x3fff);
    if (t === 'VP8L' && b[20] === 0x2f){ const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return misure('image/webp', (v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1); }
    if (t === 'VP8X') return misure('image/webp', u24le(b, 24) + 1, u24le(b, 27) + 1);
    return null;
  }
  // JPEG: si cercano i segmenti SOF
  if (b[0] === 0xff && b[1] === 0xd8){
    let i = 2;
    while (i + 9 < b.length){
      if (b[i] !== 0xff){ i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return misure('image/jpeg', u16(b, i + 7), u16(b, i + 5));
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01 || m === 0xff){ i += m === 0xff ? 1 : 2; continue; }
      i += 2 + u16(b, i + 2);
    }
  }
  return null;
}
const misure = (mime, larghezza, altezza) => (larghezza >= 1 && altezza >= 1 && larghezza <= 4000 && altezza <= 4000 ? { mime, larghezza, altezza } : null);

export async function idMedia(b){
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  return [...h.slice(0, 12)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function immagine(c){
  const id = String(c.params.id || '');
  if (!ID_MEDIA.test(id)) throw errore('non-trovato');
  const r = (await sql`SELECT mime, data FROM media WHERE id = ${id}`.execute(c.servizi.db)).rows[0];
  if (!r) throw errore('non-trovato');
  return new Response(r.data, { status: 200, headers: { 'content-type': r.mime, 'cache-control': 'public, max-age=31536000, immutable' } });
}

export const ROTTE_MEDIA = Object.freeze([
  { metodo: 'GET', percorso: '/api/media/:id', permesso: PUBBLICO, account: true, limite: 'api', gestore: immagine },
]);
