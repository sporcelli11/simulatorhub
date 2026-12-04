// Fogli del tavolo · tre finestre (<dialog class="dialogo">) che si aprono sopra il salotto, la partita e la fine senza
// cambiare rotta: il collegamento al tavolo resta aperto (00-direzione-creativa.md §5.2, 04-architettura §3.4, §3.12).
//   - menu «⋯» (#menu-tavolo): Regole, TV, Invita, Il tuo mazzo, Conferma la carta, Lascia il tavolo, Interrompi
//     (solo il capotavola, in partita);
//   - regole del gioco (#foglio-regole), con le varianti in uso al tavolo;
//   - conferma (#conferma): una domanda, un sì e un no.
// Le finestre stanno fuori da #app (il ridisegno del tavolo non le tocca). Solo HTML e apertura: i pulsanti hanno
// data-act e li gestisce main.js, come tutti gli altri.
import { gameInfo } from '../../../games/catalog.js';
import { deckPickerHTML, esc } from './cards.js';
import { ICON } from './icons.js';
import { regoleHTML } from './regole.js';
import { conferma } from './store.js';

/** La finestra con quell'id (creata la prima volta, in fondo al body). */
function finestra(id, extra = ''){
  let d = document.getElementById(id);
  if (!d){
    d = document.createElement('dialog'); d.id = id; d.className = `dialogo foglio ${extra}`.trim();
    d.setAttribute('aria-labelledby', `${id}-titolo`);
    document.body.append(d);
  }
  return d;
}
const apri = (d) => { if (!d.open){ try { d.showModal(); } catch { d.setAttribute('open', ''); } } };
const chiudiX = `<form method="dialog" class="foglio-chiudi"><button class="btn icona" aria-label="Chiudi">${ICON.chiudi}</button></form>`;

/** Chiude tutti i fogli del tavolo (cambio di pagina). */
export function chiudiFogli(){
  for (const id of ['menu-tavolo', 'foglio-regole', 'conferma']){ const d = document.getElementById(id); if (d?.open) d.close(); }
}
export const aperto = (id) => !!document.getElementById(id)?.open;

// ---------- menu «⋯» ----------
const voce = (act, icon, testo, extra = '') => `<button type="button" class="voce" data-act="${act}" ${extra}>${ICON[icon] || ''}<span>${testo}</span></button>`;

/** ctx: { code, st (vista del tavolo), air (in onda?) } → html del menu. */
export function menuTavoloHTML({ code, st, air }){
  const g = gameInfo(st?.table.game);
  const capo = !!st?.me?.capo, partita = st?.table.phase === 'partita';
  const uno = conferma() === 'uno';
  return `${chiudiX}<h2 id="menu-tavolo-titolo">${g ? `${esc(g.name)} · ` : ''}Tavolo ${code}</h2>
    <div class="voci">
      ${g ? voce('regole', 'regole', `Regole di ${esc(g.name)}`) : ''}
      ${air ? voce('ferma-tv', 'ferma', 'Ferma la TV') : voce('cast', 'tv', 'Trasmetti sulla TV')}
      ${voce('condividi', 'condividi', `Invita: tavolo <b>${code}</b>`, `data-code="${code}"`)}
      <details class="voce-aperta" data-k="mt-mazzo"><summary>${ICON.carte}<span>Il tuo mazzo</span></summary><div class="scelta-mazzo">${deckPickerHTML()}</div></details>
      <fieldset class="voce-conferma"><legend>Conferma la carta</legend>
        <div class="pillole" role="radiogroup" aria-label="Conferma la carta">
          <button type="button" class="pillola" role="radio" aria-checked="${uno}" data-act="conferma" data-val="uno">Un tocco</button>
          <button type="button" class="pillola" role="radio" aria-checked="${!uno}" data-act="conferma" data-val="due">Due tocchi</button></div>
        <p class="nota">${uno ? 'Un tocco gioca la carta, quando la mossa è una sola.' : 'Il primo tocco alza la carta, il secondo la gioca.'}</p></fieldset>
      ${capo && partita ? voce('interrompi', 'ferma', 'Interrompi la partita') : ''}
      ${st?.me ? voce('esci', 'esci', 'Lascia il tavolo') : ''}
    </div>`;
}
export function apriMenuTavolo(ctx){ const d = finestra('menu-tavolo', 'menu-tavolo'); d.innerHTML = menuTavoloHTML(ctx); apri(d); }
/** Ridisegna il menu se è aperto (cambio di mazzo, di conferma, della TV). */
export function aggiornaMenuTavolo(ctx){ const d = document.getElementById('menu-tavolo'); if (d?.open){ const det = d.querySelector('details')?.open; d.innerHTML = menuTavoloHTML(ctx); if (det) d.querySelector('details').open = true; } }

// ---------- regole ----------
/** Il foglio delle regole del gioco id; opzioni: le varianti in uso al tavolo (null fuori dal tavolo). */
export function apriRegole(id, opzioni = null){
  const g = gameInfo(id);
  if (!g) return;
  const d = finestra('foglio-regole', 'foglio-regole');
  d.innerHTML = `${chiudiX}<h2 id="foglio-regole-titolo">Regole · ${esc(g.name)}</h2>${regoleHTML(id, { pre: 'f', opzioni })}
    <form method="dialog" class="foglio-piede"><button class="btn secondario">Torna al tavolo</button></form>`;
  apri(d);
  d.scrollTop = 0;
}

// ---------- conferma ----------
let siFn = null;
/** { titolo, testo, si, no, onSi } → apre la domanda. «No» e Esc chiudono e basta. */
export function chiediConferma({ titolo, testo, si = 'Sì', no = 'No', onSi }){
  const d = finestra('conferma', 'conferma');
  siFn = onSi;
  d.innerHTML = `<h2 id="conferma-titolo">${esc(titolo)}</h2>${(Array.isArray(testo) ? testo : [testo]).map((t) => `<p>${esc(t)}</p>`).join('')}
    <div class="barra-scelte"><button type="button" class="btn" data-act="conferma-si">${esc(si)}</button>
      <form method="dialog"><button class="btn secondario">${esc(no)}</button></form></div>`;
  apri(d);
}
/** Il «sì» della conferma: chiude e fa. */
export function confermato(){ const d = document.getElementById('conferma'); d?.close(); const f = siFn; siFn = null; f?.(); }
