// G14 · «Il cammino su questo telefono»: punti, livelli e traguardi, una volta per partita, solo sul telefono.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registra, livelloDi, perLivello, leggi, festaHTML, camminoHTML, CHIAVE, PUNTI } from '../../apps/hub/src/cammino.js';

const finto = () => { const m = new Map(); return { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, v) => m.set(k, String(v)), json(k, f = null){ const v = m.get(k); return v == null ? f : JSON.parse(v); }, m }; };
const fine = ({ code = 'ABCDE', played = 1, game = 'scopa', vinti = [], me = 'g1', seat = 0, bravo = false, serata = 1 } = {}) => ({
  table: { code, played, game, phase: 'fine', vinti, serata: { partite: serata }, members: [{ id: 'g1', name: 'Anna', seat: 0 }, { id: 'c2', name: 'Zio Pino', bot: bravo ? 'bravo' : 'normale', seat: 1 }] },
  me: { id: me, seat },
});

test('i livelli: 100 punti il primo, 50 in più ogni livello; si sale e basta', () => {
  assert.deepEqual(livelloDi(0), { livello: 1, dentro: 0, serve: 100 });
  assert.deepEqual(livelloDi(99), { livello: 1, dentro: 99, serve: 100 });
  assert.deepEqual(livelloDi(100), { livello: 2, dentro: 0, serve: 150 });
  assert.equal(livelloDi(100 + 150 + 200).livello, 4);
  assert.equal(perLivello(3), 200);
});

test('una partita conta una volta sola, anche se lo stato arriva tante volte', () => {
  const r = finto();
  const a = registra(fine({ vinti: ['g1'] }), r);
  assert.equal(a.guadagno, PUNTI.partita + PUNTI.vittoria + PUNTI.giocoNuovo);
  assert.deepEqual(a.nuovi, ['prima-partita', 'prima-vittoria']);
  assert.deepEqual(registra(fine({ vinti: ['g1'] }), r), a, 'stesso esito, non contato di nuovo');
  const c = leggi(r);
  assert.equal(c.partite, 1); assert.equal(c.vinte, 1); assert.equal(c.xp, a.guadagno);
  const b = registra(fine({ played: 2 }), r);
  assert.equal(b.guadagno, PUNTI.partita, 'persa e gioco già fatto');
  assert.deepEqual(b.nuovi, []);
});

test('chi guarda senza posto e le partite in corso non contano', () => {
  const r = finto();
  assert.equal(registra(fine({ seat: null }), r), null);
  assert.equal(registra({ ...fine(), table: { ...fine().table, phase: 'partita' } }), null);
  assert.equal(r.m.has(CHIAVE), false);
});

test('traguardi: tre giochi, il computer bravo battuto, la serata', () => {
  const r = finto();
  registra(fine({ game: 'scopa' }), r);
  registra(fine({ game: 'briscola', played: 2 }), r);
  const x = registra(fine({ game: 'tressette', played: 3, vinti: ['g1'], bravo: true, serata: 3 }), r);
  assert.deepEqual(x.nuovi.sort(), ['computer-bravo', 'giochi-3', 'prima-vittoria', 'serata']);
});

test('la festa e la pagina: punti, barra, traguardo, «solo su questo telefono»', () => {
  const r = finto();
  const html = festaHTML(registra(fine({ vinti: ['g1'] }), r));
  assert.match(html, /<b class="festa-punti">\+120<\/b>/);
  assert.match(html, /Livello 2!/);
  assert.match(html, /<span>Prima partita<\/span>/, 'il primo traguardo nuovo');
  assert.doesNotMatch(html, /Prima vittoria/, 'uno solo: il tetto di parole della fine');
  assert.match(html, /<a class="festa" href="#\/cammino" data-nav aria-label="Prima partita\. 120 punti: partita giocata, vittoria, gioco nuovo\. Sei al livello 2/);   // il nome comincia dal testo visibile (il traguardo)
  assert.equal(festaHTML(null), '');
  const pagina = camminoHTML(leggi(r));
  assert.match(pagina, /Livello 2/);
  assert.match(pagina, /I risultati restano su questo telefono e non vengono inseriti nelle classifiche/);
  assert.equal((pagina.match(/class="preso"/g) || []).length, 2);
});

test('il cammino tiene i conti per gioco e le ultime partite, solo su questo telefono (G18)', () => {
  const r = finto();
  registra(fine({ vinti: ['g1'] }), r, Date.UTC(2026, 11, 10, 12));
  const c = leggi(r);
  assert.equal(c.storia.length, 1);
  assert.equal(c.storia[0].v, 1);
  assert.equal(c.vinteGiochi[c.storia[0].g], 1);
  const pagina = camminoHTML(c);
  assert.match(pagina, /<h2>I tuoi giochi<\/h2>/);
  assert.match(pagina, /<h2>Ultime partite<\/h2>/);
  assert.match(pagina, /<li class="vinta">.*10\/12.*<b>Vinta<\/b>/);
  assert.doesNotMatch(camminoHTML(leggi(finto())), /Ultime partite/, 'vuoto: niente titoli senza righe');
});

test('traguardi: ognuno con la sua icona anche prima di prenderlo, e un foglio che dice come si prende e quanto è raro (appunti dell’11/12)', async () => {
  const { MEDAGLIE, RARITA, traguardoHTML, TRAGUARDI } = await import('../../apps/hub/src/cammino.js');
  const { ICON } = await import('../../apps/hub/src/icons.js');
  assert.deepEqual(Object.keys(MEDAGLIE).sort(), TRAGUARDI.map((t) => t.id).sort(), 'una medaglia per ogni traguardo');
  const icone = Object.values(MEDAGLIE).map((m) => m.ico);
  assert.equal(new Set(icone).size, icone.length, 'icone tutte diverse');
  for (const [id, m] of Object.entries(MEDAGLIE)){
    assert.ok(ICON[m.ico], `${id}: l'icona esiste`);
    assert.notEqual(m.ico, 'lucchetto');
    assert.ok(m.come && m.come.split(/\s+/).length <= 12, `${id}: come si prende, in una frase`);
    assert.ok(RARITA[m.rarita], `${id}: rarità nota`);
  }
  const vuoto = { xp: 0, partite: 4, vinte: 0, giochi: { briscola: 4 }, traguardi: ['prima-partita'] };
  const pagina = camminoHTML(vuoto);
  assert.doesNotMatch(pagina.slice(pagina.indexOf('cammino-traguardi')), /data-ico="lucchetto"/, 'niente lucchetto sui traguardi');
  assert.equal((pagina.match(/data-act="traguardo"/g) || []).length, TRAGUARDI.length);
  const da = traguardoHTML('partite-10', vuoto);
  assert.match(da, /<h2 id="foglio-traguardo-titolo">10 partite<\/h2><p class="traguardo-stato">4 di 10<\/p>/);
  assert.match(da, /<dt>Come si prende<\/dt><dd>Completa 10 partite\.<\/dd>/);
  assert.match(da, /<dt>Rarità<\/dt><dd>Comune<\/dd>/);
  assert.match(da, /<dt>Vale<\/dt><dd>100 punti<\/dd>/);
  assert.match(traguardoHTML('prima-partita', vuoto), /class="traguardo-stato">Preso</);
  assert.equal(traguardoHTML('non-esiste', vuoto), '');
});
