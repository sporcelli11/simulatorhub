// Computer al posto di chi manca (G13, voce 6 passo 2): opzione del tavolo, spenta se non la si accende.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick, presence, wakeAt, TABLE_LIMITS } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
const MIN = TABLE_LIMITS.sostitutoMs;
const on = (...xs) => new Set(xs.map((a) => a.id));
async function tavolo(names, { sostituto = true, game = 'briscola' } = {}){
  const table = createTable('ABCDE', 1000);
  const atts = [];
  for (const [i, name] of names.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now: 1000 })).ok);
    atts.push(att);
  }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game }, { games, now: 1000 })).ok);
  if (sostituto) assert.ok((await handle(table, atts[0], { t: 'sostituto', si: true }, { games, now: 1000 })).ok);
  const tutti = new Set(atts.map((a) => a.id));
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti })).ok);
  // i telefoni rispondono all'impronta del via con il loro numero (mazzo sigillato)
  for (const [i, att] of atts.entries()) await handle(table, att, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) }, { games, now: 2000, online: tutti });
  assert.equal(table.phase, 'partita');
  presence(table, tutti, 2000);
  return { table, atts };
}
const turnoDi = (table) => table.seats[createStatus(table)];
function createStatus(table){ return stateFor(table, { role: 'tv' }, { games }).status.turn; }

test('sostituto: spento per base; solo il capotavola lo cambia, e non durante la partita', async () => {
  const table = createTable('ABCDE', 1000);
  const anna = { role: 'p' }, bruno = { role: 'p' };
  await handle(table, anna, { t: 'ciao', name: 'Anna', key: key(0) }, { games, now: 1000 });
  await handle(table, bruno, { t: 'ciao', name: 'Bruno', key: key(1) }, { games, now: 1000 });
  assert.equal(stateFor(table, anna, { games }).table.sostituto, false);
  assert.equal((await handle(table, bruno, { t: 'sostituto', si: true }, { games, now: 1000 })).error, 'capotavola');
  assert.equal((await handle(table, anna, { t: 'sostituto', si: 'sì' }, { games, now: 1000 })).error, 'sostituto');
  assert.ok((await handle(table, anna, { t: 'sostituto', si: true }, { games, now: 1000 })).ok);
  assert.equal(stateFor(table, bruno, { games }).table.sostituto, true, 'tutti vedono la scelta');
  await handle(table, anna, { t: 'gioco', game: 'briscola' }, { games, now: 1000 });
  await handle(table, anna, { t: 'via' }, { games, now: 1000 });
  assert.equal((await handle(table, anna, { t: 'sostituto', si: false }, { games, now: 1000 })).error, 'iniziata');
});

test('sostituto spento: chi è scollegato da tanto non viene sostituito, il tavolo aspetta', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno'], { sostituto: false });
  presence(table, on(anna), 3000);
  assert.equal(presence(table, on(anna), 3000 + MIN * 5), false);
  assert.deepEqual(table.sostituiti, []);
  assert.equal(wakeAt(table, 3000 + MIN), table.botAt ?? table.scade?.at ?? null, 'nessuna sveglia per i sostituti (solo l\'attesa lunga di 3 minuti)');
  assert.equal(stateFor(table, anna, { games, online: on(anna) }).table.members.find((m) => m.id === bruno.id).sost, undefined);
});

test('sostituto: dopo 60 s il computer gioca i turni di chi è scollegato; chi torna riprende subito il posto', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  // Bruno si scollega a 3000: la sveglia è puntata a 60 s dopo
  assert.equal(presence(table, on(anna), 3000), false);
  assert.equal(wakeAt(table, 3000), 3000 + MIN);
  assert.equal(presence(table, on(anna), 3000 + MIN - 1), false, '59,999 s: non ancora');
  assert.deepEqual(table.sostituiti, []);
  const t1 = 3000 + MIN;
  assert.equal(presence(table, on(anna), t1), true, 'a 60 s il posto passa al computer');
  assert.deepEqual(table.sostituiti, [bruno.id]);
  const sv = stateFor(table, anna, { games, online: on(anna) });
  const b = sv.table.members.find((m) => m.id === bruno.id);
  assert.equal(b.sost, true); assert.equal(b.on, false); assert.equal(b.bot, null, 'resta una persona');
  // il computer muove quando tocca a Bruno (gioca Anna se tocca a lei)
  let now = t1;
  for (let i = 0; i < 6; i++){
    const st = stateFor(table, anna, { games, online: on(anna) });
    if (st.table.phase !== 'partita') break;
    if (st.status.turn === st.me.seat){ await handle(table, anna, { t: 'mossa', action: st.legal[0] }, { games, now, online: on(anna) }); presence(table, on(anna), now); continue; }
    assert.ok(table.botAt != null, 'mossa del computer in programma');
    now = table.botAt;
    const mano = JSON.stringify(table.match);
    assert.ok(tick(table, { games, now }), 'il computer ha giocato per Bruno');
    assert.notEqual(JSON.stringify(table.match), mano);
  }
  // tocca di nuovo a Bruno, la mossa è in programma; Bruno torna prima: la mossa non parte
  for (let i = 0; i < 4 && createStatus(table) !== table.seats.indexOf(bruno.id); i++){
    const st = stateFor(table, anna, { games, online: on(anna) });
    await handle(table, anna, { t: 'mossa', action: st.legal[0] }, { games, now, online: on(anna) });
  }
  assert.equal(createStatus(table), table.seats.indexOf(bruno.id));
  assert.ok(table.botAt != null);
  const prima = JSON.stringify(table.match);
  assert.equal(presence(table, on(anna, bruno), now + 10), true, 'Bruno è tornato');
  assert.deepEqual(table.sostituiti, []);
  assert.equal(tick(table, { games, now: table.botAt ?? now + 5000 }), false, 'la mossa in programma non parte');
  assert.equal(JSON.stringify(table.match), prima);
  const sb = stateFor(table, bruno, { games, online: on(anna, bruno) });
  assert.ok(sb.legal.length > 0, 'Bruno ha di nuovo le sue mosse');
  assert.equal(sb.table.members.find((m) => m.id === bruno.id).sost, undefined);
  // si scollega di nuovo: l'orologio riparte da zero
  presence(table, on(anna), now + 100);
  assert.equal(presence(table, on(anna), now + 100 + MIN - 1), false);
  assert.equal(presence(table, on(anna), now + 100 + MIN), true);
});

test('sostituto: il turno arriva a chi è già sostituito dopo una mossa di una persona', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  presence(table, on(anna), 3000);
  presence(table, on(anna), 3000 + MIN);
  let now = 3000 + MIN;
  // Anna gioca finché tocca a lei; dopo ogni sua mossa, se tocca a Bruno, il computer è in programma
  for (let i = 0; i < 10 && table.phase === 'partita'; i++){
    const st = stateFor(table, anna, { games, online: on(anna) });
    if (st.status.turn === st.me.seat){
      await handle(table, anna, { t: 'mossa', action: st.legal[0] }, { games, now, online: on(anna) });
      if (table.phase === 'partita' && createStatus(table) === table.seats.indexOf(bruno.id)) assert.equal(table.botAt, now + TABLE_LIMITS.botDelayMs);
    } else { now = table.botAt; tick(table, { games, now }); }
  }
});

test('sostituto: a fine partita e al via nuovo non resta niente; la partita dopo riparte da zero', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  presence(table, on(anna), 3000);
  presence(table, on(anna), 3000 + MIN);
  let now = 3000 + MIN;
  for (let i = 0; i < 200 && table.phase === 'partita'; i++){
    const st = stateFor(table, anna, { games, online: on(anna) });
    if (st.status.turn === st.me.seat || st.legal.length){ await handle(table, anna, { t: 'mossa', action: st.legal[0] }, { games, now, online: on(anna) }); presence(table, on(anna), now); }
    else { now = Math.max(now, table.botAt); tick(table, { games, now }); }
  }
  assert.equal(table.phase, 'fine');
  assert.deepEqual(table.sostituiti, []);
  assert.equal(stateFor(table, anna, { games, online: on(anna) }).table.members.find((m) => m.id === bruno.id).sost, undefined);
  assert.equal(presence(table, on(anna), now + 1), false);
  assert.equal(wakeAt(table, now + 1), table.fuori[bruno.id] + TABLE_LIMITS.fuoriMs, 'solo il posto di chi manca, da liberare dopo 10 minuti');
});

test('sostituto: con il capotavola scollegato il ruolo passa e il suo posto lo gioca il computer', async () => {
  const { table, atts: [anna, bruno, carla] } = await tavolo(['Anna', 'Bruno', 'Carla']);
  presence(table, on(bruno, carla), 3000);
  assert.equal(presence(table, on(bruno, carla), 3000 + MIN), true);
  assert.deepEqual(table.sostituiti, [anna.id]);
  const s = stateFor(table, bruno, { games, online: on(bruno, carla) });
  assert.equal(s.me.capo, true, 'il ruolo è passato a Bruno');
  assert.equal(s.table.members.find((m) => m.id === anna.id).sost, true);
});

test('sostituto: il posto resta della persona (codice del posto, chiave) e nella lega il rapporto lo segna', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  const codice = table.members.find((m) => m.id === bruno.id).codice;
  presence(table, on(anna), 3000);
  presence(table, on(anna), 3000 + MIN);
  assert.equal(table.members.find((m) => m.id === bruno.id).codice, codice, 'il codice del posto non cambia');
  // rapporto della lega: una lega finta che conta la briscola
  table.lega = { code: 'L', nome: 'Lega', giochi: ['briscola'], fine: null };
  table.createdAt = 1000;
  let now = 3000 + MIN;
  for (let i = 0; i < 200 && table.phase === 'partita'; i++){
    const st = stateFor(table, anna, { games, online: on(anna) });
    if (st.legal.length){ await handle(table, anna, { t: 'mossa', action: st.legal[0] }, { games, now, online: on(anna) }); presence(table, on(anna), now); }
    else { now = Math.max(now, table.botAt); tick(table, { games, now }); }
  }
  const r = table.uscita?.[0];
  assert.ok(r, 'rapporto della lega');
  const sb = r.posti[table.seats.indexOf(bruno.id)], sa = r.posti[table.seats.indexOf(anna.id)];
  assert.equal(sb.sostituito, true); assert.equal(sb.bot, undefined); assert.ok(sb.keyHash, 'conta come Bruno');
  assert.equal(sa.sostituito, undefined);
  // Bruno torna con il suo telefono: rientra con la stessa chiave
  const br = { role: 'p' };
  assert.ok((await handle(table, br, { t: 'ciao', name: 'Bruno', key: key(1) }, { games, now })).ok);
  assert.equal(br.id, bruno.id);
});

test('sostituto: nei giochi senza computer (Tombola, Mercante) non si sostituisce nessuno', async () => {
  const { table, atts: [anna, bruno, carla] } = await tavolo(['Anna', 'Bruno', 'Carla'], { game: 'mercante-in-rete' });
  presence(table, on(anna), 3000);
  assert.equal(presence(table, on(anna), 3000 + MIN * 2), false);
  assert.deepEqual(table.sostituiti, []);
  assert.equal(stateFor(table, anna, { games, online: on(anna) }).table.members.find((m) => m.id === bruno.id).sost, undefined, 'nessuna etichetta falsa');
  assert.equal(wakeAt(table, 3000 + 1), table.auto.at, 'solo la mossa del tavolo (l’asta)');
  void carla;
});

test('sostituto: con tutti scollegati il tavolo aspetta; appena qualcuno torna, chi manca da più di 60 s passa al computer', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  presence(table, on(), 3000);
  assert.equal(presence(table, on(), 3000 + MIN * 3), false, 'nessuno al tavolo: nessuna sostituzione');
  assert.deepEqual(table.sostituiti, []);
  const prima = JSON.stringify(table.match);
  tick(table, { games, now: 3000 + MIN * 3 });
  assert.equal(JSON.stringify(table.match), prima, 'il computer non gioca la partita da solo');
  assert.equal(presence(table, on(anna), 3000 + MIN * 3 + 5), true, 'Anna torna: Bruno passa al computer');
  assert.deepEqual(table.sostituiti, [bruno.id]);
});

test('sostituto: una mossa del computer già in programma (riepilogo del banco) non si anticipa', async () => {
  const { table, atts: [anna] } = await tavolo(['Anna', 'Bruno']);
  table.botAt = 10 ** 9;
  presence(table, on(anna), 3000);
  presence(table, on(anna), 3000 + MIN);
  assert.equal(table.botAt, 10 ** 9);
});
