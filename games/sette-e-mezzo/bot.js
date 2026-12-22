// Sette e mezzo · giocatore del computer. Vede soltanto la propria vista (view), mai lo stato completo: non conosce
// le carte coperte degli altri né il mazzo. Tre livelli: «facile» si ferma a caso tra 4 e 6, «normale» si ferma da 5
// in su, «bravo» da 5 e mezzo e, da banco, guarda le carte scoperte e le puntate di chi è rimasto in gioco.
import { rankOf } from '../../packages/engine/src/cards.js';
import { MATTA, TARGET } from './rules.js';

const find = (legal, type) => legal.find((a) => a.type === type);

/** Quanto promette la prima carta, da 0 (poco) a 1 (molto): sette, sei e matta sono le migliori. */
function promise(card){
  if (!card) return 0.4;
  if (card === MATTA) return 1;
  const r = rankOf(card);
  if (r === 7) return 1;
  if (r === 6) return 0.75;
  if (r >= 8) return 0.6;          // una figura lascia spazio per chiedere
  if (r <= 2) return 0.45;
  return r === 5 ? 0.3 : 0.15;     // tre e quattro: le peggiori
}

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.every((a) => a.type === 'chiudi')) return null;            // il computer non chiude mai la partita
  if (legal.length === 1) return legal[0];
  const me = view.players[view.seat];

  const bets = legal.filter((a) => a.type === 'punta').sort((a, b) => a.amount - b.amount);
  if (bets.length){
    if (level === 'facile') return bets[Math.floor(rnd() * bets.length)];
    const prudent = bets.filter((a) => a.amount <= Math.max(1, view.chips[view.seat] / 5));   // mai più di un quinto delle monete
    const list = prudent.length ? prudent : [bets[0]];
    const q = Math.min(1, Math.max(0, promise(me.cards[0]) + (rnd() - 0.5) * 0.2));
    return list[Math.min(list.length - 1, Math.floor(q * list.length))];
  }

  // variante `cambio`: un 3 o un 4 coperto è la carta peggiore (promise): si cambia («facile» solo a volte)
  const cambia = find(legal, 'cambia');
  if (cambia && (level !== 'facile' || rnd() < 0.5)) return cambia;

  const carta = find(legal, 'carta'), sto = find(legal, 'sto');
  if (carta && sto){
    const total = me.total ?? 0;
    if (total >= TARGET) return sto;
    if (view.turn === view.seat && view.seat === view.banco && view.phase === 'banco'){
      // da banco: chi è rimasto ha almeno le carte scoperte più mezzo punto; con la matta scoperta ha almeno 7, perché
      // la matta vale quanto gli conviene, qualunque sia la coperta. A parità vince il banco
      const rivals = view.order.map((p) => ({ p, h: view.players[p] })).filter((x) => x.h.state !== 'sballato');
      const least = (h) => h.total ?? (h.mattaAperta ? 7 : h.open + 0.5);
      const ahead = rivals.filter((x) => least(x.h) > total).reduce((t, x) => t + view.bets[x.p], 0);
      const all = rivals.reduce((t, x) => t + view.bets[x.p], 0);
      if (ahead >= all && all > 0) return carta;                         // perde di sicuro contro tutti: tanto vale chiedere
      if (level === 'bravo' && total < 7 && ahead * 2 > all) return carta;
      return total < (level === 'facile' ? 4.5 : 5) ? carta : sto;
    }
    const limit = level === 'facile' ? 4 + Math.floor(rnd() * 3) : level === 'bravo' ? 5.5 : 5;
    return total < limit ? carta : sto;
  }

  return find(legal, 'avanti') || sto || legal[0];
}
