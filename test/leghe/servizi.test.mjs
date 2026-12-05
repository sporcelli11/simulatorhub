// Leghe tra amici · servizi: Worker (percorsi e origini), Durable Object «Lega» (ambiente finto), tavolo che registra
// le partite, e il giro completo nel server di sviluppo con WebSocket veri.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import worker, { Lega } from '../../services/signal/src/worker.js';
import { createTable, handle, stateFor, consegnaLeghe, hashKey } from '../../services/table/src/table.js';
import { creaLega, entra } from '../../packages/leghe/src/privata.js';
import { info, risultato } from '../../services/lega/src/lega.js';
import { GAMES } from '../../games/index.js';

const KA = 'a'.repeat(32), KB = 'b'.repeat(32), KC = 'c'.repeat(32);

function fakeCtx(){
  const store = new Map();
  return { store, storage: { get: async (k) => structuredClone(store.get(k)), put: async (k, v) => { store.set(k, structuredClone(v)); }, deleteAll: async () => store.clear(), setAlarm: async (t) => { store.set('__alarm', t); } } };
}
const post = (obj, path, body) => obj.fetch(new Request(`https://x${path}`, { method: 'POST', body: JSON.stringify(body) }));

test('Durable Object Lega: crea, entra, vista privata, azioni di chi organizza, elimina; allarme sulla fine', async () => {
  const ctx = fakeCtx();
  let obj = new Lega(ctx, {});
  assert.equal((await post(obj, '/azione', { key: KA, azione: 'vedi' })).status, 404, 'lega mai creata');
  const r = await post(obj, '/crea?code=AB23CD', { key: KA, nome: 'Anna', nomeLega: 'Giovedì', giochi: ['briscola'], durata: 's1' });
  assert.equal(r.status, 201);
  const creata = await r.json();
  assert.equal(creata.lega.io.admin, true);
  assert.equal((await post(obj, '/crea?code=AB23CD', { key: KA, nome: 'Anna', nomeLega: 'X', giochi: ['briscola'] })).status, 409);
  assert.equal(ctx.store.get('__alarm'), ctx.store.get('lega').fine, 'l’allarme chiude l’edizione');
  obj = new Lega(ctx, {});                                       // dopo l'ibernazione lo stato si ricarica
  const fuori = await (await post(obj, '/azione', { key: KB, azione: 'vedi' })).json();
  assert.equal(fuori.lega.io, null); assert.equal(fuori.lega.classifica, undefined);
  const dentro = await (await post(obj, '/azione', { key: KB, azione: 'entra', nome: 'Bruno' })).json();
  assert.deepEqual(dentro.lega.classifica.map((x) => x.nome), ['Anna', 'Bruno']);
  assert.equal((await post(obj, '/azione', { key: KB, azione: 'iscrizioni', aperte: false })).status, 403);
  assert.equal((await post(obj, '/azione', { key: KA, azione: 'boh' })).status, 400);
  for (const a of ['toString', 'constructor', 'hasOwnProperty', '__proto__', 'valueOf', ['vedi']]){
    const x = await post(obj, '/azione', { key: KA, azione: a });
    assert.equal(x.status, 400, `azione ${a}: le chiavi ereditate non sono azioni`);
    assert.equal((await x.json()).error, 'azione');
  }
  assert.equal((await post(obj, '/azione', { key: 'corta', azione: 'vedi' })).status, 400);
  const inf = await post(obj, '/interno/info', { keyHash: await hashKey(KB) });
  assert.deepEqual(await inf.json(), { code: 'AB23CD', nome: 'Giovedì', giochi: ['briscola'], stato: 'in-corso' });
  assert.equal((await post(obj, '/interno/info', { keyHash: await hashKey(KC) })).status, 404, 'chi non è nella lega non può collegare un tavolo');
  assert.equal((await post(obj, '/azione', { key: KB, azione: 'elimina' })).status, 403);
  assert.equal((await post(obj, '/azione', { key: KA, azione: 'elimina' })).status, 200);
  assert.equal(ctx.store.size, 0, 'eliminata: nessun dato resta');
});

test('Durable Object Lega: una lega sempre aperta ferma da 90 giorni si cancella con l’allarme', async (t) => {
  const ctx = fakeCtx();
  let ora = Date.UTC(2026, 11, 7, 19);
  t.mock.method(Date, 'now', () => ora);
  const obj = new Lega(ctx, {});
  assert.equal((await post(obj, '/crea?code=AB23CD', { key: KA, nome: 'Anna', nomeLega: 'Sempre', giochi: ['briscola'], durata: 'sempre' })).status, 201);
  const ferma = ctx.store.get('lega').ultima + 90 * 24 * 3600e3;
  for (let giri = 0; giri < 10 && ctx.store.size; giri++){ ora = ctx.store.get('__alarm'); await obj.alarm(); }
  assert.equal(ctx.store.size, 0, 'nessun dato resta');
  assert.ok(ora >= ferma && ora < ferma + 1000, 'cancellata al novantesimo giorno, non dopo');
});

test('Worker: /api/leghe solo in POST dalle pagine del sito; info e risultato non si raggiungono da fuori', async () => {
  const visti = [];
  const env = { LEGHE: { idFromName: (n) => n, get: (id) => ({ fetch: async (req) => { visti.push([id, new URL(req.url).pathname]); return new Response('{}', { status: visti.length < 2 ? 409 : 201 }); } }) }, ASSETS: { fetch: async () => new Response('pagina') } };
  const O = { Origin: 'https://sito.example' };
  const r = await worker.fetch(new Request('https://sito.example/api/leghe', { method: 'POST', headers: O, body: '{}' }), env);
  assert.equal(r.status, 201); assert.equal(visti.length, 2, 'codice occupato: ne prova un altro');
  assert.ok(visti.every(([id, p]) => /^[A-Z2-9]{6}$/.test(id) && p === '/crea'));
  assert.equal((await worker.fetch(new Request('https://sito.example/api/leghe', { method: 'POST', headers: { Origin: 'https://altro.example' }, body: '{}' }), env)).status, 403);
  assert.equal((await worker.fetch(new Request('https://sito.example/api/leghe/AB23CD', { headers: O }), env)).status, 405);
  assert.equal((await worker.fetch(new Request('https://sito.example/api/leghe/AB23C0', { method: 'POST', headers: O, body: '{}' }), env)).status, 400);
  assert.equal((await worker.fetch(new Request('https://sito.example/api/leghe/AB23CD', { method: 'POST', headers: O, body: 'x'.repeat(5000) }), env)).status, 413);
  visti.length = 0;
  await worker.fetch(new Request('https://sito.example/api/leghe/AB23CD', { method: 'POST', headers: O, body: '{}' }), env);
  assert.deepEqual(visti, [['AB23CD', '/azione']], 'da fuori si arriva solo ad /azione');
  assert.equal((await worker.fetch(new Request('https://sito.example/api/leghe/AB23CD/interno/risultato', { method: 'POST', headers: O, body: '{}' }), env)).status, 200, 'non è un percorso delle leghe: va alle pagine');
  assert.equal(visti.length, 1);
});

/** Leghe finte in memoria per le prove del tavolo, con la stessa logica del Durable Object. */
function legheInMemoria(lega){
  return {
    async info(code, keyHash){ if (code !== lega.code) return null; const r = info(lega, { keyHash }); return r.status === 200 ? r.data : null; },
    async registra(code, rapporto){ const r = risultato(lega, rapporto); if (r.status !== 200) throw new Error(r.data.msg); return r.data; },
  };
}

test('tavolo: il capotavola collega la sua lega; a fine partita il rapporto va alla lega e il tavolo mostra i punti', async () => {
  const lega = creaLega({ code: 'AB23CD', nome: 'Giovedì', giochi: ['briscola'], adminHash: await hashKey(KA), adminNome: 'Anna' });
  entra(lega, { keyHash: await hashKey(KB), nome: 'Bruno' });
  const leghe = legheInMemoria(lega);
  const t = createTable('ABCDE');
  const a = { role: 'p' }, b = { role: 'p' }, tv = { role: 'tv' };
  await handle(t, a, { t: 'ciao', name: 'Anna', key: KA }, { games: GAMES });
  await handle(t, b, { t: 'ciao', name: 'Bruno', key: KB }, { games: GAMES });
  assert.equal((await handle(t, b, { t: 'lega', code: 'AB23CD' }, { games: GAMES, leghe })).error, 'capotavola');
  assert.equal((await handle(t, a, { t: 'lega', code: 'AB23CD' }, { games: GAMES })).error, 'lega', 'senza servizio delle leghe (gioco nel browser) non si collega');
  assert.equal((await handle(t, a, { t: 'lega', code: 'ZZ23CD' }, { games: GAMES, leghe })).error, 'lega');
  assert.equal((await handle(t, a, { t: 'lega', code: 'AB23CD' }, { games: GAMES, leghe })).ok, true);
  await handle(t, a, { t: 'gioco', game: 'briscola' }, { games: GAMES });
  assert.deepEqual(stateFor(t, tv, { games: GAMES }).table.lega, { code: 'AB23CD', nome: 'Giovedì', conta: true, giochi: ['briscola'] });
  await handle(t, a, { t: 'via' }, { games: GAMES });
  assert.equal((await handle(t, a, { t: 'lega', code: null }, { games: GAMES, leghe })).error, 'iniziata');
  for (let guard = 0; t.phase === 'partita'; guard++){
    for (const att of [a, b]){
      const s = stateFor(t, att, { games: GAMES });
      if (s.legal?.length){ await handle(t, att, { t: 'mossa', action: s.legal[0] }, { games: GAMES }); break; }
    }
    assert.ok(guard < 200);
  }
  assert.equal(t.uscita.length, 1);
  assert.ok(!JSON.stringify(stateFor(t, tv, { games: GAMES })).includes(await hashKey(KA)), 'le impronte non escono dal tavolo');
  assert.equal(await consegnaLeghe(t, leghe), true);
  assert.equal(t.uscita.length, 0);
  const esito = stateFor(t, a, { games: GAMES }).table.esitoLega;
  assert.equal(esito.contata, true);
  assert.deepEqual(esito.righe.map((r) => r.id).sort(), ['g1', 'g2']);
  assert.equal(esito.righe.reduce((s, r) => s + r.punti, 0) >= 2, true);
  assert.equal(lega.partite.length, 1);
  assert.equal(await consegnaLeghe(t, leghe), false, 'niente da consegnare');
  // la stessa partita, consegnata di nuovo per un errore di rete, non conta due volte
  const doppia = await leghe.registra('AB23CD', { ...structuredClone(lega.partite[0]), id: lega.partite[0].id, gioco: 'briscola', n: 2, posti: [{ keyHash: await hashKey(KA) }, { keyHash: await hashKey(KB) }], result: { points: [70, 50], winners: [0] } });
  assert.equal(doppia.perche, 'doppia');
});

test('tavolo: se la lega non risponde, il rapporto si riprova fino a 5 volte', async () => {
  const t = createTable('ABCDE');
  t.uscita = [{ lega: 'AB23CD', id: 'x', played: 1, tentativi: 0 }];
  const giu = { registra: async () => { throw new Error('rete'); } };
  for (let i = 0; i < 4; i++){ assert.equal(await consegnaLeghe(t, giu), false); assert.equal(t.uscita.length, 1); }
  await consegnaLeghe(t, giu);
  assert.equal(t.uscita.length, 0);
});

function client(url, origin){
  const ws = new WebSocket(url, { origin });
  const got = []; let wake = null;
  ws.on('message', (d) => { got.push(JSON.parse(d.toString())); wake?.(); });
  const until = async (pred, ms = 4000) => {
    const end = Date.now() + ms;
    for (;;){
      const hit = got.findLast(pred); if (hit) return hit;
      if (Date.now() > end) throw new Error('attesa scaduta');
      await new Promise((ok) => { wake = ok; setTimeout(ok, 50); });
    }
  };
  return { ws, got, until, send: (m) => ws.send(JSON.stringify(m)), open: () => new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); }) };
}

test('server di sviluppo: si crea una lega, si entra, si gioca una briscola al tavolo della lega e la classifica cambia', async () => {
  const srv = await startDevServer({ port: 0 });
  const api = (path, body, origin = srv.url) => fetch(`${srv.url}${path}`, { method: 'POST', headers: { Origin: origin, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    assert.equal((await api('/api/leghe', { key: KA, nome: 'Anna', nomeLega: 'Giovedì', giochi: ['briscola'] }, 'http://altro.example')).status, 403);
    const creata = await (await api('/api/leghe', { key: KA, nome: 'Anna', nomeLega: 'Giovedì', giochi: ['briscola'] })).json();
    const code = creata.code;
    assert.match(code, /^[A-Z2-9]{6}$/);
    await api(`/api/leghe/${code}`, { key: KB, azione: 'entra', nome: 'Bruno' });
    const { code: tavolo } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const wsUrl = `${srv.url.replace('http', 'ws')}/api/tavoli/${tavolo}/ws?role=p`;
    const a = client(wsUrl, srv.url); await a.open();
    const b = client(wsUrl, srv.url); await b.open();
    a.send({ t: 'ciao', name: 'Anna', key: KA }); await a.until((m) => m.me?.name === 'Anna');
    b.send({ t: 'ciao', name: 'Bruno', key: KB }); await a.until((m) => m.table?.members.length === 2);
    a.send({ t: 'gioco', game: 'briscola' });
    a.send({ t: 'lega', code });
    await b.until((m) => m.table?.lega?.conta === true);
    a.send({ t: 'via' });
    await a.until((m) => m.table?.phase === 'partita');
    for (let guard = 0; ; guard++){
      const sa = a.got.findLast((m) => m.t === 'stato'), sb = b.got.findLast((m) => m.t === 'stato');
      if (sa.table.phase === 'fine') break;
      const [who, s] = sa.legal?.length ? [a, sa] : [b, sb];
      if (!s.legal?.length){ await new Promise((ok) => setTimeout(ok, 5)); assert.ok(guard < 4000); continue; }
      const n = who.got.length;
      who.send({ t: 'mossa', action: s.legal[0] });
      await who.until(() => who.got.length > n);
      assert.ok(guard < 4000);
    }
    const fine = await b.until((m) => m.table?.esitoLega);
    assert.equal(fine.table.esitoLega.contata, true);
    const vista = await (await api(`/api/leghe/${code}`, { key: KB, azione: 'vedi' })).json();
    assert.equal(vista.lega.partite.length, 1);
    assert.equal(vista.lega.classifica.reduce((s, r) => s + r.partite, 0), 2);
    assert.equal((await api('/api/leghe/ZZZZZZ', { key: KB, azione: 'vedi' })).status, 404);
    for (const c of [a, b]) c.ws.terminate();
  } finally { await srv.close(); }
});
