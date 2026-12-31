// Tavoli e partite nella console (backoffice, fase 5; docs/backoffice/06-tavoli.md).
// I tavoli vivono nei Durable Object, che non si possono elencare: la console legge il registro che ogni tavolo scrive
// (table_sessions, migrazione 0012; services/api/src/tavoli-registro.js). Solo numeri: nomi e carte restano al tavolo.
// «Chiudi il tavolo» chiede al Durable Object di avvisare chi c'è e di chiudersi; gli altri tavoli non si toccano.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { csv, rispostaCsv } from './csv.js';
import { chiusuraSviluppo } from '../tavoli-registro.js';
import { leggiSala } from './adesso.js';
import { chiediContatori } from './statistiche.js';

// un tavolo senza notizie da più di 12 ore si mostra come «fermo» (il Durable Object è scaduto senza poterlo scrivere)
const FERMO_ORE = 12;

/** GET /api/admin/tavoli · i tavoli aperti adesso, i numeri di oggi e quelli finiti nelle ultime 24 ore. */
export async function elencoTavoli(c){
  const db = c.servizi.db;
  // chi è collegato davvero lo sa la Sala: il registro conta i posti, e chi se n'è andato tiene il posto fino a sei ore
  const [sala, aperti, oggi, finiti] = await Promise.all([
    leggiSala(c.env, '/adesso'),
    sql`SELECT t.id, t.code, t.game_id, g.name, t.phase, t.people, t.bots, t.tvs, t.played, t.solo, t.created_at, t.updated_at,
               t.updated_at < now() - make_interval(hours => ${FERMO_ORE}) AS fermo
        FROM table_sessions t LEFT JOIN games g ON g.id = t.game_id
        WHERE t.ended_at IS NULL ORDER BY t.updated_at DESC LIMIT 200`.execute(db),
    sql`SELECT count(*)::int AS aperti_oggi, count(*) FILTER (WHERE played > 0)::int AS con_partite,
               coalesce(sum(played), 0)::int AS partite, count(*) FILTER (WHERE end_reason = 'chiuso')::int AS chiusi,
               round(avg(extract(epoch FROM coalesce(ended_at, updated_at) - created_at)) / 60)::int AS minuti
        FROM table_sessions WHERE created_at > date_trunc('day', now())`.execute(db),
    sql`SELECT t.code, t.game_id, g.name, t.people, t.bots, t.played, t.created_at, t.ended_at, t.end_reason
        FROM table_sessions t LEFT JOIN games g ON g.id = t.game_id
        WHERE t.ended_at > now() - interval '24 hours' ORDER BY t.ended_at DESC LIMIT 50`.execute(db),
  ]);
  const vivi = aperti.rows.filter((r) => !r.fermo), viva = new Map((sala?.tavoli || []).map((t) => [t.codice, t]));
  const righe = aperti.rows.map((r) => {
    const v = viva.get(r.code);
    return { ...r, collegate: v ? v.persone : null, stato: v?.stato ?? null, ospiti: v ? v.ospiti : Math.max(0, r.people - 1) };
  });
  // con gli account spenti i tavoli non scrivono nel registro: l'elenco viene tutto dalla Sala
  const noti = new Set(aperti.rows.map((r) => r.code));
  for (const t of sala?.tavoli || []) if (!noti.has(t.codice)) righe.push({ id: t.codice, code: t.codice, game_id: t.gioco, name: null, phase: { gioca: 'partita', finita: 'fine' }[t.stato] || 'salotto', people: t.posti, bots: t.computer, tvs: t.tv, played: t.partite, solo: false, created_at: new Date(t.nato), updated_at: new Date(sala.ora), fermo: false, collegate: t.persone, stato: t.stato, ospiti: t.ospiti });
  const pieni = (sala?.tavoli || []).filter((t) => t.persone > 0);
  return json({
    // dal vivo: null se la Sala non risponde, e allora la console mostra i posti e lo dice
    vivo: sala ? { tavoli: pieni.length, inPartita: pieni.filter((t) => t.stato === 'gioca').length, persone: sala.persone.tavoli, tv: pieni.reduce((s, t) => s + t.tv, 0), vuoti: sala.tavoli.length - pieni.length } : null,
    aperti: righe.map((r) => ({ ospiti: r.ospiti, collegate: r.collegate, stato: r.stato, id: r.id, codice: r.code, gioco: r.game_id, nome: r.name, fase: r.phase, persone: r.people, computer: r.bots,
      tv: r.tvs, partite: r.played, solo: r.solo, nato: r.created_at, aggiornato: r.updated_at, fermo: r.fermo })),
    adesso: { tavoli: vivi.length, inPartita: vivi.filter((r) => r.phase === 'partita').length, persone: vivi.reduce((s, r) => s + r.people, 0), tv: vivi.reduce((s, r) => s + r.tvs, 0) },
    oggi: oggi.rows[0],
    finiti: finiti.rows.map((r) => ({ codice: r.code, gioco: r.game_id, nome: r.name, persone: r.people, computer: r.bots, partite: r.played, nato: r.created_at, finito: r.ended_at, perche: r.end_reason })),
  });
}

const CODICE = /^[A-Z]{5}$/;

/** POST /api/admin/tavoli/:codice/chiudi · chi è al tavolo legge «Questo tavolo è stato chiuso» e il tavolo finisce. */
export async function chiudiTavolo(c){
  const codice = c.params.codice, a = c.servizi.admin, db = c.servizi.db;
  if (!CODICE.test(codice)) throw errore('non-trovato');
  let esito;
  if (c.env?.TABLES){
    const ns = c.env.TAVOLI_GIURISDIZIONE ? c.env.TABLES.jurisdiction(c.env.TAVOLI_GIURISDIZIONE) : c.env.TABLES;
    const r = await ns.get(ns.idFromName(codice)).fetch(new Request('https://tavolo.desco/chiudi', { method: 'POST' }));
    esito = r.status === 200 ? 'chiuso' : r.status === 404 ? 'non-trovato' : 'errore';
  } else {
    const f = chiusuraSviluppo();
    esito = f ? ((await f(codice)) ? 'chiuso' : 'non-trovato') : 'errore';
  }
  if (esito === 'errore'){ a.audit('tavolo.chiusura-fallita', { tipo: 'tavolo', id: codice }, 'errore'); throw errore('errore-interno'); }
  // il tavolo non c'era più: la riga rimasta aperta nel registro si chiude come scaduta
  if (esito === 'non-trovato') await sql`UPDATE table_sessions SET ended_at = now(), end_reason = 'scaduto' WHERE code = ${codice} AND ended_at IS NULL`.execute(db);
  else await sql`UPDATE table_sessions SET ended_at = coalesce(ended_at, now()), end_reason = 'chiuso' WHERE code = ${codice} AND (ended_at IS NULL OR ended_at > now() - interval '1 minute')`.execute(db);
  a.audit(esito === 'chiuso' ? 'tavolo.chiuso' : 'tavolo.non-trovato', { tipo: 'tavolo', id: codice });
  return json({ esito });
}

/** Le partite cominciate, una per una, dai contatori del sito (Analytics Engine, circa tre mesi): anche quelle senza
 *  account e quelle non finite. Quante persone c'erano al «Via!»; degli ospiti con un account si sa dal 31/12/2026. */
export const domandaPartite = (dataset, giorni, chi) => `SELECT timestamp AS quando, blob6 AS gioco, blob7 AS modo, double2 AS persone, double3 AS computer, double6 AS conaccount FROM ${dataset} WHERE timestamp > NOW() - INTERVAL '${giorni}' DAY AND blob1 = 'partita'${chi === 'insieme' ? ' AND double2 >= 2' : ''} ORDER BY timestamp DESC LIMIT ${CONTATE_MAX}`;
export const CONTATE_MAX = 500;
export const partiteDaContatori = (righe) => (righe || []).map((r) => {
  const persone = Math.round(Number(r.persone) || 0), a = Math.round(Number(r.conaccount) || 0), ospiti = Math.max(0, persone - 1);
  // l'ora dei contatori è in UTC, senza dirlo
  return { quando: new Date(`${String(r.quando).slice(0, 19).replace(' ', 'T')}Z`), gioco: String(r.gioco || ''), tv: r.modo === 'tv', ospiti, conAccount: a ? Math.min(ospiti, a - 1) : null, computer: Math.round(Number(r.computer) || 0) };
}).filter((p) => Number.isFinite(p.quando.getTime()));
const FILTRO_CONTATE = z.object({ giorni: z.coerce.number().int().refine((n) => [1, 7, 30, 90].includes(n)).default(7), chi: z.enum(['insieme', 'tutte']).default('insieme') }).strict();

/** GET /api/admin/partite-cominciate?giorni=7&chi=insieme · quanti ospiti c'erano in ogni partita. */
export async function partiteCominciate(c){
  const f = FILTRO_CONTATE.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const righe = await chiediContatori(c.env, (dataset) => domandaPartite(dataset, f.data.giorni, f.data.chi)).catch(() => null);
  return json({ accesa: !!righe, partite: partiteDaContatori(righe), tante: (righe?.length || 0) >= CONTATE_MAX });
}

const FILTRO_PARTITE = z.object({
  gioco: z.string().regex(/^[a-z0-9-]{2,40}$/).optional(),
  giorni: z.coerce.number().int().refine((n) => [1, 7, 30, 90].includes(n)).default(7),
  pagina: z.coerce.number().int().min(1).max(10_000).default(1),
  formato: z.enum(['csv']).optional(),
}).strict();

/** GET /api/admin/partite · le partite scritte dal tavolo (solo quelle con almeno un account confermato). */
export async function elencoPartite(c){
  const f = FILTRO_PARTITE.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const { gioco, giorni, pagina, formato } = f.data;
  const limite = formato === 'csv' ? 50_000 : 50;
  const righe = (await sql`
    SELECT m.id, m.game_id, g.name, m.seats, m.moves, m.ranked, m.started_at, m.ended_at,
           count(*) FILTER (WHERE p.kind = 'utente')::int AS account, count(*) FILTER (WHERE p.kind = 'ospite')::int AS ospiti,
           count(*) FILTER (WHERE p.kind = 'computer')::int AS computer
    FROM matches m JOIN games g ON g.id = m.game_id LEFT JOIN match_players p ON p.match_id = m.id
    WHERE m.ended_at > now() - make_interval(days => ${giorni}) AND (${gioco ?? null}::text IS NULL OR m.game_id = ${gioco ?? null})
    GROUP BY m.id, g.name ORDER BY m.ended_at DESC, m.id
    LIMIT ${limite + 1} OFFSET ${formato === 'csv' ? 0 : (pagina - 1) * limite}`.execute(c.servizi.db)).rows;
  const partite = righe.slice(0, limite).map((r) => ({
    id: r.id, gioco: r.game_id, nome: r.name, posti: r.seats, mosse: r.moves, classifica: r.ranked, inizio: r.started_at, fine: r.ended_at,
    minuti: Math.round((r.ended_at - r.started_at) / 60_000), account: r.account, ospiti: r.ospiti, computer: r.computer,
  }));
  if (formato === 'csv'){
    c.servizi.admin.audit('partite.esportate', { tipo: 'partite' }, 'ok', { righe: partite.length, giorni });
    return rispostaCsv(`partite-${giorni}g.csv`, csv(['id', 'gioco', 'inizio', 'fine', 'minuti', 'posti', 'mosse', 'account', 'ospiti', 'computer', 'classifica'],
      partite.map((p) => [p.id, p.gioco, p.inizio.toISOString(), p.fine.toISOString(), p.minuti, p.posti, p.mosse, p.account, p.ospiti, p.computer, p.classifica ? 'sì' : 'no'])));
  }
  return json({ partite, pagina, altre: righe.length > limite });
}
