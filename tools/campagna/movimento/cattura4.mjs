// Schermate vere per «Come si comincia» (versione dal telefono): Giulia apre il tavolo dal telefono, collega la TV, invita.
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
const meta = {};
async function pagina(tel){
  const ctx = await browser.newContext({ locale: 'it-IT', reducedMotion: 'reduce', ignoreHTTPSErrors: true,
    ...(tel ? { viewport: { width: 400, height: 860 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent } : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 }) });
  await ctx.addInitScript(() => { try { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', giorno: '2026-12-20' })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch {} });
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.tv-passo small, .invita-codice span { visibility: hidden !important }'; document.head.appendChild(s); }));
  return ctx.newPage();
}
const scatta = (p, nome) => p.screenshot({ path: join(OUT, nome + '.png') });
const box = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const g = await pagina(true);
await g.goto(`${base}/`); await att(g, 1800); await scatta(g, 'g-inizio');
await g.goto(`${base}/#/gioca`); await att(g, 1200); await scatta(g, 'g-giochi'); meta.briscola = await box(g, '[data-apri="briscola"]');
await g.click('[data-apri="briscola"]'); await att(g, 800); await scatta(g, 'g-modi'); meta.amici = await box(g, '#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
await g.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]'); await att(g, 800);
await g.fill('input[name="name"]', 'Giulia'); await att(g, 300); await scatta(g, 'g-nome'); meta.siediti = await box(g, '[data-form="nome"] button[type="submit"]');
await g.click('[data-form="nome"] button[type="submit"]'); await g.waitForSelector('.salotto'); await att(g, 1000); await scatta(g, 'g-tavolo');
const code = new URL(g.url()).hash.match(/t\/([A-Z]{5})/)[1];
meta.collega = await box(g, '[data-act="dove"][data-val="tv"]');
await g.click('[data-act="dove"][data-val="tv"]').catch(() => {}); await att(g, 1500); await scatta(g, 'g-collega');
writeFileSync(join(OUT, 'collega.txt'), await g.evaluate(() => document.body.innerText));
const tv = await pagina(false);
await tv.goto(`${base}/#/tv/${code}`); await att(tv, 2500); await scatta(tv, 'tv-codice'); await g.keyboard.press('Escape').catch(() => {}); await att(g, 700); if (await g.locator('#foglio-tv-aiuto:visible, .foglio.aperto:visible').count()) await g.locator('.foglio-testa button:visible').first().click().catch(() => {}); await att(g, 900); await scatta(g, 'g-collegata');
meta.invita = await box(g, '[data-act="invita"]:visible');
await g.evaluate(() => { try { Object.defineProperty(navigator, 'share', { value: async () => {}, configurable: true }); } catch {} });
await g.locator('[data-act="invita"]:visible').first().click(); await att(g, 1500); await scatta(g, 'g-invita'); meta.condividi = await box(g, '[data-act="condividi"]');
await g.keyboard.press('Escape').catch(() => {}); await att(g, 600);
const cx = g.locator('.foglio [data-act="chiudi"], .foglio-chiudi'); if (await cx.count()) await cx.first().click().catch(() => {});
const tel = [g];
for (const n of ['Marco', 'Sara', 'Paolo']){
  const p = await pagina(true); tel.push(p);
  await p.goto(`${base}/#/t/${code}`); await att(p, 1500); await p.fill('input[name="name"]', n);
  await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); await att(p, 800);
  const pr = p.locator('[data-act="pronto"]'); if (await pr.count()) await pr.first().click();
  if (n === 'Marco'){ await att(tv, 800); await scatta(tv, 'tv-due'); }
}
await att(tv, 1500); await scatta(tv, 'tv-pronti'); await scatta(g, 'g-via'); meta.via = await box(g, '[data-act="via"]:not([disabled])');
await g.click('[data-act="via"]:not([disabled])'); await tv.waitForSelector('.tv-tavolo', { timeout: 10000 }); await att(tv, 5000);
await scatta(tv, 'tv-0'); for (const [i, p] of tel.entries()) await scatta(p, `tel${i}-0`);
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1)); console.log(JSON.stringify(meta));
await browser.close(); srv.close?.(); process.exit(0);
