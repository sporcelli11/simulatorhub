// Contatori per account (non per indirizzo IP), nel database (tabella login_throttle), perché valgono più a lungo
// dei binding Rate Limiting (60 secondi al più) e in tutte le località insieme.
//   accesso · password sbagliate per email o nome utente: dopo 10 in 15 minuti, 15 minuti di blocco;
//   codici  · codici chiesti per la stessa email: al più 5 all'ora (ogni codice ammette 5 tentativi).
// La chiave è un'impronta con chiave segreta (HMAC) di «tipo:valore»: nel database non c'è l'email in chiaro.
// Il blocco vale anche per un'email che non esiste, così la risposta non dice se un account c'è.
import { sql } from 'kysely';
import { impronta } from './ip.js';

export const REGOLE = Object.freeze({
  accesso: Object.freeze({ errori: 10, finestraMin: 15, bloccoMin: 15 }),
  codici: Object.freeze({ limite: 5, finestraMin: 60 }),
});

/** Chiave della tabella: 64 cifre esadecimali. */
export const chiaveConto = (tipo, valore, segreto) => impronta(`${tipo}:${String(valore).trim().toLowerCase()}`, segreto, 'conti');

/** L'account è bloccato adesso? */
export async function bloccato(db, chiave){
  const r = await sql`SELECT 1 FROM login_throttle WHERE key_hash = ${chiave} AND locked_until > now()`.execute(db);
  return r.rows.length > 0;
}

/** Un errore in più nella finestra; al limite scatta il blocco. Restituisce true se ora è bloccato. */
export async function segnaErrore(db, chiave, regola = REGOLE.accesso){
  const finestra = `${regola.finestraMin} minutes`, blocco = `${regola.bloccoMin} minutes`;
  const r = await sql`
    INSERT INTO login_throttle (key_hash, failures, window_started_at) VALUES (${chiave}, 1, now())
    ON CONFLICT (key_hash) DO UPDATE SET
      failures = CASE WHEN login_throttle.window_started_at < now() - ${finestra}::interval THEN 1 ELSE login_throttle.failures + 1 END,
      window_started_at = CASE WHEN login_throttle.window_started_at < now() - ${finestra}::interval THEN now() ELSE login_throttle.window_started_at END
    RETURNING failures`.execute(db);
  if (r.rows[0].failures < regola.errori) return false;
  await sql`UPDATE login_throttle SET locked_until = now() + ${blocco}::interval, failures = 0, window_started_at = now() WHERE key_hash = ${chiave}`.execute(db);
  return true;
}

/** Accesso riuscito: si riparte da zero. */
export async function azzera(db, chiave){
  await sql`DELETE FROM login_throttle WHERE key_hash = ${chiave} AND (locked_until IS NULL OR locked_until <= now())`.execute(db);
}

/** Un uso in più nella finestra (es. codici chiesti): false se il limite è già raggiunto. */
export async function contaUso(db, chiave, regola = REGOLE.codici){
  const finestra = `${regola.finestraMin} minutes`;
  const r = await sql`
    INSERT INTO login_throttle (key_hash, failures, window_started_at) VALUES (${chiave}, 1, now())
    ON CONFLICT (key_hash) DO UPDATE SET
      failures = CASE WHEN login_throttle.window_started_at < now() - ${finestra}::interval THEN 1 ELSE login_throttle.failures + 1 END,
      window_started_at = CASE WHEN login_throttle.window_started_at < now() - ${finestra}::interval THEN now() ELSE login_throttle.window_started_at END
    RETURNING failures`.execute(db);
  return r.rows[0].failures <= regola.limite;
}
