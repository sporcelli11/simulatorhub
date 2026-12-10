// Rotte dell'utente entrato: il suo profilo, i consensi, l'esportazione dei dati, la cancellazione dell'account.
// Tutte chiedono una sessione (permessi io:*); i dati sono sempre e solo quelli di chi chiama (utente della sessione,
// mai un id preso dalla richiesta). Contratto: docs/piattaforma/08-api.md.
import { z } from 'zod';
import { sql } from 'kysely';
import { json, errore } from './http.js';
import { schemaConsensi, righeConsensi, consensiMancanti, VERSIONI_TESTI } from './consensi.js';
import { chiaveConto } from './blocco-accessi.js';
import { rigaRegistro } from './registro-cancellazioni.js';
import { DURATE, nomeAlTavolo, sessioneFresca, togliCodici } from './auth.js';

const AVATAR = /^[a-z0-9-]{1,32}$/;
const NOME_TAVOLO = /^[^\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩<>]{1,16}$/u;

const schemaProfilo = z.strictObject({
  nome: z.string().trim().regex(NOME_TAVOLO, 'Da 1 a 16 caratteri, senza < e >.').optional(),
  avatar: z.string().regex(AVATAR).optional(),
  lingua: z.enum(['it', 'en']).optional(),
  preferenze: z.record(z.string().max(40), z.union([z.string().max(200), z.number(), z.boolean(), z.null()]))
    .refine((o) => Object.keys(o).length <= 30, 'Al più 30 preferenze.').optional(),
}).refine((o) => Object.keys(o).length > 0, 'Niente da cambiare.');

const schemaCancella = z.strictObject({ conferma: z.literal('CANCELLA', { error: 'Scrivi CANCELLA per confermare.' }) });

async function consensiDi(db, userId){
  const r = await sql`SELECT kind, version, accepted_at, withdrawn_at FROM consents WHERE user_id = ${userId}`.execute(db);
  return r.rows;
}

/** Chi è entrato senza consensi (al primo accesso con Google, Apple o il codice) li deve dare prima di usare l'account. */
async function servonoConsensi(c){
  const mancanti = consensiMancanti(await consensiDi(c.servizi.db, c.utente.id));
  if (mancanti.length) throw errore('consensi-mancanti', { mancanti });
}

function profiloPubblico(p){
  return p ? { nome: p.display_name, avatar: p.avatar, lingua: p.language, preferenze: p.preferences } : null;
}

/** GET /api/io · chi sono, il mio profilo, quali consensi mancano, come posso entrare. */
async function io(c){
  const { db } = c.servizi, id = c.utente.id;
  const [profilo, consensi, accessi] = await Promise.all([
    sql`SELECT display_name, avatar, language, preferences FROM profiles WHERE user_id = ${id}`.execute(db),
    consensiDi(db, id),
    sql`SELECT provider_id FROM auth_accounts WHERE user_id = ${id} ORDER BY created_at`.execute(db),
  ]);
  return json({
    utente: { id, email: c.utente.email, emailVerificata: !!c.utente.emailVerified, nomeUtente: c.utente.displayUsername || c.utente.username || null, nome: c.utente.name || null, creato: c.utente.createdAt },
    profilo: profiloPubblico(profilo.rows[0]),
    consensiMancanti: consensiMancanti(consensi),
    accessi: accessi.rows.map((r) => (r.provider_id === 'credential' ? 'password' : r.provider_id)),
    ruoli: c.ruoli.filter((r) => r !== 'utente'),
    sessione: { scade: c.sessione.expiresAt },
  });
}

/** PATCH /api/io/profilo · nome al tavolo, avatar, lingua, preferenze. */
async function modificaProfilo(c){
  await servonoConsensi(c);
  const v = c.corpo, campi = {};
  if (v.nome !== undefined) campi.display_name = v.nome;
  if (v.avatar !== undefined) campi.avatar = v.avatar;
  if (v.lingua !== undefined) campi.language = v.lingua;
  if (v.preferenze !== undefined) campi.preferences = JSON.stringify(v.preferenze);
  const r = await c.servizi.db.insertInto('profiles')
    .values({ user_id: c.utente.id, display_name: v.nome ?? nomeAlTavolo(c.utente.displayUsername, c.utente.name), ...campi, updated_at: sql`now()` })
    .onConflict((oc) => oc.column('user_id').doUpdateSet({ ...campi, updated_at: sql`now()` }))
    .returning(['display_name', 'avatar', 'language', 'preferences']).executeTakeFirstOrThrow();
  return json({ profilo: profiloPubblico(r) });
}

/** POST /api/io/consensi · i tre sì (al primo accesso con Google, Apple o il codice, o quando cambiano i testi). */
async function daiConsensi(c){
  await c.servizi.db.insertInto('consents').values(righeConsensi(c.utente.id))
    .onConflict((oc) => oc.columns(['user_id', 'kind', 'version']).doNothing()).execute();
  c.servizi.evento('consensi_dati', c.utente.id, { versioni: VERSIONI_TESTI });
  return json({ consensiMancanti: consensiMancanti(await consensiDi(c.servizi.db, c.utente.id)) });
}

/** GET /api/io/dati · tutti i miei dati in un file JSON (diritto di accesso e portabilità). Niente impronte delle
 * password, niente token, niente impronte degli IP: sono dati di sicurezza, non dati che servono a chi li chiede. */
async function esporta(c){
  const { db } = c.servizi, id = c.utente.id;
  const q = (s) => s.execute(db).then((r) => r.rows);
  const [utente, accessi, sessioni, profilo, consensi, ruoli, statistiche, partite, eventi, progressi, descoin, traguardi, diritti] = await Promise.all([
    q(sql`SELECT email, email_verified, name, username, display_username, created_at, updated_at FROM users WHERE id = ${id}`),
    q(sql`SELECT provider_id, created_at FROM auth_accounts WHERE user_id = ${id} ORDER BY created_at`),
    q(sql`SELECT created_at, expires_at, user_agent FROM sessions WHERE user_id = ${id} ORDER BY created_at`),
    q(sql`SELECT display_name, avatar, language, preferences, created_at, updated_at FROM profiles WHERE user_id = ${id}`),
    q(sql`SELECT kind, version, accepted_at, withdrawn_at FROM consents WHERE user_id = ${id} ORDER BY accepted_at`),
    q(sql`SELECT role_id, granted_at FROM user_roles WHERE user_id = ${id}`),
    q(sql`SELECT game_id, played, won, lost, drawn, points_total, last_played_at FROM user_game_stats WHERE user_id = ${id}`),
    q(sql`SELECT m.id, m.game_id, m.ended_at, p.seat, p.team, p.outcome, p.points FROM match_players p JOIN matches m ON m.id = p.match_id WHERE p.user_id = ${id} ORDER BY m.ended_at`),
    q(sql`SELECT kind, occurred_at FROM security_events WHERE user_id = ${id} ORDER BY occurred_at`),
    q(sql`SELECT xp, descoin, updated_at FROM user_progress WHERE user_id = ${id}`),
    q(sql`SELECT reason, detail, vs_computer, amount, currency, match_id, created_at FROM descoin_ledger WHERE user_id = ${id} ORDER BY id`),
    q(sql`SELECT achievement_id, match_id, achieved_at FROM user_achievements WHERE user_id = ${id} ORDER BY achieved_at`),
    q(sql`SELECT product_id, source, granted_at, expires_at FROM entitlements WHERE user_id = ${id} ORDER BY granted_at`),
  ]);
  const dati = { esportato: new Date().toISOString(), utente: utente[0], accessi, sessioni, profilo: profilo[0] || null, consensi, ruoli, statistiche, partite, eventiDiSicurezza: eventi,
    progressi: progressi[0] || null, descoin, traguardi, diritti };
  return json(dati, 200, { 'content-disposition': 'attachment; filename="desco-i-miei-dati.json"' });
}

/** DELETE /api/io · cancella l'account. Serve una sessione fresca (entrati da meno di 10 minuti: chi trova un telefono
 * sbloccato non può cancellare l'account senza rientrare) e la parola CANCELLA. Le partite restano senza il nome
 * (posto anonimo), tutto il resto se ne va (cascata nel database). */
async function cancella(c){
  if (!sessioneFresca(c.sessione)) throw errore('riverifica', { minuti: DURATE.frescaMinuti });
  const { db } = c.servizi, u = c.utente, segreto = c.config.auth.segreto;
  const chiavi = await Promise.all([
    chiaveConto('accesso', u.email, segreto), chiaveConto('codici', u.email, segreto),
    ...(u.username ? [chiaveConto('accesso', u.username, segreto)] : []),
  ]);
  // nel registro delle cancellazioni solo l'impronta con chiave dell'id: se si ripristina un backup, l'account si
  // cancella di nuovo (tools/db/ripristina.sh)
  const registro = await rigaRegistro(u.id, c.config.auth.chiaveCancellazioni);
  await db.transaction().execute(async (t) => {
    await togliCodici(t, u.id, u.email);
    await sql`DELETE FROM login_throttle WHERE key_hash = ANY(${chiavi})`.execute(t);
    await sql`DELETE FROM users WHERE id = ${u.id}`.execute(t);
    await sql`INSERT INTO deletion_log (user_hmac, key_id) VALUES (${registro.user_hmac}, ${registro.key_id}) ON CONFLICT DO NOTHING`.execute(t);
  });
  c.servizi.evento('account_cancellato', null);
  c.log.info('account-cancellato');
  // il cookie della sessione non vale più (la sessione è cancellata): lo si toglie anche dal browser
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8' });
  for (const nome of ['tavolata.session_token', '__Secure-tavolata.session_token', 'tavolata.session_data', '__Secure-tavolata.session_data']){
    h.append('set-cookie', `${nome}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${nome.startsWith('__Secure-') ? '; Secure' : ''}`);
  }
  return new Response(JSON.stringify({ cancellato: true }), { status: 200, headers: h });
}

export const ROTTE_IO = Object.freeze([
  { metodo: 'GET', percorso: '/api/io', permesso: 'io:leggi', limite: 'api', account: true, gestore: io },
  { metodo: 'PATCH', percorso: '/api/io/profilo', permesso: 'io:modifica', limite: 'api', account: true, corpo: schemaProfilo, gestore: modificaProfilo },
  { metodo: 'POST', percorso: '/api/io/consensi', permesso: 'io:modifica', limite: 'sensibile', account: true, corpo: schemaConsensi, gestore: daiConsensi },
  { metodo: 'GET', percorso: '/api/io/dati', permesso: 'io:leggi', limite: 'sensibile', account: true, gestore: esporta },
  { metodo: 'DELETE', percorso: '/api/io', permesso: 'io:cancella', limite: 'sensibile', account: true, corpo: schemaCancella, gestore: cancella },
]);
