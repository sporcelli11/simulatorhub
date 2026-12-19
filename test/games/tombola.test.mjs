import test from 'node:test';
import assert from 'node:assert/strict';
import tombola, { makeSeries, PRIZES, cardHits } from '../../games/tombola/rules.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const colOf = (n) => (n === 90 ? 8 : Math.floor(n / 10));

test('tombola: ogni serie di sei cartelle è valida e contiene i 90 numeri una volta', () => {
  for (let k = 1; k <= 300; k++){
    const series = makeSeries(createRng(seedOf(k)));
    assert.equal(series.length, 6);
    const all = series.flat(2).filter(Boolean);
    assert.equal(all.length, 90); assert.equal(new Set(all).size, 90);
    for (const card of series){
      assert.equal(card.length, 3);
      for (const row of card){ assert.equal(row.length, 9); assert.equal(row.filter(Boolean).length, 5, 'cinque numeri per riga'); }
      for (let c = 0; c < 9; c++){
        const col = card.map((r) => r[c]).filter(Boolean);
        assert.ok(col.length >= 1, 'nessuna colonna vuota');
        assert.deepEqual(col, col.slice().sort((a, b) => a - b), 'colonna in ordine crescente');
        for (const n of col) assert.equal(colOf(n), c, `il ${n} è nella colonna giusta`);
      }
    }
  }
});

test('tombola: solo il banco estrae; la vista del tavolo non contiene cartelle né i numeri futuri', () => {
  const m = createMatch(tombola, { seats: 4, seed: seedOf(7) });
  assert.deepEqual(m.legal(1), []);
  assert.throws(() => m.act(1, { type: 'estrai' }), RuleError);
  m.act(0, { type: 'estrai' });
  const tv = m.view(null);
  assert.equal(tv.cards, undefined); assert.equal(tv.bag, undefined);
  assert.equal(tv.drawn.length, 1); assert.equal(tv.left, 89);
  assert.equal(m.view(2).cards.length, 2);
  assert.equal(m.view(2).bag, undefined);
});

test('tombola: premi nell’ordine, uno per estrazione, fatti con l’ultimo numero uscito', () => {
  for (let k = 1; k <= 60; k++){
    const m = createMatch(tombola, { seats: 2 + (k % 9), seed: seedOf(k), options: { cartelle: [1, 2, 3, 4, 6][k % 5] } });
    let prev = 0;
    while (!m.status().over){
      m.act(0, { type: 'estrai' });
      const now = m.state().prizes.length;
      assert.ok(now - prev <= 1, 'al massimo un premio per numero');
      prev = now;
    }
    const s = m.state();
    assert.deepEqual(s.prizes.map((p) => p.prize), PRIZES, 'ambo, terno, quaterna, cinquina, tombola');
    const need = { ambo: 2, terno: 3, quaterna: 4, cinquina: 5 };
    for (const p of s.prizes){
      const drawn = new Set(s.bag.slice(0, p.draw));
      assert.equal(s.bag[p.draw - 1], p.number);
      for (const w of p.winners){
        const card = s.cards[w.seat][w.card];
        if (p.prize === 'tombola') assert.equal(cardHits(card, drawn), 15);
        else assert.ok(card.some((row) => row.includes(p.number) && row.filter((n) => n && drawn.has(n)).length >= need[p.prize]));
      }
    }
    assert.ok(m.status().result.winners.length >= 1);
    assert.throws(() => m.act(0, { type: 'estrai' }), RuleError);
  }
});

test('tombola: con il tombolino si continua e vince un’altra cartella', () => {
  const m = createMatch(tombola, { seats: 5, seed: seedOf(3), options: { tombolino: true } });
  while (!m.status().over) m.act(0, { type: 'estrai' });
  const prizes = m.state().prizes;
  assert.equal(prizes.at(-1).prize, 'tombolino');
  const first = prizes.find((p) => p.prize === 'tombola').winners;
  for (const w of prizes.at(-1).winners) assert.ok(!first.some((f) => f.seat === w.seat && f.card === w.card));
});

test('tombola: trenta giocatori con sei cartelle', () => {
  const m = createMatch(tombola, { seats: 30, seed: seedOf(11), options: { cartelle: 6 } });
  assert.equal(m.state().cards.flat().length, 180);
  assert.equal(m.view(null).missing.length, 30);
});

// Variante `stessaRiga` (varianti-regionali.md §2.10 e §4.1 n. 11; Wikipedia): «No» vuol dire che la riga di una
// cartella che ha preso un premio non vale per il premio subito dopo; vale di nuovo per quello dopo ancora.
test('tombola stessaRiga: di base tutti i premi sulla stessa riga; con «No» il premio dopo va su un’altra riga', () => {
  assert.equal(tombola.options.stessaRiga.default, true);
  const pad = (nums) => [...nums, 0, 0, 0, 0];
  const cards = [[[pad([1, 10, 20, 30, 40]), pad([2, 11, 21, 31, 41]), pad([3, 12, 22, 32, 42])]],
    [[pad([50, 60, 70, 80, 90]), pad([51, 61, 71, 81, 89]), pad([52, 62, 72, 82, 88])]]];
  const first = [1, 10, 20, 2, 11, 21, 30, 40, 31, 41];
  const bag = [...first, ...Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !first.includes(n))];
  const play = (stessaRiga, draws) => {
    let s = tombola.setup({ seats: 2, options: { cartelle: 1, tombolino: false, stessaRiga }, rng: createRng(seedOf(1)) });
    s = { ...s, cards, bag };
    for (let i = 0; i < draws; i++) s = tombola.apply(s, 0, { type: 'estrai' });
    return s.prizes.map((p) => `${p.prize}@${p.number}:${p.winners.map((w) => w.row).join()}`);
  };
  assert.deepEqual(play(true, 10), ['ambo@10:0', 'terno@20:0', 'quaterna@30:0', 'cinquina@40:0']);
  // ambo sulla prima riga: il terno no (il 20 non basta), lo fa la seconda con il 21; la quaterna torna sulla prima
  // (Wikipedia: «può comunque fare quaterna sempre sulla prima riga»); la cinquina allora non può stare sulla prima
  assert.deepEqual(play(false, 10), ['ambo@10:0', 'terno@21:1', 'quaterna@30:0', 'cinquina@41:1']);
  // la tombola è di tutta la cartella: arriva lo stesso
  let s = tombola.setup({ seats: 2, options: { cartelle: 1, tombolino: false, stessaRiga: false }, rng: createRng(seedOf(1)) });
  s = { ...s, cards, bag };
  while (s.phase === 'play') s = tombola.apply(s, 0, { type: 'estrai' });
  assert.equal(s.prizes.at(-1).prize, 'tombola');
  // la TV non vede le cartelle anche con la variante; la riga dei premi è pubblica
  const tv = tombola.view(s, null);
  assert.equal(tv.cards, undefined);
  assert.deepEqual(tombola.view(s, 1).cards, cards[1], 'il posto 1 vede solo la sua cartella');
  assert.ok(!JSON.stringify(tombola.view(s, 1)).includes('[3,12,22'), 'non la riga del posto 0 che non ha fatto premi');
});

test('tombola stessaRiga: partite intere con «No» — ogni premio rispetta la riga del premio prima', () => {
  for (let k = 1; k <= 40; k++){
    const m = createMatch(tombola, { seats: 2 + (k % 7), seed: seedOf(k + 100), options: { cartelle: [1, 2, 3, 6][k % 4], stessaRiga: false } });
    while (!m.status().over) m.act(0, { type: 'estrai' });
    const prizes = m.state().prizes;
    assert.deepEqual(prizes.map((p) => p.prize), PRIZES);
    for (let i = 1; i < 4; i++){
      const prev = new Set(prizes[i - 1].winners.map((w) => `${w.seat}:${w.card}:${w.row}`));
      for (const w of prizes[i].winners) assert.ok(!prev.has(`${w.seat}:${w.card}:${w.row}`), `${prizes[i].prize} sulla riga del premio prima`);
    }
  }
});

// ---- chi è a un numero dal premio (view.vicini, per la regia della TV) ----
// Il campo dice solo quali posti sono a un numero dal premio in palio, come `missing` dice quanto manca alla tombola:
// nessun numero delle cartelle. Si controlla con le regole stesse: un posto è vicino se e solo se esiste un numero
// ancora nel sacchetto che, estratto subito, gli fa fare il premio in palio.
function viciniVeri(s){
  const out = new Set();
  for (const n of s.bag.slice(s.drawnCount)){
    const bag = [...s.bag.slice(0, s.drawnCount), n, ...s.bag.slice(s.drawnCount).filter((x) => x !== n)];
    const dopo = tombola.apply({ ...s, bag }, 0, { type: 'estrai' });
    // solo il premio in palio (con «No» lo stesso numero può dare anche la tombola: non è il premio in palio)
    const inPalio = tombola.view(s, null).nextPrize;
    for (const p of dopo.prizes.slice(s.prizes.length)) if (p.prize === inPalio) for (const w of p.winners) out.add(w.seat);
  }
  return [...out].sort((a, b) => a - b);
}

test('tombola, vista: vicini sono proprio i posti che con un numero farebbero il premio in palio (anche con le varianti)', () => {
  const prove = [{ seats: 3, cartelle: 1 }, { seats: 4, cartelle: 2, stessaRiga: false }, { seats: 5, cartelle: 1, tombolino: true }, { seats: 2, cartelle: 3, stessaRiga: false, tombolino: true }];
  prove.forEach(({ seats, ...options }, k) => {
    const m = createMatch(tombola, { seats, seed: seedOf(k + 40), options });
    let visti = 0;
    while (!m.status().over){
      const s = m.state(), tv = m.view(null);
      assert.deepEqual(tv.vicini, viciniVeri(s), `estrazione ${s.drawnCount}, premio in palio ${tv.nextPrize}`);
      assert.deepEqual(m.view(1).vicini, tv.vicini, 'lo stesso dato per tutti');
      visti += tv.vicini.length;
      m.act(0, { type: 'estrai' });
    }
    assert.ok(visti > 0);
    assert.deepEqual(m.view(null).vicini, [], 'a partita finita nessuno');
    assert.equal(m.view(null).cards, undefined);
  });
});

// ---- interfaccia: la regia della TV ----
const { default: ui } = await import('../../games/tombola/ui.js');
const { testoVisibile } = await import('../../apps/hub/src/frasi.js');
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco'];
const pad = (nums) => [...nums, 0, 0, 0, 0];
// due cartelle note: Anna ha 1-3, 10-12, 20-22, 30-32, 40-42; Bruno 50-52, 60-62, 70-72, 80-82, 88-90
const CARTE = [[[pad([1, 10, 20, 30, 40]), pad([2, 11, 21, 31, 41]), pad([3, 12, 22, 32, 42])]],
  [[pad([50, 60, 70, 80, 90]), pad([51, 61, 71, 81, 89]), pad([52, 62, 72, 82, 88])]]];
function partita(primi, options = {}){
  const s = tombola.setup({ seats: 2, options: { cartelle: 1, tombolino: false, stessaRiga: true, ...options }, rng: createRng(seedOf(1)) });
  return { ...s, cards: CARTE, bag: [...primi, ...Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !primi.includes(n))] };
}
const estrai = (s, k = 1) => { for (let i = 0; i < k; i++) s = tombola.apply(s, 0, { type: 'estrai' }); return s; };
/** Lo stato come lo riceve chi guarda: seat null è la TV (me: null). n: quanti posti (i nomi in fila). */
function vista(s, seat = null, n = s.n){
  const members = NOMI.slice(0, n).map((name, i) => ({ id: `g${i}`, name, seat: i, capo: i === 0, on: true }));
  const status = tombola.status(s);
  return { table: { code: 'ABCDE', phase: status.over ? 'fine' : 'partita', game: 'tombola', options: s.options, members },
    me: seat == null ? null : { id: `g${seat}`, seat }, view: tombola.view(s, seat), legal: seat == null ? [] : tombola.legal(s, seat), status };
}

test('tombola, TV: il momento dice chi estrae, il premio in palio e chi è a un numero', () => {
  let s = partita([5, 1, 50, 10, 7]);
  assert.match(testoVisibile(ui.moment(vista(s))), /Estrae Anna$/, 'prima del primo numero: il banco');
  assert.match(ui.moment(vista(s)), /class="pedina/, 'con la pedina di chi estrae');
  s = estrai(s);                                                         // il 5 non è di nessuno
  assert.deepEqual(tombola.view(s, null).vicini, []);
  assert.equal(ui.moment(vista(s)), 'Si gioca per l’ambo');
  s = estrai(s);                                                         // l'1: ad Anna ne manca uno sulla prima riga
  assert.equal(ui.moment(vista(s)), 'Manca un numero ad Anna <small>per l’ambo</small>');
  s = estrai(s);                                                         // il 50: anche a Bruno
  assert.equal(ui.moment(vista(s)), 'Manca un numero ad Anna e Bruno <small>per l’ambo</small>');
  s = estrai(s);                                                         // il 10: ambo di Anna, ora il terno
  assert.equal(s.prizes[0].prize, 'ambo');
  assert.equal(ui.moment(vista(s)), 'Manca un numero ad Anna <small>per il terno</small>');
  // al più tre nomi, poi quanti altri; «ed» davanti a Elena
  const sei = vista(s, null, 6);
  const con = (vicini) => ui.moment({ ...sei, view: { ...sei.view, vicini } });
  assert.equal(con([2, 4]), 'Manca un numero a Carla ed Elena <small>per il terno</small>');
  assert.equal(con([1, 2, 3, 5]), 'Manca un numero a Bruno, Carla, Dario e un altro <small>per il terno</small>');
  assert.equal(con([0, 1, 2, 3, 4, 5]), 'Manca un numero ad Anna, Bruno, Carla e altri 3 <small>per il terno</small>');
  // il «tocca a» non c'è: la TV non mette la pedina del turno davanti a queste frasi
  for (const f of [ui.moment(vista(s)), con([2, 4])]) assert.doesNotMatch(f, /^Tocca/);
});

test('tombola, TV: nella barra quanti numeri sono usciti («12 di 90»), niente prima del primo', () => {
  let s = partita([5, 1, 50]);
  assert.deepEqual(ui.avanza(vista(s)), []);
  s = estrai(s, 3);
  const [pezzo, ...altro] = ui.avanza(vista(s));
  assert.equal(altro.length, 0);
  assert.equal(testoVisibile(pezzo), '3 di 90');
  assert.match(pezzo, /aria-label="3 numeri usciti su 90"/);
  assert.match(ui.avanza(vista(estrai(partita([5]))))[0], /aria-label="1 numero uscito su 90"/);
});

test('tombola, TV: sotto il disco i 4 numeri usciti prima, dal più recente; non sul telefono', () => {
  let s = estrai(partita([5]));
  assert.doesNotMatch(ui.table(vista(s)), /tb-prima/, 'con un numero solo non c’è un prima');
  s = estrai(partita([5, 1, 50, 7, 8, 9]), 6);
  const tv = ui.table(vista(s));
  const prima = tv.match(/<span class="tb-prima"[^>]*>([\s\S]*?)<\/span><span class="tb-restano/);
  assert.ok(prima, 'la striscia sta nel riquadro del numero, dopo il disco');
  assert.deepEqual([...prima[1].matchAll(/class="tb-prima-n"[^>]*>(\d+)</g)].map((x) => +x[1]), [8, 7, 50, 1], 'l’ultimo (il 9) è nel disco');
  assert.match(tv, /aria-label="Prima: 8, 7, 50, 1"/);
  assert.match(tv, /<span class="tb-prima-parola" aria-hidden="true">Prima<\/span>/);
  assert.doesNotMatch(ui.table(vista(s, 1)), /tb-prima/, 'il telefono ha già poco posto');
});

test('tombola, TV: il premio si annuncia accanto al numero che l’ha fatto, solo finché è l’ultimo uscito', () => {
  let s = estrai(partita([1, 10, 7]), 2);                                  // l'ambo di Anna con il 10
  const tv = ui.table(vista(s));
  const ultimo = tv.match(/<div class="tb-ultimo"[^>]*>([\s\S]*?)<\/div>/)[1];
  assert.match(ultimo, /class="scena-segno"[^>]*data-k="scena-tb-ambo-10" data-livello="2" data-titolo="Ambo" data-sotto="Anna"[^>]*data-figura="palline"/);
  assert.equal((tv.match(/scena-segno/g) || []).length, 1, 'non più nell’elenco dei premi');
  assert.doesNotMatch(tv.match(/<ul class="tb-premi">[\s\S]*?<\/ul>/)[0], /scena-segno/);
  assert.match(ui.table(vista(s, 1)), /data-k="scena-tb-ambo-10"/, 'anche sul telefono, vicino al numero');
  // il numero uscito e il tabellone dei 90 sono da non coprire: la scena si posa accanto, sul panno libero
  assert.match(tv, /<div class="tb-ultimo" data-evita>/);
  assert.match(tv, /<div class="tb-tabellone" data-evita role="img" aria-label="Tabellone: 2 numeri usciti">/);
  s = estrai(s);                                                          // il 7: l'ambo non è più l'ultima cosa successa
  assert.doesNotMatch(ui.table(vista(s)), /scena-segno/);
  // la tombola di livello 3 quando la partita continua per il tombolino; il premio che chiude la dice la fine
  const tutta = [1, 10, 20, 30, 40, 2, 11, 21, 31, 41, 3, 12, 22, 32, 42];
  let t = estrai(partita(tutta, { tombolino: true }), 15);
  assert.equal(t.prizes.at(-1).prize, 'tombola'); assert.equal(t.phase, 'play');
  assert.match(ui.table(vista(t)), /data-k="scena-tb-tombola-42" data-livello="3" data-titolo="Tombola" data-sotto="Anna"[^>]*data-figura="coppa"/);
  t = estrai(partita(tutta), 15);
  assert.equal(t.phase, 'over');
  assert.doesNotMatch(ui.table(vista(t)), /scena-segno/);
});

test('tombola, TV: chi è a un numero dalla tombola ha la riga accesa e «Manca 1», che salta una volta', () => {
  const quasi = [1, 10, 20, 30, 40, 2, 11, 21, 31, 41, 3, 12, 22, 32];
  const s = estrai(partita(quasi), 14);
  assert.equal(tombola.view(s, null).missing[0], 1);
  const vicini = ui.table(vista(s)).match(/<ol class="tb-vicini">([\s\S]*?)<\/ol>/)[1];
  const riga = vicini.match(/<li class="tb-manca-uno">([\s\S]*?)<\/li>/);
  assert.ok(riga, 'la riga di Anna');
  assert.match(riga[1], /^<span class="tb-chi"><span class="pedina[^]*?<span class="tb-nome">Anna<\/span><\/span><span class="anima-una au-salta" data-anima="tb-manca1-0"/);
  assert.match(riga[1], /<span aria-hidden="true">Manca 1<\/span><span class="solo-voce">manca un numero alla tombola<\/span>/);
  assert.equal((vicini.match(/tb-manca-uno/g) || []).length, 1, 'Bruno no: gliene mancano di più');
  assert.match(vicini, /<li><span class="tb-chi"><span class="pedina[^]*?<span class="tb-nome">Bruno<\/span><\/span><b>15<\/b><\/li>/);
  assert.equal(ui.moment(vista(s)), 'Manca un numero ad Anna <small>per la tombola</small>');
});

// ---- audit del 18/12/2026 (docs/qa/audit-giochi/feste.md, tools/qa/audit-giochi/feste.mjs) ----
// Con la variante «No» la cinquina può restare in palio a lungo, e lo stesso numero può chiudere la riga della cinquina
// e la cartella. Il motore guardava un premio per estrazione: dava la cinquina e non la tombola, che poi andava a una
// cartella piena più tardi (seme dell'audit «audit-tombola-riga-844»: tombola al 90 a una cartella, l'altra era piena
// dall'83); con il tombolino la partita finiva al 90 senza tombolino. Ogni premio va al primo che lo fa: la tombola è
// della prima cartella piena.
const premiIn = (s) => s.prizes.map((p) => `${p.prize}@${p.number}:${p.winners.map((w) => `${w.seat}.${w.row ?? '-'}`).join()}`);

test('tombola stessaRiga «No»: la cartella che si riempie con la cinquina fa anche tombola, con lo stesso numero', () => {
  // la prima riga fa il terno, la seconda l'ambo e poi la cinquina con il 41, la terza la quaterna: il 41 chiude tutto
  const ordine = [2, 11, 1, 10, 20, 30, 40, 3, 12, 22, 32, 21, 31, 42, 41];
  const s = estrai(partita(ordine, { stessaRiga: false }), ordine.length);
  assert.deepEqual(premiIn(s), ['ambo@11:0.1', 'terno@20:0.0', 'quaterna@32:0.2', 'cinquina@41:0.1', 'tombola@41:0.-']);
  assert.equal(s.phase, 'over');
  assert.deepEqual(tombola.status(s).result.winners, [0]);
  // con il tombolino si continua, e il tombolino lo fa Bruno
  let t = estrai(partita(ordine, { stessaRiga: false, tombolino: true }), ordine.length);
  assert.equal(t.phase, 'play');
  assert.equal(tombola.view(t, null).nextPrize, 'tombolino');
  // la TV annuncia la tombola, non la cinquina fatta con lo stesso numero
  assert.match(ui.table(vista(t)), /data-k="scena-tb-tombola-41" data-livello="3" data-titolo="Tombola"/);
  while (t.phase === 'play') t = tombola.apply(t, 0, { type: 'estrai' });
  assert.equal(t.prizes.at(-1).prize, 'tombolino');
  assert.deepEqual(t.prizes.at(-1).winners, [{ seat: 1, card: 0 }]);
  // la regola di base non cambia: un premio per estrazione e la cinquina prima della tombola
  const base = estrai(partita(ordine), ordine.length);
  assert.deepEqual(premiIn(base), ['ambo@11:0.1', 'terno@20:0.0', 'quaterna@30:0.0', 'cinquina@40:0.0', 'tombola@41:0.-']);
});

test('tombola stessaRiga «No»: se la cartella si riempie sulla riga della quaterna è tombola lo stesso', () => {
  // la seconda riga (l'ambo) si riempie mentre è in palio il terno; la prima fa il terno; la terza fa la quaterna con il
  // 32 e chiude la cartella con il 42: con «No» quella riga non vale per la cinquina, ma la cartella è piena
  const ordine = [2, 11, 21, 31, 41, 1, 10, 20, 30, 40, 3, 12, 22, 32, 42];
  const s = estrai(partita(ordine, { stessaRiga: false }), ordine.length);
  // la cinquina resta senza nessuno: la tombola chiude la partita (dubbio per Sergio nel rapporto dell'audit)
  assert.deepEqual(premiIn(s), ['ambo@11:0.1', 'terno@20:0.0', 'quaterna@32:0.2', 'tombola@42:0.-']);
  assert.equal(s.phase, 'over');
  assert.deepEqual(tombola.status(s).result.winners, [0]);
  assert.equal(tombola.view(s, null).nextPrize, null);
});
