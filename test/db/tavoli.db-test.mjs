// G26 con un account vero (npm run test:db): per aprire un tavolo con gli amici servono un account confermato e i
// consensi di oggi; il proprietario resta solo nel tavolo, torna capotavola e riprende il posto da un altro
// dispositivo; «Esci da tutti i dispositivi» (/api/auth/revoke-sessions). Server di sviluppo con Postgres.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { WebSocket } from 'ws';
import { createServer } from 'node:net';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, ultimoCodice, consensi, GETTONE_PROVA } from './aiuto-api.mjs';
import { utenteDelTavolo } from '../../services/api/src/sessione-tavolo.js';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { postaInviata } from '../../services/api/src/email.js';

const fetchVero = globalThis.fetch;
let t, esterni, prova, env;
test.before(async () => {
  t = await databaseDiProva();
  esterni = servizioEsterni();
  prova = apiDiProva(esterni);
  env = envProva(t.urlApp);
});
test.after(async () => { prova?.ripristina(); await t?.chiudi(); });

const righe = async (q) => (await q.execute(t.dbApp)).rows;
const cookieDi = (b) => [...b.cookie].map(([k, v]) => `${k}=${v}`).join('; ');

async function registra(email, username){
  prova.avanti();
  const b = new Browser(prova.api, env);
  assert.equal((await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email, password: 'una frase lunga e mia', username, consensi, turnstile: GETTONE_PROVA } })).status, 200);
  assert.equal((await b.json('/api/auth/email-otp/verify-email', { metodo: 'POST', corpo: { email, otp: ultimoCodice(email) } })).status, 200);
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = ${email}`);
  return { id, b };
}

test('aprire un tavolo: account confermato con i consensi di oggi (opzione consensi); senza consensi è un ospite', async () => {
  const { id, b } = await registra('anna@esempio.it', 'anna');
  const req = (cookie) => new Request('http://localhost:8787/api/tavoli', { method: 'POST', headers: { origin: 'http://localhost:8787', cookie } });
  assert.equal((await utenteDelTavolo(req(cookieDi(b)), env, { runtime: 'node', consensi: true }))?.id, id);
  await righe(sql`UPDATE consents SET withdrawn_at = now() WHERE user_id = ${id} AND kind = 'termini'`);
  assert.equal(await utenteDelTavolo(req(cookieDi(b)), env, { runtime: 'node', consensi: true }), null, 'senza i consensi non apre tavoli');
  assert.equal((await utenteDelTavolo(req(cookieDi(b)), env, { runtime: 'node' }))?.id, id, 'ma al tavolo gioca con il suo account, come prima');
});

test('«Esci da tutti i dispositivi»: /api/auth/revoke-sessions chiude tutte le sessioni, anche questa', async () => {
  const { id, b } = await registra('bea@esempio.it', 'bea');
  const altro = new Browser(prova.api, env);
  assert.equal((await altro.json('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: 'bea@esempio.it', password: 'una frase lunga e mia' } })).status, 200);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM sessions WHERE user_id = ${id}`))[0].n, 2);
  const r = await b.json('/api/auth/revoke-sessions', { metodo: 'POST', corpo: {} });
  assert.equal(r.status, 200); assert.deepEqual(r.corpo, { status: true });
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM sessions WHERE user_id = ${id}`))[0].n, 0);
  assert.equal(b.cookie.size, 0, 'il cookie di questo dispositivo è tolto');
  assert.equal((await altro.json('/api/io')).status, 401, 'anche l’altro dispositivo è fuori');
  assert.equal((await new Browser(prova.api, env).json('/api/auth/revoke-sessions', { metodo: 'POST', corpo: {} })).status, 401, 'senza sessione no');
});

test('server di sviluppo con TAVOLI_APERTURA=account: Dora apre un tavolo con gli amici, torna capotavola, riprende il posto dal tablet', async () => {
  const porta = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const sito = `http://127.0.0.1:${porta}`;
  const apiEnv = { APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', AUTH_URL: sito, AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz', DATABASE_URL: t.urlApp, EMAIL_PROVIDER: 'registro', HIBP: 'spento' };
  const srv = await startDevServer({ port: porta, apiEnv });
  const aperti = [];
  try {
    const stato = await (await fetchVero(`${sito}/api/stato`)).json();
    assert.equal(stato.tavoli, 'account');
    const jar = new Map();
    const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    const chiedi = async (percorso, corpo) => {
      const r = await fetchVero(sito + percorso, { method: corpo ? 'POST' : 'GET', headers: { origin: sito, 'content-type': 'application/json', cookie: cookie() }, body: corpo && JSON.stringify(corpo) });
      for (const c of r.headers.getSetCookie()){ const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
      return r;
    };
    // ospite: con gli amici no, contro il computer sì (da solo)
    const ospite = await fetchVero(`${sito}/api/tavoli`, { method: 'POST', headers: { origin: sito } });
    assert.equal(ospite.status, 401); assert.deepEqual(await ospite.json(), { error: 'serve-account' });
    assert.equal((await chiedi('/api/auth/sign-up/email', { email: 'dora@esempio.it', password: 'una frase lunga e mia', username: 'dora', consensi })).status, 200);
    let posta;
    for (let i = 0; i < 100 && !(posta = postaInviata.findLast((m) => m.a === 'dora@esempio.it' && m.tipo === 'email-verification')); i++) await new Promise((ok) => setTimeout(ok, 20));
    // non ancora confermata: niente tavolo con gli amici
    assert.equal((await chiedi('/api/tavoli', {})).status, 401);
    assert.equal((await chiedi('/api/auth/email-otp/verify-email', { email: 'dora@esempio.it', otp: posta.testo.match(/\b(\d{6})\b/)[1] })).status, 200);
    const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = 'dora@esempio.it'`);
    const r = await chiedi('/api/tavoli', { modo: 'amici' });
    assert.equal(r.status, 201);
    const { code } = await r.json();
    const tavolo = srv.tables.get(code).table;
    assert.equal(tavolo.proprietario, id); assert.equal(tavolo.solo, undefined);

    const apri = async (conCookie) => {
      const ws = new WebSocket(`${sito.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`, { origin: sito, headers: conCookie ? { cookie: cookie() } : {} });
      const got = []; let sveglia = null;
      ws.on('message', (d) => { got.push(JSON.parse(d.toString())); sveglia?.(); });
      await new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); });
      aperti.push(ws);
      const until = async (pred, ms = 5000) => { const fine = Date.now() + ms; for (;;){ const x = got.findLast(pred); if (x) return x; if (Date.now() > fine) throw new Error('attesa scaduta'); await new Promise((ok) => { sveglia = ok; setTimeout(ok, 50); }); } };
      return { ws, got, until, send: (m) => ws.send(JSON.stringify(m)) };
    };
    // un amico arriva prima: è capotavola finché Dora non si presenta
    const amico = await apri(false);
    amico.send({ t: 'ciao', name: 'Ugo', key: 'u'.repeat(32) });
    assert.equal((await amico.until((m) => m.me?.name === 'Ugo')).me.capo, true);
    const telefono = await apri(true);
    telefono.send({ t: 'ciao', name: 'Dora', key: 'd'.repeat(32) });
    assert.equal((await telefono.until((m) => m.me?.name === 'Dora')).me.capo, true, 'la proprietaria è la capotavola');
    await amico.until((m) => m.me?.capo === false);
    telefono.send({ t: 'gioco', game: 'briscola' }); telefono.send({ t: 'via' });
    await telefono.until((m) => m.table?.phase === 'partita' && m.view);
    // il telefono si spegne; dal tablet con lo stesso account riprende il posto senza codice del posto
    telefono.ws.terminate();
    await amico.until((m) => m.table?.members.find((x) => x.name === 'Dora')?.on === false);
    const tablet = await apri(true);
    tablet.send({ t: 'ciao', name: 'Dora', key: 't'.repeat(32) });
    const s = await tablet.until((m) => m.me?.name === 'Dora');
    assert.equal(s.me.seat != null, true, 'seduta al suo posto');
    assert.equal(s.view.hand.length > 0, true, 'con le sue carte');
    assert.equal(s.me.capo, true);
    assert.ok(![...amico.got, ...tablet.got, ...telefono.got].some((m) => JSON.stringify(m).includes(id)), 'l’id dell’account non esce mai');
    // un ospite contro il computer: tavolo da solo
    const solo = await fetchVero(`${sito}/api/tavoli`, { method: 'POST', headers: { origin: sito }, body: '{"modo":"computer"}' });
    assert.equal(solo.status, 201);
    const t2 = srv.tables.get((await solo.json()).code).table;
    assert.equal(t2.solo, true); assert.equal(t2.proprietario, undefined);
  } finally { for (const w of aperti) w.terminate(); await srv.close(); }
});
