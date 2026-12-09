// Desco · «Il cammino su questo telefono» e la fine partita che festeggia (G14, piano «Ora»). Punti esperienza,
// livello e traguardi dell'ospite vivono solo su questo telefono (ricordo 'desco.cammino'): non vanno al server e
// non entrano mai nelle classifiche (lì conterà solo ciò che scrive il server, con l'account). Il livello misura
// quanto hai giocato: si sale sempre, non si scende mai. Prove: test/hub/cammino.test.mjs.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { gameInfo } from '../../../games/catalog.js';
import { PUNTI, TRAGUARDI, perLivello, livelloDi, traguardiNuovi } from '../../../packages/giocatore/src/progressi.js';

export const CHIAVE = 'desco.cammino';
// punti, livelli e traguardi: le stesse regole del server con l'account (packages/giocatore/src/progressi.js)
export { PUNTI, TRAGUARDI, perLivello, livelloDi };

const vuoto = () => ({ xp: 0, partite: 0, vinte: 0, giochi: {}, traguardi: [], visti: [], ultimo: null });
/** I conti salvati (sempre validi, anche se il ricordo è rotto). */
export function leggi(ricordo){
  const c = ricordo.json(CHIAVE, null);
  if (!c || typeof c !== 'object') return vuoto();
  return { ...vuoto(), ...c, giochi: c.giochi && typeof c.giochi === 'object' ? c.giochi : {}, traguardi: Array.isArray(c.traguardi) ? c.traguardi : [], visti: Array.isArray(c.visti) ? c.visti : [] };
}

/**
 * A fine partita, una volta sola per partita (codice del tavolo + numero della partita): i punti, il livello prima e
 * dopo, i traguardi nuovi. Solo per chi era seduto. → l'esito (salvato anche come c.ultimo) o null.
 */
export function registra(st, ricordo){
  if (st?.table?.phase !== 'fine' || st.me?.seat == null || !st.table.game) return null;
  const chiave = `${st.table.code}:${st.table.played}`;
  const c = leggi(ricordo);
  if (c.visti.includes(chiave)) return c.ultimo?.chiave === chiave ? c.ultimo : null;
  const vinto = Array.isArray(st.table.vinti) && st.table.vinti.includes(st.me.id);
  const nuovoGioco = !c.giochi[st.table.game];
  const voci = [{ voce: 'Partita giocata', punti: PUNTI.partita }];
  if (vinto) voci.push({ voce: 'Vittoria', punti: PUNTI.vittoria });
  if (nuovoGioco) voci.push({ voce: 'Gioco nuovo', punti: PUNTI.giocoNuovo });
  const guadagno = voci.reduce((s, v) => s + v.punti, 0);
  const prima = livelloDi(c.xp);
  c.xp += guadagno; c.partite++; if (vinto) c.vinte++;
  c.giochi[st.table.game] = (c.giochi[st.table.game] || 0) + 1;
  const bravo = (st.table.members || []).some((m) => m.bot === 'bravo' && m.seat != null);
  const extra = { vinto, bravo, serata: st.table.serata?.partite || 0 };
  const nuovi = traguardiNuovi(c.traguardi, { partite: c.partite, vinte: c.vinte, giochi: Object.keys(c.giochi).length }, extra).map((t) => t.id);
  c.traguardi.push(...nuovi);
  c.visti = [...c.visti, chiave].slice(-30);
  const esito = { chiave, voci, guadagno, prima, dopo: livelloDi(c.xp), nuovi };
  c.ultimo = esito;
  ricordo.set(CHIAVE, JSON.stringify(c));
  return esito;
}

const nomeTraguardo = (id) => TRAGUARDI.find((t) => t.id === id)?.nome || id;
const barra = (lv, classe = '') => `<span class="cammino-barra${classe}" aria-hidden="true"><i style="width:${Math.round(100 * lv.dentro / lv.serve)}%"></i></span>`;

/** Il blocco della fine partita che festeggia: i punti, la barra del livello, il primo traguardo nuovo. Poche parole
 *  (il tetto della fine è di 20): le voci dei punti le sente il lettore di schermo; tutto il blocco porta al cammino. */
export function festaHTML(esito){
  if (!esito) return '';
  const sale = esito.dopo.livello > esito.prima.livello;
  const voce = `${esito.guadagno} punti: ${esito.voci.map((v) => v.voce.toLowerCase()).join(', ')}. Livello ${esito.dopo.livello}, mancano ${esito.dopo.serve - esito.dopo.dentro} punti. Apri il tuo cammino`;
  const nuovo = esito.nuovi[0];
  // il nome comincia dal testo che si vede (il traguardo nuovo; punti e livello sono nascosti al lettore di schermo)
  return `<a class="festa" href="#/cammino" data-nav aria-label="${esc(nuovo ? `${nomeTraguardo(nuovo)}. ${voce}` : voce)}">
    <span class="festa-riga" aria-hidden="true"><b class="festa-punti">+${esito.guadagno}</b><span class="festa-livello">${sale ? `Livello ${esito.dopo.livello}!` : `Livello ${esito.dopo.livello}`}</span></span>
    ${barra(esito.dopo)}
    ${nuovo ? `<span class="festa-traguardo">${ICON.medaglia}<span>${esc(nomeTraguardo(nuovo))}</span></span>` : ''}</a>`;
}

/** La pagina «Il tuo cammino» (#/cammino): livello, conti, traguardi presi e da prendere. */
/** conto: il riquadro dell'account (premi.js), vuoto con gli account spenti. */
export function camminoHTML(c, conto = ''){
  const lv = livelloDi(c.xp);
  const giochi = Object.entries(c.giochi).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => `${esc(gameInfo(id)?.name || id)} ${n}`).join(' · ');
  return `<main class="pagina pagina-cammino">
    <header class="barra-pagina"><a class="tondo tondo-barra" href="#/" aria-label="Torna all’inizio"><span class="tondo-ico">${ICON.indietro}</span></a><h1>Il tuo cammino</h1></header>
    ${conto}<section class="cammino-testa"><p class="cammino-livello">Livello ${lv.livello}</p>${barra(lv, ' grande')}<p class="nota">${lv.dentro} punti su ${lv.serve}</p></section>
    <ul class="cammino-conti"><li><b>${c.partite}</b><span>partite</span></li><li><b>${c.vinte}</b><span>vinte</span></li><li><b>${Object.keys(c.giochi).length}</b><span>giochi</span></li></ul>
    ${giochi ? `<p class="nota">${giochi}</p>` : ''}
    <h2>Traguardi</h2>
    <ul class="cammino-traguardi">${TRAGUARDI.map((t) => { const ok = c.traguardi.includes(t.id); return `<li class="${ok ? 'preso' : 'da-prendere'}">${ok ? ICON.medaglia : ''}<span>${esc(t.nome)}</span>${ok ? '' : '<span class="solo-voce">: da prendere</span>'}</li>`; }).join('')}</ul>
    <p class="nota cammino-nota">Resta su questo telefono e non entra nelle classifiche.</p></main>`;
}
