// L'elenco dei tavoli aperti a tutti e i suoi conti (services/sala/src/sala.js, durable.js; docs/gaming-hub/stanze-pubbliche.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { creaSala, ricevi, aperti, giornoVuoto, momento } from '../../services/sala/src/sala.js';
import { Sala, ELENCHI_MAX } from '../../services/sala/src/durable.js';
import { INTERNO } from '../../services/sala/src/avviso.js';
import worker from '../../services/signal/src/worker.js';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const T0 = Date.parse('2026-12-31T18:00:00Z'), G = momento(T0).giorno;
const zero = { ora: true, liberi: 1, entrati: 0, subentri: 0, tolti: 0, segnalati: 0, lingua: 'it' };
const r = (x = {}, a = {}) => ({ codice: 'ABCDE', nato: T0, gioco: 'briscola', fase: 'salotto', persone: 1, telefoni: 1, computer: 1, tv: 0, giocate: 0, inizio: 0, mosse: 0, amici: true, ospitiAccount: 0, nonSeduti: 0, aperto: { ...zero, ...a }, ...x });

test('nell’elenco ci sono solo i tavoli aperti a tutti con qualcuno collegato e un posto libero, senza nomi', () => {
  const s = creaSala(T0 - 1);
  ricevi(s, r(), T0); ricevi(s, r({ codice: 'PRIVA', aperto: undefined }), T0); ricevi(s, r({ codice: 'PIENO' }, { liberi: 0 }), T0);
  ricevi(s, r({ codice: 'VUOTO', telefoni: 0 }), T0); ricevi(s, r({ codice: 'CHIUS' }, { ora: false }), T0);
  ricevi(s, r({ codice: 'GIOCA', fase: 'partita', inizio: T0, gioco: 'scopa' }, { lingua: 'en' }), T0 + 5);
  assert.deepEqual(aperti(s), [{ codice: 'ABCDE', gioco: 'briscola', persone: 1, computer: 1, liberi: 1, gioca: false, lingua: 'it' }, { codice: 'GIOCA', gioco: 'scopa', persone: 1, computer: 1, liberi: 1, gioca: true, lingua: 'en' }]);
});

test('le prove si vedono solo tra prove', () => {
  const s = creaSala(T0 - 1);
  ricevi(s, r({ prova: true }), T0); ricevi(s, r({ codice: 'VEROO' }), T0);
  assert.deepEqual(aperti(s).map((t) => t.codice), ['VEROO']); assert.deepEqual(aperti(s, { prova: true }).map((t) => t.codice), ['ABCDE']);
  assert.equal(s.giorni[G].pubblici.tavoli, 1);
});

test('il conto del giorno: quanti tavoli si aprono a tutti e quanti trovano qualcuno; non sono inviti', () => {
  const s = creaSala(T0 - 1);
  ricevi(s, r({ aperto: undefined }), T0); assert.equal(s.giorni[G].inviti.tavoli, 1);
  ricevi(s, r(), T0 + 1); assert.equal(s.giorni[G].inviti.tavoli, 0);
  ricevi(s, r({ persone: 2, telefoni: 2 }, { entrati: 1, subentri: 1 }), T0 + 2); ricevi(s, r({ persone: 2, telefoni: 2 }, { entrati: 2, subentri: 1, segnalati: 1, tolti: 1 }), T0 + 3);
  ricevi(s, r({}, { ora: false, entrati: 2, subentri: 1, segnalati: 1, tolti: 1 }), T0 + 4);
  ricevi(s, r({ codice: 'SOLOO' }), T0 + 5); ricevi(s, { ...r({ codice: 'SOLOO' }), fine: 'scaduto' }, T0 + 6);
  assert.deepEqual(s.giorni[G].pubblici, { tavoli: 2, conOspiti: 1, entrati: 2, subentri: 1, tolti: 1, segnalati: 1 });
  assert.deepEqual(s.giorni[G].inviti, giornoVuoto(G).inviti, 'chi aspetta tutti non aspetta un invito');
});

test('un giorno scritto prima di questo conto si completa da solo', () => {
  const s = creaSala(T0 - 1); s.giorni[G] = giornoVuoto(G); delete s.giorni[G].pubblici;
  ricevi(s, r(), T0); assert.equal(s.giorni[G].pubblici.tavoli, 1);
});

test('la Sala manda l’elenco solo quando cambia, a chi lo guarda, e per mandarlo non scrive', async () => {
  const dati = new Map(), presi = []; let scritte = 0;
  const finto = (att) => ({ att, arrivati: [], send(x){ this.arrivati.push(JSON.parse(x)); }, close(){}, serializeAttachment(a){ this.att = a; }, deserializeAttachment(){ return this.att; } });
  const sito = finto({}), elenco = finto({ elenco: true }), prova = finto({ elenco: true, prova: true }); presi.push(sito, elenco, prova);
  const sala = new Sala({ waitUntil(){}, getWebSockets: () => presi, acceptWebSocket(){}, storage: { async get(k){ return structuredClone(dati.get(k)); }, async put(k, v){ scritte++; dati.set(k, structuredClone(v)); }, async delete(k){ dati.delete(k); }, async list({ prefix }){ return new Map([...dati].filter(([k]) => k.startsWith(prefix))); } } }, {});
  const manda = (x) => sala.fetch(new Request(`${INTERNO}/tavolo`, { method: 'POST', body: JSON.stringify(x) }));
  const nato = Date.now() + 1;
  await manda(r({ nato })); assert.equal(elenco.arrivati.at(-1).tavoli.length, 1); assert.equal(prova.arrivati.at(-1).tavoli.length, 0); assert.equal(sito.arrivati.length, 0);
  const n = elenco.arrivati.length, w = scritte;
  sala.mandaElenchi(); assert.equal(elenco.arrivati.length, n); assert.equal(scritte, w);
  await manda(r({ nato, tv: 1 })); assert.equal(elenco.arrivati.length, n, 'la TV non cambia l’elenco');
  await manda(r({ nato }, { liberi: 0 })); assert.deepEqual(elenco.arrivati.at(-1), { t: 'aperti', tavoli: [] });
  assert.equal(sala.pagine(), 1, 'chi guarda l’elenco non si conta tra le persone sul sito');
  for (let i = 0; i < ELENCHI_MAX; i++) presi.push(finto({ elenco: true }));
  assert.equal((await sala.fetch(new Request('https://desco.games/api/aperti'))).status, 429);
});

test('il Worker manda l’elenco solo alle pagine di Desco', async () => {
  const visti = [], env = { SALA: { idFromName: (x) => x, get: () => ({ fetch: async (q) => { visti.push(new URL(q.url).search); return new Response('ok'); } }) }, ASSETS: { fetch: async () => new Response('') } };
  const chiedi = (h) => worker.fetch(new Request('https://desco.games/api/aperti', { headers: h }), env, { waitUntil(){} });
  assert.equal((await chiedi({ Origin: 'https://desco.games' })).status, 426);
  assert.equal((await chiedi({ Upgrade: 'websocket', Origin: 'https://altro.example' })).status, 403);
  assert.equal((await chiedi({ Upgrade: 'websocket', Origin: 'https://desco.games' })).status, 200);
  await chiedi({ Upgrade: 'websocket', Origin: 'https://desco.games', 'user-agent': 'HeadlessChrome' });
  assert.deepEqual(visti, ['', '?prova=1']);
});

test('dall’inizio alla fine nel server di sviluppo: aprire, vedere, entrare, togliere', async (t) => {
  const srv = await startDevServer({ port: 0, log: () => {}, apiEnv: { ACCOUNTS: 'spenti', TAVOLI_APERTURA: 'liberi' } });
  t.after(() => srv.close());
  const apri = (p) => new Promise((ok, no) => { const w = new WebSocket(`${srv.url.replace('http', 'ws')}${p}`, { headers: { origin: srv.url } }); w.msg = []; w.chiuso = new Promise((f) => w.on('close', f)); w.on('message', (d) => w.msg.push(JSON.parse(d))); w.on('open', () => ok(w)); w.on('error', no); });
  const fino = async (f, che) => { for (let i = 0; i < 200; i++){ const x = f(); if (x) return x; await new Promise((o) => setTimeout(o, 15)); } assert.fail(che); };
  const elenco = await apri('/api/aperti'), ultimo = () => elenco.msg.at(-1)?.tavoli;
  await fino(() => ultimo()?.length === 0, 'elenco vuoto all’inizio');
  const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST', headers: { origin: srv.url }, body: JSON.stringify({ modo: 'amici' }) })).json();
  const capo = await apri(`/api/tavoli/${code}/ws?role=p`), di = (w, m) => w.send(JSON.stringify(m)), stato = (w) => w.msg.filter((m) => m.t === 'stato').at(-1);
  di(capo, { t: 'ciao', name: 'Pina', key: 'a'.repeat(32) }); di(capo, { t: 'gioco', game: 'briscola' }); di(capo, { t: 'bot' });
  await fino(() => stato(capo)?.table.members.length === 2, 'tavolo pronto');
  assert.equal(elenco.msg.length, 1, 'un tavolo privato non fa sapere niente');
  di(capo, { t: 'aperto', si: true }); await fino(() => ultimo()?.[0]?.codice === code, 'il tavolo appare');
  di(capo, { t: 'via' }); await fino(() => stato(capo)?.table.phase === 'partita', 'parte'); await fino(() => ultimo()?.[0]?.gioca, 'in partita si vede ancora');
  const b = await apri(`/api/tavoli/${code}/ws?role=p`); di(b, { t: 'ciao', name: 'Bruno', key: 'b'.repeat(32) });
  await fino(() => stato(b)?.me?.seat != null, 'si siede'); await fino(() => ultimo()?.length === 0, 'non ci sono altri posti');
  di(capo, { t: 'togli', id: stato(b).me.id });
  assert.equal(await b.chiuso, 4003); assert.equal(b.msg.at(-1).code, 'fuori');
  await fino(() => ultimo()?.[0]?.liberi === 1, 'il posto torna libero');
  for (const w of [elenco, capo]) w.close();
});
