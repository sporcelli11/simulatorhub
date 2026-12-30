// Configurazione della piattaforma online · si legge una volta, si convalida tutta insieme e fallisce chiusa.
//
// Da dove arriva: nel Worker dall'oggetto `env` (variabili di wrangler.jsonc, segreti di `wrangler secret`, binding),
// in Node da `process.env` (server di sviluppo, migrazioni, prove). Le regole sono le stesse.
//
// Interruttore degli account: ACCOUNTS=spenti (predefinito) o accesi. Spenti: l'API degli account risponde 503
// «account non ancora attivi» e non tocca il database. Accesi: servono database, segreto, indirizzo pubblico e
// fornitore delle email; se manca qualcosa la configurazione è NON valida e l'API risponde 503 senza dire perché a chi
// chiama (il perché va nel registro). Non esiste un «ripiego»: o tutto è a posto, o gli account restano chiusi.
//
// Apertura dei tavoli (G26, docs/piattaforma/10-account-e-tavoli.md §3): TAVOLI_APERTURA=liberi (chiunque apre un
// tavolo con gli amici, come prima) o account (per aprirlo serve un account confermato; da ospite solo «da soli»).
// Predefinito: account con ACCOUNTS=accesi, liberi altrimenti. «account» con gli account spenti è un errore.
//
// Elenco completo delle variabili, di chi le imposta e dove: docs/piattaforma/06-ambienti-e-rilascio.md §3.

export const AMBIENTI = Object.freeze(['sviluppo', 'prova', 'staging', 'produzione']);
export const FORNITORI_EMAIL = Object.freeze(['registro', 'cloudflare']);
/** Modi di entrare, accesi uno per uno con ACCESSI. G27 (18/12/2026): email e password, come in ogni piattaforma; Google
 *  e Apple solo come strade in più, se un giorno si accendono. Il codice di 6 cifre via email (G10) non c'è più. */
export const METODI_ACCESSO = Object.freeze(['password', 'google', 'microsoft', 'facebook', 'apple']);
/** Chiavi di prova ufficiali di Turnstile (passano sempre): solo sviluppo e prove. */
export const TURNSTILE_PROVA = Object.freeze({ sito: '1x00000000000000000000AA', segreto: '1x0000000000000000000000000000000AA' });
const CHIAVE_DI_PROVA = /^[123]x0{10,}[A-F]{2}$/;
const LOCALI = new Set(['localhost', '127.0.0.1', '[::1]']);
const SEGRETO_MIN = 32;

export class ConfigError extends Error {
  constructor(problemi){
    super(`configurazione non valida: ${problemi.join(' · ')}`);
    this.name = 'ConfigError';
    this.problemi = problemi;
  }
}

const testo = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
const locale = (u) => LOCALI.has(u.hostname) || u.hostname.endsWith('.localhost');

function url(v){ try { return new URL(v); } catch { return null; } }

/** ACCOUNTS=spenti, scritto: il Worker e il tavolo non caricano l'API. Se manca si passa dalla convalida, come prima. */
export const accountSpenti = (env) => testo(env?.ACCOUNTS) === 'spenti';

export const APERTURE_TAVOLI = Object.freeze(['liberi', 'account']);
/**
 * Chi può aprire un tavolo con gli amici: legge solo ACCOUNTS e TAVOLI_APERTURA, così il Worker la sa senza convalidare
 * tutta la configurazione (un errore altrove negli account non deve cambiare i tavoli quando gli account sono spenti).
 * Un valore sbagliato fallisce chiuso: vale «account» (il cancello non si apre per sbaglio) e c'è un problema da
 * segnalare, che leggiConfig mette fra i suoi. → { apertura: 'liberi'|'account', problema: string|null }
 */
export function aperturaTavoli(env = {}){
  const accesi = testo(env.ACCOUNTS) === 'accesi';
  const v = testo(env.TAVOLI_APERTURA);
  if (!v) return { apertura: accesi ? 'account' : 'liberi', problema: null };
  if (!APERTURE_TAVOLI.includes(v)) return { apertura: 'account', problema: `TAVOLI_APERTURA deve essere «liberi» o «account» (non «${v}»)` };
  if (v === 'account' && !accesi) return { apertura: 'account', problema: 'TAVOLI_APERTURA=account chiede ACCOUNTS=accesi: senza account nessuno potrebbe aprire un tavolo con gli amici' };
  return { apertura: v, problema: null };
}

/** Un segreto vero: abbastanza lungo, non un esempio da copiare, non una ripetizione. */
export function segretoBuono(s){
  if (typeof s !== 'string' || s.length < SEGRETO_MIN) return false;
  if (/cambia|change|example|esempio|segreto|secret|xxxx|todo/i.test(s)) return false;
  return new Set(s).size >= 12;
}

/** Elenco di origini separate da virgole (per le pagine servite da altri indirizzi, come le anteprime). */
export function leggiOrigini(v, problemi, { soloHttps }){
  const out = [];
  for (const x of testo(v).split(',').map((s) => s.trim()).filter(Boolean)){
    const u = url(x);
    if (!u || u.origin !== x) { problemi.push(`ALLOWED_ORIGINS: «${x}» non è un'origine (schema://host[:porta], senza barra finale)`); continue; }
    if (soloHttps && u.protocol !== 'https:' && !locale(u)) { problemi.push(`ALLOWED_ORIGINS: «${x}» deve essere https`); continue; }
    out.push(x);
  }
  return out;
}

function coppia(env, a, b, problemi){
  const x = testo(env[a]), y = testo(env[b]);
  if (!x && !y) return null;
  if (!x || !y){ problemi.push(`${a} e ${b} vanno impostati insieme`); return null; }
  return [x, y];
}

/**
 * Legge e convalida la configurazione. runtime: 'worker' (binding Hyperdrive e Rate Limiting) oppure 'node'
 * (DATABASE_URL, limiti in memoria). Restituisce un oggetto congelato; lancia ConfigError con TUTTI i problemi.
 * I valori dei segreti non compaiono mai nei messaggi.
 */
export function leggiConfig(env = {}, { runtime = 'worker' } = {}){
  const problemi = [];
  const ambiente = testo(env.APP_ENV) || (runtime === 'node' ? 'sviluppo' : '');
  if (!AMBIENTI.includes(ambiente)) problemi.push(`APP_ENV deve essere uno di ${AMBIENTI.join(', ')}${ambiente ? ` (non «${ambiente}»)` : ''}`);
  const pubblico = ambiente === 'staging' || ambiente === 'produzione';

  const interruttore = testo(env.ACCOUNTS) || 'spenti';
  if (!['spenti', 'accesi'].includes(interruttore)) problemi.push(`ACCOUNTS deve essere «spenti» o «accesi» (non «${interruttore}»)`);
  const accesi = interruttore === 'accesi';

  const origini = leggiOrigini(env.ALLOWED_ORIGINS, problemi, { soloHttps: pubblico });
  const tavoli = aperturaTavoli(env);
  if (tavoli.problema) problemi.push(tavoli.problema);

  // limiti di frequenza: binding dei Workers dove ci sono, altrimenti in memoria (sviluppo e prove)
  const limiti = { sensibile: env.RL_SENSIBILE || null, api: env.RL_API || null };
  const limitiVeri = !!(limiti.sensibile?.limit && limiti.api?.limit);

  let auth = null, db = null, email = null, turnstile = Object.freeze({ attivo: false }), passwordCompromesse = false;
  if (accesi){
    // indirizzo pubblico del sito: base dei collegamenti nelle email e dei ritorni di Google e Apple
    const base = url(testo(env.AUTH_URL));
    if (!base) problemi.push('AUTH_URL manca o non è un indirizzo (es. https://desco.example)');
    else if (base.pathname !== '/' || base.search || base.hash) problemi.push('AUTH_URL deve essere solo l\'origine, senza percorso');
    else if (pubblico && (base.protocol !== 'https:' || locale(base))) problemi.push('AUTH_URL in staging e produzione deve essere https e non locale');
    else if (!pubblico && base.protocol !== 'https:' && !locale(base)) problemi.push('AUTH_URL in http è ammesso solo verso localhost');

    if (!segretoBuono(testo(env.AUTH_SECRET))) problemi.push(`AUTH_SECRET manca o è debole (almeno ${SEGRETO_MIN} caratteri casuali: openssl rand -base64 48)`);
    // chiave del registro delle cancellazioni (services/api/src/registro-cancellazioni.js): diversa da AUTH_SECRET,
    // che si può dover cambiare; questa invece serve a chi ripristina un backup e si custodisce con la chiave age
    const chiaveCancellazioni = testo(env.CANCELLAZIONI_CHIAVE);
    if (!segretoBuono(chiaveCancellazioni)) problemi.push(`CANCELLAZIONI_CHIAVE manca o è debole (almeno ${SEGRETO_MIN} caratteri casuali: openssl rand -base64 48)`);
    else if (chiaveCancellazioni === testo(env.AUTH_SECRET)) problemi.push('CANCELLAZIONI_CHIAVE deve essere diversa da AUTH_SECRET');

    // sfida del giorno (G14, packages/giocatore/src/sfida.js): il numero di partenza del giorno viene da questo segreto,
    // così nessuno può calcolare il mazzo in anticipo. In sviluppo può mancare (seme dal giorno soltanto).
    const segretoSfida = testo(env.SFIDA_SEGRETO) || '';
    if (pubblico && !segretoBuono(segretoSfida)) problemi.push(`SFIDA_SEGRETO manca o è debole (almeno ${SEGRETO_MIN} caratteri casuali: openssl rand -base64 48)`);

    // modi di entrare: ognuno si accende da sé; Google e Apple chiedono le loro credenziali
    const accessi = [...new Set((testo(env.ACCESSI) || 'password').split(',').map((x) => x.trim()).filter(Boolean))];
    for (const m of accessi) if (!METODI_ACCESSO.includes(m)) problemi.push(`ACCESSI: «${m}» non è un modo di entrare (${METODI_ACCESSO.join(', ')})${m === 'codice' ? ': il codice via email è stato tolto con G27' : ''}`);
    if (!accessi.includes('password')) problemi.push('ACCESSI deve comprendere password: email e password sono il modo di entrare principale (G27)');
    const google = coppia(env, 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', problemi);
    const apple = coppia(env, 'APPLE_CLIENT_ID', 'APPLE_CLIENT_SECRET', problemi);
    const facebook = coppia(env, 'FACEBOOK_CLIENT_ID', 'FACEBOOK_CLIENT_SECRET', problemi);
    const microsoft = coppia(env, 'MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET', problemi);
    // Un fornitore in ACCESSI senza le sue due chiavi resta spento (niente pulsante, /api/stato non lo elenca) invece di
    // fermare l'API: così si può pubblicare ACCESSI prima o dopo aver messo i segreti nel Worker (22/12/2026). Una
    // chiave sola, invece, è un errore (coppia, qui sopra).
    const chiavi = { password: true, google: !!google, microsoft: !!microsoft, facebook: !!facebook, apple: !!apple };

    auth = Object.freeze({
      url: base ? base.origin : null,
      segreto: testo(env.AUTH_SECRET),
      chiaveCancellazioni,
      segretoSfida,
      accessi: Object.freeze(accessi.filter((m) => METODI_ACCESSO.includes(m) && chiavi[m])),
      google: accessi.includes('google') && google ? Object.freeze({ clientId: google[0], clientSecret: google[1] }) : null,
      microsoft: accessi.includes('microsoft') && microsoft ? Object.freeze({ clientId: microsoft[0], clientSecret: microsoft[1] }) : null,
      facebook: accessi.includes('facebook') && facebook ? Object.freeze({ clientId: facebook[0], clientSecret: facebook[1] }) : null,
      apple: accessi.includes('apple') && apple ? Object.freeze({ clientId: apple[0], clientSecret: apple[1], bundleId: testo(env.APPLE_APP_BUNDLE_ID) || null }) : null,
    });

    // Turnstile (verifica che dall'altra parte ci sia una persona) su registrazione e richiesta dei codici
    const ts = testo(env.TURNSTILE) || (pubblico ? 'acceso' : 'spento');
    if (!['acceso', 'spento'].includes(ts)) problemi.push(`TURNSTILE deve essere «acceso» o «spento» (non «${ts}»)`);
    if (ts === 'spento' && ambiente === 'produzione') problemi.push('TURNSTILE non si spegne in produzione');
    if (ts === 'acceso'){
      const sito = testo(env.TURNSTILE_SITE_KEY), seg = testo(env.TURNSTILE_SECRET_KEY);
      if (!sito || !seg) problemi.push('TURNSTILE acceso: servono TURNSTILE_SITE_KEY e TURNSTILE_SECRET_KEY (in sviluppo le chiavi di prova ufficiali)');
      else if (ambiente === 'produzione' && (CHIAVE_DI_PROVA.test(sito) || CHIAVE_DI_PROVA.test(seg))) problemi.push('TURNSTILE: le chiavi di prova non sono ammesse in produzione');
      turnstile = Object.freeze({ attivo: true, sito, segreto: seg, prova: CHIAVE_DI_PROVA.test(seg) });
    } else turnstile = Object.freeze({ attivo: false });

    // password compromesse (Have I Been Pwned, k-anonimità): si spegne solo fuori dalla produzione (prove senza rete)
    const hibp = testo(env.HIBP) || 'acceso';
    if (!['acceso', 'spento'].includes(hibp)) problemi.push(`HIBP deve essere «acceso» o «spento» (non «${hibp}»)`);
    if (hibp === 'spento' && ambiente === 'produzione') problemi.push('HIBP (controllo delle password compromesse) non si spegne in produzione');
    passwordCompromesse = hibp === 'acceso';

    // database: Hyperdrive nel Worker, stringa di connessione in Node. Il binding HYPERDRIVE deve essere SENZA cache
    // (creato con `wrangler hyperdrive create … --caching-disabled`): sessioni, account e statistiche si leggono
    // sempre fresche. Una cache, se servirà per le classifiche, avrà un binding suo (test/api/hyperdrive.test.mjs).
    if (runtime === 'worker'){
      const cs = env.HYPERDRIVE?.connectionString;
      if (!cs) problemi.push('manca il binding HYPERDRIVE (database) in questo ambiente');
      else db = Object.freeze({ connectionString: cs, hyperdrive: true });
    } else {
      const cs = testo(env.DATABASE_URL);
      if (!/^postgres(ql)?:\/\//.test(cs)) problemi.push('DATABASE_URL manca o non è una stringa postgres://');
      else db = Object.freeze({ connectionString: cs, hyperdrive: false });
    }

    const fornitore = testo(env.EMAIL_PROVIDER);
    if (!fornitore) problemi.push('EMAIL_PROVIDER manca: senza email non si verificano gli indirizzi');
    else if (!FORNITORI_EMAIL.includes(fornitore)) problemi.push(`EMAIL_PROVIDER «${fornitore}» non è disponibile (per ora: ${FORNITORI_EMAIL.join(', ')})`);
    else if (fornitore === 'registro' && pubblico) problemi.push('EMAIL_PROVIDER=registro (email solo nel registro) non è ammesso in staging e produzione');
    else if (fornitore === 'cloudflare' && !(runtime === 'worker' && typeof env.EMAIL?.send === 'function')) problemi.push('EMAIL_PROVIDER=cloudflare: manca il binding EMAIL (send_email) in questo ambiente');
    const mittente = leggiMittente(testo(env.EMAIL_FROM) || (pubblico ? '' : 'Desco <noreply@desco.invalid>'));
    if (!mittente) problemi.push('EMAIL_FROM manca o non è «Nome <indirizzo@dominio>» (il dominio deve essere quello verificato per l\'invio)');
    email = Object.freeze({ fornitore, mittente });

    if (pubblico && runtime === 'worker' && !limitiVeri) problemi.push('mancano i binding RL_SENSIBILE e RL_API (limiti di frequenza) in questo ambiente');
  }

  if (problemi.length) throw new ConfigError(problemi);
  return Object.freeze({
    ambiente, pubblico, runtime,
    account: Object.freeze({ attivi: accesi }),
    tavoli: Object.freeze({ apertura: tavoli.apertura }),
    origini: Object.freeze(origini),
    limiti: Object.freeze({ ...limiti, veri: limitiVeri }),
    auth, db, email, turnstile, passwordCompromesse,
  });
}

/**
 * Stato della configurazione per un `env`: { ok: true, config } oppure { ok: false, problemi }. Nel Worker l'oggetto
 * env è lo stesso per tutte le richieste dello stesso isolato: si convalida una volta sola.
 */
const cache = new WeakMap();
export function statoConfig(env, opzioni){
  if (env && typeof env === 'object' && cache.has(env)) return cache.get(env);
  let stato;
  try { stato = { ok: true, config: leggiConfig(env, opzioni) }; }
  catch (e){ if (!(e instanceof ConfigError)) throw e; stato = { ok: false, problemi: e.problemi }; }
  if (env && typeof env === 'object') cache.set(env, stato);
  return stato;
}

/** «Desco <noreply@dominio>» o «noreply@dominio» → { nome, email }; null se non è un indirizzo. */
export function leggiMittente(v){
  const m = String(v || '').match(/^\s*(?:(.+?)\s*<([^<>\s]+@[^<>\s]+\.[^<>\s]+)>|([^<>\s]+@[^<>\s]+\.[^<>\s]+))\s*$/);
  if (!m) return null;
  return Object.freeze({ nome: (m[1] || 'Desco').replace(/^"|"$/g, ''), email: (m[2] || m[3]).toLowerCase() });
}

/** File di variabili KEY=valore (formato di .dev.vars e .env): righe vuote e commenti ignorati. */
export function leggiFileVariabili(testo){
  const out = {};
  for (const riga of testo.split(/\r?\n/)){
    const m = riga.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2];
    if (/^".*"$|^'.*'$/.test(v)) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}
