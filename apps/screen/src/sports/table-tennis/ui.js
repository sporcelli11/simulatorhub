// Tennis tavolo · schermate e sovrimpressioni (DOM e SVG). Titolo, preparazione, tabellone compatto in alto a sinistra,
// chiamate brevi al centro, pausa, risultati. Nessuna logica di gioco: riceve dati e chiama le azioni. Tutti gli
// ascoltatori passano dallo scope. In campo l'interfaccia è discreta: il tempo del colpo si legge nella scena (anello sul
// punto di contatto), qui resta solo una riga sottile. L'interfaccia avvisa la scena con eventi sul canvas
// ('tt-cheer', 'tt-stamp', 'tt-callout'): applausi e scritte sospese non chiedono altri fili a chi lega il gioco.
import { LEVELS, LEVEL_IDS } from './sim/cpu.js';
import * as SWING from './input/swing.js';

const CENTER_U = Number.isFinite(SWING.WINDOW?.centerU) ? SWING.WINDOW.centerU : .35;

const SVG = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'g', 'circle', 'rect', 'path', 'line', 'ellipse', 'text']);
function h(tag, attrs = {}, ...kids){
  const e = SVG_TAGS.has(tag) ? document.createElementNS(SVG, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)){
    if (v == null || v === false) continue;
    if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
}

export const MODES = Object.freeze({
  match: { name: 'Partita', note: 'Al meglio di 3 game', games: 3 },
  short: { name: 'Partita breve', note: 'Un game a 11 punti', games: 1 },
  training: { name: 'Allenamento', note: 'La macchina serve, tu rispondi', games: 0 },
});
const EXIT = 'Torna al centro sportivo';

// la mano tiene il telefono come una racchetta: stretta di mano, schermo di lato
function gripArt(){
  return h('svg', { class: 'tt-art tt-art-grip', viewBox: '0 0 220 220', role: 'img', 'aria-label': 'La mano stringe il telefono in basso, come il manico di una racchetta' },
    h('circle', { class: 'tt-art-halo', cx: 110, cy: 96, r: 86 }),
    h('g', { class: 'tt-art-swing' },
      h('rect', { class: 'tt-art-phone', x: 84, y: 22, width: 52, height: 112, rx: 10 }),
      h('rect', { class: 'tt-art-glass', x: 91, y: 32, width: 38, height: 78, rx: 4 }),
      h('path', { class: 'tt-art-hand', d: 'M 74 118 q -8 26 6 52 l 16 34 h 40 l 10 -40 q 8 -28 -2 -48 q -4 -8 -12 -4 v 14 h -44 v -12 q -10 -6 -14 4 z' }),
      h('path', { class: 'tt-art-thumb', d: 'M 90 124 q 22 -12 44 0' })),
    h('path', { class: 'tt-art-strap', d: 'M 104 204 q 6 14 16 0' }));
}
// la regola del tempo: l'arco dopo il rimbalzo, tre momenti, tre direzioni
function timingArt(){
  return h('svg', { class: 'tt-art tt-art-rule', viewBox: '0 0 420 150', role: 'img', 'aria-label': 'Dopo il rimbalzo la pallina sale e scende: colpita presto va incrociata, nel punto più alto va al centro, tardi va lungo la linea' },
    h('line', { class: 'tt-art-table', x1: 14, y1: 126, x2: 406, y2: 126 }),
    h('path', { class: 'tt-art-arc', d: 'M 40 122 Q 210 -60 380 122' }),
    h('circle', { class: 'tt-art-ball is-early', cx: 112, cy: 66, r: 13 }),
    h('circle', { class: 'tt-art-ball is-now', cx: 210, cy: 31, r: 16 }),
    h('circle', { class: 'tt-art-ball is-late', cx: 308, cy: 66, r: 13 }),
    h('text', { class: 'tt-art-lab', x: 112, y: 112, 'text-anchor': 'middle', text: 'Presto' }),
    h('text', { class: 'tt-art-lab is-now', x: 210, y: 84, 'text-anchor': 'middle', text: 'A tempo' }),
    h('text', { class: 'tt-art-lab', x: 308, y: 112, 'text-anchor': 'middle', text: 'Tardi' }),
    h('text', { class: 'tt-art-dir', x: 112, y: 146, 'text-anchor': 'middle', text: 'incrociato' }),
    h('text', { class: 'tt-art-dir', x: 210, y: 146, 'text-anchor': 'middle', text: 'centro' }),
    h('text', { class: 'tt-art-dir', x: 308, y: 146, 'text-anchor': 'middle', text: 'lungolinea' }));
}

export function createUi({ el, scope, act }){
  const btn = (label, name, cls, note = null) => {
    const b = h('button', { type: 'button', class: cls, 'data-act': name }, h('span', { class: 'tt-b-name', text: label }), note ? h('span', { class: 'tt-b-note', text: note }) : null);
    scope.listen(b, 'click', () => act(name));
    return b;
  };

  // --- titolo: logo in alto, modalità come tre pannelli in fila, livello dell'avversario come selettore a tre scatti ---
  const records = h('dl', { class: 'tt-records' });
  const levelName = h('strong', { class: 'tt-level-name' }), levelNote = h('span', { class: 'tt-level-note' });
  const pips = LEVEL_IDS.map(id => h('i', { class: 'tt-pip', 'data-level': id }));
  const levelBtn = h('button', { type: 'button', class: 'tt-level', 'data-act': 'level', 'aria-label': 'Livello dell\'avversario' },
    h('span', { class: 'tt-level-cap', text: 'Avversario' }), h('span', { class: 'tt-pips', 'aria-hidden': 'true' }, pips), levelName, levelNote);
  scope.listen(levelBtn, 'click', () => act('level'));
  const title = h('section', { class: 'tt-screen tt-title', hidden: true, 'aria-label': 'Tennis tavolo, menu del gioco' },
    h('header', { class: 'tt-brand' },
      h('p', { class: 'tt-kicker', text: 'SimulatorHub Open · Piazza delle Lanterne' }),
      h('h1', { class: 'tt-logo' }, h('span', { text: 'Tennis' }), h('span', { class: 'tt-logo-2', text: 'tavolo' })),
      h('p', { class: 'tt-tagline', text: 'Scambi veloci, tutto di polso. Il telefono è la racchetta.' })),
    h('aside', { class: 'tt-card tt-records-card', 'aria-label': 'I tuoi record' }, h('h2', { class: 'tt-card-h', text: 'I tuoi record' }), records),
    h('nav', { class: 'tt-menu tt-deck', 'aria-label': 'Modalità' },
      ...Object.entries(MODES).map(([id, m], i) => btn(m.name, id, `tt-mode tt-mode-${i + 1}`, m.note)),
      h('div', { class: 'tt-deck-side' }, levelBtn, btn(EXIT, 'exit', 'tt-link'))),
    h('p', { class: 'tt-foot', text: 'Frecce e Invio, mouse, oppure il telefono: inclinalo per scorrere, uno swing per scegliere.' }));

  // --- preparazione ---
  const setupMode = h('p', { class: 'tt-kicker' });
  const setupSteps = h('ol', { class: 'tt-steps' });
  const handBtn = btn('Mano: destra', 'hand', 'tt-btn');
  const trial = h('p', { class: 'tt-trial', role: 'status' });
  const setup = h('section', { class: 'tt-screen tt-setup', hidden: true, 'aria-label': 'Preparazione' },
    h('div', { class: 'tt-card tt-brief' },
      h('div', { class: 'tt-brief-head' }, setupMode, h('h2', { class: 'tt-h2', text: 'Prima di giocare' })),
      h('div', { class: 'tt-brief-grid' },
        h('div', { class: 'tt-brief-art' }, gripArt()),
        setupSteps,
        h('div', { class: 'tt-rule' }, h('h3', { class: 'tt-h3', text: 'Il tempo decide la direzione' }), timingArt())),
      h('p', { class: 'tt-safety', text: 'Laccio da polso consigliato. Tieni 1 metro libero attorno a te.' }),
      trial,
      h('div', { class: 'tt-menu tt-actions' }, btn('Inizia', 'begin', 'tt-btn tt-primary'), handBtn, btn('Menu del gioco', 'menu', 'tt-btn'))));

  // --- in campo: tabellone compatto in alto a sinistra, scambio sotto, chiamata al centro, una riga discreta in basso ---
  const tag = h('p', { class: 'tt-tag' });
  const mkSide = cls => {
    const serve = h('i', { class: 'tt-serve', title: 'Al servizio' }), name = h('span', { class: 'tt-side-name' }), pts = h('strong', { class: 'tt-pts' }), games = h('span', { class: 'tt-games' });
    return { node: h('div', { class: `tt-side ${cls}` }, serve, name, games, pts), serve, name, pts, games };
  };
  const you = mkSide('is-you'), cpu = mkSide('is-cpu');
  const mid = h('span', { class: 'tt-mid' });
  const board = h('div', { class: 'tt-board', role: 'status', 'aria-label': 'Punteggio' }, h('div', { class: 'tt-board-head' }, tag, mid), you.node, cpu.node);
  const rallyN = h('strong'), rallyCap = h('span');
  const rally = h('div', { class: 'tt-rally' }, rallyCap, rallyN);
  const callBig = h('strong'), callSmall = h('span');
  const call = h('div', { class: 'tt-call', role: 'status', 'aria-live': 'polite' }, callBig, callSmall);
  const marker = h('i', { class: 'tt-marker' }), stamp = h('i', { class: 'tt-stamp', hidden: true });
  const cU = CENTER_U*100/3;      // la riga mostra u da −1,5 a +1,5
  const timing = h('div', { class: 'tt-timing', 'aria-hidden': 'true' },
    h('div', { class: 'tt-bar' },
      h('span', { class: 'tt-zone is-l', style: `left:${50 - 100/3}%;width:${100/3 - cU}%` }),
      h('span', { class: 'tt-zone is-c', style: `left:${50 - cU}%;width:${cU*2}%` }),
      h('span', { class: 'tt-zone is-r', style: `left:${50 + cU}%;width:${100/3 - cU}%` }),
      stamp, marker));
  const hint = h('p', { class: 'tt-hint' });
  const powerFill = h('i'), powerVal = h('b'), spinVal = h('b');
  const power = h('div', { class: 'tt-power', hidden: true },
    h('span', { text: 'Forza' }), h('div', { class: 'tt-power-bar' }, h('em', { class: 'is-soft' }), h('em', { class: 'is-long' }), powerFill), powerVal, spinVal);
  const pauseBtn = h('button', { type: 'button', class: 'tt-pause-btn', tabindex: -1, text: 'Pausa' });
  scope.listen(pauseBtn, 'click', e => { e.stopPropagation(); act('pause'); });
  const hud = h('div', { class: 'tt-hud', hidden: true }, h('div', { class: 'tt-score' }, board, rally), h('div', { class: 'tt-corner' }, pauseBtn), call, h('div', { class: 'tt-low' }, hint, timing), power);

  // --- pausa ---
  const pauseTitle = h('h2', { class: 'tt-h2' }), pauseNote = h('p', { class: 'tt-note' });
  const pause = h('section', { class: 'tt-screen tt-pause', hidden: true, 'aria-label': 'Pausa' },
    h('div', { class: 'tt-card tt-timeout' }, h('p', { class: 'tt-kicker', text: 'Time out' }), pauseTitle, pauseNote,
      h('div', { class: 'tt-menu tt-actions tt-col' }, btn('Riprendi', 'resume', 'tt-btn tt-primary'), btn('Menu del gioco', 'menu', 'tt-btn'), btn(EXIT, 'exit', 'tt-btn'))));

  // --- risultati ---
  const resKicker = h('p', { class: 'tt-kicker' }), resHead = h('h2', { class: 'tt-verdict' }), resTable = h('div', { class: 'tt-sheet', role: 'table', 'aria-label': 'Punteggio per game' });
  const resStats = h('dl', { class: 'tt-stats' }), resBest = h('p', { class: 'tt-best' });
  const results = h('section', { class: 'tt-screen tt-results', hidden: true, 'aria-label': 'Risultati' },
    h('div', { class: 'tt-card tt-final' }, resKicker, resHead, resTable, resStats, resBest,
      h('div', { class: 'tt-menu tt-actions' }, btn('Rigioca', 'again', 'tt-btn tt-primary'), btn('Menu del gioco', 'menu', 'tt-btn'), btn(EXIT, 'exit', 'tt-btn'))));

  const canvas = h('canvas', { class: 'tt-canvas', 'aria-hidden': 'true' });
  const fail = h('p', { class: 'tt-fail', hidden: true, text: 'Questo browser non riesce a mostrare la scena 3D.' });
  const root = h('div', { class: 'tt-root' }, canvas, fail, hud, title, setup, pause, results);
  el.append(root);
  scope.defer(() => root.remove());

  const screens = { title, setup, pause, results };
  let current = null, lastMarker = '', stampTimer = 0, lastRally = 0;
  const tell = (type, detail) => { try { canvas.dispatchEvent(new CustomEvent(type, { detail })); } catch { /* la scena può non esserci */ } };
  const menuOf = name => [...(screens[name]?.querySelectorAll('.tt-menu button') || [])];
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
      const hn = handBtn.querySelector('.tt-b-name'); if (hn) hn.textContent = `Mano: ${hand === 'left' ? 'sinistra' : 'destra'}`;
      setupMode.textContent = mode === 'training' ? MODES[mode].name : `${MODES[mode].name} · avversario ${LEVELS[level].name.toLowerCase()}`;
      const steps = phone ? [
        ['Impugna', 'Stringi il telefono in basso, come per una stretta di mano: è il manico della racchetta.'],
        ['Colpisci', 'La racchetta si sposta da sola. Fai lo swing quando la pallina rimbalza dalla tua parte: se parti un po\' prima, il colpo aspetta la pallina.'],
        ['Direzione', 'Dritto o rovescio li sceglie il verso del tuo swing. Presto va incrociato, tardi lungo la linea.'],
        ['Forza', 'Swing deciso: colpo profondo. Troppo piano resta corta, troppo forte va lunga.'],
        ['Servizio', 'La pallina si alza da sola: colpiscila quando è in alto. Il telefono resta sempre in mano.'],
      ] : [
        ['Colpisci', 'Barra spaziatrice o clic quando la pallina è nel punto più alto dopo il rimbalzo.'],
        ['Forza', 'Frecce su e giù, oppure tieni premuto Maiusc per un colpo forte.'],
        ['Effetto', 'Tieni premuto W per il topspin, S per il taglio. Non serve per giocare.'],
        ['Pausa', 'Esc oppure P. La racchetta si sposta da sola.'],
      ];
      setupSteps.replaceChildren(...steps.map(([a, b], i) => h('li', {}, h('i', { class: 'tt-step-n', text: String(i + 1) }), h('strong', { text: a }), h('span', { text: b }))));
      setup.classList.toggle('no-phone', !phone);
      trial.textContent = trialText || '';
      trial.classList.toggle('is-ok', !!trialOk);
    },
    setTag(text){ tag.textContent = text; },
    /** tabellone: { training, points [tu, avversario], games, serverSide, level, streak, best } */
    setBoard(s){
      board.classList.toggle('is-training', !!s.training);
      if (s.training){
        you.name.textContent = 'Serie'; you.pts.textContent = String(s.streak); you.games.textContent = '';
        cpu.name.textContent = 'Migliore'; cpu.pts.textContent = String(s.best); cpu.games.textContent = '';
        you.serve.classList.add('is-off'); cpu.serve.classList.add('is-off'); mid.textContent = 'Risposte di fila';
        return;
      }
      you.name.textContent = 'Tu'; cpu.name.textContent = 'Avversario';
      you.pts.textContent = String(s.points[0]); cpu.pts.textContent = String(s.points[1]);
      you.serve.classList.toggle('is-off', s.serverSide !== 0); cpu.serve.classList.toggle('is-off', s.serverSide !== 1);
      const need = Math.floor(s.gamesTotal/2) + 1;
      const dots = n => (need > 1 ? Array.from({ length: need }, (_, i) => h('i', { class: `tt-game-dot${i < n ? ' is-won' : ''}` })) : []);
      you.games.replaceChildren(...dots(s.games[0])); cpu.games.replaceChildren(...dots(s.games[1]));
      mid.textContent = s.deuce ? 'Vantaggi' : need > 1 ? `Game ${s.games[0] + s.games[1] + 1}` : 'Game unico';
    },
    setRally(n, cap = 'Scambio'){
      rallyCap.textContent = cap; rallyN.textContent = String(n); rally.classList.toggle('is-hot', n >= 6); rally.classList.toggle('is-zero', !(n > 0));
      if (n !== lastRally){ lastRally = n; if (n > 0 && n % 10 === 0){ tell('tt-callout', { text: `${cap} ${n}!`, tone: 'win' }); tell('tt-cheer', .6); } }
    },
    /** chiamata dell'arbitro: big, small, tono 'win' | 'lose' | 'info' */
    call(big, small = '', tone = 'info'){
      callBig.textContent = big || ''; callSmall.textContent = small || '';
      call.className = `tt-call is-${tone}`;
      if (big){ void call.offsetWidth; call.classList.add('is-on'); }
      tell('tt-call', !!big);                                                     // con la chiamata a schermo la scritta sospesa della scena tace
      if (big && tone !== 'info') tell('tt-cheer', tone === 'win' ? 1 : .45);      // il pubblico applaude i punti
    },
    setHint(t){ if (hint.textContent !== t) hint.textContent = t; },
    /** riga del tempo: u in unità di finestra (null: nessuna pallina in arrivo) */
    setTiming(u){
      const key = u == null ? '' : `${Math.round((50 + Math.max(-1.5, Math.min(1.5, u))*100/3)*5)/5}`;
      if (key === lastMarker) return;
      lastMarker = key;
      timing.classList.toggle('is-live', u != null);
      timing.classList.toggle('is-in', u != null && Math.abs(u) <= 1);
      if (u != null) marker.style.left = `${key}%`;
    },
    /** segno lasciato dallo swing: sulla riga e, nella scena, un lampo sul punto di contatto (fuori finestra: «Fuori tempo») */
    stamp(u, ok){
      tell('tt-stamp', { u, ok: !!ok });
      stamp.hidden = false; stamp.style.left = `${50 + Math.max(-1.5, Math.min(1.5, u))*100/3}%`;
      stamp.className = `tt-stamp ${ok ? 'is-ok' : 'is-bad'}`;
      clearTimeout(stampTimer); stampTimer = scope.timeout(() => { stamp.hidden = true; }, 1100);
    },
    setPower({ show, strength = .5, spin = 0 }){
      power.hidden = !show; if (!show) return;
      powerFill.style.width = `${Math.round(strength*100)}%`;
      powerVal.textContent = strength < .08 ? 'troppo piano' : strength > .9 ? 'troppo forte' : strength < .3 ? 'piano' : strength < .65 ? 'medio' : 'forte';
      spinVal.textContent = spin > 0 ? 'topspin' : spin < 0 ? 'taglio' : '';
    },
    setPause({ platform }){
      pauseTitle.textContent = platform ? 'Telefono scollegato o schermo spento' : 'Pausa';
      pauseNote.textContent = platform ? 'Riaccendi lo schermo del telefono e ricollegalo, poi riprendi. Il gioco è fermo.' : 'Il gioco è fermo. Esc o P per riprendere.';
    },
    /** risultati: { mode, level, won, games: [[tu, avv], …], gamesWon, longest, pointsWon, pointsTotal, records, newLongest } */
    setResults(r){
      resKicker.textContent = `${MODES[r.mode].name} finita · avversario ${LEVELS[r.level].name.toLowerCase()}`;
      resHead.textContent = r.won ? 'Hai vinto' : 'Ha vinto l\'avversario';
      results.classList.toggle('is-won', !!r.won);
      const row = (name, i, win) => h('div', { class: `tt-sheet-row${win ? ' is-win' : ''}`, role: 'row' },
        h('span', { class: 'tt-sheet-name', role: 'rowheader', text: name }),
        ...r.games.map(g => h('span', { class: `tt-sheet-cell${g[i] > g[1 - i] ? ' is-top' : ''}`, role: 'cell', text: String(g[i]) })),
        r.games.length > 1 ? h('strong', { class: 'tt-sheet-tot', role: 'cell', text: String(r.gamesWon[i]) }) : null);
      resTable.replaceChildren(
        h('div', { class: 'tt-sheet-row is-head', role: 'row' }, h('span', { class: 'tt-sheet-name' }), ...r.games.map((_, k) => h('span', { class: 'tt-sheet-cell', role: 'columnheader', text: r.games.length > 1 ? `Game ${k + 1}` : 'Punti' })), r.games.length > 1 ? h('span', { class: 'tt-sheet-tot', role: 'columnheader', text: 'Game' }) : null),
        row('Tu', 0, r.won), row('Avversario', 1, !r.won));
      dl(resStats, [['Scambio più lungo', `${r.longest} colpi`], ['Punti vinti', `${r.pointsWon} su ${r.pointsTotal}`]]);
      const w = r.records?.wins?.[r.level] || 0;
      resBest.textContent = [r.newLongest ? 'Nuovo record di scambio' : `Record di scambio: ${r.records?.longest || r.longest} colpi`, `Vittorie a livello ${LEVELS[r.level].name.toLowerCase()}: ${w}`].join(' · ');
      resBest.classList.toggle('is-new', !!r.newLongest);
    },
    showFail(){ fail.hidden = false; },
  };
}
