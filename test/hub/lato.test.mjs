// Prove di Desco sul computer (lato.js, proposta B scelta da Sergio il 19/12/2026): il menu a sinistra, la voce
// accesa per ogni pagina, il menu dentro la pagina, e l'Inizio e il catalogo larghi senza doppioni.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latoHTML, voceAccesa, conLato, largo, FILTRI_LATO, LARGO } from '../../apps/hub/src/lato.js';
import { menuScreen, IN_LARGO } from '../../apps/hub/src/menu.js';

const conta = (s, re) => (s.match(re) || []).length;
const oggi = new Date('2026-12-20T10:00:00');

test('il menu a sinistra: Inizio, Tutti i giochi, i quattro filtri, le tue pagine, il codice e la TV', () => {
  const h = latoHTML({ view: 'inizio' });
  for (const href of ['#/', '#/gioca', '#/gioca/natale', '#/gioca/due', '#/gioca/tanti', '#/gioca/veloci', '#/cammino', '#/leghe', '#/come']) assert.ok(h.includes(`href="${href}"`), href);
  assert.equal(conta(h, /data-form="codice"/g), 1);
  assert.ok(h.includes('id="codice-lato"') && h.includes('for="codice-lato"'), 'il campo del menu ha un id suo: niente doppioni con l\'Inizio');
  assert.equal(conta(h, /data-act="schermo-tavolo"/g), 1);
  assert.equal(conta(h, /class="lato-voce su"/g), 1, 'una voce accesa sola');
  assert.match(h, /class="lato-voce su" href="#\/" data-nav aria-current="page"/);
  assert.ok(latoHTML({ view: 'cammino' }, { profilo: ['#/accedi', 'Accedi'] }).includes('href="#/accedi"'), 'la voce del profilo segue gli account');
  assert.deepEqual(FILTRI_LATO.map(([f]) => f), ['natale', 'due', 'tanti', 'veloci']);
});

test('la voce accesa per ogni pagina del menu', () => {
  const casi = [[{ view: 'inizio' }, 'inizio'], [{ view: 'gioca' }, 'tutti'], [{ view: 'gioca', f: 'natale' }, 'natale'], [{ view: 'gioco', id: 'scopa' }, 'tutti'],
    [{ view: 'regole', id: 'scopa' }, 'tutti'], [{ view: 'giochi' }, 'tutti'], [{ view: 'lega', code: 'X' }, 'leghe'], [{ view: 'come' }, 'come'], [{ view: 'profilo' }, 'tu'], [{ view: 'cammino' }, 'tu']];
  for (const [r, v] of casi) assert.equal(voceAccesa(r), v, JSON.stringify(r));
});

test('il menu entra dentro la pagina: le regole di .inizio e .catalogo valgono anche per lui', () => {
  const { html } = menuScreen({ view: 'gioca' }, { oggi, largo: true });
  const h = conLato(html, '<aside class="lato"></aside>');
  assert.match(h, /^<div class="pagina con-lato catalogo largo"[^>]*><aside class="lato"><\/aside><div class="lato-corpo">/);
  assert.equal(conta(h, /<div/g), conta(h, /<\/div>/g), 'i div si chiudono tutti');
  assert.equal(conLato('<p>niente</p>', '<aside></aside>'), '<p>niente</p>', 'senza pagina resta com\'era');
});

test('Inizio largo: niente marchio, tondi, codice né TV (stanno nel menu); due scaffali di sei; il telefono com\'era', () => {
  const l = menuScreen({ view: 'inizio' }, { oggi, largo: true });
  assert.match(l.key, /:largo$/);
  assert.ok(l.html.includes('banda-inizio'));
  for (const via of ['data-form="codice"', 'schermo-tavolo', 'barra-tondi', 'class="marchio"']) assert.ok(!l.html.includes(via), via);
  assert.equal(conta(l.html, /class="striscia"/g), 2);
  assert.ok(conta(l.html, /class="gioco"/g) <= 2 * IN_LARGO);
  assert.ok(l.html.includes('href="#/gioca/natale"'), 'nelle feste il secondo scaffale è Natale, con il catalogo già filtrato');
  const t = menuScreen({ view: 'inizio' }, { oggi });
  for (const c of ['data-form="codice"', 'schermo-tavolo', 'barra-tondi']) assert.ok(t.html.includes(c), c);
  assert.ok(!t.html.includes('banda-inizio'));
});

test('catalogo largo: i filtri sono nel menu, il titolo dice quello scelto; sul telefono il chip è già premuto', () => {
  const l = menuScreen({ view: 'gioca', f: 'natale' }, { oggi, largo: true }).html;
  assert.ok(!l.includes('class="filtri"'));
  assert.match(l, /<h1 class="barra-titolo">Natale<\/h1>/);
  assert.ok(l.includes('data-filtro="natale"'));
  const t = menuScreen({ view: 'gioca', f: 'due' }, { oggi }).html;
  assert.match(t, /data-f="due" aria-pressed="true"/);
  assert.match(t, /data-f="tutti" aria-pressed="false"/);
  assert.match(t, /<h1 class="barra-titolo">Scegli il gioco<\/h1>/);
});

test('largo: solo da LARGO px in su e mai sulla TV', () => {
  const win = (w) => ({ matchMedia: (q) => ({ matches: w >= Number(/(\d+)px/.exec(q)[1]) }) });
  assert.equal(LARGO, 1100);
  assert.equal(largo(win(1600)), true);
  assert.equal(largo(win(1024)), false);
  assert.equal(largo({}), false);
});
