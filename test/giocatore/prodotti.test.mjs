// I prodotti (G19): ogni cosa che si può avere ha un id stabile e passa da puoUsare(). Oggi tutto è libero.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRODOTTI, TIPI_PRODOTTO, MAZZI_DISEGNO, prodotto, idProdotto, puoUsare } from '../../packages/giocatore/src/prodotti.js';
import { CATALOG } from '../../games/catalog.js';
import { ANIMALI, COLORI } from '../../packages/giocatore/src/avatar.js';
import { TOVAGLIE } from '../../packages/giocatore/src/tovaglie.js';

test('ogni gioco, mazzo, tovaglia, animale e colore ha il suo prodotto, con un id che il database accetta', () => {
  const ids = PRODOTTI.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'nessun doppione');
  for (const p of PRODOTTI){
    assert.match(p.id, /^[a-z]{1,12}\.[a-z0-9-]{1,40}$/);
    assert.ok(TIPI_PRODOTTO.includes(p.tipo));
    assert.ok(p.id.startsWith(`${p.tipo}.`));
  }
  for (const g of CATALOG) assert.ok(prodotto(idProdotto('gioco', g.id)), g.id);
  for (const t of TOVAGLIE) assert.ok(prodotto(idProdotto('tovaglia', t)), t);
  for (const a of ANIMALI) assert.ok(prodotto(idProdotto('animale', a.id)), a.id);
  for (let c = 1; c <= COLORI; c++) assert.ok(prodotto(idProdotto('colore', String(c))));
  assert.equal(PRODOTTI.length, CATALOG.length + MAZZI_DISEGNO.length + TOVAGLIE.length + ANIMALI.length + COLORI);
});

test('i mazzi sono quelli che il telefono fa scegliere (apps/hub/src/cards.js)', () => {
  const src = readFileSync(new URL('../../apps/hub/src/cards.js', import.meta.url), 'utf8');
  const blocco = src.slice(src.indexOf('export const DECKS = ['), src.indexOf('];', src.indexOf('export const DECKS = [')));
  assert.deepEqual([...blocco.matchAll(/\{ id: '([a-z0-9-]+)'/g)].map((m) => m[1]), [...MAZZI_DISEGNO]);
});

test('oggi tutto è libero: lo può usare anche l\'ospite, senza diritti', () => {
  for (const p of PRODOTTI){
    assert.equal(p.accesso, 'libero', `${p.id}: renderlo riservato è una decisione dell'utente (G19)`);
    assert.equal(puoUsare(p.id), true);
  }
  assert.equal(puoUsare('mazzo.inesistente'), false);
  assert.equal(puoUsare(undefined), false);
});

test('un prodotto riservato chiede un diritto valido (oggi non ce ne sono: si prova con un elenco finto)', () => {
  const cerca = (id) => (id === 'tovaglia.noce' ? { id, tipo: 'tovaglia', accesso: 'riservato' } : null);
  const oggi = new Date('2026-12-10T12:00:00Z');
  assert.equal(puoUsare('tovaglia.noce', [], oggi, cerca), false);
  assert.equal(puoUsare('tovaglia.noce', [{ prodotto: 'tovaglia.noce' }], oggi, cerca), true);
  assert.equal(puoUsare('tovaglia.noce', [{ prodotto: 'tovaglia.noce', scade: '2027-01-01T00:00:00Z' }], oggi, cerca), true);
  assert.equal(puoUsare('tovaglia.noce', [{ prodotto: 'tovaglia.noce', scade: '2026-12-01T00:00:00Z' }], oggi, cerca), false);
  assert.equal(puoUsare('tovaglia.noce', [{ prodotto: 'tovaglia.altra' }, null], oggi, cerca), false);
});
