// Sette e mezzo · regole tradizionali (da 2 a 12 giocatori, uno tiene il banco).
// Fonti lette il 03/12/2026: https://www.pagat.com/banking/sette_e_mezzo.html (regole italiane) e
// https://it.wikipedia.org/wiki/Sette_e_mezzo ; scheda 35 di docs/gaming-hub/ricerca/carte-italiane.md.
//
// 40 carte; asso 1, dal 2 al 7 il loro numero, figure mezzo punto. La «matta» è il re di denari: vale mezzo oppure
// un intero da 1 a 7, a scelta di chi la tiene (qui: sempre il valore più conveniente senza sballare).
// Una carta coperta a testa, banco compreso. Ognuno mette la posta, poi a turno (dal primo dopo il banco) chiede carta
// (scoperta) o sta. Chi supera 7 e mezzo sballa, scopre le carte e il banco ritira subito la posta; chi fa 7 e
// mezzo scopre le carte e si ferma. Per ultimo il banco scopre la sua carta e gioca. Il banco che sballa paga tutti i
// rimasti; altrimenti incassa da chi ha un punto pari o inferiore (a parità vince il banco) e paga alla pari chi ha
// di più. Sette e mezzo «reale» (o legittimo, d'emblée): fatto con due carte, un sette e una figura (o con la matta).
// Batte il sette e mezzo fatto con più carte, è pagato il doppio e dà il banco a chi lo fa, salvo che lo abbia anche
// il banco (allora vale la parità). Se lo fanno in più, il banco va al primo in ordine di gioco (pagat).
//
// DOVE LE FONTI DIFFERISCONO (scelta fatta → variante, se c'è):
// - Quando si punta (solo con la posta libera, vedi sotto): pagat (regola base) prima di ricevere la carta; uso
//   italiano corrente dopo averla guardata. Parametro interno `puntata`, predefinito: dopo.
// - Parità con il banco: pagat «the dealer wins all ties», Wikipedia incassa da chi ha «inferiore o uguale»: vince il
//   banco (predefinito). Variante `pari`: i «pari rimborsati» della scheda 35 (varianti): nessuno cede il gettone.
// - Matta da sola: Wikipedia «da sola vale mezzo punto»; pagat non pone il limite. Predefinito: da 1 a 7. Variante.
// - Reale: pagat un sette e una figura qualsiasi; Wikipedia dello stesso seme (o matta e figura). Variante.
// - Banco con il reale: pagat incassa la posta semplice da chi ha pari o meno; Wikipedia incassa il doppio. Qui pagat
//   (il doppio potrebbe superare le monete di chi paga). NON c'è la variante.
// - Più reali: pagat banco al primo in ordine di gioco; Wikipedia a quello del seme più alto. Qui pagat.
// - Wikipedia: il 7 e mezzo del banco con più carte batte il reale fatto con la matta. Qui no (pagat: il reale
//   batte sempre il 7 e mezzo con più carte).
// - Rimescolata: pagat mescola e taglia a ogni mano; Wikipedia non lo dice (cita solo il banco che passa «a mazzo
//   esaurito» quando il reale non è pagato doppio). Qui: mazzo intero rimescolato a ogni mano.
// - Cambiare la prima carta (3 o 4), variante `cambio`. Wikipedia (riletta il 06/12/2026, copia della pagina del
//   08/04/2025), in tre punti diversi: «Se la prima carta distribuita dal mazziere è un 4, se ne può chiedere la
//   sostituzione;», tra le regole opzionali «se si riceve come prima carta un 4, si può scegliere se cambiare carta o
//   tenere il 4, a proprio piacimento.» e «In alcune
//   varianti di gioco se uno o più giocatori possiedono come prima carta o ricevono da una chiamata un 3 o un 4 hanno la possibilità di "bruciare" la
//   loro carta all'inizio del gioco, ossia mostrarla al banco che dovrà prenderla e annullarla cedendo ai giocatori
//   un'altra carta. Il giocatore non è obbligato a bruciare sempre i 3 o i 4, ma nel caso in cui lo volesse fare può
//   autonomamente agire in tale maniera poiché ha la libertà di bruciare tali carte ogni volta che vuole.» pagat:
//   «Some allow a player whose initial face down card is a 4 to exchange it, receiving a new card from the dealer
//   when his turn comes.»
//   SCELTA NOSTRA: si cambia solo la prima carta (quella coperta), anche con «Il 3 e il 4». Il 3 o il 4 «ricevuto da
//   una chiamata» (la carta scoperta chiesta al banco) non si cambia, perché la fonte non dice quando: la stessa frase
//   dice «all'inizio del gioco», la frase dopo «ogni volta che vuole». E non dice che cosa succede se quel 3 o 4 fa
//   sballare: qui chi sballa scopre subito le carte e il banco ritira subito il gettone, quindi servirebbe una regola
//   che la fonte non dà. pagat e le prime due frasi di Wikipedia parlano solo della prima carta.
//   Valori: «no» (predefinito: per tutte e due le fonti è una variante), «solo il 4», «il 3 e il 4». Mossa `cambia`:
//   al proprio turno, prima di chiedere carta, solo per i giocatori (le fonti parlano di giocatori che ricevono la
//   carta dal banco: il banco non cambia), solo con il 3 o il 4 come carta coperta e con il mazzo non finito. La carta
//   nuova arriva dal mazzo e prende il posto di quella coperta: resta coperta come lei (pagat dice «a new card», senza
//   scoprirla). SCELTA DI PROGETTO sulla carta cambiata (le fonti non parlano degli altri giocatori): si mette da
//   parte, la vedono chi l'ha cambiata e il banco (Wikipedia: «mostrarla al banco»); gli altri giocatori e la TV
//   sanno solo che c'è stato un cambio (si fa davanti a tutti) e la vedono scoperta a fine mano, come le carte coperte.
//   Fonti: docs/gaming-hub/ricerca/varianti-regionali.md §2.8 e §4.1 n. 9.
// - Chi tiene il banco, variante `giroBanco` (22/12/2026, docs/gaming-hub/rinnovo/giochi/sette-e-mezzo.md, proposta 3).
//   Per pagat e Wikipedia italiana il banco passa con il reale (Wikipedia anche «a mazzo esaurito», che qui non arriva
//   mai: si rimescola a ogni mano). Che passi a ogni mano, nel verso del gioco, lo dicono Wikipedia inglese e Agimeg
//   (letti solo negli estratti del motore di ricerca). Valori: «con il reale» (predefinito), «a ogni mano».
//   SCELTE NOSTRE per «a ogni mano» (le fonti non le precisano): il reale vale sempre doppio ma non sposta il banco; chi
//   è senza gettoni si salta; le mani scelte sono un minimo e si finisce il giro, così chi è ancora in gioco ha tenuto
//   il banco tante volte quante gli altri (in 4 «10 mani» diventano 12).
// - Varianti delle fonti NON realizzate: coppia di sette pagata tripla, asso a mezzo punto,
//   banco che passa a mazzo finito, banco venduto, carte chieste coperte (Spagna).
//
// ADATTAMENTI DEL PROGETTO (non sono regole tradizionali, le fonti non ne parlano):
// - NESSUN GIOCO D'AZZARDO (decisione dell'utente del 03/12/2026: «non bisogna puntare al momento, ipotizza solo
//   delle monete virtuali»). La posta è FISSA: ogni giocatore mette da solo 1 moneta virtuale a mano, non c'è la
//   fase delle puntate e la mano comincia dal giro dei giocatori. Le monete non hanno alcun valore, non si comprano e
//   non si vincono: servono solo a fare la classifica. Ognuno parte con lo stesso numero di monete.
//   La posta libera (fase «puntate», mossa `punta`, da 1 al massimo) resta nel motore ma NON è tra le varianti che si
//   possono scegliere: parametri interni `posta: 'libera'`, `puntataMassima`, `puntata`, passati solo dalle prove
//   chiamando setup() direttamente (createMatch li rifiuta perché non sono in `options`).
// - Chi resta senza monete esce dal giro e guarda. Se resta senza il banco, il banco passa al primo dopo di lui che
//   ne ha ancora. Il banco paga finché ha monete, in ordine di gioco: chi viene dopo può ricevere meno del dovuto
//   («banco saltato»). Così le monete non vanno mai sotto zero e il totale non cambia mai.
// - Se il mazzo finisce durante una mano (raro, con molti giocatori) non si può più chiedere carta.
// - La partita finisce dopo il numero di mani scelto, quando resta un solo giocatore con le monete, oppure quando
//   il banco o il capotavola (posto 0) la chiudono dal riepilogo di una mano. Classifica per monete.
// - La mano nuova parte da sola (rules.automatica): finita la resa dei conti restano circa 6 secondi per leggere, poi il
//   tavolo fa «avanti» al posto del banco. Prima si aspettava un tocco di chi tiene il banco, e se quello era lontano
//   dal telefono si fermavano tutti.
// Posti in ordine di gioco (0, 1, 2…): dal vivo si gira in senso antiorario, cominciando alla destra del banco.
import { deck40, rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

export const MATTA = 'D10';
export const TARGET = 7.5;
const ZERO_SEED = '0'.repeat(32);
const BET_STEPS = [1, 2, 5, 10, 20, 50];
const OPT = {
  pariRimborso: 'nessuno paga',
  stessoSeme: 'sette e figura dello stesso seme',
  prima: 'prima di vedere la carta',
  mattaMezzo: 'mezzo punto',
  libera: 'libera',
};
const FIXED_STAKE = 1;
export const GIRO = Object.freeze({ reale: 'con il reale', mano: 'a ogni mano' });
const giroMano = (s) => s.options.giroBanco === GIRO.mano;               // le partite salvate prima non hanno l'opzione
export const CAMBIO = Object.freeze({ no: 'no', quattro: 'solo il 4', treQuattro: 'il 3 e il 4' });
/** Il posto può cambiare la sua carta coperta adesso (variante `cambio`)? */
function canSwap(s, seat){
  const opt = s.options.cambio || CAMBIO.no;
  if (opt === CAMBIO.no || s.phase !== 'giro' || s.turn !== seat || seat === s.banco || !s.stock.length) return false;
  const h = s.hands[seat];
  if (!h || h.cards.length !== 1 || h.bruciata) return false;
  const r = rankOf(h.cards[0]);
  return r === 4 || (r === 3 && opt === CAMBIO.treQuattro);
}
const free = (s) => s.options.posta === OPT.libera;

const plain = (card) => (rankOf(card) <= 7 ? rankOf(card) : 0.5);

/** Punti di una mano: la matta prende il valore più conveniente. mattaSolaMezzo: variante «da sola vale mezzo». */
export function handValue(cards, mattaSolaMezzo = false){
  const others = cards.filter((c) => c !== MATTA);
  const sum = others.reduce((t, c) => t + plain(c), 0);
  if (others.length === cards.length) return sum;
  if (!others.length && mattaSolaMezzo) return 0.5;
  const whole = Math.min(7, Math.floor(TARGET - sum));
  return sum + (whole >= 1 ? whole : 0.5);
}

/** Sette e mezzo reale: due carte sole. stessoSeme: variante (la matta sta con ogni seme). */
export function isReale(cards, stessoSeme = false){
  if (cards.length !== 2 || handValue(cards) !== TARGET) return false;
  return !stessoSeme || cards.includes(MATTA) || suitOf(cards[0]) === suitOf(cards[1]);
}

const soloMezzo = (s) => s.options.mattaDaSola === OPT.mattaMezzo;
const valueOf = (s, cards) => handValue(cards, soloMezzo(s));
const realeOf = (s, cards) => isReale(cards, s.options.reale === OPT.stessoSeme);
/** Forza di una mano nel confronto: sballato −1, punti, reale 8. */
const strength = (s, h) => (h.state === 'sballato' ? -1 : realeOf(s, h.cards) ? 8 : valueOf(s, h.cards));
const alive = (s) => s.chips.reduce((t, c) => t + (c > 0 ? 1 : 0), 0);
/** Banco che gira: chi ha ancora gettoni ha tenuto il banco tante volte quante gli altri? */
const giroPari = (chips, tenuto) => { const v = tenuto.filter((_, i) => chips[i] > 0); return v.every((x) => x === v[0]); };
const lastHand = (s) => alive(s) < 2
  || (s.options.mani > 0 && s.hand >= s.options.mani && (!giroMano(s) || giroPari(s.chips, s.tenuto)));
/** Il primo dopo il posto b, nel verso del gioco, che ha ancora gettoni. */
const dopo = (s, b) => { do b = (b + 1) % s.n; while (s.chips[b] <= 0); return b; };
/** Quante mani dura la partita (0: finché volete). Con il banco che gira si finisce il giro: si contano le mani che
 *  mancano, se nessun altro resta senza gettoni. */
function maniTotali(s){
  const { mani } = s.options;
  if (!mani || !giroMano(s) || alive(s) < 2) return mani;
  const tenuto = s.tenuto.slice();
  let b = s.banco, h = s.hand;
  while (h < mani || !giroPari(s.chips, tenuto)){ b = dopo(s, b); tenuto[b]++; h++; }
  return h;
}

// ---- I tempi del tavolo (ms). Li sa il motore perché servono in due posti: agli schermi, che muovono le carte, e al
// tavolo, che fa aspettare i computer finché tutti hanno visto. Un tempo dice qualcosa a chi guarda: per questo dipende
// solo da ciò che tutti vedono già.
/**
 * Quanto ci mette a sfilarsi una carta chiesta. Più lunga quando si rischia: 5 punti scoperti o più, o la quarta carta.
 * aperti: i punti già scoperti PRIMA della carta; carte: quante ne aveva chi chiede. Mai la carta coperta né quella che
 * arriva: chi guarda l'orologio non deve poter indovinare niente. Con tanti giocatori è più corta.
 */
export function tempoCarta({ aperti = 0, carte = 1, posti = 2 } = {}){
  const rischia = aperti >= 5 || carte >= 3;
  return posti < 8 ? (rischia ? 1500 : 900) : (rischia ? 1000 : 600);
}
/** Finita la sfilata: quanto ci vuole a vedere la carta girata. */
export const SCOPERTA = 300;
/** Fra una mano e l'altra: le carte vecchie se ne vanno prima che si diano le nuove. */
export const RACCOLTA = 700;
/**
 * La resa dei conti: prima il banco da solo (inizio), poi un posto ogni `passo` in ordine di gioco, quanti che siano:
 * al massimo 3,5 secondi anche in 12 (REGOLA della decisione SEM-2). posti: quanti giocatori vanno ancora regolati (chi
 * ha sballato ha già dato il suo gettone).
 */
export function tempiResa(posti){
  const inizio = 900, uno = 600, passo = posti > 1 ? Math.min(500, Math.floor(2000 / posti)) : 0;
  return { inizio, passo, uno, fine: posti > 0 ? inizio + passo * (posti - 1) + uno : inizio };
}
/** Chi si regola alla resa dei conti, in ordine di gioco. */
const daRegolare = (s) => s.order.filter((p) => s.hands[p].state !== 'sballato');
/** I punti già scoperti per tutti di un posto, contati carta per carta (la matta mezzo): chi ha la prima carta girata
 *  (il banco quando tocca a lui) la conta. */
const scoperti = (h) => (h.shown ? h.cards : h.cards.slice(1)).reduce((t, c) => t + plain(c), 0);
/** Segna l'ultima mossa del tavolo, per gli schermi (la carta che si sfila) e per i tempi. n la rende unica nella
 *  partita: chi si ricollega non rivede una carta vecchia. Le partite salvate prima non hanno il campo. */
function segna(s, seat, type){
  const h = s.hands[seat];
  s.mossa = { n: (s.mossa?.n ?? 0) + 1, seat, type,
    ms: type === 'carta' ? tempoCarta({ aperti: scoperti(h), carte: h.cards.length, posti: s.n }) : 0 };
}

/** Puntate possibili: 1, 2, 5, 10… fino al massimo scelto e alle monete che si hanno (il tetto è sempre compreso). */
export function betChoices(max, chips){
  const cap = Math.min(max, chips);
  if (cap < 1) return [];
  const out = BET_STEPS.filter((x) => x <= cap);
  if (!out.includes(cap)) out.push(cap);
  return out;
}

function deal(s){
  const rng = createRng(ZERO_SEED, s.rng);
  s.stock = shuffle(deck40(), rng);
  s.rng = rng.state();
  s.order = [];
  for (let k = 1; k < s.n; k++){ const p = (s.banco + k) % s.n; if (s.chips[p] > 0) s.order.push(p); }
  s.hands = Array(s.n).fill(null);
  for (const p of [...s.order, s.banco]) s.hands[p] = { cards: [s.stock.shift()], state: 'gioca', shown: false };
  s.bets = Array(s.n).fill(null);
  s.deltas = Array(s.n).fill(0);
  s.summary = null;
  (s.tenuto ||= Array(s.n).fill(0))[s.banco]++;                          // quante volte ognuno ha tenuto il banco
  if (free(s)){ s.phase = 'puntate'; s.turn = null; return; }
  for (const p of s.order) s.bets[p] = FIXED_STAKE;                      // posta fissa: una moneta a testa, senza puntare
  s.phase = 'giro'; s.turn = s.order[0];
}

function move(s, from, to, amount){
  s.chips[from] -= amount; s.chips[to] += amount;
  s.deltas[from] -= amount; s.deltas[to] += amount;
}

function settle(s){
  const b = s.banco, bank = strength(s, s.hands[b]);
  const pariRimborso = s.options.pari === OPT.pariRimborso;
  const esiti = Array(s.n).fill(null);
  const winners = [];
  for (const p of s.order){
    const h = s.hands[p];
    if (h.state === 'sballato'){ esiti[p] = 'sballato'; continue; }      // già pagato al momento dello sballo
    const mine = strength(s, h);
    if (mine > bank) winners.push(p);
    else if (mine === bank && pariRimborso) esiti[p] = 'pari';
    else { esiti[p] = 'perde'; move(s, p, b, s.bets[p]); }
  }
  let saltato = false, passa = null;
  for (const p of winners){                                             // il banco paga in ordine di gioco, finché ne ha
    const reale = realeOf(s, s.hands[p].cards);
    const due = s.bets[p] * (reale ? 2 : 1);
    const paid = Math.min(due, s.chips[b]);
    if (paid < due) saltato = true;
    move(s, b, p, paid);
    esiti[p] = reale ? 'doppio' : 'vince';
    if (reale && passa == null && !giroMano(s)) passa = p;               // con il banco che gira il reale non lo sposta
  }
  s.summary = { banco: b, deltas: s.deltas.slice(), esiti, passa, saltato };
  s.summary.prossimo = lastHand(s) ? null : prossimoBanco(s);            // chi tiene il banco nella mano nuova
  s.phase = 'riepilogo'; s.turn = null;
}

/** Chi tiene il banco nella mano dopo: chi ha fatto il reale, o chi lo teneva; se è senza gettoni, il primo dopo di lui
 *  che ne ha. Con «a ogni mano» il primo dopo chi lo teneva. */
function prossimoBanco(s){
  if (giroMano(s)) return dopo(s, s.banco);
  const b = s.summary.passa ?? s.banco;
  return s.chips[b] > 0 ? b : dopo(s, b);
}

/** Dopo la mossa del posto `seat` nel giro: il prossimo giocatore, poi il banco (se qualcuno è rimasto in gioco). */
function advance(s, seat){
  const next = s.order[s.order.indexOf(seat) + 1];
  if (next != null){ s.turn = next; return; }
  if (s.order.some((p) => s.hands[p].state !== 'sballato')){
    s.phase = 'banco'; s.turn = s.banco; s.hands[s.banco].shown = true;
  } else { s.hands[s.banco].state = 'sta'; settle(s); }                  // tutti sballati: il banco non gioca
}

const ACTIONS = { carta: true, sto: true };

export default {
  id: 'sette-e-mezzo',
  name: 'Sette e mezzo',
  players: { min: 2, max: 12 },
  rotateDeal: false,          // il primo banco è il posto 0 (il capotavola); poi passa secondo le regole
  options: {
    // La chiave interna resta `monete` (stati salvati e prove); nei testi sono «gettoni» (CLAUDE.md: mai denaro).
    monete: { default: 20, values: [10, 20, 50], advanced: false,
      label: 'Gettoni a testa', names: { 10: '10 gettoni', 20: '20 gettoni', 50: '50 gettoni' },
      help: 'Sono gettoni di gioco, senza valore: a ogni mano ne metti uno. Servono solo per la classifica.' },
    mani: { default: 10, values: [10, 20, 0], advanced: false,
      label: 'Quante mani?', names: { 10: '10 mani', 20: '20 mani', 0: 'Finché volete' },
      help: 'Con «Finché volete» è il banco o il capotavola a chiudere la partita, dal riepilogo di una mano.' },
    giroBanco: { default: GIRO.reale, values: [GIRO.reale, GIRO.mano], advanced: false,
      label: 'Chi tiene il banco?', names: { [GIRO.reale]: 'Passa con il reale', [GIRO.mano]: 'Passa a ogni mano' },
      help: 'Con «Passa a ogni mano» il banco va ogni volta al giocatore successivo, e alla fine tutti lo hanno tenuto le stesse volte. Il reale vale sempre doppio.' },
    pari: { default: 'vince il banco', values: ['vince il banco', OPT.pariRimborso], advanced: true,
      label: 'In caso di parità con il banco', names: { 'vince il banco': 'Vince il banco', [OPT.pariRimborso]: 'Ognuno tiene il suo gettone' },
      help: 'Se fai gli stessi punti del banco, di solito vince il banco. Con l’altra scelta ognuno tiene il suo gettone.' },
    reale: { default: 'sette e figura', values: ['sette e figura', OPT.stessoSeme], advanced: true,
      label: 'Sette e mezzo reale', names: { 'sette e figura': 'Sette e una figura', [OPT.stessoSeme]: 'Sette e figura dello stesso seme' },
      help: 'Il reale è un sette e mezzo fatto con due carte. Vale doppio e, se il banco passa con il reale, chi lo fa prende il banco.' },
    mattaDaSola: { default: 'da 1 a 7', values: ['da 1 a 7', OPT.mattaMezzo], advanced: true,
      label: 'La matta da sola vale', names: { 'da 1 a 7': 'Da 1 a 7', [OPT.mattaMezzo]: 'Mezzo punto' },
      help: 'Se il re di denari è la tua unica carta, può valere quanto ti conviene oppure solo mezzo punto.' },
    cambio: { default: CAMBIO.no, values: [CAMBIO.no, CAMBIO.quattro, CAMBIO.treQuattro], advanced: true,
      label: 'Si può cambiare la prima carta se è un 3 o un 4?', names: { [CAMBIO.no]: 'No', [CAMBIO.quattro]: 'Solo il 4', [CAMBIO.treQuattro]: 'Il 3 e il 4' },
      help: 'Se la tua carta coperta è un quattro (o un tre), al tuo turno puoi cambiarla con una del mazzo, prima di chiedere carta. La carta che cambi la vede solo il banco, gli altri la vedono a fine mano.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'puntate', hand: 1, banco: 0, turn: null,
      chips: Array(seats).fill(options.monete), rng: rng.state(),
      stock: [], order: [], hands: [], bets: [], deltas: [], summary: null, tenuto: null, mossa: null };
    deal(s);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'puntate'){
      if (!s.order.includes(seat) || s.bets[seat] != null) return [];
      return betChoices(s.options.puntataMassima ?? 10, s.chips[seat]).map((amount) => ({ type: 'punta', amount }));
    }
    if (s.phase === 'giro' || s.phase === 'banco'){
      if (s.turn !== seat) return [];
      const out = s.stock.length ? [{ type: 'carta' }, { type: 'sto' }] : [{ type: 'sto' }];
      if (canSwap(s, seat)) out.push({ type: 'cambia' });
      return out;
    }
    if (s.phase === 'riepilogo'){
      const out = seat === s.banco ? [{ type: 'avanti' }] : [];
      if (seat === s.banco || seat === 0) out.push({ type: 'chiudi' });
      return out;
    }
    return [];
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    const s = structuredClone(state);

    if (type === 'punta'){
      if (s.phase !== 'puntate') throw new RuleError('Ora non si mettono gettoni.', 'turno');
      if (!s.order.includes(seat)) throw new RuleError('In questa mano non metti gettoni.', 'turno');
      if (s.bets[seat] != null) throw new RuleError('Hai già messo i tuoi gettoni.');
      if (!betChoices(s.options.puntataMassima ?? 10, s.chips[seat]).includes(action.amount)) throw new RuleError('Scegli tra i gettoni proposti.');
      s.bets[seat] = action.amount;
      if (s.order.every((p) => s.bets[p] != null)){ s.phase = 'giro'; s.turn = s.order[0]; }
      return s;
    }

    if (type === 'cambia'){
      if (!canSwap(s, seat)) throw new RuleError('Ora non puoi cambiare la carta.');
      const h = s.hands[seat];
      segna(s, seat, 'cambia');
      h.bruciata = h.cards[0];
      h.cards[0] = s.stock.shift();
      return s;
    }

    if (ACTIONS[type]){
      if ((s.phase !== 'giro' && s.phase !== 'banco') || s.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
      const h = s.hands[seat], banker = s.phase === 'banco';
      if (type === 'carta' && !s.stock.length) throw new RuleError('Il mazzo è finito: non si chiedono altre carte.');
      segna(s, seat, type);                                              // prima della carta: il tempo non la conosce
      if (type === 'carta'){
        h.cards.push(s.stock.shift());
        const total = valueOf(s, h.cards);
        if (total < TARGET) return s;                                   // può chiedere ancora
        h.shown = true;
        h.state = total > TARGET ? 'sballato' : 'settemezzo';
        if (h.state === 'sballato' && !banker) move(s, seat, s.banco, s.bets[seat]);   // il banco ritira subito
      } else h.state = 'sta';
      if (banker) settle(s); else advance(s, seat);
      return s;
    }

    if (type === 'avanti' || type === 'chiudi'){
      if (s.phase !== 'riepilogo') throw new RuleError('La mano non è ancora finita.', 'turno');
      if (type === 'avanti' && seat !== s.banco) throw new RuleError('Le carte della prossima mano le dà il banco.', 'turno');
      if (type === 'chiudi' && seat !== s.banco && seat !== 0) throw new RuleError('La partita la chiude il banco o il capotavola.', 'turno');
      if (type === 'chiudi' || lastHand(s)){ s.phase = 'over'; s.turn = null; return s; }
      const b = prossimoBanco(s);
      segna(s, seat, 'avanti');                                          // seat: chi teneva il banco fino a qui
      s.banco = b; s.hand++;
      deal(s);
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Sette e mezzo.');
  },

  /**
   * Quanto dura ciò che gli schermi mostrano dopo l'ultima mossa (ms): finché non è finito i computer non muovono e il
   * tempo per la mano nuova non parte. Solo da fatti che tutti vedono: la carta che si sfila, lo sballo e il sette e
   * mezzo (che si scoprono), il banco che gira la sua carta, la resa dei conti, il banco che passa.
   */
  pausa(s){
    const m = s.mossa;
    if (!m || s.phase === 'over') return 0;
    const carta = m.type === 'carta' ? m.ms + SCOPERTA : 0;
    if (s.phase === 'riepilogo') return carta + tempiResa(daRegolare(s).length).fine;
    if (m.type === 'avanti') return m.seat === s.banco ? RACCOLTA : RACCOLTA + 800;   // le carte vecchie se ne vanno; il banco passa
    if (carta) return carta + (['sballato', 'settemezzo'].includes(s.hands[m.seat].state) ? 1200 : 0);
    return s.phase === 'banco' ? 900 : 0;                                // il banco gira la sua carta prima di giocare
  },

  /** La mano nuova parte da sola, un po' dopo la resa dei conti (`pausa` si aggiunge da sé: table.js). conPersone: se si
   *  scollegano tutti il tavolo aspetta. «Chiudi la partita» resta al banco e al capotavola. */
  automatica(s){
    return s.phase === 'riepilogo' ? { seat: s.banco, action: { type: 'avanti' }, ms: 6000, chiave: `mano ${s.hand}`, conPersone: true } : null;
  },

  /** seat null = tavolo comune (TV): nessuna carta coperta. A fine mano le carte coperte si scoprono per tutti. */
  view(s, seat){
    const open = s.phase === 'riepilogo' || s.phase === 'over';
    const blind = s.phase === 'puntate' && s.options.puntata === OPT.prima;   // si punta senza aver visto la carta
    const players = s.hands.map((h, i) => {
      if (!h) return { in: false, cards: [], state: 'fuori', total: null, open: 0, reale: false, cambiata: false, bruciata: null, mattaAperta: false, mattaVale: null };
      const see = open || h.shown || (i === seat && !blind);
      const up = h.cards.slice(1);
      // la carta cambiata (variante `cambio`): la vedono chi l'ha cambiata e il banco; gli altri a fine mano
      const burnt = h.bruciata && (open || i === seat || (seat != null && seat === s.banco)) ? h.bruciata : null;
      const altre = h.cards.filter((c) => c !== MATTA), total = see ? valueOf(s, h.cards) : null;
      return { in: true, cards: see ? h.cards.slice() : [null, ...up], state: h.state, cambiata: !!h.bruciata, bruciata: burnt,
        total,                                                           // null: c'è una carta coperta che non puoi vedere
        // punti delle sole carte scoperte, senza la matta: quanto vale dipende dalla coperta, e quella non la vedi
        open: up.reduce((t, c) => t + (c === MATTA ? 0 : plain(c)), 0), mattaAperta: up.includes(MATTA),
        // quanto vale la matta in questa mano: solo a chi vede tutta la mano, altrimenti direbbe la carta coperta
        mattaVale: see && altre.length < h.cards.length ? total - altre.reduce((t, c) => t + plain(c), 0) : null,
        reale: see && realeOf(s, h.cards) };
    });
    const v = {
      phase: s.phase, posta: free(s) ? 'libera' : 'fissa', seats: s.n, hand: s.hand, hands: maniTotali(s), last: lastHand(s),
      banco: s.banco, turn: s.turn, order: s.order,
      chips: s.chips, bets: s.bets, deltas: s.deltas,
      waiting: s.phase === 'puntate' ? s.order.filter((p) => s.bets[p] == null) : [],
      stockCount: s.stock.length, players, summary: s.summary, mossa: s.mossa ?? null,
    };
    if (seat != null) v.seat = seat;
    // mentre gioca il banco (a carte scoperte) chi è rimasto in gioco sa a che punto è contro di lui. Solo nella propria
    // vista: detto a tutti, direbbe la carta coperta
    const io = seat != null && s.phase === 'banco' && s.order.includes(seat) ? s.hands[seat] : null;
    if (io && io.state !== 'sballato'){
      const b = s.hands[s.banco], mia = strength(s, io), sua = strength(s, b);
      v.confronto = { banco: valueOf(s, b.cards), tu: valueOf(s, io.cards),
        esito: mia > sua ? 'vinci' : mia === sua && s.options.pari === OPT.pariRimborso ? 'pari' : 'perdi' };
    }
    return v;
  },

  /** In fase di puntate tutti puntano insieme: turn indica il primo che manca (serve a far puntare il computer). */
  status(s){
    if (s.phase !== 'over'){
      const turn = s.phase === 'puntate' ? (s.order.find((p) => s.bets[p] == null) ?? null) : s.phase === 'riepilogo' ? s.banco : s.turn;
      return { over: false, turn };
    }
    const ranking = s.chips.map((_, i) => i).sort((a, b) => s.chips[b] - s.chips[a] || a - b);
    const winners = ranking.filter((i) => s.chips[i] === s.chips[ranking[0]]);
    return { over: true, turn: null, result: { chips: s.chips, ranking, winners, draw: winners.length > 1, hands: s.hand } };
  },
};
