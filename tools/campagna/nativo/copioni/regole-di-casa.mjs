// Le domande delle regole di casa, una per una, prese dal foglio «Regole» del telefono di chi apre il tavolo (caroselli).
import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { apri } from '../registra.mjs';
const OUT = process.argv[2], g = await apri({ out: join(OUT, 'tmp'), gioco: 'briscola', nomi: ['Marta', 'Luca', 'Nonno', 'Giulia'], animali: ['gatto', 'volpe', 'orso', 'coniglio'], seme: 5 }); mkdirSync(OUT, { recursive: true });
const p = g.tel[0];
for (const id of (process.env.GIOCHI || 'cucu,briscola,asino,scopa,tombola,trentuno').split(',')){
  await g.manda(0, { t: 'gioco', game: id }); await g.reale(600); await p.getByText('Tutte', { exact: true }).first().click(); await g.reale(400);
  await p.evaluate(() => document.querySelectorAll('dialog[open] details').forEach((d) => { d.open = true; })); await g.reale(300);
  const q = p.locator('dialog[open] fieldset, dialog[open] .opzione, dialog[open] [role="radiogroup"]'); const n = await q.count(); if (!n) console.log((await p.locator('dialog[open]').innerHTML()).slice(0, 1500));
  for (let i = 0; i < n; i++){ const t = (await q.nth(i).innerText()).replace(/\s*\n\s*/g, ' | '); if (/^(Ritmo|Tempo per|Se qualcuno)/.test(t)) continue; console.log(id, i, t); if (!(await q.nth(i).isVisible())) continue; await q.nth(i).scrollIntoViewIfNeeded(); await q.nth(i).screenshot({ path: join(OUT, `${id}-${i}.png`) }); }
  await p.evaluate(() => document.querySelector('dialog[open]')?.close()); await g.reale(200); }
await g.chiudi();
