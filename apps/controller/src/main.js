// Controller · pagina del telefono (MS-P3-02). Flusso: QR → avviso di sicurezza (mai bloccante) → sensori →
// abbinamento → calibrazione comune (segno dalla posa, ordine degli assi da una rotazione lenta) → collegamento diretto
// → campioni a 60 Hz e candidati delle primitive calcolati qui (il telefono decide, lo schermo mostra).
// docs/MULTISPORT_ARCHITECTURE.md §5, docs/MOTION_CONTROLLER_SPEC.md §1, §4.

import '@fontsource-variable/big-shoulders';
import '@fontsource-variable/atkinson-hyperlegible-next';
import { isRoomId, isToken, ERR } from '../../../packages/protocol/src/signal.js';
import { parsePeerMessage, PEER_VERSION } from '../../../packages/protocol/src/peer.js';
import { encodeFrame } from '../../../packages/protocol/src/frame.js';
import { createSignalClient, signalUrl } from '../../../packages/net/src/signal-client.js';
import { createRtcLink } from '../../../packages/net/src/rtc-link.js';
import { frameFromRawMotion } from '../../../packages/platform/src/motion-contracts.js';
import { createAngularPeakDetector } from '../../../packages/platform/src/motion-primitives.js';
import { createAxisDetector } from '../../../packages/platform/src/axis-detect.js';
import { createCalGuide } from '../../../packages/platform/src/cal-guide.js';
import { phoneDemo, setPhoneDemo } from '../../shared/phone-demo.js';
import { deviceClass } from '../../shared/device.js';
import { GAME_LOOK } from '../../shared/games.js';
import { requestMotionPermission, startSensors, createWakeLock, sensorBlockers } from './sensors.js';

const $ = id => document.getElementById(id);
const VIEWS = ['v-intro', 'v-safety', 'v-cal', 'v-ready', 'v-error'];
const show = v => VIEWS.forEach(id => { $(id).hidden = id !== v; });
const banner = (text, kind = 'warn') => { const b = $('banner'); b.hidden = !text; b.textContent = text || ''; b.className = `banner ${kind}`; };
// avvisi che restano (telefono senza giroscopio, browser interno, pagina non sicura): banner() non li cancella
const warn = text => { const w = $('warn'); w.hidden = !text; w.textContent = text || ''; };
const fail = (title, text, retry = true) => { $('err-title').textContent = title; $('err-text').textContent = text; $('retry').hidden = !retry; show('v-error'); };

const params = new URLSearchParams(location.hash.slice(1));
const room = params.get('s'), code = params.get('k');
const keyR = `simhub:r:${room}`;
const device = deviceClass();
const wake = createWakeLock();
const state = {
  sensors: null, sig: null, rtc: null, seat: null, welcomed: false, mode: null,
  axes: { order: null, sign: null, signFrom: null, scores: null }, calibrating: false, detector: null, calStart: 0,
  seq: 0, gcN: 0, peak: createAngularPeakDetector(), lastPeak: null, recent: [],
};
// per le prove nel browser (tools/e2e): stato leggibile, nessun dato personale
window.__simhubCtl = state;

// ── avvio ──
if (!isRoomId(room) || (code && !isToken(code))){
  show('v-intro');
} else {
  show('v-safety');
  const blockers = sensorBlockers(window, device);
  if (blockers.includes('inapp')) warn('Sembra un browser interno a un\'app: se i sensori non partono, apri la pagina in Chrome o Safari.');
  else if (blockers.includes('insicuro')) warn('Pagina non sicura (serve HTTPS): i sensori non partiranno.');
}

$('go').addEventListener('click', () => {
  // iPhone: il permesso va chiesto per primo, dentro il tocco, prima di ogni await (R-SEN-4)
  const perm = requestMotionPermission();
  wake.request();
  $('go').disabled = true;
  perm.then(async r => {
    if (r === 'denied') return fail('Sensori non consentiti', device.platform === 'ios'
      ? 'Il browser ha negato l\'accesso al movimento. Ricarica la pagina e tocca «Consenti»; se non compare: Impostazioni › Safari › Movimento e orientamento.'
      : 'Il browser ha negato l\'accesso al movimento. Tocca il lucchetto accanto all\'indirizzo › Autorizzazioni › Sensori di movimento: consenti, poi ricarica.');
    if (r === 'unsupported') return fail('Sensori non disponibili', 'Questo browser non dà i sensori di movimento. Prova con Chrome (Android) o Safari (iPhone).', false);
    startMotion();
    connectSignal();
    startCalibration();
    setTimeout(() => {
      if (!state.sensors?.count) fail('Nessun dato dai sensori',
        'Il telefono non manda dati di movimento. Controlla di usare Chrome o Safari (non un browser dentro un\'app) e che la pagina sia in HTTPS.');
      else if (!state.sensors.hasGyro){
        warn('Questo telefono non ha il giroscopio (o il browser non lo dà): i giochi non potranno riconoscere i gesti.');
        // senza giroscopio la calibrazione non può finire: si chiude subito come «assi non verificati»
        if (state.calibrating) finishCalibration(state.detector.result());
      }
    }, 2500);
  });
});
$('retry').addEventListener('click', () => location.reload());
$('recal').addEventListener('click', () => startCalibration());
$('leave').addEventListener('click', () => {
  state.sig?.send({ t: 'leave' });
  state.rtc?.close();
  sessionStorage.removeItem(keyR);
  state.sensors?.stop();
  wake.release();
  fail('Sei uscito', 'Per giocare di nuovo inquadra il QR sullo schermo.', false);
});

// ── sensori, campioni e primitive ──
function startMotion(){
  state.sensors?.stop();
  state.sensors = startSensors({ onSample });
}
function onSample(s){
  if (state.calibrating) state.detector.feed(s);
  if (state.calibrating && state.calSign && s.accG){ state.guideT = s.t; state.guide.feed(s.accG.map(v => v*state.calSign), s.t); }
  if (s.rot){ state.recent.push({ t: s.t, g: s.rot }); while (state.recent.length && s.t - state.recent[0].t > 3000) state.recent.shift(); }
  if (!s.rot && !s.accG) return;
  const frame = frameFromRawMotion(s, { seq: state.seq++, order: state.axes.order || 'xyz', accSign: state.axes.sign || 1 });
  if (!frame) return;
  // la primitiva usa |ω|: non dipende dall'ordine degli assi né dalla mano
  for (const c of state.peak.feed(frame)){
    if (c.phase === 'peak') state.lastPeak = c;
    sendCandidate(c);
  }
  if (state.welcomed && state.rtc?.open) state.rtc.sendFast(encodeFrame(frame));
}
function sendCandidate(c){
  if (!state.welcomed || !state.rtc?.open) return;
  const msg = { t: 'gc', n: state.gcN++, c };
  state.rtc.sendCtl(msg);
  // copie veloci (0, 8, 24 ms): arrivano anche se il canale affidabile ritarda; lo schermo toglie i doppioni
  const text = JSON.stringify(msg);
  for (const ms of [0, 8, 24]) setTimeout(() => state.rtc?.sendFast(text), ms);
}

// ── calibrazione comune ──
function startCalibration(){
  state.detector = createAxisDetector();
  state.calibrating = true;
  state.calStart = performance.now();
  state.guide = createCalGuide(); state.calShown = null; state.calSign = null; state.guideT = null;
  show('v-cal');
  tickCalibration();
}
// Passi guidati dal movimento (richiesta dell'utente del 03/12, seconda prova: «graduale, non a countdown»): nessun
// tempo che scorre, la barra si riempie quanto si inclina davvero il telefono (packages/platform/src/cal-guide.js).
// Parole semplici e un telefono animato che mostra il movimento (richiesta dell'utente del 03/12: «non so cosa sia la
// cima di un telefono»). [titolo, testo, movimento del telefono animato]
const CAL_TEXT = {
  avanti: ['Piegalo in avanti', 'Piano, come nel disegno: lo schermo guarda verso il soffitto.', 'tilt-forward'],
  indietro: ['Ora piegalo verso di te', 'Piano, come nel disegno: lo schermo guarda verso il pavimento.', 'tilt-back'],
  destra: ['Ora piegalo a destra', 'Piano, come una lancetta che scende verso destra.', 'tilt-right'],
  sinistra: ['Ora piegalo a sinistra', 'Piano, come una lancetta che scende verso sinistra.', 'tilt-left'],
};
function calDemo(kind){
  if (!state.calDemo){ state.calDemo = phoneDemo(kind, { size: 170 }); $('cal-demo').replaceChildren(state.calDemo); }
  else setPhoneDemo(state.calDemo, kind);
}
function tickCalibration(){
  if (!state.calibrating) return;
  const r = state.detector.result();
  const elapsed = performance.now() - state.calStart;
  state.calSign = r.sign;
  const g = state.guide.state;
  if (r.need === 'posa'){
    $('cal-title').textContent = 'Tieni il telefono dritto';
    $('cal-text').textContent = 'In piedi davanti a te, con lo schermo verso di te. Fermo un attimo.';
    $('cal-bar').style.width = '0%';
    calDemo('hold');
  } else if (!state.guide.done){
    if (state.calShown !== g.step + g.phase){
      if (state.calShown != null && typeof navigator.vibrate === 'function') navigator.vibrate(30);
      state.calShown = g.step + g.phase;
    }
    const tx = CAL_TEXT[g.step];
    $('cal-title').textContent = g.phase === 'back' ? 'Bene. Torna dritto' : tx[0];
    $('cal-text').textContent = g.phase === 'back' ? 'Riportalo dritto davanti a te, con calma. Non c\'è fretta.' : tx[1];
    $('cal-bar').style.width = `${Math.round(100*g.progress)}%`;
    calDemo(g.phase === 'back' ? 'hold' : tx[2]);
  } else {
    // movimenti fatti ma assi non ancora riconosciuti: si continua a muoverlo piano finché i dati bastano
    $('cal-title').textContent = 'Ancora un momento';
    $('cal-text').textContent = 'Continua a piegarlo piano, in avanti e di lato.';
    calDemo('tilt-forward');
    $('cal-bar').style.width = '100%';
  }
  document.querySelectorAll('#cal-dots i').forEach((d, k) => { d.className = k < g.index ? 'done' : k === g.index && r.need !== 'posa' ? 'now' : ''; });
  const sc = r.scores;
  // bloccati: nessun progresso da 15 s (non un tempo massimo: chi va piano non viene interrotto)
  const stuck = r.need === 'posa' ? elapsed > 15000 && !state.calShown : state.guide.idleMs(state.guideT) > 15000;
  $('cal-step').textContent = stuck ? 'Non vedo il movimento. Riprova piano, oppure continua: lo schermo mostrerà «assi non verificati».' : '';
  // avanzamento allo schermo ogni ~0,5 s: si vede da lontano dove si ferma la calibrazione (prova L2 del 29/11)
  if (state.rtc?.open && performance.now() - (state.calSentAt || 0) > 500){
    state.calSentAt = performance.now();
    state.rtc.sendCtl({ t: 'cal', step: 'progress', data: { need: r.need, sign: r.sign, steps: sc.steps, xyz: sc.xyz, zxy: sc.zxy, ms: Math.round(elapsed), guide: g.step, k: Math.round(100*g.total) } });
  }
  if (stuck && !$('cal-skip')){
    const b = document.createElement('button');
    b.id = 'cal-skip'; b.className = 'btn secondary wide'; b.type = 'button'; b.textContent = 'Continua senza';
    b.addEventListener('click', () => finishCalibration(state.detector.result()));
    $('v-cal').append(b);
  }
  if (!r.need && state.guide.done){ finishCalibration(r); return; }
  setTimeout(tickCalibration, 80);
}
function finishCalibration(r){
  state.calibrating = false;
  state.calDone = true;
  $('cal-skip')?.remove();
  state.axes = { order: r.order, sign: r.sign, signFrom: r.signFrom, scores: r.scores };
  state.peak = createAngularPeakDetector();
  if (state.rtc?.open){ sendHello(); sendCalDone(); }
  show('v-ready');
  renderInfo();
}

function sendCalDone(){
  const a = state.axes;
  state.rtc?.sendCtl({ t: 'cal', step: 'done', data: { ...(a.scores || {}), order: a.order, sign: a.sign } });
}

// ── abbinamento e collegamento ──
function connectSignal(){
  const r = sessionStorage.getItem(keyR);
  state.mode = isToken(r) ? 'resume' : 'code';
  if (state.mode === 'code' && !code) return fail('Sessione scaduta', ERR.chiave, false);
  state.sig?.close();
  const sig = createSignalClient({
    url: signalUrl(location.href, room, 'ctl'),
    onOpen: () => sig.send(state.mode === 'resume' ? { t: 'join', v: 1, r: sessionStorage.getItem(keyR) } : { t: 'join', v: 1, k: code }),
    onMessage: onSignal,
    onState: (s, last) => {
      if (s === 'waiting') banner('Collegamento con il server perso: riprovo…');
      if (s === 'open') banner('');
      if (s === 'closed' && last?.reason === 'replaced') fail('Aperto altrove', 'Il controller è stato aperto in un\'altra pagina o scheda.', false);
    },
  });
  state.sig = sig;
}
function onSignal(m){
  switch (m.t){
    case 'joined':
      state.seat = m.seat;
      state.mode = 'resume';
      sessionStorage.setItem(keyR, m.r);
      $('seat').hidden = false;
      $('seat').textContent = `Giocatore ${m.seat.slice(1)}`;
      break;
    case 'sig':
      // un'offerta con un identificativo nuovo apre un collegamento nuovo; i messaggi dei collegamenti vecchi si ignorano
      if (m.data?.sdp?.type === 'offer' && m.data.lid !== state.rtc?.lid){ const old = state.rtc; state.rtc = null; old?.close(); state.rtc = newLink(m.data.lid); }
      state.rtc?.handleSignal(m.data).catch(() => {});
      break;
    case 'peer':
      if (m.seat === 'screen' && m.ev === 'away') banner('Lo schermo si è scollegato: aspetto che torni…');
      if (m.seat === 'screen' && m.ev === 'back') banner('');
      break;
    case 'err':
      // chiave di ripresa non più valida ma c'è ancora il codice del QR: si riprova con quello
      if (m.why === 'chiave' && code && state.mode === 'resume'){ sessionStorage.removeItem(keyR); setTimeout(connectSignal, 0); return; }
      fail('Collegamento non riuscito', ERR[m.why] || 'Errore sconosciuto.');
      break;
    case 'closed':
      sessionStorage.removeItem(keyR);
      fail('Stanza chiusa', 'Lo schermo ha chiuso la sessione. Inquadra il QR nuovo per giocare.', false);
      break;
  }
}
function newLink(lid){
  const link = createRtcLink({
    offerer: false,
    lid,
    sendSignal: data => state.sig?.send({ t: 'sig', data }),
    onOpen: () => { banner(''); state.lastPingAt = performance.now(); sendHello(); if (state.calDone) sendCalDone(); },
    onClose: () => { if (state.rtc !== link) return; state.welcomed = false; if (!document.hidden) banner('Collegamento con lo schermo perso: riprovo…'); renderInfo(); },
    onFail: () => { if (state.rtc !== link) return; state.welcomed = false; banner('Collegamento diretto non riuscito: lo schermo riprova…'); },
    onCtl: onPeer,
    onFast: () => {},
  });
  return link;
}
function sendHello(){
  state.rtc?.sendCtl({ t: 'hello', v: PEER_VERSION, caps: {
    hz: state.sensors?.hz() || null, platform: device.platform, browser: device.browser,
    axisOrder: state.axes.order, accSign: state.axes.sign, gyroFS: null, accelFS: null,
    wakeLock: wake.supported, vibrate: typeof navigator.vibrate === 'function',
  } });
}
function onPeer(text){
  const r = parsePeerMessage(text);
  if (!r.ok || r.unknown) return;
  const m = r.msg;
  switch (m.t){
    case 'welcome':
      state.welcomed = true;
      banner('');
      $('ready-title').textContent = 'Collegato allo schermo';
      if (!state.calibrating) show('v-ready');
      renderInfo();
      break;
    case 'deny':
      fail('Pagina da aggiornare', ERR.versione);
      break;
    case 'ping':
      state.lastPingAt = performance.now();
      state.rtc?.sendCtl({ t: 'pong', id: m.id, a: m.a, b: performance.now() });
      break;
    case 'ph':
      if (m.game && GAME_LOOK[m.game]){
        document.documentElement.style.setProperty('--game', GAME_LOOK[m.game].color);
        $('game-name').textContent = GAME_LOOK[m.game].name;
        $('ready-title').textContent = m.p === 'menu' ? 'Collegato allo schermo' : m.p === 'pause' ? 'In pausa' : 'In gioco';
      }
      break;
    case 'fb':
      $('fb').textContent = m.text;
      if (m.haptic.length && typeof navigator.vibrate === 'function') navigator.vibrate(m.haptic);
      break;
  }
}

// rete tornata (Wi-Fi riaccesa, cambio di rete): si riprova subito con il server
window.addEventListener('online', () => state.sig?.kick());
// lo schermo manda un ping al secondo: se non arriva niente da 4 s il collegamento diretto è muto (lo schermo lo rifà)
setInterval(() => {
  if (state.welcomed && state.rtc?.open && !document.hidden && state.lastPingAt && performance.now() - state.lastPingAt > 4000)
    banner('Collegamento con lo schermo instabile: lo sto rifacendo…');
}, 1000);

// ── pagina nascosta e ritorno ──
document.addEventListener('visibilitychange', () => {
  const on = !document.hidden;
  state.rtc?.sendCtl({ t: 'vis', on });
  if (on){ wake.request(); state.sig?.kick(); }
});

// ── informazioni a schermo ──
async function renderInfo(){
  if ($('v-ready').hidden) return;
  const hz = state.sensors?.hz() || 0;
  $('i-hz').textContent = state.sensors?.hasGyro ? `${hz} Hz` : hz ? `${hz} Hz, senza giroscopio` : 'nessun dato';
  const a = state.axes;
  $('i-axes').textContent = a.order ? `ordine ${a.order}, segno ${a.sign > 0 ? '+' : '−'} (${a.signFrom})` : 'non verificati';
  const path = state.rtc?.open ? await state.rtc.path() : null;
  $('i-link').textContent = !state.rtc?.open ? 'in attesa' : path ? `${pathName(path.local)}${path.rttMs != null ? `, ${path.rttMs} ms` : ''}` : 'diretto';
  $('i-peak').textContent = state.lastPeak ? `${state.lastPeak.data.peakDps} °/s` : '—';
}
const pathName = t => ({ host: 'rete locale', srflx: 'attraverso il router', prflx: 'attraverso il router', relay: 'tramite server (TURN)' }[t] || t);
setInterval(renderInfo, 1000);

// «la tua linea» sul telefono: gli ultimi 3 s di movimento (velocità angolare grezza, l'ordine degli assi qui non conta)
const lineCanvas = $('line'), lctx = lineCanvas.getContext('2d');
function drawLine(){
  if (!$('v-ready').hidden){
    const W = lineCanvas.width, H = lineCanvas.height, fr = state.recent;
    lctx.clearRect(0, 0, W, H);
    lctx.lineWidth = 6; lctx.lineCap = 'round'; lctx.lineJoin = 'round'; lctx.strokeStyle = '#F2F5F8';
    lctx.beginPath();
    if (fr.length > 1){
      const t1 = fr[fr.length - 1].t;
      let y = 0;
      fr.forEach((f, i) => {
        const v = Math.tanh((f.g[0]*.3 + f.g[1]*.3 + f.g[2]*.7)/500);
        y = i ? y*.6 + v*.4 : v;
        const x = W - (t1 - f.t)/3000*W, Y = H/2 - y*(H/2 - 12);
        i ? lctx.lineTo(x, Y) : lctx.moveTo(x, Y);
      });
    } else { lctx.moveTo(0, H/2); lctx.lineTo(W, H/2); }
    lctx.stroke();
  }
  requestAnimationFrame(drawLine);
}
requestAnimationFrame(drawLine);

