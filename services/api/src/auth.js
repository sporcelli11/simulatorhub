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
// - automatico solo se il provider dice che l'email è verificata E l'account che c'è già ha l'email verificata
//   (requireLocalEmailVerified: così chi registra l'email di un altro con una password non si prende l'account
//   quando il vero titolare entra con Google: «pre-hijacking»);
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
  frescaMinuti: 10,            // per cancellare l'account serve essere entrati da poco
  codiceMinuti: 10,            // validità di un codice via email
  tentativiCodice: 5,          // tentativi per ogni codice
});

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
    appName: 'Tavolata',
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
      async validateUserInfo({ user, source }, ctx){
        if (source?.action !== 'link-account' || source?.oauth?.providerId !== 'apple') return;
        if (!emailNascostaApple(user.email, source.oauth.profile)) return;
        const s = await getSessionFromCtx(ctx).catch(() => null);
        if (s?.user?.id && s.user.id === user.id) return;               // dal profilo, da chi è già entrato
        stato.eventi.push({ kind: 'collegamento_rifiutato', user_id: user.id, detail: { provider: 'apple', motivo: 'email-nascosta' } });
        return { error: 'collega_dal_profilo', errorDescription: 'Con l’email nascosta di Apple il collegamento si fa dal profilo, dopo essere entrati.' };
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
      accountLinking: { enabled: true, trustedProviders: [], requireLocalEmailVerified: true, allowDifferentEmails: true, updateUserInfoOnLink: false },
    },
    verification: { ...SCHEMA_AUTH.verification },
    emailAndPassword: {
      enabled: accesi.has('password'),
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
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
