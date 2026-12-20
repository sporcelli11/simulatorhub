// Migrazione 0013 · impostazioni del sito dalla console (backoffice, fase 6; docs/backoffice/07-impostazioni.md).
// Una riga per impostazione cambiata; una chiave che manca vale come nel codice (services/api/src/impostazioni.js).
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE app_settings (
     key        text PRIMARY KEY CHECK (key ~ '^[a-z_]{2,40}$'),
     value      jsonb NOT NULL CHECK (pg_column_size(value) <= 2048),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `COMMENT ON TABLE app_settings IS 'Impostazioni del sito cambiate dalla console (manutenzione, avviso, registrazioni). Una chiave che manca vale come nel codice.'`,
  `GRANT SELECT, INSERT, UPDATE, DELETE ON app_settings TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('DROP TABLE IF EXISTS app_settings').execute(db);
}
