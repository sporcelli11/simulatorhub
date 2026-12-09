// Account con Better Auth: un'istanza PER RICHIESTA, sopra il client Postgres della richiesta (servizi.js), chiusa a
// fine richiesta. Niente stato globale fra richieste nel Worker.
//
// Che cosa è acceso (decisioni dell'utente G10 del 04/12/2026, docs/DECISIONI.md):
// - email + nome utente + password, con l'email verificata da un codice di 6 cifre;
// - codice di 6 cifre via email (plugin emailOTP): verifica dell'email, nuova password, entrare senza password;
// - Google e Apple (OAuth). Facebook no, passkey dopo.
// Ogni modo si accende con ACCESSI (config.js). Plugin: solo username ed emailOTP (niente admin, organizzazioni,
// chiavi API, anonymous: gli ospiti non creano righe).
//
// Collegamento degli account (stessa email da due modi di entrare):
// - automatico solo se il provider dice che l'email è verificata (Google, Apple);
// - se l'account che c'è già NON ha l'email confermata, chi entra con Google o Apple (email verificata) ne prende
//   possesso come di un account nuovo (prendiPossesso, qui sotto): tutto ciò che c'era l'ha messo qualcuno che non ha
//   mai dimostrato di avere l'email («pre-hijacking»). Lo stesso con il codice via email e con la nuova password
//   scelta con il codice (rotte-auth.js);
// - con l'email nascosta di Apple (…@privaterelay.appleid.com) MAI automatico: solo dal profilo, da chi è già entrato
//   (user.validateUserInfo qui sotto; prova in test/db/auth-oauth.db-test.mjs);
// - dal profilo (link-social) anche con un'email diversa: lo chiede chi è già entrato, che controlla tutti e due.
//
// Dati minimi: dei provider teniamo solo l'identificativo (account_id) e l'email; nome = solo il nome di battesimo,
// niente foto; i token di Google e Apple non si salvano (non chiamiamo le loro API).
import { betterAuth } from 'better-auth';
import { getSessionFromCtx } from 'better-auth/api';
import { username } from 'better-auth/plugins/username';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { sql } from 'kysely';
import { improntaPassword, verificaPassword, PASSWORD_MIN, PASSWORD_MAX } from './password.js';
import { emailCodice } from './email.js';
import { righeConsensi } from './consensi.js';

/** Nomi delle tabelle e delle colonne (migrazione 0001) per i modelli di Better Auth. */
export const SCHEMA_AUTH = Object.freeze({
  user: { modelName: 'users', fields: { emailVerified: 'email_verified', createdAt: 'created_at', updatedAt: 'updated_at' } },
  session: { modelName: 'sessions', fields: { userId: 'user_id', expiresAt: 'expires_at', ipAddress: 'ip_address', userAgent: 'user_agent', createdAt: 'created_at', updatedAt: 'updated_at' } },
  account: { modelName: 'auth_accounts', fields: { userId: 'user_id', accountId: 'account_id', providerId: 'provider_id', accessToken: 'access_token', refreshToken: 'refresh_token', idToken: 'id_token', accessTokenExpiresAt: 'access_token_expires_at', refreshTokenExpiresAt: 'refresh_token_expires_at', createdAt: 'created_at', updatedAt: 'updated_at' } },
  verification: { modelName: 'verifications', fields: { expiresAt: 'expires_at', createdAt: 'created_at', updatedAt: 'updated_at' } },
  usernameUser: { fields: { displayUsername: 'display_username' } },
});

export const DURATE = Object.freeze({
  sessioneGiorni: 30,          // poi si rientra
  rinnovoOre: 24,              // la scadenza si sposta al più una volta al giorno
  frescaMinuti: 10,            // per cancellare l'account o cambiarne l'email serve essere entrati da poco
  codiceMinuti: 10,            // validità di un codice via email
  tentativiCodice: 5,          // tentativi per ogni codice
});

/** La sessione è stata aperta da meno di DURATE.frescaMinuti? (cancellare l'account, cambiarne l'email: chi trova un
 * telefono sbloccato non può farlo senza rientrare). */
export const sessioneFresca = (sessione, adesso = Date.now()) => adesso - new Date(sessione?.createdAt).getTime() < DURATE.frescaMinuti * 60_000;

const NOME_UTENTE = /^[A-Za-z0-9_.]+$/;
const CONTROLLO = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩<>]/g;

/** Solo il nome di battesimo (prima parola), ripulito e corto: è l'unico dato del nome che teniamo. */
export function primoNome(nome){
  return String(nome || '').replace(CONTROLLO, '').trim().split(/\s+/)[0]?.slice(0, 32) || '';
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
 * Chi ha davvero l'email prende possesso di un account che NON era confermato (entrato con Google o Apple con l'email
 * verificata, con il codice via email, o scegliendo una nuova password con il codice): si tratta come un account
 * nuovo. Si chiudono le sessioni, si tolgono i modi di entrare messi da altri (la password solo se non l'ha appena
 * scelta il titolare), si azzerano nome utente, nome, profilo e preferenze, si cancellano i consensi (si chiedono di
 * nuovo). Partite e statistiche non ci sono: il tavolo le scrive solo per account confermati (D5).
 * @param {import('kysely').Kysely<any>} db
 * @param {string} userId
 * @param {{ chiudiSessioni?: boolean, tieniPassword?: boolean, nome?: string }} [o]
 */
export async function prendiPossesso(db, userId, { chiudiSessioni = true, tieniPassword = false, nome = '' } = {}){
  const nomeVero = primoNome(nome);
  await db.transaction().execute(async (t) => {
    const { email } = (await sql`SELECT email FROM users WHERE id = ${userId} FOR UPDATE`.execute(t)).rows[0] || {};
    if (!email) return;
    // codici ancora validi chiesti per questa email prima della presa di possesso (anche quello della registrazione)
    await sql`DELETE FROM verifications WHERE identifier = ANY(${['sign-in', 'email-verification', 'forget-password'].map((x) => `${x}-otp-${email}`)})`.execute(t);
    if (chiudiSessioni) await sql`DELETE FROM sessions WHERE user_id = ${userId}`.execute(t);
    await sql`DELETE FROM auth_accounts WHERE user_id = ${userId} AND (${!tieniPassword} OR provider_id <> 'credential')`.execute(t);
    await sql`UPDATE users SET username = NULL, display_username = NULL, name = ${nomeVero}, image = NULL, updated_at = now() WHERE id = ${userId}`.execute(t);
    await sql`DELETE FROM consents WHERE user_id = ${userId}`.execute(t);
    await sql`DELETE FROM profiles WHERE user_id = ${userId}`.execute(t);
    await sql`INSERT INTO profiles (user_id, display_name) VALUES (${userId}, ${nomeAlTavolo(nomeVero)})`.execute(t);
  });
}

/** Codici via email ancora validi di un account (l'identificativo contiene l'email; per il cambio dell'email l'id e il
 * nuovo indirizzo) e stati OAuth in corso (contengono l'id). Per la cancellazione e per l'account non confermato tolto
 * dal cambio dell'email. */
export async function togliCodici(db, userId, email){
  const codici = ['sign-in', 'email-verification', 'forget-password'].map((tipo) => `${tipo}-otp-${email}`);
  await sql`DELETE FROM verifications WHERE identifier = ANY(${codici}) OR starts_with(identifier, ${`change-email-otp-${userId}:`})
            OR strpos(value, ${userId}) > 0`.execute(db);
}

/** Identificativo del codice per il cambio dell'email (lo stesso di Better Auth, plugin emailOTP). */
export const idCodiceCambio = (userId, nuova) => `change-email-otp-${userId}:${nuova}`;

/** Impronta di un codice come la salva Better Auth con storeOTP: 'hashed' (SHA-256 in base64url senza «=»): un codice
 * scritto da noi lo controlla Better Auth come i suoi (tentativi, scadenza). */
export async function improntaCodice(codice){
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codice)));
  return btoa(String.fromCharCode(...h)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Cambio dell'email verso un indirizzo che ha un account NON confermato (nessuno ha dimostrato di avere quell'email:
 * come per prendiPossesso, lo prende chi lo dimostra). Si chiama solo dopo il codice giusto. In una transazione:
 * l'account non confermato se ne va con tutto (sessioni, modi di entrare, profilo, consensi, codici) e l'email cambia,
 * già confermata. Se nel frattempo quell'account è stato confermato non cambia niente (null).
 * @returns {Promise<{ tolto: string|null }|null>}
 */
export async function cambiaEmailTogliendoNonConfermato(db, userId, nuova){
  return db.transaction().execute(async (t) => {
    const titolare = (await sql`SELECT id, email_verified FROM users WHERE email = ${nuova} FOR UPDATE`.execute(t)).rows[0];
    if (titolare && (titolare.email_verified || titolare.id === userId)) return null;
    if (titolare){
      await togliCodici(t, titolare.id, nuova);
      await sql`DELETE FROM users WHERE id = ${titolare.id}`.execute(t);          // il resto va via in cascata
    }
    const r = await sql`UPDATE users SET email = ${nuova}, email_verified = true, updated_at = now() WHERE id = ${userId} RETURNING id`.execute(t);
    return r.rows.length ? { tolto: titolare?.id ?? null } : null;
  });
}

/** Lo stato dell'account con questa email, se c'è (per capire se chi entra ne prende possesso). */
export async function contoDaEmail(db, email){
  const r = await sql`SELECT id, email_verified FROM users WHERE email = ${String(email || '').trim().toLowerCase()}`.execute(db);
  return r.rows[0] ? { id: r.rows[0].id, confermato: r.rows[0].email_verified } : null;
}

const senzaToken = (a) => ({ ...a, accessToken: null, refreshToken: null, idToken: null, accessTokenExpiresAt: null, refreshTokenExpiresAt: null });

/**
 * @param {{ config: object, db: import('kysely').Kysely<any>, postino: object, log: object, stato: object,
 *           inSottofondo?: (p: Promise<unknown>) => void }} opzioni
 * stato: oggetto della richiesta; stato.consensi (versioni accettate nella registrazione) lo legge l'hook che crea
 * il profilo; stato.eventi raccoglie gli eventi di sicurezza da scrivere.
 */
export function creaAuth({ config, db, postino, log, stato, inSottofondo }){
  const accesi = new Set(config.auth.accessi);
  const https = config.auth.url.startsWith('https:');
  const fidati = [config.auth.url, ...config.origini, ...(config.auth.apple ? ['https://appleid.apple.com'] : [])];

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
      deleteUser: { enabled: false },          // DELETE /api/io, con la nuova verifica
      changeEmail: { enabled: false },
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
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      // nuova password con il codice: si chiudono TUTTE le sessioni, anche sugli account confermati. Chi ha perso il
      // controllo (per esempio ha dato un codice a qualcuno) lo riprende sempre (test/db/auth.db-test.mjs)
      revokeSessionsOnPasswordReset: true,
      // l'impronta e basta: Better Auth la calcola anche negli accessi falliti (per non far capire dai tempi se l'email
      // esiste), quindi il controllo delle password compromesse sta nelle rotte che scelgono una password (rotte-auth.js)
      password: {
        hash: (password) => improntaPassword(password),
        verify: ({ hash, password }) => verificaPassword(hash, password),
      },
    },
    emailVerification: { sendOnSignUp: true, sendOnSignIn: true, autoSignInAfterVerification: true, expiresIn: DURATE.codiceMinuti * 60 },
    socialProviders: {
      ...(config.auth.google ? { google: {
        clientId: config.auth.google.clientId, clientSecret: config.auth.google.clientSecret, prompt: 'select_account',
        mapProfileToUser: (p) => ({ name: primoNome(p.given_name || p.name), image: null }),
      } } : {}),
      ...(config.auth.apple ? { apple: {
        clientId: config.auth.apple.clientId, clientSecret: config.auth.apple.clientSecret,
        ...(config.auth.apple.bundleId ? { appBundleIdentifier: config.auth.apple.bundleId } : {}),
        mapProfileToUser: (p) => ({ name: primoNome(p.name), image: null }),
      } } : {}),
    },
    plugins: [
      username({
        minUsernameLength: 3, maxUsernameLength: 20,
        usernameValidator: (u) => NOME_UTENTE.test(u),
        displayUsernameValidator: (u) => NOME_UTENTE.test(u) && u.length <= 20,
        schema: { user: SCHEMA_AUTH.usernameUser },
      }),
      emailOTP({
        otpLength: 6,
        expiresIn: DURATE.codiceMinuti * 60,
        allowedAttempts: DURATE.tentativiCodice,
        storeOTP: 'hashed',
        disableSignUp: !accesi.has('codice'),
        overrideDefaultEmailVerification: true,
        // cambio dell'email (art. 16 GDPR): codice al NUOVO indirizzo; se l'indirizzo è di un altro account confermato
        // il codice non parte e la risposta è la stessa (non si scopre chi è iscritto). Account non confermato su quel
        // indirizzo e avviso al vecchio: rotte-auth.js
        changeEmail: { enabled: true, verifyCurrentEmail: false },
        async sendVerificationOTP({ email, otp, type }){
          await postino.invia({ a: email, tipo: type, ...emailCodice(type, otp) });
        },
      }),
    ],
    databaseHooks: {
      user: { create: {
        async before(user){ return { data: { ...user, name: primoNome(user.name), image: null } }; },
        async after(user, ctx){
          await db.insertInto('profiles').values({ user_id: user.id, display_name: nomeAlTavolo(user.displayUsername, user.username, user.name) })
            .onConflict((oc) => oc.column('user_id').doNothing()).execute();
          if (stato.consensi) await db.insertInto('consents').values(righeConsensi(user.id)).onConflict((oc) => oc.columns(['user_id', 'kind', 'version']).doNothing()).execute();
          stato.eventi.push({ kind: 'registrazione', user_id: user.id, detail: { modo: modoDa(ctx?.path) } });
        },
      } },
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
  if (percorso.includes('email-otp')) return 'codice';
  if (percorso.startsWith('/callback/')) return percorso.slice('/callback/'.length) || 'oauth';
  return 'altro';
}

/** Ruoli in più dell'utente (oltre a «utente»). */
export async function ruoliDi(db, userId){
  const r = await sql`SELECT role_id FROM user_roles WHERE user_id = ${userId}`.execute(db);
  return r.rows.map((x) => x.role_id);
}
