// La TV a fine smazzata: il conto della Scopa come lo mostra il tavolo, dopo una mano giocata dal computer «Bravo».
// Uso: node conto.mjs <cartella>   → tv-meta.png (metà mano), tv-conto-N.png (il conto che si compone)
import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { apri } from '../registra.mjs';
const OUT = process.argv[2], g = await apri({ out: join(OUT, 'tmp'), gioco: 'scopa', nomi: ['Nonna', 'Zio', 'Marta', 'Luca'], animali: ['gufo', 'orso', 'gatto', 'volpe'], seme: Number(process.env.SEME) || 9 });
mkdirSync(OUT, { recursive: true }); await g.cerca(() => true);
const foto = (n, q = g.tv) => q.screenshot({ path: join(OUT, n + '.png') });
for (let i = 0; g.stato().phase === 'play'; i++){
  const s = g.stato(), m = g.partita(), a = g.bot(m.view(s.turn), m.legal(s.turn), { level: 'bravo', rnd: () => .99 });
  if (i === 14){ await g.reale(1600); await foto('tv-meta'); await foto('tel-meta', g.tel[g.telDi(s.turn)]); }
  await g.manda(g.telDi(s.turn), { t: 'mossa', action: a }); for (let k = 0; k < 60 && g.stato().moveNo === s.moveNo; k++) await g.reale(50); await g.reale(60);
}
for (let k = 0; k < 9; k++){ await foto('tv-conto-' + k); await g.reale(900); }
console.log(JSON.stringify(g.stato().summary).slice(0, 300)); await g.chiudi();
