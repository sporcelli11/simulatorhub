// Icone dell'hub (pelle «Sul tavolo», docs/gaming-hub/redesign/09-pelle-sul-tavolo.md §5): viewBox 24, tratto 2,2 con
// estremi e angoli tondi, colore del testo (currentColor). Le forme piene dicono fill="currentColor" (e stroke="none"
// quando il tratto le ingrosserebbe). Il logo ha i suoi colori.
// Informazioni come entità (docs/gaming-hub/redesign/14-informazioni-come-entita.md): un'icona ha UN significato in
// tutto il prodotto (SIGNIFICATI, qui sotto) e accanto ha sempre una parola o un valore visibile. Icona + solo numero
// vale per due casi soltanto (CON_NUMERO); le icone che accompagnano un valore restano meno di 12 (CON_VALORE). Le
// prove sono in test/hub/informazioni.test.mjs. Ogni svg porta data-ico con la sua chiave (lo leggono le misure e2e).
const ico = (d, k) => `<svg class="ico" data-ico="${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const DISEGNI = {
  // schermi e modi
  tv: '<rect x="2.5" y="5" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 18v3"/>',
  specchio: '<rect x="7" y="2.5" width="10" height="17" rx="2.2"/><path d="M4 21.5h16"/>',
  // il mondo: chi gioca da un altro posto (la situazione «A distanza» del foglio dei modi)
  mondo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  telefono: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.3h2"/>',
  computer: '<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 19.5h20"/><circle cx="9.5" cy="9.5" r=".8" fill="currentColor"/><circle cx="14.5" cy="9.5" r=".8" fill="currentColor"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13v1.5M15 13v1.5M2 13v3M22 13v3"/><circle cx="12" cy="3.5" r="1"/>',
  // G14: un traguardo del cammino (una medaglia con il nastro)
  medaglia: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5 6 3h4l2 5 2-5h4l-2.5 7.5"/><path d="m12 12.6.9 1.6 1.7.3-1.3 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.3-1.2 1.7-.3z" fill="currentColor" stroke="none"/>',
  // G14: le reazioni rapide al tavolo (una faccia che sorride)
  reazione: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/>',
  // azioni (sempre con la parola del pulsante, tranne i tondi della barra in alto)
  indietro: '<path d="M15 5.5 8.5 12 15 18.5"/>',
  avanti: '<path d="M9 5.5 15.5 12 9 18.5"/>',
  altro: '<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>',
  regole: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  esci: '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M14 8l4 4-4 4M9 12h9"/>',
  condividi: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  ferma: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
  chiudi: '<path d="M6 6l12 12M18 6 6 18"/>',
  aiuto: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8"/><path d="M12 17.3v.01"/>',
  pausa: '<path d="M8.5 5v14M15.5 5v14" stroke-width="4"/>',
  gioca: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  entra: '<path d="M5 12h13M13 6.5 18.5 12 13 17.5"/>',
  piu: '<path d="M12 5v14M5 12h14"/>',
  // schermo intero: i quattro angoli dello schermo (la TV in attesa, sul computer che fa da tavolo)
  'schermo-intero': '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>',
  // uscire dallo schermo intero: gli stessi quattro angoli girati verso il centro (schermo-intero.js, sul telefono)
  'schermo-normale': '<path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20"/>',
  // persone e ruoli
  persone: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M16 5.6a3 3 0 0 1 0 5.8M18 14.7c1.6.6 2.7 2.1 3 4.8"/>',
  // chi è al tavolo senza far parte della lega: la persona tratteggiata
  ospite: '<circle cx="12" cy="8" r="3.6" stroke-dasharray="2.4 2.2"/><path d="M5 20.5c.8-3.8 3.6-6 7-6s6.2 2.2 7 6" stroke-dasharray="2.4 2.2"/>',
  corona: '<path d="M3.5 8.5 7.5 12 12 5l4.5 7 4-3.5-1.8 10H5.3z" fill="currentColor"/>',
  // tempo
  orologio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  clessidra: '<path d="M6.5 3h11M6.5 21h11"/><path d="M8 3v2.6a4 4 0 0 0 1.7 3.3L12 10.6l2.3-1.7A4 4 0 0 0 16 5.6V3M8 21v-2.6a4 4 0 0 1 1.7-3.3l2.3-1.7 2.3 1.7a4 4 0 0 1 1.7 3.3V21"/>',
  // stati (sempre con la parola dello stato)
  spunta: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
  // pollice su e giù (com'è andata la partita, opinione.js)
  su: '<path d="M7.5 10.5v9.5H4.5v-9.5zM7.5 19.5h9.2a2 2 0 0 0 2-1.6l1.2-6a2 2 0 0 0-2-2.4H13.5l.8-3.7a1.8 1.8 0 0 0-3.3-1.3L7.5 10.5"/>',
  giu: '<path d="M7.5 13.5V4H4.5v9.5zM7.5 4.5h9.2a2 2 0 0 1 2 1.6l1.2 6a2 2 0 0 1-2 2.4H13.5l.8 3.7a1.8 1.8 0 0 1-3.3 1.3L7.5 13.5"/>',
  lucchetto: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2"/>',
  account: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
  busta: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.8 7 8.2 6 8.2-6"/>',
  'lucchetto-aperto': '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.6M12 14.5v2"/>',
  traguardo: '<path d="M5.5 21V3.5"/><path d="M5.5 4.5h12l-2.6 4 2.6 4h-12"/>',
  // leghe e feste
  coppa: '<path d="M7 3.5h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5a3 3 0 0 0 3 4M17 5.5h2.5a3 3 0 0 1-3 4M12 13.5v4M8 20.5h8M9.5 17.5h5"/>',
  // la stellina delle feste: quattro punte, diversa dalla stella dei punti (cinque punte)
  feste: '<path d="M12 2.5c1 5.5 3 7.5 8.5 9.5-5.5 2-7.5 4-8.5 9.5-1-5.5-3-7.5-8.5-9.5 5.5-2 7.5-4 8.5-9.5z" fill="currentColor" stroke="none"/>',
  // conti della partita (icone-partita.js le dava ai giochi; ora stanno qui con le altre)
  carte: '<rect x="3" y="5" width="11" height="16" rx="2"/><path d="M10 3.5 18.5 3a2 2 0 0 1 2 1.9l.5 13.5a2 2 0 0 1-1.9 2l-1.6.1"/>',
  // le carte prese: il mazzetto coperto, steso di lato (il mazzo da cui si pesca è dritto)
  prese: '<path d="M5 5.5h14"/><rect x="2.5" y="8.5" width="19" height="11.5" rx="2"/><path d="M12 11.3l2.6 2.95L12 17.2l-2.6-2.95z" fill="currentColor" stroke="none"/>',
  // il mazzo da cui si pesca: una carta vista dall'alto e, sotto, lo spessore della pila (due bordi); diverso dalle
  // carte in mano (due carte sfalsate) e dalle carte prese (il mazzetto steso di lato)
  mazzo: '<rect x="5" y="2.5" width="14" height="12.5" rx="2"/><path d="M5 18.5h14M5 21.5h14"/>',
  punti: '<path d="M12 2.2l2.9 6.4 7 .7-5.3 4.7 1.6 6.9L12 17.3l-6.2 3.6 1.6-6.9L2.1 9.3l7-.7z" fill="currentColor" stroke="none"/>',
  gettone: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>',
  vita: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.3a4.1 4.1 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill="currentColor" stroke="none"/>',
  giro: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 4.5v3.8H16"/>',
  scopa: '<path d="M19.5 3 12.8 11.2"/><path d="M10.2 9.4c2.3-.3 4.5 1.3 4.9 3.6L9.6 21c-2.8-.9-5.7-3.4-6.6-6.3z"/><path d="m6.5 17.8 2.7-3.3M5 15.7l2.6-2.9"/>',
  // il burraco: un gioco di sette carte o più (la carta davanti col 7, i bordi delle altre dietro)
  burraco: '<rect x="9" y="4.5" width="11.5" height="15" rx="2"/><path d="M9 7H6.6A1.6 1.6 0 0 0 5 8.6v8.8A1.6 1.6 0 0 0 6.6 19H9M5 9.5H3.5v5H5"/><path d="M12.5 9h5l-3 6.5"/>',
  // i segnali del Tressette (erano in games/tressette/ui.js): busso, le nocche che bussano; striscio, la carta che
  // striscia; volo, la carta che vola via
  busso: '<rect x="3.5" y="6.5" width="10" height="11" rx="3"/><path d="M3.5 10.5h10M3.5 14h10"/><path d="M17 9a5 5 0 0 1 0 6M20 6.5a8.5 8.5 0 0 1 0 11"/>',
  striscio: '<rect x="11" y="5" width="9" height="13" rx="2"/><path d="M3 9h5M2 12h6M3 15h5"/>',
  volo: '<rect x="3" y="10" width="9" height="11" rx="2"/><path d="M14 10 20 4M15 4h5v5"/>',
  // ---- la partita come entità (05/12/2026, games/*/ui.js e frasi.js): sempre accanto a una parola o a un nome ----
  // chi dà le carte: il mazzo in basso e due carte che vanno ai lati
  mazziere: '<rect x="8.5" y="11.5" width="7" height="9.5" rx="1.5"/><rect x="1.8" y="3.5" width="6" height="8.5" rx="1.3" transform="rotate(-18 4.8 7.75)"/><rect x="16.2" y="3.5" width="6" height="8.5" rx="1.3" transform="rotate(18 19.2 7.75)"/>',
  // chi è al tavolo senza posto: guarda la partita
  occhio: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  // il pozzetto del Burraco: il pacchetto di carte messo da parte, legato con il fiocco (prima era il mazzo, che è il
  // tallone; poi un riquadro con la croce, troppo simile al burraco a 24 px in grigio)
  pozzetto: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M12 9v11"/><path d="M12 9c-1.6-3.2-5.5-3.6-5.5-1.6S10 9 12 9c2 0 5.5.4 5.5-1.6S13.6 5.8 12 9"/>',
  // la Dama: la pedina coronata, come sulla damiera (la corona da sola è di chi decide)
  dama: '<path d="M3.5 15.5c0 2 3.8 3.5 8.5 3.5s8.5-1.5 8.5-3.5v-2.2M3.5 13.3v2.2"/><ellipse cx="12" cy="13.3" rx="8.5" ry="3.3"/><path d="M8.6 11.4 8.2 6.6l2.2 1.9L12 5.2l1.6 3.3 2.2-1.9-.4 4.8z" fill="currentColor" stroke="none"/>',
  // ---- revisione delle schermate (06/12/2026): un disegno per ogni significato che prima ne prendeva un altro ----
  // cambiare il gioco del tavolo: due frecce che si scambiano (prima «Cambia gioco» aveva le carte)
  cambia: '<path d="M4 8.5h14.5M15 5l3.5 3.5L15 12"/><path d="M20 15.5H5.5M9 12l-3.5 3.5L9 19"/>',
  // scrivere il proprio nome: la matita (il passo 2 della TV in attesa; prima la pedina con il «?», come l'aiuto)
  matita: '<path d="M4.5 19.5 5.6 15 15.8 4.8a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L9 18.4z"/><path d="M13.8 6.8l3.4 3.4"/>',
  // una partita giocata, nello storico della lega: il tavolo visto dall'alto con una carta sopra (prima le carte)
  partita: '<rect x="2.5" y="6" width="19" height="12" rx="6"/><rect x="9.5" y="8.5" width="5" height="7" rx="1"/>',
  // il ritmo del tavolo (normale o calmo, backlog 28): il metronomo, la cassa a piramide e l'asta con il peso
  ritmo: '<path d="M7 21h10L14 3.5h-4z"/><path d="M12 16.5 17.5 7"/><circle cx="16.4" cy="8.9" r="1.6" fill="currentColor" stroke="none"/>',
  // ---- i passi delle regole (games/guide.js, breve): un disegno per ogni mossa che non ne aveva uno ----
  // scartare: una carta e la freccia che la porta giù
  scarta: '<rect x="6.5" y="2.5" width="11" height="12" rx="2"/><path d="M12 17.5v4M9.2 19.2 12 21.8l2.8-2.6"/>',
  // calare un gioco: tre carte una sull'altra, in fila, appoggiate sul tavolo
  cala: '<rect x="2.5" y="4.5" width="8" height="11.5" rx="1.6"/><path d="M13.5 4.5h1a1.6 1.6 0 0 1 1.6 1.6V16h-2.6"/><path d="M19 4.5h1a1.6 1.6 0 0 1 1.6 1.6V16H19"/><path d="M2.5 20h19"/>',
  // scambiare una carta con un altro: due carte e le due frecce che le incrociano
  scambia: '<rect x="2.5" y="8" width="6" height="9" rx="1.3"/><rect x="15.5" y="8" width="6" height="9" rx="1.3"/><path d="M9.5 4.8h5M12.7 3l1.9 1.8-1.9 1.8"/><path d="M14.5 20.2h-5M11.3 18.4 9.4 20.2l1.9 1.8"/>',
  // lanciare i dadi: un dado con tre punti
  dado: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/>',
  // scoprire quello che era coperto: una carta e la freccia che la gira
  scopri: '<rect x="9" y="7" width="10" height="14" rx="2"/><path d="M5 14.5A8 8 0 0 1 12.5 3.2"/><path d="M9.6 1.6 12.7 3.2 11 6.2"/>',
  // dire una cosa al tavolo: il fumetto
  voce: '<path d="M4 4.5h16v11.5h-8.5L7 20v-4H4z"/><path d="M8.5 8.7h7M8.5 11.8h4.5"/>',
  // ---- interfaccia da gioco (12/12/2026, redesign/17): le scelte si riconoscono dal disegno, non dalla frase ----
  // i suoni di questo telefono: l'altoparlante con le onde
  suono: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.5a8 8 0 0 1 0 11"/>',
  // la vibrazione quando tocca a te: il telefono che trema
  vibra: '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8.5v7M1.8 10.5v3M19.5 8.5v7M22.2 10.5v3"/>',
  // i formati di una lega: classifica (il podio), scontri diretti (due frecce che si vanno incontro), eliminazione
  // (il tabellone), arena a tempo (il lampo)
  podio: '<path d="M2.5 20.5h19M9 20.5V6.5h6v14M3.5 20.5v-9H9M15 14.5h5.5v6"/>',
  scontro: '<path d="M2.5 8h8M7.5 4.5 11 8l-3.5 3.5"/><path d="M21.5 16h-8M16.5 12.5 13 16l3.5 3.5"/>',
  tabellone: '<path d="M3 5h5v5H3M8 7.5h4v9H8M3 14h5v5H3M12 12h4.5"/><circle cx="19" cy="12" r="2.5"/>',
  // la lingua della pagina: due scritture, il segno che tutti conoscono
  lingua: '<path d="M3 5.5h10M8 3.2v2.3c0 4.2-2.1 7.2-5 8.7M5 8.8c1.1 2.3 3 4 5.6 5"/><path d="M11.5 21 16 11l4.5 10M13.1 17.6h5.8"/>',
  lampo: '<path d="M13.5 2.5 5 13.5h6l-1 8L19 10h-6.2z"/>',
};

export const ICON = Object.freeze(Object.fromEntries(Object.entries(DISEGNI).map(([k, d]) => [k, ico(d, k)])));

/**
 * Il registro: un significato per chiave, e mai due chiavi per lo stesso significato (test/hub/informazioni.test.mjs).
 * Chi aggiunge un'icona aggiunge qui la sua riga; chi vuole usare un'icona per un'altra cosa ne disegna un'altra.
 */
export const SIGNIFICATI = Object.freeze({
  tv: 'la TV, lo schermo grande del tavolo',
  specchio: 'duplicare lo schermo sulla TV',
  telefono: 'il telefono di chi gioca',
  mondo: 'giocare a distanza, ognuno da casa sua',
  computer: 'giocare da soli contro il computer (il modo)',
  bot: 'un giocatore del computer',
  reazione: 'mandare una reazione o una frase pronta al tavolo',
  medaglia: 'un traguardo del tuo cammino su questo telefono',
  indietro: 'tornare indietro',
  avanti: 'andare avanti',
  altro: 'il menu con le altre voci',
  regole: 'le regole del gioco',
  esci: 'uscire, lasciare il tavolo o la lega',
  condividi: 'invitare, mandare il link',
  ferma: 'fermarsi, una mossa che ora non si può fare',
  chiudi: 'chiudere, togliere, annullare',
  lingua: 'cambiare la lingua di Desco',
  aiuto: 'come funziona, la guida',
  gioca: 'cominciare a giocare',
  pausa: 'fermare i numeri della Tombola',
  entra: 'entrare, sedersi al tavolo',
  piu: 'aggiungere',
  'schermo-intero': 'mettere la pagina a schermo intero',
  'schermo-normale': 'uscire dallo schermo intero',
  persone: 'quante persone: giocatori, iscritti',
  ospite: 'chi gioca ma non è nella lega',
  corona: 'chi decide: il capotavola, chi organizza la lega',
  orologio: 'quanto dura una partita, in minuti',
  calendario: 'un giorno: data, scadenza, mese della classifica',
  clessidra: 'in attesa, in arrivo, alla prossima',
  spunta: 'fatto, va bene, conta',
  su: 'la partita è andata bene',
  giu: 'la partita non è andata bene',
  lucchetto: 'chiuso: iscrizioni chiuse; la password dell’account',
  account: 'l’account: «Accedi» e «Profilo»',
  busta: 'l’email dell’account',
  'lucchetto-aperto': 'aperto: iscrizioni aperte',
  traguardo: 'la fine: lega finita, punti per vincere',
  coppa: 'le leghe tra amici',
  feste: 'il periodo delle feste (decorazione)',
  carte: 'le carte del gioco, le carte in mano',
  prese: 'quello che hai vinto, il mazzetto: le carte prese («carte prese») o, nel Tressette, le prese vinte («prese»)',
  mazzo: 'il mazzo da cui si pesca',
  punti: 'i punti',
  gettone: 'i gettoni di gioco, senza valore',
  vita: 'le vite del Cucù',
  giro: 'a che punto è la partita: la mano, la smazzata o la presa che si gioca',
  scopa: 'le scope della Scopa e dello Scopone',
  burraco: 'un burraco: un gioco di sette carte o più',
  busso: 'Tressette: segnale «busso»',
  striscio: 'Tressette: segnale «striscio»',
  volo: 'Tressette: segnale «volo»',
  mazziere: 'chi dà le carte (il mazziere)',
  occhio: 'guardare la partita senza un posto',
  pozzetto: 'il pozzetto del Burraco',
  dama: 'Dama: la pedina che diventa dama',
  cambia: 'cambiare il gioco del tavolo',
  matita: 'scrivere: il proprio nome, le parole di un gioco',
  partita: 'una partita giocata (storico della lega)',
  ritmo: 'il ritmo del tavolo: normale o calmo',
  scarta: 'scartare una carta',
  cala: 'calare un gioco sul tavolo',
  scambia: 'scambiare, vendere o comprare una carta con un altro giocatore',
  dado: 'lanciare i dadi',
  scopri: 'scoprire quello che era coperto: le carte, la risposta giusta, le parole scritte',
  voce: 'dire una cosa al tavolo: bussare, «Finito», l’asta, indovinare a voce',
  suono: 'i suoni di questo telefono',
  vibra: 'la vibrazione quando tocca a te',
  podio: 'la classifica: chi è davanti',
  scontro: 'uno contro uno: gli scontri diretti di una lega',
  tabellone: 'l’eliminazione: il tabellone di una lega',
  lampo: 'l’arena a tempo: una partita dopo l’altra',
});

/**
 * Le icone che stanno sulla stessa schermata e devono distinguersi a 24 px in scala di grigi (14 §1, regola 5): la prova
 * (test/hub/informazioni.test.mjs) le disegna a 24 px e controlla che si somiglino poco. Chi mette due icone vicine
 * aggiunge qui la coppia.
 */
export const VICINE = Object.freeze([
  ['carte', 'mazzo'], ['carte', 'prese'], ['prese', 'mazzo'], ['mazzo', 'pozzetto'], ['carte', 'pozzetto'], ['carte', 'burraco'],
  ['mazzo', 'burraco'], ['pozzetto', 'burraco'], ['aiuto', 'matita'], ['entra', 'matita'], ['giro', 'cambia'], ['carte', 'cambia'],
  ['gioca', 'cambia'], ['coppa', 'partita'], ['persone', 'partita'], ['ritmo', 'persone'], ['ritmo', 'bot'], ['ritmo', 'regole'],
  // i passi delle regole: le icone di uno stesso gioco stanno una sotto l'altra
  ['mazzo', 'scarta'], ['mazzo', 'cala'], ['cala', 'scarta'], ['carte', 'scarta'], ['pozzetto', 'cala'], ['pozzetto', 'scarta'],
  ['mazziere', 'scambia'], ['mazzo', 'scopri'], ['scambia', 'scopri'], ['gettone', 'scopri'], ['voce', 'scopri'], ['voce', 'tv'],
  ['telefono', 'scopri'], ['matita', 'voce'], ['dado', 'ferma'], ['mazzo', 'voce'], ['mazziere', 'cala'], ['carte', 'scopri'],
]);
/** Quanto possono somigliarsi due icone VICINE (somiglianza in grigio a 24 px, spostandone una di 3 px al massimo).
 *  Il vecchio mazzo (due carte sfalsate) contro le carte in mano dava 0,51: la revisione del 06/12 lo ha visto uguale. */
export const SOMIGLIANZA_MAX = 0.5;

/** Icona + solo numero (senza parola): solo le due convenzioni delle scatole dei giochi, «2-4» e «15'». Elenco chiuso:
 *  aggiungerne una vuole prima il test con le persone (L5, 14-informazioni-come-entita.md §6). */
export const CON_NUMERO = Object.freeze(['persone', 'orologio']);

/** Le icone che possono stare accanto a un valore (un numero, una data, un codice): meno di 12. Le altre stanno solo
 *  accanto a una parola (stati, azioni, categorie). */
export const CON_VALORE = Object.freeze(['persone', 'orologio', 'calendario', 'punti', 'gettone', 'vita', 'mazzo', 'giro', 'carte', 'prese', 'scopa']);

// Logo di Desco (scelta B dell'utente, 07/12, pagina «Desco più videogioco»): il tavolino corallo con gli occhi che
// sorride e tiene tre carte come una cresta. È anche la mascotte. Bozza da ridisegnare con pen.dev; lo stesso disegno
// sta in apps/public (favicon.svg con il fondo verde, icone dell'app). Marchio non verificato.
export const LOGO = '<svg class="logo" viewBox="10 20 100 92" aria-hidden="true"><g transform="translate(44 40) rotate(-20)"><rect x="-9" y="-13" width="18" height="26" rx="3" fill="#FFF8EA" stroke="#10231d" stroke-width="2"/><circle r="3.6" fill="#FF6B5A"/></g><g transform="translate(60 35) rotate(0)"><rect x="-9" y="-13" width="18" height="26" rx="3" fill="#FFF8EA" stroke="#10231d" stroke-width="2"/><circle r="3.6" fill="#FFC83D"/></g><g transform="translate(76 40) rotate(20)"><rect x="-9" y="-13" width="18" height="26" rx="3" fill="#FFF8EA" stroke="#10231d" stroke-width="2"/><circle r="3.6" fill="#4DA3FF"/></g><ellipse cx="60" cy="106" rx="34" ry="5" fill="rgba(0,0,0,.25)"/><rect x="31" y="74" width="11" height="31" rx="5.5" fill="#D94A3B" stroke="#10231d" stroke-width="2.5"/><rect x="78" y="74" width="11" height="31" rx="5.5" fill="#D94A3B" stroke="#10231d" stroke-width="2.5"/><rect x="22" y="58" width="76" height="24" rx="8" fill="#FF6B5A" stroke="#10231d" stroke-width="2.5"/><rect x="13" y="48" width="94" height="15" rx="7.5" fill="#FF6B5A" stroke="#10231d" stroke-width="2.5"/><rect x="18" y="51" width="60" height="3.5" rx="1.75" fill="#fff" opacity=".45"/><ellipse cx="50" cy="69" rx="4.2" ry="5" fill="#10231d"/><ellipse cx="70" cy="69" rx="4.2" ry="5" fill="#10231d"/><circle cx="51.5" cy="67.5" r="1.4" fill="#fff"/><circle cx="71.5" cy="67.5" r="1.4" fill="#fff"/><path d="M53 75.5q7 5 14 0" fill="none" stroke="#10231d" stroke-width="2.6" stroke-linecap="round"/></svg>';
