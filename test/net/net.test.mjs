// Prove della rete (packages/net/src): orologio, salute del collegamento, client della segnalazione, collegamento
// WebRTC con un finto RTCPeerConnection (la prova con WebRTC vero è nel browser: tools/e2e).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClock } from '../../packages/net/src/clock.js';
import { createLinkHealth } from '../../packages/net/src/health.js';
import { createSignalClient, signalUrl } from '../../packages/net/src/signal-client.js';
import { createRtcLink } from '../../packages/net/src/rtc-link.js';

test('orologio: vale il campione con il giro più corto; conversione telefono → schermo', () => {
  const c = createClock({ window: 3 });
  assert.equal(c.offset, null);
  c.add({ a: 1000, b: 5040, c: 1080 });   // rtt 80: offset 4000
  c.add({ a: 2000, b: 6012, c: 2020 });   // rtt 20: offset 4002  ← migliore
  c.add({ a: 3000, b: 7100, c: 3200 });   // rtt 200
  assert.equal(c.rtt, 20);
  assert.equal(c.offset, 4002);
  assert.equal(c.toLocal(10_002), 6000);
  c.add({ a: 4000, b: 8030, c: 4060 });   // esce il più vecchio (rtt 80): il migliore resta
  assert.equal(c.rtt, 20);
  c.add({ a: 5000, b: 9030, c: 5070 });   // esce il migliore (finestra 3)
  assert.equal(c.rtt, 60);
  assert.equal(c.add({ a: 10, b: 0, c: 5 }), false);   // ricezione prima dell'invio: scartato
  assert.deepEqual(c.stats(), { n: 3, min: 60, p50: 70, p90: 200, max: 200 });
});

test('salute: collegamento vivo con i messaggi, sano con i campioni, campioni persi contati dalla sequenza', () => {
  const h = createLinkHealth({ silentMs: 1000, frameGapMs: 200 });
  assert.deepEqual(h.status(0), { t: 0, linkUp: false, healthy: false, visible: true });
  for (let i = 0; i < 61; i++) h.frame(1000 + i*1000/60, i === 30 ? 32 : i < 30 ? i : i + 2);
  assert.ok(h.status(2000).linkUp && h.status(2000).healthy);
  assert.ok(Math.abs(h.rate(2000).hz - 60) < 1);
  assert.equal(h.rate(2000).lost, 2);
  assert.equal(h.status(2250).healthy, false);          // niente campioni da 250 ms
  h.message(2300);
  assert.equal(h.status(2400).linkUp, true);
  assert.equal(h.status(3400).linkUp, false);
  h.visibility(false);
  assert.equal(h.status(3400).visible, false);
});

function fakeTimers(){
  let now = 0, q = [];
  return { setTimeout: (f, ms) => { const id = Symbol(); q.push({ id, at: now + ms, f }); return id; },
    clearTimeout: id => { q = q.filter(x => x.id !== id); },
    run(ms){ now += ms; const due = q.filter(x => x.at <= now); q = q.filter(x => x.at > now); due.forEach(x => x.f()); } };
}
function fakeWsFactory(){
  const made = [];
  class FakeWS { constructor(url){ this.url = url; this.sent = []; made.push(this); }
    send(t){ this.sent.push(JSON.parse(t)); } close(){ this.onclose?.({ code: 1000, reason: 'bye' }); }
    open(){ this.onopen?.(); } recv(m){ this.onmessage?.({ data: JSON.stringify(m) }); } drop(code = 1006, reason = ''){ this.onclose?.({ code, reason }); } }
  return { FakeWS, made };
}

test('segnalazione: indirizzo wss dalla pagina https, ws in locale', () => {
  assert.equal(signalUrl('https://sito.example/controller/#s=a&k=b', 'R'.repeat(22), 'ctl'), `wss://sito.example/ws/${'R'.repeat(22)}?role=ctl`);
  assert.equal(signalUrl('http://127.0.0.1:8787/screen/', 'R'.repeat(22), 'screen'), `ws://127.0.0.1:8787/ws/${'R'.repeat(22)}?role=screen`);
});

test('segnalazione: riconnessione con attesa crescente; a ogni apertura si rimanda l\'abbinamento', () => {
  const { FakeWS, made } = fakeWsFactory(), timers = fakeTimers(), states = [];
  let opens = 0;
  const got = [];
  const c = createSignalClient({ url: 'ws://x', WebSocketImpl: FakeWS, timers, backoff: [100, 500],
    onOpen: () => { opens++; c.send({ t: 'join', v: 1, r: 'k' }); }, onMessage: m => got.push(m), onState: s => states.push(s) });
  made[0].open();
  assert.equal(opens, 1);
  assert.deepEqual(made[0].sent, [{ t: 'join', v: 1, r: 'k' }]);
  made[0].recv({ t: 'joined', seat: 'p1' });
  assert.deepEqual(got, [{ t: 'joined', seat: 'p1' }]);
  made[0].drop();
  assert.equal(c.state, 'waiting');
  assert.equal(c.send({ t: 'x' }), false);             // niente invii a collegamento chiuso
  timers.run(100);
  assert.equal(made.length, 2);
  made[1].drop();
  timers.run(499); assert.equal(made.length, 2);       // seconda attesa: 500 ms
  timers.run(1); assert.equal(made.length, 3);
  made[2].open();
  assert.equal(opens, 2);
  assert.deepEqual(states, ['connecting', 'open', 'waiting', 'retrying', 'waiting', 'retrying', 'open']);
});

test('segnalazione: nessuna riconnessione dopo un motivo definitivo (sostituito) o dopo close()', () => {
  const { FakeWS, made } = fakeWsFactory(), timers = fakeTimers();
  const c = createSignalClient({ url: 'ws://x', WebSocketImpl: FakeWS, timers });
  made[0].open();
  made[0].drop(4001, 'replaced');
  timers.run(60_000);
  assert.equal(made.length, 1);
  assert.equal(c.state, 'closed');
  assert.deepEqual(c.lastClose, { code: 4001, reason: 'replaced' });
  const d = createSignalClient({ url: 'ws://x', WebSocketImpl: FakeWS, timers });
  d.close();
  timers.run(60_000);
  assert.equal(made.length, 2);
});

// finto WebRTC: due RTCPeerConnection collegati in memoria, canali che si aprono quando entrambe le descrizioni ci sono
function fakeRtc(){
  const peers = [];
  class Ch { constructor(label, opts){ this.label = label; this.opts = opts; this.readyState = 'connecting'; this.bufferedAmount = 0; this.sent = []; }
    send(d){ this.sent.push(d); this.twin?.onmessage?.({ data: d }); }
    close(){ if (this.readyState === 'closed') return; this.readyState = 'closed'; this.onclose?.(); this.twin?.close(); } }
  class PC {
    constructor(cfg){ this.cfg = cfg; this.channels = []; this.remote = null; this.local = null; this.ice = []; this.connectionState = 'new'; peers.push(this); }
    createDataChannel(label, opts){ const c = new Ch(label, opts); this.channels.push(c); return c; }
    async createOffer(){ return { type: 'offer', sdp: 'offerta' }; }
    async createAnswer(){ return { type: 'answer', sdp: 'risposta' }; }
    async setLocalDescription(d){ this.local = d; this.localDescription = d; }
    async setRemoteDescription(d){ this.remote = d; }
    async addIceCandidate(c){ if (!this.remote) throw new Error('ICE prima della descrizione remota'); this.ice.push(c); }
    async getStats(){ return new Map([['T', { type: 'transport', selectedCandidatePairId: 'P' }],
      ['P', { type: 'candidate-pair', localCandidateId: 'L', remoteCandidateId: 'R', currentRoundTripTime: .004 }],
      ['L', { candidateType: 'host', protocol: 'udp' }], ['R', { candidateType: 'host' }]]); }
    close(){ this.connectionState = 'closed'; this.onconnectionstatechange?.(); }
  }
  function connect(a, b){            // a ha creato i canali: b li riceve, poi tutti si aprono
    for (const c of a.channels){ const twin = new Ch(c.label, c.opts); c.twin = twin; twin.twin = c; b.ondatachannel({ channel: twin }); }
    for (const c of a.channels){ c.readyState = 'open'; c.twin.readyState = 'open'; c.onopen?.(); c.twin.onopen?.(); }
  }
  return { PC, peers, connect };
}

test('WebRTC: offerta dallo schermo, risposta dal telefono, ICE tenuti finché non c\'è la descrizione remota, due canali', async () => {
  const { PC, peers, connect } = fakeRtc();
  const toPhone = [], toScreen = [], log = [];
  const screen = createRtcLink({ offerer: true, sendSignal: d => toPhone.push(d), RTCPeerConnectionImpl: PC,
    onOpen: () => log.push('screen open'), onCtl: t => log.push(`screen ctl ${t}`), onFast: b => log.push(`screen fast ${b.byteLength}`) });
  const phone = createRtcLink({ offerer: false, sendSignal: d => toScreen.push(d), RTCPeerConnectionImpl: PC,
    onOpen: () => log.push('phone open'), onCtl: t => log.push(`phone ctl ${t}`) });
  await screen.start();
  assert.deepEqual(peers[0].channels.map(c => [c.label, c.opts]), [['ctl', { ordered: true }], ['fast', { ordered: false, maxRetransmits: 0 }]]);
  await phone.handleSignal({ ice: { candidate: 'c1' } });          // arriva prima dell'offerta: tenuto da parte
  assert.deepEqual(peers[1].ice, []);
  await phone.handleSignal(toPhone[0]);
  assert.deepEqual(peers[1].ice, [{ candidate: 'c1' }]);
  assert.equal(toScreen[0].sdp.type, 'answer');
  await screen.handleSignal(toScreen[0]);
  connect(peers[0], peers[1]);
  assert.ok(screen.open && phone.open);
  assert.ok(phone.sendCtl({ t: 'hello' }));
  screen.sendCtl({ t: 'welcome' });
  assert.deepEqual(log.slice(0, 2).sort(), ['phone open', 'screen open']);
  assert.ok(log.includes('screen ctl {"t":"hello"}') && log.includes('phone ctl {"t":"welcome"}'));
  assert.deepEqual(await screen.path(), { local: 'host', remote: 'host', protocol: 'udp', rttMs: 4 });
});

test('WebRTC: canale veloce saturo → campione scartato; niente invii prima dell\'apertura; chiusura avvisa una volta', async () => {
  const { PC, peers, connect } = fakeRtc();
  const closes = [];
  const screen = createRtcLink({ offerer: true, sendSignal: () => {}, RTCPeerConnectionImpl: PC, onClose: w => closes.push(w) });
  const phone = createRtcLink({ offerer: false, sendSignal: () => {}, RTCPeerConnectionImpl: PC });
  assert.equal(screen.sendCtl({ t: 'x' }), false);
  await screen.start();
  connect(peers[0], peers[1]);
  const fast = peers[0].channels[1];
  fast.bufferedAmount = 1e6;
  assert.equal(screen.sendFast(new ArrayBuffer(52)), false);
  fast.bufferedAmount = 0;
  assert.equal(screen.sendFast(new ArrayBuffer(52)), true);
  screen.close();
  screen.close();
  assert.deepEqual(closes, ['canale']);      // il primo canale chiuso basta: un solo avviso
  assert.equal(phone.open, false);
});
