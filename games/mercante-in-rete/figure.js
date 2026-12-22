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
import g1, * as m1 from './disegni/gruppo-1.js';
import g2, * as m2 from './disegni/gruppo-2.js';
import g3, * as m3 from './disegni/gruppo-3.js';
import g4, * as m4 from './disegni/gruppo-4.js';
import { SFUMATURE_COMUNI } from './disegni/sfumature.js';

const DISEGNI = { ...g1, ...g2, ...g3, ...g4 };
/** Le sfumature di tutte le figure (comuni e di gruppo), una volta sola nella pagina: vedi nellaPagina(). */
export const SFUMATURE = SFUMATURE_COMUNI + [m1, m2, m3, m4].map((m) => m.sfumature || '').join('');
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
/** Il nome dentro una frase, con l'articolo minuscolo: «Bruno compra il Guerriero», «è uscita la Gondola». */
export const nomeInFrase = (id) => nomeFigura(id).replace(/^(Il|Lo|La|I|Le) |^L’/, (x) => x.toLowerCase());
/** «Esce la Gondola», «Escono le Mele». */
export const esce = (id) => `${/^(I|Le) /.test(nomeFigura(id)) ? 'Escono' : 'Esce'} ${nomeInFrase(id)}`;
/** Il disegno di una figura, pronto da mettere nella pagina (decorativo: il nome è scritto accanto). Nel browser ogni
 *  disegno sta nella pagina una volta sola (<symbol>) e le carte lo richiamano: un disegno pesa 3-9 KB e la TV riceve il
 *  tavolo intero a ogni mossa. Fuori dal browser (prove, foto) il disegno è scritto per intero. */
export const disegnoFigura = (id, classe = 'mr-dis') => {
  const f = PER_ID.get(id);
  if (!f) return '';
  return `<svg class="${classe}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${nellaPagina(f) ? `<use href="#mr-f-${f.id}"/>` : f.disegno}</svg>`;
};

/**
 * Le sfumature (luci, ombre, cielo, pelle…) e i disegni già usati stanno in un solo <svg> nascosto in fondo alla pagina,
 * non dentro ogni carta: la stessa figura compare più volte e un id ripetuto dentro un elemento con display:none non
 * disegnerebbe la sfumatura. Lo strato ha misura zero ma non è display:none. Fuori dal browser non fa niente (false).
 */
let strato = null;
const messi = new Set();
function nellaPagina(f){
  if (typeof document === 'undefined' || !document.body) return false;
  if (!strato){
    const d = document.createElement('div');
    d.innerHTML = `<svg class="mr-sfumature" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${SFUMATURE}</defs><g></g></svg>`;
    strato = d.firstChild;
    document.body.append(strato);
  }
  if (!messi.has(f.id)){
    messi.add(f.id);
    strato.lastChild.insertAdjacentHTML('beforeend', `<symbol id="mr-f-${f.id}" viewBox="0 0 100 100">${f.disegno}</symbol>`);
  }
  return true;
}
