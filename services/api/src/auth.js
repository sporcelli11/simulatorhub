// Account con Better Auth: un'istanza PER RICHIESTA, sopra il client Postgres della richiesta (servizi.js), chiusa a
// fine richiesta. Niente stato globale fra richieste nel Worker.
//
// Come si entra (G27, docs/DECISIONI.md, richiesta di Sergio del 18/12/2026: «come in qualsiasi piattaforma»):
// - «Registrati»: un modulo solo con nome, cognome, data di nascita, email, nazionalità, città, password; dopo
//   la registrazione si è già dentro. L'email si conferma con un link (emailVerification), senza fermare niente: le
//   partite contano nelle statistiche e nelle classifiche quando l'email è confermata (partite.js, D5);
// - «Accedi»: email e password;
// - «Password dimenticata?»: un link per email che apre la pagina della password nuova (vale un'ora, una volta);
// - dal profilo: dati personali, email (link al nuovo indirizzo, con la password), password, uscita.
// Niente codici di 6 cifre e niente nome utente (prima di G27: G10). Google e Apple restano nel codice, spenti
// (ACCESSI): se un giorno si accendono, sono una strada in più, mai l'unica.
//
// Account creato da un altro con la mia email («pre-hijacking»): chi dimostra di avere l'email con il link della
// password nuova ne prende possesso come di un account nuovo (prendiPossesso, qui sotto; rotte-auth.js), finché
// l'account non era confermato. Con Google o Apple, se accesi, lo stesso (validateUserInfo).
//
// Dati minimi dei fornitori: l'identificativo (account_id) e l'email; nome = solo il nome di battesimo, niente foto;
// i token di Google e Apple non si salvano (non chiamiamo le loro API).
import { betterAuth } from 'better-auth';
import { getSessionFromCtx, createEmailVerificationToken } from 'better-auth/api';
import { sql } from 'kysely';
import { improntaPassword, verificaPassword, PASSWORD_MIN, PASSWORD_MAX } from './password.js';
import { emailConferma, emailNuovaPassword, leggiGettoneEmail } from './email.js';
import { righeConsensi } from './consensi.js';
import { leggiImpostazioni } from './impostazioni.js';

/** Nomi delle tabelle e delle colonne (migrazione 0001) per i modelli di Better Auth. */
export const SCHEMA_AUTH = Object.freeze({
  user: { modelName: 'users', fields: { emailVerified: 'email_verified', createdAt: 'created_at', updatedAt: 'updated_at' } },
  session: { modelName: 'sessions', fields: { userId: 'user_id', expiresAt: 'expires_at', ipAddress: 'ip_address', userAgent: 'user_agent', createdAt: 'created_at', updatedAt: 'updated_at' } },
  account: { modelName: 'auth_accounts', fields: { userId: 'user_id', accountId: 'account_id', providerId: 'provider_id', accessToken: 'access_token', refreshToken: 'refresh_token', idToken: 'id_token', accessTokenExpiresAt: 'access_token_expires_at', refreshTokenExpiresAt: 'refresh_token_expires_at', createdAt: 'created_at', updatedAt: 'updated_at' } },
  verification: { modelName: 'verifications', fields: { expiresAt: 'expires_at', createdAt: 'created_at', updatedAt: 'updated_at' } },
});

export const DURATE = Object.freeze({
  sessioneGiorni: 30,          // poi si rientra
  rinnovoOre: 24,              // la scadenza si sposta al più una volta al giorno
  frescaMinuti: 10,            // per un account senza password (Google, Apple): cancellarlo chiede di essere entrati da poco
  linkPasswordMinuti: 60,      // il link della password nuova vale un'ora, una volta sola
  linkEmailGiorni: 3,          // il link per confermare l'email (o il nuovo indirizzo) vale 3 giorni
});

/** La sessione è stata aperta da meno di DURATE.frescaMinuti? (account senza password: chi trova un telefono sbloccato
 * non lo cancella senza rientrare). */
export const sessioneFresca = (sessione, adesso = Date.now()) => adesso - new Date(sessione?.createdAt).getTime() < DURATE.frescaMinuti * 60_000;

const CONTROLLO = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g;

/** Il nome di battesimo, ripulito e corto (per Google e Apple: la registrazione lo controlla già, anagrafica.js). */
export function primoNome(nome){
  return String(nome || '').replace(CONTROLLO, '').replace(/\s+/g, ' ').trim().slice(0, 50);
}

/** Nome al tavolo (profiles.display_name): 1-16 caratteri senza caratteri di controllo né < >. */
export function nomeAlTavolo(...candidati){
  for (const c of candidati){ const n = String(c || '').replace(CONTROLLO, '').trim().slice(0, 16).trim(); if (n) return n; }
  return 'Giocatore';
}

/** Email nascosta di Apple («Nascondi la mia email»): non si collega mai da sola a un account che c'è già. */
export const emailNascostaApple = (email, profilo) =>
  profilo?.is_private_email === true || profilo?.is_private_email === 'true' || /@privaterelay\.appleid\.com$/i.test(String(email || ''));

/**
 * Chi ha davvero l'email prende possesso di un account che NON era confermato (link della password nuova, oppure
 * Google o Apple con l'email verificata): si tratta come un account nuovo. Si chiudono le sessioni, si tolgono i modi
 * di entrare messi da altri (la password solo se non l'ha appena scelta il titolare), si azzerano i dati personali, il
 * profilo e le preferenze, si cancellano i consensi (si chiedono di nuovo, con i dati personali: datiMancanti in
 * rotte-io.js). Partite e statistiche non ci sono: il tavolo le scrive solo per account confermati (D5). L'email
 * diventa confermata: chi ha usato il link l'ha dimostrata.
 * @param {import('kysely').Kysely<any>} db
 * @param {string} userId
 * @param {{ chiudiSessioni?: boolean, tieniPassword?: boolean, nome?: string }} [o]
 */
export async function prendiPossesso(db, userId, { chiudiSessioni = true, tieniPassword = false, nome = '' } = {}){
  const nomeVero = primoNome(nome);
  await db.transaction().execute(async (t) => {
    const { email } = (await sql`SELECT email FROM users WHERE id = ${userId} FOR UPDATE`.execute(t)).rows[0] || {};
    if (!email) return;
    // link ancora validi chiesti prima della presa di possesso (password nuova, stati OAuth)
    await togliCodici(t, userId);
    if (chiudiSessioni) await sql`DELETE FROM sessions WHERE user_id = ${userId}`.execute(t);
    await sql`DELETE FROM auth_accounts WHERE user_id = ${userId} AND (${!tieniPassword} OR provider_id <> 'credential')`.execute(t);
    await sql`UPDATE users SET username = NULL, display_username = NULL, name = ${nomeVero}, image = NULL, last_name = NULL, birth_date = NULL, sex = NULL,
              nationality = NULL, city = NULL, email_verified = true, updated_at = now(),
              created_at = now() WHERE id = ${userId}`.execute(t);   // un account nuovo: la pulizia conta da qui (7 giorni per i consensi)
    await sql`DELETE FROM consents WHERE user_id = ${userId}`.execute(t);
    await sql`DELETE FROM profiles WHERE user_id = ${userId}`.execute(t);
    await sql`INSERT INTO profiles (user_id, display_name) VALUES (${userId}, ${nomeAlTavolo(nomeVero)})`.execute(t);
  });
}

/** Link ancora validi di un account: password nuova (il valore è l'id) e stati OAuth in corso (contengono l'id). Per
 * la cancellazione e la presa di possesso. I link per confermare l'email non sono nel database (sono firmati) e
 * smettono di valere da soli: l'account non c'è più, o l'email è già confermata. */
export async function togliCodici(db, userId){
  await sql`DELETE FROM verifications WHERE value = ${userId} OR strpos(value, ${userId}) > 0`.execute(db);
}

/** Lo stato dell'account con questa email, se c'è (per capire se chi entra ne prende possesso). */
export async function contoDaEmail(db, email){
  const r = await sql`SELECT id, email_verified FROM users WHERE email = ${String(email || '').trim().toLowerCase()}`.execute(db);
  return r.rows[0] ? { id: r.rows[0].id, confermato: r.rows[0].email_verified } : null;
}

/** L'account di un link della password nuova (verifications: identifier «reset-password:<gettone>», valore l'id). */
export async function contoDaLinkPassword(db, gettone){
  const r = await sql`SELECT u.id, u.email_verified FROM verifications v JOIN users u ON u.id = v.value
                      WHERE v.identifier = ${`reset-password:${String(gettone || '')}`} AND v.expires_at > now()`.execute(db);
  return r.rows[0] ? { id: r.rows[0].id, confermato: r.rows[0].email_verified } : null;
}

/** La password dell'account è questa? (cambio dell'email e cancellazione: si chiede la password, come ovunque).
 * → true, false, oppure null se l'account non ha una password (Google, Apple). */
export async function passwordGiusta(db, userId, password){
  const r = await sql`SELECT password FROM auth_accounts WHERE user_id = ${userId} AND provider_id = 'credential' AND password IS NOT NULL`.execute(db);
  if (!r.rows[0]) return null;
  return verificaPassword(r.rows[0].password, String(password || ''));
}

const senzaToken = (a) => ({ ...a, accessToken: null, refreshToken: null, idToken: null, accessTokenExpiresAt: null, refreshTokenExpiresAt: null });

/**
 * @param {{ config: object, db: import('kysely').Kysely<any>, postino: object, log: object, stato: object,
 *           inSottofondo?: (p: Promise<unknown>) => void }} opzioni
 * stato: oggetto della richiesta; stato.anagrafica (i dati della registrazione, già controllati) e stato.consensi
 * ({ marketing }) li legge l'hook che crea l'utente; stato.eventi raccoglie gli eventi di sicurezza da scrivere.
 */
export function creaAuth({ config, db, postino, log, stato, inSottofondo }){
  const accesi = new Set(config.auth.accessi);
  const https = config.auth.url.startsWith('https:');
  const fidati = [config.auth.url, ...config.origini, ...(config.auth.apple ? ['https://appleid.apple.com'] : [])];

  // le email e i loro link sono nella lingua della pagina da cui arriva la richiesta (stato.lingua)
  const casa = () => `${config.auth.url}/${stato.lingua === 'en' ? 'en/' : ''}`;
  async function mandaConferma(user, token){
    const cambio = leggiGettoneEmail(token)?.requestType === 'change-email-verification';
    await postino.invia({ a: user.email, tipo: cambio ? 'nuovo-indirizzo' : 'conferma-email',
      ...emailConferma(`${casa()}#/conferma-email/${token}`, { cambio, nome: user.name, giorni: DURATE.linkEmailGiorni, lingua: stato.lingua }) });
  }

  return betterAuth({
    appName: 'Desco',
    baseURL: config.auth.url,
    basePath: '/api/auth',
    secret: config.auth.segreto,
    trustedOrigins: fidati,
    telemetry: { enabled: false },
    rateLimit: { enabled: false },              // i limiti sono i nostri (router, blocco-accessi.js)
    logger: {
      level: 'warn',
      log: (livello, messaggio) => log[livello === 'error' ? 'errore' : 'avviso']('better-auth', { messaggio: String(messaggio).slice(0, 300) }),
    },
    onAPIError: { errorURL: `${config.auth.url}/?accesso=errore` },
    database: { db, type: 'postgres', transaction: true },
    user: {
      ...SCHEMA_AUTH.user,
      deleteUser: { enabled: false },          // DELETE /api/io, con la password
      // cambio dell'email (art. 16 GDPR): link al NUOVO indirizzo; l'email cambia quando lo si tocca. Se l'indirizzo è
      // già di un altro account il link non parte e la risposta è la stessa (non si scopre chi è iscritto). La password
      // e l'avviso al vecchio indirizzo: rotte-auth.js
      changeEmail: { enabled: true },
      // Prima di collegare Google o Apple a un account che c'è già (stessa email): l'email nascosta di Apple solo dal
      // profilo; un account non confermato passa a chi ha l'email verificata, come un account nuovo.
      async validateUserInfo({ user, source }, ctx){
        if (source?.action !== 'link-account') return;
        const provider = source?.oauth?.providerId;
        const s = await getSessionFromCtx(ctx).catch(() => null);
        if (s?.user?.id && s.user.id === user.id) return;               // dal profilo, da chi è già entrato
        if (provider === 'apple' && emailNascostaApple(user.email, source.oauth.profile)){
          stato.eventi.push({ kind: 'collegamento_rifiutato', user_id: user.id, detail: { provider: 'apple', motivo: 'email-nascosta' } });
          return { error: 'collega_dal_profilo', errorDescription: 'Con l’email nascosta di Apple il collegamento si fa dal profilo, dopo essere entrati.' };
        }
        const r = await sql`SELECT email, email_verified FROM users WHERE id = ${user.id}`.execute(db);
        const locale = r.rows[0];
        if (locale && !locale.email_verified && user.emailVerified === true && String(user.email).toLowerCase() === locale.email){
          await prendiPossesso(db, user.id, { nome: user.name });
          stato.eventi.push({ kind: 'presa_di_possesso', user_id: user.id, detail: { modo: provider } });
        }
      },
    },
    session: {
      ...SCHEMA_AUTH.session,
      expiresIn: DURATE.sessioneGiorni * 86400,
      updateAge: DURATE.rinnovoOre * 3600,
      freshAge: DURATE.frescaMinuti * 60,
      cookieCache: { enabled: false },          // ogni richiesta legge la sessione dal database (revoca immediata)
    },
    account: {
      ...SCHEMA_AUTH.account,
      updateAccountOnSignIn: false,
      // requireLocalEmailVerified: false perché l'account non confermato non si collega: lo si azzera prima (validateUserInfo)
      accountLinking: { enabled: true, trustedProviders: [], requireLocalEmailVerified: false, allowDifferentEmails: true, updateUserInfoOnLink: false },
    },
    verification: { ...SCHEMA_AUTH.verification },
    emailAndPassword: {
      enabled: accesi.has('password'),
      // dopo la registrazione si è dentro; l'email si conferma con il link, senza fermare niente (G27)
      requireEmailVerification: false,
      autoSignIn: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      resetPasswordTokenExpiresIn: DURATE.linkPasswordMinuti * 60,
      // password nuova con il link: si chiudono TUTTE le sessioni. Chi ha perso il controllo lo riprende sempre
      revokeSessionsOnPasswordReset: true,
      // il link porta alla pagina della password nuova di Desco (#/nuova-password/<gettone>), non a una rotta del
      // server: lì si sceglie la password e la si manda con il gettone (POST /api/auth/reset-password)
      async sendResetPassword({ user, token }){
        await postino.invia({ a: user.email, tipo: 'nuova-password', ...emailNuovaPassword(`${casa()}#/nuova-password/${token}`, DURATE.linkPasswordMinuti, stato.lingua) });
      },
      // l'impronta e basta: Better Auth la calcola anche negli accessi falliti (per non far capire dai tempi se l'email
      // esiste), quindi il controllo delle password compromesse sta nelle rotte che scelgono una password (rotte-auth.js)
      password: {
        hash: (password) => improntaPassword(password),
        verify: ({ hash, password }) => verificaPassword(hash, password),
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: true,
      expiresIn: DURATE.linkEmailGiorni * 86400,
      // anche qui il link porta a una pagina di Desco (#/conferma-email/<gettone>), che chiama GET /api/auth/verify-email
      // e dice com'è andata. Stesso link per la registrazione e per il nuovo indirizzo (il gettone dice quale)
      sendVerificationEmail: ({ user, token }) => mandaConferma(user, token),
    },
    socialProviders: {
      ...(config.auth.google ? { google: {
        clientId: config.auth.google.clientId, clientSecret: config.auth.google.clientSecret, prompt: 'select_account',
        mapProfileToUser: (p) => ({ name: primoNome(p.given_name || p.name), image: null }),
      } } : {}),
      // Microsoft (richiesta di Sergio del 22/12/2026): account personali (Outlook, Hotmail, Live) e di lavoro o scuola
      // («common»). Spesso non dice che l'email è confermata: allora vale come Facebook, qui sotto (link di conferma,
      // nessun collegamento da solo a un account che c'è già). Niente foto (non la chiediamo a Microsoft Graph)
      ...(config.auth.microsoft ? { microsoft: {
        clientId: config.auth.microsoft.clientId, clientSecret: config.auth.microsoft.clientSecret, tenantId: 'common',
        prompt: 'select_account', disableProfilePhoto: true,
        mapProfileToUser: (p) => ({ name: primoNome(p.given_name || String(p.name || '').trim().split(/\s+/)[0]), image: null }),
      } } : {}),
      // Facebook (richiesta di Sergio del 20/12/2026): non dice se l'email è confermata, quindi per Better Auth non lo
      // è. L'account nuovo riceve il link di conferma come chi si registra con la password (hook qui sotto), e non si
      // collega mai da solo a un account che c'è già con la stessa email (account_not_linked)
      ...(config.auth.facebook ? { facebook: {
        clientId: config.auth.facebook.clientId, clientSecret: config.auth.facebook.clientSecret, fields: ['first_name'],
        mapProfileToUser: (p) => ({ name: primoNome(p.first_name || String(p.name || '').trim().split(/\s+/)[0]), image: null }),
      } } : {}),
      ...(config.auth.apple ? { apple: {
        clientId: config.auth.apple.clientId, clientSecret: config.auth.apple.clientSecret,
        ...(config.auth.apple.bundleId ? { appBundleIdentifier: config.auth.apple.bundleId } : {}),
        // Apple manda nome e cognome insieme («Gino Bianchi»), solo al primo accesso: si tiene la prima parola, così il
        // cognome non va al tavolo (nome al tavolo = nome); il resto si chiede con «Completa i tuoi dati»
        mapProfileToUser: (p) => ({ name: primoNome(String(p.name || '').trim().split(/\s+/)[0]), image: null }),
      } } : {}),
    },
    databaseHooks: {
      user: { create: {
        async before(user){ return { data: { ...user, name: primoNome(user.name), image: null } }; },
        async after(user, ctx){
          // registrazioni chiuse dalla console (fase 6): il modulo lo dice prima (rotte-auth.js); chi arriva la prima
          // volta con Google o Apple non resta registrato e torna al sito senza account
          if (!(await leggiImpostazioni(db)).registrazioni){ await sql`DELETE FROM users WHERE id = ${user.id}`.execute(db); return; }
          // i dati della registrazione (rotte-auth.js li ha già controllati e li passa qui in stato.anagrafica)
          const a = stato.anagrafica;
          if (a) await sql`UPDATE users SET last_name = ${a.cognome}, birth_date = ${a.nascita}::date, sex = ${a.sesso}, nationality = ${a.nazionalita}, city = ${a.citta}
                           WHERE id = ${user.id}`.execute(db);
          await db.insertInto('profiles').values({ user_id: user.id, display_name: nomeAlTavolo(user.name) })
            .onConflict((oc) => oc.column('user_id').doNothing()).execute();
          if (stato.consensi) await db.insertInto('consents').values(righeConsensi(user.id, stato.consensi))
            .onConflict((oc) => oc.columns(['user_id', 'kind', 'version']).doNothing()).execute();
          stato.eventi.push({ kind: 'registrazione', user_id: user.id, detail: { modo: modoDa(ctx?.path) } });
          // arrivato da un fornitore che non conferma l'email (Facebook): il link di conferma, come dopo «Registrati»
          if (!user.emailVerified && String(ctx?.path || '').startsWith('/callback/')){
            try {
              const gettone = await createEmailVerificationToken(ctx?.context?.secret || config.auth.segreto, user.email, undefined, DURATE.linkEmailGiorni * 86400, { userId: user.id });
              await mandaConferma(user, gettone);
            } catch (e){ log.avviso('conferma-email', { messaggio: String(e?.message || e).slice(0, 200) }); }
          }
        },
      } },
      // un account sospeso dalla console non tiene sessioni nuove (password giusta, Google, Apple): la sessione appena
      // nata si cancella. «after» gira dopo la transazione di Better Auth, così la domanda non aspetta una connessione
      // occupata. rotte-auth.js trasforma l'accesso con la password in «account sospeso». to_jsonb: la stessa domanda
      // vale con e senza la colonna (prima della migrazione 0011 risponde «vuoto» e si entra come prima).
      session: { create: { async after(s){
        const r = await sql`SELECT to_jsonb(u) ->> 'suspended_at' AS sospeso FROM users u WHERE u.id = ${s.userId}`.execute(db);
        if (r.rows[0]?.sospeso) await sql`DELETE FROM sessions WHERE id = ${s.id}`.execute(db);
      } } },
      account: {
        create: { async before(a){ return { data: a.providerId === 'credential' ? a : senzaToken(a) }; } },
        update: { async before(a){ return { data: senzaToken(a) }; } },
      },
    },
    advanced: {
      // resta «tavolata» (nome vecchio del prodotto): cambiarlo farebbe uscire dall'account chi è dentro
      cookiePrefix: 'tavolata',
      useSecureCookies: https,
      defaultCookieAttributes: { sameSite: 'lax', httpOnly: true, secure: https },
      ipAddress: { disableIpTracking: true },  // l'IP non va nelle sessioni
      ...(inSottofondo ? { backgroundTasks: { handler: inSottofondo } } : {}),
    },
  });
}

function modoDa(percorso = ''){
  if (percorso.startsWith('/sign-up')) return 'password';
  if (percorso.startsWith('/callback/')) return percorso.slice('/callback/'.length) || 'oauth';
  return 'altro';
}

/** Ruoli in più dell'utente (oltre a «utente»). */
export async function ruoliDi(db, userId){
  const r = await sql`SELECT role_id FROM user_roles WHERE user_id = ${userId}`.execute(db);
  return r.rows.map((x) => x.role_id);
}
