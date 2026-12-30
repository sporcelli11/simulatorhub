// Prova nel browser (L1) di «Adesso» e «Come va» nella console, e della chiusura dei tavoli dove nessuno gioca
// (docs/backoffice/12-tempo-reale.md). Il server è quello di sviluppo con Postgres; la console si guarda da un telefono
// 411 × 891. Anna gioca davvero a Briscola da un altro telefono: la console la vede arrivare, vede quando smette e che il
// tavolo si chiude. I giorni prima sono dati di prova, e le schermate lo dicono.
//
// Uso: npm run build, poi
//   TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres OUT=/una/cartella node tools/e2e/console-tempo-reale.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
if (!process.env.TEST_DATABASE_URL){ console.error('manca TEST_DATABASE_URL (vedi npm run test:db)'); process.exit(1); }
const OUT = (process.env.OUT || join(tmpdir(), 'desco-tempo-reale')).replace(/\/?$/, '/');
await mkdir(OUT, { recursive: true });
const passo = (t) => console.log('·', t);
const porta = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const { databaseDiProva } = await import('../../test/db/aiuto.mjs');
const { startDevServer } = await import('../../services/signal/src/dev-server.js');
const { giornoVuoto, contoVuoto, ultimiGiorni, ricevi, picco } = await import('../../services/sala/src/sala.js');
const db = await databaseDiProva(), CHIAVE = 'Kq8Wz3Lm5Xt1Vb7Nc2Hd9Jf4Gs6Ya0PeRr', SITO = `http://localhost:${porta}`;
const srv = await startDevServer({ port: porta, csp: 'applica', log: () => {}, apiEnv: {
  APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', AUTH_URL: SITO, AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz',
  DATABASE_URL: db.urlApp, EMAIL_PROVIDER: 'registro', HIBP: 'spento', TURNSTILE: 'spento', BACKOFFICE_CHIAVE: CHIAVE, TAVOLI_APERTURA: 'liberi' } });
const browser = await pw.chromium.launch();
const errori = [];

/** Quattordici giorni di prova: i numeri sono inventati e coerenti tra loro. */
function seminaGiorni(){
  srv.sala.nata = Date.now() - 20 * 86_400_000;
  const c = (x) => ({ ...contoVuoto(), ...x });
  ultimiGiorni(14).forEach((g, i) => {
    const n = 1 + (i % 3) + (i > 6 ? 2 : 0), oggi = i === 13;
    srv.sala.giorni[g] = { ...giornoVuoto(g), aperti: n * 5 + 4, mai: { vuoto: 0, sola: 2 + (i % 2), compagnia: i % 3 === 0 ? 1 : 0 }, visite: 9 + n * 2, invitate: n, visiteTavolo: 6 + n, visitePartita: 4 + n,
      ore: Array.from({ length: 24 }, (_, h) => (oggi && h > new Date().getHours() ? 0 : h < 8 ? 0 : Math.round(4 * Math.exp(-(((h - 21) / 4) ** 2)) + (h % 4 === 0)))),
      giochi: {
        briscola: { soli: c({ cominciate: n * 2, finite: n, subito: n, secFinite: n * 420, secLasciate: n * 70 }), insieme: c({ cominciate: n, finite: n, secFinite: n * 560, persone: n * 2 }) },
        scopa: { soli: c({ cominciate: n, finite: i % 2, subito: n - (i % 2), secFinite: (i % 2) * 600, secLasciate: (n - (i % 2)) * 60 }) },
        burraco: { soli: c({ cominciate: 1, presto: i % 2, tardi: 1 - (i % 2), secLasciate: 260 + (i % 2 ? 0 : 500) }) },
        tombola: { insieme: c({ cominciate: 1, finite: i % 4 ? 1 : 0, tardi: i % 4 ? 0 : 1, secFinite: i % 4 ? 900 : 0, secLasciate: i % 4 ? 0 : 400, persone: 5 }) },
      } };
  });
}
/** Altri tavoli aperti adesso, sempre di prova. */
function seminaTavoli(){
  const ora = Date.now(), t = (x) => assert.ok(ricevi(srv.sala, { nato: ora - 6 * 60_000, gioco: 'scopa', fase: 'partita', persone: 2, telefoni: 2, computer: 0, tv: 0, giocate: 0, inizio: ora - 4 * 60_000, mosse: 12, ...x }));
  t({ codice: 'PROVA', gioco: 'tombola', persone: 6, telefoni: 5, tv: 1, inizio: ora - 11 * 60_000, nato: ora - 14 * 60_000 }); t({ codice: 'PROVB' });
  t({ codice: 'PROVC', gioco: 'burraco', fase: 'salotto', persone: 1, telefoni: 1, inizio: 0, nato: ora - 3 * 60_000 });
  picco(srv.sala, 0, ora);
}

try {
  const ctx = await browser.newContext({ viewport: { width: 411, height: 891 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); }); page.on('pageerror', (e) => errori.push(String(e)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  const foto = async (nome, intera = true) => {
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'di-prova'; d.textContent = 'DATI DI PROVA, non sono i numeri veri di Desco'; d.style.cssText = 'background:#15202B;color:#fff;font:700 14px/1.3 sans-serif;text-align:center;padding:9px'; document.body.prepend(d); window.scrollTo(0, 0); });
    await page.screenshot({ path: `${OUT}${nome}.png`, fullPage: intera });
    await page.evaluate(() => document.getElementById('di-prova').remove());
  };
  const numeroVivo = async () => Number(await page.locator('.vivo-numero').textContent());
  const attendi = async (cosa, f, ms = 15000) => { const fine = Date.now() + ms; while (Date.now() < fine){ if (await f()) return; await page.waitForTimeout(250); } throw new Error(`non succede: ${cosa}`); };

  passo('entra: la prima pagina è «Adesso»');
  await page.goto(`${SITO}/admin/`);
  await page.fill('#chiave', CHIAVE); await page.getByRole('button', { name: 'Crea la passkey' }).click();
  await page.getByRole('heading', { name: 'Adesso', level: 1 }).waitFor();
  assert.equal(await numeroVivo(), 0); await page.getByText('Adesso non c’è nessuno ai tavoli.').waitFor();

  passo('Anna apre il sito, accetta le statistiche, gioca a Briscola da sola: la console la vede senza ricaricare');
  const ctxA = await browser.newContext({ viewport: { width: 411, height: 891 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'it-IT', userAgent: 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
  await ctxA.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  ctx.setDefaultTimeout(8000); ctxA.setDefaultTimeout(8000);
  const anna = await ctxA.newPage(); anna.on('pageerror', (e) => errori.push(`Anna: ${e}`));
  await anna.goto(`${SITO}/`);
  await anna.getByRole('button', { name: 'Accetta', exact: true }).click();
  await attendi('Anna sulle pagine', async () => (await numeroVivo()) === 1);
  assert.match(await page.locator('.vivo-parti').innerText(), /1\s*guardano le pagine/);
  await anna.goto(`${SITO}/#/gioca`);
  await anna.click('[data-apri="briscola"]'); await anna.click('#foglio-modi [data-act="modo-gioco"][data-modo="computer"]');
  if (await anna.locator('input[name="name"]').isVisible({ timeout: 4000 }).catch(() => false) || await anna.waitForSelector('input[name="name"]', { timeout: 4000 }).catch(() => null)){ await anna.fill('input[name="name"]', 'Anna'); await anna.click('[data-form="nome"] button[type="submit"]'); }
  const pronta = await Promise.race([anna.waitForSelector('.tel-mano [data-play]', { timeout: 20000 }).then(() => 'gioca'), anna.waitForSelector('.salotto [data-act="via"]', { timeout: 20000 }).then(() => 'via')]);
  if (pronta === 'via'){ await anna.click('.salotto [data-act="via"]'); await anna.waitForSelector('.tel-mano [data-play]', { timeout: 20000 }); }
  await attendi('Anna gioca a Briscola', async () => /Briscola/.test(await page.locator('.tavoli .gioca').first().innerText({ timeout: 300 }).catch(() => '')));
  assert.equal(await numeroVivo(), 1, 'al tavolo si conta una volta sola');

  passo('nessuno tocca niente: sul telefono compare «C’è ancora qualcuno?», «Continua» tiene il tavolo');
  const t = [...srv.tables.values()][0], indietro = (min) => { t.table.giocatoAt = Date.now() - min * 60_000; };
  await anna.waitForTimeout(2500); indietro(10.2); srv.svegliaTavolo(t);
  await anna.locator('.ancora-qui').waitFor({ timeout: 8000 }); await anna.waitForTimeout(500);
  await anna.screenshot({ path: `${OUT}03-avviso-sul-telefono.png` });
  await anna.locator('.ancora-qui').getByRole('button', { name: 'Continua' }).click();
  await anna.locator('.ancora-qui').waitFor({ state: 'hidden' });
  assert.ok(Date.now() - t.table.giocatoAt < 10_000);

  passo('schermate con i dati di prova, e nessuna pagina esce dal bordo');
  seminaGiorni(); seminaTavoli();
  await attendi('i tavoli di prova', async () => (await page.locator('.tavoli li').count()) === 4);
  await foto('01-adesso');
  const menu = async (id) => { await page.getByRole('button', { name: 'Menu' }).click(); await page.click(`a.voce[data-id="${id}"]`); await page.locator('.carica').waitFor({ state: 'detached' }); await page.waitForTimeout(500); };
  await menu('analisi'); await page.locator('.verdetto').waitFor(); await foto('02-come-va');
  for (const n of ['Oggi', '30 giorni']){ await page.getByRole('button', { name: n, exact: true }).click(); await page.waitForTimeout(400); assert.ok(await page.locator('.verdetto').count()); }
  const larghezze = async () => page.evaluate(() => { const w = document.documentElement.clientWidth; return { w, pagina: document.documentElement.scrollWidth, fuori: [...document.querySelectorAll('#console *')].filter((e) => !e.closest('.tabella-scorre') && e.getBoundingClientRect().right > w + 1).map((e) => e.className || e.tagName).slice(0, 5) }; });
  const voci = ['adesso', 'analisi', 'panoramica', 'statistiche', 'giochi', 'account', 'tavoli', 'impostazioni', 'errori', 'opinioni', 'contenuti', 'monetizzazione', 'registro', 'sicurezza'], male = [];
  for (const id of voci){
    await menu(id);
    for (const w of [360, 768, 411]){
      await page.setViewportSize({ width: w, height: 891 }); const l = await larghezze();
      if (l.pagina > l.w || l.fuori.length) male.push(`${w} ${id}: ${JSON.stringify(l)}`);
    }
    if (['panoramica', 'tavoli', 'statistiche'].includes(id)) await foto(`1-${id}`);
  }
  await page.getByRole('button', { name: 'Menu' }).click(); await page.screenshot({ path: `${OUT}1-menu.png` }); await page.getByRole('button', { name: 'Menu' }).click();
  assert.deepEqual(male, []);
  await page.setViewportSize({ width: 1360, height: 860 });
  for (const id of ['adesso', 'analisi']){ await page.click(`a.voce[data-id="${id}"]`); await page.waitForTimeout(700); await foto(`2-computer-${id}`); }

  passo('dodici minuti senza giocare: il tavolo si chiude, il telefono lo dice, la console lo conta tra le lasciate');
  await page.setViewportSize({ width: 411, height: 891 }); await menu('adesso');
  t.table.avvisato = false; indietro(12.5); srv.svegliaTavolo(t);
  await anna.getByText('Il tavolo è chiuso').waitFor({ timeout: 10000 }); await anna.screenshot({ path: `${OUT}04-tavolo-chiuso.png` });
  await attendi('la console non vede più Anna', async () => !/Briscola/.test(await page.locator('.tavoli').first().innerText().catch(() => '')));
  assert.equal(srv.tables.size, 0);

  assert.deepEqual(errori.filter((e) => !/401/.test(e)), []);
  console.log(`\nPASSA · schermate in ${OUT}`);
} catch (e){ console.error('NON PASSA', e, errori); process.exitCode = 1; }
finally { await browser.close(); await srv.close?.(); await db.chiudi(); }
