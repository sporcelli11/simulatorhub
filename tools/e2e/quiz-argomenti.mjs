// Il Quiz sul telefono e sulla TV, dal menu alla prima domanda: la scelta dell'argomento si vede prima del «Via!»?
// Uso: node tools/e2e/quiz-argomenti.mjs   (dopo npm run build). OUT=cartella per le schermate; ARGOMENTO=storia…; DIFFICOLTA=difficile…;
// LINGUA=en; TELEFONO='iPhone SE' | 'Pixel 7' …
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = `${(process.env.OUT || '/tmp/quiz').replace(/\/$/, '')}/`; mkdirSync(OUT, { recursive: true });
const EN = process.env.LINGUA === 'en', ARG = process.env.ARGOMENTO || null, NOME = process.env.NOME || 'quiz';
const srv = await startDevServer({ port: 0 }), b = await avvia(pw), errori = [];
const pagina = async (o) => { const c = await b.newContext({ ...o, ...(EN ? { locale: 'en-GB' } : {}) }); const p = await c.newPage(); p.on('pageerror', (e) => errori.push(e.message)); return p; };
try {
  const a = await pagina({ ...pw.devices[process.env.TELEFONO || 'Pixel 7'] });
  await a.goto(`${srv.url}${EN ? '/en/' : '/'}#/gioca`);
  await a.click('[data-apri="quiz"]'); await a.waitForTimeout(500);
  await a.screenshot({ path: `${OUT}${NOME}-1-foglio.png` });
  await a.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await a.fill('input[name="name"]', 'Anna'); await a.click('[data-form="nome"] button[type="submit"]');
  await a.waitForSelector('.salotto [data-act="via"]');
  for (let i = 0; i < 3; i++){ await a.locator('.posto-riga.libero [data-act="bot"][data-val="normale"]:visible').first().click(); await a.waitForTimeout(300); }
  const tv = await pagina({ viewport: { width: 1920, height: 1080 } });
  await tv.goto(`${srv.url}/#/tv/${new URL(a.url()).hash.match(/\/t\/([A-Z]{5})/)[1]}`);
  await tv.addStyleTag({ content: '.voce-muta { display: none !important; }' });   // sulla TV vera lo toglie un tocco su OK
  if (ARG){ await a.locator(`.salotto [data-opt="categoria"][data-val='"${ARG}"']`).first().click(); await a.waitForTimeout(400); }
  if (process.env.DIFFICOLTA){ await a.locator(`.salotto [data-opt="difficolta"][data-val='"${process.env.DIFFICOLTA}"']`).first().click(); await a.waitForTimeout(400); }
  await a.evaluate(() => scrollTo(0, 0)); await a.waitForTimeout(500);
  await a.screenshot({ path: `${OUT}${NOME}-2-tavolo.png` }); await a.screenshot({ path: `${OUT}${NOME}-2-tavolo-intero.png`, fullPage: true });
  await tv.screenshot({ path: `${OUT}${NOME}-2-tv.png` });
  await a.click('[data-act="via"]'); await a.waitForSelector('.qz-btn', { timeout: 20000 }); await a.waitForTimeout(2500);
  await a.screenshot({ path: `${OUT}${NOME}-3-domanda.png` }); await tv.screenshot({ path: `${OUT}${NOME}-3-tv.png` });
  await a.locator('.qz-btn').first().click(); await a.waitForSelector('.qz-btn.qz-giusta', { timeout: 30000 }); await a.waitForTimeout(1500);
  await a.screenshot({ path: `${OUT}${NOME}-4-risposta.png` }); await tv.screenshot({ path: `${OUT}${NOME}-4-tv.png` });
  if (errori.length) throw new Error(errori.join('\n'));
  console.log('ok', NOME);
} catch (e){ console.error('ERRORE', e.message); process.exitCode = 1; } finally { await b.close(); await srv.close?.(); process.exit(); }
