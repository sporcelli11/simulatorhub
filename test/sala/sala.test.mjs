// La Sala (services/sala/src/sala.js): dai riassunti dei tavoli ai conti del giorno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaSala, ricevi, giro, visita, picco, adesso, momento, ultimiGiorni, SALA_LIMITI } from '../../services/sala/src/sala.js';
import { riassuntoSala, improntaSala, automatico } from '../../services/sala/src/avviso.js';
import { createTable, handle, uscita } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const T0 = Date.parse('2026-12-30T20:00:00Z'), MIN = 60_000, G = '2026-12-30';
const base = { codice: 'ABCDE', nato: T0, gioco: 'briscola', fase: 'salotto', persone: 1, telefoni: 1, computer: 1, tv: 0, giocate: 0, inizio: 0, mosse: 0 };
const nuova = () => { const s = creaSala(T0 - MIN); return { s, r: (dati, now) => assert.ok(ricevi(s, { ...base, ...dati }, now)) }; };
const soli = (s, g = 'briscola') => s.giorni[G].giochi[g].soli;

test('il giorno e l’ora sono quelli italiani', () => {
  assert.deepEqual(momento(Date.parse('2026-12-30T23:30:00Z')), { giorno: '2026-12-31', ora: 0 });
  assert.deepEqual(ultimiGiorni(3, T0), ['2026-12-28', '2026-12-29', G]);
});

test('una partita finita: aperta, cominciata, finita, con la sua durata', () => {
  const { s, r } = nuova();
  r({}, T0); r({ fase: 'partita', inizio: T0 + MIN }, T0 + MIN); r({ fase: 'fine', giocate: 1 }, T0 + 6 * MIN);
  assert.equal(s.giorni[G].aperti, 1);
  const c = soli(s); assert.deepEqual([c.cominciate, c.finite, c.secFinite, c.subito + c.presto + c.tardi], [1, 1, 300, 0]);
  // «Ancora»: un'altra partita allo stesso tavolo
  r({ fase: 'partita', giocate: 1, inizio: T0 + 7 * MIN }, T0 + 7 * MIN);
  assert.equal(soli(s).cominciate, 2); assert.equal(s.giorni[G].aperti, 1);
});

test('tutti scollegati: lasciata dopo 5 minuti, contata da quando se ne sono andati; chi torna corregge il conto', () => {
  const { s, r } = nuova();
  r({ fase: 'partita', inizio: T0 }, T0); r({ fase: 'partita', inizio: T0, telefoni: 0, mosse: 4 }, T0 + MIN);
  giro(s, T0 + 5 * MIN); assert.equal(soli(s).subito, 0, 'può ancora tornare');
  giro(s, T0 + MIN + SALA_LIMITI.fuoriMs);
  assert.deepEqual([soli(s).subito, soli(s).secLasciate, soli(s).mosseLasciate], [1, 60, 4]);
  r({ fase: 'partita', inizio: T0, telefoni: 1, mosse: 4 }, T0 + 9 * MIN);
  assert.deepEqual([soli(s).subito, soli(s).secLasciate, soli(s).mosseLasciate], [0, 0, 0]);
  r({ fase: 'fine', giocate: 1 }, T0 + 20 * MIN);
  assert.deepEqual([soli(s).finite, soli(s).tardi], [1, 0]);
});

test('chiuso perché nessuno giocava: conta l’ultima cosa fatta, non i minuti dell’avviso; il codice si dimentica', () => {
  const { s, r } = nuova();
  r({ fase: 'partita', inizio: T0 }, T0);
  r({ fase: 'partita', inizio: T0, fine: 'scaduto', ultimo: T0 + 3 * MIN, mosse: 9 }, T0 + 15 * MIN);
  assert.deepEqual([soli(s).presto, soli(s).secLasciate], [1, 180]); assert.deepEqual(s.tavoli, {});
});

test('chiuso dalla console: non è un abbandono', () => {
  const { s, r } = nuova();
  r({ fase: 'partita', inizio: T0 }, T0); r({ fase: 'partita', inizio: T0, fine: 'chiuso' }, T0 + MIN);
  assert.deepEqual([soli(s).cominciate, soli(s).subito], [0, 0]);
});

test('tavoli mai partiti: nessuno, una persona sola, in compagnia', () => {
  const { s, r } = nuova();
  r({ codice: 'AAAAA', persone: 0, telefoni: 0 }, T0); r({ codice: 'BBBBB' }, T0); r({ codice: 'CCCCC', persone: 3, telefoni: 3 }, T0);
  for (const [codice, persone] of [['AAAAA', 0], ['BBBBB', 1], ['CCCCC', 3]]) r({ codice, persone, telefoni: 0, fine: 'scaduto' }, T0 + 9 * MIN);
  assert.deepEqual(s.giorni[G].mai, { vuoto: 1, sola: 1, compagnia: 1 });
});

test('le prove stanno a parte: non sono persone, partite né tavoli', () => {
  const { s, r } = nuova();
  r({ prova: true, fase: 'partita', inizio: T0 }, T0); r({ prova: true, fase: 'fine', giocate: 1 }, T0 + MIN);
  assert.deepEqual([s.giorni[G].aperti, s.giorni[G].giochi, s.giorni[G].prove], [0, {}, { aperti: 1, cominciate: 1, finite: 1 }]);
  const a = adesso(s, 2, T0 + MIN);
  assert.deepEqual([a.persone, a.tavoli.length, a.prove], [{ tutte: 2, tavoli: 0, pagine: 2 }, 0, 1]);
});

test('adesso: persone collegate e non posti occupati; il picco dell’ora; le visite', () => {
  const { s, r } = nuova();
  r({ persone: 4, telefoni: 3, fase: 'partita', inizio: T0, tv: 1 }, T0); r({ codice: 'BBBBB', telefoni: 0 }, T0);
  const a = adesso(s, 5, T0);
  assert.deepEqual(a.persone, { tutte: 8, tavoli: 3, pagine: 5 });
  assert.deepEqual(a.tavoli.map((t) => [t.codice, t.stato, t.modo, t.persone, t.posti]), [['ABCDE', 'gioca', 'insieme', 3, 4], ['BBBBB', 'vuoto', 'soli', 0, 1]]);
  picco(s, 5, T0); picco(s, 0, T0); assert.equal(s.giorni[G].ore[21], 8);
  visita(s, 'diretto', T0); visita(s, 'invito', T0); assert.deepEqual([s.giorni[G].visite, s.giorni[G].invitate], [1, 1]);
});

test('il primo tavolo e la prima partita di una visita contata', () => {
  const { s, r } = nuova();
  r({ visita: true }, T0); r({ visita: true, fase: 'partita', inizio: T0 }, T0); r({ visita: true, fase: 'fine', giocate: 1 }, T0 + MIN); r({ visita: true, fase: 'partita', giocate: 1, inizio: T0 + 2 * MIN }, T0 + 2 * MIN);
  assert.deepEqual([s.giorni[G].visiteTavolo, s.giorni[G].visitePartita], [1, 1]);
});

test('il riassunto di un tavolo vero: solo numeri, niente nomi, chiavi o account', async () => {
  const t = createTable('ABCDE', T0), anna = { role: 'p', utente: 'utente-di-anna' };
  await handle(t, anna, { t: 'ciao', name: 'Annabella', key: 'chiave-segreta-di-anna-123' }, { games, now: T0 });
  await handle(t, anna, { t: 'gioco', game: 'briscola' }, { games, now: T0 }); await handle(t, anna, { t: 'bot' }, { games, now: T0 }); await handle(t, anna, { t: 'via' }, { games, now: T0 });
  const r = riassuntoSala(t, [anna, anna, { role: 'tv' }, { role: 'p' }]);
  assert.deepEqual([r.persone, r.telefoni, r.computer, r.tv, r.fase, r.gioco], [1, 1, 1, 1, 'partita', 'briscola']);
  assert.doesNotMatch(JSON.stringify(r), /Annabella|segreta|utente|keyHash/);
  assert.notEqual(improntaSala(r), improntaSala(riassuntoSala(t, [{ role: 'tv' }])));
  const s = creaSala(T0 - 1); ricevi(s, r, T0);
  await uscita(t, { key: 'chiave-segreta-di-anna-123', quando: 'ora' }, { games, now: T0 + 3 * MIN });
  ricevi(s, riassuntoSala(t, []), T0 + 3 * MIN);
  assert.equal(soli(s).presto, 1, '«Lascia la partita» è un abbandono');
  assert.ok(automatico('Mozilla/5.0 HeadlessChrome/140') && !automatico('Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile'));
});

test('un riassunto storto non entra', () => {
  const s = creaSala(T0);
  for (const r of [null, {}, { codice: 'abc' }, 'x']) assert.equal(ricevi(s, r, T0), false);
  assert.deepEqual(s.giorni, {});
});
