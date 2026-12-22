// Conto dei tocchi di 08 §8 nel browser (L1): dall'Inizio alla prima carta in mano, senza contare il nome (chiesto una
// volta sola). Ogni percorso parte da un telefono nuovo (niente modo né nome ricordati).
// Home ripensata del 07/12 e studio «Dove e contro chi» (prima il gioco, poi contro chi; la TV si sceglie nel tavolo).
//   P1  da solo contro il computer: Inizio → Briscola → «Contro il computer» → «Via!» = 3 tocchi
//   P2  con la TV, capotavola:      Inizio → Briscola → «Con gli amici» → «Via!»     = 3 tocchi + la TV
//       dalla seconda partita:      «Cambia gioco» → Scopa → «Via!»                           = 3 tocchi
//   P2b ospite:                     il link (un gesto) oppure le 5 lettere + «Entra»           = 1
//   P3  ognuno dal suo telefono:    Inizio → Briscola → «Con gli amici» → «Via!»     = 3 tocchi
// La TV è una Presentation API finta (come in hub-trasmissione.mjs): «TV» in «Dove si vede il tavolo» la apre subito e
// la prova apre la pagina della TV all'indirizzo chiesto. Il Chromecast vero resta da verificare con un dispositivo (L2).
// Uso: node tools/e2e/hub-tocchi.mjs (dopo npm run build; è anche in npm run e2e:hub).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';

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
const browser = await avvia(pw);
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
/** Il gioco è già sull'Inizio (22/12): il gioco → «Con gli amici» o «Contro il computer», due tocchi. */
async function scegliGioco(p, c, id, modo){
  await c.tocca(p, `.inizio .striscia [data-apri="${id}"], .inizio .vetrina [data-apri="${id}"]`);
  await c.tocca(p, `#foglio-modi [data-act="modo-gioco"][data-modo="${modo}"]`);
}
const nome = async (p, chi) => { await p.fill('[data-form="nome"] input[name="name"]', chi); await p.click('[data-form="nome"] button[type="submit"]'); };
const codiceDi = (p) => new URL(p.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
/** Gioca la prima carta giocabile: un tocco; se la carta resta solo scelta (doppio tocco), il secondo. */
async function giocaCarta(p){
  // briscola al meglio di 3 (scelta di base): fra le smazzate chi dà le carte tocca «Dai le carte»
  const avanti = p.locator('[data-act="avanti"]');
  if (await avanti.count()){ await avanti.first().click({ timeout: 1000 }).catch(() => {}); return true; }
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
    await scegliGioco(p, c, 'briscola', 'computer');
    await nome(p, 'Sara');   // il nome non si conta
    await p.waitForSelector('.salotto [data-act="via"]:not([disabled])');
    await c.tocca(p, '.salotto [data-act="via"]');
    await p.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
    segna('P1 da solo', c.n, '3 (prima 4)');
    assert.equal(c.n, 3, 'P1: 3 tocchi');
  }

  // P2 · con la TV (capotavola), P2b ospite, poi il secondo gioco
  {
    const c = contatore();
    // trasmissione finta: il telefono si presenta come Chrome sul computer (Chrome su Android non trasmette una pagina
    // qualsiasi, cast.js); con il ricevitore Cast registrato su Android il tocco resta uno, il foglio dei dispositivi
    const anna = await page({ ...devices['Pixel 7'], userAgent: devices['Desktop Chrome'].userAgent }, 'Anna', FAKE_SENDER);
    await anna.goto(srv.url); await anna.waitForSelector('.inizio');
    await scegliGioco(anna, c, 'briscola', 'amici');
    await nome(anna, 'Anna');
    await anna.waitForSelector('.salotto [data-act="dove"][data-val="tv"]');
    const code = codiceDi(anna);
    assert.ok(code, `rotta inattesa ${anna.url()}`);
    await c.toccaTv(anna, '.salotto [data-act="dove"][data-val="tv"]');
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
    await cc.tocca(carla, '.inizio .ho-codice');
    await carla.fill('.entra [data-form="codice"] input[name="code"]', code);
    await cc.tocca(carla, '.entra [data-form="codice"] button[type="submit"]');
    await nome(carla, 'Carla'); await carla.waitForSelector('.salotto');
    segna('P2b ospite con il codice', cc.n, '«Ho un codice», 5 lettere, «Entra»');
    assert.equal(cc.n, 2);

    await anna.waitForSelector('[data-act="via"]:not([disabled])');
    await c.tocca(anna, '[data-act="via"]');
    await anna.waitForSelector('.tel-mano [data-play]');
    segna('P2 con la TV, prima partita', `${c.n} + ${c.tv} TV`, '3 + la TV (prima 4)');
    assert.equal(c.n, 3, 'P2: 3 tocchi');
    assert.equal(c.tv, 1, 'P2: la TV con un tocco');

    // fino alla fine della briscola (tre al tavolo: tutti giocano)
    for (let i = 0; i < 600 && !(await tv.locator('.tv-fine').count()); i++){
      for (const p of [anna, bruno, carla]) await giocaCarta(p);
      await tv.waitForTimeout(120);
    }
    await anna.waitForSelector('.tel-fine', { timeout: 40000 });

    const c2 = contatore();
    await c2.tocca(anna, '.tel-fine [data-act="cambia-gioco"]');   // la fine manda cambia-gioco (B2)
    await anna.waitForSelector('#foglio-giochi[open] [data-act="gioco"][data-id="scopa"]');
    await c2.tocca(anna, '#foglio-giochi [data-act="gioco"][data-id="scopa"]');
    await anna.waitForFunction(() => /Scopa/.test(document.querySelector('.salotto')?.textContent || ''));
    await anna.waitForSelector('[data-act="via"]:not([disabled])');
    assert.match(await anna.textContent('.salotto .dove-tavolo [data-val="tv"]'), /TV collegata/, 'la TV resta: nessun passo in più (S14)');
    await c2.tocca(anna, '[data-act="via"]');
    await anna.waitForSelector('.tel-mano [data-play]');
    segna('P2 con la TV, secondo gioco', c2.n, '3');
    assert.equal(c2.n, 3, `secondo gioco: ${c2.n} tocchi`);
  }

  // P3 · ognuno dal suo telefono
  {
    const c = contatore();
    const p = await page({ ...devices['Pixel 7'] }, 'P3');
    await p.goto(srv.url); await p.waitForSelector('.inizio');
    await scegliGioco(p, c, 'briscola', 'amici');
    await nome(p, 'Elena');
    await p.waitForSelector('.salotto [data-act="via"]');
    assert.equal(await p.getAttribute('.salotto [data-act="dove"][data-val="telefono"]', 'aria-checked'), 'true', 'di base il tavolo è su questo telefono');
    const code = codiceDi(p);
    const ospite = await page({ ...devices['iPhone 13'] }, 'Franco');
    await ospite.goto(`${srv.url}/#/t/${code}`); await nome(ospite, 'Franco'); await ospite.waitForSelector('.salotto');
    await p.waitForSelector('[data-act="via"]:not([disabled])');
    await c.tocca(p, '[data-act="via"]');
    await p.waitForSelector('.tel-mano [data-play]');
    segna('P3 sui telefoni', c.n, '3 (prima 4)');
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
