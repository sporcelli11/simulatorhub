// Il giocatore senza account (piano «Ora»): animali, colori, filtro dei nomi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMALI, animaleValido, coloreValido, coloreLibero } from '../../packages/giocatore/src/avatar.js';
import { nomeOffensivo } from '../../packages/giocatore/src/nomi.js';
import { animaleSVG, disegnoAnimale } from '../../apps/hub/src/animali.js';

test('24 animali, tutti disegnati, id unici', () => {
  assert.equal(ANIMALI.length, 24);
  assert.equal(new Set(ANIMALI.map((a) => a.id)).size, 24);
  for (const a of ANIMALI){
    assert.ok(disegnoAnimale(a.id).length > 50, a.id);
    assert.match(animaleSVG(a.id), /^<svg class="animale" viewBox="0 0 100 100" aria-hidden="true"/);
  }
  assert.equal(animaleSVG('drago'), '');
});

test('il tavolo tiene solo animali e colori noti', () => {
  assert.equal(animaleValido('volpe'), 'volpe');
  assert.equal(animaleValido('<img>'), null);
  assert.equal(animaleValido(3), null);
  assert.equal(coloreValido(4), 4);
  assert.equal(coloreValido(9), null);
  assert.equal(coloreValido('2'), null);
});

test('il colore scelto se è libero, altrimenti il primo libero', () => {
  assert.equal(coloreLibero([], 5), 5);
  assert.equal(coloreLibero([5], 5), 1);
  assert.equal(coloreLibero([1, 2], null), 3);
  assert.equal(coloreLibero([1, 2, 3, 4, 5, 6, 7, 8], 2), 1);
});

test('i nomi offensivi si fermano, i cognomi e i nomi comuni passano', () => {
  for (const n of ['Cazzo', 'c4zz0', 's t r o n z o', 'STRONZETTO', 'Merdaccia', 'porco dio', 'Vaffanculo', 'fuuuck'])
    assert.equal(nomeOffensivo(n), true, n);
  for (const n of ['Nonna', 'Zio Pino', 'Anna la Volpe', 'Cazzaniga', 'Troiano', 'Penelope', 'Monaco', 'Segala', 'Dionisio', 'Culotta', 'Papà'])
    assert.equal(nomeOffensivo(n), false, n);
});
