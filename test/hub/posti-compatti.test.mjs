// Posti compatti (G22, scelta dell'utente del 14/12/2026; redesign/17-interfaccia-da-gioco.md §4.5; posti.js). Nei posti
// degli altri, sul telefono, prese, punti, gettoni, vite e scope si vedono con un tocco su un nome; la scelta resta
// sul dispositivo; la TV non cambia. Nel browser: tools/e2e/hub-partita.mjs B-13.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHIAVE, AIUTO, SUGGERIMENTO, NASCOSTI, SELETTORE, postiAperti, cambiaPosti, nomeToccato, suggerisciPosti, contiNascosti } from '../../apps/hub/src/posti.js';
import { AIUTI, ricordo } from '../../apps/hub/src/store.js';

const css = readFileSync(new URL('../../apps/hub/src/partita.css', import.meta.url), 'utf8');
const partita = readFileSync(new URL('../../apps/hub/src/partita.js', import.meta.url), 'utf8');

test('la regola nella partita.css usa lo stesso selettore di posti.js e nasconde alla vista, non alla voce', () => {
  const regola = css.split('\n').find((r) => r.startsWith('.tel:not(.posti-aperti) > .tel-tavolo'));
  assert.ok(regola, 'la regola dei posti compatti c\'è');
  assert.equal(regola.replace(/\s*\{\s*$/, ''), SELETTORE);
  const corpo = css.slice(css.indexOf(regola) + regola.length, css.indexOf('}', css.indexOf(regola)));
  assert.match(corpo, /clip: rect\(0 0 0 0\)/);
  assert.doesNotMatch(corpo, /display: none|visibility: hidden/, 'il lettore di schermo deve poterli leggere');
  for (const k of NASCOSTI) assert.ok(SELETTORE.includes(`[data-k="conta-${k}"]`), k);
  for (const k of ['carte', 'mazzo', 'giro']) assert.ok(!SELETTORE.includes(`conta-${k}"`), `${k} resta in vista`);
  assert.doesNotMatch(SELETTORE, /\.tv/, 'la TV non cambia');
});

test('il telefono porta .posti-aperti quando la scelta è «aperti»', () => {
  assert.match(partita, /\$\{postiAperti\(\) \? ' posti-aperti' : ''\}/);
});

test('un tocco apre, un altro chiude, e la scelta resta ricordata', () => {
  const classi = new Set();
  const tel = { classList: { toggle: (c, si) => (si ? classi.add(c) : classi.delete(c)) } };
  const doc = { querySelectorAll: (q) => (q === '.tel' ? [tel] : []) };
  ricordo.set(CHIAVE, null);
  assert.equal(postiAperti(), false);
  assert.equal(cambiaPosti(doc), true);
  assert.equal(ricordo.get(CHIAVE), 'aperti');
  assert.ok(classi.has('posti-aperti'));
  assert.equal(postiAperti(), true);
  assert.equal(cambiaPosti(doc), false);
  assert.equal(ricordo.get(CHIAVE), null);
  assert.ok(!classi.has('posti-aperti'));
});

test('il nome toccato è la pedina e il nome di un posto nel tavolo del telefono', () => {
  const chi = { closest: () => null };
  const el = { closest: (q) => (q === '.tel > .tel-tavolo .chi' ? chi : null) };
  assert.equal(nomeToccato(el), chi);
  // dentro una mossa del gioco (pescare da un posto): fa la mossa, non apre i conti
  const inMossa = { closest: (q) => (q === '.tel > .tel-tavolo .chi' ? { closest: (k) => (/data-play/.test(k) ? {} : null) } : null) };
  assert.equal(nomeToccato(inMossa), null);
  assert.equal(nomeToccato({ closest: () => null }), null);
  assert.equal(nomeToccato(null), null);
});

test('l\'avviso «Tocca un nome…» si vede una volta sola, solo se ci sono conti nascosti, e «Rivedi i suggerimenti» lo riaccende', () => {
  assert.ok(AIUTI.some((p) => AIUTO.startsWith(p)));
  assert.equal(SUGGERIMENTO, 'Tocca un nome per vedere i punteggi di tutti.');
  const detti = [];
  const conNascosti = { querySelector: (q) => (q === SELETTORE ? {} : null) };
  const senza = { querySelector: () => null };
  // un gioco con la sua regola (la Dama): il conto non risponde al selettore comune, ma è largo 1 px
  const conto = (w, rects = 1) => ({ getClientRects: () => ({ length: rects }), getBoundingClientRect: () => ({ width: w }) });
  const dama = { querySelector: () => null, querySelectorAll: () => [conto(88), conto(1)] };
  const spento = { querySelector: () => null, querySelectorAll: () => [conto(88), conto(0, 0)] };   // display: none non conta
  assert.equal(contiNascosti(dama), true);
  assert.equal(contiNascosti(spento), false);
  assert.equal(contiNascosti(senza), false);
  ricordo.set(CHIAVE, null); ricordo.set(AIUTO, null);
  assert.equal(suggerisciPosti(senza, (t) => detti.push(t)), false);
  assert.equal(suggerisciPosti(conNascosti, (t) => detti.push(t)), true);
  assert.equal(suggerisciPosti(conNascosti, (t) => detti.push(t)), false);
  assert.deepEqual(detti, [SUGGERIMENTO]);
  ricordo.set(AIUTO, null); ricordo.set(CHIAVE, 'aperti');
  assert.equal(suggerisciPosti(conNascosti, (t) => detti.push(t)), false, 'con i conti già in vista non serve');
  ricordo.set(CHIAVE, null); ricordo.set(AIUTO, null);
});
