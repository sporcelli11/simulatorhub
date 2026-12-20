// Catalogo dei giochi con i cambi della console (backoffice, fase 3; docs/backoffice/04-giochi.md).
// GET /api/catalogo (pubblica): solo ciò che l'amministratore ha cambiato in game_settings, che l'hub applica sopra
// games/catalog.js (applicaImpostazioni). Senza account accesi o senza database risponde 503 e l'hub usa il codice.
// giochiInPausa: per il tavolo (Durable Object), che rifiuta partite nuove di un gioco in pausa.
import { sql } from 'kysely';
import { json } from './http.js';
import { PUBBLICO } from './permessi.js';
import { leggiImpostazioni, pubbliche } from './impostazioni.js';

/** Le righe di game_settings in forma per l'hub: { id: { stato, nome?, frase?, ordine?, etichetta? } } */
export async function cambiDelCatalogo(db){
  const righe = (await sql`SELECT game_id, state, name, tagline, sort_order, badge FROM game_settings ORDER BY game_id`.execute(db)).rows;
  const out = {};
  for (const r of righe){
    const x = { stato: r.state };
    if (r.name) x.nome = r.name;
    if (r.tagline) x.frase = r.tagline;
    if (r.sort_order != null) x.ordine = r.sort_order;
    if (r.badge) x.etichetta = r.badge;
    out[r.game_id] = x;
  }
  return out;
}

async function catalogo(c){
  const [giochi, impostazioni] = await Promise.all([cambiDelCatalogo(c.servizi.db), leggiImpostazioni(c.servizi.db)]);
  // un minuto nella cache del browser e di Cloudflare: un cambio della console arriva entro un minuto.
  // sito: manutenzione e avviso in alto (impostazioni della console, fase 6)
  return json({ giochi, sito: pubbliche(impostazioni) }, 200, { 'cache-control': 'public, max-age=60' });
}

export const ROTTE_CATALOGO = Object.freeze([
  { metodo: 'GET', percorso: '/api/catalogo', permesso: PUBBLICO, account: true, limite: 'api', gestore: catalogo },
]);

// ---- per il tavolo ----
const MEMORIA_MS = 60_000;
let inMemoria = { fino: 0, giochi: new Set() };

/**
 * I giochi in pausa, letti al massimo una volta al minuto. Senza database o con gli account spenti: nessuno.
 * Un errore del database non ferma il tavolo: si tiene l'ultimo elenco letto.
 */
export async function giochiInPausa(env, { runtime = 'worker', ora = Date.now() } = {}){
  if (inMemoria.fino > ora) return inMemoria.giochi;
  const { statoConfig } = await import('./config.js');
  const s = statoConfig(env, { runtime });
  if (!s.ok || !s.config.account.attivi){ inMemoria = { fino: ora + MEMORIA_MS, giochi: new Set() }; return inMemoria.giochi; }
  const { creaDb } = await import('../../db/src/connessione.js');
  const { db, chiudi } = creaDb(s.config.db.connectionString, { max: 1 });
  try {
    const r = await sql`SELECT game_id FROM game_settings WHERE state = 'pausa'`.execute(db);
    inMemoria = { fino: ora + MEMORIA_MS, giochi: new Set(r.rows.map((x) => x.game_id)) };
  } catch {
    inMemoria = { fino: ora + 10_000, giochi: inMemoria.giochi };
  } finally { await chiudi?.(); }
  return inMemoria.giochi;
}
/** Per le prove: dimentica l'elenco letto. */
export const dimenticaPausa = () => { inMemoria = { fino: 0, giochi: new Set() }; };
