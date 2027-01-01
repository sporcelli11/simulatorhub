// Nomi, cose, città nel browser (L1): il controllo delle parole e «Avanti» solo al capotavola. Una TV e quattro telefoni (uno
// piccolo); qualcuno scrive una parola inventata o di un'altra categoria e il tavolo la vota.
// Controlla: le parole che esistono hanno «Esiste», le altre si votano su ogni telefono tranne quello di chi le ha scritte, tutte
// le righe del voto stanno nello schermo senza uscire di lato, «Avanti» c'è solo sul telefono del capotavola e, se lui chiude la
// pagina, passa a un altro; nessun errore nelle pagine.
// Uso: npm run build && node tools/e2e/hub-parole.mjs · OUT=cartella · LINGUA=en · TV_VECCHIA=<chrome 76> (lib/tv-vecchia.mjs).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';
import { browserVecchio } from './lib/tv-vecchia.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = process.env.OUT ? `${process.env.OUT.replace(/\/$/, '')}/` : new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const EN = process.env.LINGUA === 'en', CASA = EN ? '/en/' : '/';
// nomi, cose, città: due parole per casella; la cosa va anche bene come parola «di un'altra categoria»
const PAROLE = { A: 'Anna Aldo|anello armadio|Ancona Asti', B: 'Bianca Bruno|bussola borsa|Bari Bologna', C: 'Carla Ciro|chiave cuscino|Como Catania', D: 'Dario Daria|dado divano|Domodossola Dublino', E: 'Elena Elio|elicottero elastico|Empoli Enna',
  F: 'Franca Fabio|forchetta filo|Firenze Ferrara', G: 'Giulia Guido|gomma guanto|Genova Gorizia', I: 'Ivana Ivo|imbuto incudine|Imola Ivrea', L: 'Luca Laura|lampada libro|Lecce Lucca', M: 'Marta Mario|martello matita|Milano Matera', N: 'Nina Nicola|nastro nave|Napoli Novara',
  O: 'Olga Oscar|ombrello orologio|Oristano Orvieto', P: 'Paola Piero|pentola penna|Palermo Pisa', R: 'Rosa Renzo|ruota righello|Roma Rimini', S: 'Sara Stefano|sedia scala|Siena Savona', T: 'Teresa Tommaso|tavolo tappeto|Torino Trento', U: 'Ugo Ursula|uncinetto utensile|Udine Urbino', V: 'Vito Vera|vaso valigia|Venezia Verona' };
/** Le tre parole di ogni persona. Anna ha tutto giusto; Bruno una cosa al posto del nome; Carla un nome e una città inventati. */
function paroleDi(i, l){
  const [n, c, t] = PAROLE[l].split('|').map((x) => x.split(' ')), su = c[1][0].toUpperCase() + c[1].slice(1);
  return [[n[0], c[0], t[0]], [su, c[0], t[1]], [`${l}ruzzolino`, c[1], `${l}ontebrutto`], [n[1], c[1], '']][i];
}
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario'];
const srv = await startDevServer({ port: 0 }), browser = await avvia(pw), vecchio = process.env.TV_VECCHIA ? await browserVecchio(process.env.TV_VECCHIA) : null;
const errori = [], t0 = Date.now(), dice = (x) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${x}`);
async function pagina(opts, chi){
  const ctx = await browser.newContext({ ...opts, ...(EN ? { locale: 'en-GB' } : {}) }), p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(`${chi}: ${e.message}`));
  return p;
}
let esito = 0;
try {
  const { devices } = pw, telefoni = [];
  const a = await pagina(devices['Pixel 7'], 'Anna');
  await a.goto(`${srv.url}${CASA}#/gioca`);
  await a.click('[data-apri="nomi-cose-citta"]'); await a.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await a.fill('input[name="name"]', 'Anna'); await a.click('[data-form="nome"] button[type="submit"]');
  await a.waitForSelector('.salotto [data-act="via"]');
  const codice = new URL(a.url()).hash.slice(4); telefoni.push(a);
  for (const [i, d] of [devices['iPhone 13'], { ...devices['Pixel 7'], viewport: { width: 360, height: 640 } }, devices['Pixel 7']].entries()){
    const p = await pagina(d, NOMI[i + 1]);
    await p.goto(`${srv.url}${CASA}#/t/${codice}`); await p.fill('input[name="name"]', NOMI[i + 1]); await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto');
    telefoni.push(p);
  }
  const tv = await pagina({ viewport: { width: 1920, height: 1080 } }, 'TV');
  await tv.goto(`${srv.url}/#/tv/${codice}`);
  const tv76 = vecchio ? await vecchio.apri(`${srv.url}/#/tv/${codice}`) : null;
  const foto = async (nome, chi = [0, 1, 2]) => {
    await tv.waitForTimeout(450);
    await Promise.all([tv.screenshot({ path: `${OUT}parole-${nome}-tv.png` }), ...chi.map((i) => telefoni[i].screenshot({ path: `${OUT}parole-${nome}-${NOMI[i].toLowerCase()}.png` })), ...(tv76 ? [tv76.foto(`${OUT}parole-${nome}-tv-2021.png`)] : [])]);
  };
  await tv.waitForSelector('.tv-attesa, .tv-salotto, main, body'); await tv.keyboard.press('Enter'); await tv76?.ok();   // il telecomando: la voce parte e l'avviso se ne va
  const avanti = () => Promise.all(telefoni.map((p) => p.locator('[data-act="leggi"]').count()));
  await a.waitForSelector('[data-act="via"]:not([disabled])'); await a.click('[data-act="via"]');
  const campo = '.nc-campo input[data-campo="0"]:not([readonly])';
  await Promise.all(telefoni.map((p) => p.waitForSelector(campo, { timeout: 20000 })));
  const lettera = (await a.getAttribute(campo, 'placeholder'))[0];
  dice(`lettera ${lettera}`);
  for (const [i, p] of telefoni.entries()) for (const [c, w] of paroleDi(i, lettera).entries()) if (w) await p.fill(`.nc-campo input[data-campo="${c}"]`, w);
  for (const p of telefoni) await p.click('[data-act="finito"]').catch(() => {});
  await tv.waitForSelector('.nc-f-lettura .nc-parola-ora', { timeout: 30000 });
  assert.match(await tv.textContent('.nc-ora'), EN ? /It exists/ : /Esiste/, 'la TV dice che la parola di Anna esiste');
  assert.deepEqual(await avanti(), [1, 0, 0, 0], '«Avanti» solo al capotavola');
  await foto('1-lettura');
  await a.click('[data-act="leggi"]'); await tv.waitForFunction(() => document.querySelectorAll('.nc-gia li').length === 1);
  await foto('2-da-votare', [1]);
  await tv.waitForSelector('.nc-f-dubbi', { timeout: 30000 });
  await Promise.all(telefoni.map((p) => p.waitForSelector('.nc-dubbia')));
  const voti = await Promise.all(telefoni.map((p) => p.locator('[data-act^="giudica:"]').count()));
  assert.deepEqual(voti, [4, 2, 2, 4], 'due parole da votare; chi ne ha scritta una vota solo l’altra');
  for (const [i, p] of telefoni.entries()){
    const fuori = await p.evaluate(() => { const w = innerWidth, h = innerHeight; return [...document.querySelectorAll('.nc-dubbia, .nc-dubbia button')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > w + 1 || r.bottom > h + 1 || r.height < (e.tagName === 'BUTTON' ? 44 : 1); }).length; });
    assert.equal(fuori, 0, `${NOMI[i]}: il voto sta nello schermo`);
  }
  assert.deepEqual(await avanti(), [0, 0, 0, 0], 'durante il voto non si salta');
  await telefoni[3].locator('[data-act^="giudica:"][data-act$=":togli"]').first().click();
  await telefoni[0].locator('[data-act^="giudica:"][data-act$=":togli"]').first().click();
  await telefoni[0].waitForFunction(() => document.querySelectorAll('[data-act^="giudica:"]').length === 2);
  await foto('3-voto');
  for (const p of telefoni) for (let g = 0; g < 3 && await p.locator('[data-act^="giudica:"]').count(); g++) await p.locator('[data-act^="giudica:"][data-act$=":togli"]').first().click({ timeout: 2000 }).catch(() => {});
  await tv.waitForSelector('.nc-f-contesta');
  assert.equal(await tv.locator('.nc-voce.nc-annullata').count(), 2);
  await foto('4-punti');
  // la città: una parola sola da votare, grande in mezzo
  while (!(await tv.locator('.nc-f-dubbi .nc-caso-parola').count())){ assert.ok(Date.now() - t0 < 110000); await a.locator('[data-act="leggi"]').click({ timeout: 400 }).catch(() => {}); await tv.waitForTimeout(150); }
  await telefoni[1].locator('[data-act$=":tieni"]').first().click(); await telefoni[0].locator('[data-act$=":togli"]').first().click();
  await foto('5-una-sola');
  await telefoni[3].locator('[data-act$=":tieni"]').first().click();
  await tv.waitForSelector('.nc-f-contesta');
  assert.equal(await tv.locator('.nc-voce.nc-annullata').count(), 0, 'due voti a uno: resta');
  // il capotavola chiude la pagina: qualcun altro può andare avanti e la partita continua
  await a.context().close(); telefoni.shift();
  await tv.waitForSelector('.nc-f-classifica, .nc-f-lettera', { timeout: 15000 });
  await Promise.any(telefoni.map((p) => p.waitForSelector('[data-act="leggi"], [data-act="stop"]', { timeout: 15000 })));
  await tv.waitForSelector('.nc-f-scrivi', { timeout: 20000 });
  assert.equal((await Promise.all(telefoni.map((p) => p.locator('[data-act="stop"]').count()))).reduce((x, y) => x + y), 1, 'uno solo degli altri ora manda avanti il tavolo');
  if (tv76){ assert.ok(await tv76.valuta(() => !!document.querySelector('.nc-f-scrivi')), 'anche la TV del 2021 è andata avanti'); errori.push(...tv76.errori.map((e) => `TV del 2021: ${e}`)); }
  assert.deepEqual(errori, []);
  dice('tutto bene');
} catch (e){ esito = 1; console.error(e); console.error(errori); }
await browser.close(); vecchio?.chiudi(); await srv.close?.();
process.exit(esito);
