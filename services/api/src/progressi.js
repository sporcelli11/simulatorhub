// Punti esperienza, Descoin e traguardi di un utente (G14, «Poi»): li scrive SOLO il tavolo, nella transazione della
// partita (scriviPartita in partite.js), dopo le statistiche. Le regole (quanti punti, quanti Descoin, i tetti, i
// traguardi) sono in packages/giocatore/src/progressi.js, le stesse che il telefono dell'ospite usa per il suo cammino.
//
//   user_progress   · una riga per utente: punti e saldo. La prima volta si crea con i Descoin d'inizio (500), che
//                     nel registro hanno il motivo 'inizio' (una volta sola per utente: indice unico).
//   descoin_ledger  · ogni entrata, con il motivo; la stessa partita non si conta due volte (indice unico).
//   user_achievements · i traguardi presi, con i loro Descoin nel registro (motivo 'traguardo').
// Il tetto della settimana (da lunedì, ora italiana) si conta dal registro, separato per partite con persone e contro
// il computer. Chi ha lasciato il posto al computer (scollegato) non riceve né punti né Descoin.
import { sql } from 'kysely';
import { PUNTI, DESCOIN, descoinPartita, traguardiNuovi } from '../../../packages/giocatore/src/progressi.js';

/** La riga dei progressi dell'utente, creata la prima volta con i Descoin d'inizio. Dentro una transazione. */
export async function assicuraProgressi(t, utente){
  const nuova = await sql`INSERT INTO user_progress (user_id, xp, descoin) VALUES (${utente}, 0, ${DESCOIN.inizio})
    ON CONFLICT (user_id) DO NOTHING RETURNING user_id`.execute(t);
  if (nuova.rows.length) await sql`INSERT INTO descoin_ledger (user_id, reason, amount) VALUES (${utente}, 'inizio', ${DESCOIN.inizio})
    ON CONFLICT DO NOTHING`.execute(t);
}

/**
 * Applica una partita ai progressi di un utente. Restituisce { xp, descoin, traguardi } (quello che ha ricevuto).
 * @param {object} o
 * @param {string} o.utente
 * @param {string} o.partita     id della partita (già scritta in matches e match_players)
 * @param {string} o.gioco
 * @param {'corta'|'media'|'lunga'} o.durata
 * @param {boolean} o.vinto
 * @param {boolean} o.computer   una persona sola al tavolo, le altre computer
 * @param {string|null} o.bravura il computer più bravo al tavolo
 * @param {boolean} o.lasciato
 * @param {number} o.serata      partite fatte a quel tavolo, questa compresa
 * @param {string} o.gruppo      le persone riconosciute al tavolo (utenti e ospiti con il codice), in ordine
 * @param {Date} o.fine
 */
export async function applicaPartita(t, o){
  await assicuraProgressi(t, o.utente);
  if (o.lasciato) return { xp: 0, descoin: 0, traguardi: [] };
  const [stat] = (await sql`SELECT played FROM user_game_stats WHERE user_id = ${o.utente} AND game_id = ${o.gioco}`.execute(t)).rows;
  const nuovoGioco = Number(stat?.played) === 1;
  const xp = PUNTI.partita + (o.vinto ? PUNTI.vittoria : 0) + (nuovoGioco ? PUNTI.giocoNuovo : 0);

  // Descoin della partita: tetto della settimana (da lunedì, ora italiana), per tipo di partita
  const [{ settimana }] = (await sql`SELECT coalesce(sum(amount), 0)::int AS settimana FROM descoin_ledger
    WHERE user_id = ${o.utente} AND reason IN ('partita', 'vittoria') AND vs_computer = ${o.computer}
      AND created_at >= (date_trunc('week', now() AT TIME ZONE 'Europe/Rome') AT TIME ZONE 'Europe/Rome')`.execute(t)).rows;
  let gruppo = 1;
  if (!o.computer && o.gruppo){
    // partite con le stesse persone nelle ultime 24 ore, questa compresa (contro gli scambi di vittorie)
    gruppo = (await sql`SELECT count(*)::int AS n FROM matches m
      WHERE m.ended_at > ${o.fine}::timestamptz - make_interval(hours => ${DESCOIN.gruppo.ore}) AND m.ended_at <= ${o.fine}
        AND EXISTS (SELECT 1 FROM match_players x WHERE x.match_id = m.id AND x.user_id = ${o.utente})
        AND (SELECT string_agg(coalesce('u:' || x.user_id, 'o:' || x.guest_id), ',' ORDER BY coalesce('u:' || x.user_id, 'o:' || x.guest_id) COLLATE "C")
             FROM match_players x WHERE x.match_id = m.id AND (x.user_id IS NOT NULL OR x.guest_id IS NOT NULL)) = ${o.gruppo}`.execute(t)).rows[0].n;
  }
  const d = descoinPartita({ durata: o.durata, vinto: o.vinto, computer: o.computer, bravura: o.bravura, settimana, gruppo });
  let descoin = 0;
  for (const v of d.voci){
    const r = await sql`INSERT INTO descoin_ledger (user_id, match_id, reason, vs_computer, amount)
      VALUES (${o.utente}, ${o.partita}, ${v.voce}, ${o.computer}, ${v.descoin}) ON CONFLICT DO NOTHING RETURNING id`.execute(t);
    if (r.rows.length) descoin += v.descoin;
  }

  // traguardi: dai conti di tutti i giochi (dopo questa partita)
  const [c] = (await sql`SELECT coalesce(sum(played), 0)::int AS partite, coalesce(sum(won), 0)::int AS vinte, count(*)::int AS giochi
    FROM user_game_stats WHERE user_id = ${o.utente}`.execute(t)).rows;
  const presi = (await sql`SELECT achievement_id FROM user_achievements WHERE user_id = ${o.utente}`.execute(t)).rows.map((r) => r.achievement_id);
  const extra = { vinto: o.vinto, bravo: o.computer && o.bravura === 'bravo', serata: o.serata || 0 };
  const traguardi = [];
  for (const g of traguardiNuovi(presi, c, extra)){
    const r = await sql`INSERT INTO user_achievements (user_id, achievement_id, match_id) VALUES (${o.utente}, ${g.id}, ${o.partita})
      ON CONFLICT DO NOTHING RETURNING achievement_id`.execute(t);
    if (!r.rows.length) continue;
    traguardi.push(g.id);
    await sql`INSERT INTO descoin_ledger (user_id, match_id, reason, detail, amount) VALUES (${o.utente}, ${o.partita}, 'traguardo', ${g.id}, ${g.premio})
      ON CONFLICT DO NOTHING`.execute(t);
    descoin += g.premio;
  }
  await sql`UPDATE user_progress SET xp = xp + ${xp}, descoin = descoin + ${descoin}, updated_at = now() WHERE user_id = ${o.utente}`.execute(t);
  return { xp, descoin, traguardi };
}

/**
 * Un movimento della valuta che non nasce da una partita: un'entrata (importo > 0) o un'uscita (importo < 0).
 * Fondamenta per G19 (docs/gaming-hub/08-monetizzazione.md): oggi nessuna rotta lo chiama. Dentro una transazione.
 * La stessa chiave conta una volta sola (una richiesta ripetuta dalla rete non muove due volte); un'uscita più
 * grande del saldo non passa. → { ok: true, saldo, ripetuto } oppure { ok: false, motivo: 'saldo' }.
 * @param {object} o
 * @param {string} o.utente
 * @param {number} o.importo   intero diverso da zero
 * @param {string} o.motivo    parola breve in minuscolo (es. 'regalo')
 * @param {string} [o.dettaglio]
 * @param {string} o.chiave    chiave contro i doppi, scelta da chi chiede (8-80 caratteri)
 */
export async function muoviDescoin(t, { utente, importo, motivo, dettaglio = null, chiave }){
  if (!Number.isInteger(importo) || importo === 0) throw new Error('importo non valido');
  if (typeof chiave !== 'string' || !chiave) throw new Error('manca la chiave contro i doppi');
  await assicuraProgressi(t, utente);
  const saldoDi = async () => (await sql`SELECT descoin FROM user_progress WHERE user_id = ${utente}`.execute(t)).rows[0].descoin;
  const gia = await sql`SELECT 1 FROM descoin_ledger WHERE user_id = ${utente} AND idem_key = ${chiave}`.execute(t);
  if (gia.rows.length) return { ok: true, saldo: await saldoDi(), ripetuto: true };
  // prima il saldo (la riga resta bloccata fino alla fine della transazione), poi il registro: se due richieste
  // uguali arrivano insieme, la seconda trova la chiave oppure sbatte sull'indice unico e la sua transazione torna indietro
  const dopo = await sql`UPDATE user_progress SET descoin = descoin + ${importo}, updated_at = now()
    WHERE user_id = ${utente} AND descoin + ${importo} >= 0 RETURNING descoin`.execute(t);
  if (!dopo.rows.length) return { ok: false, motivo: 'saldo' };
  await sql`INSERT INTO descoin_ledger (user_id, reason, detail, amount, idem_key) VALUES (${utente}, ${motivo}, ${dettaglio}, ${importo}, ${chiave})`.execute(t);
  return { ok: true, saldo: dopo.rows[0].descoin, ripetuto: false };
}
