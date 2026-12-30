// Il Durable Object «Sala» e il suo posto tra il Worker e i tavoli: services/sala/src/durable.js, avviso.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sala } from '../../services/sala/src/durable.js';
import { Table } from '../../services/table/src/durable.js';
import { INTERNO, mandaAllaSala, visitaAllaSala } from '../../services/sala/src/avviso.js';
import worker from '../../services/signal/src/worker.js';

function ctxFinto(sockets = []){
  const dati = new Map(); const conti = { put: 0 };
  return { conti, dati, ctx: { waitUntil(){}, getWebSockets: () => sockets, acceptWebSocket(){}, storage: {
    async get(k){ return structuredClone(dati.get(k)); }, async put(k, v){ conti.put++; dati.set(k, structuredClone(v)); }, async delete(k){ dati.delete(k); },
    async list({ prefix }){ return new Map([...dati].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)])); },
    async setAlarm(t){ dati.set('__alarm', t); }, async deleteAlarm(){ dati.delete('__alarm'); }, async deleteAll(){ dati.clear(); } } } };
}
function salaFinta(env = {}){
  const f = ctxFinto(), sala = new Sala(f.ctx, env), chiamate = [];
  return { ...f, sala, chiamate, ns: { idFromName: (n) => n, get: () => ({ fetch: (r) => { chiamate.push(new URL(r.url).pathname); return sala.fetch(r); } }) } };
}
const leggi = async (sala, p) => (await sala.fetch(new Request(`${INTERNO}${p}`))).json();
const ora = Date.now(), tavolo = (x = {}) => ({ codice: 'ABCDE', nato: ora, gioco: 'briscola', fase: 'partita', persone: 1, telefoni: 1, computer: 1, tv: 0, giocate: 0, inizio: ora + 5, mosse: 0, ...x });

test('la Sala tiene i conti anche dopo il riposo, e scrive solo quello che cambia', async () => {
  const f = salaFinta(), env = { SALA: f.ns };
  await leggi(f.sala, '/adesso');                       // nasce adesso
  assert.equal(await mandaAllaSala(env, tavolo({ nato: Date.now() + 1, inizio: Date.now() + 1 })), true);
  assert.equal(await visitaAllaSala(env, 'diretto'), true);
  const scritte = f.conti.put;
  await leggi(f.sala, '/adesso'); await leggi(f.sala, '/adesso');
  assert.equal(f.conti.put, scritte, 'leggere non scrive');
  const altra = new Sala(f.ctx, {}), a = await leggi(altra, '/adesso');
  assert.equal(a.tavoli.length, 1); assert.equal(a.oggi.visite, 1);
  assert.equal((await leggi(altra, '/giorni?n=7')).giorni.length, 1);
});

test('gli indirizzi interni non si raggiungono da fuori', async () => {
  const { sala } = salaFinta();
  for (const p of ['/tavolo', '/adesso', '/giorni', '/visita']) assert.equal((await sala.fetch(new Request(`https://desco.games${p}`, { method: 'GET' }))).status, 404);
});

test('il tavolo avvisa la Sala quando cambia qualcosa che conta, non a ogni messaggio; se la Sala è rotta il tavolo va avanti', async () => {
  const f = salaFinta(), sock = { att: { role: 'p' }, deserializeAttachment(){ return this.att; }, serializeAttachment(a){ this.att = a; }, send(){}, close(){} };
  const t = ctxFinto([sock]), tab = new Table(t.ctx, { SALA: f.ns });
  const manda = (m) => tab.webSocketMessage(sock, JSON.stringify(m)), quanti = () => f.chiamate.filter((x) => x === '/tavolo').length;
  await tab.fetch(new Request('https://x/crea?code=ABCDE'));
  await manda({ t: 'ciao', name: 'Anna', key: 'a'.repeat(32) }); await manda({ t: 'gioco', game: 'briscola' });
  const n = quanti(); assert.ok(n >= 2);
  await manda({ t: 'qui' }); await manda({ t: 'pronto', on: true }); assert.equal(quanti(), n);
  tab.env = { SALA: { idFromName: (x) => x, get: () => ({ fetch: async () => { throw new Error('giù'); } }) } };
  await manda({ t: 'bot' }); await manda({ t: 'via' });
  assert.equal(t.dati.get('table').phase === 'partita' || !!t.dati.get('table').mescola, true);
});

test('con gli account spenti la console passa dalla Sala e risponde; il resto dell’API resta spento', async () => {
  const f = salaFinta();
  const env = { ACCOUNTS: 'spenti', AMBIENTE: 'sviluppo', SALA: f.ns, ASSETS: { fetch: async () => new Response('pagina') } };
  f.sala.env = env;
  const r = await worker.fetch(new Request('https://desco.games/api/admin/io', { headers: { 'cf-connecting-ip': '1.2.3.4' } }), env, { waitUntil(){} });
  assert.ok(f.chiamate.includes('/api/admin/io'));
  assert.notEqual((await r.clone().json().catch(() => ({}))).error, 'account-spenti');
  const altro = await worker.fetch(new Request('https://desco.games/api/profilo'), env, { waitUntil(){} });
  assert.equal(f.chiamate.filter((x) => x === '/api/profilo').length, 0); assert.ok(altro.status >= 400);
});

test('/api/presenza: solo dal sito, solo WebSocket; un browser automatico è una prova', async () => {
  const visti = [], env = { ACCOUNTS: 'accesi', SALA: { idFromName: (n) => n, get: () => ({ fetch: async (r) => { visti.push(new URL(r.url).search); return new Response('ok'); } }) } };
  const chiedi = (h) => worker.fetch(new Request('https://desco.games/api/presenza', { headers: h }), env, { waitUntil(){} }).then((r) => r.status);
  assert.equal(await chiedi({ origin: 'https://desco.games' }), 426);
  assert.equal(await chiedi({ upgrade: 'websocket', origin: 'https://altro.example' }), 403);
  assert.equal(await chiedi({ upgrade: 'websocket', origin: 'https://desco.games', 'user-agent': 'HeadlessChrome' }), 200);
  assert.equal(await chiedi({ upgrade: 'websocket', origin: 'https://desco.games' }), 200);
  assert.deepEqual(visti, ['?prova=1', '']);
});
