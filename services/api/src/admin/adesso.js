// Tempo reale e analisi nella console (docs/backoffice/12-tempo-reale.md).
//
// GET /api/admin/adesso · quello che succede in questo momento, dalla Sala (services/sala/src/sala.js). Non tocca il
//   database: la pagina lo chiede ogni pochi secondi.
// GET /api/admin/analisi?giorni=7 · i conti giorno per giorno: dalla Sala e, per i giorni prima che nascesse, dai
//   contatori del sito (Analytics Engine), che dicono solo quante partite sono cominciate e finite. Il doppio dei giorni
//   chiesti, per il confronto con il periodo prima. Il giudizio lo dà services/sala/src/giudizio.js.
import { z } from 'zod';
import { json, errore } from '../http.js';
import { salaDi, INTERNO } from '../../../sala/src/avviso.js';
import { contoVuoto, giornoVuoto, ultimiGiorni, momento } from '../../../sala/src/sala.js';
import { chiediContatori } from './statistiche.js';

// nel server di sviluppo la Sala è in memoria, nello stesso processo
let inSviluppo = null;
export const salaInSviluppo = (f) => { inSviluppo = f; };

/** Una lettura dalla Sala. → i dati, oppure null se non c'è o non risponde. */
export async function leggiSala(env, percorso){
  try {
    const s = salaDi(env);
    if (!s) return inSviluppo ? await inSviluppo(percorso) : null;
    const r = await s.fetch(new Request(`${INTERNO}${percorso}`));
    return r.status === 200 ? await r.json() : null;
  } catch { return null; }
}

export async function adesso(c){
  const s = await leggiSala(c.env, '/adesso');
  return json(s ? { accesa: true, ...s } : { accesa: false });
}

/** Visite, tavoli, partite cominciate e finite per giorno, gioco e modo, dai contatori di prima. giorni: 14 o 60. */
export const domandaStorico = (dataset, giorni) => `SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS giorno, blob6 AS gioco, blob7 AS modo, blob1 AS evento, SUM(_sample_interval) AS volte, SUM(_sample_interval * double2) AS persone FROM ${dataset} WHERE timestamp > NOW() - INTERVAL '${giorni}' DAY AND blob1 IN ('visita', 'tavolo', 'partita', 'fine') GROUP BY giorno, gioco, modo, evento LIMIT 5000`;

/** Le righe dei contatori nella forma dei giorni della Sala. Le partite non finite sono «ignote»: non si sa quando si
 *  sono fermate. fino: l'ultimo giorno che serve. */
export function giorniDaContatori(righe, fino){
  const giorni = new Map();
  for (const r of righe || []){
    const g = String(r.giorno).slice(0, 10), gioco = String(r.gioco || ''), n = Math.round(Number(r.volte) || 0);
    const partita = r.evento === 'partita' || r.evento === 'fine';
    if (!/^\d{4}-\d\d-\d\d$/.test(g) || g > fino || (partita && !gioco)) continue;
    if (!giorni.has(g)) giorni.set(g, { ...giornoVuoto(g), fonte: 'contatori' });
    if (r.evento === 'visita') giorni.get(g)[r.modo === 'invito' ? 'invitate' : 'visite'] += n;
    if (r.evento === 'tavolo') giorni.get(g).aperti += n;
    if (!partita) continue;
    const modo = r.modo === 'da-soli' ? 'soli' : 'insieme', x = (giorni.get(g).giochi[gioco] ||= {}), c = (x[modo] ||= contoVuoto());
    if (r.evento === 'partita'){ c.cominciate += n; c.persone += Math.round(Number(r.persone) || 0); }
    else if (r.evento === 'fine') c.finite += n;
  }
  for (const d of giorni.values()) for (const x of Object.values(d.giochi)) for (const c of Object.values(x)) c.ignote = Math.max(0, c.cominciate - c.finite);
  return [...giorni.values()];
}

/** I giorni della Sala più quelli di prima. Il giorno in cui la Sala nasce vale per intero dai contatori: la Sala ne ha
 *  visto solo un pezzo. */
export function unisci(sala, contatori){
  const nata = sala ? momento(sala.nata).giorno : null;
  const daSala = new Map((sala?.giorni || []).map((d) => [d.giorno, d]));
  // gli ospiti dei tavoli e i tavoli aperti a tutti li conta solo la Sala, anche nel giorno in cui è nata
  const soloSala = (g) => { const d = daSala.get(g); return { ...(d?.inviti ? { inviti: d.inviti } : {}), ...(d?.pubblici ? { pubblici: d.pubblici } : {}) }; };
  const prima = (contatori || []).filter((d) => !nata || d.giorno <= nata).map((d) => ({ ...d, ...soloSala(d.giorno) })), visti = new Set(prima.map((d) => d.giorno));
  const dopo = (sala?.giorni || []).filter((d) => !visti.has(d.giorno)).map((d) => ({ ...d, fonte: 'sala' }));
  return [...prima, ...dopo].sort((a, b) => a.giorno.localeCompare(b.giorno));
}

const FILTRO = z.object({ giorni: z.coerce.number().int().refine((n) => [1, 7, 30].includes(n)).default(7) }).strict();
export async function analisi(c){
  const f = FILTRO.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const n = f.data.giorni, sala = await leggiSala(c.env, `/giorni?n=${n * 2}`), tutti = ultimiGiorni(n * 2, sala?.ora);
  // i contatori servono finché la Sala non copre tutto il periodo e quello prima
  const serve = !sala || momento(sala.nata).giorno >= tutti[0];
  const righe = serve ? await chiediContatori(c.env, (dataset) => domandaStorico(dataset, n * 2)).catch(() => null) : null;
  const giorni = unisci(sala, giorniDaContatori(righe, tutti.at(-1))).filter((d) => d.giorno >= tutti[0]);
  return json({ accesa: !!sala, nata: sala?.nata ?? null, ospitiDal: sala?.ospitiDal ?? null, giorno: tutti.at(-1), dal: tutti[n], primaDal: tutti[0], giorni, contatori: !!righe });
}
