// Le schermate vere dei caroselli di base (B1-B3): Marco apre un tavolo di Briscola, invita tre persone, collega la TV e si
// gioca. Ogni telefono mostra la SUA schermata dello stesso momento. Il giorno è il 14 gennaio: i Classici stanno in cima
// come per il resto dell'anno. Il QR porta a https://desco.games/, così chi lo inquadra non arriva a un tavolo chiuso.
//   npm run build && node tools/campagna/nativo/copioni/base.mjs <cartella>
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../../../services/signal/src/dev-server.js';
import { createMatch } from '../../../../packages/engine/src/match.js';
import { GAMES } from '../../../../games/index.js';
import { qrSvg } from '../../../../apps/hub/src/salotto.js';
const pw = createRequire(import.meta.url)('playwright'), OUT = process.argv[2].replace(/\/?$/, '/'); mkdirSync(OUT, { recursive: true });
const GIOCO = 'briscola', GIORNO = '2027-01-14T21:10:00+01:00', SITO = 'http://desco.games';
const GENTE = [['Marco', 'orso', 3], ['Nonna', 'gufo', 6], ['Giulia', 'volpe', 1], ['Leo', 'coniglio', 4]];
const srv = await startDevServer({ port: 0 }), porta = new URL(srv.url).port;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const b = await pw.chromium.launch({ env, args: [`--host-resolver-rules=MAP desco.games:80 127.0.0.1:${porta}`, `--unsafely-treat-insecure-origin-as-secure=${SITO}`] });
async function pagina(tel, chi = [], dentro = false){
  const c = await b.newContext(tel ? { ...pw.devices['Pixel 7'], viewport: { width: 400, height: 860 }, screen: { width: 400, height: 860 }, deviceScaleFactor: 2, locale: 'it-IT', serviceWorkers: 'block' }
    : { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5, locale: 'it-IT', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 8.0) AppleWebKit/537.36 (KHTML, like Gecko) 108.0.5359.1/8.0 TV Safari/537.36' });
  await c.addInitScript(([animale, colore]) => { try { localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', quando: Date.now(), il: new Date().toISOString() })); localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); if (animale){ localStorage.setItem('desco.animale', animale); localStorage.setItem('desco.colore', colore); } } catch {} }, [chi[1], String(chi[2] ?? '')]);
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message));
  const json = (r, status, body) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  await p.route(/\/api\/stato/, (r) => json(r, 200, { account: 'accesi', tavoli: 'account', accessi: ['password'], turnstile: null, password: { min: 8, max: 128 } }));
  await p.route(/\/api\/io$/, (r) => (dentro ? json(r, 200, { id: 'u1', email: 'marco@esempio.it', emailVerified: true, nome: 'Marco', profilo: { nome: 'Marco' } }) : json(r, 401, {})));
  return p;
}
const QR = qrSvg('https://desco.games/');
const scatta = async (p, nome, attesa = 900) => { await p.waitForTimeout(attesa);
  await p.evaluate((svg) => document.querySelectorAll('.tv-qr svg, .invita-qr svg').forEach((s) => { s.outerHTML = svg; }), QR); await p.screenshot({ path: `${OUT}${nome}.png` }); console.log(nome); };
const entra = async (p, nome) => { await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); };

const marco = await pagina(true, GENTE[0], true);
await marco.clock.setFixedTime(new Date(GIORNO)); await marco.goto(`${SITO}/`); await scatta(marco, 'tel-casa', 1500);
await marco.goto(`${SITO}/#/gioca`); await marco.waitForSelector('.catalogo'); await scatta(marco, 'tel-giochi');
await marco.clock.resume?.();
await marco.click(`[data-apri="${GIOCO}"]`); await marco.waitForSelector('#foglio-modi'); await scatta(marco, 'tel-modi');
await marco.click('#foglio-modi [data-modo="amici"]'); await marco.waitForSelector('[data-form="nome"]'); await entra(marco, 'Marco');
const code = new URL(marco.url()).hash.slice(-5);
await marco.locator('[data-act="invita"]:visible').first().click(); await marco.waitForSelector('#foglio-invita'); await scatta(marco, 'tel-invita'); await marco.keyboard.press('Escape');
const nuda = await pagina(false); await nuda.route('**/api/schermi', (r) => r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ codice: 'KZTV', scadeTra: 600 }) }));
await nuda.routeWebSocket(/\/api\/schermi\/KZTV\/ws/, (ws) => ws.send(JSON.stringify({ t: 'attesa', codice: 'KZTV', scadeTra: 590_000 }))); await nuda.goto(`${SITO}/tv`); await scatta(nuda, 'tv-collega', 1800);
const tv = await pagina(false); await tv.goto(`${SITO}/#/tv/${code}`); await tv.waitForSelector('.tv-salotto');
const altri = [];
for (const g of GENTE.slice(1)){ const p = await pagina(true, g); await p.goto(`${SITO}/#/t/${code}`); await p.waitForSelector('[data-form="nome"]'); await p.fill('input[name="name"]', g[0]); if (g[0] === 'Giulia') await scatta(p, 'tel-nome'); await entra(p, g[0]); altri.push(p); if (altri.length === 2) await scatta(tv, 'tv-qr', 1500); }
await scatta(tv, 'tv-pronti', 1500); await scatta(marco, 'tel-via');
const tel = [marco, ...altri];
await marco.click('[data-act="via"]:not([disabled])'); await marco.waitForSelector('.tel'); await marco.waitForTimeout(8500);
// una mano vera, giocata dal computer con le regole vere finché tocca a Marco con tre carte in tavola
const T = srv.tables.get(code).table, posto = (n) => T.seats.findIndex((id) => T.members.find((m) => m.id === id)?.name === n), io = posto('Marco');
const gioca = GAMES[GIOCO].bot.chooseMove || GAMES[GIOCO].bot; let trovata = 0;
for (let k = 0; k < 4000 && !trovata; k++){
  const m = createMatch(GAMES[GIOCO].rules, { seats: 4, options: T.options }); let s = m.state(), n = 0;
  while (n++ < 40 && s.phase === 'play' && s.stock.length > 12){ s = m.state();
    if (s.turn === io && s.trick.length === 3 && s.won.every((w) => w.length >= 4) && s.stock.length > 14 && s.hands[io].length === 3){ const fig = s.hands[io].map((c) => +c.slice(1)); if (fig.some((v) => v === 1 || v === 3) && fig.some((v) => v >= 8) && s.trick.some((c) => +String(c.card || c).slice(1) >= 8)){ trovata = 1; break; } }
    const l = m.legal(s.turn); if (!l.length) break; m.act(s.turn, gioca(m.view(s.turn), l)); s = m.state(); }
  if (trovata){ T.match = m.snapshot(); console.log(JSON.stringify(m.state()).slice(0, 700)); } }
if (!trovata) throw new Error('nessuna mano');
for (const p of [tv, ...tel]) await p.reload(); await marco.waitForSelector('.tel'); await marco.waitForTimeout(2500); await tv.keyboard.press('Enter'); await marco.waitForTimeout(6000);
await Promise.all([scatta(tv, 'tv-tavolo'), ...tel.map((p, i) => scatta(p, `tel-${GENTE[i][0].toLowerCase()}`))]);
await b.close(); await srv.close?.(); process.exit(0);
