// Prova nel browser (L1) del Gaming Hub sui percorsi della Home ripensata del 07/12: l'Inizio è un benvenuto con «Gioca»;
// «Gioca» porta a «Scegli il gioco» (Classici prima, poi Natale) e il tocco sul gioco apre «Con gli amici» o «Contro il
// computer» (studio «Dove e contro chi» del 07/12: il tavolo è l'unico posto dove si prepara la partita). Una TV
// (la pagina che si trasmette) e due telefoni giocano una briscola intera mentre una terza persona arriva a partita
// iniziata e si siede dopo; poi «Cambia gioco» (S27) porta alla tombola, il capotavola lascia il tavolo, e una partita
// da soli contro il computer dal catalogo del modo (S9). Al tavolo di casa (backlog #6 passo 1, #13, #14, #15): il nome
// con un tocco, «Nonna 2», «Cambia», «Computer» sul posto vuoto e i giochi che vanno con chi c'è, il computer che si
// riconosce e chi si è scollegato, sull'altro telefono e sulla TV. In partita: «Ti avvisa quando tocca a te» (backlog
// 25), con navigator.vibrate finto che conta le vibrazioni, il titolo della pagina e «Silenzioso» nel menu «⋯».
// Posti (backlog 3 e 11): Briscola a 4 con due telefoni e due computer, i telefoni in coppia («Noi» e «Loro», la TV,
// «Scambia»); un telefono si chiude, il telefono nuovo trova «Eri seduto qui?», il capotavola conferma e si gioca.
// Uso: npm run e2e:hub (costruisce le pagine, avvia il server di sviluppo, salva gli screenshot in tools/e2e/out/).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { GAMES } from '../../games/index.js';
import { seatsAllowed } from '../../packages/engine/src/match.js';
import { copertiDaCarte } from './lib/misure.mjs';
import { TITOLO, TITOLO_TURNO, VIBRAZIONE } from '../../apps/hub/src/turno.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(playwright);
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
  // briscola al meglio di 3 (scelta di base): fra le smazzate chi dà le carte tocca «Dai le carte»
  const avanti = p.locator('[data-act="avanti"]');
  if (await avanti.count()){ await avanti.first().click({ timeout: 1000 }).catch(() => {}); return true; }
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
/** Inizio → «Tutti i giochi» → «Scegli il gioco» (sito dei giochi di Natale, 22/12). */
async function vaiAiGiochi(p){
  await p.click('.inizio .tutti-giochi[href="#/gioca"]');
  await p.waitForSelector('.catalogo .scaffale');
}
/** Nel catalogo: il tocco sul gioco apre il foglio, poi «Con gli amici» (amici) o «Contro il computer» (computer). */
async function giocaA(p, id, modo){
  await p.click(`.catalogo [data-apri="${id}"]`);
  await p.click(`#foglio-modi [data-act="modo-gioco"][data-modo="${modo}"]`);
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

  step('Inizio: il benvenuto con «Gioca» e «Hai un codice?» (Home ripensata del 07/12)');
  await anna.goto(srv.url); await anna.waitForSelector('.inizio');
  await shot(anna, '01-inizio');
  // il controllo dei browser troppo vecchi (index.html, backlog 32): Chromium passa e la pagina non è segnata
  assert.deepEqual(await anna.evaluate(() => browserMancano(window)), [], 'Chromium passa il controllo dei browser vecchi');
  assert.equal(await anna.getAttribute('html', 'data-vecchio'), null);
  assert.equal(await anna.locator('.inizio .carta-modo').count(), 0, 'niente mano dei modi');
  assert.equal(await anna.locator('.inizio .modi-icone').count(), 0, 'niente icone dei modi (studio «Dove e contro chi»)');
  const feste = await anna.evaluate(() => document.documentElement.dataset.stagione === 'feste');   // 1° dicembre - 6 gennaio
  assert.match(await anna.title(), /^Desco · /);
  assert.equal((await anna.textContent('.inizio .gioca-home')).trim(), feste ? 'Gioca ora' : 'Inizia a giocare');
  assert.equal(await anna.locator('.inizio .griglia-locandine .con-locandina').count(), 11, 'i giochi di Natale sono già sull\'Inizio');
  // nella prima schermata, sopra i giochi, al massimo 30 parole visibili: sotto il marchio
  // niente promessa sotto il marchio (non decisa dall'utente) e niente «Usa come tavolo», che è per gli schermi grandi (voce 5)
  assert.equal(await anna.locator('.inizio .inizio-promessa').count(), 0, 'nessuna promessa sotto il marchio');
  assert.equal(await anna.locator('.inizio [data-act="schermo-tavolo"]').isVisible(), false, '«Usa come tavolo» non c\'è sul telefono');
  const paroleInizio = await anna.evaluate(() => {
    const vis = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false; } return el.getClientRects().length > 0; };
    const out = [], walk = document.createTreeWalker(document.querySelector('.inizio'), NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()){ const el = n.parentElement; if (n.textContent.trim() && el && !el.closest('svg, .solo-voce, .vetrina, .striscia, .come-inizio, .perche, .modi-giocare, .invito-leghe, .piede-inizio') && vis(el)) out.push(n.textContent); }
    return out.join(' ').match(/\p{L}[\p{L}'’]*/gu) || [];
  });
  assert.ok(paroleInizio.length <= 40, `Inizio sul telefono: ${paroleInizio.length} parole (tetto 40 dalla testata nuova, G33, sopra i giochi): ${paroleInizio.join(' ')}`);
  // chi è invitato: «Ho un codice» porta alle cinque caselle
  await anna.click('.inizio .ho-codice'); await anna.waitForSelector('.entra [data-form="codice"]');
  // le caselle del codice: il campo è uno, le lettere maiuscole compaiono nelle caselle
  await anna.fill('.entra input[name="code"]', 'ab1c');
  assert.deepEqual(await testi(anna, '.entra .casella'), ['A', 'B', 'C', '', '']);
  assert.equal(await anna.inputValue('.entra input[name="code"]'), 'ABC');
  await anna.fill('.entra input[name="code"]', '');
  await anna.click('.entra .barra [aria-label="Indietro"]'); await anna.waitForSelector('.inizio');

  step('«Tutti i giochi» → «Scegli il gioco»: nelle feste il Natale prima, nel resto dell\'anno i Classici');
  await vaiAiGiochi(anna);
  const scaffali = await testi(anna, '.catalogo .scaffale h2');
  assert.match(scaffali[0], feste ? /Natale/ : /^Classici/, `primo scaffale: ${scaffali.join(' | ')}`);
  assert.equal(await anna.getAttribute('.catalogo .scaffale .gioco >> nth=0', 'data-game'), feste ? 'tombola' : 'briscola');
  assert.equal(await anna.locator('.catalogo [data-scaffale="natale"] [data-game="tombola"]').count(), 1);
  await shot(anna, '02-catalogo-tv');

  step('gli indirizzi di prima (#/giochi, #/giochi/natale) portano al catalogo; scheda del gioco');
  await anna.goto(`${srv.url}/#/giochi/natale`); await anna.waitForSelector('.catalogo[data-filtro="natale"] [data-game="tombola"]');
  assert.equal(await anna.locator('.catalogo .gioco:visible').count(), 11);
  await anna.goto(`${srv.url}/#/gioco/briscola`); await anna.waitForSelector('.scheda-gioco [data-act="scegli-modo"]');
  await shot(anna, '03-scheda');

  step('«Scegli il gioco» → Briscola → «Con gli amici» apre il tavolo; nome; il codice piccolo in alto, «Dove si vede il tavolo»');
  await anna.goto(`${srv.url}/#/gioca`); await giocaA(anna, 'briscola', 'amici');
  await anna.fill('input[name="name"]', 'Anna'); await anna.click('[data-form="nome"] button[type="submit"]');
  await anna.waitForSelector('.salotto .dove-tavolo');
  const code = codiceDi(anna);
  assert.match(code || '', /^[A-HJ-NP-Z]{5}$/, `codice nell'indirizzo: ${anna.url()}`);
  assert.equal((await anna.textContent('.salotto .testa-codice b')).trim(), code, 'il codice piccolo in alto');
  assert.equal(await anna.locator('.salotto [data-act="cast"], .salotto .pannello-codice').count(), 0, 'niente «Collega la TV» a parte e niente riquadro del QR');
  assert.equal(await anna.getAttribute('.salotto [data-act="dove"][data-val="telefono"]', 'aria-checked'), 'true', 'di base il tavolo si vede su questo telefono');
  assert.equal(await anna.locator('.salotto .posto-riga.libero.con-scelte').count(), 2, 'due posti vuoti con «Invita» e «Computer»');
  await shot(anna, '04a-tavolo-amici');

  step('«Dove si vede il tavolo» → «TV»: senza Chromecast l\'aiuto spiega le strade; la TV apre la pagina del tavolo, «TV collegata»');
  await anna.click('.salotto [data-act="dove"][data-val="tv"]');
  await anna.waitForSelector('#aiuto-tv[open]', { timeout: 4000 }).then(() => shot(anna, '04b-aiuto-tv')).catch(() => {});
  if (await anna.locator('#aiuto-tv[open]').count()) await anna.keyboard.press('Escape');
  assert.equal(await anna.locator('.salotto .pillola.da-collegare').count(), 1, 'la TV scelta, non ancora collegata');
  await tv.goto(`${srv.url}/#/tv/${code}`);
  await tv.waitForSelector('.tv-codice');
  assert.equal((await tv.textContent('.tv-codice')).trim(), code);
  await anna.waitForFunction(() => /TV collegata/.test(document.querySelector('.salotto .dove-tavolo [data-val="tv"]')?.textContent || ''), null, { timeout: 3000 });
  assert.equal(await anna.locator('.salotto .pillola.da-collegare').count(), 0);

  step('Bruno entra con il codice e il nome');
  await bruno.goto(`${srv.url}/#/entra`);
  await bruno.fill('input[name="code"]', code.toLowerCase());
  assert.equal((await testi(bruno, '.casella')).join(''), code, 'le caselle mostrano il codice in maiuscolo');
  await bruno.click('[data-form="codice"] button[type="submit"]');
  await bruno.fill('input[name="name"]', 'Bruno'); await bruno.click('[data-form="nome"] button[type="submit"]');
  await bruno.waitForSelector('.salotto');
  await tv.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 2);
  assert.equal(await bruno.locator('[data-act="via"]').count(), 0, 'solo il capotavola dà il via');
  assert.equal(await bruno.locator('[data-act="cast"], [data-act="dove"]').count(), 0, 'l\'ospite non collega la TV');

  step('G14: chi sei al tavolo (animale e colore) e una reazione di Bruno sulla TV, vicino alla sua pedina');
  await bruno.click('.salotto [data-act="cambia-nome"]'); await bruno.waitForSelector('#foglio-nome[open] .griglia-animali');
  assert.equal(await bruno.locator('#foglio-nome [data-act="animale"]').count(), 24, '24 animali');
  await bruno.click('#foglio-nome [data-act="animale"][data-id="gufo"]');
  await bruno.click('#foglio-nome [data-act="colore"][data-val="5"]');
  await shot(bruno, '04f-chi-sei');
  await bruno.keyboard.press('Escape');
  await tv.waitForFunction(() => /gufo|<svg class="animale"/.test(document.querySelector('.tv-seduti')?.innerHTML || '') && document.querySelectorAll('.tv-seduti svg.animale').length >= 1, null, { timeout: 4000 });
  await bruno.click('.salotto-testa [data-act="menu-tavolo"]'); await bruno.waitForSelector('#menu-tavolo[open] [data-act="reazioni"]');
  await bruno.click('#menu-tavolo [data-act="reazioni"]'); await bruno.waitForSelector('#foglio-reazioni[open]');
  assert.equal(await bruno.locator('#foglio-reazioni [data-act="reazione"]').count(), 12, 'sei facce e sei frasi');
  await bruno.click('#foglio-reazioni [data-act="reazione"][data-r="ciao"]');
  await tv.waitForSelector('.nuvolette .nuvola', { timeout: 3000 });
  assert.match(await tv.textContent('.nuvolette .nuvola'), /Ciao a tutti!/);
  await shot(tv, '04g-reazione-tv');
  await tv.waitForFunction(() => !document.querySelector('.nuvolette .nuvola'), null, { timeout: 4000 });

  step('menu «⋯» del tavolo: il foglio delle regole ha le sezioni (A-6)');
  await anna.click('.salotto-testa [data-act="menu-tavolo"]'); await anna.waitForSelector('#menu-tavolo[open]'); await shot(anna, '04c-menu-tavolo');
  // «Quando tocca a te»: Vibra di base; sull'iPhone (niente navigator.vibrate) la scelta non c'è
  assert.equal(await anna.getAttribute('#menu-tavolo .interruttore[data-act="silenzioso"]', 'aria-checked'), 'true', 'di base il telefono vibra (interruttore acceso)');
  assert.equal((await anna.textContent('#menu-tavolo .voce-turno .riga-nome')).trim(), 'Vibra al tuo turno');
  await bruno.click('.salotto-testa [data-act="menu-tavolo"]'); await bruno.waitForSelector('#menu-tavolo[open]');
  assert.equal(await bruno.locator('#menu-tavolo [data-act="silenzioso"]').count(), 0, 'iPhone: niente «Silenzioso», non vibrerebbe comunque');
  await bruno.keyboard.press('Escape'); await bruno.waitForFunction(() => !document.querySelector('dialog[open]'));
  // nel salotto «Regole» sta sul tavolo, non anche nel menu (ridondanze, 07/12)
  assert.equal(await anna.locator('#menu-tavolo [data-act="regole"]').count(), 0);
  await anna.keyboard.press('Escape'); await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
  await bruno.click('.salotto .sezione-azione[data-act="regole"]'); await bruno.waitForSelector('#foglio-regole[open]');
  const foglio = await bruno.textContent('#foglio-regole');
  for (const s of ['Da ricordare', 'Come si gioca', 'I punti', 'Punti e fine', 'Varianti', 'Fonti']) assert.ok(foglio.includes(s), `foglio delle regole: ${s}`);
  // il testo completo è nelle sezioni che si aprono: chiuse all'inizio, un tocco le apre
  assert.equal(await bruno.locator('#foglio-regole details[open]').count(), 0, 'sezioni chiuse all’inizio');
  await bruno.locator('#foglio-regole details.regole-sezione summary').first().click();
  assert.equal(await bruno.locator('#foglio-regole details.regole-sezione[open] .regole-corpo').count(), 1, 'un tocco apre la sezione');
  await bruno.locator('#foglio-regole details.regole-sezione summary').first().click();
  await shot(bruno, '04d-foglio-regole'); await bruno.keyboard.press('Escape');
  await bruno.waitForFunction(() => !document.querySelector('dialog[open]'));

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
  step('tocca a te: il titolo «Tocca a te · Desco» e una vibrazione sul passaggio del turno, non a ogni disegno (backlog 25)');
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
    assert.equal((await avvisi(p)).titolo, TITOLO, 'chi ha giocato torna «Desco»');
    assert.ok(await giocaCarta(altro), 'la seconda carta chiude la presa');
    // dal 07/12 niente «Annulla»: la carta parte subito e per chi ha giocato non tocca già più
    assert.equal((await avvisi(altro)).titolo, TITOLO, 'chi chiude la presa torna «Desco»');
    await anna.waitForTimeout(300);   // la scena della presa dura 1,5 s: il fotogramma con le mosse non c'è ancora
    for (const q of [anna, bruno]) assert.equal((await avvisi(q)).titolo, TITOLO, 'durante la scena della presa non tocca a nessuno');
    const prende = await diTurno();   // dopo la scena: il fotogramma con il nastro, arrivato con il setTimeout di step()
    assert.ok(prende, 'con le schede nascoste chi prende legge «Tocca a te · Desco» nel titolo');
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
      await anna.click('#menu-tavolo .interruttore[data-act="silenzioso"]');
      await anna.waitForSelector('#menu-tavolo[open] .interruttore[data-act="silenzioso"][aria-checked="false"]');
      await shot(anna, '06a-silenzioso');
      assert.equal(await anna.evaluate(() => localStorage.getItem('desco.silenzioso')), '1');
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
    for (const x of [a, b]) assert.equal(x.titolo, TITOLO, 'a partita finita il titolo torna «Desco»');
  }
  // ogni riga della fine: l'icona, il numero e la parola («75 punti», valoreFine di frasi.js); si sommano i numeri
  const points = await tv.$$eval('.fine-punti .fine-n', (els) => els.map((e) => Number(e.textContent)));
  assert.equal(points.length, 2, `due righe con i punti (${points.length})`);
  // al meglio di 3 (scelta di base, 06/12): la fine conta le smazzate vinte, chi vince ne ha 2 (le carte di ogni
  // smazzata, 120 punti in tutto, le contano le prove del motore in test/games/briscola.test.mjs)
  assert.equal(Math.max(...points), 2, `al meglio di 3: chi vince ha 2 smazzate (${points})`);
  assert.ok(points.reduce((a, b) => a + b, 0) <= 3, `al più 3 smazzate (${points})`);
  assert.ok((await tv.$$eval('.fine-punti .fine-valore', (els) => els.map((e) => e.textContent.trim()))).every((t) => /(^|\s)\d+ smazzat[ae]$/.test(t)), 'accanto al numero la parola «smazzate»');
  await shot(tv, '08-fine-tv'); await anna.waitForSelector('.tel-fine'); await shot(anna, '09-fine-telefono');
  // chi aspetta entra al tavolo già alla fine, senza posto: «Entri alla prossima partita.»
  await carla.waitForFunction(() => /Entrerai alla prossima partita./.test(document.body.textContent), null, { timeout: 3000 });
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

  // dal 20/12/2026 i numeri escono da soli. Il tavolo gira in questo stesso programma: qui si accorcia solo l'attesa tra un
  // numero e l'altro (7 secondi: una tombola vera dura una decina di minuti), le regole restano quelle vere
  step('tombola: i numeri escono da soli, nessuno ha un pulsante per estrarre, fino alla fine');
  const tombola = GAMES.tombola.rules, daSola = tombola.automatica;
  tombola.automatica = (s) => { const x = daSola(s); return x && { ...x, ms: 120 }; };
  await anna.waitForSelector('[data-act="via"]:not([disabled])'); await anna.click('[data-act="via"]');
  await bruno.waitForSelector('.cartella');
  await tv.waitForFunction(() => document.querySelectorAll('.tb-n.uscito').length >= 24, null, { timeout: 60_000 });
  for (const p of [anna, bruno, tv]) assert.equal(await p.locator('[data-act="estrai"]').count(), 0);
  await shot(tv, '10-tombola-tv'); await shot(bruno, '11-tombola-telefono');
  await tv.waitForSelector('.tv-fine', { timeout: 90_000 });
  tombola.automatica = daSola;
  await shot(tv, '12-tombola-fine');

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

  step('«A distanza» è il link dell\'invito: dal posto vuoto «Invita» apre il foglio (QR e codice, «Invia il link»); la volta dopo «Ultima volta»');
  {
    const lontano = await page({ ...devices['Pixel 7'] }, 'lontano');
    await lontano.goto(`${srv.url}/#/gioca`); await lontano.waitForSelector('.catalogo .scaffale');
    await giocaA(lontano, 'scopa', 'amici');
    await lontano.fill('input[name="name"]', 'Zia'); await lontano.click('[data-form="nome"] button[type="submit"]');
    await lontano.click('.salotto .posto-riga.libero [data-act="invita"] >> nth=0');
    await lontano.waitForSelector('#foglio-invita[open] .invita-qr');
    assert.match(await lontano.textContent('#foglio-invita'), /Per chi è qui[\s\S]*Per chi è lontano[\s\S]*Invia il link/);
    await shot(lontano, '12c-invita');
    await lontano.keyboard.press('Escape');
    await lontano.goto(`${srv.url}/#/gioca`); await lontano.click('.catalogo [data-apri="scopa"]');
    assert.equal(await lontano.getAttribute('#foglio-modi .segnato', 'data-modo'), 'amici', 'la scelta dell\'ultima volta per la Scopa');
    assert.equal((await lontano.textContent('#foglio-modi .segnato .modo-segno')).trim(), 'Ultima volta');
    await lontano.context().close();
  }

  step('da soli contro il computer: Inizio → «Gioca» → Briscola → «Contro il computer» → il tavolo con il computer → «Via!»');
  const solo = await page({ ...devices['Pixel 7'] }, 'solo');
  await spiaAvvisi(solo);
  await solo.goto(srv.url); await solo.waitForSelector('.inizio');
  await vaiAiGiochi(solo);
  // la Tombola contro il computer c'è (07/12); Mercante in fiera no, con il motivo
  await solo.click('.catalogo [data-apri="tombola"]');
  assert.equal(await solo.locator('#foglio-modi button[data-modo="computer"]').isDisabled(), false, 'Tombola: contro il computer');
  await solo.keyboard.press('Escape'); await solo.waitForFunction(() => !document.querySelector('dialog[open]'));
  await solo.click('.catalogo [data-apri="mercante-in-rete"]');
  assert.equal(await solo.locator('#foglio-modi button[data-modo="computer"]').isDisabled(), true, 'Mercante in fiera: contro il computer spento');
  assert.match(await solo.textContent('#foglio-modi button[data-modo="computer"]'), /Almeno 3 persone/);
  await solo.keyboard.press('Escape'); await solo.waitForFunction(() => !document.querySelector('dialog[open]'));
  await giocaA(solo, 'briscola', 'computer');
  await solo.fill('input[name="name"]', 'Dario'); await solo.click('[data-form="nome"] button[type="submit"]');
  await solo.waitForSelector('.salotto .chip-livello');
  assert.equal(await solo.locator('.salotto .testa-codice, .salotto [data-act="invita"]').count(), 0, 'contro il computer niente codice e niente inviti');
  // il livello: si tocca il computer seduto
  await solo.click('.salotto .chip-livello'); await solo.waitForSelector('#foglio-computer[open] [data-act="bot-livello"][data-val="bravo"]');
  await shot(solo, '13b-livello');
  await solo.click('#foglio-computer [data-act="bot-livello"][data-val="bravo"]');
  await solo.waitForSelector('#foglio-computer [data-val="bravo"][aria-checked="true"]');
  await solo.click('#foglio-computer form[method="dialog"] button'); await solo.waitForFunction(() => !document.querySelector('dialog[open]'));
  assert.equal((await solo.textContent('.salotto .chip-livello')).trim(), 'Esperto');
  await shot(solo, '13c-tavolo-computer');
  const t3 = Date.now();
  await solo.click('.salotto [data-act="via"]');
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
  const aiuti = () => solo.evaluate(() => Object.keys(localStorage).filter((k) => /^desco\.(aiuto\.|intro|giocato\.)/.test(k)).sort());
  // la rotta di prima (#/gioco/<id>/computer, per i link) apre il tavolo contro il computer
  const nuovaPartita = async () => {
    await solo.evaluate(() => { location.hash = '#/gioco/briscola/computer'; }); await solo.waitForSelector('.salotto [data-act="via"]:not([disabled])');
    assert.equal((await solo.textContent('.salotto .chip-livello')).trim(), 'Esperto', 'il livello dell\'ultima volta');
    await solo.click('.salotto [data-act="via"]'); await solo.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
  };
  // nella partita di prima, giocata a tocchi veloci, la mano può essere già comparsa o no (700 ms senza gesti):
  // si parte come chi non l'ha mai vista, così il passo non dipende dai tempi. Il ricordo sta anche in memoria
  // (ricordo di store.js, per i browser senza localStorage): dopo averlo tolto si ricarica la pagina
  const giaVista = await solo.evaluate(() => { const v = localStorage.getItem('desco.aiuto.trascina'); localStorage.removeItem('desco.aiuto.trascina'); return v; });
  console.log(`  mano disegnata già vista nella partita di prima: ${giaVista ? 'sì' : 'no'}`);
  await solo.reload();
  await nuovaPartita();   // fermi sulla mano: la mano disegnata compare una volta e si ricorda
  await solo.waitForSelector('.gesti-aiuto .gesti-mano', { timeout: 4000 });
  await solo.waitForSelector('.gesti-aiuto', { state: 'detached', timeout: 5000 });
  await solo.waitForTimeout(1500);
  assert.equal(await solo.locator('.gesti-aiuto').count(), 0, 'una volta sola');
  // desco.aiuto.posti: l'avviso dei posti compatti (G22), visto nella prima partita con i conti nascosti
  assert.deepEqual(await aiuti(), ['desco.aiuto.posti', 'desco.aiuto.trascina', 'desco.giocato.briscola', 'desco.intro'], 'aiuti già visti');
  await solo.evaluate(() => { location.hash = '#/come'; });
  await solo.click('[data-act="rivedi-aiuti"]'); await solo.waitForSelector('[data-k="aiuti-ok"]:not([hidden])');
  assert.match(await solo.textContent('[data-k="aiuti-ok"]'), /rivedrai come si trascinano le carte/);
  assert.deepEqual(await aiuti(), ['desco.giocato.briscola', 'desco.intro'], 'si dimenticano gli aiuti (la mano e i posti); i ricordi della prima partita restano');
  await nuovaPartita();
  await solo.waitForSelector('.gesti-aiuto .gesti-mano', { timeout: 4000 });   // la mano disegnata torna nella stessa pagina

  step('al tavolo di casa: «Nonna» con un tocco; un secondo «Nonna» diventa «Nonna 2», poi «Cambia» il nome (backlog #15)');
  const nuovoTavolo = async () => (await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json()).code;
  const casa = await nuovoTavolo();
  const nonna = await page({ ...devices['Pixel 7'] }, 'nonna');
  await nonna.goto(`${srv.url}/#/t/${casa}`); await nonna.waitForSelector('[data-form="nome"] [data-act="nome-pronto"]');
  assert.deepEqual(await testi(nonna, '.nomi-pronti [data-act="nome-pronto"]'), ['Nonna', 'Nonno', 'Mamma', 'Papà', 'Zia', 'Zio', 'Ospite']);
  await shot(nonna, '15a-nomi-pronti');
  await nonna.click('[data-act="nome-pronto"][data-nome="Nonna"]');
  // l'elenco del salotto (scelta D3): la propria riga con il nome, la corona del capotavola e «Cambia»
  await nonna.waitForSelector('.elenco-posti .posto-riga.io [data-act="cambia-nome"]');
  assert.equal(await nonna.getAttribute('.elenco-posti .posto-riga.io [data-act="cambia-nome"]', 'aria-label'), 'Cambia il tuo nome');
  assert.equal((await nonna.textContent('.elenco-posti .posto-riga.io [data-act="cambia-nome"]')).trim(), 'Cambia');
  assert.equal((await nonna.textContent('.elenco-posti .posto-riga.io .posto-nome')).trim(), 'Nonna (tu)');
  assert.equal((await nonna.textContent('.elenco-posti .posto-riga.io .posto-ruolo')).trim(), 'Capotavola');
  const tvCasa = await page({ viewport: { width: 1920, height: 1080 } }, 'tv-casa');
  await tvCasa.goto(`${srv.url}/#/tv/${casa}`); await tvCasa.waitForSelector('.tv-seduti .membri li');
  const seduti = () => testi(tvCasa, '.tv-seduti .membri li .persona-nome');
  const zia = await page({ ...devices['iPhone 13'] }, 'zia');
  await zia.goto(`${srv.url}/#/t/${casa}`); await zia.waitForSelector('[data-act="nome-pronto"][data-nome="Nonna"]');
  await zia.click('[data-act="nome-pronto"][data-nome="Nonna"]'); await zia.waitForSelector('.salotto [data-act="cambia-nome"]');
  await tvCasa.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 2);
  assert.deepEqual(await seduti(), ['Nonna', 'Nonna 2'], 'il server dà il numero al nome già preso');
  await zia.click('.salotto [data-act="cambia-nome"]'); await zia.waitForSelector('#foglio-nome[open] input[name="name"]');
  assert.equal(await zia.inputValue('#foglio-nome input[name="name"]'), 'Nonna 2');
  await zia.fill('#foglio-nome input[name="name"]', 'Zia'); await zia.click('#foglio-nome button[type="submit"]');
  await tvCasa.waitForFunction(() => [...document.querySelectorAll('.tv-seduti .persona-nome')].some((e) => e.textContent.trim() === 'Zia'));
  assert.deepEqual(await seduti(), ['Nonna', 'Zia']);

  step('Scopone in due: «Computer» sul posto vuoto e i giochi per due, solo per il capotavola (backlog #14); il computer si vede (#13)');
  await nonna.waitForSelector('.salotto [data-act="cambia-gioco"]');
  assert.deepEqual(await nonna.$$eval('.salotto .chip-proposta', (els) => els.map((e) => e.dataset.id)), ['briscola', 'scopa', 'burraco'], 'senza gioco: i giochi per due');
  await nonna.click('.salotto [data-act="cambia-gioco"]'); await nonna.waitForSelector('#foglio-giochi[open] [data-act="gioco"][data-id="scopone"]');
  await nonna.click('#foglio-giochi [data-act="gioco"][data-id="scopone"]');
  await nonna.waitForSelector('.salotto .posto-computer');
  const proposte = await nonna.$$eval('.salotto .chip-proposta', (els) => els.map((e) => e.dataset.id));
  // le proposte stanno nelle parole che restano (tetto del tavolo): con la TV collegata e due posti vuoti possono non esserci
  assert.ok(proposte.length <= 3 && !proposte.includes('scopone'), `al massimo tre giochi (${proposte})`);
  for (const id of proposte) assert.ok(seatsAllowed(GAMES[id].rules, 2), `${id} va in due`);
  await zia.waitForFunction(() => /Scopone/.test(document.querySelector('.salotto')?.textContent || ''));
  assert.equal(await zia.locator('.salotto .chip-proposta, .salotto .posto-computer').count(), 0, 'le proposte e i computer solo al capotavola');
  await shot(nonna, '15b-scopone-in-due');
  await nonna.click('.salotto .posto-computer >> nth=0');
  await nonna.waitForSelector('.elenco-posti .chip-livello');
  assert.equal((await nonna.textContent('.elenco-posti .chip-livello')).trim(), 'Normale', 'il capotavola legge il livello');
  await zia.waitForSelector('.elenco-posti .segno-bot');
  assert.equal((await zia.textContent('.elenco-posti .segno-bot')).trim(), 'Computer', 'gli altri leggono «Computer»');
  assert.equal(await nonna.locator('.elenco-posti .pedina-tondo.bot').count(), 1, 'il robot nella pedina del computer');
  assert.equal(await nonna.locator('.elenco-posti [data-act="via-bot"]').count(), 0, 'una sola azione per riga: «Togli» sta nel foglio del computer');
  await tvCasa.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 3);
  assert.match(await tvCasa.textContent('.tv-seduti .membri li:nth-child(3)'), /Computer/);
  // in tre lo Scopone non va ancora: i giochi per tre, un tocco e il tavolo cambia gioco
  // (con la TV collegata e un posto vuoto le parole del tavolo possono non lasciare posto alle proposte: allora «Cambia gioco»)
  for (const id of await nonna.$$eval('.salotto .chip-proposta', (els) => els.map((e) => e.dataset.id))) assert.ok(seatsAllowed(GAMES[id].rules, 3), `${id} va in tre`);
  if (await nonna.locator('.salotto .chip-proposta[data-id="briscola"]').count()) await nonna.click('.salotto .chip-proposta[data-id="briscola"]');
  else { await nonna.click('.salotto [data-act="cambia-gioco"]'); await nonna.click('#foglio-giochi [data-act="gioco"][data-id="briscola"]'); }
  await nonna.waitForSelector('[data-act="via"]:not([disabled])');
  assert.equal(await nonna.locator('.salotto .chip-proposta').count(), 0, 'il gioco va: niente proposte');

  step('Briscola in tre con il computer; Zia si scollega: «Scollegato» sul telefono di Nonna e sulla TV (backlog #6 passo 1, #13)');
  await nonna.click('[data-act="via"]');
  await nonna.waitForSelector('.tel-mano [data-play]'); await tvCasa.waitForSelector('.tv-tavolo .chi');
  const segni = (p, sel) => p.$$eval(`${sel} .chi`, (els) => els.map((e) => `${e.querySelector('.chi-nome')?.textContent.trim()}${e.querySelector('.segno-posto') ? ` ${e.querySelector('.segno-posto').textContent.trim()}` : ''}`).sort());
  assert.deepEqual(await segni(tvCasa, '.tv-tavolo'), ['Nonna', 'Nonna Ada Computer', 'Zia'], 'TV: il computer con «Computer»');
  assert.ok((await segni(nonna, '.tel-tavolo')).includes('Nonna Ada Computer'), 'telefono: il computer con «Computer»');
  assert.equal(await tvCasa.locator('.tv-tavolo .chi [data-ico="bot"]').count(), 1, 'il robot nella pedina del computer');
  await zia.context().close();
  await tvCasa.waitForFunction(() => /Scollegato/.test(document.querySelector('.tv-tavolo')?.textContent || ''), null, { timeout: 5000 });
  assert.deepEqual(await segni(tvCasa, '.tv-tavolo'), ['Nonna', 'Nonna Ada Computer', 'Zia Scollegato']);
  await nonna.waitForFunction(() => /Scollegato/.test(document.querySelector('.tel-tavolo')?.textContent || ''), null, { timeout: 5000 });
  assert.ok((await segni(nonna, '.tel-tavolo')).includes('Zia Scollegato'), 'telefono di Nonna: Zia «Scollegato»');
  assert.equal(await tvCasa.locator('.tv-tavolo .pedina.assente').count(), 1, 'la pedina di Zia spenta');
  // un colore solo per «Scollegato» (14 §1, regola 3): il tono errore, sulla TV e sul telefono
  const colore = (p, sel) => p.$eval(sel, (e) => getComputedStyle(e).color);
  const rosso = await tvCasa.evaluate(() => { const e = document.createElement('span'); e.style.color = 'var(--errore)'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; });
  assert.equal(await colore(tvCasa, '.tv-tavolo .segno-assente'), rosso, 'TV in partita: «Scollegato» nel tono errore');
  assert.equal(await colore(nonna, '.tel-tavolo .segno-assente'), rosso, 'telefono in partita: lo stesso colore');
  // si gioca finché tocca a Zia: la TV dice che tocca a lei e che è scollegata (il tavolo la aspetta)
  for (let i = 0; i < 120; i++){
    if (/Tocca a Zia/.test(await tvCasa.textContent('.tv-momento').catch(() => ''))) break;
    await giocaCarta(nonna); await nonna.waitForTimeout(200);
  }
  await tvCasa.waitForFunction(() => /Tocca a Zia\s*Scollegato/.test(document.querySelector('.tv-momento')?.textContent || ''), null, { timeout: 8000 });
  assert.equal(await colore(tvCasa, '.tv-momento .segno-assente'), rosso, 'la riga del turno: lo stesso colore');
  assert.match(await nonna.textContent('.momento'), /Tocca a Zia\s*Scollegato/, 'anche sul telefono di Nonna');
  await shot(tvCasa, '15c-tv-zia-scollegata'); await shot(nonna, '15d-telefono-zia-scollegata');

  step('in cinque: al massimo tre giochi e tutti vanno in cinque (backlog #14); «Zio» con un tocco');
  const cinque = await nuovoTavolo();
  const zio = await page({ ...devices['Pixel 7'] }, 'zio');
  await zio.goto(`${srv.url}/#/t/${cinque}`); await zio.waitForSelector('[data-act="nome-pronto"][data-nome="Zio"]');
  await zio.click('[data-act="nome-pronto"][data-nome="Zio"]'); await zio.waitForSelector('.salotto [data-act="cambia-nome"]');
  const altri4 = await Promise.all(['Anna', 'Bruno', 'Carla', 'Dario'].map((name) => new Promise((ok, ko) => {
    const ws = new WebSocket(`${srv.url.replace(/^http/, 'ws')}/api/tavoli/${cinque}/ws?role=p`, { origin: srv.url });
    ws.on('open', () => ws.send(JSON.stringify({ t: 'ciao', name, key: `e2e-cinque-${name}-chiave-abbastanza-lunga` })));
    ws.on('message', (d) => { if (String(d) !== 'pong' && JSON.parse(d).me) ok(ws); });
    ws.on('error', ko);
  })));
  await zio.waitForFunction(() => document.querySelectorAll('.elenco-posti .posto-riga:not(.libero):not(.entrando)').length === 5);
  await zio.waitForSelector('.salotto .chip-proposta');
  const per5 = await zio.$$eval('.salotto .chip-proposta', (els) => els.map((e) => e.dataset.id));
  assert.ok(per5.length >= 1 && per5.length <= 3, `da uno a tre giochi (${per5})`);
  for (const id of per5) assert.ok(seatsAllowed(GAMES[id].rules, 5), `${id} va in cinque`);
  await shot(zio, '15e-in-cinque');
  await zio.click(`.salotto .chip-proposta[data-id="${per5[0]}"]`);
  await zio.waitForSelector('[data-act="via"]:not([disabled])');
  // il tavolo aspetta e il telefono di Dario si spegne: «Scollegato» nell'elenco di Zio e sulla TV in attesa, nello
  // stesso colore della partita (prima la TV in attesa lo scriveva grigio)
  const tvCinque = await page({ viewport: { width: 1920, height: 1080 } }, 'tv-cinque');
  await tvCinque.goto(`${srv.url}/#/tv/${cinque}`); await tvCinque.waitForSelector('.tv-seduti .membri li');
  altri4[3].close();
  await tvCinque.waitForSelector('.tv-seduti .segno-assente', { timeout: 5000 });
  assert.deepEqual(await tvCinque.$$eval('.tv-seduti .tv-seduto.via', (els) => els.map((e) => `${e.querySelector('.persona-nome').textContent.trim()} ${e.querySelector('.segno-assente').textContent.trim()}`)), ['Dario Scollegato'], 'TV in attesa: Dario «Scollegato»');
  assert.equal(await colore(tvCinque, '.tv-seduti .segno-assente'), rosso, 'TV in attesa: lo stesso colore della partita');
  // l'elenco (revisione UX/UI, seconda parte): il segno della persona «Scollegato» (segnoPersona), sulla riga di Dario
  await zio.waitForSelector('.elenco-posti .posto-riga.via .segno-assente', { timeout: 5000 });
  assert.equal((await zio.textContent('.elenco-posti .posto-riga.via .segno-assente')).trim(), 'Scollegato');
  assert.equal((await zio.textContent('.elenco-posti .posto-riga.via .posto-nome')).trim(), 'Dario');
  assert.equal(await colore(zio, '.elenco-posti .posto-riga.via .segno-assente'), rosso, 'elenco del salotto: lo stesso colore');
  await shot(tvCinque, '15f-tv-attesa-scollegato'); await shot(zio, '15g-elenco-scollegato');
  for (const ws of altri4.slice(0, 3)) ws.close();

  step('Briscola a 4 con due telefoni e due computer: i telefoni sono in coppia, «Noi» e «Loro», le coppie sulla TV, «Scambia» (backlog 3)');
  const quattro = await nuovoTavolo();
  const mamma = await page({ ...devices['Pixel 7'] }, 'mamma');
  await mamma.goto(`${srv.url}/#/t/${quattro}`); await mamma.waitForSelector('[data-act="nome-pronto"][data-nome="Mamma"]');
  await mamma.click('[data-act="nome-pronto"][data-nome="Mamma"]'); await mamma.waitForSelector('.salotto [data-act="cambia-nome"]');
  const papa = await page({ ...devices['iPhone 13'] }, 'papa');
  await papa.goto(`${srv.url}/#/t/${quattro}`); await papa.waitForSelector('[data-act="nome-pronto"][data-nome="Papà"]');
  await papa.click('[data-act="nome-pronto"][data-nome="Papà"]'); await papa.waitForSelector('.salotto [data-act="cambia-nome"]');
  await mamma.waitForSelector('.salotto .chip-proposta[data-id="briscola"]'); await mamma.click('.salotto .chip-proposta[data-id="briscola"]');
  await mamma.waitForSelector('.salotto .posto-computer');
  for (const n of [3, 4]){
    await mamma.click('.salotto .posto-computer >> nth=0');
    // in tre l'elenco (scelta D3), in quattro l'ovale delle coppie: si contano le righe o le pedine di chi è seduto
    await mamma.waitForFunction((n) => document.querySelectorAll('.salotto .membri > li:not(.vuota):not(.altri):not(.libero):not(.entrando)').length === n, n);
  }
  const tvQuattro = await page({ viewport: { width: 1920, height: 1080 } }, 'tv-quattro');
  await tvQuattro.goto(`${srv.url}/#/tv/${quattro}`); await tvQuattro.waitForSelector('.tv-coppie');
  // l'ovale: «Noi» e «Loro» al centro, le pedine della propria coppia a sinistra; «Scambia» solo per il capotavola
  const coppieOvale = (p) => p.$$eval('.ovale-coppie .coppia-etichetta', (els) => els.map((e) => e.textContent.trim()));
  const voceCoppie = (p) => p.textContent('.ovale-coppie .solo-voce');
  await mamma.waitForSelector('.ovale-coppie'); await papa.waitForSelector('.ovale-coppie');
  assert.deepEqual(await coppieOvale(mamma), ['Noi', 'Loro']);
  assert.deepEqual(await coppieOvale(papa), ['Noi', 'Loro']);
  assert.match(await voceCoppie(mamma), /^Noi: Mamma e Papà\. Loro: .+ e .+\.$/, 'i due telefoni sono una coppia, i computer l’altra');
  assert.match(await voceCoppie(papa), /^Noi: Mamma e Papà\./);
  assert.equal(await mamma.locator('.ovale-coppie [data-act="scambia-coppie"]').count(), 1);
  assert.equal(await papa.locator('[data-act="scambia-coppie"]').count(), 0, 'solo il capotavola scambia');
  const lato = (p) => p.evaluate(() => [...document.querySelectorAll('.ovale .pedina:not(.vuota)')].map((li) => ({ nome: li.querySelector('.pedina-nome').textContent.trim(), x: li.getBoundingClientRect().left + li.getBoundingClientRect().width / 2 - document.querySelector('.ovale').getBoundingClientRect().left - document.querySelector('.ovale').getBoundingClientRect().width / 2 })));
  for (const { nome, x } of await lato(mamma)) assert.ok(['Mamma', 'Papà'].includes(nome) ? x < 0 : x > 0, `${nome}: la propria coppia a sinistra (${x.toFixed(0)} px dal centro)`);
  // la TV: due riquadri e «contro», leggibile (≥ 28 px a 1920×1080)
  const coppieTv = () => tvQuattro.$$eval('.tv-coppie .tv-coppia', (uls) => uls.map((ul) => [...ul.querySelectorAll('.persona-nome')].map((e) => e.textContent.trim())));
  assert.deepEqual((await coppieTv())[0], ['Mamma', 'Papà']);
  assert.equal((await tvQuattro.textContent('.tv-contro')).trim(), 'contro');
  assert.ok(parseFloat(await tvQuattro.$eval('.tv-contro', (e) => getComputedStyle(e).fontSize)) >= 28, '«contro» ≥ 28 px sulla TV');
  await shot(mamma, '16a-coppie-noi-loro'); await shot(papa, '16b-coppie-papa'); await shot(tvQuattro, '16c-tv-coppie');
  // «Scambia»: Papà con il primo computer, poi di nuovo come prima
  const bots4 = (await coppieTv())[1];
  const scambia = async (a, b) => {
    await mamma.click('.ovale-coppie [data-act="scambia-coppie"]'); await mamma.waitForSelector('.ovale .pedine.scambia');
    assert.equal((await mamma.textContent('#via-perche')).trim(), 'Tocca due posti');
    await mamma.click(`.ovale [data-act="coppia"][aria-label^="Scambia ${a}"]`);
    await mamma.waitForSelector('.ovale [data-act="coppia"].scelta[aria-pressed="true"]');
    assert.equal((await mamma.textContent('#via-perche')).trim(), 'Tocca l’altro posto');
    if (a === 'Papà') await shot(mamma, '16d-scambia');
    await mamma.click(`.ovale [data-act="coppia"][aria-label^="Scambia ${b}"]`);
    await mamma.waitForSelector('.ovale .pedine:not(.scambia)');
  };
  await scambia('Papà', bots4[0]);
  await tvQuattro.waitForFunction((b) => document.querySelector('.tv-coppia')?.textContent.includes(b), bots4[0]);
  assert.deepEqual((await coppieTv())[0], ['Mamma', bots4[0]]);
  await papa.waitForFunction(() => /^Noi: Papà e [^.]+\. Loro: Mamma e /.test(document.querySelector('.ovale-coppie .solo-voce')?.textContent || ''));   // per Papà «Noi» è la sua coppia nuova
  await scambia(bots4[0], 'Papà');
  await tvQuattro.waitForFunction(() => document.querySelector('.tv-coppia')?.textContent.includes('Papà'));
  assert.deepEqual((await coppieTv())[0], ['Mamma', 'Papà']);

  step('«Via!»: Mamma e Papà sono compagni nella partita (la coppia delle regole, sulla TV); il codice del posto nel menu «⋯» (backlog 11)');
  await mamma.click('[data-act="via"]');
  await mamma.waitForSelector('.tel-mano [data-play]'); await papa.waitForSelector('.tel-mano [data-play]'); await tvQuattro.waitForSelector('.tv-tavolo .bt-posto');
  const squadreTv = () => tvQuattro.$$eval('.tv-tavolo .bt-posto', (els) => Object.fromEntries(els.map((e) => [e.querySelector('.chi-nome').textContent.trim(), e.querySelector('.squadra')?.getAttribute('aria-label')])));
  const sq = await squadreTv();
  assert.equal(Object.keys(sq).length, 4);
  assert.equal(sq.Mamma, sq['Papà'], `Mamma e Papà nella stessa coppia (${JSON.stringify(sq)})`);
  assert.equal(sq[bots4[0]], sq[bots4[1]], 'i computer nell’altra');
  assert.notEqual(sq.Mamma, sq[bots4[0]]);
  await shot(tvQuattro, '16e-tv-partita-coppie');
  // il codice del posto: 4 cifre nel menu «⋯» di Papà, diverso da quello di Mamma, mai sulla TV
  const codiceMenu = async (p) => {
    await p.click('.tel-menu[data-act="menu-tavolo"]'); await p.waitForSelector('#menu-tavolo[open] .voce-posto');
    const c = (await p.textContent('#menu-tavolo .voce-posto .dato-codice [aria-hidden="true"]')).trim();
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    return c;
  };
  const codicePapa = await codiceMenu(papa), codiceMamma = await codiceMenu(mamma);
  assert.match(codicePapa, /^\d{4}$/); assert.match(codiceMamma, /^\d{4}$/);
  assert.notEqual(codicePapa, codiceMamma, 'un codice per posto');
  assert.ok(!new RegExp(`(^|\\D)${codicePapa}(\\D|$)`).test(await tvQuattro.textContent('body')), 'il codice non è sulla TV');

  step('Papà chiude il telefono e ne apre un altro: «Eri già a questo tavolo?», Mamma conferma, il telefono nuovo gioca (backlog 11)');
  await papa.context().close();
  await tvQuattro.waitForFunction(() => /Papà\s*Scollegato/.test(document.querySelector('.tv-tavolo')?.textContent || ''), null, { timeout: 5000 });
  const papa2 = await page({ ...devices['iPhone 13'] }, 'papa-nuovo');
  // un telefono prestato: il nome ricordato è quello di chi lo presta, Luca
  await papa2.goto(srv.url); await papa2.evaluate(() => localStorage.setItem('desco.nome', 'Luca'));
  await papa2.goto(`${srv.url}/#/t/${quattro}`); await papa2.waitForSelector('.riprendi');
  assert.equal((await papa2.textContent('.riprendi-titolo')).trim(), 'Eri già a questo tavolo?');
  assert.deepEqual(await testi(papa2, '.riprendi [data-act="riprendi"] .persona-nome'), ['Papà'], 'solo il posto scollegato, non i computer né Mamma');
  assert.equal(await papa2.getAttribute('.riprendi-codice input[name="codice"]', 'inputmode'), 'numeric');
  assert.ok(!new RegExp(`(^|\\D)${codicePapa}(\\D|$)`).test(await papa2.textContent('body')), 'il codice non si legge sul telefono nuovo');
  await shot(papa2, '16f-eri-seduto-qui');
  await papa2.click('.riprendi [data-act="riprendi"]');
  await papa2.waitForSelector('.riprendi [data-stato="attesa"]');
  assert.match(await papa2.textContent('.riprendi [role="status"]'), /In attesa\s*Decide Mamma/);
  await mamma.waitForSelector('#conferma[open]', { timeout: 5000 });
  assert.equal((await mamma.textContent('#conferma-titolo')).trim(), 'Vuoi passare il posto di Papà al telefono nuovo?');
  assert.match(await mamma.textContent('#conferma'), /Sul telefono nuovo c’è scritto Luca\.\s*Le carte di Papà passano al telefono nuovo\. Con quello vecchio non potrai più entrare al tavolo\./);
  assert.deepEqual(await testi(mamma, '#conferma button'), ['Passa il posto', 'Annulla'], 'il pulsante con il verbo della domanda');
  await shot(papa2, '16g-in-attesa'); await shot(mamma, '16h-conferma-capotavola');
  await mamma.click('#conferma [data-act="conferma-si"]');
  await papa2.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
  await tvQuattro.waitForFunction(() => !/Scollegato/.test(document.querySelector('.tv-tavolo')?.textContent || ''), null, { timeout: 5000 });
  assert.equal((await squadreTv())['Papà'], sq['Papà'], 'stesso posto, stessa coppia');
  assert.equal(await papa2.evaluate(() => localStorage.getItem('desco.nome')), 'Papà', 'il telefono nuovo si ricorda il nome del posto');
  // la rete va e torna (net.js si ricollega e si ripresenta): il posto resta «Papà», non diventa «Luca»
  const saluti = [];
  papa2.on('websocket', (ws) => ws.on('framesent', (f) => { if (String(f.payload).includes('"t":"ciao"')) saluti.push(JSON.parse(String(f.payload))); }));
  await papa2.evaluate(() => { window.dispatchEvent(new Event('offline')); window.dispatchEvent(new Event('online')); });
  for (let i = 0; i < 50 && !saluti.length; i++) await papa2.waitForTimeout(100);
  assert.equal(saluti.length, 1, 'un collegamento nuovo, con il suo saluto');
  assert.equal(saluti[0].name, 'Papà', 'il saluto porta il nome del posto, non quello di prima');
  await tvQuattro.waitForFunction(() => !/Scollegato/.test(document.querySelector('.tv-tavolo')?.textContent || ''), null, { timeout: 5000 });
  await papa2.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
  await papa2.waitForTimeout(500);
  // (innerText: quello che si vede; la domanda chiusa di Mamma tiene ancora «c’è scritto Luca» nel suo HTML)
  assert.ok(!/Luca/.test(await tvQuattro.innerText('body')), 'dopo il ricollegamento nessun posto si chiama Luca sulla TV');
  assert.ok(!/Luca/.test(await mamma.innerText('body')), 'né sul telefono di Mamma');
  assert.equal((await squadreTv())['Papà'], sq['Papà'], 'il posto si chiama ancora Papà');
  // il telefono nuovo gioca una carta sua (le altre mosse le fanno Mamma e i computer)
  // (una carta .gioca: il tavolo ha dato a quel telefono una mossa con quella carta, cioè tocca a lui)
  let giocata = null;
  for (let i = 0; i < 300 && !giocata; i++){
    const carta = papa2.locator('.tel-mano [data-play].gioca').first();
    if (await carta.count()){
      const id = await carta.getAttribute('data-play');
      await giocaCarta(papa2);
      try { await papa2.waitForSelector(`.tel-mano [data-play="${id}"]`, { state: 'detached', timeout: 3000 }); giocata = id; } catch { /* si riprova */ }
    } else if (await mamma.locator('.tel-mano [data-play].gioca').count()) await giocaCarta(mamma);
    await papa2.waitForTimeout(150);
  }
  assert.ok(giocata, 'il telefono nuovo ha giocato una carta');
  await shot(papa2, '16i-telefono-nuovo-gioca');
  const codiceNuovo = await codiceMenu(papa2);
  assert.match(codiceNuovo, /^\d{4}$/);
  assert.notEqual(codiceNuovo, codicePapa, 'il codice di prima non vale più: ce n’è uno nuovo');

  step('Chromecast (Chromium 90: niente at, Object.hasOwn, structuredClone): browser-aggiunte.js li mette e la pagina parte');
  {
    const cast = await page({ viewport: { width: 1280, height: 720 } }, 'chromecast');
    await cast.context().addInitScript(() => { delete Array.prototype.at; delete String.prototype.at; delete Object.hasOwn; delete window.structuredClone; });
    await cast.goto(srv.url); await cast.waitForSelector('.inizio');
    assert.equal(await cast.getAttribute('html', 'data-vecchio'), null, 'niente avviso');
    assert.deepEqual(await cast.evaluate(() => window.descoAggiunte), ['at', 'hasOwn', 'structuredClone']);
    await cast.context().close();
  }

  step('browser troppo vecchio (senza la sintassi nuova né at, come Chromium 80): l\'avviso al posto della pagina');
  const vecchio = await page({ ...devices['Pixel 7'] }, 'vecchio');
  await vecchio.context().addInitScript(() => { delete Array.prototype.at; });
  // un motore che non capisce ?. ?? ||= &&= non fa girare browser-sintassi.js: qui il file non scrive descoSintassi
  // (un errore di sintassi vero finirebbe tra gli errori della pagina, che alla fine devono essere zero)
  await vecchio.context().route('**/browser-sintassi.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '/* non è girato */' }));
  await vecchio.goto(srv.url); await vecchio.waitForSelector('.vecchio');
  assert.equal(await vecchio.getAttribute('html', 'data-vecchio'), 'sintassi');
  assert.equal((await vecchio.textContent('.vecchio h1')).trim(), 'Browser troppo vecchio');
  await vecchio.waitForTimeout(300);
  assert.equal(await vecchio.locator('.inizio').count(), 0, 'main.js non disegna sopra l\'avviso');
  await shot(vecchio, '14-browser-vecchio');
  await vecchio.goto(`${srv.url}/#/tv/ABCDE`); await vecchio.reload(); await vecchio.waitForSelector('.vecchio');
  assert.match(await vecchio.textContent('.vecchio'), /questa TV/);

  step('sul computer niente «Silenzioso» (non vibra); il tavolo sparito mentre tocca a te: il titolo torna «Desco»');
  {
    const pc = await page({ viewport: { width: 1366, height: 768 } }, 'pc');
    await spiaAvvisi(pc);
    assert.equal(await pc.evaluate(() => typeof navigator.vibrate === 'function' && !matchMedia('(pointer: coarse)').matches), true, 'Chrome sul computer ha navigator.vibrate, ma niente dito');
    await pc.goto(`${srv.url}/#/gioco/briscola/computer`);
    await pc.fill('input[name="name"]', 'Elena'); await pc.click('[data-form="nome"] button[type="submit"]');
    await pc.waitForSelector('.salotto [data-act="via"]:not([disabled])'); await pc.click('.salotto [data-act="via"]');
    await pc.waitForSelector('.tel-mano [data-play]', { timeout: 5000 });
    await pc.click('.tel-menu[data-act="menu-tavolo"]'); await pc.waitForSelector('#menu-tavolo[open]');
    assert.equal(await pc.locator('#menu-tavolo .voce-turno, #menu-tavolo [data-act="silenzioso"]').count(), 0, 'computer: niente «Quando tocca a te»');
    await pc.keyboard.press('Escape'); await pc.waitForFunction(() => !document.querySelector('dialog[open]'));
    await pc.waitForFunction((t) => document.title === t, TITOLO_TURNO, { timeout: 6000 });
    // il tavolo non c'è più (come quando nessuno gioca più, G40): net.js riceve 404 «non-trovato», la pagina dice che è stato chiuso
    const codicePc = codiceDi(pc), r = srv.tables.get(codicePc);
    assert.ok(r, `il tavolo ${codicePc} è sul server di sviluppo`);
    clearTimeout(r.timer); srv.tables.delete(codicePc);
    for (const c of r.conns) c.ws.terminate();
    await pc.waitForSelector('text=Il tavolo è chiuso', { timeout: 10000 });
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
