// «Com'è andata?» a fine partita: la frase si ripulisce; il telefono chiede solo ogni tanto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ripulisciFrase, OPINIONE } from '../../services/api/src/opinioni.js';
import { daChiedere, OGNI_MS } from '../../apps/hub/src/opinione.js';
import { ricordo } from '../../apps/hub/src/store.js';

test('frase: niente email, telefoni, indirizzi, codici lunghi e segni < >; le parole in maiuscolo restano', () => {
  const t = ripulisciFrase('BELLO! Scrivetemi a anna.b@esempio.it o al +39 347 123 4567, vedi https://x.it/a?b=1 <b>ciao</b> abcdefghijklmnopqrstuvwxyz');
  assert.match(t, /^BELLO!/);
  assert.doesNotMatch(t, /anna|347|x\.it|<|abcdefghij/);
  assert.match(t, /\[email\].*\[numero\].*\[indirizzo\]/);
  assert.equal(ripulisciFrase('ciao '.repeat(100)).length, 300);
  assert.equal(ripulisciFrase('Ho vinto 3 a 2'), 'Ho vinto 3 a 2', 'i numeri piccoli restano');
  assert.equal(OPINIONE.safeParse({ voto: 'forse' }).success, false);
  assert.equal(OPINIONE.safeParse({ voto: 'su', nome: 'Anna' }).success, false, 'niente nome');
});

test('il telefono chiede una partita su tre, al massimo ogni tre giorni, mai sulla TV né nel giro di prova', () => {
  ricordo.set('desco.opinione', null);
  assert.equal(daChiedere({ caso: 0.1, ora: 1e12 }), true);
  assert.equal(daChiedere({ caso: 0.5, ora: 1e12 }), false);
  assert.equal(daChiedere({ caso: 0.1, tv: true }), false);
  assert.equal(daChiedere({ caso: 0.1, prova: true }), false);
  assert.equal(daChiedere({ caso: 0.1, ora: 1e12, automatico: true }), false, 'non nelle prove nel browser');
  ricordo.set('desco.opinione', String(1e12));
  assert.equal(daChiedere({ caso: 0, ora: 1e12 + OGNI_MS - 1 }), false);
  assert.equal(daChiedere({ caso: 0, ora: 1e12 + OGNI_MS }), true);
  ricordo.set('desco.opinione', null);
});
