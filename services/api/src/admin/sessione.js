// Sessione della console di amministrazione (docs/backoffice/01-analisi-e-piano.md §3.1). Separata dagli account dei
// giocatori: cookie suo, tabella sua, solo passkey.
//
// - Token casuale di 32 byte nel cookie «__Host-desco-admin» (HttpOnly, Secure, SameSite=Strict, Path=/): nel database
//   solo l'impronta SHA-256 (chi legge il database non può entrare).
// - Scade dopo INATTIVITA_MS senza richieste e comunque dopo DURATA_MS dall'accesso.
// - Legata all'impronta del browser (user agent): un cookie copiato su un altro browser non vale.
// - Per le operazioni irreversibili serve una conferma con la passkey negli ultimi CONFERMA_MS (confermata()).
// - Il registro (admin_audit) si scrive a fine richiesta; le righe ok/rifiutato/errore non si cambiano più.
import { sql } from 'kysely';
import { improntaIp } from '../ip.js';
import { errore } from '../http.js';

export const COOKIE = '__Host-desco-admin';
export const INATTIVITA_MS = 30 * 60_000;
export const DURATA_MS = 8 * 3600_000;
export const CONFERMA_MS = 5 * 60_000;
export const ADMIN_ID = 'amministratore';

const esa = (buf) => Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, '0')).join('');
export const sha256 = async (testo) => esa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo)));

/** n byte casuali in base64url (senza «=»). */
export function casuale(n = 32){
  const b = crypto.getRandomValues(new Uint8Array(n));
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Confronto a tempo costante di due testi (sulle loro impronte, che hanno sempre la stessa lunghezza). */
export async function uguali(a, b){
  const [x, y] = await Promise.all([sha256(String(a ?? '')), sha256(String(b ?? ''))]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

export function cookieDi(request){
  const h = request.headers.get('cookie') || '';
  for (const parte of h.split(';')){
    const [k, ...v] = parte.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return null;
}

export const cookieSessione = (token) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURATA_MS / 1000}`;
export const cookieVia = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/** Famiglia del dispositivo per l'elenco delle sessioni (mai il testo intero dello user agent). */
export function dispositivoDi(ua = ''){
  const s = String(ua);
  const sis = /Windows/.test(s) ? 'Windows' : /iPhone|iPad/.test(s) ? 'iOS' : /Android/.test(s) ? 'Android' : /Mac OS X/.test(s) ? 'macOS' : /Linux/.test(s) ? 'Linux' : 'altro';
  const br = /Edg\//.test(s) ? 'Edge' : /Firefox\//.test(s) ? 'Firefox' : /Chrome\//.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : 'altro';
  return `${br} su ${sis}`;
}

/**
 * Servizi della console per una richiesta: sessione, registro, conferma. c: contesto del router; db: Kysely.
 * adesso: per le prove.
 */
export function creaAdmin(c, db, { adesso = () => Date.now() } = {}){
  const registro = [];
  let letta;
  let ipHash;
  const ip = async () => (ipHash ??= await improntaIp(c.ip, c.config.auth.segreto));
  const ua = () => c.request.headers.get('user-agent') || '';

  const a = {
    /** { id, adminId, nome, sessioneId, confermataAlle, scade } oppure null. Aggiorna l'ultimo uso (al massimo ogni 60 s). */
    async sessione(){
      if (letta !== undefined) return letta;
      letta = null;
      const token = cookieDi(c.request);
      if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
      const r = (await sql`SELECT s.id, s.admin_id, s.ua_hash, s.last_seen_at, s.confirmed_at, s.expires_at, s.created_at, u.name
                           FROM admin_sessions s JOIN admin_users u ON u.id = s.admin_id
                           WHERE s.token_hash = ${await sha256(token)} AND s.revoked_at IS NULL AND u.disabled_at IS NULL`.execute(db)).rows[0];
      if (!r) return null;
      const ora = adesso();
      if (r.expires_at.getTime() <= ora || r.last_seen_at.getTime() + INATTIVITA_MS <= ora) return null;
      if (r.ua_hash !== await sha256(ua())){ a.audit('sessione.browser-diverso', { tipo: 'sessione', id: r.id }, 'rifiutato'); return null; }
      if (ora - r.last_seen_at.getTime() > 60_000) await sql`UPDATE admin_sessions SET last_seen_at = ${new Date(ora)} WHERE id = ${r.id}`.execute(db);
      letta = { adminId: r.admin_id, nome: r.name, sessioneId: r.id, confermataAlle: r.confirmed_at.getTime(), scade: Math.min(r.expires_at.getTime(), ora + INATTIVITA_MS) };
      return letta;
    },

    /** Apre una sessione nuova dopo una passkey verificata. → { token, id } */
    async apri(adminId, passkeyId){
      const token = casuale(32), id = casuale(16), ora = adesso();
      await sql`INSERT INTO admin_sessions (id, token_hash, admin_id, passkey_id, ua_hash, ip_hash, device, created_at, last_seen_at, confirmed_at, expires_at)
                VALUES (${id}, ${await sha256(token)}, ${adminId}, ${passkeyId}, ${await sha256(ua())}, ${await ip()}, ${dispositivoDi(ua())},
                        ${new Date(ora)}, ${new Date(ora)}, ${new Date(ora)}, ${new Date(ora + DURATA_MS)})`.execute(db);
      letta = { adminId, sessioneId: id, confermataAlle: ora, scade: ora + INATTIVITA_MS };
      return { token, id };
    },

    async chiudi(id){ await sql`UPDATE admin_sessions SET revoked_at = now() WHERE id = ${id} AND revoked_at IS NULL`.execute(db); },

    async segnaConferma(id){ await sql`UPDATE admin_sessions SET confirmed_at = ${new Date(adesso())} WHERE id = ${id}`.execute(db); },

    /** Lancia «riverifica» se l'ultima conferma con la passkey è più vecchia di CONFERMA_MS. */
    richiediConferma(s){
      if (!s || adesso() - s.confermataAlle > CONFERMA_MS) throw errore('riverifica');
    },

    /** Una riga del registro, scritta a fine richiesta (scriviRegistro). */
    audit(azione, oggetto = {}, esito = 'ok', dettaglio = {}){
      registro.push({ azione, tipo: oggetto.tipo ?? null, id: oggetto.id == null ? null : String(oggetto.id).slice(0, 200), esito, dettaglio });
    },

    async scriviRegistro(){
      if (!registro.length) return;
      const h = await ip();
      const s = letta;
      for (const r of registro.splice(0)){
        await sql`INSERT INTO admin_audit (admin_id, session_id, action, target_type, target_id, outcome, ip_hash, detail)
                  SELECT u.id, ${s?.sessioneId ?? null}, ${r.azione}, ${r.tipo}, ${r.id}, ${r.esito}, ${h}, ${JSON.stringify(r.dettaglio || {})}::jsonb
                  FROM (SELECT ${s?.adminId ?? null}::text AS id) x LEFT JOIN admin_users u ON u.id = x.id`.execute(db)
          .catch((e) => c.log.errore('registro-admin-non-scritto', { azione: r.azione, messaggio: String(e?.message).slice(0, 200) }));
      }
    },

    ip,
  };
  return a;
}

/**
 * Tentativi sbagliati per rete (login_throttle, chiave = impronta di scopo + rete): dopo `max` errori in un'ora la rete
 * aspetta un'ora. → { bloccato(), sbagliato(), riuscito() }
 */
export function tentativi(db, scopo, ipHash, { max = 5, adesso = () => Date.now() } = {}){
  const chiave = sha256(`backoffice:${scopo}:${ipHash}`);
  return {
    async bloccato(){
      const r = (await sql`SELECT locked_until FROM login_throttle WHERE key_hash = ${await chiave}`.execute(db)).rows[0];
      return !!(r?.locked_until && r.locked_until.getTime() > adesso());
    },
    async sbagliato(){
      const ora = new Date(adesso()), ora1 = new Date(adesso() - 3600_000), blocco = new Date(adesso() + 3600_000);
      await sql`INSERT INTO login_throttle (key_hash, failures, window_started_at) VALUES (${await chiave}, 1, ${ora})
                ON CONFLICT (key_hash) DO UPDATE SET
                  failures = CASE WHEN login_throttle.window_started_at < ${ora1} THEN 1 ELSE login_throttle.failures + 1 END,
                  window_started_at = CASE WHEN login_throttle.window_started_at < ${ora1} THEN ${ora} ELSE login_throttle.window_started_at END,
                  locked_until = CASE WHEN login_throttle.window_started_at >= ${ora1} AND login_throttle.failures + 1 >= ${max} THEN ${blocco} ELSE login_throttle.locked_until END`.execute(db);
    },
    async riuscito(){ await sql`DELETE FROM login_throttle WHERE key_hash = ${await chiave}`.execute(db); },
  };
}
