// I tavoli dove nessuno gioca più si chiudono da soli (Sergio, 30/12/2026): services/table/src/table.js, chiusuraDi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, uscita, segnaPresenti, chiusuraDi, avvisaFermi, isExpired, prossimaSveglia, tick, wakeAt, TABLE_LIMITS as L } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const MIN = 60_000, key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
async function tavolo(nomi, game = null, bot = 0){
  const table = createTable('ABCDE', 0), atts = [];
  segnaPresenti(table, { now: 0 });
  for (const [i, name] of nomi.entries()){ const att = { role: 'p' }; await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now: 0 }); atts.push(att); }
  segnaPresenti(table, { telefoni: nomi.length, now: 0 });
  const fai = (i, msg, now) => handle(table, atts[i], msg, { games, now });
  if (game){ await fai(0, { t: 'gioco', game }, 0); for (let i = 0; i < bot; i++) await fai(0, { t: 'bot' }, 0); assert.ok((await fai(0, { t: 'via' }, 0)).ok); assert.equal(table.phase, 'partita'); }
  return { table, atts, fai };
}

test('i tempi: 5 minuti senza nessuno, 10 più 2 di avviso senza giocare, 20 più 2 nei giochi che vanno da soli', () => {
  assert.deepEqual([L.senzaNessunoMs, L.fermoMs, L.fermoLentoMs, L.avvisoMs, L.soloTvMs].map((x) => x / MIN), [5, 10, 20, 2, 30]);
});

test('nessun telefono collegato: il tavolo si chiude dopo 5 minuti; chi torna prima lo ritrova', async () => {
  const { table } = await tavolo(['Anna'], 'briscola', 1);
  segnaPresenti(table, { now: MIN });
  assert.equal(chiusuraDi(table), 6 * MIN);
  assert.equal(isExpired(table, 6 * MIN - 1, 0), false);
  segnaPresenti(table, { telefoni: 1, now: 5 * MIN });
  assert.equal(table.phase, 'partita');
  assert.ok(chiusuraDi(table) >= 12 * MIN);
  segnaPresenti(table, { now: 6 * MIN }); segnaPresenti(table, { now: 9 * MIN });
  assert.equal(isExpired(table, 11 * MIN, 0), true, 'conta da quando se n’è andato l’ultimo');
  assert.ok(prossimaSveglia(table, 7 * MIN) <= 11 * MIN);
});

test('da soli, pagina chiusa: la partita resta 5 minuti', async () => {
  const solo = await tavolo(['Anna'], 'briscola', 1);
  await uscita(solo.table, { key: key(0), quando: 'chiusa' }, { games, now: MIN });
  solo.table.botAt = solo.table.scade = null;
  assert.equal(wakeAt(solo.table, MIN), 6 * MIN);
});

test('telefoni collegati ma nessuno gioca: avviso dopo 10 minuti, chiusura dopo 12; le mosse del computer non contano', async () => {
  const { table, atts, fai } = await tavolo(['Anna', 'Bruno'], 'briscola');
  assert.equal(prossimaSveglia(table, 4 * MIN) <= 10 * MIN, true);
  table.scade = { ...table.scade, at: 9 * MIN };
  assert.equal(tick(table, { games, now: 9 * MIN }), true, 'il computer ha fatto la mossa di chi non giocava');
  assert.equal(avvisaFermi(table, 10 * MIN - 1), false);
  assert.equal(stateFor(table, atts[0], { games, now: 9 * MIN }).table.inattivo, undefined);
  assert.equal(avvisaFermi(table, 10 * MIN), true); assert.equal(avvisaFermi(table, 10 * MIN + 1), false, 'una volta sola');
  assert.equal(stateFor(table, atts[1], { games, now: 11 * MIN }).table.inattivo.restano, MIN);
  assert.equal(stateFor(table, { role: 'tv' }, { games, now: 11 * MIN }).table.inattivo.restano, MIN);
  assert.equal(isExpired(table, 12 * MIN, 2), true);
  // «Continua»: l'avviso va via da tutti e si riparte da capo
  assert.deepEqual(await fai(1, { t: 'qui' }, 11 * MIN), { ok: true, changed: true });
  assert.equal(stateFor(table, atts[0], { games, now: 11 * MIN }).table.inattivo, undefined);
  assert.equal(chiusuraDi(table), 23 * MIN);
});

test('il telefono che si ricollega da solo non conta come gioco, ma lascia almeno il tempo dell’avviso', async () => {
  const { table, fai } = await tavolo(['Anna']);
  await fai(0, { t: 'ciao', name: 'Anna', key: key(0) }, 9 * MIN);
  assert.equal(chiusuraDi(table), 12 * MIN);
  segnaPresenti(table, { now: 9 * MIN }); segnaPresenti(table, { telefoni: 1, now: 13 * MIN });
  assert.equal(chiusuraDi(table), 15 * MIN);
  // una persona nuova che si siede sì
  await handle(table, { role: 'p' }, { t: 'ciao', name: 'Bruno', key: key(1) }, { games, now: 14 * MIN });
  assert.equal(chiusuraDi(table), 26 * MIN);
});

test('i giochi che vanno avanti da soli hanno 20 minuti, e la fine della partita fa ripartire il tempo', async () => {
  const { table } = await tavolo(['Anna', 'Bruno'], 'tombola');
  assert.equal(table.lento, true);
  assert.equal(chiusuraDi(table), 22 * MIN);
  segnaPresenti(table, { tvs: 1, now: MIN });
  assert.equal(chiusuraDi(table), 31 * MIN, 'sulla TV la Tombola va avanti anche con i telefoni bloccati');
});

test('la TV: aspetta mezz’ora prima e dopo la partita; se si scollega restano 5 minuti', async () => {
  const { table } = await tavolo(['Anna']);
  segnaPresenti(table, { tvs: 1, now: 0 });
  assert.equal(chiusuraDi(table), 30 * MIN);
  segnaPresenti(table, { tvs: 1, now: 20 * MIN }); segnaPresenti(table, { now: 20 * MIN });
  assert.equal(chiusuraDi(table), 25 * MIN);
  const gioca = await tavolo(['Anna', 'Bruno'], 'briscola');
  segnaPresenti(gioca.table, { tvs: 1, now: 0 });
  assert.equal(chiusuraDi(gioca.table), 5 * MIN, 'in partita senza telefoni non gioca nessuno');
});

test('chi lascia il tavolo da solo lo libera in un minuto, il tempo di farne il tavolo della TV', async () => {
  const { table } = await tavolo(['Anna']);
  await uscita(table, { key: key(0), quando: 'ora' }, { games, now: 2 * MIN });
  segnaPresenti(table, { now: 2 * MIN });
  assert.equal(chiusuraDi(table), 3 * MIN);
});

test('il tavolo di casa e il giro di prova non hanno chi controlla: non si chiudono e non avvisano', async () => {
  const table = createTable('ABCDE', 0), att = { role: 'p' };
  await handle(table, att, { t: 'ciao', name: 'Anna', key: key(0) }, { games, now: 0 });
  assert.equal(chiusuraDi(table), null); assert.equal(avvisaFermi(table, 99 * MIN), false);
  assert.equal(stateFor(table, att, { games, now: 99 * MIN }).table.inattivo, undefined);
});
