import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCalGuide } from '../../packages/platform/src/cal-guide.js';

const G = 9.81, rad = d => d*Math.PI/180;
const pose = (pitch, roll) => [-G*Math.sin(rad(roll))*Math.cos(rad(pitch)), G*Math.cos(rad(pitch))*Math.cos(rad(roll)), G*Math.sin(rad(pitch))];
function hold(g, t, pitch, roll, ms = 600){ for (let k = 0; k < ms/16; k++){ t += 16; g.feed(pose(pitch, roll), t); } return t; }

test('guida della calibrazione: avanza solo con il movimento giusto, nessun tempo che scorre', () => {
  const g = createCalGuide(); let t = 0;
  t = hold(g, t, 0, 0, 5000);
  assert.equal(g.state.step, 'avanti'); assert.equal(g.state.progress, 0);        // fermi: non avanza mai da solo
  t = hold(g, t, 14, 0);
  assert.ok(g.state.progress > .4 && g.state.progress < .6, 'a metà inclinazione la barra è a metà');
  t = hold(g, t, 0, 0);
  assert.ok(g.state.progress > .4, 'tornare indietro non toglie il progresso');
  t = hold(g, t, -35, 0); t = hold(g, t, 0, 0);
  assert.equal(g.state.step, 'avanti', 'il verso sbagliato non chiude il passo');
  t = hold(g, t, 35, 0);
  assert.equal(g.state.phase, 'back'); assert.equal(g.state.step, 'avanti');
  t = hold(g, t, 0, 0); assert.equal(g.state.step, 'indietro');
  t = hold(g, t, -35, 0); t = hold(g, t, 0, 0); assert.equal(g.state.step, 'destra');
  t = hold(g, t, 0, -35); t = hold(g, t, 0, 0); assert.equal(g.state.step, 'destra');
  t = hold(g, t, 0, 35); t = hold(g, t, 0, 0); assert.equal(g.state.step, 'sinistra');
  assert.ok(!g.done);
  t = hold(g, t, 0, -35); t = hold(g, t, 0, 0);
  assert.ok(g.done); assert.equal(g.state.total, 1);
});

test('guida della calibrazione: tempo fermo misurato per offrire un\'uscita', () => {
  const g = createCalGuide(); let t = 0;
  t = hold(g, t, 0, 0, 3000);
  assert.ok(g.idleMs() >= 2900);
  t = hold(g, t, 20, 0, 300);
  assert.ok(g.idleMs() < 400);
});
