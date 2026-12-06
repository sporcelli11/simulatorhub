// Prova nel browser (L1) del Gaming Hub sui percorsi di 08 §8: l'Inizio chiede «Come giocate?» (tre modi); «Con la
// TV» porta al catalogo del modo (Classici prima, poi Natale) e il tocco sul gioco apre subito il tavolo (S8). Una TV
// (la pagina che si trasmette) e due telefoni giocano una briscola intera mentre una terza persona arriva a partita
// iniziata e si siede dopo; poi «Cambia gioco» (S27) porta alla tombola, il capotavola lascia il tavolo, e una partita
// da soli contro il computer dal catalogo del modo (S9). In partita: «Ti avvisa quando tocca a te» (backlog 25), con
// navigator.vibrate finto che conta le vibrazioni, il titolo della pagina e «Silenzioso» nel menu «⋯».
// Uso: npm run e2e:hub (costruisce le pagine, avvia il server di sviluppo, salva gli screenshot in tools/e2e/out/).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { copertiDaCarte } from './lib/misure.mjs';
import { TITOLO, TITOLO_TURNO, VIBRAZIONE } from '../../apps/hub/src/turno.js';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
const errors = [];
const page = async (opts, label) => {
  const ctx = await browser.newContext(opts);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); });
  return p;
};
const shot = async (p, name) => { await p.waitForTimeout(450); return p.screenshot({ path: `${OUT}hub-${name}.png` }); };  // dopo le animazioni
const step = (s) => console.log('·', s);
/** Gioca la prima carta giocabile: un tocco; se la carta resta solo scelta (doppio tocco), il secondo. */
async function giocaCarta(p){
  const card = p.locator('[data-play]:not([aria-disabled="true"]):not([disabled])').first();
  if (!await card.count()) return false;
  const id = await card.getAttribute('data-play');
  await card.click().catch(() => {});
  await p.waitForTimeout(80);
  const scelta = p.locator(`[data-play="${id}"].scelta`);
  if (await scelta.count()) await scelta.click().catch(() => {});
  return true;
}
const testi = (p, sel) => p.$$eval(sel, (els) => els.map((e) => e.textContent.trim()));
/** Il codice del tavolo dall'indirizzo (#/t/CODICE): il telefono non lo scrive nella testata (08 R4). */
const codiceDi = (p) => new URL(p.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
/** Inizio → un modo: un tocco sulla carta del modo la sceglie e, dopo la pioggia di semi, porta al catalogo (09 §4). */
async function scegliModo(p, modo){
  await p.click(`.inizio .carta-modo[data-modo="${modo}"]`);
  await p.waitForSelector(`.catalogo[data-modo="${modo}"]`);
}
const nomeTavolo = (p) => p.evaluate(() => document.querySelector('.salotto')?.textContent || '');
/** «Ti avvisa quando tocca a te» (backlog 25): prima di aprire la pagina, navigator.vibrate finto che conta le
 *  vibrazioni e i titoli della pagina in fila (ogni cambio). ios: senza navigator.vibrate, come Safari su iPhone. */
const spiaAvvisi = (p, { ios = false } = {}) => p.context().addInitScript((ios) => {
  window.__vibra = []; window.__titoli = [];
  if (ios) delete Navigator.prototype.vibrate;
  else Navigator.prototype.vibrate = function (x){ window.__vibra.push(x); return true; };
  const d = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
  Object.defineProperty(Document.prototype, 'title', { configurable: true, get(){ return d.get.call(this); }, set(v){ if (v !== d.get.call(this)) window.__titoli.push(v); d.set.call(this, v); } });
}, ios);
/** La scheda in secondo piano (si: true) o di nuovo davanti: document.hidden, visibilityState e visibilitychange
 *  emulati, perché Chromium senza finestra non nasconde mai una scheda (provato con bringToFront su un'altra). */
const nascondi = (p, si) => p.evaluate((si) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => si });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (si ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, si);
/** Il titolo, le vibrazioni del turno (non i 15 ms del tocco su una carta) e quante volte il titolo è diventato «Tocca a te». */
const avvisi = (p) => p.evaluate(([ms, turno]) => ({ titolo: document.title, vibra: window.__vibra.filter((x) => x === ms).length, entrate: window.__titoli.filter((t) => t === turno).length }), [VIBRAZIONE, TITOLO_TURNO]);
try {
  const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'tv');
  const anna = await page({ ...devices['Pixel 7'] }, 'anna');
  const bruno = await page({ ...devices['iPhone 13'] }, 'bruno');
  await spiaAvvisi(anna); await spiaAvvisi(bruno, { ios: true });

  step('Inizio: «Come giocate?» con la mano dei tre modi e «Hai un codice?» (08 S4-S5, 09 §4)');
  await anna.goto(srv.url); await anna.waitForSelector('.inizio');
  await shot(anna, '01-inizio');
  // il controllo dei browser troppo vecchi (index.html, backlog 32): Chromium passa e la pagina non è segnata
  assert.deepEqual(await anna.evaluate(() => browserMancano(window)), [], 'Chromium passa il controllo dei browser vecchi');
  assert.equal(await anna.getAttribute('html', 'data-vecchio'), null);
  assert.equal(await anna.locator('#come-giocate').count(), 1);
  for (const m of ['tv', 'telefoni', 'computer']) assert.equal(await anna.locator(`.inizio [data-modo="${m}"]`).count(), 1, `modo ${m}`);
  assert.equal(await anna.locator('.inizio [data-form="codice"] input[name="code"]').count(), 1);
  // con le frecce (telecomando, tastiera) la scelta si sposta senza andare avanti; «Gioca …» segue la scelta
  await anna.focus('.inizio .carta-modo[aria-checked="true"]');
  await anna.keyboard.press('ArrowRight');
  assert.equal(await anna.getAttribute('.inizio .carta-modo[data-modo="telefoni"]', 'aria-checked'), 'true');
  assert.equal(await anna.evaluate(() => document.activeElement?.dataset.modo), 'telefoni', 'il fuoco segue la scelta');
  assert.equal(await anna.getAttribute('.inizio .gioca-modo', 'href'), '#/modo/telefoni');
  assert.equal((await anna.textContent('.inizio .gioca-modo')).trim(), 'Gioca sui telefoni');
  assert.equal(new URL(anna.url()).hash || '#/', '#/', 'con le frecce si resta sull\'Inizio');
  await anna.keyboard.press('ArrowLeft');
  assert.equal(await anna.getAttribute('.inizio .carta-modo[data-modo="tv"]', 'aria-checked'), 'true');
  // le caselle del codice: il campo è uno, le lettere maiuscole compaiono nelle caselle
  await anna.fill('.inizio input[name="code"]', 'ab1c');
  assert.deepEqual(await testi(anna, '.inizio .casella'), ['A', 'B', 'C', '', '']);
  assert.equal(await anna.inputValue('.inizio input[name="code"]'), 'ABC');
  await anna.fill('.inizio input[name="code"]', '');

  step('«Con la TV» → catalogo del modo: Classici prima, poi Natale (S7)');
  await scegliModo(anna, 'tv');
  const scaffali = await testi(anna, '.catalogo .scaffale h2');
  assert.match(scaffali[0], /^Classici/, `primo scaffale: ${scaffali[0]}`);
  assert.ok(scaffali.findIndex((t) => /Natale/.test(t)) > 0, `Natale dopo i Classici: ${scaffali.join(' | ')}`);
  assert.equal(await anna.getAttribute('.catalogo .scaffale .gioco >> nth=0', 'data-game'), 'briscola');
  assert.equal(await anna.locator('.catalogo [data-scaffale="natale"] [data-game="tombola"]').count(), 1);
  await shot(anna, '02-catalogo-tv');

  step('tutti i giochi (#/giochi, per leggere le regole): Classici prima del Natale; scheda del gioco');
  await anna.goto(`${srv.url}/#/giochi`); await anna.waitForSelector('.categoria [data-game="tombola"]');
  const titoli = await testi(anna, '.categoria .titolo-scaffale');
  assert.ok(/^Classici/.test(titoli[0]) && /Natale/.test(titoli[1]), `scaffali: ${titoli.join(' | ')}`);
  await anna.goto(`${srv.url}/#/gioco/briscola`); await anna.waitForSelector('.scheda-gioco [data-act="apri-tavolo"]');
  await shot(anna, '03-scheda');

  step('dal catalogo con la TV: il tocco sulla Briscola apre subito il tavolo (S8); nome; «Collega la TV»');
  await anna.goto(`${srv.url}/#/modo/tv`); await anna.click('[data-apri="briscola"]');
  await anna.fill('input[name="name"]', 'Anna'); await anna.click('[data-form="nome"] button[type="submit"]');
  await anna.waitForSelector('.salotto [data-act="cast"]');
  const code = codiceDi(anna);
  assert.match(code || '', /^[A-HJ-NP-Z]{5}$/, `codice nell'indirizzo: ${anna.url()}`);
  assert.equal(await anna.locator('[data-act="cast"]').count(), 1, 'la TV compare una volta sola (R1)');
  await shot(anna, '04a-tavolo-collega-tv');

  step('trasmissione: senza Chromecast il pulsante spiega le strade; la TV apre la pagina del tavolo e il passo si chiude');
  await anna.click('.salotto [data-act="cast"]');
  await anna.waitForSelector('#aiuto-tv[open]', { timeout: 4000 }).then(() => shot(anna, '04b-aiuto-tv')).catch(() => {});
  if (await anna.locator('#aiuto-tv[open]').count()) await anna.keyboard.press('Escape');
  await tv.goto(`${srv.url}/#/tv/${code}`);
  await tv.waitForSelector('.tv-codice');
  assert.equal((await tv.textContent('.tv-codice')).trim(), code);
  await anna.waitForFunction(() => !document.querySelector('.salotto [data-act="cast"]'), null, { timeout: 3000 });
  assert.match(await nomeTavolo(anna), /TV collegata/);

  step('Bruno entra con il codice e il nome');
  await bruno.goto(`${srv.url}/#/entra`);
  await bruno.fill('input[name="code"]', code.toLowerCase());
  assert.equal((await testi(bruno, '.casella')).join(''), code, 'le caselle mostrano il codice in maiuscolo');
  await bruno.click('[data-form="codice"] button[type="submit"]');
  await bruno.fill('input[name="name"]', 'Bruno'); await bruno.click('[data-form="nome"] button[type="submit"]');
  await bruno.waitForSelector('.salotto');
  await tv.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 2);
  assert.equal(await bruno.locator('[data-act="via"]').count(), 0, 'solo il capotavola dà il via');
  assert.equal(await bruno.locator('[data-act="cast"]').count(), 0, 'l\'ospite non collega la TV');

  step('menu «⋯» del tavolo: il foglio delle regole ha le sezioni (A-6)');
  await anna.click('.salotto-testa [data-act="menu-tavolo"]'); await anna.waitForSelector('#menu-tavolo[open]'); await shot(anna, '04c-menu-tavolo');
  // «Quando tocca a te»: Vibra di base; sull'iPhone (niente navigator.vibrate) la scelta non c'è
  assert.equal(await anna.getAttribute('#menu-tavolo [data-act="silenzioso"][data-val="no"]', 'aria-checked'), 'true', 'di base il telefono vibra');
  assert.equal((await anna.textContent('#menu-tavolo .voce-turno legend')).trim(), 'Quando tocca a te');
  await bruno.click('.salotto-testa [data-act="menu-tavolo"]'); await bruno.waitForSelector('#menu-tavolo[open]');
  assert.equal(await bruno.locator('#menu-tavolo [data-act="silenzioso"]').count(), 0, 'iPhone: niente «Silenzioso», non vibrerebbe comunque');
  await bruno.keyboard.press('Escape'); await bruno.waitForFunction(() => !document.querySelector('dialog[open]'));
  await anna.click('#menu-tavolo [data-act="regole"]'); await anna.waitForSelector('#foglio-regole[open]');
  const foglio = await anna.textContent('#foglio-regole');
  for (const s of ['In breve', 'Da ricordare', 'Punti e fine', 'Varianti', 'Fonti']) assert.ok(foglio.includes(s), `foglio delle regole: ${s}`);
  await shot(anna, '04d-foglio-regole'); await anna.keyboard.press('Escape');
  await anna.waitForFunction(() => !document.querySelector('dialog[open]'));

  step('il capotavola dà il via');
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  await shot(anna, '04-tavolo-telefono'); await tv.waitForSelector('.tv-gioco-fascia h2'); await shot(tv, '05-salotto-tv');
  { // la TV in attesa non scorre: tutto dentro lo schermo, anche la striscia del computer che fa da tavolo
    const fuori = await tv.evaluate(() => [...document.querySelectorAll('.tv-salotto *')].filter((el) => !el.closest('.solo-voce, svg') && el.getClientRects().length && el.getBoundingClientRect().bottom > innerHeight + .5).map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`));
    assert.deepEqual(fuori, [], `TV in attesa: niente esce in basso (${fuori.slice(0, 4).join(', ')})`);
  }
  for (const p of [anna, bruno]) assert.deepEqual(await avvisi(p), { titolo: TITOLO, vibra: 0, entrate: 0 }, 'nel salotto nessun avviso');
  await anna.click('[data-act="via"]');
  await tv.waitForSelector('.bt'); await anna.waitForSelector('.tel-mano [data-play]'); await bruno.waitForSelector('.tel-mano [data-play]');
  step('tocca a te: il titolo «Tocca a te · Tavolata» e una vibrazione sul passaggio del turno, non a ogni disegno (backlog 25)');
  {
    const diTurno = async () => { for (let i = 0; i < 40; i++){ for (const p of [anna, bruno]) if ((await avvisi(p)).titolo === TITOLO_TURNO) return p; await anna.waitForTimeout(100); } return null; };
    const p = await diTurno();
    assert.ok(p, 'a uno dei due tocca: il suo titolo lo dice');
    const altro = p === anna ? bruno : anna;
    assert.match(await p.textContent('.momento'), /Tocca a te/);
    assert.equal((await avvisi(altro)).titolo, TITOLO, 'all\'altro non tocca');
    const prima = await avvisi(anna);
    // ridisegni senza passaggio di turno: il menu «⋯» aperto e chiuso, la TV che si ricollega (uno stato nuovo a tutti)
    await p.click('.tel-menu[data-act="menu-tavolo"]'); await p.waitForSelector('#menu-tavolo[open]');
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    await tv.reload(); await tv.waitForSelector('.bt'); await anna.waitForTimeout(500);
    assert.deepEqual(await avvisi(anna), prima, 'nessuna vibrazione in più sui ridisegni');
    assert.equal(prima.vibra, p === anna ? 1 : 0, 'Anna vibra solo se il primo turno è suo');
    assert.equal(await tv.evaluate(() => document.title), TITOLO, 'la TV non ha un turno');
    // le due schede in secondo piano (si guarda un'altra app): step() e la scena della presa, con i loro setTimeout,
    // vanno avanti lo stesso e il titolo dice sempre di chi è il turno
    await nascondi(anna, true); await nascondi(bruno, true);
    assert.equal(await anna.evaluate(() => document.visibilityState), 'hidden');
    assert.ok(await giocaCarta(p), 'la prima carta della presa');
    await altro.waitForFunction((t) => document.title === t, TITOLO_TURNO, { timeout: 4000 });
    assert.equal((await avvisi(p)).titolo, TITOLO, 'chi ha giocato torna «Tavolata»');
    assert.ok(await giocaCarta(altro), 'la seconda carta chiude la presa');
    await anna.waitForTimeout(300);   // la scena della presa dura 1,5 s: il fotogramma con le mosse non c'è ancora
    for (const q of [anna, bruno]) assert.equal((await avvisi(q)).titolo, TITOLO, 'durante la scena della presa non tocca a nessuno');
    const prende = await diTurno();   // dopo la scena: il fotogramma con il nastro, arrivato con il setTimeout di step()
    assert.ok(prende, 'con le schede nascoste chi prende legge «Tocca a te · Tavolata» nel titolo');
    assert.match(await prende.textContent('.momento'), /Tocca a te/);
    await nascondi(anna, false); await nascondi(bruno, false);
  }
  assert.equal(await tv.locator('[data-play]').count(), 0, 'la TV non mostra mani');
  assert.equal(await anna.locator('.tel-mano [data-play]').count(), 3);

  step('Carla arriva a partita iniziata: «Partita in corso», regole e una sola uscita (A-7, R11)');
  const carla = await page({ ...devices['Pixel 7'] }, 'carla');
  await carla.goto(`${srv.url}/#/t/${code}`); await carla.waitForSelector('.pagina-attesa');
  assert.match(await carla.textContent('.pagina-attesa h1'), /Partita in corso/);
  assert.equal(await carla.locator('.pagina-attesa [data-act="regole"]').count(), 1);
  assert.equal(await carla.locator('.pagina-attesa a[href="#/"]').count(), 1, 'una sola uscita: «Torna all\'inizio» (R11)');
  await carla.fill('input[name="name"]', 'Carla'); await carla.click('[data-form="nome"] button[type="submit"]');
  // chi entrerà: «Entri come», la pedina e il nome con «tu»
  await carla.waitForSelector('.chi-sei .persona.io');
  assert.match(await carla.textContent('.chi-sei'), /Entri come\s*C\s*Carla tu/);
  await shot(carla, '05b-partita-in-corso');

  step('si gioca fino alla fine (un tocco o due per giocare una carta)');
  let shots = 0, zitto = null;
  for (let i = 0; i < 500; i++){
    if (await tv.locator('.tv-fine').count()) break;
    // dopo tre turni Anna sceglie «Silenzioso» dal menu «⋯»: il menu resta aperto, la scelta si ricorda (store.js)
    if (!zitto && (await avvisi(anna)).vibra >= 3){
      const prima = await avvisi(anna);
      assert.equal(prima.vibra, prima.entrate, 'fin qui una vibrazione per ogni «Tocca a te»');
      await anna.click('.tel-menu[data-act="menu-tavolo"]'); await anna.waitForSelector('#menu-tavolo[open]');
      await anna.click('#menu-tavolo [data-act="silenzioso"][data-val="si"]');
      await anna.waitForSelector('#menu-tavolo[open] [data-act="silenzioso"][data-val="si"][aria-checked="true"]');
      await shot(anna, '06a-silenzioso');
      assert.equal(await anna.evaluate(() => localStorage.getItem('tavolata.silenzioso')), '1');
      await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
      zitto = await avvisi(anna);
    }
    for (const p of [anna, bruno]){
      if (await giocaCarta(p)){
        if (shots === 2){
          await shot(p, '06-mano-telefono'); await tv.waitForTimeout(120); await shot(tv, '07-tavolo-tv');
          // valutazione dopo l'unione, 9 e 16: la presa al centro copriva la pillola «carte prese» di Bruno
          const coperti = await tv.evaluate(copertiDaCarte, '.tv-tavolo');
          assert.deepEqual(coperti, [], `sulla TV nessuna carta copre nomi, pedine e contatori: ${coperti.join(' · ')}`);
        }
        shots++;
      }
    }
    await tv.waitForTimeout(160);
  }
  await tv.waitForSelector('.tv-fine', { timeout: 40000 });
  { // una vibrazione per ogni volta che il titolo è diventato «Tocca a te», mai di più; sull'iPhone solo il titolo
    await anna.waitForSelector('.tel-fine'); await bruno.waitForSelector('.tel-fine');
    const a = await avvisi(anna), b = await avvisi(bruno);
    console.log(`  Anna: ${zitto?.vibra} vibrazioni in ${zitto?.entrate} turni, poi «Silenzioso»: ${a.entrate - zitto?.entrate} turni senza vibrare; Bruno (iPhone): ${b.entrate} volte «Tocca a te»`);
    assert.ok(zitto, 'Anna ha scelto «Silenzioso» a partita in corso');
    assert.ok(a.entrate > zitto.entrate, 'altri turni di Anna dopo «Silenzioso»: il titolo cambia ancora');
    assert.equal(a.vibra, zitto.vibra, 'nessuna vibrazione dopo «Silenzioso»');
    assert.ok(b.entrate >= 3 && b.vibra === 0, `Bruno: ${b.entrate} turni, nessuna vibrazione e nessun errore`);
    for (const x of [a, b]) assert.equal(x.titolo, TITOLO, 'a partita finita il titolo torna «Tavolata»');
  }
  // ogni riga della fine: l'icona, il numero e la parola («75 punti», valoreFine di frasi.js); si sommano i numeri
  const points = await tv.$$eval('.fine-punti .fine-n', (els) => els.map((e) => Number(e.textContent)));
  assert.equal(points.length, 2, `due righe con i punti (${points.length})`);
  assert.equal(points.reduce((a, b) => a + b, 0), 120, 'i punti in tutto sono 120');
  assert.ok((await tv.$$eval('.fine-punti .fine-valore', (els) => els.map((e) => e.textContent.trim()))).every((t) => /(^|\s)\d+ punt[oi]$/.test(t)), 'accanto al numero la parola «punti»');
  await shot(tv, '08-fine-tv'); await anna.waitForSelector('.tel-fine'); await shot(anna, '09-fine-telefono');
  // chi aspetta entra al tavolo già alla fine, senza posto: «Ti siedi alla prossima partita»
  await carla.waitForFunction(() => /Ti siedi alla prossima partita/.test(document.body.textContent), null, { timeout: 3000 });
  await shot(carla, '09b-aspetta-di-sedersi');

  step('rientro: Bruno ricarica la pagina e ritrova il suo posto');
  await bruno.reload(); await bruno.waitForSelector('.tel-fine');

  step('«Cambia gioco» dalla fine: Carla si siede da sola entro 2 s, senza ricaricare (A-7); il foglio dei giochi (S27)');
  const t7 = Date.now();
  await anna.click('.tel-fine [data-act="cambia-gioco"]');   // la fine manda cambia-gioco (B2): il foglio dei giochi
  await anna.waitForSelector('#foglio-giochi[open] [data-act="gioco"][data-id="tombola"]');
  await shot(anna, '09c-cambia-gioco');
  await anna.click('#foglio-giochi [data-act="gioco"][data-id="tombola"]');
  await anna.waitForFunction(() => /Tombola/.test(document.querySelector('.salotto')?.textContent || ''));
  await carla.waitForSelector('.salotto', { timeout: 2000 });
  console.log(`  Carla seduta in ${Date.now() - t7} ms`);

  step('tombola: il banco estrae');
  await anna.waitForSelector('[data-act="via"]:not([disabled])'); await anna.click('[data-act="via"]');
  await anna.waitForSelector('[data-act="estrai"]'); await bruno.waitForSelector('.cartella');
  assert.equal(await bruno.locator('[data-act="estrai"]').count(), 0);
  for (let i = 0; i < 24; i++){ await anna.click('[data-act="estrai"]'); await anna.waitForTimeout(40); }
  await tv.waitForFunction(() => document.querySelectorAll('.tb-n.uscito').length === 24);
  await shot(tv, '10-tombola-tv'); await shot(bruno, '11-tombola-telefono');
  for (let i = 0; i < 70; i++){ if (await anna.locator('[data-act="estrai"]').count() === 0) break; await anna.click('[data-act="estrai"]'); await anna.waitForTimeout(25); }
  await tv.waitForSelector('.tv-fine'); await shot(tv, '12-tombola-fine');

  step('Anna, capotavola, lascia il tavolo dal salotto: è all\'inizio; Bruno diventa capotavola entro 2 s (A-4)');
  // dalla fine si torna al tavolo con «Cambia gioco» (B2): il foglio dei giochi, poi Briscola
  await anna.click('.tel-fine [data-act="cambia-gioco"]');
  await anna.waitForSelector('#foglio-giochi[open] [data-act="gioco"][data-id="briscola"]');
  await anna.click('#foglio-giochi [data-act="gioco"][data-id="briscola"]'); await anna.waitForSelector('.salotto');
  await anna.click('.salotto-testa [data-act="esci"]'); await anna.waitForSelector('#conferma[open]'); await shot(anna, '13a-lascia-conferma');
  await anna.click('#conferma [data-act="conferma-si"]');
  const t4 = Date.now();
  await anna.waitForSelector('.inizio', { timeout: 3000 });
  assert.equal(new URL(anna.url()).hash || '#/', '#/');
  await bruno.waitForSelector('.salotto [data-act="via"]', { timeout: 2000 });   // solo il capotavola dà il via
  console.log(`  Bruno capotavola in ${Date.now() - t4} ms`);
  assert.ok(!(await anna.textContent('.inizio')).includes(code), 'il tavolo lasciato non si propone più');

  step('da soli contro il computer: Inizio → «Da solo» → Briscola → «Inizia» (S9, A-3)');
  const solo = await page({ ...devices['Pixel 7'] }, 'solo');
  await spiaAvvisi(solo);
  await solo.goto(srv.url); await solo.waitForSelector('.inizio');
  await scegliModo(solo, 'computer');
  assert.equal(await solo.locator('.catalogo [data-game="tombola"]').count(), 0, 'contro il computer solo i giochi con il computer');
  await solo.click('.catalogo [data-game="briscola"]'); await solo.waitForSelector('[data-form="computer"]');
  await solo.click('[data-act="livello"][data-val="bravo"]');
  if (await solo.locator('[data-form="computer"] input[name="name"]').count()) await solo.fill('[data-form="computer"] input[name="name"]', 'Dario');
  await shot(solo, '13b-computer');
  const t3 = Date.now();
  await solo.click('[data-form="computer"] button[type="submit"]');
  await solo.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
  console.log(`  mano in ${Date.now() - t3} ms`);
  for (let i = 0; i < 600; i++){
    if (await solo.locator('.tel-fine').count()) break;
    await giocaCarta(solo);
    await solo.waitForTimeout(250);
  }
  await solo.waitForSelector('.tel-fine', { timeout: 20000 }); await shot(solo, '13-solo-fine');
  { // contro il solo computer (che gioca dopo 1,1 s) non si aspetta nessuno: il titolo dice il turno, il telefono non vibra
    const x = await avvisi(solo);
    console.log(`  da solo: ${x.vibra} vibrazioni, ${x.entrate} volte «Tocca a te»`);
    assert.ok(x.entrate >= 3 && x.vibra === 0, `da solo: ${x.vibra} vibrazioni per ${x.entrate} turni`);
  }

  step('«Rivedi i suggerimenti» (Come funziona): la mano disegnata torna subito, senza ricaricare la pagina');
  const aiuti = () => solo.evaluate(() => Object.keys(localStorage).filter((k) => /^tavolata\.(aiuto\.|intro|giocato\.)/.test(k)).sort());
  const nuovaPartita = async () => {
    await solo.evaluate(() => { location.hash = '#/gioco/briscola/computer'; }); await solo.waitForSelector('[data-form="computer"]');
    await solo.click('[data-form="computer"] button[type="submit"]'); await solo.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
  };
  await nuovaPartita();   // fermi sulla mano: la mano disegnata compare una volta e si ricorda
  await solo.waitForSelector('.gesti-aiuto .gesti-mano', { timeout: 4000 });
  await solo.waitForSelector('.gesti-aiuto', { state: 'detached', timeout: 5000 });
  assert.deepEqual(await aiuti(), ['tavolata.aiuto.trascina', 'tavolata.giocato.briscola', 'tavolata.intro'], 'aiuti già visti');
  await solo.evaluate(() => { location.hash = '#/come'; });
  await solo.click('[data-act="rivedi-aiuti"]'); await solo.waitForSelector('[data-k="aiuti-ok"]:not([hidden])');
  assert.match(await solo.textContent('[data-k="aiuti-ok"]'), /torna la mano che mostra come trascinare le carte/);
  assert.deepEqual(await aiuti(), ['tavolata.giocato.briscola', 'tavolata.intro'], 'si dimentica solo la mano; i ricordi della prima partita restano');
  await nuovaPartita();
  await solo.waitForSelector('.gesti-aiuto .gesti-mano', { timeout: 4000 });   // la mano disegnata torna nella stessa pagina

  step('browser troppo vecchio (senza Array.prototype.at, come Chromium 85-91): l\'avviso al posto della pagina');
  const vecchio = await page({ ...devices['Pixel 7'] }, 'vecchio');
  await vecchio.context().addInitScript(() => { delete Array.prototype.at; });
  await vecchio.goto(srv.url); await vecchio.waitForSelector('.vecchio');
  assert.equal(await vecchio.getAttribute('html', 'data-vecchio'), 'at');
  assert.equal((await vecchio.textContent('.vecchio h1')).trim(), 'Browser troppo vecchio');
  await vecchio.waitForTimeout(300);
  assert.equal(await vecchio.locator('.inizio').count(), 0, 'main.js non disegna sopra l\'avviso');
  await shot(vecchio, '14-browser-vecchio');
  await vecchio.goto(`${srv.url}/#/tv/ABCDE`); await vecchio.reload(); await vecchio.waitForSelector('.vecchio');
  assert.match(await vecchio.textContent('.vecchio'), /questa TV/);

  step('sul computer niente «Silenzioso» (non vibra); il tavolo sparito mentre tocca a te: il titolo torna «Tavolata»');
  {
    const pc = await page({ viewport: { width: 1366, height: 768 } }, 'pc');
    await spiaAvvisi(pc);
    assert.equal(await pc.evaluate(() => typeof navigator.vibrate === 'function' && !matchMedia('(pointer: coarse)').matches), true, 'Chrome sul computer ha navigator.vibrate, ma niente dito');
    await pc.goto(`${srv.url}/#/gioco/briscola/computer`); await pc.waitForSelector('[data-form="computer"]');
    if (await pc.locator('[data-form="computer"] input[name="name"]').count()) await pc.fill('[data-form="computer"] input[name="name"]', 'Elena');
    await pc.click('[data-form="computer"] button[type="submit"]'); await pc.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
    await pc.click('.tel-menu[data-act="menu-tavolo"]'); await pc.waitForSelector('#menu-tavolo[open]');
    assert.equal(await pc.locator('#menu-tavolo .voce-turno, #menu-tavolo [data-act="silenzioso"]').count(), 0, 'computer: niente «Quando tocca a te»');
    await pc.keyboard.press('Escape'); await pc.waitForFunction(() => !document.querySelector('dialog[open]'));
    await pc.waitForFunction((t) => document.title === t, TITOLO_TURNO, { timeout: 6000 });
    // il tavolo non c'è più (come dopo 6 ore senza nessuno): net.js riceve 404 «non-trovato», la pagina lo dice
    const codicePc = codiceDi(pc), r = srv.tables.get(codicePc);
    assert.ok(r, `il tavolo ${codicePc} è sul server di sviluppo`);
    clearTimeout(r.timer); srv.tables.delete(codicePc);
    for (const c of r.conns) c.ws.terminate();
    await pc.waitForSelector('text=Tavolo non trovato', { timeout: 10000 });
    assert.equal(await pc.evaluate(() => document.title), TITOLO, 'il titolo non dice più «Tocca a te» per un tavolo che non c\'è');
    assert.equal((await avvisi(pc)).vibra, 0, 'il computer non ha mai chiesto di vibrare');
    await shot(pc, '15-pc-tavolo-sparito');
  }

  step('tavolo inesistente');
  await solo.goto(`${srv.url}/#/t/ZZZZZ`); await solo.reload(); await solo.waitForSelector('text=Tavolo non trovato');

  const real = errors.filter((e) => !/WebSocket connection|404|Failed to load resource/.test(e));
  assert.deepEqual(real, [], 'nessun errore nelle pagine');
  console.log('OK: Gaming Hub, prova nel browser superata');
} finally { await browser.close(); await srv.close(); }
