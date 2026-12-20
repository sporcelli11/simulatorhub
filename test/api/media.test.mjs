// Libreria delle immagini (backoffice, fase 8): il server legge da sé formato e misure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leggiImmagine, idMedia } from '../../services/api/src/media.js';
import { png, testaWebp, testaJpeg } from '../helpers/immagini.mjs';

test('formato e misure dai byte: PNG, WebP, JPEG; il resto no', async () => {
  assert.deepEqual(leggiImmagine(png(30, 20)), { mime: 'image/png', larghezza: 30, altezza: 20 });
  assert.deepEqual(leggiImmagine(testaWebp(1600, 900)), { mime: 'image/webp', larghezza: 1600, altezza: 900 });
  assert.deepEqual(leggiImmagine(testaJpeg(640, 480)), { mime: 'image/jpeg', larghezza: 640, altezza: 480 });
  assert.equal(leggiImmagine(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')), null, 'niente SVG');
  assert.equal(leggiImmagine(new TextEncoder().encode('GIF89a' + 'x'.repeat(40))), null);
  assert.equal(leggiImmagine(testaWebp(5000, 10)), null, 'troppo grande');
  assert.equal(leggiImmagine(new Uint8Array(10)), null);
  assert.match(await idMedia(png(2, 2)), /^[0-9a-f]{24}$/);
  assert.equal(await idMedia(png(2, 2)), await idMedia(png(2, 2)), 'stesso contenuto, stesso id');
});
