// Regole scritte (games/guide.js, frase del catalogo, help delle opzioni) contro i motori (games/<id>/rules.js): dove
// un testo dice chi vince, quando si fa una cosa o che cosa è obbligatorio, la prova chiede al motore e controlla che
// il testo dica lo stesso e che due frasi non si contraddicano. Skill .claude/skills/scrittura-desco,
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
import { GUIDE } from '../../games/guide.js';
import { ICON } from '../../apps/hub/src/icons.js';
import { cardPoints as puntiBriscola, trickWinner as prendeBriscola } from '../../games/briscola/rules.js';
import { captures } from '../../games/scopa/rules.js';
import { trickWinner as prendeTressette, thirdsOf } from '../../games/tressette/rules.js';
import * as burraco from '../../games/burraco/rules.js';
import * as scala from '../../games/scala-40/rules.js';
import { handValue, TARGET, MATTA } from '../../games/sette-e-mezzo/rules.js';
import { KING } from '../../games/cucu/rules.js';
import * as trentuno from '../../games/trentuno/rules.js';
import * as oca from '../../games/oca/rules.js';
import { PUNTI as PUNTI_NOMI } from '../../games/nomi-cose-citta/rules.js';
import { PRIZES } from '../../games/tombola/rules.js';
import mercante, { RAISES } from '../../games/mercante-in-rete/rules.js';
import { rankOf } from '../../packages/engine/src/cards.js';

/** I testi di un gioco, una voce per riga: regola da ricordare, passi, punti, esempi, carte, parole, frase del catalogo. */
function voci(id){
  const g = guida(id);
  const testi = [g.chiave, ...g.passi, g.carte || '', gameInfo(id).tagline, g.esempio?.riga || '', ...(g.breve || []).map((p) => p.testo), g.puntiNota || ''];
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

  const skill = readFileSync(new URL('../../.claude/skills/scrittura-desco/SKILL.md', import.meta.url), 'utf8');
  const voce = skill.match(/^\| pozzo \| ([^|]+) \|/m)[1].trim();
  assert.equal(voce, 'nella Scala 40, la pila degli scarti');
  const [, def] = guida('scala-40').parole.find(([p]) => p === 'Pozzo');
  assert.match(def, /^la pila degli scarti\. Si prende solo la carta in cima/);
  for (const f of frasi('scala-40').filter((t) => /pozzo/i.test(t))){
    assert.ok(!/ultim[oa] (carta )?scart[oa]\w*[^.]*pozzo|pozzo[^.]*l’ultima carta scartata/i.test(f), `«${f}»: il pozzo non è l’ultimo scarto`);
  }
  assert.ok(frasi('scala-40').some((f) => /la carta in cima al pozzo/.test(f)), '«Il turno» dice che si prende la carta in cima');
});

// ---------- la forma disegnata (10/12/2026): esempio, passi con l'icona, tabellina dei punti ----------
const parole = (t) => t.trim().split(/\s+/).length;
const MAZZO_40 = /^[DCSB](10|[1-9])$/, MAZZO_108 = /^([HQFP](1[0-3]|[1-9])|J[12])$/;
const MAZZO_52 = /^[HQFP](1[0-3]|[1-9])$/;
const cartaDi = (id) => (gameInfo(id).mazzo === 'francese2' ? MAZZO_108 : gameInfo(id).mazzo === 'francese1' ? MAZZO_52 : gameInfo(id).mazzo === 'napoletano' ? MAZZO_40 : /^$/);
const vociPunti = (id) => (guida(id).punti || []).flatMap((gr) => gr.voci || []);
const voce = (id, nome) => vociPunti(id).find((v) => v.nome === nome);
/** Il rango di una carta del mazzo da 108 ('P13' → 13). */
const rango108 = (c) => Number(c.slice(1));

test('forma disegnata: ogni gioco ha al massimo 5 passi con un’icona sua, e dove ci sono un esempio di una riga e i punti in tabellina', () => {
  for (const [id, g] of Object.entries(GUIDE)){
    assert.ok(g.breve.length >= 3 && g.breve.length <= 5, `${id}: da 3 a 5 passi in vista`);
    for (const p of g.breve){
      assert.ok(ICON[p.ico], `${id}: l’icona «${p.ico}» non c’è`);
      assert.ok(parole(p.testo) <= 13, `${id}: passo lungo: ${p.testo}`);
    }
    assert.equal(new Set(g.breve.map((p) => p.ico)).size, g.breve.length, `${id}: un’icona per passo, mai due volte`);
    if (g.esempio){
      assert.ok(parole(g.esempio.riga) <= 12, `${id}: l’esempio ha una riga sola`);
      const carte = g.esempio.carte.flatMap((gr) => gr.carte || []);
      for (const c of carte) assert.match(c, cartaDi(id), `${id}: ${c} non è una carta del suo mazzo`);
      for (const c of g.esempio.presi || []) assert.ok(carte.includes(c), `${id}: ${c} cerchiata ma non disegnata`);
      for (const gr of g.esempio.carte) assert.ok(gr.chi && (gr.carte?.length || gr.segni?.length), `${id}: gruppo vuoto`);
    }
    for (const v of vociPunti(id)){
      assert.ok(v.nome && String(v.valore).length, `${id}: voce dei punti senza nome o valore`);
      for (const c of v.carte || []) assert.match(c, cartaDi(id), `${id}: ${c} non è una carta del suo mazzo`);
      if (v.ico) assert.ok(ICON[v.ico], `${id}: ${v.ico}`);
    }
  }
  // dove l'esempio non si può disegnare senza inventare, non c'è; dove non ci sono punti, niente tabellina
  assert.deepEqual(Object.keys(GUIDE).filter((id) => !GUIDE[id].esempio).sort(), ['backgammon', 'dama', 'diecimila', 'domino', 'mercante-in-rete', 'mimi', 'quiz', 'scacchi']);
  assert.deepEqual(Object.keys(GUIDE).filter((id) => !GUIDE[id].punti).sort(), ['asino', 'dama', 'rubamazzo', 'scacchi', 'solitario']);
});

test('esempi disegnati: quello che dice la riga è quello che fa il motore', () => {
  // Briscola: con briscola bastoni il due di bastoni batte l'asso di coppe
  assert.equal(prendeBriscola([{ card: 'C1' }, { card: 'B2' }], 'B'), 1);
  assert.equal(guida('briscola').esempio.carte.find((gr) => gr.segno === 'Prende').carte[0], 'B2');
  // Scopa e Scopone: con la carta uguale in tavola si prende quella, non la somma
  assert.deepEqual(captures('B10', ['C10', 'C6', 'S4']), [['C10']]);
  assert.deepEqual(captures('B10', ['C6', 'S4']), [['C6', 'S4']], 'senza il re si prenderebbe la somma');
  assert.deepEqual(captures('D9', ['S5', 'B4', 'C9']), [['C9']]);
  assert.deepEqual(guida('scopa').esempio.presi, ['C10']);
  assert.deepEqual(guida('scopone').esempio.presi, ['C9']);
  // Rubamazzo: il 5 prende il 5; il 2 e il 3 restano (niente somma)
  const s = { n: 2, options: { prendeTutte: false }, phase: 'play', dealer: 1, turn: 0, moveNo: 0, stock: ['D1'], hands: [['D5'], ['C1']], table: ['C5', 'B2', 'S3'], piles: [[], []], lastTaker: null, last: null, summary: null };
  assert.deepEqual(rubamazzo.legal(s, 0).map((m) => [m.card, m.take]), [['D5', ['C5']]]);
  // Tressette: chi non risponde al seme non prende, nemmeno con il tre
  assert.equal(prendeTressette([{ card: 'S5' }, { card: 'C3' }]), 0);
  // Burraco: 7 carte in fila senza matte sono un burraco pulito, 200 punti
  const fila = guida('burraco').esempio.carte[0].carte;
  assert.equal(burraco.burracoType(burraco.meldInfo(fila)), 'pulito');
  assert.equal(burraco.BONUS.pulito, 200);
  // Scala 40: tre re (30) e la scala 5, 6, 7 (18) fanno 48, più di 40
  const [tris, fila40] = guida('scala-40').esempio.carte.map((gr) => scala.meldPoints(scala.meldsFrom(gr.carte)[0]));
  assert.deepEqual([tris, fila40], [30, 18]);
  assert.ok(tris + fila40 >= scala.OPENING);
  // Sette e mezzo: 6 e un cavallo fanno 6 e mezzo; con il 2 si sballa
  assert.equal(handValue(['C6', 'S9']), 6.5);
  assert.ok(handValue(['C6', 'S9', 'B2']) > TARGET);
  // Cucù: chi viene dopo ha un re
  assert.equal(rankOf(guida('cucu').esempio.carte[1].carte[0]), KING);
  // Trentuno: stesso seme 31, semi diversi 11
  assert.deepEqual(guida('trentuno').esempio.carte.map((gr) => [gr.chi, trentuno.punteggio(gr.carte)]), [['31', 31], ['11', 11]]);
  // Oca: dalla 60 con 5 ci si ferma alla 61
  assert.equal(oca.mossa(60, 2, 3).a, 61);
  // Tombola: i cinque numeri dell'esempio stanno in cinque colonne diverse e in ordine, come in una riga vera
  const riga = guida('tombola').esempio.carte[0].segni.map((x) => Number(x.t ?? x));
  assert.equal(new Set(riga.map((n) => (n === 90 ? 8 : Math.floor(n / 10)))).size, 5);
  assert.deepEqual([...riga].sort((a, b) => a - b), riga);
});

test('tabellina dei punti: i valori sono quelli del motore', () => {
  for (const v of vociPunti('briscola')) for (const c of v.carte) assert.equal(String(puntiBriscola(c)), v.valore, `briscola ${c}`);
  assert.equal(['S1', 'S3', 'S10', 'S9', 'S8'].reduce((t, c) => t + puntiBriscola(c) * 4, 0), 120, 'in tutto 120 punti');
  // Tressette: l'asso un punto intero (3 terzi), tre, due e figure un terzo
  assert.equal(thirdsOf('S1'), 3);
  for (const c of voce('tressette', 'Tre, due e figure').carte) assert.equal(thirdsOf(c), 1, c);
  // Burraco: premi e carte
  const B = burraco.BONUS;
  assert.deepEqual(['Burraco pulito', 'Semipulito', 'Sporco', 'Chiusura', 'Senza pozzetto'].map((n) => voce('burraco', n).valore),
    [B.pulito, B.semipulito, B.sporco, burraco.CLOSING_BONUS].map(String).concat(`−${burraco.NO_POZZETTO}`));
  for (const v of guida('burraco').punti.find((gr) => gr.nome === 'Carte').voci) for (const c of v.carte) assert.equal(String(burraco.cardPoints(c)), v.valore, `burraco ${c}`);
  // Scala 40: le carte rimaste in mano
  for (const v of guida('scala-40').punti[0].voci) for (const c of v.carte) assert.ok(v.valore === 'il numero' ? scala.cardPoints(c) === rango108(c) : String(scala.cardPoints(c)) === v.valore, `scala 40 ${c}`);
  // Sette e mezzo: asso 1, dal 2 al 7 il numero, figure mezzo, il re di denari è la matta
  assert.equal(handValue(['C1']), 1);
  for (const c of voce('sette-e-mezzo', 'Dal 2 al 7').carte) assert.equal(handValue([c]), rankOf(c));
  for (const c of voce('sette-e-mezzo', 'Figure').carte) assert.equal(handValue([c]), 0.5);
  assert.deepEqual(voce('sette-e-mezzo', 'Re di denari').carte, [MATTA]);
  // Trentuno
  for (const v of vociPunti('trentuno')) for (const c of v.carte) assert.ok(v.valore === 'il numero' ? trentuno.valore(c) === rankOf(c) : String(trentuno.valore(c)) === v.valore, `trentuno ${c}`);
  // Oca: le oche e le caselle disegnate
  assert.deepEqual(guida('oca').punti[0].segni.map(Number), [...oca.OCHE]);
  assert.deepEqual(vociPunti('oca').map((v) => [Number(v.segno), v.nome.toLowerCase()]).sort((a, b) => a[0] - b[0]),
    Object.entries(oca.CASELLE).filter(([, n]) => !['dadi', 'arrivo'].includes(n)).map(([k, n]) => [Number(k), n]));
  assert.deepEqual([oca.mossa(4, 1, 1).a, oca.mossa(40, 1, 1).a, oca.mossa(56, 1, 1).a], [12, 39, 0], 'ponte, labirinto, scheletro');
  // Nomi, cose, città
  assert.deepEqual(vociPunti('nomi-cose-citta').map((v) => Number(v.valore)), [PUNTI_NOMI.unica, PUNTI_NOMI.doppia, PUNTI_NOMI.sola, 0]);
  // Tombola: i premi nell'ordine del motore
  assert.deepEqual(vociPunti('tombola').map((v) => v.nome.toLowerCase()), [...PRIZES]);
  // Mercante in fiera: gettoni nei premi, carte premio, rilanci
  assert.equal(String(mercante.options.quota.default), voce('mercante-in-rete', 'Gettoni nei premi, a testa').valore);
  assert.equal(String(mercante.options.premi.default), voce('mercante-in-rete', 'Carte premio').valore);
  assert.equal(voce('mercante-in-rete', 'Rilanci all’asta').valore, `${RAISES.slice(0, -1).join(', ')} o ${RAISES.at(-1)}`);
});
