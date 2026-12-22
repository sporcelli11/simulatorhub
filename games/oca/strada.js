// Gioco dell'oca · dove sta ogni casella: la strada a spirale (solo conti, niente disegni e niente regole).
// La strada gira in senso antiorario, come nella stampa italiana antica citata nella ricerca (rinnovo/giochi/oca.md §2):
// parte in basso a sinistra, va a destra, sale, torna a sinistra, scende e rientra di un giro, fino al giardino al
// centro. È una linea sola fatta di tratti dritti e di curve; le caselle ci stanno sopra una dopo l'altra, più lunghe
// dove c'è un disegno accanto al quale la pedina si ferma. Il numero sta sul bordo di fuori, la pedina su quello di
// dentro: così la pedina non copre mai né il numero né il disegno, su nessun lato della spirale.
// Due forme: LARGA (TV e computer: due giri e il laghetto dei dadi in mezzo) e ALTA (telefono senza TV: tre giri).
import { ARRIVO, OCHE, CASELLE } from './rules.js';

/** Le caselle con un disegno accanto al quale ci si ferma (la pedina ha il suo posto di fianco). */
const SOSTE = ['locanda', 'pozzo', 'prigione', 'dadi', 'arrivo'];
/** Le caselle con un disegno grande, dove la pedina passa e basta (la mossa non finisce mai lì). */
const PASSAGGI = ['ponte', 'labirinto', 'scheletro'];
const tr = (x) => Math.round(x * 10) / 10;

/** Una penna che disegna la linea di mezzo di una strada: punti fitti, ognuno con la direzione in cui si cammina. */
function penna(){
  const P = 2, pts = [];
  const punta = (x, y, tx, ty) => pts.push({ x, y, tx, ty });
  const dritto = (x0, y0, x1, y1) => {
    const l = Math.hypot(x1 - x0, y1 - y0); if (l < .01) return;
    for (let d = 0; d < l; d += P) punta(x0 + (x1 - x0) * d / l, y0 + (y1 - y0) * d / l, (x1 - x0) / l, (y1 - y0) / l);
  };
  // una curva attorno a (cx, cy): `quarti` quarti di giro da un angolo (0 = in basso, 1 = a destra); a sinistra
  // (antiorario sullo schermo) o, con verso −1, a destra
  const curva = (cx, cy, r, quarto, { quarti = 1, verso = 1 } = {}) => {
    const l = r * Math.PI / 2 * quarti;
    for (let d = 0; d < l; d += P){ const a = quarto * Math.PI / 2 + verso * d / r; punta(cx + r * Math.sin(a), cy + r * Math.cos(a), verso * Math.cos(a), -verso * Math.sin(a)); }
  };
  return { pts, dritto, curva };
}
/** La spirale: giri che rientrano di un passo, ognuno dentro l'altro. */
function spirale({ W, H, margine, passo, raggio, raggioMin, inizio, giri }){
  const { pts, dritto, curva } = penna();
  let x = inizio;
  for (let g = 0; g < giri; g++){
    const m = margine + passo * g, m1 = m + passo, r = Math.max(raggioMin, raggio - passo * g), r1 = Math.max(raggioMin, raggio - passo * (g + 1));
    dritto(x, H - m, W - m - r, H - m); curva(W - m - r, H - m - r, r, 0);
    dritto(W - m, H - m - r, W - m, m + r); curva(W - m - r, m + r, r, 1);
    dritto(W - m - r, m, m + r, m); curva(m + r, m + r, r, 2);
    dritto(m, m + r, m, H - m1 - r1); curva(m + r1, H - m1 - r1, r1, 3);   // si rientra: la curva finisce sul giro dopo
    x = m + r1;
  }
  return pts;
}
/** Dai punti alla strada: dove si è dopo una certa distanza. → { a(s) → { x, y, tx, ty }, lunga } */
function linea(pts){
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const a = (d) => {
    let lo = 0, hi = s.length - 1;
    const v = Math.max(0, Math.min(s[hi], d));
    while (hi - lo > 1){ const m = (lo + hi) >> 1; if (s[m] <= v) lo = m; else hi = m; }
    const f = s[hi] > s[lo] ? (v - s[lo]) / (s[hi] - s[lo]) : 0, p = pts[lo], q = pts[hi];
    const tx = p.tx + (q.tx - p.tx) * f, ty = p.ty + (q.ty - p.ty) * f, n = Math.hypot(tx, ty) || 1;
    return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, tx: tx / n, ty: ty / n };
  };
  return { a, lunga: s.at(-1) };
}

/** Di quanto la pedina copre il numero n (0 o meno: niente). Il numero conta come rettangolo, la pedina come tondo. */
export function copre(f, n, num, ped){
  const dx = Math.max(0, Math.abs(ped.x - num.x) - String(n).length * .3 * f.num), dy = Math.max(0, Math.abs(ped.y - num.y) - .36 * f.num);
  return f.ped / 2 - Math.hypot(dx, dy);
}
/** Gli spostamenti da provare lungo la strada, in caselle: [il numero, la pedina]. Prima i più piccoli. */
const PROVE = [];
for (let u = -14; u <= 14; u++) for (let v = -14; v <= 14; v++) if (u || v) PROVE.push([u * .02, v * .02]);
PROVE.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
const tipoDi = (n) => CASELLE[n] || (OCHE.includes(n) ? 'oca' : n ? '' : 'via');
/**
 * Le caselle `numeri` posate una dopo l'altra su una linea. f: alta (quanto è larga la pista), ped (il diametro della
 * pedina), num (il corpo dei numeri), fine (fin dove arriva l'ultima casella), pesi (quanto è lunga una casella con un
 * disegno rispetto a una semplice). → { base, punto(s, lato), caselle, asse }
 * Ogni casella: { n, tipo, forma (il contorno, per il disegno), num: {x, y}, ped: {x, y}, dis: {x, y, verso} }.
 */
function posa(l, f, numeri){
  const { alta } = f;
  const peso = (n) => { const t = tipoDi(n); return t === 'arrivo' ? f.pesi.arrivo : t === 'oca' ? f.pesi.oca : SOSTE.includes(t) ? f.pesi.sosta : PASSAGGI.includes(t) ? f.pesi.passaggio : 1; };
  const base = f.fine / numeri.reduce((s, n) => s + peso(n), 0);   // una casella semplice, perché l'ultima finisca proprio dove deve
  // da una distanza lungo la strada e da uno scarto di lato (più: fuori dalla spirale) al punto sullo schermo
  const punto = (s, lato = 0) => { const p = l.a(s); return { x: tr(p.x - p.ty * lato), y: tr(p.y + p.tx * lato), tx: p.tx, ty: p.ty }; };
  const contorno = (s0, s1, k) => {
    const n = Math.max(1, Math.ceil((s1 - s0) / 14)), fuori = [], dentro = [];
    for (let i = 0; i <= n; i++){ const s = s0 + (s1 - s0) * i / n, a = punto(s, k), b = punto(s, -k); fuori.push(`${a.x} ${a.y}`); dentro.unshift(`${b.x} ${b.y}`); }
    return `M${fuori.join('L')}L${dentro.join('L')}Z`;
  };
  let s = 0, prima = null;
  const caselle = numeri.map((n) => {
    const tipo = tipoDi(n), lungo = base * peso(n), da = s, fine = s + lungo;
    s = fine;
    const sosta = SOSTE.includes(tipo), grande = tipo === 'oca' || PASSAGGI.includes(tipo);
    const posto = sosta ? fine - base * .47 : da + lungo / 2;   // accanto al disegno, dalla parte dove si va avanti
    const c = punto(grande ? da + lungo * f.disAvanti : da + (lungo - base) * .5, sosta ? 0 : -alta * f.disDentro);
    // sui lati verticali il numero, più largo che alto, sta un filo più dentro
    const numero = (s) => punto(s, alta * (f.latoNum - .075 * Math.abs(l.a(s).ty)));
    // dove la strada sale o gira numero e pedina starebbero uno accanto all'altra, e non c'entrano: uno va un po' verso
    // l'inizio della casella e l'altra verso la fine, quel tanto che basta perché non si coprano
    let num = numero(grande ? da + base * f.numGrande : posto), ped = punto(posto, -alta * f.latoPed);
    // (e perché la pedina non tocchi quella della casella prima)
    const male = (a, b) => Math.max(copre(f, n, a, b), prima ? f.ped * 1.05 - Math.hypot(b.x - prima.x, b.y - prima.y) : -1);
    let meglio = grande ? 0 : male(num, ped);
    for (let i = 0; i < PROVE.length && meglio > 1; i++){
      const [u, v] = PROVE[i], a = numero(posto + base * u), b = punto(posto + base * v, -alta * f.latoPed), c = male(a, b);
      if (c < meglio - .2){ meglio = c; num = a; ped = b; }
    }
    prima = grande ? null : ped;
    return { n, tipo, lungo: tr(lungo), forma: contorno(da + f.fuga, fine - f.fuga, alta / 2 - f.fuga),
      num, ped, dis: { x: c.x, y: c.y, verso: c.tx < -.35 ? -1 : 1 } };
  });
  const punti = [];
  for (let d = 0; d < f.fine + 16; d += 16){ const p = punto(Math.min(d, f.fine)); punti.push(`${p.x} ${p.y}`); }
  return { base: tr(base), punto, caselle, asse: `M${punti.join('L')}` };
}

/** Il tabellone di una forma: le misure, le 63 caselle (caselle[n]) e gli otto posti del via. */
export function strada(f){
  const p = posa(linea(spirale(f)), f, Array.from({ length: ARRIVO }, (_, i) => i + 1));
  const caselle = [null, ...p.caselle], g = f.giardino;
  // la 63 non è una pietra come le altre: è il giardino dove la strada finisce
  Object.assign(caselle[ARRIVO], { num: { x: g.x, y: g.y + g.r * .1 }, ped: { x: g.x, y: tr(g.y + g.r * .62) }, dis: { x: g.x, y: g.y, verso: 1 } });
  return { ...f, ...p, caselle };
}

/** Quante caselle si vedono davanti alla propria pedina: quante ne fa il tiro più alto. */
export const DAVANTI = 12;
const F_DAVANTI = { alta: 92, ped: 52, num: 36, fuga: 3, latoNum: .28, latoPed: .2, numGrande: .32, disAvanti: .57, disDentro: .06, pesi: { oca: 1.15, sosta: 1.8, passaggio: 1.35, arrivo: 1.8 } };
/** Tre file che salgono: si parte in basso a sinistra, come sul tabellone. r: la curva fra una fila e l'altra. */
function trePiani(nome, W, r){
  const { pts, dritto, curva } = penna(), m = F_DAVANTI.alta / 2 + 9, sx = m + r, dx = W - m - r, H = 2 * m + 4 * r;
  dritto(m, H - m, dx, H - m); curva(dx, H - m - r, r, 0, { quarti: 2 });
  dritto(dx, H - m - 2 * r, sx, H - m - 2 * r); curva(sx, H - m - 3 * r, r, 0, { quarti: 2, verso: -1 });
  dritto(sx, m, W - m, m);
  return { l: linea(pts), f: { ...F_DAVANTI, nome, W, H } };
}
/** Su un telefono lungo le tre file stanno larghe; su uno corto si stringono, e le caselle restano grandi uguali. */
const FILE = { lungo: trePiani('lungo', 400, 78), corto: trePiani('corto', 488, 60) };
const viste = new Map();
/** La strada davanti a chi sta sulla casella `da` (0 = il via): la sua casella e le dodici dopo, al più fino alla 63. */
export function davanti(da, corto = false){
  const prima = Math.max(0, Math.min(ARRIVO - DAVANTI, da)), k = `${corto ? 'corto' : 'lungo'}-${prima}`, { l, f } = FILE[corto ? 'corto' : 'lungo'];
  if (!viste.has(k)) viste.set(k, { ...f, prima, ...posa(l, { ...f, fine: l.lunga }, Array.from({ length: DAVANTI + 1 }, (_, i) => prima + i)) });
  return viste.get(k);
}

const via = (x, y, dx, dy, perRiga) => Object.freeze(Array.from({ length: 8 }, (_, k) => Object.freeze({ x: x + (k % perRiga) * dx, y: y + Math.floor(k / perRiga) * dy })));

/** TV e computer. Le misure sono quasi pixel della TV a 1080p (il panno è largo 1804 e alto 790). */
export const LARGA = Object.freeze(strada({ nome: 'larga', W: 1804, H: 790, margine: 66, passo: 126, raggio: 268, raggioMin: 90, inizio: 326, giri: 2,
  alta: 112, ped: 58, num: 42, fuga: 3, latoNum: .285, latoPed: .195, numGrande: .29, disAvanti: .6, disDentro: .05, fine: 7190,
  pesi: { oca: 1.24, sosta: 1.62, passaggio: 1.62, arrivo: 1.25 }, siepe: [24, 3860],
  lago: { x: 1025, y: 398 }, porta: { x: 290, y: 703 }, giardino: { x: 292, y: 396, r: 138 }, via: via(40, 694, 58, 58, 4) }));
/** Il telefono senza TV, in verticale. */
export const ALTA = Object.freeze(strada({ nome: 'alta', W: 720, H: 900, margine: 48, passo: 92, raggio: 190, raggioMin: 60, inizio: 244, giri: 3,
  alta: 86, ped: 45, num: 31, fuga: 2, latoNum: .29, latoPed: .2, numGrande: .29, disAvanti: .58, disDentro: .07, fine: 5270,
  pesi: { oca: 1.16, sosta: 1.55, passaggio: 1.4, arrivo: 1.1 }, siepe: [24, 4290],
  porta: { x: 226, y: 828 }, giardino: { x: 320, y: 410, r: 116 }, via: via(32, 824, 47, 47, 4) }));
