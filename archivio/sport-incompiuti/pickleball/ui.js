// Pickleball · schermate e sovrimpressioni (DOM). Titolo, preparazione con i telefoni animati che mostrano i movimenti,
// tabellone compatto in alto a sinistra, chiamate brevi al centro, una riga discreta in basso, pausa, risultati.
// Nessuna logica di gioco: riceve dati e chiama le azioni. Tutti gli ascoltatori passano dallo scope.
// Niente anelli né bersagli sul punto di contatto (richiesta dell'utente del 03/12): il tempo si legge dalla palla.
import { phoneDemo } from '../../../../shared/phone-demo.js';
import { LEVELS, LEVEL_IDS } from './sim/cpu.js';

function h(tag, attrs = {}, ...kids){
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)){
    if (v == null || v === false) continue;
    if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

export const MODES = Object.freeze({
  match: { name: 'Partita', note: 'Si vince a 11 punti', target: 11 },
  short: { name: 'Partita breve', note: 'Si vince a 7 punti', target: 7 },
  training: { name: 'Allenamento', note: 'La macchina tira, tu rispondi', target: 0 },
});
const EXIT = 'Torna al centro sportivo';
export const SAFETY = 'Laccio da polso consigliato. Tieni 1,5 metri liberi attorno a te.';

// i movimenti mostrati nella preparazione: telefono animato + parole semplici (+ il tasto, per chi gioca senza telefono)
const MOVES = [
  { kind: 'hold', name: 'Impugna', phone: 'Tieni il telefono in mano come il manico di una racchetta.', keys: 'Senza telefono si gioca con la tastiera o il mouse.' },
  { kind: 'swing-under', name: 'Servizio', phone: 'La palla cade e rimbalza da sola. Dopo il rimbalzo muovi il telefono dal basso verso l\'alto.', keys: 'La palla cade e rimbalza da sola. Dopo il rimbalzo premi Spazio o fai clic.' },
  { kind: 'swing-forehand', name: 'Colpo', phone: 'Quando la palla arriva, muovi il telefono come una racchetta. La racchetta va da sola sulla palla.', keys: 'Spazio o clic quando la palla arriva. Con Maiusc il colpo è forte.' },
  { kind: 'swing-soft', name: 'Palla corta', phone: 'Muovi il telefono piano: la palla cade corta, vicino alla rete.', keys: 'Tieni premuta la freccia giù e premi Spazio.' },
  { kind: 'swing-up', name: 'Pallonetto', phone: 'Muovi il telefono dal basso verso l\'alto, deciso: la palla va alta e lunga.', keys: 'Tieni premuta la freccia su e premi Spazio.' },
];
const RULES = [
  ['Il servizio', 'Si serve dal basso e in diagonale. La palla deve cadere oltre la zona arancione.'],
  ['Due rimbalzi', 'All\'inizio la palla deve rimbalzare una volta da chi risponde e una volta da chi ha servito.'],
  ['Zona arancione', 'Vicino alla rete non si colpisce al volo: lì la palla deve prima rimbalzare. Il gioco ti tiene dietro la riga.'],
  ['I punti', 'Regola semplice: ogni scambio vale un punto. Chi lo vince serve. Servono 2 punti di distacco.'],
];

export function createUi({ el, scope, act }){
  const btn = (label, name, cls, note = null) => {
    const b = h('button', { type: 'button', class: cls, 'data-act': name }, h('span', { class: 'pb-b-name', text: label }), note ? h('span', { class: 'pb-b-note', text: note }) : null);
    scope.listen(b, 'click', () => act(name));
    return b;
  };

  // --- titolo ---
  const records = h('dl', { class: 'pb-records' });
  const levelName = h('strong', { class: 'pb-level-name' }), levelNote = h('span', { class: 'pb-level-note' });
  const pips = LEVEL_IDS.map(id => h('i', { class: 'pb-pip', 'data-level': id }));
  const levelBtn = h('button', { type: 'button', class: 'pb-level', 'data-act': 'level', 'aria-label': 'Livello dell\'avversario' },
    h('span', { class: 'pb-level-cap', text: 'Avversario' }), h('span', { class: 'pb-pips', 'aria-hidden': 'true' }, pips), levelName, levelNote);
  scope.listen(levelBtn, 'click', () => act('level'));
  const title = h('section', { class: 'pb-screen pb-title', hidden: true, 'aria-label': 'Pickleball, menu del gioco' },
    h('header', { class: 'pb-brand' },
      h('p', { class: 'pb-kicker', text: 'SimulatorHub Open · Lido dei Pini' }),
      h('h1', { class: 'pb-logo', 'aria-label': 'Pickleball' }, h('span', { text: 'Pickle' }), h('span', { class: 'pb-logo-2' }, h('i', { class: 'pb-logo-ball', 'aria-hidden': 'true' }), 'ball')),
      h('p', { class: 'pb-tagline', text: 'Un campo piccolo, una palla lenta, tanti scambi. Il telefono è la racchetta.' })),
    h('nav', { class: 'pb-menu pb-modes', 'aria-label': 'Modalità' },
      ...Object.entries(MODES).map(([id, m], i) => btn(m.name, id, `pb-mode pb-mode-${i + 1}`, m.note)),
      h('div', { class: 'pb-modes-side' }, levelBtn, btn(EXIT, 'exit', 'pb-link'))),
    h('aside', { class: 'pb-card pb-records-card', 'aria-label': 'I tuoi record' }, h('h2', { class: 'pb-card-h', text: 'I tuoi record' }), records),
    h('p', { class: 'pb-foot', text: 'Frecce e Invio, mouse, oppure il telefono: inclinalo verso destra o verso sinistra per scorrere, muovilo come una racchetta per scegliere.' }));

  // --- preparazione: i movimenti si VEDONO ---
  const setupMode = h('p', { class: 'pb-kicker' });
  const moveText = [];
  const moves = h('ol', { class: 'pb-moves' }, MOVES.map(m => {
    const txt = h('p', { class: 'pb-move-text' }); moveText.push(txt);
    return h('li', { class: 'pb-move' }, phoneDemo(m.kind, { size: 118 }), h('strong', { class: 'pb-move-name', text: m.name }), txt);
  }));
  const rules = h('ul', { class: 'pb-rules' }, RULES.map(([a, b]) => h('li', {}, h('strong', { text: a }), h('span', { text: b }))));
  const handBtn = btn('Mano: destra', 'hand', 'pb-btn');
  const trial = h('p', { class: 'pb-trial', role: 'status' });
  const setup = h('section', { class: 'pb-screen pb-setup', hidden: true, 'aria-label': 'Preparazione' },
    h('div', { class: 'pb-card pb-brief' },
      h('div', { class: 'pb-brief-head' }, setupMode, h('h2', { class: 'pb-h2', text: 'Come si gioca' })),
      moves,
      h('p', { class: 'pb-tip', text: 'Se colpisci presto la palla va in diagonale. Se colpisci tardi va dritta, lungo la linea.' }),
      rules,
      h('div', { class: 'pb-brief-foot' }, h('p', { class: 'pb-safety', text: SAFETY }), trial),
      h('div', { class: 'pb-menu pb-actions' }, btn('Inizia', 'begin', 'pb-btn pb-primary'), handBtn, btn('Menu del gioco', 'menu', 'pb-btn'))));

  // --- in campo ---
  const tag = h('span', { class: 'pb-tag' }), goal = h('span', { class: 'pb-goal' });
  const mkSide = cls => {
    const serve = h('i', { class: 'pb-serve', title: 'Al servizio' }), name = h('span', { class: 'pb-side-name' }), pts = h('strong', { class: 'pb-pts' });
    return { node: h('div', { class: `pb-side ${cls}` }, serve, name, pts), serve, name, pts };
  };
  const you = mkSide('is-you'), cpu = mkSide('is-cpu');
  const board = h('div', { class: 'pb-board', role: 'status', 'aria-label': 'Punteggio' }, h('div', { class: 'pb-board-head' }, tag, goal), you.node, cpu.node);
  const rallyN = h('strong'), rallyCap = h('span');
  const rally = h('div', { class: 'pb-rally' }, rallyCap, rallyN);
  const callBig = h('strong'), callSmall = h('span');
  const call = h('div', { class: 'pb-call', role: 'status', 'aria-live': 'polite' }, callBig, callSmall);
  const flash = h('div', { class: 'pb-flash', 'aria-hidden': 'true' });
  const hint = h('p', { class: 'pb-hint' });
  const keys = h('p', { class: 'pb-keys', hidden: true });
  const pauseBtn = h('button', { type: 'button', class: 'pb-pause-btn', tabindex: -1, text: 'Pausa' });
  scope.listen(pauseBtn, 'click', e => { e.stopPropagation(); act('pause'); });
  const hud = h('div', { class: 'pb-hud', hidden: true }, h('div', { class: 'pb-score' }, board, rally), pauseBtn, flash, call, h('div', { class: 'pb-low' }, hint, keys));

  // --- pausa ---
  const pauseTitle = h('h2', { class: 'pb-h2' }), pauseNote = h('p', { class: 'pb-note' });
  const pause = h('section', { class: 'pb-screen pb-pause', hidden: true, 'aria-label': 'Pausa' },
    h('div', { class: 'pb-card pb-timeout' }, h('p', { class: 'pb-kicker', text: 'Pausa' }), pauseTitle, pauseNote,
      h('div', { class: 'pb-menu pb-actions pb-col' }, btn('Riprendi', 'resume', 'pb-btn pb-primary'), btn('Menu del gioco', 'menu', 'pb-btn'), btn(EXIT, 'exit', 'pb-btn'))));

  // --- risultati ---
  const resKicker = h('p', { class: 'pb-kicker' }), resHead = h('h2', { class: 'pb-verdict' });
  const resYou = h('strong'), resCpu = h('strong');
  const resScore = h('div', { class: 'pb-final-score', role: 'img' }, h('div', { class: 'pb-fs is-you' }, h('span', { text: 'Tu' }), resYou), h('i', { text: '–' }), h('div', { class: 'pb-fs is-cpu' }, resCpu, h('span', { text: 'Avversario' })));
  const resStats = h('dl', { class: 'pb-stats' }), resBest = h('p', { class: 'pb-best' });
  const results = h('section', { class: 'pb-screen pb-results', hidden: true, 'aria-label': 'Risultati' },
    h('div', { class: 'pb-card pb-final' }, resKicker, resHead, resScore, resStats, resBest,
      h('div', { class: 'pb-menu pb-actions' }, btn('Rigioca', 'again', 'pb-btn pb-primary'), btn('Menu del gioco', 'menu', 'pb-btn'), btn(EXIT, 'exit', 'pb-btn'))));

  const canvas = h('canvas', { class: 'pb-canvas', 'aria-hidden': 'true' });
  const fail = h('p', { class: 'pb-fail', hidden: true, text: 'Questo browser non riesce a mostrare la scena 3D.' });
  const root = h('div', { class: 'pb-root' }, canvas, fail, hud, title, setup, pause, results);
  el.append(root);
  scope.defer(() => root.remove());

  const screens = { title, setup, pause, results };
  let current = null, flashTimer = 0;
  const menuOf = name => [...(screens[name]?.querySelectorAll('.pb-menu button') || [])];
  const dl = (node, rows) => node.replaceChildren(...rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })]));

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
    setLevel(id){
      const L = LEVELS[id]; levelName.textContent = L.name; levelNote.textContent = L.note;
      pips.forEach((p, i) => p.classList.toggle('is-on', i <= LEVEL_IDS.indexOf(id)));
      levelBtn.dataset.level = id;
    },
    setRecords(rec){
      const w = rec?.wins || {};
      dl(records, [
        ['Vittorie', LEVEL_IDS.map(id => `${LEVELS[id].name} ${w[id] || 0}`).join(' · ')],
        ['Scambio più lungo', rec?.longest ? `${rec.longest} colpi` : 'ancora nessuno'],
        ['Allenamento', rec?.streak ? `${rec.streak} risposte di fila` : 'ancora nessuna serie'],
      ]);
    },
    setSetup({ mode, level, phone, hand, trialText, trialOk }){
      const hn = handBtn.querySelector('.pb-b-name'); if (hn) hn.textContent = `Mano: ${hand === 'left' ? 'sinistra' : 'destra'}`;
      setupMode.textContent = mode === 'training' ? `${MODES[mode].name} · ${MODES[mode].note.toLowerCase()}` : `${MODES[mode].name} · ${MODES[mode].note.toLowerCase()} · avversario ${LEVELS[level].name.toLowerCase()}`;
      MOVES.forEach((m, i) => { const t = phone ? m.phone : m.keys; if (moveText[i].textContent !== t) moveText[i].textContent = t; });
      setup.classList.toggle('no-phone', !phone);
      if (trial.textContent !== (trialText || '')) trial.textContent = trialText || '';
      trial.classList.toggle('is-ok', !!trialOk);
    },
    setTag(text, goalText = ''){ tag.textContent = text; goal.textContent = goalText; },
    /** tabellone: { training, points [tu, avversario], server, streak, best, gamePoint } */
    setBoard(s){
      board.classList.toggle('is-training', !!s.training);
      if (s.training){
        you.name.textContent = 'Di fila'; you.pts.textContent = String(s.streak);
        cpu.name.textContent = 'Record'; cpu.pts.textContent = String(s.best);
        you.serve.classList.add('is-off'); cpu.serve.classList.add('is-off');
        return;
      }
      you.name.textContent = 'Tu'; cpu.name.textContent = 'Avversario';
      you.pts.textContent = String(s.points[0]); cpu.pts.textContent = String(s.points[1]);
      you.serve.classList.toggle('is-off', s.server !== 0); cpu.serve.classList.toggle('is-off', s.server !== 1);
      you.node.classList.toggle('is-point', s.gamePoint === 0); cpu.node.classList.toggle('is-point', s.gamePoint === 1);
    },
    setRally(n, cap = 'Scambio'){ rallyCap.textContent = cap; rallyN.textContent = String(n); rally.classList.toggle('is-hot', n >= 8); rally.classList.toggle('is-zero', !(n > 0)); },
    /** chiamata dell'arbitro: big, small, tono 'win' | 'lose' | 'info' */
    call(big, small = '', tone = 'info'){
      callBig.textContent = big || ''; callSmall.textContent = small || '';
      call.className = `pb-call is-${tone}`;
      if (big){ void call.offsetWidth; call.classList.add('is-on'); flash.classList.remove('is-on'); }
    },
    /** parola breve al centro (Perfetto, Presto, Fuori tempo…): sparisce da sola */
    flash(text, tone = 'info'){
      if (call.classList.contains('is-on') && callBig.textContent) return;
      flash.textContent = text || ''; flash.className = `pb-flash is-${tone}`;
      if (!text) return;
      void flash.offsetWidth; flash.classList.add('is-on');
      clearTimeout(flashTimer); flashTimer = scope.timeout(() => flash.classList.remove('is-on'), 950);
    },
    setHint(t){ if (hint.textContent !== t) hint.textContent = t; },
    /** promemoria dei tasti (solo senza telefono) */
    setKeys(text){ keys.hidden = !text; if (keys.textContent !== (text || '')) keys.textContent = text || ''; },
    setPause({ platform }){
      pauseTitle.textContent = platform ? 'Telefono scollegato o schermo spento' : 'Gioco fermo';
      pauseNote.textContent = platform ? 'Riaccendi lo schermo del telefono e ricollegalo, poi riprendi. Il gioco è fermo.' : 'Riprendi quando vuoi: Esc o P.';
    },
    /** risultati: { mode, level, won, points [tu, avv], longest, pointsWon, pointsTotal, records, newLongest } */
    setResults(r){
      resKicker.textContent = `${MODES[r.mode].name} finita · avversario ${LEVELS[r.level].name.toLowerCase()}`;
      resHead.textContent = r.won ? 'Hai vinto' : 'Ha vinto l\'avversario';
      results.classList.toggle('is-won', !!r.won);
      resYou.textContent = String(r.points[0]); resCpu.textContent = String(r.points[1]);
      resScore.setAttribute('aria-label', `Tu ${r.points[0]}, avversario ${r.points[1]}`);
      dl(resStats, [['Scambio più lungo', `${r.longest} colpi`], ['Colpi buoni', String(r.goodHits)], ['Errori dell\'avversario', String(r.cpuErrors)]]);
      const w = r.records?.wins?.[r.level] || 0;
      resBest.textContent = [r.newLongest ? 'Nuovo record di scambio' : `Record di scambio: ${r.records?.longest || r.longest} colpi`, `Vittorie a livello ${LEVELS[r.level].name.toLowerCase()}: ${w}`].join(' · ');
      resBest.classList.toggle('is-new', !!r.newLongest);
    },
    showFail(){ fail.hidden = false; },
  };
}
