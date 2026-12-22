// Il tavolo che tiene il tempo di un gioco (rules.automatica con chiave, fisso, conPersone; 22/12/2026) e l'ordine in cui
// rispondono i computer (rules.giroComputer). Un gioco finto piccolo, così le prove non dipendono dalle regole vere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, tick, stateFor, presence, wakeAt, riprendiDaSola, TABLE_LIMITS } from '../../services/table/src/table.js';

const finto = (auto) => ({ finto: { nome: 'Finto', bot: (v, legal) => legal[0], rules: {
  id: 'finto', players: { min: 2, max: 4 }, options: [],
  setup: ({ seats }) => ({ n: 0, seats, risposte: [], ordine: [] }),
  legal: (s, seat) => (s.n >= 3 ? [] : [...(s.risposte.includes(seat) ? [] : [{ type: 'rispondi' }]), ...(seat === 0 ? [{ type: 'chiudi' }] : [])]),
  apply: (s, seat, a) => { if (a.type === 'chiudi') return { ...s, n: s.n + 1, risposte: [] }; return { ...s, risposte: [...s.risposte, seat], ordine: [...s.ordine, seat] }; },
  view: (s) => s, status: (s) => ({ over: s.n >= 3, turn: null, result: s.n >= 3 ? { winners: [] } : null }),
  automatica: auto,
} } });


const chiave = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
async function tavolo(games, { persone = 2, bots = 0, ritmo = null } = {}){
  const table = createTable('ABCDE', 1000), atts = [], o = { games, now: 1000 };
  for (let i = 0; i < persone; i++){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name: ['Anna', 'Bruno', 'Carla'][i], key: chiave(i) }, o)).ok);
    atts.push(att);
  }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game: 'finto' }, o)).ok);
  for (let k = 0; k < bots; k++) assert.ok((await handle(table, atts[0], { t: 'bot', level: 'normale' }, o)).ok);
  if (ritmo) assert.ok((await handle(table, atts[0], { t: 'ritmo', ritmo }, o)).ok);
  const tutti = new Set(atts.map((a) => a.id));
  await handle(table, atts[0], { t: 'via' }, { games, now: 1000, online: tutti });
  for (const [i, att] of atts.entries()) await handle(table, att, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) }, { games, now: 1000, online: tutti });
  assert.equal(table.phase, 'partita');
  presence(table, tutti, 1000);
  return { table, atts, tutti };
}
const rispondi = (table, att, games, now, online) => handle(table, att, { t: 'mossa', action: { type: 'rispondi' } }, { games, now, online });

test('chiave: le risposte non spostano la scadenza, la domanda nuova la fa ripartire', async () => {
  const games = finto((s) => (s.n < 3 ? { seat: 0, action: { type: 'chiudi' }, ms: 10000, chiave: `domanda ${s.n}`, fisso: true } : null));
  const { table, atts, tutti } = await tavolo(games);
  assert.equal(table.auto.at, 11000);
  assert.ok((await rispondi(table, atts[0], games, 5000, tutti)).ok);
  assert.equal(table.auto.at, 11000, 'chi risponde non allunga il tempo');
  assert.ok(!stateFor(table, atts[0], { games, now: 5000, online: tutti }).legal.some((a) => a.type === 'chiudi'), 'nessun pulsante: chiude il tavolo');
  assert.equal(tick(table, { games, now: 10999 }), false);
  assert.equal(tick(table, { games, now: 11000 }), true);
  assert.equal(table.match.state.n, 1);
  assert.equal(table.auto.at, 21000, 'stesso posto e stessa mossa, ma la chiave è cambiata: si riparte da capo');
  assert.equal(wakeAt(table, 11000), 21000);
});

test('senza chiave vale la regola di prima: stesso posto e stessa mossa, stessa scadenza', async () => {
  const games = finto((s) => (s.n < 3 ? { seat: 0, action: { type: 'chiudi' }, ms: 10000 } : null));
  const { table, atts, tutti } = await tavolo(games);
  await rispondi(table, atts[1], games, 4000, tutti);
  assert.equal(table.auto.at, 11000);
  assert.equal(stateFor(table, atts[0], { games, now: 4000, online: tutti }).table.orologio, undefined, 'l’orologio si mostra solo per un tempo di gioco');
});

test('fisso: con il ritmo «calmo» un minuto resta un minuto; senza, il tempo raddoppia', async () => {
  for (const [fisso, at] of [[true, 11000], [false, 21000]]){
    const games = finto(() => ({ seat: 0, action: { type: 'chiudi' }, ms: 10000, chiave: 'x', fisso }));
    const { table } = await tavolo(games, { ritmo: 'calmo' });
    assert.equal(table.auto.at, at);
  }
});

test('orologio: telefoni e TV sanno quanto resta e quanto era in tutto', async () => {
  const games = finto((s) => ({ seat: 0, action: { type: 'chiudi' }, ms: 10000, chiave: `d${s.n}`, fisso: true }));
  const { table, atts, tutti } = await tavolo(games);
  assert.deepEqual(stateFor(table, atts[1], { games, now: 4000, online: tutti }).table.orologio, { restano: 7000, ms: 10000, chiave: 'd0' });
  assert.deepEqual(stateFor(table, { role: 'tv' }, { games, now: 20000, online: tutti }).table.orologio.restano, 0, 'mai sotto zero');
});

test('conPersone: con tutti i telefoni scollegati il tavolo aspetta, e riparte quando ne torna uno', async () => {
  for (const conPersone of [true, false]){
    const games = finto((s) => ({ seat: 0, action: { type: 'chiudi' }, ms: 10000, chiave: `d${s.n}`, conPersone }));
    const { table, tutti } = await tavolo(games);
    presence(table, new Set(), 6000);
    tick(table, { games, now: 11000 });
    assert.equal(table.match.state.n, conPersone ? 0 : 1);
    if (!conPersone) continue;
    assert.equal(table.auto.at, 11000 + TABLE_LIMITS.nessunoMs, 'riguarda di rado: con una TV accesa il tavolo non scade, e ogni volta scriverebbe');
    presence(table, new Set(), 12000);
    assert.equal(table.auto.at, 11000 + TABLE_LIMITS.nessunoMs, 'se manca ancora qualcuno non cambia niente');
    presence(table, tutti, 13000);
    assert.equal(table.auto.at, 13000 + TABLE_LIMITS.ripresaMs, 'torna una persona: si riparte tra poco');
    presence(table, tutti, 14000);
    assert.equal(table.auto.at, 13000 + TABLE_LIMITS.ripresaMs, 'e il collegamento di un altro non lo rimanda');
    assert.equal(tick(table, { games, now: 13000 + TABLE_LIMITS.ripresaMs }), true);
    assert.equal(table.match.state.n, 1);
  }
});

test('giroComputer: nelle fasi senza turno il primo computer a rispondere cambia a ogni domanda', async () => {
  const con = (giro) => { const g = finto(() => null); if (giro) g.finto.rules.giroComputer = giro; return g; };
  const primo = async (games) => {
    const { table } = await tavolo(games, { persone: 1, bots: 3 });
    while (table.match.state.ordine.length < 3) assert.ok(tick(table, { games, now: table.botAt }));
    return table.match.state.ordine;
  };
  assert.deepEqual(await primo(con(null)), [1, 2, 3]);
  assert.deepEqual(await primo(con(() => 1)), [2, 3, 1], 'si ruota tra i computer che devono ancora rispondere, non tra tutti i posti');
  assert.deepEqual(await primo(con(() => 7)), [2, 3, 1], 'il numero può essere più grande dei posti');
});

test('aParte: una mossa fuori dal giro non dà altro tempo a chi gioca e non rimanda il computer', async () => {
  const con = (aParte) => ({ finto: { nome: 'Finto', bot: (v, legal) => legal[0], rules: {
    id: 'finto', players: { min: 2, max: 4 }, options: [], ...(aParte ? { aParte: (a) => a?.type === 'dito' } : {}),
    setup: ({ seats }) => ({ turn: 0, n: 0, seats }), legal: (s, seat) => [{ type: 'dito' }, ...(seat === s.turn ? [{ type: 'gioca' }] : [])],
    apply: (s, seat, a) => (a.type === 'dito' ? { ...s, n: s.n + 1 } : { ...s, turn: (s.turn + 1) % s.seats }),
    view: (s) => s, status: (s) => ({ over: false, turn: s.turn, result: null }) } } });
  for (const aParte of [true, false]){
    const games = con(aParte), { table, atts, tutti } = await tavolo(games, { bots: 1 });
    const fino = table.scade.at, dito = (att, now) => handle(table, att, { t: 'mossa', action: { type: 'dito' } }, { games, now, online: tutti });
    assert.ok((await dito(atts[0], 5000)).ok);
    assert.equal(table.scade.at, aParte ? fino : fino + 4000);
    // tocca al computer (posto 2): il dito degli altri non lo rimanda
    for (const att of atts) await handle(table, att, { t: 'mossa', action: { type: 'gioca' } }, { games, now: 6000, online: tutti });
    const bot = table.botAt;
    assert.ok((await dito(atts[1], 6500)).ok);
    assert.equal(table.botAt, aParte ? bot : bot + 500);
    assert.ok(tick(table, { games, now: table.botAt }), 'e il computer gioca');
  }
});

test('la mossa del tavolo non si può mandare da un telefono: il tempo non si chiude prima', async () => {
  const games = finto((s) => (s.n < 3 ? { seat: 0, action: { type: 'chiudi' }, ms: 10000, chiave: `d${s.n}`, fisso: true } : null));
  const { table, atts, tutti } = await tavolo(games);
  const r = await handle(table, atts[0], { t: 'mossa', action: { type: 'chiudi' } }, { games, now: 3000, online: tutti });
  assert.equal(r.ok, false);
  assert.equal(table.match.state.n, 0);
  assert.equal(tick(table, { games, now: 11000 }), true);
});
test('dentro un tempo di gioco il computer non raddoppia l’attesa con il ritmo «calmo»', async () => {
  const quando = async (fisso) => { const games = finto((s) => ({ seat: 0, action: { type: 'chiudi' }, ms: 60000, chiave: `d${s.n}`, fisso }));
    return (await tavolo(games, { persone: 1, bots: 2, ritmo: 'calmo' })).table.botAt - 1000; };
  assert.equal(await quando(false), 2 * await quando(true));
});

test('fuoriGiro: un computer fa la sua mossa fuori dal giro mentre tocca a una persona, senza spostarle il tempo', async () => {
  const con = (fuoriGiro) => ({ finto: { nome: 'Finto', bot: (v, legal) => legal[0], rules: {
    id: 'finto', players: { min: 2, max: 4 }, options: [], aParte: (a) => a?.type === 'numero', ...(fuoriGiro ? { fuoriGiro: true } : {}),
    setup: () => ({ turn: 0, scelto: false }), legal: (s, seat) => (seat === s.turn ? [{ type: 'gioca' }] : seat === 1 && !s.scelto ? [{ type: 'numero' }] : []),
    apply: (s, seat, a) => (a.type === 'numero' ? { ...s, scelto: true } : { ...s, turn: 1 - s.turn }),
    view: (s) => s, status: (s) => ({ over: false, turn: s.turn, result: null }) } } });
  for (const si of [true, false]){
    const games = con(si), { table } = await tavolo(games, { persone: 1, bots: 1 }), fino = table.scade.at;
    if (!si){ assert.equal(table.botAt, null); continue; }
    assert.ok(tick(table, { games, now: table.botAt }));
    assert.equal(table.match.state.scelto, true);
    assert.equal(table.scade.at, fino);
    assert.equal(table.botAt, null, 'poi aspetta la persona');
  }
});

test('partita salvata prima della mossa da sola: quando il tavolo si carica la mossa torna in programma', async () => {
  const senza = finto(() => null), con = finto((s) => (s.n < 3 ? { seat: 0, action: { type: 'chiudi' }, ms: 10000, chiave: `d${s.n}` } : null));
  const { table } = await tavolo(senza);
  assert.equal(table.auto, null);
  const salvato = JSON.parse(JSON.stringify(table));
  assert.equal(riprendiDaSola(salvato, { games: con, now: 50000 }), true);
  assert.equal(salvato.auto.at, 60000);
  assert.equal(riprendiDaSola(salvato, { games: con, now: 55000 }), false, 'una volta sola: non sposta la scadenza');
  assert.equal(tick(salvato, { games: con, now: 60000 }), true);
  assert.equal(riprendiDaSola(null, { games: con }), false);
  assert.equal(riprendiDaSola(createTable('ABCDE', 0), { games: con }), false, 'nel salotto non c’è niente da riprendere');
});

test('rules.pensa e mosse a parte: i computer del Quiz non rispondono tutti insieme', async () => {
  const games = finto(() => null);
  Object.assign(games.finto.rules, { aParte: (a) => a?.type === 'rispondi', pensa: () => 4000 });
  const { table } = await tavolo(games, { persone: 1, bots: 3 });
  const quando = [];
  while (table.botAt != null && quando.length < 3){ quando.push(table.botAt); tick(table, { games, now: table.botAt }); }
  assert.equal(quando.length, 3);
  for (let i = 1; i < 3; i++) assert.ok(quando[i] - quando[i - 1] >= 4000, `risposta ${i + 1}: ${quando[i] - quando[i - 1]} ms dopo`);
});

test('mossa da sola a parte (un’accusa che scade): non ridà tutto il tempo a chi sta giocando', async () => {
  const games = { finto: { nome: 'Finto', bot: (v, legal) => legal[0], rules: {
    id: 'finto', players: { min: 2, max: 4 }, options: [], aParte: (a) => a?.type === 'scade',
    setup: () => ({ turn: 0, scaduta: false }), legal: (s, seat) => [...(seat === s.turn ? [{ type: 'gioca' }] : []), ...(seat === 1 && !s.scaduta ? [{ type: 'scade' }] : [])],
    apply: (s, seat, a) => (a.type === 'scade' ? { ...s, scaduta: true } : { ...s, turn: 1 - s.turn }),
    automatica: (s) => (s.scaduta ? null : { seat: 1, action: { type: 'scade' }, ms: 10000, chiave: 'accusa', fisso: true }),
    view: (s) => s, status: (s) => ({ over: false, turn: s.turn, result: null }) } } };
  const { table } = await tavolo(games);
  const fino = table.scade.at;
  assert.equal(tick(table, { games, now: 11000 }), true);
  assert.equal(table.match.state.scaduta, true);
  assert.equal(table.scade.at, fino);
});

test('«calmo»: la mossa a parte di chi è fuori non mette in attesa il computer', async () => {
  const games = { finto: { nome: 'Finto', bot: (v, legal) => legal[0], rules: {
    id: 'finto', players: { min: 2, max: 4 }, options: [], aParte: (a) => a?.type === 'dito', pausa: () => 2000,
    setup: ({ seats }) => ({ turn: seats - 1, n: 0 }), legal: (s, seat) => [{ type: 'dito' }, ...(seat === s.turn ? [{ type: 'gioca' }] : [])],
    apply: (s, seat, a) => (a.type === 'dito' ? { ...s, n: s.n + 1 } : { ...s, turn: 0 }),
    view: (s) => s, status: (s) => ({ over: false, turn: s.turn, result: null }) } } };
  const { table, atts, tutti } = await tavolo(games, { bots: 1, ritmo: 'calmo' });
  const bot = table.botAt;
  assert.ok(bot > 0);
  assert.ok((await handle(table, atts[0], { t: 'mossa', action: { type: 'dito' } }, { games, now: 1500, online: tutti })).ok);
  assert.equal(!!table.aspetta, false);
  assert.equal(table.botAt, bot);
});
