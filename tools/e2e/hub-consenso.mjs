// Il riquadro «Cookie e statistiche» (G28, apps/hub/src/consenso.js) nel browser vero, con il server di sviluppo:
// - telefono e computer senza scelta: il riquadro c'è, la visita NON parte (/api/stato senza v=1); con un link di
//   campagna i parametri si tolgono dalla barra lo stesso;
// - «Accetta»: la visita in attesa parte una volta, il riquadro sparisce, la scelta resta e alla visita dopo la manda
//   presto.js; «Rifiuta»: niente visita, niente riquadro alla visita dopo;
// - l'informativa dice la scelta e «Cambia la scelta» rimette il riquadro;
// - TV (firma di una smart TV) e ricevitore: niente riquadro e niente visita.
// Screenshot in tools/e2e/out/consenso-*.png. Uso: node tools/e2e/hub-consenso.mjs (dopo vite build).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
const pw = require('playwright');
const OUT = new URL('./out/', import.meta.url);
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const BASE = srv.url.replace(/\/$/, "");
const browser = await avvia(pw);
const visite = (arr) => arr.filter((u) => u.includes('/api/stato?v=1'));

async function apri(opts, url = `${BASE}/?utm_source=instagram&utm_medium=post&utm_campaign=prova#/`){
  const ctx = await browser.newContext({ consenso: 'chiedi', ...opts });
  const page = await ctx.newPage(), richieste = [];
  page.on('request', (q) => { if (q.url().includes('/api/stato')) richieste.push(q.url().replace(BASE, '')); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  return { ctx, page, richieste };
}

try {
  for (const [nome, opts] of [['telefono', { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }], ['computer', { viewport: { width: 1280, height: 800 } }]]){
    // senza scelta: riquadro, niente visita, barra pulita
    let { ctx, page, richieste } = await apri(opts);
    await page.waitForSelector('#consenso', { timeout: 5000 });
    assert.equal(visite(richieste).length, 0, `${nome}: senza scelta la visita non parte`);
    assert.ok(!page.url().includes('utm_'), `${nome}: i parametri utm si tolgono dalla barra`);
    const testo = await page.textContent('#consenso');
    assert.match(testo, /Workers Analytics Engine e Web Analytics/);
    assert.equal(await page.$('#cf-web-analytics'), null, `${nome}: senza scelta Web Analytics non parte`);
    const [r, a] = await page.$$eval('#consenso button', (bs) => bs.map((b) => { const q = b.getBoundingClientRect(); return { t: b.textContent, w: Math.round(q.width), h: Math.round(q.height) }; }));
    assert.deepEqual([r.t, a.t], ['Rifiuta', 'Accetta']);
    assert.ok(Math.abs(r.w - a.w) <= 2 && r.h === a.h, `${nome}: i due pulsanti sono grandi uguali`);
    await page.screenshot({ path: new URL(`consenso-${nome}.png`, OUT).pathname });
    // «Accetta»: la visita in attesa parte una volta
    await page.click('#consenso [data-consenso="si"]');
    await page.waitForTimeout(500);
    assert.equal(await page.$('#consenso'), null, `${nome}: il riquadro sparisce`);
    assert.ok(await page.$('#cf-web-analytics'), `${nome}: con «Accetta» parte Web Analytics`);
    assert.deepEqual(visite(richieste), ['/api/stato?v=1&a=campagna&s=instagram&m=post&c=prova'], `${nome}: la visita parte con «Accetta»`);
    // la visita dopo: presto.js la manda da sé, niente riquadro
    richieste.length = 0;
    await page.goto(`${BASE}/?utm_source=tiktok#/`, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    assert.equal(await page.$('#consenso'), null);
    assert.deepEqual(visite(richieste), ['/api/stato?v=1&a=campagna&s=tiktok']);
    // l'informativa dice la scelta; «Cambia la scelta» rimette il riquadro; «Rifiuta» poi niente visita
    await page.goto(`${BASE}/#/testi/privacy`, { waitUntil: 'load' });
    await page.waitForSelector('.consenso-stato');
    assert.match(await page.textContent('.consenso-stato'), /Hai accettato/);
    await page.click('[data-consenso="rivedi"]');
    await page.waitForSelector('#consenso');
    await page.click('#consenso [data-consenso="no"]');
    await page.waitForTimeout(300);
    assert.match(await page.textContent('.consenso-stato'), /Hai rifiutato/);
    richieste.length = 0;
    await page.goto(`${BASE}/?utm_source=facebook#/`, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    assert.equal(await page.$('#consenso'), null, 'dopo «Rifiuta» il riquadro non torna');
    assert.equal(visite(richieste).length, 0, 'dopo «Rifiuta» niente visita');
    assert.equal(await page.$('#cf-web-analytics'), null, 'dopo «Rifiuta» niente Web Analytics');
    await ctx.close();
    console.log(`✓ ${nome}: riquadro, Accetta, Rifiuta, Cambia la scelta`);
  }
  // TV: una smart TV e il ricevitore Cast, niente riquadro e niente visita
  for (const [nome, url, ua] of [['smart TV', `${BASE}/#/`, 'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/4.0 Chrome/94.0.4606.31 TV Safari/537.36'],
    ['ricevitore', `${BASE}/?ricevitore=cast#/`, undefined]]){
    const { ctx, page, richieste } = await apri({ viewport: { width: 1920, height: 1080 }, ...(ua ? { userAgent: ua } : {}) }, url);
    await page.waitForTimeout(800);
    assert.equal(await page.$('#consenso'), null, `${nome}: niente riquadro`);
    assert.equal(visite(richieste).length, 0, `${nome}: niente visita`);
    assert.equal(await page.$('#cf-web-analytics'), null, `${nome}: niente Web Analytics`);
    if (nome === 'smart TV') await page.screenshot({ path: new URL('consenso-tv.png', OUT).pathname });
    await ctx.close();
    console.log(`✓ ${nome}: niente riquadro, niente visita`);
  }
} finally {
  await browser.close();
  await srv.close();
}
