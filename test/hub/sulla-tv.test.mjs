// «Gioca sulla TV» (apps/hub/src/sulla-tv.js, richiesta di Sergio del 22/12/2026): la guida in tre passi, le strade per
// ogni TV, desco.games/tv, l'invito sull'Inizio e il codice della TV scritto da «Ho un codice».
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.location ??= { host: 'desco.games', origin: 'https://desco.games', pathname: '/', hash: '', search: '' };

const { sullaTvHTML, invitoTvHTML } = await import('../../apps/hub/src/sulla-tv.js');
const { menuScreen } = await import('../../apps/hub/src/menu.js');
const { rottaDaPercorso, SULLA_TV } = await import('../../games/indirizzi.js');

test('la guida: tre passi, una strada per tipo di TV, le domande, e «Usa questo schermo come TV»', () => {
  const h = sullaTvHTML('<header></header>');
  assert.equal((h.match(/<li class="passo">/g) || []).length, 3);
  for (const t of ['Chromecast e Google TV', 'TV con il browser', 'AirPlay da iPhone, iPad e Mac', 'Computer con il cavo HDMI']) assert.ok(h.includes(t), t);
  assert.match(h, /\/tv<\/b>/, 'l\'indirizzo corto da scrivere con il telecomando');
  assert.match(h, /Silk/);
  assert.match(h, /Serve la stessa rete Wi‑Fi\?/);
  assert.match(h, /data-act="schermo-tavolo"/);
  assert.ok(!/gratis|soldi|scommess|vincit|—/i.test(h));
});

test('desco.games/tv porta alla guida; la guida e l\'invito ci sono nel menu', () => {
  assert.equal(SULLA_TV, '/tv');
  assert.deepEqual(rottaDaPercorso('/tv'), { page: 'menu', view: 'sulla-tv' });
  assert.deepEqual(rottaDaPercorso('/tv/'), { page: 'menu', view: 'sulla-tv' });
  assert.match(menuScreen({ view: 'sulla-tv' }).html, /<h1 class="barra-titolo">Gioca sulla TV<\/h1>/);
  const inizio = menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-22T12:00:00') }).html;
  assert.ok(inizio.includes(invitoTvHTML()), 'l\'invito «Gioca sulla TV» sull\'Inizio');
  assert.match(inizio, /class="tondo tondo-barra" href="#\/sulla-tv" aria-label="Gioca sulla TV"/, 'il tondo con la TV in alto');
  assert.match(menuScreen({ view: 'come' }).html, /href="#\/sulla-tv"/);
});
