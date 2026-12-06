// Aiuto per le prove con il database (npm run test:db): un database nuovo per ogni file di prova, con gli stessi ruoli
// della produzione: proprietario dello schema (migrazioni) e utente dell'app membro di tavolata_app (niente DDL).
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { creaDb } from '../../services/db/src/connessione.js';
import { migraTutto } from '../../services/db/src/migrazioni.js';

export const ADMIN = process.env.TEST_DATABASE_URL;
const PASS = 'prova-tavolata';
export const RUOLI = Object.freeze({ proprietario: 'tavolata_owner_prova', app: 'tavolata_app_login_prova' });

function urlCon(base, { utente, password, database }){
  const u = new URL(base);
  if (utente) { u.username = utente; u.password = password; }
  if (database) u.pathname = `/${database}`;
  return u.toString();
}

async function conAdmin(fn, database){
  const c = new pg.Client({ connectionString: urlCon(ADMIN, { database }) });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
}

/** Crea ruoli (se mancano) e un database vuoto. { nome, urlProprietario, urlApp, migra(), dbProprietario, dbApp, chiudi() } */
export async function databaseDiProva({ migrato = true } = {}){
  if (!ADMIN) throw new Error('manca TEST_DATABASE_URL');
  const nome = `tavolata_prova_${randomBytes(5).toString('hex')}`;
  await conAdmin(async (c) => {
    await c.query(`DO $$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${RUOLI.proprietario}') THEN CREATE ROLE ${RUOLI.proprietario} LOGIN CREATEROLE PASSWORD '${PASS}'; END IF;
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'tavolata_app') THEN CREATE ROLE tavolata_app NOLOGIN; END IF;
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${RUOLI.app}') THEN CREATE ROLE ${RUOLI.app} LOGIN PASSWORD '${PASS}' IN ROLE tavolata_app; END IF;
    END $$`);
    await c.query(`CREATE DATABASE ${nome} OWNER ${RUOLI.proprietario}`);
  });
  const urlProprietario = urlCon(ADMIN, { utente: RUOLI.proprietario, password: PASS, database: nome });
  const urlApp = urlCon(ADMIN, { utente: RUOLI.app, password: PASS, database: nome });
  const proprietario = creaDb(urlProprietario, { max: 2 });
  const app = creaDb(urlApp, { max: 4 });
  if (migrato) await migraTutto(proprietario.db);
  return {
    nome, urlProprietario, urlApp, dbProprietario: proprietario.db, dbApp: app.db, poolApp: app.pool,
    migra: () => migraTutto(proprietario.db),
    /** esegue SQL come superutente nel database di prova (per preparare casi che l'app non può creare) */
    admin: (sqlText, params) => conAdmin((c) => c.query(sqlText, params), nome),
    async chiudi(){
      await app.chiudi(); await proprietario.chiudi();
      await conAdmin((c) => c.query(`DROP DATABASE IF EXISTS ${nome} WITH (FORCE)`));
    },
  };
}

/** Codice d'errore Postgres di una promessa che deve fallire (es. '42501' permesso negato, '23514' vincolo CHECK). */
export async function codiceErrore(promessa){
  try { await promessa; } catch (e){ return e.code || e.cause?.code || e.message; }
  return null;
}
