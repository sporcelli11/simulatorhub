// La sveglia del tavolo (Durable Object «Table»): incidente del 15/12/2026. Un tavolo con una TV collegata da più di
// 6 ore aveva la chiusura per inattività nel passato e l'allarme ripartiva ogni 39 ms, scrivendo ogni volta nello
// storage (oltre 100.000 scritture in un giorno, il limite del piano gratuito di Cloudflare).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, prossimaSveglia, SVEGLIA, TABLE_LIMITS } from '../../services/table/src/table.js';
import { Table } from '../../services/table/src/durable.js';

const ORA = 1_800_000_000_000;

/** Un Durable Object finto: storage in memoria che conta le scritture, collegamenti dati dalla prova. */
function finto(table, sockets = []){
  const dati = new Map([['table', structuredClone(table)]]);
  const conti = { put: 0, setAlarm: 0, deleteAlarm: 0 };
  const storage = {
    allarme: null,
    async get(k){ return structuredClone(dati.get(k)); },
    async put(k, v){ conti.put++; dati.set(k, structuredClone(v)); },
    async setAlarm(t){ conti.setAlarm++; storage.allarme = t; },
    async deleteAlarm(){ conti.deleteAlarm++; storage.allarme = null; },
    async deleteAll(){ dati.clear(); storage.allarme = null; },
  };
  const ws = sockets.map((att) => ({ deserializeAttachment: () => att, send(){}, serializeAttachment(){} }));
  return { ctx: { storage, getWebSockets: () => ws }, storage, conti, dati };
}

/** Fa girare il tempo come Cloudflare: quando l'allarme è scaduto chiama alarm(). Restituisce quante volte. */
async function fai(t, storage, { da, per, passo }){
  const vero = Date.now;
  let ora = da, giri = 0;
  Date.now = () => ora;
  try {
    for (; ora < da + per; ora += passo){
      if (storage.allarme != null && storage.allarme <= ora){ giri++; await t.alarm(); }
    }
  } finally { Date.now = vero; }
  return giri;
}

test('prossimaSveglia: mai nel passato, anche con la chiusura scaduta o una mossa vecchia fuori partita', () => {
  const t = createTable('ABCDE', ORA - 7 * 3600 * 1000);   // fermo da 7 ore
  assert.equal(prossimaSveglia(t, ORA), ORA + SVEGLIA.ricontrolloMs);
  t.botAt = ORA - 5000;                                     // rimasta in salotto: tick() non la usa
  assert.equal(prossimaSveglia(t, ORA), ORA + SVEGLIA.ricontrolloMs);
  t.phase = 'partita';                                      // in partita una mossa in ritardo si fa, ma non subito
  assert.equal(prossimaSveglia(t, ORA), ORA + SVEGLIA.minMs);
  const nuovo = createTable('ABCDF', ORA);
  assert.equal(prossimaSveglia(nuovo, ORA), ORA + TABLE_LIMITS.idleTtlMs);
});

test('una TV accesa da sola: la sveglia non riparte a ripetizione, non riscrive il tavolo e dopo 30 minuti lo chiude', async () => {
  const { ctx, storage, conti, dati } = finto(createTable('ABCDE', ORA), [{ role: 'tv' }]);
  const t = new Table(ctx, {});
  storage.allarme = ORA;
  const giri = await fai(t, storage, { da: ORA, per: TABLE_LIMITS.soloTvMs - 1000, passo: 39 });
  assert.ok(giri <= 2, `giri: ${giri}`);
  assert.ok(conti.put <= 1, `scritture: ${conti.put}`);
  assert.ok(conti.setAlarm <= giri);
  assert.equal(storage.allarme, ORA + TABLE_LIMITS.soloTvMs);
  await fai(t, storage, { da: ORA + TABLE_LIMITS.soloTvMs, per: 1000, passo: 39 });
  assert.equal(dati.size, 0);
});

test('chiusura scaduta ma partite ancora da scrivere: il tavolo resta e la sveglia non riparte a ripetizione', async () => {
  const fermo = { ...createTable('ABCDE', ORA - 7 * 3600 * 1000), daScrivere: [{ id: 'x' }], scriviDopo: ORA + 24 * 3600 * 1000 };
  const { ctx, storage, conti, dati } = finto(fermo, [{ role: 'tv' }]);
  const t = new Table(ctx, {});
  storage.allarme = ORA;
  // un'ora e mezza come in produzione, con un controllo ogni 39 ms: prima erano più di 100.000 giri
  const giri = await fai(t, storage, { da: ORA, per: 90 * 60 * 1000, passo: 39 });
  assert.ok(giri <= 4, `giri: ${giri}`);
  assert.ok(conti.put <= 1, `scritture: ${conti.put}`);
  assert.equal(dati.size, 1);
});

test('un tavolo di prima della regola, fermo da più di 6 ore: si chiude alla prima sveglia', async () => {
  const fermo = createTable('ABCDE', ORA - 7 * 3600 * 1000);
  const { ctx, storage, dati } = finto(fermo, []);
  const t = new Table(ctx, {});
  storage.allarme = ORA;
  await fai(t, storage, { da: ORA, per: 1000, passo: 39 });
  assert.equal(dati.size, 0);
  assert.equal(storage.allarme, null);
});

test('rete di sicurezza: troppe sveglie in un minuto, il tavolo smette di riprogrammarsi e lo dice una volta', async () => {
  const fermo = createTable('ABCDE', ORA);
  const { ctx, storage, conti } = finto(fermo, [{ role: 'tv' }]);
  const t = new Table(ctx, {});
  const avvisi = [];
  const warn = console.warn, vero = Date.now;
  console.warn = (m) => avvisi.push(m);
  let ora = ORA;
  Date.now = () => ora;
  try {
    // sveglie chiamate a forza ogni 100 ms (come se il runtime le ripetesse): oltre la soglia il tavolo si ferma
    for (let i = 0; i < 300; i++, ora += 100) await t.alarm();
    assert.equal(avvisi.length, 1);
    assert.equal(storage.allarme, null);
    assert.equal(conti.deleteAlarm, 1);
    const messe = conti.setAlarm;
    for (let i = 0; i < 50; i++, ora += 100) await t.alarm();
    assert.equal(conti.setAlarm, messe, 'fermo: nessuna sveglia nuova');
    assert.equal(avvisi.length, 1, 'l\'avviso si scrive una volta sola');
    // arriva un messaggio: il tavolo riparte con la sveglia nel futuro
    t.attivo();
    await t.save();
    assert.ok(storage.allarme > ora);
  } finally { console.warn = warn; Date.now = vero; }
});
