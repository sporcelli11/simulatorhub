import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game, { teamOf, membri, mimoDi, turniTotali, paroleDi, TEMPI, GIRI } from '../../games/mimi/rules.js';
import { CATEGORIE, PAROLE, PER_PICCOLI, nomeCategoria } from '../../games/mimi/parole.js';
import ui, { SQUADRE, paroleText } from '../../games/mimi/ui.js';
import { secondi, mmss, battito, tempoDi, ATTESA_MS, POCO, IMPULSO } from '../../games/mimi/orologio.js';
import { createMatch, replay, RuleError, validateGame, seatsAllowed } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const seatsOf = (m) => Array.from({ length: m.seats }, (_, i) => i);
const mossa = (m, seat, type) => m.legal(seat).find((a) => a.type === type);
const fai = (m, seat, type) => m.act(seat, mossa(m, seat, type));
/** La parola che il mimo ha in mano adesso (dallo stato segreto). */
const inMano = (s) => PAROLE[s.mazzo[s.pos % s.mazzo.length]].testo;
/** Il testo che si vede: senza tag e senza il testo solo per la voce. */
const vede = (h) => String(h).replace(/<span class="solo-voce">[\s\S]*?<\/span>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
/** Uno stato come lo manda il tavolo a un posto (null = la TV). */
function stOf(m, seat, { nomi = [], off = [], capo = 0 } = {}){
  const members = seatsOf(m).map((i) => ({ id: `g${i + 1}`, name: nomi[i] || `Gio${i + 1}`, bot: null, colore: (i % 8) + 1, capo: i === capo, on: !off.includes(i), seat: i }));
  return { table: { code: 'ABCDE', game: 'mimi', phase: m.status().over ? 'fine' : 'partita', played: 0, options: m.options, members, tv: 1 },
    me: seat == null ? null : { id: `g${seat + 1}`, name: members[seat].name, capo: seat === capo, seat },
    view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() };
}

test('mimi: contratto del gioco, da 4 a 20 giocatori, niente computer', async () => {
  validateGame(game);
  assert.equal(game.id, 'mimi');
  assert.equal(game.name, 'Mimi');
  assert.ok(!seatsAllowed(game, 3) && seatsAllowed(game, 4) && seatsAllowed(game, 5) && seatsAllowed(game, 20) && !seatsAllowed(game, 21));
  assert.throws(() => createMatch(game, { seats: 3, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 4, seed: SEED, options: { tempo: 30 } }), RuleError);
  assert.throws(() => createMatch(game, { seats: 4, seed: SEED, options: { giri: 4 } }), RuleError);
  assert.deepEqual(TEMPI, [45, 60, 90]);
  assert.deepEqual(GIRI, [1, 2, 3]);
  assert.equal(game.pausa, undefined);
  const { GAMES } = await import('../../games/index.js');
  assert.equal(GAMES.mimi.bot, null);
  const { gameInfo } = await import('../../games/catalog.js');
  assert.equal(gameInfo('mimi').computer, false);
  assert.equal(gameInfo('mimi').categoria, 'natale');
});

test('mimi: almeno 200 parole nostre, tutte diverse, senza marchi né parole di denaro', () => {
  assert.ok(PAROLE.length >= 200, `parole: ${PAROLE.length}`);
  assert.equal(PAROLE.length, 300);
  assert.equal(CATEGORIE.length, 6);
  for (const c of CATEGORIE){
    assert.equal(c.parole.length, 50, c.id);
    assert.ok(c.nome && nomeCategoria(c.id) === c.nome);
  }
  const testi = PAROLE.map((p) => p.testo.toLowerCase());
  assert.equal(new Set(testi).size, testi.length, `parole doppie: ${testi.filter((t, i) => testi.indexOf(t) !== i).join(', ')}`);
  for (const p of PAROLE){
    assert.match(p.testo, /^[A-Za-zàèéìòù’ ]{2,24}$/, `«${p.testo}»: solo lettere, corta`);
    assert.ok(p.testo.split(' ').length <= 4, `«${p.testo}»: al più quattro parole`);
    assert.ok(!/'/.test(p.testo), 'apostrofo tipografico');
  }
  // marchi incontrati nelle ricerche (proprieta-intellettuale.md) e parole di denaro (CLAUDE.md)
  const vietate = /\b(taboo|tab[uù]|pictionary|monopoli|monopoly|risiko|scarabeo|cluedo|twister|jenga|uno|lego|barbie|ping.?pong|hula.?hoop|frisbee|scotch|jeep|walkman|soldi|scommess\w*|vincit\w*|denaro|casin[oò]|slot|poker)\b/i;
  for (const t of testi) assert.doesNotMatch(t, vietate, t);
  assert.ok(PER_PICCOLI.every((id) => CATEGORIE.some((c) => c.id === id)));
  assert.equal(paroleDi('tutte').length, 300);
  assert.equal(paroleDi('piccoli').length, 150);
  assert.ok(paroleDi('piccoli').every((i) => PER_PICCOLI.includes(PAROLE[i].categoria)));
});

test('mimi: il mazzo delle parole viene dal seme, è una mescolata intera, ed è lo stesso con lo stesso seme', () => {
  const a = createMatch(game, { seats: 6, seed: SEED }).state();
  const b = createMatch(game, { seats: 6, seed: SEED }).state();
  const c = createMatch(game, { seats: 6, seed: seedOf(3) }).state();
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.mazzo, c.mazzo);
  assert.deepEqual(a.mazzo.slice().sort((x, y) => x - y), paroleDi('tutte'));
  assert.notDeepEqual(a.mazzo, paroleDi('tutte'), 'mescolato');
  const p = createMatch(game, { seats: 6, seed: SEED, options: { parole: 'piccoli' } }).state();
  assert.deepEqual(p.mazzo.slice().sort((x, y) => x - y), paroleDi('piccoli'));
  assert.equal(JSON.stringify(a), JSON.stringify(JSON.parse(JSON.stringify(a))), 'lo stato è solo JSON');
});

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

test('mimi: via, indovinata, passo, tempo', () => {
  const m = createMatch(game, { seats: 4, seed: SEED, options: { giri: 1 } });
  assert.deepEqual(m.status(), { over: false, turn: 0 });
  assert.deepEqual(m.legal(0), [{ type: 'via' }, { type: 'avanti' }]);
  assert.deepEqual(m.legal(1), [{ type: 'avanti' }], 'gli altri hanno solo la mossa di servizio (il tavolo la dà al capotavola)');
  assert.equal(m.view(0).parola, undefined, 'prima del «Via» la parola non c’è per nessuno');
  assert.throws(() => m.act(1, { type: 'via' }), RuleError);
  assert.throws(() => m.act(0, { type: 'tempo' }), RuleError);
  fai(m, 0, 'via');
  assert.throws(() => m.act(0, { type: 'via' }), RuleError);
  const prima = inMano(m.state());
  assert.equal(m.view(0).parola.testo, prima);
  assert.ok(CATEGORIE.some((c) => c.nome === m.view(0).parola.categoria));
  assert.deepEqual(m.legal(0).map((a) => a.type), ['tempo', 'indovinata', 'passo', 'avanti']);
  // un secondo tocco arrivato in ritardo (la parola è già cambiata) non vale
  const vecchia = mossa(m, 0, 'indovinata');
  fai(m, 0, 'indovinata');
  assert.throws(() => m.act(0, vecchia), RuleError);
  assert.deepEqual(m.state().punti, [1, 0]);
  assert.deepEqual(m.view(null).indovinate, [prima]);
  const seconda = inMano(m.state());
  assert.notEqual(seconda, prima);
  fai(m, 0, 'passo');
  assert.deepEqual(m.state().punti, [1, 0], 'il passo non dà punti');
  assert.equal(m.view(null).passi, 1);
  const terza = inMano(m.state());
  assert.throws(() => m.act(2, { type: 'tempo' }), RuleError, 'il tempo lo chiude chi mima');
  assert.throws(() => m.act(1, mossa(m, 0, 'indovinata')), RuleError, 'gli avversari non segnano');
  fai(m, 0, 'tempo');
  const s = m.state();
  assert.equal(s.phase, 'pronti');
  assert.equal(s.mimo, 1);
  assert.deepEqual(m.view(null).ultimo, { seat: 0, team: 0, parole: [prima], passi: 1, saltato: false });
  assert.deepEqual(m.view(null).indovinate, []);
  fai(m, 1, 'via');
  assert.ok(![prima, seconda, terza].includes(inMano(m.state())), 'la parola rimasta in mano allo scadere non torna');
  fai(m, 1, 'indovinata'); fai(m, 1, 'indovinata'); fai(m, 1, 'tempo');
  assert.deepEqual(m.state().punti, [1, 2]);
  assert.deepEqual(m.state().fatte, [1, 2, 0, 0]);
});

test('mimi: «avanti» chiude il turno al posto del mimo, o lo salta prima del via', () => {
  const m = createMatch(game, { seats: 5, seed: SEED, options: { giri: 1 } });
  fai(m, 3, 'avanti');
  assert.equal(m.state().mimo, 1);
  assert.equal(m.state().turno, 1);
  assert.equal(m.view(null).ultimo.saltato, true);
  assert.equal(m.state().pos, 0, 'un turno saltato non consuma parole');
  fai(m, 1, 'via'); fai(m, 1, 'indovinata');
  fai(m, 0, 'avanti');
  assert.deepEqual(m.state().punti, [0, 1], 'le parole già indovinate restano');
  assert.equal(m.view(null).ultimo.saltato, false);
  assert.equal(m.state().mimo, 2);
});

test('mimi: la parola da mimare sta solo nella vista di chi mima; la TV e gli altri non la vedono mai', () => {
  for (const n of [4, 7, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n), options: { giri: 1 } });
    const rnd = createRng(seedOf(n + 50));
    const passate = new Set();
    let guard = 0;
    while (!m.status().over){
      const s = m.state();
      const segreta = s.phase === 'mima' ? inMano(s) : null;
      const future = s.mazzo.slice(s.pos + (s.phase === 'mima' ? 1 : 0)).map((i) => PAROLE[i].testo);
      for (const seat of [null, ...seatsOf(m)]){
        const v = m.view(seat);
        const json = JSON.stringify(v);
        assert.ok(!('mazzo' in v) && !('pos' in v), 'il mazzo non è nella vista');
        if (seat === s.mimo && s.phase === 'mima'){
          assert.equal(v.parola.testo, segreta);
          assert.ok(!future.some((t) => json.includes(`"${t}"`)), 'nemmeno il mimo vede le parole dopo');
        } else {
          assert.equal(v.parola, undefined);
          if (segreta) assert.ok(!json.includes(`"${segreta}"`), `la vista di ${seat ?? 'TV'} contiene la parola segreta «${segreta}»`);
          for (const t of future) assert.ok(!json.includes(`"${t}"`), `la vista di ${seat ?? 'TV'} contiene una parola non uscita`);
          if (seat != null) assert.ok(!JSON.stringify(m.legal(seat)).includes('parola'), 'le mosse degli altri non portano la parola');
          // prova forte: cambiando solo ciò che è segreto (parola in mano e mazzo dopo) la vista non cambia di una virgola
          const altro = structuredClone(s);
          altro.mazzo = [...s.mazzo.slice(0, s.pos % s.mazzo.length), ...s.mazzo.slice(s.pos % s.mazzo.length).reverse()];
          assert.deepEqual(game.view(altro, seat), v);
        }
        for (const t of passate) assert.ok(!json.includes(`"${t}"`), 'una parola passata non si vede più da nessuna parte');
      }
      // l'interfaccia: la parola non è nell'HTML della TV né in quello degli altri telefoni
      if (segreta){
        const cerca = new RegExp(`(^|[^a-zàèéìòù])${segreta}([^a-zàèéìòù]|$)`, 'i');
        assert.doesNotMatch(vede(ui.table(stOf(m, null))), cerca, 'TV');
        const altroPosto = (s.mimo + 1) % n;
        const st = stOf(m, altroPosto);
        assert.doesNotMatch(vede(ui.table(st) + ui.hand(st)), cerca, 'telefono di un altro');
        assert.match(vede(ui.hand(stOf(m, s.mimo))), cerca, 'telefono del mimo');
      }
      const tipi = m.legal(s.mimo).map((a) => a.type).filter((t) => t !== 'avanti');
      const x = rnd.next();
      const tipo = tipi.includes('via') ? 'via' : x < 0.5 ? 'indovinata' : x < 0.8 ? 'passo' : 'tempo';
      if (tipo === 'passo' || tipo === 'tempo') passate.add(segreta);
      fai(m, s.mimo, tipo);
      assert.ok(++guard < 3000);
    }
    assert.equal(m.view(null).parola, undefined);
  }
});

test('mimi: nessuna parola si ripete nella partita; a mazzo finito si ricomincia senza errori', () => {
  const m = createMatch(game, { seats: 4, seed: SEED, options: { giri: 3, tempo: 90 } });
  const uscite = [];
  while (!m.status().over){
    const s = m.state();
    if (s.phase === 'pronti'){ fai(m, s.mimo, 'via'); continue; }
    uscite.push(inMano(s));
    fai(m, s.mimo, uscite.length % 20 === 0 ? 'tempo' : uscite.length % 3 ? 'indovinata' : 'passo');
  }
  assert.ok(uscite.length > 200);
  assert.equal(new Set(uscite).size, uscite.length, 'nessuna parola due volte');
  const p = createMatch(game, { seats: 4, seed: SEED, options: { parole: 'piccoli' } });
  fai(p, 0, 'via');
  for (let i = 0; i < 151; i++) fai(p, 0, 'passo');
  assert.equal(p.view(0).parola.testo, PAROLE[p.state().mazzo[1]].testo, 'dopo 150 parole il mazzo ricomincia');
});

test('mimi: partite intere da 4 a 20, a caso: finiscono, i conti tornano, si rigiocano uguali dal seme', () => {
  for (let n = 4; n <= 20; n++){
    for (const giri of [1, 3]){
      const seed = seedOf(n * 10 + giri);
      const m = createMatch(game, { seats: n, seed, options: { giri } });
      const rnd = createRng(seedOf(n + giri + 900));
      let guard = 0, turni = 0;
      while (!m.status().over){
        const s = m.state();
        assert.equal(m.status().turn, s.mimo);
        const legal = m.legal(s.mimo).filter((a) => a.type !== 'avanti');
        const a = legal[rnd.int(legal.length)];
        if (a.type === 'tempo') turni++;
        m.act(s.mimo, a);
        const z = m.state();
        assert.equal(z.punti[0] + z.punti[1], z.fatte.reduce((x, y) => x + y, 0));
        assert.ok(++guard < 20000, 'la partita non finisce');
      }
      const r = m.status().result;
      assert.equal(turni, turniTotali(n, giri));
      assert.deepEqual(r.points, m.state().punti);
      assert.equal(r.draw, r.points[0] === r.points[1]);
      assert.deepEqual(r.winners, r.draw ? [] : [r.points[0] > r.points[1] ? 0 : 1]);
      assert.deepEqual(seatsOf(m).flatMap((i) => m.legal(i)), [], 'a partita finita nessuna mossa');
      assert.throws(() => m.act(0, { type: 'via' }), RuleError);
      const again = replay(game, { seats: n, options: m.options, seed, log: m.log() });
      assert.deepEqual(again.state(), m.state());
      // con un altro mazzo le stesse mosse non si rigiocano: il registro porta le parole
      if (m.log().some(([, a]) => a.parola != null)) assert.throws(() => replay(game, { seats: n, options: m.options, seed: seedOf(n + 77), log: m.log() }), RuleError);
    }
  }
});

test('mimi: vince la squadra con più parole; si può finire pari', () => {
  const fine = (punti) => game.status({ phase: 'over', punti, fatte: [0, 0, 0, 0] }).result;
  assert.deepEqual(fine([5, 3]), { points: [5, 3], winners: [0], draw: false, fatte: [0, 0, 0, 0] });
  assert.deepEqual(fine([2, 9]).winners, [1]);
  assert.deepEqual(fine([4, 4]), { points: [4, 4], winners: [], draw: true, fatte: [0, 0, 0, 0] });
});

test('mimi, interfaccia: il mimo ha «Via», poi la parola, «Indovinata», «Passo» e il pulsante nascosto del tempo', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  let st = stOf(m, 0, { nomi: ['Anna', 'Bruno', 'Carla', 'Dario'] });
  assert.match(ui.hand(st), /class="momento tocca"/);
  assert.match(ui.hand(st), /data-act="mm-via"/);
  assert.ok(!/data-act="via"/.test(ui.hand(st)), 'data-act="via" è il «Via!» del tavolo (main.js): qui non si usa');
  assert.deepEqual(ui.act(st, 'mm-via'), { type: 'via' });
  assert.equal(ui.act(st, 'indovinata'), null, 'solo le mosse valide adesso');
  assert.equal((ui.hand(st).match(/data-act="/g) || []).length, 1, 'il capotavola che mima non ha «Salta il turno»');
  const altri = stOf(m, 1, { nomi: ['Anna', 'Bruno', 'Carla', 'Dario'] });
  assert.match(vede(ui.hand(altri)), /Mima Anna/);
  assert.match(vede(ui.hand(altri)), /Indovinano loro/);
  assert.match(vede(ui.hand(stOf(m, 2, { nomi: ['Anna', 'Bruno', 'Carla', 'Dario'] }))), /Indovini tu/);
  assert.ok(!/data-act=/.test(ui.hand(altri)), 'chi guarda non ha pulsanti');
  fai(m, 0, 'via');
  st = stOf(m, 0, { nomi: ['Anna', 'Bruno', 'Carla', 'Dario'] });
  const h = ui.hand(st);
  assert.match(h, new RegExp(`<p class="mm-parola[^"]*" aria-live="polite">${inMano(m.state())}</p>`));
  assert.match(h, /data-act="indovinata"/);
  assert.match(h, /data-act="passo"/);
  assert.match(h, /<button type="button" data-act="tempo" hidden/);
  assert.deepEqual(ui.act(st, 'indovinata'), mossa(m, 0, 'indovinata'));
  assert.deepEqual(ui.act(st, 'tempo'), { type: 'tempo' });
  assert.ok(!/data-act="avanti"/.test(h));
  assert.ok(vede(h).trim().split(/\s+/).length <= 8, `poche parole sul telefono del mimo: «${vede(h).trim()}»`);
  // la TV: squadre, punti, chi mima, tempo; le parole solo dopo che sono state indovinate
  const prima = inMano(m.state());
  fai(m, 0, 'indovinata');
  const tv = ui.table(stOf(m, null, { nomi: ['Anna', 'Bruno', 'Carla', 'Dario'] }));
  assert.match(tv, new RegExp(`<span class="mm-pillola" role="listitem">${prima}</span>`));
  assert.match(vede(tv), /Gialli/); assert.match(vede(tv), /Azzurri/); assert.match(vede(tv), /Mima Anna/);
  assert.match(tv, /role="timer"/);
  assert.match(vede(tv), /1:00/, 'fuori dal browser il tempo è quello intero');
  assert.deepEqual(SQUADRE, ['Gialli', 'Azzurri']);
  assert.equal(paroleText(1), '1 parola'); assert.equal(paroleText(0), '0 parole');
  assert.match(ui.conti(st), /turno/);
  assert.equal(ui.avanza(st).length, 1);
  assert.equal(vede(ui.hand({ ...stOf(m, null), me: { id: 'x', name: 'X', seat: null } })).trim(), 'Guardi la partita');
});

test('mimi, interfaccia: il capotavola chiude il turno solo se il telefono del mimo è sparito (o il tempo è scaduto da un po’)', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  fai(m, 0, 'avanti');   // ora mima il posto 1, il capotavola è il posto 0
  assert.ok(!/data-act="avanti"/.test(ui.hand(stOf(m, 0))), 'prima del via, con il mimo collegato: niente');
  assert.match(ui.hand(stOf(m, 0, { off: [1] })), /data-act="avanti">Salta il turno</);
  fai(m, 1, 'via');
  assert.match(ui.hand(stOf(m, 0)), /data-act="avanti" data-mm-dopo hidden>Chiudi il turno</, 'c’è, nascosto finché serve');
  assert.match(ui.hand(stOf(m, 0, { off: [1] })), /data-act="avanti" data-mm-dopo>Chiudi il turno</);
  // chi non ha la mossa (il tavolo la dà solo al capotavola) non ha il pulsante
  const st2 = stOf(m, 2, { off: [1] });
  st2.legal = [];
  assert.ok(!/data-act="avanti"/.test(ui.hand(st2)));
  assert.deepEqual(ui.act(stOf(m, 0), 'avanti'), { type: 'avanti' });
});

test('mimi, interfaccia: la fine dice chi vince, con le due squadre e i mimi', () => {
  const m = createMatch(game, { seats: 4, seed: SEED, options: { giri: 1 } });
  for (const [seat, n] of [[0, 2], [1, 1], [2, 0], [3, 0]]){ fai(m, seat, 'via'); for (let i = 0; i < n; i++) fai(m, seat, 'indovinata'); fai(m, seat, 'tempo'); }
  assert.ok(m.status().over);
  const nomi = ['Anna', 'Bruno', 'Carla', 'Dario'];
  const tv = ui.result(stOf(m, null, { nomi }));
  assert.match(tv, /<h2 class="fine-titolo">Vincono i Gialli<\/h2>/);
  assert.match(tv, /<li class="vince" aria-label="Gialli \(Anna, Carla\): 2 parole">/);
  assert.match(ui.result(stOf(m, 2, { nomi })), /<h2 class="fine-titolo">Avete vinto<\/h2>/);
  assert.match(ui.result(stOf(m, 2, { nomi })), /<li class="vince mio"/);
  assert.match(ui.result(stOf(m, 1, { nomi })), /Vincono i Gialli/);
  assert.equal((ui.result(stOf(m, 1, { nomi })).match(/\bmio\b/g) || []).length, 1);
  const pari = createMatch(game, { seats: 4, seed: SEED, options: { giri: 1 } });
  for (const seat of [0, 1, 2, 3]){ fai(pari, seat, 'via'); fai(pari, seat, 'indovinata'); fai(pari, seat, 'tempo'); }
  assert.match(ui.result(stOf(pari, 0, { nomi })), /<h2 class="fine-titolo">Pari: 2 a 2<\/h2>/);
  assert.ok(!/class="vince/.test(ui.result(stOf(pari, 0, { nomi }))));
});

test('mimi, orologio: secondi per eccesso, «1:05», e allo scadere il telefono del mimo tocca «tempo» una volta', () => {
  assert.equal(secondi(60000, 0), 60); assert.equal(secondi(60000, 1), 60); assert.equal(secondi(60000, 59001), 1);
  assert.equal(secondi(60000, 60000), 0); assert.equal(secondi(60000, 99999), 0);
  assert.equal(mmss(65), '1:05'); assert.equal(mmss(45), '0:45'); assert.equal(mmss(0), '0:00'); assert.equal(mmss(90), '1:30');
  assert.ok(POCO === 10 && ATTESA_MS >= 2000);
  // fuori dal browser non c'è orologio: il tempo intero, mai scaduto (le prove restano deterministiche)
  const m = createMatch(game, { seats: 4, seed: SEED, options: { tempo: 45 } });
  fai(m, 0, 'via');
  assert.deepEqual(tempoDi(stOf(m, 0)), { fine: null, resta: 45, scaduto: false, tardi: false });
  // un documento finto: l'orologio riscrive il numero, accende il rosso sotto i 10 secondi e allo scadere tocca il pulsante
  const classi = new Set();
  const numero = { textContent: '' };
  let tocchi = 0;
  const dopo = { hidden: true };
  const el = { dataset: { mmFine: '100000' }, querySelector: () => numero, classList: { toggle: (c, on) => (on ? classi.add(c) : classi.delete(c)) } };
  const doc = { querySelectorAll: (q) => (q === '[data-mm-fine]' ? [el] : q.includes('data-mm-dopo') && dopo.hidden ? [dopo] : []), querySelector: (q) => (q === '[data-act="tempo"]' ? { click: () => { tocchi++; } } : null) };
  battito(doc, 40000);
  assert.equal(numero.textContent, '1:00'); assert.deepEqual([...classi], []); assert.equal(tocchi, 0);
  battito(doc, 91000);
  assert.equal(numero.textContent, '0:09'); assert.ok(classi.has('mm-poco') && !classi.has('mm-scaduto'));
  battito(doc, 100000);
  assert.equal(numero.textContent, '0:00'); assert.ok(classi.has('mm-scaduto')); assert.equal(tocchi, 1);
  battito(doc, 100250); battito(doc, 101000);
  assert.equal(tocchi, 1, 'una volta sola');
  assert.equal(dopo.hidden, true);
  battito(doc, 100000 + ATTESA_MS);
  assert.equal(tocchi, 2, 'se il tavolo non ha risposto, riprova');
  assert.equal(dopo.hidden, false, 'e il capotavola vede «Chiudi il turno»');
});

// La regia della TV (13-movimento-e-feedback §5): la frase in basso, il prossimo mimo in grande, i passi, le ultime 6
// parole, l'impulso degli ultimi 10 secondi.
const NOMI4 = ['Anna', 'Bruno', 'Carla', 'Dario'];
const senzaPedine = (h) => vede(String(h).replace(/<span class="pedina[^>]*>[^<]*<\/span>/g, '')).trim();

test('mimi, TV: la frase in basso dice chi dà il via e poi chi indovina', () => {
  const m = createMatch(game, { seats: 4, seed: SEED, options: { giri: 1 } });
  const tv = () => stOf(m, null, { nomi: NOMI4 });
  let mom = ui.moment(tv());
  assert.match(mom, /^<span class="chi-fa"><span class="pedina avatar g1 turno" aria-hidden="true">A<\/span><span class="chi-fa-testo">Tocca ad Anna<\/span><\/span> <small>dà il via dal telefono<\/small>$/);
  fai(m, 0, 'via');
  mom = ui.moment(tv());
  assert.equal(senzaPedine(mom), 'Indovinano i Gialli a voce');
  assert.match(mom, /<small>a voce<\/small>$/);
  assert.match(mom, /<span class="squadra" aria-hidden="true"><\/span>/, 'il segno della squadra, solo per l’occhio');
  fai(m, 0, 'tempo');
  assert.match(senzaPedine(ui.moment(tv())), /^Tocca a Bruno dà il via dal telefono$/);
  fai(m, 1, 'via');
  assert.equal(senzaPedine(ui.moment(tv())), 'Indovinano gli Azzurri a voce');
  for (const s of [1, 2, 3]){ if (s > 1) fai(m, s, 'via'); fai(m, s, 'tempo'); }
  assert.ok(m.status().over);
  assert.equal(ui.moment(stOf(m, null, { nomi: NOMI4 })), '');
});

test('mimi, TV: prima del «Via» il prossimo mimo in grande; il riepilogo del turno prima con parole e passi', () => {
  const m = createMatch(game, { seats: 4, seed: SEED, options: { giri: 1 } });
  let tv = ui.table(stOf(m, null, { nomi: NOMI4 }));
  assert.match(tv, /<p class="mm-chi-mima mm-grande"><span class="pedina avatar g1 turno"[^>]*>A<\/span><span class="mm-grande-testo"><span class="mm-grande-nome">Mima Anna<\/span><span class="mm-per"><span class="squadra" role="img" aria-label="Squadra gialla"><\/span><span>per i Gialli<\/span><\/span><\/span><\/p>/);
  assert.ok(!/mm-ultimo/.test(tv), 'al primo turno nessun riepilogo');
  fai(m, 0, 'via');
  tv = ui.table(stOf(m, null, { nomi: NOMI4 }));
  assert.ok(!/mm-grande/.test(tv), 'durante il turno chi mima resta nella riga di sempre');
  assert.ok(!/mm-passi/.test(tv), 'nessun passo: niente conto dei passi');
  fai(m, 0, 'indovinata'); fai(m, 0, 'passo'); fai(m, 0, 'indovinata'); fai(m, 0, 'passo');
  tv = ui.table(stOf(m, null, { nomi: NOMI4 }));
  assert.match(vede(tv.match(/<p class="mm-conto">[\s\S]*?<\/p>/)[0]).trim(), /^2 parole · 2 passi$/);
  fai(m, 0, 'passo');
  assert.match(ui.table(stOf(m, null, { nomi: NOMI4 })), /<span class="mm-passi">· 3 passi<\/span>/);
  fai(m, 0, 'tempo');
  tv = ui.table(stOf(m, null, { nomi: NOMI4 }));
  assert.match(vede(tv.match(/<p class="mm-ultimo-chi">[\s\S]*?<\/p>/)[0]).trim(), /^Anna: 2 parole · 3 passi$/);
  assert.match(tv, /<span class="mm-grande-nome">Mima Bruno<\/span><span class="mm-per">[\s\S]*?<span>per gli Azzurri<\/span>/);
  assert.ok(tv.indexOf('mm-ultimo') < tv.indexOf('mm-grande'), 'il riepilogo sopra, il prossimo mimo sotto');
  // un passo solo, al singolare
  fai(m, 1, 'via'); fai(m, 1, 'passo'); fai(m, 1, 'tempo');
  assert.match(vede(ui.table(stOf(m, null, { nomi: NOMI4 }))), /Bruno: 0 parole · 1 passo/);
  // il mimo scollegato: il segno accanto al nome, anche al centro
  assert.match(ui.table(stOf(m, null, { nomi: NOMI4, off: [2] })).match(/<p class="mm-chi-mima mm-grande">[\s\S]*?<\/p>/)[0], /scollegato/i);
});

test('mimi, TV: durante il turno al più le ultime 6 parole indovinate, poi «e altre N»; nel riepilogo tutte', () => {
  const m = createMatch(game, { seats: 4, seed: SEED, options: { giri: 1, tempo: 90 } });
  fai(m, 0, 'via');
  const uscite = [];
  for (let i = 0; i < 6; i++){ uscite.push(inMano(m.state())); fai(m, 0, 'indovinata'); }
  let tv = ui.table(stOf(m, null));
  assert.equal((tv.match(/class="mm-pillola"/g) || []).length, 6);
  assert.ok(!/mm-altre/.test(tv));
  for (let i = 0; i < 3; i++){ uscite.push(inMano(m.state())); fai(m, 0, 'indovinata'); }
  tv = ui.table(stOf(m, null));
  const pill = [...tv.matchAll(/data-anima="mm-p-1-(\d+)"[^>]*><span class="mm-pillola" role="listitem">([^<]+)<\/span>/g)].map(([, i, t]) => [Number(i), t]);
  assert.deepEqual(pill, uscite.slice(3).map((t, j) => [3 + j, t]), 'le ultime 6, ognuna con il suo numero nel turno');
  assert.match(tv, /<span class="mm-altre">e altre 3<\/span><\/span>/);
  assert.match(vede(tv), /9 parole/);
  fai(m, 0, 'tempo');
  tv = ui.table(stOf(m, null));
  const riepilogo = tv.match(/<div class="mm-ultimo">[\s\S]*?<\/div>/)[0];
  assert.equal((riepilogo.match(/class="mm-pillola"/g) || []).length, 9);
  assert.ok(!/mm-altre/.test(riepilogo));
});

test('mimi, orologio: entrando negli ultimi 10 secondi il tempo dà un solo impulso', () => {
  const anim = [];
  const mkEl = (fine) => ({ dataset: { mmFine: String(fine) }, querySelector: () => ({ textContent: '' }), classList: { toggle: () => {} }, animate: (f, o) => { anim.push({ fine, f, o }); } });
  const docDi = (el) => ({ querySelectorAll: (q) => (q === '[data-mm-fine]' ? [el] : []), querySelector: () => null });
  const a = mkEl(200000), docA = docDi(a);
  battito(docA, 150000);                  // 50 secondi: niente
  assert.equal(anim.length, 0);
  battito(docA, 189900);                  // 11 secondi (per eccesso): ancora niente
  assert.equal(anim.length, 0);
  battito(docA, 190250);                  // 10 secondi: l'impulso
  assert.equal(anim.length, 1);
  assert.deepEqual(anim[0].f, IMPULSO.fotogrammi);
  assert.equal(anim[0].o.duration, IMPULSO.ms);
  assert.ok(!('iterations' in anim[0].o), 'una volta, mai in giro');
  for (const t of [190500, 195000, 199999, 200000, 201000]) battito(docA, t);
  assert.equal(anim.length, 1, 'una volta sola nel turno');
  // una pagina riaperta a turno quasi finito non dà l'impulso: non ha visto il tempo passare sotto i 10 secondi
  const b = mkEl(300000);
  battito(docDi(b), 295000);
  battito(docDi(b), 296000);
  assert.equal(anim.length, 1);
  // il turno dopo, di nuovo una volta
  const c = mkEl(400000);
  battito(docDi(c), 380000); battito(docDi(c), 391000); battito(docDi(c), 392000);
  assert.equal(anim.length, 2);
  // con «meno movimento» niente impulso
  const prima = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  try {
    const d = mkEl(500000);
    battito(docDi(d), 480000); battito(docDi(d), 491000);
    assert.equal(anim.length, 2);
  } finally { if (prima) globalThis.matchMedia = prima; else delete globalThis.matchMedia; }
});

test('mimi: CSS per le TV vecchie e testi senza parole di denaro', () => {
  const css = readFileSync(new URL('../../games/mimi/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /:has\(|color-mix|:is\(|infinite|@container|&\s*[.:{]/);
  assert.doesNotMatch(css, /animation|transition/, 'nessun movimento: niente durate fuori dai token');
  for (const sel of css.match(/(^|\})\s*[^{}@]+\{/g) || []) assert.match(sel, /\.mm[-\s.,{]|\.gioco-mimi\b/, `solo classi .mm- (o il telefono dei Mimi): ${sel}`);
  for (const f of ['rules.js', 'ui.js', 'parole.js', 'orologio.js']){
    const src = readFileSync(new URL(`../../games/mimi/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /soldi|scommess|vincit/i, f);
  }
});
