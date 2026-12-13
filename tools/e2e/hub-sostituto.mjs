// Prova nel browser (L1): computer al posto di chi manca (G13, voce 6 passo 2). Anna (capotavola) sceglie la Briscola
// e nel foglio delle regole «Se qualcuno si scollega: Dopo un minuto gioca il computer». Bruno si scollega (la sua
// pagina va altrove): dopo 60 s la TV e il telefono di Anna scrivono «Gioca il computer» accanto a Papà e la partita va
// avanti da sola ai turni di Bruno. Bruno torna con lo stesso telefono: riprende il posto e l'etichetta sparisce.
// Uso: npx vite build && node tools/e2e/hub-sostituto.mjs (dura poco più di un minuto e mezzo).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(playwright);
const errors = [];
const page = async (opts, label) => {
  const p = await (await browser.newContext(opts)).newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); });
  return p;
};
const shot = async (p, name) => { await p.waitForTimeout(450); return p.screenshot({ path: `${OUT}hub-sostituto-${name}.png` }); };
const step = (s) => console.log('·', s);
const testoTv = (tv) => tv.evaluate(() => document.querySelector('.tv-tavolo')?.textContent || '');
async function giocaCarta(p){
  const card = p.locator('[data-play]:not([aria-disabled="true"]):not([disabled])').first();
  if (!await card.count()) return false;
  const id = await card.getAttribute('data-play');
  await card.click().catch(() => {});
  await p.waitForTimeout(80);
  const scelta = p.locator(`[data-play="${id}"].scelta`);
  if (await scelta.count()) await scelta.click().catch(() => {});
  return true;
}

try {
  const code = (await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json()).code;
  const url = `${srv.url}/#/t/${code}`;
  step('Anna e Bruno al tavolo, la TV collegata');
  const anna = await page({ ...devices['Pixel 7'] }, 'anna');
  await anna.goto(url); await anna.click('[data-act="nome-pronto"][data-nome="Mamma"]');
  await anna.waitForSelector('.salotto [data-act="cambia-nome"]');
  const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'tv');
  await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-seduti .membri li');
  const bruno = await page({ ...devices['Pixel 7'] }, 'bruno');
  await bruno.goto(url); await bruno.click('[data-act="nome-pronto"][data-nome="Papà"]');
  await tv.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 2);

  step('Anna sceglie la Briscola e «Dopo un minuto gioca il computer»; «Aspettiamo» è la scelta di base');
  await anna.click('.salotto [data-act="cambia-gioco"]'); await anna.waitForSelector('#foglio-giochi[open] [data-act="gioco"][data-id="briscola"]');
  await anna.click('#foglio-giochi [data-act="gioco"][data-id="briscola"]');
  await anna.waitForSelector('.salotto [data-act="regole-tavolo"]');
  await anna.click('.salotto [data-act="regole-tavolo"]'); await anna.waitForSelector('#foglio-regole[open] [data-k="opt-sostituto"]');
  assert.equal(await anna.getAttribute('#foglio-regole [data-act="sostituto"][data-val="no"]', 'aria-checked'), 'true', 'spenta per base');
  await anna.click('#foglio-regole [data-act="sostituto"][data-val="si"]');
  await anna.waitForSelector('#foglio-regole [data-act="sostituto"][data-val="si"][aria-checked="true"]');
  await shot(anna, '1-scelta');
  await anna.keyboard.press('Escape');
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  await anna.click('[data-act="via"]');
  await anna.waitForSelector('.tel-mano [data-play]'); await bruno.waitForSelector('.tel-mano [data-play]');

  step('Bruno se ne va: prima «Scollegato», dopo 60 s «Gioca il computer»');
  await bruno.goto('about:blank');
  const lasciato = Date.now();
  await tv.waitForFunction(() => /Scollegato/.test(document.querySelector('.tv-tavolo')?.textContent || ''), null, { timeout: 8000 });
  assert.doesNotMatch(await testoTv(tv), /Gioca il computer/);
  await tv.waitForFunction(() => /Papà\s*Gioca il computer/.test(document.querySelector('.tv-tavolo')?.textContent || ''), null, { timeout: 75000 });
  const dopo = (Date.now() - lasciato) / 1000;
  assert.ok(dopo >= 58, `non prima di un minuto (${dopo} s)`);
  await anna.waitForFunction(() => /Papà\s*Gioca il computer/.test(document.querySelector('.tel-tavolo')?.textContent || ''), null, { timeout: 5000 });
  assert.doesNotMatch(await testoTv(tv), /Papà\s*Scollegato/, 'l’etichetta prende il posto di «Scollegato»');
  await shot(tv, '2-tv'); await shot(anna, '3-telefono');

  step('la partita va avanti: Anna gioca, il computer risponde per Papà');
  const prese = async () => anna.evaluate(() => document.querySelectorAll('.tel-mano [data-play]').length);
  let giocate = 0;
  for (let i = 0; i < 60 && giocate < 3; i++){
    if (await giocaCarta(anna)) giocate++;
    await anna.waitForTimeout(700);
  }
  assert.ok(giocate >= 3, `Anna ha giocato ${giocate} carte: il turno torna a lei, quindi il computer gioca per Papà`);
  assert.ok(await prese() >= 0);

  step('Papà torna con lo stesso telefono: riprende il posto, l’etichetta sparisce');
  await bruno.goto(url);
  await bruno.waitForSelector('.tel-mano', { timeout: 15000 });
  await tv.waitForFunction(() => !/Papà\s*Gioca il computer/.test(document.querySelector('.tv-tavolo')?.textContent || ''), null, { timeout: 8000 });
  await bruno.waitForFunction(() => !/Gioca il computer/.test(document.body.textContent), null, { timeout: 5000 });
  await shot(bruno, '4-ritorno');

  const real = errors.filter((e) => !/WebSocket connection|404|Failed to load resource/.test(e));
  assert.deepEqual(real, [], 'nessun errore nelle pagine');
  console.log('OK: computer al posto di chi manca');
} finally { await browser.close(); await srv.close(); }
