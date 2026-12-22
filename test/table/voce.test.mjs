// Il ritmo dei numeri della Tombola, la pausa e la voce narrante al tavolo (22/12/2026): messaggi passo, pausa, audio, prova-voce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, tick, stateFor, presence, wakeAt, riprendiDaSola, TABLE_LIMITS } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';
import { durataNumero, RESPIRO_MS } from '../../games/tombola/voce.js';

const chiave = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
async function tavolo({ game = 'tombola', via = true, prima = [], ritmo = null } = {}){
  const table = createTable('ABCDE', 1000), atts = [];
  for (let i = 0; i < 2; i++){ const att = { role: 'p' }; assert.ok((await handle(table, att, { t: 'ciao', name: ['Anna', 'Bruno'][i], key: chiave(i) }, { games, now: 1000 })).ok); atts.push(att); }
  const tutti = new Set(atts.map((a) => a.id)), o = (now = 1000) => ({ games, now, online: tutti });
  const manda = (i, msg, now) => handle(table, atts[i], msg, o(now));
  assert.ok((await manda(0, { t: 'gioco', game, options: game === 'tombola' ? { smorfia: 'numeri' } : {} })).ok);
  if (ritmo) await manda(0, { t: 'ritmo', ritmo });
  for (const m of prima) assert.ok((await manda(0, m)).ok, m.t);
  if (via){
    await manda(0, { t: 'via' });
    for (const [i] of atts.entries()) await manda(i, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) });
    presence(table, tutti, 1000); assert.equal(table.phase, 'partita');
  }
  return { table, atts, tutti, manda, vedi: (i, now) => stateFor(table, i == null ? { role: 'tv' } : atts[i], { games, now, online: tutti, tvs: 1 }).table };
}
const senzaVoce = { t: 'audio', audio: { voce: false } };
const premiOra = (t) => t.match.state.prizes.some((p) => p.draw === t.match.state.drawnCount);

test('il passo si sceglie prima della partita, vale per ogni numero, e lo vedono tutti; il ritmo calmo non lo raddoppia', async () => {
  for (const passo of [3, 5, 8, 10, 15, 20, 37]){
    const x = await tavolo({ prima: [senzaVoce, { t: 'passo', passo }], ritmo: 'calmo' });
    assert.equal(wakeAt(x.table, 1000), 5000, 'il primo dopo 4 secondi');
    tick(x.table, { games, now: 5000 });
    assert.equal(wakeAt(x.table, 5000), 5000 + passo * 1000, `${passo}`);
    assert.deepEqual([x.vedi(null, 6000).passo, x.vedi(null, 6000).prossimo, x.vedi(1, 6000).ritmo], [passo, passo * 1000 - 1000, 'normale']);
  }
});

test('solo il capotavola, solo da 3 a 60 secondi interi, solo nei giochi che lo hanno', async () => {
  const x = await tavolo();
  for (const passo of [2, 61, 5.5, '8', null]) assert.equal((await x.manda(0, { t: 'passo', passo })).ok, false, String(passo));
  for (const m of [{ t: 'passo', passo: 5 }, { t: 'pausa', si: true }, { t: 'audio', audio: { volume: 10 } }, { t: 'prova-voce' }]) assert.equal((await x.manda(1, m)).error, 'capotavola', m.t);
  const b = await tavolo({ game: 'briscola' });
  assert.equal((await b.manda(0, { t: 'passo', passo: 5 })).ok, false); assert.equal((await b.manda(0, { t: 'pausa', si: true })).ok, false);
  assert.equal(b.vedi(0, 1000).passo, undefined); assert.equal(b.vedi(0, 1000).audio.voce, true);
});

test('cambiato durante la partita vale già per il numero che si aspetta, ma non ne fa uscire uno di colpo', async () => {
  const x = await tavolo({ prima: [senzaVoce, { t: 'passo', passo: 20 }] });
  tick(x.table, { games, now: 5000 });
  await x.manda(0, { t: 'passo', passo: 10 }, 7000); assert.equal(x.table.auto.at, 15000, 'conta da quando è uscito il numero');
  await x.manda(0, { t: 'passo', passo: 3 }, 12000); assert.equal(x.table.auto.at, 12000 + TABLE_LIMITS.ritoccoMs);
  await x.manda(0, { t: 'passo', passo: 15 }, 12500); assert.equal(x.table.auto.at, 20000);
});

test('pausa: nessun numero esce, neanche dopo ore o se il tavolo si ricarica; si riprende da dove si era', async () => {
  const x = await tavolo({ prima: [senzaVoce, { t: 'passo', passo: 10 }] });
  tick(x.table, { games, now: 5000 });
  assert.ok((await x.manda(0, { t: 'pausa', si: true }, 7000)).ok);
  assert.equal(x.vedi(null, 7000).fermo, true); assert.equal(x.vedi(null, 7000).prossimo, undefined);
  tick(x.table, { games, now: 3600000 }); assert.equal(riprendiDaSola(x.table, { games, now: 3600000 }), false);
  presence(x.table, new Set(), 3600000); presence(x.table, x.tutti, 3600100);
  await x.manda(0, { t: 'passo', passo: 5 }, 3600200); await x.manda(0, { t: 'audio', audio: { volume: 50 } }, 3600300);
  assert.equal(x.table.auto, null); assert.equal(x.table.match.state.drawnCount, 1);
  assert.equal((await x.manda(0, { t: 'pausa', si: true }, 3600400)).changed, false, 'due volte non cambia niente');
  await x.manda(0, { t: 'passo', passo: 10 }, 3600500);
  await x.manda(0, { t: 'pausa', si: false }, 3601000);
  assert.equal(x.table.auto.at, 3601000 + 8000, 'mancavano 8 secondi'); assert.equal(x.vedi(1, 3601000).fermo, undefined);
  // vicino al numero dopo: almeno 3 secondi per rimettersi a guardare
  await x.manda(0, { t: 'pausa', si: true }, 3608900); await x.manda(0, { t: 'pausa', si: false }, 3700000);
  assert.equal(x.table.auto.at, 3700000 + TABLE_LIMITS.ripresaMs);
  tick(x.table, { games, now: 3703000 }); assert.equal(x.table.match.state.drawnCount, 2);
});

test('una partita intera a 3 secondi con la voce: ogni numero esce dopo che la chiamata di quello prima è finita', async () => {
  const x = await tavolo({ prima: [{ t: 'passo', passo: 3 }] });
  let now = 1000, n = 0;
  while (x.table.phase === 'partita' && n++ < 95){
    const prima = now, ultimo = x.table.match.state.bag[x.table.match.state.drawnCount - 1], premio = premiOra(x.table);
    now = wakeAt(x.table, now); tick(x.table, { games, now });
    if (ultimo) assert.ok(now - prima >= durataNumero(ultimo) + RESPIRO_MS + (premio ? 2000 : 0), `dopo il ${ultimo}`);
  }
  assert.equal(x.table.phase, 'fine');
});

test('voce e volumi: li sente tutto il tavolo, restano per la partita dopo, e la voce è una scelta di ogni gioco', async () => {
  const x = await tavolo({ via: false });
  assert.deepEqual(x.vedi(null, 1000).audio, { voce: true, livello: 'normale', volume: 90, effetti: 40, stile: 'casa' });
  await x.manda(0, { t: 'audio', audio: { volume: 60, effetti: 20 } }); await x.manda(0, { t: 'audio', audio: { voce: false } });
  assert.deepEqual(x.vedi(1, 1000).audio, { voce: false, livello: 'normale', volume: 60, effetti: 20, stile: 'casa' });
  assert.equal((await x.manda(0, { t: 'audio', audio: { volume: 200 } })).ok, false);
  await x.manda(0, { t: 'gioco', game: 'scopa' });
  assert.deepEqual([x.vedi(null, 1000).audio.voce, x.vedi(null, 1000).audio.volume], [true, 60]);
  await x.manda(0, { t: 'gioco', game: 'tombola' }); assert.equal(x.vedi(null, 1000).audio.voce, false);
});

test('«Ascolta»: conta le prove, una ogni secondo e mezzo', async () => {
  const x = await tavolo({ via: false });
  await x.manda(0, { t: 'prova-voce' }, 2000); assert.equal(x.vedi(null, 2000).provaVoce, 1);
  await x.manda(0, { t: 'prova-voce' }, 2500); assert.equal(x.vedi(null, 2500).provaVoce, 1);
  await x.manda(0, { t: 'prova-voce' }, 4000); assert.equal(x.vedi(null, 4000).provaVoce, 2);
});
