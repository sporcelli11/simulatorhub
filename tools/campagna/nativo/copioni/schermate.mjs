// Schermate vere del telefono per caroselli e storie: inizio, catalogo, partita da soli contro il computer, scelte del
// tavolo dei giochi con le regole di casa. Uso: node schermate.mjs <cartella>
import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { apri } from '../registra.mjs';
const OUT = process.argv[2], g = await apri({ out: join(OUT, 'tmp'), gioco: 'briscola', nomi: ['Marta', 'Luca', 'Nonno', 'Giulia'], animali: ['gatto', 'volpe', 'orso', 'coniglio'], seme: 5 });
mkdirSync(OUT, { recursive: true }); const p = g.tel[0], foto = async (q, n) => { await g.reale(700); await q.screenshot({ path: join(OUT, n + '.png') }); console.log(n); };
const parte = (process.env.PARTE || 'regole,solo').split(',');
if (parte.includes('regole')) for (const id of (process.env.GIOCHI || 'cucu,briscola,asino,trentuno,scopa,tombola').split(',')){
  await g.manda(0, { t: 'gioco', game: id }); await g.reale(700); await foto(p, 'salotto-' + id);
  await p.getByText('Tutte', { exact: true }).first().click(); await g.reale(500); await foto(p, 'regole-' + id);
  await p.evaluate(() => { const d = document.querySelector('dialog[open]'); const q = d && [...d.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || d; q?.scrollBy(0, 560); }); await foto(p, 'regole2-' + id);
  await p.evaluate(() => document.querySelector('dialog[open]')?.close()); await g.reale(200); }
if (parte.includes('solo')){
const c = await p.context().browser().newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'it-IT' });
await c.addInitScript(() => localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', il: new Date().toISOString() })));
const h = await c.newPage(); await h.goto(g.srv.url + '/'); await foto(h, 'casa');
await h.getByText('Gioca', { exact: true }).first().click(); await foto(h, 'gioca');
await h.getByText('Briscola', { exact: true }).first().click(); await foto(h, 'solo-1'); console.log(h.url(), (await h.locator('main').last().innerText()).slice(0, 500).replace(/\n+/g, ' / ')); }
await g.chiudi();
