// Prova della Content-Security-Policy nel browser (Chromium di Playwright), senza Cloudflare:
//   npm run build && node tools/sicurezza/csp-prova.mjs [--applica] [--url https://…]
// Con --url prova un sito già acceso (wrangler dev, lo staging) invece del server di sviluppo: le pagine arrivano con
// le intestazioni vere e la prova aggiunge comunque la CSP di apps/public/_headers.
// Serve le pagine con il server di sviluppo e aggiunge a ogni pagina la CSP scritta in apps/public/_headers (il
// server di sviluppo non legge _headers). Percorre inizio, catalogo, regole, leghe (crea una lega), tavolo, TV, due
// telefoni, una partita con la TV, una contro il computer e l'archivio, e raccoglie ogni violazione (evento
// securitypolicyviolation); controlla anche che l'avviso dei browser vecchi non scatti (data-vecchio). Con --applica la
// CSP è applicata davvero (Content-Security-Policy) invece che solo segnalata: serve a decidere se si può passare
// dalla sola segnalazione all'applicazione. Esce con 1 se trova violazioni, con 2 se un passo non è riuscito (la CSP
// di quel passo non è provata).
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

const iUrl = process.argv.indexOf('--url'), urlFuori = iUrl > 0 ? process.argv[iUrl + 1]?.replace(/\/+$/, '') : null;
if (iUrl > 0 && !/^https?:\/\/[^/]+$/.test(urlFuori || '')){ console.error('uso: --url https://indirizzo-del-sito (senza percorso)'); process.exit(2); }
const srv = urlFuori ? { url: urlFuori, close: async () => {} } : await startDevServer({ port: 0, apiEnv: { APP_ENV: 'sviluppo' } });
// Le pagine riscritte da ctx.route non hanno più l'indirizzo locale e Chromium bloccherebbe i WebSocket verso
// 127.0.0.1 (controlli di Local Network Access): in produzione pagina e WebSocket hanno la stessa origine pubblica.
const browser = await playwright.chromium.launch({ args: ['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests'] });
const violazioni = [], errori = [], visti = [], falliti = [];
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
const passo = async (p, etichetta, fn) => { try { await fn(); visti.push(etichetta); } catch (e){ falliti.push(etichetta); errori.push(`${etichetta}: ${e.message.split('\n')[0]}`); } await p.raccogli(); };
/** Gioca la prima carta giocabile (un tocco, o due se la carta resta solo scelta): come tools/e2e/hub-tavolo.mjs. */
const giocaCarte = async (p, volte, pausa) => {
  for (let i = 0; i < volte; i++){
    const c = p.locator('[data-play]:not([aria-disabled="true"]):not([disabled])').first();
    if (await c.count()){
      const id = await c.getAttribute('data-play');
      await c.click().catch(() => {}); await p.waitForTimeout(80);
      const scelta = p.locator(`[data-play="${id}"].scelta`);
      if (await scelta.count()) await scelta.click().catch(() => {});
    }
    await p.waitForTimeout(pausa);
  }
};
/** Inizio → un modo: la carta del modo e, se c'è, il pulsante «Gioca …». */
const scegliModo = async (p, modo) => {
  const link = p.locator(`.inizio a[href="#/modo/${modo}"][data-modo="${modo}"]`);
  if (await link.count()){ await link.first().click(); return; }
  await p.click(`.inizio [data-modo="${modo}"]`); await p.click(`.inizio a[href="#/modo/${modo}"]`);
};
// Le pagine cambiano con il redesign: i selettori seguono tools/e2e/hub-tavolo.mjs. Un passo che non riesce si scrive
// fra gli errori (la CSP di quel passo resta non provata) e non nasconde le violazioni degli altri.

try {
  const tel = await pagina('telefono', { ...playwright.devices['Pixel 7'] });
  const tel2 = await pagina('telefono 2', { ...playwright.devices['Pixel 7'] });
  const tv = await pagina('tv', { viewport: { width: 1920, height: 1080 } });
  let code = null;
  await passo(tel, 'inizio', async () => {
    await tel.goto(srv.url); await tel.waitForSelector('.inizio', { timeout: 5000 });
    // gli script dei browser vecchi sono file del sito: girano anche con la CSP applicata e non fermano la pagina
    if (await tel.evaluate(() => window.tavolataSintassi) !== true) throw new Error('browser-sintassi.js non ha girato');
    const v = await tel.getAttribute('html', 'data-vecchio');
    if (v !== null) throw new Error(`avviso dei browser vecchi su Chromium nuovo: ${v}`);
  });
  await passo(tel, 'catalogo e scheda', async () => {
    await scegliModo(tel, 'tv'); await tel.waitForSelector('.catalogo[data-modo="tv"]', { timeout: 5000 });
    await tel.goto(`${srv.url}/#/giochi`); await tel.waitForSelector('.categoria [data-game]', { timeout: 5000 });
    await tel.goto(`${srv.url}/#/gioco/briscola`); await tel.waitForSelector('.scheda-gioco', { timeout: 5000 });
  });
  // regole e leghe su un terzo telefono: il nome scritto per la lega resterebbe salvato e cambierebbe il passo del tavolo
  const tel3 = await pagina('telefono 3', { ...playwright.devices['Pixel 7'] });
  await passo(tel3, 'regole', async () => { await tel3.goto(`${srv.url}/#/gioco/briscola/regole`); await tel3.waitForSelector('.pagina-regole', { timeout: 5000 }); });
  await passo(tel3, 'leghe', async () => {
    // come tools/e2e/hub-leghe.mjs: elenco, «Crea una lega», la lega nuova con codice e QR (POST /api/leghe)
    await tel3.goto(`${srv.url}/#/leghe`); await tel3.getByRole('heading', { name: 'Leghe' }).waitFor({ timeout: 5000 });
    await tel3.getByRole('link', { name: 'Crea una lega' }).click({ timeout: 5000 });
    await tel3.locator('input[name="nomeLega"]').fill('Giovedì', { timeout: 5000 });
    await tel3.locator('input[name="nome"]').fill('Dario');
    await tel3.locator('label.scelta-lega', { hasText: 'Scopa' }).first().click();
    await tel3.getByRole('button', { name: 'Crea la lega' }).click();
    await tel3.locator('.classifica-lega').waitFor({ timeout: 5000 });
    await tel3.locator('.qr-lega').waitFor({ timeout: 5000 });
  });
  await passo(tel, 'tavolo', async () => {
    await tel.goto(`${srv.url}/#/modo/tv`); await tel.click('[data-apri="briscola"]', { timeout: 5000 });
    await tel.fill('input[name="name"]', 'Anna', { timeout: 5000 }); await tel.click('[data-form="nome"] button[type="submit"]');
    await tel.waitForSelector('.salotto', { timeout: 5000 });
    code = new URL(tel.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
    if (!code) throw new Error(`codice non trovato nell'indirizzo ${tel.url()}`);
  });
  await passo(tv, 'tv', async () => { await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-codice', { timeout: 5000 }); });
  await passo(tel2, 'entra', async () => {
    await tel2.goto(`${srv.url}/#/entra`);
    await tel2.fill('input[name="code"]', code, { timeout: 5000 }); await tel2.click('[data-form="codice"] button[type="submit"]');
    await tel2.fill('input[name="name"]', 'Bruno', { timeout: 5000 }); await tel2.click('[data-form="nome"] button[type="submit"]');
    await tel2.waitForSelector('.salotto', { timeout: 5000 });
  });
  await passo(tel, 'partita con la TV', async () => {
    await tel.waitForSelector('[data-act="via"]:not([disabled])', { timeout: 5000 }); await tel.click('[data-act="via"]');
    await tv.waitForSelector('.bt', { timeout: 5000 }); await tel.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
    for (let i = 0; i < 4; i++){ await giocaCarte(tel, 1, 150); await giocaCarte(tel2, 1, 150); }
  });
  await tv.raccogli(); await tel2.raccogli();
  await passo(tel, 'da soli contro il computer', async () => {
    await tel.goto(srv.url); await tel.waitForSelector('.inizio', { timeout: 5000 });
    await scegliModo(tel, 'computer'); await tel.click('.catalogo [data-game="briscola"]', { timeout: 5000 });
    await tel.waitForSelector('[data-form="computer"]', { timeout: 5000 });
    const nome = tel.locator('[data-form="computer"] input[name="name"]');
    if (await nome.count()) await nome.fill('Carla', { timeout: 5000 });
    await tel.click('[data-form="computer"] button[type="submit"]');
    await tel.waitForSelector('.tel-mano [data-play]', { timeout: 8000 });
    await giocaCarte(tel, 4, 600);
  });
  await passo(tel, 'archivio /screen/', async () => { await tel.goto(`${srv.url}/screen/`); await tel.waitForTimeout(800); });
  await passo(tel, 'archivio /controller/', async () => { await tel.goto(`${srv.url}/controller/`); await tel.waitForTimeout(500); });
} finally { await browser.close(); await srv.close(); }

console.log(`sito: ${urlFuori || 'server di sviluppo'}`);
console.log(`CSP ${applica ? 'APPLICATA' : 'in sola segnalazione'}: ${csp}`);
console.log(`percorsi: ${visti.join(', ') || 'nessuno'}`);
for (const v of violazioni) console.log(`  violazione [${v.pagina}] ${v.direttiva} ← ${v.bloccato}${v.campione ? ` «${v.campione}»` : ''}`);
for (const e of errori) console.log(`  errore: ${e}`);
console.log(violazioni.length ? `${violazioni.length} violazioni` : 'nessuna violazione');
if (falliti.length) console.log(`passi non riusciti: ${falliti.join(', ')}`);
process.exitCode = violazioni.length ? 1 : falliti.length ? 2 : 0;
