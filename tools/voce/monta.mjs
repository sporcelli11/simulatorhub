// Monta le registrazioni della voce narrante (docs/gaming-hub/narratore.md): da una cartella di file grezzi, uno per
// battuta e chiamati come nel copione (n-68.mp3, tb-ambo.wav…), fa i file del sito e la tabella delle durate.
//   node tools/voce/monta.mjs --copione > battute.json      le battute da registrare: [{ id, testo, regia }]
//   node tools/voce/monta.mjs <cartella-grezzi> <stile>     apps/public/voce/<stile>/*.mp3 e games/voce-durate.js
//   --prova: accetta un copione incompleto (per provare prima di avere tutto)
// Ogni battuta: silenzio tolto in testa e in coda, stessa forza per tutte (-16 LUFS, picchi sotto -1,5 dB), mono, 64 kbit/s.
// Lo stile porta un numero (casa-1): i file restano in memoria nei browser per un anno, quindi una voce rifatta cambia nome.
// Serve ffmpeg.
import { readdirSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cpus } from 'node:os';
import { BATTUTE } from '../../games/voce-copione.js';

const args = process.argv.slice(2), radice = new URL('../../', import.meta.url).pathname;
if (args.includes('--copione')){
  console.log(JSON.stringify(Object.entries(BATTUTE).map(([id, b]) => ({ id, ...b })), null, 1));
  process.exit(0);
}
const [grezzi, stile] = args.filter((a) => !a.startsWith('--')), prova = args.includes('--prova');
if (!grezzi || !/^[a-z]+-\d+$/.test(stile || '')){ console.error('Uso: node tools/voce/monta.mjs <cartella-grezzi> <stile-numero, come casa-1>'); process.exit(1); }
const FORZA = -16, PICCO = -1.5;
const ff = (a) => promisify(execFile)('ffmpeg', ['-hide_banner', '-nostats', '-y', ...a], { maxBuffer: 1 << 24 });
const file = new Map(readdirSync(grezzi).filter((f) => /\.(mp3|wav|m4a|ogg|flac)$/.test(f)).map((f) => [f.replace(/\.\w+$/, ''), f]));
const mancano = Object.keys(BATTUTE).filter((id) => !file.has(id)), inPiu = [...file.keys()].filter((id) => !BATTUTE[id]);
if (inPiu.length) console.warn(`Non sono nel copione: ${inPiu.join(', ')}`);
if (mancano.length && !prova){ console.error(`Mancano ${mancano.length} battute: ${mancano.slice(0, 20).join(', ')}…`); process.exit(1); }

const dove = `${radice}apps/public/voce/${stile}/`;
if (existsSync(dove)) rmSync(dove, { recursive: true });
mkdirSync(dove, { recursive: true });
// un filo di silenzio resta (30 ms in testa, 80 in coda): un attacco tagliato mangia la prima lettera
const RITAGLIO = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,highpass=f=70';
const durate = {}, piano = [];
async function una(id){
  const da = `${grezzi}/${file.get(id)}`, a = `${dove}${id}.mp3`;
  // il livello si misura sulla battuta ripetuta: sotto i 3 secondi la misura da sola balla
  const { stderr } = await ff(['-i', da, '-af', `${RITAGLIO},aformat=channel_layouts=mono,aloop=loop=3:size=2e6,ebur128`, '-f', 'null', '-']);
  const lufs = Number(stderr.match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/)?.[1]);
  if (!Number.isFinite(lufs) || lufs < -50) throw new Error(`${id}: non si sente niente`);
  await ff(['-i', da, '-af', `${RITAGLIO},aformat=channel_layouts=mono,volume=${(FORZA - lufs).toFixed(2)}dB,alimiter=limit=${(10 ** (PICCO / 20)).toFixed(3)}:level=false`, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', a]);
  const { stdout } = await promisify(execFile)('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a]);
  durate[id] = Math.round(Number(stdout) * 1000); piano.push([id, lufs]);
}
const coda = Object.keys(BATTUTE).filter((id) => file.has(id));
await Promise.all(Array.from({ length: Math.min(8, cpus().length) }, async () => { while (coda.length) await una(coda.shift()); }));
const ordine = Object.keys(BATTUTE).filter((id) => durate[id]);
writeFileSync(`${radice}games/voce-durate.js`, `// Generato da tools/voce/monta.mjs: non si cambia a mano. Quanto dura ogni battuta registrata (ms). Senza stile non c'è
// nessuna voce registrata: parla la voce del dispositivo.
export const STILE_REGISTRATO = ${JSON.stringify(stile)};
export const DURATE = Object.freeze({\n${ordine.map((id) => `  ${JSON.stringify(id)}: ${durate[id]},`).join('\n')}\n});\n`);
const v = Object.values(durate).sort((x, y) => x - y);
console.log(`${ordine.length} battute in ${dove}; durata da ${v[0]} a ${v.at(-1)} ms; numeri fino a ${Math.max(...ordine.filter((x) => x.startsWith('n-')).map((x) => durate[x]))} ms`);
