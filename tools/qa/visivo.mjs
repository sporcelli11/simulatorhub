// QA · audit visivo durante le partite. Per ogni gioco gioca una partita vera sul server di sviluppo (giocatori finti
// collegati come telefoni, con la testa del computer), la ferma in quattro momenti (inizio, a un terzo, a due terzi,
// fine) e in ogni momento apre il posto di Anna su quattro schermi: telefono piccolo 360×640, telefono 390×844,
// computer 1366×768 e la TV 1920×1080. Su ogni schermo fa una schermata e misura:
//   trabocco   la pagina è più larga dello schermo
//   fuori      un pulsante o una carta sta fuori dallo schermo, in tutto o in parte
//   coperto    al centro di un pulsante c'è un altro elemento (non si riesce a toccare)
//   tagliato   una scritta non entra nel suo riquadro (puntini o taglio)
//   carta      in mano una carta mostra meno di 14 px, o ha l'indice coperto
//   sopra      due scritte si sovrappongono
//   errore     un errore nella pagina
// e in più le misure di sempre (tools/e2e/lib/misure.mjs: contrasto, testi piccoli, bersagli sotto 44 px).
// Le schermate vanno in tools/e2e/out/qa-*.png (non si committano); l'esito in tools/e2e/out/qa-visivo.json e, con
// --rapporto, in un file Markdown. Uso: node tools/qa/visivo.mjs [--giochi a,b] [--posti 4,16] [--rapporto docs/qa/audit-visivo.md]
// (--posti al posto dei numeri di POSTI, fermati al massimo del gioco; --opzioni '{"vite":1}' le varianti;
// --quando "st.view.summary" una schermata sola quando l'espressione diventa vera)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { GAMES } from '../../games/index.js';
import { pageAudit, problemi } from '../e2e/lib/misure.mjs';
import { simula } from './simula.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = new URL('../e2e/out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? null : process.argv[i + 1]; };
// per ogni gioco: i posti da provare (pochi e tanti: il tavolo pieno è quello che rompe le pagine)
const POSTI = { briscola: [2, 4], scopa: [2, 4], scopone: [4], rubamazzo: [2, 4], tressette: [2, 4], 'sette-e-mezzo': [3, 8], cucu: [3, 8], 'mercante-in-rete': [3, 8],
  'scala-40': [2, 6], burraco: [2, 4], tombola: [2, 8], asino: [3, 8], trentuno: [3, 7], oca: [2, 8], quiz: [3, 8], 'nomi-cose-citta': [2, 8], mimi: [4, 8], solitario: [1], 'briscola-chiamata': [5], dama: [2], scacchi: [2], backgammon: [2], domino: [2, 4], diecimila: [2, 8] };
const giochi = (arg('giochi') ? arg('giochi').split(',') : Object.keys(GAMES));
const SCHERMI = [
  { nome: 'tel360', viewport: { width: 360, height: 640 }, tocco: true, scala: 2 },
  { nome: 'tel390', viewport: { width: 390, height: 844 }, tocco: true, scala: 2 },
  { nome: 'pc', viewport: { width: 1366, height: 768 }, tocco: false, scala: 1 },
  { nome: 'tv', viewport: { width: 1920, height: 1080 }, tocco: false, scala: 1, tv: true },
];
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Gino', 'Ivana'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await startDevServer({ port: 0 });
const browser = await pw.chromium.launch();
const mulberry = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

class Giocatore {
  constructor(code, i){ this.code = code; this.i = i; this.name = NOMI[i] || `Ospite ${i + 1}`; this.key = `qa-visivo-${code}-${i}-chiave-lunga`; this.st = null; }
  apri(T){
    this.T = T;
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${this.code}/ws?role=p`, { origin: srv.url });
      this.ws.on('open', () => this.send({ t: 'ciao', name: this.name, key: this.key }));
      this.ws.on('error', reject);
      this.ws.on('message', (d) => {
        const text = d.toString(); if (text === 'pong') return;
        const m = JSON.parse(text);
        if (m.t === 'stato'){
          this.st = m; if (m.me) resolve();
          const imp = m.table.mescola?.impronta;
          if (imp && this.numero !== imp){ this.numero = imp; this.send({ t: 'numero', impronta: imp, numero: String(this.i + 1).repeat(31) + 'c' }); }
          T.muovi(this);
        } else if (m.t === 'errore') setTimeout(() => T.muovi(this), 30);
      });
    });
  }
  send(m){ try { this.ws.send(JSON.stringify(m)); } catch { /* chiuso */ } }
}
class Tavolo {
  constructor(gioco, gs){ this.gioco = gioco; this.gs = gs; this.rnd = mulberry(11); this.mosse = 0; this.fermo = true; this.attesa = null; }
  get st(){ return this.gs[0].st; }
  muovi(g){
    if (this.attesa && this.attesa.cond()){ const a = this.attesa; this.attesa = null; this.fermo = true; a.fatto(true); return; }
    if (this.fermo || g.st?.table.phase !== 'partita' || !g.st.legal?.length) return;
    clearTimeout(g.timer);
    g.timer = setTimeout(() => {
      if (this.fermo || g.st?.table.phase !== 'partita' || !g.st.legal?.length) return;
      let legali = g.st.legal;
      if (this.gioco === 'mimi' && legali.some((x) => x.type !== 'avanti')) legali = legali.filter((x) => x.type !== 'avanti');
      const altre = legali.filter((a) => a.type !== 'chiudi'); if (altre.length) legali = altre;
      let a = null;
      try { a = GAMES[this.gioco].bot?.(g.st.view, legali, { level: 'normale', rnd: this.rnd }); } catch { /* a caso */ }
      if (!legali.some((x) => JSON.stringify(x) === JSON.stringify(a))) a = legali[Math.floor(this.rnd() * legali.length)];
      this.mosse++; g.send({ t: 'mossa', action: a });
    }, 3);
  }
  /** Gioca finché cond() è vera o la partita finisce (o passano ms). */
  finche(cond, ms = 90000){
    const c = () => cond() || this.st?.table.phase === 'fine';
    if (c()){ this.fermo = true; return Promise.resolve(true); }
    return new Promise((resolve) => {
      const t = setTimeout(() => { this.attesa = null; this.fermo = true; resolve(false); }, ms);
      this.attesa = { cond: c, fatto: (v) => { clearTimeout(t); resolve(v); } };
      this.fermo = false;
      for (const g of this.gs) this.muovi(g);
    });
  }
  chiudi(){ this.fermo = true; for (const g of this.gs){ clearTimeout(g.timer); try { g.ws.close(); } catch { /* */ } } }
}
async function apriTavolo(gioco, n){
  const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
  const gs = Array.from({ length: n }, (_, i) => new Giocatore(code, i));
  const T = new Tavolo(gioco, gs); T.code = code;
  for (const g of gs) await g.apri(T);
  const tutti = async (f, ms = 8000) => { const t0 = Date.now(); while (!gs.every((g) => g.st && f(g.st))){ if (Date.now() - t0 > ms) throw new Error(`${gioco}: il tavolo non risponde`); await sleep(15); } };
  gs[0].send({ t: 'gioco', game: gioco, options: arg('opzioni') ? JSON.parse(arg('opzioni')) : {} });
  await tutti((s) => s.table.game === gioco);
  // --tempo 30: con il tempo per mossa acceso (la clessidra con i secondi in partita)
  if (arg('tempo')){ gs[0].send({ t: 'tempo', tempo: Number(arg('tempo')) }); await tutti((s) => s.table.tempo === Number(arg('tempo'))); }
  gs[0].send({ t: 'via' });
  await tutti((s) => s.table.phase === 'partita' && s.view);
  return T;
}

/** I controlli nella pagina (si esegue nel browser). */
function controlli(){
  const vw = innerWidth, vh = innerHeight, out = [];
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let e = el; e && e !== document.documentElement; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) return false; } return true; };
  const nome = (el) => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : '');
  const testo = (el) => (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  const scorre = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement){ const cs = getComputedStyle(e); if ((/auto|scroll/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) || (/auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1)) return true; } return false; };
  const tagliatoDa = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.overflow !== 'visible'){ const q = e.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.right > q.right + 2 || r.left < q.left - 2 || r.bottom > q.bottom + 2 || r.top < q.top - 2) return e; } } return null; };
  const de = document.documentElement;
  if (de.scrollWidth > vw + 1) out.push({ t: 'trabocco', d: `la pagina è larga ${de.scrollWidth} px su ${vw}` });
  const pagScorre = de.scrollHeight > vh + 1;
  // pulsanti e carte fuori dallo schermo o coperti
  for (const el of document.querySelectorAll('button, a[href], [data-act], [data-play], [role="button"], .carta')){
    if (!vis(el) || el.closest('.solo-voce')) continue;
    const r = el.getBoundingClientRect(), carta = el.classList.contains('carta');
    const etichetta = `${carta ? 'carta' : `«${testo(el)}»`} (${nome(el)})`;
    if (scorre(el)) continue;                                  // dentro una fascia che scorre apposta
    if (r.right <= 0 || r.left >= vw || r.bottom <= 0 || (!pagScorre && r.top >= vh)){ out.push({ t: 'fuori', d: `${etichetta} tutto fuori dallo schermo` }); continue; }
    if (r.left < -2 || r.right > vw + 2){ out.push({ t: 'fuori', d: `${etichetta} esce di lato di ${Math.round(Math.max(-r.left, r.right - vw))} px` }); continue; }
    if (!pagScorre && r.bottom > vh + 2){ out.push({ t: 'fuori', d: `${etichetta} esce in basso di ${Math.round(r.bottom - vh)} px` }); continue; }
    const tg = tagliatoDa(el);
    if (tg && !carta){ out.push({ t: 'fuori', d: `${etichetta} tagliato dal suo contenitore (${nome(tg)})` }); continue; }
    if (carta || el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || x > vw || y < 0 || y > vh) continue;
    const top = document.elementFromPoint(x, y);
    if (top && !el.contains(top) && !top.contains(el) && !top.closest('.carta')) out.push({ t: 'coperto', d: `«${testo(el)}» (${nome(el)}) coperto da ${nome(top)}` });
  }
  // scritte che non entrano nel loro riquadro
  for (const el of document.querySelectorAll('body *')){
    if (el.children.length || !el.textContent.trim() || el.closest('.carta, svg, .solo-voce')) continue;
    // una scritta schiacciata a larghezza zero (il nome nella classifica del Mercante sulla TV, passo 64): vis() la
    // scartava e non la vedeva nessuno. Vale solo dentro una riga che si vede e non scorre, per un elemento che la
    // pagina disegna (non display: none, non nascosto apposta)
    const r0 = el.getBoundingClientRect(), p0 = el.parentElement;
    if (r0.width < 1 && r0.height >= 1 && p0 && vis(p0) && !el.closest('[hidden], [aria-hidden="true"]') && !scorre(el)){
      const c0 = getComputedStyle(el);
      if (c0.display !== 'none' && c0.visibility !== 'hidden' && c0.position !== 'absolute' && c0.position !== 'fixed' && Number(c0.opacity) > 0.05 && parseFloat(c0.fontSize) > 1) out.push({ t: 'schiacciato', d: `«${testo(el)}» (${nome(el)}) ha larghezza zero in ${nome(p0)}` });
      continue;
    }
    if (!vis(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.overflow === 'visible' && cs.textOverflow !== 'ellipsis') continue;
    if (el.scrollWidth > el.clientWidth + 1) out.push({ t: 'tagliato', d: `«${testo(el)}» (${nome(el)}): ${el.scrollWidth} px in ${el.clientWidth}` });
  }
  // carte in mano: quanto si vede di ognuna, e se l'indice è libero
  for (const mano of document.querySelectorAll('.tel-mano')){
    // i dorsi impilati di un mazzo da cui si pesca (un pulsante: il mazzo del Sette e mezzo) non sono carte della mano
    const carte = [...mano.querySelectorAll('.carta')].filter((el) => vis(el) && !el.closest('button:not(.carta)')).map((el) => ({ el, r: el.getBoundingClientRect() }));
    const righe = new Map();
    for (const c of carte){ const k = Math.round(c.r.top / 8); if (!righe.has(k)) righe.set(k, []); righe.get(k).push(c); }
    for (const riga of righe.values()){
      riga.sort((a, b) => a.r.left - b.r.left);
      let stretta = 0;
      for (let i = 0; i < riga.length - 1; i++){ const vede = riga[i + 1].r.left - riga[i].r.left; if (vede < 14) stretta++; }
      if (stretta) out.push({ t: 'carta', d: `${stretta} carte in mano mostrano meno di 14 px (${riga.length} carte in riga)` });
    }
  }
  // fogli e finestre: devono stare sopra tutto
  for (const el of document.querySelectorAll('[role="dialog"], dialog[open], .foglio')){
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect(); const top = document.elementFromPoint(Math.min(vw - 2, Math.max(2, r.left + r.width / 2)), Math.min(vh - 2, Math.max(2, r.top + Math.min(r.height / 2, 40))));
    if (top && !el.contains(top)) out.push({ t: 'coperto', d: `il foglio ${nome(el)} sta sotto ${nome(top)}` });
  }
  return out;
}

const soloRap = process.argv.includes('--solo-rapporto');   // rifà il rapporto dall'ultimo qa-visivo.json, senza rigiocare
const esito = [];
if (soloRap) for (const v of JSON.parse(readFileSync(`${OUT}qa-visivo.json`, 'utf8'))){ v.indizi = [...(v.indizi || []), ...v.difetti.filter((d) => d.t === 'sopra')]; v.difetti = v.difetti.filter((d) => d.t !== 'sopra'); esito.push(v); }
async function guarda(T, gioco, n, momento){
  for (const sc of SCHERMI){
    const ctx = await browser.newContext({ viewport: sc.viewport, deviceScaleFactor: sc.scala, hasTouch: sc.tocco, isMobile: sc.tocco, reducedMotion: 'reduce' });
    const g = T.gs[0];
    await ctx.addInitScript(([k, nm]) => { try { localStorage.setItem('desco.chiave', k); localStorage.setItem('desco.nome', nm); localStorage.setItem('desco.intro', '1'); for (const a of ['trascina', 'tocca', 'mano', 'tavolo']) localStorage.setItem(`desco.aiuto.${a}`, '1'); } catch { /* */ } }, [g.key, g.name]);
    const p = await ctx.newPage();
    const errori = []; p.on('pageerror', (e) => errori.push(e.message));
    const voce = { gioco, posti: n, momento, schermo: sc.nome, difetti: [], indizi: [], misure: [] };
    try {
      await p.goto(`${srv.url}/#/${sc.tv ? 'tv' : 't'}/${T.code}`);
      await p.waitForSelector(sc.tv ? '.tv-tavolo, .tv-fine' : '.tel-barra, .tel-fine', { timeout: 10000 });
      await p.waitForTimeout(700);
      voce.difetti = await p.evaluate(controlli);
      const m = await p.evaluate(pageAudit);
      voce.misure = problemi(m, { schermo: sc.tv ? 'tv' : 'telefono', entita: false });
      // scritte che si toccano: è un indizio da guardare a occhio (icona e nome vicini, barra fissa sopra il foglio), non un difetto certo
      for (const o of m.overlaps || []) voce.indizi.push({ t: 'sopra', d: `«${o.testoA}» e «${o.testoB}» (${o.w}×${o.h})` });
      await p.screenshot({ path: `${OUT}qa-${gioco}-${n}-${momento}-${sc.nome}.png` });
    } catch (e){ voce.difetti.push({ t: 'errore', d: `la pagina non si apre: ${String(e.message).split('\n')[0]}` }); }
    for (const e of errori) voce.difetti.push({ t: 'errore', d: e.slice(0, 160) });
    esito.push(voce);
    await ctx.close();
  }
}

for (const gioco of soloRap ? [] : giochi){
  const forzati = arg('posti') ? arg('posti').split(',').map(Number).map((n) => Math.min(n, GAMES[gioco].rules.players?.max || n)) : null;
  for (const n of forzati || POSTI[gioco] || [GAMES[gioco].rules.players?.min || 2]){
    const t0 = Date.now();
    let T;
    try {
      // quanto dura più o meno una partita così (giocata senza browser): serve a scegliere dove fermarsi
      const prova = await simula({ gioco, seme: 'visivo', posti: n, opzioni: {}, disturbi: false });
      const lunga = Math.max(8, Math.round(prova.mosse / Math.max(1, prova.partite)));
      T = await apriTavolo(gioco, n);
      await guarda(T, gioco, n, '1-inizio');
      // --quando "st.view.summary": una schermata sola, nel momento che serve (st è lo stato del posto di Anna)
      if (arg('quando')){
        const quando = new Function('st', `try { return !!(${arg('quando')}); } catch { return false; }`);
        if (await T.finche(() => quando(T.st)) && T.st.table.phase === 'partita') await guarda(T, gioco, n, '5-quando');
        T.chiudi(); console.log(`${gioco} in ${n}: fermato a «${arg('quando')}»`); continue;
      }
      await T.finche(() => T.mosse >= Math.round(lunga * 0.33)); if (T.st.table.phase === 'partita') await guarda(T, gioco, n, '2-un-terzo');
      await T.finche(() => T.mosse >= Math.round(lunga * 0.66)); if (T.st.table.phase === 'partita') await guarda(T, gioco, n, '3-due-terzi');
      const finita = await T.finche(() => false, 120000);
      if (T.st.table.phase === 'fine') await guarda(T, gioco, n, '4-fine');
      else esito.push({ gioco, posti: n, momento: '4-fine', schermo: '-', difetti: [{ t: 'errore', d: `la partita non è finita in due minuti (${T.mosse} mosse)` }], misure: [] });
      void finita;
    } catch (e){ esito.push({ gioco, posti: n, momento: '-', schermo: '-', difetti: [{ t: 'errore', d: String(e.message).slice(0, 200) }], misure: [] }); }
    T?.chiudi();
    const mie = esito.filter((v) => v.gioco === gioco && v.posti === n);
    console.log(`${gioco} in ${n}: ${mie.length} schermate, ${mie.reduce((a, v) => a + v.difetti.length, 0)} difetti, ${mie.reduce((a, v) => a + v.misure.length, 0)} misure fuori soglia · ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}
await browser.close(); await srv.close?.();
if (!soloRap) writeFileSync(`${OUT}qa-visivo.json`, JSON.stringify(esito, null, 1));

// rapporto: per gioco, i difetti distinti (senza i numeri, che cambiano da un momento all'altro) e dove si vedono
const rap = arg('rapporto');
if (rap){
  const chiave = (d) => `${d.t}: ${d.d.replace(/\d+/g, 'N')}`;
  const righe = ['# Audit visivo durante le partite', '',
    `Fatto il ${new Date().toISOString().slice(0, 10)} con \`node tools/qa/visivo.mjs\` (dopo la build). ${esito.length} schermate: ogni gioco, con pochi e con tanti giocatori, in quattro momenti, su telefono piccolo (360×640), telefono (390×844), computer (1366×768) e TV (1920×1080).`,
    'I controlli sono automatici (testa di `tools/qa/visivo.mjs`): trovano ciò che si misura, non ciò che è brutto. Le schermate restano in `tools/e2e/out/` e non si committano.', '',
    'Difetti: carte o pulsanti fuori dallo schermo, testi tagliati, cose coperte, errori della pagina. Indizi: scritte che si toccano, da guardare a occhio (spesso sono un’icona accanto al suo nome). La lettura a occhio è in `docs/qa/audit-visivo-lettura.md`.', '',
    '| Gioco | Posti | Schermate | Difetti | Indizi | Misure fuori soglia |', '|---|---|---|---|---|---|'];
  const gruppi = new Map();
  for (const v of esito){ const k = `${v.gioco}|${v.posti}`; if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(v); }
  for (const [k, vs] of gruppi){ const [g, n] = k.split('|'); righe.push(`| ${g} | ${n} | ${vs.length} | ${vs.reduce((a, v) => a + v.difetti.length, 0)} | ${vs.reduce((a, v) => a + (v.indizi || []).length, 0)} | ${vs.reduce((a, v) => a + v.misure.length, 0)} |`); }
  righe.push('', '## Difetti, gioco per gioco', '');
  for (const [k, vs] of gruppi){
    const [g, n] = k.split('|');
    const distinti = new Map();
    for (const v of vs) for (const d of v.difetti){ const c = chiave(d); if (!distinti.has(c)) distinti.set(c, { es: d.d, tipo: d.t, dove: new Set() }); distinti.get(c).dove.add(`${v.schermo} ${v.momento}`); }
    if (!distinti.size) continue;
    righe.push(`### ${g} in ${n}`, '');
    for (const x of [...distinti.values()].slice(0, 25)) righe.push(`- **${x.tipo}** · ${x.es.replace(/\|/g, '/')} · ${[...x.dove].slice(0, 6).join(', ')}${x.dove.size > 6 ? ` e altri ${x.dove.size - 6}` : ''}`);
    righe.push('');
  }
  writeFileSync(rap, righe.join('\n') + '\n');
  console.log(`rapporto: ${rap}`);
}
const tot = esito.reduce((a, v) => a + v.difetti.length, 0);
console.log(`fine: ${esito.length} schermate, ${tot} difetti`);
process.exit(0);
