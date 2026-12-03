// Prove del framework dei giochi: ciclo di vita e rilascio delle risorse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLifecycle } from '../../apps/screen/src/framework/lifecycle.js';
import { createScope, createBus } from '../../apps/screen/src/framework/scope.js';

test('ciclo di vita: percorso completo hub → gioco → risultati → hub, e cambio di gioco solo passando dall\'hub', () => {
  const seen = [];
  const l = createLifecycle({ onChange: c => seen.push(c.state) });
  assert.ok(l.send('select', 'bowling'));
  assert.equal(l.send('select', 'golf'), false);                 // un gioco alla volta
  for (const ev of ['loaded', 'setup', 'start', 'pause', 'resume', 'finish', 'start', 'finish', 'exit']) assert.ok(l.send(ev), ev);
  assert.equal(l.game, 'bowling');
  assert.equal(l.send('select', 'golf'), false);                 // non prima che il gioco abbia rilasciato tutto
  assert.ok(l.send('done'));
  assert.equal(l.game, null);
  assert.ok(l.send('select', 'golf'));
  assert.deepEqual(seen, ['loading', 'title', 'setup', 'playing', 'paused', 'playing', 'results', 'playing', 'results', 'exiting', 'hub', 'loading']);
});

test('ciclo di vita: errore di caricamento recuperabile; eventi non ammessi rifiutati e registrati', () => {
  const l = createLifecycle();
  l.send('select', 'x'); l.send('fail');
  assert.equal(l.state, 'error');
  assert.equal(l.send('start'), false);
  assert.ok(l.send('exit') && l.send('done'));
  assert.equal(l.state, 'hub');
  assert.equal(l.history.filter(h => !h.ok).length, 1);
});

test('scope: all\'uscita non resta acceso niente (ascoltatori, timer, fotogrammi, sottoscrizioni, oggetti)', () => {
  const target = { n: 0, addEventListener(){ this.n++; }, removeEventListener(){ this.n--; } };
  let timersOn = 0, rafOn = 0, disposed = 0, ran = 0;
  const timers = { setTimeout: () => { timersOn++; return 1; }, clearTimeout: () => timersOn--, setInterval: () => { timersOn++; return 2; }, clearInterval: () => timersOn-- };
  const scope = createScope({ timers, raf: () => { rafOn++; return rafOn; }, caf: () => rafOn-- });
  const bus = createBus();
  scope.listen(target, 'keydown', () => {});
  scope.timeout(() => ran++, 10); scope.interval(() => ran++, 10);
  scope.frames(() => {});
  scope.sub(bus.on('frame', () => ran++));
  scope.own({ dispose: () => disposed++ });
  assert.deepEqual([target.n, timersOn, rafOn, bus.count()], [1, 2, 1, 1]);
  scope.dispose(); scope.dispose();
  assert.deepEqual([target.n, timersOn, rafOn, bus.count(), disposed], [0, 0, 0, 0, 1]);
  bus.emit('frame'); assert.equal(ran, 0);
  scope.sub(bus.on('frame', () => ran++));                        // registrato dopo la chiusura: annullato subito
  assert.equal(bus.count(), 0);
});
