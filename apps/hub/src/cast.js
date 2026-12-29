// Trasmissione · la TV diventa il tavolo, le carte restano sul telefono di chi trasmette. Dove il browser ha la
// Presentation API (Chrome su Android e sul computer) il telefono chiede a Chromecast / Google TV di aprire la pagina
// del tavolo (#/tv/CODICE): la TV mostra una pagina sua, il telefono continua a mostrare la mano. Dove non c'è (iPhone,
// Firefox) resta la duplicazione dello schermo: questo schermo diventa il tavolo e qui le carte non si vedono (il
// telefono prima lascia il posto: main.js, specchio; durante la partita il posto resta e il pulsante lo dice).
import { ICON } from './icons.js';
import { memo } from './store.js';
import { soloVoce } from './dati.js';
import { indirizzoSito, origineSito } from './indirizzo.js';
import { LINGUA, CASA, casaDi } from '../../../games/indirizzi.js';

let cast = null, castCode = null, castState = '';
let changed = () => {};
let where = () => ({});
/** Collega il modulo all'app: refresh() ridisegna, route() dice dove siamo (inPartita: seduto in una partita in corso). */
export function initCast({ refresh, route }){ changed = refresh; where = route; }

/** Chrome su Android manda al Chromecast solo un'app registrata da Google (ricevitore Cast con il suo ID), non una pagina
 *  qualsiasi: con un indirizzo https la ricerca finisce sempre in «nessuna TV», anche sulla stessa rete (segnalazione
 *  dell'utente dell'08/12). Finché Desco non ha il suo ID, su Android si spiega la strada del computer. Chrome sul
 *  computer trasmette anche una scheda qualsiasi (menu ⋮ › Trasmetti). */
export const CAST_APP_ID = '6FCB88E9';   // ricevitore «Desco» registrato dall'utente l'08/12 (G16)
/** Il canale dei messaggi fra il telefono e il ricevitore Cast: il telefono manda il codice del tavolo. */
export const CAST_NS = 'urn:x-cast:it.desco.tavolo';
export const suAndroid = () => /Android/i.test(navigator.userAgent || '');
/** Su Android con l'ID registrato si passa dal Cast SDK di Chrome (cast_sender.js), non dalla Presentation API. */
let sdkFallito = false;   // browser senza Cast (Samsung Internet, Firefox su Android): si torna alla strada del computer
const conSdk = () => suAndroid() && !!CAST_APP_ID && !sdkFallito;
/** Dentro l'app Desco per Android (apps/android) il ponte DescoApp mostra la lista degli schermi di casa (Chromecast,
 *  TV Samsung) e risponde con window.__descoTv({stato, nome, codice}) (DECISIONI G17). */
const app = () => globalThis.DescoApp || null;
export const castSupported = () => !!app() || conSdk() || (typeof window.PresentationRequest === 'function' && !!navigator.presentation && !suAndroid());
/** La pagina aperta dal Chromecast come ricevitore Cast (indirizzo registrato: /?ricevitore=cast). */
export const isCastReceiver = /(?:^|[?&])ricevitore=cast(?:&|$)/.test(globalThis.location?.search || '');
export const isReceiver = !!navigator.presentation?.receiver || isCastReceiver;
if (isReceiver) document.documentElement.dataset.ricevitore = '1';

/** Carica uno script di Google Cast una volta sola. → Promise */
const caricati = new Map();
function carica(src){
  if (!caricati.has(src)) caricati.set(src, new Promise((ok, no) => {
    const el = document.createElement('script'); el.src = src; el.async = true;
    el.onload = () => ok(); el.onerror = () => { caricati.delete(src); no(new Error('cast-sdk')); };
    document.head.append(el);
  }));
  return caricati.get(src);
}

/**
 * Il ricevitore Cast: la TV apre /?ricevitore=cast, avvia il contesto del ricevitore (CAF) e aspetta il codice del
 * tavolo dal telefono; allora mostra #/tv/CODICE nella stessa pagina (cambia solo l'hash: il contesto resta vivo).
 */
let parla = LINGUA;
export function avviaRicevitoreCast(){
  if (!isCastReceiver || globalThis.__descoCeduto) return;   // la pagina di prima tiene il contesto e i messaggi
  carica('https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js').then(() => {
    const f = window.cast?.framework;
    if (!f) return;
    const ctx = f.CastReceiverContext.getInstance();
    ctx.addCustomMessageListener(CAST_NS, (e) => {
      let d = e?.data;
      if (typeof d === 'string'){ try { d = JSON.parse(d); } catch { d = null; } }
      const c = String(d?.codice || '').toUpperCase();
      if (d?.lingua && d.lingua !== parla) return cediRicevitore(d.lingua, c);
      if (/^[A-Z]{5}$/.test(c) && location.hash !== `#/tv/${c}`) location.hash = `#/tv/${c}`;
    });
    const o = new f.CastReceiverOptions();
    o.disableIdleTimeout = true;   // nessun video: senza questo il ricevitore si chiude dopo qualche minuto
    o.customNamespaces = { [CAST_NS]: f.system.MessageType.JSON };
    ctx.start(o);
  }).catch(() => { /* fuori dal Chromecast lo script non serve */ });
}

/** Il telefono che trasmette usa l'altra lingua. Cambiare pagina spegnerebbe il contesto del ricevitore: qui si carica
 *  il programma dell'altra lingua nella stessa pagina e questo si ferma (globalThis.__descoCeduto dice chi comanda;
 *  main.js lo guarda prima di disegnare). Il codice del tavolo arriva con l'hash, come sempre. Provato solo con un
 *  ricevitore simulato (tools/e2e/hub-inglese.mjs): su un Chromecast vero è da verificare. */
function cediRicevitore(lingua, codice){
  if (!/^(it|en)$/.test(lingua) || !/^[A-Z]{5}$/.test(codice)) return;
  parla = lingua;
  fetch(casaDi(lingua)).then((r) => { if (!r.ok) throw new Error('pagina'); return r.text(); }).then((h) => {
    const script = h.match(/<script type="module"[^>]* src="([^"]+)"/)?.[1], stili = h.match(/<link rel="stylesheet"[^>]* href="([^"]+)"/)?.[1];
    if (!script || !script.startsWith('/assets/')) throw new Error('script');
    globalThis.__descoCeduto = lingua;
    document.documentElement.lang = lingua;
    if (stili && !document.querySelector(`link[href="${stili}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: stili }));
    location.hash = `#/tv/${codice}`;
    return import(/* @vite-ignore */ script);
  }).catch(() => { globalThis.__descoCeduto = undefined; parla = LINGUA; location.hash = `#/tv/${codice}`; });
}

/** Il telefono Android chiede la TV con il Cast SDK e le manda il codice del tavolo. La sessione fa da «connessione»
 *  come quella della Presentation API (stato, chiusura), così il resto dell'app non cambia. */
let sdkPronto = null;
function sdkMittente(){
  if (!sdkPronto) sdkPronto = new Promise((ok, no) => {
    window.__onGCastApiAvailable = (disponibile) => (disponibile ? ok() : no(new Error('cast-sdk')));
    carica('https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1').catch(no);
  }).then(() => {
    const ctx = window.cast.framework.CastContext.getInstance();
    ctx.setOptions({ receiverApplicationId: CAST_APP_ID, autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED });
    return ctx;
  }).catch((e) => { sdkPronto = null; sdkFallito = true; throw e; });
  return sdkPronto;
}
class ConnessioneCast extends EventTarget {
  constructor(ctx, session){
    super(); this.ctx = ctx; this.id = session.getSessionId?.() || 'cast'; this.state = 'connected';
    const f = window.cast.framework;
    ctx.addEventListener(f.CastContextEventType.SESSION_STATE_CHANGED, (e) => {
      if (e.sessionState === f.SessionState.SESSION_ENDED){ this.state = 'terminated'; this.dispatchEvent(new Event('terminate')); }
    });
  }
  terminate(){ try { this.ctx.endCurrentSession(true); } catch { /* */ } }
}
function castConSdk(code){
  sdkMittente().then((ctx) => ctx.requestSession().then(() => {
    const s = ctx.getCurrentSession();
    s.sendMessage(CAST_NS, { codice: code, lingua: LINGUA });
    attachCast(new ConnessioneCast(ctx, s), code);
  }, (err) => {
    if (err === 'cancel') return;
    castHelp(code, err === 'receiver_unavailable' ? 'nessuna' : '');
  })).catch(() => castHelp(code));
}
/** Gli indirizzi del tavolo per la TV e per chi entra: sul dominio pubblico (indirizzo.js), anche se la pagina è
 *  aperta dal vecchio indirizzo. */
export const tvUrl = (code) => `${origineSito()}${CASA}#/tv/${code}`;   // nella lingua di questo telefono: una pagina trasmessa non cambia indirizzo
export const joinUrl = (code) => indirizzoSito(`#/t/${code}`);

function attachCast(c, code){
  cast = c; castCode = code; castState = c.state;
  memo.set(`desco.tv.${code}`, c.id);
  const upd = () => { castState = c.state; if (c.state === 'terminated'){ memo.set(`desco.tv.${code}`, null); if (cast === c){ cast = null; castCode = null; } } changed(); };
  c.addEventListener?.('connect', upd); c.addEventListener?.('close', upd); c.addEventListener?.('terminate', upd);
  changed();
}
export const onAir = (code) => !!cast && castCode === code && castState !== 'terminated' && castState !== 'closed';
class ConnessioneApp extends EventTarget {
  constructor(code){ super(); this.id = `app-${code}`; this.state = 'connected'; }
  terminate(){ try { app()?.scollegaTv(); } catch { /* */ } }
  chiusa(){ this.state = 'terminated'; this.dispatchEvent(new Event('terminate')); }
}
if (typeof window !== 'undefined') window.__descoTv = (s) => {
  const code = String(s?.codice || '');
  if (s?.stato === 'collegata' && /^[A-Z]{5}$/.test(code)){ if (!onAir(code)) attachCast(new ConnessioneApp(code), code); }
  else if (s?.stato === 'chiusa' && cast instanceof ConnessioneApp) cast.chiusa();
};
export function castTo(code){
  if (app()){ try { app().collegaTv(code); } catch { castHelp(code); } return; }
  if (!castSupported()) return castHelp(code);
  if (conSdk()) return castConSdk(code);
  let req;
  try { req = new PresentationRequest([tvUrl(code)]); } catch { return castHelp(code); }
  req.start().then((c) => attachCast(c, code)).catch((e) => {
    if (e?.name === 'NotFoundError') return castHelp(code, 'nessuna');
    if (e?.name !== 'AbortError' && e?.name !== 'NotAllowedError') castHelp(code);
  });
}
export function prepareCast(code){
  if (!castSupported() || conSdk() || app()) return;
  try {
    // il menu «Trasmetti» del browser (Chrome sul computer) manda il tavolo invece della scheda intera
    const req = new PresentationRequest([tvUrl(code)]);
    navigator.presentation.defaultRequest = req;
    req.onconnectionavailable = (e) => attachCast(e.connection, code);
    const id = memo.get(`desco.tv.${code}`);
    if (id && !onAir(code)) new PresentationRequest([tvUrl(code)]).reconnect(id).then((c) => attachCast(c, code)).catch(() => memo.set(`desco.tv.${code}`, null));
  } catch { /* browser senza trasmissione */ }
}
export function stopCast(){ try { cast?.terminate(); } catch { /* */ } cast = null; castCode = null; changed(); }

/** Su che cosa vale una strada: i nomi dei dispositivi in fila, testo piatto (niente fondo: con il fondo chiaro
 *  sembravano pulsanti spenti, come «Prima finisci la partita»; valutazione dopo l'unione, 22). */
const dispositivi = (lista) => `<p class="dispositivi">${lista.map((d) => `<span class="dispositivo">${d}</span>`).join('')}</p>`;
/** Che cosa va dove, in due coppie icona + parole (solo per l'occhio: la frase intera va al lettore di schermo). Il
 *  telefono no: accanto allo specchio del titolo non si distinguerebbe (14 §1, due icone sulla stessa schermata). */
const schema = (coppie, voce) => `<p class="schema-tv"><span class="schema-vista" aria-hidden="true">${coppie.map(([ico, t]) => `<span class="schema-voce">${ICON[ico]}<span>${t}</span></span>`).join('')}</span>${soloVoce(voce)}</p>`;

/** Aiuto alla trasmissione: Chromecast dove si può, altrimenti duplicazione dello schermo. Per ogni strada: su che
 *  cosa vale (etichette), il passo da fare in una riga, che cosa va sulla TV e che cosa resta qui (icona + parole). */
export function castHelp(code, why = ''){
  let d = document.getElementById('aiuto-tv');
  if (!d){ d = document.createElement('dialog'); d.id = 'aiuto-tv'; d.className = 'dialogo foglio'; d.setAttribute('aria-labelledby', 'aiuto-tv-titolo'); document.body.append(d); }
  const here = where();
  const android = suAndroid() && !conSdk();
  d.innerHTML = `<form method="dialog" class="foglio-chiudi"><button class="btn icona" aria-label="Chiudi">${ICON.chiudi}</button></form>
    <h2 id="aiuto-tv-titolo">Trasmetti il tavolo sulla TV</h2>
    ${why === 'nessuna' ? '<p class="avviso errore">Non abbiamo trovato né TV né Chromecast. Controlla che siano accesi e collegati alla stessa rete Wi‑Fi di questo dispositivo.</p>' : ''}
    ${android ? `<div class="passo-tv"><h3>${ICON.tv} Chromecast o Google TV</h3>
      ${dispositivi(['Chrome sul computer'])}
      <p>Chrome su Android non può trasmettere questa pagina. Sul computer apri questo indirizzo con Chrome, scegli ⋮ › Trasmetti e poi la TV.</p>
      ${code ? `<p class="indirizzo-tv"><code>${tvUrl(code).replace(/^https?:\/\//, '')}</code></p>` : ''}
      ${schema([['tv', 'il tavolo'], ['carte', 'le tue carte qui']], 'La TV mostra il tavolo, mentre le tue carte restano sul telefono.')}</div>`
    : `<div class="passo-tv"><h3>${ICON.tv} Chromecast o Google TV</h3>
      ${dispositivi(conSdk() ? ['Chrome su Android'] : ['Chrome sul computer'])}
      <p>Al tavolo tocca «Collega la TV» e scegli la tua TV.</p>
      ${schema([['tv', 'il tavolo'], ['carte', 'le tue carte qui']], 'La TV mostra il tavolo, mentre le tue carte restano sul telefono.')}
      ${castSupported() ? '' : '<p class="nota">Questo browser non permette di trasmettere una singola pagina. Apri il tavolo con Chrome.</p>'}</div>`}
    <div class="passo-tv"><h3>${ICON.specchio} AirPlay o «Duplica schermo»</h3>
      ${dispositivi(android ? ['Android', 'iPhone', 'iPad'] : ['iPhone', 'iPad', 'Mac'])}
      <p>Su questi dispositivi il browser può solo duplicare lo schermo intero.</p>
      ${schema([['specchio', 'questo schermo sulla TV'], ['carte', 'le carte sugli altri telefoni']], 'Su questo schermo vedi il tavolo, non le carte. Per giocare, usa i telefoni.')}
      ${code && here.page !== 'tv' ? (here.inPartita
        ? '<button class="btn secondario" type="button" disabled aria-describedby="specchio-perche">Prima finisci la partita</button><p class="nota" id="specchio-perche">Hai già un posto in questa partita. Quando finisce, puoi usare questo schermo come tavolo.</p>'
        : `<button class="btn secondario" type="button" data-act="specchio" data-code="${code}">Usa questo schermo come tavolo</button>`) : ''}
      <ul class="nota percorsi-tv"><li><span class="dispositivo">iPhone</span>Centro di Controllo › Duplica schermo</li><li><span class="dispositivo">Android</span>Impostazioni rapide › Trasmetti</li></ul></div>
    ${code && here.codiceTv ? `<p class="altri-link"><button class="link" type="button" data-act="codice-tv" data-code="${code}">${ICON.tv}La TV mostra un codice? Scrivilo qui</button></p>` : ''}`;
  if (!d.open) d.showModal();
}
