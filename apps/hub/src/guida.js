// La guida di Desco (#/come; desco.games/guida porta qui). Richiesta di Sergio del 22/12/2026: semplice, sempre a portata
// di mano, per chi non ha confidenza con questa tecnologia. Sei capitoli numerati nell'ordine in cui servono, ognuno con
// la schermata vera (public/racconto/) e poche righe che dicono che cosa toccare; in fondo i problemi più comuni. Ogni
// capitolo ha il suo indirizzo (#/come/tv, #/come/problemi …: main.js ci scorre). Le parole fra «» sono quelle scritte
// sui pulsanti dell'app: se un pulsante cambia nome, cambiano anche qui (test/hub/racconto.test.mjs).
import { ICON } from './icons.js';
import { apribile } from './regole.js';
import { tvVera, telVero, telScegli } from './racconto.js';

const passi = (l) => `<ol class="gd-passi">${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const vai = (href, ico, testo) => `<a class="gd-vai" href="${href}" data-nav>${ICON[ico]}<span>${testo}</span></a>`;
/** Il telefono con i numeri accanto: che cosa c'è sullo schermo durante una partita. */
const CONTROLLER = [
  ['26%', 'Il tavolo, con tutti i giocatori. Il nome d’oro è di chi deve giocare.'],
  ['49%', '«Tocca a te» compare quando è il tuo turno.'],
  ['66%', 'Questa è la tua carta. La vedi solo tu.'],
  ['87%', 'I pulsanti con le mosse che puoi fare adesso.'],
];
const PROBLEMI = [
  ['La TV non compare quando tocco «Trasmetti»', 'Controlla che il telefono e la TV siano sulla stessa rete Wi‑Fi e apri Desco con Chrome. Se la TV ha il browser, puoi aprire desco.games/tv e inquadrare il QR.'],
  ['La TV non ha il browser e non riceve la trasmissione', 'Collega un computer alla TV con il cavo HDMI, apri Desco e tocca «Usa questo schermo come TV». Oppure giocate senza TV: il tavolo si vede su ogni telefono.'],
  ['Il telefono non legge il QR', 'Pulisci la fotocamera e avvicinati alla TV. Se non basta, apri desco.games, tocca «Ho un codice» e scrivi le 5 lettere che vedi sulla TV.'],
  ['La pagina si è chiusa durante la partita', 'Il posto resta tuo per un minuto. Riapri subito desco.games sullo stesso telefono e tocca il nome del gioco in alto, oppure scrivi il codice del tavolo. Dopo un minuto uscirai dalla partita e non potrai rientrare.'],
  ['Devo cambiare telefono a metà partita', 'Tocca i tre puntini in alto e leggi il codice del posto, di 4 cifre. Chiudi Desco su questo telefono, entra al tavolo con l’altro telefono e scrivi il codice.'],
  ['La TV si è spenta o si è scollegata', 'La partita continua sui telefoni. Quando la TV è di nuovo accesa, chi ha aperto il tavolo tocca «Ricollega».'],
  ['Un giocatore ha lasciato il tavolo', 'Nei giochi in cui può giocare anche il computer, dopo 3 minuti senza una mossa il computer gioca una volta al posto suo. Chi ha aperto il tavolo può anche fermare la partita dai tre puntini.'],
];

/** I capitoli: [id, titolo breve per l'indice, icona, titolo, immagine, testo]. */
const CAPITOLI = ({ nota }) => [
  ['tv', 'La TV', 'tv', 'Collega la TV', `<span class="ra-quadro ra-q2">${tvVera('tv-collega')}${telVero('tel-collega-tv')}</span>`,
    `${passi(['Scegli un gioco sul telefono e tocca «Con gli amici». Si apre il tavolo.', 'Tocca «Collega la TV».',
      'Con Chromecast o Google TV tocca «Trasmetti» e scegli la TV dall’elenco. Con una TV Samsung, LG o una Fire TV Stick apri il browser della TV, scrivi <b>desco.games/tv</b> e inquadra il QR.'])}
    <p>Con un iPhone puoi usare anche AirPlay: la guida per la TV ti spiega come fare.</p>
    ${vai('#/sulla-tv', 'tv', 'Come si collega la tua TV')}`],
  ['invita', 'Gli altri', 'persone', 'Fai entrare gli altri', `<span class="ra-quadro ra-q2">${tvVera('tv-qr')}${telVero('tel-nome')}</span>`,
    `${passi(['Chi è con te apre la fotocamera del telefono e inquadra il QR che c’è sulla TV. Senza TV, il QR compare sul tuo telefono se tocchi «Invita».', 'Scrive il nome e tocca «Siediti».',
      'A chi è lontano invia il link: tocca «Invita», poi «Invia il link».'])}${nota}`],
  ['gioco', 'Il gioco', 'carte', 'Scegli un gioco', `<span class="ra-quadro ra-q1">${telScegli()}</span>`,
    `<p>Sotto ogni gioco leggi in quanti si gioca e quanto dura. In alto puoi vedere solo i giochi di Natale, quelli in due o quelli veloci.</p>
    <p>Se non conosci le regole, apri la pagina del gioco e tocca «Fai un giro di prova»: ti spiega una mossa alla volta. Al tavolo puoi cambiare gioco prima di cominciare: tocca il suo nome in alto.</p>
    ${vai('#/gioca', 'carte', 'Guarda tutti i giochi')}`],
  ['telefono', 'Il telefono', 'telefono', 'Usa il telefono come controller', `<span class="ra-quadro ra-numeri">${telVero('tel-marco')}${CONTROLLER.map(([y], i) => `<i style="top:${y}">${i + 1}</i>`).join('')}</span>`,
    `${passi(CONTROLLER.map(([, t]) => t))}<p>Le carte si giocano con il dito, toccandole o trascinandole. I pulsanti cambiano da gioco a gioco.</p>`],
  ['partita', 'La partita', 'gioca', 'Inizia e finisci una partita', `<span class="ra-quadro ra-q2">${tvVera('tv-fine')}${telVero('tel-fine')}</span>`,
    `${passi(['Chi ha aperto il tavolo è il capotavola. Quando ci siete tutti, tocca «Via!».', 'Alla fine la TV mostra chi ha vinto. Il capotavola tocca «Un’altra partita» oppure «Cambia gioco».',
      'Per smettere prima, tocca i tre puntini in alto e poi «Lascia la partita». Il capotavola può anche toccare «Interrompi la partita», che la ferma per tutti.'])}`],
];
export const CAPITOLI_GUIDA = Object.freeze(['tv', 'invita', 'gioco', 'telefono', 'partita', 'problemi']);

/** La guida: l'indice, i capitoli, i problemi. nota: la riga sull'account, quando serve (menu.js). */
export function guidaHTML({ nota = '' } = {}){
  const cap = CAPITOLI({ nota });
  const indice = [...cap.map(([id, breve, ico]) => [id, breve, ico]), ['problemi', 'Problemi', 'aiuto']];
  return `<p class="gd-frase">Sulla TV c’è il tavolo che guardate tutti. Il telefono è il tuo controller: lì trovi le tue carte e fai le tue mosse.</p>
    <nav class="gd-indice" aria-label="Capitoli della guida">${indice.map(([id, t, ico]) => `<a href="#/come/${id}" data-nav>${ICON[ico]}<span>${t}</span></a>`).join('')}</nav>
    <div class="gd-capitoli">${cap.map(([id, , , titolo, foto, testo], i) => `<section class="gd-capitolo" id="guida-${id}" aria-labelledby="gd-${id}"><div class="gd-foto" aria-hidden="true">${foto}</div>
      <div class="gd-testo"><h2 id="gd-${id}"><span class="gd-numero" aria-hidden="true">${i + 1}</span>${titolo}</h2>${testo}</div></section>`).join('')}</div>
    <section class="sezione gd-problemi" id="guida-problemi" aria-labelledby="gd-problemi"><div class="sezione-testa"><h2 class="sezione-titolo" id="gd-problemi">Se qualcosa non va</h2></div>
      <div class="domande">${PROBLEMI.map(([q, a], i) => apribile(`prob-${i}`, q, `<p>${a}</p>`)).join('')}</div></section>`;
}
