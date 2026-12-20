// Libreria delle immagini nella console (backoffice, fase 8; docs/backoffice/09-contenuti.md).
// Il browser dell'amministratore rimpicciolisce l'immagine (al massimo 1600 px, WebP); il server ricontrolla tutto.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { leggiImmagine, idMedia, MEDIA_MAX, ID_MEDIA } from '../media.js';
import { leggiImpostazioni } from '../impostazioni.js';

const TESTO = /^[^\x00-\x1f\x7f<>]*$/;
export const NUOVA_IMMAGINE = z.object({
  nome: z.string().trim().min(1).max(80).regex(TESTO),
  alt: z.string().trim().max(150).regex(TESTO).default(''),
  dati: z.string().min(40).max(Math.ceil(MEDIA_MAX / 3) * 4 + 4),
}).strict();
export const CAMBIO_IMMAGINE = z.object({
  nome: z.string().trim().min(1).max(80).regex(TESTO).optional(),
  alt: z.string().trim().max(150).regex(TESTO).optional(),
}).strict();

const daBase64 = (t) => { try { const s = atob(t); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; } catch { return null; } };

/** Dove è usata un'immagine (per non cancellarla mentre si vede sul sito). */
async function usi(db){
  const imp = await leggiImpostazioni(db);
  const m = new Map();
  if (imp.annuncio?.immagine) m.set(imp.annuncio.immagine, ['annuncio in Inizio']);
  return m;
}

/** GET /api/admin/media · le immagini, senza i byte. */
export async function elencoMedia(c){
  const db = c.servizi.db;
  const [righe, dove] = await Promise.all([
    sql`SELECT id, name, alt, mime, width, height, bytes, created_at FROM media ORDER BY created_at DESC LIMIT 500`.execute(db),
    usi(db),
  ]);
  const totale = righe.rows.reduce((s, r) => s + r.bytes, 0);
  return json({
    immagini: righe.rows.map((r) => ({ id: r.id, nome: r.name, alt: r.alt, tipo: r.mime, larghezza: r.width, altezza: r.height, byte: r.bytes, caricata: r.created_at, usata: dove.get(r.id) || [] })),
    totaleByte: totale, maxByte: MEDIA_MAX,
  });
}

/** POST /api/admin/media · { nome, alt, dati (base64) }. */
export async function caricaMedia(c){
  const b = daBase64(c.corpo.dati);
  if (!b || b.length > MEDIA_MAX) throw errore('dati-non-validi', undefined, `L’immagine deve pesare al massimo ${Math.round(MEDIA_MAX / 1000)} kB.`);
  const info = leggiImmagine(b);
  if (!info) throw errore('dati-non-validi', undefined, 'Si caricano solo immagini WebP, PNG o JPEG fino a 4000 pixel per lato.');
  const id = await idMedia(b);
  const r = await sql`INSERT INTO media (id, name, alt, mime, width, height, bytes, data)
    VALUES (${id}, ${c.corpo.nome}, ${c.corpo.alt}, ${info.mime}, ${info.larghezza}, ${info.altezza}, ${b.length}, ${b})
    ON CONFLICT (id) DO NOTHING RETURNING id`.execute(c.servizi.db);
  const nuova = r.rows.length > 0;
  c.servizi.admin.audit('immagine.caricata', { tipo: 'immagine', id }, 'ok', { tipo: info.mime, larghezza: info.larghezza, altezza: info.altezza, byte: b.length, giaPresente: !nuova });
  return json({ id, nuova, tipo: info.mime, larghezza: info.larghezza, altezza: info.altezza, byte: b.length }, nuova ? 201 : 200);
}

/** PATCH /api/admin/media/:id · nome e testo alternativo. */
export async function cambiaMedia(c){
  const id = String(c.params.id);
  if (!ID_MEDIA.test(id)) throw errore('non-trovato');
  const { nome, alt } = c.corpo;
  if (nome === undefined && alt === undefined) throw errore('dati-non-validi');
  const r = await sql`UPDATE media SET name = coalesce(${nome ?? null}, name), alt = coalesce(${alt ?? null}, alt) WHERE id = ${id} RETURNING id`.execute(c.servizi.db);
  if (!r.rows.length) throw errore('non-trovato');
  c.servizi.admin.audit('immagine.cambiata', { tipo: 'immagine', id }, 'ok', { ...(nome !== undefined ? { nome } : {}), ...(alt !== undefined ? { alt } : {}) });
  return json({ id });
}

/** DELETE /api/admin/media/:id · solo se non è usata. */
export async function cancellaMedia(c){
  const id = String(c.params.id);
  if (!ID_MEDIA.test(id)) throw errore('non-trovato');
  const dove = (await usi(c.servizi.db)).get(id);
  if (dove){
    c.servizi.admin.audit('immagine.cancellata', { tipo: 'immagine', id }, 'rifiutato', { usata: dove });
    throw errore('in-uso', undefined, `Questa immagine si vede nel sito (${dove.join(', ')}): prima toglila da lì.`);
  }
  const r = await sql`DELETE FROM media WHERE id = ${id} RETURNING id`.execute(c.servizi.db);
  if (!r.rows.length) throw errore('non-trovato');
  c.servizi.admin.audit('immagine.cancellata', { tipo: 'immagine', id });
  return json({ id });
}
