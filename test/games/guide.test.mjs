// Regole scritte (games/guide.js, frase del catalogo, help delle opzioni) contro i motori (games/<id>/rules.js): dove
// un testo dice chi vince, quando si fa una cosa o che cosa è obbligatorio, la prova chiede al motore e controlla che
// il testo dica lo stesso e che due frasi non si contraddicano. Skill .claude/skills/scrittura-tavolata,
// docs/gaming-hub/redesign/12-testi.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guida } from '../../games/guide.js';
import { gameInfo } from '../../games/catalog.js';
import briscola from '../../games/briscola/rules.js';
import rubamazzo from '../../games/rubamazzo/rules.js';
import tressette, { ACCUSE, SEGNALI } from '../../games/tressette/rules.js';
import scala40 from '../../games/scala-40/rules.js';
import { chooseMove as scala40Bot } from '../../games/scala-40/bot.js';
import { createMatch } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

/** I testi di un gioco, una voce per riga: regola da ricordare, passi, punti, esempi, carte, parole, frase del catalogo. */
function voci(id){
  const g = guida(id);
  const testi = [g.chiave, ...g.passi, g.carte || '', gameInfo(id).tagline];
  for (const s of g.sezioni) testi.push(...(s.passi || []), ...(s.punti || []), s.esempio?.testo || '');
  for (const [parola, cosa] of g.parole || []) testi.push(`${parola}: ${cosa}`);
  return testi.map((t) => t.replace(/\*\*/g, '')).filter(Boolean);
}
/** Le stesse voci divise in frasi. */
const frasi = (id) => voci(id).flatMap((t) => t.split(/(?<=[.!?])\s+/)).filter(Boolean);
const sezione = (id, titolo) => guida(id).sezioni.find((s) => s.titolo === titolo);

test('Rubamazzo: il motore obbliga a prendere solo chi può prendere dalla tavola, e rubare basta; rubare non è mai obbligatorio', () => {
  const stato = (hands, table, piles) => ({ n: 2, options: { prendeTutte: false }, phase: 'play', dealer: 1, turn: 0, moveNo: 0,
    stock: ['D1'], hands, table, piles, lastTaker: null, last: null, summary: null });
  const mosse = (s) => rubamazzo.legal(s, 0).map((m) => `${m.card}:${m.take.join('+') || '-'}:${m.ruba ?? '-'}`).sort();
  // il 5 prende dalla tavola, il re ruba a Bruno: si deve fare una presa, in uno dei due modi; il 7 non si lascia
  assert.deepEqual(mosse(stato([['D5', 'B10', 'S7'], ['C1']], ['C5', 'B2'], [[], ['S1', 'C10']])), ['B10:-:1', 'D5:C5:-']);
  // nessuna carta prende dalla tavola: si può rubare, ma anche lasciare in tavola qualunque carta (re compreso)
  assert.deepEqual(mosse(stato([['D4', 'B10', 'S7'], ['C1']], ['C5', 'B2'], [[], ['S1', 'C10']])), ['B10:-:-', 'B10:-:1', 'D4:-:-', 'S7:-:-']);
});

test('Rubamazzo: ogni frase sull’obbligo dice «dalla tavola»; rubare basta a fare la presa e non è mai obbligatorio', () => {
  const tutte = frasi('rubamazzo');
  const obbligo = tutte.filter((f) => /\bdevi\b|obbligat/i.test(f) && !/non è (mai )?obbligatorio/i.test(f));
  assert.ok(obbligo.length >= 2, 'l’obbligo sta nella regola da ricordare e in «Come si prende»');
  for (const f of obbligo) assert.match(f, /dalla tavola/, `«${f}»: senza «dalla tavola» sembra che si debba anche rubare`);
  assert.ok(tutte.some((f) => /devi fare una presa: dalla tavola oppure rubando un mazzetto/.test(f)), 'rubare soddisfa l’obbligo');
  const rubare = sezione('rubamazzo', 'Rubare').punti.join(' ');
  assert.match(rubare, /Rubare non è mai obbligatorio/);
  assert.match(rubare, /Se nessuna tua carta prende dalla tavola, puoi lasciare in tavola/);
});

test('Briscola: vince chi ha più punti; in 2 e in 4 vuol dire più di 60, in 3 basta essere primi (status del motore)', () => {
  const fine = (won) => briscola.status({ n: won.length, phase: 'over', won }).result;
  // in 3 (39 carte, 120 punti): 50, 40, 30 → vince chi ha 50, anche senza arrivare a 61
  const in3 = [['D1', 'C1', 'S1', 'B1', 'D10', 'D8'], ['D3', 'C3', 'S3', 'B3'], ['C10', 'S10', 'B10', 'D9', 'C9', 'S9', 'B9', 'C8', 'S8', 'B8']];
  assert.deepEqual(fine(in3), { points: [50, 40, 30], winners: [0], draw: false });
  // in 3, primi pari, con una smazzata e senza scelta: nessun vincitore (con le regole classiche si gioca ancora,
  // test/games/briscola.test.mjs)
  const pari3 = [['D1', 'C1', 'S1', 'D10', 'C10', 'D9', 'C9', 'S9'], ['B1', 'D3', 'C3', 'S3', 'B9', 'D8', 'C8', 'S8'], ['B3', 'S10', 'B10', 'B8']];
  assert.deepEqual(fine(pari3), { points: [50, 50, 20], winners: [], draw: true });
  // in 2 e in 4 (due parti, 120 punti): più punti vuol dire più di 60; 60 a 60 è patta
  const s4 = briscola.setup({ seats: 4, options: { carteDelCompagno: true }, rng: createRng('b'.repeat(32)) });
  s4.won = [['D1', 'C1', 'S1', 'B1', 'D3', 'C3'], ['S3', 'B3', 'D10', 'C10', 'S10', 'B10', 'D9', 'C9', 'S9', 'B9', 'D8', 'C8', 'S8', 'B8']];
  s4.phase = 'over';
  assert.deepEqual(briscola.status(s4).result, { points: [64, 56], winners: [0], draw: false });
  s4.won = [['D1', 'C1', 'S1', 'B1', 'D3', 'D8'], ['C3', 'S3', 'B3', 'D10', 'C10', 'S10', 'B10', 'D9', 'C9', 'S9', 'B9', 'C8', 'S8', 'B8']];
  assert.deepEqual(briscola.status(s4).result, { points: [56, 64], winners: [1], draw: false });

  for (const f of voci('briscola').filter((x) => /\b60\b|\b61\b/.test(x))){
    if (/più di 60|60 a 60/.test(f)) assert.match(f, /^In 2 e in 4\b/, `«${f}»: la soglia di 60 vale solo in 2 e in 4`);
    else assert.match(f, /^In 3\b/, `«${f}»`);
  }
  assert.ok(!/60/.test(gameInfo('briscola').tagline), 'la frase del catalogo vale anche in 3: niente soglia di 60');
  const tutte = frasi('briscola');
  assert.ok(tutte.includes('Vince la smazzata chi ha più punti.'));
  assert.ok(tutte.some((f) => /^In 3 ognuno conta i suoi: vince chi ne ha di più, anche meno di 61\./.test(f)));
  // le regole classiche sono le scelte di base del motore: al meglio di 3, in 3 un'altra smazzata se i primi sono pari,
  // 60 a 60 che non dà la smazzata a nessuno (varianti-regionali.md §4, decisione G13)
  assert.equal(briscola.options.partita.default, 3);
  assert.ok(tutte.includes('Di solito si gioca al meglio di 3: vince la partita chi vince 2 smazzate.'));
  assert.equal(briscola.options.primiPari.default, 'spareggio');
  assert.ok(tutte.includes('Se i primi sono pari, si gioca un’altra smazzata tra tutti e tre.'));
  assert.ok(tutte.includes('Con 60 a 60 la smazzata non va a nessuno.'));
  assert.ok(!tutte.some((f) => /è patta/.test(f)), 'con le regole classiche la briscola non finisce patta');
});

test('Tressette: le accuse si fanno alla prima presa; in 2 si riaprono dopo ogni pesca, solo con la carta pescata (motore)', () => {
  const opzioni = { punti: 31, accuse: ACCUSE.facoltative, segnali: SEGNALI.tutti };
  const accuse = (s, seat) => tressette.legal(s, seat).filter((m) => m.type === 'accusa').map((m) => m.combo);
  // in 2: il posto 0 ha due assi, prende la prima presa e pesca il terzo asso → alla seconda presa può accusare
  const s2 = tressette.setup({ seats: 2, options: opzioni, rng: createRng('a'.repeat(32)) });
  s2.hands = [['D1', 'C1', 'D3', 'D5', 'D6', 'D7', 'C4', 'C5', 'C6', 'C7'], ['D2', 'S4', 'S5', 'S6', 'S7', 'B4', 'B5', 'B6', 'B7', 'B8']];
  const usate = new Set([...s2.hands.flat(), 'S1', 'B9']);
  s2.stock = ['S1', 'B9', ...s2.stock.filter((c) => !usate.has(c))];
  assert.deepEqual(accuse(s2, 0), [], 'con due assi non c’è accusa');
  let x = tressette.apply(s2, 0, { type: 'gioca', card: 'D3' });
  x = tressette.apply(x, 1, { type: 'gioca', card: 'D2' });
  assert.deepEqual(x.draws, [{ seat: 0, card: 'S1' }, { seat: 1, card: 'B9' }]);
  assert.deepEqual(accuse(x, 0), ['tre-1-B'], 'dopo la pesca: tre assi, con l’asso appena pescato');
  // in 4: chi gioca la prima carta chiude la sua finestra, e non si riapre
  const s4 = tressette.setup({ seats: 4, options: opzioni, rng: createRng('c'.repeat(32)) });
  s4.hands = [['D1', 'C1', 'S1', 'D4', 'D5', 'D6', 'D7', 'C4', 'C5', 'C6'], ['D2', 'C2', 'S2', 'B2', 'S4', 'S5', 'S6', 'S7', 'B4', 'B5'],
    ['D3', 'C3', 'S3', 'B3', 'B6', 'B7', 'D8', 'C8', 'S8', 'B8'], ['B1', 'D9', 'C9', 'S9', 'B9', 'D10', 'C10', 'S10', 'B10', 'C7']];
  assert.deepEqual(accuse(s4, 0), ['tre-1-B'], 'in 4 alla prima presa, prima di giocare');
  let y = s4;
  for (const [seat, card] of [[0, 'D4'], [1, 'D2'], [2, 'D3'], [3, 'D9']]) y = tressette.apply(y, seat, { type: 'gioca', card });
  assert.equal(y.turn, 2, 'prende il tre');
  assert.deepEqual(accuse(y, 2), [], 'alla seconda presa le accuse in 4 non si fanno più');

  const testo = sezione('tressette', 'Le accuse').punti.join(' ');
  assert.match(testo, /In 4 si fanno solo alla prima presa\./);
  assert.match(testo, /In 2 si fanno alla prima presa\. Poi, dopo ogni pesca, valgono solo le accuse con la carta appena pescata\./);
  for (const f of frasi('tressette').filter((t) => /prima presa/.test(t) && /accus|Si fanno/i.test(t))) assert.match(f, /^In [24]\b/, `«${f}»: dire in quanti`);
  const help = tressette.options.accuse.help;
  assert.match(help, /in 2, con la carta appena pescata/, 'anche la spiegazione dell’opzione dice la pesca in 2');
  assert.ok(!/all’inizio|alla tua prima carta/.test(help), help);
});

test('Scala 40: il pozzo è la pila degli scarti e si prende solo la carta in cima, come nel motore e nel glossario', () => {
  const m = createMatch(scala40, { seats: 3, seed: '0123456789abcdef0123456789abcdef' });
  for (let i = 0; i < 400 && m.state().pozzo.length < 3; i++){
    const seat = m.state().turn;
    m.act(seat, scala40Bot(m.view(seat), m.legal(seat), { level: 'normale', rnd: () => 0.5 }));
  }
  const pila = m.state().pozzo.slice();
  assert.ok(pila.length >= 3, 'gli scarti si ammucchiano nel pozzo');
  const tv = m.view(null);
  assert.equal(tv.pozzo, pila.at(-1), 'si vede la carta in cima');
  assert.equal(tv.pozzoCount, pila.length);

  const skill = readFileSync(new URL('../../.claude/skills/scrittura-tavolata/SKILL.md', import.meta.url), 'utf8');
  const voce = skill.match(/^\| pozzo \| ([^|]+) \|/m)[1].trim();
  assert.equal(voce, 'nella Scala 40, la pila degli scarti');
  const [, def] = guida('scala-40').parole.find(([p]) => p === 'Pozzo');
  assert.match(def, /^la pila degli scarti\. Si prende solo la carta in cima/);
  for (const f of frasi('scala-40').filter((t) => /pozzo/i.test(t))){
    assert.ok(!/ultim[oa] (carta )?scart[oa]\w*[^.]*pozzo|pozzo[^.]*l’ultima carta scartata/i.test(f), `«${f}»: il pozzo non è l’ultimo scarto`);
  }
  assert.ok(frasi('scala-40').some((f) => /la carta in cima al pozzo/.test(f)), '«Il turno» dice che si prende la carta in cima');
});
