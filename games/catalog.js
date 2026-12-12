// Catalogo mostrato nell'hub: che cosa c'è, in che ordine, con quali dati. Le regole vere stanno in games/<id>/rules.js
// (numeri di giocatori, varianti); qui solo i testi e le scelte di presentazione. «Come si gioca» e le regole per
// esteso sono in games/guide.js. Fonti e decisioni: docs/gaming-hub/redesign/04-architettura-navigazione.md §4 e
// 00-direzione-creativa.md §3 (righe 2, 8, 37), §4.7, §7.
//
// Campi:
//   categoria  'classici' | 'natale' | 'presto'  (scaffale; I CLASSICI VENGONO SEMPRE PRIMA DEL NATALE, in ogni data)
//   famiglia   'prese' | 'tavolo' | 'scale' | 'tutti' | 'gettoni' | 'soli'  (sottogruppo dello scaffale; dà la tinta)
//   ordine     posto nello scaffale (Classici per notorietà: stima, nessun dato di mercato)
//   tagline    frase breve di una riga (carta del catalogo, scheda, TV)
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
  { id: 'classici', name: 'Classici', nota: 'Da 1 a 6 giocatori, anche a coppie.',
    intro: 'Da 1 a 6 giocatori, anche a coppie.' },
  { id: 'natale', name: 'Giochi di Natale', nota: 'Fino a 30 giocatori.',
    intro: 'Fino a 30 giocatori.' },
  { id: 'tavolo', name: 'Da tavolo', nota: 'Pedine, tessere e dadi.',
    intro: 'Pedine, tessere e dadi.' },
  { id: 'presto', name: 'In arrivo', nota: 'Presto.' },
]);

export const FAMIGLIE = Object.freeze({
  prese: { name: 'Giochi a prese', nota: 'Ognuno gioca una carta: quella più alta vince la presa.' },
  tavolo: { name: 'Si prende in tavola', nota: 'Con la tua carta prendi quelle scoperte al centro del tavolo.' },
  scale: { name: 'Scale e combinazioni', nota: 'Peschi, cali scale e tris, poi scarti. Si usa il mazzo francese.' },
  tutti: { name: 'Per tutti, anche i bambini', nota: 'Regole in un minuto, fino a 30 persone.' },
  gettoni: { name: 'Con i gettoni', nota: 'Si gioca con i gettoni.' },
  soli: { name: 'Da soli', nota: 'Un mazzo e nessun altro al tavolo.' },
  tavoliere: { name: 'Sul tavoliere', nota: 'Si muovono i pezzi: niente è nascosto.' },
  tessere: { name: 'Tessere e dadi', nota: 'Tessere da accostare e dadi da lanciare.' },
});

/** Tinta di famiglia (data-famiglia nel CSS): i giochi di Natale hanno tutti la tovaglia delle feste. */
export const tintaDi = (g) => (g.categoria === 'natale' ? 'natale' : g.famiglia);

export const DIFFICOLTA = Object.freeze({
  facile: { name: 'Facile', nota: 'Si impara in 2 minuti.' },
  media: { name: 'Media', nota: 'Si impara giocando una partita.' },
  impegnativa: { name: 'Impegnativa', nota: 'Leggi le regole oppure prova subito una partita contro il computer.' },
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
    tagline: 'Ogni giocatore ha 3 carte. La briscola batte le carte degli altri semi.',
    giocatori: '2, 3 o 4', durata: [20, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['B1', 'B3', 'dorso'] },
  { id: 'scopa', name: 'Scopa', categoria: 'classici', famiglia: 'tavolo', ordine: 2, stato: 'gioca', seme: 'D',
    tagline: 'Prendi le carte sul tavolo giocando una carta dello stesso valore oppure una carta che abbia la somma dei loro valori. Vince chi arriva a 11.',
    giocatori: '2, 3 o 4', durata: [15, 25], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['D7'] },
  { id: 'burraco', name: 'Burraco', categoria: 'classici', famiglia: 'scale', ordine: 3, stato: 'gioca', seme: 'C',
    tagline: 'Crea scale e tris con due mazzi e i jolly. Realizza un burraco e poi chiudi la partita.',
    giocatori: '2 o 4 in coppia', durata: [45, 90], difficolta: 'impegnativa', mazzo: 'francese2',
    computer: { posti: 4, scelte: [2, 4] }, emblema: ['H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'J1'] },
  { id: 'scala-40', name: 'Scala 40', categoria: 'classici', famiglia: 'scale', ordine: 4, stato: 'gioca', seme: 'C',
    tagline: 'Apri con almeno 40 punti, poi aggiungi carte ai giochi sul tavolo e cerca di chiudere prima degli altri.',
    giocatori: 'da 2 a 6', durata: [45, 90], difficolta: 'impegnativa', mazzo: 'francese2',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: ['P10', 'P11', 'P12', 'P13'] },
  { id: 'tressette', name: 'Tressette', categoria: 'classici', famiglia: 'prese', ordine: 5, stato: 'gioca', seme: 'S',
    tagline: 'Non c’è la briscola: devi rispondere al seme e i punti si contano in terzi. Vince chi arriva a 31.',
    giocatori: '2 o 4 in coppia', durata: [20, 40], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 4] }, emblema: ['S1', 'S2', 'S3'] },
  { id: 'scopone', name: 'Scopone', categoria: 'classici', famiglia: 'tavolo', ordine: 6, stato: 'gioca', seme: 'S',
    tagline: 'Giocate a coppie: ogni giocatore riceve 10 carte e il tavolo parte vuoto.',
    giocatori: '4 in coppia', durata: [30, 40], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [4] }, emblema: ['C7', 'D7', 'S7', 'B7'] },
  { id: 'rubamazzo', name: 'Rubamazzo', categoria: 'classici', famiglia: 'tavolo', ordine: 7, stato: 'gioca', seme: 'B',
    tagline: 'Prendi una carta dello stesso valore oppure ruba il mazzetto di un altro giocatore.',
    giocatori: 'da 2 a 4', durata: [5, 15], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['B10', 'C10'] },
  // ---- Giochi di Natale (sempre dopo i Classici) ----
  { id: 'tombola', name: 'Tombola', categoria: 'natale', famiglia: 'tutti', ordine: 1, stato: 'gioca', seme: 'D',
    tagline: 'Il tabellone appare sulla TV, mentre ogni giocatore vede la propria cartella sul telefono. Il gioco segna automaticamente i numeri estratti.',
    giocatori: 'da 2 a 30', durata: [15, 30], difficolta: 'facile', mazzo: 'numeri',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: { numero: 90 } },
  { id: 'cucu', name: 'Cucù', categoria: 'natale', famiglia: 'tutti', ordine: 2, stato: 'gioca', seme: 'B',
    tagline: 'Hai una sola carta: puoi tenerla o scambiarla con il giocatore vicino. Chi resta con la carta più bassa perde una vita.',
    giocatori: 'da 3 a 20', durata: [15, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 5, scelte: [3, 4, 5, 6, 7, 8] }, emblema: { carte: ['B10'], scritta: 'cucù!' } },
  { id: 'sette-e-mezzo', name: 'Sette e mezzo', categoria: 'natale', famiglia: 'gettoni', ordine: 3, stato: 'gioca', seme: 'C',
    tagline: 'Avvicinati a sette e mezzo senza superarlo. Si gioca con gettoni che non hanno valore.',
    giocatori: 'da 2 a 12', durata: [15, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['C7', 'D8'] },
  { id: 'mercante-in-rete', name: 'Mercante in fiera', categoria: 'natale', famiglia: 'gettoni', ordine: 4, stato: 'gioca', seme: 'D',
    tagline: 'Compra e vendi carte all’asta. Vince i premi chi possiede le carte estratte.',
    giocatori: 'da 3 a 20', durata: [20, 40], difficolta: 'media', mazzo: 'figure',
    computer: false, emblema: { figure: ['abete', 'regalo'] } },
  { id: 'asino', name: 'Asino', categoria: 'natale', famiglia: 'tutti', ordine: 6, stato: 'gioca', seme: 'S',
    tagline: 'Scarta le coppie e pesca una carta coperta dal giocatore vicino. Chi resta con la carta senza coppia perde.',
    giocatori: 'da 2 a 8', durata: [5, 10], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['S9', 'C9'] },
  { id: 'trentuno', name: 'Trentuno', categoria: 'natale', famiglia: 'tutti', ordine: 5, stato: 'gioca', seme: 'C',
    tagline: 'Hai 3 carte dello stesso seme e cerchi di arrivare a 31. Quando un giocatore bussa, il giro termina: chi ha il punteggio più basso perde una vita.',
    giocatori: 'da 2 a 8', durata: [15, 25], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 3, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['C1', 'C10'] },
  { id: 'oca', name: 'Gioco dell’oca', categoria: 'natale', famiglia: 'tutti', ordine: 7, stato: 'gioca', seme: 'D',
    tagline: 'Lancia due dadi e percorri le 63 caselle. Il tabellone è sulla TV, mentre usi il telefono per lanciare i dadi.',
    giocatori: 'da 2 a 8', durata: [15, 30], difficolta: 'facile', mazzo: 'dadi',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: { figure: ['dadi', 'dadi'] } },
  // durata: stima, circa un minuto a domanda (10, 15 o 20 domande); non misurata
  { id: 'quiz', name: 'Quiz delle feste', categoria: 'natale', famiglia: 'tutti', ordine: 10, stato: 'gioca', seme: 'C',
    tagline: 'La domanda appare sulla TV e tu rispondi dal telefono. Ogni risposta corretta vale 1 punto.',
    giocatori: 'da 2 a 30', durata: [10, 20], difficolta: 'facile', mazzo: 'domande',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: { segno: '?' } },
  { id: 'nomi-cose-citta', name: 'Nomi, cose, città', categoria: 'natale', famiglia: 'tutti', ordine: 8, stato: 'gioca', seme: 'C',
    tagline: 'Viene estratta una lettera: scrivi una parola per ogni categoria prima degli altri giocatori.',
    giocatori: 'da 2 a 20', durata: [15, 30], difficolta: 'facile', mazzo: 'senza',
    computer: false, emblema: { figure: ['A', 'Z'] } },
  // durata: 2 giri da 60 secondi in 6-10 persone, con i cambi (stima, non misurata)
  { id: 'mimi', name: 'Mimi', categoria: 'natale', famiglia: 'tutti', ordine: 9, stato: 'gioca', seme: 'C',
    tagline: 'Mima la parola che compare sul telefono. La tua squadra deve indovinarla a voce.',
    giocatori: 'da 4 a 20', durata: [15, 40], difficolta: 'facile', mazzo: 'parole',
    computer: false, emblema: { figure: ['maschere', 'mani'] } },
  // Briscola chiamata (fase 7): durata, un giro di 5 smazzate da 5-8 minuti (stima della ricerca, non misurata)
  { id: 'briscola-chiamata', name: 'Briscola chiamata', categoria: 'classici', famiglia: 'prese', ordine: 8, stato: 'gioca', seme: 'C',
    tagline: 'Si gioca in cinque. Chi vince l’asta chiama una carta: chi la possiede diventa il suo compagno segreto.',
    giocatori: '5', durata: [30, 45], difficolta: 'impegnativa', mazzo: 'napoletano',
    computer: { posti: 5, scelte: [5] }, emblema: ['S10', 'S3'] },
  // ---- Da soli (fase 6) ----
  // solo: si gioca in una persona. Il tocco sul gioco apre subito il tavolo, senza chiedere «con chi» e senza codice
  // (come contro il computer: funziona anche senza rete). durata: stima, non misurata.
  { id: 'solitario', name: 'Solitario', categoria: 'classici', famiglia: 'soli', ordine: 9, stato: 'gioca', seme: 'C',
    tagline: 'Sposta le carte tra le sette colonne e completa le basi con ogni seme, dall’asso al re.',
    giocatori: '1', durata: [10, 15], difficolta: 'media', mazzo: 'francese1',
    computer: false, solo: true, emblema: ['H1', 'P13'] },
  // ---- Da tavolo (fase 12) ----
  { id: 'dama', name: 'Dama', categoria: 'tavolo', famiglia: 'tavoliere', ordine: 1, stato: 'gioca', seme: 'S',
    tagline: 'La dama italiana: 12 pedine a testa. Se puoi prendere, devi prendere.',
    giocatori: '2', durata: [10, 30], difficolta: 'media', mazzo: 'damiera',
    computer: { posti: 2, scelte: [2] }, emblema: { figure: ['nera', 'bianca'] } },
  { id: 'scacchi', name: 'Scacchi', categoria: 'tavolo', famiglia: 'tavoliere', ordine: 2, stato: 'gioca', seme: 'S',
    tagline: 'La scacchiera appare sulla TV e ogni giocatore muove i propri pezzi dal telefono. Vince chi dà scacco matto.',
    giocatori: '2', durata: [20, 60], difficolta: 'impegnativa', mazzo: 'scacchiera',
    computer: { posti: 2, scelte: [2] }, emblema: { figure: ['cavallo', 'torre'] } },
  { id: 'domino', name: 'Domino', categoria: 'tavolo', famiglia: 'tessere', ordine: 3, stato: 'gioca', seme: 'D',
    tagline: 'Aggiungi una tessera alla fila facendo combaciare i numeri. La fila appare sulla TV, mentre le tue tessere restano sul telefono.',
    giocatori: 'da 2 a 4', durata: [10, 20], difficolta: 'facile', mazzo: 'tessere',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: { segno: '6·6' } },
  { id: 'backgammon', name: 'Backgammon', categoria: 'tavolo', famiglia: 'tavoliere', ordine: 4, stato: 'gioca', seme: 'D',
    tagline: 'Lancia due dadi e porta le 15 pedine nella tua casa. Poi falle uscire tutte prima dell’avversario.',
    giocatori: '2', durata: [10, 30], difficolta: 'media', mazzo: 'tavoliere',
    computer: { posti: 2, scelte: [2] }, emblema: { figure: ['dadi', 'bianca'] } },
  { id: 'diecimila', name: 'Diecimila', categoria: 'tavolo', famiglia: 'tessere', ordine: 5, stato: 'gioca', seme: 'D',
    tagline: 'Lancia i sei dadi, tieni quelli che danno punti e decidi se rilanciare gli altri. Se un lancio non dà punti, perdi il turno.',
    giocatori: 'da 2 a 8', durata: [15, 30], difficolta: 'facile', mazzo: 'seidadi',
    computer: { posti: 3, scelte: [2, 3, 4] }, emblema: { segno: '10k' } },
  // ---- In arrivo ----
  { id: 'ramino', name: 'Ramino', categoria: 'presto', gruppo: 'Carte', ordine: 1, stato: 'presto', seme: 'C',
    tagline: 'Pesca una carta, cala scale e tris, poi scarta. Si usa il mazzo francese.', giocatori: 'da 2 a 6', durata: [20, 30] },
]);

export const gameInfo = (id) => CATALOG.find((g) => g.id === id) || null;

/** I giochi di uno scaffale, nell'ordine dello scaffale. */
export const giochiDi = (categoria) => CATALOG.filter((g) => g.categoria === categoria).sort((a, b) => a.ordine - b.ordine);

/** Tutti i giochi che si giocano, Classici prima e Natale dopo (l'ordine di ogni elenco dell'hub). */
/** Gli scaffali dei giochi che si giocano, nell'ordine del menu. */
export const SCAFFALI_PRONTI = Object.freeze(['classici', 'natale', 'tavolo']);
export const giocabili = () => SCAFFALI_PRONTI.flatMap(giochiDi).filter((g) => g.stato === 'gioca');

/** «10 min», «15-25 min» (carta del catalogo) oppure «circa 15-25 minuti» (scheda). */
export function durataTesto(g, lunga = false){
  const [a, b] = g.durata || [];
  if (!a) return '';
  const n = a === b || !b ? `${a}` : `${a}-${b}`;
  return lunga ? `circa ${n} minuti` : `${n} min`;
}
