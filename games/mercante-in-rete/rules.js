// Mercante in fiera · regole. Stesse dinamiche del gioco tradizionale del mercante (asta e lotteria con un banditore),
// con il nome e i soggetti della tradizione e i disegni nostri (games/mercante-in-rete/figure.js).
// Fonti lette il 03/12/2026: https://it.wikipedia.org/wiki/Mercante_in_fiera (sezioni «Come si gioca» e «Variante»);
// sezione 4 di docs/gaming-hub/ricerca/giochi-delle-feste.md e scheda 36 di docs/gaming-hub/ricerca/carte-italiane.md.
// Su pagat.com non ho trovato una pagina del gioco: NON esiste un regolamento unico, la fonte lascia molto alla casa.
//
// DALLA FONTE (Wikipedia, salvo dove indicato):
// - Due mazzi identici di 40 figure, con il dorso diverso. Il primo va ai giocatori, il secondo resta al banditore.
// - I giocatori tengono le carte SCOPERTE, in fila davanti a sé: quindi qui le carte di tutti sono pubbliche (si
//   vedono anche sulla TV). Restano segrete solo le carte premio coperte e l'ordine del mazzo del mercante.
// - Le carte rimaste del primo mazzo si vendono all'asta, «una o più carte alla volta, a piacimento del banditore»;
//   il ricavato si aggiunge alle quote.
// - «Appena conclusa l'asta» la somma raccolta (quote + aste) si divide tra i premi: «di solito un primo premio più
//   importante e gli altri via via inferiori». Le carte premio sono da 3 a 6 del secondo mazzo, coperte.
// - Il banditore scopre prima le carte perdenti, una alla volta: chi ha la figura uguale la perde. Può fermarsi per
//   lasciare che i giocatori comprino e vendano tra loro le carte rimaste.
// - Per ultime si scoprono le carte premio: chi ha la figura uguale incassa quel premio. L'ordine dal premio più
//   piccolo al più ricco è nella ricerca del progetto (giochi-delle-feste.md); Wikipedia dice solo «per ultime».
//
// DOVE LE FONTI DIVERGONO O TACCIONO (scelta fatta):
// - Giocatori: Wikipedia «un numero qualsiasi»; le ricerche «da 3–4 in su» e «da 4 a 30». Qui da 3 a 20 (con 20 resta
//   almeno una carta a testa e un'asta).
// - Quante carte a testa: Wikipedia dice solo «lo stesso numero». Altre fonti, lette per
//   docs/gaming-hub/redesign/02-benchmark-regole.md §3.10, danno poche carte a testa e quasi tutto all'asta:
//   Studentville (https://www.studentville.it/guide/mercante-in-fiera-regole-del-gioco/, verificato in 02) da 1 a 3
//   carte a testa e «3/4 del mazzo» all'asta; l'app iMercanteInFiera due a testa (dalla scheda dello store). Qui, per
//   ora, in parti uguali, il più possibile; se non avanzerebbe niente per l'asta, una in meno a testa (variante
//   `carte`: si può anche rinunciare all'asta). La variante «poche a testa, il resto all'asta» è rimandata
//   (docs/gaming-hub/redesign/00-direzione-creativa.md §7).
// - Ripartizione dei premi: nessuna proporzione nelle fonti. SCELTA NOSTRA: il premio più piccolo vale una parte, il
//   successivo due, e così via (con 3 premi: 1/6, 2/6, 3/6 del montepremi); gli arrotondamenti vanno al più ricco.
// - Quanti premi: la fonte dice da 3 a 6 «in base al numero di partecipanti», senza tabella. Qui lo sceglie il
//   capotavola: 3, 4 o 5 (6 non è previsto).
// - Il banditore: per la ricerca «non vince né perde: amministra il monte». ADATTAMENTO: qui il mercante (posto 0, il
//   capotavola) è anche un giocatore come gli altri (versa la quota, ha le carte, può offrire), perché al tavolo
//   digitale ogni posto è una persona che gioca.
// - Carta che all'asta nessuno vuole: le fonti non ne parlano. ADATTAMENTO: il mercante la ritira e resta fuori dal
//   gioco, di nessuno. Se una carta premio è la gemella di una carta di nessuno, quel premio passa al premio
//   successivo (più ricco); se resta senza padrone anche l'ultimo, quelle monete si dividono in parti uguali tra
//   tutti i giocatori (il resto, una moneta a testa, dal posto del mercante in poi).
//
// ADATTAMENTI PER IL DIGITALE (non sono regole tradizionali):
// - NIENTE GIOCO D'AZZARDO (decisione dell'utente): solo monete virtuali senza alcun valore, che non si comprano e
//   non si incassano. Servono a fare l'asta e la classifica. Il totale delle monete non cambia mai.
// - Asta: tutti possono offrire nello stesso momento; ogni offerta supera la più alta di 1, 2 o 5 monete, entro le
//   monete che si hanno; chi ha già l'offerta più alta non rilancia su sé stesso. Non c'è il conto «e uno, e due, e
//   tre»: chiude il mercante con «aggiudica» (o «ritira» se nessuno ha offerto). Lotti di 1, 2 o 3 carte, visibili
//   (la vendita «al buio» della fonte NON è realizzata). Se due offerte uguali arrivano insieme vale la prima.
// - Le carte premio si mettono da parte coperte già alla mescolata (per la fonte dopo l'asta: non cambia niente,
//   nessuno le vede); i loro valori crescono durante l'asta e si fissano quando l'asta finisce.
// - Compravendita tra giocatori: durante l'estrazione e la scoperta dei premi ognuno può mettere in vendita una sua
//   carta a un prezzo scelto da un elenco; il primo che la compra paga il venditore. Si può sempre, non solo nelle
//   pause decise dal banditore. NON realizzati: il baratto (carta contro carta), le trattative libere sul prezzo.
// - NON realizzata la variante del «premio» senza monete scoperto per ultimo (Wikipedia, «Variante»).
// - Il caso entra solo alla mescolata (setup): lì si decide tutto l'ordine dei due mazzi.
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { FIGURE_IDS } from './figure.js';

export const RAISES = Object.freeze([1, 2, 5]);
export const LOT_MAX = 3;
export const PRICES = Object.freeze([1, 2, 3, 5, 8, 10, 15, 20, 30, 50]);
const CARTE = { asta: 'in parti uguali, con asta', tutte: 'il più possibile, anche senza asta' };

/** Carte a testa: in parti uguali; con l'asta garantita, una in meno se non avanzerebbe niente. */
export function cardsEach(seats, mode = CARTE.asta){
  const k = Math.floor(FIGURE_IDS.length / seats);
  return mode === CARTE.asta && FIGURE_IDS.length % seats === 0 ? k - 1 : k;
}

/** Divide il montepremi: indice 0 = premio più piccolo (una parte), poi due parti… Il resto va al più ricco. */
export function splitPot(pot, count){
  const parts = (count * (count + 1)) / 2;
  const out = Array.from({ length: count }, (_, i) => Math.floor((pot * (i + 1)) / parts));
  out[count - 1] += pot - out.reduce((a, b) => a + b, 0);
  return out;
}

const ownerOf = (s, card) => s.hands.findIndex((h) => h.includes(card));
const trading = (s) => s.phase === 'estrazione' || s.phase === 'premi';

function closeAuction(s){
  s.lot = null;
  if (s.auction.length) return;
  s.prizeAmounts = splitPot(s.pot, s.prizeCards.length);          // i premi si fissano a fine asta
  s.phase = s.deckB.length ? 'estrazione' : 'premi';
}

function finish(s){
  if (s.carry > 0){                                              // premi rimasti senza padrone: in parti uguali
    const each = Math.floor(s.carry / s.n);
    let rest = s.carry - each * s.n;
    s.split = Array(s.n).fill(each);
    for (let k = 0; rest > 0; k++, rest--) s.split[(s.mercante + k) % s.n]++;
    s.split.forEach((x, i) => { s.chips[i] += x; });
    s.pot -= s.carry; s.carry = 0;
  }
  s.offers = [];
  s.phase = 'over';
}

export default {
  id: 'mercante-in-rete',
  name: 'Mercante in fiera',
  players: { min: 3, max: 20 },
  rotateDeal: false,          // il mercante è il posto 0 (il capotavola)
  options: {
    // La chiave interna resta `monete` (stati salvati e prove); nei testi sono «gettoni» (CLAUDE.md: mai denaro).
    monete: { default: 50, values: [30, 50, 100], advanced: false,
      label: 'Gettoni a testa', names: { 30: '30 gettoni', 50: '50 gettoni', 100: '100 gettoni' },
      help: 'Sono gettoni di gioco senza valore. Servono per l’asta e per la classifica.' },
    quota: { default: 5, values: [5, 10], advanced: true,
      label: 'Gettoni che ognuno mette nei premi', names: { 5: '5 gettoni', 10: '10 gettoni' },
      help: 'All’inizio ognuno mette questi gettoni nei premi. Poi le aste li fanno crescere.' },
    premi: { default: 3, values: [3, 4, 5], advanced: false,
      label: 'Quante carte premio?', names: { 3: '3 premi', 4: '4 premi', 5: '5 premi' },
      help: 'Con più premi più persone prendono qualcosa, ma ogni premio è più piccolo.' },
    carte: { default: CARTE.asta, values: [CARTE.asta, CARTE.tutte], advanced: true,
      label: 'Come si danno le carte?', names: { [CARTE.asta]: 'In parti uguali, con l’asta', [CARTE.tutte]: 'Il più possibile, anche senza asta' },
      help: 'Con l’asta avanzano alcune carte che il mercante vende a chi offre di più.' },
  },

  setup({ seats, options, rng }){
    const each = cardsEach(seats, options.carte);
    const deckA = shuffle(FIGURE_IDS, rng);
    const hands = Array.from({ length: seats }, (_, p) => deckA.slice(p * each, (p + 1) * each));
    const second = shuffle(FIGURE_IDS, rng);
    const s = {
      n: seats, options, phase: 'asta', mercante: 0,
      chips: Array(seats).fill(options.monete - options.quota), pot: seats * options.quota,
      hands, lost: Array.from({ length: seats }, () => []),
      auction: deckA.slice(seats * each), lot: null, unsold: [],
      prizeCards: second.slice(0, options.premi),                 // SEGRETO. Indice 0 = premio più piccolo
      prizeAmounts: null, revealed: 0, payouts: [], carry: 0, split: null,
      deckB: second.slice(options.premi), drawn: 0,               // SEGRETO da `drawn` in poi
      offers: [], last: null,
    };
    if (!s.auction.length) closeAuction(s);
    return s;
  },

  /** Dopo l'asta il mercante scopre le carte da solo, una ogni 12 secondi (richiesta di Sergio del 20/12/2026: chi
   *  estrae non preme niente): in mezzo si compra e si vende, come quando il banditore «si ferma» (Wikipedia). */
  automatica(s){ return trading(s) ? { seat: s.mercante, action: { type: s.phase === 'estrazione' ? 'estrai' : 'scopri' }, ms: 12000 } : null; },

  legal(s, seat){
    const out = [];
    const boss = seat === s.mercante;
    if (s.phase === 'asta'){
      if (!s.lot){
        if (boss) for (let n = 1; n <= Math.min(LOT_MAX, s.auction.length); n++) out.push({ type: 'lotto', n });
        return out;
      }
      if (s.lot.by !== seat) for (const r of RAISES) if (s.lot.bid + r <= s.chips[seat]) out.push({ type: 'offri', amount: s.lot.bid + r });
      if (boss) out.push({ type: s.lot.by == null ? 'ritira' : 'aggiudica' });
      return out;
    }
    if (!trading(s)) return out;
    if (boss) out.push({ type: s.phase === 'estrazione' ? 'estrai' : 'scopri' });
    for (const card of s.hands[seat]){
      if (s.offers.some((o) => o.card === card)) out.push({ type: 'togli', card });
      else for (const price of PRICES) out.push({ type: 'vendi', card, price });
    }
    for (const o of s.offers) if (o.seat !== seat && o.price <= s.chips[seat]) out.push({ type: 'compra', card: o.card });
    return out;
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(state);
    const boss = seat === s.mercante;
    const onlyBoss = () => { if (!boss) throw new RuleError('Questo lo fa solo il mercante.', 'turno'); };

    if (type === 'lotto'){
      onlyBoss();
      if (s.phase !== 'asta' || s.lot) throw new RuleError('Ora non si mettono carte all’asta.', 'turno');
      if (!Number.isInteger(action.n) || action.n < 1 || action.n > Math.min(LOT_MAX, s.auction.length)) throw new RuleError('All’asta vanno da una a tre carte alla volta.');
      s.lot = { cards: s.auction.splice(0, action.n), bid: 0, by: null };
      s.last = null;
      return s;
    }
    if (type === 'offri'){
      if (s.phase !== 'asta' || !s.lot) throw new RuleError('Non c’è niente all’asta.', 'turno');
      if (s.lot.by === seat) throw new RuleError('L’offerta più alta è già la tua.');
      if (!Number.isInteger(action.amount) || !RAISES.includes(action.amount - s.lot.bid)) throw new RuleError('Si rilancia di 1, 2 o 5 gettoni sull’offerta più alta.');
      if (action.amount > s.chips[seat]) throw new RuleError('Non hai abbastanza gettoni.');
      s.lot.bid = action.amount; s.lot.by = seat;
      return s;
    }
    if (type === 'aggiudica' || type === 'ritira'){
      onlyBoss();
      if (s.phase !== 'asta' || !s.lot) throw new RuleError('Non c’è niente all’asta.', 'turno');
      const { cards, bid, by } = s.lot;
      if (type === 'aggiudica'){
        if (by == null) throw new RuleError('Nessuno ha fatto un’offerta.');
        s.chips[by] -= bid; s.pot += bid;
        s.hands[by].push(...cards);
        s.last = { type: 'venduta', cards, seat: by, price: bid };
      } else {
        if (by != null) throw new RuleError('C’è un’offerta: la carta va a chi ha offerto di più.');
        s.unsold.push(...cards);
        s.last = { type: 'invenduta', cards };
      }
      closeAuction(s);
      return s;
    }
    if (type === 'estrai'){
      onlyBoss();
      if (s.phase !== 'estrazione') throw new RuleError('Ora non si estraggono carte.', 'turno');
      const card = s.deckB[s.drawn++];
      const owner = ownerOf(s, card);
      if (owner >= 0){
        s.hands[owner] = s.hands[owner].filter((c) => c !== card);
        s.lost[owner].push(card);
      }
      s.offers = s.offers.filter((o) => o.card !== card);
      s.last = { type: 'estratta', card, seat: owner >= 0 ? owner : null };
      if (s.drawn === s.deckB.length) s.phase = 'premi';
      return s;
    }
    if (type === 'scopri'){
      onlyBoss();
      if (s.phase !== 'premi') throw new RuleError('I premi si scoprono alla fine.', 'turno');
      const index = s.revealed++;
      const card = s.prizeCards[index];
      const owner = ownerOf(s, card);
      const amount = s.prizeAmounts[index] + s.carry;
      if (owner >= 0){
        s.hands[owner] = s.hands[owner].filter((c) => c !== card);
        s.chips[owner] += amount; s.pot -= amount; s.carry = 0;
      } else s.carry = amount;                                    // carta di nessuno: il premio passa al successivo
      s.offers = s.offers.filter((o) => o.card !== card);
      s.payouts.push({ index, card, seat: owner >= 0 ? owner : null, amount });
      s.last = { type: 'premio', index, card, seat: owner >= 0 ? owner : null, amount };
      if (s.revealed === s.prizeCards.length) finish(s);
      return s;
    }
    if (type === 'vendi' || type === 'togli' || type === 'compra'){
      if (!trading(s)) throw new RuleError('Le carte si comprano e si vendono dopo l’asta.', 'turno');
      const offer = s.offers.find((o) => o.card === action.card);
      if (type === 'compra'){
        if (!offer) throw new RuleError('Questa carta non è più in vendita.');
        if (offer.seat === seat) throw new RuleError('Questa carta è già tua.');
        if (offer.price > s.chips[seat]) throw new RuleError('Non hai abbastanza gettoni.');
        s.chips[seat] -= offer.price; s.chips[offer.seat] += offer.price;
        s.hands[offer.seat] = s.hands[offer.seat].filter((c) => c !== offer.card);
        s.hands[seat].push(offer.card);
        s.offers = s.offers.filter((o) => o !== offer);
        s.last = { type: 'comprata', card: offer.card, from: offer.seat, seat, price: offer.price };
        return s;
      }
      if (!s.hands[seat].includes(action.card)) throw new RuleError('Questa carta non è tua.');
      if (type === 'togli'){
        if (!offer) throw new RuleError('Questa carta non è in vendita.');
        s.offers = s.offers.filter((o) => o !== offer);
        return s;
      }
      if (offer) throw new RuleError('Questa carta è già in vendita.');
      if (!PRICES.includes(action.price)) throw new RuleError('Scegli uno dei prezzi proposti.');
      s.offers.push({ seat, card: action.card, price: action.price });
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Mercante in fiera.');
  },

  /**
   * Le carte dei giocatori sono scoperte per tradizione: tutte le viste le contengono. La vista del telefono aggiunge
   * solo `seat`. In NESSUNA vista: le carte premio ancora coperte, le carte del mazzo del mercante non ancora
   * estratte, le carte che devono ancora andare all'asta (solo quante sono).
   */
  view(s, seat){
    const amounts = s.prizeAmounts || splitPot(s.pot, s.prizeCards.length);
    const v = {
      phase: s.phase, seats: s.n, mercante: s.mercante, quota: s.options.quota,
      chips: s.chips.slice(), pot: s.pot,
      hands: s.hands.map((h) => h.slice()), lost: s.lost.map((h) => h.slice()),
      auctionLeft: s.auction.length, lot: s.lot ? { cards: s.lot.cards.slice(), bid: s.lot.bid, by: s.lot.by } : null,
      unsold: s.unsold.slice(),
      // premi dal più piccolo al più ricco; card e seat solo dopo la scoperta; fixed: false = valore ancora provvisorio
      prizes: amounts.map((amount, i) => {
        const p = s.payouts.find((x) => x.index === i);
        return p ? { amount: p.amount, fixed: true, open: true, card: p.card, seat: p.seat } : { amount, fixed: !!s.prizeAmounts, open: false, card: null, seat: null };
      }),
      carry: s.carry, split: s.split,
      drawn: s.deckB.slice(0, s.drawn), left: s.deckB.length - s.drawn,
      offers: s.offers.map((o) => ({ ...o })), last: s.last,
    };
    if (seat != null) v.seat = seat;
    return v;
  },

  /** turn: il mercante quando il gioco aspetta lui; null durante le offerte (tutti possono muovere insieme). */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'asta' && s.lot ? null : s.mercante };
    const ranking = s.chips.map((_, i) => i).sort((a, b) => s.chips[b] - s.chips[a] || a - b);
    const winners = ranking.filter((i) => s.chips[i] === s.chips[ranking[0]]);
    return { over: true, turn: null, result: { chips: s.chips.slice(), ranking, winners, draw: winners.length > 1, prizes: s.payouts, split: s.split } };
  },
};
