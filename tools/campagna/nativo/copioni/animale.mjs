// Il telefono di chi si siede: nome e scelta dell'animale (24) nella schermata vera, con i tocchi uno dopo l'altro.
// Uso: node animale.mjs <cartella>   → <id>.png per ogni animale scelto e punti.json con il centro di ognuno
import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { createRequire } from 'node:module';
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const { startDevServer } = await import('../../../../services/signal/src/dev-server.js'); const pw = createRequire(import.meta.url)('playwright');
const srv = await startDevServer({ port: 0 }), env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const b = await pw.chromium.launch({ env }), c = await b.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'it-IT' });
await c.addInitScript(() => localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', il: new Date().toISOString() })));
const p = await c.newPage(), r = await fetch(srv.url + '/api/tavoli', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }), { code } = await r.json();
await p.goto(`${srv.url}/#/t/${code}`); await p.waitForSelector('input[name="name"]'); await p.fill('input[name="name"]', 'Marta'); await p.waitForTimeout(600);
await p.screenshot({ path: join(OUT, 'ingresso.png') });
console.log((await p.locator('body').innerText()).slice(0, 600).replace(/\n+/g, ' / '), await p.locator('.scelta-animale').count());
const apre = p.locator('[data-act="scegli-animale"]'); if (!(await p.locator('.scelta-animale').first().isVisible().catch(() => false)) && await apre.count()){ await apre.first().click(); await p.waitForTimeout(500); }
const punti = {}; for (const e of await p.locator('.scelta-animale').all()){ const q = await e.boundingBox(); punti[await e.getAttribute('data-id')] = q; }
writeFileSync(join(OUT, 'punti.json'), JSON.stringify(punti)); await p.screenshot({ path: join(OUT, 'griglia.png') });
for (const id of (process.env.IDS || 'tartaruga,gufo,pulcino,lupo,scimmia,ape,volpe').split(',')){ const e = p.locator(`.scelta-animale[data-id="${id}"]`); if (!await e.count()) continue; await e.click(); await p.waitForTimeout(350); await p.screenshot({ path: join(OUT, id + '.png') }); }
await b.close(); process.exit(0);
