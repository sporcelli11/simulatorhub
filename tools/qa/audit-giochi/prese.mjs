// QA · audit dei giochi di presa: Scopa, Scopa a 15, Scopone, Cirulla, Rubamazzo (dicembre 2026).
// Gioca centinaia di partite intere direttamente sul motore (packages/engine/src/match.js), senza browser e senza tavolo,
// con giocatori di più tipi, e a ogni mossa confronta il motore con un modello delle regole scritto qui da capo, dalle
// fonti (pagat, Wikipedia, Chitarrella: vedi docs/qa/audit-giochi/prese.md). Il modello non importa niente dalle regole
// dei giochi: se motore e modello non sono d'accordo, uno dei due sbaglia, e il rapporto dice dove.
//
// Che cosa controlla a ogni passo (ogni voce è un «difetto», con seme e passo per rifare la partita):
//   mosse       le mosse valide del motore sono diverse da quelle del modello (mossa lecita rifiutata o illecita accettata)
//   ferma       la partita non è finita ma chi è di turno non ha mosse, o ne ha uno che non è di turno
//   rifiutata   il motore rifiuta una mossa del suo stesso elenco
//   sbagliata   una mossa non valida, data direttamente alle regole, viene accettata
//   carte       le carte non sono 40, o una carta è doppia o sparita
//   turno       dopo una mossa tocca a chi non dovrebbe; il mazziere non gira; le carte nuove non sono 3 a testa
//   fine-mano   la smazzata finisce prima o dopo l'ultima carta
//   mazzetti    le carte prese, le scope o le ultime carte della tavola non vanno a chi le ha prese
//   punti       i punti della smazzata o della partita sono diversi da quelli contati dal modello
//   fine        la partita finisce senza un motivo delle fonti, non finisce quando dovrebbe, o ha il vincitore sbagliato
//   infinita    la partita supera il tetto di mosse
//   vista       una vista (TV o telefono) contiene carte coperte di altri o del mazzo
//   distribuzione  carte in mano o in tavola all'inizio della smazzata diverse dalle regole, o tavola da ridare tenuta
// Giocatori:
//   computer           games/<id>/bot.js, livello «normale» (quello del tavolo), contro se stesso
//   computer-bravo     lo stesso al livello «bravo»
//   campione           un giocatore esperto scritto qui: ricorda le carte uscite, stima quante carte di un valore restano
//                      in mano agli altri, non lascia scope facili, tiene settebello e sette, sceglie la presa migliore;
//                      nella Cirulla bussa sempre; nel Rubamazzo ruba il mazzetto più grosso e mette in cima carte sicure
//   campione-computer  campione ai posti pari, computer «normale» agli altri: chi vince di più
//   caccia             cerca i casi limite: cala quando può, tiene la tavola piena, prova la scopa all'ultima carta,
//                      sceglie la presa più lunga o più corta, nella Cirulla bussa a metà con valori della matta a caso
//   caso               una mossa valida a caso
// Uso:
//   node tools/qa/audit-giochi/prese.mjs [--partite 10] [--giochi scopa,cirulla] [--seme a] [--json file.json] [--senza-casi]
//   --partite è il numero di partite per ogni configurazione (posti e varianti) e per ogni tipo di giocatore.
//   Per rifare una partita: --giochi <id> --rifai <seme> --posti <n> --opzioni '<json>' --politica <nome>
//   Per misurare il campione contro il computer: --forza 300 (partite per gioco, in due; lo Scopone in coppia)
import { writeFileSync } from 'node:fs';
import { createMatch, RuleError, resolveOptions } from '../../../packages/engine/src/match.js';
import { createRng } from '../../../packages/engine/src/rng.js';
import scopa from '../../../games/scopa/rules.js';
import scopa15 from '../../../games/scopa-15/rules.js';
import scopone from '../../../games/scopone/rules.js';
import cirulla from '../../../games/cirulla/rules.js';
import rubamazzo from '../../../games/rubamazzo/rules.js';
import { chooseMove as botScopa } from '../../../games/scopa/bot.js';
import { chooseMove as botScopone } from '../../../games/scopone/bot.js';
import { chooseMove as botCirulla } from '../../../games/cirulla/bot.js';
import { chooseMove as botRubamazzo } from '../../../games/rubamazzo/bot.js';

// La Scopa a 15 usa il computer della Scopa (games/index.js): qui lo stesso.
export const GIOCHI = {
  scopa: { regole: scopa, bot: botScopa },
  'scopa-15': { regole: scopa15, bot: botScopa },
  scopone: { regole: scopone, bot: botScopone },
  cirulla: { regole: cirulla, bot: botCirulla },
  rubamazzo: { regole: rubamazzo, bot: botRubamazzo },
};

// ───────────────────────────── il mazzo e le regole, scritte da capo ─────────────────────────────
const SEMI = ['D', 'C', 'S', 'B'];
export const MAZZO = SEMI.flatMap((s) => Array.from({ length: 10 }, (_, i) => `${s}${i + 1}`));
const val = (c) => Number(c.slice(1));
const seme = (c) => c[0];
const SETTEBELLO = 'D7', MATTA = 'C7';
const somma = (xs, f = val) => xs.reduce((t, c) => t + f(c), 0);
const chiave = (g) => g.slice().sort().join(',');
const unici = (gruppi) => { const v = new Set(); return gruppi.filter((g) => { const k = chiave(g); if (v.has(k)) return false; v.add(k); return true; }); };

/** Tutti i gruppi di carte (per identità) con somma target e almeno min carte. */
export function gruppi(carte, target, f = val, min = 1){
  const out = [];
  const giro = (i, resto, acc) => {
    if (resto === 0){ if (acc.length >= min) out.push(acc.slice().sort()); return; }
    if (resto < 0 || i >= carte.length) return;
    acc.push(carte[i]); giro(i + 1, resto - f(carte[i]), acc); acc.pop();
    giro(i + 1, resto, acc);
  };
  if (target > 0) giro(0, target, []);
  return out;
}

/** Scopa (pagat, Wikipedia): la carta uguale prima di tutto, una a scelta; altrimenti le somme, a scelta. */
export function preseScopa(carta, tavola){
  const v = val(carta);
  const uguali = tavola.filter((c) => val(c) === v);
  if (uguali.length) return uguali.map((c) => [c]);
  return gruppi(tavola, v, val, 2);
}

/** Scopa a 15, le cinque versioni (pagat «Scopa di Quindici», Wikipedia «Scopa a quindici» e «a undici»). */
export function prese15(carta, tavola, presa = 'solo15'){
  if (!tavola.length) return [];
  const v = val(carta);
  const libera = () => unici([...gruppi(tavola, v), ...gruppi(tavola, 15 - v)]);
  switch (presa){
    case 'solo15': return gruppi(tavola, 15 - v);
    case 'libera': return libera();
    case 'quindici': { const t = libera(); if (!t.length) return t; const m = Math.min(...t.map((g) => g.length)); return t.filter((g) => g.length === m); }
    case 'asso': return v === 1 && !tavola.some((c) => val(c) === 1) ? [tavola.slice().sort()] : libera();
    case 'undici': return unici([...preseScopa(carta, tavola), ...gruppi(tavola, 11 - v)]);
    default: throw new Error(`presa sconosciuta ${presa}`);
  }
}

/** Cirulla (pagat): uguale, somma, 15, l'asso prende tutto senza un asso in tavola; si sceglie. matta: il valore detto. */
export function preseCirulla(carta, tavola, { presa = 'libera', matta = null } = {}){
  if (!tavola.length) return [];
  const f = (c) => (c === MATTA && matta != null ? matta : val(c));
  const v = f(carta), out = [];
  if (v === 1 && !tavola.some((c) => f(c) === 1)) out.push(tavola.slice().sort());
  const uguali = tavola.filter((c) => f(c) === v).map((c) => [c]);
  out.push(...uguali);
  if (!(presa === 'uguale' && uguali.length)) out.push(...gruppi(tavola, v, f, 2));
  out.push(...gruppi(tavola, 15 - v, f, 1));
  return unici(out);
}

/** Bussate della Cirulla con 3 carte: [{ scope, valore? }]. Tre uguali 10 (13 con «somma» se basse), somma ≤ 9 tre. */
export function bussateCirulla(mano, opzioni = {}){
  if (mano.length !== 3) return [];
  const out = [];
  for (const m of mano.includes(MATTA) ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [null]){
    const r = mano.map((c) => (c === MATTA && m != null ? m : val(c)));
    const tris = r[0] === r[1] && r[1] === r[2], basse = r[0] + r[1] + r[2] <= 9;
    const scope = tris ? (basse && opzioni.bussate === 'somma' ? 13 : 10) : basse ? 3 : 0;
    if (scope) out.push(m == null ? { scope } : { scope, valore: m });
  }
  return out;
}

/** I 15 e i 30 del mazziere nella Cirulla (la matta da 1 a 10). → scope (0 se niente) */
export function bonusMazziere(tavola){
  const altri = somma(tavola.filter((c) => c !== MATTA));
  if (!tavola.includes(MATTA)) return altri === 15 ? 1 : altri === 30 ? 2 : 0;
  for (let m = 1; m <= 10; m++){ if (altri + m === 15) return 1; }
  for (let m = 1; m <= 10; m++){ if (altri + m === 30) return 2; }
  return 0;
}

/** Le prese dalla tavola di una carta del Rubamazzo (Wikipedia, pagat; somma: regoledelgioco, Rubamazzo Più). */
function preseRubamazzo(carta, tavola, o){
  const uguali = tavola.filter((c) => val(c) === val(carta)).sort();
  if (uguali.length) return o.prendeTutte ? [uguali] : uguali.map((c) => [c]);
  return o.somma ? gruppi(tavola, val(carta), val, 2) : [];
}

const PRIM = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 };
const PRIM_SCALATE = { ...PRIM, 8: 8, 9: 9, 10: 10 };
/** Primiera (pagat, Wikipedia, Chitarrella 20): la carta migliore per seme; senza un seme non c'è primiera. */
export function primieraDi(carte, tabella = PRIM){
  let tot = 0;
  for (const s of SEMI){
    const del = carte.filter((c) => seme(c) === s);
    if (!del.length) return null;
    tot += Math.max(...del.map((c) => tabella[val(c)]));
  }
  return tot;
}
/** Chi ha più di tutti, se è uno solo; altrimenti null (in parità il punto non si dà). */
const primoSolo = (xs) => { const m = Math.max(...xs); const chi = xs.flatMap((x, i) => (x === m ? [i] : [])); return chi.length === 1 ? chi[0] : null; };
const filaDenari = (carte) => { let k = 0; while (k < 10 && carte.includes(`D${k + 1}`)) k++; return k >= 3 ? k : 0; };

/** Punti di una smazzata della famiglia scopa, contati dalle fonti. → { points, dettaglio } */
export function puntiAttesi(gioco, won, sweeps, bussate, o){
  const nCarte = won.map((w) => w.length);
  const denari = won.map((w) => w.filter((c) => seme(c) === 'D').length);
  const tab = gioco === 'scopone' && o.primiera === 'scalate' ? PRIM_SCALATE : PRIM;
  const prim = won.map((w) => primieraDi(w, tab));
  const conPrim = prim.map((p, i) => (p == null ? null : i)).filter((i) => i != null);
  let primo = null;
  if (conPrim.length){ const m = Math.max(...conPrim.map((i) => prim[i])); const chi = conPrim.filter((i) => prim[i] === m); primo = chi.length === 1 ? chi[0] : null; }
  const vinti = { carte: primoSolo(nCarte), denari: primoSolo(denari), settebello: won.findIndex((w) => w.includes(SETTEBELLO)), primiera: primo };
  const points = won.map((w, i) => {
    let p = sweeps[i] + (bussate?.[i] || 0);
    for (const k of ['carte', 'denari', 'settebello', 'primiera']) if (vinti[k] === i) p++;
    if (gioco === 'cirulla'){
      p += Math.min(filaDenari(w), 6);
      if (['D8', 'D9', 'D10'].every((c) => w.includes(c))) p += 5;
    } else {
      if (o.reBello && w.includes('D10')) p++;
      if (o.napola) p += filaDenari(w);
    }
    return p;
  });
  const tuttiDenari = denari.findIndex((d) => d === 10);
  return { points, vinti, cappotto: gioco === 'cirulla' && tuttiDenari >= 0 ? tuttiDenari : null,
    napoleone: gioco === 'scopone' && o.napoleone && tuttiDenari >= 0 ? tuttiDenari : null };
}

/** Le mosse valide secondo il modello. noti: { bussati: Set, matta } li tiene il giro di prova, non lo stato. */
export function mosseAttese(gioco, s, posto, noti = {}){
  if (gioco !== 'rubamazzo' && s.phase === 'smazzata') return [{ type: 'avanti' }];
  if (s.phase !== 'play' || s.turn !== posto) return [];
  const o = s.options, mano = s.hands[posto], out = [];
  if (gioco === 'rubamazzo'){
    const prese = new Map(mano.map((c) => [c, preseRubamazzo(c, s.table, o)]));
    const deve = (o.obbligo ?? 'chi') === 'chi' && mano.some((c) => prese.get(c).length);
    for (const c of mano){
      for (const t of prese.get(c)) out.push({ type: 'gioca', card: c, take: t, ruba: null });
      for (let k = 1; k < s.n; k++){ const a = (posto + k) % s.n, cima = s.piles[a].at(-1); if (cima && val(cima) === val(c)) out.push({ type: 'gioca', card: c, take: [], ruba: a }); }
      if (!deve && !prese.get(c).length) out.push({ type: 'gioca', card: c, take: [], ruba: null });
    }
    return out;
  }
  if (gioco === 'cirulla' && !noti.bussati?.has(posto)) for (const b of bussateCirulla(mano, o)) out.push(b.valore == null ? { type: 'bussa' } : { type: 'bussa', valore: b.valore });
  for (const c of mano){
    const p = gioco === 'scopa-15' ? prese15(c, s.table, o.presa) : gioco === 'cirulla' ? preseCirulla(c, s.table, { presa: o.presa, matta: noti.matta }) : preseScopa(c, s.table);
    if (p.length) for (const t of p) out.push({ type: 'gioca', card: c, take: t });
    else out.push({ type: 'gioca', card: c, take: [] });
  }
  return out;
}
const chiaveMossa = (a) => (a.type === 'gioca' ? `gioca ${a.card} [${chiave(a.take || [])}]${a.ruba != null ? ` ruba ${a.ruba}` : ''}` : `${a.type}${a.valore != null ? ` ${a.valore}` : ''}`);

// ───────────────────────────── i giocatori ─────────────────────────────
const probAlmenoUna = (U, K, h) => {
  if (h <= 0 || K <= 0) return 0;
  if (U - K < h) return 1;
  let p = 1; for (let i = 0; i < h; i++) p *= (U - K - i) / (U - i);
  return 1 - p;
};

/** Quanto vale per un campione avere una carta nel mazzetto (1 punto = 10). */
function pregio(gioco, o){
  return (c) => {
    const r = val(c), d = seme(c) === 'D';
    let w = 0.4;                                        // una carta in più per il punto delle carte
    if (d) w += 0.9;
    if (c === SETTEBELLO) w += 10;
    if (r === 7) w += 2.6; else if (r === 6) w += 1.4; else if (r === 1) w += 1; else if (r === 5) w += 0.4;
    if (gioco === 'cirulla'){ if (d && r <= 6) w += 2; if (d && r >= 8) w += 3.2; }
    else {
      if (o.reBello && c === 'D10') w += 10;
      if (o.napola && d && r <= 3) w += 3;
    }
    return w;
  };
}

/** I valori di carta con cui chi gioca dopo può prendere tutta la tavola resto (modello delle prese di ogni gioco). */
function valoriCheSpazzano(gioco, resto, o){
  const out = [];
  for (let x = 1; x <= 10; x++){
    const finta = `X${x}`;
    const p = gioco === 'scopa-15' ? prese15(finta, resto, o.presa) : gioco === 'cirulla' ? preseCirulla(finta, resto, { presa: o.presa }) : preseScopa(finta, resto);
    if (p.some((g) => g.length === resto.length)) out.push(x);
  }
  return out;
}

function campioneScopa(ctx){
  const { gioco, view, legal, memoria } = ctx;
  const o = ctx.opzioni, w = pregio(gioco, o), n = view.seats, me = view.seat, dopo = (me + 1) % n;
  const mano = view.hand, stock = view.stockCount ?? 0;
  const tot = view.handCounts.reduce((a, b) => a + b, 0);
  const ultima = stock === 0 && tot === 1;
  const ignote = MAZZO.filter((c) => !memoria.has(c) && !mano.includes(c));
  const buss = legal.filter((a) => a.type === 'bussa');
  if (buss.length){
    // bussa sempre: la bussata con più scope; a parità il valore della matta che fa la presa migliore subito
    const conScope = buss.map((b) => ({ b, sc: bussateCirulla(mano, o).find((x) => (x.valore ?? null) === (b.valore ?? null)).scope }));
    const max = Math.max(...conScope.map((x) => x.sc));
    const migliori = conScope.filter((x) => x.sc === max).map((x) => x.b);
    let best = migliori[0], top = -Infinity;
    for (const b of migliori){
      const presa = Math.max(0, ...preseCirulla(MATTA, view.table, { presa: o.presa, matta: b.valore ?? null }).map((g) => somma([MATTA, ...g], w) + (g.length === view.table.length ? 10 : 0)));
      if (presa > top){ top = presa; best = b; }
    }
    return best;
  }
  let best = null, top = -Infinity;
  for (const a of legal){
    if (a.type !== 'gioca') continue;
    const prende = a.take.length > 0;
    const resto = prende ? view.table.filter((c) => !a.take.includes(c)) : [...view.table, a.card];
    let v = prende ? somma([a.card, ...a.take], w) + (!resto.length && !ultima ? 10 : 0) : -0.7 * w(a.card);
    if (resto.length && !ultima){
      const dopoMani = tot - 1;
      const h = dopoMani === 0 && stock > 0 ? 3 : view.handCounts[dopo];
      const ultimoDopo = stock === 0 && dopoMani === 1;
      const xs = valoriCheSpazzano(gioco, resto, o);
      const p = probAlmenoUna(ignote.length, ignote.filter((c) => xs.includes(val(c))).length, h);
      v -= p * ((ultimoDopo ? 0 : 10) + somma(resto, w));
      for (const c of resto) if (w(c) >= 2.5 && !xs.length){
        const pc = probAlmenoUna(ignote.length, ignote.filter((x) => val(x) === val(c)).length, h);
        v -= pc * w(c) * 0.6;
      }
    }
    if (v > top){ top = v; best = a; }
  }
  return best;
}

function campioneRubamazzo(ctx){
  const { view, legal, memoria } = ctx;
  const me = view.seat, n = view.seats;
  const ignote = MAZZO.filter((c) => !memoria.has(c) && !view.hand.includes(c));
  const altriMani = view.handCounts.reduce((t, c, i) => t + (i === me ? 0 : c), 0);
  const tot = view.handCounts.reduce((a, b) => a + b, 0);
  const h = tot - 1 === 0 && view.stockCount > 0 ? 3 * (n - 1) : altriMani;
  const rischio = (r, quante) => probAlmenoUna(ignote.length, ignote.filter((c) => val(c) === r).length, h) * quante * 2;
  const mio = view.piles[me];
  let best = null, top = -Infinity;
  for (const a of legal){
    let v, dopo, cima;
    if (a.ruba != null){ const k = view.piles[a.ruba].count; v = 2 * k + 1; dopo = mio.count + k + 1; cima = val(a.card); }
    else if (a.take.length){ v = a.take.length + 1; dopo = mio.count + a.take.length + 1; cima = val(a.card); }
    else { v = -0.3 - probAlmenoUna(ignote.length, ignote.filter((c) => val(c) === val(a.card)).length, h) * 1.5; dopo = mio.count; cima = mio.top ? val(mio.top) : null; }
    if (cima != null && dopo) v -= rischio(cima, dopo);
    if (v > top){ top = v; best = a; }
  }
  return best;
}

function caccia(ctx){
  const { view, legal, rng } = ctx;
  if (rng.next() < 0.3) return legal[rng.int(legal.length)];
  const buss = legal.filter((a) => a.type === 'bussa');
  if (buss.length && rng.next() < 0.5) return buss[rng.int(buss.length)];
  const gioca = legal.filter((a) => a.type === 'gioca');
  const ultima = (view.stockCount ?? 0) === 0 && view.handCounts.reduce((a, b) => a + b, 0) === 1;
  if (ultima){ const tutta = gioca.find((a) => a.take.length && a.take.length === view.table.length); if (tutta) return tutta; }
  const cala = gioca.filter((a) => !a.take.length && a.ruba == null);
  if (cala.length && rng.next() < 0.8) return cala[rng.int(cala.length)];
  const prese = gioca.filter((a) => a.take.length).sort((x, y) => x.take.length - y.take.length);
  if (!prese.length) return gioca[rng.int(gioca.length)];
  return view.seat % 2 ? prese.at(-1) : prese[0];
}

export const POLITICHE = {
  computer: (ctx) => GIOCHI[ctx.gioco].bot(ctx.view, ctx.legal, { level: 'normale', rnd: () => ctx.rng.next() }),
  'computer-bravo': (ctx) => GIOCHI[ctx.gioco].bot(ctx.view, ctx.legal, { level: 'bravo', rnd: () => ctx.rng.next() }),
  campione: (ctx) => (ctx.legal.length === 1 || ctx.legal[0].type === 'avanti' ? ctx.legal[0] : ctx.gioco === 'rubamazzo' ? campioneRubamazzo(ctx) : campioneScopa(ctx)),
  caccia: (ctx) => (ctx.legal.length === 1 || ctx.legal[0].type === 'avanti' ? ctx.legal[0] : caccia(ctx)),
  caso: (ctx) => ctx.legal[ctx.rng.int(ctx.legal.length)],
};
/** Chi siede dove: un nome per tutti, oppure campione contro computer (in tre il campione è solo al posto 0; in quattro
 *  ai posti pari, cioè in coppia dove si gioca in coppia). */
export const GRUPPI = {
  computer: () => 'computer',
  'computer-bravo': () => 'computer-bravo',
  campione: () => 'campione',
  'campione-computer': (posto, n) => ((n === 3 ? posto === 0 : posto % 2 === 0) ? 'campione' : 'computer'),
  caccia: () => 'caccia',
  caso: () => 'caso',
};

// ───────────────────────────── le anomalie dei giocatori ─────────────────────────────
/** Le mosse che un campione non farebbe: si contano per ogni tipo di giocatore, così il computer ha un termine di paragone. */
function anomalie(gioco, view, legal, scelta, memoria, opzioni){
  const out = [];
  if (scelta.type !== 'gioca' || legal.length < 2) return out;
  const gioca = legal.filter((a) => a.type === 'gioca');
  const ultima = (view.stockCount ?? 0) === 0 && view.handCounts.reduce((a, b) => a + b, 0) === 1;
  if (gioco === 'rubamazzo'){
    const furti = gioca.filter((a) => a.ruba != null);
    const grosso = Math.max(0, ...furti.map((a) => view.piles[a.ruba].count));
    if (grosso >= 5 && scelta.ruba == null) out.push({ tipo: 'furto mancato', dettaglio: `poteva rubare ${grosso} carte` });
    else if (furti.length && scelta.ruba != null && view.piles[scelta.ruba].count < grosso) out.push({ tipo: 'furto piccolo', dettaglio: `ha rubato ${view.piles[scelta.ruba].count} invece di ${grosso}` });
    return out;
  }
  const spazza = (a) => a.take.length > 0 && a.take.length === view.table.length;
  if (!ultima && gioca.some(spazza) && !spazza(scelta)) out.push({ tipo: 'scopa mancata', dettaglio: `tavola ${view.table.join(' ')}, ha giocato ${chiaveMossa(scelta)}` });
  // il settebello in tavola che si poteva prendere (tenerlo in mano non è un errore: lì nessuno lo prende)
  const prendeSette = (a) => a.take.includes(SETTEBELLO);
  if (scelta.card === SETTEBELLO && !scelta.take.length && gioca.some((a) => a.card !== SETTEBELLO && !a.take.length)) out.push({ tipo: 'settebello buttato', dettaglio: `tavola ${view.table.join(' ')}` });
  if (gioca.some(prendeSette) && !prendeSette(scelta) && !spazza(scelta)) out.push({ tipo: 'settebello non preso', dettaglio: `tavola ${view.table.join(' ')}, ha giocato ${chiaveMossa(scelta)}` });
  if (!ultima){
    // scopa facile lasciata: dopo la mossa chi segue ha molte probabilità di spazzare, e c'era una mossa senza rischio
    const ignote = MAZZO.filter((c) => !memoria.has(c) && !view.hand.includes(c));
    const tot = view.handCounts.reduce((a, b) => a + b, 0), stock = view.stockCount ?? 0;
    const h = tot - 1 === 0 && stock > 0 ? 3 : view.handCounts[(view.seat + 1) % view.seats];
    if (!(stock === 0 && tot - 1 === 1)){
      const rischio = (a) => {
        const resto = a.take.length ? view.table.filter((c) => !a.take.includes(c)) : [...view.table, a.card];
        if (!resto.length) return 0;
        const xs = valoriCheSpazzano(gioco, resto, opzioni);
        return probAlmenoUna(ignote.length, ignote.filter((c) => xs.includes(val(c))).length, h);
      };
      const mio = rischio(scelta);
      // conta solo se la mossa scelta non prende niente che valga una scopa (settebello, un sette, re bello)
      const vale = [scelta.card, ...scelta.take].some((c) => val(c) === 7 || (opzioni.reBello && c === 'D10')) && scelta.take.length > 0;
      const sicura = gioca.find((a) => rischio(a) === 0 && !(val(a.card) === 7 && !a.take.length));
      if (mio >= 0.5 && sicura && !vale) out.push({ tipo: 'scopa facile lasciata', dettaglio: `rischio ${Math.round(mio * 100)}%, tavola ${view.table.join(' ')}, ha giocato ${chiaveMossa(scelta)}; senza rischio: ${chiaveMossa(sicura)}` });
    }
  }
  return out;
}

// ───────────────────────────── il giro di una partita ─────────────────────────────
export function semeDa(testo){
  let h = 0x811c9dc5; const out = [];
  for (let k = 0; k < 4; k++){ for (const ch of `${testo}/${k}`) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0; out.push(h.toString(16).padStart(8, '0')); }
  return out.join('');
}
const squadraDi = (gioco, n) => (posto) => (gioco !== 'rubamazzo' && n === 4 ? posto % 2 : posto);
const carteDello = (gioco, s) => (gioco === 'rubamazzo' ? [...s.stock, ...s.hands.flat(), ...s.table, ...s.piles.flat()] : [...(s.stock || []), ...s.hands.flat(), ...s.table, ...s.won.flat()]);
const ordinati = (xs) => xs.slice().sort();
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Le carte (sigle) dentro una vista, fuori dalle chiavi indicate. */
function carteIn(x, salta, out = new Set()){
  if (typeof x === 'string'){ if (/^[DCSB](?:10|[1-9])$/.test(x)) out.add(x); }
  else if (Array.isArray(x)) for (const y of x) carteIn(y, salta, out);
  else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (!salta.has(k)) carteIn(y, salta, out);
  return out;
}

/**
 * Gioca una partita intera e la controlla. → { difetti, mosse, smazzate, esito, eventi, anomalie, perPolitica }
 */
export function giocaPartita({ gioco, posti, opzioni = {}, seme: testo, seed: dato = null, gruppo = 'computer', tetto = 20000 }){
  const { regole } = GIOCHI[gioco];
  const seed = dato || semeDa(`${gioco}/${posti}/${JSON.stringify(opzioni)}/${gruppo}/${testo}`);
  const rng = createRng(semeDa(`giocatori/${seed}`));
  const m = createMatch(regole, { seats: posti, options: opzioni, seed });
  const o = m.options, n = posti, sq = squadraDi(gioco, n), nsq = gioco === 'rubamazzo' ? n : n === 4 ? 2 : n;
  const difetti = [], eventi = {}, anomalieTrovate = [];
  const ev = (k, d = 1) => { eventi[k] = (eventi[k] || 0) + d; };
  let passo = 0;
  const difetto = (tipo, dettaglio) => { if (difetti.length < 20) difetti.push({ tipo, passo, dettaglio }); };
  const politica = (posto) => GRUPPI[gruppo](posto, n);

  // il modello: mazzetti, scope, bussate, chi ha preso per ultimo, mazziere, matta, punteggi
  const T = { won: [], sweeps: [], buss: [], ultimo: null, bussati: new Set(), matta: null, mazziere: (gioco === 'scopone' ? 3 : n - 1), punti: Array(nsq).fill(0), mucchi: Array.from({ length: n }, () => []), smazzata: 0 };
  const memorie = Array.from({ length: n }, () => new Set());
  const ricorda = () => {
    const v = m.view(null);
    const visti = [...v.table, ...(v.last ? [v.last.card, ...(v.last.take || [])] : []), ...(v.scoperte || []).flat(), ...(v.mazziere?.carte || []), ...(v.piles || []).map((p) => p.top).filter(Boolean)];
    for (const mem of memorie) for (const c of visti) mem.add(c);
  };

  const inizioSmazzata = () => {
    const s = m.state();
    T.smazzata++;
    T.won = Array.from({ length: nsq }, () => []); T.sweeps = Array(nsq).fill(0); T.buss = Array(nsq).fill(0);
    T.ultimo = null; T.bussati = new Set(); T.matta = null;
    for (const mem of memorie) mem.clear();
    if (s.dealer !== T.mazziere) difetto('turno', `mazziere ${s.dealer}, atteso ${T.mazziere}`);
    if (s.turn !== (T.mazziere + 1) % n) difetto('turno', `comincia ${s.turn}, atteso ${(T.mazziere + 1) % n}`);
    const perTesta = gioco === 'scopone' ? o.carte : 3;
    if (s.hands.some((h) => h.length !== perTesta)) difetto('distribuzione', `carte in mano ${s.hands.map((h) => h.length)}`);
    let tavola = s.table;
    if (gioco === 'cirulla'){
      if (s.mazziere){
        tavola = s.mazziere.carte;
        const b = bonusMazziere(tavola);
        if (b !== s.mazziere.scope || s.table.length) difetto('distribuzione', `mazziere: ${tavola} vale ${b} scope, il motore ne dà ${s.mazziere.scope}`);
        T.won[sq(s.dealer)].push(...tavola); T.sweeps[sq(s.dealer)] += s.mazziere.scope; T.ultimo = s.dealer;
        ev(s.mazziere.scope === 2 ? 'mazziere 30' : 'mazziere 15');
        if (tavola.includes(MATTA)) ev('mazziere con la matta');
      } else if (bonusMazziere(tavola)) difetto('distribuzione', `la tavola ${tavola} fa 15 o 30 e il mazziere non prende`);
      if (tavola.filter((c) => val(c) === 1).length >= 2) difetto('distribuzione', `due assi in tavola: ${tavola}`);
    }
    const attesaTavola = gioco === 'scopone' ? (o.carte === 9 ? 4 : 0) : 4;
    if (tavola.length !== attesaTavola) difetto('distribuzione', `tavola di ${tavola.length} carte`);
    const re = tavola.filter((c) => val(c) === 10).length;
    if (re >= 3){
      if ((gioco === 'scopa' && o.treRe) || (gioco === 'scopone' && o.treRe && o.carte === 9)) difetto('distribuzione', `${re} re in tavola con «si ridanno le carte»`);
      else ev(re === 4 ? 'quattro re in tavola' : 'tre re in tavola');
    }
    ricorda();
  };
  inizioSmazzata();

  const fineSmazzata = (s) => {
    // le carte rimaste vanno a chi ha preso per ultimo
    const s0tavola = T.tavolaFine;
    if (s0tavola.length && T.ultimo != null){ T.won[sq(T.ultimo)].push(...s0tavola); ev('ultime carte a chi ha preso per ultimo'); }
    else if (s0tavola.length) difetto('mazzetti', `tavola ${s0tavola} senza nessuno che ha preso`);
    if (gioco === 'rubamazzo') return;
    for (let t = 0; t < nsq; t++) if (!uguali(ordinati(T.won[t]), ordinati(s.won[t]))) difetto('mazzetti', `parte ${t}: motore ${ordinati(s.won[t]).join(' ')} · modello ${ordinati(T.won[t]).join(' ')}`);
    const atteso = puntiAttesi(gioco, T.won, T.sweeps, T.buss, o);
    if (!s.summary || !uguali(s.summary.points, atteso.points)) difetto('punti', `smazzata ${T.smazzata}: motore ${s.summary?.points} · modello ${atteso.points} (${JSON.stringify(atteso.vinti)})`);
    T.punti = T.punti.map((p, i) => p + atteso.points[i]);
    if (!uguali(s.scores, T.punti)) difetto('punti', `totale: motore ${s.scores} · modello ${T.punti}`);
    if (new Set(T.won.map((w) => w.length)).size < T.won.length) ev('carte pari');
    if (nsq === 2 && T.won[0].filter((c) => seme(c) === 'D').length === 5) ev('denari pari');
    if (atteso.vinti.primiera == null) ev('primiera non data');
    // fine della partita: cappotto, napoleone, oppure traguardo con un primo solo (pagat, Wikipedia, Chitarrella 24)
    const top = Math.max(...T.punti), primi = T.punti.flatMap((p, i) => (p === top ? [i] : []));
    let vince = null;
    if (atteso.cappotto != null){ vince = atteso.cappotto; ev('cappotto'); }
    else if (atteso.napoleone != null){ vince = atteso.napoleone; ev('napoleone'); }
    else if (top >= o.punti && primi.length === 1) vince = primi[0];
    if (top >= o.punti && primi.length > 1) ev('pari oltre il traguardo: si continua');
    if (vince != null && T.punti.filter((p) => p >= o.punti).length > 1) ev('arrivati insieme al traguardo');
    const st = m.status();
    if (vince == null && st.over) difetto('fine', `la partita finisce con ${T.punti} (traguardo ${o.punti})`);
    if (vince != null && !st.over) difetto('fine', `doveva vincere la parte ${vince} con ${T.punti}`);
    if (vince != null && st.over && st.result.winners[0] !== vince) difetto('fine', `vince ${st.result.winners}, atteso ${vince}`);
  };

  const perPolitica = {};
  while (passo < tetto){
    const st = m.status();
    if (st.over) break;
    const s = m.state();
    let posto = st.turn;
    if (posto == null){
      if (gioco === 'rubamazzo' || s.phase !== 'smazzata'){ difetto('ferma', `nessuno di turno in fase ${s.phase}`); break; }
      posto = rng.int(n);
    }
    for (let k = 0; k < n; k++){
      const att = mosseAttese(gioco, s, k, T);
      const leg = m.legal(k);
      const a = new Set(att.map(chiaveMossa)), b = new Set(leg.map(chiaveMossa));
      if (b.size !== leg.length) difetto('mosse', `posto ${k}: mosse doppie`);
      const solo = [...b].filter((x) => !a.has(x)), manca = [...a].filter((x) => !b.has(x));
      if (solo.length || manca.length) difetto('mosse', `posto ${k}, tavola ${s.table.join(' ')}, mano ${s.hands[k]?.join(' ')}: accettate in più ${solo.join('; ') || '-'} · mancanti ${manca.join('; ') || '-'}`);
    }
    const legal = m.legal(posto);
    if (!legal.length){ difetto('ferma', `posto ${posto} di turno senza mosse`); break; }
    // la carta di uno che ne può prendere più gruppi
    if (legal.some((a) => a.type === 'gioca' && legal.filter((b) => b.type === 'gioca' && b.card === a.card).length > 1 && a.take.length)) ev('più prese con la stessa carta');
    // una mossa sbagliata data direttamente alle regole: deve dare un errore
    if (s.phase === 'play' && passo % 5 === 0){
      const mano = s.hands[posto], b = new Set(legal.map(chiaveMossa));
      const prove = [];
      for (const c of mano){ prove.push({ type: 'gioca', card: c, take: [] }); for (const t of s.table) prove.push({ type: 'gioca', card: c, take: [t] }); if (s.table.length > 1) prove.push({ type: 'gioca', card: c, take: s.table.slice(0, 2).sort() }); }
      prove.push({ type: 'gioca', card: MAZZO.find((c) => !mano.includes(c)), take: [] });
      if (gioco === 'rubamazzo') for (const p of prove) if (p.type === 'gioca') p.ruba = null;
      for (const p of prove){
        if (b.has(chiaveMossa(p))) continue;
        let passata = false;
        try { regole.apply(s, posto, p); passata = true; } catch (e){ if (!(e instanceof RuleError)) difetto('sbagliata', `${chiaveMossa(p)}: errore non di regola ${e.message}`); }
        if (passata) difetto('sbagliata', `${chiaveMossa(p)} accettata da apply (tavola ${s.table.join(' ')})`);
      }
    }
    const view = m.view(posto);
    const nome = politica(posto);
    const ctx = { gioco, view, legal, memoria: memorie[posto], rng, opzioni: o, seat: posto };
    let scelta = POLITICHE[nome](ctx);
    if (!scelta || !legal.some((a) => uguali(a, scelta))){ difetto('rifiutata', `${nome} ha scelto una mossa fuori elenco: ${JSON.stringify(scelta)}`); scelta = legal[0]; }
    const pp = perPolitica[nome] ||= { mosse: 0, anomalie: {} };
    if (scelta.type === 'gioca'){
      pp.mosse++;
      for (const x of anomalie(gioco, view, legal, scelta, memorie[posto], o)){
        pp.anomalie[x.tipo] = (pp.anomalie[x.tipo] || 0) + 1;
        if (anomalieTrovate.length < 400) anomalieTrovate.push({ politica: nome, ...x, passo });
      }
    }
    const prima = s;
    const totMani = prima.hands.reduce((t, h) => t + h.length, 0), stock = prima.stock?.length ?? 0;
    const ultimaCarta = scelta.type === 'gioca' && stock === 0 && totMani === 1;
    try { m.act(posto, scelta); } catch (e){ difetto('rifiutata', `${chiaveMossa(scelta)}: ${e.message}`); break; }
    passo++;
    const dopo = m.state();
    // carte sempre 40, nessuna doppia
    const tutte = carteDello(gioco, dopo);
    if (tutte.length !== 40 || new Set(tutte).size !== 40) difetto('carte', `${tutte.length} carte, ${new Set(tutte).size} diverse`);

    if (scelta.type === 'avanti'){
      T.mazziere = (T.mazziere + 1) % n;
      inizioSmazzata();
      continue;
    }
    if (scelta.type === 'bussa'){
      const b = bussateCirulla(prima.hands[posto], o).find((x) => (x.valore ?? null) === (scelta.valore ?? null));
      T.buss[sq(posto)] += b.scope; T.bussati.add(posto);
      if (scelta.valore != null){ T.matta = scelta.valore; ev('bussata con la matta'); }
      ev(b.scope >= 10 ? 'bussata da 10 o 13' : 'bussata da 3');
      if (dopo.turn !== posto || dopo.phase !== 'play') difetto('turno', 'dopo la bussata non gioca chi ha bussato');
      if (!uguali(dopo.bussate, T.buss)) difetto('punti', `bussate: motore ${dopo.bussate} · modello ${T.buss}`);
      ricorda();
      continue;
    }
    // una carta giocata
    T.bussati.add(posto);
    const take = scelta.take;
    let tavola = prima.table.slice();
    let spazzata = false;
    if (gioco === 'rubamazzo' && scelta.ruba != null){
      T.mucchi[posto].push(...T.mucchi[scelta.ruba], scelta.card); T.mucchi[scelta.ruba] = []; T.ultimo = posto; ev('mazzetto rubato');
    } else if (take.length){
      // dubbio per Sergio: la matta dichiarata asso bussando prende tutta la tavola come un asso (le fonti non lo dicono)
      if (gioco === 'cirulla' && scelta.card === MATTA && T.matta === 1 && take.length === tavola.length && take.length > 1) ev('la matta dichiarata asso prende tutto');
      tavola = tavola.filter((c) => !take.includes(c));
      if (gioco === 'rubamazzo') T.mucchi[posto].push(...take, scelta.card);
      else T.won[sq(posto)].push(scelta.card, ...take);
      T.ultimo = posto;
      if (gioco === 'cirulla' && (scelta.card === MATTA || take.includes(MATTA))) T.matta = null;
      if (gioco !== 'rubamazzo' && !tavola.length){
        if (ultimaCarta) ev('tavola vuotata con l’ultima carta (non è scopa)');
        else { spazzata = true; T.sweeps[sq(posto)]++; ev('scopa'); }
        if (gioco !== 'scopa' && gioco !== 'scopone' && val(scelta.card) === 1 && take.length > 1 && (o.presa === 'asso' || gioco === 'cirulla')) ev('l’asso prende tutto');
      }
    } else tavola.push(scelta.card);
    if (gioco !== 'rubamazzo' && dopo.last?.sweep !== spazzata) difetto('mazzetti', `scopa: motore ${dopo.last?.sweep}, modello ${spazzata}`);
    if (gioco !== 'rubamazzo' && dopo.phase === 'play' && !uguali(dopo.sweeps, T.sweeps)) difetto('mazzetti', `scope: motore ${dopo.sweeps} · modello ${T.sweeps}`);
    if (gioco === 'cirulla' && dopo.phase === 'play' && (dopo.matta ?? null) !== T.matta) difetto('mazzetti', `matta: motore ${dopo.matta} · modello ${T.matta}`);
    if (ultimaCarta){
      T.tavolaFine = tavola;
      if (dopo.phase === 'play') difetto('fine-mano', 'giocata l’ultima carta, la smazzata continua');
      if (gioco === 'rubamazzo'){
        if (tavola.length && T.ultimo != null){ T.mucchi[T.ultimo] = [...tavola, ...T.mucchi[T.ultimo]]; ev('ultime carte a chi ha preso per ultimo'); }
        const conti = T.mucchi.map((p) => p.length), top = Math.max(...conti), vinc = conti.flatMap((c, i) => (c === top ? [i] : []));
        for (let k = 0; k < n; k++) if (!uguali(T.mucchi[k], dopo.piles[k])) difetto('mazzetti', `mazzetto ${k}: motore ${dopo.piles[k].length} carte · modello ${T.mucchi[k].length}`);
        const r = m.status().result;
        if (!r || !uguali(r.winners, vinc)) difetto('fine', `vincitori ${r?.winners}, attesi ${vinc} (${conti})`);
        if (vinc.length > 1) ev('patta');
      } else fineSmazzata(dopo);
    } else {
      if (dopo.phase !== 'play') difetto('fine-mano', `la smazzata finisce con ${totMani - 1} carte in mano e ${stock} nel mazzo`);
      if (dopo.turn !== (posto + 1) % n) difetto('turno', `dopo il posto ${posto} tocca a ${dopo.turn}`);
      if (totMani === 1 && stock > 0){
        if (dopo.hands.some((h) => h.length !== 3) || dopo.stock.length !== stock - 3 * n) difetto('turno', `carte nuove: mani ${dopo.hands.map((h) => h.length)}, mazzo ${dopo.stock.length}`);
        if (gioco === 'cirulla') T.bussati = new Set();
      }
      if (!uguali(ordinati(dopo.table), ordinati(tavola))) difetto('mazzetti', `tavola: motore ${dopo.table} · modello ${tavola}`);
      if (gioco === 'rubamazzo') for (let k = 0; k < n; k++) if (!uguali(T.mucchi[k], dopo.piles[k])) { difetto('mazzetti', `mazzetto ${k}: motore ${dopo.piles[k]} · modello ${T.mucchi[k]}`); T.mucchi[k] = dopo.piles[k].slice(); }
    }
    ricorda();
    // le viste: mai le carte coperte degli altri o del mazzo
    if (passo % 3 === 0 && dopo.phase === 'play'){
      const nascoste = (k) => new Set([...(dopo.stock || []), ...dopo.hands.flatMap((h, i) => (i === k ? [] : h.filter((c) => !(dopo.scoperte?.[i] || []).includes(c))))]);
      for (const k of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const v = m.view(k);
        const salta = new Set(['last', 'summary', 'conto', 'bussata', 'mazziere']);
        const viste = carteIn({ ...v, hand: undefined }, salta);
        const segrete = nascoste(k);
        const fuga = [...viste].filter((c) => segrete.has(c));
        if (fuga.length) difetto('vista', `vista ${k ?? 'TV'} mostra ${fuga.join(' ')}`);
        if (k != null && !uguali(v.hand, dopo.hands[k])) difetto('vista', `il telefono ${k} non ha la sua mano`);
        if (gioco === 'scopone' && ('wonCounts' in v)) difetto('vista', 'nello Scopone si vede quante carte ha preso ognuno');
      }
    }
  }
  const st = m.status();
  if (!st.over) difetto('infinita', `${passo} mosse senza fine`);
  return { seed, difetti, mosse: passo, smazzate: T.smazzata, esito: st.result || null, eventi, anomalie: anomalieTrovate, perPolitica, punti: T.punti };
}

// ───────────────────────────── le configurazioni ─────────────────────────────
export function configurazioni(gioco){
  const per = (posti, varianti) => posti.flatMap((p) => varianti.map((o) => ({ posti: p, opzioni: o })));
  switch (gioco){
    case 'scopa': return per([2, 3, 4], [{}, { treRe: false }, { reBello: true, napola: true, punti: 16 }, { punti: 21 }]);
    case 'scopa-15': return per([2, 3, 4], [{}, { presa: 'libera' }, { presa: 'quindici' }, { presa: 'asso', punti: 31 }, { presa: 'undici', reBello: true, napola: true }]);
    case 'scopone': return per([4], [{}, { carte: 9 }, { carte: 9, treRe: false }, { reBello: true, napola: true, napoleone: true }, { primiera: 'scalate', punti: 21 }, { carte: 9, napoleone: true, punti: 16 }]);
    case 'cirulla': return per([2, 3, 4], [{}, { presa: 'uguale' }, { bussate: 'somma' }, { punti: 26 }, { punti: 101, presa: 'uguale', bussate: 'somma' }]);
    case 'rubamazzo': return per([2, 3, 4], [{}, { prendeTutte: true }, { somma: true }, { obbligo: 'carta' }, { somma: true, obbligo: 'carta', prendeTutte: true }]);
    default: return [];
  }
}

// ───────────────────────────── i casi limite cercati apposta ─────────────────────────────
/**
 * I casi che il caso dà di rado e che un campione proverebbe apposta: tre e quattro re fra le 4 carte in tavola
 * all'inizio (Scopa in 2, 3 e 4, Scopone con 9 carte, Scopa a 15 dove la regola non c'è). Cerca fra i semi quelli che
 * danno quella tavola con «Si gioca lo stesso», gioca la partita intera con il campione e con la caccia, poi rifà lo
 * stesso seme con «Si ridanno le carte» e controlla che la tavola sia stata ridata. → [{ caso, seed, difetti }]
 */
export function casiLimite({ tetto = 400000 } = {}){
  const out = [];
  const casi = [['scopa', 2, { treRe: false }], ['scopa', 3, { treRe: false }], ['scopa', 4, { treRe: false }], ['scopone', 4, { carte: 9, treRe: false }], ['scopa-15', 2, {}]];
  for (const [gioco, posti, opzioni] of casi){
    const { regole } = GIOCHI[gioco], o = resolveOptions(regole, opzioni);
    const trovati = {};
    for (let k = 0; k < tetto && (!trovati[3] || !trovati[4]); k++){
      const seed = semeDa(`re/${gioco}/${posti}/${k}`);
      const re = regole.setup({ seats: posti, options: o, rng: createRng(seed) }).table.filter((c) => val(c) === 10).length;
      if (re >= 3 && !trovati[re]) trovati[re] = seed;
    }
    for (const re of [3, 4]){
      const seed = trovati[re];
      const caso = `${gioco} in ${posti} ${JSON.stringify(opzioni)}: ${re} re in tavola`;
      if (!seed){ out.push({ caso, seed: null, difetti: [], nota: `nessun seme fra i primi ${tetto}` }); continue; }
      const difetti = [];
      for (const gruppo of ['campione', 'caccia', 'computer']) difetti.push(...giocaPartita({ gioco, posti, opzioni, seed, gruppo }).difetti.map((d) => ({ gruppo, ...d })));
      if (gioco !== 'scopa-15'){
        const s = regole.setup({ seats: posti, options: resolveOptions(regole, { ...opzioni, treRe: true }), rng: createRng(seed) });
        if (s.table.filter((c) => val(c) === 10).length >= 3) difetti.push({ tipo: 'distribuzione', passo: 0, dettaglio: 'con «Si ridanno le carte» la tavola resta con tre re' });
        difetti.push(...giocaPartita({ gioco, posti, opzioni: { ...opzioni, treRe: true }, seed, gruppo: 'campione' }).difetti);
      }
      out.push({ caso, seed, difetti });
    }
  }
  return out;
}

// ───────────────────────────── da riga di comando ─────────────────────────────
const principale = import.meta.url === `file://${process.argv[1]}`;
if (principale){
  const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); const v = process.argv[i + 1]; return i < 0 ? d : v != null && !v.startsWith('--') ? v : true; };
  const quante = Number(arg('partite', 10));
  const giochi = String(arg('giochi', Object.keys(GIOCHI).join(','))).split(',');
  const base = String(arg('seme', 'a'));
  const rifai = arg('rifai');
  const riepilogo = {};
  const t0 = Date.now();
  let totDifetti = 0;
  const forza = Number(arg('forza', 0));
  if (forza){
    // quanto è forte il campione: forza partite campione contro computer, in due (lo Scopone in coppia), varianti di base
    for (const gioco of giochi){
      const posti = gioco === 'scopone' ? 4 : 2, conto = { campione: 0, computer: 0, pari: 0 };
      let dif = 0;
      for (let k = 0; k < forza; k++){
        const x = giocaPartita({ gioco, posti, opzioni: {}, seme: `forza-${k}`, gruppo: 'campione-computer' });
        dif += x.difetti.length;
        const w = x.esito?.winners || [];
        conto[w.length !== 1 ? 'pari' : w[0] % 2 === 0 ? 'campione' : 'computer']++;
      }
      totDifetti += dif;
      console.log(`${gioco.padEnd(10)} in ${posti}: campione ${conto.campione}, computer ${conto.computer}, pari ${conto.pari} (campione ${Math.round(conto.campione / forza * 100)}%) · difetti ${dif}`);
    }
    process.exit(totDifetti ? 1 : 0);
  }
  for (const gioco of giochi){
    const R = riepilogo[gioco] = { partite: 0, mosse: 0, smazzate: 0, difetti: [], eventi: {}, perPolitica: {}, vittorie: { campione: 0, computer: 0, pari: 0 }, esempi: {}, maxMosse: 0, configurazioni: 0 };
    const confs = rifai ? [{ posti: Number(arg('posti')), opzioni: JSON.parse(arg('opzioni', '{}')) }] : configurazioni(gioco);
    R.configurazioni = confs.length;
    const gruppi = rifai ? [arg('politica', 'computer')] : Object.keys(GRUPPI);
    for (const { posti, opzioni } of confs) for (const gruppo of gruppi) for (let k = 0; k < (rifai ? 1 : quante); k++){
      const testo = rifai || `${base}-${k}`;
      let x;
      try { x = giocaPartita({ gioco, posti, opzioni, seme: testo, gruppo }); }
      catch (e){ x = { difetti: [{ tipo: 'errore', passo: -1, dettaglio: e.stack.split('\n').slice(0, 3).join(' | ') }], mosse: 0, smazzate: 0, eventi: {}, anomalie: [], perPolitica: {} }; }
      R.partite++; R.mosse += x.mosse; R.smazzate += x.smazzate; R.maxMosse = Math.max(R.maxMosse, x.mosse);
      for (const [k2, v] of Object.entries(x.eventi)) R.eventi[k2] = (R.eventi[k2] || 0) + v;
      for (const [nome, p] of Object.entries(x.perPolitica)){
        const q = R.perPolitica[nome] ||= { mosse: 0, anomalie: {} };
        q.mosse += p.mosse;
        for (const [t, c] of Object.entries(p.anomalie)) q.anomalie[t] = (q.anomalie[t] || 0) + c;
      }
      for (const a of x.anomalie) { const kk = `${a.politica} · ${a.tipo}`; (R.esempi[kk] ||= []).length < 3 && R.esempi[kk].push({ posti, opzioni, seme: testo, ...a }); }
      if (gruppo === 'campione-computer' && x.esito){
        const w = x.esito.winners, v = R.vittorie[`in ${posti}`] ||= { campione: 0, computer: 0, pari: 0 };
        const chi = w.length > 1 ? 'pari' : (posti === 3 ? w[0] === 0 : w[0] % 2 === 0) ? 'campione' : 'computer';
        R.vittorie[chi]++; v[chi]++;
      }
      for (const d of x.difetti) R.difetti.push({ posti, opzioni, gruppo, seme: testo, ...d });
      if (rifai) console.log(JSON.stringify(x, null, 1).slice(0, 6000));
    }
    totDifetti += R.difetti.length;
    const tipi = {}; for (const d of R.difetti) tipi[d.tipo] = (tipi[d.tipo] || 0) + 1;
    console.log(`${R.difetti.length ? 'NO ' : 'ok '} ${gioco.padEnd(10)} ${R.partite} partite · ${R.smazzate} smazzate · ${R.mosse} mosse (massimo ${R.maxMosse} in una partita) · ${confs.length} configurazioni${R.difetti.length ? ' · difetti ' + JSON.stringify(tipi) : ''}`);
    for (const d of R.difetti.slice(0, 8)) console.log(`    [${d.tipo}] in ${d.posti} ${JSON.stringify(d.opzioni)} ${d.gruppo} seme ${d.seme} passo ${d.passo}: ${d.dettaglio}`);
    console.log(`    eventi: ${Object.entries(R.eventi).map(([k2, v]) => `${k2} ${v}`).join(' · ')}`);
    for (const [nome, p] of Object.entries(R.perPolitica)) console.log(`    ${nome.padEnd(15)} ${p.mosse} carte giocate · ${Object.entries(p.anomalie).map(([t, c]) => `${t} ${c} (${(c / p.mosse * 1000).toFixed(1)}‰)`).join(' · ') || 'nessuna anomalia'}`);
    console.log(`    campione contro computer: ${Object.entries(R.vittorie).filter(([k]) => k.startsWith('in ')).map(([k, v]) => `${k}: campione ${v.campione}, computer ${v.computer}${v.pari ? `, pari ${v.pari}` : ''}`).join(' · ')} (in 3 il campione è uno contro due)`);
  }
  if (!rifai && !arg('senza-casi')){
    const casi = casiLimite();
    riepilogo.casiLimite = casi;
    for (const c of casi){
      totDifetti += c.difetti.length;
      console.log(`${c.difetti.length ? 'NO ' : 'ok '} caso limite · ${c.caso}${c.seed ? ` · seme ${c.seed}` : ` · ${c.nota}`}${c.difetti.length ? ' · ' + JSON.stringify(c.difetti.slice(0, 3)) : ''}`);
    }
  }
  const json = arg('json');
  if (json) writeFileSync(json, JSON.stringify(riepilogo, null, 1));
  console.log(`fine in ${Math.round((Date.now() - t0) / 1000)} s · difetti ${totDifetti}`);
  process.exit(totDifetti ? 1 : 0);
}
