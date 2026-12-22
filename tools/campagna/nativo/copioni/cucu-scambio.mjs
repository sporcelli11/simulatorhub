// Cucù, lo scambio che va male: Marta ha una carta bassa, scambia con Luca e ne prende una più bassa ancora.
import { apri } from '../registra.mjs';
import { rankOf } from '../../../../packages/engine/src/cards.js';
const g = await apri({ out: process.argv[2], gioco: 'cucu', nomi: ['Marta', 'Luca', 'Giulia', 'Nonno'], animali: ['gatto', 'volpe', 'coniglio', 'orso'], seme: Number(process.env.SEME) || 7, opzioni: { vite: 1 } });
const P = (n) => g.posto(n);
await g.cerca((s) => { const v = (n) => rankOf(s.cards[P(n)]); return s.turn === P('Marta') && v('Marta') === 3 && v('Luca') === 1 && v('Giulia') >= 6 && v('Giulia') <= 8 && v('Nonno') >= 5 && v('Nonno') <= 8; }, 3000);
await g.reale(2500); await g.rallenta(); await g.filma((process.env.FILMA || 'tv,tel0,tel1,tel2,tel3').split(','));
g.segna('mano', { carte: g.stato().cards }); await g.att(1800);
await g.tocca(0, '[data-act="scambio"]', 'scambio', 500); await g.att(3600);
await g.tocca(1, '[data-act="tengo"]', 'tiene', 300); await g.att(1800);
await g.tocca(2, '[data-act="tengo"]', 'tiene', 300); await g.att(1800);
await g.tocca(3, '[data-act="tengo"]', 'tiene', 300); await g.att(6500);
await g.chiudi();
