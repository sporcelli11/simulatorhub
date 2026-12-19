// Prove delle rotte di base (/api/stato, /api/csp), dei mattoni (IP ridotto, registro senza dati personali, limiti),
// del montaggio nel Worker e nel server di sviluppo, e delle intestazioni delle pagine (apps/public/_headers).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apiPer } from '../../services/api/src/index.js';
import { creaApi } from '../../services/api/src/router.js';
import { ROTTE_BASE } from '../../services/api/src/rotte-base.js';
import { reteRidotta, improntaIp, ipDi } from '../../services/api/src/ip.js';
import { creaRegistro } from '../../services/api/src/registro.js';
import { limitatoreInMemoria, limitatoreWorkers } from '../../services/api/src/limiti.js';
import worker from '../../services/signal/src/worker.js';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const SITO = 'https://desco.example';

test('GET /api/stato: account spenti, nessun modo di entrare, versioni dei testi', async () => {
  const r = await apiPer('worker').fetch(new Request(`${SITO}/api/stato`), { APP_ENV: 'produzione', ACCOUNTS: 'spenti' });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.account, 'spenti');
  assert.equal(j.tavoli, 'liberi', 'G26: con gli account spenti i tavoli si aprono come prima');
  assert.deepEqual(j.accessi, []);
  assert.equal(j.consensi.etaMinima, 14);
  assert.deepEqual(j.password, { min: 8, max: 128 }, 'G27: almeno 8 (OWASP ASVS 5.0 6.2.1), con il controllo delle password rubate e il blocco dopo 10 errori');
});

test('GET /api/sveglia: rotta pubblica che usa il database (sveglia Neon); con gli account spenti 503 come le altre', async () => {
  const r = ROTTE_BASE.find((x) => x.percorso === '/api/sveglia');
  assert.deepEqual([r.metodo, r.permesso, r.limite, r.account], ['GET', 'pubblico', 'api', true]);
  const spenti = await apiPer('worker').fetch(new Request(`${SITO}/api/sveglia`), { APP_ENV: 'produzione', ACCOUNTS: 'spenti' });
  assert.equal(spenti.status, 503);
  assert.equal((await spenti.json()).errore, 'account-spenti');
});

test('POST /api/csp: accetta i due formati dei browser senza Origin, registra un riassunto senza dati personali', async () => {
  const righe = [];
  const api = creaApi({ rotte: ROTTE_BASE, scrivi: (r) => righe.push(JSON.parse(r)) });
  const env = { APP_ENV: 'produzione' };
  const vecchio = { 'csp-report': { 'document-uri': `${SITO}/hub/?email=a@b.it#/t/ABCDE`, 'violated-directive': 'script-src-elem', 'blocked-uri': 'https://cattivo.example/x.js?token=123' } };
  const r1 = await api.fetch(new Request(`${SITO}/api/csp`, { method: 'POST', body: JSON.stringify(vecchio), headers: { 'content-type': 'application/csp-report' } }), env);
  assert.equal(r1.status, 204);
  const nuovo = [{ type: 'csp-violation', body: { documentURL: `${SITO}/hub/`, effectiveDirective: 'img-src', blockedURL: 'https://immagini.example/a.png', disposition: 'report' } }];
  const r2 = await api.fetch(new Request(`${SITO}/api/csp`, { method: 'POST', body: JSON.stringify(nuovo), headers: { 'content-type': 'application/reports+json' } }), env);
  assert.equal(r2.status, 204);
  const voci = righe.filter((x) => x.evento === 'csp-violazione');
  assert.deepEqual(voci.map((v) => [v.direttiva, v.bloccato, v.pagina]), [['script-src-elem', 'https://cattivo.example', '/hub/'], ['img-src', 'https://immagini.example', '/hub/']]);
  assert.ok(!JSON.stringify(voci).includes('token=') && !JSON.stringify(voci).includes('a@b.it'));
  const altro = await api.fetch(new Request(`${SITO}/api/csp`, { method: 'POST', body: 'x', headers: { 'content-type': 'text/plain' } }), env);
  assert.equal(altro.status, 415);
});

test('IP: rete ridotta (/24, /48), impronta con chiave di 32 cifre, CF-Connecting-IP nel Worker, connessione in Node', async () => {
  assert.equal(reteRidotta('203.0.113.77'), '203.0.113.0/24');
  assert.equal(reteRidotta('::ffff:203.0.113.77'), '203.0.113.0/24');
  assert.equal(reteRidotta('2001:db8:1:2::5'), '2001:db8:1::/48');
  assert.equal(reteRidotta('2001:0db8:0001:0002:0003:0004:0005:0006'), '2001:db8:1::/48');
  assert.equal(reteRidotta('2001:db8::1'), '2001:db8:0::/48');
  const a = await improntaIp('203.0.113.77', 'segreto-uno'), b = await improntaIp('203.0.113.5', 'segreto-uno'), c = await improntaIp('203.0.113.77', 'segreto-due');
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(a, b);                     // stessa rete /24
  assert.notEqual(a, c);                  // chiave diversa
  const r = new Request(SITO, { headers: { 'cf-connecting-ip': '198.51.100.9', 'x-forwarded-for': '1.2.3.4' } });
  assert.equal(ipDi(r), '198.51.100.9');
  assert.equal(ipDi(r, { ip: '127.0.0.1' }), '127.0.0.1');
});

test('registro: una riga JSON; email, password, token, cookie e IP oscurati anche se passati per sbaglio', () => {
  const righe = [];
  const log = creaRegistro({ scrivi: (r) => righe.push(r) }).figlio({ rif: 'abc' });
  log.info('prova', { email: 'a@b.it', password: 'x', dati: { token: 't', cookie: 'c', ip: '1.2.3.4', gioco: 'scopa' } });
  const v = JSON.parse(righe[0]);
  assert.equal(v.evento, 'prova'); assert.equal(v.rif, 'abc'); assert.equal(v.livello, 'info');
  assert.equal(v.dati.gioco, 'scopa');
  assert.ok(!/a@b\.it|"x"|1\.2\.3\.4/.test(righe[0]));
});

test('limiti: finestra scorrevole in memoria; binding dei Workers', async () => {
  let t = 0;
  const l = limitatoreInMemoria({ limite: 2, periodoMs: 1000, adesso: () => t });
  assert.deepEqual([await l.prova('a'), await l.prova('a'), await l.prova('a'), await l.prova('b')], [true, true, false, true]);
  t = 1001;
  assert.equal(await l.prova('a'), true);
  const chiavi = [];
  const w = limitatoreWorkers({ limit: async ({ key }) => { chiavi.push(key); return { success: chiavi.length < 2 }; } });
  assert.deepEqual([await w.prova('x'), await w.prova('y')], [true, false]);
  assert.deepEqual(chiavi, ['x', 'y']);
});

test('Worker: /api/ va all\'API (JSON e intestazioni), /api/tavoli resta ai tavoli, /health e le pagine come prima; intestazioni di sicurezza sulle risposte del Worker', async () => {
  const calls = [];
  const env = {
    APP_ENV: 'produzione', ACCOUNTS: 'spenti',
    TABLES: { idFromName: (n) => n, get: () => ({ fetch: async () => { calls.push('tavolo'); return new Response('{"code":"ABCDE"}', { status: 201 }); } }) },
    ASSETS: { fetch: async (r) => { calls.push(`pagina ${new URL(r.url).pathname}`); return new Response('pagina'); } },
  };
  const stato = await worker.fetch(new Request(`${SITO}/api/stato`), env, {});
  assert.equal(stato.status, 200);
  assert.equal((await stato.json()).account, 'spenti');
  assert.equal(stato.headers.get('x-content-type-options'), 'nosniff');
  const io = await worker.fetch(new Request(`${SITO}/api/io`), env, {});
  assert.equal(io.status, 503);                       // account spenti: «account non ancora attivi»
  assert.equal((await io.json()).errore, 'account-spenti');
  assert.equal((await worker.fetch(new Request(`${SITO}/api/auth/delete-user`, { method: 'POST' }), env, {})).status, 404);   // fuori dall'elenco
  assert.equal((await worker.fetch(new Request(`${SITO}/api/tavoli`, { method: 'POST', headers: { origin: SITO } }), env, {})).status, 201);
  const salute = await worker.fetch(new Request(`${SITO}/health`), env, {});
  assert.equal(await salute.text(), 'ok');
  const pagina = await worker.fetch(new Request(`${SITO}/hub/`), env, {});
  assert.deepEqual(calls, ['tavolo', 'pagina /hub/']);
  // le risposte scritte dal Worker hanno le intestazioni di sicurezza; le pagine le prendono da _headers (qui il finto
  // ASSETS non le mette, e il Worker non le tocca)
  const vietata = await worker.fetch(new Request(`${SITO}/api/tavoli`, { method: 'POST', headers: { origin: 'https://altro.example' } }), env, {});
  for (const r of [salute, vietata]){
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('x-frame-options'), 'DENY');
    assert.match(r.headers.get('strict-transport-security'), /max-age=31536000/);
  }
  assert.equal(vietata.status, 403);
  assert.equal(salute.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal(pagina.headers.get('x-frame-options'), null);
  const locale = await worker.fetch(new Request('http://127.0.0.1:8787/health'), env, {});
  assert.equal(locale.headers.get('strict-transport-security'), null);   // HSTS solo in https
});

test('server di sviluppo: /api/stato risponde con le intestazioni; i tavoli e le pagine come prima', async () => {
  const srv = await startDevServer({ port: 0, apiEnv: { APP_ENV: 'sviluppo' } });
  try {
    const r = await fetch(`${srv.url}/api/stato`);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).account, 'spenti');
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.equal(r.headers.get('x-frame-options'), 'DENY');
    const csrf = await fetch(`${srv.url}/api/csp`, { method: 'POST', body: '{}', headers: { 'content-type': 'text/plain' } });
    assert.equal(csrf.status, 415);
    const t = await fetch(`${srv.url}/api/tavoli`, { method: 'POST' });
    assert.equal(t.status, 201);
    assert.match((await t.json()).code, /^[A-Z]{5}$/);
    assert.equal((await fetch(`${srv.url}/api/niente`)).status, 404);
  } finally { await srv.close(); }
});

test('pagine: _headers con CSP (in sola segnalazione, raccolta su /api/csp), HSTS, frame-ancestors, script solo dal sito', () => {
  const testo = readFileSync(new URL('../../apps/public/_headers', import.meta.url), 'utf8');
  const righe = Object.fromEntries(testo.split('\n').filter((r) => /^\s+\S+:/.test(r)).map((r) => { const i = r.indexOf(':'); return [r.slice(0, i).trim().toLowerCase(), r.slice(i + 1).trim()]; }));
  const csp = righe['content-security-policy-report-only'];
  assert.ok(csp, 'CSP in sola segnalazione');
  const dir = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  // Google Cast (cast.js; ajax.googleapis per il ricevitore) e Turnstile (conto.js). Mai Cloudflare Web Analytics (G28)
  assert.deepEqual(dir['script-src'], ["'self'", 'https://www.gstatic.com', 'https://challenges.cloudflare.com', 'https://ajax.googleapis.com']);
  // la CSP applicata, solo per gli script: Web Analytics (static.cloudflareinsights.com) non parte
  // (solo il blocco «/*»: più sotto /admin/* ha la sua)
  const blocco = testo.split(/\n\s*\n/).find((b) => /^\/\*$/m.test(b));
  const riga = blocco.split('\n').find((r) => /^\s+Content-Security-Policy:/.test(r)).split(/:(.*)/s)[1].trim();
  const applicata = Object.fromEntries(riga.split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  assert.deepEqual(applicata['script-src'], dir['script-src']);
  assert.deepEqual(applicata['object-src'], ["'none'"]);
  assert.ok(!riga.includes('cloudflareinsights'));
  assert.deepEqual(dir['object-src'], ["'none'"]);
  assert.deepEqual(dir['frame-ancestors'], ["'none'"]);
  assert.deepEqual(dir['report-uri'], ['/api/csp']);
  assert.ok(dir['img-src'].includes('data:'));            // dorsi delle carte in SVG dentro il CSS
  assert.match(righe['strict-transport-security'], /max-age=31536000/);
  assert.equal(righe['x-frame-options'], 'DENY');
  assert.equal(righe['x-content-type-options'], 'nosniff');
  assert.match(righe['reporting-endpoints'], /csp="\/api\/csp"/);
  for (const r of testo.split('\n')) assert.ok(r.length <= 2000, 'righe di _headers al più 2000 caratteri (limite di Cloudflare)');
});
