// Leghe tra amici · la durata come in un calendario (G13: «fai impostare direttamente una durata con data e ora, tipo
// un calendario, non a parole»). Il Durable Object conserva istanti e li controlla (fine dopo l'inizio, inizio non
// troppo passato, durata massima); contano solo le partite finite tra inizio e fine; le pagine mostrano l'ora di chi
// guarda (formati.js); le leghe salvate prima (durate a parole, nessun formato) funzionano come prima; i giochi di
// Natale diventano una regola sulla durata; l'interruttore spento «crea solo con l'account».
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaLega, scadenzaDati, LEGA_LIMITI, controllaDate, entra, registra, vista, aggiorna, classificaDi, nuovaEdizione, perTavolo, anteprima, sorteAmmessi,
  CALENDARIO, DURATE, PERCHE, LegaError } from '../../packages/leghe/src/privata.js';
import { mezzanotte, giorniDopo, inizioMeseDopo, GIORNO } from '../../packages/leghe/src/tempo.js';
import { crea, azione, CREA_SOLO_CON_ACCOUNT } from '../../services/lega/src/lega.js';
import { hashKey } from '../../services/table/src/table.js';
import { istanteDa, campiDa, inizioLega, scadenza, quantoDura, quartoInCorso, ora, giornoRoma } from '../../apps/hub/src/formati.js';

const H = (c) => c.repeat(64);
const ORA = 3600e3, MIN = 60e3;
const T0 = mezzanotte(2026, 12, 12) + 21 * ORA;     // sabato 12 dicembre 2026, ore 21 a Roma (20:00 UTC)
const errore = (fn, code) => assert.throws(fn, (e) => e instanceof LegaError && e.code === code);
const nuova = (extra = {}) => creaLega({ code: 'AB23CD', nome: 'Sabato', giochi: ['briscola'], inizio: T0, fine: T0 + 3 * ORA, adminHash: H('a'), adminNome: 'Anna', now: T0 - 10 * MIN, ...extra });
let seq = 0;
const partita = (chi, gioco = 'briscola') => ({ id: `C${++seq}`, gioco, n: chi.length, posti: chi.map((c) => ({ keyHash: H(c) })), result: { points: [70, 50], winners: [0] } });

// ---------- controlli del Durable Object ----------
test('le date scelte: inizio e fine istanti, la fine dopo l’inizio, l’inizio non passato da più di un’ora, da mezz’ora a 92 giorni', () => {
  const now = T0 - 10 * MIN;
  assert.deepEqual(controllaDate({ durata: 'calendario', inizio: T0, fine: T0 + 3 * ORA, now }), { inizio: T0, fine: T0 + 3 * ORA });
  const casi = [
    [{ inizio: undefined, fine: T0 }, 'inizio'], [{ inizio: NaN, fine: T0 }, 'inizio'], [{ inizio: '2026-12-12', fine: T0 }, 'inizio'],
    [{ inizio: T0, fine: undefined }, 'fine'], [{ inizio: T0, fine: Infinity }, 'fine'],
    [{ inizio: T0, fine: T0 }, 'fine-prima'], [{ inizio: T0, fine: T0 - ORA }, 'fine-prima'],
    [{ inizio: T0, fine: T0 + 29 * MIN }, 'corta'],
    [{ inizio: T0, fine: T0 + CALENDARIO.durataMax + MIN }, 'lunga'],
    [{ inizio: now - CALENDARIO.ritardoMax - MIN, fine: T0 + ORA }, 'inizio-passato'],
    [{ inizio: now - 50 * MIN, fine: now - 10 * MIN }, 'fine-passata'],   // lunga 40 minuti, ma già finita: una lega nata finita
    [{ inizio: now + CALENDARIO.anticipoMax + MIN, fine: now + CALENDARIO.anticipoMax + 2 * ORA }, 'inizio-lontano'],
  ];
  for (const [d, code] of casi) errore(() => controllaDate({ durata: 'calendario', ...d, now }), code);
  // ai limiti si può
  assert.ok(controllaDate({ durata: 'calendario', inizio: T0, fine: T0 + 30 * MIN, now }));
  assert.ok(controllaDate({ durata: 'calendario', inizio: T0, fine: T0 + 92 * GIORNO, now }));
  assert.ok(controllaDate({ durata: 'calendario', inizio: now - 59 * MIN, fine: T0 + ORA, now }), 'chi compila con calma alle 21:10 la serata delle 21');
  // i messaggi si capiscono senza sapere che cos'è un istante
  assert.throws(() => controllaDate({ durata: 'calendario', inizio: T0, fine: T0 - ORA, now }), /La data di fine è precedente a quella di inizio: controlla di aver inserito le date correttamente\./);
  assert.throws(() => controllaDate({ durata: 'calendario', inizio: T0, fine: T0 + 93 * GIORNO, now }), /al massimo 92 giorni/);
});

test('crea: con inizio e fine la lega è «calendario» e li conserva così come sono (millisecondi, nessun fuso)', () => {
  const l = nuova();
  assert.equal(l.durata, 'calendario');
  assert.deepEqual([l.inizio, l.fine, l.lunghezza], [T0, T0 + 3 * ORA, 3 * ORA]);
  assert.equal(l.v, 2);
  assert.equal(l.formula, 'punti');
  assert.equal(typeof l.inizio, 'number');
  assert.equal(anteprima(l, T0 - MIN).inizio, T0);
  assert.deepEqual(perTavolo(l), { code: 'AB23CD', nome: 'Sabato', giochi: ['briscola'], stato: 'in-corso', inizio: T0, fine: T0 + 3 * ORA, formula: 'punti' });
  errore(() => nuova({ durata: 'toString' }), 'durata');
  errore(() => nuova({ durata: '__proto__' }), 'durata');
});

// ---------- la finestra in cui si conta ----------
test('contano solo le partite finite tra inizio e fine: prima «non è ancora cominciata», dalla fine «è finita»', () => {
  const l = nuova();
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 - 5 * MIN });
  const prima = registra(l, partita(['a', 'b']), T0 - 1);
  assert.deepEqual(prima, { contata: false, perche: 'presto', righe: [] });
  assert.equal(PERCHE.presto, 'la lega non è ancora cominciata');
  assert.equal(l.partite.length, 0);
  assert.equal(registra(l, partita(['a', 'b']), T0).contata, true, 'all’ora d’inizio conta');
  assert.equal(registra(l, partita(['a', 'b']), T0 + 3 * ORA - 1).contata, true, 'un attimo prima della fine conta');
  assert.equal(registra(l, partita(['a', 'b']), T0 + 3 * ORA).perche, 'finita', 'alla fine no');
  assert.equal(l.stato, 'finita');
  assert.deepEqual(l.albo[0].vincitori, [{ nome: 'Anna', punti: 6 }], 'due partite, 3 punti l’una');
  assert.deepEqual([l.albo[0].dal, l.albo[0].al], [T0, T0 + 3 * ORA]);
});

test('prima dell’inizio «Interrompi» non lascia righe nello storico: la partita non era della lega', () => {
  const l = nuova();
  entra(l, { keyHash: H('b'), nome: 'Bruno', now: T0 - 5 * MIN });
  const righe = l.storico.length;
  const r = registra(l, { id: 'I1', gioco: 'briscola', n: 2, posti: [{ keyHash: H('a') }, { keyHash: H('b') }], interrotta: { keyHash: H('a') } }, T0 - MIN);
  assert.equal(r.perche, 'presto');
  assert.equal(l.storico.length, righe);
});

// ---------- i giochi di Natale: una regola sulla durata ----------
test('giochi di Natale: solo in una lega di 12 ore al massimo; la «Una serata» di prima resta com’era', () => {
  const natale = ['briscola', 'tombola', 'sette-e-mezzo'];
  assert.deepEqual(nuova({ giochi: natale, fine: T0 + 12 * ORA }).giochi, natale);
  assert.deepEqual(nuova({ giochi: natale, fine: T0 + 12 * ORA + MIN }).giochi, ['briscola'], 'una lega che contiene due serate non li ha');
  errore(() => nuova({ giochi: ['tombola'], fine: T0 + 2 * GIORNO }), 'giochi');
  errore(() => nuova({ giochi: ['tombola'], durata: 'sempre', fine: undefined }), 'giochi');
  assert.deepEqual(creaLega({ code: 'AB23CD', nome: 'Natale', giochi: ['tombola'], durata: 'serata', adminHash: H('a'), adminNome: 'Anna', now: T0 }).giochi, ['tombola'], 'la durata di prima');
  assert.equal(sorteAmmessi({ durata: 'calendario', inizio: T0, fine: T0 + 12 * ORA }), true);
  assert.equal(sorteAmmessi({ durata: 's1', inizio: T0, fine: T0 + 7 * GIORNO }), false);
  // la nuova edizione non può diventare più lunga di una serata
  const l = nuova({ giochi: ['tombola'] });
  aggiorna(l, l.fine);
  errore(() => nuovaEdizione(l, { keyHash: H('a'), inizio: T0 + GIORNO, fine: T0 + 2 * GIORNO, now: T0 + 12 * ORA }), 'lunga');
  nuovaEdizione(l, { keyHash: H('a'), inizio: T0 + GIORNO, fine: T0 + GIORNO + 4 * ORA, now: T0 + 12 * ORA });
  assert.equal(l.edizione, 2);
});

// ---------- «Sempre aperta» ----------
test('«Sempre aperta»: senza fine, un’edizione al mese; ora anche da un giorno e un’ora scelti', () => {
  const ora1 = creaLega({ code: 'AB23CD', nome: 'Sempre', giochi: ['briscola'], durata: 'sempre', adminHash: H('a'), adminNome: 'Anna', now: T0 });
  assert.deepEqual([ora1.inizio, ora1.fine], [T0, mezzanotte(2027, 1, 1)]);
  assert.equal(perTavolo(ora1).fine, null, 'al tavolo non finisce');
  const dopo = creaLega({ code: 'AB23CD', nome: 'Sempre', giochi: ['briscola'], durata: 'sempre', inizio: T0 + 2 * GIORNO, adminHash: H('a'), adminNome: 'Anna', now: T0 });
  assert.deepEqual([dopo.inizio, dopo.fine], [T0 + 2 * GIORNO, inizioMeseDopo(T0 + 2 * GIORNO)]);
  entra(dopo, { keyHash: H('b'), nome: 'Bruno', now: T0 });
  assert.equal(registra(dopo, partita(['a', 'b']), T0 + GIORNO).perche, 'presto');
  assert.equal(registra(dopo, partita(['a', 'b']), T0 + 2 * GIORNO).contata, true);
  errore(() => creaLega({ code: 'AB23CD', nome: 'X', giochi: ['briscola'], durata: 'sempre', inizio: T0 - 2 * ORA, adminHash: H('a'), adminNome: 'Anna', now: T0 }), 'inizio-passato');
});

test('una lega che comincia fra tanti giorni non si cancella prima di cominciare (ferma conta dall’inizio)', () => {
  const tardi = T0 + 80 * GIORNO;
  const s = creaLega({ code: 'AB23CD', nome: 'Primavera', giochi: ['briscola'], durata: 'sempre', inizio: tardi, adminHash: H('a'), adminNome: 'Anna', now: T0 });
  assert.equal(scadenzaDati(s), tardi + LEGA_LIMITI.datiFermi);
  const c = creaLega({ code: 'AB23CD', nome: 'Primavera', giochi: ['briscola'], inizio: tardi, fine: tardi + 3 * ORA, adminHash: H('a'), adminNome: 'Anna', now: T0 });
  assert.ok(scadenzaDati(c) > tardi + 3 * ORA);
  // dalla seconda edizione di una «sempre aperta» l'inizio si sposta da solo di mese in mese: conta solo l'ultima partita
  s.edizione = 2; s.inizio = tardi + 40 * GIORNO;
  assert.equal(scadenzaDati(s), s.ultima + LEGA_LIMITI.datiFermi);
});

// ---------- le leghe salvate prima ----------
test('le leghe salvate prima delle date (v1: «Due settimane», «Una serata», «Sempre aperta», senza formato) funzionano come prima', () => {
  const vecchia = (durata, fine) => ({ v: 1, code: 'OLD234', nome: 'Vecchia', giochi: ['briscola'], durata, formato: 'vittorie', creata: T0, inizio: T0, fine, edizione: 1,
    stato: 'in-corso', aperta: true, admin: 'm1', nextId: 3, ultima: T0,
    membri: [{ id: 'm1', keyHash: H('a'), nome: 'Anna', entrato: T0, punti: 0, partite: 0, vinte: 0, pari: 0, quando: T0, via: false, tolto: false },
      { id: 'm2', keyHash: H('b'), nome: 'Bruno', entrato: T0, punti: 0, partite: 0, vinte: 0, pari: 0, quando: T0, via: false, tolto: false }],
    partite: [], contate: 0, storico: [], albo: [], visti: [], conti: {} });
  for (const [durata, fine] of [['s2', giorniDopo(T0, 14)], ['serata', T0 + GIORNO], ['sempre', mezzanotte(2027, 1, 1)]]){
    const l = vecchia(durata, fine);
    assert.equal(registra(l, partita(['a', 'b']), T0 + ORA).contata, true, durata);
    const v = vista(l, H('a'), T0 + ORA);
    assert.equal(v.formula, 'punti', `${durata}: senza formato è la classifica a punti`);
    assert.equal(v.gara, undefined);
    assert.deepEqual(classificaDi(l).map((r) => r.punti), [3, 0]);
    assert.equal(perTavolo(l).formula, 'punti');
    entra(l, { keyHash: H('c'), nome: 'Carla', now: T0 + ORA });
    assert.equal(l.membri.length, 3, `${durata}: si entra come prima`);
    aggiorna(l, fine);
    if (durata === 'sempre'){
      assert.equal(l.edizione, 2, 'il mese dopo comincia da solo');
      assert.equal(l.albo[0].mese, '2026-12');
    } else {
      assert.equal(l.stato, 'finita');
      nuovaEdizione(l, { keyHash: H('a'), now: fine + ORA });
      assert.equal(l.fine, durata === 's2' ? giorniDopo(fine + ORA, 14) : fine + ORA + GIORNO, `${durata}: la nuova edizione dura come prima`);
      assert.equal(l.gara, undefined, 'una lega di prima non prende campi nuovi');
    }
  }
  // le durate a parole restano per le pagine vecchie ancora aperte, ma il modulo nuovo non le offre
  assert.deepEqual(Object.entries(DURATE).filter(([, d]) => d.vecchia).map(([k]) => k), ['serata', 's1', 's2', 's4']);
  const l = creaLega({ code: 'AB23CD', nome: 'Vecchia pagina', giochi: ['briscola'], durata: 's1', adminHash: H('a'), adminNome: 'Anna', now: T0 });
  assert.equal(l.fine, giorniDopo(T0, 7));
});

test('nuova edizione di una lega a date: lunga come la prima da adesso, oppure con le date nuove (con gli stessi controlli)', () => {
  const l = nuova();
  aggiorna(l, l.fine);
  errore(() => nuovaEdizione(l, { keyHash: H('a'), inizio: T0 + GIORNO, fine: T0 + GIORNO - ORA, now: T0 + 4 * ORA }), 'fine-prima');
  errore(() => nuovaEdizione(l, { keyHash: H('a'), inizio: NaN, fine: NaN, now: T0 + 4 * ORA }), 'inizio');
  nuovaEdizione(l, { keyHash: H('a'), now: T0 + 4 * ORA });
  assert.deepEqual([l.inizio, l.fine], [T0 + 4 * ORA, T0 + 7 * ORA]);
});

// ---------- l'ora di chi guarda ----------
test('fusi: il modulo dà l’ora del telefono, il server conserva l’istante, la pagina lo mostra all’ora di chi guarda', () => {
  // sabato 12 dicembre 2026 alle 21:15 scelto a Roma, a New York e a Tokyo: tre istanti diversi
  assert.equal(istanteDa('2026-12-12', '21:15', 'Europe/Rome'), Date.UTC(2026, 11, 12, 20, 15));
  assert.equal(istanteDa('2026-12-12', '21:15', 'America/New_York'), Date.UTC(2026, 11, 13, 2, 15));
  assert.equal(istanteDa('2026-12-12', '21:15', 'Asia/Tokyo'), Date.UTC(2026, 11, 12, 12, 15));
  assert.equal(istanteDa('2027-07-10', '21:15', 'Europe/Rome'), Date.UTC(2027, 6, 10, 19, 15), 'd’estate Roma è a +2');
  // il giorno in cui l'ora salta avanti: le 02:30 non esistono, diventano le 03:30
  assert.equal(istanteDa('2027-03-28', '02:30', 'Europe/Rome'), Date.UTC(2027, 2, 28, 1, 30));
  assert.equal(istanteDa('2027-03-14', '02:30', 'America/New_York'), Date.UTC(2027, 2, 14, 7, 30));
  for (const x of [['', '21:15'], ['2026-12-12', ''], ['12/12/2026', '21:15'], ['2026-12-12', '25:00'], [null, null]]) assert.ok(Number.isNaN(istanteDa(...x)), String(x));
  // andata e ritorno in ogni fuso, anche nei giorni del cambio dell'ora
  for (const fuso of ['Europe/Rome', 'America/New_York', 'Asia/Tokyo', 'Australia/Adelaide', 'UTC']){
    for (const [g, o] of [['2026-12-12', '21:15'], ['2027-03-28', '12:00'], ['2027-10-31', '20:45'], ['2027-01-01', '00:00']]){
      assert.deepEqual(campiDa(istanteDa(g, o, fuso), fuso), { giorno: g, ora: o }, `${fuso} ${g} ${o}`);
    }
  }
  // lo stesso istante, tre persone
  const inizio = Date.UTC(2026, 11, 12, 20, 15), now = Date.UTC(2026, 11, 12, 10, 0), l = { stato: 'in-corso', inizio, fine: inizio + 3 * ORA, durata: 'calendario' };
  assert.equal(inizioLega(l, now, 'Europe/Rome').breve, 'inizia oggi, 21:15');
  assert.equal(inizioLega(l, now, 'America/New_York').breve, 'inizia oggi, 15:15');
  assert.equal(inizioLega(l, now, 'Asia/Tokyo').breve, 'inizia domani, 05:15');
  assert.equal(inizioLega(l, now, 'Europe/Rome').esatta, 'alle 21:15 di sabato 12 dicembre');
  assert.equal(inizioLega(l, now - 3 * GIORNO, 'Europe/Rome').breve, 'inizia sab 12 dic, 21:15');
  assert.equal(inizioLega(l, inizio, 'Europe/Rome'), null, 'cominciata');
  assert.equal(scadenza(l, inizio, 'Europe/Rome').breve, 'fino a domani, 00:15');
  assert.equal(scadenza(l, inizio, 'America/New_York').breve, 'fino alle 18:15', 'a New York finisce lo stesso giorno');
  assert.equal(scadenza(l, now, 'Asia/Tokyo').breve, 'fino a domani, 08:15');
  assert.equal(scadenza(l, inizio - 3 * GIORNO, 'Europe/Rome').breve, 'fino a dom 13 dic, 00:15');
  assert.equal(scadenza(l, now, 'Europe/Rome').esatta, 'fino alle 00:15 di domenica 13 dicembre');
  // una fine alle 00:00 si scrive 23:59 del giorno prima, mai «mezzanotte», nell'ora di chi guarda
  const zero = { ...l, fine: istanteDa('2026-12-13', '00:00', 'Europe/Rome') };
  assert.equal(scadenza(zero, inizio, 'Europe/Rome').esatta, 'fino alle 23:59 di sabato 12 dicembre');
  assert.equal(scadenza(zero, inizio, 'America/New_York').esatta, 'fino alle 18:00 di sabato 12 dicembre');
  assert.equal(scadenza({ ...l, stato: 'finita' }, inizio, 'Europe/Rome'), null, 'finita: lo dice l’etichetta «Finita»');
});

test('il modulo propone dal quarto d’ora in corso (si gioca subito); la durata si dice in parole, mai «h» o «una serata»', () => {
  assert.equal(quartoInCorso(Date.UTC(2026, 11, 12, 20, 7)), Date.UTC(2026, 11, 12, 20, 0));
  assert.equal(quartoInCorso(Date.UTC(2026, 11, 12, 20, 15)), Date.UTC(2026, 11, 12, 20, 15));
  assert.equal(ora(quartoInCorso(Date.UTC(2026, 11, 12, 20, 7)), 'Asia/Kolkata'), '01:30', 'anche dove lo scarto è di mezz’ora');
  assert.ok(Date.UTC(2026, 11, 12, 20, 14) - quartoInCorso(Date.UTC(2026, 11, 12, 20, 14)) < CALENDARIO.ritardoMax, 'il server lo accetta');
  assert.equal(giornoRoma(Date.UTC(2026, 11, 12, 23, 30), 'Europe/Rome'), '2026-12-13');
  assert.deepEqual([3 * ORA, 2.5 * ORA, 45 * MIN, GIORNO, 5 * GIORNO + 2 * ORA, 92 * GIORNO, 0].map(quantoDura),
    ['3 ore', '2 ore e 30 minuti', '45 minuti', '1 giorno', '5 giorni e 2 ore', '92 giorni', '']);
});

// ---------- il servizio: istanti, durate di prima, interruttore dell'account ----------
test('servizio: crea con gli istanti scelti; una data che non è un numero non diventa un’altra durata', async () => {
  const now = T0 - 10 * MIN;
  const ok = await crea('AB23CD', { key: 'a'.repeat(32), nome: 'Anna', nomeLega: 'Sabato', giochi: ['briscola'], durata: 'calendario', inizio: T0, fine: T0 + 3 * ORA, formula: 'scontri' }, now);
  assert.equal(ok.status, 201);
  assert.deepEqual([ok.lega.inizio, ok.lega.fine, ok.lega.formula], [T0, T0 + 3 * ORA, 'scontri']);
  assert.equal(ok.data.lega.inizio, T0);
  const senzaDurata = await crea('AB23CD', { key: 'a'.repeat(32), nome: 'Anna', nomeLega: 'Sabato', giochi: ['briscola'], inizio: T0, fine: T0 + ORA }, now);
  assert.equal(senzaDurata.lega.durata, 'calendario');
  for (const fine of ['2026-12-13T00:15', { t: 1 }, [T0]]){
    const r = await crea('AB23CD', { key: 'a'.repeat(32), nome: 'Anna', nomeLega: 'Sabato', giochi: ['briscola'], inizio: T0, fine }, now);
    assert.equal(r.status, 400); assert.equal(r.data.error, 'fine', JSON.stringify(fine));
  }
  const vecchia = await crea('AB23CD', { key: 'a'.repeat(32), nome: 'Anna', nomeLega: 'Sabato', giochi: ['briscola'], durata: 's2' }, now);
  assert.equal(vecchia.status, 201, 'una pagina di prima ancora aperta crea con «Due settimane»');
  assert.equal(vecchia.lega.fine, giorniDopo(now, 14));
  // riparti con le date
  const l = ok.lega;
  aggiorna(l, l.fine);
  const r = await azione(l, { key: 'a'.repeat(32), azione: 'riparti', inizio: T0 + GIORNO, fine: T0 + GIORNO + 2 * ORA }, T0 + 4 * ORA);
  assert.equal(r.status, 200);
  assert.deepEqual([l.inizio, l.fine, l.gara], [T0 + GIORNO, T0 + GIORNO + 2 * ORA, null]);
  assert.equal((await azione(l, { key: 'a'.repeat(32), azione: 'prepara' }, T0 + 4 * ORA)).status, 400, 'il calendario vuole due persone');
  await azione(l, { key: 'b'.repeat(32), azione: 'entra', nome: 'Bruno' }, T0 + 4 * ORA);
  assert.equal((await azione(l, { key: 'a'.repeat(32), azione: 'prepara' }, T0 + 4 * ORA)).status, 200);
  assert.ok(l.gara.giornate);
});

test('creare senza account, come oggi; l’interruttore per il futuro «crea solo con l’account» è spento', async () => {
  assert.equal(CREA_SOLO_CON_ACCOUNT, false);
  const corpo = { key: 'b'.repeat(32), nome: 'Bruno', nomeLega: 'Giovedì', giochi: ['briscola'], durata: 'calendario', inizio: T0, fine: T0 + 3 * ORA };
  assert.equal((await crea('AB23CD', corpo, T0)).status, 201, 'oggi basta il nome');
  const no = await crea('AB23CD', corpo, T0, { soloConAccount: true });
  assert.equal(no.status, 403);
  assert.equal(no.data.error, 'account');
  assert.match(no.data.msg, /Per creare una lega devi avere un account\. Per unirti a una lega, invece, ti basta il codice\./);
  assert.equal((await crea('AB23CD', corpo, T0, { soloConAccount: true, account: { id: 'u1' } })).status, 201);
  // entrare resta per tutti, anche con l'interruttore acceso: non passa da crea()
  const l = (await crea('AB23CD', corpo, T0)).lega;
  const r = await azione(l, { key: 'c'.repeat(32), azione: 'entra', nome: 'Carla' }, T0);
  assert.equal(r.status, 200);
  const kc = await hashKey('c'.repeat(32));
  assert.equal(l.membri.find((m) => m.keyHash === kc)?.nome, 'Carla');
});
