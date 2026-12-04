// Prove degli account con email, nome utente, password e codici via email, su Postgres vero (npm run test:db):
// registrazione con consensi e Turnstile, conferma dell'email con il codice, accesso, blocco dopo troppe password
// sbagliate, password compromesse, entrare con il codice, nuova password, profilo, esportazione, cancellazione.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, ultimoCodice, consensi, GETTONE_PROVA, PASSWORD_COMPROMESSA, CHIAVE_CANCELLAZIONI } from './aiuto-api.mjs';
import { rigaRegistro } from '../../services/api/src/registro-cancellazioni.js';
import { postaInviata } from '../../services/api/src/email.js';

let t, esterni, prova, env;
test.before(async () => {
  t = await databaseDiProva();
  esterni = servizioEsterni();
  prova = apiDiProva(esterni);
  env = envProva(t.urlApp);
});
test.after(async () => { prova?.ripristina(); await t?.chiudi(); });

const righe = async (q) => (await q.execute(t.dbApp)).rows;
const nuovo = () => new Browser(prova.api, env);

async function registra(b, { email, username, password = 'una frase lunga e mia' }){
  return b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email, password, username, name: 'Anna Maria Rossi', consensi, turnstile: GETTONE_PROVA } });
}

test('registrazione: consensi e Turnstile obbligatori; utente, profilo e tre consensi; email da confermare con il codice', async () => {
  const b = nuovo();
  const senzaConsensi = await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'una frase lunga e mia', username: 'anna', turnstile: GETTONE_PROVA } });
  assert.equal(senzaConsensi.status, 400);
  assert.equal(senzaConsensi.corpo.errore, 'dati-non-validi');
  const senzaTurnstile = await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'una frase lunga e mia', username: 'anna', consensi, turnstile: 'gettone-falso' } });
  assert.equal(senzaTurnstile.status, 403);
  assert.equal(senzaTurnstile.corpo.errore, 'verifica-umana');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users`))[0].n, 0);

  const r = await registra(b, { email: 'Anna@Esempio.it', username: 'Anna.R' });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.equal(r.corpo.token, null, 'niente sessione prima di confermare l\'email');
  const [u] = await righe(sql`SELECT id, email, name, username, display_username, email_verified, image FROM users`);
  assert.deepEqual({ ...u, id: undefined }, { id: undefined, email: 'anna@esempio.it', name: 'Anna', username: 'anna.r', display_username: 'Anna.R', email_verified: false, image: null });
  assert.deepEqual((await righe(sql`SELECT display_name FROM profiles WHERE user_id = ${u.id}`))[0], { display_name: 'Anna.R' });
  assert.deepEqual((await righe(sql`SELECT kind FROM consents WHERE user_id = ${u.id} ORDER BY kind`)).map((x) => x.kind), ['eta_minima', 'privacy', 'termini']);
  const [acc] = await righe(sql`SELECT provider_id, password FROM auth_accounts WHERE user_id = ${u.id}`);
  assert.equal(acc.provider_id, 'credential');
  assert.match(acc.password, /^scrypt\$16384\$8\$5\$/);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM sessions`))[0].n, 0);

  // senza conferma non si entra
  const prima = await b.json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username: 'anna.r', password: 'una frase lunga e mia' } });
  assert.equal(prima.status, 403);
  const codice = ultimoCodice('anna@esempio.it');
  assert.match(codice, /^\d{6}$/);
  const [v] = await righe(sql`SELECT value FROM verifications WHERE identifier = 'email-verification-otp-anna@esempio.it'`);
  assert.ok(v && !v.value.includes(codice), 'il codice nel database non è in chiaro');
  const conf = await b.json('/api/auth/email-otp/verify-email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', otp: codice } });
  assert.equal(conf.status, 200, JSON.stringify(conf.corpo));
  assert.equal((await righe(sql`SELECT email_verified FROM users`))[0].email_verified, true);
  const io = await b.json('/api/io');
  assert.equal(io.status, 200, JSON.stringify(io.corpo));
  assert.equal(io.corpo.utente.email, 'anna@esempio.it');
  assert.deepEqual(io.corpo.consensiMancanti, []);
  assert.deepEqual(io.corpo.accessi, ['password']);
});

test('registrazione: email già usata → stessa risposta di una nuova (non si scopre chi è iscritto); password compromessa rifiutata', async () => {
  const b = nuovo();
  const doppia = await registra(b, { email: 'anna@esempio.it', username: 'altra_anna' });
  assert.equal(doppia.status, 200);
  assert.equal(doppia.corpo.token, null);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users WHERE username = 'altra_anna'`))[0].n, 0);
  const comp = await registra(b, { email: 'bruno@esempio.it', username: 'bruno', password: PASSWORD_COMPROMESSA });
  assert.equal(comp.status, 400);
  assert.match(comp.corpo.messaggio, /violazioni/);
  assert.ok(esterni.chiamate.some((x) => /^api\.pwnedpasswords\.com\/range\/[0-9A-F]{5}$/.test(x)), 'esce solo l\'inizio dello SHA-1');
  // almeno 15 caratteri, nessuna regola di composizione: 14 no, 15 tutte minuscole con gli spazi sì
  const corta = await registra(b, { email: 'bruno@esempio.it', username: 'bruno', password: 'tre parole qui' });
  assert.equal(corta.status, 400);
  assert.equal(corta.corpo.code, 'PASSWORD_TOO_SHORT');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users WHERE username = 'bruno'`))[0].n, 0);
  const giusta = await registra(b, { email: 'bruno@esempio.it', username: 'bruno', password: 'tre parole qua!' });
  assert.equal(giusta.status, 200, JSON.stringify(giusta.corpo));
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users WHERE username = 'bruno'`))[0].n, 1);
});

test('accesso: nome utente o email; dopo 10 password sbagliate in 15 minuti l\'account si blocca per 15 minuti', async () => {
  const b = nuovo();
  const ok = await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'una frase lunga e mia' } });
  assert.equal(ok.status, 200, JSON.stringify(ok.corpo));
  assert.equal((await b.json('/api/io')).status, 200);
  // le prove di blocco da IP diversi (il limite per IP è un'altra difesa)
  let ultimo;
  for (let i = 0; i < 10; i++){
    const x = nuovo();
    ultimo = await x.json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username: 'anna.r', password: `sbagliata-${i}-lunga` } });
  }
  assert.equal(ultimo.status, 401);
  const bloccata = await nuovo().json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username: 'anna.r', password: 'una frase lunga e mia' } });
  assert.equal(bloccata.status, 429);
  assert.equal(bloccata.corpo.errore, 'bloccato');
  const ev = await righe(sql`SELECT kind, ip_hash FROM security_events WHERE kind IN ('blocco_account', 'accesso_bloccato') ORDER BY id`);
  assert.deepEqual(ev.map((e) => e.kind), ['blocco_account', 'accesso_bloccato']);
  assert.match(ev[0].ip_hash, /^[0-9a-f]{32}$/);
  const chiavi = await righe(sql`SELECT key_hash FROM login_throttle`);
  assert.ok(chiavi.every((k) => /^[0-9a-f]{64}$/.test(k.key_hash)), 'nel database solo impronte, mai l\'email o il nome');
  await t.admin(`UPDATE login_throttle SET locked_until = now() - interval '1 second'`);
});

test('codice via email: entrare senza password (anche un account nuovo, senza consensi finché non li dà), al più 5 codici all\'ora', async () => {
  const b = nuovo();
  const chiedi = (email) => b.json('/api/auth/email-otp/send-verification-otp', { metodo: 'POST', corpo: { email, type: 'sign-in', turnstile: GETTONE_PROVA } });
  assert.equal((await b.json('/api/auth/email-otp/send-verification-otp', { metodo: 'POST', corpo: { email: 'carla@esempio.it', type: 'sign-in' } })).status, 403, 'senza Turnstile');
  assert.equal((await chiedi('carla@esempio.it')).status, 200);
  const sbagliato = await b.json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'carla@esempio.it', otp: '000000' } });
  assert.notEqual(sbagliato.status, 200);
  const r = await b.json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'carla@esempio.it', otp: ultimoCodice('carla@esempio.it') } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  const io = await b.json('/api/io');
  assert.deepEqual(io.corpo.consensiMancanti, ['privacy', 'termini', 'eta_minima']);
  assert.equal(io.corpo.profilo.nome, 'Giocatore');
  const vietato = await b.json('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: 'Carla' } });
  assert.equal(vietato.status, 403);
  assert.equal(vietato.corpo.errore, 'consensi-mancanti');
  assert.equal((await b.json('/api/io/consensi', { metodo: 'POST', corpo: { privacy: true, termini: true } })).status, 400);
  assert.deepEqual((await b.json('/api/io/consensi', { metodo: 'POST', corpo: consensi })).corpo.consensiMancanti, []);
  const p = await b.json('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: 'Carla', avatar: 'pedina-blu', preferenze: { suoni: false } } });
  assert.equal(p.status, 200, JSON.stringify(p.corpo));
  assert.deepEqual(p.corpo.profilo, { nome: 'Carla', avatar: 'pedina-blu', lingua: 'it', preferenze: { suoni: false } });
  assert.equal((await b.json('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: '<script>' } })).status, 400);
  // limite per email: 5 all'ora (da browser diversi)
  let n = 0;
  for (let i = 0; i < 6; i++){ const x = nuovo(); const s = await x.json('/api/auth/email-otp/send-verification-otp', { metodo: 'POST', corpo: { email: 'dario@esempio.it', type: 'sign-in', turnstile: GETTONE_PROVA } }); if (s.status === 200) n++; else assert.equal(s.status, 429); }
  assert.equal(n, 5, 'al più 5 codici all\'ora per la stessa email');
});

test('blocco: vale anche per un nome che non esiste (la risposta non dice chi è iscritto)', async () => {
  for (let i = 0; i < 10; i++) assert.equal((await nuovo().json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username: 'nessuno_qui', password: `sbagliata-${i}-lunga` } })).status, 401);
  assert.equal((await nuovo().json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username: 'nessuno_qui', password: 'qualunque-lunga' } })).status, 429);
});

test('nuova password con il codice su un account confermato: TUTTE le sessioni si chiudono (chi l\'ha persa riprende il controllo); la password compromessa non si può scegliere', async () => {
  assert.equal((await righe(sql`SELECT email_verified FROM users WHERE email = 'anna@esempio.it'`))[0].email_verified, true);
  // due sessioni aperte altrove (per esempio da chi si è fatto dare un codice): con la password e con il codice
  const aperta = nuovo();
  assert.equal((await aperta.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'una frase lunga e mia' } })).status, 200);
  const aperta2 = nuovo();
  assert.equal((await aperta2.json('/api/auth/email-otp/send-verification-otp', { metodo: 'POST', corpo: { email: 'anna@esempio.it', type: 'sign-in', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await aperta2.json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'anna@esempio.it', otp: ultimoCodice('anna@esempio.it') } })).status, 200);
  assert.equal((await aperta2.json('/api/io')).status, 200);
  const sessioni = async () => (await righe(sql`SELECT count(*)::int AS n FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email = 'anna@esempio.it'`))[0].n;
  assert.ok(await sessioni() >= 2);
  const b = nuovo();
  assert.equal((await b.json('/api/auth/email-otp/request-password-reset', { metodo: 'POST', corpo: { email: 'anna@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  const codice = ultimoCodice('anna@esempio.it');
  const comp = await b.json('/api/auth/email-otp/reset-password', { metodo: 'POST', corpo: { email: 'anna@esempio.it', otp: codice, password: PASSWORD_COMPROMESSA } });
  assert.equal(comp.status, 400);
  const r = await b.json('/api/auth/email-otp/reset-password', { metodo: 'POST', corpo: { email: 'anna@esempio.it', otp: codice, password: 'un altra frase lunga' } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.equal((await aperta.json('/api/io')).status, 401, 'la sessione aperta con la password non vale più');
  assert.equal((await aperta2.json('/api/io')).status, 401, 'nemmeno quella aperta con il codice');
  assert.equal(await sessioni(), 0, 'nessuna sessione rimasta nel database');
  assert.equal((await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'un altra frase lunga' } })).status, 200);
  // per un'email che non esiste: stessa risposta, nessuna email
  const prima = postaInviata.length;
  assert.equal((await nuovo().json('/api/auth/email-otp/request-password-reset', { metodo: 'POST', corpo: { email: 'nessuno@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal(postaInviata.length, prima);
});

test('cambio password da entrati, sessioni, rotte di Better Auth fuori elenco chiuse, limite per utente', async () => {
  const b = nuovo();
  assert.equal((await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'un altra frase lunga' } })).status, 200);
  assert.equal((await nuovo().json('/api/auth/change-password', { metodo: 'POST', corpo: { currentPassword: 'x', newPassword: 'y' } })).status, 401);
  const comp = await b.json('/api/auth/change-password', { metodo: 'POST', corpo: { currentPassword: 'un altra frase lunga', newPassword: PASSWORD_COMPROMESSA } });
  assert.equal(comp.status, 400);
  const ok = await b.json('/api/auth/change-password', { metodo: 'POST', corpo: { currentPassword: 'un altra frase lunga', newPassword: 'la terza frase lunga' } });
  assert.equal(ok.status, 200, JSON.stringify(ok.corpo));
  assert.ok((await b.json('/api/auth/list-sessions')).corpo.length >= 1);
  for (const p of ['/api/auth/delete-user', '/api/auth/update-user', '/api/auth/admin/list-users', '/api/auth/sign-in/anonymous', '/api/auth/request-password-reset'])
    assert.equal((await b.chiedi(p, { metodo: 'POST', corpo: {} })).status, 404, p);
  const fuori = await b.chiedi('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: 'X' }, origine: 'https://altro.example' });
  assert.equal(fuori.status, 403, 'Origin di un altro sito');
  // stesso utente da tre reti diverse: il limite «sensibile» (10 al minuto) vale anche per l'utente
  let stati = [];
  for (let i = 0; i < 12; i++){ b.ip = `203.0.113.${i}`; stati.push((await b.chiedi('/api/io/dati')).status); }
  // 10 al minuto per l'utente: due li hanno già usati i cambi di password qui sopra
  assert.deepEqual(stati, [...Array(8).fill(200), 429, 429, 429, 429]);
});

test('esportazione dei dati: tutto ciò che c\'è, niente impronte né token', async () => {
  prova.avanti();                        // un minuto dopo: i limiti della prova di prima non contano più
  const b = nuovo();
  await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'la terza frase lunga' } });
  const r = await b.chiedi('/api/io/dati');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /attachment/);
  const d = await r.json();
  assert.equal(d.utente.email, 'anna@esempio.it');
  assert.deepEqual(d.accessi.map((a) => a.provider_id), ['credential']);
  assert.equal(d.consensi.length, 3);
  const testo = JSON.stringify(d);
  assert.ok(!/scrypt\$|password"|token|ip_hash/.test(testo), 'niente impronte delle password, token o impronte degli IP');
});

test('cancellazione: serve la parola CANCELLA e una sessione fresca; poi niente più dati, partite anonime', async () => {
  const b = nuovo();
  await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'la terza frase lunga' } });
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = 'anna@esempio.it'`);
  await t.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES ($1, 'briscola', 2, 40, now() - interval '5 minutes', now())`, ['a'.repeat(32)]);
  await t.admin(`INSERT INTO match_players (match_id, seat, kind, user_id, bot_level) VALUES ($1, 0, 'utente', $2, NULL), ($1, 1, 'computer', NULL, 'facile')`, ['a'.repeat(32), id]);
  assert.equal((await b.json('/api/io', { metodo: 'DELETE', corpo: { conferma: 'si' } })).status, 400);
  await t.admin(`UPDATE sessions SET created_at = now() - interval '11 minutes' WHERE user_id = $1`, [id]);
  const vecchia = await b.json('/api/io', { metodo: 'DELETE', corpo: { conferma: 'CANCELLA' } });
  assert.equal(vecchia.status, 403);
  assert.equal(vecchia.corpo.errore, 'riverifica');
  await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: 'la terza frase lunga' } });
  const r = await b.chiedi('/api/io', { metodo: 'DELETE', corpo: { conferma: 'CANCELLA' } });
  assert.equal(r.status, 200);
  assert.ok(r.headers.getSetCookie().some((c) => /session_token=;.*Max-Age=0/i.test(c)));
  for (const tab of ['users', 'sessions', 'auth_accounts', 'profiles', 'consents'])
    assert.equal((await righe(sql`SELECT count(*)::int AS n FROM ${sql.table(tab)} WHERE ${sql.ref(tab === 'users' ? 'id' : 'user_id')} = ${id}`))[0].n, 0, tab);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM verifications WHERE identifier LIKE '%anna@esempio.it'`))[0].n, 0);
  assert.deepEqual(await righe(sql`SELECT seat, kind, user_id FROM match_players ORDER BY seat`), [{ seat: 0, kind: 'utente', user_id: null }, { seat: 1, kind: 'computer', user_id: null }]);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM security_events WHERE kind = 'account_cancellato' AND user_id IS NULL`))[0].n, 1);
  // nel registro delle cancellazioni solo l'impronta con chiave dell'id, il contrassegno della chiave e la data
  assert.deepEqual((await t.admin('SELECT user_hmac, key_id FROM deletion_log')).rows, [await rigaRegistro(id, CHIAVE_CANCELLAZIONI)]);   // l'app non lo legge
  assert.equal((await b.json('/api/io')).status, 401);
});

test('registro del server: nessuna email, nessun codice, nessuna password in tutte le prove qui sopra', () => {
  const testo = JSON.stringify(prova.registro);
  assert.ok(prova.registro.length > 0);
  assert.ok(!/@esempio\.it/.test(testo), 'email nel registro');
  assert.ok(!/frase lunga/.test(testo), 'password nel registro');
  for (const m of postaInviata) { const codice = m.testo.match(/\b\d{6}\b/)?.[0]; if (codice) assert.ok(!testo.includes(`"${codice}"`) && !testo.includes(` ${codice} `), 'codice nel registro'); }
});
