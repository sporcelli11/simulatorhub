import test from 'node:test';
import assert from 'node:assert/strict';
import backgammon, { destinazione, mosseValide, sequenze, pip, valoreVittoria, propria, VIA, PEDINE, LANCIO_MS, MOSSA_MS, RADDOPPIO_MS, puoRaddoppiare } from '../../games/backgammon/rules.js';
import { chooseMove, voto, probabilita, vuoleRaddoppiare, accettaRaddoppio } from '../../games/backgammon/bot.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const LANCIA = { type: 'lancia' }, PASSA = { type: 'passa' }, AVANTI = { type: 'avanti' };
const muovi = (da, dado) => ({ type: 'muovi', da, dado });

/**
 * Uno stato fatto a mano. p0 e p1: { punta: quante } con i numeri comuni delle punte (1-24 visti dal posto 0).
 * Le pedine che mancano per arrivare a 15 sono già uscite, se `fuori` non è dato.
 */
function stato({ p0 = {}, p1 = {}, barra = [0, 0], fuori, turn = 0, resto = [], phase = 'mossa', punti = 1, dadi = '123456', punteggio = [0, 0] }){
  const punte = Array.from({ length: 24 }, () => ({ posto: null, n: 0 }));
  const conta = [barra[0], barra[1]];
  [p0, p1].forEach((mappa, posto) => {
    for (const [punta, n] of Object.entries(mappa)){
      assert.equal(punte[punta - 1].n, 0, 'due colori sulla stessa punta');
      punte[punta - 1] = { posto, n }; conta[posto] += n;
    }
  });
  return {
    n: 2, options: { punti }, dadi: Array.isArray(dadi) ? dadi.join('') : dadi, i: 0, partita: 1, punteggio, storia: [], last: null,
    punte, barra: barra.slice(), fuori: fuori || [PEDINE - conta[0], PEDINE - conta[1]],
    phase, turn, lancio: resto.length ? [resto[0], resto[resto.length - 1]] : null, resto: resto.slice(), mosse: [],
    apertura: { lanci: [null, null], pari: 0 }, esito: null,
  };
}
const ordina = (mosse) => mosse.map((m) => JSON.stringify(m)).sort();
const uguali = (a, b, msg) => assert.deepEqual(ordina(a), ordina(b), msg);
const pedine = (s, posto) => s.punte.reduce((t, p) => t + (p.posto === posto ? p.n : 0), 0) + s.barra[posto] + s.fuori[posto];
/** Una partita nuova con i dadi decisi da chi prova. */
function conDadi(dadi, options = {}){
  const s = backgammon.setup({ seats: 2, options: { punti: 1, ...options }, rng: createRng(seedOf(1)) });
  return { ...s, dadi: dadi.join('') };
}

test('backgammon: disposizione iniziale (2 sulla 24, 5 sulla 13, 3 sulla 8, 5 sulla 6 per ognuno), 167 pip a testa', () => {
  const s = backgammon.setup({ seats: 2, options: { punti: 1 }, rng: createRng(seedOf(7)) });
  assert.equal(s.phase, 'apertura');
  const di = (punta) => s.punte[punta - 1];
  assert.deepEqual([di(24), di(13), di(8), di(6)], [{ posto: 0, n: 2 }, { posto: 0, n: 5 }, { posto: 0, n: 3 }, { posto: 0, n: 5 }]);
  assert.deepEqual([di(1), di(12), di(17), di(19)], [{ posto: 1, n: 2 }, { posto: 1, n: 5 }, { posto: 1, n: 3 }, { posto: 1, n: 5 }]);
  // il posto 1 è lo specchio del posto 0: la sua punta «propria» q è la 25 − q
  for (const [punta, n] of VIA[0]) assert.deepEqual(di(25 - punta), { posto: 1, n });
  assert.equal(s.punte.filter((p) => p.n).length, 8);
  assert.equal(pedine(s, 0), 15); assert.equal(pedine(s, 1), 15);
  assert.deepEqual([pip(s, 0), pip(s, 1)], [167, 167]);
  assert.deepEqual(s.barra, [0, 0]); assert.deepEqual(s.fuori, [0, 0]);
  assert.match(s.dadi, /^[1-6]{1000,}$/);
  assert.equal(propria(1, 1), 24); assert.equal(propria(0, 6), 6);
});

test('backgammon: lancio d’apertura, un dado a testa; pari si rilancia; il più alto comincia e gioca quei due dadi', () => {
  let s = conDadi([3, 3, 2, 5, 6, 6]);
  assert.deepEqual(backgammon.legal(s, 0), [LANCIA]); assert.deepEqual(backgammon.legal(s, 1), []);
  s = backgammon.apply(s, 0, LANCIA);
  assert.deepEqual(s.apertura.lanci, [3, null]); assert.equal(s.turn, 1);
  assert.deepEqual(backgammon.legal(s, 0), []);
  s = backgammon.apply(s, 1, LANCIA);
  assert.equal(s.phase, 'apertura', 'pari: si rilancia'); assert.equal(s.turn, 0);
  assert.deepEqual(s.apertura, { lanci: [null, null], pari: 1 }); assert.deepEqual(s.last.pari, [3, 3]);
  s = backgammon.apply(backgammon.apply(s, 0, LANCIA), 1, LANCIA);
  assert.equal(s.phase, 'mossa'); assert.equal(s.turn, 1, 'il 5 batte il 2');
  assert.deepEqual(s.lancio, [2, 5]); assert.deepEqual(s.resto, [2, 5]); assert.equal(s.last.comincia, 1);
  assert.deepEqual(backgammon.legal(s, 0), []);
  // il posto 1 muove in senso crescente: 1 → 3 con il 2, 12 → 17 con il 5
  const valide = backgammon.legal(s, 1);
  assert.ok(valide.some((m) => m.da === 1 && m.dado === 2)); assert.ok(valide.some((m) => m.da === 12 && m.dado === 5));
  assert.ok(!valide.some((m) => m.da === 1 && m.dado === 5), 'la 6 è chiusa dalle cinque pedine dell’altro');
  s = backgammon.apply(s, 1, muovi(12, 5));
  assert.deepEqual(s.last, { type: 'muovi', posto: 1, da: 12, a: 17, dado: 5, colpita: false, n: 5 });
  assert.deepEqual(s.resto, [2]); assert.equal(s.turn, 1);
  s = backgammon.apply(s, 1, muovi(1, 2));
  assert.equal(s.turn, 0, 'usati i due dadi il turno passa da solo'); assert.equal(s.phase, 'lancio'); assert.deepEqual(s.resto, []);
  // poi si lanciano due dadi: 6 e 6, quattro mosse
  s = backgammon.apply(s, 0, LANCIA);
  assert.deepEqual(s.lancio, [6, 6]); assert.deepEqual(s.resto, [6, 6, 6, 6]);
  // con il posto 0 più alto comincia lui
  let t = conDadi([6, 1]);
  t = backgammon.apply(backgammon.apply(t, 0, LANCIA), 1, LANCIA);
  assert.equal(t.turn, 0); assert.deepEqual(t.resto, [6, 1]);
});

test('backgammon: sensi opposti, punta chiusa con due pedine, pedina sola colpita e mandata sulla barra', () => {
  let s = stato({ p0: { 13: 2, 8: 1 }, p1: { 10: 2, 7: 1, 5: 1 }, resto: [3, 1] });
  // 13 − 3 = 10 chiusa; 8 − 3 = 5 colpisce; 8 − 1 = 7 colpisce; 13 − 1 = 12 libera
  uguali(backgammon.legal(s, 0), [muovi(13, 1), muovi(8, 3), muovi(8, 1)]);
  const prima = structuredClone(s);
  const t = backgammon.apply(s, 0, muovi(8, 3));
  assert.deepEqual(s, prima, 'apply non modifica lo stato dato');
  assert.deepEqual(t.last, { type: 'muovi', posto: 0, da: 8, a: 5, dado: 3, colpita: true, n: 1 });
  assert.deepEqual(t.punte[4], { posto: 0, n: 1 }); assert.deepEqual(t.punte[7], { posto: null, n: 0 });
  assert.deepEqual(t.barra, [0, 1]);
  assert.equal(pedine(t, 0), 15); assert.equal(pedine(t, 1), 15);
  assert.deepEqual(t.mosse, [{ da: 8, a: 5, dado: 3, colpita: true }]);
  // il posto 1 va in senso crescente
  s = stato({ p0: { 20: 2, 15: 1 }, p1: { 12: 1 }, turn: 1, resto: [3] });
  uguali(backgammon.legal(s, 1), [muovi(12, 3)]);
  assert.equal(backgammon.apply(s, 1, muovi(12, 3)).barra[0], 1);
  assert.equal(destinazione(0, 13, 3), 10); assert.equal(destinazione(1, 12, 3), 15);
  assert.equal(destinazione(0, 'barra', 2), 23); assert.equal(destinazione(1, 'barra', 2), 2);
  assert.equal(destinazione(0, 3, 3), 'fuori'); assert.equal(destinazione(0, 2, 6), 'fuori'); assert.equal(destinazione(1, 22, 3), 'fuori');
});

test('backgammon: dalla barra si rientra prima di ogni altra mossa, nella casa dell’altro, solo su una punta aperta', () => {
  // posto 0: il dado d fa rientrare sulla 25 − d. La 22 (dado 3) è chiusa, la 20 (dado 5) ha una pedina sola
  let s = stato({ p0: { 13: 3, 6: 3 }, p1: { 22: 2, 20: 1 }, barra: [1, 0], resto: [3, 5] });
  uguali(backgammon.legal(s, 0), [muovi('barra', 5)]);
  assert.throws(() => backgammon.apply(s, 0, muovi(13, 5)), (e) => e instanceof RuleError && /barra/.test(e.message));
  assert.throws(() => backgammon.apply(s, 0, muovi('barra', 3)), RuleError);
  s = backgammon.apply(s, 0, muovi('barra', 5));
  assert.deepEqual(s.last, { type: 'muovi', posto: 0, da: 'barra', a: 20, dado: 5, colpita: true, n: 1 });
  assert.deepEqual(s.barra, [0, 1]);
  assert.ok(backgammon.legal(s, 0).every((m) => m.dado === 3 && m.da !== 'barra'));
  // due pedine sulla barra e un solo dado che entra: si gioca quello e poi si passa (l'altra pedina resta sulla barra)
  s = stato({ p0: { 13: 3 }, p1: { 22: 2 }, barra: [2, 0], resto: [3, 5] });
  uguali(backgammon.legal(s, 0), [muovi('barra', 5)]);
  s = backgammon.apply(s, 0, muovi('barra', 5));
  assert.deepEqual(backgammon.legal(s, 0), [PASSA]);
  assert.throws(() => backgammon.apply(s, 0, muovi(13, 3)), RuleError);
  s = backgammon.apply(s, 0, PASSA);
  assert.deepEqual(s.last, { type: 'passa', posto: 0, dadi: [3], n: 2 }); assert.equal(s.turn, 1); assert.equal(s.phase, 'lancio');
  // tutte e due le punte chiuse: solo «passa»
  s = stato({ p0: { 13: 3 }, p1: { 22: 2, 20: 2 }, barra: [1, 0], resto: [3, 5] });
  assert.deepEqual(backgammon.legal(s, 0), [PASSA]);
  // il posto 1 rientra sulla punta del dado (1-6)
  s = stato({ p0: { 4: 2, 2: 1 }, p1: { 12: 2 }, barra: [0, 1], turn: 1, resto: [4, 2] });
  uguali(backgammon.legal(s, 1), [muovi('barra', 2)]);
  assert.equal(backgammon.apply(s, 1, muovi('barra', 2)).last.a, 2);
  // «passa» non vale se si può muovere
  s = stato({ p0: { 13: 3 }, p1: {}, resto: [3, 5] });
  assert.throws(() => backgammon.apply(s, 0, PASSA), RuleError);
});

test('backgammon: obbligo di usare tutti e due i dadi; se uno solo, il più alto; se il più alto non si può, l’altro', () => {
  // una pedina sola sulla 10, dadi 5 e 4, la 5 è chiusa: prima il 4 (10 → 6), poi il 5 (6 → 1). Il 5 subito no (chiusa)
  let s = stato({ p0: { 10: 1 }, p1: { 5: 2 }, resto: [5, 4] });
  uguali(backgammon.legal(s, 0), [muovi(10, 4)]);
  // due pedine: il 6 dalla 13 va, ma poi l'1 non si potrebbe più giocare; l'1 prima e il 6 dopo sì
  // 13 → 7 con il 6 lascia la 8 e la 7: 8 − 1 = 7 va. Costruiamo il caso vero: giocare un dado blocca l'altro.
  // pedine sulla 7 e sulla 3; dadi 6 e 4; chiuse la 1 (7 − 6) e... la 3 − 4 esce solo con tutte in casa.
  // 7 → 3 con il 4 porta tutte in casa, poi il 6 toglie una pedina dalla 3 (dado più alto): due dadi.
  // 3 «fuori» con il 4 subito non si può (la 7 non è in casa); il 6 dalla 7 va sulla 1, poi il 4 toglie la 3: due dadi.
  s = stato({ p0: { 7: 1, 3: 1 }, p1: {}, resto: [6, 4] });
  uguali(backgammon.legal(s, 0), [muovi(7, 6), muovi(7, 4)]);
  // un dado solo giocabile, ognuno dei due da solo sì: tocca al più alto.
  // pedine sulla 9 e sulla 3, dadi 6 e 2, la 1 chiusa. 9 → 3 (6) poi il 2 no (3 − 2 = 1 chiusa, non si esce con il 2
  // dalla 3); 9 → 7 (2) poi il 6 no (7 − 6 = 1 chiusa; la 3 non esce perché la 7 è fuori casa).
  s = stato({ p0: { 9: 1, 3: 1 }, p1: { 1: 2 }, resto: [6, 2] });
  uguali(backgammon.legal(s, 0), [muovi(9, 6)]);
  assert.throws(() => backgammon.apply(s, 0, muovi(9, 2)), (e) => e instanceof RuleError && /più alto/.test(e.message));
  s = backgammon.apply(s, 0, muovi(9, 6));
  assert.deepEqual(backgammon.legal(s, 0), [PASSA], 'il 2 non si può più giocare');
  // lo stesso con i dadi scritti nell'altro ordine
  uguali(backgammon.legal(stato({ p0: { 9: 1, 3: 1 }, p1: { 1: 2 }, resto: [2, 6] }), 0), [muovi(9, 6)]);
  // il più alto non si può giocare per niente: si gioca il più basso
  s = stato({ p0: { 10: 1 }, p1: { 4: 2, 1: 2 }, resto: [6, 3] });
  uguali(backgammon.legal(s, 0), [muovi(10, 3)]);
  s = backgammon.apply(s, 0, muovi(10, 3));
  assert.deepEqual(backgammon.legal(s, 0), [PASSA]);
  // una mossa che impedirebbe di usare l'altro dado non è offerta: sulla 12 e sulla 8, dadi 4 e 3, chiuse 5, 4 e 1.
  // 12 → 8 (4) poi 8 → 5 no, 8 − 3 = 5 chiusa per tutte e due: un dado solo. 12 → 9 (3) poi 9 → 5 no, 8 → 4 no: uno.
  // 8 → 4 no. 8 → 5 no. Quindi un dado solo, tutti e due possibili: il 4.
  s = stato({ p0: { 12: 1, 8: 1 }, p1: { 5: 2, 4: 2, 1: 2 }, resto: [4, 3] });
  uguali(backgammon.legal(s, 0), [muovi(12, 4)]);
  // qui invece 12 → 9 (3) e poi 9 → 5 (4) con la 5 aperta: due dadi, e il 4 dalla 12 poi il 3 dalla 8 (8 → 5)
  s = stato({ p0: { 12: 1, 8: 1 }, p1: { 4: 2, 1: 2 }, resto: [4, 3] });
  uguali(backgammon.legal(s, 0), [muovi(12, 4), muovi(12, 3), muovi(8, 3)]);
  // tutte le sequenze del computer usano due dadi
  assert.ok(sequenze(s, 0).every((q) => q.mosse.length === 2));
});

test('backgammon: i doppi si giocano quattro volte, o quante più volte si può', () => {
  let s = conDadi([6, 1, 3, 3, 2, 2]);
  s = backgammon.apply(backgammon.apply(s, 0, LANCIA), 1, LANCIA);
  s = backgammon.apply(backgammon.apply(s, 0, muovi(13, 6)), 0, muovi(8, 1));
  s = backgammon.apply(s, 1, LANCIA);
  assert.deepEqual(s.lancio, [3, 3]); assert.deepEqual(s.resto, [3, 3, 3, 3]);
  for (let k = 0; k < 4; k++){
    assert.equal(s.turn, 1); assert.equal(s.resto.length, 4 - k);
    s = backgammon.apply(s, 1, backgammon.legal(s, 1)[0]);
  }
  assert.equal(s.turn, 0); assert.equal(s.phase, 'lancio');
  assert.equal(pip(s, 1), 167 - 12);
  // solo due dei quattro: una pedina sulla 10, la 1 chiusa: 10 → 7 → 4, poi 4 − 3 = 1 chiusa
  s = stato({ p0: { 10: 1 }, p1: { 1: 2 }, resto: [3, 3, 3, 3] });
  s = backgammon.apply(backgammon.apply(s, 0, muovi(10, 3)), 0, muovi(7, 3));
  assert.deepEqual(s.resto, [3, 3]); assert.deepEqual(backgammon.legal(s, 0), [PASSA]);
  // con un doppio non si offre una mossa che fa giocare meno dadi: sulla 9 e sulla 6, doppio 3, chiusa la 3.
  // 9 → 6, poi 6 → 3 no: un dado solo in ogni caso
  s = stato({ p0: { 9: 1, 6: 1 }, p1: { 3: 2 }, resto: [3, 3, 3, 3] });
  uguali(backgammon.legal(s, 0), [muovi(9, 3)]);
});

test('backgammon: uscita solo con tutte le pedine in casa; dado esatto; dado più alto solo dalla punta più alta', () => {
  // una pedina fuori casa: non si esce
  let s = stato({ p0: { 7: 1, 4: 2 }, p1: {}, resto: [4] });
  uguali(backgammon.legal(s, 0), [muovi(7, 4)]);
  assert.throws(() => backgammon.apply(s, 0, muovi(4, 4)), (e) => e instanceof RuleError && /tutte in casa/.test(e.message));
  // una pedina sulla barra: non si esce
  s = stato({ p0: { 4: 2 }, p1: {}, barra: [1, 0], resto: [4] });
  uguali(backgammon.legal(s, 0), [muovi('barra', 4)]);
  // dado esatto: esce dalla 4, oppure si muove dentro casa (la 6 → 2). Togliere non è un obbligo
  s = stato({ p0: { 6: 1, 4: 1, 2: 1 }, p1: {}, resto: [4] });
  uguali(backgammon.legal(s, 0), [muovi(6, 4), muovi(4, 4)]);
  let t = backgammon.apply(s, 0, muovi(4, 4));
  assert.equal(t.last.a, 'fuori'); assert.equal(t.fuori[0], 13);
  // dado più alto del necessario: esce solo la pedina della punta più alta occupata
  s = stato({ p0: { 4: 1, 2: 1 }, p1: {}, resto: [6] });
  uguali(backgammon.legal(s, 0), [muovi(4, 6)]);
  assert.throws(() => backgammon.apply(s, 0, muovi(2, 6)), (e) => e instanceof RuleError && /più lontana/.test(e.message));
  // dado più basso della punta più alta: si muove, non si toglie una pedina più bassa
  s = stato({ p0: { 4: 1, 2: 1 }, p1: {}, resto: [3] });
  uguali(backgammon.legal(s, 0), [muovi(4, 3)]);
  // …e se quella mossa è chiusa, con quel dado non si fa niente (la 2 non esce con il 3 finché c'è la 4)
  s = stato({ p0: { 4: 1, 2: 1 }, p1: { 1: 2 }, resto: [3] });
  assert.deepEqual(backgammon.legal(s, 0), [PASSA]);
  // il posto 1 esce dalla sua casa (19-24): la 21 è la sua punta 4
  s = stato({ p0: {}, p1: { 21: 1, 23: 1 }, turn: 1, resto: [4, 6] });
  uguali(backgammon.legal(s, 1), [muovi(21, 4), muovi(21, 6)]);
  t = backgammon.apply(s, 1, muovi(21, 6));
  assert.equal(t.last.a, 'fuori');
  uguali(backgammon.legal(t, 1), [muovi(23, 4)]);
  // 6 e 1 con pedine sulla 5 e sulla 1 (tutte in casa): i due dadi tolgono due pedine in qualunque ordine
  s = stato({ p0: { 5: 1, 1: 1 }, p1: { 24: 1 }, resto: [6, 1] });
  uguali(backgammon.legal(s, 0), [muovi(5, 6), muovi(5, 1), muovi(1, 1)]);
});

test('backgammon: fine partita semplice (1), gammon (2), backgammon (3)', () => {
  const fine = (p1, extra = {}) => backgammon.apply(stato({ p0: { 1: 1 }, p1, resto: [1], ...extra }), 0, muovi(1, 1));
  // semplice: chi perde ha già tolto almeno una pedina
  let s = fine({ 20: 14 });
  assert.equal(s.phase, 'over'); assert.deepEqual(s.esito, { vincitore: 0, valore: 1, tipo: 'semplice', base: 1, cubo: 1 });
  assert.deepEqual(backgammon.status(s), { over: true, turn: null, result: { points: [1, 0], winners: [0], draw: false, tipo: 'semplice', valore: 1, cubo: 1, partite: 1, storia: [{ partita: 1, vincitore: 0, valore: 1, tipo: 'semplice', cubo: 1 }] } });
  assert.deepEqual(backgammon.legal(s, 0), []); assert.deepEqual(backgammon.legal(s, 1), []);
  assert.throws(() => backgammon.apply(s, 1, LANCIA), RuleError);
  // gammon: nessuna pedina tolta, nessuna sulla barra né nella casa di chi vince (1-6 per il posto 0)
  s = fine({ 20: 10, 7: 5 });
  assert.equal(s.esito.tipo, 'gammon'); assert.deepEqual(s.punteggio, [2, 0]);
  // backgammon: una pedina ancora nella casa di chi vince
  s = fine({ 20: 14, 6: 1 });
  assert.equal(s.esito.tipo, 'backgammon'); assert.deepEqual(s.punteggio, [3, 0]);
  // backgammon: una pedina sulla barra
  s = fine({ 20: 14 }, { barra: [0, 1] });
  assert.equal(s.esito.tipo, 'backgammon');
  // vince il posto 1: la sua casa sono le punte 19-24
  const fine1 = (p0, barra = [0, 0]) => backgammon.apply(stato({ p0, p1: { 24: 1 }, turn: 1, resto: [3], barra }), 1, muovi(24, 3));
  assert.equal(fine1({ 3: 14 }).esito.tipo, 'semplice');
  assert.equal(fine1({ 3: 15 }).esito.tipo, 'gammon');
  assert.equal(fine1({ 18: 15 }).esito.tipo, 'gammon');
  assert.equal(fine1({ 3: 14, 19: 1 }).esito.tipo, 'backgammon');
  assert.equal(fine1({ 3: 14 }, [1, 0]).esito.tipo, 'backgammon');
  assert.deepEqual(fine1({ 3: 15 }).punteggio, [0, 2]);
  assert.equal(valoreVittoria(stato({ p0: {}, p1: { 12: 15 } }), 0), 2);
  // l'ultima pedina esce a metà dei dadi: la partita finisce lì
  s = backgammon.apply(stato({ p0: { 1: 1 }, p1: { 20: 14 }, resto: [1, 1, 1, 1] }), 0, muovi(1, 1));
  assert.equal(s.phase, 'over'); assert.deepEqual(s.resto, []);
});

test('backgammon: incontro a punti; tra una partita e l’altra «avanti» (di chiunque) rimette le pedine al via', () => {
  let s = backgammon.apply(stato({ p0: { 1: 1 }, p1: { 20: 14 }, resto: [1], punti: 3, dadi: [4, 2, 5, 5] }), 0, muovi(1, 1));
  assert.equal(s.phase, 'riepilogo'); assert.deepEqual(s.punteggio, [1, 0]);
  assert.deepEqual(backgammon.status(s), { over: false, turn: 0 });
  assert.deepEqual(backgammon.legal(s, 0), [AVANTI]); assert.deepEqual(backgammon.legal(s, 1), [AVANTI]);
  assert.throws(() => backgammon.apply(s, 0, LANCIA), RuleError);
  const v = backgammon.view(s, 1);
  assert.equal(v.phase, 'riepilogo'); assert.deepEqual(v.esito, { vincitore: 0, valore: 1, tipo: 'semplice', base: 1, cubo: 1 }); assert.equal(v.punti, 3);
  s = backgammon.apply(s, 1, AVANTI);
  assert.equal(s.phase, 'apertura'); assert.equal(s.partita, 2); assert.equal(s.esito, null); assert.deepEqual(s.punteggio, [1, 0]);
  assert.deepEqual([pip(s, 0), pip(s, 1)], [167, 167]); assert.deepEqual(s.fuori, [0, 0]);
  s = backgammon.apply(backgammon.apply(s, 0, LANCIA), 1, LANCIA);
  assert.equal(s.turn, 0); assert.deepEqual(s.resto, [4, 2]);
  // la seconda partita: un gammon del posto 0 porta a 3 e chiude l'incontro
  let t = stato({ p0: { 1: 1 }, p1: { 20: 15 }, resto: [1], punti: 3, punteggio: [1, 0] });
  t = backgammon.apply(t, 0, muovi(1, 1));
  assert.equal(t.phase, 'over'); assert.deepEqual(t.punteggio, [3, 0]);
  assert.deepEqual(backgammon.status(t).result.winners, [0]); assert.equal(backgammon.status(t).result.tipo, 'gammon');
  // ai 5 punti un backgammon da 2 pari non basta al posto 1? 2 + 3 = 5: basta
  t = backgammon.apply(stato({ p0: { 20: 15 }, p1: { 24: 1 }, turn: 1, resto: [1], punti: 5, punteggio: [2, 2] }), 1, muovi(24, 1));
  assert.equal(t.phase, 'over'); assert.deepEqual(backgammon.status(t).result.points, [2, 5]);
  t = backgammon.apply(stato({ p0: { 3: 14 }, p1: { 24: 1 }, turn: 1, resto: [1], punti: 5, punteggio: [2, 2] }), 1, muovi(24, 1));
  assert.equal(t.phase, 'riepilogo'); assert.deepEqual(t.punteggio, [2, 3]);
  // le opzioni
  assert.deepEqual(backgammon.options.punti.values, [1, 3, 5]); assert.equal(backgammon.options.punti.default, 1);
  assert.throws(() => createMatch(backgammon, { seats: 2, options: { punti: 7 }, seed: seedOf(1) }));
  assert.throws(() => createMatch(backgammon, { seats: 3, seed: seedOf(1) }), RuleError);
});

const RADDOPPIA = { type: 'raddoppia' }, ACCETTA = { type: 'accetta' }, RIFIUTA = { type: 'rifiuta' };
/** Uno stato a metà partita con il dado del raddoppio: Anna (0) deve lanciare. */
const conCubo = (extra = {}, cubo = { valore: 1, di: null }) => ({
  ...stato({ p0: { 13: 5, 8: 3, 6: 5, 24: 2 }, p1: { 1: 2, 12: 5, 17: 3, 19: 5 }, phase: 'lancio', punti: 5, dadi: [3, 1, 4, 2], ...extra }),
  cubo, offerta: null, crawford: false, crawfordFatta: false,
});

test('backgammon: dado del raddoppio: si raddoppia prima di lanciare, l’altro accetta (e tiene il dado) o rifiuta', () => {
  let s = conCubo();
  assert.deepEqual(backgammon.legal(s, 0), [LANCIA, RADDOPPIA]); assert.deepEqual(backgammon.legal(s, 1), []);
  assert.deepEqual(backgammon.view(s, null).cubo, { valore: 1, di: null });
  assert.equal(backgammon.view(s, null).puoRaddoppiare, true);
  s = backgammon.apply(s, 0, RADDOPPIA);
  assert.equal(s.phase, 'raddoppio'); assert.equal(s.turn, 1); assert.equal(s.offerta, 0);
  assert.deepEqual(s.last, { type: 'raddoppia', posto: 0, valore: 2, n: 1 });
  assert.equal(backgammon.pausa(s), RADDOPPIO_MS);
  assert.deepEqual(backgammon.legal(s, 1), [ACCETTA, RIFIUTA]); assert.deepEqual(backgammon.legal(s, 0), []);
  assert.equal(backgammon.view(s, 0).offerta, 0);
  assert.deepEqual(backgammon.status(s), { over: false, turn: 1 });
  assert.throws(() => backgammon.apply(s, 1, LANCIA), RuleError);
  assert.throws(() => backgammon.apply(s, 0, ACCETTA), RuleError, 'non accetta chi ha raddoppiato');
  // accetta: la partita vale 2, il dado è di Bruno e il turno torna ad Anna, che lancia (e non può raddoppiare)
  const accettato = backgammon.apply(s, 1, ACCETTA);
  assert.deepEqual(accettato.cubo, { valore: 2, di: 1 });
  assert.equal(accettato.phase, 'lancio'); assert.equal(accettato.turn, 0); assert.equal(accettato.offerta, null);
  assert.deepEqual(accettato.last, { type: 'accetta', posto: 1, valore: 2, n: 2 });
  assert.equal(backgammon.pausa(accettato), RADDOPPIO_MS);
  assert.deepEqual(backgammon.legal(accettato, 0), [LANCIA]);
  assert.throws(() => backgammon.apply(accettato, 0, RADDOPPIA), /dell’avversario/);
  assert.equal(backgammon.apply(accettato, 0, LANCIA).phase, 'mossa');
  // quando tocca a Bruno può raddoppiare lui: 4
  let b = backgammon.apply({ ...accettato, turn: 1 }, 1, RADDOPPIA);
  assert.equal(b.last.valore, 4); assert.equal(b.turn, 0);
  // Anna rifiuta: Bruno vince la partita al valore di prima (2), come partita semplice
  b = backgammon.apply(b, 0, RIFIUTA);
  assert.equal(b.phase, 'riepilogo'); assert.deepEqual(b.punteggio, [0, 2]);
  assert.deepEqual(b.esito, { vincitore: 1, valore: 2, tipo: 'rifiuto', base: 1, cubo: 2 });
  assert.deepEqual(b.storia, [{ partita: 1, vincitore: 1, valore: 2, tipo: 'rifiuto', cubo: 2 }]);
  assert.deepEqual(b.last, { type: 'rifiuta', posto: 0, valore: 2, n: 4 });
  // rifiutato al primo raddoppio: 1 punto. Un rifiuto non chiude mai l'incontro: chi lo vincerebbe così non raddoppia
  const fine = backgammon.apply(backgammon.apply(conCubo({ punteggio: [3, 3] }), 0, RADDOPPIA), 1, RIFIUTA);
  assert.equal(fine.phase, 'riepilogo'); assert.deepEqual(fine.punteggio, [4, 3]); assert.equal(fine.esito.valore, 1);
});

test('backgammon: il dado moltiplica gammon e backgammon; Crawford una volta sola; dado morto; senza dado a 1 punto o con «No»', () => {
  // gammon con il dado a 2: 4 punti
  let s = backgammon.apply({ ...stato({ p0: { 1: 1 }, p1: { 20: 10, 7: 5 }, resto: [1], punti: 5 }), cubo: { valore: 2, di: 0 } }, 0, muovi(1, 1));
  assert.deepEqual(s.esito, { vincitore: 0, valore: 4, tipo: 'gammon', base: 2, cubo: 2 }); assert.deepEqual(s.punteggio, [4, 0]);
  assert.equal(backgammon.status(backgammon.apply({ ...stato({ p0: { 1: 1 }, p1: { 20: 14 }, resto: [1], punti: 3 }), cubo: { valore: 4, di: 1 } }, 0, muovi(1, 1))).result.cubo, 4);
  // dado morto: chi vince l'incontro con una partita al valore di ora non raddoppia
  assert.equal(puoRaddoppiare(conCubo({ punteggio: [3, 0] }), 0), true, '3 + 1 < 5');
  assert.equal(puoRaddoppiare(conCubo({ punteggio: [4, 0] }), 0), false, '4 + 1 = 5');
  assert.equal(puoRaddoppiare(conCubo({ punteggio: [3, 0] }, { valore: 2, di: 0 }), 0), false, '3 + 2 = 5');
  assert.equal(puoRaddoppiare(conCubo({ punteggio: [0, 4] }), 0), true, 'chi è indietro sì');
  assert.throws(() => backgammon.apply(conCubo({ punteggio: [4, 0] }), 0, RADDOPPIA), /anche senza raddoppiare/);
  // niente raddoppio in apertura né dopo aver lanciato
  assert.equal(puoRaddoppiare({ ...conCubo(), phase: 'apertura' }, 0), false);
  assert.throws(() => backgammon.apply(backgammon.apply(conCubo(), 0, LANCIA), 0, RADDOPPIA), RuleError);
  // Crawford: Anna arriva a 4 su 5; la partita dopo si gioca senza dado
  s = backgammon.apply(stato({ p0: { 1: 1 }, p1: { 20: 14 }, resto: [1], punti: 5, punteggio: [3, 2] }), 0, muovi(1, 1));
  assert.deepEqual(s.punteggio, [4, 2]);
  s = backgammon.apply(s, 1, AVANTI);
  assert.equal(s.crawford, true); assert.equal(backgammon.view(s, null).crawford, true);
  assert.equal(puoRaddoppiare({ ...s, phase: 'lancio', turn: 1 }, 1), false);
  assert.deepEqual(backgammon.legal({ ...s, phase: 'lancio', turn: 1 }, 1), [LANCIA]);
  assert.throws(() => backgammon.apply({ ...s, phase: 'lancio', turn: 1 }, 1, RADDOPPIA), /Crawford/);
  // Bruno vince la partita di Crawford: la partita dopo il dado torna, e solo Bruno (indietro) può raddoppiare
  s = backgammon.apply({ ...s, ...stato({ p0: { 20: 14 }, p1: { 24: 1 }, turn: 1, resto: [1], punti: 5, punteggio: [4, 2] }), crawford: true, crawfordFatta: true, cubo: { valore: 1, di: null } }, 1, muovi(24, 1));
  assert.deepEqual(s.punteggio, [4, 3]); assert.equal(s.phase, 'riepilogo');
  s = backgammon.apply(s, 0, AVANTI);
  assert.equal(s.crawford, false, 'Crawford una volta sola'); assert.deepEqual(s.cubo, { valore: 1, di: null });
  assert.equal(puoRaddoppiare({ ...s, phase: 'lancio', turn: 1 }, 1), true);
  assert.equal(puoRaddoppiare({ ...s, phase: 'lancio', turn: 0 }, 0), false, 'ad Anna basta una partita: dado morto');
  // a 1 punto il dado non c'è; con «No» nemmeno a 5
  for (const options of [{ punti: 1 }, { punti: 5, raddoppio: 'no' }, { punti: 3, raddoppio: 'no' }]){
    const t = { ...conCubo(), options };
    assert.deepEqual(backgammon.legal(t, 0), [LANCIA], JSON.stringify(options));
    assert.equal(backgammon.view(t, null).cubo, null);
    assert.throws(() => backgammon.apply(t, 0, RADDOPPIA), /non c’è il dado/);
  }
  const m = createMatch(backgammon, { seats: 2, options: { punti: 3 }, seed: seedOf(4) });
  assert.deepEqual(m.view(null).cubo, { valore: 1, di: null }); assert.equal(m.view(null).crawford, false);
  assert.equal(backgammon.options.raddoppio.default, 'si'); assert.deepEqual(backgammon.options.raddoppio.values, ['si', 'no']);
  assert.throws(() => createMatch(backgammon, { seats: 2, options: { punti: 3, raddoppio: 'sempre' }, seed: seedOf(1) }));
});

test('backgammon computer e raddoppio: raddoppia avanti nella corsa, accetta se ha ancora possibilità, dopo Crawford raddoppia subito', () => {
  // corsa pari a 100 passi: chi lancia ha un po' più della metà
  const corsa = (p0, p1, extra = {}) => backgammon.view(conCubo({ p0, p1, ...extra }), null);
  const pari = corsa({ 6: 5, 5: 5, 4: 5 }, { 19: 5, 20: 5, 21: 5 });
  assert.equal(pip(pari, 0), pip(pari, 1));
  const p = probabilita(pari, 0);
  assert.ok(p > 0.5 && p < 0.65, `corsa pari: ${p}`);
  // 20 passi avanti su 75: raddoppia, e l'altro rifiuta; 2 passi indietro: non raddoppia
  const avanti = corsa({ 3: 5, 2: 5, 1: 5 }, { 19: 5, 20: 5, 22: 5 });
  assert.ok(pip(avanti, 1) - pip(avanti, 0) >= 20);
  for (const level of ['normale', 'bravo']){
    assert.equal(vuoleRaddoppiare(avanti, 0, level), true, level);
    assert.equal(vuoleRaddoppiare(pari, 0, level), false, level);
    assert.equal(accettaRaddoppio({ ...avanti, offerta: 0 }, 1, level), false, `${level}: troppo indietro, rifiuta`);
    assert.equal(accettaRaddoppio({ ...pari, offerta: 0 }, 1, level), true, `${level}: corsa pari, accetta`);
  }
  assert.equal(vuoleRaddoppiare(avanti, 0, 'facile'), false, 'il facile non raddoppia');
  // se rifiutare fa perdere l'incontro, accetta sempre
  assert.equal(accettaRaddoppio({ ...avanti, offerta: 0, punteggio: [4, 0] }, 1, 'bravo'), true);
  // dopo Crawford chi è indietro raddoppia anche in una posizione pari
  assert.equal(vuoleRaddoppiare({ ...pari, punteggio: [0, 4] }, 0, 'normale'), true);
  // chooseMove sceglie tra lancia e raddoppia, accetta e rifiuta (sempre mosse valide)
  const s = conCubo({ p0: { 3: 5, 2: 5, 1: 5 }, p1: { 19: 5, 20: 5, 22: 5 } });
  assert.deepEqual(chooseMove(backgammon.view(s, 0), backgammon.legal(s, 0), { level: 'normale' }), RADDOPPIA);
  assert.deepEqual(chooseMove(backgammon.view(s, 0), backgammon.legal(s, 0), { level: 'facile' }), LANCIA);
  const offerto = backgammon.apply(s, 0, RADDOPPIA);
  assert.deepEqual(chooseMove(backgammon.view(offerto, 1), backgammon.legal(offerto, 1), { level: 'normale' }), RIFIUTA);
});

test('backgammon: la vista ha tutto per disegnare e mai i dadi futuri; apply rifiuta le mosse fuori da legal', () => {
  const m = createMatch(backgammon, { seats: 2, seed: seedOf(3) });
  const controlla = () => {
    for (const posto of [null, 0, 1]){
      const v = m.view(posto);
      assert.deepEqual(Object.keys(v).sort(), ['apertura', 'barra', 'bloccato', 'crawford', 'cubo', 'dadi', 'esito', 'fuori', 'last', 'mosse', 'offerta', 'partita', 'phase', 'pip', 'puoRaddoppiare', 'punteggio', 'punte', 'punti', 'resto', 'seats', 'storia', 'turn', 'ultimoTurno', ...(posto == null ? [] : ['seat'])].sort());
      assert.ok(v.dadi === null || v.dadi.length === 2, 'solo i due dadi lanciati');
      assert.ok(v.resto.length <= 4);
      assert.equal(v.punte.length, 24);
      v.punte.forEach((p, i) => { assert.equal(p.punta, i + 1); assert.deepEqual(Object.keys(p), ['punta', 'posto', 'n']); });
      // nessuna lista lunga di numeri (il sacchetto dei dadi) da nessuna parte nella vista
      JSON.stringify(v, (k, x) => { if (Array.isArray(x) && x.length > 24) assert.fail(`lista troppo lunga in ${k}`); return x; });
      const prossimi = m.state().dadi.slice(m.state().i, m.state().i + 12);
      assert.ok(!JSON.stringify(v).includes(prossimi) && !JSON.stringify(v).includes([...prossimi].join(',')), 'i prossimi dadi non sono nella vista');
      JSON.stringify(v, (k, x) => { if (typeof x === 'string' && x.length > 12) assert.fail(`testo troppo lungo in ${k}`); return x; });
      const { seat, ...comune } = v;
      const { seat: _, ...tv } = m.view(null);
      assert.deepEqual(comune, tv, 'tutti vedono lo stesso tavolo');
    }
  };
  controlla();
  assert.throws(() => m.act(1, LANCIA), RuleError, 'in apertura lancia prima il posto 0');
  assert.throws(() => m.act(0, muovi(24, 1)), RuleError);
  m.act(0, LANCIA); controlla();
  assert.deepEqual(m.view(null).apertura.lanci[1], null);
  while (m.state().phase === 'apertura'){ const t = m.status().turn; m.act(t, LANCIA); controlla(); }
  const t = m.status().turn, v = m.view(t);
  assert.equal(v.phase, 'mossa'); assert.deepEqual(v.dadi.slice().sort(), v.resto.slice().sort()); assert.deepEqual(v.pip, [167, 167]);
  assert.throws(() => m.act(1 - t, m.legal(t)[0]), RuleError);
  assert.throws(() => m.act(t, LANCIA), RuleError);
  assert.throws(() => m.act(t, PASSA), RuleError);
  assert.throws(() => m.act(t, muovi(t === 0 ? 24 : 1, 7)), RuleError);
  assert.throws(() => m.act(t, { ...m.legal(t)[0], altro: 1 }), RuleError);
  const prima = structuredClone(m.state());
  for (const cattiva of [null, {}, { type: 'muovi' }, muovi(0, v.resto[0]), muovi(25, v.resto[0]), muovi('barra', v.resto[0]), muovi(t === 0 ? 1 : 24, v.resto[0]), { type: 'avanti' }]){
    assert.throws(() => backgammon.apply(m.state(), t, cattiva), RuleError, JSON.stringify(cattiva));
  }
  assert.deepEqual(m.state(), prima);
  m.act(t, m.legal(t)[0]); controlla();
  assert.equal(m.view(null).last.type, 'muovi');
  // pausa: i dadi e la mossa restano un momento sullo schermo
  assert.equal(backgammon.pausa(m.state()), MOSSA_MS);
  assert.equal(backgammon.pausa(backgammon.apply(conDadi([1, 2]), 0, LANCIA)), LANCIO_MS);
  assert.equal(backgammon.pausa(conDadi([1, 2])), 0);
});

// ── un secondo conto, scritto in un altro modo, per controllare `legal` su posizioni vere ──
/** Tutte le sequenze possibili (senza nessun obbligo), a forza bruta, sullo stato vero. → liste di mosse */
function tutteLeSequenze(s, posto, resto){
  const out = [[]];
  const dir = posto === 0 ? -1 : 1;
  const inCasa = (x) => (posto === 0 ? x <= 6 : x >= 19);
  for (const d of new Set(resto)){
    const partenze = s.barra[posto] ? ['barra'] : s.punte.flatMap((p, i) => (p.n && p.posto === posto ? [i + 1] : []));
    for (const da of partenze){
      const x = da === 'barra' ? (posto === 0 ? 25 : 0) : da, y = x + dir * d;
      let ok;
      if (y >= 1 && y <= 24){ const p = s.punte[y - 1]; ok = !(p.posto === 1 - posto && p.n >= 2); }
      else {
        const mie = s.punte.flatMap((p, i) => (p.n && p.posto === posto ? [i + 1] : []));
        ok = !s.barra[posto] && mie.every(inCasa);
        if (ok && y !== 0 && y !== 25) ok = mie.every((z) => (posto === 0 ? z <= x : z >= x));
      }
      if (!ok) continue;
      const t = { punte: s.punte.map((p) => ({ ...p })), barra: s.barra.slice(), fuori: s.fuori.slice() };
      if (da === 'barra') t.barra[posto]--; else { t.punte[da - 1].n--; if (!t.punte[da - 1].n) t.punte[da - 1].posto = null; }
      if (y >= 1 && y <= 24){
        const p = t.punte[y - 1];
        if (p.n && p.posto !== posto){ p.n = 0; t.barra[1 - posto]++; }
        p.posto = posto; p.n++;
      } else t.fuori[posto]++;
      const r = resto.slice(); r.splice(r.indexOf(d), 1);
      for (const coda of tutteLeSequenze(t, posto, r)) out.push([muovi(da, d), ...coda]);
    }
  }
  return out;
}
function primeMosseAttese(s, posto){
  const tutte = tutteLeSequenze(s, posto, s.resto);
  const max = Math.max(...tutte.map((q) => q.length));
  if (!max) return [];
  let buone = tutte.filter((q) => q.length === max);
  if (max === 1 && s.resto.length === 2 && s.resto[0] !== s.resto[1]){
    const alto = Math.max(...s.resto);
    if (buone.some((q) => q[0].dado === alto)) buone = buone.filter((q) => q[0].dado === alto);
  }
  return [...new Set(buone.map((q) => JSON.stringify(q[0])))].map((x) => JSON.parse(x));
}

test('backgammon: 200 partite intere computer contro computer, tutti i livelli; legal come il conto a forza bruta; si rifanno dal registro', () => {
  const LIVELLI = ['facile', 'normale', 'bravo'];
  const tipi = { semplice: 0, gammon: 0, backgammon: 0, rifiuto: 0 };
  let mosse = 0, passi = 0, primi = [0, 0], lento = 0, confronti = 0, raddoppi = 0, conCubo = 0;
  for (let k = 1; k <= 200; k++){
    const seed = seedOf(k), punti = [1, 1, 3, 5][k % 4], options = { punti };
    const livelli = [LIVELLI[k % 3], LIVELLI[Math.floor(k / 3) % 3]];
    const rnd = createRng(seedOf(k + 1000)).next;
    const m = createMatch(backgammon, { seats: 2, options, seed });
    let cominciato = false;
    for (let i = 0; !m.status().over; i++){
      assert.ok(i < 6000 * punti, `partita ${k}: non finisce`);
      const s = m.state();
      let t = s.turn;
      if (s.phase === 'riepilogo'){ t = i % 2; assert.deepEqual(m.legal(1 - t), [AVANTI]); cominciato = false; }
      else assert.deepEqual(m.legal(1 - t), [], 'chi non è di turno non ha mosse');
      const valide = m.legal(t);
      assert.ok(valide.length > 0, 'chi è di turno ha sempre una mossa');
      if (valide.some((x) => x.type === 'raddoppia')){ assert.ok(punti > 1 && !s.crawford, 'il dado c’è solo a punti, mai nella partita di Crawford'); raddoppi++; }
      if (s.phase === 'mossa'){
        if (!cominciato){ primi[t]++; cominciato = true; }
        const muove = valide.filter((x) => x.type === 'muovi');
        assert.ok(muove.length === valide.length || (valide.length === 1 && valide[0].type === 'passa'));
        if (k <= 20 || s.resto.length < 3){ uguali(muove, primeMosseAttese(s, t), `partita ${k}, mossa ${i}`); confronti++; }
        // le sequenze del computer cominciano con mosse valide (posizioni finali uguali compaiono una volta sola)
        if (k % 5 === 0){
          const seq = sequenze(m.view(t), t), prime = ordina(muove);
          assert.equal(seq.length > 0, muove.length > 0);
          for (const q of seq) assert.ok(prime.includes(JSON.stringify(q.mosse[0])));
          assert.equal(new Set(seq.map((q) => q.mosse.length)).size <= 1, true, 'tutte usano lo stesso numero di dadi');
          for (const q of seq) assert.equal(q.punte.reduce((a, p) => a + (p.posto === t ? p.n : 0), 0) + q.barra[t] + q.fuori[t], 15);
        }
        for (const x of muove) assert.ok(s.resto.includes(x.dado));
        if (valide[0].type === 'passa') passi++;
      }
      const t0 = performance.now();
      const scelta = chooseMove(m.view(t), valide, { level: livelli[t], rnd });
      lento = Math.max(lento, performance.now() - t0);
      assert.ok(valide.some((x) => JSON.stringify(x) === JSON.stringify(scelta)), 'il computer sceglie una mossa valida');
      const pipPrima = pip(s, t);
      m.act(t, scelta);
      mosse++;
      const d = m.state();
      assert.equal(pedine(d, 0), 15); assert.equal(pedine(d, 1), 15);
      assert.ok(d.punte.every((p) => (p.n === 0) === (p.posto === null) && p.n >= 0));
      if (scelta.type === 'muovi') assert.equal(pip(d, t), pipPrima - (d.last.a === 'fuori' ? propria(t, scelta.da) : scelta.dado), 'una mossa toglie i pip del dado');
      assert.ok(!JSON.stringify(m.view(null)).includes(d.dadi.slice(d.i, d.i + 16)), 'i dadi futuri non sono nella vista');
    }
    const st = m.status(), r = st.result, fin = m.state();
    assert.equal(st.turn, null); assert.equal(r.winners.length, 1); assert.equal(r.draw, false);
    const w = r.winners[0];
    if (r.tipo !== 'rifiuto') assert.equal(fin.fuori[w], 15, 'chi vince ha tolto tutte le pedine');
    assert.ok(r.points[w] >= punti && r.points[1 - w] < punti);
    assert.deepEqual(r.points, [0, 1].map((p) => r.storia.reduce((a, x) => a + (x.vincitore === p ? x.valore : 0), 0)));
    assert.equal(r.storia.length, r.partite);
    for (const x of r.storia){
      // il valore è il tipo per il dado; il raddoppio rifiutato vale il dado di prima
      assert.equal(x.valore, x.tipo === 'rifiuto' ? x.cubo : (['semplice', 'gammon', 'backgammon'].indexOf(x.tipo) + 1) * x.cubo);
      if (punti === 1) assert.equal(x.cubo, 1);
      if (x.cubo > 1) conCubo++;
      tipi[x.tipo]++;
    }
    assert.equal(r.tipo, r.storia.at(-1).tipo);
    if (r.tipo !== 'rifiuto') assert.equal(r.tipo === 'semplice', fin.fuori[1 - w] > 0);
    assert.deepEqual(replay(backgammon, { seats: 2, options, seed, log: m.log() }).state(), fin);
  }
  assert.ok(primi[0] > 60 && primi[1] > 60, `chi comincia lo decide il lancio d’apertura: ${primi}`);
  assert.ok(tipi.semplice > 100 && tipi.gammon > 0 && tipi.rifiuto > 0, JSON.stringify(tipi));
  assert.ok(raddoppi > 20 && conCubo > 10, `raddoppi possibili ${raddoppi}, partite con il dado oltre 1: ${conCubo}`);
  assert.ok(passi > 0 && confronti > 3000);
  assert.ok(lento < 300, `la mossa più lenta del computer: ${Math.round(lento)} ms`);
  assert.ok(mosse > 20000);
});

test('backgammon: il computer normale e bravo battono quello facile; il voto preferisce colpire e non lasciare pedine sole', () => {
  const vinte = { normale: 0, bravo: 0 };
  for (const forte of ['normale', 'bravo']){
    for (let k = 1; k <= 30; k++){
      const m = createMatch(backgammon, { seats: 2, seed: seedOf(k + 500) });
      const rnd = createRng(seedOf(k + 900)).next, posto = k % 2;
      while (!m.status().over){
        const t = m.status().turn;
        m.act(t, chooseMove(m.view(t), m.legal(t), { level: t === posto ? forte : 'facile', rnd }));
      }
      if (m.status().result.winners[0] === posto) vinte[forte]++;
    }
  }
  assert.ok(vinte.normale >= 20 && vinte.bravo >= 20, JSON.stringify(vinte));
  // 6-1 d'apertura: il computer fa la punta 7 (13 → 7, 8 → 7) invece di lasciare pedine sole
  let s = conDadi([6, 1]);
  s = backgammon.apply(backgammon.apply(s, 0, LANCIA), 1, LANCIA);
  for (const level of ['normale', 'bravo']){
    let t = s;
    while (t.turn === 0 && t.phase === 'mossa') t = backgammon.apply(t, 0, chooseMove(backgammon.view(t, 0), backgammon.legal(t, 0), { level, rnd: () => 0.5 }));
    assert.deepEqual(t.punte[6], { posto: 0, n: 2 }, `${level}: fa la punta 7`);
  }
  // una posizione con una pedina sola vale meno della stessa con la punta fatta
  const fatta = stato({ p0: { 13: 4, 8: 2, 6: 5, 7: 2, 24: 2 }, p1: { 1: 2, 12: 5, 17: 3, 19: 5 } });
  const sola = stato({ p0: { 13: 4, 8: 3, 6: 5, 7: 1, 24: 2 }, p1: { 1: 2, 12: 5, 17: 3, 19: 5 } });
  for (const level of ['normale', 'bravo']) assert.ok(voto(fatta, 0, level) > voto(sola, 0, level));
  assert.equal(chooseMove(backgammon.view(s, 1), [], {}), null);
  assert.deepEqual(chooseMove(backgammon.view(conDadi([1, 2]), 0), [LANCIA], {}), LANCIA);
});

// ---------- regia del tavolo (13 §5): le frasi, il turno appena finito, i dadi, le etichette, la TV ----------
const { default: ui } = await import('../../games/backgammon/ui.js');
/** Lo stato come lo manda il tavolo a chi siede al posto seat (null: la TV). */
const uiState = (s, seat = null) => ({ table: { phase: 'partita', members: [{ id: 'g0', name: 'Anna', seat: 0 }, { id: 'g1', name: 'Bruno', seat: 1 }] },
  me: seat == null ? null : { seat }, view: backgammon.view(s, seat), legal: seat == null ? [] : backgammon.legal(s, seat), status: backgammon.status(s) });
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Il riquadro di un giocatore (bg-chi) nel tavolo. */
const riquadro = (html, seat) => { const a = html.search(new RegExp(`<div class="bg-chi[^"]*" data-k="bg-chi-${seat}"`)); return html.slice(a, html.indexOf('\n  </div>', a)); };
const dadiIn = (html) => [...html.matchAll(/<span class="bg-dado( bg-usato)?" role="img" aria-label="(\d)">/g)].map(([, usato, n]) => `${n}${usato ? '-' : ''}`);

test('backgammon regia: la frase sulla TV per fase (apertura, lancio, mossa, barra, riepilogo)', () => {
  let s = conDadi([3, 5, 6, 6]);
  assert.equal(ui.moment(uiState(s)), 'Si lancia un dado a testa');
  s = backgammon.apply(s, 0, LANCIA);
  assert.equal(ui.moment(uiState(s)), 'Si lancia un dado a testa');
  s = backgammon.apply(s, 1, LANCIA);
  assert.match(ui.moment(uiState(s)), /Tocca a Bruno<\/span><\/span> <small>muove<\/small>$/);
  s = backgammon.apply(backgammon.apply(s, 1, muovi(12, 5)), 1, muovi(1, 3));
  assert.equal(s.phase, 'lancio');
  assert.match(ui.moment(uiState(s)), /Tocca ad Anna<\/span><\/span> <small>lancia i dadi<\/small>$/);
  const barra = stato({ p0: { 13: 3, 6: 3 }, p1: { 22: 2, 20: 1 }, barra: [1, 0], resto: [3, 5] });
  assert.match(ui.moment(uiState(barra)), /Tocca ad Anna<\/span><\/span> <small>rientra dalla barra<\/small>$/);
  assert.match(ui.moment(uiState(backgammon.apply(barra, 0, muovi('barra', 5)))), /<small>muove<\/small>$/, 'rientrata, muove');
  const vinta = backgammon.apply(stato({ p0: { 1: 1 }, p1: { 12: 15 }, resto: [1], punti: 3 }), 0, muovi(1, 1));
  assert.equal(vinta.phase, 'riepilogo');
  assert.equal(ui.moment(uiState(vinta)), 'Vince Anna');
  assert.equal(ui.moment(uiState(backgammon.apply(stato({ p0: { 1: 1 }, p1: { 12: 15 }, resto: [1] }), 0, muovi(1, 1)))), '', 'a partita finita niente');
});

test('backgammon regia: view.ultimoTurno e last.n; i dadi del turno finito restano spenti fino al lancio dopo, poi entrano i nuovi una volta', () => {
  let s = conDadi([3, 5, 6, 6]);
  assert.equal(backgammon.view(s, null).ultimoTurno, null);
  s = backgammon.apply(s, 0, LANCIA);
  assert.equal(s.last.n, 1);
  let tv = ui.table(uiState(s));
  assert.match(riquadro(tv, 0), /<span class="anima-una au-dadi" data-anima="bg-apertura-1-0-0" data-k="anima-bg-apertura-1-0-0"><span class="bg-dado" role="img" aria-label="3">/);
  s = backgammon.apply(s, 1, LANCIA);
  assert.equal(s.last.n, 2); assert.equal(s.last.comincia, 1);
  tv = ui.table(uiState(s));
  assert.match(riquadro(tv, 1), /data-anima="bg-tiro-2"/);
  assert.deepEqual(dadiIn(riquadro(tv, 1)), ['3', '5']);
  assert.deepEqual(dadiIn(riquadro(tv, 0)), []);
  s = backgammon.apply(s, 1, muovi(12, 5));
  assert.equal(s.last.n, 3);
  tv = ui.table(uiState(s));
  assert.match(riquadro(tv, 1), /data-anima="bg-tiro-2"/, 'la stessa chiave per tutto il turno: i dadi entrano una volta sola');
  assert.deepEqual(dadiIn(riquadro(tv, 1)), ['3', '5-']);
  s = backgammon.apply(s, 1, muovi(1, 3));
  assert.equal(s.last.n, 4); assert.equal(s.phase, 'lancio');
  const v = backgammon.view(s, null);
  assert.deepEqual(v.ultimoTurno, { posto: 1, dadi: [3, 5], mosse: [{ da: 12, a: 17, dado: 5, colpita: false }, { da: 1, a: 4, dado: 3, colpita: false }], passa: false });
  assert.deepEqual(backgammon.view(s, 0).ultimoTurno, v.ultimoTurno, 'la stessa per tutti');
  tv = ui.table(uiState(s));
  assert.deepEqual(dadiIn(riquadro(tv, 1)), ['3-', '5-'], 'i dadi di Bruno restano, spenti');
  assert.doesNotMatch(tv, /anima-una/);
  assert.deepEqual(dadiIn(riquadro(tv, 0)), []);
  for (const p of [12, 17, 1, 4]) assert.match(tv, new RegExp(`class="bg-punta [^"]* bg-ultima" data-k="bg-${p}"`), `le mosse di Bruno restano segnate (${p})`);
  // Anna lancia: i dadi di Bruno spariscono, i suoi entrano (chiave del lancio)
  s = backgammon.apply(s, 0, LANCIA);
  assert.equal(s.last.n, 5);
  tv = ui.table(uiState(s));
  assert.deepEqual(dadiIn(riquadro(tv, 1)), []);
  assert.deepEqual(dadiIn(riquadro(tv, 0)), ['6', '6', '6', '6']);
  assert.match(riquadro(tv, 0), /data-anima="bg-tiro-5"/);
  assert.doesNotMatch(tv, /bg-ultima/);
  // la partita dopo comincia senza il turno di prima
  const dopo = backgammon.apply(backgammon.apply(stato({ p0: { 1: 1 }, p1: { 12: 15 }, resto: [1], punti: 3 }), 0, muovi(1, 1)), 1, AVANTI);
  assert.equal(dopo.ultimoTurno, null); assert.equal(dopo.last.n, 2); assert.equal(dopo.last.type, 'avanti');
});

test('backgammon regia: etichette al riquadro di chi le fa: «Comincia Bruno», «Doppio 6», «Colpita!»; «Non può muovere» appena si sa', () => {
  let s = backgammon.apply(backgammon.apply(conDadi([3, 5, 6, 6]), 0, LANCIA), 1, LANCIA);
  let tv = ui.table(uiState(s));
  assert.deepEqual(segni(riquadro(tv, 1)), [{ k: 'scena-bg-2-comincia', livello: '2', titolo: 'Comincia Bruno' }]);
  assert.deepEqual(segni(riquadro(tv, 0)), []);
  assert.deepEqual(segni(ui.table(uiState(backgammon.apply(conDadi([3, 5]), 0, LANCIA)))), [], 'il primo dado dell’apertura non ha etichetta');
  s = backgammon.apply(s, 1, muovi(12, 5));
  assert.deepEqual(segni(ui.table(uiState(s))), [], 'una mossa normale non ha etichetta');
  s = backgammon.apply(backgammon.apply(s, 1, muovi(1, 3)), 0, LANCIA);
  tv = ui.table(uiState(s));
  assert.deepEqual(segni(riquadro(tv, 0)), [{ k: 'scena-bg-5-doppio', livello: '2', titolo: 'Doppio 6', sotto: 'Anna' }]);
  assert.deepEqual(segni(ui.table(uiState(s, 0))), [{ k: 'scena-bg-5-doppio', livello: '2', titolo: 'Doppio 6' }], 'sul telefono di Anna senza nome');
  assert.deepEqual(segni(ui.table(uiState(backgammon.apply(s, 0, muovi(24, 6))))), [], 'dopo la prima mossa l’etichetta non c’è più');
  // un lancio normale non ha etichetta
  const normale = backgammon.apply(backgammon.apply(backgammon.apply(backgammon.apply(conDadi([3, 5, 2, 4]), 0, LANCIA), 1, LANCIA), 1, muovi(12, 5)), 1, muovi(1, 3));
  assert.deepEqual(segni(ui.table(uiState(backgammon.apply(normale, 0, LANCIA)))), []);
  // colpita
  const colpo = backgammon.apply(stato({ p0: { 13: 2, 8: 1 }, p1: { 10: 2, 7: 1, 5: 1 }, resto: [3, 1] }), 0, muovi(8, 3));
  tv = ui.table(uiState(colpo));
  assert.deepEqual(segni(riquadro(tv, 0)), [{ k: 'scena-bg-1-colpita', livello: '2', titolo: 'Colpita!', sotto: 'Anna' }]);
  assert.deepEqual(segni(riquadro(tv, 1)), []);
  assert.equal(segni(ui.table(uiState(colpo, 1)))[0].sotto, 'Anna');
  // non può muovere: si dice appena i dadi si fermano (view.bloccato), non dopo «Passo»
  const lancio = backgammon.apply(stato({ p0: { 13: 3 }, p1: { 22: 2, 20: 2 }, barra: [1, 0], phase: 'lancio', dadi: '35' }), 0, LANCIA);
  assert.equal(backgammon.view(lancio, null).bloccato, true);
  assert.deepEqual(backgammon.legal(lancio, 0), [PASSA]);
  assert.equal(backgammon.view(lancio, 1).bloccato, true, 'lo stesso per tutti: si vede dal tavoliere e dai dadi');
  tv = ui.table(uiState(lancio));
  assert.deepEqual(segni(riquadro(tv, 0)), [{ k: 'scena-bg-1-fermo', livello: '2', titolo: 'Non può muovere', sotto: 'Anna' }]);
  assert.deepEqual(segni(riquadro(tv, 1)), []);
  assert.match(ui.moment(uiState(lancio)), /Tocca ad Anna<\/span><\/span> <small>non può muovere<\/small>$/);
  assert.deepEqual(segni(ui.table(uiState(lancio, 1))), [{ k: 'scena-bg-1-fermo', livello: '2', titolo: 'Non può muovere', sotto: 'Anna' }], 'sul telefono di Bruno');
  assert.deepEqual(segni(ui.table(uiState(lancio, 0))), [], 'sul telefono di Anna lo dice la frase sopra «Passo»');
  assert.match(ui.hand(uiState(lancio, 0)), /Non puoi muovere[\s\S]*data-act="passa">Passa</);
  // con un doppio che non entra: prima «Doppio 3», poi «Non può muovere» (in coda)
  const doppio = backgammon.apply(stato({ p0: { 13: 3 }, p1: { 22: 2 }, barra: [1, 0], phase: 'lancio', dadi: '33' }), 0, LANCIA);
  assert.deepEqual(segni(riquadro(ui.table(uiState(doppio)), 0)).map((x) => x.titolo), ['Doppio 3', 'Non può muovere']);
  // chi può muovere non è bloccato
  assert.equal(backgammon.view(backgammon.apply(stato({ p0: { 13: 3 }, p1: { 22: 2 }, barra: [1, 0], phase: 'lancio', dadi: '35' }), 0, LANCIA), null).bloccato, false);
  // dopo «Passo» niente di nuovo; i dadi di chi passa restano spenti fino al lancio dell'altro
  const fermo = backgammon.apply(lancio, 0, PASSA);
  assert.equal(backgammon.view(fermo, null).bloccato, false);
  assert.deepEqual(backgammon.view(fermo, null).ultimoTurno, { posto: 0, dadi: [3, 5], mosse: [], passa: true });
  tv = ui.table(uiState(fermo));
  assert.deepEqual(segni(tv), []);
  assert.deepEqual(dadiIn(riquadro(tv, 0)), ['3-', '5-']);
  assert.match(ui.moment(uiState(fermo)), /Tocca a Bruno<\/span><\/span> <small>lancia i dadi<\/small>$/);
  assert.deepEqual(segni(ui.table(uiState(backgammon.apply(fermo, 1, LANCIA)))), []);
});

test('backgammon regia: nel riepilogo «Gammon!» o «Backgammon!» (livello 3) a chi vince, con la nota nel suo riquadro sulla TV; a fine incontro niente', () => {
  const vinci = (p1, punti = 3) => backgammon.apply(stato({ p0: { 1: 1 }, p1, resto: [1], punti }), 0, muovi(1, 1));
  const gammon = vinci({ 12: 15 });
  assert.equal(gammon.esito.tipo, 'gammon');
  const tv = ui.table(uiState(gammon));
  assert.deepEqual(segni(riquadro(tv, 0)), [{ k: 'scena-bg-esito-1', livello: '3', titolo: 'Gammon!', sotto: 'Anna' }]);
  assert.match(riquadro(tv, 0), /<p class="bg-nota"><b>Gammon: vale doppio<\/b><\/p>/, 'sulla TV la nota sta nel riquadro di chi ha vinto');
  assert.equal((tv.match(/bg-nota/g) || []).length, 1);
  const tel = ui.table(uiState(gammon, 1));
  assert.doesNotMatch(riquadro(tel, 0), /bg-nota/);
  assert.match(tel, /<\/div><p class="bg-nota"><b>Gammon: vale doppio<\/b><\/p>/, 'sul telefono sotto il tavoliere');
  assert.deepEqual(segni(ui.table(uiState(gammon, 0))), [{ k: 'scena-bg-esito-1', livello: '3', titolo: 'Gammon!' }]);
  assert.equal(segni(ui.table(uiState(vinci({ 3: 15 }, 5))))[0].titolo, 'Backgammon!');
  assert.deepEqual(segni(ui.table(uiState(vinci({ 12: 14 })))), [], 'partita semplice: niente');
  assert.deepEqual(segni(ui.table(uiState(vinci({ 12: 15 }, 1)))), [], 'l’incontro è finito: c’è il pannello della fine');
  // il pari dell'apertura: sulla TV la nota nel riquadro di chi rilancia (il posto 0)
  const pari = backgammon.apply(backgammon.apply(conDadi([4, 4]), 0, LANCIA), 1, LANCIA);
  assert.match(riquadro(ui.table(uiState(pari)), 0), /<p class="bg-nota">Parità: si rilancia<\/p>/);
});

test('backgammon regia: il dado del raddoppio al centro, poi da chi lo tiene; «Raddoppia», «Accetta», «Rifiuta»; Crawford', () => {
  let s = conCubo();
  let tv = ui.table(uiState(s));
  const dado = (html) => [...html.matchAll(/<span class="bg-cubo([^"]*)" role="img" aria-label="([^"]*)" data-evita>×(\d+)<\/span>/g)].map(([, c, voce, n]) => ({ c: c.trim(), voce, n: +n }));
  assert.deepEqual(dado(tv), [{ c: 'bg-al-centro', voce: 'Dado del raddoppio a 1, al centro', n: 1 }]);
  assert.deepEqual(dado(riquadro(tv, 0)), []);
  // sul telefono di Anna «Lancia» e «Raddoppia»; i pulsanti mandano la mossa
  let h = ui.hand(uiState(s, 0));
  assert.match(h, /data-act="lancia">Lancia<\/button><button class="btn secondario" type="button" data-act="raddoppia">Raddoppia<\/button>/);
  assert.deepEqual(ui.act(uiState(s, 0), 'raddoppia'), { action: RADDOPPIA, sel: null });
  assert.equal(ui.act(uiState(s, 1), 'raddoppia'), null);
  assert.doesNotMatch(ui.hand(uiState({ ...s, options: { punti: 1 } }, 0)), /Raddoppia/);
  // Anna raddoppia: il dado va nel suo riquadro con il valore offerto; etichetta «Raddoppia»; Bruno risponde
  s = backgammon.apply(s, 0, RADDOPPIA);
  tv = ui.table(uiState(s));
  assert.deepEqual(dado(riquadro(tv, 0)), [{ c: 'bg-offerto', voce: 'Anna raddoppia: la partita varrebbe 2', n: 2 }]);
  assert.equal(dado(tv).length, 1, 'un dado solo');
  assert.deepEqual(segni(riquadro(tv, 0)), [{ k: 'scena-bg-1-raddoppia', livello: '2', titolo: 'Raddoppia', sotto: 'Anna' }]);
  assert.match(ui.moment(uiState(s)), /Tocca a Bruno<\/span><\/span> <small>risponde al raddoppio<\/small>$/);
  h = ui.hand(uiState(s, 1));
  assert.match(h, /Anna raddoppia a 2/); assert.match(h, /Se rifiuti, Anna vince 1 punto/);
  assert.match(h, /data-act="accetta">Accetta<\/button><button class="btn secondario" type="button" data-act="rifiuta">Rifiuta<\/button>/);
  assert.match(ui.hand(uiState(s, 0)), /Hai raddoppiato a 2/);
  assert.deepEqual(ui.act(uiState(s, 1), 'accetta'), { action: ACCETTA, sel: null });
  // Bruno accetta: il dado a 2 nel riquadro di Bruno, etichetta «Accetta»
  const acc = backgammon.apply(s, 1, ACCETTA);
  tv = ui.table(uiState(acc));
  assert.deepEqual(dado(riquadro(tv, 1)), [{ c: '', voce: 'Dado del raddoppio a 2, di Bruno', n: 2 }]);
  assert.deepEqual(segni(riquadro(tv, 1)), [{ k: 'scena-bg-2-accetta', livello: '2', titolo: 'Accetta', sotto: 'Bruno' }]);
  assert.doesNotMatch(ui.hand(uiState(acc, 0)), /Raddoppia/, 'il dado è di Bruno');
  // Bruno rifiuta: etichetta «Rifiuta» a Bruno, la nota «Raddoppio rifiutato», niente «Gammon!»
  const rif = backgammon.apply(s, 1, RIFIUTA);
  tv = ui.table(uiState(rif));
  assert.deepEqual(segni(tv), [{ k: 'scena-bg-2-rifiuta', livello: '2', titolo: 'Rifiuta', sotto: 'Bruno' }]);
  assert.match(riquadro(tv, 0), /<p class="bg-nota"><b>Raddoppio rifiutato<\/b><\/p>/);
  // un gammon con il dado a 2: la nota lo dice, e così la fine
  const g = backgammon.apply({ ...stato({ p0: { 1: 1 }, p1: { 20: 10, 7: 5 }, resto: [1], punti: 5 }), cubo: { valore: 2, di: 0 } }, 0, muovi(1, 1));
  assert.match(ui.table(uiState(g)), /<b>Gammon: vale doppio · dado a 2<\/b>/);
  const over = backgammon.apply({ ...stato({ p0: { 1: 1 }, p1: { 20: 10, 7: 5 }, resto: [1], punti: 3 }), cubo: { valore: 2, di: 0 } }, 0, muovi(1, 1));
  assert.match(ui.result(uiState(over)), /<p class="fine-nota">Gammon: vale doppio · dado a 2<\/p>/);
  // la partita di Crawford: il dado spento, la nota all'apertura
  const cr = backgammon.apply(backgammon.apply(stato({ p0: { 1: 1 }, p1: { 20: 14 }, resto: [1], punti: 5, punteggio: [3, 2] }), 0, muovi(1, 1)), 1, AVANTI);
  tv = ui.table(uiState(cr));
  assert.deepEqual(dado(tv), [{ c: 'bg-al-centro bg-spento', voce: 'Partita di Crawford: si gioca senza raddoppio', n: 1 }]);
  assert.match(tv, /<p class="bg-nota">Partita di Crawford: si gioca senza raddoppio<\/p>/);
  // senza dado (a 1 punto) niente dado sul tavoliere
  assert.deepEqual(dado(ui.table(uiState(conDadi([3, 5])))), []);
});

test('backgammon regia: nel riquadro «Uscite 14 di 15» e i passi con la parola; sulla TV i giocatori ai lati', () => {
  const s = stato({ p0: { 1: 1 }, p1: { 12: 14 }, resto: [1] });
  const tv = ui.table(uiState(s));
  assert.match(riquadro(tv, 0), /<span class="bg-esce">Uscite 14 di 15<\/span>/);
  assert.match(riquadro(tv, 1), /<span class="bg-esce">Uscite 1 di 15<\/span>/);
  assert.doesNotMatch(riquadro(ui.table(uiState(conDadi([1, 2]))), 0), /bg-esce/, 'nessuna pedina uscita: niente');
  assert.match(riquadro(tv, 0), /<span class="bg-pip" role="img" aria-label="Mancano 1 passi"><b>1<\/b><span class="bg-parola"> passi<\/span><\/span>/);
  assert.ok(tv.indexOf('data-k="bg-chi-1"') < tv.indexOf('bg-tavola') && tv.indexOf('bg-tavola') < tv.indexOf('data-k="bg-chi-0"'), 'sulla TV il Nero prima (sopra, a sinistra), il Bianco dopo');
  assert.match(riquadro(tv, 0), /^<div class="bg-chi turno" data-k="bg-chi-0">/);
});

test('backgammon regia: il CSS della TV (giocatori ai lati, tavoliere largo, dadi grandi, turno con l’oro) senza animazioni infinite', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../games/backgammon/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.tv-tavolo \.bg \{ --bg-u: min\(6vh, 3\.4vw\); flex-direction: row;/);
  assert.match(css, /\.tv-tavolo \.bg-tavola \{ width: calc\(var\(--bg-u\) \* 17\.5\); \}/);
  assert.match(css, /\.tv-tavolo \.bg-chi \{ width: 15vw; height: auto;/);
  assert.match(css, /\.tv-tavolo \.bg-dado \{ width: 3\.2em; height: 3\.2em;/);
  assert.match(css, /\.tv-tavolo \.bg-chi\.turno \{ box-shadow: inset 0 0 0 \.28vw var\(--oro-400\), 0 0 1\.6vw \.2vw rgba\(242, 179, 61, \.38\); \}/);
  assert.match(css, /\.bg-chi\.turno \.pedina\.avatar \{ box-shadow: 0 0 0 3px var\(--oro-400\)/);
  assert.match(css, /\.bg-esce, \.bg-parola \{ display: none; \}/);
  const piatto = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{([^{}]*\{[^}]*\})*[^}]*\}/g, '').replace(/@media[^{]*\{/g, '');
  assert.doesNotMatch(piatto, /:has\(|color-mix\(|\binfinite\b|\{[^}]*\{/);
});
