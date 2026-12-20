// Errori del sito per la console (backoffice, fase 7; migrazione 0014, docs/backoffice/08-errori.md).
// Si scrivono raggruppati per impronta, con il conto delle volte. Prima di tutto si ripulisce il testo: niente email,
// niente numeri lunghi, niente indirizzi con parametri, niente codici di tavolo o di account. Mai un errore che ferma
// la richiesta: se il database non risponde, l'errore resta solo nel registro di Cloudflare.
import { z } from 'zod';
import { statoConfig } from './config.js';
import { PUBBLICO } from './permessi.js';
import { creaDb } from '../../db/src/connessione.js';

/** Testo senza dati che potrebbero essere personali o identificare qualcuno. */
export function ripulisci(t, max = 300){
  return String(t ?? '')
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/https?:\/\/[^\s'"]+/g, (u) => { try { const x = new URL(u); return `${x.origin}${x.pathname}`; } catch { return '[indirizzo]'; } })
    .replace(/[^\s@'"<>]+@[^\s@'"<>]+\.[a-z]{2,}/gi, '[email]')
    .replace(/\b[A-Za-z0-9_-]{20,}\b/g, '[codice]')
    .replace(/\b\d{5,}\b/g, '[numero]')
    .replace(/\b[A-Z]{5}\b/g, (x) => (/^[A-Z]{5}$/.test(x) ? '[tavolo]' : x))
    .replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Il percorso di una richiesta senza codici: /api/admin/utenti/abc123… → /api/admin/utenti/:id */
export const percorsoSenzaCodici = (p) => String(p || '').split('/').map((x) => (/^[A-Z]{4,6}$/.test(x) || /^[A-Za-z0-9_-]{12,}$/.test(x) || /^\d+$/.test(x) ? ':id' : x)).join('/').slice(0, 200);

async function impronta(testo){
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo));
  return [...new Uint8Array(h)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Una voce: { tipo: 'server'|'browser'|'lento', messaggio, dove, dettaglio }. → la voce pulita (o null) */
export async function voceErrore({ tipo, messaggio, dove = '', dettaglio = {} }){
  if (!['server', 'browser', 'lento'].includes(tipo)) return null;
  const m = ripulisci(messaggio), d = ripulisci(dove, 200);
  if (!m) return null;
  const det = Object.fromEntries(Object.entries(dettaglio || {}).filter(([, v]) => v != null && v !== '').slice(0, 8)
    .map(([k, v]) => [String(k).slice(0, 30), typeof v === 'number' ? v : ripulisci(v, 120)]));
  return { kind: tipo, message: m, place: d, detail: det, fingerprint: await impronta(`${tipo}|${m}|${d}`) };
}

/** Scrive (o conta) un errore con un collegamento suo. → true se scritto */
export async function segnaErrore(env, voce, { runtime } = {}){
  try {
    const v = await voceErrore(voce);
    if (!v) return false;
    const s = runtime ? statoConfig(env, { runtime }) : statoConfig(env);
    if (!s.ok || !s.config.account.attivi) return false;
    const { db, chiudi } = creaDb(s.config.db.connectionString, { max: 1 });
    try { await scriviErrore(db, v); return true; }
    finally { await chiudi(); }
  } catch { return false; }
}

/** Con un collegamento già aperto (API). */
export async function scriviErrore(db, v){
  await db.insertInto('app_errors').values({ ...v, detail: JSON.stringify(v.detail) })
    .onConflict((oc) => oc.column('fingerprint').doUpdateSet((eb) => ({
      count: eb('app_errors.count', '+', 1), last_seen: new Date(), detail: eb.ref('excluded.detail'),
      // tornato dopo «risolto»: si riapre
      state: eb.case().when('app_errors.state', '=', 'risolto').then('aperto').else(eb.ref('app_errors.state')).end(),
    }))).execute();
}

// ---- POST /api/errori: gli errori delle pagine (apps/hub/src/errori-pagina.js) ----

const ERRORE_PAGINA = z.object({
  messaggio: z.string().min(1).max(600),
  dove: z.string().max(300).optional(),
  pagina: z.string().max(100).optional(),
  tipo: z.enum(['errore', 'promessa']).optional(),
}).strict();

export const famiglia = (ua) => (/CrKey|Chromecast/i.test(ua) ? 'Chromecast' : /Web0S|Tizen|SmartTV|BRAVIA|AFT/i.test(ua) ? 'TV' : /iPhone|iPad/i.test(ua) ? 'Safari iOS'
  : /Firefox\//.test(ua) ? 'Firefox' : /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'altro');

async function errorePagina(c){
  const v = await voceErrore({ tipo: 'browser', messaggio: c.corpo.messaggio, dove: c.corpo.dove || '',
    dettaglio: { pagina: percorsoSenzaCodici(c.corpo.pagina || ''), browser: famiglia(c.request.headers.get('user-agent') || ''), modo: c.corpo.tipo || 'errore' } });
  if (v) await scriviErrore(c.servizi.db, v);
  return new Response(null, { status: 204 });
}

export const ROTTE_ERRORI = Object.freeze([
  { metodo: 'POST', percorso: '/api/errori', permesso: PUBBLICO, limite: 'api', account: true, corpo: ERRORE_PAGINA, gestore: errorePagina },
]);
