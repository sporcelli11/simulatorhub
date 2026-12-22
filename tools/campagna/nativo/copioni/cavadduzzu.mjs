// La corsa dei cavalli: ognuno sceglie, le carte escono da sole, un cavallo arriva.
import { apri } from '../registra.mjs';
const g = await apri({ out: process.argv[2], gioco: 'cavadduzzu', nomi: ['Nonno', 'Marta', 'Luca', 'Giulia'], seme: Number(process.env.SEME) || 5 });
await g.manda(0, { t: 'via' }); await g.tv.waitForSelector('.tv-tavolo'); await g.reale(1200);
await g.rallenta(); await g.filma((process.env.FILMA || 'tv,tel1').split(','));
await g.att(700);
const scelte = (process.env.SCELTE || 'D,C,S,B').split(',');
for (const i of [2, 1, 3, 0]){ await g.tocca(i, `[data-act="punta:${scelte[i]}"]`, 'sceglie'); await g.att(350); }
g.segna('parte'); let n = 0;
for (;;){ await g.reale(50); const s = g.stato(); if (s.uscite.length > n){ n = s.uscite.length; g.segna('carta', { carta: s.uscite[n - 1], pos: { ...s.pos } }); } if (s.phase === 'over') { g.segna('arrivo', { vince: s.vince }); break; } }
await g.att(3500); await g.chiudi();
