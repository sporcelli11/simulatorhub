// Scacchi · il computer al tavolo. Scritto da zero: ricerca minimax con potatura alfa-beta sopra il motore delle
// regole (posizione, quasiValide, fai, disfa), che lavora a partire dalla vista. Nessun libro di aperture, nessuna
// tabella dei finali.
// - facile: guarda una mossa avanti (profondità 1) e una volta su tre muove a caso;
// - normale: profondità 2;
// - bravo: profondità 3, prova prima le prese (la più ricca con il pezzo più povero) e, in fondo alla ricerca, finisce
//   gli scambi in corso (solo prese, con un tetto di posizioni) per non fermarsi a metà di uno scambio.
// La valutazione: materiale più tabelle di posizione semplici, calcolate qui sotto con una formula; nel finale vinto
// contro un re senza pedoni e con al massimo una torre, il re dell'altro va spinto sul bordo (audit del 18/12/2026).
// Patta: non la offre mai; accetta un'offerta e chiede la patta disponibile solo se sta peggio. Non abbandona mai.
import { posizione, quasiValide, valide, fai, disfa, reLasciato, inScacco, mossaDaNumero, mDa, mA, mPromo, chiave, attaccata } from './rules.js';

const VALORE = [0, 100, 320, 330, 500, 900, 0];
const MATTO = 100000;
const INF = 1000000;
/** Sotto questo punteggio (in centesimi di pedone) il computer «sta peggio». */
const PEGGIO = -60;
/** Quante posizioni al più guarda il «bravo» per finire gli scambi. */
const TETTO_SCAMBI = 12000;

// Tabelle di posizione dal punto di vista del Bianco (per il Nero si specchia la riga). TAB[tipo][casa].
const TAB = [null], RE_FINALE = [];
for (let t = 1; t <= 6; t++){
  const tab = [];
  for (let c = 0; c < 64; c++){
    const f = c & 7, r = c >> 3;
    const centro = Math.min(f, 7 - f, r, 7 - r);              // 0 sul bordo … 3 nelle quattro case centrali
    const centrale = f === 3 || f === 4;
    let v = 0;
    if (t === 1) v = (r - 1) * 6 + (centrale && r >= 3 ? 12 : 0) - (centrale && r === 1 ? 12 : 0) + (r === 6 ? 30 : 0);
    else if (t === 2) v = centro * 12 - (centro === 0 ? 15 : 0);
    else if (t === 3) v = centro * 6 - (r === 0 ? 10 : 0);
    else if (t === 4) v = (r === 6 ? 15 : 0) + (centrale ? 6 : 0);
    else if (t === 5) v = centro * 3;
    else v = r === 0 ? (f <= 2 || f >= 6 ? 20 : -5) : -20 * Math.min(r, 3);   // il re sta al riparo finché ci sono le donne
    tab.push(VALORE[t] + v);
    if (t === 6) RE_FINALE.push(centro * 12);                // nel finale il re va al centro
  }
  TAB.push(tab);
}

/** Quanto è lontana dal centro la casa c: 0 nelle quattro case centrali, 6 negli angoli. */
const DAL_CENTRO = Array.from({ length: 64 }, (_, c) => Math.max(3 - (c & 7), (c & 7) - 4) + Math.max(3 - (c >> 3), (c >> 3) - 4));
/** Le case vicine a c (dove può andare un re). */
const INTORNO = Array.from({ length: 64 }, (_, c) => {
  const out = [];
  for (let dr = -1; dr <= 1; dr++) for (let df = -1; df <= 1; df++){
    const r = (c >> 3) + dr, f = (c & 7) + df;
    if ((dr || df) && r >= 0 && r < 8 && f >= 0 && f < 8) out.push(r * 8 + f);
  }
  return out;
});
/** Quante case libere ha intorno il re che sta in rd, del colore `segno` (1 Bianco, −1 Nero). */
function scampo(b, rd, segno){
  const re = b[rd];
  b[rd] = 0;                                                // senza il re, i pezzi lunghi «vedono» anche dietro di lui
  let n = 0;
  for (const c of INTORNO[rd]) if (b[c] * segno <= 0 && !attaccata(b, c, -segno)) n++;
  b[rd] = re;
  return n;
}

/** Quanto vale la posizione per chi è di turno. */
function valuta(p){
  const b = p.b;
  let v = 0, pesanti = 0;
  const pezzi = [0, 0], pedoni = [0, 0];                    // [Bianco, Nero]: valore dei pezzi (senza re) e pedoni
  for (let c = 0; c < 64; c++){
    const x = b[c];
    if (x === 0) continue;
    if (x > 0){ if (x !== 6) v += TAB[x][c]; if (x > 1 && x < 6) pesanti += VALORE[x]; if (x === 1) pedoni[0]++; else if (x !== 6) pezzi[0] += VALORE[x]; }
    else { if (x !== -6) v -= TAB[-x][c ^ 56]; if (x < -1 && x > -6) pesanti += VALORE[-x]; if (x === -1) pedoni[1]++; else if (x !== -6) pezzi[1] += VALORE[-x]; }
  }
  const tabRe = pesanti <= 2600 ? RE_FINALE : TAB[6];
  if (p.re[0] >= 0) v += tabRe[p.re[0]];
  if (p.re[1] >= 0) v -= tabRe[p.re[1] ^ 56];
  // Il finale vinto (audit del 18/12/2026: con una donna in più contro il re solo il «bravo» arrivava alle 50 mosse
  // senza dare matto). Se l'altro non ha pedoni e ha al massimo una torre, chi ha almeno una torre in più spinge il re
  // dell'altro verso il bordo, gli toglie le case libere e gli avvicina il suo: è il modo in cui si dà matto con donna
  // o torre.
  for (const [forte, debole, segno] of [[0, 1, 1], [1, 0, -1]]){
    if (pedoni[debole] || pezzi[debole] > 500 || pezzi[forte] - pezzi[debole] < 500 || p.re[0] < 0 || p.re[1] < 0) continue;
    const rf = p.re[forte], rd = p.re[debole];
    const vicini = Math.abs((rf & 7) - (rd & 7)) + Math.abs((rf >> 3) - (rd >> 3));
    v += segno * (DAL_CENTRO[rd] * 10 + (14 - vicini) * 4 + (8 - scampo(b, rd, -segno)) * 12);
  }
  return v * p.lato;
}

/** Prima le prese (preda ricca, predatore povero) e le promozioni. */
function ordina(p, mosse){
  const b = p.b;
  const peso = (m) => {
    const preda = Math.abs(b[mA(m)]);
    return (preda ? 10 * VALORE[preda] - VALORE[Math.abs(b[mDa(m)])] + 10000 : 0) + (mPromo(m) ? VALORE[mPromo(m)] : 0);
  };
  return mosse.map((m) => [peso(m), m]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
}

/** Finisce gli scambi: solo prese e promozioni, finché conviene. */
function scambi(p, alfa, beta, ctx){
  const fermo = valuta(p);
  if (fermo >= beta || ++ctx.nodi > TETTO_SCAMBI) return fermo;
  if (fermo > alfa) alfa = fermo;
  for (const m of ordina(p, quasiValide(p, true))){
    const u = fai(p, m);
    if (reLasciato(p)){ disfa(p, m, u); continue; }
    const v = -scambi(p, -beta, -alfa, ctx);
    disfa(p, m, u);
    if (v >= beta) return v;
    if (v > alfa) alfa = v;
  }
  return alfa;
}

function cerca(p, prof, alfa, beta, piano, ctx){
  if (prof === 0) return ctx.scambi ? scambi(p, alfa, beta, ctx) : valuta(p);
  let mosse = quasiValide(p);
  if (ctx.ordina) mosse = ordina(p, mosse);
  let meglio = -INF, una = false;
  for (const m of mosse){
    const u = fai(p, m);
    if (reLasciato(p)){ disfa(p, m, u); continue; }
    una = true;
    const v = -cerca(p, prof - 1, -beta, -Math.max(alfa, meglio), piano + 1, ctx);
    disfa(p, m, u);
    if (v > meglio){ meglio = v; if (v >= beta) return v; }
  }
  if (!una) return inScacco(p) ? -MATTO + piano : 0;          // matto (prima è, peggio è) o stallo
  return meglio;
}

const PROFONDITA = { facile: 1, normale: 2, bravo: 3 };

/**
 * Le mosse di pezzo con il loro punteggio per chi muove, dalla migliore. `view`: la vista delle regole.
 * → [{ m (numero del motore), mossa ({ type: 'muovi', … }), punti }]
 */
export function valutaMosse(view, { level = 'normale' } = {}){
  const p = posizione(view);
  const prof = PROFONDITA[level] || 2;
  const ctx = { ordina: level === 'bravo', scambi: level === 'bravo', nodi: 0 };
  const gia = new Set(view.storia || []);
  let mosse = valide(p);
  if (ctx.ordina) mosse = ordina(p, mosse);
  const out = [];
  let meglio = -INF;
  for (const m of mosse){
    const u = fai(p, m);
    // finestra larga di un punto sotto il meglio trovato: le mosse pari alla migliore hanno il punteggio giusto
    let punti;
    // a profondità 1 la ricerca non guarda le risposte: il matto in una (e lo stallo) si riconoscono qui
    if (prof === 1 && !valide(p).length) punti = inScacco(p) ? MATTO - 1 : 0;
    else punti = -cerca(p, prof - 1, -INF, -(meglio - 1), 1, ctx);
    // una posizione già vista porta verso la patta per ripetizione: chi sta meglio non la vuole
    if (punti > 0 && gia.size && gia.has(chiave(p))) punti = 0;
    disfa(p, m, u);
    if (punti > meglio) meglio = punti;
    out.push({ m, mossa: mossaDaNumero(m), punti });
  }
  return out.sort((x, y) => y.punti - x.punti);
}

const stessa = (a, b) => a.type === b.type && a.da === b.da && a.a === b.a && (a.promo || null) === (b.promo || null);

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal || !legal.length) return null;
  const pezzi = legal.filter((a) => a.type === 'muovi');
  const altro = (tipo) => legal.find((a) => a.type === tipo) || null;
  if (!pezzi.length) return altro('accetta-patta') || altro('patta') || legal[0];

  const voti = valutaMosse(view, { level }).filter((v) => pezzi.some((a) => stessa(a, v.mossa)));
  if (!voti.length) return pezzi[Math.floor(rnd() * pezzi.length)];
  const meglio = voti[0].punti;
  // la patta: solo se sta peggio (accetta l'offerta, chiede quella disponibile)
  if (meglio < PEGGIO){
    const patta = altro('accetta-patta') || altro('patta');
    if (patta) return patta;
  }
  if (level === 'facile' && rnd() < 1 / 3) return pezzi[Math.floor(rnd() * pezzi.length)];
  const pari = voti.filter((v) => v.punti === meglio);
  const scelta = pari[Math.floor(rnd() * pari.length)].mossa;
  return pezzi.find((a) => stessa(a, scelta));
}
