// Cattura schermate vere di Desco (TV e 4 telefoni, Briscola) ad alta risoluzione, con i rettangoli delle carte.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const REPO = '/home/user/simulatorhub/';
const { startDevServer } = await import(REPO + 'services/signal/src/dev-server.js');
const require = createRequire(REPO + 'x.js'); const pw = require('playwright');
const OUT = process.argv[2];
const srv = await startDevServer({ port: 0 }); const base = srv.url;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const browser = await pw.chromium.launch({ env });
const att = (p, ms) => p.waitForTimeout(ms);
const meta = { scatti: {}, giocate: [] };
async function pagina(tel){
  const ctx = await browser.newContext({ locale: 'it-IT', reducedMotion: 'reduce',
    ...(tel ? { viewport: { width: 400, height: 860 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent }
      : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 }) });
  await ctx.addInitScript(() => { try { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', giorno: '2026-12-20' })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch {} });
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.tv-passo small, .invita-codice span { visibility: hidden !important }'; document.head.appendChild(s); }));
  return ctx.newPage();
}
async function scatta(p, nome){ await p.screenshot({ path: join(OUT, nome + '.png') }); meta.scatti[nome] = true; }
const tv = await pagina(false);
await tv.goto(base + '/'); await att(tv, 2000); await scatta(tv, 'tv-inizio');
await tv.click('[data-act="schermo-tavolo"]'); await tv.waitForSelector('.tv-salotto'); await att(tv, 1500);
const code = new URL(tv.url()).hash.match(/tv\/([A-Z]{5})/)[1];
await scatta(tv, 'tv-codice');
const nomi = ['Giulia', 'Marco', 'Sara', 'Paolo'], tel = [];
for (const [i, n] of nomi.entries()){
  const p = await pagina(true); tel.push(p);
  await p.goto(`${base}/#/t/${code}`); await att(p, 1500);
  if (i === 0) await scatta(p, 'tel-nome-vuoto');
  await p.fill('input[name="name"]', n); await att(p, 300);
  if (i === 0) await scatta(p, 'tel-nome');
  await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); await att(p, 800);
  if (i === 0){
    await p.click('[data-act="cambia-gioco"]'); await att(p, 1200); await scatta(p, 'tel-giochi');
    await p.locator('[data-id="briscola"], [data-apri="briscola"]').first().click(); await att(p, 1200);
  } else { const pr = p.locator('[data-act="pronto"]'); if (await pr.count()) await pr.first().click(); }
}
await att(tv, 1500); await scatta(tv, 'tv-pronti'); await scatta(tel[0], 'tel-via');
await tel[0].click('[data-act="via"]:not([disabled])');
await tv.waitForSelector('.tv-tavolo', { timeout: 10000 }); await att(tv, 5000);
await scatta(tv, 'tv-0'); for (const [i, p] of tel.entries()) await scatta(p, `tel${i}-0`);
writeFileSync(join(OUT, 'tv-dom.html'), await tv.evaluate(() => document.querySelector('.tv-tavolo').outerHTML));
writeFileSync(join(OUT, 'tel-dom.html'), await tel[0].evaluate(() => document.querySelector('#app, body').innerHTML));
const rett = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, c: e.className, ow: e.offsetWidth, oh: e.offsetHeight, tr: getComputedStyle(e).transform, card: e.getAttribute('data-card') || '', k: e.getAttribute('data-play') || e.getAttribute('data-carta') || '' }; }), sel);
for (let n = 1; n <= 5; n++){
  let chi = -1;
  for (let k = 0; k < 40 && chi < 0; k++){ for (const [i, p] of tel.entries()) if (await p.getByText('Tocca a te', { exact: true }).count()){ chi = i; break; } if (chi < 0) await att(tv, 250); }
  if (chi < 0) break;
  const p = tel[chi];
  await scatta(tv, `tv-pre${n}`); for (const [i, q] of tel.entries()) await scatta(q, `tel${i}-pre${n}`);
  const c = p.locator('.tel-mano [data-play]:not([aria-disabled="true"])').nth(n === 1 ? 1 : 0);
  const key = await c.getAttribute('data-play');
  const r = await c.boundingBox();
  await c.screenshot({ path: join(OUT, `carta${n}.png`) });
  const tvPrima = await rett(tv, '.tv-tavolo [class*="carta"], .tv-tavolo [class*="card"]');
  await c.click({ position: { x: 7, y: 24 } }).catch(() => {}); await att(p, 150);
  const s = p.locator(`[data-play="${key}"].scelta`); if (await s.count()) await s.first().click({ position: { x: 7, y: 24 } }).catch(() => {});
  await att(tv, 320);
  const tvDopo = await rett(tv, '.tv-tavolo [class*="carta"], .tv-tavolo [class*="card"]');
  await scatta(tv, `tv-post${n}`); await scatta(p, `tel${chi}-post${n}`);
  meta.giocate.push({ n, chi, nome: nomi[chi], key, tel: r, tvPrima, tvDopo });
  console.log(n, nomi[chi], key);
  if (n === 1) writeFileSync(join(OUT, 'tv-dom1.html'), await tv.evaluate(() => document.querySelector('.tv-tavolo').outerHTML));
  if (n % 4 === 0){ await att(tv, 4500); await scatta(tv, 'tv-presa'); for (const [i, q] of tel.entries()) await scatta(q, `tel${i}-presa`); } else await att(tv, 800);
}
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
await browser.close(); srv.close?.(); process.exit(0);
