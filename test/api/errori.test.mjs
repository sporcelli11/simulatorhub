// Errori per la console: il testo si ripulisce prima di salvarlo (backoffice, fase 7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ripulisci, percorsoSenzaCodici, voceErrore } from '../../services/api/src/errori.js';

test('ripulisci: niente email, parametri, codici lunghi, numeri lunghi, codici dei tavoli', () => {
  const t = ripulisci('Errore per anna.b@esempio.it in https://desco.games/t/ABCDE?nome=Anna&x=1 sessione abcdefghijklmnopqrstuvwxyz123 numero 3471234567');
  assert.doesNotMatch(t, /anna|nome=|abcdefghij|3471234567|ABCDE/i);
  assert.match(t, /\[email\]/); assert.match(t, /https:\/\/desco\.games\/t\/\[tavolo\]/);
  assert.equal(ripulisci('a'.repeat(500)).length <= 300, true);
  assert.equal(ripulisci('riga\nnuova\ttab'), 'riga nuova tab');
});

test('percorso senza codici e voce con impronta stabile', async () => {
  assert.equal(percorsoSenzaCodici('/api/admin/utenti/AbCdEfGhIjKlMnOp/dati'), '/api/admin/utenti/:id/dati');
  assert.equal(percorsoSenzaCodici('/t/QWERT'), '/t/:id');
  assert.equal(percorsoSenzaCodici('/api/admin/errori/42'), '/api/admin/errori/:id');
  const a = await voceErrore({ tipo: 'server', messaggio: 'boom per x@y.it', dove: '/api/x' });
  const b = await voceErrore({ tipo: 'server', messaggio: 'boom per z@w.it', dove: '/api/x' });
  assert.equal(a.fingerprint, b.fingerprint, 'stesso errore con email diverse: una riga sola');
  assert.match(a.fingerprint, /^[0-9a-f]{32}$/);
  assert.equal(await voceErrore({ tipo: 'altro', messaggio: 'x' }), null);
  assert.equal(await voceErrore({ tipo: 'server', messaggio: '   ' }), null);
});
