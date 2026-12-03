// Pickleball · gioco di SimulatorHub. Questo modulo lega ciclo di vita (ctx.life), ingressi (telefono, tastiera, mouse),
// scambio a passo fisso, scena 3D e schermate. Lo stato della partita vive qui; lo stato del gioco (titolo,
// preparazione, partita, pausa, risultati) è quello della piattaforma: le schermate seguono ctx.life.state.
// Chi gioca non cammina: la racchetta va da sola sulla palla, chi gioca decide QUANDO colpire e COME (deciso, piano,
// dal basso verso l'alto). Lo swing in anticipo resta in attesa e la palla parte al contatto; direzione = tempo × lato ×
// mano; forza relativa al colpo tipico di chi gioca. Numeri in input/swing.js: da verificare con il telefono vero (L2).
import './pickleball.css';
import { createFixedLoop } from '../../shared/loop.js';
import { createRng, seedFrom } from '../../shared/rng.js';
import { createTiltMenu } from '../../hub/tilt-menu.js';
import { STEP_S, COURT } from './sim/physics.js';
import { createScore } from './sim/scoring.js';
import { createRally, reasonText, REASON_WORD, RALLY, SERVE_DROP } from './sim/rally.js';
import { createCpu, LEVELS, LEVEL_IDS } from './sim/cpu.js';
import { WINDOW, SHOT, SHOT_TEXT, DIR_TEXT, GRADE_TEXT, HANDS, strengthText, forehandDirOf, sideFromTurn, createPaddleInput, createRhythm, createPowerModel, createClockMap } from './input/swing.js';
import { createScene } from './scene.js';
import { createUi, MODES } from './ui.js';

const T = Object.freeze({
  introS: 1.5,          // dall'ingresso in campo al primo servizio
  pointS: 2.0,          // chiamata del punto
  feedS: .9,            // allenamento: tra una palla e l'altra
  menuGuardMs: 800,     // uno swing conferma un menu solo dopo tanto dalla comparsa della schermata
  resultsGuardMs: 2500,
  resumeHoldMs: 900,    // dopo una pausa il gioco riparte dopo un attimo
  tiltAlpha: .25, tiltBaseAlpha: .004,
});
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const now = () => performance.now();
const HAND_NAME = { right: 'destra', left: 'sinistra' };
const KEYS_TEXT = 'Spazio: colpo · Maiusc: forte · Freccia giù: piano · Freccia su: pallonetto · M: mano · Esc: pausa';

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
    catch (e){ console.warn('pickleball: scena 3D non disponibile', e); ui.showFail(); }
    const fit = () => scene?.resize(ctx.el.clientWidth || innerWidth, ctx.el.clientHeight || innerHeight);
    scope.listen(window, 'resize', fit); fit();

    const swingIn = createPaddleInput(), clockMap = createClockMap();
    // ritmo e colpo tipico di chi gioca: si imparano giocando e restano per tutta la permanenza nel gioco
    const rhythm = createRhythm(), powerModel = createPowerModel();
    let hand = HANDS.includes(ctx.store.get('hand', 'right')) ? ctx.store.get('hand', 'right') : 'right';
    let paddle = null, tiltBase = null, cheer = 0;
    const tilt = createTiltMenu({ count: 99, index: 49, onMove: (i, s) => { tilt.index = 49; if (ui.move(s)) sfx.tick(); } });
    let mode = 'match', level = LEVEL_IDS.includes(ctx.store.get('level', 'facile')) ? ctx.store.get('level', 'facile') : 'facile';
    let match = null, play = null, plays = 0;
    let shown = null, ownPause = false, screenSince = now(), trial = null, holdUntil = 0, needReset = false;
    let frameWall = now(), alpha = 0, lastOver = null, lastSwing = null, lastHit = null;
    const phoneOn = () => ctx.focus() != null;
    const training = () => match?.mode === 'training';
    const records = () => ({ wins: {}, longest: 0, streak: 0, ...(ctx.store.get('records', null) || {}) });

    // ---------- suoni del gioco: il «toc» della racchetta sulla palla forata, il rimbalzo, la rete ----------
    const a = ctx.audio;
    const sfx = {
      paddle: (side, soft) => { a?.tone(side ? 760 : 980, .045, { type: 'square', gain: soft ? .16 : .3, slideTo: side ? 520 : 640 }); a?.noise(.035, { gain: soft ? .14 : .3, freq: 1900, q: 1.6 }); },
      bounce: () => { a?.tone(300, .05, { type: 'triangle', gain: .22, slideTo: 170 }); a?.noise(.03, { gain: .12, freq: 900, q: .8 }); },
      net: () => { a?.noise(.2, { gain: .3, freq: 420, q: .7, type: 'lowpass' }); a?.tone(140, .14, { type: 'triangle', gain: .16, slideTo: 90 }); },
      whiff: () => a?.noise(.1, { gain: .13, freq: 800, q: .6 }),
      won: () => a?.tune([[587, .08], [880, .16]], { type: 'triangle', gain: .28 }),
      lost: () => a?.tune([[370, .1], [277, .2]], { type: 'sine', gain: .26 }),
      endWon: () => a?.tune([[523, .1], [659, .1], [784, .1], [1047, .12], [1319, .3]], { type: 'triangle', gain: .32 }),
      endLost: () => a?.tune([[440, .14], [370, .14], [311, .32]], { type: 'sine', gain: .3 }),
      crowd: () => a?.noise(.9, { gain: .1, freq: 1400, q: .4 }),
      tick: () => a?.tone(820, .03, { gain: .1 }),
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
      // mano: destra / sinistra. Vale dal punto successivo (il lato del colpo si specchia in un punto solo: forehandDirOf)
      hand: () => { hand = hand === 'left' ? 'right' : 'left'; ctx.store.set('hand', hand); sfx.tick(); if (shown === 'setup') refreshSetup(); if (shown === 'playing') ui.setHint(`Mano: ${HAND_NAME[hand]} (dal prossimo punto)`); ctx.phone(`Mano: ${HAND_NAME[hand]}`, [20], 'confirm'); },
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
      ctx.phone('Inclina il telefono per scorrere, muovilo come una racchetta per scegliere', [], 'hint');
    }
    function refreshSetup(){
      const phone = phoneOn();
      ui.setSetup({ mode, level, phone, hand, trialOk: !!trial,
        trialText: !phone ? 'Nessun telefono collegato: si gioca con la tastiera e il mouse.'
          : trial ? `Movimento letto: colpo ${trial}. Quando vuoi, inizia.` : 'Prova: muovi il telefono come una racchetta. Puoi anche iniziare subito.' });
    }
    function enterSetup(){
      trial = null; refreshSetup(); ui.show('setup'); ctx.phase('menu');
      ctx.phone('Prova un colpo: muovi il telefono come una racchetta', [], 'hint');
    }
    scope.interval(() => { if (shown === 'setup') refreshSetup(); }, 500);

    function showBoard(){
      if (training()) ui.setBoard({ training: true, streak: match.streak, best: match.best });
      else { const s = match.score.state; ui.setBoard({ points: s.points, server: s.server, gamePoint: s.gamePoint }); }
    }
    function beginMatch(){
      plays++;
      const seed = seedFrom(`${Date.now()}:${plays}`), rng = createRng(seed), tr = mode === 'training';
      match = {
        mode, level, seed, cpu: createCpu({ level: tr ? 'facile' : level, rng }), winLevel: tr ? 'facile' : level,
        score: tr ? null : createScore({ target: MODES[mode].target, winBy: 2, firstServer: 0 }),
        longest: 0, myHits: 0, cpuErrors: 0, streak: 0, best: records().streak || 0, final: null,
      };
      play = { phase: 'intro', timer: T.introS, rally: null, shift: false, soft: false, lob: false, mySwing: -9, cpuSwing: -9, next: null, lastServer: null, struckAt: null };
      lastOver = null; lastSwing = null; lastHit = null; holdUntil = 0; needReset = false; loop.resetClock(); cheer = 0;
      ui.show(null, { hud: true }); showBoard();
      ui.setTag(tr ? 'Allenamento' : `${MODES[mode].name} · ${LEVELS[level].name}`, tr ? 'Risposte buone' : `Si vince a ${MODES[mode].target}`);
      ui.setRally(0, tr ? 'Colpi' : 'Scambio');
      ui.call(MODES[mode].name, tr ? 'Rispondi a più palle che puoi' : 'Servi tu per primo', 'info');
      ui.setHint(''); ui.setKeys(phoneOn() ? '' : KEYS_TEXT);
      scene?.cut(); ctx.phase('play');
    }
    function startPoint(){
      const s = training() ? null : match.score.state, server = s ? s.server : 1;
      play.rally = createRally({ server, serveFrom: s ? s.serveFrom : 1, cpu: match.cpu, feeder: training(), level: match.winLevel, rhythm, forehandDir: forehandDirOf(hand) });
      play.phase = 'rally'; play.next = null; play.struckAt = null;
      ui.call(''); ui.setRally(0, training() ? 'Colpi' : 'Scambio'); ui.setKeys(phoneOn() ? '' : KEYS_TEXT);
      const mineServe = server === 0 && !training(), phone = phoneOn();
      ui.setHint(training() ? 'Colpisci la palla dopo il rimbalzo. Un solo colpo per palla.'
        : mineServe ? (phone ? 'Servizio tuo: la palla cade e rimbalza. Dopo il rimbalzo muovi il telefono dal basso verso l\'alto.' : 'Servizio tuo: la palla cade e rimbalza. Dopo il rimbalzo premi Spazio o fai clic.')
          : 'Serve l\'avversario: aspetta il rimbalzo, poi colpisci.');
      if (!training() && play.lastServer !== server){ play.lastServer = server; ctx.phone(mineServe ? 'Servizio tuo: dopo il rimbalzo, dal basso verso l\'alto' : 'Serve l\'avversario: aspetta il rimbalzo', [], 'hint'); }
    }

    function onEvent(ev){
      const r = play.rally;
      if (ev.type === 'bounce'){ sfx.bounce(); scene?.bounce(ev.x, ev.y); }
      else if (ev.type === 'net') sfx.net();
      else if (ev.type === 'hit'){
        sfx.paddle(ev.side, ev.side === 0 ? ev.shot === 'dink' : ev.kind === 'dink');
        if (ev.side === 0){
          // la palla parte adesso (anche se lo swing era in attesa): voto sul tempo corretto, tipo di colpo, direzione
          play.mySwing = now(); play.struckAt = play.mySwing; match.myHits++;
          const grade = ev.serve ? 'Servizio' : GRADE_TEXT[ev.grade], name = ev.serve ? SHOT_TEXT.serve : ev.volley && ev.shot === 'drive' ? SHOT_TEXT.volley : SHOT_TEXT[ev.shot];
          lastHit = { shot: ev.shot, kind: ev.kind, grade: ev.grade, dir: ev.dir, volley: ev.volley, serve: ev.serve, extra: ev.extra };
          ui.flash(ev.serve ? name : ev.grade === 'perfetto' ? 'Perfetto' : name, ev.serve || ev.grade === 'perfetto' ? 'ok' : 'info');
          ui.setHint(ev.extra > 0 ? 'Troppi colpi a vuoto: un colpo solo per palla, o va fuori.'
            : ev.serve ? `Servizio ${DIR_TEXT[ev.dir]}` : `${grade} · ${name.toLowerCase()} ${DIR_TEXT[ev.dir]}`);
          ctx.phone(ev.extra > 0 ? 'Un colpo solo per palla' : `${ev.serve ? 'Servizio' : name} ${DIR_TEXT[ev.dir]}`, [25], 'confirm');
        } else play.cpuSwing = r.t;
        if (!training()) ui.setRally(r.hits); else if (ev.side === 0) ui.setRally(r.hits - 1);
      }
    }
    function pointOver(over){
      lastOver = { ...over };
      const word = REASON_WORD[over.reason], text = reasonText(over.reason, over.by, over.detail);
      if (training()){
        if (over.reason === 'returned'){
          match.streak++;
          if (match.streak > match.best){ match.best = match.streak; ctx.store.set('records', { ...records(), streak: match.best }); }
          sfx.won(); ui.flash('Buona', 'win'); ui.setHint(`Buona · ${match.streak} di fila`);
        } else {
          const had = match.streak; match.streak = 0;
          ui.call(word, had > 1 ? `Serie finita a ${had}` : text, 'info'); sfx.lost();
          ctx.phone(word, [], 'status');
        }
        showBoard();
        play.phase = 'point'; play.timer = over.reason === 'returned' ? T.feedS : T.feedS + .8; play.next = 'point';
        return;
      }
      const snap = match.score.point(over.winner), won = over.winner === 0;
      match.longest = Math.max(match.longest, over.hits);
      if (won && over.by === 1) match.cpuErrors++;
      ui.call(won ? 'Punto tuo' : 'Punto all\'avversario', text, won ? 'win' : 'lose');
      ctx.phone(`${won ? 'Punto tuo' : 'Punto perso'}: ${word.toLowerCase()}`, won ? [40] : [], 'status');
      (won ? sfx.won : sfx.lost)(); if (won){ cheer = 1; sfx.crowd(); } else cheer = .35;
      showBoard(); ui.setHint('');
      play.phase = 'point'; play.timer = T.pointS; play.next = snap.over ? 'done' : 'point';
    }
    function afterTimer(){
      if (play.next === 'done'){ finishMatch(); return; }
      if (!training() && play.phase === 'point'){
        const s = match.score.state;
        if (s.gamePoint != null && play.announced !== s.points.join('-')){
          play.announced = s.points.join('-');
          ui.call('Punto partita', s.gamePoint === 0 ? 'Ti manca un punto' : 'All\'avversario manca un punto', 'info');
          play.phase = 'break'; play.timer = 1.3; play.rally = null; play.next = 'point';
          return;
        }
      }
      startPoint();
    }
    function finishMatch(){
      play.phase = 'done';
      const s = match.score.state, won = s.winner === 0, rec = records();
      const newLongest = match.longest > (rec.longest || 0);
      const next = { ...rec, longest: Math.max(rec.longest || 0, match.longest), wins: { ...rec.wins, [match.level]: (rec.wins?.[match.level] || 0) + (won ? 1 : 0) } };
      ctx.store.set('records', next);
      match.final = { mode: match.mode, level: match.level, won, points: s.points, longest: match.longest, goodHits: match.myHits, cpuErrors: match.cpuErrors, records: next, newLongest };
      go('finish');
    }
    function enterResults(){
      if (!match?.final){ go('menu'); return; }
      ui.setResults(match.final);
      ui.show('results'); scene?.cut(); ctx.phase('over');
      ctx.phone(match.final.won ? 'Partita finita: hai vinto' : 'Partita finita: ha vinto l\'avversario', [40], 'status');
      (match.final.won ? sfx.endWon : sfx.endLost)(); if (match.final.won) cheer = 1;
    }
    function enterPause(){
      if (play){ play.shift = false; play.soft = false; play.lob = false; }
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
      if (!play || play.phase === 'done' || shown !== 'playing') return;
      const dt = dtMs/1000;
      if (play.phase === 'rally'){
        const evs = play.rally.step(dt);
        for (const ev of evs) onEvent(ev);
        if (play.rally.over) pointOver(play.rally.over);
        return;
      }
      if (play.rally && play.phase === 'point'){ for (const ev of play.rally.step(dt)) if (ev.type === 'bounce' && ev.speed > 2){ sfx.bounce(); } }   // la palla finisce la corsa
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
      frameWall = t;
      const inGame = (shown === 'playing' || shown === 'paused') && play;
      const view = { mode: inGame ? 'play' : 'beauty', training: inGame && training(), ball: null, mine: null, theirs: null, mark: null, paddle: phoneOn() ? paddle : null, cheer };
      cheer = 0;
      const r = inGame ? play.rally : null, fd = forehandDirOf(hand);
      if (r){
        const b = r.ball, k = shown === 'playing' && wall >= holdUntil ? alpha*STEP_S : 0, inc = r.incoming, tNow = r.t + k;
        const moving = r.phase === 'live' || r.phase === 'over' || r.phase === 'toss';
        view.ball = moving ? { x: b.x + b.vx*k, y: b.y + b.vy*k, z: Math.max(COURT.ballR, b.z + b.vz*k) } : { x: b.x, y: b.y, z: b.z };
        const me = r.pos[0], serving = r.server === 0 && (r.phase === 'ready' || r.phase === 'toss') && !training();
        if (serving) view.mine = { x: b.x, y: b.y - .05, z: SERVE_DROP.zHit, lean: fd, under: true };
        else if (inc && play.phase === 'rally'){
          const close = tNow >= inc.t0 - .14 && tNow <= inc.t0 + inc.lateS + .05;
          view.mine = close ? { x: view.ball.x, y: Math.min(view.ball.y, -.6), z: view.ball.z } : { x: me.x, y: me.y, z: clamp(inc.pos.z, .3, 1.9) };
          view.mine.lean = r.side*fd;
        } else view.mine = { x: me.x, y: me.y, z: .85, lean: (r.lastShot?.side ?? 1)*fd };
        view.mine.swing = (wall - play.mySwing)/1000;
        const aim = r.cpuAim, cp = r.pos[1];
        const cServing = r.server === 1 && r.phase === 'ready';
        if (cServing) view.theirs = { x: cp.x, y: cp.y, z: .6, lean: -1 };
        else if (aim && r.phase === 'live' && r.lastHitter === 0){
          const close = tNow >= aim.t - .16 && !aim.whiff;
          view.theirs = close ? { x: aim.x, y: aim.y, z: aim.z } : { x: cp.x, y: cp.y, z: clamp(aim.z, .35, 1.8), slow: aim.whiff };
          view.theirs.lean = aim.x >= cp.x ? -1 : 1;
        } else view.theirs = { x: cp.x, y: cp.y, z: .9, lean: -1 };
        view.theirs.swing = r.t - play.cpuSwing;
        view.mark = r.lastHitter === 1 && play.phase === 'rally' ? r.mark : null;
      } else if (inGame){
        view.mine = { x: 0, y: -RALLY.backY, z: .85, lean: fd, swing: 9 }; view.theirs = { x: 0, y: RALLY.backY, z: .9, lean: -1, swing: 9 };
      }
      scene?.render(t, view);
    });

    // ---------- lo swing, da qualunque ingresso ----------
    function swingAt(wallMs, { power, force = null, lift = false, side = 0, key = false }){
      if (shown !== 'playing' || !play || play.phase !== 'rally' || !play.rally || now() < holdUntil) return null;   // fuori dagli scambi lo swing non conta
      const r = play.rally, res = r.swing({ t: rallyTimeAt(wallMs), power, force, lift, side, anticipationS: key ? WINDOW.keyAnticipationS : WINDOW.anticipationS });
      lastSwing = { hit: !!res.hit, ignored: !!res.ignored, held: !!res.held, kept: !!res.kept, errMs: res.errS != null ? Math.round(res.errS*1000) : null, grade: res.grade ?? null, power, lift, side };
      if (res.ignored) return res;
      if (res.hit){ if (res.held) play.mySwing = now() - 60; return res; }   // preso: la palla parte al contatto (o subito, se in ritardo)
      play.mySwing = now(); sfx.whiff(); ui.flash('Fuori tempo', 'bad');
      ui.setHint(res.early ? 'Troppo presto: aspetta che la palla arrivi, poi riprova.' : 'Troppo tardi: la palla è passata.');
      ctx.phone(res.early ? 'Troppo presto' : 'Troppo tardi', [], 'status');
      return res;
    }
    const keySwing = e => swingAt(Number.isFinite(e?.timeStamp) && Math.abs(e.timeStamp - now()) < 400 ? e.timeStamp : now(),
      { power: play.soft ? SHOT.keySoft : play.shift ? SHOT.keyStrong : SHOT.keyPower, lift: play.lob && !play.soft, key: true });

    // ---------- telefono: si ascolta solo quello che comanda ----------
    const mine = seat => { const f = ctx.focus(); return f != null && seat === f; };
    ctx.on('frame', (seat, f, tWall) => {
      if (disposed || !mine(seat) || !f) return;
      swingIn.feed(f); clockMap.feed(f.t, tWall);
      const tl = swingIn.tilt();
      if (tl){
        // inclinazione rispetto alla posa abituale (seguita lentamente): la racchetta in scena mostra gli scostamenti
        const wrap = v => Math.atan2(Math.sin(v), Math.cos(v));
        tiltBase = tiltBase ? { roll: tiltBase.roll + wrap(tl.roll - tiltBase.roll)*T.tiltBaseAlpha, pitch: tiltBase.pitch + (tl.pitch - tiltBase.pitch)*T.tiltBaseAlpha } : { ...tl };
        const d = { roll: wrap(tl.roll - tiltBase.roll), pitch: tl.pitch - tiltBase.pitch };
        paddle = paddle ? { roll: paddle.roll + (d.roll - paddle.roll)*T.tiltAlpha, pitch: paddle.pitch + (d.pitch - paddle.pitch)*T.tiltAlpha } : d;
      }
      if (ui.screen) tilt.feed(f);
    });
    ctx.on('cand', (seat, c, tMs) => {
      if (disposed || !mine(seat) || c?.kind !== 'angular-peak' || c.phase !== 'peak') return;
      const read = swingIn.read(c);
      if (ui.screen){
        if (read?.recovery) return;
        if (now() - screenSince < (shown === 'results' ? T.resultsGuardMs : T.menuGuardMs)) return;
        if (shown === 'setup' && !trial && read){
          trial = `${strengthText(read.strength)} (${Math.round(read.peakDps)} °/s)`; refreshSetup(); screenSince = now();
          ctx.phone(`Movimento letto: colpo ${strengthText(read.strength)}`, [30], 'confirm');
          return;
        }
        ui.confirm();
        return;
      }
      // il rientro della mano non è un colpo, ma solo subito dopo un colpo andato a segno (lezione del tennis)
      if (!read || (read.recovery && play?.struckAt != null && now() - play.struckAt < 800)) return;
      // tempo dello swing = istante del PICCO sul telefono, portato sull'orologio dello schermo (non l'arrivo del messaggio)
      const arrive = Number.isFinite(tMs) ? tMs : now();
      const at = clockMap.toWall(c.t, arrive) ?? arrive - Math.max(0, Math.min(150, Number(c.data?.detectMs) || 0));
      const res = swingAt(at, { power: powerModel.power(read.peakDps).power, force: read.peakDps, lift: read.lift, side: sideFromTurn(read.turnSign, forehandDirOf(hand)) });
      if (res && !res.ignored) powerModel.add(read.peakDps);              // il colpo tipico si impara dagli swing giocati
    });
    ctx.on('life', () => sync());

    // ---------- tastiera e mouse ----------
    scope.listen(window, 'keydown', e => {
      if (disposed || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'm' && !e.repeat){ e.preventDefault(); actions.hand(); return; }   // mano destra / sinistra, in ogni schermata
      if (shown === 'playing' && play){
        let used = true;
        if (k === 'Escape' || k === 'p') actions.pause();
        else if (k === 'Shift') play.shift = true;
        else if (k === 'ArrowDown') play.soft = true;
        else if (k === 'ArrowUp') play.lob = true;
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
      if (e.key === 'Shift') play.shift = false; else if (e.key === 'ArrowDown') play.soft = false; else if (e.key === 'ArrowUp') play.lob = false;
    });
    scope.listen(window, 'blur', () => { if (play){ play.shift = false; play.soft = false; play.lob = false; } });
    scope.listen(ui.canvas, 'pointerdown', e => { if (shown === 'playing' && play && e.button === 0) keySwing(e); });

    sync();
    return {
      dispose(){ disposed = true; },
      /** per le prove nel browser: stato leggibile, nessun comando */
      get debug(){
        const r = play?.rally, s = match?.score?.state, tt = r ? r.t + alpha*STEP_S : 0;
        return {
          shown, mode: match?.mode ?? mode, level, phase: play?.phase ?? null, rallyPhase: r?.phase ?? null, t: tt,
          incoming: r?.incoming ? { t0: r.incoming.t0, tBounce: r.incoming.tBounce, tEnd: r.incoming.tEnd, serve: r.incoming.serve, volley: r.incoming.volley } : null,
          u: r && r.incoming ? r.u(tt) : null, halfMs: r?.incoming ? Math.round(r.incoming.dirS*1000) : null, hand, side: r?.side ?? 1, rhythmMs: Math.round(rhythm.value*1000), powerRef: Math.round(powerModel.ref),
          swings: r?.swings ?? 0, pending: !!r?.pending, holding: now() < holdUntil, points: s ? s.points : null, server: s ? s.server : null, hits: r?.hits ?? 0, lastHitter: r?.lastHitter ?? null,
          atNet: r ? [...r.atNet] : null, pos: r ? r.pos.map(p => ({ ...p })) : null,
          streak: match?.streak ?? 0, best: match?.best ?? 0, lastOver, lastSwing, lastHit, ball: r ? { ...r.ball } : null,
        };
      },
    };
  },
};
