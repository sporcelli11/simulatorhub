// Conta le parole che si vedono su ogni schermo del telefono (390×844): serve all'audit «meno testo» (redesign/17).
// Conta il testo visibile dentro il foglio aperto, se c'è, altrimenti dentro la pagina; mette da parte la parte fuori
// dal primo schermo. Uso: node tools/qa/parole.mjs [--foto cartella]   (dopo la build). Scrive una tabella e, con
// --foto, una schermata per schermo.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const iFoto = process.argv.indexOf('--foto');
const FOTO = iFoto > 0 ? process.argv[iFoto + 1].replace(/\/?$/, '/') : null;
if (FOTO) await mkdir(FOTO, { recursive: true });

const srv = await startDevServer({ port: 0 });
const browser = await pw.chromium.launch();
const righe = [];

function conta(){
  const radice = document.querySelector('dialog[open]') || document.querySelector('#app') || document.body;
  const alto = window.innerHeight;
  let tutte = 0, primo = 0;
  const w = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()){
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement; if (!el || el.closest('.solo-voce, [hidden], [aria-hidden="true"] .solo-voce, script, style, svg')) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) continue;
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    const k = t.split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
    tutte += k; if (b.top < alto && b.bottom > 0) primo += k;
  }
  return { tutte, primo };
}
async function misura(p, nome){
  await p.waitForTimeout(500);
  const c = await p.evaluate(conta);
  righe.push({ nome, ...c });
  if (FOTO) await p.screenshot({ path: `${FOTO}${nome}.png`, fullPage: true });
  console.log(`${nome.padEnd(26)} ${String(c.primo).padStart(4)} nel primo schermo · ${String(c.tutte).padStart(4)} in tutto`);
}
const telefono = () => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const chiudi = async (p) => { await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog[open]')); };

try {
  const MENU = { inizio: '/', 'che-gioco': '/gioca', categoria: '/giochi/classici', scheda: '/gioco/briscola',
    regole: '/gioco/burraco/regole', entra: '/entra', mazzo: '/mazzo', come: '/come', cammino: '/cammino',
    classifiche: '/classifiche', account: '/account', 'leghe-spiega-1': '/leghe/come/1', 'leghe-spiega-2': '/leghe/come/2',
    'leghe-spiega-3': '/leghe/come/3', 'leghe-spiega-4': '/leghe/come/4', leghe: '/leghe', 'lega-nuova': '/leghe/nuova' };
  for (const [nome, rotta] of Object.entries(MENU)){
    const ctx = await telefono();
    await ctx.addInitScript(() => localStorage.setItem('desco.leghe.spiegate', '1'));
    try {
      const p = await ctx.newPage();
      await p.goto(`${srv.url}/#${rotta}`); await p.waitForSelector('.pagina');
      await misura(p, nome);
    } catch (e){ console.log(`${nome}: non misurato (${String(e.message).split('\n')[0]})`); }
    finally { await ctx.close(); }
  }
  // al tavolo: nome, tavolo del capotavola con i suoi fogli, partita contro il computer
  const ctx = await telefono();
  try {
    const p = await ctx.newPage();
    await p.goto(`${srv.url}/#/gioca`); await p.click('[data-apri="briscola"]'); await p.waitForSelector('#foglio-modi[open]');
    await misura(p, 'foglio-modi');
    await p.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]'); await p.waitForSelector('[data-form="nome"]');
    await misura(p, 'nome');
    await p.fill('input[name="name"]', 'Anna'); await p.click('[data-form="nome"] button[type="submit"]');
    await p.waitForSelector('.salotto [data-act="via"]');
    await misura(p, 'tavolo');
    await p.click('.salotto-testa [data-act="menu-tavolo"]'); await p.waitForSelector('#menu-tavolo[open]');
    await misura(p, 'menu-tavolo'); await chiudi(p);
    await p.click('.salotto [data-act="regole-tavolo"]'); await p.waitForSelector('#foglio-regole[open]');
    await misura(p, 'foglio-regole'); await chiudi(p);
    await p.click('.salotto .posto-invita >> nth=0'); await p.waitForSelector('#foglio-invita[open]');
    await misura(p, 'foglio-invita'); await chiudi(p);
    await p.click('.salotto .posto-computer >> nth=0'); await p.waitForSelector('.salotto .chip-livello');
    await p.click('.salotto .chip-livello'); await p.waitForSelector('#foglio-computer[open]');
    await misura(p, 'foglio-computer'); await p.click('#foglio-computer [data-act="via-bot"]');
    await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    while (await p.locator('.salotto .posto-computer').count()){ await p.click('.salotto .posto-computer >> nth=0'); await p.waitForTimeout(300); }
    await p.click('.salotto [data-act="via"]'); await p.waitForSelector('.carta', { timeout: 15000 });
    await p.waitForTimeout(2500);
    await misura(p, 'partita');
  } catch (e){ console.log(`tavolo: fermo (${String(e.message).split('\n')[0]})`); }
  finally { await ctx.close(); }
} finally { await browser.close(); await srv.close(); }
console.log(`\nTotale: ${righe.reduce((s, r) => s + r.tutte, 0)} parole su ${righe.length} schermi`);
