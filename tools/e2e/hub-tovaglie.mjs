// Prova nel browser delle tovaglie del tavolo (packages/giocatore/src/tovaglie.js): il capotavola sceglie «Natale» dal
// menu «⋯» del telefono e la tovaglia cambia sul suo telefono, sulla TV e sul telefono dell'altro giocatore; «Verde» la
// rimette. Fuori dalle feste (1° dicembre - 6 gennaio) Natale non c'è: la prova controlla solo che la scelta manchi.
// Schermate in tools/e2e/out/tovaglia-*. Uso: npx vite build && node tools/e2e/hub-tovaglie.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { tempoDiFeste } from '../../packages/giocatore/src/tovaglie.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const fails = [];
const check = (label, cond, detail = '') => { console.log(`${cond ? '✓' : '✗'} ${label}${cond ? '' : `: ${detail}`}`); if (!cond) fails.push(label); };

async function apri(path, { tv = false, nome = 'Anna' } = {}){
  const ctx = await browser.newContext({ viewport: tv ? { width: 1920, height: 1080 } : { width: 411, height: 891 }, deviceScaleFactor: tv ? 1 : 2, hasTouch: !tv, reducedMotion: 'reduce' });
  await ctx.addInitScript(([nm]) => { try { localStorage.setItem('desco.chiave', `prova-tovaglia-${nm}`); localStorage.setItem('desco.nome', nm); localStorage.setItem('desco.intro', '1'); } catch { /* */ } }, [nome]);
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', (e) => p.errori.push(e.message));
  await p.goto(`${srv.url}/${path}`);
  return p;
}
const tovaglia = (p) => p.evaluate(() => document.documentElement.dataset.tovaglia || 'verde');
const aspetta = async (p, v) => { for (let i = 0; i < 40 && await tovaglia(p) !== v; i++) await p.waitForTimeout(100); return tovaglia(p); };

try {
  const r = await fetch(`${srv.url}/api/tavoli`, { method: 'POST' });
  const { code } = await r.json();
  const anna = await apri(`#/t/${code}`, { nome: 'Anna' });
  await anna.waitForSelector('[data-act="menu-tavolo"]', { timeout: 10000 });
  const bruno = await apri(`#/t/${code}`, { nome: 'Bruno' });
  await bruno.waitForSelector('[data-act="menu-tavolo"]', { timeout: 10000 });
  const tv = await apri(`#/tv/${code}`, { tv: true });
  await tv.waitForSelector('.tv-tavolo, .tv', { timeout: 10000 });
  await anna.waitForTimeout(600);
  check('di base il tavolo è verde', await tovaglia(anna) === 'verde' && await tovaglia(tv) === 'verde');
  await anna.click('[data-act="menu-tavolo"]');
  await anna.waitForSelector('#menu-tavolo[open]');
  const scelta = await anna.$('#menu-tavolo [data-act="tovaglia"][data-val="natale"]');
  if (!tempoDiFeste()){
    check('fuori dalle feste niente scelta della tovaglia', !scelta);
  } else {
    check('il capotavola trova «Natale» nel menu', !!scelta);
    await scelta.click();
    check('Natale sul telefono del capotavola', await aspetta(anna, 'natale') === 'natale');
    await anna.waitForTimeout(400);
    check('il menu resta aperto e segna Natale', !!(await anna.$('#menu-tavolo[open] [data-act="tovaglia"][data-val="natale"][aria-checked="true"]')));
    check('Natale sulla TV', await aspetta(tv, 'natale') === 'natale');
    check('Natale sul telefono dell\'altro', await aspetta(bruno, 'natale') === 'natale');
    await anna.screenshot({ path: `${OUT}tovaglia-menu-natale.png` });
    await bruno.click('[data-act="menu-tavolo"]'); await bruno.waitForSelector('#menu-tavolo[open]');
    check('chi non è capotavola non la sceglie', !(await bruno.$('#menu-tavolo [data-act="tovaglia"]')));
    await bruno.keyboard.press('Escape');
    await anna.keyboard.press('Escape');
    await anna.waitForTimeout(300);
    await anna.screenshot({ path: `${OUT}tovaglia-natale-telefono.png` });
    await tv.screenshot({ path: `${OUT}tovaglia-natale-tv.png` });
    const sfondo = await tv.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
    check('il fondo della TV è il rosso delle feste', sfondo === 'rgb(126, 33, 27)', sfondo);
    await anna.click('[data-act="menu-tavolo"]'); await anna.waitForSelector('#menu-tavolo[open]');
    await anna.click('#menu-tavolo [data-act="tovaglia"][data-val="verde"]');
    check('«Verde» rimette il panno verde, anche sulla TV', await aspetta(tv, 'verde') === 'verde' && await aspetta(bruno, 'verde') === 'verde');
    // uscire dal tavolo toglie la tovaglia: il menu dell'app resta verde
    await anna.click('#menu-tavolo [data-act="tovaglia"][data-val="natale"]');
    await aspetta(bruno, 'natale');
    await bruno.goto(`${srv.url}/#/`); await bruno.waitForTimeout(500);
    check('fuori dal tavolo il menu torna verde', await tovaglia(bruno) === 'verde');
  }
  for (const [n, p] of [['Anna', anna], ['Bruno', bruno], ['TV', tv]]) check(`${n}: nessun errore nella pagina`, !p.errori.length, p.errori.join(' · '));
} finally {
  await browser.close(); await srv.close();
}
console.log(fails.length ? `\n${fails.length} prove fallite` : '\nTovaglie: tutto bene');
process.exit(fails.length ? 1 : 0);
