// Le scelte salvate passano da tavolata.* (nome vecchio) a desco.* senza perdersi (apps/hub/src/chiavi.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migra } from '../../apps/hub/src/chiavi.js';

const spazio = (dati) => {
  const m = new Map(Object.entries(dati));
  return {
    get length(){ return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    tutto: () => Object.fromEntries(m),
  };
};

test('le chiavi tavolata.* diventano desco.* con lo stesso valore', () => {
  const s = spazio({ 'tavolata.nome': 'Anna', 'tavolata.seduto.ABCDE': '1', 'altro': 'x' });
  assert.equal(migra(s), 2);
  assert.deepEqual(s.tutto(), { 'altro': 'x', 'desco.nome': 'Anna', 'desco.seduto.ABCDE': '1' });
});

test('una chiave desco.* già scritta vince sulla vecchia, e la vecchia sparisce', () => {
  const s = spazio({ 'tavolata.nome': 'Vecchio', 'desco.nome': 'Nuovo' });
  migra(s);
  assert.deepEqual(s.tutto(), { 'desco.nome': 'Nuovo' });
});

test('senza spazio o con uno spazio che si rompe non succede niente', () => {
  assert.equal(migra(null), 0);
  assert.equal(migra({ get length(){ throw new Error('privata'); } }), 0);
});

test('nessuna chiave tavolata. resta nel codice del sito, tranne la migrazione', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('../../apps/hub/src/', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'chiavi.js')){
    assert.ok(!/['`]tavolata\./.test(readFileSync(new URL(f, dir), 'utf8')), `${f} usa ancora una chiave tavolata.`);
  }
});
