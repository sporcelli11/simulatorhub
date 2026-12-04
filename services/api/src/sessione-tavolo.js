// Chi apre il WebSocket di un tavolo: l'utente della sessione (cookie), letto dal server all'apertura. Il Worker
// toglie SEMPRE dalla richiesta del browser l'intestazione INTESTAZIONE_UTENTE e la rimette solo con l'id letto qui:
// il client non può dire chi è. Solo gli account confermati (email verificata); senza account, con gli account
// spenti o con qualunque errore si gioca come ospite (il gioco non si ferma mai per gli account).
import { statoConfig } from './config.js';
import { creaRegistro } from './registro.js';
import { creaServizi } from './servizi.js';
import { INTESTAZIONE_UTENTE } from '../../table/src/durable.js';

export { INTESTAZIONE_UTENTE };
const ID_UTENTE = /^[A-Za-z0-9_-]{8,64}$/;

/** C'è un cookie di sessione? (Se no, non si apre nemmeno il database.) */
export const haCookieDiSessione = (headers) => /(?:^|;\s*)(?:__Secure-)?tavolata\.session_token=/.test(headers.get('cookie') || '');

/**
 * @param {Request} request la richiesta di apertura del WebSocket
 * @returns {Promise<string|null>} id dell'utente confermato, oppure null (ospite)
 */
export async function utenteDelTavolo(request, env, { runtime = 'worker', scrivi, fetch } = {}){
  if (!haCookieDiSessione(request.headers)) return null;
  const s = statoConfig(env, { runtime });
  if (!s.ok || !s.config.account.attivi) return null;
  const log = creaRegistro({ ...(scrivi ? { scrivi } : {}), base: { servizio: 'tavolo' } });
  let servizi;
  try {
    servizi = await creaServizi({ ...(fetch ? { fetch } : {}) })({ config: s.config, env, request, log, ctx: {}, ip: null });
    const x = await servizi.sessione();
    return x?.utente?.emailVerified && ID_UTENTE.test(x.utente.id) ? x.utente.id : null;
  } catch (e){
    log.avviso('sessione-tavolo-non-letta', { nome: e?.name });
    return null;
  } finally { await servizi?.chiudi().catch(() => {}); }
}

/** La richiesta da passare al Durable Object: senza l'intestazione del client, con quella letta dal server. */
export async function richiestaPerIlTavolo(request, env, opzioni){
  const headers = new Headers(request.headers);
  headers.delete(INTESTAZIONE_UTENTE);
  const utente = await utenteDelTavolo(request, env, opzioni);
  if (utente) headers.set(INTESTAZIONE_UTENTE, utente);
  return new Request(request, { headers });
}
