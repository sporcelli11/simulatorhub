// Trasmissione · la TV diventa il tavolo, le carte restano sul telefono di chi trasmette. Dove il browser ha la
// Presentation API (Chrome su Android e sul computer) il telefono chiede a Chromecast / Google TV di aprire la pagina
// del tavolo (#/tv/CODICE): la TV mostra una pagina sua, il telefono continua a mostrare la mano. Dove non c'è (iPhone,
// Firefox) resta la duplicazione dello schermo: questo schermo diventa il tavolo e qui le carte non si vedono (il
// telefono prima lascia il posto: main.js, specchio; durante la partita il posto resta e il pulsante lo dice).
import { ICON } from './icons.js';
import { memo } from './store.js';
import { soloVoce } from './dati.js';

let cast = null, castCode = null, castState = '';
let changed = () => {};
let where = () => ({});
/** Collega il modulo all'app: refresh() ridisegna, route() dice dove siamo (inPartita: seduto in una partita in corso). */
export function initCast({ refresh, route }){ changed = refresh; where = route; }

export const castSupported = () => typeof window.PresentationRequest === 'function' && !!navigator.presentation;
export const isReceiver = !!navigator.presentation?.receiver;
if (isReceiver) document.documentElement.dataset.ricevitore = '1';
export const tvUrl = (code) => `${location.origin}${location.pathname}#/tv/${code}`;
export const joinUrl = (code) => `${location.origin}${location.pathname}#/t/${code}`;

function attachCast(c, code){
  cast = c; castCode = code; castState = c.state;
  memo.set(`tavolata.tv.${code}`, c.id);
  const upd = () => { castState = c.state; if (c.state === 'terminated'){ memo.set(`tavolata.tv.${code}`, null); if (cast === c){ cast = null; castCode = null; } } changed(); };
  c.addEventListener?.('connect', upd); c.addEventListener?.('close', upd); c.addEventListener?.('terminate', upd);
  changed();
}
export const onAir = (code) => !!cast && castCode === code && castState !== 'terminated' && castState !== 'closed';
export function castTo(code){
  if (!castSupported()) return castHelp(code);
  let req;
  try { req = new PresentationRequest([tvUrl(code)]); } catch { return castHelp(code); }
  req.start().then((c) => attachCast(c, code)).catch((e) => {
    if (e?.name === 'NotFoundError') return castHelp(code, 'nessuna');
    if (e?.name !== 'AbortError' && e?.name !== 'NotAllowedError') castHelp(code);
  });
}
export function prepareCast(code){
  if (!castSupported()) return;
  try {
    // il menu «Trasmetti» del browser (Chrome sul computer) manda il tavolo invece della scheda intera
    const req = new PresentationRequest([tvUrl(code)]);
    navigator.presentation.defaultRequest = req;
    req.onconnectionavailable = (e) => attachCast(e.connection, code);
    const id = memo.get(`tavolata.tv.${code}`);
    if (id && !onAir(code)) new PresentationRequest([tvUrl(code)]).reconnect(id).then((c) => attachCast(c, code)).catch(() => memo.set(`tavolata.tv.${code}`, null));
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
  d.innerHTML = `<form method="dialog" class="foglio-chiudi"><button class="btn icona" aria-label="Chiudi">${ICON.chiudi}</button></form>
    <h2 id="aiuto-tv-titolo">Trasmetti il tavolo sulla TV</h2>
    ${why === 'nessuna' ? '<p class="avviso errore">Non trovo TV o Chromecast: devono essere accesi e sulla stessa rete Wi‑Fi di questo dispositivo.</p>' : ''}
    <div class="passo-tv"><h3>${ICON.tv} Chromecast o Google TV</h3>
      ${dispositivi(['Chrome su Android', 'Chrome sul computer'])}
      <p>Tocca «Collega la TV» e scegli la TV.</p>
      ${schema([['tv', 'il tavolo'], ['carte', 'le tue carte qui']], 'La TV mostra il tavolo e le tue carte restano su questo telefono.')}
      ${castSupported() ? '' : '<p class="nota">Questo browser non sa trasmettere una pagina: apri il tavolo con Chrome.</p>'}</div>
    <div class="passo-tv"><h3>${ICON.specchio} AirPlay o «Duplica schermo»</h3>
      ${dispositivi(['iPhone', 'iPad', 'Mac'])}
      <p>Su questi dispositivi il browser può solo duplicare lo schermo intero.</p>
      ${schema([['specchio', 'questo schermo sulla TV'], ['carte', 'le carte sugli altri telefoni']], 'Questo schermo va sulla TV e fa da tavolo: qui le carte non si vedono, si gioca dagli altri telefoni.')}
      ${code && here.page !== 'tv' ? (here.inPartita
        ? '<button class="btn secondario" type="button" disabled aria-describedby="specchio-perche">Prima finisci la partita</button><p class="nota" id="specchio-perche">Hai un posto in questa partita: quando finisce, questo schermo può fare da tavolo.</p>'
        : `<button class="btn secondario" type="button" data-act="specchio" data-code="${code}">Usa questo schermo come tavolo</button>`) : ''}
      <ul class="nota percorsi-tv"><li><span class="dispositivo">iPhone</span>Centro di Controllo › Duplica schermo</li><li><span class="dispositivo">Android</span>Impostazioni rapide › Trasmetti</li></ul></div>`;
  if (!d.open) d.showModal();
}
