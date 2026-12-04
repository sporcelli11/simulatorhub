// Conto dei tocchi di 08 §8 nel browser (L1): dall'Inizio alla prima carta in mano, senza contare il nome (chiesto una
// volta sola). Ogni percorso parte da un telefono nuovo (niente modo né nome ricordati).
//   P1  da solo contro il computer: Inizio → «Da solo» → Briscola → «Inizia»                  = 3 tocchi
//   P2  con la TV, capotavola:      Inizio → «Con la TV» → Briscola → «Via»                   = 3 tocchi + la TV
//       dalla seconda partita:      «Cambia gioco» → Scopa → «Via»                            = 3 tocchi
//   P2b ospite:                     il link (un gesto) oppure le 5 lettere + «Entra»           = 1
//   P3  ognuno dal suo telefono:    Inizio → «Sui telefoni» → Briscola → «Via»                = 3 tocchi
// La TV è una Presentation API finta (come in hub-trasmissione.mjs): «Collega la TV» la apre subito e la prova apre la
// pagina della TV all'indirizzo chiesto. Il Chromecast vero resta da verificare con un dispositivo (L2).
// Uso: node tools/e2e/hub-tocchi.mjs (dopo npm run build; è anche in npm run e2e:hub).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;

const FAKE_SENDER = () => {
  window.__aperti = [];
  class FakeConnection extends EventTarget {
    constructor(url){ super(); this.id = 'finta-1'; this.url = url; this.state = 'connecting';
      setTimeout(() => { this.state = 'connected'; this.dispatchEvent(new Event('connect')); }, 50); }
    terminate(){ this.state = 'terminated'; this.dispatchEvent(new Event('terminate')); }
    close(){ this.state = 'closed'; this.dispatchEvent(new Event('close')); }
  }
  class FakeRequest {
    constructor(urls){ this.urls = urls; }
    start(){ window.__aperti.push(this.urls[0]); return Promise.resolve(new FakeConnection(this.urls[0])); }
    reconnect(){ return Promise.reject(Object.assign(new Error('nessuna'), { name: 'NotFoundError' })); }
  }
  Object.defineProperty(window, 'PresentationRequest', { value: FakeRequest, configurable: true });
  Object.defineProperty(navigator, 'presentation', { value: { defaultRequest: null, receiver: null }, configurable: true });
};

const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const errors = [];
const ctxs = [];
const page = async (opts, label, init) => {
  const ctx = await browser.newContext(opts); ctxs.push(ctx);
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  return p;
};
/** Un contatore di tocchi per percorso: tocca() conta e clicca. */
const contatore = () => {
  const c = { n: 0, tv: 0 };
  c.tocca = async (p, sel) => { c.n++; await p.click(sel); };
  c.toccaTv = async (p, sel) => { c.tv++; await p.click(sel); };
  return c;
};
/** Inizio → un modo: la carta del modo; se sotto la mano c'è il pulsante «Gioca …» che non porta già lì, anche quello. */
async function scegliModo(p, c, modo){
  const link = `.inizio a[href="#/modo/${modo}"][data-modo="${modo}"]`;
  if (await p.locator(link).count()) return c.tocca(p, link);
  const carta = p.locator(`.inizio [data-modo="${modo}"][role="radio"]`);
  if ((await carta.getAttribute('aria-checked')) !== 'true') await c.tocca(p, `.inizio [data-modo="${modo}"][role="radio"]`);
  await c.tocca(p, `.inizio a[href="#/modo/${modo}"]`);
}
const nome = async (p, chi) => { await p.fill('[data-form="nome"] input[name="name"]', chi); await p.click('[data-form="nome"] button[type="submit"]'); };
const codiceDi = (p) => new URL(p.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
/** Gioca la prima carta giocabile: un tocco; se la carta resta solo scelta (doppio tocco), il secondo. */
async function giocaCarta(p){
  const card = p.locator('.tel-mano [data-play]:not([aria-disabled="true"]):not([disabled])').first();
  if (!await card.count()) return false;
  const id = await card.getAttribute('data-play');
  await card.click().catch(() => {});
  await p.waitForTimeout(80);
  const scelta = p.locator(`[data-play="${id}"].scelta`);
  if (await scelta.count()) await scelta.click().catch(() => {});
  return true;
}
const righe = [];
const segna = (percorso, tocchi, atteso, nota = '') => { righe.push({ percorso, tocchi, atteso, nota }); console.log(`· ${percorso}: ${tocchi} (08 §8: ${atteso})${nota ? ` · ${nota}` : ''}`); };

try {
  // P1 · da solo contro il computer
  {
    const c = contatore();
    const p = await page({ ...devices['Pixel 7'] }, 'P1');
    await p.goto(srv.url); await p.waitForSelector('.inizio');
    await scegliModo(p, c, 'computer');
    await p.waitForSelector('.catalogo[data-modo="computer"]');
    await c.tocca(p, '.catalogo [data-game="briscola"]');
    await p.waitForSelector('[data-form="computer"]');
    const campo = p.locator('[data-form="computer"] input[name="name"]');
    if (await campo.count()) await campo.fill('Sara');   // il nome non si conta
    await c.tocca(p, '[data-form="computer"] button[type="submit"]');
    await p.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
    segna('P1 da solo', c.n, '3');
    assert.equal(c.n, 3, 'P1: 3 tocchi');
  }

  // P2 · con la TV (capotavola), P2b ospite, poi il secondo gioco
  {
    const c = contatore();
    const anna = await page({ ...devices['Pixel 7'] }, 'Anna', FAKE_SENDER);
    await anna.goto(srv.url); await anna.waitForSelector('.inizio');
    await scegliModo(anna, c, 'tv');
    await anna.waitForSelector('.catalogo[data-modo="tv"]');
    await c.tocca(anna, '[data-apri="briscola"]');
    await nome(anna, 'Anna');
    await anna.waitForSelector('.salotto [data-act="cast"]');
    const code = codiceDi(anna);
    assert.ok(code, `rotta inattesa ${anna.url()}`);
    await c.toccaTv(anna, '.salotto [data-act="cast"]');
    await anna.waitForFunction(() => window.__aperti?.length > 0);
    const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'TV');
    await tv.goto((await anna.evaluate(() => window.__aperti[0])).replace(/^https?:\/\/[^/]+/, srv.url));
    await tv.waitForSelector('.tv-codice');

    // P2b: Bruno con il link (un gesto), Carla con le cinque lettere + «Entra» dall'Inizio
    const bruno = await page({ ...devices['iPhone 13'] }, 'Bruno');
    await bruno.goto(`${srv.url}/#/t/${code}`);
    await nome(bruno, 'Bruno'); await bruno.waitForSelector('.salotto');
    segna('P2b ospite con il link', 1, '1 gesto');
    const cc = contatore();
    const carla = await page({ ...devices['Pixel 7'] }, 'Carla');
    await carla.goto(srv.url); await carla.waitForSelector('.inizio');
    await carla.fill('.inizio [data-form="codice"] input[name="code"]', code);
    await cc.tocca(carla, '.inizio [data-form="codice"] button[type="submit"]');
    await nome(carla, 'Carla'); await carla.waitForSelector('.salotto');
    segna('P2b ospite con il codice', cc.n, '5 lettere + «Entra»');
    assert.equal(cc.n, 1);

    await anna.waitForSelector('[data-act="via"]:not([disabled])');
    await c.tocca(anna, '[data-act="via"]');
    await anna.waitForSelector('.tel-mano [data-play]');
    segna('P2 con la TV, prima partita', `${c.n} + ${c.tv} TV`, '3 + la TV');
    assert.equal(c.n, 3, 'P2: 3 tocchi');
    assert.equal(c.tv, 1, 'P2: la TV con un tocco');

    // fino alla fine della briscola (tre al tavolo: tutti giocano)
    for (let i = 0; i < 600 && !(await tv.locator('.tv-fine').count()); i++){
      for (const p of [anna, bruno, carla]) await giocaCarta(p);
      await tv.waitForTimeout(120);
    }
    await anna.waitForSelector('.tel-fine', { timeout: 40000 });

    const c2 = contatore();
    const diretto = await anna.locator('.tel-fine [data-act="cambia-gioco"]').count();
    if (diretto) await c2.tocca(anna, '.tel-fine [data-act="cambia-gioco"]');
    else {
      // la fine di oggi: «Cambia gioco» torna al tavolo e il foglio si apre da lì (un tocco in più finché B2 non manda
      // cambia-gioco dalla fine)
      await c2.tocca(anna, '.tel-fine [data-act="salotto"]');
      await anna.waitForSelector('.salotto [data-act="cambia-gioco"]');
      await c2.tocca(anna, '.salotto [data-act="cambia-gioco"]');
    }
    await anna.waitForSelector('#foglio-giochi[open] [data-act="gioco"][data-id="scopa"]');
    await c2.tocca(anna, '#foglio-giochi [data-act="gioco"][data-id="scopa"]');
    await anna.waitForFunction(() => /Scopa/.test(document.querySelector('.salotto')?.textContent || ''));
    await anna.waitForSelector('[data-act="via"]:not([disabled])');
    assert.equal(await anna.locator('.salotto [data-act="cast"]').count(), 0, 'la TV resta: nessun passo in più (S14)');
    await c2.tocca(anna, '[data-act="via"]');
    await anna.waitForSelector('.tel-mano [data-play]');
    segna('P2 con la TV, secondo gioco', c2.n, '3', diretto ? '' : 'la fine torna al tavolo: 3 quando la fine manderà cambia-gioco (B2)');
    assert.ok(c2.n <= (diretto ? 3 : 4), `secondo gioco: ${c2.n} tocchi`);
  }

  // P3 · ognuno dal suo telefono
  {
    const c = contatore();
    const p = await page({ ...devices['Pixel 7'] }, 'P3');
    await p.goto(srv.url); await p.waitForSelector('.inizio');
    await scegliModo(p, c, 'telefoni');
    await p.waitForSelector('.catalogo[data-modo="telefoni"]');
    await c.tocca(p, '[data-apri="briscola"]');
    await nome(p, 'Elena');
    await p.waitForSelector('.salotto [data-act="via"]');
    assert.equal(await p.locator('[data-act="cast"]').count(), 0, 'con i telefoni niente TV');
    const code = codiceDi(p);
    const ospite = await page({ ...devices['iPhone 13'] }, 'Franco');
    await ospite.goto(`${srv.url}/#/t/${code}`); await nome(ospite, 'Franco'); await ospite.waitForSelector('.salotto');
    await p.waitForSelector('[data-act="via"]:not([disabled])');
    await c.tocca(p, '[data-act="via"]');
    await p.waitForSelector('.tel-mano [data-play]');
    segna('P3 sui telefoni', c.n, '3');
    assert.equal(c.n, 3, 'P3: 3 tocchi');
  }

  assert.deepEqual(errors.filter((e) => !/WebSocket connection|404|Failed to load resource/.test(e)), [], 'nessun errore nelle pagine');
  console.log('OK: tocchi di 08 §8');
  console.log(JSON.stringify(righe));
} finally {
  for (const c of ctxs) await c.close().catch(() => {});
  await browser.close();
  await srv.close();
}
