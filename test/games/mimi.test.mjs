import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import game, { teamOf, membri, mimoDi, modoDi, turniTotali, paroleDi, mescolaParole, TEMPI, GIRI, RUBA_MS } from '../../games/mimi/rules.js';
import { CATEGORIE, PAROLE, nomeCategoria } from '../../games/mimi/parole.js';
import ui, { SQUADRE, conArticolo, paroleText, contoText, SVELA_MS, ULTIME } from '../../games/mimi/ui.js';
import { battito, segnaArrivo } from '../../apps/hub/src/orologio-tavolo.js';
import { createMatch, replay, RuleError, validateGame, seatsAllowed, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { createTable, handle, tick, stateFor, presence } from '../../services/table/src/table.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const seatsOf = (m) => Array.from({ length: m.seats }, (_, i) => i);
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Giulia', 'Ivana'];
const mossa = (m, seat, type, da) => m.legal(seat).find((a) => a.type === type && (da == null || a.da === da));
const fai = (m, seat, type, da) => m.act(seat, mossa(m, seat, type, da));
/** La parola che il mimo ha in mano adesso (dallo stato segreto). */
const inMano = (s) => PAROLE[s.mazzo[s.pos % s.mazzo.length]].testo;
/** Il testo che si vede: senza tag e senza il testo solo per la voce. */
const vede = (h) => String(h).replace(/<span class="solo-voce">[\s\S]*?<\/span>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
/** Uno stato come lo manda il tavolo a un posto (null = la TV). restano: i ms che il tavolo dice ancora da aspettare. */
function stOf(m, seat, { nomi = NOMI, off = [], capo = 0, restano = null } = {}){
  const members = seatsOf(m).map((i) => ({ id: `g${i + 1}`, name: nomi[i] || `Gio${i + 1}`, bot: null, colore: (i % 8) + 1, capo: i === capo, on: !off.includes(i), seat: i }));
  return { table: { code: 'ABCDE', game: 'mimi', phase: m.status().over ? 'fine' : 'partita', played: 0, options: m.options, members, tv: 1, ...(restano == null ? {} : { orologio: { restano, ms: 60000, chiave: 'k' } }) },
    me: seat == null ? null : { id: `g${seat + 1}`, name: members[seat].name, capo: seat === capo, seat },
    view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() };
}
const nuova = (seats, options = {}, seed = SEED) => createMatch(game, { seats, seed, options });
/** Quello che si legge al centro della TV. */
const centroTV = (m, o) => { const h = ui.table(stOf(m, null, o)); return h.slice(h.indexOf('<div class="mm-centro'), h.lastIndexOf('<div class="mm-squadra') > 0 ? h.lastIndexOf('<div class="mm-squadra') : h.indexOf('<div class="mm-fila')); };

test('mimi: contratto del gioco, da 3 a 20 giocatori, niente computer', async () => {
  validateGame(game);
  assert.equal(game.id, 'mimi');
  assert.ok(!seatsAllowed(game, 2) && seatsAllowed(game, 3) && seatsAllowed(game, 4) && seatsAllowed(game, 20) && !seatsAllowed(game, 21));
  assert.throws(() => nuova(2), RuleError);
  assert.throws(() => nuova(4, { tempo: 30 }), RuleError);
  assert.throws(() => nuova(4, { giri: 4 }), RuleError);
  assert.deepEqual(TEMPI, [45, 60, 90]);
  assert.deepEqual(GIRI, [1, 2, 3]);
  // le opzioni nuove, di partenza, sono il gioco di prima
  assert.deepEqual(resolveOptions(game, {}), { modo: 'squadre', parole: 'tutte', tempo: 60, giri: 2, furto: false });
  const { GAMES } = await import('../../games/index.js');
  assert.equal(GAMES.mimi.bot, null);
  const { gameInfo } = await import('../../games/catalog.js');
  assert.equal(gameInfo('mimi').computer, false);
  assert.equal(gameInfo('mimi').giocatori, 'da 3 a 20');
});

// ---------- le parole ----------
/** La parola senza articolo, accenti e maiuscole: «il gatto» e «gatto» sono la stessa. */
const nuda = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(il|lo|la|i|gli|le|un|uno|una) |^(l|un)’/, '').replace(/[^a-z]+/g, ' ').trim();

test('mimi: circa 600 parole nostre, nessun doppione, corte, senza marchi né parole di denaro', () => {
  assert.ok(PAROLE.length >= 600, `parole: ${PAROLE.length}`);
  const viste = new Map();
  for (const p of PAROLE){
    const k = nuda(p.testo);
    assert.ok(!viste.has(k), `«${p.testo}» c’è già: «${viste.get(k)}»`);
    viste.set(k, p.testo);
    assert.match(p.testo, /^[A-Za-zàèéìòù’ ,]{2,42}$/, `«${p.testo}»: solo lettere, al più 42 caratteri`);
    assert.ok([1, 2, 3].includes(p.livello), p.testo);
    assert.ok(nomeCategoria(p.categoria), p.testo);
  }
  assert.equal(new Set(CATEGORIE.map((c) => c.id)).size, CATEGORIE.length);
  // marchi incontrati nelle ricerche (proprieta-intellettuale.md) e parole di denaro (CLAUDE.md)
  const vietate = /\b(taboo|tab[uù]|pictionary|monopoli|monopoly|risiko|scarabeo|cluedo|twister|jenga|uno|lego|barbie|disney|ping.?pong|hula.?hoop|frisbee|scotch|jeep|vespa|walkman|soldi|scommess\w*|vincit\w*|denaro|casin[oò]|slot|poker|lotteria|gratta)\b/i;
  for (const p of PAROLE) assert.doesNotMatch(p.testo, vietate, p.testo);
  // le coppie che facevano litigare (rapporto §4.10): al più una delle due
  for (const coppia of [['autista', 'tassista'], ['gallo', 'gallina'], ['dottore', 'infermiera'], ['bicchiere', 'tazza'], ['pentola', 'padella']]) assert.ok(coppia.filter((t) => viste.has(t)).length <= 1, coppia.join(' e '));
});

test('mimi: «Di Natale» ha almeno 150 parole, e il Natale facile esce anche con i più piccoli', () => {
  const natale = paroleDi('natale'), piccoli = paroleDi('piccoli');
  assert.ok(natale.length >= 150, `di Natale: ${natale.length}`);
  assert.ok(natale.every((i) => PAROLE[i].categoria === 'natale'));
  assert.ok(piccoli.length >= 200, `facili: ${piccoli.length}`);
  assert.ok(piccoli.every((i) => PAROLE[i].livello === 1));
  assert.ok(piccoli.some((i) => PAROLE[i].testo === 'Babbo Natale'));
  assert.ok(piccoli.filter((i) => PAROLE[i].categoria === 'natale').length >= 40);
  assert.ok(piccoli.every((i) => PAROLE[i].categoria !== 'proverbi'), 'ai piccoli niente proverbi');
  assert.equal(paroleDi('tutte').length, PAROLE.length);
});

test('mimi: il mazzo viene dal seme, è una mescolata intera e distribuisce le difficili', () => {
  const a = nuova(6).state(), b = nuova(6).state(), c = nuova(6, {}, seedOf(3)).state();
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.mazzo, c.mazzo);
  for (const parole of ['tutte', 'natale', 'piccoli']){
    const m = nuova(6, { parole }).state().mazzo;
    assert.deepEqual(m.slice().sort((x, y) => x - y), paroleDi(parole));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a, 'lo stato è solo JSON');
  for (let k = 0; k < 20; k++){
    const m = mescolaParole(paroleDi('tutte'), createRng(seedOf(k)));
    const dove = m.map((x, i) => (PAROLE[x].categoria === 'proverbi' ? i : -1)).filter((i) => i >= 0);
    for (let i = 1; i < dove.length; i++) assert.ok(dove[i] - dove[i - 1] >= 10, 'mai due proverbi vicini');
    for (let i = 0; i + 20 <= m.length; i += 20){ const f = m.slice(i, i + 20).filter((x) => PAROLE[x].livello === 1).length; assert.ok(f >= 5 && f <= 9, `ogni 20 parole un misto simile: ${f} facili`); }
  }
});

// ---------- le regole ----------
test('mimi: squadre a posti alterni; i turni si alternano tra le squadre e ogni squadra ne fa lo stesso numero', () => {
  for (let n = 4; n <= 20; n++){
    assert.deepEqual(membri(n, 0).concat(membri(n, 1)).sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i));
    assert.equal(membri(n, 0).length, Math.ceil(n / 2));
    for (const giri of GIRI){
      const tot = turniTotali(n, giri);
      const ordine = Array.from({ length: tot }, (_, k) => mimoDi(n, k));
      ordine.forEach((s, k) => assert.equal(teamOf(s), k % 2, `${n} giocatori, turno ${k}: tocca alla squadra ${k % 2}`));
      const volte = Array(n).fill(0);
      for (const s of ordine) volte[s]++;
      if (n % 2 === 0){
        assert.ok(volte.every((x) => x === giri), `${n} pari: ognuno mima ${giri} volte`);
        assert.deepEqual(ordine.slice(0, n), Array.from({ length: n }, (_, i) => i), 'in ordine di posto');
      } else {
        assert.ok(volte.every((x) => x >= giri), `${n} dispari: ognuno mima almeno ${giri} volte`);
        assert.ok(membri(n, 0).every((s) => volte[s] === giri), 'nella squadra grande ognuno mima proprio quante sono i giri');
        assert.ok(Math.max(...volte) - Math.min(...volte) <= Math.ceil(giri * 2 / (n - 1)) + 1);
      }
      assert.equal(ordine.filter((s) => teamOf(s) === 0).length, ordine.filter((s) => teamOf(s) === 1).length, 'stessi turni per squadra');
    }
  }
  const m = createMatch(game, { seats: 4, seed: SEED });
  assert.deepEqual(m.view(null).teams, [0, 1, 0, 1], 'in quattro: due coppie, compagni di fronte (services/table, coppie)');
});

test('mimi: chi può scegliere «Ognuno per sé»: da 3 a 8; in 3 sempre, oltre 8 mai', () => {
  assert.equal(modoDi(3, 'squadre'), 'soli');
  for (let n = 4; n <= 8; n++){ assert.equal(modoDi(n, 'soli'), 'soli'); assert.equal(modoDi(n, 'squadre'), 'squadre'); }
  for (let n = 9; n <= 20; n++) assert.equal(modoDi(n, 'soli'), 'squadre');
  assert.equal(nuova(3).view(null).teams, undefined, 'senza squadre la vista non ha `teams`: la serata conta i posti');
  for (let n = 3; n <= 8; n++) for (const giri of GIRI){
    const volte = Array(n).fill(0);
    for (let k = 0; k < turniTotali(n, giri, 'soli'); k++) volte[mimoDi(n, k, 'soli')]++;
    assert.ok(volte.every((x) => x === giri), 'ognuno mima tante volte quanti sono i giri');
  }
});

test('mimi, a squadre: via, indovinata, passo, tempo', () => {
  const m = nuova(4);
  assert.deepEqual(m.legal(0).map((a) => a.type), ['via', 'avanti']);
  assert.throws(() => m.act(1, { type: 'via' }), RuleError);
  fai(m, 0, 'via');
  assert.throws(() => m.act(0, { type: 'via' }), RuleError);
  const vecchia = mossa(m, 0, 'indovinata');
  fai(m, 0, 'indovinata');
  assert.deepEqual(m.view(null).punti, [1, 0]);
  assert.throws(() => m.act(0, vecchia), RuleError, 'il secondo tocco in ritardo non brucia la parola dopo');
  fai(m, 0, 'passo');
  assert.deepEqual(m.view(null).punti, [1, 0]);
  assert.equal(m.view(null).passi, 1);
  assert.equal(mossa(m, 0, 'annulla'), undefined, 'a squadre non serve');
  const era = inMano(m.state());
  const ultima = mossa(m, 0, 'indovinata');
  fai(m, 0, 'tempo');
  assert.equal(m.view(null).ultimo.era, era);
  assert.equal(m.view(null).ultimo.come, 'tempo');
  assert.equal(m.view(null).mimo, 1);
  // MIM-0: dopo lo zero nessuna parola si può più segnare
  assert.throws(() => m.act(0, ultima), RuleError);
  assert.deepEqual(m.view(null).punti, [1, 0]);
});

test('mimi, ognuno per sé: un punto a chi la dice e uno a chi mima; «Annulla» li toglie', () => {
  const m = nuova(5, { modo: 'soli' });
  fai(m, 0, 'via');
  assert.throws(() => m.act(0, { type: 'indovinata', parola: m.state().mazzo[0] }), RuleError, 'serve chi l’ha detta');
  assert.throws(() => m.act(0, { type: 'indovinata', parola: m.state().mazzo[0], da: 0 }), RuleError, 'non il mimo stesso');
  const prima = inMano(m.state());
  fai(m, 0, 'indovinata', 3);
  assert.deepEqual(m.view(null).punti, [1, 0, 0, 1, 0]);
  assert.deepEqual(m.view(null).da, [3]);
  fai(m, 0, 'annulla');
  assert.deepEqual(m.view(null).punti, [0, 0, 0, 0, 0]);
  assert.equal(m.view(0).parola.testo, prima, 'la parola torna in mano');
  assert.equal(mossa(m, 0, 'annulla'), undefined, 'una volta sola');
  fai(m, 0, 'indovinata', 2);
  fai(m, 0, 'passo');
  assert.equal(mossa(m, 0, 'annulla'), undefined, 'dopo un’altra mossa non si annulla più');
  fai(m, 0, 'tempo');
  assert.equal(m.view(null).mimo, 1);
  assert.equal(m.view(null).ultimo.team, null);
});

test('mimi, il furto: spento non cambia niente; acceso dà al più 1 punto all’altra squadra', () => {
  const spento = nuova(4);
  fai(spento, 0, 'via'); fai(spento, 0, 'tempo');
  assert.equal(spento.view(null).phase, 'pronti');
  const m = nuova(4, { furto: true });
  fai(m, 0, 'via'); fai(m, 0, 'indovinata');
  const era = inMano(m.state());
  fai(m, 0, 'tempo');
  assert.equal(m.view(null).phase, 'furto');
  assert.equal(m.view(null).ultimo, null, 'la parola resta coperta');
  assert.equal(mossa(m, 0, 'indovinata'), undefined);
  assert.throws(() => m.act(0, { type: 'indovinata', parola: m.state().mazzo[1] }), RuleError);
  fai(m, 0, 'rubata');
  assert.deepEqual(m.view(null).punti, [1, 1]);
  assert.equal(m.view(null).ultimo.come, 'rubata');
  assert.equal(m.view(null).ultimo.era, era);
  assert.deepEqual(m.view(null).fatte, [1, 0, 0, 0], 'il furto non conta tra le parole di chi mima');
  for (const tipo of ['salva', 'tempo']){
    fai(m, m.view(null).mimo, 'via'); fai(m, m.view(null).mimo, 'tempo'); fai(m, m.view(null).mimo, tipo);
    assert.deepEqual(m.view(null).punti, [1, 1], tipo);
    assert.equal(m.view(null).phase, 'pronti');
  }
  assert.equal(nuova(5, { furto: true, modo: 'soli' }).view(null).ruba, false, 'ognuno per sé il furto non c’è');
});

test('mimi: «avanti» chiude il turno al posto del mimo, o lo salta prima del via', () => {
  const m = nuova(4);
  fai(m, 2, 'avanti');
  assert.equal(m.view(null).ultimo.saltato, true);
  assert.equal(m.view(null).ultimo.era, null, 'nessuno ha visto la parola: resta nel mazzo');
  assert.equal(m.state().pos, 0);
  fai(m, 1, 'via'); fai(m, 0, 'avanti');
  assert.equal(m.view(null).ultimo.come, 'avanti');
  assert.equal(m.view(null).mimo, 2);
});

test('mimi: vince chi ha più punti; si può finire pari', () => {
  const fine = (punti, modo) => game.status({ phase: 'over', modo, punti, fatte: [0, 0, 0, 0] }).result;
  assert.deepEqual(fine([5, 3], 'squadre'), { points: [5, 3], winners: [0], draw: false, fatte: [0, 0, 0, 0] });
  assert.deepEqual(fine([4, 4], 'squadre').winners, []);
  assert.deepEqual(fine([2, 7, 7, 1], 'soli').winners, [1, 2]);
  assert.equal(fine([2, 7, 7, 1], 'soli').draw, true);
  assert.deepEqual(fine([2, 7, 6, 1], 'soli').winners, [1]);
});

// ---------- privacy ----------
test('mimi: la parola da mimare sta solo nella vista di chi mima, anche mentre si ruba e ognuno per sé', () => {
  for (const [n, options] of [[4, { giri: 1 }], [7, { giri: 1, furto: true }], [20, { giri: 1, furto: true }], [3, { giri: 2 }], [8, { giri: 1, modo: 'soli' }], [6, { giri: 1, parole: 'natale' }]]){
    const m = nuova(n, options, seedOf(n)), rnd = createRng(seedOf(n + 50));
    const passate = new Set();
    let guard = 0;
    while (!m.status().over){
      const s = m.state(), inGioco = s.phase === 'mima' || s.phase === 'furto';
      const segreta = inGioco ? inMano(s) : null;
      const future = s.mazzo.slice(s.pos + (inGioco ? 1 : 0)).map((i) => PAROLE[i].testo);
      const era = s.ultimo?.era == null ? null : PAROLE[s.ultimo.era].testo;
      for (const seat of [null, ...seatsOf(m)]){
        const v = m.view(seat), json = JSON.stringify(v);
        assert.ok(!('mazzo' in v) && !('pos' in v), 'il mazzo non è nella vista');
        for (const t of future) assert.ok(!json.includes(`"${t}"`), `la vista di ${seat ?? 'TV'} contiene una parola non uscita`);
        if (seat === s.mimo && inGioco) assert.equal(v.parola.testo, segreta);
        else {
          assert.equal(v.parola, undefined);
          if (segreta) assert.ok(!json.includes(`"${segreta}"`), `la vista di ${seat ?? 'TV'} contiene la parola segreta «${segreta}»`);
          if (seat != null) assert.ok(!JSON.stringify(m.legal(seat)).includes('parola'), 'le mosse degli altri non portano la parola');
          // prova forte: cambiando solo ciò che è segreto (parola in mano e mazzo dopo) non cambiano né la vista né il
          // disegno: nemmeno la categoria, una classe o una lunghezza
          const altro = structuredClone(s), qui = s.pos % s.mazzo.length;
          altro.mazzo = [...s.mazzo.slice(0, qui), ...s.mazzo.slice(qui).reverse()];
          assert.deepEqual(game.view(altro, seat), v);
        }
        if (era) assert.equal(v.ultimo.era, era, '«Che cos’era?»: a turno finito la vedono tutti');
        for (const t of passate) assert.ok(!json.includes(`"${t}"`), 'una parola passata non si vede più da nessuna parte');
      }
      if (segreta){
        const cerca = (h) => vede(h).includes(segreta);
        assert.ok(!cerca(ui.table(stOf(m, null))), 'TV');
        const st = stOf(m, (s.mimo + 1) % n);
        assert.ok(!cerca(ui.table(st) + ' ' + ui.hand(st)), 'telefono di un altro');
        assert.ok(cerca(ui.hand(stOf(m, s.mimo))), 'telefono del mimo');
        assert.ok(!cerca(ui.table(stOf(m, s.mimo))), 'il teatrino del telefono del mimo non la ripete');
      }
      const tipi = m.legal(s.mimo).filter((a) => a.type !== 'avanti' && a.type !== 'annulla');
      const a = tipi[rnd.int(tipi.length)];
      if (a.type === 'passo') passate.add(segreta);
      m.act(s.mimo, a);
      assert.ok(++guard < 5000);
    }
  }
});

test('mimi: nessuna parola si ripete nella partita; a mazzo finito si ricomincia senza errori', () => {
  const m = nuova(4, { giri: 3, tempo: 90 });
  const uscite = [];
  while (!m.status().over){
    const s = m.state();
    if (s.phase === 'pronti'){ fai(m, s.mimo, 'via'); continue; }
    uscite.push(inMano(s));
    fai(m, s.mimo, uscite.length % 40 === 0 ? 'tempo' : uscite.length % 3 ? 'indovinata' : 'passo');
  }
  assert.ok(uscite.length > 400);
  assert.equal(new Set(uscite).size, uscite.length, 'nessuna parola due volte');
  const p = nuova(4, { parole: 'natale' }), quante = paroleDi('natale').length;
  fai(p, 0, 'via');
  for (let i = 0; i <= quante; i++) fai(p, 0, 'passo');
  assert.equal(p.view(0).parola.testo, PAROLE[p.state().mazzo[1]].testo, 'finito il mazzo si ricomincia');
});

test('mimi: partite intere da 3 a 20, a caso, in ogni modo: finiscono, i conti tornano, si rigiocano uguali', () => {
  for (let n = 3; n <= 20; n++) for (const options of [{ giri: 1, furto: true }, { giri: 2, modo: 'soli', parole: 'natale' }]){
    const seed = seedOf(n * 10 + options.giri), m = nuova(n, options, seed), rnd = createRng(seedOf(n + 900));
    const soli = m.state().modo === 'soli';
    let guard = 0, turni = 0, rubate = 0;
    while (!m.status().over){
      const s = m.state(), legal = m.legal(s.mimo).filter((a) => a.type !== 'avanti'), a = legal[rnd.int(legal.length)];
      m.act(s.mimo, a);
      const z = m.state();
      if (z.turno > s.turno) turni++;
      if (a.type === 'rubata') rubate++;
      const punti = z.punti.reduce((x, y) => x + y, 0), fatte = z.fatte.reduce((x, y) => x + y, 0);
      assert.equal(punti, soli ? fatte * 2 : fatte + rubate);
      assert.ok(++guard < 20000, 'la partita non finisce');
    }
    assert.equal(turni, turniTotali(n, options.giri, m.state().modo));
    assert.deepEqual(m.status().result.points, m.state().punti);
    assert.deepEqual(seatsOf(m).flatMap((i) => m.legal(i)), [], 'a partita finita nessuna mossa');
    assert.deepEqual(replay(game, { seats: n, options: m.options, seed, log: m.log() }).state(), m.state());
    // con un altro mazzo le stesse mosse non si rigiocano: il registro porta le parole
    if (m.log().some(([, a]) => a.parola != null)) assert.throws(() => replay(game, { seats: n, options: m.options, seed: seedOf(n + 77), log: m.log() }), RuleError);
  }
});

test('mimi: una partita cominciata prima del 22/12/2026 (senza modo, da, era) si legge e si finisce', () => {
  for (const fase of ['pronti', 'mima']){
    const s = nuova(4, { giri: 1 }).state();
    for (const k of ['modo', 'da', 'correggi']) delete s[k];
    delete s.options.modo; delete s.options.furto;
    s.phase = fase;
    s.ultimo = fase === 'pronti' ? { seat: 3, team: 1, parole: [s.mazzo[9]], passi: 1, saltato: false } : null;
    const v = game.view(s, 0);
    assert.equal(v.modo, 'squadre');
    assert.deepEqual(v.teams, [0, 1, 0, 1]);
    assert.equal(v.ruba, false);
    if (fase === 'pronti') assert.equal(v.ultimo.era, null);
    const finta = { seats: 4, options: s.options, status: () => game.status(s), view: (x) => game.view(s, x), legal: (x) => game.legal(s, x) };
    for (const seat of [null, 0, 1]) assert.doesNotMatch(ui.table(stOf(finta, seat)) + (seat == null ? '' : ui.hand(stOf(finta, seat))), /undefined|NaN|>null/);
    let z = fase === 'pronti' ? game.apply(s, 0, { type: 'via' }) : s, guard = 0;
    assert.ok(game.automatica(z).ms === 60000);
    while (z.phase !== 'over' && guard++ < 50) z = game.apply(z, z.mimo, z.phase === 'pronti' ? { type: 'via' } : { type: 'tempo' });
    assert.equal(z.phase, 'over');
  }
});

// ---------- il tempo lo tiene il tavolo (services/table) ----------
const GIOCHI = { mimi: { name: 'Mimi', rules: game, bot: null } };
const chiave = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
async function tavolo(persone, options = {}){
  const table = createTable('ABCDE', 1000), atts = [], o = { games: GIOCHI, now: 1000 };
  for (let i = 0; i < persone; i++){ const att = { role: 'p' }; assert.ok((await handle(table, att, { t: 'ciao', name: NOMI[i], key: chiave(i) }, o)).ok); atts.push(att); }
  const g = await handle(table, atts[0], { t: 'gioco', game: 'mimi', options }, o);
  assert.ok(g.ok, JSON.stringify(g));
  const tutti = new Set(atts.map((a) => a.id));
  await handle(table, atts[0], { t: 'via' }, { ...o, online: tutti });
  for (const [i, att] of atts.entries()) await handle(table, att, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) }, { ...o, online: tutti });
  assert.equal(table.phase, 'partita');
  presence(table, tutti, 1000);
  // si parla per posto: in quattro il tavolo siede le persone a coppie, quindi il posto 1 non è la seconda arrivata
  const di = (posto) => atts.find((a) => a.id === table.seats[posto]);
  const stato = (i, now, online = tutti) => stateFor(table, i == null ? { role: 'tv' } : di(i), { games: GIOCHI, now, online });
  const gioca = (i, action, now, online = tutti) => handle(table, di(i), { t: 'mossa', action }, { games: GIOCHI, now, online });
  return { table, atts, tutti, stato, gioca };
}

test('mimi, tavolo: il turno finisce a 0:00 da solo, anche se mima il capotavola, e poi non si segna più', async () => {
  const { table, stato, gioca } = await tavolo(4);
  assert.equal(table.match.state.mimo, 0, 'mima il capotavola: era il caso che bloccava la partita');
  assert.equal(stato(0, 1500).table.orologio, undefined, 'prima del «Via» il tempo è fermo');
  assert.ok((await gioca(0, { type: 'via' }, 2000)).ok);
  assert.ok(!stato(0, 2000).legal.some((a) => a.type === 'tempo'), 'nessun telefono ha la mossa del tempo');
  const ind = stato(0, 30000).legal.find((a) => a.type === 'indovinata');
  assert.ok((await gioca(0, ind, 30000)).ok);
  assert.equal(table.auto.at, 62000, 'una parola segnata non sposta la scadenza');
  // una TV collegata a metà turno vede quello che vedono i telefoni
  assert.deepEqual(stato(null, 42000).table.orologio, stato(2, 42000).table.orologio);
  assert.equal(stato(null, 42000).table.orologio.restano, 20000);
  const tardi = stato(0, 61000).legal.find((a) => a.type === 'indovinata');
  assert.equal(tick(table, { games: GIOCHI, now: 61999 }), false);
  assert.equal(tick(table, { games: GIOCHI, now: 62000 }), true);
  assert.equal(table.match.state.phase, 'pronti');
  assert.equal(table.match.state.mimo, 1);
  assert.ok(!(await gioca(0, tardi, 62010)).ok, 'dopo lo zero «Indovinata» è rifiutata');
  assert.deepEqual(table.match.state.punti, [1, 0]);
  assert.ok(stato(null, 62010).view.ultimo.era, 'e la parola rimasta si scopre');
});

test('mimi, tavolo: il furto ha il suo tempo e si chiude da solo; con tutti i telefoni spenti il tavolo aspetta', async () => {
  const { table, stato, gioca } = await tavolo(4, { furto: true });
  await gioca(0, { type: 'via' }, 2000);
  tick(table, { games: GIOCHI, now: 62000 });
  assert.equal(table.match.state.phase, 'furto');
  assert.equal(stato(1, 62000).table.orologio.restano, RUBA_MS);
  tick(table, { games: GIOCHI, now: 62000 + RUBA_MS });
  assert.equal(table.match.state.phase, 'pronti');
  assert.deepEqual(table.match.state.punti, [0, 0]);
  assert.ok((await gioca(1, { type: 'via' }, 90000)).ok);
  presence(table, new Set(), 95000);
  tick(table, { games: GIOCHI, now: 150000 });
  assert.equal(table.match.state.phase, 'mima', 'nessuno è collegato: il turno non si brucia');
});

test('mimi, tavolo: in 3 si gioca ognuno per sé, e nella serata vince chi ha più punti', async () => {
  const { table, stato, gioca } = await tavolo(3, { giri: 1 });
  let now = 2000;
  for (let k = 0; k < 3; k++){
    await gioca(k, { type: 'via' }, now);
    const m = stato(k, now).legal.find((a) => a.type === 'indovinata' && a.da === (k === 2 ? 0 : 2));
    if (k !== 1) assert.ok((await gioca(k, m, now)).ok);
    now += 60000; tick(table, { games: GIOCHI, now });
  }
  assert.equal(table.phase, 'fine');
  assert.deepEqual(table.match.state.punti, [2, 0, 2]);
  assert.equal(table.serata.partite, 1);
  assert.deepEqual(table.vinti, [], 'primi pari: nessuna vittoria nella serata');
  const altra = await tavolo(4, { modo: 'soli', giri: 1 });
  now = 2000;
  for (let k = 0; k < 4; k++){
    await altra.gioca(k, { type: 'via' }, now);
    if (k !== 3) await altra.gioca(k, altra.stato(k, now).legal.find((a) => a.type === 'indovinata' && a.da === 3), now);
    now += 60000; tick(altra.table, { games: GIOCHI, now });
  }
  assert.deepEqual(altra.table.match.state.punti, [1, 1, 1, 3]);
  assert.deepEqual(altra.table.vinti, [altra.table.seats[3]]);
  assert.deepEqual(altra.table.serata.vittorie, { [altra.table.seats[3]]: 1 });
});

// ---------- l'interfaccia ----------
test('mimi: nessun data-act in comune con l’app (il «tempo» fermava il gioco al primo turno)', () => {
  const main = readFileSync(new URL('../../apps/hub/src/main.js', import.meta.url), 'utf8');
  // i `case` di main.js, più i comandi del tavolo che vanno dritti al server
  const app = new Set(['via', 'ancora', 'salotto', ...[...main.matchAll(/case '([^']+)'/g)].map((x) => x[1])]);
  assert.ok(app.has('tempo'));
  const visti = new Set();
  for (const options of [{ giri: 1, furto: true }, { giri: 1, modo: 'soli' }]){
    const m = nuova(5, options), rnd = createRng(seedOf(4));
    while (!m.status().over){
      for (const seat of seatsOf(m)) for (const off of [[], [m.state().mimo]]) for (const [, a] of ui.hand(stOf(m, seat, { off })).matchAll(/data-act="([^":]+)/g)) visti.add(a);
      const l = m.legal(m.state().mimo).filter((a) => a.type !== 'avanti' && (a.type !== 'tempo' || rnd.next() < .3)); if (l.length) m.act(m.state().mimo, l[rnd.int(l.length)]);
    }
  }
  assert.deepEqual([...visti].sort(), ['avanti', 'indovinata', 'mm-annulla', 'mm-da', 'mm-no', 'mm-si', 'mm-via', 'passo']);
  for (const a of visti) assert.ok(!app.has(a), `data-act="${a}" è dell’app`);
  assert.ok(!existsSync(new URL('../../games/mimi/orologio.js', import.meta.url)), 'il tempo è quello del tavolo');
});

test('mimi, telefono del mimo: «Via», poi la parola, «Indovinata» e «Passo»; a tempo finito non manda niente', () => {
  const m = nuova(4);
  let st = stOf(m, 0);
  assert.match(ui.hand(st), /class="momento tocca"/);
  assert.deepEqual(ui.act(st, 'mm-via'), { type: 'via' });
  assert.equal(ui.act(st, 'indovinata'), null, 'solo le mosse valide adesso');
  assert.equal((ui.hand(st).match(/data-act="/g) || []).length, 1, 'il capotavola che mima non ha «Salta il turno»');
  fai(m, 0, 'via');
  st = segnaArrivo(stOf(m, 0, { restano: 30000 }));
  const h = ui.hand(st);
  assert.ok(vede(h).includes(inMano(m.state())));
  assert.deepEqual(ui.act(st, 'indovinata'), mossa(m, 0, 'indovinata'));
  assert.deepEqual(ui.act(st, 'passo'), mossa(m, 0, 'passo'));
  assert.ok(!/mm-fine[^"]*scaduto/.test(h));
  const zero = segnaArrivo(stOf(m, 0, { restano: 0 }), Date.now() - 5);
  assert.match(ui.hand(zero), /mm-fine[^"]*scaduto/, 'i pulsanti si spengono');
  assert.equal(ui.act(zero, 'indovinata'), null);
  assert.equal(ui.act(zero, 'passo'), null);
  assert.equal(ui.hand({ ...stOf(m, null), me: { id: 'x', name: 'X', seat: null } }).includes('Stai guardando la partita'), true);
  // nel giro di prova l'orologio finto del tavolo è già a zero: lì il tempo sta fermo e i pulsanti restano accesi
  const prova = stOf(m, 0, { restano: 0 }); prova.table.code = 'PROVA';
  assert.deepEqual(ui.act(prova, 'indovinata'), mossa(m, 0, 'indovinata'));
  assert.doesNotMatch(ui.hand(prova) + ui.table(prova), /scaduto|data-orologio/);
});

test('mimi, telefono del mimo, ognuno per sé: si tocca chi l’ha detta', () => {
  const m = nuova(8, { modo: 'soli' });
  fai(m, 0, 'via');
  let h = ui.hand(stOf(m, 0));
  assert.equal((h.match(/data-act="mm-da:/g) || []).length, 7, 'tutti tranne chi mima');
  assert.match(h, /aria-label="L’ha detta Bruno"/);
  assert.doesNotMatch(h, /mm-annulla"/);
  assert.deepEqual(ui.act(stOf(m, 0), 'mm-da:5'), mossa(m, 0, 'indovinata', 5));
  assert.equal(ui.act(stOf(m, 0), 'mm-da:0'), null);
  fai(m, 0, 'indovinata', 5);
  h = ui.hand(stOf(m, 0));
  assert.match(h, /aria-label="Annulla il punto di Franco"/);
  assert.deepEqual(ui.act(stOf(m, 0), 'mm-annulla'), mossa(m, 0, 'annulla'));
});

test('mimi, telefoni degli altri: un cartello grande che dice che cosa fare, senza pulsanti', () => {
  const m = nuova(4, { furto: true });
  assert.match(vede(ui.hand(stOf(m, 1))), /Anna mima Indovinano i Gialli/);
  assert.match(vede(ui.hand(stOf(m, 2))), /Anna mima Indovinate voi/);
  fai(m, 0, 'via');
  assert.match(vede(ui.hand(stOf(m, 2))), /^Indovina!/);
  assert.match(vede(ui.hand(stOf(m, 1))), /^Guarda bene Alla fine potete rubare la parola/);
  fai(m, 0, 'tempo');
  assert.match(vede(ui.hand(stOf(m, 1))), /^Ruba la parola!/);
  assert.match(vede(ui.hand(stOf(m, 2))), /^Silenzio! Rispondono gli Azzurri/);
  assert.match(vede(ui.hand(stOf(m, 0))), /L’hanno detta\?.*No.*Sì/);
  assert.equal(ui.act(stOf(m, 0), 'mm-si').type, 'rubata');
  assert.equal(ui.act(stOf(m, 0), 'mm-no').type, 'salva');
  for (const seat of [1, 2, 3]) assert.doesNotMatch(ui.hand(stOf(m, seat)), /data-act=/);
  // senza il furto non lo si promette
  const no = nuova(4); fai(no, 0, 'via');
  assert.match(vede(ui.hand(stOf(no, 1))), /Guarda bene Indovinano i Gialli/);
});

test('mimi: il capotavola salta o chiude il turno solo se il telefono del mimo è sparito', () => {
  const m = nuova(4);
  fai(m, 0, 'avanti');   // ora mima il posto 1, il capotavola è il posto 0
  assert.doesNotMatch(ui.hand(stOf(m, 0)), /data-act="avanti"/);
  assert.match(ui.hand(stOf(m, 0, { off: [1] })), /data-act="avanti">Salta il turno</);
  fai(m, 1, 'via');
  assert.doesNotMatch(ui.hand(stOf(m, 0)), /data-act="avanti"/);
  assert.match(ui.hand(stOf(m, 0, { off: [1] })), /data-act="avanti">Chiudi il turno</);
  const st2 = stOf(m, 2, { off: [1] }); st2.legal = [];
  assert.doesNotMatch(ui.hand(st2), /data-act="avanti"/, 'il tavolo dà la mossa solo al capotavola');
});

test('mimi, TV: mentre si mima il centro mostra solo il tempo (e, per un attimo, la parola indovinata)', () => {
  for (const options of [{}, { modo: 'soli' }]){
    const m = nuova(6, options);
    fai(m, 0, 'via');
    let c = centroTV(m, { restano: 42000 });
    assert.match(vede(c), /^0:4[12]$/);
    assert.match(c, /role="timer"/);
    assert.match(c, /data-evita/);
    const p = inMano(m.state());
    fai(m, 0, 'indovinata', options.modo ? 2 : undefined);
    c = centroTV(m, { restano: 42000 });
    assert.match(c, /class="anima-una mm-scoppio"/);
    assert.ok(vede(c).includes(p));
    assert.doesNotMatch(vede(ui.table(stOf(m, null))), /passo|passi|parole/, 'niente conti da leggere');
    assert.match(ui.table(stOf(m, null)), /mm-aperto/, 'il sipario è aperto');
    assert.doesNotMatch(vede(ui.table(stOf(m, null)) + ui.moment(stOf(m, null))), new RegExp(nomeCategoria(PAROLE[m.state().mazzo[1]].categoria)), 'la categoria la vede solo chi mima');
  }
  const m = nuova(6, { modo: 'soli' });
  fai(m, 0, 'via'); fai(m, 0, 'indovinata', 4);
  assert.equal((ui.table(stOf(m, null)).match(/mm-avanti/g) || []).length, 1, 'salta la pedina di chi l’ha detta');
});

test('mimi, TV: prima del «Via» il sipario è chiuso, si scopre la parola e si legge chi mima', () => {
  const m = nuova(4);
  let h = ui.table(stOf(m, null));
  assert.doesNotMatch(h, /mm-aperto|mm-svelata/);
  assert.match(vede(h), /Anna mima/);
  assert.match(vede(ui.moment(stOf(m, null))), /Anna dà il via dal telefono/);
  fai(m, 0, 'via');
  assert.match(vede(ui.moment(stOf(m, null))), /Indovinano i Gialli a voce/);
  for (let i = 0; i < 11; i++) fai(m, 0, 'indovinata');
  fai(m, 0, 'passo');
  const era = inMano(m.state());
  fai(m, 0, 'tempo');
  h = ui.table(stOf(m, null));
  assert.ok(vede(h).includes(`Tempo! Che cos’era? ${era}`));
  assert.ok(vede(h).includes('Anna: 11 parole · 1 passo'));
  assert.equal((h.match(/class="mm-pillola"/g) || []).length, ULTIME);
  assert.ok(vede(h).includes(`e altre ${11 - ULTIME}`));
  assert.match(vede(h), /Bruno mima/);
  for (const seat of [0, 1, 2]) assert.ok(vede(ui.hand(stOf(m, seat))).includes(era), 'anche sui telefoni');
  assert.equal(contoText(1, 0), '1 parola');
  assert.equal(paroleText(0), '0 parole');
  assert.deepEqual(SQUADRE, ['Gialli', 'Azzurri']);
  assert.equal(conArticolo(1), 'gli Azzurri');
});

test('mimi: anche l’ultima parola della partita si scopre, prima del risultato', () => {
  const m = nuova(3, { giri: 1 });
  while (m.state().turno < 2){ fai(m, m.state().mimo, 'via'); fai(m, m.state().mimo, 'tempo'); }
  fai(m, 2, 'via');
  const prev = stOf(m, null), era = inMano(m.state());
  fai(m, 2, 'tempo');
  const next = stOf(m, null), f = ui.frames(prev, next);
  assert.equal(f.length, 2);
  assert.equal(f[0].ms, SVELA_MS);
  assert.equal(f[0].state.table.phase, 'partita');
  assert.ok(vede(ui.table(f[0].state)).includes(era));
  assert.equal(f[1].state, next);
  assert.deepEqual(ui.frames(next, next), [{ state: next, ms: 0 }]);
  assert.deepEqual(ui.frames(null, next), [{ state: next, ms: 0 }], 'chi si collega a partita finita vede il risultato');
});

test('mimi, fine: a squadre e ognuno per sé', () => {
  const m = nuova(4, { giri: 1 });
  for (const [seat, n] of [[0, 2], [1, 1], [2, 0], [3, 0]]){ fai(m, seat, 'via'); for (let i = 0; i < n; i++) fai(m, seat, 'indovinata'); fai(m, seat, 'tempo'); }
  assert.match(ui.result(stOf(m, null)), /<h2 class="fine-titolo">Vincono i Gialli<\/h2>/);
  assert.match(ui.result(stOf(m, null)), /aria-label="Gialli \(Anna, Carla\): 2 punti"/);
  assert.match(ui.result(stOf(m, 2)), /Avete vinto/);
  const pari = nuova(4, { giri: 1 });
  for (const seat of [0, 1, 2, 3]){ fai(pari, seat, 'via'); fai(pari, seat, 'indovinata'); fai(pari, seat, 'tempo'); }
  assert.match(ui.result(stOf(pari, 0)), /Parità: 2 a 2/);
  assert.doesNotMatch(ui.result(stOf(pari, 0)), /class="vince/);
  const s = nuova(4, { giri: 1, modo: 'soli' });
  for (const seat of [0, 1, 2, 3]){ fai(s, seat, 'via'); if (seat < 2) fai(s, seat, 'indovinata', 3); fai(s, seat, 'tempo'); }
  assert.match(ui.result(stOf(s, 3)), /Hai vinto/);
  assert.match(ui.result(stOf(s, 0)), /Vince Dario/);
  assert.match(ui.result(stOf(s, 0)), /aria-label="Dario: 2 punti"/);
  const p = nuova(3, { giri: 1 });
  for (const seat of [0, 1, 2]){ fai(p, seat, 'via'); fai(p, seat, 'tempo'); }
  assert.match(ui.result(stOf(p, 0)), /Parità in testa con 0 punti/);
});

test('mimi: il battito del tavolo accende il segno che spegne i pulsanti', () => {
  const classi = new Set();
  const el = { dataset: { orologio: '10000', poco: '5' }, querySelector: () => null, animate(){}, classList: { toggle: (c, on) => (on ? classi.add(c) : classi.delete(c)) } };
  const doc = { querySelectorAll: () => [el] };
  battito(doc, 4000); assert.ok(!classi.has('poco'));
  battito(doc, 5500); assert.ok(classi.has('poco') && !classi.has('scaduto'));
  battito(doc, 10000); assert.ok(classi.has('scaduto'));
});

test('mimi: CSS per le TV vecchie, movimento dai token e testi senza parole di denaro', () => {
  const css = readFileSync(new URL('../../games/mimi/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /:has\(|color-mix|:is\(|infinite|@container|inset:|aspect-ratio|&\s*[.:{]/);
  assert.doesNotMatch(css, /(animation|transition)[^;]*\d(ms|s)\b/, 'le durate sono token');
  assert.match(css, /\.mm-fine\.scaduto \+ \.mm-pulsanti \{ pointer-events: none/);
  assert.match(css, /\.mm-scoppio\.vista \{ visibility: hidden/);
  for (const sel of css.match(/(^|\})\s*[^{}@%]+\{/g) || []) assert.match(sel, /\.mm[-\s.,{]|\.gioco-mimi\b/, `solo classi .mm- (o il telefono dei Mimi): ${sel}`);
  for (const f of ['rules.js', 'ui.js', 'parole.js']) assert.doesNotMatch(readFileSync(new URL(`../../games/mimi/${f}`, import.meta.url), 'utf8'), /soldi|scommess|vincit/i, f);
});
