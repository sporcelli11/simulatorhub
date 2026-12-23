// Tressette · regole tradizionali: in quattro a coppie fisse (posti 0+2 contro 1+3) e in due «con la pesca»
// (tressette in due a metà mazzo, detto anche a pizzico).
// Fonti rilette il 04/12/2026:
//   [P]  https://www.pagat.com/tressette/tressette.html (in quattro)
//   [PS] https://www.pagat.com/tressette/spizzichino.html, sezione «Tressette in Due a Metà Mazzo» (in due)
//   [W]  https://it.wikipedia.org/wiki/Tressette (in quattro e «in due giocatori a pizzico»)
//   [R]  docs/gaming-hub/ricerca/carte-italiane.md, schede 8 e 9
//   [BIB] «La Bibbia del tressette», PDF ospitato da pagat: https://www.pagat.com/docs/bibbia_del_tressette.pdf
//         (citazione da docs/gaming-hub/ricerca/varianti-regionali.md §2.4, letta il 05-06/12/2026)
//
// REGOLE (con la fonte):
// - 40 carte. In quattro 10 a testa, cinque alla volta [P][W]. In due 10 a testa in due pacchetti da cinque; le
//   altre 20 restano coperte: il monte [PS][W].
// - Si gioca in senso antiorario [P][W]: i posti sono in ordine di gioco. Il mazziere gira a ogni smazzata e
//   comincia chi lo segue, cioè chi riceve le carte per primo [P][W]; in due esce l'avversario del mazziere [PS].
//   Alla prima smazzata il mazziere è l'ultimo posto, quindi esce il posto 0. Il modo di formare le coppie (4 e 5 di
//   denari [W], chiamata del tre [P]) qui non serve: i posti li assegna il tavolo.
// - Obbligo di rispondere al seme; chi non ne ha gioca la carta che vuole («piombo») ma non prende [P][W]. In due
//   l'obbligo vale sempre, anche finché c'è il monte [PS: «must play a card of the same suit if possible»; W: «le
//   regole sono le stesse del gioco a coppie»].
// - Nessuna briscola: prende la carta più alta del seme d'uscita; chi prende esce alla mano dopo [P][W].
// - Forza: 3, 2, asso, re, cavallo, fante, 7, 6, 5, 4 [P][W].
// - Punti: asso 1; tre, due, re, cavallo, fante un terzo ciascuno; 4-7 niente; l'ultima presa vale 1 punto; i terzi
//   che avanzano non si contano: 11 punti a smazzata [P][W][PS]. Qui i conti si tengono in terzi e il totale di
//   ciascuna parte si arrotonda per difetto. W toglie i terzi prima di aggiungere l'ultima presa, P e PS dopo:
//   il risultato è sempre lo stesso (le prove lo verificano), e la somma delle due parti fa sempre 11.
// - Accuse («buon gioco», «bongioco») [P][W][PS]: tre assi, tre due o tre tre 3 punti; tutti e quattro 4 punti;
//   napoletana (asso, due e tre dello stesso seme) 3 punti. Una carta può stare in più accuse [P]; più accuse
//   insieme si sommano [W]. Si dice il seme della napoletana e il seme che manca al tris [P]; W: «se si può chiedere
//   dipende dalla zona»: qui si dice sempre, così la TV mostra esattamente l'accusa. I punti delle accuse vanno
//   alla coppia di chi le dichiara, oltre agli 11 della smazzata.
//   QUANDO, in quattro: alla prima presa, al proprio turno, prima di giocare la carta [W: «nella prima mano, di
//   solito al proprio turno»]; P le mette alla fine della prima presa contando anche la carta già giocata: con le
//   carte ricevute il contenuto è lo stesso.
//   QUANDO, in due [PS]: subito prima di giocare alla prima presa, con le 10 carte ricevute; dopo, solo le accuse che
//   comprendono la carta appena pescata, subito (qui: al proprio turno successivo, prima di giocare), anche se
//   contengono carte già accusate; un'accusa non si tiene per dopo. DIVERGENZA: W dice che in due «non si può
//   accusare dopo la terza mano»; si segue PS, che descrive la regola per intero.
//   OBBLIGATORIE O NO: «in alcune zone è obbligatorio accusare, in altre è facoltativo» [W]; PS: «may declare».
//   Variante `accuse`: «obbligatorie» (le segna il tavolo da solo quando il giocatore gioca la carta: nessuno perde
//   punti per distrazione; predefinita), «facoltative» (mossa `accusa`: chi gioca la carta senza accusare ci
//   rinuncia), «no» (si gioca senza accuse [R][W][PS variante]).
// - Segnali di chi esce [P][W]: «busso» (P: chiede al compagno di giocare la sua carta più alta di quel seme e, se
//   prende, di tornare nel seme; W: lo stesso), «volo» o «piombo» (è l'ultima carta di quel seme), «striscio» o
//   «liscio» (ho altre carte di quel seme). Li fa solo chi esce, e solo sul seme della carta d'uscita [W]; sono
//   facoltativi e pubblici: compaiono sulla TV. Volo e striscio dicono un fatto sulla propria mano: il programma
//   accetta solo quelli veri; il busso è una richiesta e si può sempre fare. DIVERGENZA sullo striscio: P «carte
//   basse, dal re in giù», W «altre carte del seme»: si segue W, più largo. P: «lo striscio non è ammesso da tutti»
//   → variante `segnali`: tutti, senza striscio, nessuno. In due niente segnali: W «il busso in due non si può
//   fare», senza compagno gli altri non hanno senso e PS non li cita.
// - Partita: 21 [P]; 21, 31 o 41 secondo la zona [W]; in due 21, 31, 41 o 51 [PS]. Predefinito 31 [W: così
//   nessuno vince in una sola smazzata]. Il punteggio si guarda a fine smazzata: vince chi ha raggiunto il punteggio
//   con più punti dell'altra parte. SCELTA NOSTRA (le fonti non lo dicono): se le due parti sono pari sopra il
//   punteggio si gioca un'altra smazzata, come nella scopa.
// - Chiamarsi fuori [P][W][BIB], variante `fuori`. BIB: «CHIAMATA FUORI: Qualunque giocatore ritenga di aver
//   raggiunto o superato il punteggio prefissato, può chiedere di chiamarsi fuori quando è di mano.» P: «claim to
//   have reached 21 points with the tricks already won up to that point. If the claim is correct that side wins
//   (irrespective of the other side's total) and if it is incorrect they lose.» W: «In alcune regioni (o previo
//   accordo tra i giocatori)». Valori: «no» (predefinito, decisione dell'utente del 06/12/2026, G13 in
//   docs/DECISIONI.md: il tressette di prima non cambia) e «mano»: chi è di mano (tocca a lui e la presa è vuota)
//   ha la mossa `fuori`. DIVERGENZA sul momento: P «at any time», BIB «quando è di mano»: si segue BIB, italiana e
//   più stretta (in un gioco a turni «in ogni momento» vuol dire comunque al proprio turno). Che cosa succede a chi
//   sbaglia lo dice solo P: perde. Vale in 2 e in 4 (BIB «qualunque giocatore»): in 4 parla per la coppia.
//   Il conto (SCELTA NOSTRA dove le fonti tacciono): punti delle smazzate prima, più le carte delle prese già fatte
//   in questa smazzata (in terzi, i terzi che avanzano non contano, l'ultima presa non c'è ancora), più le accuse già
//   fatte; con le accuse «obbligatorie» il tavolo segna prima quelle del giocatore, come se giocasse la carta.
//   La partita finisce subito: vince la parte di chi si chiama fuori se il conto arriva al punteggio, altrimenti
//   l'altra. Nella vista c'è soltanto quello che è successo (chi, con quanti punti, se bastano), a cose fatte.
//
// - Mano povera, variante `manoPovera` (solo in quattro) [MOD] Modiano, «Regole del tressette» (testo Centauria 2020,
//   https://www.modiano.it, letto il 14/12/2026): «Nel caso in cui uno o più giocatori abbiano in mano un valore globale
//   inferiore a 1 punto, tutte le carte vengono ritirate, rimescolate e distribuite di nuovo dallo stesso mazziere… È
//   opportuno che il giocatore privo del punto necessario denunci la situazione prima dell'inizio della prima battuta.»
//   Meno di un punto vuol dire nessun asso e al massimo due carte fra tre, due e figure (meno di 3 terzi). Qui il tavolo
//   se ne accorge da sé e ridà subito (s.ridate conta quante volte, per la regia); nessuno vede le carte di prima.
//   Predefinito «No»: P e PS non la citano, W la scrive in modo ambiguo. In due no: nessuna fonte la descrive e la mano
//   cambia a ogni pescata.
// - Cappotto, variante `cappotto` [BIB]: «Se una coppia subisce un cappotto (non fa punti) non guadagna neanche
//   eventuali punti di buongioco»; lo stesso BetFlag (https://www.betflag.it, letto il 14/12/2026). Qui: la parte che
//   finisce la smazzata con 0 punti di carte (ultima presa compresa) non segna le sue accuse (summary.cappotto).
//   Predefinito «No»: P e W non la citano. Non vale per chi si chiama fuori (la smazzata non è finita).
//
// NON REALIZZATO (varianti o regole che le fonti descrivono, non fatte qui; decisioni del 14/12/2026 in
// docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §5):
// i VALORI di cappotto, stramazzo e simili (P: valgono 2, 3, 6, 8 partite «per una bottiglia di vino»; W: cappotto 17
// punti, «senza fonte»; BetFlag: una partita in più, «mai applicato nei tornei»; BIB: nessun premio): le fonti non
// concordano e contano partite o poste, che qui non ci sono; 4 punti se il compagno ha l'asso che manca al tris (solo W,
// «in altre varianti regionali», senza nota: P, BIB, Modiano e BetFlag tengono l'accusa nella mano di uno solo); codice
// alternativo di segnali (ribusso, «la meglio», «tutto fuori»: solo P per intero); tressette a 36 carte piemontese
// (solo W, senza note: è un altro mazzo); tressette in due «a pizzichino» con i pacchetti scoperti (un altro gioco: PS
// da Lozupone 1981); tressette in tre (col morto: nessuna fonte dice come si contano i punti di ognuno), terziglio, a
// perdere: altri giochi. Modiano dà anche un'altra penalità per chi si chiama fuori a torto (11 punti agli altri e il
// suo punteggio azzerato): qui si segue P (perde).
import { deck40, rankOf, suitOf, IT_SUITS, IT_SUIT_NAMES, perSeme } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
/** Forza di presa per valore (indice = valore): 3, 2, asso, re, cavallo, fante, 7, 6, 5, 4. */
export const STRENGTH = Object.freeze([0, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7]);
/** Valori dal più forte al più debole. */
export const ORDER = Object.freeze([3, 2, 1, 10, 9, 8, 7, 6, 5, 4]);
export const ACCUSE = Object.freeze({ obbligatorie: 'obbligatorie', facoltative: 'facoltative', no: 'no' });
export const SEGNALI = Object.freeze({ tutti: 'busso, striscio, volo', senzaStriscio: 'busso e volo', nessuno: 'nessuno' });
export const FUORI = Object.freeze({ no: 'no', mano: 'mano' });

/** Valore di una carta in terzi di punto: asso 3, tre/due/figure 1, il resto 0. */
export const thirdsOf = (card) => { const r = rankOf(card); return r === 1 ? 3 : (r === 2 || r === 3 || r >= 8) ? 1 : 0; };
export const teamOf = (n, seat) => (n === 4 ? seat % 2 : seat);
const teams = (n) => (n === 4 ? 2 : n);

/** Chi prende: indice dentro trick (carte in ordine di gioco). Conta solo il seme d'uscita. */
export function trickWinner(trick){
  const lead = suitOf(trick[0].card);
  let best = 0;
  for (let i = 1; i < trick.length; i++){
    const c = trick[i].card;
    if (suitOf(c) === lead && STRENGTH[rankOf(c)] > STRENGTH[rankOf(trick[best].card)]) best = i;
  }
  return best;
}

/** Carte che si possono giocare: tutte se si esce o se non si ha il seme d'uscita, altrimenti solo quel seme. */
export function playable(hand, trick){
  if (!trick.length) return hand.slice();
  const lead = suitOf(trick[0].card);
  const same = hand.filter((c) => suitOf(c) === lead);
  return same.length ? same : hand.slice();
}

/** Perché alcune carte sono ferme nel turno di seat (view.vincolo): chi ha il seme d'uscita deve rispondere. Solo se
 *  almeno una carta della mano è ferma; altrimenti null. */
function vincoloOf(s, seat){
  if (s.phase !== 'play' || s.turn !== seat || !s.trick.length) return null;
  const hand = s.hands[seat];
  if (playable(hand, s.trick).length === hand.length) return null;
  return `Devi rispondere a ${IT_SUIT_NAMES[suitOf(s.trick[0].card)]}.`;
}

/**
 * Accuse presenti in una mano. id: 'quattro-<valore>', 'tre-<valore>-<seme che manca>', 'napoletana-<seme>'.
 * Il descrittore non contiene nomi di carte: sulla TV si mostra che cosa è stato dichiarato, come al tavolo.
 */
export function combos(hand){
  const out = [];
  for (const r of [3, 2, 1]){
    const suits = IT_SUITS.filter((s) => hand.includes(`${s}${r}`));
    if (suits.length === 4) out.push({ id: `quattro-${r}`, kind: 'quattro', rank: r, suit: null, points: 4 });
    else if (suits.length === 3){
      const miss = IT_SUITS.find((s) => !suits.includes(s));
      out.push({ id: `tre-${r}-${miss}`, kind: 'tre', rank: r, suit: miss, points: 3 });
    }
  }
  for (const s of IT_SUITS) if ([1, 2, 3].every((r) => hand.includes(`${s}${r}`))) out.push({ id: `napoletana-${s}`, kind: 'napoletana', rank: null, suit: s, points: 3 });
  return out;
}
/** Le carte di un'accusa (per le prove e per il computer). */
export function comboCards(c){
  return c.kind === 'napoletana' ? [1, 2, 3].map((r) => `${c.suit}${r}`) : IT_SUITS.filter((s) => s !== c.suit).map((s) => `${s}${c.rank}`);
}

/** Accuse che il posto può dichiarare adesso (finestra aperta, non ancora dichiarate, con la carta pescata se serve). */
function eligible(s, seat){
  const w = s.acc[seat];
  if (!w || !w.open || s.options.accuse === ACCUSE.no) return [];
  return combos(s.hands[seat]).filter((c) => !w.done.includes(c.id) && (!w.need || comboCards(c).includes(w.need)));
}
function declare(s, seat, c){
  s.accuse.push({ seat, team: teamOf(s.n, seat), kind: c.kind, rank: c.rank, suit: c.suit, points: c.points, trick: s.trickNo });
  s.acc[seat].done.push(c.id);
}

/** Segnali ammessi a chi esce con questa carta (solo in quattro). */
function signalsFor(s, hand, card){
  if (s.n !== 4 || s.options.segnali === SEGNALI.nessuno) return [];
  const more = hand.some((c) => c !== card && suitOf(c) === suitOf(card));
  const out = ['busso'];
  if (more && s.options.segnali === SEGNALI.tutti) out.push('striscio');
  if (!more) out.push('volo');
  return out;
}

/** Punti di una smazzata. won: carte prese per parte; lastTeam: chi ha fatto l'ultima presa; accuse: punti per parte. */
export function scoreDeal({ won, lastTeam, accuse }){
  const thirds = won.map((w) => w.reduce((t, c) => t + thirdsOf(c), 0));
  const cards = thirds.map((t, i) => Math.floor((t + (i === lastTeam ? 3 : 0)) / 3));
  return { thirds, last: lastTeam, cards, accuse: accuse.slice(), points: cards.map((p, i) => p + accuse[i]) };
}

/**
 * Il conto in chiaro a fine smazzata (01-voce-degli-utenti.md §6.1, voce 7): per ogni parte le carte prese divise per
 * seme dalla più forte, quelle che contano (fanno: asso, tre, due, figure), i terzi, se ha fatto l'ultima presa e i
 * punti delle carte (n, quelli del riepilogo); totale: la somma, 11. L'interfaccia lo disegna e non conta niente.
 */
export function contoPrese(won, sum){
  const parti = won.map((w, t) => ({ semi: perSeme(w, (r) => STRENGTH[r]), fanno: w.filter((c) => thirdsOf(c) > 0).sort(),
    n: sum.cards[t], terzi: sum.thirds[t], ultima: sum.last === t }));
  return { unita: 'punti', totale: parti.reduce((t, p) => t + p.n, 0), parti };
}

/** Nuova smazzata: cinque carte alla volta a cominciare da chi segue il mazziere. */
/** Meno di un punto in mano (variante `manoPovera`): meno di 3 terzi, cioè nessun asso e al massimo due fra tre, due e figure. */
export const manoPovera = (hand) => hand.reduce((t, c) => t + thirdsOf(c), 0) < 3;

function newDeal(s, rng){
  const first = (s.dealer + 1) % s.n;
  let stock;
  s.ridate = 0;
  for (;;){
    stock = shuffle(deck40(), rng);
    s.hands = Array.from({ length: s.n }, () => []);
    for (let round = 0; round < 2; round++) for (let k = 0; k < s.n; k++) s.hands[(first + k) % s.n].push(...stock.splice(0, 5));
    // [MOD] una mano sotto un punto: le carte si rimescolano e lo stesso mazziere le ridà (solo in quattro)
    if (!(s.n === 4 && s.options.manoPovera && s.hands.some(manoPovera))) break;
    s.ridate++;
  }
  s.stock = stock;                                          // in quattro è vuoto, in due sono le 20 carte del monte
  s.trick = []; s.trickNo = 0; s.played = []; s.draws = []; s.accuse = []; s.lastTrick = null; s.summary = null;
  s.won = Array.from({ length: teams(s.n) }, () => []);
  s.tricks = Array(teams(s.n)).fill(0);
  s.acc = Array.from({ length: s.n }, () => ({ open: s.options.accuse !== ACCUSE.no, need: null, done: [] }));
  s.phase = 'play'; s.leader = first; s.turn = first;
  s.dealNo++;
  s.rng = rng.state();
}

function finishTrick(s){
  const w = s.trick[trickWinner(s.trick)].seat;
  const cards = s.trick.map((t) => t.card);
  s.won[teamOf(s.n, w)].push(...cards);
  s.tricks[teamOf(s.n, w)]++;
  s.played.push(...cards);
  s.trickNo++;
  s.lastTrick = { cards: s.trick, winner: w, n: s.trickNo };
  s.trick = [];
  s.draws = [];
  // in due: chi prende pesca per primo, ognuno mostra la carta pescata all'altro [PS][W]
  if (s.stock.length) for (let k = 0; k < s.n; k++){
    const seat = (w + k) % s.n, card = s.stock.shift();
    s.hands[seat].push(card);
    s.draws.push({ seat, card });
    if (s.options.accuse !== ACCUSE.no) s.acc[seat] = { open: true, need: card, done: [] };
  }
  s.leader = w; s.turn = w;
  if (s.hands.every((h) => h.length === 0)) finishDeal(s, w);
}

function finishDeal(s, lastWinner){
  const acc = Array(teams(s.n)).fill(0);
  for (const a of s.accuse) acc[a.team] += a.points;
  let sum = scoreDeal({ won: s.won, lastTeam: teamOf(s.n, lastWinner), accuse: acc });
  // [BIB] variante `cappotto`: chi non fa punti di carte non segna le accuse
  const cappotto = s.options.cappotto ? sum.cards.flatMap((p, t) => (p === 0 && acc[t] ? [t] : [])) : [];
  if (cappotto.length) sum = scoreDeal({ won: s.won, lastTeam: teamOf(s.n, lastWinner), accuse: acc.map((p, t) => (cappotto.includes(t) ? 0 : p)) });
  s.scores = s.scores.map((p, i) => p + sum.points[i]);
  s.summary = { ...sum, deal: s.dealNo, tricks: s.tricks.slice(), ...(cappotto.length ? { cappotto } : {}) };
  s.turn = null;
  const top = Math.max(...s.scores);
  const first = s.scores.filter((p) => p === top).length;
  s.phase = top >= s.options.punti && first === 1 ? 'over' : 'smazzata';
}

/** Il conto di chi si chiama fuori: i punti della partita più quelli della smazzata fin qui (prese già fatte, senza
 *  ultima presa, e accuse dichiarate). Chiude la partita. */
function chiamaFuori(s, seat){
  if (s.options.accuse === ACCUSE.obbligatorie) for (const c of eligible(s, seat)) declare(s, seat, c);
  const acc = Array(teams(s.n)).fill(0);
  for (const a of s.accuse) acc[a.team] += a.points;
  const sum = scoreDeal({ won: s.won, lastTeam: -1, accuse: acc });
  s.scores = s.scores.map((p, i) => p + sum.points[i]);
  const team = teamOf(s.n, seat);
  s.fuori = { seat, team, points: s.scores[team], ok: s.scores[team] >= s.options.punti };
  s.summary = { ...sum, deal: s.dealNo, tricks: s.tricks.slice() };
  s.turn = null;
  s.phase = 'over';
}

export default {
  id: 'tressette',
  name: 'Tressette',
  players: { allowed: [2, 4] },
  options: {
    punti: { default: 31, values: [21, 31, 41], advanced: false,
      label: 'Si gioca fino a', names: { 21: '21 punti', 31: '31 punti', 41: '41 punti' },
      help: 'Se si gioca fino a 31, nessuno può vincere con una sola smazzata.' },
    accuse: { default: ACCUSE.obbligatorie, values: [ACCUSE.obbligatorie, ACCUSE.facoltative, ACCUSE.no], advanced: false,
      label: 'Le accuse',
      names: { [ACCUSE.obbligatorie]: 'Le segna il gioco', [ACCUSE.facoltative]: 'Le dichiari tu', [ACCUSE.no]: 'Senza accuse' },
      help: 'Le accuse danno punti in più a chi ha tre assi, tre due, tre tre o la napoletana. Si fanno alla prima presa e, in 2, con la carta appena pescata. Con «Le segna il gioco» le conta il gioco quando giochi la carta. Con «Le dichiari tu» tocchi «Accusa» prima di giocare, altrimenti le perdi.' },
    segnali: { default: SEGNALI.tutti, values: [SEGNALI.tutti, SEGNALI.senzaStriscio, SEGNALI.nessuno], advanced: true, when: { seats: [4] },
      label: 'Segnali al compagno',
      names: { [SEGNALI.tutti]: 'Busso, striscio e volo', [SEGNALI.senzaStriscio]: 'Busso e volo', [SEGNALI.nessuno]: 'Nessuno' },
      help: 'Chi apre la mano può dire al compagno qualcosa sulle sue carte. I segnali si vedono sulla TV, come al tavolo, dove si dicono ad alta voce.' },
    fuori: { default: FUORI.no, values: [FUORI.no, FUORI.mano], advanced: true,
      label: 'Ci si può chiamare fuori?',
      names: { [FUORI.no]: 'No', [FUORI.mano]: 'Sì, quando sei di mano' },
      help: 'Quando sei di mano puoi dire che hai già i punti per vincere (in 4, che li ha la tua coppia). Contano le prese già fatte e le accuse. Se è vero vinci subito, se sbagli perdi.' },
    manoPovera: { default: false, values: [false, true], advanced: true, when: { seats: [4] },
      label: 'Si ridanno le carte se una mano non vale un punto?', names: { false: 'No (regola più comune)', true: 'Sì' },
      help: 'Se qualcuno ha meno di un punto in mano (nessun asso e al massimo due carte fra tre, due e figure), le carte si rimescolano e lo stesso mazziere le ridà.' },
    cappotto: { default: false, values: [false, true], advanced: true,
      label: 'Chi non fa punti perde le accuse?', names: { false: 'No (regola più comune)', true: 'Sì' },
      help: 'Se una parte finisce la smazzata senza punti di carte, subisce il cappotto e non segna nemmeno le sue accuse.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'play', dealer: seats - 1, turn: 0, leader: 0, dealNo: 0,
      stock: [], hands: [], trick: [], trickNo: 0, played: [], draws: [], won: [], tricks: [], lastTrick: null,
      accuse: [], acc: [], scores: Array(teams(seats)).fill(0), summary: null, fuori: null, rng: null };
    newDeal(s, rng);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'smazzata') return [{ type: 'avanti' }];
    if (s.phase !== 'play' || s.turn !== seat) return [];
    const out = [];
    if (s.options.accuse === ACCUSE.facoltative) for (const c of eligible(s, seat)) out.push({ type: 'accusa', combo: c.id });
    if (s.options.fuori === FUORI.mano && !s.trick.length) out.push({ type: 'fuori' });
    const hand = s.hands[seat];
    for (const card of playable(hand, s.trick)){
      out.push({ type: 'gioca', card });
      if (!s.trick.length) for (const segnale of signalsFor(s, hand, card)) out.push({ type: 'gioca', card, segnale });
    }
    return out;
  },

  apply(state, seat, action){
    if (state.phase === 'smazzata'){
      if (action?.type !== 'avanti') throw new RuleError('La mano è finita: ora si danno le carte.');
      const s = structuredClone(state);
      s.dealer = (s.dealer + 1) % s.n;
      newDeal(s, createRng(ZERO_SEED, s.rng));
      return s;
    }
    if (state.phase !== 'play' || state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type === 'accusa'){
      if (state.options.accuse !== ACCUSE.facoltative) throw new RuleError('In questa partita le accuse non si dichiarano.');
      const c = eligible(state, seat).find((x) => x.id === action.combo);
      if (!c) throw new RuleError('Questa accusa ora non si può fare.');
      const s = structuredClone(state);
      declare(s, seat, c);
      return s;
    }
    if (action?.type === 'fuori'){
      if (state.options.fuori !== FUORI.mano) throw new RuleError('In questa partita non ci si chiama fuori.');
      if (state.trick.length) throw new RuleError('Puoi chiamarti fuori solo quando sei di mano.');
      const s = structuredClone(state);
      chiamaFuori(s, seat);
      return s;
    }
    if (action?.type !== 'gioca') throw new RuleError('Questa mossa non esiste nel Tressette.');
    const hand = state.hands[seat];
    if (!hand.includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    if (!playable(hand, state.trick).includes(action.card)) throw new RuleError('Devi rispondere al seme della prima carta, se ce l’hai.', 'seme');
    if (action.segnale !== undefined && (state.trick.length || !signalsFor(state, hand, action.card).includes(action.segnale))) throw new RuleError('Questo segnale ora non si può fare.');
    const s = structuredClone(state);
    if (s.options.accuse === ACCUSE.obbligatorie) for (const c of eligible(s, seat)) declare(s, seat, c);
    s.acc[seat] = { open: false, need: null, done: [] };     // giocata la carta, la finestra delle accuse si chiude
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    s.trick.push(action.segnale ? { seat, card: action.card, segnale: action.segnale } : { seat, card: action.card });
    if (s.trick.length === s.n) finishTrick(s);
    else s.turn = (seat + 1) % s.n;
    return s;
  },

  /**
   * seat null = tavolo comune (TV): nessuna carta in mano, mai il monte, le prese per parte o il generatore.
   * played: carte delle prese già chiuse in questa smazzata (le hanno viste tutti). draws: in due, le carte appena
   * pescate, che per regola si mostrano. accuse: ciò che è stato dichiarato. pending: solo nella vista del
   * giocatore, le accuse che il tavolo segnerà quando gioca la carta (variante «obbligatorie»). vincolo: una frase
   * («Devi rispondere a coppe.») solo per chi è di turno e ha carte ferme; per tutti gli altri null. conto: a fine
   * smazzata le prese di ogni parte in chiaro (contoPrese); durante la smazzata null.
   */
  view(s, seat){
    const v = {
      phase: s.phase, turn: s.turn, leader: s.leader, dealer: s.dealer, seats: s.n, deal: s.dealNo, ridate: s.ridate || 0,
      trick: s.trick, lastTrick: s.lastTrick, trickNo: s.trickNo, tricksPerDeal: 40 / s.n,
      handCounts: s.hands.map((h) => h.length), stockCount: s.stock.length,
      tricks: s.tricks, played: s.played, draws: s.draws, accuse: s.accuse,
      scores: s.scores, target: s.options.punti, options: s.options,
      teams: Array.from({ length: s.n }, (_, i) => teamOf(s.n, i)),
      summary: s.phase === 'play' ? null : s.summary,
      conto: s.phase === 'play' || !s.summary ? null : contoPrese(s.won, s.summary),
      vincolo: seat != null ? vincoloOf(s, seat) : null,
      fuori: s.fuori || null,
    };
    if (seat != null){
      v.seat = seat; v.hand = s.hands[seat];
      v.pending = s.phase === 'play' && s.options.accuse === ACCUSE.obbligatorie
        ? eligible(s, seat).map(({ id, kind, rank, suit, points }) => ({ id, kind, rank, suit, points })) : [];
    }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'play' ? s.turn : null };
    if (s.fuori) return { over: true, turn: null, result: { points: s.scores, winners: [s.fuori.ok ? s.fuori.team : 1 - s.fuori.team], draw: false, deals: s.dealNo } };
    const top = Math.max(...s.scores);
    return { over: true, turn: null, result: { points: s.scores, winners: [s.scores.indexOf(top)], draw: false, deals: s.dealNo } };
  },
};
