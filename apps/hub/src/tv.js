// TV · la pagina del tavolo, quella che si trasmette: prima l'attesa (tv-salotto.js), poi il tavolo comune
// (mai le carte di nessuno: la TV riceve solo la vista pubblica), poi la fine. Pelle «Sul tavolo» (09): il panno, Lilita
// One, le pedine dei giochi, misure in rem (la radice cresce con lo schermo, tv.css). Solo HTML.
import { arenaDi, idArena } from './arene.js';
import { gameInfo } from '../../../games/catalog.js';
import { tvSalottoHTML, mineLink, giraHTML } from './tv-salotto.js';
import { LOGO, ICON } from './icons.js';
import { esc } from './cards.js';
import { capotavola, nomeDi, pedina } from './frasi.js';
import { dato, codice, pedinaHTML, persona, stato, soloVoce, coloreMembro } from './dati.js';
import { PERCHE } from '../../../packages/leghe/src/privata.js';
import { improntaCorta } from '../../../packages/engine/src/sigillo.js';
import { tempoMossa } from './partita.js';
import { nomeRegolamento } from './regole.js';
import { GAMES } from '../../../games/index.js';
import { conVincitori } from './festa.js';

/** Sulla TV i dettagli della fine (frasi.js dettagli()) sono aperti: c'è spazio e nessuno li tocca. */
const aperti = (html) => html.replace(/<details class="dettagli">/g, '<details class="dettagli" open>');
/** La fine sulla TV: con i dettagli (la tabella dell'ultima smazzata, i premi) in due colonne, a sinistra titolo,
 *  classifica e nota, a destra i dettagli; così entra tutto nello schermo, che non si può scorrere. fascia: il tavolo
 *  mostra il conto dell'ultima smazzata (la tabella e le prese, prese.js: Scopa, Scopone, Tressette); la fine è una
 *  fascia in alto, al posto della barra, e il conto resta in vista sotto, come a ogni fine smazzata (backlog #7). Nel
 *  riquadro sopra il tavolo velato la tabella e le prese, una sotto l'altra, non entravano. */
function fineTV(html, nota, { fascia = false } = {}){
  if (fascia) return `<div class="tv-fine fascia"><div class="fine">${html}${nota}</div></div>`;
  const det = html.match(/<details class="dettagli"[^>]*>[\s\S]*?<\/details>/g);
  if (!det) return `<div class="tv-fine"><div class="fine">${html}${nota}</div></div>`;
  // il titolo sopra le due colonne, largo quanto il riquadro: in colonna andava a capo («Vincono Anna / e Carla»)
  const titolo = html.match(/<h2 class="fine-titolo">[\s\S]*?<\/h2>/)?.[0] || '';
  const festa = html.match(/<div class="fine-festa"[\s\S]*?<\/div>/)?.[0] || '';
  const resto = [...det, titolo, festa].filter(Boolean).reduce((h, d) => h.replace(d, ''), html);
  // con le prese fra i dettagli (la Briscola, prese.js) il riquadro prende tutta la larghezza: i semi di ognuno su una
  // riga, e il contatore resta dentro anche in tre
  const prese = det.some((d) => d.includes('prese-tv'));
  return `<div class="tv-fine"><div class="fine due${prese ? ' con-prese' : ''}">${prese ? '' : festa}${titolo}<div class="fine-colonne"><div class="fine-col">${resto}${nota}</div><div class="fine-col fine-col-dettagli">${det.join('')}</div></div></div></div>`;
}

/** Chi ridà le carte e decide se si gioca ancora (capotavola() di frasi.js, la regola del tavolo): il membro, con il
 *  suo posto nell'elenco (il colore della pedina). */
function chiDecide(st){
  const ms = st?.table?.members || [], nome = capotavola(st);
  const i = ms.findIndex((m) => esc(m.name) === nome);
  return i < 0 ? null : { m: ms[i], i };
}
/** Fine sulla TV: «Ancora? Decide» e la persona che decide (la corona, la sua pedina e il nome). */
function ancora(st){
  const c = chiDecide(st);
  return `<p class="tv-fine-nota">${ICON.corona}<span>Un’altra partita? Decide</span>${c ? `${pedinaHTML({ nome: c.m.name, colore: coloreMembro(c.m, c.i), animale: c.m.animale, bot: !!c.m.bot })}<b>${esc(c.m.name)}</b>` : '<b>il capotavola</b>'}</p>`;
}
/** Il posto di chi ha il turno, se il momento comincia con «Tocca a…» e nomina proprio lui: allora il momento prende la
 *  sua pedina (la forma del posto acceso). Altrimenti null (il momento racconta altro: «Prende Anna»). Serve solo ai
 *  momenti scritti come testo semplice: tocca() di frasi.js dà già la pedina (comincia con <span class="chi-fa">) e
 *  qui non se ne aggiunge una seconda. */
function turnoNelMomento(st, frase){
  const t = st?.view?.turn;
  if (!Number.isInteger(t) || !/^Tocca a/.test(frase) || !(st.table.members || []).some((m) => m.seat === t)) return null;
  return frase.includes(esc(nomeDi(st, t))) ? t : null;
}

/** A fine partita sulla TV, i punti di lega di chi era al tavolo (esitoLegaHTML di leghe.js, con tv): la coppa e il
 *  nome della lega, poi ogni persona con la pedina e i punti con la parola; lo «0» oltre il limite del giorno dice
 *  perché, accanto. Se la partita non conta: l'etichetta «Non conta» e il motivo, che resta una frase. */
export function esitoLegaTV(st){
  const e = st?.table?.esitoLega;
  if (!e) return '';
  const nome = e.nome || st.table.lega?.nome || 'la lega';
  const testa = `<span class="tv-esito-nome">${ICON.coppa}<span>${esc(nome)}</span></span>`;
  if (!e.contata){
    const perche = PERCHE[e.perche] || '';
    return perche ? `<div class="esito-lega tv-esito-lega non-conta"><p class="tv-esito-testa" aria-hidden="true">${testa}${stato('non-conta')}<span class="tv-esito-perche">${perche}</span></p>${soloVoce(`Non conta per la lega ${nome}: ${perche}.`)}</div>` : '';
  }
  return `<div class="esito-lega tv-esito-lega"><p class="tv-esito-testa">${soloVoce('Lega')}${testa}</p>${righeEsitoLega(st, e, { classe: 'tv-esito-righe', tu: false })}</div>`;
}

/** Le righe dei punti di lega a fine partita, una forma sola per TV e telefono (valutazione 54): la persona (pedina,
 *  nome, «tu» per chi guarda dal telefono, mai sulla TV che è di tutti) e «+3 punti di lega» con la stella; lo «0» oltre il limite del giorno dice perché,
 *  accanto («0 punti di lega · oltre il limite del giorno»). Nel tabellone di un'eliminazione non ci sono punti: si
 *  dice chi passa il turno e chi esce, «si rigioca» se è finita pari, «vince il tabellone» dopo la finale. */
export function righeEsitoLega(st, e, { classe = '', tu = true } = {}){
  const ms = st.table.members || [];
  const turno = (r) => (e.rigioca ? 'pari: si rigioca' : (r.esito ? r.esito === 'vinta' : r.rank === 1) ? (e.campione ? 'vince il tabellone' : 'passa il turno') : 'esce dal tabellone');
  const righe = e.righe.map((r, j) => {
    const i = ms.findIndex((m) => m.id === r.id);
    const p = r.punti || 0;
    const v = e.tabellone ? dato({ valore: turno(r) }) : dato({ ico: 'punti', valore: `${p > 0 ? '+' : ''}${p} ${p === 1 ? 'punto' : 'punti'} di lega` });
    return `<li>${persona({ nome: r.nome, colore: i < 0 ? (j % 8) + 1 : coloreMembro(ms[i], i), animale: ms[i]?.animale, io: tu && !!(r.id && r.id === st.me?.id) })}${v}${r.oltre ? '<small class="tv-esito-perche">· oltre il limite giornaliero</small>' : ''}</li>`;
  }).join('');
  return `<ul class="esito-righe${classe ? ` ${classe}` : ''}">${righe}</ul>`;
}

/**
 * r: rotta { code }, st: vista della TV, ui: interfaccia del gioco. → { key, html, moving }
 * Il momento della TV (una frase in basso al centro, §6.1) lo dà ui.moment(st), se il gioco ce l'ha: «Tocca ad Anna».
 * È l'unica zona aria-live della TV; i giochi che non hanno moment() raccontano il momento al centro del tavolo.
 */
/** L'impronta del mazzo (mazzo sigillato, G13): le 8 cifre piccole nell'angolo in basso a destra (nella testata non
 *  c'è posto accanto a smazzata e traguardo), le stesse del menu «⋯» dei telefoni. Il lucchetto sta qui: l'etichetta «Mazzo
 *  sigillato» in mezzo al tavolo copriva le prime carte, i dadi e l'arrivo dei cavalli (22/12/2026); resta sui telefoni. */
const impronta = (st) => {
  const c = improntaCorta(st.table.impronta);
  return c ? `<p class="tv-codice-barra tv-impronta"><span class="tv-codice-parola" aria-hidden="true">${ICON.lucchetto}Impronta</span>${dato({ valore: c, voce: `impronta del mazzo ${[...c.replace(' ', '')].join(' ')}`, classe: 'dato-codice tv-codicino' })}</p>` : '';
};
export function tvScreen(r, st, ui, { bars = '', esito = '' } = {}){
  if (st.table.phase === 'salotto' || !ui || !st.view) return { key: 'tv-salotto', html: tvSalottoHTML(r, st, { bars }), moving: false };
  const g = gameInfo(st.table.game);
  const over = st.table.phase === 'fine';
  const frase = !over && ui.moment ? ui.moment(st) : '';
  const chi = frase ? turnoNelMomento(st, frase) : null;
  // a che punto è la partita (mano, smazzata, presa, traguardo): accanto al nome del gioco, nello stesso posto per tutti
  // il modo di giocare scelto, accanto al nome del gioco («Cucù · Il Morto»), se non è quello di partenza
  const modo = nomeRegolamento(GAMES[st.table.game]?.rules, st.table.options);
  const avanza = !over && ui.avanza ? (ui.avanza(st) || []).filter(Boolean) : [];
  const tavolo = aperti(ui.table(st));
  // a fine partita, se il tavolo mostra il conto dell'ultima smazzata (con-prese), la fine è una fascia (fineTV)
  const fascia = over && tavolo.includes('con-prese');
  // l'arena dei giochi di Natale (arene.js): il fondale intorno al panno, come primo figlio, dietro a tutto
  const ar = arenaDi(ui, st), idA = idArena(ar);
  return { key: 'tv-gioco', moving: true, html: `<div class="tv tv-gioco gioco-${st.table.game}${fascia ? ' con-fascia' : ''}${idA ? ` con-arena con-arena-${idA}` : ''}">${ar}${bars}${giraHTML()}
    <header class="tv-barra"><span class="marchio">${LOGO}Desco</span><span class="tv-nome-gioco">${st.table.fermo && !over ? `<span class="tv-fermo" role="status">${ICON.pausa}<span>Pausa</span></span>` : g.name}${modo ? ` <small>${esc(modo)}</small>` : ''}</span>${avanza.length ? `<span class="tv-avanza">${avanza.join('')}</span>` : ''}<span class="tv-codice-barra"><span class="tv-codice-parola" aria-hidden="true">Tavolo</span>${dato({ ...codice(r.code), classe: 'dato-codice tv-codicino' })}</span></header>
    <main class="tv-tavolo">${tavolo}</main>
    ${!over && ui.moment ? `<p class="momento tv-momento" aria-live="polite"><span>${chi != null ? pedina(st, chi, { classe: 'tv-momento-pedina' }) : ''}${frase}${frase || !st.table.scade?.lunga ? tempoMossa(st, { voce: false }) : ''}</span></p>` : ''}
    ${over ? fineTV(aperti(fascia ? ui.result(st) : conVincitori(ui.result(st), st)), `${esito}${ancora(st)}`, { fascia }) : ''}
    ${impronta(st)}${mineLink(r.code)}
  </div>` };
}
