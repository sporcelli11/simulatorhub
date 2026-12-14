// Il tondo della TV e il foglio «La TV» (richiesta dell'utente del 14/12, dopo la prova con il Chromecast): con la TV
// collegata il telefono può scollegarla o riportare il tavolo alla scelta del gioco (la TV rimostra il QR).
import test from 'node:test';
import assert from 'node:assert/strict';
import { foglioTvHTML } from '../../apps/hub/src/menu-tavolo.js';
import { tondoTv } from '../../apps/hub/src/partita.js';

const st = ({ capo = true, phase = 'partita', tv = 1 } = {}) => ({ me: { id: 'a', capo, seat: 0 }, table: { phase, tv, game: 'cucu', members: [] } });

test('foglio «La TV»: il capotavola in partita torna alla scelta del gioco; chi trasmette scollega', () => {
  const h = foglioTvHTML({ st: st(), air: true });
  assert.match(h, /data-act="tv-salotto"[^>]*>[\s\S]*Torna alla scelta del gioco/);
  assert.match(h, /data-act="ferma-tv"[^>]*>[\s\S]*Scollega la TV/);
  assert.match(h, /id="foglio-tv-titolo"/);
});

test('foglio «La TV»: ognuno vede solo quello che può fare', () => {
  const altro = foglioTvHTML({ st: st({ capo: false }), air: true });
  assert.doesNotMatch(altro, /tv-salotto/, 'solo il capotavola sceglie il gioco');
  assert.match(altro, /ferma-tv/);
  const capoSenzaTrasmettere = foglioTvHTML({ st: st(), air: false });
  assert.match(capoSenzaTrasmettere, /tv-salotto/);
  assert.doesNotMatch(capoSenzaTrasmettere, /ferma-tv/, 'scollega solo chi trasmette');
  assert.doesNotMatch(foglioTvHTML({ st: st({ phase: 'salotto' }), air: true }), /tv-salotto/, 'nel salotto la scelta c’è già');
  assert.match(foglioTvHTML({ st: st({ phase: 'fine' }), air: false }), /tv-salotto/, 'a fine partita si torna alla scelta');
});

test('il tondo della TV: al capotavola con la TV collegata, fuori dal salotto; a nessuno senza TV', () => {
  const r = { code: 'ABCDE' };
  assert.match(tondoTv(r, st()), /class="tel-menu tel-tv"[^>]*data-act="foglio-tv"/);
  assert.match(tondoTv(r, st()), /aria-label="TV collegata: scollega o torna alla scelta del gioco"/);
  assert.equal(tondoTv(r, st({ tv: 0 })), '', 'senza TV niente tondo');
  assert.equal(tondoTv(r, st({ capo: false })), '', 'chi non è capotavola e non trasmette non ha niente da fare');
  assert.equal(tondoTv(r, st({ phase: 'salotto' })), '');
});
