// QA · foto delle viste, senza server e senza build: gioca una partita con il motore vero (seme fisso) e disegna la TV e
// il telefono con le stesse funzioni della pagina (tvScreen, phoneGameHTML) e i CSS dei sorgenti. Serve a guardare in
// pochi secondi un tavolo con tanti posti, una fase rara o un fotogramma di un'animazione mentre si disegna. Non
// sostituisce la prova vera nel browser (tools/e2e/hub-giochi.mjs, tools/qa/visivo.mjs): qui non ci sono rete, gesti,
// scene a tutto schermo né il passaggio da un disegno all'altro.
// Uso: node tools/qa/foto-viste.mjs <gioco> [--posti 3,8] [--schermi tv,tel360,tel390,pc] [--mosse 6,20 | --quando "v.summary"]
//      [--opzioni '{"vite":1}'] [--seme 7] [--ms 0,300,900] [--posto 0] [--out cartella]
//   --mosse   dopo quante mosse fare la foto (più numeri: più foto)      --quando  una foto alla prima vista v che la rende vera
//   --forza   mosse da fare appena si può, chiunque le abbia (sentito,conferma): per le fasi rare fuori dal turno
//   --ms      a quanti millisecondi dal disegno (le animazioni ripartono a ogni foto)   --posto  il telefono di chi
import { createRequire, registerHooks } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createMatch, resolveOptions } from '../../packages/engine/src/match.js';
import { cardSymbolsSVG } from '../../apps/hub/src/cards.js';

// solo il gioco chiesto: più persone possono lavorare a giochi diversi, e un file a metà di un altro non ferma le foto
const cerca = process.argv[2], base = new URL(`../../games/${cerca}/`, import.meta.url);
if (!cerca || !existsSync(new URL('rules.js', base))){ console.error('Uso: node tools/qa/foto-viste.mjs <gioco> [--posti 3,8] …'); process.exit(2); }
const computer = existsSync(new URL('bot.js', base));
registerHooks({ load: (url, ctx, next) => (url.endsWith('/games/index.js') ? { format: 'module', shortCircuit: true,
  source: `import rules from './${cerca}/rules.js'; ${computer ? `import { chooseMove as bot } from './${cerca}/bot.js';` : 'const bot = null;'} export const GAMES = { '${cerca}': { rules, bot } };` } : next(url, ctx)) });
const { GAMES } = await import('../../games/index.js');
const { tvScreen } = await import('../../apps/hub/src/tv.js');
const { phoneGameHTML } = await import('../../apps/hub/src/partita.js');

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const ROOT = new URL('../../', import.meta.url).pathname;
const id = process.argv[2];
if (!GAMES[id]){ console.error('Uso: node tools/qa/foto-viste.mjs <gioco> [--posti 3,8] …'); process.exit(2); }
const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const numeri = (t) => String(t).split(',').map(Number);
const OUT = `${arg('out', `${ROOT}tools/qa/out`).replace(/\/$/, '')}/`;
mkdirSync(OUT, { recursive: true });
const SCHERMI = { tv: { width: 1920, height: 1080 }, tel360: { width: 360, height: 640 }, tel390: { width: 390, height: 844 }, pc: { width: 1366, height: 768 } };
const NOMI = ['Anna', 'Bruno', 'Nonna Ada', 'Zio Pino', 'Carla', 'Dario', 'Elena', 'Franco', 'Giulia', 'Ivana', 'Luca', 'Marta', 'Nico', 'Olga', 'Paolo', 'Rosa', 'Sara', 'Tina', 'Ugo', 'Vera', 'Wanda', 'Zeno', 'Alba', 'Bice', 'Ciro', 'Dina', 'Ezio', 'Fede', 'Gino', 'Ilde'];
const ANIMALI = ['scimmia', 'tigre', 'gufo', 'volpe', 'gatto', 'orso', 'leone', 'rana', 'mucca', 'koala', 'riccio', 'coniglio'];
const ui = (await import(`../../games/${id}/ui.js`)).default;

/** I CSS nell'ordine della pagina: quelli di index.html e poi gli import di main.js (i caratteri da node_modules). */
function css(){
  // gli indirizzi relativi (caratteri, immagini) diventano file veri: la pagina delle foto sta in un'altra cartella
  const leggi = (f) => readFileSync(f, 'utf8').replace(/url\((['"]?)(\.\.?\/[^'")]+)\1\)/g, (_, _q, p) => `url("${new URL(p, `file://${f}`).href}")`).replace(/@import\s+(?:url\()?['"]([^'"]+)['"]\)?;/g, (_, p) => (p.startsWith('.') ? leggi(new URL(p, `file://${f}`).pathname) : ''));
  const out = [leggi(`${ROOT}apps/hub/src/hub.css`)];
  for (const [, p] of readFileSync(`${ROOT}apps/hub/src/main.js`, 'utf8').matchAll(/^import '([^']+)';/gm)){
    if (p.endsWith('.css')) out.push(leggi(new URL(p, `file://${ROOT}apps/hub/src/main.js`).pathname));
    else if (p.startsWith('@fontsource')){
      const dir = `${ROOT}node_modules/${p}/`;
      if (existsSync(`${dir}index.css`)) out.push(leggi(`${dir}index.css`));
    }
  }
  return out.join('\n');
}
const membri = (n) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: NOMI[i] || `Ospite ${i}`, seat: i, bot: i === 2 || i === 3 ? 'normale' : null, capo: !i, on: true, animale: ANIMALI[i % ANIMALI.length], colore: (i % 8) + 1 }));
const caso = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const stile = css(), simboli = cardSymbolsSVG();
const browser = await pw.chromium.launch();
const fatte = [];
for (const n of numeri(arg('posti', String(GAMES[id].rules.players.min)))){
  const seme = Number(arg('seme', 7)), rnd = caso(seme), { rules, bot } = GAMES[id];
  const m = createMatch(rules, { seats: n, seed: seme.toString(16).padStart(32, '0'), options: resolveOptions(rules, JSON.parse(arg('opzioni', '{}'))) });
  const st = (seat) => ({ table: { code: 'ABCDE', phase: m.status().over ? 'fine' : 'partita', game: id, options: m.options, members: membri(n), tv: 1, played: 0 }, me: seat == null ? null : { id: `g${seat}`, seat, capo: !seat }, view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });
  const quando = arg('quando'), test = quando ? new Function('v', 'st', `return (${quando})`) : null;
  const tappe = quando ? [] : numeri(arg('mosse', '4'));
  const scatti = [], forza = (arg('forza') || '').split(',').filter(Boolean);
  const segna = (nome) => scatti.push({ nome, tv: st(null), tel: st(Number(arg('posto', 0)) % n) });
  for (let k = 0; k <= (test ? 3000 : Math.max(...tappe)); k++){
    if (test){ let si = false; try { si = test(m.view(null), st(null)); } catch { /* la vista non ce l'ha ancora */ } if (si){ segna('quando'); break; } }
    else if (tappe.includes(k)) segna(String(k).padStart(3, '0'));
    if (m.status().over) break;
    const chi = Array.from({ length: n }, (_, s) => s).filter((s) => m.legal(s).length);
    if (!chi.length) break;
    const voluta = forza.length ? chi.flatMap((s) => m.legal(s).filter((a) => forza.includes(a.type)).map((a) => [s, a])) : [];
    if (voluta.length){ const [s, a] = voluta[Math.floor(rnd() * voluta.length)]; m.act(s, a); continue; }
    const turno = m.status().turn, p = chi.includes(turno) ? turno : chi[Math.floor(rnd() * chi.length)];
    const legal = m.legal(p);
    m.act(p, (bot && bot(m.view(p), legal, { level: 'normale', rnd })) || legal[Math.floor(rnd() * legal.length)]);
  }
  for (const s of scatti) for (const schermo of arg('schermi', 'tv,tel360').split(',')){
    const tv = schermo === 'tv';
    const pagina = await browser.newPage({ viewport: SCHERMI[schermo], deviceScaleFactor: tv || schermo === 'pc' ? 1 : 2, hasTouch: !tv && schermo !== 'pc' });
    const errori = []; pagina.on('pageerror', (e) => errori.push(e.message));
    const corpo = tv ? tvScreen({ code: 'ABCDE' }, s.tv, ui).html : phoneGameHTML({ code: 'ABCDE' }, s.tel, ui, null, { striscia: '' });
    const f = `${OUT}${id}-${n}-${s.nome}-${schermo}`;
    writeFileSync(`${f}.html`, `<!doctype html><html lang="it"${tv ? ' data-schermo="tv"' : ''} data-carte-mazzo="napoletano" data-carte-indici="auto"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${stile}</style><body><div style="display:none">${simboli}</div><div id="app"></div></body></html>`);
    await pagina.goto(`file://${f}.html`);
    for (const ms of numeri(arg('ms', '1500'))){
      // il disegno entra adesso: le animazioni partono da qui; la foto le ferma al millisecondo chiesto
      await pagina.evaluate(([h, t]) => {
        const app = document.getElementById('app'); app.innerHTML = ''; void app.offsetWidth; app.innerHTML = h;
        const f = app.querySelector('.tv-fine:not(.fascia) .fine');   // come adattaFine (apps/hub/src/festa.js)
        if (f){ f.style.maxHeight = 'none'; const k = innerHeight * .94 / f.scrollHeight; if (k < 1) f.style.zoom = Math.max(.4, k).toFixed(3); }
        for (const a of document.getAnimations()){ a.pause(); a.currentTime = t; }
      }, [corpo, ms]);
      await pagina.waitForTimeout(60);
      const file = `${f}${arg('ms') ? `-${String(ms).padStart(4, '0')}` : ''}.png`;
      await pagina.screenshot({ path: file }); fatte.push(file);
    }
    if (errori.length) console.error(errori.slice(0, 3).join('\n'));
    await pagina.close();
  }
}
await browser.close();
console.log(fatte.join('\n'));
