// Catalogo mostrato nell'hub: che cosa c'è, in che ordine, con quali dati. Le regole vere stanno in games/<id>/rules.js
// (numeri di giocatori, varianti); qui solo i testi e le scelte di presentazione. «Come si gioca» e le regole per
// esteso sono in games/guide.js. Fonti e decisioni: docs/gaming-hub/redesign/04-architettura-navigazione.md §4 e
// 00-direzione-creativa.md §3 (righe 2, 8, 37), §4.7, §7.
//
// Campi:
//   categoria  'classici' | 'natale' | 'tavolo' | 'presto'  (scaffale; dal 1° dicembre all'Epifania il Natale viene
//              prima dei Classici, nel resto dell'anno dopo: scaffaliOra, richiesta dell'utente del 22/12/2026, che
//              sostituisce «i Classici sempre prima» del 04/12)
//   famiglia   'prese' | 'tavolo' | 'scale' | 'tutti' | 'gettoni' | 'soli'  (sottogruppo dello scaffale; dà la tinta)
//   ordine     posto nello scaffale (Classici per notorietà: stima, nessun dato di mercato)
//   tagline    frase breve di una riga (scheda, TV)
//   breve      la frase corta della locandina (Inizio, catalogo, tavolo prima del «Via!»), al massimo 10 parole
//   giocatori  testo («2, 3 o 4»); i numeri veri sono in rules.players
//   durata     [min, max] minuti: STIME delle ricerche, non misurate (si scrive «circa»)
//   difficolta 'facile' | 'media' | 'impegnativa'
//   mazzo      'napoletano' | 'francese2' (due mazzi francesi e 4 jolly) | 'numeri' | 'figure' | 'domande'
//   solo       true: il gioco è per una persona sola (Solitario); si apre senza chiedere «con chi»
//   computer   false, oppure { posti: predefiniti contro il computer, scelte: posti possibili }
//   emblema    carte vere disegnate da cardHTML (codici del motore), oppure { numero } / { figure } / { carte, scritta } / { segno }
//   stato      'gioca' = si gioca adesso; 'presto' = in arrivo (regole già studiate in docs/gaming-hub/)
//   seme       seme del mazzo «moderno» (resta per le pagine che non hanno ancora l'emblema)
// Nei testi mai parole di denaro: dove la tradizione usa una posta ci sono gettoni senza valore.

export const SCAFFALI = Object.freeze([
  { id: 'classici', name: 'Classici', nota: 'Da 1 a 8 giocatori, anche a coppie.',
    intro: 'Da 1 a 8 giocatori, anche a coppie.' },
  { id: 'natale', name: 'Giochi di Natale', nota: 'Fino a 30 giocatori.',
    intro: 'Fino a 30 giocatori.' },
  { id: 'tavolo', name: 'Da tavolo', nota: 'Pedine, tessere e dadi.',
    intro: 'Pedine, tessere e dadi.' },
  { id: 'presto', name: 'In arrivo', nota: 'Arriveranno presto.' },
]);

export const FAMIGLIE = Object.freeze({
  prese: { name: 'Giochi a prese', nota: 'Ognuno gioca una carta e la più forte fa la presa.' },
  tavolo: { name: 'Prese dalla tavola', nota: 'Con la tua carta prendi le carte scoperte in tavola.' },
  scale: { name: 'Scale e combinazioni', nota: 'Peschi, cali scale e tris, poi scarti. Si usa il mazzo francese.' },
  tutti: { name: 'Per tutti, anche i bambini', nota: 'Si imparano in un minuto e ci si gioca anche in 30.' },
  gettoni: { name: 'Con i gettoni', nota: 'Si gioca con i gettoni.' },
  soli: { name: 'Da soli', nota: 'Si gioca da soli con un mazzo di carte.' },
  tavoliere: { name: 'Sul tavoliere', nota: 'Si muovono i pezzi e tutto è scoperto.' },
  tessere: { name: 'Tessere e dadi', nota: 'Tessere da accostare e dadi da lanciare.' },
});

/** Tinta di famiglia (data-famiglia nel CSS): i giochi di Natale hanno tutti la tovaglia delle feste. */
export const tintaDi = (g) => (g.categoria === 'natale' ? 'natale' : g.famiglia);

export const DIFFICOLTA = Object.freeze({
  facile: { name: 'Facile', nota: 'Si impara in 2 minuti.' },
  media: { name: 'Media', nota: 'Si impara giocando una partita.' },
  impegnativa: { name: 'Impegnativa', nota: 'Leggi le regole, oppure fai subito una partita contro il computer.' },
});
export const MAZZI = Object.freeze({
  napoletano: 'Mazzo napoletano',
  francese1: 'Mazzo francese',
  francese2: '2 mazzi francesi e 4 jolly',
  numeri: '90 numeri',
  dadi: 'Due dadi',
  figure: 'Figure di Desco',
  domande: 'Domande di Desco',
  senza: 'Senza carte',
  parole: '300 parole di Desco',
  damiera: 'Damiera e 24 pedine',
  scacchiera: 'Scacchiera e 32 pezzi',
  tavoliere: 'Tavoliere, 30 pedine e 2 dadi',
  tessere: '28 tessere',
  seidadi: 'Sei dadi',
});

export const CATALOG = Object.freeze([
  // ---- Classici ----
  // durata: al meglio di 3 (scelta dell'utente del 06/12), 2 o 3 smazzate da circa 10 minuti (02-benchmark-regole.md)
  { id: 'briscola', name: 'Briscola', categoria: 'classici', famiglia: 'prese', ordine: 1, stato: 'gioca', seme: 'B',
    tagline: 'Ognuno ha 3 carte in mano. La briscola batte tutti gli altri semi.',
    breve: 'Si gioca una carta a testa e comanda la briscola.',
    giocatori: '2, 3 o 4', durata: [20, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['B1', 'B3', 'dorso'] },
  { id: 'scopa', name: 'Scopa', categoria: 'classici', famiglia: 'tavolo', ordine: 2, stato: 'gioca', seme: 'D',
    tagline: 'Si prendono le carte in tavola con una carta uguale o con una carta che vale la loro somma. Vince chi arriva a 11.',
    breve: 'Si prendono le carte in tavola, fino a 11 punti.',
    giocatori: '2, 3 o 4', durata: [15, 25], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['D7'] },
  { id: 'burraco', name: 'Burraco', categoria: 'classici', famiglia: 'scale', ordine: 3, stato: 'gioca', seme: 'C',
    tagline: 'Si calano scale e tris con due mazzi e i jolly. Dopo un burraco si chiude.',
    breve: 'Si calano scale e tris fino al burraco.',
    giocatori: '2 o 4 in coppia', durata: [45, 90], difficolta: 'impegnativa', mazzo: 'francese2',
    computer: { posti: 4, scelte: [2, 4] }, emblema: ['H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'J1'] },
  { id: 'scala-40', name: 'Scala 40', categoria: 'classici', famiglia: 'scale', ordine: 4, stato: 'gioca', seme: 'C',
    tagline: 'Si apre con almeno 40 punti. Poi si attaccano carte ai giochi e si chiude prima degli altri.',
    breve: 'Si apre con almeno 40 punti.',
    giocatori: 'da 2 a 6', durata: [45, 90], difficolta: 'impegnativa', mazzo: 'francese2',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: ['P10', 'P11', 'P12', 'P13'] },
  { id: 'tressette', name: 'Tressette', categoria: 'classici', famiglia: 'prese', ordine: 5, stato: 'gioca', seme: 'S',
    tagline: 'Non c’è briscola: si risponde al seme e i punti si contano in terzi. Vince chi arriva a 31.',
    breve: 'Si risponde al seme e comandano i tre.',
    giocatori: '2 o 4 in coppia', durata: [20, 40], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 4] }, emblema: ['S1', 'S2', 'S3'] },
  { id: 'scopone', name: 'Scopone', categoria: 'classici', famiglia: 'tavolo', ordine: 6, stato: 'gioca', seme: 'S',
    tagline: 'È la scopa a coppie. Ognuno ha 10 carte e la tavola parte vuota.',
    breve: 'È la scopa a coppie, con dieci carte a testa.',
    giocatori: '4 in coppia', durata: [30, 40], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [4] }, emblema: ['C7', 'D7', 'S7', 'B7'] },
  { id: 'rubamazzo', name: 'Rubamazzo', categoria: 'classici', famiglia: 'tavolo', ordine: 7, stato: 'gioca', seme: 'B',
    tagline: 'Si prende la carta uguale a quella giocata, oppure si ruba il mazzetto di un altro giocatore.',
    breve: 'Si prende una carta uguale o si ruba il mazzetto.',
    giocatori: 'da 2 a 4', durata: [5, 15], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['B10', 'C10'] },
  // Ramino (14/12/2026): le regole da fonti accertate in docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §1
  { id: 'ramino', name: 'Ramino', categoria: 'classici', famiglia: 'scale', ordine: 8, stato: 'gioca', seme: 'C',
    tagline: 'Ognuno ha 10 carte. Si pesca, si calano scale e tris, si attacca ai giochi di tutti e si scarta.',
    breve: 'Si calano scale e tris con dieci carte.',
    giocatori: 'da 2 a 6', durata: [20, 40], difficolta: 'media', mazzo: 'francese2',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: ['F7', 'Q7', 'H7', 'J2'] },
  // ---- Giochi di Natale ----
  { id: 'tombola', name: 'Tombola', categoria: 'natale', famiglia: 'tutti', ordine: 1, stato: 'gioca', seme: 'D',
    breve: 'Si segnano i numeri sulla cartella.',
    tagline: 'Il tabellone è sulla TV e le cartelle sono sul telefono. I numeri si segnano con il dito.',
    giocatori: 'da 2 a 30', durata: [10, 15], difficolta: 'facile', mazzo: 'numeri',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: { numero: 90 } },
  { id: 'cucu', name: 'Cucù', categoria: 'natale', famiglia: 'tutti', ordine: 2, stato: 'gioca', seme: 'B',
    breve: 'Si tiene la carta o si scambia con il vicino.',
    tagline: 'Ognuno ha una carta sola: la tiene o la scambia con il vicino. Chi resta con la più bassa perde una vita.',
    giocatori: 'da 3 a 20', durata: [15, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 5, scelte: [3, 4, 5, 6, 7, 8] }, emblema: { carte: ['B10'], scritta: 'cucù!' } },
  { id: 'sette-e-mezzo', name: 'Sette e mezzo', categoria: 'natale', famiglia: 'gettoni', ordine: 3, stato: 'gioca', seme: 'C',
    breve: 'Si chiede carta senza superare 7 e mezzo.',
    tagline: 'Bisogna avvicinarsi a sette e mezzo senza sballare. Si gioca con gettoni senza valore.',
    giocatori: 'da 2 a 12', durata: [15, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['C7', 'D8'] },
  { id: 'mercante-in-rete', name: 'Mercante in fiera', categoria: 'natale', famiglia: 'gettoni', ordine: 4, stato: 'gioca', seme: 'D',
    breve: 'Si comprano le figure all’asta.',
    tagline: 'Si comprano le figure all’asta e si perdono quando escono. Le ultime rimaste prendono i premi.',
    giocatori: 'da 3 a 20', durata: [20, 40], difficolta: 'media', mazzo: 'figure',
    computer: false, emblema: { figure: ['abete', 'regalo'] } },
  { id: 'asino', name: 'Asino', categoria: 'natale', famiglia: 'tutti', ordine: 8, stato: 'gioca', seme: 'S',
    breve: 'Chi resta con la carta spaiata è l’asino.',
    tagline: 'Si scartano le coppie e si pesca una carta coperta dal vicino. Chi resta con la carta spaiata è l’asino.',
    giocatori: 'da 2 a 8', durata: [5, 10], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['S9', 'C9'] },
  { id: 'trentuno', name: 'Trentuno', categoria: 'natale', famiglia: 'tutti', ordine: 9, stato: 'gioca', seme: 'C',
    breve: 'Si cerca il 31 con tre carte dello stesso seme.',
    tagline: 'Ognuno ha 3 carte e cerca di arrivare a 31 con quelle dello stesso seme. Quando uno bussa, comincia l’ultimo giro: chi ha meno punti perde una vita.',
    giocatori: 'da 2 a 8', durata: [15, 25], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 3, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['C1', 'C10'] },
  { id: 'oca', name: 'Gioco dell’oca', categoria: 'natale', famiglia: 'tutti', ordine: 7, stato: 'gioca', seme: 'D',
    breve: 'Si lanciano i dadi e si corre alla casella 63.',
    tagline: 'Si lanciano due dadi e si avanza sulle 63 caselle. Il tabellone è sulla TV, i dadi si lanciano dal telefono.',
    giocatori: 'da 2 a 8', durata: [5, 15], difficolta: 'facile', mazzo: 'dadi',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: { figure: ['dadi', 'dadi'] } },
  // durata: stima, circa un minuto a domanda (10, 15 o 20 domande); non misurata
  { id: 'cavadduzzu', name: 'Cavadduzzu', categoria: 'natale', famiglia: 'tutti', ordine: 5, stato: 'gioca', seme: 'C',
    breve: 'Si sceglie un cavallo e la corsa parte.',
    tagline: 'È la corsa siciliana dei quattro cavalli. Ognuno sceglie un cavallo e poi si scoprono le carte: il cavallo del seme uscito avanza di una stazione.',
    giocatori: 'da 2 a 20', durata: [2, 5], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['C9', 'B9'] },
  { id: 'quiz', name: 'Quiz delle feste', categoria: 'natale', famiglia: 'tutti', ordine: 6, stato: 'gioca', seme: 'C',
    breve: 'La domanda è sulla TV e si risponde dal telefono.',
    tagline: 'La domanda compare sulla TV e si risponde dal telefono. Chi dà per primo la risposta giusta prende più punti.',
    giocatori: 'da 2 a 30', durata: [10, 20], difficolta: 'facile', mazzo: 'domande',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: { segno: '?' } },
  { id: 'nomi-cose-citta', name: 'Nomi, cose, città', categoria: 'natale', famiglia: 'tutti', ordine: 11, stato: 'gioca', seme: 'C',
    breve: 'Esce una lettera e ognuno scrive le sue parole.',
    tagline: 'Esce una lettera e ognuno cerca di scrivere, prima degli altri, una parola per ogni categoria.',
    giocatori: 'da 2 a 20', durata: [15, 30], difficolta: 'facile', mazzo: 'senza',
    computer: false, emblema: { figure: ['A', 'Z'] } },
  // durata: 2 giri da 60 secondi, circa 90 con i cambi: 9 minuti in 3, 30 in 10, un'ora in 20 (stima, non misurata)
  { id: 'mimi', name: 'Mimi', categoria: 'natale', famiglia: 'tutti', ordine: 10, stato: 'gioca', seme: 'C',
    breve: 'Uno mima la parola e gli altri la indovinano.',
    tagline: 'Uno mima la parola che vede sul telefono e gli altri la indovinano a voce.',
    giocatori: 'da 3 a 20', durata: [10, 40], difficolta: 'facile', mazzo: 'parole',
    computer: false, emblema: { figure: ['maschere', 'mani'] } },
  // Briscola chiamata (fase 7): durata, un giro di 5 smazzate da 5-8 minuti (stima della ricerca, non misurata)
  { id: 'briscola-chiamata', name: 'Briscola chiamata', categoria: 'classici', famiglia: 'prese', ordine: 9, stato: 'gioca', seme: 'C',
    tagline: 'Si gioca in cinque. Chi vince l’asta chiama una carta: chi ha quella carta è il suo compagno segreto.',
    breve: 'Si gioca in cinque e il compagno è segreto.',
    giocatori: '5', durata: [30, 45], difficolta: 'impegnativa', mazzo: 'napoletano',
    computer: { posti: 5, scelte: [5] }, emblema: ['S10', 'S3'] },
  // Cirulla, Scopa a 15 e Traversone (14/12/2026): regole da fonti accertate in
  // docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §6-§8. durata: stime, non misurate.
  { id: 'cirulla', name: 'Cirulla', categoria: 'classici', famiglia: 'tavolo', ordine: 11, stato: 'gioca', seme: 'C',
    tagline: 'È la scopa genovese: si prende anche facendo 15, l’asso prende tutto e con carte basse si bussa.',
    breve: 'È la scopa genovese e l’asso prende tutto.',
    giocatori: '2, 3 o 4', durata: [30, 45], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['C7', 'D1'] },
  { id: 'scopa-15', name: 'Scopa a 15', categoria: 'classici', famiglia: 'tavolo', ordine: 12, stato: 'gioca', seme: 'D',
    tagline: 'È la scopa in cui si prendono solo le carte che, con quella giocata, fanno 15.',
    breve: 'Si prende solo quando la somma fa 15.',
    giocatori: '2, 3 o 4', durata: [15, 25], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['C5', 'D10'] },
  { id: 'traversone', name: 'Traversone', categoria: 'classici', famiglia: 'prese', ordine: 13, stato: 'gioca', seme: 'B',
    tagline: 'È il tressette a perdere: si cerca di non prendere punti. L’asso di bastoni vale 11.',
    breve: 'Si cerca di non prendere punti.',
    giocatori: 'da 3 a 8', durata: [30, 60], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [3, 4, 5, 6, 7, 8] }, emblema: ['B1'] },
  // ---- Da soli (fase 6) ----
  // solo: si gioca in una persona. Il tocco sul gioco apre subito il tavolo, senza chiedere «con chi» e senza codice
  // (come contro il computer: funziona anche senza rete). durata: stima, non misurata.
  { id: 'solitario', name: 'Solitario', categoria: 'classici', famiglia: 'soli', ordine: 10, stato: 'gioca', seme: 'C',
    tagline: 'Si spostano le carte tra le sette colonne e si porta ogni seme sulla sua base, dall’asso al re.',
    breve: 'Si porta ogni seme sulla sua base.',
    giocatori: '1', durata: [10, 15], difficolta: 'media', mazzo: 'francese1',
    computer: false, solo: true, emblema: ['H1', 'P13'] },
  // ---- Da tavolo (fase 12) ----
  { id: 'dama', name: 'Dama', categoria: 'tavolo', famiglia: 'tavoliere', ordine: 1, stato: 'gioca', seme: 'S',
    tagline: 'È la dama italiana, con 12 pedine a testa. Se si può prendere, si deve prendere.',
    breve: 'Se si può prendere, si deve prendere.',
    giocatori: '2', durata: [10, 30], difficolta: 'media', mazzo: 'damiera',
    computer: { posti: 2, scelte: [2] }, emblema: { figure: ['nera', 'bianca'] } },
  { id: 'scacchi', name: 'Scacchi', categoria: 'tavolo', famiglia: 'tavoliere', ordine: 2, stato: 'gioca', seme: 'S',
    tagline: 'La scacchiera è sulla TV e ognuno muove i pezzi dal suo telefono. Vince chi dà scacco matto.',
    breve: 'Vince chi dà scacco matto.',
    giocatori: '2', durata: [20, 60], difficolta: 'impegnativa', mazzo: 'scacchiera',
    computer: { posti: 2, scelte: [2] }, emblema: { figure: ['cavallo', 'torre'] } },
  { id: 'domino', name: 'Domino', categoria: 'tavolo', famiglia: 'tessere', ordine: 3, stato: 'gioca', seme: 'D',
    tagline: 'Si attacca una tessera alla fila, numero con numero. La fila è sulla TV e le tessere di ognuno restano sul telefono.',
    breve: 'Si attacca una tessera, numero con numero.',
    giocatori: 'da 2 a 4', durata: [10, 20], difficolta: 'facile', mazzo: 'tessere',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: { segno: '6·6' } },
  { id: 'backgammon', name: 'Backgammon', categoria: 'tavolo', famiglia: 'tavoliere', ordine: 4, stato: 'gioca', seme: 'D',
    tagline: 'Si lanciano due dadi e si portano le 15 pedine nella propria casa. Poi si fanno uscire. Vince chi le fa uscire tutte prima dell’avversario.',
    breve: 'Si lanciano i dadi e si portano fuori le pedine.',
    giocatori: '2', durata: [10, 30], difficolta: 'media', mazzo: 'tavoliere',
    computer: { posti: 2, scelte: [2] }, emblema: { figure: ['dadi', 'bianca'] } },
  { id: 'diecimila', name: 'Diecimila', categoria: 'tavolo', famiglia: 'tessere', ordine: 5, stato: 'gioca', seme: 'D',
    tagline: 'Si lanciano i sei dadi, si tengono quelli che danno punti e si decide se rilanciare gli altri. Se un lancio non dà punti, si perde il turno.',
    breve: 'Si lanciano sei dadi e si decide se rischiare.',
    giocatori: 'da 2 a 8', durata: [15, 30], difficolta: 'facile', mazzo: 'seidadi',
    computer: { posti: 3, scelte: [2, 3, 4] }, emblema: { segno: '10k' } },
  // ---- In arrivo: per ora nessuno (il Ramino è arrivato il 14/12/2026). Un gioco in arrivo ha categoria 'presto',
  // stato 'presto', un gruppo ('Carte', 'Tavolo'…), il nome, la frase, i giocatori e la durata. ----
]);

export const gameInfo = (id) => CATALOG.find((g) => g.id === id) || null;

/** I giochi di uno scaffale, nell'ordine dello scaffale. Senza quelli nascosti o in pausa dalla console. */
export const giochiDi = (categoria) => CATALOG.filter((g) => g.categoria === categoria && !g.nascosto).sort((a, b) => a.ordine - b.ordine);

// ---- Cambi dalla console (backoffice, fase 3; docs/backoffice/04-giochi.md) ----
// GET /api/catalogo dà solo ciò che l'amministratore ha cambiato: { id: { stato, nome, frase, ordine, etichetta } }.
// stato: 'acceso' | 'nascosto' (fuori dal catalogo, i link e i tavoli continuano) | 'pausa' (fuori e niente partite
// nuove: lo rifiuta il tavolo). Un campo che manca torna al valore del codice. Le regole non cambiano mai da qui.
export const ETICHETTE = Object.freeze({ nuovo: 'Nuovo', consigliato: 'Consigliato', stagione: 'Di stagione' });
const ORIGINALI = new Map(CATALOG.map((g) => [g.id, { name: g.name, tagline: g.tagline, ordine: g.ordine }]));
const testoBuono = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\x00-\x1f\x7f<>]/.test(v);
export function applicaImpostazioni(cambi){
  const c = cambi && typeof cambi === 'object' ? cambi : {};
  for (const g of CATALOG){
    const o = ORIGINALI.get(g.id), x = c[g.id] && typeof c[g.id] === 'object' ? c[g.id] : {};
    g.name = testoBuono(x.nome, 40) ? x.nome.trim() : o.name;
    g.tagline = testoBuono(x.frase, 200) ? x.frase.trim() : o.tagline;
    g.ordine = Number.isInteger(x.ordine) && x.ordine >= 1 && x.ordine <= 999 ? x.ordine : o.ordine;
    g.etichetta = ETICHETTE[x.etichetta] ? x.etichetta : null;
    g.nascosto = x.stato === 'nascosto' || x.stato === 'pausa';
    g.pausa = x.stato === 'pausa';
  }
}
/** I valori del codice (la console li mostra accanto a quelli cambiati). */
export const originaleDi = (id) => ORIGINALI.get(id) || null;

/** Stagione delle feste: dal 1° dicembre all'Epifania. I giochi di Natale vengono per primi, e l'Inizio è il loro. */
export const stagioneFeste = (d = new Date()) => { const m = d.getMonth() + 1; return m === 12 || (m === 1 && d.getDate() <= 6); };
/** Gli scaffali dei giochi che si giocano. */
export const SCAFFALI_PRONTI = Object.freeze(['classici', 'natale', 'tavolo']);
/** Gli scaffali nell'ordine del menu: nelle feste prima il Natale. */
export const scaffaliOra = (d = new Date()) => (stagioneFeste(d) ? ['natale', 'classici', 'tavolo'] : [...SCAFFALI_PRONTI]);
/** Tutti i giochi che si giocano. */
export const giocabili = () => SCAFFALI_PRONTI.flatMap(giochiDi).filter((g) => g.stato === 'gioca');

/** «10 min», «15-25 min» (carta del catalogo) oppure «circa 15-25 minuti» (scheda). */
export function durataTesto(g, lunga = false){
  const [a, b] = g.durata || [];
  if (!a) return '';
  const n = a === b || !b ? `${a}` : `${a}-${b}`;
  return lunga ? `circa ${n} minuti` : `${n} min`;
}
