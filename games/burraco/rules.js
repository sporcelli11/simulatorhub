// Burraco · regole italiane (2 giocatori, oppure 4 in coppia: posti 0+2 contro 1+3).
//
// Fonti lette il 04/12/2026:
//  [P] https://www.pagat.com/rummy/burraco.html — regole complete; dichiara di seguire la prassi FIBUR.
//  [W] https://it.wikipedia.org/wiki/Burraco
//  [F] Codice di gara FITAB in vigore dal 01/01/2017 (Federazione Italiana Associate Burraco), PDF scansionato letto
//      pagina per pagina: https://cru.unitn.it/sites/cru.unitn.it/files/6517/fitab_codice_gara_burraco_2017_.pdf
//      (definizioni e art. 16 riletti il 18/12/2026).
//  [B] https://www.burraconline.com/en/how-to-play/ — regolamento di un sito di gioco, solo per confronto.
//  [FB] Codice di gara F.I.Bur. in vigore dal 1° marzo 2019 (aggiornato al 15/05/2019), PDF letto per il redesign del
//      04/12/2026 (docs/gaming-hub/redesign/02-benchmark-regole.md §1.1 e §3.5):
//      https://www.burraconetwork.com/file/fibur/upload_documenti/MVA4bGMxdFhcPjpcYHVHOzcoRV4I.pdf (definizioni, art. 16
//      e 17 riletti il 18/12/2026).
//  [PIU] https://www.burracopiu.it/regole-del-gioco-del-burraco — regole di un'app italiana molto usata (02 §1.1).
//  Prima del 04/12/2026 il codice FIBur non si trovava: dove sotto è scritto «FIBUR» senza [FB] vale ciò che ne riporta [P].
//
// Regola per regola (fonte · scelta):
// - Mazzo: 2 mazzi da 52 + 4 jolly = 108 carte [P][W][F art. 1]. Le carte doppie hanno un'identità: 'H13#1' e
//   'H13#2' (re di cuori dei due mazzi), jolly 'J1'…'J4'. Le due gemelle sono uguali in tutto.
// - Distribuzione: 11 carte a testa, due pozzetti da 11 coperti, una carta scoperta che apre il monte degli scarti,
//   il resto è il tallone [P][W][F art. 4 e 6]. Gioca per primo chi segue il mazziere; il mazziere gira a ogni mano.
// - Turno: pescare la prima carta del tallone OPPURE raccogliere tutto il monte degli scarti (mai una parte), poi
//   calare e attaccare a piacere, infine scartare una carta [P][W][F art. 6-8]. Raccogliere è sempre permesso (nessun
//   obbligo di usare le carte: quello è del burraco internazionale [W]).
// - Monte di una sola carta: chi lo raccoglie non può scartare subito quella carta; può scartarne una uguale (la
//   gemella dell'altro mazzo) [F art. 8][P][W]. [B] sembra permetterlo: non adottato.
// - Matte: jolly e 2 (pinelle) [P][W][F art. 10]. Al più una matta per gioco [F art. 9]; la pinella dello stesso seme
//   della scala, al posto del 2, vale come carta naturale e allora si può legare anche un'altra matta [F art. 10][P][B].
// - Gruppi (le «combinazioni» del codice): da 3 carte dello stesso valore in su, dall'asso al re esclusi i 2 [P]; al
//   più 8 naturali + la matta = 9 carte [F art. 12]; niente giochi di sole matte [F art. 10][P]; una coppia (a 2: un
//   giocatore) non può avere due gruppi dello stesso valore [F art. 31][P][B].
// - Scale (le «sequenze»): carte dello stesso seme in fila, da 3 a 13 naturali più la matta, 14 in tutto; l'asso sta
//   prima del 2 o dopo il re, non tutte e due insieme; niente giro re-asso-due [F art. 11][P]. Più scale dello stesso
//   seme sono ammesse; le scale non si uniscono e non si dividono [P].
// - La matta nella scala si sostituisce solo con la carta di cui fa le veci e resta nel gioco [F art. 10][P]; la matta
//   libera (a un estremo) si mette in fondo, sotto la carta più bassa [F art. 6][P]; attaccando carte può coprire
//   l'altro estremo o un buco [P][B]. Qui si applica così: un gioco è valido se le sue carte, tutte insieme, formano una
//   scala con al più una matta (oltre all'eventuale pinella naturale). Ne seguono le regole delle fonti: la matta in
//   mezzo resta lì finché non arriva la sua carta naturale, poi torna libera [B]; la pinella naturale in fondo può fare
//   da matta per allungare in alto [P]; la natura del burraco si guarda al momento del conteggio [F art. 13].
// - Attaccare («legare»): solo ai giochi propri; in coppia a quelli della coppia [F definizioni][P].
// - Burraco: gioco di almeno 7 carte. Pulito (nessuna matta, salvo la pinella al posto del 2) 200 punti; sporco 100
//   [P][W][F art. 13 e 18][FB art. 13 e 18][B]. Semipulito 150 = sette naturali di fila (o sette uguali) più la matta:
//   è nel codice ordinario [FB art. 13 e 18], nei punti standard di [PIU], «la più diffusa» delle aggiunte per [W]; [F] lo
//   conta, [P] lo dà come variante («some play»), [B] non lo ha. Variante `premi`: «semipulito» (DI BASE dal 04/12/2026,
//   decisione §7 di docs/gaming-hub/redesign/00-direzione-creativa.md: tre fonti indipendenti concordano); «base» solo
//   pulito e sporco, come [P] e [B]; «completi» aggiunge super burraco 250 (otto carte uguali senza matta) e burraco
//   reale 300 (scala di 13 naturali, dall'asso al re o dal 2 all'asso) [F art. 13 e 18]. [W] cita anche altri premi (400
//   per la scala completa): non adottati.
// - Pozzetto: chi resta senza carte prende il primo pozzetto libero (uno per coppia). «Al volo» (in diretta) calando
//   tutto: lo gioca subito e il turno continua fino allo scarto. «Con lo scarto» scartando l'ultima carta: lo vede e lo
//   gioca al turno dopo; in coppia lo guarda dopo lo scarto del compagno [P][F art. 22.3][W]. A 2 le fonti non lo
//   dicono: qui lo vede dopo lo scarto dell'avversario, cioè quando torna il suo turno. Per andare a pozzetto con lo
//   scarto si può scartare anche una matta [P][W][F art. 14].
// - Chiusura: la coppia ha preso il pozzetto e ha almeno un burraco; il giocatore finisce le carte scartando l'ultima,
//   che non può essere una matta; senza scarto non si chiude [P][F art. 14, 17 e 32.4][W][B]. Non si chiude nel primo
//   giro: devono aver giocato tutti almeno una volta [F art. 32.1][B]. Chi non può chiudere deve tenere almeno due carte
//   dopo aver calato [P]: qui una calata o un attacco che lascerebbe il giocatore senza una mossa valida non è valido.
// - Fine del tallone: quando nel tallone restano 2 carte, chi ha pescato la terzultima finisce il turno con lo scarto e
//   la mano finisce senza premio di chiusura [P][F art. 17][W][B] (se in quel turno chiude davvero, il premio c'è). [W]
//   aggiunge che se nessuno ha preso il pozzetto la mano si ridà: non è in [P] né in [F], non adottato.
// - Stallo (fonti rilette il 18/12/2026 e il 19/12/2026, dopo la segnalazione di una mano a due finita dopo un solo
//   giro di scarti presi; audit docs/qa/audit-giochi/pesca-e-scarto.md §3.6): il «cambio carta» è prendere il monte di
//   una carta sola e scartarne un'altra senza calare né attaccare. [P] «Stalemate»: se gli scarti hanno una carta sola e
//   tutti, a turno, la prendono e ne scartano un'altra, «no progress can be made» e «When this happens the play ends and
//   the hand is scored», senza premio di chiusura. È scritta per quattro; a due [P] dice solo «The play and scoring are
//   exactly as in the four-player game», e così la mano finiva dopo due turni. Fra le varianti [P]: «Some play that in
//   case of a stalemate, after all four players in turn have done nothing but take a single card from the discard pile
//   and discard, the play does not end. Instead, the next player in turn must end the stalemate by drawing a card from
//   the draw pile». Qui l'opzione `stallo`: di base la variante (dopo un giro intero di soli cambi, in due o in quattro,
//   chi è di turno deve pescare dal tallone e la mano va avanti): è quello che si aspettava chi ha segnalato la mano
//   finita, e anche i codici di gara non chiudono la mano dopo un giro (lo stallo è una «situazione prolungata» [F
//   definizioni][FB definizioni] che dichiara l'arbitro [F art. 16][FB art. 16], e qui l'arbitro non c'è). Con
//   `stallo: 'fine'` vale la regola principale di [P]: la mano finisce e si conta come a tallone finito. Pescare,
//   calare o attaccare azzera il conto dei cambi. Se il tallone ha solo 2 carte non si può pescare: lì la mano finisce
//   comunque all'ultimo scarto ([P] «draw pile is reduced to two cards»), e l'obbligo non si accende.
// - Valori: jolly 30, pinella 20, asso 15, dal re all'8 10, dal 7 al 3 5 [P][W][B][FB art. 1]. DIVERGENZA: la tabella
//   di [F art. 1] dà 5 punti al 2; non adottata (tutte le altre fonti, compreso [FB], dicono 20).
// - Conto di ogni parte: carte calate + premi dei burrachi + 100 per la chiusura − carte rimaste in mano − 100 se non ha
//   preso il pozzetto; il pozzetto preso e non ancora visto conta come carte in mano, cioè il valore delle sue carte
//   [P][F art. 18]. I punteggi possono essere negativi. DIVERGENZA: per [FB art. 18] se nessuna delle due parti ha
//   preso il pozzetto la penalità non si conta; qui −100 sempre, come [P] e [PIU] (l'opzione `pozzettoNonPreso` è
//   prevista dopo l'unione del redesign, insieme al riepilogo dell'interfaccia).
// - Partita: vince chi a fine mano raggiunge il traguardo con più punti degli altri; a pari punti si gioca un'altra mano.
//   Traguardi 505, 1005, 2005 [W][PIU], «oltre 2000» [P], 1505 ([W], nel gioco a tre); «una mano sola» per giocare
//   poco. [FB] fa i tornei a smazzate e victory points: non realizzato.
//
// NON realizzato: 3, 5 e 6 giocatori; burraco internazionale, «Revolution» e altri codici; irregolarità e penalità del
// codice di gara (servono al tavolo vero: qui le mosse non valide non si possono fare); tempi di gioco, time-out e
// victory points; la mano ridata se nessuno ha preso il pozzetto ([W]).
//
// Mosse (forma canonica, confrontata in JSON da match.act):
//   { type: 'pesca' } · { type: 'raccogli' } · { type: 'cala', cards } · { type: 'attacca', meld, cards }
//   { type: 'scarta', card } · { type: 'avanti' }
// cards è ordinato con cmpCards. Le gemelle sono intercambiabili: legal() elenca una sola scelta per gemelle (canonMove
// sceglie quali usare: prima la carta raccolta dal monte di una carta, poi la copia #1). Le calate elencate sono tutte
// quelle valide con le carte in mano: gruppi per valore (ogni scelta di semi e copie) e scale per seme (ogni tratto con
// al più un buco, con ogni matta possibile).
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
export const SUITS = Object.freeze(['H', 'Q', 'F', 'P']);
const ORDER = { H: 0, Q: 1, F: 2, P: 3, J: 4 };
export const WILD_BASES = Object.freeze(['J', 'H2', 'Q2', 'F2', 'P2']);
const GROUP_RANKS = Object.freeze([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
export const BONUS = Object.freeze({ reale: 300, super: 250, pulito: 200, semipulito: 150, sporco: 100 });
export const CLOSING_BONUS = 100;
export const NO_POZZETTO = 100;
export const HAND_SIZE = 11;
export const POZZETTO_SIZE = 11;
/** Stallo (vedi in testa): un giro intero di soli cambi carta, cioè tanti turni di fila quanti i giocatori. Poi, con
 *  l'opzione `stallo` di base ('pesca'), chi è di turno deve pescare dal tallone; con 'fine' la mano finisce [P]. */
export const stallTurns = (s) => s.n;
const stallEnds = (s) => s.options.stallo === 'fine';

// ---------- carte ----------
export const isJoker = (c) => c[0] === 'J';
export const rankOf = (c) => (isJoker(c) ? 0 : parseInt(c.slice(1), 10));
export const suitOf = (c) => c[0];
export const isWild = (c) => isJoker(c) || rankOf(c) === 2;
/** La carta senza la copia: 'H13#2' → 'H13'; tutti i jolly → 'J' (sono uguali). */
export const baseOf = (c) => (isJoker(c) ? 'J' : c.split('#')[0]);
const copyOf = (c) => (isJoker(c) ? Number(c.slice(1)) : Number(c.split('#')[1] || 0));
export function cardPoints(c){
  if (isJoker(c)) return 30;
  const r = rankOf(c);
  return r === 2 ? 20 : r === 1 ? 15 : r >= 8 ? 10 : 5;
}
export const sumPoints = (cards) => cards.reduce((t, c) => t + cardPoints(c), 0);
export function cmpCards(a, b){ return ORDER[a[0]] - ORDER[b[0]] || rankOf(a) - rankOf(b) || copyOf(a) - copyOf(b); }
export const sortCards = (list) => list.slice().sort(cmpCards);

export function deck108(){
  const out = [];
  for (let k = 1; k <= 2; k++) for (const s of SUITS) for (let r = 1; r <= 13; r++) out.push(`${s}${r}#${k}`);
  for (let j = 1; j <= 4; j++) out.push(`J${j}`);
  return out;
}

export const teamOf = (s, seat) => (s.n === 4 ? seat % 2 : seat);
const teamCount = (n) => (n === 4 ? 2 : n);
export const partnerOf = (s, seat) => (s.n === 4 ? (seat + 2) % 4 : null);

// ---------- combinazioni ----------
/** Gruppo: carte dello stesso valore (non 2) con al più una matta. null se non valido. */
export function groupInfo(cards){
  if (cards.length < 3) return null;
  let wilds = 0, rank = null, naturals = 0;
  for (const c of cards){
    if (isWild(c)){ wilds++; continue; }
    const r = rankOf(c);
    if (rank == null) rank = r; else if (r !== rank) return null;
    naturals++;
  }
  if (!naturals || wilds > 1) return null;
  return { kind: 'gruppo', rank, wild: wilds === 1, naturals, size: cards.length };
}

/**
 * Scala: carte dello stesso seme in fila, con al più una matta oltre alla pinella che sta al posto del 2. Tra le letture
 * possibili (asso basso o alto, pinella naturale o matta) sceglie la migliore: pulita se si può, poi quella con il
 * tratto di naturali più lungo. order: le carte disposte dalla più bassa alla più alta, con la matta al suo posto
 * (libera: in fondo, sotto la più bassa).
 */
export function seqInfo(cards){
  if (cards.length < 3 || cards.length > 14) return null;
  const others = [], twos = [];
  let jokers = 0;
  for (const c of cards){
    if (isJoker(c)) jokers++;
    else if (rankOf(c) === 2) twos.push(c);
    else others.push(c);
  }
  if (!others.length) return null;
  const s = others[0][0];
  if (others.some((c) => c[0] !== s)) return null;
  const ranks = others.map(rankOf);
  if (new Set(ranks).size !== ranks.length) return null;      // due carte uguali (anche due assi) in una scala: no
  const ownTwos = twos.filter((c) => c[0] === s).length;
  let best = null;
  for (const acePos of ranks.includes(1) ? [1, 14] : [1]){
    for (const nat2 of ownTwos ? [0, 1] : [0]){
      const P = ranks.map((r) => (r === 1 ? acePos : r));
      if (nat2) P.push(2);
      const wilds = jokers + twos.length - nat2;
      if (wilds > 1) continue;
      P.sort((a, b) => a - b);
      const lo = P[0], hi = P[P.length - 1], holes = hi - lo + 1 - P.length;
      if (holes > wilds) continue;
      if (holes === 0 && wilds === 1 && lo === 1 && hi === 14) continue;
      if (P.length + wilds > 14) continue;
      let run = 1, longest = 1;
      for (let i = 1; i < P.length; i++){ run = P[i] === P[i - 1] + 1 ? run + 1 : 1; if (run > longest) longest = run; }
      const cand = { kind: 'scala', suit: s, wild: wilds === 1, naturals: P.length, longest, size: cards.length, lo, hi, acePos, nat2, holes };
      if (!best || (best.wild && !cand.wild) || (best.wild === cand.wild && cand.longest > best.longest)) best = cand;
    }
  }
  if (!best) return null;
  // disposizione: ogni naturale al suo posto, la matta nel buco oppure sotto la più bassa (sopra se la più bassa è l'asso)
  const at = new Map(), rest = [];
  let twoUsed = false;
  for (const c of sortCards(cards)){
    const r = rankOf(c);
    if (isJoker(c)) rest.push(c);
    else if (r === 2){ if (best.nat2 && !twoUsed && c[0] === s){ at.set(2, c); twoUsed = true; } else rest.push(c); }
    else at.set(r === 1 ? best.acePos : r, c);
  }
  if (rest.length){
    let w = null;
    if (best.holes) { for (let p = best.lo; p <= best.hi; p++) if (!at.has(p)){ w = p; break; } }
    else w = best.lo > 1 ? best.lo - 1 : best.hi + 1;
    at.set(w, rest[0]);
    best.wildPos = w;
  }
  best.order = [...at.keys()].sort((a, b) => a - b).map((p) => at.get(p));
  return best;
}

/** Gruppo o scala (le due cose non possono coincidere). */
export const meldInfo = (cards) => groupInfo(cards) || seqInfo(cards);

/** Tipo di burraco (null se il gioco ha meno di 7 carte), secondo la variante dei premi. */
export function burracoType(info, premi = 'semipulito'){
  if (!info || info.size < 7) return null;
  if (!info.wild){
    if (premi === 'completi' && info.kind === 'gruppo' && info.naturals === 8) return 'super';
    if (premi === 'completi' && info.kind === 'scala' && info.naturals === 13) return 'reale';
    return 'pulito';
  }
  const semi = info.kind === 'gruppo' ? info.naturals >= 7 : info.longest >= 7;
  return premi !== 'base' && semi ? 'semipulito' : 'sporco';
}

function describe(kind, cards){
  const info = kind === 'gruppo' ? groupInfo(cards) : seqInfo(cards);
  if (!info) return null;
  return { info, order: kind === 'gruppo' ? [...sortCards(cards.filter((c) => !isWild(c))), ...cards.filter(isWild)] : info.order };
}

// ---------- scelta canonica tra le gemelle ----------
/** Carte in mano per «base», nell'ordine in cui si usano: prima la carta raccolta dal monte di una carta, poi #1, #2. */
function poolOf(hand, blocked){
  const by = new Map();
  for (const c of sortCards(hand)){ const b = baseOf(c); if (!by.has(b)) by.set(b, []); by.get(b).push(c); }
  if (blocked && by.has(baseOf(blocked))){
    const l = by.get(baseOf(blocked)), i = l.indexOf(blocked);
    if (i > 0){ l.splice(i, 1); l.unshift(blocked); }
  }
  return by;
}
const have = (by, b) => (by.get(b) || []).length;

/**
 * Forma canonica di una mossa costruita dall'interfaccia: le carte scelte si sostituiscono con le gemelle che legal()
 * usa (stesso numero per ogni base), poi si ordinano. Per lo scarto: la carta della stessa base che si può scartare.
 */
export function canonMove(hand, move, blocked = null){
  if (!move || typeof move !== 'object') return move;
  if (move.type === 'scarta'){
    const b = baseOf(String(move.card));
    const card = sortCards(hand.filter((c) => baseOf(c) === b && c !== blocked))[0] || move.card;
    return { type: 'scarta', card };
  }
  if (move.type !== 'cala' && move.type !== 'attacca') return move;
  const by = poolOf(hand, blocked), count = new Map();
  for (const c of move.cards || []) count.set(baseOf(c), (count.get(baseOf(c)) || 0) + 1);
  const cards = [];
  for (const [b, k] of count){
    const l = by.get(b) || [];
    if (l.length < k) return move;            // carte che non ha: la mossa resta com'è e sarà rifiutata
    cards.push(...l.slice(0, k));
  }
  const sorted = sortCards(cards);
  return move.type === 'cala' ? { type: 'cala', cards: sorted } : { type: 'attacca', meld: move.meld, cards: sorted };
}

// ---------- generazione delle calate e degli attacchi ----------
/** Gruppi di valore rank: E = carte già in tavola ([] per un gruppo nuovo). Restituisce le scelte di carte dalla mano. */
function groupAdds(rank, E, by){
  const eWild = E.some(isWild);
  const avail = SUITS.map((s) => have(by, s + rank));
  const wilds = eWild ? [null] : [null, ...WILD_BASES.filter((w) => have(by, w) > 0)];
  const out = [];
  const k = [0, 0, 0, 0];
  const visit = (i) => {
    if (i < 4){ for (k[i] = 0; k[i] <= avail[i]; k[i]++) visit(i + 1); return; }
    const nat = k[0] + k[1] + k[2] + k[3];
    for (const w of wilds){
      const add = nat + (w ? 1 : 0);
      if (!add || E.length + add < 3) continue;
      if (!E.length && nat < 2) continue;
      const cards = [];
      for (let j = 0; j < 4; j++) if (k[j]) cards.push(...by.get(SUITS[j] + rank).slice(0, k[j]));
      if (w) cards.push(by.get(w)[0]);
      out.push(sortCards(cards));
    }
  };
  visit(0);
  return out;
}

/**
 * Scale del seme s: E = carte già in tavola ([] per una scala nuova). Si prova ogni tratto [a, b] di posizioni (1 = asso
 * basso, 14 = asso alto) con al più un buco per la matta; ogni scelta di carte dalla mano compare una volta sola.
 */
function seqAdds(s, E, by){
  const out = new Map();
  const eNat = new Set();
  let eTwos = 0, eWild = 0;
  for (const c of E){
    if (isJoker(c)){ eWild++; continue; }
    const r = rankOf(c);
    if (r === 2){ if (c[0] === s) eTwos++; else eWild++; } else eNat.add(r);
  }
  const handNat = (r) => have(by, s + r);
  const aceAvail = eNat.has(1) || handNat(1) > 0;
  for (const acePos of aceAvail ? [1, 14] : [1]){
    const rankAt = (p) => (p === 14 ? 1 : p);
    const availAt = (p) => {
      if ((p === 1 && acePos !== 1) || (p === 14 && acePos !== 14)) return false;
      const r = rankAt(p);
      return r === 2 ? eTwos > 0 || handNat(2) > 0 : eNat.has(r) || handNat(r) > 0;
    };
    const must = new Set([...eNat].map((r) => (r === 1 ? acePos : r)));
    const minMust = must.size ? Math.min(...must) : 15, maxMust = must.size ? Math.max(...must) : 0;
    const emit = (a, b, h) => {
      const need = new Map();
      let twoFromE = false;
      for (let p = a; p <= b; p++){
        if (p === h) continue;
        const r = rankAt(p);
        if (r === 2){ if (eTwos > 0) twoFromE = true; else need.set(s + '2', 1); }
        else if (!eNat.has(r)) need.set(s + r, 1);
      }
      const wl = eWild + eTwos - (twoFromE ? 1 : 0);   // matte già in tavola che restano matte
      if (wl > 1) return;
      const nat = b - a + 1 - (h != null ? 1 : 0);
      const room = a > 1 || b < 14;
      const variants = [];
      if (h != null){ if (wl === 1) variants.push(null); else variants.push(...WILD_BASES); }
      else if (wl === 1){ if (room) variants.push(null); }
      else { variants.push(null); if (room) variants.push(...WILD_BASES); }
      for (const w of variants){
        const total = nat + (wl || w ? 1 : 0);
        if (total < 3 || total > 14) continue;
        const use = new Map(need);
        if (w) use.set(w, (use.get(w) || 0) + 1);
        let ok = true;
        for (const [base, k] of use) if (have(by, base) < k){ ok = false; break; }
        if (!ok) continue;
        const cards = [];
        for (const [base, k] of use) cards.push(...by.get(base).slice(0, k));
        if (!cards.length) continue;
        const sorted = sortCards(cards);
        const key = sorted.join(',');
        if (!out.has(key)) out.set(key, sorted);
      }
    };
    for (let a = 1; a <= 14; a++){
      if (a > minMust) break;
      if (!availAt(a)) continue;
      let gap = null;
      for (let b = a + 1; b <= 14; b++){
        if (!availAt(b)){ if (gap != null) break; gap = b; continue; }
        if (b < maxMust) continue;
        if (acePos === 14 && b !== 14) continue;       // con l'asso alto contano solo i tratti che arrivano all'asso
        if (gap != null) emit(a, b, gap);
        else {
          emit(a, b, null);
          for (let p = a + 1; p < b; p++) if (!must.has(p)) emit(a, b, p);
        }
      }
    }
  }
  return [...out.values()];
}

// ---------- vincoli di fine turno ----------
const closingRound = (s) => s.turnNo >= s.n;           // [F art. 32.1]: tutti hanno giocato almeno una volta
const teamMelds = (s, team) => s.melds.filter((m) => m.team === team);
const hasBurraco = (s, team) => teamMelds(s, team).some((m) => m.cards.length >= 7);
const pozzettoTaken = (s, team) => s.pozzetto[team] != null;

// Perché una mossa non va per i vincoli di fine turno: sono anche le frasi di view.vincolo.
const WHY = Object.freeze({
  burraco: 'Per chiudere serve almeno un burraco.',
  giro: 'Non si può chiudere nel primo giro.',
  matta: 'Non si può chiudere scartando una matta.',
  scarto: 'Per chiudere devi tenere una carta da scartare.',
  raccolta: 'Non puoi scartare la carta appena presa dagli scarti.',
  stallo: 'Per un giro tutti hanno preso la carta scartata: ora devi pescare dal mazzo.',
});
/** Dopo un giro di soli cambi carta chi è di turno, prima di pescare, deve pescare dal tallone (vedi in testa). */
const mustDrawNow = (s) => s.phase === 'play' && !s.drawn && s.mustDraw != null && s.stock.length > 2;

/** Dopo aver calato o attaccato cards (al gioco meld, o nuovo), al giocatore resta una mossa valida? null se sì,
 *  altrimenti il motivo (una frase di WHY). */
function afterWhy(s, seat, cards, meld){
  const hand = s.hands[seat], team = teamOf(s, seat);
  const left = hand.length - cards.length;
  if (left === 0) return !pozzettoTaken(s, team) && s.pozzetti.length > 0 ? null : WHY.scarto;   // al volo
  if (left > 1) return null;
  const last = hand.find((c) => !cards.includes(c));
  if (last === s.blocked) return WHY.raccolta;
  if (!pozzettoTaken(s, team)) return null;              // scarterà l'ultima e prenderà il pozzetto
  if (!closingRound(s)) return WHY.giro;
  if (isWild(last)) return WHY.matta;
  return hasBurraco(s, team) || (meld ? meld.cards.length : 0) + cards.length >= 7 ? null : WHY.burraco;
}
const afterOk = (s, seat, cards, meld) => !afterWhy(s, seat, cards, meld);

/** Lo scarto di card (che è in mano) chiude il turno secondo le regole? null se sì, altrimenti il motivo. */
function discardWhy(s, seat, card){
  const hand = s.hands[seat], team = teamOf(s, seat);
  if (card === s.blocked) return WHY.raccolta;
  if (hand.length > 1) return null;
  if (!pozzettoTaken(s, team)) return s.pozzetti.length > 0 ? null : WHY.scarto;
  if (!closingRound(s)) return WHY.giro;
  if (isWild(card)) return WHY.matta;
  return hasBurraco(s, team) ? null : WHY.burraco;
}
const discardOk = (s, seat, card) => s.hands[seat].includes(card) && !discardWhy(s, seat, card);

/** Tutte le calate valide (prima dei vincoli di fine turno), come elenchi canonici di carte. */
export function meldOptions(hand, { teamGroupRanks = [], blocked = null } = {}){
  const by = poolOf(hand, blocked), taken = new Set(teamGroupRanks), out = [];
  for (const r of GROUP_RANKS) if (!taken.has(r)) out.push(...groupAdds(r, [], by));
  for (const s of SUITS) out.push(...seqAdds(s, [], by));
  return out;
}
/** Tutti gli attacchi validi al gioco meld ({ kind, cards, suit | rank }). */
export function attachOptions(hand, meld, { blocked = null } = {}){
  const by = poolOf(hand, blocked);
  return meld.kind === 'gruppo' ? groupAdds(meld.rank, meld.cards, by) : seqAdds(meld.suit, meld.cards, by);
}

/** Calate e attacchi che le carte di seat permettono, prima dei vincoli di fine turno: [{ move, cards, meld }]. */
function meldMoves(s, seat, by){
  const team = teamOf(s, seat), out = [];
  const groupRanks = new Set(teamMelds(s, team).filter((m) => m.kind === 'gruppo').map((m) => m.rank));
  for (const r of GROUP_RANKS){
    if (groupRanks.has(r)) continue;
    for (const cards of groupAdds(r, [], by)) out.push({ move: { type: 'cala', cards }, cards, meld: null });
  }
  for (const suit of SUITS) for (const cards of seqAdds(suit, [], by)) out.push({ move: { type: 'cala', cards }, cards, meld: null });
  for (const m of teamMelds(s, team)){
    const adds = m.kind === 'gruppo' ? groupAdds(m.rank, m.cards, by) : seqAdds(m.suit, m.cards, by);
    for (const cards of adds) out.push({ move: { type: 'attacca', meld: m.id, cards }, cards, meld: m });
  }
  return out;
}

/**
 * Perché qualcosa è fermo nel turno di seat (view.vincolo): la prima regola di chiusura che toglie a seat una calata,
 * un attacco o uno scarto che le carte permetterebbero (serve un burraco, non nel primo giro, non con una matta, una
 * carta da scartare), poi la carta appena raccolta dagli scarti. null se non c'è niente di fermo.
 */
function vincoloOf(s, seat){
  if (s.phase === 'play' && s.turn === seat && mustDrawNow(s)) return WHY.stallo;
  if (s.phase !== 'play' || s.turn !== seat || !s.drawn || s.covered[seat]) return null;
  const by = poolOf(s.hands[seat], s.blocked);
  const why = new Set(meldMoves(s, seat, by).map((c) => afterWhy(s, seat, c.cards, c.meld)));
  for (const list of by.values()) for (const card of list) why.add(discardWhy(s, seat, card));
  return [WHY.burraco, WHY.giro, WHY.matta, WHY.scarto, WHY.raccolta].find((w) => why.has(w)) || null;
}

// ---------- mano ----------
function newDeal(s, rng){
  const d = shuffle(deck108(), rng);
  const first = (s.dealer + 1) % s.n;
  s.hands = Array.from({ length: s.n }, () => []);
  for (let r = 0; r < HAND_SIZE; r++) for (let k = 0; k < s.n; k++) s.hands[(first + k) % s.n].push(d.shift());
  s.hands = s.hands.map(sortCards);
  s.pozzetti = [d.splice(0, POZZETTO_SIZE), d.splice(0, POZZETTO_SIZE)];
  s.pile = [d.shift()];
  s.stock = d;
  s.melds = []; s.nextMeld = 1;
  s.pozzetto = Array(teamCount(s.n)).fill(null);
  s.covered = Array(s.n).fill(false);
  s.turn = first; s.turnNo = 0; s.drawn = false; s.blocked = null; s.took1 = false; s.melded = false;
  s.stall = 0; s.mustDraw = null; s.lastTurn = false; s.fresh = []; s.last = null; s.summary = null;
  s.phase = 'play';
  s.dealNo++;
  s.rng = rng.state();
}

function finishHand(s, reason, closer){
  const T = teamCount(s.n);
  const rows = Array.from({ length: T }, () => ({ melded: 0, burrachi: [], bonus: 0, close: 0, inHand: 0, cardsLeft: 0, pozzetto: 0, total: 0 }));
  for (const m of s.melds){
    const r = rows[m.team];
    r.melded += sumPoints(m.cards);
    const b = burracoType(describe(m.kind, m.cards)?.info, s.options.premi);
    if (b){ r.burrachi.push(b); r.bonus += BONUS[b]; }
  }
  s.hands.forEach((h, seat) => { const r = rows[teamOf(s, seat)]; r.inHand += sumPoints(h); r.cardsLeft += h.length; });
  rows.forEach((r, t) => { if (!pozzettoTaken(s, t)) r.pozzetto = -NO_POZZETTO; });
  if (closer != null) rows[teamOf(s, closer)].close = CLOSING_BONUS;
  for (const r of rows) r.total = r.melded + r.bonus + r.close - r.inHand + r.pozzetto;
  s.scores = s.scores.map((p, t) => p + rows[t].total);
  s.summary = { deal: s.dealNo, reason, closer, teams: rows, left: s.hands.map((h) => h.length) };
  s.turn = null; s.drawn = false; s.blocked = null; s.fresh = []; s.covered = Array(s.n).fill(false);
  const target = s.options.punti;
  const top = Math.max(...s.scores), leaders = s.scores.filter((p) => p === top).length;
  s.phase = !target || (top >= target && leaders === 1) ? 'over' : 'smazzata';
}

function endTurn(s, seat){
  if (s.n === 4){ s.covered[(seat + 2) % 4] = false; } else { s.covered[(seat + 1) % s.n] = false; }
  s.turn = (seat + 1) % s.n; s.turnNo++;
  s.drawn = false; s.blocked = null; s.took1 = false; s.melded = false; s.fresh = [];
}

const removeCards = (hand, cards) => hand.filter((c) => !cards.includes(c));
const isCardList = (x) => Array.isArray(x) && x.length > 0 && x.every((c) => typeof c === 'string') && new Set(x).size === x.length;

/** Dopo una calata o un attacco: se la mano è vuota, pozzetto al volo. */
function afterMeld(s, seat, last){
  const team = teamOf(s, seat);
  s.melded = true;
  s.stall = 0;                              // chi cala o attacca non fa il cambio carta: niente stallo
  if (!s.hands[seat].length){
    s.hands[seat] = sortCards(s.pozzetti.shift());
    s.pozzetto[team] = 'volo';
    s.fresh = s.hands[seat].slice();
    last.pozzetto = 'volo';
  }
  s.last = last;
}

export default {
  id: 'burraco',
  name: 'Burraco',
  players: { allowed: [2, 4] },
  options: {
    punti: { default: 1005, values: [505, 1005, 1505, 2005, 0], advanced: false,
      label: 'Si gioca fino a',
      names: { 505: '505 punti', 1005: '1005 punti', 1505: '1505 punti', 2005: '2005 punti', 0: 'Una mano sola' },
      help: 'Una mano sola è una partita breve. A 2005 punti ci vuole una serata.' },
    premi: { default: 'semipulito', values: ['base', 'semipulito', 'completi'], advanced: true,
      label: 'Quanto valgono i burrachi?',
      names: { base: 'Pulito 200, sporco 100', semipulito: 'Pulito 200, semipulito 150, sporco 100', completi: 'Anche super burraco 250 e burraco reale 300' },
      help: 'Il burraco pulito è senza matte, quello sporco ha una matta. Il semipulito ha la matta, ma anche almeno 7 carte di fila senza matta. L’ultima scelta aggiunge due premi dei tornei.' },
    stallo: { default: 'pesca', values: ['pesca', 'fine'], advanced: true,
      label: 'Che cosa succede se per un giro nessuno pesca?',
      names: { pesca: 'Il prossimo pesca dal mazzo', fine: 'La mano finisce' },
      help: 'Succede quando ognuno, a turno, prende l’unica carta degli scarti e ne scarta un’altra, senza calare né attaccare. Con «Il prossimo pesca dal mazzo» la mano va avanti.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'play', dealer: seats - 1, dealNo: 0, moveNo: 0,
      scores: Array(teamCount(seats)).fill(0), rng: null };
    newDeal(s, rng);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'smazzata') return [{ type: 'avanti' }];
    if (s.phase !== 'play' || s.turn !== seat) return [];
    if (!s.drawn){
      const out = [];
      if (s.stock.length > 2) out.push({ type: 'pesca' });
      if (s.pile.length && !mustDrawNow(s)) out.push({ type: 'raccogli' });
      return out;
    }
    const by = poolOf(s.hands[seat], s.blocked);
    const out = meldMoves(s, seat, by).filter((c) => afterOk(s, seat, c.cards, c.meld)).map((c) => c.move);
    for (const list of by.values()){
      const card = list.find((c) => c !== s.blocked);
      if (card && discardOk(s, seat, card)) out.push({ type: 'scarta', card });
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
    const type = action?.type;
    if (!state.drawn){
      if (type === 'pesca'){
        if (state.stock.length <= 2) throw new RuleError('Il mazzo è finito.');
        const s = structuredClone(state);
        const c = s.stock.shift();
        s.hands[seat] = sortCards([...s.hands[seat], c]);
        s.drawn = true; s.fresh = [c];
        s.stall = 0; s.mustDraw = null;                       // chi pesca rompe lo stallo
        if (s.stock.length <= 2) s.lastTurn = true;          // ha pescato la terzultima: ultimo turno
        s.moveNo++; s.last = { seat, type: 'pesca', n: s.moveNo };
        return s;
      }
      if (type === 'raccogli'){
        if (!state.pile.length) throw new RuleError('Non ci sono scarti da prendere.');
        if (mustDrawNow(state)) throw new RuleError(WHY.stallo);
        const s = structuredClone(state);
        const taken = s.pile;
        s.hands[seat] = sortCards([...s.hands[seat], ...taken]);
        s.took1 = taken.length === 1; s.blocked = taken.length === 1 ? taken[0] : null;
        s.pile = []; s.drawn = true; s.fresh = taken.slice();
        s.moveNo++; s.last = { seat, type: 'raccogli', cards: taken.slice(), n: s.moveNo };
        return s;
      }
      throw new RuleError('Prima pesca una carta o prendi gli scarti.');
    }
    const hand = state.hands[seat], team = teamOf(state, seat);
    if (type === 'cala'){
      const cards = action.cards;
      if (!isCardList(cards) || !cards.every((c) => hand.includes(c))) throw new RuleError('Non hai in mano tutte queste carte.');
      const info = meldInfo(cards);
      if (!info) throw new RuleError('Questa combinazione non è valida. Servono almeno 3 carte di fila dello stesso seme o 3 dello stesso valore, con al massimo una matta.');
      if (info.kind === 'gruppo' && teamMelds(state, team).some((m) => m.kind === 'gruppo' && m.rank === info.rank)) throw new RuleError('C’è già un tris di questo valore: attacca le carte a quello.');
      if (!afterOk(state, seat, cards, null)) throw new RuleError('Così non ti resta una carta da scartare.');
      const s = structuredClone(state);
      s.hands[seat] = removeCards(s.hands[seat], cards);
      const d = describe(info.kind, cards);
      const meld = { id: s.nextMeld++, team, kind: info.kind, cards: d.order, burraco: burracoType(d.info, s.options.premi) };
      if (info.kind === 'gruppo') meld.rank = info.rank; else meld.suit = info.suit;
      s.melds.push(meld);
      s.moveNo++;
      afterMeld(s, seat, { seat, type: 'cala', meld: meld.id, cards: sortCards(cards), n: s.moveNo });
      return s;
    }
    if (type === 'attacca'){
      const meld = state.melds.find((m) => m.id === action.meld);
      if (!meld || meld.team !== team) throw new RuleError('Puoi attaccare carte solo ai tuoi giochi o a quelli del compagno.');
      const cards = action.cards;
      if (!isCardList(cards) || !cards.every((c) => hand.includes(c))) throw new RuleError('Non hai in mano tutte queste carte.');
      const d = describe(meld.kind, [...meld.cards, ...cards]);
      if (!d || (meld.kind === 'gruppo' && d.info.rank !== meld.rank) || (meld.kind === 'scala' && d.info.suit !== meld.suit)) throw new RuleError('Queste carte non si attaccano a quel gioco.');
      if (!afterOk(state, seat, cards, meld)) throw new RuleError('Così non ti resta una carta da scartare.');
      const s = structuredClone(state);
      s.hands[seat] = removeCards(s.hands[seat], cards);
      const m = s.melds.find((x) => x.id === meld.id);
      m.cards = d.order; m.burraco = burracoType(d.info, s.options.premi);
      s.moveNo++;
      afterMeld(s, seat, { seat, type: 'attacca', meld: m.id, cards: sortCards(cards), n: s.moveNo });
      return s;
    }
    if (type === 'scarta'){
      const card = action.card;
      if (typeof card !== 'string' || !hand.includes(card)) throw new RuleError('Non hai questa carta in mano.');
      if (card === state.blocked) throw new RuleError('Non puoi scartare la carta appena presa dagli scarti.');
      if (!discardOk(state, seat, card)) throw new RuleError(pozzettoTaken(state, team) ? 'Per chiudere devi avere un burraco e scartare una carta che non sia una matta.' : 'Ora non puoi scartare questa carta.');
      const s = structuredClone(state);
      s.hands[seat] = removeCards(s.hands[seat], [card]);
      s.pile.push(card);
      s.moveNo++;
      const last = { seat, type: 'scarta', card, n: s.moveNo };
      let closed = false;
      if (!s.hands[seat].length){
        if (!pozzettoTaken(s, team)){
          s.hands[seat] = sortCards(s.pozzetti.shift());
          s.pozzetto[team] = 'scarto'; s.covered[seat] = true;
          last.pozzetto = 'scarto';
        } else { closed = true; last.close = true; }
      }
      s.last = last;
      // stallo (vedi in testa): conta i turni di fila fatti solo di cambio carta; dopo un giro intero chi segue pesca
      // dal tallone (mustDraw: il numero della mossa che ha finito il giro), oppure, con `stallo: 'fine'`, la mano finisce
      if (!closed) s.stall = s.took1 && !s.melded ? s.stall + 1 : 0;
      const giro = s.stall >= stallTurns(s);
      if (closed) finishHand(s, 'chiusura', seat);
      else if (s.lastTurn) finishHand(s, 'tallone', null);
      else if (giro && stallEnds(s)) finishHand(s, 'stallo', null);
      else {
        endTurn(s, seat);
        if (giro && s.stock.length > 2) s.mustDraw = s.moveNo;
      }
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Burraco.');
  },

  /** seat null = tavolo comune (TV): nessuna carta in mano. Mai il tallone, i pozzetti, le mani altrui o il generatore.
   *  vincolo: perché qualcosa è fermo nel turno (vedi vincoloOf), solo per chi è di turno; per tutti gli altri null. */
  view(s, seat){
    const v = {
      phase: s.phase, turn: s.turn, dealer: s.dealer, seats: s.n, deal: s.dealNo, turnNo: s.turnNo, drawn: s.drawn,
      teams: Array.from({ length: s.n }, (_, i) => teamOf(s, i)),
      scores: s.scores, target: s.options.punti, premi: s.options.premi,
      stockCount: s.stock.length, pozzettiLeft: s.pozzetti.length, pozzetto: s.pozzetto, covered: s.covered,
      pile: s.pile, blocked: s.blocked, melds: s.melds,
      handCounts: s.hands.map((h) => h.length),
      lastTurn: s.lastTurn, stall: s.stall, closingRound: closingRound(s),
      // dopo un giro di soli cambi chi è di turno pesca dal tallone: null, oppure il numero della mossa che ha finito il
      // giro (finché non pesca; a mano finita non c'è più)
      mustDraw: s.phase === 'play' ? s.mustDraw ?? null : null,
      last: s.last, summary: s.phase === 'play' ? null : s.summary,
      vincolo: seat != null ? vincoloOf(s, seat) : null,
    };
    if (seat != null){
      v.seat = seat;
      v.hand = s.covered[seat] ? [] : s.hands[seat];
      v.fresh = s.turn === seat && !s.covered[seat] ? s.fresh : [];
    }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'play' ? s.turn : null };
    const top = Math.max(...s.scores);
    const winners = s.scores.flatMap((p, i) => (p === top ? [i] : []));
    return { over: true, turn: null, result: { points: s.scores.slice(), winners, draw: winners.length > 1, hands: s.dealNo } };
  },
};
