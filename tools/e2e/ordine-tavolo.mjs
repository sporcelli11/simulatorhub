import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const OUT = process.argv[2]; await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const ctx = async (w, h) => { const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); await c.clock.setFixedTime(new Date('2026-06-15T10:00:00')); return c; };
const shot = async (p, n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${n}.png` }); };
async function apri(p, gioco, modo, nome){
  await p.goto(`${srv.url}/#/gioca`); await p.click(`[data-apri="${gioco}"]`); await p.click(`#foglio-modi [data-act="modo-gioco"][data-modo="${modo}"]`);
  await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]');
  await p.waitForSelector('.salotto [data-act="via"]');
}
try {
  for (const [w, h, suf] of [[412, 915, ''], [360, 640, '-piccolo']]){
    const c = await ctx(w, h); const p = await c.newPage();
    await apri(p, 'scopa', 'computer', 'Gg'); await p.waitForSelector('.salotto .chip-livello'); await shot(p, `solo-scopa${suf}`);
    await c.close();
  }
  const ca = await ctx(412, 915), cb = await ctx(412, 915);
  const a = await ca.newPage(); await apri(a, 'briscola', 'amici', 'Anna');
  await shot(a, 'amici-vuoto');
  const code = new URL(a.url()).hash.match(/#\/t\/([A-Z]{5})/)[1];
  const b = await cb.newPage(); await b.goto(`${srv.url}/#/t/${code}`); await b.waitForSelector('[data-form="nome"]');
  await b.fill('input[name="name"]', 'Bruno'); await b.click('[data-form="nome"] button[type="submit"]');
  await b.waitForSelector('.salotto'); await a.waitForTimeout(400);
  await shot(a, 'amici-capo'); await shot(b, 'amici-ospite');
} finally { await browser.close(); await srv.close?.(); process.exit(0); }
