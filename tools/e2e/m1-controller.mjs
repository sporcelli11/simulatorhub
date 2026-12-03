// Prova nel browser (livello L1) del traguardo M1 «il controller parla»: schermo e telefono in due pagine Chromium,
// servizio di abbinamento locale, WebRTC vero tra le due pagine. Il telefono è SIMULATO: i campioni di devicemotion
// sono sintetici (test/helpers/sim.mjs) e vengono inviati alla pagina come eventi del browser. Non sostituisce la prova
// con il telefono vero (L2): verifica il flusso, il protocollo, la rilevazione degli assi e la ripresa.
// Uso: npm run e2e   (costruisce dist/ e lancia la prova). Opzioni: SHOTS=cartella per gli screenshot.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { simulate, rng, gauss } from '../../test/helpers/sim.mjs';
import { deviceToGyro, unit } from '../../packages/platform/src/motion-frames.js';
import { parseRecording } from '../../packages/platform/src/recording.js';
import { readFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium, devices } = playwright;
const SHOTS = process.env.SHOTS || '';
// Chromium recente espone DeviceMotionEvent.requestPermission(): senza permesso concesso risponde «denied»
const SENSORS = ['accelerometer', 'gyroscope'];

// sessione sintetica: fermo in posa neutra, rotazione lenta (calibrazione), poi 3 colpi veloci e movimento leggero
function motionScript({ order = 'xyz', sign = 1, seed = 5, calm = false } = {}){   // calm: niente oscillazione prima dei colpi (non sposta la scelta nell'hub)
  const swing = (t, at) => { const d = (t - at)/90; return Math.abs(d) < 3 ? 900*Math.exp(-d*d) : 0; };
  // calibrazione guidata dal movimento: avanti, dritto, indietro, dritto, destra, dritto, sinistra, dritto
  // (ogni tratto 500 ms a 80 °/s = 40°, poi 250 ms fermo). Rotazione +x = cima verso chi gioca, +z = cima a sinistra.
  const SEG = [[-1, 0], [1, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [0, 1], [0, -1]];
  const frames = simulate({ durationMs: 12000, gravity0: unit([.03, .995, .06]), seed, jitterMs: 1,
    omega: t => {
      if (t < 900) return [0, 0, 0];
      if (t < 6900){ if (calm) return [0, 0, 0]; const k = Math.floor((t - 900)/750), u = (t - 900) % 750; return u < 500 ? [80*SEG[k][0], 0, 80*SEG[k][1]] : [0, 0, 0]; }
      const s = swing(t, 8000) - swing(t, 9200) + swing(t, 10400);
      return [8*Math.sin(t/300) + .2*s, s, 6*Math.cos(t/250)];
    } });
  const r = rng(seed), r1 = x => Math.round(x*10)/10;
  return frames.map(f => ({ rot: deviceToGyro(f.gyro.map(x => x + .6*gauss(r)), order).map(r1),
    acc: f.accel.map(x => r1(sign*x)), accG: f.accelG.map(x => r1(sign*x)) }));
}
// nella pagina: manda i campioni come DeviceMotionEvent a 60 Hz, in ciclo
const playMotion = samples => {
  clearInterval(window.__motionTimer);                                         // una sola simulazione alla volta
  let i = 0;
  const ev = s => new DeviceMotionEvent('devicemotion', { interval: 16.7,
    rotationRate: { alpha: s.rot[0], beta: s.rot[1], gamma: s.rot[2] },
    acceleration: { x: s.acc[0], y: s.acc[1], z: s.acc[2] },
    accelerationIncludingGravity: { x: s.accG[0], y: s.accG[1], z: s.accG[2] } });
  window.__motionTimer = setInterval(() => { window.dispatchEvent(ev(samples[i])); i = (i + 1) % samples.length; }, 1000/60);
};
// telefono senza giroscopio: solo accelerazioni
const playNoGyro = () => {
  window.__motionTimer = setInterval(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { interval: 16.7,
    acceleration: { x: 0, y: 0, z: 0 }, accelerationIncludingGravity: { x: .3, y: 9.6, z: 1.2 } })), 1000/60);
};
// telefono fermo con la cima inclinata di deg gradi a destra (negativo: a sinistra), senza rotazione
const playPose = deg => {
  clearInterval(window.__motionTimer);
  const r = deg*Math.PI/180, g = 9.81;
  window.__motionTimer = setInterval(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { interval: 16.7,
    rotationRate: { alpha: 0, beta: 0, gamma: 0 }, acceleration: { x: 0, y: 0, z: 0 },
    accelerationIncludingGravity: { x: -g*Math.sin(r), y: g*Math.cos(r), z: 0 } })), 1000/60);
};
const setHidden = hidden => {
  Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
  Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
};

const step = (name) => console.log(`· ${name}`);
// BASE=https://… prova il sito pubblicato (servizio di abbinamento vero su Cloudflare) invece del server locale
const BASE = process.env.BASE || '';
const srv = BASE ? { url: BASE.replace(/\/$/, ''), close: async () => {} } : await startDevServer({ port: 0 });
const proxy = BASE && (process.env.HTTPS_PROXY || process.env.https_proxy) ? { server: process.env.HTTPS_PROXY || process.env.https_proxy } : undefined;
const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'], ...(proxy ? { proxy } : {}) });
let ok = false;
try {
  if (SHOTS) await mkdir(SHOTS, { recursive: true });
  const screenCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  const screen = await screenCtx.newPage();
  screen.on('pageerror', e => console.error('errore nello schermo:', e.message));
  await screen.goto(srv.url + '/?labfast&gioco=prova');
  await screen.waitForSelector('#qr[data-url]');
  const qrUrl = await screen.getAttribute('#qr', 'data-url');
  assert.match(qrUrl, /\/controller\/#s=[\w-]{22}&k=[\w-]{22}$/);
  step(`schermo: stanza aperta, QR ${qrUrl.replace(srv.url, '')}`);

  const phoneCtx = await browser.newContext({ ...devices['Pixel 7'], permissions: SENSORS });
  const phone = await phoneCtx.newPage();
  phone.on('pageerror', e => console.error('errore nel telefono:', e.message));
  await phone.goto(qrUrl);
  await phone.waitForSelector('#v-safety:not([hidden])');
  assert.match(await phone.textContent('#v-safety'), /laccio da polso/);
  assert.equal(await phone.isEnabled('#go'), true);              // l'avviso non blocca: «Continua» è sempre attivo
  step('telefono: avviso di sicurezza mostrato, «Continua» attivo');
  if (SHOTS) await phone.screenshot({ path: `${SHOTS}/telefono-avviso.png` });

  await phone.evaluate(playMotion, motionScript());
  await phone.click('#go');
  await phone.waitForFunction(() => window.__simhubCtl?.axes?.order, null, { timeout: 15000 });
  const axes = await phone.evaluate(() => window.__simhubCtl.axes);
  assert.equal(axes.order, 'xyz'); assert.equal(axes.sign, 1);
  step(`telefono: assi rilevati dai dati (ordine ${axes.order}, segno ${axes.sign}, da ${axes.signFrom}; errori ${JSON.stringify(axes.scores)})`);

  await screen.waitForSelector('.chip[data-seat="p1"][data-state="ready"]', { timeout: 15000 });
  await phone.waitForSelector('#v-ready:not([hidden])');
  step('schermo: giocatore 1 «pronto» (sessione del controller: abbinamento → calibrazione → pronto)');

  await screen.waitForFunction(() => window.__simhubScreen.seats.get('p1')?.cands.some(c => c.phase === 'peak'), null, { timeout: 15000 });
  const info = await screen.evaluate(() => {
    const s = window.__simhubScreen.seats.get('p1'), t = performance.now();
    return { hz: s.health.rate(t).hz, peaks: s.cands.filter(c => c.phase === 'peak').map(c => c.data.peakDps), caps: s.caps, path: s.path,
      rtt: s.clock.stats(), lat: s.lat.length };
  });
  assert.ok(info.hz > 45, `campioni ricevuti ${info.hz} Hz`);
  assert.ok(info.peaks.length >= 1);
  assert.equal(info.caps.axisOrder, 'xyz');
  step(`schermo: ${info.hz.toFixed(1)} Hz ricevuti, picchi dal telefono ${info.peaks.join(', ')} °/s, percorso ${info.path?.local ?? '—'}, giro ${info.rtt?.min?.toFixed(1)} ms`);
  // hub: ci si sposta tra gli impianti inclinando il telefono; un colpo fa entrare; il gioco prende lo schermo,
  // riceve i colpi, e all'uscita si torna al centro sportivo con il telefono ancora collegato
  assert.equal(await screen.evaluate(() => window.__simhubScreen.venue), 'table-tennis');
  // i colpi già fatti hanno aperto il primo impianto giocabile (il tennis tavolo): si torna al centro sportivo, telefono fermo
  await phone.evaluate(playMotion, motionScript({ seed: 5 }));                   // nuovi colpi, se quelli di prima sono finiti durante la calibrazione
  await screen.waitForFunction(() => document.body.dataset.life !== 'hub' && document.body.dataset.life !== 'loading', null, { timeout: 30000 });
  await phone.evaluate(playPose, 0); await phone.waitForTimeout(600);
  await screen.evaluate(() => window.__simhubScreen.exitGame());
  await screen.waitForFunction(() => document.body.dataset.life === 'hub', null, { timeout: 15000 });
  assert.equal(await screen.isVisible('#pair'), false);                       // con un telefono collegato il codice si ritira
  // inclinazione a destra tenuta: l'impianto successivo (riprova se il primo tentativo cade in un momento morto)
  for (let k = 0; k < 4 && await screen.evaluate(() => window.__simhubScreen.venue) !== 'prova'; k++){
    await phone.evaluate(playPose, 0); await phone.waitForTimeout(700);
    await phone.evaluate(playPose, 35); await phone.waitForTimeout(1200);
  }
  await phone.evaluate(playPose, 0);
  assert.equal(await screen.evaluate(() => window.__simhubScreen.venue), 'prova', `vita ${await screen.evaluate(() => document.body.dataset.life + ' ' + JSON.stringify(window.__simhubScreen.life.history.map(h => h.ev + (h.ok ? '' : '!') + '>' + (h.to || h.from))) + ' ' + window.__simhubScreen.venue)}`);
  await phone.evaluate(playMotion, motionScript({ seed: 6, calm: true }));
  await screen.waitForFunction(() => document.body.dataset.life === 'title', null, { timeout: 20000 });
  assert.equal(await screen.isVisible('#hub'), false);
  await screen.click('[data-a="start"]');
  await screen.waitForFunction(() => /colpi [1-9]/.test(document.getElementById('prova-state')?.textContent || ''), null, { timeout: 15000 });
  await screen.click('[data-a="finish"]');
  assert.equal(await screen.evaluate(() => document.body.dataset.life), 'results');
  await phone.evaluate(playPose, 0);                                             // telefono fermo: niente colpi nell'hub
  await screen.waitForTimeout(400);
  await screen.click('[data-a="exit"]');
  await screen.waitForFunction(() => document.body.dataset.life === 'hub', null, { timeout: 10000 });
  assert.deepEqual(await screen.evaluate(() => [window.__provaDisposed, document.getElementById('stage').childElementCount]), [true, 0]);
  await screen.waitForSelector('.chip[data-seat="p1"][data-state="ready"]');
  await phone.evaluate(playPose, 0);
  await screen.keyboard.press('ArrowLeft');
  assert.equal(await screen.evaluate(() => window.__simhubScreen.venue), 'bowling');
  step('hub: impianto scelto inclinando il telefono, un colpo fa entrare nel gioco, i colpi arrivano al gioco, uscita con rilascio di tutto e ritorno al centro sportivo');
  if (SHOTS){ await screen.waitForTimeout(700); await screen.screenshot({ path: `${SHOTS}/schermo-collegato.png` }); await phone.screenshot({ path: `${SHOTS}/telefono-pronto.png` }); }

  // schermo del telefono spento e riacceso
  await phone.evaluate(setHidden, true);
  await screen.waitForFunction(() => !window.__simhubScreen.seats.get('p1').health.status(performance.now()).visible);
  await phone.evaluate(setHidden, false);
  await screen.waitForFunction(() => window.__simhubScreen.seats.get('p1').health.status(performance.now()).visible);
  step('telefono nascosto e di nuovo visibile: lo schermo lo vede (vis)');

  // collegamento diretto «muto» (come dopo uno stacco della Wi-Fi): il telefono non manda più nulla ma resta visibile
  await phone.evaluate(() => { const r = window.__simhubCtl.rtc; r.sendFast = () => false; r.sendCtl = () => false; });
  await screen.waitForFunction(() => (window.__simhubScreen.seats.get('p1').mutes || 0) >= 1, null, { timeout: 10000 });
  await screen.waitForFunction(() => { const s = window.__simhubScreen.seats.get('p1'); return s.rtc?.open && s.health.rate(performance.now()).hz > 40; }, null, { timeout: 20000 });
  step('collegamento diretto muto: lo schermo lo rifà da solo e i campioni ripartono');

  // il telefono ricarica la pagina: rientra nello stesso posto con la chiave di ripresa, senza QR nuovo
  await phone.reload();
  await phone.waitForSelector('#v-safety:not([hidden])');
  await phone.evaluate(playMotion, motionScript({ seed: 8 }));
  await phone.click('#go');
  await phone.waitForFunction(() => window.__simhubCtl?.seat === 'p1' && window.__simhubCtl?.welcomed, null, { timeout: 20000 });
  assert.equal(await screen.evaluate(() => window.__simhubScreen.seats.size), 1);
  const reloadAt = await screen.evaluate(() => performance.now());
  // i gesti dopo la ricarica arrivano (la numerazione dei candidati riparte da 0: lo schermo non li deve scartare)
  await screen.waitForFunction(at => window.__simhubScreen.seats.get('p1').cands.some(c => c.phase === 'peak' && c.at > at), reloadAt, { timeout: 20000 });
  // i colpi della calibrazione possono aver fatto entrare in un gioco: telefono fermo, si aspetta che un eventuale
  // ingresso in corso (tuffo + caricamento) finisca, poi si torna al centro sportivo
  await phone.evaluate(playPose, 0);
  await screen.waitForTimeout(2500);
  await screen.evaluate(() => (document.body.dataset.life !== 'hub' ? window.__simhubScreen.exitGame() : null));
  await screen.waitForFunction(() => document.body.dataset.life === 'hub', null, { timeout: 15000 });
  step('telefono ricaricato: rientrato come giocatore 1 con la chiave di ripresa, e i suoi gesti arrivano ancora');

  // secondo telefono con assi «come un browser diverso» (ordine z,x,y e segno opposto): posto p2, assi rilevati
  const qr2 = await screen.getAttribute('#qr', 'data-url');
  assert.notEqual(qr2, qrUrl);                                    // il codice usato non vale più
  const phone2 = await (await browser.newContext({ ...devices['iPhone 14'], permissions: SENSORS })).newPage();
  await phone2.goto(qr2);
  await phone2.evaluate(playMotion, motionScript({ order: 'zxy', sign: -1, seed: 11 }));
  await phone2.click('#go');
  await phone2.waitForFunction(() => window.__simhubCtl?.axes?.order, null, { timeout: 15000 });
  const axes2 = await phone2.evaluate(() => window.__simhubCtl.axes);
  assert.equal(axes2.order, 'zxy'); assert.equal(axes2.sign, -1);
  await screen.waitForSelector('.chip[data-seat="p2"][data-state="ready"]', { timeout: 15000, state: 'attached' });
  assert.equal(await screen.evaluate(() => document.body.dataset.life), 'hub', 'il secondo telefono non comanda: si resta nel centro sportivo');
  step(`secondo telefono: giocatore 2, assi rilevati ordine ${axes2.order} e segno ${axes2.sign}`);

  // lo schermo ricarica la pagina: stessa stanza, i due telefoni si ricollegano da soli
  await phone2.evaluate(playPose, 0);
  await screen.reload();
  await screen.waitForSelector('.chip[data-seat="p1"][data-state="ready"]', { timeout: 20000 });
  await screen.waitForSelector('.chip[data-seat="p2"][data-state="ready"]', { timeout: 20000 });
  step('schermo ricaricato: stessa stanza, giocatori 1 e 2 di nuovo «pronti» senza nuovo QR');

  // telefono senza giroscopio: niente calibrazione infinita, avviso chiaro, assi «non verificati»
  const phone4 = await (await browser.newContext({ ...devices['Pixel 7'], permissions: SENSORS })).newPage();
  await phone4.goto(await screen.getAttribute('#qr', 'data-url'));
  await phone4.evaluate(playNoGyro);
  await phone4.click('#go');
  await phone4.waitForSelector('#v-ready:not([hidden])', { timeout: 8000 });
  assert.match(await phone4.textContent('#warn'), /giroscopio/);
  step('telefono senza giroscopio: avviso chiaro e calibrazione chiusa come «assi non verificati»');

  // laboratorio: senza consenso non parte; con il consenso chiede i gesti, registra e dà il file da scaricare
  await screen.evaluate(() => { window.__simhubScreen.focus = 'p1'; });
  await screen.waitForSelector('.chip[data-seat="p1"][data-state="ready"]');
  await screen.click('#tools-toggle');
  assert.equal(await screen.isDisabled('#lab-start'), true);
  await screen.check('#lab-consent');
  await screen.waitForFunction(() => !document.getElementById('lab-start').disabled);
  await screen.click('#lab-start');
  await phone.waitForFunction(() => /ORA!/.test(document.getElementById('fb').textContent), null, { timeout: 10000 });
  await screen.waitForSelector('#lab-result:not([hidden])', { timeout: 40000 });
  const [dl] = await Promise.all([screen.waitForEvent('download'), screen.click('#lab-download')]);
  const rec = parseRecording(await readFile(await dl.path(), 'utf8'));
  assert.equal(rec.meta.plan.game, 'table-tennis');
  assert.equal(rec.labels.length, 4);
  assert.ok(rec.frames.length > 300, `campioni ${rec.frames.length}`);
  assert.match(dl.suggestedFilename(), /^simulatorhub-table-tennis-\d{4}-\d{2}-\d{2}\.jsonl$/);
  if (SHOTS) await screen.screenshot({ path: `${SHOTS}/schermo-laboratorio.png` });
  await screen.click('#tools-close');
  step(`laboratorio: consenso obbligatorio, istruzioni anche sul telefono, file ${dl.suggestedFilename()} con ${rec.frames.length} campioni e ${rec.labels.length} etichette`);

  // il QR vecchio (già usato) non fa entrare
  const phone3 = await (await browser.newContext({ ...devices['Pixel 7'], permissions: SENSORS })).newPage();
  await phone3.goto(qrUrl);
  await phone3.evaluate(playMotion, motionScript());
  await phone3.click('#go');
  await phone3.waitForSelector('#v-error:not([hidden])', { timeout: 10000 });
  assert.match(await phone3.textContent('#err-text'), /Codice scaduto o già usato/);
  step('QR già usato: rifiutato con un messaggio chiaro');
  ok = true;
} finally {
  await browser.close();
  await srv.close();
}
console.log(ok ? 'PROVA M1 NEL BROWSER: OK' : 'PROVA M1 NEL BROWSER: FALLITA');
process.exit(ok ? 0 : 1);
