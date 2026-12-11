// Foglio delle figure del Mercante in fiera: ogni figura come carta grande (TV) e piccola (telefono), con le sfumature
// comuni. Uso: node tools/qa/figure-mercante.mjs [--gruppo 1..4] [--out cartella]  → figure-<gruppo>.png
// Serve a chi disegna per guardare il risultato; non è una prova automatica.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const gruppo = arg('--gruppo', 'tutti');
const out = resolve(arg('--out', 'tools/qa/out'));
mkdirSync(out, { recursive: true });
const { FIGURE, SFUMATURE } = await import(pathToFileURL(resolve('games/mercante-in-rete/figure.js')).href);
const PER_GRUPPO = 10;
const scelte = gruppo === 'tutti' ? FIGURE : FIGURE.slice((gruppo - 1) * PER_GRUPPO, gruppo * PER_GRUPPO);
const carta = (f, w) => `<div class="c" style="width:${w}px;border-color:${f.colore}"><svg viewBox="0 0 100 100" width="${w * .86}" height="${w * .86}">${f.disegno}</svg><b style="font-size:${Math.max(9, w * .1)}px">${f.nome}</b></div>`;
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:16px;background:#1d3b30;font-family:system-ui;display:flex;flex-direction:column;gap:18px}
.fila{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end}.c{background:#FBF5E6;border:5px solid;border-radius:10px;display:flex;flex-direction:column;align-items:center;padding:4px 4px 6px;box-sizing:border-box}
.c b{color:#2B2A33;margin-top:2px;text-align:center;line-height:1.1}</style>
<svg width="0" height="0" style="position:absolute"><defs>${SFUMATURE}</defs></svg>
<div class="fila">${scelte.map((f) => carta(f, 230)).join('')}</div>
<div class="fila">${scelte.map((f) => carta(f, 90)).join('')}</div>
<div class="fila">${scelte.map((f) => carta(f, 48)).join('')}</div>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: gruppo === 'tutti' ? 2600 : 1300, height: 900 } });
await p.setContent(html);
const file = join(out, `figure-${gruppo}.png`);
await p.screenshot({ path: file, fullPage: true });
await b.close();
console.log(file);
