// La partita che entra nel telefono (1/1/2027, apps/hub/src/colonne.js «entra»): le carte si stringono quanto basta, mai sotto la misura
// scritta dal gioco; poi passano in una fila sola, o l'elenco resta grande e scorre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

globalThis.matchMedia = () => ({ matches: true });
globalThis.innerWidth = 360;
const { adattaEntra } = await import('../../apps/hub/src/colonne.js');

/** Un riquadro finto: contenuto alto `alto(k, inFila)` in uno spazio di `posto` px. */
function riquadro(attributi, posto, alto){
  const stile = new Map(), classi = new Set();
  return {
    dataset: { entra: attributi['data-entra'] }, clientHeight: posto,
    hasAttribute: (a) => a in attributi, closest: () => ({}),
    style: { setProperty: (k, v) => stile.set(k, v), removeProperty: (k) => stile.delete(k) },
    classList: { add: (c) => classi.add(c), remove: (c) => classi.delete(c) },
    get scrollHeight(){ return Math.max(posto, alto(Number(stile.get('--entra') || 1), classi.has('in-fila'))); },
    misura: () => Number(stile.get('--entra') || 1), fila: () => classi.has('in-fila'),
  };
}
const adatta = (el) => adattaEntra({ querySelectorAll: () => [el] });

test('entra: quello che ci sta non si tocca', () => {
  const el = riquadro({ 'data-entra': '.5' }, 200, (k) => 180 * k); adatta(el);
  assert.equal(el.misura(), 1);
});
test('entra: le carte si stringono quanto basta, non di più', () => {
  const el = riquadro({ 'data-entra': '.5' }, 200, (k) => 260 * k); adatta(el);
  assert.ok(el.scrollHeight <= 201 && el.misura() > .72, `misura ${el.misura()}`);
});
test('entra: se non basta la misura minima passano in una fila sola, e lì tornano più grandi che possono', () => {
  const el = riquadro({ 'data-entra': '.5', 'data-o-fila': '' }, 100, (k, fila) => (fila ? 90 : 400) * k); adatta(el);
  assert.equal(el.fila(), true); assert.equal(el.misura(), 1);
  const altra = riquadro({ 'data-entra': '.5', 'data-o-fila': '' }, 100, (k, fila) => (fila ? 90 : 150) * k); adatta(altra);
  assert.equal(altra.fila(), false, 'due file strette bastano');
});
test('entra: un elenco lungo resta grande e scorre', () => {
  const el = riquadro({ 'data-entra': '.6', 'data-elenco': '' }, 100, (k) => 900 * k); adatta(el);
  assert.equal(el.misura(), 1);
});
test('ogni gioco che chiede di entrare usa --entra nel suo CSS', () => {
  const senza = readdirSync('games', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).filter((g) => {
    let ui = '', css = ''; try { ui = readFileSync(`games/${g}/ui.js`, 'utf8'); css = readFileSync(`games/${g}/style.css`, 'utf8'); } catch { return false; }
    return ui.includes('data-entra') && !css.includes('--entra');
  });
  assert.deepEqual(senza, []);
});
