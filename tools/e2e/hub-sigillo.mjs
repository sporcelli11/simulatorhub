// Prova nel browser (L1): mazzo sigillato (G13, «proposta A»). Anna al telefono e un computer giocano una Briscola
// fino in fondo (al meglio di 3, con «Dai le carte» fra le smazzate), con la TV collegata. Al «Via!» il telefono manda
// il suo numero: si misura quanto dura l'attesa. In partita le 8 cifre dell'impronta sono le stesse nel menu «⋯» del
// telefono e nell'angolo della TV. A partita finita «Controlla» apre il foglio «Controlla la partita»: tre spunte
// (impronta, carte date, risultato), le carte date e il numero di partenza.
// Uso: npx vite build && node tools/e2e/hub-sigillo.mjs (dura un paio di minuti: il computer aspetta prima di giocare).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(playwright);
const errors = [];
const page = async (opts, label) => {
  const p = await (await browser.newContext({ reducedMotion: 'reduce', ...opts })).newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); });
  return p;
};
const shot = async (p, name) => { await p.waitForTimeout(300); return p.screenshot({ path: `${OUT}hub-sigillo-${name}.png` }); };
const step = (s) => console.log('·', s);
async function giocaCarta(p){
  const card = p.locator('.tel-mano [data-play]:not([aria-disabled="true"]):not([disabled])').first();
  if (!await card.count()) return false;
  const id = await card.getAttribute('data-play');
  await card.click().catch(() => {});
  await p.waitForTimeout(60);
  const scelta = p.locator(`[data-play="${id}"].scelta`);
  if (await scelta.count()) await scelta.click().catch(() => {});
  return true;
}

try {
  const code = (await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json()).code;
  const url = `${srv.url}/#/t/${code}`;
  step('Anna al tavolo, la TV collegata, la Briscola e un computer');
  const anna = await page({ ...devices['Pixel 7'] }, 'anna');
  await anna.goto(url); await anna.click('[data-act="nome-pronto"][data-nome="Mamma"]');
  await anna.waitForSelector('.salotto [data-act="cambia-nome"]');
  const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'tv');
  await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-seduti .membri li');
  await anna.click('.salotto [data-act="cambia-gioco"]'); await anna.waitForSelector('#foglio-giochi[open] [data-act="gioco"][data-id="briscola"]');
  await anna.click('#foglio-giochi [data-act="gioco"][data-id="briscola"]');
  await anna.waitForSelector('.salotto [data-act="regole-tavolo"]');
  await anna.locator('.posto-riga.libero [data-act="bot"]:visible').first().click();
  await anna.waitForSelector('.salotto .chip-livello');
  await anna.click('.salotto .chip-livello'); await anna.click('#foglio-computer [data-act="bot-livello"][data-val="facile"]');
  await anna.waitForSelector('#foglio-computer [data-val="facile"][aria-checked="true"]');
  await tv.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 2);
  await anna.keyboard.press('Escape');

  step('«Via!»: il telefono manda il suo numero, la partita parte senza aspettare la fine dell’attesa');
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  const t0 = Date.now();
  await anna.click('[data-act="via"]');
  await anna.waitForSelector('.tel-mano [data-play]', { timeout: 10000 });
  const attesa = Date.now() - t0;
  console.log(`  dal tocco su «Via!» alle carte in mano: ${attesa} ms (attesa massima del tavolo 1500 ms)`);
  const salvato = await anna.evaluate(() => JSON.parse(sessionStorage.getItem('desco.sigillo') || '{}'));
  const imp = Object.keys(salvato)[0];
  assert.match(imp || '', /^[0-9a-f]{64}$/, 'il telefono tiene l’impronta intera in sessionStorage');
  assert.match(salvato[imp].numero, /^[0-9a-f]{32}$/, 'e il suo numero');
  const corta = `${imp.slice(0, 4)} ${imp.slice(4, 8)}`;

  step('le 8 cifre: nell’angolo della TV e nel menu «⋯» del telefono');
  await tv.waitForSelector('.tv-impronta');
  assert.equal((await tv.textContent('.tv-impronta .dato-codice span[aria-hidden="true"], .tv-impronta .dato-codice > span')).trim(), corta);
  await shot(tv, '1-tv');
  await anna.click('[data-act="menu-tavolo"]');
  await anna.waitForSelector('#menu-tavolo[open] .voce-impronta');
  assert.match(await anna.textContent('#menu-tavolo .voce-impronta'), new RegExp(corta));
  await shot(anna, '2-menu');
  await anna.keyboard.press('Escape');
  await anna.waitForFunction(() => !document.querySelector('#menu-tavolo[open]'));

  step('Anna gioca fino in fondo (le smazzate, con «Dai le carte»)');
  const fine = Date.now() + 600000;
  let giocate = 0, date = 0;
  while (!await anna.locator('.tel-fine').count()){
    assert.ok(Date.now() < fine, 'la partita non finisce');
    const avanti = anna.locator('[data-act="avanti"]:visible');
    if (await avanti.count()){ await avanti.first().click().catch(() => {}); date++; await anna.waitForTimeout(150); continue; }
    if (await giocaCarta(anna)) giocate++;
    await anna.waitForTimeout(250);
  }
  console.log(`  ${giocate} tocchi sulle carte di Anna, ${date} volte «Dai le carte»`);
  const mie = await anna.evaluate((k) => JSON.parse(sessionStorage.getItem('desco.sigillo'))[k].mie.length, imp);
  assert.ok(mie >= 3, `il telefono ha annotato le carte avute in mano (${mie})`);
  // le impronte delle viste del suo posto: il rigioco deve contenerle tutte (controlla() in sigillo.js)
  const viste = await anna.evaluate((k) => JSON.parse(sessionStorage.getItem('desco.sigillo'))[k].viste.length, imp);
  assert.ok(viste >= 20, `il telefono ha tenuto le viste del suo posto (${viste})`);
  console.log(`  ${viste} viste tenute dal telefono`);

  step('«Controlla»: il foglio «Controlla la partita» con tre spunte, le carte date, il numero di partenza');
  await anna.waitForSelector('[data-act="controlla"]');
  await anna.click('[data-act="controlla"]');
  await anna.waitForSelector('#foglio-controlla[open] .controlli');
  const foglio = await anna.evaluate(() => {
    const d = document.querySelector('#foglio-controlla');
    return { si: d.querySelectorAll('.controllo:not(.no)').length, no: d.querySelectorAll('.controllo.no').length,
      righe: [...d.querySelectorAll('.controllo')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
      carte: d.querySelectorAll('.controllo-carte .carta').length, smazzate: d.querySelectorAll('.controllo-carte details').length,
      numero: d.querySelector('.controllo-numero')?.textContent.replace(/\s+/g, ' ').trim() || '', titolo: d.querySelector('h2')?.textContent,
      largo: d.scrollWidth <= d.clientWidth + 1 };
  });
  console.log(`  ${foglio.righe.join(' | ')}`);
  assert.equal(foglio.titolo, 'Controlla la partita');
  assert.equal(foglio.si, 3, 'tre spunte');
  assert.equal(foglio.no, 0);
  assert.match(foglio.righe[0], new RegExp(`Impronta ${corta}, la stessa dell’inizio della partita.`));
  assert.ok(foglio.smazzate >= 2 && foglio.carte >= foglio.smazzate * 7, `le carte date: ${foglio.carte} in ${foglio.smazzate} smazzate`);
  assert.match(foglio.numero, /^Numero di partenza\s*[0-9a-f]{8}( [0-9a-f]{8}){3}$/);
  assert.ok(foglio.largo, 'il foglio non va oltre il lato dello schermo');
  await shot(anna, '3-controlla');
  await anna.evaluate(() => { const d = document.querySelector('#foglio-controlla'); d.scrollTop = d.scrollHeight; });
  await shot(anna, '4-controlla-giu');

  const real = errors.filter((e) => !/WebSocket connection|404|Failed to load resource/.test(e));
  assert.deepEqual(real, [], 'nessun errore nelle pagine');
  console.log(`OK: mazzo sigillato (attesa del via ${attesa} ms, ${foglio.smazzate} smazzate controllate)`);
} finally { await browser.close(); await srv.close(); }
