// Tempo per mossa (fase 10): la scelta nel foglio delle regole e la clessidra con i secondi in partita.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tempoHTML, TEMPO_NOMI } from '../../apps/hub/src/regole.js';
import { tempoMossa } from '../../apps/hub/src/partita.js';
import { TEMPI_MOSSA } from '../../services/table/src/table.js';

test('tempo: tre pillole, «Senza fretta» scelta per base, la nota solo quando è acceso', () => {
  assert.deepEqual(Object.keys(TEMPO_NOMI).map(Number), [...TEMPI_MOSSA], 'gli stessi valori del tavolo');
  const spento = tempoHTML();
  assert.match(spento, /aria-checked="true" data-act="tempo" data-val="0"/);
  assert.match(spento, /Tempo per mossa/);
  assert.match(spento, /30 secondi/);
  assert.match(spento, /1 minuto/);
  assert.doesNotMatch(spento, /class="nota"/);
  const acceso = tempoHTML(30);
  assert.match(acceso, /aria-checked="true" data-act="tempo" data-val="30"/);
  assert.match(acceso, /il computer fa una mossa al posto tuo/);
});

test('tempo: in partita la clessidra con i secondi che restano, solo se il tavolo dice una scadenza', () => {
  const st = (scade) => ({ ricevuto: Date.now(), table: { phase: 'partita', ...(scade ? { scade } : {}) } });
  assert.equal(tempoMossa(st(null)), '');
  assert.equal(tempoMossa({ ricevuto: Date.now(), table: { phase: 'fine', scade: { seat: 0, restano: 5000 } } }), '');
  const h = tempoMossa(st({ seat: 1, restano: 27000 }));
  assert.match(h, /class="tempo-mossa" data-fine="\d+" role="timer" aria-label="Secondi per la mossa"/);
  assert.match(h, /<b>27<\/b>/);
  assert.match(tempoMossa(st({ seat: 1, restano: 9000 })), /class="tempo-mossa poco"/, 'negli ultimi dieci secondi cambia tono');
  assert.match(tempoMossa(st({ seat: 1, restano: 0 })), /<b>0<\/b>/);
  assert.match(tempoMossa(st({ seat: 1, restano: 27000 }), { voce: false }), /aria-hidden="true"/, 'sulla TV sta nella riga del momento');
});
