// Un pezzo di partita per i montaggi veloci: node copioni/montaggio.mjs <cartella>. Come arene.mjs, ma con il numero di
// persone giusto per il gioco e con il telefono di Marta (tel0) filmato insieme alla TV.
// FILMA=tv,tel0,tel1…, GIOCO=<id>, N=<persone>, PRIMA=<mosse già fatte>, MOSSE=<mosse filmate>, OGNI=<ms tra l'una e l'altra>, OPZ='{"…":…}'
import { apri } from '../registra.mjs';
const { GIOCO: id, N = 4, PRIMA = 0, MOSSE = 3, OGNI = 1500, SEME = 4, OPZ = '{}' } = process.env;
const g = await apri({ out: process.argv[2], gioco: id, nomi: ['Marta', 'Nonno', 'Luca', 'Giulia'].slice(0, +N), animali: ['gatto', 'orso', 'volpe', 'coniglio'], seme: +SEME, opzioni: JSON.parse(OPZ) });
const prossima = (m) => { for (let p = 0; p < +N; p++){ const l = m.legal(p); if (!l.length) continue; const a = (g.bot.chooseMove || g.bot)(m.view(p), l, { level: 'bravo' }); if (a) return [p, a]; } return null; };
await g.cerca((s, m) => { for (let k = 0; k < +PRIMA; k++){ const x = prossima(m); if (!x || m.status().over) return false; m.act(...x); } return !m.status().over; }, 500);
await g.reale(3200); await g.rallenta(); await g.filma((process.env.FILMA || 'tv,tel0').split(',')); await g.att(300);
for (let k = 0; k < +MOSSE; k++){ const x = prossima(g.partita()); if (x) await g.mossa(...x); await g.att(+OGNI); }
await g.chiudi();
