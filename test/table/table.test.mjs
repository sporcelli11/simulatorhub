import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick, newCode, isCode, capoOf } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
async function seated(names, now = 1000){
  const table = createTable('ABCDE', now);
  const atts = [];
  for (const [i, name] of names.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now })).ok);
    atts.push(att);
  }
  return { table, atts };
}
const send = (table, att, msg, now = 2000) => handle(table, att, msg, { games, now });

test('tavolo: codici leggibili', () => {
  for (let i = 0; i < 200; i++) assert.ok(isCode(newCode()));
  assert.ok(!isCode('ABCDI')); assert.ok(!isCode('abcde')); assert.ok(!isCode('ABCD'));
});

test('tavolo: saluto, nomi puliti, capotavola, rientro con la stessa chiave', async () => {
  const { table, atts } = await seated(['  Anna <b> ', 'Bruno']);
  assert.equal(table.members[0].name, 'Anna b');
  assert.equal(capoOf(table).id, atts[0].id);
  const again = { role: 'p' };
  await send(table, again, { t: 'ciao', name: '', key: key(1) });
  assert.equal(again.id, atts[1].id, 'stessa chiave, stesso giocatore');
  assert.equal(table.members.length, 2);
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: '', key: key(9) })).error, 'nome');
  assert.equal((await send(table, { role: 'tv' }, { t: 'ciao', name: 'TV', key: key(8) })).error, 'ruolo');
  assert.equal((await send(table, { role: 'p' }, { t: 'via' })).error, 'ospite');
});

test('tavolo: solo il capotavola sceglie e dà il via; numero di giocatori controllato', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  assert.equal((await send(table, atts[1], { t: 'gioco', game: 'briscola' })).error, 'capotavola');
  assert.equal((await send(table, atts[0], { t: 'gioco', game: 'inventato' })).error, 'gioco');
  assert.equal((await send(table, atts[0], { t: 'gioco', game: 'briscola', options: { x: 1 } })).error, 'variante');
  assert.ok((await send(table, atts[0], { t: 'gioco', game: 'briscola' })).ok);
  assert.equal((await send(table, atts[1], { t: 'via' })).error, 'capotavola');
  assert.ok((await send(table, atts[0], { t: 'via' })).ok);
  assert.equal(table.phase, 'partita');
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: 'Carla', key: key(5) })).error, 'iniziata');
});

test('tavolo: ognuno riceve solo la propria vista; la TV nessuna carta in mano', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  await send(table, atts[0], { t: 'gioco', game: 'briscola' });
  await send(table, atts[0], { t: 'via' });
  const hands = table.match.state.hands;
  const a = stateFor(table, atts[0], { games, online: new Set([atts[0].id]) });
  const b = stateFor(table, atts[1], { games });
  const tv = stateFor(table, { role: 'tv' }, { games });
  assert.deepEqual(a.view.hand, hands[0]); assert.deepEqual(b.view.hand, hands[1]);
  assert.equal(tv.view.hand, undefined); assert.equal(tv.me, null); assert.deepEqual(tv.legal, []);
  for (const c of hands[1]) assert.ok(!JSON.stringify(a).includes(`"${c}"`));
  for (const s of [a, b, tv]){ const j = JSON.stringify(s); assert.ok(!j.includes('keyHash') && !j.includes('seed') && !j.includes('"stock"')); }
  assert.equal(a.table.members[0].on, true); assert.equal(a.table.members[1].on, false);
  assert.equal(a.legal.length, 3); assert.equal(b.legal.length, 0);
});

test('tavolo: mosse validate dal tavolo, partita fino alla fine, rivincita con il mazzo che gira', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  await send(table, atts[0], { t: 'gioco', game: 'briscola' });
  await send(table, atts[0], { t: 'via' });
  assert.equal((await send(table, atts[1], { t: 'mossa', action: { type: 'gioca', card: table.match.state.hands[1][0] } })).ok, false, 'fuori turno');
  assert.equal((await send(table, atts[0], { t: 'mossa', action: { type: 'gioca', card: 'XX' } })).ok, false);
  let guard = 0;
  while (table.phase === 'partita'){
    for (const att of atts){
      const s = stateFor(table, att, { games });
      if (s.legal.length) assert.ok((await send(table, att, { t: 'mossa', action: s.legal[0] })).ok);
    }
    assert.ok(++guard < 100);
  }
  assert.equal(table.phase, 'fine');
  const end = stateFor(table, { role: 'tv' }, { games });
  assert.equal(end.status.over, true);
  assert.equal(end.status.result.points.reduce((x, y) => x + y, 0), 120);
  const first = table.seats[0];
  await send(table, atts[0], { t: 'ancora' });
  assert.equal(table.phase, 'partita');
  assert.notEqual(table.seats[0], first, 'alla rivincita comincia un altro');
});

/** Gioca la partita in corso fino alla fine con la prima mossa valida di chi può muovere. */
async function playToEnd(table, atts){
  let guard = 0;
  while (table.phase === 'partita'){
    for (const att of atts){
      const s = stateFor(table, att, { games });
      if (s.legal.length) assert.ok((await send(table, att, { t: 'mossa', action: s.legal[0] })).ok);
    }
    assert.ok(++guard < 400, 'la partita non finisce');
  }
}

test('tavolo: chi arriva tardi aspetta durante la partita, entra a partita finita e si siede alla prossima', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  await send(table, atts[0], { t: 'gioco', game: 'briscola' });
  await send(table, atts[0], { t: 'via' });
  const carla = { role: 'p' };
  const r = await send(table, carla, { t: 'ciao', name: 'Carla', key: key(7) });
  assert.equal(r.error, 'iniziata');
  assert.equal(r.msg, 'La partita è già iniziata: entri appena finisce.');
  assert.equal(table.members.length, 2, 'durante la partita nessuno si aggiunge');
  await playToEnd(table, atts);
  assert.equal(table.phase, 'fine');
  assert.ok((await send(table, carla, { t: 'ciao', name: 'Carla', key: key(7) })).ok, 'a partita finita si entra');
  assert.equal(table.members.length, 3);
  const waiting = stateFor(table, carla, { games });
  assert.equal(waiting.me.name, 'Carla');
  assert.equal(waiting.me.seat, null, 'non era seduta alla partita appena finita');
  assert.deepEqual(waiting.legal, []);
  assert.equal(waiting.view.hand, undefined, 'vede il tavolo come la TV, nessuna mano');
  assert.ok((await send(table, atts[0], { t: 'ancora' })).ok);
  assert.equal(table.phase, 'partita');
  assert.ok(table.seats.includes(carla.id), 'alla partita dopo Carla è seduta');
  assert.equal(stateFor(table, carla, { games }).view.hand.length, 3);
  // e con la partita di nuovo in corso il prossimo arrivato aspetta ancora
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: 'Dario', key: key(8) })).error, 'iniziata');
});

test('tavolo: il messaggio sul numero di giocatori dice il gioco e i numeri', async () => {
  const two = await seated(['Anna', 'Bruno']);
  await send(two.table, two.atts[0], { t: 'gioco', game: 'scopone' });
  const r = await send(two.table, two.atts[0], { t: 'via' });
  assert.equal(r.error, 'giocatori');
  assert.equal(r.msg, 'A Scopone si gioca in 4: ora siete 2.');
  const one = await seated(['Anna']);
  await send(one.table, one.atts[0], { t: 'gioco', game: 'briscola' });
  assert.equal((await send(one.table, one.atts[0], { t: 'via' })).msg, 'A Briscola si gioca in 2, 3 o 4: ora ci sei solo tu.');
  await send(one.table, one.atts[0], { t: 'gioco', game: 'mercante-in-rete' });
  assert.equal((await send(one.table, one.atts[0], { t: 'via' })).msg, 'A Mercante in rete si gioca da 3 a 20: ora ci sei solo tu.');
  // chi arriva a partita finita può far saltare il numero: la rivincita lo dice
  const four = await seated(['Anna', 'Bruno', 'Carla', 'Dario']);
  await send(four.table, four.atts[0], { t: 'gioco', game: 'briscola' });
  await send(four.table, four.atts[0], { t: 'via' });
  await playToEnd(four.table, four.atts);
  assert.ok((await send(four.table, { role: 'p' }, { t: 'ciao', name: 'Elsa', key: key(9) })).ok);
  const again = await send(four.table, four.atts[0], { t: 'ancora' });
  assert.equal(again.error, 'giocatori');
  assert.equal(again.msg, 'A Briscola si gioca in 2, 3 o 4: ora siete 5.');
  assert.equal(four.table.phase, 'fine', 'la partita non riparte');
});

test('tavolo: ogni gioco ha il suo nome per le frasi', () => {
  for (const [id, g] of Object.entries(games)) assert.ok(typeof g.rules.name === 'string' && g.rules.name.length > 2, id);
});

test('tavolo: il computer gioca quando tocca a lui, con la sua sola vista', async () => {
  const { table, atts } = await seated(['Anna']);
  await send(table, atts[0], { t: 'gioco', game: 'briscola' });
  assert.ok((await send(table, atts[0], { t: 'bot', level: 'bravo' })).ok);
  assert.equal(table.members[1].bot, 'bravo');
  await send(table, atts[0], { t: 'via' }, 5000);
  let now = 5000, guard = 0;
  while (table.phase === 'partita'){
    const s = stateFor(table, atts[0], { games });
    if (s.legal.length){ await send(table, atts[0], { t: 'mossa', action: s.legal[0] }, now); }
    else {
      assert.ok(table.botAt != null, 'il computer ha un appuntamento');
      assert.equal(tick(table, { games, now: table.botAt - 1 }), false, 'non prima del tempo');
      now = table.botAt; assert.equal(tick(table, { games, now }), true);
    }
    assert.ok(++guard < 200);
  }
  assert.equal(table.phase, 'fine');
});

test('tavolo: tombola a più giocatori, senza computer; il capotavola tiene il banco', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno', 'Carla', 'Dario', 'Elsa']);
  await send(table, atts[0], { t: 'gioco', game: 'tombola', options: { cartelle: 3 } });
  assert.equal((await send(table, atts[0], { t: 'bot' })).error, 'bot');
  await send(table, atts[0], { t: 'via' });
  assert.equal(stateFor(table, atts[3], { games }).view.cards.length, 3);
  assert.equal(stateFor(table, { role: 'tv' }, { games }).view.cards, undefined);
  assert.equal((await send(table, atts[2], { t: 'mossa', action: { type: 'estrai' } })).ok, false);
  while (table.phase === 'partita') await send(table, atts[0], { t: 'mossa', action: { type: 'estrai' } });
  assert.ok(stateFor(table, { role: 'tv' }, { games }).status.result.winners.length >= 1);
});

test('tavolo: uscire dal salotto libera il posto, durante la partita no; il capotavola passa al successivo', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno', 'Carla']);
  await send(table, atts[0], { t: 'esci' });
  assert.equal(capoOf(table).name, 'Bruno');
  await send(table, atts[1], { t: 'gioco', game: 'briscola' });
  await send(table, atts[1], { t: 'via' });
  assert.equal((await send(table, atts[2], { t: 'esci' })).error, 'iniziata');
  await send(table, atts[1], { t: 'salotto' });
  assert.equal(table.phase, 'salotto'); assert.equal(table.match, null);
});

test('tavolo: nelle fasi senza turno i computer muovono uno alla volta, ma «avanti» resta ai giocatori veri', async () => {
  // gioco finto: tutti «puntano» insieme, poi chiunque può premere «avanti»
  const finto = { id: 'finto', players: { min: 2, max: 4 },
    setup: ({ seats }) => ({ n: seats, bets: Array(seats).fill(0), phase: 'punta' }),
    legal: (s, seat) => (s.phase === 'punta' ? (s.bets[seat] ? [] : [{ type: 'punta' }]) : s.phase === 'riepilogo' ? [{ type: 'avanti' }] : []),
    apply: (s, seat, a) => { const t = structuredClone(s); if (a.type === 'punta'){ t.bets[seat] = 1; if (t.bets.every(Boolean)) t.phase = 'riepilogo'; } else t.phase = 'over'; return t; },
    view: (s) => ({ phase: s.phase }), status: (s) => ({ over: s.phase === 'over', turn: null }) };
  const gs = { finto: { rules: finto, bot: (view, legal) => legal[0] } };
  const table = createTable('ABCDE', 0); const att = { role: 'p' };
  const go = (msg, now) => handle(table, att, msg, { games: gs, now });
  await go({ t: 'ciao', name: 'Anna', key: key(1) }, 0); await go({ t: 'gioco', game: 'finto' }, 0);
  await go({ t: 'bot' }, 0); await go({ t: 'bot' }, 0); await go({ t: 'via' }, 0);
  assert.ok(table.botAt != null);
  assert.ok(tick(table, { games: gs, now: table.botAt })); assert.ok(tick(table, { games: gs, now: table.botAt }));
  assert.deepEqual(table.match.state.bets.filter(Boolean).length, 2);
  assert.equal(table.botAt, null, 'i computer hanno puntato: si aspetta Anna');
  await go({ t: 'mossa', action: { type: 'punta' } }, 9000);
  assert.equal(table.match.state.phase, 'riepilogo');
  assert.equal(table.botAt, null, 'il computer non preme «avanti» al posto di Anna');
  await go({ t: 'mossa', action: { type: 'avanti' } }, 9500);
  assert.equal(table.phase, 'fine');
});
