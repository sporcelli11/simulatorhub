// Valute, cammino e prodotti nella console (backoffice, fase 9; docs/backoffice/10-valute.md).
// Solo letture di dati veri: Descoin (saldo e movimenti), livelli, traguardi, prodotti e diritti. Negozio, acquisti,
// abbonamenti e pubblicità sono spenti (G19: prima il via di Sergio e un legale): qui si dice solo che lo sono.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { livelloDi, TRAGUARDI, DESCOIN } from '../../../../packages/giocatore/src/progressi.js';
import { PRODOTTI } from '../../../../packages/giocatore/src/prodotti.js';

const PERIODO = z.object({ giorni: z.coerce.number().int().refine((g) => [7, 30, 90].includes(g)).default(30) }).strict();
const MOTIVI = ['inizio', 'partita', 'vittoria', 'traguardo'];

/** GET /api/admin/valute?giorni=30 */
export async function valute(c){
  const f = PERIODO.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const { giorni } = f.data, db = c.servizi.db;
  const [saldo, motivi, perGiorno, punti, traguardi, prodotti, diritti] = await Promise.all([
    sql`SELECT count(*)::int AS account, coalesce(sum(descoin), 0)::bigint AS totale, coalesce(max(descoin), 0)::int AS massimo,
               coalesce(percentile_cont(0.5) WITHIN GROUP (ORDER BY descoin), 0)::int AS mediana
        FROM user_progress p JOIN users u ON u.id = p.user_id WHERE u.email_verified`.execute(db),
    sql`SELECT reason, vs_computer, count(*)::int AS volte, sum(amount)::bigint AS descoin FROM descoin_ledger
        WHERE created_at > now() - make_interval(days => ${giorni}) GROUP BY reason, vs_computer`.execute(db),
    sql`SELECT to_char(date_trunc('day', created_at AT TIME ZONE 'Europe/Rome'), 'YYYY-MM-DD') AS giorno, sum(amount)::bigint AS descoin
        FROM descoin_ledger WHERE created_at > now() - make_interval(days => ${giorni}) GROUP BY 1 ORDER BY 1`.execute(db),
    sql`SELECT xp FROM user_progress p JOIN users u ON u.id = p.user_id WHERE u.email_verified`.execute(db),
    sql`SELECT achievement_id, count(*)::int AS n FROM user_achievements GROUP BY 1`.execute(db),
    sql`SELECT id, kind, access, status FROM products ORDER BY kind, id`.execute(db),
    sql`SELECT product_id, count(*) FILTER (WHERE expires_at IS NULL OR expires_at > now())::int AS attivi, count(*)::int AS tutti
        FROM entitlements GROUP BY 1`.execute(db),
  ]);
  const s = saldo.rows[0];
  const perMotivo = MOTIVI.map((m) => {
    const r = motivi.rows.filter((x) => x.reason === m);
    return { motivo: m, volte: r.reduce((a, x) => a + x.volte, 0), descoin: r.reduce((a, x) => a + Number(x.descoin), 0),
      controComputer: r.filter((x) => x.vs_computer).reduce((a, x) => a + Number(x.descoin), 0) };
  });
  const livelli = new Map();
  for (const { xp } of punti.rows){ const l = livelloDi(xp).livello, fascia = l >= 20 ? '20 e più' : l >= 10 ? '10-19' : l >= 5 ? '5-9' : String(l); livelli.set(fascia, (livelli.get(fascia) || 0) + 1); }
  const ORDINE = ['1', '2', '3', '4', '5-9', '10-19', '20 e più'];
  const presi = new Map(traguardi.rows.map((r) => [r.achievement_id, r.n]));
  const dir = new Map(diritti.rows.map((r) => [r.product_id, r]));
  const nelDb = new Map(prodotti.rows.map((r) => [r.id, r]));
  return json({
    giorni,
    descoin: { account: s.account, inCircolo: Number(s.totale), massimo: s.massimo, mediana: s.mediana, regole: DESCOIN },
    movimenti: perMotivo, perGiorno: perGiorno.rows.map((r) => ({ giorno: r.giorno, descoin: Number(r.descoin) })),
    livelli: ORDINE.map((f) => ({ livello: f, account: livelli.get(f) || 0 })),
    traguardi: TRAGUARDI.map((t) => ({ id: t.id, nome: t.nome, premio: t.premio, presi: presi.get(t.id) || 0 })),
    prodotti: PRODOTTI.map((p) => {
      const r = nelDb.get(p.id), d = dir.get(p.id);
      return { id: p.id, tipo: p.tipo, accesso: r?.access || p.accesso, stato: r?.status || 'non nel database', diritti: d?.attivi || 0 };
    }),
    spenti: ['negozio', 'acquisti', 'abbonamenti', 'pubblicità', 'missioni', 'eventi e tornei'],
  });
}
