// Migrazioni dello schema con il Migrator di Kysely: file in services/db/migrations/ (ordine alfabetico, 0001_…),
// ognuno in una transazione, con il blocco di Kysely contro due migrazioni lanciate insieme. Solo Node.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'kysely';
import { Migrator, FileMigrationProvider } from 'kysely/migration';
import { sincronizzaGiochi } from './giochi.js';
import { sincronizzaProdotti } from './prodotti.js';

export const CARTELLA = fileURLToPath(new URL('../migrations/', import.meta.url));

export const creaMigratore = (db) => new Migrator({ db, provider: new FileMigrationProvider({ fs, path, migrationFolder: CARTELLA }) });

function esito({ error, results }){
  const passi = (results || []).map((r) => ({ nome: r.migrationName, direzione: r.direction, stato: r.status }));
  if (error) { const e = new Error(`migrazione fallita: ${error.message || error}`); e.passi = passi; e.cause = error; throw e; }
  return passi;
}

/** Porta lo schema all'ultima versione e ricopia il catalogo dei giochi e l'elenco dei prodotti. */
export async function migraTutto(db){
  const passi = esito(await creaMigratore(db).migrateToLatest());
  const giochi = await sincronizzaGiochi(db);
  const prodotti = await sincronizzaProdotti(db);
  return { passi, giochi, prodotti };
}

/** Torna indietro di una migrazione. Solo sviluppo e prove: il chiamante controlla l'ambiente. */
export async function indietroDiUna(db){ return esito(await creaMigratore(db).migrateDown()); }

/** Elenco delle migrazioni: nome, eseguita sì/no, quando. */
export async function statoMigrazioni(db){
  const lista = await creaMigratore(db).getMigrations();
  return lista.map((m) => ({ nome: m.name, eseguita: !!m.executedAt, quando: m.executedAt || null }));
}

/** Versione del server Postgres (numero, es. 160004): lo schema chiede almeno la 16. */
export async function versioneServer(db){
  const { rows } = await sql`SELECT current_setting('server_version_num')::int AS v`.execute(db);
  return rows[0].v;
}
