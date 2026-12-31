// Prova nel browser (L1) dei tavoli aperti a tutti con gli account accesi, come sul sito fino al 25/1/2027 (G26, G41): Anna
// si registra dal modulo, il suo tavolo si apre a tutti, Bruno lo vede e si siede senza account, giocano, Bruno segnala,
// Anna lo toglie, Anna esce e il tavolo sparisce dall'elenco; alla fine Anna cancella l'account. In italiano e in inglese.
// Sul sito vero non si può fare: la registrazione chiede a una persona di superare il controllo anti-robot (Turnstile).
//
// Uso: npm run build, tools/db/pg-locale.sh avvia, poi
//   TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres OUT=/una/cartella node tools/e2e/hub-aperti-account.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { sql } from 'kysely';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = (process.env.OUT || join(tmpdir(), 'desco-aperti-account')).replace(/\/?$/, '/');
await mkdir(OUT, { recursive: true });
const { databaseDiProva } = await import('../../test/db/aiuto.mjs');
const { postaInviata } = await import('../../services/api/src/email.js');
const { startDevServer } = await import('../../services/signal/src/dev-server.js');
const db = await databaseDiProva();
const porta = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const SITO = `http://localhost:${porta}`, PASSWORD = 'una frase lunga mia';
const srv = await startDevServer({ port: porta, csp: 'applica', log: () => {}, apiEnv: { APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', TAVOLI_APERTURA: 'account', AUTH_URL: SITO, AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz', DATABASE_URL: db.urlApp, EMAIL_PROVIDER: 'registro', HIBP: 'spento', TURNSTILE: 'spento' } });
const browser = await pw.chromium.launch(), errori = [];
async function telefono(chi, lingua, animale){
  const ctx = await browser.newContext({ viewport: { width: 411, height: 891 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: lingua, timezoneId: 'Europe/Rome' });
  await ctx.addInitScript((a) => { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', quando: Date.now() })); if (!localStorage.getItem('desco.animale')) localStorage.setItem('desco.animale', a); localStorage.setItem('desco.aiuto.posti', '1'); }, animale);
  const p = await ctx.newPage(); p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => errori.push(`${chi}: ${e}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errori.push(`${chi}: ${m.text()}`); });
  return p;
}
const foto = (p, n) => p.screenshot({ path: `${OUT}${n}.png` });
/** Gioca finché mosse carte non sono uscite dalle due mani, chiunque tocchi. */
async function gioca(telefoni, mosse){
  let fatte = 0; const fine = Date.now() + 40000;
  while (fatte < mosse && Date.now() < fine){
    for (const p of telefoni){
      const c = p.locator('.tel-mano [data-play]:not([disabled]):not([aria-disabled="true"])');
      const prima = await c.count(); if (!prima) continue;
      await c.first().click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(500);
      if (await c.count() < prima) fatte++;
    }
    await telefoni[0].waitForTimeout(200);
  }
  return fatte;
}
const T = {
  'it-IT': { via: '', gioco: 'briscola', serve: 'Per aprire un tavolo a tutti serve un account.', subentra: 'Hai preso il posto del computer. La partita è già cominciata.', grazie: 'Grazie. Abbiamo ricevuto la segnalazione.', fuori: 'Non sei più a questo tavolo', elenco: /Briscola[\s\S]*Una persona gioca contro il computer/ },
  'en-GB': { via: '/en', gioco: 'briscola', serve: 'You need an account to open a table to everyone.', elenco: /Briscola[\s\S]*One person is playing against the computer/ },
};
async function giro(lingua, email){
  const t = T[lingua], n = lingua.slice(0, 2), passo = (x) => console.log(`· ${n}: ${x}`);
  const [anna, bruno] = await Promise.all([telefono(`anna-${n}`, lingua, 'volpe'), telefono(`bruno-${n}`, lingua, 'gufo')]);
  await bruno.goto(`${SITO}${t.via}/`);

  passo('Anna sceglie il tavolo aperto a tutti, serve l’account, si registra');
  await anna.goto(`${SITO}${t.via}/${t.gioco}`); await anna.locator('[data-act="scegli-modo"]').click(); await anna.locator('.modo-scelta[data-modo="aperto"]').click();
  await anna.getByText(t.serve).waitFor(); await foto(anna, `${n}-1-serve-account`);
  await anna.locator('a[href$="#/registrati"]').first().click();
  const M = '[data-form="conto-registrati"]'; await anna.locator(M).waitFor();
  for (const [k, v] of Object.entries({ nome: 'Annamaria', cognome: 'Rossini', citta: 'Bari', nascita: '1990-05-04', email, password: PASSWORD, conferma: PASSWORD })) await anna.fill(`${M} #conto-${k}`, v);
  await anna.selectOption(`${M} #conto-sesso`, 'non_dichiarato'); await anna.selectOption(`${M} #conto-nazionalita`, 'IT');
  for (const c of ['termini', 'privacy']) await anna.check(`${M} input[name="${c}"]`);
  await anna.locator(`${M} button[type="submit"]`).click();

  passo('dopo la registrazione il tavolo si apre da solo, a tutti');
  await anna.locator('.tel-mano').first().waitFor({ timeout: 15000 });
  const riga = bruno.locator('.tavolo-aperto'); await riga.waitFor(); assert.match(await riga.innerText(), t.elenco); await foto(bruno, `${n}-2-elenco`);
  passo('Bruno si siede senza account');
  await riga.click(); await bruno.locator('.tel-mano').first().waitFor(); if (t.subentra) await bruno.getByText(t.subentra).waitFor();
  await bruno.waitForTimeout(900);
  for (const p of [anna, bruno]) assert.ok(!/Annamaria|Rossini/.test(await p.evaluate(() => document.body.innerText)), 'il nome dell’account non si vede');
  passo('giocano qualche mossa'); const m = await gioca([anna, bruno], 6); assert.ok(m >= 6, `solo ${m} mosse`); await foto(bruno, `${n}-3-giocano`);

  passo('Bruno segnala Anna, Anna toglie Bruno');
  await bruno.locator('[data-act="menu-tavolo"]').first().click(); await bruno.locator('#menu-tavolo [data-act="segnala"]').first().click(); await bruno.locator('[data-act="conferma-si"]').click();
  if (t.grazie) await bruno.getByText(t.grazie).waitFor(); await bruno.waitForTimeout(400); await foto(bruno, `${n}-4-segnalato`);
  await anna.locator('[data-act="menu-tavolo"]').first().click(); await anna.locator('#menu-tavolo [data-act="togli"]').first().click(); await anna.locator('[data-act="conferma-si"]').click();
  if (t.fuori) await bruno.getByRole('heading', { name: t.fuori }).waitFor(); else await bruno.locator('.tel-mano').first().waitFor({ state: 'detached' });
  await bruno.waitForTimeout(400); await foto(bruno, `${n}-5-tolto`);

  passo('un terzo telefono vede il posto libero; Anna esce e il tavolo sparisce');
  const carla = await telefono(`carla-${n}`, lingua, 'orso'); await carla.goto(`${SITO}${t.via}/`); await carla.locator('.tavolo-aperto').waitFor();

  if (!await anna.locator('#menu-tavolo[open]').count()) await anna.locator('[data-act="menu-tavolo"]').first().click();
  await anna.locator('#menu-tavolo [data-act="lascia-partita"]').click(); await anna.locator('[data-act="conferma-si"]').click();
  await carla.locator('.tavolo-aperto').waitFor({ state: 'detached' });

  passo('Anna conferma l’email e cancella l’account');
  const link = postaInviata.findLast((x) => x.a === email)?.testo.match(/https?:\/\/\S+#\/\S+/)?.[0]; assert.ok(link, 'nessuna email');
  await anna.goto(link); await anna.waitForTimeout(1200);
  assert.equal((await sql`SELECT email_verified AS v FROM users WHERE email = ${email}`.execute(db.dbApp)).rows[0].v, true);
  await anna.goto(`${SITO}${t.via}/#/profilo/cancella`); const C = '[data-form="conto-cancella"]'; await anna.locator(C).waitFor(); await foto(anna, `${n}-6-cancella`);
  if (await anna.locator(`${C} input[type="password"]`).count()) await anna.fill(`${C} input[type="password"]`, PASSWORD);
  for (const c of await anna.locator(`${C} input[type="checkbox"]`).all()) await c.check();
  await anna.locator(`${C} button[type="submit"]`).click(); await anna.locator('[data-act="conferma-si"]').click({ timeout: 1500 }).catch(() => {});
  for (let i = 0; i < 40 && (await sql`SELECT 1 FROM users WHERE email = ${email}`.execute(db.dbApp)).rows.length; i++) await anna.waitForTimeout(150);
  assert.equal((await sql`SELECT 1 FROM users WHERE email = ${email}`.execute(db.dbApp)).rows.length, 0, 'l’account è ancora nel database');
}
try {
  await giro('it-IT', 'anna@esempio.it'); await giro('en-GB', 'anne@esempio.it');
  assert.deepEqual(errori, []); console.log('tutto bene. Schermate in', OUT);
} catch (e){ console.error(e); console.error(errori.slice(0, 8)); let i = 0; for (const c of browser.contexts()) for (const p of c.pages()) await foto(p, `errore-${i++}`).catch(() => {}); process.exitCode = 1; }
finally { await browser.close(); await srv.close?.(); await db.chiudi?.(); setTimeout(() => process.exit(), 500).unref(); }
