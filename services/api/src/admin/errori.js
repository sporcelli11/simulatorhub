// Errori e richieste lente nella console (backoffice, fase 7; docs/backoffice/08-errori.md).
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';

const FILTRO = z.object({
  tipo: z.enum(['server', 'browser', 'lento']).optional(),
  stato: z.enum(['aperto', 'visto', 'risolto', 'tutti']).default('aperto'),
}).strict();

/** GET /api/admin/errori · gli errori raggruppati, i più recenti prima; numeri delle ultime 24 ore e 7 giorni. */
export async function elencoErrori(c){
  const f = FILTRO.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const { tipo, stato } = f.data, db = c.servizi.db;
  const [righe, numeri] = await Promise.all([
    sql`SELECT id, kind, message, place, detail, count, first_seen, last_seen, state FROM app_errors
        WHERE (${tipo ?? null}::text IS NULL OR kind = ${tipo ?? null}) AND (${stato} = 'tutti' OR state = ${stato})
        ORDER BY last_seen DESC LIMIT 200`.execute(db),
    sql`SELECT kind, count(*) FILTER (WHERE state = 'aperto')::int AS aperti,
               count(*) FILTER (WHERE last_seen > now() - interval '24 hours')::int AS giorno,
               count(*) FILTER (WHERE last_seen > now() - interval '7 days')::int AS settimana
        FROM app_errors GROUP BY kind`.execute(db),
  ]);
  const per = Object.fromEntries(['server', 'browser', 'lento'].map((k) => [k, numeri.rows.find((r) => r.kind === k) || { aperti: 0, giorno: 0, settimana: 0 }]));
  return json({
    errori: righe.rows.map((r) => ({ id: Number(r.id), tipo: r.kind, messaggio: r.message, dove: r.place, dettaglio: r.detail, volte: r.count, prima: r.first_seen, ultima: r.last_seen, stato: r.state })),
    numeri: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, { aperti: v.aperti, giorno: v.giorno, settimana: v.settimana }])),
  });
}

export const CAMBIO_ERRORE = z.object({ stato: z.enum(['aperto', 'visto', 'risolto']) }).strict();

/** PATCH /api/admin/errori/:id · visto, risolto (se torna si riapre da solo), aperto. */
export async function cambiaErrore(c){
  const id = Number(c.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw errore('non-trovato');
  const r = await sql`UPDATE app_errors SET state = ${c.corpo.stato} WHERE id = ${id} RETURNING kind`.execute(c.servizi.db);
  if (!r.rows.length) throw errore('non-trovato');
  c.servizi.admin.audit(`errore.${c.corpo.stato}`, { tipo: 'errore', id: String(id) });
  return json({ id, stato: c.corpo.stato });
}
