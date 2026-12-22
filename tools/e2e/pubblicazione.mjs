// Una pubblicazione a metà, come il 22/12/2026: la pagina nuova arriva, ma per qualche secondo il server non ha ancora
// un suo file (gli stili o il programma) e risponde 404 con le intestazioni di /assets/* («tienilo un anno»). Chi apre
// il sito in quel momento vede «Desco si sta aggiornando», mai la pagina senza grafica, e la pagina torna da sola.
// La cache è quella vera del browser: davanti al server di sviluppo c'è un passaggio che fa mancare il file.
//   npm run build && node tools/e2e/pubblicazione.mjs      (OUT=cartella per le schermate)
import { createRequire } from 'node:module';
import http from 'node:http';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const srv = await startDevServer({ port: 0 }), sotto = new URL(srv.url);
let manca = null, chiesti = 0;
const ponte = http.createServer((q, r) => {
  if (manca?.test(q.url)){ chiesti++; r.writeHead(404, { 'cache-control': 'public, max-age=31536000, immutable' }); return r.end(); }
  const su = http.request({ host: sotto.hostname, port: sotto.port, path: q.url, method: q.method, headers: q.headers }, (s) => { r.writeHead(s.statusCode, s.headers); s.pipe(r); });
  su.on('error', () => r.destroy()); q.pipe(su);
});
await new Promise((ok) => ponte.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${ponte.address().port}`, b = await pw.chromium.launch();
let esito = 0;
try {
  for (const [nome, file, dove, w] of [['stili', /^\/assets\/hub-.*\.css/, '/', 1366], ['stili-gioco', /^\/assets\/hub-.*\.css/, '/tombola', 390], ['programma', /^\/assets\/hub-.*\.js/, '/', 390]]){
    const c = await b.newContext({ viewport: { width: w, height: 800 }, locale: 'it-IT' }), p = await c.newPage();
    manca = file; chiesti = 0;
    await p.goto(base + dove); await p.waitForTimeout(400);
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/pubblicazione-${nome}.png` });
    assert.ok(await p.locator('#aggiorna').isVisible(), `${nome}: si vede l'avviso`);
    assert.equal(await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e?.id; }), 'aggiorna', `${nome}: l'avviso copre la pagina`);
    // il file resta fuori ancora un po': il primo tentativo non basta
    await p.waitForTimeout(2200); manca = null;
    await p.waitForFunction(() => { const a = document.querySelector('#aggiorna'); return a && getComputedStyle(a).display === 'none' && !document.querySelector('#app[data-pronta]'); }, null, { timeout: 15000 });
    assert.ok(!await p.locator('#aggiorna').isVisible(), `${nome}: l'avviso va via`);
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/pubblicazione-${nome}-dopo.png` });
    // e chi torna più tardi non ritrova il «non c'è» nella cache
    await p.goto(base + dove); await p.waitForTimeout(500); assert.ok(!await p.locator('#aggiorna').isVisible(), `${nome}: la volta dopo`);
    console.log(`✓ ${nome} (${dove}, ${w} px): avviso, poi la pagina da sola; richieste a vuoto: ${chiesti}`);
    await c.close();
  }
  // un file che non torna più: al massimo pochi tentativi, mai ricariche senza fine
  const c = await b.newContext(), p = await c.newPage(); let pagine = 0; p.on('framenavigated', () => pagine++);
  manca = /^\/assets\/hub-.*\.css/; await p.goto(base + '/'); await p.waitForTimeout(8000);
  assert.equal(pagine, 1, 'nessuna ricarica finché il file manca'); console.log('✓ finché il file manca la pagina non si ricarica');
  console.log('OK: pubblicazione a metà');
} catch (e) { console.error(e); esito = 1; }
await b.close(); process.exit(esito);
