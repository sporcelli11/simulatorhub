// Prova sul sito vero (L1+, docs/gaming-hub/ricerca/tv-compatibilita.md §4b): la TV (un Chromium vecchio, con la firma
// della sua marca) apre desco.games/tv; il telefono apre un tavolo contro il computer, «Collega la TV» e scrive il codice
// (con QR=1 legge il QR della schermata della TV: servono jsqr e pngjs); la TV passa al tavolo, poi «Via!» e 3 carte.
// Uso: node tools/e2e/tv-sito-vero.mjs <nome> <percorso di chrome> "<user agent della TV>". Apre tavoli veri sul sito.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const [,, nome, exe, ua] = process.argv;
const proxy = { server: process.env.HTTPS_PROXY };
const vecchio = await pw.chromium.launch({ executablePath: exe, proxy, args: ['--no-sandbox', `--user-agent=${ua}`] });
const nuovo = await pw.chromium.launch({ proxy });
const err = [];
const t0 = Date.now(); const ms = () => `${((Date.now() - t0) / 1000).toFixed(1)} s`;
try {
  const tv = await (await vecchio.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  tv.on('pageerror', (e) => err.push('tv: ' + e.message));
  await tv.goto('https://desco.games/tv');
  await tv.waitForSelector('.tv-codice-abbina', { timeout: 30000 });
  await tv.waitForFunction(() => /[A-Z]{4}/.test(document.querySelector('.tv-codice-abbina')?.textContent || ''), null, { timeout: 30000 });
  const codice = (await tv.locator('.tv-codice-abbina').innerText()).replace(/\s/g, '');
  console.log(nome, 'TV: codice', codice, ms());
  await tv.screenshot({ path: `${nome}-1-qr.png` });
  const ctx = await nuovo.newContext({ ...pw.devices['Pixel 7'] });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => err.push('tel: ' + e.message));
  if (process.env.QR) {
    const { PNG } = await import('pngjs'); const jsQR = (await import('jsqr')).default;
    const img = PNG.sync.read(await tv.screenshot()); const qr = jsQR(new Uint8ClampedArray(img.data), img.width, img.height).data;
    console.log(nome, 'il telefono inquadra', qr);
    await p.goto(qr); await p.waitForTimeout(2000);
    await p.getByRole('button', { name: 'Rifiuta' }).click().catch(() => {});
    console.log(nome, 'telefono su', p.url(), ms()); await p.screenshot({ path: `${nome}-qr-telefono.png` });
    await p.goto('https://desco.games/briscola'); await p.waitForTimeout(1500);
    await p.getByText('Gioca', { exact: true }).first().click(); await p.waitForTimeout(600);
    await p.getByText('Contro il computer').first().click(); await p.waitForTimeout(1500);
    await p.getByText('Zia', { exact: true }).click(); await p.getByRole('button', { name: 'Siediti' }).click(); await p.waitForTimeout(1500);
  } else {
  await p.goto('https://desco.games/briscola'); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Rifiuta' }).click().catch(() => {});
  await p.getByText('Gioca', { exact: true }).first().click(); await p.waitForTimeout(600);
  await p.getByText('Contro il computer').first().click(); await p.waitForTimeout(1500);
  await p.getByText('Zia', { exact: true }).click(); await p.getByRole('button', { name: 'Siediti' }).click(); await p.waitForTimeout(1500);
  await p.getByText('Collega la TV').first().click(); await p.waitForTimeout(800);
  await p.fill('#collega-campo', codice); await p.press('#collega-campo', 'Enter');
  }
  await tv.waitForURL(/#\/tv\/[A-Z]{5}/, { timeout: 20000 });
  console.log(nome, 'TV collegata al tavolo', tv.url().slice(-5), ms());
  await tv.waitForTimeout(1500); await tv.screenshot({ path: `${nome}-2-tavolo.png` });
  await p.waitForTimeout(800);
  await p.getByText('Via!', { exact: true }).first().click();
  await tv.waitForSelector('.tv-tavolo', { timeout: 20000 });
  // il telefono gioca 3 carte: la TV deve cambiare
  for (let i = 0; i < 3; i++) {
    const prima = await tv.evaluate(() => document.querySelector('.tv-tavolo')?.innerHTML);
    await p.waitForSelector('[data-play]:not([disabled])', { timeout: 20000 }).catch(() => {});
    const carta = p.locator('[data-play]').first();
    await carta.click({ position: { x: 7, y: 24 } }).catch(() => {}); await p.waitForTimeout(150);
    const scelta = p.locator('[data-play].scelta'); if (await scelta.count()) await scelta.first().click({ position: { x: 7, y: 24 } }).catch(() => {});
    await p.waitForTimeout(1500);
    const dopo = await tv.evaluate(() => document.querySelector('.tv-tavolo')?.innerHTML);
    console.log(nome, `mossa ${i + 1}: la TV cambia ${prima !== dopo}`, ms()); await tv.screenshot({ path: `${nome}-mossa${i + 1}.png` });
  }
  await tv.screenshot({ path: `${nome}-3-partita.png` });
  await p.screenshot({ path: `${nome}-3-telefono.png` });
  console.log(nome, 'errori:', JSON.stringify(err));
} catch (e) { console.log(nome, 'ERRORE', e.message.split('\n')[0], JSON.stringify(err)); await vecchio.contexts()[0]?.pages()[0]?.screenshot({ path: `${nome}-errore.png` }).catch(() => {}); }
finally { await vecchio.close(); await nuovo.close(); }
