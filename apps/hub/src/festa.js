// La fine di una partita: il foglio del risultato entra sempre nella TV, chi vince si vede in grande e i semi cadono una
// volta (docs/gaming-hub/rinnovo/ux-ui.md P0-2 e P1-6). Chi vince lo dice il risultato del gioco: qui non si calcola niente.
import { pedina } from './frasi.js';
import { durata } from './motion.js';

const PEDINE_MAX = 4;   // oltre, le pedine grandi non si leggono più: resta la coppa con le righe
const PEZZI = 24;       // semi che cadono, al massimo (un telefono o una TV lenti li reggono)
const SEMI = ['#F2B33D', '#C8362B', '#2F8A4E', '#2456B8'];
const COPPA = /<p class="fine-figura">(?:(?!<\/p>)[\s\S])*data-anima="fine-coppa"(?:(?!<\/p>)[\s\S])*<\/p>/;

/** I posti di chi ha vinto: result.winners, per posto o per squadra (view.teams, come la serata del tavolo). Vuoto con
 *  un pari o se non vince nessuno. */
export function postiVincitori(st){
  const r = st?.status?.result, w = Array.isArray(r?.winners) ? r.winners : [];
  if (!w.length || r.draw) return [];
  const posti = (st.table?.members || []).map((m) => m.seat).filter(Number.isInteger).sort((a, b) => a - b), t = st.view?.teams;
  const squadre = Array.isArray(t) && t.length === posti.length && t.every(Number.isInteger);
  return posti.filter((s) => w.includes(squadre ? t[s] : s));
}

/** Il risultato del gioco con le pedine di chi ha vinto accanto alla coppa. Senza coppa (nessuno vince, o il gioco ha un
 *  finale suo) o con troppi vincitori resta com'è. */
export function conVincitori(html, st){
  const posti = postiVincitori(st);
  if (!posti.length || posti.length > PEDINE_MAX || !COPPA.test(html)) return html;
  return html.replace(COPPA, (coppa) => `<div class="fine-festa" aria-hidden="true">${coppa}${posti.map((s) => pedina(st, s, { classe: 'fine-vince' })).join('')}</div>`);
}

/** Il fattore che fa entrare un foglio alto h in uno schermo alto alto (1: ci sta già). */
export const quantoEntra = (h, alto) => (h > 0 && h > alto * .94 ? Math.max(.4, (alto * .94) / h) : 1);
/** Dopo ogni disegno della TV: se il foglio della fine è più alto dello schermo si rimpicciolisce tutto insieme, così
 *  «Ancora? Decide» e l'ultima riga restano in vista (la TV non si scorre). morph toglie gli stili: si rifà ogni volta. */
export function adattaFine(radice){
  const el = radice.querySelector('.tv-fine:not(.fascia) .fine');
  if (!el) return 1;
  el.style.maxHeight = 'none'; el.style.zoom = '';
  const k = quantoEntra(el.scrollHeight, innerHeight);
  if (k < 1) el.style.zoom = k.toFixed(3);
  return k;
}

/** I semi che cadono dall'alto, una volta, quando qualcuno ha vinto. Pezzi fuori dalla pagina che si ridisegna, tolti da
 *  soli; niente con meno movimento. → quanti pezzi */
export function coriandoli({ pezzi = PEZZI } = {}){
  const ms = durata('--dur-reazione');
  if (!ms || typeof document.body.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const strato = document.createElement('div');
  strato.className = 'coriandoli'; strato.setAttribute('aria-hidden', 'true');
  document.body.append(strato);
  const n = Math.min(PEZZI, pezzi);
  for (let i = 0; i < n; i++){
    const d = document.createElement('i');
    d.className = `s${i % 4}`; d.style.left = `${((i * 41) % 97) + 1}%`; d.style.background = SEMI[i % 4];
    strato.append(d);
    const giro = (i % 2 ? 1 : -1) * (220 + (i * 53) % 260), lato = ((i * 29) % 17) - 8;
    d.animate([{ transform: 'translate3d(0, -12vh, 0)', opacity: 1 }, { opacity: 1, offset: .75 }, { transform: `translate3d(${lato}vw, 108vh, 0) rotate(${giro}deg)`, opacity: 0 }],
      { duration: ms * (.7 + ((i * 7) % 10) / 20), delay: (i * 67) % 500, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'both' });
  }
  setTimeout(() => strato.remove(), ms * 1.2 + 700);
  return n;
}
