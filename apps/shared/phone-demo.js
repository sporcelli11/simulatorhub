// Condiviso · telefono animato che MOSTRA il movimento richiesto (richiesta dell'utente del 03/12: «far vedere il
// movimento con un mockup dello smartphone», parole semplici, niente termini come «cima del telefono»).
// Solo DOM e CSS, nessuna immagine. phoneDemo(kind, { label, size }) → elemento pronto da inserire; setKind(el, kind)
// cambia il movimento senza ricreare l'elemento. Con «riduci movimento» il telefono resta fermo nella posa d'arrivo.
export const PHONE_DEMO_KINDS = Object.freeze(['hold', 'tilt-right', 'tilt-left', 'tilt-forward', 'tilt-back',
  'swing-forehand', 'swing-backhand', 'swing-up', 'swing-down', 'swing-under', 'swing-soft', 'point-down']);

const CSS = `
.phd { --phd-ink: #14213D; --phd-screen: #FF7A66; --phd-body: #FBFAF6; --phd-arrow: #F5B841; display: inline-grid; justify-items: center; gap: 10px; }
.phd-stage { position: relative; width: var(--phd-size, 150px); height: var(--phd-size, 150px); perspective: 520px; display: grid; place-items: center; }
.phd-phone { position: relative; width: 34%; height: 64%; border-radius: 14% / 8%; background: var(--phd-ink); box-shadow: 0 6px 0 rgba(0,0,0,.18); transform-style: preserve-3d; transform-origin: 50% 80%; animation: 2.6s ease-in-out infinite; }
.phd-phone::before { content: ''; position: absolute; inset: 5% 7%; border-radius: 10% / 6%; background: var(--phd-screen); }
.phd-phone::after { content: ''; position: absolute; left: 50%; top: 7.5%; width: 16%; height: 2.6%; margin-left: -8%; border-radius: 99px; background: var(--phd-ink); }
.phd-arrow { position: absolute; inset: 0; pointer-events: none; }
.phd-arrow path { fill: none; stroke: var(--phd-arrow); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
.phd-label { margin: 0; font: 600 15px/1.25 var(--text, system-ui, sans-serif); text-align: center; max-width: 22ch; color: inherit; }
.phd[data-kind="hold"] .phd-phone { animation-name: phd-hold; }
.phd[data-kind="tilt-right"] .phd-phone { animation-name: phd-tilt-right; }
.phd[data-kind="tilt-left"] .phd-phone { animation-name: phd-tilt-left; }
.phd[data-kind="tilt-forward"] .phd-phone { animation-name: phd-tilt-forward; }
.phd[data-kind="tilt-back"] .phd-phone { animation-name: phd-tilt-back; }
.phd[data-kind="swing-forehand"] .phd-phone { animation-name: phd-swing-fh; animation-duration: 1.9s; }
.phd[data-kind="swing-backhand"] .phd-phone { animation-name: phd-swing-bh; animation-duration: 1.9s; }
.phd[data-kind="swing-soft"] .phd-phone { animation-name: phd-swing-soft; animation-duration: 2.2s; }
.phd[data-kind="swing-up"] .phd-phone { animation-name: phd-swing-up; animation-duration: 1.9s; }
.phd[data-kind="swing-down"] .phd-phone { animation-name: phd-swing-down; animation-duration: 1.9s; }
.phd[data-kind="swing-under"] .phd-phone { animation-name: phd-swing-under; animation-duration: 2.2s; transform-origin: 50% -35%; }
.phd[data-kind="point-down"] .phd-phone { animation-name: phd-point-down; transform-origin: 50% 50%; }
@keyframes phd-hold { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2%); } }
@keyframes phd-tilt-right { 0%, 15%, 100% { transform: rotate(0); } 50%, 70% { transform: rotate(32deg); } }
@keyframes phd-tilt-left { 0%, 15%, 100% { transform: rotate(0); } 50%, 70% { transform: rotate(-32deg); } }
@keyframes phd-tilt-forward { 0%, 15%, 100% { transform: rotateX(0); } 50%, 70% { transform: rotateX(52deg); } }
@keyframes phd-tilt-back { 0%, 15%, 100% { transform: rotateX(0); } 50%, 70% { transform: rotateX(-48deg); } }
@keyframes phd-swing-fh { 0%, 20% { transform: translateX(95%) rotateY(-35deg) rotate(14deg); } 45% { transform: translateX(-95%) rotateY(40deg) rotate(-16deg); } 100% { transform: translateX(-95%) rotateY(40deg) rotate(-16deg); opacity: 0; } 55%, 85% { opacity: 1; } }
@keyframes phd-swing-bh { 0%, 20% { transform: translateX(-95%) rotateY(35deg) rotate(-14deg); } 45% { transform: translateX(95%) rotateY(-40deg) rotate(16deg); } 100% { transform: translateX(95%) rotateY(-40deg) rotate(16deg); opacity: 0; } 55%, 85% { opacity: 1; } }
@keyframes phd-swing-soft { 0%, 25% { transform: translateX(40%) rotateY(-14deg); } 60%, 100% { transform: translateX(-40%) rotateY(16deg); } }
@keyframes phd-swing-up { 0%, 20% { transform: translate(55%, 26%) rotateX(-30deg) rotate(10deg); } 45% { transform: translate(-55%, -26%) rotateX(28deg) rotate(-12deg); } 100% { transform: translate(-55%, -26%) rotateX(28deg) rotate(-12deg); opacity: 0; } 55%, 85% { opacity: 1; } }
@keyframes phd-swing-down { 0%, 20% { transform: translate(55%, -26%) rotateX(28deg) rotate(10deg); } 45% { transform: translate(-55%, 26%) rotateX(-30deg) rotate(-12deg); } 100% { transform: translate(-55%, 26%) rotateX(-30deg) rotate(-12deg); opacity: 0; } 55%, 85% { opacity: 1; } }
@keyframes phd-swing-under { 0%, 15% { transform: translateY(8%) rotate(-34deg); } 55%, 100% { transform: translateY(8%) rotate(40deg); } }
@keyframes phd-point-down { 0%, 12% { transform: rotate(0); } 45%, 100% { transform: rotate(180deg); } }
@media (prefers-reduced-motion: reduce) { .phd-phone { animation-play-state: paused; animation-delay: -1.2s; } }
`;

const ARROWS = {
  'tilt-right': 'M 96 26 q 26 8 30 38 m 0 0 l -10 -8 m 10 8 l 7 -11',
  'tilt-left': 'M 54 26 q -26 8 -30 38 m 0 0 l 10 -8 m -10 8 l -7 -11',
  'tilt-forward': 'M 120 92 v -54 m 0 0 l -9 11 m 9 -11 l 9 11',
  'tilt-back': 'M 120 38 v 54 m 0 0 l -9 -11 m 9 11 l 9 -11',
  'swing-forehand': 'M 128 132 h -104 m 0 0 l 11 -8 m -11 8 l 11 8',
  'swing-backhand': 'M 22 132 h 104 m 0 0 l -11 -8 m 11 8 l -11 8',
  'swing-soft': 'M 104 132 h -56 m 0 0 l 10 -7 m -10 7 l 10 7',
  'swing-up': 'M 124 126 L 30 30 m 0 0 l 13 2 m -13 -2 l 2 13',
  'swing-down': 'M 124 26 L 30 122 m 0 0 l 13 -2 m -13 2 l 2 -13',
  'swing-under': 'M 118 118 q -43 30 -86 0 m 0 0 l 12 1 m -12 -1 l 3 12',
};

function ensureStyle(doc){
  if (doc.getElementById('phd-style')) return;
  const st = doc.createElement('style'); st.id = 'phd-style'; st.textContent = CSS; doc.head.append(st);
}
const SVG = 'http://www.w3.org/2000/svg';

/** Cambia il movimento mostrato (e, se dato, il testo). */
export function setPhoneDemo(el, kind, label){
  if (!el) return;
  const k = PHONE_DEMO_KINDS.includes(kind) ? kind : 'hold';
  if (el.dataset.kind !== k){
    el.dataset.kind = k;
    el.querySelector('.phd-arrow path')?.setAttribute('d', ARROWS[k] || '');
    const ph = el.querySelector('.phd-phone');
    if (ph){ ph.style.animation = 'none'; void ph.offsetWidth; ph.style.animation = ''; }   // riparte dall'inizio
  }
  if (label != null){ const p = el.querySelector('.phd-label'); if (p){ p.textContent = label; p.hidden = !label; } }
}

/** Telefono animato. kind: uno di PHONE_DEMO_KINDS. size: lato del riquadro in px (predefinito 150). */
export function phoneDemo(kind = 'hold', { label = '', size } = {}){
  const doc = document;
  ensureStyle(doc);
  const el = doc.createElement('figure');
  el.className = 'phd'; el.style.margin = '0';
  if (size) el.style.setProperty('--phd-size', `${size}px`);
  el.setAttribute('role', 'img');
  const stage = doc.createElement('div'); stage.className = 'phd-stage';
  const phone = doc.createElement('div'); phone.className = 'phd-phone';
  const svg = doc.createElementNS(SVG, 'svg'); svg.setAttribute('class', 'phd-arrow'); svg.setAttribute('viewBox', '0 0 150 150'); svg.setAttribute('aria-hidden', 'true');
  svg.append(doc.createElementNS(SVG, 'path'));
  stage.append(phone, svg);
  const p = doc.createElement('figcaption'); p.className = 'phd-label';
  el.append(stage, p);
  setPhoneDemo(el, kind, label);
  if (label) el.setAttribute('aria-label', label);
  return el;
}
