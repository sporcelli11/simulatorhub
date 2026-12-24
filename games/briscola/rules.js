// Briscola · regole tradizionali (2 giocatori, 3 giocatori, 4 in coppia). Fonti: docs/gaming-hub/ricerca/carte-italiane.md.
// 40 carte; tre a testa e una scoperta sul tavolo che indica la briscola; non c'è obbligo di rispondere al seme;
// prende la briscola più alta, altrimenti la carta più alta del seme d'uscita; chi prende pesca per primo e gioca
// per primo; l'ultima carta pescata è la briscola scoperta. Punti: asso 11, tre 10, re 4, cavallo 3, fante 2
// (120 in tutto): in 2 e in 4 vince la smazzata chi supera 60 e 60 pari è patta; in 3 vince chi ha più punti.
// Posti in ordine di gioco (0, 1, 2…): nel gioco dal vivo si gira in senso antiorario. In quattro i compagni sono
// 0+2 e 1+3. In tre si toglie un due (variante: quale) e ognuno gioca per sé.
//
// QUANTE SMAZZATE (`partita`, docs/gaming-hub/ricerca/varianti-regionali.md §2.1 e §4, decisione dell'utente G13):
// - pagat, «usually Briscola is played to the best of three or five games» (https://www.pagat.com/aceten/briscola.html);
//   Briscola Più, «Le partite di Briscola si giocano al meglio di 3 o 5 smazzate.»; Wikipedia, «Nella zona della
//   Romagna forlivese e ravennate il giocatore o la coppia che totalizza 3 (o 5) partite…» (chi ne vince 3 = al
//   meglio di 5) e «Tale competizione può essere costituita da una singola partita o da una serie di partite».
// - Valori: una smazzata · al meglio di 3 (predefinita, scelta dell'utente del 06/12) · al meglio di 5. Vince la
//   partita chi vince per primo 1, 2 o 3 smazzate.
// - 60 pari (in 2 e in 4) non dà la smazzata a nessuno e si gioca la successiva; con una smazzata sola resta patta,
//   come nella regola di base.
// - Tra una smazzata e l'altra le prese si contano in chiaro (fase 'smazzata'); la mossa di servizio «avanti» dà le
//   carte. Il mazziere passa al posto dopo e comincia chi lo segue (come nella Scopa: le fonti della briscola non
//   dicono chi dà le carte nella smazzata dopo, è una scelta del motore).
// PRIMI PARI IN TRE (`primiPari`, solo in 3; decisione dell'utente G13, docs/gaming-hub/ricerca/dubbi-regole.md):
// - «Si gioca un'altra smazzata» (predefinita): catsatcards, «a replacement hand should be played out amongst all
//   three players to determine the winner»; denexa, «in the event of a tie, the winner of a tie-breaker hand wins the
//   game». La smazzata finita con i primi pari non va a nessuno e se ne gioca un'altra, tra tutti e tre.
// - «Pari tra i primi»: nessuna fonte, scelta di prodotto (era la regola del motore fino al 06/12). La smazzata va a
//   ognuno dei primi; se così due o tre arrivano insieme alle smazzate che servono, la partita è pari tra loro
//   (winners con tutti i primi, draw vero, come Burraco, Mercante e Cucù).
import { deck40, rankOf, suitOf, perSeme } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const POINTS = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
const STRENGTH = [0, 10, 1, 9, 2, 3, 4, 5, 6, 7, 8];   // forza di presa per valore: asso, tre, re, cavallo, fante, 7…2
export const cardPoints = (card) => POINTS[rankOf(card)] || 0;
export const teamOf = (state, seat) => (state.n === 4 ? seat % 2 : seat);
const teams = (n) => (n === 4 ? 2 : n);
const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
/** I punti di ogni parte nelle prese di una smazzata. */
export const puntiPrese = (won) => won.map((w) => w.reduce((t, c) => t + cardPoints(c), 0));
/** Quante smazzate servono per vincere la partita: 1, 2 o 3. */
export const smazzateDaVincere = (partita) => Math.floor((partita ?? 1) / 2) + 1;

/**
 * Chi vince una smazzata, dai punti di ogni parte: chi ne ha di più (in 2 e in 4 vuol dire più di 60). Se i primi sono
 * pari nessuno (60 a 60; in 3 con «Si gioca un'altra smazzata»), tranne in 3 con primiPari «pari»: allora tutti i primi.
 */
export function vinceSmazzata(points, n, primiPari){
  const top = Math.max(...points);
  const first = points.flatMap((p, i) => (p === top ? [i] : []));
  if (first.length === 1) return first;
  return n === 3 && primiPari === 'pari' ? first : [];
}

/**
 * Il conto in chiaro a fine partita (01-voce-degli-utenti.md §6.1, voce 7: come al tavolo, a fine smazzata le prese si
 * contano a carte scoperte): per ogni parte le carte prese divise per seme (dalla più forte), quelle che valgono punti
 * (fanno) e i punti (n); totale: la somma, 120. L'interfaccia lo disegna e non conta niente.
 */
export function contoPrese(won){
  const parti = won.map((w) => ({ semi: perSeme(w, (r) => STRENGTH[r]), fanno: w.filter((c) => cardPoints(c) > 0).sort(), n: w.reduce((t, c) => t + cardPoints(c), 0) }));
  return { unita: 'punti', totale: parti.reduce((t, p) => t + p.n, 0), parti };
}

/** Chi prende la mano: indice dentro trick (carte in ordine di gioco). */
export function trickWinner(trick, briscolaSuit){
  let best = 0;
  for (let i = 1; i < trick.length; i++){
    const a = trick[best].card, b = trick[i].card;
    const sa = suitOf(a), sb = suitOf(b);
    if (sb === sa){ if (STRENGTH[rankOf(b)] > STRENGTH[rankOf(a)]) best = i; }
    else if (sb === briscolaSuit) best = i;
  }
  return best;
}

function finishTrick(s){
  const w = s.trick[trickWinner(s.trick, suitOf(s.briscola))].seat;
  s.won[teamOf(s, w)].push(...s.trick.map((t) => t.card));
  s.lastTrick = { cards: s.trick, winner: w };
  s.trick = [];
  // si pesca una carta a testa cominciando da chi ha preso; l'ultima del mazzo è la briscola scoperta
  if (s.stock.length) for (let k = 0; k < s.n; k++) s.hands[(w + k) % s.n].push(s.stock.shift());
  s.leader = w; s.turn = w;
  if (s.hands.every((h) => h.length === 0)) finishDeal(s);
}

/** Fine smazzata: chi la vince prende una smazzata; la partita finisce quando qualcuno ha le smazzate che servono. */
function finishDeal(s){
  // partita salvata prima delle smazzate (06/12, senza vinte né dealNo): si chiude come allora, con una smazzata sola
  const vecchia = !Array.isArray(s.vinte);
  if (vecchia){ s.vinte = Array(teams(s.n)).fill(0); s.dealNo = 1; }
  const o = s.options, points = puntiPrese(s.won);
  const winners = vinceSmazzata(points, s.n, o.primiPari);
  for (const w of winners) s.vinte[w]++;
  const top = Math.max(...s.vinte);
  const pari = winners.length !== 1;
  s.summary = { deal: s.dealNo, points, winners, pari, vinte: s.vinte.slice() };
  s.turn = null;
  // con una smazzata sola, 60 a 60 resta patta (in 3 con lo spareggio si gioca ancora)
  const patta = (o.partita ?? 1) === 1 && !winners.length && s.n !== 3;
  s.phase = vecchia || top >= smazzateDaVincere(o.partita) || patta ? 'over' : 'smazzata';
}

/** Nuova smazzata: mescola con il generatore dato e ne salva lo stato per la smazzata successiva. */
function newDeal(s, rng){
  let cards = deck40();
  if (s.n === 3) cards = cards.filter((c) => c !== `${s.options.dueTolto}2`);
  const stock = shuffle(cards, rng);
  const first = (s.dealer + 1) % s.n;
  const hands = Array.from({ length: s.n }, () => []);
  for (let r = 0; r < 3; r++) for (let k = 0; k < s.n; k++) hands[(first + k) % s.n].push(stock.shift());
  const briscola = stock.shift();
  stock.push(briscola);                                  // resta scoperta sotto il mazzo: è l'ultima carta pescata
  Object.assign(s, { phase: 'play', stock, briscola, hands, trick: [], leader: first, turn: first,
    won: Array.from({ length: teams(s.n) }, () => []), lastTrick: null, summary: null });
  s.dealNo++;
  s.rng = rng.state();
}

export default {
  id: 'briscola',
  name: 'Briscola',
  players: { allowed: [2, 3, 4] },
  options: {
    // Una smazzata o più (vedi in testa): al meglio di 3 è la scelta dell'utente del 06/12 (G13).
    partita: { default: 3, values: [1, 3, 5], advanced: false,
      label: 'Quante smazzate?', names: { 1: 'Una smazzata', 3: 'Al meglio di 3', 5: 'Al meglio di 5' },
      help: 'Al meglio di 3 smazzate vince la partita chi ne vince 2, al meglio di 5 chi ne vince 3. Se finisce 60 a 60, la smazzata non va a nessuno.' },
    // In tre, primi pari a fine smazzata (vedi in testa): spareggio con le fonti, oppure pari tra loro.
    primiPari: { default: 'spareggio', values: ['spareggio', 'pari'], advanced: true, when: { seats: [3] },
      label: 'In 3: che cosa succede se i primi sono a pari punti?', names: { spareggio: 'Si gioca un’altra smazzata', pari: 'La smazzata va a tutti i primi' },
      help: 'Con «Si gioca un’altra smazzata», se i primi sono a pari punti la smazzata non va a nessuno e se ne gioca un’altra. Con «La smazzata va a tutti i primi» la vince chiunque sia arrivato primo.' },
    // In tre si gioca con 39 carte: per tradizione si toglie un due; quale cambia da tavolo a tavolo (WP: «il 2 di coppe
    // o fiori»; pagat: si toglie un 2. docs/gaming-hub/redesign/02-benchmark-regole.md §3.1).
    dueTolto: { default: 'C', values: ['D', 'C', 'S', 'B'], advanced: true, when: { seats: [3] },
      label: 'In tre: quale due si toglie?',
      names: { D: 'Il due di denari', C: 'Il due di coppe', S: 'Il due di spade', B: 'Il due di bastoni' },
      help: 'In tre si gioca con 39 carte, così tutti ne hanno lo stesso numero. Qui scegli quale due togliere dal mazzo.' },
    // In quattro, all'ultima mano (mazzo finito) i compagni si mostrano le carte: uso diffuso, non universale (Briscola
    // Più: «i compagni si scambiano le carte per qualche istante»; WP: secondo gli usi, silenzio oppure scambio; 02 §3.1).
    carteDelCompagno: { default: true, values: [true, false], advanced: true, when: { seats: [4] },
      label: 'In quattro: all’ultima mano vedi le carte del compagno?',
      names: { true: 'Sì', false: 'No' },
      help: 'Con «Sì», quando finisce il mazzo vedi le carte del compagno e decidi con lui come giocare. Con «No» ognuno vede solo le sue.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, dealer: seats - 1, dealNo: 0, vinte: Array(teams(seats)).fill(0), rng: null };
    newDeal(s, rng);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'smazzata') return [{ type: 'avanti' }];
    if (s.phase !== 'play' || s.turn !== seat) return [];
    return s.hands[seat].map((card) => ({ type: 'gioca', card }));
  },

  apply(state, seat, action){
    if (state.phase === 'smazzata'){
      if (action?.type !== 'avanti') throw new RuleError('La smazzata è finita: ora si danno le carte.');
      const s = structuredClone(state);
      s.dealer = (s.dealer + 1) % s.n;
      newDeal(s, createRng(ZERO_SEED, s.rng));
      return s;
    }
    if (state.phase !== 'play' || state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type !== 'gioca' || !state.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    const s = structuredClone(state);
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    s.trick.push({ seat, card: action.card });
    if (s.trick.length === s.n) finishTrick(s);
    else s.turn = (seat + 1) % s.n;
    return s;
  },

  /**
   * seat null = tavolo comune (TV): nessuna carta in mano. I punti si contano alla fine della smazzata, come al tavolo.
   * played: le carte delle prese chiuse, che tutti hanno visto sul tavolo, ordinate per nome e non per presa: dicono
   * quali carte sono uscite, non chi le ha prese. Mai il mazzo né le mani degli altri. A smazzata finita le prese si
   * contano in chiaro (conto, contoPrese): solo allora si sa chi ha preso che cosa. deal: la smazzata; partita: quante
   * se ne giocano al massimo (1, 3, 5); servono: quante ne servono per vincere (1, 2, 3); vinte: le smazzate vinte da
   * ogni parte; summary: il riepilogo della smazzata appena finita (punti, chi la vince, smazzate vinte), fuori dal gioco.
   */
  view(s, seat){
    const fine = s.phase !== 'play';
    const v = {
      phase: s.phase, turn: s.turn, leader: s.leader, seats: s.n, deal: s.dealNo,
      partita: s.options.partita ?? 1, servono: smazzateDaVincere(s.options.partita), vinte: s.vinte,
      briscola: s.briscola, stockCount: s.stock.length,
      trick: s.trick, lastTrick: s.lastTrick, played: s.won.flat().sort(),
      handCounts: s.hands.map((h) => h.length),
      wonCounts: s.won.map((w) => w.length),
      teams: Array.from({ length: s.n }, (_, i) => teamOf(s, i)),
    };
    if (fine){ v.points = puntiPrese(s.won); v.won = s.won; v.conto = contoPrese(s.won); v.summary = s.summary; }
    if (seat != null){
      v.seat = seat; v.hand = s.hands[seat];
      if (s.n === 4 && s.options.carteDelCompagno && s.stock.length === 0 && !fine) v.partnerHand = s.hands[(seat + 2) % 4];
    }
    return v;
  },

  /**
   * Una smazzata: points sono i punti delle prese; vince chi vince la smazzata (vinceSmazzata), patta se nessuno.
   * Più smazzate: points sono le smazzate vinte (smazzate, le stesse), deals quante se ne sono giocate; vince chi
   * arriva per primo a quelle che servono, e se ci arrivano in più insieme (in 3, «Pari tra i primi») è pari tra loro.
   */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'play' ? s.turn : null };
    const o = s.options || {};
    if ((o.partita ?? 1) === 1){
      const points = puntiPrese(s.won), winners = vinceSmazzata(points, s.n, o.primiPari);
      return { over: true, turn: null, result: { points, winners, draw: winners.length !== 1, ...(s.dealNo > 1 ? { deals: s.dealNo } : {}) } };
    }
    const top = Math.max(...s.vinte);
    const winners = s.vinte.flatMap((x, i) => (x === top ? [i] : []));
    return { over: true, turn: null, result: { points: s.vinte.slice(), winners, draw: winners.length > 1, deals: s.dealNo, smazzate: s.vinte.slice() } };
  },
};
