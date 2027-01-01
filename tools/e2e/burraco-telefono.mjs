// Schermate del Burraco sul telefono (ridisegno del 20/12/2026, wireframe come le app di Burraco: avversario sopra,
// mazzo e scarti al centro, la tua parte sotto, la mano in fondo). Giocatori finti in node (come hub-partita.mjs)
// fino alla situazione voluta, poi il browser apre il telefono di Anna (posto 0).
// Uso: node tools/e2e/burraco-telefono.mjs <cartella delle immagini> [larghezza×altezza ...]   (dopo la build)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const OUT = (process.argv[2] || new URL('./out/', import.meta.url).pathname).replace(/\/?$/, '/');
mkdirSync(OUT, { recursive: true });
const MISURE = (process.argv.slice(3).length ? process.argv.slice(3) : ['411x891', '360x640']).map((s) => s.split('x').map(Number));
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario'];

function giocatore(code, i){
  const g = { i, name: NOMI[i], key: `prova-bu-${code}-${i}`, st: null };
  g.pronto = new Promise((res, rej) => {
    g.ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${code}/ws?role=p`, { origin: srv.url });
    g.ws.on('open', () => g.ws.send(JSON.stringify({ t: 'ciao', name: g.name, key: g.key })));
    g.ws.on('error', rej);
    g.ws.on('message', (d) => { const s = d.toString(); if (s === 'pong') return; const m = JSON.parse(s); if (m.t === 'stato'){ g.st = m; if (m.me) res(); g.dopo?.(); } });
  });
  g.send = (m) => g.ws.send(JSON.stringify(m));
  return g;
}

async function tavolo(n, seed){
  const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
  const gs = []; for (let i = 0; i < n; i++){ const g = giocatore(code, i); await g.pronto; gs.push(g); }
  const tutti = async (f) => { const t0 = Date.now(); while (!gs.every((g) => g.st && f(g.st))){ if (Date.now() - t0 > 5000) throw new Error('tavolo fermo'); await sleep(10); } };
  gs[0].send({ t: 'gioco', game: 'burraco', options: { punti: 0 } });
  await tutti((s) => s.table.game === 'burraco');
  const c = globalThis.crypto, vero = c.getRandomValues, hex = ((seed >>> 0) + 0x9e3779b1 >>> 0).toString(16).padStart(32, '0');
  c.getRandomValues = function (a){ if (a instanceof Uint8Array && a.length === 16){ delete c.getRandomValues; a.set(Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16))); return a; } return vero.call(c, a); };
  gs[0].send({ t: 'via' });
  await tutti((s) => s.table.phase === 'partita' && s.view);
  return { code, gs, rnd: rng(seed) };
}

/** Giocano tutti (anche Anna) finché cond(st di Anna) è vera. */
function avanza(T, cond, scegli, ms = 60000){
  return new Promise((resolve) => {
    let fermo = false;
    const fine = (v) => { fermo = true; for (const g of T.gs) g.dopo = null; resolve(v); };
    const t = setTimeout(() => fine(false), ms);
    const prova = (g) => {
      if (fermo) return;
      if (cond(T.gs[0].st)){ clearTimeout(t); fine(true); return; }
      if (T.gs[0].st?.table.phase === 'fine' || (T.gs[0].st?.view?.phase && T.gs[0].st.view.phase !== 'play')){ clearTimeout(t); fine(false); return; }
      if (g.st?.table.phase !== 'partita' || !g.st.legal?.length) return;
      clearTimeout(g.timer);
      g.timer = setTimeout(() => {
        if (fermo || cond(T.gs[0].st) || !g.st.legal?.length) return;
        const m = scegli(g.st, g.st.legal, T.rnd); g.send({ t: 'mossa', action: m });
      }, 3);
    };
    for (const g of T.gs){ g.dopo = () => prova(g); prova(g); }
  });
}
const calatore = (st, legal, rnd) => {
  const by = (t) => legal.filter((a) => a.type === t), pick = (l) => l[Math.floor(rnd() * l.length)];
  if ((st.view.hand || []).length <= 3){ if (by('pesca').length) return by('pesca')[0]; if (by('scarta').length) return pick(by('scarta')); }
  if (by('raccogli').length && rnd() < .6) return by('raccogli')[0];
  const att = by('attacca'); if (att.length && rnd() < .9) return pick(att);
  const cala = by('cala'); if (cala.length && rnd() < .9) return pick(cala);
  if (by('pesca').length) return by('pesca')[0];
  return pick(by('scarta').length ? by('scarta') : legal);
};

async function telefono(T, [w, h], nome, prima = null){
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 800 ? 2 : 1, hasTouch: w < 800, isMobile: w < 800, reducedMotion: 'reduce' });
  const g = T.gs[0];
  await ctx.addInitScript(([k, nm]) => { localStorage.setItem('desco.chiave', k); localStorage.setItem('desco.nome', nm); localStorage.setItem('desco.intro', '1'); localStorage.setItem('desco.aiuto.posti', '1'); }, [g.key, g.name]);
  const p = await ctx.newPage();
  const errori = []; p.on('pageerror', (e) => errori.push(e.message));
  await p.goto(`${srv.url}/#/${nome.startsWith('tv') ? 'tv' : 't'}/${T.code}`);
  await p.waitForSelector(nome.startsWith('tv') ? '.tv-tavolo' : '.tel-barra', { timeout: 10000 }); await p.waitForTimeout(900);
  if (prima) await prima(p);
  await p.screenshot({ path: `${OUT}${nome}-${w}.png` });
  const info = await p.evaluate(() => ({ scrollH: document.scrollingElement.scrollHeight, h: innerHeight, scrollW: document.scrollingElement.scrollWidth, w: innerWidth }));
  await ctx.close();
  return { ...info, errori };
}

const giri = [];
try {
  for (const n of (process.env.POSTI || '2,4').split(',').map(Number)){
    // 1) inizio della mano, tocca ad Anna (non ha ancora pescato)
    const A = await tavolo(n, 11);
    for (const m of MISURE) giri.push([`inizio-${n}`, m, await telefono(A, m, `inizio-${n}`)]);
    // 2) a metà: molti giochi in tavola, un gioco lungo, tocca ad Anna dopo aver pescato
    let B = null;
    for (const seed of [3, 5, 8, 13, 21, 34, 55, 89, 144, 233]){
      B = await tavolo(n, seed);
      const ok = await avanza(B, (st) => st.view?.phase === 'play' && st.view.turn === 0 && st.view.drawn && st.view.melds.length >= (n === 2 ? 8 : 7) && st.view.melds.some((x) => x.cards.length >= (n === 2 ? 8 : 7)) && (st.view.hand || []).length >= 6, calatore);
      if (ok) break;
    }
    for (const m of MISURE) giri.push([`meta-${n}`, m, await telefono(B, m, `meta-${n}`)]);
    if (process.env.TV) giri.push([`tv-${n}`, [1920, 1080], await telefono(B, [1920, 1080], `tv-meta-${n}`)]);
    for (const m of MISURE) giri.push([`meta-${n}-alzate`, m, await telefono(B, m, `meta-${n}-alzate`, async (p) => {
      const c = p.locator('.tel-mano [data-play^="c"], .tel-mano .bu-fila [data-play]');
      const k = await c.count(); for (let j = 0; j < Math.min(3, k); j++){ const b = await c.nth(j).boundingBox(); await p.touchscreen.tap(b.x + 8, b.y + b.height / 2); await p.waitForTimeout(150); }
    })]);
    // 2b) un gioco aperto toccandolo
    for (const m of MISURE) giri.push([`meta-${n}-aperto`, m, await telefono(B, m, `meta-${n}-aperto`, async (p) => {
      const g = p.locator('.bu-gioco').last(); const b = await g.boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + 12); await p.waitForTimeout(300);
    })]);
    // 4) calare toccando un punto qualsiasi del tavolo: le carte di una calata valida alzate, poi un tocco in alto
    let D = null;
    for (const seed of [4, 6, 9, 12, 17]){
      D = await tavolo(n, seed);
      const ok = await avanza(D, (st) => st.view?.phase === 'play' && st.view.turn === 0 && st.view.drawn && st.legal.some((a) => a.type === 'cala'), calatore);
      if (ok) break;
    }
    const cala = D.gs[0].st.legal.find((a) => a.type === 'cala');
    for (const m of MISURE) giri.push([`cala-${n}`, m, await telefono(D, m, `cala-${n}`, async (p) => {
      for (const c of cala.cards){ const el = p.locator(`.tel-mano [data-play="${c}"]`); const b = await el.boundingBox(); await p.touchscreen.tap(b.x + 8, b.y + 30); await p.waitForTimeout(150); }
      await p.waitForTimeout(300);
      p.calaPrima = await p.evaluate(() => document.querySelectorAll('.bu-gioco').length);
      p.acceso = await p.evaluate(() => !!document.querySelector('.tel-tavolo > .bu[data-drop].acceso'));
    })]);
    {
      const [w, h] = MISURE[0];
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      await ctx.addInitScript(([k, nm]) => { localStorage.setItem('desco.chiave', k); localStorage.setItem('desco.nome', nm); localStorage.setItem('desco.intro', '1'); localStorage.setItem('desco.aiuto.posti', '1'); }, [D.gs[0].key, D.gs[0].name]);
      const p = await ctx.newPage(); await p.goto(`${srv.url}/#/t/${D.code}`); await p.waitForSelector('.tel-barra'); await p.waitForTimeout(900);
      const prima = await p.evaluate(() => document.querySelectorAll('.bu-gioco').length);
      for (const c of cala.cards){ const el = p.locator(`.tel-mano [data-play="${c}"]`); const b = await el.boundingBox(); await p.touchscreen.tap(b.x + 8, b.y + 30); await p.waitForTimeout(150); }
      const acceso = await p.evaluate(() => !!document.querySelector('.tel-tavolo > .bu[data-drop].acceso'));
      const lo = await p.locator('.bu-loro').boundingBox();
      await p.touchscreen.tap(lo.x + lo.width * .7, lo.y + lo.height * .7); await p.waitForTimeout(1200);
      const dopo = await p.evaluate(() => document.querySelectorAll('.bu-gioco').length);
      await p.screenshot({ path: `${OUT}calato-${n}-${w}.png` });
      console.log(`CALA ${n}: acceso ${acceso}, giochi ${prima} → ${dopo}`);
      await ctx.close();
    }
    // 5) attaccare all'ultimo gioco della fila, quello più a destra (foto di Sergio dell'1/1/2027: usciva dal tavolo)
    for (const seed of [3, 5, 8, 13, 21, 34, 55, 89]){
      const E = await tavolo(n, seed);
      const ultimi = (st) => { const mie = st.view.melds.filter((m) => m.team === st.view.teams[0]); return mie.length >= 5 ? st.legal.filter((a) => a.type === 'attacca' && mie.slice(-2).some((m) => m.id === a.meld)) : []; };
      if (!await avanza(E, (st) => st.view?.phase === 'play' && st.view.turn === 0 && st.view.drawn && ultimi(st).length > 0, calatore)) continue;
      const [w, h] = [360, 640], st = E.gs[0].st, a = ultimi(st)[0], quanti = st.view.melds.filter((m) => m.team === st.view.teams[0]).length;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      await ctx.addInitScript(([k, nm]) => { localStorage.setItem('desco.chiave', k); localStorage.setItem('desco.nome', nm); localStorage.setItem('desco.intro', '1'); localStorage.setItem('desco.aiuto.posti', '1'); localStorage.setItem('desco.aiuto.trascina', '1'); localStorage.setItem('desco.consenso', '{"v":2,"p":1,"scelta":"no","giorno":"2027-01-01"}'); }, [E.gs[0].key, E.gs[0].name]);
      const p = await ctx.newPage(); await p.goto(`${srv.url}/#/t/${E.code}`); await p.waitForSelector('.tel-barra'); await p.waitForTimeout(900);
      for (const c of a.cards){ const b = await p.locator(`.tel-mano [data-play="${c}"]`).boundingBox(); await p.touchscreen.tap(b.x + 8, b.y + 20); await p.waitForTimeout(150); }
      const g = p.locator(`[data-drop="m:${a.meld}"]`), b = await g.boundingBox(), prima = await g.locator('.carta').count();
      await p.touchscreen.tap(Math.min(b.x + b.width / 2, w - 1), b.y + 14); await p.waitForTimeout(1200);
      const dopo = await g.locator('.carta').count();
      await p.screenshot({ path: `${OUT}attaccato-${n}-${w}.png` });
      const ok = dopo === prima + a.cards.length && b.x + b.width <= w;
      console.log(`${ok ? 'ok' : 'NO'} ATTACCA ${n}: ${quanti} giochi miei, il penultimo o l'ultimo da ${prima} a ${dopo} carte, bordo destro ${Math.round(b.x + b.width)} su ${w}`);
      if (!ok) process.exitCode = 1;
      await ctx.close(); break;
    }
    // 3) turno dell'avversario
    const C = await tavolo(n, 11);
    await avanza(C, (st) => st.view?.turn !== 0, calatore);
    for (const m of MISURE) giri.push([`attesa-${n}`, m, await telefono(C, m, `attesa-${n}`)]);
  }
} finally { await browser.close(); await srv.close?.(); }
for (const [n, [w, h], i] of giri) console.log(`${n} ${w}x${h}: pagina ${i.scrollW}x${i.scrollH} su ${i.w}x${i.h}${i.errori.length ? ` ERRORI ${i.errori.join('; ')}` : ''}`);
process.exit(process.exitCode || 0);
