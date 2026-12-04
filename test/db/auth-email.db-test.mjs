// Cambio dell'email (art. 16 GDPR, rettifica) su Postgres vero (npm run test:db): codice al nuovo indirizzo, avviso al
// vecchio, sessione fresca, Turnstile e gli stessi limiti degli altri codici; un indirizzo che è già di un altro
// account non si scopre dalla risposta; la cancellazione toglie anche i codici del cambio in sospeso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, ultimoCodice, consensi, GETTONE_PROVA } from './aiuto-api.mjs';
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
const PASSWORD = 'una frase lunga e mia';
const posta = (a) => postaInviata.filter((m) => m.a === a);

/** Account confermato con la password; restituisce il browser già entrato e l'id. */
async function account(email, username){
  const b = nuovo();
  const r = await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email, password: PASSWORD, username, consensi, turnstile: GETTONE_PROVA } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  const conf = await b.json('/api/auth/email-otp/verify-email', { metodo: 'POST', corpo: { email, otp: ultimoCodice(email) } });
  assert.equal(conf.status, 200, JSON.stringify(conf.corpo));
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = ${email}`);
  return { b, id };
}
const chiedi = (b, newEmail, turnstile = GETTONE_PROVA) => b.json('/api/auth/email-otp/request-email-change', { metodo: 'POST', corpo: { newEmail, turnstile } });
const conferma = (b, newEmail, otp) => b.json('/api/auth/email-otp/change-email', { metodo: 'POST', corpo: { newEmail, otp } });

test('cambio dell\'email: codice al nuovo indirizzo, avviso al vecchio, sessione fresca, nessun indizio su chi è iscritto', async () => {
  const { b: anna, id: idAnna } = await account('anna@esempio.it', 'anna');
  const { id: idBruno } = await account('bruno@esempio.it', 'bruno');
  prova.avanti();

  // senza sessione no; con una sessione di più di 10 minuti si deve rientrare (come per cancellare l'account)
  assert.equal((await chiedi(nuovo(), 'anna.nuova@esempio.it')).status, 401);
  await t.admin(`UPDATE sessions SET created_at = now() - interval '11 minutes' WHERE user_id = $1`, [idAnna]);
  const vecchia = await chiedi(anna, 'anna.nuova@esempio.it');
  assert.equal(vecchia.status, 403);
  assert.deepEqual([vecchia.corpo.errore, vecchia.corpo.minuti], ['riverifica', 10]);
  assert.equal((await anna.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: PASSWORD } })).status, 200);
  // Turnstile come per gli altri codici
  assert.equal((await chiedi(anna, 'anna.nuova@esempio.it', 'gettone-falso')).corpo.errore, 'verifica-umana');
  assert.equal((await chiedi(anna, 'anna@esempio.it')).status, 400, 'lo stesso indirizzo di adesso');

  // l'indirizzo è già di un altro account: stessa risposta di un indirizzo libero, nessuna email a Bruno, e nessun
  // codice vale (la risposta a un codice tirato a indovinare è la stessa di un codice sbagliato)
  const primaBruno = posta('bruno@esempio.it').length;
  const preso = await chiedi(anna, 'Bruno@Esempio.it');
  const libero = await chiedi(anna, 'anna.nuova@esempio.it');
  assert.deepEqual([preso.status, preso.corpo], [libero.status, libero.corpo]);
  assert.deepEqual(libero.corpo, { success: true });
  assert.equal(posta('bruno@esempio.it').length, primaBruno, 'a Bruno non arriva niente');
  const indovinato = await conferma(anna, 'bruno@esempio.it', '123456');
  const sbagliato = await conferma(anna, 'anna.nuova@esempio.it', ultimoCodice('anna.nuova@esempio.it') === '000000' ? '000001' : '000000');
  assert.deepEqual([indovinato.status, indovinato.corpo?.code], [sbagliato.status, sbagliato.corpo?.code]);
  assert.equal(indovinato.corpo.code, 'INVALID_OTP');

  // il codice arriva al nuovo indirizzo; con quello l'email cambia ed è confermata
  const email = posta('anna.nuova@esempio.it').at(-1);
  assert.equal(email.tipo, 'change-email');
  assert.match(email.oggetto, /conferma il nuovo indirizzo/);
  prova.avanti();
  const ok = await conferma(anna, 'anna.nuova@esempio.it', ultimoCodice('anna.nuova@esempio.it'));
  assert.equal(ok.status, 200, JSON.stringify(ok.corpo));
  assert.deepEqual(await righe(sql`SELECT email, email_verified FROM users WHERE id = ${idAnna}`), [{ email: 'anna.nuova@esempio.it', email_verified: true }]);
  assert.deepEqual(await righe(sql`SELECT email FROM users WHERE id = ${idBruno}`), [{ email: 'bruno@esempio.it' }], 'Bruno non cambia');
  assert.equal((await anna.json('/api/io')).corpo.utente.email, 'anna.nuova@esempio.it', 'la sessione resta aperta, con la nuova email');

  // avviso al vecchio indirizzo: il nuovo solo a metà
  const avviso = posta('anna@esempio.it').at(-1);
  assert.equal(avviso.tipo, 'email-cambiata');
  assert.match(avviso.testo, /adesso è a•••@esempio\.it/);
  assert.ok(!avviso.testo.includes('anna.nuova'));
  assert.deepEqual((await righe(sql`SELECT kind FROM security_events WHERE user_id = ${idAnna} AND kind IN ('cambio_email_chiesto', 'email_cambiata') ORDER BY id`)).map((x) => x.kind),
    ['cambio_email_chiesto', 'cambio_email_chiesto', 'email_cambiata']);

  // si entra con la nuova email, non più con la vecchia; il codice usato non vale una seconda volta
  prova.avanti();
  assert.equal((await nuovo().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna.nuova@esempio.it', password: PASSWORD } })).status, 200);
  assert.equal((await nuovo().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'anna@esempio.it', password: PASSWORD } })).status, 401);
  assert.equal((await nuovo().json('/api/auth/sign-in/username', { metodo: 'POST', corpo: { username: 'anna', password: PASSWORD } })).status, 200);
});

/** Un account registrato da qualcuno e mai confermato, con tutto ciò che può avere: password, nome utente, profilo,
 * consensi, il codice della registrazione in sospeso e (inserita qui) una sessione. */
const PASSWORD_ALTRUI = 'la password di chi non conferma';
async function nonConfermato(email, username){
  const r = await nuovo().json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email, password: PASSWORD_ALTRUI, username, consensi, turnstile: GETTONE_PROVA } });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = ${email} AND NOT email_verified`);
  await t.admin(`INSERT INTO sessions (id, user_id, token, expires_at) VALUES ($1, $1, $2, now() + interval '1 day')`, [id, `gettone-${id}`]);
  return id;
}
const TABELLE_UTENTE = ['sessions', 'auth_accounts', 'profiles', 'consents'];
async function righeDi(id){
  const n = {};
  for (const tab of TABELLE_UTENTE) n[tab] = (await t.admin(`SELECT count(*)::int AS n FROM ${tab} WHERE user_id = $1`, [id])).rows[0].n;
  n.users = (await t.admin('SELECT count(*)::int AS n FROM users WHERE id = $1', [id])).rows[0].n;
  return n;
}
const sbagliato = (giusto) => (giusto === '000000' ? '000001' : '000000');

test('cambio dell\'email verso un account NON confermato: il codice parte, con quello giusto quell\'account se ne va', async () => {
  prova.avanti();
  const { b: franca, id: idFranca } = await account('franca@esempio.it', 'franca');
  await account('hugo@esempio.it', 'hugo');
  const idGina = await nonConfermato('gina@esempio.it', 'gina');
  const ginaPrima = await righeDi(idGina);
  assert.deepEqual(ginaPrima, { sessions: 1, auth_accounts: 1, profiles: 1, consents: 3, users: 1 });
  prova.avanti();

  // la stessa risposta per un indirizzo libero, di un account non confermato, di un account confermato
  const postaPrima = { gina: posta('gina@esempio.it').length, hugo: posta('hugo@esempio.it').length };
  const risposte = [];
  for (const a of ['franca.nuova@esempio.it', 'Gina@Esempio.it', 'hugo@esempio.it']){
    const r = await chiedi(franca, a);
    risposte.push({ status: r.status, corpo: r.corpo, tipo: r.r.headers.get('content-type') });
  }
  assert.deepEqual(risposte[0], { status: 200, corpo: { success: true }, tipo: risposte[0].tipo });
  assert.deepEqual(risposte[1], risposte[0], 'non confermato come libero');
  assert.deepEqual(risposte[2], risposte[0], 'confermato come libero');
  // il codice arriva al non confermato (come a un indirizzo libero), non al confermato
  assert.equal(posta('hugo@esempio.it').length, postaPrima.hugo, 'all\'account confermato non arriva niente');
  assert.equal(posta('gina@esempio.it').length, postaPrima.gina + 1);
  assert.equal(posta('gina@esempio.it').at(-1).tipo, 'change-email');
  const giusto = ultimoCodice('gina@esempio.it');

  // codice sbagliato: la risposta di un codice sbagliato su un indirizzo libero, e l'account non confermato resta com'era
  prova.avanti();
  const noGina = await conferma(franca, 'gina@esempio.it', sbagliato(giusto));
  const noLibero = await conferma(franca, 'franca.nuova@esempio.it', sbagliato(ultimoCodice('franca.nuova@esempio.it')));
  assert.deepEqual([noGina.status, noGina.corpo], [noLibero.status, noLibero.corpo]);
  assert.equal(noGina.corpo.code, 'INVALID_OTP');
  assert.deepEqual(await righeDi(idGina), ginaPrima, 'con il codice sbagliato non si tocca niente');
  assert.deepEqual(await righe(sql`SELECT email FROM users WHERE id = ${idFranca}`), [{ email: 'franca@esempio.it' }]);

  // codice giusto: l'account non confermato se ne va con tutto e l'email cambia, già confermata
  const ok = await conferma(franca, 'gina@esempio.it', giusto);
  assert.deepEqual([ok.status, ok.corpo], [200, { success: true }]);
  assert.deepEqual(await righe(sql`SELECT email, email_verified FROM users WHERE id = ${idFranca}`), [{ email: 'gina@esempio.it', email_verified: true }]);
  assert.deepEqual(await righeDi(idGina), { sessions: 0, auth_accounts: 0, profiles: 0, consents: 0, users: 0 });
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM verifications WHERE identifier LIKE ${'%gina@esempio.it'}`))[0].n, 0, 'codici in sospeso');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users WHERE username = 'gina'`))[0].n, 0, 'il nome utente torna libero');
  assert.deepEqual(await righe(sql`SELECT kind, detail FROM security_events WHERE user_id = ${idFranca} AND kind IN ('non_confermato_tolto', 'email_cambiata') ORDER BY id`),
    [{ kind: 'non_confermato_tolto', detail: { modo: 'cambio-email' } }, { kind: 'email_cambiata', detail: {} }]);
  assert.equal(posta('franca@esempio.it').at(-1).tipo, 'email-cambiata', 'avviso al vecchio indirizzo');
  assert.equal((await franca.json('/api/io')).corpo.utente.email, 'gina@esempio.it');
  // si entra con la nuova email e la propria password; la password di chi non aveva confermato non vale più
  prova.avanti();
  assert.equal((await nuovo().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'gina@esempio.it', password: PASSWORD } })).status, 200);
  assert.equal((await nuovo().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'gina@esempio.it', password: PASSWORD_ALTRUI } })).status, 401);
});

test('cambio dell\'email: se l\'account non confermato viene confermato prima del codice, il cambio non si fa', async () => {
  prova.avanti();
  const { b, id } = await account('ivo@esempio.it', 'ivo');
  const idLuca = await nonConfermato('luca@esempio.it', 'luca');
  prova.avanti();
  assert.equal((await chiedi(b, 'luca@esempio.it')).status, 200);
  const codice = ultimoCodice('luca@esempio.it');
  await t.admin('UPDATE users SET email_verified = true WHERE id = $1', [idLuca]);
  const r = await conferma(b, 'luca@esempio.it', codice);
  assert.equal(r.status, 400, 'chi ha il codice giusto può sapere che l\'indirizzo è preso');
  assert.deepEqual(await righe(sql`SELECT email FROM users WHERE id = ${id}`), [{ email: 'ivo@esempio.it' }]);
  assert.deepEqual(await righeDi(idLuca), { sessions: 1, auth_accounts: 1, profiles: 1, consents: 3, users: 1 });
  assert.equal(posta('ivo@esempio.it').filter((m) => m.tipo === 'email-cambiata').length, 0);
});

test('cambio dell\'email: al più 5 codici all\'ora per lo stesso nuovo indirizzo, anche se è di un altro account', async () => {
  prova.avanti();
  const { b } = await account('carla@esempio.it', 'carla');
  await account('elena@esempio.it', 'elena');
  prova.avanti();
  const stati = [];
  for (let i = 0; i < 6; i++) stati.push((await chiedi(b, i % 2 ? 'Elena@Esempio.it' : 'elena@esempio.it')).status);
  assert.deepEqual(stati, [200, 200, 200, 200, 200, 429]);
  assert.equal((await chiedi(b, 'carla.altra@esempio.it')).status, 200, 'un altro indirizzo ha il suo conto');
});

test('cancellazione: via anche i codici del cambio dell\'email in sospeso (contengono il nuovo indirizzo)', async () => {
  prova.avanti();
  const { b, id } = await account('dario@esempio.it', 'dario');
  assert.equal((await chiedi(b, 'dario.nuovo@esempio.it')).status, 200);
  const inSospeso = sql`SELECT count(*)::int AS n FROM verifications WHERE identifier LIKE ${'%dario.nuovo@esempio.it'}`;
  assert.equal((await righe(inSospeso))[0].n, 1);
  assert.equal((await b.json('/api/io', { metodo: 'DELETE', corpo: { conferma: 'CANCELLA' } })).status, 200);
  assert.equal((await righe(inSospeso))[0].n, 0);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users WHERE id = ${id}`))[0].n, 0);
});

test('registro del server: nessun indirizzo email nelle prove del cambio', () => {
  assert.ok(prova.registro.length > 0);
  assert.ok(!/@esempio\.it/.test(JSON.stringify(prova.registro)), 'email nel registro');
});
