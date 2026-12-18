// Risultati delle partite su Postgres vero (npm run test:db): la sessione riconosciuta all'apertura del WebSocket del
// tavolo, la partita rigiocata e scritta dal tavolo in una transazione (partita, posti, statistiche), due volte = una,
// due partite con lo stesso seme = due, ospiti e computer senza utente, solo account confermati con la sessione
// dell'apertura ancora aperta, partite manomesse scartate, il giro completo nel Durable Object e nel server di
// sviluppo. Il client non manda mai risultati: non esiste una rotta per farlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sql } from 'kysely';
import { databaseDiProva } from './aiuto.mjs';
import { servizioEsterni, envProva, apiDiProva, Browser, ultimoCodice, consensi, GETTONE_PROVA, entraCon } from './aiuto-api.mjs';
import { sincronizzaGiochi } from '../../services/db/src/giochi.js';
import { scriviPartita, ErrorePartita } from '../../services/api/src/partite.js';
import { VERSIONI_TESTI } from '../../services/api/src/consensi.js';
import { scriviCoda } from '../../services/api/src/partite-tavolo.js';
import { richiestaPerIlTavolo, utenteDelTavolo, improntaSessione } from '../../services/api/src/sessione-tavolo.js';
import { createTable, handle, stateFor, tick, newMatchId } from '../../services/table/src/table.js';
import { Table, INTESTAZIONE_UTENTE, INTESTAZIONE_SESSIONE } from '../../services/table/src/durable.js';
import { GAMES as games } from '../../games/index.js';
import { ROTTE } from '../../services/api/src/index.js';

// il fetch vero, preso prima che le prove lo sostituiscano con quello finto (serve per il server di sviluppo)
const fetchVero = globalThis.fetch;
let t, esterni, prova, env;
const utenti = {};
test.before(async () => {
  t = await databaseDiProva();
  await sincronizzaGiochi(t.dbProprietario);
  esterni = servizioEsterni();
  prova = apiDiProva(esterni);
  env = envProva(t.urlApp);
});
test.after(async () => { prova?.ripristina(); await t?.chiudi(); });

const righe = async (q) => (await q.execute(t.dbApp)).rows;
const nuovo = () => { prova.avanti(); return new Browser(prova.api, env); };
const cookieDi = (b) => [...b.cookie].map(([k, v]) => `${k}=${v}`).join('; ');

async function registra(email, username, { conferma = true } = {}){
  const b = nuovo();
  assert.equal((await b.json('/api/auth/sign-up/email', { metodo: 'POST', corpo: { email, password: 'una frase lunga e mia', username, consensi, turnstile: GETTONE_PROVA } })).status, 200);
  if (conferma) assert.equal((await b.json('/api/auth/email-otp/verify-email', { metodo: 'POST', corpo: { email, otp: ultimoCodice(email) } })).status, 200);
  const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = ${email}`);
  return { id, b };
}

/** Impronta dell'ultima sessione aperta di un utente (quella che il Worker mette nell'intestazione). */
const sessioneDi = async (userId) => improntaSessione((await righe(sql`SELECT id FROM sessions WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 1`))[0].id);

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
/** Una partita intera al tavolo (logica pura), con gli utenti dati (e le loro sessioni); restituisce la partita in coda. */
async function partita(gioco, posti, { bot } = {}){
  const table = createTable('ABCDE', 1000);
  const atts = [];
  for (const [i, utente] of posti.entries()){
    const att = { role: 'p', ...(utente ? { utente, sessione: await sessioneDi(utente) } : {}) };
    assert.ok((await handle(table, att, { t: 'ciao', name: `G${i}`, key: key(i) }, { games, now: 1000 })).ok);
    atts.push(att);
  }
  await handle(table, atts[0], { t: 'gioco', game: gioco }, { games, now: 1000 });
  if (bot) await handle(table, atts[0], { t: 'bot', level: bot }, { games, now: 1000 });
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000 });
  let guard = 0;
  while (table.phase === 'partita'){
    for (const att of atts){
      const s = stateFor(table, att, { games });
      if (s.legal.length) assert.ok((await handle(table, att, { t: 'mossa', action: s.legal[0] }, { games, now: 3000 })).ok);
    }
    if (table.botAt != null) tick(table, { games, now: table.botAt });
    assert.ok(++guard < 500);
  }
  return { p: table.daScrivere?.[0] ?? null, table };
}

test('non esiste una rotta per mandare risultati: le partite le scrive solo il tavolo', () => {
  assert.deepEqual(ROTTE.filter((r) => /partit|risultat|match|statistic/i.test(r.percorso)), []);
});

test('apertura del WebSocket: l\'utente lo dice la sessione, mai il client; solo account confermati', async () => {
  utenti.anna = await registra('anna@esempio.it', 'anna');
  utenti.bea = await registra('bea@esempio.it', 'bea');
  const ws = (h) => new Request('http://localhost:8787/api/tavoli/ABCDE/ws?role=p', { headers: { origin: 'http://localhost:8787', upgrade: 'websocket', ...h } });
  // con il cookie di Anna e un'intestazione falsa: arriva l'id vero
  const falso = { [INTESTAZIONE_UTENTE]: utenti.bea.id, [INTESTAZIONE_SESSIONE]: await sessioneDi(utenti.bea.id) };
  const r = await richiestaPerIlTavolo(ws({ cookie: cookieDi(utenti.anna.b), ...falso }), env, { runtime: 'node' });
  assert.equal(r.headers.get(INTESTAZIONE_UTENTE), utenti.anna.id);
  // l'impronta dell'id della sessione di Anna (mai il token)
  const [sa] = await righe(sql`SELECT id, token, encode(sha256(convert_to(id, 'UTF8')), 'hex') AS impronta FROM sessions WHERE user_id = ${utenti.anna.id}`);
  assert.equal(r.headers.get(INTESTAZIONE_SESSIONE), sa.impronta);
  assert.equal(r.headers.get(INTESTAZIONE_SESSIONE), await improntaSessione(sa.id));
  assert.ok(![r.headers.get(INTESTAZIONE_UTENTE), r.headers.get(INTESTAZIONE_SESSIONE)].some((v) => v.includes(sa.token) || v.includes(sa.id)), 'né token né id della sessione');
  assert.equal(r.headers.get('upgrade'), 'websocket');
  // senza cookie, con un cookie falso, con gli account spenti: ospite (le intestazioni del client spariscono)
  const senza = await richiestaPerIlTavolo(ws(falso), env, { runtime: 'node' });
  assert.deepEqual([senza.headers.get(INTESTAZIONE_UTENTE), senza.headers.get(INTESTAZIONE_SESSIONE)], [null, null]);
  assert.equal(await utenteDelTavolo(ws({ cookie: 'tavolata.session_token=falso.falso' }), env, { runtime: 'node' }), null);
  assert.equal(await utenteDelTavolo(ws({ cookie: cookieDi(utenti.anna.b) }), { ...env, ACCOUNTS: 'spenti' }, { runtime: 'node' }), null);
  // un account NON confermato con una sessione (Google con l'email non verificata): gioca da ospite
  const g = nuovo();
  assert.equal((await entraCon(g, esterni, 'google', { sub: 'g-nc', email: 'nc@esempio.it', email_verified: false, given_name: 'Nc' })).headers.get('location'), '/');
  assert.equal((await g.json('/api/io')).status, 200, 'ha una sessione');
  assert.equal(await utenteDelTavolo(ws({ cookie: cookieDi(g) }), env, { runtime: 'node' }), null);
  [{ id: utenti.nc }] = await righe(sql`SELECT id FROM users WHERE email = 'nc@esempio.it'`);
});

test('partita con un utente, un ospite e il computer: rigiocata e scritta; posti, esiti e statistiche; due volte = una', async () => {
  const { p, table } = await partita('briscola', [utenti.anna.id, null], { bot: 'bravo' });
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta');
  const { id } = p;
  const [m] = await righe(sql`SELECT game_id, seats, moves, ranked, started_at, ended_at FROM matches WHERE id = ${id}`);
  assert.deepEqual({ ...m, started_at: +m.started_at, ended_at: +m.ended_at }, { game_id: 'briscola', seats: 3, moves: p.log.length, ranked: false, started_at: 2000, ended_at: p.fine });
  assert.ok(p.fine >= 3000);
  const posti = await righe(sql`SELECT seat, kind, user_id, bot_level, outcome, points FROM match_players WHERE match_id = ${id} ORDER BY seat`);
  const atteso = table.match.state;    // il risultato vero, dallo stato del tavolo
  const r = games.briscola.rules.status(atteso).result;
  for (const x of posti){
    const chi = p.posti[x.seat];
    assert.equal(x.kind, chi.bot ? 'computer' : chi.utente ? 'utente' : 'ospite');
    assert.equal(x.user_id, chi.utente ?? null);
    assert.equal(x.bot_level, chi.bot ?? null);
    assert.equal(x.points, r.points[x.seat]);
    assert.equal(x.outcome, r.draw ? 'pari' : r.winners.includes(x.seat) ? 'vinto' : 'perso');
  }
  const mio = posti.find((x) => x.user_id === utenti.anna.id);
  const [s] = await righe(sql`SELECT played, won, lost, drawn, points_total FROM user_game_stats WHERE user_id = ${utenti.anna.id} AND game_id = 'briscola'`);
  assert.deepEqual(s, { played: 1, won: +(mio.outcome === 'vinto'), lost: +(mio.outcome === 'perso'), drawn: +(mio.outcome === 'pari'), points_total: String(mio.points) });
  // la stessa partita una seconda volta (il tavolo riprova dopo un errore di rete): niente di nuovo
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'gia-scritta');
  assert.equal((await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${utenti.anna.id}`))[0].played, 1);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE match_id = ${id}`))[0].n, 3);
  // gli ospiti non hanno righe: nessuna riga in users per l'ospite, posto senza utente
  assert.equal(posti.filter((x) => x.kind === 'ospite').every((x) => x.user_id === null), true);
});

test('solo account confermati; lo stesso utente in due posti conta una volta; soli ospiti → niente', async () => {
  // l'account non confermato (anche se qualcuno lo mettesse in coda) gioca da ospite: niente partite né statistiche
  const a = await partita('briscola', [utenti.bea.id, utenti.nc]);
  assert.equal(await scriviPartita(t.dbApp, a.p, { games }), 'scritta');
  const ida = a.p.id;
  assert.deepEqual((await righe(sql`SELECT kind, user_id FROM match_players WHERE match_id = ${ida} ORDER BY seat`)).map((x) => x.kind).sort(), ['ospite', 'utente']);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE user_id = ${utenti.nc}`))[0].n, 0);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM user_game_stats WHERE user_id = ${utenti.nc}`))[0].n, 0);
  // stesso utente su due telefoni
  const b = await partita('briscola', [utenti.bea.id, utenti.bea.id]);
  assert.equal(await scriviPartita(t.dbApp, b.p, { games }), 'scritta');
  assert.deepEqual((await righe(sql`SELECT kind FROM match_players WHERE match_id = ${b.p.id} ORDER BY seat`)).map((x) => x.kind).sort(), ['ospite', 'utente']);
  assert.equal((await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${utenti.bea.id}`))[0].played, 2);
  // soli ospiti e computer: il tavolo non mette niente in coda; e una coda con un solo non confermato non scrive
  assert.equal((await partita('briscola', [null], { bot: 'facile' })).p, null);
  const c = await partita('briscola', [utenti.nc], { bot: 'facile' });
  const prima = (await righe(sql`SELECT count(*)::int AS n FROM matches`))[0].n;
  assert.equal(await scriviPartita(t.dbApp, c.p, { games }), 'senza-utenti');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM matches`))[0].n, prima);
  // un posto con un'impronta di sessione che non c'è (o senza impronta): ospite
  const d = await partita('briscola', [utenti.bea.id, utenti.anna.id]);
  const seatBea = d.p.posti.findIndex((x) => x.utente === utenti.bea.id);
  const conSessioneFalsa = { ...d.p, posti: d.p.posti.map((x, i) => (i === seatBea ? { ...x, sessione: 'f'.repeat(64) } : x.utente ? { utente: x.utente } : x)) };
  assert.equal(await scriviPartita(t.dbApp, conSessioneFalsa, { games }), 'senza-utenti');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM matches WHERE id = ${d.p.id}`))[0].n, 0);
  // la sessione giusta ma scaduta: ospite anche lei
  const soloBea = { ...d.p, posti: d.p.posti.map((x, i) => (i === seatBea ? x : x.utente ? { utente: null } : x)) };
  await righe(sql`UPDATE sessions SET expires_at = now() - interval '1 second' WHERE user_id = ${utenti.bea.id}`);
  assert.equal(await scriviPartita(t.dbApp, soloBea, { games }), 'senza-utenti');
  await righe(sql`UPDATE sessions SET expires_at = now() + interval '30 days' WHERE user_id = ${utenti.bea.id}`);
  assert.equal(await scriviPartita(t.dbApp, soloBea, { games }), 'scritta', 'con la sessione aperta conta');
});

test('senza i consensi dei testi di oggi (primo accesso con Google, Apple o il codice; testi cambiati) si gioca da ospite', async () => {
  const { id } = await registra('ugo@esempio.it', 'ugo');
  const giocate = async () => (await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE user_id = ${id}`))[0].n;
  // consensi ritirati: niente partite per l'account
  await righe(sql`UPDATE consents SET withdrawn_at = now() WHERE user_id = ${id}`);
  assert.equal(await scriviPartita(t.dbApp, (await partita('briscola', [id], { bot: 'facile' })).p, { games }), 'senza-utenti');
  // consensi di una versione vecchia dei testi: idem
  await righe(sql`DELETE FROM consents WHERE user_id = ${id}`);
  await righe(sql`INSERT INTO consents (user_id, kind, version) VALUES (${id}, 'privacy', 'vecchia'), (${id}, 'termini', 'vecchia'), (${id}, 'eta_minima', 'vecchia')`);
  assert.equal(await scriviPartita(t.dbApp, (await partita('briscola', [id], { bot: 'facile' })).p, { games }), 'senza-utenti');
  // ne manca uno solo: idem
  await righe(sql`DELETE FROM consents WHERE user_id = ${id}`);
  await righe(sql`INSERT INTO consents (user_id, kind, version) SELECT ${id}, k, v FROM (VALUES ('privacy', ${VERSIONI_TESTI.privacy}), ('termini', ${VERSIONI_TESTI.termini})) AS x (k, v)`);
  assert.equal(await scriviPartita(t.dbApp, (await partita('briscola', [id], { bot: 'facile' })).p, { games }), 'senza-utenti');
  assert.equal(await giocate(), 0);
  // dati i consensi di oggi (POST /api/io/consensi), conta
  await righe(sql`INSERT INTO consents (user_id, kind, version) VALUES (${id}, 'eta_minima', ${VERSIONI_TESTI.eta_minima})`);
  assert.equal(await scriviPartita(t.dbApp, (await partita('briscola', [id], { bot: 'facile' })).p, { games }), 'scritta');
  assert.equal(await giocate(), 1);
});

test('due partite diverse con lo stesso seme (e le stesse mosse): due righe, tutte e due contano', async () => {
  const { p } = await partita('briscola', [utenti.anna.id], { bot: 'facile' });
  const prima = (await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${utenti.anna.id} AND game_id = 'briscola'`))[0].played;
  const gemella = { ...p, id: newMatchId(), inizio: p.inizio + 60_000, fine: p.fine + 60_000 };
  assert.equal(gemella.seed, p.seed);
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta');
  assert.equal(await scriviPartita(t.dbApp, gemella, { games }), 'scritta');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM matches WHERE id IN (${p.id}, ${gemella.id})`))[0].n, 2);
  assert.equal((await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${utenti.anna.id} AND game_id = 'briscola'`))[0].played, prima + 2);
  // e i tentativi della stessa partita portano lo stesso id: non duplicano
  assert.equal(await scriviPartita(t.dbApp, gemella, { games }), 'gia-scritta');
});

test('a squadre (briscola in quattro): squadra ed esito di ogni posto, statistiche dei due compagni', async () => {
  utenti.ciro = await registra('ciro@esempio.it', 'ciro');
  const { p, table } = await partita('briscola', [utenti.anna.id, null, utenti.ciro.id, null]);
  assert.equal(await scriviPartita(t.dbApp, p, { games }), 'scritta');
  const posti = await righe(sql`SELECT seat, team, outcome, points, user_id FROM match_players WHERE match_id = ${p.id} ORDER BY seat`);
  const r = games.briscola.rules.status(table.match.state).result;
  for (const x of posti){
    assert.equal(x.team, x.seat % 2);
    assert.equal(x.points, r.points[x.team]);
    assert.equal(x.outcome, r.draw ? 'pari' : r.winners.includes(x.team) ? 'vinto' : 'perso');
  }
  // i posti 0 e 2 sono compagni (squadra 0): stesso esito
  assert.equal(posti[0].outcome, posti[2].outcome);
});

test('partite manomesse o sbagliate: scartate senza righe (rigiocare dal seme non torna), errori di rete riprovati', async () => {
  const { p } = await partita('briscola', [utenti.anna.id], { bot: 'normale' });
  const prima = (await righe(sql`SELECT count(*)::int AS n FROM matches`))[0].n;
  const manomessa = { ...p, log: [...p.log.slice(0, -1), [p.log.at(-1)[0], { type: 'gioca', card: 'XX' }]] };
  await assert.rejects(scriviPartita(t.dbApp, manomessa, { games }), (e) => e instanceof ErrorePartita && e.motivo === 'replay');
  await assert.rejects(scriviPartita(t.dbApp, { ...p, log: p.log.slice(0, 3) }, { games }), (e) => e instanceof ErrorePartita && e.motivo === 'non-finita');
  await assert.rejects(scriviPartita(t.dbApp, { ...p, seed: 'nonunseme' }, { games }), ErrorePartita);
  await assert.rejects(scriviPartita(t.dbApp, { ...p, game: 'poker' }, { games }), ErrorePartita);
  await assert.rejects(scriviPartita(t.dbApp, { ...p, id: 'non-un-id' }, { games }), (e) => e instanceof ErrorePartita && e.motivo === 'forma');
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM matches`))[0].n, prima);
  // dal tavolo: la manomessa si toglie dalla coda (fatto), quella buona si scrive
  const registro = [];
  assert.deepEqual(await scriviCoda([manomessa, p], env, { runtime: 'node', scrivi: (r) => registro.push(JSON.parse(r)) }), ['fatto', 'fatto']);
  assert.ok(registro.some((r) => r.evento === 'partita-scartata' && r.motivo === 'replay'));
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM matches`))[0].n, prima + 1);
  // database irraggiungibile: si riprova più tardi
  const giu = { ...env, DATABASE_URL: 'postgres://nessuno:x@127.0.0.1:1/nulla' };
  const { p: altra } = await partita('briscola', [utenti.anna.id], { bot: 'normale' });
  assert.deepEqual(await scriviCoda([altra], giu, { runtime: 'node', scrivi: () => {} }), ['riprova']);
  // account spenti: non si scrive niente e la coda si svuota
  assert.deepEqual(await scriviCoda([altra], { ...env, ACCOUNTS: 'spenti' }, { runtime: 'node' }), ['fatto']);
  assert.equal((await righe(sql`SELECT count(*)::int AS n FROM matches WHERE id = ${altra.id}`))[0].n, 0);
});

// ── il giro completo nel Durable Object (ambiente finto come in test/table/hosts.test.mjs, database vero) ─────────
class FakeWS {
  constructor(){ this.sent = []; this.closed = null; this.att = null; }
  send(x){ if (this.closed) throw new Error('chiuso'); this.sent.push(x.startsWith('{') ? JSON.parse(x) : x); }
  close(code, why){ this.closed = { code, why }; }
  serializeAttachment(a){ this.att = structuredClone(a); }
  deserializeAttachment(){ return this.att && structuredClone(this.att); }
  last(pred = () => true){ return this.sent.findLast(pred); }
}
function fakeCtx(){
  const store = new Map(), sockets = [];
  return { sockets, store,
    storage: { get: async (k) => structuredClone(store.get(k)), put: async (k, v) => { store.set(k, structuredClone(v)); }, deleteAll: async () => store.clear(), setAlarm: async (x) => { store.set('__alarm', x); } },
    acceptWebSocket: (ws) => sockets.push(ws), getWebSockets: () => sockets.filter((ws) => !ws.closed) };
}

test('Durable Object: utente dall\'intestazione del Worker, partita contro il computer, scritta a fine partita via Hyperdrive', async () => {
  const saved = globalThis.WebSocketPair, RealResponse = globalThis.Response;
  globalThis.WebSocketPair = class { constructor(){ this[0] = new FakeWS(); this[1] = new FakeWS(); } };
  globalThis.Response = class extends RealResponse { constructor(body, init = {}){ super(body, init.status === 101 ? { ...init, status: 200 } : init); this.webSocket = init.webSocket; } };
  try {
    const ctx = fakeCtx();
    const envDo = { ...env, HYPERDRIVE: { connectionString: t.urlApp } };     // come nel Worker
    const obj = new Table(ctx, envDo);
    await obj.fetch({ url: 'https://x/crea?code=ABCDE' });
    // la richiesta come la prepara il Worker (richiestaPerIlTavolo): id e impronta della sessione letti dal server
    const sessCiro = await sessioneDi(utenti.ciro.id);
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=p', headers: new Headers({ [INTESTAZIONE_UTENTE]: utenti.ciro.id, [INTESTAZIONE_SESSIONE]: sessCiro }) });
    await obj.fetch({ url: 'https://x/api/tavoli/ABCDE/ws?role=tv', headers: new Headers({ [INTESTAZIONE_UTENTE]: utenti.anna.id, [INTESTAZIONE_SESSIONE]: sessCiro }) });
    const [phone, tv] = ctx.sockets;
    assert.deepEqual(phone.att, { role: 'p', utente: utenti.ciro.id, sessione: sessCiro });
    assert.deepEqual(tv.att, { role: 'tv' }, 'la TV non è un giocatore');
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'ciao', name: 'Ciro', key: 'c'.repeat(32) }));
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'gioco', game: 'briscola' }));
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'bot', level: 'facile' }));
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'via' }));
    // mazzo sigillato: il telefono risponde all'impronta del via con il suo numero, come fa apps/hub/src/controlla.js
    const imp = phone.last((m) => m.t === 'stato')?.table.mescola?.impronta;
    assert.ok(imp, 'al via il tavolo manda l’impronta');
    await obj.webSocketMessage(phone, JSON.stringify({ t: 'numero', impronta: imp, numero: 'c'.repeat(32) }));
    let guard = 0;
    while (phone.last((m) => m.t === 'stato').table.phase === 'partita'){
      const s = phone.last((m) => m.t === 'stato');
      if (s.legal.length) await obj.webSocketMessage(phone, JSON.stringify({ t: 'mossa', action: s.legal[0] }));
      else { const x = ctx.store.get('table'); const realNow = Date.now; Date.now = () => x.botAt; try { await obj.alarm(); } finally { Date.now = realNow; } }
      assert.ok(++guard < 300);
    }
    // nessuna vista ha visto l'id dell'utente
    assert.ok(![...phone.sent, ...tv.sent].some((m) => JSON.stringify(m).includes(utenti.ciro.id)));
    await obj.scrivendo;                                  // la scrittura parte da sola a fine partita
    assert.deepEqual(ctx.store.get('table').daScrivere, [], 'coda vuota');
    const [s] = await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${utenti.ciro.id} AND game_id = 'briscola'`);
    assert.equal(s.played, 2, 'la partita a squadre di prima e questa');
    const [ultima] = await righe(sql`SELECT m.id, p.kind FROM matches m JOIN match_players p ON p.match_id = m.id AND p.user_id = ${utenti.ciro.id} ORDER BY m.recorded_at DESC LIMIT 1`);
    assert.equal(ultima.kind, 'utente');
    assert.deepEqual((await righe(sql`SELECT kind, bot_level FROM match_players WHERE match_id = ${ultima.id} AND kind = 'computer'`)), [{ kind: 'computer', bot_level: 'facile' }]);
  } finally { globalThis.WebSocketPair = saved; globalThis.Response = RealResponse; }
});

test('server di sviluppo con gli account: registrazione, WebSocket con il cookie, partita contro il computer, risultato nel database; dopo una nuova password (sessioni chiuse) il tavolo aperto non scrive più', async () => {
  const { WebSocket } = await import('ws');
  const { createServer } = await import('node:net');
  const { startDevServer } = await import('../../services/signal/src/dev-server.js');
  const { postaInviata } = await import('../../services/api/src/email.js');
  const porta = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const sito = `http://127.0.0.1:${porta}`;
  const apiEnv = { APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', AUTH_URL: sito, AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz', DATABASE_URL: t.urlApp, EMAIL_PROVIDER: 'registro', HIBP: 'spento' };
  const srv = await startDevServer({ port: porta, apiEnv });
  try {
    const jar = new Map();
    const chiedi = async (percorso, corpo) => {
      const r = await fetchVero(sito + percorso, { method: corpo ? 'POST' : 'GET', headers: { origin: sito, 'content-type': 'application/json', cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }, body: corpo && JSON.stringify(corpo) });
      for (const c of r.headers.getSetCookie()){ const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
      return r;
    };
    assert.equal((await chiedi('/api/auth/sign-up/email', { email: 'dora@esempio.it', password: 'una frase lunga e mia', username: 'dora', consensi })).status, 200);
    // l'email parte dopo la risposta (in sottofondo, come waitUntil sul Worker): la si aspetta
    const codiceDi = async (tipo, dopo = 0) => {
      let posta;
      for (let i = 0; i < 100 && !(posta = postaInviata.findLast((m) => m.a === 'dora@esempio.it' && m.tipo === tipo && m.quando >= dopo)); i++) await new Promise((ok) => setTimeout(ok, 20));
      return posta.testo.match(/\b(\d{6})\b/)[1];
    };
    const codice = await codiceDi('email-verification');
    assert.equal((await chiedi('/api/auth/email-otp/verify-email', { email: 'dora@esempio.it', otp: codice })).status, 200);
    const [{ id }] = await righe(sql`SELECT id FROM users WHERE email = 'dora@esempio.it'`);
    // con gli account accesi per aprire un tavolo con gli amici serve entrare (G26, TAVOLI_APERTURA=account)
    const { code } = await (await chiedi('/api/tavoli', {})).json();
    // il telefono apre il tavolo con il cookie e prova anche a farsi passare per Anna (account confermato): conta solo il cookie
    const partiteAnna = async () => (await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE user_id = ${utenti.anna.id}`))[0].n;
    const primaAnna = await partiteAnna();
    const ws = new WebSocket(`${sito.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`, { origin: sito, headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), [INTESTAZIONE_UTENTE]: utenti.anna.id } });
    const arrivati = []; let sveglia = null;
    ws.on('message', (d) => { arrivati.push(JSON.parse(d.toString())); sveglia?.(); });
    await new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); });
    const manda = (m) => ws.send(JSON.stringify(m));
    const aspetta = async (pred, ms = 8000) => { const fine = Date.now() + ms; for (;;){ const x = arrivati.findLast(pred); if (x) return x; if (Date.now() > fine) throw new Error('attesa scaduta'); await new Promise((ok) => { sveglia = ok; setTimeout(ok, 50); }); } };
    manda({ t: 'ciao', name: 'Dora', key: 'd'.repeat(32) });
    await aspetta((m) => m.me?.name === 'Dora');
    manda({ t: 'gioco', game: 'briscola' }); manda({ t: 'bot', level: 'facile' }); manda({ t: 'via' });
    await aspetta((m) => m.table?.phase === 'partita');
    const tavolo = srv.tables.get(code);
    const gioca = async (passi = Infinity) => {
      for (let guard = 0; tavolo.table.phase === 'partita' && guard < passi; guard++){
        assert.ok(guard < 1500, 'la partita non finisce');   // briscola al meglio di 3: fino a 3 smazzate
        const s = arrivati.findLast((m) => m.t === 'stato');
        const prima = arrivati.length;
        if (s.table.phase === 'partita' && s.legal?.length) manda({ t: 'mossa', action: s.legal[0] });
        // il computer muove dopo 1,1 s: per non aspettare gli si anticipa la sveglia, e un nuovo «ciao» (come un
        // telefono che si ricollega) la riarma
        else { tavolo.table.botAt = Date.now(); manda({ t: 'ciao', name: 'Dora', key: 'd'.repeat(32) }); }
        await aspetta(() => arrivati.length > prima).catch(() => {});
      }
    };
    const scritto = async () => { for (let i = 0; i < 100 && (tavolo.table.daScrivere?.length || tavolo.writing); i++) await new Promise((ok) => setTimeout(ok, 50)); };
    await gioca();
    assert.ok(!arrivati.some((m) => JSON.stringify(m).includes(id)), 'l’id non arriva al telefono');
    await scritto();
    assert.deepEqual(tavolo.table.daScrivere, []);
    assert.equal((await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${id}`))[0].played, 1);
    assert.equal(await partiteAnna(), primaAnna, 'l’intestazione mandata dal client non conta');

    // seconda partita: a metà Dora (o chi ha il suo codice) sceglie una nuova password, che chiude tutte le sessioni.
    // Il WebSocket resta aperto, ma la partita non conta più per il suo account.
    const partiteDora = async () => (await righe(sql`SELECT count(*)::int AS n FROM match_players WHERE user_id = ${id}`))[0].n;
    manda({ t: 'ancora' });
    for (let i = 0; i < 100 && tavolo.table.phase !== 'partita'; i++) await new Promise((ok) => setTimeout(ok, 20));
    await new Promise((ok) => setTimeout(ok, 50));
    await gioca(6);
    assert.equal(tavolo.table.phase, 'partita');
    const quando = Date.now();
    assert.equal((await chiedi('/api/auth/email-otp/request-password-reset', { email: 'dora@esempio.it' })).status, 200);
    assert.equal((await chiedi('/api/auth/email-otp/reset-password', { email: 'dora@esempio.it', otp: await codiceDi('forget-password', quando), password: 'un\'altra frase lunga' })).status, 200);
    assert.equal((await righe(sql`SELECT count(*)::int AS n FROM sessions WHERE user_id = ${id}`))[0].n, 0, 'sessioni chiuse');
    await gioca();
    await scritto();
    assert.deepEqual(tavolo.table.daScrivere, [], 'la coda si svuota: la partita è «fatta», senza utenti');
    assert.equal(await partiteDora(), 1, 'nessuna partita in più per Dora');
    assert.equal((await righe(sql`SELECT played FROM user_game_stats WHERE user_id = ${id}`))[0].played, 1);
    ws.terminate();
  } finally { await srv.close(); }
});
