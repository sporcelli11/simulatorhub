// Cattura schermate vere di un gioco a 4 (TV e 4 telefoni) con le mosse scelte dal computer di Desco al posto delle
// persone: lo script legge la partita dal tavolo in memoria (server di sviluppo nello stesso processo), sceglie la
// mossa con il bot del gioco e la manda dal telefono di quel posto, come farebbe un tocco. Si ferma quando succede il
// momento cercato e fotografa TV e telefoni prima, durante e dopo.
// Uso: node cattura6.mjs <cartella> <gioco> [momento]
//   burraco: momento = il primo burraco calato (un gioco di almeno 7 carte); scopa: la presa del settebello.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
const REPO = '/home/user/simulatorhub/';
const { startDevServer } = await import(REPO + 'services/signal/src/dev-server.js');
const { GAMES } = await import(REPO + 'games/index.js');
const { createMatch } = await import(REPO + 'packages/engine/src/match.js');
const require = createRequire(REPO + 'x.js'); const pw = require('playwright');
const [OUT, GIOCO = 'burraco'] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const LIVELLO = process.env.LIVELLO || 'bravo', MAX = Number(process.env.MAX) || 600, PASSO = Number(process.env.PASSO) || 700;
const srv = await startDevServer({ port: 0 }); const base = srv.url;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const browser = await pw.chromium.launch({ env });
const att = (p, ms) => p.waitForTimeout(ms);
const meta = { gioco: GIOCO, scatti: [] };
let T0 = 0;   // quando parte la registrazione della TV (VIDEO=1): i tempi in meta sono da qui
async function pagina(tel){
  const ctx = await browser.newContext({ locale: 'it-IT', reducedMotion: 'no-preference',
    ...(tel ? { viewport: { width: 400, height: 860 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent }
      : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2, ...(process.env.VIDEO ? { recordVideo: { dir: join(OUT, 'video'), size: { width: 1600, height: 900 } } } : {}) }) });
  if (!tel) T0 = Date.now();
  await ctx.addInitScript(() => { try { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', giorno: '2026-12-20' })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch {} });
  await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.tv-passo small, .invita-codice span { visibility: hidden !important }'; document.head.appendChild(s); }));
  // il collegamento del tavolo, per mandare la mossa come la manderebbe un tocco
  await ctx.addInitScript(() => { const W = window.WebSocket; window.WebSocket = class extends W { constructor(...a){ super(...a); if (/\/api\/tavoli\//.test(String(a[0]))) window.__tavolo = this; } }; });
  return ctx.newPage();
}
async function scatta(p, nome){ await p.screenshot({ path: join(OUT, nome + '.png') }); meta.scatti.push(nome); }
async function tutti(nome){ await scatta(tv, `tv-${nome}`); for (const [i, p] of tel.entries()) await scatta(p, `tel${i}-${nome}`); }
const tv = await pagina(false);
await tv.goto(base + '/'); await att(tv, 2000);
await tv.click('[data-act="schermo-tavolo"]'); await tv.waitForSelector('.tv-salotto'); await att(tv, 1500);
const code = new URL(tv.url()).hash.match(/tv\/([A-Z]{5})/)[1];
const nomi = ['Marta', 'Luca', 'Giulia', 'Paolo'], tel = [];
for (const [i, n] of nomi.entries()){
  const p = await pagina(true); tel.push(p);
  await p.goto(`${base}/#/t/${code}`); await att(p, 1500);
  await p.fill('input[name="name"]', n); await att(p, 300);
  await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); await att(p, 800);
  if (i === 0){
    await p.click('[data-act="cambia-gioco"]'); await att(p, 1200); await scatta(p, 'g-giochi');
    await p.locator(`[data-id="${GIOCO}"], [data-apri="${GIOCO}"]`).first().click(); await att(p, 1200);
  } else { const pr = p.locator('[data-act="pronto"]'); if (await pr.count()) await pr.first().click(); }
}
await att(tv, 1500); await scatta(tv, 'tv-pronti'); await scatta(tel[0], 'g-via');
await tel[0].click('[data-act="via"]:not([disabled])');
await tv.waitForSelector('.tv-tavolo', { timeout: 15000 }); await att(tv, 4000);
await tutti('0');

const T = () => srv.tables.get(code).table;
const { rules, bot } = GAMES[GIOCO];
const telDi = (seat) => { const id = T().seats[seat]; const nome = T().members.find((m) => m.id === id)?.name; return tel[nomi.indexOf(nome)]; };
// CHI: il nome di chi deve fare il momento (per il burraco anche TIPO: pulito, sporco…); se è un altro, la partita va avanti
const CHI = process.env.CHI || '', TIPO = process.env.TIPO || '';
const burraci = (v, tipo) => (v.melds || []).filter((m) => m.burraco && (!tipo || m.burraco === tipo)).length;
let mosse = 0, trovato = false, prima = null;
while (mosse < MAX && !trovato){
  const t = T(); if (t.phase !== 'partita' || !t.match){ await att(tv, 800); if (T().phase !== 'partita') break; continue; }
  const m = createMatch(rules, { saved: t.match });
  let fatta = false;
  for (let s = 0; s < t.seats.length && !fatta; s++){
    const legal = m.legal(s); if (!legal.length) continue;
    let a = null; try { a = bot(m.view(s), legal, { level: LIVELLO }); } catch {}
    if (!legal.some((x) => JSON.stringify(x) === JSON.stringify(a))) a = legal[0];
    // il momento cercato: si fotografa prima della mossa che lo fa accadere
    const dopo = createMatch(rules, { saved: JSON.parse(JSON.stringify(t.match)) });
    try { dopo.act(s, a); } catch {}
    const v0 = m.view(null), v1 = dopo.view(null);
    const nome = nomi[tel.indexOf(telDi(s))];
    const evento = CHI && nome !== CHI ? false : GIOCO === 'burraco' ? burraci(v1, TIPO) > burraci(v0, TIPO)
      : GIOCO === 'scopa' ? a.type === 'gioca' && (a.take || []).length > 0 && (a.card === 'D7' || a.take.includes('D7'))
      : false;
    if (evento){ await att(tv, 1200); await tutti('prima'); meta.mossaA = (Date.now() - T0) / 1000; meta.prima = { seat: s, action: a, nome: nomi[tel.indexOf(telDi(s))] }; }
    await telDi(s).evaluate((msg) => window.__tavolo.send(JSON.stringify(msg)), { t: 'mossa', action: a });
    mosse++; fatta = true;
    if (evento){
      trovato = true;
      // raffica sulla TV (uno scatto ogni 100 ms per 3,5 s), poi TV e telefoni a scena finita
      meta.mossaFatta = (Date.now() - T0) / 1000;
      await att(tv, 3500);
      await tutti('evento-b'); await att(tv, 2500); await tutti('evento-e');
    }
  }
  if (!fatta){ await att(tv, 600); continue; }
  await att(tv, PASSO);
  if (mosse % 40 === 0) console.log('mosse', mosse);
}
meta.mosse = mosse; meta.trovato = trovato;
{ const t = T(); console.log('fase', t.phase, t.match ? JSON.stringify(createMatch(rules, { saved: t.match }).status()) : 'senza partita'); }
console.log(JSON.stringify({ mosse, trovato, prima: meta.prima }));
const vid = tv.video(); await tv.context().close(); if (vid) meta.video = await vid.path();
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
await browser.close(); await srv.close?.(); process.exit(0);
