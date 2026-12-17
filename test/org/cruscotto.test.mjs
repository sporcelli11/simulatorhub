// Il cruscotto dell'organizzazione deve dire il vero: le attività dei dipartimenti sono coerenti
// (stati e fasi noti, dipendenze che esistono, risultati che esistono davvero) e la pagina le mostra tutte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leggiDipartimenti, controlla, riepilogo, pagina } from '../../tools/org/cruscotto.mjs';

test('le attività dei dipartimenti sono coerenti', () => {
  const dip = leggiDipartimenti();
  assert.ok(dip.length >= 6, 'ci sono i cinque dipartimenti e il coordinamento');
  assert.deepEqual(controlla(dip), []);
});

test('il controllo trova una dipendenza che non esiste e un risultato che manca', () => {
  const dip = [{ file: 'x.json', dipartimento: 'X', sigla: 'X', responsabile: 'r', specialisti: [], attivita: [
    { id: 'X-1', titolo: 't', fase: 'lancio', priorita: 'alta', stato: 'fatta', scadenza: '2026-12-17', dipende: ['Y-9'], risultato: 'docs/non-esiste.md' },
    { id: 'X-2', titolo: 't', fase: 'lancio', priorita: 'alta', stato: 'bloccata', scadenza: '2026-12-17', dipende: [] },
  ] }];
  const e = controlla(dip).join('\n');
  assert.match(e, /Y-9, che non esiste/);
  assert.match(e, /non-esiste\.md non esiste/);
  assert.match(e, /X-2: bloccata senza la nota/);
});

test('la pagina mostra ogni attività e la percentuale del lancio', () => {
  const dip = leggiDipartimenti();
  const r = riepilogo(dip);
  const html = pagina(dip, [], []);
  for (const a of r.tutte) assert.ok(html.includes(`>${a.id}<`), `manca ${a.id}`);
  assert.ok(html.includes(`${r.pronto}%`));
  assert.ok(!/—/.test(html), 'niente trattino lungo');
});
