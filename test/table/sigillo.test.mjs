// Mazzo sigillato (G13, «proposta A»): impronta al «Via!», numeri dei telefoni, seme della partita, prova solo a
// partita finita, controllo sul telefono (packages/engine/src/sigillo.js, services/table/src/table.js,
// games/carte-date.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createTable, handle, stateFor, tick, wakeAt, TABLE_LIMITS } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';
import { sha256, impronta, improntaCorta, improntaVista, semePartita, controlla, rifai, nuovoNumero, isNumero } from '../../packages/engine/src/sigillo.js';
import { raccogli, manoVista, mostraCarte } from '../../games/carte-date.js';
import { createMatch, replay } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena'];
const tutti = (table) => new Set(table.members.filter((m) => !m.bot).map((m) => m.id));

test('sigillo: SHA-256 scritto a mano dà gli stessi risultati di node:crypto', () => {
  const prove = ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(63), 'a'.repeat(64), 'a'.repeat(65), 'x'.repeat(1000), 'Cucù è già lì · ♠♥', 'tavolata-impronta-v1:' + '0'.repeat(32)];
  for (const t of prove) assert.equal(sha256(t), createHash('sha256').update(t, 'utf8').digest('hex'), JSON.stringify(t).slice(0, 30));
  const r = createRng('5'.repeat(32));
  for (let i = 0; i < 200; i++){
    const t = Array.from({ length: r.int(300) }, () => String.fromCharCode(32 + r.int(500))).join('');
    assert.equal(sha256(t), createHash('sha256').update(t, 'utf8').digest('hex'));
  }
});

test('sigillo: impronta, le 8 cifre, il seme della partita fatto in modo fisso dai numeri', () => {
  const seme = 'f'.repeat(32);
  assert.equal(impronta(seme), createHash('sha256').update(`tavolata-impronta-v1:${seme}`).digest('hex'));
  assert.match(improntaCorta(impronta(seme)), /^[0-9a-f]{4} [0-9a-f]{4}$/);
  assert.equal(improntaCorta('no'), '');
  // senza numeri il seme è il numero di partenza; con i numeri, SHA-256 del testo documentato, posti in ordine
  assert.equal(semePartita(seme, []), seme);
  const a = '1'.repeat(32), b = '2'.repeat(32);
  const atteso = createHash('sha256').update(`tavolata-mazzo-v1:${seme}:0=${a},2=${b}`).digest('hex').slice(0, 32);
  assert.equal(semePartita(seme, [{ posto: 2, numero: b }, { posto: 0, numero: a }]), atteso, 'l’ordine in cui arrivano non conta');
  assert.notEqual(semePartita(seme, [{ posto: 0, numero: a }]), atteso, 'un numero in meno cambia il mazzo');
  assert.notEqual(semePartita(seme, [{ posto: 0, numero: a }, { posto: 2, numero: '3'.repeat(32) }]), atteso, 'un numero diverso cambia il mazzo');
  assert.throws(() => semePartita('x', []));
  assert.throws(() => semePartita(seme, [{ posto: 0, numero: 'zz' }]));
  assert.ok(isNumero(nuovoNumero()));
  assert.notEqual(nuovoNumero(), nuovoNumero());
});

/** Un tavolo con le persone date (tutte collegate) e, se serve, i computer; gioco scelto. */
async function tavolo(n, game, { options = {}, bot = 0, now = 2000 } = {}){
  const table = createTable('ABCDE', 1000);
  const atts = [];
  for (let i = 0; i < n; i++){ const att = { role: 'p' }; assert.ok((await handle(table, att, { t: 'ciao', name: NOMI[i], key: key(i) }, { games, now })).ok); atts.push(att); }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game, options }, { games, now })).ok);
  for (let i = 0; i < bot; i++) await handle(table, atts[0], { t: 'bot', level: 'facile' }, { games, now });
  return { table, atts };
}
/** Il telefono: risponde all'impronta con il suo numero e tiene quello che vede (come apps/hub/src/controlla.js). */
function telefono(att, i){
  return { att, impronte: {}, numero: String((i + 1) % 10).repeat(31) + 'a' };
}
async function numeriDa(table, tels, now, { salta = [] } = {}){
  for (const [i, t] of tels.entries()){
    const s = stateFor(table, t.att, { games, online: tutti(table) });
    const imp = s.table.mescola?.impronta;
    if (!imp || salta.includes(i)) continue;
    t.impronte[imp] = { numero: t.numero, mie: [], viste: [] };
    await handle(table, t.att, { t: 'numero', impronta: imp, numero: t.numero }, { games, now, online: tutti(table) });
  }
}
/** Gioca fino in fondo; a ogni stato controlla che niente del segreto esca e annota le carte viste in mano. */
async function finoInFondo(table, tels, rnd, { now = 2000 } = {}){
  const game = table.game;
  const segreti = () => [table.sigillo.seme, table.match.seed, ...table.sigillo.numeri.map((x) => x.numero)];
  let guard = 0;
  while (table.phase === 'partita'){
    let mosso = false;
    for (const [i, t] of tels.entries()){
      if (table.phase !== 'partita') break;
      const s = stateFor(table, t.att, { games, online: tutti(table) });
      const testo = JSON.stringify(s);
      for (const x of segreti()) assert.ok(!testo.includes(x), `durante la partita il posto ${i} non riceve il seme né i numeri`);
      assert.equal(s.prova, undefined, 'durante la partita nessuna prova');
      const chiavi = testo.match(/"(rng|stock|tallone|bag|deckB|pozzetti)":/g);
      assert.equal(chiavi, null, `niente mazzo né stato del generatore nelle viste (${game})`);
      const imp = s.table.impronta;
      if (t.impronte[imp]) for (const c of manoVista(table.game, s.view)) if (!t.impronte[imp].mie.includes(c)) t.impronte[imp].mie.push(c);
      vede(t, s);
      // nei Mimi il capotavola ha sempre «avanti» (chiude il turno se il telefono del mimo è sparito): qui i telefoni ci
      // sono tutti e i turni li chiude il mimo con «tempo», altrimenti il capotavola chiuderebbe ogni turno degli altri
      const legali = game === 'mimi' ? s.legal.filter((x) => x.type !== 'avanti') : s.legal;
      if (!legali.length) continue;
      const g = games[table.game];
      let a = null;
      try { a = g.bot ? g.bot(s.view, legali, { level: 'normale', rnd }) : null; } catch { a = null; }
      if (!legali.some((x) => JSON.stringify(x) === JSON.stringify(a))) a = legali[Math.floor(rnd() * legali.length)];
      const r = await handle(table, t.att, { t: 'mossa', action: a }, { games, now, online: tutti(table) });
      assert.ok(r.ok, r.msg);
      mosso = true;
    }
    const tv = JSON.stringify(stateFor(table, { role: 'tv' }, { games, online: tutti(table) }));
    if (table.phase === 'partita') for (const x of segreti()) assert.ok(!tv.includes(x), 'la TV non riceve il seme né i numeri');
    if (!mosso && table.botAt != null){ now = table.botAt; tick(table, { games, now }); }
    if (++guard >= 5000){
      // Scala 40, stallo vero (bacheca: «Scala 40: la mano può non finire mai»): tutti con una carta in mano e in tavola
      // solo tris completi, nessuno può più attaccare né chiudere e il pozzo si rimescola all'infinito. Le fonti tacciono:
      // finché l'utente non decide come finisce, la prova salta questo caso invece di fallire a caso.
      const v = stateFor(table, tels[0].att, { games, online: tutti(table) }).view;
      if (game === 'scala-40' && v.handCounts?.every((n) => n <= 1) && v.melds?.every((m) => m.kind === 'tris' && m.cards.length === 4)) throw Object.assign(new Error('stallo'), { stallo: true });
      assert.fail(`la partita non finisce (${game}, ${guard} giri)`);
    }
  }
  for (const t of tels) vede(t, stateFor(table, t.att, { games, online: tutti(table) }));   // la vista della fine
  return now;
}
/** Il telefono tiene l'impronta di ogni vista nuova del suo posto (passata per JSON, come arriva dalla rete). */
function vede(t, s){
  const x = t.impronte[s.table.impronta];
  if (!x || s.me?.seat == null) return;
  const h = improntaVista(JSON.parse(JSON.stringify(s.view)));
  if (x.viste.at(-1) !== h) x.viste.push(h);
}

const GIOCHI = [
  ['briscola', 2], ['scopa', 2], ['tressette', 2], ['burraco', 2], ['tombola', 3], ['cucu', 3], ['sette-e-mezzo', 3],
  ['scopone', 4], ['rubamazzo', 2], ['scala-40', 2], ['mercante-in-rete', 3], ['asino', 3], ['trentuno', 3], ['oca', 3], ['quiz', 3], ['nomi-cose-citta', 3], ['mimi', 4],
];
for (const [game, n] of GIOCHI){
  test(`sigillo: ${game} in ${n}, impronta al via, numeri, prova solo alla fine, il telefono rifà la partita`, async (ctx) => {
    const { table, atts } = await tavolo(n, game);
    const tels = atts.map(telefono);
    assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti(table) })).ok);
    const viaTv = stateFor(table, { role: 'tv' }, { games, online: tutti(table) });
    const imp = viaTv.table.mescola.impronta;
    assert.match(imp, /^[0-9a-f]{64}$/);
    assert.equal(table.phase, 'salotto', 'si aspettano i numeri');
    assert.ok(!JSON.stringify(viaTv).includes(table.mescola.seme), 'il numero di partenza non esce');
    await numeriDa(table, tels, 2000);
    assert.equal(table.phase, 'partita', 'tutti i numeri arrivati: la partita parte subito');
    for (const t of tels) assert.equal(stateFor(table, t.att, { games }).table.impronta, imp, 'la stessa impronta per tutti');
    assert.equal(impronta(table.sigillo.seme), imp, 'il tavolo non ha cambiato il numero di partenza dopo l’impronta');
    assert.equal(table.match.seed, semePartita(table.sigillo.seme, table.sigillo.numeri));
    assert.equal(table.sigillo.numeri.length, n);
    try { await finoInFondo(table, tels, createRng('7'.repeat(32)).next); }
    catch (e){ if (e.stallo) return ctx.skip('Scala 40 in stallo: regola da decidere (vedi la bacheca)'); throw e; }
    assert.equal(table.phase, 'fine');
    for (const [i, t] of tels.entries()){
      const fine = stateFor(table, t.att, { games });
      assert.equal(fine.prova.seme, table.sigillo.seme);
      const racc = raccogli(game, fine.prova.seats);
      const e = controlla(games[game].rules, fine.prova, { impronte: t.impronte, risultato: fine.status.result, posto: fine.me.seat }, racc);
      assert.ok(e.impronta.ok && e.numero.ok && e.carte.ok && e.risultato.ok, `${game}, posto ${i}: ${JSON.stringify(e)}`);
      assert.ok(e.viste?.ok && e.viste.quante > 1, `${game}, posto ${i}: le viste avute ci sono tutte nel rigioco: ${JSON.stringify(e.viste)}`);
      if (mostraCarte(game)){
        assert.ok(racc.date.length >= 1 && racc.date[0].posti.length === n, 'le carte date, smazzata per smazzata');
        assert.ok(racc.date[0].posti.every((h) => h.length > 0), 'alla prima smazzata ognuno ha avuto delle carte');
        // nell'Asino chi scarta tutto in coppie alla distribuzione non vede mai carte in mano: lì non c'è niente da confrontare
        assert.ok(e.mie ? e.mie.ok : game === 'asino', `le carte viste in mano sono quelle del seme: ${JSON.stringify(e.mie)}`);
      } else assert.deepEqual(racc.date, []);
    }
    // una prova con un altro numero di partenza non torna con l'impronta; con un numero cambiato non torna il risultato
    const fine = stateFor(table, tels[0].att, { games });
    const vis = { impronte: tels[0].impronte, risultato: fine.status.result, posto: fine.me.seat };
    assert.equal(controlla(games[game].rules, { ...fine.prova, seme: 'e'.repeat(32) }, vis).impronta.ok, false);
    const altri = fine.prova.numeri.map((x) => (x.posto === 1 ? { ...x, numero: '9'.repeat(32) } : x));
    const e2 = controlla(games[game].rules, { ...fine.prova, numeri: altri }, vis);
    // con un altro mazzo le stesse mosse possono restare valide e dare per caso lo stesso vincitore (Cucù in tre: tieni
    // o scambia vanno quasi sempre): allora sono le viste avute dal telefono a non tornare
    assert.ok(!e2.carte.ok || !e2.risultato.ok || e2.viste?.ok === false, `un mazzo diverso non rifà la stessa partita: ${JSON.stringify(e2)}`);
    const senzaMio = controlla(games[game].rules, { ...fine.prova, numeri: fine.prova.numeri.filter((x) => x.posto !== fine.me.seat) }, vis);
    assert.equal(senzaMio.numero.ok, false, 'il tavolo non può togliere il mio numero senza che lo veda');
  });
}

test('sigillo: Briscola al meglio di 3 con «Dai le carte» fra le smazzate: tre mescolate dallo stesso seme, il rigioco torna', async () => {
  const { table, atts } = await tavolo(2, 'briscola', { options: { partita: 3 } });
  const tels = atts.map(telefono);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti(table) });
  await numeriDa(table, tels, 2000);
  await finoInFondo(table, tels, createRng('3'.repeat(32)).next);
  const fine = stateFor(table, atts[1], { games });
  assert.ok(fine.prova.log.some(([, a]) => a.type === 'avanti'), 'nel registro c’è «Dai le carte»');
  const racc = raccogli('briscola', 2);
  const e = controlla(games.briscola.rules, fine.prova, { impronte: tels[1].impronte, risultato: fine.status.result, posto: fine.me.seat }, racc);
  assert.ok(e.impronta.ok && e.numero.ok && e.carte.ok && e.risultato.ok && e.mie.ok && e.viste?.ok, JSON.stringify(e));
  assert.deepEqual(racc.date.map((d) => d.n), racc.date.map((_, i) => i + 1), 'una riga per smazzata giocata');
  assert.ok(racc.date.length >= fine.status.result.smazzate.reduce((x, y) => x + y, 0), 'almeno una per smazzata vinta (le pari si rigiocano)');
  assert.ok(racc.date.every((d) => d.posti.every((h) => h.length === 3) && d.briscola.length === 1));
  // le mani delle smazzate dopo la prima non sono quelle della prima: ogni smazzata si rimescola dal generatore
  assert.notDeepEqual(racc.date[0].posti, racc.date[1].posti);
});

test('sigillo: un telefono che non manda il numero resta fuori dopo l’attesa, e il suo foglio lo dice', async () => {
  const { table, atts } = await tavolo(3, 'scopa');
  const tels = atts.map(telefono);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti(table) });
  assert.equal(wakeAt(table, 2000), 2000 + TABLE_LIMITS.numeriMs, 'la sveglia è alla fine dell’attesa');
  await numeriDa(table, tels, 2100, { salta: [2] });
  assert.equal(table.phase, 'salotto', 'Carla non ha risposto: si aspetta');
  assert.equal(tick(table, { games, now: 2000 + TABLE_LIMITS.numeriMs - 1 }), false);
  assert.equal(table.phase, 'salotto');
  assert.equal(tick(table, { games, now: 2000 + TABLE_LIMITS.numeriMs }), true);
  assert.equal(table.phase, 'partita');
  const carla = table.seats.indexOf(atts[2].id);
  assert.deepEqual(table.sigillo.saltati, [carla]);
  assert.equal(table.sigillo.numeri.length, 2);
  // il numero che arriva tardi non vale più
  const tardi = await handle(table, atts[2], { t: 'numero', impronta: table.sigillo.impronta, numero: 'b'.repeat(32) }, { games, now: 4000 });
  assert.equal(tardi.changed, false);
  await finoInFondo(table, tels, createRng('4'.repeat(32)).next, { now: 4000 });
  const fine = stateFor(table, atts[2], { games });
  assert.deepEqual(fine.prova.saltati, [carla]);
  const e = controlla(games.scopa.rules, fine.prova, { impronte: tels[2].impronte, risultato: fine.status.result, posto: fine.me.seat });
  assert.equal(e.impronta.ok, false, 'questo telefono non ha tenuto l’impronta: non ha risposto');
  assert.equal(e.numero.mandato, false);
  assert.ok(e.carte.ok && e.risultato.ok, 'la partita si rifà lo stesso');
});

test('sigillo: le persone scollegate al via non si aspettano; senza nessuno da aspettare si parte subito', async () => {
  const { table, atts } = await tavolo(2, 'briscola', { bot: 0 });
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: new Set([atts[0].id]) })).ok);
  assert.deepEqual(table.mescola.attesi, [atts[0].id]);
  await handle(table, atts[0], { t: 'numero', impronta: table.mescola.impronta, numero: 'a'.repeat(32) }, { games, now: 2000 });
  assert.equal(table.phase, 'partita');
  assert.deepEqual(table.sigillo.saltati, [table.seats.indexOf(atts[1].id)]);
  // senza chi ospita che dica chi è collegato (online assente): nessuno da aspettare, il seme è il numero di partenza
  const solo = await tavolo(1, 'briscola', { bot: 1 });
  await handle(solo.table, solo.atts[0], { t: 'via' }, { games, now: 2000 });
  assert.equal(solo.table.phase, 'partita');
  assert.equal(solo.table.match.seed, solo.table.sigillo.seme);
});

test('sigillo: numeri non validi, doppi, di un’altra impronta o dalla TV non contano; un cambio al tavolo annulla il via', async () => {
  const { table, atts } = await tavolo(2, 'briscola');
  const on = tutti(table);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: on });
  const imp = table.mescola.impronta;
  const manda = (att, m) => handle(table, att, { t: 'numero', ...m }, { games, now: 2000, online: on });
  assert.equal((await manda(atts[0], { impronta: imp, numero: 'XYZ' })).changed, false);
  assert.equal((await manda(atts[0], { impronta: 'f'.repeat(64), numero: 'a'.repeat(32) })).changed, false);
  assert.equal((await manda({ role: 'tv' }, { impronta: imp, numero: 'a'.repeat(32) })).ok, false, 'la TV non è un giocatore');
  await manda(atts[0], { impronta: imp, numero: 'a'.repeat(32) });
  await manda(atts[0], { impronta: imp, numero: 'b'.repeat(32) });
  assert.equal(table.mescola.numeri[atts[0].id], 'a'.repeat(32), 'vale il primo');
  // un secondo «Via!» durante l'attesa non cambia l'impronta
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: on });
  assert.equal(table.mescola.impronta, imp);
  // chi arriva durante l'attesa aspetta la fine della partita
  assert.equal((await handle(table, { role: 'p' }, { t: 'ciao', name: 'Zeno', key: key(9) }, { games, now: 2000 })).error, 'iniziata');
  // chi non è capotavola non annulla il via con un messaggio che gli viene rifiutato
  assert.equal((await handle(table, atts[1], { t: 'bot' }, { games, now: 2000, online: on })).error, 'capotavola');
  assert.equal(table.mescola?.impronta, imp, 'il via resta');
  // il capotavola chiama il computer: il via si annulla, l'impronta sparisce
  await handle(table, atts[0], { t: 'bot' }, { games, now: 2000, online: on });
  assert.equal(table.mescola, null);
  assert.equal(stateFor(table, atts[1], { games }).table.mescola, undefined);
  assert.equal(tick(table, { games, now: 9000 }), false, 'niente partita alla sveglia');
  assert.equal(table.phase, 'salotto');
});

test('sigillo: «Ancora» dà un’impronta nuova; la prova di prima resta finché la partita nuova non parte', async () => {
  const { table, atts } = await tavolo(2, 'rubamazzo');
  const tels = atts.map(telefono);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti(table) });
  await numeriDa(table, tels, 2000);
  await finoInFondo(table, tels, createRng('6'.repeat(32)).next);
  const prima = table.sigillo.impronta;
  await handle(table, atts[0], { t: 'ancora' }, { games, now: 9000, online: tutti(table) });
  const s = stateFor(table, atts[1], { games });
  assert.equal(s.table.phase, 'fine');
  assert.equal(s.table.impronta, prima);
  assert.ok(s.prova, 'la prova della partita finita resta');
  assert.notEqual(s.table.mescola.impronta, prima, 'impronta nuova');
  await numeriDa(table, tels, 9000);
  assert.equal(table.phase, 'partita');
  assert.notEqual(table.sigillo.impronta, prima);
  assert.equal(stateFor(table, atts[1], { games }).prova, undefined);
});

test('sigillo: il rapporto della lega tiene l’impronta del mazzo', async () => {
  const { table, atts } = await tavolo(2, 'briscola');
  table.lega = { code: 'LEGA01', nome: 'Amici', giochi: ['briscola'], fine: null, inizio: null, formula: 'punti' };
  const tels = atts.map(telefono);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti(table) });
  await numeriDa(table, tels, 2000);
  await finoInFondo(table, tels, createRng('8'.repeat(32)).next);
  assert.equal(table.uscita.length, 1);
  assert.equal(table.uscita[0].impronta, table.sigillo.impronta);
});

test('sigillo: «Interrompi» non manda nessuna prova', async () => {
  const { table, atts } = await tavolo(2, 'briscola');
  const tels = atts.map(telefono);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti(table) });
  await numeriDa(table, tels, 2000);
  await handle(table, atts[0], { t: 'salotto' }, { games, now: 3000 });
  const s = stateFor(table, atts[1], { games });
  assert.equal(s.prova, undefined);
  assert.equal(s.table.impronta, undefined);
  assert.ok(!JSON.stringify(s).includes('seme'));
});

test('sigillo: rifai() scopre un registro cambiato; raccogli() senza carte per Tombola e Mercante', () => {
  const m = createMatch(games.briscola.rules, { seats: 2, seed: semePartita('1'.repeat(32), []) });
  while (!m.status().over){ const s = m.status().turn ?? 0; const L = m.legal(s).length ? m.legal(s) : m.legal(1 - s); m.act(m.legal(s).length ? s : 1 - s, L[0]); }
  const prova = { game: 'briscola', seats: 2, options: m.options, seme: '1'.repeat(32), numeri: [], saltati: [], log: m.log() };
  assert.ok(rifai(games.briscola.rules, prova).ok);
  const log = prova.log.slice(); log.splice(2, 1);
  assert.equal(rifai(games.briscola.rules, { ...prova, log }).ok, false);
  assert.equal(mostraCarte('tombola'), false);
  assert.equal(mostraCarte('mercante-in-rete'), false);
  assert.deepEqual(manoVista('tombola', { seat: 0, cards: [] }), []);
});

test('sigillo: server di sviluppo, messaggi veri: niente seme né numeri degli altri prima della fine; attesa misurata', async () => {
  const { startDevServer } = await import('../../services/signal/src/dev-server.js');
  const { WebSocket } = await import('ws');
  const srv = await startDevServer({ port: 0 });
  const socks = [];
  try {
    const { code } = await (await fetch(`${srv.url}/api/tavoli`, { method: 'POST' })).json();
    const wsUrl = `${srv.url.replace('http', 'ws')}/api/tavoli/${code}/ws`;
    const apri = (role, nome, numero) => new Promise((ok) => {
      const ws = new WebSocket(`${wsUrl}?role=${role}`, { origin: srv.url });
      const c = { ws, got: [], numero, impronte: {}, send: (m) => ws.send(JSON.stringify(m)) };
      ws.on('message', (d) => {
        const t = d.toString(); if (t === 'pong') return;
        const m = JSON.parse(t); c.got.push({ m, at: Date.now(), testo: t });
        // il telefono risponde all'impronta del via con il suo numero, come apps/hub/src/controlla.js
        const imp = m.table?.mescola?.impronta;
        if (numero && m.me && imp && !c.impronte[imp]){ c.impronte[imp] = { numero, mie: [] }; c.send({ t: 'numero', impronta: imp, numero }); }
      });
      ws.on('open', () => { if (nome) c.send({ t: 'ciao', name: nome, key: `${nome}-chiave-lunga-abbastanza` }); ok(c); });
      socks.push(ws);
    });
    const tv = await apri('tv');
    const a = await apri('p', 'Anna', 'a1'.repeat(16)), b = await apri('p', 'Bruno', 'b2'.repeat(16));
    const ultimo = (c, f = () => true) => c.got.findLast((x) => x.m.t === 'stato' && f(x.m))?.m;
    const aspetta = async (f, ms = 5000) => { const t0 = Date.now(); while (!f()){ if (Date.now() - t0 > ms) throw new Error('attesa scaduta'); await new Promise((r) => setTimeout(r, 5)); } };
    await aspetta(() => ultimo(tv)?.table.members.length === 2);
    a.send({ t: 'gioco', game: 'briscola', options: { partita: 1 } });
    await aspetta(() => ultimo(a)?.table.game === 'briscola');
    const t0 = Date.now();
    a.send({ t: 'via' });
    await aspetta(() => ultimo(a)?.table.phase === 'partita');
    const attesa = Date.now() - t0;
    assert.ok(attesa < TABLE_LIMITS.numeriMs, `con due telefoni che rispondono non si aspetta la fine dell'attesa (${attesa} ms)`);
    let guard = 0;
    while (ultimo(a).table.phase === 'partita'){
      const [c, s] = ultimo(a).legal.length ? [a, ultimo(a)] : [b, ultimo(b)];
      if (!s.legal.length){ await new Promise((r) => setTimeout(r, 5)); continue; }
      const n = c.got.length; c.send({ t: 'mossa', action: s.legal[0] }); await aspetta(() => c.got.length > n);
      assert.ok(++guard < 200);
    }
    await aspetta(() => ultimo(tv)?.table.phase === 'fine' && ultimo(b)?.prova);
    const prova = ultimo(a).prova;
    const segreti = [prova.seme, semePartita(prova.seme, prova.numeri)];
    for (const [c, altri] of [[tv, [a.numero, b.numero]], [a, [b.numero]], [b, [a.numero]]]){
      const prima = c.got.filter((x) => x.m.t !== 'stato' || x.m.table.phase !== 'fine' || !x.m.prova);
      for (const x of prima) for (const z of [...segreti, ...altri]) assert.ok(!x.testo.includes(z), 'prima della fine nessun messaggio porta il seme o i numeri degli altri');
    }
    const fb = ultimo(b);
    const e = controlla(games.briscola.rules, fb.prova, { impronte: b.impronte, risultato: fb.status.result, posto: fb.me.seat });
    assert.ok(e.impronta.ok && e.numero.ok && e.carte.ok && e.risultato.ok, JSON.stringify(e));
  } finally { for (const ws of socks) ws.terminate(); await srv.close(); }
});

test('sigillo: il telefono (controlla.js) risponde, annota e disegna il foglio con tre spunte, le carte date e il numero di partenza', async () => {
  const { rispondi, annota, esito, controllaHTML } = await import('../../apps/hub/src/controlla.js');
  const { menuTavoloHTML } = await import('../../apps/hub/src/menu-tavolo.js');
  const { table, atts } = await tavolo(1, 'briscola', { bot: 1 });
  const on = tutti(table);
  await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: on });
  const mandati = [];
  rispondi(stateFor(table, atts[0], { games, online: on }), (m) => mandati.push(m));
  assert.equal(mandati.length, 1);
  assert.ok(isNumero(mandati[0].numero));
  rispondi(stateFor(table, atts[0], { games, online: on }), (m) => mandati.push(m));
  assert.equal(mandati[1].numero, mandati[0].numero, 'lo stesso numero finché il tavolo aspetta');
  await handle(table, atts[0], mandati[0], { games, now: 2000, online: on });
  assert.equal(table.phase, 'partita');
  const menu = menuTavoloHTML({ code: 'ABCDE', st: stateFor(table, atts[0], { games, online: on }), modo: 'telefoni', vibra: false });
  assert.match(menu, new RegExp(`Impronta del mazzo.*${improntaCorta(table.sigillo.impronta)}`, 's'));
  let now = 2000, guard = 0;
  while (table.phase === 'partita'){
    const s = stateFor(table, atts[0], { games, online: on });
    annota(s);
    if (s.legal.length) await handle(table, atts[0], { t: 'mossa', action: s.legal[0] }, { games, now, online: on });
    else { now = table.botAt; tick(table, { games, now }); }
    assert.ok(++guard < 1000);
  }
  const fine = stateFor(table, atts[0], { games, online: on });
  const x = esito(fine);
  assert.ok(x.e.impronta.ok && x.e.numero.ok && x.e.carte.ok && x.e.risultato.ok && x.e.mie?.ok, JSON.stringify(x.e));
  const html = controllaHTML(fine, x);
  assert.equal((html.match(/class="controllo"/g) || []).length, 3, 'tre spunte');
  assert.doesNotMatch(html, /controllo no/);
  assert.match(html, /Impronta<\/b> [0-9a-f]{4} [0-9a-f]{4}, la stessa del Via!/);
  assert.match(html, /Hanno aggiunto un numero: Anna\. I computer non aggiungono numeri\./);
  assert.match(html, /Le carte date/);
  assert.match(html, /Smazzata 1/);
  assert.ok(html.includes(fine.prova.seme.slice(0, 8)), 'il numero di partenza');
  const testo = html.replace(/<[^>]*>/g, ' ');
  assert.doesNotMatch(testo, /\bseme\b|soldi|scommess|vincit/i, 'niente «seme» per il numero: al tavolo il seme è denari, coppe…');
});

test('sigillo: un tavolo che cambia le mosse (le mie ultime carte in un altro ordine) o taglia il registro non passa', () => {
  // Briscola: nelle ultime tre prese non si pesca, quindi le mie carte giocate in un altro ordine danno un registro
  // valido, con le stesse carte in mano e un risultato diverso. Il tavolo manda quel risultato anche nello stato.
  const g = games.briscola.rules;
  let provate = 0;
  for (let k = 0; k < 400 && provate < 3; k++){
    const seme = k.toString(16).padStart(32, '0');
    const numeri = [{ posto: 0, numero: 'a'.repeat(32) }, { posto: 1, numero: 'b'.repeat(32) }];
    const seed = semePartita(seme, numeri);
    const m = createMatch(g, { seats: 2, options: {}, seed });
    const rnd = createRng(seed.replace(/./, 'f')).next;
    const mio = { numero: 'a'.repeat(32), mie: [], viste: [] };
    const guarda = () => {
      for (const c of manoVista('briscola', m.view(0))) if (!mio.mie.includes(c)) mio.mie.push(c);
      const h = improntaVista(m.view(0)); if (mio.viste.at(-1) !== h) mio.viste.push(h);
    };
    guarda();
    while (!m.status().over){ const seat = [0, 1].find((x) => m.legal(x).length); const L = m.legal(seat); m.act(seat, L[Math.floor(rnd() * L.length)]); guarda(); }
    const log = m.log(), vero = m.status().result;
    const prova = { game: 'briscola', seats: 2, options: m.options, seme, numeri, saltati: [], log };
    const visto = { impronte: { [impronta(seme)]: mio }, risultato: vero, posto: 0 };
    const ok = controlla(g, prova, visto, raccogli('briscola', 2));
    assert.ok(ok.impronta.ok && ok.numero.ok && ok.carte.ok && ok.risultato.ok && ok.mie.ok && ok.viste.ok, JSON.stringify(ok));
    // tagliato prima della fine: non torna, anche se il «risultato» mandato è quello della partita tagliata
    const corto = { ...prova, log: log.slice(0, -1) };
    assert.equal(controlla(g, corto, { ...visto, risultato: undefined }).carte.ok, false, 'un registro tagliato non è la partita');
    const idx = log.map((x, i) => (x[0] === 0 && x[1].type !== 'avanti' ? i : -1)).filter((i) => i >= 0).slice(-3);
    for (const p of [[0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]){
      const f = log.map((x) => [x[0], x[1]]);
      p.forEach((q, j) => { f[idx[j]] = [0, log[idx[q]][1]]; });
      let r; try { r = replay(g, { seats: 2, options: m.options, seed, log: f }); } catch { continue; }
      if (!r.status().over || JSON.stringify(r.status().result) === JSON.stringify(vero)) continue;
      const e = controlla(g, { ...prova, log: f }, { ...visto, risultato: r.status().result }, raccogli('briscola', 2));
      assert.ok(e.impronta.ok && e.carte.ok && e.risultato.ok && e.mie.ok, 'il falso è fatto bene: impronta, mazzo, carte avute e risultato tornano');
      assert.equal(e.viste.ok, false, 'ma le viste che il telefono ha avuto non ci sono');
      provate++;
      break;
    }
  }
  assert.ok(provate >= 1, 'almeno un registro falso provato');
});

test('sigillo: il foglio segna in rosso il numero che manca e le viste che non tornano', async () => {
  const { controllaHTML } = await import('../../apps/hub/src/controlla.js');
  const st = { table: { members: [{ name: 'Anna', seat: 0 }, { name: 'Bruno', seat: 1 }] }, me: { seat: 1 },
    prova: { game: 'briscola', seme: 'a'.repeat(32), numeri: [{ posto: 0, numero: 'b'.repeat(32) }], saltati: [1] } };
  const racc = { date: [] };
  const base = { impronta: { ok: true, vista: true, corta: 'abcd ef01' }, carte: { ok: true }, risultato: { ok: true }, mie: null, viste: { ok: true, quante: 9 } };
  const rossi = (html) => (html.match(/class="controllo no"/g) || []).length;
  // mandato e arrivato tardi: rosso, con la parola giusta
  let html = controllaHTML(st, { e: { ...base, numero: { mandato: true, ok: false } }, racc });
  assert.equal(rossi(html), 1);
  assert.match(html, /Il tuo numero è arrivato tardi\./);
  // il telefono non ha visto il via (impronta vista solo in partita): l'impronta torna, il numero manca
  html = controllaHTML(st, { e: { ...base, numero: { mandato: false, ok: false } }, racc });
  assert.match(html, /abcd ef01, la stessa vista in partita\./);
  assert.match(html, /Il tuo numero non è arrivato in tempo\./);
  assert.equal(rossi(html), 1, 'senza il proprio numero il mazzo poteva essere scelto: rosso');
  // le viste che il telefono ha avuto non ci sono nel rigioco
  html = controllaHTML({ ...st, prova: { ...st.prova, numeri: [...st.prova.numeri, { posto: 1, numero: 'c'.repeat(32) }], saltati: [] } },
    { e: { ...base, numero: { mandato: true, ok: true }, viste: { ok: false, quante: 9 } }, racc });
  assert.match(html, /Le mosse non sono quelle che hai visto\./);
  assert.equal(rossi(html), 1);
});
