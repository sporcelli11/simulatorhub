// Prova nel browser della voce narrante e del ritmo dei numeri (docs/gaming-hub/narratore.md): server di sviluppo vero, la TV
// e due telefoni in Chromium. Le battute devono essere montate (tools/voce/monta.mjs) e la pagina costruita (npm run build).
//   1. il capotavola sceglie i secondi e la voce dal salotto; «Ascolta» fa parlare la TV;
//   2. Tombola a 3 secondi: ogni battuta parte quando il suo numero è sullo schermo, nessuna si sovrappone, nessuna salta;
//   3. pausa e ripresa dal telefono; secondi e volumi cambiati durante la partita; un tavolo nuovo li ritrova;
//   4. la voce spenta tace; una TV che non lascia partire l'audio lo dice e parte al primo tasto;
//   5. Scopa: la targa si vede e si sente insieme.
// Che cosa si è sentito davvero lo dice window.__voce (voce-tavolo.js, traccia). OUT=cartella: dove vanno le schermate.
// SOLO=1, 4 o 5: una parte sola.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { DURATE, STILE_REGISTRATO } from '../../games/voce-durate.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = process.env.OUT ? `${process.env.OUT.replace(/\/$/, '')}/` : new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
if (!STILE_REGISTRATO){ console.error('Nessuna voce montata: node tools/voce/monta.mjs <cartella> prova-0, poi npm run build.'); process.exit(1); }
const parte = (n) => !process.env.SOLO || process.env.SOLO === String(n);
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw, { args: ['--autoplay-policy=no-user-gesture-required'] });
const fails = [], errori = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (nome, si, det = '') => { if (!si) fails.push(nome); console.log(`${si ? '✓' : '✗'} ${nome}${det ? ` (${det})` : ''}`); };
const finche = async (f, ms = 8000) => { const t0 = Date.now(); for (;;){ const x = await f(); if (x) return x; if (Date.now() - t0 > ms) return null; await sleep(40); } };

async function apri(rotta, { tv = false, nome = '', memoria = null, severa = false } = {}){
  const ctx = await browser.newContext(tv ? { viewport: { width: 1920, height: 1080 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(([n, m]) => {
    window.__voce = { righe: [], push(x){ this.righe.push({ ...x, visto: document.querySelector('.tb-numero')?.textContent.trim() ?? null, targa: document.querySelector('.scena-titolo')?.textContent ?? null }); } };
    if (n){ localStorage.setItem('desco.nome', n); localStorage.setItem('desco.chiave', `prova-voce-${n}`.padEnd(28, 'x')); }
    for (const [k, v] of Object.entries(m || {})) localStorage.setItem(k, v);
  }, [nome, memoria]);
  // il Chromium delle prove lascia sempre partire l'audio: qui si rifà il browser vero, fermo fino al primo tasto
  if (severa) await ctx.addInitScript(() => {
    let sveglio = false; const d = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state').get, r = AudioContext.prototype.resume;
    for (const e of ['keydown', 'pointerdown']) window.addEventListener(e, () => { sveglio = true; }, true);
    Object.defineProperty(BaseAudioContext.prototype, 'state', { get(){ return sveglio ? d.call(this) : 'suspended'; } });
    AudioContext.prototype.resume = function(){ return sveglio ? r.call(this) : new Promise(() => {}); };
  });
  const p = await ctx.newPage(); p.ctx = ctx;
  p.on('pageerror', (e) => errori.push(e.message));
  await p.goto(`${srv.url}/${rotta}`);
  return p;
}
const voce = (p) => p.evaluate(() => window.__voce.righe);
const nuovoCodice = async () => (await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json()).code;
async function tavolo(game, { memoria = null, tvSevera = false } = {}){
  const code = await nuovoCodice();
  const anna = await apri(`#/t/${code}`, { nome: 'Anna', memoria });
  if (!await finche(() => anna.locator('.salotto-tavolo').count(), 9000)) await anna.locator('form button[type="submit"], .bt.rosso').first().click();
  await anna.waitForSelector('.salotto-tavolo');
  const bruno = await apri(`#/t/${code}`, { nome: 'Bruno' });
  if (!await finche(() => bruno.locator('.salotto-tavolo').count(), 9000)) await bruno.locator('form button[type="submit"], .bt.rosso').first().click();
  await bruno.waitForSelector('.salotto-tavolo');
  const tv = await apri(`#/tv/${code}`, { tv: true, severa: tvSevera });
  await tv.waitForSelector('.tv');
  await anna.locator('[data-act="cambia-gioco"]').first().click();
  await anna.locator(`#foglio-giochi [data-id="${game}"]`).first().click();
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  if (await anna.locator('#foglio-giochi[open]').count()) await anna.keyboard.press('Escape');
  await sleep(500);
  return { code, anna, bruno, tv, chiudi: () => Promise.all([anna, bruno, tv].map((p) => p.ctx.close())) };
}
const sovrapposte = (righe) => righe.slice(1).filter((r, i) => r.t < righe[i].t + righe[i].ms - 60);

// ---------- 1-3 ----------
if (parte(1)){
  const T = await tavolo('tombola'), { anna, bruno, tv } = T;
  await anna.screenshot({ path: `${OUT}voce-salotto.png` });
  check('salotto: «Un numero ogni 8 secondi» e «Voce accesa»', /Un numero ogni\s*8 secondi/.test(await anna.locator('.voci-regole').innerText()));
  await anna.locator('[data-k="sr-passo"]').click();
  check('un tocco passa a 10 secondi, e lo vede anche Bruno', !!await finche(async () => /10 secondi/.test(await bruno.locator('[data-k="sr-passo"]').innerText())));
  await anna.locator('[data-k="sr-voce"]').click();
  await anna.waitForSelector('#foglio-voce[open]'); await sleep(400);
  await anna.screenshot({ path: `${OUT}voce-foglio.png` });
  await anna.locator('[data-act="prova-voce"]').click();
  check('«Ascolta» fa parlare la TV, non il telefono', !!await finche(async () => (await voce(tv)).some((x) => x.id === 'n-68')) && !(await voce(anna)).length);
  await anna.locator('#foglio-voce [data-act="voce-passo"][data-val="3"]').first().click();
  await finche(() => anna.locator('#foglio-voce [aria-checked="true"][data-act="voce-passo"][data-val="3"]').count());
  await anna.locator('#foglio-voce .foglio-chiudi button').click();
  await tv.evaluate(() => { window.__voce.righe.length = 0; });
  await anna.locator('[data-act="via"]').click();
  await tv.waitForSelector('.tb-numero', { timeout: 15000 });
  await finche(async () => (await voce(tv)).filter((x) => x.id.startsWith('n-')).length >= 9, 60000);
  await tv.screenshot({ path: `${OUT}voce-tv.png` });
  const righe = await voce(tv), numeri = righe.filter((x) => x.id.startsWith('n-'));
  console.log(`  ${righe.map((r, i) => `${i ? `+${((r.t - righe[i - 1].t) / 1000).toFixed(1)} ` : ''}${r.id}`).join('  ')}`);
  check('ogni chiamata parte con il suo numero sullo schermo', numeri.every((r) => r.visto === r.id.slice(2)), numeri.filter((r) => r.visto !== r.id.slice(2)).map((r) => `${r.id} vedeva ${r.visto}`).join(', '));
  check('nessuna battuta si sovrappone a quella prima', !sovrapposte(righe).length, sovrapposte(righe).map((r) => r.id).join(', '));
  check('nessun telefono parla quando c’è la TV', !(await voce(anna)).length && !(await voce(bruno)).length);
  // pausa
  await anna.locator('.tel-pausa').click();
  await tv.waitForSelector('.tv-fermo'); await sleep(2500);
  await Promise.all([tv.screenshot({ path: `${OUT}voce-pausa-tv.png` }), anna.screenshot({ path: `${OUT}voce-pausa-telefono.png` })]);
  const fermi = (await voce(tv)).length; await sleep(6000);
  check('in pausa non esce e non si dice nessun numero', (await voce(tv)).length === fermi);
  check('Bruno vede la pausa ma non il pulsante', await bruno.locator('.tel-fermo').count() === 1 && !await bruno.locator('.tel-pausa').count());
  await anna.locator('[data-act="menu-tavolo"]').click();
  await anna.locator('#menu-tavolo [data-act="foglio-voce"]').click(); await anna.waitForSelector('#foglio-voce[open]'); await sleep(500);
  await anna.screenshot({ path: `${OUT}voce-foglio-partita.png` });
  await anna.locator('#foglio-voce input[data-volume="volume"]').evaluate((el) => { el.value = 60; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  await anna.locator('#foglio-voce [data-act="voce-passo"][data-val="5"]').first().click();
  await anna.locator('#foglio-voce [aria-label="Un secondo in più"]').click();
  check('i secondi a piacere, durante la partita', !!await finche(async () => /6 secondi/.test(await anna.locator('.a-piacere b').innerText())));
  await anna.locator('#foglio-voce [data-act="voce-pausa"]').click();
  await tv.waitForSelector('.tv-fermo', { state: 'detached' });
  const n0 = (await voce(tv)).filter((x) => x.id.startsWith('n-')).length;
  await finche(async () => (await voce(tv)).filter((x) => x.id.startsWith('n-')).length >= n0 + 3, 40000);
  const dopo = (await voce(tv)).filter((x) => x.id.startsWith('n-')).slice(n0);
  check('dopo «Riprendi» i numeri escono con il passo nuovo (6 secondi o più)', dopo.length >= 3 && dopo.slice(1).every((r, i) => r.t - dopo[i].t >= 5700), dopo.slice(1).map((r, i) => r.t - dopo[i].t).join(', '));
  const ricorda = await anna.evaluate(() => Object.fromEntries(['desco.audio', 'desco.passo.tombola'].map((k) => [k, localStorage.getItem(k)])));
  await T.chiudi();
  const U = await tavolo('tombola', { memoria: ricorda });
  check('un tavolo nuovo ritrova i secondi e il volume', !!await finche(async () => /6 secondi/.test(await U.anna.locator('[data-k="sr-passo"]').innerText())), JSON.stringify(ricorda));
  await U.anna.locator('[data-k="sr-voce"]').click();
  check('il volume è quello scelto', await U.anna.locator('input[data-volume="volume"]').inputValue() === '60');
  // la voce spenta
  await U.anna.locator('[data-act="voce-tavolo"]').click(); await finche(async () => !await U.anna.locator('[data-act="prova-voce"]').count());
  await U.anna.locator('#foglio-voce .foglio-chiudi button').click();
  await U.anna.locator('[data-act="via"]').click(); await U.tv.waitForSelector('.tb-numero', { timeout: 15000 }); await sleep(7000);
  check('con la voce spenta la TV tace', !(await voce(U.tv)).length);
  await U.chiudi();
}

// ---------- 4 ----------
if (parte(4)){
  const T = await tavolo('tombola', { tvSevera: true });
  check('la TV che non lascia partire l’audio lo dice', !!await finche(() => T.tv.locator('.voce-muta').count()));
  await T.tv.screenshot({ path: `${OUT}voce-muta-tv.png` });
  await T.tv.keyboard.press('Enter');
  check('al primo tasto il cartello sparisce', !!await finche(async () => !await T.tv.locator('.voce-muta').count()));
  await T.anna.locator('[data-act="via"]').click();
  check('e la voce parte', !!await finche(async () => (await voce(T.tv)).some((x) => x.id.startsWith('n-')), 15000));
  await T.chiudi();
}

// ---------- 5 ----------
if (parte(5)){
  const T = await tavolo('scopa');
  await T.anna.locator('[data-act="via"]').click(); await T.tv.waitForSelector('.tv-gioco', { timeout: 15000 });
  const t0 = Date.now(); let trovata = null;
  while (Date.now() - t0 < 75000 && !trovata){
    for (const p of [T.anna, T.bruno]) await p.evaluate(() => {
      const c = [...document.querySelectorAll('.tel-mano [data-play]:not([aria-disabled="true"])')]; c[Math.floor(Math.random() * c.length)]?.click();
      document.querySelector('[data-drop].acceso')?.click(); document.querySelector('[data-act="continua"], [data-act="avanti"]')?.click();
    });
    await sleep(120);
    trovata = (await voce(T.tv)).find((x) => ['scopa', 'settebello', 're-bello', 'napola', 'ultima-mano'].includes(x.id));
  }
  check('Scopa: la targa si vede e si sente insieme', !!trovata && !!trovata.targa, JSON.stringify(trovata));
  await T.chiudi();
}
check('nessun errore nelle pagine', !errori.length, errori.join(' | '));
await browser.close(); await srv.close?.();
console.log(fails.length ? `✗ ${fails.length} prove rosse` : 'OK: voce e ritmo');
process.exit(fails.length ? 1 : 0);
