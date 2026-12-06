// Scopone · avversario del computer. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// La vista non porta lo storico delle carte giocate (nello scopone la memoria è il gioco): il computer ragiona su ciò
// che ha davanti, cioè la sua mano e la tavola. Dopo di lui gioca sempre un avversario (i posti si alternano tra le
// coppie): lasciare in tavola una somma fino a 10 può regalare la scopa.
// «facile» sceglie spesso a caso; «normale» segue le regole pratiche (fare scopa, prendere settebello, denari, sette e
// sei, re bello e carte della napola se valgono, non lasciare una somma da scopa); «bravo» pesa quel rischio contando
// le carte di quel valore che vede (in tavola e in mano).
import { rankOf } from '../../packages/engine/src/cards.js';
import { SETTEBELLO, RE_BELLO } from '../scopa/rules.js';
import { worth } from '../scopa/bot.js';       // quanto vale una carta nel mazzetto: lo stesso conto della Scopa

function evaluate(view, a, level){
  const taking = a.take.length > 0;
  const rest = taking ? view.table.filter((c) => !a.take.includes(c)) : [...view.table, a.card];
  const left = view.handCounts.reduce((x, y) => x + y, 0);
  const lastCard = left === 1;                  // la mia è l'ultima carta della smazzata: niente scopa
  const nextIsLast = left === 2;                // dopo di me gioca l'ultima carta: neanche lui fa scopa
  let v = 0;
  if (taking){
    for (const c of [a.card, ...a.take]) v += worth(c, view.rules);
    if (!rest.length && !lastCard) v += 12;                        // scopa
  } else v -= worth(a.card, view.rules) - 0.4 + rankOf(a.card) * 0.02;   // scarto: la carta meno utile, a parità la più bassa
  if (rest.length && !lastCard && !nextIsLast){
    const sum = rest.reduce((t, c) => t + rankOf(c), 0);
    if (sum <= 10){
      const seen = [...view.table, ...(view.hand || [])].filter((c) => rankOf(c) === sum).length;
      const unseen = Math.max(0, 4 - seen);
      v -= level === 'bravo' ? (unseen ? 1.5 + unseen * 1.5 : 0) : 5;
    }
    if (rest.includes(SETTEBELLO)) v -= 3;
    if (view.rules?.reBello && rest.includes(RE_BELLO)) v -= 2;
  }
  return v;
}

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1 || legal[0].type !== 'gioca') return legal[0];
  if (level === 'facile' && rnd() < 0.45) return legal[Math.floor(rnd() * legal.length)];
  let best = legal[0], top = -Infinity;
  for (const a of legal){
    const v = evaluate(view, a, level);
    if (v > top){ top = v; best = a; }
  }
  return best;
}
