// La fine sulla TV (apps/hub/src/festa.js): chi ha vinto in grande accanto alla coppa, il foglio che entra nello schermo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { postiVincitori, conVincitori, quantoEntra, quantoCresce } from '../../apps/hub/src/festa.js';
import { coppaFine, figuraFine } from '../../apps/hub/src/figurine.js';

const stato = (winners, { n = 4, draw = false, teams } = {}) => ({ status: { result: { winners, draw } }, view: { teams },
  table: { members: Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: `N${i}`, seat: i })) } });
const foglio = `${coppaFine()}<h2 class="fine-titolo">Vince N1</h2>`;
const grandi = (html) => (html.match(/fine-vince/g) || []).length;

test('chi vince: per posto, per squadra, nessuno se è pari fra tutti', () => {
  assert.deepEqual(postiVincitori(stato([1])), [1]);
  assert.deepEqual(postiVincitori(stato([1], { teams: [0, 1, 0, 1] })), [1, 3]);
  assert.deepEqual(postiVincitori(stato([0, 1, 2, 3], { draw: true })), []);
  // in due su quattro alla pari: draw serve ai punti di lega, ma la festa c'è (Cavadduzzu, 22/12/2026)
  assert.deepEqual(postiVincitori(stato([0, 2], { draw: true })), [0, 2]);
  assert.deepEqual(postiVincitori(stato([])), []);
  assert.deepEqual(postiVincitori({}), []);
});
test('le pedine di chi ha vinto stanno accanto alla coppa, prima del titolo', () => {
  const h = conVincitori(foglio, stato([1]));
  assert.equal(grandi(h), 1);
  assert.match(h, /^<div class="fine-festa" aria-hidden="true"><p class="fine-figura">[\s\S]*<\/div><h2 class="fine-titolo">/);
  assert.equal(grandi(conVincitori(foglio, stato([0, 2]))), 2);
});
test('senza coppa, senza vincitori o con troppi vincitori il foglio resta com’è', () => {
  const asino = `${figuraFine('asino')}<h2 class="fine-titolo">L’asino è N1</h2>`;
  assert.equal(conVincitori(asino, stato([0, 2, 3])), asino);
  assert.equal(conVincitori(foglio, stato([])), foglio);
  assert.equal(conVincitori(foglio, stato([0, 1, 2, 3, 4], { n: 6 })), foglio);
});
test('il foglio troppo alto si rimpicciolisce quanto basta, quello che ci sta non cambia', () => {
  assert.equal(quantoEntra(900, 1080), 1);
  const k = quantoEntra(1400, 1080);
  assert.ok(k < 1 && 1400 * k <= 1080 * .95);
  assert.equal(quantoEntra(9000, 1080), .4);
  assert.equal(quantoEntra(0, 1080), 1);
});

test('apertura: il nome del gioco, il modo e chi si siede in ordine di posto; con tanti posti solo il numero', async () => {
  const { introHTML } = await import('../../apps/hub/src/intro.js');
  const h = introHTML(stato([], { n: 3 }), { nome: 'Cucù', modo: 'Il Morto' });
  assert.match(h, /intro-nome">Cucù</); assert.match(h, /intro-modo">Il Morto</);
  assert.deepEqual([...h.matchAll(/<b>(N\d)<\/b>/g)].map((m) => m[1]), ['N0', 'N1', 'N2']);
  assert.match(introHTML(stato([], { n: 20 }), { nome: 'Tombola' }), /20 giocatori/);
});

test('un foglio piccolo cresce fino a riempire lo schermo, mai oltre 1,35 né fuori dai bordi', () => {
  assert.equal(quantoCresce(1000, 500, 1920, 1080), 1.35);
  assert.ok(Math.abs(quantoCresce(1700, 800, 1920, 1080) - 1920 * .94 / 1700) < 1e-9);
  assert.equal(quantoCresce(1900, 800, 1920, 1080), 1);
  assert.equal(quantoCresce(0, 0, 1920, 1080), 1);
});
