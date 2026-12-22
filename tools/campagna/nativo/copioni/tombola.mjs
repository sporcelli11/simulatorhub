// La Tombola con la Smorfia: i numeri escono da soli, i telefoni segnano, qualcuno fa tombola.
// node copioni/tombola.mjs <cartella>   (SEME, NUMERI: quanti numeri prima di chiudere)
import { apri } from '../registra.mjs';
const g = await apri({ out: process.argv[2], gioco: 'tombola', nomi: ['Nonno', 'Marta', 'Luca', 'Giulia'], seme: Number(process.env.SEME) || 11, opzioni: { smorfia: process.env.SMORFIA || 'napoletana', cartelle: 1 } });
const N = Number(process.env.NUMERI) || 6; let n = 0;
// una partita in cui i primi numeri hanno tutti la figura e l'ultimo che si vede è FINALE (25, Natale)
const { SMORFIE } = await import('../../../../games/tombola/smorfie.js'); const S = SMORFIE[process.env.SMORFIA || 'napoletana'], F = Number(process.env.FINALE) || 0;
await g.rallenta();
await g.cerca((s) => { const b = s.bag.slice(0, N), di = (n) => s.cards[g.posto(n)].flat(3); if (process.env.ZERO && b.some((x) => di(process.env.ZERO).includes(x))) return false; return b.every((x) => S[x]?.[2] && !['sangue', 'ospedale', 'bastone', 'coltello', 'sbarre', 'ladro'].includes(S[x][2])) && (!F || b[N - 1] === F); }, 2e6);
await g.filma((process.env.FILMA || 'tv,tel0,tel1,tel2,tel3').split(','));
g.segna('inizio');
while (n < N){ await g.reale(60); const s = g.stato(); if (!s) break; if (s.drawnCount > n){ n = s.drawnCount; g.segna('numero', { n: s.bag[n - 1], premi: s.prizes.filter((p) => p.draw === n).map((p) => ({ premio: p.prize, chi: p.winners.map((w) => g.nome(w.seat)) })) }); } if (s.phase !== 'play') break; }
await g.att(3000); await g.chiudi();
