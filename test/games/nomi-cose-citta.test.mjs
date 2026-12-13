// Nomi, cose, città: regole (lettere, chiusura, punti della fonte, giudizio del tavolo), testo libero (pulizia,
// lunghezza, confronto senza accenti), viste senza le parole degli altri, rigioco, interfaccia (esc sulle parole).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game, { LETTERE, MAX, CATEGORIE, PUNTI, pulisci, chiave, giudica } from '../../games/nomi-cose-citta/rules.js';
import ui, { PERCHE, ordineEsito } from '../../games/nomi-cose-citta/ui.js';
import { createMatch, replay, RuleError, validateGame, seatsAllowed } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { createTable, handle, stateFor } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const nuova = (seats = 3, options = {}, seed = SEED) => createMatch(game, { seats, options, seed });
const lettera = (m) => m.state().lettere[m.state().manche];
/** Parole diverse per ogni posto, tutte con la lettera della manche: «Axxx0c1». */
const parole = (m, seat, fine = '') => m.state().cats.map((_, c) => `${lettera(m)}xx${'abcdefghijklmnopqrst'[seat]}${c}${fine}`);
const vuote = (m) => m.state().cats.map(() => '');
/** Tutti consegnano le parole date (il primo dice «finito») e si arriva al confronto. */
function consegna(m, righe){
  m.act(0, { type: 'finito', parole: righe[0] });
  for (let i = 1; i < righe.length; i++) m.act(i, { type: 'consegna', parole: righe[i] });
  assert.equal(m.state().phase, 'confronto');
}
/** Chiude il confronto della manche: una «avanti» per categoria. */
function chiudi(m){ const n = m.state().cats.length - m.state().cat; for (let i = 0; i < n; i++) m.act(0, { type: 'avanti' }); }
const st = (m, seat, { nomi = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena'] } = {}) => ({
  table: { code: 'ABCDE', phase: m.status().over ? 'fine' : 'partita', played: 0, game: game.id, options: m.options,
    members: Array.from({ length: m.seats }, (_, i) => ({ id: `g${i}`, name: nomi[i] || `G${i}`, bot: null, on: true, seat: i })) },
  me: seat == null ? null : { id: `g${seat}`, name: nomi[seat], seat, capo: seat === 0 },
  // come al tavolo (services/table, legalAt): la mossa di servizio «avanti» arriva solo al capotavola
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat).filter((a) => a.type !== 'avanti' || seat === 0), status: m.status(),
});

test('nomi-cose-citta: contratto, giocatori da 2 a 20, opzioni, niente computer', () => {
  validateGame(game);
  assert.equal(game.name, 'Nomi, cose, città');
  assert.ok(!seatsAllowed(game, 1) && seatsAllowed(game, 2) && seatsAllowed(game, 20) && !seatsAllowed(game, 21));
  assert.equal(games['nomi-cose-citta'].bot, null);
  assert.deepEqual(game.options.manche.values, [3, 5, 7]);
  assert.deepEqual(nuova(2).state().cats, ['nomi', 'cose', 'citta', 'animali', 'frutta']);
  assert.deepEqual(nuova(2, { categorie: 3 }).state().cats, ['nomi', 'cose', 'citta']);
  assert.equal(nuova(2, { categorie: 7 }).state().cats.length, 7);
  for (const id of nuova(2, { categorie: 7 }).state().cats) assert.ok(CATEGORIE[id]);
  assert.equal(game.libere.scrivi.max, MAX);
  assert.equal(MAX, 24);
});

test('nomi-cose-citta: le lettere sono 18 (mai H J K Q W X Y Z), tutte diverse, decise al via dal seme', () => {
  assert.equal(LETTERE.length, 18);
  for (const l of 'HJKQWXYZ') assert.ok(!LETTERE.includes(l), l);
  const viste = new Set();
  for (let k = 0; k < 40; k++){
    const s = nuova(2, {}, seedOf(k)).state();
    assert.deepEqual(s.lettere.slice().sort(), LETTERE.slice().sort());
    viste.add(s.lettere[0]);
  }
  assert.ok(viste.size > 8, `la prima lettera cambia con il seme: ${[...viste].join('')}`);
  assert.deepEqual(nuova(4).state().lettere, nuova(4).state().lettere, 'stesso seme, stesse lettere');
  // in 7 manche escono 7 lettere diverse
  const m = nuova(2, { manche: 7, categorie: 3 });
  const uscite = [];
  while (!m.status().over){ uscite.push(lettera(m)); m.act(0, { type: 'avanti' }); m.act(0, { type: 'avanti' }); chiudi(m); }
  assert.equal(uscite.length, 7);
  assert.equal(new Set(uscite).size, 7);
});

test('nomi-cose-citta: pulizia del testo e chiave del confronto (minuscole, accenti, spazi, segni)', () => {
  assert.equal(pulisci('  Città   del   Capo  '), 'Città del Capo');
  assert.equal(pulisci('<b>Ancona</b>'), 'bAnconab');
  assert.equal(pulisci('A"\'><img src=x onerror=alert(1)>'), 'A\'img srcx onerroralert1');
  assert.equal(pulisci('Sant’Angelo-in-Vado.'), 'Sant’Angelo-in-Vado.');
  assert.equal(pulisci('Ape 🐝\u0000\n'), 'Ape');
  assert.equal(pulisci('x'.repeat(40)).length, MAX);
  assert.equal(pulisci(null), '');
  assert.equal(chiave('Città'), 'citta');
  assert.equal(chiave('  CIT-TÀ '), 'citta');
  assert.equal(chiave("L'Aquila"), chiave('laquila'));
  assert.equal(chiave('Cantù'), chiave('cantu'));
  assert.notEqual(chiave('mela'), chiave('mele'));
  assert.equal(chiave('…'), '');
});

test('nomi-cose-citta: scrivere tiene le parole pulite; «finito» vuole tutte le categorie con la lettera giusta', () => {
  const m = nuova(3);
  const L = lettera(m), altra = LETTERE.find((x) => x !== L);
  assert.deepEqual(m.legal(1), [{ type: 'avanti' }, { type: 'scrivi', parole: ['', '', '', '', ''] }]);
  m.act(1, { type: 'scrivi', parole: [`${L}nna<`, '', ` ${L}  b `, '', ''] });
  assert.deepEqual(m.state().parole[1], [`${L}nna`, '', `${L} b`, '', '']);
  assert.deepEqual(m.view(1).mie, [`${L}nna`, '', `${L} b`, '', '']);
  assert.deepEqual(m.view(null).scritte, [0, 2, 0]);
  // una parola con un'altra iniziale si può scrivere (vale 0), ma non si può dire «finito»
  m.act(1, { type: 'scrivi', parole: [`${altra}zzz`, '', '', '', ''] });
  assert.deepEqual(m.view(1).sbagliate, [true, false, false, false, false]);
  const no = (seat, a, msg) => assert.throws(() => m.act(seat, a), (e) => e instanceof RuleError && (!msg || e.message === msg), JSON.stringify(a));
  no(1, { type: 'finito', parole: [`${L}a`, `${L}b`, `${L}c`, `${L}d`, ''] }, 'Prima scrivi una parola per ogni categoria.');
  no(1, { type: 'finito', parole: [`${L}a`, `${L}b`, `${L}c`, `${L}d`, `${altra}e`] }, `Ogni parola deve cominciare con la lettera ${L}.`);
  no(1, { type: 'finito', parole: [`${L}a`, `${L}b`, `${L}c`, `${L}d`, '!!!'] }, 'Prima scrivi una parola per ogni categoria.');
  no(1, { type: 'scrivi', parole: ['a', 'b'] }, 'Serve una parola per ogni categoria.');
  no(1, { type: 'scrivi', parole: ['a', 'b', 'c', 'd', 'e', 'f'] }, 'Serve una parola per ogni categoria.');
  no(1, { type: 'scrivi', parole: ['x'.repeat(MAX + 1), '', '', '', ''] }, 'Questo testo non si può mandare.');
  no(1, { type: 'scrivi', parole: [1, '', '', '', ''] }, 'Questo testo non si può mandare.');
  no(1, { type: 'scrivi', parole: 'ciao' }, 'Questo testo non si può mandare.');
  no(1, { type: 'scrivi', parole: ['a\nb', '', '', '', ''] }, 'Questo testo non si può mandare.');
  no(1, { type: 'scrivi', parole: ['', '', '', '', ''], seat: 0 }, 'Questo testo non si può mandare.');
  no(1, { type: 'consegna', parole: ['', '', '', '', ''] }, 'Ora non si consegna.');
  no(1, { type: 'segna', cat: 0, seat: 0 });
  no(7, { type: 'scrivi', parole: ['', '', '', '', ''] });
  assert.equal(m.state().phase, 'scrivi');
  // con le parole complete (già al tavolo) «finito» è tra le mosse valide così com'è
  m.act(2, { type: 'scrivi', parole: parole(m, 2) });
  assert.deepEqual(m.legal(2)[2], { type: 'finito', parole: parole(m, 2) });
  // «finito» porta le parole e chiude: gli altri consegnano, poi il confronto
  m.act(1, { type: 'finito', parole: parole(m, 1) });
  assert.equal(m.state().phase, 'consegna');
  assert.equal(m.view(null).primo, 1);
  assert.deepEqual(m.view(null).consegnato, [false, true, false]);
  no(0, { type: 'scrivi', parole: vuote(m) }, 'La manche è chiusa: ora non si scrive.');
  no(1, { type: 'consegna', parole: vuote(m) }, 'Hai già consegnato.');
  assert.deepEqual(m.legal(1), [{ type: 'avanti' }]);
  assert.deepEqual(m.legal(2), [{ type: 'avanti' }, { type: 'consegna', parole: parole(m, 2) }]);
  m.act(0, { type: 'consegna', parole: [`${L}solo`, '', '', '', ''] });
  assert.equal(m.state().phase, 'consegna');
  m.act(2, { type: 'consegna', parole: parole(m, 2) });
  assert.equal(m.state().phase, 'confronto');
});

test('nomi-cose-citta: i punti della fonte: 10 unica, 5 doppia, 20 il solo della categoria, 0 vuota o con un’altra iniziale', () => {
  const m = nuova(3, { manche: 3 });
  const L = lettera(m), altra = LETTERE.find((x) => x !== L);
  consegna(m, [
    [`${L}mela`, `${L}uno`, `${L}solo`, `${L}tutti`, `${L}a`],
    [`${L}MÉLA `, `${L}due`, '', `${L}tutti`, `${altra}no`],
    [`${L}pera`, `${L}  uno`, '', `${L}-Tutti`, ''],
  ]);
  const punti = (c) => giudica(m.state(), c).map((v) => v.punti);
  assert.deepEqual(punti(0), [PUNTI.doppia, PUNTI.doppia, PUNTI.unica], 'mela, MÉLA: la stessa parola');
  assert.deepEqual(punti(1), [5, 10, 5], 'gli spazi non contano');
  assert.deepEqual(punti(2), [20, 0, 0], 'il solo ad avere una parola');
  assert.deepEqual(punti(3), [5, 5, 5]);
  assert.deepEqual(punti(4), [20, 0, 0], 'un’altra iniziale non vale: l’unico valido prende 20');
  assert.deepEqual(giudica(m.state(), 4).map((v) => v.stato), ['vale', 'iniziale', 'vuota']);
  assert.deepEqual([PUNTI.sola, PUNTI.unica, PUNTI.doppia], [20, 10, 5]);
  // la vista apre una categoria alla volta; i punti vanno in classifica alla fine della manche
  assert.equal(m.view(null).confronto.length, 1);
  assert.deepEqual(m.view(null).parziali, [5, 5, 10]);
  assert.deepEqual(m.view(null).punti, [0, 0, 0]);
  m.act(1, { type: 'avanti' });
  assert.equal(m.view(null).cat, 1);
  assert.deepEqual(m.view(null).parziali, [10, 15, 15]);
  chiudi(m);
  assert.deepEqual(m.state().punti, [55, 20, 20]);
  assert.equal(m.state().phase, 'scrivi');
  assert.equal(m.state().manche, 1);
  assert.deepEqual(m.state().parole, [vuote(m), vuote(m), vuote(m)], 'manche nuova: fogli bianchi');
  assert.deepEqual(m.view(0).storia, [{ lettera: L, punti: [55, 20, 20] }]);
});

test('nomi-cose-citta: «non vale»: la parola è annullata se la segna più della metà di chi non l’ha scritta', () => {
  // in 2 basta l'altro
  const due = nuova(2, { categorie: 3 });
  consegna(due, [parole(due, 0), parole(due, 1)]);
  assert.deepEqual(due.legal(0), [{ type: 'avanti' }, { type: 'segna', cat: 0, seat: 1 }]);
  due.act(0, { type: 'segna', cat: 0, seat: 1 });
  assert.deepEqual(giudica(due.state(), 0).map((v) => [v.stato, v.punti]), [['vale', 20], ['annullata', 0]], 'resta il solo valido: 20');
  assert.deepEqual(due.view(1).confronto[0][1].no, [0]);
  due.act(0, { type: 'segna', cat: 0, seat: 1 });       // il secondo tocco toglie il segno
  assert.deepEqual(giudica(due.state(), 0).map((v) => v.punti), [10, 10]);
  assert.deepEqual(due.state().no[0], {});
  due.act(1, { type: 'segna', cat: 0, seat: 0 });
  due.act(0, { type: 'segna', cat: 0, seat: 1 });
  assert.deepEqual(giudica(due.state(), 0).map((v) => v.punti), [0, 0], 'in due ci si può annullare a vicenda');
  // in 3 servono tutti e due gli altri; in 4 due su tre
  const tre = nuova(3, { categorie: 3 });
  consegna(tre, [parole(tre, 0), parole(tre, 1), parole(tre, 2)]);
  tre.act(1, { type: 'segna', cat: 0, seat: 0 });
  assert.equal(giudica(tre.state(), 0)[0].stato, 'vale');
  tre.act(2, { type: 'segna', cat: 0, seat: 0 });
  assert.equal(giudica(tre.state(), 0)[0].stato, 'annullata');
  const quattro = nuova(4, { categorie: 3 });
  consegna(quattro, [0, 1, 2, 3].map((i) => parole(quattro, i)));
  quattro.act(1, { type: 'segna', cat: 0, seat: 0 });
  assert.equal(giudica(quattro.state(), 0)[0].stato, 'vale');
  quattro.act(3, { type: 'segna', cat: 0, seat: 0 });
  assert.equal(giudica(quattro.state(), 0)[0].stato, 'annullata');
  assert.deepEqual(giudica(quattro.state(), 0).map((v) => v.punti), [0, 10, 10, 10]);
  // i punti annullati non entrano in classifica
  chiudi(quattro);
  assert.deepEqual(quattro.state().storia[0].punti, [20, 30, 30, 30]);
});

test('nomi-cose-citta: chi ha scritto la stessa parola non vota su quella; il segno vale per tutti quelli che l’hanno scritta', () => {
  const m = nuova(4, { categorie: 3 });
  const L = lettera(m);
  consegna(m, [[`${L}uguale`, `${L}a`, `${L}b`], [`${L}UGUALE`, `${L}c`, `${L}d`], [`${L}terza`, `${L}e`, ''], ['', `${L}f`, `${L}g`]]);
  const segna = (seat) => m.legal(seat).filter((a) => a.type === 'segna').map((a) => a.seat);
  assert.deepEqual(segna(0), [2], 'non la propria, non quella uguale, non la vuota');
  assert.deepEqual(segna(2), [0, 1]);
  assert.deepEqual(segna(3), [0, 1, 2]);
  assert.throws(() => m.act(0, { type: 'segna', cat: 0, seat: 1 }), RuleError);
  assert.throws(() => m.act(0, { type: 'segna', cat: 0, seat: 0 }), RuleError);
  assert.throws(() => m.act(0, { type: 'segna', cat: 0, seat: 3 }), RuleError);
  assert.throws(() => m.act(0, { type: 'segna', cat: 1, seat: 2 }), RuleError, 'solo la categoria in esame');
  // «uguale» l'hanno scritta in due: gli altri sono due, servono tutti e due
  m.act(2, { type: 'segna', cat: 0, seat: 0 });
  assert.deepEqual(giudica(m.state(), 0).map((v) => v.stato), ['vale', 'vale', 'vale', 'vuota']);
  m.act(3, { type: 'segna', cat: 0, seat: 1 });
  assert.deepEqual(giudica(m.state(), 0).map((v) => [v.stato, v.punti]), [['annullata', 0], ['annullata', 0], ['vale', 20], ['vuota', 0]]);
});

test('nomi-cose-citta: una parola che si chiama come una proprietà degli oggetti («constructor») si segna senza errori', () => {
  let k = 0, m = nuova(2, { categorie: 3 }, seedOf(k));
  while (lettera(m) !== 'C') m = nuova(2, { categorie: 3 }, seedOf(++k));
  consegna(m, [['constructor', 'cosa', 'Como'], ['Carla', 'Coso', 'Cuneo']]);
  m.act(1, { type: 'segna', cat: 0, seat: 0 });
  assert.equal(giudica(m.state(), 0)[0].stato, 'annullata');
  assert.equal(JSON.stringify(m.state()), JSON.stringify(JSON.parse(JSON.stringify(m.state()))));
  m.act(1, { type: 'segna', cat: 0, seat: 0 });
  assert.equal(giudica(m.state(), 0)[0].stato, 'vale');
});

test('nomi-cose-citta: «avanti» ferma una manche che nessuno finisce e non aspetta chi è sparito', () => {
  const m = nuova(3, { manche: 3, categorie: 3 });
  m.act(1, { type: 'scrivi', parole: [`${lettera(m)}a`, '', ''] });
  m.act(0, { type: 'avanti' });
  assert.equal(m.state().phase, 'consegna');
  assert.equal(m.view(null).primo, null);
  m.act(2, { type: 'consegna', parole: [`${lettera(m)}b`, '', ''] });
  m.act(0, { type: 'avanti' });                       // il posto 0 e il posto 1 non consegnano
  assert.equal(m.state().phase, 'confronto');
  assert.deepEqual(giudica(m.state(), 0).map((v) => v.punti), [0, 10, 10], 'vale ciò che il tavolo aveva già');
});

test('nomi-cose-citta: prima del confronto nessuna vista ha le parole degli altri; mai le lettere future', () => {
  for (const n of [2, 3, 5, 20]){
    const m = nuova(n, { manche: 3 }, seedOf(n));
    for (let giro = 0; giro < 3; giro++){
      const L = lettera(m), future = m.state().lettere.slice(m.state().manche + 1);
      const segrete = Array.from({ length: n }, (_, i) => m.state().cats.map((_, c) => `${L}segreto${i}x${c}`));
      const controlla = (quando) => {
        for (const seat of [null, ...Array.from({ length: n }, (_, i) => i)]){
          const json = JSON.stringify(m.view(seat));
          assert.ok(!json.includes(JSON.stringify(future).slice(1, -1)), `${quando}: le lettere future non escono`);
          assert.ok(!/"lettere"/.test(json));
          for (let i = 0; i < n; i++) for (const p of segrete[i]){
            if (i === seat) continue;
            assert.ok(!json.includes(p), `${quando}, in ${n}: la vista di ${seat ?? 'TV'} contiene «${p}» del posto ${i}`);
          }
        }
      };
      for (let i = 1; i < n; i++){ m.act(i, { type: 'scrivi', parole: segrete[i] }); controlla('si scrive'); }
      assert.deepEqual(m.view(1).mie, segrete[1], 'le proprie sì');
      m.act(0, { type: 'finito', parole: segrete[0] });
      controlla('manche chiusa, non tutti hanno consegnato');
      for (let i = 1; i < n - 1; i++) m.act(i, { type: 'consegna', parole: segrete[i] });
      if (n > 2) controlla('manca l’ultimo');
      m.act(n - 1, { type: 'consegna', parole: segrete[n - 1] });
      // confronto: si aprono una categoria alla volta, uguali per tutti (TV compresa)
      for (let c = 0; c < m.state().cats.length; c++){
        for (const seat of [null, 0, n - 1]){
          const json = JSON.stringify(m.view(seat));
          for (let i = 0; i < n; i++) m.state().cats.forEach((_, k) => {
            const dentro = json.includes(segrete[i][k]);
            if (k <= c) assert.ok(dentro, 'la categoria aperta si vede');
            else if (i !== seat) assert.ok(!dentro, `categoria ${k} non ancora aperta: «${segrete[i][k]}» non esce`);
          });
          assert.ok(!json.includes(JSON.stringify(future).slice(1, -1)) || !future.length);
        }
        m.act(0, { type: 'avanti' });
      }
    }
    assert.ok(m.status().over);
  }
});

test('nomi-cose-citta: fine dopo l’ultima manche, classifica e pari; lo stato è JSON; il rigioco rifà la partita', () => {
  const m = nuova(3, { manche: 3, categorie: 3 });
  for (let k = 0; k < 3; k++){
    assert.equal(m.view(null).manche, k + 1);
    consegna(m, [parole(m, 0), k === 0 ? parole(m, 1) : vuote(m), vuote(m)]);
    if (k === 1) m.act(1, { type: 'segna', cat: 0, seat: 0 });
    assert.equal(JSON.stringify(m.state()), JSON.stringify(JSON.parse(JSON.stringify(m.state()))));
    chiudi(m);
  }
  const r = m.status();
  assert.ok(r.over);
  assert.deepEqual(r.result.punti, [30 + 60 + 60, 30, 0]);
  assert.deepEqual(r.result.ranking, [0, 1, 2]);
  assert.deepEqual(r.result.winners, [0]);
  assert.equal(r.result.draw, false);
  assert.equal(r.result.manche.length, 3);
  assert.throws(() => m.act(0, { type: 'avanti' }), (e) => e.code === 'finita');
  assert.throws(() => m.act(0, { type: 'scrivi', parole: ['', '', ''] }), (e) => e.code === 'finita');
  const snap = m.snapshot();
  const again = replay(game, { seats: 3, options: snap.options, seed: SEED, log: JSON.parse(JSON.stringify(snap.log)) });
  assert.deepEqual(again.state(), m.state());
  assert.deepEqual(again.status(), m.status());
  for (const seat of [null, 0, 1, 2]) assert.deepEqual(again.view(seat), m.view(seat));
  // un registro con una parola cambiata non rifà lo stesso risultato
  const altro = JSON.parse(JSON.stringify(snap.log));
  altro.find(([, a]) => a.type === 'finito')[1].parole[0] = `${m.state().lettere[0]}xxa0`.replace('a0', 'b0');
  assert.notDeepEqual(replay(game, { seats: 3, options: snap.options, seed: SEED, log: altro }).status().result, r.result);
  // pari: nessuno scrive niente
  const p = nuova(2, { manche: 3, categorie: 3 });
  while (!p.status().over) p.act(0, { type: 'avanti' });
  assert.deepEqual(p.status().result.winners, [0, 1]);
  assert.equal(p.status().result.draw, true);
});

test('nomi-cose-citta: partite a caso con le mosse elencate (valide così come sono) e parole a caso: sempre fino in fondo', () => {
  for (let k = 0; k < 25; k++){
    const rnd = createRng(seedOf(100 + k)), n = 2 + rnd.int(6);
    const m = nuova(n, { manche: 3, categorie: [3, 5, 7][rnd.int(3)] }, seedOf(k));
    let guard = 0;
    while (!m.status().over){
      const seat = rnd.int(n), legal = m.legal(seat);
      assert.ok(legal.length, 'tutti hanno sempre una mossa');
      let a = legal[rnd.int(legal.length)];
      if (a.type === 'avanti' && m.state().phase !== 'confronto' && rnd.next() < 0.7) continue;
      if (a.parole && rnd.next() < 0.8) a = { type: a.type === 'finito' ? 'scrivi' : a.type, parole: a.parole.map(() => (rnd.next() < 0.3 ? '' : `${rnd.next() < 0.8 ? lettera(m) : 'Z'}${'abc'[rnd.int(3)]}`)) };
      m.act(seat, a);
      const tot = m.state().punti.reduce((x, y) => x + y, 0);
      assert.equal(tot % 5, 0);
      assert.ok(++guard < 4000, 'la partita non finisce');
    }
    const r = m.status().result;
    assert.equal(r.punti.reduce((x, y) => x + y, 0), r.manche.reduce((t, x) => t + x.punti.reduce((a, b) => a + b, 0), 0));
    assert.deepEqual(replay(game, { ...m.snapshot() }).state(), m.state());
  }
});

test('nomi-cose-citta: al tavolo «avanti» la fa il capotavola; le parole arrivano solo alla propria vista', async () => {
  const table = createTable('ABCDE', 1000), atts = [];
  const online = () => new Set(table.members.map((x) => x.id));
  for (const name of ['Anna', 'Bruno', 'Carla']){ const att = { role: 'p' }; await handle(table, att, { t: 'ciao', name, key: `chiave-di-${name}`.padEnd(24, 'x') }, { games, now: 2000 }); atts.push(att); }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game: 'nomi-cose-citta', options: { manche: 3, categorie: 3 } }, { games, now: 2000 })).ok);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: online() });
  for (const att of atts){ const imp = stateFor(table, att, { games, online: online() }).table.mescola?.impronta; if (imp) await handle(table, att, { t: 'numero', impronta: imp, numero: 'a'.repeat(32) }, { games, now: 2000, online: online() }); }
  assert.equal(table.phase, 'partita');
  const di = (att) => stateFor(table, att, { games, online: online() });
  const posto = (att) => di(att).me.seat;
  const capo = atts.find((a) => di(a).me.capo), altri = atts.filter((a) => a !== capo);
  assert.ok(di(capo).legal.some((a) => a.type === 'avanti'), 'il capotavola può fermare la manche');
  for (const a of altri) assert.ok(!di(a).legal.some((x) => x.type === 'avanti'), 'gli altri no');
  const L = di(capo).view.lettera;
  const mossa = (att, action) => handle(table, att, { t: 'mossa', action }, { games, now: 3000, online: online() });
  assert.ok((await mossa(altri[0], { type: 'scrivi', parole: [`${L}segretissima`, '', ''] })).ok);
  assert.deepEqual(di(altri[0]).view.mie, [`${L}segretissima`, '', '']);
  for (const att of [capo, altri[1], { role: 'tv' }]) assert.ok(!JSON.stringify(di(att)).includes('segretissima'), 'né agli altri né alla TV');
  const r = await mossa(altri[0], { type: 'avanti' });
  assert.equal(r.ok, false);
  const lungo = await mossa(altri[0], { type: 'scrivi', parole: ['x'.repeat(25), '', ''] });
  assert.equal(lungo.ok, false);
  assert.ok((await mossa(altri[1], { type: 'finito', parole: [`${L}a`, `${L}b`, `${L}c`] })).ok);
  assert.ok((await mossa(altri[0], { type: 'consegna', parole: [`${L}segretissima`, `${L}x`, ''] })).ok);
  assert.equal(di(capo).view.phase, 'consegna', 'il capotavola non ha consegnato');
  assert.ok(!JSON.stringify(di(capo)).includes('segretissima'));
  assert.ok((await mossa(capo, { type: 'avanti' })).ok, 'il capotavola non aspetta');
  assert.equal(di(capo).view.phase, 'confronto');
  assert.ok(JSON.stringify(di({ role: 'tv' })).includes('segretissima'), 'nel confronto le parole si vedono');
  assert.ok((await mossa(capo, { type: 'segna', cat: 0, seat: posto(altri[0]) })).ok);
  assert.deepEqual(di(altri[0]).view.confronto[0][posto(altri[0])].no, [posto(capo)]);
});

// ---------- interfaccia ----------
/** Una radice finta con i campi: quello che l'interfaccia legge dal telefono. */
const radice = (valori) => ({ querySelector: (sel) => { const c = Number(sel.match(/data-campo="(\d+)"/)?.[1]); return valori[c] === undefined ? null : { value: valori[c] }; } });

test('nomi-cose-citta, interfaccia: un campo per categoria con il limite di caratteri; «Finito» manda le parole dei campi', () => {
  const m = nuova(3);
  const L = lettera(m);
  const h = ui.hand(st(m, 1), null);
  assert.equal((h.match(/<input /g) || []).length, 5);
  assert.equal((h.match(new RegExp(`maxlength="${MAX}"`, 'g')) || []).length, 5);
  for (let c = 0; c < 5; c++) assert.match(h, new RegExp(`id="nc-1-${c}" data-campo="${c}"`));
  for (const nome of ['Nomi', 'Cose', 'Città', 'Animali', 'Frutta']) assert.ok(h.includes(`>${nome}</span>`), nome);
  assert.match(h, /data-act="finito"/);
  assert.equal((h.match(/class="momento[ "]/g) || []).length, 1);
  assert.ok(!h.includes('data-act="stop"'), 'solo il capotavola ferma la manche');
  // sul tavolo la lettera, mai un campo
  const t = ui.table(st(m, null));
  assert.match(t, new RegExp(`aria-label="Lettera ${L}">(?:<span[^>]*>)?${L}<`));   // la lettera può saltare fuori (figurine.js, unaVolta)
  assert.ok(!t.includes('<input'));
  // lasciare un campo: tutte le parole scritte vanno al tavolo (solo se sono cambiate)
  const scritte = [`${L}nna`, '', `${L}ncona`, '', ''];
  assert.deepEqual(ui.campo(st(m, 1), radice(scritte)), { type: 'scrivi', parole: scritte });
  m.act(1, ui.campo(st(m, 1), radice(scritte)));
  assert.equal(ui.campo(st(m, 1), radice(scritte)), null, 'niente di nuovo: nessuna mossa');
  assert.match(ui.hand(st(m, 1), null), new RegExp(`value="${L}ncona"`));
  // un testo più lungo del campo non parte mai più lungo di MAX
  assert.equal(ui.campo(st(m, 1), radice(['y'.repeat(60), '', '', '', ''])).parole[0].length, MAX);
  // «Finito»: la mossa con le parole dei campi (anche quella ancora non mandata)
  const tutte = parole(m, 1);
  const fin = ui.act(st(m, 1), 'finito', null, radice(tutte));
  assert.deepEqual(fin, { action: { type: 'finito', parole: tutte }, sel: null });
  // senza campi (pagina appena ricaricata) valgono le parole che il tavolo ha già
  assert.deepEqual(ui.act(st(m, 1), 'finito', null, null).action.parole, scritte);
  // il capotavola: «Stop» chiede conferma, poi «Ferma» manda avanti
  const capo = ui.hand(st(m, 0), null);
  assert.match(capo, /data-act="stop"/);
  assert.deepEqual(ui.act(st(m, 0), 'stop', null, null), { sel: 'stop' });
  assert.equal(ui.keep(st(m, 0), 'stop'), 'stop');
  assert.equal(ui.keep(st(m, 1), 'stop'), null);
  const conferma = ui.hand(st(m, 0), 'stop');
  assert.match(conferma, /data-act="avanti">Ferma</);
  assert.equal((conferma.match(/<input /g) || []).length, 5, 'i campi restano: il testo non si perde');
  assert.deepEqual(ui.act(st(m, 0), 'annulla', 'stop', null), { sel: null });
  assert.deepEqual(ui.act(st(m, 0), 'avanti', 'stop', null), { action: { type: 'avanti' }, sel: null });
});

test('nomi-cose-citta, interfaccia: a manche chiusa le parole dei campi partono da sole, una volta', () => {
  const m = nuova(3);
  const L = lettera(m);
  assert.deepEqual(ui.dopo(st(m, 1), radice([])), [], 'finché si scrive non parte niente');
  m.act(1, { type: 'scrivi', parole: [`${L}a`, '', '', '', ''] });
  m.act(0, { type: 'finito', parole: parole(m, 0) });
  const h = ui.hand(st(m, 1), null);
  assert.equal((h.match(/<input [^>]* readonly>/g) || []).length, 5, 'i campi restano (fermi): da lì si leggono le parole');
  assert.match(h, /Stop! Ha finito Anna/);
  const campi = [`${L}a`, `${L}stavo scrivendo`, '', '', ''];
  const mosse = ui.dopo(st(m, 1), radice(campi));
  assert.deepEqual(mosse, [{ type: 'consegna', parole: campi }], 'anche la parola che non era ancora al tavolo');
  assert.deepEqual(ui.dopo(st(m, 1), radice(campi)), [], 'non due volte');
  assert.deepEqual(ui.dopo(st(m, 0), radice(campi)), [], 'chi ha detto «Finito» ha già consegnato');
  assert.deepEqual(ui.dopo(st(m, null), radice(campi)), [], 'la TV non manda niente');
  m.act(1, mosse[0]);
  assert.deepEqual(m.state().parole[1], campi);
  assert.ok(!ui.hand(st(m, 1), null).includes('<input'), 'consegnato: le parole scritte, senza campi');
  // la manche dopo ha campi nuovi (un altro id): il testo di prima non resta
  m.act(2, { type: 'consegna', parole: vuote(m) });
  chiudi(m);
  assert.match(ui.hand(st(m, 1), null), /id="nc-2-0"/);
});

test('nomi-cose-citta, interfaccia: le parole e i nomi degli altri passano sempre da esc()', () => {
  const m = nuova(3, { categorie: 3 });
  consegna(m, [parole(m, 0), parole(m, 1), parole(m, 2)]);
  const cattiva = '<img src=x onerror=alert(1)>"\'&';
  // il motore pulisce già il testo; qui si mette a forza nella vista per provare l'interfaccia da sola
  const con = (seat) => { const s = st(m, seat, { nomi: ['<b>Anna</b>', 'Bruno', 'Carla'] }); s.view = JSON.parse(JSON.stringify(s.view)); s.view.confronto[0][2].testo = cattiva; if (s.view.mie) s.view.mie[0] = cattiva; return s; };
  for (const html of [ui.table(con(null)), ui.table(con(0)), ui.hand(con(0), null), ui.hand(con(2), null), ui.moment(con(null))]){
    assert.ok(!html.includes('<img'), 'niente tag dal testo di un giocatore');
    assert.ok(!html.includes('<b>Anna'), 'niente tag dal nome');
    assert.ok(!/onerror=alert\(1\)>"/.test(html));
  }
  assert.ok(ui.table(con(null)).includes('&lt;img src=x onerror=alert(1)&gt;&quot;&#39;&amp;'));
  // anche nei propri campi (attributo value)
  const s = st(nuova(2), 0); s.view = { ...s.view, mie: [cattiva, '', '', '', ''] };
  assert.ok(ui.hand(s, null).includes('value="&lt;img src=x onerror=alert(1)&gt;&quot;&#39;&amp;"'));
  // nel file dell'interfaccia ogni testo di un giocatore è dentro esc() o who()
  const src = readFileSync(new URL('../../games/nomi-cose-citta/ui.js', import.meta.url), 'utf8');
  for (const [, pezzo] of src.matchAll(/\$\{([^{}]*\b(?:testo|mie\[c\])\b[^{}]*)\}/g)) assert.match(pezzo, /esc\(|statoVoce\(|voceStato\(|\.length|\? /, `fuori da esc(): ${pezzo}`);
});

test('nomi-cose-citta, interfaccia: nel confronto un tocco segna «non vale»; la classifica e la fine', () => {
  const m = nuova(3, { manche: 3, categorie: 3 });
  const L = lettera(m);
  consegna(m, [[`${L}uno`, `${L}a`, `${L}z`], [`${L}due`, `${L}b`, ''], ['', `${L}c`, '']]);
  const h0 = ui.hand(st(m, 0), null);
  assert.match(h0, /data-act="segna:1" aria-pressed="false"/);
  assert.ok(!h0.includes('data-act="segna:0"') && !h0.includes('data-act="segna:2"'), 'non la propria, non la vuota');
  assert.match(h0, />Avanti</);
  assert.ok(!ui.hand(st(m, 1), null).includes('data-act="avanti"'), 'avanti solo al capotavola');
  assert.deepEqual(ui.act(st(m, 0), 'segna:1', null, null), { action: { type: 'segna', cat: 0, seat: 1 }, sel: null });
  assert.equal(ui.act(st(m, 0), 'segna:2', null, null), null);
  m.act(0, { type: 'segna', cat: 0, seat: 1 });
  m.act(2, { type: 'segna', cat: 0, seat: 1 });
  assert.match(ui.hand(st(m, 0), null), /data-act="segna:1" aria-pressed="true"/);
  const tv = ui.table(st(m, null));
  assert.match(tv, /nc-voce nc-annullata/);
  assert.match(tv, /Non vale/);
  assert.match(tv, /\+20/);
  assert.match(tv, /class="nc-classifica/);
  assert.match(tv, />Nomi</);
  assert.ok(!tv.includes(`${L}a<`), 'la categoria dopo non è ancora sul tavolo');
  m.act(0, { type: 'avanti' }); m.act(0, { type: 'avanti' });
  assert.match(ui.hand(st(m, 0), null), />Prossima lettera</);
  chiudi(m);
  for (let k = 0; k < 2; k++){ m.act(0, { type: 'avanti' }); m.act(0, { type: 'avanti' }); if (k === 1){ m.act(0, { type: 'avanti' }); m.act(0, { type: 'avanti' }); assert.match(ui.hand(st(m, 0), null), />Classifica</); } chiudi(m); }
  assert.ok(m.status().over);
  const fine = ui.result(st(m, 0));
  assert.match(fine, /<h2 class="fine-titolo">Hai vinto<\/h2>/);
  assert.match(ui.result(st(m, 1)), /Vince Anna/);
  assert.equal((fine.match(/<li/g) || []).length, 3);
  assert.equal((fine.match(/class="vince mio"/g) || []).length, 1);
});

// La regia della TV (13-movimento-e-feedback §5).
/** I segni delle scene in un pezzo di HTML: { k, livello, titolo, sotto, figura }. */
const segniDi = (html) => [...String(html).matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = (n) => a.match(new RegExp(`data-${n}="([^"]*)"`))?.[1] ?? '';
  return { k: at('k').replace(/^scena-/, ''), livello: Number(at('livello')), titolo: at('titolo'), sotto: at('sotto'), figura: at('figura') };
});
const senzaPedine = (h) => String(h).replace(/<span class="pedina[^>]*>[^<]*<\/span>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

test('nomi-cose-citta, TV: «Stop!» è una targa (livello 3) con chi ha finito, fuori dalla testa; il momento conta chi manca', () => {
  const m = nuova(4, { categorie: 3 });
  const tv0 = ui.table(st(m, null));
  assert.deepEqual(segniDi(tv0), [], 'alla prima manche, mentre si scrive: nessuna scena');
  assert.equal(ui.moment(st(m, null)), 'Una parola per categoria');
  m.act(1, { type: 'finito', parole: parole(m, 1) });
  const tv = ui.table(st(m, null));
  assert.deepEqual(segniDi(tv), [{ k: 'nc-stop-1', livello: 3, titolo: 'Stop!', sotto: 'Ha finito Bruno', figura: 'stop' }]);
  const testa = tv.match(/<div class="nc-testa">[\s\S]*?<\/div><p class="nc-categorie"[\s\S]*?<\/p><\/div>/)[0];
  assert.ok(!testa.includes('scena-segno'), 'il segno non sta nella testa, accanto alla lettera');
  assert.match(tv, /^<div class="nc nc-f-consegna[^"]*"><i class="scena-segno"/);
  assert.match(tv, /<div class="nc-lettera" data-evita role="img"/, 'le scene non coprono la lettera');
  assert.equal(ui.moment(st(m, null)), 'Si consegna <small>mancano 3</small>');
  m.act(0, { type: 'consegna', parole: vuote(m) });
  m.act(2, { type: 'consegna', parole: vuote(m) });
  assert.equal(ui.moment(st(m, null)), 'Si consegna <small>manca 1</small>');
  // fermata dal capotavola: «Stop!» senza nome
  const f = nuova(3, { categorie: 3 });
  f.act(0, { type: 'avanti' });
  assert.deepEqual(segniDi(ui.table(st(f, null))).map((s) => [s.titolo, s.livello, s.sotto]), [['Stop!', 3, '']]);
  assert.equal(ui.moment(st(f, null)), 'Si consegna <small>mancano 3</small>');
});

test('nomi-cose-citta, TV: nel confronto le schede in ordine di esito (20, 10, 5, poi le nulle) con il perché dei punti', () => {
  const m = nuova(5, { categorie: 3 });
  const L = lettera(m);
  // Nomi: Anna sola con la sua (10), Bruno e Carla uguali (5), Dario vuota, Elena con un'altra iniziale
  // Cose: solo Anna ha una parola valida (20)
  const altra = L === 'A' ? 'B' : 'A';
  consegna(m, [[`${L}nna`, `${L}osa`, `${L}itta`], [`${L}ari`, '', ''], [`${L}ARI`, '', ''], ['', '', ''], [`${altra}ltro`, '', '']]);
  const tv = ui.table(st(m, null));
  const ordine = [...tv.matchAll(/<li class="nc-voce nc-(\w+)" aria-label="(\w+): ([^"]*)"/g)].map(([, stato, nome, voce]) => [nome, stato, voce]);
  assert.deepEqual(ordine.map(([n]) => n), ['Anna', 'Bruno', 'Carla', 'Elena', 'Dario']);
  assert.deepEqual(ordine.map(([, s]) => s), ['vale', 'vale', 'vale', 'iniziale', 'vuota']);
  assert.match(ordine[0][2], /10 punti, diversa$/);
  assert.match(ordine[1][2], /5 punti, uguale$/);
  const esiti = [...tv.matchAll(/<span class="nc-esito">([\s\S]*?)<\/span><\/li>/g)].map(([, e]) => senzaPedine(e));
  assert.deepEqual(esiti.slice(0, 3), ['+10 diversa', '+5 uguale', '+5 uguale']);
  assert.ok(!/nc-perche/.test(esiti.slice(3).join('')), 'le nulle non hanno un perché dei punti');
  assert.deepEqual(PERCHE, { 20: 'l’unica valida', 10: 'diversa', 5: 'uguale' });
  // la categoria dopo: il titolo salta una volta (chiave per manche e categoria); 20 «l’unica valida»
  assert.match(tv, /<h3 class="nc-categoria"><span class="anima-una au-salta" data-anima="nc-cat-1-0"[^>]*>Nomi<\/span><\/h3>/);
  m.act(0, { type: 'avanti' });
  const tv2 = ui.table(st(m, null));
  assert.match(tv2, /data-anima="nc-cat-1-1"[^>]*>Cose</);
  assert.match(tv2, /<b class="nc-punti">\+20<\/b><span class="nc-perche">l’unica valida<\/span>/);
  assert.match(tv2.match(/<li class="nc-voce[\s\S]*?<\/li>/)[0], /aria-label="Anna: [^"]*20 punti, l’unica valida"/, 'in testa');
  assert.deepEqual(ordineEsito([{ stato: 'vuota', punti: 0 }, { stato: 'vale', punti: 5 }, { stato: 'annullata', punti: 0 }, { stato: 'vale', punti: 20 }]), [3, 1, 2, 0]);
});

test('nomi-cose-citta, TV: la parola annullata dal voto ha «Non vale» (livello 2) sulla sua scheda e va in fondo alle valide', () => {
  const m = nuova(3, { categorie: 3 });
  const L = lettera(m);
  consegna(m, [[`${L}uno`, `${L}a`, `${L}b`], [`${L}due`, '', ''], [`${L}tre`, '', '']]);
  assert.deepEqual(segniDi(ui.table(st(m, null))), []);
  m.act(1, { type: 'segna', cat: 0, seat: 0 });
  assert.deepEqual(segniDi(ui.table(st(m, null))), [], 'un no solo non basta: niente');
  m.act(2, { type: 'segna', cat: 0, seat: 0 });
  const tv = ui.table(st(m, null));
  assert.deepEqual(segniDi(tv), [{ k: 'nc-nonvale-1-0-0', livello: 2, titolo: 'Non vale', sotto: 'Anna', figura: '' }]);
  const voci = [...tv.matchAll(/<li class="nc-voce nc-(\w+)" aria-label="(\w+)[^"]*">([\s\S]*?)<\/li>/g)];
  assert.deepEqual(voci.map(([, s, n]) => [n, s]), [['Bruno', 'vale'], ['Carla', 'vale'], ['Anna', 'annullata']]);
  assert.match(voci[2][3], /^<i class="scena-segno"/, 'il segno sta sulla scheda annullata');
});

test('nomi-cose-citta, TV: all’ultima categoria la classifica breve con i punti della manche; il momento dice chi va avanti', () => {
  const m = nuova(7, { categorie: 3, manche: 3 });
  const L = lettera(m);
  // Nomi: tutti diverse (10 a testa); Cose: Anna e Bruno (10); Città: Anna e G6 (10)
  const righe = Array.from({ length: 7 }, (_, s) => [`${L}x${s}`, s < 2 ? `${L}y${s}` : '', s === 0 || s === 6 ? `${L}z${s}` : '']);
  consegna(m, righe);
  assert.equal(ui.moment(st(m, null)), 'Non vale? Toccala sul telefono');
  assert.ok(!/nc-breve/.test(ui.table(st(m, null))));
  m.act(0, { type: 'avanti' }); m.act(0, { type: 'avanti' });
  const tv = ui.table(st(m, null));
  assert.match(tv, /<div class="nc nc-f-confronto[^"]* nc-ultima">/);
  const cl = tv.match(/<ol class="nc-classifica nc-breve" aria-label="Classifica">([\s\S]*?)<\/ol>/)[1];
  const voci = [...cl.matchAll(/<li aria-label="([^"]*)">/g)].map(([, a]) => a);
  assert.equal(voci.length, 5, 'i primi 5');
  // Anna 30; Bruno e G6 20 (a pari punti, l'ordine dei posti); gli altri 10
  assert.deepEqual(voci, ['Anna: 30 punti, 30 punti in questa manche', 'Bruno: 20 punti, 20 punti in questa manche',
    'G6: 20 punti, 20 punti in questa manche', 'Carla: 10 punti, 10 punti in questa manche', 'Dario: 10 punti, 10 punti in questa manche']);
  assert.match(cl, /<span class="nc-manche-punti" aria-hidden="true">\+30<\/span><b aria-hidden="true">30<\/b>/);
  const mom = ui.moment(st(m, null));
  assert.match(mom, /^<span class="chi-fa"><svg[^>]*data-ico="corona"/);
  assert.equal(senzaPedine(mom), 'Prossima lettera: decide Anna');
  // all'ultima manche il pulsante dice «Classifica», e così il momento
  const tutte = () => Array.from({ length: 7 }, (_, s) => parole(m, s));
  chiudi(m);
  consegna(m, tutte()); chiudi(m);
  consegna(m, tutte()); m.act(0, { type: 'avanti' }); m.act(0, { type: 'avanti' });
  assert.equal(m.view(null).manche, 3);
  assert.match(ui.table(st(m, null)), /nc-breve/);
  assert.equal(senzaPedine(ui.moment(st(m, null))), 'Classifica: decide Anna');
});

test('nomi-cose-citta, TV: una manche nuova ha «Manche 2» o «Ultima manche» (livello 2) finché nessuno ha scritto', () => {
  const m = nuova(3, { categorie: 3, manche: 3 });
  assert.deepEqual(segniDi(ui.table(st(m, null))), [], 'la prima manche no: c’è la lettera che salta');
  consegna(m, [parole(m, 0), parole(m, 1), parole(m, 2)]);
  chiudi(m);
  assert.equal(m.view(null).manche, 2);
  let tv = ui.table(st(m, null));
  assert.deepEqual(segniDi(tv), [{ k: 'nc-manche-2', livello: 2, titolo: 'Manche 2', sotto: '', figura: '' }]);
  assert.match(tv, /<div class="nc-testa"><i class="scena-segno"/, 'accanto alla lettera che salta');
  assert.match(tv, /<p class="nc-categorie" data-evita>/, 'le scene non coprono le categorie');
  m.act(2, { type: 'scrivi', parole: [`${lettera(m)}a`, '', ''] });
  assert.deepEqual(segniDi(ui.table(st(m, null))), [], 'qualcuno ha scritto: non è più l’ultima cosa successa');
  consegna(m, [parole(m, 0), parole(m, 1), parole(m, 2)]);
  chiudi(m);
  tv = ui.table(st(m, null));
  assert.deepEqual(segniDi(tv).map((s) => [s.k, s.titolo]), [['nc-manche-3', 'Ultima manche']]);
});

test('nomi-cose-citta, telefono: fra l’ultima casella e «Finito» almeno 8 px, fuori dalla zona che scorre', () => {
  const css = readFileSync(new URL('../../games/nomi-cose-citta/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.tel\.gioco-nomi-cose-citta \.tel-mano > \.nc-campi \{ margin-bottom: var\(--spazio-1\); \}/);
  const tokens = readFileSync(new URL('../../apps/hub/src/tokens.css', import.meta.url), 'utf8');
  assert.match(tokens, /--spazio-1: \.5rem;/, '8 px');
  // e nella mano i campi vengono subito prima della barra con «Finito»
  const h = ui.hand(st(nuova(3), 1), null);
  assert.match(h, /<\/label><\/div><div class="barra-azioni"><button class="btn" type="button" data-act="finito">/);
  assert.doesNotMatch(css, /animation|@keyframes|:has\(|color-mix|\.tel\.compatto/);
});

test('nomi-cose-citta: nessuna parola di denaro e nessun marchio nei testi', () => {
  for (const f of ['rules.js', 'ui.js']){
    const src = readFileSync(new URL(`../../games/nomi-cose-citta/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /soldi|scommess|vincit|montepremi/i, f);
    assert.doesNotMatch(src, /scattergories|saltinmente|categories game/i, f);
  }
});
