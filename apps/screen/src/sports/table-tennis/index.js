// Tennis tavolo · secondo gioco di SimulatorHub. Questo modulo lega ciclo di vita (ctx.life), ingressi (telefono,
// tastiera, mouse), scambio a passo fisso, scena 3D e schermate. Lo stato della partita vive qui; lo stato del gioco
// (titolo, preparazione, partita, pausa, risultati) è quello della piattaforma: le schermate seguono ctx.life.state.
// Chi gioca non si sposta: la racchetta va da sola sulla pallina. Conta QUANDO si fa lo swing (direzione) e QUANTO è
// deciso (profondità). Soglie in input/swing.js: da tarare con il telefono vero (L2).
import './table-tennis.css';
import { createFixedLoop } from '../../shared/loop.js';
import { createRng, seedFrom } from '../../shared/rng.js';
import { createPointsMatch } from '../../shared/points.js';
import { createTiltMenu } from '../../hub/tilt-menu.js';
import { STEP_S } from './sim/physics.js';
import { createRally, reasonText, REASON_WORD, RALLY } from './sim/rally.js';
import { createCpu, LEVELS, LEVEL_IDS } from './sim/cpu.js';
import { WINDOW, SWING, DIR_TEXT, strengthText, createSwingInput } from './input/swing.js';
import { createScene } from './scene.js';
import { createUi, MODES } from './ui.js';

const T = Object.freeze({
  introS: 1.3,          // dall'ingresso in campo al primo servizio
  pointS: 1.7,          // chiamata del punto
  gameS: 2.6,           // chiamata del game
  feedS: .75,           // allenamento: tra una pallina e l'altra
  menuGuardMs: 800,     // uno swing conferma un menu solo dopo tanto dalla comparsa della schermata
  resultsGuardMs: 2500,
  resumeHoldMs: 900,    // dopo una pausa il gioco riparte dopo un attimo, per rimettersi in posizione
  keySpin: .45,
});
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const now = () => performance.now();
const REST = Object.freeze({ x: 0, y: -1.55, z: .26 });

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
    catch (e){ console.warn('tennis tavolo: scena 3D non disponibile', e); ui.showFail(); }
    const fit = () => scene?.resize(ctx.el.clientWidth || innerWidth, ctx.el.clientHeight || innerHeight);
    scope.listen(window, 'resize', fit); fit();

    const swingIn = createSwingInput();
    const tilt = createTiltMenu({ count: 99, index: 49, onMove: (i, s) => { tilt.index = 49; if (ui.move(s)) sfx.tick(); } });
    let mode = 'match', level = LEVEL_IDS.includes(ctx.store.get('level', 'facile')) ? ctx.store.get('level', 'facile') : 'facile';
    let match = null, play = null, plays = 0;
    let shown = null, ownPause = false, screenSince = now(), trial = null, holdUntil = 0, needReset = false;
    let frameWall = now(), alpha = 0, powerKey = '', lastOver = null, lastSwing = null;
    const phoneOn = () => ctx.focus() != null;
    const training = () => match?.mode === 'training';
    const records = () => ({ wins: {}, longest: 0, streak: 0, ...(ctx.store.get('records', null) || {}) });

    // ---------- suoni del gioco: legno, tavolo, rete, punto, fine ----------
    const a = ctx.audio;
    const sfx = {
      bat: side => { a?.tone(side ? 620 : 860, .06, { type: 'triangle', gain: .5, slideTo: side ? 410 : 560 }); a?.noise(.03, { gain: .3, freq: 2600, q: 1.2 }); },
      table: () => { a?.tone(1500, .035, { gain: .28, slideTo: 1080 }); a?.noise(.02, { gain: .16, freq: 4200, type: 'highpass' }); },
      net: () => { a?.noise(.16, { gain: .32, freq: 520, q: .8, type: 'lowpass' }); a?.tone(160, .12, { type: 'triangle', gain: .18, slideTo: 105 }); },
      whiff: () => a?.noise(.09, { gain: .14, freq: 900, q: .6 }),
      won: () => a?.tune([[660, .08], [990, .16]], { type: 'triangle', gain: .28 }),
      lost: () => a?.tune([[392, .1], [294, .2]], { type: 'sine', gain: .28 }),
      game: () => a?.tune([[523, .09], [784, .09], [1047, .2]], { type: 'triangle', gain: .3 }),
      endWon: () => a?.tune([[523, .1], [659, .1], [784, .1], [659, .1], [1047, .32]], { type: 'triangle', gain: .32 }),
      endLost: () => a?.tune([[440, .14], [392, .14], [330, .32]], { type: 'sine', gain: .3 }),
      tick: () => a?.tone(900, .03, { gain: .1 }),
    };

    // ---------- schermate: seguono lo stato della piattaforma ----------
    function sync(){
      if (disposed) return;
      const s = ctx.life.state, st = s === 'loading' || s === 'hub' ? 'title' : s;
      if (st === shown || st === 'exiting' || st === 'error') return;
      const from = shown; shown = st; screenSince = now(); tilt.reset();
      if (st === 'title') enterTitle();
      else if (st === 'setup') enterSetup();
      else if (st === 'playing') { if (from === 'paused' && play) resumePlay(); else beginMatch(); }
      else if (st === 'paused') enterPause();
      else if (st === 'results') enterResults();
    }
    const go = ev => { ctx.life[ev](); sync(); };
    const pick = m => () => { mode = m; go('setup'); };
    const actions = {
      match: pick('match'), short: pick('short'), training: pick('training'),
      level: () => { level = LEVEL_IDS[(LEVEL_IDS.indexOf(level) + 1) % LEVEL_IDS.length]; ctx.store.set('level', level); ui.setLevel(level); sfx.tick(); screenSince = now() - T.menuGuardMs + 350; },
      begin: () => go('start'),
      again: () => go('start'),
      menu: () => go('menu'),
      resume: () => go('resume'),
      pause: () => { if (ctx.life.state === 'playing'){ ownPause = true; go('pause'); ownPause = false; } },
      exit: () => { if (!exiting){ exiting = true; Promise.resolve(ctx.life.exit()).then(ok => { if (ok === false) exiting = false; }, () => { exiting = false; }); } },
    };

    function enterTitle(){
      match = null; play = null; swingIn.reset();
      ui.setRecords(records()); ui.setLevel(level);
      ui.show('title', { focus: Math.max(0, Object.keys(MODES).indexOf(mode)) }); scene?.cut(); ctx.phase('menu');
      ctx.phone('Tennis tavolo: inclina per scorrere, uno swing per scegliere', [], 'hint');
    }
    function refreshSetup(){
      const phone = phoneOn();
      ui.setSetup({ mode, level, phone, trialOk: !!trial,
        trialText: !phone ? 'Nessun telefono collegato: si gioca con mouse e tastiera.'
          : trial ? `Swing letto: colpo ${trial}. Quando vuoi, inizia.` : 'Fai uno swing di prova, come un colpo di polso. Puoi anche iniziare subito.' });
    }
    function enterSetup(){
      trial = null; refreshSetup(); ui.show('setup'); ctx.phase('menu');
      ctx.phone('Fai uno swing di prova: il telefono resta in mano', [], 'hint');
    }
    scope.interval(() => { if (shown === 'setup') refreshSetup(); }, 500);

    function showBoard(){
      if (training()) ui.setBoard({ training: true, streak: match.streak, best: match.best });
      else { const s = match.pm.state; ui.setBoard({ points: s.points, games: s.games, serverSide: s.serverSide, deuce: s.deuce, level: match.level, gamesTotal: MODES[match.mode].games }); }
    }
    function beginMatch(){
      plays++;
      const seed = seedFrom(`${Date.now()}:${plays}`), rng = createRng(seed), tr = mode === 'training';
      match = {
        mode, level, seed, cpu: createCpu({ level, rng }), halfMs: tr ? WINDOW.trainingHalfMs : WINDOW.halfMs[level],
        pm: tr ? null : createPointsMatch({ players: ['p1', 'cpu'], target: 11, winBy: 2, games: MODES[mode].games, serveEvery: 2, deuceServeEvery: 1, firstServer: 0 }),
        games: [], longest: 0, pointsWon: 0, pointsTotal: 0, streak: 0, best: records().streak || 0, final: null,
      };
      play = { phase: 'intro', timer: T.introS, rally: null, strength: SWING.keyStrength, shift: false, spinKey: 0, mySwing: -9, cpuSwing: -9, next: null, lastServer: null };
      lastOver = null; lastSwing = null; holdUntil = 0; needReset = false; loop.resetClock(); powerKey = '';
      ui.show(null, { hud: true }); showBoard();
      ui.setTag(tr ? 'Allenamento' : `${MODES[mode].name} · ${LEVELS[level].name}`);
      ui.setRally(0, tr ? 'Colpi' : 'Scambio'); ui.setTiming(null);
      ui.call(MODES[mode].name, tr ? 'Rispondi a più palline che puoi' : 'Servi tu per primo', 'info');
      ui.setHint('');
      scene?.cut(); ctx.phase('play');
    }
    function startPoint(){
      const server = training() ? 1 : match.pm.state.serverSide;
      play.rally = createRally({ server, cpu: match.cpu, feeder: training(), halfMs: match.halfMs });
      play.phase = 'rally'; play.next = null;
      ui.call(''); ui.setRally(0, training() ? 'Colpi' : 'Scambio');
      const mineServe = server === 0;
      ui.setHint(training() ? (phoneOn() ? 'Swing quando la pallina è in alto dopo il rimbalzo.' : 'Spazio o clic quando la pallina è in alto dopo il rimbalzo.')
        : mineServe ? 'Servizio tuo: colpisci la pallina quando è in alto.' : 'Serve l\'avversario: preparati a rispondere.');
      if (!training() && play.lastServer !== server){ play.lastServer = server; ctx.phone(mineServe ? 'Servizio tuo: colpisci quando è in alto' : 'Serve l\'avversario', [], 'hint'); }
    }

    function onEvent(ev){
      const r = play.rally;
      if (ev.type === 'bounce') sfx.table();
      else if (ev.type === 'net') sfx.net();
      else if (ev.type === 'hit'){
        sfx.bat(ev.side);
        scene?.pulse(r.ball);
        if (ev.side === 0){
          ui.setHint(`${DIR_TEXT[ev.dir]} · colpo ${strengthText(ev.strength)}${ev.spin > 0 ? ' · topspin' : ev.spin < 0 ? ' · taglio' : ''}`);
          ctx.phone(DIR_TEXT[ev.dir], [25], 'confirm');
        } else play.cpuSwing = r.t;
        if (!training()) ui.setRally(r.hits); else if (ev.side === 0) ui.setRally(r.hits - 1);
      }
    }
    function pointOver(over){
      lastOver = { ...over };
      if (training()){
        if (over.reason === 'returned'){
          match.streak++;
          if (match.streak > match.best){ match.best = match.streak; ctx.store.set('records', { ...records(), streak: match.best }); }
          sfx.won(); ui.setHint(`Buona · ${match.streak} di fila`);
        } else {
          const had = match.streak; match.streak = 0;
          ui.call(REASON_WORD[over.reason], had > 1 ? `Serie finita a ${had}` : reasonText(over.reason, over.by), 'info'); sfx.lost();
          ctx.phone(REASON_WORD[over.reason], [], 'status');
        }
        showBoard();
        play.phase = 'point'; play.timer = over.reason === 'returned' ? T.feedS : T.feedS + .6; play.next = 'point';
        return;
      }
      const before = match.pm.state, snap = match.pm.point(over.winner), won = over.winner === 0;
      match.pointsTotal++; if (won) match.pointsWon++;
      match.longest = Math.max(match.longest, over.hits);
      const gameEnded = snap.over || snap.games[0] + snap.games[1] > before.games[0] + before.games[1];
      if (gameEnded){ const g = [...before.points]; g[over.winner]++; match.games.push(g); }
      ui.call(won ? 'Punto tuo' : 'Punto all\'avversario', reasonText(over.reason, over.by), won ? 'win' : 'lose');
      ctx.phone(`${won ? 'Punto tuo' : 'Punto perso'}: ${REASON_WORD[over.reason].toLowerCase()}`, won ? [40] : [], 'status');
      (won ? sfx.won : sfx.lost)();
      if (gameEnded) ui.setBoard({ points: match.games[match.games.length - 1], games: before.games, serverSide: -1, level: match.level, gamesTotal: MODES[match.mode].games });
      else showBoard();
      ui.setHint('');
      play.phase = 'point'; play.timer = T.pointS; play.next = gameEnded ? { game: over.winner, done: snap.over } : 'point';
    }
    function afterTimer(){
      if (play.phase === 'intro' || play.next === 'point'){ startPoint(); return; }
      if (play.phase === 'point' && play.next?.game != null){
        const g = match.games[match.games.length - 1], won = play.next.game === 0;
        ui.call(won ? 'Game a te' : 'Game all\'avversario', `${g[0]} a ${g[1]}`, won ? 'win' : 'lose');
        sfx.game(); ctx.phone(`${won ? 'Game a te' : 'Game all\'avversario'}: ${g[0]} a ${g[1]}`, [60], 'status');
        play.phase = 'break'; play.timer = T.gameS; play.rally = null;
        return;
      }
      if (play.next?.done){ finishMatch(); return; }
      showBoard(); startPoint();
    }
    function finishMatch(){
      play.phase = 'done';
      const s = match.pm.state, won = s.winner === 'p1', rec = records();
      const newLongest = match.longest > (rec.longest || 0);
      const next = { ...rec, longest: Math.max(rec.longest || 0, match.longest), wins: { ...rec.wins, [match.level]: (rec.wins?.[match.level] || 0) + (won ? 1 : 0) } };
      ctx.store.set('records', next);
      match.final = { mode: match.mode, level: match.level, won, games: match.games.map(g => [...g]), gamesWon: s.games, longest: match.longest, pointsWon: match.pointsWon, pointsTotal: match.pointsTotal, records: next, newLongest };
      go('finish');
    }
    function enterResults(){
      if (!match?.final){ go('menu'); return; }
      ui.setResults(match.final);
      ui.show('results'); scene?.cut(); ctx.phase('over');
      ctx.phone(match.final.won ? 'Partita finita: hai vinto' : 'Partita finita: ha vinto l\'avversario', [40], 'status');
      (match.final.won ? sfx.endWon : sfx.endLost)();
    }
    function enterPause(){
      if (play){ play.shift = false; play.spinKey = 0; }
      ui.setPause({ platform: !ownPause });
      ui.show('pause', { hud: true }); ctx.phase('pause');
      ctx.phone('Pausa', [], 'status');
    }
    function resumePlay(){
      holdUntil = now() + T.resumeHoldMs; needReset = true;
      ui.show(null, { hud: true }); ctx.phase('play');
      if (play.phase === 'rally') ui.call('Si riprende', 'Pronti', 'info');
    }

    // ---------- simulazione a passo fisso: avanza solo in partita ----------
    function step(dtMs){
      if (!play || play.phase === 'done' || shown !== 'playing') return;     // un tick può contenere più passi: dopo la fine non si avanza
      const dt = dtMs/1000;
      if (play.phase === 'rally'){
        const evs = play.rally.step(dt);
        for (const ev of evs) onEvent(ev);
        if (play.rally.over) pointOver(play.rally.over);
        return;
      }
      if (play.rally && play.phase === 'point'){ for (const ev of play.rally.step(dt)) if (ev.type === 'bounce') sfx.table(); }   // la pallina finisce la corsa
      play.timer -= dt;
      if (play.timer <= 0) afterTimer();
    }
    const loop = createFixedLoop({ step, render: k => { alpha = k; }, stepMs: STEP_S*1000 });
    /** istante sull'orologio dello scambio che corrisponde a un'ora dello schermo (arrivo di un candidato, tasto) */
    const rallyTimeAt = wallMs => play.rally.t + alpha*STEP_S + clamp((wallMs - frameWall)/1000, -.25, .25);

    scope.frames(t => {
      const wall = now();
      if (shown === 'playing'){
        if (wall >= holdUntil){
          if (needReset){ loop.resetClock(); needReset = false; if (play?.phase === 'rally') ui.call(''); }
          loop.tick(t);
        }
      } else alpha = 0;
      frameWall = t;                                                     // l'orologio dello scambio è fermo a questo istante dello schermo
      const inGame = (shown === 'playing' || shown === 'paused') && play;
      const view = { mode: inGame ? 'play' : 'beauty', training: inGame && training(), ball: null, mine: null, theirs: null, ring: null, spot: null, aimU: null };
      let u = null;
      const r = inGame ? play.rally : null;
      if (r){
        const b = r.ball, k = shown === 'playing' && wall >= holdUntil ? alpha*STEP_S : 0, inc = r.incoming;
        const moving = r.phase === 'live' || r.phase === 'over' || r.phase === 'toss';
        view.ball = moving ? { x: b.x + b.vx*k, y: b.y + b.vy*k, z: b.z + b.vz*k } : { x: b.x, y: b.y, z: b.z };
        const tNow = r.t + k;
        if (inc && play.phase === 'rally'){
          u = r.u(tNow);
          if (u > 1.6) u = null;
          if (!r.pending && u != null){
            view.ring = { x: inc.apex.x, y: inc.apex.y, z: inc.apex.z, u };
            view.aimU = u;
          }
          view.spot = inc.bounce && tNow < inc.tBounce ? inc.bounce : null;
          view.mine = inc.serve ? { x: 0, y: RALLY.servePos[0].y - .03, z: Math.max(RALLY.servePos[0].z, view.ball.z - .1) }
            : tNow > inc.tBounce && u != null && u < 1.15 ? { x: view.ball.x, y: Math.min(view.ball.y, -1.0) - .04, z: view.ball.z } : { x: inc.apex.x, y: inc.apex.y - .04, z: inc.apex.z };
        } else view.mine = { ...REST, x: r.lastShot && r.lastHitter === 0 ? r.lastShot.u*.2 : 0 };
        if (r.phase === 'ready' && r.server === 0) view.mine = { x: 0, y: RALLY.servePos[0].y - .03, z: RALLY.servePos[0].z - .08 };
        view.mine.swing = (wall - play.mySwing)/1000;
        const aim = r.cpuAim;
        view.theirs = aim && r.phase === 'live' && r.lastHitter === 0 ? { x: aim.x + (aim.whiff ? (aim.x >= r.cpuX ? -.3 : .3) : 0), y: aim.y + .04, z: aim.z, slow: aim.whiff }
          : r.phase === 'ready' && r.server === 1 ? { x: RALLY.servePos[1].x, y: RALLY.servePos[1].y + .04, z: RALLY.servePos[1].z - .06 }
          : { x: r.cpuX*.5, y: 1.62, z: .3 };
        view.theirs.swing = r.t - play.cpuSwing;
      } else if (inGame){ view.mine = { ...REST, swing: 9 }; view.theirs = { x: 0, y: 1.62, z: .3, swing: 9 }; }
      if (inGame){
        ui.setTiming(u != null && u >= -1.5 ? u : null);
        const phone = phoneOn(), st = play.shift ? Math.max(play.strength, SWING.keyStrong) : play.strength;
        const pk = phone ? 'phone' : `${st}|${play.spinKey}`;
        if (pk !== powerKey){ powerKey = pk; ui.setPower({ show: !phone, strength: st, spin: play.spinKey }); }
      }
      scene?.render(t, view);
    });

    // ---------- lo swing, da qualunque ingresso ----------
    function swingAt(wallMs, { strength, spin }){
      if (shown !== 'playing' || !play || play.phase !== 'rally' || !play.rally || now() < holdUntil) return null;   // fuori dagli scambi lo swing non conta
      const r = play.rally, res = r.swing({ t: rallyTimeAt(wallMs), strength, spin });
      if (res.ignored) return res;
      play.mySwing = now(); lastSwing = { hit: !!res.hit, dtMs: Math.round(res.dtMs), dir: res.dir ?? null, strength };
      ui.stamp(res.hit ? res.u : res.dtMs/match.halfMs, !!res.hit);
      if (!res.hit){
        sfx.whiff();
        const txt = res.early ? 'Troppo presto' : 'Troppo tardi';
        ui.setHint(`${txt}: aspetta il punto più alto.`); ctx.phone(txt, [], 'status');
      }
      return res;
    }
    const keySwing = e => swingAt(Number.isFinite(e?.timeStamp) && Math.abs(e.timeStamp - now()) < 400 ? e.timeStamp : now(),
      { strength: play.shift ? Math.max(play.strength, SWING.keyStrong) : play.strength, spin: play.spinKey });

    // ---------- telefono: si ascolta solo quello che comanda ----------
    const mine = seat => { const f = ctx.focus(); return f != null && seat === f; };
    ctx.on('frame', (seat, f) => {
      if (disposed || !mine(seat) || !f) return;
      swingIn.feed(f);
      if (ui.screen) tilt.feed(f);
    });
    ctx.on('cand', (seat, c, tMs) => {
      if (disposed || !mine(seat) || c?.kind !== 'angular-peak' || c.phase !== 'peak') return;
      const read = swingIn.read(c);
      if (ui.screen){
        if (now() - screenSince < (shown === 'results' ? T.resultsGuardMs : T.menuGuardMs)) return;
        if (shown === 'setup' && !trial && read){
          trial = `${strengthText(read.strength)} (${Math.round(read.peakDps)} °/s)`; refreshSetup(); screenSince = now();
          ctx.phone(`Swing letto: colpo ${strengthText(read.strength)}`, [30], 'confirm');
          return;
        }
        ui.confirm();
        return;
      }
      if (!read) return;
      swingAt(Number.isFinite(tMs) ? tMs : now(), { strength: read.strength, spin: read.spin });
    });
    ctx.on('life', () => sync());

    // ---------- tastiera e mouse ----------
    scope.listen(window, 'keydown', e => {
      if (disposed || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (shown === 'playing' && play){
        let used = true;
        if (k === 'Escape' || k === 'p') actions.pause();
        else if (k === 'Shift') play.shift = true;
        else if (k === 'ArrowUp') play.strength = clamp(Math.round((play.strength + .1)*10)/10, 0, 1);
        else if (k === 'ArrowDown') play.strength = clamp(Math.round((play.strength - .1)*10)/10, 0, 1);
        else if (k === 'w') play.spinKey = T.keySpin;
        else if (k === 's') play.spinKey = -T.keySpin;
        else if (k === ' ' || k === 'Enter'){ if (!e.repeat) keySwing(e); }
        else used = false;
        if (used) e.preventDefault();
        return;
      }
      if (shown === 'paused' && (k === 'Escape' || k === 'p')){ e.preventDefault(); actions.resume(); return; }
      if (k === 'Escape' && (shown === 'setup' || shown === 'results')){ e.preventDefault(); actions.menu(); return; }
      if (k === 'ArrowUp' || k === 'ArrowLeft'){ e.preventDefault(); if (ui.move(-1)) sfx.tick(); }
      else if (k === 'ArrowDown' || k === 'ArrowRight'){ e.preventDefault(); if (ui.move(1)) sfx.tick(); }
    });
    scope.listen(window, 'keyup', e => {
      if (!play) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'Shift') play.shift = false;
      else if ((k === 'w' && play.spinKey > 0) || (k === 's' && play.spinKey < 0)) play.spinKey = 0;
    });
    scope.listen(window, 'blur', () => { if (play){ play.shift = false; play.spinKey = 0; } });
    scope.listen(ui.canvas, 'pointerdown', e => { if (shown === 'playing' && play && e.button === 0) keySwing(e); });
    scope.listen(ui.canvas, 'wheel', e => {
      if (shown !== 'playing' || !play) return;
      e.preventDefault();
      play.strength = clamp(Math.round((play.strength - Math.sign(e.deltaY)*.1)*10)/10, 0, 1);
    }, { passive: false });

    sync();
    return {
      dispose(){ disposed = true; },
      /** per le prove nel browser: stato leggibile, nessun comando */
      get debug(){
        const r = play?.rally, s = match?.pm?.state;
        return {
          shown, mode: match?.mode ?? mode, level, phase: play?.phase ?? null, rallyPhase: r?.phase ?? null, t: r ? r.t + alpha*STEP_S : 0,
          incoming: r?.incoming ? { t0: r.incoming.t0, tBounce: r.incoming.tBounce, tEnd: r.incoming.tEnd, serve: r.incoming.serve } : null,
          u: r && r.incoming ? r.u(r.t + alpha*STEP_S) : null, halfMs: match?.halfMs ?? null, pending: !!r?.pending, holding: now() < holdUntil,
          points: s ? s.points : null, games: s ? s.games : null, serverSide: s ? s.serverSide : null, hits: r?.hits ?? 0, lastHitter: r?.lastHitter ?? null,
          streak: match?.streak ?? 0, best: match?.best ?? 0, lastOver, lastSwing, strength: play?.strength ?? null, ball: r ? { ...r.ball } : null,
        };
      },
    };
  },
};
