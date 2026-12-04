// TV · la pagina del tavolo, quella che si trasmette: prima l'attesa (tv-salotto.js), poi il tavolo comune
// (mai le carte di nessuno: la TV riceve solo la vista pubblica), poi la fine. Pelle «Sul tavolo» (09): il panno, Lilita
// One, le pedine dei giochi, misure in rem (la radice cresce con lo schermo, tv.css). Solo HTML.
import { gameInfo } from '../../../games/catalog.js';
import { tvSalottoHTML, mineLink } from './tv-salotto.js';
import { LOGO, ICON } from './icons.js';
import { capotavola } from './frasi.js';

/** Sulla TV i dettagli della fine (frasi.js dettagli()) sono aperti: c'è spazio e nessuno li tocca. */
const aperti = (html) => html.replace(/<details class="dettagli">/g, '<details class="dettagli" open>');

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
    <header class="tv-barra"><span class="marchio">${LOGO}Tavolata</span><span class="tv-nome-gioco">${g.name}</span><span class="tv-codicino">Tavolo ${r.code}</span></header>
    <main class="tv-tavolo">${aperti(ui.table(st))}</main>
    ${!over && ui.moment ? `<p class="momento tv-momento" aria-live="polite"><span>${frase}</span></p>` : ''}
    ${over ? `<div class="tv-fine"><div class="fine">${aperti(ui.result(st))}<p class="tv-fine-nota">${ICON.corona}<span>Ancora? Decide ${capotavola(st)}</span></p></div></div>` : ''}
    ${mineLink(r.code)}
  </div>` };
}
