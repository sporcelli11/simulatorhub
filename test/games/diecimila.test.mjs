import test from 'node:test';
import assert from 'node:assert/strict';
import diecimila, { puntiDi, insiemi, inOrdine, combinazioneDi, DADI, PERSO_MS, LANCIO_MS } from '../../games/diecimila/rules.js';
import { chooseMove } from '../../games/diecimila/bot.js';
import { createMatch, replay, resolveOptions, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import ui from '../../games/diecimila/ui.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const LANCIA = { type: 'lancia' }, FERMATI = { type: 'fermati' };
const tieni = (...dadi) => ({ type: 'tieni', dadi });
const BASE = { combinazioni: 'base' }, RICCHE = { combinazioni: 'ricche' };

/** Uno stato fatto a mano: i dadi che usciranno, in ordine. */
function stato({ n = 2, turn = 0, punti, entrati, dadi = [], options = {} } = {}){
  const s = diecimila.setup({ seats: n, options: resolveOptions(diecimila, options), rng: createRng(seedOf(1)) });
  return { ...s, turn, punti: punti || Array(n).fill(0), entrati: entrati || Array(n).fill(false), dadi: dadi.concat(Array(60).fill(2)) };
}
const gioca = (s, seat, ...mosse) => mosse.reduce((x, m) => {
  assert.ok(diecimila.legal(x, seat).some((a) => JSON.stringify(a) === JSON.stringify(m)), `mossa valida: ${JSON.stringify(m)}`);
  return diecimila.apply(x, seat, m);
}, s);

test('diecimila: tabella dei punti di base, caso per caso', () => {
  const casi = [
    [[1], 100], [[5], 50], [[1, 5], 150], [[1, 1], 200], [[5, 5], 100], [[1, 1, 5, 5], 300],
    [[1, 1, 1], 1000], [[2, 2, 2], 200], [[3, 3, 3], 300], [[4, 4, 4], 400], [[5, 5, 5], 500], [[6, 6, 6], 600],
    [[2, 2, 2, 1], 300], [[6, 6, 6, 5, 1], 750], [[1, 1, 1, 5, 5, 5], 1500], [[2, 2, 2, 3, 3, 3], 500],
    // quattro e cinque uguali in 'base': un tris più i dadi in più se sono 1 o 5; sei uguali: due tris
    [[1, 1, 1, 1], 1100], [[1, 1, 1, 1, 1], 1200], [[1, 1, 1, 1, 1, 1], 2000],
    [[5, 5, 5, 5], 550], [[5, 5, 5, 5, 5], 600], [[5, 5, 5, 5, 5, 5], 1000], [[4, 4, 4, 4, 4, 4], 800],
    // dadi senza punti: l'insieme non vale
    [[2], 0], [[3], 0], [[4], 0], [[6], 0], [[2, 2], 0], [[1, 2], 0], [[5, 6], 0], [[2, 2, 2, 2], 0], [[3, 3, 3, 3, 3], 0],
    [[1, 2, 3, 4, 5, 6], 0], [[2, 2, 3, 3, 4, 4], 0], [[1, 1, 5, 5, 6, 6], 0], [[2, 2, 2, 4], 0],
    [[], 0], [[7], 0], [[0], 0], [[1, 1, 1, 1, 1, 1, 1], 0],
  ];
  for (const [dadi, punti] of casi){
    assert.equal(puntiDi(dadi, BASE), punti, `base ${dadi}`);
    assert.equal(puntiDi(dadi.slice().reverse(), BASE), punti, `base al contrario ${dadi}`);
  }
  assert.equal(puntiDi([1, 5]), 150, 'senza opzioni valgono le regole di base');
  assert.equal(puntiDi('115', BASE), 0);
});

test('diecimila: tabella dei punti con le combinazioni in più', () => {
  const casi = [
    [[1], 100], [[5], 50], [[1, 1, 1], 1000], [[4, 4, 4], 400], [[2, 2, 2, 1], 300],
    [[1, 2, 3, 4, 5, 6], 1500], [[6, 5, 4, 3, 2, 1], 1500], [[2, 2, 3, 3, 4, 4], 1500], [[1, 1, 5, 5, 6, 6], 1500],
    [[2, 2, 2, 2], 400], [[2, 2, 2, 2, 2], 800], [[2, 2, 2, 2, 2, 2], 1600],
    [[1, 1, 1, 1], 2000], [[1, 1, 1, 1, 1], 4000], [[1, 1, 1, 1, 1, 1], 8000],
    [[5, 5, 5, 5], 1000], [[6, 6, 6, 6, 6, 6], 4800], [[3, 3, 3, 3, 1, 5], 750],
    // quattro uguali più una coppia non sono tre coppie
    [[2, 2, 2, 2, 3, 3], 0], [[2, 2, 2, 2, 1, 1], 600], [[1, 1, 1, 1, 5, 5], 2100],
    [[1, 2, 3, 4, 5], 0], [[2, 2, 3, 3], 0], [[2, 2, 3, 3, 4, 5], 0], [[1, 2, 3, 4, 5, 5], 0],
  ];
  for (const [dadi, punti] of casi) assert.equal(puntiDi(dadi, RICCHE), punti, `ricche ${dadi}`);
  assert.equal(combinazioneDi([3, 1, 2, 6, 5, 4], RICCHE), 'scala');
  assert.equal(combinazioneDi([3, 3, 2, 2, 5, 5], RICCHE), 'coppie');
  assert.equal(combinazioneDi([3, 3, 3, 2, 2, 2], RICCHE), null);
  assert.equal(combinazioneDi([3, 1, 2, 6, 5, 4], BASE), null);
});

test('diecimila: gli insiemi da mettere da parte sono distinti per valore, validi e pochi', () => {
  assert.deepEqual(insiemi([2, 3, 4, 6, 2, 3], BASE), []);
  assert.deepEqual(insiemi([1, 5, 1], BASE), [
    { dadi: [0, 1, 2], valori: [1, 5, 1], punti: 250 }, { dadi: [0, 2], valori: [1, 1], punti: 200 },
    { dadi: [0, 1], valori: [1, 5], punti: 150 }, { dadi: [0], valori: [1], punti: 100 }, { dadi: [1], valori: [5], punti: 50 },
  ]);
  // un tris di 2 si tiene intero o non si tiene
  assert.deepEqual(insiemi([2, 6, 2, 2], BASE), [{ dadi: [0, 2, 3], valori: [2, 2, 2], punti: 200 }]);
  assert.deepEqual(insiemi([2, 2, 2, 2], BASE).map((x) => x.dadi), [[0, 1, 2]]);
  assert.deepEqual(insiemi([2, 2, 2, 2], RICCHE).map((x) => [x.dadi.length, x.punti]), [[4, 400], [3, 200]]);
  assert.equal(insiemi([1, 2, 3, 4, 5, 6], RICCHE)[0].punti, 1500);
  assert.deepEqual(insiemi([1, 2, 3, 4, 5, 6], BASE).map((x) => x.punti), [150, 100, 50]);
  assert.deepEqual(inOrdine([5, 2, 5, 1, 5], [4, 3]), [0, 3]);
  // tutti i lanci di sei dadi: mai più di qualche decina di mosse, tutte valide e distinte
  let max = 0, senza = 0;
  for (const options of [BASE, RICCHE]) for (let k = 0; k < 6 ** DADI; k++){
    const lancio = Array.from({ length: DADI }, (_, i) => Math.floor(k / 6 ** i) % 6 + 1);
    if (lancio.some((d, i) => i && d < lancio[i - 1]) && k % 7) continue;
    const lista = insiemi(lancio, options);
    max = Math.max(max, lista.length);
    if (!lista.length) senza++;
    assert.equal(new Set(lista.map((x) => x.valori.slice().sort().join(''))).size, lista.length);
    for (const x of lista){
      assert.equal(x.punti, puntiDi(x.valori, options)); assert.ok(x.punti > 0);
      assert.deepEqual(inOrdine(lancio, x.dadi), x.dadi);
    }
  }
  assert.ok(max <= 20, `al più ${max} mosse`);
  assert.ok(senza > 0);
});

test('diecimila: il turno: lanciare, mettere da parte, rilanciare i rimasti, fermarsi', () => {
  let s = stato({ dadi: [1, 5, 2, 3, 4, 6, /* poi */ 5, 2, 3, 4, 6 ] });
  assert.deepEqual(diecimila.legal(s, 0), [LANCIA]); assert.deepEqual(diecimila.legal(s, 1), []);
  assert.equal(diecimila.view(s, 0).lancio, null);
  s = gioca(s, 0, LANCIA);
  assert.equal(s.phase, 'tieni');
  assert.deepEqual(diecimila.legal(s, 0), [tieni(0, 1), tieni(0), tieni(1)]);
  assert.throws(() => diecimila.apply(s, 0, LANCIA), /metti da parte/);
  assert.throws(() => diecimila.apply(s, 0, FERMATI), /metti da parte/);
  assert.throws(() => diecimila.apply(s, 0, tieni(2)), /fanno punti/);
  assert.throws(() => diecimila.apply(s, 0, tieni(1, 0)), RuleError);
  assert.throws(() => diecimila.apply(s, 0, tieni(0, 0)), RuleError);
  assert.throws(() => diecimila.apply(s, 0, tieni(9)), RuleError);
  assert.throws(() => diecimila.apply(s, 0, { type: 'tieni', dadi: [0], altro: 1 }), RuleError);
  assert.throws(() => diecimila.apply(s, 1, tieni(0)), /turno/);
  s = gioca(s, 0, tieni(0));
  assert.equal(s.phase, 'scelta'); assert.equal(s.puntiTurno, 100); assert.equal(s.liberi, 5);
  assert.deepEqual(diecimila.legal(s, 0), [LANCIA, FERMATI]);
  assert.throws(() => diecimila.apply(s, 0, tieni(1)), /già messo da parte/);
  let v = diecimila.view(s, 1);
  assert.deepEqual(v.lancio, [1, 5, 2, 3, 4, 6]); assert.deepEqual(v.presi, [0]);
  assert.deepEqual(v.parte, [{ dadi: [1], punti: 100, mano: 0 }]);
  assert.equal(v.daLanciare, 5); assert.equal(v.puoFermarsi, true); assert.equal(v.manoPiena, false);
  s = gioca(s, 0, LANCIA);
  assert.deepEqual(s.lancio, [5, 2, 3, 4, 6]);
  v = diecimila.view(s, null);
  assert.deepEqual(v.mosse, [{ dadi: [0], valori: [5], punti: 50 }]);
  assert.deepEqual(v.mosse.map((m) => ({ type: 'tieni', dadi: m.dadi })), diecimila.legal(s, 0));
  s = gioca(s, 0, tieni(0), FERMATI);
  assert.deepEqual(s.punti, [150, 0]); assert.deepEqual(s.entrati, [true, false]);
  assert.equal(s.turn, 1); assert.equal(s.phase, 'lancio'); assert.equal(s.puntiTurno, 0); assert.equal(s.lancio, null);
  assert.deepEqual(s.last, { n: 5, tipo: 'fermati', seat: 0, punti: 150, totale: 150, entrato: true, ultimoGiro: false });
  assert.throws(() => diecimila.apply(s, 1, FERMATI), /lancia/);
  assert.throws(() => diecimila.apply(s, 1, tieni(0)), /lancia/);
  assert.throws(() => diecimila.apply(s, 1, { type: 'passa' }), RuleError);
  assert.throws(() => diecimila.apply(s, 1, null), RuleError);
});

test('diecimila: un lancio senza punti azzera il turno e passa la mano; la vista conserva il lancio perso', () => {
  let s = stato({ punti: [400, 0], entrati: [true, false], dadi: [1, 1, 1, 2, 3, 4, /* poi */ 2, 3, 6] });
  s = gioca(s, 0, LANCIA, tieni(0, 1, 2));
  assert.equal(s.puntiTurno, 1000);
  s = gioca(s, 0, LANCIA);
  assert.deepEqual(s.punti, [400, 0], 'i punti già segnati restano, quelli del turno no');
  assert.equal(s.turn, 1); assert.equal(s.phase, 'lancio'); assert.equal(s.puntiTurno, 0); assert.deepEqual(s.parte, []);
  assert.deepEqual(s.last, { n: 3, tipo: 'perso', seat: 0, dadi: [2, 3, 6], persi: 1000 });
  const v = diecimila.view(s, 0);
  assert.deepEqual(v.last, s.last); assert.equal(v.lancio, null); assert.equal(v.daLanciare, 6);
  assert.equal(diecimila.pausa(s), PERSO_MS);
  assert.deepEqual(diecimila.legal(s, 1), [LANCIA]); assert.deepEqual(diecimila.legal(s, 0), []);
  // senza punti già al primo lancio
  const t = gioca(stato({ dadi: [2, 2, 3, 3, 4, 6] }), 0, LANCIA);
  assert.equal(t.last.tipo, 'perso'); assert.equal(t.last.persi, 0); assert.equal(t.turn, 1);
  assert.equal(diecimila.pausa(stato()), 0);
});

test('diecimila: mano piena: se tutti e sei i dadi hanno fatto punti si rilanciano tutti e sei', () => {
  let s = stato({ dadi: [1, 1, 1, 5, 2, 3, /* due dadi */ 5, 1, /* sei dadi */ 6, 6, 6, 2, 3, 4, /* tre */ 2, 2, 3] });
  s = gioca(s, 0, LANCIA, tieni(0, 1, 2, 3));
  assert.equal(s.liberi, 2); assert.equal(s.last.manoPiena, false);
  s = gioca(s, 0, LANCIA, tieni(0, 1));
  assert.equal(s.puntiTurno, 1200); assert.equal(s.liberi, DADI); assert.equal(s.last.manoPiena, true);
  assert.equal(diecimila.view(s, 0).manoPiena, true); assert.equal(diecimila.view(s, 0).daLanciare, 6);
  assert.deepEqual(diecimila.legal(s, 0), [LANCIA, FERMATI], 'con la mano piena ci si può anche fermare');
  s = gioca(s, 0, LANCIA);
  assert.deepEqual(s.lancio, [6, 6, 6, 2, 3, 4]); assert.equal(s.mano, 1); assert.equal(s.puntiTurno, 1200);
  s = gioca(s, 0, tieni(0, 1, 2));
  assert.deepEqual(s.parte.map((g) => [g.punti, g.mano]), [[1050, 0], [150, 0], [600, 1]]);
  assert.equal(s.puntiTurno, 1800); assert.equal(s.liberi, 3);
  s = gioca(s, 0, LANCIA);
  assert.equal(s.last.tipo, 'perso'); assert.equal(s.last.persi, 1800); assert.deepEqual(s.punti, [0, 0]);
  // mano piena in un colpo solo
  let t = gioca(stato({ dadi: [1, 2, 3, 4, 5, 6], options: RICCHE }), 0, LANCIA);
  assert.deepEqual(diecimila.legal(t, 0)[0], tieni(0, 1, 2, 3, 4, 5));
  t = gioca(t, 0, tieni(0, 1, 2, 3, 4, 5));
  assert.equal(t.puntiTurno, 1500); assert.equal(t.liberi, DADI);
});

test('diecimila: minimo di ogni turno (opzione, 350: Knizia, Jacobs, voce tedesca): sotto non ci si ferma, anche dopo essere entrati', () => {
  assert.throws(() => createMatch(diecimila, { seats: 2, seed: seedOf(3), options: { entrata: 350 } }), RuleError, 'i 350 non sono una soglia d’entrata');
  let s = stato({ options: { minimo: 350 }, punti: [2000, 0], entrati: [true, false], dadi: [1, 1, 5, 2, 3, 4, /* tre */ 1, 5, 2] });
  s = gioca(s, 0, LANCIA, tieni(0, 1, 2));
  assert.equal(s.puntiTurno, 250);
  assert.deepEqual(diecimila.legal(s, 0), [LANCIA], 'chi è già entrato sotto il minimo rilancia');
  assert.throws(() => diecimila.apply(s, 0, FERMATI), /Per segnare servono 350 punti/);
  const v = diecimila.view(s, 0);
  assert.equal(v.servono, 350); assert.equal(v.servonoPer, 'segnare'); assert.equal(v.minimo, 350);
  assert.match(ui.moment(uiState(s)), /deve rilanciare: per segnare servono 350<\/small>$/);
  s = gioca(s, 0, LANCIA, tieni(0, 1));
  assert.equal(s.puntiTurno, 400);
  s = gioca(s, 0, FERMATI);
  assert.deepEqual(s.punti, [2400, 0]);
  // con la soglia d'entrata più alta, chi non è entrato vede la soglia d'entrata
  const t = stato({ options: { minimo: 350, entrata: 500 } });
  assert.equal(diecimila.view(t, 0).servonoPer, 'entrare'); assert.equal(diecimila.view(t, 0).servono, 500);
});

test('diecimila: soglia d’entrata: i primi punti si segnano solo con un turno da almeno la soglia', () => {
  let s = stato({ options: { entrata: 500 }, punti: [0, 800], entrati: [false, true], dadi: [1, 1, 5, 5, 3, 4, /* due */ 1, 5, /* sei */ 5, 2, 3, 3, 4, 6] });
  s = gioca(s, 0, LANCIA, tieni(0, 1, 2, 3));
  assert.equal(s.puntiTurno, 300);
  assert.deepEqual(diecimila.legal(s, 0), [LANCIA], 'sotto la soglia si può solo rilanciare');
  assert.throws(() => diecimila.apply(s, 0, FERMATI), /servono 500 punti/);
  let v = diecimila.view(s, 0);
  assert.equal(v.servono, 500); assert.equal(v.puoFermarsi, false); assert.equal(v.entrata, 500);
  s = gioca(s, 0, LANCIA, tieni(0, 1));
  assert.equal(s.puntiTurno, 450); assert.deepEqual(diecimila.legal(s, 0), [LANCIA]);
  s = gioca(s, 0, LANCIA, tieni(0));
  assert.equal(s.puntiTurno, 500);
  assert.deepEqual(diecimila.legal(s, 0), [LANCIA, FERMATI], 'la soglia giusta basta');
  s = gioca(s, 0, FERMATI);
  assert.deepEqual(s.punti, [500, 800]); assert.deepEqual(s.entrati, [true, true]); assert.equal(s.last.entrato, true);
  // chi è entrato si ferma con qualsiasi punteggio
  let t = stato({ options: { entrata: 1000 }, turn: 1, punti: [0, 1000], entrati: [false, true], dadi: [5, 2, 3, 4, 6, 6] });
  t = gioca(t, 1, LANCIA, tieni(0));
  v = diecimila.view(t, 1);
  assert.equal(v.servono, 0); assert.equal(v.puoFermarsi, true);
  t = gioca(t, 1, FERMATI);
  assert.deepEqual(t.punti, [0, 1050]); assert.equal(t.last.entrato, false);
  // senza soglia (regola di base) si entra con 50
  let u = gioca(stato({ dadi: [5, 2, 3, 4, 6, 6] }), 0, LANCIA, tieni(0), FERMATI);
  assert.deepEqual(u.punti, [50, 0]); assert.deepEqual(u.entrati, [true, false]);
});

test('diecimila: fine partita: vince chi si ferma con i punti del traguardo (basta raggiungerli)', () => {
  let s = stato({ n: 3, turn: 1, options: { ultimoGiro: 'no' }, punti: [9000, 9900, 4000], entrati: [true, true, true], dadi: [1, 2, 3, 4, 6, 6] });
  s = gioca(s, 1, LANCIA, tieni(0));
  assert.deepEqual(diecimila.status(s), { over: false, turn: 1 }, 'i punti del turno non bastano: bisogna fermarsi');
  s = gioca(s, 1, FERMATI);
  assert.equal(s.phase, 'over'); assert.equal(s.turn, null);
  assert.deepEqual(diecimila.status(s), { over: true, turn: null, result: { points: [9000, 10000, 4000], winners: [1], draw: false,
    ranking: [1, 0, 2], traguardo: 10000, motivo: 'traguardo', primo: 1 } });
  for (const p of [0, 1, 2]) assert.deepEqual(diecimila.legal(s, p), []);
  assert.throws(() => diecimila.apply(s, 2, LANCIA), /finita/);
  const v = diecimila.view(s, null);
  assert.deepEqual(v.chiVince, [1]); assert.equal(v.phase, 'over'); assert.equal(v.ultimoGiro, false);
  // traguardo a 5000
  let t = stato({ options: { traguardo: 5000, ultimoGiro: 'no' }, punti: [4950, 0], entrati: [true, false], dadi: [5, 2, 3, 4, 6, 6] });
  t = gioca(t, 0, LANCIA, tieni(0), FERMATI);
  assert.equal(t.phase, 'over'); assert.deepEqual(diecimila.status(t).result.winners, [0]);
  assert.equal(diecimila.view(stato()).traguardo, 10000);
});

test('diecimila: ultimo giro (opzione): gli altri giocano ancora un turno a testa, poi vince chi ha più punti', () => {
  const options = { ultimoGiro: 'si' };
  let s = stato({ n: 3, turn: 1, options, punti: [9500, 9900, 9800], entrati: [true, true, true],
    dadi: [1, 2, 3, 4, 6, 6, /* posto 2 */ 2, 2, 3, 3, 4, 6, /* posto 0 */ 1, 1, 1, 2, 3, 4] });
  s = gioca(s, 1, LANCIA, tieni(0), FERMATI);
  assert.equal(s.phase, 'lancio'); assert.equal(s.turn, 2); assert.deepEqual(s.finale, { da: 1 }); assert.equal(s.last.ultimoGiro, true);
  let v = diecimila.view(s, 0);
  assert.equal(v.ultimoGiro, true); assert.deepEqual(v.finale, { da: 1 }); assert.equal(v.chiVince, null);
  s = gioca(s, 2, LANCIA);
  assert.equal(s.last.tipo, 'perso'); assert.equal(s.turn, 0, 'chi perde il lancio ha finito il suo ultimo turno');
  s = gioca(s, 0, LANCIA, tieni(0, 1, 2), FERMATI);
  assert.equal(s.phase, 'over', 'il giro non torna a chi lo ha aperto');
  assert.deepEqual(diecimila.status(s).result, { points: [10500, 10000, 9800], winners: [0], draw: false, ranking: [0, 1, 2],
    traguardo: 10000, motivo: 'ultimo-giro', primo: 1 });
  // l'ultimo giro lo apre l'ultimo di posto: finisce prima di tornare a lui; a pari punti vincono insieme
  let t = stato({ n: 2, turn: 1, options, punti: [9900, 9950], entrati: [true, true], dadi: [5, 2, 3, 4, 6, 6, /* posto 0 */ 1, 2, 3, 4, 6, 6] });
  t = gioca(t, 1, LANCIA, tieni(0), FERMATI);
  assert.equal(t.turn, 0); assert.equal(t.phase, 'lancio');
  t = gioca(t, 0, LANCIA, tieni(0), FERMATI);
  assert.equal(t.phase, 'over');
  assert.deepEqual(diecimila.status(t).result.winners, [0, 1]); assert.equal(diecimila.status(t).result.draw, true);
  assert.deepEqual(diecimila.view(t, 1).chiVince, [0, 1]);
});

test('diecimila: i dadi futuri non stanno mai nella vista; la vista è uguale per tutti', () => {
  const CAMPI = ['chiVince', 'daLanciare', 'entrata', 'entrati', 'finale', 'lancio', 'last', 'mano', 'manoPiena', 'minimo', 'mosse', 'options', 'parte', 'phase',
    'presi', 'punti', 'puntiTurno', 'puoFermarsi', 'seats', 'servono', 'servonoPer', 'traguardo', 'turn', 'ultimoGiro'];
  const m = createMatch(diecimila, { seats: 4, seed: seedOf(11) });
  let k = 0;
  for (let i = 0; i < 300 && !m.status().over; i++){
    const s = m.state(), futuri = JSON.stringify(s.dadi.slice(s.usati, s.usati + 14)).slice(1, -1);
    for (const seat of [null, 0, 1, 2, 3]){
      const v = m.view(seat), testo = JSON.stringify(v);
      assert.equal(v.dadi, undefined); assert.equal(v.usati, undefined);
      assert.ok(!testo.includes(futuri), 'i prossimi dadi non sono nella vista');
      assert.ok(testo.length < 3000, 'la vista è piccola: il sacco dei dadi non c’è');
      assert.deepEqual(Object.keys(v).filter((x) => x !== 'seat').sort(), CAMPI);
      if (seat != null) assert.deepEqual({ ...v, seat: undefined }, { ...m.view(null), seat: undefined });
    }
    const t = m.status().turn, legal = m.legal(t);
    for (let p = 0; p < 4; p++) if (p !== t) assert.deepEqual(m.legal(p), []);
    const usati = s.usati, liberi = s.liberi;
    const mossa = chooseMove(m.view(t), legal, { level: 'normale', rnd: createRng(seedOf(i + 1)).next });
    m.act(t, mossa);
    if (mossa.type === 'lancia'){
      k++;
      assert.deepEqual(m.view(null).last.dadi, s.dadi.slice(usati, usati + liberi), 'si vede solo il lancio fatto');
      assert.equal(m.state().usati, usati + liberi);
    }
  }
  assert.ok(k > 20);
});

test('diecimila: stesso numero di partenza, stessa partita; lo stato è solo JSON; apply non tocca lo stato dato', () => {
  const opt = resolveOptions(diecimila, {});
  const a = diecimila.setup({ seats: 5, options: opt, rng: createRng(seedOf(5)) });
  const b = diecimila.setup({ seats: 5, options: opt, rng: createRng(seedOf(5)) });
  const c = diecimila.setup({ seats: 5, options: opt, rng: createRng(seedOf(6)) });
  assert.deepEqual(a, b); assert.notDeepEqual(a.dadi, c.dadi);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.ok(a.dadi.every((d) => Number.isInteger(d) && d >= 1 && d <= 6));
  for (let f = 1; f <= 6; f++) assert.ok(Math.abs(a.dadi.filter((d) => d === f).length / a.dadi.length - 1 / 6) < 0.03);
  let s = stato({ dadi: [1, 5, 5, 3, 4, 6, 1, 2, 3] });
  for (const mossa of [LANCIA, tieni(0, 1, 2), LANCIA, tieni(0), FERMATI]){
    const prima = JSON.stringify(s);
    const dopo = diecimila.apply(s, 0, mossa);
    assert.equal(JSON.stringify(s), prima, `apply non tocca lo stato (${mossa.type})`);
    assert.notEqual(dopo, s);
    assert.deepEqual(JSON.parse(JSON.stringify(dopo)), dopo);
    s = dopo;
  }
  assert.deepEqual(s.punti, [300, 0]);
  // il sacco dei dadi finisce: si riparte dal primo
  let g = { ...stato(), dadi: [1, 2, 3, 4, 6, 6, 5, 2], usati: 6, liberi: 6 };
  g = diecimila.apply(g, 0, LANCIA);
  assert.deepEqual(g.lancio, [5, 2, 1, 2, 3, 4]); assert.equal(g.usati, 4);
});

test('diecimila: il motore accetta solo le mosse di legal e le opzioni previste', () => {
  const m = createMatch(diecimila, { seats: 2, seed: seedOf(3) });
  assert.deepEqual(m.options, { traguardo: 10000, combinazioni: 'base', entrata: 0, minimo: 0, ultimoGiro: 'si' });
  const t = m.status().turn;
  assert.throws(() => m.act(1 - t, LANCIA), RuleError);
  assert.throws(() => m.act(t, FERMATI), RuleError);
  assert.throws(() => m.act(t, { type: 'lancia', dadi: 6 }), RuleError);
  assert.throws(() => m.act(t, tieni(0)), RuleError);
  assert.throws(() => createMatch(diecimila, { seats: 2, seed: seedOf(3), options: { entrata: 600 } }), RuleError);
  assert.throws(() => createMatch(diecimila, { seats: 9, seed: seedOf(3) }), RuleError);
  assert.throws(() => createMatch(diecimila, { seats: 1, seed: seedOf(3) }), RuleError);
  for (const o of Object.values(diecimila.options)){
    assert.ok(o.label && o.help && o.values.includes(o.default));
    for (const v of o.values) assert.ok(o.names[v], `nome di ${v}`);
    assert.ok(!/soldi|scommess|vincit|—|–/i.test(JSON.stringify(o)));
  }
});

test('diecimila: il computer: i livelli scelgono in modo diverso e sempre tra le mosse valide', () => {
  const rnd = () => 0.99;
  // lancio 1, 1, 5 e tre dadi senza punti
  let s = gioca(stato({ dadi: [1, 1, 5, 2, 3, 4] }), 0, LANCIA);
  let v = diecimila.view(s, 0), legal = diecimila.legal(s, 0);
  assert.deepEqual(chooseMove(v, legal, { level: 'facile', rnd }), tieni(2), 'facile: il minimo');
  assert.deepEqual(chooseMove(v, legal, { level: 'normale', rnd }), tieni(0, 1, 2), 'normale: tutto');
  assert.deepEqual(chooseMove(v, legal, { level: 'bravo', rnd }), tieni(0), 'bravo: un 1 solo, per rilanciare cinque dadi');
  // un tris si tiene sempre
  s = gioca(stato({ dadi: [6, 6, 6, 2, 3, 4] }), 0, LANCIA);
  for (const level of ['facile', 'normale', 'bravo']) assert.deepEqual(chooseMove(diecimila.view(s, 0), diecimila.legal(s, 0), { level, rnd }), tieni(0, 1, 2));
  // fermarsi: 350 punti e due dadi da lanciare → fermi; 100 punti e cinque dadi → si rilancia
  s = gioca(stato({ dadi: [1, 1, 5, 5, 3, 4] }), 0, LANCIA, tieni(0, 1, 2, 3));
  for (const level of ['facile', 'normale', 'bravo']) assert.deepEqual(chooseMove(diecimila.view(s, 0), diecimila.legal(s, 0), { level, rnd }), FERMATI, level);
  s = gioca(stato({ dadi: [1, 2, 2, 3, 4, 6] }), 0, LANCIA, tieni(0));
  for (const level of ['facile', 'normale', 'bravo']) assert.deepEqual(chooseMove(diecimila.view(s, 0), diecimila.legal(s, 0), { level, rnd }), LANCIA, level);
  assert.deepEqual(chooseMove(diecimila.view(s, 0), diecimila.legal(s, 0), { level: 'facile', rnd: () => 0.1 }), FERMATI, 'facile si ferma anche presto, a caso');
  // chi arriva al traguardo si ferma
  s = gioca(stato({ options: { ultimoGiro: 'no' }, punti: [9900, 0], entrati: [true, false], dadi: [1, 2, 2, 3, 4, 6] }), 0, LANCIA, tieni(0));
  for (const level of ['facile', 'normale', 'bravo']) assert.deepEqual(chooseMove(diecimila.view(s, 0), diecimila.legal(s, 0), { level, rnd }), FERMATI, level);
  // nell'ultimo giro, sotto il primo non ci si ferma
  s = stato({ options: { ultimoGiro: 'si' }, punti: [9000, 10200], entrati: [true, true], dadi: [1, 1, 1, 5, 3, 4] });
  s = gioca({ ...s, finale: { da: 1 } }, 0, LANCIA, tieni(0, 1, 2, 3));
  for (const level of ['facile', 'normale', 'bravo']) assert.deepEqual(chooseMove(diecimila.view(s, 0), diecimila.legal(s, 0), { level, rnd }), LANCIA, level);
  // bravo indietro con un altro vicino al traguardo rischia di più: 400 punti e tre dadi
  const con = (punti) => gioca(stato({ punti, entrati: [true, true], dadi: [4, 4, 4, 2, 3, 6] }), 0, LANCIA, tieni(0, 1, 2));
  const calmo = con([5000, 5200]), indietro = con([5000, 9500]);
  assert.deepEqual(chooseMove(diecimila.view(calmo, 0), diecimila.legal(calmo, 0), { level: 'bravo', rnd }), FERMATI, '400 punti e tre dadi: fermo');
  assert.deepEqual(chooseMove(diecimila.view(indietro, 0), diecimila.legal(indietro, 0), { level: 'bravo', rnd }), LANCIA, 'indietro: rilancia');
  assert.equal(chooseMove(diecimila.view(s, 1), [], { level: 'bravo' }), null);
});

test('diecimila: 200 partite intere computer contro computer finiscono sempre, con un risultato coerente', () => {
  const LIVELLI = ['facile', 'normale', 'bravo'], TETTO = 30000;
  const ENTRATE = [0, 500, 1000, 0];
  let lento = 0, mosseTot = 0;
  for (let k = 0; k < 200; k++){
    const seats = 2 + k % 7;
    const options = { combinazioni: k % 2 ? 'ricche' : 'base', entrata: ENTRATE[k % 4], minimo: k % 7 < 3 ? 350 : 0, traguardo: k % 3 ? 10000 : 5000, ultimoGiro: k % 5 < 2 ? 'si' : 'no' };
    const seed = seedOf(k + 100), rnd = createRng(seedOf(k + 7)).next;
    const m = createMatch(diecimila, { seats, options, seed });
    let n = 0, prima = m.view(null).punti;
    while (!m.status().over){
      assert.ok(++n < TETTO, `partita ${k}: troppe mosse`);
      const t = m.status().turn, legal = m.legal(t), level = LIVELLI[(t + k) % 3];
      assert.ok(legal.length > 0 && legal.length <= 20);
      const t0 = performance.now();
      const mossa = chooseMove(m.view(t), legal, { level, rnd });
      lento = Math.max(lento, performance.now() - t0);
      assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(mossa)), `partita ${k}: ${level} sceglie una mossa valida`);
      m.act(t, mossa);
      const v = m.view(null);
      assert.ok(v.punti.every((p, i) => p >= prima[i] && p % 50 === 0), 'i punti segnati non scendono mai');
      assert.ok(v.punti.every((p, i) => (p > 0) === v.entrati[i]));
      if (options.entrata) assert.ok(v.punti.every((p) => p === 0 || p >= options.entrata));
      prima = v.punti;
    }
    mosseTot += n;
    const r = m.status().result;
    assert.equal(r.points.length, seats);
    const max = Math.max(...r.points);
    assert.ok(max >= options.traguardo, 'qualcuno è arrivato al traguardo');
    assert.deepEqual(r.winners, r.points.map((p, i) => (p === max ? i : -1)).filter((i) => i >= 0));
    assert.equal(r.draw, r.winners.length > 1);
    assert.equal(r.motivo, options.ultimoGiro === 'si' ? 'ultimo-giro' : 'traguardo');
    if (options.ultimoGiro === 'no') assert.equal(r.points.filter((p) => p >= options.traguardo).length, 1);
    for (let p = 0; p < seats; p++) assert.deepEqual(m.legal(p), []);
    // il rigioco dal numero di partenza e dal registro dà la stessa partita
    if (k % 10 === 0){
      const snap = m.snapshot();
      const r2 = replay(diecimila, { seats, options, seed, log: snap.log });
      assert.deepEqual(r2.state(), snap.state);
      assert.deepEqual(r2.status(), m.status());
    }
  }
  assert.ok(lento < 300, `il computer sceglie in fretta (al più ${Math.round(lento)} ms)`);
  assert.ok(mosseTot > 200 * 30);
});

test('diecimila: pausa dopo ogni mossa', () => {
  const s = gioca(stato({ dadi: [1, 2, 3, 4, 6, 6] }), 0, LANCIA);
  assert.equal(diecimila.pausa(s), LANCIO_MS);
  assert.ok(diecimila.pausa(gioca(s, 0, tieni(0))) > 0);
  assert.ok(diecimila.pausa(gioca(s, 0, tieni(0), FERMATI)) > 0);
});

// ── la regia del tavolo (ui.js, 13 §5): frasi della TV, dadi accesi e spenti, «Nel turno», barre, scene ──

const uiState = (s, seat = null) => {
  const members = ['Anna', 'Bruno', 'Carla', 'Dario'].slice(0, s.n).map((name, i) => ({ id: `g${i}`, name, seat: i }));
  return { table: { phase: 'partita', members }, me: seat == null ? null : { seat }, view: diecimila.view(s, seat), legal: seat == null ? [] : diecimila.legal(s, seat), status: diecimila.status(s) };
};
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Il pezzo di HTML del posto seat, fino al posto dopo (o ai posti finiti). */
const posto = (html, seat) => { const i = html.indexOf(`data-k="dc-posto-${seat}"`); const j = html.indexOf('data-k="dc-posto-', i + 10); return html.slice(i, j < 0 ? html.indexOf('dc-centro', i) : j); };
const centroDi = (html) => html.slice(html.indexOf('class="dc-centro"'));
const testo = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

test('diecimila regia: la frase della TV dice di chi è il turno e che cosa deve fare', () => {
  let s = stato({ dadi: [1, 5, 2, 3, 4, 6] });
  assert.match(ui.moment(uiState(s)), /Tocca ad Anna.* <small>lancia<\/small>$/);
  s = gioca(s, 0, LANCIA);
  assert.match(ui.moment(uiState(s)), / <small>sceglie i dadi<\/small>$/);
  s = gioca(s, 0, tieni(0));
  assert.match(ui.moment(uiState(s)), / <small>rilancia o si ferma<\/small>$/);
  assert.match(testo(ui.moment(uiState(s))), /Tocca ad Anna rilancia o si ferma$/);
  // con la soglia d'entrata non ancora fatta ci si può solo rilanciare: la frase dice quanti punti servono davvero
  let t = stato({ options: { entrata: 500 }, punti: [0, 800], entrati: [false, true], dadi: [1, 1, 5, 5, 3, 4] });
  t = gioca(t, 0, LANCIA, tieni(0, 1, 2, 3));
  assert.match(ui.moment(uiState(t)), / <small>deve rilanciare: per entrare servono 500<\/small>$/);
  t = stato({ options: { entrata: 1000 }, turn: 1, punti: [0, 0], entrati: [false, false], dadi: [5, 2, 3, 4, 6, 6] });
  assert.match(ui.moment(uiState(gioca(t, 1, LANCIA, tieni(0)))), /Tocca a Bruno.* <small>deve rilanciare: per entrare servono 1000<\/small>$/);
  // a partita finita niente frase
  const fine = gioca(stato({ n: 3, turn: 1, options: { ultimoGiro: 'no' }, punti: [9000, 9900, 4000], entrati: [true, true, true], dadi: [1, 2, 3, 4, 6, 6] }), 1, LANCIA, tieni(0), FERMATI);
  assert.equal(ui.moment(uiState(fine)), '');
});

test('diecimila regia: mentre si sceglie i dadi che fanno punti restano accesi e gli altri si spengono; i dadi entrano una volta per lancio', () => {
  let s = gioca(stato({ dadi: [1, 5, 2, 3, 4, 6, /* poi */ 5, 2, 3, 4, 6] }), 0, LANCIA);
  let tv = centroDi(ui.table(uiState(s)));
  assert.match(tv, /<div class="dc-lancio dc-sceglie" data-evita data-k="dc-l-1"><span class="anima-una au-dadi" data-anima="dc-lancio-1"/);
  const dadi = [...tv.matchAll(/class="dc-dado( dc-muto)?"\s+role="img" aria-label="(\d)"/g)].map(([, muto, n]) => `${n}${muto ? '-' : '+'}`);
  assert.deepEqual(dadi, ['1+', '5+', '2-', '3-', '4-', '6-'], 'accesi solo l’1 e il 5, gli unici numeri nelle mosse a punti');
  assert.ok(!/Fanno|\d+ punti|tris|scala|coppie|conviene|%/.test(testo(tv)), 'nessuna somma, nessun nome di combinazione, nessun consiglio');
  // messo da parte l'1: il lancio è lo stesso (stessa chiave, niente nuova entrata), nessun dado spento
  s = gioca(s, 0, tieni(0));
  tv = centroDi(ui.table(uiState(s)));
  assert.match(tv, /<div class="dc-lancio" data-evita data-k="dc-l-1"><span class="anima-una au-dadi" data-anima="dc-lancio-1"/);
  assert.ok(!tv.includes('dc-muto'));
  // nuovo lancio: nuova chiave, i dadi rientrano rotolando
  s = gioca(s, 0, LANCIA);
  assert.match(centroDi(ui.table(uiState(s))), /data-k="dc-l-3"><span class="anima-una au-dadi" data-anima="dc-lancio-3"/);
  // il lancio senza punti: i dadi spenti (dc-perso), con la loro entrata
  const perso = gioca(stato({ dadi: [2, 2, 3, 3, 4, 6] }), 0, LANCIA);
  assert.match(centroDi(ui.table(uiState(perso))), /<div class="dc-lancio dc-perso" data-evita data-k="dc-l-1"><span class="anima-una au-dadi" data-anima="dc-lancio-1"/);
  // il telefono di chi gioca continua a spegnere i dadi che non fanno punti nella mano
  const mano = ui.hand(uiState(gioca(stato({ dadi: [1, 5, 2, 3, 4, 6] }), 0, LANCIA), 0), null);
  assert.equal((mano.match(/dc-muto/g) || []).length, 4);
});

test('diecimila regia: «Nel turno» sta fisso accanto ai dadi finché c’è un turno, anche a 0', () => {
  let s = stato({ dadi: [1, 5, 2, 3, 4, 6] });
  assert.match(ui.table(uiState(s)), /<p class="dc-turno" data-evita role="img" aria-label="0 punti in questo turno"><span>Nel turno<\/span> <b>0<\/b><\/p>/);
  s = gioca(s, 0, LANCIA, tieni(0, 1));
  assert.match(ui.table(uiState(s)), /aria-label="150 punti in questo turno"><span>Nel turno<\/span> <b>150<\/b>/);
  assert.match(ui.table(uiState(s)), /<div class="dc-centro"><div class="dc-gioco">.*<\/div><p class="dc-turno"/s);
  const fine = gioca(stato({ n: 3, turn: 1, options: { ultimoGiro: 'no' }, punti: [9000, 9900, 4000], entrati: [true, true, true], dadi: [1, 2, 3, 4, 6, 6] }), 1, LANCIA, tieni(0), FERMATI);
  assert.ok(!ui.table(uiState(fine)).includes('dc-turno'), 'a partita finita non c’è più un turno');
});

test('diecimila regia: sotto il totale di ogni posto una barra verso il traguardo', () => {
  const s = stato({ n: 3, punti: [2500, 0, 12000], entrati: [true, false, true] });
  const tv = ui.table(uiState(s));
  assert.match(posto(tv, 0), /<span class="dc-tot">.*<span class="dc-strada" aria-hidden="true"><i style="transform: scaleX\(0\.25\)"><\/i><\/span><\/span>/s);
  assert.match(posto(tv, 1), /scaleX\(0\)/);
  assert.match(posto(tv, 2), /scaleX\(1\)/, 'oltre il traguardo la barra resta piena');
  const t = stato({ options: { traguardo: 5000 }, punti: [1234, 0] });
  assert.match(posto(ui.table(uiState(t)), 0), /scaleX\(0\.25\)/);
});

test('diecimila regia: le scene del turno («Niente punti», «+350», «Anna entra», «Ultimo giro»), finché sono l’ultima mossa', () => {
  // lancio senza punti dopo 1000 punti nel turno: al centro, livello 3, con chi perde quanto
  let s = gioca(stato({ punti: [400, 0], entrati: [true, false], dadi: [1, 1, 1, 2, 3, 4, /* poi */ 2, 3, 6] }), 0, LANCIA, tieni(0, 1, 2), LANCIA);
  assert.deepEqual(segni(ui.table(uiState(s))), [{ k: 'scena-diecimila-3', livello: '3', titolo: 'Niente punti', sotto: 'Anna perde 1000' }]);
  assert.deepEqual(segni(ui.table(uiState(s, 0))), [{ k: 'scena-diecimila-3', livello: '3', titolo: 'Niente punti', sotto: 'Anna perde 1000' }], 'anche sul telefono di Anna il nome, mai «tu»');
  s = gioca(s, 1, LANCIA);
  assert.ok(!segni(ui.table(uiState(s))).length, 'il lancio dopo toglie la scena');
  // senza punti al primo lancio: solo il nome
  const subito = gioca(stato({ dadi: [2, 2, 3, 3, 4, 6] }), 0, LANCIA);
  assert.deepEqual(segni(ui.table(uiState(subito))), [{ k: 'scena-diecimila-1', livello: '3', titolo: 'Niente punti', sotto: 'Anna' }]);
  // chi si ferma: «+50» al suo posto (livello 2); senza soglia d'entrata niente «entra»
  let f = gioca(stato({ dadi: [5, 2, 3, 4, 6, 6] }), 0, LANCIA, tieni(0), FERMATI);
  let tv = ui.table(uiState(f));
  assert.deepEqual(segni(posto(tv, 0)), [{ k: 'scena-diecimila-3-ferma', livello: '2', titolo: '+50', sotto: 'Anna' }]);
  assert.deepEqual(segni(tv).length, 1);
  assert.deepEqual(segni(ui.table(uiState(f, 0))), [{ k: 'scena-diecimila-3-ferma', livello: '2', titolo: '+50' }], 'sul telefono di Anna senza il nome');
  // con la soglia d'entrata, chi entra: «+500» e «Anna entra»
  let e = stato({ options: { entrata: 500 }, punti: [0, 800], entrati: [false, true], dadi: [1, 1, 5, 5, 3, 4, /* due */ 1, 5, /* sei */ 5, 2, 3, 3, 4, 6] });
  e = gioca(e, 0, LANCIA, tieni(0, 1, 2, 3), LANCIA, tieni(0, 1), LANCIA, tieni(0), FERMATI);
  assert.deepEqual(segni(posto(ui.table(uiState(e)), 0)), [
    { k: 'scena-diecimila-7-ferma', livello: '2', titolo: '+500', sotto: 'Anna' },
    { k: 'scena-diecimila-7-entra', livello: '2', titolo: 'Anna entra' }]);
  // chi è già entrato non «entra» di nuovo
  let g = stato({ options: { entrata: 1000 }, turn: 1, punti: [0, 1000], entrati: [false, true], dadi: [5, 2, 3, 4, 6, 6] });
  g = gioca(g, 1, LANCIA, tieni(0), FERMATI);
  assert.deepEqual(segni(ui.table(uiState(g))).map((x) => x.titolo), ['+50']);
  // chi apre l'ultimo giro: «+100» al suo posto e «Ultimo giro» al centro (livello 3)
  const u = gioca(stato({ n: 3, turn: 1, options: { ultimoGiro: 'si' }, punti: [9500, 9900, 9800], entrati: [true, true, true], dadi: [1, 2, 3, 4, 6, 6] }), 1, LANCIA, tieni(0), FERMATI);
  tv = ui.table(uiState(u));
  assert.deepEqual(segni(posto(tv, 1)), [{ k: 'scena-diecimila-3-ferma', livello: '2', titolo: '+100', sotto: 'Bruno' }]);
  assert.deepEqual(segni(centroDi(tv)), [{ k: 'scena-diecimila-3-giro', livello: '3', titolo: 'Ultimo giro', sotto: 'Bruno' }]);
  // a partita finita nessuna scena: c'è la fine
  const fine = gioca(stato({ n: 3, turn: 1, options: { ultimoGiro: 'no' }, punti: [9000, 9900, 4000], entrati: [true, true, true], dadi: [1, 2, 3, 4, 6, 6] }), 1, LANCIA, tieni(0), FERMATI);
  assert.deepEqual(segni(ui.table(uiState(fine))), []);
  // nessuna scena per le mosse di tutti i giorni: lanciare e mettere da parte
  const solito = gioca(stato({ dadi: [1, 5, 2, 3, 4, 6] }), 0, LANCIA);
  assert.deepEqual(segni(ui.table(uiState(solito))), []);
  assert.deepEqual(segni(ui.table(uiState(gioca(solito, 0, tieni(0))))), []);
});

test('diecimila regia: i testi nuovi non usano parole vietate né lineette', () => {
  const stati = [stato({ dadi: [1, 5, 2, 3, 4, 6] })];
  stati.push(gioca(stati[0], 0, LANCIA)); stati.push(gioca(stati[1], 0, tieni(0)));
  stati.push(gioca(stato({ dadi: [2, 2, 3, 3, 4, 6] }), 0, LANCIA));
  for (const s of stati) for (const seat of [null, 0, 1]){
    const html = `${ui.table(uiState(s, seat))}${ui.moment(uiState(s, seat))}`;
    assert.ok(!/soldi|scommess|vincit|premio|probabil|—|–/i.test(html), html);
  }
});
