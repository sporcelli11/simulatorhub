// Un gioco di Natale sulla TV, per la sequenza con tutte le arene: node copioni/arene.mjs <cartella>
// GIOCO=<id>, PRIMA=<mosse già fatte quando si comincia a filmare>, MOSSE=<mosse filmate>, OGNI=<ms tra l'una e l'altra>
import { apri } from '../registra.mjs';
const id = process.env.GIOCO, PRIMA = Number(process.env.PRIMA) || 0, MOSSE = Number(process.env.MOSSE) || 4, OGNI = Number(process.env.OGNI) || 1500;
const g = await apri({ out: process.argv[2], gioco: id, nomi: ['Nonno', 'Marta', 'Luca', 'Giulia'], seme: Number(process.env.SEME) || 4 });
/** La prossima mossa sensata: quella del computer del gioco, o per i mimi e i nomi una mossa di mano. */
function prossima(m){
  for (let p = 0; p < 4; p++){
    const l = m.legal(p); if (!l.length) continue;
    if (id === 'mimi'){ const v = l.find((a) => a.type === 'via') || l.find((a) => /indovin|giusta|presa|si/.test(a.type)); if (v) return [p, v]; continue; }
    if (id === 'nomi-cose-citta') return null;
    const a = (g.bot.chooseMove || g.bot)(m.view(p), l, { level: 'bravo' }); if (a) return [p, a];
  }
  return null;
}
const NOMI = id === 'nomi-cose-citta', B = [['Bruno', 'borsa', 'Bari', 'balena', 'banana'], ['Bea', 'bilancia', 'Bologna', 'bue', 'banana']];
await g.cerca((s, m) => { if (NOMI) return m.state().lettere[0] === 'B'; for (let k = 0; k < PRIMA; k++){ const x = prossima(m); if (!x || m.status().over) return false; m.act(...x); } return !m.status().over; }, 500);
await g.reale(NOMI ? 7000 : 3200); await g.rallenta(); await g.filma(['tv']); await g.att(300);
// Nomi, cose, città: le parole arrivano una alla volta dai telefoni, poi Marta dice stop
if (NOMI){ for (let k = 1; k <= 5; k++) for (const p of [1, 0, 2]){ if (p !== 1 && k > 4 - p) continue; await g.mossa(p, { type: 'scrivi', parole: B[p % 2].map((w, i) => i < k ? w : '') }); await g.att(230); } await g.mossa(1, { type: 'finito', parole: B[1] }); await g.att(2500); await g.chiudi(); }
for (let k = 0; k < MOSSE; k++){ const x = prossima(g.partita()); if (x) await g.mossa(...x); await g.att(OGNI); }
await g.chiudi();
