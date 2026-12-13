// Schermate per la pagina prima/dopo dei ritocchi del 10/12 (Home, presa della Scopa, conti ai posti), 411×891 come il
// telefono dell'utente. node tools/e2e/ritocchi-telefono.mjs <cartella dist> <cartella delle immagini>
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const DIST = resolve(process.argv[2]), OUT = process.argv[3]; await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0, dist: DIST });
const browser = await avvia(pw);
try {
  const c = await browser.newContext({ viewport: { width: 411, height: 891 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await c.newPage();
  await p.goto(`${srv.url}/#/`); await p.waitForSelector('.striscia'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('.striscia').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/home.png` });
  await p.goto(`${srv.url}/#/gioca`); await p.click('[data-apri="scopa"]'); await p.click('#foglio-modi [data-act="modo-gioco"][data-modo="computer"]');
  await p.fill('input[name="name"]', 'Gg'); await p.click('[data-form="nome"] button[type="submit"]');
  await p.waitForSelector('.salotto [data-act="via"]');
  const bot = p.locator('.salotto [data-act="bot"]'); if (await bot.count()) { await bot.first().click(); await p.waitForTimeout(300); }
  await p.click('.salotto [data-act="via"]');
  await p.waitForSelector('.sc-tavola', { timeout: 20000 }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/tavolo.png` });
  // la prima presa che si vede: la misura di quanto resta in vista
  const t0 = Date.now(); let presa = false;
  while (Date.now() - t0 < 90000){
    if (await p.locator('.sc-con-mossa').count()){
      const a = Date.now(); await p.screenshot({ path: `${OUT}/presa.png` });
      await p.waitForSelector('.sc-con-mossa', { state: 'detached', timeout: 10000 }); console.log('presa in vista circa', Date.now() - a, 'ms'); presa = true; break;
    }
    const mia = p.locator('.tel-mano .mano button.carta:not([disabled])');
    if (await mia.count()) { await mia.first().click(); await p.waitForTimeout(150); if (await mia.count()) await mia.first().click().catch(() => {}); const g = p.locator('.sc-gruppo'); if (await g.count()) await g.first().click(); }
    await p.waitForTimeout(100);
  }
  if (!presa) console.log('nessuna presa vista');
} finally { await browser.close(); await srv.close?.(); process.exit(0); }
