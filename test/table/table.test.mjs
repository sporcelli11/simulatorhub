import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick, newCode, isCode, capoOf, presence, wakeAt, nomeLibero, TABLE_LIMITS } from '../../services/table/src/table.js';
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

// backlog #15 «Siediti con un tocco»: i chip del nome (Nonna, Zio, Ospite…) si scelgono in tanti; il tavolo aggiunge un
// numero a chi arriva dopo, così ogni nome al tavolo è uno solo (le frasi «Tocca a Nonna» non sono mai ambigue)
test('tavolo: un nome già preso prende un numero, «Nonna 2», anche cambiando nome; i computer non prendono i nomi delle persone', async () => {
  const { table, atts } = await seated(['Nonna', 'nonna', 'Nonna', 'Ospite']);
  assert.deepEqual(table.members.map((m) => m.name), ['Nonna', 'nonna 2', 'Nonna 3', 'Ospite']);
  const again = { role: 'p' };
  await send(table, again, { t: 'ciao', name: 'Nonna', key: key(0) });
  assert.equal(table.members[0].name, 'Nonna', 'chi rientra con il suo nome lo tiene');
  await send(table, atts[3], { t: 'ciao', name: 'Nonna', key: key(3) });
  assert.equal(table.members[3].name, 'Nonna 4', 'cambiare nome in uno già preso: il numero');
  await send(table, atts[3], { t: 'ciao', name: 'Ospite', key: key(3) });
  assert.equal(table.members[3].name, 'Ospite', 'il proprio nome non conta contro sé stessi');
  const lungo = await seated(['Massimilianoooo', 'Massimilianoooo']);
  assert.deepEqual(lungo.table.members.map((m) => m.name), ['Massimilianoooo', 'Massimilianooo 2']);
  assert.ok(lungo.table.members.every((m) => m.name.length <= TABLE_LIMITS.nameMax), 'sempre nei 16 caratteri');
  assert.equal(nomeLibero(table, 'Bruno'), 'Bruno');
  // un computer non prende il nome di una persona; una persona che arriva dopo con il nome di un computer prende il numero
  const t2 = await seated(['Nonna Ada', 'Bruno']);
  await send(t2.table, t2.atts[0], { t: 'gioco', game: 'briscola' });
  await send(t2.table, t2.atts[0], { t: 'bot', level: 'normale' });
  assert.equal(t2.table.members[2].name, 'Zio Pino');
  assert.ok((await send(t2.table, { role: 'p' }, { t: 'ciao', name: 'Zio Pino', key: key(7) })).ok);
  assert.equal(t2.table.members[3].name, 'Zio Pino 2');
});

// salotto (revisione UX del 06/12): «Pronto» e «Sta entrando» sono segni del salotto, non del gioco
test('salotto: «pronto» lo segna chi è seduto, si vede a tutti, il via lo toglie; «entrando» è quello che dice chi ospita', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  await send(table, atts[0], { t: 'gioco', game: 'briscola' });
  assert.equal(stateFor(table, atts[0], { games }).table.members[1].pronto, false);
  assert.ok((await send(table, atts[1], { t: 'pronto', on: true })).ok);
  assert.equal(stateFor(table, atts[0], { games }).table.members[1].pronto, true, 'lo vede anche il capotavola');
  assert.equal(stateFor(table, atts[1], { games }).table.members[1].pronto, true);
  assert.ok((await send(table, atts[1], { t: 'pronto', on: false })).ok);
  assert.equal(stateFor(table, atts[0], { games }).table.members[1].pronto, false);
  await send(table, atts[1], { t: 'pronto', on: true });
  assert.ok((await send(table, atts[0], { t: 'via' })).ok);
  assert.equal(stateFor(table, atts[0], { games }).table.members[1].pronto, false, 'a ogni partita si ricomincia da «seduto»');
  assert.equal((await send(table, atts[1], { t: 'pronto', on: true })).error, 'iniziata', 'a partita iniziata non si segna');
  assert.equal((await send(table, { role: 'p' }, { t: 'pronto', on: true })).error, 'ospite', 'chi non ha detto il nome non è seduto');
  assert.equal(stateFor(table, atts[0], { games }).table.entrando, 0);
  assert.equal(stateFor(table, atts[0], { games, entrando: 2 }).table.entrando, 2, 'quanti sono collegati e non hanno ancora il nome');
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
    assert.ok(++guard < 400);
  }
  assert.equal(table.phase, 'fine');
  const end = stateFor(table, { role: 'tv' }, { games });
  assert.equal(end.status.over, true);
  // al meglio di 3 (di base): chi vince ha 2 smazzate; i punti dell'ultima smazzata fanno 120
  assert.equal(Math.max(...end.status.result.smazzate), 2);
  assert.equal(end.view.points.reduce((x, y) => x + y, 0), 120);
  const first = table.seats[0];
  await send(table, atts[0], { t: 'ancora' });
  assert.equal(table.phase, 'partita');
  assert.notEqual(table.seats[0], first, 'alla rivincita comincia un altro');
});

// la serata (scelta D5): partite giocate e vittorie di ognuno tra un gioco e l'altro, solo nei giochi con i vincitori per posto o squadra
test('serata: ogni partita finita somma una partita e una vittoria a chi ha vinto; un gioco senza vincitori per posto non conta', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  assert.equal(stateFor(table, atts[0], { games }).table.serata, null, "prima di giocare non c'è serata");
  await send(table, atts[0], { t: 'gioco', game: 'briscola' });
  await send(table, atts[0], { t: 'via' });
  let guard = 0;
  while (table.phase === 'partita'){
    for (const att of atts){ const s = stateFor(table, att, { games }); if (s.legal.length) await send(table, att, { t: 'mossa', action: s.legal[0] }); }
    assert.ok(++guard < 400);
  }
  const uno = stateFor(table, atts[0], { games }).table.serata;
  assert.equal(uno.partite, 1);
  const vinte = uno.voci.reduce((x, v) => x + v.n, 0);
  const patta = stateFor(table, atts[0], { games }).status.result.draw;
  assert.equal(vinte, patta ? 0 : 1, 'una vittoria in due, nessuna se è patta');
  await send(table, atts[0], { t: 'ancora' });
  guard = 0;
  while (table.phase === 'partita'){
    for (const att of atts){ const s = stateFor(table, att, { games }); if (s.legal.length) await send(table, att, { t: 'mossa', action: s.legal[0] }); }
    assert.ok(++guard < 400);
  }
  const due = stateFor(table, atts[1], { games }).table.serata;
  assert.equal(due.partite, 2);
  assert.deepEqual(due.voci.map((v) => v.id), table.members.map((m) => m.id), 'una voce per ognuno al tavolo');
  assert.ok(due.voci.reduce((x, v) => x + v.n, 0) <= 2);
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
  assert.equal(r.msg, 'La partita è già iniziata: potrai sederti appena finisce.');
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
  assert.equal((await send(one.table, one.atts[0], { t: 'via' })).msg, 'A Mercante in fiera si gioca da 3 a 20: ora ci sei solo tu.');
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

test('tavolo: tombola contro il computer (studio «Dove e contro chi», 07/12): i computer tengono le cartelle, il banco resta alla persona', async () => {
  const { table, atts } = await seated(['Anna']);
  await send(table, atts[0], { t: 'gioco', game: 'tombola' });
  for (let i = 0; i < 3; i++) assert.ok((await send(table, atts[0], { t: 'bot', level: 'normale' })).ok);
  assert.ok((await send(table, atts[0], { t: 'via' })).ok);
  assert.equal(table.seats[0], atts[0].id, 'Anna al posto 0: tiene il banco');
  assert.equal(table.botAt ?? null, null, 'il computer non ha mosse da fare');
  for (let now = 0, k = 0; table.phase === 'partita' && k < 2000; k++){ now = Math.max(now + 1, wakeAt(table) ?? 0); tick(table, { games, now }); }   // i numeri escono da soli
  assert.equal(table.phase, 'fine');
});

test('tavolo: il livello di un computer seduto lo cambia il capotavola nel salotto, non in partita (livello)', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  await send(table, atts[0], { t: 'gioco', game: 'briscola' });
  await send(table, atts[0], { t: 'bot', level: 'facile' });
  const c = table.members.find((m) => m.bot);
  assert.equal((await send(table, atts[1], { t: 'livello', id: c.id, level: 'bravo' })).error, 'capotavola');
  assert.equal((await send(table, atts[0], { t: 'livello', id: c.id, level: 'fortissimo' })).error, 'livello');
  assert.equal((await send(table, atts[0], { t: 'livello', id: 'nessuno', level: 'bravo' })).error, 'bot');
  assert.ok((await send(table, atts[0], { t: 'livello', id: c.id, level: 'bravo' })).ok);
  assert.equal(table.members.find((m) => m.id === c.id).bot, 'bravo');
  assert.equal(table.members.indexOf(c), 2, 'stesso posto in elenco, stesso nome');
  await send(table, atts[0], { t: 'via' });
  assert.equal((await send(table, atts[0], { t: 'livello', id: c.id, level: 'facile' })).error, 'iniziata');
});

test('tavolo: tombola a più giocatori; il capotavola tiene il banco', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno', 'Carla', 'Dario', 'Elsa']);
  await send(table, atts[0], { t: 'gioco', game: 'tombola', options: { cartelle: 3 } });
  await send(table, atts[0], { t: 'via' });
  assert.equal(stateFor(table, atts[3], { games }).view.cards.length, 3);
  assert.equal(stateFor(table, { role: 'tv' }, { games }).view.cards, undefined);
  assert.equal((await send(table, atts[2], { t: 'mossa', action: { type: 'estrai' } })).ok, false);
  for (let now = 0, k = 0; table.phase === 'partita' && k < 2000; k++){ now = Math.max(now + 1, wakeAt(table) ?? 0); tick(table, { games, now }); }   // i numeri escono da soli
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

/** Gioca con la prima mossa valida (e i computer quando tocca a loro) finché `stop` non è vero. online: chi è collegato. */
async function playUntil(table, atts, stop, online, now = 3000){
  let guard = 0;
  while (!stop(table)){
    let did = false;
    for (const att of atts){
      const s = stateFor(table, att, { games, online });
      if (s.legal.length && !stop(table)){ assert.ok((await handle(table, att, { t: 'mossa', action: s.legal[0] }, { games, now, online })).ok); did = true; }
    }
    if (!did && table.botAt != null){ now = table.botAt; tick(table, { games, now, rnd: () => 0.5 }); did = true; }
    assert.ok(did, 'nessuno può muovere');
    assert.ok(++guard < 600, 'non ci si arriva');
  }
  return now;
}

test('tavolo: le carte le ridà il capotavola; se è scollegato il primo collegato; mai il computer (C-4)', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  const [anna, bruno] = atts;
  await send(table, anna, { t: 'gioco', game: 'scopa' });
  await send(table, anna, { t: 'bot', level: 'facile' });
  await send(table, anna, { t: 'via' });
  const both = new Set([anna.id, bruno.id]);
  const now = await playUntil(table, atts, (t) => t.match.state.phase === 'smazzata', both);
  // tutti e due collegati: solo Anna ha «avanti»; Bruno no, e se lo manda riceve «capotavola»
  assert.deepEqual(stateFor(table, anna, { games, online: both }).legal, [{ type: 'avanti' }]);
  assert.deepEqual(stateFor(table, bruno, { games, online: both }).legal, []);
  assert.equal(table.botAt, null, 'il computer non ridà le carte al posto delle persone');
  const r = await handle(table, bruno, { t: 'mossa', action: { type: 'avanti' } }, { games, now, online: both });
  assert.equal(r.error, 'capotavola');
  assert.equal(r.msg, 'Anna deve dare le carte.');
  assert.equal(table.match.state.phase, 'smazzata', 'la mano non riparte');
  // la TV e chi non è seduto non hanno mosse
  assert.deepEqual(stateFor(table, { role: 'tv' }, { games, online: both }).legal, []);
  // Anna scollegata: «avanti» passa a Bruno, il primo collegato
  const onlyBruno = new Set([bruno.id]);
  assert.deepEqual(stateFor(table, bruno, { games, online: onlyBruno }).legal, [{ type: 'avanti' }]);
  assert.deepEqual(stateFor(table, anna, { games, online: onlyBruno }).legal, []);
  assert.equal((await handle(table, anna, { t: 'mossa', action: { type: 'avanti' } }, { games, now, online: onlyBruno })).msg, 'Bruno deve dare le carte.');
  // nessuno collegato (o chi ospita non lo dice): resta il capotavola
  assert.deepEqual(stateFor(table, anna, { games }).legal, [{ type: 'avanti' }]);
  assert.deepEqual(stateFor(table, bruno, { games }).legal, []);
  assert.ok((await handle(table, bruno, { t: 'mossa', action: { type: 'avanti' } }, { games, now, online: onlyBruno })).ok);
  assert.equal(table.match.state.phase, 'play', 'Bruno ha dato le carte');
  assert.equal(capoOf(table).id, anna.id, 'il capotavola resta Anna');
});

test('tavolo: Sette e mezzo, le carte le dà il banco anche se è il computer; chiude la partita il capotavola', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  const [anna, bruno] = atts;
  await send(table, anna, { t: 'gioco', game: 'sette-e-mezzo' });
  await send(table, anna, { t: 'bot' });
  await send(table, anna, { t: 'via' });
  const all = new Set([anna.id, bruno.id]);
  const now = await playUntil(table, atts, (t) => t.match.state.phase === 'riepilogo', all);
  const S = table.match.state;
  assert.equal(S.banco, 0, 'alla prima mano il banco è del capotavola');
  assert.deepEqual(stateFor(table, anna, { games, online: all }).legal, [{ type: 'chiudi' }], 'le carte le ridà il tavolo da solo');
  // banco a Bruno (non capotavola): chiudere la partita spetta ad Anna
  S.banco = 1;
  assert.deepEqual(stateFor(table, bruno, { games, online: all }).legal, []);
  assert.deepEqual(stateFor(table, anna, { games, online: all }).legal, [{ type: 'chiudi' }]);
  assert.equal((await handle(table, bruno, { t: 'mossa', action: { type: 'chiudi' } }, { games, now, online: all })).msg, 'Anna deve chiudere la partita.');
  // banco al computer: prima di questa correzione il tavolo si fermava (al capotavola restava solo «chiudi»)
  S.banco = 2;
  assert.ok(table.auto.at > now);
  assert.ok(tick(table, { games, now: table.auto.at, online: all }), 'la mano nuova parte da sola');
  assert.equal(table.match.state.hand, 2);
  assert.equal(table.match.state.phase, 'giro');
});

test('tavolo: il computer che ridà le carte aspetta di più, perché il riepilogo si legga', async () => {
  // gioco finto: al riepilogo le carte le dà il posto 1 (un computer), il posto 0 può solo chiudere
  const finto = { id: 'finto', players: { min: 2, max: 2 },
    setup: () => ({ phase: 'gioca', hand: 1 }),
    legal: (s, seat) => (s.phase === 'gioca' ? (seat === 0 ? [{ type: 'gioca' }] : []) : seat === 1 ? [{ type: 'avanti' }, { type: 'chiudi' }] : [{ type: 'chiudi' }]),
    apply: (s, seat, a) => (a.type === 'gioca' ? { ...s, phase: 'riepilogo' } : a.type === 'avanti' ? { phase: 'gioca', hand: s.hand + 1 } : { ...s, phase: 'over' }),
    view: (s) => ({ ...s }), status: (s) => ({ over: s.phase === 'over', turn: null }) };
  const gs = { finto: { rules: finto, bot: (view, legal) => (legal.every((a) => a.type === 'chiudi') ? null : legal[0]) } };
  const table = createTable('ABCDE', 0); const att = { role: 'p' };
  const go = (msg, now) => handle(table, att, msg, { games: gs, now });
  await go({ t: 'ciao', name: 'Anna', key: key(1) }, 0); await go({ t: 'gioco', game: 'finto' }, 0);
  await go({ t: 'bot' }, 0); await go({ t: 'via' }, 0);
  assert.equal(table.botAt, null);
  await go({ t: 'mossa', action: { type: 'gioca' } }, 1000);
  assert.equal(table.botAt, 1000 + TABLE_LIMITS.botServiceDelayMs);
  assert.ok(TABLE_LIMITS.botServiceDelayMs > TABLE_LIMITS.botDelayMs);
  assert.deepEqual(stateFor(table, att, { games: gs }).legal, [{ type: 'chiudi' }]);
  assert.ok(tick(table, { games: gs, now: table.botAt }));
  assert.equal(table.match.state.hand, 2, 'il computer ha dato le carte, non ha chiuso la partita');
});

test('tavolo: il capotavola scollegato da più di 60 s passa il ruolo al primo collegato; se torna prima resta lui (C-5)', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno', 'Carla']);
  const [anna, bruno, carla] = atts;
  const AWAY = TABLE_LIMITS.capoAwayMs;
  assert.equal(AWAY, 60000);
  const on = (...xs) => new Set(xs.map((a) => a.id));
  assert.equal(presence(table, on(anna, bruno, carla), 0), false);
  assert.equal(wakeAt(table, 0), null, 'niente da aspettare');
  // Anna cade, torna dopo 50 s: resta lei
  assert.equal(presence(table, on(bruno, carla), 1000), false);
  assert.equal(wakeAt(table, 1000), 1000 + AWAY, 'chi ospita si sveglia alla scadenza');
  assert.equal(presence(table, on(bruno, carla), 1000 + AWAY - 1), false);
  assert.equal(presence(table, on(anna, bruno, carla), 51000), false);
  assert.equal(capoOf(table).id, anna.id);
  assert.equal(table.away, null);
  // Anna cade di nuovo, e anche Bruno: dopo 60 s il ruolo va a Carla, la prima collegata
  presence(table, on(bruno, carla), 100000);
  assert.equal(presence(table, on(carla), 100000 + AWAY - 1), false);
  assert.equal(presence(table, on(carla), 100000 + AWAY), true);
  assert.equal(capoOf(table).id, carla.id);
  assert.equal(wakeAt(table, 100000 + AWAY), 100000 + TABLE_LIMITS.fuoriMs, 'solo il posto di Anna, da liberare dopo 10 minuti');
  // Anna torna: il ruolo resta a Carla, e solo Carla sceglie e dà il via
  assert.equal(presence(table, on(anna, bruno, carla), 200000), false);
  assert.equal(capoOf(table).id, carla.id);
  const s = stateFor(table, anna, { games, online: on(anna, bruno, carla) });
  assert.equal(s.me.capo, false);
  assert.deepEqual(s.table.members.filter((m) => m.capo).map((m) => m.name), ['Carla']);
  assert.equal((await send(table, anna, { t: 'gioco', game: 'briscola' })).error, 'capotavola');
  assert.ok((await send(table, carla, { t: 'gioco', game: 'briscola' })).ok);
  // se nessuno è collegato il ruolo aspetta: passa appena qualcuno torna, e niente sveglie a vuoto
  presence(table, on(), 300000);
  assert.equal(presence(table, on(), 300000 + AWAY * 2), false);
  assert.equal(capoOf(table).id, carla.id);
  assert.equal(wakeAt(table, 300000 + AWAY * 2), 300000 + TABLE_LIMITS.fuoriMs, 'scadenza passata: non si richiama il tavolo di continuo');
  assert.equal(presence(table, on(bruno), 300000 + AWAY * 2 + 5), true);
  assert.equal(capoOf(table).id, bruno.id);
  // chi esce dal salotto lascia il ruolo al primo giocatore vero, come prima
  await send(table, bruno, { t: 'esci' });
  assert.equal(capoOf(table).id, anna.id);
});

test('tavolo: in partita il capotavola che non torna passa il ruolo, e con il ruolo le carte da ridare', async () => {
  // durante la partita: Anna (capotavola) cade, dopo 60 s Bruno diventa capotavola e ridà le carte
  const { table, atts } = await seated(['Anna', 'Bruno']);
  const [anna, bruno] = atts;
  await send(table, anna, { t: 'gioco', game: 'scopa' });
  await send(table, anna, { t: 'via' });
  const both = new Set([anna.id, bruno.id]), onlyBruno = new Set([bruno.id]);
  const now = await playUntil(table, atts, (t) => t.match.state.phase === 'smazzata', both);
  presence(table, onlyBruno, now);
  assert.equal(wakeAt(table, now), now + TABLE_LIMITS.capoAwayMs);
  assert.ok(presence(table, onlyBruno, now + TABLE_LIMITS.capoAwayMs));
  assert.equal(capoOf(table).id, bruno.id);
  // Anna rientra: ora le carte le dà Bruno, che è il capotavola
  assert.deepEqual(stateFor(table, anna, { games, online: both }).legal, []);
  assert.deepEqual(stateFor(table, bruno, { games, online: both }).legal, [{ type: 'avanti' }]);
  assert.equal((await handle(table, anna, { t: 'mossa', action: { type: 'avanti' } }, { games, now, online: both })).msg, 'Bruno deve dare le carte.');
});

test('tavolo: «Usa questo schermo come tavolo» (esci prima della TV): il ruolo passa subito a chi è collegato, il posto non resta (#4)', async () => {
  // Anna apre il tavolo e sceglie la Briscola; Bruno è entrato ma ora è scollegato, Carla è collegata. Anna fa del suo
  // telefono il tavolo: prima di passare a #/tv/CODE manda «esci».
  const { table, atts } = await seated(['Anna', 'Bruno', 'Carla']);
  const [anna, bruno, carla] = atts;
  const on = (...xs) => new Set(xs.map((a) => a.id));
  assert.ok((await send(table, anna, { t: 'gioco', game: 'briscola' })).ok);
  assert.ok((await handle(table, anna, { t: 'esci' }, { games, now: 2000, online: on(anna, carla) })).ok);
  // il ruolo va subito a Carla, la prima collegata: niente 60 s di attesa e niente sveglia
  assert.equal(capoOf(table).id, carla.id);
  assert.equal(presence(table, on(carla), 2000), false);
  assert.equal(table.away, null);
  assert.equal(wakeAt(table, 2000), 2000 + TABLE_LIMITS.fuoriMs, 'solo il posto di Bruno, che manca');
  assert.deepEqual(stateFor(table, carla, { games, online: on(carla) }).table.members.map((m) => [m.name, m.capo]), [['Bruno', false], ['Carla', true]]);
  // Bruno se ne va anche lui; Carla chiama il computer e dà il via: al tavolo solo Carla e il computer
  assert.ok((await handle(table, bruno, { t: 'esci' }, { games, now: 2100, online: on(carla) })).ok);
  assert.ok((await send(table, carla, { t: 'bot', level: 'facile' })).ok);
  assert.ok((await handle(table, carla, { t: 'via' }, { games, now: 2200, online: on(carla) })).ok);
  assert.ok((await handle(table, carla, { t: 'numero', impronta: table.mescola.impronta, numero: 'c'.repeat(32) }, { games, now: 2200, online: on(carla) })).ok);
  assert.equal(table.phase, 'partita');
  assert.equal(table.seats.length, 2);
  assert.ok(!table.seats.includes(anna.id) && !table.seats.includes(bruno.id), 'nessun posto per chi è uscito');
  const s = stateFor(table, carla, { games, online: on(carla) });
  const diTurno = s.table.members.find((m) => m.seat === s.status.turn);
  assert.ok(diTurno && diTurno.on, 'di turno c’è un giocatore collegato o il computer');
  assert.deepEqual(s.table.members.map((m) => m.name).sort(), ['Carla', 'Nonna Ada']);
});

test('tavolo: il capotavola che esce da solo lascia il tavolo senza capotavola; il primo che entra lo è (#4)', async () => {
  const { table, atts } = await seated(['Anna']);
  const [anna] = atts;
  await send(table, anna, { t: 'gioco', game: 'scopa' });
  assert.ok((await handle(table, anna, { t: 'esci' }, { games, now: 2000, online: new Set([anna.id]) })).ok);
  assert.equal(capoOf(table), null);
  assert.equal(table.game, 'scopa', 'il gioco scelto resta per chi arriva');
  const dario = { role: 'p' };
  assert.ok((await handle(table, dario, { t: 'ciao', name: 'Dario', key: key(9) }, { games, now: 3000 })).ok);
  assert.equal(capoOf(table).id, dario.id);
  assert.ok((await send(table, dario, { t: 'bot' })).ok);
  assert.ok((await send(table, dario, { t: 'via' })).ok);
});

test('tavolo: via e «esci» quasi insieme, il via arriva prima: il posto resta e lo stato lo dice già (#4)', async () => {
  // Bruno tocca «Usa questo schermo come tavolo» mentre Carla, capotavola, tocca «Via!». Il telefono di Bruno passa alla
  // TV solo con la conferma dell'uscita: qui riceve invece lo stato della partita con il suo posto (main.js resta).
  const { table, atts } = await seated(['Carla', 'Bruno']);
  const [carla, bruno] = atts;
  const on = new Set([carla.id, bruno.id]);
  assert.ok((await send(table, carla, { t: 'gioco', game: 'scopa' })).ok);
  assert.ok((await handle(table, carla, { t: 'via' }, { games, now: 2000, online: on })).ok);
  const imp = table.mescola.impronta;
  for (const [att, n] of [[carla, 'c'], [bruno, 'b']]) await handle(table, att, { t: 'numero', impronta: imp, numero: n.repeat(32) }, { games, now: 2000, online: on });
  const s = stateFor(table, bruno, { games, online: on });
  assert.equal(s.table.phase, 'partita');
  assert.notEqual(s.me.seat, null);
  const r = await handle(table, bruno, { t: 'esci' }, { games, now: 2100, online: on });
  assert.equal(r.error, 'iniziata');
  assert.equal(r.msg, 'Il posto resta tuo per tutta la partita: puoi rientrare quando vuoi.');
  assert.equal(r.changed, false);
  assert.ok(bruno.id, 'il collegamento di Bruno resta legato al suo posto');
  assert.deepEqual(table.members.map((m) => m.name), ['Carla', 'Bruno']);
  assert.ok(table.seats.includes(bruno.id));
  assert.equal(capoOf(table).id, carla.id);
});

test('tavolo: una mossa del computer non valida, o un errore del computer, non ferma il tavolo: vale la prima valida', async () => {
  // gioco finto a turni: ognuno, al suo turno, gioca una delle due carte che ha; tre giri e finisce
  const finto = { id: 'finto', players: { min: 2, max: 2 },
    setup: () => ({ turn: 0, giocate: [] }),
    legal: (s, seat) => (s.giocate.length < 6 && seat === s.turn ? [{ type: 'gioca', card: `a${seat}` }, { type: 'gioca', card: `b${seat}` }] : []),
    apply: (s, seat, a) => ({ turn: 1 - s.turn, giocate: [...s.giocate, a.card] }),
    view: (s) => ({ ...s }), status: (s) => ({ over: s.giocate.length >= 6, turn: s.giocate.length >= 6 ? null : s.turn }) };
  let sbaglia = 'mossa';
  const bot = () => { if (sbaglia === 'errore') throw new Error('computer guasto'); return { type: 'gioca', card: 'carta-che-non-ha' }; };
  const gs = { finto: { rules: finto, bot } };
  const table = createTable('ABCDE', 0); const att = { role: 'p' };
  const go = (msg, now) => handle(table, att, msg, { games: gs, now });
  await go({ t: 'ciao', name: 'Anna', key: key(1) }, 0); await go({ t: 'gioco', game: 'finto' }, 0);
  await go({ t: 'bot' }, 0); await go({ t: 'via' }, 0);
  await go({ t: 'mossa', action: { type: 'gioca', card: 'b0' } }, 100);
  assert.ok(table.botAt != null, 'tocca al computer');
  assert.equal(tick(table, { games: gs, now: table.botAt }), true, 'la mossa sbagliata non lancia: il computer gioca');
  assert.deepEqual(table.match.state.giocate, ['b0', 'a1'], 'al posto della mossa non valida, la prima valida');
  assert.equal(table.botAt, null, 'di nuovo il turno di Anna');
  sbaglia = 'errore';
  await go({ t: 'mossa', action: { type: 'gioca', card: 'a0' } }, 5000);
  assert.equal(tick(table, { games: gs, now: table.botAt }), true, 'anche se il computer si rompe, il tavolo va avanti');
  assert.deepEqual(table.match.state.giocate, ['b0', 'a1', 'a0', 'a1']);
});

// la tovaglia del tavolo (packages/giocatore/src/tovaglie.js): la sceglie il capotavola, anche in partita; la vedono
// tutti, la TV compresa; Natale solo dal 1° dicembre al 6 gennaio, poi il tavolo torna verde da solo
test('tavolo: tovaglia Verde o Natale: la sceglie il capotavola, la vedono tutti, fuori stagione torna verde', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  const [anna, bruno] = atts;
  const dicembre = new Date(2026, 11, 10).getTime(), giugno = new Date(2026, 5, 1).getTime();
  assert.equal(stateFor(table, bruno, { games }).table.tovaglia, 'verde', 'il verde è il tavolo di base');
  assert.equal((await send(table, bruno, { t: 'tovaglia', tovaglia: 'natale' }, dicembre)).error, 'capotavola');
  assert.equal((await send(table, anna, { t: 'tovaglia', tovaglia: 'oro' }, dicembre)).error, 'tovaglia');
  assert.equal((await send(table, anna, { t: 'tovaglia', tovaglia: 'toString' }, dicembre)).error, 'tovaglia');
  assert.equal((await send(table, anna, { t: 'tovaglia' }, dicembre)).error, 'tovaglia');
  assert.equal((await send(table, anna, { t: 'tovaglia', tovaglia: 'natale' }, giugno)).error, 'tovaglia', 'a giugno Natale non c\'è');
  assert.ok((await send(table, anna, { t: 'tovaglia', tovaglia: 'natale' }, dicembre)).ok);
  assert.equal(table.tovaglia, 'natale');
  // in partita si cambia lo stesso: si guarda e basta
  await send(table, anna, { t: 'gioco', game: 'briscola' });
  assert.ok((await send(table, anna, { t: 'via' }, 5000)).ok);
  assert.ok((await send(table, anna, { t: 'tovaglia', tovaglia: 'verde' }, dicembre)).ok);
  assert.ok((await send(table, anna, { t: 'tovaglia', tovaglia: 'natale' }, dicembre)).ok);
  const { tovagliaDelTavolo } = await import('../../packages/giocatore/src/tovaglie.js');
  assert.equal(tovagliaDelTavolo('natale', new Date(dicembre)), 'natale');
  assert.equal(tovagliaDelTavolo('natale', new Date(2027, 0, 6)), 'natale', 'fino all\'Epifania');
  assert.equal(tovagliaDelTavolo('natale', new Date(2027, 0, 7)), 'verde', 'dopo torna verde da solo');
  assert.equal(tovagliaDelTavolo(undefined), 'verde', 'i tavoli di prima sono verdi');
  assert.equal(tovagliaDelTavolo('hasOwnProperty'), 'verde');
  // nello stato di tutti, TV compresa (oggi: la data vera decide se Natale c'è)
  assert.equal(stateFor(table, { role: 'tv' }, { games }).table.tovaglia, tovagliaDelTavolo('natale'));
});

// 01-voce-degli-utenti.md, voce 28 «Ritmo calmo» (schema P12): il capotavola lo sceglie prima della partita, il tavolo
// lo scrive nello stato di tutti, il computer aspetta il doppio (anche dopo il riepilogo di una mano)
test('tavolo: ritmo «normale» o «calmo»: lo sceglie il capotavola fuori dalla partita, lo vedono tutti, il computer aspetta il doppio', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  const [anna, bruno] = atts;
  assert.equal(table.ritmo, 'normale');
  assert.equal(stateFor(table, bruno, { games }).table.ritmo, 'normale');
  assert.equal((await send(table, bruno, { t: 'ritmo', ritmo: 'calmo' })).error, 'capotavola');
  assert.equal((await send(table, anna, { t: 'ritmo', ritmo: 'lentissimo' })).error, 'ritmo');
  assert.equal((await send(table, anna, { t: 'ritmo' })).error, 'ritmo');
  assert.equal((await send(table, anna, { t: 'ritmo', ritmo: 'toString' })).error, 'ritmo', 'solo i ritmi veri, niente nomi ereditati');
  assert.ok((await send(table, anna, { t: 'ritmo', ritmo: 'calmo' })).ok);
  assert.equal(stateFor(table, bruno, { games }).table.ritmo, 'calmo', 'tutti lo vedono');
  assert.equal(stateFor(table, { role: 'tv' }, { games }).table.ritmo, 'calmo', 'anche la TV');
  // un tavolo salvato prima del ritmo vale «normale»
  assert.equal(stateFor({ ...table, ritmo: undefined }, bruno, { games }).table.ritmo, 'normale');
  // in partita non si cambia
  await send(table, anna, { t: 'gioco', game: 'briscola' });
  await send(table, bruno, { t: 'esci' });
  assert.ok((await send(table, anna, { t: 'bot', level: 'bravo' })).ok);
  assert.ok((await send(table, anna, { t: 'via' }, 5000)).ok);
  assert.equal((await send(table, anna, { t: 'ritmo', ritmo: 'normale' })).error, 'iniziata');
  // il computer: 2 × botDelayMs dopo la mossa che gli passa il turno
  let now = 5000, visti = 0;
  for (let i = 0; i < 12 && table.phase === 'partita'; i++){
    const s = stateFor(table, anna, { games });
    if (s.legal.length){ now += 1000; await send(table, anna, { t: 'mossa', action: s.legal[0] }, now); }
    if (table.botAt != null){
      assert.equal(table.botAt - now, 2 * TABLE_LIMITS.botDelayMs, 'con «calmo» il computer aspetta il doppio');
      visti++;
      now = table.botAt; tick(table, { games, now });
    }
  }
  assert.ok(visti > 2, `il computer ha giocato (${visti})`);
});

test('tavolo: ritmo «calmo» e computer al banco: il riepilogo della mano resta il doppio', async () => {
  const finto = { id: 'finto', players: { min: 2, max: 2 },
    setup: () => ({ phase: 'gioca', hand: 1 }),
    legal: (s, seat) => (s.phase === 'gioca' ? (seat === 0 ? [{ type: 'gioca' }] : []) : seat === 1 ? [{ type: 'avanti' }, { type: 'chiudi' }] : [{ type: 'chiudi' }]),
    apply: (s, seat, a) => (a.type === 'gioca' ? { ...s, phase: 'riepilogo' } : a.type === 'avanti' ? { phase: 'gioca', hand: s.hand + 1 } : { ...s, phase: 'over' }),
    view: (s) => ({ ...s }), status: (s) => ({ over: s.phase === 'over', turn: null }) };
  const gs = { finto: { rules: finto, bot: (view, legal) => (legal.every((a) => a.type === 'chiudi') ? null : legal[0]) } };
  const table = createTable('ABCDE', 0); const att = { role: 'p' };
  const go = (msg, now) => handle(table, att, msg, { games: gs, now });
  await go({ t: 'ciao', name: 'Anna', key: key(1) }, 0); await go({ t: 'gioco', game: 'finto' }, 0);
  assert.ok((await go({ t: 'ritmo', ritmo: 'calmo' }, 0)).ok);
  await go({ t: 'bot' }, 0); await go({ t: 'via' }, 0);
  await go({ t: 'mossa', action: { type: 'gioca' } }, 1000);
  assert.equal(table.botAt, 1000 + 2 * TABLE_LIMITS.botServiceDelayMs);
});

test('tavolo: Cucù «Ognuno gira la sua», «Gira tutte» (giratutte) a chi fa le mosse di servizio; il computer gira la sua, mai tutte', async () => {
  const { table, atts } = await seated(['Anna', 'Bruno']);
  const [anna, bruno] = atts;
  // con la regola di Wikipedia (re e cavallo si mostrano allo scambio): con le regole di base (G23) un re o un cavallo
  // già scoperto non si gira, e chi lo ha non avrebbe la mossa «gira»
  await send(table, anna, { t: 'gioco', game: 'cucu', options: { girata: 'ognuno la sua', scoperte: 'allo scambio', ponte: false } });
  await send(table, anna, { t: 'bot', level: 'normale' });
  await send(table, anna, { t: 'via' });
  const both = new Set([anna.id, bruno.id]);
  // il giro: tutti tengono la carta (il computer, mazziere, al suo turno)
  let now = 3000;
  while (table.match.state.phase === 'giro'){
    const s = table.match.state, seat = s.turn, att = atts.find((a) => table.seats[seat] === a.id);
    if (att) assert.ok((await handle(table, att, { t: 'mossa', action: { type: 'tengo' } }, { games, now, online: both })).ok);
    else { now = table.botAt; assert.ok(tick(table, { games, now, rnd: () => 0.9 })); }
  }
  assert.equal(table.match.state.phase, 'girata');
  const botSeat = table.seats.findIndex((id) => table.members.find((m) => m.id === id)?.bot);
  // Anna (capotavola) gira la sua e ha «giratutte»; Bruno solo la sua; la TV niente
  assert.deepEqual(stateFor(table, anna, { games, online: both }).legal, [{ type: 'gira' }, { type: 'giratutte' }]);
  assert.deepEqual(stateFor(table, bruno, { games, online: both }).legal, [{ type: 'gira' }]);
  assert.deepEqual(stateFor(table, { role: 'tv' }, { games, online: both }).legal, []);
  const r = await handle(table, bruno, { t: 'mossa', action: { type: 'giratutte' } }, { games, now, online: both });
  assert.equal(r.error, 'capotavola', 'Bruno non gira le carte degli altri');
  assert.equal(table.match.state.phase, 'girata');
  // il computer gira la sua dopo il solito ritardo, e basta
  assert.equal(table.botAt, now + TABLE_LIMITS.botDelayMs, 'il computer ha un appuntamento (non quello lungo dei riepiloghi)');
  assert.equal(tick(table, { games, now: table.botAt - 1 }), false, 'non prima del tempo');
  now = table.botAt;
  assert.ok(tick(table, { games, now }));
  assert.ok(table.match.state.girate[botSeat], 'il computer ha girato la sua');
  assert.equal(table.match.state.phase, 'girata', 'le carte delle persone restano coperte');
  assert.equal(table.botAt, null, 'il computer non gira le carte degli altri («giratutte» resta alle persone)');
  // la carta di Bruno non girata: non la vede Anna, né la TV
  const cardB = table.match.state.cards[table.seats.indexOf(bruno.id)];
  for (const att of [anna, { role: 'tv' }]) assert.ok(!JSON.stringify(stateFor(table, att, { games, online: both }).view).includes(`"${cardB}"`));
  assert.equal(stateFor(table, bruno, { games, online: both }).view.card, cardB, 'Bruno la vede');
  // Anna gira la sua; poi Anna si scollega: «giratutte» passa a Bruno, il primo collegato
  assert.ok((await handle(table, anna, { t: 'mossa', action: { type: 'gira' } }, { games, now, online: both })).ok);
  const onlyBruno = new Set([bruno.id]);
  assert.deepEqual(stateFor(table, bruno, { games, online: onlyBruno }).legal, [{ type: 'gira' }, { type: 'giratutte' }]);
  assert.deepEqual(stateFor(table, anna, { games, online: onlyBruno }).legal, []);
  assert.ok((await handle(table, bruno, { t: 'mossa', action: { type: 'giratutte' } }, { games, now, online: onlyBruno })).ok);
  assert.equal(table.match.state.phase, 'scoperta', 'tutte girate: la mano si chiude');
  assert.ok(stateFor(table, { role: 'tv' }, { games }).view.summary, 'il riepilogo come sempre');
  assert.equal(table.botAt, null, 'e il computer non ridà le carte al posto delle persone');
});

// Studio «Dove e contro chi» (07/12, P2): dopo la presa di una persona il computer aspetta che i telefoni l'abbiano
// mostrata (rules.pausa) più mezzo secondo; con il ritmo «calmo» aspetta un tocco («continua»).
for (const ritmo of ['normale', 'calmo']){
  test(`tavolo: dopo la tua presa il computer aspetta (ritmo ${ritmo})`, async () => {
    const { table, atts } = await seated(['Anna']);
    await send(table, atts[0], { t: 'gioco', game: 'scopa' });
    assert.ok((await send(table, atts[0], { t: 'bot', level: 'normale' })).ok);
    assert.ok((await send(table, atts[0], { t: 'ritmo', ritmo })).ok);
    await send(table, atts[0], { t: 'via' }, 5000);
    let now = 5000, guard = 0, visto = false;
    while (table.phase === 'partita' && !visto){
      const s = stateFor(table, atts[0], { games });
      const presa = s.legal.find((a) => a.take?.length);
      if (presa){
        now += 10;
        await send(table, atts[0], { t: 'mossa', action: presa }, now);
        const st = table.match ? stateFor(table, atts[0], { games }) : null;
        if (st?.view?.phase !== 'play' || st.view.turn !== 1) continue; // la mano finita: niente da controllare
        const last = st.view.last, attesa = (last.sweep ? 1600 : 900) + 500;
        if (ritmo === 'normale'){
          assert.equal(table.botAt - now, attesa, 'la presa sul telefono, poi mezzo secondo');
          assert.equal(st.table.aspetta, false);
        } else {
          assert.equal(table.botAt ?? null, null, 'con «calmo» il computer aspetta un tocco');
          assert.equal(st.table.aspetta, true);
          assert.equal((await send(table, atts[0], { t: 'continua' }, now + 9000)).ok, true);
          assert.equal(table.botAt, now + 9000 + 500);
          assert.equal((await send(table, atts[0], { t: 'continua' }, now + 9001)).ok, false, 'un tocco solo');
        }
        visto = true;
      } else if (s.legal.length) await send(table, atts[0], { t: 'mossa', action: s.legal[0] }, now);
      else if (table.botAt != null){ now = table.botAt; tick(table, { games, now }); }
      else if (table.aspetta) await send(table, atts[0], { t: 'continua' }, now);
      assert.ok(++guard < 300);
    }
    assert.ok(visto, 'una presa di Anna con il computer dopo');
  });
}
