// «Com'è andata la partita?» · ogni tanto, a fine partita, sul telefono o sul computer di chi ha giocato: pollice su o
// giù e, se vuole, una frase su che cosa migliorerebbe (richiesta di Sergio del 20/12; docs/backoffice/11-opinioni.md).
// Non sempre: una partita su tre, al massimo una volta ogni tre giorni sullo stesso dispositivo, mai sulla TV e mai nel
// giro di prova. Si manda senza nome, senza account e senza codice del tavolo: solo il gioco, il voto, la frase e se
// c'era il computer. Il foglio sta fuori da #app (il ridisegno del tavolo non lo tocca) e ha i suoi ascoltatori.
import { ICON } from './icons.js';
import { ricordo } from './store.js';
import { gameInfo } from '../../../games/catalog.js';

const CHIAVE = 'desco.opinione';   // quando l'ultima domanda (ms): una volta ogni tre giorni
export const OGNI_MS = 3 * 24 * 3600_000;
export const QUOTA = 1 / 3;
export const TESTO_MAX = 300;

/** Si chiede adesso? (dopo una partita vera, su un dispositivo che non è la TV) */
export function daChiedere({ ora = Date.now(), caso = Math.random(), tv = false, prova = false, automatico = !!globalThis.navigator?.webdriver } = {}){
  // automatico: un browser guidato da un programma (le prove nel browser) non riceve la domanda a caso
  if (tv || prova || automatico) return false;
  const ultima = Number(ricordo.get(CHIAVE)) || 0;
  if (ora - ultima < OGNI_MS) return false;
  return caso < QUOTA;
}

export function foglioOpinioneHTML(gioco){
  const g = gameInfo(gioco);
  return `<header class="foglio-testa"><h2 id="foglio-opinione-titolo">Com’è andata${g ? ` la partita a ${g.name}` : ''}?</h2></header>
    <div class="opinione-voti" role="group" aria-label="Com’è andata">
      <button type="button" class="opinione-voto" data-voto="su" aria-pressed="false">${ICON.su}<span>Bene</span></button>
      <button type="button" class="opinione-voto" data-voto="giu" aria-pressed="false">${ICON.giu}<span>Non bene</span></button>
    </div>
    <label class="opinione-frase"><span>Che cosa miglioreresti? Se vuoi, scrivilo qui.</span>
      <textarea maxlength="${TESTO_MAX}" rows="3" placeholder="Per esempio: le carte sono piccole sul mio telefono"></textarea></label>
    <p class="nota">Non mandiamo il tuo nome. Non scrivere email o numeri di telefono.</p>
    <div class="opinione-azioni">
      <button type="button" class="bt" data-opinione="manda" disabled><span>Invia</span></button>
      <button type="button" class="btn testo" data-opinione="no">Non ora</button>
    </div>`;
}

let inCorso = false;
/** Apre il foglio. dati: { gioco, computer (c'era un computer al tavolo) }. → la Promise si chiude con il foglio. */
export function chiediOpinione({ gioco, computer = false }, { manda = mandaOpinione, ora = Date.now() } = {}){
  if (inCorso || typeof document === 'undefined') return Promise.resolve(null);
  inCorso = true;
  ricordo.set(CHIAVE, String(ora));
  let d = document.getElementById('foglio-opinione');
  if (!d){ d = document.createElement('dialog'); d.id = 'foglio-opinione'; d.className = 'dialogo foglio foglio-opinione'; d.setAttribute('aria-labelledby', 'foglio-opinione-titolo'); document.body.append(d); }
  d.innerHTML = foglioOpinioneHTML(gioco);
  let voto = null;
  const vai = d.querySelector('[data-opinione="manda"]'), testo = d.querySelector('textarea');
  return new Promise((fine) => {
    const chiudi = (esito) => { if (d.open) d.close(); inCorso = false; fine(esito); };
    d.addEventListener('cancel', () => chiudi(null), { once: true });
    d.querySelectorAll('[data-voto]').forEach((b) => b.addEventListener('click', () => {
      voto = b.dataset.voto;
      d.querySelectorAll('[data-voto]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      vai.disabled = false;
    }));
    d.querySelector('[data-opinione="no"]').addEventListener('click', () => chiudi(null));
    vai.addEventListener('click', async () => {
      if (!voto) return;
      vai.disabled = true;
      const corpo = { voto, testo: testo.value.trim().slice(0, TESTO_MAX), gioco, computer: !!computer };
      const ok = await manda(corpo);
      d.innerHTML = `<header class="foglio-testa"><h2 id="foglio-opinione-titolo">${ok ? 'Grazie!' : 'Non siamo riusciti a inviarla'}</h2></header>
        <p>${ok ? 'Leggiamo tutte le risposte.' : 'Riprova alla prossima partita.'}</p>`;
      setTimeout(() => chiudi(ok ? corpo : null), 1600);
    });
    try { d.showModal(); } catch { d.setAttribute('open', ''); }
  });
}

export async function mandaOpinione(corpo){
  try {
    const r = await fetch('/api/opinioni', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
    return r.ok;
  } catch { return false; }
}
