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
// Elenco completo delle variabili, di chi le imposta e dove: docs/piattaforma/06-ambienti-e-rilascio.md §3.

export const AMBIENTI = Object.freeze(['sviluppo', 'prova', 'staging', 'produzione']);
export const FORNITORI_EMAIL = Object.freeze(['registro']);          // gli altri arrivano con la scelta del fornitore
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

  // limiti di frequenza: binding dei Workers dove ci sono, altrimenti in memoria (sviluppo e prove)
  const limiti = { sensibile: env.RL_SENSIBILE || null, api: env.RL_API || null };
  const limitiVeri = !!(limiti.sensibile?.limit && limiti.api?.limit);

  let auth = null, db = null, email = null;
  if (accesi){
    // indirizzo pubblico del sito: base dei collegamenti nelle email e dei ritorni di Google e Apple
    const base = url(testo(env.AUTH_URL));
    if (!base) problemi.push('AUTH_URL manca o non è un indirizzo (es. https://tavolata.example)');
    else if (base.pathname !== '/' || base.search || base.hash) problemi.push('AUTH_URL deve essere solo l\'origine, senza percorso');
    else if (pubblico && (base.protocol !== 'https:' || locale(base))) problemi.push('AUTH_URL in staging e produzione deve essere https e non locale');
    else if (!pubblico && base.protocol !== 'https:' && !locale(base)) problemi.push('AUTH_URL in http è ammesso solo verso localhost');

    if (!segretoBuono(testo(env.AUTH_SECRET))) problemi.push(`AUTH_SECRET manca o è debole (almeno ${SEGRETO_MIN} caratteri casuali: openssl rand -base64 48)`);

    const google = coppia(env, 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', problemi);
    const apple = coppia(env, 'APPLE_CLIENT_ID', 'APPLE_CLIENT_SECRET', problemi);
    const provaOAuth = testo(env.OAUTH_FINTO_URL);
    if (provaOAuth && pubblico) problemi.push('OAUTH_FINTO_URL (provider finto delle prove) non è ammesso in staging e produzione');

    auth = Object.freeze({
      url: base ? base.origin : null,
      segreto: testo(env.AUTH_SECRET),
      google: google && Object.freeze({ clientId: google[0], clientSecret: google[1] }),
      apple: apple && Object.freeze({ clientId: apple[0], clientSecret: apple[1], bundleId: testo(env.APPLE_APP_BUNDLE_ID) || null }),
      oauthFinto: provaOAuth ? Object.freeze({ url: provaOAuth }) : null,
    });

    // database: Hyperdrive nel Worker, stringa di connessione in Node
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
    email = Object.freeze({ fornitore, mittente: testo(env.EMAIL_FROM) || 'Tavolata <noreply@tavolata.invalid>' });

    if (pubblico && runtime === 'worker' && !limitiVeri) problemi.push('mancano i binding RL_SENSIBILE e RL_API (limiti di frequenza) in questo ambiente');
  }

  if (problemi.length) throw new ConfigError(problemi);
  return Object.freeze({
    ambiente, pubblico, runtime,
    account: Object.freeze({ attivi: accesi }),
    origini: Object.freeze(origini),
    limiti: Object.freeze({ ...limiti, veri: limitiVeri }),
    auth, db, email,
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
