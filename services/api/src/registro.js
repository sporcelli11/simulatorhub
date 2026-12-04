// Registro strutturato: una riga JSON per evento (nel Worker la raccolgono i log di Cloudflare, «observability»).
// Mai dati personali in chiaro: niente email, password, token, cookie, indirizzi IP. I campi con questi nomi vengono
// oscurati anche se qualcuno li passa per sbaglio.
const OSCURA = /pass|token|secret|segreto|cookie|email|authorization|^ip$|chiave|key/i;

function pulisci(v, prof = 0){
  if (v == null || typeof v !== 'object') return typeof v === 'string' && v.length > 500 ? `${v.slice(0, 500)}…` : v;
  if (prof > 4) return '[…]';
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => pulisci(x, prof + 1));
  const out = {};
  for (const [k, x] of Object.entries(v)) out[k] = OSCURA.test(k) ? '[oscurato]' : pulisci(x, prof + 1);
  return out;
}

/**
 * @param {{ scrivi?: (riga: string) => void, base?: object }} [opzioni]
 * scrivi: dove va la riga (predefinito console.log; nelle prove un array).
 */
export function creaRegistro({ scrivi = (r) => console.log(r), base = {} } = {}){
  const evento = (livello) => (nome, dati = {}) => {
    try { scrivi(JSON.stringify({ t: new Date().toISOString(), livello, evento: nome, ...pulisci(base), ...pulisci(dati) })); }
    catch { /* il registro non deve mai far fallire una richiesta */ }
  };
  return { info: evento('info'), avviso: evento('avviso'), errore: evento('errore'), figlio: (altro) => creaRegistro({ scrivi, base: { ...base, ...altro } }) };
}

/** Un errore per il registro: nome, messaggio e le prime righe della pila (mai nella risposta al client). */
export const perRegistro = (e) => ({ nome: e?.name, messaggio: String(e?.message || e).slice(0, 300), pila: String(e?.stack || '').split('\n').slice(1, 6).join(' | ') });
