import test from 'node:test';
import assert from 'node:assert/strict';
import tombola, { makeSeries, PRIZES, cardHits } from '../../games/tombola/rules.js';
import { durataNumero, durataPremio, RESPIRO_MS, raccontaTombola } from '../../games/tombola/voce.js';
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

test('tombola: premi nell’ordine; con «Sì, tutti» uno per estrazione, fatto con l’ultimo numero uscito', () => {
  for (let k = 1; k <= 60; k++){
    const m = createMatch(tombola, { seats: 2 + (k % 9), seed: seedOf(k), options: { cartelle: [1, 2, 3, 4, 6][k % 5], stessaRiga: true } });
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
  assert.deepEqual(Object.keys(m.view(null)).sort(), ['banco', 'casa', 'drawn', 'gridi', 'last', 'left', 'nextPrize', 'numeri', 'phase', 'prizes', 'seats', 'vicini'], 'la TV non sa altro');
});

// Variante `stessaRiga` (varianti-regionali.md §2.10 e §4.1 n. 11; Wikipedia): «No» vuol dire che la riga di una
// cartella che ha preso un premio non vale per il premio subito dopo; vale di nuovo per quello dopo ancora.
test('tombola stessaRiga: di base «No» (Sergio, 20/12), il capotavola accende «Sì, tutti»; con «No» il premio dopo va su un’altra riga', () => {
  assert.equal(tombola.options.stessaRiga.default, false);
  assert.equal(tombola.options.stessaRiga.advanced, false, 'si vede tra le regole, non nascosta');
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
// Il campo dice solo quali posti sono a un numero dal premio in palio, mai quali numeri aspettano: Si controlla con le regole stesse: un posto è vicino se e solo se esiste un numero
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

test('tombola, TV: niente frase del momento, nemmeno prima del primo numero (i numeri escono da soli)', () => {
  let s = partita([5, 1, 50, 10, 7]);
  assert.equal(ui.moment(vista(s)), '', 'prima del primo numero: nessuno estrae a mano (20/12)');
  s = estrai(s);
  assert.equal(ui.moment(vista(s)), '', 'dopo: il premio in palio è nella lista, i vicini a destra (Sergio, 19/12)');
  s = estrai(estrai(s));
  assert.equal(ui.moment(vista(s)), '');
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
  assert.match(ultimo, /class="scena-segno"[^>]*data-k="scena-tb-ambo-10" data-livello="2" data-titolo="Ambo!" data-sotto="Anna"[^>]*data-figura="palline"/);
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
  assert.match(ui.table(vista(t)), /data-k="scena-tb-tombola-42" data-livello="3" data-titolo="Tombola!" data-sotto="Anna"[^>]*data-figura="coppa"/);
  t = estrai(partita(tutta), 15);
  assert.equal(t.phase, 'over');
  assert.doesNotMatch(ui.table(vista(t)), /scena-segno/);
});

// ---- TOM-E1: la riga già pronta prende il premio appena entra in palio ----
const premiIn = (s) => s.prizes.map((p) => `${p.prize}@${p.number}:${p.winners.map((w) => `${w.seat}.${w.row ?? '-'}`).join()}`);
const pronte = (s, prize, need) => {
  const usciti = new Set(s.bag.slice(0, s.drawnCount)), prev = s.prizes.at(-1);
  const ferme = new Set(s.options.stessaRiga ? [] : prev.winners.map((w) => `${w.seat}.${w.card}.${w.row}`));
  return s.cards.flatMap((cards, seat) => cards.flatMap((card, c) => card.map((row, r) => ({ id: `${seat}.${c}.${r}`, k: row.filter((n) => n && usciti.has(n)).length }))))
    .filter((x) => x.k >= need && !ferme.has(x.id)).map((x) => x.id);
};

test('tombola, riga pronta: il terno e la quaterna con lo stesso numero, e la partita finisce sempre con i cinque premi', () => {
  // la seconda riga fa l'ambo e arriva a cinque mentre è ferma per il terno; la prima fa il terno con il 20: in quel
  // momento entra in palio la quaterna, e la seconda riga la prende
  const ordine = [2, 11, 21, 31, 41, 1, 10, 20, 30, 40, 3, 12, 22, 32, 42];
  const s = estrai(partita(ordine, { stessaRiga: false }), ordine.length);
  assert.deepEqual(premiIn(s), ['ambo@11:0.1', 'terno@20:0.0', 'quaterna@20:0.1', 'cinquina@40:0.0', 'tombola@42:0.-']);
  assert.equal(s.phase, 'over');
  assert.deepEqual(tombola.status(s).result.winners, [0]);
  // con «Sì, tutti» la stessa riga prende tutto e il caso non esiste
  assert.deepEqual(premiIn(estrai(partita(ordine), ordine.length)), ['ambo@11:0.1', 'terno@21:0.1', 'quaterna@31:0.1', 'cinquina@41:0.1', 'tombola@42:0.-']);
});

test('tombola, riga pronta: più righe pronte dividono; nessuna riga valida resta senza premio, in tante partite', () => {
  // ambo di tutti e due con lo stesso numero (il 1 è su tutte e due le cartelle); poi quelle due righe si riempiono ferme
  // e il terno lo fa la terza riga di Anna: la quaterna è di tutte e due
  const cards = [[[pad([1, 10, 20, 30, 40]), pad([2, 11, 21, 31, 41]), pad([3, 12, 22, 32, 42])]],
    [[pad([1, 10, 20, 30, 40]), pad([51, 61, 71, 81, 89]), pad([52, 62, 72, 82, 88])]]];
  const s = estrai({ ...partita([10, 1, 20, 30, 3, 12, 22], { stessaRiga: false }), cards }, 7);
  assert.deepEqual(premiIn(s), ['ambo@1:0.0,1.0', 'terno@22:0.2', 'quaterna@22:0.0,1.0']);
  const NEED = { terno: 3, quaterna: 4, cinquina: 5 };
  let doppi = 0;
  for (let k = 1; k <= 120; k++){
    const m = createMatch(tombola, { seats: 2 + (k % 29), seed: seedOf(k + 500), options: { cartelle: [1, 2, 3, 6][k % 4], stessaRiga: k % 3 === 0 } });
    while (!m.status().over){
      const prima = m.state().prizes.length;
      m.act(0, { type: 'estrai' });
      const st = m.state(), prize = tombola.view(st, null).nextPrize;
      if (st.prizes.length - prima > 1) doppi++;
      if (NEED[prize]) assert.deepEqual(pronte(st, prize, NEED[prize]), [], `${prize} in palio e una riga ce l'ha già`);
    }
    assert.deepEqual(m.state().prizes.map((p) => p.prize), PRIZES);
    assert.ok(m.state().prizes[3].draw < m.state().prizes[4].draw, 'la cinquina arriva prima della tombola');
  }
  assert.ok(doppi > 0, 'il caso è stato visto davvero');
});

test('tombola, riga pronta: una partita salvata prima del 22/12 con la cinquina ferma non perde la tombola', () => {
  const ordine = [2, 11, 21, 31, 41, 1, 10, 20, 30, 40, 3, 12, 22, 32, 42];
  const s = estrai(partita(ordine, { stessaRiga: false }), 14);
  const vecchia = { ...s, prizes: s.prizes.slice(0, 2) };           // la quaterna non era stata data
  for (const k of ['casa', 'numeri', 'gridi']) delete vecchia[k];
  delete vecchia.options.primaFigura;
  assert.doesNotThrow(() => ui.table(vista(vecchia)));
  assert.doesNotThrow(() => ui.hand(vista(vecchia, 0)));
  assert.equal(estrai(vecchia).prizes.at(-1).prize, 'tombola');
});

// ---- TOM-A: chi è a un numero, e «Ti serve il 37» solo sul proprio telefono ----
test('tombola, attesi: sono proprio i numeri che darebbero il premio; solo nella propria vista, mai con l’ambo in palio', () => {
  [{ seats: 3, cartelle: 2, stessaRiga: false }, { seats: 4, cartelle: 1, tombolino: true, stessaRiga: true }].forEach(({ seats, ...options }, k) => {
    const m = createMatch(tombola, { seats, seed: seedOf(k + 60), options });
    while (!m.status().over){
      const s = m.state(), tv = m.view(null), resto = s.bag.slice(s.drawnCount);
      assert.ok(!('attesi' in tv), 'la TV non riceve i numeri');
      for (let seat = 0; seat < seats; seat++){
        const veri = tv.nextPrize === 'ambo' ? [] : resto.filter((n) => {
          const dopo = tombola.apply({ ...s, bag: [...s.bag.slice(0, s.drawnCount), n, ...resto.filter((x) => x !== n)] }, 0, { type: 'estrai' });
          return dopo.prizes.slice(s.prizes.length).some((p) => p.prize === tv.nextPrize && p.winners.some((w) => w.seat === seat));
        }).sort((a, b) => a - b);
        assert.deepEqual(m.view(seat).attesi, veri, `estrazione ${s.drawnCount}, posto ${seat}`);
      }
      m.act(0, { type: 'estrai' });
    }
    assert.deepEqual(m.view(0).attesi, []);
  });
});

test('tombola, TV: accanto al premio in palio solo le pedine di chi è a un numero, senza numero né frase; al più quattro', () => {
  let s = estrai(partita([1, 10, 20, 30, 50]), 5);                  // Anna ha la quaterna: le serve il 40
  assert.deepEqual(tombola.view(s, 0).attesi, [40]);
  const riga = (html) => html.match(/<li class="prossimo[^]*?<\/li>/)[0];
  const tv = riga(ui.table(vista(s)));
  assert.match(tv, /aria-label="Cinquina, in palio\. A un numero dal premio: Anna"/);
  assert.equal((tv.match(/class="pedina/g) || []).length, 1);
  assert.doesNotMatch(testoVisibile(tv), /\d|serve|manca/i);
  assert.doesNotMatch(tv, /40/, 'nemmeno in un attributo');
  assert.match(ui.hand(vista(s, 0)), /Ti serve il 40/);
  assert.match(ui.hand(vista(s, 0)), /class="num aspettato">40</);
  assert.doesNotMatch(ui.hand(vista(s, 1)), /Ti serve|aspettato/, 'gli altri non lo sanno');
  assert.doesNotMatch(ui.table(vista(s, 1)), /tb-aspettano[^]*40/);
  // con l'ambo in palio niente pedine: sarebbero quasi tutti
  s = estrai(partita([1]));
  assert.deepEqual(tombola.view(s, null).vicini, [0]);
  assert.doesNotMatch(riga(ui.table(vista(s))), /class="pedina/);
  // in trenta la riga resta corta
  const m = createMatch(tombola, { seats: 30, seed: seedOf(12), options: { cartelle: 3 } });
  while (m.view(null).nextPrize === 'ambo' || m.view(null).vicini.length < 6) m.act(0, { type: 'estrai' });
  const tutti = { ...vista(m.state()), table: { ...vista(m.state()).table, members: Array.from({ length: 30 }, (_, i) => ({ id: `g${i}`, name: `Ospite ${i}`, seat: i })) } };
  const lunga = riga(ui.table(tutti));
  assert.equal((lunga.match(/class="pedina/g) || []).length, 4);
  assert.match(lunga, new RegExp(`\\+${m.view(null).vicini.length - 4}<`));
});

test('tombola, telefono: due o tre numeri si dicono, di più li mostrano le caselle', () => {
  let s = estrai(partita([1, 10, 50]), 3);
  assert.match(ui.hand(vista(s, 0)), /Ti serve il 20, il 30 o il 40</);
  const due = estrai(partita([1, 10, 20, 2], { stessaRiga: true }), 4);
  assert.deepEqual(tombola.view(due, 0).attesi, [30, 40]);
  assert.match(ui.hand(vista(due, 0)), /Ti serve il 30 o il 40</);
  s = estrai(partita([1, 10, 2, 11], { stessaRiga: false }), 4);
  assert.deepEqual(tombola.view(s, 0).attesi, [21, 31, 41]);
});

// ---- TOM-B e TOM-B2: la voce (games/tombola/voce.js; la coda e il copione in test/hub/voce.test.mjs) ----
test('tombola, voce: il numero, poi la figura; un premio si dice quando la TV lo mostra, una volta', () => {
  const dette = (p, n, o) => { let prima = vista(p); return ui.frames(vista(p), vista(n)).map((x) => { const a = raccontaTombola(prima, x.state).map((y) => y.dice); prima = x.state; return a; }); };
  const p = partita([90, 10]);
  assert.deepEqual(dette(p, estrai(p)), [['n-90', 's-nap-90']]);
  assert.deepEqual(dette(partita([90], { smorfia: 'numeri' }), estrai(partita([90], { smorfia: 'numeri' }))), [['n-90', null]]);
  const casa = tombola.apply(p, 1, { type: 'casa', nomi: ['90 La suocera'] });
  assert.deepEqual(dette(casa, estrai(casa)), [['n-90', null]], 'i nomi di casa si leggono, non si dicono');
  const a = estrai(partita([1, 10]));
  assert.deepEqual(dette(a, estrai(a)), [['n-10'], ['tb-ambo']], 'con un premio in arrivo niente figura');
  // prima la figura: la voce dice la figura con il punto di domanda, poi il numero, poi il premio
  const f = estrai(partita([1, 10], { primaFigura: true }));
  assert.deepEqual(dette(f, estrai(f)), [['s-nap-10'], ['n-10'], ['tb-ambo']]);
});

test('tombola, prima la figura: per due secondi e mezzo il numero non è nella pagina, né sulla TV né sui telefoni', () => {
  assert.equal(tombola.options.primaFigura.default, false);
  assert.equal(tombola.options.primaFigura.regola, false);
  const p = estrai(partita([5, 90, 62], { primaFigura: true })), n = estrai(p);
  assert.equal(tombola.pausa(n), 2500);
  assert.equal(tombola.pausa(estrai(n)), 0, 'il 62 non ha nome: esce subito');
  assert.equal(tombola.pausa(estrai(partita([90]))), 0);
  for (const seat of [null, 0, 1]){
    const [indovina, ...altri] = ui.frames(vista(p, seat), vista(n, seat));
    assert.equal(indovina.ms, 2500);
    assert.deepEqual(altri.map((x) => x.state.view.last), [90]);
    const html = ui.table(indovina.state) + (seat == null ? ui.arena(indovina.state) : ui.hand(indovina.state));
    assert.match(html, /’A paura/);
    // il 90 c'è solo fra le caselle del tabellone (e nelle cartelle di chi ce l'ha), uguale a tutti gli altri numeri
    assert.match(html, /<span class="tb-n">90<\/span>/);
    assert.doesNotMatch(html.replace(/<svg[^]*?<\/svg>|<input[^>]*>/g, '').replace(/<span class="tb-n">90<\/span>/, '').replace(/<span class="num">90<\/span>/, ''), /\b90\b|Novanta/i);
    if (seat != null) assert.match(ui.hand(indovina.state), /Che numero è\?/);
  }
});

// ---- TOM-C: le scene ----
test('tombola, scene: una alla volta e solo sulla TV; con un premio si vede il premio; il nome di casa la toglie', () => {
  const s = estrai(partita([5, 90, 7]), 2), scene = (html) => (html.match(/tb-scena /g) || []).length;
  assert.equal(scene(ui.table(vista(s))), 1);
  assert.match(ui.table(vista(s)), /^<div class="tb"><span class="anima-una tb-scena tbs-paura"/, 'per prima: sta dietro a tutto');
  assert.equal(scene(ui.table(vista(s, 0))), 0, 'il telefono ha solo la carta');
  assert.equal(scene(ui.table(vista(estrai(s)))), 0, 'al numero dopo è finita');
  assert.equal(scene(ui.table(vista(tombola.apply(s, 0, { type: 'casa', nomi: ['90 La suocera'] })))), 0);
  assert.equal(scene(ui.table(vista(estrai(partita([50, 90]), 2)))), 0, 'il 90 fa l’ambo di Bruno: si festeggia lui');
  assert.equal(scene(ui.table(vista(estrai(partita([90], { smorfia: 'numeri' }))))), 0);
});

test('tombola, stanza: la gatta, la candela e la neve restano fino alla fine, solo sulla TV; il finale abbassa la luce', () => {
  const s = estrai(partita([3, 47, 25, 90]), 4), stanza = ui.arena(vista(s));
  for (const x of ['gatta', 'candela', 'neve']) assert.match(stanza, new RegExp(`tb-resta-${x}`));
  assert.doesNotMatch(stanza, /tb-resta-paura|tb-buio/);
  assert.doesNotMatch(ui.arena(vista(s, 0)), /tb-resta/);
  const quasi = estrai(partita([1, 10, 20, 30, 40, 2, 11, 21, 31, 41, 3, 12, 22, 32]), 14);
  assert.match(ui.arena(vista(quasi)), /tb-buio/);
  assert.doesNotMatch(ui.arena(vista(estrai(partita([1, 10, 20, 30, 40]), 5))), /tb-buio/, 'la tombola è in palio ma nessuno è vicino');
});

// ---- TOM-D: i segni e il grido ----
test('tombola, segni: il numero appena uscito aspetta il dito, al numero dopo il segno cade da solo; niente cambia per il tavolo', () => {
  const s = estrai(partita([1, 7]));
  const prima = ui.hand(vista(s, 0));
  assert.match(prima, /class="num ora da-segnare">1<button class="tb-dito"[^>]*data-act="tb-segna" aria-label="Segna l’1"/);
  assert.deepEqual(ui.act(vista(s, 0), 'tb-segna', null, null), { sel: null }, 'nessuna mossa al tavolo');
  assert.match(ui.hand(vista(s, 0)), /class="num segnato ora appena">1</);
  const altro = estrai(partita([10, 7]), 2);                         // un altro numero, mai toccato
  assert.match(ui.hand(vista(altro, 0)), /class="num segnato appena">10</);
  assert.doesNotMatch(ui.hand(vista(altro, 0)), /tb-dito/);
  for (const k of ['fagiolo', 'lenticchia', 'mandarino', 'noce']) assert.match(prima, new RegExp(`data-act="tb-segno:${k}"`));
  assert.match(prima, /tb-con-fagiolo/);
});

test('tombola, grido: solo di chi ha il premio, un secondo tocco non è un errore, e i premi non cambiano mai', () => {
  const s = estrai(partita([1, 10]), 2);
  assert.throws(() => tombola.apply(s, 1, { type: 'grido', premio: 'ambo' }), RuleError);
  assert.throws(() => tombola.apply(s, 0, { type: 'grido', premio: 'terno' }), RuleError);
  assert.match(ui.hand(vista(s, 0)), /data-act="tb-grida:ambo">Grida: AMBO!</);
  assert.doesNotMatch(ui.hand(vista(s, 1)), /tb-grida/);
  const g = tombola.apply(s, 0, { type: 'grido', premio: 'ambo' });
  assert.deepEqual(tombola.view(g, null).gridi, { ambo: [0] });
  assert.equal(tombola.apply(g, 0, { type: 'grido', premio: 'ambo' }), g);
  assert.doesNotMatch(ui.hand(vista(g, 0)), /tb-grida/);
  assert.deepEqual(ui.act(vista(s, 0), 'tb-grida:ambo', null, null), { action: { type: 'grido', premio: 'ambo' }, sel: null });
  // stesso sacchetto, con e senza gridi, numeri scelti e nomi di casa: stessi premi alle stesse estrazioni
  const giro = (extra) => {
    const m = createMatch(tombola, { seats: 4, seed: seedOf(77) });
    while (!m.status().over){
      m.act(0, { type: 'estrai' });
      if (!extra || m.status().over) continue;
      const v = m.view(null), p = v.prizes.at(-1);
      if (p?.draw === v.drawn.length) m.act(p.winners[0].seat, { type: 'grido', premio: p.prize });
      if (v.drawn.length === 5) m.act(2, { type: 'casa', nomi: ['22 Zio Peppe'] });
      if (v.drawn.length === 6) m.act(3, { type: 'numero', n: String([31, 32].find((n) => !v.drawn.includes(n))) });
    }
    return m.state().prizes;
  };
  assert.deepEqual(giro(true), giro(false));
  for (const type of ['casa', 'numero', 'grido']) assert.equal(tombola.aParte({ type }), true);
  assert.equal(tombola.aParte({ type: 'estrai' }), false);
});

test('tombola, fotogrammi: la TV aspetta il grido al più 3 secondi, chi l’ha fatto lo sa subito, due premi si vedono in fila', () => {
  const p = estrai(partita([1, 10])), n = estrai(p);
  const tv = ui.frames(vista(p), vista(n));
  assert.deepEqual(tv.map((x) => x.ms), [3000, 0]);
  assert.equal(tv[0].state.view.prizes.length, 0);
  assert.equal(tv[0].state.view.sospeso, true);
  assert.deepEqual(ui.frames(vista(p, 0), vista(n, 0)).map((x) => x.ms), [0], 'il telefono di Anna');
  assert.deepEqual(ui.frames(vista(p, 1), vista(n, 1)).map((x) => x.ms), [3000, 0], 'Bruno lo scopre con la TV');
  // l'ha fatto il computer: non grida, non si aspetta
  const robot = (s) => { const st = vista(s); st.table.members[0].bot = 'normale'; return st; };
  assert.deepEqual(ui.frames(robot(p), robot(n)).map((x) => x.ms), [0]);
  // il grido arriva: la coda della TV fa posto (coda.js accorcia la scena se c'è una pausa nuova)
  const g = tombola.apply(n, 0, { type: 'grido', premio: 'ambo' });
  assert.deepEqual(ui.frames(vista(n), vista(g)).map((x) => x.ms), [1]);
  assert.deepEqual(ui.frames(vista(n), vista(tombola.apply(n, 1, { type: 'casa', nomi: ['5 Ugo'] }))).map((x) => x.ms), [0]);
  // terno e quaterna con lo stesso numero: prima uno, poi l'altro
  const a = estrai(partita([2, 11, 21, 31, 1, 10, 20], { stessaRiga: false }), 6), b = estrai(a);
  const due = ui.frames(vista(a), vista(b));
  assert.deepEqual(due.map((x) => [x.ms, x.state.view.prizes.length]), [[3000, 1], [2200, 2], [0, 3]]);
  assert.match(ui.table(due[1].state), /data-titolo="Terno!"/);
  assert.match(ui.table(due[2].state), /data-titolo="Quaterna!"/);
  assert.equal(tombola.automatica(b).ms, 13000, 'il tempo basta per tutti e due');
});

test('tombola, ritmo: 8 secondi di base, 2 in più quando a qualcuno manca un numero alla tombola, 3 dopo un premio, 4 con il caffè', () => {
  const ms = (ordine, k, o, tavolo) => tombola.automatica(estrai(partita(ordine, o), k), tavolo).ms;
  assert.equal(tombola.automatica(partita([5])).ms, 4000);
  assert.equal(ms([5], 1), 8000);
  assert.equal(ms([1, 10], 2), 11000);
  assert.equal(ms([42], 1), 12000);
  assert.equal(ms([42], 1, { smorfia: 'numeri' }), 8000);
  const finale = [1, 10, 20, 30, 40, 2, 11, 21, 31, 41, 3, 12, 22, 32];
  assert.equal(ms(finale, 14), 10000);
  // i secondi scelti dal capotavola; sotto i 5 niente pause in più
  for (const passo of [3, 5, 8, 10, 15, 20, 37]) assert.equal(ms([5], 1, {}, { passo }), passo * 1000);
  assert.equal(ms([42], 1, {}, { passo: 3 }), 3000);
  assert.equal(ms(finale, 14, {}, { passo: 3 }), 3000);
});

test('tombola, ritmo: con la voce accesa il numero dopo aspetta che la chiamata sia finita, a ogni velocità', () => {
  for (let n = 1; n <= 90; n++) for (const passo of [3, 5]){
    const s = estrai(partita([n])), con = tombola.automatica(s, { passo, audio: { voce: true } }).ms;
    assert.ok(con >= durataNumero(n) + RESPIRO_MS && con >= passo * 1000, `${n} ogni ${passo}`);
  }
  const premio = estrai(partita([1, 10]), 2);
  assert.ok(tombola.automatica(premio, { passo: 3, audio: { voce: true } }).ms >= 3000 + durataPremio('ambo'));
});

// ---- TOM-F1: il mio numero ----
test('tombola, il mio numero: uno a testa, si cambia finché non esce; la pedina è sul tabellone e salta quando esce', () => {
  let s = estrai(partita([7, 31, 5]));
  for (const n of ['0', '91', 'a', '', '7']) assert.throws(() => tombola.apply(s, 1, { type: 'numero', n }), RuleError, n);
  s = tombola.apply(s, 1, { type: 'numero', n: '30' });
  s = tombola.apply(s, 1, { type: 'numero', n: '31' });
  s = tombola.apply(s, 0, { type: 'numero', n: '31' });
  assert.deepEqual(tombola.view(s, null).numeri, { 0: 31, 1: 31 });
  assert.match(ui.table(vista(s)), /<span class="tb-n">31<span class="tb-pedine tb-mio">/);
  assert.doesNotMatch(ui.table(vista(s)), /tb-padroni/);
  s = estrai(s);
  assert.match(ui.table(vista(s)), /class="anima-una tb-padroni au-salta"/);
  assert.throws(() => tombola.apply(s, 1, { type: 'numero', n: '60' }), /già uscito/);
  assert.match(ui.hand(vista(s, 1)), /Il tuo numero è uscito/);
  assert.equal(ui.act(vista(s, 1), 'tb-mio', null, { querySelector: () => ({ value: '95' }) }), null);
  assert.deepEqual(ui.act(vista(s, 1), 'tb-mio', null, { querySelector: () => ({ value: '60' }) }), { type: 'numero', n: '60' });
  for (const [nome, x] of Object.entries(tombola.libere)) assert.deepEqual(Object.keys(x).filter((k) => !['campo', 'max', 'voci'].includes(k)), [], nome);
});

test('tombola, fine: si dice quale figura ha fatto la tombola; senza nome non si dice niente', () => {
  const tutta = [1, 10, 20, 30, 40, 2, 11, 21, 31, 41, 12, 22, 32, 42, 3];
  const s = estrai(partita(tutta), 15);
  assert.match(ui.result(vista(s)), /class="tb-fatta">3: l’ha fatta la gatta</);
  assert.doesNotMatch(ui.result(vista(estrai(partita(tutta, { smorfia: 'numeri' }), 15))), /tb-fatta/);
});

test('tombola, foglio di stile: solo classi del gioco, tempi dai token, niente all’infinito né CSS troppo nuovo per le TV', async () => {
  const { readFileSync, readdirSync, existsSync } = await import('node:fs');
  const giochi = new URL('../../games/', import.meta.url), css = readFileSync(new URL('tombola/style.css', giochi), 'utf8').replace(/\/\*[^]*?\*\//g, '');
  assert.doesNotMatch(css, /:has\(|color-mix|@container|infinite|\bease\b/);
  for (const [r] of css.matchAll(/(animation|transition)[\w-]*:[^;}]+/g)) assert.doesNotMatch(r, /\d(ms|s)\b/, r);
  for (const [, corpo] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^}]*\})+)/g)) for (const [, prop] of corpo.matchAll(/[{;]\s*([\w-]+):/g)) assert.ok(['transform', 'opacity', 'visibility'].includes(prop), prop);
  // il prefisso delle scene è solo della Tombola
  for (const g of readdirSync(giochi)) if (g !== 'tombola' && existsSync(new URL(`${g}/style.css`, giochi))) assert.doesNotMatch(readFileSync(new URL(`${g}/style.css`, giochi), 'utf8'), /\.tbs-/, g);
});

test('tombola, la regola di Sergio (22/12): ambo, niente terno sulla stessa riga, quaterna sì; il telefono spiega la riga ferma', () => {
  const o = tombola.options.stessaRiga;
  assert.equal(o.default, false);
  assert.deepEqual([o.label, o.names.false, o.names.true], ['Si possono fare ambo e terno sulla stessa riga?', 'No, ma la quaterna sì', 'Sì, tutti i premi']);
  // Anna: 1 e 10 fanno ambo; con il 20 la riga ha tre numeri, ma il terno no
  let s = estrai(partita([1, 10, 20, 2, 11, 21, 30], { stessaRiga: false }), 3);
  assert.deepEqual(s.prizes.map((p) => p.prize), ['ambo']);
  assert.equal(tombola.view(s, 0).ferma, true);
  assert.equal(tombola.view(s, 1).ferma, false, 'solo chi ha quella riga');
  assert.equal('ferma' in tombola.view(s, null), false, 'la TV non lo sa');
  assert.match(ui.hand(vista(s, 0)), /Ambo già fatto: terno su un’altra riga/);
  assert.doesNotMatch(ui.hand(vista(s, 1)), /un’altra riga/);
  s = estrai(s);
  assert.equal(tombola.view(s, 0).ferma, false, 'si dice una volta, con il numero che completa la riga');
  s = estrai(s, 2);
  assert.deepEqual(s.prizes.map((p) => [p.prize, p.winners[0].row]), [['ambo', 0], ['terno', 1]]);
  s = estrai(s);
  assert.deepEqual([s.prizes[2].prize, s.prizes[2].winners[0].row], ['quaterna', 0], 'la quaterna torna sulla riga dell’ambo');
  // «Sì, tutti i premi»: il terno arriva subito
  s = estrai(partita([1, 10, 20], { stessaRiga: true }), 3);
  assert.deepEqual(s.prizes.map((p) => p.prize), ['ambo', 'terno']);
  assert.equal(tombola.view(s, 0).ferma, false);
});
