// Giochi calati in colonne sul telefono (apps/hub/src/colonne.js): le misure fanno stare tutte le colonne nel riquadro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { misureColonne } from '../../apps/hub/src/colonne.js';

const alta = (cw, s, n, R = 1.6, s1 = s) => R * cw + (n > 1 ? s1 + s * (n - 2) : 0);

test('colonne: poche colonne in un riquadro grande, carte grandi e passo pieno', () => {
  const m = misureColonne(372, 210, [4, 3, 3]);
  assert.ok(Math.abs(m.cw - 210 / (1.6 + 0.42 * 3)) < 1e-9, 'la colonna più lunga riempie l\'altezza');
  assert.ok(Math.abs(m.passo - 6) < 1e-9, 'colonne staccate di 6 px');
  assert.ok(m.s.every((s, i) => s <= 0.42 * m.cw + 1e-9 && alta(m.cw, s, [4, 3, 3][i]) <= 210));
});

test('colonne: tante colonne si accostano, ma di ognuna resta in vista l\'angolo', () => {
  const carte = [3, 3, 4, 3, 7, 3, 3, 3, 4, 3];
  const m = misureColonne(320, 160, carte);
  const avanti = m.cw + m.passo;
  assert.ok(avanti >= 0.58 * m.cw - 1e-9, `in vista ${avanti} su ${m.cw}`);
  assert.ok(m.cw + avanti * (carte.length - 1) <= 320 + 1e-6, 'tutte nella larghezza');
  carte.forEach((n, i) => assert.ok(alta(m.cw, m.s[i], n, 1.6, m.s1[i]) <= 160 + 1e-6, `colonna ${i} nell'altezza`));
});

test('colonne: telefono basso, la colonna lunga non viene tagliata', () => {
  for (const H of [60, 85, 120]){
    const carte = [9, 3, 4];
    const m = misureColonne(320, H, carte);
    carte.forEach((n, i) => assert.ok(alta(m.cw, m.s[i], n, 1.6, m.s1[i]) <= H + 1e-6, `H ${H}, colonna ${i}: ${alta(m.cw, m.s[i], n, 1.6, m.s1[i])}`));
  }
});

test('colonne: niente colonne o riquadro vuoto, nessuna misura', () => {
  assert.equal(misureColonne(320, 100, []), null);
  assert.equal(misureColonne(0, 100, [3]), null);
});

test('colonne: riquadro basso (640), carte ancora da 40 px: la prima con l\'angolo, l\'ultima intera', () => {
  const carte = [7, 4, 3];
  const m = misureColonne(320, 100, carte);
  assert.ok(m.cw >= 40, `carta di ${m.cw}`);
  assert.ok(m.s1[0] >= 0.32 * m.cw - 1e-9, 'la prima carta della scala lunga tiene l\'angolo');
  carte.forEach((n, i) => assert.ok(alta(m.cw, m.s[i], n, 1.6, m.s1[i]) <= 100 + 1e-6, `colonna ${i}`));
});

test('colonne: lo spazio che il CSS mette fra le colonne fa parte del passo (foto di Sergio dell\'1/1/2027)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../apps/hub/src/colonne.js', import.meta.url), 'utf8');
  assert.match(src, /columnGap/); assert.match(src, /m\.passo - spazio/);
  // e il Burraco non ne mette: con 10 px fra nove giochi gli ultimi uscivano dal tavolo
  const css = readFileSync(new URL('../../games/burraco/style.css', import.meta.url), 'utf8');
  for (const [, regole] of css.matchAll(/\.compatto \.tel-tavolo \.bu-giochi \{([^}]*)\}/g)) assert.doesNotMatch(regole, /gap: *[^0 ]/);
});
