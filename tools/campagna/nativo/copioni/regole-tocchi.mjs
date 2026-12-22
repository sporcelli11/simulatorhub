// «Le vostre regole» della Scopa nella schermata vera del capotavola: prima del Via si cambia il punteggio e si aprono le
// altre regole. Uso: node regole-tocchi.mjs <cartella>   → 0.png, 1.png, 2.png e punti.json (dove cade il dito)
import { writeFileSync, mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { apri } from '../registra.mjs';
const OUT = process.argv[2], g = await apri({ out: join(OUT, 'tmp'), gioco: 'scopa', nomi: ['Marta', 'Luca', 'Zio', 'Nonna'], animali: ['gatto', 'volpe', 'orso', 'pecora'], seme: 5 });
mkdirSync(OUT, { recursive: true }); const p = g.tel[0], foto = (n) => p.screenshot({ path: join(OUT, n + '.png') }), punti = [];
await p.getByText('Tutte', { exact: true }).first().click(); await g.reale(700); await foto(0);
for (const [i, s] of ['16 punti', /^Altre regole/].entries()){ const l = p.locator('dialog[open]').getByText(s).first(), b = await l.boundingBox(); punti.push([Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)]); await l.click(); await g.reale(700); await foto(i + 1); }
writeFileSync(join(OUT, 'punti.json'), JSON.stringify(punti)); console.log(punti); await g.chiudi();
