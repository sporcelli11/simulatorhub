// Prova nel browser della partita (PL-B, criteri B-1…B-8 e B-10 di docs/gaming-hub/redesign/00-direzione-creativa.md §9.3;
// B-11: «Le prese» a fine smazzata, backlog #7 di docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1).
// I giocatori sono collegamenti WebSocket «finti» (in node) con la stessa chiave del telefono: giocano mosse valide a
// caso (seme fisso) fino alla situazione che serve, poi si fermano e il browser apre il telefono o la TV di quel posto.
// Così si arriva in fretta alla fine di ogni gioco, a un Burraco con molti giochi in tavola o a un Tressette con carte
// ferme. Misure con tools/e2e/lib/misure.mjs. Schermate in tools/e2e/out/partita-*.
// Uso: node tools/e2e/hub-partita.mjs [B-1 B-4 …] [--giochi briscola,scopa]   (dopo `npx vite build`)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { pageAudit, problemi, copertiDaCarte } from './lib/misure.mjs';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = pw;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const only = args.filter((a) => /^(B-?\d+|S\d+|M|P|V\d*|CU)$/.test(a));   // B-1…B-10 (criteri), B9 (contrasti, testi, sovrapposizioni), S21 (storie), M (movimento), P (parole), V (schermate della pelle), CU (Cucù, carte a fine mano)
const gi = args.indexOf('--giochi');
const onlyGames = gi >= 0 ? args[gi + 1].split(',') : null;
const NAMES = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Gino', 'Ivana', 'Luca', 'Marta', 'Nino', 'Olga'];
const TEL = [{ width: 360, height: 640 }, { width: 412, height: 915 }, { width: 1920, height: 1080 }];
const TV = { width: 1920, height: 1080 };
/** Seme della Scopa in due con una presa multipla alla prima mossa di Anna (B-4). */
const SEME_SCOPA_PIU_PRESE = '0000000000000000000000000000000d';
/** Seme delle partite di V (schermate da confrontare prima e dopo). */
const SEME_VISTE = '00000000000000000000000000000005';
// gli 11 giochi: posti e opzioni per arrivare alla fine in poche mosse
// nomi e punteggi sulla TV, gioco per gioco (B-7: i punteggi grandi almeno quanto i nomi). Nella pelle «Sul tavolo» i
// punteggi sono pillole .conta; la Tombola (nessun punteggio) usa solo le classi comuni .posto-nome e .punti.
const PUNTI = {
  briscola: ['.bt-nome', '.bt-prese'], scopa: ['.sc-nome', '.sc-punti'], scopone: ['.sn-nome', '.sn-coppia-conti .conta'],
  rubamazzo: ['.rm-nome', '.rm-conta'], tressette: ['.ts-nome, .ts-parte-nome', '.ts-parte b'], 'sette-e-mezzo': ['.sm-nome', '.sm-gettoni'],
  cucu: ['.cu-nome', '.cu-vite .conta-n'], 'mercante-in-rete': ['.mr-nome', '.mr-gettoni'], 'scala-40': ['.s4-nome', '.s4-punti'], ramino: ['.s4-nome', '.s4-punti'], burraco: ['.bu-nome', '.bu-punti'], asino: ['.as-posto .as-nome', '.as-quante'], quiz: ['.qz-nome', '.qz-punti'],
  trentuno: ['.tr-nome', '.tr-vite .conta-n'],
  'scopa-15': ['.sc-nome', '.sc-punti'], cirulla: ['.sc-nome', '.sc-punti'], traversone: ['.trv-nome', '.trv-conti-posto .conta'],
  'briscola-chiamata': ['.bc-nome', '.bc-conti-posto .conta'],
};
const GIOCHI = {
  briscola: { n: 2 }, scopa: { n: 2 }, scopone: { n: 4 }, rubamazzo: { n: 2 }, tressette: { n: 2, options: { punti: 21 } },
  'sette-e-mezzo': { n: 3, options: { mani: 10, monete: 10 } }, cucu: { n: 3 }, 'mercante-in-rete': { n: 3, options: { monete: 30 } },
  'scala-40': { n: 2, options: { uscita: 'una mano sola' } }, ramino: { n: 2, options: { uscita: 'una mano sola' } }, burraco: { n: 4, options: { punti: 0 } }, tombola: { n: 2, options: { cartelle: 1 } }, asino: { n: 3, mosse: 6 }, oca: { n: 3 },
  trentuno: { n: 3 },
  quiz: { n: 3 },
  'scopa-15': { n: 2 }, cirulla: { n: 2, options: { punti: 26 } }, traversone: { n: 3, options: { punti: 21, fine: 'primo' } },
  'briscola-chiamata': { n: 5 },
};
const giochi = Object.keys(GIOCHI).filter((g) => !onlyGames || onlyGames.includes(g));
// V: altre disposizioni da guardare oltre a quelle di GIOCHI (la Scopa in quattro, a coppie)
const VISTE_IN_PIU = { 'scopa-4': { gioco: 'scopa', n: 4 }, 'tressette-4': { gioco: 'tressette', n: 4, options: { punti: 21 } } };

const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const fails = [];
const ok = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const check = (crit, label, cond, detail = '') => { (cond ? ok : fails).push(`${crit} ${label}${cond ? '' : `: ${detail}`}`); if (!cond) console.error(`✗ ${crit} ${label}: ${detail}`); };
const want = (crit) => !only.length || only.includes(crit);

// ---------- giocatori finti ----------
class Giocatore {
  constructor(code, i, nome = NAMES[i]){ this.code = code; this.i = i; this.name = nome; this.key = `prova-partita-${code}-${i}-chiave`; this.st = null; this.n = 0; this.fermo = false; }
  apri(){
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${this.code}/ws?role=p`, { origin: srv.url });
      this.ws.on('open', () => this.ws.send(JSON.stringify({ t: 'ciao', name: this.name, key: this.key })));
      this.ws.on('error', reject);
      this.ws.on('message', (d) => {
        const text = d.toString(); if (text === 'pong') return;
        const m = JSON.parse(text);
        if (m.t === 'stato'){ this.st = m; this.n++; if (m.me) resolve(); this.T?.arrivato(this); }
        else if (m.t === 'errore'){ this.err = m; this.T?.respinto(this); }
      });
    });
  }
  send(m){ this.ws.send(JSON.stringify(m)); }
  chiudi(){ try { this.ws.close(); } catch { /* */ } }
}

class Tavolo {
  constructor(code, gs, seed){ this.code = code; this.gs = gs; this.rnd = rng(seed); this.mosse = 0; this.fermo = true; this.ritardo = 4; this.finche = null; this.scegli = null; for (const g of gs) g.T = this; }
  get st(){ return this.gs[0].st; }
  arrivato(g){
    if (this.finche && !this.fermo && this.finche(this)){ this.fermo = true; this.risolvi?.(true); return; }
    this.prova(g);
  }
  respinto(g){ setTimeout(() => this.prova(g), 20); }
  prova(g){
    if (this.fermo || g.fermo || g.st?.table.phase !== 'partita' || !g.st.legal?.length) return;
    clearTimeout(g.timer);
    g.timer = setTimeout(() => {
      if (this.fermo || g.fermo || g.st?.table.phase !== 'partita' || !g.st.legal?.length) return;
      const legal = g.st.legal;
      // «Chiudi la partita» (Sette e mezzo) chiude per tutti: a caso non si sceglie, se c'è altro da fare
      const pool = legal.some((a) => a.type !== 'chiudi') ? legal.filter((a) => a.type !== 'chiudi') : legal;
      // al capotavola che non tiene il banco, a fine mano, resta solo «Chiudi»: aspetta il banco (o il tavolo) che va avanti
      if (g.st.table.game === 'sette-e-mezzo' && legal.every((a) => a.type === 'chiudi')) return;
      const m = this.scegli?.(g.st, legal, this.rnd) || pool[Math.floor(this.rnd() * pool.length)];
      this.mosse++; g.send({ t: 'mossa', action: m });
    }, this.ritardo);
  }
  /** Gioca da solo finché cond(T) è vera (o la partita finisce). fermi: posti che non muovono (li muove il browser). */
  avanza(cond, { fermi = [], ritardo = 4, scegli = null, ms = 120000 } = {}){
    this.finche = (T) => cond(T) || T.st.table.phase === 'fine';
    this.scegli = scegli; this.ritardo = ritardo;
    for (const g of this.gs) g.fermo = fermi.includes(g.i);
    if (this.finche(this)){ this.fermo = true; return Promise.resolve(true); }
    this.fermo = false;
    return new Promise((resolve) => {
      const t = setTimeout(() => { this.fermo = true; resolve(false); }, ms);
      this.risolvi = (v) => { clearTimeout(t); resolve(v); };
      for (const g of this.gs) this.prova(g);
    });
  }
  /** Gli altri giocano da soli (con calma), il posto 0 lo muove il browser. */
  gliAltri({ ritardo = 250, scegli = null } = {}){ this.finche = null; this.scegli = scegli; this.ritardo = ritardo; for (const g of this.gs) g.fermo = g.i === 0; this.fermo = false; for (const g of this.gs) this.prova(g); }
  ferma(){ this.fermo = true; }
  chiudi(){ this.fermo = true; for (const g of this.gs){ clearTimeout(g.timer); g.chiudi(); } }
}

/**
 * Fissa il seme della prossima partita del server, per una situazione che non deve dipendere dalla fortuna (B-4). Il
 * seme nasce da 16 byte di crypto.getRandomValues (newSeed in packages/engine/src/rng.js) e il server di sviluppo gira
 * in questo processo: la prossima richiesta di 16 byte riceve il seme dato, poi torna il generatore vero. Restituisce
 * una funzione che lo disarma se nessuno l'ha usato.
 */
function semeFisso(hex){
  const c = globalThis.crypto, vero = c.getRandomValues;
  const byte = Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16));
  c.getRandomValues = function (a){
    if (a instanceof Uint8Array && a.length === 16){ delete c.getRandomValues; a.set(byte); return a; }
    return vero.call(c, a);
  };
  return () => { delete c.getRandomValues; };
}

async function tavolo(game, { n, options = {}, seed = 7, seme = null, nomi = null, computer = 0 } = {}){
  const r = await fetch(`${srv.url}/api/tavoli`, { method: 'POST' });
  const { code } = await r.json();
  const gs = [];
  for (let i = 0; i < n; i++){ const g = new Giocatore(code, i, nomi?.[i]); await g.apri(); gs.push(g); }
  const T = new Tavolo(code, gs, seed);
  const all = async (f, ms = 5000) => { const t0 = Date.now(); while (!gs.every((g) => g.st && f(g.st))){ if (Date.now() - t0 > ms) throw new Error(`${game}: il tavolo non risponde`); await sleep(10); } };
  gs[0].send({ t: 'gioco', game, options });
  await all((s) => s.table.game === game);
  // computer: quanti computer si siedono (li muove il tavolo), dopo le persone
  for (let k = 1; k <= computer; k++){ gs[0].send({ t: 'bot', level: 'normale' }); await all((s) => s.table.members.filter((m) => m.bot).length === k); }
  // senza un seme esplicito le carte dipendono dal `seed` della prova: la stessa prova dà sempre la stessa partita
  // (prima il mazzo era a caso e qualche controllo, come il tetto delle parole, andava rosso una volta su tante)
  const disarma = semeFisso(seme || ((seed >>> 0) + 0x9e3779b1 >>> 0).toString(16).padStart(32, '0'));
  try {
    gs[0].send({ t: 'via' });
    await all((s) => s.table.phase === 'partita' && s.view);
  } finally { disarma(); }
  return T;
}

/** Apre il telefono del giocatore i (stessa chiave) o la TV. conferma: 'due' per il doppio tocco. modo: il modo del
 *  tavolo scritto dall'Inizio (sessionStorage desco.modo.<CODICE>, 08 §8.2). */
async function apri(T, { i = 0, tv = false, viewport, conferma = null, modo = null, movimento = 'reduce', suggerimento = false } = {}){
  const ctx = await browser.newContext({ viewport: viewport || (tv ? TV : TEL[0]), deviceScaleFactor: tv ? 1 : 2, hasTouch: !tv, reducedMotion: movimento });
  const g = T.gs[i];
  // il suggerimento dei posti compatti («Tocca un nome…», una volta sola) si dà per già visto, tranne in B-13
  await ctx.addInitScript(([k, nm, c, code, modo, sug]) => { try { localStorage.setItem('desco.chiave', k); localStorage.setItem('desco.nome', nm); localStorage.setItem('desco.intro', '1'); if (!sug) localStorage.setItem('desco.aiuto.posti', '1'); if (c) localStorage.setItem('desco.conferma', c); if (modo) sessionStorage.setItem(`desco.modo.${code}`, modo); } catch { /* */ } }, [g.key, g.name, conferma, T.code, modo, suggerimento]);
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', (e) => p.errori.push(e.message));
  await p.goto(`${srv.url}/#/${tv ? 'tv' : 't'}/${T.code}`);
  await p.waitForSelector(tv ? '.tv-tavolo' : '.tel-barra', { timeout: 10000 });
  await p.waitForTimeout(400);
  p.ctx = ctx;
  return p;
}
const shot = (p, name) => p.screenshot({ path: `${OUT}partita-${name}.png` });

// ---------- misure comuni nella pagina del telefono ----------
async function misuraTelefono(p, crit, label){
  const m = await p.evaluate(pageAudit);
  if (want('B-8')){
    // §8: carte del tavolo ≥ 56 px; facce piccole (giochi calati, ultima presa, premi del Mercante, .mini-faccia) ≥ 40 px;
    // i dorsi accanto ai nomi (.mini, senza indice) non contano, né il mazzo coperto del Cucù. Le carte sui posti del
    // tavolo rotondo sono facce piccole: «le carte di ogni giocatore stanno sul suo posto, ≥ 40» (11-tavolo-leggibile.md)
    const tav = await p.evaluate(() => [...document.querySelectorAll('.tel-tavolo :is(.carta, .mr-fig)')].filter((el) => el.getClientRects().length).map((el) => ({
      cls: [...el.classList].filter((c) => !/^seme-|^m-/.test(c)).join(' '), w: Math.round(el.getBoundingClientRect().width),
      tipo: el.matches('.mini') || el.closest('.cu-mazzo-tavolo') ? 'mini' : el.matches('.mini-faccia') || el.closest('.bu-gioco, .s4-gioco, .ts-pila, .ts-pescata, .mr-premio, .cu-posto, .cu-centro, .tel-tavolo .sc-mossa') ? 'piccola' : 'tavolo' })));
    const small = tav.filter((c) => (c.tipo === 'tavolo' && c.w < 56) || (c.tipo === 'piccola' && c.w < 40));
    check('B-8', `${label}: carte del tavolo ≥ 56 px, facce piccole ≥ 40 px`, !small.length, small.map((c) => `${c.tipo} ${c.cls} ${c.w}`).join(', '));
    // grandi ma tagliate non servono: le facce sul tavolo stanno intere nel riquadro del tavolo, senza scorrerlo (la
    // Briscola chiamata a 360×640 le aveva sotto il bordo, fuori vista). Non contano i dorsi e le file che scorrono di
    // lato dentro il tavolo.
    const fuori = await p.evaluate(() => {
      const tav = document.querySelector('.tel-tavolo');
      if (!tav) return [];
      const b = tav.getBoundingClientRect();   // il legno è un'ombra fuori dal riquadro: dentro si vede tutto
      const scorre = (el) => { for (let e = el.parentElement; e && e !== tav; e = e.parentElement){ const o = getComputedStyle(e); if (/auto|scroll/.test(o.overflowX + o.overflowY)) return true; } return false; };
      return [...tav.querySelectorAll('.carta:not(.mini)')].filter((el) => el.getClientRects().length && !scorre(el)).map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.top < b.top - 1 || r.bottom > b.bottom + 1 || r.left < b.left - 1 || r.right > b.right + 1)
        .map(({ el, r }) => `${[...el.classList].filter((c) => !/^seme-|^m-/.test(c)).join(' ')} ${Math.round(r.top)}-${Math.round(r.bottom)} (tavolo ${Math.round(b.top)}-${Math.round(b.bottom)})`);
    });
    check('B-8', `${label}: facce del tavolo intere nel riquadro`, !fuori.length, fuori.slice(0, 4).join(', '));
    const idx = m.cards.filter((c) => c.corner != null && c.ctx !== 'menu' && c.cornerFont < 12);
    check('B-8', `${label}: indici ≥ 12 px`, !idx.length, idx.map((c) => `${c.ctx} ${c.cornerFont}`).join(', '));
  }
  if (want('B-6')){
    const bar = await p.evaluate(() => {
      const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
      const bars = [...document.querySelectorAll('.barra-azioni')];
      const many = bars.map((b) => [...b.children].filter((c) => c.matches('.btn') && vis(c)).length).filter((k) => k > 2);
      const dis = [...document.querySelectorAll('.tel button:disabled, .tel .btn[aria-disabled="true"]')].filter(vis).map((b) => b.textContent.trim().slice(0, 30));
      return { many, dis };
    });
    check('B-6', `${label}: al massimo 2 pulsanti più «Altro…»`, !bar.many.length, JSON.stringify(bar.many));
    check('B-6', `${label}: nessun pulsante spento visibile`, !bar.dis.length, bar.dis.join(' | '));
  }
  check(crit, `${label}: niente trabocco orizzontale`, m.scrollW <= m.vw, `${m.scrollW} su ${m.vw}`);
  // le carte della mano non escono dai lati (una fila troppo larga viene tagliata dal cassetto, senza barra). Fanno
  // eccezione le mani lunghe che scorrono di lato (10 §2: Burraco e Scala 40, due file al massimo): una carta oltre il
  // bordo dentro una parte che scorre in orizzontale, ed è tutta nello schermo, si raggiunge con il dito
  const fuori = await p.evaluate(() => {
    const scorre = (el) => { for (let e = el.parentElement; e && !e.classList.contains('tel-mano'); e = e.parentElement){ if (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1){ const b = e.getBoundingClientRect(); return b.left >= -.5 && b.right <= innerWidth + .5; } } return false; };
    return [...document.querySelectorAll('.tel-mano .carta')].filter((el) => el.getClientRects().length && !scorre(el))
      .map((el) => el.getBoundingClientRect()).filter((r) => r.left < -.5 || r.right > innerWidth + .5).map((r) => `${Math.round(r.left)}…${Math.round(r.right)}`);
  });
  check(crit, `${label}: carte della mano dentro lo schermo`, !fuori.length, fuori.slice(0, 4).join(', '));
  // valutazione 3 e 6: nessuna carta copre nomi, pedine e contatori del tavolo; valutazione 2 e 16: le scritte del
  // tavolo non escono dallo schermo né dalla parte visibile del tavolo
  const coperti = await p.evaluate(copertiDaCarte, '.tel-tavolo');
  check(crit, `${label}: nessuna carta copre nomi, pedine e contatori`, !coperti.length, coperti.slice(0, 4).join(' · '));
  const tagliate = await p.evaluate(scritteTagliate, '.tel-tavolo');
  check(crit, `${label}: scritte del tavolo intere, dentro lo schermo`, !tagliate.length, tagliate.slice(0, 4).join(' · '));
  // valutazione dopo l'unione, 1: il nome in alto della Scopa a 360 px ridotto a «E…» dalle pillole accanto
  const stretti = await p.evaluate(nomiStretti, '.tel-tavolo .chi-nome, .tel-tavolo .posto-nome');
  check(crit, `${label}: i nomi del tavolo entrano interi`, !stretti.length, stretti.slice(0, 4).join(' · '));
  if (want('B9')){
    // 05 P0-7 e P0-8: contrasti dei testi, testi del telefono ≥ 13 px, nessun testo sovrapposto. Le sovrapposizioni si
    // misurano sulla parte che si vede: ogni testo è ritagliato dai contenitori che scorrono (tavolo, cassetto, fine)
    const pb = problemi(m, { schermo: 'telefono', sovrapposizioni: false, bersagli: false });
    // i disegni delle figure del Mercante hanno i loro colori: il contrasto del colore del testo non le riguarda; il nome
    // del gioco che non sta nella barra (.non-sta, adattaBarra di partita.js) è tolto alla vista apposta (opacità 0) e
    // resta per il lettore di schermo: non ha un contrasto da misurare
    const con = pb.filter((x) => /^contrasto/.test(x) && !/mr-emoji|\.non-sta\b/.test(x)), pic = pb.filter((x) => /^testo di/.test(x));
    check('B9', `${label}: contrasti dei testi`, !con.length, con.slice(0, 5).join(' · '));
    check('B9', `${label}: testi ≥ 13 px`, !pic.length, pic.slice(0, 5).join(' · '));
    const sov = await p.evaluate(sovrapposti);
    check('B9', `${label}: nessun testo sovrapposto`, !sov.length, sov.slice(0, 5).join(' · '));
  } else {
    const pb = problemi(m, { schermo: 'telefono', sovrapposizioni: true }).filter((x) => !/^bersaglio|^contrasto/.test(x));
    if (pb.length) console.log(`  · ${label}: ${pb.slice(0, 6).join(' · ')}`);
  }
  return m;
}

/** Testi che si sovrappongono nella parte visibile (nel browser). → ['«a» e «b» 12×8', …] */
function sovrapposti(tutti = false){
  const vis = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; } return true; };
  const clip = (el, r) => {
    let { left, top, right, bottom } = r;
    for (let e = el; e && e !== document.body; e = e.parentElement){
      const cs = getComputedStyle(e);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible'){ const q = e.getBoundingClientRect(); left = Math.max(left, q.left); top = Math.max(top, q.top); right = Math.min(right, q.right); bottom = Math.min(bottom, q.bottom); }
    }
    return { left, top, right, bottom, w: right - left, h: bottom - top };
  };
  const boxes = [];
  const walk = document.createTreeWalker(document.querySelector('.tel') || document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()){
    const t = n.textContent.trim();
    // .solo-voce: il testo per il lettore di schermo, ritagliato a 1 px (il suo rettangolo di testo resta lungo)
    if (!t || !n.parentElement || !vis(n.parentElement) || n.parentElement.closest('.carta, svg, .mr-fig, .solo-voce')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()){ const c = clip(n.parentElement, r); if (c.w > 1 && c.h > 1) boxes.push({ el: n.parentElement, t: t.slice(0, 30), ...c }); }
  }
  const out = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++){
    const a = boxes[i], b = boxes[j];
    if (a.el === b.el) continue;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w > 2 && h > 2){
      // chi sta sopra copre l'altro (un pulsante fisso sopra il pannello che scorre): conta solo se si vedono tutti e due
      const x = Math.max(a.left, b.left) + w / 2, y = Math.max(a.top, b.top) + h / 2;
      const top = document.elementFromPoint(x, y);
      const sopraA = top && (a.el.contains(top) || top.contains(a.el)), sopraB = top && (b.el.contains(top) || top.contains(b.el));
      // con tutti (TV): conta anche chi è coperto, ma non le righe che si toccano di pochi px (numero grande sopra la parola)
      if (tutti ? w > 8 && h > 10 : sopraA && sopraB || (!sopraA && !sopraB)) out.push(`«${a.t}» e «${b.t}» ${Math.round(w)}×${Math.round(h)}`);
    }
  }
  return out;
}

/** Le scritte che informano tagliate dal bordo (valutazione 2 e 16: le scritte della Scala 40 a 360 px, il contatore
 *  del mazzo della Briscola a 360×640): di lato, fuori dallo schermo anche solo in parte; in alto e in basso, a metà sul
 *  bordo della parte visibile del contenitore (root), che le taglia. Una scritta tutta sotto la piega di un tavolo che
 *  scorre apposta (Burraco, Scopa) si raggiunge scorrendo e non conta; nemmeno le fasce che scorrono di lato apposta (i
 *  posti del Sette e mezzo), se la fascia è tutta nello schermo. → ['«30 carte» 46,355–140,385 fuori da 0,40–360,370', …] */
function scritteTagliate(root, sel = '.chi-nome, .conta, .targhetta, .stato-etichetta, .mr-fig-nome'){
  const box = document.querySelector(root);
  if (!box) return [];
  const vis = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; } return true; };
  const scorreDiLato = (el) => { for (let e = el.parentElement; e && e !== box; e = e.parentElement){ if (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1){ const q = e.getBoundingClientRect(); return q.left >= -.5 && q.right <= innerWidth + .5; } } return false; };
  const a = box.getBoundingClientRect();
  const L = Math.max(a.left, 0), R = Math.min(a.right, innerWidth), T = Math.max(a.top, 0), B = Math.min(a.bottom, innerHeight);
  const out = [];
  for (const el of box.querySelectorAll(sel)){
    if (el.closest('.solo-voce') || !vis(el) || scorreDiLato(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const aMeta = (r.top < T - .5 && r.bottom > T + .5) || (r.top < B - .5 && r.bottom > B + .5);
    if (r.left < L - .5 || r.right > R + .5 || aMeta) out.push(`«${el.textContent.trim().slice(0, 24)}» ${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)} fuori da ${Math.round(L)},${Math.round(T)}–${Math.round(R)},${Math.round(B)}`);
  }
  return out;
}

/** I nomi che non entrano nel loro riquadro (scrollWidth > clientWidth: tagliati o con i puntini). → ['Mariangela 212 su 180'] */
function nomiStretti(sel){
  return [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length && el.scrollWidth > el.clientWidth + 1)
    .map((el) => `${el.textContent.trim().slice(0, 24)} ${el.scrollWidth} su ${el.clientWidth}`);
}

/** Sulla TV: tavolo, barra e momento dentro lo schermo; nessuna scritta coperta da una carta; i nomi interi. */
async function misuraTV(tv, crit, label){
  const fuori = await tv.evaluate(() => [...document.querySelectorAll('.tv-gioco > header *, .tv-tavolo *, .tv-gioco .momento')].filter((el) => {
    if (el.closest('.solo-voce, svg') || !el.getClientRects().length) return false;
    const q = el.getBoundingClientRect();
    return q.width > 1 && q.height > 1 && (q.left < -.5 || q.top < -.5 || q.right > innerWidth + .5 || q.bottom > innerHeight + .5);
  }).map((el) => { const q = el.getBoundingClientRect(); return `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join('.')} ${Math.round(q.left)},${Math.round(q.top)}–${Math.round(q.right)},${Math.round(q.bottom)}`; }));
  const coperti = await tv.evaluate(copertiDaCarte, '.tv-tavolo');
  const tagliate = await tv.evaluate(scritteTagliate, '.tv-tavolo');
  const stretti = await tv.evaluate(nomiStretti, '.tv-tavolo .chi-nome, .tv-tavolo .posto-nome');
  // sulla TV niente scorre e niente sta sopra apposta: ogni testo che ne tocca un altro conta, anche se uno lo copre
  const sov = await tv.evaluate(sovrapposti, true);
  check(crit, `${label}: tutto dentro lo schermo`, !fuori.length, fuori.slice(0, 4).join(' · '));
  check(crit, `${label}: nessun testo sovrapposto`, !sov.length, sov.slice(0, 4).join(' · '));
  check(crit, `${label}: nessuna carta copre nomi, pedine e contatori`, !coperti.length, coperti.slice(0, 4).join(' · '));
  check(crit, `${label}: scritte intere, non tagliate dal bordo`, !tagliate.length, tagliate.slice(0, 4).join(' · '));
  check(crit, `${label}: i nomi entrano interi (scrollWidth ≤ clientWidth)`, !stretti.length, stretti.slice(0, 4).join(' · '));
}

// ---------- B-1: la fine di ogni gioco ----------
async function provaFine(game){
  const cfg = GIOCHI[game];
  const T = await tavolo(game, { n: cfg.n, options: cfg.options, seed: 11 });
  try {
    const fine = await T.avanza((t) => t.st.table.phase === 'fine', { ms: ['tombola', 'mercante-in-rete'].includes(game) ? 720000 : 240000 });
    check('B-1', `${game}: la partita finisce`, fine && T.st.table.phase === 'fine', `fase ${T.st.table.phase}, ${T.mosse} mosse`);
    if (T.st.table.phase !== 'fine') return;
    for (const vp of TEL){
      for (const i of [0, 1]){
        const p = await apri(T, { i, viewport: vp });
        await p.waitForSelector('.tel-fine');
        const who = i === 0 ? 'capotavola' : 'ospite';
        const r = await p.evaluate(() => {
          const piede = [...document.querySelectorAll('.tel-fine-piede .btn')].map((b) => { const q = b.getBoundingClientRect(); return { act: b.dataset.act, text: b.textContent.trim(), in: q.left >= 0 && q.top >= 0 && q.right <= innerWidth + .5 && q.bottom <= innerHeight + .5 }; });
          const corpo = document.querySelector('.tel-fine-corpo');
          corpo.scrollTop = corpo.scrollHeight;
          const last = corpo.lastElementChild?.getBoundingClientRect(), box = corpo.getBoundingClientRect();
          return { piede, raggiunge: !last || last.bottom <= box.bottom + 1, scrollW: document.documentElement.scrollWidth, vw: innerWidth, scrollY: document.scrollingElement.scrollTop };
        });
        const label = `${game} ${vp.width}×${vp.height} ${who}`;
        const main = i === 0 ? 'ancora' : 'esci';
        const b = r.piede.find((x) => x.act === main);
        check('B-1', `${label}: «${i === 0 ? 'Un’altra partita' : 'Lascia il tavolo'}» nello schermo`, b && b.in && r.piede.every((x) => x.in), JSON.stringify(r.piede));
        check('B-1', `${label}: la tabella si raggiunge scorrendo il pannello`, r.raggiunge && r.scrollY === 0);
        check('B-1', `${label}: scrollWidth = innerWidth`, r.scrollW === r.vw, `${r.scrollW} su ${r.vw}`);
        if (vp.width === 360){ await p.evaluate(() => { document.querySelector('.tel-fine-corpo').scrollTop = 0; }); await shot(p, `${game}-fine-${who}`); await misuraTelefono(p, 'B-1', label); }
        if (p.errori.length) check('B-1', `${label}: nessun errore nella pagina`, false, p.errori.join(' | '));
        await p.ctx.close();
      }
    }
    if (want('B-7')){
      const tv = await apri(T, { tv: true });
      await tv.waitForSelector('.tv-fine');
      const f = await tv.evaluate(() => { const el = document.querySelector('.tv-fine'); const r = el.getBoundingClientRect(); return { z: Number(getComputedStyle(el).zIndex), in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, fascia: el.classList.contains('fascia') }; });
      check('B-7', `${game} TV: .tv-fine sopra a tutto (z ${f.z}) e nello schermo`, f.z >= 30 && f.in, JSON.stringify(f));
      // con il conto dell'ultima smazzata sul tavolo (Scopa, Scopone, Tressette) la fine è una fascia in alto: il conto
      // sotto entra tutto, i posti non ci sono, la fascia sta sopra (backlog #7)
      if (f.fascia) await contoTV(tv, `${game} TV fine`, 'B-7');
      const m = await tv.evaluate(pageAudit);
      // 14 §1, regola 9: sulla TV i testi che informano sono di almeno 28 px a 1920 («testo TV di …»), non più 24
      const pb = problemi(m, { schermo: 'tv', bersagli: false }).filter((x) => /^testo (TV )?di/.test(x));
      check('B-7', `${game} TV fine: testi ≥ 28 px`, !pb.length, pb.slice(0, 4).join(' · '));
      await shot(tv, `${game}-fine-tv`);
      await tv.ctx.close();
    }
  } finally { T.chiudi(); }
}

// ---------- una partita a metà: telefono e TV (B-5 frase, B-6, B-7, B-8) ----------
async function provaMeta(game){
  const cfg = GIOCHI[game];
  // se la partita finisce prima di metà (Oca e Asino possono essere corte) si riprova con un altro tavolo, tre volte
  let T;
  for (let prova = 1; ; prova++){
    T = await tavolo(game, { n: cfg.n, options: cfg.options, seed: 5 + (prova - 1) * 7 });
    await T.avanza((t) => t.mosse >= (cfg.mosse || 14) && t.st.legal.length > 0 && t.st.table.phase === 'partita', { ms: 60000 });
    if (T.st.table.phase === 'partita' || prova === 3) break;
    T.chiudi();
  }
  try {
    for (const vp of TEL.slice(0, 2)){
      const p = await apri(T, { viewport: vp });
      const label = `${game} ${vp.width}×${vp.height}`;
      await misuraTelefono(p, 'B-8', label);
      const mom = await p.evaluate(() => [...document.querySelectorAll('.momento')].map((e) => ({ live: e.getAttribute('aria-live'), text: e.textContent.trim() })));
      check('B-5', `${label}: un solo .momento con aria-live`, mom.length === 1 && mom[0].live === 'polite', JSON.stringify(mom));
      if (mom[0]) check('B-5', `${label}: niente «a lui» né «a» davanti a vocale`, !/a lui|\ba [AEIOU]/.test(mom[0].text), mom[0].text);
      if (vp.width === 360) await shot(p, `${game}-telefono`);
      if (p.errori.length) check('B-5', `${label}: nessun errore nella pagina`, false, p.errori.join(' | '));
      await p.ctx.close();
    }
    if (want('B-7') || want('B-8')){
      const tv = await apri(T, { tv: true });
      const m = await tv.evaluate(pageAudit);
      const testi = problemi(m, { schermo: 'tv', bersagli: false, sovrapposizioni: false }).filter((x) => /^testo (TV )?di/.test(x));
      check('B-7', `${game} TV: testi ≥ 28 px`, !testi.length, testi.slice(0, 4).join(' · '));
      const idx = m.cards.filter((c) => c.corner != null && c.ctx === 'tavolo-tv' && c.cornerFont < 26);
      check('B-8', `${game} TV: indici ≥ 26 px`, !idx.length, idx.map((c) => `${c.cornerFont} (carta ${c.w})`).slice(0, 4).join(', '));
      const sz = await tv.evaluate(([nome, punti]) => {
        const fs = (el) => parseFloat(getComputedStyle(el).fontSize);
        const vis = (el) => el.getClientRects().length > 0;
        const n = [...document.querySelectorAll(`.tv-tavolo :is(.posto-nome, ${nome})`)].filter(vis).map(fs);
        const p = [...document.querySelectorAll(`.tv-tavolo :is(.punti, ${punti})`)].filter(vis).map(fs);
        return { nome: Math.max(0, ...n), punti: p.length ? Math.min(...p) : null };
      }, PUNTI[game] || ['.posto-nome', '.punti']);
      check('B-7', `${game} TV: punteggi grandi almeno quanto i nomi`, sz.punti == null || sz.punti >= sz.nome, JSON.stringify(sz));
      await misuraTV(tv, 'B-7', `${game} TV`);
      await shot(tv, `${game}-tv`);
      await tv.ctx.close();
    }
  } finally { T.chiudi(); }
}

// ---------- B-7: la TV con tutti i posti e nomi lunghi (valutazione 31-33, 38, 40, 52) ----------
// I giochi in quattro o cinque, con i nomi lunghi delle prove dei giochi (Nonna Ada, Mariangela): la presa ferma sul
// tavolo non copre il nome di chi sta sotto, i nomi del Cucù vanno a capo invece di tagliarsi. Il Mercante nelle sue tre
// fasi (asta, estrazione, carte in vendita), in tre e in sei, anche sul telefono a 360×640.
const NOMI_LUNGHI = ['Anna', 'Nonna Ada', 'Zio Pino', 'Mariangela', 'Bartolomeo', 'Francesca', 'Massimiliano', 'Gino', 'Carla', 'Peppe', 'Margherita', 'Ugo', 'Elisabetta', 'Leo'];
const TV_PIENA = {
  tressette: { n: 4, quando: (v) => (v.trick || []).length >= 3 },
  rubamazzo: { n: 4, quando: (v) => (v.table || []).length >= 4 },
  cucu: { n: 5, quando: () => true },
};
async function provaTVPiena(){
  for (const [game, cfg] of Object.entries(TV_PIENA)){
    if (onlyGames && !onlyGames.includes(game)) continue;
    const T = await tavolo(game, { n: cfg.n, options: cfg.options, seed: 5, nomi: NOMI_LUNGHI });
    try {
      await T.avanza((t) => t.mosse >= 8 && t.st.table.phase === 'partita' && cfg.quando(t.st.view), { ms: 60000 });
      const tv = await apri(T, { tv: true });
      await misuraTV(tv, 'B-7', `${game} in ${cfg.n} TV`);
      await shot(tv, `${game}-${cfg.n}-tv`);
      await tv.ctx.close();
    } finally { T.chiudi(); }
  }
}
async function provaMercanteFasi(){
  if (onlyGames && !onlyGames.includes('mercante-in-rete')) return;
  for (const n of [3, 6, 8, 14]){
    const T = await tavolo('mercante-in-rete', { n, options: { monete: 30 }, seed: 5, nomi: NOMI_LUNGHI });
    try {
      // i giocatori finti scelgono a caso; qui li si guida un poco: all'asta offrono, poi mettono carte in vendita
      const una = (tipo) => (st, legal, rnd) => { const m = legal.filter((x) => x.type === tipo); return m.length ? m[Math.floor(rnd() * m.length)] : null; };
      for (const [fase, quando, scegli] of [
        ['asta', (v) => v.phase === 'asta' && v.lot && v.lot.by != null, una('offri')],
        ['estrazione', (v) => v.phase === 'estrazione' && v.drawn.length >= 2, una('estrai')],
        ['offerte', (v) => (v.phase === 'estrazione' || v.phase === 'premi') && v.offers.length >= 3, una('vendi')],
      ]){
        await T.avanza((t) => t.st.table.phase === 'partita' && quando(t.st.view), { ms: 60000, scegli });
        if (T.st.table.phase !== 'partita' || !quando(T.st.view)){ check('B-7', `mercante in ${n}: si arriva a «${fase}»`, false, `${T.st.table.phase} ${T.st.view?.phase}`); continue; }
        const tv = await apri(T, { tv: true });
        await misuraTV(tv, 'B-7', `mercante in ${n} TV, ${fase}`);
        await shot(tv, `mercante-in-rete-${n}-tv-${fase}`);
        await tv.ctx.close();
        const p = await apri(T, { viewport: TEL[0] });
        await misuraTelefono(p, 'B-8', `mercante in ${n} ${TEL[0].width}×${TEL[0].height}, ${fase}`);
        await shot(p, `mercante-in-rete-${n}-telefono-${fase}`);
        await p.ctx.close();
      }
    } finally { T.chiudi(); }
  }
}

// ---------- B-2: Burraco con molti giochi e una mano lunga ----------
async function provaBurraco(){
  // Anna (posto 0) non cala mai e raccoglie gli scarti appena può, così la sua mano cresce; gli altri calano volentieri,
  // così la tavola si riempie di giochi. Se una partita non arriva alla situazione, si prova con un altro seme.
  const scegli = (st, legal, rnd) => {
    const by = (t) => legal.filter((a) => a.type === t);
    const pick = (l) => l[Math.floor(rnd() * l.length)];
    if (st.me?.seat === 0){
      if (by('raccogli').length) return by('raccogli')[0];
      if (by('pesca').length) return by('pesca')[0];
      return by('scarta').length ? pick(by('scarta')) : null;
    }
    // con poche carte gli altri non calano: chi chiude finisce la mano prima che la situazione arrivi (la prova del
    // 04/12 dopo l'unione con PL-C è stata rossa una volta così: mano finita con 12 carte e 7 giochi)
    if ((st.view.hand || []).length <= 4){
      if (by('pesca').length) return by('pesca')[0];
      if (by('scarta').length) return pick(by('scarta'));
    }
    if (by('raccogli').length && rnd() < .5) return by('raccogli')[0];
    const cala = by('cala').concat(by('attacca'));
    if (cala.length && rnd() < .85) return pick(cala);
    return null;
  };
  let T = null;
  for (const seed of [3, 5, 8, 13, 21]){
    T = await tavolo('burraco', { n: 4, options: { punti: 0 }, seed });
    const ok = await T.avanza((t) => t.st.view?.hand?.length >= 14 && (t.st.view.melds || []).length >= 6 && t.st.legal.length > 0, { scegli, ms: 60000 });
    if (ok && T.st.table.phase === 'partita') break;
    T.chiudi();
  }
  const melds = (st) => (st.view.melds || []).length;
  try {
    const st = T.st;
    const got = st.table.phase === 'partita' && st.view.hand?.length >= 14 && melds(st) >= 6;
    check('B-2', 'burraco: situazione con almeno 6 giochi e 14 carte', got, `mano ${st.view.hand?.length}, giochi ${melds(st)}, fase ${st.table.phase}`);
    if (!got) return;
    for (const vp of [{ width: 360, height: 640 }, { width: 390, height: 844 }]){
      const p = await apri(T, { viewport: vp });
      const label = `burraco ${vp.width}×${vp.height}`;
      const r = await p.evaluate(() => {
        const box = document.querySelector('.tel-mano').getBoundingClientRect();
        const cards = [...document.querySelectorAll('.tel-mano [data-play^="c:"], .tel-mano .bu-fila .carta')];
        const rows = new Map();
        for (const c of cards){ const q = c.getBoundingClientRect(); const k = Math.round(q.top); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(q); }
        const bad = [];
        // 10 §2: oltre due file la mano scorre di lato (.mano-scorre, overflow-x): una carta oltre il bordo destro si
        // raggiunge scorrendo, ma lo scorrimento parte dalla prima carta di ogni fila, che sta nello schermo
        const lato = document.querySelector('.tel-mano .mano-scorre');
        const lb = lato.getBoundingClientRect();
        const scorreDiLato = /auto|scroll/.test(getComputedStyle(lato).overflowX) && lato.scrollWidth > lato.clientWidth + 1 && lato.scrollLeft === 0
          && lb.left >= -.5 && lb.right <= innerWidth + .5;
        for (const row of rows.values()){
          row.sort((a, b) => a.left - b.left);
          row.forEach((q, j) => {
            const visible = j < row.length - 1 ? row[j + 1].left - q.left : q.width;
            if (visible < 28) bad.push(`visibile ${Math.round(visible * 10) / 10}`);
            const fuori = q.left < -0.5 || q.right > innerWidth + .5;
            const raggiungibile = scorreDiLato && j > 0 && q.left >= lb.left - .5;
            if (fuori && !raggiungibile) bad.push(`fuori in orizzontale ${Math.round(q.left)}…${Math.round(q.right)}`);
            if (q.top < box.top - q.height || q.bottom > innerHeight + q.height) bad.push('fuori in verticale');
          });
          if (row[0].left < lb.left - .5) bad.push(`prima carta della fila tagliata ${Math.round(row[0].left)}`);
        }
        const scroller = document.querySelector('.tel-mano');
        return { n: cards.length, rows: rows.size, bad, scrollW: document.documentElement.scrollWidth, vw: innerWidth, scorre: scroller.scrollHeight > scroller.clientHeight, diLato: scorreDiLato };
      });
      check('B-2', `${label}: ${r.n} carte in ${r.rows} file, ognuna con almeno 28 px visibili e nello schermo (o raggiungibile scorrendo la mano di lato)`, r.n >= 14 && !r.bad.length, r.bad.slice(0, 5).join(', ') || `${r.n} carte${r.diLato ? ', la mano scorre di lato' : ''}`);
      // 10 §2: le mani lunghe stanno in due file al massimo e scorrono di lato (le carte hanno touch-action: pan-x)
      check('B-2', `${label}: la mano in due file al massimo`, r.rows <= 2, `${r.rows} file`);
      check('B-2', `${label}: nessuna barra orizzontale`, r.scrollW === r.vw, `${r.scrollW} su ${r.vw}`);
      await shot(p, `burraco-mano-${vp.width}`);
      await misuraTelefono(p, 'B-2', label);
      // «Attacca a»: il foglio scorre e sta nello schermo
      await p.ctx.close();
    }
  } finally { T.chiudi(); }
}

// ---------- B-3: Tressette, carte ferme nel tuo turno ----------
async function provaTressette(){
  const T = await tavolo('tressette', { n: 2, options: { segnali: 'nessuno', accuse: 'no' }, seed: 9 });
  try {
    const ferme = (st) => st.legal.length > 0 && (st.view.hand || []).some((c) => !st.legal.some((a) => a.card === c));
    const got = await T.avanza((t) => ferme(t.st), { ms: 60000 });
    check('B-3', 'tressette: tocca a te con carte che non si possono giocare', got && ferme(T.st));
    const p = await apri(T);
    const legal = new Set(T.st.legal.map((a) => a.card));
    const r = await p.evaluate((L) => [...document.querySelectorAll('.tel-mano [data-play]')].map((b) => ({ card: b.dataset.play.split('#')[0], ferma: b.classList.contains('ferma'), dis: b.getAttribute('aria-disabled') === 'true', legal: L.includes(b.dataset.play.split('#')[0]) })), [...legal]);
    const wrong = r.filter((x) => x.legal === (x.ferma || x.dis));
    check('B-3', 'tressette: .ferma e aria-disabled solo sulle carte assenti da st.legal', r.length > 0 && !wrong.length, JSON.stringify(wrong));
    const target = r.find((x) => !x.legal);
    const before = { n: T.gs[0].n, view: JSON.stringify(T.st.view) };
    const t0 = await p.textContent('.momento');
    await p.click(`.tel-mano [data-play^="${target.card}"]`, { force: true });   // aria-disabled: Playwright non lo tocca da solo
    await p.waitForTimeout(1000);
    const t1 = await p.textContent('.momento');
    check('B-3', 'tressette: il tocco su una carta ferma non manda mosse (stato uguale per 1 s)', T.gs[0].n === before.n && JSON.stringify(T.st.view) === before.view);
    check('B-3', 'tressette: il momento cambia e dice perché', t1.trim() !== t0.trim(), `${t0} → ${t1}`);
    check('B-3', 'tressette: la carta ferma toccata si alza (M5: di 4 px e torna)', await p.locator(`.tel-mano [data-play="${target.card}"].scelta`).count() === 1);
    await shot(p, 'tressette-ferma');
    await p.click(`.tel-mano [data-play="${target.card}"]`, { force: true });
    await p.waitForTimeout(300);
    check('B-3', 'tressette: un altro tocco la abbassa, sempre senza mosse', !(await p.locator('.tel-mano .scelta').count()) && T.gs[0].n === before.n);
    await p.ctx.close();
  } finally { T.chiudi(); }
}

// ---------- B-4: un tocco (Briscola), due tocchi, scelte della Scopa ----------
async function provaTocchi(){
  const T = await tavolo('briscola', { n: 2, seed: 4 });
  try {
    for (const conferma of [null, 'due']){
      await T.avanza((t) => t.st.legal.length > 0, { ms: 30000 });
      const p = await apri(T, { conferma });
      const card = await p.getAttribute('.tel-mano [data-play]:not([aria-disabled="true"])', 'data-play');
      const label = conferma ? 'briscola, due tocchi' : 'briscola, un tocco';
      await p.click(`.tel-mano [data-play="${card}"]`);
      if (conferma){
        const sel = await p.locator(`.tel-mano [data-play="${card}"].scelta`).count();
        check('B-4', `${label}: il primo clic alza la carta`, sel === 1);
        await p.waitForTimeout(300);
        check('B-4', `${label}: il primo clic non gioca`, !(await p.locator(`.tel-tavolo [data-card="${card}"]`).count()));
        await p.click(`.tel-mano [data-play="${card}"]`);
      }
      const t0 = Date.now();
      const played = await p.waitForSelector(`.tel-tavolo [data-card="${card}"]`, { timeout: 1500 }).then(() => true, () => false);
      check('B-4', `${label}: la carta va sul tavolo entro 1,5 s`, played, `${Date.now() - t0} ms`);
      await p.ctx.close();
    }
  } finally { T.chiudi(); }
  // la Scopa con un seme fisso: in tavola 1 di spade, 4 e 3 di bastoni, 5 di denari; Anna apre e il suo 8 di spade
  // prende 5 + 3 oppure 4 + 3 + 1 (trovato con il motore, scratch di PL-B). Così B-4 non aspetta la fortuna.
  const S = await tavolo('scopa', { n: 2, seed: 2, seme: SEME_SCOPA_PIU_PRESE });
  try {
    const multi = (st) => { const k = new Map(); for (const a of st.legal) if (a.card) k.set(a.card, (k.get(a.card) || 0) + 1); return [...k].find(([, n]) => n >= 2)?.[0]; };
    const inTavola = [...(S.st.view.table || [])].sort().join(' ');
    check('B-4', 'scopa: il seme fisso arriva al tavolo', inTavola === 'B3 B4 D5 S1', `in tavola: ${inTavola}`);
    await S.avanza((t) => t.st.legal.length > 0, { ms: 5000 });
    check('B-4', 'scopa: una carta con più prese possibili', multi(S.st) === 'S8', `carta: ${multi(S.st)}`);
    if (multi(S.st)){
      const card = multi(S.st);
      const p = await apri(S);
      const n0 = S.gs[0].n;
      await p.click(`.tel-mano [data-play^="${card}"]`);
      await p.waitForTimeout(800);
      // 10 §4 (PL-A, G2): niente pulsanti «Prendi»; con la carta alzata si accendono in tavola le carte da prendere
      const accese = await p.locator('.tel-tavolo [data-drop^="t:"].acceso').count();
      check('B-4', 'scopa: il clic accende le carte da prendere', accese >= 3, `${accese} accese`);
      check('B-4', 'scopa: il clic non gioca', S.gs[0].n === n0);
      // il tre sta in tutte e due le prese: toccato, sopra la mano compaiono i due gruppi da toccare
      await p.click('.tel-tavolo [data-drop="t:B3"].acceso');
      await p.waitForTimeout(400);
      const gruppi = await p.locator('.tel [data-drop^="g:"].acceso').count();
      check('B-4', 'scopa: la carta in tavola che sta in due prese mostra i gruppi', gruppi === 2, `${gruppi} gruppi`);
      check('B-4', 'scopa: nemmeno il tocco sul tre gioca', S.gs[0].n === n0);
      await shot(p, 'scopa-scelte');
      await p.ctx.close();
    }
  } finally { S.chiudi(); }
}

// ---------- B-5: il momento resta fermo per 10 turni ----------
async function provaMomento(){
  const T = await tavolo('briscola', { n: 2, seed: 8 });
  try {
    for (const vp of TEL.slice(0, 2)){
      const p = await apri(T, { viewport: vp });
      T.gliAltri({ ritardo: 300 });
      const pos = [];
      for (let k = 0; k < 10; k++){
        await p.waitForFunction(() => /^Tocca a te/.test(document.querySelector('.momento')?.textContent.trim() || '') && document.querySelector('.tel-mano [data-play]:not([aria-disabled="true"])'), null, { timeout: 15000 });
        const m = await p.evaluate(() => { const els = document.querySelectorAll('.momento'); const r = els[0].getBoundingClientRect(); return { n: els.length, live: els[0].getAttribute('aria-live'), top: r.top, left: r.left, text: els[0].textContent.trim() }; });
        pos.push(m);
        await p.click('.tel-mano [data-play]:not([aria-disabled="true"])');
        await p.waitForTimeout(150);
        const other = await p.evaluate(() => document.querySelector('.momento')?.textContent.trim());
        if (other) pos.push({ ...m, text: other, skip: true });
      }
      T.ferma();
      const label = `briscola ${vp.width}×${vp.height}`;
      const turns = pos.filter((x) => !x.skip);
      check('B-5', `${label}: un solo .momento con aria-live per 10 turni`, turns.every((x) => x.n === 1 && x.live === 'polite'));
      const dy = Math.max(...turns.map((x) => Math.abs(x.top - turns[0].top))), dx = Math.max(...turns.map((x) => Math.abs(x.left - turns[0].left)));
      check('B-5', `${label}: stessa posizione (±4 px) per 10 turni`, dy <= 4 && dx <= 4, `scarto ${dx}×${dy}`);
      check('B-5', `${label}: «Tocca a te» / «Tocca ad Anna»`, turns.every((x) => /^Tocca a te|^Tocca ad? \p{Lu}/u.test(x.text)), turns.map((x) => x.text).join(' | '));
      check('B-5', `${label}: mai «a lui» né «a» davanti a vocale`, pos.every((x) => !/a lui|\ba [AEIOU]/.test(x.text)), pos.map((x) => x.text).join(' | '));
      await p.ctx.close();
      if (T.st.table.phase !== 'partita') break;
    }
  } finally { T.chiudi(); }
}

// ---------- B-7: Scopa sulla TV con 6-10 carte in tavola ----------
// Con l'obbligo di prendere, 10 carte in tavola sono rare: si prova con più semi (e in 4 per le più piene). Le
// partite del server sono mescolate a caso: 6 e 8 carte si raggiungono sempre; 9 o più non sempre (allora lo si scrive,
// senza segnarlo rosso). Il CSS della TV tiene le carte su una fila fino a 12 (1110 px a 14,5vh sovrapposte del 45%).
async function provaScopaTV(){
  // si lascia volentieri la carta in tavola, così il tavolo si riempie
  const scegli = (st, legal, rnd) => { const lascia = legal.filter((a) => a.type === 'gioca' && !(a.take && a.take.length)); return lascia.length && rnd() < .95 ? lascia[Math.floor(rnd() * lascia.length)] : null; };
  for (const want6 of [6, 8, 9]){
    let fatto = false, visto = 0;
    for (const seed of [6, 7, 11, 13, 17, 19, 23, 29, 31, 37]){
      const S = await tavolo('scopa', { n: want6 > 8 ? 4 : 2, seed });
      const piu = (t) => { visto = Math.max(visto, (t.st.view?.table || []).length); return (t.st.view?.table || []).length >= want6; };
      try {
        await S.avanza(piu, { scegli, ms: 20000 });
        if ((S.st.view.table || []).length < want6 || S.st.table.phase !== 'partita') continue;
        const tv = await apri(S, { tv: true });
        const r = await tv.evaluate(() => {
          const inter = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
          const cards = [...document.querySelectorAll('.tv-tavolo .sc-tavola .carta, .tv-tavolo .sc-mossa .carta')].map((c) => c.getBoundingClientRect());
          const texts = [...document.querySelectorAll('.tv-tavolo :is(.posto, .sc-posto, .sc-coppia, .sc-info) *')].filter((e) => !e.closest('.carta') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => ({ t: e.textContent.trim().slice(0, 20), r: e.getBoundingClientRect() }));
          const hits = []; for (const c of cards) for (const t of texts) if (inter(c, t.r)) hits.push(t.t);
          const rett = [...document.querySelectorAll('.tv-tavolo .sc-tavola .carta')].map((c) => c.getBoundingClientRect());
          const tavola = rett.map((c) => c.width);
          // le carte in tavola tutte intere (richiesta del 04/12): nessuna copre un'altra
          let coperte = 0; for (let i = 0; i < rett.length; i++) for (let j = i + 1; j < rett.length; j++) if (inter(rett[i], rett[j])) coperte++;
          return { hits, n: tavola.length, min: Math.min(...tavola), vh: innerHeight, coperte };
        });
        check('B-7', `scopa TV con ${r.n} carte in tavola: nessuna sovrapposizione con le scritte dei posti`, !r.hits.length, r.hits.join(', '));
        check('B-7', `scopa TV con ${r.n} carte in tavola: nessuna carta ne copre un'altra`, !r.coperte, `${r.coperte} coppie sovrapposte`);
        check('B-7', `scopa TV con ${r.n} carte: carte larghe almeno 11vh`, r.min >= r.vh * .11 - 1, `${Math.round(r.min)} px`);
        await shot(tv, `scopa-tv-${r.n}`);
        await tv.ctx.close();
        fatto = true;
      } finally { S.chiudi(); }
      if (fatto) break;
    }
    if (!fatto && want6 < 9) check('B-7', `scopa TV: ${want6} carte in tavola`, false, `al massimo ${visto} carte con 10 semi`);
    else if (!fatto) console.log(`  · scopa TV: ${want6} carte in tavola non raggiunte in 10 partite (al massimo ${visto}): non provate in questo giro`);
  }
}

// ---------- B-11: «Le prese», il conto in chiaro a fine smazzata (01-voce-degli-utenti.md §6.1, voce 7) ----------
// A fine smazzata (Scopa in due e in quattro con i nomi lunghi, Scopone con re bello e napola, Tressette in due e in
// quattro), a fine partita della Briscola (in due e in tre) e della Scopa in tre: sul telefono «Le prese» apre il foglio
// con le carte di ognuno per seme e il contatore (40 carte, 120 punti, gli 11 punti del Tressette), facce di almeno
// 40 px e niente trabocco; il foglio che si sta leggendo resta al suo punto, con il fuoco, quando qualcuno si scollega.
// Sulla TV il conto sta aperto e tutto entra nello schermo, che non si scorre: il riepilogo non nasconde niente, i
// posti si tolgono tutti (nessuno resta da solo), a fine partita la fascia della fine sta sopra il conto; testi di
// almeno 28 px. Durante la smazzata niente pulsante e niente conto nella vista (le prese degli altri restano private).
const NOMI_PRESE = ['Nonna Ada', 'Massimiliano', 'Mariangela', 'Bartolomeo'];
const fineMano = (t) => t.st.view?.phase === 'smazzata';
const finePartita = (t) => t.st.table.phase === 'fine';
async function provaPrese(){
  const casi = [
    { game: 'scopa', n: 2, fine: fineMano, unita: 'carte prese', telefoni: TEL.slice(0, 2), foglio: true },
    { game: 'briscola', n: 2, fine: finePartita, unita: 'punti', telefoni: TEL.slice(0, 2) },
    { game: 'scopa', n: 4, nomi: NOMI_PRESE, fine: fineMano, unita: 'carte prese', telefoni: [TEL[0]] },
    { game: 'scopone', n: 4, options: { reBello: true, napola: true }, nomi: NOMI_PRESE, fine: fineMano, unita: 'carte prese', telefoni: [TEL[0]] },
    { game: 'tressette', n: 2, fine: fineMano, unita: 'punti', telefoni: [TEL[0]] },
    { game: 'tressette', n: 4, nomi: NOMI_PRESE, fine: fineMano, unita: 'punti', telefoni: [TEL[0]] },
    { game: 'briscola', n: 3, nomi: NOMI_PRESE, fine: finePartita, unita: 'punti', telefoni: [] },
    { game: 'scopa', n: 3, nomi: NOMI_PRESE, fine: finePartita, unita: 'carte prese', telefoni: [] },
  ].filter((c) => !onlyGames || onlyGames.includes(c.game));
  for (const c of casi){
    const nome = `${c.game} in ${c.n}${c.options?.reBello ? ' con re bello e napola' : ''}${c.fine === finePartita ? ', fine partita' : ''}`;
    const T = await tavolo(c.game, { n: c.n, options: c.options, seed: 13, nomi: c.nomi });
    try {
      await T.avanza((t) => t.mosse >= 8 && t.st.table.phase === 'partita', { ms: 60000 });
      const nessuno = T.gs.every((g) => g.st.view && g.st.view.conto == null);
      check('B-11', `${nome}: durante la smazzata nessuna vista ha il conto delle prese`, nessuno);
      if (c.telefoni.length){
        const meta = await apri(T, { viewport: TEL[0] });
        check('B-11', `${nome}: durante la smazzata niente «Le prese»`, !(await meta.$('[data-act="prese"]')));
        await meta.ctx.close();
      }
      const arrivato = await T.avanza(c.fine, { ms: 240000 });
      if (!arrivato || !c.fine(T)){ check('B-11', `${nome}: si arriva alla fine`, false, `${T.st.table.phase} ${T.st.view?.phase}`); continue; }
      const conto = T.st.view.conto;
      const carte = conto ? conto.parti.reduce((k, x) => k + Object.values(x.semi).flat().length, 0) : 0;
      check('B-11', `${nome}: la vista ha il conto, il totale è la somma delle parti`, !!conto && conto.totale === conto.parti.reduce((k, x) => k + x.n, 0)
        && conto.totale === { carte: 40, punti: c.game === 'tressette' ? 11 : 120 }[conto.unita], JSON.stringify(conto && { totale: conto.totale, n: conto.parti.map((x) => x.n) }));
      if (!conto) continue;
      for (const vp of c.telefoni){
        const label = `${nome} ${vp.width}×${vp.height}`;
        const p = await apri(T, { viewport: vp });
        const b = await p.$('[data-act="prese"]');
        check('B-11', `${label}: «Le prese» c'è`, !!b);
        if (!b){ await p.ctx.close(); continue; }
        await b.click();
        await p.waitForSelector('#foglio-prese[open]', { timeout: 3000 }).catch(() => {});
        await p.waitForTimeout(400);
        const f = await p.evaluate(() => {
          const d = document.querySelector('#foglio-prese[open]');
          if (!d) return null;
          const facce = [...d.querySelectorAll('.prese-carte [data-faccia]')];
          return { facce: facce.length, diverse: new Set(facce.map((x) => x.dataset.faccia)).size, accese: d.querySelectorAll('.prese-punto').length,
            strette: facce.filter((x) => x.getBoundingClientRect().width < 40).length,
            totale: d.querySelector('.prese-somma .conta-n')?.textContent.trim(), parola: d.querySelector('.prese-somma .conta-parola')?.textContent.trim(),
            voce: d.querySelector('.prese-somma .conta')?.getAttribute('aria-label') || '', trabocca: d.scrollWidth > d.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth };
        });
        check('B-11', `${label}: il foglio «Le prese» si apre`, !!f);
        if (f){
          check('B-11', `${label}: il contatore fa ${conto.totale} ${c.unita}`, f.totale === String(conto.totale) && f.parola === c.unita, `${f.totale} ${f.parola}`);
          check('B-11', `${label}: tutte le ${carte} carte, ognuna una volta, quelle che contano accese`, f.facce === carte && f.diverse === carte && f.accese > 0, JSON.stringify(f));
          check('B-11', `${label}: facce di almeno 40 px, niente trabocco`, !f.strette && !f.trabocca, JSON.stringify(f));
          check('B-11', `${label}: il lettore di schermo sente il totale e le parti`, new RegExp(`^In tutto ${conto.totale} `).test(f.voce) && (c.nomi || /Anna \d+, Bruno \d+$/.test(f.voce)), f.voce);
          if (c.foglio) await foglioFermo(T, p, label);
          await shot(p, `prese-${c.game}${c.n}-${vp.width}`);
          await p.click('#foglio-prese .foglio-piede button');
          await p.waitForTimeout(500);
          check('B-11', `${label}: «Torna al tavolo» chiude il foglio`, !(await p.$('#foglio-prese[open]')));
        }
        if (p.errori.length) check('B-11', `${label}: nessun errore nella pagina`, false, p.errori.join(' | '));
        await p.ctx.close();
      }
      const tv = await apri(T, { tv: true });
      if (c.fine === finePartita) await tv.waitForSelector('.tv-fine');
      const t = await tv.evaluate(() => {
        const x = [...document.querySelectorAll('.prese-tv')].find((e) => e.getClientRects().length);
        if (!x) return null;
        return { facce: x.querySelectorAll('.prese-carte [data-faccia]').length, totale: x.querySelector('.prese-somma .conta-n')?.textContent.trim(),
          pulsante: !!document.querySelector('[data-act="prese"]') };
      });
      check('B-11', `${nome} TV: il conto delle prese è aperto`, !!t);
      if (t){
        check('B-11', `${nome} TV: il contatore fa ${conto.totale}, tutte le ${carte} carte, nessun pulsante`, t.totale === String(conto.totale) && t.facce === carte && !t.pulsante, JSON.stringify(t));
        await contoTV(tv, `${nome} TV`);
        await shot(tv, `prese-${c.game}${c.n}${c.fine === finePartita ? '-fine' : ''}-tv`);
      }
      await tv.ctx.close();
    } finally { T.chiudi(); }
  }
}

/** Sulla TV il conto entra tutto nello schermo: dove il conto sta sul tavolo (con-prese) il riepilogo non nasconde niente
 *  (scrollHeight e scrollWidth entro il riquadro), i posti e i conti ai posti non ci sono (né da una parte sola), la fascia
 *  della fine, se c'è, sta sopra; nella fine a riquadro (la Briscola) il riquadro non taglia niente; testi ≥ 28 px. */
async function contoTV(tv, label, crit = 'B-11'){
  const r = await tv.evaluate(() => {
    const vis = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const rp = document.querySelector('.tv-tavolo .con-prese');
    const fascia = document.querySelector('.tv-fine.fascia');
    const riquadro = document.querySelector('.tv-fine:not(.fascia) .fine');
    const posti = [...document.querySelectorAll('.tv-tavolo .sc-posto, .tv-tavolo .sn-posto, .tv-tavolo .sn-coppia, .tv-tavolo .ts-posto, .tv-tavolo .ts-punteggio')].filter(vis).length;
    const somma = document.querySelector('.prese-tv .prese-somma')?.getBoundingClientRect();
    const fb = fascia?.getBoundingClientRect(), rb = rp?.getBoundingClientRect();
    return {
      sulTavolo: !!rp, posti,
      nascosto: rp ? Math.max(rp.scrollHeight - rp.clientHeight, rp.scrollWidth - rp.clientWidth) : null,
      fascia: fascia ? { dentro: fb.top >= 0 && fb.bottom <= innerHeight, sopra: !rb || rb.top >= fb.bottom - 1 } : null,
      riquadro: riquadro ? { tagliato: riquadro.scrollHeight - riquadro.clientHeight, somma: !somma || somma.bottom <= riquadro.getBoundingClientRect().bottom + .5 } : null,
      sommaDentro: !!somma && somma.bottom <= innerHeight + .5 && somma.top >= 0,
    };
  });
  check(crit, `${label}: il contatore è nello schermo`, r.sommaDentro, JSON.stringify(r));
  if (r.sulTavolo){
    check(crit, `${label}: il riepilogo non nasconde niente (la TV non si scorre)`, r.nascosto <= 1, `${r.nascosto} px nascosti`);
    check(crit, `${label}: i posti si tolgono tutti, nessuno resta da solo`, r.posti === 0, `${r.posti} posti in vista`);
    await misuraTV(tv, crit, label);
  }
  if (r.fascia) check(crit, `${label}: la fascia della fine è nello schermo, sopra il conto`, r.fascia.dentro && r.fascia.sopra, JSON.stringify(r.fascia));
  if (r.riquadro) check(crit, `${label}: il riquadro della fine non taglia niente`, r.riquadro.tagliato <= 1 && r.riquadro.somma, JSON.stringify(r.riquadro));
  const m = await tv.evaluate(pageAudit);
  const testi = problemi(m, { schermo: 'tv', bersagli: false, sovrapposizioni: false }).filter((x) => /^testo (TV )?di/.test(x));
  check(crit, `${label}: testi ≥ 28 px`, !testi.length, testi.slice(0, 4).join(' · '));
}

/** Il foglio «Le prese» aperto, letto in fondo, con il fuoco su «Torna al tavolo»: Bruno si scollega e si ricollega; il
 *  foglio resta aperto, allo stesso punto, con il fuoco dov'era, e la pedina di Bruno si spegne e si riaccende. */
async function foglioFermo(T, p, label){
  const prima = await p.evaluate(() => {
    const d = document.querySelector('#foglio-prese[open]');
    d.scrollTop = d.scrollHeight;
    d.querySelector('.foglio-piede button').focus();
    return d.scrollTop;
  });
  const stato = () => p.evaluate(() => {
    const d = document.querySelector('#foglio-prese[open]');
    return d ? { su: d.scrollTop, fuoco: document.activeElement === d.querySelector('.foglio-piede button'),
      spenta: [...d.querySelectorAll('.prese-chi .pedina')].some((x) => x.classList.contains('assente')) } : null;
  });
  const bruno = T.gs[1];
  bruno.chiudi();
  const spenta = await p.waitForFunction(() => [...document.querySelectorAll('#foglio-prese[open] .prese-chi .pedina')].some((x) => x.classList.contains('assente')), null, { timeout: 8000 }).then(() => true, () => false);
  const dopo = await stato();
  check('B-11', `${label}: chi si scollega si spegne nel foglio aperto`, spenta, JSON.stringify(dopo));
  check('B-11', `${label}: il foglio resta al punto in cui lo si leggeva, con il fuoco`, !!dopo && Math.abs(dopo.su - prima) <= 1 && dopo.fuoco, `prima ${prima}, dopo ${JSON.stringify(dopo)}`);
  await bruno.apri();
  const accesa = await p.waitForFunction(() => ![...document.querySelectorAll('#foglio-prese[open] .prese-chi .pedina')].some((x) => x.classList.contains('assente')), null, { timeout: 8000 }).then(() => true, () => false);
  const ancora = await stato();
  check('B-11', `${label}: chi si ricollega si riaccende, il foglio resta fermo`, accesa && !!ancora && Math.abs(ancora.su - prima) <= 1 && ancora.fuoco, `prima ${prima}, dopo ${JSON.stringify(ancora)}`);
}

// ---------- B-10: Sette e mezzo, «Chiudi la partita» con la conferma ----------
// Si arriva al riepilogo di una mano (non l'ultima) dove Anna, capotavola, può chiudere. Il primo tocco apre la conferma
// e non manda nulla (la partita resta al riepilogo); «Continua» la richiude; «Chiudi» chiude la partita per tutti.
// ---------- B-13: posti compatti (G22). Nei posti degli altri i conti si vedono con un tocco su un nome ----------
async function provaPosti(){
  if (!giochi.includes('briscola-chiamata')) return;
  const T = await tavolo('briscola-chiamata', { n: 5, seed: 5 });
  await T.avanza((t) => t.mosse >= 14 && t.st.table.phase === 'partita', { ms: 60000 });
  const conti = (p, sel) => p.evaluate((q) => [...document.querySelectorAll(q)].map((e) => Math.round(e.getBoundingClientRect().width)), sel);
  const CONTI = '.tel-tavolo .bc-conti-posto .conta';
  try {
    const p = await apri(T, { suggerimento: true });
    const prima = await conti(p, CONTI);
    check('B-13', 'posti compatti: i conti degli altri non si vedono', prima.length > 0 && prima.every((w) => w <= 1), JSON.stringify(prima));
    const voce = await p.evaluate((q) => [...document.querySelectorAll(q)].every((e) => e.getAttribute('aria-label')), CONTI);
    check('B-13', 'posti compatti: i conti nascosti restano per la voce (aria-label)', voce);
    const toast = await p.evaluate(() => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; });
    check('B-13', 'posti compatti: la prima volta l’avviso «Tocca un nome…»', toast === 'Tocca un nome per vedere i punteggi di tutti.', toast);
    await p.locator('.tel-tavolo .bc-posto .chi').first().click();
    await p.waitForTimeout(150);
    const dopo = await conti(p, CONTI);
    const aperti = await p.evaluate(() => [document.querySelector('.tel').classList.contains('posti-aperti'), localStorage.getItem('desco.posti')]);
    check('B-13', 'posti compatti: un tocco sul nome apre i conti di tutti i posti', aperti[0] && aperti[1] === 'aperti' && dopo.length === prima.length && dopo.every((w) => w > 20), JSON.stringify({ aperti, dopo }));
    await shot(p, 'posti-aperti');
    await p.reload(); await p.waitForSelector('.tel-barra'); await p.waitForTimeout(400);
    const ricarica = await p.evaluate(() => [document.querySelector('.tel').classList.contains('posti-aperti'), (() => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; })()]);
    check('B-13', 'posti compatti: la scelta resta dopo aver ricaricato, l’avviso non torna', ricarica[0] && !ricarica[1], JSON.stringify(ricarica));
    await p.locator('.tel-tavolo .bc-posto .chi').nth(1).click();
    await p.waitForTimeout(150);
    const chiusi = await p.evaluate(() => [document.querySelector('.tel').classList.contains('posti-aperti'), localStorage.getItem('desco.posti')]);
    const ancora = await conti(p, CONTI);
    check('B-13', 'posti compatti: un altro tocco li richiude', !chiusi[0] && chiusi[1] == null && ancora.every((w) => w <= 1), JSON.stringify({ chiusi, ancora }));
    if (p.errori.length) check('B-13', 'posti compatti: nessun errore nella pagina', false, p.errori.join(' | '));
    await p.ctx.close();
    const tv = await apri(T, { tv: true });
    const sullaTV = await conti(tv, '.tv-tavolo .bc-conti-posto .conta');
    check('B-13', 'posti compatti: sulla TV i conti restano in vista', sullaTV.length > 0 && sullaTV.every((w) => w > 20), JSON.stringify(sullaTV));
    await tv.ctx.close();
  } finally { T.chiudi(); }
}

async function provaChiudi(){
  const T = await tavolo('sette-e-mezzo', { n: 3, options: { mani: 10, monete: 10 }, seed: 4 });
  try {
    // tutti stanno subito; ci si ferma al primo riepilogo (con calma, così nessuno fa in tempo a dare la mano dopo)
    const scegli = (st, legal) => legal.find((a) => a.type === 'sto') || null;
    const ok = await T.avanza((t) => t.st.view?.phase === 'riepilogo' && !t.st.view.last && t.st.legal.some((a) => a.type === 'chiudi'), { scegli, ritardo: 40, ms: 30000 });
    check('B-10', 'sette e mezzo: riepilogo con «Chiudi la partita» raggiunto', ok && T.st.view.phase === 'riepilogo');
    if (!ok) return;
    const p = await apri(T);
    const label = 'sette e mezzo 360×640';
    await p.click('.barra-azioni [data-act="chiudi"]');
    await p.waitForSelector('[data-act="chiudi-no"]', { timeout: 3000 });
    await p.waitForTimeout(400);
    const aperta = await p.evaluate(() => ({ momento: document.querySelector('.momento')?.textContent.trim(), btn: [...document.querySelectorAll('.barra-azioni .btn')].map((b) => b.textContent.trim()) }));
    check('B-10', `${label}: il primo tocco apre la conferma`, /Vuoi chiudere la partita per tutti\?/.test(aperta.momento) && aperta.btn.join('|') === 'Chiudi|Continua a giocare', JSON.stringify(aperta));
    check('B-10', `${label}: senza conferma non si manda nulla`, T.st.table.phase === 'partita' && T.st.view.phase === 'riepilogo', `${T.st.table.phase}/${T.st.view.phase}`);
    await shot(p, 'sette-e-mezzo-chiudi');
    await p.click('[data-act="chiudi-no"]');
    await p.waitForSelector('.barra-azioni .sm-btn-chiudi', { timeout: 3000 });
    check('B-10', `${label}: «Continua» richiude la conferma`, T.st.view.phase === 'riepilogo' && !(await p.$('[data-act="chiudi-no"]')));
    await p.click('.barra-azioni [data-act="chiudi"]');
    await p.click('[data-act="chiudi"]:not(.sm-btn-chiudi)');
    const t0 = Date.now();
    while (T.st.table.phase !== 'fine' && Date.now() - t0 < 5000) await sleep(50);
    check('B-10', `${label}: «Chiudi» chiude la partita`, T.st.table.phase === 'fine', T.st.table.phase);
    check('B-10', `${label}: nessun errore nella pagina`, !p.errori.length, p.errori.join(' · '));
    await p.ctx.close();
  } finally { T.chiudi(); }
}

// ---------- S21: la TV si è scollegata (08 §5) ----------
// Modo TV: Anna (capotavola) e Bruno sui telefoni, la TV collegata; la TV si chiude (table.tv da 1 a 0) e torna.
async function provaTVScollegata(){
  const T = await tavolo('briscola', { n: 2, seed: 5 });
  try {
    const anna = await apri(T, { modo: 'tv' }), bruno = await apri(T, { i: 1, modo: 'tv' });
    const striscia = (p) => p.evaluate(() => { const s = document.querySelector('.tel-striscia'); return s ? { testo: s.textContent.trim(), cast: !!s.querySelector('[data-act="cast"]') } : null; });
    const castFuori = (p) => p.evaluate(() => [...document.querySelectorAll('[data-act="cast"]')].filter((b) => !b.closest('.tel-striscia')).length);
    const aspetta = (p, si) => p.waitForFunction((x) => !!document.querySelector('.tel-striscia') === x, si, { timeout: 5000 }).then(() => true, () => false);
    check('S21', 'senza TV vista: niente striscia', !(await striscia(anna)));
    let tv = await apri(T, { tv: true });
    await anna.waitForTimeout(400);
    check('S21', 'TV collegata: niente striscia', !(await striscia(anna)) && T.st.table.tv === 1, `tv ${T.st.table.tv}`);
    await tv.ctx.close();
    check('S21', 'la TV si chiude: la striscia compare al capotavola', await aspetta(anna, true));
    const s = await striscia(anna);
    // l'icona della TV, lo stato in due parole («TV scollegata», 14 §1) e l'azione
    check('S21', '«TV scollegata · Ricollega» con data-act="cast"', s && /TV scollegata\s*Ricollega/.test(s.testo) && s.cast, JSON.stringify(s));
    const pos = await anna.evaluate(() => { const a = document.querySelector('.tel-striscia').getBoundingClientRect(), m = document.querySelector('.momento').getBoundingClientRect(); return { sopra: a.bottom <= m.top + 1, dentro: !!document.querySelector('.tel-mano .tel-striscia') }; });
    check('S21', 'nel cassetto, sopra il momento', pos.sopra && pos.dentro, JSON.stringify(pos));
    await shot(anna, 'tv-scollegata');
    await bruno.waitForTimeout(300);
    check('S21', 'l’ospite non la vede', !(await striscia(bruno)));
    check('S21', 'nessun data-act="cast" fuori dalla striscia (08 §9)', (await castFuori(anna)) === 0 && (await castFuori(bruno)) === 0);
    tv = await apri(T, { tv: true });
    check('S21', 'la TV torna: la striscia sparisce', await aspetta(anna, false));
    check('S21', 'nessun errore nelle pagine', !anna.errori.length && !bruno.errori.length, [...anna.errori, ...bruno.errori].join(' · '));
    for (const p of [anna, bruno, tv]) await p.ctx.close();
  } finally { T.chiudi(); }
}

// ---------- M: movimento (08 §7) ----------
// Registra nel browser ogni animazione che parte (Web Animations, animazioni e transizioni CSS) mentre Anna gioca una
// carta di Briscola e Bruno risponde: con il movimento le carte si muovono con i tempi dei token, solo transform e
// opacity, niente oltre 1 s salvo M9, niente infinito; con meno movimento non si muove niente, ma la presa resta in
// vista almeno 400 ms. I token: 320 ms sul telefono, 400 sulla TV (×1,25), 0 con meno movimento.
const REGISTRA = () => {
  window.__anim = []; const visto = new Set();
  const giro = () => {
    for (const a of document.getAnimations()){
      if (visto.has(a)) continue; visto.add(a);
      const t = a.effect?.getTiming?.() || {}, kf = a.effect?.getKeyframes?.() || [];
      const props = [...new Set(kf.flatMap((k) => Object.keys(k).filter((x) => !['offset', 'computedOffset', 'easing', 'composite'].includes(x))))];
      const el = a.effect?.target;
      window.__anim.push({ dur: t.duration, delay: t.delay || 0, iter: t.iterations, props, nome: a.animationName || a.transitionProperty || '', classe: el?.getAttribute?.('class') || '' });
    }
    window.__giro = requestAnimationFrame(giro);
  };
  giro();
};
async function giocaEGuarda(T, p){
  T.gliAltri({ ritardo: 300 });
  await p.waitForFunction(() => /^Tocca a te/.test(document.querySelector('.momento')?.textContent.trim() || '') && document.querySelector('.tel-mano [data-play]:not([aria-disabled="true"])'), null, { timeout: 15000 });
  await p.evaluate(REGISTRA);
  // quanto resta in vista la presa intera (due carte nel centro)
  await p.evaluate(() => { window.__presa = { da: 0, a: 0 }; const g = () => { const n = document.querySelectorAll('.bt-giocate [data-card]').length; const t = performance.now(); if (n === 2 && !window.__presa.da) window.__presa.da = t; if (n < 2 && window.__presa.da && !window.__presa.a) window.__presa.a = t; window.__presaGiro = requestAnimationFrame(g); }; g(); });
  await p.click('.tel-mano [data-play]:not([aria-disabled="true"])');
  await p.waitForFunction(() => window.__presa.a > 0, null, { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(700);
  T.ferma();
  return p.evaluate(() => { cancelAnimationFrame(window.__giro); cancelAnimationFrame(window.__presaGiro); return { anim: window.__anim, presa: window.__presa.a - window.__presa.da }; });
}
async function provaMovimento(){
  const T = await tavolo('briscola', { n: 2, seed: 9 });
  try {
    for (const [tv, movimento, atteso] of [[false, 'no-preference', 320], [true, 'no-preference', 400], [false, 'reduce', 0], [true, 'reduce', 0]]){
      const p = await apri(T, { tv, movimento });
      // la build scrive i tempi in secondi (.32s): si confrontano in millisecondi
      const d = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--dur-3').trim());
      const ms = Math.round(parseFloat(d) * (/ms$/.test(d) ? 1 : 1000));
      check('M', `${tv ? 'TV' : 'telefono'}, ${movimento === 'reduce' ? 'meno movimento' : 'movimento'}: --dur-3 ${atteso} ms`, ms === atteso, d);
      await p.ctx.close();
    }
    // con il movimento
    let p = await apri(T, { movimento: 'no-preference' });
    let { anim, presa } = await giocaEGuarda(T, p);
    // le scene degli eventi (scena.js, 13 §5) hanno i loro tempi (--dur-etichetta, --dur-scena): si contano a parte.
    // Dal 07/12 non c'è più la barra del tempo di «Annulla»: nessuna animazione deve averne il nome
    const mie = anim.filter((a) => !/\bscena/.test(a.classe));
    check('M', 'movimento: niente barra di «Annulla» (tolta il 07/12)', !anim.some((a) => a.nome === 'annulla-tempo'), JSON.stringify(anim.filter((a) => a.nome === 'annulla-tempo')));
    console.log(`  · movimento: ${mie.length} animazioni, tempi ${[...new Set(mie.map((a) => a.dur))].join(', ')} ms; presa in vista ${Math.round(presa)} ms`);
    check('M', 'movimento: la carta giocata si muove (M1)', mie.some((a) => a.props.includes('transform') && a.dur === 320), JSON.stringify(mie.slice(0, 4)));
    // solo transform e opacity, anche nelle scene degli eventi (l'etichetta di prima usava visibility: non c'è più)
    const ammesse = (a) => a.props.every((x) => x === 'transform' || x === 'opacity');
    check('M', 'movimento: solo transform e opacity', anim.every(ammesse), JSON.stringify(anim.filter((a) => !ammesse(a)).slice(0, 3)));
    check('M', 'movimento: tempi dai token (100, 200, 320, 480 ms: 13 §3)', mie.every((a) => [100, 200, 320, 480].includes(a.dur)), JSON.stringify(mie.filter((a) => ![100, 200, 320, 480].includes(a.dur)).slice(0, 3)));
    check('M', 'movimento: nessuna animazione oltre 1 s (le scene a parte)', mie.every((a) => a.dur + a.delay <= 1000));
    check('M', 'movimento: nessuna animazione infinita', anim.every((a) => a.iter !== Infinity));
    check('M', 'movimento: la presa resta in vista almeno 400 ms (M2)', presa >= 400, `${Math.round(presa)} ms`);
    await p.ctx.close();
    // con meno movimento
    p = await apri(T, { movimento: 'reduce' });
    ({ anim, presa } = await giocaEGuarda(T, p));
    check('M', 'meno movimento: nessuna animazione', !anim.filter((a) => a.dur > 0).length, JSON.stringify(anim.slice(0, 4)));
    check('M', 'meno movimento: la presa resta in vista almeno 400 ms', presa >= 400, `${Math.round(presa)} ms`);
    check('M', 'nessun errore nelle pagine', !p.errori.length, p.errori.join(' · '));
    await p.ctx.close();
  } finally { T.chiudi(); }
}

// ---------- CU: Cucù, le carte a fine mano (opzione `girata`, 13 §11) ----------
// La TV registra le animazioni cu-gira (con il riferimento, per vedere che finiscono), il posto della carta che gira e
// il momento in cui compare il riepilogo («La più bassa…»). Seme fisso: nessun re in mano a nessuno, le tre carte si
// girano tutte qualunque cosa faccia il mazziere (posto 2).
const SEME_CUCU = '00000000000000000000000000000001';
const REGISTRA_GIRO = () => {
  window.__giri = []; window.__riepilogo = 0; const visto = new Set();
  const giro = () => {
    const t = performance.now();
    for (const a of document.getAnimations()){
      if (visto.has(a) || a.animationName !== 'cu-gira') continue; visto.add(a);
      const tm = a.effect?.getTiming?.() || {}, kf = a.effect?.getKeyframes?.() || [];
      const props = [...new Set(kf.flatMap((k) => Object.keys(k).filter((x) => !['offset', 'computedOffset', 'easing', 'composite'].includes(x))))];
      window.__giri.push({ a, t, dur: tm.duration, delay: tm.delay || 0, props, posto: a.effect?.target?.parentElement?.getAttribute('data-k') || '' });
    }
    if (!window.__riepilogo && /La carta più bassa/.test(document.querySelector('.cu-ultima')?.textContent || '')) window.__riepilogo = t;
    window.__giroCu = requestAnimationFrame(giro);
  };
  giro();
};
const giriTV = (tv) => tv.evaluate(() => ({ riepilogo: window.__riepilogo,
  giri: window.__giri.map(({ a, ...g }) => ({ ...g, stato: a.playState })),
  inCorso: document.getAnimations().filter((a) => a.animationName === 'cu-gira').length }));
const facceTV = (tv) => tv.evaluate(() => ({ facce: [...document.querySelectorAll('.cu-giocatori [data-card]')].map((e) => e.getAttribute('data-card')),
  dorsi: document.querySelectorAll('.cu-giocatori .carta.dorso:not(.cu-gira-dorso)').length }));
async function provaCucuGirata(){
  // «Ognuno gira la sua»: Anna e Bruno al telefono, il computer al posto 2 (il mazziere)
  let T = await tavolo('cucu', { n: 2, computer: 1, options: { girata: 'ognuno la sua' }, seme: SEME_CUCU });
  try {
    const tv = await apri(T, { tv: true, movimento: 'no-preference' });
    const tel = [await apri(T, { i: 0 }), await apri(T, { i: 1 })];
    await tv.evaluate(REGISTRA_GIRO);
    T.gs[0].send({ t: 'mossa', action: { type: 'tengo' } });
    await tv.waitForFunction(() => /Bruno/.test(document.querySelector('.tv-momento')?.textContent || ''), null, { timeout: 5000 });
    T.gs[1].send({ t: 'mossa', action: { type: 'tengo' } });
    // il computer chiude il giro, poi gira la sua carta da solo (dopo il solito ritardo)
    for (const [k, p] of tel.entries()){
      await p.waitForFunction(() => /Gira la tua carta/.test(document.querySelector('.tel-mano .momento')?.textContent || '') && document.querySelector('.tel-mano [data-play]'), null, { timeout: 8000 });
      if (k === 0){
        const f = await facceTV(tv);
        check('CU', 'ognuno la sua: prima del tocco la carta di Anna è coperta sulla TV', !f.facce.includes(T.gs[0].st.view.card), JSON.stringify(f));
        check('CU', 'ognuno la sua: Anna ha «Gira tutte» (capotavola), Bruno no', await p.$('[data-act="giratutte"]') !== null && await tel[1].$('[data-act="giratutte"]') === null);
        await shot(tv, 'cucu-girata-tv-prima');
      }
      const carta = T.gs[k].st.view.card;
      await p.click('.tel-mano [data-play]');
      await tv.waitForFunction((c) => [...document.querySelectorAll('.cu-giocatori [data-card]')].some((e) => e.getAttribute('data-card') === c), carta, { timeout: 5000 });
      check('CU', `ognuno la sua: ${T.gs[k].name} gira la sua carta dal telefono e la TV la scopre`, true);
      if (k === 0){ await tv.waitForTimeout(150); await shot(tv, 'cucu-girata-tv-durante'); await shot(p, 'cucu-girata-tel'); }
    }
    await tv.waitForFunction(() => window.__riepilogo > 0, null, { timeout: 8000 });
    await tv.waitForTimeout(500);
    const r = await giriTV(tv);
    const posti = [...new Set(r.giri.map((g) => g.posto))].sort();
    console.log(`  · ognuno la sua: ${r.giri.length} giri sulla TV (${posti.join(', ')}), riepilogo dopo l'ultimo giro di ${Math.round(r.riepilogo - Math.max(...r.giri.map((g) => g.t)))} ms`);
    check('CU', 'ognuno la sua: la TV gira le tre carte, una per posto (anche quella del computer)', posti.join() === 'cu-gira-1-0,cu-gira-1-1,cu-gira-1-2', JSON.stringify(r.giri));
    check('CU', 'ognuno la sua: ogni giro dura --dur-ampio della TV (400 ms), solo transform', r.giri.every((g) => g.dur === 400 && g.props.join() === 'transform'), JSON.stringify(r.giri));
    check('CU', 'ognuno la sua: il riepilogo arriva dopo che l\'ultima carta si è girata', r.riepilogo >= Math.max(...r.giri.map((g) => g.t + g.delay + g.dur)) - 50, JSON.stringify(r));
    check('CU', 'ognuno la sua: i giri finiscono', r.giri.every((g) => g.stato === 'finished') && r.inCorso === 0, JSON.stringify(r));
    check('CU', 'ognuno la sua: nessun errore nelle pagine', ![tv, ...tel].some((p) => p.errori.length), [tv, ...tel].flatMap((p) => p.errori).join(' · '));
    await shot(tv, 'cucu-girata-tv-dopo');
    for (const p of [tv, ...tel]) await p.ctx.close();
  } finally { T.chiudi(); }

  // «Si girano da sole» (la scelta di sempre): tre giocatori, la TV con il movimento e la TV con meno movimento
  T = await tavolo('cucu', { n: 3, seme: SEME_CUCU });
  try {
    const tv = await apri(T, { tv: true, movimento: 'no-preference' });
    const ferma = await apri(T, { tv: true, movimento: 'reduce' });
    for (const p of [tv, ferma]) await p.evaluate(REGISTRA_GIRO);
    for (const k of [0, 1]){ T.gs[k].send({ t: 'mossa', action: { type: 'tengo' } }); await sleep(300); }
    const t0 = await tv.evaluate(() => performance.now());
    const t0f = await ferma.evaluate(() => performance.now());
    T.gs[2].send({ t: 'mossa', action: { type: 'tengo' } });
    await tv.waitForFunction(() => window.__giri.length > 0, null, { timeout: 5000 });
    await tv.waitForTimeout(250);
    const viteTV = () => [...document.querySelectorAll('.cu-giocatori .cu-vite')].map((e) => e.textContent.replace(/\s+/g, ' ').trim());
    const durante = { ...await tv.evaluate(() => ({ inCorso: document.getAnimations().filter((a) => a.animationName === 'cu-gira' && a.playState === 'running').length, riepilogo: window.__riepilogo })), vite: await tv.evaluate(viteTV) };
    await shot(tv, 'cucu-sole-tv-durante');
    check('CU', 'da sole: a metà giro le animazioni cu-gira girano e il riepilogo aspetta', durante.inCorso > 0 && !durante.riepilogo, JSON.stringify(durante));
    check('CU', 'da sole: a metà giro le vite sono ancora quelle di prima (il risultato non si vede)', durante.vite.length === 3 && durante.vite.every((t) => /^3 vite/.test(t)), JSON.stringify(durante.vite));
    for (const p of [tv, ferma]) await p.waitForFunction(() => window.__riepilogo > 0, null, { timeout: 8000 });
    await tv.waitForTimeout(300);
    const r = await giriTV(tv), f = await giriTV(ferma);
    const ultimo = Math.max(...r.giri.map((g) => g.t + g.delay + g.dur));
    console.log(`  · da sole: ${r.giri.length} giri, ritardi ${r.giri.map((g) => g.delay).join('/')} ms, ultimo finito a ${Math.round(ultimo - t0)} ms, riepilogo a ${Math.round(r.riepilogo - t0)} ms; con meno movimento riepilogo a ${Math.round(f.riepilogo - t0f)} ms`);
    // dal 22/12/2026 le carte si scoprono una per fotogramma (frames di games/cucu/ui.js), non con i ritardi del CSS
    check('CU', 'da sole: tre carte girate, una dopo l\'altra (almeno 300 ms fra l\'una e l\'altra), 400 ms ciascuna, solo transform',
      r.giri.length === 3 && r.giri.every((g, k) => g.dur === 400 && g.props.join() === 'transform' && (k === 0 || g.t + g.delay - (r.giri[k - 1].t + r.giri[k - 1].delay) >= 300)), JSON.stringify(r.giri));
    check('CU', 'da sole: l\'animazione finisce (document.getAnimations vuoto, playState finished)', r.giri.every((g) => g.stato === 'finished') && r.inCorso === 0, JSON.stringify(r));
    check('CU', 'da sole: il riepilogo dopo l\'ultima carta, il tutto entro 3 s', r.riepilogo >= ultimo - 50 && r.riepilogo - t0 <= 3000, `${Math.round(r.riepilogo - t0)} ms`);
    check('CU', 'da sole, meno movimento: nessun giro, il riepilogo subito', !f.giri.some((g) => g.dur > 0) && f.riepilogo - t0f < 1000, JSON.stringify(f));
    const viteDopo = await tv.evaluate(viteTV);
    check('CU', 'da sole: con il riepilogo chi ha la più bassa ha una vita in meno', viteDopo.some((t) => /^2 vite/.test(t)), JSON.stringify(viteDopo));
    const fine = await facceTV(tv);
    check('CU', 'da sole: alla fine le tre carte sono scoperte', fine.facce.length === 3 && fine.dorsi === 0, JSON.stringify(fine));
    check('CU', 'da sole: nessun errore nelle pagine', !tv.errori.length && !ferma.errori.length, [...tv.errori, ...ferma.errori].join(' · '));
    await shot(tv, 'cucu-sole-tv-dopo');
    for (const p of [tv, ferma]) await p.ctx.close();
  } finally { T.chiudi(); }
}

// ---------- S28: il risultato giusto sullo schermo giusto (08 §5) ----------
// Modo TV, partita di Briscola finita: la TV ha la classifica completa (con la riga di chi vince, M10), il telefono il
// tuo risultato in una riga e le azioni; se la TV si chiude il telefono torna a mostrare tutto.
async function provaRisultato(){
  const T = await tavolo('briscola', { n: 2, seed: 6 });
  try {
    await T.avanza(() => false, { ms: 60000 });
    check('S28', 'briscola: partita finita', T.st.table.phase === 'fine', T.st.table.phase);
    const tv = await apri(T, { tv: true });
    const p = await apri(T, { modo: 'tv' });
    await p.waitForSelector('.tel-fine.corta', { timeout: 5000 }).catch(() => {});
    const tel = await p.evaluate(() => {
      const f = document.querySelector('.tel-fine');
      return { corta: !!f?.classList.contains('corta'), riga: f?.querySelector('.fine-titolo')?.textContent.trim(), segna: f?.querySelector('.fine-segna')?.textContent.replace(/\s+/g, ' ').trim(), lista: !!f?.querySelector('.fine-punti, table'),
        azioni: [...document.querySelectorAll('.tel-fine-piede .btn')].map((b) => b.textContent.trim()) };
    });
    // il nastro dice com'è andata; sotto, i tuoi punti e i loro con l'icona e la parola («61 a 59 punti»)
    // chi vince legge «Hai vinto»; chi perde legge chi ha vinto, «Vince Bruno» (revisione UX del 06/12, scelta dell'utente)
    check('S28', 'telefono in modo TV: il tuo risultato in una riga', tel.corta && (/^Patta/.test(tel.riga || '') || (/^(Hai|Avete) vinto$|^Vinc(e|ono) \S/.test(tel.riga || '') && /^\d+ a \d+ (punti|smazzate?)$/.test(tel.segna || ''))), JSON.stringify(tel));
    check('S28', 'telefono in modo TV: niente classifica, le due azioni', !tel.lista && tel.azioni.length === 2, JSON.stringify(tel));
    const vista = await tv.evaluate(() => ({ righe: document.querySelectorAll('.tv-fine .fine-punti li').length, vince: document.querySelectorAll('.tv-fine .fine-punti li.vince').length }));
    check('S28', 'TV: la classifica completa, con la riga di chi vince (M10)', vista.righe === 2 && vista.vince <= 1, JSON.stringify(vista));
    await shot(p, 'fine-modo-tv');
    await tv.ctx.close();
    const piena = await p.waitForFunction(() => !document.querySelector('.tel-fine.corta') && document.querySelector('.tel-fine .fine-punti'), null, { timeout: 5000 }).then(() => true, () => false);
    check('S28', 'TV chiusa: il telefono torna a mostrare tutto', piena);
    check('S28', 'nessun errore nelle pagine', !p.errori.length, p.errori.join(' · '));
    await p.ctx.close();
  } finally { T.chiudi(); }
}

// ---------- P (09 §2.5): parole visibili sul telefono, in partita ≤ 12 e alla fine ≤ 20, senza i nomi ----------
// Si contano le parole (con almeno una lettera) dei testi che si vedono nella pagina del telefono senza aprire fogli:
// anche quelli da scorrere, non quelli nascosti (display, visibility, opacity 0, dettagli chiusi: si conta il solo titolo).
// Non contano i nomi dei giocatori e le loro iniziali sulle pedine, i segni accanto al nome («Computer», «Scollegato»:
// dicono chi siede, come il nome, 09 §2.5), il codice del tavolo, i numeri (hanno la loro icona)
// con la loro parola («12 carte», «mano 3», «21 di 40 punti»: la parola del numero è parte del dato, 14 §1), il testo per il lettore di
// schermo (.solo-voce) e ciò che sta dentro le carte; nel Quiz la domanda e le quattro risposte, che sono le sue carte, e nella Tombola la carta della Smorfia. (Il contenuto di <details> chiuso ha ancora getClientRects in Chromium: va escluso a mano.)
const TETTO = { partita: 12, fine: 20 };
function testiVisibili(){
  // di un cassetto chiuso si vede solo il suo titolo (i cassetti dentro il cassetto no)
  const chiuso = (el) => { for (let d = el.closest('details:not([open])'); d; d = d.parentElement?.closest('details:not([open])')) if (el.closest('summary')?.parentElement !== d) return true; return false; };
  const vis = (el) => { if (!el.getClientRects().length || chiuso(el)) return false; for (let e = el; e && e !== document.documentElement; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; } return true; };
  const out = [];
  const walk = document.createTreeWalker(document.querySelector('.tel') || document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()){
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    const el = n.parentElement;
    if (!t || !el || el.closest('.carta, svg, script, style, .mr-fig, .pedina, .persona-segno, .solo-voce, .punto-i, .conta-parola, .fine-parola, .mr-u, .s4-di, .s4-punti-parola, .qz-testo, .qz-btn-testo, .qz-lettera, .tb-figura') || !vis(el)) continue;
    out.push(t);
  }
  return out.join(' ');
}
function parole(testo, T){
  let t = ` ${testo} `;
  for (const nome of [...NAMES, ...(T.st?.table.members || []).map((m) => m.name), T.code]) t = t.replace(new RegExp(`(^|[^\\p{L}])${nome}(?=[^\\p{L}]|$)`, 'gu'), '$1 ');
  return t.match(/\p{L}[\p{L}'’]*/gu) || [];
}
const paroleMisurate = [];
async function contaParole(p, T, game, schermo){
  const w = parole(await p.evaluate(testiVisibili), T);
  paroleMisurate.push({ game, schermo, n: w.length, parole: w.join(' ') });
  const tetto = schermo.startsWith('fine') ? TETTO.fine : TETTO.partita;
  check('P', `${game} ${schermo}: ${w.length} parole (tetto ${tetto})`, w.length <= tetto, w.join(' '));
}
/** Con i computer al tavolo: «Computer» si vede accanto ai loro nomi (backlog #13) ed è fuori dal conto (09 §2.5). */
const segniComputer = (p) => p.$$eval('.persona-segno.segno-bot', (els) => els.filter((e) => e.getClientRects().length).length);
async function provaParole(game, { n = GIOCHI[game].n, computer = 0, mosse = GIOCHI[game].mosse || 14 } = {}){
  const cfg = GIOCHI[game];
  const nome = computer ? `${game} con ${computer} computer` : game;
  // il conto «in partita» si fa a partita in corso: se finisce prima (nel Sette e mezzo i gettoni possono finire presto)
  // si prova con un altro tavolo, al massimo tre volte
  let T;
  for (let prova = 1; ; prova++){
    T = await tavolo(game, { n, options: cfg.options, seed: 5 + (prova - 1) * 7, computer });
    // «tocca a te» si conta durante un turno, non sul riepilogo di fine mano (che ha la sua spiegazione: nel Cucù chi
    // perde la vita e perché, richiesta dell'11/12)
    await T.avanza((t) => t.mosse >= mosse && t.st.legal.length > 0 && t.st.table.phase === 'partita' && !t.st.view?.summary, { ms: 60000 });
    if (T.st.table.phase === 'partita' || prova === 3) break;
    T.chiudi();
  }
  try {
    if (T.st.table.phase !== 'partita') return check('P', `${nome}: la partita è ancora in corso`, false, T.st.table.phase);
    const vp = { width: 390, height: 844 };
    let p = await apri(T, { viewport: vp });
    await contaParole(p, T, nome, 'partita, tocca a te');
    if (computer) check('P', `${nome}: «Computer» accanto ai computer`, await segniComputer(p) === computer, String(await segniComputer(p)));
    await p.ctx.close();
    // nella Tombola e nel Mercante i numeri e le carte escono al passo del tavolo: una partita intera supera i 4 minuti
    await T.avanza(() => false, { ms: ['tombola', 'mercante-in-rete'].includes(game) ? 720000 : 240000 });
    if (T.st.table.phase !== 'fine') return check('P', `${nome}: la partita finisce`, false, T.st.table.phase);
    for (const i of n > 1 ? [0, 1] : [0]){
      p = await apri(T, { i, viewport: vp });
      await p.waitForSelector('.tel-fine');
      await contaParole(p, T, nome, `fine ${i ? 'ospite' : 'capotavola'}`);
      await p.ctx.close();
    }
    // in modo TV, con la TV accesa, il telefono ha la riga del risultato (S28)
    const tv = await apri(T, { tv: true });
    p = await apri(T, { viewport: vp, modo: 'tv' });
    await p.waitForSelector('.tel-fine.corta', { timeout: 5000 }).catch(() => {});
    await contaParole(p, T, nome, 'fine con la TV');
    await p.ctx.close(); await tv.ctx.close();
  } finally { T.chiudi(); }
}

// ---------- V (09 §8): schermate per l'occhio, telefono 390×844, computer 1366×768 e TV 1920×1080, nelle due stagioni ----------
const STAGIONI = { feste: '2026-12-04T10:00:00', estate: '2026-06-15T10:00:00' };
async function apriIl(T, quando, opts){
  const p = await apri(T, opts);
  await p.ctx.clock.setFixedTime(new Date(quando));
  await p.reload(); await p.waitForSelector(opts.tv ? '.tv-tavolo' : '.tel-barra', { timeout: 10000 }); await p.waitForTimeout(400);
  return p;
}
/** Nella pagina: il tavolo (sel) e i suoi contenitori che scorrono o tagliano (overflow non visible) con il contenuto più
 *  alto del riquadro, di più di 2 px. Sono le carte «sotto la piega» o tagliate a metà che le altre misure non vedono. */
function tavoloTagliato(sel){
  const root = document.querySelector(sel);
  if (!root) return [];
  const out = [];
  for (const e of [root, ...root.querySelectorAll('*')]){
    const cs = getComputedStyle(e);
    if (e.clientHeight <= 1 && e.clientWidth <= 1) continue;   // i testi per il lettore di schermo (.solo-voce e simili): 1 px per costruzione
    if (cs.display === 'none' || cs.overflowY === 'visible' || e.clientHeight <= 0 || e.scrollHeight <= e.clientHeight + 2) continue;
    // conta solo se qualcosa che si vede esce davvero in basso: un discendente alto più di 1 px o il testo stesso.
    // Lo scorrimento che viene da un pezzo invisibile (un testo per il lettore di schermo in fondo a un posto) non taglia niente
    const r = e.getBoundingClientRect(); let giu = null, max = r.bottom - parseFloat(cs.borderBottomWidth || 0);
    const fondo = max;
    for (const c of e.querySelectorAll('*')){
      const b = c.getBoundingClientRect(); const cc = getComputedStyle(c);
      if (b.height > 1 && b.width > 1 && cc.visibility !== 'hidden' && cc.clip === 'auto' && b.bottom > max + .5){ max = b.bottom; giu = c; }
    }
    const rg = document.createRange(); rg.selectNodeContents(e);
    const testo = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ? rg.getBoundingClientRect().bottom : 0;
    if (!giu && testo <= fondo + 2.5) continue;   // 2,5 px: l'interlinea di un nome su due righe, che non taglia le lettere
    out.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${e.scrollHeight} px su ${e.clientHeight}${giu ? ` (in fondo: ${giu.tagName.toLowerCase()}.${[...giu.classList].join('.')}, ${Math.round(max - fondo)} px oltre)` : ` (il testo, ${Math.round(testo - fondo)} px oltre)`}`);
  }
  return out;
}
async function provaVista(game, cfg = GIOCHI[game], gioco = game){
  // seme fisso: la stessa partita a ogni giro, così le schermate prima e dopo una correzione si confrontano
  const T = await tavolo(gioco, { n: cfg.n, options: cfg.options, seed: 5, seme: SEME_VISTE });
  try {
    await T.avanza((t) => t.mosse >= (cfg.mosse || 14) && t.st.legal.length > 0 && t.st.table.phase === 'partita', { ms: 60000 });
    for (const [stagione, quando] of Object.entries(STAGIONI)){
      for (const [nome, opts] of [['piccolo', { viewport: { width: 360, height: 640 } }], ['tel', { viewport: { width: 390, height: 844 } }], ['p7', { viewport: { width: 412, height: 915 } }], ['pc', { viewport: { width: 1366, height: 768 } }], ['tv', { tv: true }], ['tv-pc', { tv: true, viewport: { width: 1366, height: 768 } }]]){
        const p = await apriIl(T, quando, opts);
        const m = await p.evaluate(pageAudit);
        const pb = problemi(m, { schermo: nome === 'tv' ? 'tv' : 'telefono', bersagli: false, sovrapposizioni: false }).filter((x) => !/mr-emoji/.test(x));
        check('V', `${game} ${nome} ${stagione}: contrasti e misure dei testi`, !pb.length, pb.slice(0, 4).join(' · '));
        check('V', `${game} ${nome} ${stagione}: niente trabocco orizzontale`, m.scrollW <= m.vw, `${m.scrollW} su ${m.vw}`);
        if (!opts.tv){ const sov = await p.evaluate(sovrapposti); check('V', `${game} ${nome} ${stagione}: nessun testo sovrapposto`, !sov.length, sov.slice(0, 4).join(' · ')); }
        const tagli = await p.evaluate(tavoloTagliato, opts.tv ? '.tv-tavolo' : '.tel-tavolo');
        check('V', `${game} ${nome} ${stagione}: il tavolo sta nello schermo, senza scorrere né tagliare`, !tagli.length, tagli.slice(0, 4).join(' · '));
        await shot(p, `v-${game}-${nome}-${stagione}`);
        await p.ctx.close();
      }
    }
    await T.avanza(() => false, { ms: 240000 });
    if (T.st.table.phase !== 'fine') return;
    for (const [stagione, quando] of Object.entries(STAGIONI)){
      for (const [nome, opts] of [['fine-tel', { viewport: { width: 390, height: 844 } }], ['fine-ospite', { i: 1, viewport: { width: 390, height: 844 } }], ['fine-tv', { tv: true }]]){
        const p = await apriIl(T, quando, opts);
        await p.waitForTimeout(500);
        const m = await p.evaluate(pageAudit);
        const pb = problemi(m, { schermo: nome === 'fine-tv' ? 'tv' : 'telefono', bersagli: false, sovrapposizioni: false });
        check('V', `${game} ${nome} ${stagione}: contrasti e misure dei testi`, !pb.length, pb.slice(0, 4).join(' · '));
        await shot(p, `v-${game}-${nome}-${stagione}`);
        await p.ctx.close();
      }
    }
  } finally { T.chiudi(); }
}

// ---------- V12: Sette e mezzo con 8, 10 e 12 giocatori sulla TV (il gioco arriva a 12) ----------
async function provaMolti(){
  for (const n of [8, 10, 12]){
    const T = await tavolo('sette-e-mezzo', { n, options: { mani: 10, monete: 10 }, seed: 3 });
    try {
      await T.avanza((t) => t.mosse >= n && t.st.legal.length > 0 && t.st.table.phase === 'partita', { ms: 60000 });
      for (const [nome, opts] of [['tv', { tv: true }], ['tv-pc', { tv: true, viewport: { width: 1366, height: 768 } }], ['tel', { viewport: { width: 390, height: 844 } }]]){
        const p = await apri(T, opts);
        const m = await p.evaluate(pageAudit);
        // come in V: la soglia dei 24 px vale per la TV a 1920; sul computer a 1366 (tv-pc) il rem è 21 px e valgono le
        // soglie del telefono
        const pb = problemi(m, { schermo: nome === 'tv' ? 'tv' : 'telefono', bersagli: false, sovrapposizioni: false });
        check('V12', `sette e mezzo in ${n}, ${nome}: contrasti e misure dei testi`, !pb.length, pb.slice(0, 4).join(' · '));
        check('V12', `sette e mezzo in ${n}, ${nome}: niente trabocco orizzontale`, m.scrollW <= m.vw, `${m.scrollW} su ${m.vw}`);
        // sul telefono i posti scorrono (03 §4: fascia di posti che scorre); sulla TV niente si taglia
        if (opts.tv){
          const tagli = await p.evaluate(tavoloTagliato, '.tv-tavolo');
          check('V12', `sette e mezzo in ${n}, ${nome}: il tavolo sta nello schermo, senza tagliare`, !tagli.length, tagli.slice(0, 4).join(' · '));
        }
        await shot(p, `molti-sette-e-mezzo-${n}-${nome}`);
        await p.ctx.close();
      }
    } finally { T.chiudi(); }
  }
}

try {
  if (want('P')) for (const g of giochi) await provaParole(g);
  // da soli contro due computer (backlog #13): «Computer» accanto a ognuno, fuori dal conto come i nomi (09 §2.5). Tre
  // posti come il conto senza computer: in quattro il Sette e mezzo passa le 12 parole anche senza computer (13 il
  // 06/12/2026: uno stato per posto, «Sta», «Sballato»), e non è il segno della persona a farlo
  if (want('P') && giochi.includes('sette-e-mezzo')) await provaParole('sette-e-mezzo', { n: 1, computer: 2, mosse: 3 });
  if (only.includes('V')){   // solo a richiesta: 20 schermate per gioco
    for (const g of giochi) await provaVista(g);
    for (const [k, c] of Object.entries(VISTE_IN_PIU)) if (!onlyGames || onlyGames.includes(k)) await provaVista(k, c, c.gioco);
  }
  if (only.includes('V12')) await provaMolti();                          // solo a richiesta: 9 schermate
  if (want('S28')) await provaRisultato();
  if (want('M')) await provaMovimento();
  if (want('CU') && giochi.includes('cucu')) await provaCucuGirata();
  if (want('S21')) await provaTVScollegata();
  if (want('B-13')) await provaPosti();
  if (want('B-10')) await provaChiudi();
  if (want('B-11')) await provaPrese();
  if (want('B-4')) await provaTocchi();
  if (want('B-3')) await provaTressette();
  if (want('B-5')) await provaMomento();
  if (want('B-2')) await provaBurraco();
  if (want('B-7')) await provaScopaTV();
  if (want('B-7')){ await provaTVPiena(); await provaMercanteFasi(); }
  if (want('B-5') || want('B-6') || want('B-7') || want('B-8') || want('B9')) for (const g of giochi) await provaMeta(g);
  if (want('B-1') || want('B-7') || want('B9')) for (const g of giochi) await provaFine(g);
} catch (e){
  fails.push(`errore: ${e.stack || e.message}`);
  console.error(e);
} finally {
  await browser.close();
  await srv.close();
}
if (paroleMisurate.length){
  console.log('\nParole visibili sul telefono (09 §2.5, senza nomi, codice e numeri):');
  for (const x of paroleMisurate) console.log(`  ${x.game.padEnd(17)} ${x.schermo.padEnd(20)} ${String(x.n).padStart(3)}  ${x.parole}`);
}
console.log(`\n${ok.length} controlli verdi, ${fails.length} rossi`);
if (fails.length){ for (const f of fails) console.log(`✗ ${f}`); process.exit(1); }
console.log('OK: hub-partita verde');
