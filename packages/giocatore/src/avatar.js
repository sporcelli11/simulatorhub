// Desco · il giocatore senza account (piano «Ora», 07/12/2026): l'animale e il colore che ognuno sceglie sul suo
// telefono. Qui solo gli id e le regole che il tavolo controlla (services/table); i disegni sono in apps/hub/src/animali.js.
// Niente di personale: un animale e un colore, ricordati sul telefono e mandati al tavolo con il nome.

/** I 24 animali, disegnati da noi (id e nome da leggere). */
export const ANIMALI = Object.freeze([
  ['volpe', 'Volpe'], ['gatto', 'Gatto'], ['orso', 'Orso'], ['coniglio', 'Coniglio'], ['gufo', 'Gufo'], ['rana', 'Rana'],
  ['panda', 'Panda'], ['cane', 'Cane'], ['leone', 'Leone'], ['topo', 'Topo'], ['pecora', 'Pecora'], ['riccio', 'Riccio'],
  ['maiale', 'Maiale'], ['mucca', 'Mucca'], ['pinguino', 'Pinguino'], ['tigre', 'Tigre'], ['koala', 'Koala'], ['scimmia', 'Scimmia'],
  ['pulcino', 'Pulcino'], ['lupo', 'Lupo'], ['cervo', 'Cervo'], ['tartaruga', 'Tartaruga'], ['polpo', 'Polpo'], ['ape', 'Ape'],
].map(([id, nome]) => Object.freeze({ id, nome })));

const IDS = new Set(ANIMALI.map((a) => a.id));
/** L'animale se è uno dei 24, altrimenti null (il tavolo non tiene altro). */
export const animaleValido = (x) => (typeof x === 'string' && IDS.has(x) ? x : null);

/** I colori dei giocatori: 1-8, gli stessi --giocatore-N di tokens.css (l'ordine è quello d'arrivo di prima). */
export const COLORI = 8;
/** Il colore se è 1-8, altrimenti null. */
export const coloreValido = (x) => (Number.isInteger(x) && x >= 1 && x <= COLORI ? x : null);

/**
 * Il colore di chi si siede: quello che ha scelto, se nessun altro al tavolo ce l'ha; altrimenti il primo libero;
 * con più di 8 persone si ricomincia dal giro. usati: i colori degli altri. → 1-8
 */
export function coloreLibero(usati, voluto = null){
  const presi = new Set(usati);
  if (coloreValido(voluto) && !presi.has(voluto)) return voluto;
  for (let c = 1; c <= COLORI; c++) if (!presi.has(c)) return c;
  return (usati.length % COLORI) + 1;
}
