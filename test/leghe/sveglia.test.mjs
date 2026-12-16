// La sveglia della lega (Durable Object «Lega»): come il tavolo (test/table/sveglia.test.mjs, incidenti del 5 e del
// 15/12/2026), mai nel passato, niente scritture uguali e una rete di sicurezza se suona troppo spesso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaLega, LEGA_LIMITI } from '../../packages/leghe/src/privata.js';
import { Lega, svegliaLega, SVEGLIA_LEGA } from '../../services/lega/src/durable.js';

const ORA = 1_800_000_000_000;
const nuova = (now = ORA) => creaLega({ code: 'AB23CD', nome: 'Sabato', giochi: ['briscola'], durata: 'sempre', adminHash: 'a'.repeat(64), adminNome: 'Anna', now });

function finto(lega){
  const dati = new Map([['lega', structuredClone(lega)]]);
  const conti = { put: 0, setAlarm: 0, deleteAlarm: 0 };
  const storage = {
    allarme: null,
    async get(k){ return structuredClone(dati.get(k)); },
    async put(k, v){ conti.put++; dati.set(k, structuredClone(v)); },
    async setAlarm(t){ conti.setAlarm++; storage.allarme = t; },
    async deleteAlarm(){ conti.deleteAlarm++; storage.allarme = null; },
    async deleteAll(){ dati.clear(); storage.allarme = null; },
  };
  return { ctx: { storage }, storage, conti, dati };
}
async function conOrologio(da, fn){
  const vero = Date.now; let ora = da;
  Date.now = () => ora;
  try { return await fn({ ora: () => ora, avanti: (ms) => { ora += ms; } }); } finally { Date.now = vero; }
}

test('svegliaLega: mai nel passato; null se la lega non ha un\'ora valida', () => {
  const l = nuova(ORA - 40 * 86_400_000);                      // edizione finita da giorni
  assert.ok(l.fine < ORA);
  assert.equal(svegliaLega(l, ORA), ORA + SVEGLIA_LEGA.minMs);
  assert.equal(svegliaLega(nuova(ORA), ORA), nuova(ORA).fine);
  assert.equal(svegliaLega({ ...l, fine: NaN }, ORA), null);
});

test('lega con l\'edizione scaduta: all\'allarme passa all\'edizione dopo e la sveglia va avanti, senza ripetersi', async () => {
  const l = nuova(ORA - 40 * 86_400_000);
  const { ctx, storage, conti } = finto(l);
  const obj = new Lega(ctx, {});
  storage.allarme = l.fine;
  const giri = await conOrologio(ORA, async ({ ora, avanti }) => {
    let n = 0;
    for (const fine = ora() + 3600_000; ora() < fine; avanti(39)) if (storage.allarme != null && storage.allarme <= ora()){ n++; await obj.alarm(); }
    return n;
  });
  assert.equal(giri, 1);
  assert.equal(conti.put, 1);
  assert.ok(storage.allarme > ORA + 3600_000);
});

test('allarme senza niente di nuovo: la lega non si riscrive e la sveglia non si rimette uguale', async () => {
  const l = nuova(ORA);
  const { ctx, storage, conti } = finto(l);
  const obj = new Lega(ctx, {});
  // dopo l'allarme non c'è più una sveglia in programma: si rimette una volta, poi un salvataggio uguale non la tocca
  await conOrologio(ORA + 1000, async () => { await obj.alarm(); await obj.save(); });
  assert.equal(conti.put, 0);
  assert.equal(conti.setAlarm, 1);
  assert.equal(storage.allarme, l.fine);
});

test('dati rovinati (nessuna ora valida): nessuna sveglia, invece di setAlarm(NaN)', async () => {
  const l = { ...nuova(ORA), stato: 'finita', ultima: NaN };
  const { ctx, storage, conti } = finto(l);
  const obj = new Lega(ctx, {});
  const warn = console.warn; const avvisi = []; console.warn = (m) => avvisi.push(m);
  try { await conOrologio(ORA, () => obj.alarm()); } finally { console.warn = warn; }
  assert.equal(conti.setAlarm, 0);
  assert.equal(storage.allarme, null);
  assert.equal(avvisi.length, 1);
});

test('rete di sicurezza: troppe sveglie in un minuto, la lega smette di riprogrammarsi e lo dice una volta', async () => {
  const l = nuova(ORA);
  const { ctx, storage, conti } = finto(l);
  const obj = new Lega(ctx, {});
  const warn = console.warn; const avvisi = []; console.warn = (m) => avvisi.push(m);
  try {
    await conOrologio(ORA, async ({ avanti }) => {
      for (let i = 0; i < 100; i++, avanti(100)) await obj.alarm();
    });
  } finally { console.warn = warn; }
  assert.equal(avvisi.length, 1);
  assert.equal(conti.deleteAlarm, 1);
  assert.equal(storage.allarme, null);
  assert.ok(LEGA_LIMITI.datiFermi > 0);
});
