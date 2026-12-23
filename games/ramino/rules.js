// Ramino · da 2 a 6 giocatori, ognuno per sé, con due mazzi francesi e 4 jolly (108 carte).
// Il Ramino non ha un regolamento ufficiale (Agimeg: «Il ramino non ha una federazione con un suo regolamento»).
// Le scelte e le fonti sono in docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §1; qui le citazioni che servono al
// codice. Fonti lette il 14/12/2026:
//   Brombal, foglio di istruzioni «Ramino» (https://discoverbrombal.com/wp-content/uploads/2025/09/Ramino_istruzioni.pdf)
//   Giochi Più (https://www.giochipiu.it/giochi/ramino/regole) · Ramino Più (https://www.raminopiu.it/regole-del-gioco-del-ramino)
//   Agimeg (https://www.agimeg.it/giochi-di-carte-italiani/ramino/) · The Joker House
//   (https://thejokerhouse.com/it/giochi-di-carte/regole-del-ramino) · Wikipedia (https://it.wikipedia.org/wiki/Ramino) ·
//   Treccani (https://www.treccani.it/enciclopedia/ramino/) · pagat (https://www.pagat.com/rummy/rummy.html).
// Le pagine di piattaforme e negozi restano solo qui nel codice: nella guida si citano Wikipedia, Treccani e pagat.
//
// LA BASE (forma ad apertura libera, quella delle fonti italiane: Brombal, Giochi Più, Ramino Più «senza apertura»,
// Agimeg, The Joker House):
// - 10 carte a testa, una alla volta, a partire da chi sta dopo il mazziere; una carta scoperta apre il pozzo (se è un
//   jolly torna nel tallone: Agimeg, Ramino Più), il resto è il tallone. Comincia chi sta dopo il mazziere.
// - Al proprio turno si pesca una carta dal tallone o l'ultima del pozzo (anche il primo di mano può prendere la carta
//   scoperta: Brombal). La carta presa dal pozzo non si riscarta nello stesso turno (Giochi Più, Ramino Più).
// - Si calano scale (almeno 3 carte dello stesso seme in fila; l'asso prima del 2 o dopo il re, mai re-asso-2) e tris o
//   quaterne (3 o 4 carte dello stesso valore e di semi diversi) e si attaccano carte ai giochi di tutti (Wikipedia,
//   Brombal, Giochi Più), senza un minimo di punti per la prima volta.
// - Un jolly per gioco, mai giochi di soli jolly; chi lo cala dice quale carta sostituisce. Chi ha la carta vera può
//   riprendere il jolly da un gioco in tavola, ma deve calarlo subito, nello stesso turno (Giochi Più, Ramino Più,
//   Agimeg, Wikipedia). In un tris di 3 carte servono le due carte che mancano (Agimeg): la quaterna resta in tavola.
// - Il turno finisce con uno scarto; chi scarta l'ultima carta chiude (Wikipedia: lo scarto è obbligatorio «anche nella
//   mano in cui si termina il gioco»; Agimeg). Non c'è nessun divieto di scartare una carta che si attacca: è una regola
//   della Scala 40 (Brombal, foglio Scala 40) e nessuna fonte sul Ramino la prevede.
// - «Ramino in mano»: chi chiude calando tutte le carte in un turno solo, «senza aver mai calato o attaccato» prima
//   (Brombal), fa contare doppio agli altri, anche al primo giro (Brombal, Agimeg, The Joker House).
// - Punti di chi non ha chiuso: le carte in mano, numeri al loro valore, figure 10, asso 11, jolly 25; chi chiude 0.
// - Chi arriva a 101 punti esce; vince l'ultimo che resta (Agimeg; Ramino Più: chi arriva alla soglia «esce dalla
//   partita»). Il mazzo passa al giocatore dopo.
// - Finito il tallone si rimescolano gli scarti tranne l'ultimo (Wikipedia, Agimeg).
//
// VARIANTI CON FONTE (`options`, si scelgono prima della partita):
// - `carte` 10 (di solito) · 7 (Treccani) · 8 (Wikipedia) · 13 (The Joker House, Brombal).
// - `apertura` libera (di solito) o 50 punti (Wikipedia, Ramino Più «con apertura»): la prima volta si calano giochi e
//   attacchi che valgono almeno 50 punti; per l'apertura il jolly vale 25 (Wikipedia; 20 o 30 in alcune versioni, non
//   realizzate), l'asso 1 prima del 2 e 11 dopo il re o nel tris, le figure 10. Gli attacchi contano (Wikipedia); lo
//   scambio del jolly si può fare ma non conta (Wikipedia). Con l'apertura a 50 la carta del pozzo si prende solo per
//   usarla subito: chi non ha aperto solo per aprire con quella, chi ha aperto per calarla o attaccarla (Wikipedia,
//   Ramino Più, Agimeg).
// - `chiusura` con lo scarto (di solito) o anche senza (Brombal: si chiude «prima o dopo aver scartato»; The Joker
//   House, pagat): con «anche senza» chi cala o attacca l'ultima carta chiude.
// - `inMano` doppio (di solito) o come una chiusura qualunque.
// - `primoGiro`: il ramino in mano al primo giro si può fare (di solito) o no (Agimeg: «c’è anche chi non lo ammette al
//   primo giro»). Al primo turno ogni chiusura è per forza in mano, quindi con «No» al primo turno non si chiude.
// - `jollyTris` servono le due carte che mancano (di solito, Agimeg) o ne basta una (Wikipedia).
// - `uscita` 101 (di solito) · 201 · una mano sola (Ramino Più).
// - `fine`, chi arriva al limite: esce (di solito, Agimeg, Ramino Più) · rientra con i punti del più alto fra chi è
//   ancora in gioco (Brombal, Agimeg, The Joker House: in Desco senza nessun costo, perché nessuna posta) · la partita
//   finisce e vince chi ha meno punti (Brombal, The Joker House).
// - `mazzo` con 4 jolly (di solito) o con 2, uno per mazzo (Wikipedia).
//
// NON REALIZZATE (dichiarate): la «messa» e l'arrotondamento alla decina (solo Wikipedia), il «ramino con colore»
// (solo Brombal), le quaterne scartate nel pozzo, più jolly nello stesso gioco, re-asso-2 e doppioni nel tris (per
// accordo, Wikipedia), il jolly a 20 o 30, l'apertura a 30 (nessuna fonte italiana), la forma «a mano chiusa» di
// Treccani (qui le 7 carte si giocano con le regole della base). Ramino casertano, pokerato e con rilancio sono giochi
// diversi.
//
// SCELTE DEL PROGETTO (non sono regole: servono a giocare dal telefono, come nella Scala 40):
// - Con l'apertura a 50 l'apertura si COMPONE in privato: giochi, attacchi e scambi del jolly «preparati» restano sul
//   telefono (che li disegna già al loro posto, solo per chi gioca) e si calano tutti insieme con «apri». Togliere un
//   gioco preparato toglie solo quello; togliere un attacco o uno scambio toglie anche tutto ciò che è venuto dopo.
// - Le carte doppie hanno un'identità ('H13#1', 'H13#2'; jolly 'J1'…'J4') e le mosse usano la copia con il numero più
//   basso; una carta da usare subito ha la precedenza sulla gemella. La carta presa dal pozzo non si riscarta, la sua
//   gemella sì (la regola parla della carta presa).
// - Mentre c'è una carta da usare subito (il jolly ripreso; con l'apertura a 50 la carta del pozzo) le mosse valide
//   sono solo quelle che la usano. Le mosse che lascerebbero in mano solo la carta presa dal pozzo (che non si scarta)
//   non si propongono: niente vicoli ciechi.
// - Tallone e pozzo finiti insieme, e la MANO FERMA (il pozzo rimescolato due volte di fila senza giochi nuovi): la mano
//   finisce senza chiusura e ognuno paga le carte che ha in mano, come nella Scala 40 (decisione dell'utente del
//   10/12/2026, scelta 1). Le fonti sul Ramino tacciono.
// - Con «Rientra» la partita finisce sempre per la stessa ragione della Scala 40 (games/scala-40/rules.js, `rientro`):
//   chi non chiude prende almeno 2 punti a ogni mano.
// Posti in ordine di gioco (0, 1, 2…): dal vivo si gira in senso orario, a sinistra del mazziere.
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { SUITS, UNA_MANO, face, isJolly, faceOfAs, deck108, handPoints, sortHand, canonical, meldsFrom, attachOptions } from '../scala-40/rules.js';

export { UNA_MANO };
const ZERO_SEED = '0'.repeat(32);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const suitOf = (f) => f[0];
const valOf = (f) => Number(f.slice(1));
const SUIT_ORDER = { H: 0, Q: 1, F: 2, P: 3 };
const posPoints = (v) => (v === 1 ? 1 : v === 14 ? 11 : v >= 11 ? 10 : v);
const keyOf = (id) => (isJolly(id) ? 'J' : face(id));

/** Valore di una carta per l'apertura a 50 (Wikipedia): jolly 25; asso 1 prima del 2, 11 dopo il re o nel tris; figure 10. */
export function puntiCarta(kind, id, as){
  if (isJolly(id)) return 25;
  const v = valOf(as);
  return kind === 'tris' && v === 1 ? 11 : posPoints(v);
}
/** Valore di un gioco per l'apertura a 50. */
export const puntiApertura = (m) => m.cards.reduce((t, c) => t + puntiCarta(m.kind, c.id, c.as), 0);

// ---------- giochi in tavola: attaccare e riprendere il jolly (sul tavolo vero e su quello preparato) ----------
function attaccaA(m, card, as, extra = {}){
  const entry = { id: card, as, ...extra };
  if (m.kind === 'scala'){ if (valOf(as) < valOf(m.cards[0].as)) m.cards.unshift(entry); else m.cards.push(entry); }
  else { m.cards.push(entry); m.cards.sort((a, b) => SUIT_ORDER[suitOf(a.as)] - SUIT_ORDER[suitOf(b.as)]); }
}
/** Mette card (e nel tris, se serve, altra) al posto del jolly del gioco m; restituisce il jolly ripreso. */
function cambiaIn(m, card, altra, extra = {}){
  const j = m.cards.find((c) => isJolly(c.id));
  const jolly = j.id;
  Object.assign(j, { id: card, as: m.kind === 'tris' ? face(card) : j.as, ...extra });
  if (altra) m.cards.push({ id: altra, as: face(altra), ...extra });
  if (m.kind === 'tris') m.cards.sort((a, b) => SUIT_ORDER[suitOf(a.as)] - SUIT_ORDER[suitOf(b.as)]);
  return jolly;
}

/**
 * Le riprese del jolly che le carte di pool permettono sui giochi melds. Scala: la carta che il jolly rappresenta. Tris
 * con 4 carte: la carta che manca. Tris con 3 carte: le due carte che mancano ({ card, altra }, `jollyTris` «due»,
 * Agimeg) oppure una delle due (`jollyTris` «una», Wikipedia). prefer: la copia da usare per prima (carta da usare subito).
 */
function riprese(options, melds, pool, prefer){
  const can = canonical(pool, prefer);
  const pick = (f) => can.find((id) => !isJolly(id) && face(id) === f) || null;
  const out = [];
  for (const m of melds){
    const j = m.cards.find((c) => isJolly(c.id));
    if (!j) continue;
    if (m.kind === 'scala'){ const c = pick(faceOfAs(j.as)); if (c) out.push({ type: 'sostituisci', meld: m.id, card: c }); continue; }
    const used = m.cards.filter((c) => !isJolly(c.id)).map((c) => suitOf(c.as));
    const missing = SUITS.filter((x) => !used.includes(x)).map((x) => `${x}${m.rank}`);
    if (missing.length === 1 || options.jollyTris === 'una'){
      for (const f of missing){ const c = pick(f); if (c) out.push({ type: 'sostituisci', meld: m.id, card: c }); }
    } else {
      const a = pick(missing[0]), b = pick(missing[1]);
      if (a && b) out.push({ type: 'sostituisci', meld: m.id, card: a, altra: b });
    }
  }
  return out;
}
const carteDi = (a) => (a.type === 'sostituisci' ? [a.card, ...(a.altra ? [a.altra] : [])] : a.type === 'attacca' ? [a.card] : a.cards);

// ---------- stato ----------
const alive = (s) => s.out.flatMap((o, i) => (o ? [] : [i]));
function nextAlive(s, seat){
  for (let k = 1; k <= s.n; k++){ const p = (seat + k) % s.n; if (!s.out[p]) return p; }
  return seat;
}
/** Carte da tenere dopo aver calato: una per lo scarto (nessuna se si chiude anche senza scarto); due al primo turno se
 *  il ramino in mano al primo giro non si fa (`primoGiro`), così al primo turno non si chiude. */
const keepOf = (s, seat) => (!s.options.primoGiro && s.turns[seat] === 0 ? 2 : s.options.chiusura === 'libera' ? 0 : 1);
const conApertura = (s) => s.options.apertura > 0;
/** Prepara l'apertura a 50: non ha ancora aperto, nel suo turno. */
const prepara = (s, seat) => conApertura(s) && !s.opened[seat];

/** Le carte che restano libere: la mano, meno le carte preparate, più i jolly ripresi negli scambi preparati. */
function poolOf(s, seat){
  const pool = s.hands[seat].slice();
  const via = (id) => { const i = pool.indexOf(id); if (i >= 0) pool.splice(i, 1); };
  for (const e of s.stage){
    if (e.tipo === 'attacco') via(e.card);
    else if (e.tipo === 'cambio'){ via(e.card); if (e.altra) via(e.altra); pool.push(e.jolly); }
    else for (const c of e.cards) via(c.id);
  }
  return pool;
}
/** Il tavolo come sarà dopo l'apertura preparata (solo per chi la prepara): attacchi e scambi al loro posto. */
function tavolaPreparata(s, segna = false){
  const melds = structuredClone(s.melds);
  const extra = segna ? { prova: true } : {};
  for (const e of s.stage){
    const m = melds.find((x) => x.id === e.meld);
    if (e.tipo === 'attacco') attaccaA(m, e.card, e.as, extra);
    else if (e.tipo === 'cambio') cambiaIn(m, e.card, e.altra, extra);
  }
  return melds;
}
/** La carta da usare subito: quella presa dal pozzo (apertura a 50) finché non è usata, o il jolly ripreso; mentre si
 *  prepara l'apertura, dopo la carta del pozzo, un jolly ripreso in uno scambio preparato e non ancora usato. */
function pendente(s, seat){
  if (!prepara(s, seat)) return s.must;
  const pool = poolOf(s, seat);
  if (s.must && pool.includes(s.must)) return s.must;
  const liberi = s.stage.filter((e) => e.tipo === 'cambio').map((e) => e.jolly).filter((j) => pool.includes(j));
  return liberi[0] || null;
}
/** Dopo aver usato le carte used, resta abbastanza? Almeno keep carte, e una che si può scartare (non la carta presa dal
 *  pozzo), salvo che non resti niente (si chiude senza scarto). */
function restaBene(s, seat, pool, used){
  const rest = pool.slice();
  for (const id of used){ const i = rest.indexOf(id); if (i >= 0) rest.splice(i, 1); }
  if (rest.length < keepOf(s, seat)) return false;
  return !rest.length || rest.some((id) => id !== s.vietata);
}

const moveOf = (type, m) => ({ type, cards: m.cards.map((c) => c.id), jolly: m.cards.find((c) => isJolly(c.id))?.as || null });
const findMeld = (ids, prefer, action) => meldsFrom(ids, prefer).find((m) => same(moveOf('x', m), { ...action, type: 'x' }));

/** Le mosse che usano la carta card (dal pozzo o il jolly ripreso) sui giochi melds. tipo: 'cala' o 'prepara'. */
function usiDi(s, seat, melds, pool, card, tipo){
  const out = [];
  for (const m of meldsFrom(pool, card)){
    if (m.cards.some((c) => c.id === card) && restaBene(s, seat, pool, m.cards.map((c) => c.id))) out.push(moveOf(tipo, m));
  }
  if (restaBene(s, seat, pool, [card])){
    for (const m of melds) for (const as of attachOptions(m, card)) out.push({ type: 'attacca', meld: m.id, card, as });
  }
  if (!isJolly(card)){
    for (const a of riprese(s.options, melds, pool, card)){
      if ((a.card === card || a.altra === card) && jollyUsabile(s, seat, melds, pool, a, tipo)) out.push(a);
    }
  }
  return out;
}
/** Dopo la ripresa a, il jolly si può usare subito (calare o attaccare)? */
function jollyUsabile(s, seat, melds, pool, a, tipo){
  if (!restaBene(s, seat, pool, carteDi(a))) return false;
  const after = structuredClone(melds);
  const jolly = cambiaIn(after.find((m) => m.id === a.meld), a.card, a.altra);
  const hand = pool.filter((id) => !carteDi(a).includes(id)).concat(jolly);
  return usiDi(s, seat, after, hand, jolly, tipo).length > 0;
}

/** Tutte le mosse sui giochi (calare o preparare, attaccare, riprendere il jolly) con le carte di pool. */
function mosseGiochi(s, seat, melds, pool, tipo){
  const out = [];
  for (const m of meldsFrom(pool)) if (restaBene(s, seat, pool, m.cards.map((c) => c.id))) out.push(moveOf(tipo, m));
  const cards = canonical(pool);
  for (const c of cards){
    if (!restaBene(s, seat, pool, [c])) continue;
    for (const m of melds) for (const as of attachOptions(m, c)) out.push({ type: 'attacca', meld: m.id, card: c, as });
  }
  for (const a of riprese(s.options, melds, pool)) if (jollyUsabile(s, seat, melds, pool, a, tipo)) out.push(a);
  return out;
}

/** Punti dell'apertura preparata: giochi e attacchi; gli scambi del jolly non contano (Wikipedia). */
function puntiPreparati(s){
  const melds = structuredClone(s.melds);
  let tot = 0;
  for (const e of s.stage){
    if (e.tipo === 'attacco'){ const m = melds.find((x) => x.id === e.meld); tot += puntiCarta(m.kind, e.card, e.as); attaccaA(m, e.card, e.as); }
    else if (e.tipo === 'cambio') cambiaIn(melds.find((x) => x.id === e.meld), e.card, e.altra);
    else tot += puntiApertura(e);
  }
  return tot;
}
const puntoVoce = (s, i) => {
  const e = s.stage[i];
  if (e.tipo === 'cambio') return 0;
  if (e.tipo !== 'attacco') return puntiApertura(e);
  const melds = structuredClone(s.melds);
  for (const x of s.stage.slice(0, i)) if (x.tipo === 'attacco') attaccaA(melds.find((m) => m.id === x.meld), x.card, x.as);
    else if (x.tipo === 'cambio') cambiaIn(melds.find((m) => m.id === x.meld), x.card, x.altra);
  return puntiCarta(melds.find((m) => m.id === e.meld).kind, e.card, e.as);
};
function aperturaPronta(s, seat){
  if (!s.stage.length || pendente(s, seat)) return false;
  return puntiPreparati(s) >= s.options.apertura && restaBene(s, seat, poolOf(s, seat), []);
}

/**
 * Cerca un'apertura da almeno target punti con le carte di pool: giochi disgiunti (DFS come findOpening della Scala 40)
 * più, alla fine, al massimo un attacco per capo di ogni gioco in tavola (niente attacchi in fila: la ricerca resta
 * prudente, ciò che trova si fa davvero). must: la carta che va usata. → passi [{ type: 'prepara'|'attacca', … }] con
 * le carte vere, la mossa con must per prima; null se non trova (anche quando la ricerca, limitata, si ferma).
 */
export function cercaApertura(pool, melds, { target = 50, must = null, keep = 1, budget = 3000 } = {}){
  const count = new Map();
  for (const id of pool) count.set(keyOf(id), (count.get(keyOf(id)) || 0) + 1);
  const list = meldsFrom(pool, must).map((m) => ({ m, keys: m.cards.map((c) => keyOf(c.id)), pts: puntiApertura(m) }));
  list.sort((a, b) => b.pts - a.pts || a.keys.length - b.keys.length);
  const mustKey = must ? keyOf(must) : null;
  const maxUse = pool.length - keep;
  const picked = [];
  let nodes = 0, found = null;
  // attacchi: per ogni gioco e capo, la carta che vale di più fra quelle rimaste (provata su una copia del gioco, così
  // un capo tiene conto dell'altro: un jolly solo, un asso solo, al massimo 14 carte)
  const attacchi = (used) => {
    const out = [];
    let n = used, pts = 0;
    for (const m0 of melds){
      const m = { ...m0, cards: m0.cards.slice() };
      const capi = m.kind === 'tris' ? [null] : ['lo', 'hi'];
      for (const capo of capi){
        if (n >= maxUse) break;
        let best = null;
        for (const [k, c] of count){
          if (!c) continue;
          const id = k === 'J' ? 'J0' : k;
          for (const as of attachOptions(m, id)){
            if (capo && (capo === 'lo') !== (valOf(as) < valOf(m.cards[0].as))) continue;
            const p = puntiCarta(m.kind, id, as), prima = k === mustKey;
            if (!best || prima > best.prima || (prima === best.prima && p > best.p)) best = { k, as, p, prima };
          }
        }
        if (best){ count.set(best.k, count.get(best.k) - 1); attaccaA(m, best.k === 'J' ? 'J0' : best.k, best.as); out.push({ meld: m.id, k: best.k, as: best.as }); n++; pts += best.p; }
      }
    }
    for (const a of out) count.set(a.k, count.get(a.k) + 1);
    return { out, pts };
  };
  const walk = (from, total, used) => {
    if (found || ++nodes > budget) return;
    const att = attacchi(used);
    const mustOk = !mustKey || picked.some((p) => p.keys.includes(mustKey)) || att.out.some((a) => a.k === mustKey);
    if (total + att.pts >= target && mustOk){ found = { melds: picked.slice(), att: att.out }; return; }
    for (let i = from; i < list.length; i++){
      const x = list[i];
      if (used + x.keys.length > maxUse) continue;
      if (!x.keys.every((k) => count.get(k) > 0)) continue;
      for (const k of x.keys) count.set(k, count.get(k) - 1);
      picked.push(x);
      walk(i, total + x.pts, used + x.keys.length);
      picked.pop();
      for (const k of x.keys) count.set(k, count.get(k) + 1);
      if (found || nodes > budget) return;
    }
  };
  walk(0, 0, 0);
  if (!found) return null;
  const left = pool.slice().sort();
  if (must) left.splice(left.indexOf(must), 1), left.unshift(must);
  const take = (k) => left.splice(left.findIndex((id) => keyOf(id) === k), 1)[0];
  const passi = [
    ...found.melds.map(({ m }) => {
      const cards = m.cards.map((c) => ({ id: take(keyOf(c.id)), as: c.as }));
      return { type: 'prepara', cards: cards.map((c) => c.id), jolly: cards.find((c) => isJolly(c.id))?.as || null };
    }),
    ...found.att.map((a) => ({ type: 'attacca', meld: a.meld, card: take(a.k), as: a.as })),
  ];
  if (must){ const i = passi.findIndex((p) => carteDi(p).includes(must)); if (i > 0) passi.unshift(passi.splice(i, 1)[0]); }
  return passi;
}

function deal(s){
  const rng = createRng(ZERO_SEED, s.rng);
  const mazzo = deck108().filter((id) => s.options.mazzo === 108 || (id !== 'J3' && id !== 'J4'));
  const deck = shuffle(mazzo, rng);
  s.hands = Array.from({ length: s.n }, () => []);
  const order = [];
  for (let p = nextAlive(s, s.dealer); ; p = nextAlive(s, p)){ order.push(p); if (p === s.dealer) break; }
  for (let r = 0; r < s.options.carte; r++) for (const p of order) s.hands[p].push(deck.pop());
  let top = deck.pop();
  while (isJolly(top)){ deck.splice(rng.int(deck.length + 1), 0, top); top = deck.pop(); }   // il jolly torna nel tallone
  s.tallone = deck; s.pozzo = [top];
  s.rng = rng.state();
  s.melds = []; s.opened = Array(s.n).fill(false); s.turns = Array(s.n).fill(0);
  s.stage = []; s.must = null; s.vietata = null; s.openedNow = false; s.fermo = 0;
  s.phase = 'pesca'; s.turn = order[0]; s.summary = null; s.final = false;
  s.last = null;
}

const lowest = (seats, vals) => { const m = Math.min(...seats.map((p) => vals[p])); return seats.filter((p) => vals[p] === m); };

/** Fine della mano: chi ha chiuso 0, gli altri pagano le carte in mano (doppie con il ramino in mano). closer null:
 *  tallone e pozzo finiti, oppure mano ferma (stallo). */
function closeHand(s, closer, stallo = false){
  const inMano = closer != null && s.openedNow;
  const doppio = inMano && s.options.inMano === 'doppio';
  const before = alive(s);
  const pts = Array(s.n).fill(0);
  for (const p of before) if (p !== closer) pts[p] = handPoints(s.hands[p]) * (doppio ? 2 : 1);
  s.scores = s.scores.map((x, i) => x + pts[i]);
  const single = s.options.uscita === UNA_MANO;
  let newOut = [], rientro = [], winners = null;
  if (single){
    s.final = true;
    winners = closer != null ? [closer] : lowest(before, pts);
  } else if (s.options.fine === 'stop'){
    // la partita finisce appena qualcuno arriva al limite; vince chi ha meno punti (Brombal, The Joker House)
    s.final = before.some((p) => s.scores[p] >= s.options.uscita);
    if (s.final) winners = lowest(before, s.scores);
  } else {
    let reached = before.filter((p) => s.scores[p] >= s.options.uscita);
    const under = before.filter((p) => !reached.includes(p));
    if (s.options.fine === 'rientra' && reached.length && under.length >= 2){
      const top = Math.max(...under.map((p) => s.scores[p]));
      for (const p of reached){ rientro.push({ seat: p, from: s.scores[p], to: top }); s.scores[p] = top; }
      reached = [];
    }
    newOut = reached;
    for (const p of newOut) s.out[p] = true;
    if (newOut.length) s.outOrder.push(newOut);
    const left = alive(s);
    s.final = left.length <= 1;
    if (s.final) winners = left.length ? left : lowest(before, s.scores);
  }
  s.summary = { hand: s.handNo, closer, inMano, doppio, stallo, points: pts, scores: s.scores.slice(), out: newOut, rientro,
    hands: s.hands.map((h, i) => (before.includes(i) ? sortHand(h) : null)), opened: s.opened.slice(), final: s.final, winners };
  s.phase = 'riepilogo'; s.turn = null;
}

function canTakePozzo(s, seat){
  const top = s.pozzo[s.pozzo.length - 1];
  if (!top) return false;
  if (!conApertura(s)) return true;
  const hand = [...s.hands[seat], top], keep = keepOf(s, seat);
  const prova = { ...s, vietata: null, must: top, stage: [] };
  if (s.opened[seat]) return usiDi(prova, seat, s.melds, hand, top, 'cala').length > 0;
  return !!cercaApertura(hand, s.melds, { target: s.options.apertura, must: top, keep, budget: 1500 });
}

/** Carte che si possono scartare: tutte tranne la carta presa dal pozzo in questo turno (e mai con una carta da usare). */
const scarti = (s, seat) => canonical(poolOf(s, seat).filter((id) => s.hands[seat].includes(id) && id !== s.vietata));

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
  const pend = pendente(s, seat);
  if (prepara(s, seat)){
    const melds = tavolaPreparata(s), pool = poolOf(s, seat);
    const out = pend ? usiDi(s, seat, melds, pool, pend, 'prepara') : mosseGiochi(s, seat, melds, pool, 'prepara');
    s.stage.forEach((_, i) => out.push({ type: 'togli', i }));
    if (aperturaPronta(s, seat)) out.push({ type: 'apri' });
    if (!s.must) for (const c of scarti(s, seat)) out.push({ type: 'scarta', card: c });
    return out;
  }
  if (pend) return usiDi(s, seat, s.melds, s.hands[seat], pend, 'cala');
  const out = mosseGiochi(s, seat, s.melds, s.hands[seat], 'cala');
  for (const c of scarti(s, seat)) out.push({ type: 'scarta', card: c });
  return out;
}

/** Perché una carta o un'azione è ferma nel turno di seat (view.vincolo), in una frase; null se non c'è niente di fermo. */
function vincoloOf(s, seat){
  if (s.turn !== seat) return null;
  if (s.phase === 'pesca'){
    if (!s.pozzo.length || canTakePozzo(s, seat)) return null;
    return s.opened[seat] ? 'Puoi prendere lo scarto solo se lo usi subito.' : 'Puoi prendere lo scarto solo se lo usi subito per aprire.';
  }
  if (s.phase !== 'gioca') return null;
  const pend = pendente(s, seat);
  if (pend) return isJolly(pend) ? 'Devi usare subito il jolly: calalo o attaccalo.' : 'Devi usare subito la carta del pozzo: calala o attaccala.';
  if (prepara(s, seat)) return `Per aprire servono ${s.options.apertura} punti.`;
  if (s.vietata && s.hands[seat].includes(s.vietata)) return 'La carta presa dal pozzo non si scarta in questo turno.';
  return null;
}

const removeIds = (list, ids) => { for (const id of ids) list.splice(list.indexOf(id), 1); };
const toTable = (s, seat, m) => {
  const meld = { id: `m${s.nextMeld++}`, owner: seat, kind: m.kind, ...(m.kind === 'tris' ? { rank: m.rank } : { suit: m.suit }), cards: m.cards.map((c) => ({ id: c.id, as: c.as })) };
  s.melds.push(meld);
  return meld;
};
/** Il primo gioco calato della mano: da qui in poi non è più ramino in mano (con l'apertura libera vale come aprire). */
const calato = (s, seat) => { if (!s.opened[seat]){ s.opened[seat] = true; s.openedNow = true; } s.fermo = 0; };

export default {
  id: 'ramino',
  name: 'Ramino',
  players: { min: 2, max: 6 },
  options: {
    uscita: { default: 101, values: [101, 201, UNA_MANO], advanced: false,
      label: 'Si gioca fino a', names: { 101: '101 punti', 201: '201 punti', [UNA_MANO]: 'Una mano sola' },
      help: 'Chi arriva a questi punti esce, e vince l’ultimo che resta. Con «Una mano sola» vince chi chiude.' },
    apertura: { default: 0, values: [0, 50], advanced: false,
      label: 'Apertura', names: { 0: 'Libera', 50: '50 punti' },
      help: 'Con «50 punti» la prima volta che cali i giochi e gli attacchi devono valere almeno 50 punti, e il jolly vale 25. La carta del pozzo si prende solo per usarla subito.' },
    carte: { default: 10, values: [10, 7, 8, 13], advanced: true,
      label: 'Carte a testa', names: { 10: '10 carte', 7: '7 carte', 8: '8 carte', 13: '13 carte' },
      help: 'Il numero di carte che si danno a ognuno all’inizio della mano.' },
    chiusura: { default: 'scarto', values: ['scarto', 'libera'], advanced: true,
      label: 'Per chiudere serve lo scarto?', names: { scarto: 'Sì', libera: 'No' },
      help: 'Con «No» chiudi anche calando o attaccando l’ultima carta, senza scartarla.' },
    inMano: { default: 'doppio', values: ['doppio', 'semplice'], advanced: true,
      label: 'Il ramino in mano conta doppio?', names: { doppio: 'Sì', semplice: 'No' },
      help: 'Fai ramino in mano se chiudi calando tutte le carte in un turno solo, senza aver calato prima. Con «Sì» gli altri contano doppi i punti che hanno in mano.' },
    primoGiro: { default: true, values: [true, false], advanced: true,
      label: 'Ramino in mano al primo giro?', names: { true: 'Sì', false: 'No' },
      help: 'Con «No» nessuno può chiudere al suo primo turno.' },
    jollyTris: { default: 'due', values: ['due', 'una'], advanced: true,
      label: 'Per riprendere il jolly da un tris', names: { due: 'Servono 2 carte', una: 'Basta 1 carta' },
      help: 'In un tris di 3 carte con il jolly: con «Servono 2 carte» metti le due carte che mancano e prendi il jolly. Con «Basta 1 carta» ne metti una sola.' },
    fine: { default: 'esce', values: ['esce', 'rientra', 'stop'], advanced: true,
      label: 'Che cosa succede a chi arriva al limite?', names: { esce: 'Esce', rientra: 'Rientra', stop: 'Finisce la partita' },
      help: 'Con «Rientra» torni in gioco se almeno 2 giocatori sono ancora sotto il limite, con i punti del più alto fra loro. Con «Finisce la partita» vince chi ha meno punti.' },
    mazzo: { default: 108, values: [108, 106], advanced: true,
      label: 'Jolly nel mazzo', names: { 108: '4 jolly', 106: '2 jolly' },
      help: 'Si gioca con due mazzi francesi e 4 jolly, oppure con un jolly solo per mazzo.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'pesca', handNo: 1, dealer: seats - 1, turn: null, moveNo: 0, nextMeld: 1,
      scores: Array(seats).fill(0), out: Array(seats).fill(false), outOrder: [], rng: rng.state(),
      hands: [], tallone: [], pozzo: [], melds: [], opened: [], turns: [], stage: [], must: null, vietata: null,
      openedNow: false, last: null, summary: null, final: false };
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
    // con la chiusura «anche senza scarto», chi resta senza carte chiude subito
    const vuota = () => { if (hand.length) return false; s.last.closed = true; closeHand(s, seat); return true; };
    const staging = s.phase === 'gioca' && prepara(s, seat);
    switch (action.type){
      case 'avanti':
        if (s.final){ s.phase = 'over'; return s; }
        s.dealer = nextAlive(s, s.dealer); s.handNo++;
        deal(s);
        return s;
      case 'pesca': {
        const card = action.da === 'pozzo' ? s.pozzo.pop() : s.tallone.pop();
        hand.push(card);
        if (action.da === 'pozzo'){ if (conApertura(s)) s.must = card; else s.vietata = card; }
        s.phase = 'gioca';
        note(action.da === 'pozzo' ? { type: 'pesca', da: 'pozzo', card } : { type: 'pesca', da: 'tallone' });
        return s;
      }
      case 'prepara': {
        const m = findMeld(poolOf(s, seat), pendente(s, seat), action);
        s.stage.push({ kind: m.kind, ...(m.kind === 'tris' ? { rank: m.rank } : { suit: m.suit }), cards: m.cards });
        return s;
      }
      case 'togli': {
        const e = s.stage[action.i];
        // un gioco preparato si toglie da solo; un attacco o uno scambio portano via anche ciò che è venuto dopo
        if (e.tipo) s.stage.splice(action.i); else s.stage.splice(action.i, 1);
        return s;
      }
      case 'apri': {
        const points = puntiPreparati(s);
        const nuovi = [];
        for (const e of s.stage){
          if (e.tipo === 'attacco'){ attaccaA(s.melds.find((m) => m.id === e.meld), e.card, e.as); removeIds(hand, [e.card]); }
          else if (e.tipo === 'cambio'){ removeIds(hand, [e.card, ...(e.altra ? [e.altra] : [])]); hand.push(cambiaIn(s.melds.find((m) => m.id === e.meld), e.card, e.altra)); }
          else { const m = toTable(s, seat, e); removeIds(hand, m.cards.map((c) => c.id)); nuovi.push(m.id); }
        }
        const attacchi = s.stage.filter((e) => e.tipo === 'attacco').length;
        s.stage = []; s.must = null;
        calato(s, seat);
        note({ type: 'apri', melds: nuovi, points, attacchi });
        vuota();
        return s;
      }
      case 'cala': {
        const meld = toTable(s, seat, findMeld(hand, s.must, action));
        removeIds(hand, meld.cards.map((c) => c.id));
        if (meld.cards.some((c) => c.id === s.must)) s.must = null;
        calato(s, seat);
        note({ type: 'cala', meld: meld.id });
        vuota();
        return s;
      }
      case 'attacca': {
        if (staging){ s.stage.push({ tipo: 'attacco', meld: action.meld, card: action.card, as: action.as }); return s; }
        const m = s.melds.find((x) => x.id === action.meld);
        attaccaA(m, action.card, action.as);
        removeIds(hand, [action.card]);
        if (s.must === action.card) s.must = null;
        calato(s, seat);
        note({ type: 'attacca', meld: m.id, card: action.card, owner: m.owner });
        vuota();
        return s;
      }
      case 'sostituisci': {
        const m0 = (staging ? tavolaPreparata(s) : s.melds).find((x) => x.id === action.meld);
        const jollyId = m0.cards.find((c) => isJolly(c.id)).id;
        if (staging){
          s.stage.push({ tipo: 'cambio', meld: action.meld, card: action.card, ...(action.altra ? { altra: action.altra } : {}), jolly: jollyId });
          return s;
        }
        const m = s.melds.find((x) => x.id === action.meld);
        const jolly = cambiaIn(m, action.card, action.altra);
        removeIds(hand, [action.card, ...(action.altra ? [action.altra] : [])]);
        hand.push(jolly);
        s.must = jolly;
        calato(s, seat);
        note({ type: 'sostituisci', meld: m.id, card: action.card, ...(action.altra ? { altra: action.altra } : {}), jolly, owner: m.owner });
        return s;
      }
      case 'scarta': {
        removeIds(hand, [action.card]);
        s.pozzo.push(action.card);
        s.stage = []; s.must = null; s.vietata = null; s.turns[seat]++;
        note({ type: 'scarta', card: action.card });
        const opened = s.openedNow;
        s.openedNow = false;
        if (!hand.length){ s.openedNow = opened; s.last.closed = true; closeHand(s, seat); return s; }
        if (!s.tallone.length){                                          // Wikipedia, Agimeg: gli scarti tornano tallone
          const rest = s.pozzo.slice(0, -1);
          if ((s.fermo || 0) >= 2){ closeHand(s, null, true); return s; }   // mano ferma (come nella Scala 40)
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
      default: throw new RuleError('Questa mossa non esiste nel Ramino.');
    }
  },

  /**
   * seat null = tavolo comune (TV): giochi calati, ultima carta del pozzo, quante carte ha ognuno. Mai il tallone, le
   * carte sotto l'ultima del pozzo, le mani o l'apertura che qualcuno prepara; a fine mano le mani si mostrano. Il posto
   * vede la propria mano; nel suo turno, mentre prepara l'apertura a 50, i giochi preparati (stage, con i punti di
   * ognuno) e i giochi in tavola come saranno, con le sue carte preparate segnate (prova: true). libere: le carte che
   * può ancora muovere. vincolo: perché qualcosa è fermo nel suo turno, solo per chi è di turno.
   */
  view(s, seat){
    const open = s.phase === 'riepilogo' || s.phase === 'over';
    const v = {
      phase: s.phase, seats: s.n, hand: s.handNo, dealer: s.dealer, turn: s.turn,
      scores: s.scores.slice(), out: s.out.slice(), opened: (s.opened || []).slice(), limit: s.options.uscita,
      fine: s.options.fine, soglia: s.options.apertura, options: { ...s.options },
      handCounts: s.hands.map((h) => h.length), melds: structuredClone(s.melds),
      pozzo: s.pozzo[s.pozzo.length - 1] || null, pozzoCount: s.pozzo.length, talloneCount: s.tallone.length,
      last: s.last, summary: open ? s.summary : null, final: open ? s.final : false,
      canClose: s.turns.map((t) => t >= 1 || !!s.options.primoGiro),
      vincolo: seat != null ? vincoloOf(s, seat) : null,
    };
    if (seat != null){
      v.seat = seat;
      v.mano = sortHand(s.hands[seat]);
      const mine = s.turn === seat && s.phase === 'gioca';
      const staging = mine && prepara(s, seat);
      if (staging && s.stage.length) v.melds = tavolaPreparata(s, true);
      v.stage = staging ? s.stage.map((e, i) => ({ ...structuredClone(e), punti: puntoVoce(s, i) })) : [];
      v.stagePoints = staging ? puntiPreparati(s) : 0;
      v.libere = sortHand(mine ? poolOf(s, seat) : s.hands[seat]);
      v.must = mine ? pendente(s, seat) : null;
      v.vietata = mine ? s.vietata : null;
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
