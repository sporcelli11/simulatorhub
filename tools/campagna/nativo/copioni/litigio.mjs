// «Minuti senza litigare»: una smazzata intera di Briscola a coppie, Papà e Mamma contro Zia e Zio. Si filmano tre momenti veri: il
// carico di Papà che finisce agli altri, la presa della Zia con l'asso di briscola che aveva in mano dall'inizio, i punti alla fine.
// La mano è cercata fra tante mescolate; le mosse sono quelle del computer «Normale».
import { apri } from '../registra.mjs';
const g = await apri({ out: process.argv[2], gioco: 'briscola', opzioni: { partita: 1 }, nomi: ['Papà', 'Zia', 'Mamma', 'Zio'], animali: ['orso', 'volpe', 'gufo', 'tartaruga'], seme: Number(process.env.SEME) || 21 });
const V = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 }, punti = (c) => V[c.slice(1)] || 0; let mosse, A, B;
const buona = (s0, m0) => { const pa = g.posto('Papà'), zi = g.posto('Zia'), br = s0.briscola[0]; if (!s0.hands[zi].includes(br + '1')) return false;
  const m = g.clona(m0), r = []; let k = 0, a1 = -1, b1 = -1;
  while (m.state().phase === 'play' && k++ < 60){ const s = m.state(), a = g.bot(m.view(s.turn), m.legal(s.turn), { level: 'normale', rnd: () => .5 }); r.push({ seat: s.turn, a }); m.act(s.turn, a); const t = m.state().lastTrick;
    if (r.length % 4 === 0){ const n = t.cards.reduce((q, c) => q + punti(c.card), 0), carico = t.cards.find((c) => c.seat === pa).card, asso = t.cards.find((c) => c.seat === zi).card;
      if (a1 < 0 && r.length <= 16 && /3$/.test(carico) && carico[0] !== br && t.winner % 2 !== pa % 2) a1 = r.length / 4 - 1; else if (a1 >= 0 && asso === br + '1' && t.winner === zi && n >= 20) b1 = r.length / 4 - 1; } }
  const p = m.state().summary?.points; if (a1 < 0 || b1 < 0 || p[zi % 2] <= 60) return false; mosse = r; A = a1; B = b1; console.log('momenti', A, B, p); return true; };
await g.cerca(buona); g.segna('mano', { briscola: g.stato().briscola, mani: g.stato().hands, posti: [0, 1, 2, 3].map(g.nome), A, B });
await g.reale(3500); await g.tel[g.telDi(g.posto('Zia'))].screenshot({ path: process.argv[2] + '/zia-inizio.png' }); await g.tv.screenshot({ path: process.argv[2] + '/tv-inizio.png' });
await g.filma(['tv']); let lento = false;
for (let i = 0; i < mosse.length; i++){ const { seat, a } = mosse[i], mano = Math.floor(i / 4), film = mano === A || mano === B || i >= mosse.length - 1;
  if (film !== lento){ if (film) await g.reale(1500); await g.rallenta(film ? 5 : 1); lento = film; if (film) await g.att(500); }
  if (film) g.segna('gioca', { mano, nome: g.nome(seat), carta: a.card }); const no = g.stato().moveNo ?? null; await g.manda(g.telDi(seat), { t: 'mossa', action: a }); await g.att(film ? (i % 4 === 3 ? 2600 : 1000) : 450);
  if (film && i % 4 === 3) g.segna('presa', { mano, da: g.stato().lastTrick && g.nome(g.stato().lastTrick.winner), carte: g.stato().lastTrick?.cards.map((c) => c.card) }); }
g.segna('fine', { punti: g.stato().summary?.points }); await g.att(4500); await g.rallenta(1); await g.reale(6000); await g.tv.screenshot({ path: process.argv[2] + '/tv-fine.png' }); await g.chiudi();
