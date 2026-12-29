// Desco · l'indirizzo del sito da dare agli altri: i QR (TV, Invita, lega, abbinamento della TV), i link d'invito e le
// frasi «apri …». Il dominio pubblico è https://desco.games (richiesta di Sergio del 18/12/2026: il QR della TV portava
// ancora al vecchio indirizzo). Di solito la pagina è già sul dominio: il Worker rimanda lì le pagine chieste sul vecchio
// indirizzo *.workers.dev della produzione (services/signal/src/worker.js, versoIlDominio). Restano sul vecchio
// indirizzo il ricevitore Cast, finché nella console di Google Cast c'è quello (docs/lancio/piano-di-lancio.md §3), e
// le pagine aperte dal service worker senza passare dal server: qui QR e frasi dicono comunque desco.games.
// Lo staging, le anteprime e il computer di sviluppo restano come sono: lì il QR porta allo stesso server della pagina.
// I WebSocket invece restano sempre sull'origine della pagina (net.js, abbina.js): il Worker accetta solo quella.
// Il vecchio indirizzo si riconosce dal nome del Worker di produzione («simulatorhub.<conto>.workers.dev»), senza
// scrivere il nome del conto nella pagina: lo staging è «simulatorhub-staging.…», le anteprime «<versione>-simulatorhub.…».

import { rottaDaPercorso, CASA } from '../../../games/indirizzi.js';

export const SITO_PUBBLICO = 'https://desco.games';

/** L'host è il vecchio indirizzo della produzione? */
export const vecchioIndirizzo = (host) => /^simulatorhub\.[a-z0-9-]+\.workers\.dev$/i.test(String(host || ''));

/** L'origine da dare agli altri: desco.games sul vecchio indirizzo della produzione, altrimenti quella della pagina. */
export const origineSito = (loc = globalThis.location) => (vecchioIndirizzo(loc?.host) ? SITO_PUBBLICO : String(loc?.origin || ''));

/** Il nome del sito da scrivere nelle frasi («apri desco.games»). */
export const hostSito = (loc = globalThis.location) => (vecchioIndirizzo(loc?.host) ? new URL(SITO_PUBBLICO).host : String(loc?.host || ''));

/** L'indirizzo di una rotta dell'app da dare agli altri: hash è «#/t/CODICE», «#/lega/CODICE»… Dalla pagina di un gioco
 *  (/tombola) l'invito parte dalla radice: chi lo apre va al tavolo, non alla pagina della Tombola. */
export const indirizzoSito = (hash, loc = globalThis.location) => `${origineSito(loc)}${rottaDaPercorso(loc?.pathname) ? CASA : loc?.pathname || CASA}${hash}`;
