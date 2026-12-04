// Risultati delle partite: li scrive SOLO il tavolo (Durable Object «Table», o il server di sviluppo), mai un client.
// Non esiste una rotta per mandare risultati.
//
// A fine partita il tavolo mette in coda (table.daScrivere, services/table/src/table.js) seme, varianti, numero di
// posti, registro delle mosse e chi sedeva a ogni posto (utente riconosciuto dalla sessione all'apertura del
// WebSocket, ospite o computer). Qui la partita si RIGIOCA dal seme e dalle mosse: il risultato si ricava dal replay,
// non dallo stato salvato. Poi, in una transazione:
//   matches         · una riga, id = impronta del seme: scrivere due volte la stessa partita non cambia nulla
//   match_players   · un posto per riga; ospiti e computer senza utente
//   user_game_stats · +1 partita, vinte/perse/pari, punti, per ogni utente
// Solo gli account CONFERMATI (email verificata) contano come utenti: un account non confermato gioca come ospite
// (così chi prende possesso di un account non confermato non eredita partite né statistiche: 05-sicurezza.md §4).
// Una partita di soli ospiti e computer non scrive niente (gli ospiti non creano righe).
import { sql } from 'kysely';
import { replay } from '../../../packages/engine/src/match.js';
import { isSeed } from '../../../packages/engine/src/rng.js';

const ID_UTENTE = /^[A-Za-z0-9_-]{8,64}$/;
// Giochi in cui result.points non sono i punti fatti nella partita: in Scala 40 sono le penalità dell'ultima mano.
// Nelle statistiche, per questi giochi, niente punti (solo vinte, perse, pari).
const PUNTI_NON_SOMMABILI = new Set(['scala-40']);
const LIVELLI = new Set(['facile', 'normale', 'bravo']);

/** Id della partita: le prime 32 cifre esadecimali dello SHA-256 del seme (il seme non va nel database). */
export async function idPartita(seme){
  const h = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`partita:${seme}`));
  return Array.from(new Uint8Array(h).slice(0, 16), (x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Esito di ogni posto dal risultato del gioco. I vincitori e i punti sono per posto, oppure per squadra nei giochi a
 * squadre (la vista del tavolo ha `teams`: la squadra di ogni posto).
 * @returns {{ seat: number, team: number|null, outcome: 'vinto'|'perso'|'pari', points: number|null }[]}
 */
export function esitiPosti(match){
  const st = match.status();
  if (!st.over || !st.result) throw new ErrorePartita('non-finita');
  const r = st.result;
  const teams = match.view(null)?.teams;
  const vincitori = new Set(Array.isArray(r.winners) ? r.winners : []);
  return Array.from({ length: match.seats }, (_, seat) => {
    const team = Array.isArray(teams) && Number.isInteger(teams[seat]) ? teams[seat] : null;
    const chi = team ?? seat;
    const p = Array.isArray(r.points) && !PUNTI_NON_SOMMABILI.has(match.game) ? r.points[chi] : null;
    const outcome = r.draw && (vincitori.size === 0 || vincitori.has(chi)) ? 'pari' : vincitori.has(chi) ? 'vinto' : 'perso';
    return { seat, team, outcome, points: Number.isSafeInteger(p) ? p : null };
  });
}

export class ErrorePartita extends Error {
  constructor(motivo){ super(motivo); this.name = 'ErrorePartita'; this.motivo = motivo; }
}

/** Controlla la forma di una partita in coda (viene dallo storage del tavolo, ma si controlla lo stesso). */
function controlla(p, games){
  const g = games[p?.game];
  if (!g) throw new ErrorePartita('gioco');
  if (!isSeed(p.seed) || !Number.isInteger(p.seats) || !Array.isArray(p.log) || !Array.isArray(p.posti) || p.posti.length !== p.seats) throw new ErrorePartita('forma');
  if (!Number.isFinite(p.inizio) || !Number.isFinite(p.fine) || p.fine < p.inizio) throw new ErrorePartita('tempi');
  return g;
}

/**
 * Scrive una partita finita. Restituisce 'scritta', 'gia-scritta' (stessa partita già nel database) o 'senza-utenti'.
 * Lancia ErrorePartita se la partita non è valida (non si riprova) e gli errori del database così come sono.
 * @param {import('kysely').Kysely<any>} db
 */
export async function scriviPartita(db, p, { games }){
  const g = controlla(p, games);
  let m;
  try { m = replay(g.rules, { seats: p.seats, options: p.options, seed: p.seed, log: p.log }); }
  catch { throw new ErrorePartita('replay'); }
  const esiti = esitiPosti(m);

  // chi è un utente: solo id ben fatti, una volta sola per partita, e solo account confermati
  const visti = new Set();
  const candidati = p.posti.map((x) => (!x?.bot && ID_UTENTE.test(x?.utente || '') && !visti.has(x.utente) && visti.add(x.utente) ? x.utente : null));
  const ids = candidati.filter(Boolean);
  if (!ids.length) return 'senza-utenti';
  const confermati = new Set((await sql`SELECT id FROM users WHERE id = ANY(${ids}) AND email_verified`.execute(db)).rows.map((r) => r.id));
  if (!confermati.size) return 'senza-utenti';

  const id = await idPartita(p.seed);
  const fine = new Date(p.fine), inizio = new Date(p.inizio);
  return db.transaction().execute(async (t) => {
    const nuova = await sql`INSERT INTO matches (id, game_id, options, seats, moves, ranked, started_at, ended_at)
      VALUES (${id}, ${p.game}, ${JSON.stringify(m.options || {})}::jsonb, ${p.seats}, ${p.log.length}, false, ${inizio}, ${fine})
      ON CONFLICT (id) DO NOTHING RETURNING id`.execute(t);
    if (!nuova.rows.length) return 'gia-scritta';
    for (const e of esiti){
      const x = p.posti[e.seat], utente = confermati.has(candidati[e.seat]) ? candidati[e.seat] : null;
      const kind = x?.bot ? 'computer' : utente ? 'utente' : 'ospite';
      const livello = kind === 'computer' ? (LIVELLI.has(x.bot) ? x.bot : 'normale') : null;
      await sql`INSERT INTO match_players (match_id, seat, kind, user_id, bot_level, team, outcome, points)
        VALUES (${id}, ${e.seat}, ${kind}, ${utente}, ${livello}, ${e.team}, ${e.outcome}, ${e.points})`.execute(t);
      if (!utente) continue;
      const v = e.outcome === 'vinto' ? 1 : 0, l = e.outcome === 'perso' ? 1 : 0, d = e.outcome === 'pari' ? 1 : 0;
      await sql`INSERT INTO user_game_stats AS s (user_id, game_id, played, won, lost, drawn, points_total, last_played_at)
        VALUES (${utente}, ${p.game}, 1, ${v}, ${l}, ${d}, ${e.points ?? 0}, ${fine})
        ON CONFLICT (user_id, game_id) DO UPDATE SET played = s.played + 1, won = s.won + ${v}, lost = s.lost + ${l},
          drawn = s.drawn + ${d}, points_total = s.points_total + ${e.points ?? 0},
          last_played_at = GREATEST(s.last_played_at, EXCLUDED.last_played_at)`.execute(t);
    }
    return 'scritta';
  });
}

/** Errori che non passano riprovando: dati non validi (22…) o vincoli violati (23…, per esempio un gioco che manca
 * dalla tabella games). La partita si lascia perdere e lo si scrive nel registro. */
const definitivo = (e) => e instanceof ErrorePartita || /^2[23]/.test(String(e?.code || e?.cause?.code || ''));

/**
 * Scrive le partite in coda di un tavolo con un client Postgres suo, chiuso alla fine. Per ogni partita:
 *   'fatto'   · scritta, già scritta, senza utenti, oppure lasciata perdere (non valida): si toglie dalla coda
 *   'riprova' · il database non ha risposto: resta in coda (tentativi + 1)
 * @param {{ config: object, games: object, log: object, creaDb: Function }} o
 */
export async function scriviPartite(elenco, { config, games, log, creaDb }){
  if (!config?.account?.attivi || !config.db) return elenco.map(() => 'riprova');
  const { db, chiudi } = creaDb(config.db.connectionString, { max: 1 });
  const esiti = [];
  try {
    for (const p of elenco){
      try {
        const e = await scriviPartita(db, p, { games });
        log.info('partita-registrata', { gioco: p.game, esito: e });
        esiti.push('fatto');
      } catch (e){
        if (definitivo(e)){ log.errore('partita-scartata', { gioco: p?.game, motivo: e.motivo || e.code || e.cause?.code }); esiti.push('fatto'); }
        else { log.avviso('partita-da-riprovare', { gioco: p?.game, nome: e?.name, codice: e?.code }); esiti.push('riprova'); }
      }
    }
  } finally { await chiudi(); }
  return esiti;
}
