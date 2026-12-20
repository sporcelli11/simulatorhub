// Migrazione 0011 · account sospesi dalla console (backoffice, fase 4; docs/backoffice/05-utenti.md).
// Un account sospeso non può entrare: le sue sessioni si chiudono subito e l'accesso nuovo si rifiuta (auth.js, aggancio
// della sessione). I dati restano come sono: la sospensione si toglie con «Riattiva».
//   suspended_at     quando è stato sospeso (vuoto = attivo)
//   suspended_reason perché, in breve, scritto dall'amministratore (al massimo 200 caratteri; non si mostra al giocatore)
import { sql } from 'kysely';

const su = [
  `ALTER TABLE users
     ADD COLUMN suspended_at timestamptz,
     ADD COLUMN suspended_reason text CHECK (suspended_reason IS NULL OR (char_length(suspended_reason) BETWEEN 1 AND 200 AND suspended_reason !~ '[\\x01-\\x1f\\x7f<>]'))`,
  `CREATE INDEX users_suspended_idx ON users (suspended_at) WHERE suspended_at IS NOT NULL`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql.raw('ALTER TABLE users DROP COLUMN IF EXISTS suspended_reason, DROP COLUMN IF EXISTS suspended_at').execute(db);
}
