// Presa di possesso di un account NON confermato («pre-hijacking»), su Postgres vero (npm run test:db).
// Qualcuno registra l'email di un altro senza poterla confermare; quando il vero titolare entra (Google, codice via
// email, nuova password con il codice) l'account si tratta come nuovo: dell'altro non deve restare niente (sessioni,
// modi di entrare, password, nome utente, nome, profilo, preferenze, consensi, codici in sospeso).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, ultimoCodice, consensi, GETTONE_PROVA, entraCon } from './aiuto-api.mjs';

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
const PASSWORD_LADRO = 'la frase del ladro';

/** L'attaccante registra l'email della vittima con password, nome utente, nome e consensi; non può confermarla. */
async function registraAlPostoDi(email, username){
  const b = nuovo();
  const r = await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email, password: PASSWORD_LADRO, username, name: 'Ladro', consensi, turnstile: GETTONE_PROVA } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  const [u] = await righe(sql`SELECT id, email_verified, username, name FROM users WHERE email = ${email}`);
  assert.deepEqual({ v: u.email_verified, u: u.username, n: u.name }, { v: false, u: username, n: 'Ladro' });
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM consents WHERE user_id = ${u.id}`))[0].n, 3);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM verifications WHERE identifier = ${`email-verification-otp-${email}`}`))[0].n, 1, 'il codice della registrazione è andato alla vittima');
  // con la password non entra: l'email non è confermata
  assert.equal((await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email, password: PASSWORD_LADRO } })).status, 403);
  return u.id;
}

/** Tutto ciò che resta dell'account, per i controlli finali. */
async function fotografia(id){
  const [u] = await righe(sql`SELECT email_verified, username, display_username, name, image FROM users WHERE id = ${id}`);
  return {
    utente: u,
    accessi: (await righe(sql`SELECT provider_id, password IS NOT NULL AS con_password FROM auth_accounts WHERE user_id = ${id} ORDER BY provider_id`)),
    sessioni: (await righe(sql`SELECT count(*)::int AS n FROM sessions WHERE user_id = ${id}`))[0].n,
    consensi: (await righe(sql`SELECT count(*)::int AS n FROM consents WHERE user_id = ${id}`))[0].n,
    profilo: (await righe(sql`SELECT display_name, avatar, language, preferences FROM profiles WHERE user_id = ${id}`))[0],
    codici: (await righe(sql`SELECT count(*)::int AS n FROM verifications v JOIN users u ON v.identifier LIKE '%-otp-' || u.email WHERE u.id = ${id}`))[0].n,
    partite: (await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE user_id = ${id}`))[0].n,
    statistiche: (await righe(sql`SELECT count(*)::int AS n FROM user_game_stats WHERE user_id = ${id}`))[0].n,
    eventi: (await righe(sql`SELECT kind, detail FROM security_events WHERE user_id = ${id} AND kind = 'presa_di_possesso'`)),
  };
}

/** Le porte dell'attaccante sono chiuse: la sua password non vale, il suo nome utente è di nuovo libero. */
async function porteChiuse(email, username){
  assert.equal((await nuovo().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email, password: PASSWORD_LADRO } })).status, 401, 'password del ladro');
  assert.equal((await nuovo().json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username, password: PASSWORD_LADRO } })).status, 401, 'nome utente del ladro');
  assert.equal((await nuovo().json('/api/auth/is-username-available', { metodo: 'POST', corpo: { username } })).corpo.available, true);
}

test('pre-dirottamento, scenario completo: l\'attaccante registra l\'email della vittima, la vittima entra con Google, dell\'attaccante non resta niente', async () => {
  const id = await registraAlPostoDi('carlo@esempio.it', 'non_carlo');
  const vittima = nuovo();
  const r = await entraCon(vittima, esterni, 'google', { sub: 'g-carlo', email: 'carlo@esempio.it', email_verified: true, given_name: 'Carlo' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/', 'la vittima entra');
  const f = await fotografia(id);
  assert.deepEqual(f.utente, { email_verified: true, username: null, display_username: null, name: 'Carlo', image: null });
  assert.deepEqual(f.accessi, [{ provider_id: 'google', con_password: false }], 'niente password del ladro');
  assert.equal(f.sessioni, 1, 'solo la sessione della vittima');
  assert.equal(f.consensi, 0, 'i consensi dati dal ladro non valgono');
  assert.deepEqual(f.profilo, { display_name: 'Carlo', avatar: 'pedina-rossa', language: 'it', preferences: {} });
  assert.equal(f.codici, 0, 'il codice chiesto dalla registrazione del ladro non vale più');
  assert.deepEqual({ p: f.partite, s: f.statistiche }, { p: 0, s: 0 });
  assert.deepEqual(f.eventi, [{ kind: 'presa_di_possesso', detail: { modo: 'google' } }]);
  // la vittima vede un account nuovo: consensi da dare, nessun nome utente, solo Google
  const io = await vittima.json('/api/io');
  assert.equal(io.status, 200);
  assert.deepEqual(io.corpo.consensiMancanti, ['privacy', 'termini', 'eta_minima']);
  assert.deepEqual(io.corpo.accessi, ['google']);
  assert.equal(io.corpo.utente.nomeUtente, null);
  assert.equal(io.corpo.profilo.nome, 'Carlo');
  await porteChiuse('carlo@esempio.it', 'non_carlo');
  // e la prossima volta Google porta allo stesso account, senza altre prese di possesso
  const ancora = nuovo();
  assert.equal((await entraCon(ancora, esterni, 'google', { sub: 'g-carlo', email: 'carlo@esempio.it', email_verified: true, given_name: 'Carlo' })).headers.get('location'), '/');
  assert.equal((await ancora.json('/api/io')).corpo.utente.id, id);
  assert.equal((await fotografia(id)).eventi.length, 1);
});

test('pre-dirottamento con il codice via email: la vittima entra con il codice, l\'account riparte da zero', async () => {
  const id = await registraAlPostoDi('lia@esempio.it', 'non_lia');
  const vittima = nuovo();
  assert.equal((await vittima.json('/api/auth/email-otp/send-verification-otp', { metodo: 'POST', corpo: { email: 'lia@esempio.it', type: 'sign-in', turnstile: GETTONE_PROVA } })).status, 200);
  // un codice sbagliato non cambia niente (nessuno può azzerare un account in attesa di conferma senza il codice)
  assert.equal((await nuovo().json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'lia@esempio.it', otp: '000000' } })).status, 400);
  assert.equal((await fotografia(id)).utente.username, 'non_lia');
  assert.equal((await vittima.json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'lia@esempio.it', otp: ultimoCodice('lia@esempio.it') } })).status, 200);
  const f = await fotografia(id);
  assert.deepEqual(f.utente, { email_verified: true, username: null, display_username: null, name: '', image: null });
  assert.deepEqual(f.accessi, []);
  assert.equal(f.sessioni, 1);
  assert.equal(f.consensi, 0);
  assert.equal(f.profilo.display_name, 'Giocatore');
  assert.equal(f.codici, 0);
  assert.deepEqual(f.eventi, [{ kind: 'presa_di_possesso', detail: { modo: 'codice' } }]);
  assert.deepEqual((await vittima.json('/api/io')).corpo.consensiMancanti, ['privacy', 'termini', 'eta_minima']);
  await porteChiuse('lia@esempio.it', 'non_lia');
});

test('pre-dirottamento con Google non verificato: le sessioni e le preferenze dell\'attaccante spariscono quando la vittima entra con il codice', async () => {
  // l'attaccante entra con un account Google che dice l'email della vittima ma NON verificata: account suo, non confermato
  const ladro = nuovo();
  assert.equal((await entraCon(ladro, esterni, 'google', { sub: 'g-ladro', email: 'mia@esempio.it', email_verified: false, given_name: 'Ladro' })).headers.get('location'), '/');
  assert.equal((await ladro.json('/api/io/consensi', { metodo: 'POST', corpo: consensi })).status, 200);
  assert.equal((await ladro.json('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: 'Ladro', avatar: 'pedina-blu', preferenze: { tema: 'scuro' } } })).status, 200);
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = 'mia@esempio.it'`);
  // la vittima entra con il codice
  const vittima = nuovo();
  assert.equal((await vittima.json('/api/auth/email-otp/send-verification-otp', { metodo: 'POST', corpo: { email: 'mia@esempio.it', type: 'sign-in', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await vittima.json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'mia@esempio.it', otp: ultimoCodice('mia@esempio.it') } })).status, 200);
  assert.equal((await ladro.json('/api/io')).status, 401, 'la sessione del ladro è chiusa');
  const f = await fotografia(id);
  assert.deepEqual(f.accessi, [], 'il Google del ladro non è più collegato');
  assert.equal(f.sessioni, 1);
  assert.equal(f.consensi, 0);
  assert.deepEqual(f.profilo, { display_name: 'Giocatore', avatar: 'pedina-rossa', language: 'it', preferences: {} });
  assert.equal(f.utente.name, '');
  // il ladro riprova con il suo Google (email non verificata): l'account ora confermato non si collega
  const r = await entraCon(nuovo(), esterni, 'google', { sub: 'g-ladro', email: 'mia@esempio.it', email_verified: false, given_name: 'Ladro' });
  assert.equal(new URL(r.headers.get('location'), 'http://x').searchParams.get('error'), 'account_not_linked');
});

test('pre-dirottamento con la nuova password: resta solo la password scelta dalla vittima', async () => {
  const id = await registraAlPostoDi('nora@esempio.it', 'non_nora');
  const vittima = nuovo();
  assert.equal((await vittima.json('/api/auth/email-otp/request-password-reset', { metodo: 'POST', corpo: { email: 'nora@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await vittima.json('/api/auth/email-otp/reset-password', { metodo: 'POST', corpo: { email: 'nora@esempio.it', otp: ultimoCodice('nora@esempio.it'), password: 'la frase di nora' } })).status, 200);
  const f = await fotografia(id);
  assert.deepEqual(f.utente, { email_verified: true, username: null, display_username: null, name: '', image: null });
  assert.deepEqual(f.accessi, [{ provider_id: 'credential', con_password: true }]);
  assert.equal(f.sessioni, 0);
  assert.equal(f.consensi, 0);
  assert.equal(f.profilo.display_name, 'Giocatore');
  assert.deepEqual(f.eventi, [{ kind: 'presa_di_possesso', detail: { modo: 'nuova-password' } }]);
  await porteChiuse('nora@esempio.it', 'non_nora');
  const b = nuovo();
  assert.equal((await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'nora@esempio.it', password: 'la frase di nora' } })).status, 200);
  assert.deepEqual((await b.json('/api/io')).corpo.consensiMancanti, ['privacy', 'termini', 'eta_minima']);
});

test('nessuna presa di possesso sugli account confermati: il codice e Google entrano e basta', async () => {
  const b = nuovo();
  assert.equal((await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email: 'olga@esempio.it', password: 'una frase lunga e mia', username: 'olga', consensi, turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await b.json('/api/auth/email-otp/verify-email', { metodo: 'POST', corpo: { email: 'olga@esempio.it', otp: ultimoCodice('olga@esempio.it') } })).status, 200);
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = 'olga@esempio.it'`);
  const c = nuovo();
  assert.equal((await c.json('/api/auth/email-otp/send-verification-otp', { metodo: 'POST', corpo: { email: 'olga@esempio.it', type: 'sign-in', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await c.json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'olga@esempio.it', otp: ultimoCodice('olga@esempio.it') } })).status, 200);
  assert.equal((await entraCon(nuovo(), esterni, 'google', { sub: 'g-olga', email: 'olga@esempio.it', email_verified: true, given_name: 'Olga' })).headers.get('location'), '/');
  const f = await fotografia(id);
  assert.equal(f.utente.username, 'olga');
  assert.deepEqual(f.accessi.map((a) => a.provider_id), ['credential', 'google']);
  assert.equal(f.consensi, 3);
  assert.equal(f.sessioni, 3);
  assert.deepEqual(f.eventi, []);
});
