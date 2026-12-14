// Traversone · avversario del computer. Vede soltanto la propria vista e le mosse valide: non può barare.
// Il gioco è a non prendere: si cerca di non vincere le prese con punti dentro e di liberarsi delle carte alte e
// delle carte che valgono (prima di tutto l'asso di bastoni, quando vale 11) dandole a chi prende.
// - Chi esce gioca la carta più bassa che ha (nell'ordine del tressette), mai l'asso di bastoni se può evitarlo.
// - Chi risponde al seme gioca la carta più alta che resta sotto quella che prende (così non prende e si libera di una
//   carta alta); se deve prendere per forza, si libera della più alta del seme, ma non mette l'asso di bastoni.
// - Chi non ha il seme scarta la carta peggiore da tenere: l'asso di bastoni, poi gli altri assi, poi tre e due.
// - La sola: toglie i 21 punti dal proprio punteggio, a meno che darli agli altri faccia uscire qualcuno.
import { rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { STRENGTH } from '../tressette/rules.js';
import { terziDi, ASSO_BASTONI } from './rules.js';

const forza = (c) => STRENGTH[rankOf(c)];

/** Quanto costa giocare card adesso (meno è meglio). */
function costo(view, card){
  const asso = view.rules?.asso || 'undici';
  const pesa = (c) => terziDi(c, asso);
  const trick = view.trick || [];
  const vivi = (view.attivi || []).filter(Boolean).length || view.seats;
  if (!trick.length){
    // si esce basso; le carte che valgono e l'asso di bastoni si tengono per scartarle
    return forza(card) * 2 + pesa(card) * 3;
  }
  const lead = suitOf(trick[0].card);
  const migliore = Math.max(...trick.filter((x) => suitOf(x.card) === lead).map((x) => forza(x.card)));
  const dentro = trick.reduce((t, x) => t + pesa(x.card), 0);
  const ultimo = trick.length === vivi - 1;
  if (suitOf(card) !== lead){
    // non ho il seme: scarto ciò che vale o che è alto, va a chi prende
    return -(pesa(card) * 4 + forza(card));
  }
  if (forza(card) < migliore) return -forza(card);          // non prendo: la più alta che resta sotto
  // prendo (almeno per ora): costa quello che c'è dentro e quello che metto io; chi è ultimo prende di sicuro
  return 40 + (dentro + pesa(card)) * (ultimo ? 3 : 2) - forza(card);
}

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1 || legal[0].type === 'avanti') return legal[0];
  if (legal[0].type === 'sola'){
    const io = view.seat, lim = view.limite, T = view.rules?.totale ?? 21;
    const fuori = (view.attivi || []).some((a, i) => a && i !== io && view.totali[i] + T >= lim);
    return legal.find((a) => a.scelta === (fuori ? 'dai' : 'togli')) || legal[0];
  }
  if (level === 'facile' && rnd() < 0.4) return legal[Math.floor(rnd() * legal.length)];
  let best = legal[0], top = Infinity;
  for (const a of legal){
    let c = costo(view, a.card);
    if (a.card === ASSO_BASTONI && (view.trick || []).length === 0) c += 50;     // l'asso di bastoni non si gioca d'uscita
    if (level === 'normale') c += rnd() * 1.5;
    if (c < top){ top = c; best = a; }
  }
  return best;
}
