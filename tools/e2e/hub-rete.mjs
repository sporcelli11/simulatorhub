// Prova nel browser (L1) della voce 1 del backlog (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1): il
// tavolo non sparisce dopo un buco di rete. Una TV e due telefoni giocano una briscola; a metà partita il telefono di
// Anna e la TV restano senza rete per 10 s (context.setOffline). Due casi diversi: la TV perde il Wi-Fi (il browser
// manda «offline» e «online»); il telefono di Anna entra in una galleria (nessun evento: il sistema chiude il
// collegamento, e la rete torna senza avvisare). La barra «Sei senza rete» compare, «Tavolo non trovato» mai; Bruno
// intanto gioca. Torna la rete: telefono e TV riprendono lo stesso posto e la partita va avanti fino alla fine. Poi lo
// schermo acceso (navigator.wakeLock finto, che registra le richieste); la TV che si ricollega prende il posto del suo
// collegamento di prima; la quinta TV legge «Hai già collegato 4 TV. Scollegane una per collegarne un’altra.» (mai «Sei senza rete») ed entra quando
// una TV si spegne; un codice che non esiste: lì sì, «Tavolo non trovato», sul telefono e sulla TV.
// Telefono sempre collegato (idee da Super Shot, 01-voce-degli-utenti.md §6.1): la strada del telefono di Bruno muore
// senza avvisare (routeWebSocket: il socket resta aperto e nessun messaggio passa) e il battito se ne accorge entro
// 12 s; la strada torna e Bruno è di nuovo al suo posto. pagehide chiude il collegamento di Anna e il tavolo lo vede
// subito; pageshow dalla cache la rimette al posto. Il blocco dello schermo tolto a pagina visibile torna da solo, e
// con un tocco.
// Uso: npx vite build && node tools/e2e/hub-rete.mjs (screenshot in tools/e2e/out/rete-*.png).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { copertiDaCarte } from './lib/misure.mjs';
import { stateFor } from '../../services/table/src/table.js';
import { RIPRESA } from '../../apps/hub/src/net.js';
import { GAMES } from '../../games/index.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(playwright);
const errors = [];
const BARRA = 'Non c’è connessione. Ci ricollegheremo appena torna.';
const SENZA_RETE_MS = 10000;

// navigator.wakeLock finto: registra le richieste; la pagina «nascosta» si comanda con window.__nascosta
const sveglia = () => {
  window.__sveglia = [];
  const blocchi = [];
  Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get(){ return window.__nascosta ? 'hidden' : 'visible'; } });
  Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get(){ return !!window.__nascosta; } });
  Object.defineProperty(Navigator.prototype, 'wakeLock', { configurable: true, get(){ return {
    request: async (tipo) => {
      if (window.__nascosta) throw new DOMException('pagina nascosta', 'NotAllowedError');
      if (window.__rifiuta) throw new DOMException('risparmio energetico', 'NotAllowedError');
      window.__sveglia.push(tipo);
      const b = new EventTarget(); b.released = false; b.type = tipo;
      b.release = async () => { if (b.released) return; b.released = true; b.dispatchEvent(new Event('release')); };
      blocchi.push(b); return b;
    } }; } });
  // come il browser vero: la pagina che si nasconde perde il blocco
  window.__nascondi = async (si) => {
    window.__nascosta = si;
    if (si) for (const b of blocchi) await b.release();
    document.dispatchEvent(new Event('visibilitychange'));
  };
  window.__blocchiAttivi = () => blocchi.filter((b) => !b.released).length;
  // il browser toglie il blocco a pagina visibile (risparmio energetico)
  window.__togliBlocco = async () => { for (const b of blocchi) await b.release(); };
};
/** La strada di un telefono, con routeWebSocket di Playwright: tutto passa finché non «muore». Da morta nessun
 *  messaggio passa, in nessuna delle due direzioni, e il socket resta aperto (dal Wi-Fi ai dati, una galleria senza
 *  eventi): il telefono se ne accorge solo dal battito di net.js. I tentativi nuovi restano appesi e le GET al tavolo
 *  falliscono, finché la strada non torna. */
async function strada(ctx){
  let morta = false, apri = () => {}, aperta = Promise.resolve(), alPong = null;
  const codice = (c) => (c === 1000 || (c >= 3000 && c <= 4999) ? { code: c } : {});
  await ctx.routeWebSocket((u) => /\/api\/tavoli\/[A-Z]{5}\/ws$/.test(u.pathname), async (ws) => {
    let server = null, chiusa = false;
    ws.onClose((c) => { chiusa = true; server?.close(codice(c)); });
    await aperta;                              // da morta il tentativo resta appeso
    if (chiusa) return;                        // net.js l'ha già lasciato (10 s)
    server = ws.connectToServer();
    ws.onMessage((m) => { if (!morta) server.send(m); });
    server.onMessage((m) => { if (morta) return; ws.send(m); if (m === 'pong') alPong?.(); });
  });
  await ctx.route((u) => /^\/api\/tavoli\/[A-Z]{5}$/.test(u.pathname), (r) => (morta ? r.abort('internetdisconnected') : r.continue()));
  return {
    /** Muore appena il telefono ha ricevuto la risposta a un battito: il caso peggiore, il prossimo battito è lontano. */
    async muoriDopoBattito(){
      await new Promise((ok) => { alPong = ok; }); alPong = null;
      morta = true; aperta = new Promise((ok) => { apri = ok; });
    },
    torna(){ morta = false; apri(); },
  };
}
// la galleria: con window.__galleria il browser non manda «offline» né «online» alla pagina (il telefono crede di
// avere ancora la rete). Nota: con setOffline Chromium tiene fermi i WebSocket già aperti (i messaggi arrivano dopo,
// come in una galleria) e un close() dalla pagina resta in sospeso; una chiusura dal server arriva subito (1006).
const galleria = () => {
  for (const ev of ['offline', 'online']) window.addEventListener(ev, (e) => { if (window.__galleria) e.stopImmediatePropagation(); });
  // i titoli delle pagine d'attesa mostrati, anche per un attimo («Partita in corso» a chi è seduto sarebbe un errore)
  window.__titoli = []; window.__barre = [];   // e le barre del collegamento mostrate
  new MutationObserver(() => {
    const h = document.querySelector('.pagina-attesa h1')?.textContent.trim(); if (h && window.__titoli.at(-1) !== h) window.__titoli.push(h);
    const b = document.querySelector('.avviso-rete')?.textContent.trim(); if (b && window.__barre.at(-1) !== b) window.__barre.push(b);
  }).observe(document, { childList: true, subtree: true, characterData: true });
};
/** La rete di un contesto, da spegnere e riaccendere. In Chromium basta setOffline. In WebKit (WEBKIT, lib/motori.mjs)
 *  setOffline ferma le pagine e le GET ma non i WebSocket: il telefono «senza rete» si ricollegava al tavolo in un
 *  attimo (visto il 13/12/2026). Lì, finché la rete manca, i collegamenti nuovi al tavolo si chiudono appena aperti
 *  (routeWebSocket), come succede su un telefono vero senza rete. Da chiamare prima di aprire la pagina. */
async function rete(ctx){
  if (ctx.browser()?.browserType().name() !== 'webkit') return { spegni: () => ctx.setOffline(true), accendi: () => ctx.setOffline(false) };
  let spenta = false;
  await ctx.routeWebSocket((u) => /\/api\/tavoli\/[A-Z]{5}\/ws$/.test(u.pathname), (ws) => { if (spenta) ws.close({ code: 4000, reason: 'senza rete' }); else ws.connectToServer(); });
  return { spegni: async () => { spenta = true; await ctx.setOffline(true); }, accendi: async () => { spenta = false; await ctx.setOffline(false); } };
}
const page = async (opts, label, prepara) => {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(sveglia);
  await ctx.addInitScript(galleria);
  await prepara?.(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); });
  return p;
};
const shot = async (p, name) => { await p.waitForTimeout(450); return p.screenshot({ path: `${OUT}rete-${name}.png` }); };
const step = (s) => console.log('·', s);
async function giocaCarta(p){
  // briscola al meglio di 3 (scelta di base): fra le smazzate chi dà le carte tocca «Dai le carte»
  const avanti = p.locator('[data-act="avanti"]');
  if (await avanti.count()){ await avanti.first().click({ timeout: 1000 }).catch(() => {}); return true; }
  const card = p.locator('.tel-mano [data-play]:not([aria-disabled="true"]):not([disabled])').first();
  if (!await card.count()) return false;
  const id = await card.getAttribute('data-play');
  await card.click({ timeout: 1000 }).catch(() => {});
  await p.waitForTimeout(80);
  const scelta = p.locator(`[data-play="${id}"].scelta`);
  if (await scelta.count()) await scelta.click({ timeout: 1000 }).catch(() => {});
  return true;
}
const barra = (p) => p.evaluate(() => document.querySelector('.avviso-rete')?.textContent.trim() || '');
const nonTrovato = (p) => p.evaluate(() => /Tavolo non trovato/.test(document.body.textContent));
const hash = (p) => new URL(p.url()).hash;
try {
  const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'tv');
  let reteAnna = null;
  const anna = await page({ ...devices['Pixel 7'] }, 'anna', async (ctx) => { reteAnna = await rete(ctx); });
  let stradaBruno = null;
  // senza service worker: in WebKit (WEBKIT, lib/motori.mjs) le GET di una pagina che il service worker controlla
  // sfuggono a ctx.route, e la GET al tavolo della strada morta arrivava al tavolo (visto il 13/12/2026)
  const bruno = await page({ ...devices['Pixel 7'], serviceWorkers: 'block' }, 'bruno', async (ctx) => { stradaBruno = await strada(ctx); });

  step('Anna apre una briscola, la TV si collega, Bruno entra con il codice');
  await anna.goto(`${srv.url}/#/gioca`); await anna.click('[data-apri="briscola"]'); await anna.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await anna.fill('input[name="name"]', 'Anna'); await anna.click('[data-form="nome"] button[type="submit"]');
  await anna.waitForSelector('.salotto [data-act="dove"]');
  const code = hash(anna).match(/^#\/t\/([A-Z]{5})$/)[1];
  await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-codice');
  await bruno.goto(`${srv.url}/#/t/${code}`);
  await bruno.fill('input[name="name"]', 'Bruno'); await bruno.click('[data-form="nome"] button[type="submit"]');
  await tv.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 2);

  step('schermo acceso: la TV sì, il telefono nel salotto no');
  assert.ok((await tv.evaluate(() => window.__sveglia)).includes('screen'), 'la TV chiede lo schermo acceso');
  assert.deepEqual(await anna.evaluate(() => window.__sveglia), [], 'nel salotto il telefono si spegne come sempre');

  step('la TV nel salotto perde la rete per un attimo: la barra compare dentro i margini sicuri e il salotto non si sposta');
  const box = (p, sel) => p.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }, sel);
  const codicePrima = await box(tv, '.tv-codice');
  await tv.context().setOffline(true);
  await tv.waitForFunction((t) => document.querySelector('.avviso-rete')?.textContent.includes(t), BARRA, { timeout: 5000 });
  const b = await box(tv, '.avviso-rete');
  assert.ok(b.y >= 1080 * 0.025 && b.x >= 1920 * 0.025 && b.x + b.w <= 1920 * 0.975, `barra dentro i margini sicuri della TV: ${JSON.stringify(b)}`);
  assert.deepEqual(await box(tv, '.tv-codice'), codicePrima, 'il codice resta dov’era');
  await shot(tv, 'tv-salotto-senza-rete');
  await tv.context().setOffline(false);
  await tv.waitForFunction(() => !document.querySelector('.avviso-rete'), null, { timeout: 5000 });

  step('il capotavola dà il via; qualche carta');
  await anna.waitForSelector('[data-act="via"]:not([disabled])'); await anna.click('[data-act="via"]');
  await anna.waitForSelector('.tel-mano [data-play]'); await bruno.waitForSelector('.tel-mano [data-play]');
  await anna.waitForFunction(() => window.__sveglia.length === 1, null, { timeout: 3000 });
  assert.equal(await anna.evaluate(() => window.__blocchiAttivi()), 1, 'seduta in partita: schermo acceso');
  for (let i = 0; i < 2; i++){ await giocaCarta(anna); await giocaCarta(bruno); await tv.waitForTimeout(300); }
  // il tavolo vero (server di sviluppo): quante mosse, e se tocca a Bruno
  const tavolo = srv.tables.get(code);
  const idDi = (nome) => tavolo.table.members.find((m) => m.name === nome).id;
  const mosse = () => tavolo.table.match.log.length;
  const toccaA = (nome) => stateFor(tavolo.table, { role: 'p', id: idDi(nome) }, { games: GAMES }).legal.length > 0;
  // prima di guardare di chi è il turno si lascia arrivare al tavolo la carta appena giocata
  const ferme = async () => { await tv.waitForTimeout(150); };
  await ferme();
  for (let i = 0; i < 20 && !toccaA('Bruno'); i++){ await giocaCarta(anna); await ferme(); }
  assert.ok(toccaA('Bruno'), 'la rete cade quando tocca a Bruno');

  step(`buco di rete per ${SENZA_RETE_MS / 1000} s: la TV perde il Wi-Fi, il telefono di Anna entra in una galleria`);
  const tvCtx = tv.context();
  const segnoTV = [...tavolo.conns].map((c) => c.att.schermo).find(Boolean);
  assert.match(segnoTV || '', /^[0-9a-f]{16}$/, 'la TV manda il segno della pagina');
  await anna.evaluate(() => { window.__galleria = true; });
  await reteAnna.spegni(); await tvCtx.setOffline(true);
  // la rete chiude il collegamento di Anna (come un'antenna persa o un NAT che scade): al telefono arriva la chiusura
  for (const c of tavolo.conns) if (c.att.id === idDi('Anna')) c.ws.terminate();
  const tGiu = Date.now();
  // di solito la chiusura arriva al telefono subito; a volte Chromium senza rete la trattiene (visto una volta nella
  // batteria npm run e2e:hub): allora se ne accorge il battito di net.js, entro 5 + 5 s, come in una galleria vera
  const battito = RIPRESA.battitoMs + RIPRESA.rispostaMs + 4000;
  await tv.waitForFunction((t) => document.querySelector('.avviso-rete')?.textContent.includes(t), BARRA, { timeout: 8000 });
  await anna.waitForFunction((t) => document.querySelector('.avviso-rete')?.textContent.includes(t), BARRA, { timeout: battito });
  console.log(`  barra sul telefono e sulla TV dopo ${Date.now() - tGiu} ms`);
  const t0 = Date.now();                       // da qui i 10 s senza rete con la barra
  const bt = await box(tv, '.avviso-rete');
  assert.ok(bt.y >= 1080 * 0.025 && bt.x >= 1920 * 0.025, `in partita la barra è dentro i margini sicuri: ${JSON.stringify(bt)}`);
  const nome = await box(tv, '.tv-nome-gioco');
  assert.ok(bt.y >= nome.y + nome.h && bt.y + bt.h <= 1080 * 0.975, `in partita la barra sta in basso, dentro i margini, e non copre il nome del gioco: barra ${JSON.stringify(bt)}, nome ${JSON.stringify(nome)}`);
  const coperti = await tv.evaluate(copertiDaCarte, '.tv-tavolo');
  assert.deepEqual(coperti, [], `senza rete il tavolo non si sposta e nessuna carta copre nomi e contatori: ${coperti.join(' · ')}`);
  await shot(anna, 'telefono-senza-rete'); await shot(tv, 'tv-senza-rete');
  const tvSulTavolo = () => [...tavolo.conns].filter((c) => c.att.role === 'tv').length;
  // online il tavolo può credere ancora aperto il collegamento della TV (la chiusura si è persa con la rete); qui
  // Chromium la consegna, quindi lo si simula: un collegamento con il segno della TV che resta aperto sul tavolo
  console.log(`  collegamenti della TV che il tavolo crede aperti: ${tvSulTavolo()}; se ne aggiunge uno con lo stesso segno`);
  const fantasma = new WebSocket(`${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws?role=tv&schermo=${segnoTV}`, { origin: srv.url });
  const fantasmaChiuso = new Promise((ok) => fantasma.on('close', ok));
  await new Promise((ok, no) => { fantasma.on('open', ok); fantasma.on('error', no); });
  const mossePrima = mosse();
  while (Date.now() - t0 < SENZA_RETE_MS){
    assert.equal(await nonTrovato(anna), false, 'senza rete il telefono non dice «Tavolo non trovato»');
    assert.equal(await nonTrovato(tv), false, 'senza rete la TV non dice «Tavolo non trovato»');
    assert.equal(await barra(anna), BARRA); assert.equal(await barra(tv), BARRA);
    if (toccaA('Bruno')) await giocaCarta(bruno);   // il tavolo intanto va avanti per chi ha la rete
    await anna.waitForTimeout(500);
  }
  const mosseSenzaRete = mosse() - mossePrima;
  console.log(`  mosse sul tavolo mentre Anna era senza rete: ${mosseSenzaRete}`);
  assert.ok(mosseSenzaRete >= 1, 'Bruno ha giocato mentre Anna era senza rete');
  assert.equal(toccaA('Anna'), true, 'ora tocca ad Anna: il tavolo la aspetta');
  assert.equal(hash(anna), `#/t/${code}`); assert.equal(hash(tv), `#/tv/${code}`);
  const ricordati = await anna.evaluate(() => localStorage.getItem('desco.tavoli') || '');
  assert.ok(ricordati.includes(code), 'il tavolo resta tra gli ultimi aperti (niente dimenticaTavolo)');

  step('torna la rete: telefono e TV riprendono lo stesso tavolo');
  await reteAnna.accendi(); await tvCtx.setOffline(false);
  const t1 = Date.now();
  const rientro = (p) => p.waitForFunction(() => !document.querySelector('.avviso-rete'), null, { timeout: 10000, polling: 20 }).then(() => Date.now() - t1);
  const [rientroAnna, rientroTV] = await Promise.all([rientro(anna), rientro(tv)]);
  console.log(`  telefono (galleria, senza «online») di nuovo collegato in ${rientroAnna} ms, TV (con «online») in ${rientroTV} ms`);
  assert.ok(rientroTV < 3000, `con «online» si riprende subito, non dopo l'attesa: ${rientroTV} ms`);
  assert.ok(rientroAnna < 9500, `senza «online» al più dopo l'attesa massima di 8 s: ${rientroAnna} ms`);
  await anna.evaluate(() => { window.__galleria = false; });
  assert.equal(hash(anna), `#/t/${code}`); assert.equal(hash(tv), `#/tv/${code}`);
  await anna.waitForSelector('.tel-mano'); await tv.waitForSelector('.tv-tavolo');
  await fantasmaChiuso;
  assert.equal(tvSulTavolo(), 1, 'la TV ricollegata ha preso il posto del suo collegamento di prima: una TV sola');
  // lo stesso posto: il tavolo riconosce la chiave di Anna, nessun giocatore nuovo; Anna è di nuovo collegata
  const veri = tavolo.table.members.filter((m) => !m.bot);
  assert.deepEqual(veri.map((m) => m.name), ['Anna', 'Bruno'], 'nessun posto nuovo: gli stessi due giocatori');
  const idAnna = veri[0].id;
  assert.ok([...tavolo.conns].some((c) => c.att.id === idAnna), 'Anna è collegata al suo posto');
  assert.equal(tavolo.table.seats.indexOf(idAnna) >= 0, true, 'e seduta');
  assert.ok(await anna.locator('.tel-mano').count(), 'con le sue carte');
  assert.deepEqual(await anna.evaluate(() => window.__titoli), [], 'al rientro nessuna pagina d’attesa, nemmeno per un attimo');
  await shot(anna, 'telefono-rientro'); await shot(tv, 'tv-rientro');
  // Anna vede la mossa fatta mentre era senza rete: tocca a lei, e la sua carta arriva al tavolo
  const n = mosse();
  for (let i = 0; i < 20 && mosse() === n; i++){ await giocaCarta(anna); await anna.waitForTimeout(300); }
  assert.equal(mosse(), n + 1, 'la prima carta di Anna dopo il rientro arriva al tavolo');

  step('la strada del telefono di Bruno muore senza avvisare (dal Wi-Fi ai dati): il battito se ne accorge, poi la strada torna');
  await bruno.waitForFunction(() => !document.querySelector('.avviso-rete'));
  const collegato = (nome) => [...tavolo.conns].some((c) => c.att.id === idDi(nome));
  await stradaBruno.muoriDopoBattito();
  const tMorta = Date.now();
  await bruno.waitForFunction((t) => document.querySelector('.avviso-rete')?.textContent.includes(t), BARRA, { timeout: 12000, polling: 50 });
  const notata = Date.now() - tMorta;
  console.log(`  strada morta subito dopo un battito, notata dal telefono in ${notata} ms (battito ogni ${RIPRESA.battitoMs / 1000} s, ${RIPRESA.rispostaMs / 1000} s per la risposta)`);
  assert.ok(notata <= 12000, `strada morta notata entro 12 s: ${notata} ms`);
  for (let i = 0; i < 8; i++){            // resta senza strada 4 s: la barra resta quella, «Tavolo non trovato» mai
    assert.equal(await barra(bruno), BARRA); assert.equal(await nonTrovato(bruno), false);
    await bruno.waitForTimeout(500);
  }
  await shot(bruno, 'telefono-strada-morta');
  const tTorna = Date.now();
  stradaBruno.torna();
  await bruno.waitForFunction(() => !document.querySelector('.avviso-rete'), null, { timeout: 15000, polling: 20 });
  console.log(`  strada tornata: Bruno di nuovo al tavolo in ${Date.now() - tTorna} ms`);
  await bruno.waitForSelector('.tel-mano');
  assert.deepEqual(tavolo.table.members.filter((m) => !m.bot).map((m) => m.name), ['Anna', 'Bruno'], 'nessun posto nuovo');
  assert.ok(collegato('Bruno'), 'Bruno è collegato al suo posto');
  assert.ok(tavolo.table.seats.includes(idDi('Bruno')), 'e seduto');
  for (let i = 0; i < 20 && !toccaA('Bruno'); i++){ await giocaCarta(anna); await anna.waitForTimeout(300); }
  const n2 = mosse();
  for (let i = 0; i < 10 && mosse() === n2; i++){ await giocaCarta(bruno); await bruno.waitForTimeout(300); }
  assert.equal(mosse(), n2 + 1, 'la prima carta di Bruno dopo il ritorno della strada arriva al tavolo');

  step('pagehide: il collegamento di Anna si chiude pulito e il tavolo vede subito l’uscita; pageshow dalla cache la rimette al posto');
  assert.ok(collegato('Anna'));
  const tVia = Date.now();
  await anna.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  while (collegato('Anna') && Date.now() - tVia < 3000) await anna.waitForTimeout(20);
  const uscita = Date.now() - tVia;
  console.log(`  il tavolo vede l'uscita di Anna dopo ${uscita} ms`);
  assert.equal(collegato('Anna'), false, 'il tavolo vede subito l’uscita (prima: solo quando il sistema chiudeva il socket)');
  assert.equal(tavolo.table.away?.id, idDi('Anna'), 'Anna è capotavola: l’orologio dei 60 s parte da adesso');
  assert.ok(Date.now() - tavolo.table.away.since < 3000);
  await anna.waitForTimeout(1500);
  assert.equal(collegato('Anna'), false, 'pagina andata via: nessun tentativo');
  await anna.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  const tCache = Date.now();
  while (!collegato('Anna') && Date.now() - tCache < 3000) await anna.waitForTimeout(20);
  console.log(`  ripresa dalla cache: Anna di nuovo al tavolo in ${Date.now() - tCache} ms`);
  assert.ok(collegato('Anna'), 'pageshow dalla cache: di nuovo collegata');
  await anna.waitForSelector('.tel-mano');
  assert.equal(tavolo.table.away, null, 'il capotavola è tornato: l’orologio si ferma');

  step('la partita continua fino alla fine');
  for (let i = 0; i < 400; i++){
    if (await tv.locator('.tv-fine').count()) break;
    await giocaCarta(anna); await giocaCarta(bruno);
    await tv.waitForTimeout(150);
  }
  await tv.waitForSelector('.tv-fine', { timeout: 40000 });
  // ogni riga della fine: l'icona, il numero e la parola («75 punti», valoreFine di frasi.js); si sommano i numeri
  const points = await tv.$$eval('.fine-punti .fine-n', (els) => els.map((e) => Number(e.textContent)));
  assert.equal(points.length, 2, `due righe con i punti (${points.length})`);
  // al meglio di 3 (scelta di base, 06/12): la fine conta le smazzate vinte, chi vince ne ha 2 (le carte di ogni
  // smazzata, 120 punti in tutto, le contano le prove del motore in test/games/briscola.test.mjs)
  assert.equal(Math.max(...points), 2, `al meglio di 3: chi vince ha 2 smazzate (${points})`);
  assert.ok(points.reduce((a, b) => a + b, 0) <= 3, `al più 3 smazzate (${points})`);
  await anna.waitForSelector('.tel-fine');
  await shot(tv, 'tv-fine');
  assert.equal(await anna.evaluate(() => window.__blocchiAttivi()), 0, 'a partita finita il telefono si spegne come sempre');

  step('schermo acceso al ritorno della pagina: la TV nascosta perde il blocco e lo richiede quando torna');
  const prima = (await tv.evaluate(() => window.__sveglia)).length;
  await tv.evaluate(() => window.__nascondi(true));
  assert.equal(await tv.evaluate(() => window.__blocchiAttivi()), 0);
  await tv.evaluate(() => window.__nascondi(false));
  await tv.waitForFunction((n) => window.__sveglia.length === n + 1 && window.__blocchiAttivi() === 1, prima, { timeout: 3000 });

  step('schermo acceso: il browser toglie il blocco a pagina visibile; torna da solo dopo 1 s, e subito con un tocco');
  const n1 = (await tv.evaluate(() => window.__sveglia)).length;
  await tv.evaluate(() => window.__togliBlocco());
  await tv.waitForFunction((n) => window.__sveglia.length === n + 1 && window.__blocchiAttivi() === 1, n1, { timeout: 2500 });
  await tv.evaluate(() => { window.__rifiuta = true; return window.__togliBlocco(); });   // tolto e negato: si riprova da soli
  await tv.waitForTimeout(1500);
  assert.equal(await tv.evaluate(() => window.__blocchiAttivi()), 0);
  await tv.evaluate(() => { window.__rifiuta = false; });
  const tTocco = Date.now();
  await tv.mouse.click(4, 4);                  // un tocco: chiede subito, senza aspettare l'attesa di 2 s
  await tv.waitForFunction(() => window.__blocchiAttivi() === 1, null, { timeout: 1000, polling: 20 });
  console.log(`  blocco ripreso ${Date.now() - tTocco} ms dopo il tocco`);

  step('quattro TV sul tavolo; la quinta legge «Hai già collegato 4 TV. Scollegane una per collegarne un’altra.», mai «Sei senza rete», ed entra quando una si spegne');
  const QUATTRO = 'Hai già collegato 4 TV. Scollegane una per collegarne un’altra.';
  const altre = [];
  for (let i = 2; i <= 4; i++){
    const p = await page({ viewport: { width: 960, height: 540 } }, `tv${i}`);
    await p.goto(`${srv.url}/#/tv/${code}`); await p.waitForSelector('.tv-fine');
    altre.push(p);
  }
  assert.equal(tvSulTavolo(), 4);
  const quinta = await page({ viewport: { width: 1920, height: 1080 } }, 'tv5');
  const t3 = Date.now();
  await quinta.goto(`${srv.url}/#/tv/${code}`);
  await quinta.waitForFunction((t) => document.querySelector('.avviso-rete')?.textContent.includes(t), QUATTRO, { timeout: 5000 });
  console.log(`  quinta TV: «${QUATTRO}» in ${Date.now() - t3} ms`);
  await shot(quinta, 'tv-quinta');
  await quinta.waitForTimeout(4000);           // qualche tentativo: la barra resta quella
  assert.deepEqual(await quinta.evaluate(() => window.__barre), [QUATTRO], 'solo la barra delle 4 TV, mai «Sei senza rete»');
  assert.equal(await nonTrovato(quinta), false);
  assert.equal(tvSulTavolo(), 4, 'il tavolo non la fa entrare');
  await altre[0].context().close();            // una TV si spegne
  const t4 = Date.now();
  await quinta.waitForSelector('.tv-fine', { timeout: 12000 });
  await quinta.waitForFunction(() => !document.querySelector('.avviso-rete'), null, { timeout: 2000 });
  console.log(`  una TV spenta: la quinta entra in ${Date.now() - t4} ms`);
  assert.equal(tvSulTavolo(), 4);

  step('un codice che non esiste: «Tavolo non trovato» sul telefono e sulla TV');
  const solo = await page({ ...devices['Pixel 7'] }, 'solo');
  const t2 = Date.now();
  await solo.goto(`${srv.url}/#/t/ZZZZZ`); await solo.waitForSelector('text=Tavolo non trovato', { timeout: 5000 });
  console.log(`  telefono: «Tavolo non trovato» in ${Date.now() - t2} ms`);
  assert.equal(await solo.locator('a[href="#/entra"]').count(), 1, 'sul telefono si riscrive il codice');
  await shot(solo, 'telefono-non-trovato');
  const tv2 = await page({ viewport: { width: 1920, height: 1080 } }, 'tv2');
  await tv2.goto(`${srv.url}/#/tv/ZZZZZ`); await tv2.waitForSelector('text=Tavolo non trovato', { timeout: 5000 });
  assert.equal(await tv2.locator('a[href="#/entra"]').count(), 0, 'sulla TV niente «Riscrivi il codice» (porta a sedersi)');
  assert.equal(await tv2.locator('a[href="#/"]').count(), 1);
  await shot(tv2, 'tv-non-trovato');

  const real = errors.filter((e) => !/WebSocket connection|404|Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(e));
  assert.deepEqual(real, [], 'nessun errore nelle pagine');
  console.log('OK: rete, prova nel browser superata');
} finally { await browser.close(); await srv.close(); }
