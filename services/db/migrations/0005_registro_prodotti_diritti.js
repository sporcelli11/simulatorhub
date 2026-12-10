// Migrazione 0005 · fondamenta per G19 (docs/gaming-hub/08-monetizzazione.md §4). Niente negozio, niente prezzi:
// solo la forma dei dati, così il giorno in cui l'utente decide non si rifà lo schema. Oggi tutto è libero.
//   descoin_ledger  · il registro accetta anche le uscite (importo negativo), motivi nuovi senza cambiare il vincolo,
//                     una colonna per la valuta (oggi solo 'descoin') e una chiave contro i doppi per i movimenti
//                     che non nascono da una partita (una spesa ripetuta due volte dalla rete conta una volta).
//                     Il saldo resta in user_progress, che non scende mai sotto zero (vincolo della 0003).
//   products        · ogni cosa che si può avere: un gioco, un mazzo, una tovaglia, un animale, un colore. Copia di
//                     packages/giocatore/src/prodotti.js (fonte unica), come games per il catalogo dei giochi.
//                     access: 'libero' (per tutti) o 'riservato' (serve un diritto). Oggi sono tutti liberi.
//   entitlements    · il diritto di un utente su un prodotto riservato, con il motivo e, se serve, la scadenza.
// Mai posta in denaro sulle partite, mai valuta che si cambia in denaro o in premi veri (CLAUDE.md): qui non c'è
// niente che lo permetta.
import { sql } from 'kysely';
import { RUOLO_APP } from './0001_schema_iniziale.js';

const su = [
  `ALTER TABLE descoin_ledger DROP CONSTRAINT descoin_ledger_reason_check`,
  `ALTER TABLE descoin_ledger ADD CONSTRAINT descoin_ledger_reason_check CHECK (reason ~ '^[a-z0-9-]{1,40}$')`,
  `ALTER TABLE descoin_ledger DROP CONSTRAINT descoin_ledger_amount_check`,
  `ALTER TABLE descoin_ledger ADD CONSTRAINT descoin_ledger_amount_check CHECK (amount <> 0)`,
  `ALTER TABLE descoin_ledger ADD COLUMN currency text NOT NULL DEFAULT 'descoin' CHECK (currency ~ '^[a-z0-9-]{1,20}$')`,
  `ALTER TABLE descoin_ledger ADD COLUMN idem_key text CHECK (idem_key IS NULL OR idem_key ~ '^[A-Za-z0-9_.:-]{8,80}$')`,
  `CREATE UNIQUE INDEX descoin_ledger_idem_key ON descoin_ledger (user_id, idem_key) WHERE idem_key IS NOT NULL`,
  `COMMENT ON TABLE descoin_ledger IS 'Movimenti della valuta di gioco: entrate (importo positivo) e uscite (negativo), ognuno con il motivo. Il saldo sta in user_progress. Mai cambio in denaro o in premi veri.'`,

  `CREATE TABLE products (
     id         text PRIMARY KEY CHECK (id ~ '^[a-z]{1,12}\\.[a-z0-9-]{1,40}$'),
     kind       text NOT NULL CHECK (kind ~ '^[a-z]{1,12}$'),
     access     text NOT NULL CHECK (access IN ('libero', 'riservato')),
     status     text NOT NULL DEFAULT 'attivo' CHECK (status IN ('attivo', 'ritirato')),
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now(),
     CHECK (id LIKE kind || '.%')
   )`,
  `COMMENT ON TABLE products IS 'Le cose che si possono avere (giochi, mazzi, tovaglie, animali, colori). Copia di packages/giocatore/src/prodotti.js. Un prodotto tolto diventa «ritirato», non si cancella.'`,

  `CREATE TABLE entitlements (
     user_id    text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     product_id text NOT NULL REFERENCES products (id),
     source     text NOT NULL CHECK (source ~ '^[a-z0-9-]{1,40}$'),
     granted_at timestamptz NOT NULL DEFAULT now(),
     expires_at timestamptz,
     PRIMARY KEY (user_id, product_id)
   )`,
  `COMMENT ON TABLE entitlements IS 'Il diritto di un utente su un prodotto riservato: da dove viene (source) e fino a quando. I prodotti liberi non hanno righe qui.'`,

  `GRANT SELECT ON products TO ${RUOLO_APP}`,
  `GRANT SELECT, INSERT, UPDATE ON entitlements TO ${RUOLO_APP}`,
];

export async function up(db){
  for (const s of su) await sql.raw(s).execute(db);
}

// Giù: si torna a un registro di sole entrate. Se nel frattempo ci sono uscite o motivi nuovi, il vincolo vecchio non
// rientra e la migrazione si ferma: è voluto (non si buttano movimenti).
export async function down(db){
  for (const t of ['entitlements', 'products']) await sql.raw(`DROP TABLE IF EXISTS ${t}`).execute(db);
  for (const s of [
    `DROP INDEX IF EXISTS descoin_ledger_idem_key`,
    `ALTER TABLE descoin_ledger DROP COLUMN IF EXISTS idem_key`,
    `ALTER TABLE descoin_ledger DROP COLUMN IF EXISTS currency`,
    `ALTER TABLE descoin_ledger DROP CONSTRAINT descoin_ledger_amount_check`,
    `ALTER TABLE descoin_ledger ADD CONSTRAINT descoin_ledger_amount_check CHECK (amount > 0)`,
    `ALTER TABLE descoin_ledger DROP CONSTRAINT descoin_ledger_reason_check`,
    `ALTER TABLE descoin_ledger ADD CONSTRAINT descoin_ledger_reason_check CHECK (reason IN ('inizio', 'partita', 'vittoria', 'traguardo'))`,
    `COMMENT ON TABLE descoin_ledger IS 'Movimenti dei Descoin: solo entrate (inizio, partita, vittoria, traguardo).'`,
  ]) await sql.raw(s).execute(db);
}
