// Leghe tra amici · i formati della gara (G13, «aggiungi formati»): calendario all'italiana degli scontri diretti,
// tabellone dell'eliminazione, arena a tempo. Prima le funzioni pure di formule.js, poi le leghe vere di privata.js
// (che cosa conta, classifica, annullamenti, albo d'oro). E i nomi delle divisioni della Lega Tavolata (metalli).
import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMULE, FORMULA_LIMITI, BYE, calendarioScontri, incontri, daGiocare, giornataCorrente, classificaScontri, tabellone, propaga,
  daGiocareTabellone, campione, togliRisultato, turnoCorrente, nomeTurno, puntiArena, sfideArena } from '../../packages/leghe/src/formule.js';
import { creaLega, entra, esci, togli, iscrizioni, annulla, registra, prepara, vista, classificaDi, aggiorna, nuovaEdizione, LegaError } from '../../packages/leghe/src/privata.js';
import { DIVISIONI, divisione } from '../../packages/leghe/src/pubblica.js';
import { mezzanotte } from '../../packages/leghe/src/tempo.js';

const H = (c) => c.repeat(64);
const T0 = mezzanotte(2026, 12, 12) + 20 * 3600e3;    // sabato 12 dicembre 2026, ore 20 a Roma
const ORA = 3600e3;
const errore = (fn, code) => assert.throws(fn, (e) => e instanceof LegaError && e.code === code);
const ids = (n) => Array.from({ length: n }, (_, i) => `m${i + 1}`);
/** Un sorteggio ripetibile (per le prove): un generatore lineare con un seme. */
const sorteggio = (seme = 7) => { let x = seme; return (n) => { x = (x * 1103515245 + 12345) % 2147483648; return x % n; }; };

// ---------- scontri diretti ----------
test('calendario all’italiana: ognuno contro ognuno una volta, una partita a giornata, chi è dispari riposa una volta', () => {
  for (let n = 2; n <= FORMULA_LIMITI.scontriMax; n++){
    const g = calendarioScontri(ids(n));
    assert.equal(g.length, n % 2 ? n : n - 1, `${n}: giornate`);
    const coppie = new Set();
    for (const giro of g){
      const visti = giro.flatMap((x) => [x.a, x.b]).filter(Boolean);
      assert.equal(new Set(visti).size, visti.length, `${n}: nessuno gioca due volte nella stessa giornata`);
      assert.equal(visti.length, n, `${n}: ognuno c'è in ogni giornata (gioca o riposa)`);
      for (const x of giro.filter((y) => y.b)){
        const k = [x.a, x.b].sort().join('-');
        assert.ok(!coppie.has(k), `${n}: ${k} due volte`);
        coppie.add(k);
        assert.equal(x.esito, null);
      }
    }
    assert.equal(coppie.size, n * (n - 1) / 2, `${n}: tutte le coppie`);
    const riposi = g.flat().filter((x) => !x.b).map((x) => x.a);
    assert.equal(riposi.length, n % 2 ? n : 0);
    assert.equal(new Set(riposi).size, riposi.length, 'si riposa una volta sola');
  }
});

test('calendario: l’incontro da giocare in qualsiasi ordine, la giornata in corso, la classifica avulsa a pari punti', () => {
  const g = calendarioScontri(ids(4));
  const i = daGiocare(g, 'm2', 'm1') || daGiocare(g, 'm1', 'm2');
  assert.ok(i && ((i.a === 'm1' && i.b === 'm2') || (i.a === 'm2' && i.b === 'm1')));
  assert.equal(giornataCorrente(g), 0);
  for (const x of g[0]) x.esito = 'a';
  assert.equal(giornataCorrente(g), 1, 'la prima giornata è finita');
  for (const x of incontri(g)) x.esito ??= 'pari';
  assert.equal(giornataCorrente(g), null, 'il calendario è finito');
  const g2 = calendarioScontri(ids(4));
  const via = g2[0][0].a;
  for (const x of g2[0]) if (x.a !== via && x.b !== via) x.esito = 'a';
  assert.equal(giornataCorrente(g2), 0);
  assert.equal(giornataCorrente(g2, (id) => id !== via), 1, 'l’incontro con chi è uscito non tiene ferma la giornata');
  // tre a 3 punti: tra loro conta chi ha vinto l'incontro diretto (Carla ha battuto Anna, Anna Bruno, Carla Bruno)
  const cal = [[{ g: 0, a: 'm1', b: 'm2', esito: 'a' }, { g: 0, a: 'm3', b: 'm4', esito: 'b' }],
    [{ g: 1, a: 'm3', b: 'm1', esito: 'a' }, { g: 1, a: 'm2', b: 'm4', esito: 'a' }],
    [{ g: 2, a: 'm3', b: 'm2', esito: 'a' }, { g: 2, a: 'm4', b: 'm1', esito: 'b' }]];
  const righe = [{ id: 'm1', nome: 'Anna', punti: 6, vinte: 2, partite: 3 }, { id: 'm2', nome: 'Bruno', punti: 3, vinte: 1, partite: 3 },
    { id: 'm3', nome: 'Carla', punti: 6, vinte: 2, partite: 3 }, { id: 'm4', nome: 'Dario', punti: 3, vinte: 1, partite: 3 }];
  const cl = classificaScontri(righe, cal);
  assert.deepEqual(cl.map((r) => [r.nome, r.pos]), [['Carla', 1], ['Anna', 2], ['Bruno', 3], ['Dario', 4]], 'Carla davanti ad Anna, Bruno davanti a Dario: gli incontri diretti');
});

// ---------- eliminazione ----------
test('tabellone: da 2 a 32 persone, posti vuoti sparsi nel primo turno (mai due vuoti insieme), ognuno una volta', () => {
  for (let n = 2; n <= FORMULA_LIMITI.eliminazioneMax; n++){
    const t = tabellone(ids(n), sorteggio(n));
    let P = 1; while (P < n) P *= 2;
    assert.equal(t[0].length, P / 2, `${n}: partite del primo turno`);
    assert.equal(t.length, Math.log2(P), `${n}: turni fino alla finale`);
    assert.equal(t.at(-1).length, 1, 'la finale');
    const primo = t[0].flatMap((x) => [x.a, x.b]);
    assert.equal(primo.filter((x) => x === BYE).length, P - n, `${n}: posti vuoti`);
    assert.deepEqual(primo.filter((x) => x !== BYE).sort(), ids(n).sort(), `${n}: ognuno una volta`);
    assert.ok(t[0].every((x) => !(x.a === BYE && x.b === BYE)), `${n}: due posti vuoti non si incontrano`);
    for (const x of t[0].filter((y) => y.b === BYE)) assert.equal(x.vince, x.a, 'chi incontra il posto vuoto passa');
  }
  assert.deepEqual([32, 16, 8, 4, 2, 1].map(nomeTurno), ['Primo turno', 'Sedicesimi di finale', 'Ottavi di finale', 'Quarti di finale', 'Semifinali', 'Finale']);
});

test('tabellone: chi vince va avanti fino alla finale; chi esce dalla lega lascia passare l’avversario; annullare va solo all’indietro', () => {
  const t = tabellone(ids(4), sorteggio(3));
  assert.equal(turnoCorrente(t), 0);
  const [s1, s2] = t[0];
  s1.vince = s1.a; s2.vince = s2.b; propaga(t);
  assert.deepEqual([t[1][0].a, t[1][0].b], [s1.a, s2.b], 'in finale i due vincitori');
  assert.ok(daGiocareTabellone(t, s2.b, s1.a), 'la finale si trova in qualsiasi ordine');
  assert.equal(togliRisultato(t, 0, 0), true, 'la finale non è giocata: la semifinale si può annullare');
  assert.equal(t[1][0].a, null);
  s1.vince = s1.b; propaga(t);
  t[1][0].vince = t[1][0].a; propaga(t);
  assert.equal(campione(t), s1.b);
  assert.equal(togliRisultato(t, 0, 0), false, 'la finale è già decisa: la semifinale resta');
  // ritiro: Bruno esce dalla lega prima della sua partita
  const r = tabellone(ids(2), () => 0);
  propaga(r, (id) => id !== r[0][0].b);
  assert.equal(r[0][0].vince, r[0][0].a);
  assert.equal(r[0][0].ritiro, r[0][0].b);
});

// ---------- arena ----------
test('arena: 2 a chi vince, 1 a testa se finisce pari al primo posto, 0 agli altri; le sfide tra vicini, non con chi si è appena incontrato', () => {
  assert.equal(puntiArena(1, [1, 2]), 2);
  assert.equal(puntiArena(2, [1, 2]), 0);
  assert.equal(puntiArena(1, [1, 1]), 1);
  assert.equal(puntiArena(1, [1, 2, 3, 4]), 2);
  assert.equal(puntiArena(3, [1, 2, 3, 4]), 0);
  assert.deepEqual(sfideArena(['a', 'b', 'c', 'd', 'e']), { coppie: [['a', 'b'], ['c', 'd']], aspetta: 'e' });
  const ultimi = new Map([['a', new Set(['b'])], ['b', new Set(['a'])]]);
  assert.deepEqual(sfideArena(['a', 'b', 'c', 'd'], ultimi).coppie, [['a', 'c'], ['b', 'd']], 'Anna e Bruno hanno appena giocato');
  assert.deepEqual(sfideArena(['a', 'b'], ultimi).coppie, [['a', 'b']], 'se non c’è nessun altro, si rigioca');
});

// ---------- le leghe con i formati ----------
let seq = 0;
const partita = (posti, result) => ({ id: `F${++seq}`, gioco: 'briscola', n: posti.length, posti: posti.map((p) => (p === 'bot' ? { bot: 'normale' } : { keyHash: H(p) })), result });
const vince = (chi, contro) => partita([chi, contro], { points: [70, 50], winners: [0] });
const pari = (x, y) => partita([x, y], { points: [60, 60], winners: [], draw: true });
function legaFormula(formula, persone = ['b', 'c', 'd'], extra = {}){
  const l = creaLega({ code: 'AB23CD', nome: formula, giochi: ['briscola', 'scopone'], inizio: T0, fine: T0 + 3 * ORA, formula, adminHash: H('a'), adminNome: 'Anna', now: T0 - 60e3, ...extra });
  const nomi = { b: 'Bruno', c: 'Carla', d: 'Dario', e: 'Elio', f: 'Fede' };
  for (const k of persone) entra(l, { keyHash: H(k), nome: nomi[k], now: T0 - 60e3 });
  return l;
}

test('creazione: i formati sono quelli della pagina; scontri, eliminazione e arena vogliono una fine, l’arena al massimo 12 ore', () => {
  assert.deepEqual(Object.keys(FORMULE), ['punti', 'scontri', 'eliminazione', 'arena']);
  for (const f of ['scontri', 'eliminazione', 'arena']){
    errore(() => creaLega({ code: 'AB23CD', nome: 'X', giochi: ['briscola'], durata: 'sempre', formula: f, adminHash: H('a'), adminNome: 'Anna', now: T0 }), 'formula');
    errore(() => creaLega({ code: 'AB23CD', nome: 'X', giochi: ['briscola'], durata: 's2', formula: f, adminHash: H('a'), adminNome: 'Anna', now: T0 }), 'formula');
  }
  for (const x of ['toString', '__proto__', 'constructor']) errore(() => legaFormula(x), 'formula');
  errore(() => legaFormula('arena', [], { fine: T0 + 12 * ORA + 60e3 }), 'formula');
  assert.equal(legaFormula('arena', [], { fine: T0 + 12 * ORA }).formula, 'arena');
  assert.equal(legaFormula('scontri', [], { fine: T0 + 30 * 24 * ORA }).formula, 'scontri', 'gli scontri diretti possono durare settimane');
  assert.equal(legaFormula('eliminazione').formato, 'vittorie', 'i punti «Posizione» valgono solo nella classifica a punti');
});

test('scontri diretti: conta solo la partita a due del calendario; 3, 1, 0; la classifica tiene conto degli incontri diretti', () => {
  const l = legaFormula('scontri');
  assert.equal(registra(l, vince('a', 'b'), T0 + ORA).perche, 'calendario', 'prima del calendario non conta niente');
  errore(() => prepara(l, { keyHash: H('b'), now: T0 }), 'admin');
  prepara(l, { keyHash: H('a'), now: T0 });
  errore(() => prepara(l, { keyHash: H('a'), now: T0 }), 'gara');
  assert.equal(l.aperta, false, 'le iscrizioni si chiudono');
  errore(() => iscrizioni(l, { keyHash: H('a'), aperte: true, now: T0 }), 'gara');
  errore(() => entra(l, { keyHash: H('e'), nome: 'Elio', now: T0 }), 'chiusa');
  assert.equal(l.gara.giornate.length, 3);
  const r = registra(l, vince('a', 'b'), T0 + ORA);
  assert.equal(r.contata, true);
  assert.deepEqual(r.righe.map((x) => x.punti), [3, 0]);
  assert.equal(registra(l, vince('b', 'a'), T0 + ORA).perche, 'calendario', 'Anna e Bruno si sono già incontrati');
  assert.equal(registra(l, partita(['a', 'b', 'c', 'd'], { points: [11, 6], winners: [0] }), T0 + ORA).perche, 'calendario', 'in quattro non è un incontro');
  assert.equal(registra(l, partita(['c', 'bot'], { points: [70, 50], winners: [0] }), T0 + ORA).perche, 'pochi');
  assert.deepEqual(registra(l, pari('c', 'd'), T0 + ORA).righe.map((x) => x.punti), [1, 1]);
  // a coppie, ognuno con il computer: Anna contro Carla è un incontro del calendario
  assert.equal(registra(l, { ...partita(['a', 'c', 'bot', 'bot'], { points: [11, 6], winners: [0] }), gioco: 'scopone' }, T0 + ORA).contata, true);
  for (const [x, y] of [['a', 'd'], ['b', 'c'], ['d', 'b']]) registra(l, vince(x, y), T0 + 2 * ORA);
  const cl = classificaDi(l);
  assert.deepEqual(cl.map((x) => [x.nome, x.punti, x.pos]), [['Anna', 9, 1], ['Dario', 4, 2], ['Bruno', 3, 3], ['Carla', 1, 4]]);
  const v = vista(l, H('b'), T0 + 2 * ORA);
  assert.equal(v.gara.corrente, null, 'il calendario è finito');
  assert.ok(v.gara.giornate.flat().every((x) => !x.b || x.esito), 'ogni incontro ha il suo esito');
  assert.ok(!JSON.stringify(v).includes(H('a')), 'mai le impronte');
  aggiorna(l, T0 + 3 * ORA);
  assert.deepEqual(l.albo[0].vincitori, [{ nome: 'Anna', punti: 9 }]);
});

test('scontri diretti: annullare rimette l’incontro da giocare; rimettere una partita già rigiocata non si può', () => {
  const l = legaFormula('scontri', ['b']);
  prepara(l, { keyHash: H('a'), now: T0 });
  registra(l, vince('a', 'b'), T0 + ORA);
  const id = l.partite[0].id;
  annulla(l, { keyHash: H('a'), partita: id, now: T0 + ORA });
  assert.equal(classificaDi(l)[0].punti, 0);
  assert.equal(l.gara.giornate[0][0].esito, null, 'di nuovo da giocare');
  annulla(l, { keyHash: H('a'), partita: id, now: T0 + ORA });
  assert.equal(l.gara.giornate[0][0].partita, id, 'rimessa');
  annulla(l, { keyHash: H('a'), partita: id, now: T0 + ORA });
  registra(l, vince('b', 'a'), T0 + ORA + 1);
  errore(() => annulla(l, { keyHash: H('a'), partita: id, now: T0 + ORA }), 'rigiocata');
  assert.equal(classificaDi(l).find((r) => r.nome === 'Bruno').punti, 3, 'resta la partita rigiocata');
});

test('eliminazione: il tabellone sorteggiato; chi vince passa, il pari si rigioca, la finale chiude la lega con l’albo d’oro', () => {
  const l = legaFormula('eliminazione');
  prepara(l, { keyHash: H('a'), randomInt: () => 0, now: T0 });
  const t = l.gara.turni;
  assert.equal(t.length, 2);
  const nome = { m1: 'a', m2: 'b', m3: 'c', m4: 'd' };
  const [s1, s2] = t[0].map((x) => [nome[x.a], nome[x.b]]);
  assert.equal(registra(l, vince(s1[0], s2[0]), T0 + ORA).perche, 'tabellone', 'non si incontrano nel primo turno');
  const p = registra(l, pari(...s1), T0 + ORA);
  assert.equal(p.contata, true); assert.equal(p.rigioca, true); assert.equal(p.tabellone, true);
  assert.equal(t[0][0].vince, null); assert.equal(t[0][0].pari, 1);
  registra(l, vince(s1[1], s1[0]), T0 + ORA + 1);
  registra(l, vince(s2[0], s2[1]), T0 + ORA + 2);
  assert.deepEqual([t[1][0].a, t[1][0].b].map((x) => nome[x]), [s1[1], s2[0]], 'in finale');
  // annullare una semifinale prima della finale: il posto in finale torna da decidere; rimetterla lo riempie di nuovo
  const semi = l.partite.find((x) => x.righe.some((r) => r.m === t[1][0].a) && !x.rigioca).id;
  annulla(l, { keyHash: H('a'), partita: semi, now: T0 + ORA + 3 });
  assert.equal(t[1][0].a, null);
  annulla(l, { keyHash: H('a'), partita: semi, now: T0 + ORA + 3 });
  assert.equal(nome[t[1][0].a], s1[1]);
  const fin = registra(l, vince(s2[0], s1[1]), T0 + 2 * ORA);
  assert.equal(fin.campione, true);
  assert.equal(l.stato, 'finita', 'la finale chiude la lega');
  assert.equal(l.fine, T0 + 2 * ORA);
  assert.deepEqual(l.albo[0].vincitori.map((v) => v.nome), [{ a: 'Anna', b: 'Bruno', c: 'Carla', d: 'Dario' }[s2[0]]]);
  assert.equal(l.albo[0].formula, 'eliminazione');
});

test('scontri ed eliminazione in tre con il computer primo: vince chi delle due persone arriva più su (niente errore, punti come il calendario)', () => {
  const tre = (a, b) => ({ ...partita([a, b, 'bot'], { ranking: [2, 0, 1] }), gioco: 'scala-40' });   // computer primo, a secondo, b terzo
  const s = legaFormula('scontri', ['b'], { giochi: ['scala-40'] });
  prepara(s, { keyHash: H('a'), now: T0 });
  const r = registra(s, tre('a', 'b'), T0 + ORA);
  assert.deepEqual(r.righe.map((x) => [x.nome, x.esito, x.punti]), [['Anna', 'vinta', 3], ['Bruno', 'persa', 0]]);
  const v = vista(s, H('a'), T0 + ORA);
  assert.deepEqual(v.classifica.map((x) => [x.nome, x.punti, x.vinte]), [['Anna', 3, 1], ['Bruno', 0, 0]], 'la classifica dice lo stesso del calendario');
  assert.deepEqual(v.gara.giornate[0][0].punti, [3, 0]);
  const e = legaFormula('eliminazione', ['b'], { giochi: ['scala-40'] });
  prepara(e, { keyHash: H('a'), randomInt: () => 0, now: T0 });
  const f = registra(e, tre('b', 'a'), T0 + ORA);
  assert.equal(f.campione, true);
  assert.deepEqual(f.righe.map((x) => [x.nome, x.esito]), [['Bruno', 'vinta'], ['Anna', 'persa']]);
  assert.deepEqual(e.albo[0].vincitori.map((x) => x.nome), ['Bruno']);
});

test('eliminazione: in sei, due passano senza giocare; non si annulla una partita se il vincitore ha già giocato la successiva', () => {
  const l = legaFormula('eliminazione', ['b', 'c', 'd', 'e', 'f']);
  prepara(l, { keyHash: H('a'), randomInt: () => 0, now: T0 });
  const t = l.gara.turni, chiave = (id) => 'abcdef'[Number(id.slice(1)) - 1];
  assert.deepEqual(t.map((x) => x.length), [4, 2, 1]);
  assert.equal(t[0].filter((x) => x.b === BYE).length, 2);
  const gioca = (x, now) => registra(l, vince(chiave(x.a), chiave(x.b)), now);
  for (const x of t[0].filter((y) => y.b !== BYE)) assert.equal(gioca(x, T0 + ORA).contata, true);
  for (const x of t[1]) gioca(x, T0 + 2 * ORA);
  const quarto = l.partite.find((p) => t[0].some((x) => x.partita === p.id));
  errore(() => annulla(l, { keyHash: H('a'), partita: quarto.id, now: T0 + 2 * ORA }), 'dopo');
  assert.equal(l.stato, 'in-corso');
  assert.ok(t[2][0].a && t[2][0].b, 'la finale è pronta');
});

test('eliminazione: chi esce o viene tolto lascia passare l’avversario; a tempo scaduto senza finale nessun vincitore', () => {
  const l = legaFormula('eliminazione', ['b']);
  prepara(l, { keyHash: H('a'), randomInt: () => 0, now: T0 });
  esci(l, { keyHash: H('b'), now: T0 + ORA });
  assert.equal(l.gara.turni[0][0].vince, 'm1', 'Bruno è uscito: Anna passa');
  const m = legaFormula('eliminazione', ['b', 'c']);
  prepara(m, { keyHash: H('a'), randomInt: () => 0, now: T0 });
  togli(m, { keyHash: H('a'), id: 'm3', now: T0 + ORA });
  assert.ok(vista(m, H('a'), T0 + ORA).gara.turni.flat().some((x) => x.ritiro));
  aggiorna(m, m.fine);
  assert.equal(m.stato, 'finita');
  assert.equal(m.albo.length, 0, 'nessuno ha vinto la finale');
});

test('arena: ogni partita tra persone della lega conta, 2 punti a chi vince; le sfide si vedono durante la lega', () => {
  const l = legaFormula('arena');
  assert.equal(vista(l, H('a'), T0 - 1).gara, undefined, 'prima dell’inizio niente sfide');
  assert.deepEqual(registra(l, vince('a', 'b'), T0 + ORA).righe.map((x) => x.punti), [2, 0]);
  assert.deepEqual(registra(l, pari('c', 'd'), T0 + ORA).righe.map((x) => x.punti), [1, 1]);
  assert.deepEqual(registra(l, partita(['a', 'b', 'c', 'd'], { points: [11, 6], winners: [0] }), T0 + ORA).righe.map((x) => x.punti), [2, 0, 2, 0], 'a coppie, 2 a testa');
  const s = vista(l, H('a'), T0 + ORA).gara.sfide;
  assert.equal(s.coppie.length, 2);
  assert.ok(s.coppie.every(([x, y]) => x.nome && y.nome && !('keyHash' in x)));
});

test('nuova edizione: calendario e tabellone si rifanno; con le date scelte, lunga come la prima o con le date nuove', () => {
  const l = legaFormula('scontri', ['b']);
  prepara(l, { keyHash: H('a'), now: T0 });
  aggiorna(l, l.fine);
  nuovaEdizione(l, { keyHash: H('a'), now: T0 + 24 * ORA });
  assert.equal(l.gara, null);
  assert.equal(l.fine - l.inizio, 3 * ORA, 'lunga come la prima');
  aggiorna(l, l.fine);
  nuovaEdizione(l, { keyHash: H('a'), inizio: T0 + 48 * ORA, fine: T0 + 50 * ORA, now: T0 + 47 * ORA });
  assert.deepEqual([l.inizio, l.fine], [T0 + 48 * ORA, T0 + 50 * ORA]);
});

// ---------- Lega Tavolata ----------
test('divisioni della Lega Tavolata: i metalli, dal Legno al Diamante in cima (G13)', () => {
  assert.deepEqual(DIVISIONI.map((d) => d.nome), ['Legno', 'Ferro', 'Bronzo', 'Argento', 'Oro', 'Platino', 'Diamante']);
  assert.equal(divisione(99).nome, 'Diamante');
  assert.equal(divisione(0).nome, 'Legno');
  assert.equal(divisione(7).salgono, 0, 'dal Diamante non si sale');
  assert.equal(divisione(1).scendono, 0, 'dal Legno non si scende');
});
