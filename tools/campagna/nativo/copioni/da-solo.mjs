// Da soli contro il computer, come fa chi apre desco.games/briscola: la pagina del gioco, Gioca, Contro il computer, prime carte.
import { mkdirSync } from 'node:fs'; import { createRequire } from 'node:module'; import { join } from 'node:path'; import { apri } from '../registra.mjs';
const OUT = process.argv[2], g = await apri({ out: join(OUT, 'tmp'), gioco: 'briscola', nomi: ['Marta'], seme: 5 }); mkdirSync(OUT, { recursive: true });
const c = await g.tel[0].context().browser().newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'it-IT' });
await c.addInitScript(() => { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', il: new Date().toISOString() })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); });
const h = await c.newPage(); let k = 0; const foto = async (n) => { await g.reale(900); await h.screenshot({ path: join(OUT, `${k++}-${n}.png`) }); console.log(n, h.url().split('#')[1]); };
// le prime due si prendono dal sito vero: lì gli account sono accesi e il foglio lo dice. Il resto in locale, per non aprire tavoli sul sito
{ const b = await createRequire(import.meta.url)('playwright').chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), v = await b.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'it-IT' });
  await v.addInitScript(() => localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', il: new Date().toISOString() }))); const q = await v.newPage(); await q.goto((process.env.SITO || 'https://desco.games') + '/briscola'); await g.reale(3000); await q.screenshot({ path: join(OUT, '0-pagina.png') });
  await q.locator('button:visible, a:visible').filter({ hasText: /^\s*Gioca/ }).first().click(); await g.reale(1200); await q.screenshot({ path: join(OUT, '1-chi.png') }); await b.close(); }
k = 2; await h.goto(g.srv.url + '/briscola'); await h.locator('button:visible, a:visible').filter({ hasText: /^\s*Gioca/ }).first().click(); await g.reale(600);
await h.getByText('Contro il computer').first().click(); await g.reale(2500); await foto("computer");
for (let i = 0; i < 6; i++){ const n = h.locator('input[name="name"]:visible'); if (await n.count()) await n.first().fill('Marta');
  const b = h.locator('button:visible, a.bt:visible').filter({ hasText: /^(Gioca|Via!|Avanti|Siediti|Comincia|Entra)$/ }).first(); if (!(await b.count())) break; const via = (await b.innerText()).includes('Via'); await b.click(); await g.reale(1500); await foto('passo' + i); if (via) break; }
await g.reale(2500); await foto('partita'); await g.chiudi();
