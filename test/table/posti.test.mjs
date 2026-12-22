// Prove dei posti al tavolo (01-voce-degli-utenti.md §6.1): «Coppie al tavolo» (backlog 3, P23: due amici e due
// computer giocavano sempre da avversari, §5.1 punto 3) e «Riprendi il tuo posto» (backlog 11, P10: il posto dipendeva
// solo dalla chiave del telefono). Le regole non cambiano: cambia solo chi siede dove, e quale telefono apre un posto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveOptions } from '../../packages/engine/src/match.js';
import { createTable, handle, stateFor, tick, squadre, coppieOf, codicePosto, consegnaLeghe, hashKey, TABLE_LIMITS } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';

const key = (n) => `chiave-dei-posti-numero-${n}`.padEnd(24, 'x');
async function tavolo(names, { game = null, bot = 0, now = 1000 } = {}){
  const table = createTable('ABCDE', now);
  const atts = [];
  for (const [i, name] of names.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now })).ok);
    atts.push(att);
  }
  if (game) assert.ok((await handle(table, atts[0], { t: 'gioco', game }, { games, now })).ok);
  for (let i = 0; i < bot; i++) assert.ok((await handle(table, atts[0], { t: 'bot', level: 'normale' }, { games, now })).ok);
  return { table, atts };
}
const send = (table, att, msg, extra = {}) => handle(table, att, msg, { games, now: 2000, ...extra });
const tutti = (table) => new Set(table.members.filter((m) => !m.bot).map((m) => m.id));
const senza = (table, ...fuori) => new Set([...tutti(table)].filter((id) => !fuori.includes(id)));
/** La squadra di un giocatore nella partita in corso, letta dalle regole (view.teams della TV). */
const squadraDi = (table, id) => stateFor(table, { role: 'tv' }, { games }).view.teams[table.seats.indexOf(id)];
const compagni = (table, a, b) => squadraDi(table, a) === squadraDi(table, b);
/** Come quando la partita finisce (afterMove): poi «Ancora». */
const finita = (table) => { table.phase = 'fine'; table.played++; };
const COPPIE = ['briscola', 'scopa', 'scopone', 'burraco', 'tressette', 'scopa-15', 'cirulla'];

test('coppie: i giochi a coppie sono quelli in cui le regole danno due squadre di due posti, in quattro', () => {
  const aCoppie = Object.keys(games).filter((id) => squadre(games[id].rules, 4));
  // i Mimi in quattro sono due squadre di due: il capotavola può cambiare le coppie; non hanno il computer (COPPIE no)
  assert.deepEqual(aCoppie.sort(), [...COPPIE, 'mimi'].sort());
  for (const id of COPPIE) assert.deepEqual([...squadre(games[id].rules, 4)], [0, 1, 0, 1], `${id}: compagni di fronte`);
  for (const id of ['briscola', 'scopa', 'burraco', 'tressette']) assert.equal(squadre(games[id].rules, 2), null, `${id} in due: ognuno per sé`);
  assert.equal(squadre(games.briscola.rules, 3), null);
  assert.equal(squadre(games.rubamazzo.rules, 4), null, 'il Rubamazzo in quattro è ognuno per sé');
});

test('coppie: due amici e due computer sono compagni, in ogni gioco a coppie (prima erano sempre avversari)', async () => {
  for (const game of COPPIE){
    const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno'], { game, bot: 2 });
    const [c1, c2] = table.members.filter((m) => m.bot).map((m) => m.id);
    assert.deepEqual(coppieOf(table, games), [[anna.id, bruno.id], [c1, c2]], `${game}: le persone insieme, i computer insieme`);
    assert.deepEqual(stateFor(table, anna, { games }).table.coppie, [[anna.id, bruno.id], [c1, c2]], `${game}: il salotto vede le coppie`);
    assert.ok((await send(table, anna, { t: 'via' })).ok);
    assert.ok(compagni(table, anna.id, bruno.id), `${game}: Anna e Bruno compagni`);
    assert.ok(compagni(table, c1, c2), `${game}: i computer compagni`);
    assert.ok(!compagni(table, anna.id, c1), `${game}: i computer contro`);
  }
});

test('coppie: quattro persone in ordine d’arrivo a due a due; una persona sola gioca con un computer; fuori dai giochi a coppie niente coppie', async () => {
  const { table, atts } = await tavolo(['Anna', 'Bruno', 'Carla', 'Dario'], { game: 'scopone' });
  assert.deepEqual(coppieOf(table, games), [[atts[0].id, atts[1].id], [atts[2].id, atts[3].id]]);
  const solo = await tavolo(['Anna'], { game: 'tressette', bot: 3 });
  const bots = solo.table.members.filter((m) => m.bot).map((m) => m.id);
  assert.deepEqual(coppieOf(solo.table, games), [[solo.atts[0].id, bots[0]], [bots[1], bots[2]]]);
  // in tre la Briscola è ognuno per sé; il Rubamazzo in quattro anche: niente coppie, i posti di sempre
  const tre = await tavolo(['Anna', 'Bruno', 'Carla'], { game: 'briscola' });
  assert.equal(coppieOf(tre.table, games), null);
  assert.equal(stateFor(tre.table, tre.atts[0], { games }).table.coppie, undefined);
  const ruba = await tavolo(['Anna', 'Bruno'], { game: 'rubamazzo', bot: 2 });
  assert.equal(coppieOf(ruba.table, games), null);
  assert.ok((await send(ruba.table, ruba.atts[0], { t: 'via' })).ok);
  assert.deepEqual(ruba.table.seats, ruba.table.members.map((m) => m.id), 'posti in ordine d’arrivo, come prima');
});

test('coppie: il messaggio «coppie» del capotavola cambia chi gioca con chi; solo nei giochi a coppie, mai in partita', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno'], { game: 'briscola', bot: 2 });
  const [c1, c2] = table.members.filter((m) => m.bot).map((m) => m.id);
  // Anna scambia Bruno con il primo computer: Anna gioca con il computer, Bruno con l'altro
  const nuove = [[anna.id, c1], [bruno.id, c2]];
  assert.equal((await send(table, bruno, { t: 'coppie', coppie: nuove })).error, 'capotavola');
  for (const no of [null, [[anna.id, c1]], [[anna.id, anna.id], [bruno.id, c2]], [[anna.id, c1], [bruno.id, 'g99']], [[anna.id, c1, bruno.id], [c2]], 'x']){
    assert.equal((await send(table, anna, { t: 'coppie', coppie: no })).error, 'coppie', `rifiutate: ${JSON.stringify(no)}`);
  }
  assert.ok((await send(table, anna, { t: 'coppie', coppie: nuove })).ok);
  assert.deepEqual(stateFor(table, bruno, { games }).table.coppie, nuove, 'tutti vedono le coppie nuove');
  assert.ok((await send(table, anna, { t: 'via' })).ok);
  assert.ok(compagni(table, anna.id, c1) && compagni(table, bruno.id, c2) && !compagni(table, anna.id, bruno.id));
  assert.equal((await send(table, anna, { t: 'coppie', coppie: [[anna.id, bruno.id], [c1, c2]] })).error, 'iniziata', 'in partita le coppie non cambiano');
  // un computer tolto e uno nuovo: le coppie scelte non valgono più, tornano quelle di base
  await send(table, anna, { t: 'salotto' });
  await send(table, anna, { t: 'via-bot', id: c1 });
  await send(table, anna, { t: 'bot', level: 'facile' });
  const c3 = table.members.at(-1).id;
  assert.deepEqual(coppieOf(table, games), [[anna.id, bruno.id], [c2, c3]]);
  // in un gioco che non è a coppie il messaggio non vale
  await send(table, anna, { t: 'gioco', game: 'rubamazzo' });
  assert.equal((await send(table, anna, { t: 'coppie', coppie: [[anna.id, bruno.id], [c2, c3]] })).error, 'coppie');
});

test('coppie: restano dopo «Ancora», mentre il mazzo gira di un posto a ogni partita (tutti i giochi a coppie)', async () => {
  for (const game of COPPIE){
    const { table, atts: [anna, bruno, carla, dario] } = await tavolo(['Anna', 'Bruno', 'Carla', 'Dario'], { game });
    assert.ok((await send(table, anna, { t: 'coppie', coppie: [[anna.id, carla.id], [bruno.id, dario.id]] })).ok);
    const primi = [];
    for (let k = 0; k < 4; k++){
      assert.ok((await send(table, anna, { t: k ? 'ancora' : 'via' })).ok, `${game}: partita ${k + 1}`);
      assert.ok(compagni(table, anna.id, carla.id) && compagni(table, bruno.id, dario.id), `${game}, partita ${k + 1}: le coppie restano`);
      assert.ok(!compagni(table, anna.id, bruno.id));
      primi.push(table.seats[0]);
      finita(table);
    }
    assert.equal(new Set(primi).size, 4, `${game}: in quattro partite comincia ognuno una volta`);
  }
});

test('coppie: dopo una Briscola giocata fino in fondo, «Ancora» tiene i due amici insieme contro i computer', async () => {
  const { table, atts } = await tavolo(['Anna', 'Bruno'], { game: 'briscola', bot: 2 });
  const [anna, bruno] = atts;
  let now = 5000;
  for (let partita = 0; partita < 2; partita++){
    assert.ok((await send(table, anna, { t: partita ? 'ancora' : 'via' }, { now })).ok);
    assert.ok(compagni(table, anna.id, bruno.id), `partita ${partita + 1}: compagni`);
    let guard = 0;
    while (table.phase === 'partita'){
      let mosso = false;
      for (const att of atts){
        const s = stateFor(table, att, { games, online: tutti(table) });
        if (s.legal.length){ assert.ok((await send(table, att, { t: 'mossa', action: s.legal[0] }, { now, online: tutti(table) })).ok); mosso = true; }
      }
      if (!mosso && table.botAt != null){ now = table.botAt; tick(table, { games, now }); }
      assert.ok(++guard < 300, 'la partita non finisce');
    }
    assert.equal(table.phase, 'fine');
    const fine = stateFor(table, anna, { games });
    assert.ok(fine.status.result, 'la partita ha un risultato');
  }
});

test('codice del posto: 4 cifre a caso, uno per posto di persona, nuovo a ogni partita; lo vede solo chi siede lì, solo in partita', async () => {
  const { table, atts } = await tavolo(['Anna', 'Bruno', 'Carla'], { game: 'briscola', bot: 1 });
  const [anna, bruno, carla] = atts;
  assert.equal(stateFor(table, anna, { games }).me.codice, undefined, 'nel salotto non c’è');
  assert.ok((await send(table, anna, { t: 'via' })).ok);
  const codici = atts.map((a) => stateFor(table, a, { games, online: tutti(table) }).me.codice);
  for (const c of codici) assert.match(c, /^\d{4}$/);
  assert.equal(new Set(codici).size, 3, 'un codice diverso per posto');
  assert.equal(table.members.find((m) => m.bot).codice, undefined, 'il computer non ha codice');
  // il codice di ognuno non sta in nessun'altra vista: gli altri giocatori, la TV, un telefono che non è al tavolo
  const cerca = (x, valore, via = '') => {
    if (x === valore) return [via];
    if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => cerca(v, valore, `${via}.${k}`));
    return [];
  };
  const fuori = { role: 'p' };
  await send(table, fuori, { t: 'ciao', name: 'Ugo', key: key(9) });
  for (const [i, c] of codici.entries()){
    for (const [j, a] of [...atts.entries(), [9, { role: 'tv' }], [10, fuori]]){
      const trovati = cerca(stateFor(table, a, { games, online: senza(table, carla.id) }), c);
      assert.deepEqual(trovati, i === j ? ['.me.codice'] : [], `il codice di ${['Anna', 'Bruno', 'Carla'][i]} nella vista ${j}`);
    }
  }
  // a partita finita non si vede più; alla partita dopo è un altro
  finita(table);
  assert.equal(stateFor(table, bruno, { games }).me.codice, undefined, 'a partita finita non serve');
  assert.ok((await send(table, anna, { t: 'ancora' })).ok);
  const dopo = atts.map((a) => stateFor(table, a, { games }).me.codice);
  assert.ok(dopo.every((c, i) => /^\d{4}$/.test(c)) && new Set(dopo).size === 3);
  assert.notDeepEqual(dopo, codici, 'codici nuovi alla partita dopo');
  // il generatore: cifre a caso, mai uguale a un codice già al tavolo
  const visti = new Set(Array.from({ length: 300 }, () => codicePosto(table)));
  assert.ok(visti.size > 280, `codici a caso (${visti.size} diversi su 300)`);
  let k = 0;
  assert.equal(codicePosto({ members: [{ codice: '0007' }] }, () => (k++ ? 8 : 7)), '0008', 'mai un codice già preso');
});

/** Briscola in tre con un computer, in partita: Zia (terza) è scollegata. */
async function conZiaScollegata(){
  const { table, atts } = await tavolo(['Nonna', 'Bruno', 'Zia'], { game: 'briscola', bot: 1 });
  const [nonna, bruno, zia] = atts;
  assert.ok((await send(table, nonna, { t: 'via' })).ok);
  const ziaId = zia.id, mano = [...table.match.state.hands[table.seats.indexOf(ziaId)]];
  const online = senza(table, ziaId);
  return { table, nonna, bruno, ziaId, mano, online, codice: table.members.find((m) => m.id === ziaId).codice };
}

test('riprendi il posto: «Eri seduto qui?» da un telefono nuovo, il capotavola conferma, la chiave passa al telefono nuovo', async () => {
  const { table, nonna, bruno, ziaId, mano, online } = await conZiaScollegata();
  const nuovo = { role: 'p' };
  assert.equal((await send(table, nuovo, { t: 'ciao', name: 'Zia', key: key(7) }, { online })).error, 'iniziata', 'prima la partita lo teneva fuori');
  // il telefono nuovo vede chi è scollegato (la vista del tavolo, come la TV) e chiede quel posto
  const prima = stateFor(table, nuovo, { games, online });
  assert.deepEqual(prima.table.members.filter((m) => !m.bot && !m.on && m.seat != null).map((m) => m.id), [ziaId]);
  assert.equal(prima.posto, undefined);
  assert.equal((await send(table, nuovo, { t: 'posto', id: table.members.find((m) => m.bot).id, key: key(7), name: 'Zia' }, { online })).error, 'posto', 'il computer no');
  assert.equal((await send(table, nuovo, { t: 'posto', id: bruno.id, key: key(7), name: 'Zia' }, { online })).error, 'posto', 'un posto collegato no');
  assert.ok((await send(table, nuovo, { t: 'posto', id: ziaId, key: key(7), name: 'Zia' }, { online })).ok);
  assert.deepEqual(stateFor(table, nuovo, { games, online }).posto, { id: ziaId, stato: 'attesa' });
  // la richiesta la vede solo il capotavola, con il nome scritto e mai la chiave
  const capo = stateFor(table, nonna, { games, online });
  assert.deepEqual(capo.richieste.map(({ id, nome }) => ({ id, nome })), [{ id: ziaId, nome: 'Zia' }]);
  assert.ok(!JSON.stringify(capo).includes(table.richieste[0].keyHash), 'l’impronta della chiave resta sul server');
  assert.equal(stateFor(table, bruno, { games, online }).richieste, undefined, 'gli altri giocatori no');
  assert.equal(stateFor(table, { role: 'tv' }, { games, online }).richieste, undefined, 'la TV no');
  // conferma solo il capotavola
  assert.equal((await send(table, bruno, { t: 'conferma-posto', id: ziaId, si: true }, { online })).error, 'capotavola');
  assert.ok((await send(table, nonna, { t: 'conferma-posto', id: ziaId, si: true }, { online })).ok);
  assert.deepEqual(stateFor(table, nuovo, { games, online }).posto, { id: ziaId, stato: 'si' });
  // il telefono nuovo si presenta con la sua chiave: è Zia, al suo posto, con le sue carte
  assert.ok((await send(table, nuovo, { t: 'ciao', name: '', key: key(7) }, { online })).ok);
  assert.equal(nuovo.id, ziaId);
  const ora = stateFor(table, nuovo, { games, online: tutti(table) });
  assert.equal(ora.me.name, 'Zia');
  assert.deepEqual(ora.view.hand, mano, 'le stesse carte');
  assert.equal(ora.posto, undefined);
  assert.equal(table.members.length, 4, 'nessun giocatore in più');
  // la chiave di prima non apre più il posto
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: 'Zia', key: key(2) }, { online })).error, 'iniziata');
});

test('riprendi il posto: il capotavola dice no, oppure il posto torna collegato prima del sì: il posto resta dov’era', async () => {
  const { table, nonna, ziaId, online } = await conZiaScollegata();
  const nuovo = { role: 'p' };
  await send(table, nuovo, { t: 'posto', id: ziaId, key: key(7), name: 'Ugo' }, { online });
  assert.ok((await send(table, nonna, { t: 'conferma-posto', id: ziaId, si: false }, { online })).ok);
  assert.deepEqual(stateFor(table, nuovo, { games, online }).posto, { id: ziaId, stato: 'no' });
  assert.equal(stateFor(table, nonna, { games, online }).richieste, undefined);
  assert.equal((await send(table, nuovo, { t: 'ciao', name: 'Ugo', key: key(7) }, { online })).error, 'iniziata', 'il no non apre il posto');
  // di nuovo, ma intanto Zia risulta collegata (il saluto non è ancora arrivato): la richiesta non si vede più, il sì
  // non passa il posto e la toglie (con il saluto cade subito: la prova «il telefono di prima torna» più sotto)
  await send(table, nuovo, { t: 'posto', id: ziaId, key: key(7), name: 'Ugo' }, { online });
  assert.equal(stateFor(table, nuovo, { games, online: tutti(table) }).posto.stato, 'no', 'Zia è tornata: niente attesa');
  assert.equal(stateFor(table, nonna, { games, online: tutti(table) }).richieste, undefined, 'il capotavola non vede più la richiesta');
  const r = await send(table, nonna, { t: 'conferma-posto', id: ziaId, si: true }, { online: tutti(table) });
  assert.equal(r.error, 'posto'); assert.equal(r.changed, true, 'gli stati si rimandano: il telefono nuovo legge il no');
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: '', key: key(2) }, { online })).ok, true, 'la chiave di Zia apre ancora il suo posto');
  // fuori dalla partita niente richieste
  finita(table);
  assert.equal((await send(table, { role: 'p' }, { t: 'posto', id: ziaId, key: key(8), name: 'Ugo' }, { online })).error, 'ferma');
});

test('riprendi il posto con il codice: apre il posto solo mentre è scollegato; i codici sbagliati hanno un limite', async () => {
  const { table, ziaId, mano, online, codice } = await conZiaScollegata();
  const bruno = table.members.find((m) => m.name === 'Bruno');
  const nuovo = { role: 'p' };
  // il codice di un posto collegato non apre niente, con la stessa risposta di un codice sbagliato
  const collegato = await send(table, nuovo, { t: 'codice', codice: bruno.codice, key: key(7) }, { online });
  const sbagliato = await send(table, nuovo, { t: 'codice', codice: codice === '0000' ? '0001' : '0000', key: key(7) }, { online });
  assert.equal(collegato.error, 'codice'); assert.equal(collegato.msg, sbagliato.msg, 'la risposta non dice se il codice esiste');
  assert.equal((await send(table, nuovo, { t: 'codice', codice: 'abcd', key: key(7) }, { online })).error, 'codice');
  assert.equal(nuovo.id, undefined);
  // il codice di Zia, mentre è scollegata: il telefono nuovo è Zia, subito
  assert.ok((await send(table, nuovo, { t: 'codice', codice, key: key(7) }, { online })).ok);
  assert.equal(nuovo.id, ziaId);
  assert.deepEqual(stateFor(table, nuovo, { games, online: tutti(table) }).view.hand, mano);
  const nuovoCodice = table.members.find((m) => m.id === ziaId).codice;
  assert.match(nuovoCodice, /^\d{4}$/); assert.notEqual(nuovoCodice, codice, 'dopo il passaggio il codice cambia');
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: '', key: key(2) }, { online })).error, 'iniziata', 'la chiave di prima non vale più');
  // il codice usato non apre più niente (anche se Zia si scollega di nuovo)
  assert.equal((await send(table, { role: 'p' }, { t: 'codice', codice, key: key(8) }, { online })).error, 'codice');
});

test('riprendi il posto con il codice: dopo troppi codici sbagliati, nemmeno quello giusto (resta la conferma del capotavola)', async () => {
  const { table, ziaId, online, codice } = await conZiaScollegata();
  const altri = new Set(table.members.map((m) => m.codice));
  const sbagliati = Array.from({ length: 10000 }, (_, i) => String(i).padStart(4, '0')).filter((c) => !altri.has(c));
  for (let i = 0; i < TABLE_LIMITS.codiceTentativi; i++){
    assert.equal((await send(table, { role: 'p' }, { t: 'codice', codice: sbagliati[i], key: key(20 + i) }, { online })).error, 'codice');
  }
  const r = await send(table, { role: 'p' }, { t: 'codice', codice, key: key(7) }, { online });
  assert.equal(r.error, 'codice'); assert.match(r.msg, /capotavola/);
  assert.notEqual(table.members.find((m) => m.id === ziaId).keyHash, null);
  // la partita dopo ricomincia il conto
  finita(table);
  assert.ok((await send(table, { role: 'p', id: table.members[0].id }, { t: 'ancora' })).ok);
  assert.equal(table.sbagli, 0);
});

test('riprendi il posto: il sì arriva mentre la pagina del telefono nuovo si ricarica; toccare di nuovo il posto lo apre', async () => {
  const { table, nonna, ziaId, mano, online } = await conZiaScollegata();
  await send(table, { role: 'p' }, { t: 'posto', id: ziaId, key: key(7), name: 'Zia' }, { online });
  const ricaricato = { role: 'p' };   // un collegamento nuovo dello stesso telefono (stessa chiave), senza la richiesta
  assert.ok((await send(table, nonna, { t: 'conferma-posto', id: ziaId, si: true }, { online })).ok);
  assert.equal(stateFor(table, ricaricato, { games, online }).posto, undefined, 'il collegamento nuovo non sa della richiesta');
  assert.ok((await send(table, ricaricato, { t: 'posto', id: ziaId, key: key(7), name: 'Zia' }, { online })).ok);
  assert.equal(ricaricato.id, ziaId, 'la chiave è già quella del posto: si siede');
  assert.deepEqual(stateFor(table, ricaricato, { games, online: tutti(table) }).view.hand, mano);
  // la chiave di un posto non apre un altro posto, né un posto collegato
  const altro = await conZiaScollegata();
  assert.equal((await send(altro.table, { role: 'p' }, { t: 'posto', id: altro.bruno.id, key: key(2), name: 'Zia' }, { online: altro.online })).error, 'posto');
  assert.equal((await send(altro.table, { role: 'p' }, { t: 'posto', id: altro.ziaId, key: key(2), name: 'Zia' }, { online: tutti(altro.table) })).error, 'posto');
});

test('riprendi il posto: chi è già al tavolo non chiede un altro posto; la TV nemmeno', async () => {
  const { table, nonna, bruno, ziaId, online } = await conZiaScollegata();
  assert.equal((await send(table, bruno, { t: 'posto', id: ziaId, key: key(1), name: 'Bruno' }, { online })).error, 'posto');
  assert.equal((await send(table, { role: 'p' }, { t: 'posto', id: ziaId, key: key(0), name: 'Nonna' }, { online })).error, 'posto', 'la chiave di Nonna è già al tavolo');
  assert.equal((await send(table, { role: 'tv' }, { t: 'posto', id: ziaId, key: key(9), name: 'TV' }, { online })).error, 'ruolo');
  assert.equal((await send(table, nonna, { t: 'conferma-posto', id: ziaId, si: true }, { online })).error, 'posto', 'nessuno lo ha chiesto');
});

test('riprendi il posto: il telefono di prima torna, la richiesta cade e non torna quando si scollega di nuovo', async () => {
  const { table, nonna, ziaId, online } = await conZiaScollegata();
  const nuovo = { role: 'p' };
  assert.ok((await send(table, nuovo, { t: 'posto', id: ziaId, key: key(7), name: 'Ugo' }, { online })).ok);
  assert.equal(stateFor(table, nonna, { games, online }).richieste.length, 1);
  // il telefono di Zia si ricollega (ciao con la sua chiave): la richiesta cade sul server, non solo nella vista
  const zia = { role: 'p' };
  assert.ok((await send(table, zia, { t: 'ciao', name: 'Zia', key: key(2) }, { online })).ok);
  assert.equal(zia.id, ziaId);
  assert.deepEqual(table.richieste, []);
  assert.deepEqual(stateFor(table, nuovo, { games, online: tutti(table) }).posto, { id: ziaId, stato: 'no' }, 'il telefono nuovo legge che il posto resta all’altro telefono');
  // dieci minuti dopo lo schermo di Zia si spegne di nuovo: il capotavola non rivede la richiesta di prima
  assert.equal(stateFor(table, nonna, { games, online }).richieste, undefined);
  assert.equal(stateFor(table, nuovo, { games, online }).posto.stato, 'no', 'niente attesa di nuovo');
  const r = await send(table, nonna, { t: 'conferma-posto', id: ziaId, si: true }, { online, now: 600000 });
  assert.equal(r.error, 'posto', 'un sì arrivato tardi non dà il posto al telefono nuovo');
  assert.ok((await send(table, { role: 'p' }, { t: 'ciao', name: '', key: key(2) }, { online })).ok, 'la chiave di Zia apre ancora il suo posto');
  assert.equal((await send(table, { role: 'p' }, { t: 'ciao', name: '', key: key(7) }, { online })).error, 'iniziata');
});

test('riprendi il posto: a fine partita o dopo «Interrompi» la richiesta finisce con la partita, senza un no', async () => {
  for (const come of ['fine', 'interrompi']){
    const { table, nonna, ziaId, online } = await conZiaScollegata();
    const nuovo = { role: 'p' };
    assert.ok((await send(table, nuovo, { t: 'posto', id: ziaId, key: key(7), name: 'Ugo' }, { online })).ok);
    if (come === 'fine'){ table.richieste = []; finita(table); }   // come afterMove a fine partita
    else assert.ok((await send(table, nonna, { t: 'salotto' }, { online })).ok);
    assert.deepEqual(table.richieste, [], come);
    assert.equal(stateFor(table, nuovo, { games, online }).posto, undefined, `${come}: il telefono nuovo non legge «no»`);
    assert.equal(stateFor(table, nonna, { games, online }).richieste, undefined, come);
  }
});

test('riprendi il posto in una partita di lega: il risultato resta della persona del posto, non del telefono nuovo', async () => {
  const registrati = [];
  const leghe = {
    async info(code){ return { code, nome: 'Famiglia', giochi: ['briscola'], stato: 'in-corso', fine: null }; },
    async registra(code, r){ registrati.push(r); return { contata: true, righe: r.posti.filter((p) => !p.bot).map((p, i) => ({ keyHash: p.keyHash, nome: p.nome, punti: 1, rank: i + 1 })) }; },
  };
  const { table, atts } = await tavolo(['Nonna', 'Bruno', 'Zia'], { game: 'briscola', bot: 1 });
  const [nonna, bruno, zia] = atts;
  assert.ok((await send(table, nonna, { t: 'lega', code: 'ABC234' }, { leghe })).ok);
  assert.ok((await send(table, nonna, { t: 'via' })).ok);
  const ziaId = zia.id, hashZia = await hashKey(key(2)), hashNuovo = await hashKey(key(7));
  const codice = table.members.find((m) => m.id === ziaId).codice;
  const nuovo = { role: 'p' };
  assert.ok((await send(table, nuovo, { t: 'codice', codice, key: key(7) }, { online: senza(table, ziaId) })).ok);
  assert.equal(table.members.find((m) => m.id === ziaId).keyHash, hashNuovo, 'il posto si apre con la chiave nuova');
  // la partita fino in fondo, con il telefono nuovo al posto di Zia
  const all = tutti(table);
  let now = 10000;
  for (let guard = 0; table.phase === 'partita' && guard < 500; guard++){
    let mosso = false;
    for (const a of [nonna, bruno, nuovo]){
      const s = stateFor(table, a, { games, online: all });
      if (s.legal.length){ await handle(table, a, { t: 'mossa', action: s.legal[0] }, { games, now, online: all }); mosso = true; }
    }
    if (!mosso && table.botAt != null){ now = table.botAt; tick(table, { games, now }); }
  }
  assert.equal(table.phase, 'fine');
  const posto = table.uscita[0].posti[table.seats.indexOf(ziaId)];
  assert.equal(posto.keyHash, hashZia, 'per la lega il posto è di Zia');
  assert.ok(!JSON.stringify(table.uscita).includes(hashNuovo), 'la chiave del telefono prestato non va alla lega');
  // l'esito della lega torna al posto di Zia
  assert.ok(await consegnaLeghe(table, leghe));
  assert.equal(table.esitoLega.righe.find((x) => x.nome === 'Zia').id, ziaId);
  assert.ok(!JSON.stringify(stateFor(table, nuovo, { games, online: all })).includes(hashZia), 'l’impronta della chiave resta sul server');
  // «Ancora» e «Interrompi»: anche il rapporto della partita interrotta dice Zia
  assert.ok((await send(table, nonna, { t: 'ancora' })).ok);
  assert.ok((await send(table, nonna, { t: 'salotto' }, { now: 20000 })).ok);
  assert.equal(registrati.length, 1);
  const interrotta = table.uscita.at(-1);
  assert.ok(interrotta.interrotta);
  assert.equal(interrotta.posti[table.seats.indexOf(ziaId)].keyHash, hashZia);
  // il telefono di prima torna come persona nuova (nel salotto): per la lega è lui, e nessuna chiave conta due volte
  assert.ok((await send(table, { role: 'p' }, { t: 'ciao', name: 'Zia', key: key(2) })).ok);
  assert.equal(table.members.find((m) => m.id === ziaId).legaHash, undefined);
  assert.ok((await send(table, nonna, { t: 'via-bot', id: table.members.find((m) => m.bot).id })).ok);
  assert.ok((await send(table, nonna, { t: 'via' }, { now: 30000 })).ok);
  assert.ok((await send(table, nonna, { t: 'salotto' }, { now: 40000 })).ok);
  const chiavi = table.uscita.at(-1).posti.map((p) => p.keyHash);
  assert.equal(new Set(chiavi).size, chiavi.length, `nessuna chiave due volte: ${chiavi}`);
  assert.ok(chiavi.includes(hashZia) && chiavi.includes(hashNuovo));
});

test('coppie: «ognuno per sé» nei Mimi in quattro toglie le coppie dal salotto', () => {
  const rules = games.mimi.rules, conf = (modo) => resolveOptions(rules, { modo });
  assert.deepEqual([...squadre(rules, 4, conf('squadre'))], [0, 1, 0, 1]);
  assert.equal(squadre(rules, 4, conf('soli')), null);
});
