// Bowling · primo gioco di SimulatorHub. Questo modulo lega ciclo di vita (ctx.life), ingressi (telefono, tastiera,
// mouse), fisica a passo fisso, scena 3D e schermate. Lo stato della partita vive qui; lo stato del gioco (titolo,
// preparazione, partita, pausa, risultati) è quello della piattaforma: le schermate seguono ctx.life.state.
import './bowling.css';
import { createFixedLoop } from '../../shared/loop.js';
import { seedFrom } from '../../shared/rng.js';
import { createTiltMenu } from '../../hub/tilt-menu.js';
import { scoreGame, nextRoll } from './sim/scoring.js';
import { createLaneSim, predictPath, LANE } from './sim/physics.js';
import { createThrowInput, THROW } from './input/throw.js';
import { createScene } from './scene.js';
import { createUi, MODES } from './ui.js';

const T = Object.freeze({
  introS: 1.6,        // dall'ingresso in pista al primo tiro
  armS: .45,          // dopo l'arrivo in mira, prima di accettare uno swing (coda del gesto precedente)
  resumeArmS: .8,     // dopo una pausa
  showS: 1.9, strikeS: 2.6, resetS: .75,
  menuGuardMs: 800,   // uno swing conferma un menu solo dopo tanto dalla comparsa della schermata
  resultsGuardMs: 2500,
  aimKeySpeed: .5,    // m/s con le frecce
});
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const now = () => performance.now();

export default {
  async create(ctx){
    const { scope } = ctx;
    let disposed = false, exiting = false;
    scope.defer(() => { disposed = true; });
    const act = name => actions[name]?.();
    const ui = createUi({ el: ctx.el, scope, act });
    const reducedMotion = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let scene = null;
    try { scene = createScene({ canvas: ui.canvas, scope, reducedMotion }); }
    catch (e){ console.warn('bowling: scena 3D non disponibile', e); ui.showFail(); }
    const fit = () => scene?.resize(ctx.el.clientWidth || innerWidth, ctx.el.clientHeight || innerHeight);
    scope.listen(window, 'resize', fit); fit();

    const throwIn = createThrowInput();
    const tilt = createTiltMenu({ count: 99, index: 49, onMove: (i, s) => { tilt.index = 49; ui.move(s); } });
    let mode = 'full', match = null, sim = createLaneSim({ seed: 1 }), play = null, games = 0;
    let shown = null, ownPause = false, screenSince = now(), trial = null, alpha = 0, pathKey = '', path = null, meterKey = '';
    const phoneOn = () => ctx.focus() != null;
    const scored = () => match && match.mode !== 'training';
    const kbSpeed = () => THROW.minSpeed + (THROW.maxSpeed - THROW.minSpeed)*play.power;

    // ---------- schermate: seguono lo stato della piattaforma ----------
    function sync(){
      if (disposed) return;
      const s = ctx.life.state, st = s === 'loading' || s === 'hub' ? 'title' : s;
      if (st === shown) return;
      const from = shown; shown = st; screenSince = now(); tilt.reset();
      if (st === 'title') enterTitle();
      else if (st === 'setup') enterSetup();
      else if (st === 'playing') { if (from === 'paused' && play) resumePlay(); else beginMatch(); }
      else if (st === 'paused') enterPause();
      else if (st === 'results') enterResults();
    }
    const go = ev => { ctx.life[ev](); sync(); };
    const actions = {
      full: () => { mode = 'full'; go('setup'); },
      quick: () => { mode = 'quick'; go('setup'); },
      training: () => { mode = 'training'; go('setup'); },
      begin: () => go('start'),
      again: () => go('start'),
      menu: () => go('menu'),
      resume: () => go('resume'),
      pause: () => { if (ctx.life.state === 'playing'){ ownPause = true; go('pause'); ownPause = false; } },
      exit: () => { if (!exiting){ exiting = true; Promise.resolve(ctx.life.exit()).then(ok => { if (ok === false) exiting = false; }, () => { exiting = false; }); } },
    };

    function enterTitle(){
      match = null; play = null; sim = createLaneSim({ seed: 1 }); throwIn.reset();
      ui.setBest(ctx.store.get('best', null));
      ui.show('title'); scene?.cut(); ctx.phase('menu');
      ctx.phone('Bowling: inclina per scorrere, uno swing per scegliere', [], 'hint');
    }
    function refreshSetup(){
      const phone = phoneOn();
      ui.setSetup({ mode, phone, trialOk: !!trial,
        trialText: !phone ? 'Nessun telefono collegato: si gioca con mouse e tastiera.'
          : trial ? `Letto: tiro da ${trial} km/h. Quando vuoi, inizia.` : 'Fai uno swing di prova: braccio indietro, poi avanti. Puoi anche iniziare subito.' });
    }
    function enterSetup(){
      trial = null; refreshSetup(); ui.show('setup'); ctx.phase('menu');
      ctx.phone('Fai uno swing di prova, il telefono resta in mano', [], 'hint');
    }
    scope.interval(() => { if (shown === 'setup') refreshSetup(); }, 500);

    function showBoard(){
      if (scored()){
        const n = nextRoll(match.rolls, match.frames);
        ui.setScore(scoreGame(match.rolls, match.frames), n.over ? -1 : n.frame);
        ui.setMode(`${MODES[match.mode].name} · frame ${n.frame + 1} di ${match.frames}`);
      } else { ui.setScore(null); ui.setMode(`Allenamento · tiro ${match.throws + 1}`); }
      ui.setRack(sim.standing());
    }
    function beginMatch(){
      games++;
      match = { mode, frames: MODES[mode].frames, rolls: [], throws: 0, seed: seedFrom(`${Date.now()}:${games}`) };
      sim = createLaneSim({ seed: match.seed });
      throwIn.reset();
      play = { phase: 'intro', timer: T.introS, readyIn: 0, aimX: 0, power: .5, hook: 0, left: false, right: false, fresh: true, next: null };
      loop.resetClock(); pathKey = meterKey = '';
      ui.show(null, { hud: true }); showBoard();
      ui.announce(MODES[mode].name, scored() ? 'Frame 1' : 'Tira quando vuoi');
      ui.setHint('');
      scene?.cut(); ctx.phase('aim');
    }
    function toAim(){
      play.phase = 'aim'; play.readyIn = T.armS; throwIn.aim = play.aimX;
      ui.announce('');
      ui.setHint(phoneOn() ? 'Inclina il telefono per mirare, poi fai il pendolo per tirare.' : 'Frecce: mira e forza · A e D: effetto · Spazio o clic: tira');
      ctx.phase('aim'); ctx.phone('Mira inclinando, poi tira con il pendolo', [], 'hint');
    }
    function release({ speed, hook }){
      if (!play || play.phase !== 'aim' || play.readyIn > 0 || shown !== 'playing') return false;
      throwIn.disarm();
      if (!sim.release({ x: play.aimX, speed, hook })) return false;
      play.phase = 'rolling'; match.throws++;
      const kmh = Math.round(speed*3.6);
      ui.announce(''); ui.setHint(`Tiro da ${kmh} km/h${hook ? (hook < 0 ? ', effetto a sinistra' : ', effetto a destra') : ''}`);
      ctx.phase('play'); ctx.phone(`Tiro da ${kmh} km/h`, [30], 'confirm');
      // rotolio sulla pista: rumore basso, lungo quanto la corsa (18 m alla velocità del tiro)
      ctx.audio?.noise(Math.min(3.2, 18/speed), { gain: .35, freq: 140 + speed*14, q: .7, type: 'lowpass' });
      return true;
    }
    function settled(){
      const res = sim.result(), n = res.knocked.length, left = res.standing.length;
      let big, small, haptic = [];
      if (play.fresh && n === 10){ big = 'Strike'; small = 'Tutti giù al primo tiro'; haptic = [60, 40, 140]; }
      else if (!play.fresh && left === 0 && n > 0){ big = 'Spare'; small = 'Chiuso al secondo tiro'; haptic = [50, 40, 50]; }
      else if (res.gutter){ big = 'Canale'; small = 'Nessun birillo'; }
      else { big = n === 0 ? 'Nessun birillo' : n === 1 ? '1 birillo' : `${n} birilli`; small = left ? (left === 1 ? 'Ne resta 1' : `Ne restano ${left}`) : ''; }
      if (scored()){ match.rolls.push(n); play.next = nextRoll(match.rolls, match.frames); }
      else play.next = { over: false, fresh: true };
      ui.announce(big, small); ui.setRack(res.standing);
      if (scored()) ui.setScore(scoreGame(match.rolls, match.frames), play.next.over ? -1 : play.next.frame);
      ctx.phone(big, haptic, haptic.length ? 'confirm' : 'status');
      const a = ctx.audio;
      if (a){
        if (n) for (let k = 0; k < Math.min(6, n); k++) a.noise(.09, { gain: .5, freq: 1700 + k*230, q: 3, delay: k*.035 });   // birilli che cadono
        if (big === 'Strike') a.tune([[523, .1], [659, .1], [784, .1], [1047, .28]], { gain: .35 });
        else if (big === 'Spare') a.tune([[523, .1], [784, .22]], { gain: .3 });
        else if (res.gutter) a.tone(180, .35, { type: 'sawtooth', gain: .18, slideTo: 90 });
      }
      play.phase = 'show'; play.timer = big === 'Strike' ? T.strikeS : T.showS;
    }
    function afterShow(){
      if (play.next.over){ finishMatch(); return; }
      if (play.next.fresh) sim.rack(); else sim.clearFallen();
      play.fresh = play.next.fresh; play.phase = 'reset'; play.timer = T.resetS;
      showBoard(); ui.announce('');
    }
    function finishMatch(){
      const score = scoreGame(match.rolls, match.frames), best = ctx.store.get('best', null) || {}, old = best[match.mode];
      match.final = { score, isBest: old == null || score.total > old, best: old == null ? score.total : Math.max(old, score.total) };
      if (match.final.isBest) ctx.store.set('best', { ...best, [match.mode]: score.total });
      go('finish');
    }
    function enterResults(){
      if (!match?.final){ go('menu'); return; }
      ui.setResults({ mode: match.mode, ...match.final });
      ui.show('results'); scene?.cut(); ctx.phase('over');
      ctx.phone(`Partita finita: ${match.final.score.total} punti`, [40], 'status');
      ctx.audio?.tune([[392, .12], [523, .12], [659, .12], [784, .3]], { gain: .3 });
    }
    function enterPause(){
      throwIn.disarm();
      if (play){ play.left = play.right = false; }
      ui.setPause({ platform: !ownPause });
      ui.show('pause', { hud: true }); ctx.phase('pause');
      ctx.phone('Pausa', [], 'status');
    }
    function resumePlay(){
      loop.resetClock();
      if (play.phase === 'aim') play.readyIn = Math.max(play.readyIn, T.resumeArmS);
      ui.show(null, { hud: true }); ctx.phase(play.phase === 'aim' ? 'aim' : 'play');
    }

    // ---------- simulazione a passo fisso: avanza solo in partita ----------
    function step(dtMs){
      if (!play) return;
      const dt = dtMs/1000;
      if (play.phase === 'aim'){
        if (play.readyIn > 0){ play.readyIn -= dt; if (play.readyIn <= 0) throwIn.arm(); }
        const d = (play.right ? 1 : 0) - (play.left ? 1 : 0);
        if (d){ play.aimX = clamp(play.aimX + d*T.aimKeySpeed*dt, -THROW.aimMaxX, THROW.aimMaxX); throwIn.aim = play.aimX; }
      } else if (play.phase === 'rolling'){
        sim.step();
        if (sim.phase === 'done') settled();
      } else {
        play.timer -= dt;
        if (play.timer <= 0){ if (play.phase === 'show') afterShow(); else toAim(); }
      }
    }
    const loop = createFixedLoop({ step, render: a => { alpha = a; }, stepMs: LANE.stepS*1000 });

    scope.frames(t => {
      if (shown === 'playing') loop.tick(t); else alpha = 0;
      const inGame = (shown === 'playing' || shown === 'paused') && play;
      const view = { mode: 'beauty', aimX: 0, hook: 0, path: null };
      if (inGame){
        view.mode = play.phase === 'rolling' ? 'roll' : play.phase === 'show' ? 'pins' : 'aim';
        view.aimX = play.aimX;
        const phone = phoneOn();
        if (view.mode === 'aim'){
          view.hook = phone ? 0 : play.hook;
          const key = `${play.aimX.toFixed(3)}|${view.hook}|${phone ? 7 : play.power}`;
          if (key !== pathKey){ pathKey = key; path = predictPath({ x: play.aimX, speed: phone ? 7 : kbSpeed(), hook: view.hook }, 1); }
          view.path = path;
        }
        const mk = phone ? 'phone' : `${play.power}|${play.hook}`;
        if (mk !== meterKey){ meterKey = mk; ui.setMeters({ show: !phone, power: play.power, hook: play.hook, kmh: Math.round(kbSpeed()*3.6) }); }
      }
      scene?.render(t, sim, view, alpha);
    });

    // ---------- telefono ----------
    const mine = seat => { const f = ctx.focus(); return f == null || seat === f; };
    ctx.on('frame', (seat, f) => {
      if (disposed || !mine(seat) || !f) return;
      if (ui.screen){ throwIn.feed(f, false); tilt.feed(f); return; }
      if (shown !== 'playing' || !play) return;
      const aiming = play.phase === 'aim', before = throwIn.aim;
      throwIn.feed(f, aiming);
      if (aiming && throwIn.aim !== before) play.aimX = throwIn.aim;
    });
    let pendingSwing = false;
    ctx.on('cand', (seat, c) => {
      if (disposed || !mine(seat) || c?.kind !== 'angular-peak' || c.phase !== 'peak') return;
      if (ui.screen){
        if (now() - screenSince < (shown === 'results' ? T.resultsGuardMs : T.menuGuardMs)) return;
        if (shown === 'setup' && !trial && Number.isFinite(c.data?.peakDps)){
          throwIn.arm(); const r = throwIn.release(c); throwIn.disarm();
          if (r){ trial = r.kmh; refreshSetup(); screenSince = now(); ctx.phone(`Letto: tiro da ${trial} km/h`, [30], 'confirm'); }
          return;
        }
        ui.confirm();
        return;
      }
      if (shown !== 'playing' || !play || play.phase !== 'aim') return;       // fuori dalla mira (birilli in posa, palla in corsa) lo swing non conta
      // si aspetta l'accompagnamento del braccio (la rotazione del polso continua dopo il picco), poi parte la palla
      if (pendingSwing) return;
      pendingSwing = true;
      ctx.scope.timeout(() => {
        pendingSwing = false;
        if (shown !== 'playing' || !play || play.phase !== 'aim') return;
        const r = throwIn.release(c);
        if (r){ release({ speed: r.speed, hook: r.hook }); ui.setHint(`Tiro da ${r.kmh} km/h, polso ruotato di ${Math.abs(Math.round(r.twistDeg))}°${r.hook ? (r.hook < 0 ? ': effetto a sinistra' : ': effetto a destra') : ': dritto'}`); }
      }, THROW.twistAfterMs + 20);
    });
    ctx.on('life', () => sync());

    // ---------- tastiera e mouse ----------
    const keyRelease = () => release({ speed: kbSpeed(), hook: play.hook });
    scope.listen(window, 'keydown', e => {
      if (disposed || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (shown === 'playing' && play){
        let used = true;
        if (k === 'Escape' || k === 'p') actions.pause();
        else if (k === 'ArrowLeft') play.left = true;
        else if (k === 'ArrowRight') play.right = true;
        else if (k === 'ArrowUp' || k === 'w') play.power = clamp(Math.round((play.power + .1)*10)/10, 0, 1);
        else if (k === 'ArrowDown' || k === 's') play.power = clamp(Math.round((play.power - .1)*10)/10, 0, 1);
        else if (k === 'a') play.hook = clamp(play.hook - .25, -1, 1);
        else if (k === 'd') play.hook = clamp(play.hook + .25, -1, 1);
        else if (k === ' ' || k === 'Enter'){ if (!e.repeat) keyRelease(); }
        else used = false;
        if (used) e.preventDefault();
        return;
      }
      if (shown === 'paused' && (k === 'Escape' || k === 'p')){ e.preventDefault(); actions.resume(); return; }
      if (k === 'Escape' && (shown === 'setup' || shown === 'results')){ e.preventDefault(); actions.menu(); return; }
      if (k === 'ArrowUp' || k === 'ArrowLeft'){ e.preventDefault(); ui.move(-1); }
      else if (k === 'ArrowDown' || k === 'ArrowRight'){ e.preventDefault(); ui.move(1); }
    });
    scope.listen(window, 'keyup', e => {
      if (!play) return;
      if (e.key === 'ArrowLeft') play.left = false; else if (e.key === 'ArrowRight') play.right = false;
    });
    scope.listen(window, 'blur', () => { if (play) play.left = play.right = false; });
    scope.listen(ui.canvas, 'pointermove', e => {
      if (shown !== 'playing' || play?.phase !== 'aim' || e.pointerType === 'touch') return;
      const r = ui.canvas.getBoundingClientRect();
      play.aimX = clamp(((e.clientX - r.left)/r.width - .5)*2.4*THROW.aimMaxX, -THROW.aimMaxX, THROW.aimMaxX);
      throwIn.aim = play.aimX;
    });
    scope.listen(ui.canvas, 'pointerdown', e => { if (shown === 'playing' && play && e.button === 0) keyRelease(); });
    scope.listen(ui.canvas, 'wheel', e => {
      if (shown !== 'playing' || !play) return;
      e.preventDefault();
      play.power = clamp(Math.round((play.power - Math.sign(e.deltaY)*.1)*10)/10, 0, 1);
    }, { passive: false });

    sync();
    return {
      dispose(){ disposed = true; },
      /** per le prove nel browser: stato leggibile, nessun comando */
      get debug(){ return { shown, phase: play?.phase ?? null, aimX: play?.aimX ?? 0, rolls: match ? [...match.rolls] : [], throws: match?.throws ?? 0, standing: sim.standing(), ball: sim.ball ? { ...sim.ball } : null, ready: !!play && play.phase === 'aim' && play.readyIn <= 0 }; },
    };
  },
};
