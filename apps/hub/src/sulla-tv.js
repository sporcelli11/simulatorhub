// «Gioca sulla TV» (#/sulla-tv; desco.games/tv porta qui). Richiesta di Sergio del 22/12/2026: giocare sulla TV deve
// essere evidente a chi vede Desco la prima volta, e la strada giusta dipende dalla TV di casa. Si parte dal telefono:
// molte TV non hanno un browser (Android TV, Google TV, Chromecast) e lì si trasmette; dove la TV o la Fire TV Stick
// ha un browser, si apre desco.games/tv e il telefono inquadra il QR. Sulla TV stessa questa pagina non si vede: la
// TV va subito a «Collega questa TV» (main.js). Che cosa è provato e che cosa no:
// docs/gaming-hub/ricerca/tv-compatibilita.md.
import { ICON } from './icons.js';
import { disegnoPasso } from './locandine.js';
import { sezioneHTML } from './dati.js';
import { hostSito } from './indirizzo.js';

/** L'indirizzo corto da scrivere con il telecomando: desco.games/tv. */
export const indirizzoTv = () => `${hostSito()}/tv`;

const PASSI_TV = () => [
  ['Apri il tavolo sul telefono', 'Scegli il gioco e tocca «Con gli amici».'],
  ['Tocca «Collega la TV»', 'Il telefono ti dice come collegare la tua TV: trasmetti con Chromecast, oppure inquadri il QR che la TV mostra.'],
  ['Gioca', 'Sulla TV c’è il tavolo. Le carte restano sui telefoni.'],
];

/** Le strade, una per tipo di TV: [icona, titolo, su che cosa vale, che cosa fare]. */
const STRADE = () => [
  ['tv', 'Chromecast e Google TV', ['Chromecast', 'Google TV', 'TV Android'],
    'Al tavolo tocca «Collega la TV» e scegli la TV dall’elenco. Funziona con Chrome su Android e con Chrome sul computer. Il telefono e la TV devono stare sulla stessa rete Wi‑Fi.'],
  ['mondo', 'TV con il browser', ['Samsung', 'LG', 'Fire TV Stick'],
    `Sulla TV apri il browser e scrivi <b>${indirizzoTv()}</b>. La TV mostra un codice QR: inquadralo con la fotocamera del telefono. Sulla Fire TV Stick il browser si chiama Silk.`],
  ['specchio', 'AirPlay da iPhone, iPad e Mac', ['Apple TV', 'TV con AirPlay'],
    'Al tavolo tocca «Collega la TV», poi apri il Centro di Controllo e tocca «Duplica schermo». La TV mostra quello che vedi sullo schermo, quindi su quello schermo si apre il tavolo e le carte si giocano dai telefoni.'],
  ['computer', 'Computer con il cavo HDMI', ['Windows', 'Mac'],
    'Collega il computer alla TV, apri Desco sul computer e tocca «Usa questo schermo come TV».'],
];

const dispositivi = (lista) => `<p class="dispositivi">${lista.map((d) => `<span class="dispositivo">${d}</span>`).join('')}</p>`;

/** La pagina «Gioca sulla TV». */
export function sullaTvHTML(testa){
  const passi = `<ol class="passi passi-disegnati">${PASSI_TV().map(([t, s], i) => `<li class="passo"><span class="passo-disegno" aria-hidden="true">${disegnoPasso(i)}</span><span class="passo-testo"><b>${t}</b><span>${s}</span></span></li>`).join('')}</ol>`;
  const strade = `<div class="strade-tv">${STRADE().map(([ico, t, su, s]) => `<div class="strada-tv"><h3>${ICON[ico] || ICON.tv}<span>${t}</span></h3>${dispositivi(su)}<p>${s}</p></div>`).join('')}</div>`;
  const domande = `<div class="voci-tv">
      <p><b>Serve la stessa rete Wi‑Fi?</b> Per il QR no: la TV e i telefoni si parlano attraverso Internet, anche dalla rete degli ospiti. Per Chromecast e AirPlay sì.</p>
      <p><b>La TV dice che il browser è troppo vecchio?</b> Succede con le TV più vecchie del 2022. Usa una Fire TV Stick, un Chromecast o un computer con il cavo.</p>
      <p><b>Si è scollegata la TV?</b> Il tavolo resta. Riapri ${indirizzoTv()} sulla TV, oppure tocca di nuovo «Collega la TV».</p></div>`;
  return `<div class="pagina sulla-tv">${testa}<main class="contenuto stretto">
    <p class="sulla-tv-frase">Sulla TV si vede il tavolo, e ognuno gioca le sue carte dal telefono.</p>
    ${sezioneHTML('tv-passi', 'In tre passi', passi)}
    ${sezioneHTML('tv-strade', 'Come si collega la tua TV', strade)}
    ${sezioneHTML('tv-domande', 'Se qualcosa non va', domande)}
    <div class="azione-schermo"><a class="bt" href="#/gioca" data-nav>${ICON.gioca}<span>Scegli il gioco</span></a>
      <button type="button" class="btn secondario schermo-tavolo" data-act="schermo-tavolo">${ICON.tv}<span>Usa questo schermo come TV</span></button></div>
  </main></div>`;
}

/** L'invito sull'Inizio: una riga grande che porta alla guida. */
export const invitoTvHTML = () => `<a class="invito-leghe invito-tv" href="#/sulla-tv" data-nav><span class="invito-ico" aria-hidden="true">${ICON.tv}</span><span><b>Gioca sulla TV</b><span>Il tavolo sulla TV, le carte sul telefono. Ti spieghiamo come.</span></span>${ICON.avanti}</a>`;
