// Il Quiz delle feste: una domanda, quattro telefoni, chi risponde prima prende di più. DOMANDA=<n> sceglie la partita
// (il seme) in cui la prima domanda è quella voluta: la cerca trova-quiz.mjs.
import { apri } from '../registra.mjs';
const g = await apri({ out: process.argv[2], gioco: 'quiz', nomi: ['Nonno', 'Marta', 'Luca', 'Giulia'], seme: Number(process.env.SEME) || 3, tovaglia: process.env.TOVAGLIA || "verde", opzioni: { categoria: process.env.CATEGORIA || 'tutte', tempo: 10 } });
// la prima domanda della partita è quella che contiene DOMANDA (una parte del testo): si mescola finché esce
const CHE = process.env.DOMANDA || 'capitone';
await g.cerca((s, m) => { const v = m.view(0); return String(v.domanda ?? v.testo ?? JSON.stringify(v)).includes(CHE); });
await g.tempoDaCapo(); await g.rallenta(); await g.filma((process.env.FILMA || 'tv,tel1').split(','));
const Q = Number(process.env.QUANTE) || 1;
for (let q = 0; q < Q; q++){
  const s = g.stato(), v = g.partita().view(0); g.segna('domanda', { q, testo: v.domanda ?? v.testo, risposte: v.risposte ?? null, ordine: s.domande[q].ordine });
  const giusta = s.domande[q].ordine.indexOf(0);
  // chi risponde, quando (secondi dalla domanda) e che cosa: Luca sbaglia, Giulia è la più veloce
  // LUCA=<parola>: la risposta sbagliata di Luca; NONNO=no: il Nonno non risponde e il tempo gli scade
  const detto = process.env.LUCA ? (v.risposte || []).findIndex((x) => String(x).toLowerCase().includes(process.env.LUCA)) : -1;
  const piano = [[3, 3.1, giusta], [2, 4.6, detto >= 0 ? detto : (giusta + 1) % 4], [1, 6.4, giusta], [0, 8.2, giusta]].slice(0, process.env.NONNO === 'no' ? 3 : 4); let t0 = g.ora();
  for (const [i, quando, r] of piano){ const w = (t0 + quando - g.ora()) * 1000; if (w > 0) await g.att(w); const a = g.partita().legal(g.posto(g.meta.nomi[i])).find((x) => x.type === 'rispondi' && x.r === r);
    await g.tocca(i, `[data-act^="rispondi:${r}"], [data-act="rispondi"][data-val="${r}"], [data-act="r:${r}"]`, 'risponde').catch(async () => { g.segna('risponde-senza-dito', { i }); await g.mossa(g.posto(g.meta.nomi[i]), a); }); }
  await g.att(process.env.NONNO === 'no' ? 9500 : 6800); if (q < Q - 1) await g.mossa(g.posto('Nonno'), { type: 'avanti' });
}
await g.chiudi();
