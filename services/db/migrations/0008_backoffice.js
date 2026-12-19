// Migrazione 0008 · console di amministrazione (backoffice, richiesta di Sergio del 19/12/2026; docs/backoffice/).
// L'amministratore NON è un utente del gioco: tabelle, cookie e rotte suoi, accesso solo con passkey (WebAuthn).
//   admin_users      · chi può entrare nella console (oggi una persona). Nessun dato oltre al nome mostrato.
//   admin_passkeys   · le passkey: id della credenziale, chiave pubblica, contatore, revoca. Mai segreti.
//   admin_challenges · sfide WebAuthn a usa e getta (5 minuti), cancellate quando si usano.
//   admin_sessions   · sessioni della console: nel database solo l'impronta SHA-256 del token, scadenza per inattività
//                      e assoluta, impronta del browser, revoca.
//   admin_audit      · registro di ogni accesso e operazione: si aggiunge e basta (l'app non può cambiarlo né cancellarlo).
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `CREATE TABLE admin_users (
     id          text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{3,40}$'),
     name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40 AND name !~ '[\\x01-\\x1f\\x7f<>]'),
     created_at  timestamptz NOT NULL DEFAULT now(),
     disabled_at timestamptz
   )`,
  `COMMENT ON TABLE admin_users IS 'Amministratori della console (backoffice). Non sono utenti del gioco: entrano solo con una passkey.'`,

  `CREATE TABLE admin_passkeys (
     id            text PRIMARY KEY CHECK (char_length(id) BETWEEN 16 AND 1366 AND id ~ '^[A-Za-z0-9_-]+$'),
     admin_id      text NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
     public_key    bytea NOT NULL CHECK (octet_length(public_key) BETWEEN 32 AND 2048),
     counter       bigint NOT NULL DEFAULT 0 CHECK (counter >= 0),
     transports    text[] NOT NULL DEFAULT '{}',
     device_type   text CHECK (device_type IS NULL OR device_type IN ('singleDevice', 'multiDevice')),
     backed_up     boolean NOT NULL DEFAULT false,
     name          text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40 AND name !~ '[\\x01-\\x1f\\x7f<>]'),
     created_at    timestamptz NOT NULL DEFAULT now(),
     last_used_at  timestamptz,
     revoked_at    timestamptz
   )`,
  `CREATE INDEX admin_passkeys_admin_idx ON admin_passkeys (admin_id)`,
  `COMMENT ON TABLE admin_passkeys IS 'Passkey (WebAuthn) degli amministratori: solo la chiave pubblica. Una passkey revocata non apre più.'`,

  `CREATE TABLE admin_challenges (
     id         text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{22,64}$'),
     kind       text NOT NULL CHECK (kind IN ('attivazione', 'accesso', 'conferma', 'nuova-passkey')),
     challenge  text NOT NULL CHECK (char_length(challenge) BETWEEN 16 AND 128),
     admin_id   text REFERENCES admin_users (id) ON DELETE CASCADE,
     session_id text,
     expires_at timestamptz NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX admin_challenges_expires_idx ON admin_challenges (expires_at)`,
  `COMMENT ON TABLE admin_challenges IS 'Sfide WebAuthn: valgono 5 minuti e una volta sola (si cancellano quando si usano).'`,

  `CREATE TABLE admin_sessions (
     id           text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{16,64}$'),
     token_hash   text NOT NULL CHECK (token_hash ~ '^[0-9a-f]{64}$'),
     admin_id     text NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
     passkey_id   text REFERENCES admin_passkeys (id) ON DELETE SET NULL,
     ua_hash      text NOT NULL CHECK (ua_hash ~ '^[0-9a-f]{64}$'),
     ip_hash      text CHECK (ip_hash IS NULL OR ip_hash ~ '^[0-9a-f]{32}$'),
     device       text CHECK (device IS NULL OR char_length(device) <= 80),
     created_at   timestamptz NOT NULL DEFAULT now(),
     last_seen_at timestamptz NOT NULL DEFAULT now(),
     confirmed_at timestamptz NOT NULL DEFAULT now(),
     expires_at   timestamptz NOT NULL,
     revoked_at   timestamptz,
     CONSTRAINT admin_sessions_tempi CHECK (expires_at > created_at)
   )`,
  `CREATE UNIQUE INDEX admin_sessions_token_key ON admin_sessions (token_hash)`,
  `CREATE INDEX admin_sessions_admin_idx ON admin_sessions (admin_id, created_at DESC)`,
  `COMMENT ON TABLE admin_sessions IS 'Sessioni della console: impronta del token (mai il token), scadenza per inattività e assoluta, impronta del browser, ultima conferma con la passkey (operazioni irreversibili).'`,

  `CREATE TABLE admin_audit (
     id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     occurred_at timestamptz NOT NULL DEFAULT now(),
     admin_id    text REFERENCES admin_users (id) ON DELETE SET NULL,
     session_id  text,
     action      text NOT NULL CHECK (action ~ '^[a-z0-9_.-]{2,60}$'),
     target_type text CHECK (target_type IS NULL OR target_type ~ '^[a-z0-9_-]{1,40}$'),
     target_id   text CHECK (target_id IS NULL OR char_length(target_id) <= 200),
     outcome     text NOT NULL CHECK (outcome IN ('ok', 'rifiutato', 'errore')),
     ip_hash     text CHECK (ip_hash IS NULL OR ip_hash ~ '^[0-9a-f]{32}$'),
     detail      jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(detail) = 'object' AND pg_column_size(detail) <= 4096)
   )`,
  `CREATE INDEX admin_audit_occurred_idx ON admin_audit (occurred_at DESC)`,
  `CREATE INDEX admin_audit_action_idx ON admin_audit (action, occurred_at DESC)`,
  `CREATE INDEX admin_audit_target_idx ON admin_audit (target_type, target_id, occurred_at DESC) WHERE target_type IS NOT NULL`,
  `COMMENT ON TABLE admin_audit IS 'Registro della console: ogni accesso, uscita e operazione con data, azione, oggetto, esito. IP solo come impronta. Si aggiunge e basta.'`,

  `GRANT SELECT, INSERT, UPDATE ON admin_users TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT, UPDATE ON admin_passkeys TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT, DELETE ON admin_challenges TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT, UPDATE, DELETE ON admin_sessions TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT ON admin_audit TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

export async function down(db){
  for (const t of ['admin_audit', 'admin_sessions', 'admin_challenges', 'admin_passkeys', 'admin_users']) await sql.raw(`DROP TABLE IF EXISTS ${t}`).execute(db);
}
