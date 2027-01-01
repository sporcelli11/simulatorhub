// Prova nel browser dei gesti sulle carte nei giochi veri (10 §3-§4, G2): per ogni gioco due partite intere sul
// telefono di Anna (posto 0, Pixel 7), una giocata **solo trascinando** (dito vero via CDP: la carta portata sul punto
// d'arrivo acceso, a volte lanciata verso l'alto) e una **solo toccando** (la carta, di nuovo la carta, il punto
// d'arrivo acceso; «Un tocco»). Gli altri posti sono collegamenti WebSocket finti che giocano a caso; Anna dà le carte
// tra una smazzata e l'altra (pulsante «Dai le carte», che resta: non è una carta che si muove). Il telefono sceglie
// la mossa a caso fra quelle di st.legal (letto con la stessa chiave del telefono) e la fa con il gesto.
// Controlla: ogni mossa passa al tavolo come la si è fatta (stessa mossa), durante il trascinamento il punto d'arrivo
// è acceso, la partita arriva alla fine, nessun errore nella pagina, la mano disegnata compare una volta sola.
// G3 (10 §4): nei giochi in cui le mosse dei gesti non hanno una carta (il mazzo del Sette e mezzo, la carta del Cucù)
// il gioco dice quali mosse si fanno con i gesti (gesto) e quali con un pulsante che resta (pulsante: «Sto», i
// gettoni); il piano può partire da una sorgente che non è una carta della mano (sorgente: data-trascina) e i tocchi
// possono essere su una carta, su un punto d'arrivo acceso o su un pulsante ({ carta }, { drop }, { act }). Nella Scala 40
// le carte di un gioco si alzano con un tocco ciascuna anche quando si trascina ({ carta } senza su), poi se ne trascina
// una e partono tutte; gli altri posti giocano con il computer «bravo» (altri), perché la mano finisca.
// Uso: node tools/e2e/hub-gesti-giochi.mjs [giochi…] [--solo trascina|tocca]   (dopo `npx vite build`; DEBUG=1 stampa i
// tocchi che arrivano alla pagina; LARGO=360 usa un telefono largo 360 px invece di 412, ALTO=560 alto così: il tavolo si rimpicciolisce)
// Durata: qualche minuto (le prese restano in tavola un attimo, come nel gioco).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import scala40 from '../../games/scala-40/ui.js';
import { chooseMove as botScala40 } from '../../games/scala-40/bot.js';
import raminoUI from '../../games/ramino/ui.js';
import { chooseMove as botRamino } from '../../games/ramino/bot.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario'];
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

// i giochi: posti e opzioni (partite brevi dove il gioco lo permette)
const GIOCHI = {
  briscola: { n: 2 },
  tressette: { n: 4, options: { punti: 21 } },
  // almeno: le mosse rare da provare (se in una partita non capitano se ne gioca un'altra, fino a volte)
  rubamazzo: { n: 3, almeno: { furti: 1 }, volte: 4 },
  // in tre la tavola è più piena: più spesso la carta in tavola sta in più prese e si sceglie il gruppo
  scopa: { n: 3, almeno: { gruppi: 1 }, volte: 3 },
  scopone: { n: 4 },
  // Scopa a 15: le prese a 15 fanno più gruppi in tavola, si sceglie più spesso quale carta e quale gruppo
  'scopa-15': { n: 2, options: { punti: 11 }, almeno: { gruppi: 1 }, volte: 3 },
  // Cirulla: le prese come nella Scopa; «Busso» (o un valore della matta) è un pulsante sopra la mano. Anna bussa
  // sempre quando può, come il computer, così il pulsante si prova davvero (in 4 partite almeno una volta)
  cirulla: { n: 2, options: { punti: 26 }, pulsante: (a) => `[data-act="bussa${a.valore != null ? `-${a.valore}` : ''}"]`,
    scegli: (l, rnd) => { const b = l.filter((a) => a.type === 'bussa'); return b.length ? b[Math.floor(rnd() * b.length)] : null; },
    almeno: { pulsanti: 1 }, volte: 4 },
  // Traversone: una carta sul tavolo come nella Briscola; nella sola «Togli 21» o «Dai 21» sono pulsanti
  traversone: { n: 4, options: { punti: 21, fine: 'primo' }, pulsante: (a) => `[data-act="${a.scelta}"]` },
  // la mano disegnata (gesti.js) parte anche dalle sorgenti che non sono carte della mano: qui dal mazzo (aiutoSu)
  'sette-e-mezzo': { n: 3, gesto: (a) => a.type === 'carta', pulsante: (a) => `[data-act="${a.type === 'punta' ? `punta:${a.amount}` : a.type}"]`,
    evita: (a) => a.type === 'chiudi', aiutoSu: 'sm-mazzo' },
  cucu: { n: 3, options: { vite: 3 }, gesto: (a) => ['tengo', 'scambio', 'mazzo'].includes(a.type) },
  // Anna è il mercante: più di metà delle volte fa andare avanti la partita (lotti, aste, estrazioni, premi); se no
  // sceglie a caso prima il tipo di mossa (vendere, ritirare, comprare, offrire) e poi la mossa
  'mercante-in-rete': { n: 3, options: { premi: 3 }, insieme: true, altrui: 'altri', gesto: (a) => a.type === 'vendi' || a.type === 'togli',
    pulsante: (a) => `.tel [data-act="${a.type === 'lotto' ? `lotto:${a.n}` : a.type === 'offri' ? `offri:${a.amount}` : a.type === 'compra' ? `compra:${a.card}:${a.price}` : a.type === 'chiedi' ? `chiedi:${a.card}:${a.price}` : a.type === 'accetta' ? `accetta:${a.card}:${a.da}:${a.price}` : a.type === 'rifiuta' ? `rifiuta:${a.card}:${a.da}` : a.type}"]`,
    scegli: (l, rnd) => {
      const avanti = l.find((a) => ['lotto'].includes(a.type));
      if (avanti && rnd() < 0.6) return avanti;
      const tipi = [...new Set(l.map((a) => a.type))], t = tipi[Math.floor(rnd() * tipi.length)], di = l.filter((a) => a.type === t);
      return di[Math.floor(rnd() * di.length)];
    } },
  // Scala 40: una mano sola. Anna fa di solito la mossa del computer «bravo» (la mano finisce), a volte una rara (una
  // mossa che si fa in più modi e si sceglie la variante, prendere il jolly, riprendere un gioco preparato, prendere lo
  // scarto), a volte una a caso. La mano disegnata compare sul mazzo: è la prima cosa da fare nel turno.
  'scala-40': { n: 2, options: { uscita: 'una mano sola' }, gesto: (a) => a.type !== 'avanti', aiutoSu: 's4-pila',
    altri: (st, l, rnd) => botScala40(st.view, l, { level: 'bravo', rnd }),
    scegli: (l, rnd, st) => {
      const rare = l.filter((a) => ['sostituisci', 'togli'].includes(a.type) || a.da === 'pozzo' || varianteScala40(a, st));
      if (rare.length && rnd() < 0.35) return rare[Math.floor(rnd() * rare.length)];
      const bot = botScala40(st.view, st.legal, { level: 'bravo', rnd });
      return (rnd() < 0.85 && l.find((a) => bot && stessa(a, bot))) || l[Math.floor(rnd() * l.length)];
    },
    almeno: { varianti: 1 }, volte: 5 },
  // Ramino: lo stesso tavolo della Scala 40 (stampo creaUI), con l'apertura a 50 perché ha più gesti: preparare giochi,
  // attacchi e riprese del jolly, riprenderli, aprire; poi calare, attaccare, prendere il jolly anche con due carte
  // (tris di 3), scartare. Anna fa di solito la mossa del computer «bravo», a volte una rara, a volte una a caso.
  ramino: { n: 2, options: { uscita: 'una mano sola', apertura: 50 }, gesto: (a) => a.type !== 'avanti', aiutoSu: 's4-pila',
    altri: (st, l, rnd) => botRamino(st.view, l, { level: 'bravo', rnd }),
    scegli: (l, rnd, st) => {
      const rare = l.filter((a) => ['sostituisci', 'togli', 'attacca'].includes(a.type) || a.da === 'pozzo' || varianteScala40(a, st));
      if (rare.length && rnd() < 0.35) return rare[Math.floor(rnd() * rare.length)];
      const bot = botRamino(st.view, st.legal, { level: 'bravo', rnd });
      return (rnd() < 0.85 && l.find((a) => bot && stessa(a, bot))) || l[Math.floor(rnd() * l.length)];
    },
    volte: 4 },
  // Burraco: il tallone e gli scarti sulla mano; le carte alzate con un tocco ciascuna, poi una di loro portata sul «+»
  // (calata) o su un gioco (attacco); una carta sola sul monte degli scarti. Calate e attacchi si preferiscono (sono i
  // gesti con più carte). La mano disegnata parte solo dalle carte (data-play): la prima mossa è pescare, quindi può non
  // comparire. Le parole del telefono si contano in ogni stato in cui Anna muove (P, 09 §2.5: al più 12 in partita; qui 13 dall'1/1/2027, con «Pesca o prendi gli scarti» sotto «Tocca a te»)
  burraco: { n: 2, options: { punti: 0 }, gesto: (a) => a.type !== 'avanti', stessaMano: (st) => (st.view.covered?.[st.me?.seat] ? null : st.view.hand), aiuto: false, parole: 13, tipi: true,
    scegli: (l, rnd) => { const giochi = l.filter((a) => a.cards); return giochi.length && rnd() < 0.7 ? giochi[Math.floor(rnd() * giochi.length)] : null; } },
};
const args = process.argv.slice(2);
const so = args.indexOf('--solo');
const MODI = so >= 0 ? [args[so + 1]] : ['trascina', 'tocca'];
const giochi = args.filter((a, i) => GIOCHI[a] && args[i - 1] !== '--solo');
const lista = giochi.length ? giochi : Object.keys(GIOCHI);
const caso = (seme) => () => { seme |= 0; seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const stessa = (a, b) => JSON.stringify(a, Object.keys(a).sort()) === JSON.stringify(b, Object.keys(b).sort());

/**
 * Come si fa una mossa (10 §4). trascina: [{ carta, su }] (una o due lasciate; null se solo trascinando non si fa);
 * tocca: i tocchi in ordine, 'carta' o una chiave data-drop (dopo un tocco che ha già giocato si smette).
 */
/** Le prese (Scopa, Scopone): la carta su una carta della presa (di preferenza una che sta anche in altre prese); se
 *  sta in più prese, poi sul gruppo (g:i, i = l'indice della presa fra le mosse della carta). Senza prese, sul tavolo. */
function presa(m, rnd, carte){
  if (!m.take.length) return { trascina: [{ carta: m.card, su: 'tavolo' }], tocca: [m.card, rnd() < 0.5 ? m.card : 'tavolo'] };
  const mosse = carte.filter((a) => a.card === m.card);
  const i = mosse.findIndex((a) => stessa(a, m));
  const condivise = m.take.filter((c) => mosse.filter((a) => a.take.includes(c)).length > 1);
  const fra = condivise.length && rnd() < 0.6 ? condivise : m.take;
  const x = fra[Math.floor(rnd() * fra.length)];
  const passi = [{ carta: m.card, su: `t:${x}` }, ...(condivise.includes(x) ? [{ carta: m.card, su: `g:${i}` }] : [])];
  return { trascina: passi, tocca: [m.card, ...passi.map((q) => q.su)] };
}

/**
 * Scala 40: la variante di una mossa che le stesse carte fanno in più modi sullo stesso punto d'arrivo (il jolly prima o
 * dopo, l'asso 1 o 14): la chiave <punto d'arrivo>:<n> del gioco come verrebbe, oppure null.
 */
function varianteScala40(a, st){
  const { carte, su } = doveScala40(a);
  if (!su) return null;
  const ui = st?.table?.game === 'ramino' ? raminoUI : scala40;              // il Ramino usa lo stesso tavolo (creaUI)
  const res = ui.lascia(st, carte, su, null);
  if (!res || res.action) return null;
  return ui.bersagli(st, carte).filter((k) => k.startsWith(`${su}:`))
    .find((k) => { const r = ui.lascia(st, carte, k, res.sel); return r?.action && stessa(r.action, a); }) ?? null;
}
/** Scala 40: le carte da alzare e il punto d'arrivo di una mossa con le carte (gioco nuovo, attacco, jolly, scarto). */
function doveScala40(a){
  if (a.type === 'prepara' || a.type === 'cala') return { carte: a.cards, su: 'nuovo' };
  if (a.type === 'attacca') return { carte: [a.card], su: `m:${a.meld}` };
  if (a.type === 'sostituisci') return { carte: [a.card, ...(a.altra ? [a.altra] : [])], su: `j:${a.meld}` };   // Ramino: tris di 3, due carte
  if (a.type === 'scarta') return { carte: [a.card], su: 'pozzo' };
  return { carte: [], su: null };
}

const PIANI = {
  briscola: (m) => ({ trascina: [{ carta: m.card, su: 'tavolo' }], tocca: [m.card] }),
  tressette: (m, rnd) => m.segnale
    ? { trascina: null, tocca: [m.card, `segnale:${m.segnale}`] }
    : { trascina: [{ carta: m.card, su: 'tavolo' }], tocca: [m.card, rnd() < 0.5 ? m.card : 'tavolo'] },
  // sul mazzetto da rubare, su una carta da prendere (a caso fra quelle della presa) o sul tavolo per lasciarla
  rubamazzo: (m, rnd) => {
    const su = m.ruba != null ? `p:${m.ruba}` : m.take.length ? `t:${m.take[Math.floor(rnd() * m.take.length)]}` : 'tavolo';
    return { trascina: [{ carta: m.card, su }], tocca: [m.card, su] };
  },
  scopa: presa,
  scopone: presa,
  'scopa-15': presa,
  cirulla: presa,
  traversone: (m) => ({ trascina: [{ carta: m.card, su: 'tavolo' }], tocca: [m.card] }),
  // G3: { sorgente } nel trascinamento è un data-trascina; nei tocchi { carta }, { drop } (acceso), { act }
  'sette-e-mezzo': () => ({ trascina: [{ sorgente: 'mazzo', su: 'mano' }], tocca: [{ act: 'carta' }] }),
  cucu: (m, rnd, carte, st) => {
    const mia = st.view.card, vicino = `posto:${st.view.next}`;
    if (m.type === 'tengo') return { trascina: null, tocca: [{ carta: mia }, { carta: mia }] };
    if (m.type === 'scambio') return { trascina: [{ carta: mia, su: vicino }], tocca: [{ carta: mia }, { drop: vicino }] };
    // il mazziere: il mazzo sulla sua carta o la carta sul mazzo; toccando, il mazzo o la carta e poi il mazzo
    return rnd() < 0.5 ? { trascina: [{ sorgente: 'mazzo', su: 'mia' }], tocca: [{ act: 'mazzo' }] }
      : { trascina: [{ carta: mia, su: 'mazzo' }], tocca: [{ carta: mia }, { drop: 'mazzo' }] };
  },
  // vendere: la carta sul banco (o toccata) e il prezzo tra i gettoni; ritirarla: dal banco in mano (o toccata)
  'mercante-in-rete': (m) => (m.type === 'vendi'
    ? { trascina: [{ carta: m.card, su: 'banco' }, { act: `vendi:${m.card}:${m.price}` }], tocca: [{ carta: m.card }, { act: `vendi:${m.card}:${m.price}` }] }
    : { trascina: [{ sorgente: m.card, su: 'mano' }], tocca: [{ act: `togli:${m.card}` }] }),
  // il mazzo e lo scarto sulle tue carte; i giochi preparati sulle carte (riprenderli) o i punti dell'apertura sul «+»;
  // le carte alzate (un tocco ciascuna) sul «+», su un gioco, sul suo jolly o sul pozzo, poi sulla variante se serve.
  // Il jolly in un gioco è coperto per metà dalla carta dopo: si tocca la sua striscia a sinistra (punto)
  ramino: (m, rnd, carte, st) => PIANI['scala-40'](m, rnd, carte, st),
  'scala-40': (m, rnd, carte, st) => {
    if (m.type === 'pesca') return { trascina: [{ sorgente: m.da === 'tallone' ? 'mazzo' : 'pozzo', su: 'mano' }], tocca: [{ act: m.da }] };
    if (m.type === 'togli') return { trascina: [{ sorgente: `prep:${m.i}`, su: 'mano' }], tocca: [{ act: `togli|${m.i}` }] };
    if (m.type === 'apri') return { trascina: [{ sorgente: 'apertura', su: 'nuovo' }], tocca: [{ act: 'apri' }] };
    const { carte: alza, su } = doveScala40(m);
    const come = varianteScala40(m, st);
    const tocchi = alza.length > 1 ? alza.map((c) => ({ carta: c })) : [];
    return {
      trascina: [...tocchi, { carta: alza[0], su }, ...(come ? [{ carta: alza[0], su: come }] : [])],
      tocca: [...alza.map((c) => ({ carta: c })), { drop: su, ...(su.startsWith('j:') ? { punto: { x: 6, y: 30 } } : {}) }, ...(come ? [{ drop: come }] : [])],
    };
  },
  // { alza: carta }: un tocco che alza la carta (trascinando, prima di portare una delle carte alzate: partono tutte)
  burraco: (m) => {
    if (m.type === 'pesca') return { trascina: [{ sorgente: 'mazzo', su: 'mano' }], tocca: [{ act: 'pesca' }] };
    if (m.type === 'raccogli') return { trascina: [{ sorgente: 'pozzo', su: 'mano' }], tocca: [{ act: 'raccogli' }] };
    if (m.type === 'scarta') return { trascina: [{ carta: m.card, su: 'pozzo' }], tocca: [{ carta: m.card }, { drop: 'pozzo' }] };
    const su = m.type === 'cala' ? 'nuovo' : `m:${m.meld}`;
    return { trascina: [...m.cards.map((c) => ({ alza: c })), { carta: m.cards[m.cards.length - 1], su }], tocca: [...m.cards.map((c) => ({ carta: c })), { drop: su }] };
  },
};
/** Che cosa tocca un passo dei tocchi (stringa: la carta della mossa o un punto d'arrivo acceso, come in G2). */
const toccato = (passo, m) => (typeof passo === 'string'
  ? (passo === m.card ? `.tel-mano [data-play="${m.card}"]` : `[data-drop="${passo}"].acceso`)
  : passo.carta != null ? `.tel [data-play="${passo.carta}"]` : passo.drop != null ? `[data-drop="${passo.drop}"].acceso` : `.tel [data-act="${passo.act}"]`);
/** Da dove parte un passo del trascinamento: una carta della mano o un'altra sorgente (data-trascina). */
const partenzaDi = (passo) => (passo.sorgente != null ? `.tel [data-trascina="${passo.sorgente}"]` : `.tel-mano [data-play="${passo.carta ?? passo.alza}"]`);

/** Le parole che si vedono sul telefono senza aprire fogli, come in hub-partita (P, 09 §2.5): non contano i nomi, il
 *  codice del tavolo, i numeri e ciò che sta dentro le carte e le pedine. */
async function parole(p, T){
  const testo = await p.evaluate(() => {
    const chiuso = (el) => { const d = el.closest('details:not([open])'); return !!d && !el.closest('summary'); };
    const vis = (el) => { if (!el.getClientRects().length || chiuso(el)) return false; for (let e = el; e && e !== document.documentElement; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; } return true; };
    const out = [];
    const walk = document.createTreeWalker(document.querySelector('.tel') || document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()){
      const t = n.textContent.replace(/\s+/g, ' ').trim(), el = n.parentElement;
      // come in hub-partita (P): non contano la parola dei numeri («12 carte», 14 §1) e il testo per il lettore di schermo
      if (t && el && !el.closest('.carta, svg, script, style, .mr-fig, .pedina, .solo-voce, .conta-parola, .fine-parola, .mr-u, .s4-punti-parola') && vis(el)) out.push(t);
    }
    return out.join(' ');
  });
  let t = ` ${testo} `;
  for (const nome of [...NOMI, T.code]) t = t.replace(new RegExp(`(^|[^\\p{L}])${nome}(?=[^\\p{L}]|$)`, 'gu'), '$1 ');
  return t.match(/\p{L}[\p{L}'’]*/gu) || [];
}

const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const fallite = [];

/** I giocatori finti (e Anna, per leggere le sue mosse con la stessa chiave del telefono). */
async function tavolo(game, { n, options = {}, altri = null }){
  const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
  const gs = [];
  for (let i = 0; i < n; i++){
    const g = { i, key: `prova-gesti-${code}-${i}-chiave`, st: null, n: 0 };
    g.ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${code}/ws?role=p`, { origin: srv.url });
    await new Promise((ok, ko) => {
      g.ws.on('open', () => g.ws.send(JSON.stringify({ t: 'ciao', name: NOMI[i], key: g.key })));
      g.ws.on('error', ko);
      g.ws.on('message', (d) => { const s = String(d); if (s === 'pong') return; const m = JSON.parse(s); if (m.t === 'stato'){ g.st = m; g.n++; if (m.me) ok(); g.dopo?.(); }
        // il tavolo ha rifiutato la mossa del giocatore finto: riprova con una a caso (prima restava fermo e la partita
        // non finiva più: «partita troppo lunga», 05/12)
        else if (m.t === 'errore' && g.dopo){ if (process.env.DEBUG) console.error('  [prova] mossa rifiutata', NOMI[i], m.code, m.msg); g.dopo(true); } });
    });
    gs.push(g);
  }
  gs[0].ws.send(JSON.stringify({ t: 'gioco', game, options }));
  await sleep(150);
  gs[0].ws.send(JSON.stringify({ t: 'via' }));
  const t0 = Date.now();
  while (!gs.every((g) => g.st?.table.phase === 'partita')){ if (Date.now() - t0 > 5000) throw new Error('la partita non parte'); await sleep(20); }
  // gli altri giocano a caso appena tocca a loro (fermi mentre Anna sceglie e fa la sua mossa: T.pausa)
  const rnd = caso(7);
  // chiudi: anche fermo per sempre. Un messaggio arrivato dopo ws.close() rilanciava g.dopo() e, con T.pausa rimasta
  // accesa (il Mercante finisce mentre gli altri sono fermi), il timer si richiamava ogni 30 ms: il processo stampava
  // «OK» e non usciva più (05/12)
  const T = { code, gs, pausa: false, chiuso: false, chiudi(){ T.chiuso = true; T.pausa = false; for (const g of gs){ clearTimeout(g.timer); try { g.ws.close(); } catch { /* */ } } } };
  for (const g of gs.slice(1)){
    g.dopo = (casuale = false) => {
      clearTimeout(g.timer);
      if (T.chiuso) return;
      g.timer = setTimeout(() => {
        if (T.pausa) return g.dopo(casuale);
        const tutte = (g.st?.table.phase === 'partita' && g.st.legal) || [];
        // niente «Chiudi la partita» (Sette e mezzo) se c'è altro da fare: la partita deve arrivare in fondo
        const l = tutte.some((a) => a.type !== 'chiudi') ? tutte.filter((a) => a.type !== 'chiudi') : tutte;
        if (l.length) g.ws.send(JSON.stringify({ t: 'mossa', action: (!casuale && altri && altri(g.st, l, rnd)) || l[Math.floor(rnd() * l.length)] }));
      }, 30);
    };
    g.dopo();
  }
  return T;
}

async function telefono(T){
  // LARGO=360: lo stesso telefono più stretto (le schermate a metà gesto si guardano anche così)
  const largo = Number(process.env.LARGO) || 0;
  const ctx = await browser.newContext({ ...devices['Pixel 7'], ...(largo ? { viewport: { width: largo, height: Number(process.env.ALTO) || Math.round(largo * 2) } } : {}) });
  await ctx.addInitScript(([k]) => { try { localStorage.setItem('desco.chiave', k); localStorage.setItem('desco.nome', 'Anna'); localStorage.setItem('desco.intro', '1'); } catch { /* */ } }, [T.gs[0].key]);
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', (e) => p.errori.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/status of 503/.test(m.text())) p.errori.push(m.text()); else if (process.env.DEBUG) console.error('  [pagina]', m.text()); });
  if (process.env.DEBUG) await ctx.addInitScript(() => { for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'contextmenu']) addEventListener(t, (e) => console.log(t, Math.round(e.timeStamp), Math.round(e.clientX), Math.round(e.clientY), e.target?.className?.baseVal ?? e.target?.className, (({ dataset: d = {} } = {}) => d.play || d.act || d.drop || d.trascina || '')(e.target?.closest?.('[data-play], [data-act], [data-drop], [data-trascina]') || undefined), e.target?.isConnected ? '' : 'STACCATO'), true);
    // la mano che si sposta in verticale (un testo sopra che cambia altezza): il dito arriverebbe sulla carta sbagliata
    let y0 = null; setInterval(() => { const m = document.querySelector('.tel-mano .mano-scorre, .tel-mano [data-play]'); const y = m ? Math.round(m.getBoundingClientRect().top) : null; if (y0 != null && y != null && Math.abs(y - y0) > 2) console.log('mano spostata', y0, '→', y, document.querySelector('.momento')?.textContent.trim().slice(0, 60), '| altezze', [...document.querySelectorAll('.tel > *, .tel-mano > *')].map((e) => `${(e.className.baseVal ?? e.className).split(' ')[0]}:${Math.round(e.getBoundingClientRect().height)}`).join(' ')); y0 = y; }, 30);
    addEventListener('DOMContentLoaded', () => new MutationObserver((ms) => { if (ms.some((m) => [...m.removedNodes].some((n) => n.querySelector?.('[data-act], [data-play]')))) console.log('disegno', Math.round(performance.now())); }).observe(document.body, { childList: true, subtree: true })); });
  // le mosse che il telefono manda al tavolo
  p.mandate = [];
  p.on('websocket', (ws) => ws.on('framesent', (f) => { try { const m = JSON.parse(f.payload); if (m.t === 'mossa') p.mandate.push(m.action); } catch { /* ping */ } }));
  await p.goto(`${srv.url}/#/t/${T.code}`);
  await p.waitForSelector('.tel-tavolo', { timeout: 10000 });
  await p.evaluate(() => {
    window.__aiuti = 0; window.__aiutoSu = [];
    new MutationObserver((ms) => { for (const m of ms) for (const nd of m.addedNodes) if (nd.classList?.contains('gesti-aiuto')){ window.__aiuti++; window.__aiutoSu.push(nd.querySelector('.gesti-copia')?.className || ''); } })
      .observe(document.body, { childList: true });
  });
  p.cdp = await ctx.newCDPSession(p);
  p.ctx = ctx;
  return p;
}

/** Il centro di un elemento nello schermo (la mano può scorrere). */
async function centro(p, sel, { scorri = true } = {}){
  const l = p.locator(sel).first();
  if (scorri) await l.scrollIntoViewIfNeeded().catch(() => {});
  const b = await l.boundingBox();
  if (!b) throw new Error(`manca ${sel}`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
/** Dove prendere un elemento a pagina ferma: dopo le animazioni della mano, con due misure uguali di fila, nel punto
 *  in cui si vede. Quando la carta pescata arriva, la mano del Burraco a 360 px cresce di una fila (sale di 70 px). */
async function centroFermo(p, sel){
  const l = p.locator(sel).first();
  await l.waitFor({ state: 'visible', timeout: 5000 });
  await l.scrollIntoViewIfNeeded().catch(() => {});
  await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
  await p.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect?.target?.closest?.('.tel-mano')), null, { timeout: 3000 }).catch(() => {});
  // la carta si prende dove si vede (alto()): il centro di una carta della mano fitta è sotto la carta dopo
  const dove = () => (sel.includes('data-play') ? alto(p, sel) : visibile(p, sel));
  let q = await dove();
  for (let i = 0; i < 10; i++){
    await sleep(60);
    const r = await dove();
    if (q && r && Math.abs(q.x - r.x) < 1 && Math.abs(q.y - r.y) < 1) break;
    q = r;
  }
  if (!q) throw new Error(`non si vede niente di ${sel}`);
  return q;
}
/** Dove lasciare: il centro del punto d'arrivo se lì si vede, se no il punto visibile più vicino al centro (un punto
 *  d'arrivo in una parte che scorre può essere tagliato). null se non se ne vede niente: il dito non saprebbe dove andare. */
async function visibile(p, sel){
  return p.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const qui = (x, y) => { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false; const e = document.elementFromPoint(x, y); return !!e && el.contains(e); };
    if (qui(cx, cy)) return { x: cx, y: cy };
    const punti = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++){ const x = r.left + r.width * (i + .5) / 9, y = r.top + r.height * (j + .5) / 9; if (qui(x, y)) punti.push({ x, y }); }
    punti.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    return punti[0] || null;
  }, sel);
}
/** Tocca un elemento dove si vede, come farebbe un dito: nella mano su due file (Scala 40, Burraco) una carta alzata
 *  della seconda fila copre il centro della carta che le sta sopra, e il tocco al centro arrivava alla carta alzata
 *  (la toglieva dalla scelta: rosso a 360 px, 05/12). punto: un punto preciso dell'elemento (la striscia del jolly). */
async function tocca(p, sel, punto){
  const l = p.locator(sel).first();
  await l.waitFor({ state: 'visible', timeout: 5000 });
  if (punto) return l.tap({ timeout: 5000, position: punto });
  await l.scrollIntoViewIfNeeded().catch(() => {});
  // dopo le animazioni della mano (una carta che si alza, carte che arrivano), così il punto non si sposta sotto il dito
  // due fotogrammi prima: la carta toccata un attimo fa riceve la classe e parte la sua transizione solo al disegno dopo
  // (senza, si misurava la mano ferma e il dito arrivava sulla carta che si stava alzando: rosso del 05/12)
  await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
  await p.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect?.target?.closest?.('.tel-mano')), null, { timeout: 3000 }).catch(() => {});
  // il punto deve restare lo stesso per due misure di fila (la pagina ferma), poi il dito
  // una carta si tocca in alto, dove c'è l'indice e dove non arriva la carta alzata della fila sotto (il tocco del
  // browser si aggancia all'elemento più vicino: al centro, a 2 px dalla carta alzata, andava a quella)
  const dove = (x) => (sel.includes('data-play') ? alto(p, sel) : visibile(p, sel));
  let q = await dove();
  for (let i = 0; i < 10; i++){
    await sleep(60);
    const r = await dove();
    if (q && r && Math.abs(q.x - r.x) < 1 && Math.abs(q.y - r.y) < 1) break;
    q = r;
  }
  if (!q) throw new Error(`non si vede niente di ${sel}`);
  const prima = await l.getAttribute('aria-pressed').catch(() => null);
  await p.touchscreen.tap(q.x, q.y);
  // una carta che si alza o si abbassa (aria-pressed): si aspetta di vederla cambiare prima del tocco dopo, come chi
  // guarda lo schermo (il disegno può arrivare dopo l'animazione delle carte nuove)
  if (prima != null) await p.waitForFunction(([s, v]) => { const e = document.querySelector(s); return !e || e.getAttribute('aria-pressed') !== v; }, [sel, prima], { timeout: 2000 }).catch(() => {});
}
/** Il punto da toccare di una carta: dove la carta si vede, come farebbe un dito. In alto (a un quarto dell'altezza:
 *  lì non arriva la carta alzata della fila sotto) e a metà del tratto che si vede: nella mano fitta (Burraco a 360 px)
 *  la carta dopo copre metà della carta, e il centro della carta era già sull'altra (rosso del 05/12: «voluta Q3#1,
 *  mandata Q5#1», sempre la carta seguente). Se in alto non se ne vede niente, come visibile(). */
async function alto(p, sel){
  const q = await p.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    for (const fy of [.25, .4, .6, .15]){
      const y = r.top + r.height * fy;
      if (y < 0 || y >= innerHeight) continue;
      let best = null, run = null;
      for (let x = Math.max(0, Math.ceil(r.left + 1)); x <= Math.min(innerWidth - 1, r.right - 1); x += 2){
        const e = document.elementFromPoint(x, y);
        if (e && el.contains(e)){ run = run ? { a: run.a, b: x } : { a: x, b: x }; if (!best || run.b - run.a > best.b - best.a) best = { ...run }; }
        else run = null;
      }
      if (best) return { x: (best.a + best.b) / 2, y };
    }
    return null;
  }, sel);
  return q || visibile(p, sel);
}
/** Un dito vero (CDP): posato, mossi i punti, alzato. */
async function dito(cdp, punti, pausa = 16){
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [punti[0]] });
  for (const q of punti.slice(1)){ if (pausa) await sleep(pausa); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] }); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const linea = (a, b, n) => Array.from({ length: n }, (_, i) => ({ x: a.x + (b.x - a.x) * (i + 1) / n, y: a.y + (b.y - a.y) * (i + 1) / n }));

/** Trascina la carta sul punto d'arrivo: prima un po' in su (dalla mano si parte verso l'alto), poi fin lì. lancio:
 *  invece di portarla, la lancia verso l'alto (vale il tavolo). Un'altra sorgente (passo.sorgente, data-trascina) si
 *  trascina in ogni direzione: parte già verso il punto d'arrivo. → il punto d'arrivo era acceso a metà gesto? */
async function trascina(p, passo, su, { lancio = false } = {}){
  // prima in vista il punto d'arrivo, poi la partenza (che nella mano che scorre può spostarlo): si misura dopo
  if (!lancio) await centro(p, `[data-drop="${su}"]`);
  const a = await centroFermo(p, partenzaDi(passo));
  if (process.env.DEBUG) console.error('  [prova] partenza', partenzaDi(passo), Math.round(a.x), Math.round(a.y), await p.evaluate(([x, y]) => `${Math.round(performance.now())} sotto: ${document.elementFromPoint(x, y)?.closest('[data-play]')?.dataset.play}`, [a.x, a.y]));
  if (lancio){
    await dito(p.cdp, [a, { x: a.x, y: a.y - 70 }, { x: a.x, y: a.y - 160 }, { x: a.x, y: a.y - 250 }], 0);
    return true;
  }
  // il punto d'arrivo deve vedersi con la partenza in vista (prima del 04/12 il banco del Mercante scorreva via con la
  // mano e la carta si lasciava sopra il tavolo, dove il banco non si vedeva)
  const b = await visibile(p, `[data-drop="${su}"]`);
  if (!b) throw new Error(`il punto d'arrivo ${su} non si vede con ${passo.carta ?? passo.sorgente} in vista`);
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const su1 = passo.sorgente != null ? { x: a.x + (b.x - a.x) * 24 / d, y: a.y + (b.y - a.y) * 24 / d } : { x: a.x, y: a.y - 24 };
  let acceso = false;
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
  for (const q of [su1, ...linea(su1, b, 10)]){
    await sleep(16);
    await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] });
  }
  // il dito si ferma sul punto d'arrivo prima di alzarsi, come quando si posa una carta. Se si alza ancora in corsa
  // (60 ms dopo l'ultimo movimento a ~2500 px/s) il tocco seguente non diventa un clic in Chromium: pointerdown e
  // pointerup sul pulsante, nessun click, anche 400 ms dopo; non è gesti.js (il clic non parte proprio), sembra
  // l'inerzia dello scorrimento che il tocco ferma (Mercante, 04/12: 8 corse su 8 rosse con 150 o 350 ms prima del
  // tocco; fermo 300 ms 3 su 3 verdi, fermo 150 ms 3 su 3 verdi; FERMO_DITO=60 rifà il caso). Il lancio è a parte.
  await sleep(Number(process.env.FERMO_DITO) || 150);
  acceso = await p.evaluate((k) => !!document.querySelector(`[data-drop="${k}"].acceso`), su);
  // la prima volta su ogni tipo di punto d'arrivo (tavolo, carta, mazzetto…), la foto a metà gesto con l'anello acceso
  const tipo = su.split(':')[0];
  if (!p.foto.has(tipo)){ p.foto.add(tipo); await p.screenshot({ path: `${OUT}gesti-${p.gioco}-sopra-${tipo}.png` }); }
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return acceso;
}

/** Aspetta che il tavolo stia fermo: nessuno stato nuovo per ms (al massimo 3 s). */
async function calmo(g, ms = 120){
  const t0 = Date.now();
  for (let n = -1; n !== g.n && Date.now() - t0 < 3000;){ n = g.n; await sleep(ms); }
}

/** Aspetta finché cond(stato di Anna) è vera. */
async function aspetta(g, cond, ms, cosa){
  const t0 = Date.now();
  while (!cond(g.st)){ if (Date.now() - t0 > ms) throw new Error(`non arriva: ${cosa}`); await sleep(15); }
}

async function partita(game, modo){
  const cfg = GIOCHI[game];
  const T = await tavolo(game, cfg);
  const p = await telefono(T);
  p.gioco = game; p.foto = new Set();
  const anna = T.gs[0];
  const rnd = caso(game.length * 31 + (modo === 'tocca' ? 1 : 2));
  const conti = { mosse: 0, lanci: 0, doppie: 0, dai: 0, spenti: 0, segnali: 0, furti: 0, prese: 0, gruppi: 0, pulsanti: 0, varianti: 0, parole: 0, tipi: {} };
  /** P: le parole del telefono in questo stato, al più cfg.parole. */
  const contaParole = async (dove) => {
    if (!cfg.parole) return;
    const w = await parole(p, T);
    conti.parole = Math.max(conti.parole, w.length);
    assert.ok(w.length <= cfg.parole, `${game} ${modo}, ${dove}: ${w.length} parole sul telefono (tetto ${cfg.parole}): ${w.join(' ')}`);
  };
  const gesto = cfg.gesto || ((a) => a.card != null);
  let aiutoVisto = false;
  const t0 = Date.now();
  try {
    while (anna.st.table.phase === 'partita'){
      if (Date.now() - t0 > 600000) throw new Error('partita troppo lunga');
      if (cfg.insieme){
        // gli altri muovono insieme ad Anna (il Mercante): un attimo per loro, poi fermi finché Anna non ha fatto la sua
        // mossa, così Anna sceglie sullo stato che il telefono mostra (un pulsante non cambia sotto il dito)
        T.pausa = false; await sleep(150);
        T.pausa = true; await calmo(anna);
        if (anna.st.table.phase !== 'partita') break;
      }
      const legal = anna.st.legal || [];
      const avanti = legal.find((a) => a.type === 'avanti');
      if (avanti){
        // «Dai le carte»: un pulsante che resta (non è una carta che si muove)
        const n0 = anna.n;
        await p.locator('[data-act="avanti"]').first().click({ timeout: 15000 });
        await aspetta(anna, (s) => !(s.legal || []).some((a) => a.type === 'avanti') || anna.n > n0 + 1, 10000, 'carte date');
        conti.dai++;
        continue;
      }
      const carte = legal.filter(gesto);
      // G3: le mosse che restano pulsanti («Sto», i gettoni), a caso insieme a quelle dei gesti
      const altre = cfg.pulsante ? legal.filter((a) => !gesto(a) && a.type !== 'avanti' && !cfg.evita?.(a)) : [];
      if (!carte.length && !altre.length){ await sleep(20); continue; }
      const piano = (m) => PIANI[game](m, rnd, carte, anna.st);
      const trascinabili = modo === 'trascina' ? carte.filter((m) => piano(m).trascina) : carte;
      // solo trascinando: se l'unica mossa dei gesti non si trascina (il Cucù con il mazzo finito: «tengo») si tocca
      const possibili = trascinabili.length || altre.length ? [...trascinabili, ...altre] : carte;
      // le mosse rare (rubare un mazzetto, il segnale) si preferiscono, perché si provino davvero
      // (nelle prese: una presa che ha una carta in comune con un'altra presa della stessa carta, dove si sceglie il gruppo)
      const condivisa = (a) => a.take?.length && carte.some((b) => b !== a && b.card === a.card && b.take?.some((c) => a.take.includes(c)));
      const rare = possibili.filter((a) => a.ruba != null || a.segnale || condivisa(a));
      const tra = rare.length && rnd() < 0.7 ? rare : possibili;
      const m = cfg.scegli?.(possibili, rnd, anna.st) || tra[Math.floor(rnd() * tra.length)];
      p.ultima = m;
      const prima = p.mandate.length;
      // la stessa mossa di un attimo fa: entro 450 ms il telefono la prende per un doppio tocco (main.js, doppione)
      if (prima && stessa(p.mandate[prima - 1], m)) await sleep(500);
      // G3: lo stato di Anna prima della mossa (la mossa non toglie per forza una carta dalla mano)
      const n0 = anna.n;
      try {
      if (cfg.altrui && gesto(m)) await p.locator('.tel [data-play="mie"][aria-pressed="false"]').click({ timeout: 500 }).catch(() => {});   // le mie figure stanno sotto «Le tue»
      if (!gesto(m)){
        // offrire per la figura di un altro (il Mercante, 22/12): si apre «Degli altri», si tocca la figura, poi il prezzo
        // con un'offerta da decidere «Compra» non sta sotto «Le tue»: si compra da «Degli altri»
        if (m.type === 'compra' && !await p.locator(cfg.pulsante(m)).count()) await p.locator(`.tel [data-play="${cfg.altrui}"]`).click({ timeout: 3000 }).catch(() => {});
        if (m.type === 'chiedi') for (const k of [cfg.altrui, m.card]) if (!await p.locator(cfg.pulsante(m)).count()) await p.locator(`.tel [data-play="${k}"]`).first().click({ timeout: cfg.insieme ? 3000 : 15000 });
        await p.locator(cfg.pulsante(m)).first().click({ timeout: cfg.insieme ? 3000 : 15000 });
        conti.pulsanti++;
      } else {
      const come = piano(m);
      const passi = modo === 'trascina' && come.trascina ? come.trascina : null;
      // il telefono deve mostrare il turno con quella carta giocabile (dopo i fotogrammi delle prese)
      const primo = passi ? passi[0] : come.tocca[0];
      // e la stessa mano che ha Anna: la mossa si sceglie sullo stato arrivato qui, il telefono può non averlo ancora
      // disegnato. La carta da giocare c'era già, la mano sembrava ferma, poi arrivava la carta pescata: nel Burraco a
      // 360 px la mano passa da una fila a due (sale di 70 px) e il dito prendeva la carta accanto (rosso del 05/12)
      const mano = cfg.stessaMano?.(anna.st);
      if (Array.isArray(mano)){
        await p.waitForFunction((h) => { const els = [...document.querySelectorAll('.tel-mano .carta[data-play]')].map((e) => e.dataset.play); return els.length === h.length && h.every((c) => els.includes(c)); }, mano, { timeout: 8000 });
      }
      await p.waitForSelector(m.card != null && !cfg.gesto ? `.tel-mano [data-play="${m.card}"].gioca` : passi ? partenzaDi(primo) : toccato(primo, m), { timeout: cfg.insieme ? 3000 : 15000 });
      // e ferma: niente copie in volo, niente carte della mano che arrivano dal mazzo (motion.js, M3)
      await p.waitForFunction(() => !document.querySelector('.gesti-volo') && !document.getAnimations().some((a) => a.playState === 'running' && a.effect?.target?.closest?.('.tel-mano')), null, { timeout: 5000 });
      // la prima volta, prima di trascinare, la mano disegnata mostra il gesto (una volta sola, 10 §1.5); nei giochi di G3
      // può essere già comparsa mentre Anna toccava un pulsante: si aspetta che sia comparsa e poi sparita
      if (passi && !aiutoVisto && cfg.aiuto !== false){
        await p.waitForFunction(() => window.__aiuti >= 1 && !document.querySelector('.gesti-aiuto'), null, { timeout: 8000 });
        aiutoVisto = true;
      }
      await contaParole(JSON.stringify(m));
      if (passi){
        for (let i = 0; i < passi.length; i++){
          // G3: dopo la carta lasciata, una scelta che resta un pulsante (il prezzo in gettoni del Mercante), subito
          if (passi[i].act != null){ await p.locator(`.tel [data-act="${passi[i].act}"]`).first().tap({ timeout: 5000 }); continue; }
          // G3: una carta alzata con un tocco (le carte di una calata), poi un'altra o il trascinamento
          if (passi[i].alza != null){
            await tocca(p, `.tel-mano [data-play="${passi[i].alza}"]`);
            await p.waitForSelector(`.tel-mano [data-play="${passi[i].alza}"].scelta`, { timeout: 3000 }).catch(async (e) => {
              if (process.env.DEBUG) console.log('  [alza]', passi[i].alza, JSON.stringify(m), await p.evaluate((k) => { const el = document.querySelector(`.tel-mano [data-play="${k}"]`); const r = el?.getBoundingClientRect(); const sotto = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { c: !!el, r: r && [r.left, r.top, r.width, r.height].map(Math.round), sotto: sotto?.closest('[data-play]')?.dataset.play, mano: [...document.querySelectorAll('.tel-mano [data-play]')].map((b) => b.dataset.play + (b.classList.contains('scelta') ? '*' : '')).join(' ') }; }, passi[i].alza));
              throw e;
            });
            await contaParole(`${JSON.stringify(m)}, alzata ${passi[i].alza}`);
            continue;
          }
          // Scala 40: le carte di un gioco si alzano con un tocco, poi se ne trascina una e partono tutte
          if (passi[i].su == null){ await tocca(p, `.tel-mano [data-play="${passi[i].carta}"]`); await sleep(120); continue; }
          // la carta lasciata prima (una scelta: la variante) torna in mano volando; finché vola il suo posto non si tocca
          await p.waitForFunction(() => !document.querySelector('.gesti-volo'), null, { timeout: 3000 });
          const lancia = passi.length === 1 && passi[0].su === 'tavolo' && rnd() < 0.3;
          const acceso = await trascina(p, passi[i], passi[i].su, { lancio: lancia });
          if (!acceso) conti.spenti++;
          if (lancia) conti.lanci++;
          if (i < passi.length - 1){ conti.doppie++; await p.waitForSelector(passi[i + 1].act != null ? `.tel [data-act="${passi[i + 1].act}"]` : `[data-drop="${passi[i + 1].su}"]`, { timeout: 3000 }); }
          if (passi[i].su?.startsWith('g:')) conti.gruppi++;
          if (/:\d+$/.test(passi[i].su) && (game === 'scala-40' || game === 'ramino')) conti.varianti++;
        }
      } else {
        for (const passo of come.tocca){
          // il tocco di prima ha già giocato: la mossa è partita
          if (p.mandate.length > prima) break;
          if (typeof passo === 'string' && passo.startsWith('g:')) conti.gruppi++;
          if (/:\d+$/.test(passo.drop ?? '') && (game === 'scala-40' || game === 'ramino')) conti.varianti++;
          if (process.env.DEBUG) console.error('  [prova] tocco', toccato(passo, m));
          await tocca(p, toccato(passo, m), passo.punto);
          await sleep(120);
          if (p.mandate.length === prima && passo.carta != null) await contaParole(`${JSON.stringify(m)}, toccata ${passo.carta}`);
        }
      }
      }
      if (m.card != null && !cfg.gesto){
        // la mossa è arrivata al tavolo ed è quella scelta: la carta non è più in mano ad Anna
        await aspetta(anna, (s) => !(s.view?.hand || []).includes(m.card) || s.table.phase !== 'partita', 8000, `${game} ${modo}: ${JSON.stringify(m)}`);
      }
      // Playwright dà la notizia del messaggio mandato un attimo dopo: si aspetta che arrivi
      for (let k = 0; k < 400 && p.mandate.length === prima; k++) await sleep(20);
      // G3: si aspetta lo stato che il tavolo manda dopo la mossa (n0 è contato prima di farla: la notizia del messaggio
      // mandato può arrivare dopo lo stato nuovo; gli altri, se muovono insieme ad Anna, sono fermi: T.pausa)
      if (cfg.gesto && p.mandate.length > prima) await aspetta(anna, () => anna.n > n0, 8000, `${game} ${modo}: ${JSON.stringify(m)}`);
      const nuove = p.mandate.slice(prima);
      assert.ok(nuove.length === 1 && stessa(nuove[0], m), `${game} ${modo}: voluta ${JSON.stringify(m)}, mandata ${JSON.stringify(nuove)}`);
      } catch (e){
        // dove il tavolo va avanti da solo (il Mercante estrae a tempo) la mossa scelta può sparire mentre il dito arriva:
        // il telefono non deve mandare niente al suo posto, e Anna ne sceglie un'altra
        if (cfg.insieme && p.mandate.length === prima && !(anna.st.legal || []).some((a) => stessa(a, m))){ conti.sfumate = (conti.sfumate || 0) + 1; continue; }
        throw e;
      }
      if (gesto(m)){ conti.mosse++; conti.tipi[m.type] = (conti.tipi[m.type] || 0) + 1; }
      if (cfg.altri) conti[m.type] = (conti[m.type] || 0) + 1;
      if (m.segnale) conti.segnali++;
      if (m.ruba != null) conti.furti++;
      if (m.take?.length) conti.prese++;
    }
    assert.equal(anna.st.table.phase, 'fine', `${game} ${modo}: la partita non è finita`);
    const aiuti = await p.evaluate(() => window.__aiuti);
    if (modo === 'trascina' && cfg.aiuto !== false) assert.equal(aiuti, 1, 'la mano disegnata una volta sola');
    else if (modo === 'trascina') assert.ok(aiuti <= 1, `la mano disegnata ${aiuti} volte`);
    // la mano disegnata parte anche da una sorgente che non è una carta della mano (il mazzo): la copia è quella
    if (modo === 'trascina' && cfg.aiutoSu){ const su = await p.evaluate(() => window.__aiutoSu[0]); assert.ok(su.split(' ').includes(cfg.aiutoSu), `la mano disegnata parte da «${su}», non da ${cfg.aiutoSu}`); }
    assert.equal(conti.spenti, 0, `${conti.spenti} punti d'arrivo spenti a metà gesto`);
    assert.deepEqual(p.errori, [], 'errori nella pagina');
    await p.waitForSelector('.tel-fine', { timeout: 10000 });
    await p.screenshot({ path: `${OUT}gesti-${game}-${modo}-fine.png` });
    console.log(`· ${game}, solo ${modo === 'trascina' ? 'trascinando' : 'toccando'}: ${conti.mosse} mosse${conti.lanci ? ` (${conti.lanci} ${conti.lanci === 1 ? 'lancio' : 'lanci'})` : ''}${conti.segnali ? ` (${conti.segnali} con il segnale)` : ''}${conti.furti ? ` (${conti.furti} ${conti.furti === 1 ? 'mazzetto rubato' : 'mazzetti rubati'})` : ''}${conti.prese ? ` (${conti.prese} prese)` : ''}${conti.doppie ? ` (${conti.doppie} in due lasciate)` : ''}${conti.gruppi ? ` (${conti.gruppi} ${conti.gruppi === 1 ? 'volta' : 'volte'} il gruppo)` : ''}${conti.dai ? `, ${conti.dai} volte «Dai le carte»` : ''}${conti.pulsanti ? `, ${conti.pulsanti} con i pulsanti` : ''}${conti.varianti ? `, ${conti.varianti} varianti` : ''}${cfg.tipi ? ` (${Object.entries(conti.tipi).map(([t, n]) => `${t} ${n}`).join(', ')})` : ''}${cfg.parole ? `, al più ${conti.parole} parole` : ''}${cfg.altri ? ` (${['pesca', 'prepara', 'togli', 'apri', 'cala', 'attacca', 'sostituisci', 'scarta'].filter((k) => conti[k]).map((k) => `${k} ${conti[k]}`).join(', ')})` : ''}, mano disegnata ${aiuti} ${aiuti === 1 ? 'volta' : 'volte'}, ${Math.round((Date.now() - t0) / 1000)} s`);
    return conti;
  } catch (e){
    fallite.push(`${game} ${modo}: ${e.message}`);
    console.error(`✗ ${game} ${modo}: ${e.message}`);
    // che cosa voleva fare e che cosa c'era nella pagina: la mossa, le carte scelte, i punti d'arrivo accesi
    const qui = await p.evaluate(() => ({ scelte: [...document.querySelectorAll('.tel-mano .scelta')].map((e) => e.dataset.play),
      accesi: [...document.querySelectorAll('[data-drop].acceso')].map((e) => e.dataset.drop), volo: !!document.querySelector('.gesti-volo') })).catch(() => null);
    console.error(`  mossa ${JSON.stringify(p.ultima)}; pagina ${JSON.stringify(qui)}; legal ${JSON.stringify((anna.st.legal || []).filter((a) => a.type === p.ultima?.type).slice(0, 6))}`);
    await p.screenshot({ path: `${OUT}gesti-${game}-${modo}-errore.png` }).catch(() => {});
  } finally {
    await p.ctx.close().catch(() => {});
    T.chiudi();
  }
}

try {
  for (const game of lista){
    // le due partite dello stesso gioco insieme (due tavoli, due telefoni)
    await Promise.all(MODI.map(async (modo) => {
      const { almeno = {}, volte = 1 } = GIOCHI[game];
      for (let v = 1; v <= volte; v++){
        const c = await partita(game, modo);
        if (!c) return;   // fallita: è già in fallite
        const mai = Object.keys(almeno).filter((k) => c[k] < almeno[k]);
        if (!mai.length) return;
        if (v === volte) fallite.push(`${game} ${modo}: in ${v} partite mai ${mai.join(', ')}`);
        else console.log(`  ${game} ${modo}: nessuna mossa «${mai.join(', ')}», si gioca un'altra partita`);
      }
    }));
  }
} finally {
  await browser.close();
  await srv.close();
}
if (fallite.length){ console.error(`${fallite.length} partite con problemi`); process.exit(1); }
console.log(`OK: gesti nei giochi (${lista.join(', ')})`);
