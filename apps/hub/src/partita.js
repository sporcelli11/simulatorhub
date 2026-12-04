// Partita sul telefono · il guscio comune a tutti i giochi (00-direzione-creativa §6.1), dall'alto in basso:
//   barra (48 px): «⋯» (menu-tavolo) · nome del gioco con il codice del tavolo sotto. Niente pulsante TV: «Come
//   giocate» si sceglie prima della partita (decisione dell'utente del 04/12)
//   tavolo: ui.table(st, sel), con i posti del gioco (.posto); almeno il 32% dell'altezza, scorre dentro di sé
//   cassetto (.cassetto): striscia facoltativa sopra il momento (es. «La TV si è scollegata · Ricollega»: il posto c'è,
//   la riempirà chi chiama quando il tavolo dirà quante TV sono collegate), poi ui.hand(st, sel), cioè il momento
//   (.momento, una frase), la mano e la .barra-azioni
//   fine: pannello che scorre, con il piede fisso (capotavola: ancora/salotto; ospite: regole/esci)
// Il contenuto di tavolo e mano lo disegna games/<id>/ui.js. Solo HTML: i gestori di data-act sono in main.js.
import { gameInfo } from '../../../games/catalog.js';
import { ICON } from './icons.js';
import { onAir } from './cast.js';
import { momento } from './frasi.js';

/** Chi è al tavolo senza posto (arrivato a partita finita, o in più): vede il tavolo come la TV, nessuna mano. */
const GUARDA = 'Guardi la partita: entri alla prossima.';

/** Il piede della fine partita: due azioni, sempre nello schermo. */
export function finePiede(st){
  return st.me?.capo
    ? '<button class="btn" type="button" data-act="ancora">Un’altra partita</button><button class="btn chiaro" type="button" data-act="salotto">Cambia gioco o regole</button>'
    : '<button class="btn chiaro" type="button" data-act="regole">Regole</button><button class="btn chiaro" type="button" data-act="esci">Lascia il tavolo</button>';
}

/** r: rotta { code }, st: vista del giocatore, ui: interfaccia del gioco, sel: scelta in corso. → html
 *  bars: avvisi sopra a tutto (rete, errori); striscia: HTML di una striscia sottile del contesto, sopra il momento
 *  (`.tel-striscia`, vedi partita.css). Oggi nessuno la passa: il dato (table.tv) arriva con il prossimo passo del tavolo. */
export function phoneGameHTML(r, st, ui, sel, { bars = '', striscia = '' } = {}){
  const g = gameInfo(st.table.game);
  const over = st.table.phase === 'fine';
  const air = onAir(r.code);
  const seduto = st.me?.seat != null;
  const fine = over ? `<section class="tel-fine" aria-label="Fine della partita">
      <div class="tel-fine-corpo fine">${ui.result(st)}${st.me?.capo ? '' : `<p class="tel-fine-nota">${seduto ? 'Il capotavola decide se giocare ancora.' : 'Ti siedi alla prossima partita, quando il capotavola ridà le carte.'}</p>`}</div>
      <div class="tel-fine-piede">${finePiede(st)}</div>
    </section>` : '';
  return `<div class="tel gioco-${st.table.game}${air ? ' con-tv' : ''}${over ? ' alla-fine' : ''}">${bars}
    <header class="tel-barra">
      <button class="tel-menu" type="button" data-act="menu-tavolo" aria-label="Menu del tavolo" aria-haspopup="dialog">${ICON.altro}</button>
      <span class="tel-gioco">${g.name}<small>Tavolo ${r.code}</small></span>
    </header>
    <section class="tel-tavolo" aria-label="Il tavolo">${ui.table(st, seduto ? sel : null)}</section>
    ${over ? fine : seduto ? `<section class="tel-mano cassetto" aria-label="Le tue carte">${striscia}${ui.hand(st, sel)}</section>`
      : `<section class="tel-mano cassetto" aria-label="La partita">${striscia}${momento(GUARDA)}<div class="barra-azioni"></div></section>`}
  </div>`;
}
