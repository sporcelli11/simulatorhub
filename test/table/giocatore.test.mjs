// G14 · il giocatore al tavolo: animale, colore, filtro dei nomi, il capotavola che rinomina o toglie, reazioni, chi ha vinto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
const send = (table, att, msg, now = 2000) => handle(table, att, msg, { games, now });
async function seduti(voci){
  const table = createTable('ABCDE', 1000);
  const atts = [];
  for (const [i, v] of voci.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', key: key(i), ...v }, { games, now: 1000 })).ok);
    atts.push(att);
  }
  return { table, atts };
}

test('animale e colore: il tavolo tiene solo quelli noti, il colore scelto se è libero', async () => {
  const { table, atts } = await seduti([{ name: 'Anna', animale: 'volpe', colore: 4 }, { name: 'Bruno', animale: '<b>', colore: 4 }, { name: 'Carla', colore: 99 }]);
  const st = stateFor(table, atts[0], { games });
  assert.deepEqual(st.table.members.map((m) => [m.animale ?? null, m.colore]), [['volpe', 4], [null, 1], [null, 2]]);
  // cambia animale e colore rientrando; un colore preso non si ruba
  await send(table, atts[1], { t: 'ciao', name: 'Bruno', key: key(1), animale: 'orso', colore: 4 });
  await send(table, atts[2], { t: 'ciao', name: 'Carla', key: key(2), animale: 'gufo', colore: 7 });
  assert.deepEqual(table.members.map((m) => [m.animale, m.colore]), [['volpe', 4], ['orso', 1], ['gufo', 7]]);
  // il computer prende il primo colore libero
  await send(table, atts[0], { t: 'gioco', game: 'scopone' });
  await send(table, atts[0], { t: 'bot', level: 'normale' });
  assert.equal(table.members[3].colore, 2);
});

test('nomi offensivi: fermati all’ingresso e al cambio nome', async () => {
  const { table, atts } = await seduti([{ name: 'Anna' }]);
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: 'Stronzo', key: key(5) })).error, 'nome');
  assert.equal(table.members.length, 1);
  assert.equal((await send(table, atts[0], { t: 'ciao', name: 'c4zz0', key: key(0) })).error, 'nome');
  assert.equal(table.members[0].name, 'Anna');
});

test('il capotavola rinomina o toglie un posto nel salotto; gli altri no', async () => {
  const { table, atts } = await seduti([{ name: 'Anna' }, { name: 'Bruno' }, { name: 'Carla' }]);
  assert.equal((await send(table, atts[1], { t: 'rinomina', id: atts[2].id, name: 'Zia' })).error, 'capotavola');
  assert.ok((await send(table, atts[0], { t: 'rinomina', id: atts[2].id, name: 'Zia' })).ok);
  assert.equal(table.members[2].name, 'Zia');
  assert.equal((await send(table, atts[0], { t: 'rinomina', id: atts[2].id, name: 'merda' })).error, 'nome');
  assert.equal((await send(table, atts[0], { t: 'togli', id: atts[0].id })).error, 'persona', 'non toglie sé stesso');
  assert.ok((await send(table, atts[0], { t: 'togli', id: atts[1].id })).ok);
  assert.deepEqual(table.members.map((m) => m.name), ['Anna', 'Zia']);
});

test('reazioni: solo le dodici, una ogni tanto, spente dal capotavola', async () => {
  const { table, atts } = await seduti([{ name: 'Anna' }, { name: 'Bruno' }]);
  assert.equal((await send(table, atts[1], { t: 'reazione', r: 'ciao mamma' })).error, 'reazione');
  assert.ok((await send(table, atts[1], { t: 'reazione', r: 'bella' }, 5000)).changed);
  assert.equal((await send(table, atts[1], { t: 'reazione', r: 'applauso' }, 5500)).changed, false, 'troppo presto');
  await send(table, atts[0], { t: 'reazione', r: 'applauso' }, 5600);
  const tv = stateFor(table, { role: 'tv' }, { games });
  assert.deepEqual(tv.table.reazioniOra, [{ n: 1, id: atts[1].id, r: 'bella' }, { n: 2, id: atts[0].id, r: 'applauso' }]);
  assert.equal(tv.table.reazioni, true);
  assert.equal((await send(table, atts[1], { t: 'reazioni', si: false }, 6000)).error, 'capotavola');
  await send(table, atts[0], { t: 'reazioni', si: false }, 6000);
  assert.equal(stateFor(table, { role: 'tv' }, { games }).table.reazioni, false);
  assert.equal((await send(table, atts[1], { t: 'reazione', r: 'bella' }, 9000)).error, 'reazioni');
});

test('a fine partita il tavolo dice chi ha vinto (table.vinti)', async () => {
  const { table, atts } = await seduti([{ name: 'Anna' }]);
  const online = new Set([atts[0].id]);
  const s = (msg, now) => handle(table, atts[0], msg, { games, now, online });
  assert.ok((await s({ t: 'gioco', game: 'briscola' }, 2000)).ok);
  assert.ok((await s({ t: 'bot', level: 'facile' }, 2000)).ok);
  assert.ok((await s({ t: 'via' }, 2000)).ok);
  const imp = stateFor(table, atts[0], { games, online }).table.mescola?.impronta;
  if (imp) await s({ t: 'numero', impronta: imp, numero: '1'.repeat(31) + 'a' }, 2100);
  let now = 3000;
  for (let i = 0; i < 2000 && table.phase === 'partita'; i++){
    const st = stateFor(table, atts[0], { games, online });
    if (st.legal.length) await s({ t: 'mossa', action: st.legal[0] }, now);
    else tick(table, { games, now: (now += 5000) });
    now += 10;
  }
  assert.equal(table.phase, 'fine');
  const st = stateFor(table, atts[0], { games, online });
  assert.ok(Array.isArray(st.table.vinti));
  assert.ok(st.table.vinti.length <= 1, 'in due vince uno solo (o nessuno, se è patta)');
  for (const id of st.table.vinti) assert.equal(st.table.serata.voci.find((v) => v.id === id).n, 1, 'gli stessi della serata');
});
