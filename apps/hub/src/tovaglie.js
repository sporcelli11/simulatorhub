// La tovaglia del tavolo sullo schermo (packages/giocatore/src/tovaglie.js): il tavolo la scrive nello stato
// (table.tovaglia) e qui diventa html[data-tovaglia], che tovaglie.css disegna. Il verde è il tavolo di base: niente
// attributo. Fuori da un tavolo (menu) la tovaglia si toglie.
import { TOVAGLIE, NOMI_TOVAGLIE, tovaglieDiOggi } from '../../../packages/giocatore/src/tovaglie.js';
import { puntoInfo } from './info.js';

/** id della tovaglia ('verde', 'natale'…) o null → attributo sulla radice. */
export function applicaTovaglia(id){
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  if (id && id !== 'verde' && TOVAGLIE.includes(id)){ if (r.dataset.tovaglia !== id) r.dataset.tovaglia = id; }
  else if (r.dataset.tovaglia) delete r.dataset.tovaglia;
}

/** Le pillole della tovaglia per il capotavola, nel menu «⋯» (sezione «Il tavolo»). Solo se oggi c'è più di una
 *  tovaglia: una scelta con una voce sola non si mostra. data-act="tovaglia", main.js. */
export function tovagliaHTML(scelta = 'verde', oggi = new Date()){
  const ci = tovaglieDiOggi(oggi);
  if (ci.length < 2) return '';
  const pill = (id) => `<button type="button" class="pillola" role="radio" aria-checked="${scelta === id}" data-act="tovaglia" data-val="${id}">${NOMI_TOVAGLIE[id]}</button>`;
  return `<fieldset class="voce-conferma voce-tovaglia"><legend><span>Tovaglia</span>${puntoInfo('La vedono tutti, anche sulla TV.', { di: 'Tovaglia' })}</legend>
        <div class="pillole" role="radiogroup" aria-label="Tovaglia">${ci.map(pill).join('')}</div></fieldset>`;
}
