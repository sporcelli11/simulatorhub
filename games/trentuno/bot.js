// Trentuno · giocatore del computer. Vede soltanto la propria vista: le sue carte, la carta in cima al pozzo, le vite,
// chi ha bussato. Non conosce le carte degli altri né il mazzo.
// - Pesca: prende dal pozzo se la carta alza il suo punteggio («bravo»: di almeno 2 punti, o se arriva a 31; «facile»
//   solo a volte), altrimenti dal mazzo.
// - Bussa quando il punteggio passa una soglia: «normale» 24, «bravo» 25 in pochi e 23 in tanti (in tanti il più basso
//   è più basso), «facile» una soglia a caso tra 19 e 26. Nell'ultimo giro degli altri non c'è niente da decidere.
// - Scarta la carta che lascia il punteggio più alto; a pari, tiene la carta che vale di più.
// - Mazzo finito: prende lo scarto se serve, altrimenti bussa (se può) o mette le carte in tavola.
import { punteggio, valore } from './rules.js';

const find = (legal, type, da) => legal.find((a) => a.type === type && (da == null || a.da === da));

/** Il punteggio migliore che si ottiene prendendo `card` e scartando una delle proprie. */
function conPozzo(mano, card){
  return Math.max(...mano.map((via) => punteggio([...mano.filter((c) => c !== via), card])));
}

function soglia(view, level, rnd){
  if (level === 'facile') return 19 + Math.floor(rnd() * 8);
  if (level === 'bravo') return view.lives.filter((l) => l > 0).length >= 5 ? 23 : 25;
  return 24;
}

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  const mano = view.mano || [];
  const scarti = legal.filter((a) => a.type === 'scarta');
  if (scarti.length){
    if (level === 'facile' && rnd() < 0.25) return scarti[Math.floor(rnd() * scarti.length)];
    const voto = (a) => punteggio(mano.filter((c) => c !== a.card)) * 100 - valore(a.card);
    return scarti.reduce((best, a) => (voto(a) > voto(best) ? a : best), scarti[0]);
  }
  const ora = punteggio(mano);
  const mazzo = find(legal, 'pesca', 'mazzo'), pozzo = find(legal, 'pesca', 'pozzo'), bussa = find(legal, 'bussa'), basta = find(legal, 'basta');
  const meglio = pozzo && view.pozzo ? conPozzo(mano, view.pozzo) : 0;
  if (pozzo && meglio === 31) return pozzo;
  if (bussa && ora >= soglia(view, level, rnd)) return bussa;
  const guadagno = meglio - ora;
  if (pozzo && guadagno >= (level === 'bravo' ? 2 : 1) && !(level === 'facile' && rnd() < 0.4)) return pozzo;
  if (mazzo) return mazzo;
  // mazzo finito
  if (pozzo && guadagno > 0) return pozzo;
  if (bussa && ora >= 17) return bussa;
  return basta || pozzo || legal[0];
}
