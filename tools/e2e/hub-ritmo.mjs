// Prova nel browser di «Lo schermo non resta indietro» e «Ritmo calmo» (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md
// §6.1, voci 19 e 28). Server di sviluppo vero, telefoni e TV in Chromium, ognuno nel suo contesto.
//   1. Tombola con 8 telefoni e la TV: il banco tocca «Estrai», si misura quando il numero nuovo compare sulla TV e su
//      tutti gli 8 telefoni (Date.now() nelle pagine: stessa macchina, stesso orologio).
//   2. Briscola in 4, quattro telefoni e la TV: chi è di turno tocca una carta. La carta lascia la mano subito, nello
//      stesso clic (gesti.js, toccata: la copia in volo c'è e in mano resta solo il posto); parte verso il tavolo dopo il
//      secondo di «Annulla» (scelta D13: si controlla che duri un secondo); si misura da quando parte a quando compare
//      sulla TV.
//   2b. Scopa in 4 contro tre computer: fra il turno dato dal tavolo e il nastro «Tocca a te» c'è solo l'ultima presa.
//   3. Ritmo: il capotavola tocca «Calmo» nel foglio delle regole del salotto; l'altro telefono e la TV mostrano
//      «Ritmo calmo». Poi Briscola contro il computer, con «calmo» e con «normale»: sulla TV si misura quanto il
//      computer aspetta a rispondere e quanto resta in vista la presa completa; «calmo» deve dare circa il doppio.
// TETTI scritti dopo le misure su questa macchina (06/12/2026, vedi TETTO): larghi apposta, perché la prova non deve
// fallire su un computer lento o carico, ma una TV che aspetta una presa (≥ 1500 ms) o un tavolo bloccato li supera.
// Ogni tempo ha due tetti: il 95° percentile (rango più vicino, tools/e2e/lib/tempi.mjs) e il massimo. Le misure sono
// 20 (MISURE_PER_95): il 95° è la seconda peggiore, così un intoppo solo (una pausa del browser con 9 pagine aperte)
// deve stare sotto il massimo, e le altre 19 sotto il 95°. Con meno di 20 misure il 95° sarebbe il massimo.
// La prova 2b con la coda di prima (scene dallo schermo, nessuna presa accorciata) falliva 3 giri su 3.
// Uso: node tools/e2e/hub-ritmo.mjs   (dopo `npx vite build`). Schermate in tools/e2e/out/ritmo-*.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { statistiche, testo, sottoTetti, MISURE_PER_95 } from './lib/tempi.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(OUT, { recursive: true });

// Misure su questa macchina (06/12/2026, 5 giri da 20 misure), ms dal tocco alla comparsa, dal giro migliore al peggiore:
//   «Estrai» → TV: mediana 8-12, 95° 18-34, massimo 30-56 · → tutti gli 8 telefoni: mediana 14-25, 95° 19-37,
//   massimo 20-48 · carta toccata → TV: mediana 9-14, 95° 21-38, massimo 22-70.
// I tetti del 95° stanno a circa dieci volte il 95° peggiore (300 contro 34 e 38, 400 contro 37); quelli del massimo
// lasciano passare un intoppo solo e restano sotto i 1500 ms di una presa in vista.
const TETTO = {
  tombolaTv95: 300, tombolaTvMax: 800,           // «Estrai» → numero sulla TV (95° percentile, massimo)
  tombolaTel95: 400, tombolaTelMax: 1000,        // «Estrai» → numero su tutti gli 8 telefoni (il più lento dei telefoni)
  briscolaTv95: 300, briscolaTvMax: 800,         // carta partita dal telefono → carta sulla TV
  annulla95: 150, annullaMax: 400,               // quanto la carta resta ferma oltre il secondo di «Annulla»
};
/** Il secondo di «Annulla» dopo ogni carta giocata (scelta D13, ANNULLA_MS di apps/hub/src/main.js). */
const ANNULLA_MS = 1000;
// almeno MISURE_PER_95 misure per tempo, se no il 95° è il massimo; la Briscola in 4 ha 40 carte da giocare
const TOMBOLA_TELEFONI = 8, ESTRAZIONI = MISURE_PER_95, MOSSE_BRISCOLA = MISURE_PER_95;
const NAMES = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Gino', 'Ivana'];
const TEL = { width: 360, height: 640 }, TV = { width: 1920, height: 1080 };

const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const fails = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (label, cond, detail = '', { zitto = false } = {}) => {
  if (!cond){ fails.push(`${label}: ${detail}`); console.error(`✗ ${label}: ${detail}`); } else if (!zitto) console.log(`✓ ${label}${detail ? ` (${detail})` : ''}`);
};
const senzaErrori = (nome, pagine) => { const e = pagine.flatMap((p) => p.errori); check(`${nome}: nessun errore nelle pagine`, !e.length, e.join(' | ')); };

// ---------- giocatori in node (la stessa chiave dei telefoni nel browser) ----------
class Giocatore {
  constructor(code, i){ this.code = code; this.name = NAMES[i]; this.key = `prova-ritmo-${code}-${i}-chiave`; this.st = null; this.turni = []; }
  apri(){
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${this.code}/ws?role=p`, { origin: srv.url });
      this.ws.on('open', () => this.ws.send(JSON.stringify({ t: 'ciao', name: this.name, key: this.key })));
      this.ws.on('error', reject);
      this.ws.on('message', (d) => {
        const t = d.toString(); if (t === 'pong') return;
        const m = JSON.parse(t);
        if (m.t === 'stato'){
          // quando il tavolo dà il turno a questo giocatore (una mossa con una carta): l'ora in cui lo stato arriva
          const tocca = (m.legal || []).some((a) => a.card), prima = (this.st?.legal || []).some((a) => a.card);
          if (tocca && !prima) this.turni.push({ t: Date.now(), last: m.view?.last || null });
          this.st = m; if (m.me) resolve();
        }
      });
    });
  }
  send(m){ this.ws.send(JSON.stringify(m)); }
  chiudi(){ try { this.ws.close(); } catch { /* già chiuso */ } }
}
async function tavolo(n){
  const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
  const gs = [];
  for (let i = 0; i < n; i++){ const g = new Giocatore(code, i); await g.apri(); gs.push(g); }
  const tutti = async (f, ms = 8000) => { const t0 = Date.now(); while (!gs.every((g) => g.st && f(g.st))){ if (Date.now() - t0 > ms) throw new Error('il tavolo non risponde'); await sleep(10); } };
  return { code, gs, tutti };
}
async function inizia(T, game, options = {}, { computer = 0 } = {}){
  T.gs[0].send({ t: 'gioco', game, options });
  await T.tutti((s) => s.table.game === game);
  for (let k = 1; k <= computer; k++){ T.gs[0].send({ t: 'bot', level: 'normale' }); await T.tutti((s) => s.table.members.filter((m) => m.bot).length === k); }
  T.gs[0].send({ t: 'via' });
  await T.tutti((s) => s.table.phase === 'partita' && s.view);
}
/** Il telefono del giocatore g (stessa chiave) o, senza g, la TV. */
async function apri(code, g = null, { attesa = g ? '.tel-barra' : '.tv-tavolo' } = {}){
  const tv = !g;
  const ctx = await browser.newContext({ viewport: tv ? TV : TEL, deviceScaleFactor: tv ? 1 : 2, hasTouch: !tv });
  // «Annulla la carta» è acceso per le persone e spento sotto automazione (store.js, navigator.webdriver): qui si prova acceso
  await ctx.addInitScript(() => { try { localStorage.setItem('tavolata.annulla', 'si'); } catch { /* niente memoria */ } });
  if (g) await ctx.addInitScript(([k, nm]) => { localStorage.setItem('tavolata.chiave', k); localStorage.setItem('tavolata.nome', nm); localStorage.setItem('tavolata.intro', '1'); localStorage.setItem('tavolata.aiuto.trascina', '1'); }, [g.key, g.name]);
  // quando la mossa parte davvero verso il tavolo (Date.now() della pagina): la carta giocata aspetta il secondo di
  // «Annulla» sul telefono (scelta D13, main.js inviaMossa), e il ritmo si misura da lì
  if (g) await ctx.addInitScript(() => {
    window.__mosse = [];
    const manda = WebSocket.prototype.send;
    WebSocket.prototype.send = function (d){ try { const m = JSON.parse(d); if (m.t === 'mossa') window.__mosse.push({ t: Date.now(), card: m.action?.card ?? null }); } catch { /* ping */ } return manda.call(this, d); };
  });
  const p = await ctx.newPage();
  p.errori = [];
  p.on('pageerror', (e) => p.errori.push(e.message));
  await p.goto(`${srv.url}/#/${tv ? 'tv' : 't'}/${code}`);
  await p.waitForSelector(attesa, { timeout: 15000 });
  p.ctx = ctx;
  return p;
}

// ===== 1. Tombola, 8 telefoni e la TV =====
{
  console.log(`· Tombola: ${TOMBOLA_TELEFONI} telefoni e la TV, ${ESTRAZIONI} estrazioni`);
  const T = await tavolo(TOMBOLA_TELEFONI);
  await inizia(T, 'tombola', { cartelle: 1 });
  const tel = [];
  for (const g of T.gs) tel.push(await apri(T.code, g));
  const tv = await apri(T.code);
  for (const g of T.gs) g.chiudi();   // da qui giocano solo i telefoni nel browser
  const schermi = [tv, ...tel];
  for (const p of schermi){
    await p.evaluate(() => {
      window.__numeri = [];
      const leggi = () => document.querySelector('.tb-numero')?.textContent.trim();
      let ora = leggi();
      new MutationObserver(() => { const n = leggi(); if (n && n !== ora){ ora = n; window.__numeri.push({ n, t: Date.now() }); } })
        .observe(document.body, { subtree: true, childList: true, characterData: true });
    });
  }
  // il banco è il telefono con «Estrai»
  let banco = null;
  for (const p of tel) if (await p.locator('[data-act="estrai"]').count()) banco = p;
  check('Tombola: un telefono ha «Estrai»', !!banco);
  const aTv = [], aTel = [];
  for (let k = 0; banco && k < ESTRAZIONI; k++){
    await banco.waitForSelector('[data-act="estrai"]', { timeout: 5000 });
    const t0 = await banco.evaluate(() => { const b = document.querySelector('[data-act="estrai"]'); const t = Date.now(); b.click(); return t; });
    await Promise.all(schermi.map((p) => p.waitForFunction((k) => window.__numeri.length > k, k, { timeout: 10000 })));
    const visti = await Promise.all(schermi.map((p) => p.evaluate((k) => window.__numeri[k], k)));
    check(`Tombola: il numero ${k + 1} è lo stesso ovunque`, visti.every((v) => v.n === visti[0].n), visti.map((v) => v.n).join(' '), { zitto: true });
    aTv.push(visti[0].t - t0);
    aTel.push(Math.max(...visti.slice(1).map((v) => v.t)) - t0);
    await sleep(200);
  }
  const sTv = statistiche(aTv), sTel = statistiche(aTel);
  console.log(`  TV: ${testo(sTv)}`);
  console.log(`  8 telefoni (il più lento): ${testo(sTel)}`);
  check(`Tombola: «Estrai» → TV, 95° ≤ ${TETTO.tombolaTv95} ms e massimo ≤ ${TETTO.tombolaTvMax} ms`, sTv.n === ESTRAZIONI && sottoTetti(sTv, TETTO.tombolaTv95, TETTO.tombolaTvMax), testo(sTv));
  check(`Tombola: «Estrai» → tutti gli 8 telefoni, 95° ≤ ${TETTO.tombolaTel95} ms e massimo ≤ ${TETTO.tombolaTelMax} ms`, sTel.n === ESTRAZIONI && sottoTetti(sTel, TETTO.tombolaTel95, TETTO.tombolaTelMax), testo(sTel));
  await tv.screenshot({ path: `${OUT}ritmo-tombola-tv.png` });
  check('Tombola: ogni numero è lo stesso sulla TV e sugli 8 telefoni', aTv.length === ESTRAZIONI, `${aTv.length} estrazioni`);
  senzaErrori('Tombola', schermi);
  for (const p of schermi) await p.ctx.close();
}

// ===== 2. Briscola in 4: la carta toccata lascia subito la mano; quando arriva sulla TV =====
{
  console.log(`· Briscola in 4: ${MOSSE_BRISCOLA} carte toccate`);
  const T = await tavolo(4);
  await inizia(T, 'briscola');
  const tel = [];
  for (const g of T.gs) tel.push(await apri(T.code, g));
  const tv = await apri(T.code);
  for (const g of T.gs) g.chiudi();
  await tv.evaluate(() => {
    window.__carte = {};
    new MutationObserver(() => { for (const el of document.querySelectorAll('.bt-giocata [data-card]')){ const k = el.dataset.card; if (!(k in window.__carte)) window.__carte[k] = Date.now(); } })
      .observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  const aTv = [], annulla = [];
  let subito = 0;
  for (let m = 0; m < MOSSE_BRISCOLA; m++){
    // di turno: il telefono con il nastro «Tocca a te» (la sua coda è arrivata allo stato nuovo)
    let p = null;
    for (let tent = 0; !p && tent < 400; tent++){
      for (const q of tel) if (await q.locator('.tel-mano .momento.tocca').count() && await q.locator('.tel-mano [data-play]:not([aria-disabled="true"])').count()){ p = q; break; }
      if (!p) await sleep(25);
    }
    if (!p){ check('Briscola: qualcuno è di turno', false, `mossa ${m + 1}`); break; }
    const r = await p.evaluate(() => {
      const el = document.querySelector('.tel-mano [data-play]:not([aria-disabled="true"])');
      const k = el.dataset.play, t = Date.now();
      el.click();
      // nello stesso clic, prima di qualsiasi risposta del tavolo: la copia vola, in mano resta il posto
      const dopo = document.querySelector(`.tel-mano [data-play="${CSS.escape(k)}"]`);
      return { k, t, volo: !!document.querySelector('.gesti-volo'), posto: !!dopo && getComputedStyle(dopo).visibility === 'hidden' };
    });
    if (r.volo && r.posto) subito++;
    await tv.waitForFunction((k) => k in window.__carte, r.k, { timeout: 10000 });
    // la mossa parte alla fine del secondo di «Annulla»: dal tocco alla partenza il secondo, dalla partenza alla TV il ritmo
    const partita = await p.evaluate((k) => window.__mosse.find((x) => x.card === k)?.t ?? null, r.k);
    if (partita == null){ check('Briscola: la mossa parte verso il tavolo', false, `mossa ${m + 1}, carta ${r.k}`); break; }
    annulla.push(partita - r.t);
    aTv.push(await tv.evaluate((k) => window.__carte[k], r.k) - partita);
    // il telefono ha ricevuto la mossa: la carta non è più in mano e non c'è più niente in volo
    await p.waitForFunction((k) => !document.querySelector(`.tel-mano [data-play="${CSS.escape(k)}"]`) && !document.querySelector('.gesti-volo'), r.k, { timeout: 5000 });
  }
  check('Briscola: la carta toccata lascia la mano nello stesso clic (copia in volo, posto vuoto)', subito === aTv.length && aTv.length === MOSSE_BRISCOLA, `${subito} su ${aTv.length}`);
  const s = statistiche(aTv), sa = statistiche(annulla);
  console.log(`  carta partita → TV: ${testo(s)}`);
  console.log(`  carta toccata → partita (il secondo di «Annulla»): ${testo(sa)}, il più breve ${Math.min(...annulla)} ms`);
  check(`Briscola: carta partita → TV, 95° ≤ ${TETTO.briscolaTv95} ms e massimo ≤ ${TETTO.briscolaTvMax} ms`, s.n === MOSSE_BRISCOLA && sottoTetti(s, TETTO.briscolaTv95, TETTO.briscolaTvMax), testo(s));
  // «Annulla» resta un secondo intero (mai meno: il timer non parte prima) e la carta non resta ferma molto di più
  check(`Briscola: «Annulla» resta ${ANNULLA_MS} ms, poi la carta parte (95° ≤ ${ANNULLA_MS + TETTO.annulla95} ms, massimo ≤ ${ANNULLA_MS + TETTO.annullaMax} ms)`,
    sa.n === MOSSE_BRISCOLA && Math.min(...annulla) >= ANNULLA_MS - 2 && sottoTetti(sa, ANNULLA_MS + TETTO.annulla95, ANNULLA_MS + TETTO.annullaMax), `${testo(sa)}, il più breve ${Math.min(...annulla)} ms`);
  senzaErrori('Briscola', [tv, ...tel]);
  for (const p of [tv, ...tel]) await p.ctx.close();
}

// ===== 2b. Scopa in 4 contro tre computer: prese in fila, «Tocca a te» non resta indietro =====
// Il computer gioca ogni 1100 ms, la presa resta in vista 1500 ms (2200 con la scopa): con la coda di prima ogni presa
// in fila spostava più avanti la tua mossa (+400 ms a presa), e una presa calcolata dalla scena di quella prima poteva
// sparire. Adesso la presa in mezzo si accorcia appena ne arriva un'altra: fra il turno dato dal tavolo e il nastro
// «Tocca a te» sul telefono c'è proprio la presa dell'ultimo computer, intera (1500 ms, 2200 con la scopa), più il
// disegno; se l'ultimo computer non ha preso, al più quello che resta della presa di prima (al più 2200 − 1100 ms).
// Misure su questa macchina (11 giri): scarto dalla presa attesa 12-39 ms. Margine: SCARTO_TURNO, meno dei 400 ms che una
// presa in più in fila aggiungeva con la coda di prima (con quella coda, 3 giri: scarti di 430-1948 ms, prova rossa).
const SCARTO_TURNO = 350;
{
  console.log('· Scopa in 4 contro tre computer: dal turno al nastro «Tocca a te»');
  const T = await tavolo(1);
  await inizia(T, 'scopa', {}, { computer: 3 });
  const anna = await apri(T.code, T.gs[0]);
  const tv = await apri(T.code);
  await anna.evaluate(() => {
    window.__nastro = [];
    let c = !!document.querySelector('.tel-mano .momento.tocca');
    new MutationObserver(() => { const ora = !!document.querySelector('.tel-mano .momento.tocca'); if (ora && !c) window.__nastro.push(Date.now()); c = ora; })
      .observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  const primi = T.gs[0].turni.length;   // il turno già dato prima che la pagina guardasse (se Anna comincia)
  let mosse = 0;
  for (; mosse < 8; mosse++){
    try { await anna.waitForSelector('.tel-mano .momento.tocca', { timeout: 20000 }); } catch { break; }
    await sleep(150);
    // un tocco gioca la carta se ha una mossa sola; altrimenti la alza e si tocca la presa accesa
    await anna.evaluate(() => document.querySelector('.tel-mano [data-play]:not([aria-disabled="true"])')?.click());
    await sleep(80);
    if (await anna.locator('[data-drop].acceso').count()) await anna.locator('[data-drop].acceso').first().click();
    await anna.waitForFunction(() => !document.querySelector('.tel-mano .momento.tocca'), null, { timeout: 5000 }).catch(() => {});
  }
  await sleep(500);
  // ogni turno (tranne il primo: la distribuzione) con il primo nastro che compare dopo, prima del turno seguente
  const turni = T.gs[0].turni, nastri = await anna.evaluate(() => window.__nastro);
  const misure = [];
  for (let i = Math.max(1, primi); i < turni.length; i++){
    const n = nastri.find((x) => x >= turni[i].t - 50 && (i + 1 >= turni.length || x < turni[i + 1].t));
    if (n == null) continue;
    const presa = turni[i].last?.take?.length ? (turni[i].last.sweep ? 2200 : 1500) : 0;
    misure.push({ ritardo: n - turni[i].t, presa });
  }
  const s = statistiche(misure.map((m) => m.ritardo));
  console.log(`  dal turno al nastro: ${testo(s)}; ${misure.map((m) => `${m.ritardo}${m.presa ? ` (presa ${m.presa})` : ''}`).join(', ')}`);
  check('Scopa: Anna ha giocato e il tavolo le ha ridato il turno', mosse >= 6 && misure.length >= 5, `${mosse} mosse, ${misure.length} misure`);
  const fuori = misure.filter((m) => (m.presa ? Math.abs(m.ritardo - m.presa) > SCARTO_TURNO : m.ritardo > 2200 - 1100 + SCARTO_TURNO));
  check(`Scopa: dal turno al nastro «Tocca a te» c'è l'ultima presa intera, non le prese in fila (scarto ≤ ${SCARTO_TURNO} ms)`, !fuori.length,
    fuori.map((m) => `${m.ritardo} ms con presa ${m.presa}`).join(', '));
  T.gs[0].chiudi();
  senzaErrori('Scopa', [anna, tv]);
  for (const p of [anna, tv]) await p.ctx.close();
}

// ===== 3. Ritmo: la scelta nel salotto, l'etichetta per tutti, il doppio delle attese =====
/** Briscola di Anna (telefono nel browser) contro il computer, guardata dalla TV: ms che il computer aspetta dopo la
 *  carta di Anna e ms che la presa completa resta sulla TV. ritmo: 'calmo' lo sceglie dal foglio delle regole. */
async function controComputer(ritmo){
  const T = await tavolo(2);
  T.gs[0].send({ t: 'gioco', game: 'briscola' });
  await T.tutti((s) => s.table.game === 'briscola');
  const anna = await apri(T.code, T.gs[0], { attesa: '.salotto' });
  const tv = await apri(T.code, null, { attesa: '.tv-salotto, .tv-seduti' });
  if (ritmo === 'calmo'){
    const bruno = await apri(T.code, T.gs[1], { attesa: '.salotto' });
    await anna.click('[data-act="regole-tavolo"]');
    await anna.waitForSelector('[data-act="ritmo"][data-val="calmo"]');
    await anna.click('[data-act="ritmo"][data-val="calmo"]');
    await anna.waitForSelector('[data-act="ritmo"][data-val="calmo"][aria-checked="true"]', { timeout: 5000 });
    await bruno.waitForSelector('.dato-ritmo', { timeout: 5000 });
    await tv.waitForSelector('.dato-ritmo', { timeout: 5000 });
    check('Ritmo: il capotavola sceglie «Calmo» nel foglio delle regole; Bruno e la TV vedono «Ritmo calmo»', true);
    const fs = await tv.locator('.dato-ritmo').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    check('Ritmo: sulla TV il dato è grande almeno 28 px', fs >= 28, `${fs} px`);
    // un dato (14 §2, un'impostazione del tavolo come il mazzo), non un'etichetta di stato: il verde «ok» non c'è
    for (const [chi, p] of [['Bruno', bruno], ['TV', tv]]){
      const d = await p.locator('.dato-ritmo').evaluate((el) => ({ testo: el.innerText.trim(), stato: !!el.closest('.stato-etichetta') || el.matches('.stato-etichetta'), una: document.querySelectorAll('.dato-ritmo').length }));
      check(`Ritmo: ${chi} vede «Ritmo calmo» una volta, come dato e non come etichetta di stato`, d.testo === 'Ritmo calmo' && !d.stato && d.una === 1, JSON.stringify(d));
    }
    await bruno.screenshot({ path: `${OUT}ritmo-calmo-telefono.png` });
    await tv.screenshot({ path: `${OUT}ritmo-calmo-tv.png` });
    await anna.keyboard.press('Escape');
    senzaErrori('Ritmo (Bruno)', [bruno]);
    await bruno.ctx.close();
  }
  T.gs[1].send({ t: 'esci' });
  await sleep(200);
  await inizia({ ...T, gs: [T.gs[0]], tutti: async (f, ms = 8000) => { const t0 = Date.now(); while (!(T.gs[0].st && f(T.gs[0].st))){ if (Date.now() - t0 > ms) throw new Error('il tavolo non risponde'); await sleep(10); } } }, 'briscola', {}, { computer: 1 });
  for (const g of T.gs) g.chiudi();
  await anna.waitForSelector('.tel-mano', { timeout: 10000 });
  await tv.waitForSelector('.tv-tavolo', { timeout: 10000 });
  await tv.evaluate(() => {
    window.__giri = [];
    let ora = '';
    new MutationObserver(() => {
      const c = [...document.querySelectorAll('.bt-giocata [data-card]')].map((el) => el.dataset.card).join(',');
      if (c !== ora){ ora = c; window.__giri.push({ c, t: Date.now() }); }
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  const mie = new Set();
  for (let m = 0; m < 6; m++){
    await anna.waitForSelector('.tel-mano .momento.tocca', { timeout: 15000 });
    const k = await anna.evaluate(() => { const el = document.querySelector('.tel-mano [data-play]:not([aria-disabled="true"])'); el.click(); return el.dataset.play; });
    mie.add(k);
    await anna.waitForFunction((k) => !document.querySelector(`.tel-mano [data-play="${CSS.escape(k)}"]`), k, { timeout: 15000 });
  }
  await sleep(ritmo === 'calmo' ? 7000 : 3500);   // l'ultima presa finisce di mostrarsi
  const giri = await tv.evaluate(() => window.__giri);
  // risposta del computer: da «c'è solo la carta di Anna» a «ci sono tutte e due»; presa in vista: da «tutte e due» a vuoto
  const risposta = [], presa = [];
  for (let i = 1; i < giri.length; i++){
    const a = giri[i - 1].c.split(',').filter(Boolean), b = giri[i].c.split(',').filter(Boolean);
    if (a.length === 1 && b.length === 2 && mie.has(a[0])) risposta.push(giri[i].t - giri[i - 1].t);
    if (a.length === 2 && b.length === 0) presa.push(giri[i].t - giri[i - 1].t);
  }
  senzaErrori(`Ritmo ${ritmo}`, [anna, tv]);
  for (const p of [anna, tv]) await p.ctx.close();
  return { risposta: statistiche(risposta), presa: statistiche(presa) };
}
{
  console.log('· Ritmo «calmo» contro il computer, poi «normale»');
  const calmo = await controComputer('calmo');
  const normale = await controComputer('normale');
  console.log(`  il computer risponde: normale ${testo(normale.risposta)}; calmo ${testo(calmo.risposta)}`);
  console.log(`  la presa resta in vista: normale ${testo(normale.presa)}; calmo ${testo(calmo.presa)}`);
  const r = calmo.risposta.mediana / normale.risposta.mediana, q = calmo.presa.mediana / normale.presa.mediana;
  check('Ritmo: misure abbastanza', calmo.risposta.n && normale.risposta.n && calmo.presa.n && normale.presa.n, JSON.stringify({ calmo, normale }));
  check('Ritmo: con «calmo» il computer aspetta circa il doppio (1,7-2,3 volte)', r >= 1.7 && r <= 2.3, `${r.toFixed(2)} volte`);
  check('Ritmo: con «calmo» la presa completa resta in vista circa il doppio (1,7-2,3 volte)', q >= 1.7 && q <= 2.3, `${q.toFixed(2)} volte`);
}

await browser.close();
await srv.close?.();
if (fails.length){ for (const f of fails) console.log(`✗ ${f}`); process.exit(1); }
console.log('OK: lo schermo non resta indietro, ritmo calmo');
process.exit(0);
