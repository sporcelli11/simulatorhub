// Briscola chiamata · in cinque, con l'asta e il compagno segreto. Ricerca: docs/gaming-hub/ricerca/carte-italiane.md §2.
// Fonte: pagat, «Briscola Chiamata» (https://www.pagat.com/aceten/briscola_chiamata.html). La pagina non si apre da
// questo ambiente: le regole sono state rilette l'11/12/2026 dai riassunti della ricerca sul web, che la citano.
//
// CONFERMATO DALLA FONTE
// - 5 giocatori, 40 carte, 8 a testa, niente mazzo. Punti e forza delle carte come nella briscola (120 in tutto).
// - L'asta: parla per primo chi sta dopo il mazziere e si gira nel verso del gioco. Si chiama un valore di carta: più
//   è basso, più la chiamata è alta (asso la più debole, due la più forte). Ognuno passa o chiama un valore più basso
//   dell'ultimo. Chi passa è fuori dall'asta. Si va avanti finché resta uno solo.
// - Chiamato il due, chi vuole superare chiama ancora il due ma promette più punti (più di 61).
// - Chi vince l'asta dice il seme di briscola: la carta chiamata è quella del valore chiamato in quel seme, e chi ce
//   l'ha è il suo compagno, senza dirlo. Si può chiamare una carta che si ha in mano: allora si gioca da soli contro
//   quattro, e gli altri all'inizio non lo sanno.
// - Il chiamante e il compagno devono fare almeno 61 punti (o i punti promessi).
// - Esce per primo chi sta dopo il mazziere. Non c'è obbligo di rispondere al seme.
// - Punti di partita: riuscita, chiamante +2, compagno +1, ognuno degli altri tre −1; fallita, al contrario. Con 71-80
//   punti promessi il chiamante ±4 e gli altri ±2; con 81-90 ±6 e ±3; con 91-100 ±8 e ±4; da 101 ±10 e ±5.
// - Da soli: +4 al chiamante e −1 a ognuno dei quattro (fallita, al contrario); con 71-80, ±8 e ±2.
// - Se una parte fa tutte e otto le prese, i punti di partita raddoppiano.
// NON CONFERMATO, SCELTE DEL MOTORE
// - Da soli oltre gli 80 punti promessi: la fonte dà solo i primi due scaglioni. Qui il chiamante prende quattro
//   volte quello di ognuno degli altri, come nei due scaglioni confermati (±12 e ±3, ±16 e ±4, ±20 e ±5).
// - Passano tutti e cinque: la fonte non lo dice per il gioco di base. Qui lo stesso mazziere ridà le carte (così
//   pagat per la variante «col monte»). La smazzata non conta.
// - Il primo due vale 61 punti promessi; poi si sale di quanto si vuole, fino a 120.
// - Quante smazzate: la ricerca dice «un numero concordato di giri». Opzione `giri`: in un giro ognuno fa il mazziere
//   una volta (5 smazzate). Vince chi ha più punti di partita; a pari punti, pari tra i primi.
// - Tra una smazzata e l'altra il tavolo mostra il conto (fase 'smazzata'); «avanti» dà le carte.
// Posti in ordine di gioco (0, 1, 2…): dal vivo si gira in senso antiorario.
import { deck40, rankOf, suitOf, IT_SUITS } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { cardPoints, trickWinner, puntiPrese } from '../briscola/rules.js';

export const N = 5;
/** I valori nell'ordine dell'asta: dal più debole (asso) al più forte (due). */
export const ASTA = Object.freeze([1, 3, 10, 9, 8, 7, 6, 5, 4, 2]);
export const PUNTI_MINIMI = 61;
const ZERO_SEED = '0'.repeat(32);
const dopo = (seat) => (seat + 1) % N;

/** Lo scaglione dei punti promessi: 1 fino a 70, 2 fino a 80, 3 fino a 90, 4 fino a 100, 5 da 101. */
export const scaglione = (punti) => (punti <= 70 ? 1 : punti <= 80 ? 2 : punti <= 90 ? 3 : punti <= 100 ? 4 : 5);

/**
 * I punti di partita di una smazzata, posto per posto. riuscita: il chiamante (e il compagno) hanno fatto i punti
 * promessi. cappotto: una parte ha fatto tutte le prese. Da soli (socio === chiamante) il chiamante prende quattro
 * volte quello degli altri; in due, il chiamante due volte e il compagno una.
 */
export function puntiPartita({ chiamante, socio, obiettivo, riuscita, cappotto }){
  const k = scaglione(obiettivo) * (cappotto ? 2 : 1), segno = riuscita ? 1 : -1;
  const solo = socio === chiamante;
  return Array.from({ length: N }, (_, seat) => (seat === chiamante ? (solo ? 4 : 2) * k * segno : seat === socio ? k * segno : -k * segno));
}

/** Le chiamate che superano l'ultima: valori più bassi; dopo il due, ancora il due con più punti. */
export function chiamateValide(offerta){
  if (!offerta) return ASTA.map((rank) => ({ type: 'chiama', rank }));
  if (offerta.rank !== 2) return ASTA.slice(ASTA.indexOf(offerta.rank) + 1).map((rank) => ({ type: 'chiama', rank }));
  const out = [];
  for (let p = offerta.punti + 1; p <= 120; p++) out.push({ type: 'chiama', rank: 2, punti: p });
  return out;
}

function nuovaSmazzata(s, rng){
  const mazzo = shuffle(deck40(), rng);
  const primo = dopo(s.dealer);
  const hands = Array.from({ length: N }, () => []);
  for (let r = 0; r < 8; r++) for (let k = 0; k < N; k++) hands[(primo + k) % N].push(mazzo.shift());
  Object.assign(s, { phase: 'asta', hands, turn: primo,
    asta: { dentro: Array(N).fill(true), offerta: null, storia: [] },
    chiamante: null, rank: null, obiettivo: null, briscola: null, chiamata: null, socio: null, rivelato: false,
    trick: [], leader: primo, won: Array.from({ length: N }, () => []), prese: Array(N).fill(0), lastTrick: null, summary: null });
  s.manoNo++;
  s.rng = rng.state();
}

/** Il prossimo ancora in asta dopo seat. */
function prossimoInAsta(s, seat){
  for (let k = 1; k <= N; k++){ const x = (seat + k) % N; if (s.asta.dentro[x]) return x; }
  return null;
}

function finePresa(s){
  const w = s.trick[trickWinner(s.trick, s.briscola)].seat;
  s.won[w].push(...s.trick.map((t) => t.card));
  s.prese[w]++;
  s.lastTrick = { cards: s.trick, winner: w };
  s.trick = [];
  s.leader = w; s.turn = w;
  if (s.hands.every((h) => h.length === 0)) fineSmazzata(s);
}

function fineSmazzata(s){
  const perPosto = puntiPrese(s.won);
  const parte = (seat) => seat === s.chiamante || seat === s.socio;
  const punti = perPosto.reduce((t, p, seat) => t + (parte(seat) ? p : 0), 0);
  const preseParte = s.prese.reduce((t, p, seat) => t + (parte(seat) ? p : 0), 0);
  const riuscita = punti >= s.obiettivo, cappotto = preseParte === 8 || preseParte === 0;
  const partita = puntiPartita({ chiamante: s.chiamante, socio: s.socio, obiettivo: s.obiettivo, riuscita, cappotto });
  partita.forEach((p, seat) => { s.totali[seat] += p; });
  s.dealNo++;
  s.rivelato = true;
  s.summary = { deal: s.dealNo, chiamante: s.chiamante, socio: s.socio, chiamata: s.chiamata, obiettivo: s.obiettivo,
    punti, altri: 120 - punti, perPosto, riuscita, cappotto, partita, totali: s.totali.slice() };
  s.turn = null;
  s.phase = s.dealNo >= s.options.giri * N ? 'over' : 'smazzata';
}

export default {
  id: 'briscola-chiamata',
  name: 'Briscola chiamata',
  players: { allowed: [N] },
  options: {
    giri: { default: 1, values: [1, 2, 3], advanced: false,
      label: 'Quanti giri?', names: { 1: 'Un giro (5 smazzate)', 2: 'Due giri (10 smazzate)', 3: 'Tre giri (15 smazzate)' },
      help: 'In un giro ognuno fa il mazziere una volta. Vince chi alla fine ha più punti.' },
  },

  setup({ options, rng }){
    const s = { n: N, options, dealer: N - 1, dealNo: 0, manoNo: 0, totali: Array(N).fill(0), rng: null };
    nuovaSmazzata(s, rng);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'smazzata') return [{ type: 'avanti' }];
    if (s.turn !== seat) return [];
    if (s.phase === 'asta') return [{ type: 'passo' }, ...chiamateValide(s.asta.offerta)];
    if (s.phase === 'seme') return IT_SUITS.map((suit) => ({ type: 'seme', suit }));
    if (s.phase === 'play') return s.hands[seat].map((card) => ({ type: 'gioca', card }));
    return [];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.');
    if (state.phase === 'smazzata'){
      if (action?.type !== 'avanti') throw new RuleError('La smazzata è finita: ora si danno le carte.');
      const s = structuredClone(state);
      s.dealer = dopo(s.dealer);
      nuovaSmazzata(s, createRng(ZERO_SEED, s.rng));
      return s;
    }
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    const s = structuredClone(state);
    if (s.phase === 'asta'){
      const a = s.asta;
      if (action?.type === 'passo'){
        a.dentro[seat] = false;
        a.storia.push({ seat, passo: true });
      } else if (action?.type === 'chiama'){
        const ok = chiamateValide(a.offerta).some((x) => x.rank === action.rank && (x.punti ?? null) === (action.punti ?? null));
        if (!ok) throw new RuleError(a.offerta?.rank === 2 ? 'Dopo il due si chiama ancora il due, con più punti.' : 'Devi chiamare una carta più bassa dell’ultima, o passare.');
        a.offerta = { seat, rank: action.rank, punti: action.rank === 2 ? (action.punti ?? PUNTI_MINIMI) : PUNTI_MINIMI };
        a.storia.push({ seat, rank: a.offerta.rank, punti: a.offerta.punti });
      } else throw new RuleError('Nell’asta puoi chiamare una carta o passare.');
      const rimasti = a.dentro.filter(Boolean).length;
      if (rimasti === 0){
        // passano tutti: lo stesso mazziere ridà le carte, la smazzata non conta
        nuovaSmazzata(s, createRng(ZERO_SEED, s.rng));
        return s;
      }
      if (rimasti === 1 && a.offerta){
        s.chiamante = a.offerta.seat; s.rank = a.offerta.rank; s.obiettivo = a.offerta.punti;
        s.phase = 'seme'; s.turn = s.chiamante;
        return s;
      }
      s.turn = prossimoInAsta(s, seat);
      return s;
    }
    if (s.phase === 'seme'){
      if (action?.type !== 'seme' || !IT_SUITS.includes(action.suit)) throw new RuleError('Scegli il seme di briscola.');
      s.briscola = action.suit;
      s.chiamata = `${action.suit}${s.rank}`;
      s.socio = s.hands.findIndex((h) => h.includes(s.chiamata));
      s.phase = 'play'; s.turn = s.leader;
      return s;
    }
    if (action?.type !== 'gioca' || !s.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    s.trick.push({ seat, card: action.card });
    if (action.card === s.chiamata) s.rivelato = true;
    if (s.trick.length === N) finePresa(s);
    else s.turn = dopo(seat);
    return s;
  },

  /**
   * seat null = tavolo comune (TV). Tutti vedono: l'asta, il chiamante, la carta chiamata, la briscola, le carte in
   * tavola, quante carte ha preso ognuno. Il compagno (socio) si vede solo da quando la carta chiamata è stata giocata
   * (rivelato) o a smazzata finita; prima lo sa solo chi ha la carta in mano, dalla sua mano. I punti si contano alla
   * fine. played: le carte delle prese chiuse, ordinate per nome. Mai le mani degli altri. mano: quante volte si sono
   * date le carte dall'inizio della partita, comprese quelle ridate perché tutti hanno passato (manoNo): se cresce e la
   * smazzata (deal) no, si sono ridate le carte.
   */
  view(s, seat){
    const fine = s.phase === 'smazzata' || s.phase === 'over';
    const v = {
      phase: s.phase, turn: s.turn, leader: s.leader, dealer: s.dealer, seats: N,
      deal: s.dealNo + (fine ? 0 : 1), mano: s.manoNo, smazzate: s.options.giri * N, totali: s.totali,
      asta: { dentro: s.asta.dentro, offerta: s.asta.offerta, storia: s.asta.storia },
      chiamante: s.chiamante, rank: s.rank, obiettivo: s.obiettivo, briscola: s.briscola, chiamata: s.chiamata,
      rivelato: s.rivelato, socio: s.rivelato ? s.socio : null,
      trick: s.trick, lastTrick: s.lastTrick, played: s.won.flat().sort(),
      handCounts: s.hands.map((h) => h.length), wonCounts: s.won.map((w) => w.length), prese: s.prese,
    };
    if (fine){ v.summary = s.summary; v.won = s.won; }
    if (seat != null){ v.seat = seat; v.hand = s.hands[seat]; }
    return v;
  },

  /** points: i punti di partita di ognuno (possono essere sotto zero). Vince chi ne ha di più; a pari punti, pari. */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const top = Math.max(...s.totali);
    const winners = s.totali.flatMap((x, i) => (x === top ? [i] : []));
    return { over: true, turn: null, result: { points: s.totali.slice(), winners, draw: winners.length > 1, deals: s.dealNo } };
  },
};
