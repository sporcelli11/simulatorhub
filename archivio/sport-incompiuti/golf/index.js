// Golf · gioco rilassato da salotto: tre buche (par 3, par 4, par 3) e un campo pratica. Questo modulo lega ciclo di
// vita (ctx.life), ingressi (telefono, tastiera, mouse), fisica a passo fisso, scena 3D e schermate. Lo stato del giro
// vive qui; lo stato del gioco (titolo, preparazione, partita, pausa, risultati) è quello della piattaforma.
// Ogni colpo va al ritmo di chi gioca: mira inclinando il telefono, «pronto» tenendolo fermo verso il basso, poi lo
// swing. Gli swing fatti senza «pronto» sono di prova e non contano. Regole e numeri del telefono in input/swing.js:
// TUTTO DA VERIFICARE CON UN TELEFONO VERO (L2).
import './golf.css';
import { createFixedLoop } from '../../shared/loop.js';
import { createRng } from '../../shared/rng.js';
import { createTiltMenu } from '../../hub/tilt-menu.js';
import { HOLES, RANGE, STATIONS, STATION_SHOTS, SURFACE_TEXT, surfaceAt, distToPin, holeLength, windVector } from './sim/course.js';
import { PHYS, SURFACE, CLUBS, clubById, launch, createShot, estimate, powerFor, pickClub } from './sim/physics.js';
import { MAX_STROKES, createRound, relText } from './sim/scoring.js';
import { SWING, createSwingInput, createPowerModel, puttPowerFromPeak, chargeFromHold, powerWord, sideWord } from './input/swing.js';
import { createScene } from './scene.js';
import { createUi } from './ui.js';

const T = Object.freeze({
  introS: 2.8,          // presentazione della buca
  armS: .5,             // dopo l'arrivo sulla palla, prima di accettare un colpo (coda del gesto precedente)
  resumeArmS: .8,       // dopo una pausa
  restS: 2.0, penaltyS: 2.8, holedS: 4.0, pickS: 3.0, rangeS: 2.3,
  menuGuardMs: 800,     // uno swing conferma un menu solo dopo tanto dalla comparsa della schermata
  resultsGuardMs: 2500,
  aimKeyDps: 12, aimPuttDps: 4.5, mouseAimDeg: 26,
  powerShowMs: 4500,
  rangeShots: STATIONS.length*STATION_SHOTS,
});
const DEG = Math.PI/180;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const now = () => performance.now();
const meters = d => (d < 20 ? `${(Math.round(d*10)/10).toFixed(1).replace('.', ',')} m` : `${Math.round(d)} m`);
const kindOf = c => (c.putt ? 'putter' : c.id === 'driver' || c.id === 'w3' ? 'wood' : 'iron');

export default {
  async create(ctx){
    const { scope } = ctx;
    let disposed = false, exiting = false;
    scope.defer(() => { disposed = true; });
    const act = name => actions[name]?.();
    const ui = createUi({ el: ctx.el, scope, act });
    const reducedMotion = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let scene = null;
    try { scene = createScene({ canvas: ui.canvas, scope, reducedMotion }); scene.setHole(HOLES[0]); }
    catch (e){ console.warn('golf: scena 3D non disponibile', e); scene = null; ui.showFail(); }
    const fit = () => scene?.resize(ctx.el.clientWidth || innerWidth, ctx.el.clientHeight || innerHeight);
    scope.listen(window, 'resize', fit); fit();

    const swingIn = createSwingInput(), model = createPowerModel();
    model.seed(ctx.store.get('ref', null));
    const tilt = createTiltMenu({ count: 99, index: 49, onMove: (i, s) => { tilt.index = 49; ui.move(s); } });
    const chirp = createRng(4242);
    let mode = 'course', match = null, play = null, shown = null, ownPause = false, screenSince = now(), trial = null, alpha = 0, panelKey = '';
    const phoneOn = () => ctx.focus() != null;
    const a = ctx.audio;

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
      course: () => { mode = 'course'; go('setup'); },
      range: () => { mode = 'range'; go('setup'); },
      begin: () => go('start'),
      again: () => go('start'),
      menu: () => go('menu'),
      resume: () => go('resume'),
      pause: () => { if (ctx.life.state === 'playing'){ ownPause = true; go('pause'); ownPause = false; } },
      exit: () => { if (!exiting){ exiting = true; Promise.resolve(ctx.life.exit()).then(ok => { if (ok === false) exiting = false; }, () => { exiting = false; }); } },
    };

    function enterTitle(){
      match = null; play = null; swingIn.reset();
      ui.setRecords(ctx.store.get('records', null));
      scene?.setHole(HOLES[0]);
      ui.show('title'); scene?.cut(); ctx.phase('menu');
      ctx.phone('Golf: inclina il telefono per scorrere, uno swing per scegliere', [], 'hint');
    }
    function refreshSetup(){
      const phone = phoneOn();
      ui.setSetup({ mode, phone, trialOk: !!trial,
        trialText: !phone ? 'Nessun telefono collegato: si gioca con tastiera e mouse.'
          : trial ? 'Swing letto, va bene così. Quando vuoi, inizia.' : 'Prova uno swing tranquillo, come un pendolo. Puoi anche iniziare subito.' });
    }
    function enterSetup(){
      trial = null; refreshSetup(); ui.show('setup'); ctx.phase('menu');
      ctx.phone('Prova uno swing tranquillo. Il telefono resta sempre in mano', [], 'hint');
    }
    scope.interval(() => { if (shown === 'setup') refreshSetup(); }, 500);

    // ---------- giro ----------
    const hole = () => match.hole;
    const station = () => STATIONS[match.station];
    function beginMatch(){
      const range = mode === 'range';
      match = {
        mode, range, hole: null, ball: { x: 0, y: 0 }, wind: { x: 0, y: 0 },
        round: range ? null : createRound({ pars: HOLES.map(h => h.par), players: ['Tu'] }),
        station: 0, stationShots: 0, shots: 0, longest: 0, holedPutts: 0, bests: STATIONS.map(() => 0), final: null,
      };
      swingIn.reset(); model.reset(); model.seed(trial ?? ctx.store.get('ref', null));
      play = { phase: 'intro', timer: T.introS, after: null, showMode: 'rest', readyIn: 0, aimDeg: 0, side: 0, left: false, right: false, chargeT0: null,
        club: CLUBS[3], manual: false, need: { power: .8, reach: true }, lie: 'tee', base: 0, sim: null, from: { x: 0, y: 0 }, struckAt: null, bounces: 0, hideBall: false };
      loop.resetClock(); panelKey = '';
      ui.show(null, { hud: true }); ui.setPower({ show: false });
      startHole(range ? RANGE : HOLES[0]);
    }
    function startHole(h){
      match.hole = h; match.wind = windVector(h.wind);
      scene?.setHole(h);
      const from = match.range ? station().from : h.tee;
      match.ball = { x: from.x, y: from.y };
      play.phase = 'intro'; play.timer = T.introS; play.sim = null; play.struckAt = null; play.hideBall = false; play.manual = false; play.aimDeg = 0; play.side = 0;
      swingIn.setEnabled(false);
      prepareShot(); showPanel();
      ui.setHint('');
      if (match.range) ui.call('Campo pratica', 'Tre colpi per bastone, poi i putt. Nessun punteggio.');
      else ui.call(`Buca ${match.round.hole + 1}`, `${h.name} · par ${h.par} · ${holeLength(h)} m`);
      ctx.phone(match.range ? 'Campo pratica' : `Buca ${match.round.hole + 1}, par ${h.par}, ${holeLength(h)} metri`, [], 'status');
      scene?.cut(); ctx.phase('aim');
    }
    /** bastone, forza consigliata e direzione di base per la palla dov'è adesso */
    function prepareShot(){
      const h = hole(), b = match.ball;
      play.lie = surfaceAt(h, b.x, b.y);
      const st = match.range ? station() : null, target = st ? st.target : h.pin;
      play.base = Math.atan2(target.x - b.x, target.y - b.y);
      const dist = Math.hypot(target.x - b.x, target.y - b.y);
      if (!play.manual) play.club = st ? clubById(st.club) : pickClub(dist, play.lie);
      const c = play.club, lie = SURFACE[play.lie]?.lie ?? 1;
      play.dist = dist;
      play.need = st && !c.putt && st.club !== 'pw' ? { power: .85, reach: true } : powerFor(c, c.putt ? dist + .4 : dist, lie);
      play.lineLen = c.putt ? Math.min(dist + .8, 14) : Math.max(6, estimate(c, play.need.power, lie)*.9);
      swingIn.setMode(c.putt ? 'putt' : 'full');
      panelKey = '';
    }
    const absAim = () => play.base + play.aimDeg*DEG;
    function showPanel(){
      if (!match || !play) return;
      const h = hole(), c = play.club, r = match.round;
      const windRot = ((h.wind?.deg ?? 0) - absAim()/DEG) % 360;
      const key = `${h.id}|${r?.strokes}|${play.dist.toFixed(1)}|${c.id}|${play.lie}|${Math.round(windRot/3)}|${match.station}|${match.stationShots}|${r?.total().strokes}`;
      if (key === panelKey) return; panelKey = key;
      const tot = r && r.total().holes ? `Totale ${relText(r.total().diff)}` : '';
      ui.setPanel({
        head: match.range ? 'Campo pratica' : `Buca ${r.hole + 1} · Par ${h.par}`,
        stroke: match.range ? `Colpo ${match.stationShots + 1} di ${STATION_SHOTS}` : `Colpo ${Math.min(r.strokes + 1, MAX_STROKES)}`,
        dist: play.dist, distCap: match.range && !(c.putt || station().club === 'pw') ? 'al bersaglio' : 'alla buca',
        club: c.name, lie: SURFACE_TEXT[play.lie], windSpeed: h.wind?.speed || 0, windRot, total: tot,
      });
    }
    function aimHint(){
      const putt = play.club.putt;
      if (phoneOn()){
        if (swingIn.ready) return putt ? 'Pronto. Un movimento piccolo e lento, come un pendolo.' : 'Pronto. Fai oscillare il braccio come un pendolo.';
        return 'Inclina il telefono verso destra o verso sinistra per mirare. Poi tienilo fermo verso il basso.';
      }
      return 'Frecce: mira · Invio: colpo consigliato · Spazio tenuto premuto: scegli tu la forza';
    }
    function toAim(){
      play.phase = 'aim'; play.readyIn = T.armS; play.sim = null; play.struckAt = null; play.hideBall = false; play.chargeT0 = null;
      play.aimDeg = 0; play.side = 0; play.manual = false; swingIn.aim = 0;
      prepareShot();
      ui.call(''); ui.setHint(aimHint());
      if (!phoneOn()) showKeyPower();
      ctx.phase('aim');
      ctx.phone(play.club.putt ? `${play.club.name}, ${meters(play.dist)}. Mira, poi telefono fermo verso il basso` : `${play.club.name}, ${Math.round(play.dist)} m. Mira, poi telefono fermo verso il basso`, [], 'hint');
    }
    const showKeyPower = (value = null) => ui.setPower({ show: true, value, need: play.need.power, text: value == null ? `${Math.round(play.need.power*100)}%` : `${Math.round(value*100)}%`,
      note: value == null ? (play.side ? sideWord(play.side) : 'consigliata') : '' });

    /** il colpo parte: forza 0…1, effetto −1…1 */
    function strike({ power, side = 0, source = 'keys' }){
      if (!play || play.phase !== 'aim' || play.readyIn > 0 || shown !== 'playing') return false;
      const c = play.club, lie = SURFACE[play.lie]?.lie ?? 1, p = clamp(power, 0, 1), sd = c.putt ? 0 : clamp(side, -1, 1);
      swingIn.setEnabled(false);
      play.from = { ...match.ball };
      play.sim = createShot({ hole: hole(), from: play.from, wind: match.wind, launch: launch({ club: c, power: p, aim: absAim(), side: sd, lie }) });
      play.phase = 'flight'; play.struckAt = now(); play.bounces = 0; play.chargeT0 = null; play.shotClub = c; play.shotPower = p;
      match.shots++;
      match.round?.stroke();
      const pct = Math.round(p*100), words = c.putt ? powerWord(p) : `${powerWord(p)} · ${sideWord(sd)}`;
      ui.call(''); ui.setHint('');
      ui.setPower({ show: true, value: p, need: play.need.power, text: `${pct}%`, note: words, holdMs: T.powerShowMs });
      ctx.phase('play'); ctx.phone(`Forza ${pct}%, ${c.putt ? powerWord(p) : sideWord(sd)}`, [30], 'confirm');
      if (a){
        if (c.putt) a.tone(1250, .05, { type: 'triangle', gain: .28 });
        else { a.noise(.07, { gain: .55, freq: 2600, q: 1.6 }); a.tone(210, .09, { type: 'triangle', gain: .35, slideTo: 120 }); a.noise(.5, { gain: .12 + .16*p, freq: 900, q: .5, delay: .03 }); }
      }
      if (source === 'phone' && !c.putt) ctx.store.set('ref', Math.round(model.ref));
      panelKey = ''; showPanel();
      return true;
    }

    function afterShow(next){ play.phase = 'show'; play.after = next; }
    function landed(){
      const res = play.sim.result(), h = hole(), r = match.round, c = play.shotClub;
      const far = Math.round(res.totalM);
      play.showMode = 'rest'; play.timer = T.restS;
      if (match.range) return landedRange(res, far);
      if (res.outcome === 'holed'){
        const out = r.holed(), e = out.entry;
        play.hideBall = true; play.showMode = 'holed'; play.timer = T.holedS;
        match.ball = { ...h.pin };
        ui.call(e.name, e.strokes === 1 ? 'Al primo colpo!' : `In ${e.strokes} colpi`, e.strokes <= e.par ? 'good' : 'info');
        scene?.cheer(e.strokes <= e.par ? 3600 : 1800);
        ctx.phone(`${e.name}! Buca ${e.hole + 1} in ${e.strokes}`, e.strokes <= e.par ? [60, 40, 140] : [50], 'confirm');
        if (a){ a.tone(900, .07, { type: 'triangle', gain: .3 }); a.tone(620, .09, { type: 'triangle', gain: .3, delay: .09 }); a.noise(.12, { gain: .25, freq: 500, q: 2, delay: .05 });
          if (e.strokes <= e.par) a.tune([[523, .11], [659, .11], [784, .11], [1047, .3]], { gain: .3 }); else a.tune([[523, .12], [659, .22]], { gain: .26 }); }
        return afterShow(out.roundOver ? 'finish' : 'hole');
      }
      if (res.outcome === 'water' || res.outcome === 'out'){
        const pen = r.penalty(), water = res.outcome === 'water';
        play.hideBall = true; play.timer = T.penaltyS;
        ui.call(water ? 'Acqua' : 'Fuori campo', 'Un colpo di penalità: si rigioca da dove eri', 'bad');
        ctx.phone(water ? 'Acqua: un colpo di penalità' : 'Fuori campo: un colpo di penalità', [80], 'status');
        if (a){ if (water){ a.noise(.45, { gain: .5, freq: 1100, q: .7 }); a.tone(520, .3, { gain: .2, slideTo: 140 }); } else a.tone(200, .3, { type: 'sawtooth', gain: .14, slideTo: 110 }); }
        match.ball = { ...play.from };                     // si torna dove si era
        return pen.limit ? pickUp() : afterShow('aim');
      }
      match.ball = { ...res.end };
      play.dist = distToPin(h, res.end.x, res.end.y); play.lie = res.surface; panelKey = ''; showPanel();
      if (!c.putt && far > match.longest) match.longest = far;
      const toPin = distToPin(h, res.end.x, res.end.y), s = res.surface;
      const near = `${meters(toPin)} alla buca`;
      if (r.strokes >= MAX_STROKES) return pickUp();
      if (s === 'green') ui.call(c.putt ? (toPin < 1 ? 'Vicinissima' : 'Ancora un putt') : 'Sul green', near, c.putt ? 'info' : 'good');
      else if (s === 'bunker') ui.call('Nella sabbia', near, 'bad');
      else if (s === 'rough') ui.call('Erba alta', near, 'info');
      else ui.call(`${far} m`, near, 'info');
      if (s === 'green' && !c.putt) scene?.cheer(1200);
      ctx.phone(`${SURFACE_TEXT[s]}: ${near}`, [], 'status');
      r.pass();
      afterShow('aim');
    }
    function pickUp(){
      const out = match.round.pickUp();
      play.hideBall = true; play.timer = T.pickS;
      ui.call('Palla raccolta', `Dopo ${MAX_STROKES} colpi si passa alla buca dopo`, 'bad');
      ctx.phone(`Palla raccolta dopo ${MAX_STROKES} colpi`, [40], 'status');
      afterShow(out.roundOver ? 'finish' : 'hole');
    }
    function landedRange(res, far){
      const st = station(), c = play.shotClub;
      play.timer = T.rangeS;
      if (res.outcome === 'holed'){ match.holedPutts++; play.hideBall = true; ui.call('In buca!', c.putt ? 'Bel putt' : 'Dritta in buca', 'good'); a?.tune([[523, .1], [784, .22]], { gain: .28 }); }
      else if (res.outcome === 'water' || res.outcome === 'out') ui.call('Fuori campo', 'Qui non costa nulla: riprova', 'info');
      else if (c.putt || st.club === 'pw') ui.call(`${meters(res.toPinM)} dalla buca`, c.putt ? powerWord(play.shotPower) : `Colpo da ${far} m`, 'info');
      else ui.call(`${far} m`, `${c.name} · volo ${Math.round(res.carryM)} m`, 'info');
      if (res.outcome === 'rest' && !c.putt){ if (far > match.longest) match.longest = far; if (far > match.bests[match.station]) match.bests[match.station] = far; }
      ctx.phone(res.outcome === 'holed' ? 'In buca!' : c.putt ? `${meters(res.toPinM)} dalla buca` : `${c.name}: ${far} m`, [], 'status');
      match.stationShots++;
      if (match.shots >= T.rangeShots) return afterShow('finish');
      if (match.stationShots >= STATION_SHOTS){ match.station = (match.station + 1) % STATIONS.length; match.stationShots = 0; }
      afterShow('station');
    }
    function nextAfterShow(){
      const next = play.after; play.after = null;
      if (next === 'finish') return finishMatch();
      if (next === 'hole'){ match.round.nextHole(); return startHole(HOLES[match.round.hole]); }
      if (next === 'station'){ const st = station(); match.ball = { ...st.from }; scene?.cut(); }
      toAim();
    }
    function finishMatch(){
      const rec = ctx.store.get('records', null) || {}, r = match.round;
      const drive = Math.max(rec.drive || 0, match.longest);
      if (match.range){
        match.final = { range: true, longest: match.longest, holedPutts: match.holedPutts, shots: match.shots,
          stations: STATIONS.map((st, i) => ({ name: clubById(st.club).name, text: st.club === 'putter' ? `${match.holedPutts} in buca` : match.bests[i] ? `${match.bests[i]} m` : '—' })) };
        ctx.store.set('records', { ...rec, drive });
      } else {
        const total = r.total(), isBest = rec.best == null || total.strokes < rec.best;
        match.final = { card: r.players[0].card, total, isBest, best: isBest ? total.strokes : rec.best, drive: match.longest };
        ctx.store.set('records', { ...rec, best: isBest ? total.strokes : rec.best, drive, rounds: (rec.rounds || 0) + 1 });
      }
      go('finish');
    }
    function enterResults(){
      if (!match?.final){ go('menu'); return; }
      ui.setResults(match.final);
      scene?.setHole(HOLES[0]);
      ui.show('results'); scene?.cut(); ctx.phase('over');
      ctx.phone(match.final.range ? 'Pratica finita' : `Giro finito: ${match.final.total.strokes} colpi (${relText(match.final.total.diff)})`, [40], 'status');
      a?.tune([[392, .12], [523, .12], [659, .12], [784, .3]], { gain: .28 });
    }
    function enterPause(){
      swingIn.setEnabled(false);
      if (play){ play.left = play.right = false; play.chargeT0 = null; }
      ui.setPause({ platform: !ownPause });
      ui.show('pause', { hud: true }); ctx.phase('pause');
      ctx.phone('Pausa', [], 'status');
    }
    function resumePlay(){
      loop.resetClock();
      if (play.phase === 'aim'){ play.readyIn = Math.max(play.readyIn, T.resumeArmS); ui.setHint(aimHint()); }
      ui.show(null, { hud: true }); ctx.phase(play.phase === 'aim' ? 'aim' : 'play');
    }

    // ---------- simulazione a passo fisso: avanza solo in partita ----------
    function step(dtMs){
      if (!play) return;
      const dt = dtMs/1000;
      if (play.phase === 'aim'){
        if (play.readyIn > 0){ play.readyIn -= dt; if (play.readyIn <= 0) swingIn.setEnabled(true); }
        const d = (play.right ? 1 : 0) - (play.left ? 1 : 0);
        if (d){ play.aimDeg = clamp(play.aimDeg + d*(play.club.putt ? T.aimPuttDps : T.aimKeyDps)*dt, -SWING.aimMaxDeg, SWING.aimMaxDeg); swingIn.aim = play.aimDeg; }
      } else if (play.phase === 'flight'){
        const s = play.sim;
        s.step();
        if (s.bounces !== play.bounces){
          play.bounces = s.bounces;
          if (a && s.phase !== 'done'){ if (s.surface === 'bunker') a.noise(.2, { gain: .4, freq: 520, type: 'lowpass' }); else a.noise(.06, { gain: .32/Math.sqrt(s.bounces), freq: 260, type: 'lowpass' }); }
        }
        if (s.phase === 'done') landed();
      } else {
        play.timer -= dt;
        if (play.timer <= 0){ if (play.phase === 'intro') toAim(); else nextAfterShow(); }
      }
    }
    const loop = createFixedLoop({ step, render: k => { alpha = k; }, stepMs: PHYS.stepS*1000 });

    const view = { mode: 'beauty', ball: { x: 0, y: 0, z: 0 }, from: { x: 0, y: 0 }, aim: 0, putt: false, clubKind: 'iron', ready: false, charge: 0, swingMs: null, lineLen: 0, showBall: true };
    scope.frames(t => {
      if (shown === 'playing') loop.tick(t); else alpha = 0;
      const inGame = (shown === 'playing' || shown === 'paused') && play && match?.hole;
      view.mode = 'beauty';
      if (inGame){
        const ph = play.phase, c = ph === 'flight' || ph === 'show' ? play.shotClub || play.club : play.club;
        view.mode = ph === 'intro' ? 'intro' : ph === 'aim' ? 'aim' : ph === 'flight' ? 'flight' : play.showMode;
        view.putt = !!c.putt; view.clubKind = kindOf(c); view.aim = absAim();
        view.ready = phoneOn() ? swingIn.ready : play.readyIn <= 0;
        view.lineLen = play.lineLen; view.showBall = !play.hideBall;
        view.swingMs = play.struckAt != null ? now() - play.struckAt : null;
        if (ph === 'flight' && play.sim){
          const b = play.sim.ball, k = alpha*PHYS.stepS;
          view.ball.x = b.x + b.vx*k; view.ball.y = b.y + b.vy*k; view.ball.z = Math.max(0, b.z + b.vz*k);
          view.from = play.from;
        } else { view.ball.x = match.ball.x; view.ball.y = match.ball.y; view.ball.z = 0; view.from = ph === 'show' ? play.from : match.ball; }
        view.charge = 0;
        if (ph === 'aim'){
          if (play.chargeT0 != null){ const p = chargeFromHold(now() - play.chargeT0); view.charge = p ?? 0; if (shown === 'playing') showKeyPower(p ?? 0); }
          showPanel();
        }
      }
      scene?.render(t, view);
    });

    // qualche uccellino ogni tanto: il campo è vivo
    scope.interval(() => {
      if (disposed || !a || (shown !== 'playing' && shown !== 'title') || chirp.next() > .2) return;
      const f = chirp.range(2300, 3400), n = chirp.int(2, 4);
      for (let i = 0; i < n; i++) a.tone(f*(1 + i*.04), .07, { gain: .05, slideTo: f*1.25, delay: i*.11 });
    }, 1600);

    // ---------- telefono ----------
    const mine = seat => { const f = ctx.focus(); return f == null || seat === f; };
    function onSwing(events){
      for (const e of events){
        if (!play || play.phase !== 'aim' || shown !== 'playing') return;
        if (e.type === 'ready'){
          ui.setHint(aimHint()); ctx.phone('Pronto', [45], 'confirm'); a?.tone(880, .08, { type: 'triangle', gain: .25 });
        } else if (e.type === 'unready'){
          ui.setHint(aimHint()); ctx.phone('Mira di nuovo, poi telefono fermo verso il basso', [], 'hint');
        } else if (e.type === 'practice'){
          ui.setHint('Swing di prova: non conta. Per colpire, tieni prima il telefono fermo verso il basso.');
          ctx.phone('Swing di prova. Per colpire: telefono fermo verso il basso', [], 'hint');
        } else if (e.type === 'shot'){
          let power;
          if (e.mode === 'putt') power = puttPowerFromPeak(e.peakDps);
          else { power = model.power(e.peakDps); model.add(e.peakDps); }
          play.lastSwing = { mode: e.mode, peakDps: Math.round(e.peakDps), twistDeg: Math.round(e.twistDeg), side: e.side, power, ref: Math.round(model.ref) };
          strike({ power, side: e.side, source: 'phone' });
        }
      }
    }
    ctx.on('frame', (seat, f) => {
      if (disposed || !mine(seat) || !f) return;
      if (ui.screen){ swingIn.feed(f); tilt.feed(f); return; }
      if (shown !== 'playing' || !play) return;
      const before = swingIn.aim;
      const ev = swingIn.feed(f);
      if (play.phase === 'aim'){
        if (swingIn.aim !== before) play.aimDeg = swingIn.aim;
        if (ev.length) onSwing(ev);
      }
    });
    ctx.on('cand', (seat, c) => {
      if (disposed || !mine(seat) || c?.kind !== 'angular-peak' || c.phase !== 'peak') return;
      if (ui.screen){
        if (now() - screenSince < (shown === 'results' ? T.resultsGuardMs : T.menuGuardMs)) return;
        if (shown === 'setup' && !trial && Number.isFinite(c.data?.peakDps)){
          trial = clamp(c.data.peakDps, 300, 1300); refreshSetup(); screenSince = now();
          ctx.phone('Swing letto, va bene così', [30], 'confirm');
          return;
        }
        ui.confirm();
        return;
      }
      if (shown !== 'playing' || !play || play.phase !== 'aim') return;         // palla in volo o chiamata a schermo: lo swing non conta
      onSwing(swingIn.cand(c));
      // se i campioni del telefono non arrivano più, il colpo in attesa parte lo stesso
      if (swingIn.pending) scope.timeout(() => { if (!disposed && swingIn.pending) onSwing(swingIn.flush()); }, SWING.backWaitMs + SWING.twistAfterMs + 260);
    });
    ctx.on('life', () => sync());

    // ---------- tastiera e mouse ----------
    const canHit = () => shown === 'playing' && play && play.phase === 'aim' && play.readyIn <= 0;
    // il tempo è quello dell'evento, non di quando viene servito: su un computer lento un tocco resta un tocco
    const stamp = e => (e?.timeStamp > 0 ? e.timeStamp : now());
    const chargeStart = e => { if (canHit() && play.chargeT0 == null) play.chargeT0 = stamp(e); };
    const chargeEnd = e => {
      if (!play || play.chargeT0 == null) return;
      const held = stamp(e) - play.chargeT0; play.chargeT0 = null;
      if (canHit()) strike({ power: chargeFromHold(held) ?? play.need.power, side: play.side });
    };
    function changeClub(d){
      if (!canHit()) return;
      if (match.range){ match.station = (match.station + STATIONS.length - d) % STATIONS.length; match.stationShots = 0; match.ball = { ...station().from }; play.manual = false; play.aimDeg = 0; swingIn.aim = 0; scene?.cut(); }
      else { const i = clamp(CLUBS.indexOf(play.club) - d, 0, CLUBS.length - 1); play.club = CLUBS[i]; play.manual = true; }
      prepareShot(); showKeyPower(); ui.setHint(aimHint());
    }
    scope.listen(window, 'keydown', e => {
      if (disposed || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (shown === 'playing' && play){
        let used = true;
        if (k === 'Escape' || k === 'p') actions.pause();
        else if (k === 'ArrowLeft') play.left = true;
        else if (k === 'ArrowRight') play.right = true;
        else if (k === 'ArrowUp' || k === 'w'){ if (!e.repeat) changeClub(1); }
        else if (k === 'ArrowDown' || k === 's'){ if (!e.repeat) changeClub(-1); }
        else if (k === 'a' || k === 'd'){ if (canHit() && !play.club.putt){ play.side = clamp(play.side + (k === 'a' ? -.25 : .25), -1, 1); showKeyPower(); } }
        else if (k === ' '){ if (!e.repeat) chargeStart(e); }
        else if (k === 'Enter'){ if (!e.repeat && canHit() && play.chargeT0 == null) strike({ power: play.need.power, side: play.side }); }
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
      else if (e.key === ' '){ if (shown === 'playing' && play.chargeT0 != null) e.preventDefault(); chargeEnd(e); }
    });
    scope.listen(window, 'blur', () => { if (play){ play.left = play.right = false; play.chargeT0 = null; } });
    scope.listen(ui.canvas, 'pointermove', e => {
      if (!canHit() || e.pointerType === 'touch' || phoneOn()) return;
      const r = ui.canvas.getBoundingClientRect();
      play.aimDeg = clamp(((e.clientX - r.left)/r.width - .5)*2*T.mouseAimDeg*(play.club.putt ? .4 : 1), -SWING.aimMaxDeg, SWING.aimMaxDeg); swingIn.aim = play.aimDeg;
    });
    scope.listen(ui.canvas, 'pointerdown', e => { if (e.button === 0) chargeStart(e); });
    scope.listen(window, 'pointerup', e => chargeEnd(e));

    sync();
    return {
      dispose(){ disposed = true; },
      /** per le prove nel browser: stato leggibile, nessun comando */
      get debug(){
        const r = match?.round;
        return { shown, mode, phase: play?.phase ?? null, hole: r ? r.hole : null, strokes: r ? r.strokes : null, ball: match ? { ...match.ball } : null,
          dist: play?.dist ?? null, club: play?.club?.id ?? null, lie: play?.lie ?? null, need: play?.need?.power ?? null, aimDeg: play?.aimDeg ?? 0, side: play?.side ?? 0,
          ready: !!play && play.phase === 'aim' && play.readyIn <= 0, phoneReady: swingIn.ready, enabled: swingIn.enabled, swingMode: swingIn.mode,
          simPhase: play?.sim?.phase ?? null, flying: play?.sim ? { ...play.sim.ball } : null, lastSwing: play?.lastSwing ?? null, ref: Math.round(model.ref),
          card: r ? r.players[0].card : [], total: r ? r.total() : null, shots: match?.shots ?? 0, station: match?.station ?? 0, longest: match?.longest ?? 0,
          calls: scene?.calls ?? 0, final: match?.final ?? null };
      },
    };
  },
};
