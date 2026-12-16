// Registrazioni vere per i video della campagna (docs/campagna/strategia-video.md): TV e due telefoni registrati insieme,
// dallo stesso istante zero, con un cerchio dove tocca il dito e un file .json con l'istante di ogni passo.
// Servono al montaggio del tutorial («Come si comincia»), di «Le tue carte le vedi solo tu» e di «Da lontano con un link».
// Sulla TV si legge l'indirizzo del server di prova: al montaggio si copre (la riga «oppure apri …»).
//
// Uso: node tools/campagna/registra.mjs <cartella> [ingresso] [link]
//   ingresso: la TV apre Desco e tocca «Usa questo schermo come TV»; Giulia entra dal QR, sceglie la Briscola; Marco entra;
//             Via!; quattro carte giocate.
//   link:     Giulia apre la Tombola dal telefono con la TV; dal menu «Invita» tocca «Manda il link»; Luca entra dal link;
//             Via!; tre numeri estratti.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = resolve(process.argv[2] || '');
if (!process.argv[2]) { console.error('Uso: node tools/campagna/registra.mjs <cartella> [ingresso] [link]'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const voluti = process.argv.slice(3);
const vuoi = (k) => !voluti.length || voluti.includes(k);

const srv = await startDevServer({ port: 0 });
const base = srv.url;
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const browser = await pw.chromium.launch({ env });

const TOCCO = () => addEventListener('pointerdown', (e) => {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;left:${e.clientX - 26}px;top:${e.clientY - 26}px;width:52px;height:52px;border-radius:50%;` +
    'background:rgba(242,182,50,.45);border:3px solid rgba(255,255,255,.9);pointer-events:none;z-index:2147483647;transition:transform .55s,opacity .55s';
  document.documentElement.appendChild(d);
  requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = 'scale(1.8)'; d.style.opacity = '0'; }));
  setTimeout(() => d.remove(), 650);
}, true);

function scena(nome){
  const t0 = Date.now(), passi = [], video = {}, pagine = [];
  const segna = (testo) => { passi.push({ t: (Date.now() - t0) / 1000, testo }); console.log(nome, ((Date.now() - t0) / 1000).toFixed(1), testo); };
  async function pagina(chi, tel){
    const size = tel ? { width: 600, height: 1290 } : { width: 1600, height: 900 };
    const ctx = await browser.newContext({ locale: 'it-IT', recordVideo: { dir: OUT, size },
      ...(tel ? { viewport: { width: 400, height: 860 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent }
        : { viewport: { width: 1600, height: 900 } }) });
    await ctx.addInitScript(() => { try { localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch { /* */ } });
    await ctx.addInitScript(TOCCO);
    const p = await ctx.newPage();
    video[chi] = { inizio: (Date.now() - t0) / 1000 };
    pagine.push([chi, p]);
    return p;
  }
  async function chiudi(){
    for (const [chi, p] of pagine){
      const v = p.video(); await p.context().close();
      await v.saveAs(join(OUT, `${nome}-${chi}.webm`)); await v.delete();
    }
    writeFileSync(join(OUT, `${nome}.json`), JSON.stringify({ video, passi }, null, 1));
  }
  return { pagina, segna, chiudi };
}
const piano = (p, ms) => p.waitForTimeout(ms);
async function scrivi(p, sel, testo){ await p.click(sel); await p.type(sel, testo, { delay: 140 }); }
async function giocaCarta(p){
  const c = p.locator('.tel-mano [data-play]:not([aria-disabled="true"])');
  for (let i = 0; i < 40 && !(await c.count()); i++) await piano(p, 250);
  if (!(await c.count())) return false;
  const k = await c.nth(0).getAttribute('data-play');
  await p.locator(`[data-play="${k}"]`).first().click({ position: { x: 7, y: 24 } }).catch(() => {});
  await piano(p, 120);
  const s = p.locator(`[data-play="${k}"].scelta`);
  if (await s.count()) await s.first().click({ position: { x: 7, y: 24 } }).catch(() => {});
  return true;
}
async function entra(p, code, nome, s){
  await p.goto(`${base}/#/t/${code}`); await piano(p, 1600);
  s.segna(`${nome}: Come ti chiami?`);
  await scrivi(p, 'input[name="name"]', nome); await piano(p, 500);
  await p.click('[data-form="nome"] button[type="submit"]');
  await p.waitForSelector('.salotto'); s.segna(`${nome}: seduto`);
}

const SCENE = {
  async ingresso(){
    const s = scena('ingresso');
    const tv = await s.pagina('tv', false);
    await tv.goto(`${base}/`); await piano(tv, 2500); s.segna('TV: pagina di inizio');
    await tv.click('[data-act="schermo-tavolo"]'); await tv.waitForSelector('.tv-salotto'); s.segna('TV: codice e QR');
    const code = new URL(tv.url()).hash.match(/tv\/([A-Z]{5})/)[1];
    await piano(tv, 2500);
    const g = await s.pagina('giulia', true);
    await entra(g, code, 'Giulia', s); await piano(g, 1800);
    await g.click('[data-act="cambia-gioco"]'); await piano(g, 1500); s.segna('Giulia: Scegli il gioco');
    await g.locator('[data-id="briscola"], [data-apri="briscola"]').first().click(); await piano(g, 1500); s.segna('Giulia: Briscola');
    const m = await s.pagina('marco', true);
    await entra(m, code, 'Marco', s); await piano(m, 1200);
    const pronto = m.locator('[data-act="pronto"]');
    if (await pronto.count()){ await pronto.first().click(); s.segna('Marco: Sono pronto'); }
    await piano(g, 2200);
    await g.click('[data-act="via"]:not([disabled])'); s.segna('Giulia: Via!');
    await tv.waitForSelector('.tv-tavolo', { timeout: 10000 }); await piano(g, 3500); s.segna('carte in mano');
    for (let i = 0; i < 4; i++){
      for (const [p, n] of [[g, 'Giulia'], [m, 'Marco']]){
        const tocca = await p.locator('.tel-mano [data-play]:not([aria-disabled="true"])').count();
        if (tocca && await giocaCarta(p)){ s.segna(`${n}: carta giocata`); await piano(p, 3000); }
      }
    }
    await piano(tv, 2000);
    await s.chiudi();
  },
  async link(){
    const s = scena('link');
    const g = await s.pagina('giulia', true);
    await g.goto(`${base}/#/gioca`); await piano(g, 1200);
    await g.click('[data-apri="tombola"]'); await g.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
    await scrivi(g, 'input[name="name"]', 'Giulia'); await g.click('[data-form="nome"] button[type="submit"]');
    await g.waitForSelector('.salotto'); s.segna('Giulia: tavolo aperto');
    const code = new URL(g.url()).hash.match(/t\/([A-Z]{5})/)[1];
    const tv = await s.pagina('tv', false);
    await tv.goto(`${base}/#/tv/${code}`); await piano(tv, 2000); s.segna('TV: tavolo');
    // navigator.share non c'è nel browser di prova: «Manda il link» ripiega sulla copia; si registra il tocco
    await g.evaluate(() => { try { Object.defineProperty(navigator, 'share', { value: async () => {}, configurable: true }); } catch { /* */ } });
    await g.locator('[data-act="invita"]:visible').first().click(); await piano(g, 1800); s.segna('Giulia: Invita');
    await g.click('[data-act="condividi"]'); await piano(g, 1500); s.segna('Giulia: Manda il link');
    await g.keyboard.press('Escape').catch(() => {}); await piano(g, 800);
    const l = await s.pagina('luca', true);
    await entra(l, code, 'Luca', s); await piano(l, 1500);
    const pronto = l.locator('[data-act="pronto"]');
    if (await pronto.count()){ await pronto.first().click(); s.segna('Luca: Sono pronto'); }
    await piano(g, 2500);
    await g.click('[data-act="via"]:not([disabled])'); s.segna('Giulia: Via!');
    await tv.waitForSelector('.tv-tavolo', { timeout: 10000 }); await piano(g, 3000);
    for (let i = 0; i < 3; i++){
      const e = g.locator('[data-act="estrai"]');
      if (await e.count()){ await e.first().click().catch(() => {}); s.segna('Giulia: estrae'); }
      await piano(g, 2600);
    }
    await s.chiudi();
  },
};

let falliti = 0;
for (const [nome, f] of Object.entries(SCENE)){
  if (!vuoi(nome)) continue;
  try { await f(); } catch (e){ falliti++; console.error(`${nome}: ${e.message}`); }
}
await browser.close(); await srv.close?.();
process.exit(falliti ? 1 : 0);
