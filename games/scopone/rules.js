// Scopone · regole tradizionali: quattro giocatori in due coppie fisse, i compagni di fronte (posti 0+2 contro 1+3).
// Fonti rilette il 04/12/2026:
//   - pagat.com, «Scopone»: https://www.pagat.com/fishing/scopone.html
//   - Wikipedia it, «Scopone» (la voce «Scopone scientifico» rimanda qui): https://it.wikipedia.org/wiki/Scopone
//   - Regole del Chitarrella (ed. 1937) su pagat: https://www.pagat.com/it/fishing/chita.html (regole 6, 8, 9, 11, 12,
//     15, 20, 23, 24)
//   - docs/gaming-hub/ricerca/carte-italiane.md, scheda 20 (e scheda 19 per la scopa)
// Il gioco è la scopa (games/scopa/rules.js, da cui si importano prese, primiera e punti di mazzo), ma tutte le carte
// si danno all'inizio della smazzata e non si pesca più: conta la memoria.
//
// DISTRIBUZIONE (variante `carte`): 10 carte a testa e tavola vuota, oppure 9 a testa e 4 scoperte in tavola.
// - NOMI DISCORDI: pagat chiama «Scopone» la forma 9+4 e «scientifico» quella a 10; Wikipedia chiama «scientifico» la
//   9+4 e «a 10 carte» l'altra. Qui non si usa il nome: la variante dice quante carte (scelta della scheda 20).
//   Predefinita la forma a 10 (scheda del catalogo: «tutte le carte in mano dall'inizio»).
// - Con 9 carte: 3 a testa, 2 in tavola, 3 a testa, 2 in tavola, 3 a testa (pagat; Chitarrella 8 ammette anche altri
//   pacchetti). Con 10 la fonte non dice i pacchetti: se ne danno 5 e 5 (con il mazzo mescolato è indifferente).
// - Tre o quattro re tra le 4 carte in tavola: si ridanno le carte, stesso mazziere (pagat; Chitarrella 9; Wikipedia).
//   È una variante disattivabile (`treRe`), come nella scopa; con 10 carte non c'è tavola e non si applica.
// GIOCO: comincia chi sta alla destra del mazziere (Chitarrella 6, pagat), senso antiorario; i posti sono numerati in
//   ordine di gioco e il mazziere gira a ogni smazzata (pagat). Prese come la scopa: carta uguale, altrimenti somma; se
//   c'è la carta uguale si prende quella e non la somma (Chitarrella 11, pagat); la PRESA È OBBLIGATORIA per la carta
//   giocata («Una volta calata la carta, non si può rinunciare alla presa», Chitarrella 11; pagat), resta libera la
//   scelta della carta. Con l'ultima carta della smazzata non si fa scopa (Chitarrella 15: è sempre la carta del
//   mazziere). Le carte rimaste vanno a chi ha preso per ultimo (Chitarrella 12).
// PUNTI DI SMAZZATA: carte, denari, settebello, primiera (1 ciascuno) e 1 per scopa (Chitarrella 23). Wikipedia e il
//   Chitarrella scrivono «almeno 21 carte» e «almeno 6 denari», pagat «la maggioranza»: in due coppie è la stessa cosa
//   (20 pari e 5 pari: nessuno). Primiera: serve un seme per tipo, a pari valore nessuno (Chitarrella 20).
// FINE PARTITA (variante `punti`: 11, 16, 21): vince la coppia che a fine smazzata ha raggiunto il punteggio e ne ha più
//   dell'altra; se sono pari si gioca un'altra smazzata (pagat; Chitarrella 24: «se entrambe le coppie arrivano
//   contemporaneamente agli 11, si continua il gioco, finché si verifica un disavanzo»). 11 è il valore delle fonti;
//   pagat cita 21 come soglia più alta; 16 come nella scopa.
// VARIANTI DOCUMENTATE (spente di base):
//   - `reBello`: il re di denari vale un punto, come il settebello (pagat; Wikipedia).
//   - `napola`: chi ha preso asso, due e tre di denari segna tanti punti quanto è lunga la scala di denari che parte
//     dall'asso (1-2-3 = 3, 1-2-3-4-5 = 5; senza il tre niente) (pagat; Wikipedia, stessi esempi).
//   - `napoleone`: la coppia che prende tutti e dieci i denari vince la partita (pagat). Si applica a fine smazzata.
//   - `primiera` (varianti-regionali.md §2.3 e §4): le figure nella primiera «Tutte 10» (predefinita: pagat Scopone e
//     Scopa, Wikipedia «Primiera» e «Scopa») oppure «Re 10, cavallo 9, fante 8». pagat: «Gianni Millone reports that
//     in southern Italy it is common to use the values king = 10, horse (queen) = 9, jack = 8 when comparing primes…
//     It rarely makes a real difference». La tabella e il conto stanno nella Scopa (PRIMIERA_FIGURE, valoriPrimiera).
// SCELTA DEL TAVOLO: le prese restano coperte (scheda 20: «la memoria è il gioco»): durante la smazzata la vista non dà
//   il numero di carte prese, solo le scope (la carta della scopa si mette di traverso nel mazzetto: si vede).
// NON REALIZZATE (documentate solo in parte o giochi a sé): «somma undici» e «tavola messa» (Wikipedia, facoltative);
//   primo di mano che scopre le carte e l'avversario ne sceglie una (Wikipedia); gradi di vittoria (Chitarrella 25);
//   punto di scopa all'ultima carta del mazziere nella forma a 10 («secondo alcuni», pagat); asso piglia tutto / scopa
//   d'assi (una variante della scopa per Wikipedia e pagat, che le danno anche una voce a parte); variante a cinque
//   (Wikipedia).
import { deck40, rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { captures, scoreDeal, contoPrese, RE_BELLO, napolaOf, OPZIONE_RE_BELLO, OPZIONE_NAPOLA, PAUSA_PRESA, PAUSA_SCOPA } from '../scopa/rules.js';

export { RE_BELLO, napolaOf };
const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
export const teamOf = (seat) => seat % 2;
const sameCards = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]);
const isCoin = (c) => suitOf(c) === 'D';

/** Il conto in chiaro a fine smazzata: quello della scopa, che mette già re bello e napola fra le carte che fanno punto. */
const contoScopone = (s) => contoPrese(s.won, s.summary);

/** Punti di una smazzata: quelli della scopa (carte, denari, settebello, primiera con la tabella scelta, scope, re
 *  bello e napola se valgono) più il napoleone. */
export function scoreScopone({ won, sweeps }, options = {}){
  const base = scoreDeal({ won, sweeps }, options);
  const nap = options.napoleone ? won.findIndex((w) => w.filter(isCoin).length === 10) : -1;
  return { ...base, napoleone: nap < 0 ? null : nap };
}

/** Distribuzione da un mazzo già mescolato: comincia chi segue il mazziere. */
export function distribute(deck, dealer, perHead){
  const d = deck.slice(), hands = [[], [], [], []], table = [];
  const first = (dealer + 1) % 4;
  const toAll = (k) => { for (let p = 0; p < 4; p++) hands[(first + p) % 4].push(...d.splice(0, k)); };
  if (perHead === 9){ toAll(3); table.push(...d.splice(0, 2)); toAll(3); table.push(...d.splice(0, 2)); toAll(3); }
  else { toAll(5); toAll(5); }
  return { hands, table };
}

/** Nuova smazzata: mescola con il generatore dato e ne salva lo stato per la smazzata successiva. */
function newDeal(s, rng){
  let dealt;
  do dealt = distribute(shuffle(deck40(), rng), s.dealer, s.options.carte);
  while (s.options.carte === 9 && s.options.treRe && dealt.table.filter((c) => rankOf(c) === 10).length >= 3);
  s.hands = dealt.hands; s.table = dealt.table;
  s.won = [[], []]; s.sweeps = [0, 0];
  s.lastTaker = null; s.last = null; s.summary = null;
  s.phase = 'play'; s.turn = (s.dealer + 1) % 4;
  s.dealNo++;
  s.rng = rng.state();
}

function finishDeal(s){
  let rest = null;
  if (s.table.length && s.lastTaker != null){
    rest = { seat: s.lastTaker, cards: s.table };
    s.won[teamOf(s.lastTaker)].push(...s.table);
    s.table = [];
  }
  const sum = scoreScopone({ won: s.won, sweeps: s.sweeps }, s.options);
  s.scores = s.scores.map((p, i) => p + sum.points[i]);
  s.summary = { ...sum, rest, deal: s.dealNo };
  s.turn = null;
  if (sum.napoleone != null){ s.winner = sum.napoleone; s.phase = 'over'; return; }
  const top = Math.max(...s.scores);
  const first = s.scores.flatMap((p, i) => (p === top ? [i] : []));
  if (top >= s.options.punti && first.length === 1){ s.winner = first[0]; s.phase = 'over'; }
  else s.phase = 'smazzata';
}

function legalMoves(s, seat){
  if (s.phase === 'smazzata') return [{ type: 'avanti' }];
  if (s.phase !== 'play' || s.turn !== seat) return [];
  return s.hands[seat].flatMap((card) => {
    const caps = captures(card, s.table);
    return caps.length ? caps.map((take) => ({ type: 'gioca', card, take })) : [{ type: 'gioca', card, take: [] }];
  });
}

export default {
  id: 'scopone',
  name: 'Scopone',
  players: { allowed: [4] },
  options: {
    // Di base 10 (decisione dell'utente aperta: 00-direzione-creativa.md §11.2, punto 1); il nome lo scrive per intero.
    carte: { default: 10, values: [10, 9], advanced: false,
      label: 'Come si danno le carte?',
      names: { 10: '10 a testa, tavola vuota (scopone scientifico)', 9: '9 a testa e 4 in tavola' },
      help: 'Con 10 carte chi gioca per primo non può prendere niente. Con 9 si comincia con 4 carte in tavola.' },
    punti: { default: 11, values: [11, 16, 21], advanced: false,
      label: 'Si gioca fino a', names: { 11: '11 punti', 16: '16 punti', 21: '21 punti' },
      help: 'Con più punti si gioca più a lungo.' },
    // re bello e napola: le stesse opzioni della Scopa (games/scopa/rules.js), dove sta anche il conto
    reBello: OPZIONE_RE_BELLO,
    napola: OPZIONE_NAPOLA,
    napoleone: { default: false, values: [false, true], advanced: true,
      label: 'Vale il napoleone?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì» la coppia che prende tutti e dieci i denari vince la partita (si conta a fine smazzata).' },
    primiera: { default: 'dieci', values: ['dieci', 'scalate'], advanced: true,
      label: 'Le figure nella primiera', names: { dieci: 'Tutte 10', scalate: 'Re 10, cavallo 9, fante 8' },
      help: 'Cambia qualcosa solo se in un seme hai preso soltanto figure.' },
    treRe: { default: true, values: [true, false], advanced: true, when: { options: { carte: 9 } },
      label: 'Che cosa si fa se in tavola ci sono tre o quattro re?', names: { true: 'Si ridanno le carte', false: 'Si gioca lo stesso' },
      help: 'Vale solo con 9 carte a testa, quando ci sono carte in tavola: con tre o quattro re si rimescola e si ridanno le carte.' },
  },

  setup({ seats, options, rng }){
    if (seats !== 4) throw new RuleError('Allo Scopone si gioca in 4.', 'giocatori');
    const s = { n: 4, options, phase: 'play', dealer: 3, turn: 0, dealNo: 0, moveNo: 0,
      hands: [], table: [], won: [], sweeps: [], lastTaker: null, last: null,
      scores: [0, 0], summary: null, winner: null, rng: null };
    newDeal(s, rng);
    return s;
  },

  legal: legalMoves,

  apply(state, seat, action){
    if (state.phase === 'smazzata'){
      if (action?.type !== 'avanti') throw new RuleError('La mano è finita: ora si danno le carte.');
      const s = structuredClone(state);
      s.dealer = (s.dealer + 1) % 4;
      newDeal(s, createRng(ZERO_SEED, s.rng));
      return s;
    }
    if (state.phase !== 'play' || state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type !== 'gioca' || !state.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    const caps = captures(action.card, state.table);
    const take = Array.isArray(action.take) ? action.take : null;
    if (!take || (caps.length ? !caps.some((c) => sameCards(c, take)) : take.length > 0)) throw new RuleError('Con questa carta non puoi prendere così.');
    const s = structuredClone(state);
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    const lastCard = s.hands.every((h) => h.length === 0);
    let sweep = false;
    if (take.length){
      s.table = s.table.filter((c) => !take.includes(c));
      s.won[teamOf(seat)].push(action.card, ...take);
      s.lastTaker = seat;
      sweep = s.table.length === 0 && !lastCard;        // con l'ultima carta della smazzata non si fa scopa
      if (sweep) s.sweeps[teamOf(seat)]++;
    } else s.table.push(action.card);
    s.moveNo++;
    s.last = { seat, card: action.card, take: take.slice(), sweep, n: s.moveNo };
    if (lastCard) finishDeal(s);
    else s.turn = (seat + 1) % 4;
    return s;
  },

  /**
   * seat null = tavolo comune (TV). Mai le mani degli altri, i mazzetti (né quante carte contengono) o il generatore.
   * A fine smazzata i mazzetti si contano in chiaro (conto): re bello e napola fra le carte che fanno punto.
   */
  view(s, seat){
    const o = s.options;
    const v = {
      phase: s.phase, turn: s.turn, dealer: s.dealer, seats: 4, deal: s.dealNo,
      table: s.table, handCounts: s.hands.map((h) => h.length),
      sweeps: s.sweeps, scores: s.scores, target: o.punti,
      rules: { carte: o.carte, reBello: o.reBello, napola: o.napola, napoleone: o.napoleone, primiera: o.primiera },
      teams: [0, 1, 0, 1],
      last: s.last, summary: s.phase === 'play' ? null : s.summary,
      conto: s.phase === 'play' || !s.summary ? null : contoScopone(s),
    };
    if (seat != null){ v.seat = seat; v.hand = s.hands[seat]; }
    return v;
  },

  /** Il computer non gioca sopra la presa appena fatta (studio «Dove e contro chi», P2): i ms dei fotogrammi di ui.js. */
  pausa(s){
    return s.phase === 'play' && s.last?.take?.length ? (s.last.sweep ? PAUSA_SCOPA : PAUSA_PRESA) : 0;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'play' ? s.turn : null };
    return { over: true, turn: null, result: { points: s.scores, winners: [s.winner], draw: false, deals: s.dealNo, napoleone: s.summary?.napoleone != null } };
  },
};
