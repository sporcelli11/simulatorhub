// L'avviso breve (toast) in basso: «Link copiato», un errore del tavolo. Un solo avviso alla volta, 4 s. Movimento di
// 13 §6: entra dal basso in --dur-base e se ne va in --dur-rapido (con meno movimento i token sono 0: compare e sparisce).
import { durata } from './motion.js';

/**
 * Avviso breve (toast) in basso, 4 s. Un avviso che arriva mentre il precedente se ne va prende il suo posto: l'uscita
 * del precedente si ferma (finendo nasconderebbe quello nuovo) e il nuovo entra dal basso e resta i suoi 4 s.
 */
export function avviso(testo){
  let t = document.getElementById('toast');
  if (!t){
    t = document.createElement('p'); t.id = 'toast'; t.className = 'toast'; t.hidden = true;   // il primo entra anche lui
    t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.append(t);
  }
  const uscita = t._uscita; t._uscita = null;
  if (uscita){ uscita.onfinish = null; uscita.cancel(); }
  const nuovo = t.hidden !== false || !!uscita;
  t.textContent = testo; t.hidden = false;
  const d = durata('--dur-base');
  if (nuovo && d && t.animate) t.animate([{ opacity: 0, transform: 'translate(-50%, .75rem)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: d, easing: 'cubic-bezier(.2,.8,.2,1)' });
  clearTimeout(t._timer); t._timer = setTimeout(() => {
    const e = durata('--dur-rapido');
    if (!e || !t.animate){ t.hidden = true; return; }
    const a = t.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%, .5rem)' }], { duration: e, easing: 'cubic-bezier(.3,0,1,1)', fill: 'forwards' });
    t._uscita = a;
    // solo l'uscita ancora in corso nasconde l'avviso: una fermata da un avviso nuovo non tocca niente
    a.onfinish = () => { if (t._uscita !== a) return; t._uscita = null; t.hidden = true; a.cancel(); };
  }, 4000);
}
