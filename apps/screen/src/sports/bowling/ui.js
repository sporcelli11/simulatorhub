// Bowling · schermate e sovrimpressioni (DOM). Titolo, preparazione, tabellone, pausa, risultati. Nessuna logica di
// gioco: riceve dati e chiama le azioni. Tutti gli ascoltatori passano dallo scope.
import { PIN_SPOTS } from './sim/physics.js';

const SVG = 'http://www.w3.org/2000/svg';
function h(tag, attrs = {}, ...kids){
  const svg = ['svg', 'g', 'circle', 'rect', 'path', 'line'].includes(tag);
  const e = svg ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)){
    if (v == null || v === false) continue;
    if (k === 'class') e.setAttribute('class', v); else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

export const MODES = Object.freeze({
  full: { name: 'Partita', note: '10 frame, punteggio vero con strike e spare', frames: 10 },
  quick: { name: 'Partita veloce', note: '5 frame, per una sfida breve', frames: 5 },
  training: { name: 'Allenamento', note: 'Tiri liberi, birilli sempre nuovi, nessun punteggio', frames: 0 },
});

// figura di profilo: il braccio fa il pendolo con il telefono in mano (animazione CSS, ferma se il sistema lo chiede)
function demo(){
  return h('svg', { class: 'bw-demo', viewBox: '0 0 240 250', role: 'img', 'aria-label': 'Il braccio va indietro e poi avanti come un pendolo, con il telefono in mano' },
    h('path', { class: 'bw-demo-arc', d: 'M 62 172 A 92 92 0 0 0 206 150' }),
    h('line', { class: 'bw-demo-floor', x1: 20, y1: 236, x2: 220, y2: 236 }),
    h('path', { class: 'bw-demo-body', d: 'M 120 96 L 116 168 L 100 234 M 116 168 L 138 234' }),
    h('circle', { class: 'bw-demo-head', cx: 122, cy: 62, r: 20 }),
    h('g', { class: 'bw-demo-arm' },
      h('line', { x1: 120, y1: 98, x2: 120, y2: 178 }),
      h('rect', { class: 'bw-demo-phone', x: 111, y: 170, width: 18, height: 34, rx: 4 })),
  );
}

export function createUi({ el, scope, act }){
  const btn = (label, name, cls = 'bw-btn', note = null) => {
    const b = h('button', { type: 'button', class: cls, 'data-act': name }, h('span', { class: 'bw-row-name', text: label }), note ? h('span', { class: 'bw-row-note', text: note }) : null);
    scope.listen(b, 'click', () => act(name));
    return b;
  };
  const exitLabel = 'Torna al centro sportivo';

  // --- titolo ---
  const best = h('p', { class: 'bw-best' });
  const title = h('section', { class: 'bw-screen bw-title', hidden: true, 'aria-label': 'Bowling, menu del gioco' },
    h('div', { class: 'bw-title-block' },
      h('p', { class: 'bw-kicker', text: 'Dieci birilli, un pendolo' }),
      h('h1', { class: 'bw-logo', text: 'Bowling' }),
      best),
    h('nav', { class: 'bw-menu bw-rows', 'aria-label': 'Modalità' },
      ...Object.entries(MODES).map(([id, m]) => btn(m.name, id, 'bw-row', m.note)),
      btn(exitLabel, 'exit', 'bw-row bw-row-exit')),
    h('p', { class: 'bw-foot', text: 'Frecce e Invio, mouse, oppure il telefono: inclinalo per scorrere, uno swing per scegliere.' }));

  // --- preparazione ---
  const setupMode = h('p', { class: 'bw-kicker' });
  const setupSteps = h('ol', { class: 'bw-steps' });
  const trial = h('p', { class: 'bw-trial', role: 'status' });
  const setup = h('section', { class: 'bw-screen bw-setup', hidden: true, 'aria-label': 'Preparazione' },
    h('div', { class: 'bw-setup-demo' }, demo()),
    h('div', { class: 'bw-setup-text' },
      setupMode,
      h('h2', { class: 'bw-h2', text: 'Come si tira' }),
      setupSteps,
      h('p', { class: 'bw-safety', text: 'Laccio da polso consigliato. Tieni libero lo spazio davanti e dietro: almeno 2 metri.' }),
      trial,
      h('div', { class: 'bw-menu bw-actions' }, btn('Inizia', 'begin', 'bw-btn bw-primary'), btn('Menu del gioco', 'menu'))));

  // --- tabellone e sovrimpressioni di gioco ---
  const board = h('div', { class: 'bw-board', role: 'table', 'aria-label': 'Tabellone' });
  const rack = h('div', { class: 'bw-rack', 'aria-hidden': 'true' }, ...PIN_SPOTS.map(s =>
    h('i', { class: 'bw-rack-pin', style: `left:${50 + s.x/.4572*42}%;top:${86 - (s.y - PIN_SPOTS[0].y)/.792*72}%` })));
  const modeTag = h('p', { class: 'bw-mode' });
  const announce = h('div', { class: 'bw-announce', role: 'status', 'aria-live': 'polite' }, h('strong'), h('span'));
  const hint = h('p', { class: 'bw-hint' });
  const power = h('i'), hook = h('i');
  const meters = h('div', { class: 'bw-meters' },
    h('div', { class: 'bw-meter' }, h('span', { text: 'Forza' }), h('div', { class: 'bw-meter-bar' }, power), h('b', { class: 'bw-meter-val' })),
    h('div', { class: 'bw-meter' }, h('span', { text: 'Effetto' }), h('div', { class: 'bw-meter-bar bw-meter-mid' }, hook), h('b', { class: 'bw-meter-val' })));
  const pauseBtn = h('button', { type: 'button', class: 'bw-pause-btn', tabindex: -1, text: 'Pausa' });
  scope.listen(pauseBtn, 'click', e => { e.stopPropagation(); act('pause'); });
  const hud = h('div', { class: 'bw-hud', hidden: true },
    h('div', { class: 'bw-top' }, h('div', { class: 'bw-top-left' }, modeTag, board), rack),
    announce,
    h('div', { class: 'bw-bottom' }, hint, meters, pauseBtn));

  // --- pausa ---
  const pauseTitle = h('h2', { class: 'bw-h2' }), pauseNote = h('p', { class: 'bw-note' });
  const pause = h('section', { class: 'bw-screen bw-pause', hidden: true, 'aria-label': 'Pausa' },
    h('div', { class: 'bw-sheet' }, pauseTitle, pauseNote,
      h('div', { class: 'bw-menu bw-actions bw-col' }, btn('Riprendi', 'resume', 'bw-btn bw-primary'), btn('Menu del gioco', 'menu'), btn(exitLabel, 'exit'))));

  // --- risultati ---
  const resKicker = h('p', { class: 'bw-kicker' }), resScore = h('p', { class: 'bw-score' }), resStats = h('p', { class: 'bw-stats' }), resBest = h('p', { class: 'bw-best' });
  const resBoard = h('div', { class: 'bw-board bw-board-res', role: 'table', 'aria-label': 'Tabellone finale' });
  const results = h('section', { class: 'bw-screen bw-results', hidden: true, 'aria-label': 'Risultati' },
    h('div', { class: 'bw-results-col' }, resKicker, resScore, resStats, resBest, resBoard,
      h('div', { class: 'bw-menu bw-actions' }, btn('Rigioca', 'again', 'bw-btn bw-primary'), btn('Menu del gioco', 'menu'), btn(exitLabel, 'exit'))));

  const canvas = h('canvas', { class: 'bw-canvas', 'aria-hidden': 'true' });
  const fail = h('p', { class: 'bw-fail', hidden: true, text: 'Questo browser non riesce a mostrare la scena 3D.' });
  const root = h('div', { class: 'bw-root' }, canvas, fail, hud, title, setup, pause, results);
  el.append(root);
  scope.defer(() => root.remove());

  const screens = { title, setup, pause, results };
  let current = null;
  const menuOf = name => [...(screens[name]?.querySelectorAll('.bw-menu button') || [])];

  function fillBoard(node, score, cur = -1){
    node.replaceChildren(...score.frames.map((fr, i) => {
      const last = i === score.frames.length - 1, n = last ? 3 : 2;
      const marks = Array.from({ length: n }, (_, k) => h('span', { class: 'bw-mark', text: fr.marks[k] ?? '' }));
      return h('div', { class: `bw-frame${i === cur ? ' is-now' : ''}${last ? ' is-last' : ''}`, role: 'cell' },
        h('span', { class: 'bw-frame-n', text: String(i + 1) }), h('div', { class: 'bw-marks' }, marks), h('strong', { class: 'bw-total', text: fr.total ?? '' }));
    }));
  }

  return {
    canvas, root,
    get screen(){ return current; },
    /** mostra una schermata ('title' | 'setup' | 'pause' | 'results') o nessuna (null: si gioca); hud a parte */
    show(name, { hud: withHud = false, focus = 0 } = {}){
      current = name;
      for (const [k, s] of Object.entries(screens)) s.hidden = k !== name;
      hud.hidden = !withHud;
      root.dataset.screen = name || 'play';
      const m = menuOf(name);
      if (m.length) m[Math.min(focus, m.length - 1)].focus({ preventScroll: true });
      else if (document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) document.activeElement.blur();
    },
    /** sposta la scelta nel menu della schermata (frecce o inclinazione del telefono); true se si è mossa */
    move(d){
      const m = menuOf(current); if (!m.length) return false;
      const i = m.indexOf(document.activeElement), n = i < 0 ? 0 : Math.max(0, Math.min(m.length - 1, i + d));
      m[n].focus({ preventScroll: true });
      return n !== i;
    },
    /** conferma la voce scelta (swing del telefono) */
    confirm(){
      const m = menuOf(current); if (!m.length) return false;
      (m.includes(document.activeElement) ? document.activeElement : m[0]).click();
      return true;
    },
    setBest(b){
      const parts = [b?.full != null ? `partita ${b.full}` : null, b?.quick != null ? `veloce ${b.quick}` : null].filter(Boolean);
      best.textContent = parts.length ? `Il tuo record: ${parts.join(' · ')}` : 'Nessun record ancora: la pista è tua.';
    },
    setSetup({ mode, phone, trialText, trialOk }){
      setupMode.textContent = MODES[mode].name;
      const steps = phone ? [
        ['Impugna', 'Telefono in una mano, braccio rilassato lungo il fianco.'],
        ['Mira', 'Telefono dritto davanti a te: inclinalo a destra o a sinistra per spostare la freccia.'],
        ['Tira', 'Braccio indietro, poi avanti come un pendolo. Accompagna il braccio in avanti: il telefono resta in mano.'],
        ['Effetto', 'Ruota il polso mentre il braccio viene avanti: la palla curva.'],
      ] : [
        ['Mira', 'Frecce sinistra e destra, oppure muovi il mouse.'],
        ['Forza', 'Frecce su e giù, oppure la rotellina.'],
        ['Effetto', 'Tasti A e D: la palla curva a sinistra o a destra.'],
        ['Tira', 'Barra spaziatrice o clic. Esc mette in pausa.'],
      ];
      setupSteps.replaceChildren(...steps.map(([a, b]) => h('li', {}, h('strong', { text: a }), h('span', { text: b }))));
      setup.classList.toggle('no-phone', !phone);
      trial.textContent = trialText || '';
      trial.classList.toggle('is-ok', !!trialOk);
    },
    setMode(text){ modeTag.textContent = text; },
    setScore(score, cur){ board.hidden = !score; if (score) fillBoard(board, score, cur); },
    setRack(standing){ [...rack.children].forEach((p, i) => p.classList.toggle('is-down', !standing.includes(i + 1))); },
    announce(big, small = ''){
      announce.children[0].textContent = big || ''; announce.children[1].textContent = small || '';
      announce.classList.remove('is-on');
      if (big){ void announce.offsetWidth; announce.classList.add('is-on'); }
    },
    setHint(t){ hint.textContent = t; },
    setMeters({ show, power: p = 0, hook: k = 0, kmh = 0 }){
      meters.hidden = !show;
      if (!show) return;
      power.style.width = `${Math.round(p*100)}%`;
      meters.querySelectorAll('.bw-meter-val')[0].textContent = `${kmh} km/h`;
      hook.style.left = `${50 + Math.min(0, k)*50}%`; hook.style.width = `${Math.abs(k)*50}%`;
      meters.querySelectorAll('.bw-meter-val')[1].textContent = k === 0 ? 'dritto' : k < 0 ? 'a sinistra' : 'a destra';
    },
    setPause({ platform }){
      pauseTitle.textContent = platform ? 'Telefono scollegato o schermo spento' : 'Pausa';
      pauseNote.textContent = platform ? 'Riaccendi lo schermo del telefono e ricollegalo, poi riprendi. La partita è ferma.' : 'La partita è ferma. Esc o P per riprendere.';
    },
    setResults({ mode, score, best: b, isBest }){
      resKicker.textContent = `${MODES[mode].name} finita`;
      resScore.textContent = String(score.total);
      resStats.textContent = `${score.strikes} strike · ${score.spares} spare`;
      resBest.textContent = isBest ? 'Nuovo record personale' : `Record personale: ${b}`;
      resBest.classList.toggle('is-new', !!isBest);
      fillBoard(resBoard, score);
    },
    showFail(){ fail.hidden = false; },
  };
}
