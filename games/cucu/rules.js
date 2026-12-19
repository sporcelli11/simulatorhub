// Cucù · gioco delle feste a eliminazione, una carta a testa (da 3 a 20 giocatori, mazzo italiano da 40).
// Fonti lette il 04/12/2026: https://it.wikipedia.org/wiki/Cucù_(gioco_di_carte) (testo integrale della voce) ·
// https://www.pagat.com/cuckoo/ e https://www.pagat.com/cuckoo/cuckoo.html (lo stesso gioco con le carte francesi) ·
// https://www.pagat.com/cuckoo/cucu.html (il cucù con il mazzo dedicato di Campli: NON è questo gioco, serve solo
// da confronto) · docs/gaming-hub/ricerca/giochi-delle-feste.md §5.1 e carte-italiane.md scheda 47.
//
// REGOLE (Wikipedia; pagat concorda): valori dall'asso (1, la più bassa) al re (10, la più alta): asso, 2…7, fante,
// cavallo, re; il seme non conta. Una carta coperta a testa. Comincia chi sta dopo il mazziere e si va avanti in
// ordine di gioco: al proprio turno ognuno TIENE la carta o la SCAMBIA con il giocatore successivo, che non può
// rifiutare, a meno che abbia un re: lo mostra dicendo «cucù» e lo scambio non avviene («il cucù si gira solo se il
// precedente giocatore chiede di cambiare»). Il mazziere gioca per ultimo: tiene la sua carta oppure «spacca il
// mazzo» e prende una carta a caso, «ferma restando la clausola del cucù»: come scrive pagat, se la carta presa dal
// mazzo è un re il mazziere tiene la sua (qui il re pescato si mostra a tutti). Poi si scoprono tutte le carte: chi
// ha la carta più bassa perde una vita; se sono più d'uno a pari merito, la perde ciascuno (entrambe le fonti). Chi
// finisce le vite è eliminato; l'ultimo rimasto vince.
//
// DOVE LE FONTI DIFFERISCONO O TACCIONO (scelta fatta → variante, se c'è):
// - Il mazziere non guarda la propria carta fino al termine del giocatore precedente (Wikipedia); pagat lascia
//   guardare a tutti. Qui Wikipedia: sul telefono del mazziere la carta resta coperta finché non tocca a lui.
// - Un giocatore che ha il re può comunque scambiare (nessuna fonte lo vieta: è solo una mossa sciocca). Se l'aveva
//   mostrato con il «cucù», il re passa al vicino coperto e la carta che riceve resta coperta: s.shown è del posto, non
//   della carta, e si spegne quando la carta cambia (anche quando il mazziere cambia con il mazzo il re mostrato).
//   Nessuna fonte dice se il re resta scoperto: qui nessuna carta si vede senza essere stata mostrata o girata.
// - Pari all'ultima vita: se TUTTI quelli rimasti perderebbero l'ultima vita nella stessa mano, Wikipedia non dice
//   niente; pagat elenca cinque soluzioni senza sceglierne una. Variante `ultimaParita`: «si rigioca» (pagat, regola
//   2: tengono l'ultima vita e si ridà; predefinita) oppure «vincono insieme» (pagat, regola 1). Le regole 3-5 di
//   pagat riguardano il piatto in denaro: non realizzate.
// - Chi dà le carte nella mano successiva: le fonti non lo dicono. Qui il mazzo passa al primo dopo il mazziere che
//   è ancora in gioco (come nella maggior parte dei giochi di carte). Il primo mazziere è l'ultimo posto: comincia il
//   posto 0. Il mazzo intero si rimescola a ogni mano.
// - Il numero di giocatori: Wikipedia «da 2 a 20»; qui da 3 a 20, come nel catalogo (in due si arriva comunque
//   giocando, quando gli altri sono stati eliminati).
//
// SCELTA DEL TAVOLO, NON VARIANTE: chi gira le carte a fine mano. Le fonti dicono soltanto che alla fine «si scoprono
// tutte le carte» e non dicono chi le gira: le regole non cambiano, cambia solo chi fa il gesto. Opzione `girata`,
// scelta prima della partita da chi prepara il tavolo:
// - «Si girano da sole» (predefinita): come prima, la mano si chiude con l'ultima mossa del giro; l'interfaccia le fa
//   girare una dopo l'altra in ordine di gioco (games/cucu/ui.js, frames).
// - «Ognuno gira la sua»: dopo il giro c'è la fase 'girata'. Chi ha ancora la carta coperta ha la mossa { type: 'gira' }
//   per la sua; tutti hanno { type: 'giratutte' }, che le gira tutte (per chi non c'è): il tavolo la lascia solo a chi fa
//   le mosse di servizio (services/table/src/table.js, SERVICE), mai al computer, che gira la sua con il suo ritardo.
//   Non si chiama 'scopri': SERVICE vale per tutti i giochi e 'scopri' è la mossa del mercante nel Mercante in fiera,
//   che deve restare sua e con il ritardo solito del computer.
//   Le carte già mostrate (il re del «cucù», il re del mazziere con `mazziereRe`) contano come girate; il re pescato
//   dal mazziere non è di nessuno e resta scoperto com'è. Girata l'ultima, la mano si chiude come sempre (settle).
// L'opzione ha `regola: false`: l'hub non la conta tra le regole cambiate («Regole classiche» resta vero, il segno
// «cambiate» non si accende, «Torna alle regole classiche» non la tocca) e nel foglio delle regole la elenca a parte
// (apps/hub/src/regole.js). Il riepilogo della mano porta anche le vite di prima (summary.before): mentre le carte si
// girano l'interfaccia mostra quelle, senza doverle prendere dalla vista precedente.
//
// VARIANTI REALIZZATE (tutte da Wikipedia, «Situazioni limite e varianti»):
// - `vite`: da 1 a 10, 3 è il predefinito (richiesta dell'utente dell'11/12/2026: «vite impostabili a piacere»; le
//   fonti dicono che il numero si decide prima di cominciare). Zero non c'è: con zero vite si sarebbe fuori prima di
//   giocare; con 1 vita chi perde una mano è subito fuori. Le vite sono segnalini senza alcun valore: niente piatto,
//   niente denaro.
// - `mazziereRe`: se il mazziere ha un re, la mano si chiude subito senza scambi (il re si mostra).
// - `assoDenari`: l'asso di denari fa perdere due vite invece di una.
// - `dieciDenari`: chi a fine mano ha il re di denari (il «dieci di denari») guadagna una vita, se non ne ha già il
//   numero iniziale («chi ha tre vite non può usufruire di questa regola»). Non vale se nella mano perde anche lui
//   (succede solo se hanno tutti un re).
// - `ponte` (saltacavallo): il cavallo fa saltare lo scambio. Wikipedia: «Se la persona a cui viene chiesta una carta ha
//   in mano un cavallo... lo mostra e lo scambio verrà effettuato con il giocatore successivo (da qui il nome
//   Saltacavallo con cui il gioco è chiamato in alcune regioni d'Italia...). Se il possessore del cavallo è il
//   mazziere, il giocatore precedente, volendo, deve pescare la carta dal mazzo... Se anche il giocatore successivo al
//   possessore del cavallo possiede un cavallo, lo scambio verrà effettuato con il secondo giocatore successivo.»
//   pagat (Campli, https://www.pagat.com/cuckoo/cucu.html): «If the target player holding the horse is the dealer, the
//   dealer keeps the horse and the exchanger receives the top card of the pack». Valori: «No» (predefinito: Wikipedia
//   la mette tra le varianti, «in alcune regioni») e «Sì». Come si fa qui:
//   · chi riceve la richiesta e ha un cavallo lo mostra (s.shown, come il re) e lo scambio passa al giocatore dopo; se
//     anche lui ha un cavallo passa ancora, finché si trova chi non ce l'ha (Wikipedia);
//   · se il cavallo ce l'ha il mazziere (l'ultimo del giro), chi scambia dà la sua carta e prende quella in cima al
//     mazzo (Wikipedia e pagat Campli). «Volendo» di Wikipedia: qui chi ha chiesto lo scambio lo ha già voluto, il
//     mazzo arriva da solo (pagat non dà scelta). Un re pescato così si tiene: la clausola del cucù vale per il re di
//     un giocatore, e per il mazzo del mazziere; per questo caso le fonti tacciono;
//   · se chi viene dopo il cavallo ha un re, dice «cucù» e lo scambio non si fa, come sempre (SCELTA NOSTRA: le fonti
//     non lo dicono, ma la regola del re non ha eccezioni).
//   · SCELTA NOSTRA, mazziere con il cavallo e mazzo finito (`ponte-fermo`): le fonti mandano al mazzo e non dicono
//     che cosa succede se il mazzo è vuoto. Qui il mazziere mostra il cavallo, tiene la sua carta e chi chiedeva lo
//     scambio tiene la sua: niente scambio, come per il re. Non si scambia con il cavallo (sarebbe la regola senza
//     ponte) e non si va oltre il mazziere (dopo di lui il giro è finito). Vale anche quando prima ci sono altri
//     cavalli. In una partita normale non succede (il mazzo si rifà a ogni mano e ha almeno 20 carte, e in una mano se ne
//     pescano al più due): la regola serve solo a non lasciare il caso scoperto, ed è provata con un mazzo vuoto.
//   DIVERGENZA sui due cavalli di fila: Wikipedia fa saltare ancora (seguita qui, l'unica fonte sulle carte italiane
//   che dà la regola intera); Studentville («la situazione di regola equivale a un blocco») e pagat nella variante
//   americana con la donna («the player between the queens is not allowed to trade») bloccano lo scambio.
//   Fonti: docs/gaming-hub/ricerca/varianti-regionali.md §2.9 e §4.1 n. 10.
//   PREDEFINITA «Sì» dal 14/12/2026 per scelta dell'utente («il 9 salta e il 10 blocca», docs/DECISIONI.md G23): fino ad
//   allora era «No», perché Wikipedia la mette tra le varianti regionali. «No» resta la regola di Wikipedia.
// - `scoperte` (REGOLA DELLA CASA dell'utente, 14/12/2026, G23: «se ho un 9 o un 10 la gente non può prendersi le mie
//   carte. Queste devono essere scoperte»). Nessuna fonte scritta trovata (ricerca del 14/12/2026, varianti-regionali.md
//   §2.9): Wikipedia e pagat fanno mostrare il re solo quando il vicino chiede lo scambio. Valori: «Si vedono subito»
//   (predefinita): il re, e il cavallo quando c'è il ponte, stanno scoperti in mano a chi li ha dalla distribuzione, e
//   dopo ogni carta che cambia di mano (scopri); il mazziere che ha il re o il cavallo lo vede anche lui prima del suo
//   turno, perché lo vede tutto il tavolo. «Si mostrano allo scambio»: la regola di Wikipedia.
// - Lo scambio che finirebbe su un re già scoperto non si offre (legal) e non si accetta (apply): avrebbe lo stesso
//   risultato di «tengo», e con il re in vista nessuno lo chiede. Succede quasi sempre con «Si vedono subito»; con «Si
//   mostrano allo scambio» solo dopo un salto di cavalli che ha fatto mostrare il re a chi viene dopo.
// - `mamone` (provincia di Bari, Wikipedia: «chi gira il 3 di bastoni (detto Mamone) perde istantaneamente una vita»;
//   UNA FONTE, docs/gaming-hub/ricerca/varianti-regionali.md): a fine mano chi ha il 3 di bastoni perde una vita in più
//   di quelle che perde come carta più bassa (di solito non lo è, e allora ne perde solo una).
// - `morto` (Bari, «il gioco del morto», docs/gaming-hub/ricerca/tombole-regionali.md §3.3). Studentville: «se chi è
//   ancora in gioco, mazziere escluso, parla e interagisce con un giocatore eliminato, deve cedergli una delle proprie
//   puntate; se è l'ultima, deve cedere anche la carta e il nuovo "resuscitato" continua il giro partecipando con la
//   stessa carta vinta… All'ultimo giro, quando restano solo due concorrenti, la variante del "morto" non viene più
//   applicata»; LeoVegas e Repubblica Bari: chi risponde a un morto gli cede una vita. Le «puntate» qui sono le vite.
//   Come si fa qui (il tavolo non sente le voci): durante il giro chi è fuori può «chiamare» un vivo con una frase
//   (al più CHIAMATE_MAX per mano); il vivo che risponde dal telefono (mossa 'rispondi') gli cede una vita. Al tavolo
//   vero si parla a voce: il morto dice «Ti ho sentito!» (mossa 'sentito') e il vivo conferma o no ('conferma', si:
//   true/false): il tavolo decide a voce come sempre, il telefono lo segna. Il mazziere non si può chiamare. Con due
//   vivi la regola si spegne. Se il vivo cede l'ultima vita, il morto prende il suo posto nel giro con la sua carta
//   (anche il turno, se toccava a lui); altrimenti il morto torna vivo e riceve la carta alla mano dopo. L'obbligo del
//   mazziere di «chiamare i morti» non serve: le carte le dà il tavolo, mai a chi è fuori.
// NON REALIZZATE (dichiarate): «bussata» (regola di comportamento al tavolo), dieci di denari che blocca tutti gli
// scambi, il cucù di Campli con il mazzo dedicato, il rientro a pagamento.
//
// Posti in ordine di gioco (0, 1, 2…): dal vivo si gira in senso antiorario, cominciando alla destra del mazziere.
import { deck40, rankOf } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
export const KING = 10;
export const CAVALLO = 9;
export const ASSO_DENARI = 'D1';
export const DIECI_DENARI = 'D10';
export const MAMONE = 'B3';
/** Le frasi con cui un morto chiama un vivo (variante `morto`): esche per farlo rispondere, senza dire carte vere. */
export const FRASI_MORTO = Object.freeze([
  'Psst… mi passi il panettone?',
  'Buon Natale! Non mi saluti?',
  'Ti dico io che carta ha il vicino.',
  'Hai sentito anche tu quel rumore?',
  'Che carta hai? A me lo puoi dire.',
  'Guarda che stai vincendo, sai?',
]);
/** Quante volte un morto può chiamare in una mano. */
export const CHIAMATE_MAX = 3;
export const OPT = Object.freeze({ rigioca: 'si rigioca', insieme: 'vincono insieme' });
/** I valori dell'opzione `girata` (chi gira le carte a fine mano: una scelta del tavolo, non una variante). */
export const GIRATA = Object.freeze({ sole: 'da sole', ognuno: 'ognuno la sua' });
/** I valori dell'opzione `scoperte` (quando si vedono il re e il cavallo che salta: vedi in testa). */
export const SCOPERTE = Object.freeze({ subito: 'subito', scambio: 'allo scambio' });
const isKing = (card) => rankOf(card) === KING;
const isHorse = (card) => rankOf(card) === CAVALLO;
const aliveSeats = (s) => s.lives.flatMap((l, i) => (l > 0 ? [i] : []));
/** La carta che ferma lo scambio: il re sempre, il cavallo con il ponte. */
const ferma = (s, card) => card != null && (isKing(card) || (!!s.options.ponte && isHorse(card)));

/** Con `scoperte` «subito» il re, e il cavallo quando salta, stanno scoperti in mano a chi li ha: dalla distribuzione e
 *  dopo ogni carta che cambia di mano (anche un re dato via per sbaglio resta scoperto da chi lo riceve). */
function scopri(s){
  if (s.options.scoperte !== SCOPERTE.subito) return;
  for (const p of s.order) if (ferma(s, s.cards[p])) s.shown[p] = true;
}

/** Dove va lo scambio chiesto da `seat`, senza toccare lo stato: il posto dopo, saltando i cavalli con il ponte. */
function bersaglio(s, seat){
  let to = s.order[s.order.indexOf(seat) + 1];
  const salti = [];
  while (s.options.ponte && isHorse(s.cards[to]) && to !== s.dealer){ salti.push(to); to = s.order[s.order.indexOf(to) + 1]; }
  return { to, salti };
}

/** Lo scambio non serve a niente: finirebbe su un re già scoperto, che lo ferma (il risultato è lo stesso di «tengo»). */
function inutile(s, seat){
  const { to } = bersaglio(s, seat);
  return isKing(s.cards[to]) && !!s.shown[to];
}

/** Il primo posto dopo `seat` che ha ancora vite (in ordine di gioco). */
function nextAlive(s, seat){
  for (let k = 1; k <= s.n; k++){ const p = (seat + k) % s.n; if (s.lives[p] > 0) return p; }
  return seat;
}

function deal(s){
  const rng = createRng(ZERO_SEED, s.rng);
  const deck = shuffle(deck40(), rng);
  s.rng = rng.state();
  s.order = [];
  for (let p = nextAlive(s, s.dealer); ; p = nextAlive(s, p)){ s.order.push(p); if (p === s.dealer) break; }
  s.cards = Array(s.n).fill(null);
  for (const p of s.order) s.cards[p] = deck.shift();
  s.stock = deck;
  s.shown = Array(s.n).fill(false);
  s.girate = Array(s.n).fill(false);
  s.acts = Array(s.n).fill(null);
  s.ceduta = Array(s.n).fill(null);
  s.cut = null; s.summary = null; s.last = null;
  s.chiamate = []; s.sentiti = []; s.parlate = Array(s.n).fill(0); s.voce = null;
  s.phase = 'giro'; s.turn = s.order[0];
  scopri(s);
  if (s.options.mazziereRe && isKing(s.cards[s.dealer])){
    s.shown[s.dealer] = true;
    s.last = { n: ++s.moveNo, seat: s.dealer, type: 'mazziere-re' };
    fineGiro(s);
  }
}

/** Le carte ancora da girare: in mano, non mostrate (il re del «cucù», il re del mazziere) e non girate. */
const daGirare = (s) => s.order.filter((p) => !s.shown[p] && !s.girate?.[p]);

/** Fine del giro: con «Ognuno gira la sua» ognuno scopre la propria carta (fase 'girata'), se ne resta qualcuna
 *  coperta; altrimenti la mano si chiude subito. */
function fineGiro(s){
  if (s.options.girata === GIRATA.ognuno && daGirare(s).length){ s.phase = 'girata'; s.turn = null; return; }
  settle(s);
}

/** Fine della mano: si scopre tutto, chi ha la carta più bassa perde una vita (a pari merito tutti). */
function settle(s){
  const alive = s.order.slice(), before = s.lives.slice();
  const low = Math.min(...alive.map((p) => rankOf(s.cards[p])));
  const losers = alive.filter((p) => rankOf(s.cards[p]) === low);
  const delta = Array(s.n).fill(0);
  for (const p of losers) delta[p] = -(s.options.assoDenari && s.cards[p] === ASSO_DENARI ? 2 : 1);
  const mamone = s.options.mamone ? alive.find((p) => s.cards[p] === MAMONE) ?? null : null;
  if (mamone != null) delta[mamone] -= 1;
  if (s.options.dieciDenari){
    const p = alive.find((x) => s.cards[x] === DIECI_DENARI);
    if (p != null && !losers.includes(p) && s.lives[p] < s.options.vite) delta[p] = 1;
  }
  const after = s.lives.map((l, i) => Math.max(0, l + delta[i]));
  let replay = false, together = false;
  if (after.every((l) => l <= 0)){                                   // tutti fuori nella stessa mano
    if (s.options.ultimaParita === OPT.insieme) together = true;
    else { replay = true; delta.fill(0); }
  }
  const lives = replay ? s.lives.slice() : after;
  const out = alive.filter((p) => s.lives[p] > 0 && lives[p] <= 0);
  s.lives = lives;
  if (out.length) s.outOrder.push(out);
  const left = aliveSeats(s);
  s.final = left.length <= 1 || together;
  s.summary = { hand: s.hand, cards: s.cards.slice(), low, losers, delta, out, replay, together,
    winners: s.final ? (left.length ? left : out) : null, before, mamone };
  s.phase = 'scoperta'; s.turn = null;
}

function next(s, seat){
  const i = s.order.indexOf(seat);
  if (i < s.order.length - 1) s.turn = s.order[i + 1];
  else fineGiro(s);
}

/** Variante `morto`: vale durante il giro finché i vivi sono più di due. */
const mortoAttivo = (s) => !!s.options.morto && s.phase === 'giro' && aliveSeats(s).length > 2;
/** Un morto: fuori, senza carta in questa mano. */
const morto = (s, p) => s.lives[p] <= 0 && s.cards[p] == null;
/** I vivi che un morto può chiamare: in gioco in questa mano, tranne il mazziere. */
const chiamabili = (s) => s.order.filter((p) => p !== s.dealer && s.lives[p] > 0);

/** Le mosse del morto (chi è fuori) e del vivo chiamato: fuori dal turno, solo nel giro. */
function mosseMorto(s, seat){
  if (!mortoAttivo(s)) return [];
  if (morto(s, seat)){
    const out = [];
    if (s.parlate[seat] < CHIAMATE_MAX) for (const a of chiamabili(s)) FRASI_MORTO.forEach((_, frase) => out.push({ type: 'chiama', a, frase }));
    if (!s.sentiti.some((x) => x.da === seat)) for (const a of chiamabili(s)) out.push({ type: 'sentito', a });
    return out;
  }
  if (!chiamabili(s).includes(seat)) return [];
  const da = [...new Set(s.chiamate.filter((c) => c.a === seat).map((c) => c.da))];
  return [...da.map((d) => ({ type: 'rispondi', da: d })),
    ...s.sentiti.filter((x) => x.a === seat).flatMap((x) => [{ type: 'conferma', da: x.da, si: true }, { type: 'conferma', da: x.da, si: false }])];
}

/** Il vivo ha parlato con il morto: gli cede una vita; se era l'ultima, anche la carta e il posto nel giro. */
function cedi(s, vivo, m){
  s.lives[vivo] -= 1; s.lives[m] += 1;
  s.chiamate = s.chiamate.filter((c) => c.da !== m && c.a !== vivo && c.da !== vivo);
  s.sentiti = s.sentiti.filter((x) => x.da !== m && x.a !== vivo && x.da !== vivo);
  const ultima = s.lives[vivo] <= 0;
  if (ultima){
    const i = s.order.indexOf(vivo);
    s.order[i] = m;
    for (const k of ['cards', 'shown', 'girate', 'acts', 'ceduta']) if (s[k]){ s[k][m] = s[k][vivo]; s[k][vivo] = k === 'cards' || k === 'acts' || k === 'ceduta' ? null : false; }
    if (s.turn === vivo) s.turn = m;
    s.outOrder.push([vivo]);
  }
  s.voce = { n: ++s.moveNo, type: 'cede', da: vivo, a: m, ultima };
}

/** Le vite che il tavolo può scegliere. */
const VITE_SCELTE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** Per quanto resta in vista l'ultima mossa del giro prima che giochi il computer (rules.pausa). */
export const PAUSA_TIENE = 1500;
export const PAUSA_SCAMBIO = 2600;

export default {
  id: 'cucu',
  name: 'Cucù',
  players: { min: 3, max: 20 },
  options: {
    vite: { default: 3, values: VITE_SCELTE, advanced: false,
      label: 'Vite a testa', names: Object.fromEntries(VITE_SCELTE.map((n) => [n, n === 1 ? '1 vita' : `${n} vite`])),
      help: 'Con più vite la partita dura più a lungo. Con una sola vita, chi perde una mano è subito fuori. Le vite sono segnalini senza valore.' },
    mazziereRe: { default: false, values: [false, true], advanced: true,
      label: 'Se il mazziere ha un re', names: { false: 'Si gioca lo stesso', true: 'La mano finisce subito' },
      help: 'Con «La mano finisce subito» il mazziere mostra il re e nessuno scambia la carta.' },
    assoDenari: { default: false, values: [false, true], advanced: true,
      label: 'Asso di denari', names: { false: 'Come le altre carte', true: 'Fa perdere due vite' },
      help: 'Chi resta con l’asso di denari perde due vite invece di una.' },
    dieciDenari: { default: false, values: [false, true], advanced: true,
      label: 'Re di denari', names: { false: 'Come le altre carte', true: 'Fa riprendere una vita' },
      help: 'Chi finisce la mano con il re di denari riprende una vita, se ne ha perse.' },
    ponte: { default: true, values: [false, true], advanced: true,
      label: 'Il cavallo fa saltare lo scambio?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì», se chi deve scambiare con te ha un cavallo lo mostra, e tu scambi con il giocatore dopo di lui. Se il cavallo ce l’ha il mazziere, peschi una carta dal mazzo.' },
    scoperte: { default: SCOPERTE.subito, values: [SCOPERTE.subito, SCOPERTE.scambio], advanced: true,
      label: 'Il re e il cavallo', names: { [SCOPERTE.subito]: 'Si vedono subito', [SCOPERTE.scambio]: 'Si mostrano allo scambio' },
      help: 'Con «Si vedono subito», chi ha il re lo tiene scoperto dall’inizio della mano, e così il cavallo quando fa saltare lo scambio: tutti sanno chi non si può toccare. Con «Si mostrano allo scambio», si girano solo quando qualcuno chiede di scambiare.' },
    mamone: { default: false, values: [false, true], advanced: true,
      label: 'Tre di bastoni', names: { false: 'Come le altre carte', true: 'Fa perdere una vita' },
      help: 'Si gioca così in provincia di Bari: chi finisce la mano con il tre di bastoni, detto Mamone, perde una vita, anche se la sua carta non è la più bassa.' },
    morto: { default: false, values: [false, true], advanced: true,
      label: 'Il gioco del morto', names: { false: 'No', true: 'Sì' },
      help: 'Si gioca così a Bari: chi è fuori può parlare a chi è ancora in gioco. Se un vivo gli risponde, gli cede una vita, e se era l’ultima gli cede anche la carta. Il mazziere non si può chiamare, e con due giocatori rimasti la regola non vale più.' },
    ultimaParita: { default: OPT.rigioca, values: [OPT.rigioca, OPT.insieme], advanced: true,
      label: 'Se tutti perdono l’ultima vita insieme', names: { [OPT.rigioca]: 'Si rigioca la mano', [OPT.insieme]: 'Vincono insieme' },
      help: 'Capita alla fine, quando restano in pochi.' },
    // non è una regola (vedi in testa): sta tra le scelte di base, non in «Altre regole», e regola: false
    girata: { default: GIRATA.sole, values: [GIRATA.sole, GIRATA.ognuno], advanced: false, regola: false,
      label: 'Le carte a fine mano', names: { [GIRATA.sole]: 'Si girano da sole', [GIRATA.ognuno]: 'Ognuno gira la sua' },
      help: 'Con «Ognuno gira la sua», giri tu la tua carta. Se qualcuno manca, uno degli altri gira tutte le carte.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'giro', hand: 1, dealer: seats - 1, turn: null, moveNo: 0,
      lives: Array(seats).fill(options.vite), rng: rng.state(), order: [], cards: [], stock: [], shown: [], girate: [], acts: [],
      cut: null, last: null, summary: null, final: false, outOrder: [] };
    deal(s);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'scoperta') return [{ type: 'avanti' }];
    // girata: la propria carta, se è ancora coperta; «giratutte» (le gira tutte) a tutti, il tavolo la lascia a uno solo
    if (s.phase === 'girata') return [...(daGirare(s).includes(seat) ? [{ type: 'gira' }] : []), { type: 'giratutte' }];
    const extra = mosseMorto(s, seat);
    if (s.phase !== 'giro' || s.turn !== seat) return extra;
    if (seat === s.dealer) return [...(s.stock.length ? [{ type: 'tengo' }, { type: 'mazzo' }] : [{ type: 'tengo' }]), ...extra];
    return [...(inutile(s, seat) ? [{ type: 'tengo' }] : [{ type: 'tengo' }, { type: 'scambio' }]), ...extra];
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    const s = structuredClone(state);
    if (type === 'avanti'){
      if (s.phase !== 'scoperta') throw new RuleError('La mano non è ancora finita.', 'turno');
      if (s.final){ s.phase = 'over'; s.turn = null; return s; }
      s.dealer = nextAlive(s, s.dealer); s.hand++;
      deal(s);
      return s;
    }
    if (type === 'gira' || type === 'giratutte'){
      if (s.phase !== 'girata') throw new RuleError('Le carte si girano alla fine del giro.', 'turno');
      if (type === 'gira'){
        if (!daGirare(s).includes(seat)) throw new RuleError('Non hai una carta da girare.');
        s.girate[seat] = true;
      } else for (const p of daGirare(s)) s.girate[p] = true;
      if (!daGirare(s).length) settle(s);
      return s;
    }
    if (['chiama', 'sentito', 'rispondi', 'conferma'].includes(type)){
      const ok = mosseMorto(s, seat).some((a) => a.type === type && Object.keys(a).every((k) => a[k] === action[k]));
      if (!ok) throw new RuleError(mortoAttivo(s) ? 'Questa mossa adesso non si può fare.' : 'Il gioco del morto adesso non vale.');
      if (type === 'chiama'){
        s.parlate[seat]++;
        s.chiamate = s.chiamate.filter((c) => c.da !== seat).concat({ da: seat, a: action.a, frase: action.frase });
        s.voce = { n: ++s.moveNo, type: 'chiama', da: seat, a: action.a, frase: action.frase };
      } else if (type === 'sentito'){
        s.sentiti.push({ da: seat, a: action.a });
        s.voce = { n: ++s.moveNo, type: 'sentito', da: seat, a: action.a };
      } else if (type === 'rispondi') cedi(s, seat, action.da);
      else if (action.si) cedi(s, seat, action.da);
      else {
        s.sentiti = s.sentiti.filter((x) => !(x.da === action.da && x.a === seat));
        s.voce = { n: ++s.moveNo, type: 'nega', da: seat, a: action.da };
      }
      return s;
    }
    if (s.phase !== 'giro' || s.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    // la carta che ognuno ha appena lasciato, solo per la mossa di adesso (view: ognuno vede solo la sua)
    const prima = s.cards.slice();
    s.ceduta = Array(s.n).fill(null);
    if (type === 'tengo'){
      s.acts[seat] = 'tiene';
      s.last = { n: ++s.moveNo, seat, type: 'tiene' };
    } else if (type === 'scambio'){
      if (seat === s.dealer) throw new RuleError('Dopo il mazziere non c’è nessuno: puoi cambiare la carta con il mazzo.');
      if (inutile(s, seat)) throw new RuleError('Il re è scoperto: lo scambio non si fa.');
      let to = s.order[s.order.indexOf(seat) + 1];
      // variante `ponte`: i cavalli si mostrano e lo scambio salta avanti; il cavallo del mazziere manda al mazzo
      const salti = [];
      while (s.options.ponte && isHorse(s.cards[to]) && to !== s.dealer){ s.shown[to] = true; salti.push(to); to = s.order[s.order.indexOf(to) + 1]; }
      if (s.options.ponte && isHorse(s.cards[to]) && to === s.dealer && s.stock.length){
        s.shown[to] = true; salti.push(to);
        s.cards[seat] = s.stock.shift(); s.shown[seat] = false;
        s.acts[seat] = 'ponte-mazzo';
        s.last = { n: ++s.moveNo, seat, type: 'ponte-mazzo', salti };
      } else if (isKing(s.cards[to])){
        s.shown[to] = true; s.acts[seat] = 'bloccato';
        s.last = { n: ++s.moveNo, seat, type: 'cucu', to, ...(salti.length ? { salti } : {}) };
      } else if (s.options.ponte && isHorse(s.cards[to]) && to === s.dealer){
        s.shown[to] = true; salti.push(to);                               // mazzo finito: SCELTA NOSTRA (in testa)
        s.acts[seat] = 'bloccato';
        s.last = { n: ++s.moveNo, seat, type: 'ponte-fermo', salti };
      } else if (salti.length){
        [s.cards[seat], s.cards[to]] = [s.cards[to], s.cards[seat]];
        s.shown[seat] = false; s.shown[to] = false;
        s.acts[seat] = 'scambia';
        s.last = { n: ++s.moveNo, seat, type: 'ponte', to, salti };
      } else {
        [s.cards[seat], s.cards[to]] = [s.cards[to], s.cards[seat]];
        // il re mostrato (se è quello che dai) passa coperto; la carta che ricevi non l'ha mostrata nessuno (vedi in testa)
        s.shown[seat] = false;
        s.acts[seat] = 'scambia';
        s.last = { n: ++s.moveNo, seat, type: 'scambia', to };
      }
    } else if (type === 'mazzo'){
      if (seat !== s.dealer) throw new RuleError('Con il mazzo cambia solo il mazziere.');
      if (!s.stock.length) throw new RuleError('Il mazzo è finito.');
      const card = s.stock.shift();
      if (isKing(card)){
        s.cut = card; s.acts[seat] = 'mazzo-re';
        s.last = { n: ++s.moveNo, seat, type: 'mazzo-re' };
      } else {
        s.cards[seat] = card; s.shown[seat] = false; s.acts[seat] = 'mazzo';
        s.last = { n: ++s.moveNo, seat, type: 'mazzo' };
      }
    } else throw new RuleError('Questa mossa non esiste nel Cucù.');
    for (const p of s.order) if (s.cards[p] !== prima[p]) s.ceduta[p] = prima[p];
    scopri(s);
    next(s, seat);
    return s;
  },

  /**
   * seat null = tavolo comune (TV). Le carte si vedono solo alla scoperta; prima, solo i re mostrati con il «cucù» e,
   * nella girata, quelle già girate. Ognuno vede la propria carta, tranne il mazziere finché non tocca a lui
   * (Wikipedia), e quella che ha appena lasciato (ceduta). Mai il mazzo. daGirare: chi deve ancora girare la sua (nella girata; lo vede tutto il tavolo).
   */
  view(s, seat){
    const open = s.phase === 'scoperta' || s.phase === 'over';
    const players = s.lives.map((l, i) => {
      const inHand = s.cards[i] != null;
      const visible = inHand && (open || s.shown[i] || !!s.girate?.[i]);
      return { in: l > 0 || (open && inHand), card: visible ? s.cards[i] : null, shown: !!s.shown[i], act: s.acts[i], lives: l, out: l <= 0 };
    });
    const v = {
      phase: s.phase, seats: s.n, hand: s.hand, dealer: s.dealer, turn: s.turn, order: s.order.slice(),
      lives: s.lives.slice(), maxLives: s.options.vite, players, stockCount: s.stock.length,
      cut: s.cut, last: s.last, summary: open ? s.summary : null, final: open ? s.final : false,
      next: s.phase === 'giro' && s.turn != null && s.turn !== s.dealer ? s.order[s.order.indexOf(s.turn) + 1] : null,
      daGirare: s.phase === 'girata' ? daGirare(s) : [],
      // variante `morto`: le chiamate sono dette ad alta voce, le vede tutto il tavolo
      morto: mortoAttivo(s), chiamate: (s.chiamate || []).slice(), sentiti: (s.sentiti || []).slice(), voce: s.voce || null,
    };
    if (seat != null){
      v.seat = seat;
      const blind = seat === s.dealer && s.phase === 'giro' && s.turn !== seat && !s.shown[seat];
      v.card = s.cards[seat] != null && !blind ? s.cards[seat] : null;
      v.blind = blind && s.cards[seat] != null;
      // la carta che hai appena lasciato con l'ultima mossa (scambio, mazzo): la conoscevi già, serve a dirti che cosa
      // hai dato e che cosa hai preso (richiesta dell'utente del 14/12/2026: «troppo poco chiaro il messaggio»)
      v.ceduta = s.phase === 'giro' && !blind ? s.ceduta?.[seat] ?? null : null;
    }
    return v;
  },

/** Dopo una mossa del giro telefoni e TV la mostrano prima che giochi il computer (commento dell'utente dell'11/12:
   *  «tutto troppo veloce»): più a lungo quando una carta cambia di mano o esce un re. */
  pausa(s){
    if (s.phase !== 'giro' || !s.last) return 0;
    return s.last.type === 'tiene' ? PAUSA_TIENE : PAUSA_SCAMBIO;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'giro' ? s.turn : null };
    const winners = s.summary?.winners || aliveSeats(s);
    const ranking = [...winners];
    for (let k = s.outOrder.length - 1; k >= 0; k--) for (const p of s.outOrder[k]) if (!ranking.includes(p)) ranking.push(p);
    for (let p = 0; p < s.n; p++) if (!ranking.includes(p)) ranking.push(p);
    return { over: true, turn: null, result: { winners, ranking, lives: s.lives.slice(), hands: s.hand, draw: winners.length > 1 } };
  },
};
