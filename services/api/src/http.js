// Mattoni HTTP dell'API: risposte solo JSON con intestazioni di sicurezza, errori senza dettagli interni, lettura del
// corpo con un limite di dimensione. Solo Request/Response (Fetch API): gira uguale nel Worker e in Node.

/** Intestazioni di ogni risposta dell'API (anche quelle di Better Auth). */
export const INTESTAZIONI_API = Object.freeze({
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'cross-origin-resource-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
});
export const HSTS = 'max-age=31536000; includeSubDomains';

/** Limite del corpo delle richieste (byte). Le richieste dell'API sono piccole: nomi, email, password, preferenze. */
export const CORPO_MAX = 16 * 1024;

export class ErroreApi extends Error {
  /** @param {number} status @param {string} codice @param {string} messaggio @param {object} [extra] dati sicuri da mostrare */
  constructor(status, codice, messaggio, extra){ super(messaggio); this.status = status; this.codice = codice; this.extra = extra; }
}

/** Testi brevi per chi usa l'interfaccia; il codice è stabile e documentato in docs/piattaforma/08-api.md. */
export const ERRORI = Object.freeze({
  'non-trovato': [404, 'Non trovato.'],
  'metodo': [405, 'Metodo non ammesso.'],
  'configurazione': [503, 'Il servizio non è disponibile in questo momento.'],
  'account-spenti': [503, 'Gli account non sono ancora attivi.'],
  'troppe-richieste': [429, 'Troppe richieste: riprova tra un minuto.'],
  'origine': [403, 'Richiesta da un sito non ammesso.'],
  'tipo': [415, 'Si accettano solo dati JSON.'],
  'troppo-grande': [413, 'Richiesta troppo grande.'],
  'json': [400, 'Dati non leggibili.'],
  'dati-non-validi': [400, 'Dati non validi.'],
  'non-autenticato': [401, 'Per continuare devi accedere.'],
  'vietato': [403, 'Non hai il permesso per farlo.'],
  'consensi-mancanti': [403, 'Prima accetta l’informativa e i termini.'],
  'bloccato': [429, 'Troppi tentativi sbagliati: riprova più tardi.'],
  'registrazioni-chiuse': [503, 'Per qualche ora non si aprono account nuovi. Intanto puoi giocare come ospite.'],
  'manutenzione': [503, 'Desco è in manutenzione: riprova tra poco.'],
  'account-sospeso': [403, 'Questo account è sospeso. Per sapere perché scrivi a privacy@desco.games.'],
  'in-uso': [409, 'È ancora in uso: prima toglilo da dove si vede.'],
  'riverifica': [403, 'Per sicurezza conferma di nuovo chi sei.'],
  'password-sbagliata': [403, 'La password è sbagliata.'],
  'dati-mancanti': [403, 'Prima completa i tuoi dati.'],
  'link-scaduto': [400, 'Questo link non è più valido: chiedine uno nuovo.'],
  'verifica-umana': [403, 'Verifica non riuscita: riprova.'],
  'errore-interno': [500, 'Qualcosa è andato storto. Riprova.'],
});

export const errore = (codice, extra, messaggio) => {
  const [status, testo] = ERRORI[codice] || [500, 'Errore.'];
  return new ErroreApi(status, codice, messaggio || testo, extra);
};

export function json(data, status = 200, intestazioni = {}){
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...intestazioni } });
}

export function rispostaErrore(e, rif){
  const corpo = { errore: e.codice, messaggio: e.message, ...(e.extra || {}), ...(rif ? { rif } : {}) };
  const extra = e.status === 429 ? { 'retry-after': String(e.extra?.riprovaTra ?? 60) } : e.status === 405 && e.extra?.ammessi ? { allow: e.extra.ammessi.join(', ') } : {};
  return json(corpo, e.status, extra);
}

/** Aggiunge le intestazioni di sicurezza a una risposta (anche a quelle che non abbiamo costruito noi). */
export function conIntestazioni(risposta, { https = false } = {}){
  // le risposte di fetch possono avere intestazioni immutabili: se serve si ricopia
  let r = risposta;
  // una risposta pubblica uguale per tutti (GET /api/catalogo) tiene la sua cache: mai una risposta con dati di qualcuno
  const pubblica = /^public,/.test(risposta.headers.get('cache-control') || '') && !risposta.headers.has('set-cookie');
  const metti = (x) => { for (const [k, v] of Object.entries(INTESTAZIONI_API)) if (!(pubblica && k === 'cache-control')) x.headers.set(k, v); };
  try { metti(r); }
  catch { r = new Response(risposta.body, risposta); metti(r); }
  if (https) r.headers.set('strict-transport-security', HSTS);
  return r;
}

/** Il tipo del corpo, senza parametri: «application/json; charset=utf-8» → «application/json». */
export const tipoDi = (request) => (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();

/** Legge il corpo come testo fermandosi oltre `max` byte (anche se Content-Length manca o mente). */
export async function leggiTesto(request, max = CORPO_MAX){
  const dichiarato = Number(request.headers.get('content-length'));
  if (Number.isFinite(dichiarato) && dichiarato > max) throw errore('troppo-grande');
  if (!request.body) return '';
  const reader = request.body.getReader();
  const pezzi = []; let n = 0;
  for (;;){
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > max){ try { await reader.cancel(); } catch { /* */ } throw errore('troppo-grande'); }
    pezzi.push(value);
  }
  const tutto = new Uint8Array(n); let o = 0;
  for (const p of pezzi){ tutto.set(p, o); o += p.byteLength; }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(tutto); } catch { throw errore('json'); }
}

/** JSON del corpo (vuoto → {}). Rifiuta ciò che non è un oggetto. */
export function daJson(testo){
  if (!testo.trim()) return {};
  let v; try { v = JSON.parse(testo); } catch { throw errore('json'); }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw errore('json');
  return v;
}
