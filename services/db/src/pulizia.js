// Conservazione limitata (docs/piattaforma/07-dati-personali.md): si cancella ciò che non serve più.
// Si lancia ogni giorno dal flusso di manutenzione (o a mano: npm run db:pulizia), con il ruolo proprietario.
import { sql } from 'kysely';

export const CONSERVAZIONE = Object.freeze({ eventiSicurezzaGiorni: 90, tentativiAccessoGiorni: 1 });

export async function pulizia(db, adesso = new Date()){
  const giorni = (n) => new Date(adesso.getTime() - n * 86400_000);
  const conta = (r) => Number(r.numDeletedRows ?? 0);
  return {
    sessioni: conta(await db.deleteFrom('sessions').where('expires_at', '<', adesso).executeTakeFirst()),
    verifiche: conta(await db.deleteFrom('verifications').where('expires_at', '<', adesso).executeTakeFirst()),
    eventi: conta(await db.deleteFrom('security_events').where('occurred_at', '<', giorni(CONSERVAZIONE.eventiSicurezzaGiorni)).executeTakeFirst()),
    tentativi: conta(await db.deleteFrom('login_throttle')
      .where(sql`coalesce(locked_until, window_started_at)`, '<', giorni(CONSERVAZIONE.tentativiAccessoGiorni)).executeTakeFirst()),
  };
}
