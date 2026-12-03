// Mercante in rete · le 40 figure del mazzo. Sono NOSTRE: soggetti quotidiani e delle feste scelti da noi, non
// l'elenco delle figure dei mazzi in commercio (che appartengono ai loro editori: vedi
// docs/gaming-hub/ricerca/proprieta-intellettuale.md).
// PROVVISORIO: il disegno è un'emoji (resa dal sistema del dispositivo: può cambiare da telefono a TV). Le figure
// illustrate da zero sono DA FARE; quando ci saranno basta sostituire `emoji` con il disegno, id e nomi restano.
// I due mazzi della partita (quello dei giocatori e quello del mercante) contengono le stesse 40 figure.
// colore: tinta di fondo della carta, tra le cinque del sistema.
const TINTE = ['#FFC53D', '#F0524B', '#3F7CF0', '#2FA66A', '#FDFDFB'];

const ELENCO = [
  ['lanterna', 'La Lanterna', '🏮'],
  ['panettone', 'Il Panettone', '🍞'],
  ['sci', 'Gli Sci', '🎿'],
  ['gatto', 'Il Gatto', '🐈'],
  ['bicicletta', 'La Bicicletta', '🚲'],
  ['cometa', 'La Stella Cometa', '🌠'],
  ['campanella', 'La Campanella', '🔔'],
  ['pupazzo', 'Il Pupazzo di Neve', '⛄'],
  ['abete', 'L’Abete', '🎄'],
  ['regalo', 'Il Regalo', '🎁'],
  ['fiocco', 'Il Fiocco di Neve', '❄️'],
  ['trenino', 'Il Trenino', '🚂'],
  ['palloncino', 'Il Palloncino', '🎈'],
  ['barca', 'La Barca a Vela', '⛵'],
  ['chitarra', 'La Chitarra', '🎸'],
  ['tromba', 'La Tromba', '🎺'],
  ['sveglia', 'La Sveglia', '⏰'],
  ['chiave', 'La Chiave', '🔑'],
  ['cilindro', 'Il Cappello a Cilindro', '🎩'],
  ['ombrello', 'L’Ombrello', '☔'],
  ['pesce', 'Il Pesce', '🐟'],
  ['tartaruga', 'La Tartaruga', '🐢'],
  ['lumaca', 'La Lumaca', '🐌'],
  ['arancia', 'L’Arancia', '🍊'],
  ['castagna', 'La Castagna', '🌰'],
  ['uva', 'L’Uva', '🍇'],
  ['pizza', 'La Pizza', '🍕'],
  ['gelato', 'Il Gelato', '🍦'],
  ['luna', 'La Luna', '🌙'],
  ['arcobaleno', 'L’Arcobaleno', '🌈'],
  ['fungo', 'Il Fungo', '🍄'],
  ['girasole', 'Il Girasole', '🌻'],
  ['coccinella', 'La Coccinella', '🐞'],
  ['dado', 'Il Dado', '🎲'],
  ['tazzina', 'La Tazzina', '☕'],
  ['rosa', 'La Rosa', '🌹'],
  ['vulcano', 'Il Vulcano', '🌋'],
  ['corona', 'La Corona', '👑'],
  ['pallone', 'Il Pallone', '⚽'],
  ['caramella', 'La Caramella', '🍬'],
];

/** Le 40 figure: { id, nome, emoji, colore }. */
export const FIGURE = Object.freeze(ELENCO.map(([id, nome, emoji], i) => Object.freeze({ id, nome, emoji, colore: TINTE[i % TINTE.length] })));
export const FIGURE_IDS = Object.freeze(FIGURE.map((f) => f.id));
const PER_ID = new Map(FIGURE.map((f) => [f.id, f]));
export const figura = (id) => PER_ID.get(id) || null;
export const nomeFigura = (id) => PER_ID.get(id)?.nome || String(id);
