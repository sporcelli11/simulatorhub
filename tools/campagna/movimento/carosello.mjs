// Fotografa le 7 schede del carosello (1080×1350) da web/carosello.html.
import { createRequire } from 'node:module'; const { chromium } = createRequire('/home/user/simulatorhub/x.js')('playwright');
const out = process.argv[2] || 'out/carosello';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
for (let s = 1; s <= 7; s++) {
  await p.goto(`http://127.0.0.1:8123/carosello.html?s=${s}`); await p.waitForFunction(() => window.PRONTO);
  await p.screenshot({ path: `${out}/desco-carosello-${s}.png` });
}
await b.close();
