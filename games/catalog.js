// Catalogo mostrato nell'hub: che cosa c'è, in che ordine, con quali dati. Le regole vere stanno in games/<id>/rules.js
// (numeri di giocatori, varianti); qui solo i testi e le scelte di presentazione. «Come si gioca» e le regole per
// esteso sono in games/guide.js. Fonti e decisioni: docs/gaming-hub/redesign/04-architettura-navigazione.md §4 e
// 00-direzione-creativa.md §3 (righe 2, 8, 37), §4.7, §7.
//
// Campi:
//   categoria  'classici' | 'natale' | 'presto'  (scaffale; I CLASSICI VENGONO SEMPRE PRIMA DEL NATALE, in ogni data)
//   famiglia   'prese' | 'tavolo' | 'scale' | 'tutti' | 'gettoni'  (sottogruppo dello scaffale; dà la tinta)
//   ordine     posto nello scaffale (Classici per notorietà: stima, nessun dato di mercato)
//   tagline    frase breve di una riga (carta del catalogo, scheda, TV)
//   giocatori  testo («2, 3 o 4»); i numeri veri sono in rules.players
//   durata     [min, max] minuti: STIME delle ricerche, non misurate (si scrive «circa»)
//   difficolta 'facile' | 'media' | 'impegnativa'
//   mazzo      'napoletano' | 'francese2' (due mazzi francesi e 4 jolly) | 'numeri' | 'figure'
//   computer   false, oppure { posti: predefiniti contro il computer, scelte: posti possibili }
//   emblema    carte vere disegnate da cardHTML (codici del motore), oppure { numero } / { figure } / { carte, scritta }
//   stato      'gioca' = si gioca adesso; 'presto' = in arrivo (regole già studiate in docs/gaming-hub/)
//   seme       seme del mazzo «moderno» (resta per le pagine che non hanno ancora l'emblema)
// Nei testi mai parole di denaro: dove la tradizione usa una posta ci sono gettoni senza valore.

export const SCAFFALI = Object.freeze([
  { id: 'classici', name: 'Classici', nota: 'I giochi di carte di sempre, da giocare tutto l’anno.',
    intro: 'I giochi di carte italiani di sempre: briscola e tressette, scopa e scopone, burraco e scala 40. Si gioca in due, in tre o in coppia.' },
  { id: 'natale', name: 'Giochi di Natale', nota: 'Per le serate delle feste, in tanti: dalla tombola al cucù.',
    intro: 'I giochi delle feste, per tavolate grandi, con nonni e bambini. Il tabellone sulla TV, cartelle e carte sui telefoni.',
    piede: 'A Natale si gioca anche a briscola, scopa e rubamazzo: li trovi tra i Classici.' },
  { id: 'presto', name: 'In arrivo', nota: 'Le regole sono già studiate: stiamo preparando il tavolo.' },
]);

export const FAMIGLIE = Object.freeze({
  prese: { name: 'Si gioca a prese', nota: 'Ognuno cala una carta: la più forte prende la mano.' },
  tavolo: { name: 'Si prende dal tavolo', nota: 'Con la tua carta prendi quelle scoperte in tavola.' },
  scale: { name: 'Scale e combinazioni', nota: 'Peschi, componi scale e tris, scarti. Con il mazzo francese.' },
  tutti: { name: 'Per tutti, anche i bambini', nota: 'Regole in un minuto, fino a 30 persone.' },
  gettoni: { name: 'Con i gettoni', nota: 'Gettoni di gioco senza valore: non si comprano e non si vincono.' },
});

/** Tinta di famiglia (data-famiglia nel CSS): i giochi di Natale hanno tutti la tovaglia delle feste. */
export const tintaDi = (g) => (g.categoria === 'natale' ? 'natale' : g.famiglia);

export const DIFFICOLTA = Object.freeze({
  facile: { name: 'Facile', nota: 'Si impara in due minuti.' },
  media: { name: 'Media', nota: 'Si impara giocando una partita.' },
  impegnativa: { name: 'Impegnativa', nota: 'Conviene leggere le regole o fare una partita contro il computer.' },
});
export const MAZZI = Object.freeze({
  napoletano: 'Mazzo napoletano',
  francese2: 'Due mazzi francesi e 4 jolly',
  numeri: '90 numeri',
  figure: 'Figure di Tavolata',
});

export const CATALOG = Object.freeze([
  // ---- Classici ----
  { id: 'briscola', name: 'Briscola', categoria: 'classici', famiglia: 'prese', ordine: 1, stato: 'gioca', seme: 'B',
    tagline: 'Tre carte in mano e la briscola in tavola: supera i 60 punti.',
    giocatori: '2, 3 o 4', durata: [10, 10], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['B1', 'B3', 'dorso'] },
  { id: 'scopa', name: 'Scopa', categoria: 'classici', famiglia: 'tavolo', ordine: 2, stato: 'gioca', seme: 'D',
    tagline: 'Prendi le carte dal tavolo: settebello, primiera, denari e scope.',
    giocatori: '2, 3 o 4', durata: [15, 25], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['D7'] },
  { id: 'burraco', name: 'Burraco', categoria: 'classici', famiglia: 'scale', ordine: 3, stato: 'gioca', seme: 'C',
    tagline: 'Scale e tris con due mazzi e i jolly: fai un burraco e chiudi.',
    giocatori: '2 o 4 in coppia', durata: [45, 90], difficolta: 'impegnativa', mazzo: 'francese2',
    computer: { posti: 4, scelte: [2, 4] }, emblema: ['H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'J1'] },
  { id: 'scala-40', name: 'Scala 40', categoria: 'classici', famiglia: 'scale', ordine: 4, stato: 'gioca', seme: 'C',
    tagline: 'Apri con quaranta punti, poi attacca e chiudi prima degli altri.',
    giocatori: 'da 2 a 6', durata: [45, 90], difficolta: 'impegnativa', mazzo: 'francese2',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6] }, emblema: ['P10', 'P11', 'P12', 'P13'] },
  { id: 'tressette', name: 'Tressette', categoria: 'classici', famiglia: 'prese', ordine: 5, stato: 'gioca', seme: 'S',
    tagline: 'Senza briscola: rispondi al seme, conta i terzi e accusa il buon gioco.',
    giocatori: '2 o 4 in coppia', durata: [20, 40], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 4] }, emblema: ['S1', 'S2', 'S3'] },
  { id: 'scopone', name: 'Scopone', categoria: 'classici', famiglia: 'tavolo', ordine: 6, stato: 'gioca', seme: 'S',
    tagline: 'La scopa in quattro, a coppie: tutte le carte in mano dall’inizio.',
    giocatori: '4 in coppia', durata: [30, 40], difficolta: 'media', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [4] }, emblema: ['C7', 'D7', 'S7', 'B7'] },
  { id: 'rubamazzo', name: 'Rubamazzo', categoria: 'classici', famiglia: 'tavolo', ordine: 7, stato: 'gioca', seme: 'B',
    tagline: 'Il primo gioco di carte dei bambini: ruba il mazzetto di chi ha la carta uguale.',
    giocatori: 'da 2 a 4', durata: [5, 15], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 2, scelte: [2, 3, 4] }, emblema: ['B10', 'C10'] },
  // ---- Giochi di Natale (sempre dopo i Classici) ----
  { id: 'tombola', name: 'Tombola', categoria: 'natale', famiglia: 'tutti', ordine: 1, stato: 'gioca', seme: 'D',
    tagline: 'Il tabellone sulla TV, le cartelle sul telefono: ambo, terno, quaterna, cinquina e tombola.',
    giocatori: 'da 2 a 30', durata: [15, 30], difficolta: 'facile', mazzo: 'numeri',
    computer: false, emblema: { numero: 90 } },
  { id: 'cucu', name: 'Cucù', categoria: 'natale', famiglia: 'tutti', ordine: 2, stato: 'gioca', seme: 'B',
    tagline: 'Una carta sola: tienila o scambiala col vicino. La più bassa perde una vita.',
    giocatori: 'da 3 a 20', durata: [15, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 5, scelte: [3, 4, 5, 6, 7, 8] }, emblema: { carte: ['B10'], scritta: 'cucù!' } },
  { id: 'sette-e-mezzo', name: 'Sette e mezzo', categoria: 'natale', famiglia: 'gettoni', ordine: 3, stato: 'gioca', seme: 'C',
    tagline: 'Avvicinati a sette e mezzo senza sballare. Gettoni di gioco, senza alcun valore.',
    giocatori: 'da 2 a 12', durata: [15, 30], difficolta: 'facile', mazzo: 'napoletano',
    computer: { posti: 4, scelte: [2, 3, 4, 5, 6, 7, 8] }, emblema: ['C7', 'D8'] },
  { id: 'mercante-in-rete', name: 'Mercante in rete', categoria: 'natale', famiglia: 'gettoni', ordine: 4, stato: 'gioca', seme: 'D',
    tagline: 'L’asta delle feste: compra, vendi e spera che esca la tua figura tra i premi.',
    giocatori: 'da 3 a 20', durata: [20, 40], difficolta: 'media', mazzo: 'figure',
    computer: false, emblema: { figure: ['abete', 'regalo'] } },
  // ---- In arrivo ----
  { id: 'ramino', name: 'Ramino', categoria: 'presto', gruppo: 'Carte', ordine: 1, stato: 'presto', seme: 'C',
    tagline: 'Pesca, combina e scarta: il padre di tutti i giochi di scale.', giocatori: 'da 2 a 6', durata: [20, 30] },
  { id: 'solitario', name: 'Solitario', categoria: 'presto', gruppo: 'Carte', ordine: 2, stato: 'presto', seme: 'C',
    tagline: 'Il solitario classico a sette colonne, anche senza rete.', giocatori: '1', durata: [10, 10] },
  { id: 'dama', name: 'Dama italiana', categoria: 'presto', gruppo: 'Da tavolo', ordine: 3, stato: 'presto', seme: 'S',
    tagline: 'La damiera sulla TV, le mosse dal telefono.', giocatori: '2', durata: [20, 20] },
  { id: 'scacchi', name: 'Scacchi', categoria: 'presto', gruppo: 'Da tavolo', ordine: 4, stato: 'presto', seme: 'S',
    tagline: 'La scacchiera grande sullo schermo, ognuno muove dal suo telefono.', giocatori: '2', durata: [30, 30] },
  { id: 'backgammon', name: 'Backgammon', categoria: 'presto', gruppo: 'Da tavolo', ordine: 5, stato: 'presto', seme: 'D',
    tagline: 'Dadi e pedine: porta fuori le tue prima dell’avversario.', giocatori: '2', durata: [20, 20] },
  { id: 'domino', name: 'Domino', categoria: 'presto', gruppo: 'Da tavolo', ordine: 6, stato: 'presto', seme: 'B',
    tagline: 'Le tessere in mano sul telefono, la fila sul tavolo.', giocatori: 'da 2 a 4', durata: [15, 15] },
]);

export const gameInfo = (id) => CATALOG.find((g) => g.id === id) || null;

/** I giochi di uno scaffale, nell'ordine dello scaffale. */
export const giochiDi = (categoria) => CATALOG.filter((g) => g.categoria === categoria).sort((a, b) => a.ordine - b.ordine);

/** Tutti i giochi che si giocano, Classici prima e Natale dopo (l'ordine di ogni elenco dell'hub). */
export const giocabili = () => ['classici', 'natale'].flatMap(giochiDi).filter((g) => g.stato === 'gioca');

/** «10 min», «15-25 min» (carta del catalogo) oppure «circa 15-25 minuti» (scheda). */
export function durataTesto(g, lunga = false){
  const [a, b] = g.durata || [];
  if (!a) return '';
  const n = a === b || !b ? `${a}` : `${a}-${b}`;
  return lunga ? `circa ${n} minuti` : `${n} min`;
}
