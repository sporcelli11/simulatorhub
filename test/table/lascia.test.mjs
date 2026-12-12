// «Lascia la partita» (appunti di Sergio dell'11/12/2026, punto 9): chi è seduto esce davvero a partita in corso.
// Dove c'è il computer e resta un'altra persona, il computer gioca al suo posto fino alla fine; altrimenti la partita
// si interrompe. «esci» in partita resta rifiutato (il posto resta): è l'altra azione, cambiare schermata.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick, capoOf } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
async function seated(names, game){
  const table = createTable('ABCDE', 1000), atts = [];
  for (const [i, name] of names.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now: 1000 })).ok);
    atts.push(att);
  }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game }, { games, now: 1500 })).ok);
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 2000 })).ok);
  assert.equal(table.phase, 'partita');
  return { table, atts };
}
const send = (table, att, msg, now = 3000) => handle(table, att, msg, { games, now });

test('lascia: fuori dalla partita non vale', async () => {
  const table = createTable('ABCDE', 1000), anna = { role: 'p' };
  await handle(table, anna, { t: 'ciao', name: 'Anna', key: key(0) }, { games, now: 1000 });
  const r = await send(table, anna, { t: 'lascia' });
  assert.equal(r.ok, false); assert.equal(r.error, 'partita');
});

test('lascia: nella Briscola in tre il computer gioca al posto di chi lascia, fino alla fine', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno', 'Carla'], 'briscola');
  const [anna, bruno, carla] = atts, idBruno = bruno.id, posto = table.seats.indexOf(idBruno);
  assert.ok((await send(table, bruno, { t: 'lascia' })).ok);
  assert.equal(bruno.id, null, 'il collegamento di Bruno non è più al tavolo');
  assert.equal(table.phase, 'partita');
  assert.equal(table.seats.indexOf(idBruno), posto, 'il posto resta nella partita');
  const m = table.members.find((x) => x.id === idBruno);
  assert.equal(m.bot, 'normale'); assert.equal(m.via, true); assert.equal(m.name, 'Bruno'); assert.equal(m.keyHash, undefined);
  const s = stateFor(table, anna, { games });
  assert.deepEqual(s.table.lasciato, { nome: 'Bruno', n: 1 });
  assert.equal(s.table.members.find((x) => x.id === idBruno).via, true);
  // con la stessa chiave Bruno non riprende il posto: la partita è già iniziata
  const dinuovo = { role: 'p' };
  await send(table, dinuovo, { t: 'ciao', name: 'Bruno', key: key(1) });
  assert.notEqual(dinuovo.id, idBruno);
  // la partita va avanti fino alla fine: le persone con la prima mossa valida, il computer con tick
  let now = 4000, guard = 0;
  while (table.phase === 'partita'){
    for (const att of [anna, carla]){
      const st = stateFor(table, att, { games });
      if (st.legal.length) assert.ok((await handle(table, att, { t: 'mossa', action: st.legal[0] }, { games, now })).ok);
    }
    now += 60_000; tick(table, { games, now });
    assert.ok(++guard < 2000, 'la partita non finisce');
  }
  assert.equal(table.phase, 'fine');
  assert.ok(table.sostituitiPartita.includes(idBruno), 'per la partita Bruno vale come lasciato: niente punti');
  // dalla partita dopo è un computer qualunque, con un nome da computer
  assert.ok((await handle(table, capoOf(table).id === anna.id ? anna : carla, { t: 'salotto' }, { games, now })).ok);
  const dopo = table.members.find((x) => x.id === idBruno);
  assert.equal(dopo.via, undefined); assert.notEqual(dopo.name, 'Bruno'); assert.equal(dopo.bot, 'normale');
  assert.equal(stateFor(table, anna, { games }).table.lasciato, undefined);
});

test('lascia: se lascia il capotavola, il ruolo passa a una persona', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno', 'Carla'], 'briscola');
  assert.equal(capoOf(table).id, atts[0].id);
  const idAnna = atts[0].id;
  assert.ok((await send(table, atts[0], { t: 'lascia' })).ok);
  assert.notEqual(capoOf(table).id, idAnna);
  assert.ok(!capoOf(table).bot);
});

test('lascia: quando non resta un’altra persona, o in un gioco senza computer, la partita si interrompe', async () => {
  // in due: lascia Bruno e Anna continua contro il computer; poi lascia anche Anna e la partita finisce lì
  const a = await seated(['Anna', 'Bruno'], 'briscola');
  const idAnna = a.atts[0].id;
  assert.ok((await send(a.table, a.atts[1], { t: 'lascia' })).ok);
  assert.equal(a.table.phase, 'partita');
  assert.ok((await send(a.table, a.atts[0], { t: 'lascia' })).ok);
  assert.equal(a.table.phase, 'salotto');
  assert.ok(!a.table.members.some((m) => m.id === idAnna));
  assert.deepEqual(a.table.lasciato, { nome: 'Anna', n: 2, interrotta: true });
  const senza = Object.keys(games).find((id) => !games[id].bot && (games[id].rules.players.allowed || [games[id].rules.players.min]).includes(3) || (!games[id].bot && games[id].rules.players.min <= 3 && games[id].rules.players.max >= 3));
  if (senza){
    const b = await seated(['Anna', 'Bruno', 'Carla'], senza);
    assert.ok((await send(b.table, b.atts[2], { t: 'lascia' })).ok);
    assert.equal(b.table.phase, 'salotto', senza);
    assert.equal(b.table.members.length, 2);
    assert.deepEqual(stateFor(b.table, b.atts[0], { games }).table.lasciato, { nome: 'Carla', n: 1, interrotta: true });
  }
});

test('lascia: «esci» in partita resta rifiutato, il posto resta', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno'], 'scopa');
  const r = await send(table, atts[1], { t: 'esci' });
  assert.equal(r.error, 'iniziata');
  assert.ok(table.seats.includes(atts[1].id));
});
