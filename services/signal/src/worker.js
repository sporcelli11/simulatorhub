// Segnalazione online · Cloudflare Worker + Durable Object (opzione A di docs/MULTISPORT_ARCHITECTURE.md §5.4).
// Il Worker serve le pagine (cartella dist, «static assets») e inoltra /ws/<stanza> al Durable Object della stanza.
// Una stanza = un Durable Object (stato unico e coerente). WebSocket in «hibernation»: le connessioni ferme non
// tengono sveglio l'oggetto; lo stato della stanza è salvato nello storage dopo ogni messaggio.
// La logica è in rooms.js, la stessa del server di sviluppo. Classe in stile «fetch» (senza import di
// cloudflare:workers) perché si possa provare anche con Node (test/signal/worker.test.mjs).

import { isRoomId, ROLES, WS_PING, WS_PONG } from '../../../packages/protocol/src/signal.js';
import { createRoom, handleMessage, handleClose, isExpired, deliver, liveOf, createSerial, ROOM_DEFAULTS } from './rooms.js';
import { isCode, newCode, isCodiceSchermo, nuovoCodiceSchermo } from '../../table/src/table.js';
import { leggiModo, decidiTavolo, CORPO_TAVOLO_MAX, CORPO_USCITA_MAX } from '../../table/src/apertura.js';
import { aperturaTavoli } from '../../api/src/config.js';
import { limitatoriDi } from '../../api/src/limiti.js';
import { isCodiceLega, nuovoCodiceLega } from '../../../packages/leghe/src/privata.js';
import { CORPO_MAX } from '../../lega/src/lega.js';
import { conIntestazioni } from '../../api/src/http.js';
import { rimandoGioco } from '../../../games/indirizzi.js';
export { Table } from '../../table/src/durable.js';
export { Lega } from '../../lega/src/durable.js';
export { Schermo } from '../../table/src/schermo.js';
export { Sala } from '../../sala/src/durable.js';
import { salaDi, automatico, visitaAllaSala } from '../../sala/src/avviso.js';
import { INTESTAZIONI_DEL_SERVER, INTESTAZIONE_PROPRIETARIO, INTESTAZIONE_SOLO, INTESTAZIONE_CAMPAGNA, INTESTAZIONE_PROVA, INTESTAZIONE_VISITA, INTESTAZIONE_AMICI } from '../../table/src/durable.js';
import { conta, campagnaDa, testoCampagna, arrivoDa, dispositivoDa } from '../../api/src/statistiche.js';

const WS_PATH = /^\/ws\/([A-Za-z0-9_-]{22})$/;
const JSON_H = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const risposta = (data, status) => new Response(JSON.stringify(data), { status, headers: JSON_H });

/** Limite di frequenza per indirizzo (G26): POST /api/tavoli e /api/schermi nel gruppo sensibile, GET /api/tavoli/CODICE
 *  e l'apertura dei WebSocket nel gruppo api (services/api/src/limiti.js, limitatoriDi). null se si può; altrimenti la
 *  risposta 429. L'indirizzo è quello che scrive Cloudflare (CF-Connecting-IP), mai uno mandato dal client. */
async function limite(request, env, gruppo, nome){
  const ip = request.headers.get('cf-connecting-ip') || 'sconosciuto';
  if (await limitatoriDi(env)[gruppo].prova(`${nome}:${ip}`)) return null;
  return new Response(JSON.stringify({ error: 'troppe-richieste' }), { status: 429, headers: { ...JSON_H, 'retry-after': '60' } });
}
const haCookieSessione = (request) => /tavolata\.session_token=/.test(request.headers.get('cookie') || '');

export default {
  async fetch(request, env, ctx){
    const r = await instrada(request, env, ctx);
    if (r) return protetta(r, request);
    const via = versoIlDominio(request, env);
    if (via) return protetta(via, request);
    // le pagine: intestazioni da apps/public/_headers, anche per «/» (verificato con wrangler dev e in produzione).
    // Il Worker non le tocca: una 304 senza intestazioni riceverebbe la CSP dell'API e romperebbe la pagina in cache.
    const url = new URL(request.url);
    // la pagina dello schermo è anche la pagina principale del sito
    if (url.pathname === '/' || url.pathname === '/index.html') return env.ASSETS.fetch(new Request(new URL('/hub/', url), request));
    const f = await env.ASSETS.fetch(request);
    // un file che non c'è prende le intestazioni di /assets/* («tienilo un anno»): durante una pubblicazione il browser si
    // ricordava per un anno che la grafica mancava, e la pagina restava senza (22/12/2026). Un errore non si tiene mai.
    if (!(f?.status >= 400)) return f;
    const errore = new Response(f.body, f); errore.headers.set('cache-control', 'no-store');
    return errore;
  },
};

/** Le risposte scritte dal Worker (errori, /health, tavolo creato) ricevono le intestazioni di sicurezza dell'API;
 * l'API le mette da sé, i WebSocket (101) non ne hanno bisogno. */
function protetta(r, request){
  if (!(r instanceof Response) || r.status === 101 || r.webSocket || r.headers.has('x-content-type-options')) return r;
  return conIntestazioni(r, { https: request.url.startsWith('https:') });
}

/** Una pagina del sito (non un file, non l'API, non i WebSocket): «/», «/hub/», «/index.html». I file (script, stili,
 *  icone, sw.js, manifest) hanno un punto nell'ultimo pezzo del percorso, tranne le pagine .html. */
export function paginaDelSito(pathname){
  if (/^\/(?:api|ws)(?:\/|$)/.test(pathname) || pathname === '/health' || pathname.includes('/.')) return false;
  const ultimo = pathname.slice(pathname.lastIndexOf('/') + 1);
  return !ultimo.includes('.') || ultimo.endsWith('.html');
}

/**
 * Il dominio pubblico (richiesta di Sergio del 18/12/2026: il QR della TV portava ancora al vecchio indirizzo). Con
 * INDIRIZZO_PUBBLICO (solo nelle vars della produzione, wrangler.jsonc) le PAGINE chieste su un indirizzo *.workers.dev
 * di questo Worker ricevono un 301 verso lo stesso percorso e la stessa query sul dominio; il frammento (#/t/CODICE) lo
 * tiene il browser. Così i link e i QR già mandati con il vecchio indirizzo portano su desco.games.
 * Restano dove sono, e la risposta è null:
 *  - lo staging, le anteprime e lo sviluppo (non hanno la variabile), il dominio stesso, gli altri host (localhost);
 *  - tutto ciò che non è GET o HEAD, i WebSocket, l'API, /ws/, /health e i file (paginaDelSito): una pagina rimasta sul
 *    vecchio indirizzo (il service worker, il ricevitore Cast) carica ancora i suoi script da lì, e un modulo rimandato
 *    a un'altra origine senza CORS non parte; il service worker non si aggiorna se sw.js è rimandato;
 *  - il ricevitore Cast (/?ricevitore=cast): Google lo apre all'indirizzo registrato nella console di Google Cast e non
 *    è verificato che il Chromecast segua un 301; resta lì finché Sergio non cambia l'indirizzo (piano-di-lancio.md §3).
 *    QR e frasi sulla TV dicono comunque desco.games (apps/hub/src/indirizzo.js);
 *  - l'app Android (DescoApp nello user agent): apre nel browser ogni indirizzo che non è il suo.
 */
export function versoIlDominio(request, env = {}){
  const pubblico = String(env.INDIRIZZO_PUBBLICO || '').trim();
  if (!pubblico || (request.method !== 'GET' && request.method !== 'HEAD')) return null;
  let dominio;
  try { dominio = new URL(pubblico); } catch { return null; }
  const url = new URL(request.url);
  if (url.host === dominio.host || !url.hostname.endsWith('.workers.dev')) return null;
  if (request.headers.get('upgrade') || !paginaDelSito(url.pathname)) return null;
  if (url.searchParams.get('ricevitore') === 'cast' || /\bDescoApp\//.test(request.headers.get('user-agent') || '')) return null;
  // con le intestazioni del Worker (protetta) il 301 ha cache-control no-store: i browser non lo tengono, e se il
  // rimando si deve togliere basta un rilascio
  return new Response(null, { status: 301, headers: { location: `${dominio.origin}${url.pathname}${url.search}` } });
}

/** Le richieste che il Worker serve da sé; null per le pagine (static assets). */

/** Gli indirizzi brevi per le bio dei social (desco.games/ig…): portano alla pagina d'inizio con la campagna nel link,
 *  che presto.js legge e toglie dalla barra (docs/piattaforma/11-statistiche.md). */
export const INDIRIZZI_BREVI = Object.freeze({
  '/ig': 'utm_source=instagram&utm_medium=bio&utm_campaign=profilo',
  '/tt': 'utm_source=tiktok&utm_medium=bio&utm_campaign=profilo',
  '/fb': 'utm_source=facebook&utm_medium=bio&utm_campaign=profilo',
  '/yt': 'utm_source=youtube&utm_medium=bio&utm_campaign=profilo',
  '/wa': 'utm_source=whatsapp&utm_medium=messaggio&utm_campaign=passaparola',   // da mandare a mano, più corto del link intero
});

async function instrada(request, env, ctx){
  const url = new URL(request.url);
  const breve = INDIRIZZI_BREVI[url.pathname.replace(/\/$/, '').toLowerCase()];
  if (breve && (request.method === 'GET' || request.method === 'HEAD')){
    const verso = new URL(`/?${breve}`, String(env.INDIRIZZO_PUBBLICO || '').trim() || url.origin);
    return new Response(null, { status: 302, headers: { location: verso.href, 'cache-control': 'public, max-age=300' } });
  }
  // un gioco scritto a mano, «/Tombola», «/oca»: la sua pagina (games/indirizzi.js); /tombola la servono i file statici
  const gioco = (request.method === 'GET' || request.method === 'HEAD') && rimandoGioco(url.pathname);
  if (gioco) return new Response(null, { status: 301, headers: { location: `${url.origin}${gioco}${url.search}`, 'cache-control': 'public, max-age=300' } });
  // una pagina aperta da un link o da sé (non ricaricata): presto.js chiede /api/stato?v=1 con la campagna in breve
  if (url.pathname === '/api/stato' && url.searchParams.get('v') === '1' && !automatico(request.headers.get('user-agent'))){
    conta(env, 'visita', { campagna: campagnaDa(url.searchParams), modo: arrivoDa(url.searchParams.get('a')), dispositivo: dispositivoDa(request.headers.get('user-agent')) });
    const p = visitaAllaSala(env, arrivoDa(url.searchParams.get('a')));   // la pagina non la aspetta
    ctx?.waitUntil?.(p);
  }
  const m = url.pathname.match(WS_PATH);
  if (m){
    if (!isRoomId(m[1])) return new Response('stanza non valida', { status: 400 });
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
    if (!ROLES.includes(url.searchParams.get('role'))) return new Response('ruolo non valido', { status: 400 });
    // solo le pagine di questo sito possono aprire stanze (i browser mandano sempre Origin con i WebSocket)
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(request);
  }
  // Gaming Hub: tavoli di gioco (uno per Durable Object «Table»)
  // G26 (docs/piattaforma/10-account-e-tavoli.md): corpo facoltativo { modo: 'amici'|'computer' }. Con
  // TAVOLI_APERTURA=account un tavolo con gli amici chiede un account confermato con i consensi (401 serve-account); da
  // ospite «computer» apre un tavolo da solo. Il proprietario e «da solo» li dice al tavolo solo il Worker, sulla
  // richiesta /crea che costruisce lui (nessuna intestazione del browser ci arriva).
  if (url.pathname === '/api/tavoli' && request.method === 'POST'){
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    const fermo = await limite(request, env, 'sensibile', 'tavoli');
    if (fermo) return fermo;
    if (Number(request.headers.get('content-length') || 0) > CORPO_TAVOLO_MAX) return risposta({ error: 'troppo-grande' }, 413);
    const m = leggiModo(await request.text());
    if (m.error) return risposta({ error: m.error }, m.status);
    // manutenzione dalla console (backoffice, fase 6): niente tavoli nuovi; quelli aperti continuano
    if (await manutenzione(env)) return risposta({ error: 'manutenzione' }, 503);
    const { apertura } = aperturaTavoli(env);
    // senza cookie di sessione non si carica nemmeno l'API (gli ospiti non pagano niente)
    const chi = haCookieSessione(request) ? await (await import('../../api/src/sessione-tavolo.js')).utenteDelTavolo(request, env, { consensi: true }) : null;
    const d = decidiTavolo({ apertura, modo: m.modo, utente: chi?.id || null });
    if (d.error) return risposta({ error: d.error }, d.status);
    const headers = new Headers();
    if (d.proprietario) headers.set(INTESTAZIONE_PROPRIETARIO, d.proprietario);
    if (d.solo) headers.set(INTESTAZIONE_SOLO, '1');
    headers.set(INTESTAZIONE_AMICI, m.modo === 'amici' ? '1' : '0');
    // la campagna da cui è arrivata la pagina (statistiche): il tavolo la tiene per contare le sue partite
    const campagna = { ...campagnaDa(m.campagna), primo: m.primo };
    if (testoCampagna(campagna)) headers.set(INTESTAZIONE_CAMPAGNA, testoCampagna(campagna));
    // le prove (nostre o di un browser automatico) non entrano nelle statistiche
    const prova = m.prova || automatico(request.headers.get('user-agent'));
    if (prova) headers.set(INTESTAZIONE_PROVA, '1');
    if (m.visita && !prova) headers.set(INTESTAZIONE_VISITA, '1');
    const ns = tavoli(env);
    for (let i = 0; i < 6; i++){
      const code = newCode();
      const r = await ns.get(ns.idFromName(code)).fetch(new Request(new URL(`/crea?code=${code}`, url), { method: 'POST', headers }));
      if (r.status === 201){ if (!prova) conta(env, 'tavolo', { campagna, modo: d.solo ? 'da-soli' : m.modo, account: !!d.proprietario, prima: m.primo }); return r; }
    }
    return new Response('nessun codice libero', { status: 503 });
  }
  // il tavolo c'è ancora? (apps/hub/src/net.js, dopo un collegamento non riuscito): 200 { code } oppure
  // 404 { error: 'non-trovato' }; con ?role=tv|p (e &schermo= della TV) anche { pieno: 'troppe-tv'|'troppi' } se un
  // collegamento nuovo resterebbe fuori. Dice solo questo, come già il WebSocket: niente nomi né carte.
  const tg = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})$/);
  if (tg && request.method === 'GET'){
    const fermo = await limite(request, env, 'api', 'tavoli');
    if (fermo) return fermo;
    if (!isCode(tg[1])) return new Response(JSON.stringify({ error: 'non-trovato' }), { status: 404, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    const ns = tavoli(env);                        // dove è nato il tavolo (in UE con TAVOLI_GIURISDIZIONE)
    return ns.get(ns.idFromName(tg[1])).fetch(new Request(new URL(`/esiste${url.search}`, url)));
  }
  // chi chiude la pagina o esce dall'account lascia il tavolo (apps/hub/src/net.js, diUscita): { key, quando }. La chiave
  // del telefono dice di chi è il posto, come nel saluto; il browser la manda anche a pagina chiusa (sendBeacon).
  const tu = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})\/uscita$/);
  if (tu){
    if (request.method !== 'POST') return risposta({ error: 'metodo' }, 405);
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    const fermo = await limite(request, env, 'api', 'tavoli');
    if (fermo) return fermo;
    if (!isCode(tu[1])) return risposta({ error: 'non-trovato' }, 404);
    const body = await request.text();
    if (body.length > CORPO_USCITA_MAX) return risposta({ error: 'troppo-grande' }, 413);
    const ns = tavoli(env);
    return ns.get(ns.idFromName(tu[1])).fetch(new Request(new URL('/uscita', url), { method: 'POST', body }));
  }
  const tm = url.pathname.match(/^\/api\/tavoli\/([A-Z]{5})\/ws$/);
  if (tm){
    if (!isCode(tm[1])) return new Response('codice non valido', { status: 400 });
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    const fermo = await limite(request, env, 'api', 'tavoli');
    if (fermo) return fermo;
    // chi è il giocatore (account facoltativi): lo dice la sessione letta qui, mai un'intestazione del client
    const ns = tavoli(env);
    return ns.get(ns.idFromName(tm[1])).fetch(await perIlTavolo(request, env));
  }
  // Abbinamento della TV (G26, 10-account-e-tavoli.md §5): la TV chiede un codice di 4 lettere e aspetta sul suo
  // WebSocket; il tavolo le dice dove andare (services/table/src/schermo.js). /collega lo chiama solo il tavolo.
  if (url.pathname === '/api/schermi' && request.method === 'POST'){
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    const fermo = await limite(request, env, 'sensibile', 'schermi');
    if (fermo) return fermo;
    if (!env.SCHERMI) return risposta({ error: 'schermi-spenti' }, 503);
    for (let i = 0; i < 6; i++){
      const codice = nuovoCodiceSchermo();
      const r = await env.SCHERMI.get(env.SCHERMI.idFromName(codice)).fetch(new Request(new URL(`/crea?codice=${codice}`, url), { method: 'POST' }));
      if (r.status === 201) return r;
    }
    return new Response('nessun codice libero', { status: 503 });
  }
  const sw = url.pathname.match(/^\/api\/schermi\/([A-Z]{4})\/ws$/);
  if (sw){
    if (!isCodiceSchermo(sw[1])) return new Response('codice non valido', { status: 400 });
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    const fermo = await limite(request, env, 'api', 'schermi');
    if (fermo) return fermo;
    if (!env.SCHERMI) return risposta({ error: 'schermi-spenti' }, 503);
    return env.SCHERMI.get(env.SCHERMI.idFromName(sw[1])).fetch(request);
  }
  // Leghe tra amici (una per Durable Object «Lega»): da fuori solo crea e azione; info e risultato li chiede il tavolo
  if (url.pathname === '/api/leghe' || /^\/api\/leghe\/[A-Z0-9]{6}$/.test(url.pathname)){
    if (request.method !== 'POST') return new Response('serve POST', { status: 405 });
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    if (!env.LEGHE) return new Response('leghe non attive', { status: 503 });
    const body = await request.text();
    if (body.length > CORPO_MAX) return new Response('richiesta troppo grande', { status: 413 });
    const stub = (code) => env.LEGHE.get(env.LEGHE.idFromName(code));
    if (url.pathname === '/api/leghe'){
      for (let i = 0; i < 6; i++){
        const code = nuovoCodiceLega();
        const r = await stub(code).fetch(new Request(new URL(`/crea?code=${code}`, url), { method: 'POST', body }));
        if (r.status !== 409) return r;
      }
      return new Response('nessun codice libero', { status: 503 });
    }
    const code = url.pathname.slice(-6);
    if (!isCodiceLega(code)) return new Response('codice non valido', { status: 400 });
    return stub(code).fetch(new Request(new URL('/azione', url), { method: 'POST', body }));
  }
  // Chi guarda il sito senza essere a un tavolo, solo con «Accetta» (apps/hub/src/presenza.js): la Sala conta i
  // collegamenti, senza sapere di chi sono (services/sala/src/sala.js).
  if (url.pathname === '/api/presenza'){
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    const fermo = await limite(request, env, 'api', 'presenza');
    if (fermo) return fermo;
    const s = salaDi(env);
    if (!s) return risposta({ error: 'spenta' }, 503);
    if (!automatico(request.headers.get('user-agent')) || url.searchParams.get('prova') === '1') return s.fetch(request);
    url.searchParams.set('prova', '1');
    return s.fetch(new Request(url, request));
  }
  // L'elenco dei tavoli aperti a tutti, in tempo reale (apps/hub/src/aperti.js, docs/gaming-hub/stanze-pubbliche.md)
  if (url.pathname === '/api/aperti'){
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
    if (!originAllowed(request.headers.get('Origin'), url, env)) return new Response('origine non ammessa', { status: 403 });
    const fermo = await limite(request, env, 'api', 'aperti');
    if (fermo) return fermo;
    const s = salaDi(env);
    if (!s) return risposta({ error: 'spenta' }, 503);
    if (!automatico(request.headers.get('user-agent')) || url.searchParams.get('prova') === '1') return s.fetch(request);
    url.searchParams.set('prova', '1');
    return s.fetch(new Request(url, request));
  }
  // La console resta anche con gli account spenti (piano gratuito): la serve la Sala (services/sala/src/durable.js).
  if (url.pathname.startsWith('/api/admin/') && env.SALA && String(env.ACCOUNTS || '').trim() !== 'accesi') return salaDi(env).fetch(request);
  // API della piattaforma (stato, account, profilo): services/api, caricata alla prima richiesta che la usa
  if (url.pathname.startsWith('/api/')) return (await import('../../api/src/index.js')).apiPer('worker').fetch(request, env, ctx);
  if (url.pathname === '/health') return new Response('ok', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  return null;
}

/**
 * I Durable Object dei tavoli. Con TAVOLI_GIURISDIZIONE («eu») gli oggetti nascono e restano in quella giurisdizione:
 * lo stato del tavolo (con l'id dell'utente e l'impronta della sessione per posto) solo in UE. Lo stesso codice dà un
 * id diverso con e senza giurisdizione: al cambio i tavoli aperti finiscono («tavolo non trovato») e le partite in coda
 * le scrive l'allarme dell'oggetto di prima (07-dati-personali.md §6). Vuota in sviluppo: workerd in locale non ha le
 * giurisdizioni. Le stanze del vecchio progetto (ROOMS) restano globali: archivio, nessun dato personale.
 */
/** Il sito è in manutenzione? (impostazione della console; senza account o senza database: no) */
async function manutenzione(env){
  if (String(env.ACCOUNTS || '').trim() !== 'accesi') return false;
  try { return (await (await import('../../api/src/impostazioni.js')).impostazioniDelSito(env)).manutenzione === true; }
  catch { return false; }
}

export const tavoli = (env) => (env.TAVOLI_GIURISDIZIONE ? env.TABLES.jurisdiction(env.TAVOLI_GIURISDIZIONE) : env.TABLES);

/** La richiesta per il Durable Object del tavolo: le intestazioni dell'utente e della sessione le mette solo il
 * server. Senza cookie di sessione non si carica nemmeno l'API (gli ospiti non pagano niente). */
async function perIlTavolo(request, env){
  const cookie = /tavolata\.session_token=/.test(request.headers.get('cookie') || '');
  if (cookie) return (await import('../../api/src/sessione-tavolo.js')).richiestaPerIlTavolo(request, env);
  if (!INTESTAZIONI_DEL_SERVER.some((h) => request.headers.has(h))) return request;
  const pulita = new Headers(request.headers);
  for (const h of INTESTAZIONI_DEL_SERVER) pulita.delete(h);
  return new Request(request, { headers: pulita });
}

/** Origine ammessa: la stessa del sito, più quelle elencate in ALLOWED_ORIGINS (separate da virgole), se c'è. */
export function originAllowed(origin, url, env = {}){
  if (!origin) return false;
  if (origin === url.origin) return true;
  return String(env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean).includes(origin);
}

export class Room {
  constructor(ctx, env){
    this.ctx = ctx;
    this.env = env;
    this.room = null;           // si ricarica dallo storage dopo l'ibernazione
    this.serial = createSerial();
    // battito del WebSocket servito senza svegliare l'oggetto (tiene vivi i NAT e i proxy sulle connessioni mute)
    if (typeof ctx.setWebSocketAutoResponse === 'function' && typeof globalThis.WebSocketRequestResponsePair === 'function')
      ctx.setWebSocketAutoResponse(new globalThis.WebSocketRequestResponsePair(WS_PING, WS_PONG));
  }
  async load(){
    if (!this.room) this.room = (await this.ctx.storage.get('room')) || createRoom();
    return this.room;
  }
  async save(){
    await this.ctx.storage.put('room', this.room);
    await this.ctx.storage.setAlarm(Date.now() + ROOM_DEFAULTS.idleTtlMs);
  }
  conns(){
    return this.ctx.getWebSockets().map(ws => ({
      ws,
      att: ws.deserializeAttachment() || {},
      send: t => ws.send(t),
      close: (code, why) => ws.close(code, why),
      retire(){ ws.serializeAttachment({ ...this.att, gone: true }); },
    }));
  }
  liveCount(){ return this.conns().filter(c => !c.att.gone).length; }
  async fetch(request){
    const role = new URL(request.url).searchParams.get('role');
    if (this.liveCount() >= ROOM_DEFAULTS.maxConns) return new Response('troppi collegamenti', { status: 429 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, message){
    if (typeof message !== 'string'){ ws.close(4000, 'binario'); return; }
    if (message === WS_PING){ ws.send(WS_PONG); return; }   // di solito risponde già l'auto-risposta
    return this.serial(async () => {
      const room = await this.load();
      const conns = this.conns();
      const self = conns.find(c => c.ws === ws);
      if (!self) return;
      const result = await handleMessage(room, self.att, message, liveOf(conns, self));
      ws.serializeAttachment(self.att);
      if (result.reset){ await this.ctx.storage.deleteAll(); this.room = createRoom(); }
      else await this.save();
      deliver(result, self, conns);
    });
  }
  async webSocketClose(ws, code){
    try { ws.close(1000, 'chiuso'); } catch { /* già chiuso */ }   // completa la chiusura dal lato del servizio
    return this.serial(async () => {
      const att = ws.deserializeAttachment() || {};
      if (att.gone) return;                                    // errore seguito da chiusura: si avvisa una volta sola
      try { ws.serializeAttachment({ ...att, gone: true }); } catch { /* */ }
      const room = await this.load();
      const conns = this.conns();
      const self = conns.find(c => c.ws === ws) || { ws, att, send(){}, close(){} };
      self.att = { ...att, gone: true };
      const result = handleClose(room, att, liveOf(conns, self));
      if (!result.reset) await this.save();
      deliver(result, self, conns);
    });
  }
  async webSocketError(ws){ return this.webSocketClose(ws, 1011); }
  async alarm(){
    const room = await this.load();
    if (isExpired(room, Date.now(), this.liveCount())){ await this.ctx.storage.deleteAll(); this.room = createRoom(); }
    else await this.ctx.storage.setAlarm(Date.now() + ROOM_DEFAULTS.idleTtlMs);
  }
}
