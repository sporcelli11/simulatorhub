// Statistiche del lancio (richiesta di Sergio del 19/12/2026): numeri complessivi per capire da dove arrivano le persone
// e quante partite si giocano, senza sapere chi gioca. docs/piattaforma/11-statistiche.md
//
// Dove finiscono: Workers Analytics Engine di Cloudflare (binding STATISTICHE in wrangler.jsonc, dataset
// desco_statistiche; staging: desco_statistiche_staging). Senza il binding (sviluppo, anteprime, prove) non si conta
// niente e niente si rompe. Si leggono con `npm run statistiche` (tools/statistiche.mjs, API SQL di Cloudflare).
//
// Che cosa c'è in un punto: l'evento, la campagna da cui è arrivata la pagina (fonte, mezzo, nome, etichetta: valori
// brevi presi dai parametri utm_* del link), il gioco, il modo e quattro numeri: persone e computer al tavolo, se chi
// apre il tavolo è entrato con l'account, se è la prima partita della pagina (il primo tavolo aperto da quella pagina,
// la sua prima partita: serve a dire quante visite arrivano almeno a una partita).
// Che cosa NON c'è mai: indirizzo IP, user agent, cookie, codici del telefono, id dell'account, codice del tavolo, nomi.
// I valori liberi passano da elenchi chiusi o da PAROLA (lettere minuscole, cifre, - e _): un'email o un nome scritti
// in un link per sbaglio non arrivano nelle statistiche.

export const EVENTI = Object.freeze(['visita', 'tavolo', 'partita', 'fine', 'registrazione', 'conferma']);
export const FONTI = Object.freeze(['instagram', 'tiktok', 'facebook', 'youtube', 'whatsapp', 'telegram', 'google', 'qr', 'email', 'altro']);
export const MEZZI = Object.freeze(['bio', 'post', 'storia', 'video', 'reel', 'messaggio', 'annuncio', 'invito', 'qr', 'email', 'altro']);
/** Come è arrivata la pagina (solo per «visita»): con un link a un tavolo, con un link di una campagna, o da sé. */
export const ARRIVI = Object.freeze(['invito', 'campagna', 'diretto']);
const PAROLA = /^[a-z0-9][a-z0-9_-]{0,23}$/;
/** Le richieste del sito portano la campagna in forma breve: s, m, c, x (fonte, mezzo, campagna, etichetta); p=1 sul
 *  primo tavolo aperto dalla pagina. */
const BREVE = Object.freeze({ fonte: 's', mezzo: 'm', campagna: 'c', contenuto: 'x' });

const parola = (v) => { const t = String(v ?? '').trim().toLowerCase(); return PAROLA.test(t) ? t : ''; };
const dallElenco = (v, elenco) => { const t = String(v ?? '').trim().toLowerCase().slice(0, 40); return !t ? '' : elenco.includes(t) ? t : 'altro'; };
const numero = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.min(Math.floor(Number(v)), 99) : 0);

/**
 * La campagna da parametri: URLSearchParams o testo «s=instagram&m=storia&c=lancio» (accetta anche i nomi utm_*).
 * → { fonte, mezzo, campagna, contenuto } con stringhe vuote dove manca o non va bene.
 */
export function campagnaDa(x){
  let p;
  try { p = x instanceof URLSearchParams ? x : new URLSearchParams(typeof x === 'string' ? x.slice(0, 300) : ''); }
  catch { p = new URLSearchParams(); }
  const leggi = (breve, lungo) => p.get(breve) ?? p.get(lungo) ?? '';
  return {
    fonte: dallElenco(leggi('s', 'utm_source'), FONTI),
    mezzo: dallElenco(leggi('m', 'utm_medium'), MEZZI),
    campagna: parola(leggi('c', 'utm_campaign')),
    contenuto: parola(leggi('x', 'utm_content')),
    primo: p.get('p') === '1',
  };
}
/** La campagna in forma breve per un'intestazione o per lo stato del tavolo ('' se non c'è niente). */
export function testoCampagna(c){
  const p = new URLSearchParams();
  for (const [k, b] of Object.entries(BREVE)) if (c?.[k]) p.set(b, c[k]);
  if (c?.primo === true) p.set('p', '1');
  return p.toString();
}
export const arrivoDa = (v) => (ARRIVI.includes(v) ? v : '');

export const DISPOSITIVI = Object.freeze(['telefono', 'tablet', 'computer', 'tv']);
/**
 * Il tipo di dispositivo dallo user agent (solo per «visita», fase 2 della console): telefono, tablet, computer, tv o ''.
 * Si tiene la parola, mai lo user agent.
 */
export function dispositivoDa(ua){
  const t = String(ua || '').slice(0, 512);
  if (!t) return '';
  if (/smart-?tv|smarttv|tizen|web0s|webos|hbbtv|netcast|viera|bravia|aft[a-z]|crkey|googletv|android tv|roku|appletv/i.test(t)) return 'tv';
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(t)) return 'tablet';
  if (/mobi|iphone|ipod|android|windows phone/i.test(t)) return 'telefono';
  if (/windows nt|macintosh|x11|cros|linux/i.test(t)) return 'computer';
  return '';
}

/**
 * Conta un evento. env: quello del Worker o del Durable Object. dati: { campagna, gioco, modo, dispositivo, umani, computer, account, prima }.
 * Non aspetta niente (writeDataPoint non ha risposta) e non lancia mai: una statistica persa non ferma una richiesta.
 * → true se il punto è partito.
 */
export function conta(env, evento, dati = {}){
  const ds = env?.STATISTICHE;
  if (!ds || typeof ds.writeDataPoint !== 'function' || !EVENTI.includes(evento)) return false;
  const c = dati.campagna || {};
  try {
    ds.writeDataPoint({
      indexes: [evento],
      blobs: [evento, dallElenco(c.fonte, FONTI), dallElenco(c.mezzo, MEZZI), parola(c.campagna), parola(c.contenuto), parola(dati.gioco), parola(dati.modo),
        DISPOSITIVI.includes(dati.dispositivo) ? dati.dispositivo : ''],
      doubles: [1, numero(dati.umani), numero(dati.computer), dati.account ? 1 : 0, dati.prima ? 1 : 0,
        // ospiti con un account, più uno: zero vuol dire che non si sa (visite, tavoli e partite prima del 31/12/2026)
        dati.ospitiAccount == null ? 0 : numero(dati.ospitiAccount) + 1],
    });
    return true;
  } catch { return false; }
}
