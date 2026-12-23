// «Voce e ritmo» (richiesta di Sergio del 22/12/2026): un foglio solo per la voce narrante, gli effetti della TV e, alla
// Tombola, ogni quanti secondi esce un numero. Si apre dal salotto (riga «Voce») e dal menu «⋯», anche in partita. Lo usa il
// capotavola: le scelte valgono per il tavolo (table.js: passo, pausa, audio) e il suo telefono le ricorda (voce-tavolo.js).
// Solo HTML: i pulsanti (data-act) e i cursori (data-volume) li gestisce main.js.
import { GAMES } from '../../../games/index.js';
import { haVoce } from '../../../games/voce-racconto.js';
import { STILI } from '../../../packages/narratore/src/impostazioni.js';
import { ICON } from './icons.js';
import { esc } from './cards.js';
import { interruttore, puntoInfo } from './info.js';

export const secondi = (n) => `${n} ${n === 1 ? 'secondo' : 'secondi'}`;
/** Il passo di un gioco (rules.passo), o null. */
export const passoDelGioco = (id) => GAMES[id]?.rules.passo || null;
/** Il valore dopo, per la riga del salotto che si cambia con un tocco. */
export function passoDopo(p, ora){ return p.scelte.find((x) => x > ora) ?? p.scelte[0]; }

const NOMI_LIVELLO = [['poco', 'Poco'], ['normale', 'Normale'], ['tanto', 'Tanto']];
const pillole = (act, nome, scelte, ora) => `<div class="pillole" role="radiogroup" aria-label="${nome}">${scelte.map(([v, t]) => `<button type="button" class="pillola" role="radio" aria-checked="${v === ora}" data-act="${act}" data-val="${v}"><span>${t}</span></button>`).join('')}</div>`;
const cursore = (k, nome, v) => `<label class="cursore"><span class="cursore-nome">${nome}</span><input type="range" min="0" max="100" step="5" value="${v}" data-volume="${k}" aria-label="${nome}"><output class="cursore-valore">${v}</output></label>`;

/** I secondi fra due numeri: le scelte pronte e il numero a piacere, un secondo per volta. */
export function passoHTML(p, ora){
  return `<fieldset class="opzione" data-k="fv-passo"><legend><span>Un numero ogni</span>${puntoInfo('Con la voce accesa, il numero successivo esce solo dopo che la chiamata è finita.', { di: 'Un numero ogni' })}</legend>
    <div class="fv-secondi" role="radiogroup" aria-label="Secondi tra un numero e l’altro">${p.scelte.map((x) => `<button type="button" class="pillola" role="radio" aria-checked="${x === ora}" aria-label="${secondi(x)}" data-act="voce-passo" data-val="${x}">${x}</button>`).join('')}</div>
    <div class="a-piacere"><button type="button" class="bt vetro tondo-passo" data-act="voce-passo" data-val="${Math.max(p.min, ora - 1)}" aria-label="Un secondo in meno" ${ora <= p.min ? 'disabled' : ''}>−</button><b role="status">${secondi(ora)}</b><button type="button" class="bt vetro tondo-passo" data-act="voce-passo" data-val="${Math.min(p.max, ora + 1)}" aria-label="Un secondo in più" ${ora >= p.max ? 'disabled' : ''}>+</button></div></fieldset>`;
}
/** Il pulsante che ferma e fa ripartire i numeri. */
export const pausaHTML = (fermo, classe = 'bt') => `<button type="button" class="${classe}" data-act="voce-pausa" data-val="${fermo ? 'no' : 'si'}">${fermo ? ICON.gioca : ICON.pausa}<span>${fermo ? 'Riprendi' : 'Pausa'}</span></button>`;

export function foglioVoceHTML(st, chiudi = ''){
  const t = st.table, a = t.audio, p = passoDelGioco(t.game), partita = t.phase === 'partita';
  return `<header class="foglio-testa"><h2 id="foglio-voce-titolo" class="titolo-tavolo">${ICON.suono}<span>${p ? 'Voce e ritmo' : 'Voce'}</span></h2>${chiudi}</header>
    ${p ? `${partita ? pausaHTML(t.fermo, 'bt fv-pausa') : ''}${passoHTML(p, t.passo)}` : ''}
    ${haVoce(t.game) ? `${interruttore({ act: 'voce-tavolo', acceso: a.voce, val: a.voce ? 'no' : 'si', icona: ICON.voce, nome: p ? 'La voce chiama i numeri' : 'La voce racconta la partita', classe: 'fv-voce' })}
    ${a.voce ? `${cursore('volume', 'Volume della voce', a.volume)}
    <button type="button" class="bt vetro fv-ascolta" data-act="prova-voce">${ICON.suono}<span>Ascolta</span></button>
    <fieldset class="opzione" data-k="fv-livello"><legend><span>Quanto parla</span>${puntoInfo('Poco: solo ciò che serve per giocare. Normale: anche i momenti importanti. Tanto: anche qualche battuta.', { di: 'Quanto parla' })}</legend>${pillole('voce-livello', 'Quanto parla', NOMI_LIVELLO, a.livello)}</fieldset>
    ${STILI.length > 1 ? `<fieldset class="opzione" data-k="fv-stile"><legend><span>Chi parla</span></legend>${pillole('voce-stile', 'Chi parla', STILI.map(([id, n]) => [id, esc(n)]), a.stile)}</fieldset>` : ''}` : ''}` : ''}
    ${cursore('effetti', 'Volume degli effetti', a.effetti)}`;
}
