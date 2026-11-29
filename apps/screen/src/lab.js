// Schermo · laboratorio delle registrazioni etichettate (MS-P3-05, MS-P3-08). Con il consenso di chi gioca registra i
// campioni e i candidati del telefono scelto mentre lo schermo chiede gesti noti (conto alla rovescia, suono, finestra
// di tempo); alla fine mostra il riepilogo e permette di scaricare il file JSON Lines. Nulla va a un server.

import { createRecorder, scoreWindows } from '../../../packages/platform/src/recording.js';
import { randomToken } from '../../../packages/protocol/src/signal.js';
import { LAB_PLANS, fastPlan } from './lab-plans.js';
import { APP_VERSION } from '../../shared/version.js';

const COUNTDOWN_MS = 1500;

export function createLab({ $, app, now, sendFb }){
  const fast = new URLSearchParams(location.search).has('labfast');
  let run = null, audio = null, lastFile = null;

  // elenco dei piani
  $('lab-plans').innerHTML = LAB_PLANS.map((p, i) => `<label class="plan"><input type="radio" name="plan" value="${p.id}"${i ? '' : ' checked'}> ${p.title}</label>`).join('');
  const chosen = () => LAB_PLANS.find(p => p.id === (document.querySelector('input[name="plan"]:checked')?.value)) || LAB_PLANS[0];
  const refresh = () => {
    const seat = app.focus && app.seats.get(app.focus);
    const ok = !!seat && seat.session.state === 'ready' && $('lab-consent').checked && !run;
    $('lab-start').disabled = !ok;
    const p = chosen();
    $('lab-info').textContent = `${p.grip} ${p.space}`;
    $('lab-hint').textContent = !seat ? 'Collega prima un telefono.' : seat.session.state !== 'ready' ? 'Il telefono deve essere «pronto».' : !$('lab-consent').checked ? 'Serve il consenso per registrare.' : '';
  };
  document.querySelectorAll('input[name="plan"]').forEach(x => x.addEventListener('change', refresh));
  $('lab-consent').addEventListener('change', refresh);
  setInterval(refresh, 500);

  function beep(){
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; g.gain.value = .15;
      o.connect(g).connect(audio.destination);
      o.start(); o.stop(audio.currentTime + .12);
    } catch { /* senza audio resta il testo */ }
  }

  $('lab-start').addEventListener('click', () => {
    const s = app.seats.get(app.focus);
    if (!s) return;
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { /* */ }
    const plan = fast ? fastPlan(chosen()) : chosen();
    const c = s.caps || {};
    const rec = createRecorder({
      created: new Date().toISOString().slice(0, 10), anonSid: randomToken().slice(0, 12),
      device: { platform: c.platform, browser: c.browser }, caps: c, axes: { order: c.axisOrder, sign: c.accSign },
      clock: { offsetMs: s.clock.offset, rttMs: s.clock.rtt }, plan: { game: plan.game, title: plan.title }, app: APP_VERSION,
    });
    const queue = plan.steps.flatMap(st => Array.from({ length: st.reps }, (_, i) => ({ ...st, n: i + 1 })));
    run = { s, plan, rec, queue, i: 0, start: now(), peaks: [], labels: [] };
    app.recorder = { seat: s.id, rec, onPeak: c => run?.peaks.push({ t: c.t }) };
    $('lab-result').hidden = true;
    $('lab-run').hidden = false;
    sendFb(s, 'hint', 'lab', `Registrazione: ${plan.title}. Segui lo schermo.`);
    next();
  });

  function next(){
    if (!run) return;
    if (run.i >= run.queue.length) return finish();
    const step = run.queue[run.i];
    const total = run.queue.filter(x => x.gesture === step.gesture).length;
    $('lab-say').textContent = step.say;
    $('lab-count').textContent = step.neg ? '' : `${step.n} di ${total}`;
    $('lab-cue').textContent = 'Preparati…';
    $('lab-cue').className = 'cue wait';
    setTimeout(() => {
      if (!run) return;
      const s = run.s, cue = now();
      // finestra sull'orologio del telefono (offset = telefono − schermo)
      const off = s.clock.offset ?? 0;
      const label = { game: run.plan.game, gesture: step.gesture, n: step.n, cue, t0: cue + off, t1: cue + step.windowMs + off, neg: !!step.neg };
      run.rec.label(label);
      run.labels.push(label);
      beep();
      $('lab-cue').textContent = step.neg ? 'Muoviti normalmente' : 'ORA!';
      $('lab-cue').className = 'cue go';
      sendFb(s, 'confirm', 'cue', step.neg ? 'Muoviti normalmente, senza colpi' : `${step.say}: ORA!`, [60]);
      setTimeout(() => {
        if (!run) return;
        $('lab-cue').textContent = '';
        $('lab-cue').className = 'cue';
        run.i++;
        setTimeout(next, step.restMs);
      }, step.windowMs);
    }, COUNTDOWN_MS);
  }

  function finish(){
    const { rec, plan, s, start, labels } = run;
    const score = scoreWindows(labels, run.peaks);
    const st = rec.stats();
    lastFile = { name: `simulatorhub-${plan.id}-${new Date().toISOString().slice(0, 10)}.jsonl`, text: rec.toJSONL() };
    app.recorder = null;
    run = null;
    $('lab-run').hidden = true;
    $('lab-result').hidden = false;
    const pct = x => (x == null ? '—' : `${Math.round(x*100)}%`);
    $('lab-summary').innerHTML = score.gestures.map(g => g.neg
      ? `<li><b>${g.gesture}</b>: ${g.falsePos} gesti riconosciuti senza volerlo (${g.falsePosPerMin?.toFixed(1) ?? '—'} al minuto)</li>`
      : `<li><b>${g.gesture}</b>: riconosciuti ${g.hit} su ${g.n} (${pct(g.recall)}), doppi ${g.double}, reazione mediana ${g.reactionP50 ?? '—'} ms</li>`).join('')
      + `<li class="muted">${st.frames} campioni, ${st.cands} candidati, ${Math.round((now() - start)/1000)} s · solo il riconoscimento attuale (picco della velocità angolare): le primitive del golf e del bowling arriveranno dopo questi dati</li>`;
    $('lab-file').textContent = `${lastFile.name} · ${(lastFile.text.length/1024).toFixed(0)} kB`;
    sendFb(s, 'status', 'lab-done', 'Registrazione finita: grazie! Il file si scarica dallo schermo.');
    window.__simhubLab = { score, stats: st, file: lastFile };   // per le prove nel browser
  }

  $('lab-download').addEventListener('click', () => {
    if (!lastFile) return;
    const url = URL.createObjectURL(new Blob([lastFile.text], { type: 'application/x-ndjson' }));
    const a = document.createElement('a');
    a.href = url; a.download = lastFile.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
  $('lab-stop').addEventListener('click', () => { if (run){ run.queue.length = run.i; } });
  refresh();
}
