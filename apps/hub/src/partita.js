// Partita sul telefono · il guscio comune a tutti i giochi: barra in alto (gioco, TV, codice), il tavolo disegnato dal
// gioco, la mano (o il pannello di fine partita). Il contenuto di tavolo e mano lo disegna games/<id>/ui.js. Solo HTML.
import { gameInfo } from '../../../games/catalog.js';
import { ICON } from './icons.js';
import { onAir } from './cast.js';

/** r: rotta { code }, st: vista del giocatore, ui: interfaccia del gioco, sel: scelta in corso. → html */
export function phoneGameHTML(r, st, ui, sel, { bars = '' } = {}){
  const g = gameInfo(st.table.game);
  const over = st.table.phase === 'fine';
  const air = onAir(r.code);
  return `<div class="tel gioco-${st.table.game} ${air ? 'con-tv' : ''}">${bars}
    <header class="tel-barra"><span>${g.name}</span>
      <button class="tel-tv ${air ? 'acceso' : ''}" type="button" data-act="${air ? 'ferma-tv' : 'cast'}" aria-label="${air ? 'In onda sulla TV: tocca per fermare' : 'Trasmetti sulla TV'}">${ICON.tv}<span>${air ? 'In onda' : 'TV'}</span></button>
      <span>Tavolo ${r.code}</span></header>
    <section class="tel-tavolo" aria-label="Il tavolo">${ui.table(st, sel)}</section>
    ${over ? `<section class="tel-fine fine">${ui.result(st)}
        ${st.me.capo ? '<button class="btn" type="button" data-act="ancora">Un’altra partita</button><button class="btn chiaro" type="button" data-act="salotto">Cambia gioco</button>' : '<p>Il capotavola decide se giocare ancora.</p>'}</section>`
      : `<section class="tel-mano" aria-label="Le tue carte">${ui.hand(st, sel)}</section>`}
  </div>`;
}
