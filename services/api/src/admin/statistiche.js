// Statistiche della console (fase 2, docs/backoffice/03-statistiche.md). Due fonti, nessun evento nuovo in parallelo:
//
// 1. I contatori del sito (services/api/src/statistiche.js, conta()): visite, tavoli, partite cominciate e finite,
//    registrazioni e conferme, per giorno, fonte, campagna, gioco, modo e dispositivo. Vivono in Workers Analytics
//    Engine e si leggono con la sua API SQL, come fa `npm run statistiche` (tools/statistiche/leggi.mjs). Servono il
//    segreto CF_STATISTICHE_TOKEN (token di Cloudflare con il solo permesso «Account Analytics: Read») e, se il token
//    vede più account, CF_ACCOUNT_ID. Senza token la console lo dice e non inventa numeri.
// 2. Il database: account nuovi e confermati, account attivi (giorni con l'app aperta, user_activity_days, e partite
//    giocate), ritorno dopo 1, 7 e 30 giorni, partite scritte dal tavolo per giorno e per gioco.
//
// Gli ospiti come persone diverse (attivi, ritorno) restano fuori: si contano solo con il consenso alle statistiche
// (scelta B2 di Sergio), e il banner del consenso non c'è ancora. I contatori li contano come visite e partite.
import { sql } from 'kysely';

export const PERIODI = Object.freeze([7, 30, 90]);
const API = 'https://api.cloudflare.com/client/v4';
const DATASET = Object.freeze({ produzione: 'desco_statistiche', staging: 'desco_statistiche_staging' });
const EVENTI = ['visita', 'tavolo', 'partita', 'fine', 'registrazione', 'conferma'];
const GIORNO_MS = 86_400_000;

let accountInMemoria = null;
const intero = (v) => Math.round(Number(v) || 0);
const giornoDi = (v) => (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10);

/** I giorni del periodo, dal più vecchio a oggi (UTC), come «AAAA-MM-GG». */
export function giorniDelPeriodo(giorni, oggi = new Date()){
  const fine = Date.UTC(oggi.getUTCFullYear(), oggi.getUTCMonth(), oggi.getUTCDate());
  return Array.from({ length: giorni }, (_, i) => new Date(fine - (giorni - 1 - i) * GIORNO_MS).toISOString().slice(0, 10));
}

/** Le domande SQL ad Analytics Engine per un periodo di `giorni` (più il periodo prima, per il confronto). */
export function domande(dataset, giorni){
  if (!PERIODI.includes(giorni) || !Object.values(DATASET).includes(dataset)) throw new Error('periodo o dataset non validi');
  const dove = `FROM ${dataset} WHERE timestamp > NOW() - INTERVAL '${giorni}' DAY`;
  return {
    giorni: `SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS giorno, blob1 AS evento, SUM(_sample_interval) AS volte ${dove} GROUP BY giorno, evento ORDER BY giorno`,
    prima: `SELECT blob1 AS evento, SUM(_sample_interval) AS volte FROM ${dataset} WHERE timestamp > NOW() - INTERVAL '${giorni * 2}' DAY AND timestamp <= NOW() - INTERVAL '${giorni}' DAY GROUP BY evento`,
    arrivi: `SELECT blob7 AS arrivo, blob2 AS fonte, blob3 AS mezzo, SUM(_sample_interval) AS volte ${dove} AND blob1 = 'visita' GROUP BY arrivo, fonte, mezzo ORDER BY volte DESC LIMIT 100`,
    campagne: `SELECT blob2 AS fonte, blob4 AS campagna, blob1 AS evento, SUM(_sample_interval) AS volte, SUM(_sample_interval * double5) AS prime ${dove} GROUP BY fonte, campagna, evento LIMIT 500`,
    giochi: `SELECT blob6 AS gioco, blob7 AS modo, blob1 AS evento, SUM(_sample_interval) AS volte, SUM(_sample_interval * double2) AS persone, SUM(_sample_interval * double3) AS computer ${dove} AND blob1 IN ('partita', 'fine') GROUP BY gioco, modo, evento LIMIT 500`,
    dispositivi: `SELECT blob8 AS dispositivo, SUM(_sample_interval) AS volte ${dove} AND blob1 = 'visita' GROUP BY dispositivo ORDER BY volte DESC`,
  };
}

/** Mette in forma le righe dell'API SQL (funzione pura: le prove la chiamano con righe finte). */
export function contatoriDa(righe, giorni, oggi = new Date()){
  const elenco = giorniDelPeriodo(giorni, oggi);
  const perGiorno = new Map(elenco.map((g) => [g, Object.fromEntries([['giorno', g], ...EVENTI.map((e) => [e, 0])])]));
  const totali = Object.fromEntries(EVENTI.map((e) => [e, 0]));
  for (const r of righe.giorni){
    if (!EVENTI.includes(r.evento)) continue;
    const g = perGiorno.get(giornoDi(r.giorno));
    if (g) g[r.evento] += intero(r.volte);
    totali[r.evento] += intero(r.volte);
  }
  const precedenti = Object.fromEntries(EVENTI.map((e) => [e, 0]));
  for (const r of righe.prima) if (EVENTI.includes(r.evento)) precedenti[r.evento] += intero(r.volte);

  const campagne = new Map();
  for (const r of righe.campagne){
    const k = `${r.fonte}|${r.campagna}`;
    if (!campagne.has(k)) campagne.set(k, { fonte: r.fonte || '', campagna: r.campagna || '', visita: 0, tavolo: 0, partita: 0, prime: 0, fine: 0 });
    const c = campagne.get(k);
    if (r.evento in c) c[r.evento] += intero(r.volte);
    if (r.evento === 'partita') c.prime += intero(r.prime);
  }
  const giochi = new Map();
  for (const r of righe.giochi){
    const k = `${r.gioco}|${r.modo}`;
    if (!giochi.has(k)) giochi.set(k, { gioco: r.gioco || '', modo: r.modo || '', partita: 0, fine: 0, persone: 0, computer: 0 });
    const g = giochi.get(k);
    g[r.evento] += intero(r.volte);
    if (r.evento === 'partita'){ g.persone += intero(r.persone); g.computer += intero(r.computer); }
  }
  const fonti = new Map();
  for (const r of righe.arrivi){ const f = r.fonte || (r.arrivo === 'invito' ? 'invito' : 'diretto'); fonti.set(f, (fonti.get(f) || 0) + intero(r.volte)); }
  return {
    acceso: true,
    giorni: [...perGiorno.values()], totali, precedenti,
    fonti: [...fonti].map(([fonte, visite]) => ({ fonte, visite })).sort((a, b) => b.visite - a.visite),
    arrivi: righe.arrivi.map((r) => ({ arrivo: r.arrivo || '', fonte: r.fonte || '', mezzo: r.mezzo || '', visite: intero(r.volte) })),
    campagne: [...campagne.values()].sort((a, b) => b.visita - a.visita || b.partita - a.partita),
    giochi: [...giochi.values()].sort((a, b) => b.partita - a.partita),
    dispositivi: righe.dispositivi.map((r) => ({ dispositivo: r.dispositivo || 'non rilevato', visite: intero(r.volte) })),
  };
}

/** Legge i contatori del sito. → { acceso: false, motivo } se non si può, senza mai lanciare. */
export async function leggiContatori(env, giorni, { chiedi = fetch } = {}){
  const dataset = DATASET[String(env?.APP_ENV || '')];
  if (!dataset) return { acceso: false, motivo: 'ambiente', dataset: null };
  const token = String(env?.CF_STATISTICHE_TOKEN || '').trim();
  if (!token) return { acceso: false, motivo: 'token', dataset };
  const intestazioni = { authorization: `Bearer ${token}` };
  try {
    let account = String(env?.CF_ACCOUNT_ID || '').trim() || accountInMemoria;
    if (!account){
      const r = await (await chiedi(`${API}/accounts?per_page=5`, { headers: intestazioni })).json();
      if (!r?.success || !r.result?.length) return { acceso: false, motivo: 'token-rifiutato', dataset };
      account = accountInMemoria = r.result[0].id;
    }
    const righe = {};
    for (const [k, q] of Object.entries(domande(dataset, giorni))){
      const r = await chiedi(`${API}/accounts/${encodeURIComponent(account)}/analytics_engine/sql`, { method: 'POST', headers: intestazioni, body: q });
      const testo = await r.text();
      if (!r.ok){
        if (/unknown table|does not exist|UNKNOWN_TABLE/i.test(testo)) return { acceso: false, motivo: 'vuoto', dataset };
        if (r.status === 401 || r.status === 403) return { acceso: false, motivo: 'token-rifiutato', dataset };
        // blob8 (dispositivo) arriva con la fase 2: nei punti scritti prima non c'è e la domanda può non avere righe
        if (k === 'dispositivi'){ righe[k] = []; continue; }
        return { acceso: false, motivo: 'errore', dataset };
      }
      righe[k] = JSON.parse(testo).data || [];
    }
    return { ...contatoriDa(righe, giorni), dataset };
  } catch {
    return { acceso: false, motivo: 'errore', dataset };
  }
}

/** Una domanda sola ai contatori (la usa admin/adesso.js). domanda: (dataset) => SQL. → le righe, oppure null. */
export async function chiediContatori(env, domanda, { chiedi = fetch } = {}){
  const dataset = DATASET[String(env?.APP_ENV || '')], token = String(env?.CF_STATISTICHE_TOKEN || '').trim();
  if (!dataset || !token) return null;
  const headers = { authorization: `Bearer ${token}` };
  const account = String(env?.CF_ACCOUNT_ID || '').trim() || accountInMemoria
    || (accountInMemoria = (await (await chiedi(`${API}/accounts?per_page=5`, { headers })).json())?.result?.[0]?.id || null);
  if (!account) return null;
  const r = await chiedi(`${API}/accounts/${encodeURIComponent(account)}/analytics_engine/sql`, { method: 'POST', headers, body: domanda(dataset) });
  return r.ok ? JSON.parse(await r.text()).data || [] : null;
}

/** Account e partite dal database, per il periodo e per il periodo prima. */
export async function leggiDatabase(db, giorni){
  const da = sql`current_date - ${giorni - 1}::int`, primaDa = sql`current_date - ${giorni * 2 - 1}::int`;
  // un account è attivo in un giorno se ha aperto l'app con l'accesso fatto (user_activity_days) o ha giocato una
  // partita scritta dal tavolo
  const attivita = sql`(SELECT user_id, day FROM user_activity_days
      UNION SELECT mp.user_id, (m.ended_at AT TIME ZONE 'UTC')::date FROM match_players mp JOIN matches m ON m.id = mp.match_id WHERE mp.user_id IS NOT NULL)`;
  const [nuovi, attivi, finestre, ritorno, partite, giochi, prima] = await Promise.all([
    sql`SELECT (created_at AT TIME ZONE 'UTC')::date AS giorno, count(*)::int AS registrati, count(*) FILTER (WHERE email_verified)::int AS confermati
        FROM users WHERE created_at >= ${da} GROUP BY 1`.execute(db),
    sql`SELECT day AS giorno, count(DISTINCT user_id)::int AS attivi FROM ${attivita} a WHERE day >= ${da} GROUP BY 1`.execute(db),
    sql`SELECT count(DISTINCT user_id) FILTER (WHERE day = current_date)::int AS oggi,
               count(DISTINCT user_id) FILTER (WHERE day > current_date - 7)::int AS settimana,
               count(DISTINCT user_id) FILTER (WHERE day > current_date - 30)::int AS mese,
               count(DISTINCT user_id) FILTER (WHERE day >= ${da})::int AS periodo,
               count(DISTINCT user_id) FILTER (WHERE day >= ${primaDa} AND day < ${da})::int AS periodo_prima
        FROM ${attivita} a WHERE day > current_date - ${Math.max(giorni * 2, 30)}::int`.execute(db),
    // ritorno: fra gli account nati almeno N giorni fa (negli ultimi 90), quanti sono attivi esattamente N giorni dopo
    sql`WITH c AS (SELECT id, (created_at AT TIME ZONE 'UTC')::date AS nato FROM users WHERE created_at > now() - interval '120 days'),
             a AS ${attivita}
        SELECT n, count(*)::int AS coorte, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM a WHERE a.user_id = c.id AND a.day = c.nato + n))::int AS tornati
        FROM c CROSS JOIN (VALUES (1), (7), (30)) AS v(n) WHERE c.nato <= current_date - n AND c.nato > current_date - n - 90 GROUP BY n ORDER BY n`.execute(db),
    sql`SELECT (ended_at AT TIME ZONE 'UTC')::date AS giorno, count(*)::int AS partite FROM matches WHERE ended_at >= ${da} GROUP BY 1`.execute(db),
    sql`SELECT m.game_id AS gioco, g.name AS nome, count(*)::int AS partite, round(avg(m.seats), 1)::float AS posti,
               round(avg(extract(epoch FROM m.ended_at - m.started_at)) / 60, 1)::float AS minuti,
               count(*) FILTER (WHERE EXISTS (SELECT 1 FROM match_players p WHERE p.match_id = m.id AND p.kind = 'utente'))::int AS con_account
        FROM matches m JOIN games g ON g.id = m.game_id WHERE m.ended_at >= ${da} GROUP BY m.game_id, g.name ORDER BY partite DESC, m.game_id LIMIT 50`.execute(db),
    sql`SELECT (SELECT count(*)::int FROM users WHERE created_at >= ${primaDa} AND created_at < ${da}) AS registrati,
               (SELECT count(*)::int FROM matches WHERE ended_at >= ${primaDa} AND ended_at < ${da}) AS partite`.execute(db),
  ]);
  const elenco = giorniDelPeriodo(giorni);
  const mappa = (righe, campo) => new Map(righe.map((r) => [giornoDi(r.giorno), r[campo]]));
  const reg = new Map(nuovi.rows.map((r) => [giornoDi(r.giorno), r])), att = mappa(attivi.rows, 'attivi'), par = mappa(partite.rows, 'partite');
  const f = finestre.rows[0];
  return {
    giorni: elenco.map((g) => ({ giorno: g, registrati: reg.get(g)?.registrati || 0, confermati: reg.get(g)?.confermati || 0, attivi: att.get(g) || 0, partite: par.get(g) || 0 })),
    attivi: { oggi: f.oggi, settimana: f.settimana, mese: f.mese, periodo: f.periodo },
    totali: {
      registrati: nuovi.rows.reduce((s, r) => s + r.registrati, 0), confermati: nuovi.rows.reduce((s, r) => s + r.confermati, 0),
      attivi: f.periodo, partite: partite.rows.reduce((s, r) => s + r.partite, 0),
    },
    precedenti: { registrati: prima.rows[0].registrati, attivi: f.periodo_prima, partite: prima.rows[0].partite },
    ritorno: ritorno.rows.map((r) => ({ dopo: r.n, coorte: r.coorte, tornati: r.tornati })),
    giochi: giochi.rows.map((r) => ({ gioco: r.gioco, nome: r.nome, partite: r.partite, posti: r.posti, minuti: r.minuti, conAccount: r.con_account })),
  };
}
