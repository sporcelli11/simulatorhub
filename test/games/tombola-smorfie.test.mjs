import test from 'node:test';
import assert from 'node:assert/strict';
import { SMORFIE, figuraDi, inLettere, nomeNumero, SCENA_DI } from '../../games/tombola/smorfie.js';
import { FIGURE, figuraSVG } from '../../games/tombola/figure-smorfia.js';
import { SCENE, RESTANO, cartaScena, sfondoScena } from '../../games/tombola/scene.js';
import tombola from '../../games/tombola/rules.js';

test('smorfie: ogni Smorfia ha i 90 numeri, e ogni figura citata è disegnata', () => {
  for (const [nome, voci] of Object.entries(SMORFIE)){
    assert.equal(voci.length, 91, `${nome}: posto 0 vuoto più 90 numeri`);
    assert.equal(voci[0], null);
    for (let n = 1; n <= 90; n++){
      const v = voci[n];
      if (v === null) continue;
      assert.equal(v.length, 3, `${nome} ${n}`);
      assert.ok(v[0] && v[1], `${nome} ${n}: nome nel dialetto e in italiano`);
      if (v[2]) assert.ok(FIGURE[v[2]], `${nome} ${n}: la figura «${v[2]}» esiste`);
    }
  }
});

test('smorfie: la Smorfia di famiglia lascia fuori le figure da adulti e il denaro', () => {
  const vietate = /impiccat|accis|sparat|scemo|pazz|femmen|culo|piscia\b|denar|soldi|monet/i;
  for (const [nome, voci] of Object.entries(SMORFIE)){
    for (let n = 1; n <= 90; n++){
      const v = voci[n];
      if (v) assert.doesNotMatch(`${v[0]} ${v[1]}`, vietate, `${nome} ${n}`);
    }
  }
  assert.equal(figuraDi('napoletana', 46), null);
  assert.equal(figuraDi('numeri', 15), null, 'con «Solo il numero» nessun nome');
  assert.deepEqual(figuraDi('napoletana', 90), { dial: '’A paura', it: 'la paura', fig: 'paura' });
});

test('smorfie: i numeri in lettere', () => {
  const attesi = { 1: 'Uno', 8: 'Otto', 17: 'Diciassette', 20: 'Venti', 21: 'Ventuno', 23: 'Ventitré', 28: 'Ventotto',
    33: 'Trentatré', 48: 'Quarantotto', 71: 'Settantuno', 88: 'Ottantotto', 90: 'Novanta' };
  for (const [n, s] of Object.entries(attesi)) assert.equal(inLettere(Number(n)), s);
});

test('smorfie: ogni disegno è un SVG da 100 per 100 senza script né collegamenti', () => {
  for (const k of Object.keys(FIGURE)){
    const s = figuraSVG(k);
    assert.match(s, /^<svg class="tb-fig-disegno" viewBox="0 0 100 100"/);
    assert.doesNotMatch(s, /<script|href|on\w+=/i, k);
  }
  assert.equal(figuraSVG('nessuna'), '');
});

test('scene: dodici, ognuna con la sua figura; a Napoli ci sono tutte, e la carta è un disegno nostro senza script', () => {
  assert.equal(SCENE.length, 12);
  assert.deepEqual([...new Set(Object.values(SCENA_DI))].sort(), [...SCENE].sort());
  for (const fig of Object.keys(SCENA_DI)) assert.ok(FIGURE[fig], fig);
  const numeri = (smorfia) => Object.fromEntries(Array.from({ length: 90 }, (_, i) => i + 1).map((n) => [n, SCENA_DI[nomeNumero(smorfia, {}, n)?.fig]]).filter(([, x]) => x));
  assert.deepEqual(numeri('napoletana'), { 3: 'gatta', 19: 'risata', 20: 'festa', 25: 'neve', 32: 'capitone', 42: 'caffe', 47: 'candela', 48: 'fantasma', 75: 'pulcinella', 77: 'diavoletti', 83: 'temporale', 90: 'paura' });
  assert.equal(numeri('siciliana')[35], 'temporale', 'la scena è della figura, non del numero');
  assert.deepEqual(numeri('numeri'), {}, 'con «Solo il numero» nessuna scena');
  for (const k of SCENE){
    assert.match(cartaScena(k), /^<svg class="tb-fig-disegno/);
    assert.doesNotMatch(cartaScena(k) + sfondoScena(k), /<script|href|\son\w+=/i, k);
  }
  assert.match(cartaScena('fantasma', { prima: 17 }), />17<\/text>/, 'il fantasmino dice il numero uscito prima');
  for (const x of RESTANO) assert.ok(SCENE.includes(x));
});

test('smorfia di casa: il nome di casa toglie la figura e la sua scena; tolto il nome, tornano', () => {
  assert.deepEqual(nomeNumero('napoletana', { 90: 'La suocera' }, 90), { dial: 'La suocera', it: 'La suocera', fig: '', casa: true });
  assert.equal(nomeNumero('napoletana', {}, 90).fig, 'paura');
  assert.equal(nomeNumero('numeri', { 90: 'La suocera' }, 90).dial, 'La suocera', 'vale anche con «Solo il numero»');
});

test('smorfie: la scelta della Smorfia è un\'opzione del tavolo, non una regola', () => {
  const o = tombola.options.smorfia;
  assert.equal(o.default, 'napoletana');
  assert.deepEqual(o.values, ['napoletana', 'siciliana', 'numeri']);
  assert.equal(o.regola, false);
});

test('smorfia di casa: chiunque al tavolo scrive un nome per un numero; filtro dei nomi; il nome vuoto lo toglie', async () => {
  const { createMatch, RuleError } = await import('../../packages/engine/src/match.js');
  const m = createMatch(tombola, { seats: 3, seed: '0'.repeat(31) + '7' });
  m.act(2, { type: 'casa', nomi: ['22 Zio Peppe', '7  la  nonna '] });
  assert.deepEqual(m.view(null).casa, { 7: 'la nonna', 22: 'Zio Peppe' });
  assert.throws(() => m.act(1, { type: 'casa', nomi: ['91 Troppo'] }), RuleError);
  assert.throws(() => m.act(1, { type: 'casa', nomi: ['5 stronzo'] }), RuleError);
  assert.throws(() => m.act(1, { type: 'casa', nomi: ['5 ' + 'x'.repeat(31)] }), RuleError);
  m.act(0, { type: 'casa', nomi: ['22'] });
  assert.deepEqual(m.view(1).casa, { 7: 'la nonna' });
  assert.deepEqual(m.legal(1), [], 'la mossa non è tra quelle del computer');
});

test('smorfia di casa: sul tavolo il nome di casa vale al posto della Smorfia', async () => {
  const ui = (await import('../../games/tombola/ui.js')).default;
  const { createMatch } = await import('../../packages/engine/src/match.js');
  const m = createMatch(tombola, { seats: 2, seed: '0'.repeat(31) + '3' });
  m.act(0, { type: 'estrai' });
  const n = m.view(null).last;
  m.act(1, { type: 'casa', nomi: [`${n} Zio Peppe`] });
  const st = (seat) => ({ table: { members: [{ id: 'a', name: 'Anna', seat: 0 }, { id: 'b', name: 'Bruno', seat: 1 }], options: m.options, game: 'tombola' }, me: seat == null ? null : { seat, id: 'ab'[seat] }, view: m.view(seat), legal: seat == null ? [] : m.legal(seat) });
  assert.match(ui.table(st(null)), /Zio Peppe/);
  assert.match(ui.hand(st(0)), /Leggi agli altri<span class="solo-voce">: [^<]*: Zio Peppe!</);
  assert.match(ui.hand(st(1)), /Smorfia di casa/);
  assert.deepEqual(ui.act(st(1), `casa-via:${n}`), { type: 'casa', nomi: [String(n)] });
});
