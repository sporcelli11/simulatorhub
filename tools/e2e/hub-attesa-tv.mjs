// Prova nel browser (L1): la TV in attesa con tanta gente. Il codice QR e il codice del tavolo devono restare interi
// dentro lo schermo, fermi e leggibili, con 1-30 persone, sulle misure comuni delle TV, qualunque cosa ci sia nella
// colonna di chi è seduto. Il QR si legge davvero dalla schermata se c'è jsQR (JSQR=<cartella con jsqr e pngjs>).
// Uso: npx vite build && node tools/e2e/hub-attesa-tv.mjs · con una TV vecchia: TV_CHROMIUM=<chrome> (lib/motori.mjs).
// SOLO_MISURE=1 stampa senza far fallire · FOTO=<cartella> salva le schermate · DIST=<cartella> prova un altro build.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { conScelta } from './lib/motori.mjs';
import { CODE_ALPHABET } from '../../services/table/src/table.js';
import { ANIMALI } from '../../packages/giocatore/src/avatar.js';

const require = createRequire(import.meta.url);
globalThis.location ??= { host: 'desco.example', origin: 'https://desco.example', pathname: '/' };
globalThis.document ??= { documentElement: { dataset: {} } };
const { misuraCodice } = await import('../../apps/hub/src/tv-salotto.js');
// oltre al codice vero, ogni lettera ripetuta cinque volte (WWWWW è il codice più largo): nessuna arriva sul QR
const CODICI = [...CODE_ALPHABET].map((x) => [x.repeat(5), misuraCodice(x.repeat(5))]);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
let leggiQr = null;
if (process.env.JSQR){ const r = createRequire(join(process.env.JSQR, 'x.js')); const jsQR = r('jsqr'), { PNG } = r('pngjs'); 
  // a 4K jsQR si perde (i moduli sono troppo grandi per il suo filtro): si legge un pixel su due, come vede un telefono
  leggiQr = (b) => { const p = PNG.sync.read(b), k = p.width > 2000 ? 2 : 1, W = p.width / k, H = p.height / k, d = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const i = (y * k * p.width + x * k) * 4; d.set(p.data.subarray(i, i + 4), (y * W + x) * 4); }
    return (jsQR.default || jsQR)(d, W, H)?.data || ''; }; }

const SCHERMI = [[1280, 720], [1366, 768], [1600, 900], [1920, 1080], [3840, 2160], [1280, 800], [1024, 768]];
const NOMI = 'Marta,Nonno Luca,Giulia,Zia Paola,Sara,Nonna Ada,Teo,Anna Maria,Zio Pino,Beatrice,Piero,Lia,Carlo Alberto,Ida,Nino,Rosa,Ugo,Mia,Leonardo,Elsa,Gino,Massimiliano Bo,Dario,Nina,Bruno,Emma,Vito,Olga,Francesca,Tommaso'.split(',');
const LUNGHI = NOMI.map((_, i) => `Mariagrazia W${String(i).padStart(3, 'M')}`);   // 16 lettere larghe, il massimo
const FOTO = process.env.FOTO || '', FOTO_A = (process.env.FOTO_A || '1,4,8,15,16,23,30').split(',').map(Number);
if (FOTO) await mkdir(FOTO, { recursive: true });
const vecchio = process.env.TV_CHROMIUM;
const browser = await playwright.chromium.launch(vecchio ? { executablePath: vecchio, args: ['--no-sandbox'] } : {});
const guai = [];

/** Un tavolo con la sua TV: gioco, nomi, extra (messaggi del capotavola), persone da provare. */
async function scenario(srv, { nome, gioco, nomi = NOMI, quanti, extra = [], via = 0, muto = false, schermi = SCHERMI }){
  const code = (await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json()).code;
  const ctx = await conScelta(await browser.newContext({ viewport: { width: 1600, height: 900 } }));
  // l'audio che aspetta un tasto, come su molte TV: compare l'avviso in alto (voce-tavolo.js)
  if (muto) await ctx.addInitScript(() => { const A = window.AudioContext; window.AudioContext = class extends A { get state(){ return 'suspended'; } resume(){ return new Promise(() => {}); } }; });
  const tv = await ctx.newPage(); tv.on('pageerror', (e) => guai.push(`${nome}: ${e.message}`));
  await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForSelector('.tv-salotto .tv-qr svg');
  const ws = [];
  const entra = (i) => new Promise((ok, no) => { const w = new WebSocket(`${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`, { origin: srv.url }); ws.push(w);
    w.on('message', (d) => { if (/"errore"/.test(d)) guai.push(`${nome}: ${d}`); }); w.on('error', no);
    w.on('open', () => { w.send(JSON.stringify({ t: 'ciao', name: nomi[i], key: String(i).padStart(32, 'a'), animale: ANIMALI[i % ANIMALI.length].id })); if (!i){ if (gioco) w.send(JSON.stringify({ t: 'gioco', game: gioco })); for (const m of extra) w.send(JSON.stringify(m)); } ok(); }); });
  const uscita = []; let fermo = {};
  for (let n = 1; n <= Math.max(...quanti); n++){
    await entra(n - 1);
    if (!quanti.includes(n)) continue;
    if (via && n === Math.max(...quanti)) for (const w of ws.slice(1, 1 + via)) w.close();
    await tv.waitForFunction((k) => { const l = document.querySelector('.tv-membri'); return document.querySelectorAll('.tv-seduto:not(.tv-altri)').length === k || Number(l && l.dataset.persone) === k; }, n);
    if (muto) await tv.waitForSelector('.voce-muta.in-sala', { timeout: 8000 }).catch(() => {});
    for (const [w, h] of schermi){
      await tv.setViewportSize({ width: w, height: h });
      const m = await tv.evaluate(async (codici) => {
        await document.fonts.ready; await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        const W = innerWidth, H = innerHeight, r = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
        const dentro = (b) => b.x >= 0 && b.y >= 0 && b.r <= W + .5 && b.b <= H + .5;
        const qr = r(document.querySelector('.tv-qr')), cod = r(document.querySelector('.tv-codice'));
        const fuori = [], pezzi = [...document.querySelectorAll('.tv-invito > *:not(.solo-voce), .tv-passi-lista li, .tv-seduto, .tv-seduti > *:not(.solo-voce), .tv-trasmetti > *')];
        for (const e of pezzi){ const b = r(e); if (b.h && !dentro(b)) fuori.push(e.className || e.tagName); }
        const sopra = pezzi.filter((e) => { const b = r(e); return b.h && b.x < qr.r - 1 && b.r > qr.x + 1 && b.y < qr.b - 1 && b.b > qr.y + 1; }).map((e) => e.className || e.tagName);
        const tagliati = [...document.querySelectorAll('.tv-seduto .persona-nome')].filter((e) => e.scrollWidth > e.clientWidth + 1).length;
        // due pezzi dell'elenco uno sull'altro, o un nome che esce dalla sua riga
        const righe = [...document.querySelectorAll('.tv-seduto')].map((e) => [r(e), r(e.querySelector('.persona-nome, .stato-etichetta') || e)]);
        const escono = righe.filter(([a, b]) => b.r > a.r + 1 || b.b > a.b + 1).length;
        const pie = document.querySelector('.tv-trasmetti'), yPie = pie ? r(pie).y : H;
        const suPie = [...document.querySelectorAll('.tv-seduti > *:not(.solo-voce), .tv-invito > *:not(.solo-voce)')].filter((e) => r(e).h && r(e).b > yPie + 1).map((e) => e.className || e.tagName);
        // l'elenco largo della folla sta fra il QR e la striscia, con un po' d'aria; la fascia del gioco tiene il suo testo;
        // il codice non arriva addosso al QR
        const el = document.querySelector('.tv-folla-elenco'), aria = el ? Math.min(r(el).y - qr.b, yPie - r(el).b) / H * 100 : 9;
        const av = [...document.querySelectorAll('.voce-muta, .avviso-rete')].filter((e) => { const b = r(e); return b.h && b.b > qr.y && b.y < qr.b && b.r > qr.x && b.x < qr.r; }).length, avvisi = document.querySelectorAll('.voce-muta, .avviso-rete').length;
        const fa = document.querySelector('.tv-gioco-fascia'), stretta = !!fa && [...fa.querySelectorAll('h2, .dato')].some((e) => r(e).r > r(fa).r - 2);
        const eco = document.querySelector('.tv-codice'), vero = [eco.textContent, eco.style.getPropertyValue('--codice')], lettere = document.createRange();
        let vicino = 99, quale = '';
        for (const [c, em] of [[vero[0], parseFloat(vero[1])], ...codici]){ eco.textContent = c; if (vero[1]) eco.style.setProperty('--codice', `${em}em`); lettere.selectNodeContents(eco); const v = (qr.x - lettere.getBoundingClientRect().right) / W * 100; if (v < vicino){ vicino = v; quale = c; } }
        eco.textContent = vero[0]; if (vero[1]) eco.style.setProperty('--codice', vero[1]);
        const f = [...document.querySelectorAll('.tv-seduto .persona-nome')].map((e) => parseFloat(getComputedStyle(e).fontSize));
        const passo = document.querySelector('.tv-passo small, .tv-passo');
        return { qr, cod, ok: dentro(qr) && dentro(cod), fuori: [...new Set(fuori)], sopra: [...new Set(sopra)], suPie: [...new Set(suPie)], aria, stretta, vicino, quale, av, avvisi, tagliati, escono, nome: f.length ? Math.min(...f) / W * 1920 : 0, passo: passo ? parseFloat(getComputedStyle(passo).fontSize) / W * 1920 : 0, lato: qr.w / W };
      }, CODICI);
      const chi = `${nome} · ${n} persone · ${w}×${h}`;
      const k = `${w}`, y = Math.round(m.qr.y);
      const g = [];
      if (!m.ok) g.push(`QR o codice fuori (QR ${Math.round(m.qr.y)}-${Math.round(m.qr.b)} su ${h})`);
      if (m.fuori.length) g.push(`fuori dallo schermo: ${m.fuori.join(', ')}`);
      if (m.sopra.length) g.push(`copre il QR: ${m.sopra.join(', ')}`);
      if (m.suPie.length) g.push(`finisce sulla striscia in basso: ${m.suPie.join(', ')}`);
      if (m.escono) g.push(`${m.escono} nomi escono dalla riga`);
      if (m.lato < .2) g.push(`QR piccolo: ${Math.round(m.lato * 100)}% della larghezza`);
      if (m.aria < .9) g.push(`l'elenco tocca il QR o la striscia (${m.aria.toFixed(1)}% dell'altezza)`);
      if (m.av) g.push('un avviso copre il QR');
      if (muto && !m.avvisi) g.push('non c’è l’avviso «Premi OK per sentire la voce» da provare');
      if (m.stretta) g.push('il testo esce dalla fascia del gioco');
      if (m.vicino < 1.2) g.push(`il codice ${m.quale} tocca il QR (${m.vicino.toFixed(1)}% della larghezza)`);
      if (m.nome && m.nome < 27.5) g.push(`nomi a ${m.nome.toFixed(1)} px (a 1920)`);
      const foto = FOTO && FOTO_A.includes(n) ? join(FOTO, `${nome}-${String(n).padStart(2, '0')}-${w}.png`) : '';
      if (leggiQr && (foto || n === Math.max(...quanti))){ const letto = leggiQr(await tv.screenshot()); if (!letto.includes(code)) g.push(`il QR non si legge dalla schermata («${letto}»)`); }
      // nelle schermate da mostrare l'indirizzo è quello del sito, non quello di questo computer
      if (foto){ await tv.evaluate(() => { for (const b of document.querySelectorAll('.tv-passo b')) b.textContent = 'desco.games'; }); await tv.screenshot({ path: foto }); }
      uscita.push({ chi, y, tagliati: m.tagliati, nome: m.nome, lato: m.lato });
      if (g.length) guai.push(`${chi}: ${g.join(' · ')}`);
    }
  }
  for (const w of ws) w.close();
  await ctx.close();
  const l = uscita.at(-1);
  console.log(`· ${nome}: ${uscita.length} misure; con ${Math.max(...quanti)} persone nomi a ${l.nome.toFixed(0)} px (a 1920), QR ${Math.round(l.lato * 100)}% della larghezza, nomi accorciati ${l.tagliati}`);
}

const tutti = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const srv = await startDevServer({ port: 0, ...(process.env.DIST ? { dist: process.env.DIST } : {}) });
console.log(`TV: Chromium ${browser.version()}`);
const SCENARI = [
  { nome: 'tombola', gioco: 'tombola', quanti: tutti(1, 30) },
  { nome: 'quiz', gioco: 'quiz', quanti: [1, 8, 9, 16, 30] },
  { nome: 'senza-gioco', gioco: null, quanti: [1, 6, 12, 20, 30] },
  { nome: 'cucu', gioco: 'cucu', quanti: [1, 2, 3, 10, 20, 21, 30] },
  { nome: 'nomi-lunghi', gioco: 'mercante-in-rete', nomi: LUNGHI, quanti: [3, 8, 9, 16, 24, 30] },
  { nome: 'scollegati', gioco: 'tombola', quanti: [7, 30], via: 6 },
  { nome: 'avviso-voce', gioco: 'tombola', quanti: [1, 5, 6, 16, 30], muto: true },
  { nome: 'briscola', gioco: 'briscola', quanti: [1, 2, 4, 5] },
  { nome: 'calmo', gioco: 'nomi-cose-citta', extra: [{ t: 'ritmo', ritmo: 'calmo' }], quanti: [1, 4, 5, 6, 20] },
  { nome: 'coppie-calmo', gioco: 'burraco', extra: [{ t: 'ritmo', ritmo: 'calmo' }], quanti: [2, 4] },
];
const solo = process.argv.slice(2);
try { await Promise.all(SCENARI.filter((s) => !solo.length || solo.includes(s.nome)).map((s) => scenario(srv, s))); }
finally { await browser.close(); await srv.close?.(); }
if (guai.length){ console.log(`${guai.length} problemi:`); for (const g of guai) console.log(`  - ${g}`); }
else console.log('tutto dentro lo schermo');
process.exit(guai.length && !process.env.SOLO_MISURE ? 1 : 0);
