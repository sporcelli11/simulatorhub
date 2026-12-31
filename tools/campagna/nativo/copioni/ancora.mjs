// Il telefono di chi ha aperto il tavolo a fine partita: «Ancora una». Una Briscola in due, una smazzata, giocata dal computer «Bravo».
// Uso: node ancora.mjs <cartella>   → tel-fine.png, tv-fine.png
import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { apri } from '../registra.mjs';
const OUT = process.argv[2], g = await apri({ out: join(OUT, 'tmp'), gioco: 'briscola', opzioni: { partita: 1 }, nomi: ['Marta', 'Nonno'], animali: ['gatto', 'orso'], seme: Number(process.env.SEME) || 3 });
mkdirSync(OUT, { recursive: true }); await g.cerca(() => true);
while (g.stato().phase === 'play'){ const s = g.stato(), n = s.trick.length + s.won.flat().length, m = g.partita(); await g.manda(g.telDi(s.turn), { t: 'mossa', action: g.bot(m.view(s.turn), m.legal(s.turn), { level: 'bravo', rnd: () => .99 }) }); for (let k = 0; k < 60 && g.stato().trick.length + g.stato().won.flat().length === n; k++) await g.reale(30); await g.reale(250); }
await g.tel[0].waitForSelector('[data-act="ancora"]', { timeout: 60000 }); await g.reale(2500); console.log(JSON.stringify(await g.tel[0].locator('[data-act="ancora"]').first().boundingBox())); await g.tel[0].screenshot({ path: join(OUT, 'tel-fine.png') }); await g.tv.screenshot({ path: join(OUT, 'tv-fine.png') }); await g.chiudi();
