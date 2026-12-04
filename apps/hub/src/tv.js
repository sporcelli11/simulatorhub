// TV · la pagina del tavolo, quella che si trasmette: prima l'attesa (tv-salotto.js), poi il tavolo comune
// (mai le carte di nessuno: la TV riceve solo la vista pubblica), poi la fine. Solo HTML.
import { gameInfo } from '../../../games/catalog.js';
import { tvSalottoHTML, mineLink } from './tv-salotto.js';

/**
 * r: rotta { code }, st: vista della TV, ui: interfaccia del gioco. → { key, html, moving }
 * Il momento della TV (una frase in basso al centro, §6.1) lo dà ui.moment(st), se il gioco ce l'ha: «Tocca ad Anna».
 * È l'unica zona aria-live della TV; i giochi che non hanno moment() raccontano il momento al centro del tavolo.
 */
export function tvScreen(r, st, ui, { bars = '' } = {}){
  if (st.table.phase === 'salotto' || !ui || !st.view) return { key: 'tv-salotto', html: tvSalottoHTML(r, st, { bars }), moving: false };
  const g = gameInfo(st.table.game);
  const over = st.table.phase === 'fine';
  const frase = !over && ui.moment ? ui.moment(st) : '';
  return { key: 'tv-gioco', moving: true, html: `<div class="tv tv-gioco gioco-${st.table.game}">${bars}
    <header class="tv-barra"><span class="marchio">Tavolata</span><span>${g.name}</span><span class="tv-codicino">Tavolo ${r.code}</span></header>
    <main class="tv-tavolo">${ui.table(st)}</main>
    ${!over && ui.moment ? `<p class="momento tv-momento" aria-live="polite"><span>${frase}</span></p>` : ''}
    ${over ? `<div class="tv-fine"><div class="fine">${ui.result(st)}<p>Il capotavola può ridare le carte dal telefono.</p></div></div>` : ''}
    ${mineLink(r.code)}
  </div>` };
}
