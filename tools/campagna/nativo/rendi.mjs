// Rende un Reel fotogramma per fotogramma, in parti contemporanee, e le unisce.
//   node rendi.mjs <pagina.html> <uscita.mp4> [fps=60]      il video muto (e <uscita>.suoni.json)
//   FERMI=1.2,3.4 node rendi.mjs <pagina.html> <cartella>   solo alcuni fotogrammi, per controllare
// PORTA (8123): dove è servita la cartella di lavoro. PARTI: quante parti insieme (3).
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const pw = createRequire(fileURLToPath(new URL('../../../x.js', import.meta.url)))('playwright');
const [pagina, uscita, fps = '60'] = process.argv.slice(2), F = +fps, PARTI = +process.env.PARTI || 3, DOVE = `http://127.0.0.1:${process.env.PORTA || 8123}/${pagina}`;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const [LARGO, ALTO] = (process.env.MISURA || '1080x1920').split('x').map(Number);
async function apri(){
  const b = await pw.chromium.launch({ env, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: LARGO, height: ALTO } });
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); }); p.on('pageerror', (e) => { console.log('ERRORE', e.message); if (process.env.FERMI) process.exit(1); });
  await p.goto(DOVE); await p.waitForFunction('window.PRONTO', null, { timeout: 60000 }); return { b, p };
}
const foto = async (p, t, quality) => { await p.evaluate((t) => window.frame(t), t); return p.screenshot({ type: 'jpeg', quality }); };
if (process.env.FERMI){
  mkdirSync(uscita, { recursive: true }); const T = process.env.FERMI.split(',').map(Number);
  await Promise.all(Array.from({ length: Math.min(PARTI, T.length) }, async (_, i, a = Math.min(PARTI, T.length)) => { const { b, p } = await apri(); for (let k = i; k < T.length; k += a) writeFileSync(`${uscita}/f-${T[k].toFixed(2).padStart(5, '0')}.jpg`, await foto(p, T[k], 88)); await b.close(); }));
  process.exit(0);
}
const uno = await apri(), D = await uno.p.evaluate('window.DURATA'), n = Math.round(D * F), base = uscita.replace(/\.mp4$/, '');
writeFileSync(base + '.suoni.json', JSON.stringify({ durata: D, suoni: await uno.p.evaluate('window.SUONI') }));
const ini = Date.now(); let fatti = 0;
await Promise.all(Array.from({ length: PARTI }, async (_, i) => {
  const { b, p } = i ? await apri() : uno, da = Math.round(n * i / PARTI), a = Math.round(n * (i + 1) / PARTI);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(F), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', `${base}.p${i}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let k = da; k < a; k++){ const img = await foto(p, k / F, 95); if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r)); if (++fatti % 120 === 0) console.log(fatti, '/', n, Math.round((Date.now() - ini) / 1000) + 's'); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close();
}));
const lista = base + '.parti.txt'; writeFileSync(lista, Array.from({ length: PARTI }, (_, i) => `file '${base.split('/').pop()}.p${i}.mp4'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', uscita]);
for (let i = 0; i < PARTI; i++) rmSync(`${base}.p${i}.mp4`); rmSync(lista); console.log('fatto', uscita, n, 'fotogrammi', Math.round((Date.now() - ini) / 1000) + 's');
