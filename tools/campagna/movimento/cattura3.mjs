// Schermate vere per «Da lontano»: Briscola in due solo con i telefoni, invito con il link.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const REPO = '/home/user/simulatorhub/';
const { startDevServer } = await import(REPO + 'services/signal/src/dev-server.js');
const require = createRequire(REPO + 'x.js'); const pw = require('playwright');
const OUT = process.argv[2];
// DOMINIO=1: il sito in locale si apre come «simulatorhub.esempio.workers.dev» (porta 80), il vecchio indirizzo della
// produzione: così QR e link d'invito dicono desco.games come sul sito vero (apps/hub/src/indirizzo.js)
const DOMINIO = !!process.env.DOMINIO; const dom = await import(new URL('./dominio.mjs', import.meta.url));
const srv = await startDevServer({ port: 0 }); const base = DOMINIO ? (await dom.apri(Number(new URL(srv.url).port))).base : srv.url;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const browser = await pw.chromium.launch({ env, args: DOMINIO ? dom.argomenti() : [] });
const att = (p, ms) => p.waitForTimeout(ms);
const meta = { giocate: [] };
async function pagina(){
  const ctx = await browser.newContext({ locale: 'it-IT', reducedMotion: 'reduce', ignoreHTTPSErrors: true, viewport: { width: 400, height: 860 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent });
  await ctx.addInitScript(() => { try { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', giorno: '2026-12-20' })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch {} });
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.tv-passo small, .invita-codice span { visibility: hidden !important }'; document.head.appendChild(s); }));
  return ctx.newPage();
}
const scatta = (p, nome) => p.screenshot({ path: join(OUT, nome + '.png') });
const g = await pagina();
await g.goto(`${base}/#/gioca`); await att(g, 1200); await scatta(g, 'g-giochi');
await g.click('[data-apri="briscola"]'); await att(g, 800); await scatta(g, 'g-modi');
await g.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]'); await att(g, 800);
await g.fill('input[name="name"]', 'Giulia'); await g.click('[data-form="nome"] button[type="submit"]');
await g.waitForSelector('.salotto'); await att(g, 1000); await scatta(g, 'g-tavolo');
const code = new URL(g.url()).hash.match(/t\/([A-Z]{5})/)[1];
await g.evaluate(() => { try { Object.defineProperty(navigator, 'share', { value: async () => {}, configurable: true }); } catch {} });
await g.locator('[data-act="invita"]:visible').first().click(); await att(g, 1500); await scatta(g, 'g-invita');
writeFileSync(join(OUT, 'invita.html'), await g.evaluate(() => (document.querySelector('.foglio.aperto, [role="dialog"], .foglio') || document.body).outerHTML));
const rc = await g.locator('[data-act="condividi"]').boundingBox(); meta.condividi = rc;
await g.click('[data-act="condividi"]'); await att(g, 1200); await scatta(g, 'g-mandato');
await g.keyboard.press('Escape').catch(() => {}); await att(g, 800);
const l = await pagina();
await l.goto(`${base}/#/t/${code}`); await att(l, 1500); await scatta(l, 'l-nome-vuoto');
await l.fill('input[name="name"]', 'Luca'); await att(l, 300); await scatta(l, 'l-nome');
meta.siediti = await l.locator('[data-form="nome"] button[type="submit"]').boundingBox();
await l.click('[data-form="nome"] button[type="submit"]'); await l.waitForSelector('.salotto'); await att(l, 1000); await scatta(l, 'l-seduto');
const pr = l.locator('[data-act="pronto"]'); if (await pr.count()){ meta.pronto = await pr.first().boundingBox(); await pr.first().click(); }
await att(g, 1500); await scatta(g, 'g-pronti'); await scatta(l, 'l-pronto');
meta.via = await g.locator('[data-act="via"]:not([disabled])').boundingBox();
await g.click('[data-act="via"]:not([disabled])'); await att(g, 5000);
await scatta(g, 'g-0'); await scatta(l, 'l-0');
const tel = [g, l], nomi = ['Giulia', 'Luca'];
const rett = (p) => p.evaluate(() => [...document.querySelectorAll('[class*="carta"], [class*="card"]')].filter((e) => !e.closest('.tel-mano')).map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, ow: e.offsetWidth, oh: e.offsetHeight, c: e.className, tr: getComputedStyle(e).transform }; }));
for (let n = 1; n <= 4; n++){
  let chi = -1;
  for (let k = 0; k < 60 && chi < 0; k++){ for (const [i, p] of tel.entries()) if (await p.getByText('Tocca a te', { exact: true }).count()){ chi = i; break; } if (chi < 0) await att(g, 250); }
  if (chi < 0) break;
  const p = tel[chi];
  for (const [i, q] of tel.entries()) await scatta(q, `t${i}-pre${n}`);
  const c = p.locator('.tel-mano [data-play]:not([aria-disabled="true"])').nth(0);
  const key = await c.getAttribute('data-play'); const r = await c.boundingBox();
  await c.screenshot({ path: join(OUT, `carta${n}.png`) });
  await c.click({ position: { x: 7, y: 24 } }).catch(() => {}); await att(p, 150);
  const s = p.locator(`[data-play="${key}"].scelta`); if (await s.count()) await s.first().click({ position: { x: 7, y: 24 } }).catch(() => {});
  await att(g, 320);
  for (const [i, q] of tel.entries()) await scatta(q, `t${i}-post${n}`);
  meta.giocate.push({ n, chi, nome: nomi[chi], key, tel: r, dopo: [await rett(g), await rett(l)] });
  console.log(n, nomi[chi], key);
  if (n % 2 === 0){ await att(g, 4500); for (const [i, q] of tel.entries()) await scatta(q, `t${i}-presa${n}`); } else await att(g, 900);
}
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
await browser.close(); srv.close?.(); process.exit(0);
