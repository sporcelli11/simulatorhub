// Risultati delle partite: li scrive SOLO il tavolo (Durable Object «Table», o il server di sviluppo), mai un client.
// Non esiste una rotta per mandare risultati.
//
// A fine partita il tavolo mette in coda (table.daScrivere, services/table/src/table.js) l'id della partita (casuale,
// deciso al via), seme, varianti, numero di posti, registro delle mosse e chi sedeva a ogni posto (utente con
// l'impronta della sessione letta all'apertura del WebSocket, ospite o computer). Qui la partita si RIGIOCA dal seme e
// dalle mosse: il risultato si ricava dal replay, non dallo stato salvato. Poi, in una transazione:
//   matches         · una riga con l'id del tavolo: scrivere due volte la stessa partita non cambia nulla
//   match_players   · un posto per riga; ospiti e computer senza utente
//   user_game_stats · +1 partita, vinte/perse/pari, punti, per ogni utente
// Un posto conta per l'utente solo se, dentro la transazione, l'account è CONFERMATO (email verificata), ha i consensi
// dei testi di oggi (informativa, termini, età: chi entra la prima volta con Google, Apple o il codice li dà dopo, e
// finché non li dà l'account non si usa) e la sessione con cui ha aperto il tavolo esiste ancora e non è scaduta;
// altrimenti è un ospite. Così chi prende possesso di un
// account non confermato non eredita partite né statistiche, e dopo un'uscita, una cancellazione o una nuova password
// con il codice (che chiude tutte le sessioni) un tavolo rimasto aperto non aggiunge più partite a quell'account
// (05-sicurezza.md §4 e §8).
// G14 («Poi»): per ogni utente confermato anche punti esperienza, Descoin e traguardi (progressi.js). Gli ospiti
// entrano nelle classifiche con il codice anonimo del telefono (guest_players: codice, nome, animale): una partita di
// soli ospiti si scrive solo se è fra persone (niente computer) e con almeno due ospiti con il codice; altrimenti, senza
// utenti, non si scrive niente.
import { sql } from 'kysely';
import { VERSIONI_TESTI } from './consensi.js';
import { replay, resolveOptions } from '../../../packages/engine/src/match.js';
import { isSeed } from '../../../packages/engine/src/rng.js';
import { durataGioco } from '../../../packages/giocatore/src/progressi.js';
import { isGiorno, giornoDi, giocoSfida, semeSfida, LIVELLO_SFIDA } from '../../../packages/giocatore/src/sfida.js';
import { gameInfo } from '../../../games/catalog.js';
import { applicaPartita } from './progressi.js';

const TIPI_CONSENSI = Object.keys(VERSIONI_TESTI), VERSIONI_CONSENSI = Object.values(VERSIONI_TESTI);

const ID_UTENTE = /^[A-Za-z0-9_-]{8,64}$/, IMPRONTA = /^[0-9a-f]{64}$/, ID_PARTITA = /^[0-9a-f]{32}$/;
// Giochi in cui result.points non sono i punti fatti nella partita: in Scala 40 e nel Ramino sono le penalità dell'ultima mano,
// nel Traversone i punti presi (vince chi ne ha meno). Nelle statistiche, per questi giochi, niente punti (solo vinte, perse, pari).
const PUNTI_NON_SOMMABILI = new Set(['scala-40', 'ramino', 'traversone']);
const LIVELLI = new Set(['facile', 'normale', 'bravo']);
const ORDINE_LIVELLI = ['facile', 'normale', 'bravo'];
const ANIMALE = /^[a-z0-9-]{1,32}$/;
/** Il nome dell'ospite come lo accetta il database (lo pulisce già il tavolo: qui si ricontrolla). */
const nomeOspite = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Ospite';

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
  if (!ID_PARTITA.test(p.id || '') || !isSeed(p.seed) || !Number.isInteger(p.seats) || !Array.isArray(p.log) || !Array.isArray(p.posti) || p.posti.length !== p.seats) throw new ErrorePartita('forma');
  if (!Number.isFinite(p.inizio) || !Number.isFinite(p.fine) || p.fine < p.inizio) throw new ErrorePartita('tempi');
  return g;
}

/**
 * Scrive una partita finita. Restituisce 'scritta', 'gia-scritta' (stessa partita già nel database) o 'senza-utenti'.
 * Lancia ErrorePartita se la partita non è valida (non si riprova) e gli errori del database così come sono.
 * @param {import('kysely').Kysely<any>} db
 */
export async function scriviPartita(db, p, { games, segretoSfida = '' }){
  const g = controlla(p, games);
  let m;
  try { m = replay(g.rules, { seats: p.seats, options: p.options, seed: p.seed, log: p.log }); }
  catch { throw new ErrorePartita('replay'); }
  const esiti = esitiPosti(m);

  // chi può essere un utente: id e impronta della sessione ben fatti, una volta sola per partita
  const visti = new Set();
  const candidati = p.posti.map((x) => (!x?.bot && ID_UTENTE.test(x?.utente || '') && IMPRONTA.test(x?.sessione || '') && !visti.has(x.utente) && visti.add(x.utente) ? x.utente : null));
  const ids = candidati.filter(Boolean);
  // gli ospiti con il codice anonimo (G14, classifiche): una volta sola per partita
  const vistiO = new Set();
  const ospiti = p.posti.map((x) => (!x?.bot && !x?.utente && IMPRONTA.test(x?.ospite || '') && !vistiO.has(x.ospite) && vistiO.add(x.ospite) ? x.ospite : null));
  // una partita di soli ospiti si scrive solo se è fra persone (niente computer) e gli ospiti con il codice sono almeno due
  const fraOspiti = !p.posti.some((x) => x?.bot) && ospiti.filter(Boolean).length >= 2;
  if (!ids.length && !fraOspiti) return 'senza-utenti';
  const impronte = ids.map((u) => p.posti[candidati.indexOf(u)].sessione);
  const bots = p.posti.filter((x) => x?.bot).map((x) => (LIVELLI.has(x.bot) ? x.bot : 'normale'));
  const persone = p.posti.length - bots.length;
  // una persona sola al tavolo: contro il computer, oppure un gioco da soli (Solitario). Non è una partita fra persone
  const computer = persone === 1;
  // sfida del giorno (G14): conta solo se è davvero quella del giorno (gioco, seme, regole classiche, un computer normale)
  const sfida = p.sfida != null && isGiorno(p.sfida) && p.sfida === giornoDi(p.inizio) && p.game === giocoSfida(p.sfida)
    && p.seed === semeSfida(p.sfida, segretoSfida) && persone === 1 && bots.length === 1 && bots[0] === LIVELLO_SFIDA
    && JSON.stringify(m.options || {}) === JSON.stringify(resolveOptions(g.rules, {})) ? p.sfida : null;
  const bravura = bots.length ? ORDINE_LIVELLI[Math.max(...bots.map((b) => ORDINE_LIVELLI.indexOf(b)))] : null;

  const id = p.id;
  const fine = new Date(p.fine), inizio = new Date(p.inizio);
  return db.transaction().execute(async (t) => {
    // nella stessa transazione: account confermato, consensi dei testi di oggi, sessione dell'apertura del tavolo
    // ancora aperta
    const confermati = new Set(!ids.length ? [] : (await sql`SELECT u.id FROM unnest(${ids}::text[], ${impronte}::text[]) AS c (id, impronta)
      JOIN users u ON u.id = c.id AND u.email_verified
      WHERE EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = c.id AND s.expires_at > now()
        AND encode(sha256(convert_to(s.id, 'UTF8')), 'hex') = c.impronta)
      AND NOT EXISTS (SELECT 1 FROM unnest(${TIPI_CONSENSI}::text[], ${VERSIONI_CONSENSI}::text[]) AS v (kind, version)
        WHERE NOT EXISTS (SELECT 1 FROM consents k WHERE k.user_id = c.id AND k.kind = v.kind AND k.version = v.version
          AND k.withdrawn_at IS NULL))`.execute(t)).rows.map((r) => r.id));
    if (!confermati.size && !fraOspiti) return 'senza-utenti';
    const nuova = await sql`INSERT INTO matches (id, game_id, options, seats, moves, ranked, started_at, ended_at)
      VALUES (${id}, ${p.game}, ${JSON.stringify(m.options || {})}::jsonb, ${p.seats}, ${p.log.length}, false, ${inizio}, ${fine})
      ON CONFLICT (id) DO NOTHING RETURNING id`.execute(t);
    if (!nuova.rows.length) return 'gia-scritta';
    const daAggiornare = [];
    for (const e of esiti){
      const x = p.posti[e.seat], utente = confermati.has(candidati[e.seat]) ? candidati[e.seat] : null;
      const kind = x?.bot ? 'computer' : utente ? 'utente' : 'ospite';
      const livello = kind === 'computer' ? (LIVELLI.has(x.bot) ? x.bot : 'normale') : null;
      const ospite = kind === 'ospite' ? ospiti[e.seat] : null;
      if (ospite){
        const animale = ANIMALE.test(x.animale || '') ? x.animale : null;
        await sql`INSERT INTO guest_players AS g (id, display_name, avatar, first_seen, last_seen) VALUES (${ospite}, ${nomeOspite(x.nome)}, ${animale}, ${fine}, ${fine})
          ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name, avatar = coalesce(EXCLUDED.avatar, g.avatar),
            last_seen = GREATEST(g.last_seen, EXCLUDED.last_seen)`.execute(t);
      }
      await sql`INSERT INTO match_players (match_id, seat, kind, user_id, guest_id, bot_level, team, outcome, points)
        VALUES (${id}, ${e.seat}, ${kind}, ${utente}, ${ospite}, ${livello}, ${e.team}, ${e.outcome}, ${e.points})`.execute(t);
      if (!utente) continue;
      daAggiornare.push({ utente, vinto: e.outcome === 'vinto', lasciato: !!x?.lasciato });
      const v = e.outcome === 'vinto' ? 1 : 0, l = e.outcome === 'perso' ? 1 : 0, d = e.outcome === 'pari' ? 1 : 0;
      await sql`INSERT INTO user_game_stats AS s (user_id, game_id, played, won, lost, drawn, points_total, last_played_at)
        VALUES (${utente}, ${p.game}, 1, ${v}, ${l}, ${d}, ${e.points ?? 0}, ${fine})
        ON CONFLICT (user_id, game_id) DO UPDATE SET played = s.played + 1, won = s.won + ${v}, lost = s.lost + ${l},
          drawn = s.drawn + ${d}, points_total = s.points_total + ${e.points ?? 0},
          last_played_at = GREATEST(s.last_played_at, EXCLUDED.last_played_at)`.execute(t);
    }
    // punti esperienza, Descoin e traguardi (G14): dopo tutti i posti, così il gruppo della partita è completo
    const gruppo = esiti.map((e) => (confermati.has(candidati[e.seat]) ? `u:${candidati[e.seat]}` : ospiti[e.seat] && !p.posti[e.seat]?.bot ? `o:${ospiti[e.seat]}` : null))
      .filter(Boolean).sort().join(',');
    const durata = durataGioco(gameInfo(p.game));
    const serata = Number.isInteger(p.serata) && p.serata > 0 ? p.serata : 1;
    for (const u of daAggiornare) await applicaPartita(t, { ...u, partita: id, gioco: p.game, durata, computer, bravura, serata, gruppo, fine });
    if (sfida) for (const e of esiti){
      const utente = confermati.has(candidati[e.seat]) ? candidati[e.seat] : null;
      if (utente) await sql`INSERT INTO daily_challenges (user_id, day, game_id, match_id, outcome, points)
        VALUES (${utente}, ${sfida}::date, ${p.game}, ${id}, ${e.outcome}, ${e.points}) ON CONFLICT DO NOTHING`.execute(t);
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
        const e = await scriviPartita(db, p, { games, segretoSfida: config.auth?.segretoSfida || '' });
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
