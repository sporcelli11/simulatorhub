// Fotografa caroselli e storie: node tavole.mjs <cartella d'uscita> [id,id…]. Prima prende dalle registrazioni i
// fotogrammi elencati in tavole.json («scatti»: registrazione, schermo, ora della partita).
import { createRequire } from 'node:module'; import { readFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs'; import { join } from 'node:path';
const { chromium } = createRequire('/opt/node-tools/node_modules/x.js')('playwright'), OUT = process.argv[2], solo = process.argv[3]?.split(','), P = process.env.PORTA || 8123;
const J = JSON.parse(readFileSync('tavole.json', 'utf8')); mkdirSync('scatti', { recursive: true });
for (const [nome, [reg, schermo, t]] of Object.entries(J.scatti)){ const q = JSON.parse(readFileSync(`reg/${reg}/meta.json`)).schermi[schermo]; let f = q[0]; for (const x of q) if (x.t <= t) f = x; copyFileSync(`reg/${reg}/${schermo}/${f.file}`, `scatti/${nome}.jpg`); }
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k))), b = await chromium.launch({ env });
for (const [id, d] of Object.entries(J)){ if (id === 'scatti' || (solo && !solo.includes(id))) continue; const dir = join(OUT, id); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  await Promise.all(d.tavole.map(async (x, n) => { const p = await b.newPage({ viewport: { width: d.formato[0], height: d.formato[1] } }); p.on('pageerror', (e) => console.log('ERRORE', id, n, e.message)); await p.goto(`http://127.0.0.1:${P}/tavole.html?id=${id}&n=${n}`); await p.waitForFunction('window.PRONTO'); if (/MANCA/.test(await p.title())) console.log(id, n, await p.title());
    await p.screenshot({ path: join(dir, `${String(n + 1).padStart(2, '0')}${x.nome ? '-' + x.nome : ''}.png`) }); await p.close(); })); console.log(id, d.tavole.length); }
await b.close();
