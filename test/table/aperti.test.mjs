// I tavoli aperti a tutti (docs/gaming-hub/stanze-pubbliche.md): chi può aprirli, come ci si chiama, chi arriva al posto
// del computer anche a partita cominciata, chi viene tolto o segnalato.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick, capoOf } from '../../services/table/src/table.js';
import { GIOCHI_APERTI, postiLiberi, riassuntoAperto, TEMPO_APERTO } from '../../services/table/src/aperti.js';
import { createMatch } from '../../packages/engine/src/match.js';
import { gameInfo } from '../../games/catalog.js';
import { GAMES as games } from '../../games/index.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
let ora = 1000;
const send = (t, att, msg) => handle(t, att, msg, { games, now: (ora += 10), online: new Set(t.members.map((m) => m.id)) });
const ciao = async (t, n, x = {}) => { const att = { role: 'p' }; const r = await send(t, att, { t: 'ciao', name: x.name || `Persona ${n}`, key: key(n), animale: x.animale, lingua: x.lingua }); return { att, r }; };
const vista = (t, att) => stateFor(t, att, { games, online: new Set(t.members.map((m) => m.id)) });
/** Un tavolo con chi l'ha aperto, il gioco e tanti computer. */
async function tavolo(game = 'briscola', computer = 1, x = {}){
  const t = createTable('ABCDE', ora); t.amici = true;
  const { att } = await ciao(t, 0, { name: 'Nonna Pina', animale: 'volpe', ...x });
  assert.ok((await send(t, att, { t: 'gioco', game })).ok);
  for (let i = 0; i < computer; i++) assert.ok((await send(t, att, { t: 'bot', level: 'normale' })).ok);
  return { t, capo: att };
}
async function via(t, att){
  assert.ok((await send(t, att, { t: 'via' })).ok);
  if (t.mescola) tick(t, { games, now: (ora += 60_000) });
  assert.equal(t.phase, 'partita');
}

test('un tavolo è privato finché il capotavola non sceglie «Tutti», e solo lui può sceglierlo', async () => {
  const { t, capo } = await tavolo('briscola', 0);
  assert.equal(vista(t, capo).table.aperto, undefined); assert.equal(vista(t, capo).table.siApre, true);
  const { att: anna } = await ciao(t, 1, { name: 'Anna' });
  assert.equal(t.members[1].name, 'Anna', 'al tavolo privato ci si chiama con il proprio nome');
  assert.equal((await send(t, anna, { t: 'aperto', si: true })).error, 'capotavola');
  assert.equal(vista(t, anna).table.siApre, undefined);
  assert.equal((await send(t, capo, { t: 'aperto', si: 'sì' })).error, 'aperto');
  assert.ok((await send(t, capo, { t: 'aperto', si: true })).ok);
  assert.deepEqual(vista(t, anna).table.aperto, { liberi: 2 });
});

test('il tavolo di un ospite senza account (G26): aperto a tutti accoglie chi arriva, richiuso torna da soli', async () => {
  const { t, capo } = await tavolo(); t.members = t.members.filter((m) => m.bot || m.id === capo.id); t.solo = true;
  const no = { role: 'p' }; assert.equal((await send(t, no, { t: 'ciao', name: 'Bruno', key: 'k-bruno-000000000000' })).error, 'tavolo-solo');
  assert.equal(vista(t, capo).table.solo, true);
  assert.ok((await send(t, capo, { t: 'aperto', si: true })).ok); assert.equal(vista(t, capo).table.solo, undefined);
  const si = { role: 'p' }; assert.ok((await send(t, si, { t: 'ciao', name: 'Bruno', key: 'k-carlo-000000000000', elenco: true })).ok); assert.ok(si.id);
  assert.ok((await send(t, capo, { t: 'aperto', si: false })).ok); assert.equal(vista(t, capo).table.solo, true);
  assert.equal((await send(t, { role: 'p' }, { t: 'ciao', name: 'Dora', key: 'k-doraa-000000000000' })).error, 'tavolo-solo');
});

test('non si aprono a tutti la sfida del giorno, il tavolo di una lega e i giochi fuori elenco', async () => {
  for (const cambia of [(t) => { t.sfida = { giorno: '2026-12-31', game: 'briscola' }; }, (t) => { t.lega = { code: 'ABCDEF', nome: 'x', giochi: [] }; }, (t) => { t.game = 'tombola'; }, (t) => { t.game = null; }]){
    const { t, capo } = await tavolo(); cambia(t);
    assert.equal((await send(t, capo, { t: 'aperto', si: true })).error, 'aperto'); assert.ok(!t.aperto && !t.anonimo);
  }
  const { t, capo } = await tavolo();
  await send(t, capo, { t: 'aperto', si: true });
  for (const g of Object.keys(games)) if (!GIOCHI_APERTI.includes(g)) assert.equal((await send(t, capo, { t: 'gioco', game: g })).ok, false, g);
  assert.equal(t.game, 'briscola');
  assert.equal((await send(t, capo, { t: 'lega', code: 'ABCDEF' })).error, 'lega');
  assert.equal((await send(t, capo, { t: 'tempo', tempo: 0 })).error, 'tempo');
  assert.ok((await send(t, capo, { t: 'tempo', tempo: 30 })).ok);
});

test('i giochi che si aprono a tutti sono pronti e hanno tutti il computer', () => {
  for (const g of GIOCHI_APERTI){ assert.ok(games[g]?.bot, g); assert.equal(gameInfo(g).stato, 'gioca'); }
});

test('nessun nome scritto esce dal tavolo aperto: persone come animali, computer come «Computer»', async () => {
  const { t, capo } = await tavolo('briscola', 2);
  t.lasciato = { nome: 'Zia Carla', n: 1 };
  await send(t, capo, { t: 'aperto', si: true });
  const { att } = await ciao(t, 1, { name: 'Mario Rossi 333', animale: 'volpe' });
  const { att: tre } = await ciao(t, 2, { name: 'altro nome' });
  assert.deepEqual(t.members.map((m) => m.name).sort(), ['Gatto', 'Volpe', 'Volpe 2']);
  await via(t, capo);
  // un cambio di nome dal telefono, o del capotavola, non conta
  assert.ok((await send(t, att, { t: 'ciao', name: 'Numero 333', key: key(1), animale: 'orso' })).ok);
  assert.equal((await send(t, capo, { t: 'rinomina', id: att.id, name: 'Insulto' })).error, 'nome');
  const tutto = [capo, att, tre, { role: 'tv' }].map((a) => JSON.stringify(vista(t, a))).join();
  for (const x of ['Mario', 'Rossi', '333', 'Pina', 'Carla', 'altro nome', 'Insulto', 'Nonna']) assert.ok(!tutto.includes(x), x);
  assert.ok(tutto.includes('"Orso"'));
  assert.equal(vista(t, att).table.anonimo, true);
});

test('chi richiude il tavolo prima che entri qualcuno ritrova i nomi di prima; se è entrato qualcuno restano gli animali', async () => {
  const { t, capo } = await tavolo('scopa', 1);
  const nomi = t.members.map((m) => m.name);
  await send(t, capo, { t: 'aperto', si: true }); await send(t, capo, { t: 'aperto', si: false });
  assert.deepEqual(t.members.map((m) => m.name), nomi); assert.ok(!t.anonimo); assert.equal(vista(t, capo).table.aperto, undefined);
  assert.ok((await send(t, capo, { t: 'gioco', game: 'tombola' })).ok, 'un tavolo di nuovo privato gioca a tutto');
  await send(t, capo, { t: 'gioco', game: 'scopa' });
  await send(t, capo, { t: 'aperto', si: true }); await ciao(t, 1); await send(t, capo, { t: 'aperto', si: false });
  assert.ok(t.anonimo); assert.equal((await send(t, capo, { t: 'gioco', game: 'nomi-cose-citta' })).ok, false, 'chi non si conosce non si scrive');
  const { r } = await ciao(t, 2); assert.ok(r.ok, 'chi ha il codice entra ancora, con il nome del suo animale');
  assert.match(t.members.at(-1).name, /^(Gatto|Orso|Volpe)/);
});

test('nel salotto chi arriva prende il posto di un computer, poi i posti vuoti, poi il tavolo è pieno', async () => {
  const { t, capo } = await tavolo('dama', 1);
  await send(t, capo, { t: 'aperto', si: true });
  assert.equal(postiLiberi(t, games), 1);
  assert.ok((await ciao(t, 1)).r.ok);
  assert.equal(t.members.length, 2); assert.equal(t.members.filter((m) => m.bot).length, 0); assert.equal(postiLiberi(t, games), 0);
  assert.equal((await ciao(t, 2)).r.error, 'pieno');
  const b = await tavolo('briscola', 0); await send(b.t, b.capo, { t: 'aperto', si: true });
  for (const n of [1, 2, 3]) assert.ok((await ciao(b.t, n)).r.ok);
  assert.equal((await ciao(b.t, 4)).r.error, 'pieno'); assert.equal(capoOf(b.t).id, b.capo.id);
});

test('a partita cominciata chi arriva gioca al posto di un computer con le sue carte, e vede solo quelle', async () => {
  for (const game of GIOCHI_APERTI){
    const { t, capo } = await tavolo(game, 1);
    await via(t, capo);
    assert.equal((await ciao(t, 9)).r.error, 'iniziata', 'finché è privato non si entra');
    await send(t, capo, { t: 'aperto', si: true });
    assert.equal(t.tempoAttivo, 0, 'da soli non c’è fretta');
    const c = t.members.find((m) => m.bot).id, seat = t.seats.indexOf(c), prima = JSON.stringify(t.match);
    const { att, r } = await ciao(t, 1);
    assert.ok(r.ok, game); assert.equal(t.seats.indexOf(att.id), seat); assert.ok(!t.seats.includes(c), 'l’id è nuovo');
    assert.equal(JSON.stringify(t.match), prima, 'la partita non cambia');
    assert.equal(t.tempoAttivo, TEMPO_APERTO); assert.equal(capoOf(t).id, capo.id); assert.equal(t.phase, 'partita');
    const v = vista(t, att); assert.equal(v.me.seat, seat);
    // la vista di chi arriva è quella del suo posto; quella di chi non è seduto non ha mosse
    assert.deepEqual(v.view, createMatch(games[game].rules, { saved: t.match }).view(seat)); assert.deepEqual(vista(t, { role: 'p' }).legal, []);
    assert.equal(t.posti[seat].bot, 'normale', 'per i punti il posto resta del computer');
    assert.equal(t.aperto.subentri, 1); assert.equal((await ciao(t, 2)).r.error, 'iniziata', 'non ci sono altri computer');
  }
});

test('tutti i giochi arrivano alla fine con persone che entrano ed escono di continuo', async () => {
  for (const game of GIOCHI_APERTI) for (let giro = 0; giro < 3; giro++){
    const { t, capo } = await tavolo(game, ['briscola', 'scopa', 'rubamazzo', 'domino'].includes(game) ? 1 + giro : 1);
    await send(t, capo, { t: 'aperto', si: true }); await via(t, capo);
    const dentro = [capo]; let n = 1, guard = 0;
    while (t.phase === 'partita'){
      if (guard % 7 === 3 && postiLiberi(t, games)){ const x = await ciao(t, n++); if (x.r.ok) dentro.push(x.att); }
      if (guard % 11 === 9 && dentro.length > 1){ const x = dentro.pop(); assert.ok((await send(t, x, { t: 'lascia' })).ok); }
      for (const att of dentro){
        const { legal } = vista(t, att);
        if (legal?.length && t.phase === 'partita') await send(t, att, { t: 'mossa', action: legal[(guard * 7) % legal.length] });
      }
      tick(t, { games, now: (ora += 90_000), rnd: () => 0.3 });
      assert.equal(new Set(t.seats).size, t.seats.length); for (const id of t.seats) assert.ok(t.members.some((m) => m.id === id), 'ogni posto è di qualcuno');
      if (++guard > 3000) break;   // Dama e Scacchi a caso possono durare molto: qui conta che non si fermino
    }
    if (!['dama', 'scacchi'].includes(game)) assert.equal(t.phase, 'fine', game);
  }
});

test('chi lascia la partita non rientra in quella stessa partita; alla prossima sì', async () => {
  const { t, capo } = await tavolo('scopa', 2);
  await send(t, capo, { t: 'aperto', si: true }); await via(t, capo);
  const { att } = await ciao(t, 1);
  await send(t, att, { t: 'lascia' });
  assert.equal(t.members.filter((m) => m.via)[0].name, 'Computer', 'il computer che resta non ha il nome di chi è uscito');
  assert.equal((await ciao(t, 1)).r.error, 'iniziata');
  assert.ok((await ciao(t, 2)).r.ok); assert.equal(t.members.filter((m) => m.via).length, 0, 'il primo posto a passare è quello lasciato');
  await send(t, capo, { t: 'salotto' });
  assert.ok((await ciao(t, 1)).r.ok);
});

test('il posto di chi aveva un account e se n’è andato vale «lasciato» anche se qualcuno lo prende', async () => {
  const { t, capo } = await tavolo('briscola', 1);
  await send(t, capo, { t: 'aperto', si: true });
  const att = { role: 'p', utente: 'utente-due-xx', sessione: 'a'.repeat(64) };
  assert.ok((await send(t, att, { t: 'ciao', name: 'x', key: key(1) })).ok);
  await via(t, capo);
  const seat = t.seats.indexOf(att.id);
  await send(t, att, { t: 'lascia' }); assert.ok((await ciao(t, 2)).r.ok);
  assert.equal(t.posti[seat].utente, 'utente-due-xx'); assert.equal(t.posti[seat].lasciato, true);
});

test('il capotavola toglie una persona anche a partita cominciata, e chi è tolto non rientra', async () => {
  const { t, capo } = await tavolo('briscola', 1);
  await send(t, capo, { t: 'aperto', si: true }); await via(t, capo);
  const { att } = await ciao(t, 1), id = att.id;
  assert.equal((await send(t, att, { t: 'togli', id: capo.id })).error, 'capotavola');
  const r = await send(t, capo, { t: 'togli', id });
  assert.deepEqual(r.fuori, [id]); assert.equal(t.phase, 'partita'); assert.equal(postiLiberi(t, games), 1);
  assert.equal(vista(t, att).me, null, 'il suo collegamento non apre più il posto');
  assert.equal((await send(t, att, { t: 'mossa', action: {} })).error, 'ospite');
  assert.equal((await ciao(t, 1)).r.error, 'fuori'); assert.ok((await ciao(t, 2)).r.ok);
  await send(t, capo, { t: 'aperto', si: false }); assert.equal((await ciao(t, 1)).r.error, 'fuori');
});

test('«Segnala»: una volta a testa; con due persone diverse chi è segnalato esce', async () => {
  const { t, capo } = await tavolo('briscola', 0);
  assert.equal((await send(t, capo, { t: 'segnala', id: 'g1' })).error, 'segnala');
  await send(t, capo, { t: 'aperto', si: true });
  const a = (await ciao(t, 1)).att, b = (await ciao(t, 2)).att;
  for (let i = 0; i < 3; i++) assert.equal((await send(t, a, { t: 'segnala', id: b.id })).risposta.t, 'segnalato');
  assert.equal(t.aperto.segnalati, 1); assert.equal(t.members.length, 3);
  const idb = b.id, r = await send(t, capo, { t: 'segnala', id: b.id });
  assert.deepEqual(r.fuori, [idb]); assert.equal(t.members.length, 2); assert.equal((await ciao(t, 2)).r.error, 'fuori');
  assert.ok(!JSON.stringify(vista(t, a)).includes('segnalat'), 'nessuno vede chi ha segnalato');
});

test('tra sconosciuti il posto si riprende solo con il codice, mai chiedendolo', async () => {
  const { t, capo } = await tavolo('briscola', 1);
  await send(t, capo, { t: 'aperto', si: true }); const { att } = await ciao(t, 1); await via(t, capo);
  const nuovo = { role: 'p' };
  const r = await handle(t, nuovo, { t: 'posto', id: att.id, key: key(7), name: 'sono io' }, { games, now: (ora += 10), online: new Set([capo.id]) });
  assert.equal(r.error, 'posto'); assert.equal((t.richieste || []).length, 0);
});

test('se il capotavola se ne va il tavolo resta aperto a tutti e lo tiene un altro', async () => {
  const { t, capo } = await tavolo('scopa', 1);
  await send(t, capo, { t: 'aperto', si: true }); await via(t, capo);
  const { att } = await ciao(t, 1); await send(t, capo, { t: 'lascia' });
  assert.equal(capoOf(t).id, att.id); assert.equal(postiLiberi(t, games), 1); assert.equal(t.tempoAttivo, 0);
  assert.ok((await send(t, att, { t: 'aperto', si: false })).ok);
});

test('per la Sala escono solo numeri', async () => {
  const { t, capo } = await tavolo('briscola', 1);
  assert.equal(riassuntoAperto(t, games), null);
  await send(t, capo, { t: 'aperto', si: true }); await ciao(t, 1);
  assert.deepEqual(riassuntoAperto(t, games), { ora: true, liberi: 2, entrati: 1, subentri: 0, tolti: 0, segnalati: 0 });
  await send(t, capo, { t: 'aperto', si: false }); assert.equal(riassuntoAperto(t, games).ora, false);
});

test('chi arriva a partita finita aspetta la prossima: il risultato di prima non è suo', async () => {
  const { t, capo } = await tavolo('rubamazzo', 1);
  await send(t, capo, { t: 'aperto', si: true }); await via(t, capo);
  for (let i = 0; t.phase === 'partita' && i < 2000; i++){ const { legal } = vista(t, capo); if (legal.length) await send(t, capo, { t: 'mossa', action: legal[0] }); tick(t, { games, now: (ora += 90_000) }); }
  assert.equal(t.phase, 'fine');
  const { att, r } = await ciao(t, 1); assert.ok(r.ok); assert.equal(vista(t, att).me.seat, null); assert.equal(t.members.length, 2);
  await send(t, capo, { t: 'ancora' }); tick(t, { games, now: (ora += 60_000) });
  assert.equal(t.phase, 'partita'); assert.notEqual(vista(t, att).me.seat, null);
});

test('chi arriva dall’elenco non entra in un tavolo che nel frattempo è tornato privato', async () => {
  const { t, capo } = await tavolo('briscola', 1);
  await send(t, capo, { t: 'aperto', si: true }); await send(t, capo, { t: 'aperto', si: false });
  const r = await send(t, { role: 'p' }, { t: 'ciao', name: '', key: key(5), elenco: true });
  assert.equal(r.error, 'privato'); assert.equal(t.members.length, 2);
});
