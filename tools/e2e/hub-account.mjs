// Prova nel browser (L1) dell'account e dei tavoli (G26, docs/piattaforma/10-account-e-tavoli.md), in due parti.
// 1. Account spenti (il server di sviluppo com'è, come il sito di oggi): niente «Accedi» in alto, «Con gli amici» apre
//    il tavolo con { modo: 'amici' }, «Usa questo schermo come TV» apre il tavolo sulla TV, #/accedi dice che arrivano.
// 2. Account accesi con l'apertura per account, FINTI nella pagina (le risposte di /api/stato, /api/io, /api/auth/*,
//    /api/schermi e il WebSocket della TV sono scritte qui, con le forme del server di G26): «Con gli amici»
//    senza account porta ad «Accedi» con il perché, l'entrata con email e password (G27) apre il tavolo da sola; la TV mostra il
//    codice di abbinamento e passa al tavolo al «vai»; il capotavola trova «Scrivi il codice della TV».
// Uso: node tools/e2e/hub-account.mjs (prima npm run build). Le schermate vanno in OUT (di base tools/e2e/out/).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { conScelta } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;
const OUT = (process.env.OUT || new URL('./out/', import.meta.url).pathname).replace(/\/?$/, '/');
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const errori = [];
const TELEFONO = { viewport: { width: 400, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TV = { viewport: { width: 1600, height: 900 } };
async function pagina(opts, nome){
  const ctx = await conScelta(await browser.newContext(opts));   // riquadro dei cookie già scelto (G28, lib/motori.mjs)
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(`${nome}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errori.push(`${nome}: ${m.text()}`); });
  return p;
}
const foto = async (p, nome) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}account-${nome}.png` }); };
const passo = (t) => console.log('·', t);
const json = (route, status, corpo) => route.fulfill({ status, contentType: 'application/json; charset=utf-8', body: JSON.stringify(corpo) });

try {
  // ---------- 1. account spenti: tutto come oggi ----------
  passo('account spenti: Inizio senza «Entra», «Con gli amici» apre il tavolo');
  const anna = await pagina(TELEFONO, 'anna');
  const corpi = [];
  anna.on('request', (r) => { if (r.url().endsWith('/api/tavoli') && r.method() === 'POST') corpi.push(r.postData()); });
  await anna.goto(srv.url);
  await anna.waitForSelector('.inizio');
  await anna.waitForResponse((r) => r.url().endsWith('/api/stato')).catch(() => {});
  await anna.waitForTimeout(300);
  assert.equal(await anna.getAttribute('.tondo-profilo', 'href'), '#/cammino', 'con gli account spenti l\'icona del profilo porta ai progressi, non ad «Accedi»');
  await anna.click('.inizio .tutti-giochi[href="#/gioca"]');
  await anna.click('.catalogo [data-apri="briscola"]');
  await anna.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await anna.waitForURL(/#\/t\/[A-Z]{5}$/);
  assert.deepEqual(corpi.map((c) => { const { primo, ...resto } = JSON.parse(c); return resto; }), [{ modo: 'amici' }]);   // primo: il primo tavolo di questo telefono
  await anna.goto(`${srv.url}/#/accedi`);
  await anna.waitForSelector('.pagina.conto');
  assert.match(await anna.textContent('.pagina.conto'), /Gli account sono spenti e per giocare non servono/);

  passo('account spenti: la TV apre il suo tavolo come oggi');
  const tv0 = await pagina(TV, 'tv0');
  await tv0.goto(srv.url);
  await tv0.waitForSelector('.inizio [data-act="schermo-tavolo"]');
  await tv0.click('.inizio [data-act="schermo-tavolo"]');
  await tv0.waitForURL(/#\/tv\/[A-Z]{5}$/);
  await tv0.waitForSelector('.tv-salotto .tv-codice');

  // ---------- 2. account accesi (finti) con l'apertura per account ----------
  const finto = { dentro: false };
  const IO = { utente: { id: 'u1', email: 'anna@esempio.it', emailVerificata: true, nome: 'Anna', cognome: 'Rossi', nascita: '1990-05-04', sesso: 'femmina', nazionalita: 'IT', citta: 'Bari' }, profilo: { nome: 'Anna', avatar: 'volpe', lingua: 'it', preferenze: {} },
    consensiMancanti: [], datiMancanti: [], accessi: ['password', 'google'], ruoli: [], sessione: { scade: '2027-01-17T10:00:00.000Z' } };
  async function accesi(ctx){
    await ctx.route('**/api/stato', (r) => json(r, 200, { account: 'accesi', tavoli: 'account', accessi: ['password', 'google', 'apple'], turnstile: null, password: { min: 8, max: 128 } }));
    await ctx.route('**/api/io', (r) => (finto.dentro ? json(r, 200, IO) : json(r, 401, { errore: 'non-autenticato', messaggio: 'Per continuare devi accedere.' })));
    await ctx.route('**/api/io/progressi', (r) => json(r, 200, { xp: 120, livello: { livello: 2, dentro: 20, serve: 200 }, descoin: 540, traguardi: [], movimenti: [], ultimaPartita: null, sfida: { gioco: 'scopa', fatta: false } }));
    await ctx.route('**/api/io/profilo', (r) => json(r, 200, { profilo: IO.profilo }));
    await ctx.route('**/api/io/ospite', (r) => json(r, 200, { partite: 0 }));
    await ctx.route('**/api/auth/sign-in/email', (r) => { finto.dentro = true; return json(r, 200, { token: 'x' }); });
    await ctx.route('**/api/auth/get-session', (r) => json(r, 200, { session: { id: 's1' }, user: { id: 'u1' } }));
    await ctx.route('**/api/auth/list-sessions', (r) => json(r, 200, [
      { id: 's1', token: 't1', createdAt: new Date().toISOString(), userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' },
      { id: 's2', token: 't2', createdAt: '2026-12-12T20:31:00.000Z', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15' },
      { id: 's3', token: 't3', createdAt: '2026-12-01T09:05:00.000Z', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' },
    ]));
    // con gli amici senza account il server dice 401 serve-account; entrati, il tavolo si apre davvero (server di sviluppo)
    await ctx.route('**/api/tavoli', (r) => {
      const modo = JSON.parse(r.request().postData() || '{}').modo;
      if (modo === 'amici' && !finto.dentro) return json(r, 401, { error: 'serve-account' });
      return r.continue();
    });
  }

  passo('account accesi: «Accedi» in alto, «Con gli amici» senza account porta ad «Accedi»');
  const bea = await pagina(TELEFONO, 'bea');
  await accesi(bea.context());
  await bea.goto(srv.url);
  await bea.waitForSelector('.tondo-profilo[href="#/accedi"]');
  await foto(bea, '01-inizio-entra');
  await bea.click('.inizio .tutti-giochi[href="#/gioca"]');
  await bea.click('.catalogo [data-apri="briscola"]');
  await bea.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await bea.waitForURL(/#\/accedi$/);
  await bea.waitForSelector('[data-form="conto-accedi"]');
  assert.match(await bea.textContent('.conto-perche'), /Per aprire un tavolo con gli amici serve un account/);
  assert.equal(await bea.locator('[data-act="conto-google"]').count(), 1);
  assert.equal(await bea.locator('[data-act="conto-apple"]').count(), 1);
  assert.equal(await bea.locator('.conto-computer a[href="#/gioco/briscola/computer"]').count(), 1, 'la strada contro il computer');
  await foto(bea, '02-serve-account');

  passo('entrata con email e password: il tavolo con la Briscola si apre da solo');
  await bea.fill('#conto-email', 'anna@esempio.it');
  await bea.fill('#conto-password', 'una frase lunga mia');
  await bea.click('[data-form="conto-accedi"] button[type="submit"]');
  await bea.waitForURL(/#\/t\/[A-Z]{5}$/);
  await bea.waitForSelector('.salotto');
  const codiceBea = new URL(bea.url()).hash.slice(4);
  // il capotavola: «Collega la TV» apre il foglio con le due strade (22/12): «Trasmetti» dove il browser sa
  // trasmettere, e la TV con il browser con le quattro caselle
  await bea.waitForSelector('[data-act="dove"][data-val="tv"]');
  await bea.click('[data-act="dove"][data-val="tv"]');
  await bea.waitForSelector('#foglio-collega [data-form="collega-tv"]');
  assert.equal(await bea.locator('#foglio-collega .passo-tv [data-act="cast"]').count(), 1, '«Trasmetti» nel foglio');
  assert.equal(await bea.locator('#foglio-collega a[href="#/sulla-tv"]').count(), 1);
  await bea.fill('#collega-campo', 'mr1t');
  assert.deepEqual(await bea.$$eval('#foglio-collega .casella', (c) => c.map((x) => x.textContent)), ['M', 'R', 'T', '']);
  await bea.fill('#collega-campo', 'MRTV');
  await foto(bea, '03-collega-la-tv');
  await bea.keyboard.press('Escape');

  passo('dentro: il profilo e i dispositivi collegati');
  await bea.goto(`${srv.url}/#/profilo`);
  await bea.waitForSelector('.conto-chi');
  await bea.waitForSelector('.premi-conto');
  await foto(bea, '04-account');
  await bea.goto(`${srv.url}/#/profilo/dispositivi`);
  await bea.waitForSelector('.conto-dispositivo');
  assert.equal(await bea.locator('.conto-dispositivo').count(), 3);
  assert.equal(await bea.locator('[data-act="conto-scollega"]').count(), 2, 'questo dispositivo non si scollega da qui');
  await foto(bea, '05-dispositivi');

  passo('la TV con l\'abbinamento: il codice, il QR, poi il tavolo al «vai»');
  const tv = await pagina(TV, 'tv');
  await accesi(tv.context());
  await tv.context().route('**/api/schermi', (r) => json(r, 201, { codice: 'MRTV', scadeTra: 600 }));
  let vai = null, segnoTv = '';
  await tv.routeWebSocket(/\/api\/schermi\/MRTV\/ws\?schermo=[0-9a-f]{16}$/, (ws) => {
    segnoTv = new URL(ws.url()).searchParams.get('schermo');
    ws.send(JSON.stringify({ t: 'attesa', codice: 'MRTV', scadeTra: 590_000 }));
    vai = () => { ws.send(JSON.stringify({ t: 'vai', tavolo: codiceBea })); ws.close(); };
  });
  await tv.goto(srv.url);
  await tv.waitForSelector('.inizio [data-act="schermo-tavolo"]');
  await tv.click('.inizio [data-act="schermo-tavolo"]');
  await tv.waitForURL(/#\/abbina$/);
  await tv.waitForSelector('.tv-abbina .tv-codice-abbina:not(.attesa)');
  assert.equal((await tv.textContent('.tv-codice-abbina')).trim(), 'MRTV');
  assert.equal(await tv.locator('.tv-abbina .tv-qr svg').count(), 1);
  await foto(tv, '06-tv-abbina');
  for (let i = 0; i < 20 && !vai; i++) await tv.waitForTimeout(100);
  assert.ok(vai && segnoTv, 'la TV ha aperto il collegamento dell\'abbinamento, con il segno della pagina');
  vai();
  await tv.waitForURL(new RegExp(`#/tv/${codiceBea}$`));
  await tv.waitForSelector('.tv-salotto .tv-codice');

  passo('la TV con il browser (Samsung): desco.games/tv porta subito al QR, senza menu');
  const sam = await pagina({ ...TV, userAgent: 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36' }, 'samsung');
  await accesi(sam.context());
  await sam.context().route('**/api/schermi', (r) => json(r, 201, { codice: 'KZTV', scadeTra: 600 }));
  await sam.routeWebSocket(/\/api\/schermi\/KZTV\/ws/, (ws) => ws.send(JSON.stringify({ t: 'attesa', codice: 'KZTV', scadeTra: 590_000 })));
  await sam.goto(`${srv.url}/tv`);
  await sam.waitForURL(/#\/abbina$/);
  await sam.waitForSelector('.tv-abbina .tv-codice-abbina:not(.attesa)');
  assert.match(await sam.textContent('.tv-abbina'), /Inquadra il QR con la fotocamera del telefono/);
  await foto(sam, '07-tv-samsung-qr');
  await sam.goto(`${srv.url}/#/`);
  await sam.waitForURL(/#\/abbina$/);   // anche l'Inizio, sulla TV, va al QR

  passo('il telefono inquadra il QR senza un tavolo aperto: sceglie il gioco e il tavolo va sulla TV');
  const cri = await pagina(TELEFONO, 'cri');
  await accesi(cri.context());
  finto.dentro = true;
  await cri.goto(`${srv.url}/#/collega/KZTV`);
  await cri.waitForURL(/#\/gioca$/);
  assert.equal(await cri.evaluate(() => JSON.parse(sessionStorage.getItem('desco.tvAttesa') || '{}').schermo), 'KZTV');
  await foto(cri, '08-qr-scegli-il-gioco');
  await cri.click('.catalogo [data-apri="briscola"]');
  await cri.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await cri.waitForURL(/#\/t\/[A-Z]{5}$/);
  // il telefono manda il codice della TV al tavolo appena è capotavola (il server di sviluppo non ha la TV KZTV, quindi
  // risponde con l'errore del codice: è la prova che il messaggio è partito)
  await cri.fill('[data-form="nome"] [name="name"]', 'Cri');
  await cri.click('[data-form="nome"] [type="submit"]');
  await cri.waitForFunction(() => !sessionStorage.getItem('desco.tvAttesa'), null, { timeout: 8000 });

  passo('«Gioca sulla TV»: l\'invito sull\'Inizio, il tondo in alto, la guida');
  const dan = await pagina(TELEFONO, 'dan');
  await dan.goto(srv.url);
  await dan.waitForSelector('.inizio .invito-tv');
  await foto(dan, '09-inizio-invito-tv');
  await dan.evaluate(() => document.querySelector('.invito-tv').scrollIntoView({ block: 'center' }));
  await foto(dan, '09b-inizio-invito-tv');
  await dan.click('.barra-inizio a[href="#/sulla-tv"]');
  await dan.waitForSelector('.pagina.sulla-tv');
  await dan.screenshot({ path: `${OUT}account-10-gioca-sulla-tv.png`, fullPage: true });

  assert.deepEqual(errori, [], 'nessun errore nelle pagine');
  console.log(`ok · schermate in ${OUT}`);
} finally {
  await browser.close();
  await srv.close?.();
}
process.exit(0);
