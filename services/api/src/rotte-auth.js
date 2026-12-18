// Rotte di Better Auth sotto /api/auth/: SOLO quelle elencate qui (tutte le altre di Better Auth rispondono 404).
// Ogni rotta passa prima dal router (limiti per IP, Origin, tipo e dimensione del corpo, sessione e permesso) e poi
// dai controlli di questa tabella:
//   modo       · il modo di entrare deve essere acceso (ACCESSI), altrimenti 404
//   turnstile  · registrazione e richieste di codici: verifica lato server del gettone del widget
//   prima/dopo · contatori per account (blocco dopo troppe password sbagliate, codici per email all'ora),
//                password compromesse (Have I Been Pwned), consensi della registrazione, eventi di sicurezza
// Il corpo che arriva a Better Auth è quello del client senza i nostri campi (turnstile, consensi).
// Contratto per l'interfaccia: docs/piattaforma/08-api.md.
import { z } from 'zod';
import { generateRandomString } from 'better-auth/crypto';
import { PUBBLICO } from './permessi.js';
import { errore, tipoDi, json } from './http.js';
import { schemaConsensi } from './consensi.js';
import { verificaTurnstile } from './turnstile.js';
import { volteCompromessa } from './password.js';
import { chiaveConto, bloccato, segnaErrore, azzera, contaUso } from './blocco-accessi.js';
import { prendiPossesso, contoDaEmail, sessioneFresca, DURATE, idCodiceCambio, improntaCodice, cambiaEmailTogliendoNonConfermato } from './auth.js';
import { emailCambiata, emailCodice } from './email.js';

const BASE = '/api/auth';
const PROVIDER = z.enum(['google', 'apple']);
const testoCorto = (max) => z.string().max(max);

const schemaRegistrazione = z.looseObject({
  email: testoCorto(254), password: testoCorto(256), username: z.string().min(3).max(20),
  name: testoCorto(64).optional(), consensi: schemaConsensi, turnstile: testoCorto(2048).optional(),
});
const schemaEntraEmail = z.looseObject({ email: testoCorto(254), password: testoCorto(256) });
const schemaEntraNome = z.looseObject({ username: testoCorto(40), password: testoCorto(256) });
const schemaCodice = z.looseObject({ email: testoCorto(254), type: z.enum(['sign-in', 'email-verification', 'forget-password']), turnstile: testoCorto(2048).optional() });
const schemaEmailTurnstile = z.looseObject({ email: testoCorto(254), turnstile: testoCorto(2048).optional() });
const schemaSocial = z.looseObject({ provider: PROVIDER });
const schemaNuovaPassword = z.looseObject({ newPassword: testoCorto(256) });
const schemaReimposta = z.looseObject({ email: testoCorto(254), password: testoCorto(256) });
const schemaEntraCodice = z.looseObject({ email: testoCorto(254), otp: testoCorto(12) });
const schemaChiediEmail = z.looseObject({ newEmail: testoCorto(254), turnstile: testoCorto(2048).optional() });
const schemaCambiaEmail = z.looseObject({ newEmail: testoCorto(254), otp: testoCorto(12) });

const modoAcceso = (config, modo) => config.auth.accessi.includes(modo);

/** Passa la richiesta a Better Auth (stesso indirizzo, stesse intestazioni) con il corpo ripulito. */
async function inoltra(c){
  const h = new Headers(c.request.headers);
  h.delete('content-length');
  let body;
  if (c.metodo !== 'GET'){
    if (!c.testo || tipoDi(c.request) === 'application/json'){
      const { turnstile: _t, consensi: _c, ...resto } = c.corpo || {};
      body = JSON.stringify(resto);
      h.set('content-type', 'application/json');
    } else body = c.testo;                                    // modulo (ritorno di Apple in form_post)
  }
  return c.servizi.auth.handler(new Request(c.request.url, { method: c.metodo, headers: h, body }));
}

/**
 * @param {string} metodo @param {string} sotto percorso sotto /api/auth
 * @param {{ permesso?: string, limite?: 'api'|'sensibile', modo?: string|((c: object) => string|null), corpo?: object,
 *           turnstile?: boolean, prima?: (c: object) => Promise<any>, dopo?: (c: object, r: Response, x: any) => Promise<Response|void>,
 *           tipi?: string[], origini?: string[] }} [o]
 * dopo può restituire un'altra risposta al posto di quella di Better Auth (cambio dell'email verso un account non
 * confermato).
 */
function rotta(metodo, sotto, o = {}){
  return {
    metodo, percorso: BASE + sotto, permesso: o.permesso || PUBBLICO, limite: o.limite || 'sensibile', account: true,
    corpo: o.corpo, tipi: o.tipi, origini: o.origini,
    async gestore(c){
      const modo = typeof o.modo === 'function' ? o.modo(c) : o.modo;
      if (modo && !modoAcceso(c.config, modo)) throw errore('non-trovato');
      if (o.turnstile){
        const v = await verificaTurnstile(c.config, c.corpo.turnstile, { fetch: c.servizi.fetch, log: c.log });
        if (!v.ok){ c.log.avviso('turnstile-rifiutato', { rotta: sotto, motivo: v.motivo }); throw errore('verifica-umana'); }
      }
      const x = o.prima ? await o.prima(c) : undefined;
      const r = await inoltra(c);
      const altra = o.dopo ? await o.dopo(c, r, x) : undefined;
      return altra instanceof Response ? altra : r;
    },
  };
}

// ── controlli prima e dopo ─────────────────────────────────────────────────────────────────────────────────────

/** Password già uscita in violazioni note (k-anonimità: esce solo l'inizio dello SHA-1). Se il servizio non
 * risponde si va avanti (lo si scrive nel registro): non deve impedire di registrarsi. */
const controllaPassword = (campo) => async (c) => {
  if (!c.config.passwordCompromesse) return;
  let volte = 0;
  try { volte = await volteCompromessa(c.corpo[campo], { fetch: c.servizi.fetch }); }
  catch (e){ c.log.avviso('pwned-passwords-non-raggiungibile', { nome: e?.name }); }
  if (volte > 0) throw errore('dati-non-validi', { campi: [{ campo, messaggio: 'compromessa' }] },
    'Questa password compare in violazioni di altri siti: scegline un’altra.');
};

/** Account bloccato dopo troppe password sbagliate (vale anche per email inesistenti: non si capisce chi c'è). */
const controllaBlocco = (campo) => async (c) => {
  const chiave = await chiaveConto('accesso', c.corpo[campo], c.config.auth.segreto);
  if (await bloccato(c.servizi.db, chiave)){ c.servizi.evento('accesso_bloccato'); throw errore('bloccato'); }
  return chiave;
};
async function contaEsito(c, r, chiave){
  if (r.status === 401){ if (await segnaErrore(c.servizi.db, chiave)) c.servizi.evento('blocco_account'); }
  else if (r.ok) await azzera(c.servizi.db, chiave);
}

/** Al più 5 codici all'ora per la stessa email (per il cambio dell'email: il nuovo indirizzo). */
async function limiteCodici(c, campo = 'email'){
  const chiave = await chiaveConto('codici', c.corpo[campo], c.config.auth.segreto);
  if (!(await contaUso(c.servizi.db, chiave))){ c.log.avviso('codici-troppi'); throw errore('troppe-richieste', { riprovaTra: 3600 }); }
}

/** Cambio dell'email, primo passo: sessione fresca (come per cancellare l'account: chi trova un telefono sbloccato
 * non si porta via l'account cambiandone l'email), poi gli stessi limiti degli altri codici. */
async function chiediCambioEmail(c){
  if (!sessioneFresca(c.sessione)) throw errore('riverifica', { minuti: DURATE.frescaMinuti });
  await limiteCodici(c, 'newEmail');
}

/** Un'email che parte in sottofondo (nel Worker con waitUntil); se non parte lo si scrive nel registro, senza
 * indirizzi. */
async function spedisci(c, messaggio, cosa){
  const invio = c.servizi.postino.invia(messaggio).catch((e) => c.log.errore(cosa, { codice: e?.code || e?.name || 'sconosciuto' }));
  if (c.servizi.inSottofondo) c.servizi.inSottofondo(invio); else await invio;
}

/** Cambio dell'email, primo passo fatto. La risposta resta sempre quella di Better Auth ({ success: true }), in tutti
 * e tre i casi: indirizzo libero (Better Auth manda il codice), di un account confermato (nessun codice), di un
 * account NON confermato. In quest'ultimo caso Better Auth non manda il codice: lo si manda qui, salvato come i suoi
 * (stesso identificativo, impronta, scadenza, tentativi), perché nessuno ha dimostrato di avere quell'email (come per
 * la presa di possesso). Con il codice giusto quell'account se ne va (cambioEmailFatto). */
async function codiceCambioEmail(c, r){
  if (!r.ok) return;
  c.servizi.evento('cambio_email_chiesto', c.utente.id);
  const nuova = c.corpo.newEmail.toLowerCase();
  const conto = await contoDaEmail(c.servizi.db, nuova);
  if (!conto || conto.confermato || conto.id === c.utente.id) return;
  const codice = generateRandomString(6, '0-9');
  const { internalAdapter } = await c.servizi.auth.$context;
  await internalAdapter.createVerificationValue({
    identifier: idCodiceCambio(c.utente.id, nuova), value: `${await improntaCodice(codice)}:0`,
    expiresAt: new Date(Date.now() + DURATE.codiceMinuti * 60_000),
  });
  await spedisci(c, { a: nuova, tipo: 'change-email', ...emailCodice('change-email', codice) }, 'codice-cambio-email-non-inviato');
}

/** Cambio dell'email, secondo passo. Se il nuovo indirizzo ha un altro account, Better Auth controlla il codice e,
 * se è giusto, risponde «Email already in use» senza cambiare niente: se quell'account NON è confermato, qui se ne va
 * (in una transazione con il cambio: cambiaEmailTogliendoNonConfermato) e la risposta diventa quella di un cambio
 * riuscito. Un codice sbagliato ha la risposta di sempre e non tocca niente. Poi, se il cambio è fatto: evento e
 * avviso al VECCHIO indirizzo (se non è stato il titolare, lo sa subito). */
async function cambioEmailFatto(c, r, vecchia){
  let risposta = r;
  if (r.status === 400 && (await r.clone().json().catch(() => null))?.message === 'Email already in use'){
    const fatto = await cambiaEmailTogliendoNonConfermato(c.servizi.db, c.utente.id, c.corpo.newEmail.toLowerCase());
    if (fatto){
      if (fatto.tolto) c.servizi.evento('non_confermato_tolto', c.utente.id, { modo: 'cambio-email' });
      risposta = json({ success: true });
    }
  }
  if (!risposta.ok) return;
  c.servizi.evento('email_cambiata', c.utente.id);
  await spedisci(c, { a: vecchia, tipo: 'email-cambiata', ...emailCambiata(c.corpo.newEmail.toLowerCase()) }, 'avviso-email-cambiata-non-inviato');
  return risposta === r ? undefined : risposta;
}

const evento = (kind) => async (c, r) => {
  if (!r.ok) return;
  const s = await c.servizi.sessione().catch(() => null);
  c.servizi.evento(kind, s?.utente?.id ?? null);
};

/** Presa di possesso (vedi prendiPossesso in auth.js): prima si guarda se l'account c'è e non è confermato (solo una
 * lettura: con un codice sbagliato non cambia nulla), dopo il codice giusto lo si tratta come un account nuovo. */
const guardaConto = async (c) => contoDaEmail(c.servizi.db, c.corpo.email);
const possesso = (modo, opzioni) => async (c, r, conto) => {
  if (!r.ok || !conto || conto.confermato) return;
  await prendiPossesso(c.servizi.db, conto.id, opzioni);
  c.servizi.evento('presa_di_possesso', conto.id, { modo });
};

async function registrazione(c){
  await controllaPassword('password')(c);
  c.corpo.name ??= '';                                    // il nome non serve per registrarsi (Better Auth lo vuole)
  c.servizi.stato.consensi = true;                        // l'hook che crea l'utente scrive consensi e profilo
}

export const ROTTE_AUTH = Object.freeze([
  rotta('GET', '/get-session', { limite: 'api' }),
  rotta('POST', '/sign-out', { limite: 'api' }),
  // email + nome utente + password (l'email si conferma con il codice di 6 cifre)
  rotta('POST', '/sign-up/email', { modo: 'password', corpo: schemaRegistrazione, turnstile: true, prima: registrazione }),
  rotta('POST', '/sign-in/email', { modo: 'password', corpo: schemaEntraEmail, prima: controllaBlocco('email'), dopo: contaEsito }),
  rotta('POST', '/sign-in/username', { modo: 'password', corpo: schemaEntraNome, prima: controllaBlocco('username'), dopo: contaEsito }),
  rotta('POST', '/is-username-available', { modo: 'password', corpo: z.looseObject({ username: testoCorto(40) }) }),
  rotta('POST', '/change-password', { modo: 'password', permesso: 'io:modifica', corpo: schemaNuovaPassword, prima: controllaPassword('newPassword'), dopo: evento('password_cambiata') }),
  // cambio dell'email (art. 16 GDPR, rettifica): codice al nuovo indirizzo, poi avviso al vecchio. Vale con qualunque
  // modo di entrare: è un diritto, non un modo di entrare
  rotta('POST', '/email-otp/request-email-change', { permesso: 'io:modifica', corpo: schemaChiediEmail, turnstile: true, prima: chiediCambioEmail, dopo: codiceCambioEmail }),
  rotta('POST', '/email-otp/change-email', { permesso: 'io:modifica', corpo: schemaCambiaEmail, prima: (c) => c.utente.email, dopo: cambioEmailFatto }),
  // codici di 6 cifre via email: entrare senza password, confermare l'email, scegliere una nuova password
  rotta('POST', '/email-otp/send-verification-otp', { corpo: schemaCodice, turnstile: true, prima: limiteCodici,
    modo: (c) => (c.corpo.type === 'sign-in' ? 'codice' : c.corpo.type === 'forget-password' ? 'password' : null) }),
  rotta('POST', '/email-otp/verify-email'),
  // codice giusto su un account non confermato: Better Auth toglie già modi di entrare e sessioni vecchie (e apre quella
  // del titolare); qui si azzera il resto
  rotta('POST', '/sign-in/email-otp', { modo: 'codice', corpo: schemaEntraCodice, prima: guardaConto, dopo: possesso('codice', { chiudiSessioni: false }) }),
  rotta('POST', '/email-otp/request-password-reset', { modo: 'password', corpo: schemaEmailTurnstile, turnstile: true, prima: limiteCodici }),
  // nuova password con il codice: su un account non confermato resta solo la password appena scelta dal titolare
  rotta('POST', '/email-otp/reset-password', { modo: 'password', corpo: schemaReimposta,
    prima: async (c) => { await controllaPassword('password')(c); return guardaConto(c); },
    dopo: async (c, r, conto) => { if (r.ok) c.servizi.evento('password_reimpostata', conto?.id ?? null); await possesso('nuova-password', { tieniPassword: true })(c, r, conto); } }),
  // Google e Apple
  rotta('POST', '/sign-in/social', { modo: (c) => c.corpo.provider, corpo: schemaSocial }),
  rotta('GET', '/callback/:id', { modo: (c) => (PROVIDER.safeParse(c.params.id).success ? c.params.id : 'nessuno') }),
  // Apple torna con un modulo in POST da appleid.apple.com (form_post); Better Auth lo rigira in GET
  rotta('POST', '/callback/:id', { modo: (c) => (c.params.id === 'apple' ? 'apple' : 'nessuno'), tipi: ['application/x-www-form-urlencoded'], origini: ['https://appleid.apple.com'] }),
  // dal profilo: collegare un altro modo di entrare, vedere e chiudere le sessioni
  rotta('POST', '/link-social', { modo: (c) => c.corpo.provider, corpo: schemaSocial, permesso: 'io:modifica', dopo: evento('collegamento_avviato') }),
  rotta('GET', '/list-accounts', { permesso: 'io:leggi', limite: 'api' }),
  rotta('POST', '/unlink-account', { permesso: 'io:modifica', dopo: evento('collegamento_tolto') }),
  rotta('GET', '/list-sessions', { permesso: 'io:leggi', limite: 'api' }),
  rotta('POST', '/revoke-session', { permesso: 'io:modifica' }),
  rotta('POST', '/revoke-other-sessions', { permesso: 'io:modifica' }),
  // «Esci da tutti i dispositivi» (G26, 10-account-e-tavoli.md §6): chiude tutte le sessioni, anche questa (better-auth
  // 1.7: deleteUserSessions e cookie tolto). I tavoli aperti restano; le partite dopo contano da ospite
  rotta('POST', '/revoke-sessions', { permesso: 'io:modifica' }),
]);
