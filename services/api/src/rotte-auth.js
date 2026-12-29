// Rotte di Better Auth sotto /api/auth/: SOLO quelle elencate qui (tutte le altre di Better Auth rispondono 404).
// Ogni rotta passa prima dal router (limiti per IP, Origin, tipo e dimensione del corpo, sessione e permesso) e poi
// dai controlli di questa tabella:
//   modo       · il modo di entrare deve essere acceso (ACCESSI), altrimenti 404
//   turnstile  · registrazione e «Password dimenticata?»: verifica lato server del gettone del widget
//   prima/dopo · dati della registrazione (anagrafica.js), contatori per account (blocco dopo troppe password
//                sbagliate, link per email all'ora), password compromesse (Have I Been Pwned), consensi, eventi
// Il corpo che arriva a Better Auth è quello del client senza i nostri campi (turnstile, consensi, dati personali).
// Accesso come nelle piattaforme comuni (G27): Accedi con email e password, Registrati con un modulo solo, link per
// confermare l'email e per la password nuova. Contratto per l'interfaccia: docs/piattaforma/08-api.md.
import { METODI_ACCESSO } from './config.js';
import { z } from 'zod';
import { sql } from 'kysely';
import { PUBBLICO } from './permessi.js';
import { errore, tipoDi, rispostaErrore } from './http.js';
import { schemaConsensi } from './consensi.js';
import { verificaTurnstile } from './turnstile.js';
import { volteCompromessa } from './password.js';
import { chiaveConto, bloccato, segnaErrore, azzera, contaUso } from './blocco-accessi.js';
import { prendiPossesso, contoDaLinkPassword, passwordGiusta } from './auth.js';
import { emailCambiata, leggiGettoneEmail } from './email.js';
import { leggiImpostazioni } from './impostazioni.js';
import { anagraficaPulita, erroriAnagrafica, erroreCampo, EMAIL_MAX, PASSWORD_MAX } from '../../../packages/giocatore/src/anagrafica.js';

const BASE = '/api/auth';
export const PROVIDER = z.enum(METODI_ACCESSO.filter((m) => m !== 'password'));   // google, microsoft, facebook, apple (config.js)
const testoCorto = (max) => z.string().max(max);
const indirizzo = () => z.string().trim().toLowerCase().max(EMAIL_MAX);
/** Dove tornare dopo il link (solo una pagina di Desco: niente indirizzi di altri siti). */
const ritorno = z.string().max(200).regex(/^\/(?!\/)[^\s]*$/).optional();

const schemaRegistrazione = z.strictObject({
  nome: testoCorto(100), cognome: testoCorto(100), nascita: testoCorto(10), sesso: testoCorto(20), nazionalita: testoCorto(2), citta: testoCorto(160),
  email: indirizzo(), password: testoCorto(PASSWORD_MAX * 4), consensi: schemaConsensi, turnstile: testoCorto(2048).optional(),
});
const schemaEntra = z.strictObject({ email: indirizzo(), password: testoCorto(PASSWORD_MAX * 4), rememberMe: z.boolean().optional() });
const schemaRimanda = z.strictObject({ email: indirizzo().optional(), callbackURL: ritorno });
const schemaDimenticata = z.strictObject({ email: indirizzo(), turnstile: testoCorto(2048).optional() });
const schemaReimposta = z.strictObject({ token: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/), newPassword: testoCorto(PASSWORD_MAX * 4) });
const schemaCambiaPassword = z.strictObject({ currentPassword: testoCorto(PASSWORD_MAX * 4), newPassword: testoCorto(PASSWORD_MAX * 4), revokeOtherSessions: z.boolean().optional() });
const schemaCambiaEmail = z.strictObject({ newEmail: indirizzo(), password: testoCorto(PASSWORD_MAX * 4).optional(), callbackURL: ritorno });
const schemaSocial = z.looseObject({ provider: PROVIDER });

const modoAcceso = (config, modo) => config.auth.accessi.includes(modo);

/** Passa la richiesta a Better Auth (stesso indirizzo, stesse intestazioni) con il corpo ripulito. */
async function inoltra(c){
  const h = new Headers(c.request.headers);
  h.delete('content-length');
  let body;
  if (c.metodo !== 'GET'){
    if (!c.testo || tipoDi(c.request) === 'application/json'){
      // i nostri campi restano qui: Better Auth riceve solo i suoi
      const { turnstile: _t, consensi: _c, nome: _n, cognome: _co, nascita: _na, sesso: _se, nazionalita: _nz, citta: _ci, ...resto } = c.corpo || {};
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
 * dopo può restituire un'altra risposta al posto di quella di Better Auth.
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
  const regola = erroreCampo('password', c.corpo[campo]);
  if (regola) throw errore('dati-non-validi', { campi: [{ campo, messaggio: regola }] }, regola);
  if (!c.config.passwordCompromesse) return;
  let volte = 0;
  try { volte = await volteCompromessa(c.corpo[campo], { fetch: c.servizi.fetch }); }
  catch (e){ c.log.avviso('pwned-passwords-non-raggiungibile', { nome: e?.name }); }
  const compromessa = 'Questa password compare tra quelle rubate ad altri siti: scegline un’altra.';
  if (volte > 0) throw errore('dati-non-validi', { campi: [{ campo, messaggio: compromessa }] }, compromessa);
};

/** Account bloccato dopo troppe password sbagliate (vale anche per email inesistenti: non si capisce chi c'è). */
const controllaBlocco = (campo) => async (c) => {
  const chiave = await chiaveConto('accesso', c.corpo[campo], c.config.auth.segreto);
  if (await bloccato(c.servizi.db, chiave)){ c.servizi.evento('accesso_bloccato'); throw errore('bloccato'); }
  return chiave;
};
async function contaEsito(c, r, chiave){
  // account sospeso dalla console (auth.js): la password era giusta, quindi non conta come tentativo sbagliato
  if (r.ok){
    const id = (await r.clone().json().catch(() => null))?.user?.id;
    const x = id ? await sql`SELECT to_jsonb(u) ->> 'suspended_at' AS sospeso FROM users u WHERE u.id = ${id}`.execute(c.servizi.db) : null;
    if (x?.rows[0]?.sospeso){
      await sql`DELETE FROM sessions WHERE user_id = ${id}`.execute(c.servizi.db);
      c.servizi.evento('accesso_sospeso', id);
      const no = rispostaErrore(errore('account-sospeso'));
      for (const nome of ['tavolata.session_token', '__Secure-tavolata.session_token', 'tavolata.session_data', '__Secure-tavolata.session_data']){
        no.headers.append('set-cookie', `${nome}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${nome.startsWith('__Secure-') ? '; Secure' : ''}`);
      }
      return no;
    }
  }
  if (r.status === 401){ if (await segnaErrore(c.servizi.db, chiave)) c.servizi.evento('blocco_account'); }
  else if (r.ok) await azzera(c.servizi.db, chiave);
}

/** Al più 5 email all'ora per lo stesso indirizzo (conferma, password nuova, nuovo indirizzo). */
async function limiteEmail(c, email){
  const chiave = await chiaveConto('codici', email, c.config.auth.segreto);
  if (!(await contaUso(c.servizi.db, chiave))){ c.log.avviso('email-troppe'); throw errore('troppe-richieste', { riprovaTra: 3600 }, 'Hai chiesto troppe email in un’ora: riprova più tardi.'); }
}

/** Un'email che parte in sottofondo (nel Worker con waitUntil); se non parte lo si scrive nel registro, senza
 * indirizzi. */
async function spedisci(c, messaggio, cosa){
  const invio = c.servizi.postino.invia(messaggio).catch((e) => c.log.errore(cosa, { codice: e?.code || e?.name || 'sconosciuto' }));
  if (c.servizi.inSottofondo) c.servizi.inSottofondo(invio); else await invio;
}

const evento = (kind) => async (c, r) => {
  if (!r.ok) return;
  const s = await c.servizi.sessione().catch(() => null);
  c.servizi.evento(kind, s?.utente?.id ?? null);
};

/** Registrazione: tutti i campi controllati qui (le stesse regole del modulo, anagrafica.js), poi la password. I dati
 * personali e i consensi vanno all'hook che crea l'utente (auth.js), il nome a Better Auth. */
async function registrazione(c){
  // registrazioni chiuse dalla console (backoffice, fase 6): chi ha già un account entra come sempre
  if (!(await leggiImpostazioni(c.servizi.db)).registrazioni) throw errore('registrazioni-chiuse');
  const a = anagraficaPulita(c.corpo), errori = erroriAnagrafica(a);
  const email = erroreCampo('email', c.corpo.email);
  if (email) errori.email = email;
  const campi = Object.entries(errori).map(([campo, messaggio]) => ({ campo, messaggio }));
  if (campi.length) throw errore('dati-non-validi', { campi }, campi[0].messaggio);
  await controllaPassword('password')(c);
  c.corpo.name = a.nome;
  c.servizi.stato.anagrafica = a;
  c.servizi.stato.consensi = { marketing: c.corpo.consensi.marketing === true };
}

/** Accedi: un'email scritta male non arriva nemmeno al database. */
async function accesso(c){
  const e = erroreCampo('email', c.corpo.email);
  if (e) throw errore('dati-non-validi', { campi: [{ campo: 'email', messaggio: e }] }, e);
  return controllaBlocco('email')(c);
}

/** «Manda di nuovo» il link per confermare l'email: per chi è dentro, al suo indirizzo (non a uno scritto nel corpo). */
async function rimanda(c){
  if (c.utente.emailVerified) throw errore('dati-non-validi', {}, 'La tua email è già confermata.');
  c.corpo.email = c.utente.email;
  await limiteEmail(c, c.utente.email);
}

/** Password dimenticata: al più 5 link all'ora per indirizzo (la risposta è la stessa se l'account non c'è). */
async function dimenticata(c){
  const e = erroreCampo('email', c.corpo.email);
  if (e) throw errore('dati-non-validi', { campi: [{ campo: 'email', messaggio: e }] }, e);
  await limiteEmail(c, c.corpo.email);
}

/** Password nuova con il link: si guarda prima di chi è il link (solo una lettura: con un link sbagliato non cambia
 * niente). Dopo: se l'account NON era confermato, chi ha il link ha dimostrato di avere l'email e ne prende possesso
 * come di un account nuovo, tenendo solo la password appena scelta (auth.js, prendiPossesso); se era confermato,
 * l'email resta confermata e le sessioni sono già chiuse da Better Auth. */
async function primaDelLink(c){
  await controllaPassword('newPassword')(c);
  return contoDaLinkPassword(c.servizi.db, c.corpo.token);
}
async function dopoIlLink(c, r, conto){
  if (!r.ok || !conto) return;
  c.servizi.evento('password_reimpostata', conto.id);
  if (!conto.confermato){
    await prendiPossesso(c.servizi.db, conto.id, { tieniPassword: true });
    c.servizi.evento('presa_di_possesso', conto.id, { modo: 'nuova-password' });
  }
}

/** Il link per confermare l'email (o il nuovo indirizzo). Prima si legge che cosa porta (solo per sapere dopo se era un
 * cambio d'indirizzo: lo controlla Better Auth); dopo, se l'indirizzo è cambiato, è confermato (chi ha toccato il link
 * l'ha dimostrato) e il vecchio indirizzo riceve l'avviso. */
async function primaDellaConferma(c){
  const g = leggiGettoneEmail(c.url.searchParams.get('token'));
  if (!(g?.updateTo && g.requestType === 'change-email-verification' && g.userId)) return null;
  const cambio = { vecchia: String(g.email), nuova: String(g.updateTo).toLowerCase(), id: String(g.userId) };
  // Il link non è nel database (è firmato) e Better Auth non chiede di essere dentro: un link chiesto PRIMA di una presa
  // di possesso o di una password nuova non vale più. Senza questo, chi aveva registrato l'email di un altro poteva
  // chiedere il cambio verso un suo indirizzo, aspettare che il vero titolare riprendesse l'account e poi toccare il link.
  // (iat è al secondo: un evento nello stesso secondo del link non si sa se viene prima o dopo, e non lo ferma)
  if (Number.isFinite(g.iat)){
    const dopo = await sql`SELECT 1 FROM security_events WHERE user_id = ${cambio.id} AND occurred_at >= to_timestamp(${g.iat + 1})
      AND kind IN ('presa_di_possesso', 'password_reimpostata', 'password_cambiata') LIMIT 1`.execute(c.servizi.db);
    if (dopo.rows.length) throw errore('link-scaduto');
  }
  return cambio;
}
async function dopoLaConferma(c, r, cambio){
  if (!r.ok) return;
  if (!cambio){ c.servizi.evento('email_confermata'); return; }
  await c.servizi.db.updateTable('users').set({ email_verified: true }).where('id', '=', cambio.id).where('email', '=', cambio.nuova).execute();
  c.servizi.evento('email_cambiata', cambio.id);
  await spedisci(c, { a: cambio.vecchia, tipo: 'email-cambiata', ...emailCambiata(cambio.nuova, c.servizi.stato.lingua) }, 'avviso-email-cambiata-non-inviato');
}

/** Cambio dell'email (art. 16 GDPR, rettifica): si scrive la password, come per ogni cambio importante. Un account
 * senza password (Google, Apple) deve essere entrato da poco (sessione fresca, controllata da Better Auth). Al più 5
 * link all'ora per indirizzo nuovo. */
async function passwordPerEmail(c){
  const giusta = await passwordGiusta(c.servizi.db, c.utente.id, c.corpo.password);
  if (giusta === false) throw errore('password-sbagliata');
  const e = erroreCampo('email', c.corpo.newEmail);
  if (e) throw errore('dati-non-validi', { campi: [{ campo: 'newEmail', messaggio: e }] }, e);
  await limiteEmail(c, c.corpo.newEmail);
  delete c.corpo.password;                                 // a Better Auth non serve
}

export const ROTTE_AUTH = Object.freeze([
  rotta('GET', '/get-session', { limite: 'api' }),
  rotta('POST', '/sign-out', { limite: 'api' }),
  // Registrati: un modulo solo; dopo si è dentro, e il link per confermare l'email parte da solo
  rotta('POST', '/sign-up/email', { modo: 'password', corpo: schemaRegistrazione, turnstile: true, prima: registrazione, dopo: evento('registrato') }),
  // Accedi: email e password (blocco dopo 10 password sbagliate in 15 minuti)
  rotta('POST', '/sign-in/email', { modo: 'password', corpo: schemaEntra, prima: accesso, dopo: contaEsito }),
  // conferma dell'email: il link porta a #/conferma-email/<gettone>, la pagina chiama questa rotta
  rotta('GET', '/verify-email', { prima: primaDellaConferma, dopo: dopoLaConferma }),
  rotta('POST', '/send-verification-email', { permesso: 'io:modifica', corpo: schemaRimanda, prima: rimanda }),
  // Password dimenticata?: un link per email; la pagina della password nuova manda il gettone con la password
  rotta('POST', '/request-password-reset', { modo: 'password', corpo: schemaDimenticata, turnstile: true, prima: dimenticata }),
  rotta('POST', '/reset-password', { modo: 'password', corpo: schemaReimposta, prima: primaDelLink, dopo: dopoIlLink }),
  // dal profilo: password e email
  rotta('POST', '/change-password', { modo: 'password', permesso: 'io:modifica', corpo: schemaCambiaPassword, prima: controllaPassword('newPassword'), dopo: evento('password_cambiata') }),
  rotta('POST', '/change-email', { permesso: 'io:modifica', corpo: schemaCambiaEmail, prima: passwordPerEmail, dopo: evento('cambio_email_chiesto') }),
  // Google e Apple (spenti finché ACCESSI non li accende: strade in più, mai le sole)
  rotta('POST', '/sign-in/social', { modo: (c) => c.corpo.provider, corpo: schemaSocial }),
  rotta('GET', '/callback/:id', { modo: (c) => (PROVIDER.safeParse(c.params.id).success ? c.params.id : 'nessuno') }),
  // Apple torna con un modulo in POST da appleid.apple.com (form_post); Better Auth lo rigira in GET
  rotta('POST', '/callback/:id', { modo: (c) => (c.params.id === 'apple' ? 'apple' : 'nessuno'), tipi: ['application/x-www-form-urlencoded'], origini: ['https://appleid.apple.com'] }),
  rotta('POST', '/link-social', { modo: (c) => c.corpo.provider, corpo: schemaSocial, permesso: 'io:modifica', dopo: evento('collegamento_avviato') }),
  rotta('GET', '/list-accounts', { permesso: 'io:leggi', limite: 'api' }),
  rotta('POST', '/unlink-account', { permesso: 'io:modifica', dopo: evento('collegamento_tolto') }),
  // dispositivi collegati: vederli e chiuderli
  rotta('GET', '/list-sessions', { permesso: 'io:leggi', limite: 'api' }),
  rotta('POST', '/revoke-session', { permesso: 'io:modifica' }),
  rotta('POST', '/revoke-other-sessions', { permesso: 'io:modifica' }),
  // «Esci da tutti i dispositivi» (G26, 10-account-e-tavoli.md §6): chiude tutte le sessioni, anche questa
  rotta('POST', '/revoke-sessions', { permesso: 'io:modifica' }),
]);
