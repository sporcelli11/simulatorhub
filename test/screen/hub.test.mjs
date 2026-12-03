// Prove dell'hub dello schermo: registro dei giochi e scelta del campo inclinando il telefono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, checkManifest, visibleGames, playable } from '../../apps/screen/src/sports/index.js';
import { createTiltMenu, rollDeg } from '../../apps/screen/src/hub/tilt-menu.js';

const G = 9.81, rad = d => d*Math.PI/180;
// telefono dritto ruotato di θ in senso orario (cima a destra): l'alto nel riferimento del dispositivo
const upright = deg => [-G*Math.sin(rad(deg)), G*Math.cos(rad(deg)), 0];

test('registro: i quattro giochi validi, laccio sempre «raccomandato», ordine dei campi da sinistra a destra', () => {
  assert.deepEqual(GAMES.map(g => g.id), ['golf', 'pickleball', 'table-tennis', 'bowling', 'prova']);
  assert.deepEqual(GAMES.filter(playable).map(g => g.id), ['table-tennis', 'bowling', 'prova']);
  for (const g of GAMES) assert.deepEqual(checkManifest(g), [], g.id);
  assert.deepEqual(checkManifest({ ...GAMES[0], safety: { strap: 'obbligatorio', spaceM: 1 } }), ['safety.strap']);
  assert.deepEqual(checkManifest({ ...GAMES[0], color: 'verde', stage: 'boh' }).sort(), ['color', 'stage']);
  assert.equal(visibleGames('').length, 4);
});

test('rollio: positivo con la cima a destra, nullo da dritto, assente con il telefono steso', () => {
  assert.ok(Math.abs(rollDeg(upright(30)) - 30) < 1e-9);
  assert.ok(Math.abs(rollDeg(upright(-40)) + 40) < 1e-9);
  assert.ok(Math.abs(rollDeg(upright(0))) < 1e-9);
  assert.equal(rollDeg([0, 1, 9.8]), null);              // steso sul tavolo
});

test('scelta inclinando: un passo per inclinazione tenuta, si riarma solo tornando al centro, niente scatti durante un colpo', () => {
  const moves = [];
  const m = createTiltMenu({ count: 4, index: 1, onMove: (i, s) => moves.push([i, s]) });
  let t = 0;
  const hold = (deg, ms, gyro = [0, 0, 0]) => { for (let e = 0; e <= ms; e += 16) m.feed({ t: t += 16, accelG: upright(deg), gyro }); };
  hold(35, 200); assert.deepEqual(moves, []);            // troppo breve
  hold(35, 400); assert.deepEqual(moves, [[2, 1]]);      // a destra: campo successivo
  hold(35, 1500); assert.deepEqual(moves, [[2, 1]]);     // resta inclinato: nessun altro passo
  hold(0, 100); hold(-35, 400); assert.deepEqual(moves, [[2, 1], [1, -1]]);
  hold(0, 100); hold(-35, 400, [0, 400, 0]); assert.equal(moves.length, 2);   // durante un colpo veloce: niente
  hold(0, 100); hold(-35, 400); hold(0, 100); hold(-35, 400); hold(0, 100); hold(-35, 400);
  assert.equal(m.index, 0);                              // fermo al primo campo, non oltre
});
