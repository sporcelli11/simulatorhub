// Due momenti veri per le storie in evidenza (film/evidenza.html): il Cucù mentre Marta decide se tenere o scambiare, e la corsa
// del Cavadduzzu a metà. TV e telefono sono dello stesso istante.   node tools/campagna/nativo/copioni/evidenza.mjs <cartella> cucu|cavadduzzu
import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { apri } from '../registra.mjs'; import { rankOf } from '../../../../packages/engine/src/cards.js';
const [, , OUT, GIOCO] = process.argv; mkdirSync(OUT, { recursive: true }); const comuni = { nomi: ['Marta', 'Luca', 'Giulia', 'Nonno'], animali: ['gatto', 'volpe', 'coniglio', 'orso'] };
const foto = async (g, nome) => { await g.tv.screenshot({ path: join(OUT, `ev-${nome}-tv.png`) }); await g.tel[0].screenshot({ path: join(OUT, `ev-${nome}-tel.png`) }); console.log(nome); };
if (GIOCO === 'cucu'){ const g = await apri({ out: join(OUT, 'tmp'), gioco: 'cucu', seme: 7, ...comuni }), P = () => g.posto('Marta');
  await g.cerca((s) => s.turn === P() && rankOf(s.cards[P()]) === 4, 3000); await g.reale(5000); await foto(g, 'cucu'); await g.chiudi(); }
if (GIOCO === 'cavadduzzu'){ const g = await apri({ out: join(OUT, 'tmp'), gioco: 'cavadduzzu', seme: 5, ...comuni }); await g.manda(0, { t: 'via' }); await g.tv.waitForSelector('.tv-tavolo'); await g.reale(1200);
  for (const i of [2, 1, 3, 0]) await g.tocca(i, `[data-act="punta:${'DCSB'[i]}"]`, 'sceglie');
  for (let i = 0; i < 900 && g.stato().uscite.length < 9; i++) await g.reale(100); await g.reale(900); await foto(g, 'cavadduzzu'); await g.chiudi(); }
process.exit(0);
