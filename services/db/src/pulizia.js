// Conservazione limitata (docs/piattaforma/07-dati-personali.md): si cancella ciò che non serve più.
// Si lancia ogni giorno dal flusso di manutenzione (o a mano: npm run db:pulizia), con il ruolo proprietario.
import { sql } from 'kysely';

export const CONSERVAZIONE = Object.freeze({
  eventiSicurezzaGiorni: 90,
  tentativiAccessoGiorni: 1,
  // registrati che non hanno mai confermato l'email: dopo 7 giorni l'account sparisce (G27: dopo la registrazione si
  // gioca subito, il link vale 3 giorni e si può chiedere di nuovo; chi registra l'email di un altro non tiene occupato
  // quell'indirizzo per sempre). Lo dice l'email di conferma
  nonConfermatiGiorni: 7,
  // entrati con Google o Apple che non hanno mai dato i consensi: dopo una settimana l'account sparisce
  senzaConsensiGiorni: 7,
  // registro delle cancellazioni: serve finché può esistere un backup di prima della cancellazione (30 giorni) più un
  // margine
  registroCancellazioniGiorni: 35,
  // ospiti nelle classifiche (G14, 365 giorni): dal 19/12/2026 l'ospite non si traccia (G28) e le righe di prima si
  // cancellano tutte alla prima pulizia (0 giorni). I posti delle partite restano «ospite», senza codice
  ospitiGiorni: 0,
  // console di amministrazione (docs/backoffice/): sessioni finite tenute 30 giorni (elenco «Sessioni»), registro 24 mesi
  sessioniConsoleGiorni: 30,
  registroConsoleGiorni: 730,
  // giorni in cui un account ha aperto l'app (statistiche della console, migrazione 0009): 13 mesi, per confrontare un
  // mese con lo stesso mese dell'anno prima
  giorniAttiviGiorni: 400,
  // registro dei tavoli della console (migrazione 0012): 30 giorni
  tavoliGiorni: 30,
  // errori del sito (migrazione 0014): 90 giorni dall'ultima volta
  erroriGiorni: 90,
  // «Com'è andata?» (migrazione 0016): un anno
  opinioniGiorni: 365,
});

export async function pulizia(db, adesso = new Date()){
  const giorni = (n) => new Date(adesso.getTime() - n * 86400_000);
  const conta = (r) => Number(r.numDeletedRows ?? 0);
  return {
    sessioni: conta(await db.deleteFrom('sessions').where('expires_at', '<', adesso).executeTakeFirst()),
    verifiche: conta(await db.deleteFrom('verifications').where('expires_at', '<', adesso).executeTakeFirst()),
    eventi: conta(await db.deleteFrom('security_events').where('occurred_at', '<', giorni(CONSERVAZIONE.eventiSicurezzaGiorni)).executeTakeFirst()),
    tentativi: conta(await db.deleteFrom('login_throttle')
      .where(sql`coalesce(locked_until, window_started_at)`, '<', giorni(CONSERVAZIONE.tentativiAccessoGiorni)).executeTakeFirst()),
    nonConfermati: conta(await db.deleteFrom('users').where('email_verified', '=', false)
      .where('created_at', '<', giorni(CONSERVAZIONE.nonConfermatiGiorni)).executeTakeFirst()),
    senzaConsensi: conta(await db.deleteFrom('users').where('created_at', '<', giorni(CONSERVAZIONE.senzaConsensiGiorni))
      .where(({ not, exists, selectFrom }) => not(exists(selectFrom('consents').select(sql`1`.as('x')).whereRef('consents.user_id', '=', 'users.id'))))
      .executeTakeFirst()),
    registroCancellazioni: conta(await db.deleteFrom('deletion_log')
      .where('deleted_at', '<', giorni(CONSERVAZIONE.registroCancellazioniGiorni)).executeTakeFirst()),
    ospiti: conta(await db.deleteFrom('guest_players').where('last_seen', '<', giorni(CONSERVAZIONE.ospitiGiorni)).executeTakeFirst()),
    // la console (migrazione 0008): se la pulizia gira prima che la migrazione arrivi in produzione, si salta
    ...((await sql`SELECT to_regclass('public.admin_audit') IS NOT NULL AS c`.execute(db)).rows[0].c ? {
      sfideConsole: conta(await db.deleteFrom('admin_challenges').where('expires_at', '<', adesso).executeTakeFirst()),
      sessioniConsole: conta(await db.deleteFrom('admin_sessions')
        .where(sql`least(expires_at, coalesce(revoked_at, expires_at))`, '<', giorni(CONSERVAZIONE.sessioniConsoleGiorni)).executeTakeFirst()),
      registroConsole: conta(await db.deleteFrom('admin_audit').where('occurred_at', '<', giorni(CONSERVAZIONE.registroConsoleGiorni)).executeTakeFirst()),
    } : {}),
    ...((await sql`SELECT to_regclass('public.user_activity_days') IS NOT NULL AS c`.execute(db)).rows[0].c ? {
      giorniAttivi: conta(await db.deleteFrom('user_activity_days').where('day', '<', giorni(CONSERVAZIONE.giorniAttiviGiorni)).executeTakeFirst()),
    } : {}),
    ...((await sql`SELECT to_regclass('public.table_sessions') IS NOT NULL AS c`.execute(db)).rows[0].c ? {
      tavoli: conta(await db.deleteFrom('table_sessions').where('created_at', '<', giorni(CONSERVAZIONE.tavoliGiorni)).executeTakeFirst()),
    } : {}),
    ...((await sql`SELECT to_regclass('public.app_errors') IS NOT NULL AS c`.execute(db)).rows[0].c ? {
      errori: conta(await db.deleteFrom('app_errors').where('last_seen', '<', giorni(CONSERVAZIONE.erroriGiorni)).executeTakeFirst()),
    } : {}),
    ...((await sql`SELECT to_regclass('public.feedback') IS NOT NULL AS c`.execute(db)).rows[0].c ? {
      opinioni: conta(await db.deleteFrom('feedback').where('created_at', '<', giorni(CONSERVAZIONE.opinioniGiorni)).executeTakeFirst()),
    } : {}),
  };
}
