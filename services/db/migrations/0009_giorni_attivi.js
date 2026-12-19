// Migrazione 0009 · giorni in cui un account ha usato Desco (statistiche della console, fase 2; docs/backoffice/03-statistiche.md).
// Una riga per account e per giorno (UTC) in cui ha aperto l'app con l'accesso fatto (GET /api/io). Serve a contare gli
// account attivi nel giorno, nella settimana e nel mese, e quanti tornano dopo 1, 7 e 30 giorni. Niente ora, pagina,
// dispositivo o indirizzo. Si cancella con l'account (ON DELETE CASCADE) e dopo 13 mesi (npm run db:pulizia).
// Solo account: gli ospiti come persone si contano solo con il consenso alle statistiche (scelta B2), non qui.
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE user_activity_days (
     user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     day     date NOT NULL,
     PRIMARY KEY (user_id, day)
   )`,
  `CREATE INDEX user_activity_days_day_idx ON user_activity_days (day)`,
  `COMMENT ON TABLE user_activity_days IS 'Giorni (UTC) in cui un account ha aperto Desco con l''accesso fatto. Solo per contare attivi e ritorno nella console. Si cancella dopo 13 mesi.'`,
  `GRANT SELECT, INSERT ON user_activity_days TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('DROP TABLE IF EXISTS user_activity_days').execute(db);
}
