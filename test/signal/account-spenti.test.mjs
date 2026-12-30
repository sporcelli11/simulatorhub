// Account spenti (G39, piano gratuito di Cloudflare: 10 ms di calcolo a richiesta): il Worker e il tavolo rispondono da
// soli, senza caricare l'API degli account (Better Auth, zod, Postgres), nemmeno per chi ha ancora il cookie di prima.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const caricati = [];
registerHooks({ load(url, ctx, next){ caricati.push(url); return next(url, ctx); } });
const { default: worker } = await import('../../services/signal/src/worker.js');
const { Table } = await import('../../services/table/src/durable.js');

const SITO = 'https://desco.games';
const pesanti = () => caricati.filter((u) => /node_modules\/(better-auth|zod|kysely|pg)\/|services\/api\/src\/(index|servizi|catalogo|tavoli-registro|partite-tavolo|sessione-tavolo)\.js/.test(u));

/** Un Durable Object finto per codice, quanto basta per aprire un tavolo. */
function ambiente(vars = {}){
  const oggetti = new Map(), richieste = [];
  const env = { APP_ENV: 'produzione', ACCOUNTS: 'spenti', ...vars };
  env.TABLES = {
    idFromName: (n) => n,
    get(n){
      if (!oggetti.has(n)){
        const dati = new Map();
        const storage = { get: async (k) => dati.get(k), put: async (k, v) => { dati.set(k, structuredClone(v)); }, setAlarm: async () => {}, deleteAlarm: async () => {}, deleteAll: async () => dati.clear() };
        oggetti.set(n, new Table({ storage, getWebSockets: () => [] }, env));
      }
      return { fetch: (r) => { richieste.push(r); return oggetti.get(n).fetch(r); } };
    },
  };
  return { env, richieste };
}
const chiedi = (env, percorso, init = {}) => worker.fetch(new Request(SITO + percorso, init), env, {});

test('account spenti: /api/stato lo dice, quelle che le pagine chiamano rispondono 503, senza caricare l’API', async () => {
  const { env } = ambiente();
  const r = await chiedi(env, '/api/stato?v=1');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(await r.json(), { account: 'spenti', tavoli: 'liberi', accessi: [], turnstile: null });
  for (const [percorso, metodo] of [['/api/io', 'GET'], ['/api/catalogo', 'GET'], ['/api/classifiche', 'GET'], ['/api/errori', 'POST']]){
    const x = await chiedi(env, percorso, { method: metodo, headers: { origin: SITO } });
    assert.equal(x.status, 503, percorso);
    assert.equal((await x.json()).errore, 'account-spenti', percorso);
  }
  assert.ok(caricati.some((u) => u.endsWith('/services/signal/src/worker.js')), 'la prova vede davvero i moduli caricati');
  assert.deepEqual(pesanti(), []);
});

test('account spenti: un tavolo con gli amici si apre senza account, anche con il cookie di una sessione vecchia', async () => {
  const { env, richieste } = ambiente();
  for (const cookie of ['', '__Secure-tavolata.session_token=vecchio']){
    const r = await chiedi(env, '/api/tavoli', { method: 'POST', headers: { origin: SITO, 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify({ modo: 'amici' }) });
    assert.equal(r.status, 201, cookie || 'senza cookie');
    assert.match((await r.json()).code, /^[A-Z]{5}$/);
  }
  assert.equal(richieste.length >= 2, true);
  await new Promise((ok) => setTimeout(ok, 50));                // i lavori in sottofondo del tavolo
  assert.deepEqual(pesanti(), []);
});
