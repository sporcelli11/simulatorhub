// Giochi nella console (backoffice, fase 3; docs/backoffice/04-giochi.md): il catalogo del codice con i cambi della
// console (game_settings) e i numeri veri di ogni gioco. Si cambiano solo stato, nome, frase, ordine ed etichetta:
// regole, varianti e disegni restano nel codice.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { CATALOG, SCAFFALI, originaleDi } from '../../../../games/catalog.js';

const STATI = ['acceso', 'nascosto', 'pausa'];
const TESTO = (max) => z.string().trim().min(1).max(max).regex(/^[^\x00-\x1f\x7f<>]+$/);
export const CAMBIO_GIOCO = z.object({
  stato: z.enum(STATI).optional(),
  nome: TESTO(40).nullable().optional(),
  frase: TESTO(200).nullable().optional(),
  ordine: z.number().int().min(1).max(999).nullable().optional(),
  etichetta: z.enum(['nuovo', 'consigliato', 'stagione']).nullable().optional(),
}).strict().refine((x) => Object.keys(x).length > 0);

const scaffale = (id) => SCAFFALI.find((s) => s.id === id)?.name || id;

/** GET /api/admin/giochi · ogni gioco: come nel codice, i cambi, partite scritte negli ultimi 30 giorni. */
export async function elencoGiochi(c){
  const db = c.servizi.db;
  const [cambi, numeri, nelDb] = await Promise.all([
    sql`SELECT game_id, state, name, tagline, sort_order, badge, updated_at FROM game_settings`.execute(db),
    sql`SELECT game_id, count(*)::int AS partite, round(avg(extract(epoch FROM ended_at - started_at)) / 60, 1)::float AS minuti,
               max(ended_at) AS ultima FROM matches WHERE ended_at > now() - interval '30 days' GROUP BY game_id`.execute(db),
    sql`SELECT id FROM games`.execute(db),
  ]);
  const mc = new Map(cambi.rows.map((r) => [r.game_id, r])), mn = new Map(numeri.rows.map((r) => [r.game_id, r]));
  const esistono = new Set(nelDb.rows.map((r) => r.id));
  const giochi = CATALOG.filter((g) => esistono.has(g.id)).map((g) => {
    const o = originaleDi(g.id), x = mc.get(g.id), n = mn.get(g.id);
    return {
      id: g.id, scaffale: scaffale(g.categoria), categoria: g.categoria, prontoNelCodice: g.stato === 'gioca',
      codice: { nome: o.name, frase: o.tagline, ordine: o.ordine },
      stato: x?.state || 'acceso', nome: x?.name ?? null, frase: x?.tagline ?? null, ordine: x?.sort_order ?? null, etichetta: x?.badge ?? null,
      cambiato: x?.updated_at || null,
      partite30: n?.partite || 0, minuti30: n?.minuti ?? null, ultima: n?.ultima || null,
    };
  });
  return json({ giochi });
}

/** PATCH /api/admin/giochi/:id · cambia stato, nome, frase, ordine, etichetta (null = come nel codice). */
export async function cambiaGioco(c){
  const db = c.servizi.db, id = c.params.id;
  const g = CATALOG.find((x) => x.id === id);
  const esiste = g && (await sql`SELECT 1 FROM games WHERE id = ${id}`.execute(db)).rows.length > 0;
  if (!esiste) throw errore('non-trovato');
  const prima = (await sql`SELECT state, name, tagline, sort_order, badge FROM game_settings WHERE game_id = ${id}`.execute(db)).rows[0]
    || { state: 'acceso', name: null, tagline: null, sort_order: null, badge: null };
  const k = c.corpo;
  const o = originaleDi(id);
  const dopo = {
    state: k.stato ?? prima.state,
    // un valore uguale a quello del codice non è un cambio
    name: k.nome === undefined ? prima.name : k.nome === o.name ? null : k.nome,
    tagline: k.frase === undefined ? prima.tagline : k.frase === o.tagline ? null : k.frase,
    sort_order: k.ordine === undefined ? prima.sort_order : k.ordine === o.ordine ? null : k.ordine,
    badge: k.etichetta === undefined ? prima.badge : k.etichetta,
  };
  if (dopo.state === 'acceso' && dopo.name == null && dopo.tagline == null && dopo.sort_order == null && dopo.badge == null){
    await sql`DELETE FROM game_settings WHERE game_id = ${id}`.execute(db);
  } else {
    await sql`INSERT INTO game_settings (game_id, state, name, tagline, sort_order, badge, updated_at)
      VALUES (${id}, ${dopo.state}, ${dopo.name}, ${dopo.tagline}, ${dopo.sort_order}, ${dopo.badge}, now())
      ON CONFLICT (game_id) DO UPDATE SET state = EXCLUDED.state, name = EXCLUDED.name, tagline = EXCLUDED.tagline,
        sort_order = EXCLUDED.sort_order, badge = EXCLUDED.badge, updated_at = now()`.execute(db);
  }
  const cambiati = Object.keys(dopo).filter((x) => dopo[x] !== prima[x]);
  c.servizi.admin.audit(prima.state !== dopo.state ? `gioco.${dopo.state}` : 'gioco.modificato', { tipo: 'gioco', id }, 'ok',
    { campi: cambiati, prima: Object.fromEntries(cambiati.map((x) => [x, prima[x]])), dopo: Object.fromEntries(cambiati.map((x) => [x, dopo[x]])) });
  return json({ ok: true, stato: dopo.state });
}
