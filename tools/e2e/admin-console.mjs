// Prova nel browser (L1) della console di amministrazione sul server VERO (docs/backoffice/): Postgres con le
// migrazioni, server di sviluppo con gli account accesi e BACKOFFICE_CHIAVE, Chromium con un autenticatore WebAuthn
// virtuale (protocollo del DevTools: è la passkey «del dispositivo», con verifica dell'utente).
// Percorsi: attivazione con chiave sbagliata e giusta, panoramica con i numeri del database, registro con il filtro,
// sicurezza (accessi e passkey), uscita, nuovo accesso con la passkey, nessuna violazione della CSP.
//
// Uso: npm run build, poi
//   TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres OUT=/una/cartella node tools/e2e/admin-console.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;
if (!process.env.TEST_DATABASE_URL){ console.error('manca TEST_DATABASE_URL (vedi npm run test:db)'); process.exit(1); }

const OUT = (process.env.OUT || join(tmpdir(), 'desco-console')).replace(/\/?$/, '/');
await mkdir(OUT, { recursive: true });
const SCALA = Number(process.env.SCALA || 1);
const passo = (t) => console.log('·', t);
const portaLibera = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

const { databaseDiProva } = await import('../../test/db/aiuto.mjs');
const { startDevServer } = await import('../../services/signal/src/dev-server.js');
const db = await databaseDiProva();
const CHIAVE = 'Kq8Wz3Lm5Xt1Vb7Nc2Hd9Jf4Gs6Ya0PeRr';
const porta = await portaLibera();
// «localhost» e non 127.0.0.1: un indirizzo IP non può essere l'RP ID di una passkey
const SITO = `http://localhost:${porta}`;
const apiEnv = {
  APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', AUTH_URL: SITO,
  AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz',
  DATABASE_URL: db.urlApp, EMAIL_PROVIDER: 'registro', HIBP: 'spento', TURNSTILE: 'spento', BACKOFFICE_CHIAVE: CHIAVE, TAVOLI_APERTURA: 'liberi',
};
const registroServer = [];
const srv = await startDevServer({ port: porta, apiEnv, csp: 'applica', log: (...a) => registroServer.push(a.join(' ')) });
const browser = await chromium.launch();
const errori = [];

try {
  // dati veri nel database: due account (uno confermato), tre partite
  await db.admin(`INSERT INTO users (id, name, email, email_verified, created_at) VALUES ('utente-e2e-1', 'Anna', 'anna@esempio.it', true, now() - interval '3 days'), ('utente-e2e-2', 'Bruno', 'bruno@esempio.it', false, now())`);
  await db.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES
    ('${'1'.repeat(32)}', 'briscola', 2, 40, now() - interval '20 minutes', now() - interval '5 minutes'),
    ('${'2'.repeat(32)}', 'briscola', 4, 40, now() - interval '2 days 15 minutes', now() - interval '2 days'),
    ('${'3'.repeat(32)}', 'scopa', 2, 36, now() - interval '30 minutes', now() - interval '10 minutes')`);
  // giorni di uso di Anna (statistiche): il giorno in cui è nata, il giorno dopo e oggi
  await db.admin(`INSERT INTO user_activity_days (user_id, day) VALUES ('utente-e2e-1', current_date - 3), ('utente-e2e-1', current_date - 2), ('utente-e2e-1', current_date)`);

  const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: SCALA, locale: 'it-IT' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  page.on('pageerror', (e) => errori.push(String(e)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
    protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });

  passo('attivazione: chiave sbagliata, poi giusta');
  await page.goto(`${SITO}/admin/`);
  await page.getByRole('heading', { name: 'Attiva la console' }).waitFor();
  await page.screenshot({ path: `${OUT}01-attivazione.png` });
  await page.fill('#chiave', 'una chiave che non va bene');
  await page.getByRole('button', { name: 'Crea la passkey' }).click();
  await page.getByText('La chiave di attivazione non è corretta.').waitFor();
  await page.fill('#chiave', CHIAVE);
  await page.fill('#dispositivo', 'Computer di casa');
  await page.getByRole('button', { name: 'Crea la passkey' }).click();
  await page.getByRole('heading', { name: 'Adesso', level: 1 }).waitFor();          // la prima pagina è il tempo reale
  await page.click('a.voce[data-id="panoramica"]');
  await page.getByRole('heading', { name: 'Panoramica' }).waitFor();
  const { credentials } = await cdp.send('WebAuthn.getCredentials', { authenticatorId });
  assert.equal(credentials.length, 1, 'una passkey nel dispositivo');
  assert.equal(credentials[0].rpId, 'localhost');

  passo('panoramica: i numeri del database');
  const tessera = async (t) => (await page.locator('.tessera', { hasText: t }).locator('.tessera-valore').textContent()).trim();
  assert.equal(await tessera('Account'), '2');
  assert.equal(await tessera('Partite scritte'), '3');
  await page.locator('figure.grafico').waitFor();
  assert.ok(await page.locator('.rb-nome', { hasText: 'Briscola' }).count());
  await page.screenshot({ path: `${OUT}02-panoramica.png`, fullPage: true });

  passo('statistiche: contatori spenti in sviluppo, numeri del database');
  await page.click('a.voce[data-id="statistiche"]');
  await page.getByRole('heading', { name: 'Statistiche', level: 1 }).waitFor();
  await page.locator('.banda').first().waitFor();
  assert.match(await page.locator('.banda').first().textContent(), /contatori del sito non ci sono/);
  assert.equal(await tessera('Account attivi oggi'), '1');
  assert.equal(await tessera('Account nuovi'), '2');
  await page.locator('.riquadro', { hasText: 'Account e partite scritte' }).locator('svg polyline').first().waitFor();
  await page.getByRole('button', { name: '7 giorni' }).click();
  await page.waitForFunction(() => document.querySelector('.scelte [aria-pressed="true"]')?.textContent === '7 giorni');
  await page.locator('.tessera', { hasText: 'Attivi nei 7 giorni' }).waitFor();
  await page.screenshot({ path: `${OUT}06-statistiche.png`, fullPage: true });

  passo('ricerca: Ctrl K porta al registro');
  await page.keyboard.press('Control+k');
  await page.locator('dialog.ricerca input').fill('regis');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Registro' }).waitFor();
  await page.locator('.tabella').waitFor();
  const azioni = await page.locator('.tabella tbody td:nth-child(2)').allTextContents();
  for (const a of ['accesso', 'passkey.aggiunta', 'attivazione.avviata', 'attivazione.chiave-sbagliata']) assert.ok(azioni.includes(a), a);
  await page.selectOption('select[aria-label="esito"]', 'rifiutato');
  await page.waitForFunction(() => [...document.querySelectorAll('.tabella tbody tr')].length === 1);
  await page.screenshot({ path: `${OUT}03-registro.png`, fullPage: true });

  passo('giochi: Scopa in pausa, etichetta «Nuovo» alla Briscola; nel catalogo del sito si vede');
  await page.click('a.voce[data-id="giochi"]');
  await page.getByRole('heading', { name: 'Giochi', level: 1 }).waitFor();
  page.once('dialog', () => {});
  await page.selectOption('select[aria-label="Stato di Scopa"]', 'pausa');
  await page.getByRole('button', { name: 'Metti in pausa' }).click();
  await page.getByText('Scopa è in pausa.').waitFor();
  await page.selectOption('select[aria-label="Etichetta di Briscola"]', 'nuovo');
  await page.getByText('Etichetta salvata.').waitFor();
  await page.screenshot({ path: `${OUT}07-giochi.png`, fullPage: true });
  const hub = await ctx.newPage();
  await hub.goto(`${SITO}/#/giochi`);
  await hub.locator('a.gioco[data-game="briscola"] .gioco-etichetta', { hasText: 'Nuovo' }).waitFor({ timeout: 8000 });
  assert.equal(await hub.locator('a.gioco[data-game="scopa"]').count(), 0, 'Scopa in pausa non si vede');
  await hub.screenshot({ path: `${OUT}08-catalogo-del-sito.png` });
  await hub.close();
  await page.selectOption('select[aria-label="Stato di Scopa"]', 'acceso');
  await page.getByText('Scopa è di nuovo acceso.').waitFor();

  passo('account: ricerca, scheda, sospensione e riattivazione');
  await db.admin(`INSERT INTO profiles (user_id, display_name, avatar) VALUES ('utente-e2e-1', 'Anna', 'gatto'), ('utente-e2e-2', 'Bruno', 'cane') ON CONFLICT DO NOTHING`);
  // Anna ha i dati della registrazione, Bruno no (entrato con Google e fermo lì)
  await db.admin(`UPDATE users SET last_name = 'Rossi', birth_date = '1988-05-14', sex = 'femmina', nationality = 'IT', city = 'Trani' WHERE id = 'utente-e2e-1'`);
  await page.click('a.voce[data-id="account"]');
  await page.getByRole('heading', { name: 'Account', level: 1 }).waitFor();
  await page.waitForFunction(() => document.querySelectorAll('.riquadro .tabella tbody tr').length === 2);
  await page.fill('input[aria-label="Cerca un account"]', 'anna');
  await page.waitForFunction(() => document.querySelectorAll('.riquadro .tabella tbody tr').length === 1);
  await page.screenshot({ path: `${OUT}09-account.png`, fullPage: true });
  await page.getByRole('button', { name: 'Apri' }).click();
  await page.getByRole('heading', { name: 'Anna Rossi', level: 2 }).waitFor();
  await page.getByText('14 maggio 1988').waitFor();
  await page.getByRole('button', { name: 'Sospendi' }).click();
  await page.fill('input[placeholder^="Per esempio"]', 'Prova della console');
  await page.locator('dialog').last().getByRole('button', { name: 'Sospendi' }).click();
  await page.getByText('Account sospeso.').waitFor();
  await page.getByRole('button', { name: 'Apri' }).click();
  await page.getByText('Sospeso oggi').waitFor();
  await page.screenshot({ path: `${OUT}10-scheda-account.png` });
  await page.getByRole('button', { name: 'Riattiva' }).click();
  await page.getByText('Account riattivato.').waitFor();

  passo('account dal telefono: nome e cognome, «Apri» dentro lo schermo, la scheda e i totali senza nomi (dati inventati)');
  await db.admin(`INSERT INTO users (id, name, last_name, email, email_verified, created_at, birth_date, sex, nationality, city) VALUES
    ('prova-e2e-1', 'Carla', 'Bianchi', 'carla@esempio.it', true, now() - interval '4 days', '1961-02-03', 'femmina', 'IT', 'trani'),
    ('prova-e2e-2', 'Dario', 'Verdi', 'dario@esempio.it', true, now() - interval '5 days', '1995-11-20', 'maschio', 'IT', 'Bari'),
    ('prova-e2e-3', 'Elif', 'Kaya', 'elif@esempio.it', true, now() - interval '6 days', '2004-07-09', 'non_dichiarato', 'TR', 'Torino')`);
  const prima = page.viewportSize();
  await page.setViewportSize({ width: 411, height: 891 });
  await page.reload();
  await page.getByRole('heading', { name: 'Chi sono, senza nomi' }).waitFor();
  await page.waitForFunction(() => document.querySelectorAll('.tabella.carte tbody tr').length === 5);
  const bordo = await page.evaluate(() => ({ pagina: document.documentElement.scrollWidth, tabella: Math.max(...[...document.querySelectorAll('.tabella.carte *')].map((x) => x.getBoundingClientRect().right)), schermo: innerWidth }));
  assert.ok(bordo.pagina <= bordo.schermo && bordo.tabella <= bordo.schermo, `fuori dallo schermo: ${JSON.stringify(bordo)}`);
  const totali = await page.locator('section.riquadro', { hasText: 'Chi sono, senza nomi' }).innerText();
  assert.match(totali, /completi: 4 su 5/); assert.match(totali, /Trani\s+2/); assert.match(totali, /Turchia\s+1/);
  const cartello = () => page.evaluate(() => { const x = Object.assign(document.createElement('div'), { textContent: 'DATI DI PROVA, non sono persone vere' }); x.setAttribute('class', 'banda'); (document.querySelector('dialog[open]') || document.body).prepend(x); });
  await cartello();
  await page.screenshot({ path: `${OUT}10b-account-telefono.png`, fullPage: true });
  await page.locator('.tabella.carte tr', { hasText: 'Anna Rossi' }).getByRole('button', { name: 'Apri' }).click();
  await page.getByText('14 maggio 1988').waitFor();
  assert.ok(await page.evaluate(() => { const d = document.querySelector('dialog[open]'); return d.scrollWidth <= d.clientWidth; }), 'la scheda sta nel telefono');
  assert.equal(/null|undefined/.test(await page.locator('dialog[open]').innerText()), false, 'niente «null» nella scheda');
  await cartello();
  await page.screenshot({ path: `${OUT}10c-scheda-telefono.png` });
  await page.locator('dialog[open]').getByRole('button', { name: 'Chiudi' }).click();
  await db.admin(`DELETE FROM users WHERE id LIKE 'prova-%'`);
  await page.setViewportSize(prima);

  passo('tavoli: un tavolo vero aperto da un telefono si vede e si chiude dalla console');
  const tel = await ctx.newPage();
  await tel.goto(`${SITO}/`);
  const codice = await tel.evaluate(async () => {
    const r = await fetch('/api/tavoli', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    const { code } = await r.json();
    if (!code) throw new Error(`tavolo non aperto: ${r.status}`);
    await new Promise((ok, no) => { const ws = new WebSocket(`${location.origin.replace('http', 'ws')}/api/tavoli/${code}/ws`); window.__ws = ws; ws.onopen = ok; setTimeout(() => no(new Error('ws')), 5000); });
    return code;
  });
  await page.click('a.voce[data-id="tavoli"]');
  await page.getByRole('heading', { name: 'Tavoli e partite', level: 1 }).waitFor();
  for (let i = 0; i < 20 && !(await page.getByText(codice, { exact: true }).count()); i++){ await page.waitForTimeout(300); await page.getByRole('button', { name: 'Aggiorna' }).click(); }
  await page.getByText(codice, { exact: true }).waitFor();
  await page.screenshot({ path: `${OUT}11-tavoli.png`, fullPage: true });
  await page.getByRole('button', { name: 'Chiudi', exact: true }).first().click();
  await page.getByRole('button', { name: 'Chiudi il tavolo' }).click();
  await page.getByText(`Tavolo ${codice} chiuso.`).waitFor();
  assert.equal(await tel.evaluate(() => new Promise((ok) => { if (window.__ws.readyState === 3) ok(true); else window.__ws.onclose = () => ok(true); setTimeout(() => ok(window.__ws.readyState === 3), 3000); })), true, 'il telefono è stato chiuso');
  await tel.close();

  passo('impostazioni: avviso e manutenzione si vedono sul sito; stato dei servizi');
  await page.click('a.voce[data-id="impostazioni"]');
  await page.getByRole('heading', { name: 'Impostazioni', level: 1 }).waitFor();
  await page.fill('input[aria-label="Avviso in alto sul sito"]', 'Stasera alle 21 si gioca a Tombola tutti insieme');
  await page.getByRole('button', { name: 'Salva' }).click();
  await page.getByText('Avviso salvato.').first().waitFor();
  await page.getByRole('button', { name: 'Metti in manutenzione' }).click();
  await page.locator('dialog').getByRole('button', { name: 'Metti in manutenzione' }).click();
  await page.getByText('Metti in manutenzione: fatto.').waitFor();
  await page.screenshot({ path: `${OUT}12-impostazioni.png`, fullPage: true });
  // un browser nuovo: quello di prima ha /api/catalogo nella cache per un minuto (come un visitatore vero)
  const ctxSito = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: SCALA, locale: 'it-IT' });
  const sito = await ctxSito.newPage();
  await sito.goto(`${SITO}/`);
  await sito.locator('.striscia-sito', { hasText: 'in manutenzione' }).waitFor({ timeout: 8000 });
  assert.match(await sito.locator('.striscia-sito').textContent(), /Stasera alle 21/);
  assert.equal(await sito.evaluate(async () => (await fetch('/api/tavoli', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status), 503, 'in manutenzione niente tavoli nuovi');
  await sito.screenshot({ path: `${OUT}13-striscia-del-sito.png` });
  await ctxSito.close();
  await page.getByRole('button', { name: 'Togli la manutenzione' }).click();
  await page.getByText('Togli la manutenzione: fatto.').waitFor();
  await page.getByRole('button', { name: 'Togli', exact: true }).click();
  await page.getByText('Avviso tolto.').waitFor();

  passo('errori: un errore in una pagina del sito arriva nella console, ripulito; si segna come risolto');
  const pag = await ctx.newPage();
  await pag.goto(`${SITO}/`);
  await pag.waitForTimeout(500);
  await pag.evaluate(() => setTimeout(() => { throw new Error('Prova della console per anna@esempio.it'); }, 0));
  await pag.waitForTimeout(800);
  await pag.close();
  await page.click('a.voce[data-id="errori"]');
  await page.getByRole('heading', { name: 'Errori', level: 1 }).waitFor();
  await page.getByText('Prova della console per [email]').waitFor({ timeout: 8000 });
  assert.equal(await page.getByText('anna@esempio.it').count(), 0, 'nessuna email nella console');
  await page.screenshot({ path: `${OUT}14-errori.png`, fullPage: true });
  await page.getByRole('button', { name: 'Risolto', exact: true }).first().click();
  await page.getByText('Segnato come risolto.').waitFor();

  passo('contenuti: carico un’immagine, la metto nell’annuncio con il pulsante della Tombola; il sito lo mostra');
  const { png } = await import('../../test/helpers/immagini.mjs');
  await page.click('a.voce[data-id="contenuti"]');
  await page.getByRole('heading', { name: 'Contenuti', level: 1 }).waitFor();
  await page.fill('input[aria-label="Descrizione dell’immagine"]', 'Un panno verde');
  await page.setInputFiles('input[type="file"]', { name: 'panno-verde.png', mimeType: 'image/png', buffer: Buffer.from(png(800, 400, [18, 89, 74])) });
  await page.getByText('Immagine caricata:').waitFor();
  await page.locator('figure.immagine img').first().waitFor();
  assert.ok(await page.locator('figure.immagine img').first().evaluate((i) => i.complete && i.naturalWidth > 0), 'l’immagine si vede nella libreria');
  await page.getByLabel('Titolo', { exact: true }).fill('Stasera Tombola tutti insieme');
  await page.getByLabel('Frase', { exact: true }).fill('Alle 21 apri un tavolo e chiama la famiglia.');
  await page.getByLabel('Immagine', { exact: true }).selectOption({ label: 'panno-verde' });
  await page.getByLabel('Pulsante', { exact: true }).selectOption('tombola');
  await page.getByRole('button', { name: 'Salva l’annuncio' }).click();
  await page.getByText('Annuncio salvato.').waitFor();
  await page.screenshot({ path: `${OUT}15-contenuti.png`, fullPage: true });
  const ctxAnn = await browser.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: SCALA, locale: 'it-IT' });
  const ann = await ctxAnn.newPage();
  await ann.goto(`${SITO}/`);
  await ann.locator('.annuncio', { hasText: 'Stasera Tombola tutti insieme' }).waitFor({ timeout: 8000 });
  assert.ok(await ann.locator('.annuncio img').evaluate((i) => new Promise((ok) => (i.complete ? ok(i.naturalWidth > 0) : (i.onload = () => ok(true), i.onerror = () => ok(false))))), 'l’immagine si vede sul sito');
  assert.match(await ann.locator('.annuncio a').getAttribute('href'), /#\/gioco\/tombola/);
  if (await ann.getByRole('button', { name: 'Rifiuta' }).count()) await ann.getByRole('button', { name: 'Rifiuta' }).click();
  await ann.locator('.annuncio').scrollIntoViewIfNeeded();
  await ann.screenshot({ path: `${OUT}16-annuncio-sul-sito.png` });
  await ctxAnn.close();
  await page.getByRole('button', { name: 'Togli', exact: true }).click();
  await page.locator('dialog').getByRole('button', { name: 'Togli l’annuncio' }).click();
  await page.getByText('Annuncio tolto.').waitFor();

  passo('valute e negozio: numeri veri, negozio spento');
  await page.click('a.voce[data-id="monetizzazione"]');
  await page.getByRole('heading', { name: 'Valute e negozio', level: 1 }).waitFor();
  await page.getByText('Descoin in circolo').waitFor();
  await page.getByText('Spenti per ora').waitFor();
  assert.equal(await page.getByRole('button', { name: /compra|acquista|paga/i }).count(), 0, 'nessun pulsante per pagare');
  await page.screenshot({ path: `${OUT}17-valute.png`, fullPage: true });

  passo('opinioni: a fine partita «Com’è andata?» (pollice e frase) arriva nella console senza dati personali');
  {
    // il foglio vero di opinione.js, con il CSS vero del sito: i moduli si servono dal repository (stessa origine)
    const ctxTel = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: SCALA, locale: 'it-IT', serviceWorkers: 'block' });
    const tel = await ctxTel.newPage();
    const { readFile } = await import('node:fs/promises');
    await tel.route(`${SITO}/__src/**`, async (rt) => rt.fulfill({ contentType: 'text/javascript', body: await readFile(new URL(`../../${new URL(rt.request().url()).pathname.slice(7)}`, import.meta.url)) }));
    await tel.goto(`${SITO}/`);
    if (await tel.getByRole('button', { name: 'Rifiuta' }).count()) await tel.getByRole('button', { name: 'Rifiuta' }).click();
    await tel.addScriptTag({ type: 'module', url: '/__src/tools/e2e/lib/opinione-prova.js' });
    await tel.waitForFunction(() => typeof window.__chiedi === 'function');
    await tel.evaluate(() => { window.__fatto = window.__chiedi({ gioco: 'briscola', computer: true }); });
    await tel.getByRole('heading', { name: 'Com’è andata la partita a Briscola?' }).waitFor();
    assert.equal(await tel.getByRole('button', { name: 'Invia' }).isDisabled(), true, '«Invia» aspetta il voto');
    await tel.getByRole('button', { name: 'Non bene' }).click();
    await tel.locator('#foglio-opinione textarea').fill('Le carte sono piccole. Scrivetemi a mario.rossi@esempio.it o al 347 123 4567');
    await tel.screenshot({ path: `${OUT}18-com-e-andata.png` });
    await tel.getByRole('button', { name: 'Invia' }).click();
    await tel.getByRole('heading', { name: 'Grazie!' }).waitFor();
    assert.ok(await tel.evaluate(() => window.__fatto), 'mandata');
    await ctxTel.close();
  }
  await page.click('a.voce[data-id="opinioni"]');
  await page.getByRole('heading', { name: 'Opinioni', level: 1 }).waitFor();
  await page.getByText('Le carte sono piccole.', { exact: false }).waitFor();
  assert.equal(await page.getByText('mario.rossi').count(), 0, 'niente email');
  assert.equal(await page.getByText('123 4567').count(), 0, 'niente numero di telefono');
  await page.waitForTimeout(4500);   // gli avvisi di prima spariscono
  await page.screenshot({ path: `${OUT}19-opinioni.png`, fullPage: true });

  passo('sicurezza: accesso aperto e passkey');
  await page.click('a.voce[data-id="sicurezza"]');
  await page.getByRole('heading', { name: 'Sicurezza' }).waitFor();
  await page.getByText('Computer di casa').waitFor();
  assert.equal(await page.locator('.etichetta-qui').count(), 1);
  await page.screenshot({ path: `${OUT}04-sicurezza.png`, fullPage: true });

  passo('esci e rientra con la passkey');
  await page.getByRole('button', { name: 'Esci' }).click();
  await page.getByRole('button', { name: 'Entra con la passkey' }).waitFor();
  const io = await page.evaluate(async () => (await fetch('/api/admin/io')).status);
  assert.equal(io, 401);
  await page.screenshot({ path: `${OUT}05-entra.png` });
  await page.getByRole('button', { name: 'Entra con la passkey' }).click();
  await page.getByRole('heading', { name: 'Sicurezza' }).waitFor();          // si torna dove si era (#/sicurezza)
  assert.equal(await page.locator('.tabella tbody tr', { hasText: 'Aperto' }).count(), 1, 'l’accesso di prima è chiuso, questo è aperto');

  passo('un altro browser senza passkey non entra');
  const ctx2 = await browser.newContext({ locale: 'it-IT' });
  const p2 = await ctx2.newPage();
  const r = await p2.goto(`${SITO}/api/admin/panoramica`);
  assert.equal(r.status(), 401);
  await ctx2.close();

  const csp = errori.filter((e) => /Content Security Policy|Refused/i.test(e));
  assert.deepEqual(csp, [], 'nessuna violazione della CSP');
  console.log(`\nPASSA · schermate in ${OUT}`);
} catch (e){
  console.error((await db.admin('SELECT action, outcome, detail FROM admin_audit ORDER BY id')).rows);
  console.error('NON PASSA', e, errori, registroServer.filter((r) => /avviso|errore/.test(r)).slice(-10));
  process.exitCode = 1;
} finally {
  await browser.close();
  await srv.close?.();
  await db.chiudi();
}
