// Chi apre il WebSocket di un tavolo: l'utente della sessione (cookie), letto dal server all'apertura. Il Worker
// toglie SEMPRE dalla richiesta del browser le intestazioni del server (INTESTAZIONI_DEL_SERVER) e le rimette solo
// con quello che legge qui: l'id dell'utente e l'impronta (SHA-256) dell'id della sessione, mai il token. Il client non
// può dire chi è. A fine partita la scrittura conta il posto per l'utente solo se quella sessione è ancora aperta
// (services/api/src/partite.js): uscita, cancellazione, nuova password con il codice chiudono anche i tavoli aperti.
// Ogni account entrato, anche con l'email ancora da confermare (G27: dopo la registrazione si gioca subito; le partite
// contano nelle statistiche solo da confermati, partite.js); senza account, con gli account spenti o con qualunque
// errore si gioca come ospite (il gioco non si ferma mai per gli account).
// Per APRIRE un tavolo con gli amici (G26, POST /api/tavoli con TAVOLI_APERTURA=account) servono anche i consensi di
// oggi e la data di nascita (opzione consensi): chi deve ancora accettare informativa e termini, o completare i dati
// (account preso in possesso), non apre tavoli.
import { statoConfig } from './config.js';
import { creaRegistro } from './registro.js';
import { creaServizi } from './servizi.js';
import { consensiMancanti } from './consensi.js';
import { sql } from 'kysely';
import { INTESTAZIONE_UTENTE, INTESTAZIONE_SESSIONE, INTESTAZIONI_DEL_SERVER } from '../../table/src/durable.js';

export { INTESTAZIONE_UTENTE, INTESTAZIONE_SESSIONE, INTESTAZIONI_DEL_SERVER };
const ID_UTENTE = /^[A-Za-z0-9_-]{8,64}$/;

/** Impronta dell'id di una sessione: 64 cifre esadecimali dello SHA-256 (la stessa che calcola Postgres in partite.js). */
export async function improntaSessione(id){
  const h = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(id)));
  return Array.from(new Uint8Array(h), (x) => x.toString(16).padStart(2, '0')).join('');
}

/** C'è un cookie di sessione? (Se no, non si apre nemmeno il database.) */
export const haCookieDiSessione = (headers) => /(?:^|;\s*)(?:__Secure-)?tavolata\.session_token=/.test(headers.get('cookie') || '');

/**
 * @param {Request} request la richiesta di apertura del WebSocket
 * @param {{ runtime?: string, consensi?: boolean }} [opzioni] consensi: chiede anche i consensi di oggi (apertura di un tavolo)
 * @returns {Promise<{ id: string, sessione: string }|null>} utente entrato e impronta della sessione, oppure null (ospite)
 */
export async function utenteDelTavolo(request, env, { runtime = 'worker', scrivi, fetch, consensi = false } = {}){
  if (!haCookieDiSessione(request.headers)) return null;
  const s = statoConfig(env, { runtime });
  if (!s.ok || !s.config.account.attivi) return null;
  const log = creaRegistro({ ...(scrivi ? { scrivi } : {}), base: { servizio: 'tavolo' } });
  let servizi;
  try {
    servizi = await creaServizi({ ...(fetch ? { fetch } : {}) })({ config: s.config, env, request, log, ctx: {}, ip: null });
    const x = await servizi.sessione();
    if (!x?.utente?.id || !ID_UTENTE.test(x.utente.id) || !x.sessione?.id) return null;
    if (consensi){
      const r = await sql`SELECT kind, version, accepted_at, withdrawn_at FROM consents WHERE user_id = ${x.utente.id}`.execute(servizi.db);
      if (consensiMancanti(r.rows).length) return null;
      const d = await sql`SELECT birth_date FROM users WHERE id = ${x.utente.id}`.execute(servizi.db);
      if (!d.rows[0]?.birth_date) return null;
    }
    return { id: x.utente.id, sessione: await improntaSessione(x.sessione.id) };
  } catch (e){
    log.avviso('sessione-tavolo-non-letta', { nome: e?.name });
    return null;
  } finally { await servizi?.chiudi().catch(() => {}); }
}

/** La richiesta da passare al Durable Object: senza le intestazioni del client, con quelle lette dal server. */
export async function richiestaPerIlTavolo(request, env, opzioni){
  const headers = new Headers(request.headers);
  for (const h of INTESTAZIONI_DEL_SERVER) headers.delete(h);
  const chi = await utenteDelTavolo(request, env, opzioni);
  if (chi){ headers.set(INTESTAZIONE_UTENTE, chi.id); headers.set(INTESTAZIONE_SESSIONE, chi.sessione); }
  return new Request(request, { headers });
}
