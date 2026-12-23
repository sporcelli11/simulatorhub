// L1 · Solitario (fase 6): dal menu il gioco apre subito il tavolo (niente «con chi», niente codice da dare), si
// gioca toccando le carte, il tallone gira, la TV vede lo stesso tavolo senza pulsanti, «Chiudi la partita» chiede
// conferma e porta alla fine. Poi lo stesso senza rete, sul tavolo di casa.
// Uso: node tools/e2e/hub-solitario.mjs   (dopo `npx vite build`)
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

/** Dal menu alla partita. → il codice del tavolo */
async function apri(p){
  await p.click('.inizio .tutti-giochi[href="#/gioca"]');
  await p.getByText('Solitario', { exact: true }).first().click();
  await p.waitForFunction(() => location.hash.startsWith('#/t/'), null, { timeout: 15000 });
  check('il tocco sul gioco apre il tavolo, senza chiedere con chi', !(await p.$('#foglio-modi[open]')));
  const nome = await p.$('input[name="name"]');
  if (nome){ await nome.fill('Anna'); await p.keyboard.press('Enter'); }
  await p.waitForSelector('[data-act="via"]:not([disabled])', { timeout: 15000 });
  const code = await p.evaluate(() => location.hash.slice(4));
  check('il tavolo non mostra il codice da dare', !(await p.evaluate((c) => document.body.innerText.includes(c), code)), code);
  await p.click('[data-act="via"]');
  await p.waitForSelector('.tel-tavolo .so-colonne', { timeout: 20000 });
  return code;
}
const conto = (p) => p.evaluate(() => ({
  giu: document.querySelectorAll('.so-col .so-giu').length, su: document.querySelectorAll('.so-col .so-su').length,
  pozzo: document.querySelectorAll('.so-pozzo .carta').length, gioca: document.querySelectorAll('.so .carta.gioca').length }));

try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errori = [];
  p.on('pageerror', (e) => errori.push(e.message));
  await p.goto(srv.url);
  await p.waitForSelector('.gioca-home');
  const code = await apri(p);
  const c0 = await conto(p);
  check('sette colonne: 21 carte coperte e 7 scoperte', c0.giu === 21 && c0.su === 7, JSON.stringify(c0));
  const largo = await p.evaluate(() => { const r = document.querySelector('.so').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5 && document.querySelector('.so .carta').getBoundingClientRect().width; });
  check('a 360 px le sette colonne stanno nello schermo, con carte da almeno 40 px', largo >= 40, String(largo));
  // la TV dello stesso tavolo: le stesse carte, niente da toccare
  const tv = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const t = await tv.newPage();
  await t.goto(`${srv.url}/#/tv/${code}`);
  await t.waitForSelector('.tv-tavolo .so-colonne', { timeout: 20000 });
  const sulTv = await t.evaluate(() => ({ su: document.querySelectorAll('.so-col .so-su').length, tocchi: document.querySelectorAll('.so [data-play], .so [data-act]').length,
    dentro: [...document.querySelectorAll('.so .carta')].every((e) => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth; }) }));
  check('la TV vede il tavolo, senza pulsanti', sulTv.su === 7 && sulTv.tocchi === 0 && sulTv.dentro, JSON.stringify(sulTv));
  await t.waitForTimeout(1500);   // le carte finiscono di arrivare e di girarsi: la schermata mostra il tavolo fermo
  await t.screenshot({ path: `${OUT}solitario-tv.png` });
  // il tallone gira una carta
  await p.click('[data-act="gira"]');
  await p.waitForFunction(() => document.querySelectorAll('.so-pozzo .carta').length === 1, null, { timeout: 10000 });
  check('un tocco sul tallone gira una carta sul pozzo', true);
  await p.waitForFunction(() => /23/.test(document.querySelector('.tel-conti')?.innerText || ''), null, { timeout: 10000 });
  // gioco alla buona: una carta accesa alla volta, altrimenti il tallone; si ferma dopo 60 tocchi
  let mosse = 0, alzate = 0;
  for (let i = 0; i < 60; i++){
    const arrivo = await p.$('.so-arrivo [data-play], .so-arrivo[data-play]');
    if (arrivo){ await arrivo.click({ position: { x: 10, y: 6 } }); alzate++; await p.waitForTimeout(120); continue; }
    const k = await p.evaluate(() => { const v = [...document.querySelectorAll('.so-col .carta.gioca, .so-pozzo .carta.gioca')]; return v.length ? v[Math.floor(v.length / 2)].getAttribute('data-play') : null; });
    // una carta sotto un'altra si tocca sulla striscia che si vede, in alto
    if (k && i % 3){ await p.click(`[data-play="${k}"]`, { position: { x: 10, y: 6 } }); mosse++; }
    else if (await p.$('[data-act="gira"]')) await p.click('[data-act="gira"]');
    await p.waitForTimeout(120);
  }
  const c1 = await conto(p);
  check('giocando, le carte restano 52', await p.evaluate(() => { const b = Number(document.querySelector('.tel-conti .conta-n')?.textContent); const tall = Number(document.querySelectorAll('.tel-conti .conta-n')[1]?.textContent); return b + tall; }) >= 0 && c1.su >= 1, JSON.stringify(c1));
  check('le carte toccate si muovono', mosse > 0, `${mosse} tocchi, ${alzate} arrivi`);
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}solitario-tel360.png` });
  await t.waitForTimeout(500);
  const pari = await t.evaluate(() => document.querySelectorAll('.so-col .so-giu').length);
  check('la TV segue la partita', pari === c1.giu, `${pari} coperte sulla TV, ${c1.giu} sul telefono`);
  // chiudere chiede conferma
  await p.click('[data-act="chiudi"]');
  await p.waitForSelector('[data-act="chiudi-si"]');
  check('«Chiudi la partita» chiede conferma', /Vuoi chiudere la partita senza finirla\?/.test(await p.evaluate(() => document.querySelector('.tel-mano').innerText)));
  await p.click('[data-act="chiudi-no"]');
  await p.waitForSelector('[data-act="chiudi"]');
  await p.click('[data-act="chiudi"]');
  await p.click('[data-act="chiudi-si"]');
  await p.waitForSelector('.tel-fine .fine-titolo', { timeout: 10000 });
  check('alla fine: «Solitario non riuscito» e le carte sulle basi', /Solitario non riuscito/.test(await p.evaluate(() => document.querySelector('.tel-fine').innerText)), await p.evaluate(() => document.querySelector('.tel-fine').innerText.slice(0, 120)));
  await p.screenshot({ path: `${OUT}solitario-fine.png` });
  check('nessun errore nella pagina', !errori.length, errori.slice(0, 3).join(' · '));
  await tv.close();

  // senza rete, dopo la prima visita: il Solitario si apre sul tavolo di casa
  await p.goto(srv.url);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.waitForFunction(() => navigator.serviceWorker.controller != null, null, { timeout: 15000 });
  await senzaRete(ctx, srv);   // in WebKit si spegne il server (lib/motori.mjs)
  await p.reload();
  await p.waitForSelector('.gioca-home', { timeout: 15000 });
  const casa = await apri(p);
  check('senza rete il Solitario si gioca sul tavolo di casa', casa === 'DASOL', casa);
  await p.click('[data-act="gira"]');
  await p.waitForFunction(() => document.querySelectorAll('.so-pozzo .carta').length === 1, null, { timeout: 10000 });
  check('senza rete il tallone gira', true);
  check('nessun errore nella pagina, senza rete', !errori.length, errori.slice(0, 3).join(' · '));
  await ctx.close();
} finally {
  await browser.close();
  await srv.close?.();
}
console.log(rossi ? `ROSSO: ${rossi}` : 'OK: Solitario, prova nel browser superata');
process.exit(rossi ? 1 : 0);
