// Migrazione 0002 · registro delle cancellazioni (docs/piattaforma/04-modello-dati.md, 07-dati-personali.md).
//
// Quando un utente cancella l'account resta solo un'impronta con chiave del suo id e la data: niente email, niente nome
// utente. Serve a una cosa sola: se un giorno si ripristina un backup, gli account cancellati dopo quel backup si
// cancellano di nuovo (tools/db/ripristina.sh), perché un dato cancellato può restare in un backup finché scade, ma
// non deve tornare in uso. La chiave (CANCELLAZIONI_CHIAVE) è un segreto del Worker, non sta nel database né nei backup.
// key_id è il contrassegno della chiave usata (non la chiave): il ripristino rifiuta una chiave sbagliata invece di
// non trovare niente in silenzio. Si tiene 35 giorni (i backup durano 30), poi la pulizia di ogni giorno lo cancella.
// L'app può solo aggiungere righe: non le legge, non le cambia, non le cancella.
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE deletion_log (
     user_hmac  text PRIMARY KEY CHECK (user_hmac ~ '^[0-9a-f]{64}$'),
     key_id     text NOT NULL CHECK (key_id ~ '^[0-9a-f]{16}$'),
     deleted_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX deletion_log_deleted_idx ON deletion_log (deleted_at)`,
  `COMMENT ON TABLE deletion_log IS 'Account cancellati su richiesta: impronta HMAC-SHA-256 dell''id con una chiave che non sta nel database, contrassegno della chiave, data. Dopo un ripristino da backup questi account si cancellano di nuovo. Si tiene 35 giorni (npm run db:pulizia).'`,
  `GRANT INSERT ON deletion_log TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql`DROP TABLE IF EXISTS deletion_log`.execute(db);
}
