// TV · la pagina del tavolo, quella che si trasmette: prima l'attesa (tv-salotto.js), poi il tavolo comune
// (mai le carte di nessuno: la TV riceve solo la vista pubblica), poi la fine. Solo HTML.
import { gameInfo } from '../../../games/catalog.js';
import { tvSalottoHTML, mineLink } from './tv-salotto.js';

/** r: rotta { code }, st: vista della TV, ui: interfaccia del gioco. → { key, html, moving } */
export function tvScreen(r, st, ui, { bars = '' } = {}){
  if (st.table.phase === 'salotto' || !ui || !st.view) return { key: 'tv-salotto', html: tvSalottoHTML(r, st, { bars }), moving: false };
  const g = gameInfo(st.table.game);
  const over = st.table.phase === 'fine';
  return { key: 'tv-gioco', moving: true, html: `<div class="tv tv-gioco gioco-${st.table.game}">${bars}
    <header class="tv-barra"><span class="marchio">Tavolata</span><span>${g.name}</span><span class="tv-codicino">Tavolo ${r.code}</span></header>
    <main class="tv-tavolo">${ui.table(st)}</main>
    ${over ? `<div class="tv-fine"><div class="fine">${ui.result(st)}<p>Il capotavola può ridare le carte dal telefono.</p></div></div>` : ''}
    ${mineLink(r.code)}
  </div>` };
}
