// Cucù · giocatore del computer. Vede soltanto la propria vista: la sua carta, i re già mostrati, le vite. Non conosce
// le carte degli altri né il mazzo. «facile» scambia a caso sotto una soglia che cambia ogni volta; «normale» scambia
// le carte dal 5 in giù; «bravo» tiene conto di quanti giocatori sono rimasti (in tanti la carta più bassa è più bassa).
// Non chiede mai lo scambio a chi ha già mostrato il re: sarebbe bloccato. «normale» e «bravo» tengono la carta quando
// sanno di essere salvi: chi ha appena preso la loro carta (ceduta) ha giocato e la tiene fino alla fine, e se è più
// bassa della loro non possono avere la carta più bassa (audit del 18/12/2026: cambiavano lo stesso, rischiando).
import { rankOf } from '../../packages/engine/src/cards.js';
import { KING } from './rules.js';

const find = (legal, type) => legal.find((a) => a.type === type);

/** Fino a quale valore conviene cambiare la carta. */
function threshold(view, level, rnd){
  if (level === 'facile') return 3 + Math.floor(rnd() * 4);          // da 3 a 6
  if (level === 'bravo'){
    const alive = view.lives.filter((l) => l > 0).length;
    return alive >= 9 ? 3 : alive >= 5 ? 4 : 5;
  }
  return 5;
}

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  // un computer fuori indica una volta sola chi avrà la carta più bassa, a caso: non vede niente
  if (legal.every((a) => a.type === 'pronostico')) return view.pronostico == null ? legal[Math.floor(rnd() * legal.length)] : null;
  // un computer non ha sentito parlare nessuno: se deve dire se un vivo ha risposto a un morto, dice di no
  const no = legal.find((a) => ['conferma', 'giudica', 'decidi'].includes(a.type) && !a.si);
  if (no && !find(legal, 'tengo')) return no;
  if (legal.length === 1) return legal[0];
  const keep = find(legal, 'tengo'), swap = find(legal, 'scambio') || find(legal, 'mazzo');
  if (!keep || !swap || view.card == null) return legal[0];
  const r = rankOf(view.card);
  if (r === KING) return keep;
  // ha mostrato il re: lo scambio non passa. Un cavallo mostrato (variante `ponte`) non blocca: si scambia con chi viene dopo
  const next = view.next != null ? view.players[view.next] : null;
  if (swap.type === 'scambio' && next?.shown && (next.card == null || rankOf(next.card) === KING)) return keep;
  if (level !== 'facile' && view.ceduta && rankOf(view.ceduta) < r) return keep;
  return r <= threshold(view, level, rnd) ? swap : keep;
}
