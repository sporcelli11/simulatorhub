// Tempo per mossa (fase 10): opzione del tavolo, spenta se non la si accende. Scaduto il tempo il computer fa UNA
// mossa al posto di chi doveva giocare, che resta al suo posto. In fondo: cento partite simulate sul tavolo, con
// cadute, rientri e tempi scaduti, senza stati incoerenti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTable, handle, stateFor, tick, presence, wakeAt, TEMPI_MOSSA, TABLE_LIMITS } from '../../services/table/src/table.js';
import { GAMES as games } from '../../games/index.js';
import { createRng } from '../../packages/engine/src/rng.js';

const key = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
const on = (...xs) => new Set(xs.map((a) => a.id));
async function tavolo(names, { tempo = 30, game = 'briscola', sostituto = false, ritmo = null, bots = 0 } = {}){
  const table = createTable('ABCDE', 1000);
  const atts = [];
  for (const [i, name] of names.entries()){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name, key: key(i) }, { games, now: 1000 })).ok);
    atts.push(att);
  }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game }, { games, now: 1000 })).ok);
  for (let k = 0; k < bots; k++) assert.ok((await handle(table, atts[0], { t: 'bot', level: 'normale' }, { games, now: 1000 })).ok);
  if (tempo) assert.ok((await handle(table, atts[0], { t: 'tempo', tempo }, { games, now: 1000 })).ok);
  if (sostituto) assert.ok((await handle(table, atts[0], { t: 'sostituto', si: true }, { games, now: 1000 })).ok);
  if (ritmo) assert.ok((await handle(table, atts[0], { t: 'ritmo', ritmo }, { games, now: 1000 })).ok);
  const tutti = new Set(atts.map((a) => a.id));
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online: tutti })).ok);
  for (const [i, att] of atts.entries()) await handle(table, att, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) }, { games, now: 2000, online: tutti });
  assert.equal(table.phase, 'partita');
  presence(table, tutti, 2000);
  return { table, atts, tutti };
}
const stato = (table, att, now, online) => stateFor(table, att, { games, now, online });

test('tempo: spento per base; solo il capotavola lo cambia, prima della partita, e solo con i valori previsti', async () => {
  const table = createTable('ABCDE', 1000);
  const anna = { role: 'p' }, bruno = { role: 'p' };
  await handle(table, anna, { t: 'ciao', name: 'Anna', key: key(0) }, { games, now: 1000 });
  await handle(table, bruno, { t: 'ciao', name: 'Bruno', key: key(1) }, { games, now: 1000 });
  assert.deepEqual([...TEMPI_MOSSA], [0, 30, 60]);
  assert.equal(stato(table, anna, 1000).table.tempo, 0);
  assert.equal((await handle(table, bruno, { t: 'tempo', tempo: 30 }, { games, now: 1000 })).error, 'capotavola');
  for (const v of [5, '30', -1, null, 3600]) assert.equal((await handle(table, anna, { t: 'tempo', tempo: v }, { games, now: 1000 })).error, 'tempo');
  assert.ok((await handle(table, anna, { t: 'tempo', tempo: 60 }, { games, now: 1000 })).ok);
  assert.equal(stato(table, bruno, 1000).table.tempo, 60, 'tutti vedono la scelta');
  await handle(table, anna, { t: 'gioco', game: 'briscola' }, { games, now: 1000 });
  await handle(table, anna, { t: 'via' }, { games, now: 1000 });
  assert.equal((await handle(table, anna, { t: 'tempo', tempo: 0 }, { games, now: 1000 })).error, 'iniziata');
});

test('tempo spento: vale l\'attesa lunga, 3 minuti, poi il computer fa una mossa sola (Sergio, 20/12)', async () => {
  const { table, atts: [anna], tutti } = await tavolo(['Anna', 'Bruno'], { tempo: 0 });
  const T = TABLE_LIMITS.attesaMs;
  assert.equal(T, 3 * 60 * 1000);
  assert.equal(table.scade.lunga, true);
  assert.equal(stato(table, anna, 2000, tutti).table.scade.lunga, true, 'il telefono sa che è l\'attesa lunga (clessidra solo nell\'ultimo minuto)');
  const at = table.scade.at;
  assert.equal(wakeAt(table, 2000), at);
  assert.equal(tick(table, { games, now: at - 1 }), false);
  assert.equal(table.match.log.length, 0);
  assert.equal(tick(table, { games, now: at }), true);
  assert.equal(table.match.log.length, 1, 'una mossa sola');
  assert.equal(table.scaduto.lunga, true);
});

test('attesa lunga: con tutti scollegati il tavolo non gioca da solo', async () => {
  const { table } = await tavolo(['Anna', 'Bruno'], { tempo: 0 });
  presence(table, new Set(), 2000);
  const at = table.scade.at;
  assert.equal(tick(table, { games, now: at }), false, 'nessuno al tavolo: il computer non gioca');
  assert.equal(table.match.log.length, 0);
  assert.ok(table.scade.at > at, 'riguarda più tardi');
});

test('tempo: allo scadere il computer fa una mossa per chi doveva giocare, che poi gioca ancora da sé', async () => {
  const { table, atts, tutti } = await tavolo(['Anna', 'Bruno']);
  const st0 = stato(table, atts[0], 2000, tutti);
  const turno = st0.status.turn, chi = atts.find((a) => a.id === table.seats[turno]), altro = atts.find((a) => a !== chi);
  assert.deepEqual(st0.table.scade, { seat: turno, restano: 30000 });
  assert.equal(stato(table, atts[0], 12000, tutti).table.scade.restano, 20000, 'il tempo che resta lo dice il tavolo');
  assert.equal(wakeAt(table, 2000), 32000, 'la sveglia è alla scadenza');
  assert.equal(tick(table, { games, now: 31999 }), false, 'un attimo prima: niente');
  assert.equal(table.match.log.length, 0);
  assert.equal(tick(table, { games, now: 32000 }), true);
  assert.equal(table.match.log.length, 1, 'una mossa sola');
  assert.equal(table.match.log[0][0], turno);
  assert.deepEqual(table.scaduto, { id: chi.id, n: 1 });
  const st1 = stato(table, chi, 32000, tutti);
  assert.deepEqual(st1.table.scaduto, { id: chi.id, n: 1 });
  assert.equal(st1.table.members.find((m) => m.id === chi.id).sost, undefined, 'resta al suo posto: non è sostituito');
  // ora tocca all'altro, con il suo tempo intero; se gioca da sé il tempo riparte per il prossimo
  assert.equal(st1.status.turn, table.seats.indexOf(altro.id));
  assert.equal(st1.table.scade.seat, st1.status.turn);
  const sa = stato(table, altro, 33000, tutti);
  assert.ok((await handle(table, altro, { t: 'mossa', action: sa.legal[0] }, { games, now: 33000, online: tutti })).ok);
  assert.equal(table.match.log.length, 2);
  assert.ok(table.scade && table.scade.at >= 33000 + 30000, 'il tempo riparte dalla mossa (più la pausa della presa)');
});

test('tempo: con il ritmo «calmo» raddoppia; i computer seduti non hanno scadenza', async () => {
  const { table } = await tavolo(['Anna', 'Bruno'], { ritmo: 'calmo' });
  assert.equal(table.scade.at, 2000 + 60000);
  const b = await tavolo(['Anna'], { bots: 1 });
  // se tocca al computer non c'è scadenza: c'è la sua mossa in programma
  for (let k = 0, now = 2000; k < 40 && b.table.phase === 'partita'; k++){
    const st = stato(b.table, b.atts[0], now, b.tutti);
    const diPersona = b.table.seats[st.status.turn] === b.atts[0].id;
    assert.equal(!!b.table.scade, diPersona, 'scadenza solo quando tocca alla persona');
    now = wakeAt(b.table, now) ?? now + 1;
    tick(b.table, { games, now });
  }
});

test('tempo: nei giochi senza computer non si accende (nessuno può giocare al posto tuo)', async () => {
  const senza = Object.keys(games).find((id) => !games[id].bot && (games[id].rules.players.allowed || [games[id].rules.players.min]).includes(3) || (!games[id].bot && games[id].rules.players.min <= 3 && games[id].rules.players.max >= 3));
  assert.ok(senza, 'c’è almeno un gioco senza computer');
  const { table } = await tavolo(['Anna', 'Bruno', 'Carla'], { game: senza });
  assert.equal(table.tempoAttivo, 0);
  assert.equal(table.scade, null);
});

test('tempo: chi è scollegato gioca a tempo come gli altri; una partita intera finisce da sola', async () => {
  const { table, atts: [anna, bruno] } = await tavolo(['Anna', 'Bruno']);
  presence(table, on(anna), 3000);   // Bruno se ne va e non torna; Anna non tocca più niente
  let now = 3000, giri = 0;
  while (table.phase === 'partita' && giri++ < 500){
    const w = wakeAt(table, now);
    assert.ok(w != null, 'c’è sempre una sveglia: la partita non resta ferma');
    now = Math.max(now + 1, w);
    presence(table, on(anna), now);
    tick(table, { games, now });
  }
  assert.equal(table.phase, 'fine', 'la partita è arrivata in fondo');
  assert.equal(table.scade, null);
  assert.equal(stato(table, anna, now, on(anna)).table.scade, undefined);
  assert.ok(table.sostituitiPartita.includes(bruno.id) && table.sostituitiPartita.includes(anna.id), 'il rapporto dice che ha giocato il computer');
});

// ---- cento partite simulate sul tavolo (criterio della fase 10) ----
const CON_COMPUTER = Object.keys(games).filter((id) => games[id].bot && !games[id].rules.players.allowed?.every((n) => n === 1));
test('cento partite sul tavolo con cadute, rientri e tempi scaduti: nessuno stato incoerente', async () => {
  const rng = createRng('00000000000000000000000000000abc'.padStart(32, '0'));
  const caso = (n) => Math.floor(rng.next() * n);
  let finite = 0;
  for (let k = 0; k < 100; k++){
    const game = CON_COMPUTER[k % CON_COMPUTER.length], p = games[game].rules.players;
    const posti = p.allowed ? p.allowed[caso(p.allowed.length)] : p.min + caso(Math.min(p.max, 5) - p.min + 1);
    const persone = Math.max(1, Math.min(posti, 1 + caso(3)));
    const { table, atts } = await tavolo(['Anna', 'Bruno', 'Carla', 'Dario'].slice(0, persone), { game, tempo: k % 3 === 0 ? 0 : 30, sostituto: k % 2 === 0, bots: posti - persone });
    const collegati = new Set(atts.map((a) => a.id));
    let now = 2000, passi = 0;
    while (table.phase === 'partita' && passi++ < 6000){
      // ogni tanto qualcuno cade o rientra (mai tutti insieme: con tutti fuori il tavolo aspetta, ed è giusto)
      if (caso(12) === 0){
        const a = atts[caso(atts.length)];
        if (collegati.has(a.id)){ if (collegati.size > 1) collegati.delete(a.id); } else collegati.add(a.id);
        presence(table, collegati, now);
      }
      // una persona collegata a cui tocca gioca una mossa valida a caso, due volte su tre; altrimenti passa il tempo
      const m = atts.filter((a) => collegati.has(a.id)).map((a) => ({ a, st: stato(table, a, now, collegati) })).filter((x) => x.st.legal.length);
      if (m.length && caso(3) > 0){
        const { a, st } = m[caso(m.length)];
        const r = await handle(table, a, { t: 'mossa', action: st.legal[caso(st.legal.length)] }, { games, now, online: collegati });
        assert.ok(r.ok || r.error, `${game}: una mossa valida non rompe il tavolo`);
        now += 200;
      } else {
        const w = wakeAt(table, now);
        now = w != null ? Math.max(now + 1, w) : now + 5000;
        presence(table, collegati, now);
        tick(table, { games, now, rnd: () => rng.next() });
      }
      // coerenza a ogni passo: i posti sono quelli dell'inizio, la vista di ognuno si calcola, la scadenza (se c'è)
      // è del posto di turno e quel posto è una persona
      assert.equal(new Set(table.seats).size, posti, `${game}: posti doppi`);
      for (const a of atts){
        const st = stato(table, a, now, collegati);
        assert.ok(st.view && st.status, `${game}: vista mancante`);
        assert.equal(st.me.seat, table.seats.indexOf(a.id));
      }
      if (table.phase === 'partita' && table.scade){
        const st = stato(table, { role: 'tv' }, now, collegati);
        // (nelle fasi in cui scelgono tutti insieme, rules.aTempoTutti, il turno non è di nessuno)
        if (!table.scade.servizio && st.status.turn != null) assert.equal(table.scade.seat, st.status.turn, `${game}: scadenza di un posto che non è di turno`);
        assert.ok(!table.members.find((x) => x.id === table.seats[table.scade.seat]).bot, `${game}: scadenza per un computer`);
        assert.ok(table.tempoAttivo > 0 || table.scade.lunga, `${game}: senza tempo per mossa vale solo l'attesa lunga`);
      }
    }
    if (table.phase === 'fine'){
      finite++;
      const st = stato(table, atts[0], now, collegati);
      assert.equal(st.status.over, true);
      assert.ok(st.prova, `${game}: a partita finita c’è la prova del mazzo`);
      assert.equal(table.scade, null);
    } else {
      // senza tempo e senza sostituto una persona caduta ferma la partita: è la scelta «Aspettiamo», non un errore
      assert.ok(table.tempoAttivo === 0, `${game} (partita ${k}): con il tempo acceso la partita deve finire (${passi} passi)`);
    }
  }
  if (process.env.CONTA) console.log('finite', finite);
  assert.ok(finite >= 60, `la gran parte delle partite arriva in fondo (${finite} su 100)`);
});

// L'estrazione da sola (rules.automatica, richiesta di Sergio del 20/12/2026): nella Tombola, nel Cavadduzzu e nel
// Mercante in fiera chi estrae non preme niente. La mossa non arriva al telefono tra le mosse valide.
test('estrazione da sola: il Cavadduzzu scopre una carta ogni 3 secondi, la Tombola un numero ogni 8', async () => {
  const { table, atts, tutti } = await tavolo(['Anna', 'Bruno'], { tempo: 0, game: 'cavadduzzu' });
  for (const [i, a] of atts.entries()) assert.ok((await handle(table, a, { t: 'mossa', action: { type: 'punta', seme: ['D', 'C'][i] } }, { games, now: 2500, online: tutti })).ok);
  assert.equal(table.match.state.phase, 'corsa');
  const anna = stato(table, atts[0], 2500, tutti);
  assert.deepEqual(anna.legal, [], 'chi tiene il mazzo non ha il pulsante «Scopri»');
  assert.equal(table.scade, null, 'nessuna attesa lunga: non tocca a nessuno');
  assert.equal(wakeAt(table, 2500), 5500);
  assert.equal(tick(table, { games, now: 5499 }), false);
  assert.equal(tick(table, { games, now: 5500 }), true);
  assert.equal(table.match.state.uscite.length, 1);
  assert.equal(wakeAt(table, 5500), 8500, 'la prossima tra 3 secondi');
  // una corsa intera, solo con la sveglia
  let now = 5500;
  while (table.phase === 'partita'){ now = wakeAt(table, now); tick(table, { games, now }); }
  assert.equal(table.phase, 'fine');

  const t2 = await tavolo(['Anna', 'Bruno'], { tempo: 0, game: 'tombola' });
  assert.deepEqual(stato(t2.table, t2.atts[0], 2000, t2.tutti).legal, [], 'il banco non ha «Estrai»');
  assert.equal(wakeAt(t2.table, 2000), 6000, 'il primo numero dopo 4 secondi');
  tick(t2.table, { games, now: 6000 });
  assert.equal(t2.table.match.state.drawnCount, 1);
  // la pausa caffè (rara, capita anche al primo numero) ne aggiunge 4
  assert.ok([14000, 18000].includes(wakeAt(t2.table, 6000)), 'poi uno ogni 8 secondi');
});

test('estrazione da sola: nel Mercante in fiera chi vende e compra non sposta l\'estrazione già in programma', async () => {
  const { table, atts, tutti } = await tavolo(['Anna', 'Bruno', 'Carla'], { tempo: 0, game: 'mercante-in-rete' });
  let now = 3000;
  // l'asta: il mercante mette all'asta, nessuno offre e il tavolo batte finché non c'è più niente
  for (let k = 0; k < 60 && table.match.state.phase === 'asta'; k++){
    const a = stato(table, atts[0], now, tutti).legal.find((x) => x.type === 'lotto');
    if (a) assert.ok((await handle(table, atts[0], { t: 'mossa', action: a }, { games, now, online: tutti })).ok);
    else { now = wakeAt(table, now); assert.equal(tick(table, { games, now }), true); }
  }
  assert.equal(table.match.state.phase, 'estrazione');
  const at = table.auto.at;
  assert.equal(at, now + 8000);
  const vendi = stato(table, atts[1], now, tutti).legal.find((x) => x.type === 'vendi');
  assert.ok((await handle(table, atts[1], { t: 'mossa', action: vendi }, { games, now: now + 5000, online: tutti })).ok);
  assert.equal(table.auto.at, at, 'la vendita non sposta l\'estrazione');
  assert.equal(tick(table, { games, now: at }), true);
  assert.equal(table.match.state.drawn, 1);
});

test('attesa lunga: un riepilogo che nessuno manda avanti passa da solo dopo 3 minuti', async () => {
  const finto = { id: 'finto', players: { min: 2, max: 2 },
    setup: () => ({ phase: 'riepilogo', hand: 1 }),
    legal: (s, seat) => (s.phase === 'riepilogo' && seat === 0 ? [{ type: 'avanti' }] : []),
    apply: (s) => ({ ...s, phase: 'gioca', hand: s.hand + 1 }),
    view: (s) => ({ ...s }), status: () => ({ over: false, turn: null }) };
  const gs = { finto: { rules: finto, bot: (view, legal) => legal[0] || null } };
  const table = createTable('ABCDE', 0), att = { role: 'p' };
  for (const msg of [{ t: 'ciao', name: 'Anna', key: key(1) }, { t: 'gioco', game: 'finto' }, { t: 'bot' }, { t: 'via' }]) assert.ok((await handle(table, att, msg, { games: gs, now: 1000 })).ok);
  const online = new Set([att.id]);
  presence(table, online, 1000);
  assert.ok(table.scade?.servizio && table.scade.lunga);
  tick(table, { games: gs, now: table.scade.at - 1, online });
  assert.equal(table.match.state.hand, 1);
  assert.ok(tick(table, { games: gs, now: table.scade.at, online }));
  assert.equal(table.match.state.hand, 2);
});
