// Il calendario in PDF e in immagine per ogni canale, dal calendario.json di pacchetto.py.
//   node tools/campagna/nativo/calendario.mjs <cartella-di-lavoro>
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const dir = process.argv[2], cal = JSON.parse(readFileSync(`${dir}/calendario.json`, 'utf8'));
const b = await chromium.launch(), LUNGO = { lun: 'lunedì', mar: 'martedì', mer: 'mercoledì', gio: 'giovedì', ven: 'venerdì', sab: 'sabato', dom: 'domenica' };
const font = readFileSync(new URL('../../../node_modules/@fontsource-variable/parkinsans/files/parkinsans-latin-wght-normal.woff2', import.meta.url));
for (const [canale, v] of Object.entries(cal)) {
  const p = await b.newPage({ viewport: { width: 1240, height: 1000 }, deviceScaleFactor: 1.5 });
  const mini = f => `data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(f).toString('base64')}`;
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:P;src:url(data:font/woff2;base64,${font.toString('base64')});font-weight:300 800}
*{box-sizing:border-box;margin:0}body{font:500 17px P,sans-serif;background:#09322A;color:#FFF8EA;padding:44px 40px;-webkit-print-color-adjust:exact}
h1{font-size:44px;font-weight:800}h1 b{color:#F5B335}p{margin:6px 0 26px;opacity:.85;font-size:19px}
main{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}
article{background:#12473B;border-radius:18px;padding:12px;break-inside:avoid;display:flex;flex-direction:column;gap:8px}
article div{height:226px;border-radius:10px;background:#0002 center/contain no-repeat}
time{color:#F5B335;font-weight:700}h2{font-size:18px;line-height:1.2;font-weight:700}small{font-size:14px;opacity:.8}
</style><h1>Desco su <b>${canale}</b></h1><p>${v.length} uscite, dal 23 dicembre al 19 gennaio. Il numero è quello della cartella nello zip.</p><main>${v.map(x => `<article><div style="background-image:url(${mini(x.img)})"></div><time>${LUNGO[x.quando.slice(0, 3)]} ${x.quando.slice(4)}, ${x.ora}</time><h2>${x.n}. ${x.titolo}</h2><small>${x.tipo}${x.k > 1 ? `, ${x.k} immagini` : ''}</small></article>`).join('')}</main>`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${dir}/calendario-${canale}.png`, fullPage: true });
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.pdf({ path: `${dir}/Desco-${canale}/calendario.pdf`, width: '1240px', height: `${h + 2}px`, printBackground: true, pageRanges: '1' });
  await p.close();
}
await b.close();
