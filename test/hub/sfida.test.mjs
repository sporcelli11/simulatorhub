// G14 · sfida del giorno e codice dell'ospite (packages/giocatore/src/sfida.js): funzioni pure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { giornoDi, giocoSfida, semeSfida, hashOspite, isGiorno, GIOCHI_SFIDA } from '../../packages/giocatore/src/sfida.js';
import { hashKey } from '../../services/table/src/table.js';

test('il giorno è quello italiano: a mezzanotte di Roma cambia, non a mezzanotte UTC', () => {
  assert.equal(giornoDi(Date.parse('2026-12-09T22:59:00Z')), '2026-12-09');
  assert.equal(giornoDi(Date.parse('2026-12-09T23:01:00Z')), '2026-12-10');
  assert.equal(giornoDi(Date.parse('2026-07-01T21:59:00Z')), '2026-07-01');   // ora legale
  assert.equal(giornoDi(Date.parse('2026-07-01T22:01:00Z')), '2026-07-02');
  assert.ok(isGiorno('2026-12-09'));
  assert.ok(!isGiorno('ieri') && !isGiorno('2026-13-40') && !isGiorno(null));
});

test('un gioco al giorno, a turno; seme di 32 cifre che cambia con il giorno e con il segreto', () => {
  const giorni = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];
  const giochi = giorni.map(giocoSfida);
  assert.deepEqual(new Set(giochi.slice(0, 4)), new Set(GIOCHI_SFIDA));
  assert.equal(giochi[4], giochi[0]);
  assert.match(semeSfida('2026-12-09', 's'), /^[0-9a-f]{32}$/);
  assert.notEqual(semeSfida('2026-12-09', 's'), semeSfida('2026-12-10', 's'));
  assert.notEqual(semeSfida('2026-12-09', 's'), semeSfida('2026-12-09', 't'));
});

test('codice dell\'ospite: SHA-256 con il suo prefisso, diverso dall\'impronta del tavolo e delle leghe', async () => {
  const k = 'ab'.repeat(16);
  assert.equal(hashOspite(k), createHash('sha256').update(`desco-ospite-v1:${k}`).digest('hex'));
  assert.notEqual(hashOspite(k), await hashKey(k));
});
