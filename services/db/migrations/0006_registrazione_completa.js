// Migrazione 0006 · registrazione come nelle piattaforme comuni (G27, docs/DECISIONI.md, 18/12/2026).
//   users     · cognome, data di nascita, nazionalità (codice ISO del Paese), città. Facoltativi nel database: gli account
//               di prima non li hanno e li completano dal profilo; il server li chiede a ogni registrazione nuova
//               (services/api/src/rotte-auth.js). name resta il nome di battesimo.
//   consents  · il tipo «marketing»: il sì facoltativo alle email con le novità, separato dagli altri. Si ritira dal
//               profilo (withdrawn_at).
// Niente privilegi nuovi: tavolata_app ha già SELECT, INSERT, UPDATE, DELETE su users e consents (0001).
import { sql } from 'kysely';

const su = [
  `ALTER TABLE users
     ADD COLUMN last_name   text CHECK (last_name IS NULL OR (char_length(last_name) BETWEEN 1 AND 50 AND last_name !~ '[\\x01-\\x1f\\x7f<>]')),
     ADD COLUMN birth_date  date CHECK (birth_date IS NULL OR birth_date >= DATE '1900-01-01'),
     ADD COLUMN nationality text CHECK (nationality IS NULL OR nationality ~ '^[A-Z]{2}$'),
     ADD COLUMN city        text CHECK (city IS NULL OR (char_length(city) BETWEEN 1 AND 80 AND city !~ '[\\x01-\\x1f\\x7f<>]'))`,
  `COMMENT ON COLUMN users.name IS 'Nome di battesimo.'`,
  `COMMENT ON COLUMN users.last_name IS 'Cognome.'`,
  `COMMENT ON COLUMN users.birth_date IS 'Data di nascita: serve a controllare i 14 anni. Mai mostrata ad altri.'`,
  `COMMENT ON COLUMN users.nationality IS 'Nazionalità, codice ISO 3166-1 alfa-2 (packages/giocatore/src/anagrafica.js).'`,
  `COMMENT ON COLUMN users.city IS 'Città di residenza, come la scrive chi si registra.'`,
  `ALTER TABLE consents DROP CONSTRAINT consents_kind_check`,
  `ALTER TABLE consents ADD CONSTRAINT consents_kind_check CHECK (kind IN ('privacy', 'termini', 'eta_minima', 'marketing'))`,
  `COMMENT ON TABLE consents IS 'Informativa letta e termini accettati (obbligatori), email con le novità (facoltativo, si ritira), con la versione del testo. eta_minima: la vecchia dichiarazione dei 14 anni, prima della data di nascita.'`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql`DELETE FROM consents WHERE kind = 'marketing'`.execute(db);
  await sql.raw(`ALTER TABLE consents DROP CONSTRAINT consents_kind_check`).execute(db);
  await sql.raw(`ALTER TABLE consents ADD CONSTRAINT consents_kind_check CHECK (kind IN ('privacy', 'termini', 'eta_minima'))`).execute(db);
  await sql.raw(`ALTER TABLE users DROP COLUMN last_name, DROP COLUMN birth_date, DROP COLUMN nationality, DROP COLUMN city`).execute(db);
}
