// Pioggia di semi (09 §4): alla scelta di una carta del modo o di un gioco, 12 pallini nei colori dei quattro semi
// partono dal centro dell'elemento e svaniscono in --dur-lungo (13 §3). Pallini fissi nel body (mai dentro elementi con filtri),
// tolti alla fine. Con prefers-reduced-motion non c'è. Web Animations API: c'è nei browser delle TV (Chromium 94+).
import { durata } from './motion.js';

const SEMI = ['#F2B33D', '#C8362B', '#2F8A4E', '#2456B8'];
const fermo = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function pioggia(el){
  if (!el?.getBoundingClientRect || fermo() || typeof document.body.animate !== 'function') return;
  const ms = durata('--dur-lungo');
  if (!ms) return;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 12; i++){
    const d = document.createElement('i');
    d.className = 'burst';
    d.setAttribute('aria-hidden', 'true');
    d.style.left = `${cx}px`; d.style.top = `${cy}px`; d.style.background = SEMI[i % 4];
    document.body.append(d);
    const a = (i / 12) * Math.PI * 2, dist = 60 + ((i * 37) % 40);
    const x = Math.cos(a) * dist, y = Math.sin(a) * dist;
    d.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) scale(.4)`, opacity: 0 }],
      { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).onfinish = () => d.remove();
    setTimeout(() => d.remove(), ms + 400);
  }
}
