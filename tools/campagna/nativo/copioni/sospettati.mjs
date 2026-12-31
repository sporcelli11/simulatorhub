// «Chi ha preso il settebello?»: Scopa a coppie, le prime cinque giocate di una smazzata vera. Il settebello è in tavola e lo prende la
// Nonna alla terza giocata, in mezzo ad altre prese. La mano è cercata fra tante mescolate; le mosse sono quelle del computer «Bravo».
import { apri } from '../registra.mjs';
const g = await apri({ out: process.argv[2], gioco: 'scopa', nomi: ['Zio', 'Nonna', 'Marta', 'Luca'], animali: ['orso', 'gufo', 'gatto', 'volpe'], seme: Number(process.env.SEME) || 11 });
const nonna = () => g.posto('Nonna'); let mosse = null;
const buona = (s0, m0) => { if (!s0.table.includes('D7')) return false; const m = g.clona(m0), r = [];
  for (let i = 0; i < 5; i++){ const s = m.state(), a = g.bot(m.view(s.turn), m.legal(s.turn), { level: 'bravo', rnd: () => .99 }); r.push({ seat: s.turn, a, scopa: a.take?.length === s.table.length }); m.act(s.turn, a); }
  const prese = r.map((x) => x.a.take?.length || 0); if (r.some((x) => x.scopa) || r[2].seat !== nonna() || !r[2].a.take?.includes('D7') || r[2].a.take.length !== 1) return false;
  if (prese.filter(Boolean).length < 4 || !prese[1] || !prese[3]) return false; mosse = r; return true; };
await g.cerca(buona); g.segna('mano', { tavola: g.stato().table, mani: g.stato().hands, posti: [0, 1, 2, 3].map(g.nome) });
await g.reale(3500); await g.rallenta(); await g.filma((process.env.FILMA || 'tv').split(',')); await g.att(900);
for (const { seat, a } of mosse){ g.segna('gioca', { nome: g.nome(seat), carta: a.card, prende: a.take || [] }); await g.manda(g.telDi(seat), { t: 'mossa', action: a }); await g.att(a.take?.length ? 2300 : 1500); g.segna('fatta', { tavola: g.stato().table }); }
await g.att(900); await g.chiudi();
