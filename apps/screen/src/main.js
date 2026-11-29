// Schermo · pagina del computer per il traguardo M1 «il controller parla» (MS-W-02 + base del motion debugger MS-P3-04).
// Apre una stanza sul servizio di abbinamento, mostra il QR, per ogni telefono apre il collegamento diretto WebRTC
// (lo schermo fa l'offerta), tiene la macchina a stati del controller e mostra campioni, frequenza, latenza, percorso di
// rete e i gesti riconosciuti SUL TELEFONO. Nessun gioco ancora. docs/MULTISPORT_ARCHITECTURE.md §5.

import '@fontsource-variable/big-shoulders';
import '@fontsource-variable/atkinson-hyperlegible-next';
import qrcode from 'qrcode-generator';
import { randomToken, isRoomId, isToken, ERR } from '../../../packages/protocol/src/signal.js';
import { parsePeerMessage, negotiate, createDedupe, PEER_VERSION } from '../../../packages/protocol/src/peer.js';
import { decodeFrame } from '../../../packages/protocol/src/frame.js';
import { createSignalClient, signalUrl } from '../../../packages/net/src/signal-client.js';
import { createRtcLink } from '../../../packages/net/src/rtc-link.js';
import { createClock } from '../../../packages/net/src/clock.js';
import { createLinkHealth } from '../../../packages/net/src/health.js';
import { createControllerSession } from '../../../packages/platform/src/controller-session.js';
import { createLab } from './lab.js';
import { visibleGames, STAGE_TEXT } from './sports/index.js';
import { createTiltMenu } from './hub/tilt-menu.js';

const $ = id => document.getElementById(id);
const now = () => performance.now();
const STORE = 'simhub:screen';

// stanza e segreto: restano nella scheda (sessionStorage) così un ricaricamento riprende la stessa stanza
let saved = null;
try { saved = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch { /* */ }
if (!saved || !isRoomId(saved.room) || !isToken(saved.secret)) saved = { room: randomToken(), secret: randomToken() };
sessionStorage.setItem(STORE, JSON.stringify(saved));

const seats = new Map();          // 'p1' → stato del posto
const app = { qrUrl: null, codeExp: 0, seats, focus: null };
window.__simhubScreen = app;      // per le prove nel browser (tools/e2e): nessun dato personale

// ── segnalazione ──
const sig = createSignalClient({
  url: signalUrl(location.href, saved.room, 'screen'),
  onOpen: () => sig.send({ t: 'host', v: 1, secret: saved.secret }),
  onMessage: onSignal,
  onState: s => { const d = $('sig'); d.className = `sig ${s === 'closed' ? 'off' : ''}`; d.textContent = s === 'open' ? 'Pronto a collegare i telefoni.' : s === 'closed' ? 'Server non raggiungibile: ricarica la pagina.' : 'Collegamento al server…'; },
});

function onSignal(m){
  switch (m.t){
    case 'hosted':
      showCode(m.k, m.ttl);
      // schermo riconnesso: si rifà il collegamento diretto solo dove non funziona già
      for (const x of m.seats) if (x.live){ const s = seatOf(x.seat); s.sigLive = true; ensureLink(s); }
      break;
    case 'code': showCode(m.k, m.ttl); break;
    case 'peer': {
      if (m.ev === 'join'){ const s = seatOf(m.seat); s.sigLive = true; startLink(s); }
      if (m.ev === 'resume'){ const s = seatOf(m.seat); s.sigLive = true; ensureLink(s); }
      if (m.ev === 'away'){ const s = seats.get(m.seat); if (s) s.sigLive = false; }
      if (m.ev === 'leave') dropSeat(m.seat);
      break;
    }
    case 'sig': seats.get(m.from)?.rtc?.handleSignal(m.data).catch(() => {}); break;   // lid diverso: ignorato
    case 'err':
      if (m.why === 'taken'){ sessionStorage.removeItem(STORE); location.reload(); }
      else $('qr-exp').textContent = ERR[m.why] || m.why;
      break;
  }
}
function showCode(k, ttl){
  app.qrUrl = `${location.origin}/controller/#s=${saved.room}&k=${k}`;
  // scadenza sull'orologio di questa pagina (ttl relativo dal servizio: l'orologio del computer può essere sbagliato)
  app.codeExp = now() + (Number.isFinite(ttl) ? ttl : 10*60e3);
  const qr = qrcode(0, 'M');
  qr.addData(app.qrUrl);
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  $('qr').dataset.url = app.qrUrl;
}
// codice in scadenza: se ne chiede uno nuovo (il precedente resta valido fino alla sua scadenza)
setInterval(() => { if (app.codeExp && now() > app.codeExp - 60e3) { app.codeExp = 0; sig.send({ t: 'newcode' }); } }, 5000);

// ── posti ──
function seatOf(id){
  let s = seats.get(id);
  if (!s){
    s = { id, rtc: null, sigLive: true, health: createLinkHealth(), clock: createClock(), session: createControllerSession(),
      caps: null, cal: null, frames: [], lat: [], cands: [], fresh: createDedupe(), path: null, pingId: 0, retry: null,
      linkN: 0, fails: 0, linkError: '' };
    s.session.send('pair', { t: now(), reason: 'telefono nella stanza' });
    seats.set(id, s);
    if (!app.focus) app.focus = id;
  }
  return s;
}
function dropSeat(id){
  const s = seats.get(id);
  if (!s) return;
  clearTimeout(s.retry);
  s.rtc?.close();
  s.session.send('unpair', { t: now(), reason: 'uscito' });
  seats.delete(id);
  if (app.focus === id) app.focus = seats.keys().next().value || null;
}
// attese tra un tentativo di collegamento diretto e l'altro (ms)
const RETRY_MS = [1500, 3000, 6000, 10000];
function ensureLink(s){
  if (s.rtc?.open && s.health.status(now()).linkUp) return;   // funziona già: non si abbatte un collegamento sano
  startLink(s);
}
function retryLink(s){
  clearTimeout(s.retry);
  const wait = RETRY_MS[Math.min(s.fails, RETRY_MS.length - 1)];
  s.retry = setTimeout(() => { if (seats.get(s.id) === s && s.sigLive && !s.rtc?.open) startLink(s); }, wait);
}
// stato per collegamento: un telefono ricaricato riparte da zero (numeri dei candidati, sequenza, orologio)
function resetLinkState(s){
  s.fresh = createDedupe(); s.frames = []; s.lat = []; s.clock.reset();
  const vis = s.health.status(now()).visible;
  s.health = createLinkHealth(); s.health.visibility(vis);
}
function startLink(s){
  clearTimeout(s.retry);
  const old = s.rtc;
  s.rtc = null;                         // prima di chiudere: il vecchio onClose non deve programmare altri tentativi
  old?.close();
  const rtc = createRtcLink({
    offerer: true,
    lid: `${++s.linkN}.${Math.random().toString(36).slice(2, 8)}`,
    sendSignal: data => sig.send({ t: 'sig', to: s.id, data }),
    onOpen: () => { s.fails = 0; s.linkError = ''; resetLinkState(s); s.openedAt = now(); s.lastMsgAt = now(); s.health.message(now()); },
    onClose: () => {
      if (s.rtc !== rtc) return;
      // collegamento diretto caduto: nuova offerta se il telefono è ancora nella stanza
      retryLink(s);
    },
    onFail: why => {
      if (s.rtc !== rtc) return;
      s.fails++;
      s.linkError = `collegamento diretto non riuscito (${s.fails}° tentativo, ${why === 'tempo' ? 'tempo scaduto' : why === 'ice' ? 'rete' : why})`;
      retryLink(s);
    },
    onCtl: text => onPeer(s, text),
    onFast: data => (typeof data === 'string' ? onPeer(s, data) : onFrame(s, data)),
  });
  s.rtc = rtc;
  rtc.start().catch(() => {});
}

// ── messaggi dal telefono ──
function onPeer(s, text){
  s.lastMsgAt = now();
  s.health.message(now());
  const r = parsePeerMessage(text);
  if (!r.ok || r.unknown) return;
  const m = r.msg, t = now();
  switch (m.t){
    case 'hello': {
      const v = negotiate(m.v, [PEER_VERSION]);
      if (!v.ok){ s.rtc.sendCtl({ t: 'deny', why: 'version' }); return; }
      s.caps = m.caps;
      s.session.observe(s.health.status(t));   // dopo un silenzio lungo: «perso» → «collegato» prima di andare avanti
      if (s.session.state === 'pairing') s.session.send('paired', { t, reason: 'hello' });
      if (s.session.state === 'connected') s.session.send('calibrate', { t, reason: 'calibrazione comune' });
      if (s.session.state === 'calibrating' && m.caps.axisOrder && m.caps.accSign) s.session.send('calibrated', { t, reason: 'assi e segno rilevati' });
      s.rtc.sendCtl({ t: 'welcome', v: v.v, game: 'debug', role: s.id, cfg: {} });
      s.rtc.sendCtl({ t: 'fb', kind: 'status', code: 'ready', text: 'Muovi il telefono e guarda lo schermo.', haptic: [40] });
      s.rtc.sendCtl({ t: 'ph', p: 'menu', game: hub.games[hub.menu.index].id });
      break;
    }
    case 'cal':
      if (m.step === 'progress'){ s.calProgress = m.data; break; }
      s.cal = m.data; s.calProgress = null;
      if (m.step === 'done' && s.session.state === 'calibrating') s.session.send('calibrated', { t, reason: m.data.order ? 'assi rilevati' : 'assi non verificati' });
      break;
    case 'gc':
      if (!s.fresh(m.n)) return;
      s.cands = [{ ...m.c, at: t }, ...s.cands].slice(0, 30);
      if (app.recorder?.seat === s.id){ app.recorder.rec.cand(m.c, t); if (m.c.phase === 'peak') app.recorder.onPeak(m.c); }
      // un colpo del telefono scelto, con l'hub in vista, vale «Gioca»
      else if (m.c.phase === 'peak' && s.id === app.focus && s.session.state === 'ready' && $('tools').hidden && t - hub.lastPlay > 1500){ hub.lastPlay = t; play(); }
      break;
    case 'pong': s.clock.add({ a: m.a, b: m.b, c: t }); break;
    case 'vis': s.health.visibility(m.on); break;
  }
}
function onFrame(s, data){
  const r = decodeFrame(data);
  if (!r.ok) return;
  const t = now(), f = r.frame;
  s.lastMsgAt = t;
  if (app.recorder?.seat === s.id) app.recorder.rec.frame(f, t);
  s.health.frame(t, f.seq);
  // orologio del telefono tornato indietro (pagina ricaricata senza nuovo collegamento): si riparte
  if (s.frames.length && f.t < s.frames[s.frames.length - 1].t - 1000) s.frames = [];
  s.frames.push(f);
  while (s.frames.length && (f.t - s.frames[0].t > 4000 || s.frames.length > 600)) s.frames.shift();
  // solo a calibrazione finita: durante la rotazione lenta della calibrazione il campo non deve cambiare
  if (s.id === app.focus && s.session.state === 'ready' && $('tools').hidden && !app.recorder) hub.menu.feed(f);
  const local = s.clock.toLocal(f.t);
  if (local != null){ s.lat.push(t - local); if (s.lat.length > 120) s.lat.shift(); }   // ultimi ~2 s
}

// ── battito: orologio, salute, percorso ──
// collegamento diretto «muto»: aperto per WebRTC ma senza nulla dal telefono, che non si è dichiarato nascosto.
// Succede quando la rete del telefono cambia (Wi-Fi spenta e riaccesa): ICE se ne accorge solo dopo ~30 s. Si rifà
// l'offerta subito (prova L2 del 29/11: 0 Hz ricevuti mentre il telefono si credeva collegato).
const MUTE_MS = 2500;
setInterval(() => {
  const t = now();
  for (const s of seats.values()){
    if (s.rtc?.open) s.rtc.sendCtl({ t: 'ping', id: ++s.pingId, a: t });
    const h = s.health.status(t);
    s.session.observe(h);
    if (s.rtc?.open && s.sigLive && h.visible && s.lastMsgAt != null && t - s.lastMsgAt > MUTE_MS && t - s.openedAt > MUTE_MS){
      s.linkError = 'collegamento diretto muto: lo rifaccio';
      s.mutes = (s.mutes || 0) + 1;
      startLink(s);
    }
  }
}, 1000);
setInterval(async () => { for (const s of seats.values()) s.path = s.rtc?.open ? await s.rtc.path() : null; renderSeats(); }, 1000);

// ── disegno ──
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '—');
// avanzamento della calibrazione mandato dal telefono: che cosa manca e quanto sono lontani i due ordini degli assi
const calText = p => {
  const need = p.need === 'posa' ? 'serve la posa ferma (telefono dritto)' : p.need === 'rotazione' ? 'serve una rotazione lenta' : 'quasi fatto';
  const deg = x => (Number.isFinite(x) ? `${x.toFixed(1)}°` : '—');
  return `${need} · ${num(p.ms/1000)} s · passi ${num(p.steps)} · x,y,z ${deg(p.xyz)} · z,x,y ${deg(p.zxy)}`;
};
const q = (a, p) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p*(b.length - 1) + .5))]; };
const pathName = t => ({ host: 'rete locale', srflx: 'attraverso il router', prflx: 'attraverso il router', relay: 'server TURN' }[t] || '—');
const STATE_IT = { unpaired: 'non abbinato', pairing: 'abbinamento', connected: 'collegato', calibrating: 'calibrazione', ready: 'pronto',
  active: 'in gioco', paused: 'in pausa', resuming: 'ripresa', lost: 'perso', closed: 'chiuso' };

// panchina: una riga per telefono, con lo stato in parole
function renderSeats(){
  $('no-seat').hidden = seats.size > 0;
  document.querySelector('.bench').classList.toggle('has-players', seats.size > 0);   // QR più piccolo con un telefono collegato
  const rows = [...seats.values()].map(s => {
    const st = s.session.state;
    const line = st === 'ready' || st === 'active'
      ? '<path d="M1 9 C 8 1, 14 13, 21 6 S 33 2, 39 8" stroke="currentColor"></path>'
      : '<path d="M1 7 L39 7" stroke="currentColor" stroke-dasharray="2 6"></path>';
    return `<button type="button" class="seat${app.focus === s.id ? ' focus' : ''}" data-seat="${s.id}" data-state="${st}" aria-pressed="${app.focus === s.id}">
      <svg width="40" height="14" viewBox="0 0 40 14" aria-hidden="true" fill="none" stroke-width="3" stroke-linecap="round">${line}</svg>
      <span class="who">Giocatore ${s.id.slice(1)}</span><span class="state">${STATE_PLAYER[st] || STATE_IT[st] || st}</span></button>`;
  }).join('');
  if ($('seat-list').innerHTML !== rows) $('seat-list').innerHTML = rows;
  if (!$('tools').hidden) renderDetail();
}
const STATE_PLAYER = { pairing: 'Si collega…', connected: 'Collegato', calibrating: 'Calibra il telefono', ready: 'Pronto', active: 'In gioco',
  paused: 'In pausa', resuming: 'Riprende…', lost: 'Collegamento perso' };

// strumenti di prova: tutti i numeri per ogni telefono, curve e gesti del telefono scelto
function renderDetail(){
  const html = [...seats.values()].map(s => {
    const t = now(), st = s.session.state, rate = s.health.rate(t), h = s.health.status(t);
    const c = s.caps || {}, lat50 = q(s.lat, .5), lat90 = q(s.lat, .9), rtt = s.clock.stats();
    return `<div class="seat-card" data-seat="${s.id}">
      <h4>Giocatore ${s.id.slice(1)}: ${STATE_IT[st] || st}</h4>
      <dl class="kv">
        <dt>Telefono</dt><dd>${esc(c.platform || '—')}, ${esc(c.browser || '—')}</dd>
        <dt>Sensori</dt><dd>${c.hz ? `${num(c.hz, 1)} Hz sul telefono` : '—'}, ricevuti ${rate.hz.toFixed(1)} Hz${rate.lost ? `, persi ${rate.lost}` : ''}</dd>
        <dt>Assi</dt><dd>${c.axisOrder ? `ordine ${esc(c.axisOrder)}, segno ${c.accSign > 0 ? '+' : '−'}` : 'non verificati'}</dd>
        ${st === 'calibrating' && s.calProgress ? `<dt>Calibrazione</dt><dd>${calText(s.calProgress)}</dd>` : ''}
        <dt>Rete</dt><dd>${s.rtc?.open ? `${pathName(s.path?.local)}${s.path?.rttMs != null ? `, ${s.path.rttMs} ms` : ''}` : esc(s.linkError || 'collegamento in corso')}</dd>
        <dt>Campione → schermo</dt><dd>${lat50 != null ? `p50 ${lat50.toFixed(0)} ms, p90 ${lat90.toFixed(0)} ms` : '—'}${rtt ? `, giro ${rtt.min.toFixed(0)} ms` : ''}</dd>
        <dt>Stato</dt><dd>${h.visible ? '' : 'schermo del telefono spento; '}${h.healthy ? 'dati regolari' : s.lastMsgAt != null ? `nessun dato da ${((t - s.lastMsgAt)/1000).toFixed(1)} s` : 'dati fermi'}${s.mutes ? `; collegamento rifatto ${s.mutes} volte` : ''}</dd>
      </dl></div>`;
  }).join('') || '<p class="muted">Nessun telefono ancora.</p>';
  if ($('seat-detail').innerHTML !== html) $('seat-detail').innerHTML = html;
  const f = seats.get(app.focus);
  $('live-seat').textContent = f ? `del giocatore ${f.id.slice(1)}` : '';
  const items = (f?.cands || []).slice(0, 12).map(c => c.phase === 'cancel'
    ? `<li class="cancel">${esc(c.kind)} scartato: ${esc(c.reasons.join(', '))} (${num(c.data.peakDps)} °/s)</li>`
    : `<li>${esc(c.kind)}: picco ${num(c.data.peakDps)} °/s, ${num(c.data.angleDeg)}°, ${num(c.data.durMs)} ms</li>`).join('');
  if ($('cands').innerHTML !== items) $('cands').innerHTML = items;
}

// clic su un giocatore: la linea, le curve, i gesti e il laboratorio seguono quel telefono
$('seat-list').addEventListener('click', e => { const id = e.target.closest('.seat')?.dataset.seat; if (id && seats.has(id)) app.focus = id; renderSeats(); });

// ── hub: campi sul pavimento, campo scelto, «Gioca» ──
// posizione (in unità del disegno 1000×810) dell'etichetta di ogni campo
// [x, y] in alto a sinistra; con 'r' x è il bordo destro (etichetta allineata a destra)
const LABEL_AT = { pickleball: [86, 100], 'table-tennis': [516, 650], golf: [96, 452], bowling: [990, 712, 'r'] };
const hub = { games: visibleGames(location.search), lastPlay: -1e9, toastTimer: null };
hub.menu = createTiltMenu({ count: hub.games.length, index: Math.max(0, hub.games.findIndex(g => g.id === 'pickleball')), onMove: i => select(i) });
$('court-buttons').innerHTML = hub.games.map((g, i) => {
  const [x, y, align] = LABEL_AT[g.id] || [40, 40 + 60*i];
  const pos = align === 'r' ? `right:${(1000 - x)/10}%` : `left:${x/10}%`;
  return `<button type="button" class="court-btn${align === 'r' ? ' r' : ''}" data-game="${g.id}" data-i="${i}" style="${pos};top:${y/8.1}%;--c:${g.color}">${esc(g.name)}<small>${STAGE_TEXT[g.stage]}</small></button>`;
}).join('');
$('court-buttons').addEventListener('click', e => { const b = e.target.closest('.court-btn'); if (b){ const i = Number(b.dataset.i); if (i === hub.menu.index) play(); else { hub.menu.index = i; select(i); } } });
function select(i){
  const g = hub.games[i];
  document.querySelectorAll('.court').forEach(c => c.classList.toggle('sel', c.dataset.game === g.id));
  document.querySelectorAll('.court-btn').forEach(b => b.classList.toggle('sel', b.dataset.game === g.id));
  document.documentElement.style.setProperty('--game', g.color);
  $('chosen-name').textContent = g.name;
  for (const s of seats.values()) s.rtc?.sendCtl({ t: 'ph', p: 'menu', game: g.id });
  app.game = g.id;
}
function play(){
  const g = hub.games[hub.menu.index];
  const text = g.stage === 'pronto' || g.stage === 'beta'
    ? `${g.name}: si parte!`
    : `${g.name} è in arrivo. Intanto puoi aiutarci a costruirlo: registra i gesti nel laboratorio, negli strumenti di prova.`;
  toast(text);
  for (const s of seats.values()) s.rtc?.sendCtl({ t: 'fb', kind: 'hint', code: 'play', text: `${g.name} è in arrivo: guarda lo schermo.`.slice(0, 80), haptic: [30, 60, 30] });
}
function toast(text){
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(hub.toastTimer);
  hub.toastTimer = setTimeout(() => { $('toast').hidden = true; }, 6000);
}
$('play').addEventListener('click', play);
document.addEventListener('keydown', e => {
  if (!$('tools').hidden || e.target.closest?.('input, button:not(.court-btn):not(.play)')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ hub.menu.index += e.key === 'ArrowRight' ? 1 : -1; select(hub.menu.index); }
});
select(hub.menu.index);

// strumenti di prova
function openTools(open){
  $('tools').hidden = !open;
  $('tools-toggle').setAttribute('aria-expanded', String(open));
  if (open){ renderDetail(); $('tools-close').focus(); } else $('tools-toggle').focus();
}
$('tools-toggle').addEventListener('click', () => openTools(true));
$('tools-close').addEventListener('click', () => openTools(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('tools').hidden && !app.recorder) openTools(false); });

// «la tua linea»: il movimento del telefono scelto negli ultimi 4 s, come una linea di gesso sul pavimento
function traceD(fr){
  if (fr.length < 2) return 'M60 56 H820';
  const t1 = fr[fr.length - 1].t;
  let d = '', y0 = 0;
  fr.forEach((f, i) => {
    const g = f.gyro || [0, 0, 0];
    const v = Math.tanh((g[1]*.7 + g[0]*.3 + g[2]*.3)/500);
    y0 = i ? y0*.6 + v*.4 : v;                                   // un po' di morbidezza, come un tratto a mano
    const x = 820 - (t1 - f.t)/4000*760;
    if (x >= 60) d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${(56 - 26*y0).toFixed(1)}`;
  });
  return d || 'M60 56 H820';
}

const canvas = $('plot'), ctx = canvas.getContext('2d');
const COLORS = ['#FF7A66', '#7FB8FF', '#F2CC4D'];
function draw(){
  const s = seats.get(app.focus);
  const fr = s?.frames || [];
  $('trace').setAttribute('d', traceD(fr));
  if (!$('tools').hidden){
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const mid = H/2, scale = (H/2 - 10)/1000;   // ±1000 °/s
    ctx.globalAlpha = .3; ctx.strokeStyle = '#F2F5F8'; ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke(); ctx.globalAlpha = 1;
    if (fr.length > 1){
      const t1 = fr[fr.length - 1].t, x = t => W - (t1 - t)/4000*W;
      const series = [0, 1, 2].map(i => ({ color: COLORS[i], v: f => f.gyro ? f.gyro[i] : 0 }));
      series.push({ color: '#F2F5F8', v: f => (f.gyro ? Math.hypot(...f.gyro) : 0) });
      for (const { color, v } of series){
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
        fr.forEach((f, i) => { const X = x(f.t), Y = mid - Math.max(-1100, Math.min(1100, v(f)))*scale; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
        ctx.stroke();
      }
    }
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
setInterval(renderSeats, 500);

// ── laboratorio delle registrazioni ──
createLab({ $, app, now, sendFb: (s, kind, code, text, haptic = []) => s.rtc?.sendCtl({ t: 'fb', kind, code, text: text.slice(0, 80), haptic }) });
