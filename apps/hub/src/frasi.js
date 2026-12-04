// Frasi e tocchi comuni a tutti i giochi (00-direzione-creativa §6.1, §6.3). Solo testo e conteggi: l'interfaccia non
// applica regole, conta le mosse che il tavolo ha già dichiarato valide in st.legal.
import { esc } from './cards.js';

/** Riserva quando la vista non dice perché una carta è ferma (view.vincolo, dal tavolo). */
export const FERMA = 'Questa carta ora non si può giocare.';

/**
 * «Conferma la carta» del dispositivo (tavolata.conferma, la scrive il menu «⋯»): 'uno' (di base) o 'due'.
 * Nel browser la chiave assente vale 'uno'; se la memoria non si può leggere (navigazione privata) vale 'uno'.
 * Fuori dal browser (le prove in node, dove non c'è un dispositivo) vale la forma esplicita, 'due'.
 */
export function conferma(){
  if (typeof window === 'undefined') return 'due';
  try { return window.localStorage?.getItem('tavolata.conferma') === 'due' ? 'due' : 'uno'; } catch { return 'uno'; }
}

/** Le mosse valide di una carta, così come le ha date il tavolo. */
export const mosseDi = (st, card) => (st?.legal || []).filter((a) => a.card === card);

/** Un tocco gioca la carta: conferma a un tocco e una sola mossa valida per quella carta. */
export const unTocco = (st, card) => conferma() === 'uno' && mosseDi(st, card).length === 1;

/** Nome del giocatore seduto in un posto (testo semplice, da passare a esc). */
export const nomeDi = (st, seat) => st?.table?.members?.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;

/** «ad Anna», «a Bruno»: la d eufonica davanti a vocale (anche accentata). Testo semplice. */
export const aNome = (nome) => (/^[aeiouàèéìòóù]/i.test(nome) ? 'ad ' : 'a ') + nome;

/** «Tocca a te», «Tocca ad Anna», «Tocca a Bruno». HTML sicuro (il nome è già passato da esc). */
export function tocca(st, seat){
  if (seat == null) return '';
  if (st?.me?.seat != null && st.me.seat === seat) return 'Tocca a te';
  return `Tocca ${esc(aNome(nomeDi(st, seat)))}`;
}

/** Chi ridà le carte alla fine della mano: il capotavola. HTML sicuro. */
export function capotavola(st){
  const c = st?.table?.members?.find((m) => m.capo);
  return c ? esc(c.name) : 'il capotavola';
}

/** Riepilogo della mano: «Le carte le dà Anna» per chi non ha «Dai le carte» tra le mosse. */
export const daLeCarte = (st) => `Le carte le dà ${capotavola(st)}`;

/** Nome di una coppia per chi guarda: «Noi» e «Loro» se sei seduto, altrimenti i nomi dei due giocatori. HTML sicuro. */
export function coppia(st, team, teamOf){
  const me = st?.me?.seat;
  if (me != null && teamOf) return teamOf(me) === team ? 'Noi' : 'Loro';
  const names = (st?.table?.members || []).filter((m) => m.seat != null && teamOf && teamOf(m.seat) === team).map((m) => esc(m.name));
  return names.length ? names.join(' e ') : (team === 0 ? 'Coppia gialla' : 'Coppia azzurra');
}

/** Perché una carta è ferma: la frase del tavolo, oppure la riserva. HTML sicuro. */
export const perche = (st) => esc(st?.view?.vincolo || FERMA);

/**
 * Il momento: una sola frase, sempre allo stesso posto sopra la mano (classe .momento, aria-live).
 * turno: è il tuo turno (pillola oro). testo è già HTML sicuro.
 */
export const momento = (testo, { turno = false } = {}) => `<p class="momento${turno ? ' tocca' : ''}" aria-live="polite"><span>${testo}</span></p>`;

/** Barra delle azioni: al massimo due pulsanti, gli altri dietro «Altro…» (un <details>). html: pulsanti già pronti. */
export function azioni(btns = []){
  const list = btns.filter(Boolean);
  if (list.length <= 2) return `<div class="barra-azioni">${list.join('')}</div>`;
  return `<div class="barra-azioni">${list[0]}${list[1]}<details class="altro"><summary class="btn chiaro">Altro…</summary><div class="altro-lista">${list.slice(2).join('')}</div></details></div>`;
}
