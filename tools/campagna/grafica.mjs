// Scritte e cartelli della campagna, disegnati con il carattere, i colori e il logo di Desco: PNG trasparenti da mettere
// sopra le clip con ffmpeg (overlay) e cartelli pieni (chiusura, spiegazione con le schermate vere).
// I testi non li disegna mai l'AI dentro le immagini: si mettono qui, al montaggio (docs/campagna/direzione-creativa.md).
//
// Uso: node tools/campagna/grafica.mjs <cartella di uscita> [voci.json]
//   Senza voci.json disegna le frasi del piano del 16/12 in 9:16 e 4:5, la spiegazione e la chiusura.
//   voci.json: [{ "nome": "t-apertura", "tipo": "riga", "testo": "Stasera si gioca.", "posizione": "alto", "formato": "9x16" }, …]
//   tipo: riga (fascia chiara) · sotto (fascia scura, come un sottotitolo) · fine (chiusura sul panno)
//         · spiega (panno con la TV e il telefono veri: "tv" e "telefono" sono file di docs/campagna/pagina/img o percorsi)
//         · cornici (solo 9x16: panno con il titolo e le cornici vuote di TV e telefono, per metterci dentro con ffmpeg i
//           video veri di schermate.mjs «sincro»: TV 1000×562 in (40,270), telefono 446×960 in (317,910))
//   posizione: alto · centro · basso (dentro la fascia sicura del formato) · formato: 9x16 · 4x5 · 16x9
//   Si può andare a capo con <br>. Le scritte seguono la skill scrittura-desco: niente trattino lungo, apostrofo ’.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve, isAbsolute } from 'node:path';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const REPO = new URL('../../', import.meta.url).pathname;
const OUT = resolve(process.argv[2] || '');
if (!process.argv[2]) { console.error('Uso: node tools/campagna/grafica.mjs <cartella di uscita> [voci.json]'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const font = pathToFileURL(join(REPO, 'node_modules/@fontsource-variable/parkinsans/files/parkinsans-latin-wght-normal.woff2')).href;
const logo = readFileSync(join(REPO, 'apps/hub/src/icons.js'), 'utf8').match(/export const LOGO = '([^']+)'/)[1];
const img = (n) => pathToFileURL(isAbsolute(n) ? n : join(REPO, 'docs/campagna/pagina/img', n)).href;

// misure e fasce sicure: Reels e TikTok coprono il basso (didascalia, pulsanti) e il lato destro
const FORMATI = {
  '9x16': { w: 1080, h: 1920, alto: 200, basso: 250, destra: 120, corpo: 64 },
  '4x5': { w: 1080, h: 1350, alto: 90, basso: 110, destra: 60, corpo: 60 },
  '16x9': { w: 1920, h: 1080, alto: 80, basso: 100, destra: 80, corpo: 60 },
};

const FRASI = [
  ['t-manifesto', 'Stasera si gioca.'],
  ['t-spiega', 'La TV è il tavolo.<br>Il telefono è la tua mano.'],
  ['t-coppia', 'Le tue carte le vedi solo tu.'],
  ['t-nonna', 'Briscola in cucina,<br>come una volta.'],
  ['t-amici', 'Chi perde, sparecchia.'],
  ['t-soli', 'Da solo?<br>Il computer gioca con te.'],
  ['t-lontani', 'Lontani, allo stesso tavolo.'],
  ['t-sincro', 'Tocchi la carta sul telefono,<br>la TV la mette in tavola.'],
];
const PREDEFINITE = [
  ...FRASI.map(([nome, testo]) => ({ nome, testo, tipo: 'riga', posizione: 'alto', formato: '9x16' })),
  ...FRASI.map(([nome, testo]) => ({ nome: `${nome}-4x5`, testo, tipo: 'riga', posizione: 'basso', formato: '4x5' })),
  { nome: 'spiega', tipo: 'spiega', formato: '9x16', testo: 'La TV è il tavolo.<br>Il telefono è la tua mano.',
    tv: 'scopa-tv-partita.jpg', telefono: 'scopa-tel0-partita.jpg' },
  { nome: 'cornici', tipo: 'cornici', formato: '9x16', testo: 'Tocchi la carta sul telefono,<br>la TV la mette in tavola.' },
  { nome: 'fine', tipo: 'fine', formato: '9x16' },
  { nome: 'fine-4x5', tipo: 'fine', formato: '4x5' },
  { nome: 'fine-16x9', tipo: 'fine', formato: '16x9', invito: 'Si gioca dal browser' },
];
const voci = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : PREDEFINITE;

function pagina(v){
  const f = FORMATI[v.formato || '9x16'];
  if (!f) throw new Error(`formato sconosciuto: ${v.formato}`);
  const pos = v.posizione || 'alto';
  const dove = pos === 'alto' ? `top:${f.alto + 60}px` : pos === 'basso' ? `bottom:${f.basso + 60}px`
    : 'top:50%;transform:translateY(-50%)';
  const css = `
@font-face { font-family: P; src: url(${font}) format('woff2-variations'); font-weight: 300 800; }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${f.w}px; height: ${f.h}px; font-family: P, sans-serif; overflow: hidden; }
body.trasparente { background: transparent; }
body.panno { background: radial-gradient(ellipse at 50% 38%, #137064 0%, #0E5A4F 45%, #0A463D 100%); color: #FFF8EA; }
.riga { position: absolute; left: 60px; right: ${f.destra + 20}px; display: flex; justify-content: center; ${dove} }
.riga span { background: #FFF8EA; color: #10231d; font-weight: 700; font-size: ${f.corpo}px; line-height: 1.2;
  padding: ${f.corpo * 0.3}px ${f.corpo * 0.55}px ${f.corpo * 0.33}px; border-radius: ${f.corpo * 0.42}px; text-align: center;
  box-shadow: 0 8px 30px rgba(0,0,0,.35); }
.sotto span { background: rgba(16,35,29,.84); color: #FFF8EA; font-weight: 600; font-size: ${f.corpo * 0.9}px; }
.centro { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); text-align: center; }
.logo { width: ${Math.round(f.h * 0.17)}px; height: auto; display: block; margin: 0 auto; }
.marchio { font-weight: 800; font-size: ${Math.round(f.h * 0.075)}px; letter-spacing: -1px; margin-top: 6px; }
.motto { font-weight: 600; font-size: ${Math.round(f.h * 0.032)}px; margin-top: 10px; }
.link { display: inline-block; margin-top: ${Math.round(f.h * 0.035)}px; background: #FFC83D; color: #10231d; font-weight: 750;
  font-size: ${Math.round(f.h * 0.026)}px; padding: 16px 44px 18px; border-radius: 999px; }
.titolo { position: absolute; left: 50px; right: 50px; top: ${f.alto + 40}px; text-align: center; font-weight: 750;
  font-size: ${Math.round(f.w * 0.068)}px; line-height: 1.15; }
.tv { position: absolute; left: 40px; right: 40px; top: ${Math.round(f.h * 0.27)}px; border: 16px solid #111; border-radius: 20px;
  background: #111; box-shadow: 0 30px 80px rgba(0,0,0,.55); }
.tv img { display: block; width: 100%; border-radius: 6px; }
.tel { position: absolute; left: 50%; transform: translateX(-50%); top: ${Math.round(f.h * 0.49)}px; width: ${Math.round(f.w * 0.42)}px;
  border: 16px solid #111; border-radius: 56px; overflow: hidden; background: #111; box-shadow: 0 30px 80px rgba(0,0,0,.6); }
.tel img { display: block; width: 100%; border-radius: 40px; }
.cornice { position: absolute; border: 20px solid #111; background: #000; box-shadow: 0 30px 80px rgba(0,0,0,.55); }
.cornice.c-tv { left: 20px; top: 250px; width: 1040px; height: 602px; border-radius: 18px; }
.cornice.c-tel { left: 297px; top: 890px; width: 486px; height: 1000px; border-radius: 52px; }
.titolo.corto { top: 70px; font-size: 64px; }`;
  let classe = 'trasparente', html = '';
  if (v.tipo === 'riga' || v.tipo === 'sotto') html = `<div class="riga ${v.tipo === 'sotto' ? 'sotto' : ''}"><span>${v.testo}</span></div>`;
  else if (v.tipo === 'fine'){
    classe = 'panno';
    html = `<div class="centro">${logo}<div class="marchio">Desco</div><div class="motto">${v.testo || 'Il tuo tavolo da gioco.'}</div>
      <div class="link">${v.invito || 'Link in bio'}</div></div>`;
  } else if (v.tipo === 'spiega'){
    classe = 'panno';
    html = `<div class="titolo">${v.testo}</div><div class="tv"><img src="${img(v.tv)}"></div>
      <div class="tel"><img src="${img(v.telefono)}"></div>`;
  } else if (v.tipo === 'cornici'){
    if ((v.formato || '9x16') !== '9x16') throw new Error('cornici: solo 9x16');
    classe = 'panno';
    html = `<div class="titolo corto">${v.testo || ''}</div><div class="cornice c-tv"></div><div class="cornice c-tel"></div>`;
  } else throw new Error(`tipo sconosciuto: ${v.tipo}`);
  return { f, classe, doc: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body class="${classe}">${html}</body></html>` };
}

const browser = await pw.chromium.launch();
for (const v of voci){
  if (/—|–/.test(v.testo || '')) throw new Error(`${v.nome}: niente trattino lungo (skill scrittura-desco)`);
  const { f, classe, doc } = pagina(v);
  const p = await browser.newPage({ viewport: { width: f.w, height: f.h }, deviceScaleFactor: 1 });
  const file = join(OUT, `${v.nome}.html`);
  writeFileSync(file, doc);
  await p.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(120);
  await p.screenshot({ path: join(OUT, `${v.nome}.png`), omitBackground: classe === 'trasparente' });
  await p.close();
  console.log('·', v.nome);
}
await browser.close();
if (!existsSync(OUT)) process.exit(1);
