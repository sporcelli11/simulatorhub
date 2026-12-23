// Opinioni dei giocatori nella console (docs/backoffice/11-opinioni.md).
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { csv, rispostaCsv } from './csv.js';
import { CATALOG } from '../../../../games/catalog.js';

const FILTRO = z.object({
  giorni: z.coerce.number().int().refine((g) => [7, 30, 90, 365].includes(g)).default(30),
  voto: z.enum(['su', 'giu']).optional(),
  gioco: z.string().regex(/^[a-z0-9-]{2,40}$/).optional(),
  frase: z.enum(['si']).optional(),
  pagina: z.coerce.number().int().min(1).max(1000).default(1),
  formato: z.enum(['csv']).optional(),
}).strict();
const PER_PAGINA = 50;
const nome = (id) => CATALOG.find((g) => g.id === id)?.name || id || '';

/** GET /api/admin/opinioni · numeri del periodo, per gioco, e le risposte (le più recenti prima). */
export async function elencoOpinioni(c){
  const f = FILTRO.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const { giorni, voto, gioco, frase, pagina, formato } = f.data, db = c.servizi.db;
  const dove = sql`created_at > now() - make_interval(days => ${giorni})
    AND (${voto ?? null}::text IS NULL OR vote = ${voto ?? null}) AND (${gioco ?? null}::text IS NULL OR game_id = ${gioco ?? null})
    AND (${frase ?? null}::text IS NULL OR message <> '')`;
  if (formato === 'csv'){
    const r = await sql`SELECT created_at, game_id, vote, vs_computer, device, message FROM feedback WHERE ${dove} ORDER BY created_at DESC LIMIT 10000`.execute(db);
    c.servizi.admin.audit('opinioni.scaricate', { tipo: 'opinioni' }, 'ok', { righe: r.rows.length, giorni });
    return rispostaCsv('opinioni.csv', csv(['quando', 'gioco', 'voto', 'computer', 'dispositivo', 'frase'],
      r.rows.map((x) => [new Date(x.created_at).toISOString(), nome(x.game_id), x.vote === 'su' ? 'bene' : 'non bene', x.vs_computer ? 'sì' : 'no', x.device, x.message])));
  }
  const [righe, tot, perGioco] = await Promise.all([
    sql`SELECT id, created_at, game_id, vote, vs_computer, device, message FROM feedback WHERE ${dove} ORDER BY created_at DESC LIMIT ${PER_PAGINA + 1} OFFSET ${(pagina - 1) * PER_PAGINA}`.execute(db),
    sql`SELECT count(*) FILTER (WHERE vote = 'su')::int AS su, count(*) FILTER (WHERE vote = 'giu')::int AS giu, count(*) FILTER (WHERE message <> '')::int AS frasi
        FROM feedback WHERE created_at > now() - make_interval(days => ${giorni})`.execute(db),
    sql`SELECT game_id, count(*) FILTER (WHERE vote = 'su')::int AS su, count(*) FILTER (WHERE vote = 'giu')::int AS giu
        FROM feedback WHERE created_at > now() - make_interval(days => ${giorni}) GROUP BY game_id ORDER BY count(*) DESC`.execute(db),
  ]);
  return json({
    giorni, numeri: tot.rows[0],
    perGioco: perGioco.rows.map((r) => ({ gioco: r.game_id, nome: nome(r.game_id) || 'non indicato', su: r.su, giu: r.giu })),
    opinioni: righe.rows.slice(0, PER_PAGINA).map((r) => ({ id: Number(r.id), quando: r.created_at, gioco: r.game_id, nome: nome(r.game_id), voto: r.vote, computer: r.vs_computer, dispositivo: r.device, frase: r.message })),
    altre: righe.rows.length > PER_PAGINA,
  });
}

/** DELETE /api/admin/opinioni/:id · per togliere una risposta offensiva o di disturbo. */
export async function cancellaOpinione(c){
  const id = Number(c.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw errore('non-trovato');
  const r = await sql`DELETE FROM feedback WHERE id = ${id} RETURNING vote`.execute(c.servizi.db);
  if (!r.rows.length) throw errore('non-trovato');
  c.servizi.admin.audit('opinione.cancellata', { tipo: 'opinione', id: String(id) });
  return json({ id });
}
