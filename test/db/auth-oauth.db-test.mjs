// Prove di Google e Apple su Postgres vero (npm run test:db), con i token dei provider finti (aiuto-api.mjs):
// utente nuovo (solo il nome di battesimo, niente foto, niente token salvati, consensi da dare al primo accesso),
// collegamento automatico solo con l'email verificata dal provider (la presa di possesso degli account non confermati è
// in auth-possesso.db-test.mjs), email nascosta
// di Apple MAI collegata da sola ma sì dal profilo, ritorno di Apple in form_post.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, ultimoCodice, consensi, GETTONE_PROVA, entraCon, erroreDi } from './aiuto-api.mjs';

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
const RELAY = 'x7k2m9q4@privaterelay.appleid.com';

const entra = (b, provider, profilo, o) => entraCon(b, esterni, provider, profilo, o);

async function conPassword(email, username, { verifica = true } = {}){
  const b = nuovo();
  const r = await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email, password: 'una frase lunga e mia', username, consensi, turnstile: GETTONE_PROVA } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  if (verifica) assert.equal((await b.json('/api/auth/email-otp/verify-email', { metodo: 'POST', corpo: { email, otp: ultimoCodice(email) } })).status, 200);
  return b;
}

test('Google, utente nuovo: solo il nome di battesimo, niente foto né token; consensi al primo accesso', async () => {
  const b = nuovo();
  const r = await entra(b, 'google', { sub: 'g-anna', email: 'anna@gmail.example', email_verified: true, given_name: 'Anna', name: 'Anna Maria Rossi', picture: 'https://foto.example/anna.jpg' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/');
  const [u] = await righe(sql`SELECT id, name, image, email_verified, username FROM users WHERE email = 'anna@gmail.example'`);
  assert.deepEqual({ name: u.name, image: u.image, email_verified: u.email_verified, username: u.username }, { name: 'Anna', image: null, email_verified: true, username: null });
  const [a] = await righe(sql`SELECT provider_id, account_id, access_token, refresh_token, id_token, password FROM auth_accounts WHERE user_id = ${u.id}`);
  assert.deepEqual(a, { provider_id: 'google', account_id: 'g-anna', access_token: null, refresh_token: null, id_token: null, password: null });
  const io = await b.json('/api/io');
  assert.equal(io.status, 200);
  assert.deepEqual(io.corpo.consensiMancanti, ['privacy', 'termini', 'eta_minima']);
  assert.deepEqual(io.corpo.accessi, ['google']);
  assert.equal(io.corpo.profilo.nome, 'Anna');
  assert.equal((await b.json('/api/io/consensi', { metodo: 'POST', corpo: consensi })).status, 200);
  // secondo accesso: stesso utente, nessun token salvato nemmeno ora
  const b2 = nuovo();
  assert.equal((await entra(b2, 'google', { sub: 'g-anna', email: 'anna@gmail.example', email_verified: true, given_name: 'Anna' })).status, 302);
  assert.equal((await b2.json('/api/io')).corpo.utente.id, u.id);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM auth_accounts WHERE access_token IS NOT NULL OR id_token IS NOT NULL`))[0].n, 0);
});

test('Google con la stessa email di un account verificato: collegamento automatico', async () => {
  await conPassword('bea@esempio.it', 'bea');
  const b = nuovo();
  const r = await entra(b, 'google', { sub: 'g-bea', email: 'bea@esempio.it', email_verified: true, given_name: 'Bea' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/');
  assert.deepEqual((await b.json('/api/io')).corpo.accessi, ['password', 'google']);
});

test('Apple con l\'email vera, verificata da tutte e due le parti: collegamento automatico (solo l\'email nascosta no)', async () => {
  await conPassword('ugo@esempio.it', 'ugo');
  const b = nuovo();
  const r = await entra(b, 'apple', { sub: 'a-ugo', email: 'ugo@esempio.it', email_verified: 'true', is_private_email: 'false' });
  assert.equal(r.headers.get('location'), '/', `errore: ${erroreDi(r)}`);
  assert.deepEqual((await b.json('/api/io')).corpo.accessi, ['password', 'apple']);
});

test('Google con l\'email NON verificata dal provider: niente collegamento automatico', async () => {
  await conPassword('dino@esempio.it', 'dino');
  const r = await entra(nuovo(), 'google', { sub: 'g-dino', email: 'dino@esempio.it', email_verified: false, given_name: 'Dino' });
  assert.equal(erroreDi(r), 'account_not_linked');
});

test('Apple con l\'email nascosta: MAI collegata da sola a un account che c\'è già', async () => {
  // un account (verificato) con l'indirizzo «relay» di Apple: per esempio registrato con quell'indirizzo
  await conPassword(RELAY, 'ellie');
  const r = await entra(nuovo(), 'apple', { sub: 'a-ellie', email: RELAY, email_verified: 'true', is_private_email: 'true' });
  assert.equal(erroreDi(r), 'collega_dal_profilo');
  assert.deepEqual((await righe(sql`SELECT a.provider_id FROM auth_accounts a JOIN users u ON u.id = a.user_id WHERE u.email = ${RELAY}`)).map((x) => x.provider_id), ['credential']);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM security_events WHERE kind = 'collegamento_rifiutato'`))[0].n, 1);
});

test('Apple con l\'email nascosta: dal profilo, da entrati, il collegamento si fa (anche con un\'email diversa)', async () => {
  const b = await conPassword('fede@esempio.it', 'fede');
  const r = await entra(b, 'apple', { sub: 'a-fede', email: 'q1w2e3r4@privaterelay.appleid.com', email_verified: 'true', is_private_email: 'true' }, { collega: true });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/', `errore: ${erroreDi(r)}`);
  assert.deepEqual((await b.json('/api/io')).corpo.accessi, ['password', 'apple']);
  // poi si entra con Apple e si arriva allo stesso account
  const b2 = nuovo();
  assert.equal((await entra(b2, 'apple', { sub: 'a-fede', email: 'q1w2e3r4@privaterelay.appleid.com', email_verified: 'true', is_private_email: 'true' })).headers.get('location'), '/');
  assert.equal((await b2.json('/api/io')).corpo.utente.email, 'fede@esempio.it');
});

test('Apple, utente nuovo con l\'email nascosta: account suo, nome solo al primo accesso (dal modulo di Apple)', async () => {
  const b = nuovo();
  const r = await entra(b, 'apple', { sub: 'a-gino', email: 'z9y8x7w6@privaterelay.appleid.com', email_verified: 'true', is_private_email: 'true' }, { nome: { firstName: 'Gino', lastName: 'Bianchi' } });
  assert.equal(r.headers.get('location'), '/', `errore: ${erroreDi(r)}`);
  const io = await b.json('/api/io');
  assert.equal(io.corpo.utente.nome, 'Gino');
  assert.equal(io.corpo.profilo.nome, 'Gino');
});

test('ritorno di Apple solo da appleid.apple.com; un provider spento risponde 404', async () => {
  const b = nuovo();
  const altro = await b.chiedi('/api/auth/callback/apple', { metodo: 'POST', modulo: { code: 'x', state: 'y' }, origine: 'https://cattivo.example', senzaCookie: true });
  assert.equal(altro.status, 403);
  assert.equal((await b.chiedi('/api/auth/callback/google', { metodo: 'POST', modulo: { code: 'x', state: 'y' }, origine: 'https://appleid.apple.com', senzaCookie: true })).status, 404);
  const soloPassword = new Browser(prova.api, { ...env, ACCESSI: 'password' });
  assert.equal((await soloPassword.json('/api/auth/sign-in/social', { metodo: 'POST', corpo: { provider: 'google', callbackURL: '/' } })).status, 404);
  assert.equal((await soloPassword.json('/api/auth/sign-in/email-otp', { metodo: 'POST', corpo: { email: 'a@b.it', otp: '123456' } })).status, 404);
  assert.deepEqual((await soloPassword.json('/api/stato')).corpo.accessi, ['password']);
});
