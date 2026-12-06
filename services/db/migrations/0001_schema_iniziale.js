// Migrazione 0001 · schema iniziale della piattaforma online (docs/piattaforma/04-modello-dati.md).
//
// Regole di tutte le migrazioni:
// - si lanciano dal terminale o dalla CI con il ruolo PROPRIETARIO (MIGRATION_DATABASE_URL), mai dal Worker;
// - ogni tabella nuova dà al ruolo dell'app (tavolata_app) solo i privilegi che servono, uno per uno: una prova
//   (test/db) controlla che nessuna tabella resti senza e che l'app non possa fare DDL;
// - compatibili all'indietro: il codice in produzione deve funzionare prima e dopo (colonne nuove facoltative o con
//   un valore predefinito, niente rinomine in un passo solo);
// - `down` serve solo in sviluppo (npm run db:indietro rifiuta staging e produzione).
//
// Nomi: tabelle e colonne in inglese, minuscole con trattino basso (standard di Postgres, nessuna virgoletta); il
// significato in italiano è nei commenti del database (COMMENT ON) e nel documento del modello dati.
// Le prime quattro tabelle sono quelle di Better Auth (user, session, account, verification) con nomi nostri: la
// corrispondenza dei campi è in services/api/src/auth.js (SCHEMA_AUTH).
import { sql } from 'kysely';

export const RUOLO_APP = 'tavolata_app';

const istruzioni = [
  // il ruolo dell'app: senza accesso diretto (NOLOGIN); l'utente con cui si collega l'app (Hyperdrive) ne è membro
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${RUOLO_APP}') THEN CREATE ROLE ${RUOLO_APP} NOLOGIN; END IF;
   END $$`,
  // nessuno crea oggetti nello schema public tranne il proprietario (già così da Postgres 15)
  `REVOKE CREATE ON SCHEMA public FROM PUBLIC`,
  `GRANT USAGE ON SCHEMA public TO ${RUOLO_APP}`,

  // ── Better Auth ────────────────────────────────────────────────────────────────────────────────────────────
  `CREATE TABLE users (
     id               text PRIMARY KEY CHECK (char_length(id) BETWEEN 8 AND 64),
     name             text NOT NULL CHECK (char_length(name) <= 64),
     email            text NOT NULL CHECK (email = lower(email) AND char_length(email) BETWEEN 3 AND 254 AND position('@' in email) > 1),
     email_verified   boolean NOT NULL DEFAULT false,
     image            text CHECK (image IS NULL OR char_length(image) <= 2048),
     username         text CHECK (username IS NULL OR username ~ '^[a-z0-9_.]{3,20}$'),
     display_username text CHECK (display_username IS NULL OR char_length(display_username) <= 20),
     created_at       timestamptz NOT NULL DEFAULT now(),
     updated_at       timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX users_email_key ON users (email)`,
  `CREATE UNIQUE INDEX users_username_key ON users (username) WHERE username IS NOT NULL`,
  `COMMENT ON TABLE users IS 'Utenti registrati (Better Auth «user»). Gli ospiti non sono qui.'`,

  `CREATE TABLE sessions (
     id         text PRIMARY KEY,
     user_id    text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     token      text NOT NULL,
     expires_at timestamptz NOT NULL,
     ip_address text CHECK (ip_address IS NULL OR char_length(ip_address) <= 64),
     user_agent text CHECK (user_agent IS NULL OR char_length(user_agent) <= 1024),
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX sessions_token_key ON sessions (token)`,
  `CREATE INDEX sessions_user_id_idx ON sessions (user_id)`,
  `CREATE INDEX sessions_expires_at_idx ON sessions (expires_at)`,
  `COMMENT ON TABLE sessions IS 'Sessioni di accesso (cookie HttpOnly). ip_address resta vuoto: non lo registriamo.'`,

  `CREATE TABLE auth_accounts (
     id                       text PRIMARY KEY,
     user_id                  text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     account_id               text NOT NULL,
     provider_id              text NOT NULL CHECK (provider_id ~ '^[a-z0-9-]{2,40}$'),
     access_token             text,
     refresh_token            text,
     id_token                 text,
     access_token_expires_at  timestamptz,
     refresh_token_expires_at timestamptz,
     scope                    text,
     password                 text,
     created_at               timestamptz NOT NULL DEFAULT now(),
     updated_at               timestamptz NOT NULL DEFAULT now(),
     CONSTRAINT auth_accounts_provider_account_key UNIQUE (provider_id, account_id),
     CONSTRAINT auth_accounts_password_solo_credenziali CHECK (password IS NULL OR provider_id = 'credential')
   )`,
  `CREATE INDEX auth_accounts_user_id_idx ON auth_accounts (user_id)`,
  `COMMENT ON TABLE auth_accounts IS 'Modi di entrare di un utente (Better Auth «account»): password (provider credential, solo impronta scrypt) o Google/Apple (token cifrati).'`,

  `CREATE TABLE verifications (
     id         text PRIMARY KEY,
     identifier text NOT NULL,
     value      text NOT NULL,
     expires_at timestamptz NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX verifications_identifier_idx ON verifications (identifier)`,
  `CREATE INDEX verifications_expires_at_idx ON verifications (expires_at)`,
  `COMMENT ON TABLE verifications IS 'Codici a scadenza di Better Auth (reimpostazione della password, stato OAuth).'`,

  // ── Profili, ruoli ─────────────────────────────────────────────────────────────────────────────────────────
  `CREATE TABLE profiles (
     user_id      text PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
     display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 16 AND display_name !~ '[\\x01-\\x1f\\x7f<>]'),
     avatar       text NOT NULL DEFAULT 'pedina-rossa' CHECK (avatar ~ '^[a-z0-9-]{1,32}$'),
     language     text NOT NULL DEFAULT 'it' CHECK (language IN ('it', 'en')),
     preferences  jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(preferences) = 'object' AND pg_column_size(preferences) <= 4096),
     created_at   timestamptz NOT NULL DEFAULT now(),
     updated_at   timestamptz NOT NULL DEFAULT now()
   )`,
  `COMMENT ON TABLE profiles IS 'Profilo visibile: nome al tavolo, avatar scelto da una lista, lingua, preferenze.'`,

  `CREATE TABLE roles (
     id          text PRIMARY KEY CHECK (id ~ '^[a-z_]{2,32}$'),
     description text NOT NULL
   )`,
  `INSERT INTO roles (id, description) VALUES
     ('moderatore', 'Vede le segnalazioni e può sospendere un account'),
     ('amministratore', 'Gestisce ruoli e configurazione')`,
  `CREATE TABLE user_roles (
     user_id    text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     role_id    text NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
     granted_at timestamptz NOT NULL DEFAULT now(),
     granted_by text REFERENCES users (id) ON DELETE SET NULL,
     PRIMARY KEY (user_id, role_id)
   )`,
  `COMMENT ON TABLE user_roles IS 'Ruoli in più. Ogni utente con una sessione ha già il ruolo base «utente» (non scritto qui). Permessi dei ruoli: services/api/src/permessi.js.'`,

  // ── Giochi, partite, statistiche ───────────────────────────────────────────────────────────────────────────
  `CREATE TABLE games (
     id         text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,40}$'),
     name       text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
     status     text NOT NULL CHECK (status IN ('gioca', 'presto', 'ritirato')),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `COMMENT ON TABLE games IS 'Giochi del catalogo, copiati da games/catalog.js (npm run db:giochi, anche dopo ogni migrazione).'`,

  `CREATE TABLE matches (
     id          text PRIMARY KEY CHECK (id ~ '^[0-9a-f]{32}$'),
     game_id     text NOT NULL REFERENCES games (id) ON UPDATE CASCADE ON DELETE RESTRICT,
     options     jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(options) = 'object' AND pg_column_size(options) <= 2048),
     seats       smallint NOT NULL CHECK (seats BETWEEN 1 AND 30),
     moves       integer NOT NULL CHECK (moves >= 0),
     ranked      boolean NOT NULL DEFAULT false,
     started_at  timestamptz NOT NULL,
     ended_at    timestamptz NOT NULL,
     recorded_at timestamptz NOT NULL DEFAULT now(),
     CONSTRAINT matches_tempi CHECK (ended_at >= started_at)
   )`,
  `CREATE INDEX matches_game_ended_idx ON matches (game_id, ended_at DESC)`,
  `COMMENT ON TABLE matches IS 'Partite finite, scritte dal tavolo (Durable Object) dopo il replay, mai dal client. id casuale deciso dal tavolo al via: scrivere due volte la stessa partita non duplica.'`,

  `CREATE TABLE match_players (
     match_id  text NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
     seat      smallint NOT NULL CHECK (seat BETWEEN 0 AND 29),
     kind      text NOT NULL CHECK (kind IN ('utente', 'ospite', 'computer')),
     user_id   text REFERENCES users (id) ON DELETE SET NULL,
     bot_level text CHECK (bot_level IS NULL OR bot_level IN ('facile', 'normale', 'bravo')),
     team      smallint CHECK (team IS NULL OR team BETWEEN 0 AND 29),
     outcome   text CHECK (outcome IS NULL OR outcome IN ('vinto', 'perso', 'pari')),
     points    integer,
     PRIMARY KEY (match_id, seat),
     CONSTRAINT match_players_utente CHECK (user_id IS NULL OR kind = 'utente'),
     CONSTRAINT match_players_computer CHECK ((kind = 'computer') = (bot_level IS NOT NULL))
   )`,
  `CREATE UNIQUE INDEX match_players_match_user_key ON match_players (match_id, user_id) WHERE user_id IS NOT NULL`,
  `CREATE INDEX match_players_user_idx ON match_players (user_id) WHERE user_id IS NOT NULL`,
  `COMMENT ON TABLE match_players IS 'Posti di una partita. Ospiti e computer senza utente; cancellato un utente, il suo posto resta anonimo (user_id vuoto).'`,

  `CREATE TABLE user_game_stats (
     user_id        text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     game_id        text NOT NULL REFERENCES games (id) ON UPDATE CASCADE ON DELETE CASCADE,
     played         integer NOT NULL DEFAULT 0 CHECK (played >= 0),
     won            integer NOT NULL DEFAULT 0 CHECK (won >= 0),
     lost           integer NOT NULL DEFAULT 0 CHECK (lost >= 0),
     drawn          integer NOT NULL DEFAULT 0 CHECK (drawn >= 0),
     points_total   bigint NOT NULL DEFAULT 0,
     last_played_at timestamptz,
     PRIMARY KEY (user_id, game_id),
     CONSTRAINT user_game_stats_somma CHECK (won + lost + drawn <= played)
   )`,
  `CREATE INDEX user_game_stats_classifica_idx ON user_game_stats (game_id, won DESC, played)`,
  `COMMENT ON TABLE user_game_stats IS 'Statistiche per utente e gioco, aggiornate nella stessa transazione della partita.'`,

  // ── Consensi, eventi di sicurezza, tentativi di accesso ───────────────────────────────────────────────────
  `CREATE TABLE consents (
     id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     user_id      text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     kind         text NOT NULL CHECK (kind IN ('privacy', 'termini', 'eta_minima')),
     version      text NOT NULL CHECK (version ~ '^[0-9A-Za-z._-]{1,20}$'),
     accepted_at  timestamptz NOT NULL DEFAULT now(),
     withdrawn_at timestamptz,
     CONSTRAINT consents_una_volta UNIQUE (user_id, kind, version),
     CONSTRAINT consents_tempi CHECK (withdrawn_at IS NULL OR withdrawn_at >= accepted_at)
   )`,
  `COMMENT ON TABLE consents IS 'Informativa letta, termini accettati, età dichiarata (almeno 14 anni: solo la dichiarazione, non la data di nascita), con la versione del testo.'`,

  `CREATE TABLE security_events (
     id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     occurred_at timestamptz NOT NULL DEFAULT now(),
     kind        text NOT NULL CHECK (kind ~ '^[a-z_]{2,40}$'),
     user_id     text REFERENCES users (id) ON DELETE SET NULL,
     ip_hash     text CHECK (ip_hash IS NULL OR ip_hash ~ '^[0-9a-f]{32}$'),
     detail      jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(detail) = 'object' AND pg_column_size(detail) <= 1024)
   )`,
  `CREATE INDEX security_events_occurred_idx ON security_events (occurred_at)`,
  `CREATE INDEX security_events_user_idx ON security_events (user_id) WHERE user_id IS NOT NULL`,
  `COMMENT ON TABLE security_events IS 'Eventi di sicurezza (accessi, blocchi, cancellazioni). IP mai in chiaro: impronta con chiave della rete ridotta (/24, /48). Si cancellano dopo 90 giorni (npm run db:pulizia).'`,

  `CREATE TABLE login_throttle (
     key_hash          text PRIMARY KEY CHECK (key_hash ~ '^[0-9a-f]{64}$'),
     failures          integer NOT NULL DEFAULT 0 CHECK (failures >= 0),
     window_started_at timestamptz NOT NULL DEFAULT now(),
     locked_until      timestamptz
   )`,
  `COMMENT ON TABLE login_throttle IS 'Tentativi di accesso sbagliati per account (impronta con chiave dell''email o del nome utente): blocco temporaneo dopo troppi errori.'`,

  // ── Privilegi del ruolo dell'app: solo dati, niente DDL, niente TRUNCATE ────────────────────────────────
  `GRANT SELECT, INSERT, UPDATE, DELETE ON users, sessions, auth_accounts, verifications, profiles, consents, login_throttle TO ${RUOLO_APP}`,
  `GRANT SELECT ON roles, games TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT, DELETE ON user_roles TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT ON matches, match_players, security_events TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT, UPDATE ON user_game_stats TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of istruzioni) await sql.raw(s).execute(db);
}

export async function down(db){
  for (const t of ['login_throttle', 'security_events', 'consents', 'user_game_stats', 'match_players', 'matches', 'games',
    'user_roles', 'roles', 'profiles', 'verifications', 'auth_accounts', 'sessions', 'users']) await sql.raw(`DROP TABLE IF EXISTS ${t}`).execute(db);
  // il ruolo tavolata_app resta: è condiviso tra i database del cluster e può avere membri
}
