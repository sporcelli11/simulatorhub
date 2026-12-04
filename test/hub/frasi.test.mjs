// Prove delle frasi comuni della partita (apps/hub/src/frasi.js): il turno senza «a lui» né «a Anna», un tocco o due
// secondo la memoria del dispositivo, le carte ferme e la riserva quando il tavolo non dice perché.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { tocca, aNome, unTocco, conferma, mosseDi, perche, FERMA, daLeCarte, coppia, momento, azioni } from '../../apps/hub/src/frasi.js';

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
  assert.equal(FERMA, 'Questa carta ora non si può giocare.');
  assert.equal(perche(st(0, [], { vincolo: '<i>' })), '&lt;i&gt;');
});

test('le carte le dà il capotavola; coppie «Noi» e «Loro» per chi siede, i nomi per chi guarda', () => {
  assert.equal(daLeCarte(st(1)), 'Le carte le dà Anna');
  const team = (s) => s % 2;
  assert.equal(coppia(st(0), 0, team), 'Noi');
  assert.equal(coppia(st(1), 0, team), 'Loro');
  assert.equal(coppia(st(null), 0, team), 'Anna e Ugo &lt;b&gt;');
});

test('momento e barra delle azioni: una frase con aria-live; al massimo due pulsanti più «Altro…»', () => {
  assert.equal(momento('Tocca a te', { turno: true }), '<p class="momento tocca" aria-live="polite"><span>Tocca a te</span></p>');
  assert.match(momento('Tocca a Bruno'), /^<p class="momento" aria-live="polite">/);
  const b = (x) => `<button class="btn" data-act="${x}">${x}</button>`;
  assert.equal(azioni([]), '<div class="barra-azioni"></div>');
  assert.equal((azioni([b('a'), b('b')]).match(/class="btn"/g) || []).length, 2);
  const tre = azioni([b('a'), b('b'), b('c'), b('d')]);
  assert.match(tre, /<details class="altro"><summary class="btn chiaro">Altro…<\/summary><div class="altro-lista">.*data-act="c".*data-act="d"/);
  assert.ok(tre.indexOf('data-act="b"') < tre.indexOf('<details'), 'i primi due restano in vista');
});
