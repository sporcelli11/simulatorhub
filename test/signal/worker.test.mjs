// Prove del Durable Object della stanza (services/signal/src/worker.js) con un finto ambiente Cloudflare:
// storage, WebSocket in hibernation con aggancio serializzato, allarme. Non sostituiscono la prova sul servizio vero
// (livello L2 dopo il deploy): verificano che l'involucro passi i messaggi alla logica comune e salvi lo stato.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { Room } from '../../services/signal/src/worker.js';

class FakeWS {
  constructor(){ this.sent = []; this.closed = null; this.att = null; }
  send(t){ if (this.closed) throw new Error('chiuso'); this.sent.push(t.startsWith('{') ? JSON.parse(t) : t); }
  close(code, why){ this.closed = { code, why }; }
  serializeAttachment(a){ this.att = structuredClone(a); }
  deserializeAttachment(){ return this.att && structuredClone(this.att); }
  last(){ return this.sent[this.sent.length - 1]; }
}
function fakeCtx(){
  const store = new Map(), sockets = [];
  return { sockets, store,
    storage: { get: async k => structuredClone(store.get(k)), put: async (k, v) => { store.set(k, structuredClone(v)); },
      deleteAll: async () => store.clear(), setAlarm: async t => { store.set('__alarm', t); } },
    acceptWebSocket: ws => sockets.push(ws),
    getWebSockets: () => sockets.filter(ws => !ws.closed) };
}
function withFakes(fn){
  const saved = { WebSocketPair: globalThis.WebSocketPair, Response: globalThis.Response };
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class { constructor(body, init = {}){ this.status = init.status; this.webSocket = init.webSocket; } };
  return fn().finally(() => Object.assign(globalThis, saved));
}
const J = o => JSON.stringify(o);

test('Durable Object: schermo apre, telefono entra, inoltro, stato salvato e ricaricato dopo l\'ibernazione', () => withFakes(async () => {
  const ctx = fakeCtx();
  let room = new Room(ctx, {});
  const res = await room.fetch({ url: 'https://x/ws/AAAAAAAAAAAAAAAAAAAAAA?role=screen' });
  assert.equal(res.status, 101);
  const screen = ctx.sockets[0];
  assert.deepEqual(screen.att, { role: 'screen' });
  await room.webSocketMessage(screen, J({ t: 'host', v: 1, secret: 's'.repeat(22) }));
  const k = screen.last().k;
  assert.equal(screen.last().t, 'hosted');
  assert.ok(ctx.store.get('room').screen);                   // stato salvato
  assert.ok(ctx.store.get('__alarm'));                       // allarme per la pulizia

  room = new Room(ctx, {});                                  // «ibernazione»: istanza nuova, stato dallo storage
  await room.fetch({ url: 'https://x/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl' });
  const phone = ctx.sockets[1];
  await room.webSocketMessage(phone, J({ t: 'join', v: 1, k }));
  assert.equal(phone.last().t, 'joined');
  assert.equal(phone.att.seat, 'p1');                        // aggancio aggiornato e serializzato
  assert.deepEqual(screen.sent.slice(-2).map(m => m.t), ['peer', 'code']);
  await room.webSocketMessage(phone, J({ t: 'sig', data: { sdp: { type: 'answer', sdp: 'v=0' } } }));
  assert.deepEqual(screen.last(), { t: 'sig', from: 'p1', data: { sdp: { type: 'answer', sdp: 'v=0' } } });
  phone.closed = { code: 1001 };
  await room.webSocketClose(phone);
  assert.deepEqual(screen.last(), { t: 'peer', seat: 'p1', ev: 'away' });
}));

test('Durable Object: messaggi binari rifiutati; allarme cancella la stanza solo senza collegamenti', () => withFakes(async () => {
  const ctx = fakeCtx();
  const room = new Room(ctx, {});
  await room.fetch({ url: 'https://x/ws/AAAAAAAAAAAAAAAAAAAAAA?role=screen' });
  const screen = ctx.sockets[0];
  await room.webSocketMessage(screen, new ArrayBuffer(4));
  assert.equal(screen.closed.why, 'binario');
  ctx.store.set('room', { screen: 'h', code: null, codeExp: 0, seats: {}, attempts: [], touched: 0 });
  room.room = null;
  await room.alarm();
  assert.equal(ctx.store.has('room'), false);
}));

test('Worker: /ws/ con stanza e ruolo validi va al Durable Object; il resto alle pagine; / porta all’hub', async () => {
  const calls = [];
  const env = {
    ROOMS: { idFromName: n => `id:${n}`, get: id => ({ fetch: req => { calls.push(['room', id]); return 'ok'; } }) },
    ASSETS: { fetch: req => { calls.push(['assets', new URL(req.url).pathname]); return 'page'; } },
  };
  const req = (path, up = 'websocket', origin = 'https://sito.example') => new Request(`https://sito.example${path}`, { headers: up ? { Upgrade: up, Origin: origin } : {} });
  assert.equal(await worker.fetch(req('/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl'), env), 'ok');
  assert.equal((await worker.fetch(req('/ws/AAAAAAAAAAAAAAAAAAAAAA?role=boh'), env)).status, 400);
  assert.equal((await worker.fetch(req('/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl', ''), env)).status, 426);
  assert.equal((await worker.fetch(req('/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl', 'websocket', 'https://altro.example'), env)).status, 403);
  assert.equal(await worker.fetch(req('/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl', 'websocket', 'https://anteprima.example'), { ...env, ALLOWED_ORIGINS: 'https://anteprima.example' }), 'ok');
  calls.pop();
  assert.equal(await worker.fetch(req('/ws/corto?role=ctl'), env), 'page');      // non è una stanza: va alle pagine
  await worker.fetch(req('/', ''), env);
  await worker.fetch(req('/controller/', ''), env);
  assert.deepEqual(calls, [['room', 'id:AAAAAAAAAAAAAAAAAAAAAA'], ['assets', '/ws/corto'], ['assets', '/hub/'], ['assets', '/controller/']]);
  assert.equal(await (await worker.fetch(req('/health', ''), env)).text(), 'ok');
});

test('Worker: un file che manca non resta nella cache del browser (pubblicazione a metà, 22/12/2026)', async () => {
  const ASSETS = { fetch: async (r) => new Response(null, { status: /manca/.test(r.url) ? 404 : 200, headers: { 'cache-control': 'public, max-age=31536000, immutable' } }) };
  const chiedi = async (f) => { const r = await worker.fetch(new Request(`https://sito.example/assets/${f}`), { ASSETS }); return [r.status, r.headers.get('cache-control')]; };
  assert.deepEqual(await chiedi('hub-manca.css'), [404, 'no-store']);
  assert.deepEqual(await chiedi('hub-vero.css'), [200, 'public, max-age=31536000, immutable']);
});

test('Durable Object: battito senza toccare la stanza; errore seguito da chiusura avvisa una sola volta; posto segnato assente', () => withFakes(async () => {
  const ctx = fakeCtx();
  const room = new Room(ctx, {});
  await room.fetch({ url: 'https://x/ws/AAAAAAAAAAAAAAAAAAAAAA?role=screen' });
  const screen = ctx.sockets[0];
  await room.webSocketMessage(screen, 'ping');
  assert.deepEqual(screen.sent, ['pong']);
  assert.equal(ctx.store.has('room'), false);                // il battito non scrive nulla
  await room.webSocketMessage(screen, J({ t: 'host', v: 1, secret: 's'.repeat(22) }));
  await room.fetch({ url: 'https://x/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl' });
  const phone = ctx.sockets[1];
  await room.webSocketMessage(phone, J({ t: 'join', v: 1, k: screen.last().k }));
  phone.closed = { code: 1006 };
  await room.webSocketError(phone);
  await room.webSocketClose(phone, 1006);
  assert.equal(screen.sent.filter(m => m.t === 'peer' && m.ev === 'away').length, 1);
  assert.ok(ctx.store.get('room').seats.p1.awaySince > 0);   // salvato: a stanza piena il posto si potrà liberare
}));

test('Durable Object: oltre il massimo di collegamenti per stanza risponde 429', () => withFakes(async () => {
  const ctx = fakeCtx();
  const room = new Room(ctx, {});
  for (let i = 0; i < 12; i++) assert.equal((await room.fetch({ url: 'https://x/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl' })).status, 101);
  assert.equal((await room.fetch({ url: 'https://x/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl' })).status, 429);
}));
