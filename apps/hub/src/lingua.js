// La lingua di Desco (docs/gaming-hub/inglese.md): l'italiano sta alla radice del sito, l'inglese sotto /en/. Ogni pagina
// ha una lingua sola e la sua gemella; «English» e «Italiano» portano dall'una all'altra e si ricordano su questo
// telefono (desco.lingua). Senza una scelta decide presto.js, e solo per i link di un tavolo. Al tavolo ogni telefono
// tiene la sua lingua; la TV parla quella di chi ha aperto il tavolo.
import { LINGUA, CASA, casaDi, nellAltraLingua } from '../../../games/indirizzi.js';
import { ICON } from './icons.js';
import { ricordo } from './store.js';

export { LINGUA };
const ALTRA = LINGUA === 'en' ? 'it' : 'en';
/** Come si chiama l'altra lingua, scritta nella sua lingua: chi la cerca la riconosce. */
const NOME = { it: 'Italiano', en: 'English' };

/** L'indirizzo di questa stessa pagina nell'altra lingua, con la rotta e la ricerca di adesso. */
export function altraPagina(loc = globalThis.location, verso = ALTRA){
  return `${nellAltraLingua(loc?.pathname || CASA, verso)}${loc?.search || ''}${loc?.hash || ''}`;
}
/** «English» / «Italiano»: un collegamento vero alla pagina gemella (funziona anche senza il programma). */
export const linguaHTML = (classe = 'cambia-lingua') => `<a class="${classe}" href="${casaDi(ALTRA)}" hreflang="${ALTRA}" lang="${ALTRA}" data-act="lingua">${ICON.lingua}<span>${NOME[ALTRA]}</span></a>`;
/** Il tocco su «English» o «Italiano»: si ricorda e si va alla stessa pagina. */
export function cambiaLingua(loc = globalThis.location){
  ricordo.set('desco.lingua', ALTRA);
  loc.assign(altraPagina(loc));
}

/** L'invito a cambiare lingua, in alto sull'Inizio e nella pagina di un gioco: solo se il browser non parla la lingua
 *  della pagina, e finché la persona non sceglie. Nelle pagine scritte dalla build non c'è (non si sa chi legge). */
const FRASI = { en: ['Desco is in English too.', 'Play in English', 'Close'], it: ['Desco è anche in italiano.', 'Gioca in italiano', 'Chiudi'] };
export function serveAltraLingua(lingue = globalThis.document ? navigator.languages || [navigator.language] : null){
  if (!lingue || ricordo.get('desco.lingua')) return false;
  const l = [...lingue].map((x) => String(x || '').slice(0, 2).toLowerCase());
  return LINGUA === 'en' ? l[0] === 'it' : l.length > 0 && !l.includes('it');
}
export function invitoLinguaHTML(){
  if (!serveAltraLingua()) return '';
  const [frase, vai, chiudi] = FRASI[ALTRA];
  return `<aside class="invito-lingua" lang="${ALTRA}"><p>${frase}</p><a class="btn secondario" href="${casaDi(ALTRA)}" hreflang="${ALTRA}" data-act="lingua">${vai}</a>
    <button type="button" class="tondo tondo-barra" data-act="lingua-resta" aria-label="${chiudi}"><span class="tondo-ico">${ICON.chiudi}</span></button></aside>`;
}
export const restaLingua = () => ricordo.set('desco.lingua', LINGUA);

/** La TV parla la lingua di chi ha aperto il tavolo (table.lingua, dal saluto del capotavola). Se è l'altra, la pagina
 *  della TV passa alla gemella: l'indirizzo del tavolo resta lo stesso. Mai dentro una trasmissione (cast.js): lì la
 *  lingua la dice il telefono che trasmette. → true se si sta cambiando pagina */
export function seguiCapotavola(st, { trasmessa = false, loc = globalThis.location } = {}){
  const l = st?.table?.lingua;
  if (trasmessa || st?.me || (l !== 'it' && l !== 'en') || l === LINGUA) return false;
  loc.replace(altraPagina(loc, l));
  return true;
}
