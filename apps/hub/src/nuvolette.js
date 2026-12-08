// Desco · le reazioni sulla TV (G14, piano «Ora»): una nuvoletta vicino alla pedina di chi l'ha mandata, per circa
// 2 secondi. La pedina si trova con data-chi (pedinaHTML di dati.js); se non c'è (una schermata senza pedine), la
// nuvoletta sta in basso con la pedina e il nome. Ogni reazione ha un numero (n): si mostra una volta sola. Sui
// telefoni le nuvolette compaiono solo quando la TV non c'è (il tavolo è sui telefoni), e mai le proprie.
import { esc } from './cards.js';
import { pedinaHTML, coloreMembro } from './dati.js';
import { reazione, REAZIONE_MS } from '../../../packages/giocatore/src/reazioni.js';

const viste = new Map();   // codice del tavolo → ultimo n mostrato

/** Le reazioni nuove di uno stato: [{ n, id, r }] con n oltre l'ultimo visto per quel tavolo (e lo segna). */
export function nuove(st){
  const code = st?.table?.code, ora = st?.table?.reazioniOra || [];
  if (!code) return [];
  const prima = viste.get(code);
  if (!ora.length){ if (prima === undefined) viste.set(code, 0); return []; }
  const ultimo = Math.max(...ora.map((x) => x.n));
  viste.set(code, Math.max(prima ?? 0, ultimo));
  // la prima volta che si vede il tavolo (pagina appena aperta) non si ripescano quelle di prima
  if (prima === undefined) return [];
  return ora.filter((x) => x.n > prima);
}

/** Il contenuto di una nuvoletta: la faccia grande o la frase. HTML sicuro. */
export const nuvolettaHTML = (r) => { const x = reazione(r); return x ? (x.emoji ? `<span class="nuvola-faccia" role="img" aria-label="${esc(x.voce)}">${x.emoji}</span>` : `<span class="nuvola-frase">${esc(x.testo)}</span>`) : ''; };

/** Mostra le reazioni nuove dello stato. tv: true sulla TV; sul telefono solo senza TV e non le proprie. */
export function mostraReazioni(st, { tv = false, doc = document } = {}){
  const lista = nuove(st);
  if (!lista.length || !doc?.body) return;
  if (!tv && (st.table.tv > 0)) return;
  let strato = doc.querySelector('.nuvolette');
  if (!strato){ strato = doc.createElement('div'); strato.className = 'nuvolette'; strato.setAttribute('aria-live', 'polite'); doc.body.append(strato); }
  const ms = st.table.members || [];
  for (const x of lista){
    if (!tv && x.id === st.me?.id) continue;
    const i = ms.findIndex((m) => m.id === x.id), m = ms[i];
    if (!m) continue;
    const el = doc.createElement('div');
    el.className = 'nuvola';
    // la pedina più grande di chi l'ha mandata: quella del posto (le righe «chi fa» hanno pedine piccole)
    const r = [...doc.querySelectorAll(`[data-chi="${CSS.escape(x.id)}"]`)].map((p) => p.getBoundingClientRect())
      .filter((b) => b.width > 0).sort((a, b) => b.width - a.width)[0];
    if (r && r.width){
      el.innerHTML = `${nuvolettaHTML(x.r)}<span class="solo-voce">: ${esc(m.name)}</span>`;
      const sotto = r.top < 120;
      el.classList.add(sotto ? 'sotto' : 'sopra');
      el.style.left = `${Math.round(r.left + r.width / 2)}px`;
      el.style.top = `${Math.round(sotto ? r.bottom + 8 : r.top - 8)}px`;
    } else {
      el.classList.add('in-basso');
      el.innerHTML = `${pedinaHTML({ nome: m.name, colore: coloreMembro(m, i), animale: m.animale })}<b>${esc(m.name)}</b>${nuvolettaHTML(x.r)}`;
    }
    strato.append(el);
    setTimeout(() => el.remove(), REAZIONE_MS);
  }
}
