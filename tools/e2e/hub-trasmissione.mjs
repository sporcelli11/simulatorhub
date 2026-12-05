// Prova nel browser della trasmissione sulla TV (L1), con una Presentation API finta: Chromium senza Chromecast non
// trova schermi, quindi qui si sostituisce PresentationRequest con un oggetto che «si collega» subito.
// Controlla: dal tavolo «Collega la TV» apre la pagina giusta (#/tv/CODE); quando la TV è collegata il passo si chiude
// («TV collegata», 08 S10-S11); durante la partita la mano resta sul telefono e la TV non mostra mani; se la barra della
// partita ha ancora il pulsante TV (prima di B2) «In onda» e «Ferma»; la pagina ricevente
// (navigator.presentation.receiver) non mostra i comandi di duplicazione; «Usa questo schermo come tavolo» con due
// telefoni: chi lo usa lascia il posto, l'altro diventa subito capotavola e la partita parte senza fantasma (#4).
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
// L'ultimo stato del tavolo che arriva alla pagina (per controllare chi è seduto senza leggerlo dallo schermo)
const SPIA_STATO = () => {
  const WS = window.WebSocket;
  window.WebSocket = class extends WS {
    constructor(...a){ super(...a); this.addEventListener('message', (e) => { try { const m = JSON.parse(e.data); if (m.t === 'stato') window.__stato = m; } catch { /* ping */ } }); }
  };
};
const SENZA_TRASMISSIONE = () => { delete window.PresentationRequest; };
const FAKE_RECEIVER = () => {
  Object.defineProperty(navigator, 'presentation', { value: { receiver: { connectionList: Promise.resolve({ connections: [] }) } }, configurable: true });
};

const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const errors = [];
const page = async (opts, label, init) => {
  const ctx = await browser.newContext(opts);
  for (const f of [init].flat()) if (f) await ctx.addInitScript(f);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  return p;
};
/** Con la TV: #/modo/tv, poi il gioco nel catalogo apre subito il tavolo (08 S8); il codice dall'indirizzo (R4). */
async function apriConTv(p, id, nome){
  await p.goto(`${srv.url}/#/modo/tv`);
  await p.click(`[data-apri="${id}"]`);
  await p.fill('input[name="name"]', nome);
  await p.click('[data-form="nome"] button[type="submit"]');
  await p.waitForSelector('.salotto [data-act="cast"]');
  return new URL(p.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
}
try {
  console.log('· dal tavolo: «Collega la TV» → la TV apre la pagina del tavolo; collegata, il passo si chiude');
  const anna = await page({ ...devices['Pixel 7'] }, 'Anna', FAKE_SENDER);
  const code = await apriConTv(anna, 'briscola', 'Anna');
  assert.ok(code, `rotta inattesa ${anna.url()}`);
  await anna.click('.salotto [data-act="cast"]');
  await anna.waitForFunction(() => window.__aperti?.length > 0);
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
  await anna.waitForFunction(() => !document.querySelector('.salotto [data-act="cast"]') && /TV collegata/.test(document.querySelector('.salotto').textContent), null, { timeout: 3000 });

  console.log('· in partita: la mano resta sul telefono, la TV non mostra mani');
  if (!await anna.locator('[data-act="bot"][data-val="normale"]:visible').count()){
    await anna.click('[data-act="foglio-computer"]'); await anna.waitForSelector('dialog[open] [data-act="bot"][data-val="normale"]');
  }
  await anna.locator('[data-act="bot"][data-val="normale"]:visible').first().click();
  await anna.keyboard.press('Escape');
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
  await anna.click('[data-act="via"]');
  await anna.waitForSelector('.tel-mano [data-play]');
  await tv.waitForSelector('.tv-tavolo');
  const mine = await anna.locator('.tel-mano [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
  assert.ok(mine.length > 0);
  const onTv = await tv.locator('.tv-tavolo [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
  for (const c of mine) assert.ok(!onTv.includes(c), `la carta ${c} della mano non deve essere sulla TV`);
  await anna.waitForTimeout(1200); // dopo la distribuzione
  await anna.screenshot({ path: `${OUT}tx-02-mano-in-onda.png` });

  if (await anna.locator('.tel-tv').count()){
    console.log('· barra della partita con il pulsante TV (prima di B2): «In onda», poi «Ferma» chiude la trasmissione');
    await anna.waitForSelector('.tel-tv.acceso');
    await anna.click('.tel-tv.acceso');
    await anna.waitForSelector('.tel-tv:not(.acceso)');
  } else console.log('· barra della partita senza pulsante TV (08 S20, B2)');

  console.log('· senza Presentation API (iPhone, Firefox) il pulsante apre l\'aiuto con la duplicazione dello schermo');
  const bruno = await page({ ...devices['iPhone 13'] }, 'Bruno', SENZA_TRASMISSIONE);
  const codeB = await apriConTv(bruno, 'scopa', 'Bruno');
  const carla = await page({ ...devices['iPhone 13'] }, 'Carla', [SENZA_TRASMISSIONE, SPIA_STATO]);
  await carla.goto(`${srv.url}/#/t/${codeB}`);
  await carla.fill('input[name="name"]', 'Carla');
  await carla.click('[data-form="nome"] button[type="submit"]');
  await carla.waitForSelector('.salotto');
  assert.equal(await carla.locator('[data-act="via"]').count(), 0, 'il via lo dà Bruno, il capotavola');
  await bruno.click('.salotto [data-act="cast"]');
  await bruno.waitForSelector('#aiuto-tv[open] [data-act="specchio"]');

  console.log('· «Usa questo schermo come tavolo»: Bruno lascia il posto, Carla è subito capotavola e dà il via senza fantasma (#4)');
  await bruno.click('#aiuto-tv [data-act="specchio"]');
  await bruno.waitForSelector('.tv-salotto .tv-trasmetti');
  assert.match(bruno.url(), new RegExp(`#/tv/${codeB}$`));
  assert.equal(await bruno.locator('.tv-mie').count(), 0, '«Le mie carte» sparisce: questo schermo è il tavolo');
  await bruno.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 1, null, { timeout: 5000 });
  assert.match(await bruno.textContent('.tv-passi'), /Carla dà il via/);
  // il ruolo passa subito (non dopo i 60 s del capotavola assente): il «Via!» compare sul telefono di Carla
  await carla.waitForSelector('[data-act="via"]', { timeout: 5000 });
  if (!await carla.locator('[data-act="bot"][data-val="normale"]:visible').count()){
    await carla.click('[data-act="foglio-computer"]'); await carla.waitForSelector('dialog[open] [data-act="bot"][data-val="normale"]');
  }
  await carla.locator('[data-act="bot"][data-val="normale"]:visible').first().click();
  await carla.keyboard.press('Escape');
  await carla.waitForFunction(() => !document.querySelector('dialog[open]'));
  await carla.waitForSelector('[data-act="via"]:not([disabled])', { timeout: 5000 });
  await carla.click('[data-act="via"]');
  await carla.waitForSelector('.tel-mano [data-play]');
  await bruno.waitForSelector('.tv-tavolo');
  const st = await carla.evaluate(() => window.__stato);
  assert.equal(st.table.phase, 'partita');
  assert.deepEqual(st.table.members.map((m) => m.name).sort(), ['Carla', 'Nonna Ada'], 'al tavolo solo Carla e il computer');
  assert.ok(st.table.members.every((m) => m.seat != null && m.on), 'ogni posto è di un giocatore collegato o del computer');
  assert.ok(!/Bruno/.test(await bruno.textContent('.tv-gioco')), 'sulla TV nessun posto per Bruno');
  assert.equal(await bruno.locator('.tv-mie').count(), 0);
  await carla.waitForTimeout(1200); // dopo la distribuzione
  await bruno.setViewportSize({ width: 844, height: 390 });   // l'iPhone girato, come chiede la pagina della TV
  await bruno.waitForTimeout(450);
  await bruno.screenshot({ path: `${OUT}tx-03-specchio-tv.png` });

  console.log('· in partita chi è seduto non lascia il posto: il pulsante dice «Prima finisci la partita»');
  // lo stesso aiuto che apre «Ricollega la TV» (striscia e menu ⋯ del capotavola) su un telefono senza trasmissione
  await carla.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'cast'; document.body.append(b); b.click(); b.remove(); });
  await carla.waitForSelector('#aiuto-tv[open]');
  assert.equal(await carla.locator('#aiuto-tv [data-act="specchio"]').count(), 0);
  const fermo = carla.locator('#aiuto-tv button[disabled]', { hasText: 'Prima finisci la partita' });
  assert.equal(await fermo.count(), 1);
  await fermo.scrollIntoViewIfNeeded();
  await carla.screenshot({ path: `${OUT}tx-04-specchio-in-partita.png` });
  await carla.keyboard.press('Escape');
  assert.match(carla.url(), new RegExp(`#/t/${codeB}$`), 'Carla resta al suo posto');

  assert.deepEqual(errors, []);
  console.log('OK: trasmissione (con Presentation API finta) superata');
} finally {
  await browser.close();
  await srv.close();
}
