// Migrazione 0004 · «Poi» di G14 (docs/DECISIONI.md): sfida del giorno e unione dell'ospite con l'account.
//   daily_challenges · la prima sfida del giorno di un account (una sola per giorno: chiave primaria), con l'esito e i
//                      punti, per la classifica del giorno. La scrive solo il tavolo (partite.js).
//   L'app può spostare le partite di un ospite sull'account che ha creato (POST /api/io/ospite): UPDATE su
//   match_players solo per le colonne kind, user_id e guest_id, e DELETE della riga dell'ospite.
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE daily_challenges (
     user_id    text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     day        date NOT NULL,
     game_id    text NOT NULL REFERENCES games (id),
     match_id   text REFERENCES matches (id) ON DELETE SET NULL,
     outcome    text NOT NULL CHECK (outcome IN ('vinto', 'perso', 'pari')),
     points     integer,
     created_at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, day)
   )`,
  `CREATE INDEX daily_challenges_day_idx ON daily_challenges (day)`,
  `COMMENT ON TABLE daily_challenges IS 'Sfida del giorno (G14): la prima di ogni account per giorno, ora italiana. Stesso mazzo per tutti (packages/giocatore/src/sfida.js).'`,
  `GRANT SELECT, INSERT ON daily_challenges TO ${RUOLO_APP}`,
  `GRANT UPDATE (kind, user_id, guest_id) ON match_players TO ${RUOLO_APP}`,
  `GRANT DELETE ON guest_players TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw(`REVOKE UPDATE (kind, user_id, guest_id) ON match_players FROM ${RUOLO_APP}`).execute(db);
  await sql.raw(`REVOKE DELETE ON guest_players FROM ${RUOLO_APP}`).execute(db);
  await sql`DROP TABLE IF EXISTS daily_challenges`.execute(db);
}
