// Un gesto sul telefono e che cosa succede sulla TV, un gioco per volta: node copioni/gesti.mjs <cartella>
// GIOCO=oca|trentuno|tombola|quiz|cavadduzzu. In mano c'è sempre il telefono di Marta (tel0): la partita è arrivata al punto giusto
// con le mosse del computer del gioco, poi il tocco è vero. Scopa e Cucù hanno già il loro copione (scopa.mjs, cucu-scambio.mjs).
import { apri } from '../registra.mjs';
const id = process.env.GIOCO, OPZ = { tombola: { cartelle: 1 }, quiz: { categoria: 'tutte', tempo: 10 } }[id] || {};
const g = await apri({ out: process.argv[2], gioco: id, nomi: ['Marta', 'Nonno', 'Luca', 'Giulia'], animali: ['gatto', 'orso', 'volpe', 'coniglio'], seme: Number(process.env.SEME) || 4, opzioni: OPZ });
const me = () => g.posto('Marta'), filma = () => g.filma(['tv', 'tel0']);
/** Una mossa del computer del gioco, di chi tocca. Falso se non c'è nessuna mossa. */
const bot = (m) => { for (let p = 0; p < 4; p++){ const l = m.legal(p); if (!l.length) continue; const a = (g.bot.chooseMove || g.bot)(m.view(p), l, { level: 'bravo' }); if (a){ m.act(p, a); return true; } } return false; };
const pronti = async (ms = 3500) => { await g.reale(ms); await g.rallenta(); await filma(); await g.att(1500); };

if (id === 'oca'){
  // tocca a Marta, ha già fatto strada, e il suo tiro la porta su un'oca (cammina due volte)
  await g.cerca((s, m) => { for (let k = 0; k < 13; k++) if (m.status().over || !bot(m)) return false; if (!m.legal(me()).some((a) => a.type === 'lancia')) return false;
    const c = g.clona(m); c.act(me(), { type: 'lancia' }); const v = c.view(me()); return /"oca"/.test(JSON.stringify(v.last)) && !c.status().over; }, 5000);
  await pronti(); g.segna('prima', { last: g.partita().view(me()).last }); await g.tocca(0, '[data-act="lancia"]', 'gesto', 300); await g.att(7000);
}
if (id === 'trentuno'){
  await g.cerca((s, m) => { for (let k = 0; k < 8; k++) if (!bot(m)) return false; for (let k = 0; k < 8 && !m.legal(me()).length; k++) bot(m); return m.legal(me()).some((a) => a.type === 'bussa') && m.state().knocker == null; }, 5000);
  await pronti(); await g.tocca(0, '[data-act="bussa"]', 'colpo', 250); await g.tocca(0, '[data-act="bussa"]', 'gesto', 160); await g.att(5000);
}
if (id === 'tombola'){
  // il prossimo numero è quello della tombola di Marta
  await g.cerca((s, m) => { const c = g.clona(m); let k = 0; while (!c.status().over && k < 90){ if (!c.act(s.banco, { type: 'estrai' }) && false) return false; k++; }
    const t = c.state().prizes.find((p) => p.prize === 'tombola'); if (!t || t.winners.length !== 1 || t.winners[0].seat !== me()) return false;
    for (let j = 0; j < t.draw - 1; j++) m.act(s.banco, { type: 'estrai' }); return true; }, 20000);
  await g.reale(500); await g.rallenta(); await filma(); await g.tel[0].waitForSelector('[data-act^="tb-grida:tombola"]', { timeout: 120000 }); g.segna('uscito'); await g.att(900);
  await g.tocca(0, '[data-act^="tb-grida:tombola"]', 'gesto', 300); await g.att(6500);
}
if (id === 'quiz'){
  // gli altri tre hanno già risposto: quando tocca Marta, la TV svela
  const CHE = process.env.DOMANDA || 'capitone'; await g.cerca((s, m) => JSON.stringify(m.view(0)).includes(CHE));
  await g.tempoDaCapo(); await g.rallenta(); await filma(); await g.att(900);
  const s = g.stato(), giusta = s.domande[0].ordine.indexOf(0); g.segna('domanda', { v: g.partita().view(0).domanda });
  for (const [i, r] of [[3, giusta], [2, (giusta + 1) % 4], [1, giusta]]){ await g.mossa(g.posto(g.meta.nomi[i]), { type: 'rispondi', r }); await g.att(420); }
  await g.att(500); await g.tocca(0, `[data-act^="rispondi:${giusta}"], [data-act="rispondi"][data-val="${giusta}"], [data-act="r:${giusta}"]`, 'gesto', 300); await g.att(6000);
}
if (id === 'cavadduzzu'){
  await g.reale(100); await g.manda(0, { t: 'via' }); await g.tv.waitForSelector('.tv-tavolo'); await g.reale(1500); await g.rallenta(); await filma(); await g.att(500);
  for (const [i, x] of [[1, 'D'], [2, 'S'], [3, 'B']]){ await g.mossa(g.posto(g.meta.nomi[i]), { type: 'punta', seme: x }); await g.att(250); }
  await g.att(500); await g.tocca(0, '[data-act="punta:C"]', 'gesto', 300); let n = 0; const fine = g.ora() + 26;
  while (g.ora() < fine){ await g.reale(50); const s = g.stato(); if (s.uscite?.length > n){ n = s.uscite.length; g.segna('carta', { carta: s.uscite[n - 1], pos: { ...s.pos } }); } if (s.phase === 'over'){ g.segna('arrivo', { vince: s.vince }); await g.att(3000); break; } }
}
await g.chiudi();
