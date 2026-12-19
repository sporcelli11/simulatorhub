// Migrazione 0007 · il sesso nella registrazione (richiesta di Sergio del 19/12/2026).
//   users · sex: «maschio», «femmina» o «non_dichiarato» (packages/giocatore/src/anagrafica.js, SESSI). Facoltativo nel
//           database: gli account di prima lo completano dal profilo; il server lo chiede a ogni registrazione nuova.
//           Serve solo per i numeri complessivi di chi gioca, mai mostrato ad altri.
// Niente privilegi nuovi: tavolata_app ha già SELECT, INSERT, UPDATE, DELETE su users (0001).
import { sql } from 'kysely';

const su = [
  `ALTER TABLE users ADD COLUMN sex text CHECK (sex IS NULL OR sex IN ('maschio', 'femmina', 'non_dichiarato'))`,
  `COMMENT ON COLUMN users.sex IS 'Sesso: maschio, femmina o non_dichiarato. Solo per numeri complessivi, mai mostrato ad altri.'`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw(`ALTER TABLE users DROP COLUMN sex`).execute(db);
}
