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
  assert.deepEqual(Object.keys(pubbliche({ manutenzione: true, avviso: 'a', registrazioni: false, annuncio: null })), ['manutenzione', 'avviso', 'annuncio'], 'le registrazioni non si dicono al sito');
  assert.deepEqual(Object.keys(IMPOSTAZIONI), ['manutenzione', 'avviso', 'registrazioni', 'annuncio']);
});

test('annuncio: titolo obbligatorio, testi puliti, immagine e gioco nel formato giusto, giorni in ordine; si vede solo fra «dal» e «al»', () => {
  const buono = { titolo: '  Tombola  di Natale ', testo: 'Stasera alle 21', immagine: 'a'.repeat(24), gioco: 'tombola', dal: '2026-12-20', al: '2026-12-26' };
  assert.deepEqual(valoreValido('annuncio', buono), { ...buono, titolo: 'Tombola di Natale' });
  assert.equal(valoreValido('annuncio', null), null);
  for (const male of [{}, { titolo: '' }, { titolo: '<b>x</b>' }, { titolo: 'x'.repeat(61) }, { titolo: 'x', immagine: 'nope' }, { titolo: 'x', gioco: 'Tombola!' },
    { titolo: 'x', dal: '20/12/2026' }, { titolo: 'x', dal: '2026-12-26', al: '2026-12-20' }, { titolo: 'x', altro: 1 }, 'testo', []])
    assert.equal(valoreValido('annuncio', male), undefined, JSON.stringify(male));
  const a = valoreValido('annuncio', buono), v = { manutenzione: false, avviso: '', registrazioni: true, annuncio: a };
  assert.equal(pubbliche(v, new Date('2026-12-19T22:59:00Z')).annuncio, null, 'il 19 sera in Italia non c’è ancora');
  assert.deepEqual(pubbliche(v, new Date('2026-12-19T23:01:00Z')).annuncio, a, 'a mezzanotte italiana del 20 c’è');
  assert.equal(pubbliche(v, new Date('2026-12-26T23:30:00Z')).annuncio, null, 'il 27 non c’è più');
});

test('lo stato dei servizi conosce l’ultima migrazione della cartella', () => {
  const ultima = readdirSync(new URL('../../services/db/migrations/', import.meta.url)).filter((f) => /^\d{4}_.+\.js$/.test(f)).sort().at(-1).replace(/\.js$/, '');
  assert.equal(ULTIMA_MIGRAZIONE, ultima, 'aggiungi la migrazione nuova a MIGRAZIONI di services/api/src/admin/impostazioni.js');
});
