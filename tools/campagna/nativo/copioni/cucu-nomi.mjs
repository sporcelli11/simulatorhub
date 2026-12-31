// Cucù, per il Reel dei nomi: tre registrazioni vere con le stesse quattro persone.
//   node cucu-nomi.mjs <cartella> cambio   Marta ha una carta bassa, la cambia con Luca e se ne libera; Luca perde una vita
//   node cucu-nomi.mjs <cartella> mamone   «Il Mamone» (Bari): chi gira il tre di bastoni perde una vita; poi la mano dopo, con un re: «Cucù!»
//   node cucu-nomi.mjs <cartella> morto    «Il gioco del morto» (Bari): lo Zio è fuori, chiama Luca, lui risponde e gli cede la vita
import { apri } from '../registra.mjs';
import { rankOf } from '../../../../packages/engine/src/cards.js';
const [, , out, che] = process.argv, NOMI = ['Marta', 'Luca', 'Nonna', 'Zio'], ANIMALI = ['gatto', 'volpe', 'gufo', 'orso'];
const g = await apri({ out, gioco: 'cucu', nomi: NOMI, animali: ANIMALI, seme: Number(process.env.SEME) || 11, opzioni: { cambio: { vite: 3 }, mamone: { vite: 3, mamone: true }, morto: { vite: 1, morto: true } }[che] });
const P = (n) => g.posto(n), tutti = NOMI.map(P), filma = (x) => g.filma((process.env.FILMA || x).split(','));
if (che === 'cambio'){
  await g.cerca((s) => { const v = (n) => rankOf(s.cards[P(n)]); return s.turn === P('Marta') && v('Marta') === 1 && v('Luca') === 7 && v('Nonna') === 8 && v('Zio') === 6 && !s.shown.some(Boolean); }, 60000);
  await g.reale(4500); await g.rallenta(); await filma('tv,tel0,tel1'); g.segna('mano', { carte: g.stato().cards }); await g.att(1600);
  await g.tocca(0, '[data-act="scambio"]', 'scambio', 500); await g.att(3000);
  await g.tocca(1, '[data-act="tengo"]', 'tiene', 300); await g.att(1300); await g.tocca(2, '[data-act="tengo"]', 'tiene', 300); await g.att(1300); await g.tocca(3, '[data-act="tengo"]', 'tiene', 300); await g.att(6500);
}
if (che === 'mamone'){
  await g.cerca((s, m) => { const v = s.cards.map(rankOf); if (s.turn !== P('Marta') || s.cards[P('Nonna')] !== 'B3' || s.shown.some(Boolean) || v.filter((x) => x < 3).length !== 1 || v[P('Zio')] !== 2) return false;
    const p = g.clona(m); for (let k = 0; k < 8 && p.state().phase === 'giro'; k++) p.act(p.state().turn, { type: 'tengo' }); p.act(P('Marta'), { type: 'avanti' }); const d = p.state(); return d.cards.filter((c) => c && rankOf(c) === 10).length === 1 && d.cards.filter((c) => c && rankOf(c) === 9).length === 1; }, 120000);
  await g.reale(4500); for (let k = 0; k < 3; k++){ await g.mossa(g.stato().turn, { type: 'tengo' }); await g.reale(1500); }
  await g.rallenta(); await filma('tv,tel2'); g.segna('mano', { carte: g.stato().cards }); await g.att(400); await g.mossa(g.stato().turn, { type: 'tengo' }); await g.att(6800);
  if (g.stato().phase === 'scoperta') await g.mossa(P('Marta'), { type: 'avanti' }); g.segna('nuova', { carte: g.stato().cards }); await g.att(4200);
}
if (che === 'morto'){
  await g.cerca((s, m) => { const Z = P('Zio'), M = P('Luca'), v = s.cards.map(rankOf); if (!(v.every((x, i) => i === Z || x > v[Z]) && v[Z] <= 3 && !s.shown.some(Boolean))) return false;
    const p = g.clona(m); for (let k = 0; k < 8 && p.state().phase === 'giro'; k++) p.act(p.state().turn, { type: 'tengo' }); p.act(Z, { type: 'avanti' }); const d = p.state(); return d.dealer !== M && !d.shown.some(Boolean) && rankOf(d.cards[M]) >= 5; }, 120000);
  await g.reale(1500); for (let k = 0; k < 12 && g.stato().phase === 'giro'; k++){ await g.mossa(g.stato().turn, { type: 'tengo' }); await g.reale(1700); }
  await g.reale(5000); await g.rallenta(); await filma('tv,tel1,tel3'); await g.att(300); if (g.stato().phase === 'scoperta') await g.mossa(P('Zio'), { type: 'avanti' }); g.segna('mano2', { carte: g.stato().cards, mazziere: g.nome(g.stato().dealer) }); await g.att(2200);
  await g.tocca(3, '.cu-apri summary >> text=Chiama qualcuno', 'apre'); await g.att(900);
  await g.tocca(3, `[data-act^="chiama:${P('Luca')}:"]`, 'chiama'); g.segna('frase', { voce: g.stato().voce }); await g.att(3200);
  await g.tocca(1, `[data-act^="rispondi:${P('Zio')}"]`, 'risponde', 500); await g.att(600); g.segna('cede', { vite: g.stato().lives, voce: g.stato().voce }); await g.att(5500);
}
void tutti; await g.chiudi();
