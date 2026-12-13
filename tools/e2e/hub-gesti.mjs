// Prova nel browser del livello dei gesti (10 §2-§3, apps/hub/src/gesti.js) con il gioco finto di tools/e2e/gesti/:
// la pagina di prova è collegata ai gesti come main.js, il «tavolo» è nella pagina (nessun server). Si prova:
// la mano disegnata una volta sola · la mano che scorre in orizzontale senza partire · un tocco che gioca (la carta
// parte subito, prima della risposta del tavolo, e torna se il tavolo rifiuta) · tocco che
// alza e tocco sul punto d'arrivo acceso · trascinare su una carta in tavola · due carte alzate trascinate insieme ·
// la carta che parte da dove l'ha lasciata il dito · il ritorno in mano · il lancio verso l'alto (e il trascinamento
// lento che non lo è) · un aggiornamento a metà gesto (la mano non cambia, poi la carta torna) · il tavolo che
// rifiuta · un punto d'arrivo fuori vista resta spento · Invio sul punto d'arrivo acceso · un tocco subito dopo un
// trascinamento lasciato in corsa · un gioco senza bersagli/lascia resta al tocco · una scena sopra la carta non ferma
// né il tocco né il trascinamento · meno movimento · quadri del trascinamento con la CPU rallentata 4 volte.
// Uso: node tools/e2e/hub-gesti.mjs [cartella per le schermate]. Costruisce la pagina con vite in una cartella
// temporanea e la serve con page.route (niente server). È anche in npm run e2e:hub.
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import assert from 'node:assert/strict';
import { build } from 'vite';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QUI = new URL('.', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SCHERMATE = process.argv[2] || null;
if (SCHERMATE) mkdirSync(SCHERMATE, { recursive: true });
const ORIGINE = 'http://prova.desco';
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };

const dir = mkdtempSync(join(tmpdir(), 'desco-gesti-'));
const errori = [];
let browser;
try {
  await build({ root: join(QUI, 'gesti'), base: './', configFile: false, logLevel: 'warn',
    build: { outDir: dir, emptyOutDir: true, target: 'es2022' } });
  browser = await avvia(pw);

  async function pagina({ ridotto = false } = {}){
    const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: ridotto ? 'reduce' : 'no-preference' });
    await ctx.route(`${ORIGINE}/**`, (route) => {
      const p = new URL(route.request().url()).pathname;
      const f = join(dir, p === '/' ? 'index.html' : decodeURIComponent(p));
      try { route.fulfill({ body: readFileSync(f), contentType: TIPI[extname(f)] || 'application/octet-stream' }); } catch { route.fulfill({ status: 404, body: '' }); }
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errori.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
    await p.goto(`${ORIGINE}/`);
    await p.waitForSelector('.finto-mano [data-play]');
    // ogni copia in volo che compare nella pagina, anche per un attimo
    await p.evaluate(() => {
      window.__voli = 0;
      new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('gesti-volo')) window.__voli++; })
        .observe(document.body, { childList: true });
    });
    const cdp = await ctx.newCDPSession(p);
    return { ctx, p, cdp };
  }
  /** Il centro di un elemento, dopo averlo portato nello schermo (la mano scorre: le ultime carte sono fuori). */
  const centro = async (p, sel) => {
    const l = p.locator(sel).first();
    await l.scrollIntoViewIfNeeded(); await sleep(60);
    const b = await l.boundingBox(); assert.ok(b, `manca ${sel}`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, b };
  };
  const mosse = (p) => p.evaluate(() => window.__prova.mosse.length);
  const ultima = (p) => p.evaluate(() => window.__prova.mosse.at(-1));
  const voli = (p) => p.evaluate(() => window.__voli);
  const inMano = (p, c) => p.locator(`.finto-mano [data-play="${c}"]`).count();
  const sulTavolo = (p, c) => p.locator(`.finto-tavolo [data-card="${c}"]`).count();
  const nessunVolo = (p, ms = 1200) => p.waitForFunction(() => !document.querySelector('.gesti-volo'), null, { timeout: ms });
  const foto = async (p, nome) => { if (SCHERMATE) await p.screenshot({ path: join(SCHERMATE, `gesti-${nome}.png`) }); };
  /** Trascina con il mouse da a a b in passi (con una pausa fra i passi, come un dito vero). */
  async function trascina(p, a, b, { passi = 12, pausa = 16, prima = null } = {}){
    await p.mouse.move(a.x, a.y); await p.mouse.down();
    for (let i = 1; i <= passi; i++){
      await p.mouse.move(a.x + (b.x - a.x) * i / passi, a.y + (b.y - a.y) * i / passi);
      await sleep(pausa);
      if (prima && i === Math.ceil(passi / 2)) await prima();
    }
  }
  /** Tocchi veri (CDP): touch-action, scorrimento della mano e velocità come su un telefono. */
  async function dito(cdp, punti, { pausa = 16, fermo = 0 } = {}){
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: punti[0].x, y: punti[0].y }] });
    for (const q of punti.slice(1)){ await sleep(pausa); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q.x, y: q.y }] }); }
    if (fermo) await sleep(fermo);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const linea = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }));

  // ===== movimento normale =====
  {
    const { ctx, p, cdp } = await pagina();

    // la mano disegnata: una volta, si muove, accende il tavolo, poi sparisce e non torna
    console.log('· la mano disegnata');
    await p.waitForSelector('.gesti-aiuto .gesti-mano', { timeout: 3000 });
    assert.ok(await p.evaluate(() => document.querySelector('.gesti-aiuto').getAnimations().length > 0), 'la mano si muove');
    assert.equal(await p.locator('[data-drop="tavolo"].acceso').count(), 1, 'durante l\'aiuto il tavolo è acceso');
    assert.equal(await p.locator('.gesti-aiuto').evaluate((el) => el.innerText.trim()), '', 'nessun testo');
    // tre passi con i tempi dei token (09 §6): appare, va al punto d'arrivo, svanisce; nessuno oltre --dur-4
    const via = () => document.querySelector('.gesti-aiuto')?.getAnimations().find((a) => a.id === 'aiuto-via');
    await p.waitForFunction(via, null, { timeout: 2000 });
    // a metà del gesto mostrato, per la schermata
    const tempo = await p.evaluate(() => { const a = document.querySelector('.gesti-aiuto').getAnimations().find((x) => x.id === 'aiuto-via'); a.pause(); a.currentTime = a.effect.getTiming().duration / 2; return a.effect.getTiming().duration; });
    assert.equal(tempo, 480, 'la mano va al punto d\'arrivo in --dur-4');
    await foto(p, 'aiuto');
    await p.evaluate(() => document.querySelector('.gesti-aiuto').getAnimations().find((x) => x.id === 'aiuto-via').play());
    await p.waitForSelector('.gesti-aiuto', { state: 'detached', timeout: 3000 });
    assert.equal(await p.evaluate(() => localStorage.getItem('desco.aiuto.trascina')), '1');
    await p.reload(); await p.waitForSelector('.finto-mano [data-play]');
    await sleep(1500);
    assert.equal(await p.locator('.gesti-aiuto').count(), 0, 'la seconda volta niente mano');
    await p.evaluate(() => { window.__voli = 0; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('gesti-volo')) window.__voli++; }).observe(document.body, { childList: true }); });

    // la mano scorre in orizzontale: il dito di lato non fa partire niente
    console.log('· la mano scorre di lato');
    const c3 = await centro(p, '[data-play="C3"]');   // la seconda carta: è nello schermo
    await dito(cdp, linea(c3, { x: c3.x - 160, y: c3.y + 6 }, 10), { pausa: 12 });
    await sleep(300);
    assert.equal(await voli(p), 0, 'nessuna carta in volo');
    assert.equal(await mosse(p), 0);
    const scorso = await p.locator('.finto-mano').evaluate((el) => el.scrollLeft);
    assert.ok(scorso > 40, `la mano è scorsa (${scorso} px)`);
    await p.locator('.finto-mano').evaluate((el) => { el.scrollLeft = 0; });
    await sleep(100);

    // un tocco gioca la carta che ha una mossa sola, e la carta lascia subito la mano (01, voce 19): vola verso il
    // tavolo prima che il tavolo risponda (qui risponde dopo 600 ms), poi motion.js la porta al suo posto
    console.log('· un tocco gioca');
    await p.evaluate(() => { window.__prova.ritardo = 600; });
    const d1 = await centro(p, '[data-play="D1"]');
    await p.click('[data-play="D1"]');
    await p.waitForFunction(() => window.__prova.mosse.length === 1);
    assert.deepEqual(await ultima(p), { type: 'posa', card: 'D1' });
    assert.equal(await voli(p), 1, 'al tocco la carta vola');
    assert.equal(await p.locator('[data-play="D1"]').evaluate((el) => getComputedStyle(el).visibility), 'hidden', 'in mano resta il posto');
    assert.equal(await sulTavolo(p, 'D1'), 0, 'il tavolo non ha ancora risposto');
    await sleep(400);
    const inVolo = await p.locator('.gesti-volo .carta').boundingBox();
    assert.ok(inVolo && inVolo.y + inVolo.height / 2 < d1.y - 60, `la copia è salita verso il tavolo (${inVolo && (inVolo.y + inVolo.height / 2).toFixed(0)} px, la carta era a ${d1.y.toFixed(0)} px)`);
    await p.waitForSelector('.finto-tavolo [data-card="D1"]');
    await nessunVolo(p);
    assert.equal(await inMano(p, 'D1'), 0);
    await p.evaluate(() => { window.__prova.ritardo = 150; });

    // due carte alzate insieme, trascinate a ventaglio sul tavolo
    console.log('· due carte insieme');
    await p.click('[data-play="C3"]');
    await p.waitForFunction(() => window.__prova.sel().join() === 'C3');
    assert.deepEqual(await p.$$eval('[data-drop].acceso', (els) => els.map((e) => e.dataset.drop).sort()), ['t:B3', 'tavolo']);
    await p.click('[data-play="S3"]');
    await p.waitForFunction(() => window.__prova.sel().join() === 'C3,S3');
    assert.deepEqual(await p.$$eval('[data-drop].acceso', (els) => els.map((e) => e.dataset.drop)), ['tavolo']);
    const s3 = await centro(p, '[data-play="S3"]');
    const vuoto = await centro(p, '.finto-tavolo');
    const punto = { x: vuoto.b.x + vuoto.b.width / 2, y: vuoto.b.y + vuoto.b.height - 70 };   // tavolo vuoto, in basso
    await trascina(p, s3, punto);
    assert.equal(await p.locator('.gesti-volo .carta').count(), 2, 'le due carte volano insieme');
    assert.equal(await p.locator('.finto-mano .in-volo').count(), 2, 'in mano restano i posti');
    await foto(p, 'ventaglio');
    await p.mouse.up();
    await p.waitForFunction(() => window.__prova.mosse.length === 2);
    assert.deepEqual(await ultima(p), { type: 'coppia', cards: ['C3', 'S3'] });
    await nessunVolo(p);
    assert.equal(await sulTavolo(p, 'C3') + await sulTavolo(p, 'S3'), 2);

    // tocco che alza, poi tocco sul punto d'arrivo acceso
    console.log('· tocco sul punto d\'arrivo');
    await p.click('[data-play="D7"]');
    await p.waitForSelector('[data-drop="t:S7"].acceso');
    assert.equal(await p.locator('[data-drop="t:D6"].acceso').count(), 0, 'la carta che non si prende resta spenta');
    await foto(p, 'acceso');
    await p.click('[data-drop="t:S7"]');
    await p.waitForFunction(() => window.__prova.mosse.length === 3);
    assert.deepEqual(await ultima(p), { type: 'prendi', card: 'D7', presa: 'S7' });
    await p.waitForFunction(() => !document.querySelector('.finto-tavolo [data-card="S7"]'));

    // trascinare su una carta in tavola: la carta vince sul tavolo che la contiene, si allarga sotto il dito
    console.log('· trascinare su una carta in tavola');
    const s6 = await centro(p, '[data-play="S6"]');
    const d6 = await centro(p, '[data-drop="t:D6"]');
    await trascina(p, s6, d6);
    assert.equal(await p.locator('[data-play="S6"]').evaluate((el) => getComputedStyle(el).visibility), 'hidden');
    assert.deepEqual(await p.$$eval('[data-drop].acceso', (els) => els.map((e) => e.dataset.drop).sort()), ['t:D6', 'tavolo']);
    assert.deepEqual(await p.$$eval('[data-drop].sotto', (els) => els.map((e) => e.dataset.drop)), ['t:D6']);
    // sopra la carta in tavola la copia si stringe alla sua misura: l'anello si vede attorno
    await sleep(150);
    const [larga, bersaglio] = await Promise.all([p.locator('.gesti-volo .carta').boundingBox(), p.locator('[data-drop="t:D6"]').boundingBox()]);
    assert.ok(larga.width < bersaglio.width + 16, `la copia (${larga.width.toFixed(0)} px) non copre l'anello (${bersaglio.width.toFixed(0)} px)`);
    await foto(p, 'sotto');
    await p.mouse.up();
    await p.waitForFunction(() => window.__prova.mosse.length === 4);
    assert.deepEqual(await ultima(p), { type: 'prendi', card: 'S6', presa: 'D6' });
    await nessunVolo(p);
    assert.equal(await p.locator('[data-drop].acceso').count(), 0, 'dopo la mossa tutto spento');

    // la carta lasciata vola al suo posto partendo da dove l'ha lasciata il dito (motion.js, partenza)
    console.log('· la carta parte da dove la lascia il dito');
    const b5 = await centro(p, '[data-play="B5"]');
    const qui = { x: vuoto.b.x + vuoto.b.width - 50, y: vuoto.b.y + 60 };
    await trascina(p, b5, qui);
    const copia = await centro(p, '.gesti-volo .carta');
    await p.mouse.up();
    await p.waitForSelector('.finto-tavolo [data-card="B5"]');
    const partita = await p.locator('.finto-tavolo [data-card="B5"]').evaluate((el) => {
      const a = el.getAnimations()[0];
      if (!a) return null;
      a.pause(); a.currentTime = 0;
      const r = el.getBoundingClientRect();
      const out = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      a.play();
      return out;
    });
    assert.ok(partita, 'la carta posata si anima');
    const scarto = Math.hypot(partita.x - copia.x, partita.y - copia.y);
    assert.ok(scarto < 6, `parte dalla copia lasciata (scarto ${scarto.toFixed(1)} px)`);
    await nessunVolo(p);
    console.log(`  partenza a ${scarto.toFixed(1)} px dalla copia lasciata`);

    // lasciata altrove: torna in mano volando (260 ms), nessuna mossa
    console.log('· lasciata altrove torna in mano');
    const b4 = await centro(p, '[data-play="B4"]');
    const n0 = await mosse(p);
    await trascina(p, b4, { x: b4.x + 30, y: b4.y - 70 }, { passi: 8, pausa: 30 });
    await trascina(p, { x: b4.x + 30, y: b4.y - 70 }, { x: b4.x + 40, y: b4.y - 40 }, { passi: 3, pausa: 30 }).catch(() => {});
    await sleep(120);
    await p.mouse.up();
    assert.equal(await p.locator('.gesti-volo').count(), 1, 'la copia sta tornando');
    await nessunVolo(p, 800);
    assert.equal(await mosse(p), n0, 'nessuna mossa');
    assert.equal(await p.locator('[data-play="B4"]').evaluate((el) => getComputedStyle(el).visibility), 'visible');

    // lancio verso l'alto (dito vero, veloce): vale come lasciarla sul tavolo
    console.log('· lancio verso l\'alto');
    const b4b = await centro(p, '[data-play="B4"]');
    const manoTop = (await p.locator('.tel-mano').boundingBox()).y;
    const fine = { x: b4b.x + 6, y: Math.max(manoTop + 30, b4b.y - 100) };
    assert.ok(b4b.y - fine.y >= 50, 'spazio per il lancio');
    // pochi passi lunghi senza pause: ogni tocco CDP costa già 10-30 ms di andata e ritorno
    await dito(cdp, linea(b4b, fine, 3), { pausa: 0 });
    await p.waitForFunction((n) => window.__prova.mosse.length === n + 1, n0, { timeout: 2000 });
    assert.deepEqual(await ultima(p), { type: 'posa', card: 'B4' });
    await nessunVolo(p);
    // lo stesso tragitto, lento e con il dito fermo prima di alzarsi: non è un lancio
    const c2 = await centro(p, '[data-play="C2"]');
    const n1 = await mosse(p);
    await dito(cdp, linea(c2, { x: c2.x + 6, y: Math.max(manoTop + 30, c2.y - 100) }, 8), { pausa: 40, fermo: 200 });
    await nessunVolo(p, 1000);
    assert.equal(await mosse(p), n1, 'trascinata piano e lasciata fuori dal tavolo: niente');
    assert.equal(await inMano(p, 'C2'), 1);
    // un tocco vero subito dopo un trascinamento vale: si ignora solo il clic che il browser manda alla fine del
    // trascinamento, che non ha un suo dito posato (prima si perdeva anche un tocco entro 300 ms, per esempio su «Dai
    // le carte» appena giocata l'ultima carta)
    console.log('· un tocco subito dopo un trascinamento');
    const d9t = await centro(p, '[data-play="D9"]');
    const c2c = await centro(p, '[data-play="C2"]');
    const d9box = await p.locator('[data-play="D9"]').boundingBox();
    const d9 = { x: d9box.x + d9box.width / 2, y: d9box.y + d9box.height / 2 };
    assert.ok(Math.abs(d9.x - d9t.x) < 2 && d9.x > 0 && d9.x < (await p.evaluate(() => innerWidth)), 'il nove è nello schermo');
    await dito(cdp, linea(c2c, { x: c2c.x + 6, y: Math.max(manoTop + 30, c2c.y - 100) }, 8), { pausa: 40, fermo: 200 });
    await dito(cdp, [d9]);   // subito, entro i 300 ms
    await p.waitForFunction(() => window.__prova.sel().join() === 'D9', null, { timeout: 1500 });
    await nessunVolo(p, 1000);
    await dito(cdp, [d9]);
    await p.waitForFunction(() => window.__prova.sel().length === 0, null, { timeout: 1500 });
    assert.equal(await mosse(p), n1, 'nessuna mossa');

    // aggiornamento del tavolo a metà gesto: la mano non cambia; al rilascio la mossa non vale più e la carta torna
    console.log('· aggiornamento a metà gesto');
    const d9b = await centro(p, '[data-play="D9"]');
    const n2 = await mosse(p);
    await trascina(p, d9b, punto, { prima: async () => {
      await p.evaluate(() => window.__prova.turno(false));
      await sleep(50);
      assert.equal(await p.evaluate(() => window.__prova.inCoda()), 1, 'lo stato aspetta in coda');
      assert.equal(await p.locator('.finto-tavolo').getAttribute('data-turno'), '1', 'la pagina non cambia a metà gesto');
    } });
    await p.mouse.up();
    await nessunVolo(p);
    assert.equal(await mosse(p), n2, 'mossa non più valida: nessuna mossa');
    assert.equal(await p.locator('.finto-tavolo').getAttribute('data-turno'), '0', 'dopo il gesto lo stato arrivato si vede');
    assert.equal(await p.locator('[data-play="D9"]').evaluate((el) => getComputedStyle(el).visibility), 'visible');
    await p.evaluate(() => window.__prova.turno(true));
    await p.waitForSelector('.finto-tavolo[data-turno="1"]');

    // il tavolo rifiuta la mossa: la carta che aspettava torna in mano
    console.log('· il tavolo rifiuta');
    await p.evaluate(() => { window.__prova.rifiuta = true; });
    const c10 = await centro(p, '[data-play="C10"]');
    await trascina(p, c10, punto);
    await p.mouse.up();
    await p.waitForFunction(() => window.__prova.errori === 1);
    await nessunVolo(p);
    assert.equal(await p.locator('[data-play="C10"]').evaluate((el) => getComputedStyle(el).visibility), 'visible');
    // anche la carta toccata, partita subito, torna in mano quando il tavolo rifiuta
    const v1 = await voli(p);
    await p.click('[data-play="C10"]');   // una mossa sola: il tocco la gioca
    assert.equal(await voli(p), v1 + 1, 'al tocco la carta parte');
    await p.waitForFunction(() => window.__prova.errori === 2);
    await nessunVolo(p);
    assert.equal(await p.locator('[data-play="C10"]').evaluate((el) => getComputedStyle(el).visibility), 'visible', 'rifiutata, torna in mano');
    await p.evaluate(() => { window.__prova.rifiuta = false; });

    // un punto d'arrivo che non si vede (scorso fuori dalla tavola) non si accende durante il trascinamento e non vale;
    // con il tocco resta acceso (lo si fa scorrere in vista e lo si tocca)
    console.log('· punto d\'arrivo fuori vista');
    await p.evaluate(() => { document.querySelector('.finto-tavolo').style.paddingTop = '2000px'; document.querySelector('.tel-tavolo').scrollTop = 0; });
    const d9f = await centro(p, '[data-play="D9"]');
    const n5 = await mosse(p);
    await trascina(p, d9f, { x: d9f.x, y: d9f.y - 140 });
    assert.deepEqual(await p.$$eval('[data-drop].acceso', (els) => els.map((e) => e.dataset.drop)), ['tavolo'], 'la carta in tavola fuori vista resta spenta');
    await p.mouse.move(d9f.x, d9f.y); await sleep(40); await p.mouse.up();
    await nessunVolo(p);
    assert.equal(await mosse(p), n5, 'nessuna mossa');
    await p.evaluate(() => { document.querySelector('.finto-tavolo').style.paddingTop = ''; });

    // tastiera: Invio sulla carta la alza, Invio sul tavolo acceso (un div: prende tabindex) la posa
    console.log('· tastiera');
    const n3 = await mosse(p);
    await p.focus('[data-play="D9"]'); await p.keyboard.press('Enter');
    await p.waitForSelector('[data-drop="tavolo"].acceso[tabindex="0"]');
    await p.focus('[data-drop="tavolo"]'); await p.keyboard.press('Enter');
    await p.waitForFunction((n) => window.__prova.mosse.length === n + 1, n3);
    assert.deepEqual(await ultima(p), { type: 'posa', card: 'D9' });

    // un tocco subito dopo un trascinamento lasciato con il dito ancora in corsa, in diagonale: Chrome farebbe partire
    // un lancio (fling) e il tocco che lo ferma non diventerebbe un clic (prima della correzione in gesti.js si perdeva
    // quasi sempre). Il tavolo rifiuta la mossa: conta solo il clic, su un punto qualunque della pagina.
    console.log('· un tocco dopo un trascinamento lasciato in corsa');
    await p.evaluate(() => { window.__prova.rifiuta = true; window.__clic = 0; addEventListener('click', () => { window.__clic++; }, true); });
    const conta = await centro(p, '.finto-conta');
    let persi = 0;
    for (const attesa of [80, 80, 350, 350]){
      const ultima = await p.$$eval('.finto-mano [data-play]', (els) => els.at(-1).dataset.play);
      const a = await centro(p, `[data-play="${ultima}"]`);
      await dito(cdp, [a, { x: a.x, y: a.y - 24 }, ...linea({ x: a.x, y: a.y - 24 }, { x: 30, y: 120 }, 10).slice(1)]);
      await sleep(attesa);
      const c0 = await p.evaluate(() => window.__clic);
      await dito(cdp, [conta]);
      await sleep(300);
      if (await p.evaluate(() => window.__clic) === c0) persi++;
      await nessunVolo(p, 1500);
    }
    assert.equal(persi, 0, `tocchi persi dopo un trascinamento: ${persi} su 4`);
    await p.evaluate(() => { window.__prova.rifiuta = false; });

    // un gioco senza bersagli/lascia: niente trascinamento, il tocco gioca come prima
    console.log('· gioco senza gesti');
    await p.evaluate(() => window.__prova.soloTocco(true));
    const v0 = await voli(p), n4 = await mosse(p);
    const c2b = await centro(p, '[data-play="C2"]');
    await trascina(p, c2b, punto); await p.mouse.up();
    await sleep(200);
    assert.equal(await voli(p), v0, 'senza bersagli niente copia in volo');
    assert.equal(await mosse(p), n4);
    await p.click('[data-play="C2"]');
    await p.waitForFunction((n) => window.__prova.mosse.length === n + 1, n4);
    assert.deepEqual(await ultima(p), { type: 'posa', card: 'C2' });
    assert.equal(await p.evaluate(() => document.body.dataset.gesti ?? null), null, 'senza gesti la mano non blocca il verso l\'alto');
    await p.evaluate(() => window.__prova.soloTocco(false));
    await ctx.close();
  }

  // ===== una scena sopra la carta (scena.js, 13 §5): il tocco e il trascinamento passano, la scena si chiude =====
  {
    console.log('· una scena sopra la carta');
    const { ctx, p } = await pagina();
    await p.evaluate(() => localStorage.setItem('desco.aiuto.trascina', '1'));
    await p.reload(); await p.waitForSelector('.finto-mano [data-play]');
    const sopra = async (carta) => {
      // la mano si richiude dopo la carta giocata prima (morph di motion.js): si misura quando ha finito di muoversi,
      // come farebbe un dito che punta la carta dove si è fermata
      await p.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running'
        && a.effect?.target?.closest?.('.finto-mano') && a.effect.getTiming().iterations !== Infinity), null, { timeout: 3000 });
      const c = await centro(p, `[data-play="${carta}"]`);   // prima nello schermo (la mano scorre), poi la scena
      await p.evaluate((k) => window.__prova.scena(k), carta);
      await p.waitForSelector('.scene-strato .scena');
      // sotto il dito c'è la carta, non la scena
      assert.equal(await p.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-play]')?.dataset.play ?? null, c), carta, `la scena non copre ${carta} per il dito`);
      const s = await p.locator('.scene-strato .scena').boundingBox();
      assert.ok(s.x < c.x && s.x + s.width > c.x && s.y < c.y && s.y + s.height > c.y, 'la scena è proprio sopra la carta');
      return c;
    };
    // un tocco: gioca la carta sotto la scena e la chiude
    const d1 = await sopra('D1');
    await p.mouse.click(d1.x, d1.y);
    await p.waitForFunction(() => window.__prova.mosse.length === 1);
    assert.deepEqual(await ultima(p), { type: 'posa', card: 'D1' });
    await p.waitForFunction(() => !document.querySelector('.scene-strato .scena'), null, { timeout: 1000 });
    // un trascinamento che parte sotto la scena: la carta va sul tavolo
    const b5 = await sopra('B5');
    const vuoto = await centro(p, '.finto-tavolo');
    await trascina(p, b5, { x: vuoto.b.x + vuoto.b.width / 2, y: vuoto.b.y + vuoto.b.height - 70 });
    await p.mouse.up();
    await p.waitForFunction(() => window.__prova.mosse.length === 2);
    assert.deepEqual(await ultima(p), { type: 'posa', card: 'B5' });
    await p.waitForFunction(() => !document.querySelector('.scene-strato .scena'), null, { timeout: 1000 });   // il dito l'ha chiusa
    await nessunVolo(p);
    await ctx.close();
  }

  // ===== meno movimento =====
  {
    console.log('· meno movimento');
    const { ctx, p } = await pagina({ ridotto: true });
    await p.waitForSelector('.gesti-aiuto .gesti-mano', { timeout: 3000 });
    assert.equal(await p.evaluate(() => document.querySelector('.gesti-aiuto').getAnimations().length), 0, 'la mano resta ferma');
    await foto(p, 'aiuto-fermo');
    await p.waitForSelector('.gesti-aiuto', { state: 'detached', timeout: 4000 });
    const b4 = await centro(p, '[data-play="B4"]');
    await trascina(p, b4, { x: b4.x + 30, y: b4.y - 60 }, { passi: 6 });
    await p.mouse.move(b4.x + 30, b4.y - 30); await sleep(120);
    await p.mouse.up();
    await sleep(30);
    assert.equal(await p.locator('.gesti-volo').count(), 0, 'nessun volo di ritorno');
    const vuoto = await centro(p, '.finto-tavolo');
    await trascina(p, b4, { x: vuoto.b.x + 40, y: vuoto.b.y + 30 });
    await p.mouse.up();
    await p.waitForSelector('.finto-tavolo [data-card="B4"]');
    assert.equal(await p.locator('.finto-tavolo [data-card="B4"]').evaluate((el) => el.getAnimations().length), 0, 'la carta si posa senza volare');
    await nessunVolo(p, 400);
    // il tocco: la carta lascia la mano lo stesso, ma va al tavolo senza volare
    await p.evaluate(() => { window.__prova.ritardo = 600; });
    await p.click('[data-play="C2"]');
    assert.equal(await p.evaluate(() => { const s = document.querySelector('.gesti-volo'); return s ? s.getAnimations({ subtree: true }).length : -1; }), 0, 'la copia del tocco non vola');
    assert.equal(await p.locator('[data-play="C2"]').evaluate((el) => getComputedStyle(el).visibility), 'hidden');
    await p.waitForSelector('.finto-tavolo [data-card="C2"]');
    await nessunVolo(p, 400);
    await ctx.close();
  }

  // ===== quadri con la CPU rallentata 4 volte (un Android medio simulato, 10 §5.4) =====
  {
    console.log('· quadri del trascinamento, CPU ×4');
    const { ctx, p, cdp } = await pagina();
    await p.evaluate(() => localStorage.setItem('desco.aiuto.trascina', '1'));
    await p.reload(); await p.waitForSelector('.finto-mano [data-play]');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const b5 = await centro(p, '[data-play="B5"]');
    await p.evaluate(() => { window.__q = []; let ultimo = performance.now(); const giro = (t) => { window.__q.push(t - ultimo); ultimo = t; if (window.__q.length < 400) requestAnimationFrame(giro); }; requestAnimationFrame(giro); });
    await trascina(p, b5, { x: b5.x - 60, y: b5.y - 420 }, { passi: 60, pausa: 16 });
    const q = await p.evaluate(() => window.__q.slice(2));
    await p.mouse.up();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const ord = [...q].sort((a, b) => a - b);
    const pc = (x) => ord[Math.min(ord.length - 1, Math.floor(ord.length * x))];
    const lunghi = q.filter((x) => x > 1000 / 60 * 1.5).length;
    console.log(`  ${q.length} quadri: mediana ${pc(0.5).toFixed(1)} ms, 95° ${pc(0.95).toFixed(1)} ms, oltre 25 ms: ${lunghi}`);
    assert.ok(pc(0.5) < 20, 'mediana sotto i 20 ms');
    await ctx.close();
  }

  assert.deepEqual(errori, [], 'nessun errore nella pagina');
  console.log('OK: gesti sulle carte');
} finally {
  await browser?.close();
  rmSync(dir, { recursive: true, force: true });
}
