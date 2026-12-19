// Briscola chiamata · il computer. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// Nell'asta guarda il suo seme migliore (quante carte e quanti punti): con poco passa, con di più scende fino a un
// valore che dipende da quanto è forte, e preferisce chiamare una carta che non ha (così ha un compagno): se restano
// solo carte che ha, passa invece di restare da solo, salvo con una mano fortissima. Sceglie come briscola il suo seme
// migliore. Nel gioco usa le regole pratiche della briscola: non spreca carichi e briscole, prende quando in tavola
// c'è abbastanza, carica chi sa essere dalla sua parte quando gioca per ultimo, non regala un carico agli avversari se
// può prendere con una briscola piccola.
// Chi sta con chi: il chiamante conosce il compagno solo quando la carta chiamata è uscita; chi ha la carta chiamata
// sa di stare con il chiamante; gli altri stanno contro il chiamante e, finché il compagno non si vede, trattano da
// amici tutti quelli che non sono il chiamante.
// «facile» una volta su due gioca a caso e nell'asta si ferma prima; «bravo» nell'asta si spinge un valore più in là.
import { rankOf, suitOf, IT_SUITS } from '../../packages/engine/src/cards.js';
import { cardPoints, trickWinner } from '../briscola/rules.js';
import { ASTA } from './rules.js';

const STRENGTH = [0, 10, 1, 9, 2, 3, 4, 5, 6, 7, 8];
const costo = (card, bs) => cardPoints(card) * 2 + (suitOf(card) === bs ? 12 : 0) + STRENGTH[rankOf(card)] * 0.2;
const menoCara = (list, bs) => list.slice().sort((a, b) => costo(a, bs) - costo(b, bs))[0];

/** Il seme migliore della mano: tante carte, e forti. → { suit, forza } */
export function semeMigliore(hand){
  let best = null;
  for (const suit of IT_SUITS){
    const mie = hand.filter((c) => suitOf(c) === suit);
    const forza = mie.length * 3 + mie.reduce((t, c) => t + cardPoints(c), 0) / 4 + (mie.some((c) => rankOf(c) === 1) ? 2 : 0) + (mie.some((c) => rankOf(c) === 3) ? 1 : 0);
    if (!best || forza > best.forza) best = { suit, forza, carte: mie };
  }
  return best;
}

/** Fino a che punto dell'ordine dell'asta (indice in ASTA) si spinge con questa mano; -1: passa. */
function limiteAsta(hand, level){
  const { forza } = semeMigliore(hand);
  const fuori = hand.reduce((t, c) => t + cardPoints(c), 0);
  const x = forza + fuori / 12 + (level === 'bravo' ? 1 : level === 'facile' ? -2 : 0);
  if (x < 14) return -1;
  if (x < 17) return 2;      // fino al re
  if (x < 20) return 4;      // fino al fante
  if (x < 23) return 6;      // fino al sei
  return 9;                  // fino al due
}

function asta(view, legal, level){
  const passo = legal.find((a) => a.type === 'passo');
  const lim = limiteAsta(view.hand, level);
  const { suit } = semeMigliore(view.hand);
  // hanno passato tutti gli altri e nessuno ha chiamato: chiamo io la carta più debole, così la smazzata si gioca
  const ultimoRimasto = !view.asta.offerta && view.asta.dentro.filter(Boolean).length === 1;
  const chiamate = legal.filter((a) => a.type === 'chiama' && a.punti == null && ASTA.indexOf(a.rank) <= Math.max(lim, ultimoRimasto ? 1 : -1));
  if (!chiamate.length){
    // sul due si sale di un punto solo con una mano fortissima, e mai oltre 65
    const piu = legal.find((a) => a.type === 'chiama' && a.punti != null);
    if (piu && lim >= 9 && level !== 'facile' && piu.punti <= 65 && semeMigliore(view.hand).forza >= 24) return piu;
    return passo;
  }
  // la chiamata più debole che basta, su una carta che non ho nel mio seme
  const senza = chiamate.filter((a) => !view.hand.includes(`${suit}${a.rank}`));
  if (senza.length) return senza[0];
  // le sole chiamate che restano sono carte che ho io: si resterebbe da soli contro quattro. Lo fa solo chi ha una
  // mano fortissima, o chi è rimasto l'ultimo e altrimenti si ridà (audit del 18/12/2026)
  if (ultimoRimasto || semeMigliore(view.hand).forza >= 24) return chiamate[0];
  return passo;
}

function gioca(view, cards){
  const bs = view.briscola, trick = view.trick, io = view.seat;
  const hoChiamata = view.hand.includes(view.chiamata);
  // dalla mia parte: io chiamante → il compagno se si è visto; io compagno → il chiamante; io contro → chi non è
  // il chiamante né (se si è visto) il compagno
  const amico = (seat) => {
    if (seat === io) return true;
    if (io === view.chiamante) return view.rivelato && seat === view.socio;
    if (hoChiamata || (view.rivelato && view.socio === io)) return seat === view.chiamante;
    return seat !== view.chiamante && !(view.rivelato && seat === view.socio);
  };
  if (!trick.length){
    const lisce = cards.filter((c) => suitOf(c) !== bs && cardPoints(c) < 10);
    return menoCara(lisce.length ? lisce : cards, bs);
  }
  const inTavola = trick.reduce((t, x) => t + cardPoints(x.card), 0);
  const prende = trick[trickWinner(trick, bs)].seat;
  const ultimo = trick.length === view.seats - 1;
  const vinco = cards.filter((c) => trickWinner([...trick, { seat: io, card: c }], bs) === trick.length);
  if (amico(prende)){
    if (ultimo){ const carico = cards.filter((c) => suitOf(c) !== bs && c !== view.chiamata).sort((a, b) => cardPoints(b) - cardPoints(a))[0]; if (carico && cardPoints(carico) > 0) return carico; }
    return menoCara(cards, bs);
  }
  if (vinco.length){
    const senza = vinco.filter((c) => suitOf(c) !== bs);
    if (senza.length){
      const meglio = ultimo ? senza.sort((a, b) => cardPoints(b) - cardPoints(a))[0] : senza.sort((a, b) => STRENGTH[rankOf(b)] - STRENGTH[rankOf(a)])[0];
      if (ultimo || inTavola > 0 || cardPoints(meglio) < 10) return meglio;
    }
    if (inTavola >= (ultimo ? 4 : 10)) return menoCara(vinco, bs);
  }
  // se le sole carte che non prendono sono carichi, il carico non si regala: si prende con la carta che costa meno
  const perdo = cards.filter((c) => !vinco.includes(c));
  const scarto = menoCara(perdo.length ? perdo : cards, bs);
  if (vinco.length && cardPoints(scarto) >= 10){ const presa = menoCara(vinco, bs); if (costo(presa, bs) < costo(scarto, bs)) return presa; }
  return scarto;
}

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  if (view.phase === 'asta') return asta(view, legal, level) || legal[0];
  if (view.phase === 'seme') return legal.find((a) => a.suit === semeMigliore(view.hand).suit) || legal[0];
  if (level === 'facile' && rnd() < 0.5) return legal[Math.floor(rnd() * legal.length)];
  const card = gioca(view, legal.map((a) => a.card));
  return legal.find((a) => a.card === card) || legal[0];
}
