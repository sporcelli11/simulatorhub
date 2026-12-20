// Cattura schermate vere della Tombola (TV e 4 telefoni): il banco (Giulia) estrae, gli altri segnano da soli.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const REPO = '/home/user/simulatorhub/';
const { startDevServer } = await import(REPO + 'services/signal/src/dev-server.js');
const require = createRequire(REPO + 'x.js'); const pw = require('playwright');
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 }); const base = srv.url;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const browser = await pw.chromium.launch({ env });
const att = (p, ms) => p.waitForTimeout(ms);
const meta = { scatti: [] };
async function pagina(tel){
  const ctx = await browser.newContext({ locale: 'it-IT', reducedMotion: 'reduce',
    ...(tel ? { viewport: { width: 400, height: 860 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent }
      : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 }) });
  await ctx.addInitScript(() => { try { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', giorno: '2026-12-20' })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch {} });
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.tv-passo small, .invita-codice span { visibility: hidden !important }'; document.head.appendChild(s); }));
  return ctx.newPage();
}
async function scatta(p, nome){ await p.screenshot({ path: join(OUT, nome + '.png') }); meta.scatti.push(nome); }
const tv = await pagina(false);
await tv.goto(base + '/'); await att(tv, 2000);
await tv.click('[data-act="schermo-tavolo"]'); await tv.waitForSelector('.tv-salotto'); await att(tv, 1500);
const code = new URL(tv.url()).hash.match(/tv\/([A-Z]{5})/)[1];
const nomi = ['Giulia', 'Marco', 'Sara', 'Paolo'], tel = [];
for (const [i, n] of nomi.entries()){
  const p = await pagina(true); tel.push(p);
  await p.goto(`${base}/#/t/${code}`); await att(p, 1500);
  await p.fill('input[name="name"]', n); await att(p, 300);
  await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); await att(p, 800);
  if (i === 0){
    await p.click('[data-act="cambia-gioco"]'); await att(p, 1200); await scatta(p, 'g-giochi');
    await p.locator('[data-id="tombola"], [data-apri="tombola"]').first().click(); await att(p, 1200);
  } else { const pr = p.locator('[data-act="pronto"]'); if (await pr.count()) await pr.first().click(); }
}
await att(tv, 1500); await scatta(tv, 'tv-pronti'); await scatta(tel[0], 'g-via');
await tel[0].click('[data-act="via"]:not([disabled])');
await tv.waitForSelector('.tv-tavolo', { timeout: 10000 }); await att(tv, 4000);
await scatta(tv, 'tv-0'); for (const [i, p] of tel.entries()) await scatta(p, `tel${i}-0`);
const FERMI = new Set([1, 2, 3, 6, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90]);
for (let n = 1; n <= 90; n++){
  const b = tel[0].locator('[data-act="estrai"]');
  if (!(await b.count())) { await att(tv, 1500); if (!(await b.count())) break; }
  await b.first().click(); await att(tv, 1300);
  if (FERMI.has(n)) { await scatta(tv, `tv-${n}`); for (const [i, p] of tel.entries()) await scatta(p, `tel${i}-${n}`); }
}
await att(tv, 2500); await scatta(tv, 'tv-fine'); for (const [i, p] of tel.entries()) await scatta(p, `tel${i}-fine`);
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
await browser.close(); await srv.close?.(); process.exit(0);
