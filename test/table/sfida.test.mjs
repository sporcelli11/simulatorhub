// G14 · sfida del giorno al tavolo (services/table/src/table.js): da soli, gioco, regole e computer del giorno, seme
// del giorno al via (senza numeri dei telefoni), giorno nella partita in coda e nella vista; non si cambia niente.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';
import { giornoDi, giocoSfida, semeSfida } from '../../packages/giocatore/src/sfida.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');

test('la sfida si apre solo da soli; poi non si cambiano computer, gioco o regole e non entra nessuno', async () => {
  const now = Date.now();
  const t = createTable('ABCDF', now);
  const a = { role: 'p' }, b = { role: 'p' };
  await handle(t, a, { t: 'ciao', name: 'Anna', key: key(1) }, { games, now });
  await handle(t, b, { t: 'ciao', name: 'Bea', key: key(2) }, { games, now });
  assert.equal((await handle(t, a, { t: 'sfida' }, { games, now })).ok, false, 'con due persone no');

  const c = createTable('ABCDG', now);
  await handle(c, a, { t: 'ciao', name: 'Anna', key: key(1) }, { games, now });
  assert.ok((await handle(c, a, { t: 'sfida' }, { games, now })).ok);
  assert.equal(c.game, giocoSfida(giornoDi(now)));
  assert.deepEqual(c.members.filter((m) => m.bot).map((m) => m.bot), ['normale']);
  assert.equal(stateFor(c, a, { games }).table.sfida, giornoDi(now));
  for (const msg of [{ t: 'bot', level: 'bravo' }, { t: 'gioco', game: 'scopone' }, { t: 'via-bot' }]){
    const r = await handle(c, a, msg, { games, now });
    assert.equal(r.ok, false, msg.t);
    assert.match(r.msg, /sfida del giorno/);
  }
  const r = await handle(c, { role: 'p' }, { t: 'ciao', name: 'Bea', key: key(2) }, { games, now });
  assert.equal(r.ok, false, 'nessuno si siede alla sfida');

  // il via: seme del giorno, nessuna attesa dei numeri; a fine partita il giorno è nella coda e nella vista
  await handle(c, a, { t: 'via' }, { games, now: now + 10 });
  assert.equal(c.phase, 'partita');
  assert.equal(c.sigillo.seme, semeSfida(giornoDi(now), ''));
  assert.deepEqual(c.sigillo.numeri, []);
  let guard = 0;
  while (c.phase === 'partita'){
    const s = stateFor(c, a, { games });
    if (s.legal.length) await handle(c, a, { t: 'mossa', action: s.legal[0] }, { games, now: now + 20 });
    if (c.botAt != null) tick(c, { games, now: c.botAt });
    assert.ok(++guard < 2000);
  }
  assert.equal(c.phase, 'fine');
  {
    assert.equal(stateFor(c, a, { games }).table.sfida, giornoDi(now), 'alla fine il telefono sa che era la sfida');
    assert.equal(c.sfida, null, 'finita la partita la sfida si chiude: dopo si gioca normale');
    assert.ok((await handle(c, a, { t: 'bot', level: 'bravo' }, { games, now: now + 30 })).ok);
  }
});

test('con il segreto il seme cambia; un tavolo normale non ha la sfida', async () => {
  const now = Date.now();
  const c = createTable('ABCDH', now), a = { role: 'p' };
  await handle(c, a, { t: 'ciao', name: 'Anna', key: key(1) }, { games, now });
  await handle(c, a, { t: 'sfida' }, { games, now });
  await handle(c, a, { t: 'via' }, { games, now, segretoSfida: 'segreto-del-server' });
  assert.equal(c.sigillo.seme, semeSfida(giornoDi(now), 'segreto-del-server'));
  const d = createTable('ABCDJ', now);
  await handle(d, a, { t: 'ciao', name: 'Anna', key: key(1) }, { games, now });
  await handle(d, a, { t: 'gioco', game: 'briscola' }, { games, now });
  assert.equal(stateFor(d, a, { games }).table.sfida, undefined);
});
