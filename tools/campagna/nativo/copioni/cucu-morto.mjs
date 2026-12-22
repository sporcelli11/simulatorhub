// Cucù con «Il gioco del morto» (Bari): il Nonno è fuori, chiama Marta, lei risponde e gli cede la vita e la carta.
import { apri } from '../registra.mjs';
import { rankOf } from '../../../../packages/engine/src/cards.js';
const g = await apri({ out: process.argv[2], gioco: 'cucu', nomi: ['Nonno', 'Luca', 'Marta', 'Giulia'], animali: ['orso', 'volpe', 'gatto', 'coniglio'], seme: Number(process.env.SEME) || 7, opzioni: { vite: 1, morto: true } });
// serve una prima mano in cui, se tutti tengono, perde solo il Nonno; nella seconda dà le carte Luca (il primo vivo dopo l'ultimo posto), quindi Marta si può chiamare
await g.cerca((s, m) => {
  const N0 = g.posto('Nonno'), M0 = g.posto('Marta');
  const v = s.cards.map(rankOf); if (!(v.every((x, i) => i === N0 || x > v[N0]) && v[N0] <= 3 && !s.shown.some(Boolean))) return false;
  const p = g.clona(m); for (let k = 0; k < 8 && p.state().phase === 'giro'; k++) p.act(p.state().turn, { type: 'tengo' });
  const d = (p.act(N0, { type: 'avanti' }), p.state()); return d.turn === M0 && !d.shown.some(Boolean) && [6, 7].includes(rankOf(d.cards[M0]));   // Marta è tranquilla: ha una carta buona e coperta
});
const N = g.posto('Nonno'), M = g.posto('Marta');
await g.reale(1500);
for (let k = 0; k < 12 && g.stato().phase === 'giro'; k++){ await g.mossa(g.stato().turn, { type: 'tengo' }); await g.reale(1700); }
await g.reale(5000);
await g.rallenta(); await g.filma((process.env.FILMA || 'tv,tel0,tel2').split(','));
await g.att(500); if (g.stato().phase === 'scoperta') await g.mossa(N, { type: 'avanti' }); g.segna('mano2', { carte: g.stato().cards, turno: g.nome(g.stato().turn), mazziere: g.nome(g.stato().dealer) });
await g.att(2600);
// si gioca finché tocca a Marta (o a chi viene prima), poi il Nonno chiama
await g.tocca(0, '.cu-apri summary >> text=Chiama qualcuno', 'apre'); await g.att(900);
await g.tocca(0, `[data-act^="chiama:${M}:"]`, 'chiama'); await g.att(3400);
await g.tocca(2, `[data-act^="rispondi:${N}"]`, 'risponde', 500); await g.att(600); g.segna('cede', { vite: g.stato().lives });
await g.att(6000); await g.chiudi();
