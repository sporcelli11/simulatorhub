// Computer al posto di chi manca (G13): la scelta nel foglio delle regole e l'etichetta sul posto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sostitutoHTML } from '../../apps/hub/src/regole.js';
import { segniPosto, tocca, testoVisibile } from '../../apps/hub/src/frasi.js';

test('sostituto: due pillole, «Aspettiamo» scelta per base, la nota solo quando è accesa', () => {
  const spento = sostitutoHTML();
  assert.match(spento, /aria-checked="true" data-act="sostituto" data-val="no"/);
  assert.match(spento, /Se qualcuno si scollega/);
  assert.match(spento, /Gioca il computer dopo 1 minuto/);
  assert.doesNotMatch(spento, /class="nota"/);
  const acceso = sostitutoHTML(true);
  assert.match(acceso, /aria-checked="true" data-act="sostituto" data-val="si"/);
  assert.match(acceso, /riprende subito il suo posto/);
});

test('sostituto: sul posto «Computer al posto di Bruno», con la parola sempre scritta; altrimenti «Scollegato»', () => {
  const st = (sost) => ({ me: { seat: 0 }, table: { members: [{ id: 'g1', name: 'Anna', seat: 0, on: true }, { id: 'g2', name: 'Bruno', seat: 1, on: false, bot: null, ...(sost ? { sost: true } : {}) }] } });
  assert.equal(testoVisibile(segniPosto(st(true), 1)), 'Computer al posto di Bruno');
  assert.equal(testoVisibile(segniPosto(st(false), 1)), 'Scollegato');
  assert.match(testoVisibile(tocca(st(true), 1)), /Tocca a Bruno Computer al posto di Bruno/);
  const nomeStrano = { table: { members: [{ name: '<b>x', seat: 0, on: false, sost: true }] } };
  assert.doesNotMatch(segniPosto(nomeStrano, 0), /<b>/);
});
