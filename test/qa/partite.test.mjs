// Partite intere simulate (tools/qa/simula.mjs): poche per gioco, così `npm test` resta veloce. Il giro grande è
// `npm run qa:partite -- --partite 300` (rapporto in docs/qa/partite-simulate.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { simula, postiAmmessi, variantiACaso } from '../../tools/qa/simula.mjs';
import { createRng } from '../../packages/engine/src/rng.js';
import { resolveOptions } from '../../packages/engine/src/match.js';

for (const gioco of Object.keys(GAMES)){
  test(`partite simulate: ${gioco}, 6 partite con disturbi (mosse doppie, rotte, fuori turno, riconnessioni) finiscono sane`, async () => {
    for (let i = 0; i < 6; i++){
      const x = await simula({ gioco, seme: `prova-${i}` });
      assert.deepEqual(x.difetti, [], `${gioco} seme prova-${i} in ${x.posti} ${JSON.stringify(x.opzioni)}`);
      assert.ok(x.partite >= 1, 'almeno una partita finita');
    }
  });
}

test('partite simulate: lo stesso seme dà la stessa partita', async () => {
  const a = await simula({ gioco: 'briscola', seme: 'uguale' }), b = await simula({ gioco: 'briscola', seme: 'uguale' });
  assert.deepEqual(a, b);
  const c = await simula({ gioco: 'briscola', seme: 'diverso' });
  assert.notDeepEqual([a.mosse, a.esito], [c.mosse, c.esito]);
});

test('partite simulate: le varianti a caso sono sempre varianti che il gioco accetta', () => {
  const r = createRng('3'.repeat(32));
  for (const [id, g] of Object.entries(GAMES)) for (const n of postiAmmessi(g.rules)) for (let k = 0; k < 30; k++){
    assert.doesNotThrow(() => resolveOptions(g.rules, variantiACaso(g.rules, n, r)), id);
  }
});

test('partite simulate: il simulatore vede un gioco che si ferma e uno che accetta una mossa fuori turno', async () => {
  // un gioco finto che dopo tre mosse non dà più mosse a nessuno e non finisce
  const base = GAMES.briscola;
  const fermo = { ...base, bot: null, rules: { ...base.rules, legal: (s, seat) => ((s.__n || 0) >= 3 ? [] : base.rules.legal(s, seat)), apply: (s, seat, a) => ({ ...base.rules.apply(s, seat, a), __n: (s.__n || 0) + 1 }) } };
  const x = await simula({ gioco: 'briscola', seme: 'fermo', posti: 2, opzioni: {}, disturbi: false, games: { ...GAMES, briscola: fermo } });
  assert.ok(x.difetti.some((d) => d.tipo === 'ferma'), JSON.stringify(x.difetti));
  // un gioco finto che non finisce mai
  const eterno = { ...base, bot: null, rules: { ...base.rules, status: (s) => ({ over: false, turn: 0 }), legal: (s, seat) => (seat === 0 ? [{ type: 'gira' }] : []), apply: (s) => ({ ...s, k: (s.k || 0) + 1 }) } };
  const y = await simula({ gioco: 'briscola', seme: 'eterno', posti: 2, opzioni: {}, disturbi: false, tetto: 300, games: { ...GAMES, briscola: eterno } });
  assert.ok(y.difetti.some((d) => d.tipo === 'infinita'), JSON.stringify(y.difetti));
});
