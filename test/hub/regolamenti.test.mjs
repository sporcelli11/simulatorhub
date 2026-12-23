// I modi di giocare con un nome (rules.regolamenti; apps/hub/src/regole.js): si scelgono con un tocco, riempiono le
// regole tutte insieme, non si mischiano e si legge sempre quale vale.
import test from 'node:test';
import assert from 'node:assert/strict';
import cucu from '../../games/cucu/rules.js';
const { conRegolamento, regolamentoInUso, nomeRegolamento, regoleRitoccate, rigaRegolamento, opzioniHTML, predefinite, regoleHTML } = await import('../../apps/hub/src/regole.js');

test('regolamenti: quello di partenza sono le regole di base, senza nome accanto al gioco', () => {
  const base = predefinite(cucu);
  assert.equal(regolamentoInUso(cucu, {}).id, 'casa');
  assert.equal(regolamentoInUso(cucu, base).primo, true);
  assert.equal(nomeRegolamento(cucu, base), '');
  assert.equal(regoleRitoccate(cucu, base), false);
});

test('regolamenti: passare da uno all’altro non lascia indietro regole del primo e non tocca le vite', () => {
  const morto = conRegolamento(cucu, { ...predefinite(cucu), vite: 5 }, 'morto');
  assert.equal(regolamentoInUso(cucu, morto).id, 'morto');
  assert.equal(nomeRegolamento(cucu, morto), 'Il Morto');
  assert.equal(morto.vite, 5);
  assert.equal(regoleRitoccate(cucu, morto), true, 'le vite sono cambiate');
  const classico = conRegolamento(cucu, morto, 'classico');
  assert.equal(classico.morto, false); assert.equal(classico.ponte, false);
  assert.equal(classico.ultimaParita, cucu.options.ultimaParita.default);
  assert.deepEqual(conRegolamento(cucu, classico, 'casa'), { ...predefinite(cucu), vite: 5 });
  assert.deepEqual(conRegolamento(cucu, morto, 'inventato'), morto);
});

test('regolamenti: chi cambia una regola a mano esce dal regolamento, e lo schermo lo dice', () => {
  const mie = { ...conRegolamento(cucu, {}, 'morto'), ponte: false };
  assert.equal(regolamentoInUso(cucu, mie), null);
  assert.equal(nomeRegolamento(cucu, mie), '');
  assert.equal(regoleRitoccate(cucu, mie), true);
  assert.equal(rigaRegolamento(cucu, mie).nome, 'Le vostre regole');
  assert.match(opzioniHTML(cucu, mie), /Avete cambiato alcune regole/);
  assert.ok(!/aria-checked="true" data-act="regolamento"/.test(opzioniHTML(cucu, mie)));
});

test('regolamenti: nel salotto un tocco passa al prossimo e fa il giro; nel foglio c’è una scheda per ognuno', () => {
  const visti = []; let o = {};
  for (let k = 0; k < 3; k++){ visti.push(regolamentoInUso(cucu, o).id); o = conRegolamento(cucu, o, rigaRegolamento(cucu, o).prossimo); }
  assert.deepEqual(visti, ['casa', 'morto', 'classico']);
  assert.equal(regolamentoInUso(cucu, o).id, 'casa');
  const html = opzioniHTML(cucu, {});
  assert.equal((html.match(/data-act="regolamento"/g) || []).length, 3);
  assert.match(html, /aria-checked="true" data-act="regolamento" data-val="casa"/);
  assert.equal(rigaRegolamento({ options: {} }, {}), null, 'un gioco senza regolamenti non cambia');
  assert.ok(!opzioniHTML({ options: { a: { values: [1, 2], default: 1 } } }, {}).includes('regolamento'));
  assert.match(regoleHTML('cucu', { opzioni: conRegolamento(cucu, {}, 'morto') }), /<dt>Il Morto<\/dt>/, 'le regole al tavolo dicono quale vale');
});
