// Passkey (WebAuthn) della console: opzioni e verifiche con @simplewebauthn/server, sfide a usa e getta nel database.
// Regole: verifica dell'utente obbligatoria (impronta, volto o PIN), origine e RP ID fissi (l'indirizzo pubblico del
// sito, config.auth.url), contatore delle firme, nessuna attestazione chiesta (non serve sapere la marca del dispositivo).
import { sql } from 'kysely';
import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import { casuale } from './sessione.js';

export const SFIDA_MS = 5 * 60_000;
const ALGORITMI = [-7, -257];             // ES256, RS256

/** RP ID e origine attesi: l'indirizzo pubblico del sito; in sviluppo quello della richiesta. */
export function parteFidata(c){
  const base = new URL(c.config.auth?.url || c.url.origin);
  return { rpID: base.hostname, origine: base.origin, nome: 'Desco · console' };
}

async function salvaSfida(db, { kind, challenge, adminId = null, sessioneId = null, adesso }){
  const id = casuale(24);
  await sql`DELETE FROM admin_challenges WHERE expires_at < ${new Date(adesso())}`.execute(db);
  await sql`INSERT INTO admin_challenges (id, kind, challenge, admin_id, session_id, expires_at)
            VALUES (${id}, ${kind}, ${challenge}, ${adminId}, ${sessioneId}, ${new Date(adesso() + SFIDA_MS)})`.execute(db);
  return id;
}

/** Prende (e cancella) una sfida valida del tipo giusto. null se non c'è, è scaduta o è già stata usata. */
export async function prendiSfida(db, id, kind, { sessioneId = null, adesso = () => Date.now() } = {}){
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{22,64}$/.test(id)) return null;
  const r = (await sql`DELETE FROM admin_challenges WHERE id = ${id} RETURNING kind, challenge, admin_id, session_id, expires_at`.execute(db)).rows[0];
  if (!r || r.kind !== kind || r.expires_at.getTime() <= adesso()) return null;
  if (sessioneId !== null && r.session_id !== sessioneId) return null;
  return r;
}

const daBase64url = (s) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (ch) => ch.charCodeAt(0));
};

export async function passkeyAttive(db, adminId){
  return (await sql`SELECT id, transports FROM admin_passkeys WHERE admin_id = ${adminId} AND revoked_at IS NULL`.execute(db)).rows;
}

/** Opzioni per creare una passkey nuova (attivazione o passkey in più). */
export async function opzioniRegistrazione(c, db, { kind, adminId, nome, sessioneId = null, adesso = () => Date.now() }){
  const { rpID, nome: rpName } = parteFidata(c);
  const esistenti = await passkeyAttive(db, adminId);
  const opzioni = await generateRegistrationOptions({
    rpName, rpID, userName: nome, userDisplayName: nome, userID: new TextEncoder().encode(adminId),
    attestationType: 'none', supportedAlgorithmIDs: ALGORITMI, timeout: SFIDA_MS,
    excludeCredentials: esistenti.map((p) => ({ id: p.id, transports: p.transports })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  });
  const id = await salvaSfida(db, { kind, challenge: opzioni.challenge, adminId, sessioneId, adesso });
  return { id, opzioni };
}

/** Verifica la risposta di creazione e salva la passkey. → id della passkey, oppure null se non è valida. */
export async function registraPasskey(c, db, { sfida, risposta, adminId, nome }){
  const { rpID, origine } = parteFidata(c);
  let v;
  try {
    v = await verifyRegistrationResponse({ response: risposta, expectedChallenge: sfida.challenge, expectedOrigin: origine, expectedRPID: rpID, requireUserVerification: true, supportedAlgorithmIDs: ALGORITMI });
  } catch (e){ c.log.avviso('passkey-registrazione-rifiutata', { motivo: String(e?.message).slice(0, 160) }); return null; }
  if (!v.verified || !v.registrationInfo) return null;
  const { credential, credentialDeviceType, credentialBackedUp } = v.registrationInfo;
  await sql`INSERT INTO admin_passkeys (id, admin_id, public_key, counter, transports, device_type, backed_up, name)
            VALUES (${credential.id}, ${adminId}, ${Buffer.from(credential.publicKey)}, ${credential.counter},
                    ${credential.transports || []}, ${credentialDeviceType}, ${credentialBackedUp}, ${nome})`.execute(db);
  return credential.id;
}

/** Opzioni per entrare o confermare: passkey «scopribili» (allowCredentials vuoto all'accesso, quelle attive alla conferma). */
export async function opzioniAccesso(c, db, { kind, adminId = null, sessioneId = null, adesso = () => Date.now() }){
  const { rpID } = parteFidata(c);
  const allow = adminId ? (await passkeyAttive(db, adminId)).map((p) => ({ id: p.id, transports: p.transports })) : [];
  const opzioni = await generateAuthenticationOptions({ rpID, allowCredentials: allow, userVerification: 'required', timeout: SFIDA_MS });
  const id = await salvaSfida(db, { kind, challenge: opzioni.challenge, adminId, sessioneId, adesso });
  return { id, opzioni };
}

/** Verifica una firma: → { adminId, passkeyId } oppure null. Aggiorna contatore e ultimo uso. */
export async function verificaAccesso(c, db, { sfida, risposta, adminId = null }){
  const { rpID, origine } = parteFidata(c);
  const credId = typeof risposta?.id === 'string' ? risposta.id : '';
  const p = (await sql`SELECT k.id, k.admin_id, k.public_key, k.counter, k.transports FROM admin_passkeys k JOIN admin_users u ON u.id = k.admin_id
                       WHERE k.id = ${credId} AND k.revoked_at IS NULL AND u.disabled_at IS NULL`.execute(db)).rows[0];
  if (!p || (adminId && p.admin_id !== adminId)) return null;
  let v;
  try {
    v = await verifyAuthenticationResponse({
      response: risposta, expectedChallenge: sfida.challenge, expectedOrigin: origine, expectedRPID: rpID, requireUserVerification: true,
      credential: { id: p.id, publicKey: new Uint8Array(p.public_key), counter: Number(p.counter), transports: p.transports },
    });
  } catch (e){ c.log.avviso('passkey-accesso-rifiutato', { motivo: String(e?.message).slice(0, 160) }); return null; }
  if (!v.verified) return null;
  await sql`UPDATE admin_passkeys SET counter = ${v.authenticationInfo.newCounter}, last_used_at = now() WHERE id = ${p.id}`.execute(db);
  return { adminId: p.admin_id, passkeyId: p.id };
}

export { daBase64url };
