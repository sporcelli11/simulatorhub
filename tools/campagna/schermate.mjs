// Schermate vere per la campagna di lancio (docs/campagna/pagina/img): TV a 1600×900 e telefoni a 600×1290, prese da
// partite di prova sul server di sviluppo, con il Desco di oggi (dist/: prima `npm run build`).
// Sulla TV del tavolo si legge l'indirizzo da aprire: per avere quello del sito pubblicato e non 127.0.0.1, il browser
// vede il nome del sito (SITO) sul computer locale. Il dominio .dev è sempre in https (HSTS precaricato), quindi un ponte
// TLS sulla porta 443 con un certificato fatto al momento passa i byte al server di prova. Servono openssl e il permesso di
// aprire la porta 443 (root, come nel contenitore delle prove); senza, le schermate si fanno su 127.0.0.1 e lo si dice.
// Il browser parte senza le variabili del proxy dell'ambiente: con il proxy andava al sito vero.
// Le mosse sono a caso (come tools/e2e/hub-giochi.mjs): ogni giro dà partite diverse; si guardano le immagini prima di
// metterle nel repository. Gli aiuti della prima volta sono già «visti», per non coprire il tavolo.
// Uso: node tools/campagna/schermate.mjs [pagine tombola cucu scopa sm quiz solo tv sincro]   (senza nomi: tutte tranne sincro)
//      OUT=<cartella> per scrivere altrove (di base docs/campagna/pagina/img). SITO=<nome> per un altro indirizzo.
//      sincro registra due video (sincro-tel.webm, sincro-tv.webm) e sincro.json con l'istante in cui parte ciascuno: si
//      lancia con OUT fuori dal repository, perché i video non entrano in docs/campagna/pagina/img.
//      GIOCO=<id> registra un altro gioco al posto della Scopa (file <id>-tel.webm, <id>-tv.webm, <id>.json); COMPUTER=<n>
//      quanti computer al tavolo (di base 1, 3 per il Cucù); MOSSE=<n> quante mosse del telefono (di base 9).
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import tls from 'node:tls';
import net from 'node:net';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const SITO = process.env.SITO || 'simulatorhub.s-porcelli.workers.dev';
const OUT = process.env.OUT || new URL('../../docs/campagna/pagina/img/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const voluti = process.argv.slice(2);
const vuoi = (k) => voluti.includes(k) || (!voluti.length && k !== 'sincro');
const GIOCO = process.env.GIOCO || 'scopa';
const PRE = process.env.GIOCO ? GIOCO : 'sincro';
const NBOT = Number(process.env.COMPUTER || (GIOCO === 'cucu' ? 3 : 1));
const NMOSSE = Number(process.env.MOSSE || 9);
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Gino', 'Ivo'];

// ---------- server di prova, ponte TLS, browser ----------
const srv = await startDevServer({ port: 0 });
let base = srv.url, ponte = null, dir = null;
try {
  dir = mkdtempSync(join(tmpdir(), 'desco-campagna-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem'),
    '-days', '1', '-subj', `/CN=${SITO}`, '-addext', `subjectAltName=DNS:${SITO}`], { stdio: 'ignore' });
  const porta = Number(new URL(srv.url).port);
  ponte = tls.createServer({ key: readFileSync(join(dir, 'k.pem')), cert: readFileSync(join(dir, 'c.pem')) }, (s) => {
    const su = net.connect(porta, '127.0.0.1'); s.pipe(su); su.pipe(s);
    s.on('error', () => su.destroy()); su.on('error', () => s.destroy());
  });
  await new Promise((ok, ko) => { ponte.once('error', ko); ponte.listen(443, '127.0.0.1', ok); });
  base = `https://${SITO}`;
} catch (e){
  ponte = null;
  console.warn(`niente ponte su ${SITO} (${e.message.split('\n')[0]}): sulla TV si leggerà l'indirizzo locale`);
}
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));
const browser = await pw.chromium.launch({ env, args: ponte
  ? [`--host-resolver-rules=MAP ${SITO} 127.0.0.1`, '--proxy-server=direct://', '--ignore-certificate-errors'] : [] });
const errori = [];
const contesti = [];
async function pagina(opts, nome){
  const ctx = await browser.newContext({ locale: 'it-IT', ignoreHTTPSErrors: true, ...opts });
  contesti.push(ctx);
  await ctx.addInitScript(() => { try { localStorage.setItem('desco.aiuto.posti', '9'); localStorage.setItem('desco.aiuto.trascina', '1'); } catch { /* */ } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errori.push(`${nome}: ${e.message}`));
  return p;
}
const tel = (nome) => pagina({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, userAgent: pw.devices['Pixel 7'].userAgent }, nome);
const tvPagina = () => pagina({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }, 'TV');
const foto = (p, nome) => p.screenshot({ path: `${OUT}${nome}.jpg`, type: 'jpeg', quality: 84 });
const chiudiTutto = async () => { for (const c of contesti.splice(0)) await c.close().catch(() => {}); };

// ---------- tavolo ----------
const codiceDi = (p) => new URL(p.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
async function apriTavolo(p, id, nome = 'Anna'){
  await p.goto(`${base}/#/gioca`);
  await p.click(`[data-apri="${id}"]`); await p.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]');
  await p.waitForSelector('.salotto [data-act="via"]');
  return codiceDi(p);
}
async function entra(p, code, nome){
  await p.goto(`${base}/#/t/${code}`);
  await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]');
  await p.waitForSelector('.salotto');
}
const SEDUTI = '.salotto .membri > li:not(.vuota):not(.altri):not(.libero):not(.entrando)';
async function computer(p){
  const prima = await p.locator(SEDUTI).count();
  await p.locator('.posto-riga.libero [data-act="bot"][data-val="normale"]:visible').first().click();
  await p.waitForFunction(([sel, n]) => document.querySelectorAll(sel).length > n, [SEDUTI, prima]);
  await p.keyboard.press('Escape').catch(() => {});
  await p.waitForFunction(() => !document.querySelector('dialog[open]'));
}
async function tavolo(id, persone, bots = 0){
  const a = await tel('Anna');
  const code = await apriTavolo(a, id);
  const tv = await tvPagina();
  await tv.goto(`${base}/#/tv/${code}`);
  const ps = [a];
  for (const n of NOMI.slice(1, persone)){ const p = await tel(n); await entra(p, code, n); ps.push(p); }
  for (let i = 0; i < bots; i++) await computer(a);
  await a.waitForTimeout(1200);
  return { a, tv, ps };
}
async function via(a, tv){
  await a.waitForSelector('[data-act="via"]:not([disabled])'); await a.click('[data-act="via"]');
  await tv.waitForSelector('.tv-tavolo', { timeout: 10000 }); await a.waitForTimeout(1500);
}

// ---------- una mossa a caso (come tools/e2e/hub-giochi.mjs) ----------
const NAV = new Set(['cast', 'ferma-tv', 'foglio-tv', 'tv-salotto', 'come-tv', 'pieno', 'specchio', 'salotto', 'ancora', 'gioco', 'bot', 'via-bot', 'via',
  'menu-tavolo', 'regole', 'esci', 'interrompi', 'condividi', 'conferma', 'conferma-si', 'regole-classiche', 'posti', 'livello',
  'cambia-gioco', 'cambia-nome', 'invita', 'foglio-computer', 'bot-livello', 'dove', 'regole-tavolo', 'ho-capito', 'rivedi-aiuti', 'prese', 'continua',
  'reazioni', 'reazione', 'abbandona', 'abbandona-si', 'offri-patta', 'accetta-patta', 'patta']);
async function mossa(p, evita = []){
  const avanti = p.locator('[data-act="avanti"]');
  if (await avanti.count()){ await avanti.first().click().catch(() => {}); return true; }
  const carte = p.locator('.tel-mano [data-play]:not([aria-disabled="true"]):not([disabled]), .tel-tavolo button[data-play]:not([tabindex="-1"])');
  const pulsanti = [];
  for (const h of await p.locator('.tel [data-act]:not([disabled])').elementHandles()){
    const act = await h.getAttribute('data-act');
    if (!NAV.has(act) && !evita.includes(act) && await h.isVisible()) pulsanti.push(h);
  }
  const nc = await carte.count();
  if (!nc && !pulsanti.length) return false;
  if (nc && (Math.random() < 0.7 || !pulsanti.length)){
    const play = await carte.nth(Math.floor(Math.random() * nc)).getAttribute('data-play', { timeout: 1500 }).catch(() => null);
    if (play == null) return false;
    await p.locator(`[data-play="${play}"]`).first().click({ position: { x: 7, y: 24 }, timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(60);
    const scelta = p.locator(`[data-play="${play}"].scelta`);
    if (await scelta.count()) await scelta.first().click({ position: { x: 7, y: 24 }, timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(60);
    const accesi = p.locator('.tel [data-drop].acceso');
    const na = (await scelta.count()) ? await accesi.count() : 0;
    if (na) await accesi.nth(Math.floor(Math.random() * na)).click().catch(() => {});
  } else await pulsanti[Math.floor(Math.random() * pulsanti.length)].click({ timeout: 3000 }).catch(() => {});
  return true;
}

// ---------- le scene ----------
const SCENE = {
  async pagine(){
    const p = await tel('pagine');
    await p.goto(`${base}/`); await p.waitForTimeout(1500); await foto(p, 'p-home');
    await p.goto(`${base}/#/gioca`); await p.waitForTimeout(1200); await foto(p, 'p-catalogo');
    await p.goto(`${base}/#/come`); await p.waitForTimeout(1200); await foto(p, 'p-come');
    await p.goto(`${base}/#/gioco/scopa/regole`); await p.waitForTimeout(1200); await foto(p, 'p-regole-scopa');
    await p.goto(`${base}/#/gioco/tombola`); await p.waitForTimeout(1500); await foto(p, 'p-scheda-tombola');
    const q = await tel('Anna');
    await apriTavolo(q, 'scopa'); await q.waitForTimeout(1200); await foto(q, 'p-tavolo-invita');
  },
  async tombola(){
    const { a, tv, ps } = await tavolo('tombola', 8);
    await a.waitForTimeout(400);
    await foto(tv, 'tombola-tv-salotto');
    await foto(a, 'tombola-tel-salotto');
    await via(a, tv);
    const estrai = async () => { const e = a.locator('[data-act="estrai"]'); if (await e.count()) await e.first().click().catch(() => {}); await a.waitForTimeout(700); };
    let chi = null;
    for (let i = 0; i < 90 && chi == null; i++){ await estrai(); chi = await tv.locator('li.fatto .fine-chi').first().textContent({ timeout: 300 }).catch(() => null); }
    const k = chi ? NOMI.findIndex((n) => chi.includes(n)) : -1;
    await tv.waitForTimeout(500);
    await foto(tv, 'tombola-tv-ambo');
    await foto(ps[k >= 0 ? k : 0], 'tombola-tel0-partita');   // le cartelle di chi ha fatto ambo
    for (let i = 0; i < 40 && (await tv.locator('li.fatto').count()) < 2; i++) await estrai();
    await tv.waitForTimeout(4000);
    await foto(tv, 'tombola-tv-partita');
  },
  async cucu(){
    const { a, tv, ps } = await tavolo('cucu', 6, 2);
    await via(a, tv);
    await foto(a, 'cucu-tel0-partita');
    let mani = 0, scoperta = false, giri = 0;
    // la TV si prende quando un re o un cavallo è scoperto (G23), a metà giro
    for (let g = 0; g < 400 && !scoperta && mani < 12; g++){
      let mosso = false;
      for (const p of ps){
        if (!(await p.locator('[data-act="tengo"]').count())) continue;
        if (await p.locator('[data-act="scambio"]').count() && Math.random() < 0.5) await p.click('[data-act="scambio"]').catch(() => {});
        else await p.click('[data-act="tengo"]').catch(() => {});
        mosso = true; giri++; break;
      }
      await a.waitForTimeout(mosso ? 500 : 700);
      if (giri >= 3 && await tv.locator('.cu-posto.cu-mostra').count()){ scoperta = true; await tv.waitForTimeout(2500); await foto(tv, 'cucu-tv-partita'); }
      for (const p of ps){ const av = p.locator('[data-act="avanti"]'); if (await av.count()){ await av.first().click().catch(() => {}); mani++; giri = 0; await a.waitForTimeout(1500); break; } }
    }
    if (!scoperta) await foto(tv, 'cucu-tv-partita');
  },
  async scopa(){
    const { a, tv, ps } = await tavolo('scopa', 2, 2);
    await foto(a, 'scopa-tel-salotto');
    await via(a, tv);
    let n = 0, mano = false;
    for (let g = 0; g < 400 && n < 24; g++){
      if (!mano && (await a.locator('.tel-mano [data-play]:not([aria-disabled="true"])').count()) === 3){ mano = true; await a.waitForTimeout(400); await foto(a, 'scopa-tel0-partita'); }
      let mosso = false;
      for (const p of ps) if (await mossa(p)){ mosso = true; n++; }
      await a.waitForTimeout(mosso ? 900 : 500);
    }
    await tv.waitForTimeout(700);
    await foto(tv, 'scopa-tv-partita');
    if (!mano) await foto(a, 'scopa-tel0-partita');
  },
  async sm(){
    const { a, tv, ps } = await tavolo('sette-e-mezzo', 3, 2);
    await via(a, tv);
    let n = 0, banco = false, tvFatta = false;
    for (let g = 0; g < 400 && (n < 14 || !banco); g++){
      let mosso = false;
      for (const p of ps) if (await mossa(p, ['cambia'])){ mosso = true; n++; }
      await a.waitForTimeout(mosso ? 900 : 500);
      if (!banco && /Prendi\s*\+\d+\s*gettoni|Vince il banco/.test(await a.textContent('.tel-mano').catch(() => ''))){ banco = true; await a.waitForTimeout(400); await foto(a, 'sm-tel0-partita'); }   // la mano finita sul telefono del banco
      if (!tvFatta && n >= 10 && /Tocca al banco/.test(await tv.textContent('body').catch(() => ''))){ tvFatta = true; await tv.waitForTimeout(500); await foto(tv, 'sm-tv-partita'); }
      if (tvFatta && banco) break;
    }
    if (!banco) await foto(a, 'sm-tel0-partita');
    if (!tvFatta) await foto(tv, 'sm-tv-partita');
  },
  async quiz(){
    const { a, tv, ps } = await tavolo('quiz', 5);
    await via(a, tv);
    for (let g = 0; g < 100; g++){
      for (const p of ps) await mossa(p, ['chiudi', 'avanti']);
      await a.waitForTimeout(800);
      if (/Giusta per|Risposta giusta|Risposta sbagliata/.test(await tv.textContent('body').catch(() => '') + await ps[1].textContent('.tel').catch(() => ''))) break;
    }
    await tv.waitForTimeout(600);
    await foto(tv, 'quiz-tv-partita');
    await foto(ps[1], 'quiz-tel1-partita');
  },
  async solo(){
    const p = await tel('Anna');
    await p.goto(`${base}/#/gioca`);
    await p.click('[data-apri="briscola"]'); await p.click('#foglio-modi [data-act="modo-gioco"][data-modo="computer"]');
    await p.waitForTimeout(1500);
    if (await p.locator('input[name="name"]').count()){ await p.fill('input[name="name"]', 'Anna'); await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForTimeout(1500); }
    await foto(p, 'solo-prep');
    await p.locator('[data-act="via"]:visible').first().click();
    await p.waitForSelector('.tel-tavolo', { timeout: 10000 });
    const mie = p.locator('.tel-mano [data-play]:not([aria-disabled="true"])');
    for (let i = 0; i < 2; i++){
      for (let k = 0; k < 25 && !(await mie.count()); k++) await p.waitForTimeout(400);
      if (await mie.count()) await mie.first().click({ position: { x: 7, y: 24 } }).catch(() => {});
      await p.waitForTimeout(2500);
    }
    for (let k = 0; k < 25 && !(await mie.count()); k++) await p.waitForTimeout(400);
    await p.waitForTimeout(800);
    await foto(p, 'solo-briscola');
  },
  // come si mette il tavolo sulla TV (cast.js): su iPhone il browser non manda una pagina sola alla TV, quindi «TV»
  // apre l'aiuto con AirPlay; sul computer collegato alla TV, «Usa questo schermo come TV» e poi «Come si fa»
  async tv(){
    const ip = await pagina({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, userAgent: pw.devices['iPhone 13'].userAgent }, 'iPhone');
    await ip.context().addInitScript(() => { try { delete window.PresentationRequest; } catch { /* */ } });
    await apriTavolo(ip, 'scopa');
    await ip.click('[data-act="dove"][data-val="tv"]');
    await ip.waitForSelector('#aiuto-tv[open]'); await ip.waitForTimeout(600);
    await foto(ip, 'tv-tel-aiuto');
    const tv = await tvPagina();
    await tv.goto(`${base}/`); await tv.click('[data-act="schermo-tavolo"]');
    await tv.waitForSelector('.tv-salotto'); await tv.waitForTimeout(1500);
    await foto(tv, 'tv-tv-schermo');
    await tv.click('[data-act="come-tv"]');
    await tv.waitForSelector('#aiuto-tv[open]'); await tv.waitForTimeout(600);
    await foto(tv, 'tv-tv-come');
  },
  // telefono e TV nella stessa partita di Scopa contro il computer, registrati insieme: la carta toccata sul telefono
  // (con un cerchio dove tocca il dito) arriva sulla tavola della TV. Per il video «telefono e TV in sincronia».
  async sincro(){
    const reg = (width, height) => ({ recordVideo: { dir: OUT, size: { width, height } } });
    const t = {};
    const a = await pagina({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true,
      userAgent: pw.devices['Pixel 7'].userAgent, ...reg(600, 1290) }, 'Anna');
    t.tel = Date.now();
    await a.addInitScript(() => addEventListener('pointerdown', (e) => {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;left:${e.clientX - 24}px;top:${e.clientY - 24}px;width:48px;height:48px;border-radius:50%;` +
        'background:rgba(255,248,234,.6);border:3px solid rgba(16,35,29,.55);pointer-events:none;z-index:2147483647;transition:transform .5s,opacity .5s';
      document.documentElement.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = 'scale(1.7)'; d.style.opacity = '0'; }));
      setTimeout(() => d.remove(), 600);
    }, true));
    const code = await apriTavolo(a, GIOCO);
    const tv = await pagina({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1, ...reg(1600, 900) }, 'TV');
    t.tv = Date.now();
    await tv.goto(`${base}/#/tv/${code}`);
    for (let i = 0; i < NBOT; i++) await computer(a);
    await a.waitForTimeout(1500);
    await via(a, tv);
    const mie = a.locator('.tel-mano [data-play]:not([aria-disabled="true"])');
    t.mosse = [];
    let carte = false;
    for (let k = 0; k < NMOSSE; k++){
      // nei giochi senza carte da toccare (Cucù, Tombola) dopo la prima mossa non si aspettano più le carte
      for (let i = 0; i < (carte || !k ? 40 : 4) && !(await mie.count()); i++) await a.waitForTimeout(250);
      if (await mie.count()) carte = true;
      await a.waitForTimeout(1300);
      const quando = Date.now() - t.tel;
      if (await mossa(a)) t.mosse.push(quando); else if (!(await mie.count())) break;
      await a.waitForTimeout(2600);
    }
    await a.waitForTimeout(1500);
    const va = a.video(), vt = tv.video();
    await a.context().close(); await tv.context().close();
    await va.saveAs(`${OUT}${PRE}-tel.webm`); await vt.saveAs(`${OUT}${PRE}-tv.webm`);
    await va.delete(); await vt.delete();
    writeFileSync(`${OUT}${PRE}.json`, JSON.stringify({ gioco: GIOCO, ritardoTv: t.tv - t.tel, mosse: t.mosse }, null, 1));
  },
};

let falliti = 0;
try {
  for (const [nome, scena] of Object.entries(SCENE)){
    if (!vuoi(nome)) continue;
    try { await scena(); console.log(`· ${nome}`); }
    catch (e){ falliti++; console.error(`✗ ${nome}: ${e.message.split('\n')[0]}`); }
    finally { await chiudiTutto(); }
  }
  if (errori.length){ falliti++; console.error('errori nelle pagine:', errori.slice(0, 5).join(' | ')); }
  console.log(falliti ? `${falliti} problemi` : `schermate in ${OUT}${ponte ? '' : ' (indirizzo locale)'}`);
} finally {
  await browser.close();
  ponte?.close(); srv.close?.();
  if (dir) rmSync(dir, { recursive: true, force: true });
  process.exit(falliti ? 1 : 0);
}
