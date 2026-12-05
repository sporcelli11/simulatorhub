// TV · la pagina del tavolo, quella che si trasmette: prima l'attesa (tv-salotto.js), poi il tavolo comune
// (mai le carte di nessuno: la TV riceve solo la vista pubblica), poi la fine. Pelle «Sul tavolo» (09): il panno, Lilita
// One, le pedine dei giochi, misure in rem (la radice cresce con lo schermo, tv.css). Solo HTML.
import { gameInfo } from '../../../games/catalog.js';
import { tvSalottoHTML, mineLink } from './tv-salotto.js';
import { LOGO, ICON } from './icons.js';
import { capotavola } from './frasi.js';

/** Sulla TV i dettagli della fine (frasi.js dettagli()) sono aperti: c'è spazio e nessuno li tocca. */
const aperti = (html) => html.replace(/<details class="dettagli">/g, '<details class="dettagli" open>');
/** La fine sulla TV: con i dettagli (la tabella dell'ultima smazzata, i premi) in due colonne, a sinistra titolo,
 *  classifica e nota, a destra i dettagli; così entra tutto nello schermo, che non si può scorrere. */
function fineTV(html, nota){
  const det = html.match(/<details class="dettagli"[^>]*>[\s\S]*?<\/details>/g);
  if (!det) return `<div class="tv-fine"><div class="fine">${html}${nota}</div></div>`;
  // il titolo sopra le due colonne, largo quanto il riquadro: in colonna andava a capo («Vincono Anna / e Carla»)
  const titolo = html.match(/<h2 class="fine-titolo">[\s\S]*?<\/h2>/)?.[0] || '';
  const resto = [...det, titolo].filter(Boolean).reduce((h, d) => h.replace(d, ''), html);
  return `<div class="tv-fine"><div class="fine due">${titolo}<div class="fine-colonne"><div class="fine-col">${resto}${nota}</div><div class="fine-col fine-col-dettagli">${det.join('')}</div></div></div></div>`;
}

/**
 * r: rotta { code }, st: vista della TV, ui: interfaccia del gioco. → { key, html, moving }
 * Il momento della TV (una frase in basso al centro, §6.1) lo dà ui.moment(st), se il gioco ce l'ha: «Tocca ad Anna».
 * È l'unica zona aria-live della TV; i giochi che non hanno moment() raccontano il momento al centro del tavolo.
 */
export function tvScreen(r, st, ui, { bars = '', esito = '' } = {}){
  if (st.table.phase === 'salotto' || !ui || !st.view) return { key: 'tv-salotto', html: tvSalottoHTML(r, st, { bars }), moving: false };
  const g = gameInfo(st.table.game);
  const over = st.table.phase === 'fine';
  const frase = !over && ui.moment ? ui.moment(st) : '';
  return { key: 'tv-gioco', moving: true, html: `<div class="tv tv-gioco gioco-${st.table.game}">${bars}
    <header class="tv-barra"><span class="marchio">${LOGO}Tavolata</span><span class="tv-nome-gioco">${g.name}</span><span class="tv-codicino">Tavolo ${r.code}</span></header>
    <main class="tv-tavolo">${aperti(ui.table(st))}</main>
    ${!over && ui.moment ? `<p class="momento tv-momento" aria-live="polite"><span>${frase}</span></p>` : ''}
    ${over ? fineTV(aperti(ui.result(st)), `${esito}<p class="tv-fine-nota">${ICON.corona}<span>Ancora? Decide ${capotavola(st)}</span></p>`) : ''}
    ${mineLink(r.code)}
  </div>` };
}
