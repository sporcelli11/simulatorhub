// Schermate del prototipo e controlli di geometria (sovrapposizioni, tagli, misure minime).
// Uso: node scatta.mjs <cartella-tavolo>
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');

const dir = process.argv[2];
const url = pathToFileURL(join(dir, 'prototipo.html')).href;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1720, height: 1000 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const errori = [];
p.on('pageerror', (e) => errori.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
await p.goto(url, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
await p.screenshot({ path: join(dir, 'prototipo-pagina.png'), fullPage: true });

// controlli dentro ogni cornice (telefono e TV, misurati senza scala: la TV è scalata 0,4)
const rapporto = await p.evaluate(() => {
  const out = [];
  const frames = [...document.querySelectorAll('.tel, .tv')];
  for (const f of frames){
    const s = f.classList.contains('tv') ? 0.4 : 1;
    const nome = `${f.classList.contains('tv') ? 'TV' : 'telefono'} ${f.dataset.gioco}`;
    const fr = f.getBoundingClientRect();
    const R = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - fr.left) / s, y: (r.top - fr.top) / s, w: r.width / s, h: r.height / s }; };
    const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const zone = [...f.querySelectorAll('[data-zona]')].filter((z) => !['tappeto', 'mano', 'stato'].includes(z.dataset.zona) && z.closest('.tappeto'));
    const problemi = [];
    for (let i = 0; i < zone.length; i++) for (let j = i + 1; j < zone.length; j++){
      const a = R(zone[i]), b = R(zone[j]); const x = inter(a, b);
      if (x > 4) problemi.push(`sovrapposte ${zone[i].dataset.zona}/${zone[j].dataset.zona} ${Math.round(x)}px²`);
    }
    // tagli: ogni elemento visibile dentro la cornice; il contenuto delle zone dentro il tappeto
    const tap = f.querySelector('.tappeto'); const T = R(tap);
    for (const el of f.querySelectorAll('.carta, .pedina, .targhetta, .conti, .numero, .nuova, .nastro, .punteggio, .tondo48, .tondo40, .tv-stato span, .gioco, .codice, .logo')){
      const r = R(el);
      if (r.x < -0.5 || r.y < -0.5 || r.x + r.w > fr.width / s + 0.5 || r.y + r.h > fr.height / s + 0.5) problemi.push(`fuori dalla cornice: ${el.className.baseVal ?? el.className}`);
      if (el.closest('.tappeto')){
        if (r.x < T.x - 12 || r.y < T.y - 12 || r.x + r.w > T.x + T.w + 12 || r.y + r.h > T.y + T.h + 12) problemi.push(`fuori dal tappeto: ${el.className} ${JSON.stringify(r)}`);
      }
      // nascosti da overflow (combinazioni, centro)
      let a = el.parentElement;
      while (a && a !== f){
        const cs = getComputedStyle(a);
        if (cs.overflow !== 'visible'){ const A = R(a); if (r.x + 1 < A.x || r.y + 1 < A.y || r.x + r.w - 1 > A.x + A.w || r.y + r.h - 1 > A.y + A.h) problemi.push(`tagliato da ${a.className}: ${el.className}`); }
        a = a.parentElement;
      }
    }
    // testi sovrapposti tra posti diversi
    const testi = [...f.querySelectorAll('.targhetta, .conti')];
    for (let i = 0; i < testi.length; i++) for (let j = i + 1; j < testi.length; j++){
      if (testi[i].closest('.posto') === testi[j].closest('.posto')) continue;
      const x = inter(R(testi[i]), R(testi[j])); if (x > 1) problemi.push(`testi sovrapposti ${Math.round(x)}px²`);
    }
    // misure minime: carte del centro ≥ 56 (telefono), facce piccole ≥ 40
    const w = (sel) => [...f.querySelectorAll(sel)].map((e) => Math.round(R(e).w));
    const mis = { centro: w('.centro .carta'), combinazioni: w('.combinazione .carta'), scarti: w('.scarti .carta'), mazzo: w('.mazzo .carta'), mano: w('.mano .carta'), pedina: w('.posto > .pedina') };
    const min = f.classList.contains('tv') ? { centro: 120, piccole: 72 } : { centro: 56, piccole: 40 };
    if (mis.centro.some((x) => x < min.centro)) problemi.push(`carte del centro sotto ${min.centro}: ${mis.centro}`);
    if ([...mis.combinazioni, ...mis.scarti, ...mis.mazzo].some((x) => x < min.piccole)) problemi.push(`facce piccole sotto ${min.piccole}`);
    // B-8: dove si pesca o si scarta (dock «sorgente») mazzo e scarti sono carte del tavolo
    const src = w('.dock.sorgente .carta');
    if (src.some((x) => x < min.centro && !f.classList.contains('tv')) || src.some((x) => x < 56)) problemi.push(`mazzo o scarti da trascinare sotto 56: ${src}`);
    // bersagli e sorgenti ≥ 44 × 44
    for (const el of f.querySelectorAll('.dock.sorgente .mazzo, .nuova, .centro .carta')){ const r = R(el); if (r.w < 44 || r.h < 44) problemi.push(`bersaglio sotto 44: ${el.className}`); }
    // TV: area sicura
    if (s !== 1){
      for (const el of f.querySelectorAll('.tappeto, .tv-barra, .tv-stato')){
        const r = R(el); if (r.x < 95.5 || r.y < 53.5 || r.x + r.w > 1824.5 || r.y + r.h > 1026.5) problemi.push(`fuori dall'area sicura: ${el.className}`);
      }
    }
    const pos = {};
    for (const z of f.querySelectorAll('.posto, .dock')){ const r = R(z); pos[z.className.replace(/posto |turno/g, '').trim()] = [Math.round(r.x + r.w / 2), Math.round(r.y + r.h / 2)]; }
    out.push({ nome, tappeto: [Math.round(T.x), Math.round(T.y), Math.round(T.w), Math.round(T.h)], misure: mis, posizioni: pos, problemi });
  }
  return out;
});
for (const r of rapporto){
  console.log(`\n== ${r.nome} · tappeto ${r.tappeto.join(' ')}`);
  console.log('   misure', JSON.stringify(r.misure));
  console.log('   posizioni', JSON.stringify(r.posizioni));
  console.log(r.problemi.length ? r.problemi.map((x) => '   ✗ ' + x).join('\n') : '   ✓ nessun problema');
}
if (errori.length) console.log('\nerrori della pagina:', errori);

// ritagli a grandezza vera delle cornici (telefono 1:1, TV 1:1 aprendo la cornice senza scala)
let k = 0;
for (const el of await p.$$('.cornice-tel')){ await el.screenshot({ path: join(dir, `prototipo-tel-${++k}.png`) }); }
await p.addStyleTag({ content: '.tv-scala{width:1920px!important;height:1080px!important}.tv-scala>.tv{transform:none!important}' });
k = 0;
for (const el of await p.$$('.tv-scala')){ await el.screenshot({ path: join(dir, `prototipo-tv-${++k}.png`) }); }
await p.evaluate(() => document.body.classList.add('zone'));
await p.screenshot({ path: join(dir, 'prototipo-zone.png'), fullPage: true });
await browser.close();
