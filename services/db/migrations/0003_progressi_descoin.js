// Migrazione 0003 · «Poi» di G14 (docs/DECISIONI.md): punti esperienza, Descoin, traguardi, ospiti nelle classifiche.
//
// Tutto lo scrive solo il tavolo, nella transazione della partita (services/api/src/partite.js), mai un client.
//   user_progress      · punti esperienza e saldo dei Descoin di un utente (il livello si ricava dai punti)
//   descoin_ledger     · ogni movimento di Descoin, con il motivo: il saldo è la somma; una partita non si conta due volte
//   user_achievements  · i traguardi presi
//   guest_players      · l'ospite nelle classifiche: solo un codice anonimo (impronta), il nome e l'animale scelti, quando
//                        ha giocato. Niente email, niente altro. Dopo 12 mesi senza giocare si cancella (pulizia).
//   match_players.guest_id · il posto di un ospite con il codice (per le classifiche)
// Oggi i Descoin si ricevono soltanto: acquisti, spese e negozio arriveranno con migrazioni nuove (G19,
// docs/gaming-hub/08-monetizzazione.md), non cambiando questa.
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE user_progress (
     user_id    text PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
     xp         integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
     descoin    integer NOT NULL DEFAULT 0 CHECK (descoin >= 0),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `COMMENT ON TABLE user_progress IS 'Punti esperienza e saldo dei Descoin (G14). Il livello si ricava dai punti (packages/giocatore/src/progressi.js). Scritto solo dal tavolo.'`,

  `CREATE TABLE descoin_ledger (
     id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     user_id     text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     match_id    text REFERENCES matches (id) ON DELETE SET NULL,
     reason      text NOT NULL CHECK (reason IN ('inizio', 'partita', 'vittoria', 'traguardo')),
     detail      text CHECK (detail IS NULL OR detail ~ '^[a-z0-9-]{1,40}$'),
     vs_computer boolean NOT NULL DEFAULT false,
     amount      integer NOT NULL CHECK (amount > 0),
     created_at  timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX descoin_ledger_partita_key ON descoin_ledger (user_id, match_id, reason, coalesce(detail, '')) WHERE match_id IS NOT NULL`,
  `CREATE UNIQUE INDEX descoin_ledger_inizio_key ON descoin_ledger (user_id) WHERE reason = 'inizio'`,
  `CREATE INDEX descoin_ledger_utente_idx ON descoin_ledger (user_id, created_at DESC)`,
  `COMMENT ON TABLE descoin_ledger IS 'Movimenti dei Descoin: solo entrate (inizio, partita, vittoria, traguardo). La bottega aggiungerà le uscite con un motivo suo. Mai acquisti di Descoin, mai scambi.'`,

  `CREATE TABLE user_achievements (
     user_id        text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     achievement_id text NOT NULL CHECK (achievement_id ~ '^[a-z0-9-]{1,40}$'),
     match_id       text REFERENCES matches (id) ON DELETE SET NULL,
     achieved_at    timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, achievement_id)
   )`,
  `COMMENT ON TABLE user_achievements IS 'Traguardi presi (elenco in packages/giocatore/src/progressi.js).'`,

  `CREATE TABLE guest_players (
     id           text PRIMARY KEY CHECK (id ~ '^[0-9a-f]{64}$'),
     display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 16 AND display_name !~ '[\\x01-\\x1f\\x7f<>]'),
     avatar       text CHECK (avatar IS NULL OR avatar ~ '^[a-z0-9-]{1,32}$'),
     first_seen   timestamptz NOT NULL DEFAULT now(),
     last_seen    timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX guest_players_last_seen_idx ON guest_players (last_seen)`,
  `COMMENT ON TABLE guest_players IS 'Ospiti nelle classifiche (G14): impronta di un codice anonimo del telefono, nome e animale scelti. Niente altro. Si cancellano dopo 12 mesi senza giocare (npm run db:pulizia).'`,

  `ALTER TABLE match_players ADD COLUMN guest_id text REFERENCES guest_players (id) ON DELETE SET NULL`,
  `ALTER TABLE match_players ADD CONSTRAINT match_players_ospite CHECK (guest_id IS NULL OR kind = 'ospite')`,
  `CREATE INDEX match_players_guest_idx ON match_players (guest_id) WHERE guest_id IS NOT NULL`,
  `CREATE INDEX matches_ended_idx ON matches (ended_at DESC)`,

  `GRANT SELECT, INSERT, UPDATE ON user_progress TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT ON descoin_ledger, user_achievements TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT, UPDATE ON guest_players TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  await sql`DROP INDEX IF EXISTS matches_ended_idx`.execute(db);
  await sql`ALTER TABLE match_players DROP COLUMN IF EXISTS guest_id`.execute(db);
  for (const t of ['guest_players', 'user_achievements', 'descoin_ledger', 'user_progress']) await sql.raw(`DROP TABLE IF EXISTS ${t}`).execute(db);
}
