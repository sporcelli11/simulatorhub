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
    srv.sala.giorni[g] = { ...giornoVuoto(g), inviti: { tavoli: n + 2, conOspiti: n, senza: 2 - (oggi ? 1 : 0), ospiti: n * 2 + 1, account: n, nonSeduti: 1 + (i % 2) }, pubblici: { tavoli: n, conOspiti: i % 2, entrati: (i % 2) * 2, subentri: i % 2, tolti: i === 9 ? 1 : 0, segnalati: i === 9 ? 1 : 0 }, aperti: n * 5 + 4, mai: { vuoto: 0, sola: 2 + (i % 2), compagnia: i % 3 === 0 ? 1 : 0 }, visite: 9 + n * 2, invitate: n, visiteTavolo: 6 + n, visitePartita: 4 + n,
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
  const ora = Date.now(), t = (x) => assert.ok(ricevi(srv.sala, { nato: ora - 6 * 60_000, gioco: 'scopa', fase: 'partita', persone: 2, telefoni: 2, computer: 0, tv: 0, amici: true, ospitiAccount: 0, nonSeduti: 0, giocate: 0, inizio: ora - 4 * 60_000, mosse: 12, ...x }));
  t({ codice: 'PROVA', gioco: 'tombola', persone: 6, telefoni: 5, tv: 1, ospitiAccount: 2, nonSeduti: 1, inizio: ora - 11 * 60_000, nato: ora - 14 * 60_000 }); t({ codice: 'PROVB', persone: 2, telefoni: 2, amici: false, aperto: { ora: true, liberi: 0, entrati: 1, subentri: 1, tolti: 0, segnalati: 0 } });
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

  passo('Anna apre un tavolo con gli amici: Bruno arriva dal link e si siede, Carla apre il link e se ne va, la console li conta');
  const persona = async (nome) => {
    const c = await browser.newContext({ viewport: { width: 411, height: 891 }, isMobile: true, hasTouch: true, locale: 'it-IT' });
    await c.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false })); c.setDefaultTimeout(8000);
    const p = await c.newPage(); p.on('pageerror', (e) => errori.push(`${nome}: ${e}`)); return p;
  };
  const entra = async (p, nome) => { await p.waitForSelector('input[name="name"]'); if (await p.getByRole('button', { name: 'Rifiuta', exact: true }).isVisible()) await p.getByRole('button', { name: 'Rifiuta', exact: true }).click(); await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto:not(:has(input[name="name"]))'); };
  const ada = await persona('Ada'), bruno = await persona('Bruno'), carla = await persona('Carla');
  await ada.goto(`${SITO}/#/gioca`); await ada.click('[data-apri="scopa"]'); await ada.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await ada.waitForURL(/#\/t\/[A-Z]{5}$/); const link = ada.url(), codice = link.slice(-5), suo = () => srv.sala.tavoli[codice]?.ospiti;
  await entra(ada, 'Ada');
  await page.locator('.tavolo-ospiti.nessuno').waitFor();
  await carla.goto(link); await carla.waitForSelector('input[name="name"]'); await carla.screenshot({ path: `${OUT}05-chi-arriva-dal-link.png` }); await carla.reload(); await carla.waitForSelector('input[name="name"]');
  await bruno.goto(link); await bruno.waitForSelector('input[name="name"]'); await bruno.reload(); await entra(bruno, 'Bruno');
  await carla.close();
  await attendi('Bruno e Carla nei conti', async () => suo()?.n === 1 && suo()?.nonSeduti === 1);
  await page.getByText('1 ospite, senza account').waitFor(); await page.getByText('1 persona ha aperto il link senza sedersi').waitFor();
  const inviti = () => Object.values(srv.sala.giorni).at(-1).inviti;
  assert.deepEqual(inviti(), { tavoli: 1, conOspiti: 1, senza: 0, ospiti: 1, account: 0, nonSeduti: 1 });
  await ada.context().close(); await bruno.context().close();
  delete srv.sala.tavoli[codice]; const tab = srv.tables.get(codice); if (tab){ tab.chiuso = true; clearTimeout(tab.timer); srv.tables.delete(codice); }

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
  await page.getByText('Aperto a tutti: è entrata 1 persona').waitFor();
  await foto('01-adesso');
  const menu = async (id) => { await page.getByRole('button', { name: 'Menu' }).click(); await page.click(`a.voce[data-id="${id}"]`); await page.locator('.carica').waitFor({ state: 'detached' }); await page.waitForTimeout(500); };
  // l'elenco delle partite viene dai contatori di Cloudflare, che qui non ci sono: righe di prova nella forma vera
  const { partiteDaContatori } = await import('../../services/api/src/admin/tavoli.js');
  const riga = (min, gioco, persone, computer = 0, conaccount = 1, modo = 'telefoni') => ({ quando: new Date(Date.now() - min * 60_000).toISOString().slice(0, 19).replace('T', ' '), gioco, modo, persone, computer, conaccount });
  const righe = [riga(4, 'scopa', 2), riga(11, 'tombola', 6, 0, 3, 'tv'), riga(65, 'briscola', 3, 1, 2), riga(170, 'burraco', 2, 2, 2), riga(1500, 'cucu', 5, 0, 1, 'tv'), riga(1580, 'scopa', 2, 0, 0), riga(2900, 'briscola', 4, 0, 0), riga(3000, 'tombola', 8, 0, 0, 'tv')];
  await page.route('**/api/admin/partite-cominciate*', (r) => r.fulfill({ json: { accesa: true, tante: false, partite: partiteDaContatori(new URL(r.request().url()).searchParams.get('chi') === 'tutte' ? [riga(2, 'briscola', 1, 1), ...righe] : righe) } }));
  await menu('analisi'); await page.locator('.verdetto').waitFor(); await page.getByRole('heading', { name: 'I tavoli aperti a tutti' }).waitFor(); await foto('02-come-va');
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
