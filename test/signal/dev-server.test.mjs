// Prova del server di sviluppo (services/signal/src/dev-server.js) con WebSocket veri in locale: stesso protocollo
// del Durable Object. Serve anche le pagine statiche (cartella temporanea al posto di dist/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import http from 'node:http';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { randomToken } from '../../packages/protocol/src/signal.js';

function client(url, origin = url.replace(/^ws/, 'http').replace(/\/ws\/.*$/, '')){
  const ws = new WebSocket(url, { origin }), inbox = [], waiters = [];
  ws.on('message', d => { let m; try { m = JSON.parse(d.toString()); } catch { return; } const w = waiters.findIndex(x => x.t === m.t); if (w >= 0) waiters.splice(w, 1)[0].ok(m); else inbox.push(m); });
  const closed = new Promise(ok => ws.on('close', (code, why) => ok({ code, why: why.toString() })));
  return { ws, closed, open: new Promise((ok, ko) => { ws.on('open', ok); ws.on('error', ko); }),
    send: m => ws.send(JSON.stringify(m)),
    next: t => { const i = inbox.findIndex(m => m.t === t); if (i >= 0) return Promise.resolve(inbox.splice(i, 1)[0]);
      return new Promise((ok, ko) => { waiters.push({ t, ok }); setTimeout(() => ko(new Error(`atteso ${t}`)), 2000); }); } };
}

test('server di sviluppo: pagine, abbinamento, inoltro, ripresa con sostituzione del vecchio collegamento', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'simhub-'));
  await mkdir(join(dist, 'screen')); await writeFile(join(dist, 'screen', 'index.html'), '<h1>schermo</h1>');
  const srv = await startDevServer({ port: 0, dist });
  try {
    assert.equal(await (await fetch(srv.url + '/')).text(), '<h1>schermo</h1>');
    const raw = await new Promise(ok => http.get(srv.url + '/..%2f..%2fpackage.json', r => ok(r.statusCode)));
    assert.equal(raw, 403);                                                         // fuori da dist: mai servito
    assert.equal(await (await fetch(srv.url + '/health')).text(), 'ok');

    const room = randomToken(), ws = srv.url.replace('http', 'ws');
    const screen = client(`${ws}/ws/${room}?role=screen`); await screen.open;
    screen.send({ t: 'host', v: 1, secret: randomToken() });
    const { k } = await screen.next('hosted');

    const phone = client(`${ws}/ws/${room}?role=ctl`); await phone.open;
    phone.send({ t: 'join', v: 1, k });
    const joined = await phone.next('joined');
    assert.equal(joined.seat, 'p1');
    assert.deepEqual(await screen.next('peer'), { t: 'peer', seat: 'p1', ev: 'join' });

    screen.send({ t: 'sig', to: 'p1', data: { sdp: { type: 'offer', sdp: 'v=0' } } });
    assert.equal((await phone.next('sig')).data.sdp.type, 'offer');

    // il telefono ricarica la pagina: nuovo collegamento con la chiave, il vecchio viene chiuso
    const again = client(`${ws}/ws/${room}?role=ctl`); await again.open;
    again.send({ t: 'join', v: 1, r: joined.r });
    assert.equal((await again.next('joined')).resumed, true);
    assert.equal((await phone.next('replaced')).t, 'replaced');
    assert.equal((await phone.closed).why, 'replaced');
    assert.deepEqual(await screen.next('peer'), { t: 'peer', seat: 'p1', ev: 'resume' });
    again.send({ t: 'sig', data: { ice: { candidate: 'x' } } });
    assert.equal((await screen.next('sig')).from, 'p1');
    for (const c of [screen, again]) c.ws.close();
  } finally { await srv.close(); await rm(dist, { recursive: true }); }
});

test('server di sviluppo: percorsi, ruoli e origini non validi rifiutati; battito; messaggio enorme senza crash', async () => {
  const srv = await startDevServer({ port: 0, dist: tmpdir() });
  try {
    const ws = srv.url.replace('http', 'ws');
    const refused = async (u, origin) => {
      const c = new WebSocket(u, origin ? { origin } : {});
      return new Promise(ok => { c.on('open', () => ok(false)); c.on('error', () => ok(true)); });
    };
    assert.equal(await refused(`${ws}/ws/corto?role=ctl`, srv.url), true);
    assert.equal(await refused(`${ws}/ws/${randomToken()}?role=admin`, srv.url), true);
    assert.equal(await refused(`${ws}/ws/${randomToken()}?role=ctl`, 'https://altro-sito.example'), true);
    assert.equal(await refused(`${ws}/ws/${randomToken()}?role=ctl`), true);

    const c = client(`${ws}/ws/${randomToken()}?role=screen`); await c.open;
    const pong = new Promise(ok => c.ws.on('message', d => { if (d.toString() === 'pong') ok(true); }));
    c.ws.send('ping');
    assert.equal(await pong, true);
    c.ws.send('x'.repeat(70*1024));                 // oltre il limite: il server chiude quel collegamento e resta vivo
    await c.closed;
    assert.equal(await (await fetch(srv.url + '/health')).text(), 'ok');
  } finally { await srv.close(); }
});
