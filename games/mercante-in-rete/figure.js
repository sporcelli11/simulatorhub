// Mercante in fiera · le 40 figure del mazzo.
// I SOGGETTI sono quelli del mazzo tradizionale (lo Struzzo, la Giapponesina, il Lattante, la Gondola…): elenco letto
// il 10/12/2026 su https://comesigioca.net/mercante-in-fiera-come-si-gioca-regole-e-consigli e su una seconda
// pagina di regole, citata in docs/gaming-hub/ricerca/proprieta-intellettuale.md (le fonti divergono su un nome:
// «Mietitrice» o «Meretrice»; qui «la Mietitrice»). Wikipedia conferma che il Lattante e la Gondola ricorrono nei
// mazzi di più editori.
// I DISEGNI sono NOSTRI, fatti da zero in SVG (cartella disegni/): nessuna immagine di mazzi in commercio è stata
// guardata o ricalcata, perché quelle illustrazioni appartengono ai loro editori
// (docs/gaming-hub/ricerca/proprieta-intellettuale.md §3.4). Decisione dell'utente del 10/12/2026 (docs/DECISIONI.md).
// I due mazzi della partita (quello dei giocatori e quello del mercante) contengono le stesse 40 figure.
// colore: tinta della cornice della carta, tra quattro del sistema.
import g1 from './disegni/gruppo-1.js';
import g2 from './disegni/gruppo-2.js';
import g3 from './disegni/gruppo-3.js';
import g4 from './disegni/gruppo-4.js';

const DISEGNI = { ...g1, ...g2, ...g3, ...g4 };
const TINTE = ['#FFC53D', '#F0524B', '#3F7CF0', '#2FA66A'];

const ELENCO = [
  ['struzzo', 'Lo Struzzo'],
  ['fenicottero', 'Il Fenicottero'],
  ['cigno', 'Il Cigno'],
  ['pavone', 'Il Pavone'],
  ['paradisea', 'La Paradisea'],
  ['pappagallo', 'Il Pappagallo'],
  ['fagiano', 'Il Fagiano'],
  ['farfalla', 'La Farfalla'],
  ['cane', 'Il Cane'],
  ['gatto', 'Il Gatto'],
  ['tigre', 'La Tigre'],
  ['zebra', 'La Zebra'],
  ['giraffa', 'La Giraffa'],
  ['cervo', 'Il Cervo'],
  ['stambecco', 'Lo Stambecco'],
  ['rinoceronte', 'Il Rinoceronte'],
  ['foca', 'La Foca'],
  ['balena', 'La Balena'],
  ['canguro', 'Il Canguro'],
  ['fiori', 'I Fiori'],
  ['rosa', 'La Rosa'],
  ['fungo', 'Fungo e Carote'],
  ['uva', 'L’Uva'],
  ['mele', 'Le Mele'],
  ['ananasso', 'L’Ananasso'],
  ['castellana', 'La Castellana'],
  ['giapponesina', 'La Giapponesina'],
  ['mietitrice', 'La Mietitrice'],
  ['ancella', 'L’Ancella'],
  ['artista', 'L’Artista'],
  ['moschettiere', 'Il Moschettiere'],
  ['guerriero', 'Il Guerriero'],
  ['bersagliere', 'Il Bersagliere'],
  ['beduino', 'Il Beduino'],
  ['lattante', 'Il Lattante'],
  ['piramide', 'La Piramide'],
  ['pagoda', 'La Pagoda'],
  ['castello', 'Il Castello'],
  ['gondola', 'La Gondola'],
  ['caravella', 'La Caravella'],
];

/** Le 40 figure: { id, nome, disegno, colore }. `disegno` è il contenuto di un <svg viewBox="0 0 100 100">. */
export const FIGURE = Object.freeze(ELENCO.map(([id, nome], i) => Object.freeze({ id, nome, disegno: DISEGNI[id] || '', colore: TINTE[i % TINTE.length] })));
export const FIGURE_IDS = Object.freeze(FIGURE.map((f) => f.id));
const PER_ID = new Map(FIGURE.map((f) => [f.id, f]));
export const figura = (id) => PER_ID.get(id) || null;
export const nomeFigura = (id) => PER_ID.get(id)?.nome || String(id);
/** Il disegno di una figura, pronto da mettere nella pagina (decorativo: il nome è scritto accanto). */
export const disegnoFigura = (id, classe = 'mr-dis') => { const f = PER_ID.get(id); return f ? `<svg class="${classe}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${f.disegno}</svg>` : ''; };
