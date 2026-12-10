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

const vuoto = () => ({ xp: 0, partite: 0, vinte: 0, giochi: {}, vinteGiochi: {}, storia: [], traguardi: [], visti: [], ultimo: null });
/** Quante partite restano nella storia di questo telefono. */
export const STORIA = 20;
/** I conti salvati (sempre validi, anche se il ricordo è rotto). */
export function leggi(ricordo){
  const c = ricordo.json(CHIAVE, null);
  if (!c || typeof c !== 'object') return vuoto();
  return { ...vuoto(), ...c, giochi: c.giochi && typeof c.giochi === 'object' ? c.giochi : {},
    vinteGiochi: c.vinteGiochi && typeof c.vinteGiochi === 'object' ? c.vinteGiochi : {}, storia: Array.isArray(c.storia) ? c.storia : [], traguardi: Array.isArray(c.traguardi) ? c.traguardi : [], visti: Array.isArray(c.visti) ? c.visti : [] };
}

/**
 * A fine partita, una volta sola per partita (codice del tavolo + numero della partita): i punti, il livello prima e
 * dopo, i traguardi nuovi, i conti del gioco e la riga nella storia (le ultime STORIA partite). Solo per chi era seduto. → l'esito (salvato anche come c.ultimo) o null.
 */
export function registra(st, ricordo, ora = Date.now()){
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
  if (vinto) c.vinteGiochi[st.table.game] = (c.vinteGiochi[st.table.game] || 0) + 1;
  c.storia = [{ g: st.table.game, t: ora, v: vinto ? 1 : 0 }, ...c.storia].slice(0, STORIA);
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
    ${nuovo ? `<span class="festa-traguardo"><span class="medaglia" aria-hidden="true">${ICON[MEDAGLIE[nuovo]?.ico] || ICON.medaglia}</span><span>${esc(nomeTraguardo(nuovo))}</span></span>` : ''}</a>`;
}

/** Le medaglie (16 §2): per ogni traguardo l'icona, il nome corto sotto il tondo e, dove si conta, quanto manca.
 *  Il nome intero resta quello di TRAGUARDI (lo legge il lettore di schermo). */
const MEDAGLIE = {
  'prima-partita': { ico: 'gioca', corto: 'Prima partita' },
  'prima-vittoria': { ico: 'coppa', corto: 'Prima vittoria' },
  'partite-10': { ico: 'partita', corto: '10 partite', conta: (c) => c.partite, su: 10 },
  'partite-50': { ico: 'partita', corto: '50 partite', conta: (c) => c.partite, su: 50 },
  'vinte-10': { ico: 'corona', corto: '10 vittorie', conta: (c) => c.vinte, su: 10 },
  'giochi-3': { ico: 'carte', corto: '3 giochi', conta: (c) => Object.keys(c.giochi).length, su: 3 },
  'giochi-6': { ico: 'mazzo', corto: '6 giochi', conta: (c) => Object.keys(c.giochi).length, su: 6 },
  serata: { ico: 'feste', corto: 'Una serata' },
  'computer-bravo': { ico: 'bot', corto: 'Computer bravo' },
};
function medagliaHTML(t, c, i){
  const m = MEDAGLIE[t.id] || { ico: 'medaglia', corto: t.nome };
  const ok = c.traguardi.includes(t.id);
  const fatto = m.conta ? Math.min(m.su, m.conta(c)) : 0;
  const quanto = !ok && m.conta ? `<span class="medaglia-quanto" aria-hidden="true">${fatto} di ${m.su}</span>` : '';
  const voce = `${t.nome}${ok ? ': preso' : m.conta ? `: da prendere, ${fatto} di ${m.su}` : ': da prendere'}`;
  return `<li class="${ok ? 'preso' : 'da-prendere'}" style="--i:${i}"><span class="medaglia" aria-hidden="true">${ICON[ok ? m.ico : 'lucchetto'] || ICON.medaglia}</span><span class="medaglia-nome" aria-hidden="true">${esc(m.corto)}</span>${quanto}<span class="solo-voce">${esc(voce)}</span></li>`;
}

/** La pagina «Il tuo cammino» (#/cammino): chi sei, livello, conti, medaglie prese e da prendere. */
/** conto: il riquadro dell'account (premi.js), vuoto con gli account spenti. chi: { nome, pedina } di questo telefono. */
export function camminoHTML(c, conto = '', chi = null){
  const lv = livelloDi(c.xp);
  const nome = (id) => esc(gameInfo(id)?.name || id);
  const giochi = Object.entries(c.giochi).sort((a, b) => b[1] - a[1]).map(([id, n]) => `<tr><th scope="row">${nome(id)}</th><td>${n}</td><td>${c.vinteGiochi?.[id] || 0}</td></tr>`).join('');
  const giorno = (t) => { const d = new Date(t); return Number.isFinite(d.getTime()) ? `${d.getDate()}/${d.getMonth() + 1}` : ''; };
  const storia = (c.storia || []).map((p) => `<li${p.v ? ' class="vinta"' : ''}><span>${nome(p.g)}</span><span class="cammino-giorno">${giorno(p.t)}</span>${p.v ? `<b>Vinta</b>` : ''}</li>`).join('');
  const presi = TRAGUARDI.filter((t) => c.traguardi.includes(t.id)).length;
  const conto3 = (ico, n, parola) => `<li>${ICON[ico]}<b>${n}</b><span>${parola}</span></li>`;
  return `<main class="pagina pagina-cammino">
    <header class="barra-pagina"><a class="tondo tondo-barra" href="#/" aria-label="Torna all’inizio"><span class="tondo-ico">${ICON.indietro}</span></a><h1>Il tuo cammino</h1></header>
    ${conto}<section class="cammino-testa">${chi?.pedina ? `<span class="cammino-chi">${chi.pedina}${chi.nome ? `<b>${esc(chi.nome)}</b>` : ''}</span>` : ''}
      <p class="cammino-livello">Livello ${lv.livello}</p>${barra(lv, ' grande')}<p class="nota">${lv.dentro} punti su ${lv.serve}</p></section>
    <ul class="cammino-conti">${conto3('partita', c.partite, 'partite')}${conto3('coppa', c.vinte, 'vinte')}${conto3('carte', Object.keys(c.giochi).length, 'giochi')}</ul>
    <h2 class="cammino-titolo">Traguardi <span class="cammino-presi">${presi} di ${TRAGUARDI.length}</span></h2>
    <ul class="cammino-traguardi">${TRAGUARDI.map((t, i) => medagliaHTML(t, c, i)).join('')}</ul>
    ${giochi ? `<h2>I tuoi giochi</h2><table class="cammino-giochi"><thead><tr><th scope="col"><span class="solo-voce">Gioco</span></th><th scope="col">Partite</th><th scope="col">Vinte</th></tr></thead><tbody>${giochi}</tbody></table>` : ''}
    ${storia ? `<h2>Ultime partite</h2><ol class="cammino-storia">${storia}</ol>` : ''}
    <p class="nota cammino-nota">Resta su questo telefono e non entra nelle classifiche.</p></main>`;
}
