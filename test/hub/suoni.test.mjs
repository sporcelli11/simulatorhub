// Suoni e voce (scelta D10, revisione UX del 06/12): spenti di base, nessun errore se il browser non li ha, la nota di «tocca a te»
// solo sul passaggio del turno, la voce dei numeri in italiano.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suona, leggi, SUONI } from '../../apps/hub/src/suoni.js';
import { avvisoTurno, TITOLO_TURNO } from '../../apps/hub/src/turno.js';

/** Un AudioContext finto che conta le note. */
function audioFinto(){
  const note = [];
  class Contesto {
    constructor(){ this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator(){ const o = { type: '', frequency: { setValueAtTime(f){ note.push(f); } }, connect(){}, start(){}, stop(){} }; return o; }
    createGain(){ return { gain: { setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} }; }
    resume(){}
  }
  return { Contesto, note };
}

test('suoni: tre suoni, spenti non partono, accesi suonano le loro note', () => {
  assert.deepEqual(Object.keys(SUONI), ['carta', 'turno', 'fine']);
  const { Contesto, note } = audioFinto();
  globalThis.AudioContext = Contesto;
  try {
    assert.equal(suona('turno', () => false), false, 'spenti: niente');
    assert.equal(note.length, 0);
    assert.equal(suona('inesistente', () => true), false);
    assert.equal(suona('turno', () => true), true);
    assert.deepEqual(note, [660, 880], 'due note che salgono');
    note.length = 0;
    assert.equal(suona('fine', () => true), true);
    assert.equal(note.length, 3);
  } finally { delete globalThis.AudioContext; }
});

test('suoni: senza audio nel browser non succede niente (nessun errore)', () => {
  delete globalThis.AudioContext; delete globalThis.webkitAudioContext;
  // il contesto si crea una volta sola: qui ce n'è già uno dalla prova di sopra, quindi la prova vera è «non lancia»
  assert.doesNotThrow(() => suona('carta', () => true));
});

test('voce: legge il numero in italiano; senza sintesi vocale non fa niente', () => {
  const dette = [];
  const sintesi = { cancel(){ dette.push('cancel'); }, speak(f){ dette.push(`${f.testo}|${f.lang}|${f.volume}`); } };
  class Frase { constructor(t){ this.testo = t; } }
  assert.equal(leggi(47, { sintesi, Frase, volume: .5 }), true);
  assert.deepEqual(dette, ['cancel', '47|it-IT|0.5']);
  assert.equal(leggi(47, { sintesi: null }), false);
  assert.equal(leggi('', { sintesi, Frase }), false);
});

test('turno: la nota parte solo sul passaggio del turno, non a ogni disegno e non contro il computer', () => {
  const doc = { title: '' };
  let note = 0;
  const a = avvisoTurno({ doc, nav: {}, media: () => ({ matches: false }), suono: () => { note++; } });
  const st = (turno) => ({ table: { phase: 'partita', members: [{ id: 'g1', seat: 0 }, { id: 'g2', seat: 1 }] }, me: { id: 'g1', seat: 0 }, turno });
  a.mostra(st(false), { nastro: false });
  assert.equal(note, 0);
  a.mostra(st(true), { nastro: true });
  assert.equal(note, 1, 'il turno passa a me: una nota');
  assert.equal(doc.title, TITOLO_TURNO);
  a.mostra(st(true), { nastro: true });
  assert.equal(note, 1, 'un secondo disegno con lo stesso turno: niente');
  a.azzera();
  const contro = { table: { phase: 'partita', members: [{ id: 'g1', seat: 0 }, { id: 'c1', seat: 1, bot: 'normale' }] }, me: { id: 'g1', seat: 0 } };
  a.mostra(contro, { nastro: false }); a.mostra(contro, { nastro: true });
  assert.equal(note, 1, 'contro il computer non si aspetta nessuno: niente nota');
});
