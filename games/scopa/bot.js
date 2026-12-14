// Scopa · avversario del computer. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// «facile» sceglie spesso a caso; «normale» segue le regole pratiche (fare scopa, prendere settebello, denari,
// sette e sei, re bello e carte della napola se valgono, non lasciare in tavola una somma che regala la scopa o il re
// bello); «bravo» pesa quel rischio contando le carte di quel valore che vede (in tavola e in mano).
import { rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { SETTEBELLO, RE_BELLO } from './rules.js';

/** Quanto vale avere una carta nel mazzetto: carte, denari, settebello, primiera (sette, sei, asso), e se valgono
 *  (rules della vista) il re bello e le carte della napola; nello Scopone anche il napoleone (lo importa da qui). */
export function worth(card, rules = {}){
  const r = rankOf(card);
  let w = 0.5;
  if (suitOf(card) === 'D'){
    w += 1.5;
    if (rules.napola && r <= 3) w += 1.5;
    if (rules.napoleone) w += 0.5;
  }
  if (card === SETTEBELLO) w += 8;
  if (rules.reBello && card === RE_BELLO) w += 6;
  if (r === 7) w += 3; else if (r === 6) w += 1.5; else if (r === 1) w += 0.8;
  return w;
}

/** I valori delle carte che prendono tutto rest (la scopa di chi gioca dopo). Nella Scopa la somma; nella Scopa a 15
 *  (rules.presa) anche il valore che con la somma fa 15 (o 11), e l'asso che prende tutto se in tavola non c'è un asso. */
export function valoriScopa(rest, rules = {}){
  const sum = rest.reduce((t, c) => t + rankOf(c), 0), out = new Set();
  const presa = rules.presa;
  if (presa !== 'solo15' && sum <= 10) out.add(sum);
  if (presa && presa !== 'undici' && sum < 15 && 15 - sum <= 10) out.add(15 - sum);
  if (presa === 'undici' && sum < 11) out.add(11 - sum);
  if (presa === 'asso' && !rest.some((c) => rankOf(c) === 1)) out.add(1);
  return [...out];
}

function evaluate(view, a, level){
  const taking = a.take.length > 0;
  const rest = taking ? view.table.filter((c) => !a.take.includes(c)) : [...view.table, a.card];
  const lastCard = view.stockCount === 0 && view.handCounts.reduce((x, y) => x + y, 0) === 1;
  let v = 0;
  if (taking){
    for (const c of [a.card, ...a.take]) v += worth(c, view.rules);
    if (!rest.length && !lastCard) v += 12;                      // scopa
  } else v -= worth(a.card, view.rules) - 0.4 + rankOf(a.card) * 0.02;         // scarto: la carta meno utile, a parità la più bassa
  if (rest.length && !lastCard){
    // chi gioca dopo fa scopa con una carta di uno di questi valori: quante ne restano che non vedo?
    for (const x of valoriScopa(rest, view.rules)){
      const seen = [...view.table, ...(view.hand || [])].filter((c) => rankOf(c) === x).length;
      const unseen = Math.max(0, 4 - seen);
      v -= level === 'bravo' ? (unseen ? 1.5 + unseen * 1.5 : 0) : 5;
    }
    if (rest.includes(SETTEBELLO)) v -= 3;                         // il settebello resta in tavola per gli altri
    if (view.rules?.reBello && rest.includes(RE_BELLO)) v -= 2;     // anche il re bello, se vale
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
