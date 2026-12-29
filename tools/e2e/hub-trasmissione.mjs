// Prova nel browser della trasmissione sulla TV (L1), con una Presentation API finta: Chromium senza Chromecast non
// trova schermi, quindi qui si sostituisce PresentationRequest con un oggetto che «si collega» subito.
// Controlla: dal tavolo «Collega la TV» in «Dove si vede il tavolo» apre la pagina giusta (#/tv/CODE); quando la TV è collegata
// «TV collegata» (08 S10-S11, studio «Dove e contro chi»); durante la partita la mano resta sul telefono e la TV non mostra mani; se la barra della
// partita ha ancora il pulsante TV (prima di B2) «In onda» e «Ferma»; la pagina ricevente
// (navigator.presentation.receiver) non mostra i comandi di duplicazione; «Usa questo schermo come tavolo» con due
// telefoni: chi lo usa lascia il posto, l'altro diventa subito capotavola e la partita parte senza fantasma (#4); il
// telefono passa alla TV solo quando il tavolo conferma l'uscita, e allora dimentica posto e tavolo anche se nel
// frattempo è arrivato uno stato; se l'«esci» non arriva, o arriva dopo il via, resta al suo posto (lo dice, oppure il
// foglio dice «Prima finisci la partita»); dalla pagina d'inizio di uno schermo grande «Usa come tavolo», raggiunto con
// le frecce del telecomando, apre un tavolo come TV con il QR subito, senza nome, e il primo telefono che entra è il
// capotavola (#5); le frecce escono solo dal campo del codice, non dalle scelte a gruppo né dagli altri campi
// (#/leghe/nuova).
// Non prova un Chromecast vero: quello resta DA VERIFICARE con un dispositivo.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = pw;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

// Presentation API finta: start() si collega subito e ricorda l'indirizzo aperto
const FAKE_SENDER = () => {
  window.__aperti = [];
  class FakeConnection extends EventTarget {
    constructor(url){ super(); this.id = 'finta-1'; this.url = url; this.state = 'connecting';
      setTimeout(() => { this.state = 'connected'; this.dispatchEvent(new Event('connect')); }, 50); }
    terminate(){ this.state = 'terminated'; this.dispatchEvent(new Event('terminate')); }
    close(){ this.state = 'closed'; this.dispatchEvent(new Event('close')); }
  }
  class FakeRequest {
    constructor(urls){ this.urls = urls; }
    start(){ window.__aperti.push(this.urls[0]); return Promise.resolve(new FakeConnection(this.urls[0])); }
    reconnect(){ return Promise.reject(Object.assign(new Error('nessuna'), { name: 'NotFoundError' })); }
  }
  Object.defineProperty(window, 'PresentationRequest', { value: FakeRequest, configurable: true });
  Object.defineProperty(navigator, 'presentation', { value: { defaultRequest: null, receiver: null }, configurable: true });
};
// L'ultimo stato del tavolo che arriva alla pagina (per controllare chi è seduto senza leggerlo dallo schermo) e il
// collegamento aperto (window.__ws)
const SPIA_STATO = () => {
  const WS = window.WebSocket;
  window.WebSocket = class extends WS {
    constructor(...a){ super(...a); window.__ws = this; this.addEventListener('message', (e) => { try { const m = JSON.parse(e.data); if (m.t === 'stato') window.__stato = m; } catch { /* ping */ } }); }
  };
};
const SENZA_TRASMISSIONE = () => { delete window.PresentationRequest; };
// Con window.__trattieni l'«esci» non parte: window.__lascia() lo manda dopo (il via arriva prima), oppure mai (perso)
const TRATTIENI_ESCI = () => {
  const send = WebSocket.prototype.send;
  window.__trattieni = false;
  WebSocket.prototype.send = function (d){
    if (window.__trattieni && typeof d === 'string' && d.includes('"t":"esci"')){ const ws = this; window.__wsTrattenuto = ws; window.__lascia = () => send.call(ws, d); return; }
    return send.call(this, d);
  };
};
/** Apre il foglio della trasmissione come «Ricollega la TV» (striscia e menu ⋯) su un telefono senza trasmissione. */
const apriFoglio = (p) => p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'cast'; document.body.append(b); b.click(); b.remove(); });
const ricordi = (p, c) => p.evaluate((c) => ({ seduto: localStorage.getItem(`desco.seduto.${c}`), tavoli: JSON.parse(localStorage.getItem('desco.tavoli') || '[]').map((t) => t.codice) }), c);
const FAKE_RECEIVER = () => {
  Object.defineProperty(navigator, 'presentation', { value: { receiver: { connectionList: Promise.resolve({ connections: [] }) } }, configurable: true });
};

const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const errors = [];
const page = async (opts, label, init) => {
  const ctx = await browser.newContext(opts);
  for (const f of [init].flat()) if (f) await ctx.addInitScript(f);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  return p;
};
/** «Con gli amici» dal catalogo apre il tavolo; la TV si sceglie lì («Dove si vede il tavolo»). Il codice
 *  dall'indirizzo (R4). */
async function apriConTv(p, id, nome){
  await p.goto(`${srv.url}/#/gioca`);
  await p.click(`[data-apri="${id}"]`); await p.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await p.fill('input[name="name"]', nome);
  await p.click('[data-form="nome"] button[type="submit"]');
  await p.waitForSelector('.salotto [data-act="dove"][data-val="tv"]');
  return new URL(p.url()).hash.match(/^#\/t\/([A-Z]{5})$/)?.[1];
}
try {
  console.log('· dal tavolo: «Dove si vede il tavolo» → «TV» → la TV apre la pagina del tavolo; collegata, «TV collegata»');
  // Chrome su Android non trasmette una pagina qualsiasi (cast.js, CAST_APP_ID): la trasmissione finta si prova con il
  // telefono che si presenta come Chrome sul computer
  const anna = await page({ ...devices['Pixel 7'], userAgent: devices['Desktop Chrome'].userAgent }, 'Anna', FAKE_SENDER);
  const code = await apriConTv(anna, 'briscola', 'Anna');
  assert.ok(code, `rotta inattesa ${anna.url()}`);
  await anna.click('.salotto [data-act="dove"][data-val="tv"]');
  await anna.waitForFunction(() => window.__aperti?.length > 0);
  const opened = await anna.evaluate(() => window.__aperti);
  assert.equal(opened.length, 1);
  assert.match(opened[0], new RegExp(`#/tv/${code}$`), 'la TV deve aprire la pagina del tavolo');
  assert.equal(await anna.locator('#aiuto-tv[open]').count(), 0, 'con la trasmissione disponibile non serve la finestra d\'aiuto');
  await anna.waitForTimeout(450);
  await anna.screenshot({ path: `${OUT}tx-01-in-onda.png` });

  console.log('· la pagina ricevente (sulla TV) non mostra i comandi di duplicazione né «Le mie carte»');
  const tv = await page({ viewport: { width: 1920, height: 1080 } }, 'TV', FAKE_RECEIVER);
  await tv.goto(opened[0].replace(/^https?:\/\/[^/]+/, srv.url));
  await tv.waitForSelector('.tv-salotto');
  assert.equal(await tv.locator('.tv-trasmetti').count(), 0);
  assert.equal(await tv.locator('.tv-mie').count(), 0);
  await anna.waitForFunction(() => /TV collegata/.test(document.querySelector('.salotto .dove-tavolo [data-val="tv"]')?.textContent || ''), null, { timeout: 3000 });

  console.log('· in partita: la mano resta sul telefono, la TV non mostra mani');
  await anna.locator('[data-act="bot"][data-val="normale"]:visible').first().click();
  await anna.keyboard.press('Escape');
  await anna.waitForSelector('[data-act="via"]:not([disabled])');
  await anna.waitForFunction(() => !document.querySelector('dialog[open]'));
  await anna.click('[data-act="via"]');
  await anna.waitForSelector('.tel-mano [data-play]');
  await tv.waitForSelector('.tv-tavolo');
  const mine = await anna.locator('.tel-mano [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
  assert.ok(mine.length > 0);
  const onTv = await tv.locator('.tv-tavolo [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card));
  for (const c of mine) assert.ok(!onTv.includes(c), `la carta ${c} della mano non deve essere sulla TV`);
  await anna.waitForTimeout(1200); // dopo la distribuzione
  await anna.screenshot({ path: `${OUT}tx-02-mano-in-onda.png` });

  if (await anna.locator('.tel-tv').count()){
    // il tondo della TV (passo 93, 14/12): apre il foglio «TV collegata»; «Scollega la TV» chiude la trasmissione
    console.log('· barra della partita con il tondo della TV: foglio «TV collegata», «Scollega la TV» chiude la trasmissione');
    await anna.click('.tel-tv[data-act="foglio-tv"]');
    await anna.waitForSelector('#foglio-tv[open] [data-act="ferma-tv"]');
    await anna.click('#foglio-tv [data-act="ferma-tv"]');
    await anna.waitForFunction(() => !document.querySelector('#foglio-tv[open]'));
  } else console.log('· barra della partita senza pulsante TV (08 S20, B2)');

  console.log('· senza Presentation API (iPhone, Firefox) il pulsante apre l\'aiuto con la duplicazione dello schermo');
  const bruno = await page({ ...devices['iPhone 13'] }, 'Bruno', [SENZA_TRASMISSIONE, TRATTIENI_ESCI]);
  const codeB = await apriConTv(bruno, 'scopa', 'Bruno');
  const carla = await page({ ...devices['iPhone 13'] }, 'Carla', [SENZA_TRASMISSIONE, SPIA_STATO]);
  await carla.goto(`${srv.url}/#/t/${codeB}`);
  await carla.fill('input[name="name"]', 'Carla');
  await carla.click('[data-form="nome"] button[type="submit"]');
  await carla.waitForSelector('.salotto');
  assert.equal(await carla.locator('[data-act="via"]').count(), 0, 'il via lo dà Bruno, il capotavola');
  await bruno.click('.salotto [data-act="dove"][data-val="tv"]');
  await bruno.waitForSelector('#aiuto-tv[open] [data-act="specchio"]');

  console.log('· «Usa questo schermo come tavolo»: Bruno lascia il posto, Carla è subito capotavola e dà il via senza fantasma (#4)');
  await bruno.evaluate(() => { window.__trattieni = true; });
  await bruno.click('#aiuto-tv [data-act="specchio"]');
  // mentre l'«esci» di Bruno viaggia al tavolo cambia qualcosa (Carla si ripresenta, come dopo «Cambia» il nome): lo
  // stato che arriva a Bruno ha ancora il suo posto e il telefono ricorda di nuovo il tavolo
  await carla.evaluate(() => window.__ws.send(JSON.stringify({ t: 'ciao', name: 'Carla', key: localStorage.getItem('desco.chiave') })));
  await bruno.waitForFunction((c) => JSON.parse(localStorage.getItem('desco.tavoli') || '[]').some((t) => t.codice === c), codeB);
  await bruno.evaluate(() => window.__lascia());
  await bruno.waitForSelector('.tv-salotto .tv-trasmetti');
  assert.match(bruno.url(), new RegExp(`#/tv/${codeB}$`));
  assert.deepEqual(await ricordi(bruno, codeB), { seduto: null, tavoli: [] }, 'uscito: il telefono dimentica posto e tavolo');
  assert.equal(await bruno.locator('.tv-mie').count(), 0, '«Le mie carte» sparisce: questo schermo è il tavolo');
  await bruno.waitForFunction(() => document.querySelectorAll('.tv-seduti .membri li').length === 1, null, { timeout: 5000 });
  assert.match(await bruno.textContent('.tv-passi'), /Carla dà il via/);
  // il ruolo passa subito (non dopo i 60 s del capotavola assente): il «Via!» compare sul telefono di Carla
  await carla.waitForSelector('[data-act="via"]', { timeout: 5000 });
  await carla.locator('[data-act="bot"][data-val="normale"]:visible').first().click();
  await carla.keyboard.press('Escape');
  await carla.waitForFunction(() => !document.querySelector('dialog[open]'));
  await carla.waitForSelector('[data-act="via"]:not([disabled])', { timeout: 5000 });
  await carla.click('[data-act="via"]');
  await carla.waitForSelector('.tel-mano [data-play]');
  await bruno.waitForSelector('.tv-tavolo');
  const st = await carla.evaluate(() => window.__stato);
  assert.equal(st.table.phase, 'partita');
  assert.deepEqual(st.table.members.map((m) => m.name).sort(), ['Carla', 'Nonna Ada'], 'al tavolo solo Carla e il computer');
  assert.ok(st.table.members.every((m) => m.seat != null && m.on), 'ogni posto è di un giocatore collegato o del computer');
  assert.ok(!/Bruno/.test(await bruno.textContent('.tv-gioco')), 'sulla TV nessun posto per Bruno');
  assert.equal(await bruno.locator('.tv-mie').count(), 0);
  await carla.waitForTimeout(1200); // dopo la distribuzione
  await bruno.setViewportSize({ width: 844, height: 390 });   // l'iPhone girato, come chiede la pagina della TV
  await bruno.waitForTimeout(450);
  await bruno.screenshot({ path: `${OUT}tx-03-specchio-tv.png` });

  console.log('· in partita chi è seduto non lascia il posto: il pulsante dice «Prima finisci la partita»');
  await apriFoglio(carla);
  await carla.waitForSelector('#aiuto-tv[open]');
  assert.equal(await carla.locator('#aiuto-tv [data-act="specchio"]').count(), 0);
  const fermo = carla.locator('#aiuto-tv button[disabled]', { hasText: 'Prima finisci la partita' });
  assert.equal(await fermo.count(), 1);
  await fermo.scrollIntoViewIfNeeded();
  await carla.screenshot({ path: `${OUT}tx-04-specchio-in-partita.png` });
  await carla.keyboard.press('Escape');
  assert.match(carla.url(), new RegExp(`#/t/${codeB}$`), 'Carla resta al suo posto');

  console.log('· lo schermo come tavolo passa alla TV solo quando il tavolo conferma l\'uscita: «esci» perso, poi il via prima dell\'«esci»');
  const dario = await page({ ...devices['Pixel 7'] }, 'Dario', [SENZA_TRASMISSIONE, SPIA_STATO]);
  const codeD = await apriConTv(dario, 'scopa', 'Dario');
  const elena = await page({ ...devices['iPhone 13'] }, 'Elena', [SENZA_TRASMISSIONE, SPIA_STATO, TRATTIENI_ESCI]);
  await elena.goto(`${srv.url}/#/t/${codeD}`);
  await elena.fill('input[name="name"]', 'Elena');
  await elena.click('[data-form="nome"] button[type="submit"]');
  await elena.waitForSelector('.salotto');
  // l'«esci» non arriva al tavolo (collegamento morto): il telefono non passa alla TV, lo dice e resta seduto
  await elena.evaluate(() => { window.__trattieni = true; });
  await apriFoglio(elena);
  await elena.click('#aiuto-tv [data-act="specchio"]');
  await elena.locator('.avviso-errore', { hasText: 'Connessione persa. Riprova tra poco.' }).waitFor({ timeout: 8000 });
  assert.match(elena.url(), new RegExp(`#/t/${codeD}$`), 'senza la conferma del tavolo il telefono resta al suo posto');
  assert.equal((await ricordi(elena, codeD)).seduto, '1');
  assert.ok((await ricordi(elena, codeD)).tavoli.includes(codeD), 'il tavolo resta tra gli ultimi');
  // senza risposta entro mossaMs il telefono rifà il collegamento (net.js, send): l'«esci» trattenuto resta su quello
  // vecchio, chiuso. Si aspetta il collegamento nuovo, poi si trattiene l'«esci» che parte da lì.
  await elena.waitForFunction(() => window.__ws !== window.__wsTrattenuto && window.__ws?.readyState === 1 && window.__stato?.me);
  // il foglio aperto come da «Ricollega la TV» a fine partita, mentre il capotavola tocca «Ancora»; qui nel salotto con
  // «Via!»: il via arriva al tavolo prima dell'«esci», che il tavolo rifiuta ('iniziata'), e il posto resta
  await apriFoglio(elena);
  await elena.click('#aiuto-tv [data-act="specchio"]');
  await dario.waitForSelector('[data-act="via"]:not([disabled])');
  await dario.click('[data-act="via"]');
  await elena.waitForFunction(() => window.__stato?.table.phase === 'partita');
  await elena.evaluate(() => window.__lascia());
  await elena.locator('.avviso-errore', { hasText: 'Il posto resta tuo per tutta la partita' }).waitFor();
  await elena.waitForTimeout(2000);   // oltre gli 1,5 s dopo cui «Lascia il tavolo» esce anche senza conferma
  assert.match(elena.url(), new RegExp(`#/t/${codeD}$`), 'il via prima dell\'«esci»: il telefono resta al suo posto');
  assert.equal(await elena.locator('#aiuto-tv[open] button[disabled]', { hasText: 'Prima finisci la partita' }).count(), 1);
  await elena.keyboard.press('Escape');
  await elena.waitForSelector('.tel-mano [data-card]');
  assert.equal((await ricordi(elena, codeD)).seduto, '1');
  assert.ok((await ricordi(elena, codeD)).tavoli.includes(codeD));
  const stD = await dario.evaluate(() => window.__stato);
  assert.deepEqual(stD.table.members.map((m) => m.name).sort(), ['Dario', 'Elena']);
  assert.ok(stD.table.members.every((m) => m.seat != null && m.on), 'Elena è seduta e collegata: nessun fantasma');

  console.log('· dalla pagina d\'inizio: «Usa come tavolo» apre un tavolo come TV, con il QR; il primo telefono che entra è il capotavola (#5)');
  // il browser di una TV senza Chromecast (o un computer, un tablet): niente trasmissione, si va con le frecce del telecomando
  const schermo = await page({ viewport: { width: 1920, height: 1080 } }, 'Schermo', [SENZA_TRASMISSIONE]);
  // le frecce restano nei campi e nelle scelte a gruppo; escono solo dal codice (main.js, nelCampo)
  await schermo.goto(`${srv.url}/#/leghe/nuova`);
  // la scelta a gruppo «formula» (classifica, scontri, eliminazione, arena); giorno e ora sono campi del browser
  await schermo.waitForSelector('[data-form="lega-nuova"] input[name="formula"]');
  const formula = () => schermo.evaluate(() => ({ scelta: document.querySelector('input[name="formula"]:checked')?.value, fuoco: document.activeElement?.name }));
  await schermo.focus('input[name="formula"]:checked');
  const primaF = await formula();
  await schermo.keyboard.press('ArrowDown');
  const dopoF = await formula();
  assert.equal(dopoF.fuoco, 'formula', `con giù il fuoco resta nella scelta della formula: ${JSON.stringify(dopoF)}`);
  assert.notEqual(dopoF.scelta, primaF.scelta, `con giù la formula cambia: ${JSON.stringify([primaF, dopoF])}`);
  for (const campo of ['inizioGiorno', 'inizioOra']){
    await schermo.focus(`input[name="${campo}"]`);
    await schermo.keyboard.press('ArrowDown');
    assert.equal(await schermo.evaluate(() => document.activeElement?.name), campo, `giù nel campo «${campo}»: il fuoco resta`);
  }
  for (const campo of ['nomeLega', 'nome']){
    await schermo.focus(`input[name="${campo}"]`);
    for (const k of ['ArrowDown', 'ArrowUp']){
      await schermo.keyboard.press(k);
      assert.equal(await schermo.evaluate(() => document.activeElement?.name), campo, `${k} nel campo «${campo}»: il fuoco resta`);
    }
  }
  await schermo.goto(srv.url);
  await schermo.waitForSelector('.inizio [data-act="schermo-tavolo"]');
  // da 600 px in su c'è il pulsante (sul telefono no: hub-tavolo.mjs); nessuna promessa sotto il marchio
  assert.equal(await schermo.locator('.inizio .inizio-promessa').count(), 0);
  assert.equal((await schermo.innerText('.inizio [data-act="schermo-tavolo"] span:not(.solo-voce)')).trim(), 'Usa questo schermo come TV');
  await schermo.focus('.inizio .gioca-home');
  // sul computer largo (lato.js) codice e pulsante stanno in fondo al menu a sinistra, subito prima di «Gioca»: su
  const freccia = await schermo.evaluate(() => document.querySelector('.lato') ? 'ArrowUp' : 'ArrowDown');
  for (let i = 0; i < 4 && !await schermo.evaluate(() => document.activeElement?.dataset.act === 'schermo-tavolo'); i++) await schermo.keyboard.press(freccia);
  assert.equal(await schermo.evaluate(() => document.activeElement?.dataset.act), 'schermo-tavolo', 'con le frecce del telecomando si arriva al pulsante, anche passando dal codice');
  await schermo.screenshot({ path: `${OUT}tx-05-inizio-schermo.png` });
  await schermo.keyboard.press('Enter');
  await schermo.waitForSelector('.tv-salotto .tv-qr svg');
  const codeS = new URL(schermo.url()).hash.match(/^#\/tv\/([A-Z]{5})$/)?.[1];
  assert.ok(codeS, `dritto alla pagina della TV: ${schermo.url()}`);
  assert.equal((await schermo.textContent('.tv-codice')).trim(), codeS);
  const qr = await schermo.locator('.tv-qr').boundingBox();
  assert.ok(qr && qr.width > 150 && qr.y >= 0 && qr.y + qr.height <= 1080, `il QR si vede subito, intero: ${JSON.stringify(qr)}`);
  assert.equal(await schermo.locator('.tv-seduti .membri li').count(), 0, 'lo schermo non si siede: nessun nome, nessun posto');
  assert.equal(await schermo.locator('.tv-mie').count(), 0);
  assert.match(await schermo.textContent('.tv-gioco'), /Chi entra per primo diventa capotavola e sceglie il gioco./);
  assert.deepEqual(await ricordi(schermo, codeS), { seduto: null, tavoli: [] }, 'il tavolo non si ricorda come un posto di questo schermo');
  await schermo.screenshot({ path: `${OUT}tx-06-schermo-tavolo.png` });
  // un telefono inquadra il QR (l'indirizzo del QR è joinUrl: #/t/CODICE), scrive il nome ed è il capotavola
  const fede = await page({ ...devices['Pixel 7'] }, 'Fede', [SENZA_TRASMISSIONE, SPIA_STATO]);
  await fede.goto(`${srv.url}/#/t/${codeS}`);
  await fede.fill('input[name="name"]', 'Fede');
  await fede.click('[data-form="nome"] button[type="submit"]');
  await fede.waitForSelector('.salotto [data-act="cambia-gioco"]');
  const stF = await fede.evaluate(() => window.__stato);
  assert.equal(stF.me.capo, true, 'il primo telefono che entra è il capotavola');
  assert.equal(stF.table.tv, 1, 'il tavolo sa che la TV c\'è');
  await schermo.waitForFunction(() => /Fede/.test(document.querySelector('.tv-membri')?.textContent || ''));
  assert.match(await schermo.textContent('.tv-membri'), /Fede\s*Capotavola/);
  assert.match(await schermo.textContent('.tv-gioco'), /Fede sceglie il gioco/);
  // il capotavola sceglie il gioco dal telefono: la TV lo mostra
  await fede.click('.salotto [data-act="cambia-gioco"]');
  await fede.click('#foglio-giochi [data-act="gioco"][data-id="briscola"]');
  await schermo.waitForFunction(() => /Briscola/.test(document.querySelector('.tv-gioco-fascia')?.textContent || ''));
  await fede.waitForSelector('.salotto [data-act="via"]');
  await schermo.waitForTimeout(450);
  await schermo.screenshot({ path: `${OUT}tx-07-schermo-capotavola.png` });

  console.log('· Chrome su Android: il Cast SDK con il ricevitore «Desco» (6FCB88E9) e il codice del tavolo sul canale');
  {
    const gino = await page({ ...devices['Pixel 7'], android: true }, 'Gino', FAKE_SENDER);
    // il Cast SDK finto: requestSession «si collega» subito e ricorda i messaggi
    await gino.route('https://www.gstatic.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: `
      window.__cast = { opzioni: null, messaggi: [] };
      const ascolta = [];
      window.chrome = window.chrome || {}; window.chrome.cast = { AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' } };
      const sessione = { getSessionId: () => 's1', sendMessage: (ns, m) => { window.__cast.messaggi.push([ns, m]); return Promise.resolve(); } };
      const ctx = { setOptions: (o) => { window.__cast.opzioni = o; }, requestSession: () => Promise.resolve(), getCurrentSession: () => sessione,
        addEventListener: (t, f) => ascolta.push(f), endCurrentSession: () => ascolta.forEach((f) => f({ sessionState: 'SESSION_ENDED' })) };
      window.cast = { framework: { CastContext: { getInstance: () => ctx }, CastContextEventType: { SESSION_STATE_CHANGED: 'cambia' }, SessionState: { SESSION_ENDED: 'SESSION_ENDED' } } };
      setTimeout(() => window.__onGCastApiAvailable(true));` }));
    const c = await apriConTv(gino, 'scopa', 'Gino');
    await gino.click('.salotto [data-act="dove"][data-val="tv"]');
    await gino.waitForFunction(() => window.__cast?.messaggi.length > 0);
    const cast = await gino.evaluate(() => window.__cast);
    assert.equal(cast.opzioni.receiverApplicationId, '6FCB88E9');
    assert.deepEqual(cast.messaggi, [['urn:x-cast:it.desco.tavolo', { codice: c, lingua: 'it' }]]);
    assert.equal(await gino.evaluate(() => window.__aperti.length), 0, 'su Android niente Presentation API: non trova mai la TV');
    assert.equal(await gino.locator('#aiuto-tv[open]').count(), 0);
  }

  console.log('· app Desco per Android: «TV» chiede all\'app la lista degli schermi (ponte DescoApp) e la risposta «collegata» la segna');
  {
    const APP = () => { window.DescoApp = { collegaTv(c){ window.__chiesto = c; setTimeout(() => window.__descoTv({ stato: 'collegata', codice: c, nome: '[TV] Prova' }), 50); }, scollegaTv(){ window.__scollegata = true; }, versione: () => '0.1.0' }; };
    const ugo = await page({ ...devices['Pixel 7'], android: true }, 'Ugo', APP);
    const c = await apriConTv(ugo, 'briscola', 'Ugo');
    await ugo.click('.salotto [data-act="dove"][data-val="tv"]');
    await ugo.waitForFunction(() => window.__chiesto);
    assert.equal(await ugo.evaluate(() => window.__chiesto), c);
    assert.equal(await ugo.locator('#aiuto-tv[open]').count(), 0, 'nell\'app niente foglio d\'aiuto: la lista è dell\'app');
  }

  console.log('· Android senza Cast (Samsung Internet): il foglio dà l\'indirizzo da aprire sul computer');
  {
    const lia = await page({ ...devices['Pixel 7'], android: true }, 'Lia');
    await lia.route('https://www.gstatic.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: 'setTimeout(() => window.__onGCastApiAvailable(false));' }));
    const c = await apriConTv(lia, 'scopa', 'Lia');
    await lia.click('.salotto [data-act="dove"][data-val="tv"]');
    await lia.waitForSelector('#aiuto-tv[open] .indirizzo-tv');
    assert.equal(await lia.locator('#aiuto-tv .avviso.errore').count(), 0);
    assert.match(await lia.textContent('#aiuto-tv .indirizzo-tv'), new RegExp(`/#/tv/${c}$`));
    await lia.screenshot({ path: `${OUT}tx-08-android-computer.png` });
  }

  console.log('· ricevitore Cast (/?ricevitore=cast): con il codice dal telefono la TV mostra il tavolo');
  {
    const tvc = await page({ viewport: { width: 1280, height: 720 } }, 'Ricevitore');
    // il framework del ricevitore finto: tiene l'ascoltatore del canale e lo espone alla prova
    await tvc.route('https://www.gstatic.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: `
      window.__avviato = null; window.__ascolta = {};
      window.cast = { framework: { system: { MessageType: { JSON: 'JSON' } },
        CastReceiverOptions: function(){},
        CastReceiverContext: { getInstance: () => ({ addCustomMessageListener: (ns, f) => { window.__ascolta[ns] = f; }, start: (o) => { window.__avviato = o; } }) } } };` }));
    const codeR = await apriConTv(await page({ ...devices['Pixel 7'] }, 'Ivo'), 'briscola', 'Ivo');
    await tvc.goto(`${srv.url}/?ricevitore=cast`);
    await tvc.waitForFunction(() => window.__avviato && window.__ascolta['urn:x-cast:it.desco.tavolo']);
    assert.equal(await tvc.evaluate(() => window.__avviato.disableIdleTimeout), true, 'il ricevitore non si chiude da solo');
    await tvc.evaluate((c) => window.__ascolta['urn:x-cast:it.desco.tavolo']({ data: { codice: c } }), codeR);
    await tvc.waitForSelector('.tv-codice');
    assert.equal((await tvc.textContent('.tv-codice')).trim(), codeR);
    assert.equal(await tvc.evaluate(() => document.documentElement.dataset.ricevitore), '1', 'sul ricevitore niente comandi di duplicazione');
  }

  assert.deepEqual(errors, []);
  console.log('OK: trasmissione (con Presentation API finta) superata');
} finally {
  await browser.close();
  await srv.close();
}
