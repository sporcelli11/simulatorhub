// Leghe tra amici · iscrizioni, partite che contano, classifica, annullamenti, edizioni, privacy della vista.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaLega, entra, esci, togli, riammetti, passa, iscrizioni, annulla, nuovaEdizione, registra, classifica, vista, anteprima,
  aggiorna, isCodiceLega, nuovoCodiceLega, LEGA_LIMITI, LegaError, scadenzaDati } from '../../packages/leghe/src/privata.js';
import { mezzanotte, GIORNO } from '../../packages/leghe/src/tempo.js';

const H = (c) => c.repeat(64);                    // impronte finte, una per persona
const T0 = mezzanotte(2026, 12, 7) + 20 * 3600e3;  // lunedì 7 dicembre 2026, ore 20 a Roma
const errore = (fn, code) => assert.throws(fn, (e) => e instanceof LegaError && e.code === code);

function lega(extra = {}){
  const l = creaLega({ code: 'AB23CD', nome: 'Giovedì al circolo', giochi: ['briscola', 'scopone', 'scala-40'], adminHash: H('a'), adminNome: 'Anna', now: T0, ...extra });
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 });
  entra(l, { keyHash: H('c'), nome: 'Carla', now: T0 });
  return l;
}
let seq = 0;
const partita = (gioco, posti, result, extra = {}) => ({ id: `TAV${++seq}`, gioco, n: posti.length, posti: posti.map((p) => (p === 'bot' ? { bot: 'normale' } : p ? { keyHash: H(p) } : { keyHash: H('z') })), result, ...extra });

test('codici: 6 caratteri senza 0, O, 1, I', () => {
  for (let i = 0; i < 200; i++){ const c = nuovoCodiceLega(); assert.ok(isCodiceLega(c), c); assert.ok(!/[01OI]/.test(c)); }
  assert.equal(isCodiceLega('ABCDE'), false);
  assert.equal(isCodiceLega('ABCDE0'), false);
});

test('creazione: nome, giochi validi, giochi di sorte solo in una serata', () => {
  errore(() => creaLega({ code: 'AB23CD', nome: ' ', giochi: ['briscola'], adminHash: H('a'), adminNome: 'Anna' }), 'nome-lega');
  errore(() => creaLega({ code: 'AB23CD', nome: 'X', giochi: ['tombola'], adminHash: H('a'), adminNome: 'Anna' }), 'giochi');
  const s = creaLega({ code: 'AB23CD', nome: 'Natale', giochi: ['tombola', 'briscola'], durata: 'serata', adminHash: H('a'), adminNome: 'Anna', now: T0 });
  assert.deepEqual(s.giochi, ['tombola', 'briscola']);
  assert.equal(s.fine, T0 + GIORNO);
  const l = creaLega({ code: 'AB23CD', nome: '<b>Amici</b>', giochi: ['briscola', 'inventato'], adminHash: H('a'), adminNome: 'Anna', now: T0 });
  assert.equal(l.nome, 'bAmici/b', 'niente markup nei nomi');
  assert.deepEqual(l.giochi, ['briscola']);
});

test('creazione: durata e punteggio solo tra quelli previsti, mai le chiavi ereditate di un oggetto', () => {
  const crea = (extra) => () => creaLega({ code: 'AB23CD', nome: 'X', giochi: ['briscola'], adminHash: H('a'), adminNome: 'Anna', now: T0, ...extra });
  for (const x of ['toString', 'constructor', '__proto__', 'hasOwnProperty', 'valueOf']){
    errore(crea({ durata: x }), 'durata');
    errore(crea({ formato: x }), 'formato');
  }
  errore(crea({ durata: ['s1'] }), 'durata');
  errore(crea({ formato: ['posizione'] }), 'formato');
  assert.equal(crea({ durata: 's4', formato: 'posizione' })().formato, 'posizione');
});

test('iscrizioni: si entra con un nome, i nomi non si ripetono, si rientra con i propri punti', () => {
  const l = lega();
  errore(() => entra(l, { keyHash: H('d'), nome: 'bruno', now: T0 + 500 }), 'nome-preso');
  errore(() => entra(l, { keyHash: H('d'), nome: '', now: T0 + 500 }), 'nome');
  registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 1000);
  esci(l, { keyHash: H('b'), now: T0 + 2000 });
  assert.equal(classifica(l).length, 2, 'chi esce non è in classifica');
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 + 3000 });
  assert.equal(classifica(l).find((r) => r.nome === 'Bruno').partite, 1, 'rientra con le sue partite');
  iscrizioni(l, { keyHash: H('a'), aperte: false });
  errore(() => entra(l, { keyHash: H('e'), nome: 'Elio', now: T0 + 4000 }), 'chiusa');
  errore(() => iscrizioni(l, { keyHash: H('b'), aperte: true }), 'admin');
});

test('iscrizioni: chi è già dentro può cambiare nome, ma non prendere quello di un altro; il cambio va nello storico', () => {
  const l = lega();
  errore(() => entra(l, { keyHash: H('b'), nome: 'Anna', now: T0 + 1000 }), 'nome-preso');
  errore(() => entra(l, { keyHash: H('b'), nome: 'CARLA', now: T0 + 1000 }), 'nome-preso');
  assert.deepEqual(classifica(l).map((r) => r.nome).sort(), ['Anna', 'Bruno', 'Carla'], 'nessun nome è cambiato');
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 + 1000 });
  assert.equal(l.storico.at(-1).cosa, 'entra', 'stesso nome: niente da segnare');
  entra(l, { keyHash: H('b'), nome: 'bruno', now: T0 + 2000 });
  entra(l, { keyHash: H('b'), nome: 'Brunetto', now: T0 + 3000 });
  assert.ok(classifica(l).some((r) => r.nome === 'Brunetto'));
  assert.deepEqual(vista(l, H('a'), T0 + 3000).storico.slice(0, 2).map((s) => [s.chi, s.cosa, s.dettaglio]),
    [['Brunetto', 'nome', 'bruno'], ['Brunetto', 'nome', 'Bruno']], 'nello storico il nome di prima');
});

test('partite: contano se due membri sono su lati diversi; computer e ospiti prendono il posto ma non i punti', () => {
  const l = lega();
  const r1 = registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0);
  assert.equal(r1.contata, true);
  assert.deepEqual(r1.righe.map((r) => [r.nome, r.punti]), [['Anna', 3], ['Bruno', 0]]);
  assert.equal(registra(l, partita('briscola', ['a', 'bot'], { points: [70, 50], winners: [0] }), T0).perche, 'pochi', 'da sola contro il computer non conta');
  assert.equal(registra(l, partita('scopone', ['a', 'bot', 'b', 'bot'], { points: [11, 6], winners: [0] }), T0).perche, 'pochi', 'due membri in coppia insieme: non conta');
  const r2 = registra(l, partita('scopone', ['a', 'b', 'bot', null], { points: [6, 11], winners: [1] }), T0);
  assert.equal(r2.contata, true, 'Anna e Bruno su lati diversi, con il computer e un ospite');
  assert.deepEqual(r2.righe.map((r) => [r.nome, r.rank, r.punti]), [['Anna', 2, 0], ['Bruno', 1, 3]]);
  assert.equal(registra(l, partita('tressette', ['a', 'b'], { points: [21, 11], winners: [0] }), T0).perche, 'gioco', 'gioco non della lega');
  const pari = registra(l, partita('briscola', ['b', 'c'], { points: [60, 60], winners: [], draw: true }), T0);
  assert.deepEqual(pari.righe.map((r) => r.punti), [1, 1]);
  const cl = classifica(l);
  assert.deepEqual(cl.map((r) => [r.nome, r.punti, r.pos]), [['Bruno', 4, 1], ['Anna', 3, 2], ['Carla', 1, 3]]);
});

test('partite: la stessa partita non si conta due volte; oltre 20 al giorno valgono 0', () => {
  const l = lega();
  const p = partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] });
  registra(l, p, T0);
  assert.equal(registra(l, p, T0).perche, 'doppia');
  for (let i = 1; i < LEGA_LIMITI.alGiorno; i++) registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + i);
  assert.equal(classifica(l)[0].punti, 3 * LEGA_LIMITI.alGiorno);
  const oltre = registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 100);
  assert.equal(oltre.righe[0].punti, 0); assert.equal(oltre.righe[0].oltre, true);
  const domani = registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 5 * 3600e3);
  assert.equal(domani.righe[0].punti, 3, 'a mezzanotte di Roma il conto riparte');
});

test('formato posizione: Scala 40 a quattro dà 4, 3, 2, 1', () => {
  const l = creaLega({ code: 'AB23CD', nome: 'Scala', giochi: ['scala-40'], formato: 'posizione', adminHash: H('a'), adminNome: 'Anna', now: T0 });
  for (const [k, n] of [['b', 'Bruno'], ['c', 'Carla'], ['d', 'Dario']]) entra(l, { keyHash: H(k), nome: n, now: T0 });
  const r = registra(l, partita('scala-40', ['a', 'b', 'c', 'd'], { winners: [2], ranking: [2, 0, 3, 1], points: [12, 80, 0, 30] }), T0);
  assert.deepEqual(r.righe.map((x) => [x.nome, x.punti]), [['Anna', 3], ['Bruno', 1], ['Carla', 4], ['Dario', 2]]);
});

test('arbitro: annulla e ripristina una partita, toglie e riammette, passa il ruolo; tutto nello storico', () => {
  const l = lega();
  registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0);
  const id = l.partite[0].id;
  errore(() => annulla(l, { keyHash: H('b'), partita: id, now: T0 }), 'admin');
  annulla(l, { keyHash: H('a'), partita: id, now: T0 });
  assert.equal(classifica(l).find((r) => r.nome === 'Anna').punti, 0);
  assert.equal(classifica(l).find((r) => r.nome === 'Anna').partite, 0);
  annulla(l, { keyHash: H('a'), partita: id, now: T0 });
  assert.equal(classifica(l).find((r) => r.nome === 'Anna').punti, 3, 'ripristinata');
  togli(l, { keyHash: H('a'), id: 'm3', now: T0 });
  errore(() => entra(l, { keyHash: H('c'), nome: 'Carla' }), 'tolto');
  assert.equal(vista(l, H('c'), T0).tolto, true);
  riammetti(l, { keyHash: H('a'), id: 'm3', now: T0 });
  assert.ok(vista(l, H('c'), T0).io);
  errore(() => esci(l, { keyHash: H('a') }), 'admin');
  passa(l, { keyHash: H('a'), id: 'm2', now: T0 });
  assert.equal(vista(l, H('b'), T0).io.admin, true);
  esci(l, { keyHash: H('a'), now: T0 });
  assert.deepEqual(vista(l, H('b'), T0).storico.map((s) => s.cosa).slice(0, 7), ['esce', 'passa', 'riammetti', 'togli', 'ripristina', 'annulla', 'entra']);
});

test('arbitro: chi viene riammesso rispetta i limiti di chi entra (50 persone, nessun nome doppio)', () => {
  const l = lega();
  togli(l, { keyHash: H('a'), id: 'm2', now: T0 });
  entra(l, { keyHash: H('d'), nome: 'bruno', now: T0 });
  errore(() => riammetti(l, { keyHash: H('a'), id: 'm2', now: T0 }), 'nome-preso');
  // il nome non si cambia da nessuna parte per chi è tolto: il messaggio dice solo di aspettare che torni libero
  assert.throws(() => riammetti(l, { keyHash: H('a'), id: 'm2', now: T0 }),
    { message: 'Nella lega c’è già qualcuno che si chiama Bruno. Può rientrare quando quel nome torna libero.' });
  assert.equal(vista(l, H('b'), T0).tolto, true, 'resta tolto');
  esci(l, { keyHash: H('d'), now: T0 });
  riammetti(l, { keyHash: H('a'), id: 'm2', now: T0 });
  assert.ok(vista(l, H('b'), T0).io, 'il nome è di nuovo libero: rientra');

  const piena = lega();
  togli(piena, { keyHash: H('a'), id: 'm3', now: T0 });
  for (let i = classifica(piena).length; i < LEGA_LIMITI.membri; i++) entra(piena, { keyHash: `k${i}`.padEnd(64, 'x'), nome: `Persona ${i}`, now: T0 });
  assert.equal(classifica(piena).length, LEGA_LIMITI.membri);
  errore(() => riammetti(piena, { keyHash: H('a'), id: 'm3', now: T0 }), 'piena');
  assert.equal(classifica(piena).length, LEGA_LIMITI.membri, 'mai più di 50');
});

test('edizioni: a fine durata la lega finisce con l’albo d’oro; chi organizza la fa ripartire da zero', () => {
  const l = lega({ durata: 's1' });
  assert.equal(l.fine, mezzanotte(2026, 12, 14), 'creata lunedì sera: finisce domenica a mezzanotte');
  registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 1000);
  assert.equal(aggiorna(l, T0 + 7 * GIORNO + 1), true);
  assert.equal(l.stato, 'finita');
  assert.deepEqual(l.albo[0].vincitori, [{ nome: 'Anna', punti: 3 }]);
  assert.equal(registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 8 * GIORNO).perche, 'finita');
  errore(() => entra(l, { keyHash: H('e'), nome: 'Elio', now: T0 + 8 * GIORNO }), 'finita');
  nuovaEdizione(l, { keyHash: H('a'), now: T0 + 8 * GIORNO });
  assert.equal(l.edizione, 2); assert.equal(l.stato, 'in-corso');
  assert.equal(classifica(l)[0].punti, 0);
  errore(() => annulla(l, { keyHash: H('a'), partita: l.partite[0].id, now: T0 + 8 * GIORNO }), 'partita');
});

test('edizioni: col cambio dell’ora la lega finisce lo stesso giorno di Roma (si contano i giorni, non le 24 ore)', () => {
  const crea = (durata, now) => creaLega({ code: 'AB23CD', nome: 'Ora legale', giochi: ['briscola'], durata, adminHash: H('a'), adminNome: 'Anna', now });
  // ottobre: il 25/10/2026 dura 25 ore. Creata giovedì 1 ottobre a mezzanotte e mezza: finisce mercoledì 28 a mezzanotte.
  assert.equal(crea('s4', mezzanotte(2026, 10, 1) + 0.5 * 3600e3).fine, mezzanotte(2026, 10, 29));
  assert.equal(crea('s1', mezzanotte(2026, 10, 20) + 0.5 * 3600e3).fine, mezzanotte(2026, 10, 27));
  // marzo: il 28/3/2027 dura 23 ore. Creata domenica 21 marzo alle 23.30: finisce sabato 27 a mezzanotte (con 7 volte
  // 24 ore si arrivava a lunedì 29 alle 0.30 e la lega durava un giorno in più). Due settimane da sabato 20 alle
  // 23.30: finisce venerdì 2 aprile a mezzanotte (con le 24 ore, sabato 3).
  assert.equal(crea('s1', mezzanotte(2027, 3, 21) + 23.5 * 3600e3).fine, mezzanotte(2027, 3, 28));
  assert.equal(crea('s2', mezzanotte(2027, 3, 20) + 23.5 * 3600e3).fine, mezzanotte(2027, 4, 3));
  // e anche la nuova edizione che riparte dopo il cambio
  const l = crea('s1', mezzanotte(2027, 3, 1) + 20 * 3600e3);
  aggiorna(l, l.fine + 1);
  nuovaEdizione(l, { keyHash: H('a'), now: mezzanotte(2027, 3, 21) + 23.5 * 3600e3 });
  assert.equal(l.fine, mezzanotte(2027, 3, 28));
});

test('albo d’oro: conta tutte le partite dell’edizione, anche oltre le 120 che restano nell’elenco', () => {
  const l = lega({ durata: 's4' });
  const vince = () => partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] });
  for (let g = 0; g < 10; g++) for (let i = 0; i < 15; i++) registra(l, vince(), T0 + g * GIORNO + i * 1000);
  assert.equal(l.partite.length, LEGA_LIMITI.partite, 'l’elenco tiene solo le ultime');
  annulla(l, { keyHash: H('a'), partita: l.partite.at(-1).id, now: T0 + 10 * GIORNO });
  annulla(l, { keyHash: H('a'), partita: l.partite.at(-2).id, now: T0 + 10 * GIORNO });
  annulla(l, { keyHash: H('a'), partita: l.partite.at(-2).id, now: T0 + 10 * GIORNO });     // rimessa
  aggiorna(l, l.fine + 1);
  assert.equal(l.albo[0].partite, 149, '150 contate, una annullata');
  assert.equal(l.albo[0].vincitori[0].punti, 3 * 149);
  nuovaEdizione(l, { keyHash: H('a'), now: l.fine + GIORNO });
  registra(l, vince(), l.fine - GIORNO);
  aggiorna(l, l.fine + 1);
  assert.equal(l.albo[1].partite, 1, 'la nuova edizione riparte da zero');

  const vecchia = lega({ durata: 's1' });                    // salvata prima del contatore
  delete vecchia.contate;
  registra(vecchia, vince(), T0 + 1000);
  registra(vecchia, vince(), T0 + 2000);
  aggiorna(vecchia, vecchia.fine + 1);
  assert.equal(vecchia.albo[0].partite, 2);
});

test('lega sempre aperta: un’edizione al mese, a mezzanotte di Roma; i mesi vuoti non vanno nell’albo', () => {
  const l = lega({ durata: 'sempre' });
  assert.equal(l.fine, mezzanotte(2027, 1, 1));
  registra(l, partita('briscola', ['b', 'c'], { points: [50, 70], winners: [1] }), T0);
  aggiorna(l, mezzanotte(2027, 3, 15));
  assert.equal(l.stato, 'in-corso');
  assert.equal(l.edizione, 4, 'dicembre, gennaio, febbraio chiusi; marzo in corso');
  assert.equal(l.albo.length, 1);
  assert.equal(l.albo[0].mese, '2026-12');
  assert.deepEqual(l.albo[0].vincitori.map((v) => v.nome), ['Carla']);
  assert.equal(l.fine, mezzanotte(2027, 4, 1));
});

test('vista: chi non è nella lega non vede nomi; nessuna impronta esce mai', () => {
  const l = lega();
  registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0);
  const fuori = vista(l, H('x'), T0);
  assert.equal(fuori.io, null);
  assert.equal(fuori.classifica, undefined);
  assert.equal(fuori.membri, 3);
  assert.ok(!JSON.stringify(fuori).includes('Anna'));
  assert.deepEqual(anteprima(l, T0), { code: 'AB23CD', nome: 'Giovedì al circolo', giochi: ['briscola', 'scopone', 'scala-40'], durata: 's2', formula: 'punti', formato: 'vittorie', stato: 'in-corso', aperta: true, inizio: T0, fine: mezzanotte(2026, 12, 21), membri: 3, edizione: 1 });
  for (const k of ['a', 'b', 'c']){
    const v = JSON.stringify(vista(l, H(k), T0));
    for (const h of ['a', 'b', 'c', 'z']) assert.ok(!v.includes(H(h)), 'impronta nella vista');
  }
  assert.equal(vista(l, H('a'), T0).io.admin, true);
  assert.equal(vista(l, H('b'), T0).tolti, undefined, 'l’elenco dei tolti lo vede solo chi organizza');
});

test('dati: una lega finita si cancella dopo 30 giorni, una ferma dopo 90', () => {
  const l = lega({ durata: 's1' });
  aggiorna(l, T0 + 8 * GIORNO);
  assert.equal(scadenzaDati(l), mezzanotte(2026, 12, 14) + 30 * GIORNO);
  const s = lega({ durata: 'sempre' });
  assert.equal(scadenzaDati(s), T0 + 90 * GIORNO);
});

test('dati: una lega sempre aperta ferma da 90 giorni si cancella, anche se la fine si sposta ogni mese', () => {
  const l = lega({ durata: 'sempre' });
  registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 1000);
  for (let t = T0; t <= T0 + 120 * GIORNO; t += 10 * GIORNO) aggiorna(l, t);
  assert.ok(l.fine > T0 + 120 * GIORNO, 'la fine dell’edizione è andata avanti di mese in mese');
  assert.equal(scadenzaDati(l), T0 + 1000 + 90 * GIORNO, 'conta solo l’ultima partita');
  registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], winners: [0] }), T0 + 120 * GIORNO);
  assert.equal(scadenzaDati(l), T0 + 210 * GIORNO, 'una partita nuova sposta la scadenza');
});

test('mazzo sigillato: la partita registrata tiene l’impronta del mazzo (solo 64 cifre esadecimali), e la vista la mostra', () => {
  const l = lega();
  const imp = 'ab'.repeat(32);
  assert.equal(registra(l, partita('briscola', ['a', 'b'], { points: [70, 50], smazzate: [2, 0] }, { impronta: imp }), T0 + 1000).contata, true);
  assert.equal(registra(l, partita('briscola', ['a', 'c'], { points: [70, 50], smazzate: [2, 0] }, { impronta: '<b>no</b>' }), T0 + 2000).contata, true);
  assert.equal(l.partite[0].impronta, imp);
  assert.equal(l.partite[1].impronta, undefined, 'un’impronta storta non si scrive');
  assert.deepEqual(vista(l, H('b'), T0 + 3000).partite.map((p) => p.impronta ?? null), [null, imp]);
});
