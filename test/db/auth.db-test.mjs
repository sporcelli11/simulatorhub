// Prove dell'accesso come nelle piattaforme comuni (G27), su Postgres vero (npm run test:db): «Registrati» con un
// modulo solo (nome, cognome, data di nascita, email, nazionalità, città, password, consensi) e si è dentro subito;
// conferma dell'email con il link; «Accedi» con email e password, credenziali sbagliate e blocco; «Password
// dimenticata?» con il link; profilo (dati personali, email con le novità, nome al tavolo), cambio della password e
// dell'email, uscita, esportazione, cancellazione con la password.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, consensi, datiRegistrazione, ultimoLink, ultimaEmail, GETTONE_PROVA, PASSWORD_COMPROMESSA, CHIAVE_CANCELLAZIONI } from './aiuto-api.mjs';
import { rigaRegistro } from '../../services/api/src/registro-cancellazioni.js';
import { postaInviata } from '../../services/api/src/email.js';
import { oggiRoma, ETA_MINIMA } from '../../packages/giocatore/src/anagrafica.js';

let t, esterni, prova, env;
test.before(async () => {
  t = await databaseDiProva();
  esterni = servizioEsterni();
  prova = apiDiProva(esterni);
  env = envProva(t.urlApp);
});
test.after(async () => { prova?.ripristina(); await t?.chiudi(); });

const righe = async (q) => (await q.execute(t.dbApp)).rows;
const nuovo = () => { prova.avanti(); return new Browser(prova.api, env); };
const registra = (b, extra) => b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: datiRegistrazione(extra) });
const entra = (b, email, password) => b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email, password } });
const campiSbagliati = (r) => (r.corpo?.campi || []).map((c) => c.campo).sort();

test('Registrati: ogni campo controllato dal server, con le parole del modulo', async () => {
  const b = nuovo();
  const vuoto = await registra(b, { nome: '', cognome: '  ', nascita: '', sesso: '', nazionalita: '', citta: '' });
  assert.equal(vuoto.status, 400);
  assert.deepEqual(campiSbagliati(vuoto), ['citta', 'cognome', 'nascita', 'nazionalita', 'nome', 'sesso']);
  assert.match(vuoto.corpo.campi.find((c) => c.campo === 'cognome').messaggio, /Scrivi il cognome/);
  // meno di 14 anni (oggi, a Roma): niente account, si gioca da ospite
  const [a, m, g] = oggiRoma().split('-');
  const piccolo = await registra(nuovo(), { nascita: `${Number(a) - ETA_MINIMA + 1}-${m}-${g}` });
  assert.equal(piccolo.status, 400);
  assert.match(piccolo.corpo.messaggio, /almeno 14 anni/);
  // (un browser nuovo ogni tanto: 10 richieste al minuto per indirizzo sulle rotte sensibili)
  assert.equal((await registra(nuovo(), { nascita: `${Number(a) - ETA_MINIMA}-${m}-${g}`, email: 'compie14@esempio.it', turnstile: 'gettone-falso' })).status, 403, 'il giorno dei 14 anni va bene (si ferma a Turnstile)');
  assert.deepEqual(campiSbagliati(await registra(nuovo(), { nascita: '2001-02-30' })), ['nascita'], 'il 30 febbraio non esiste');
  assert.deepEqual(campiSbagliati(await registra(nuovo(), { nazionalita: 'XX' })), ['nazionalita']);
  assert.deepEqual(campiSbagliati(await registra(nuovo(), { sesso: 'altro' })), ['sesso'], 'solo le tre risposte del modulo');
  assert.deepEqual(campiSbagliati(await registra(nuovo(), { email: 'anna@' })), ['email']);
  assert.deepEqual(campiSbagliati(await registra(nuovo(), { nome: '<b>Anna</b>' })), ['nome']);
  assert.equal((await registra(nuovo(), { password: 'corta' })).corpo.campi[0].campo, 'password');
  const comp = await registra(nuovo(), { password: PASSWORD_COMPROMESSA });
  assert.equal(comp.status, 400);
  assert.match(comp.corpo.messaggio, /rubate/);
  const senzaConsensi = await registra(nuovo(), { consensi: { privacy: true } });
  assert.equal(senzaConsensi.status, 400);
  const senzaTurnstile = await registra(nuovo(), { turnstile: 'gettone-falso' });
  assert.equal(senzaTurnstile.status, 403);
  assert.equal(senzaTurnstile.corpo.errore, 'verifica-umana');
  const altri = await registra(nuovo(), { username: 'anna' });
  assert.equal(altri.status, 400, 'campi che il modulo non ha: no');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users`))[0].n, 0);
});

test('Registrati: un modulo solo, poi si è già dentro; i dati personali sono salvati; il link per confermare l’email parte', async () => {
  const b = nuovo();
  const r = await registra(b, { email: '  Anna@Esempio.it ', nome: '  Anna   Maria ', cognome: 'D’Angelo', citta: 'Reggio nell’Emilia', consensi: { ...consensi, marketing: true } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.ok(r.corpo.token, 'sessione aperta subito');
  const [u] = await righe(sql`SELECT id, email, name, last_name, to_char(birth_date, 'YYYY-MM-DD') AS nascita, nationality, city, email_verified, username FROM users`);
  assert.deepEqual({ ...u, id: undefined }, { id: undefined, email: 'anna@esempio.it', name: 'Anna Maria', last_name: 'D’Angelo', nascita: '1990-05-12', nationality: 'IT', city: 'Reggio nell’Emilia', email_verified: false, username: null });
  assert.deepEqual((await righe(sql`SELECT display_name FROM profiles WHERE user_id = ${u.id}`))[0], { display_name: 'Anna Maria' });
  assert.deepEqual((await righe(sql`SELECT kind, version FROM consents WHERE user_id = ${u.id} ORDER BY kind`)), [
    { kind: 'marketing', version: '2026-12-v1' }, { kind: 'privacy', version: '2026-12-19' }, { kind: 'termini', version: '2026-12-23.2' }]);
  const [acc] = await righe(sql`SELECT provider_id, password FROM auth_accounts WHERE user_id = ${u.id}`);
  assert.equal(acc.provider_id, 'credential');
  assert.match(acc.password, /^scrypt\$16384\$8\$5\$/);
  const io = await b.json('/api/io');
  assert.equal(io.status, 200);
  assert.deepEqual(io.corpo.utente, { id: u.id, email: 'anna@esempio.it', emailVerificata: false, nome: 'Anna Maria', cognome: 'D’Angelo', nascita: '1990-05-12', sesso: 'femmina', nazionalita: 'IT', citta: 'Reggio nell’Emilia', creato: io.corpo.utente.creato });
  assert.deepEqual(io.corpo.consensiMancanti, []);
  assert.deepEqual(io.corpo.datiMancanti, []);
  assert.equal(io.corpo.novita, true);
  // l'email: un link alla pagina di Desco, niente codici
  const posta = ultimaEmail('anna@esempio.it', 'conferma-email');
  assert.ok(posta);
  assert.match(posta.testo, /^Ciao Anna,/);
  assert.match(posta.testo, /http:\/\/localhost:8787\/#\/conferma-email\/[A-Za-z0-9._-]+/);
  assert.ok(!/\b\d{6}\b/.test(posta.testo.replace(/conferma-email\/\S+/, '')), 'nessun codice di 6 cifre');
  // la stessa email non fa un secondo account
  const doppio = await registra(nuovo(), { email: 'anna@esempio.it' });
  assert.equal(doppio.status, 422);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users`))[0].n, 1);
});

test('conferma dell’email con il link: una volta basta; un link falso no; «Manda di nuovo» solo a chi non ha confermato', async () => {
  const b = nuovo();
  assert.equal((await entra(b, 'anna@esempio.it', 'una frase lunga e mia')).status, 200, 'si entra anche prima di confermare');
  const prima = postaInviata.length;
  const rimanda = await b.json('/api/auth/send-verification-email', { metodo: 'POST', corpo: { email: 'altro@esempio.it' } });
  assert.equal(rimanda.status, 200, JSON.stringify(rimanda.corpo));
  assert.equal(postaInviata.length, prima + 1);
  assert.equal(postaInviata.at(-1).a, 'anna@esempio.it', 'il link va all’indirizzo dell’account, non a uno scritto nella richiesta');
  assert.equal((await nuovo().json('/api/auth/send-verification-email', { metodo: 'POST', corpo: { email: 'anna@esempio.it' } })).status, 401, 'solo da entrati');
  assert.equal((await nuovo().json('/api/auth/verify-email?token=non.un.gettone')).status, 401);
  const altroTelefono = nuovo();                                 // il link si apre spesso su un altro dispositivo
  const c = await altroTelefono.json(`/api/auth/verify-email?token=${ultimoLink('anna@esempio.it')}`);
  assert.equal(c.status, 200, JSON.stringify(c.corpo));
  assert.equal((await righe(sql`SELECT email_verified FROM users`))[0].email_verified, true);
  assert.equal((await altroTelefono.json('/api/io')).status, 200, 'chi tocca il link è dentro');
  assert.equal((await b.json('/api/io')).corpo.utente.emailVerificata, true);
  assert.equal((await b.json('/api/auth/send-verification-email', { metodo: 'POST', corpo: {} })).status, 400, 'già confermata');
});

test('Accedi: credenziali sbagliate con un messaggio solo, email scritta male, blocco dopo 10 errori', async () => {
  assert.equal((await entra(nuovo(), 'anna@esempio.it', 'una frase sbagliata')).status, 401);
  assert.equal((await entra(nuovo(), 'nessuno@esempio.it', 'una frase lunga e mia')).status, 401, 'stessa risposta se l’account non c’è');
  const male = await entra(nuovo(), 'anna@', 'x');
  assert.equal(male.status, 400);
  assert.deepEqual(campiSbagliati(male), ['email']);
  assert.equal((await nuovo().json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username: 'anna', password: 'x' } })).status, 404, 'niente più nome utente');
  const b = nuovo();
  const stati = [];
  for (let i = 0; i < 11; i++){ b.ip = `203.0.113.${100 + i}`; stati.push((await entra(b, 'bloccata@esempio.it', `sbagliata ${i}`)).status); prova.avanti(7_000); }
  assert.deepEqual(stati, [...Array(10).fill(401), 429]);
  const ok = nuovo();
  assert.equal((await entra(ok, 'Anna@Esempio.it', 'una frase lunga e mia')).status, 200, 'l’email si scrive come si vuole');
  assert.equal((await ok.json('/api/io')).status, 200);
});

test('Password dimenticata?: il link vale una volta, chiude tutte le sessioni; per un’email che non c’è stessa risposta', async () => {
  const aperta = nuovo();
  assert.equal((await entra(aperta, 'anna@esempio.it', 'una frase lunga e mia')).status, 200);
  const b = nuovo();
  assert.equal((await b.json('/api/auth/request-password-reset', { metodo: 'POST', corpo: { email: 'anna@esempio.it' } })).status, 403, 'serve Turnstile');
  assert.equal((await b.json('/api/auth/request-password-reset', { metodo: 'POST', corpo: { email: 'anna@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  const posta = ultimaEmail('anna@esempio.it', 'nuova-password');
  assert.match(posta.testo, /#\/nuova-password\/[A-Za-z0-9_-]+/);
  assert.match(posta.testo, /vale un’ora/);
  const gettone = ultimoLink('anna@esempio.it', 'nuova-password');
  assert.equal((await b.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: 'sbagliato1234', newPassword: 'una password nuova' } })).status, 400);
  assert.equal((await b.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: gettone, newPassword: PASSWORD_COMPROMESSA } })).status, 400);
  assert.equal((await b.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: gettone, newPassword: 'corta' } })).status, 400);
  const r = await b.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: gettone, newPassword: 'una password nuova' } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.equal((await aperta.json('/api/io')).status, 401, 'la sessione di prima non vale più');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM sessions`))[0].n, 0);
  assert.equal((await b.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: gettone, newPassword: 'un altra password' } })).status, 400, 'una volta sola');
  assert.equal((await entra(nuovo(), 'anna@esempio.it', 'una frase lunga e mia')).status, 401, 'la vecchia no');
  assert.equal((await entra(nuovo(), 'anna@esempio.it', 'una password nuova')).status, 200, 'la nuova sì');
  const prima = postaInviata.length;
  assert.equal((await nuovo().json('/api/auth/request-password-reset', { metodo: 'POST', corpo: { email: 'nessuno@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal(postaInviata.length, prima, 'nessuna email');
});

test('profilo: dati personali con le regole della registrazione, email con le novità, nome al tavolo', async () => {
  const b = nuovo();
  await entra(b, 'anna@esempio.it', 'una password nuova');
  const dati = { nome: 'Anna', cognome: 'Rossi Bianchi', nascita: '1991-01-31', sesso: 'maschio', nazionalita: 'SM', citta: 'San Marino' };
  const r = await b.json('/api/io/anagrafica', { metodo: 'PATCH', corpo: dati });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  assert.deepEqual(r.corpo.utente, dati);
  assert.deepEqual((await b.json('/api/io')).corpo.utente.cognome, 'Rossi Bianchi');
  const [a] = oggiRoma().split('-');
  assert.equal((await b.json('/api/io/anagrafica', { metodo: 'PATCH', corpo: { ...dati, nascita: `${Number(a) - 3}-01-01` } })).status, 400, 'anche qui almeno 14 anni');
  assert.equal((await b.json('/api/io/anagrafica', { metodo: 'PATCH', corpo: { ...dati, email: 'x@y.it' } })).status, 400, 'l’email no: ha la sua strada');
  assert.equal((await b.json('/api/io/novita', { metodo: 'PATCH', corpo: { marketing: false } })).status, 200);
  assert.equal((await b.json('/api/io')).corpo.novita, false);
  assert.ok((await righe(sql`SELECT withdrawn_at FROM consents WHERE kind = 'marketing'`))[0].withdrawn_at);
  assert.equal((await b.json('/api/io/novita', { metodo: 'PATCH', corpo: { marketing: true } })).status, 200);
  assert.equal((await b.json('/api/io')).corpo.novita, true);
  const p = await b.json('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: 'Annina', avatar: 'gatto' } });
  assert.equal(p.status, 200);
  assert.equal(p.corpo.profilo.nome, 'Annina');
  assert.equal((await nuovo().json('/api/io/anagrafica', { metodo: 'PATCH', corpo: dati })).status, 401);
});

test('cambio della password e dell’email dal profilo: la password giusta, il link al nuovo indirizzo, l’avviso al vecchio', async () => {
  const b = nuovo();
  await entra(b, 'anna@esempio.it', 'una password nuova');
  const altrove = nuovo();
  await entra(altrove, 'anna@esempio.it', 'una password nuova');
  assert.equal((await b.json('/api/auth/change-password', { metodo: 'POST', corpo: { currentPassword: 'sbagliata', newPassword: 'la terza password' } })).status, 400);
  assert.equal((await b.json('/api/auth/change-password', { metodo: 'POST', corpo: { currentPassword: 'una password nuova', newPassword: PASSWORD_COMPROMESSA } })).status, 400);
  const ok = await b.json('/api/auth/change-password', { metodo: 'POST', corpo: { currentPassword: 'una password nuova', newPassword: 'la terza password', revokeOtherSessions: true } });
  assert.equal(ok.status, 200, JSON.stringify(ok.corpo));
  assert.equal((await b.json('/api/io')).status, 200, 'questo dispositivo resta dentro');
  assert.equal((await altrove.json('/api/io')).status, 401, 'gli altri escono');

  const sbagliata = await b.json('/api/auth/change-email', { metodo: 'POST', corpo: { newEmail: 'anna.nuova@esempio.it', password: 'non è lei' } });
  assert.equal(sbagliata.status, 403);
  assert.equal(sbagliata.corpo.errore, 'password-sbagliata');
  const chiesto = await b.json('/api/auth/change-email', { metodo: 'POST', corpo: { newEmail: 'Anna.Nuova@esempio.it', password: 'la terza password' } });
  assert.equal(chiesto.status, 200, JSON.stringify(chiesto.corpo));
  assert.equal((await righe(sql`SELECT email FROM users`))[0].email, 'anna@esempio.it', 'non cambia finché non si tocca il link');
  const posta = ultimaEmail('anna.nuova@esempio.it', 'nuovo-indirizzo');
  assert.ok(posta, 'il link va al nuovo indirizzo');
  assert.match(posta.oggetto, /nuovo indirizzo/);
  const c = await b.json(`/api/auth/verify-email?token=${ultimoLink('anna.nuova@esempio.it')}`);
  assert.equal(c.status, 200, JSON.stringify(c.corpo));
  assert.deepEqual((await righe(sql`SELECT email, email_verified FROM users`))[0], { email: 'anna.nuova@esempio.it', email_verified: true });
  assert.match(ultimaEmail('anna@esempio.it', 'email-cambiata').testo, /a•••@esempio\.it/, 'il vecchio indirizzo lo sa, senza il nuovo per intero');
  assert.equal((await entra(nuovo(), 'anna.nuova@esempio.it', 'la terza password')).status, 200);
  // un indirizzo già di un altro account: stessa risposta, nessun link (non si scopre chi è iscritto)
  await registra(nuovo(), { email: 'bea@esempio.it', nome: 'Bea' });
  const prima = postaInviata.filter((m) => m.tipo === 'nuovo-indirizzo').length;
  assert.equal((await b.json('/api/auth/change-email', { metodo: 'POST', corpo: { newEmail: 'bea@esempio.it', password: 'la terza password' } })).status, 200);
  assert.equal(postaInviata.filter((m) => m.tipo === 'nuovo-indirizzo').length, prima);
});

test('esportazione dei dati: anche i dati personali, niente impronte né token', async () => {
  const b = nuovo();
  await entra(b, 'anna.nuova@esempio.it', 'la terza password');
  const r = await b.chiedi('/api/io/dati');
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.deepEqual({ ...d.utente, created_at: undefined, updated_at: undefined }, { email: 'anna.nuova@esempio.it', email_verified: true, name: 'Anna', last_name: 'Rossi Bianchi', birth_date: '1991-01-31', sex: 'maschio', nationality: 'SM', city: 'San Marino', username: null, display_username: null, created_at: undefined, updated_at: undefined });
  assert.ok(!/scrypt\$|password"|token|ip_hash/.test(JSON.stringify(d)));
});

test('Esci e cancellazione: serve la password; poi niente più dati, partite anonime', async () => {
  const b = nuovo();
  await entra(b, 'anna.nuova@esempio.it', 'la terza password');
  assert.equal((await b.json('/api/auth/sign-out', { metodo: 'POST', corpo: {} })).status, 200);
  assert.equal((await b.json('/api/io')).status, 401);
  await entra(b, 'anna.nuova@esempio.it', 'la terza password');
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = 'anna.nuova@esempio.it'`);
  await t.admin(`INSERT INTO matches (id, game_id, seats, moves, started_at, ended_at) VALUES ($1, 'briscola', 2, 40, now() - interval '5 minutes', now())`, ['a'.repeat(32)]);
  await t.admin(`INSERT INTO match_players (match_id, seat, kind, user_id, bot_level) VALUES ($1, 0, 'utente', $2, NULL), ($1, 1, 'computer', NULL, 'facile')`, ['a'.repeat(32), id]);
  assert.equal((await b.json('/api/io', { metodo: 'DELETE', corpo: {} })).status, 400);
  const no = await b.json('/api/io', { metodo: 'DELETE', corpo: { password: 'non è lei' } });
  assert.equal(no.status, 403);
  assert.equal(no.corpo.errore, 'password-sbagliata');
  const r = await b.chiedi('/api/io', { metodo: 'DELETE', corpo: { password: 'la terza password' } });
  assert.equal(r.status, 200);
  assert.ok(r.headers.getSetCookie().some((c) => /session_token=;.*Max-Age=0/i.test(c)));
  for (const tab of ['users', 'sessions', 'auth_accounts', 'profiles', 'consents'])
    assert.equal((await righe(sql`SELECT count(*)::int AS n FROM ${sql.table(tab)} WHERE ${sql.ref(tab === 'users' ? 'id' : 'user_id')} = ${id}`))[0].n, 0, tab);
  assert.deepEqual(await righe(sql`SELECT seat, kind, user_id FROM match_players ORDER BY seat`), [{ seat: 0, kind: 'utente', user_id: null }, { seat: 1, kind: 'computer', user_id: null }]);
  assert.deepEqual((await t.admin('SELECT user_hmac, key_id FROM deletion_log')).rows, [await rigaRegistro(id, CHIAVE_CANCELLAZIONI)]);
  assert.equal((await b.json('/api/io')).status, 401);
});

test('rotte di Better Auth fuori elenco chiuse, Origin di un altro sito rifiutata', async () => {
  const b = nuovo();
  await entra(b, 'bea@esempio.it', 'una frase lunga e mia');
  for (const p of ['/api/auth/delete-user', '/api/auth/update-user', '/api/auth/sign-in/email-otp', '/api/auth/email-otp/send-verification-otp', '/api/auth/is-username-available', '/api/auth/admin/list-users', '/api/auth/sign-in/anonymous', '/api/auth/forget-password'])
    assert.equal((await b.chiedi(p, { metodo: 'POST', corpo: {} })).status, 404, p);
  assert.equal((await b.chiedi('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: 'X' }, origine: 'https://altro.example' })).status, 403);
});

test('registro del server: nessuna email, nessun link, nessuna password', () => {
  const testo = JSON.stringify(prova.registro);
  assert.ok(prova.registro.length > 0);
  assert.ok(!/@esempio\.it/.test(testo), 'email nel registro');
  assert.ok(!/frase lunga|password nuova|terza password/.test(testo), 'password nel registro');
  for (const m of postaInviata){ const g = m.testo.match(/#\/(?:conferma-email|nuova-password)\/(\S+)/)?.[1]; if (g) assert.ok(!testo.includes(g), 'gettone nel registro'); }
});

test('GET /api/sveglia: risponde 204 senza account e senza toccare i dati (sveglia il database prima di «Accedi»)', async () => {
  const contaUtenti = async () => Number((await righe(sql`SELECT count(*)::int AS n FROM users`))[0].n);
  const prima = await contaUtenti();
  const r = await nuovo().chiedi('/api/sveglia');
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(await contaUtenti(), prima);
});
