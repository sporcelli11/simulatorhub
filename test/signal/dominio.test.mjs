// Il dominio pubblico (richiesta di Sergio del 18/12/2026: il QR della TV portava ancora al vecchio indirizzo
// workers.dev). Con INDIRIZZO_PUBBLICO, solo nelle vars della produzione, le pagine chieste su un indirizzo
// *.workers.dev ricevono un 301 verso desco.games; staging, anteprime, sviluppo, API, WebSocket, file e ricevitore Cast
// restano dove sono (services/signal/src/worker.js, versoIlDominio). Prove pure, senza rete. Gli host delle prove sono
// finti: il nome vero del conto non serve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker, { versoIlDominio, paginaDelSito } from '../../services/signal/src/worker.js';

/** wrangler.jsonc senza commenti di riga e virgole finali (come test/api/ambienti.test.mjs). */
const conf = JSON.parse(readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8')
  .split(/\r?\n/).map((r) => r.replace(/(^|\s)\/\/.*$/, '')).join('\n').replace(/,(\s*[}\]])/g, '$1'));
const PROD = 'https://simulatorhub.esempio.workers.dev';
const STAGING = 'https://simulatorhub-staging.esempio.workers.dev';
const ANTEPRIMA = 'https://a1b2c3d4-simulatorhub.esempio.workers.dev';
const req = (url, init) => new Request(url, init);

function finto(vars){
  const pagine = [];
  const env = { ...vars, ASSETS: { fetch: async (r) => { pagine.push(new URL(r.url).pathname); return new Response('pagina'); } } };
  return { env, pagine };
}

test('wrangler.jsonc: INDIRIZZO_PUBBLICO è https://desco.games solo nella produzione (mai staging, sviluppo, anteprime)', () => {
  assert.equal(conf.vars.INDIRIZZO_PUBBLICO, 'https://desco.games');
  for (const [nome, c] of [['staging', conf.env.staging], ['sviluppo', conf.env.sviluppo], ['anteprime', conf.previews]])
    assert.equal(c.vars?.INDIRIZZO_PUBBLICO, undefined, `${nome}: niente rimando al dominio`);
});

test('produzione su workers.dev: le pagine ricevono un 301 verso lo stesso percorso e la stessa query su desco.games', async () => {
  const { env, pagine } = finto(conf.vars);
  for (const [percorso, dove] of [['/', 'https://desco.games/'], ['/hub/', 'https://desco.games/hub/'], ['/index.html', 'https://desco.games/index.html'],
    ['/?x=1&y=2', 'https://desco.games/?x=1&y=2'], ['/hub/?ricevitore=altro', 'https://desco.games/hub/?ricevitore=altro']]){
    const r = await worker.fetch(req(PROD + percorso), env, {});
    assert.equal(r.status, 301, percorso);
    assert.equal(r.headers.get('location'), dove, percorso);
    assert.equal(r.headers.get('cache-control'), 'no-store', 'il browser non tiene il rimando: si può togliere con un rilascio');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff', 'le risposte del Worker hanno le intestazioni di sicurezza');
  }
  const testa = await worker.fetch(req(PROD + '/hub/', { method: 'HEAD' }), env, {});
  assert.equal(testa.status, 301);
  assert.deepEqual(pagine, [], 'nessuna pagina servita dal vecchio indirizzo');
});

test('produzione su workers.dev: API, /health, WebSocket, file, ricevitore Cast e app Android restano sul vecchio indirizzo', async () => {
  // qui conta la strada, non gli account: con ACCOUNTS=accesi e senza i segreti veri l'API risponderebbe 503 (i controlli
  // della configurazione accesa sono in test/api/config.test.mjs e test/api/ambienti.test.mjs)
  const { env, pagine } = finto({ ...conf.vars, ACCOUNTS: 'spenti' });
  const stato = await worker.fetch(req(PROD + '/api/stato'), env, {});
  assert.equal(stato.status, 200, '/api/ resta all’API');
  assert.equal((await stato.json()).account, 'spenti');
  assert.equal(await (await worker.fetch(req(PROD + '/health'), env, {})).text(), 'ok');
  for (const p of ['/assets/main-abc123.js', '/sw.js', '/manifest.webmanifest', '/icon-192.png', '/hub/style.css', '/?ricevitore=cast', '/ws/corto'])
    assert.equal((await worker.fetch(req(PROD + p), env, {})).status, 200, p);
  const app = await worker.fetch(req(PROD + '/', { headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile DescoApp/1.4' } }), env, {});
  assert.equal(app.status, 200, 'l’app Android aprirebbe desco.games nel browser');
  assert.deepEqual(pagine, ['/assets/main-abc123.js', '/sw.js', '/manifest.webmanifest', '/icon-192.png', '/hub/style.css', '/hub/', '/ws/corto', '/hub/']);
  // un 301 non c'è nemmeno per un WebSocket o un POST su un percorso di pagina
  assert.equal(versoIlDominio(req(PROD + '/', { headers: { upgrade: 'websocket' } }), conf.vars), null);
  assert.equal(versoIlDominio(req(PROD + '/', { method: 'POST' }), conf.vars), null);
  assert.equal(versoIlDominio(req(PROD + '/api/tavoli/ABCDE'), conf.vars), null);
  assert.equal(versoIlDominio(req(PROD + '/api/tavoli/ABCDE/ws', { headers: { upgrade: 'websocket' } }), conf.vars), null);
});

test('staging, anteprime, sviluppo e il dominio stesso: nessun 301', async () => {
  for (const [sito, vars] of [[STAGING, conf.env.staging.vars], [ANTEPRIMA, conf.previews.vars], ['http://127.0.0.1:8787', conf.env.sviluppo.vars],
    ['http://localhost:8787', conf.vars], ['https://desco.games', conf.vars], ['https://www.desco.games', conf.vars]]){
    const { env, pagine } = finto(vars);
    const r = await worker.fetch(req(`${sito}/`), env, {});
    assert.equal(r.status, 200, sito);
    assert.deepEqual(pagine, ['/hub/'], sito);
  }
  // l'indirizzo dello staging con le vars della produzione (non succede, ma il rimando vale solo per i *.workers.dev)
  assert.equal(versoIlDominio(req('https://desco.games/'), conf.vars), null);
  assert.equal(versoIlDominio(req(PROD + '/'), {}), null, 'senza la variabile niente rimando');
  assert.equal(versoIlDominio(req(PROD + '/'), { INDIRIZZO_PUBBLICO: 'non è un indirizzo' }), null);
});

test('paginaDelSito: le pagine sì; file, API, WebSocket e percorsi nascosti no', () => {
  for (const p of ['/', '/hub/', '/index.html', '/hub/index.html', '/screen/', '/controller/', '/qualcosa']) assert.equal(paginaDelSito(p), true, p);
  for (const p of ['/api', '/api/', '/api/stato', '/ws', '/ws/AAAA', '/health', '/sw.js', '/assets/a-1.js', '/favicon.svg',
    '/manifest.webmanifest', '/.well-known/assetlinks.json', '/.well-known/']) assert.equal(paginaDelSito(p), false, p);
});
