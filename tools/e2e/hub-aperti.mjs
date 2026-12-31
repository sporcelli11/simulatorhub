// Prova nel browser (L1) dei tavoli aperti a tutti (docs/gaming-hub/stanze-pubbliche.md): Anna apre un tavolo con «Con chi
// è su Desco» e comincia contro il computer; Carla vede il tavolo comparire da solo sull'Inizio e si siede con un tocco;
// Anna la toglie; un tavolo privato si apre e si richiude; un telefono in inglese. Nessuno vede il nome vero di nessuno.
//
// Uso: npm run build, poi  OUT=/una/cartella node tools/e2e/hub-aperti.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = (process.env.OUT || join(tmpdir(), 'desco-aperti')).replace(/\/?$/, '/');
await mkdir(OUT, { recursive: true });
const passo = (t) => console.log('·', t);
const porta = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const { startDevServer } = await import('../../services/signal/src/dev-server.js');
// SITO=https://… prova un server già acceso (wrangler dev, o il sito vero: un browser di prova vede solo tavoli di prova)
// ACCOUNT=1 (con TEST_DATABASE_URL): gli account sono accesi come sul sito fino al 25/1/2027 e nessuno qui ne ha uno (G26)
const ACCOUNT = process.env.ACCOUNT === '1', db = ACCOUNT ? await (await import('../../test/db/aiuto.mjs')).databaseDiProva() : null;
const apiEnv = db && { APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', AUTH_URL: `http://localhost:${porta}`, AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz', DATABASE_URL: db.urlApp, EMAIL_PROVIDER: 'registro', HIBP: 'spento', TURNSTILE: 'spento', TAVOLI_APERTURA: 'account' };
const srv = process.env.SITO ? null : await startDevServer({ port: porta, csp: 'applica', log: () => {}, ...(apiEnv ? { apiEnv } : {}) }), SITO = process.env.SITO || `http://localhost:${porta}`;
const browser = await pw.chromium.launch();
const errori = [];

async function telefono(chi, { nome = null, animale, lingua = 'it-IT', largo = false } = {}){
  const ctx = await browser.newContext({ viewport: largo ? { width: 1280, height: 860 } : { width: 411, height: 891 }, deviceScaleFactor: 2, isMobile: !largo, hasTouch: !largo, locale: lingua, timezoneId: 'Europe/Rome' });
  await ctx.addInitScript(([n, a]) => { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', quando: Date.now() })); localStorage.setItem('desco.animale', a); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); if (n && !localStorage.getItem('desco.nome')) localStorage.setItem('desco.nome', n); }, [nome, animale]);
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') errori.push(`${chi}: ${m.text()}`); }); p.on('pageerror', (e) => errori.push(`${chi}: ${e}`));
  p.setDefaultTimeout(8000);
  return p;
}
const foto = (p, nome, opts = {}) => p.screenshot({ path: `${OUT}${nome}.png`, ...opts });
const testo = (p) => p.evaluate(() => document.body.innerText);
const codice = (p) => p.url().split('/t/')[1];
const chiudi = async (p) => { for (const b of await p.getByRole('button', { name: 'Va bene' }).all()) await b.click().catch(() => {}); };

try {
  const [anna, carla, dario, emma] = await Promise.all([telefono('anna', { nome: 'Nonna Pina', animale: 'volpe' }), telefono('carla', { nome: 'Carla Rossi', animale: 'gufo' }), telefono('dario', { animale: 'volpe' }), telefono('emma', { animale: 'panda', lingua: 'en-GB' })]);

  passo('senza tavoli aperti sull’Inizio non si vede niente');
  await Promise.all([carla.goto(`${SITO}/`), dario.goto(`${SITO}/`), emma.goto(`${SITO}/en/`), anna.goto(`${SITO}/scopa`)]);
  await carla.locator('.eroe').waitFor(); await carla.waitForTimeout(500);
  assert.equal(await carla.locator('.sezione-aperti').count(), 0);

  passo('Anna: «Gioca», «Con chi è su Desco», e la partita comincia contro il computer');
  await anna.locator('[data-act="scegli-modo"]').click();
  await anna.locator('.modo-scelta[data-modo="aperto"]').waitFor(); await anna.waitForTimeout(400); await foto(anna, '01-scegli-con-chi');
  await anna.locator('.modo-scelta[data-modo="aperto"]').click();
  await anna.getByText('Il tavolo è aperto a tutti: chi arriva prende il posto del computer.').waitFor();
  const uno = codice(anna);
  await foto(anna, '02-anna-comincia');
  assert.ok(!(await testo(anna)).includes('Nonna Pina'), 'il nome vero non si vede');

  passo('Carla vede il tavolo comparire da solo e si siede con un tocco');
  const riga = carla.locator('.tavolo-aperto'); await riga.waitFor();
  assert.match(await riga.innerText(), /Scopa[\s\S]*Una persona gioca contro il computer[\s\S]*1 posto libero/);
  await foto(carla, '03-a-appena-aperto-il-sito'); await carla.locator('.sezione-aperti').scrollIntoViewIfNeeded(); await carla.evaluate(() => { const y = document.querySelector('.sezione-aperti').getBoundingClientRect().top; scrollBy(0, y - 260); }); await foto(carla, '03-carla-vede-il-tavolo');
  await emma.locator('.tavolo-aperto').waitFor(); assert.match(await emma.locator('.sezione-aperti').innerText(), /Tables open now[\s\S]*One person is playing against the computer[\s\S]*1 free seat/);
  await riga.click();
  await carla.getByText('Hai preso il posto del computer. La partita è già cominciata.').waitFor(); await carla.waitForTimeout(1300); await foto(carla, '04-carla-gioca');
  await anna.getByText('Arriva Gufo: gioca al posto del computer.').waitFor(); await anna.waitForTimeout(700); await foto(anna, '05-anna-vede-chi-arriva');
  assert.ok(!(await testo(anna)).includes('Carla')); assert.ok(!(await testo(carla)).includes('Pina'));
  await dario.waitForTimeout(600); assert.equal(await dario.locator('.tavolo-aperto').count(), 0, 'il tavolo pieno esce dall’elenco');

  passo('il menu «⋯»: aperto a tutti, le persone, «Segnala»');
  await carla.locator('[data-act="menu-tavolo"]').first().click(); await carla.getByRole('heading', { name: 'Persone al tavolo' }).waitFor();
  assert.equal(await carla.locator('#menu-tavolo [data-act="togli"]').count(), 0, 'toglie solo il capotavola');
  await carla.locator('#menu-tavolo [data-act="segnala"]').click(); await carla.getByText('Vuoi segnalare Volpe?').waitFor(); await carla.waitForTimeout(400); await foto(carla, '06-segnala');
  await carla.locator('[data-act="conferma-si"]').click(); await carla.getByText('Grazie. Abbiamo ricevuto la segnalazione.').waitFor();
  await anna.locator('[data-act="menu-tavolo"]').first().click(); await anna.getByRole('heading', { name: 'Persone al tavolo' }).waitFor();
  await anna.waitForTimeout(400); await foto(anna, '07-menu-del-capotavola'); await anna.locator('#menu-tavolo [data-act="togli"]').scrollIntoViewIfNeeded(); await anna.waitForTimeout(200); await foto(anna, '07b-persone-al-tavolo');
  await anna.locator('#menu-tavolo [data-act="togli"]').click(); await anna.getByText('Vuoi togliere Gufo dal tavolo?').waitFor(); await anna.waitForTimeout(400); await foto(anna, '08-togli');
  await anna.locator('[data-act="conferma-si"]').click();
  await carla.getByRole('heading', { name: 'Non sei più a questo tavolo' }).waitFor(); await carla.waitForTimeout(400); await foto(carla, '09-tolta');

  passo('chi è stato tolto non rientra; il posto torna libero per gli altri');
  await dario.locator('.tavolo-aperto').waitFor();
  await carla.evaluate((c) => sessionStorage.setItem(`desco.aperto.${c}`, 'elenco'), uno); await carla.goto(`${SITO}/#/t/${uno}`); await carla.reload();
  await carla.getByRole('heading', { name: 'Non sei più a questo tavolo' }).waitFor();
  await dario.locator('.tavolo-aperto').click(); await dario.getByText('Hai preso il posto del computer. La partita è già cominciata.').waitFor();
  await anna.getByText('Arriva Volpe 2: gioca al posto del computer.').waitFor();

  if (ACCOUNT){
    passo('con gli account accesi un tavolo con gli amici chiede ancora l’account');
    const ada = await telefono('ada', { animale: 'orso' }); await ada.goto(`${SITO}/scacchi`); await ada.locator('[data-act="scegli-modo"]').click(); await ada.locator('.modo-scelta[data-modo="amici"]').click(); await ada.getByText('Per aprire un tavolo con gli amici serve un account.').waitFor();
  } else {
  passo('un tavolo con gli amici resta privato finché il capotavola non sceglie «Tutti»');
  const bruno = await telefono('bruno', { nome: 'Bruno Verdi', animale: 'orso' });
  await bruno.goto(`${SITO}/scacchi`); await bruno.locator('[data-act="scegli-modo"]').click(); await bruno.locator('.modo-scelta[data-modo="amici"]').click();
  await bruno.getByRole('radio', { name: 'Solo chi inviti' }).waitFor(); assert.equal(await bruno.getByRole('radio', { name: 'Solo chi inviti' }).getAttribute('aria-checked'), 'true');
  await bruno.getByText('Bruno Verdi').first().waitFor();
  await emma.waitForTimeout(700); assert.equal(await emma.locator('.tavolo-aperto').count(), 0);
  await bruno.getByRole('radio', { name: 'Tutti' }).click(); await bruno.getByText('Orso').first().waitFor(); assert.ok(!(await testo(bruno)).includes('Bruno Verdi'));
  await foto(bruno, '10-chi-puo-entrare');
  await emma.locator('.tavolo-aperto').waitFor(); assert.match(await emma.locator('.tavolo-aperto').innerText(), /Chess[\s\S]*One person is waiting/);
  await emma.evaluate(() => { const y = document.querySelector('.sezione-aperti').getBoundingClientRect().top; scrollBy(0, y - 260); }); await foto(emma, '11-elenco-in-inglese');
  await emma.locator('.tavolo-aperto').click(); await emma.getByText('Bear').first().waitFor(); await bruno.getByText('Panda').first().waitFor();
  await foto(emma, '12-tavolo-in-inglese'); await foto(bruno, '13-due-persone-al-tavolo');

  passo('chi ha un link vecchio dell’elenco non entra in un tavolo tornato privato');
  await bruno.getByRole('radio', { name: 'Solo chi inviti' }).click(); await bruno.waitForTimeout(400);
  const fine = await telefono('fine', { animale: 'cane' }); await fine.goto(`${SITO}/`); await fine.evaluate((c) => sessionStorage.setItem(`desco.aperto.${c}`, 'elenco'), codice(bruno)); await fine.goto(`${SITO}/#/t/${codice(bruno)}`);
  await fine.getByRole('heading', { name: 'Il posto non è più libero' }).waitFor(); await foto(fine, '14-posto-non-libero');

  passo('chi ha un invito a un tavolo aperto si siede con il suo animale, senza scrivere il nome');
  await bruno.getByRole('radio', { name: 'Tutti' }).click();
  const invitata = await telefono('invitata', { animale: 'koala' }); await emma.getByRole('button', { name: 'Leave the table' }).first().click(); await emma.locator('[data-act="conferma-si"]').click().catch(() => {}); await emma.waitForTimeout(800);
  await invitata.goto(`${SITO}/#/t/${codice(bruno)}`); await invitata.locator('[data-act="siediti-animale"]').waitFor(); await foto(invitata, '15-siediti');
  await invitata.locator('[data-act="siediti-animale"]').click(); await bruno.getByText('Koala').first().waitFor();
  }

  passo('sul computer');
  const pc = await telefono('pc', { animale: 'topo', largo: true }), mia = await telefono('mia', { animale: 'riccio' });
  for (const [p, g] of [[mia, 'domino'], [await telefono('lia', { animale: 'polpo' }), 'briscola']]){ await p.goto(`${SITO}/${g}`); await p.locator('[data-act="scegli-modo"]').click(); await p.locator('.modo-scelta[data-modo="aperto"]').click(); await p.getByText('Il tavolo è aperto a tutti').waitFor(); }
  await pc.goto(`${SITO}/#/gioca`); await pc.locator('.tavolo-aperto').nth(1).waitFor(); await foto(pc, '16-computer');
  await pc.goto(`${SITO}/domino`); await pc.locator('.tavolo-aperto').waitFor(); assert.equal(await pc.locator('.tavolo-aperto').count(), 1); await foto(pc, '17-computer-pagina-gioco');
  await carla.goto(`${SITO}/briscola`); await carla.locator('.tavolo-aperto').waitFor(); await foto(carla, '18-pagina-gioco', { fullPage: false });
  await carla.locator('[data-act="scegli-modo"]').click(); await carla.getByText('Adesso c’è un tavolo con un posto libero').waitFor();

  const gravi = errori.filter((e) => !/favicon|ERR_|429|401|404|503/.test(e));
  assert.deepEqual(gravi, []);
  console.log('tutto bene. Schermate in', OUT);
} catch (e){ console.error(e); console.error(errori.slice(0, 8)); let i = 0; for (const c of browser.contexts()) for (const p of c.pages()) await foto(p, `errore-${i++}`).catch(() => {}); process.exitCode = 1; }
finally { await browser.close(); await srv?.close?.(); await db?.chiudi?.(); setTimeout(() => process.exit(), 500).unref(); }
