// Impostazioni del sito dalla console (backoffice, fase 6): valori ammessi e controllo delle migrazioni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { IMPOSTAZIONI, valoreValido, pubbliche } from '../../services/api/src/impostazioni.js';
import { ULTIMA_MIGRAZIONE } from '../../services/api/src/admin/impostazioni.js';

test('impostazioni: si-no solo booleani, testo pulito e corto, chiavi sconosciute no', () => {
  assert.equal(valoreValido('manutenzione', true), true);
  assert.equal(valoreValido('manutenzione', 'sì'), undefined);
  assert.equal(valoreValido('avviso', '  Stasera   torneo  '), 'Stasera torneo');
  assert.equal(valoreValido('avviso', '<b>no</b>'), undefined);
  assert.equal(valoreValido('avviso', 'x'.repeat(161)), undefined);
  assert.equal(valoreValido('avviso', ''), '');
  assert.equal(valoreValido('altro', true), undefined);
  assert.deepEqual(Object.keys(pubbliche({ manutenzione: true, avviso: 'a', registrazioni: false })), ['manutenzione', 'avviso'], 'le registrazioni non si dicono al sito');
  assert.deepEqual(Object.keys(IMPOSTAZIONI), ['manutenzione', 'avviso', 'registrazioni']);
});

test('lo stato dei servizi conosce l’ultima migrazione della cartella', () => {
  const ultima = readdirSync(new URL('../../services/db/migrations/', import.meta.url)).filter((f) => /^\d{4}_.+\.js$/.test(f)).sort().at(-1).replace(/\.js$/, '');
  assert.equal(ULTIMA_MIGRAZIONE, ultima, 'aggiungi la migrazione nuova a MIGRAZIONI di services/api/src/admin/impostazioni.js');
});
