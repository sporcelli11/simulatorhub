// L'apertura di una partita sulla TV (docs/gaming-hub/rinnovo/ux-ui.md P1-5): il nome del gioco enorme e chi si siede, una
// pedina dopo l'altra, per due secondi e mezzo. Solo la prima partita di quel gioco a questo tavolo, solo nei giochi con
// un'arena. Non ferma niente: sta sopra la pagina e alla prima novità del gioco se ne va.
import { esc } from './cards.js';
import { pedina } from './frasi.js';
import { durata } from './motion.js';

export const APERTURA_MS = 2500;
const POSTI_MAX = 12;   // oltre, le pedine non si distinguono: resta «20 giocatori»
let aperta = null;
const visti = new Set();   // tavolo e gioco già aperti in questa scheda

/** Il foglio dell'apertura: { nome, modo } del gioco, st della TV. */
export function introHTML(st, { nome, modo = '' }){
  const posti = (st.table.members || []).filter((m) => m.seat != null).sort((a, b) => a.seat - b.seat);
  const chi = posti.length <= POSTI_MAX
    ? posti.map((m, i) => `<span class="intro-chi" style="--i:${i}">${pedina(st, m.seat)}<b>${esc(m.name)}</b></span>`).join('')
    : `<span class="intro-chi" style="--i:0"><b>${posti.length} giocatori</b></span>`;
  return `<p class="intro-nome">${esc(nome)}</p>${modo ? `<p class="intro-modo">${esc(modo)}</p>` : ''}<div class="intro-posti">${chi}</div>`;
}
/** Quello che del gioco si vede: quando cambia, l'apertura lascia il posto. */
const segno = (st) => JSON.stringify(st.view);

/** Apre l'apertura se è la prima partita di quel gioco a questo tavolo. dopo(): quando si chiude (le scene d'inizio).
 *  → true se si è aperta */
export function apriIntro(st, { nome, modo, dopo = () => {} }){
  const k = `${st.table.code}|${st.table.game}`;
  if (visti.has(k) || !nome) return false;
  visti.add(k); chiudiIntro();
  const el = document.createElement('div');
  el.className = `intro gioco-${st.table.game}`; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = introHTML(st, { nome, modo });
  document.body.append(el);
  aperta = { el, segno: segno(st), dopo, timer: setTimeout(() => chiudiIntro(), APERTURA_MS) };
  return true;
}
export const introAperta = () => !!aperta;
/** Un disegno nuovo: se il gioco è andato avanti (o si è lasciata la partita) l'apertura si chiude. */
export function introDopoStato(st){ if (aperta && (!st?.view || segno(st) !== aperta.segno)) chiudiIntro(); }
export function chiudiIntro(){
  if (!aperta) return;
  const { el, timer, dopo } = aperta;
  aperta = null; clearTimeout(timer);
  const d = durata('--dur-base');
  if (d && el.animate) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d, easing: 'linear', fill: 'forwards' });
  setTimeout(() => el.remove(), d);
  dopo();
}
