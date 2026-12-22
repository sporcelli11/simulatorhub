// L1 · senza rete dopo la prima visita (fase 6): si apre il sito una volta, si stacca la rete, si ricarica la pagina
// e si gioca una Briscola contro il computer sul tavolo di casa fino a metà; poi si ricarica ancora e la partita è lì.
// Uso: node tools/e2e/hub-casa.mjs   (dopo `npx vite build`)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia, senzaRete } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
let rossi = 0;
const check = (nome, ok, dettaglio = '') => { console.log(`${ok ? '✓' : '✗'} ${nome}${ok || !dettaglio ? '' : `: ${dettaglio}`}`); if (!ok) rossi++; };
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errori = [];
  p.on('pageerror', (e) => errori.push(e.message));
  await p.goto(srv.url);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForFunction(() => navigator.serviceWorker.controller != null, null, { timeout: 15000 });
  check('prima visita: il service worker tiene la pagina', true);
  const tenuti = await p.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks.find((k) => k.startsWith('desco-'))); return (await c.keys()).length; });
  check('i file della pagina sono da parte', tenuti >= 15, `${tenuti} file`);

  await senzaRete(ctx, srv);   // in WebKit si spegne il server (lib/motori.mjs)
  await p.reload();
  await p.waitForSelector('.gioca-home', { timeout: 15000 });
  check('senza rete la pagina si riapre', true);
  await p.screenshot({ path: `${OUT}casa-inizio.png` });

  // «Tutti i giochi» → Briscola → «Contro il computer»
  await p.click('.inizio .tutti-giochi[href="#/gioca"]');
  await p.getByText('Briscola', { exact: true }).first().click();
  await p.getByText('Contro il computer', { exact: true }).first().click();
  await p.waitForFunction(() => location.hash.startsWith('#/t/'), null, { timeout: 15000 });
  check('contro il computer senza rete apre il tavolo di casa', (await p.evaluate(() => location.hash)) === '#/t/DASOL', await p.evaluate(() => location.hash));
  // il nome, se lo chiede
  const nome = await p.$('input[name="name"]');
  if (nome){ await nome.fill('Anna'); await p.keyboard.press('Enter'); }
  await p.waitForSelector('[data-act="via"]:not([disabled])', { timeout: 15000 });
  await p.screenshot({ path: `${OUT}casa-salotto.png` });
  const invito = await p.evaluate(() => document.body.innerText.includes('DASOL'));
  check('il salotto non mostra un codice da dare', !invito);
  await p.click('[data-act="via"]');
  await p.waitForSelector('.tel-mano [data-play]', { timeout: 20000 });
  check('la partita parte', true);
  // sei carte giocate: un tocco sulla prima carta che si può giocare, quando tocca a me
  let giocate = 0;
  for (let i = 0; i < 200 && giocate < 6; i++){
    const c = await p.$('.tel-mano [data-play]:not(.spenta):not([aria-disabled="true"])');
    const tocca = await p.evaluate(() => !!document.querySelector('.tel.tocca-a-me, .momento.mio, .tel-momento.mio') || /Tocca a te/.test(document.body.innerText));
    if (c && tocca){ await c.click().catch(() => {}); await p.waitForTimeout(250); const d = await p.$('[data-drop]'); if (d) await d.click().catch(() => {}); giocate++; }
    await p.waitForTimeout(700);
  }
  await p.screenshot({ path: `${OUT}casa-partita.png` });
  const prese = await p.evaluate(() => JSON.parse(localStorage.getItem('desco.casa') || 'null')?.phase);
  check('il tavolo di casa è salvato sul dispositivo, in partita', prese === 'partita', String(prese));
  // la mano si legge a tavolo fermo: tocca a me, tre carte
  await p.waitForFunction(() => /Tocca a te/.test(document.body.innerText) && document.querySelectorAll('.tel-mano [data-play]').length === 3, null, { timeout: 20000 });
  await p.waitForTimeout(1200);
  const mano = await p.$$eval('.tel-mano [data-play]', (els) => els.map((e) => e.getAttribute('data-play')).sort().join(','));
  await p.reload();
  await p.waitForSelector('.tel-mano [data-play]', { timeout: 20000 });
  await p.waitForFunction(() => document.querySelectorAll('.tel-mano [data-play]').length === 3, null, { timeout: 20000 });
  const mano2 = await p.$$eval('.tel-mano [data-play]', (els) => els.map((e) => e.getAttribute('data-play')).sort().join(','));
  check('pagina ricaricata senza rete: la stessa mano', mano && mano === mano2, `${mano} → ${mano2}`);
  check('nessun errore nella pagina', !errori.length, errori.slice(0, 3).join(' · '));

  // con gli amici, senza rete: un avviso, non una pagina rotta
  await p.evaluate(() => { location.hash = '#/'; });
  await ctx.close();
} finally {
  await browser.close();
  await srv.close?.();
}
console.log(rossi ? `ROSSO: ${rossi}` : 'OK: senza rete, prova nel browser superata');
process.exit(rossi ? 1 : 0);
