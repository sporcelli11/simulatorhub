// Migrazione 0012 · registro dei tavoli per la console (backoffice, fase 5; docs/backoffice/06-tavoli.md).
// Il tavolo (Durable Object) scrive qui un riassunto quando cambia qualcosa che conta (fase, gioco, quante persone,
// computer e TV, partite finite) e quando finisce. Niente nomi, niente codici dei giocatori, niente carte: solo numeri
// (G28: gli ospiti non si tracciano). Le righe si tengono 30 giorni (npm run db:pulizia).
//   id         codice del tavolo + quando è nato (lo stesso codice può tornare dopo che il tavolo è scaduto)
//   phase      salotto · partita · fine (come in services/table/src/table.js)
//   end_reason scaduto (nessuno per un po') · chiuso (dalla console)
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE table_sessions (
     id         text PRIMARY KEY CHECK (id ~ '^[A-Z]{5}-[0-9a-z]{1,12}$'),
     code       text NOT NULL CHECK (code ~ '^[A-Z]{5}$'),
     game_id    text CHECK (game_id IS NULL OR game_id ~ '^[a-z0-9-]{2,40}$'),
     phase      text NOT NULL CHECK (phase ~ '^[a-z]{2,20}$'),
     people     smallint NOT NULL DEFAULT 0 CHECK (people BETWEEN 0 AND 100),
     bots       smallint NOT NULL DEFAULT 0 CHECK (bots BETWEEN 0 AND 100),
     tvs        smallint NOT NULL DEFAULT 0 CHECK (tvs BETWEEN 0 AND 100),
     played     integer NOT NULL DEFAULT 0 CHECK (played >= 0),
     solo       boolean NOT NULL DEFAULT false,
     created_at timestamptz NOT NULL,
     updated_at timestamptz NOT NULL DEFAULT now(),
     ended_at   timestamptz,
     end_reason text CHECK (end_reason IS NULL OR end_reason IN ('scaduto', 'chiuso'))
   )`,
  `CREATE INDEX table_sessions_aperti_idx ON table_sessions (updated_at DESC) WHERE ended_at IS NULL`,
  `CREATE INDEX table_sessions_created_idx ON table_sessions (created_at DESC)`,
  `COMMENT ON TABLE table_sessions IS 'Tavoli per la console: fase, gioco, quanti (persone, computer, TV), partite finite, quando è finito e perché. Nessun nome né codice dei giocatori. 30 giorni.'`,
  `GRANT SELECT, INSERT, UPDATE, DELETE ON table_sessions TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('DROP TABLE IF EXISTS table_sessions').execute(db);
}
