// Le frasi che il giocatore legge quando una mossa non va (RuleError delle regole e del motore, errori del tavolo):
// italiano semplice, una frase con la maiuscola e il punto, nessuna parola di denaro. E il motore dice il perché vero
// della mossa sbagliata, quello delle regole del gioco, non una frase generica.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import ts from '../../games/tressette/rules.js';
import briscola from '../../games/briscola/rules.js';
import { createMatch, resolveOptions, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const ROOT = new URL('../../', import.meta.url);
const DENARO = /monet|soldi|scommess|vincit|puntat|montepremi|paga/i;
const SEED = '0123456789abcdef0123456789abcdef';

/** Le stringhe tra apici, virgolette o backtick di una riga di codice. */
const literals = (line) => [...line.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]);

function messagesIn(file, marker){
  const out = [];
  readFileSync(new URL(file, ROOT), 'utf8').split('\n').forEach((line, i) => {
    if (!marker.test(line)) return;
    for (const s of literals(line)) if (/\s/.test(s)) out.push({ where: `${file}:${i + 1}`, text: s });   // senza spazi = codice
  });
  return out;
}

test('messaggi: ogni RuleError e ogni errore del tavolo è una frase semplice, senza parole di denaro', () => {
  const games = readdirSync(new URL('games/', ROOT), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `games/${d.name}/rules.js`);
  assert.equal(games.length, 29);
  const all = [
    ...games.flatMap((f) => messagesIn(f, /RuleError\(/)),
    ...messagesIn('packages/engine/src/match.js', /RuleError\(/),
    ...messagesIn('services/table/src/table.js', /\bfail\('/),
  ];
  assert.ok(all.length >= 110, `messaggi trovati: ${all.length}`);
  for (const { where, text } of all){
    assert.doesNotMatch(text, DENARO, `${where}: parola di denaro in «${text}»`);
    assert.match(text, /^(?:[A-ZÀÈÉÌÒÙ«]|\$\{)/, `${where}: comincia con la maiuscola: «${text}»`);
    assert.match(text, /[.!?]$/, `${where}: finisce con il punto: «${text}»`);
  }
});

test('messaggi: il motore dice perché la mossa non va, con le parole delle regole', () => {
  // Tressette: chi ha il seme deve rispondere
  const s0 = ts.setup({ seats: 4, options: resolveOptions(ts, {}), rng: createRng(SEED) });
  s0.hands = [['D4', 'D5', 'C1'], ['D9', 'S2', 'S3'], ['C10', 'S4', 'B4'], ['B1', 'B2', 'B3']];
  s0.stock = [];
  const m = createMatch(ts, { saved: { game: 'tressette', seats: 4, options: resolveOptions(ts, {}), seed: SEED, state: ts.apply(s0, 0, { type: 'gioca', card: 'D4' }), log: [] } });
  assert.throws(() => m.act(1, { type: 'gioca', card: 'S3' }),
    (e) => e instanceof RuleError && e.code === 'seme' && e.message === 'Devi rispondere al seme della prima carta, se ce l’hai.');
  assert.throws(() => m.act(2, { type: 'gioca', card: 'C10' }), (e) => e.code === 'turno' && e.message === 'Non è il tuo turno.');
  assert.throws(() => m.act(1, { type: 'gioca', card: 'B1' }), (e) => e.message === 'Non hai questa carta in mano.');
  assert.throws(() => m.act(9, { type: 'gioca', card: 'D9' }), (e) => e.code === 'posto' && e.message === 'Questo posto non c’è al tavolo.');
  // Briscola: la carta di un altro
  const b = createMatch(briscola, { seats: 2, seed: SEED });
  const turn = b.status().turn;
  assert.throws(() => b.act(turn, { type: 'gioca', card: b.state().hands[1 - turn][0] }), (e) => e instanceof RuleError && e.message === 'Non hai questa carta in mano.');
  assert.throws(() => b.act(1 - turn, b.legal(turn)[0]), (e) => e.code === 'turno');
  // forma sbagliata (apply non dà un motivo): la frase generica, senza crash
  assert.throws(() => b.act(turn, { ...b.legal(turn)[0], extra: 1 }), (e) => e instanceof RuleError && e.message === 'Non puoi fare questa mossa in questo momento.');
  // varianti e numero di giocatori
  assert.throws(() => createMatch(briscola, { seats: 5, seed: SEED }), (e) => e.code === 'giocatori' && e.message === 'A Briscola si gioca in 2, 3 o 4: ora siete 5.');
  assert.throws(() => resolveOptions(briscola, { dueTolto: 'C1' }), (e) => e.code === 'variante' && e.message === 'Valore non previsto per «In tre: quale due si toglie?».');
});
