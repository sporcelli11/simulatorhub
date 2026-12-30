// Il giudizio sui numeri (services/sala/src/giudizio.js) e i giorni che arrivano dai contatori (services/api/src/admin/adesso.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { giudica, wilson, confronta, somma } from '../../services/sala/src/giudizio.js';
import { giornoVuoto, contoVuoto } from '../../services/sala/src/sala.js';
import { giorniDaContatori, unisci, domandaStorico } from '../../services/api/src/admin/adesso.js';

const giorno = (g, giochi = {}, x = {}) => ({ ...giornoVuoto(g), fonte: 'sala', ...x, giochi });
const c = (x) => ({ ...contoVuoto(), ...x });
const dai = (oggi, ieri = giorno('2026-12-29')) => giudica({ dal: '2026-12-30', giorni: [ieri, oggi] }, 1);
const frase = (r, id) => r.frasi.find((f) => f.id === id);

test('l’intervallo di Wilson e il confronto tra due tassi', () => {
  const [a, b] = wilson(16, 57);
  assert.ok(Math.abs(a - 0.181) < 0.003 && Math.abs(b - 0.408) < 0.003, `${a} ${b}`);
  assert.deepEqual(wilson(0, 0), [0, 1]);
  assert.equal(confronta(16, 57, 20, 24), 'giu'); assert.equal(confronta(12, 30, 13, 30), 'pari'); assert.equal(confronta(3, 4, 1, 30), null);
});

test('senza partite e con poche partite non si giudica', () => {
  const zero = dai(giorno('2026-12-30'));
  assert.equal(zero.inBreve.testo, 'Oggi non è ancora cominciata nessuna partita.'); assert.ok(zero.frasi.every((f) => f.esito === 'presto' && f.valore === '–'));
  const poche = dai(giorno('2026-12-30', { briscola: { soli: c({ cominciate: 3, finite: 3, secFinite: 900 }) } }));
  assert.equal(poche.inBreve.esito, 'presto'); assert.match(frase(poche, 'soli').testo, /ci sono solo 3 partite, ne servono almeno 20/);
  assert.equal(poche.puntoPeggiore, null);
});

test('i numeri veri del 30/12: da soli male, insieme bene', () => {
  const r = dai(giorno('2026-12-30', { briscola: { soli: c({ cominciate: 57, finite: 16, ignote: 41 }), insieme: c({ cominciate: 24, finite: 20, ignote: 4 }) } }, { fonte: 'contatori', visite: 13 }));
  assert.deepEqual(['soli', 'insieme'].map((id) => [frase(r, id).esito, frase(r, id).valore]), [['male', '28%'], ['bene', '83%']]);
  assert.equal(r.inBreve.testo, 'Oggi sono cominciate 81 partite. Insieme ne finisce l’83%, da soli ne finisce il 28%.');
  assert.equal(frase(r, 'arrivi').esito, 'presto', 'i contatori non sanno quali visite arrivano a giocare');
  assert.equal(frase(r, 'minuti').esito, 'presto');
  assert.equal(r.puntoPeggiore, null, 'non si sa quando hanno lasciato');
  assert.ok(r.dove.some((x) => x.id === 'ignote' && x.valore === 45));
});

test('dove si fermano le persone, minuti e visite con i riferimenti', () => {
  const r = dai(giorno('2026-12-30', { scopa: { soli: c({ cominciate: 40, finite: 10, subito: 22, presto: 4, tardi: 2, secFinite: 6000, secLasciate: 1600 }) } }, { visite: 100, visiteTavolo: 50, visitePartita: 40, aperti: 50, mai: { vuoto: 1, sola: 6, compagnia: 0 } }));
  assert.equal(r.puntoPeggiore.id, 'subito'); assert.equal(r.ora.inCorso, 2);
  assert.match(frase(r, 'arrivi').testo, /sotto il 65%/); assert.equal(frase(r, 'arrivi').esito, 'cosi');
  assert.equal(frase(r, 'minuti').valore, '3,3 min');
  assert.deepEqual(r.giochi.map((g) => [g.id, g.chiuse, g.finite]), [['scopa', 38, 10]]);
});

test('oggi non è finito: il volume si confronta con ieri solo se oggi è già sopra', () => {
  const g = (d, n) => giorno(d, { scopa: { soli: c({ cominciate: n, finite: n }) } });
  assert.doesNotMatch(dai(g('2026-12-30', 5), g('2026-12-29', 50)).inBreve.testo, /ieri/);
  assert.match(dai(g('2026-12-30', 50), g('2026-12-29', 5)).inBreve.testo, /, ieri erano 5\./);
});

test('i giorni prima della Sala arrivano dai contatori; il giorno della nascita vale dai contatori', () => {
  const righe = [['visita', '', 'diretto', 9], ['visita', '', 'invito', 2], ['tavolo', '', 'da-soli', 7], ['partita', 'briscola', 'da-soli', 5], ['fine', 'briscola', 'da-soli', 2], ['partita', 'scopa', 'telefoni', 3], ['fine', 'scopa', 'telefoni', 3]]
    .map(([evento, gioco, modo, volte]) => ({ giorno: '2026-12-29 00:00:00', evento, gioco, modo, volte, persone: volte }));
  const [d] = giorniDaContatori(righe, '2026-12-30');
  assert.deepEqual([d.visite, d.invitate, d.aperti, d.giochi.briscola.soli.ignote, d.giochi.scopa.insieme.finite], [9, 2, 7, 3, 3]);
  const sala = { nata: Date.parse('2026-12-29T12:00:00Z'), giorni: [giorno('2026-12-29'), giorno('2026-12-30')] };
  assert.deepEqual(unisci(sala, [d]).map((x) => [x.giorno, x.fonte]), [['2026-12-29', 'contatori'], ['2026-12-30', 'sala']]);
  assert.equal(unisci(null, [d]).length, 1);
  assert.match(domandaStorico('desco', 14), /INTERVAL '14' DAY/);
  assert.equal(somma([d]).arrivi.visite, 0);
});
