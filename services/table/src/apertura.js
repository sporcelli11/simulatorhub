// Apertura di un tavolo (G26, docs/piattaforma/10-account-e-tavoli.md §3): che cosa decide POST /api/tavoli. La stessa
// logica nel Worker (services/signal/src/worker.js) e nel server di sviluppo (dev-server.js). Senza import: il Worker
// la usa anche per gli ospiti, che non caricano l'API.
//
// Corpo facoltativo { modo: 'amici' | 'computer' } (vuoto, come mandano le pagine di prima: 'amici').
// - apertura 'liberi' (oggi): come prima; se c'è un account confermato con i consensi è il proprietario.
// - apertura 'account': 'amici' chiede un account (401 serve-account); 'computer' da ospite apre un tavolo da solo.

export const MODI_TAVOLO = Object.freeze(['amici', 'computer']);
export const CORPO_TAVOLO_MAX = 1024;
/** POST /api/tavoli/CODICE/uscita: { key, quando } (table.js, uscita). */
export const CORPO_USCITA_MAX = 512;

/** Il modo dal corpo della richiesta. → { modo } oppure { status, error } */
export function leggiModo(testo){
  if (testo == null || !String(testo).trim()) return { modo: 'amici' };
  if (String(testo).length > CORPO_TAVOLO_MAX) return { status: 413, error: 'troppo-grande' };
  let corpo; try { corpo = JSON.parse(testo); } catch { return { status: 400, error: 'json' }; }
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) return { status: 400, error: 'json' };
  const modo = corpo.modo ?? 'amici';
  // campagna: il testo breve delle statistiche (s=…&m=…&c=…), lo pulisce chi lo usa (services/api/src/statistiche.js)
  // primo: il primo tavolo aperto da quella pagina (per contare la prima partita di ogni visita)
  const campagna = typeof corpo.campagna === 'string' ? corpo.campagna.slice(0, 300) : '';
  // prova: un tavolo nostro o di un browser automatico, fuori dalle statistiche; visita: il primo tavolo di una visita
  // contata dalla Sala (apps/hub/src/presenza.js)
  return MODI_TAVOLO.includes(modo) ? { modo, campagna, primo: corpo.primo === true, ...(corpo.prova === true ? { prova: true } : {}), ...(corpo.visita === true ? { visita: true } : {}) } : { status: 400, error: 'modo' };
}

/**
 * Che tavolo nasce. utente: l'id dell'account confermato con i consensi di oggi, letto dal server, oppure null.
 * → { proprietario, solo } oppure { status: 401, error: 'serve-account' }
 */
export function decidiTavolo({ apertura, modo, utente }){
  if (apertura === 'account' && modo === 'amici' && !utente) return { status: 401, error: 'serve-account' };
  return { proprietario: utente || null, solo: apertura === 'account' && !utente };
}
