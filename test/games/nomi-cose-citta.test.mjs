// Nomi, cose, città: regole (lettere, conto finale, punti della fonte, lettura, contestazioni), testo libero (pulizia,
// lunghezza, confronto senza accenti), viste senza le parole non ancora lette, tempi tenuti dal tavolo, rigioco,
// interfaccia (esc sulle parole, salvataggio mentre si scrive).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game, { LETTERE, MAX, CATEGORIE, PUNTI, TEMPI, TETTO, pulisci, chiave, quasi, giudica, passoLettura } from '../../games/nomi-cose-citta/rules.js';
import ui, { PERCHE, SALVA, altezzaParola, grandeScheda, salvaCampi, ascoltaCampi } from '../../games/nomi-cose-citta/ui.js';
import { createMatch, replay, RuleError, validateGame, seatsAllowed } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { createTable, handle, presence, stateFor, tick, wakeAt } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';
import { conParole } from '../../services/parole/src/guarda.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const TEMPO = { type: 'tempo' };
/** Una partita appena cominciata: la lettera non è ancora uscita. */
const chiusa = (seats = 3, options = {}, seed = SEED) => createMatch(game, { seats, options, seed });
/** Una partita in cui si scrive già. */
const nuova = (...a) => { const m = chiusa(...a); m.act(0, TEMPO); return m; };
/** La stessa, con una lettera scelta (per usare parole vere). */
function con(l, seats, options = {}){
  for (let k = 0; ; k++){ const m = chiusa(seats, options, seedOf(k)); if (lettera(m) === l){ m.act(0, TEMPO); return m; } }
}
const lettera = (m) => m.state().lettere[m.state().manche];
const posti = (m) => Array.from({ length: m.seats }, (_, i) => i);
/** Parole diverse per ogni posto, tutte con la lettera della manche. */
const parole = (m, seat, fine = '') => m.state().cats.map((_, c) => `${lettera(m)}${'abcdefghijklmnopqrst'[seat].repeat(3)}${c}${fine}`);
const vuote = (m) => m.state().cats.map(() => '');
/** Tutti dicono «Non so altro» con le parole date: si arriva al confronto. */
function consegna(m, righe){
  righe.forEach((p, i) => m.act(i, { type: 'basta', parole: p }));
  assert.equal(m.state().phase, 'confronto');
}
const leggi = (m, seat = 0) => m.act(seat, { type: 'leggi', k: m.state().k });
/** Va avanti fino a una categoria e un atto. */
function fino(m, cat, atto = 'contesta'){ for (let g = 0; !(m.state().phase === 'confronto' && m.state().cat === cat && m.state().atto === atto); g++){ assert.ok(g < 200); leggi(m); } }
/** Chiude il confronto della manche; se non è finita la partita, fa uscire la lettera dopo. */
function chiudi(m){ for (let g = 0; m.state().phase === 'confronto'; g++){ assert.ok(g < 300); leggi(m); } if (m.state().phase === 'lettera') m.act(0, TEMPO); }
const st = (m, seat, { nomi = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena'], tv = 1, orologio } = {}) => ({
  table: { code: 'ABCDE', phase: m.status().over ? 'fine' : 'partita', played: 0, game: game.id, options: m.options, tv, ...(orologio ? { orologio: { ...orologio } } : {}),
    members: posti(m).map((i) => ({ id: `g${i}`, name: nomi[i] || `G${i}`, bot: null, on: true, seat: i })) },
  me: seat == null ? null : { id: `g${seat}`, name: nomi[seat], seat, capo: seat === 0 },
  // come al tavolo (services/table, legalAt): «avanti» e «leggi» arrivano solo al capotavola, «tempo» a nessuno
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat).filter((a) => a.type !== 'tempo' && (!['avanti', 'leggi'].includes(a.type) || seat === 0)), status: m.status(),
});
const no = (m, seat, a, msg) => assert.throws(() => m.act(seat, a), (e) => e instanceof RuleError && (!msg || e.message === msg), JSON.stringify(a));

// ---------- il gioco e le opzioni ----------
test('nomi-cose-citta: contratto, giocatori da 2 a 20, opzioni, niente computer', () => {
  validateGame(game);
  assert.equal(game.name, 'Nomi, cose, città');
  assert.ok(!seatsAllowed(game, 1) && seatsAllowed(game, 2) && seatsAllowed(game, 20) && !seatsAllowed(game, 21));
  assert.equal(games['nomi-cose-citta'].bot, null);
  assert.deepEqual(game.options.manche.values, [3, 5, 7]);
  assert.deepEqual([game.options.conto.default, ...game.options.conto.values], [20, 20, 10, 30, 0]);
  assert.deepEqual(nuova(2).state().cats, ['nomi', 'cose', 'citta', 'animali', 'frutta']);
  assert.deepEqual(nuova(2, { categorie: 3 }).state().cats, ['nomi', 'cose', 'citta']);
  assert.deepEqual(nuova(2, { categorie: 7 }).state().cats, ['nomi', 'cose', 'citta', 'animali', 'frutta', 'mestieri', 'cibi']);
  assert.equal(CATEGORIE.frutta, 'Frutta e verdura');
  assert.equal(game.libere.scrivi.max, MAX);
  assert.equal(MAX, 24);
});

test('nomi-cose-citta: le categorie di Natale sono una scelta, spenta di base; chi non la accende gioca come sempre', () => {
  const di = nuova(2).state().cats, natale = nuova(2, { categorie: 'natale' }).state().cats;
  assert.deepEqual(natale.map((id) => CATEGORIE[id]), ['Nomi', 'Città', 'In tavola a Natale', 'Regali', 'Il regalo che nessuno vuole']);
  for (const id of ['tavola', 'regali', 'indesiderato']) assert.ok(!di.includes(id));
  assert.equal(game.options.categorie.default, 5);
  // nei testi non si dice che sia una tradizione
  assert.doesNotMatch(JSON.stringify(game.options), /tradizion/i);
  const m = nuova(2, { categorie: 'natale', manche: 3 });
  consegna(m, [parole(m, 0), parole(m, 1)]);
  chiudi(m);
  assert.deepEqual(m.state().punti, [50, 50], 'gli stessi punti');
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
  const m = nuova(2, { manche: 7, categorie: 3 }), uscite = [];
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
  // «quasi uguali»: una lettera sola di differenza
  for (const [a, b] of [['mela', 'mele'], ['ciliegia', 'ciliegie'], ['ciliega', 'ciliegia'], ['arancio', 'arancia']]) assert.ok(quasi(a, b) && quasi(b, a), `${a} ${b}`);
  for (const [a, b] of [['mela', 'mela'], ['mela', 'melone'], ['uva', 'pera'], ['io', 'ia'], ['cane', 'casa']]) assert.ok(!quasi(a, b), `${a} ${b}`);
});

// ---------- si scrive ----------
test('nomi-cose-citta: prima l’alfabeto corre: la lettera non è in nessuna vista e non si scrive', () => {
  const m = chiusa(3);
  assert.equal(m.state().phase, 'lettera');
  for (const seat of [null, 0, 1, 2]){
    const v = m.view(seat);
    assert.equal(v.lettera, null);
    assert.ok(!('lettere' in v));
  }
  assert.equal(JSON.stringify(m.view(1)), JSON.stringify(con0(m).view(1)), 'con un altro seme la vista è identica: niente la fa indovinare');
  no(m, 1, { type: 'scrivi', parole: vuote(m) }, 'La lettera non è ancora uscita.');
  assert.deepEqual(m.legal(1), []);
  const a = game.automatica(m.state());
  assert.deepEqual([a.seat, a.action, a.ms, a.fisso, a.conPersone], [0, TEMPO, TEMPI.prima, false, true], 'alla prima manche la TV presenta il gioco');
  // sugli schermi: l'alfabeto, sempre quello, senza la lettera
  assert.equal(ui.table(st(m, null)), ui.table(st(con0(m), null)));
  assert.match(ui.table(st(m, null)), /aria-label="Sta per uscire la lettera"/);
  assert.equal((ui.hand(st(m, 1), null).match(/<input [^>]* readonly>/g) || []).length, 5, 'i campi ci sono già, fermi');
  m.act(0, TEMPO);
  assert.equal(m.view(null).lettera, lettera(m));
});
function con0(m){ for (let k = 0; ; k++){ const x = chiusa(m.seats, {}, seedOf(k)); if (lettera(x) !== lettera(m)) return x; } }

test('nomi-cose-citta: scrivere tiene le parole pulite; «finito» vuole tutte le categorie con la lettera giusta', () => {
  const m = nuova(3), L = lettera(m), altra = LETTERE.find((x) => x !== L);
  assert.deepEqual(m.legal(1).map((a) => a.type), ['avanti', 'scrivi', 'basta']);
  m.act(1, { type: 'scrivi', parole: [`${L}nna<`, '', ` ${L}  b `, '', ''] });
  assert.deepEqual(m.view(1).mie, [`${L}nna`, '', `${L} b`, '', '']);
  assert.deepEqual(m.view(null).scritte, [0, 2, 0]);
  m.act(1, { type: 'scrivi', parole: [`${altra}zzz`, '', '', '', ''] });
  assert.deepEqual(m.view(1).sbagliate, [true, false, false, false, false]);
  assert.deepEqual(m.view(null).scritte, [0, 0, 0], 'la tacca si riempie solo con una parola buona');
  const quattro = [`${L}aa`, `${L}bb`, `${L}cc`, `${L}dd`], regola = `Ogni parola deve cominciare con la lettera ${L} e avere almeno 2 lettere.`;
  no(m, 1, { type: 'finito', parole: [...quattro, ''] }, 'Prima scrivi una parola per ogni categoria.');
  no(m, 1, { type: 'finito', parole: [...quattro, '!!!'] }, 'Prima scrivi una parola per ogni categoria.');
  no(m, 1, { type: 'finito', parole: [...quattro, `${altra}ee`] }, regola);
  no(m, 1, { type: 'scrivi', parole: ['a', 'b'] }, 'Serve una parola per ogni categoria.');
  no(m, 1, { type: 'scrivi', parole: ['x'.repeat(MAX + 1), '', '', '', ''] }, 'Questo testo non si può inviare.');
  no(m, 1, { type: 'scrivi', parole: [1, '', '', '', ''] }, 'Questo testo non si può inviare.');
  no(m, 1, { type: 'scrivi', parole: 'ciao' }, 'Questo testo non si può inviare.');
  no(m, 1, { type: 'scrivi', parole: ['a\nb', '', '', '', ''] }, 'Questo testo non si può inviare.');
  no(m, 1, { type: 'scrivi', parole: vuote(m), seat: 0 }, 'Questo testo non si può inviare.');
  no(m, 1, { type: 'consegna', parole: vuote(m) }, 'Ora non puoi consegnare le parole.');
  no(m, 1, { type: 'contesta', cat: 0, seat: 0 });
  no(m, 7, { type: 'scrivi', parole: vuote(m) });
  m.act(2, { type: 'scrivi', parole: parole(m, 2) });
  assert.ok(m.legal(2).some((a) => a.type === 'finito'), 'con tutte le parole buone «finito» è tra le mosse');
});

test('nomi-cose-citta: una lettera sola non basta: non riempie la tacca, non fa dire «Finito» e vale 0', () => {
  const m = nuova(2), L = lettera(m), una = m.state().cats.map(() => L);
  m.act(0, { type: 'scrivi', parole: una });
  assert.deepEqual(m.view(null).scritte, [0, 0]);
  assert.ok(!m.legal(0).some((a) => a.type === 'finito'));
  no(m, 0, { type: 'finito', parole: una });
  no(m, 0, { type: 'finito', parole: una.map((x) => `${x}.1`) }, `Ogni parola deve cominciare con la lettera ${L} e avere almeno 2 lettere.`);
  consegna(m, [una, [`${L}${L.toLowerCase()}`, `${L}à`, '', '', '']]);
  assert.deepEqual(giudica(m.state(), 0).map((v) => [v.stato, v.punti]), [['corta', 0], ['vale', 20]], 'due lettere bastano; la lettera sola non toglie i 20 punti all’altro');
  assert.deepEqual(giudica(m.state(), 1).map((v) => v.punti), [0, 20], 'la seconda lettera può essere accentata');
});

// ---------- il conto finale ----------
test('nomi-cose-citta: «Finito» fa partire il conto: gli altri scrivono ancora; chi è scollegato non perde le parole già salvate', () => {
  const m = nuova(3), L = lettera(m);
  m.act(2, { type: 'scrivi', parole: [`${L}salvata`, '', '', '', ''] });
  m.act(1, { type: 'finito', parole: parole(m, 1) });
  assert.equal(m.state().phase, 'consegna');
  assert.equal(m.view(null).primo, 1);
  const a = game.automatica(m.state());
  assert.deepEqual([a.seat, a.action, a.ms, a.fisso, a.conPersone, a.chiave], [0, TEMPO, 20000, true, true, 'conto-0']);
  no(m, 1, { type: 'scrivi', parole: vuote(m) }, 'Hai già finito.');
  m.act(0, { type: 'scrivi', parole: [`${L}ancora`, '', '', '', ''] });
  assert.deepEqual(m.view(0).mie, [`${L}ancora`, '', '', '', ''], 'nel conto si scrive ancora');
  assert.equal(game.automatica(m.state()).chiave, 'conto-0', 'chi scrive non fa ripartire il conto');
  m.act(0, TEMPO);
  assert.equal(m.state().phase, 'confronto');
  assert.deepEqual(giudica(m.state(), 0).map((v) => v.testo), [`${L}ancora`, parole(m, 1)[0], `${L}salvata`]);
  no(m, 0, { type: 'scrivi', parole: vuote(m) }, 'La manche è chiusa: ora non si scrive.');
  for (const [conto, ms] of [[10, 10000], [30, 30000]]){
    const x = nuova(2, { conto }); x.act(0, { type: 'finito', parole: parole(x, 0) });
    assert.equal(game.automatica(x.state()).ms, ms);
  }
});

test('nomi-cose-citta: «Non so altro»: quando sono tutti a posto si va al confronto senza aspettare; chi riscrive torna in gioco', () => {
  const m = nuova(3, { categorie: 3 }), L = lettera(m);
  m.act(0, { type: 'basta', parole: [`${L}uno`, '', ''] });
  m.act(1, { type: 'basta', parole: [`${L}due`, '', ''] });
  assert.deepEqual([m.state().phase, m.view(null).consegnato], ['scrivi', [true, true, false]], 'nessuno ha finito: il conto non parte');
  assert.equal(m.state().primo, null);
  m.act(1, { type: 'scrivi', parole: [`${L}due`, '', ''] });
  assert.deepEqual(m.view(null).consegnato, [true, true, false], 'le stesse parole non cambiano niente');
  m.act(1, { type: 'scrivi', parole: [`${L}due`, `${L}altra`, ''] });
  assert.deepEqual(m.view(null).consegnato, [true, false, false], 'ha trovato un’altra parola');
  m.act(1, { type: 'basta', parole: [`${L}due`, `${L}altra`, ''] });
  m.act(2, { type: 'finito', parole: parole(m, 2) });
  assert.equal(m.state().phase, 'confronto', 'chi finisce per ultimo non fa partire un conto inutile');
  // anche durante il conto si chiude prima
  const x = nuova(3, { categorie: 3 });
  x.act(0, { type: 'finito', parole: parole(x, 0) });
  x.act(1, { type: 'finito', parole: parole(x, 1) });
  assert.equal(x.state().primo, 0, 'il primo resta il primo');
  x.act(2, { type: 'basta', parole: vuote(x) });
  assert.equal(x.state().phase, 'confronto');
});

test('nomi-cose-citta: «Stop subito»: gli altri consegnano quello che hanno, il tavolo aspetta pochi secondi e va avanti', () => {
  const m = nuova(3, { conto: 0 }), L = lettera(m);
  m.act(1, { type: 'finito', parole: parole(m, 1) });
  no(m, 0, { type: 'scrivi', parole: vuote(m) }, 'La manche è chiusa: ora non si scrive.');
  no(m, 1, { type: 'consegna', parole: vuote(m) }, 'Hai già consegnato.');
  const a = game.automatica(m.state());
  assert.deepEqual([a.ms, a.fisso], [TEMPI.consegna, false], 'senza numero sullo schermo');
  m.act(0, { type: 'consegna', parole: [`${L}solo`, '', '', '', ''] });
  assert.equal(m.state().phase, 'consegna');
  m.act(2, { type: 'consegna', parole: parole(m, 2) });
  assert.equal(m.state().phase, 'confronto');
  // chi aveva detto «Non so altro» consegna lo stesso l'ultima parola che ha nel campo
  const x = nuova(3, { conto: 0 });
  x.act(0, { type: 'basta', parole: vuote(x) });
  x.act(1, { type: 'finito', parole: parole(x, 1) });
  assert.deepEqual(x.view(null).consegnato, [false, true, false]);
  x.act(0, TEMPO);
  assert.equal(x.state().phase, 'confronto', 'un telefono spento non ferma il tavolo');
});

test('nomi-cose-citta: «avanti» del capotavola fa partire il conto per tutti, poi lo chiude', () => {
  const m = nuova(3, { manche: 3, categorie: 3 }), L = lettera(m);
  m.act(1, { type: 'scrivi', parole: [`${L}aa`, '', ''] });
  m.act(0, { type: 'avanti' });
  assert.equal(m.view(null).primo, null);
  assert.equal(game.automatica(m.state()).ms, 20000, 'anche qui gli altri hanno il conto');
  m.act(2, { type: 'scrivi', parole: [`${L}bb`, '', ''] });
  m.act(0, { type: 'avanti' });
  assert.equal(m.state().phase, 'confronto');
  assert.deepEqual(giudica(m.state(), 0).map((v) => v.punti), [0, 10, 10], 'vale ciò che il tavolo aveva già');
  no(m, 0, { type: 'avanti' });
});

// ---------- i punti ----------
test('nomi-cose-citta: i punti della fonte: 10 unica, 5 doppia, 20 il solo della categoria, 0 vuota o con un’altra iniziale', () => {
  const m = nuova(3, { manche: 3 }), L = lettera(m), altra = LETTERE.find((x) => x !== L);
  consegna(m, [
    [`${L}mela`, `${L}uno`, `${L}solo`, `${L}tutti`, `${L}aa`],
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
  fino(m, 0);
  assert.deepEqual(m.view(null).parziali, [5, 5, 10]);
  assert.deepEqual(m.view(null).punti, [0, 0, 0], 'i punti vanno in classifica alla fine della manche');
  fino(m, 1);
  assert.deepEqual(m.view(null).parziali, [10, 15, 15]);
  chiudi(m);
  assert.deepEqual(m.state().punti, [55, 20, 20]);
  assert.deepEqual([m.state().phase, m.state().manche], ['scrivi', 1]);
  assert.deepEqual(m.state().parole, [vuote(m), vuote(m), vuote(m)], 'manche nuova: fogli bianchi');
  assert.deepEqual(m.view(0).storia, [{ lettera: L, punti: [55, 20, 20] }]);
});

// ---------- la lettura ----------
test('nomi-cose-citta: si legge una parola alla volta, in ordine di posto, quelle uguali insieme; i punti dopo l’ultima', () => {
  const m = con('M', 4, { categorie: 3 });
  consegna(m, [['Marco', 'Mano', ''], ['Maria', 'Mela', ''], ['MARCO', 'Muro', ''], ['Marta', 'Mare', '']]);
  assert.deepEqual([m.view(null).titolo, m.view(null).schede, m.view(null).vuoti], [true, [], null], 'prima il titolo da solo');
  assert.equal(m.view(null).cat, 0);
  const visti = [];
  for (leggi(m); m.state().atto === 'lettura'; leggi(m)){
    const v = m.view(null);
    assert.equal(v.ora.length, 1, 'una alla volta');
    visti.push(v.ora.map((k) => [v.schede[k].testi, v.schede[k].posti])[0]);
    assert.ok(v.schede.every((g) => g.punti === null), 'i punti non si anticipano');
    assert.deepEqual(v.parziali, [0, 0, 0, 0]);
  }
  assert.deepEqual(visti, [[['Marco'], [0, 2]], [['Maria'], [1]], [['Marta'], [3]]]);
  assert.deepEqual(m.view(null).schede.map((g) => g.punti), [5, 10, 10]);
  // una categoria vuota si salta con la sua frase, senza letture
  fino(m, 2);
  assert.deepEqual([m.view(null).schede, m.view(null).vuoti], [[], [0, 1, 2, 3]]);
  assert.equal(ui.moment(st(m, null)), 'Nessuno ha scritto niente');
  assert.equal(game.automatica(m.state()).ms, TEMPI.vuota);
});

test('nomi-cose-citta: «Avanti» va un passo alla volta: due tocchi insieme non saltano una parola', () => {
  const m = nuova(3, { categorie: 3 });
  consegna(m, [0, 1, 2].map((i) => parole(m, i)));
  const k = m.state().k;
  for (const seat of [0, 1, 2]) assert.ok(m.legal(seat).some((a) => a.type === 'leggi' && a.k === k));
  m.act(1, { type: 'leggi', k });
  assert.equal(m.state().passo, 0);
  const prima = JSON.stringify(m.state());
  m.act(2, { type: 'leggi', k });                    // il tocco dell'altro arriva subito dopo
  assert.equal(JSON.stringify(m.state()), prima, 'nessun effetto');
  // il tempo cambia chiave a ogni passo: riparte da capo
  const uno = game.automatica(m.state()).chiave; leggi(m);
  assert.notEqual(game.automatica(m.state()).chiave, uno);
});

test('nomi-cose-citta: il confronto di una manche dura al più un minuto e mezzo, anche in 20 con 7 categorie', () => {
  assert.equal(TETTO, 90000);
  for (const [n, categorie] of [[2, 5], [4, 5], [5, 5], [8, 5], [8, 7], [20, 3], [20, 7], [8, 'natale']]){
    const m = nuova(n, { categorie });
    consegna(m, posti(m).map((i) => parole(m, i)));
    let ms = 0, letture = 0, insieme = 0, minimo = Infinity;
    while (m.state().phase === 'confronto'){
      const a = game.automatica(m.state());
      ms += a.ms;
      if (m.state().atto === 'lettura' && !m.view(null).titolo){ letture++; minimo = Math.min(minimo, a.ms); insieme = Math.max(insieme, m.view(null).ora.length); }
      m.act(a.seat, a.action);
    }
    assert.ok(ms <= TETTO, `in ${n} con ${categorie}: ${ms} ms`);
    assert.ok(minimo >= TEMPI.passoMin, `in ${n} con ${categorie}: ogni lettura resta almeno 2,5 secondi (${minimo})`);
    if (n <= 5) assert.equal(insieme, 1, `in ${n} una parola alla volta`);
    if (n === 8 && categorie === 5) assert.equal(insieme, 2, 'in 8 con 5 categorie, tutte diverse: due alla volta');
  }
  assert.deepEqual(passoLettura(0, 5), { insieme: 1, quante: 0, ms: 0 });
});

// ---------- le contestazioni ----------
const vota = (m, seat, voto) => m.act(seat, { type: 'vota', voto });
test('nomi-cose-citta: contestare apre il voto; decide la maggioranza di chi ha votato entro il tempo; in parità la parola resta', () => {
  const apri = () => { const m = nuova(5, { categorie: 3 }); consegna(m, posti(m).map((i) => parole(m, i))); fino(m, 0); m.act(1, { type: 'contesta', cat: 0, seat: 0 }); return m; };
  let m = apri();
  assert.equal(m.state().atto, 'voto');
  assert.deepEqual(m.view(null).caso.voti, { 1: 'togli' }, 'chi contesta ha già votato');
  const a = game.automatica(m.state());
  assert.deepEqual([a.ms, a.fisso, a.conPersone], [TEMPI.voto, true, true]);
  const puo = (s) => m.legal(s).some((x) => x.type === 'vota');
  assert.deepEqual(posti(m).map(puo), [false, false, true, true, true], 'non vota chi l’ha scritta, né chi ha già votato');
  no(m, 0, { type: 'vota', voto: 'tieni' }); no(m, 1, { type: 'vota', voto: 'togli' }); no(m, 2, { type: 'vota', voto: 'boh' });
  no(m, 2, { type: 'contesta', cat: 0, seat: 3 }); no(m, 0, { type: 'leggi', k: m.state().k }, 'Prima si vota.');
  const prima = m.view(null).schede.map((g) => g.posti);
  vota(m, 2, 'togli'); vota(m, 3, 'tieni');
  m.act(0, TEMPO);                                    // il posto 4 è scollegato: non blocca
  assert.deepEqual([m.state().atto, m.view(null).caso.esito], ['verdetto', 'togli'], '2 a 1');
  leggi(m);
  assert.deepEqual(m.view(null).schede.map((g) => g.posti), prima, 'le schede restano al loro posto');
  assert.deepEqual(m.view(null).schede.map((g) => g.punti), [0, 10, 10, 10, 10]);
  assert.deepEqual(m.view(null).parziali, [0, 10, 10, 10, 10], 'i punti si rifanno');
  no(m, 3, { type: 'contesta', cat: 0, seat: 0 }, 'Questa parola non si può contestare.');
  // parità
  m = apri(); vota(m, 2, 'tieni'); m.act(0, TEMPO);
  assert.equal(m.view(null).caso.esito, 'tieni');
  leggi(m);
  assert.ok(!m.legal(2).some((x) => x.type === 'contesta' && x.seat === 0), 'una parola si contesta una volta sola');
  // hanno votato tutti: non si aspetta il tempo
  m = apri(); vota(m, 2, 'togli'); vota(m, 3, 'togli'); vota(m, 4, 'togli');
  assert.equal(m.state().atto, 'verdetto');
  // un voto solo, contrario: decide chi l'ha scritta
  m = apri(); m.act(0, TEMPO);
  assert.equal(m.state().atto, 'autore');
  m.act(0, TEMPO);
  assert.equal(m.view(null).caso.esito, 'tieni', 'chi non risponde la tiene');
});

test('nomi-cose-citta: in due un «non vale» non basta: decide chi ha scritto la parola', () => {
  for (const [voto, punti] of [['tieni', [10, 10]], ['togli', [0, 20]]]){
    const m = nuova(2, { categorie: 3 });
    consegna(m, [parole(m, 0), parole(m, 1)]);
    leggi(m);
    m.act(1, { type: 'contesta', cat: 0, seat: 0 });
    assert.equal(m.state().atto, 'autore', 'niente voto: in due sarebbe sempre uno contro uno');
    no(m, 1, { type: 'vota', voto: 'togli' }, 'Decide chi ha scritto la parola.');
    vota(m, 0, voto);
    assert.equal(m.view(null).caso.esito, voto);
    leggi(m);
    assert.equal(m.state().atto, 'lettura', 'si torna alla parola che si leggeva');
    fino(m, 0);
    assert.deepEqual(m.view(null).schede.map((g) => g.punti), punti);
  }
});

test('nomi-cose-citta: «è la stessa»: solo tra parole quasi uguali; se il tavolo è d’accordo valgono come doppie', () => {
  const m = con('M', 4, { categorie: 3 });
  consegna(m, [['Marco', 'Mela', ''], ['Maria', 'Mele', ''], ['Mirko', 'Mango', ''], ['', 'Mela', '']]);
  fino(m, 1);
  const stesse = (s) => m.legal(s).filter((a) => a.type === 'contesta' && a.con != null).map((a) => [a.seat, a.con]);
  assert.deepEqual(stesse(2), [[0, 1], [1, 0]], 'mela e mele; mango no');
  no(m, 2, { type: 'contesta', cat: 1, seat: 0, con: 2 });
  m.act(2, { type: 'contesta', cat: 1, seat: 1, con: 0 });
  assert.deepEqual([m.view(null).caso.testo, m.view(null).caso.con], ['Mele', 'Mela']);
  vota(m, 0, 'togli'); vota(m, 3, 'tieni');
  assert.equal(m.view(null).caso.esito, 'togli');
  leggi(m);
  assert.deepEqual(m.view(null).schede.map((g) => [g.testi, g.posti, g.punti]), [[['Mela', 'Mele'], [0, 1, 3], 5], [['Mango'], [2], 10]]);
  chiudi(m);
  assert.deepEqual(m.state().storia[0].punti, [15, 15, 20, 5]);
});

test('nomi-cose-citta: si contesta solo ciò che si è già letto, mai la propria parola, una vuota o quella con un’altra iniziale', () => {
  const m = con('M', 4, { categorie: 3 });
  consegna(m, [['Marco', 'Ma', 'Milano'], ['MARCO', '', ''], ['', 'Mo', ''], ['Anna', 'Mu', '']]);
  const cosa = (s) => m.legal(s).filter((a) => a.type === 'contesta').map((a) => a.seat);
  assert.deepEqual(cosa(2), [], 'c’è solo il titolo');
  // provare una parola non ancora letta dà lo stesso rifiuto che ci sia o no
  no(m, 2, { type: 'contesta', cat: 0, seat: 0 }, 'Questa parola non si può contestare.');
  no(m, 0, { type: 'contesta', cat: 0, seat: 2 }, 'Questa parola non si può contestare.');
  leggi(m);
  assert.deepEqual([cosa(0), cosa(1), cosa(2)], [[], [], [0]]);
  fino(m, 0);
  assert.deepEqual(cosa(2), [0], 'Anna non comincia con la M: è già 0');
  no(m, 2, { type: 'contesta', cat: 1, seat: 0 }, 'Ora si guarda un’altra categoria.');
});

test('nomi-cose-citta: una parola che si chiama come una proprietà degli oggetti («constructor») si contesta senza errori', () => {
  const m = con('C', 3, { categorie: 3 });
  consegna(m, [['constructor', 'cosa', 'Como'], ['Carla', 'Coso', 'Cuneo'], ['Carlo', 'Caso', 'Capua']]);
  fino(m, 0);
  m.act(1, { type: 'contesta', cat: 0, seat: 0 }); vota(m, 2, 'togli');
  assert.equal(giudica(m.state(), 0)[0].stato, 'annullata');
  assert.equal(JSON.stringify(m.state()), JSON.stringify(JSON.parse(JSON.stringify(m.state()))));
});

// ---------- i segreti ----------
test('nomi-cose-citta: nessuna vista ha le parole degli altri finché non sono lette; mai le lettere future', () => {
  for (const [n, conto] of [[2, 20], [3, 0], [5, 20], [20, 20]]){
    const m = nuova(n, { manche: 3, conto }, seedOf(n));
    for (let giro = 0; giro < 3; giro++){
      const L = lettera(m), future = m.state().lettere.slice(m.state().manche + 1);
      const segrete = posti(m).map((i) => m.state().cats.map((_, c) => `${L}segreto${'abcdefghijklmnopqrst'[i]}x${c}`));
      const controlla = (quando, lette = new Set()) => {
        for (const seat of [null, ...posti(m)]){
          const s = st(m, seat), json = `${JSON.stringify(m.view(seat))}${JSON.stringify(m.legal(seat ?? 0).filter((a) => seat != null && !a.parole))}${ui.table(s)}${ui.moment(s)}${seat == null ? '' : ui.hand(s, null)}`;
          assert.ok(!json.includes(JSON.stringify(future).slice(1, -1)), `${quando}: le lettere future non escono`);
          assert.ok(!/"lettere"/.test(json));
          segrete.forEach((p, i) => p.forEach((x) => { if (i !== seat && !lette.has(x)) assert.ok(!json.includes(x), `${quando}, in ${n}: ${seat ?? 'TV'} vede «${x}» del posto ${i}`); }));
        }
      };
      for (let i = 1; i < n; i++){ m.act(i, { type: 'scrivi', parole: segrete[i] }); if (n < 20 || i > 17) controlla('si scrive'); }
      assert.deepEqual(m.view(1).mie, segrete[1], 'le proprie sì');
      m.act(0, { type: 'finito', parole: segrete[0] });
      controlla('conto finale');
      m.act(0, TEMPO);
      const lette = new Set();
      while (m.state().phase === 'confronto'){
        const s = m.state(), v = m.view(null);
        if (s.atto === 'lettura') s.letture.slice(0, s.passo + 1).flat().forEach((k) => segrete.flat().filter((x) => chiave(x) === k).forEach((x) => lette.add(x)));
        for (const g of v.schede) for (const x of g.testi) assert.ok(lette.has(x));
        // quante parole mancano non si dice: né un numero, né i posti vuoti
        if (s.atto === 'lettura') assert.deepEqual([v.vuoti, Object.keys(v).filter((x) => /letture|passo|quante|mancano/.test(x))], [null, []]);
        controlla('si legge', lette);
        leggi(m);
      }
      if (m.state().phase === 'lettera'){ controlla('alfabeto'); assert.equal(m.view(0).lettera, null); m.act(0, TEMPO); }
    }
    assert.ok(m.status().over);
  }
});

test('nomi-cose-citta: durante il voto nella lettura non escono i punti né le parole che mancano', () => {
  const m = con('M', 4, { categorie: 3 });
  consegna(m, [['Marco', '', ''], ['Maria', '', ''], ['Mirtillo', '', ''], ['Marta', '', '']]);
  leggi(m);
  m.act(1, { type: 'contesta', cat: 0, seat: 0 });
  for (const seat of [null, 0, 1, 3]){
    const json = JSON.stringify(m.view(seat));
    assert.ok(!json.includes('Mirtillo'));
    assert.deepEqual(m.view(seat).schede.map((g) => g.punti), [null]);
    assert.equal(m.view(seat).vuoti, null);
  }
});

// ---------- fine, rigioco, partite vecchie ----------
test('nomi-cose-citta: fine dopo l’ultima manche, classifica; lo stato è JSON; il rigioco rifà la partita', () => {
  const m = nuova(3, { manche: 3, categorie: 3 });
  for (let k = 0; k < 3; k++){
    assert.equal(m.view(null).manche, k + 1);
    consegna(m, [parole(m, 0), k === 0 ? parole(m, 1) : vuote(m), vuote(m)]);
    if (k === 1){ fino(m, 0); m.act(1, { type: 'contesta', cat: 0, seat: 0 }); vota(m, 2, 'togli'); }
    assert.equal(JSON.stringify(m.state()), JSON.stringify(JSON.parse(JSON.stringify(m.state()))));
    chiudi(m);
  }
  const r = m.status();
  assert.ok(r.over);
  assert.deepEqual(r.result.punti, [30 + 40 + 60, 30, 0]);
  assert.deepEqual([r.result.ranking, r.result.winners, r.result.draw], [[0, 1, 2], [0], false]);
  assert.throws(() => m.act(0, { type: 'avanti' }), (e) => e.code === 'finita');
  const snap = m.snapshot();
  const again = replay(game, { seats: 3, options: snap.options, seed: SEED, log: JSON.parse(JSON.stringify(snap.log)) });
  assert.deepEqual(again.state(), m.state());
  for (const seat of [null, 0, 1, 2]) assert.deepEqual(again.view(seat), m.view(seat));
  // pari in testa con dei punti: vincono insieme
  const p = nuova(2, { manche: 3, categorie: 3 });
  while (!p.status().over){ consegna(p, [parole(p, 0), parole(p, 1)]); chiudi(p); }
  assert.deepEqual([p.status().result.winners, p.status().result.draw], [[0, 1], true]);
});

test('nomi-cose-citta: se nessuno fa punti non vince nessuno', () => {
  const m = nuova(3, { manche: 3, categorie: 3 });
  while (!m.status().over){ consegna(m, posti(m).map(() => vuote(m))); chiudi(m); }
  assert.deepEqual([m.status().result.winners, m.status().result.draw], [[], true], 'una patta senza vincitori');
  const h = ui.result(st(m, 0));
  assert.match(h, /<h2 class="fine-titolo">Nessuno ha fatto punti<\/h2>/);
  assert.ok(!/class="[^"]*vince/.test(h));
});

test('nomi-cose-citta: partite a caso con le mosse elencate (valide così come sono) e parole a caso: sempre fino in fondo', () => {
  for (let k = 0; k < 25; k++){
    const rnd = createRng(seedOf(100 + k)), n = 2 + rnd.int(6);
    const m = chiusa(n, { manche: 3, categorie: [3, 5, 7, 'natale'][rnd.int(4)], conto: [20, 0][rnd.int(2)] }, seedOf(k));
    let guard = 0;
    while (!m.status().over){
      const seat = rnd.int(n), legal = m.legal(seat);
      if (!legal.length){ assert.equal(m.state().phase, 'lettera'); m.act(0, TEMPO); continue; }
      let a = legal[rnd.int(legal.length)];
      if (['avanti', 'tempo'].includes(a.type) && m.state().phase !== 'confronto' && rnd.next() < 0.8) continue;
      if (a.parole && rnd.next() < 0.8) a = { type: a.type === 'finito' ? 'scrivi' : a.type, parole: a.parole.map(() => (rnd.next() < 0.3 ? '' : `${rnd.next() < 0.8 ? lettera(m) : 'Z'}${'abc'[rnd.int(3)]}aa`)) };
      m.act(seat, a);
      for (const s of [null, seat]){ const x = st(m, s); if (!m.status().over){ ui.table(x); ui.moment(x); if (s != null) ui.hand(x, null); } }
      const v = m.view(null);
      if (v.parziali) for (const x of v.parziali) assert.equal(x % 5, 0);
      assert.ok(++guard < 4000, 'la partita non finisce');
    }
    const r = m.status().result;
    assert.equal(r.punti.reduce((x, y) => x + y, 0), r.manche.reduce((t, x) => t + x.punti.reduce((a, b) => a + b, 0), 0));
    assert.deepEqual(replay(game, { ...m.snapshot() }).state(), m.state());
  }
});

test('nomi-cose-citta: una partita cominciata con le regole di prima va avanti, in ogni fase', () => {
  const m = nuova(3, { categorie: 3 });
  consegna(m, [0, 1, 2].map((i) => parole(m, i)));
  /** Lo stato com'era: niente atto, k, letture, passo, stesse, caso, decise; nessuna opzione «conto»; i «no» in s.no. */
  const vecchio = (cambia) => { const s = structuredClone(m.state()); for (const x of ['atto', 'k', 'letture', 'passo', 'stesse', 'caso', 'decise']) delete s[x]; delete s.options.conto; Object.assign(s, { no: [{}, {}, {}] }, cambia); return s; };
  const segnata = { [chiave(parole(m, 0)[0])]: [1, 2] };
  const c = vecchio({ no: [segnata, {}, {}] });
  for (const seat of [null, 0, 1, 2]){
    const v = game.view(c, seat);
    assert.deepEqual([v.atto, v.schede.map((g) => g.stato)], ['contesta', ['annullata', 'vale', 'vale']], 'la parola già annullata resta annullata');
    const x = st(m, seat); x.view = v; x.legal = seat == null ? [] : game.legal(c, seat);
    ui.table(x); ui.moment(x); if (seat != null) ui.hand(x, null);
  }
  let s = c;
  for (let g = 0; s.phase === 'confronto'; g++){ assert.ok(g < 60); const a = game.automatica(s); assert.ok(game.legal(s, a.seat).some((y) => JSON.stringify(y) === JSON.stringify(a.action))); s = game.apply(s, a.seat, a.action); }
  assert.deepEqual([s.phase, s.punti], ['lettera', [20, 30, 30]]);
  // si stava scrivendo, o consegnando
  const f = vecchio({ phase: 'scrivi', no: [], consegnato: [false, false, false] });
  const dopo = game.apply(f, 0, { type: 'finito', parole: parole(m, 0) });
  assert.equal(dopo.phase, 'consegna');
  assert.deepEqual(game.legal(dopo, 1).map((a) => a.type), ['avanti', 'consegna'], 'senza opzione «conto» vale lo stop di prima');
  assert.equal(game.view(dopo, 1).conto, 0);
  assert.equal(game.status(dopo).over, false);
});

// ---------- al tavolo ----------
/** Un tavolo con tre persone, già in partita. */
async function tavolo(options = {}, { games: giochi = games } = {}){
  const table = createTable('ABCDE', 1000), atts = [], t = { now: 2000, giu: new Set() };
  const online = () => new Set(table.members.map((x) => x.id).filter((id) => !t.giu.has(id)));
  for (const name of ['Anna', 'Bruno', 'Carla']){ const att = { role: 'p' }; await handle(table, att, { t: 'ciao', name, key: `chiave-di-${name}`.padEnd(24, 'x') }, { games: giochi, now: t.now }); atts.push(att); }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game: 'nomi-cose-citta', options: { manche: 3, categorie: 3, ...options } }, { games: giochi, now: t.now })).ok);
  await handle(table, atts[0], { t: 'via' }, { games: giochi, now: t.now, online: online() });
  const di = (att) => stateFor(table, att, { games: giochi, online: online(), now: t.now });
  for (const att of atts){ const imp = di(att).table.mescola?.impronta; if (imp) await handle(table, att, { t: 'numero', impronta: imp, numero: 'a'.repeat(32) }, { games: giochi, now: t.now, online: online() }); }
  assert.equal(table.phase, 'partita');
  const mossa = (att, action) => handle(table, att, { t: 'mossa', action }, { games: giochi, now: t.now, online: online() });
  /** Passa il tempo fino alla prossima sveglia: → ms passati. */
  const sveglia = () => { const w = wakeAt(table, t.now); assert.ok(w != null, 'il tavolo ha una sveglia'); const d = Math.max(0, w - t.now); t.now = Math.max(t.now, w); tick(table, { games: giochi, now: t.now }); return d; };
  const capo = atts.find((a) => di(a).me.capo);
  return { table, t, online, di, mossa, sveglia, capo, altri: atts.filter((a) => a !== capo), tv: { role: 'tv' } };
}

test('nomi-cose-citta: al tavolo la lettera esce da sola, il conto si vede uguale per tutti e a zero si legge', async () => {
  const T = await tavolo();
  assert.equal(T.di(T.tv).view.phase, 'lettera');
  assert.equal(T.di(T.tv).table.orologio, undefined, 'l’alfabeto corre senza numeri');
  assert.deepEqual([T.capo, ...T.altri].map((x) => T.di(x).legal), [[], [], []], 'la mossa del tempo non arriva a nessun telefono');
  assert.equal((await T.mossa(T.capo, TEMPO)).ok, false, 'e mandata a mano da un telefono non passa');
  T.sveglia();
  const L = T.di(T.tv).view.lettera;
  assert.ok(LETTERE.includes(L));
  assert.ok(T.di(T.capo).legal.some((a) => a.type === 'avanti'), 'il capotavola può fermare la manche');
  for (const a of T.altri) assert.ok(!T.di(a).legal.some((x) => ['avanti', 'tempo'].includes(x.type)), 'gli altri no');
  assert.equal((await T.mossa(T.altri[0], { type: 'avanti' })).ok, false);
  assert.equal((await T.mossa(T.altri[0], { type: 'scrivi', parole: ['x'.repeat(25), '', ''] })).ok, false);
  assert.ok((await T.mossa(T.altri[0], { type: 'scrivi', parole: [`${L}segretissima`, '', ''] })).ok);
  for (const att of [T.capo, T.altri[1], T.tv]) assert.ok(!JSON.stringify(T.di(att)).includes('segretissima'), 'né agli altri né alla TV');
  assert.ok((await T.mossa(T.altri[1], { type: 'finito', parole: [`${L}aa`, `${L}bb`, `${L}cc`] })).ok);
  assert.deepEqual([T.di(T.tv).table.orologio.ms, T.di(T.capo).table.orologio.restano], [20000, 20000]);
  T.t.now += 6000;
  assert.ok((await T.mossa(T.altri[0], { type: 'scrivi', parole: [`${L}segretissima`, `${L}altra`, ''] })).ok, 'nel conto si scrive');
  assert.equal(T.di(T.tv).table.orologio.restano, 14000, 'e il conto non riparte');
  assert.ok(!T.di(T.capo).legal.some((a) => a.type === 'tempo'));
  assert.equal(T.sveglia(), 14000);
  assert.deepEqual([T.di(T.tv).view.phase, T.di(T.tv).view.schede], ['confronto', []]);
  assert.ok(!JSON.stringify(T.di(T.tv)).includes('segretissima'), 'non ancora letta');
});

test('nomi-cose-citta: dal confronto alla lettera dopo il tavolo va avanti da solo, senza che nessuno tocchi niente', async () => {
  const T = await tavolo();
  T.sveglia();
  const L = T.di(T.tv).view.lettera;
  for (const [i, att] of [T.capo, ...T.altri].entries()) await T.mossa(att, { type: 'basta', parole: [`${L}${'abc'[i]}uno`, `${L}${'abc'[i]}due`, `${L}stessa`] });
  assert.equal(T.di(T.tv).view.phase, 'confronto');
  let ms = 0, passi = 0;
  while (T.di(T.tv).view.phase === 'confronto'){ ms += T.sveglia(); assert.ok(++passi < 40); }
  assert.equal(T.di(T.tv).view.phase, 'lettera');
  assert.equal(T.di(T.tv).view.manche, 2);
  assert.ok(ms > 20000 && ms <= TETTO, `${ms} ms`);
  T.sveglia();
  assert.notEqual(T.di(T.tv).view.lettera, L);
  assert.equal(game.automatica({ ...T.table.match.state, phase: 'lettera' }).ms, TEMPI.lettera);
  // tutti scollegati: il conto aspetta che torni qualcuno
  await T.mossa(T.capo, { type: 'avanti' });
  for (const x of T.table.members) T.t.giu.add(x.id);
  presence(T.table, T.online(), T.t.now);
  T.sveglia(); T.sveglia();
  assert.equal(T.di(T.tv).view.phase, 'consegna');
  T.t.giu.clear(); presence(T.table, T.online(), T.t.now);
  T.sveglia();
  assert.equal(T.di(T.tv).view.phase, 'confronto');
});

test('nomi-cose-citta: al tavolo chi è scollegato non blocca il voto', async () => {
  const T = await tavolo();
  T.sveglia();
  const L = T.di(T.tv).view.lettera, [a, b] = T.altri;
  for (const [i, att] of [T.capo, a, b].entries()) await T.mossa(att, { type: 'basta', parole: [`${L}${'abc'[i]}uno`, '', ''] });
  while (T.di(T.tv).view.atto !== 'contesta') T.sveglia();
  const autore = T.di(b).me.seat;
  T.t.giu.add(T.di(a).me.id); presence(T.table, T.online(), T.t.now);
  assert.ok((await T.mossa(T.capo, { type: 'contesta', cat: 0, seat: autore })).ok);
  assert.equal(T.di(T.tv).table.orologio.ms, TEMPI.voto);
  assert.equal(T.sveglia(), TEMPI.voto);
  assert.equal(T.di(T.tv).view.atto, 'autore', 'un voto solo: risponde chi l’ha scritta');
  assert.ok((await T.mossa(b, { type: 'vota', voto: 'togli' })).ok);
  assert.equal(T.di(T.tv).view.schede.find((g) => g.posti[0] === autore).stato, 'annullata');
});

// ---------- le parole esistono? (1/1/2027) ----------
/** Il giudizio degli elenchi, come lo scrive il tavolo nel registro quando si apre la lettura. */
const controlla = (m, esiti) => m.act(0, { type: 'controlla', esiti });
/** Lettera M, categoria Nomi: Maria esiste, Melanzana è di un'altra categoria, Mxyz non c'è, Mariia è un errore di battitura. */
function conGiudizi(righe, esiti, options = {}){
  const m = con('M', righe.length, { categorie: 3, ...options });
  consegna(m, righe.map((p) => [p, '', '']));
  controlla(m, esiti);
  return m;
}
const MISTE = [['Maria', 'Melanzana', 'Mxyz', 'Mariia'], ['0:maria:si', '0:melanzana:altrove', '0:mxyz:no', '0:mariia:forse']];

test('nomi-cose-citta: una parola che esiste non si contesta; quelle che mancano si votano tutte insieme, dopo la lettura', () => {
  const m = conGiudizi(...MISTE);
  for (let g = 0; m.state().atto === 'lettura'; g++){
    assert.ok(g < 9);
    for (const a of m.legal(1).filter((x) => x.type === 'contesta' && x.con == null)) assert.equal(a.seat, 3, 'si contesta solo quella incerta');
    leggi(m);
  }
  assert.equal(m.state().atto, 'dubbi');
  const v = m.view(0);
  assert.deepEqual(v.dubbi.map((d) => v.schede[d.k].testi[0]), ['Melanzana', 'Mxyz']);
  assert.ok(v.schede.every((g) => g.punti == null), 'i punti escono dopo il voto');
  assert.ok(!m.legal(0).some((a) => a.type === 'leggi' && a.k === m.state().k), 'durante il voto non si va avanti');
  no(m, 0, { type: 'leggi', k: m.state().k }, 'Prima si vota.');
  no(m, 1, { type: 'giudica', seat: 1, voto: 'tieni' }, 'Chi ha scritto la parola non vota.');
  no(m, 1, { type: 'giudica', seat: 0, voto: 'togli' }, 'Questa parola non si vota.');
  // Melanzana: due contrari e uno a favore. Mxyz: un voto solo, a favore
  m.act(0, { type: 'giudica', seat: 1, voto: 'togli' });
  no(m, 0, { type: 'giudica', seat: 1, voto: 'tieni' }, 'Hai già votato.');
  m.act(2, { type: 'giudica', seat: 1, voto: 'togli' });
  m.act(3, { type: 'giudica', seat: 1, voto: 'tieni' });
  m.act(0, { type: 'giudica', seat: 2, voto: 'tieni' });
  const fa = game.automatica(m.state());
  assert.deepEqual([fa.ms, fa.fisso, fa.conPersone], [TEMPI.voto + TEMPI.dubbioInPiu, true, true]);
  m.act(0, TEMPO);
  assert.equal(m.state().atto, 'contesta');
  assert.deepEqual(m.view(0).schede.map((g) => [g.testi[0], g.stato, g.punti]), [['Maria', 'vale', 10], ['Melanzana', 'annullata', 0], ['Mxyz', 'vale', 10], ['Mariia', 'vale', 10]]);
  assert.ok(!m.legal(0).some((a) => a.type === 'contesta' && a.con == null && a.seat !== 3), 'una parola votata non si rivota');
});

test('nomi-cose-citta: il voto sulle parole che mancano: in parità restano, senza voti no, e se hanno votato tutti si va avanti subito', () => {
  const m = conGiudizi(['Mxyz', 'Maria', 'Marco'], ['0:mxyz:no', '0:maria:si', '0:marco:si']);
  while (m.state().atto === 'lettura') leggi(m);
  const pari = m.state();
  m.act(1, { type: 'giudica', seat: 0, voto: 'tieni' });
  m.act(2, { type: 'giudica', seat: 0, voto: 'togli' });
  assert.equal(m.state().atto, 'contesta', 'hanno votato tutti: non si aspetta il tempo');
  assert.equal(m.view(null).schede[0].stato, 'vale', 'in parità resta');
  assert.equal(game.view(game.apply(pari, 0, TEMPO), null).schede[0].stato, 'annullata', 'nessun voto: non vale');
  // in due: decide l'avversario, perché nemmeno gli elenchi hanno la parola
  const due = conGiudizi(['Mxyz', 'Maria'], ['0:mxyz:no', '0:maria:si']);
  while (due.state().atto === 'lettura') leggi(due);
  due.act(1, { type: 'giudica', seat: 0, voto: 'togli' });
  assert.deepEqual(due.view(null).schede.map((g) => g.punti), [0, 20]);
  // l'hanno scritta tutti: nessuno può votare, resta
  const tutti = conGiudizi(['Mxyz', 'mxyz'], ['0:mxyz:no']);
  while (tutti.state().atto === 'lettura') leggi(tutti);
  assert.deepEqual([tutti.state().atto, tutti.view(null).schede[0].punti], ['contesta', 5]);
});

test('nomi-cose-citta: il controllo si fa una volta sola, all’inizio della lettura, e solo con una forma giusta', () => {
  const m = con('M', 2, { categorie: 3 });
  consegna(m, [['Maria', '', ''], ['Marco', '', '']]);
  for (const esiti of [['9:maria:si'], ['0:Maria:si'], ['0:maria:boh'], ['0:maria'], [7]]) assert.throws(() => controlla(m, esiti), JSON.stringify(esiti));
  controlla(m, ['0:maria:si', '0:marco:si']);
  no(m, 0, { type: 'controlla', esiti: [] }, 'Le parole sono già state controllate.');
});

test('nomi-cose-citta: al tavolo «Avanti» ce l’ha solo il capotavola; se si scollega passa a un altro e la partita va avanti', async () => {
  const T = await tavolo({}, { games: conParole(games) });
  T.sveglia();
  const L = T.di(T.tv).view.lettera, [a, b] = T.altri, haAvanti = (x) => T.di(x).legal.some((y) => y.type === 'leggi');
  for (const x of [T.capo, a, b]) await T.mossa(x, { type: 'basta', parole: [`${L}xqzw`, '', ''] });
  assert.equal(T.di(T.tv).view.atto, 'lettura');
  assert.deepEqual([T.capo, a, b].map(haAvanti), [true, false, false]);
  const k = T.di(T.tv).view.k, rifiuto = await T.mossa(a, { type: 'leggi', k });
  assert.deepEqual([rifiuto.ok, rifiuto.msg], [false, `Solo ${T.di(T.capo).me.name} può andare avanti.`]);
  // un telefono non può scrivere il giudizio delle parole
  for (const x of [T.capo, a]) assert.equal((await T.mossa(x, { type: 'controlla', esiti: [`0:${L.toLowerCase()}xqzw:si`] })).ok, false);
  // il capotavola se ne va: il primo giocatore collegato può andare avanti
  T.t.giu.add(T.di(T.capo).me.id); presence(T.table, T.online(), T.t.now);
  assert.equal([a, b].filter(haAvanti).length, 1);
  const chi = [a, b].find(haAvanti);
  assert.ok((await T.mossa(chi, { type: 'leggi', k })).ok);
  assert.equal(T.di(T.tv).view.passo ?? T.di(T.tv).view.ora.length, 1);
  // e se non tocca niente nessuno, il tavolo arriva da solo alla lettera dopo
  for (let g = 0; T.di(T.tv).view.phase !== 'lettera'; g++){ assert.ok(g < 60); T.sveglia(); }
  assert.equal(T.di(T.tv).view.manche, 2);
});

test('nomi-cose-citta: al tavolo il giudizio entra nel registro: il rigioco non ha bisogno degli elenchi', async () => {
  for (const conTocco of [false, true]){
    const T = await tavolo({}, { games: conParole(games) });
    T.sveglia();
    const L = T.di(T.tv).view.lettera, [a, b] = T.altri;
    for (const [x, w] of [[T.capo, 'xqzw'], [a, 'zzqx'], [b, '']]) await T.mossa(x, { type: 'basta', parole: [w && `${L}${w}`, '', ''] });
    if (conTocco) assert.ok((await T.mossa(T.capo, { type: 'leggi', k: T.di(T.tv).view.k })).ok); else T.sveglia();
    const mosse = T.table.match.log.map((x) => x.action ?? x.a ?? x[1]);
    const voce = mosse.find((x) => x?.type === 'controlla');
    assert.deepEqual(voce?.esiti.map((x) => x.split(':')[2]), ['no', 'no'], JSON.stringify(mosse));
    while (T.di(T.tv).view.atto !== 'dubbi') T.sveglia();
    const L2 = T.di(b).view.dubbi.length;
    assert.equal(L2, 2);
    for (const g of T.di(b).legal.filter((x) => x.type === 'giudica' && x.voto === 'tieni')) assert.ok((await T.mossa(b, g)).ok);
    const r = createMatch(game, { saved: T.table.match });
    assert.deepEqual(r.view(null), T.di(T.tv).view);
  }
});

// ---------- interfaccia ----------
/** Una radice finta con i campi: quello che l'interfaccia legge dal telefono. */
const radice = (valori) => ({ querySelector: (sel) => { const c = Number(sel.match(/data-campo="(\d+)"/)?.[1]); return valori[c] === undefined ? null : { value: valori[c] }; } });

test('nomi-cose-citta, interfaccia: un campo per categoria con il limite di caratteri; «Finito» manda le parole dei campi', () => {
  const m = nuova(3), L = lettera(m), h = ui.hand(st(m, 1), null);
  assert.equal((h.match(/<input /g) || []).length, 5);
  assert.equal((h.match(new RegExp(`maxlength="${MAX}"`, 'g')) || []).length, 5);
  for (let c = 0; c < 5; c++) assert.match(h, new RegExp(`id="nc-1-${c}" data-campo="${c}"`));
  for (const nome of ['Nomi', 'Cose', 'Città', 'Animali', 'Frutta e verdura']) assert.ok(h.includes(`>${nome}</span>`), nome);
  assert.match(h, /data-act="finito">Non so altro</, 'non ha tutte le parole');
  assert.equal((h.match(/class="momento[ "]/g) || []).length, 1);
  assert.ok(!h.includes('data-act="stop"'), 'solo il capotavola ferma la manche');
  const t = ui.table(st(m, null));
  assert.match(t, new RegExp(`aria-label="Lettera ${L}">(?:<span[^>]*>)?${L}<`));
  assert.ok(!t.includes('<input'));
  const scritte = [`${L}nna`, '', `${L}ncona`, '', ''];
  assert.deepEqual(ui.campo(st(m, 1), radice(scritte)), { type: 'scrivi', parole: scritte });
  m.act(1, ui.campo(st(m, 1), radice(scritte)));
  assert.equal(ui.campo(st(m, 1), radice(scritte)), null, 'niente di nuovo: nessuna mossa');
  assert.match(ui.hand(st(m, 1), null), new RegExp(`value="${L}ncona"`));
  assert.equal(ui.campo(st(m, 1), radice(['y'.repeat(60), '', '', '', ''])).parole[0].length, MAX);
  // lo stesso pulsante: con tutte le parole nei campi è «finito», altrimenti «basta»; senza campi valgono quelle del tavolo
  const tutte = parole(m, 1);
  assert.deepEqual(ui.act(st(m, 1), 'finito', null, radice(tutte)), { action: { type: 'finito', parole: tutte }, sel: null });
  assert.deepEqual(ui.act(st(m, 1), 'finito', null, null), { action: { type: 'basta', parole: scritte }, sel: null });
  m.act(1, { type: 'scrivi', parole: tutte });
  assert.match(ui.hand(st(m, 1), null), /data-act="finito">.*Finito<\/button>/);
  m.act(1, { type: 'basta', parole: scritte });
  const posto = ui.hand(st(m, 1), null);
  assert.match(posto, />Sei a posto</);
  assert.equal((posto.match(/<input /g) || []).length, 5, 'può ancora scrivere');
  // il capotavola: «Stop» chiede conferma, poi «Ferma» manda avanti
  assert.match(ui.hand(st(m, 0), null), /data-act="stop"/);
  assert.deepEqual(ui.act(st(m, 0), 'stop', null, null), { sel: 'stop' });
  assert.equal(ui.keep(st(m, 0), 'stop'), 'stop');
  assert.equal(ui.keep(st(m, 1), 'stop'), null);
  const conferma = ui.hand(st(m, 0), 'stop');
  assert.match(conferma, /Vuoi dare a tutti gli ultimi 20 secondi\?/);
  assert.equal((conferma.match(/<input /g) || []).length, 5, 'i campi restano: il testo non si perde');
  assert.deepEqual(ui.act(st(m, 0), 'annulla', 'stop', null), { sel: null });
  assert.deepEqual(ui.act(st(m, 0), 'avanti', 'stop', null), { action: { type: 'avanti' }, sel: null });
});

test('nomi-cose-citta, interfaccia: la parola si salva mentre si scrive, senza una mossa per ogni lettera', () => {
  let ora = 0, coda = null, salvati = [];
  const ascolti = {}, doc = { visibilityState: 'visible', addEventListener: (t, f) => { ascolti[t] = f; } };
  ascoltaCampi(doc, { salva: () => salvati.push(ora), timer: (f, ms) => (coda = { f, at: ora + ms }), ferma: () => { coda = null; }, ora: () => ora });
  const passa = (ms) => { const fine = ora + ms; while (coda && coda.at <= fine){ ora = coda.at; const f = coda.f; f(); } ora = fine; };
  const campo = { target: { matches: () => true } };
  ascolti.input(campo); passa(300); ascolti.input(campo); passa(300); ascolti.input(campo);
  assert.deepEqual(salvati, [], 'mentre batte sui tasti no');
  passa(5000);
  assert.deepEqual(salvati, [600 + SALVA.fermo], 'quando si ferma, una volta sola');
  // chi non si ferma mai salva lo stesso, ogni tanto
  salvati = []; ora = 0; coda = null;
  for (let k = 0; k < 40; k++){ ascolti.input(campo); passa(200); }
  assert.ok(salvati.length >= 1 && salvati.length <= 2, `${salvati}`);
  assert.ok(salvati[0] <= SALVA.alPiu + 200);
  // lo schermo si spegne: subito
  passa(5000); salvati = [];
  ascolti.input(campo); doc.visibilityState = 'hidden'; ascolti.visibilitychange();
  assert.equal(salvati.length, 1);
  ascolti.input({ target: { matches: () => false } }); passa(5000);
  assert.equal(salvati.length, 1, 'gli altri campi della pagina non c’entrano');
  // il salvataggio è il «change» che main.js ascolta già
  const eventi = [];
  salvaCampi({ querySelector: (s) => { assert.match(s, /data-campo/); return { dispatchEvent: (e) => eventi.push([e.type, e.bubbles]) }; } });
  assert.deepEqual(eventi, [['change', true]]);
  salvaCampi({ querySelector: () => null });
});

test('nomi-cose-citta, interfaccia: nel conto i campi restano aperti con i secondi; con «Stop subito» le parole partono da sole', () => {
  const m = nuova(3), L = lettera(m), orologio = { ms: 20000, restano: 14000, chiave: 'conto-0' };
  m.act(0, { type: 'finito', parole: parole(m, 0) });
  const h = ui.hand(st(m, 1, { orologio }), null);
  assert.equal((h.match(/<input /g) || []).length, 5);
  assert.ok(!/<input [^>]* readonly/.test(h));
  assert.match(h, /Stop! Ha finito Anna<span class="nc-conto nc-piccolo"[^>]*data-orologio="\d+"[^>]*><span data-orologio-n>14</);
  assert.deepEqual(ui.dopo(st(m, 1, { orologio }), radice([])), [], 'niente consegna: si scrive ancora');
  assert.deepEqual(ui.campo(st(m, 1), radice([`${L}aa`, '', '', '', ''])), { type: 'scrivi', parole: [`${L}aa`, '', '', '', ''] });
  assert.match(ui.hand(st(m, 0, { orologio }), null), /Hai finito per primo/);
  assert.match(ui.hand(st(m, 0, { orologio }), null), /data-act="avanti"[^>]*>Non aspettare</);
  // stop subito
  const x = nuova(3, { conto: 0 }), X = lettera(x);
  assert.deepEqual(ui.dopo(st(x, 1), radice([])), [], 'finché si scrive non parte niente');
  x.act(0, { type: 'finito', parole: parole(x, 0) });
  const hx = ui.hand(st(x, 1), null);
  assert.equal((hx.match(/<input [^>]* readonly>/g) || []).length, 5, 'i campi restano (fermi): da lì si leggono le parole');
  assert.ok(!hx.includes('nc-conto'), 'nessun numero');
  const campi = [`${X}aa`, `${X}stavo scrivendo`, '', '', ''], mosse = ui.dopo(st(x, 1), radice(campi));
  assert.deepEqual(mosse, [{ type: 'consegna', parole: campi }]);
  assert.deepEqual(ui.dopo(st(x, 1), radice(campi)), [], 'non due volte');
  assert.deepEqual(ui.dopo(st(x, 0), radice(campi)), [], 'chi ha detto «Finito» ha già consegnato');
  assert.deepEqual(ui.dopo(st(x, null), radice(campi)), [], 'la TV non manda niente');
  x.act(1, mosse[0]);
  assert.ok(!ui.hand(st(x, 1), null).includes('<input'), 'consegnato: le parole scritte, senza campi');
  x.act(2, { type: 'consegna', parole: vuote(x) });
  chiudi(x);
  assert.match(ui.hand(st(x, 1), null), /id="nc-2-0"/, 'la manche dopo ha campi nuovi');
});

test('nomi-cose-citta, interfaccia: le parole e i nomi degli altri passano sempre da esc(), in ogni momento', () => {
  const cattiva = '<img src=x onerror=alert(1)>"\'&', nomi = ['<b>Anna</b>', '<b>Bruno</b>', '<b>Carla</b>'];
  const sporca = (v) => { const x = structuredClone(v); for (const g of x.schede || []) g.testi = g.testi.map(() => cattiva); if (x.caso){ x.caso.testo = cattiva; if (x.caso.con) x.caso.con = cattiva; } if (x.mie) x.mie[0] = cattiva; return x; };
  const m = con('M', 3, { categorie: 3 });
  let visti = 0;
  const guarda = () => {
    for (const seat of [null, 0, 1, 2]){
      const s = st(m, seat, { nomi }); s.view = sporca(s.view);
      const altre = seat == null ? [] : [null, { contesta: (seat + 1) % 3, cat: s.view.cat }].map((sel) => ui.hand(s, sel));
      for (const html of [ui.table(s), ui.moment(s), ...altre]){
        assert.ok(!html.includes('<img'), 'niente tag dal testo di un giocatore');
        assert.ok(!/<b>(Anna|Bruno|Carla)/.test(html), 'niente tag dal nome');
        assert.ok(!/onerror=alert\(1\)>"/.test(html));
        if (html.includes('&lt;img src=x')) visti++;
      }
    }
  };
  guarda();
  consegna(m, [['Mela', 'Mano', ''], ['Mele', 'Muro', ''], ['Mango', 'Mare', '']]);
  for (let g = 0; m.state().phase === 'confronto' && g < 30; g++){
    guarda();
    if (m.state().cat === 0 && m.state().atto === 'contesta' && !m.state().decise[0][chiave('Mele')]){ m.act(2, { type: 'contesta', cat: 0, seat: 1, con: 0 }); guarda(); m.act(0, TEMPO); guarda(); m.act(1, { type: 'vota', voto: 'togli' }); guarda(); }
    leggi(m);
  }
  assert.ok(visti > 20, 'le parole si vedevano davvero');
});

test('nomi-cose-citta, interfaccia: si contesta con un tocco; con una parola quasi uguale si sceglie; poi si vota', () => {
  const m = con('M', 4, { categorie: 3 });
  consegna(m, [['Mela', '', ''], ['Mele', '', ''], ['Marco', '', ''], ['', '', '']]);
  assert.match(ui.hand(st(m, 3), null), /Guarda la TV/);
  assert.match(ui.hand(st(m, 3, { tv: 0 }), null), /Si leggono le parole/);
  fino(m, 0);
  const h = ui.hand(st(m, 2), null);
  assert.ok(h.includes('data-act="contesta:0"') && h.includes('data-act="contesta:1"') && !h.includes('data-act="contesta:2"'), 'non la propria');
  assert.ok(!h.includes('data-act="leggi"'), '«Avanti» ce l’ha solo il capotavola');
  assert.match(ui.hand(st(m, 0), null), /data-act="leggi">Avanti</);
  const aperta = ui.act(st(m, 2), 'contesta:0', null, null);
  assert.deepEqual(aperta, { sel: { contesta: 0, cat: 0 } }, 'c’è «Mele»: si sceglie che cosa si contesta');
  const scelta = ui.hand(st(m, 2), aperta.sel);
  assert.match(scelta, /data-act="nonvale:0">Non vale</);
  assert.match(scelta, /data-act="stessa:0:1">È la stessa di «Mele»</);
  assert.deepEqual(ui.keep(st(m, 2), aperta.sel), aperta.sel);
  assert.deepEqual(ui.act(st(m, 2), 'stessa:0:1', aperta.sel, null).action, { type: 'contesta', cat: 0, seat: 0, con: 1 });
  assert.deepEqual(ui.act(st(m, 0), 'contesta:2', null, null).action, { type: 'contesta', cat: 0, seat: 2 }, 'senza parole simili parte subito');
  assert.equal(ui.act(st(m, 2), 'contesta:3', null, null), null);
  m.act(2, ui.act(st(m, 2), 'nonvale:0', aperta.sel, null).action);
  const orologio = { ms: 12000, restano: 9000, chiave: 'voto' };
  assert.match(ui.hand(st(m, 3, { orologio }), null), /data-act="vota:tieni">Vale<.*data-act="vota:togli">Non vale</);
  assert.match(ui.hand(st(m, 0, { orologio }), null), /Difendila a voce!/);
  assert.ok(!ui.hand(st(m, 0), null).includes('data-act="vota'), 'chi l’ha scritta non vota');
  assert.match(ui.hand(st(m, 2), null), /Hai votato: non vale/);
  const tv = ui.table(st(m, null, { orologio }));
  assert.match(tv, /<b>Vale\?<\/b><span class="nc-conto"/);
  assert.equal(ui.moment(st(m, null)), 'Si vota sul telefono');
  m.act(3, ui.act(st(m, 3), 'vota:tieni', null, null).action);
  m.act(1, { type: 'vota', voto: 'tieni' });
  assert.match(ui.table(st(m, null)), /class="nc-verdetto nc-ok"[^>]*>(?:<span[^>]*>)?Vale!</);
  assert.equal(ui.moment(st(m, null)), '2 a 1');
});

test('nomi-cose-citta, interfaccia: le parole che esistono hanno il segno, le altre si votano sul telefono e si vedono in TV', () => {
  const m = conGiudizi(...MISTE);
  assert.match(ui.table(st(m, null)), /Maria<\/span>[\s\S]*Esiste/);
  assert.equal(ui.moment(st(m, null)), 'Si leggono le parole', 'non si invita a contestare una parola che esiste');
  leggi(m);
  assert.match(ui.table(st(m, null)), /Melanzana<\/span>[\s\S]*Si vota/);
  while (m.state().atto === 'lettura') leggi(m);
  const orologio = { ms: 15000, restano: 9000, chiave: 'dubbi' };
  const h = ui.hand(st(m, 0, { orologio }), null);
  assert.match(h, /Quali valgono\?/);
  assert.match(h, /È di un’altra categoria[\s\S]*data-act="giudica:1:tieni"[^>]*>Vale<[\s\S]*data-act="giudica:1:togli"[^>]*>Non vale<[\s\S]*Non la troviamo/);
  assert.deepEqual(ui.act(st(m, 0), 'giudica:1:togli', null, null).action, { type: 'giudica', seat: 1, voto: 'togli' });
  assert.equal(ui.act(st(m, 1), 'giudica:1:tieni', null, null), null, 'non la propria');
  const suo = ui.hand(st(m, 1, { orologio }), null);
  assert.ok(/Difendila a voce!/.test(suo) && !suo.includes('giudica:1:') && suo.includes('giudica:2:'));
  m.act(0, { type: 'giudica', seat: 1, voto: 'togli' }); m.act(0, { type: 'giudica', seat: 2, voto: 'tieni' });
  const poi = ui.hand(st(m, 0, { orologio }), null);
  assert.ok(/Aspetta gli altri voti/.test(poi) && /Hai votato: non vale/.test(poi) && /Hai votato: vale/.test(poi) && !poi.includes('giudica:'));
  const tv = ui.table(st(m, null, { orologio }));
  assert.match(tv, /nc-f-dubbi[\s\S]*Quali valgono\?[\s\S]*nc-conto/);
  assert.equal((tv.match(/nc-urna/g) || []).length, 2);
  assert.equal(ui.moment(st(m, null)), 'Si vota sul telefono');
  // una sola: grande, con le pedine di qua e di là
  const una = conGiudizi(['Mxyz', 'Maria', 'Marco'], ['0:mxyz:no', '0:maria:si', '0:marco:si']);
  while (una.state().atto === 'lettura') leggi(una);
  una.act(1, { type: 'giudica', seat: 0, voto: 'tieni' });
  assert.match(ui.table(st(una, null, { orologio })), /nc-caso-parola[\s\S]*Mxyz[\s\S]*Vale\?[\s\S]*nc-lato nc-ok[\s\S]*data-k="nc-voto-1"/);
  assert.match(ui.hand(st(una, 0, { orologio }), null), /Votano gli altri/);
  // le parole passano da esc() anche qui
  const cattive = ui.hand({ ...st(una, 2), view: { ...una.view(2), schede: una.view(2).schede.map((g) => ({ ...g, testi: ['<img src=x>'] })) } }, null);
  assert.ok(!cattive.includes('<img src=x>'));
});

// La regia della TV (13-movimento-e-feedback §5).
/** I segni delle scene in un pezzo di HTML: { k, livello, titolo, sotto, figura }. */
const segniDi = (html) => [...String(html).matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = (n) => a.match(new RegExp(`data-${n}="([^"]*)"`))?.[1] ?? '';
  return { k: at('k').replace(/^scena-/, ''), livello: Number(at('livello')), titolo: at('titolo'), sotto: at('sotto'), figura: at('figura') };
});

test('nomi-cose-citta, TV: chi scrive, a chi manca una parola, «Stop!» con chi ha finito e il conto enorme', () => {
  const m = nuova(4, { categorie: 3 }), L = lettera(m);
  assert.deepEqual(segniDi(ui.table(st(m, null))), []);
  assert.equal(ui.moment(st(m, null)), 'Una parola per categoria');
  m.act(1, { type: 'scrivi', parole: [`${L}aa`, `${L}bb`, ''] });
  assert.equal(ui.moment(st(m, null)), 'A Bruno ne manca una!');
  assert.match(ui.table(st(m, null)), /<li class="nc-posto nc-quasi" aria-label="Bruno: 2 di 3">/);
  m.act(2, { type: 'scrivi', parole: [`${L}aa`, `${L}bb`, ''] });
  assert.equal(ui.moment(st(m, null)), 'Una parola per categoria', 'se sono in due non si dice');
  m.act(1, { type: 'finito', parole: parole(m, 1) });
  const tv = ui.table(st(m, null, { orologio: { ms: 20000, restano: 20000, chiave: 'conto-0' } }));
  assert.deepEqual(segniDi(tv), [{ k: 'nc-stop-1', livello: 3, titolo: 'Stop!', sotto: 'Ha finito Bruno', figura: 'stop' }]);
  assert.match(tv, /^<div class="nc nc-f-consegna nc-conta[^"]*"><i class="scena-segno"/, 'il segno non sta accanto alla lettera');
  assert.match(tv, /class="nc-conto nc-grande"[^>]*data-evita data-orologio="\d+" data-poco="5"[^>]*><span data-orologio-n>20</);
  assert.equal(ui.moment(st(m, null)), 'Stop! Ha finito Bruno');
  assert.match(ui.table(st(m, null, { orologio: { ms: 20000, restano: 4000, chiave: 'conto-0' } })), /nc-conto nc-grande poco/);
  const f = nuova(3, { categorie: 3 });
  f.act(0, { type: 'avanti' });
  assert.deepEqual(segniDi(ui.table(st(f, null))).map((s) => [s.titolo, s.livello, s.sotto]), [['Stop!', 3, '']]);
  assert.equal(ui.moment(st(f, null)), 'Stop! Si finisce qui');
});

test('nomi-cose-citta, TV: la parola letta è una sola ed enorme; poi le schede con i punti, chi non ha scritto e la classifica', () => {
  const m = con('M', 5, { categorie: 3, manche: 3 });
  consegna(m, [['Marco', 'Mano', 'Milano'], ['Maria', '', ''], ['MARIA', '', ''], ['', '', ''], ['Anna', '', '']]);
  assert.match(ui.table(st(m, null)), /<div class="nc nc-f-titolo">[\s\S]*data-anima="nc-cat-1-0"[^>]*>Nomi</);
  assert.equal(ui.moment(st(m, null)), 'Si leggono le parole');
  leggi(m);
  let tv = ui.table(st(m, null));
  assert.equal((tv.match(/class="nc-parola-ora/g) || []).length, 1);
  assert.match(tv, /--nc-w:\d+(\.\d+)?vh/);
  assert.equal(ui.moment(st(m, null)), 'Non ti convince? Contestala dal telefono');
  leggi(m);
  tv = ui.table(st(m, null));
  assert.match(tv, /Uguali!/);
  assert.match(tv, /<ul class="nc-gia"><li class="nc-vale">Marco<\/li><\/ul>/);
  leggi(m);
  assert.match(ui.table(st(m, null)), /nc-parola-ora nc-iniziale[\s\S]*Non comincia con la M/);
  leggi(m);
  tv = ui.table(st(m, null));
  const voci = [...tv.matchAll(/<li class="nc-voce nc-(\w+)"[^>]*aria-label="([^"]*)"/g)].map(([, s, a]) => [s, a]);
  assert.deepEqual(voci, [['vale', 'Marco, Anna, 10 punti, diversa'], ['vale', 'Maria, Bruno e Carla, 5 punti, uguale'], ['iniziale', 'Anna, Elena, non comincia con la m']]);
  assert.match(tv, /<p class="nc-vuoti"><span>Niente<\/span>[\s\S]*Dario/);
  assert.deepEqual(PERCHE, { 20: 'l’unica valida', 10: 'diversa', 5: 'uguale' });
  fino(m, 2, 'classifica');
  tv = ui.table(st(m, null));
  assert.match(tv, /<div class="nc nc-f-classifica">/);
  assert.match(tv, /aria-label="Anna: 50 punti, 50 punti in questa manche"/);
  assert.equal(ui.moment(st(m, null)), 'Ora un’altra lettera');
  chiudi(m);
  // dopo l'ultima manche niente classifica in mezzo: c'è la pagina della fine
  consegna(m, posti(m).map((i) => parole(m, i)));
  fino(m, 2, 'classifica');
  assert.equal(ui.moment(st(m, null)), 'Ora l’ultima lettera');
  chiudi(m);
  consegna(m, posti(m).map((i) => parole(m, i)));
  fino(m, 2); leggi(m);
  assert.ok(m.status().over);
  assert.match(ui.result(st(m, 0)), /<h2 class="fine-titolo">Hai vinto<\/h2>/);
  assert.match(ui.result(st(m, 1)), /Vince Anna/);
});

test('nomi-cose-citta, TV: la parola più lunga sta nello schermo e resta grande; più parole insieme, più piccole', () => {
  const h = (t, q) => Number(altezzaParola(t, q));
  assert.ok(h(['Ape']) >= 25, 'più di un quarto dello schermo');
  assert.ok(h(['x'.repeat(MAX)]) * MAX * .64 <= 151 && h(['x'.repeat(MAX)]) > 9);
  assert.ok(h(['Cane', 'Capra']) < h(['Cane']) && h(['Cane', 'Capra']) >= 14);
  assert.ok(h(['Cane', 'Capra', 'Cervo', 'Cigno']) >= 10);
  // nelle schede dei punti conta la parte più lunga senza spazi: «Civitanova Marche Alta» può andare a capo
  assert.equal(grandeScheda(['Civitanova Marche Alta'], 3), grandeScheda(['Civitanova'], 3));
  assert.ok(Number(grandeScheda(['Caltanissetta'], 2)) < Number(grandeScheda(['Como'], 2)));
});

test('nomi-cose-citta, TV: una manche nuova ha «Manche 2» o «Ultima manche» mentre corre l’alfabeto', () => {
  const m = chiusa(3, { categorie: 3, manche: 3 });
  assert.deepEqual(segniDi(ui.table(st(m, null))), []);
  const avanti = () => { m.act(0, TEMPO); consegna(m, posti(m).map((i) => parole(m, i))); while (m.state().phase === 'confronto') leggi(m); };
  avanti();
  assert.deepEqual(segniDi(ui.table(st(m, null))), [{ k: 'nc-manche-2', livello: 2, titolo: 'Manche 2', sotto: '', figura: '' }]);
  avanti();
  assert.deepEqual(segniDi(ui.table(st(m, null))).map((s) => [s.k, s.titolo]), [['nc-manche-3', 'Ultima manche']]);
});

test('nomi-cose-citta, telefono: fra l’ultima casella e «Finito» almeno 8 px, fuori dalla zona che scorre; CSS per le TV', () => {
  const css = readFileSync(new URL('../../games/nomi-cose-citta/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.tel\.gioco-nomi-cose-citta \.tel-mano > \.nc-campi \{ margin-bottom: var\(--spazio-1\); \}/);
  const h = ui.hand(st(nuova(3), 1), null);
  assert.match(h, /<\/label><\/div><div class="barra-azioni"><button class="btn" type="button" data-act="finito">/);
  assert.doesNotMatch(css, /:has\(|color-mix|:is\(|@container|infinite|\.tel\.compatto/);
  // si muovono solo le trasformazioni, e con «meno movimento» l'alfabeto sta fermo
  for (const [, corpo] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^}]*\})*)/g)) for (const [, p] of corpo.matchAll(/([\w-]+):/g)) assert.ok(['transform', 'opacity', 'visibility'].includes(p), p);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.anima-una:not\(\.vista\) > \.nc-corre \{ animation: none; \} \}/);
});

test('nomi-cose-citta: nessuna parola di denaro e nessun marchio nei testi', () => {
  for (const f of ['rules.js', 'ui.js']){
    const src = readFileSync(new URL(`../../games/nomi-cose-citta/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /soldi|scommess|vincit|montepremi/i, f);
    assert.doesNotMatch(src, /scattergories|saltinmente|categories game/i, f);
  }
});
