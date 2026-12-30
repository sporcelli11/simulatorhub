// Prove dei due ospiti del tavolo: server di sviluppo (WebSocket veri) e Durable Object (ambiente finto, L0).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import worker, { Table } from '../../services/signal/src/worker.js';

function client(url, origin){
  const ws = new WebSocket(url, { origin });
  const got = []; let wake = null;
  ws.on('message', (d) => { got.push(JSON.parse(d.toString())); wake?.(); });
  const until = async (pred, ms = 3000) => {
    const end = Date.now() + ms;
    for (;;){
      const hit = got.findLast(pred); if (hit) return hit;
      if (Date.now() > end) throw new Error('attesa scaduta');
      await new Promise((ok) => { wake = ok; setTimeout(ok, 50); });
    }
  };
  return { ws, got, until, send: (m) => ws.send(JSON.stringify(m)), open: () => new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); }) };
}

test('server di sviluppo: TV e due telefoni giocano una briscola intera (al meglio di 3); ognuno vede solo le sue carte', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const wsUrl = `${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws`;
    const tv = client(`${wsUrl}?role=tv`, srv.url); await tv.open();
    const a = client(`${wsUrl}?role=p`, srv.url); await a.open();
    const b = client(`${wsUrl}?role=p`, srv.url); await b.open();
    a.send({ t: 'ciao', name: 'Anna', key: 'a'.repeat(32) });
    await a.until((m) => m.me?.name === 'Anna');
    b.send({ t: 'ciao', name: 'Bruno', key: 'b'.repeat(32) });
    await tv.until((m) => m.table?.members.length === 2);
    b.send({ t: 'via' });
    assert.equal((await b.until((m) => m.t === 'errore')).code, 'capotavola');
    a.send({ t: 'gioco', game: 'briscola' }); a.send({ t: 'via' });
    await tv.until((m) => m.table?.phase === 'partita');
    let guard = 0;
    for (;;){
      const sa = await a.until((m) => m.t === 'stato' && m.view), sb = await b.until((m) => m.t === 'stato' && m.view);
      if (sa.table.phase === 'fine') break;
      const [who, s] = sa.legal.length ? [a, sa] : [b, sb];
      if (!s.legal.length){ await new Promise((ok) => setTimeout(ok, 5)); continue; }
      assert.ok(!JSON.stringify(sa.view).includes(`"${sb.view.hand[0]}"`) || sb.view.hand[0] === sa.view.briscola || sa.view.trick.some((x) => x.card === sb.view.hand[0]) === false);
      const n = who.got.length;
      who.send({ t: 'mossa', action: s.legal[0] });
      await who.until(() => who.got.length > n);
      assert.ok(++guard < 400);
    }
    const end = await tv.until((m) => m.table?.phase === 'fine');
    assert.equal(end.view.hand, undefined);
    assert.equal(Math.max(...end.status.result.smazzate), 2, 'al meglio di 3, di base');
    assert.equal(end.view.points.reduce((x, y) => x + y, 0), 120, 'i punti dell’ultima smazzata');
    const bad = new WebSocket(`${srv.url.replace('http', 'ws')}/api/tavoli/ZZZZZ/ws?role=p`, { origin: srv.url });
    await new Promise((ok) => { bad.on('error', ok); bad.on('unexpected-response', ok); });
    for (const c of [tv, a, b]) c.ws.terminate();
  } finally { await srv.close(); }
});

test('server di sviluppo: le carte le ridà il capotavola; se chiude il telefono, il primo collegato', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const wsUrl = `${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`;
    const a = client(wsUrl, srv.url); await a.open();
    const b = client(wsUrl, srv.url); await b.open();
    a.send({ t: 'ciao', name: 'Anna', key: 'a'.repeat(32) });
    await a.until((m) => m.me?.name === 'Anna');
    b.send({ t: 'ciao', name: 'Bruno', key: 'b'.repeat(32) });
    await a.until((m) => m.table?.members.length === 2);
    a.send({ t: 'gioco', game: 'scopa' }); a.send({ t: 'via' });
    await b.until((m) => m.table?.phase === 'partita' && m.view);
    let guard = 0;
    for (;;){
      const sa = a.got.findLast((m) => m.t === 'stato'), sb = b.got.findLast((m) => m.t === 'stato');
      if (sa.view.phase === 'smazzata' && sb.view.phase === 'smazzata') break;
      const [who, s] = sa.legal.length ? [a, sa] : [b, sb];
      if (!s.legal.length || s.view.phase === 'smazzata'){ await new Promise((ok) => setTimeout(ok, 5)); assert.ok(++guard < 2000); continue; }
      const n = who.got.length;
      who.send({ t: 'mossa', action: s.legal[0] });
      await who.until(() => who.got.length > n);
      assert.ok(++guard < 2000);
    }
    assert.deepEqual(a.got.findLast((m) => m.t === 'stato').legal, [{ type: 'avanti' }], 'Anna, capotavola collegata, ridà le carte');
    assert.deepEqual(b.got.findLast((m) => m.t === 'stato').legal, [], 'Bruno no');
    b.send({ t: 'mossa', action: { type: 'avanti' } });
    assert.equal((await b.until((m) => m.t === 'errore')).msg, 'Anna deve dare le carte.');
    const n = b.got.length;
    a.ws.close();                                              // Anna chiude il telefono
    const now = await b.until((m, i) => m.t === 'stato' && b.got.indexOf(m) >= n);
    assert.deepEqual(now.legal, [{ type: 'avanti' }], 'ora le carte le dà Bruno, il primo collegato');
    assert.equal(now.table.members.find((m) => m.name === 'Anna').capo, true, 'prima dei 60 s il capotavola resta Anna');
    b.send({ t: 'mossa', action: { type: 'avanti' } });
    await b.until((m) => m.t === 'stato' && m.view?.phase === 'play');
    b.ws.terminate();
  } finally { await srv.close(); }
});

class FakeWS {
  constructor(){ this.sent = []; this.closed = null; this.att = null; }
  send(t){ if (this.closed) throw new Error('chiuso'); this.sent.push(t.startsWith('{') ? JSON.parse(t) : t); }
  close(code, why){ this.closed = { code, why }; }
  serializeAttachment(a){ this.att = structuredClone(a); }
  deserializeAttachment(){ return this.att && structuredClone(this.att); }
  last(pred = () => true){ return this.sent.findLast(pred); }
}
/** Il telefono risponde all'impronta del via con il suo numero (mazzo sigillato), come fa apps/hub/src/controlla.js. */
async function numero(obj, ws, n = 'ab'){
  const imp = ws.last((m) => m.t === 'stato')?.table.mescola?.impronta;
  if (imp) await obj.webSocketMessage(ws, JSON.stringify({ t: 'numero', impronta: imp, numero: n.repeat(16) }));
}
function fakeCtx(){
  const store = new Map(), sockets = [];
  return { sockets, store,
    storage: { get: async (k) => structuredClone(store.get(k)), put: async (k, v) => { store.set(k, structuredClone(v)); }, deleteAll: async () => store.clear(), setAlarm: async (t) => { store.set('__alarm', t); } },
    acceptWebSocket: (ws) => sockets.push(ws), getWebSockets: () => sockets.filter((ws) => !ws.closed) };
}

test('Durable Object Table: creazione, vista privata, stato salvato, il computer gioca con l’allarme', async () => {
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; this.fake101 = init.status === 101; } };
  try {
    const ctx = fakeCtx();
    let obj = new Table(ctx, {});
    assert.equal((await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' })).status, 404, 'tavolo mai creato');
    assert.equal((await obj.fetch({ url: 'https://x/crea?code=ABCDE' })).status, 201);
    assert.equal((await obj.fetch({ url: 'https://x/crea?code=ABCDE' })).status, 409);
    assert.ok((await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' })).fake101);
    assert.ok((await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=tv' })).fake101);
    const [phone, tv] = ctx.sockets;
    assert.equal(tv.last().table.code, 'ABCDE');
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'ciao', name: 'Anna', key: 'k'.repeat(32) }));
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'gioco', game: 'briscola' }));
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'bot' }));
    obj = new Table(ctx, {});                                  // dopo l'ibernazione lo stato si ricarica
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'via' }));
    assert.equal(tv.last().table.phase, 'salotto', 'il tavolo aspetta il numero del telefono');
    assert.match(phone.last().table.mescola.impronta, /^[0-9a-f]{64}$/);
    assert.equal(ctx.store.get('__alarm'), ctx.store.get('table').mescola.fino, 'l’allarme è puntato sulla fine dell’attesa');
    await numero(obj, phone);
    assert.equal(tv.last().table.phase, 'partita');
    assert.equal(tv.last().table.impronta, phone.last().table.impronta);
    assert.equal(tv.last().view.hand, undefined);
    assert.equal(phone.last().view.hand.length, 3);
    let guard = 0;
    while (phone.last((m) => m.t === 'stato').table.phase === 'partita'){
      const s = phone.last((m) => m.t === 'stato');
      if (s.legal.length) await obj.webSocketMessage(phone, JSON.stringify({ t: 'mossa', action: s.legal[0] }));
      else {
        const t = ctx.store.get('table'); assert.ok(t.botAt != null);
        assert.equal(ctx.store.get('__alarm'), t.botAt, 'l’allarme è puntato sulla mossa del computer');
        const realNow = Date.now; Date.now = () => t.botAt; try { await obj.alarm(); } finally { Date.now = realNow; }
      }
      assert.ok(++guard < 200);
    }
    assert.equal(tv.last().status.over, true);
    await obj.webSocketMessage(phone, 'x'.repeat(5000));
    assert.equal(phone.closed.code, 4000);
  } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; }
});

test('Durable Object Table: chi esce dall’account lascia subito il tavolo, chi chiude la pagina dopo un minuto (dal Worker)', async () => {
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response, realNow = Date.now;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; this.fake101 = init.status === 101; } };
  let clock = 1_000_000; Date.now = () => clock;
  try {
    const ctx = fakeCtx(), obj = new Table(ctx, {});
    await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
    for (const n of ['Anna', 'Bruno', 'Carla']){
      await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
      await obj.webSocketMessage(ctx.sockets.at(-1), JSON.stringify({ t: 'ciao', name: n, key: n[0].repeat(32) }));
    }
    const [anna, bruno, carla] = ctx.sockets, nomi = () => carla.last().table.members.map((m) => m.name);
    const env = { TABLES: { idFromName: (n) => n, get: () => obj } };
    const manda = (corpo, origin = 'https://x') => worker.fetch(new Request('https://x/api/tavoli/ABCDE/uscita', { method: 'POST', headers: { origin }, body: JSON.stringify(corpo) }), env, {});
    assert.equal((await manda({ key: 'A'.repeat(32), quando: 'ora' }, 'https://altro.example')).status, 403);
    assert.equal((await manda({ key: 'A'.repeat(600), quando: 'ora' })).status, 413);
    assert.equal((await manda({ key: 'A'.repeat(32), quando: 'ora' })).status, 200);
    assert.deepEqual(nomi(), ['Bruno', 'Carla']);
    assert.equal(anna.last().me, null, 'un’altra scheda di Anna non è più a quel posto');
    assert.equal((await manda({ key: 'B'.repeat(32), quando: 'chiusa' })).status, 200);
    await obj.webSocketClose(bruno);
    assert.deepEqual(nomi(), ['Bruno', 'Carla'], 'potrebbe essere una ricarica');
    assert.equal(ctx.store.get('__alarm'), clock + 60000);
    clock += 60000;
    await obj.alarm();
    assert.deepEqual(nomi(), ['Carla']);
  } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; Date.now = realNow; }
});

test('Durable Object Table: il capotavola che chiude il telefono passa il ruolo dopo 60 s, con l’allarme', async () => {
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response, realNow = Date.now;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; this.fake101 = init.status === 101; } };
  let clock = 1_000_000; Date.now = () => clock;
  try {
    const ctx = fakeCtx();
    let obj = new Table(ctx, {});
    await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
    const [anna, bruno] = ctx.sockets;
    await obj.webSocketMessage(anna, JSON.stringify({ t: 'ciao', name: 'Anna', key: 'a'.repeat(32) }));
    await obj.webSocketMessage(bruno, JSON.stringify({ t: 'ciao', name: 'Bruno', key: 'b'.repeat(32) }));
    assert.equal(bruno.last().me.capo, false);
    const idle = clock + 10 * 60000;
    assert.equal(ctx.store.get('__alarm'), idle, 'nessuna attesa: solo «C’è ancora qualcuno?» dopo 10 minuti (chiusura.test.mjs)');
    clock += 1000;
    await obj.webSocketClose(anna);
    assert.equal(ctx.store.get('__alarm'), clock + 60000, 'l’allarme è puntato sulla scadenza del capotavola');
    obj = new Table(ctx, {});                                  // anche dopo l'ibernazione
    clock += 30000;
    await obj.alarm();
    assert.equal(bruno.last().me?.capo, false, 'dopo 30 s il capotavola è ancora Anna');
    clock += 30000;
    await obj.alarm();
    assert.equal(bruno.last().me.capo, true, 'dopo 60 s il capotavola è Bruno');
    await obj.webSocketMessage(bruno, JSON.stringify({ t: 'qui' }));   // Bruno c'è: non si parla di chiudere
    assert.equal(ctx.store.get('__alarm'), clock - 60000 + 10 * 60000, 'poi dal salotto Anna, che manca da 10 minuti, libera il posto');
    clock += 9 * 60000;
    await obj.alarm();
    assert.deepEqual(bruno.last().table.members.map((m) => m.name), ['Bruno']);
    assert.equal(ctx.store.get('__alarm'), idle + 61000, 'e resta solo la chiusura del tavolo abbandonato');
  } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; Date.now = realNow; }
});

test('Worker: /api/tavoli crea un tavolo solo dalle pagine del sito', async () => {
  const made = [];
  const env = { TABLES: { idFromName: (n) => n, get: (id) => ({ fetch: async () => { made.push(id); return new Response('{}', { status: made.length < 2 ? 409 : 201 }); } }) }, ASSETS: { fetch: async () => new Response('pagina') } };
  const r = await worker.fetch(new Request('https://sito.example/api/tavoli', { method: 'POST', headers: { Origin: 'https://sito.example' } }), env);
  assert.equal(r.status, 201); assert.equal(made.length, 2, 'codice occupato: ne prova un altro');
  assert.equal((await worker.fetch(new Request('https://sito.example/api/tavoli', { method: 'POST', headers: { Origin: 'https://altro.example' } }), env)).status, 403);
  assert.equal((await worker.fetch(new Request('https://sito.example/api/tavoli/ABCDE/ws', { headers: { Origin: 'https://sito.example' } }), env)).status, 426);
});

test('Worker: con TAVOLI_GIURISDIZIONE i tavoli nascono e si trovano nella giurisdizione; senza, come prima; le stanze restano globali', async () => {
  const chiamate = [], giurisdizioni = [];
  const namespace = (prefisso) => ({ idFromName: (n) => `${prefisso}${n}`, get: (id) => ({ fetch: async (req) => {
    chiamate.push(id);
    return new URL(req.url).pathname.endsWith('/crea') ? new Response('{}', { status: 201 }) : new Response(null, { status: 204 });
  } }) });
  const TABLES = { ...namespace('globale:'), jurisdiction: (j) => { giurisdizioni.push(j); return namespace(`${j}:`); } };
  const ROOMS = { idFromName: (n) => `stanza:${n}`, get: (id) => ({ fetch: async () => { chiamate.push(id); return new Response(null, { status: 204 }); } }), jurisdiction: () => assert.fail('le stanze restano globali') };
  const base = { TABLES, ROOMS, ASSETS: { fetch: async () => new Response('pagina') } };
  const crea = (env) => worker.fetch(new Request('https://sito.example/api/tavoli', { method: 'POST', headers: { Origin: 'https://sito.example' } }), env);
  const entra = (env, code) => worker.fetch(new Request(`https://sito.example/api/tavoli/${code}/ws?role=p`, { headers: { Upgrade: 'websocket', Origin: 'https://sito.example' } }), env);
  const ue = { ...base, TAVOLI_GIURISDIZIONE: 'eu' };
  assert.equal((await crea(ue)).status, 201);
  await entra(ue, 'ABCDE');
  await worker.fetch(new Request('https://sito.example/ws/AAAAAAAAAAAAAAAAAAAAAA?role=ctl', { headers: { Upgrade: 'websocket', Origin: 'https://sito.example' } }), ue);
  assert.match(chiamate[0], /^eu:[A-Z]{5}$/);
  assert.deepEqual(chiamate.slice(1), ['eu:ABCDE', 'stanza:AAAAAAAAAAAAAAAAAAAAAA']);
  assert.deepEqual(giurisdizioni, ['eu', 'eu']);
  chiamate.length = 0;
  await crea(base); await entra(base, 'ABCDE');
  assert.match(chiamate[0], /^globale:[A-Z]{5}$/);
  assert.equal(chiamate[1], 'globale:ABCDE');
  assert.equal(giurisdizioni.length, 2, 'senza la variabile nessuna giurisdizione');
});

test('server di sviluppo: table.tv dice ai telefoni quante TV sono collegate, anche quando una si scollega', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const wsUrl = `${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws`;
    const a = client(`${wsUrl}?role=p`, srv.url); await a.open();
    a.send({ t: 'ciao', name: 'Anna', key: 'a'.repeat(32) });
    assert.equal((await a.until((m) => m.me?.name === 'Anna')).table.tv, 0);
    const tv = client(`${wsUrl}?role=tv`, srv.url); await tv.open();
    assert.equal((await a.until((m) => m.table?.tv === 1)).table.tv, 1, 'il telefono lo sa senza fare nulla');
    assert.equal((await tv.until((m) => m.t === 'stato')).table.tv, 1);
    tv.ws.close();
    assert.equal((await a.until((m) => m.table?.tv === 0 && a.got.some((x) => x.table?.tv === 1))).table.tv, 0);
    a.ws.terminate();
  } finally { await srv.close(); }
});

test('Durable Object Table: table.tv conta le TV collegate', async () => {
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; this.fake101 = init.status === 101; } };
  try {
    const ctx = fakeCtx();
    const obj = new Table(ctx, {});
    await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
    const [phone] = ctx.sockets;
    assert.equal(phone.last().table.tv, 0);
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=tv' });
    const tv = ctx.sockets[1];
    assert.equal(phone.last().table.tv, 1, 'il telefono riceve lo stato quando arriva la TV');
    assert.equal(tv.last().table.tv, 1);
    tv.closed = { code: 1001 };
    await obj.webSocketClose(tv);
    assert.equal(phone.last().table.tv, 0);
  } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; }
});

test('GET /api/tavoli/CODICE: 200 se il tavolo c’è, 404 «non-trovato» se no; server di sviluppo, Durable Object e Worker', async () => {
  // net.js lo chiede dopo un collegamento non riuscito: solo questo 404 fa dire «Tavolo non trovato»
  const srv = await startDevServer({ port: 0 });
  try {
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const si = await fetch(`${srv.url}/api/tavoli/${code}`);
    assert.equal(si.status, 200); assert.deepEqual(await si.json(), { code });
    assert.equal(si.headers.get('cache-control'), 'no-store');
    const no = await fetch(`${srv.url}/api/tavoli/ZZZZZ`);
    assert.equal(no.status, 404); assert.deepEqual(await no.json(), { error: 'non-trovato' });
  } finally { await srv.close(); }
  const ctx = fakeCtx(), obj = new Table(ctx, {});
  const prima = await obj.fetch({ url: 'https://x/esiste' });
  assert.equal(prima.status, 404); assert.deepEqual(await prima.json(), { error: 'non-trovato' });
  await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
  const dopo = await obj.fetch({ url: 'https://x/esiste' });
  assert.equal(dopo.status, 200); assert.deepEqual(await dopo.json(), { code: 'ABCDE' }, 'solo il codice: niente nomi né carte');
  assert.equal(ctx.sockets.length, 0, 'la domanda non apre collegamenti');
  const visti = [];
  const env = { TABLES: { idFromName: (n) => n, get: (id) => ({ fetch: async (req) => { visti.push([id, new URL(req.url).pathname, req.method]); return new Response('{}'); } }) }, ASSETS: { fetch: async () => new Response('pagina') } };
  await worker.fetch(new Request('https://sito.example/api/tavoli/ABCDE'), env);
  assert.deepEqual(visti, [['ABCDE', '/esiste', 'GET']]);
  const conRuolo = [];
  const env2 = { ...env, TABLES: { idFromName: (n) => n, get: () => ({ fetch: async (req) => { conRuolo.push(new URL(req.url).search); return new Response('{}'); } }) } };
  await worker.fetch(new Request('https://sito.example/api/tavoli/ABCDE?role=tv&schermo=0123456789abcdef'), env2);
  assert.deepEqual(conRuolo, ['?role=tv&schermo=0123456789abcdef'], 'ruolo e segno della TV arrivano al tavolo');
  const storto = await worker.fetch(new Request('https://sito.example/api/tavoli/ABCDI'), env);
  assert.equal(storto.status, 404, 'un codice con la I non può esistere'); assert.equal(visti.length, 1);
});

// La quinta TV: il tavolo la rifiuta (429 'troppe-tv') e GET /api/tavoli/CODICE?role=tv lo dice, così net.js mostra
// «Hai già collegato 4 TV. Scollegane una per collegarne un’altra.» e non «Sei senza rete». La stessa pagina della TV che si ricollega (stesso segno)
// prende il posto del suo collegamento di prima: dopo un buco di rete il tavolo può crederlo ancora aperto.
const SEGNI = ['a1a1a1a1a1a1a1a1', 'b2b2b2b2b2b2b2b2', 'c3c3c3c3c3c3c3c3', 'd4d4d4d4d4d4d4d4', 'e5e5e5e5e5e5e5e5'];
test('server di sviluppo: al più 4 TV; la GET lo dice alla quinta; la stessa TV che si ricollega prende il suo posto', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const wsUrl = `${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws`;
    const get = async (q) => (await fetch(`${srv.url}/api/tavoli/${code}?${q}`)).json();
    const tvs = [];
    for (const segno of SEGNI.slice(0, 4)){ const tv = client(`${wsUrl}?role=tv&schermo=${segno}`, srv.url); await tv.open(); tvs.push(tv); }
    const contaTV = () => [...srv.tables.get(code).conns].filter((c) => c.att.role === 'tv').length;
    assert.equal(contaTV(), 4);
    assert.deepEqual(await get(`role=tv&schermo=${SEGNI[4]}`), { code, pieno: 'troppe-tv' }, 'la quinta TV sa perché non entra');
    assert.deepEqual(await get('role=tv'), { code, pieno: 'troppe-tv' });
    assert.deepEqual(await get('role=p'), { code }, 'un telefono entra');
    assert.deepEqual(await get(`role=tv&schermo=${SEGNI[0]}`), { code }, 'la stessa TV che si ricollega entra');
    const quinta = new WebSocket(`${wsUrl}?role=tv&schermo=${SEGNI[4]}`, { origin: srv.url });
    const stato = await new Promise((ok) => { quinta.on('unexpected-response', (_req, res) => ok(res.statusCode)); quinta.on('error', () => ok('errore')); });
    assert.equal(stato, 429, 'la quinta TV resta fuori');
    // la prima TV perde la rete e si ricollega con lo stesso segno: il collegamento di prima si chiude, sempre 4 TV
    const chiuso = new Promise((ok) => tvs[0].ws.on('close', ok));
    const dinuovo = client(`${wsUrl}?role=tv&schermo=${SEGNI[0]}`, srv.url); await dinuovo.open();
    await chiuso;
    assert.equal(contaTV(), 4, 'il collegamento di prima non conta più');
    // una TV si spegne: la quinta entra
    const spenta = new Promise((ok) => tvs[1].ws.on('close', ok));
    tvs[1].ws.close(); await spenta; await new Promise((ok) => setTimeout(ok, 50));
    assert.deepEqual(await get(`role=tv&schermo=${SEGNI[4]}`), { code });
    const ora = client(`${wsUrl}?role=tv&schermo=${SEGNI[4]}`, srv.url); await ora.open();
    assert.equal(contaTV(), 4);
    for (const c of [dinuovo, ora, tvs[2], tvs[3]]) c.ws.terminate();
  } finally { await srv.close(); }
});

test('Durable Object Table: al più 4 TV; /esiste lo dice; la stessa TV che si ricollega prende il suo posto', async () => {
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; this.fake101 = init.status === 101; } };
  try {
    const ctx = fakeCtx(), obj = new Table(ctx, {});
    await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
    const [phone] = ctx.sockets;
    for (const segno of SEGNI.slice(0, 4)) assert.ok((await obj.fetch({ url: `https://x/api/tavoli/ABCDE/ws?role=tv&schermo=${segno}` })).fake101);
    const esiste = async (q) => (await obj.fetch({ url: `https://x/esiste?${q}` })).json();
    assert.deepEqual(await esiste(`role=tv&schermo=${SEGNI[4]}`), { code: 'ABCDE', pieno: 'troppe-tv' });
    assert.deepEqual(await esiste('role=p'), { code: 'ABCDE' });
    assert.deepEqual(await esiste(`role=tv&schermo=${SEGNI[0]}`), { code: 'ABCDE' }, 'la stessa TV entra');
    const quinta = await obj.fetch({ url: `https://x/api/tavoli/ABCDE/ws?role=tv&schermo=${SEGNI[4]}` });
    assert.equal(quinta.status, 429); assert.deepEqual(await quinta.json(), { error: 'troppe-tv' });
    assert.ok((await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=tv&schermo=zz' })).status === 429, 'un segno storto non vale');
    // la prima TV si ricollega con lo stesso segno: il collegamento di prima si chiude e non conta più
    const vecchia = ctx.sockets[1];
    assert.ok((await obj.fetch({ url: `https://x/api/tavoli/ABCDE/ws?role=tv&schermo=${SEGNI[0]}` })).fake101);
    assert.equal(vecchia.closed?.code, 4001);
    assert.equal(phone.last().table.tv, 4, 'i telefoni vedono sempre 4 TV');
    assert.equal(ctx.sockets.at(-1).deserializeAttachment().schermo, SEGNI[0]);
  } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; }
});

test('Durable Object Table: utente e sessione arrivano solo dalle intestazioni del Worker; partita in coda con il suo id, tentativi con attese che raddoppiano, poi lasciata perdere', async () => {
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response, realNow = Date.now;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; this.fake101 = init.status === 101; } };
  let clock = 5_000_000; Date.now = () => clock;
  try {
    const ctx = fakeCtx();
    const obj = new Table(ctx, {});                         // nessuna configurazione: il database non si raggiunge
    await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
    const sess = 'a1'.repeat(32);
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p', headers: new Headers({ 'x-desco-utente': 'utenteAnna0001', 'x-desco-sessione': sess }) });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p', headers: new Headers({ 'x-desco-utente': 'non va bene!', 'x-desco-sessione': sess }) });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=tv', headers: new Headers({ 'x-desco-utente': 'utenteTv000001', 'x-desco-sessione': sess }) });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p', headers: new Headers({ 'x-desco-utente': 'utenteSenzaSess' }) });
    const [anna, bruno, tv, senza] = ctx.sockets;
    assert.deepEqual([anna.att, bruno.att, tv.att, senza.att], [{ role: 'p', utente: 'utenteAnna0001', sessione: sess }, { role: 'p' }, { role: 'tv' }, { role: 'p' }]);
    senza.close(1000, 'prova'); await obj.webSocketClose(senza, 1000);
    await obj.webSocketMessage(anna, JSON.stringify({ t: 'ciao', name: 'Anna', key: 'a'.repeat(32) }));
    await obj.webSocketMessage(bruno, JSON.stringify({ t: 'ciao', name: 'Bruno', key: 'b'.repeat(32) }));
    await obj.webSocketMessage(anna, JSON.stringify({ t: 'gioco', game: 'briscola' }));
    await obj.webSocketMessage(anna, JSON.stringify({ t: 'via' }));
    await numero(obj, anna); await numero(obj, bruno, 'cd');
    let guard = 0;
    while (anna.last((m) => m.t === 'stato').table.phase === 'partita'){
      for (const ws of [anna, bruno]){ const s = ws.last((m) => m.t === 'stato'); if (s.legal.length) await obj.webSocketMessage(ws, JSON.stringify({ t: 'mossa', action: s.legal[0] })); }
      assert.ok(++guard < 100);
    }
    assert.ok(![...anna.sent, ...bruno.sent, ...tv.sent].some((m) => JSON.stringify(m).includes('utenteAnna0001') || JSON.stringify(m).includes(sess)), 'id e sessione non escono mai');
    await obj.scrivendo;                                   // primo tentativo a fine partita: senza database va male
    let t = ctx.store.get('table');
    assert.equal(t.daScrivere.length, 1);
    assert.match(t.daScrivere[0].id, /^[0-9a-f]{32}$/);
    assert.deepEqual(t.daScrivere[0].posti.find((x) => x.utente), { utente: 'utenteAnna0001', sessione: sess });
    assert.equal(t.daScrivere[0].tentativi, 1);
    assert.equal(t.scriviDopo, clock + 60_000);
    assert.equal(ctx.store.get('__alarm'), clock + 60_000, 'l’allarme è puntato sul prossimo tentativo');
    // un messaggio prima di scriviDopo non fa ritentare
    await obj.webSocketMessage(anna, JSON.stringify({ t: 'salotto' }));
    assert.equal(obj.scrivendo, null);
    const attese = [];
    for (let i = 2; i <= 12; i++){
      clock = ctx.store.get('table').scriviDopo;
      await obj.alarm();
      await obj.scrivendo;
      t = ctx.store.get('table');
      if (i < 12){ assert.equal(t.daScrivere[0].tentativi, i); attese.push((t.scriviDopo - clock) / 60_000); }
    }
    assert.deepEqual(attese, [2, 4, 8, 16, 32, 64, 64, 64, 64, 64]);
    assert.deepEqual(t.daScrivere, [], 'dopo 12 tentativi la partita si lascia perdere');
    assert.equal(t.scriviDopo, null);
  } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; Date.now = realNow; }
});
