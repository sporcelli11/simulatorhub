// Servizi di una richiesta agli account: un client Postgres (pool di UNA connessione, chiuso a fine richiesta),
// Better Auth sopra quel client, la sessione letta una volta sola, gli eventi di sicurezza da scrivere.
// Nel Worker la stringa di connessione viene da Hyperdrive (binding HYPERDRIVE, senza cache); niente pool globale
// fra richieste: Hyperdrive tiene già le connessioni calde verso Postgres.
import { conta } from './statistiche.js';
import { sql } from 'kysely';
import { creaDb } from '../../db/src/connessione.js';
import { creaAuth, ruoliDi } from './auth.js';
import { creaPostino, linguaDi } from './email.js';
import { improntaIp } from './ip.js';
import { creaAdmin } from './admin/sessione.js';

/**
 * @param {{ fetch?: typeof fetch }} [opzioni] fetch: per Pwned Passwords, Turnstile e i provider (le prove lo sostituiscono)
 * @returns {(c: object) => Promise<object>} da passare a creaApi({ servizi })
 */
export function creaServizi({ fetch = globalThis.fetch } = {}){
  return async function servizi(c){
    const { db, chiudi: chiudiDb } = creaDb(c.config.db.connectionString, { max: 1 });
    const stato = { consensi: null, eventi: [], lingua: linguaDi(c.request) };
    // i lavori in sottofondo (l'email con il codice) usano ancora il database: chiudi() li aspetta prima di chiuderlo.
    // Senza questa attesa la chiusura, che gira anch'essa in sottofondo, poteva arrivare prima («driver has already
    // been destroyed») e il codice non partiva: con better-auth 1.7.29, che fa una lettura in più, succedeva sempre.
    const lavori = [];
    const inSottofondo = c.ctx?.waitUntil ? (p) => { lavori.push(Promise.resolve(p).catch(() => {})); c.ctx.waitUntil(p); } : undefined;
    let auth = null, sessione, postino = null, admin = null;
    const s = {
      db, stato, fetch, inSottofondo,
      get postino(){ return (postino ??= creaPostino({ config: c.config, env: c.env, log: c.log })); },
      /** Console di amministrazione (sessione a passkey, registro): services/api/src/admin/sessione.js */
      get admin(){ return (admin ??= creaAdmin(c, db)); },
      get auth(){
        auth ??= creaAuth({ config: c.config, db, postino: s.postino, log: c.log, stato, inSottofondo });
        return auth;
      },
      /** { sessione, utente, ruoli } oppure null; letta dal database una volta per richiesta. */
      async sessione(){
        if (sessione !== undefined) return sessione;
        const r = await s.auth.api.getSession({ headers: c.request.headers });
        sessione = r ? { sessione: r.session, utente: r.user, ruoli: ['utente', ...(await ruoliDi(db, r.user.id))] } : null;
        return sessione;
      },
      /** Un evento di sicurezza (scritto a fine richiesta, con l'impronta della rete di chi chiama). */
      evento(kind, userId = null, detail = {}){ stato.eventi.push({ kind, user_id: userId, detail }); },
      async chiudi(){
        try {
          while (lavori.length) await Promise.all(lavori.splice(0));
          if (admin) await admin.scriviRegistro();
          // statistiche: solo quante registrazioni e quante email confermate, senza chi (statistiche.js)
          for (const e of stato.eventi){
            if (e.kind === 'registrazione') conta(c.env, 'registrazione', { modo: e.detail?.modo });
            else if (e.kind === 'email_confermata') conta(c.env, 'conferma');
          }
          if (stato.eventi.length){
            const ipHash = await improntaIp(c.ip, c.config.auth.segreto);
            for (const e of stato.eventi){
              await sql`INSERT INTO security_events (kind, user_id, ip_hash, detail)
                        SELECT ${e.kind}, u.id, ${ipHash}, ${JSON.stringify(e.detail || {})}::jsonb
                        FROM (SELECT ${e.user_id}::text AS id) x LEFT JOIN users u ON u.id = x.id`.execute(db)
                .catch((err) => c.log.errore('evento-non-scritto', { kind: e.kind, messaggio: String(err?.message).slice(0, 200) }));
            }
          }
        } finally { await chiudiDb(); }
      },
    };
    return s;
  };
}
