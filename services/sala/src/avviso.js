// Dal tavolo alla Sala (sala.js): il riassunto di soli numeri e il modo di mandarlo. Lo usa il Durable Object «Table» e
// il server di sviluppo. Il tavolo non aspetta mai la risposta: se la Sala non risponde si perde un conto, non una mossa.

import { ospitiConAccount } from '../../table/src/table.js';
import { riassuntoAperto } from '../../table/src/aperti.js';
import { GAMES } from '../../../games/index.js';

/** I numeri del tavolo. collegati: gli attributi dei collegamenti aperti ({ role, id }). Nessun nome, nessun account. */
export function riassuntoSala(table, collegati = [], fine = null){
  if (!table?.code) return null;
  const aperto = riassuntoAperto(table, GAMES);
  const umani = (table.members || []).filter((m) => !m.bot), chi = new Set(umani.map((m) => m.id));
  return {
    codice: table.code, nato: table.createdAt || 0, gioco: table.game || null, fase: table.phase || 'salotto',
    persone: umani.length, telefoni: new Set(collegati.filter((a) => a.role === 'p' && chi.has(a.id)).map((a) => a.id)).size,
    computer: (table.members || []).length - umani.length, tv: collegati.filter((a) => a.role === 'tv').length,
    giocate: table.played || 0, inizio: table.phase === 'partita' ? table.inizio || 0 : 0, mosse: table.mosseUmane || 0,
    ospitiAccount: ospitiConAccount(table), nonSeduti: Math.max(0, table.nonSeduti || 0), ...(typeof table.amici === 'boolean' ? { amici: table.amici } : {}),
    ...(aperto ? { aperto } : {}), ...(table.prova ? { prova: true } : {}), ...(table.visita ? { visita: true } : {}), ...(fine ? { fine, ultimo: table.giocatoAt || 0 } : {}),
  };
}
/** Uguale per due riassunti che per la Sala non cambiano niente: le mosse, da sole, non fanno partire un avviso. */
export const improntaSala = (r) => (r ? [r.gioco, r.fase, r.persone, r.telefoni, r.computer, r.tv, r.giocate, r.inizio, r.ospitiAccount, r.nonSeduti, ...(r.aperto ? Object.values(r.aperto) : [])].join('|') : '');

/** La Sala è una sola; nasce nella stessa giurisdizione dei tavoli (UE). null se il binding non c'è. */
export function salaDi(env){
  if (!env?.SALA) return null;
  const ns = env.TAVOLI_GIURISDIZIONE ? env.SALA.jurisdiction(env.TAVOLI_GIURISDIZIONE) : env.SALA;
  return ns.get(ns.idFromName('desco'));
}
/** Gli indirizzi interni: ci arrivano solo i Durable Object e il Worker, mai un browser. */
export const INTERNO = 'https://sala.interna';
export async function mandaAllaSala(env, r){
  const s = salaDi(env);
  if (!s) return false;
  const x = await s.fetch(new Request(`${INTERNO}/tavolo`, { method: 'POST', body: JSON.stringify(r) }));
  return x.status === 200;
}

/** Una visita contata (GET /api/stato?v=1, solo con «Accetta»): solo come è arrivata, invito o no. Non lancia mai. */
export async function visitaAllaSala(env, arrivo){
  try { const s = salaDi(env); return s ? (await s.fetch(new Request(`${INTERNO}/visita?a=${arrivo || ''}`, { method: 'POST' }))).status === 200 : false; } catch { return false; }
}

/** Un browser guidato da un programma, dallo user agent (il resto lo dice la pagina: navigator.webdriver). */
export const automatico = (ua) => /HeadlessChrome|Playwright|Puppeteer/i.test(String(ua || ''));
