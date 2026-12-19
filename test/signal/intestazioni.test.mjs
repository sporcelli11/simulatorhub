// Il server di sviluppo manda alle pagine le intestazioni di apps/public/_headers (copiato in dist/ dalla build), come
// fanno gli «static assets» di Cloudflare in produzione: così ogni prova nel browser (tools/e2e) gira con la stessa
// Content-Security-Policy in sola segnalazione e una violazione compare nella console delle prove.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startDevServer, leggiIntestazioni } from '../../services/signal/src/dev-server.js';

test('leggiIntestazioni: il formato di _headers (percorsi, righe rientrate «Nome: valore», commenti)', () => {
  const regole = leggiIntestazioni('# commento\n/*\n  X-Uno: 1\n  X-Due: a: b\n\n/hub/*\n  X-Hub: si\n/esatto\n  X-Esatto: si\n');
  const per = (p) => Object.fromEntries(regole.filter((r) => r.re.test(p)).flatMap((r) => r.intestazioni));
  assert.deepEqual(per('/'), { 'X-Uno': '1', 'X-Due': 'a: b' });
  assert.deepEqual(per('/hub/'), { 'X-Uno': '1', 'X-Due': 'a: b', 'X-Hub': 'si' });
  assert.deepEqual(per('/esatto'), { 'X-Uno': '1', 'X-Due': 'a: b', 'X-Esatto': 'si' });
  assert.deepEqual(per('/esatto/altro'), { 'X-Uno': '1', 'X-Due': 'a: b' });
});

test('server di sviluppo: le pagine e i file hanno le intestazioni di dist/_headers; l’API e /health no', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'simhub-intestazioni-'));
  await mkdir(join(dist, 'hub'));
  await writeFile(join(dist, 'hub', 'index.html'), '<h1>tavolo</h1>');
  await writeFile(join(dist, 'browser-vecchio.js'), '/* */');
  await writeFile(join(dist, '_headers'), await readFile(new URL('../../apps/public/_headers', import.meta.url), 'utf8'));
  const srv = await startDevServer({ port: 0, dist, apiEnv: { APP_ENV: 'sviluppo' }, csp: '' });
  try {
    for (const p of ['/', '/hub/', '/browser-vecchio.js']){
      const r = await fetch(srv.url + p);
      assert.equal(r.status, 200, p);
      assert.match(r.headers.get('content-security-policy-report-only') || '', /script-src 'self'/, `${p}: CSP in sola segnalazione`);
      assert.equal(r.headers.get('x-frame-options'), 'DENY', p);
      assert.equal(r.headers.get('cache-control'), 'no-store', `${p}: in sviluppo niente cache`);
    }
    const api = await fetch(srv.url + '/api/stato');
    assert.equal(api.headers.get('content-security-policy-report-only'), null, 'l’API ha le sue intestazioni');
    assert.equal((await fetch(srv.url + '/health')).headers.get('content-security-policy-report-only'), null);
  } finally { await srv.close(); await rm(dist, { recursive: true }); }
});

test('server di sviluppo con csp «applica» (DESCO_CSP=applica): la stessa CSP, applicata davvero', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'simhub-applica-'));
  await mkdir(join(dist, 'hub')); await writeFile(join(dist, 'hub', 'index.html'), '<h1>tavolo</h1>');
  await writeFile(join(dist, '_headers'), await readFile(new URL('../../apps/public/_headers', import.meta.url), 'utf8'));
  const srv = await startDevServer({ port: 0, dist, csp: 'applica' });
  try {
    const r = await fetch(srv.url + '/');
    assert.match(r.headers.get('content-security-policy') || '', /script-src 'self'/);
    assert.equal(r.headers.get('content-security-policy-report-only'), null);
  } finally { await srv.close(); await rm(dist, { recursive: true }); }
});

test('server di sviluppo in HTTP: le fonti «https://host» della CSP valgono anche in http (Google Cast in locale)', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'simhub-http-'));
  await mkdir(join(dist, 'hub')); await writeFile(join(dist, 'hub', 'index.html'), '<h1>tavolo</h1>');
  const headers = await readFile(new URL('../../apps/public/_headers', import.meta.url), 'utf8');
  assert.match(headers, /script-src 'self' https:\/\/www\.gstatic\.com/, 'nel file (la produzione, in HTTPS) restano con https://');
  await writeFile(join(dist, '_headers'), headers);
  const srv = await startDevServer({ port: 0, dist, csp: '' });
  try {
    const r = await fetch(srv.url + '/');
    const csp = r.headers.get('content-security-policy') || '';
    assert.match(csp, /script-src 'self' www\.gstatic\.com challenges\.cloudflare\.com ajax\.googleapis\.com static\.cloudflareinsights\.com;/);
    assert.ok(!/https:\/\//.test(csp));
  } finally { await srv.close(); await rm(dist, { recursive: true }); }
});

test('server di sviluppo: senza dist/_headers le pagine si servono come prima', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'simhub-senza-'));
  await mkdir(join(dist, 'hub')); await writeFile(join(dist, 'hub', 'index.html'), '<h1>tavolo</h1>');
  const srv = await startDevServer({ port: 0, dist });
  try {
    const r = await fetch(srv.url + '/');
    assert.equal(await r.text(), '<h1>tavolo</h1>');
    assert.equal(r.headers.get('content-security-policy-report-only'), null);
  } finally { await srv.close(); await rm(dist, { recursive: true }); }
});
