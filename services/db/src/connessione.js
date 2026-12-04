// Collegamento a PostgreSQL con Kysely e node-postgres (pg): lo stesso codice nel Worker (con nodejs_compat, via
// Hyperdrive) e in Node (migrazioni, prove, server di sviluppo).
//
// Nel Worker un collegamento TCP non si può usare in due richieste diverse: si crea un pool piccolo per richiesta
// (Hyperdrive tiene già i collegamenti veri verso il database) e lo si chiude alla fine con ctx.waitUntil(chiudi()).
// In Node il pool vive quanto il processo.
import pg from 'pg';
import { Kysely, PostgresDialect } from 'kysely';

// Le date tornano come oggetti Date (timestamptz), i bigint come stringhe: niente perdita di precisione nascosta.
/**
 * @param {string} connectionString postgres://…
 * @param {{ max?: number, applicationName?: string | null }} [opzioni]
 * @returns {{ db: Kysely<any>, pool: pg.Pool, chiudi: () => Promise<void> }}
 */
export function creaDb(connectionString, { max = 5, applicationName = null } = {}){
  // niente parametri d'avvio in più per Hyperdrive (application_name solo in Node); il tempo massimo di una query è
  // controllato dal client (query_timeout), non dal server
  const pool = new pg.Pool({ connectionString, max, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000, query_timeout: 15_000,
    ...(applicationName ? { application_name: applicationName } : {}) });
  pool.on('error', () => { /* collegamento caduto mentre era fermo nel pool: si riapre alla prossima richiesta */ });
  const db = new Kysely({ dialect: new PostgresDialect({ pool }) });
  let chiuso = false;
  return { db, pool, chiudi: async () => { if (chiuso) return; chiuso = true; await db.destroy(); } };
}
