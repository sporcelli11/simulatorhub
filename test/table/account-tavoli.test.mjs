// G26 · account e tavoli (docs/piattaforma/10-account-e-tavoli.md): apertura con il modo e l'account, tavolo da solo,
// proprietario che torna capotavola, stesso account da un altro dispositivo, limiti di frequenza, abbinamento della TV.
// Logica pura (table.js, apertura.js), Durable Object con un ambiente finto (L0), Worker e server di sviluppo con
// WebSocket veri. Le prove con un account vero (sessione e consensi dal database) sono in test/db/tavoli.db-test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createTable, handle, stateFor, presence, TABLE_LIMITS, isCodiceSchermo, nuovoCodiceSchermo, SCHERMO_DURATA_MS } from '../../services/table/src/table.js';
import { leggiModo, decidiTavolo } from '../../services/table/src/apertura.js';
import { Schermo } from '../../services/table/src/schermo.js';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { limitatoreInMemoria, limitatoriDi } from '../../services/api/src/limiti.js';
import worker, { Table } from '../../services/signal/src/worker.js';
import { GAMES } from '../../games/index.js';

const K = (c) => c.repeat(32);
const ciao = (t, att, name, key, online) => handle(t, att, { t: 'ciao', name, key }, { games: GAMES, online });

// ---------- logica pura ----------

test('apertura: il modo dal corpo (vuoto = amici) e la decisione per liberi e account', () => {
  assert.deepEqual(leggiModo(''), { modo: 'amici' }, 'le pagine di prima non mandano niente');
  assert.deepEqual(leggiModo(undefined), { modo: 'amici' });
  assert.deepEqual(leggiModo('{"modo":"computer"}'), { modo: 'computer', campagna: '', primo: false });
  assert.deepEqual(leggiModo('{}'), { modo: 'amici', campagna: '', primo: false });
  assert.deepEqual(leggiModo('{"modo":"amici","campagna":"s=instagram&c=lancio","primo":true}'), { modo: 'amici', campagna: 's=instagram&c=lancio', primo: true }, 'la campagna delle statistiche passa (la pulisce il Worker)');
  assert.deepEqual(leggiModo('{"campagna":42,"primo":"si"}'), { modo: 'amici', campagna: '', primo: false });
  assert.deepEqual(leggiModo('{"modo":"tutti"}'), { status: 400, error: 'modo' });
  assert.deepEqual(leggiModo('[1]'), { status: 400, error: 'json' });
  assert.deepEqual(leggiModo('{'), { status: 400, error: 'json' });
  assert.equal(leggiModo(`{"x":"${'a'.repeat(2000)}"}`).status, 413);
  // liberi: come prima; il proprietario se c'è un account; mai da solo
  assert.deepEqual(decidiTavolo({ apertura: 'liberi', modo: 'amici', utente: null }), { proprietario: null, solo: false });
  assert.deepEqual(decidiTavolo({ apertura: 'liberi', modo: 'computer', utente: null }), { proprietario: null, solo: false });
  assert.deepEqual(decidiTavolo({ apertura: 'liberi', modo: 'amici', utente: 'utenteAnna0001' }), { proprietario: 'utenteAnna0001', solo: false });
  // account: con gli amici serve l'account; da ospite contro il computer, tavolo da solo
  assert.deepEqual(decidiTavolo({ apertura: 'account', modo: 'amici', utente: null }), { status: 401, error: 'serve-account' });
  assert.deepEqual(decidiTavolo({ apertura: 'account', modo: 'computer', utente: null }), { proprietario: null, solo: true });
  assert.deepEqual(decidiTavolo({ apertura: 'account', modo: 'amici', utente: 'utenteAnna0001' }), { proprietario: 'utenteAnna0001', solo: false });
  assert.deepEqual(decidiTavolo({ apertura: 'account', modo: 'computer', utente: 'utenteAnna0001' }), { proprietario: 'utenteAnna0001', solo: false });
});

test('tavolo da solo: il server non fa sedere una seconda persona; computer, TV e lo stesso telefono sì; le viste dicono solo', async () => {
  const t = createTable('ABCDE'); t.solo = true;
  const anna = { role: 'p' }, bruno = { role: 'p' }, tv = { role: 'tv' };
  assert.equal((await ciao(t, anna, 'Anna', K('a'))).ok, true);
  const no = await ciao(t, bruno, 'Bruno', K('b'));
  assert.equal(no.ok, false); assert.equal(no.error, 'tavolo-solo');
  assert.match(no.msg, /da soli/);
  assert.equal(bruno.id, undefined, 'Bruno resta fuori');
  assert.equal((await ciao(t, { role: 'p' }, 'Anna', K('a'))).ok, true, 'lo stesso telefono che si ricollega entra');
  assert.equal((await handle(t, anna, { t: 'gioco', game: 'briscola' }, { games: GAMES })).ok, true);
  assert.equal((await handle(t, anna, { t: 'bot' }, { games: GAMES })).ok, true, 'il computer si siede');
  assert.equal(t.members.length, 2);
  assert.equal(stateFor(t, anna, { games: GAMES }).table.solo, true);
  assert.equal(stateFor(t, tv, { games: GAMES }).table.solo, true, 'anche la TV lo sa');
  assert.equal(stateFor(createTable('FGHJK'), anna, { games: GAMES }).table.solo, undefined, 'un tavolo normale non lo dice');
  // chi esce lascia il posto: il tavolo resta da solo, per un'altra persona
  await handle(t, anna, { t: 'esci' }, { games: GAMES });
  assert.equal((await ciao(t, bruno, 'Bruno', K('b'))).ok, true);
});

test('proprietario: mai nelle viste né nella prova; torna capotavola quando il suo telefono si presenta', async () => {
  let clock = 1_000_000;
  const t = createTable('ABCDE', clock); t.proprietario = 'utenteAnna0001';
  const anna = { role: 'p', utente: 'utenteAnna0001', sessione: 'a1'.repeat(32) }, bruno = { role: 'p' };
  await ciao(t, bruno, 'Bruno', K('b'));
  assert.equal(stateFor(t, bruno, { games: GAMES }).me.capo, true, 'il primo arrivato apre il tavolo');
  await ciao(t, anna, 'Anna', K('a'));
  assert.equal(stateFor(t, anna, { games: GAMES }).me.capo, true, 'la proprietaria arriva e il capotavola è lei');
  // la proprietaria si scollega: dopo 60 s il ruolo passa a Bruno, come sempre
  presence(t, new Set([bruno.id]), clock);
  clock += TABLE_LIMITS.capoAwayMs;
  assert.equal(presence(t, new Set([bruno.id]), clock), true);
  assert.equal(stateFor(t, bruno, { games: GAMES }).me.capo, true);
  // torna (ciao del telefono che si ricollega): il ruolo torna a lei
  await ciao(t, { role: 'p', utente: 'utenteAnna0001', sessione: 'a1'.repeat(32) }, 'Anna', K('a'), new Set([bruno.id]));
  assert.equal(stateFor(t, anna, { games: GAMES }).me.capo, true);
  // una partita intera: il proprietario non esce mai, nemmeno nella prova a fine partita
  await handle(t, anna, { t: 'gioco', game: 'briscola' }, { games: GAMES });
  await handle(t, anna, { t: 'via' }, { games: GAMES, online: new Set() });
  assert.equal(t.phase, 'partita');
  const viste = [];
  for (let guard = 0; t.phase === 'partita' && guard < 200; guard++){
    for (const att of [anna, bruno]){
      const s = stateFor(t, att, { games: GAMES }); viste.push(s);
      if (s.legal.length){ await handle(t, att, { t: 'mossa', action: s.legal[0] }, { games: GAMES }); break; }
    }
  }
  assert.equal(t.phase, 'fine');
  const fine = stateFor(t, { role: 'tv' }, { games: GAMES });
  assert.ok(fine.prova, 'a fine partita c’è la prova del mazzo');
  assert.ok(![...viste, fine].some((v) => JSON.stringify(v).includes('utenteAnna0001')), 'l’id del proprietario non esce mai');
});

test('stesso account da un altro dispositivo: riprende il posto se quello di prima non è collegato; mai gli ospiti', async () => {
  const t = createTable('ABCDE');
  const vecchio = { role: 'p', utente: 'utenteAnna0001', sessione: 'a1'.repeat(32) }, bruno = { role: 'p' };
  await ciao(t, vecchio, 'Anna', K('a'));
  await ciao(t, bruno, 'Bruno', K('b'));
  await handle(t, vecchio, { t: 'gioco', game: 'briscola' }, { games: GAMES });
  await handle(t, vecchio, { t: 'via' }, { games: GAMES, online: new Set() });
  assert.equal(t.phase, 'partita');
  const idAnna = vecchio.id, primaHash = t.members.find((m) => m.id === idAnna).keyHash;
  // il telefono di prima è ancora collegato: il tablet con lo stesso account non lo prende (e la partita è iniziata)
  const tablet = { role: 'p', utente: 'utenteAnna0001', sessione: 'b2'.repeat(32) };
  assert.equal((await ciao(t, tablet, 'Anna', K('t'))).error, 'iniziata', 'chi ospita non dice chi è collegato: niente');
  const occupato = await ciao(t, tablet, 'Anna', K('t'), new Set([idAnna, bruno.id]));
  assert.equal(occupato.error, 'iniziata'); assert.equal(tablet.id, undefined);
  // scollegato: il tablet riprende il posto di Anna, senza codice del posto
  assert.equal((await ciao(t, tablet, 'Anna', K('t'), new Set([bruno.id]))).ok, true);
  assert.equal(tablet.id, idAnna);
  const m = t.members.find((x) => x.id === idAnna);
  assert.notEqual(m.keyHash, primaHash, 'la chiave del posto è quella del tablet');
  assert.equal(m.legaHash, primaHash, 'per la lega la persona resta la stessa');
  assert.equal(t.posti[t.seats.indexOf(idAnna)].sessione, 'b2'.repeat(32), 'la partita conta con la sessione nuova');
  assert.equal(stateFor(t, tablet, { games: GAMES }).view.hand.length, 3, 'vede le sue carte');
  // un ospite (nessun utente messo dal server) non prende mai il posto di nessuno
  const ospite = { role: 'p' };
  assert.equal((await ciao(t, ospite, 'Anna', K('o'), new Set([bruno.id]))).error, 'iniziata');
  assert.equal(ospite.id, undefined);
  // un altro account nemmeno
  const altro = { role: 'p', utente: 'utenteCarla001', sessione: 'c3'.repeat(32) };
  assert.equal((await ciao(t, altro, 'Carla', K('c'), new Set([bruno.id]))).error, 'iniziata');
});

test('collega-tv: solo il capotavola; codice sbagliato o scaduto, TV assente, TV che non risponde, troppi tentativi', async () => {
  const t = createTable('ABCDE');
  const anna = { role: 'p' }, bruno = { role: 'p' };
  await ciao(t, anna, 'Anna', K('a')); await ciao(t, bruno, 'Bruno', K('b'));
  const chiamate = [];
  const schermi = { async collega(codice, tavolo){ chiamate.push([codice, tavolo]); return { ABCD: 'fatto', BCDE: 'nessuna-tv' }[codice] || (codice === 'ZZZZ' ? Promise.reject(new Error('giù')) : 'non-trovato'); } };
  const collega = (att, schermo, s = schermi) => handle(t, att, { t: 'collega-tv', schermo }, { games: GAMES, schermi: s });
  assert.equal((await collega(bruno, 'ABCD')).error, 'capotavola');
  assert.equal((await collega(anna, 'ABCD', null)).error, 'tv-online', 'nel gioco nel browser non c’è');
  const si = await collega(anna, 'abcd');
  assert.deepEqual(si, { ok: true, changed: false, risposta: { t: 'tv-collegata' } }, 'minuscole va bene');
  assert.deepEqual(chiamate, [['ABCD', 'ABCDE']]);
  assert.equal((await collega(anna, 'BCDE')).error, 'tv-assente');
  assert.equal((await collega(anna, 'ZZZZ')).error, 'tv-non-risponde');
  assert.equal(t.sbagliTv ?? 0, 0, 'la TV assente o giù non conta come codice sbagliato');
  const sbagliato = await collega(anna, 'CDEF');
  assert.equal(sbagliato.error, 'tv-codice'); assert.match(sbagliato.msg, /sbagliato o è scaduto/);
  assert.equal((await collega(anna, 'AB1O')).error, 'tv-codice', 'un codice storto non chiama nessuno');
  assert.equal(chiamate.length, 4);
  for (let i = 2; i < TABLE_LIMITS.collegaTentativi; i++) await collega(anna, 'CDEF');
  const basta = await collega(anna, 'ABCD');
  assert.equal(basta.error, 'tv-tentativi'); assert.equal(chiamate.length, 4 + TABLE_LIMITS.collegaTentativi - 2, 'dopo 10 sbagli non si prova più');
  assert.ok(!JSON.stringify(stateFor(t, anna, { games: GAMES })).includes('sbagliTv'));
});

test('codici di abbinamento: 4 lettere senza I e O', () => {
  for (let i = 0; i < 200; i++){ const c = nuovoCodiceSchermo(); assert.ok(isCodiceSchermo(c), c); assert.ok(!/[IO]/.test(c)); }
  assert.equal(isCodiceSchermo('ABCDE'), false); assert.equal(isCodiceSchermo('ABCI'), false); assert.equal(isCodiceSchermo(null), false);
});

// ---------- Durable Object con un ambiente finto ----------

class FakeWS {
  constructor(){ this.sent = []; this.closed = null; this.att = null; }
  send(t){ if (this.closed) throw new Error('chiuso'); this.sent.push(t.startsWith('{') ? JSON.parse(t) : t); }
  close(code, why){ this.closed = { code, why }; }
  serializeAttachment(a){ this.att = structuredClone(a); }
  deserializeAttachment(){ return this.att && structuredClone(this.att); }
  last(pred = () => true){ return this.sent.findLast(pred); }
}
function fakeCtx(){
  const store = new Map(), sockets = [];
  return { sockets, store,
    storage: { get: async (k) => structuredClone(store.get(k)), put: async (k, v) => { store.set(k, structuredClone(v)); }, deleteAll: async () => store.clear(),
      setAlarm: async (t) => { store.set('__alarm', t); }, deleteAlarm: async () => { store.delete('__alarm'); } },
    acceptWebSocket: (ws) => sockets.push(ws), getWebSockets: () => sockets.filter((ws) => !ws.closed) };
}
async function conFinti(fn){
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; this.fake101 = init.status === 101; } };
  try { return await fn(); } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; }
}

test('Durable Object Table: proprietario e «da solo» solo dalle intestazioni del Worker su /crea; mai nelle viste', () => conFinti(async () => {
  const ctx = fakeCtx(), obj = new Table(ctx, {});
  const h = new Headers({ 'x-desco-proprietario': 'utenteAnna0001', 'x-desco-solo': '1' });
  assert.equal((await obj.fetch(new Request('https://x/crea?code=ABCDE', { method: 'POST', headers: h }))).status, 201);
  assert.equal(ctx.store.get('table').proprietario, 'utenteAnna0001');
  assert.equal(ctx.store.get('table').solo, true);
  await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
  await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
  await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=tv' });
  const [a, b, tv] = ctx.sockets;
  await obj.webSocketMessage(a, JSON.stringify({ t: 'ciao', name: 'Anna', key: K('a') }));
  await obj.webSocketMessage(b, JSON.stringify({ t: 'ciao', name: 'Bruno', key: K('b') }));
  assert.deepEqual(b.last((m) => m.t === 'errore'), { t: 'errore', code: 'tavolo-solo', msg: 'A questo tavolo si gioca da soli contro il computer: non si siede nessun altro.' });
  assert.equal(tv.last().table.solo, true);
  assert.equal(tv.last().table.members.length, 1);
  assert.equal(tv.last().table.entrando || 0, 0, 'chi è stato rifiutato non «sta entrando»');
  assert.ok(![...a.sent, ...b.sent, ...tv.sent].some((m) => JSON.stringify(m).includes('utenteAnna0001')));
  // un id storto non vale; senza intestazioni il tavolo è come prima
  const ctx2 = fakeCtx(), obj2 = new Table(ctx2, {});
  await obj2.fetch(new Request('https://x/crea?code=FGHJK', { method: 'POST', headers: new Headers({ 'x-desco-proprietario': 'non va!', 'x-desco-solo': 'si' }) }));
  assert.equal(ctx2.store.get('table').proprietario, undefined);
  assert.equal(ctx2.store.get('table').solo, undefined);
}));

test('Durable Object Schermo: codice, TV in attesa, abbinamento una volta sola, scadenza, al più 2 collegamenti', () => conFinti(async () => {
  const realNow = Date.now; let clock = 10_000_000; Date.now = () => clock;
  try {
    const ctx = fakeCtx(), obj = new Schermo(ctx, {});
    assert.equal((await obj.fetch({ url: 'https://x/api/schermi/ABCD/ws' })).status, 404, 'mai creato');
    const r = await obj.fetch(new Request('https://x/crea?codice=ABCD', { method: 'POST' }));
    assert.equal(r.status, 201); assert.deepEqual(await r.json(), { codice: 'ABCD', scadeTra: 600 });
    assert.equal(ctx.store.get('__alarm'), clock + SCHERMO_DURATA_MS);
    assert.equal((await obj.fetch(new Request('https://x/crea?codice=ABCD', { method: 'POST' }))).status, 409, 'in uso');
    // il tavolo chiama prima che la TV sia collegata
    assert.equal((await obj.fetch(new Request('https://x/collega', { method: 'POST', body: '{"tavolo":"FGHJK"}' }))).status, 409);
    assert.ok((await obj.fetch({ url: 'https://x/api/schermi/ABCD/ws?schermo=a1a1a1a1a1a1a1a1' })).fake101);
    const tv = ctx.sockets[0];
    assert.deepEqual(tv.last(), { t: 'attesa', codice: 'ABCD', scadeTra: SCHERMO_DURATA_MS });
    // la stessa pagina che si ricollega prende il posto; un estraneo in più entra solo fino a 2
    assert.ok((await obj.fetch({ url: 'https://x/api/schermi/ABCD/ws?schermo=a1a1a1a1a1a1a1a1' })).fake101);
    assert.equal(tv.closed.code, 4001);
    assert.ok((await obj.fetch({ url: 'https://x/api/schermi/ABCD/ws' })).fake101);
    const terzo = await obj.fetch({ url: 'https://x/api/schermi/ABCD/ws?schermo=b2b2b2b2b2b2b2b2' });
    assert.equal(terzo.status, 429); assert.deepEqual(await terzo.json(), { error: 'troppe-tv' });
    assert.equal((await obj.fetch(new Request('https://x/collega', { method: 'POST', body: '{"tavolo":"ABCDI"}' }))).status, 400, 'un codice del tavolo storto');
    const ok = await obj.fetch(new Request('https://x/collega', { method: 'POST', body: '{"tavolo":"FGHJK"}' }));
    assert.equal(ok.status, 200);
    const [, nuova, altra] = ctx.sockets;
    for (const ws of [nuova, altra]){ assert.deepEqual(ws.last(), { t: 'vai', tavolo: 'FGHJK' }); assert.equal(ws.closed.why, 'abbinato'); }
    assert.equal(ctx.store.size, 0, 'un codice vale una volta: niente resta');
    assert.equal((await obj.fetch(new Request('https://x/collega', { method: 'POST', body: '{"tavolo":"FGHJK"}' }))).status, 404);
    // scadenza: la TV in attesa riceve «scaduto» e il codice non vale più
    await obj.fetch(new Request('https://x/crea?codice=ABCD', { method: 'POST' }));
    await obj.fetch({ url: 'https://x/api/schermi/ABCD/ws' });
    const attesa = ctx.sockets.at(-1);
    clock += SCHERMO_DURATA_MS - 1000;
    await obj.alarm();
    assert.equal(attesa.closed, null, 'prima della scadenza niente');
    clock += 1000;
    assert.equal((await obj.fetch(new Request('https://x/collega', { method: 'POST', body: '{"tavolo":"FGHJK"}' }))).status, 404, 'scaduto anche prima della sveglia');
    await obj.alarm();
    assert.deepEqual(attesa.last(), { t: 'scaduto' }); assert.equal(attesa.closed.why, 'scaduto');
    assert.equal(ctx.store.size, 0);
  } finally { Date.now = realNow; }
}));

test('Durable Object Table + Schermo: il capotavola collega la TV, la TV riceve il codice del tavolo, il telefono la conferma', () => conFinti(async () => {
  const sctx = fakeCtx(), schermo = new Schermo(sctx, {}), altri = new Map();
  // un oggetto per codice, come online: WXYZ è quello della TV, gli altri sono vuoti
  const SCHERMI = { idFromName: (n) => n, get: (id) => ({ fetch: (req) => (id === 'WXYZ' ? schermo : altri.get(id) || altri.set(id, new Schermo(fakeCtx(), {})).get(id)).fetch(req) }) };
  const ctx = fakeCtx(), obj = new Table(ctx, { SCHERMI });
  await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
  await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
  await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p' });
  const [anna, bruno] = ctx.sockets;
  await obj.webSocketMessage(anna, JSON.stringify({ t: 'ciao', name: 'Anna', key: K('a') }));
  await obj.webSocketMessage(bruno, JSON.stringify({ t: 'ciao', name: 'Bruno', key: K('b') }));
  await schermo.fetch(new Request('https://x/crea?codice=WXYZ', { method: 'POST' }));
  await schermo.fetch({ url: 'https://x/api/schermi/WXYZ/ws' });
  const tv = sctx.sockets[0];
  await obj.webSocketMessage(bruno, JSON.stringify({ t: 'collega-tv', schermo: 'WXYZ' }));
  assert.equal(bruno.last().code, 'capotavola');
  assert.equal(tv.last().t, 'attesa', 'chi non è capotavola non abbina');
  await obj.webSocketMessage(anna, JSON.stringify({ t: 'collega-tv', schermo: 'WXYV' }));
  assert.equal(anna.last().code, 'tv-codice');
  await obj.webSocketMessage(anna, JSON.stringify({ t: 'collega-tv', schermo: 'WXYZ' }));
  assert.deepEqual(anna.last(), { t: 'tv-collegata' });
  assert.deepEqual(tv.last(), { t: 'vai', tavolo: 'ABCDE' });
  assert.equal(ctx.store.get('table').sbagliTv, 1, 'il codice sbagliato resta contato anche dopo l’ibernazione');
}));

// ---------- Worker ----------

function ambienteWorker(extra = {}){
  const create = [];
  const TABLES = { idFromName: (n) => n, get: (id) => ({ fetch: async (req) => { create.push({ id, path: new URL(req.url).pathname, headers: Object.fromEntries(req.headers) }); return new Response(JSON.stringify({ code: id }), { status: 201 }); } }) };
  return { env: { TABLES, ASSETS: { fetch: async () => new Response('pagina') }, ...extra }, create };
}
const post = (env, body, headers = {}) => worker.fetch(new Request('https://sito.example/api/tavoli', { method: 'POST', body, headers: { Origin: 'https://sito.example', ...headers } }), env);

test('Worker POST /api/tavoli: oggi (liberi) come prima, anche con il corpo; il browser non può dire proprietario né solo', async () => {
  const { env, create } = ambienteWorker();
  assert.equal((await post(env)).status, 201, 'senza corpo, come le pagine di prima');
  assert.equal((await post(env, JSON.stringify({ modo: 'computer' }), { 'content-type': 'application/json' })).status, 201);
  assert.equal((await post(env, '', { 'x-desco-proprietario': 'utenteFalso001', 'x-desco-solo': '1', 'x-desco-utente': 'utenteFalso001' })).status, 201);
  assert.deepEqual(create.map((c) => [c.path, c.headers]), [['/crea', { 'x-desco-amici': '1' }], ['/crea', { 'x-desco-amici': '0' }], ['/crea', { 'x-desco-amici': '1' }]], 'nessuna intestazione del browser arriva al tavolo');
  const storto = await post(env, JSON.stringify({ modo: 'tutti' }));
  assert.equal(storto.status, 400); assert.deepEqual(await storto.json(), { error: 'modo' });
  assert.equal((await post(env, '{')).status, 400);
  assert.equal(create.length, 3);
});

test('Worker POST /api/tavoli con TAVOLI_APERTURA=account: con gli amici 401 serve-account; contro il computer un tavolo da solo', async () => {
  const { env, create } = ambienteWorker({ ACCOUNTS: 'accesi', APP_ENV: 'produzione' });   // configurazione incompleta: nessuna sessione si legge
  const r = await post(env, JSON.stringify({ modo: 'amici' }));
  assert.equal(r.status, 401); assert.deepEqual(await r.json(), { error: 'serve-account' });
  assert.equal((await post(env)).status, 401, 'il corpo vuoto vale amici');
  const conCookie = await post(env, '', { cookie: '__Secure-tavolata.session_token=finto' });
  assert.equal(conCookie.status, 401, 'un cookie che il server non riconosce non apre niente');
  assert.equal(create.length, 0);
  assert.equal((await post(env, JSON.stringify({ modo: 'computer' }))).status, 201);
  assert.deepEqual(create[0].headers, { 'x-desco-amici': '0', 'x-desco-solo': '1' });
  // forzato a liberi: come oggi
  const { env: liberi, create: c2 } = ambienteWorker({ ACCOUNTS: 'accesi', TAVOLI_APERTURA: 'liberi' });
  assert.equal((await post(liberi)).status, 201); assert.deepEqual(c2[0].headers, { 'x-desco-amici': '1' });
  // «account» con gli account spenti è un errore di configurazione: fallisce chiuso
  const { env: storto, create: c3 } = ambienteWorker({ TAVOLI_APERTURA: 'account' });
  assert.equal((await post(storto)).status, 401); assert.equal(c3.length, 0);
});

test('Worker: limiti per indirizzo su POST /api/tavoli (sensibile), GET /api/tavoli/CODICE e WebSocket (api), con i binding se ci sono', async () => {
  const { env } = ambienteWorker();
  const ip = (n) => ({ 'cf-connecting-ip': `203.0.113.${n}` });
  for (let i = 0; i < 10; i++) assert.equal((await post(env, '', ip(1))).status, 201);
  const troppi = await post(env, '', ip(1));
  assert.equal(troppi.status, 429); assert.deepEqual(await troppi.json(), { error: 'troppe-richieste' });
  assert.equal(troppi.headers.get('retry-after'), '60');
  assert.equal((await post(env, '', ip(2))).status, 201, 'un altro indirizzo no');
  const get = (n) => worker.fetch(new Request('https://sito.example/api/tavoli/ABCDE', { headers: ip(n) }), env);
  for (let i = 0; i < 120; i++) await get(3);
  assert.equal((await get(3)).status, 429);
  const ws = (n) => worker.fetch(new Request('https://sito.example/api/tavoli/ABCDE/ws?role=p', { headers: { Upgrade: 'websocket', Origin: 'https://sito.example', ...ip(n) } }), env);
  assert.equal((await ws(3)).status, 429, 'GET e WebSocket contano insieme');
  assert.notEqual((await ws(4)).status, 429);
  // con i binding Rate Limiting: le chiavi sono dei tavoli, non quelle degli accessi
  const chiavi = [];
  const rl = (nome) => ({ limit: async ({ key }) => { chiavi.push(`${nome} ${key}`); return { success: !key.endsWith('.9') }; } });
  const { env: conBinding } = ambienteWorker({ RL_SENSIBILE: rl('sensibile'), RL_API: rl('api') });
  assert.equal((await post(conBinding, '', ip(5))).status, 201);
  assert.equal((await post(conBinding, '', ip(9))).status, 429);
  await worker.fetch(new Request('https://sito.example/api/tavoli/ABCDE', { headers: ip(5) }), conBinding);
  assert.deepEqual(chiavi, ['sensibile tavoli:203.0.113.5', 'sensibile tavoli:203.0.113.9', 'api tavoli:203.0.113.5']);
  assert.notEqual(limitatoriDi(env), limitatoriDi(conBinding), 'memoria propria per ogni ambiente');
});

test('Worker /api/schermi: codice nuovo (sensibile), WebSocket della TV (api); /collega non si raggiunge da fuori', async () => {
  const visti = [];
  const SCHERMI = { idFromName: (n) => n, get: (id) => ({ fetch: async (req) => { visti.push([id, new URL(req.url).pathname]); return new Response(JSON.stringify({ codice: id, scadeTra: 600 }), { status: visti.length < 2 ? 409 : 201 }); } }) };
  const env = { SCHERMI, ASSETS: { fetch: async () => new Response('pagina') } };
  const crea = (o = 'https://sito.example', h = {}) => worker.fetch(new Request('https://sito.example/api/schermi', { method: 'POST', headers: { Origin: o, ...h } }), env);
  assert.equal((await crea('https://altro.example')).status, 403);
  const r = await crea();
  assert.equal(r.status, 201); assert.equal(visti.length, 2, 'codice occupato: ne prova un altro');
  assert.ok(visti.every(([id, p]) => isCodiceSchermo(id) && p === '/crea'));
  const ws = (path, h = {}) => worker.fetch(new Request(`https://sito.example${path}`, { headers: { Upgrade: 'websocket', Origin: 'https://sito.example', ...h } }), env);
  await ws('/api/schermi/WXYZ/ws');
  assert.deepEqual(visti.at(-1), ['WXYZ', '/api/schermi/WXYZ/ws']);
  assert.equal((await ws('/api/schermi/WXYI/ws')).status, 400);
  assert.equal((await worker.fetch(new Request('https://sito.example/api/schermi/WXYZ/ws', { headers: { Origin: 'https://sito.example' } }), env)).status, 426);
  const n = visti.length;
  await worker.fetch(new Request('https://sito.example/api/schermi/WXYZ/collega', { method: 'POST', headers: { Origin: 'https://sito.example' }, body: '{"tavolo":"ABCDE"}' }), { ...env, APP_ENV: 'produzione' });
  assert.equal(visti.length, n, '/collega non arriva all’oggetto dal browser');
  for (let i = 0; i < 10; i++) await crea('https://sito.example', { 'cf-connecting-ip': '198.51.100.1' });
  assert.equal((await crea('https://sito.example', { 'cf-connecting-ip': '198.51.100.1' })).status, 429);
  assert.equal((await worker.fetch(new Request('https://sito.example/api/schermi', { method: 'POST', headers: { Origin: 'https://sito.example' } }), { ASSETS: env.ASSETS })).status, 503, 'senza il binding');
});

// ---------- server di sviluppo, WebSocket veri ----------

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
const rifiuto = (url, origin) => new Promise((ok) => { const w = new WebSocket(url, { origin }); w.on('unexpected-response', (_q, res) => ok(res.statusCode)); w.on('open', () => { w.terminate(); ok(101); }); w.on('error', () => ok('errore')); });

test('server di sviluppo: la TV chiede un codice, il capotavola lo scrive, la TV va al tavolo; codice usato, sbagliato, di chi non è capotavola', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const ws = srv.url.replace('http', 'ws');
    assert.equal((await fetch(`${srv.url}/api/schermi`, { method: 'POST' })).status, 403, 'solo dalle pagine del sito');
    const r = await fetch(`${srv.url}/api/schermi`, { method: 'POST', headers: { Origin: srv.url } });
    assert.equal(r.status, 201);
    const { codice, scadeTra } = await r.json();
    assert.ok(isCodiceSchermo(codice)); assert.equal(scadeTra, 600);
    const tv = client(`${ws}/api/schermi/${codice}/ws?schermo=a1a1a1a1a1a1a1a1`, srv.url); await tv.open();
    assert.equal((await tv.until((m) => m.t === 'attesa')).codice, codice);
    assert.equal(await rifiuto(`${ws}/api/schermi/ZZZZ/ws`, srv.url), 404, 'un codice che non c’è');
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const a = client(`${ws}/api/tavoli/${code}/ws?role=p`, srv.url); await a.open();
    const b = client(`${ws}/api/tavoli/${code}/ws?role=p`, srv.url); await b.open();
    a.send({ t: 'ciao', name: 'Anna', key: K('a') }); await a.until((m) => m.me?.name === 'Anna');
    b.send({ t: 'ciao', name: 'Bruno', key: K('b') }); await b.until((m) => m.me?.name === 'Bruno');
    b.send({ t: 'collega-tv', schermo: codice });
    assert.equal((await b.until((m) => m.t === 'errore')).code, 'capotavola');
    a.send({ t: 'collega-tv', schermo: codice === 'ZZZZ' ? 'YYYY' : 'ZZZZ' });
    assert.equal((await a.until((m) => m.t === 'errore')).code, 'tv-codice');
    const chiusa = new Promise((ok) => tv.ws.on('close', ok));
    a.send({ t: 'collega-tv', schermo: codice.toLowerCase() });
    assert.deepEqual(await a.until((m) => m.t === 'tv-collegata'), { t: 'tv-collegata' });
    assert.deepEqual(await tv.until((m) => m.t === 'vai'), { t: 'vai', tavolo: code });
    await chiusa;
    assert.equal(srv.schermi.size, 0, 'il codice vale una volta');
    const n = a.got.length;
    a.send({ t: 'collega-tv', schermo: codice });
    assert.equal((await a.until((m, i) => m.t === 'errore' && a.got.indexOf(m) >= n)).code, 'tv-codice');
    // la TV va al tavolo come ogni TV: il telefono lo vede in table.tv
    const tvTavolo = client(`${ws}/api/tavoli/${code}/ws?role=tv`, srv.url); await tvTavolo.open();
    assert.equal((await a.until((m) => m.table?.tv === 1)).table.tv, 1);
    // un codice con la TV che ha chiuso la pagina: «La TV non è più collegata»
    const { codice: c2 } = await (await fetch(`${srv.url}/api/schermi`, { method: 'POST', headers: { Origin: srv.url } })).json();
    a.send({ t: 'collega-tv', schermo: c2 });
    assert.equal((await a.until((m) => m.code === 'tv-assente')).code, 'tv-assente');
    for (const c of [a, b, tvTavolo]) c.ws.terminate();
  } finally { await srv.close(); }
});

test('server di sviluppo: un codice di abbinamento scaduto non apre più niente', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const { codice } = await (await fetch(`${srv.url}/api/schermi`, { method: 'POST', headers: { Origin: srv.url } })).json();
    const tv = client(`${srv.url.replace('http', 'ws')}/api/schermi/${codice}/ws`, srv.url); await tv.open();
    await tv.until((m) => m.t === 'attesa');
    const s = srv.schermi.get(codice);
    clearTimeout(s.timer); s.scade = Date.now() - 1;            // come se fossero passati 10 minuti
    assert.equal(await rifiuto(`${srv.url.replace('http', 'ws')}/api/schermi/${codice}/ws`, srv.url), 404, 'scaduto: non si aspetta più');
    // il messaggio «scaduto» alla TV lo prova il Durable Object (qui la sveglia è un setTimeout di 10 minuti)
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const a = client(`${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`, srv.url); await a.open();
    a.send({ t: 'ciao', name: 'Anna', key: K('a') }); await a.until((m) => m.me);
    a.send({ t: 'collega-tv', schermo: codice });
    assert.equal((await a.until((m) => m.t === 'errore')).code, 'tv-codice', 'il telefono legge «sbagliato o scaduto»');
    tv.ws.terminate(); a.ws.terminate();
  } finally { await srv.close(); }
});

test('server di sviluppo con TAVOLI_APERTURA=account: con gli amici serve l’account; contro il computer un tavolo da solo', async () => {
  const srv = await startDevServer({ port: 0, apiEnv: { ACCOUNTS: 'accesi' } });   // nessun database: nessuna sessione
  try {
    const no = await fetch(`${srv.url}/api/tavoli`, { method: 'POST' });
    assert.equal(no.status, 401); assert.deepEqual(await no.json(), { error: 'serve-account' });
    assert.equal(srv.tables.size, 0);
    const r = await fetch(`${srv.url}/api/tavoli`, { method: 'POST', body: JSON.stringify({ modo: 'computer' }), headers: { 'content-type': 'application/json' } });
    assert.equal(r.status, 201);
    const { code } = await r.json();
    assert.equal(srv.tables.get(code).table.solo, true);
    const wsUrl = `${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws`;
    const a = client(`${wsUrl}?role=p`, srv.url); await a.open();
    const b = client(`${wsUrl}?role=p`, srv.url); await b.open();
    const tv = client(`${wsUrl}?role=tv`, srv.url); await tv.open();
    a.send({ t: 'ciao', name: 'Anna', key: K('a') });
    assert.equal((await a.until((m) => m.me?.name === 'Anna')).table.solo, true);
    b.send({ t: 'ciao', name: 'Bruno', key: K('b') });
    const e = await b.until((m) => m.t === 'errore');
    assert.equal(e.code, 'tavolo-solo');
    a.send({ t: 'gioco', game: 'scopa' }); a.send({ t: 'bot' });
    const vista = await tv.until((m) => m.table?.members.length === 2);
    assert.equal(vista.table.solo, true, 'il computer si siede, la TV guarda');
    assert.equal(vista.table.entrando || 0, 0, 'chi è stato rifiutato non «sta entrando»');
    assert.equal((await fetch(`${srv.url}/api/tavoli`, { method: 'POST', body: '{"modo":"boh"}' })).status, 400);
    for (const c of [a, b, tv]) c.ws.terminate();
  } finally { await srv.close(); }
});

test('server di sviluppo: i limiti per indirizzo come online (429 troppe-richieste), solo se accesi', async () => {
  const lim = { sensibile: limitatoreInMemoria({ limite: 2, periodoMs: 60_000 }), api: limitatoreInMemoria({ limite: 3, periodoMs: 60_000 }) };
  const srv = await startDevServer({ port: 0, limiti: lim });
  try {
    const crea = () => fetch(`${srv.url}/api/tavoli`, { method: 'POST' });
    assert.equal((await crea()).status, 201);
    const { code } = await (await crea()).json();
    const r = await crea();
    assert.equal(r.status, 429); assert.deepEqual(await r.json(), { error: 'troppe-richieste' }); assert.equal(r.headers.get('retry-after'), '60');
    assert.equal((await fetch(`${srv.url}/api/tavoli/${code}`)).status, 200);
    assert.equal((await fetch(`${srv.url}/api/tavoli/${code}`)).status, 200);
    const ws = client(`${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`, srv.url); await ws.open();
    assert.equal((await fetch(`${srv.url}/api/tavoli/${code}`)).status, 429);
    assert.equal(await rifiuto(`${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`, srv.url), 429);
    ws.ws.terminate();
  } finally { await srv.close(); }
  const libero = await startDevServer({ port: 0 });
  try { for (let i = 0; i < 15; i++) assert.equal((await fetch(`${libero.url}/api/tavoli`, { method: 'POST' })).status, 201, 'di base spenti: le prove nel browser aprono tanti tavoli'); }
  finally { await libero.close(); }
});
