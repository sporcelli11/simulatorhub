// «C’è ancora qualcuno?» (Sergio, 30/12/2026): un tavolo dove nessuno gioca più si chiude da solo (services/table/src/
// table.js, chiusuraDi). Negli ultimi due minuti il tavolo manda st.table.inattivo = { restano }: ogni schermo mostra
// quanto manca e i telefoni hanno il pulsante per restare. Il riquadro sta fuori dal disegno del tavolo (come la striscia
// di guardia.js): una partita si può guardare, o toccare, anche con l'avviso aperto, e la prima mossa lo toglie.
// Chi tocca lo schermo senza mandare niente al tavolo (legge le regole, sposta le carte in mano) sta giocando: ogni
// tanto il telefono lo dice da solo, così l'avviso non arriva a chi c'è.
import { mmss, secondi } from './orologio-tavolo.js';

export const DOMANDA = 'C’è ancora qualcuno?';
/** Un tocco vale come segno di vita al più ogni tanto: un messaggio al tavolo ogni 4 minuti, non uno a tocco. */
export const TOCCO_MS = 4 * 60_000;

export const avvisoInattivoHTML = (s, { tv = false } = {}) => `<div class="ancora-qui" id="ancora-qui" role="alert"><p class="ancora-testo"><b>${DOMANDA}</b>
  <span>${tv ? 'Se nessuno gioca, il tavolo si chiude tra' : 'Il tavolo si chiude tra'} <span class="ancora-tempo" data-ancora aria-live="off">${mmss(s)}</span></span></p>${tv ? '' : '<button class="bt" type="button" data-ancora-qui>Continua</button>'}</div>`;

/** manda(msg): il messaggio al tavolo. doc e now si passano nelle prove. */
export function creaAncoraQui({ manda, vibra = () => {}, doc = globalThis.document, now = () => Date.now() } = {}){
  let fine = null, timer = null, ultimo = now();
  const qui = () => { ultimo = now(); manda({ t: 'qui' }); };
  function togli(){ fine = null; clearInterval(timer); timer = null; doc?.getElementById('ancora-qui')?.remove(); }
  function batti(){ const e = doc?.querySelector('[data-ancora]'); if (e && fine != null) e.textContent = mmss(secondi(fine, now())); }
  return {
    /** A ogni stato del tavolo. */
    stato(st, { tv = false } = {}){
      const i = st?.table?.inattivo;
      if (!i || (!tv && !st.me)) return togli();
      const nuovo = fine == null;
      fine = now() + i.restano;
      if (!nuovo) return batti();
      doc?.body?.insertAdjacentHTML('beforeend', avvisoInattivoHTML(secondi(fine, now()), { tv }));
      doc?.querySelector('[data-ancora-qui]')?.addEventListener('click', () => { qui(); togli(); });
      timer = setInterval(batti, 500); timer?.unref?.();
      if (!tv) vibra();
    },
    /** La persona ha toccato lo schermo. */
    tocco(){ if (now() - ultimo >= TOCCO_MS) qui(); },
    togli,
  };
}
