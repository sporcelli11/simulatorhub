// Prova della Content-Security-Policy nel browser (Chromium di Playwright), senza Cloudflare:
//   npm run build && node tools/sicurezza/csp-prova.mjs [--applica]
// Serve le pagine con il server di sviluppo e aggiunge a ogni pagina la CSP scritta in apps/public/_headers (il
// server di sviluppo non legge _headers). Percorre menu, salotto, TV e telefono con una partita contro il computer e
// raccoglie ogni violazione (evento securitypolicyviolation). Con --applica la CSP è applicata davvero
// (Content-Security-Policy) invece che solo segnalata: serve a decidere se si può passare dalla sola segnalazione
// all'applicazione. Esce con 1 se trova violazioni.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const applica = process.argv.includes('--applica');
const headers = readFileSync(new URL('../../apps/public/_headers', import.meta.url), 'utf8');
const csp = headers.split('\n').find((r) => /^\s*Content-Security-Policy-Report-Only:/i.test(r)).split(/:(.*)/s)[1].trim()
  .replace(/;\s*report-uri [^;]+/, '').replace(/;\s*report-to [^;]+/, '');
const nome = applica ? 'content-security-policy' : 'content-security-policy-report-only';

const srv = await startDevServer({ port: 0, apiEnv: { APP_ENV: 'sviluppo' } });
// Le pagine riscritte da ctx.route non hanno più l'indirizzo locale e Chromium bloccherebbe i WebSocket verso
// 127.0.0.1 (controlli di Local Network Access): in produzione pagina e WebSocket hanno la stessa origine pubblica.
const browser = await playwright.chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests'] });
const violazioni = [], errori = [], visti = [];
async function pagina(etichetta, opzioni = {}){
  const ctx = await browser.newContext(opzioni);
  await ctx.route('**/*', async (route) => {
    const r = await route.fetch();
    const h = r.headers();
    if (route.request().resourceType() === 'document') h[nome] = csp;
    await route.fulfill({ response: r, headers: h });
  });
  await ctx.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push({ direttiva: e.effectiveDirective, bloccato: e.blockedURI, campione: e.sample }));
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(`${etichetta}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errori.push(`${etichetta}: ${m.text()}`); });
  p.raccogli = async () => { for (const v of await p.evaluate(() => window.__csp.splice(0))) violazioni.push({ pagina: etichetta, ...v }); };
  return p;
}
const passo = async (p, etichetta, fn) => { try { await fn(); visti.push(etichetta); } catch (e){ errori.push(`${etichetta}: ${e.message.split('\n')[0]}`); } await p.raccogli(); };
const giocaCarte = async (p, volte, pausa) => {
  for (let i = 0; i < volte; i++){
    const c = p.locator('.mano .carta.gioca').first();
    if (await c.count()){ await c.click(); await p.locator('.mano .carta.scelta').click().catch(() => {}); }
    await p.waitForTimeout(pausa);
  }
};

try {
  const tel = await pagina('telefono', { ...playwright.devices['Pixel 7'] });
  const tel2 = await pagina('telefono 2', { ...playwright.devices['Pixel 7'] });
  const tv = await pagina('tv', { viewport: { width: 1920, height: 1080 } });
  let code = null;
  await passo(tel, 'menu', async () => { await tel.goto(srv.url); await tel.waitForSelector('.inizio', { timeout: 5000 }); });
  await passo(tel, 'giochi', async () => {
    await tel.click('a.menu-voce.primaria'); await tel.waitForSelector('.giochi .mondi', { timeout: 5000 });
    await tel.click('a.mondo[href="#/giochi/classici"]'); await tel.click('[data-game="briscola"]'); await tel.waitForSelector('.modi', { timeout: 5000 });
  });
  await passo(tel, 'salotto', async () => {
    await tel.click('[data-act="gioca-tv"]');
    await tel.fill('input[name="name"]', 'Anna'); await tel.click('[data-form="nome"] button[type="submit"]');
    await tel.waitForSelector('.salotto-codice b', { timeout: 5000 });
    code = (await tel.textContent('.salotto-codice b')).trim();
  });
  await passo(tv, 'tv', async () => { await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-codice', { timeout: 5000 }); });
  await passo(tel2, 'entra', async () => {
    await tel2.goto(`${srv.url}/#/entra`);
    await tel2.fill('input[name="code"]', code); await tel2.click('[data-form="codice"] button[type="submit"]');
    await tel2.fill('input[name="name"]', 'Bruno'); await tel2.click('[data-form="nome"] button[type="submit"]');
    await tel2.waitForSelector('.salotto', { timeout: 5000 });
  });
  await passo(tel, 'partita con la TV', async () => {
    await tel.waitForSelector('[data-act="via"]:not([disabled])', { timeout: 5000 }); await tel.click('[data-act="via"]');
    await tv.waitForSelector('.bt', { timeout: 5000 }); await tel.waitForSelector('.mano .carta', { timeout: 5000 });
    for (let i = 0; i < 4; i++){ await giocaCarte(tel, 1, 150); await giocaCarte(tel2, 1, 150); }
  });
  await tv.raccogli(); await tel2.raccogli();
  await passo(tel, 'da soli contro il computer', async () => {
    await tel.goto(`${srv.url}/#/gioco/briscola`); await tel.click('[data-act="gioca-solo"]');
    // il nome scelto prima può essere già ricordato: il modulo compare solo se serve
    await tel.waitForSelector('.mano .carta, input[name="name"]:visible', { timeout: 8000 });
    const nome = tel.locator('input[name="name"]:visible');
    if (await nome.count()){ await nome.fill('Carla', { timeout: 5000 }); await tel.click('[data-form="nome"] button[type="submit"]'); }
    await tel.waitForSelector('.mano .carta', { timeout: 8000 });
    await giocaCarte(tel, 4, 600);
  });
  await passo(tel, 'archivio /screen/', async () => { await tel.goto(`${srv.url}/screen/`); await tel.waitForTimeout(800); });
  await passo(tel, 'archivio /controller/', async () => { await tel.goto(`${srv.url}/controller/`); await tel.waitForTimeout(500); });
} finally { await browser.close(); await srv.close(); }

console.log(`CSP ${applica ? 'APPLICATA' : 'in sola segnalazione'}: ${csp}`);
console.log(`percorsi: ${visti.join(', ') || 'nessuno'}`);
for (const v of violazioni) console.log(`  violazione [${v.pagina}] ${v.direttiva} ← ${v.bloccato}${v.campione ? ` «${v.campione}»` : ''}`);
for (const e of errori) console.log(`  errore: ${e}`);
console.log(violazioni.length ? `${violazioni.length} violazioni` : 'nessuna violazione');
process.exitCode = violazioni.length ? 1 : 0;
