// Prova nel browser di tutti i giochi accesi nel catalogo (L1): per ciascuno Anna apre il tavolo dal menu «Con la TV»,
// la TV apre la pagina del tavolo, gli altri entrano, il capotavola aggiunge i computer e dà il via; poi i telefoni
// giocano a caso (carte con doppio tocco, pulsanti del gioco) per un certo numero di mosse.
// Controlla: la partita parte su TV e telefoni, le mosse passano, nessun errore nella pagina.
// Uso: node tools/e2e/hub-giochi.mjs [id ...]   (senza id: tutti i giochi accesi). Schermate in tools/e2e/out/giochi-*.
import { createRequire } from 'node:module';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { CATALOG } from '../../games/catalog.js';
import { GAMES } from '../../games/index.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const OUT = new URL('./out/', import.meta.url).pathname;
const MOVES = 24;
const NAV = new Set(['cast', 'ferma-tv', 'come-tv', 'pieno', 'specchio', 'salotto', 'ancora', 'gioco', 'bot', 'via-bot', 'via']);
const NAMES = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco'];

/** Quante persone e quanti computer: due persone se si può, poi computer fino a un numero di posti valido. */
function seatsFor(id){
  const { rules, bot } = GAMES[id];
  const allowed = rules.players.allowed || Array.from({ length: rules.players.max - rules.players.min + 1 }, (_, i) => rules.players.min + i);
  const n = allowed.find((k) => k >= 2) ?? allowed[0];
  const four = allowed.includes(4) && bot ? 4 : n; // dove c'è il computer si prova la tavola piena a quattro
  const total = bot ? Math.max(four, 2) : Math.max(n, 2);
  const humans = bot ? 2 : total;
  return { humans, bots: total - humans };
}

const wanted = process.argv.slice(2);
const ids = CATALOG.filter((g) => g.stato === 'gioca' && GAMES[g.id] && (!wanted.length || wanted.includes(g.id))).map((g) => g.id);
const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
let failed = 0;

async function runGame(id){
  const errors = [];
  const ctxs = [];
  const page = async (opts, label) => {
    const ctx = await browser.newContext(opts); ctxs.push(ctx);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
    return p;
  };
  try {
    const { humans, bots } = seatsFor(id);
    const players = [];
    const a = await page({ ...devices['Pixel 7'] }, 'Anna');
    await a.goto(`${srv.url}/#/gioco/${id}`);
    await a.click('[data-act="gioca-tv"]');
    await a.fill('input[name="name"]', 'Anna');
    await a.click('[data-form="nome"] button[type="submit"]');
    await a.waitForSelector('.salotto');
    await a.waitForFunction((g) => document.querySelector('.salotto h1')?.textContent && !/Scegli/.test(document.querySelector('.salotto h1').textContent), id);
    const code = (await a.textContent('.salotto-codice b')).trim();
    players.push(a);
    const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'TV');
    await tv.goto(`${srv.url}/#/tv/${code}`);
    for (let i = 1; i < humans; i++){
      const p = await page({ ...devices[i % 2 ? 'iPhone 13' : 'Pixel 7'] }, NAMES[i]);
      await p.goto(`${srv.url}/#/t/${code}`);
      await p.fill('input[name="name"]', NAMES[i]);
      await p.click('[data-form="nome"] button[type="submit"]');
      await p.waitForSelector('.salotto');
      players.push(p);
    }
    for (let i = 0; i < bots; i++){
      const before = await a.locator('.membri li').count();
      await a.click('[data-act="bot"]');
      await a.waitForFunction((n) => document.querySelectorAll('.membri li').length > n, before);
    }
    await a.waitForSelector('[data-act="via"]:not([disabled])');
    await a.click('[data-act="via"]');
    await a.waitForSelector('.tel-tavolo', { timeout: 10000 });
    await tv.waitForSelector('.tv-tavolo', { timeout: 10000 });
    let moves = 0, idle = 0;
    while (moves < MOVES && idle < 120 && !(await tv.locator('.tv-fine').count())){
      let did = false;
      for (const p of players){
        const next = p.locator('[data-act="avanti"]');
        if (await next.count()){ await next.first().click().catch(() => {}); did = true; continue; }
        const cards = p.locator('.tel-mano [data-play]:not([aria-disabled="true"]):not([disabled])');
        const buttons = [];
        for (const h of await p.locator('.tel [data-act]:not([disabled])').elementHandles()){
          if (!NAV.has(await h.getAttribute('data-act'))) buttons.push(h);
        }
        const nc = await cards.count();
        if (!nc && !buttons.length) continue;
        if (nc && (Math.random() < 0.7 || !buttons.length)){
          const c = cards.nth(Math.floor(Math.random() * nc));
          await c.click().catch(() => {});
          await p.waitForTimeout(60);
          if (await c.count()) await c.click().catch(() => {});
        } else {
          await buttons[Math.floor(Math.random() * buttons.length)].click().catch(() => {});
        }
        moves++; did = true;
        if (moves === Math.floor(MOVES / 2)){
          await p.waitForTimeout(500);
          await p.screenshot({ path: `${OUT}giochi-${id}-telefono.png` });
          await tv.screenshot({ path: `${OUT}giochi-${id}-tv.png` });
        }
      }
      idle = did ? 0 : idle + 1;
      await a.waitForTimeout(did ? 100 : 200);
    }
    const ended = (await tv.locator('.tv-fine').count()) > 0;
    if (moves < Math.floor(MOVES / 2)){ // partita breve: la schermata si prende alla fine
      await a.waitForTimeout(500);
      await a.screenshot({ path: `${OUT}giochi-${id}-telefono.png` });
      await tv.screenshot({ path: `${OUT}giochi-${id}-tv.png` });
    }
    if (!ended && moves < MOVES) throw new Error(`si è fermato dopo ${moves} mosse`);
    if (errors.length) throw new Error(`errori nella pagina: ${errors.slice(0, 3).join(' | ')}`);
    console.log(`· ${id}: ${humans} persone, ${bots} computer, ${moves} mosse${ended ? ', partita finita' : ''}`);
  } catch (e){
    failed++;
    console.error(`✗ ${id}: ${e.message}`);
  } finally {
    for (const c of ctxs) await c.close().catch(() => {});
  }
}

try {
  for (const id of ids) await runGame(id);
} finally {
  await browser.close();
  await srv.close();
}
if (failed){ console.error(`${failed} giochi con problemi`); process.exit(1); }
console.log(`OK: ${ids.length} giochi provati nel browser`);
