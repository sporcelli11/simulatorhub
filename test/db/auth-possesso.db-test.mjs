// Presa di possesso di un account NON confermato («pre-hijacking»), su Postgres vero (npm run test:db).
// Qualcuno registra l'email di un altro senza poterla confermare (G27: dopo la registrazione è dentro, ma le partite non
// contano finché l'email non è confermata). Quando il vero titolare dimostra di avere l'email (link della password
// nuova, Google o Apple con l'email verificata) l'account si tratta come nuovo: dell'altro non deve restare niente
// (sessioni, modi di entrare, password, dati personali, profilo, preferenze, consensi, link in sospeso).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, ultimoLink, datiRegistrazione, consensi, GETTONE_PROVA, entraCon, registraConLink } from './aiuto-api.mjs';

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
const VUOTO = { name: '', last_name: null, birth_date: null, nationality: null, city: null, image: null };

/** L'attaccante registra l'email della vittima con tutti i dati e i consensi: è dentro, ma l'email non è confermata
 *  (il link è andato alla vittima). → { id, ladro } (il browser dell'attaccante, ancora dentro) */
async function registraAlPostoDi(email){
  const ladro = nuovo();
  const r = await ladro.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: datiRegistrazione({ email, password: PASSWORD_LADRO, nome: 'Ladro', cognome: 'Furbo', citta: 'Altrove' }) });
  assert.equal(r.status, 200, JSON.stringify(r.corpo));
  const [u] = await righe(sql`SELECT id, email_verified, name, last_name FROM users WHERE email = ${email}`);
  assert.deepEqual({ v: u.email_verified, n: u.name, c: u.last_name }, { v: false, n: 'Ladro', c: 'Furbo' });
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM consents WHERE user_id = ${u.id}`))[0].n, 2);
  assert.ok(ultimoLink(email), 'il link della registrazione è andato alla vittima');
  assert.equal((await ladro.json('/api/io')).status, 200, 'dopo la registrazione si è dentro (G27)');
  return { id: u.id, ladro };
}

/** Tutto ciò che resta dell'account, per i controlli finali. */
async function fotografia(id){
  const [u] = await righe(sql`SELECT email_verified, name, last_name, birth_date, nationality, city, image FROM users WHERE id = ${id}`);
  const { email_verified, ...dati } = u;
  return {
    confermato: email_verified,
    dati,
    accessi: (await righe(sql`SELECT provider_id, password IS NOT NULL AS con_password FROM auth_accounts WHERE user_id = ${id} ORDER BY provider_id`)),
    sessioni: (await righe(sql`SELECT count(*)::int AS n FROM sessions WHERE user_id = ${id}`))[0].n,
    consensi: (await righe(sql`SELECT count(*)::int AS n FROM consents WHERE user_id = ${id}`))[0].n,
    profilo: (await righe(sql`SELECT display_name, avatar, language, preferences FROM profiles WHERE user_id = ${id}`))[0],
    link: (await righe(sql`SELECT count(*)::int AS n FROM verifications WHERE value = ${id} OR strpos(value, ${id}) > 0`))[0].n,
    partite: (await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE user_id = ${id}`))[0].n,
    statistiche: (await righe(sql`SELECT count(*)::int AS n FROM user_game_stats WHERE user_id = ${id}`))[0].n,
    eventi: (await righe(sql`SELECT kind, detail FROM security_events WHERE user_id = ${id} AND kind = 'presa_di_possesso'`)),
  };
}

/** Le porte dell'attaccante sono chiuse: la sua sessione è finita e la sua password non vale. */
async function porteChiuse(email, ladro){
  assert.equal((await ladro.json('/api/io')).status, 401, 'sessione del ladro');
  assert.equal((await nuovo().json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email, password: PASSWORD_LADRO } })).status, 401, 'password del ladro');
}

test('pre-dirottamento con Google: la vittima entra con Google, dell\'attaccante non resta niente', async () => {
  const { id, ladro } = await registraAlPostoDi('carlo@esempio.it');
  const vittima = nuovo();
  const r = await entraCon(vittima, esterni, 'google', { sub: 'g-carlo', email: 'carlo@esempio.it', email_verified: true, given_name: 'Carlo' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/', 'la vittima entra');
  const f = await fotografia(id);
  assert.equal(f.confermato, true);
  assert.deepEqual(f.dati, { ...VUOTO, name: 'Carlo' }, 'cognome, nascita, nazionalità e città del ladro spariscono');
  assert.deepEqual(f.accessi, [{ provider_id: 'google', con_password: false }], 'niente password del ladro');
  assert.equal(f.sessioni, 1, 'solo la sessione della vittima');
  assert.equal(f.consensi, 0, 'i consensi dati dal ladro non valgono');
  assert.deepEqual(f.profilo, { display_name: 'Carlo', avatar: 'pedina-rossa', language: 'it', preferences: {} });
  assert.equal(f.link, 0);
  assert.deepEqual({ p: f.partite, s: f.statistiche }, { p: 0, s: 0 });
  assert.deepEqual(f.eventi, [{ kind: 'presa_di_possesso', detail: { modo: 'google' } }]);
  // la vittima vede un account nuovo: consensi da dare e dati da completare, solo Google
  const io = await vittima.json('/api/io');
  assert.equal(io.status, 200);
  assert.deepEqual(io.corpo.consensiMancanti, ['privacy', 'termini']);
  assert.deepEqual(io.corpo.datiMancanti, ['cognome', 'nascita', 'sesso', 'nazionalita', 'citta']);
  assert.deepEqual(io.corpo.accessi, ['google']);
  assert.equal(io.corpo.profilo.nome, 'Carlo');
  await porteChiuse('carlo@esempio.it', ladro);
  // il link della registrazione del ladro (nella casella della vittima) non cambia più niente
  assert.equal((await nuovo().json(`/api/auth/verify-email?token=${ultimoLink('carlo@esempio.it')}`)).status, 200);
  assert.equal((await fotografia(id)).sessioni, 1, 'nessuna sessione nuova dal vecchio link');
  // e la prossima volta Google porta allo stesso account, senza altre prese di possesso
  const ancora = nuovo();
  assert.equal((await entraCon(ancora, esterni, 'google', { sub: 'g-carlo', email: 'carlo@esempio.it', email_verified: true, given_name: 'Carlo' })).headers.get('location'), '/');
  assert.equal((await ancora.json('/api/io')).corpo.utente.id, id);
  assert.equal((await fotografia(id)).eventi.length, 1);
});

test('pre-dirottamento con «Password dimenticata?»: il link riporta l\'account a zero, resta solo la password della vittima', async () => {
  const { id, ladro } = await registraAlPostoDi('nora@esempio.it');
  const vittima = nuovo();
  assert.equal((await vittima.json('/api/auth/request-password-reset', { metodo: 'POST', corpo: { email: 'nora@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  const gettone = ultimoLink('nora@esempio.it', 'nuova-password');
  assert.ok(gettone);
  // un link sbagliato non cambia niente (nessuno azzera un account in attesa di conferma senza il link vero)
  assert.equal((await nuovo().json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: 'nonvale1234567890', newPassword: 'la frase di nora' } })).status, 400);
  assert.equal((await fotografia(id)).dati.name, 'Ladro');
  assert.equal((await vittima.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: gettone, newPassword: 'la frase di nora' } })).status, 200);
  const f = await fotografia(id);
  assert.equal(f.confermato, true, 'chi ha il link ha dimostrato di avere l\'email');
  assert.deepEqual(f.dati, VUOTO);
  assert.deepEqual(f.accessi, [{ provider_id: 'credential', con_password: true }]);
  assert.equal(f.sessioni, 0, 'il ladro è fuori');
  assert.equal(f.consensi, 0);
  assert.equal(f.profilo.display_name, 'Giocatore');
  assert.equal(f.link, 0, 'il link usato non vale una seconda volta');
  assert.deepEqual(f.eventi, [{ kind: 'presa_di_possesso', detail: { modo: 'nuova-password' } }]);
  await porteChiuse('nora@esempio.it', ladro);
  assert.equal((await nuovo().json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: gettone, newPassword: 'un altra frase ancora' } })).status, 400, 'il link vale una volta sola');
  const b = nuovo();
  assert.equal((await b.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'nora@esempio.it', password: 'la frase di nora' } })).status, 200);
  const io = (await b.json('/api/io')).corpo;
  assert.deepEqual(io.consensiMancanti, ['privacy', 'termini']);
  assert.deepEqual(io.datiMancanti, ['nome', 'cognome', 'nascita', 'sesso', 'nazionalita', 'citta']);
  // prima di completare consensi e dati l'account non apre tavoli e non cambia il profilo
  assert.equal((await b.json('/api/io/profilo', { metodo: 'PATCH', corpo: { nome: 'Nora' } })).status, 403);
  assert.equal((await b.json('/api/io/consensi', { metodo: 'POST', corpo: consensi })).status, 200);
  assert.equal((await b.json('/api/io/anagrafica', { metodo: 'PATCH', corpo: { nome: 'Nora', cognome: 'Bianchi', nascita: '1985-02-03', sesso: 'femmina', nazionalita: 'IT', citta: 'Torino' } })).status, 200);
  assert.deepEqual((await b.json('/api/io')).corpo.datiMancanti, []);
});

test('il cambio d\'email chiesto dal ladro prima della presa di possesso non vale più dopo', async () => {
  const { id, ladro } = await registraAlPostoDi('pia@esempio.it');
  // il ladro chiede di spostare l'account su un suo indirizzo, ma non tocca ancora il link
  assert.equal((await ladro.json('/api/auth/change-email', { metodo: 'POST', corpo: { newEmail: 'ladro@altrove.it', password: PASSWORD_LADRO } })).status, 200);
  const linkLadro = ultimoLink('ladro@altrove.it');
  assert.ok(linkLadro);
  await new Promise((r) => setTimeout(r, 1100));     // il link ha l'ora al secondo: la presa di possesso viene dopo
  // la vittima riprende l'account con «Password dimenticata?»
  const vittima = nuovo();
  assert.equal((await vittima.json('/api/auth/request-password-reset', { metodo: 'POST', corpo: { email: 'pia@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await vittima.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: ultimoLink('pia@esempio.it', 'nuova-password'), newPassword: 'la frase di pia' } })).status, 200);
  // il ladro tocca il suo link: rifiutato, l'email resta quella della vittima
  const r = await nuovo().json(`/api/auth/verify-email?token=${linkLadro}`);
  assert.equal(r.status, 400);
  assert.equal(r.corpo.errore, 'link-scaduto');
  assert.deepEqual(await righe(sql`SELECT email, email_verified FROM users WHERE id = ${id}`), [{ email: 'pia@esempio.it', email_verified: true }]);
});

test('nessuna presa di possesso sugli account confermati: Google si aggiunge e la password nuova non azzera niente', async () => {
  const b = nuovo();
  await registraConLink(b, 'olga@esempio.it', { nome: 'Olga' });
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = 'olga@esempio.it'`);
  assert.equal((await entraCon(nuovo(), esterni, 'google', { sub: 'g-olga', email: 'olga@esempio.it', email_verified: true, given_name: 'Olga' })).headers.get('location'), '/');
  const c = nuovo();
  assert.equal((await c.json('/api/auth/request-password-reset', { metodo: 'POST', corpo: { email: 'olga@esempio.it', turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await c.json('/api/auth/reset-password', { metodo: 'POST', corpo: { token: ultimoLink('olga@esempio.it', 'nuova-password'), newPassword: 'una frase nuova di olga' } })).status, 200);
  const f = await fotografia(id);
  assert.equal(f.dati.name, 'Olga');
  assert.equal(f.dati.last_name, 'Rossi');
  assert.deepEqual(f.accessi.map((a) => a.provider_id), ['credential', 'google']);
  assert.equal(f.consensi, 2);
  assert.equal(f.sessioni, 0, 'la password nuova chiude tutte le sessioni');
  assert.deepEqual(f.eventi, []);
});
