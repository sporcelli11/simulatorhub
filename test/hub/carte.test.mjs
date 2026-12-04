// Prove dei mazzi disegnati (apps/hub/src/cards.js): ogni carta si disegna in ogni mazzo, ogni <use> punta a un
// <symbol> che esiste, niente id doppi, niente immagini raster, una carta resta un pezzetto di DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardHTML, backHTML, cardSymbolsSVG, deckPickerHTML, DECKS, setIndici, currentIndici, INDICI } from '../../apps/hub/src/cards.js';
import { deck40, deck52, cardName } from '../../packages/engine/src/cards.js';

const SVG = cardSymbolsSVG();
const ids = [...SVG.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
const idSet = new Set(ids);
const refs = (html) => [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
const tags = (html) => (html.match(/<[a-z]/g) || []).length;

test('simboli: nessun id doppio, ogni riferimento interno esiste, niente raster', () => {
  assert.equal(ids.length, idSet.size, 'id doppi tra i simboli');
  for (const r of refs(SVG)) assert.ok(idSet.has(r), `il simbolo #${r} usato dentro un altro simbolo non esiste`);
  assert.doesNotMatch(SVG, /<image|data:image\/(png|jpe?g|gif|webp)/);
  // 40 facce napoletane e 52 + 2 jolly francesi, più i semi del mazzo «moderno» usati dal catalogo
  for (const c of deck40()) assert.ok(idSet.has(`nap-${c}`), c);
  for (const s of 'CDBS') for (let r = 1; r <= 13; r++) assert.ok(idSet.has(`frc-${s}${r}`), `${s}${r}`);
  for (const s of 'DCSB') assert.ok(idSet.has(`seme-${s}`));
});

test('le 40 carte italiane in ogni mazzo: data-card, nome leggibile, simboli esistenti, DOM piccolo', () => {
  for (const { id: deck } of DECKS){
    for (const c of deck40()){
      const h = cardHTML(c, { deck });
      assert.match(h, new RegExp(`data-card="${c}"`));
      assert.match(h, /aria-label="[a-z]+ di [a-z]+"/);
      assert.match(h, new RegExp(`m-${deck}`));
      for (const r of refs(h)) assert.ok(idSet.has(r), `${deck} ${c}: #${r} non esiste`);
      assert.ok(tags(h) <= (deck === 'moderno' ? 8 : 4), `${deck} ${c}: ${tags(h)} elementi`);
    }
  }
  // francese per i giochi italiani: denari diventano quadri, fante/cavallo/re diventano J/Q/K
  assert.match(cardHTML('D8', { deck: 'francese' }), /aria-label="fante di quadri".*#frc-D11/s);
  assert.match(cardHTML('C10', { deck: 'francese' }), /#frc-C13/);
  assert.match(cardHTML('S9', { deck: 'napoletano' }), /aria-label="cavallo di spade".*#nap-S9/s);
});

test('mazzo francese da 52 con i jolly, anche doppio: sempre alla francese, identità con #2', () => {
  const all = [...deck52({ copies: 2, jokers: 4 })].map((c, i) => (i >= 54 ? `${c}#2` : c));
  for (const id of all){
    const h = cardHTML(id, { deck: 'napoletano' });
    assert.match(h, /m-francese fr52/);
    assert.match(h, new RegExp(`data-card="${id}"`));
    for (const r of refs(h)) assert.ok(idSet.has(r), `${id}: #${r}`);
  }
  assert.match(cardHTML('H12#2'), /aria-label="donna di cuori".*#frc-C12/s);
  assert.match(cardHTML('P1'), /#frc-S1/);
  assert.match(cardHTML('J1'), /aria-label="jolly".*#frc-J1/s);
  assert.match(cardHTML('J2'), /#frc-J2/);
  assert.equal(cardName('F13'), 're di fiori');
});

test('dorso, opzioni della carta e scelta del mazzo', () => {
  assert.match(backHTML(), /class="carta dorso m-napoletano /);
  assert.match(backHTML({ deck: 'fr52', extra: 'mini' }), /class="carta dorso m-francese fr52 mini"/);
  const b = cardHTML('B3', { tag: 'button', extra: 'gioca scelta', attrs: 'type="button" data-play="B3"' });
  assert.match(b, /^<button class="carta m-napoletano seme-B  gioca scelta" data-card="B3"/);
  assert.match(b, /data-play="B3"/);
  assert.match(b, /<\/button>$/);
  const picker = deckPickerHTML();
  for (const { id } of DECKS) assert.match(picker, new RegExp(`data-mazzo="${id}"`));
  for (const v of INDICI) assert.match(picker, new RegExp(`data-indici="${v}"`));
  setIndici('boh'); assert.equal(currentIndici(), 'auto');
  setIndici('no'); assert.equal(currentIndici(), 'no'); setIndici('auto');
});
