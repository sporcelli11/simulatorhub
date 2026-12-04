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
// possono essere su una carta, su un punto d'arrivo acceso o su un pulsante ({ carta }, { drop }, { act }).
// Uso: node tools/e2e/hub-gesti-giochi.mjs [giochi…] [--solo trascina|tocca]   (dopo `npx vite build`; DEBUG=1 stampa i
// tocchi che arrivano alla pagina; LARGO=360 usa un telefono largo 360 px invece di 412)
// Durata: qualche minuto (le prese restano in tavola un attimo, come nel gioco).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario'];
const OUT = new URL('./out/', import.meta.url).pathname;

// i giochi: posti e opzioni (partite brevi dove il gioco lo permette)
const GIOCHI = {
  briscola: { n: 2 },
  tressette: { n: 4, options: { punti: 21 } },
  // almeno: le mosse rare da provare (se in una partita non capitano se ne gioca un'altra, fino a volte)
  rubamazzo: { n: 3, almeno: { furti: 1 }, volte: 4 },
  // in tre la tavola è più piena: più spesso la carta in tavola sta in più prese e si sceglie il gruppo
  scopa: { n: 3, almeno: { gruppi: 1 }, volte: 3 },
  scopone: { n: 4 },
  // la mano disegnata (gesti.js) parte solo dalle carte della mano (data-play): qui la sorgente è il mazzo, quindi
  // non compare (richiesta a PL-A nel diario di PL-B): si controlla solo che non compaia più di una volta
  'sette-e-mezzo': { n: 3, gesto: (a) => a.type === 'carta', pulsante: (a) => `[data-act="${a.type === 'punta' ? `punta:${a.amount}` : a.type}"]`,
    evita: (a) => a.type === 'chiudi', aiuto: false },
  cucu: { n: 3, options: { vite: 3 }, gesto: (a) => ['tengo', 'scambio', 'mazzo'].includes(a.type) },
  // Anna è il mercante: più di metà delle volte fa andare avanti la partita (lotti, aste, estrazioni, premi); se no
  // sceglie a caso prima il tipo di mossa (vendere, ritirare, comprare, offrire) e poi la mossa
  'mercante-in-rete': { n: 3, options: { premi: 3 }, insieme: true, gesto: (a) => a.type === 'vendi' || a.type === 'togli',
    pulsante: (a) => `.tel [data-act="${a.type === 'lotto' ? `lotto:${a.n}` : a.type === 'offri' ? `offri:${a.amount}` : a.type === 'compra' ? `compra:${a.card}` : a.type}"]`,
    scegli: (l, rnd) => {
      const avanti = l.find((a) => ['lotto', 'aggiudica', 'ritira', 'estrai', 'scopri'].includes(a.type));
      if (avanti && rnd() < 0.6) return avanti;
      const tipi = [...new Set(l.map((a) => a.type))], t = tipi[Math.floor(rnd() * tipi.length)], di = l.filter((a) => a.type === t);
      return di[Math.floor(rnd() * di.length)];
    } },
  // Burraco: il tallone e gli scarti sulla mano; le carte alzate con un tocco ciascuna, poi una di loro portata sul «+»
  // (calata) o su un gioco (attacco); una carta sola sul monte degli scarti. Calate e attacchi si preferiscono (sono i
  // gesti con più carte). La mano disegnata parte solo dalle carte (data-play): la prima mossa è pescare, quindi può non
  // comparire. Le parole del telefono si contano in ogni stato in cui Anna muove (P, 09 §2.5: al più 12 in partita)
  burraco: { n: 2, options: { punti: 0 }, gesto: (a) => a.type !== 'avanti', aiuto: false, parole: 12, tipi: true,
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
      if (t && el && !el.closest('.carta, svg, script, style, .mr-fig, .pedina') && vis(el)) out.push(t);
    }
    return out.join(' ');
  });
  let t = ` ${testo} `;
  for (const nome of [...NOMI, T.code]) t = t.replace(new RegExp(`(^|[^\\p{L}])${nome}(?=[^\\p{L}]|$)`, 'gu'), '$1 ');
  return t.match(/\p{L}[\p{L}'’]*/gu) || [];
}

const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const fallite = [];

/** I giocatori finti (e Anna, per leggere le sue mosse con la stessa chiave del telefono). */
async function tavolo(game, { n, options = {} }){
  const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
  const gs = [];
  for (let i = 0; i < n; i++){
    const g = { i, key: `prova-gesti-${code}-${i}-chiave`, st: null, n: 0 };
    g.ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${code}/ws?role=p`, { origin: srv.url });
    await new Promise((ok, ko) => {
      g.ws.on('open', () => g.ws.send(JSON.stringify({ t: 'ciao', name: NOMI[i], key: g.key })));
      g.ws.on('error', ko);
      g.ws.on('message', (d) => { const s = String(d); if (s === 'pong') return; const m = JSON.parse(s); if (m.t === 'stato'){ g.st = m; g.n++; if (m.me) ok(); g.dopo?.(); } });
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
  const T = { code, gs, pausa: false, chiudi(){ for (const g of gs){ clearTimeout(g.timer); try { g.ws.close(); } catch { /* */ } } } };
  for (const g of gs.slice(1)){
    g.dopo = () => {
      clearTimeout(g.timer);
      g.timer = setTimeout(() => {
        if (T.pausa) return g.dopo();
        const tutte = (g.st?.table.phase === 'partita' && g.st.legal) || [];
        // niente «Chiudi la partita» (Sette e mezzo) se c'è altro da fare: la partita deve arrivare in fondo
        const l = tutte.some((a) => a.type !== 'chiudi') ? tutte.filter((a) => a.type !== 'chiudi') : tutte;
        if (l.length) g.ws.send(JSON.stringify({ t: 'mossa', action: l[Math.floor(rnd() * l.length)] }));
      }, 30);
    };
    g.dopo();
  }
  return T;
}

async function telefono(T){
  // LARGO=360: lo stesso telefono più stretto (le schermate a metà gesto si guardano anche così)
  const largo = Number(process.env.LARGO) || 0;
  const ctx = await browser.newContext({ ...devices['Pixel 7'], ...(largo ? { viewport: { width: largo, height: Math.round(largo * 2) } } : {}) });
  await ctx.addInitScript(([k]) => { try { localStorage.setItem('tavolata.chiave', k); localStorage.setItem('tavolata.nome', 'Anna'); localStorage.setItem('tavolata.intro', '1'); } catch { /* */ } }, [T.gs[0].key]);
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', (e) => p.errori.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errori.push(m.text()); else if (process.env.DEBUG) console.log('  [pagina]', m.text()); });
  if (process.env.DEBUG) await ctx.addInitScript(() => { for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'contextmenu']) addEventListener(t, (e) => console.log(t, Math.round(e.timeStamp), Math.round(e.clientX), Math.round(e.clientY), e.target?.className?.baseVal ?? e.target?.className, (({ dataset: d = {} } = {}) => d.play || d.act || d.drop || d.trascina || '')(e.target?.closest?.('[data-play], [data-act], [data-drop], [data-trascina]') || undefined), e.target?.isConnected ? '' : 'STACCATO'), true);
    addEventListener('DOMContentLoaded', () => new MutationObserver((ms) => { if (ms.some((m) => [...m.removedNodes].some((n) => n.querySelector?.('[data-act], [data-play]')))) console.log('disegno', Math.round(performance.now())); }).observe(document.body, { childList: true, subtree: true })); });
  // le mosse che il telefono manda al tavolo
  p.mandate = [];
  p.on('websocket', (ws) => ws.on('framesent', (f) => { try { const m = JSON.parse(f.payload); if (m.t === 'mossa') p.mandate.push(m.action); } catch { /* ping */ } }));
  await p.goto(`${srv.url}/#/t/${T.code}`);
  await p.waitForSelector('.tel-tavolo', { timeout: 10000 });
  await p.evaluate(() => {
    window.__aiuti = 0;
    new MutationObserver((ms) => { for (const m of ms) for (const nd of m.addedNodes) if (nd.classList?.contains('gesti-aiuto')) window.__aiuti++; })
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
  const a = await centro(p, partenzaDi(passo));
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
  const conti = { mosse: 0, lanci: 0, doppie: 0, dai: 0, spenti: 0, segnali: 0, furti: 0, prese: 0, gruppi: 0, pulsanti: 0, parole: 0, tipi: {} };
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
      const m = cfg.scegli?.(possibili, rnd) || tra[Math.floor(rnd() * tra.length)];
      const prima = p.mandate.length;
      // G3: lo stato di Anna prima della mossa (la mossa non toglie per forza una carta dalla mano)
      const n0 = anna.n;
      if (!gesto(m)){
        await p.locator(cfg.pulsante(m)).first().click({ timeout: 15000 });
        conti.pulsanti++;
      } else {
      const come = piano(m);
      const passi = modo === 'trascina' && come.trascina ? come.trascina : null;
      // il telefono deve mostrare il turno con quella carta giocabile (dopo i fotogrammi delle prese)
      const primo = passi ? passi[0] : come.tocca[0];
      await p.waitForSelector(m.card != null && !cfg.gesto ? `.tel-mano [data-play="${m.card}"].gioca` : passi ? partenzaDi(primo) : toccato(primo, m), { timeout: 15000 });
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
            await p.locator(`.tel-mano [data-play="${passi[i].alza}"]`).first().tap({ timeout: 5000 });
            await p.waitForSelector(`.tel-mano [data-play="${passi[i].alza}"].scelta`, { timeout: 3000 }).catch(async (e) => {
              if (process.env.DEBUG) console.log('  [alza]', passi[i].alza, JSON.stringify(m), await p.evaluate((k) => { const el = document.querySelector(`.tel-mano [data-play="${k}"]`); const r = el?.getBoundingClientRect(); const sotto = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { c: !!el, r: r && [r.left, r.top, r.width, r.height].map(Math.round), sotto: sotto?.closest('[data-play]')?.dataset.play, mano: [...document.querySelectorAll('.tel-mano [data-play]')].map((b) => b.dataset.play + (b.classList.contains('scelta') ? '*' : '')).join(' ') }; }, passi[i].alza));
              throw e;
            });
            await contaParole(`${JSON.stringify(m)}, alzata ${passi[i].alza}`);
            continue;
          }
          const lancia = passi.length === 1 && passi[0].su === 'tavolo' && rnd() < 0.3;
          const acceso = await trascina(p, passi[i], passi[i].su, { lancio: lancia });
          if (!acceso) conti.spenti++;
          if (lancia) conti.lanci++;
          if (i < passi.length - 1){ conti.doppie++; await p.waitForSelector(passi[i + 1].act != null ? `.tel [data-act="${passi[i + 1].act}"]` : `[data-drop="${passi[i + 1].su}"]`, { timeout: 3000 }); }
          if (passi[i].su?.startsWith('g:')) conti.gruppi++;
        }
      } else {
        for (const passo of come.tocca){
          if (p.mandate.length > prima) break;   // il tocco di prima ha già giocato
          if (typeof passo === 'string' && passo.startsWith('g:')) conti.gruppi++;
          await p.locator(toccato(passo, m)).first().tap({ timeout: 5000 });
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
      if (gesto(m)){ conti.mosse++; conti.tipi[m.type] = (conti.tipi[m.type] || 0) + 1; }
      if (m.segnale) conti.segnali++;
      if (m.ruba != null) conti.furti++;
      if (m.take?.length) conti.prese++;
    }
    assert.equal(anna.st.table.phase, 'fine', `${game} ${modo}: la partita non è finita`);
    const aiuti = await p.evaluate(() => window.__aiuti);
    if (modo === 'trascina' && cfg.aiuto !== false) assert.equal(aiuti, 1, 'la mano disegnata una volta sola');
    else if (modo === 'trascina') assert.ok(aiuti <= 1, `la mano disegnata ${aiuti} volte`);
    assert.equal(conti.spenti, 0, `${conti.spenti} punti d'arrivo spenti a metà gesto`);
    assert.deepEqual(p.errori, [], 'errori nella pagina');
    await p.waitForSelector('.tel-fine', { timeout: 10000 });
    await p.screenshot({ path: `${OUT}gesti-${game}-${modo}-fine.png` });
    console.log(`· ${game}, solo ${modo === 'trascina' ? 'trascinando' : 'toccando'}: ${conti.mosse} mosse${conti.lanci ? ` (${conti.lanci} ${conti.lanci === 1 ? 'lancio' : 'lanci'})` : ''}${conti.segnali ? ` (${conti.segnali} con il segnale)` : ''}${conti.furti ? ` (${conti.furti} ${conti.furti === 1 ? 'mazzetto rubato' : 'mazzetti rubati'})` : ''}${conti.prese ? ` (${conti.prese} prese)` : ''}${conti.doppie ? ` (${conti.doppie} in due lasciate)` : ''}${conti.gruppi ? ` (${conti.gruppi} ${conti.gruppi === 1 ? 'volta' : 'volte'} il gruppo)` : ''}${conti.dai ? `, ${conti.dai} volte «Dai le carte»` : ''}${conti.pulsanti ? `, ${conti.pulsanti} con i pulsanti` : ''}${cfg.tipi ? ` (${Object.entries(conti.tipi).map(([t, n]) => `${t} ${n}`).join(', ')})` : ''}${cfg.parole ? `, al più ${conti.parole} parole` : ''}, mano disegnata ${aiuti} ${aiuti === 1 ? 'volta' : 'volte'}, ${Math.round((Date.now() - t0) / 1000)} s`);
    return conti;
  } catch (e){
    fallite.push(`${game} ${modo}: ${e.message}`);
    console.error(`✗ ${game} ${modo}: ${e.message}`);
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
