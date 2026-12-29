// Le schermate vere con cui Desco si racconta (Inizio e «Come funziona»; richiesta di Sergio del 22/12/2026): una famiglia
// di quattro persone apre un tavolo di Cucù, collega la TV, entra con il QR, gioca e finisce. Ogni telefono mostra la SUA
// schermata dello stesso momento. Niente è disegnato o ritoccato, con una sola eccezione voluta: il QR delle schermate
// porta a https://desco.games/, così chi lo inquadra per curiosità non arriva a un tavolo chiuso.
//   uso: npm run build && node tools/e2e/foto-racconto.mjs [cartella dei png]     (serve ImageMagick: convert)
// Escono apps/public/racconto/*.webp: si guardano una per una prima di pubblicarle.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { createMatch } from '../../packages/engine/src/match.js';
import { GAMES } from '../../games/index.js';
import { qrSvg } from '../../apps/hub/src/salotto.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const PNG = (process.argv[2] || new URL('./out/racconto', import.meta.url).pathname).replace(/\/?$/, '/');
// LINGUA=en: la stessa serata nelle pagine /en/ (apps/public/en/racconto/), con i nomi di una famiglia inglese
const EN = process.env.LINGUA === 'en', LOCALE = EN ? 'en-GB' : 'it-IT', CASA = EN ? '/en/' : '/';
const DOVE = new URL(`../../apps/public${CASA}racconto/`, import.meta.url).pathname;
mkdirSync(PNG, { recursive: true }); mkdirSync(DOVE, { recursive: true });
const GIOCO = process.env.GIOCO || 'cucu', GIORNO = '2026-12-24T21:10:00+01:00';
const GENTE = EN ? [['Mark', 'orso', 3], ['Grandma', 'gufo', 6], ['Julia', 'volpe', 1], ['Leo', 'coniglio', 4]] : [['Marco', 'orso', 3], ['Nonna', 'gufo', 6], ['Giulia', 'volpe', 1], ['Leo', 'coniglio', 4]];

const srv = await startDevServer({ port: 0 }), porta = new URL(srv.url).port, SITO = 'http://desco.games';
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
// le pagine si aprono con l'indirizzo vero, così «Sulla TV apri desco.games/tv» si legge come sul sito
const b = await pw.chromium.launch({ env, args: [`--host-resolver-rules=MAP desco.games:80 127.0.0.1:${porta}`, `--unsafely-treat-insecure-origin-as-secure=${SITO}`] });
const errori = [];
async function pagina(tel, chi = []){
  const c = await b.newContext(tel ? { ...pw.devices['Pixel 7'], viewport: { width: 390, height: 793 }, deviceScaleFactor: 2, locale: LOCALE, serviceWorkers: 'block' }
    : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, locale: LOCALE, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 8.0) AppleWebKit/537.36 (KHTML, like Gecko) 108.0.5359.1/8.0 TV Safari/537.36' });
  await c.addInitScript(([animale, colore]) => { try { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', quando: Date.now() })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); if (animale){ localStorage.setItem('desco.animale', animale); localStorage.setItem('desco.colore', String(colore)); } } catch { /* about:blank */ } }, [chi[1], chi[2]]);
  const p = await c.newPage(); p.on('pageerror', (e) => errori.push(e.message)); return p;
}
// gli account accesi come sul sito vero (qui il server di sviluppo li ha spenti): Marco è entrato, gli altri sono ospiti
const json = (r, status, body) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
const conAccount = async (p, dentro) => {
  await p.route(/\/api\/stato/, (r) => json(r, 200, { account: 'accesi', tavoli: 'account', accessi: ['password'], turnstile: null, password: { min: 8, max: 128 } }));
  await p.route(/\/api\/io$/, (r) => (dentro ? json(r, 200, { id: 'u1', email: 'marco@esempio.it', emailVerified: true, nome: GENTE[0][0], profilo: { nome: GENTE[0][0] } }) : json(r, 401, {})));
};
const QR = qrSvg(`https://desco.games${CASA}`);
const scatta = async (p, nome, attesa = 700) => {
  await p.waitForTimeout(attesa);
  await p.evaluate((svg) => document.querySelectorAll('.tv-qr svg, .invita-qr svg').forEach((s) => { s.outerHTML = svg; }), QR);
  await p.screenshot({ path: `${PNG}${nome}.png` });
  const tv = nome.startsWith('tv');
  execFileSync('convert', [`${PNG}${nome}.png`, '-resize', tv ? '800x450!' : '300x610^', ...(tv ? [] : ['-gravity', 'north', '-extent', '300x610']), '-quality', '80', '-define', 'webp:method=6', `${DOVE}${nome}.webp`]);
};
const entra = async (p, nome) => { await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); };

const marco = await pagina(true, GENTE[0]); await conAccount(marco, true);
await marco.clock.setFixedTime(new Date(GIORNO)); await marco.goto(`${SITO}${CASA}#/gioca`); await marco.waitForSelector('.catalogo'); await scatta(marco, 'tel-giochi');
await marco.clock.resume?.();
await marco.click(`[data-apri="${GIOCO}"]`);
await marco.click('#foglio-modi [data-modo="amici"]'); await marco.waitForSelector('[data-form="nome"]'); await scatta(marco, 'tel-nome');
await entra(marco, GENTE[0][0]);
const code = new URL(marco.url()).hash.slice(-5);
const tvNuda = await pagina(false); await conAccount(tvNuda, false);
await tvNuda.route('**/api/schermi', (r) => json(r, 201, { codice: 'KZTV', scadeTra: 600 })); await tvNuda.routeWebSocket(/\/api\/schermi\/KZTV\/ws/, (ws) => ws.send(JSON.stringify({ t: 'attesa', codice: 'KZTV', scadeTra: 590_000 }))); await tvNuda.goto(`${SITO}${CASA}tv`); await scatta(tvNuda, 'tv-collega', 1800);
await scatta(marco, 'tel-tavolo');
await marco.click('[data-act="dove"][data-val="tv"]'); await marco.waitForSelector('#foglio-collega'); await scatta(marco, 'tel-collega-tv');
await marco.keyboard.press('Escape');
const tv = await pagina(false); await tv.goto(`${SITO}${CASA}#/tv/${code}`); await tv.waitForSelector('.tv-salotto'); await scatta(tv, 'tv-entra', 1200);
const altri = [];
for (const g of GENTE.slice(1)){ const p = await pagina(true, g); await p.goto(`${SITO}${CASA}#/t/${code}`); await p.waitForSelector('[data-form="nome"]'); await entra(p, g[0]); altri.push(p); if (altri.length === 2) await scatta(tv, 'tv-qr', 1200); }
const tel = [marco, ...altri];
await marco.click('[data-act="via"]:not([disabled])'); await marco.waitForSelector('.tel'); 
await marco.waitForTimeout(8500);
// la mano: si mescola con le regole vere finché Marco ha una carta bassa e nessuno ha un re o un cavallo (scoperti)
const T = srv.tables.get(code).table, posto = (nome) => T.seats.findIndex((id) => T.members.find((m) => m.id === id)?.name === nome), valore = (c) => Number(String(c).slice(1));
for (let k = 0; k < 5000; k++){
  const m = createMatch(GAMES[GIOCO].rules, { seats: 4, options: T.options }), st = m.state(), mani = st.hands || st.cards || st.carte;
  if (!k) console.log(JSON.stringify(st).slice(0, 500));
  const v = GENTE.map((g) => valore([].concat(mani[posto(g[0])])[0]));
  if (v[0] <= 3 && v[0] > 1 && v.slice(1).every((x) => x < 9 && x > 3) && st.turn === posto(GENTE[0][0])){ T.match = m.snapshot(); break; }
}
await marco.reload(); for (const p of [tv, ...altri]) await p.reload();
await marco.waitForSelector('.tel'); await tv.waitForSelector('.voce-muta', { timeout: 4000 }).then(() => tv.mouse.click(640, 20), () => {}); await marco.waitForTimeout(3000); // il tocco sulla TV: senza, la foto mostra «Premi OK per sentire la voce»
// tutti insieme, nello stesso momento: tocca a Marco, e ognuno vede solo la sua carta
await Promise.all([scatta(tv, 'tv-tavolo'), ...tel.map((p, i) => scatta(p, `tel-${['marco', 'nonna', 'giulia', 'leo'][i]}`))]);
// si gioca davvero fino alla fine: chi è di turno tiene o scambia
let n = 0; const fine = Date.now() + 240_000;
while (Date.now() < fine && !(await marco.locator('[data-act="ancora"]').count())){
  for (const p of tel){ const x = p.locator('.tel [data-act="tengo"]:visible, .tel [data-act="scambio"]:visible, .tel [data-act="mazzo"]:visible, .tel [data-act="avanti"]:visible'); const quanti = await x.count(); if (quanti) await x.nth((n += 1) % quanti).click({ timeout: 700 }).catch(() => {}); }
  await marco.waitForTimeout(500);
}
await scatta(tv, 'tv-fine', 3500); await scatta(marco, 'tel-fine');
console.log('mosse', n, 'errori:', errori);
await b.close(); await srv.close?.(); process.exit(0);
