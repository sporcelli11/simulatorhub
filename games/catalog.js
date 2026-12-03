// Sette e mezzo è costruito e provato (games/sette-e-mezzo) ma resta 'presto' finché l'utente non decide sui giochi
// con puntata (docs/gaming-hub/03-strategia.md §8, punto 2): per accenderlo basta mettere stato: 'gioca'.
// Catalogo mostrato nell'hub. stato: 'gioca' = si può giocare adesso; 'presto' = in arrivo (regole già studiate in
// docs/gaming-hub/). Le schede complete, con varianti e fonti, sono in docs/gaming-hub/02-catalogo.md.
export const CATEGORIES = Object.freeze([
  { id: 'feste', name: 'Giochi delle feste' },
  { id: 'carte', name: 'Carte italiane' },
  { id: 'mondo', name: 'Carte dal mondo' },
  { id: 'tavolo', name: 'Giochi da tavolo' },
  { id: 'solo', name: 'Da soli' },
]);

export const CATALOG = Object.freeze([
  { id: 'briscola', name: 'Briscola', cats: ['carte', 'feste'], players: '2, 3 o 4', minutes: 10, seme: 'B', stato: 'gioca', computer: true,
    blurb: 'Tre carte in mano, una briscola sul tavolo. Chi supera 60 punti vince.' },
  { id: 'tombola', name: 'Tombola', cats: ['feste'], players: 'da 2 a 30', minutes: 20, seme: 'D', stato: 'gioca', computer: false,
    blurb: 'Il tabellone sulla TV, le cartelle sul telefono. Ambo, terno, quaterna, cinquina e tombola.' },
  { id: 'scopa', name: 'Scopa', cats: ['carte', 'feste'], players: '2, 3 o 4', minutes: 15, seme: 'D', stato: 'gioca', computer: true, blurb: 'Prendi le carte dal tavolo. Sette bello, primiera, denari e scope.' },
  { id: 'sette-e-mezzo', name: 'Sette e mezzo', cats: ['feste', 'carte'], players: 'da 2 a 12', minutes: 15, seme: 'C', stato: 'presto', computer: true, blurb: 'Avvicinati a sette e mezzo senza sballare. Si punta con gettoni di gioco, senza valore.' },
  { id: 'mercante-in-fiera', name: 'Mercante in fiera', cats: ['feste'], players: 'da 3 a 30', minutes: 30, seme: 'D', stato: 'presto', blurb: 'Compra, vendi e spera: alla fine vincono solo poche carte.' },
  { id: 'scopone', name: 'Scopone scientifico', cats: ['carte'], players: '4 in coppia', minutes: 25, seme: 'S', stato: 'presto', blurb: 'La scopa dei maestri: tutte le carte in mano dall’inizio.' },
  { id: 'tressette', name: 'Tressette', cats: ['carte'], players: '4 in coppia', minutes: 25, seme: 'S', stato: 'presto', blurb: 'Si risponde al seme e si dichiara: busso, striscio, volo.' },
  { id: 'burraco', name: 'Burraco', cats: ['carte'], players: '2 o 4', minutes: 40, seme: 'C', stato: 'presto', blurb: 'Scale e combinazioni, due pozzetti, e il burraco da chiudere.' },
  { id: 'scala-40', name: 'Scala 40', cats: ['carte'], players: 'da 2 a 6', minutes: 30, seme: 'C', stato: 'presto', blurb: 'Apri con quaranta punti, poi attacca e chiudi prima degli altri.' },
  { id: 'rubamazzo', name: 'Rubamazzo', cats: ['carte', 'feste'], players: 'da 2 a 4', minutes: 10, seme: 'B', stato: 'presto', blurb: 'Il primo gioco di carte dei bambini: ruba il mazzo di chi ha la carta uguale.' },
  { id: 'cucu', name: 'Cucù', cats: ['feste', 'carte'], players: 'da 3 a 20', minutes: 15, seme: 'B', stato: 'presto', blurb: 'Una carta sola: tienila o scambiala con il vicino. La più bassa perde una vita.' },
  { id: 'poker', name: 'Poker alla texana', cats: ['mondo'], players: 'da 2 a 9', minutes: 40, seme: 'D', stato: 'presto', blurb: 'Due carte in mano, cinque sul tavolo. Solo gettoni di gioco, mai denaro.' },
  { id: 'ramino', name: 'Ramino', cats: ['mondo', 'carte'], players: 'da 2 a 6', minutes: 25, seme: 'C', stato: 'presto', blurb: 'Pesca, combina e scarta: il padre di tutti i giochi di scale.' },
  { id: 'dama', name: 'Dama italiana', cats: ['tavolo'], players: '2', minutes: 20, seme: 'S', stato: 'presto', blurb: 'La damiera sulla TV, le mosse dal telefono.' },
  { id: 'scacchi', name: 'Scacchi', cats: ['tavolo'], players: '2', minutes: 30, seme: 'S', stato: 'presto', blurb: 'La scacchiera grande sullo schermo, ognuno muove dal suo telefono.' },
  { id: 'backgammon', name: 'Backgammon', cats: ['tavolo'], players: '2', minutes: 20, seme: 'D', stato: 'presto', blurb: 'Dadi e pedine: porta fuori le tue prima dell’avversario.' },
  { id: 'domino', name: 'Domino', cats: ['tavolo', 'feste'], players: 'da 2 a 4', minutes: 15, seme: 'B', stato: 'presto', blurb: 'Le tessere in mano sul telefono, la fila sul tavolo.' },
  { id: 'solitario', name: 'Solitario', cats: ['solo', 'mondo'], players: '1', minutes: 10, seme: 'C', stato: 'presto', blurb: 'Il solitario classico a sette colonne, anche senza rete.' },
]);
export const gameInfo = (id) => CATALOG.find((g) => g.id === id) || null;
