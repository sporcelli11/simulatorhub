// Da soli contro il computer, come fa chi apre desco.games/briscola: la pagina del gioco, Gioca, Contro il computer, prime carte.
import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { apri } from '../registra.mjs';
const OUT = process.argv[2], g = await apri({ out: join(OUT, 'tmp'), gioco: 'briscola', nomi: ['Marta'], seme: 5 }); mkdirSync(OUT, { recursive: true });
const c = await g.tel[0].context().browser().newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'it-IT' });
await c.addInitScript(() => { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', il: new Date().toISOString() })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); });
const h = await c.newPage(); let k = 0; const foto = async (n) => { await g.reale(900); await h.screenshot({ path: join(OUT, `${k++}-${n}.png`) }); console.log(n, h.url().split('#')[1]); };
await h.goto(g.srv.url + '/briscola'); await foto('pagina'); await h.locator('button:visible, a:visible').filter({ hasText: /^\s*Gioca/ }).first().click(); await foto('chi'); await h.getByText('Contro il computer').first().click(); await g.reale(2500); await foto("computer");
await h.screenshot({ path: join(OUT, 'nome.png'), clip: { x: 12, y: 84, width: 376, height: 530 } }); // la domanda senza la barra (tavola 3 di C3)
for (let i = 0; i < 6; i++){ const n = h.locator('input[name="name"]:visible'); if (await n.count()) await n.first().fill('Marta');
  const b = h.locator('button:visible, a.bt:visible').filter({ hasText: /^(Gioca|Via!|Avanti|Siediti|Comincia|Entra)$/ }).first(); if (!(await b.count())) break; const via = (await b.innerText()).includes('Via'); await b.click(); await g.reale(1500); await foto('passo' + i); if (via) break; }
await g.reale(2500); await foto('partita'); await g.chiudi();
