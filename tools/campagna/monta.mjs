// Monta un video verticale 9:16 con le registrazioni vere di registra.mjs: TV e telefoni nelle loro cornici sul panno,
// una scritta per passo, i suoni sui tocchi e una chiusura. Nessuna immagine generata: solo schermate vere di Desco.
//
// Uso: node tools/campagna/monta.mjs <piano.json> <uscita.mp4>
// piano.json:
// { "cartella": "/percorso/registrazioni", "scena": "ingresso",          // file <scena>-<chi>.webm e <scena>.json
//   "segmenti": [ { "da": 0.5, "a": 3.6, "schema": "tv", "tel": [], "numero": "1", "titolo": "…", "sotto": "…" }, … ],
//   "copri": [ { "video": "tv", "x": 340, "y": 462, "w": 200, "h": 44, "da": 0, "fino": 23 } ],   // tempi della scena; sul telefono x e y sono della pagina 400×860
//   "apertura": { "durata": 2.8, "righe": ["Carte e giochi da tavolo <b>sulla TV</b>.", "…"] },   // scheda di sole parole, prima
//   "fine": { "durata": 2.6, "testo": "Il tuo tavolo da gioco.", "invito": "…" },
//   "audio": { "musica": "file.mp3", "volume": 0.18, "effetti": [ { "t": 3.25, "file": "clic.mp3", "volume": 0.8 } ] } }
// schema: tv (TV sola, grande) · tv+1 (TV e un telefono) · tv+2 (TV e due telefoni) · 1 (un telefono solo, grande)
//       · 2 (due telefoni soli, grandi). I tempi degli effetti sono quelli della scena: il montaggio li sposta da solo.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve, dirname } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const REPO = new URL('../../', import.meta.url).pathname;
const [pianoFile, uscita] = process.argv.slice(2).map((p) => p && resolve(p));
if (!uscita) { console.error('Uso: node tools/campagna/monta.mjs <piano.json> <uscita.mp4>'); process.exit(1); }
const piano = JSON.parse(readFileSync(pianoFile, 'utf8'));
const base = dirname(pianoFile);
const dove = (f) => resolve(base, f);
const cart = dove(piano.cartella || '.');
const scena = JSON.parse(readFileSync(join(cart, `${piano.scena}.json`), 'utf8'));
const TMP = join(tmpdir(), `monta-${process.pid}`);
mkdirSync(TMP, { recursive: true });
const W = 1080, H = 1920, FPS = 30;
const font = pathToFileURL(join(REPO, 'node_modules/@fontsource-variable/parkinsans/files/parkinsans-latin-wght-normal.woff2')).href;
const logo = readFileSync(join(REPO, 'apps/hub/src/icons.js'), 'utf8').match(/export const LOGO = '([^']+)'/)[1];

// posizioni degli schermi (x, y, larghezza, altezza) per ogni schema; il telefono è 400×860
const TEL_R = 860 / 400;
function schermi(schema){
  const tvY = 400, tv = { x: 40, y: tvY, w: 1000, h: 562 };
  const th = 700, tw = Math.round(th / TEL_R);
  if (schema === 'tv') return { tv: { x: 40, y: 640, w: 1000, h: 562 }, tel: [] };
  if (schema === 'tv+1') return { tv, tel: [{ x: (W - tw) / 2, y: 1010, w: tw, h: th }] };
  if (schema === 'tv+2') return { tv, tel: [{ x: W / 2 - tw - 30, y: 1010, w: tw, h: th }, { x: W / 2 + 30, y: 1010, w: tw, h: th }] };
  const gh = 1180, gw = Math.round(gh / TEL_R);
  if (schema === '1') return { tel: [{ x: (W - gw) / 2, y: 470, w: gw, h: gh }] };
  if (schema === '2'){ const h2 = 1000, w2 = Math.round(h2 / TEL_R);
    return { tel: [{ x: W / 2 - w2 - 24, y: 520, w: w2, h: h2 }, { x: W / 2 + 24, y: 520, w: w2, h: h2 }] }; }
  throw new Error(`schema sconosciuto: ${schema}`);
}
const pari = (n) => Math.round(n / 2) * 2;

const CSS = `@font-face { font-family: P; src: url(${font}) format('woff2-variations'); font-weight: 300 800; }
* { box-sizing: border-box; margin: 0; } html, body { width: ${W}px; height: ${H}px; overflow: hidden; font-family: P, sans-serif; }
body.panno { background: radial-gradient(ellipse at 50% 42%, #137064 0%, #0E5A4F 48%, #0A463D 100%); color: #FFF8EA; }
body.vuoto { background: transparent; }
.cap { position: absolute; left: 56px; right: 56px; top: 120px; text-align: center; }
.num { display: inline-block; width: 80px; height: 80px; line-height: 80px; border-radius: 50%; background: #FFC83D; color: #10231d;
  font-weight: 800; font-size: 50px; margin-right: 20px; vertical-align: 8px; letter-spacing: 0; }
.tit { font-weight: 780; font-size: 84px; line-height: 1.1; letter-spacing: -1px; }
.sot { font-weight: 550; font-size: 44px; line-height: 1.25; margin-top: 14px; color: #CFE7DF; }
.apre { font-weight: 780; font-size: 104px; line-height: 1.1; letter-spacing: -1.5px; padding: 0 70px; }
.apre b { color: #FFC83D; font-weight: 780; }
.apre + .apre { margin-top: 56px; }
.testa { position: absolute; left: 0; right: 0; top: 170px; display: flex; justify-content: center; align-items: center; font-weight: 800; font-size: 64px; }
.testa svg { width: 100px; height: 100px; margin-right: 20px; position: static; }
.tit, .apre { text-wrap: balance; }
.cornice { position: absolute; border-style: solid; border-color: #111; box-shadow: 0 0 0 9999px transparent; }
.ombra { position: absolute; background: #111; box-shadow: 0 30px 80px rgba(0,0,0,.55); }
.centro { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); text-align: center; }
.logo { width: 300px; height: auto; display: block; margin: 0 auto; }
.marchio { font-weight: 800; font-size: 140px; letter-spacing: -2px; margin-top: 6px; }
.motto { font-weight: 600; font-size: 60px; margin-top: 6px; }
.link { display: inline-block; margin-top: 70px; background: #FFC83D; color: #10231d; font-weight: 750; font-size: 48px;
  padding: 20px 52px 24px; border-radius: 999px; }
.nota { font-weight: 500; font-size: 38px; margin-top: 30px; color: #CFE7DF; }`;

// cornice: bordo nero intorno allo schermo, con gli angoli interni arrotondati che coprono gli angoli del video
function cornice(r, tipo){
  const b = tipo === 'tv' ? 16 : 14, ri = tipo === 'tv' ? 8 : 34;
  return `<div class="cornice" style="left:${r.x - b}px;top:${r.y - b}px;width:${r.w + 2 * b}px;height:${r.h + 2 * b}px;
    border-width:${b}px;border-radius:${ri + b}px"><div style="position:absolute;inset:0;border-radius:${ri}px;
    box-shadow:0 0 0 ${ri}px #111"></div></div>`;
}
function ombra(r, tipo){
  const b = tipo === 'tv' ? 16 : 14, ri = tipo === 'tv' ? 8 : 34;
  return `<div class="ombra" style="left:${r.x - b}px;top:${r.y - b}px;width:${r.w + 2 * b}px;height:${r.h + 2 * b}px;border-radius:${ri + b}px"></div>`;
}

const browser = await pw.chromium.launch();
async function png(nome, corpo, classe){
  if (/—|–/.test(corpo)) throw new Error(`${nome}: niente trattino lungo`);
  const p = await browser.newPage({ viewport: { width: W, height: H } });
  const f = join(TMP, `${nome}.html`);
  writeFileSync(f, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body class="${classe}">${corpo}</body></html>`);
  await p.goto(pathToFileURL(f).href);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(100);
  const out = join(TMP, `${nome}.png`);
  await p.screenshot({ path: out, omitBackground: classe === 'vuoto' });
  await p.close();
  return out;
}

const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
const pezzi = [];
let inizioMontaggio = 0; const mappa = [];
// apertura: una scheda di sole parole prima delle registrazioni ("righe": una o due frasi; <b> per il giallo)
if (piano.apertura){
  const ap = piano.apertura, d = ap.durata || 2.8;
  const img = await png('apertura', `<div class="testa">${logo}Desco</div><div class="centro">${ap.righe.map((r) => `<div class="apre">${r}</div>`).join('')}</div>`, 'panno');
  const out = join(TMP, 'apertura.mp4');
  ff(['-loop', '1', '-t', String(d), '-i', img, '-vf', `fps=${FPS},format=yuv420p`, '-c:v', 'libx264', '-crf', '17', out]);
  pezzi.push(out); inizioMontaggio += d;
} // per spostare gli effetti: [da, a, tMontaggio]
for (const [i, s] of piano.segmenti.entries()){
  const sc = schermi(s.schema), dur = +(s.a - s.da).toFixed(3);
  const tels = s.tel || [];
  const ombre = (sc.tv ? ombra(sc.tv, 'tv') : '') + sc.tel.map((r) => ombra(r, 'tel')).join('');
  const cap = `<div class="cap"><div class="tit">${s.numero ? `<span class="num">${s.numero}</span>` : ''}${s.titolo || ''}</div>
    ${s.sotto ? `<div class="sot">${s.sotto}</div>` : ''}</div>`;
  const fondo = await png(`s${i}-fondo`, ombre + cap, 'panno');
  const sopra = await png(`s${i}-sopra`, (sc.tv ? cornice(sc.tv, 'tv') : '') + sc.tel.map((r) => cornice(r, 'tel')).join(''), 'vuoto');
  const ingressi = ['-loop', '1', '-t', String(dur), '-i', fondo];
  const chi = [...(sc.tv ? ['tv'] : []), ...tels];
  for (const c of chi){
    const v = scena.video[c]; if (!v) throw new Error(`manca il video di ${c}`);
    const ss = s.da - v.inizio; if (ss < 0) throw new Error(`${c}: il segmento ${i} comincia prima del video`);
    ingressi.push('-ss', ss.toFixed(3), '-t', String(dur), '-i', join(cart, `${piano.scena}-${c}.webm`));
  }
  ingressi.push('-loop', '1', '-t', String(dur), '-i', sopra);
  let g = '', ultimo = '[0:v]';
  chi.forEach((c, k) => {
    const r = c === 'tv' ? sc.tv : sc.tel[k - (sc.tv ? 1 : 0)];
    // Playwright registra il telefono (finestra 400×860) in un riquadro 600×1290: la pagina sta nell'angolo in alto a sinistra
    const rit = c === 'tv' ? null : (piano.ritaglioTelefono || [400, 860]);
    let src = `[${k + 1}:v]setpts=PTS-STARTPTS,fps=${FPS}${rit ? `,crop=${rit[0]}:${rit[1]}:0:0` : ''}`;
    for (const [j, cp] of (piano.copri || []).filter((x) => x.video === c && s.da < x.fino).entries()){
      g += `${src},split[a${k}_${j}][b${k}_${j}];[b${k}_${j}]crop=${cp.w}:${cp.h}:${cp.x}:${cp.y},boxblur=${Math.min(10, Math.floor(Math.min(cp.w, cp.h) / 2) - 1)}:4:${Math.min(6, Math.floor(Math.min(cp.w, cp.h) / 4) - 1)}:4[c${k}_${j}];`
        + `[a${k}_${j}][c${k}_${j}]overlay=${cp.x}:${cp.y}:enable='between(t,${((cp.da ?? -1) - s.da).toFixed(3)},${(cp.fino - s.da).toFixed(3)})'[d${k}_${j}];`;
      src = `[d${k}_${j}]`;
    }
    g += `${src}${src.endsWith(']') ? '' : ','}scale=${pari(r.w)}:${pari(r.h)}:flags=lanczos[v${k}];${ultimo}[v${k}]overlay=${Math.round(r.x)}:${Math.round(r.y)}:shortest=1[o${k}];`;
    ultimo = `[o${k}]`;
  });
  g += `${ultimo}[${chi.length + 1}:v]overlay=0:0,format=yuv420p[out]`;
  const out = join(TMP, `s${i}.mp4`);
  ff([...ingressi, '-filter_complex', g, '-map', '[out]', '-r', String(FPS), '-t', String(dur), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', out]);
  pezzi.push(out); mappa.push([s.da, s.a, inizioMontaggio]); inizioMontaggio += dur;
  console.log(`· segmento ${i + 1}: ${s.titolo || s.schema} (${dur}s)`);
}
if (piano.fine){
  const f = piano.fine;
  const corpo = `<div class="centro">${logo.replace('<svg', '<svg class="logo"')}<div class="marchio">Desco</div>
    <div class="motto">${f.testo || 'Il tuo tavolo da gioco.'}</div>${f.invito ? `<div class="link">${f.invito}</div>` : ''}
    ${f.nota ? `<div class="nota">${f.nota}</div>` : ''}</div>`;
  const img = await png('fine', corpo, 'panno');
  const out = join(TMP, 'fine.mp4');
  ff(['-loop', '1', '-t', String(f.durata || 2.6), '-i', img, '-vf', `fps=${FPS},format=yuv420p,fade=in:st=0:d=0.25`, '-c:v', 'libx264', '-crf', '17', out]);
  pezzi.push(out); inizioMontaggio += f.durata || 2.6;
}
await browser.close();
writeFileSync(join(TMP, 'lista.txt'), pezzi.map((p) => `file '${p}'`).join('\n'));
const muto = join(TMP, 'muto.mp4');
ff(['-f', 'concat', '-safe', '0', '-i', join(TMP, 'lista.txt'), '-c', 'copy', muto]);
const totale = inizioMontaggio;

// audio: musica bassa con dissolvenza, effetti spostati sul tempo del montaggio (quelli che cadono nei tagli si perdono)
const a = piano.audio || {};
const ain = [], af = []; let n = 1;
if (a.musica){ ain.push('-i', dove(a.musica)); af.push(`[${n}:a]atrim=0:${totale},volume=${a.volume ?? 0.18},afade=out:st=${(totale - 1.2).toFixed(2)}:d=1.2[m]`); n++; }
const eff = [];
for (const e of a.effetti || []){
  let tm = e.montaggio ?? null;
  if (tm === null) for (const [da, aa, t0] of mappa) if (e.t >= da && e.t < aa) tm = t0 + e.t - da;
  if (tm === null) continue;
  ain.push('-i', dove(e.file));
  const ms = Math.round(tm * 1000);
  af.push(`[${n}:a]volume=${e.volume ?? 0.8},adelay=${ms}|${ms}[e${n}]`); eff.push(`[e${n}]`); n++;
}
const voci = [...(a.musica ? ['[m]'] : []), ...eff];
if (voci.length){
  af.push(`${voci.join('')}amix=inputs=${voci.length}:normalize=0:duration=longest,atrim=0:${totale},aformat=channel_layouts=stereo,loudnorm=I=${a.lufs ?? -16}:TP=-1.5:LRA=11[a]`);
  ff(['-i', muto, ...ain, '-filter_complex', af.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
    '-ar', '48000', '-movflags', '+faststart', uscita]);
} else ff(['-i', muto, '-c', 'copy', '-movflags', '+faststart', uscita]);
// seconda passata: se i suoni sono radi loudnorm non arriva al volume chiesto, quindi si misura e si corregge
if (voci.length){
  const mis = spawnSync('ffmpeg', ['-nostats', '-i', uscita, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const I = [...String(mis).matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  const diff = (a.lufs ?? -16) - (I ? +I[1] : (a.lufs ?? -16));
  if (Math.abs(diff) > 1){
    const tmp = join(TMP, 'alza.mp4');
    ff(['-i', uscita, '-c:v', 'copy', '-af', `volume=${diff.toFixed(1)}dB,alimiter=limit=0.8:level=false`, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]);
    execFileSync('cp', [tmp, uscita]);
  }
}
rmSync(TMP, { recursive: true, force: true });
console.log(`fatto: ${uscita} (${totale.toFixed(1)}s)`);
