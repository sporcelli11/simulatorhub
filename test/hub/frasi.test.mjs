// Prove delle frasi comuni della partita (apps/hub/src/frasi.js): il turno senza «a lui» né «a Anna», un tocco o due
// secondo la memoria del dispositivo, le carte ferme e la riserva quando il tavolo non dice perché.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { tocca, aNome, unTocco, conferma, mosseDi, perche, FERMA, daLeCarte, coppia, momento, azioni, toccoCarta, cartaMano, turnoCarta, tuoTurno, conta, pedina, dettagli, conti } from '../../apps/hub/src/frasi.js';

const members = [{ name: 'Anna', seat: 0, capo: true }, { name: 'Bruno', seat: 1 }, { name: 'Ugo <b>', seat: 2 }, { name: 'Èrica', seat: 3 }];
const st = (seat, legal = [], view = {}) => ({ table: { members }, me: seat == null ? null : { seat }, legal, view });

/** Un finto browser con la sua memoria: getItem può anche lanciare un errore, come in certe navigazioni private. */
function browser(value, { rompi = false } = {}){
  globalThis.window = { localStorage: { getItem(k){ if (rompi) throw new Error('vietato'); return k === 'tavolata.conferma' ? value : null; } } };
}
afterEach(() => { delete globalThis.window; });

test('tocca: «Tocca a te», «Tocca ad Anna», «Tocca a Bruno»; mai «a lui» né «a» davanti a vocale', () => {
  assert.equal(tocca(st(0), 0), 'Tocca a te');
  assert.equal(tocca(st(1), 0), 'Tocca ad Anna');
  assert.equal(tocca(st(0), 1), 'Tocca a Bruno');
  assert.equal(tocca(st(0), 3), 'Tocca ad Èrica');
  assert.equal(tocca(st(null), 0), 'Tocca ad Anna', 'chi guarda vede il nome');
  assert.equal(tocca(st(0), 2), 'Tocca ad Ugo &lt;b&gt;', 'il nome passa da esc');
  assert.equal(tocca(st(0), 5), 'Tocca a Posto 6');
  for (let s = 0; s < 4; s++) for (const me of [0, 1, null]) assert.doesNotMatch(tocca(st(me), s), /a lui|\ba [AEIOUÈ]/);
  assert.equal(aNome('Ida'), 'ad Ida');
  assert.equal(aNome('Zio Pino'), 'a Zio Pino');
});

test('un tocco: solo se la memoria non dice «due» e la carta ha una sola mossa valida in st.legal', () => {
  const legal = [{ type: 'gioca', card: 'D7', take: ['C7'] }, { type: 'gioca', card: 'D7', take: ['C3', 'S4'] }, { type: 'gioca', card: 'B2', take: [] }];
  browser(null);
  assert.equal(conferma(), 'uno', 'chiave assente: un tocco');
  assert.equal(unTocco(st(0, legal), 'B2'), true);
  assert.equal(unTocco(st(0, legal), 'D7'), false, 'due prese: si sceglie');
  assert.equal(unTocco(st(0, legal), 'C1'), false, 'carta senza mosse');
  assert.equal(mosseDi(st(0, legal), 'D7').length, 2);
  browser('due');
  assert.equal(conferma(), 'due');
  assert.equal(unTocco(st(0, legal), 'B2'), false);
  browser('uno');
  assert.equal(unTocco(st(0, legal), 'B2'), true);
  browser('qualcosa');
  assert.equal(conferma(), 'uno', 'valore sconosciuto: di base');
  browser('due', { rompi: true });
  assert.equal(conferma(), 'uno', 'memoria che non si legge: di base');
});

test('fuori dal browser (prove in node) vale la forma esplicita a due tocchi', () => {
  assert.equal(typeof window, 'undefined');
  assert.equal(conferma(), 'due');
  assert.equal(unTocco(st(0, [{ type: 'gioca', card: 'B2' }]), 'B2'), false);
});

test('carte ferme: la frase del tavolo (view.vincolo) o la riserva', () => {
  assert.equal(perche(st(0, [], { vincolo: 'Rispondi a coppe' })), 'Rispondi a coppe');
  assert.equal(perche(st(0, [], { vincolo: null })), FERMA);
  assert.equal(FERMA, 'Ora non puoi giocarla', 'al più cinque parole (08, 09 §2)');
  assert.equal(perche(st(0, [], { vincolo: '<i>' })), '&lt;i&gt;');
});

test('tocco su una carta della mano: un tocco gioca la mossa unica, più mosse alzano, le ferme si alzano e basta', () => {
  const legal = [{ type: 'gioca', card: 'D7', take: ['C7'] }, { type: 'gioca', card: 'D7', take: ['C3', 'S4'] }, { type: 'gioca', card: 'B2', take: [] }];
  const s = st(0, legal, { hand: ['D7', 'B2', 'S5'] });
  browser(null);
  assert.deepEqual(toccoCarta(s, 'B2', null), { action: legal[2], sel: null }, 'una sola mossa: un tocco gioca');
  assert.deepEqual(toccoCarta(s, 'D7', null), { sel: 'D7' }, 'due prese: si alza e compaiono le scelte');
  assert.deepEqual(toccoCarta(s, 'D7', 'D7'), { sel: 'D7' }, 'il secondo tocco non sceglie la presa al posto tuo');
  assert.deepEqual(toccoCarta(s, 'S5', null), { sel: 'S5' }, 'carta ferma nel tuo turno: si alza, nessuna mossa');
  assert.deepEqual(toccoCarta(s, 'S5', 'S5'), { sel: null }, 'un altro tocco la abbassa');
  assert.deepEqual(toccoCarta(s, 'C1', null), { sel: null }, 'carta che non hai');
  const attesa = st(0, [], { hand: ['D7', 'B2'] });
  assert.deepEqual(toccoCarta(attesa, 'D7', null), { sel: null }, 'non è il tuo turno: niente');
  assert.deepEqual(toccoCarta(s, 'D7', 'D7', { secondo: legal[0] }), { action: legal[0], sel: null }, 'secondo tocco con una mossa di base (Tressette senza segnale)');
  browser('due');
  assert.deepEqual(toccoCarta(s, 'B2', null), { sel: 'B2' }, 'due tocchi: il primo alza');
  assert.deepEqual(toccoCarta(s, 'B2', 'B2'), { action: legal[2], sel: null }, 'il secondo gioca');
  assert.deepEqual(toccoCarta(s, 'B2', 'D7'), { sel: 'B2' }, 'un tocco su un’altra carta sposta la scelta');
});

test('carta della mano: .ferma e aria-disabled solo nel tuo turno e solo senza mosse in st.legal', () => {
  const legal = [{ type: 'gioca', card: 'D7' }, { type: 'accusa', combo: 'x' }];
  const s = st(0, legal, { hand: ['D7', 'S5'] });
  assert.equal(turnoCarta(s), true);
  assert.equal(turnoCarta(st(0, [{ type: 'avanti' }])), false, '«avanti» non è il turno di una carta');
  assert.deepEqual(cartaMano(s, 'D7', null), { extra: 'gioca', attrs: 'type="button" data-play="D7"' });
  assert.deepEqual(cartaMano(s, 'S5', 'S5'), { extra: 'ferma scelta', attrs: 'type="button" data-play="S5" aria-disabled="true"' });
  assert.deepEqual(cartaMano(st(0, [], { hand: ['S5'] }), 'S5', null), { extra: '', attrs: 'type="button" data-play="S5"' }, 'fuori turno: nessuna carta spenta');
  // il nastro dice solo «Tocca a te» (09 §4): che cosa fare lo dicono le carte, come si gioca il foglio «?»
  browser(null);
  assert.equal(tuoTurno(), 'Tocca a te');
  browser('due');
  assert.equal(tuoTurno(), 'Tocca a te');
});

test('le carte le dà il capotavola; coppie «Noi» e «Loro» per chi siede, i nomi per chi guarda', () => {
  assert.equal(daLeCarte(st(1)), 'Dà le carte Anna');
  const via = { table: { members: [{ name: 'Anna', seat: 0, capo: true, on: false }, { name: 'Computer', seat: 1, bot: 'normale', on: true }, { name: 'Bruno', seat: 2, on: true }] } };
  assert.equal(daLeCarte(via), 'Dà le carte Bruno', 'capotavola scollegato: il primo collegato con un posto, non computer');
  const team = (s) => s % 2;
  assert.equal(coppia(st(0), 0, team), 'Noi');
  assert.equal(coppia(st(1), 0, team), 'Loro');
  assert.equal(coppia(st(null), 0, team), 'Anna e Ugo &lt;b&gt;');
});

test('momento e barra delle azioni: una frase con aria-live; al massimo due pulsanti più «Altro…»', () => {
  assert.equal(momento('Tocca a te', { turno: true }), '<p class="momento tocca" aria-live="polite"><span class="nastro">Tocca a te</span></p>', 'nel tuo turno il nastro d\'oro (09 §4)');
  assert.match(momento('Tocca a Bruno'), /^<p class="momento" aria-live="polite">/);
  const b = (x) => `<button class="btn" data-act="${x}">${x}</button>`;
  assert.equal(azioni([]), '<div class="barra-azioni"></div>');
  assert.equal((azioni([b('a'), b('b')]).match(/class="btn"/g) || []).length, 2);
  const tre = azioni([b('a'), b('b'), b('c'), b('d')]);
  assert.match(tre, /<details class="altro"><summary class="btn chiaro">Altro…<\/summary><div class="altro-lista">.*data-act="c".*data-act="d"/);
  assert.ok(tre.indexOf('data-act="b"') < tre.indexOf('<details'), 'i primi due restano in vista');
});

test('pelle «Sul tavolo» (09 §2.3, §4): conti con l\'icona, pedine con l\'iniziale, dettagli chiusi', () => {
  const c = conta('carte', 12, '12 carte prese');
  assert.match(c, /^<span class="conta" data-k="conta-carte" role="img" aria-label="12 carte prese"><svg class="ico"[^]*<\/svg>12<\/span>$/, 'con la chiave: morph la riconosce (L1)');
  assert.match(conta('scopa', 1, '1 scopa', { piccola: true }), /class="conta piccola"/);
  assert.match(conta('nessuna', 3, '<b>'), /aria-label="&lt;b&gt;">3</, 'icona che non c\'è: solo il numero; etichetta sicura');
  const s = { table: { members: [{ name: 'anna', seat: 1 }, { name: 'Bruno', seat: 0 }] } };
  assert.equal(pedina(s, 1), '<span class="pedina avatar g1" aria-hidden="true">A</span>', 'il colore del salotto: ordine di arrivo, non il posto');
  assert.equal(pedina(s, 0), '<span class="pedina avatar g2" aria-hidden="true">B</span>');
  assert.equal(dettagli('Punti <b>', '<table></table>'), '<details class="dettagli"><summary>Punti &lt;b&gt;</summary><table></table></details>');
  assert.equal(conti([null, 0, conta('carte', 2, '2 carte')], 'x'), `<span class="x conti-riga">${conta('carte', 2, '2 carte')}</span>`);
  assert.equal(conti([0, null], 'x'), '', 'R12: niente contatori a zero');
});
