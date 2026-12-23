// Il giro di prova di un gioco, come lo vede chi non lo conosce: una schermata a passo.
//   node tools/campagna/nativo/copioni/prova.mjs <cartella> [gioco] [quanti passi]
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { startDevServer } from '../../../../services/signal/src/dev-server.js';
const pw = createRequire(import.meta.url)('playwright'), [,, OUT, id = 'scopa', quanti = '4'] = process.argv; mkdirSync(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 }), env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k))), b = await pw.chromium.launch({ env });
const c = await b.newContext({ ...pw.devices['Pixel 7'], viewport: { width: 400, height: 860 }, screen: { width: 400, height: 860 }, deviceScaleFactor: 2, locale: 'it-IT', serviceWorkers: 'block' });
await c.addInitScript(() => { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', quando: Date.now(), il: new Date().toISOString() })); localStorage.setItem('desco.animale', 'coniglio'); });
const p = await c.newPage(); await p.goto(`${srv.url}/hub/#/gioco/${id}`); await p.click(`a[href="#/prova/${id}"]`); await p.waitForSelector('.guida-prova');
for (let i = 0; i < +quanti; i++){ await p.waitForTimeout(1800); await p.screenshot({ path: `${OUT}/prova-${id}-${i}.png` }); console.log(i, await p.locator('.guida-testo').innerText()); const a = p.locator('[data-guida="avanti"]'); if (!(await a.count())) break; await a.click(); }
await b.close(); await srv.close?.(); process.exit(0);
