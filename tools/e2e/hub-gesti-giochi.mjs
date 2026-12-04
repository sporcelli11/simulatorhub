// Prova nel browser dei gesti sulle carte nei giochi veri (10 §3-§4, G2): per ogni gioco due partite intere sul
// telefono di Anna (posto 0, Pixel 7), una giocata **solo trascinando** (dito vero via CDP: la carta portata sul punto
// d'arrivo acceso, a volte lanciata verso l'alto) e una **solo toccando** (la carta, di nuovo la carta, il punto
// d'arrivo acceso; «Un tocco»). Gli altri posti sono collegamenti WebSocket finti che giocano a caso; Anna dà le carte
// tra una smazzata e l'altra (pulsante «Dai le carte», che resta: non è una carta che si muove). Il telefono sceglie
// la mossa a caso fra quelle di st.legal (letto con la stessa chiave del telefono) e la fa con il gesto.
// Controlla: ogni mossa passa al tavolo come la si è fatta (stessa mossa), durante il trascinamento il punto d'arrivo
// è acceso, la partita arriva alla fine, nessun errore nella pagina, la mano disegnata compare una volta sola.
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
};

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
  // gli altri giocano a caso appena tocca a loro
  const rnd = caso(7);
  for (const g of gs.slice(1)){
    g.dopo = () => {
      clearTimeout(g.timer);
      g.timer = setTimeout(() => {
        const l = (g.st?.table.phase === 'partita' && g.st.legal) || [];
        if (l.length) g.ws.send(JSON.stringify({ t: 'mossa', action: l[Math.floor(rnd() * l.length)] }));
      }, 30);
    };
    g.dopo();
  }
  return { code, gs, chiudi(){ for (const g of gs){ clearTimeout(g.timer); try { g.ws.close(); } catch { /* */ } } } };
}

async function telefono(T){
  // LARGO=360: lo stesso telefono più stretto (le schermate a metà gesto si guardano anche così)
  const largo = Number(process.env.LARGO) || 0;
  const ctx = await browser.newContext({ ...devices['Pixel 7'], ...(largo ? { viewport: { width: largo, height: Math.round(largo * 2) } } : {}) });
  await ctx.addInitScript(([k]) => { try { localStorage.setItem('tavolata.chiave', k); localStorage.setItem('tavolata.nome', 'Anna'); localStorage.setItem('tavolata.intro', '1'); } catch { /* */ } }, [T.gs[0].key]);
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', (e) => p.errori.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errori.push(m.text()); else if (process.env.DEBUG) console.log('  [pagina]', m.text()); });
  if (process.env.DEBUG) await ctx.addInitScript(() => { for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click']) addEventListener(t, (e) => console.log(t, Math.round(e.clientX), Math.round(e.clientY), e.target?.className?.baseVal ?? e.target?.className), true); });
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
async function centro(p, sel){
  const l = p.locator(sel).first();
  await l.scrollIntoViewIfNeeded().catch(() => {});
  const b = await l.boundingBox();
  if (!b) throw new Error(`manca ${sel}`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
/** Un dito vero (CDP): posato, mossi i punti, alzato. */
async function dito(cdp, punti, pausa = 16){
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [punti[0]] });
  for (const q of punti.slice(1)){ if (pausa) await sleep(pausa); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] }); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const linea = (a, b, n) => Array.from({ length: n }, (_, i) => ({ x: a.x + (b.x - a.x) * (i + 1) / n, y: a.y + (b.y - a.y) * (i + 1) / n }));

/** Trascina la carta sul punto d'arrivo: prima un po' in su (dalla mano si parte verso l'alto), poi fin lì. lancio:
 *  invece di portarla, la lancia verso l'alto (vale il tavolo). → il punto d'arrivo era acceso a metà gesto? */
async function trascina(p, carta, su, { lancio = false } = {}){
  const a = await centro(p, `.tel-mano [data-play="${carta}"]`);
  if (lancio){
    await dito(p.cdp, [a, { x: a.x, y: a.y - 70 }, { x: a.x, y: a.y - 160 }, { x: a.x, y: a.y - 250 }], 0);
    return true;
  }
  const b = await centro(p, `[data-drop="${su}"]`);
  const su1 = { x: a.x, y: a.y - 24 };
  let acceso = false;
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
  for (const q of [su1, ...linea(su1, b, 10)]){
    await sleep(16);
    await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] });
  }
  await sleep(60);
  acceso = await p.evaluate((k) => !!document.querySelector(`[data-drop="${k}"].acceso`), su);
  // la prima volta su ogni tipo di punto d'arrivo (tavolo, carta, mazzetto…), la foto a metà gesto con l'anello acceso
  const tipo = su.split(':')[0];
  if (!p.foto.has(tipo)){ p.foto.add(tipo); await p.screenshot({ path: `${OUT}gesti-${p.gioco}-sopra-${tipo}.png` }); }
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return acceso;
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
  const conti = { mosse: 0, lanci: 0, doppie: 0, dai: 0, spenti: 0, segnali: 0, furti: 0, prese: 0, gruppi: 0 };
  const t0 = Date.now();
  try {
    while (anna.st.table.phase === 'partita'){
      if (Date.now() - t0 > 600000) throw new Error('partita troppo lunga');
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
      const carte = legal.filter((a) => a.card != null);
      if (!carte.length){ await sleep(20); continue; }
      const piano = (m) => PIANI[game](m, rnd, carte);
      const possibili = modo === 'trascina' ? carte.filter((m) => piano(m).trascina) : carte;
      // le mosse rare (rubare un mazzetto, il segnale) si preferiscono, perché si provino davvero
      // (nelle prese: una presa che ha una carta in comune con un'altra presa della stessa carta, dove si sceglie il gruppo)
      const condivisa = (a) => a.take?.length && carte.some((b) => b !== a && b.card === a.card && b.take.some((c) => a.take.includes(c)));
      const rare = possibili.filter((a) => a.ruba != null || a.segnale || condivisa(a));
      const tra = rare.length && rnd() < 0.7 ? rare : possibili;
      const m = tra[Math.floor(rnd() * tra.length)];
      const come = piano(m);
      // il telefono deve mostrare il turno con quella carta giocabile (dopo i fotogrammi delle prese)
      await p.waitForSelector(`.tel-mano [data-play="${m.card}"].gioca`, { timeout: 15000 });
      // e ferma: niente copie in volo, niente carte della mano che arrivano dal mazzo (motion.js, M3)
      await p.waitForFunction(() => !document.querySelector('.gesti-volo') && !document.getAnimations().some((a) => a.playState === 'running' && a.effect?.target?.closest?.('.tel-mano')), null, { timeout: 5000 });
      // la prima volta, prima di trascinare, la mano disegnata mostra il gesto (una volta sola, 10 §1.5)
      if (modo === 'trascina' && !conti.mosse){
        await p.waitForSelector('.gesti-aiuto', { state: 'attached', timeout: 4000 });
        await p.waitForSelector('.gesti-aiuto', { state: 'detached', timeout: 4000 });
      }
      const prima = p.mandate.length;
      if (modo === 'trascina'){
        const passi = come.trascina;
        for (let i = 0; i < passi.length; i++){
          const lancia = passi.length === 1 && passi[0].su === 'tavolo' && rnd() < 0.3;
          const acceso = await trascina(p, passi[i].carta, passi[i].su, { lancio: lancia });
          if (!acceso) conti.spenti++;
          if (lancia) conti.lanci++;
          if (i < passi.length - 1){ conti.doppie++; await p.waitForSelector(`[data-drop="${passi[i + 1].su}"]`, { timeout: 3000 }); }
          if (passi[i].su.startsWith('g:')) conti.gruppi++;
        }
      } else {
        for (const passo of come.tocca){
          if (p.mandate.length > prima) break;   // il tocco di prima ha già giocato
          const sel = passo === m.card ? `.tel-mano [data-play="${m.card}"]` : `[data-drop="${passo}"].acceso`;
          if (passo.startsWith('g:')) conti.gruppi++;
          await p.locator(sel).first().tap({ timeout: 5000 });
          await sleep(120);
        }
      }
      // la mossa è arrivata al tavolo ed è quella scelta: la carta non è più in mano ad Anna
      await aspetta(anna, (s) => !(s.view?.hand || []).includes(m.card) || s.table.phase !== 'partita', 8000, `${game} ${modo}: ${JSON.stringify(m)}`);
      // Playwright dà la notizia del messaggio mandato un attimo dopo: si aspetta che arrivi
      for (let k = 0; k < 100 && p.mandate.length === prima; k++) await sleep(20);
      const nuove = p.mandate.slice(prima);
      assert.ok(nuove.length === 1 && stessa(nuove[0], m), `${game} ${modo}: voluta ${JSON.stringify(m)}, mandata ${JSON.stringify(nuove)}`);
      conti.mosse++;
      if (m.segnale) conti.segnali++;
      if (m.ruba != null) conti.furti++;
      if (m.take?.length) conti.prese++;
    }
    assert.equal(anna.st.table.phase, 'fine', `${game} ${modo}: la partita non è finita`);
    const aiuti = await p.evaluate(() => window.__aiuti);
    if (modo === 'trascina') assert.equal(aiuti, 1, 'la mano disegnata una volta sola');
    assert.equal(conti.spenti, 0, `${conti.spenti} punti d'arrivo spenti a metà gesto`);
    assert.deepEqual(p.errori, [], 'errori nella pagina');
    await p.waitForSelector('.tel-fine', { timeout: 10000 });
    await p.screenshot({ path: `${OUT}gesti-${game}-${modo}-fine.png` });
    console.log(`· ${game}, solo ${modo === 'trascina' ? 'trascinando' : 'toccando'}: ${conti.mosse} mosse${conti.lanci ? ` (${conti.lanci} ${conti.lanci === 1 ? 'lancio' : 'lanci'})` : ''}${conti.segnali ? ` (${conti.segnali} con il segnale)` : ''}${conti.furti ? ` (${conti.furti} ${conti.furti === 1 ? 'mazzetto rubato' : 'mazzetti rubati'})` : ''}${conti.prese ? ` (${conti.prese} prese)` : ''}${conti.doppie ? ` (${conti.doppie} in due lasciate)` : ''}${conti.gruppi ? ` (${conti.gruppi} ${conti.gruppi === 1 ? 'volta' : 'volte'} il gruppo)` : ''}${conti.dai ? `, ${conti.dai} volte «Dai le carte»` : ''}, mano disegnata ${aiuti} ${aiuti === 1 ? 'volta' : 'volte'}, ${Math.round((Date.now() - t0) / 1000)} s`);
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
