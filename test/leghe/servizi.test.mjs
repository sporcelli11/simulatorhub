// Leghe tra amici · servizi: Worker (percorsi e origini), Durable Object «Lega» (ambiente finto), tavolo che registra
// le partite, e il giro completo nel server di sviluppo con WebSocket veri.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import worker, { Lega } from '../../services/signal/src/worker.js';
import { createTable, handle, stateFor, consegnaLeghe, hashKey, presence, TABLE_LIMITS } from '../../services/table/src/table.js';
import { creaLega, entra, vista as vistaLega, registra as registraDopo } from '../../packages/leghe/src/privata.js';
import { rigaStoricoHTML } from '../../apps/hub/src/leghe.js';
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
  // fine: quando la lega finisce, per la conferma di «Interrompi» al tavolo (backlog 31); inizio e formato: per la
  // riga del salotto («inizia …», «solo la partita del calendario») e per i punti a fine partita (G13)
  assert.deepEqual(await inf.json(), { code: 'AB23CD', nome: 'Giovedì', giochi: ['briscola'], stato: 'in-corso', inizio: ctx.store.get('lega').inizio, fine: ctx.store.get('lega').fine, formula: 'punti' });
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
  // non è un percorso delle leghe: lo prende l'API della piattaforma (services/api), che non lo conosce
  const fuori = await worker.fetch(new Request('https://sito.example/api/leghe/AB23CD/interno/risultato', { method: 'POST', headers: O, body: '{}' }), env);
  assert.equal(fuori.status, 404, 'non è un percorso delle leghe: risponde l’API con «non trovato»');
  assert.equal((await fuori.json()).errore, 'non-trovato');
  assert.equal(visti.length, 1, 'la lega non lo riceve');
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
  assert.deepEqual(stateFor(t, tv, { games: GAMES }).table.lega, { code: 'AB23CD', nome: 'Giovedì', conta: true, giochi: ['briscola'], fine: lega.fine, inizio: lega.inizio, formula: 'punti' });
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

/** Un tavolo di lega con Anna (chi organizza), Bruno (nella lega) e altri: in partita a Briscola. */
async function tavoloDiLega({ giochi = ['briscola'], gioco = 'briscola', ospiti = [] } = {}){
  const lega = creaLega({ code: 'AB23CD', nome: 'Giovedì', giochi, adminHash: await hashKey(KA), adminNome: 'Anna' });
  entra(lega, { keyHash: await hashKey(KB), nome: 'Bruno' });
  const leghe = legheInMemoria(lega);
  const t = createTable('ABCDE');
  const a = { role: 'p' }, b = { role: 'p' };
  await handle(t, a, { t: 'ciao', name: 'Anna', key: KA }, { games: GAMES });
  await handle(t, b, { t: 'ciao', name: 'Bruno', key: KB }, { games: GAMES });
  const altri = [];
  for (const [nome, key] of ospiti){ const o = { role: 'p' }; await handle(t, o, { t: 'ciao', name: nome, key }, { games: GAMES }); altri.push(o); }
  await handle(t, a, { t: 'lega', code: 'AB23CD' }, { games: GAMES, leghe });
  await handle(t, a, { t: 'gioco', game: gioco }, { games: GAMES });
  await handle(t, a, { t: 'via' }, { games: GAMES });
  return { lega, leghe, t, a, b, altri };
}
/** Le righe dello storico della lega come le vede Bruno, senza l'ora. */
const righeStorico = async (lega) => vistaLega(lega, await hashKey(KB)).storico.map((s) => rigaStoricoHTML(s).replace(/<small class="storia-quando">.*?<\/small>/, '').replace(/<[^>]+>/g, '').trim());

test('«Interrompi» in una partita di lega: non conta, e lo storico della lega dice chi l’ha interrotta (backlog 31)', async () => {
  const { lega, leghe, t, a, b } = await tavoloDiLega();
  const s = stateFor(t, a, { games: GAMES });
  await handle(t, a, { t: 'mossa', action: s.legal[0] }, { games: GAMES });
  assert.equal((await handle(t, b, { t: 'salotto' }, { games: GAMES })).error, 'capotavola', 'interrompe solo il capotavola');
  assert.equal(t.uscita.length, 0);
  assert.equal((await handle(t, a, { t: 'salotto' }, { games: GAMES })).ok, true);
  assert.equal(t.phase, 'salotto');
  assert.equal(t.uscita.length, 1);
  const r = t.uscita[0];
  assert.deepEqual(r.interrotta, { keyHash: await hashKey(KA) }, 'chi l\'ha interrotta: l\'impronta, il nome lo sa la lega');
  assert.equal(r.result, undefined, 'senza risultato');
  assert.ok(!JSON.stringify(stateFor(t, b, { games: GAMES })).includes(await hashKey(KA)), 'le impronte non escono dal tavolo');
  assert.equal(await consegnaLeghe(t, leghe), false, 'niente esito da mostrare: il tavolo è già nel salotto');
  assert.equal(t.uscita.length, 0);
  assert.equal(t.esitoLega, null);
  assert.equal(lega.partite.length, 0, 'non conta');
  assert.deepEqual(lega.membri.map((m) => m.punti), [0, 0]);
  assert.deepEqual((await righeStorico(lega))[0], 'Anna ha interrotto una partita: Briscola · Anna, Bruno');
  // consegnato due volte (la risposta della lega persa per strada): una riga sola
  assert.equal((await leghe.registra('AB23CD', r)).perche, 'doppia');
  assert.equal(lega.storico.filter((x) => x.cosa === 'interrompe').length, 1);
  // la partita dopo, interrotta di nuovo lo stesso giorno: il rapporto è nuovo (il codice ha l'ora, played non cresce),
  // la riga è la stessa e dice quante volte
  await handle(t, a, { t: 'via' }, { games: GAMES });
  await handle(t, a, { t: 'salotto' }, { games: GAMES, now: Date.now() + 1000 });
  assert.notEqual(t.uscita[0].id, r.id);
  await consegnaLeghe(t, leghe);
  assert.equal(lega.storico.filter((x) => x.cosa === 'interrompe').length, 1);
  assert.deepEqual((await righeStorico(lega))[0], 'Anna ha interrotto 2 partite: Briscola · Anna, Bruno');
});

test('il tavolo sa quando finisce la lega (table.lega.fine), per la conferma di «Interrompi»; «Sempre aperta» non finisce', async () => {
  const { lega, t, b } = await tavoloDiLega();
  assert.equal(stateFor(t, b, { games: GAMES }).table.lega.fine, lega.fine);
  const sempre = creaLega({ code: 'SEMPRE', nome: 'Sempre', giochi: ['briscola'], durata: 'sempre', adminHash: await hashKey(KA), adminNome: 'Anna' });
  const t2 = createTable('FGHJK'), a2 = { role: 'p' };
  await handle(t2, a2, { t: 'ciao', name: 'Anna', key: KA }, { games: GAMES });
  assert.equal((await handle(t2, a2, { t: 'lega', code: 'SEMPRE' }, { games: GAMES, leghe: legheInMemoria(sempre) })).ok, true);
  assert.equal(stateFor(t2, a2, { games: GAMES }).table.lega.fine, null, 'riparte ogni mese: dopo la fine del mese conta ancora');
  // un tavolo entrato nella lega prima di questo campo: niente fine, come prima
  delete t2.lega.fine;
  assert.equal(stateFor(t2, a2, { games: GAMES }).table.lega.fine, null);
});

test('«Interrompi» a lega finita: la lega non scrive niente (la conferma non lo promette: testoInterrompi)', async () => {
  const { lega, t, a } = await tavoloDiLega();
  await handle(t, a, { t: 'salotto' }, { games: GAMES });
  assert.equal(registraDopo(lega, t.uscita[0], lega.fine + 1).perche, 'finita');
  assert.equal(lega.storico.filter((x) => x.cosa === 'interrompe').length, 0);
});

test('«Interrompi» lascia traccia solo nelle partite di lega; a fine partita o fuori dalla lega niente rapporto', async () => {
  // il tavolo non gioca per una lega
  const t = createTable('ABCDE');
  const a = { role: 'p' }, b = { role: 'p' };
  await handle(t, a, { t: 'ciao', name: 'Anna', key: KA }, { games: GAMES });
  await handle(t, b, { t: 'ciao', name: 'Bruno', key: KB }, { games: GAMES });
  await handle(t, a, { t: 'gioco', game: 'briscola' }, { games: GAMES });
  await handle(t, a, { t: 'via' }, { games: GAMES });
  await handle(t, a, { t: 'salotto' }, { games: GAMES });
  assert.deepEqual(t.uscita, []);
  // il tavolo gioca per la lega ma il gioco non conta (Scopa in una lega di sola Briscola)
  const d = await tavoloDiLega({ gioco: 'scopa' });
  await handle(d.t, d.a, { t: 'salotto' }, { games: GAMES });
  assert.deepEqual(d.t.uscita, []);
  // il salotto chiesto a partita finita non è un'interruzione
  const f = await tavoloDiLega();
  f.t.phase = 'fine';
  await handle(f.t, f.a, { t: 'salotto' }, { games: GAMES });
  assert.deepEqual(f.t.uscita, []);
});

test('«Interrompi» da un ospite diventato capotavola: la lega non tiene il suo nome', async () => {
  const KC = 'c'.repeat(32);
  const { lega, leghe, t } = await tavoloDiLega({ ospiti: [['Carla', KC]] });
  const c = { role: 'p', id: t.members.find((m) => m.name === 'Carla').id };
  const ora = Date.now();
  presence(t, new Set([c.id]), ora);                              // Anna scollegata, solo Carla collegata
  assert.equal(presence(t, new Set([c.id]), ora + TABLE_LIMITS.capoAwayMs), true, 'il capotavola passa a Carla');
  assert.equal((await handle(t, c, { t: 'salotto' }, { games: GAMES })).ok, true);
  await consegnaLeghe(t, leghe);
  assert.equal((await righeStorico(lega))[0], 'Un ospite del tavolo ha interrotto una partita: Briscola · Anna, Bruno');
  assert.ok(!JSON.stringify(lega).includes('Carla'), 'il nome dell\'ospite non resta nella lega');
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
