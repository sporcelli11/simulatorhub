// Fotografa in PNG (sfondo trasparente) le 40 carte napoletane e il dorso disegnati dall'app: node carte.mjs <cartella>
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const REPO = '/home/user/simulatorhub/';
const require = createRequire(REPO + 'x.js'); const pw = require('playwright');
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '8131', '--bind', '127.0.0.1'], { cwd: REPO, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const b = await pw.chromium.launch({ env });
const p = await b.newPage({ viewport: { width: 2000, height: 1200 }, deviceScaleFactor: 1 });
await p.goto('http://127.0.0.1:8131/tools/campagna/movimento/carte.html');
await p.waitForFunction(() => window.pronte);
await p.waitForTimeout(500);
for (const el of await p.locator('.carta').all()){
  const id = await el.getAttribute('data-card');
  await el.screenshot({ path: `${OUT}/${id}.png`, omitBackground: true });
}
await b.close(); srv.kill(); process.exit(0);
