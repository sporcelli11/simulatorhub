// Scala 40 · regole del regolamento della Federazione Italiana Scala 40 (FISCA), da 2 a 6 giocatori, ognuno per sé.
// Fonti lette il 04/12/2026: https://www.fisca.it/regolamento_scala.html (regolamento ufficiale, artt. 1-9) ·
// https://it.wikipedia.org/wiki/Scala_40 (riassume la FISCA) · https://www.pagat.com/rummy/scala40.html ·
// docs/gaming-hub/ricerca/carte-italiane.md scheda 30.
//
// REGOLE (FISCA): due mazzi francesi con 4 jolly (108 carte). 13 carte a testa, una alla volta; una carta scoperta
// apre il pozzo (se è un jolly torna nel mazzo e se ne gira un'altra: Wikipedia), il resto è il tallone. Comincia chi
// sta dopo il mazziere. Al proprio turno: si pesca dal tallone; chi ha già aperto può invece prendere l'ultima carta
// del pozzo, ma deve usarla subito in un gioco calato o attaccato (art. 5.4). Poi si calano giochi:
// - SCALA: da 3 a 13 carte dello stesso seme in fila, più l'eventuale jolly fino a 14; l'asso sta prima del 2 o dopo
//   il re, mai in mezzo (K-A-2 no) e mai due assi veri nella stessa scala (pagat);
// - COMBINAZIONE: 3 o 4 carte dello stesso valore e di semi tutti diversi, jolly compreso;
// - al massimo UN jolly per gioco; niente giochi di soli jolly. Il jolly dichiara la carta che sostituisce.
// APERTURA: la prima volta si calano giochi che insieme valgono almeno 40 punti (art. 4: 2-10 il loro valore, figure
// 10, asso 1 prima del 2 e 11 nelle combinazioni o dopo il re; il jolly vale la carta che sostituisce). Dopo l'apertura
// si calano giochi di qualunque valore, si attaccano carte ai giochi di tutti e si può sostituire un jolly in tavola
// con la carta vera: il jolly va usato subito in un gioco calato o attaccato (art. 5.3). Il turno finisce scartando
// una carta. Non si può scartare una carta che si attacca a un gioco in tavola, salvo che si chiuda; in due giocatori
// chi ha aperto può (art. 5.4). Chi scarta l'ultima carta CHIUDE; non si può restare senza carte senza scartare
// (art. 6.2) e non si chiude al primo giro (art. 6.5). Finito il tallone, il pozzo tranne l'ultimo scarto si rimescola
// e torna tallone (art. 6.4). Punti di chi non ha chiuso: le carte in mano, jolly 25, asso 11, figure 10 (art. 7).
// Arrivato a 101 (o 201) si è eliminati; vince l'ultimo rimasto (art. 8). Il mazzo passa a sinistra (Wikipedia).
//
// DOVE LE FONTI DIFFERISCONO (scelta fatta → variante, se c'è):
// - Sostituzione del jolly: FISCA «usarlo in una combinazione o sequenza ovvero attaccarlo»; Wikipedia «per formare e
//   calare un gioco»; pagat «o tenerlo in mano». Qui FISCA.
// - Scarti che si attaccano: FISCA come sopra; pagat vieta solo prima dell'apertura. Qui FISCA. Se OGNI carta della
//   mano si attacca (caso che le fonti non risolvono; pagat lo segnala) si può scartare qualunque carta.
// - Chiusura «in mano» con meno di 40 punti: Wikipedia («quando si chiude in mano il valore totale delle carte può
//   anche essere inferiore a 40 punti») e Scala 40 Più (https://www.scala40piu.it/regole-del-gioco-di-scala-40, «il
//   valore totale delle carte calata può anche essere inferiore a 40») la ammettono; FISCA art. 4.1 chiede sempre 40
//   e all'art. 9b non fa eccezioni. Variante `inManoSotto40`: «No» (predefinito, FISCA; decisione dell'utente del
//   06/12/2026, G13) o «Sì»: chi non ha ancora aperto può aprire con meno di 40 punti solo se cala tutte le carte
//   tranne quella che scarta per chiudere (in mano gli resta una carta sola, e non al primo giro). È un'altra cosa
//   dalla variante `chiusuraInMano` (punti doppi), che vale lo stesso. Fonti:
//   docs/gaming-hub/ricerca/varianti-regionali.md §2.6.
// - Prima del turno in cui si chiude: FISCA «ogni giocatore deve aver compiuto almeno una mano»; pagat «nessuno chiude
//   al suo primo turno». Qui: si chiude dal secondo turno in poi (le due letture coincidono, il giro è in ordine).
// - Tallone e pozzo finiti insieme (succede solo con quasi tutte le carte calate): le fonti tacciono. Qui la mano
//   finisce senza chiusura e ognuno paga le carte che ha in mano (FISCA art. 6.1: «rimanere con il minor numero di
//   punti in mano»).
// - MANO FERMA (decisione dell'utente del 10/12/2026, scelta 1): può capitare che nessuno possa più chiudere (tutti con
//   una carta, in tavola solo combinazioni complete di quattro carte: si pesca e si scarta per sempre, circa 1 partita
//   su 75 fra due computer). Le fonti lette tacciono (docs/gaming-hub/ricerca/scala-40-piattaforme.md). Qui: se il
//   pozzo è già stato rimescolato due volte di fila senza che nessuno abbia calato, attaccato o sostituito un jolly,
//   quando il tallone finisce di nuovo la mano finisce senza chiusura e ognuno paga le carte che ha in mano, come nel
//   caso sopra. `s.fermo` conta le rimescolate di fila senza giochi nuovi; ogni gioco in tavola lo azzera.
//
// VARIANTI REALIZZATE (`options`): `uscita` 101 (predefinito), 201 (FISCA art. 8) o «una mano sola» (pagat: vince chi
// chiude, senza conti) · `aperturaConScarto` (FISCA art. 9a, pagat) · `chiusuraInMano` (FISCA art. 9b: chi apre e
// chiude nello stesso turno fa contare doppio, 100 fissi a chi ha ancora tutte le carte) · `aperturaSenzaJolly`
// (FISCA art. 9c) · `nonApertoCento` (pagat, Wikipedia: chi non ha aperto paga 100).
// · `inManoSotto40` (sopra) · `rientro` (pagat: «Many people play that a player who reaches or exceeds the target
// score is not eliminated if there is more than one player still in the game. Instead, the scores of all players
// who have reached or passed the target are reset equal to the highest score of any player who is below the
// target.»; FISCA art. 8 e Wikipedia: chi arriva al limite esce, ed è il predefinito). Con il rientro: se dopo la mano
// restano almeno due giocatori sotto il limite, chi lo ha raggiunto resta in gioco con i punti del più alto tra chi è
// sotto; se ne resta uno solo (o nessuno), si esce come sempre e la partita finisce. SCELTA NOSTRA: pagat dice «more
// than one player still in the game» e non spiega chi conta come «ancora in gioco»; qui lo leggiamo come «almeno due
// giocatori sotto il limite dopo la mano», perché chi ha appena raggiunto il limite è proprio chi sta per uscire, e
// con uno solo sotto il limite il rientro non lascerebbe mai finire la partita. FINISCE SEMPRE: in ogni mano
// tutti tranne chi chiude prendono almeno 2 punti (ognuno ha almeno una carta, e la carta più bassa vale 2); chi
// rientra prende un punteggio non più basso di chi resta sotto. Così la somma dei due punteggi più bassi cresce di
// almeno 2 a ogni mano, e resta sotto il doppio del limite finché la partita continua: al massimo un limite di mani.
// NON REALIZZATE (dichiarate): gioco a coppie in quattro, partita a punteggio fisso senza
// eliminazione, valori J 11 Q 12 K 13 A 14, chiusura al primo giro, chiusura senza scarto, poker scartato nel pozzo,
// scale spezzate a cinque carte, più jolly per gioco, la prima carta scoperta presa da chi apre il giro.
//
// SCELTE DEL PROGETTO (non sono regole: servono a giocare dal telefono):
// - L'apertura si COMPONE in privato: i giochi «preparati» restano sul telefono finché non valgono 40 e si calano
//   tutti insieme con «apri»; si possono togliere. Se si scarta senza aprire, tornano in mano senza che nessuno li veda.
// - Le carte doppie hanno un'identità ('H13#1', 'H13#2'; jolly 'J1'…'J4'). Le mosse valide usano sempre la copia con
//   il numero più basso, così l'elenco resta corto; una carta presa dal pozzo o un jolly da usare subito ha la
//   precedenza sulla sua gemella.
// - Mentre c'è una carta da usare subito (dal pozzo o il jolly sostituito) le mosse valide sono solo quelle che la
//   usano: l'ordine delle mosse cambia, il risultato possibile no. Il pozzo e la sostituzione si propongono solo se
//   poi la carta si può davvero usare (niente vicoli ciechi).
// Posti in ordine di gioco (0, 1, 2…): dal vivo si gira in senso orario, a sinistra del mazziere.
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);
export const SUITS = Object.freeze(['H', 'Q', 'F', 'P']);
export const OPENING = 40;
export const UNA_MANO = 'una mano sola';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** 'H13#2' → 'H13'; jolly 'J1' → 'J1'. */
export const face = (id) => id.split('#')[0];
export const isJolly = (id) => id[0] === 'J';
const suitOf = (f) => f[0];
const valOf = (f) => Number(f.slice(1));
/** La carta vera che corrisponde a una posizione: in scala 14 è l'asso alto. */
export const faceOfAs = (as) => `${suitOf(as)}${valOf(as) === 14 ? 1 : valOf(as)}`;

export function deck108(){
  const out = [];
  for (let k = 1; k <= 2; k++) for (const s of SUITS) for (let r = 1; r <= 13; r++) out.push(`${s}${r}#${k}`);
  for (let j = 1; j <= 4; j++) out.push(`J${j}`);
  return out;
}

/** Punti di una carta rimasta in mano (FISCA art. 7.1): jolly 25, asso 11, figure 10, le altre il loro valore. */
export function cardPoints(id){
  if (isJolly(id)) return 25;
  const r = valOf(face(id));
  return r === 1 ? 11 : r >= 11 ? 10 : r;
}
export const handPoints = (ids) => ids.reduce((t, c) => t + cardPoints(c), 0);
const posPoints = (v) => (v === 1 ? 1 : v === 14 ? 11 : v >= 11 ? 10 : v);
/** Valore di un gioco calato (art. 4): in scala l'asso basso 1 e alto 11; nelle combinazioni l'asso 11. */
export function meldPoints(m){
  if (m.kind === 'tris') return m.cards.length * (m.rank === 1 ? 11 : posPoints(m.rank));
  return m.cards.reduce((t, c) => t + posPoints(valOf(c.as)), 0);
}
export const hasJolly = (m) => m.cards.some((c) => isJolly(c.id));
const SUIT_ORDER = { H: 0, Q: 1, F: 2, P: 3 };
/** Ordine della mano sul telefono: per seme, poi per valore; i jolly in fondo. */
export function sortHand(ids){
  return ids.slice().sort((a, b) => {
    if (isJolly(a) || isJolly(b)) return isJolly(a) - isJolly(b) || a.localeCompare(b);
    const fa = face(a), fb = face(b);
    return SUIT_ORDER[suitOf(fa)] - SUIT_ORDER[suitOf(fb)] || valOf(fa) - valOf(fb) || a.localeCompare(b);
  });
}

/** Una copia per faccia (la più bassa, oppure `prefer` se è di quella faccia) e il primo jolly. */
function canon(ids, prefer){
  const byFace = new Map(), jollies = [];
  for (const id of ids.slice().sort()){
    if (isJolly(id)) jollies.push(id);
    else if (!byFace.has(face(id))) byFace.set(face(id), id);
  }
  if (prefer && !isJolly(prefer) && ids.includes(prefer)) byFace.set(face(prefer), prefer);
  if (prefer && isJolly(prefer) && ids.includes(prefer)) jollies.unshift(prefer);
  return { byFace, jolly: jollies[0] || null };
}
/** Le carte che si possono proporre come mossa: una per faccia e un jolly. */
export function canonical(ids, prefer){
  const { byFace, jolly } = canon(ids, prefer);
  return [...byFace.values(), ...(jolly ? [jolly] : [])];
}

const SUBSETS = (() => {             // sottoinsiemi dei quattro semi, da 2 a 4 elementi
  const out = [];
  for (let mask = 0; mask < 16; mask++){
    const sub = SUITS.filter((_, i) => mask & (1 << i));
    if (sub.length >= 2) out.push(sub);
  }
  return out;
})();

/**
 * Tutti i giochi che si possono calare con queste carte (una copia per faccia, al massimo un jolly).
 * Ogni gioco: { kind: 'scala'|'tris', suit|rank, cards: [{ id, as }] }; as = la carta rappresentata, seme+valore
 * (in scala da 1 a 14: 14 è l'asso dopo il re). Le carte sono in ordine: scala per valore, combinazione per seme.
 */
export function meldsFrom(ids, prefer){
  const { byFace, jolly } = canon(ids, prefer);
  const out = [];
  for (let r = 1; r <= 13; r++){
    const have = SUITS.filter((s) => byFace.has(`${s}${r}`));
    if (have.length < 2) continue;
    for (const sub of SUBSETS){
      if (!sub.every((s) => have.includes(s))) continue;
      const real = sub.map((s) => ({ id: byFace.get(`${s}${r}`), as: `${s}${r}` }));
      if (sub.length >= 3) out.push({ kind: 'tris', rank: r, cards: real });
      if (jolly && sub.length <= 3){
        for (const miss of SUITS.filter((s) => !sub.includes(s))){
          const cards = [...real, { id: jolly, as: `${miss}${r}` }].sort((a, b) => SUIT_ORDER[suitOf(a.as)] - SUIT_ORDER[suitOf(b.as)]);
          out.push({ kind: 'tris', rank: r, cards });
        }
      }
    }
  }
  for (const s of SUITS){
    const idAt = (v) => byFace.get(`${s}${v === 14 ? 1 : v}`);
    for (let lo = 1; lo <= 12; lo++){
      const missing = [];
      for (let hi = lo; hi <= 14; hi++){
        if (!idAt(hi) || (hi === 14 && lo === 1)) missing.push(hi);     // l'asso vero sta in una sola posizione
        if (missing.length > (jolly ? 1 : 0)) break;
        if (hi - lo < 2) continue;                                       // almeno tre carte (due vere)
        const cards = [];
        for (let v = lo; v <= hi; v++) cards.push({ id: missing[0] === v ? jolly : idAt(v), as: `${s}${v}` });
        out.push({ kind: 'scala', suit: s, cards });
      }
    }
  }
  return out;
}

/** Dove si può attaccare la carta id al gioco m: elenco delle carte che rappresenterebbe (as). */
export function attachOptions(m, id){
  const n = m.cards.length, jol = isJolly(id);
  if (jol && hasJolly(m)) return [];
  if (m.kind === 'tris'){
    if (n >= 4) return [];
    const used = m.cards.map((c) => suitOf(c.as));
    if (jol) return SUITS.filter((s) => !used.includes(s)).map((s) => `${s}${m.rank}`).slice(0, n === 3 ? 1 : 0);
    const f = face(id);
    return valOf(f) === m.rank && !used.includes(suitOf(f)) ? [f] : [];
  }
  if (n >= 14) return [];
  const lo = valOf(m.cards[0].as), hi = valOf(m.cards[n - 1].as);
  let pos;
  if (jol) pos = [lo - 1, hi + 1];
  else {
    const f = face(id);
    if (suitOf(f) !== m.suit) return [];
    pos = valOf(f) === 1 ? [1, 14] : [valOf(f)];
  }
  const realAce = (c) => !isJolly(c.id);
  return pos.filter((p) => (p === lo - 1 || p === hi + 1) && p >= 1 && p <= 14
    && !(!jol && p === 1 && hi === 14 && realAce(m.cards[n - 1])) && !(!jol && p === 14 && lo === 1 && realAce(m.cards[0])))
    .map((p) => `${m.suit}${p}`);
}

/** La carta vera id può prendere il posto del jolly nel gioco m? */
function replacesJolly(m, id){
  if (isJolly(id)) return false;
  const j = m.cards.find((c) => isJolly(c.id));
  return !!j && faceOfAs(j.as) === face(id);
}

const moveOf = (type, m) => ({ type, cards: m.cards.map((c) => c.id), jolly: m.cards.find((c) => isJolly(c.id))?.as || null });
const findMeld = (ids, prefer, action) => meldsFrom(ids, prefer).find((m) => same(moveOf(action.type, m), action));

/**
 * Cerca un'apertura: giochi disgiunti presi da ids che valgono almeno target, lasciando in mano almeno minKeep
 * carte e, se c'è, usando la carta must. clean: solo giochi senza jolly. Ricerca limitata (budget) e prudente: se
 * non trova niente restituisce null. Le copie doppie contano: due giochi uguali si possono fare con le gemelle.
 */
export function findOpening(ids, { target = OPENING, must = null, minKeep = 1, clean = false, budget = 4000 } = {}){
  if (target <= 0) return [];
  const count = new Map();
  for (const id of ids){ const k = isJolly(id) ? 'J' : face(id); count.set(k, (count.get(k) || 0) + 1); }
  const keyOf = (c) => (isJolly(c.id) ? 'J' : face(c.id));
  let melds = meldsFrom(ids, must).filter((m) => !clean || !hasJolly(m))
    .map((m) => ({ m, keys: m.cards.map(keyOf), pts: meldPoints(m) }));
  melds.sort((a, b) => b.pts - a.pts || a.keys.length - b.keys.length);
  const mustKey = must ? (isJolly(must) ? 'J' : face(must)) : null;
  const maxOf = (k) => (k === 'J' ? 11 : valOf(k) === 1 ? 11 : posPoints(valOf(k)));
  let rest = 0;
  for (const [k, c] of count) rest += maxOf(k) * c;
  const maxUse = ids.length - minKeep;
  let nodes = 0, found = null;
  const picked = [];
  const walk = (from, total, used, restMax) => {
    if (found || ++nodes > budget) return;
    if (total >= target && (!mustKey || picked.some((p) => p.keys.includes(mustKey)))){ found = picked.slice(); return; }
    if (total + restMax < target) return;
    for (let i = from; i < melds.length; i++){
      const x = melds[i];
      if (picked.length === 0 && mustKey && !x.keys.includes(mustKey)) continue;
      if (used + x.keys.length > maxUse) continue;
      if (!x.keys.every((k) => count.get(k) > 0)) continue;
      // due volte la stessa faccia nello stesso gioco non capita mai (un gioco usa facce diverse)
      for (const k of x.keys) count.set(k, count.get(k) - 1);
      picked.push(x);
      walk(picked.length === 1 && mustKey ? 0 : i, total + x.pts, used + x.keys.length, restMax - x.keys.reduce((t, k) => t + maxOf(k), 0));
      picked.pop();
      for (const k of x.keys) count.set(k, count.get(k) + 1);
      if (found || nodes > budget) return;
    }
  };
  walk(0, 0, 0, rest);
  if (!found) return null;
  // dalle facce alle carte vere: la carta must per prima, poi le copie in ordine
  const left = ids.slice().sort();
  if (must) left.splice(left.indexOf(must), 1), left.unshift(must);
  return found.map(({ m }) => ({ ...m, cards: m.cards.map((c) => {
    const k = keyOf(c);
    const i = left.findIndex((id) => (isJolly(id) ? 'J' : face(id)) === k);
    const id = left.splice(i, 1)[0];
    return { id, as: c.as };
  }) }));
}

/**
 * Variante `inManoSotto40`: giochi disgiunti che usano tutte le carte di ids tranne una (lo scarto per chiudere), di
 * qualunque valore. null se non ci sono (o se la ricerca, limitata, non li trova). Serve al computer.
 */
export function closeInHandPlan(ids, { budget = 3000 } = {}){
  let nodes = 0;
  const walk = (rest, skipped) => {
    if (++nodes > budget) return null;
    if (!rest.length) return skipped ? [] : null;
    const c = rest.slice().sort()[0];
    for (const m of meldsFrom(rest, c)){
      if (!m.cards.some((x) => x.id === c)) continue;
      const used = new Set(m.cards.map((x) => x.id));
      const sub = walk(rest.filter((id) => !used.has(id)), skipped);
      if (sub) return [m, ...sub];
    }
    if (!skipped) return walk(rest.filter((id) => id !== c), true);
    return null;
  };
  return walk(ids.slice(), false);
}

// ---------- stato ----------
const alive = (s) => s.out.flatMap((o, i) => (o ? [] : [i]));
function nextAlive(s, seat){
  for (let k = 1; k <= s.n; k++){ const p = (seat + k) % s.n; if (!s.out[p]) return p; }
  return seat;
}
/** Carte da tenere in mano dopo aver calato: una per lo scarto; due al primo giro, quando non si può chiudere. */
const keepOf = (s, seat) => (s.turns[seat] >= 1 ? 1 : 2);
const stagedIds = (s) => new Set(s.stage.flatMap((m) => m.cards.map((c) => c.id)));
const poolOf = (s, seat) => { const st = stagedIds(s); return s.hands[seat].filter((id) => !st.has(id)); };

function deal(s){
  const rng = createRng(ZERO_SEED, s.rng);
  const deck = shuffle(deck108(), rng);
  s.hands = Array.from({ length: s.n }, () => []);
  const order = [];
  for (let p = nextAlive(s, s.dealer); ; p = nextAlive(s, p)){ order.push(p); if (p === s.dealer) break; }
  for (let r = 0; r < 13; r++) for (const p of order) s.hands[p].push(deck.pop());
  let top = deck.pop();
  while (isJolly(top)){ deck.splice(rng.int(deck.length + 1), 0, top); top = deck.pop(); }   // il jolly torna nel mazzo
  s.tallone = deck; s.pozzo = [top];
  s.rng = rng.state();
  s.melds = []; s.opened = Array(s.n).fill(false); s.turns = Array(s.n).fill(0);
  s.stage = []; s.must = null; s.openedNow = false; s.fermo = 0;
  s.phase = 'pesca'; s.turn = order[0]; s.summary = null; s.final = false;
  s.last = null;
}

/** Fine della mano: chi ha chiuso 0, gli altri pagano le carte in mano. closer null: tallone e pozzo finiti, oppure
 * mano ferma (stallo: true). */
function closeHand(s, closer, stallo = false){
  const inMano = closer != null && s.options.chiusuraInMano && s.openedNow;
  const pts = Array(s.n).fill(0);
  const before = alive(s);
  for (const p of before){
    if (p === closer) continue;
    if (!s.opened[p] && (s.options.nonApertoCento || inMano)) pts[p] = 100;
    else pts[p] = handPoints(s.hands[p]) * (inMano ? 2 : 1);
  }
  s.scores = s.scores.map((x, i) => x + pts[i]);
  const single = s.options.uscita === UNA_MANO;
  let reached = single ? [] : before.filter((p) => s.scores[p] >= s.options.uscita);
  // variante `rientro` (pagat): con almeno due sotto il limite, chi lo ha raggiunto prende i punti del più alto di loro
  const under = before.filter((p) => !reached.includes(p));
  const rientro = [];
  if (s.options.rientro && reached.length && under.length >= 2){
    const top = Math.max(...under.map((p) => s.scores[p]));
    for (const p of reached){ rientro.push({ seat: p, from: s.scores[p], to: top }); s.scores[p] = top; }
    reached = [];
  }
  const newOut = reached;
  for (const p of newOut) s.out[p] = true;
  if (newOut.length) s.outOrder.push(newOut);
  const left = alive(s);
  s.final = single || left.length <= 1;
  let winners = null;
  if (s.final){
    if (single) winners = closer != null ? [closer] : lowest(before, pts);
    else winners = left.length ? left : lowest(before, s.scores);
  }
  s.summary = { hand: s.handNo, closer, inMano, stallo, points: pts, scores: s.scores.slice(), out: newOut, rientro,
    hands: s.hands.map((h, i) => (before.includes(i) ? sortHand(h) : null)), opened: s.opened.slice(), final: s.final, winners };
  s.phase = 'riepilogo'; s.turn = null;
}
const lowest = (seats, vals) => { const m = Math.min(...seats.map((p) => vals[p])); return seats.filter((p) => vals[p] === m); };

/** Le mosse che usano la carta `card` (dal pozzo o il jolly sostituito). */
function usesOf(melds, pool, card, minKeep){
  const out = [];
  for (const m of meldsFrom(pool, card)){
    if (m.cards.some((c) => c.id === card) && pool.length - m.cards.length >= minKeep) out.push(moveOf('cala', m));
  }
  if (pool.length - 1 >= minKeep){
    for (const m of melds) for (const as of attachOptions(m, card)) out.push({ type: 'attacca', meld: m.id, card, as });
  }
  if (!isJolly(card)){
    for (const m of melds) if (replacesJolly(m, card) && jollyUsable(melds, pool, m.id, card, minKeep)) out.push({ type: 'sostituisci', meld: m.id, card });
  }
  return out;
}
/** Dopo aver messo card al posto del jolly nel gioco meldId, il jolly si può usare subito? */
function jollyUsable(melds, pool, meldId, card, minKeep){
  const after = melds.map((m) => (m.id !== meldId ? m : { ...m, cards: m.cards.map((c) => (isJolly(c.id) ? { id: card, as: c.as } : c)) }));
  const jolly = melds.find((m) => m.id === meldId).cards.find((c) => isJolly(c.id)).id;
  const hand = [...pool.filter((id) => id !== card), jolly];
  return usesOf(after, hand, jolly, minKeep).length > 0;
}

function openingOk(s, seat){
  if (!s.stage.length) return false;
  if (s.must && !stagedIds(s).has(s.must)) return false;
  const counted = s.options.aperturaSenzaJolly && s.stage.some(hasJolly) ? s.stage.filter((m) => !hasJolly(m)) : s.stage;
  const left = poolOf(s, seat).length;
  // variante `inManoSotto40`: cala tutto tranne la carta dello scarto, e può chiudere (non al primo giro)
  const tutto = !!s.options.inManoSotto40 && left === 1 && keepOf(s, seat) === 1;
  return (tutto || counted.reduce((t, m) => t + meldPoints(m), 0) >= OPENING) && left >= keepOf(s, seat);
}

/** Carte che si possono scartare (FISCA art. 5.4). */
function discards(s, seat, pool){
  const cands = canonical(pool);
  if (s.hands[seat].length === 1) return cands;                        // si chiude: si scarta anche una carta che attacca
  const strict = alive(s).length > 2 || !s.opened[seat];
  if (!strict) return cands;
  const ok = cands.filter((c) => !s.melds.some((m) => attachOptions(m, c).length));
  return ok.length ? ok : cands;                                         // tutte attaccano: caso non previsto dalle fonti
}

function canTakePozzo(s, seat){
  const top = s.pozzo[s.pozzo.length - 1];
  if (!top) return false;
  const hand = [...s.hands[seat], top], minKeep = keepOf(s, seat);
  if (s.opened[seat]) return usesOf(s.melds, hand, top, minKeep).length > 0;
  if (!s.options.aperturaConScarto) return false;
  return !!findOpening(hand, { must: top, minKeep, clean: s.options.aperturaSenzaJolly, budget: 1500 });
}

function legal(s, seat){
  if (s.phase === 'riepilogo') return [{ type: 'avanti' }];
  if (s.turn !== seat) return [];
  if (s.phase === 'pesca'){
    const out = [];
    if (s.tallone.length) out.push({ type: 'pesca', da: 'tallone' });
    if (canTakePozzo(s, seat)) out.push({ type: 'pesca', da: 'pozzo' });
    return out;
  }
  if (s.phase !== 'gioca') return [];
  const pool = poolOf(s, seat), minKeep = keepOf(s, seat), opened = s.opened[seat];
  const staged = stagedIds(s);
  const mustActive = s.must && !staged.has(s.must);
  const out = [];
  if (!opened){
    for (const m of meldsFrom(pool, mustActive ? s.must : null)){
      if (mustActive && !m.cards.some((c) => c.id === s.must)) continue;
      if (pool.length - m.cards.length >= minKeep) out.push(moveOf('prepara', m));
    }
    s.stage.forEach((_, i) => out.push({ type: 'togli', i }));
    if (openingOk(s, seat)) out.push({ type: 'apri' });
    if (!s.must) for (const c of discards(s, seat, pool)) out.push({ type: 'scarta', card: c });
    return out;
  }
  if (mustActive) return usesOf(s.melds, pool, s.must, minKeep);
  for (const m of meldsFrom(pool)) if (pool.length - m.cards.length >= minKeep) out.push(moveOf('cala', m));
  const cards = canonical(pool);
  if (pool.length - 1 >= minKeep){
    for (const c of cards) for (const m of s.melds) for (const as of attachOptions(m, c)) out.push({ type: 'attacca', meld: m.id, card: c, as });
  }
  for (const c of cards) for (const m of s.melds) if (replacesJolly(m, c) && jollyUsable(s.melds, pool, m.id, c, minKeep)) out.push({ type: 'sostituisci', meld: m.id, card: c });
  for (const c of discards(s, seat, pool)) out.push({ type: 'scarta', card: c });
  return out;
}

/**
 * Perché una carta o un'azione è ferma nel turno di seat (view.vincolo), in una frase; null se non c'è niente di
 * fermo. In ordine: lo scarto che non si può prendere; la carta da usare subito (art. 5.3 e 5.4); l'apertura da 40
 * (art. 4: prima non si attacca e non si sostituisce il jolly); gli scarti che si attaccano (art. 5.4).
 */
function vincoloOf(s, seat){
  if (s.turn !== seat) return null;
  const opened = s.opened[seat];
  if (s.phase === 'pesca'){
    if (!s.pozzo.length || canTakePozzo(s, seat)) return null;
    if (opened) return 'Puoi prendere lo scarto solo se lo usi subito.';
    return s.options.aperturaConScarto ? 'Puoi prendere lo scarto solo se lo usi subito per aprire.' : 'Puoi prendere lo scarto solo dopo aver aperto.';
  }
  if (s.phase !== 'gioca') return null;
  if (s.must && !stagedIds(s).has(s.must)) return isJolly(s.must) ? 'Devi usare subito il jolly: calalo o attaccalo.' : 'Devi usare subito la carta del pozzo: calala o attaccala.';
  if (!opened) return `Prima devi aprire con ${OPENING} punti${s.options.aperturaSenzaJolly ? ' senza jolly' : ''}.`;
  const pool = poolOf(s, seat);
  if (discards(s, seat, pool).length < canonical(pool).length) return 'Non puoi scartare una carta che si può attaccare a un gioco in tavola.';
  return null;
}

const removeIds = (list, ids) => { for (const id of ids) list.splice(list.indexOf(id), 1); };
const toTable = (s, seat, m) => {
  const meld = { id: `m${s.nextMeld++}`, owner: seat, kind: m.kind, ...(m.kind === 'tris' ? { rank: m.rank } : { suit: m.suit }), cards: m.cards.map((c) => ({ ...c })) };
  s.melds.push(meld);
  return meld;
};

export default {
  id: 'scala-40',
  name: 'Scala 40',
  players: { min: 2, max: 6 },
  options: {
    uscita: { default: 101, values: [101, 201, UNA_MANO], advanced: false,
      label: 'Si esce a', names: { 101: '101 punti', 201: '201 punti', [UNA_MANO]: 'Una mano sola' },
      help: 'Chi arriva a questi punti esce, e vince l’ultimo che resta. Con «Una mano sola» vince chi chiude.' },
    aperturaConScarto: { default: false, values: [false, true], advanced: true,
      label: 'Si può prendere lo scarto per aprire?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì» chi non ha ancora aperto può prendere l’ultimo scarto, ma solo se lo usa per aprire subito.' },
    chiusuraInMano: { default: false, values: [false, true], advanced: true,
      label: 'La chiusura in mano conta doppio?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì», se apri e chiudi nello stesso turno, gli altri contano doppi i punti delle carte che hanno in mano. Chi non ha ancora aperto conta 100 punti.' },
    aperturaSenzaJolly: { default: false, values: [false, true], advanced: true,
      label: 'Si deve aprire senza jolly?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì», per arrivare ai 40 punti dell’apertura puoi usare solo giochi senza jolly. Puoi calare anche giochi con il jolly, ma per l’apertura non contano.' },
    inManoSotto40: { default: false, values: [false, true], advanced: true,
      label: 'Si può chiudere in mano anche con meno di 40 punti?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì» puoi chiudere anche senza aver aperto, se nello stesso turno cali tutte le carte e scarti l’ultima, anche con meno di 40 punti.' },
    rientro: { default: false, values: [false, true], advanced: true,
      label: 'Che cosa succede a chi arriva al limite?', names: { false: 'Esce', true: 'Rientra' },
      help: 'Con «Rientra» torni in gioco se, dopo la mano, almeno 2 giocatori sono ancora sotto il limite. Riparti dal punteggio più alto fra quelli sotto il limite.' },
    nonApertoCento: { default: false, values: [false, true], advanced: true,
      label: 'Chi non ha aperto conta 100 punti?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì», a fine mano chi non ha ancora aperto conta 100 punti, qualunque carta abbia.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'pesca', handNo: 1, dealer: seats - 1, turn: null, moveNo: 0, nextMeld: 1,
      scores: Array(seats).fill(0), out: Array(seats).fill(false), outOrder: [], rng: rng.state(),
      hands: [], tallone: [], pozzo: [], melds: [], opened: [], turns: [], stage: [], must: null, openedNow: false,
      last: null, summary: null, final: false };
    deal(s);
    return s;
  },

  legal,

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!legal(state, seat).some((a) => same(a, action))){
      throw new RuleError(state.turn !== seat && state.phase !== 'riepilogo' ? 'Non è il tuo turno.' : 'Non puoi fare questa mossa in questo momento.', state.turn !== seat ? 'turno' : 'mossa-non-valida');
    }
    const s = structuredClone(state);
    const hand = s.hands[seat];
    const note = (x) => { s.last = { n: ++s.moveNo, seat, ...x }; };
    switch (action.type){
      case 'avanti':
        if (s.final){ s.phase = 'over'; return s; }
        s.dealer = nextAlive(s, s.dealer); s.handNo++;
        deal(s);
        return s;
      case 'pesca': {
        const card = action.da === 'pozzo' ? s.pozzo.pop() : s.tallone.pop();
        hand.push(card);
        if (action.da === 'pozzo') s.must = card;
        s.phase = 'gioca';
        note(action.da === 'pozzo' ? { type: 'pesca', da: 'pozzo', card } : { type: 'pesca', da: 'tallone' });
        return s;
      }
      case 'prepara':
        s.stage.push(findMeld(poolOf(s, seat), s.must, action));
        return s;
      case 'togli':
        s.stage.splice(action.i, 1);
        return s;
      case 'apri': {
        const melds = s.stage.map((m) => toTable(s, seat, m));
        const points = s.stage.reduce((t, m) => t + meldPoints(m), 0);
        removeIds(hand, melds.flatMap((m) => m.cards.map((c) => c.id)));
        if (s.must && melds.some((m) => m.cards.some((c) => c.id === s.must))) s.must = null;
        s.stage = []; s.opened[seat] = true; s.openedNow = true; s.fermo = 0;
        note({ type: 'apri', melds: melds.map((m) => m.id), points });
        return s;
      }
      case 'cala': {
        const meld = toTable(s, seat, findMeld(poolOf(s, seat), s.must, action));
        removeIds(hand, meld.cards.map((c) => c.id));
        if (meld.cards.some((c) => c.id === s.must)) s.must = null;
        s.fermo = 0;
        note({ type: 'cala', meld: meld.id });
        return s;
      }
      case 'attacca': {
        const m = s.melds.find((x) => x.id === action.meld);
        const entry = { id: action.card, as: action.as };
        if (m.kind === 'scala'){ if (valOf(action.as) < valOf(m.cards[0].as)) m.cards.unshift(entry); else m.cards.push(entry); }
        else { m.cards.push(entry); m.cards.sort((a, b) => SUIT_ORDER[suitOf(a.as)] - SUIT_ORDER[suitOf(b.as)]); }
        removeIds(hand, [action.card]);
        if (s.must === action.card) s.must = null;
        s.fermo = 0;
        note({ type: 'attacca', meld: m.id, card: action.card, owner: m.owner });
        return s;
      }
      case 'sostituisci': {
        const m = s.melds.find((x) => x.id === action.meld);
        const j = m.cards.find((c) => isJolly(c.id));
        const jolly = j.id;
        j.id = action.card;
        removeIds(hand, [action.card]);
        hand.push(jolly);
        s.must = jolly;
        s.fermo = 0;
        note({ type: 'sostituisci', meld: m.id, card: action.card, jolly, owner: m.owner });
        return s;
      }
      case 'scarta': {
        removeIds(hand, [action.card]);
        s.pozzo.push(action.card);
        s.stage = []; s.turns[seat]++;
        note({ type: 'scarta', card: action.card });
        const opened = s.openedNow;
        s.openedNow = false;
        if (!hand.length){ s.openedNow = opened; s.last.closed = true; closeHand(s, seat); return s; }
        if (!s.tallone.length){                                          // FISCA art. 6.4: il pozzo torna tallone
          const rest = s.pozzo.slice(0, -1);
          if ((s.fermo || 0) >= 2){ closeHand(s, null, true); return s; }   // mano ferma (scelta dell'utente, vedi sopra)
          if (rest.length){
            const rng = createRng(ZERO_SEED, s.rng);
            s.tallone = shuffle(rest, rng); s.rng = rng.state(); s.pozzo = [action.card];
            s.fermo = (s.fermo || 0) + 1;
            s.last.rimescola = true; s.last.ultimoGiro = s.fermo >= 2;
          } else { closeHand(s, null); return s; }
        }
        s.turn = nextAlive(s, seat); s.phase = 'pesca';
        return s;
      }
      default: throw new RuleError('Questa mossa non esiste nella Scala 40.');
    }
  },

  /**
   * seat null = tavolo comune (TV): giochi calati, ultima carta del pozzo, quante carte ha ognuno. Mai il tallone, le
   * carte sotto l'ultima del pozzo o le mani; a fine mano le mani si mostrano (FISCA art. 7.1). Il posto vede la
   * propria mano e, nel suo turno, i giochi che sta preparando per l'apertura. vincolo: perché qualcosa è fermo nel
   * suo turno (vedi vincoloOf), solo per chi è di turno; per tutti gli altri null.
   */
  view(s, seat){
    const open = s.phase === 'riepilogo' || s.phase === 'over';
    const v = {
      phase: s.phase, seats: s.n, hand: s.handNo, dealer: s.dealer, turn: s.turn,
      scores: s.scores.slice(), out: s.out.slice(), opened: (s.opened || []).slice(), limit: s.options.uscita,
      options: { ...s.options },
      handCounts: s.hands.map((h) => h.length), melds: structuredClone(s.melds),
      pozzo: s.pozzo[s.pozzo.length - 1] || null, pozzoCount: s.pozzo.length, talloneCount: s.tallone.length,
      last: s.last, summary: open ? s.summary : null, final: open ? s.final : false,
      canClose: s.turns.map((t) => t >= 1),
      vincolo: seat != null ? vincoloOf(s, seat) : null,
    };
    if (seat != null){
      v.seat = seat;
      v.mano = sortHand(s.hands[seat]);
      const mine = s.turn === seat && s.phase === 'gioca';
      v.stage = mine ? structuredClone(s.stage) : [];
      v.stagePoints = v.stage.reduce((t, m) => t + meldPoints(m), 0);
      v.must = mine ? s.must : null;
      v.minKeep = keepOf(s, seat);
    }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'pesca' || s.phase === 'gioca' ? s.turn : null };
    const winners = s.summary.winners;
    const single = s.options.uscita === UNA_MANO;
    const key = (p) => (single ? s.summary.points[p] : s.scores[p]);
    const ranking = [...winners, ...Array.from({ length: s.n }, (_, i) => i).filter((p) => !winners.includes(p)).sort((a, b) => key(a) - key(b) || a - b)];
    return { over: true, turn: null, result: { winners, ranking, scores: s.scores.slice(), points: s.summary.points.slice(), hands: s.handNo, single, draw: winners.length > 1 } };
  },
};
