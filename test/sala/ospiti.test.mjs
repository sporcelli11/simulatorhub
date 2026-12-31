// Gli ospiti dei tavoli (Sergio, 31/12/2026): quanti si siedono oltre a chi ha aperto il tavolo, quanti con un account,
// quanti aprono il link senza sedersi. table.js (nonSiSiede), avviso.js, sala.js (inviti), giudizio.js, admin/tavoli.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaSala, ricevi, adesso, contoVuoto, giornoVuoto } from '../../services/sala/src/sala.js';
import { riassuntoSala, improntaSala } from '../../services/sala/src/avviso.js';
import { giudica, ospitiAPartita } from '../../services/sala/src/giudizio.js';
import { unisci } from '../../services/api/src/admin/adesso.js';
import { domandaPartite, partiteDaContatori } from '../../services/api/src/admin/tavoli.js';
import { riassunto } from '../../services/api/src/tavoli-registro.js';
import { createTable, handle, arrivoDi, nonSiSiede, ospitiConAccount } from '../../services/table/src/table.js';
import { nascita, eventiStatistiche, INTESTAZIONE_AMICI, INTESTAZIONI_DEL_SERVER } from '../../services/table/src/durable.js';
import { conta } from '../../services/api/src/statistiche.js';
import { GAMES as games } from '../../games/index.js';

const T0 = Date.parse('2026-12-31T20:00:00Z'), MIN = 60_000, G = '2026-12-31', key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
const base = { codice: 'ABCDE', nato: T0, gioco: 'briscola', fase: 'salotto', persone: 1, telefoni: 1, computer: 0, tv: 0, giocate: 0, inizio: 0, mosse: 0, amici: true, ospitiAccount: 0, nonSeduti: 0 };
const nuova = () => { const s = creaSala(T0 - MIN); return { s, i: () => s.giorni[G].inviti, r: (dati, now = T0) => assert.ok(ricevi(s, { ...base, ...dati }, now)) }; };

test('un tavolo con gli amici: gli ospiti si contano una volta, anche se escono, rientrano e giocano ancora', () => {
  const { s, i, r } = nuova();
  r({}); assert.deepEqual(i(), { tavoli: 1, conOspiti: 0, senza: 0, ospiti: 0, account: 0, nonSeduti: 0 });
  r({ persone: 3, telefoni: 3, ospitiAccount: 1 }); r({ persone: 2, telefoni: 2 }); r({ persone: 3, telefoni: 3, ospitiAccount: 1, nonSeduti: 2 });
  r({ persone: 3, fase: 'partita', inizio: T0 + MIN, ospitiAccount: 1, nonSeduti: 1 }, T0 + MIN);
  assert.deepEqual(i(), { tavoli: 1, conOspiti: 1, senza: 0, ospiti: 2, account: 1, nonSeduti: 1 });
  const v = adesso(s, 0, T0).tavoli[0]; assert.deepEqual([v.ospiti, v.ospitiAccount, v.nonSeduti, v.amici], [2, 1, 1, true]);
  r({ persone: 0, telefoni: 0, fine: 'scaduto' }, T0 + 9 * MIN); assert.equal(i().senza, 0);
});

test('chi aspetta da solo si conta alla chiusura; contro il computer no, a meno che arrivi qualcuno', () => {
  const { i, r } = nuova();
  r({ codice: 'AAAAA' }); r({ codice: 'BBBBB', amici: false, computer: 3 }); r({ codice: 'CCCCC', amici: false });
  assert.equal(i().tavoli, 1);
  r({ codice: 'CCCCC', amici: false, persone: 2 });
  for (const codice of ['AAAAA', 'BBBBB']) r({ codice, amici: codice === 'AAAAA', telefoni: 0, fine: 'scaduto' }, T0 + 6 * MIN);
  assert.deepEqual(i(), { tavoli: 2, conOspiti: 1, senza: 1, ospiti: 1, account: 0, nonSeduti: 0 });
});

test('le prove e i tavoli nati prima di questo conto restano fuori', () => {
  const { i, r } = nuova();
  r({ codice: 'AAAAA', prova: true, persone: 4 }); r({ codice: 'BBBBB', amici: undefined, persone: 2 });
  assert.deepEqual(i(), { tavoli: 0, conOspiti: 0, senza: 0, ospiti: 0, account: 0, nonSeduti: 0 });
});

test('dal tavolo: ospiti con un account, chi ha aperto il tavolo non conta; il massimo resta dopo che se ne vanno', async () => {
  const t = createTable('ABCDE', T0); t.proprietario = 'utente-anna'; t.amici = true;
  const siedi = (n, att = {}) => handle(t, { role: 'p', ...att }, { t: 'ciao', name: `N${n}`, key: key(n) }, { games, now: T0 });
  await siedi(1); await siedi(2, { utente: 'utente-anna', sessione: 's' }); await siedi(3, { utente: 'utente-carlo', sessione: 's' });
  assert.equal(ospitiConAccount(t), 1);
  const r = riassuntoSala(t); assert.deepEqual([r.persone, r.ospitiAccount, r.amici, r.nonSeduti], [3, 1, true, 0]);
  assert.notEqual(improntaSala(r), improntaSala({ ...r, nonSeduti: 1 }));
  t.members.splice(1); assert.equal(riassunto(t).people, 1); assert.equal(riassunto(t, { finito: true }).people, 3);
  assert.doesNotMatch(JSON.stringify(r), /utente|N1/);
});

test('chi apre il link e se ne va si conta; chi si siede, anche dopo un ricollegamento, no; la TV mai', async () => {
  assert.deepEqual([arrivoDi('p', '1'), arrivoDi('p', '2'), arrivoDi('p', '9'), arrivoDi('p', null), arrivoDi('tv', '1')], [{ arrivo: 1 }, { arrivo: 2 }, {}, {}, {}]);
  const t = createTable('ABCDE', T0), ciao = (att, n) => handle(t, att, { t: 'ciao', name: 'Bruno', key: key(n) }, { games, now: T0 });
  assert.equal(nonSiSiede(t, { role: 'p', arrivo: 1 }), true); assert.equal(t.nonSeduti, 1);
  nonSiSiede(t, { role: 'p', arrivo: 2 }); assert.equal(t.nonSeduti, 1, 'la stessa pagina non conta due volte');
  const att = { role: 'p', arrivo: 1 }; await ciao(att, 1); assert.equal(att.arrivo, undefined); att.id = null;
  assert.equal(nonSiSiede(t, att), false, 'si era seduto, poi ha lasciato il tavolo');
  await ciao({ role: 'p', arrivo: 2 }, 2); assert.equal(t.nonSeduti, 0, 'si era collegato, è tornato e si è seduto');
  const solo = createTable('BBBBB', T0); solo.solo = true; assert.equal(nonSiSiede(solo, { role: 'p', arrivo: 1 }), false);
  // un saluto rifiutato non è un posto
  t.phase = 'partita'; const tardi = { role: 'p', arrivo: 1 }; assert.equal((await ciao(tardi, 3)).ok, false); assert.equal(nonSiSiede(t, tardi), true);
});

test('«con gli amici» lo dice solo il server; i contatori sanno quanti ospiti hanno un account', () => {
  assert.ok(INTESTAZIONI_DEL_SERVER.includes(INTESTAZIONE_AMICI));
  const nasce = (v) => nascita(createTable('ABCDE', T0), new Headers(v == null ? {} : { [INTESTAZIONE_AMICI]: v })).amici;
  assert.deepEqual([nasce('1'), nasce('0'), nasce(null)], [true, false, undefined]);
  const t = { phase: 'partita', game: 'scopa', members: [{ id: 'a' }, { id: 'b', utente: 'x' }, { id: 'c' }] };
  const [e] = eventiStatistiche({ fase: 'salotto', giocate: 0 }, t); assert.equal(e.dati.ospitiAccount, 1);
  const punti = []; conta({ STATISTICHE: { writeDataPoint: (p) => punti.push(p) } }, e.evento, e.dati); assert.deepEqual(punti[0].doubles, [1, 3, 0, 0, 0, 2]);
});

test('le partite una per una dai contatori, anche quelle vecchie', () => {
  assert.match(domandaPartite('desco', 7, 'insieme'), /double2 >= 2/); assert.doesNotMatch(domandaPartite('desco', 7, 'tutte'), /double2 >= 2/);
  const [a, b, c] = partiteDaContatori([{ quando: '2026-12-30 20:15:00', gioco: 'scopa', modo: 'tv', persone: 4, computer: 0, conaccount: 0 }, { quando: '2026-12-31 20:15:00', gioco: 'tombola', modo: 'telefoni', persone: 3, computer: 1, conaccount: 2 }, { quando: '2026-12-31 21:15:00', gioco: 'briscola', modo: 'da-soli', persone: 1, computer: 1, conaccount: 1 }]);
  assert.deepEqual([a.ospiti, a.conAccount, a.tv, a.quando.toISOString()], [3, null, true, '2026-12-30T20:15:00.000Z']);
  assert.deepEqual([b.ospiti, b.conAccount, b.computer], [2, 1, 1]); assert.deepEqual([c.ospiti, c.conAccount], [0, 0]);
});

test('«Come va»: il giudizio sui tavoli con ospiti e la media per partita', () => {
  const con = (inviti, giochi = {}) => giudica({ dal: G, giorni: [{ ...giornoVuoto(G), inviti: { ...giornoVuoto(G).inviti, ...inviti }, giochi, fonte: 'sala' }] }, 1).frasi.find((f) => f.id === 'ospiti');
  assert.equal(con({}).esito, 'presto'); assert.match(con({ tavoli: 9, conOspiti: 2, senza: 3 }).testo, /solo 5 tavoli/);
  assert.equal(con({ tavoli: 40, conOspiti: 8, senza: 30 }).esito, 'male'); assert.equal(con({ tavoli: 40, conOspiti: 35, senza: 5 }).valore, '88%');
  assert.equal(ospitiAPartita({ ...contoVuoto(), cominciate: 4, persone: 10 }), 1.5); assert.equal(ospitiAPartita(contoVuoto()), null);
  // il giorno in cui è nata la Sala viene dai contatori, ma gli ospiti dei tavoli restano
  const inviti = { ...giornoVuoto(G).inviti, tavoli: 3 };
  assert.equal(unisci({ nata: T0, giorni: [{ ...giornoVuoto(G), inviti }] }, [{ ...giornoVuoto(G), fonte: 'contatori' }])[0].inviti.tavoli, 3);
});
