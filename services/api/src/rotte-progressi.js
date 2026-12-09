// Rotte di G14 («Poi»): i progressi dell'utente (livello, Descoin, traguardi) e le classifiche. Si leggono soltanto:
// punti, Descoin, traguardi e risultati li scrive solo il tavolo (partite.js, progressi.js). Con gli account spenti
// rispondono 503 come le altre rotte degli account. Contratto: docs/piattaforma/08-api.md.
import { sql } from 'kysely';
import { json, errore } from './http.js';
import { PUBBLICO } from './permessi.js';
import { consensiMancanti } from './consensi.js';
import { assicuraProgressi } from './progressi.js';
import { livelloDi, TRAGUARDI } from '../../../packages/giocatore/src/progressi.js';
import { CATALOG } from '../../../games/catalog.js';

/** Classifiche: solo le partite fra persone (niente computer al tavolo), dentro la settimana (da lunedì) o il mese,
 *  ora italiana; ci entra chi ne ha giocate almeno «minimo»; si mostrano le prime «righe». */
export const CLASSIFICHE = Object.freeze({ minimo: 10, righe: 50, periodi: Object.freeze(['settimana', 'mese']) });
const GIOCHI = new Set(CATALOG.map((g) => g.id));

/** GET /api/io/progressi · livello, Descoin, traguardi, gli ultimi movimenti e l'ultima partita. La prima volta crea
 *  la riga con i Descoin d'inizio. */
async function progressi(c){
  const { db } = c.servizi, id = c.utente.id;
  const consensi = (await sql`SELECT kind, version, accepted_at, withdrawn_at FROM consents WHERE user_id = ${id}`.execute(db)).rows;
  const mancanti = consensiMancanti(consensi);
  if (mancanti.length) throw errore('consensi-mancanti', { mancanti });
  await db.transaction().execute((t) => assicuraProgressi(t, id));
  const q = (s) => s.execute(db).then((r) => r.rows);
  const [[p], presi, movimenti] = await Promise.all([
    q(sql`SELECT xp, descoin FROM user_progress WHERE user_id = ${id}`),
    q(sql`SELECT achievement_id, achieved_at FROM user_achievements WHERE user_id = ${id}`),
    q(sql`SELECT l.reason, l.detail, l.amount, l.created_at, l.match_id, m.game_id, m.ended_at FROM descoin_ledger l
      LEFT JOIN matches m ON m.id = l.match_id WHERE l.user_id = ${id} ORDER BY l.created_at DESC, l.id DESC LIMIT 20`),
  ]);
  const quando = new Map(presi.map((r) => [r.achievement_id, r.achieved_at]));
  const ultimaId = movimenti.find((m) => m.match_id)?.match_id || null;
  const ultime = movimenti.filter((m) => m.match_id === ultimaId);
  return json({
    xp: p.xp, livello: livelloDi(p.xp), descoin: p.descoin,
    traguardi: TRAGUARDI.map((g) => ({ id: g.id, nome: g.nome, descoin: g.premio, preso: quando.get(g.id) || null })),
    movimenti: movimenti.map((m) => ({ motivo: m.reason, traguardo: m.detail, descoin: m.amount, quando: m.created_at, gioco: m.game_id || null })),
    ultimaPartita: ultimaId ? { gioco: ultime[0].game_id, finita: ultime[0].ended_at, descoin: ultime.reduce((s, m) => s + m.amount, 0),
      traguardi: ultime.filter((m) => m.reason === 'traguardo').map((m) => m.detail) } : null,
  });
}

/** GET /api/classifiche?gioco=briscola&periodo=settimana · utenti e ospiti, per vittorie. Niente id, niente email: nome
 *  scelto, animale, partite e vittorie. Pubblica (non serve entrare), ma solo con gli account accesi. */
async function classifiche(c){
  const gioco = c.url.searchParams.get('gioco'), periodo = c.url.searchParams.get('periodo') || 'settimana';
  if (!GIOCHI.has(gioco) || !CLASSIFICHE.periodi.includes(periodo)) throw errore('dati-non-validi', { campi: [{ campo: 'gioco o periodo', messaggio: 'Gioco o periodo sconosciuto.' }] });
  const unita = periodo === 'mese' ? 'month' : 'week';
  const righe = (await sql`WITH fra_persone AS (
      SELECT m.id FROM matches m WHERE m.game_id = ${gioco}
        AND m.ended_at >= (date_trunc(${unita}, now() AT TIME ZONE 'Europe/Rome') AT TIME ZONE 'Europe/Rome')
        AND NOT EXISTS (SELECT 1 FROM match_players x WHERE x.match_id = m.id AND x.kind = 'computer'))
    SELECT coalesce(pr.display_name, u.display_username, g.display_name) AS nome, coalesce(pr.avatar, g.avatar) AS animale,
      (x.user_id IS NULL) AS ospite, count(*)::int AS partite, count(*) FILTER (WHERE x.outcome = 'vinto')::int AS vinte
    FROM match_players x JOIN fra_persone f ON f.id = x.match_id
      LEFT JOIN users u ON u.id = x.user_id LEFT JOIN profiles pr ON pr.user_id = x.user_id
      LEFT JOIN guest_players g ON g.id = x.guest_id
    WHERE x.user_id IS NOT NULL OR x.guest_id IS NOT NULL
    GROUP BY coalesce(x.user_id, 'o:' || x.guest_id), pr.display_name, u.display_username, g.display_name, pr.avatar, g.avatar, (x.user_id IS NULL)
    HAVING count(*) >= ${CLASSIFICHE.minimo}
    ORDER BY vinte DESC, partite ASC, nome ASC LIMIT ${CLASSIFICHE.righe}`.execute(c.servizi.db)).rows;
  return json({ gioco, periodo, minimo: CLASSIFICHE.minimo, righe: righe.map((r, i) => ({ posto: i + 1, nome: r.nome || 'Giocatore', animale: r.animale || null, ospite: r.ospite, partite: r.partite, vinte: r.vinte })) });
}

export const ROTTE_PROGRESSI = Object.freeze([
  { metodo: 'GET', percorso: '/api/io/progressi', permesso: 'io:leggi', limite: 'api', account: true, gestore: progressi },
  { metodo: 'GET', percorso: '/api/classifiche', permesso: PUBBLICO, limite: 'api', account: true, gestore: classifiche },
]);
