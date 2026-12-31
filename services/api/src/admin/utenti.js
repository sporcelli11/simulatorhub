// Account dei giocatori nella console (backoffice, fase 4; docs/backoffice/05-utenti.md).
// Elenco con ricerca, scheda, dati da scaricare, sospensione, uscita da tutti i dispositivi, cancellazione.
// Gli ospiti non sono qui: non si tracciano (G28). Nella scheda i dati che dicono chi è il titolare: nome, cognome e data
// di nascita (Sergio, 31/12/2026). Sesso, nazionalità e città si vedono solo come totali senza nomi (anagrafiche), perché
// l'informativa promette questo uso; persona per persona sono solo nel file dei dati. Tutto finisce nel registro.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from '../http.js';
import { csv, rispostaCsv } from './csv.js';
import { datiDellUtente, cancellaUtente } from '../rotte-io.js';
import { CAMPI_ANAGRAFICA } from '../../../../packages/giocatore/src/anagrafica.js';

const PAGINA = 50;
const FILTRI = ['tutti', 'sospesi', 'da-confermare', 'nuovi'];
const FILTRO = z.object({
  q: z.string().trim().max(120).optional(),
  filtro: z.enum(FILTRI).default('tutti'),
  pagina: z.coerce.number().int().min(1).max(10_000).default(1),
  formato: z.enum(['csv']).optional(),
}).strict();
const MOTIVO = z.string().trim().min(1).max(200).regex(/^[^\x00-\x1f\x7f<>]+$/);
export const SOSPENDI = z.object({ motivo: MOTIVO }).strict();
export const CANCELLA = z.object({ conferma: z.string().trim().min(3).max(254) }).strict();

// to_jsonb: la stessa domanda vale anche prima della migrazione 0011 (le colonne della sospensione mancano)
const SOSPESO = sql`(to_jsonb(u) ->> 'suspended_at')::timestamptz`;
const MOTIVO_SQL = sql`(to_jsonb(u) ->> 'suspended_reason')`;
const like = (q) => `%${q.replace(/[\\%_]/g, (x) => `\\${x}`)}%`;

/** GET /api/admin/utenti · elenco con ricerca (email, nome e cognome, nome al tavolo, codice) e filtri; formato=csv per scaricarlo. */
export async function elencoUtenti(c){
  const f = FILTRO.safeParse(Object.fromEntries(c.url.searchParams));
  if (!f.success) throw errore('dati-non-validi');
  const { q, filtro, pagina, formato } = f.data;
  const cerca = q ? like(q.toLowerCase()) : null;
  const limite = formato === 'csv' ? 50_000 : PAGINA;
  const righe = (await sql`
    SELECT u.id, u.name, u.last_name, u.email, u.email_verified, u.created_at, p.display_name, p.avatar, ${SOSPESO} AS sospeso,
           (SELECT max(day) FROM user_activity_days d WHERE d.user_id = u.id) AS ultimo_giorno,
           (SELECT count(*)::int FROM match_players mp WHERE mp.user_id = u.id) AS partite
    FROM users u LEFT JOIN profiles p ON p.user_id = u.id
    WHERE (${cerca}::text IS NULL OR u.email LIKE ${cerca} OR lower(p.display_name) LIKE ${cerca} OR lower(concat_ws(' ', u.name, u.last_name)) LIKE ${cerca} OR u.id = ${q ?? ''})
      AND (${filtro} <> 'sospesi' OR ${SOSPESO} IS NOT NULL)
      AND (${filtro} <> 'da-confermare' OR NOT u.email_verified)
      AND (${filtro} <> 'nuovi' OR u.created_at > now() - interval '7 days')
    ORDER BY u.created_at DESC, u.id
    LIMIT ${limite + 1} OFFSET ${formato === 'csv' ? 0 : (pagina - 1) * limite}`.execute(c.servizi.db)).rows;
  const altre = righe.length > limite;
  const utenti = righe.slice(0, limite).map((r) => ({
    id: r.id, email: r.email, confermato: r.email_verified, registrato: r.created_at, nome: r.display_name ?? null,
    battesimo: r.name || null, cognome: r.last_name ?? null,
    avatar: r.avatar ?? null, sospeso: r.sospeso, ultimoGiorno: r.ultimo_giorno, partite: r.partite,
  }));
  if (formato === 'csv'){
    c.servizi.admin.audit('utenti.esportati', { tipo: 'utenti' }, 'ok', { righe: utenti.length, filtro, ricerca: !!q });
    return rispostaCsv('account.csv', csv(['id', 'email', 'nome_al_tavolo', 'registrato', 'email_confermata', 'ultimo_giorno', 'partite', 'sospeso'],
      utenti.map((u) => [u.id, u.email, u.nome ?? '', u.registrato.toISOString(), u.confermato ? 'sì' : 'no', u.ultimoGiorno ? giorno(u.ultimoGiorno) : '', u.partite, u.sospeso ? new Date(u.sospeso).toISOString() : ''])));
  }
  const t = (await sql`SELECT count(*)::int AS totali, count(*) FILTER (WHERE NOT email_verified)::int AS da_confermare,
                              count(*) FILTER (WHERE ${SOSPESO} IS NOT NULL)::int AS sospesi FROM users u`.execute(c.servizi.db)).rows[0];
  return json({ utenti, pagina, altre, totali: { tutti: t.totali, daConfermare: t.da_confermare, sospesi: t.sospesi } });
}

const giorno = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

async function utente(db, id){
  const u = (await sql`SELECT u.id, u.name, u.last_name, to_char(u.birth_date, 'YYYY-MM-DD') AS nascita, u.sex, u.nationality, u.city, u.email, u.username, u.email_verified, u.created_at, u.updated_at, ${SOSPESO} AS sospeso, ${MOTIVO_SQL} AS motivo,
      CASE WHEN u.birth_date IS NULL THEN NULL WHEN u.birth_date <= (current_date - interval '18 years') THEN true ELSE false END AS maggiorenne
    FROM users u WHERE u.id = ${id}`.execute(db)).rows[0];
  if (!u) throw errore('non-trovato');
  return u;
}

/** Quali dati della registrazione mancano (chi è entrato con Google o Microsoft e non ha finito): solo i nomi dei campi. */
const COLONNE = { nome: 'name', cognome: 'last_name', nascita: 'nascita', sesso: 'sex', nazionalita: 'nationality', citta: 'city' };
const datiMancanti = (u) => CAMPI_ANAGRAFICA.filter((k) => !u[COLONNE[k]]);

const FASCE = [[14, 17], [18, 24], [25, 34], [35, 44], [45, 54], [55, 64], [65, null]];
/** GET /api/admin/anagrafiche · quanti account per età, sesso, nazionalità e città: solo totali, senza nomi né codici. */
export async function anagrafiche(c){
  const q = (s) => s.execute(c.servizi.db).then((r) => r.rows);
  const [tot, eta, sesso, nazionalita, citta] = await Promise.all([
    q(sql`SELECT count(*)::int AS account, count(*) FILTER (WHERE name <> '' AND last_name IS NOT NULL AND birth_date IS NOT NULL AND sex IS NOT NULL AND nationality IS NOT NULL AND city IS NOT NULL)::int AS completi FROM users`),
    q(sql`SELECT date_part('year', age(current_date, birth_date))::int AS anni, count(*)::int AS n FROM users WHERE birth_date IS NOT NULL GROUP BY 1`),
    q(sql`SELECT sex AS voce, count(*)::int AS n FROM users WHERE sex IS NOT NULL GROUP BY 1 ORDER BY n DESC, 1`),
    q(sql`SELECT nationality AS voce, count(*)::int AS n FROM users WHERE nationality IS NOT NULL GROUP BY 1 ORDER BY n DESC, 1`),
    // «trani» e «Trani» sono la stessa città: si contano insieme e si scrivono con le maiuscole
    q(sql`SELECT initcap(lower(city)) AS voce, count(*)::int AS n FROM users WHERE city IS NOT NULL GROUP BY 1 ORDER BY n DESC, 1`),
  ]);
  return json({ ...tot[0], sesso, nazionalita, citta,
    eta: FASCE.map(([da, a]) => ({ da, a, n: eta.reduce((s, x) => s + (x.anni >= da && (a == null || x.anni <= a) ? x.n : 0), 0) })) });
}

/** GET /api/admin/utenti/:id · la scheda: account, profilo, consensi, accessi, numeri, ultime partite, eventi. */
export async function schedaUtente(c){
  const db = c.servizi.db, id = c.params.id;
  const u = await utente(db, id);
  const q = (s) => s.execute(db).then((r) => r.rows);
  const [profilo, modi, sessioni, consensi, ruoli, statistiche, progressi, partite, eventi, diritti] = await Promise.all([
    q(sql`SELECT display_name, avatar, language, updated_at FROM profiles WHERE user_id = ${id}`),
    q(sql`SELECT provider_id FROM auth_accounts WHERE user_id = ${id} ORDER BY created_at`),
    q(sql`SELECT count(*)::int AS attive, max(updated_at) AS ultima FROM sessions WHERE user_id = ${id} AND expires_at > now()`),
    q(sql`SELECT kind, version, accepted_at, withdrawn_at FROM consents WHERE user_id = ${id} ORDER BY accepted_at DESC`),
    q(sql`SELECT role_id FROM user_roles WHERE user_id = ${id}`),
    q(sql`SELECT s.game_id, g.name, s.played, s.won, s.lost, s.drawn, s.last_played_at FROM user_game_stats s JOIN games g ON g.id = s.game_id WHERE s.user_id = ${id} ORDER BY s.played DESC`),
    q(sql`SELECT xp, descoin FROM user_progress WHERE user_id = ${id}`),
    q(sql`SELECT m.id, m.game_id, g.name, m.seats, m.ended_at, p.outcome, p.points FROM match_players p JOIN matches m ON m.id = p.match_id JOIN games g ON g.id = m.game_id
          WHERE p.user_id = ${id} ORDER BY m.ended_at DESC LIMIT 20`),
    q(sql`SELECT kind, occurred_at FROM security_events WHERE user_id = ${id} ORDER BY occurred_at DESC LIMIT 20`),
    q(sql`SELECT count(*)::int AS n FROM entitlements WHERE user_id = ${id}`),
  ]);
  c.servizi.admin.audit('utente.visto', { tipo: 'utente', id });
  return json({
    id: u.id, email: u.email, confermato: u.email_verified, registrato: u.created_at, cambiato: u.updated_at,
    battesimo: u.name || null, cognome: u.last_name, nascita: u.nascita, mancano: datiMancanti(u),
    maggiorenne: u.maggiorenne, sospeso: u.sospeso, motivo: u.motivo,
    profilo: profilo[0] ? { nome: profilo[0].display_name, avatar: profilo[0].avatar, lingua: profilo[0].language } : null,
    modi: modi.map((m) => m.provider_id), sessioni: sessioni[0], ruoli: ruoli.map((r) => r.role_id),
    consensi: consensi.map((x) => ({ tipo: x.kind, versione: x.version, dato: x.accepted_at, ritirato: x.withdrawn_at })),
    statistiche: statistiche.map((s) => ({ gioco: s.game_id, nome: s.name, giocate: s.played, vinte: s.won, perse: s.lost, pari: s.drawn, ultima: s.last_played_at })),
    progressi: progressi[0] ? { xp: Number(progressi[0].xp), descoin: Number(progressi[0].descoin) } : null,
    partite: partite.map((p) => ({ id: p.id, gioco: p.game_id, nome: p.name, posti: p.seats, finita: p.ended_at, esito: p.outcome, punti: p.points })),
    eventi: eventi.map((e) => ({ tipo: e.kind, quando: e.occurred_at })),
    diritti: diritti[0].n,
  });
}

/** GET /api/admin/utenti/:id/dati · lo stesso file di «Scarica i miei dati» (serve una conferma con la passkey). */
export async function datiUtente(c){
  c.servizi.admin.richiediConferma(c.admin);
  const db = c.servizi.db, id = c.params.id;
  await utente(db, id);
  const dati = await datiDellUtente(db, id);
  c.servizi.admin.audit('utente.dati-scaricati', { tipo: 'utente', id });
  return json(dati, 200, { 'content-disposition': `attachment; filename="desco-dati-${id.slice(0, 8)}.json"` });
}

/** POST /api/admin/utenti/:id/sospendi · niente accessi nuovi e fuori da tutti i dispositivi. */
export async function sospendi(c){
  const db = c.servizi.db, id = c.params.id;
  const u = await utente(db, id);
  if (u.sospeso) throw errore('dati-non-validi', undefined, 'Questo account è già sospeso.');
  await db.transaction().execute(async (t) => {
    await sql`UPDATE users SET suspended_at = now(), suspended_reason = ${c.corpo.motivo} WHERE id = ${id}`.execute(t);
    await sql`DELETE FROM sessions WHERE user_id = ${id}`.execute(t);
  });
  c.servizi.evento('sospeso_dalla_console', id);
  c.servizi.admin.audit('utente.sospeso', { tipo: 'utente', id });
  return json({ sospeso: true });
}

/** POST /api/admin/utenti/:id/riattiva */
export async function riattiva(c){
  const db = c.servizi.db, id = c.params.id;
  const u = await utente(db, id);
  if (!u.sospeso) throw errore('dati-non-validi', undefined, 'Questo account non è sospeso.');
  await sql`UPDATE users SET suspended_at = NULL, suspended_reason = NULL WHERE id = ${id}`.execute(db);
  c.servizi.evento('riattivato_dalla_console', id);
  c.servizi.admin.audit('utente.riattivato', { tipo: 'utente', id });
  return json({ sospeso: false });
}

/** POST /api/admin/utenti/:id/esci · chiude tutte le sessioni (il giocatore rientra con la password). */
export async function esciOvunque(c){
  const db = c.servizi.db, id = c.params.id;
  await utente(db, id);
  const r = await sql`DELETE FROM sessions WHERE user_id = ${id}`.execute(db);
  c.servizi.evento('uscito_dalla_console', id);
  c.servizi.admin.audit('utente.sessioni-chiuse', { tipo: 'utente', id }, 'ok', { sessioni: Number(r.numAffectedRows ?? 0) });
  return json({ chiuse: Number(r.numAffectedRows ?? 0) });
}

/** DELETE /api/admin/utenti/:id · cancella come «Cancella il mio account»: serve l'email scritta per intero e una
 * conferma con la passkey. Nel registro della console resta l'impronta del registro delle cancellazioni, non l'id. */
export async function cancellaDallaConsole(c){
  const db = c.servizi.db, id = c.params.id, a = c.servizi.admin;
  a.richiediConferma(c.admin);
  const u = await utente(db, id);
  if (c.corpo.conferma.toLowerCase() !== u.email){
    a.audit('utente.cancellazione-rifiutata', { tipo: 'utente', id }, 'rifiutato');
    throw errore('dati-non-validi', undefined, 'L’email scritta non è quella dell’account.');
  }
  const registro = await cancellaUtente(db, { id: u.id, email: u.email, username: u.username }, c.config);
  c.servizi.evento('account_cancellato', null, { da: 'console' });
  a.audit('utente.cancellato', { tipo: 'cancellazione', id: registro.user_hmac.slice(0, 16) });
  return json({ cancellato: true });
}
