// Rende la scena fotogramma per fotogramma. Uso: node rendi.mjs <uscita.mp4|cartella> [fps] [da] [a] [elenco tempi per fermi]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const require = createRequire('/home/user/simulatorhub/x.js'); const pw = require('playwright');
const [uscita, fps = '30', da = '0', a = '', fermi = ''] = process.argv.slice(2);
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const b = await pw.chromium.launch({ env, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); }); p.on('pageerror', (e) => console.log('PAGEERR', e.message));
await p.goto('http://127.0.0.1:8123/' + (process.env.PAGINA || 'index.html')); await p.waitForFunction('window.PRONTO', null, { timeout: 120000 });
const D = await p.evaluate('window.DURATA');
if (!fermi && /\.mp4$/.test(uscita)) writeFileSync(uscita.replace(/\.mp4$/, '.suoni.json'), JSON.stringify({ durata: D, suoni: await p.evaluate('window.SUONI || []') }));
if (fermi){ for (const t of fermi.split(',').map(Number)){ await p.evaluate((t) => window.frame(t), t); writeFileSync(`${uscita}/f-${t.toFixed(2)}.jpg`, await p.screenshot({ type: 'jpeg', quality: 88 })); } await b.close(); process.exit(0); }
const F = +fps, t0 = +da, t1 = a ? +a : D;
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(F), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(F), uscita], { stdio: ['pipe', 'inherit', 'inherit'] });
const n = Math.round((t1 - t0) * F); const ini = Date.now();
for (let i = 0; i < n; i++){ await p.evaluate((t) => window.frame(t), t0 + i / F); const img = await p.screenshot({ type: 'jpeg', quality: 96 }); if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r)); if (i % 60 === 0) console.log(i, '/', n, ((Date.now() - ini) / 1000).toFixed(0) + 's'); }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
