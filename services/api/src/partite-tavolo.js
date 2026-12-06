// Il tavolo (Durable Object o server di sviluppo) scrive le sue partite in coda: configurazione, client Postgres,
// registro e giochi. Si carica solo quando c'è una partita da scrivere (import dinamico da durable.js).
import { statoConfig } from './config.js';
import { creaRegistro } from './registro.js';
import { creaDb } from '../../db/src/connessione.js';
import { GAMES } from '../../../games/index.js';
import { scriviPartite } from './partite.js';

/**
 * @param {object[]} coda partite di table.daScrivere
 * @param {object} env variabili e binding (nel Worker: HYPERDRIVE senza cache)
 * @returns {Promise<('fatto'|'riprova')[]>} con gli account spenti non si scrive niente e la coda si svuota
 */
export async function scriviCoda(coda, env, { runtime = 'worker', scrivi } = {}){
  const log = creaRegistro({ ...(scrivi ? { scrivi } : {}), base: { servizio: 'tavolo' } });
  const s = statoConfig(env, { runtime });
  if (!s.ok){ log.avviso('partite-in-attesa', { motivo: 'configurazione' }); return coda.map(() => 'riprova'); }
  if (!s.config.account.attivi) return coda.map(() => 'fatto');
  return scriviPartite(coda, { config: s.config, games: GAMES, log, creaDb });
}
