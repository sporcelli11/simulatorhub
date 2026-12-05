// Frasi e tocchi comuni a tutti i giochi (00-direzione-creativa §6.1, §6.3). Solo testo e conteggi: l'interfaccia non
// applica regole, conta le mosse che il tavolo ha già dichiarato valide in st.legal.
import { esc } from './cards.js';
import { icona } from './icone-partita.js';
import { scena } from './scena.js';

export { scena };

/** Riserva quando la vista non dice perché una carta è ferma (view.vincolo, dal tavolo). */
export const FERMA = 'Ora non puoi giocarla';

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
export const unTocco = (st, card, mosse = mosseDi(st, card)) => conferma() === 'uno' && mosse.length === 1;

/** È il tuo turno di giocare una carta: il tavolo ti ha dato almeno una mossa con una carta. */
export const turnoCarta = (st) => (st?.legal || []).some((a) => a.card != null);

/**
 * Classi e attributi di una carta della mano nei giochi di prese (§6.3), da passare a cardHTML con tag 'button'.
 * .gioca se ha mosse in st.legal; .ferma e aria-disabled solo nel tuo turno, se non ne ha; .scelta se è alzata.
 */
export function cartaMano(st, card, sel, mosse = mosseDi(st, card)){
  const ferma = !mosse.length && turnoCarta(st);
  const extra = [mosse.length ? 'gioca' : '', ferma ? 'ferma' : '', sel === card ? 'scelta' : ''].filter(Boolean).join(' ');
  return { extra, attrs: `type="button" data-play="${esc(card)}"${ferma ? ' aria-disabled="true"' : ''}` };
}

/**
 * Tocco su una carta della mano nei giochi di prese (§6.3). Restituisce { sel } oppure { action, sel: null }.
 * - carta che non hai in mano: niente;
 * - carta ferma nel tuo turno: si alza (il momento dice perché), un altro tocco la abbassa; nessuna mossa;
 * - una sola mossa: con «Un tocco» gioca subito, con «Due tocchi» il primo la alza e il secondo gioca;
 * - più mosse (prese diverse, segnali): si alza e compaiono le scelte; secondo: la mossa del secondo tocco, se c'è.
 * mano: le carte in mano (di base view.hand); mosse: le mosse valide della carta (di base da st.legal).
 */
export function toccoCarta(st, card, sel, { mano = st?.view?.hand || [], mosse = mosseDi(st, card), secondo = null } = {}){
  if (!mano.includes(card)) return { sel: null };
  if (!mosse.length) return { sel: turnoCarta(st) && sel !== card ? card : null };
  if (mosse.length === 1 && (unTocco(st, card, mosse) || sel === card)) return { action: mosse[0], sel: null };
  if (sel === card && secondo) return { action: secondo, sel: null };
  return { sel: card };
}

/** Il momento del tuo turno: il nastro «Tocca a te» (09 §4). Che cosa fare lo dicono le carte che si possono toccare;
 *  come si gioca sta nel foglio «?» e nelle regole (09 §2.2: niente frasi di spiegazione). */
export const tuoTurno = () => 'Tocca a te';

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

/**
 * Chi ridà le carte alla fine della mano (la regola del tavolo, PL-C C6): il capotavola se è collegato, altrimenti il
 * primo giocatore collegato, non computer, con un posto. HTML sicuro.
 */
export function capotavola(st){
  const ms = st?.table?.members || [];
  const c = ms.find((m) => m.capo && m.on !== false) || ms.find((m) => !m.bot && m.on !== false && m.seat != null) || ms.find((m) => m.capo);
  return c ? esc(c.name) : 'il capotavola';
}

/** Riepilogo della mano: «Dà le carte Anna» per chi non ha «Dai le carte» tra le mosse. */
export const daLeCarte = (st) => `Dà le carte ${capotavola(st)}`;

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
 * Il momento: una sola scritta di stato, sempre allo stesso posto sopra la mano (classe .momento, aria-live), al più
 * cinque parole. turno: è il tuo turno, e la scritta è il nastro d'oro (.nastro, 09 §4). testo è già HTML sicuro.
 */
// alto: nei giochi in cui sotto la scritta può comparire una seconda riga piccola (<small>, la regola che ferma una
// mossa), il posto per le due righe c'è sempre, così la mano sotto non salta quando la riga compare o sparisce
export const momento = (testo, { turno = false, alto = false } = {}) => `<p class="momento${turno ? ' tocca' : ''}${alto ? ' momento-alto' : ''}" aria-live="polite"><span${turno ? ' class="nastro"' : ''}>${testo}</span></p>`;

/**
 * Un conto con la sua icona (09 §2.3, «pillola dei conti»): «12» con le carte, «1» con la scopa. L'icona dice che cosa
 * conta; per chi non la vede c'è etichetta (aria-label, testo semplice: «12 carte prese»). ico: un nome di
 * icone-partita.js (carte, scopa, punti, gettone, vita, mazzo, giro…). piccola: nei posti degli altri.
 * La chiave data-k="conta-<ico>" tiene la pillola la stessa da un disegno all'altro (morph, motion.js) anche quando
 * un'altra le entra davanti: così salta (L1) proprio il conto che cresce. Due pillole sorelle non hanno la stessa icona.
 */
export function conta(ico, n, etichetta, { piccola = false, classe = '' } = {}){
  const c = ['conta', piccola && 'piccola', classe].filter(Boolean).join(' ');
  return `<span class="${c}" data-k="conta-${String(ico).replace(/[^\w-]+/g, '_')}" role="img" aria-label="${esc(etichetta)}">${icona(ico)}${esc(String(n))}</span>`;
}

/**
 * La pedina di un giocatore (09 §4): un tondo con l'iniziale, nel colore che ha nel salotto (l'ordine di arrivo al
 * tavolo, come memberList di salotto.js). Il nome si scrive accanto: la pedina è solo per l'occhio (aria-hidden).
 */
export function pedina(st, seat, { classe = '' } = {}){
  const ms = st?.table?.members || [];
  const i = Math.max(0, ms.findIndex((m) => m.seat === seat));
  const nome = ms[i]?.name || '?';
  return `<span class="pedina avatar g${(i % 8) + 1}${classe ? ` ${classe}` : ''}" aria-hidden="true">${esc((nome[0] || '?').toUpperCase())}</span>`;
}

/**
 * I conti di dettaglio (punti della smazzata, tabelle): sul telefono stanno chiusi sotto una parola («Punti») e si
 * aprono toccandola (09 §2.2: niente da leggere che non si è chiesto); la TV li mostra aperti (tv.js). titolo: testo
 * semplice, una o due parole.
 */
export const dettagli = (titolo, html) => `<details class="dettagli"><summary>${esc(titolo)}</summary>${html}</details>`;

/**
 * M9 · un evento del gioco («Scopa!», «Burraco!»): una scena (scena.js, 13 §5). Questo è l'alias di prima, di livello 2
 * (etichetta vicino a dove è successo); per scegliere livello, chi e carte si usa scena(). testo: una o due parole,
 * testo semplice. chiave: unica per quell'evento (es. il numero della mossa), così la scena si vede una volta sola
 * anche se il tavolo si ridisegna. Il momento dice già che cosa è successo: per i lettori di schermo è nascosta.
 */
export const evento = (testo, chiave, opzioni = {}) => scena({ livello: 2, titolo: testo, chiave, classe: 'evento', ...opzioni });

/** Barra delle azioni: al massimo due pulsanti, gli altri dietro «Altro…» (un <details>). html: pulsanti già pronti. */
export function azioni(btns = []){
  const list = btns.filter(Boolean);
  if (list.length <= 2) return `<div class="barra-azioni">${list.join('')}</div>`;
  return `<div class="barra-azioni">${list[0]}${list[1]}<details class="altro"><summary class="btn chiaro">Altro…</summary><div class="altro-lista">${list.slice(2).join('')}</div></details></div>`;
}

/**
 * Riepilogo della mano nel cassetto (§6.3): chi ridà le carte («avanti» in st.legal) ha il nastro e il pulsante, gli
 * altri leggono «Dà le carte Anna». I punti della smazzata li disegna il tavolo del gioco.
 */
export function fineMano(st, { pulsante = 'Dai le carte' } = {}){
  const puoi = (st?.legal || []).some((a) => a.type === 'avanti');
  if (puoi) return `${momento('Tocca a te', { turno: true })}${azioni([`<button class="btn" type="button" data-act="avanti">${icona('carte')}${pulsante}</button>`])}`;
  return `${momento(daLeCarte(st))}${azioni()}`;
}

/**
 * R12 (08 §6) · i contatori di un posto in una riga, solo quelli che valgono più di 0: di solito conta() con l'icona.
 * parti: html già pronto, oppure un valore falso per «non c'è». Nessuna parte: nessun elemento.
 */
export function conti(parti, classe){
  const p = parti.filter(Boolean);
  return p.length ? `<span class="${classe} conti-riga">${p.join('')}</span>` : '';
}

/**
 * Le classi di una riga della fine (.fine-punti li): vince (M10: la riga si accende) e mio (S28: il tuo risultato in
 * una riga sul telefono quando la classifica è sulla TV). → ' class="vince mio"' oppure ''
 */
export function rigaFine({ vince = false, mio = false } = {}){
  const c = [vince && 'vince', mio && 'mio'].filter(Boolean).join(' ');
  return c ? ` class="${c}"` : '';
}
