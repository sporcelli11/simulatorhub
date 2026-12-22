// Migrazione 0016 · «Com'è andata?» a fine partita (docs/backoffice/11-opinioni.md).
// Una riga per risposta, senza chi l'ha mandata: niente account, niente ospite, niente tavolo, niente IP.
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE feedback (
     id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     vote       text NOT NULL CHECK (vote IN ('su', 'giu')),
     message    text NOT NULL DEFAULT '' CHECK (char_length(message) <= 300 AND message !~ '[<>]'),
     game_id    text CHECK (game_id IS NULL OR game_id ~ '^[a-z0-9-]{2,40}$'),
     vs_computer boolean NOT NULL DEFAULT false,
     device     text NOT NULL DEFAULT 'altro' CHECK (device ~ '^[A-Za-z ]{1,20}$'),
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX feedback_created_idx ON feedback (created_at DESC)`,
  `COMMENT ON TABLE feedback IS 'Risposte a «Com''è andata?» dopo una partita: voto, frase ripulita, gioco. Nessun dato su chi le ha mandate. 365 giorni.'`,
  `GRANT SELECT, INSERT, DELETE ON feedback TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('DROP TABLE IF EXISTS feedback').execute(db);
}
