// Registra una partita vera dall'inizio, TV e 4 telefoni, per il montaggio degli annunci: ogni schermo è filmato con
// lo screencast di Chromium (fotogrammi JPEG con l'ora esatta, nitidi come le schermate), la distribuzione vera delle
// carte (mani, tavola, mazzo, mazziere) finisce in meta.json, e le mosse di Marta si fanno con il dito sul suo telefono
// (la carta trascinata sul punto d'arrivo, come una persona); quelle degli altri le sceglie il computer di Desco.
// Uso: node cattura7.mjs <cartella> [gioco]   (MOSSE=12 PASSO=1800 LIVELLO=bravo FILMA=tv,tel0)
// Poi: python3 fotogrammi.py <cartella>/<schermo> per fare il video a 30 fotogrammi al secondo.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const REPO = new URL('../../../', import.meta.url).pathname; // la radice del repository
// SEME=<numero>: stesse carte e stesse mosse a ogni giro, così si filma uno schermo per volta (più fotogrammi al secondo)
if (process.env.SEME){
  let x = Number(process.env.SEME) >>> 0 || 1; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
  globalThis.crypto.getRandomValues = (b) => { const u = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < u.length; i++) u[i] = r() & 255; return b; };
  Math.random = () => r() / 4294967296;
}
const { startDevServer } = await import(REPO + 'services/signal/src/dev-server.js');
const { GAMES } = await import(REPO + 'games/index.js');
const { createMatch } = await import(REPO + 'packages/engine/src/match.js');
const require = createRequire(REPO + 'x.js'); const pw = require('playwright');
const [OUT, GIOCO = 'scopa'] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const FILMA = (process.env.FILMA || 'tv,tel0').split(',');   // gli schermi da filmare: meno sono, più fotogrammi al secondo
const LIVELLO = process.env.LIVELLO || 'bravo', MOSSE = Number(process.env.MOSSE) || 12, PASSO = Number(process.env.PASSO) || 1800;
const srv = await startDevServer({ port: 0 }); const base = srv.url;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
// lo screencast dà i fotogrammi in pixel CSS: con la densità forzata all'avvio arrivano in pixel veri (telefono 1200×2580,
// TV 1920×1080). Per questo telefoni e TV stanno in due browser diversi, con la finestra della misura giusta.
const brTel = await pw.chromium.launch({ env, args: ['--force-device-scale-factor=' + (process.env.SCALA_TEL || '3'), '--window-size=400,860'] });
const brTv = await pw.chromium.launch({ env, args: ['--force-device-scale-factor=1.2', '--window-size=1600,900'] });
const att = (p, ms) => p.waitForTimeout(ms);
const T0 = Date.now(); const ora = () => (Date.now() - T0) / 1000;
const meta = { gioco: GIOCO, eventi: [], schermi: {} };
const evento = (cosa, dati = {}) => { meta.eventi.push({ t: ora(), cosa, ...dati }); console.log(ora().toFixed(1), cosa, JSON.stringify(dati)); };

async function filma(p, nome){
  const dir = join(OUT, nome); mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p); const quadri = []; let n = 0;
  cdp.on('Page.screencastFrame', async (f) => {
    const file = `${String(n++).padStart(6, '0')}.jpg`;
    writeFileSync(join(dir, file), Buffer.from(f.data, 'base64'));
    quadri.push({ file, t: f.metadata.timestamp * 1000 - T0 });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
  meta.schermi[nome] = quadri;
}
let nPag = 0;
async function pagina(tel, nome){
  const ctx = await (tel ? brTel : brTv).newContext({ locale: 'it-IT', reducedMotion: 'no-preference', viewport: null,
    ...(tel ? { hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent } : {}) });
  // con SEME anche i numeri dei telefoni (entrano nel mazzo sigillato) sono sempre gli stessi
  if (process.env.SEME) await ctx.addInitScript((k) => { let x = k >>> 0 || 7; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
    crypto.getRandomValues = (b) => { const u = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < u.length; i++) u[i] = r() & 255; return b; }; Math.random = () => r() / 4294967296; }, Number(process.env.SEME) * 31 + (tel ? 1 + nPag : 0));
  nPag++;
  await ctx.addInitScript(() => { try { localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch {} });
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.tv-passo small, .invita-codice span { visibility: hidden !important }'; document.head.appendChild(s); }));
  await ctx.addInitScript(() => { const W = window.WebSocket; window.WebSocket = class extends W { constructor(...a){ super(...a); if (/\/api\/tavoli\//.test(String(a[0]))) window.__tavolo = this; } }; });
  const p = await ctx.newPage(); if (FILMA.includes(nome)) await filma(p, nome); return p;
}
const tv = await pagina(false, 'tv');
await tv.goto(base + '/'); await att(tv, 2000);
await tv.click('[data-act="schermo-tavolo"]'); await tv.waitForSelector('.tv-salotto'); await att(tv, 1500);
const code = new URL(tv.url()).hash.match(/tv\/([A-Z]{5})/)[1];
const nomi = (process.env.NOMI || 'Marta,Luca,Nonno').split(','), tel = []; const DITO = process.env.DITO || 'Nonno';
for (const [i, n] of nomi.entries()){
  const p = await pagina(true, `tel${i}`); tel.push(p);
  evento('entra', { nome: n });
  await p.goto(`${base}/#/t/${code}`); await att(p, 1500);
  await p.fill('input[name="name"]', n); await att(p, 300);
  await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); await att(p, 800);
  if (i === 0){
    await p.click('[data-act="cambia-gioco"]'); await att(p, 1500); evento('giochi');
    await p.locator(`[data-id="${GIOCO}"], [data-apri="${GIOCO}"]`).first().click(); await att(p, 1500); evento('scelto', { gioco: GIOCO });
  } else { const pr = p.locator('[data-act="pronto"]'); if (await pr.count()) await pr.first().click(); }
}
await att(tv, 2500);
evento('via');
await tel[0].click('[data-act="via"]:not([disabled])');
await tv.waitForSelector('.tv-tavolo', { timeout: 15000 }); evento('tavolo');

const T = () => srv.tables.get(code).table;
const { rules, bot } = GAMES[GIOCO];
const nomeDi = (seat) => { const id = T().seats[seat]; return T().members.find((m) => m.id === id)?.name; };
const telDi = (seat) => tel[nomi.indexOf(nomeDi(seat))];
{ // la distribuzione vera, come l'ha fatta il motore
  const st = T().match.state ?? T().match;
  meta.posti = T().seats.map((_, s) => nomeDi(s));
  meta.distribuzione = JSON.parse(JSON.stringify({ dealer: st.dealer, hands: st.hands, table: st.table, stock: st.stock?.length, turn: st.turn }));
  evento('distribuzione', meta.distribuzione);
}

{ // CERCA: dallo stato dopo il via, chi fa il primo ambo e con quale estrazione
  const st = T().match.state ?? T().match;
  const drawn = new Set(); let win = null;
  for (let k = 0; k < st.bag.length && !win; k++){
    drawn.add(st.bag[k]);
    st.cards.forEach((cs, seat) => (cs || []).forEach((c, ci) => c.forEach((row, ri) => {
      const h = row.filter((x) => x && drawn.has(x)).length;
      if (!win && h >= 2) win = { seat, nome: nomeDi(seat), k: k + 1, numero: st.bag[k], cartella: ci, riga: ri, row };
    })));
  }
  console.log('RISULTATO', JSON.stringify({ seme: process.env.SEME, posti: T().seats.map((_, s) => nomeDi(s)), banco: st.banco, win, primi: st.bag.slice(0, 14) }));
}
for (const p of [tv, ...tel]) await p.context().close();
await brTel.close(); await brTv.close(); await srv.close?.(); process.exit(0);
