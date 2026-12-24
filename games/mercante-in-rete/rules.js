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
//   carte a testa e «3/4 del mazzo» all'asta; l'app iMercanteInFiera due a testa (dalla scheda dello store). Di partenza
//   qui si danno in parti uguali, il più possibile; se non avanzerebbe niente per l'asta, una in meno a testa. La
//   distribuzione «poche a testa» ha una fonte sola: è una scelta della variante `carte`, SPENTA (decisione MER-3 del
//   22/12/2026, docs/gaming-hub/rinnovo/decisioni.md). I numeri (3 in tre, 2 in quattro e cinque, 1 da sei in su) sono
//   nostri, dentro l'intervallo della fonte: all'asta vanno così da 20 a 34 carte.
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
//   monete che si hanno; chi ha già l'offerta più alta non rilancia su sé stesso. Se due offerte uguali arrivano insieme
//   vale la prima. Lotti di 1, 2 o 3 carte, visibili (la vendita «al buio» della fonte NON è realizzata).
// - CHI BATTE L'ASTA (MER-1, 22/12/2026): per la fonte il banditore batte il prezzo tre volte prima di aggiudicare
//   (Wikipedia, letta in giochi-delle-feste.md §4: una fonte sola). Qui il mercante è anche un giocatore: se chiudesse
//   lui, potrebbe offrire 1 e prendersi la carta subito. Perciò i tre colpi li batte il TAVOLO (mossa `batti`, data da
//   automatica()): dopo un'offerta passano alcuni secondi, poi uno, due, tre e la carta è venduta. Ogni offerta riporta
//   il conto a zero. Il mercante sceglie solo quante carte mettere; se non sceglie, le mette il tavolo (`apri`).
//   Le parole «E uno… e due… e tre!» non hanno una fonte per questo gioco: sono il modo comune di battere un'asta.
// - Le carte premio si mettono da parte coperte già alla mescolata (per la fonte dopo l'asta: non cambia niente,
//   nessuno le vede); i loro valori crescono durante l'asta e si fissano quando l'asta finisce.
// - Compravendita tra giocatori: durante l'estrazione e la scoperta dei premi ognuno può mettere in vendita una sua
//   carta a un prezzo scelto da un elenco (il primo che la compra paga il venditore), oppure fare un'offerta su una
//   carta di un altro: «Me la vendi?» (MER-4). Chi ce l'ha risponde «Vendi» o «Tieni». Un'offerta sola per volta a
//   testa, che cade quando quella carta esce, cambia padrone o dopo RICHIESTA_DURA carte. Comprare porta sempre il
//   prezzo che la persona ha visto: se nel frattempo è cambiato la mossa non vale. NON realizzato il baratto.
// - Il ritmo (MER-3): il tavolo scopre una carta ogni 5 secondi, si ferma due volte per 25 secondi (la fonte: il
//   banditore «può fermarsi» per lasciare che i giocatori trattino) e rallenta sulle ultime cinque.
// - Il finale (MER-5): dopo l'ultimo premio la partita non si chiude subito, il primo premio resta in vista alcuni
//   secondi (fase `finale`), poi il tavolo la chiude (`finisci`).
// - NON realizzata la variante del «premio» senza monete scoperto per ultimo (Wikipedia, «Variante»).
// - Il caso entra solo alla mescolata (setup): lì si decide tutto l'ordine dei due mazzi.
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { FIGURE_IDS } from './figure.js';

export const RAISES = Object.freeze([1, 2, 5]);
export const LOT_MAX = 3;
export const PRICES = Object.freeze([1, 2, 3, 5, 8, 10, 15, 20, 30, 50]);
/** Quanto si può offrire per la carta di un altro («Me la vendi?»): pochi valori, uno accanto all'altro sul telefono. */
export const OFFERTE = Object.freeze([2, 5, 10, 20, 30]);
/** Dopo quante carte uscite cade un'offerta rimasta senza risposta: con una carta ogni 5 secondi, circa 15 secondi. */
export const RICHIESTA_DURA = 3;
const CARTE = { asta: 'in parti uguali, con asta', tutte: 'il più possibile, anche senza asta', poche: 'poche a testa, il resto in vendita' };

/** I tempi del tavolo (ms). Con il ritmo «calmo» raddoppiano tutti, tranne la fermata, che ha l'orologio in vista. */
export const TEMPI = Object.freeze({
  scelta: 15000, sceltaDaSolo: 6000,              // il mercante sceglie che cosa vendere; meno se la volta prima non ha scelto
  prima: 8000, attesa: 4000, colpo: 3000,         // carta appena messa all'asta; dopo un'offerta; fra un colpo e l'altro
  svelto: 1200,                                   // nessuno può più rilanciare: i tre colpi vengono subito
  inizio: 8000, carta: 5000, ultime: 10000, ferma: 25000, vuoto: 1500,
  premio: [12000, 9000], primoPremio: 11000, finale: 7000,
});
export const ULTIME = 5;
/** Quanto trema il pacchetto prima di aprirsi (ui.frames): il tavolo aspetta che finisca. */
export const APRE_MS = 1600;

/** Carte a testa: in parti uguali; con l'asta garantita, una in meno se non avanzerebbe niente; oppure poche. */
export function cardsEach(seats, mode = CARTE.asta){
  if (mode === CARTE.poche) return seats <= 3 ? 3 : seats <= 5 ? 2 : 1;
  const k = Math.floor(FIGURE_IDS.length / seats);
  return mode === CARTE.asta && FIGURE_IDS.length % seats === 0 ? k - 1 : k;
}

/** Dopo quante carte uscite il mercante si ferma: a metà della prima parte e quando ne restano dodici (il finale). */
export function fermate(total){
  const due = total - 12;
  return due > 1 ? [Math.round(due / 2), due] : [];
}

/** Divide il montepremi: indice 0 = premio più piccolo (una parte), poi due parti… Il resto va al più ricco. */
export function splitPot(pot, count){
  const parts = (count * (count + 1)) / 2;
  const out = Array.from({ length: count }, (_, i) => Math.floor((pot * (i + 1)) / parts));
  out[count - 1] += pot - out.reduce((a, b) => a + b, 0);
  return out;
}

const gettoni = (n) => (n === 1 ? '1 gettone' : `${n} gettoni`);
const ownerOf = (s, card) => s.hands.findIndex((h) => h.includes(card));
const trading = (s) => s.phase === 'estrazione' || s.phase === 'premi';
// una partita cominciata prima del 22/12/2026 non ha questi campi nello stato salvato
const richiesteDi = (s) => s.richieste ?? [];
const rifiutiDi = (s) => s.rifiuti ?? [];
const contoDi = (lot) => lot?.conto ?? 0;
/** Il mercante si è fermato e si tratta? (Se nessuno ha più carte non c'è niente da trattare.) */
const siFerma = (s) => s.phase === 'estrazione' && fermate(s.deckB.length).includes(s.drawn) && s.hands.some((h) => h.length);
/** Qualcuno può ancora superare l'offerta? Se no l'asta si chiude in fretta. */
const rilanciabile = (s) => s.chips.some((c, i) => i !== s.lot.by && c >= s.lot.bid + RAISES[0]);
/** Le offerte che non valgono più: la carta è uscita, è passata a un altro o è in vendita a un prezzo; chi ha offerto non
 *  ha più quei gettoni; troppe carte fa. */
function pulisci(s){
  s.richieste = richiesteDi(s).filter((r) => s.hands[r.a].includes(r.card) && s.chips[r.da] >= r.price
    && s.drawn - r.uscite < RICHIESTA_DURA && !s.offers.some((o) => o.card === r.card));
}
/** Una carta passa di mano fra due giocatori, i gettoni dall'altra parte. */
function passa(s, { card, from, to, price }){
  s.chips[to] -= price; s.chips[from] += price;
  s.hands[from] = s.hands[from].filter((c) => c !== card);
  s.hands[to].push(card);
  s.offers = s.offers.filter((o) => o.card !== card);
  s.last = { type: 'comprata', card, from, seat: to, price };
  pulisci(s);
}

function closeAuction(s){
  s.lot = null;
  if (s.auction.length) return;
  s.prizeAmounts = splitPot(s.pot, s.prizeCards.length);          // i premi si fissano a fine asta
  s.phase = s.deckB.length ? 'estrazione' : 'premi';
}

/** Tutti i premi sono scoperti: quello rimasto senza padrone si divide, e il primo premio resta in vista (`finale`). */
function finish(s){
  if (s.carry > 0){                                              // premi rimasti senza padrone: in parti uguali
    const each = Math.floor(s.carry / s.n);
    let rest = s.carry - each * s.n;
    s.split = Array(s.n).fill(each);
    for (let k = 0; rest > 0; k++, rest--) s.split[(s.mercante + k) % s.n]++;
    s.split.forEach((x, i) => { s.chips[i] += x; });
    s.pot -= s.carry; s.carry = 0;
  }
  s.offers = []; s.richieste = []; s.rifiuti = [];
  s.phase = 'finale';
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
      help: 'Con più premi, più persone prendono qualcosa, ma ogni premio è più piccolo.' },
    carte: { default: CARTE.asta, values: [CARTE.asta, CARTE.tutte, CARTE.poche], advanced: true,
      label: 'Come si danno le carte?', names: { [CARTE.asta]: 'In parti uguali, con l’asta', [CARTE.tutte]: 'Il più possibile, anche senza asta', [CARTE.poche]: 'Poche a testa, il resto all’asta' },
      help: 'Le carte che avanzano vanno all’asta. Con poche carte a testa l’asta è lunga: ognuno riceve da 1 a 3 carte e compra le altre.' },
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
      offers: [], richieste: [], rifiuti: [], last: null,
    };
    if (!s.auction.length) closeAuction(s);
    return s;
  },

  /**
   * Il tavolo manda avanti tutto da solo: nessuno deve premere niente (richiesta di Sergio del 20/12/2026) e nessuno può
   * fermare la fiera posando il telefono. `chiave` cambia quando comincia un'attesa nuova: un rilancio fa ripartire i
   * secondi, chi compra e vende invece non sposta la carta che sta per uscire. Con tutti i telefoni scollegati si aspetta.
   */
  automatica(s){
    const fa = (type, ms, chiave, altro = {}) => ({ seat: s.mercante, action: { type }, ms, chiave, conPersone: true, ...altro });
    if (s.phase === 'asta'){
      if (!s.lot) return fa('apri', s.daSolo ? TEMPI.sceltaDaSolo : TEMPI.scelta, `scelta ${s.auction.length}`);
      const conto = contoDi(s.lot);
      const ms = !rilanciabile(s) ? TEMPI.svelto : conto ? TEMPI.colpo : s.lot.by == null ? TEMPI.prima : TEMPI.attesa;
      return fa('batti', ms, `asta ${s.auction.length} offerta ${s.lot.bid} colpo ${conto}`);
    }
    if (s.phase === 'estrazione'){
      if (siFerma(s)) return fa('estrai', TEMPI.ferma, `ferma ${s.drawn}`, { fisso: true });
      const ms = !s.hands.some((h) => h.length) ? TEMPI.vuoto : !s.drawn ? TEMPI.inizio : s.deckB.length - s.drawn <= ULTIME ? TEMPI.ultime : TEMPI.carta;
      return fa('estrai', ms, `carta ${s.drawn}`);
    }
    if (s.phase === 'premi'){
      const ms = s.revealed === s.prizeCards.length - 1 ? TEMPI.primoPremio : TEMPI.premio[s.revealed ? 1 : 0];
      return fa('scopri', ms, `premio ${s.revealed}`);
    }
    return s.phase === 'finale' ? fa('finisci', TEMPI.finale, 'finale') : null;
  },
  /** Il pacchetto trema prima di aprirsi: il tavolo aspetta che si sia aperto. */
  pausa(s){ return s.last?.type === 'premio' ? APRE_MS : 0; },

  legal(s, seat){
    const out = [];
    const boss = seat === s.mercante;
    if (s.phase === 'asta'){
      if (!s.lot){
        // `apri`: la mossa del tavolo quando il mercante non sceglie (sui telefoni non arriva: table.js, legalAt)
        if (boss){ for (let n = 1; n <= Math.min(LOT_MAX, s.auction.length); n++) out.push({ type: 'lotto', n }); out.push({ type: 'apri' }); }
        return out;
      }
      if (s.lot.by !== seat) for (const r of RAISES) if (s.lot.bid + r <= s.chips[seat]) out.push({ type: 'offri', amount: s.lot.bid + r });
      if (boss) out.push({ type: 'batti' });
      return out;
    }
    if (s.phase === 'finale') return boss ? [{ type: 'finisci' }] : out;
    if (!trading(s)) return out;
    if (boss) out.push({ type: s.phase === 'estrazione' ? 'estrai' : 'scopri' });
    const mie = richiesteDi(s).filter((r) => r.da === seat);
    for (const r of richiesteDi(s)) if (r.a === seat){
      out.push({ type: 'accetta', card: r.card, da: r.da, price: r.price });
      out.push({ type: 'rifiuta', card: r.card, da: r.da });
    }
    if (mie.length) out.push({ type: 'disdici' });
    for (const card of s.hands[seat]){
      if (s.offers.some((o) => o.card === card)) out.push({ type: 'togli', card });
      else for (const price of PRICES) out.push({ type: 'vendi', card, price });
    }
    for (const o of s.offers) if (o.seat !== seat && o.price <= s.chips[seat]) out.push({ type: 'compra', card: o.card, price: o.price });
    if (!mie.length) s.hands.forEach((h, a) => { if (a !== seat) for (const card of h){
      if (s.offers.some((o) => o.card === card) || rifiutiDi(s).some((r) => r.da === seat && r.card === card)) continue;
      for (const price of OFFERTE) if (price <= s.chips[seat]) out.push({ type: 'chiedi', card, price });
    } });
    return out;
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(state);
    const boss = seat === s.mercante;
    const onlyBoss = () => { if (!boss) throw new RuleError('Può farlo solo il mercante.', 'turno'); };

    if (type === 'lotto' || type === 'apri'){
      onlyBoss();
      if (s.phase !== 'asta' || s.lot) throw new RuleError('Ora non si mettono carte all’asta.', 'turno');
      const quante = type === 'apri' ? Math.min(LOT_MAX, s.auction.length) : action.n;
      if (!Number.isInteger(quante) || quante < 1 || quante > Math.min(LOT_MAX, s.auction.length)) throw new RuleError('All’asta vanno da una a tre carte alla volta.');
      s.lot = { cards: s.auction.splice(0, quante), bid: 0, by: null, conto: 0 };
      s.daSolo = type === 'apri';
      s.last = null;
      return s;
    }
    if (type === 'offri'){
      if (s.phase !== 'asta' || !s.lot) throw new RuleError('Non c’è niente all’asta.', 'turno');
      if (s.lot.by === seat) throw new RuleError('L’offerta più alta è già la tua.');
      if (!Number.isInteger(action.amount) || !RAISES.includes(action.amount - s.lot.bid)){
        // di solito vuol dire che un altro è stato più veloce: l'offerta era giusta quando il dito è partito
        if (s.lot.by != null && action.amount > 0) throw new RuleError(`Qualcuno ha offerto prima di te: adesso siamo a ${gettoni(s.lot.bid)}.`);
        throw new RuleError('Si rilancia di 1, 2 o 5 gettoni sull’offerta più alta.');
      }
      if (action.amount > s.chips[seat]) throw new RuleError('Non hai abbastanza gettoni.');
      s.lot.bid = action.amount; s.lot.by = seat; s.lot.conto = 0;
      return s;
    }
    if (type === 'batti'){                                       // un colpo di martelletto; al terzo la carta è andata
      onlyBoss();
      if (s.phase !== 'asta' || !s.lot) throw new RuleError('Non c’è niente all’asta.', 'turno');
      const { cards, bid, by } = s.lot;
      if (contoDi(s.lot) < 2){ s.lot.conto = contoDi(s.lot) + 1; return s; }
      if (by != null){
        s.chips[by] -= bid; s.pot += bid;
        s.hands[by].push(...cards);
        s.last = { type: 'venduta', cards, seat: by, price: bid };
      } else {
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
      s.rifiuti = [];                                             // dopo una carta nuova si può richiedere anche la stessa
      pulisci(s);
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
      s.richieste = []; s.rifiuti = [];                           // con un premio in meno le figure rimaste valgono altro
      s.payouts.push({ index, card, seat: owner >= 0 ? owner : null, amount });
      s.last = { type: 'premio', index, card, seat: owner >= 0 ? owner : null, amount };
      if (s.revealed === s.prizeCards.length) finish(s);
      return s;
    }
    if (type === 'finisci'){
      onlyBoss();
      if (s.phase !== 'finale') throw new RuleError('La partita non è finita.', 'turno');
      s.phase = 'over';
      return s;
    }
    if (['vendi', 'togli', 'compra', 'chiedi', 'disdici', 'accetta', 'rifiuta'].includes(type)){
      if (!trading(s)) throw new RuleError('Le carte si comprano e si vendono dopo l’asta.', 'turno');
      const offer = s.offers.find((o) => o.card === action.card);
      if (type === 'compra'){
        if (!offer) throw new RuleError('Questa carta non è più in vendita.');
        if (offer.seat === seat) throw new RuleError('Questa carta è già tua.');
        // la mossa porta il prezzo visto: chi vende può averla ritirata e rimessa a un altro prezzo un attimo prima
        if (offer.price !== action.price) throw new RuleError(`Il prezzo è cambiato: adesso costa ${gettoni(offer.price)}.`);
        if (offer.price > s.chips[seat]) throw new RuleError('Non hai abbastanza gettoni.');
        passa(s, { card: offer.card, from: offer.seat, to: seat, price: offer.price });
        return s;
      }
      if (type === 'chiedi'){
        const a = ownerOf(s, action.card);
        if (a < 0) throw new RuleError('Questa carta non ce l’ha più nessuno.');
        if (a === seat) throw new RuleError('Questa carta è già tua.');
        if (offer) throw new RuleError('Questa carta è già in vendita: puoi comprarla.');
        if (richiesteDi(s).some((r) => r.da === seat)) throw new RuleError('Hai già fatto un’offerta: aspetta la risposta.');
        if (rifiutiDi(s).some((r) => r.da === seat && r.card === action.card)) throw new RuleError('Per ora chi ha questa carta non la vende.');
        if (!OFFERTE.includes(action.price)) throw new RuleError('Scegli uno dei prezzi proposti.');
        if (action.price > s.chips[seat]) throw new RuleError('Non hai abbastanza gettoni.');
        s.richieste = [...richiesteDi(s), { da: seat, a, card: action.card, price: action.price, uscite: s.drawn }];
        return s;
      }
      if (type === 'disdici'){
        if (!richiesteDi(s).some((r) => r.da === seat)) throw new RuleError('Non hai offerte in corso.');
        s.richieste = richiesteDi(s).filter((r) => r.da !== seat);
        return s;
      }
      if (type === 'accetta' || type === 'rifiuta'){
        const r = richiesteDi(s).find((x) => x.a === seat && x.da === action.da && x.card === action.card);
        if (!r) throw new RuleError('Questa offerta non c’è più.');
        if (type === 'rifiuta'){
          s.richieste = richiesteDi(s).filter((x) => x !== r);
          s.rifiuti = [...rifiutiDi(s), { da: r.da, a: seat, card: r.card }];
          return s;
        }
        if (r.price !== action.price) throw new RuleError(`L’offerta è cambiata: adesso è di ${gettoni(r.price)}.`);
        if (r.price > s.chips[r.da]) throw new RuleError('Chi ha offerto non ha più quei gettoni.');
        passa(s, { card: r.card, from: seat, to: r.da, price: r.price });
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
      pulisci(s);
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
      auctionLeft: s.auction.length, lot: s.lot ? { cards: s.lot.cards.slice(), bid: s.lot.bid, by: s.lot.by, conto: contoDi(s.lot) } : null,
      unsold: s.unsold.slice(),
      // premi dal più piccolo al più ricco; card e seat solo dopo la scoperta; fixed: false = valore ancora provvisorio
      prizes: amounts.map((amount, i) => {
        const p = s.payouts.find((x) => x.index === i);
        return p ? { amount: p.amount, fixed: true, open: true, card: p.card, seat: p.seat } : { amount, fixed: !!s.prizeAmounts, open: false, card: null, seat: null };
      }),
      carry: s.carry, split: s.split,
      drawn: s.deckB.slice(0, s.drawn), left: s.deckB.length - s.drawn,
      ferma: siFerma(s),
      // le trattative si fanno a voce, davanti a tutti: chi offre, a chi e quanto è pubblico come le carte
      offers: s.offers.map((o) => ({ ...o })), richieste: richiesteDi(s).map((r) => ({ da: r.da, a: r.a, card: r.card, price: r.price })),
      rifiuti: rifiutiDi(s).map((r) => ({ ...r })), last: s.last,
    };
    if (seat != null) v.seat = seat;
    return v;
  },

  /** turn: il mercante solo quando il gioco aspetta la sua scelta (quante carte mettere all'asta). Nel resto della
   *  partita si muovono tutti insieme e il tempo lo tiene il tavolo: con un turno, il tempo per mossa del tavolo avrebbe
   *  messo in vendita una carta del mercante al posto suo. */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'asta' && !s.lot ? s.mercante : null };
    const ranking = s.chips.map((_, i) => i).sort((a, b) => s.chips[b] - s.chips[a] || a - b);
    const winners = ranking.filter((i) => s.chips[i] === s.chips[ranking[0]]);
    return { over: true, turn: null, result: { chips: s.chips.slice(), ranking, winners, draw: winners.length > 1, prizes: s.payouts, split: s.split } };
  },
};
