// Chi esce dall'account o chiude la pagina lascia il tavolo (Sergio, 23/12/2026). Una ricarica, un telefono bloccato o
// la rete che cade no: services/table/src/table.js, uscita e liberaPosti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, presence, wakeAt, capoOf, uscita, liberaPosti, TABLE_LIMITS } from '../../services/table/src/table.js';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { GAMES as games } from '../../games/index.js';

const { chiusaMs: CHIUSA, fuoriMs: FUORI, senzaNessunoMs: LUNGA } = TABLE_LIMITS;
const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
const on = (...a) => new Set(a.map((x) => x.id).filter(Boolean));
async function tavolo(nomi, game = null){
  const table = createTable('ABCDE', 1000), atts = [];
  for (const [i, name] of nomi.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now: 1000 })).ok);
    atts.push(att);
  }
  if (game){
    assert.ok((await handle(table, atts[0], { t: 'gioco', game }, { games, now: 1500 })).ok);
    assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 2000 })).ok);
    assert.equal(table.phase, 'partita');
  }
  return { table, atts };
}
const persone = (t) => t.members.filter((m) => !m.bot).map((m) => m.name);

test('uscita dall’account, nel salotto: il posto si libera subito e il ruolo passa', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  const r = await uscita(table, { key: key(0), quando: 'ora' }, { games, online: on(bruno), now: 3000 });
  assert.deepEqual(r, { ok: true, changed: true, id: anna.id });
  assert.deepEqual(persone(table), ['Bruno']); assert.equal(capoOf(table).id, bruno.id);
});

test('uscita dall’account, in partita: vale come «Lascia la partita»', async () => {
  const { table, atts: [anna, bruno, carla] } = await tavolo(['Anna', 'Bruno', 'Carla'], 'briscola');
  assert.ok((await uscita(table, { key: key(1), quando: 'ora' }, { games, online: on(anna, bruno, carla), now: 3000 })).changed);
  assert.equal(table.phase, 'partita');
  const m = table.members.find((x) => x.id === bruno.id);
  assert.equal(m.via, true); assert.equal(m.keyHash, undefined); assert.ok(table.sostituitiPartita.includes(bruno.id));
  assert.equal(stateFor(table, anna, { games }).table.lasciato.nome, 'Bruno');
  // in un gioco senza un'altra persona la partita finisce
  const solo = await tavolo(['Anna', 'Bruno'], 'briscola');
  await uscita(solo.table, { key: key(1), quando: 'ora' }, { games, now: 3000 });
  await uscita(solo.table, { key: key(0), quando: 'ora' }, { games, now: 3000 });
  assert.equal(solo.table.phase, 'salotto'); assert.deepEqual(persone(solo.table), []);
});

test('uscita: una chiave che non è al tavolo o un messaggio storto non cambiano niente', async () => {
  const { table } = await tavolo(['Anna', 'Bruno']);
  const prima = JSON.stringify(table);
  assert.deepEqual(await uscita(table, { key: key(7), quando: 'ora' }, { games }), { ok: true, changed: false });
  for (const m of [null, {}, { key: 'corta', quando: 'ora' }, { key: key(0) }, { key: key(0), quando: 'mai' }]) assert.equal((await uscita(table, m, { games })).ok, false);
  assert.equal(JSON.stringify(table), prima);
});

test('pagina chiusa in partita: dopo un minuto gioca il computer, il posto resta 5 minuti e chi torna lo riprende', async () => {
  const { table, atts: [anna, bruno, carla] } = await tavolo(['Anna', 'Bruno', 'Carla'], 'briscola');
  await uscita(table, { key: key(1), quando: 'chiusa' }, { games, online: on(anna, bruno, carla), now: 5000 });
  const c = on(anna, carla), sost = () => table.sostituiti.includes(bruno.id);
  presence(table, c, 5001);
  table.botAt = null; table.scade = null;
  assert.equal(wakeAt(table, 5001), 5001 + TABLE_LIMITS.sostitutoMs, 'anche senza l’opzione «Gioca il computer»');
  assert.ok(!sost()); presence(table, c, 5001 + TABLE_LIMITS.sostitutoMs); assert.ok(sost());
  assert.equal(liberaPosti(table, { games, online: c, now: 5000 + LUNGA - 1 }), null);
  // torna: il posto è suo
  await handle(table, bruno, { t: 'ciao', name: 'Bruno', key: key(1) }, { games, now: 5000 + LUNGA - 1, online: c });
  presence(table, on(anna, bruno, carla), 5000 + LUNGA - 1); assert.ok(!sost());
  assert.equal(liberaPosti(table, { games, online: c, now: 9000 + LUNGA }), null);
  // questa volta non torna
  await uscita(table, { key: key(1), quando: 'chiusa' }, { games, online: c, now: 9000 });
  assert.deepEqual(liberaPosti(table, { games, online: c, now: 9000 + LUNGA }), [bruno.id]);
  assert.equal(table.members.find((m) => m.id === bruno.id).via, true);
  assert.equal(liberaPosti(table, { games, online: c, now: 9000 + LUNGA * 2 }), null);
});

test('pagina chiusa nel salotto, con altre persone: il posto si libera dopo un minuto', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  await uscita(table, { key: key(1), quando: 'chiusa' }, { games, online: on(anna, bruno), now: 5000 });
  assert.equal(liberaPosti(table, { games, online: on(anna), now: 5000 + CHIUSA - 1 }), null);
  assert.deepEqual(liberaPosti(table, { games, online: on(anna), now: 5000 + CHIUSA }), [bruno.id]);
});

test('una ricarica: la pagina si ripresenta e il posto resta', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno'], 'briscola');
  await uscita(table, { key: key(1), quando: 'chiusa' }, { games, online: on(anna, bruno), now: 5000 });
  const nuovo = { role: 'p' };
  await handle(table, nuovo, { t: 'ciao', name: 'Bruno', key: key(1) }, { games, now: 7000, online: on(anna) });
  assert.equal(nuovo.id, bruno.id);
  assert.equal(liberaPosti(table, { games, online: on(anna), now: 7000 + LUNGA * 2 }), null, 'anche se poi cade la rete');
  // il segno arrivato dopo il ritorno (o da un'altra scheda): chi è collegato resta
  await uscita(table, { key: key(1), quando: 'chiusa' }, { games, online: on(anna, nuovo), now: 9000 });
  assert.equal(liberaPosti(table, { games, online: on(anna, nuovo), now: 9000 + LUNGA }), null);
  assert.equal(liberaPosti(table, { games, online: on(anna), now: 9000 + LUNGA * 3 }), null, 'il segno vale una volta');
  assert.equal(table.members.find((m) => m.id === bruno.id).bot, null);
});

test('telefono bloccato o senza rete: in partita il posto resta, nel salotto si libera dopo 10 minuti', async () => {
  const a = await tavolo(['Anna', 'Bruno'], 'briscola');
  presence(a.table, on(a.atts[0]), 5000);
  assert.equal(liberaPosti(a.table, { games, online: on(a.atts[0]), now: 5000 + FUORI * 3 }), null);
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  presence(table, on(bruno), 5000);
  assert.equal(liberaPosti(table, { games, online: on(bruno), now: 5000 + FUORI - 1 }), null);
  assert.deepEqual(liberaPosti(table, { games, online: on(bruno), now: 5000 + FUORI }), [anna.id]);
  // Anna torna: si risiede da sola con il saluto
  await handle(table, anna, { t: 'ciao', name: 'Anna', key: key(0) }, { games, now: 6000 + FUORI });
  assert.deepEqual(persone(table), ['Bruno', 'Anna']);
  // chi è solo al tavolo non dà fastidio a nessuno: il posto resta
  const s = await tavolo(['Anna']);
  presence(s.table, on(), 5000);
  assert.equal(liberaPosti(s.table, { games, online: on(), now: 5000 + FUORI * 3 }), null);
  assert.equal(wakeAt(s.table, 5000 + FUORI * 3), null, 'e il tavolo non si sveglia a vuoto');
});

test('server di sviluppo: POST /api/tavoli/CODICE/uscita, solo da questo sito', async () => {
  const srv = await startDevServer({ port: 0 });
  try {
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json(), t = srv.tables.get(code).table;
    await handle(t, { role: 'p' }, { t: 'ciao', name: 'Anna', key: key(0) }, { games });
    const manda = (corpo, { origin = srv.url, c = code, method = 'POST' } = {}) => fetch(`${srv.url}/api/tavoli/${c}/uscita`, { method, headers: { origin }, ...(method === 'POST' ? { body: JSON.stringify(corpo) } : {}) }).then((r) => r.status);
    assert.equal(await manda({ key: key(0), quando: 'ora' }, { origin: 'https://altro.example' }), 403);
    assert.equal(await manda({ key: key(0), quando: 'ora' }, { c: 'ZZZZZ' }), 404);
    assert.equal(await manda({ key: key(0), quando: 'boh' }), 400);
    assert.equal(await manda(null, { method: 'GET' }), 405);
    assert.deepEqual(persone(t), ['Anna']);
    assert.equal(await manda({ key: key(0), quando: 'ora' }), 200);
    assert.deepEqual(persone(t), []);
  } finally { await srv.close(); }
});
