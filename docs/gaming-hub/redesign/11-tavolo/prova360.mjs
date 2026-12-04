// Prova a 360×640 del disegno del telefono (stesse regole, misure del §5 per 360): sovrapposizioni e tagli.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const dir = process.argv[2];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
await p.goto(pathToFileURL(join(dir, 'prototipo.html')).href); await p.evaluate(() => document.fonts.ready);
await p.addStyleTag({ content: `.cornice-tel,.tel{width:360px!important;height:640px!important}
.tel .barra{height:58px;padding-top:12px}.tel .tondo48{width:46px;height:46px}.tel .barra .gioco{font-size:24px}
.tel .pedina:not(.mini){width:36px;height:36px;font-size:18px}.tel .caselle{gap:6px}.tel .caselle,.tel .caselle .carta{--cw:56px!important}
.tel .mano{--cw:84px}.tel .mano .carta{--cw:84px!important}.tel .mano.due-file .carta{--cw:57px!important}
.tel .cassetto{gap:10px;padding:10px 0 14px}.tel .nastro{padding:10px 24px;font-size:20px}.tel .targhetta{font-size:13px}
.tel .combinazione .carta{--cw:40px!important}.tel .combinazione{--cw:40px!important;--passo:13px!important}
.tel .scarti{--passo:9px!important}.tel .dock:not(.sorgente) .mazzo .carta{--cw:36px!important}.tel .dock{padding-right:4px}
.tel .tappeto{padding:8px;gap:6px}.tel .posto{display:grid;grid-template-columns:auto auto;column-gap:5px;row-gap:3px;align-items:center}
.tel .posto .posto-testo{display:contents}.tel .posto .conti{grid-column:1 / span 2;justify-self:center}
.tel .targhetta{padding:2px 6px 2px 5px}
.tel .t-combinazioni{grid-template-rows:auto minmax(0,1fr) minmax(0,1fr) auto}
.tel .meta{flex-direction:column;gap:4px;padding:6px 8px;overflow:auto}
.tel .meta-testa{flex-direction:row;width:auto;gap:6px;padding:0;font-size:14px}
.tel .meta-testa .pedina.mini{width:18px;height:18px;font-size:10px}.tel .meta-testa .pozzetto .ico{width:18px;height:18px}` });
await p.waitForTimeout(200);
const r = await p.evaluate(() => [...document.querySelectorAll('.tel')].map((f) => {
  const F = f.getBoundingClientRect(); const R = (e) => e.getBoundingClientRect();
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const z = [...f.querySelectorAll('.tappeto [data-zona]')]; const pr = [];
  for (let i = 0; i < z.length; i++) for (let j = i + 1; j < z.length; j++){ const x = inter(R(z[i]), R(z[j])); if (x > 4) pr.push(`${z[i].dataset.zona}/${z[j].dataset.zona} ${Math.round(x)}`); }
  for (const e of f.querySelectorAll('.carta,.pedina,.targhetta,.conti,.nastro')){ const a = R(e); if (a.bottom > F.bottom + .5 || a.right > F.right + .5 || a.left < F.left - .5) pr.push('fuori: ' + e.className.slice(0, 30)); }
  const t = f.querySelector('.tappeto'); const c = f.querySelector('.centro .caselle, .meta');
  return { gioco: f.dataset.gioco, tappetoAlto: Math.round(R(t).height), centroAlto: Math.round(R(f.querySelector('.centro, .meta.m-b')).height), carte: [...f.querySelectorAll('.centro .carta')].map((e) => Math.round(R(e).width)), problemi: pr };
}));
console.log(JSON.stringify(r, null, 1));
const fr = await p.$$('.cornice-tel'); let k = 0; for (const e of fr) await e.screenshot({ path: join(dir, `script/prova360-${++k}.png`) });
await b.close();
