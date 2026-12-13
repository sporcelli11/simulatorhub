// Controllo del design delle pagine dell'hub (criterio A-8, docs/gaming-hub/redesign/00-direzione-creativa.md §10):
// contrasto, misure del testo, bersagli da toccare, trabocco orizzontale e testi sovrapposti, con lib/misure.mjs.
// Pagine: inizio, catalogo, categoria, scheda (con il foglio «Con gli amici / Contro il computer»), regole, entra,
// nome (chi apre e chi entra), tavolo con i telefoni e i fogli Invita, livello del computer e regole del capotavola, salotto (capotavola e
// ospite) con i fogli sopra (menu «⋯», regole, conferma dell'uscita, nome, cambia gioco), mazzo, come funziona e TV in attesa;
// a 360×640, 412×915, 1366×768 e 1920×1080; con l'orologio
// al 04/12/2026 (feste) e al 15/06/2026. La TV in attesa si misura con le soglie della TV (testo ≥ 24 px, niente
// bersagli) a 1920×1080, con quelle del telefono a 1366×768 (il computer che fa da tavolo, visto da vicino); a misure
// di telefono la pagina della TV non si apre.
// Uso: node tools/e2e/design-check.mjs [pagina ...]   (dopo la build). Esito in tools/e2e/out/design-check.json e
// schermate in tools/e2e/out/design-*.png (non si committano).
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { pageAudit, problemi } from './lib/misure.mjs';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
await mkdir(OUT, { recursive: true });

const MISURE = [[360, 640], [412, 915], [1366, 768], [1920, 1080]];
const STAGIONI = { feste: '2026-12-04T10:00:00', estate: '2026-06-15T10:00:00' };
// pagina: rotta, oppure [rotta, modo ricordato in desco.modo]
const MENU = { inizio: '/', catalogo: '/gioca', categoria: '/giochi/classici', natale: '/giochi/natale',
  scheda: '/gioco/briscola', regole: '/gioco/burraco/regole', entra: '/entra', mazzo: '/mazzo', come: '/come' };
const wanted = new Set(process.argv.slice(2));
const vuoi = (p) => !wanted.size || wanted.has(p);

const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const esito = [];
let totale = 0;

async function contesto(w, h, quando, modo = null){
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 800, isMobile: w < 800 });
  await ctx.clock.setFixedTime(new Date(quando));
  if (modo) await ctx.addInitScript((m) => localStorage.setItem('desco.modo', m), modo);
  return ctx;
}
async function misura(p, pagina, w, h, stagione, schermo = 'telefono', opts = {}){
  await p.waitForTimeout(450);   // dopo le animazioni di entrata
  // con la macchina carica 450 ms non bastano: si aspetta che le animazioni finite finiscano davvero (al più 2 s),
  // altrimenti un foglio che entra in dissolvenza sembra trasparente nella foto
  await p.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations !== Infinity).map((a) => a.finished.catch(() => null))), new Promise((r) => setTimeout(r, 2000))])).catch(() => null);
  const m = await p.evaluate(pageAudit);
  const err = problemi(m, { schermo, ...opts });
  totale += err.length;
  esito.push({ pagina, misura: `${w}x${h}`, stagione, schermo, problemi: err });
  await p.screenshot({ path: `${OUT}design-${stagione}-${w}x${h}-${pagina}.png`, fullPage: true });
  console.log(`${err.length ? '✗' : '·'} ${pagina.padEnd(14)} ${`${w}x${h}`.padEnd(10)} ${stagione.padEnd(7)} ${err.length ? `${err.length} problemi` : 'ok'}`);
  for (const e of err.slice(0, 6)) console.log(`    ${e}`);
}

try {
  for (const [stagione, quando] of Object.entries(STAGIONI)){
    for (const [w, h] of MISURE){
      // pagine del menu
      for (const [pagina, voce] of Object.entries(MENU)){
        if (!vuoi(pagina) && !(pagina === 'scheda' && vuoi('fogli'))) continue;
        const [rotta, modo] = Array.isArray(voce) ? voce : [voce, null];
        const ctx = await contesto(w, h, quando, modo);
        try {
          const p = await ctx.newPage();
          await p.goto(`${srv.url}/#${rotta}`); await p.waitForSelector('.pagina');
          if (vuoi(pagina)) await misura(p, pagina, w, h, stagione);
          if (pagina === 'scheda' && vuoi('fogli')){
            // scheda aperta da un link: «Gioca» apre il foglio «Con gli amici» o «Contro il computer»
            await p.click('[data-act="scegli-modo"]'); await p.waitForSelector('#foglio-modi[open]');
            await misura(p, 'foglio-modi', w, h, stagione, 'telefono', { sovrapposizioni: false });
          }
        } finally { await ctx.close(); }
      }
      // al tavolo: nome di chi apre, salotto del capotavola, nome di chi entra, salotto dell'ospite, TV in attesa
      if (!['nome', 'salotto', 'fogli', 'ospite', 'tv', 'telefoni'].some(vuoi)) continue;
      const cAnna = await contesto(w, h, quando), cBruno = await contesto(w, h, quando);
      try {
        const anna = await cAnna.newPage();
        // il gioco nel catalogo, poi «Con gli amici»: il tavolo
        await anna.goto(`${srv.url}/#/gioca`); await anna.click('[data-apri="scopa"]'); await anna.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
        await anna.waitForSelector('[data-form="nome"]');
        if (vuoi('nome')) await misura(anna, 'nome-apre', w, h, stagione);
        await anna.fill('input[name="name"]', 'Anna'); await anna.click('[data-form="nome"] button[type="submit"]');
        await anna.waitForSelector('.salotto [data-act="via"]');
        const code = new URL(anna.url()).hash.match(/^#\/t\/([A-Z]{5})$/)[1];   // il codice sta sulla TV, non sul telefono (08 R4)
        const bruno = await cBruno.newPage();
        await bruno.goto(`${srv.url}/#/t/${code}`); await bruno.waitForSelector('[data-form="nome"]');
        if (vuoi('nome')) await misura(bruno, 'nome-entra', w, h, stagione);
        await bruno.fill('input[name="name"]', 'Bruno'); await bruno.click('[data-form="nome"] button[type="submit"]');
        await bruno.waitForSelector('.salotto .membri');
        await anna.waitForFunction(() => document.querySelectorAll('.salotto .membri li:not(.vuota):not(.libero):not(.entrando)').length === 2);
        if (vuoi('salotto')) await misura(anna, 'salotto-capo', w, h, stagione);
        if (vuoi('fogli')){
          // fogli sopra il salotto: menu «⋯», regole, conferma dell'uscita. Senza il controllo delle sovrapposizioni:
          // lib/misure.mjs non sa che il foglio copre la pagina sotto (i testi sotto risulterebbero «sovrapposti»).
          await anna.click('.salotto-testa [data-act="menu-tavolo"]'); await anna.waitForSelector('#menu-tavolo[open]');
          await misura(anna, 'menu-tavolo', w, h, stagione, 'telefono', { sovrapposizioni: false });
          await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
          await anna.click('.salotto .sezione-azione[data-act="regole-tavolo"]'); await anna.waitForSelector('#foglio-regole[open]');
          await misura(anna, 'foglio-regole', w, h, stagione, 'telefono', { sovrapposizioni: false });
          await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
          await anna.click('.salotto .membri [data-act="cambia-nome"]'); await anna.waitForSelector('#foglio-nome[open]');
          await misura(anna, 'foglio-nome', w, h, stagione, 'telefono', { sovrapposizioni: false });
          await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
          await anna.click('.salotto [data-act="regole-tavolo"]'); await anna.waitForSelector('#foglio-regole[open] .regole-scelte');
          await misura(anna, 'foglio-regole-capo', w, h, stagione, 'telefono', { sovrapposizioni: false });
          await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
          await anna.click('.salotto .posto-computer >> nth=0'); await anna.waitForSelector('.salotto .chip-livello');
          await anna.click('.salotto .chip-livello'); await anna.waitForSelector('#foglio-computer[open]');
          await misura(anna, 'foglio-computer', w, h, stagione, 'telefono', { sovrapposizioni: false });
          await anna.click('#foglio-computer [data-act="via-bot"]'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
          await anna.click('.salotto [data-act="cambia-gioco"]'); await anna.waitForSelector('#foglio-giochi[open]');
          await misura(anna, 'foglio-giochi', w, h, stagione, 'telefono', { sovrapposizioni: false });
          await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
          await anna.click('.salotto-testa [data-act="esci"]'); await anna.waitForSelector('#conferma[open]');
          await misura(anna, 'conferma-esci', w, h, stagione, 'telefono', { sovrapposizioni: false });
          await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
        }
        if (vuoi('ospite')) await misura(bruno, 'salotto-ospite', w, h, stagione);
        if (vuoi('tv') && w >= 1366){
          const cTv = await contesto(w, h, quando);
          try {
            const tv = await cTv.newPage();
            await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-salotto .tv-codice');
            await misura(tv, 'tv-attesa', w, h, stagione, w >= 1920 ? 'tv' : 'telefono');
          } finally { await cTv.close(); }
        }
      } finally { await cAnna.close(); await cBruno.close(); }
      // da sola con i posti vuoti: «Invita» e «Computer» su ogni posto, il foglio «Invita» con QR, codice e link
      if (!['telefoni', 'fogli'].some(vuoi)) continue;
      const cTel = await contesto(w, h, quando);
      try {
        const elena = await cTel.newPage();
        await elena.goto(`${srv.url}/#/gioca`); await elena.click('[data-apri="briscola"]'); await elena.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
        await elena.fill('input[name="name"]', 'Elena'); await elena.click('[data-form="nome"] button[type="submit"]');
        await elena.waitForSelector('.salotto [data-act="via"]');
        if (vuoi('telefoni')) await misura(elena, 'salotto-telefoni', w, h, stagione);
        if (vuoi('fogli')){
          await elena.click('.salotto .posto-invita >> nth=0'); await elena.waitForSelector('#foglio-invita[open]');
          await misura(elena, 'foglio-invita', w, h, stagione, 'telefono', { sovrapposizioni: false });
        }
      } finally { await cTel.close(); }
    }
  }
} finally {
  await browser.close();
  await srv.close();
}
await writeFile(`${OUT}design-check.json`, JSON.stringify(esito, null, 1));
console.log(totale ? `${totale} problemi in ${esito.filter((e) => e.problemi.length).length} pagine su ${esito.length}` : `OK: ${esito.length} pagine senza problemi`);
process.exit(totale ? 1 : 0);
