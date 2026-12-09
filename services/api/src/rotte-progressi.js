// Rotte di G14 («Poi»): i progressi dell'utente (livello, Descoin, traguardi) e le classifiche. Si leggono soltanto:
// punti, Descoin, traguardi e risultati li scrive solo il tavolo (partite.js, progressi.js). Con gli account spenti
// rispondono 503 come le altre rotte degli account. Contratto: docs/piattaforma/08-api.md.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from './http.js';
import { PUBBLICO } from './permessi.js';
import { consensiMancanti } from './consensi.js';
import { assicuraProgressi } from './progressi.js';
import { livelloDi, TRAGUARDI } from '../../../packages/giocatore/src/progressi.js';
import { CATALOG } from '../../../games/catalog.js';
import { giornoDi, giocoSfida, hashOspite, isGiorno } from '../../../packages/giocatore/src/sfida.js';

/** Classifiche: solo le partite fra persone (niente computer al tavolo), dentro la settimana (da lunedì) o il mese,
 *  ora italiana; ci entra chi ne ha giocate almeno «minimo»; si mostrano le prime «righe». */
export const CLASSIFICHE = Object.freeze({ minimo: 10, righe: 50, amiciGiorni: 90, periodi: Object.freeze(['settimana', 'mese']) });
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
  const oggi = giornoDi();
  const [[p], presi, movimenti, [sfida]] = await Promise.all([
    q(sql`SELECT xp, descoin FROM user_progress WHERE user_id = ${id}`),
    q(sql`SELECT achievement_id, achieved_at FROM user_achievements WHERE user_id = ${id}`),
    q(sql`SELECT l.reason, l.detail, l.amount, l.created_at, l.match_id, m.game_id, m.ended_at FROM descoin_ledger l
      LEFT JOIN matches m ON m.id = l.match_id WHERE l.user_id = ${id} ORDER BY l.created_at DESC, l.id DESC LIMIT 20`),
    q(sql`SELECT outcome, points FROM daily_challenges WHERE user_id = ${id} AND day = ${oggi}::date`),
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
    sfida: { giorno: oggi, gioco: giocoSfida(oggi), fatta: !!sfida, ...(sfida ? { esito: sfida.outcome, punti: sfida.points } : {}) },
  });
}

/** Gioco e periodo dalla richiesta (400 se sconosciuti). */
function giocoPeriodo(c){
  const gioco = c.url.searchParams.get('gioco'), periodo = c.url.searchParams.get('periodo') || 'settimana';
  if (!GIOCHI.has(gioco) || !CLASSIFICHE.periodi.includes(periodo)) throw errore('dati-non-validi', { campi: [{ campo: 'gioco o periodo', messaggio: 'Gioco o periodo sconosciuto.' }] });
  return { gioco, periodo };
}

/**
 * Le righe di una classifica: partite fra persone (nessun computer al tavolo) del gioco, dentro la settimana (da
 * lunedì) o il mese, ora italiana; per vittorie. amiciDi: solo l'utente e chi ha giocato con lui negli ultimi
 * CLASSIFICHE.amiciGiorni giorni (utenti e ospiti con il codice), con una partita basta. io: segna la riga di chi chiede.
 */
async function righeClassifica(db, { gioco, periodo, amiciDi = null }){
  const unita = periodo === 'mese' ? 'month' : 'week';
  const minimo = amiciDi ? 1 : CLASSIFICHE.minimo;
  const righe = (await sql`WITH fra_persone AS (
      SELECT m.id FROM matches m WHERE m.game_id = ${gioco}
        AND m.ended_at >= (date_trunc(${unita}, now() AT TIME ZONE 'Europe/Rome') AT TIME ZONE 'Europe/Rome')
        AND NOT EXISTS (SELECT 1 FROM match_players x WHERE x.match_id = m.id AND x.kind = 'computer')),
    amici AS (
      SELECT DISTINCT coalesce(y.user_id, 'o:' || y.guest_id) AS chi FROM match_players x
        JOIN matches m ON m.id = x.match_id AND m.ended_at > now() - make_interval(days => ${CLASSIFICHE.amiciGiorni})
        JOIN match_players y ON y.match_id = x.match_id AND (y.user_id IS NOT NULL OR y.guest_id IS NOT NULL)
      WHERE x.user_id = ${amiciDi}
      UNION SELECT ${amiciDi}::text)
    SELECT coalesce(pr.display_name, u.display_username, g.display_name) AS nome, coalesce(pr.avatar, g.avatar) AS animale,
      (x.user_id IS NULL) AS ospite, (x.user_id IS NOT DISTINCT FROM ${amiciDi}::text) AS io,
      count(*)::int AS partite, count(*) FILTER (WHERE x.outcome = 'vinto')::int AS vinte
    FROM match_players x JOIN fra_persone f ON f.id = x.match_id
      LEFT JOIN users u ON u.id = x.user_id LEFT JOIN profiles pr ON pr.user_id = x.user_id
      LEFT JOIN guest_players g ON g.id = x.guest_id
    WHERE (x.user_id IS NOT NULL OR x.guest_id IS NOT NULL)
      AND (${amiciDi}::text IS NULL OR coalesce(x.user_id, 'o:' || x.guest_id) IN (SELECT chi FROM amici))
    GROUP BY coalesce(x.user_id, 'o:' || x.guest_id), x.user_id, pr.display_name, u.display_username, g.display_name, pr.avatar, g.avatar
    HAVING count(*) >= ${minimo}
    ORDER BY vinte DESC, partite ASC, nome ASC LIMIT ${CLASSIFICHE.righe}`.execute(db)).rows;
  return { minimo, righe: righe.map((r, i) => ({ posto: i + 1, nome: r.nome || 'Giocatore', animale: r.animale || null, ospite: r.ospite, partite: r.partite, vinte: r.vinte, ...(amiciDi && r.io ? { io: true } : {}) })) };
}

/** GET /api/classifiche?gioco=briscola&periodo=settimana · utenti e ospiti, per vittorie, almeno 10 partite. Niente id,
 *  niente email: nome scelto, animale, partite e vittorie. Pubblica (non serve entrare), ma solo con gli account accesi. */
async function classifiche(c){
  const { gioco, periodo } = giocoPeriodo(c);
  return json({ gioco, periodo, ...(await righeClassifica(c.servizi.db, { gioco, periodo })) });
}

/** GET /api/io/amici?gioco=briscola&periodo=settimana · la classifica fra te e chi ha giocato con te (G14). Gli amici
 *  sono le persone che si sono sedute al tuo tavolo negli ultimi 90 giorni: niente richieste d'amicizia. */
async function amici(c){
  const { gioco, periodo } = giocoPeriodo(c);
  return json({ gioco, periodo, ...(await righeClassifica(c.servizi.db, { gioco, periodo, amiciDi: c.utente.id })) });
}

/** GET /api/sfida?giorno=AAAA-MM-GG · la classifica della sfida del giorno (di base oggi): chi ha vinto prima, poi i
 *  punti, poi chi l'ha finita prima. Solo account (gli ospiti non hanno la sfida). Niente id. */
async function classificaSfida(c){
  const giorno = c.url.searchParams.get('giorno') || giornoDi();
  if (!isGiorno(giorno)) throw errore('dati-non-validi', { campi: [{ campo: 'giorno', messaggio: 'Giorno non valido.' }] });
  const righe = (await sql`SELECT coalesce(pr.display_name, u.display_username) AS nome, pr.avatar AS animale, d.outcome, d.points
    FROM daily_challenges d JOIN users u ON u.id = d.user_id LEFT JOIN profiles pr ON pr.user_id = d.user_id
    WHERE d.day = ${giorno}::date
    ORDER BY (d.outcome = 'vinto') DESC, (d.outcome = 'pari') DESC, d.points DESC NULLS LAST, d.created_at ASC LIMIT ${CLASSIFICHE.righe}`.execute(c.servizi.db)).rows;
  return json({ giorno, gioco: giocoSfida(giorno), righe: righe.map((r, i) => ({ posto: i + 1, nome: r.nome || 'Giocatore', animale: r.animale || null, esito: r.outcome, punti: r.points })) });
}

const schemaOspite = z.strictObject({ chiave: z.string().regex(/^[0-9a-f]{32}$/, 'Chiave non valida.') });

/**
 * POST /api/io/ospite { chiave } · l'ospite che ha creato l'account porta con sé le sue partite (G14): il telefono
 * manda la sua chiave, il server ne ricava il codice anonimo (hashOspite) e sposta sull'account i posti di quel codice,
 * con le statistiche. Niente Descoin e niente punti per le partite di prima (da ospite non si ricevono). Il codice
 * dell'ospite poi si cancella. Rifarlo non cambia niente.
 */
async function uniscialOspite(c){
  const { db } = c.servizi, id = c.utente.id, codice = hashOspite(c.corpo.chiave);
  const r = await db.transaction().execute(async (t) => {
    const spostati = (await sql`UPDATE match_players x SET kind = 'utente', user_id = ${id}, guest_id = NULL
      FROM matches m WHERE m.id = x.match_id AND x.guest_id = ${codice}
        AND NOT EXISTS (SELECT 1 FROM match_players y WHERE y.match_id = x.match_id AND y.user_id = ${id})
      RETURNING m.game_id, x.outcome, x.points, m.ended_at`.execute(t)).rows;
    // dove l'account sedeva già (due telefoni alla stessa partita) il posto dell'ospite resta anonimo
    await sql`UPDATE match_players SET guest_id = NULL WHERE guest_id = ${codice}`.execute(t);
    await sql`DELETE FROM guest_players WHERE id = ${codice}`.execute(t);
    const perGioco = new Map();
    for (const x of spostati){
      const s = perGioco.get(x.game_id) || { p: 0, v: 0, l: 0, d: 0, punti: 0, ultima: x.ended_at };
      s.p++; s.v += +(x.outcome === 'vinto'); s.l += +(x.outcome === 'perso'); s.d += +(x.outcome === 'pari'); s.punti += x.points ?? 0;
      if (x.ended_at > s.ultima) s.ultima = x.ended_at;
      perGioco.set(x.game_id, s);
    }
    for (const [gioco, s] of perGioco){
      await sql`INSERT INTO user_game_stats AS g (user_id, game_id, played, won, lost, drawn, points_total, last_played_at)
        VALUES (${id}, ${gioco}, ${s.p}, ${s.v}, ${s.l}, ${s.d}, ${s.punti}, ${s.ultima})
        ON CONFLICT (user_id, game_id) DO UPDATE SET played = g.played + ${s.p}, won = g.won + ${s.v}, lost = g.lost + ${s.l},
          drawn = g.drawn + ${s.d}, points_total = g.points_total + ${s.punti},
          last_played_at = GREATEST(g.last_played_at, EXCLUDED.last_played_at)`.execute(t);
    }
    return spostati.length;
  });
  c.servizi.evento('ospite_unito', id, { partite: r });
  return json({ partite: r });
}

export const ROTTE_PROGRESSI = Object.freeze([
  { metodo: 'GET', percorso: '/api/io/progressi', permesso: 'io:leggi', limite: 'api', account: true, gestore: progressi },
  { metodo: 'GET', percorso: '/api/io/amici', permesso: 'io:leggi', limite: 'api', account: true, gestore: amici },
  { metodo: 'POST', percorso: '/api/io/ospite', permesso: 'io:modifica', limite: 'sensibile', account: true, corpo: schemaOspite, gestore: uniscialOspite },
  { metodo: 'GET', percorso: '/api/sfida', permesso: PUBBLICO, limite: 'api', account: true, gestore: classificaSfida },
  { metodo: 'GET', percorso: '/api/classifiche', permesso: PUBBLICO, limite: 'api', account: true, gestore: classifiche },
]);
