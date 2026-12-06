// Opzioni delle regole degli 11 giochi (contratto del §9.1 di docs/gaming-hub/redesign/00-direzione-creativa.md): ogni
// variante ha la domanda (label), il nome di ogni valore (names), che cosa cambia (help), il livello (advanced) e, se
// serve, quando vale (when). Il motore legge solo default e values. Nei testi nessuna parola di denaro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { resolveOptions, seatsAllowed } from '../../packages/engine/src/match.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const DENARO = /monet|soldi|scommess|vincit|puntat|montepremi|paga/i;
const textsOf = (o) => [o.label, o.help, ...Object.values(o.names || {})];

test('opzioni: negli 11 giochi ogni variante ha domanda, nome di ogni valore, frase e livello', () => {
  assert.equal(Object.keys(GAMES).length, 11);
  let count = 0;
  for (const [id, { rules }] of Object.entries(GAMES)){
    for (const [k, o] of Object.entries(rules.options || {})){
      const where = `${id}.${k}`;
      count++;
      assert.ok(Array.isArray(o.values) && o.values.some((v) => same(v, o.default)), `${where}: il predefinito è tra i valori`);
      assert.ok(typeof o.label === 'string' && o.label.trim().length > 3, `${where}: label`);
      assert.ok(typeof o.help === 'string' && o.help.trim().length > 15 && /[.!?»]$/.test(o.help.trim()), `${where}: help è una frase`);
      assert.equal(typeof o.advanced, 'boolean', `${where}: advanced`);
      // regola: false (una scelta del tavolo che non cambia le regole) o niente; una scelta del tavolo non sta tra le «Altre regole»
      assert.ok(o.regola === undefined || (o.regola === false && o.advanced === false), `${where}: regola`);
      assert.ok(o.names && typeof o.names === 'object', `${where}: names`);
      for (const v of o.values){
        const n = o.names[String(v)];
        assert.ok(typeof n === 'string' && n.trim(), `${where}: manca il nome del valore ${JSON.stringify(v)}`);
      }
      assert.deepEqual(Object.keys(o.names).sort(), o.values.map(String).sort(), `${where}: un nome per valore, nessuno in più`);
      assert.equal(new Set(Object.values(o.names)).size, o.values.length, `${where}: nomi tutti diversi`);
      for (const t of textsOf(o)) assert.doesNotMatch(t, DENARO, `${where}: parola di denaro in «${t}»`);
    }
  }
  assert.ok(count >= 37, `varianti contate: ${count}`);
});

test('opzioni: «when» dice per quanti giocatori o con quale altra scelta vale, sempre in modo coerente', () => {
  let seen = 0;
  for (const [id, { rules }] of Object.entries(GAMES)){
    for (const [k, o] of Object.entries(rules.options || {})){
      if (o.when == null) continue;
      seen++;
      const where = `${id}.${k}`;
      assert.deepEqual(Object.keys(o.when).filter((x) => x !== 'seats' && x !== 'options'), [], `${where}: solo seats e options`);
      if (o.when.seats){
        assert.ok(Array.isArray(o.when.seats) && o.when.seats.length, `${where}: seats`);
        for (const n of o.when.seats) assert.ok(seatsAllowed(rules, n), `${where}: ${n} giocatori non previsti dal gioco`);
      }
      for (const [other, value] of Object.entries(o.when.options || {})){
        assert.notEqual(other, k, `${where}: non dipende da sé stessa`);
        assert.ok(rules.options[other], `${where}: dipende da ${other}, che non esiste`);
        assert.ok(rules.options[other].values.some((v) => same(v, value)), `${where}: ${other} non ha il valore ${value}`);
      }
    }
  }
  assert.ok(seen >= 4, 'briscola in tre e in quattro, tressette in quattro, scopone con 9 carte');
});

test('opzioni: i predefiniti decisi nel redesign (Burraco semipulito, Scopone 10 a testa con il nome intero)', () => {
  assert.equal(resolveOptions(GAMES.burraco.rules, {}).premi, 'semipulito');
  const carte = GAMES.scopone.rules.options.carte;
  assert.equal(carte.default, 10);
  assert.equal(carte.names[10], '10 a testa, tavola vuota (scopone scientifico)');
  assert.equal(carte.names[9], '9 a testa e 4 in tavola');
  // la chiave interna «monete» resta; nei testi sono gettoni
  for (const id of ['sette-e-mezzo', 'mercante-in-rete']){
    const o = GAMES[id].rules.options.monete;
    assert.match(o.label, /gettoni/i);
    for (const v of o.values) assert.match(o.names[v], /gettoni/);
  }
});
