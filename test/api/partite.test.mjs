// Risultati delle partite senza database: esiti di ogni posto (per posto o per squadra), id della partita, coda del
// tavolo con gli utenti (mai nelle viste), il Worker che toglie l'intestazione dell'utente mandata dal client.
// Le scritture vere su Postgres sono in test/db/partite.db-test.mjs (npm run test:db).
import test from 'node:test';
import assert from 'node:assert/strict';
import { esitiPosti, idPartita, ErrorePartita } from '../../services/api/src/partite.js';
import { createTable, handle, stateFor, tick, PENDING } from '../../services/table/src/table.js';
import { INTESTAZIONE_UTENTE } from '../../services/table/src/durable.js';
import { GAMES as games } from '../../games/index.js';
import { createMatch, seatsAllowed } from '../../packages/engine/src/match.js';
import worker from '../../services/signal/src/worker.js';

const finta = (seats, result, teams) => ({ seats, status: () => ({ over: true, turn: null, result }), view: () => (teams ? { teams } : {}) });

test('esiti: per posto, per squadra, pari con o senza vincitori, giochi senza punti', () => {
  assert.deepEqual(esitiPosti(finta(3, { points: [10, 30, 20], winners: [1], draw: false })).map((e) => [e.outcome, e.points, e.team]),
    [['perso', 10, null], ['vinto', 30, null], ['perso', 20, null]]);
  // a squadre (briscola in quattro): vincitori e punti per squadra, la squadra di ogni posto dalla vista
  assert.deepEqual(esitiPosti(finta(4, { points: [70, 50], winners: [0], draw: false }, [0, 1, 0, 1])).map((e) => [e.outcome, e.points, e.team]),
    [['vinto', 70, 0], ['perso', 50, 1], ['vinto', 70, 0], ['perso', 50, 1]]);
  // briscola 60 pari: nessun vincitore, tutti pari
  assert.deepEqual(esitiPosti(finta(2, { points: [60, 60], winners: [], draw: true })).map((e) => e.outcome), ['pari', 'pari']);
  // rubamazzo in tre, due appaiati in testa: pari loro due, perso il terzo
  assert.deepEqual(esitiPosti(finta(3, { points: [9, 9, 4], winners: [0, 1], draw: true })).map((e) => e.outcome), ['pari', 'pari', 'perso']);
  // tombola: niente punti
  assert.deepEqual(esitiPosti(finta(3, { prizes: [], winners: [2] })).map((e) => [e.outcome, e.points]), [['perso', null], ['perso', null], ['vinto', null]]);
  assert.throws(() => esitiPosti({ seats: 2, status: () => ({ over: false, turn: 0 }), view: () => ({}) }), ErrorePartita);
});

test('esiti: ogni gioco del catalogo, giocato fino alla fine dal computer, dà un esito valido a ogni posto', () => {
  let x = 7; const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  for (const [id, g] of Object.entries(games)){
    for (const n of [2, 3, 4, 5, 6]){
      if (!seatsAllowed(g.rules, n)) continue;
      const m = createMatch(g.rules, { seats: n, seed: 'cd'.repeat(16) });
      for (let k = 0; !m.status().over; k++){
        assert.ok(k < 20000, `${id} in ${n} non finisce`);
        const st = m.status();
        const seat = (st.turn != null ? [st.turn] : [...Array(n).keys()]).find((s) => m.legal(s).length);
        const legal = m.legal(seat);
        m.act(seat, (g.bot && g.bot(m.view(seat), legal, { level: 'normale', rnd })) || legal[0]);
      }
      const e = esitiPosti(m);
      assert.equal(e.length, n, id);
      assert.ok(e.every((x) => ['vinto', 'perso', 'pari'].includes(x.outcome)), id);
      assert.ok(e.some((x) => x.outcome !== 'perso'), `${id} in ${n}: almeno un vincitore o un pari`);
      if (id === 'scala-40') assert.ok(e.every((x) => x.points === null), 'Scala 40: penalità, non punti');
    }
  }
});

test('id della partita: impronta del seme, 32 cifre esadecimali, sempre la stessa, mai il seme', async () => {
  const seme = 'a'.repeat(32);
  const id = await idPartita(seme);
  assert.match(id, /^[0-9a-f]{32}$/);
  assert.equal(id, await idPartita(seme));
  assert.notEqual(id, seme);
  assert.notEqual(id, await idPartita('b'.repeat(32)));
});

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
async function giocaFinoAllaFine(table, atts, now = 3000){
  let guard = 0;
  while (table.phase === 'partita'){
    for (const att of atts){
      const s = stateFor(table, att, { games });
      if (s.legal.length) assert.ok((await handle(table, att, { t: 'mossa', action: s.legal[0] }, { games, now })).ok);
    }
    if (table.botAt != null) tick(table, { games, now: table.botAt });
    assert.ok(++guard < 400);
  }
}

test('tavolo: a fine partita, con un utente seduto, la partita va in coda (seme, mosse, posti); gli id degli utenti non escono mai nelle viste', async () => {
  const table = createTable('ABCDE', 1000);
  const anna = { role: 'p', utente: 'utenteAnna0001' }, ospite = { role: 'p' };
  await handle(table, anna, { t: 'ciao', name: 'Anna', key: key(1) }, { games, now: 1000 });
  await handle(table, ospite, { t: 'ciao', name: 'Bruno', key: key(2) }, { games, now: 1000 });
  await handle(table, anna, { t: 'gioco', game: 'briscola' }, { games, now: 1000 });
  await handle(table, anna, { t: 'bot', level: 'bravo' }, { games, now: 1000 });
  await handle(table, anna, { t: 'via' }, { games, now: 2000 });
  assert.equal(table.daScrivere, undefined, 'niente in coda prima della fine');
  await giocaFinoAllaFine(table, [anna, ospite]);
  assert.equal(table.phase, 'fine');
  const [p] = table.daScrivere;
  assert.equal(p.game, 'briscola');
  assert.equal(p.seats, 3);
  assert.equal(p.log.length, table.match.log.length);
  assert.equal(p.seed, table.match.seed);
  assert.equal(p.inizio, 2000);
  assert.deepEqual(p.posti.map((x) => x.utente ?? x.bot ?? null).sort(), ['bravo', 'utenteAnna0001', null].sort());
  // nessuna vista contiene l'id dell'utente, né la coda
  for (const att of [anna, ospite, { role: 'tv' }]){
    const testo = JSON.stringify(stateFor(table, att, { games }));
    assert.ok(!testo.includes('utenteAnna0001') && !testo.includes('daScrivere') && !testo.includes('"posti"'), att.role);
  }
  // «ancora»: un'altra partita, un'altra riga in coda
  await handle(table, anna, { t: 'ancora' }, { games, now: 9000 });
  await giocaFinoAllaFine(table, [anna, ospite], 9500);
  assert.equal(table.daScrivere.length, 2);
  assert.notEqual(table.daScrivere[0].seed, table.daScrivere[1].seed);
});

test('tavolo: soli ospiti e computer → niente in coda; la coda ha un massimo', async () => {
  const table = createTable('ABCDE', 1000);
  const a = { role: 'p' };
  await handle(table, a, { t: 'ciao', name: 'Anna', key: key(1) }, { games, now: 1000 });
  await handle(table, a, { t: 'gioco', game: 'briscola' }, { games, now: 1000 });
  await handle(table, a, { t: 'bot' }, { games, now: 1000 });
  await handle(table, a, { t: 'via' }, { games, now: 1000 });
  await giocaFinoAllaFine(table, [a]);
  assert.equal(table.daScrivere, undefined, 'gli ospiti non creano righe');
  // l'utente che rientra senza sessione (cookie scaduto) gioca da ospite: conta il collegamento di adesso
  const t2 = createTable('ABCDF', 1000);
  const conSessione = { role: 'p', utente: 'utenteCarlo001' };
  await handle(t2, conSessione, { t: 'ciao', name: 'Carlo', key: key(3) }, { games, now: 1000 });
  const senza = { role: 'p' };
  await handle(t2, senza, { t: 'ciao', name: 'Carlo', key: key(3) }, { games, now: 1000 });
  assert.equal(t2.members[0].utente, null);
  assert.equal(PENDING.max, 20);
});

test('Worker: l\'intestazione dell\'utente mandata dal browser non arriva mai al tavolo', async () => {
  const arrivate = [];
  const env = { TABLES: { idFromName: (n) => n, get: () => ({ fetch: async (r) => { arrivate.push(r.headers.get(INTESTAZIONE_UTENTE)); return new Response(null, { status: 204 }); } }) }, ASSETS: { fetch: async () => new Response('pagina') } };
  const ws = (h) => new Request('https://sito.example/api/tavoli/ABCDE/ws?role=p', { headers: { Origin: 'https://sito.example', Upgrade: 'websocket', ...h } });
  await worker.fetch(ws({ [INTESTAZIONE_UTENTE]: 'finto-utente-123' }), env);
  // con un cookie di sessione ma gli account spenti (nessuna configurazione): ospite
  await worker.fetch(ws({ [INTESTAZIONE_UTENTE]: 'finto-utente-123', cookie: 'tavolata.session_token=abc.def' }), env);
  await worker.fetch(ws({}), env);
  assert.deepEqual(arrivate, [null, null, null]);
});
