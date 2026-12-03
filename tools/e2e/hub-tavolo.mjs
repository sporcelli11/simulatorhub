// Prova nel browser (L1) del Gaming Hub: una TV e due telefoni giocano una briscola intera, poi una tombola.
// Uso: npm run e2e:hub (costruisce le pagine, avvia il server di sviluppo, salva gli screenshot in tools/e2e/out/).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const errors = [];
const page = async (opts, label) => {
  const ctx = await browser.newContext(opts);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); });
  return p;
};
const shot = (p, name) => p.screenshot({ path: `${OUT}hub-${name}.png` });
const step = (s) => console.log('·', s);
try {
  const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'tv');
  const anna = await page({ ...devices['Pixel 7'] }, 'anna');
  const bruno = await page({ ...devices['iPhone 13'] }, 'bruno');

  step('catalogo sul telefono e sulla TV');
  await anna.goto(srv.url); await anna.waitForSelector('.gioco-carta');
  await shot(anna, '01-home-telefono');
  await tv.goto(srv.url); await tv.waitForSelector('.gioco-carta'); await shot(tv, '02-home-tv');
  await anna.click('[data-game="briscola"]'); await anna.waitForSelector('dialog[open]'); await shot(anna, '03-scheda');
  await anna.keyboard.press('Escape');

  step('la TV apre il tavolo e mostra codice e QR');
  await tv.click('[data-act="apri-tv"]');
  await tv.waitForSelector('.tv-codice');
  const code = (await tv.textContent('.tv-codice')).trim();
  assert.match(code, /^[A-HJ-NP-Z]{5}$/);

  step('due telefoni entrano con il codice e il nome');
  await anna.fill('input[name="code"]', code.toLowerCase()); await anna.click('[data-form="codice"] button[type="submit"]');
  await anna.fill('input[name="name"]', 'Anna'); await anna.click('[data-form="nome"] button[type="submit"]');
  await anna.waitForSelector('.salotto');
  await bruno.goto(`${srv.url}/#/t/${code}`);
  await bruno.fill('input[name="name"]', 'Bruno'); await bruno.click('[data-form="nome"] button[type="submit"]');
  await bruno.waitForSelector('.salotto');
  await tv.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 2);
  assert.equal(await bruno.locator('[data-act="via"]').count(), 0, 'solo il capotavola dà il via');

  step('il capotavola sceglie la briscola e dà il via');
  await anna.click('[data-act="gioco"][data-id="briscola"]');
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  await shot(anna, '04-salotto-telefono'); await tv.waitForFunction(() => document.querySelector('.tv-gioco b')); await shot(tv, '05-salotto-tv');
  await anna.click('[data-act="via"]');
  await tv.waitForSelector('.bt'); await anna.waitForSelector('.mano .carta'); await bruno.waitForSelector('.mano .carta');
  assert.equal(await tv.locator('.mano').count(), 0, 'la TV non mostra mani');
  assert.equal(await anna.locator('.mano .carta').count(), 3);

  step('si gioca fino alla fine (doppio tocco per giocare una carta)');
  let shots = 0;
  for (let i = 0; i < 200; i++){
    if (await tv.locator('.tv-fine').count()) break;
    for (const p of [anna, bruno]){
      const card = p.locator('.mano .carta.gioca').first();
      if (await card.count()){
        await card.click(); await p.locator('.mano .carta.scelta').click();
        if (shots === 2){ await shot(p, '06-mano-telefono'); await tv.waitForTimeout(120); await shot(tv, '07-tavolo-tv'); }
        shots++;
      }
    }
    await tv.waitForTimeout(160);
  }
  await tv.waitForSelector('.tv-fine', { timeout: 15000 });
  const points = await tv.$$eval('.fine-punti b', (els) => els.map((e) => Number(e.textContent)));
  assert.equal(points.reduce((a, b) => a + b, 0), 120, 'i punti in tutto sono 120');
  await shot(tv, '08-fine-tv'); await anna.waitForSelector('.tel-fine'); await shot(anna, '09-fine-telefono');

  step('rientro: Bruno ricarica la pagina e ritrova il suo posto');
  await bruno.reload(); await bruno.waitForSelector('.tel-fine');

  step('cambio gioco: tombola, il banco estrae');
  await anna.click('[data-act="salotto"]'); await anna.waitForSelector('.salotto');
  await anna.click('[data-act="gioco"][data-id="tombola"]'); await anna.waitForSelector('.pillola.attiva[data-id="tombola"]');
  await anna.click('[data-act="via"]');
  await anna.waitForSelector('[data-act="estrai"]'); await bruno.waitForSelector('.cartella');
  assert.equal(await bruno.locator('[data-act="estrai"]').count(), 0);
  for (let i = 0; i < 24; i++){ await anna.click('[data-act="estrai"]'); await anna.waitForTimeout(40); }
  await tv.waitForFunction(() => document.querySelectorAll('.tb-n.uscito').length === 24);
  await shot(tv, '10-tombola-tv'); await shot(bruno, '11-tombola-telefono');
  for (let i = 0; i < 70; i++){ if (await anna.locator('[data-act="estrai"]').count() === 0) break; await anna.click('[data-act="estrai"]'); await anna.waitForTimeout(25); }
  await tv.waitForSelector('.tv-fine'); await shot(tv, '12-tombola-fine');

  step('da soli contro il computer');
  const solo = await page({ ...devices['Pixel 7'] }, 'solo');
  await solo.goto(srv.url); await solo.click('[data-game="briscola"]'); await solo.click('[data-act="gioca-solo"]');
  await solo.fill('input[name="name"]', 'Carla'); await solo.click('[data-form="nome"] button[type="submit"]');
  await solo.waitForSelector('.mano .carta', { timeout: 8000 });
  for (let i = 0; i < 600; i++){
    if (await solo.locator('.tel-fine').count()) break;
    const card = solo.locator('.mano .carta.gioca').first();
    if (await card.count()){ await card.click(); await solo.locator('.mano .carta.scelta').click(); }
    await solo.waitForTimeout(250);
  }
  await solo.waitForSelector('.tel-fine', { timeout: 20000 }); await shot(solo, '13-solo-fine');

  step('tavolo inesistente');
  await solo.goto(`${srv.url}/#/t/ZZZZZ`); await solo.reload(); await solo.waitForSelector('text=Tavolo non trovato');

  const real = errors.filter((e) => !/WebSocket connection|404|Failed to load resource/.test(e));
  assert.deepEqual(real, [], 'nessun errore nelle pagine');
  console.log('OK: Gaming Hub, prova nel browser superata');
} finally { await browser.close(); await srv.close(); }
