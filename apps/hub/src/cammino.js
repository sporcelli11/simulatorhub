// Desco · «Il cammino su questo telefono» e la fine partita che festeggia (G14, piano «Ora»). Punti esperienza,
// livello e traguardi dell'ospite vivono solo su questo telefono (ricordo 'desco.cammino'): non vanno al server e
// non entrano mai nelle classifiche (lì conterà solo ciò che scrive il server, con l'account). Il livello misura
// quanto hai giocato: si sale sempre, non si scende mai. Prove: test/hub/cammino.test.mjs.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { puntoInfo } from './info.js';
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
  const voce = `${esito.guadagno} punti: ${esito.voci.map((v) => v.voce.toLowerCase()).join(', ')}. Sei al livello ${esito.dopo.livello} e ti mancano ${esito.dopo.serve - esito.dopo.dentro} punti per il prossimo livello. Vedi i tuoi progressi.`;
  const nuovo = esito.nuovi[0];
  // il nome comincia dal testo che si vede (il traguardo nuovo; punti e livello sono nascosti al lettore di schermo)
  return `<a class="festa" href="#/cammino" data-nav aria-label="${esc(nuovo ? `${nomeTraguardo(nuovo)}. ${voce}` : voce)}">
    <span class="festa-riga" aria-hidden="true"><b class="festa-punti">+${esito.guadagno}</b><span class="festa-livello">${sale ? `Livello ${esito.dopo.livello}` : `Livello ${esito.dopo.livello}`}</span></span>
    ${barra(esito.dopo)}
    ${nuovo ? `<span class="festa-traguardo"><span class="medaglia" aria-hidden="true">${ICON[MEDAGLIE[nuovo]?.ico] || ICON.medaglia}</span><span>${esc(nomeTraguardo(nuovo))}</span></span>` : ''}</a>`;
}

/** Le medaglie (16 §2): per ogni traguardo la sua icona (una diversa per ognuno, anche prima di prenderlo: appunti di
 *  Sergio dell'11/12/2026, punto 10), il nome corto sotto il tondo, dove si conta quanto manca, come si prende (una
 *  frase, la stessa condizione di TRAGUARDI in progressi.js) e quanto è raro. La rarità è una fascia decisa da noi su
 *  quanto è lungo o difficile arrivarci, non una statistica: i conti degli ospiti restano sul telefono e il server
 *  non sa quanti l'hanno preso. Il nome intero resta quello di TRAGUARDI (lo legge il lettore di schermo). */
export const RARITA = Object.freeze({ comune: 'Comune', raro: 'Raro', 'molto-raro': 'Molto raro' });
export const MEDAGLIE = Object.freeze({
  'prima-partita': { ico: 'gioca', corto: 'Prima partita', come: 'Finisci una partita, a qualsiasi gioco.', rarita: 'comune' },
  'prima-vittoria': { ico: 'coppa', corto: 'Prima vittoria', come: 'Vinci una partita.', rarita: 'comune' },
  'partite-10': { ico: 'partita', corto: '10 partite', come: 'Finisci 10 partite.', rarita: 'comune', conta: (c) => c.partite, su: 10 },
  'partite-50': { ico: 'medaglia', corto: '50 partite', come: 'Finisci 50 partite.', rarita: 'molto-raro', conta: (c) => c.partite, su: 50 },
  'vinte-10': { ico: 'corona', corto: '10 vittorie', come: 'Vinci 10 partite.', rarita: 'raro', conta: (c) => c.vinte, su: 10 },
  'giochi-3': { ico: 'carte', corto: '3 giochi', come: 'Finisci almeno una partita in 3 giochi diversi.', rarita: 'comune', conta: (c) => Object.keys(c.giochi).length, su: 3 },
  'giochi-6': { ico: 'mazzo', corto: '6 giochi', come: 'Finisci almeno una partita in 6 giochi diversi.', rarita: 'raro', conta: (c) => Object.keys(c.giochi).length, su: 6 },
  serata: { ico: 'feste', corto: 'Una serata', come: 'Gioca 3 partite di fila allo stesso tavolo.', rarita: 'raro' },
  'computer-bravo': { ico: 'bot', corto: 'Computer esperto', come: 'Batti il computer al livello «Esperto».', rarita: 'raro' },
});
const medagliaDi = (t) => MEDAGLIE[t.id] || { ico: 'medaglia', corto: t.nome, come: '', rarita: 'comune' };
function medagliaHTML(t, c, i){
  const m = medagliaDi(t);
  const ok = c.traguardi.includes(t.id);
  const fatto = m.conta ? Math.min(m.su, m.conta(c)) : 0;
  const quanto = !ok && m.conta ? `<span class="medaglia-quanto" aria-hidden="true">${fatto} di ${m.su}</span>` : '';
  const voce = `${t.nome}${ok ? ': raggiunto' : m.conta ? `: da raggiungere, ${fatto} di ${m.su}` : ': da raggiungere'}`;
  // ogni medaglia è un pulsante: un tocco apre che cos'è, come si prende e quanto è rara (la «i» nell'angolo lo dice)
  return `<li class="${ok ? 'preso' : 'da-prendere'}" style="--i:${i}"><button type="button" class="medaglia-bt" data-act="traguardo" data-id="${esc(t.id)}"><span class="medaglia" aria-hidden="true">${ICON[m.ico] || ICON.medaglia}<span class="medaglia-i">i</span></span><span class="medaglia-nome" aria-hidden="true">${esc(m.corto)}</span>${quanto}<span class="solo-voce">${esc(voce)}</span></button></li>`;
}
/** Il foglio di un traguardo: la medaglia grande, il nome, se è preso (o quanto manca), come si prende, quanto è raro
 *  e i punti che dà. Poche righe, ognuna con la sua etichetta. '' se il traguardo non esiste. */
export function traguardoHTML(id, c){
  const t = TRAGUARDI.find((x) => x.id === id);
  if (!t) return '';
  const m = medagliaDi(t), ok = c.traguardi.includes(t.id);
  const fatto = m.conta ? Math.min(m.su, m.conta(c)) : 0;
  const statoT = ok ? 'Raggiunto' : m.conta ? `${fatto} di ${m.su}` : 'Da raggiungere';
  const riga = (nome, valore) => `<div><dt>${nome}</dt><dd>${valore}</dd></div>`;
  return `<div class="traguardo-foglio ${ok ? 'preso' : 'da-prendere'}"><span class="medaglia grande" aria-hidden="true">${ICON[m.ico] || ICON.medaglia}</span>
    <h2 id="foglio-traguardo-titolo">${esc(t.nome)}</h2><p class="traguardo-stato">${statoT}</p>
    <dl class="traguardo-dati">${riga('Come si raggiunge', esc(m.come))}${riga('Rarità', RARITA[m.rarita] || RARITA.comune)}${riga('Vale', `${t.premio} punti`)}</dl></div>`;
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
    <header class="barra-pagina"><a class="tondo tondo-barra" href="#/" aria-label="Torna all’inizio"><span class="tondo-ico">${ICON.indietro}</span></a><h1>I tuoi progressi</h1>${puntoInfo('I risultati restano su questo telefono e non entrano nelle classifiche.', { di: 'I tuoi progressi' })}</header>
    ${conto}<section class="cammino-testa">${chi?.pedina ? `<span class="cammino-chi">${chi.pedina}${chi.nome ? `<b>${esc(chi.nome)}</b>` : ''}</span>` : ''}
      <p class="cammino-livello">Livello ${lv.livello}</p>${barra(lv, ' grande')}<p class="cammino-punti">${ICON.punti}<b>${lv.dentro}</b><span>/ ${lv.serve}</span><span class="solo-voce">punti su ${lv.serve}</span></p></section>
    <ul class="cammino-conti">${conto3('partita', c.partite, 'partite')}${conto3('coppa', c.vinte, 'vinte')}${conto3('carte', Object.keys(c.giochi).length, 'giochi')}</ul>
    <h2 class="cammino-titolo">Traguardi <span class="cammino-presi">${presi} di ${TRAGUARDI.length}</span></h2>
    <ul class="cammino-traguardi">${TRAGUARDI.map((t, i) => medagliaHTML(t, c, i)).join('')}</ul>
    ${giochi ? `<h2>I tuoi giochi</h2><table class="cammino-giochi"><thead><tr><th scope="col"><span class="solo-voce">Gioco</span></th><th scope="col">Partite</th><th scope="col">Vinte</th></tr></thead><tbody>${giochi}</tbody></table>` : ''}
    ${storia ? `<h2>Ultime partite</h2><ol class="cammino-storia">${storia}</ol>` : ''}</main>`;
}
