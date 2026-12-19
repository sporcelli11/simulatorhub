// Aiuto per le prove degli account (npm run test:db): l'API vera (router + Better Auth + Postgres) con un «browser»
// che tiene i cookie, e i servizi esterni finti: Pwned Passwords, Turnstile, i token di Google e Apple.
// Le chiamate ai servizi esterni non escono mai dalla macchina: fetch è sostituito (globale, per Better Auth, e
// iniettato, per Turnstile e Pwned Passwords) e una chiamata non prevista fa fallire la prova.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { apiPer } from '../../services/api/src/index.js';
import { postaInviata } from '../../services/api/src/email.js';
import { TURNSTILE_PROVA } from '../../services/api/src/config.js';

export const SITO = 'http://localhost:8787';
export const SEGRETO = 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe';
export const CHIAVE_CANCELLAZIONI = 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz';
export const GETTONE_PROVA = 'XXXX.DUMMY.TOKEN.XXXX';
/** Password che il finto Pwned Passwords dà per compromessa. */
export const PASSWORD_COMPROMESSA = 'passwordpassword';   // 16 caratteri: arriva fino al controllo delle violazioni

const sha1 = (s) => createHash('sha1').update(s.normalize('NFKC'), 'utf8').digest('hex').toUpperCase();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
/** Un id_token (firmato per finta: nel flusso con il codice Better Auth lo legge, la firma la garantisce il canale TLS). */
export const idToken = (claims) => `${b64({ alg: 'RS256', kid: 'prova', typ: 'JWT' })}.${b64({ iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 600, ...claims })}.${randomBytes(16).toString('base64url')}`;

/**
 * Servizi esterni finti. `profili` decide che cosa rispondono Google e Apple al prossimo scambio del codice:
 *   provider.prossimo.google = { sub, email, email_verified, given_name, name }
 */
export function servizioEsterni(){
  const chiamate = [];
  const prossimo = { google: null, apple: null };
  const turnstile = { risposta: null };       // null: comportamento delle chiavi di prova
  async function finto(url, init = {}){
    const u = new URL(url instanceof URL ? url.href : typeof url === 'string' ? url : url.url);
    chiamate.push(u.host + u.pathname);
    if (u.host === 'api.pwnedpasswords.com'){
      const prefisso = u.pathname.split('/').pop();
      const compromessa = sha1(PASSWORD_COMPROMESSA);
      let righe = Array.from({ length: 5 }, (_, i) => `${'0'.repeat(34)}${i}:0`);          // riempimento
      if (prefisso === compromessa.slice(0, 5)) righe.push(`${compromessa.slice(5)}:2512`);
      return new Response(righe.join('\r\n'), { status: 200 });
    }
    if (u.host === 'challenges.cloudflare.com'){
      const corpo = JSON.parse(init.body);
      const ok = turnstile.risposta ?? (corpo.secret === TURNSTILE_PROVA.segreto && corpo.response === GETTONE_PROVA);
      return Response.json(ok ? { success: true, hostname: 'example.com' } : { success: false, 'error-codes': ['invalid-input-response'] });
    }
    if (u.host === 'oauth2.googleapis.com' || u.host === 'appleid.apple.com'){
      const quale = u.host === 'oauth2.googleapis.com' ? 'google' : 'apple';
      const p = prossimo[quale];
      if (!p) return Response.json({ error: 'invalid_grant' }, { status: 400 });
      prossimo[quale] = null;
      const iss = quale === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com';
      return Response.json({ access_token: `at-${randomBytes(6).toString('hex')}`, refresh_token: `rt-${randomBytes(6).toString('hex')}`, token_type: 'Bearer', expires_in: 3600, scope: 'openid email profile', id_token: idToken({ iss, aud: quale === 'google' ? 'google-id' : 'apple-id', ...p }) });
    }
    throw new Error(`chiamata esterna non prevista nelle prove: ${u.host}${u.pathname}`);
  }
  return { fetch: finto, chiamate, prossimo, turnstile };
}

export function envProva(urlApp, extra = {}){
  return {
    APP_ENV: 'prova', ACCOUNTS: 'accesi', AUTH_URL: SITO, AUTH_SECRET: SEGRETO, CANCELLAZIONI_CHIAVE: CHIAVE_CANCELLAZIONI, DATABASE_URL: urlApp,
    EMAIL_PROVIDER: 'registro', ACCESSI: 'password,google,apple',
    GOOGLE_CLIENT_ID: 'google-id', GOOGLE_CLIENT_SECRET: 'google-segreto', APPLE_CLIENT_ID: 'apple-id', APPLE_CLIENT_SECRET: 'apple-segreto',
    TURNSTILE: 'acceso', TURNSTILE_SITE_KEY: TURNSTILE_PROVA.sito, TURNSTILE_SECRET_KEY: TURNSTILE_PROVA.segreto, HIBP: 'acceso',
    ...extra,
  };
}

/** L'API di prova: un router nuovo (limiti in memoria suoi), fetch finto anche globale (Better Auth usa quello). */
export function apiDiProva(esterni, { registro = [] } = {}){
  const orologio = { scarto: 0 };         // i limiti di frequenza in memoria seguono questo orologio
  const api = apiPer('node', { fetch: esterni.fetch, scrivi: (r) => registro.push(JSON.parse(r)), adesso: () => Date.now() + orologio.scarto });
  const originale = globalThis.fetch;
  globalThis.fetch = (url, init) => esterni.fetch(url, init);
  return { api, registro, avanti: (ms = 61_000) => { orologio.scarto += ms; }, ripristina: () => { globalThis.fetch = originale; } };
}

let ipSeguente = 1;
/** Un browser: cookie, origine del sito, IP suo (i limiti per IP non si sommano fra le prove). */
export class Browser {
  constructor(api, env){ this.api = api; this.env = env; this.cookie = new Map(); this.ip = `198.51.100.${ipSeguente++ % 250}`; this.attese = []; }
  async chiedi(percorso, { metodo = 'GET', corpo, modulo, origine = SITO, intestazioni = {}, senzaCookie = false } = {}){
    const h = new Headers({ ...intestazioni });
    // senzaCookie: un POST che arriva da un altro sito (Apple in form_post) non porta i cookie SameSite=Lax
    if (this.cookie.size && !senzaCookie) h.set('cookie', [...this.cookie].map(([k, v]) => `${k}=${v}`).join('; '));
    if (origine && metodo !== 'GET') h.set('origin', origine);
    let body;
    if (corpo !== undefined){ h.set('content-type', 'application/json'); body = JSON.stringify(corpo); }
    if (modulo){ h.set('content-type', 'application/x-www-form-urlencoded'); body = new URLSearchParams(modulo).toString(); }
    const url = percorso.startsWith('http') ? percorso : SITO + percorso;
    const r = await this.api.fetch(new Request(url, { method: metodo, headers: h, body, redirect: 'manual' }), this.env, { ip: this.ip, waitUntil: (p) => this.attese.push(p) });
    await Promise.allSettled(this.attese.splice(0));
    for (const c of r.headers.getSetCookie()){
      const [coppia, ...attributi] = c.split(';');
      const i = coppia.indexOf('=');
      const nome = coppia.slice(0, i).trim(), valore = coppia.slice(i + 1).trim();
      if (!valore || attributi.some((a) => /max-age=0\b/i.test(a.trim()))) this.cookie.delete(nome); else this.cookie.set(nome, valore);
    }
    return r;
  }
  async json(percorso, opzioni){ const r = await this.chiedi(percorso, opzioni); return { status: r.status, corpo: await r.json().catch(() => null), r }; }
}

/** L'ultima email mandata a un indirizzo (modo «registro»), se c'è. */
export const ultimaEmail = (email, tipo) => [...postaInviata].reverse().find((x) => x.a === email && (!tipo || x.tipo === tipo)) || null;
/** Il gettone dell'ultimo link mandato a un indirizzo: «conferma-email» (anche per il nuovo indirizzo) o «nuova-password». */
export function ultimoLink(email, pagina = 'conferma-email'){
  const m = [...postaInviata].reverse().find((x) => x.a === email && x.testo.includes(`#/${pagina}/`));
  return m?.testo.match(new RegExp(`#/${pagina}/([A-Za-z0-9._-]+)`))?.[1] ?? null;
}

export const consensi = { privacy: true, termini: true };
/** I dati di una registrazione che va bene (G27): si cambia solo quello che serve alla prova. */
export const datiRegistrazione = (extra = {}) => ({
  nome: 'Anna Maria', cognome: 'Rossi', nascita: '1990-05-12', sesso: 'femmina', nazionalita: 'IT', citta: 'Bologna',
  email: 'anna@esempio.it', password: 'una frase lunga e mia', consensi, turnstile: GETTONE_PROVA, ...extra,
});

/**
 * Il giro completo con Google o Apple: avvio dal sito → (provider finto) → ritorno. Restituisce la risposta finale
 * (302). collega: dal profilo (link-social); nome: il modulo che Apple manda solo al primo accesso.
 */
export async function entraCon(b, esterni, provider, profilo, { collega = false, nome } = {}){
  const avvio = await b.json(collega ? '/api/auth/link-social' : '/api/auth/sign-in/social', { metodo: 'POST', corpo: { provider, callbackURL: '/' } });
  assert.equal(avvio.status, 200, JSON.stringify(avvio.corpo));
  const u = new URL(avvio.corpo.url);
  assert.equal(u.searchParams.get('redirect_uri'), `${SITO}/api/auth/callback/${provider}`, 'ritorno costruito da AUTH_URL');
  const state = u.searchParams.get('state');
  esterni.prossimo[provider] = profilo;
  if (provider === 'apple'){
    // Apple torna con un modulo in POST da appleid.apple.com: il browser non manda i cookie (SameSite=Lax)
    const modulo = { code: 'codice-apple', state, ...(nome ? { user: JSON.stringify({ name: nome }) } : {}) };
    const post = await b.chiedi('/api/auth/callback/apple', { metodo: 'POST', modulo, origine: 'https://appleid.apple.com', senzaCookie: true });
    assert.equal(post.status, 302);
    return b.chiedi(post.headers.get('location'));
  }
  return b.chiedi(`/api/auth/callback/${provider}?code=codice-google&state=${encodeURIComponent(state)}`);
}
export const erroreDi = (r) => new URL(r.headers.get('location'), SITO).searchParams.get('error');

/** Registra un account con i dati di datiRegistrazione (nome al tavolo = nome) e, se conferma, tocca il link
 *  dell'email. Il browser resta dentro (dopo la registrazione si è già entrati, G27). → il corpo della registrazione */
export async function registraConLink(b, email, { nome = 'Anna', conferma = true, ...extra } = {}){
  const r = await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: datiRegistrazione({ email, nome, ...extra }) });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  if (conferma){
    const c = await b.json(`/api/auth/verify-email?token=${ultimoLink(email)}`);
    assert.equal(c.status, 200, JSON.stringify(c.corpo));
  }
  return r.corpo;
}
