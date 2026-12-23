// Leghe tra amici · «Che cosa è successo nella lega» sul telefono: ogni voce che il server scrive nello storico ha la
// sua frase italiana, mai la parola interna (cosa) nuda.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaLega, entra, esci, togli, riammetti, passa, iscrizioni, annulla, nuovaEdizione, registra, aggiorna, vista } from '../../packages/leghe/src/privata.js';
import { mezzanotte } from '../../packages/leghe/src/tempo.js';
import { rigaStoricoHTML } from '../../apps/hub/src/leghe.js';

const H = (c) => c.repeat(64);
const T0 = mezzanotte(2026, 12, 7) + 20 * 3600e3;
// la frase senza l'ora (la .storia-quando, con il suo testo per il lettore di schermo)
const testo = (html) => html.replace(/<small class="storia-quando">.*?<\/small>/, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

test('storico: ogni voce scritta dal server diventa una frase sul telefono', () => {
  const l = creaLega({ code: 'AB23CD', nome: 'Giovedì', giochi: ['briscola'], durata: 's1', adminHash: H('a'), adminNome: 'Anna', now: T0 });
  let t = T0;
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: ++t });
  entra(l, { keyHash: H('c'), nome: 'Carla', now: ++t });
  entra(l, { keyHash: H('b'), nome: 'Brunetto', now: ++t });                 // cambia nome
  esci(l, { keyHash: H('c'), now: ++t });
  entra(l, { keyHash: H('c'), nome: 'Carla', now: ++t });                    // rientra
  togli(l, { keyHash: H('a'), id: 'm3', now: ++t });
  riammetti(l, { keyHash: H('a'), id: 'm3', now: ++t });
  iscrizioni(l, { keyHash: H('a'), aperte: false, now: ++t });
  iscrizioni(l, { keyHash: H('a'), aperte: true, now: ++t });
  registra(l, { id: 'TAV1', gioco: 'briscola', n: 2, posti: [{ keyHash: H('a') }, { keyHash: H('b') }], result: { points: [70, 50], winners: [0] } }, ++t);
  annulla(l, { keyHash: H('a'), partita: l.partite[0].id, now: ++t });
  annulla(l, { keyHash: H('a'), partita: l.partite[0].id, now: ++t });       // la rimette
  // «Interrompi» a metà di una partita di lega (backlog 31): il tavolo manda chi l'ha interrotta, senza risultato
  registra(l, { id: 'TAV2', gioco: 'briscola', n: 2, posti: [{ keyHash: H('a') }, { keyHash: H('b') }], interrotta: { keyHash: H('b') } }, ++t);
  aggiorna(l, l.fine + 1);
  nuovaEdizione(l, { keyHash: H('a'), now: l.fine + 1 });
  passa(l, { keyHash: H('a'), id: 'm2', now: l.fine - 1 });

  const righe = vista(l, H('a'), l.fine - 1).storico.reverse().map((s) => [s.cosa, testo(rigaStoricoHTML(s))]);
  assert.deepEqual(righe, [
    ['crea', 'Anna ha creato la lega'],
    ['entra', 'Brunetto entra nella lega'],
    ['entra', 'Carla entra nella lega'],
    ['nome', 'Brunetto ha cambiato nome: prima era Bruno'],
    ['esce', 'Carla esce dalla lega'],
    ['rientra', 'Carla rientra nella lega'],
    ['togli', 'Anna ha tolto Carla'],
    ['riammetti', 'Anna ha riammesso Carla'],
    ['chiudi', 'Anna ha chiuso le iscrizioni'],
    ['apri', 'Anna ha aperto le iscrizioni'],
    ['annulla', 'Anna ha annullato una partita: Briscola · Anna, Brunetto'],
    ['ripristina', 'Anna ha ripristinato una partita: Briscola · Anna, Brunetto'],
    ['interrompe', 'Brunetto ha interrotto una partita: Briscola · Anna, Brunetto'],
    ['riparte', 'Anna ha fatto ripartire la lega: edizione 2'],
    ['passa', 'Anna ha passato l’organizzazione a Brunetto'],
  ]);
});

test('«Interrompi» ripetuto: la stessa partita, la stessa persona, lo stesso giorno sono una riga sola (backlog 31)', () => {
  const l = creaLega({ code: 'AB23CD', nome: 'Giovedì', giochi: ['briscola', 'scopa'], durata: 's1', adminHash: H('a'), adminNome: 'Anna', now: T0 });
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 + 1 });
  entra(l, { keyHash: H('c'), nome: 'Carla', now: T0 + 2 });
  registra(l, { id: 'TAV1', gioco: 'briscola', n: 2, posti: [{ keyHash: H('a') }, { keyHash: H('b') }], result: { points: [70, 50], winners: [0] } }, T0 + 3);
  annulla(l, { keyHash: H('a'), partita: l.partite[0].id, now: T0 + 4 });
  const prima = l.storico.map((s) => s.cosa);
  let n = 0;
  const interrompi = (chi, { gioco = 'briscola', at = T0 + 100 + n, posti = [H('b'), H('c')] } = {}) =>
    registra(l, { id: `I${++n}`, gioco, n: posti.length, posti: posti.map((keyHash) => ({ keyHash })), interrotta: { keyHash: chi } }, at);
  // Bruno capotavola: «Via!» e «Interrompi» 60 volte di fila (lo storico tiene LEGA_LIMITI.storico righe)
  for (let i = 0; i < 60; i++) assert.equal(interrompi(H('b')).perche, 'interrotta');
  assert.deepEqual(l.storico.map((s) => s.cosa), [...prima, 'interrompe'], 'le righe di prima restano, «ha annullato» compreso');
  const righe = () => vista(l, H('a'), T0 + 1000).storico.map((s) => testo(rigaStoricoHTML(s, T0 + 1000)));
  assert.equal(righe()[0], 'Bruno ha interrotto 60 partite: Briscola · Bruno, Carla');
  assert.equal(righe()[1], 'Anna ha annullato una partita: Briscola · Anna, Bruno');
  // un ospite diventato capotavola (chi null) alla stessa partita: la sua riga, poi anche lui una sola
  interrompi('x'.repeat(64)); interrompi('y'.repeat(64));
  assert.equal(righe()[0], 'Un ospite del tavolo ha interrotto 2 partite: Briscola · Bruno, Carla');
  // un altro gioco, altre persone, un'altra persona che interrompe: righe nuove
  interrompi(H('b'), { gioco: 'scopa' });
  interrompi(H('b'), { posti: [H('a'), H('b')] });
  interrompi(H('c'));
  assert.deepEqual(righe().slice(0, 5), [
    'Carla ha interrotto una partita: Briscola · Bruno, Carla',
    'Bruno ha interrotto una partita: Briscola · Anna, Bruno',
    'Bruno ha interrotto una partita: Scopa · Bruno, Carla',
    'Un ospite del tavolo ha interrotto 2 partite: Briscola · Bruno, Carla',
    'Bruno ha interrotto 60 partite: Briscola · Bruno, Carla',
  ]);
  // la riga unita sale in cima con l'ora dell'ultima interruzione
  interrompi(H('b'), { at: T0 + 500 });
  assert.equal(righe()[0], 'Bruno ha interrotto 61 partite: Briscola · Bruno, Carla');
  assert.equal(vista(l, H('a'), T0 + 1000).storico[0].at, T0 + 500);
  // il giorno dopo (di Roma) si ricomincia da una riga nuova
  interrompi(H('b'), { at: T0 + 24 * 3600e3 });
  assert.deepEqual(righe().slice(0, 2), ['Bruno ha interrotto una partita: Briscola · Bruno, Carla', 'Bruno ha interrotto 61 partite: Briscola · Bruno, Carla']);
  assert.equal(l.storico.length, prima.length + 6);
});
