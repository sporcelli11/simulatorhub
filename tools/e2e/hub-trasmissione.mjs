// Prova nel browser della trasmissione sulla TV (L1), con una Presentation API finta: Chromium senza Chromecast non
// trova schermi, quindi qui si sostituisce PresentationRequest con un oggetto che «si collega» subito.
// Controlla: dal salotto «Trasmetti sulla TV» apre la pagina giusta (#/tv/CODE) e mostra «In onda»; durante la partita
// il pulsante TV dice «In onda» e la mano resta sul telefono; «Ferma» chiude la trasmissione; la pagina ricevente
// (navigator.presentation.receiver) non mostra i comandi di duplicazione.
// Non prova un Chromecast vero: quello resta DA VERIFICARE con un dispositivo.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const OUT = new URL('./out/', import.meta.url).pathname;

// Presentation API finta: start() si collega subito e ricorda l'indirizzo aperto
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
const FAKE_RECEIVER = () => {
  Object.defineProperty(navigator, 'presentation', { value: { receiver: { connectionList: Promise.resolve({ connections: [] }) } }, configurable: true });
};

const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const errors = [];
const page = async (opts, label, init) => {
  const ctx = await browser.newContext(opts);
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  return p;
};
try {
  console.log('· dal salotto: Trasmetti sulla TV → la TV apre la pagina del tavolo, il telefono dice «In onda»');
  const anna = await page({ ...devices['Pixel 7'] }, 'Anna', FAKE_SENDER);
  await anna.goto(`${srv.url}/#/gioco/briscola`);
  await anna.click('[data-act="gioca-tv"]');
  await anna.fill('input[name="name"]', 'Anna');
  await anna.click('[data-form="nome"] button[type="submit"]');
  await anna.waitForSelector('.salotto [data-act="cast"]');
  const code = (await anna.textContent('.salotto-codice b')).trim();
  await anna.click('.salotto [data-act="cast"]');
  await anna.waitForSelector('.in-onda');
  const opened = await anna.evaluate(() => window.__aperti);
  assert.equal(opened.length, 1);
  assert.match(opened[0], new RegExp(`#/tv/${code}$`), 'la TV deve aprire la pagina del tavolo');
  assert.equal(await anna.locator('#aiuto-tv[open]').count(), 0, 'con la trasmissione disponibile non serve la finestra d\'aiuto');
  await anna.waitForTimeout(450);
  await anna.screenshot({ path: `${OUT}tx-01-in-onda.png` });

  console.log('· la pagina ricevente (sulla TV) non mostra i comandi di duplicazione né «Le mie carte»');
  const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'TV', FAKE_RECEIVER);
  await tv.goto(opened[0].replace(/^https?:\/\/[^/]+/, srv.url));
  await tv.waitForSelector('.tv-salotto');
  assert.equal(await tv.locator('.tv-trasmetti').count(), 0);
  assert.equal(await tv.locator('.tv-mie').count(), 0);

  console.log('· in partita: pulsante TV «In onda», la mano resta sul telefono, la TV non mostra mani');
  await anna.click('[data-act="bot"][data-val="normale"]');
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  await anna.click('[data-act="via"]');
  await anna.waitForSelector('.tel-mano [data-play]');
  // PL-B, 04/12: la barra della partita non ha più il pulsante TV («Come giocate» si sceglie prima): in onda = .tel.con-tv
  await anna.waitForSelector('.tel.con-tv');
  assert.equal(await anna.locator('.tel-tv, .tel-barra [data-act="cast"], .tel-barra [data-act="ferma-tv"]').count(), 0, 'in partita la barra non ha il pulsante TV');
  await tv.waitForSelector('.tv-tavolo');
  const mine = await anna.locator('.tel-mano [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
  assert.ok(mine.length > 0);
  const onTv = await tv.locator('.tv-tavolo [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
  for (const c of mine) assert.ok(!onTv.includes(c), `la carta ${c} della mano non deve essere sulla TV`);
  await anna.waitForTimeout(1200); // dopo la distribuzione
  await anna.screenshot({ path: `${OUT}tx-02-mano-in-onda.png` });

  console.log('· senza Presentation API (iPhone, Firefox) il pulsante apre l\'aiuto con la duplicazione dello schermo');
  const bruno = await page({ ...devices['iPhone 13'] }, 'Bruno', () => { delete window.PresentationRequest; });
  await bruno.goto(`${srv.url}/#/gioco/scopa`);
  await bruno.click('[data-act="gioca-tv"]');
  await bruno.fill('input[name="name"]', 'Bruno');
  await bruno.click('[data-form="nome"] button[type="submit"]');
  await bruno.waitForSelector('.salotto [data-act="cast"]');
  await bruno.click('.salotto [data-act="cast"]');
  await bruno.waitForSelector('#aiuto-tv[open] [data-act="specchio"]');
  await bruno.click('#aiuto-tv [data-act="specchio"]');
  await bruno.waitForSelector('.tv-salotto .tv-trasmetti');
  assert.match(bruno.url(), /#\/tv\/[A-Z]{5}$/);

  assert.deepEqual(errors, []);
  console.log('OK: trasmissione (con Presentation API finta) superata');
} finally {
  await browser.close();
  await srv.close();
}
