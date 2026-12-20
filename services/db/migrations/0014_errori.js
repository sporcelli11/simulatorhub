// Migrazione 0014 · errori del sito per la console (backoffice, fase 7; docs/backoffice/08-errori.md).
// Un errore uguale (stessa impronta: tipo, messaggio ripulito, punto) è una riga sola con il conto delle volte.
// Niente dati personali: niente indirizzi, niente codici di account o di ospiti; il testo si ripulisce da email e
// numeri lunghi prima di arrivare qui (services/api/src/errori.js). Si tiene 90 giorni dall'ultima volta.
//   kind  server (errore interno dell'API) · browser (errore di una pagina) · lento (richiesta all'API sopra 3 secondi)
//   state aperto · visto · risolto (se torna dopo «risolto» si riapre)
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE app_errors (
     id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     fingerprint text NOT NULL UNIQUE CHECK (fingerprint ~ '^[0-9a-f]{32}$'),
     kind        text NOT NULL CHECK (kind IN ('server', 'browser', 'lento')),
     message     text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 300),
     place       text NOT NULL DEFAULT '' CHECK (char_length(place) <= 200),
     detail      jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(detail) = 'object' AND pg_column_size(detail) <= 2048),
     count       integer NOT NULL DEFAULT 1 CHECK (count >= 1),
     first_seen  timestamptz NOT NULL DEFAULT now(),
     last_seen   timestamptz NOT NULL DEFAULT now(),
     state       text NOT NULL DEFAULT 'aperto' CHECK (state IN ('aperto', 'visto', 'risolto'))
   )`,
  `CREATE INDEX app_errors_last_idx ON app_errors (last_seen DESC)`,
  `COMMENT ON TABLE app_errors IS 'Errori del sito raggruppati (server, pagine, richieste lente): messaggio ripulito, punto, conto, prima e ultima volta, stato. Niente dati personali. 90 giorni.'`,
  `GRANT SELECT, INSERT, UPDATE, DELETE ON app_errors TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('DROP TABLE IF EXISTS app_errors').execute(db);
}
