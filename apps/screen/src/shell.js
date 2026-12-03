// Schermo · «shell»: tiene insieme l'hub (il centro sportivo) e i giochi. L'hub è un luogo in 3D da cui si sceglie un
// impianto; entrando, il framework carica il gioco, che prende tutto lo schermo e ha la sua identità. Un solo ciclo di
// vita (framework/lifecycle.js): niente gioco sopra un altro, e all'uscita il gioco rilascia tutto. docs/PRODOTTO.md.
import { visibleGames, playable, STAGE_TEXT } from './sports/index.js';
import { createLifecycle } from './framework/lifecycle.js';
import { createGameHost } from './framework/host.js';
import { createTiltMenu } from './hub/tilt-menu.js';

const $ = id => document.getElementById(id);
const LAST = 'simhub:last-game';

export async function startShell(app){
  const games = visibleGames(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const life = createLifecycle({ onChange: c => { document.body.dataset.life = c.state; app.bus.emit('life', c); onLife(c); } });
  document.body.dataset.life = 'hub';
  app.life = life;

  const platform = {
    bus: app.bus,
    players: () => app.players(),
    focus: () => app.focus,
    fb: (kind, code, text, haptic = []) => app.sendAll({ t: 'fb', kind, code, text: String(text).slice(0, 80), haptic }),
    phase: (p, game) => { app.game = game; app.sendAll(game ? { t: 'ph', p, game } : { t: 'ph', p }); },
  };
  const host = createGameHost({ stage: $('stage'), veil: $('veil'), lifecycle: life, platform });
  app.host = host;

  // ── impianto scelto ──
  let last = null; try { last = localStorage.getItem(LAST); } catch { /* */ }
  const first = Math.max(0, games.findIndex(g => g.id === last && playable(g)) >= 0 ? games.findIndex(g => g.id === last) : games.findIndex(playable));
  let hub3d = null, index = first, entering = false;
  const menu = createTiltMenu({ count: games.length, index, onMove: i => select(i) });

  function select(i, ms){
    index = Math.max(0, Math.min(games.length - 1, i));
    menu.index = index;
    const g = games[index], can = playable(g);
    document.documentElement.style.setProperty('--game', g.color);
    $('venue-name').textContent = g.name;
    $('venue-tag').textContent = g.tagline || '';
    $('venue-state').textContent = STAGE_TEXT[g.stage] || '';
    $('enter').hidden = !can;
    $('prev').disabled = index === 0; $('next').disabled = index === games.length - 1;
    hub3d?.select(index, ms);
    if (ms !== 0) host.audio.tone(can ? 620 : 420, .09, { type: 'triangle', gain: .25 });      // passo tra gli impianti
    app.game = null; app.venue = g.id;
    app.sendAll({ t: 'ph', p: 'menu', game: g.id });
    hint();
  }
  function hint(){
    const g = games[index], can = playable(g), phone = app.players().some(p => p.id === app.focus && p.ready);
    $('hub-hint').textContent = !can ? 'Questo impianto apre presto. Gli altri li trovi qui accanto.'
      : phone ? 'Inclina il telefono per spostarti, fai un colpo per entrare.' : 'Frecce e Invio, oppure un clic. Con il telefono collegato scegli inclinandolo.';
  }
  async function enter(){
    const g = games[index];
    if (entering || life.state !== 'hub' || !playable(g)) return;
    entering = true;
    try { localStorage.setItem(LAST, g.id); } catch { /* */ }
    host.audio.tune([[523, .08], [784, .16]], { gain: .3 });
    await hub3d?.dive();
    hub3d?.setVisible(false);
    await host.launch(g);
    entering = false;
  }
  function onLife(c){
    if (c.state === 'hub'){ hub3d?.setVisible(true); hub3d?.back(); select(index, 0); renderChips(); }
  }
  app.exitGame = () => host.exit();

  // ── comandi dell'hub: clic, tastiera, telefono ──
  $('prev').addEventListener('click', () => select(index - 1));
  $('next').addEventListener('click', () => select(index + 1));
  $('enter').addEventListener('click', enter);
  $('hub-canvas').addEventListener('click', e => { if (life.state !== 'hub' || !hub3d) return; const i = hub3d.pick(e.clientX, e.clientY); if (i === index) enter(); else if (i >= 0) select(i); });
  document.addEventListener('keydown', e => {
    if (life.state !== 'hub' || app.toolsOpen() || e.target.closest?.('input, textarea')) return;
    if (e.key === 'ArrowRight') select(index + 1);
    else if (e.key === 'ArrowLeft') select(index - 1);
    else if (e.key === 'Enter' && !e.target.closest?.('button')) enter();
  });
  let lastSwing = -1e9;
  const hubInput = id => life.state === 'hub' && !app.toolsOpen() && !app.recorder && id === app.focus && app.players().find(p => p.id === id)?.ready;
  app.bus.on('frame', (id, f) => { if (hubInput(id)) menu.feed(f); });
  app.bus.on('cand', (id, c, t) => { if (c.phase === 'peak' && hubInput(id) && t - lastSwing > 1500){ lastSwing = t; enter(); } });
  app.bus.on('hello', s => { s.rtc?.sendCtl({ t: 'ph', p: 'menu', game: app.game || games[index].id }); });

  // ── telefoni: chip in alto, QR grande finché non c'è nessuno ──
  const STATE = { pairing: 'si collega…', connected: 'collegato', calibrating: 'calibra il telefono', ready: 'pronto', lost: 'collegamento perso' };
  let pairWanted = null;       // scelta esplicita di chi usa lo schermo (null = automatico)
  function renderChips(){
    const ps = app.players();
    const html = ps.map(p => `<button type="button" class="chip${p.id === app.focus ? ' focus' : ''}" data-seat="${p.id}" data-state="${p.state}" aria-pressed="${p.id === app.focus}">Giocatore ${p.id.slice(1)}<span>${STATE[p.state] || p.state}</span></button>`).join('');
    if ($('seat-chips').innerHTML !== html) $('seat-chips').innerHTML = html;
    const open = pairWanted ?? ps.length === 0;
    $('pair').hidden = !open;
    $('pair-toggle').setAttribute('aria-expanded', String(open));
    $('pair-toggle').textContent = open && ps.length ? 'Nascondi il codice' : ps.length ? 'Aggiungi un telefono' : 'Collega un telefono';
    $('pair-toggle').hidden = ps.length === 0;
    if (life.state === 'hub') hint();
  }
  $('pair-toggle').addEventListener('click', () => { pairWanted = $('pair').hidden; renderChips(); });
  $('seat-chips').addEventListener('click', e => { const id = e.target.closest('.chip')?.dataset.seat; if (id){ app.focus = id; renderChips(); } });
  app.bus.on('seats', () => { if (app.players().length && pairWanted === true && app.players().every(p => p.ready)) pairWanted = null; renderChips(); });
  // suoni: un pulsante solo, vale per l'hub e per i giochi
  const mute = $('mute');
  const paintMute = () => { mute.textContent = host.audio.muted ? 'Suoni spenti' : 'Suoni accesi'; mute.setAttribute('aria-pressed', String(!host.audio.muted)); };
  mute.addEventListener('click', () => { host.audio.setMuted(!host.audio.muted); paintMute(); });
  paintMute();
  renderChips();
  select(index, 0);

  // ── il centro sportivo (three.js caricato a parte: QR e testi compaiono subito) ──
  try {
    const { createHub3d } = await import('./hub/hub3d.js');
    hub3d = createHub3d({ canvas: $('hub-canvas'), games, reducedMotion: reduced });
    addEventListener('resize', () => hub3d.resize());
    document.body.classList.add('hub-ready');
    setTimeout(() => hub3d.select(index, reduced ? 0 : 1600), reduced ? 0 : 500);       // arrivo: dall'alto all'impianto
    if (life.state !== 'hub') hub3d.setVisible(false);
  } catch (e){
    console.error('centro sportivo 3D non disponibile', e);
    document.body.classList.add('hub-flat');             // senza WebGL l'hub resta usabile: nomi, frecce, «Entra»
  }
}
