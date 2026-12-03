// Golf · schermate e sovrimpressioni (DOM e SVG). Titolo, preparazione con i telefoni animati che MOSTRANO il movimento,
// pannello compatto in alto a sinistra, chiamate brevi al centro, una riga discreta in basso, pausa, cartellino finale.
// Nessuna logica di gioco: riceve dati e chiama le azioni. Tutti gli ascoltatori passano dallo scope.
// In campo niente cerchi o bersagli grandi: la mira è un filo a terra nella scena.
import { phoneDemo } from '../../../../shared/phone-demo.js';
import { HOLES, COURSE, holeLength } from './sim/course.js';
import { relText, scoreTone } from './sim/scoring.js';

const SVG = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'g', 'circle', 'rect', 'path', 'line', 'ellipse']);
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
  course: { name: 'Tre buche', note: `Par 3, par 4, par 3 · par ${COURSE.par} in tutto` },
  range: { name: 'Campo pratica', note: 'Colpi liberi e putt, senza punteggio' },
});
const EXIT = 'Torna al centro sportivo';
export const SAFETY = 'Laccio da polso consigliato. Tieni 1,5 metri liberi attorno a te e fai attenzione al soffitto e alle lampade.';

// i quattro momenti del colpo, con il movimento mostrato dal telefono animato
const PHONE_STEPS = [
  ['tilt-right', 'Mira', 'Tieni il telefono dritto davanti a te. Inclina il telefono verso destra o verso sinistra: la linea di mira gira.'],
  ['point-down', 'Pronto', 'Tieni il telefono fermo verso il basso, come un bastone. Quando vibra, sei pronto.'],
  ['swing-under', 'Colpisci', 'Fai oscillare il braccio come un pendolo: indietro e poi avanti. Più veloce, più lontano. Il telefono resta sempre in mano.'],
  ['swing-soft', 'Sul green', 'Vicino alla buca basta un movimento piccolo e lento.'],
];
const KEY_STEPS = [
  [['←', '→'], 'Mira', 'Le frecce girano la linea di mira. Anche il mouse.'],
  [['↑', '↓'], 'Bastone', 'Di solito va bene quello scelto dal gioco.'],
  [['Invio'], 'Colpisci', 'Invio: colpo consigliato. Oppure tieni premuto Spazio per scegliere la forza e lascia.'],
  [['A', 'D'], 'Curva', 'La palla curva a sinistra o a destra. Esc mette in pausa.'],
];

export function createUi({ el, scope, act }){
  const btn = (label, name, cls, note = null) => {
    const b = h('button', { type: 'button', class: cls, 'data-act': name }, h('span', { class: 'gf-b-name', text: label }), note ? h('span', { class: 'gf-b-note', text: note }) : null);
    scope.listen(b, 'click', () => act(name));
    return b;
  };

  // --- titolo ---
  const records = h('dl', { class: 'gf-records' });
  const title = h('section', { class: 'gf-screen gf-title', hidden: true, 'aria-label': 'Golf, menu del gioco' },
    h('header', { class: 'gf-brand' },
      h('p', { class: 'gf-kicker', text: `${COURSE.name} · tre buche in collina` }),
      h('h1', { class: 'gf-logo', text: 'Golf' }),
      h('p', { class: 'gf-tagline', text: 'Uno swing tranquillo, il green, la buca. Il telefono è il bastone.' })),
    h('aside', { class: 'gf-card gf-records-card', 'aria-label': 'I tuoi record' }, h('h2', { class: 'gf-card-h', text: 'I tuoi record' }), records),
    h('nav', { class: 'gf-menu gf-deck', 'aria-label': 'Modalità' },
      ...Object.entries(MODES).map(([id, m]) => btn(m.name, id, 'gf-mode', m.note)),
      btn(EXIT, 'exit', 'gf-link')),
    h('p', { class: 'gf-foot', text: 'Frecce e Invio, mouse, oppure il telefono: inclinalo per scorrere, uno swing per scegliere.' }));

  // --- preparazione ---
  const setupMode = h('p', { class: 'gf-kicker' });
  const steps = h('ol', { class: 'gf-steps' });
  const trial = h('p', { class: 'gf-trial', role: 'status' });
  const setup = h('section', { class: 'gf-screen gf-setup', hidden: true, 'aria-label': 'Preparazione' },
    h('div', { class: 'gf-card gf-brief' },
      h('div', { class: 'gf-brief-head' }, setupMode, h('h2', { class: 'gf-h2', text: 'Come si gioca' })),
      steps,
      h('p', { class: 'gf-safety', text: SAFETY }),
      trial,
      h('div', { class: 'gf-menu gf-actions' }, btn('Inizia', 'begin', 'gf-btn gf-primary'), btn('Menu del gioco', 'menu', 'gf-btn'))));
  let stepsKey = '';

  // --- in campo ---
  const pHole = h('span', { class: 'gf-p-hole' }), pStroke = h('span', { class: 'gf-p-stroke' });
  const pDist = h('strong', { class: 'gf-p-dist' }), pDistCap = h('span', { class: 'gf-p-cap' });
  const pClub = h('strong'), pLie = h('span');
  const windArrow = h('svg', { class: 'gf-wind-arrow', viewBox: '-12 -12 24 24', 'aria-hidden': 'true' }, h('path', { d: 'M 0 9 L 0 -7 M -5 -2 L 0 -8 L 5 -2' }));
  const pWind = h('span'), pTotal = h('span', { class: 'gf-p-total' });
  const panel = h('div', { class: 'gf-panel', role: 'status', 'aria-label': 'Buca, colpi, distanza, bastone, vento' },
    h('div', { class: 'gf-p-head' }, pHole, pStroke),
    h('div', { class: 'gf-p-main' }, pDist, pDistCap),
    h('div', { class: 'gf-p-row' }, h('span', { class: 'gf-p-key', text: 'Bastone' }), pClub, pLie),
    h('div', { class: 'gf-p-row' }, h('span', { class: 'gf-p-key', text: 'Vento' }), windArrow, pWind, pTotal));
  const callBig = h('strong'), callSmall = h('span');
  const call = h('div', { class: 'gf-call', role: 'status', 'aria-live': 'polite' }, callBig, callSmall);
  const hint = h('p', { class: 'gf-hint' });
  const powerFill = h('i'), powerTick = h('em'), powerVal = h('b'), powerNote = h('span');
  const power = h('div', { class: 'gf-power', hidden: true }, h('span', { class: 'gf-power-cap', text: 'Forza' }), h('div', { class: 'gf-power-bar' }, powerFill, powerTick), powerVal, powerNote);
  const pauseBtn = h('button', { type: 'button', class: 'gf-pause-btn', tabindex: -1, text: 'Pausa' });
  scope.listen(pauseBtn, 'click', e => { e.stopPropagation(); act('pause'); });
  const hud = h('div', { class: 'gf-hud', hidden: true }, panel, h('div', { class: 'gf-corner' }, pauseBtn), call, h('div', { class: 'gf-low' }, hint), power);

  // --- pausa ---
  const pauseTitle = h('h2', { class: 'gf-h2' }), pauseNote = h('p', { class: 'gf-note' });
  const pause = h('section', { class: 'gf-screen gf-pause', hidden: true, 'aria-label': 'Pausa' },
    h('div', { class: 'gf-card gf-timeout' }, h('p', { class: 'gf-kicker', text: 'Un attimo di pausa' }), pauseTitle, pauseNote,
      h('div', { class: 'gf-menu gf-actions gf-col' }, btn('Riprendi', 'resume', 'gf-btn gf-primary'), btn('Menu del gioco', 'menu', 'gf-btn'), btn(EXIT, 'exit', 'gf-btn'))));

  // --- risultati: il cartellino ---
  const resKicker = h('p', { class: 'gf-kicker' }), resHead = h('h2', { class: 'gf-verdict' }), resSub = h('p', { class: 'gf-verdict-sub' });
  const resCard = h('div', { class: 'gf-sheet', role: 'table', 'aria-label': 'Cartellino' }), resBest = h('p', { class: 'gf-best' });
  const results = h('section', { class: 'gf-screen gf-results', hidden: true, 'aria-label': 'Risultati' },
    h('div', { class: 'gf-card gf-final' }, resKicker, h('div', { class: 'gf-final-head' }, resHead, resSub), resCard, resBest,
      h('div', { class: 'gf-menu gf-actions' }, btn('Rigioca', 'again', 'gf-btn gf-primary'), btn('Menu del gioco', 'menu', 'gf-btn'), btn(EXIT, 'exit', 'gf-btn'))));

  const canvas = h('canvas', { class: 'gf-canvas', 'aria-hidden': 'true' });
  const fail = h('p', { class: 'gf-fail', hidden: true, text: 'Questo browser non riesce a mostrare la scena 3D.' });
  const root = h('div', { class: 'gf-root' }, canvas, fail, hud, title, setup, pause, results);
  el.append(root);
  scope.defer(() => root.remove());

  const screens = { title, setup, pause, results };
  let current = null, powerTimer = 0, last = {};
  const menuOf = name => [...(screens[name]?.querySelectorAll('.gf-menu button') || [])];
  const dl = (node, rows) => node.replaceChildren(...rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })]));
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };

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
    setRecords(rec){
      dl(records, [
        ['Giro migliore', rec?.best != null ? `${rec.best} colpi (${relText(rec.best - COURSE.par)})` : 'ancora nessuno'],
        ['Colpo più lungo', rec?.drive ? `${rec.drive} m` : 'ancora nessuno'],
        ['Giri finiti', String(rec?.rounds || 0)],
      ]);
    },
    setSetup({ mode, phone, trialText, trialOk }){
      setupMode.textContent = MODES[mode].name;
      const key = phone ? 'phone' : 'keys';
      if (key !== stepsKey){
        stepsKey = key;
        steps.replaceChildren(...(phone ? PHONE_STEPS : KEY_STEPS).map(([art, a, b], i) => h('li', { class: 'gf-step' },
          h('div', { class: 'gf-step-art' }, phone ? phoneDemo(art, { size: 132 }) : h('div', { class: 'gf-keys' }, art.map(k => h('kbd', { text: k })))),
          h('div', { class: 'gf-step-text' }, h('i', { class: 'gf-step-n', text: String(i + 1) }), h('strong', { text: a }), h('span', { text: b })))));
      }
      setup.classList.toggle('no-phone', !phone);
      put(trial, trialText || '');
      trial.classList.toggle('is-ok', !!trialOk);
    },
    /**
     * pannello: { head ('Buca 1 · Par 3'), stroke ('Colpo 2'), dist (m), distCap, club, lie, windSpeed, windRot (gradi rispetto
     * allo sguardo: 0 = soffia in avanti, 90 = verso destra), total (testo) }
     */
    setPanel(p){
      put(pHole, p.head || ''); put(pStroke, p.stroke || '');
      put(pDist, p.dist == null ? '' : p.dist < 20 ? `${(Math.round(p.dist*10)/10).toFixed(1).replace('.', ',')} m` : `${Math.round(p.dist)} m`);
      put(pDistCap, p.distCap || 'alla buca');
      put(pClub, p.club || ''); put(pLie, p.lie ? `· ${p.lie}` : '');
      const calm = !(p.windSpeed >= .5);
      put(pWind, calm ? 'calmo' : `${(Math.round(p.windSpeed*2)/2).toString().replace('.', ',')} m/s`);
      windArrow.style.visibility = calm ? 'hidden' : 'visible';
      const rot = Math.round((p.windRot || 0)/3)*3;
      if (rot !== last.rot){ last.rot = rot; windArrow.style.transform = `rotate(${rot}deg)`; }
      put(pTotal, p.total || '');
    },
    /** chiamata breve al centro: big, small, tono 'good' | 'bad' | 'info' */
    call(big, small = '', tone = 'info'){
      callBig.textContent = big || ''; callSmall.textContent = small || '';
      call.className = `gf-call is-${tone}`;
      if (big){ void call.offsetWidth; call.classList.add('is-on'); }
    },
    setHint(t){ put(hint, t || ''); },
    /**
     * forza: { show, value 0…1 (null: barra vuota), need 0…1 (tacca del colpo consigliato, o null), text, note, holdMs }
     * Dopo il colpo resta visibile per holdMs con il valore letto.
     */
    setPower({ show, value = null, need = null, text = '', note = '', holdMs = 0 }){
      clearTimeout(powerTimer);
      power.hidden = !show; if (!show) return;
      powerFill.style.width = `${Math.round((value ?? 0)*100)}%`;
      powerTick.hidden = need == null; if (need != null) powerTick.style.left = `${Math.round(need*100)}%`;
      put(powerVal, text); put(powerNote, note);
      power.classList.toggle('is-read', holdMs > 0);
      if (holdMs > 0) powerTimer = scope.timeout(() => { power.hidden = true; }, holdMs);
    },
    setPause({ platform }){
      pauseTitle.textContent = platform ? 'Telefono scollegato o schermo spento' : 'Pausa';
      pauseNote.textContent = platform ? 'Riaccendi lo schermo del telefono e ricollegalo, poi riprendi. Il gioco è fermo.' : 'Il gioco è fermo. Esc o P per riprendere.';
    },
    /** risultati: { card [{ par, strokes, name, pickedUp }], total { strokes, par, diff }, best, isBest, drive } */
    setResults(r){
      const row = (cls, head, cells, tot) => h('div', { class: `gf-sheet-row ${cls}`, role: 'row' }, h('span', { class: 'gf-sheet-name', role: 'rowheader', text: head }),
        ...cells.map(c => h('span', { class: `gf-sheet-cell${c.cls ? ` ${c.cls}` : ''}`, role: 'cell' }, c.node || document.createTextNode(c.text))), tot == null ? null : h('strong', { class: 'gf-sheet-tot', role: 'cell', text: tot }));
      if (r.range){
        resKicker.textContent = 'Campo pratica · pratica finita';
        resHead.textContent = r.longest ? `${r.longest} m` : `${r.shots} colpi`;
        resSub.textContent = r.longest ? 'il tuo colpo più lungo' : 'di pratica';
        results.dataset.tone = 'par';
        resCard.style.setProperty('--gf-cols', String(r.stations.length));
        resCard.replaceChildren(
          row('is-head', 'Bastone', r.stations.map(s => ({ text: s.name })), null),
          row('is-strokes', 'Meglio', r.stations.map(s => ({ node: h('b', { class: 'is-wide', text: s.text }) })), null));
        resBest.textContent = `Colpi fatti: ${r.shots} · Putt in buca: ${r.holedPutts}`;
        resBest.classList.remove('is-new');
        return;
      }
      resCard.style.setProperty('--gf-cols', String(r.card.length));
      resKicker.textContent = `${COURSE.name} · giro finito`;
      resHead.textContent = `${r.total.strokes} colpi`;
      resSub.textContent = r.total.diff === 0 ? 'In par con il campo' : r.total.diff < 0 ? `${-r.total.diff} sotto il par` : `${r.total.diff} sopra il par`;
      results.dataset.tone = r.total.diff < 0 ? 'under' : r.total.diff === 0 ? 'par' : 'over';
      resCard.replaceChildren(
        row('is-head', 'Buca', r.card.map((c, i) => ({ text: `${i + 1} · ${HOLES[i]?.name || ''}` })), 'Totale'),
        row('is-dim', 'Metri', r.card.map((c, i) => ({ text: HOLES[i] ? String(holeLength(HOLES[i])) : '' })), ''),
        row('is-dim', 'Par', r.card.map(c => ({ text: String(c.par) })), String(r.total.par)),
        row('is-strokes', 'Colpi', r.card.map(c => ({ cls: `is-${scoreTone(c.strokes, c.par)}`, node: h('b', { text: String(c.strokes) }) })), String(r.total.strokes)),
        row('is-names', '', r.card.map(c => ({ text: c.name })), relText(r.total.diff)));
      resBest.textContent = [r.isBest ? 'Nuovo giro migliore' : `Giro migliore: ${r.best} colpi`, r.drive ? `Colpo più lungo di oggi: ${r.drive} m` : null].filter(Boolean).join(' · ');
      resBest.classList.toggle('is-new', !!r.isBest);
    },
    showFail(){ fail.hidden = false; },
  };
}
