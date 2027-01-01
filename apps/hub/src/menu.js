// Menu · le schermate fuori dal tavolo, sul panno (pelle «Sul tavolo», 09). L'Inizio (richiesta dell'utente del
// 22/12/2026: «i giochi di Natale devono essere la prima cosa che si vede»): nelle feste la testata dei giochi di Natale
// con un'azione sola, le undici locandine, come funziona in tre passi, gli altri giochi, le leghe. Fuori dalle feste la
// testata di Desco e i Classici prima. Poi «Scegli il gioco» (#/gioca) con i filtri, la pagina del gioco, le regole,
// «Entra con un codice», «Il tuo mazzo», «Come funziona». Solo HTML: gli eventi sono in main.js. Le stesse funzioni, nella
// build, scrivono le pagine statiche con titolo e anteprima (pagine.js alla radice).
// Testi (09 §2): un'azione = icona + una o due parole, i numeri con l'icona, niente paragrafi sugli schermi.
import { CATALOG, SCAFFALI, SCAFFALI_PRONTI, MAZZI, ETICHETTE, gameInfo, giochiDi, tintaDi, durataTesto, stagioneFeste, scaffaliOra } from '../../../games/catalog.js';
import { percorsoGioco } from '../../../games/indirizzi.js';
import { locandina } from './locandine.js';
import { fotoTV, fotoTel, HA_FOTO } from './foto.js';
import { cardHTML, backHTML, deckPickerHTML, esc } from './cards.js';
import { ICON, LOGO } from './icons.js';
import { datiHTML, giocatori, durata, giocatoriTesto, giocatoriCifre, stato, sezioneHTML } from './dati.js';
import { minuti } from './formati.js';
import { ricordo, ultimoTavolo } from './store.js';
import { regoleHTML, comeSiGiocaHTML, provaInvitoHTML, apribile } from './regole.js';
import { puntoInfo } from './info.js';
import { camminoHTML, leggi as leggiCammino } from './cammino.js';
import { animaleSVG } from './animali.js';
import { riquadroCamminoHTML, statoAccount } from './premi.js';
import { contoIo, INFORMATIVA, voceEsterna, schermoTV } from './conto.js';
import { voceSchermoInteroHTML } from './schermo-intero.js';
import { annuncioHTML } from './annuncio.js';
import { sullaTvHTML, invitoTvHTML } from './sulla-tv.js';
import { apertiHTML, siApre } from './aperti.js';
import { scenaFamiglia, passiHTML as passiVeri, percheHTML, modiHTML } from './racconto.js';
import { guidaHTML } from './guida.js';
import { linguaHTML, invitoLinguaHTML } from './lingua.js';

/** Un codice di tavolo vero (senza I e O): il tavolo di casa, contro il computer senza rete, non ha un codice da mostrare. */
const CODE_VERO = /^[A-HJ-NP-Z]{5}$/;
export { stagioneFeste };

/** Tondo della barra in alto (48 px, solo icona, con aria-label). */
export const tondoBarra = (href, icon, label) => `<a class="tondo tondo-barra" href="${href}" aria-label="${label}" data-nav><span class="tondo-ico">${ICON[icon]}</span></a>`;
/** Barra in alto delle pagine interne (09 §4): indietro, il titolo (h: 'h1' o 'p' quando il titolo vero è sotto), a
 *  destra quello che serve, o niente. */
const testa = (title, back = '#/', h = 'h1', destra = '') => `<header class="barra">
  ${tondoBarra(back, 'indietro', 'Indietro')}${title ? `<${h} class="barra-titolo">${title}</${h}>` : '<span class="barra-vuoto"></span>'}${destra}</header>`;

// giocatori e minuti stanno in dati.js (informazioni come entità, 14): qui restano per chi li prende dal menu
export { giocatoriTesto, giocatoriCifre };
/** I minuti in cifre: «10'», «15-25'». */
export const minutiCifre = (g) => minuti(g.durata);

/** Emblema del gioco: carte vere disegnate da cardHTML (o il numero della tombola, o le figure del mercante). */
export function emblemaHTML(g){
  const e = g.emblema;
  if (Array.isArray(e)) return `<span class="emblema carte-${Math.min(e.length, 7)}">${e.map((c) => (c === 'dorso' ? backHTML({ extra: 'em-dorso' }) : cardHTML(c, { tag: 'span' }))).join('')}</span>`;
  if (e?.numero) return `<span class="emblema emblema-tombola"><span class="tombola-numero">${e.numero}</span><span class="tombola-riga"><i>7</i><i>23</i><i>48</i><i>61</i><i>90</i></span></span>`;
  if (e?.carte) return `<span class="emblema emblema-scritta">${e.carte.map((c) => cardHTML(c, { tag: 'span' })).join('')}<span class="scritta">${esc(e.scritta)}</span></span>`;
  if (e?.segno) return `<span class="emblema emblema-tombola"><span class="tombola-numero">${esc(e.segno)}</span></span>`;   // il Quiz: il punto di domanda sul disco
  if (e?.figure) return `<span class="emblema emblema-figure">${e.figure.map((f) => `<span class="figura-mini">${{ abete: '🎄', regalo: '🎁', dadi: '🎲', nera: '⚫', bianca: '⚪', cavallo: '♞', torre: '♜', maschere: '🎭', mani: '👐' }[f] || (/^[A-Z]$/.test(f) ? f : '🃏')}</span>`).join('')}</span>`;
  return '';
}

/** Due carte vere per la scheda del catalogo (09 §4: il gioco è il suo mazzo, −9° e +8°). Senza carte (Tombola,
 *  Mercante in fiera) l'emblema. */
const MAZZETTO = { briscola: ['B1', 'D3'], scopa: ['D7', 'C1'], burraco: ['J1', 'H13'], 'scala-40': ['P1', 'Q12'], ramino: ['Q7', 'J2'], tressette: ['S1', 'B3'],
  scopone: ['D7', 'S7'], rubamazzo: ['B10', 'C10'], cucu: ['B10', 'C5'], 'sette-e-mezzo': ['D10', 'C7'], asino: ['S9', 'C9'], trentuno: ['C1', 'C10'], solitario: ['H1', 'P13'], 'briscola-chiamata': ['S10', 'S3'],
  cirulla: ['C7', 'D1'], 'scopa-15': ['C5', 'D10'], traversone: ['B1', 'S3'] };
/** La carta che riconosce il gioco negli elenchi piccoli (il chip del tavolo, le righe del foglio dei giochi, le leghe):
 *  una per gioco, mai la stessa di un altro (Scopa e Scopone, Rubamazzo e Cucù avevano la stessa prima carta). */
const CARTA_GIOCO = { briscola: 'B1', scopa: 'D7', scopone: 'S7', rubamazzo: 'B10', cucu: 'C5', tressette: 'S1', 'sette-e-mezzo': 'D10',
  burraco: 'J1', 'scala-40': 'P1', ramino: 'Q7', asino: 'S9', trentuno: 'C1', solitario: 'H1', 'briscola-chiamata': 'S10',
  cirulla: 'C7', 'scopa-15': 'D5', traversone: 'B3' };
/** Senza carte, il segno dell'emblema su una carta piccola: il numero della tombola, la figura del mercante. */
const SEGNO_GIOCO = { tombola: ['90', 'gm-numero'], 'mercante-in-rete': ['🎁', 'gm-figura'], oca: ['🎲', 'gm-figura'], quiz: ['?', 'gm-numero'], 'nomi-cose-citta': ['A', 'gm-numero'], mimi: ['🎭', 'gm-figura'], dama: ['⚫', 'gm-figura'], scacchi: ['♞', 'gm-figura'], backgammon: ['⚪', 'gm-figura'], domino: ['6·6', 'gm-numero'], diecimila: ['🎲', 'gm-figura'] };
/** La carta del gioco, piccola, accanto al suo nome (solo per l'occhio: il nome è scritto). Senza carta, niente. */
export function cartaGioco(g){
  if (CARTA_GIOCO[g?.id]) return cardHTML(CARTA_GIOCO[g.id], { tag: 'span', extra: 'carta-chip', attrs: 'aria-hidden="true"' });
  const s = SEGNO_GIOCO[g?.id];
  return s ? `<span class="carta carta-chip gioco-mini ${s[1]}" aria-hidden="true">${s[0]}</span>` : '';
}
export const mazzettoHTML = (g) => (MAZZETTO[g.id] ? `<span class="mazzetto">${MAZZETTO[g.id].map((c) => cardHTML(c, { tag: 'span' })).join('')}</span>` : emblemaHTML(g));

/** Contro chi (studio «Dove e contro chi», proposta 1, approvata il 07/12): dopo il gioco una domanda sola, nel foglio
 *  di scegliModo (menu-tavolo.js). Dove si vede il tavolo (questo telefono o la TV) si sceglie nel tavolo, e «A
 *  distanza» è il link dell'invito. La scelta dell'ultima volta si ricorda per ogni gioco (desco.modo.gioco.<id>);
 *  le scelte di prima (tv, telefoni, distanza) valgono «Con gli amici». */
export const MODI = [
  { id: 'amici', icon: 'persone', nome: 'Con gli amici', nota: 'Nella stessa stanza o a distanza' },
  { id: 'computer', icon: 'bot', nome: 'Contro il computer', nota: '' },
];
export const modoDi = (id) => MODI.find((m) => m.id === id) || null;
/** «Con chi è su Desco»: solo nei giochi che si possono aprire a tutti (services/table/src/aperti.js). */
export const MODO_APERTO = { id: 'aperto', icon: 'mondo', nome: 'Con chi è su Desco', nota: 'Cominci contro il computer e chi arriva prende il suo posto' };
export const modiDi = (id) => (siApre(id) ? [MODI[0], MODO_APERTO, MODI[1]] : MODI);
/** Contro chi l'ultima volta per questo gioco, se c'è. */
export const modoDelGioco = (id) => { const v = ricordo.get(`desco.modo.gioco.${id}`); return v === 'computer' || (v === 'aperto' && siApre(id)) ? v : v ? 'amici' : null; };
export const ricordaModo = (id, modo) => ricordo.set(`desco.modo.gioco.${id}`, modo);

/** Scheda di un gioco: la sua scena (locandine.js), il nome, persone e minuti in icone, se si gioca anche da soli e «Gioca».
 *  Senza scena (i giochi in arrivo) resta la fascia della famiglia con due carte vere.
 *  La scheda è un collegamento vero alla pagina del gioco (/tombola): funziona anche prima che parta il programma e
 *  aperto in un'altra scheda; al tocco main.js apre invece «Con gli amici» o «Contro il computer» (data-apri). */
function tile(g, apre = false, { h = 'span' } = {}){
  const gioca = g.stato === 'gioca', scena = gioca ? locandina(g.id) : '';
  const apri = apre && gioca ? ` data-apri="${g.id}"` : '';
  // persone e minuti: solo per l'occhio, la frase intera è nel nome del collegamento
  const dati = gioca ? datiHTML([giocatori(g), durata(g)], { classe: 'gioco-dati', nascosta: true }) : '';
  const n = String(g.giocatori || '').match(/\d+/g)?.map(Number) || [2];
  const numeri = ` data-min="${Math.min(...n)}" data-max="${Math.max(...n)}" data-fine="${g.durata?.[1] ?? ''}"${g.computer || g.solo ? ' data-solo' : ''}`;
  // il timbro (16 §2): su questo telefono l'hai già giocato (spunta) o vinto (coppa e quante volte)
  const mio = leggiCammino(ricordo), giocate = mio.giochi[g.id] || 0, vinte = mio.vinteGiochi?.[g.id] || 0;
  const timbro = giocate ? `<span class="timbro${vinte ? ' timbro-vinto' : ''}" aria-hidden="true">${vinte ? `${ICON.coppa}<b>${vinte}</b>` : ICON.spunta}</span>` : '';
  const mioTesto = giocate ? `. ${vinte ? `Hai vinto ${vinte} ${vinte === 1 ? 'volta' : 'volte'}` : 'Già giocato'}` : '';
  // l'etichetta messa dalla console (Nuovo, Consigliato, Di stagione)
  const etichetta = gioca && ETICHETTE[g.etichetta] ? `<span class="gioco-etichetta" data-etichetta="${g.etichetta}">${ETICHETTE[g.etichetta]}</span>` : '';
  // con chi: contro il computer si può anche da soli; Mercante, Mimi e Nomi, cose, città vogliono la compagnia
  const chi = g.solo ? 'Da soli' : g.computer ? 'Anche da soli' : 'Solo in gruppo';
  const nome = `aria-label="${g.name}${etichetta ? `, ${ETICHETTE[g.etichetta].toLowerCase()}` : ''}: ${giocatoriTesto(g)}, ${durataTesto(g, true)}${scena ? `, ${chi.toLowerCase()}` : ''}${mioTesto}"`;
  const testa = `<a class="gioco${scena ? ' con-locandina' : ''}" href="${gioca ? percorsoGioco(g.id) : `#/gioco/${g.id}`}" data-game="${g.id}" data-famiglia="${tintaDi(g)}"${numeri}${apri} data-nav ${nome}>`;
  if (scena) return `${testa}
    <span class="gioco-fascia" aria-hidden="true">${scena}</span>${timbro}${etichetta}
    <span class="gioco-corpo"><${h} class="gioco-nome">${g.name}</${h}><span class="gioco-frase">${esc(g.breve || '')}</span>
    <span class="gioco-piede">${dati}<span class="gioco-chi" aria-hidden="true">${ICON[g.solo ? 'account' : g.computer ? 'bot' : 'persone']}<span>${chi}</span></span></span></span>
    <span class="gioco-gioca" aria-hidden="true">${ICON.gioca}<span>Gioca</span></span>
  </a>`;
  return `${testa}
    <span class="gioco-fascia" aria-hidden="true">${mazzettoHTML(g)}</span>${timbro}
    <${h} class="gioco-nome">${g.name}</${h}>${etichetta}${dati}
  </a>`;
}
const scaffaleDi = (id) => SCAFFALI.find((s) => s.id === id);
const BREVE = { classici: 'Classici', tavolo: 'Da tavolo', natale: 'Giochi di Natale' };
/** Uno scaffale del catalogo: tutti i giochi pronti della categoria (nessuno sparisce: il modo si sceglie dopo). Il
 *  Natale, nelle feste, ha una stellina d'oro accanto al nome. */
function scaffale(id, feste){
  const list = giochiDi(id).filter((g) => g.stato === 'gioca');
  if (!list.length) return '';
  return `<section class="scaffale" data-scaffale="${id}" aria-labelledby="sc-${id}">
    <h2 class="scaffale-titolo" id="sc-${id}">${BREVE[id]}${feste && id === 'natale' ? `<span class="nastrino" role="img" aria-label="È tempo di feste">${ICON.feste}</span>` : ''}</h2>
    <div class="griglia griglia-locandine">${list.map((g) => tile(g, true)).join('')}</div></section>`;
}
/** In arrivo: per ogni gruppo un titolo e i giochi, ognuno con il nome e le sue persone e i minuti (come le schede). */
function presto(){
  const s = scaffaleDi('presto'), list = giochiDi('presto');
  if (!list.length) return '';                                       // nessun gioco in arrivo: niente scaffale
  const gruppi = [...new Set(list.map((g) => g.gruppo))];
  const gioco = (g) => `<li class="presto-gioco"><b>${esc(g.name)}</b>${datiHTML([giocatori(g), durata(g)])}</li>`;
  return `<section class="scaffale presto" data-scaffale="presto" aria-labelledby="sc-presto"><h2 id="sc-presto">${s.name}</h2><p class="nota">${s.nota}</p>
    ${gruppi.map((gr, i) => `<h3 class="presto-gruppo" id="presto-${i}">${gr}</h3><ul class="presto-giochi" aria-labelledby="presto-${i}">${list.filter((g) => g.gruppo === gr).map(gioco).join('')}</ul>`).join('')}</section>`;
}
/** «Fai un giro di prova» (prova.js): il pulsante nella scheda e nelle regole, per i giochi che hanno i passi (games/prove.js). */
export const provaInvito = (id) => provaInvitoHTML(id);

export const MOTTO = 'Il tuo tavolo da gioco.';
export const HAI_CODICE = 'Hai un codice?';
/** «Usa questo schermo come TV»: un computer, un tablet o il browser di una TV apre un tavolo e ne è la TV. */
export const pulsanteSchermo = () => `<button type="button" class="btn testo schermo-tavolo" data-act="schermo-tavolo">${ICON.tv}<span>Usa questo schermo come TV</span></button>`;
/** In alto un'icona sola, quella del profilo (Sergio, 19/12/2026): con gli account accesi porta ad «Accedi», e al
 *  «Profilo» da entrati, come in ogni piattaforma. Con gli account spenti, e sempre sulla TV (che non mostra mai le
 *  pagine per entrare), porta ai tuoi progressi. L'animale al posto dell'icona arriverà più avanti. */
/** Dove porta la voce del profilo, e come si chiama: [href, nome] (anche nel menu a sinistra del computer, lato.js). */
export function vocePropria(){
  const accesi = statoAccount() === 'accesi' && !schermoTV();
  const io = accesi ? contoIo() : null;   // chi è entrato si chiede adesso: la pagina è pronta al tocco
  return !accesi ? ['#/cammino', 'I tuoi progressi'] : io && typeof io === 'object' ? ['#/profilo', 'Profilo'] : ['#/accedi', 'Accedi'];
}
function tondoProfilo(){
  const [href, nome] = vocePropria();
  return `<a class="tondo tondo-barra tondo-profilo" href="${href}" aria-label="${nome}" data-nav><span class="tondo-ico">${ICON.account}</span></a>`;
}
/** Chi sei nella pagina del cammino: la pedina con il tuo animale (se l'hai scelto) e il nome di questo telefono. */
function chiSono(){
  const animale = ricordo.get('desco.animale'), colore = Number(ricordo.get('desco.colore')) || 1, nome = ricordo.get('desco.nome') || '';
  if (!(animale && animaleSVG(animale)) && !nome) return null;
  const dentro = animale && animaleSVG(animale) ? animaleSVG(animale) : esc(nome.trim().charAt(0).toUpperCase());
  return { nome, pedina: `<span class="cammino-pedina g${((colore - 1) % 8) + 1}" aria-hidden="true">${dentro}</span>` };
}
/** Quanti giochi per fila sull'Inizio. */
export const IN_FILA = 6;
/** I giochi di questo dispositivo, dal più giocato (i conti del cammino). Chi arriva per la prima volta non ne ha: niente
 *  fila finta di «più giocati», il conto di tutto il sito non esiste. */
export function iTuoiGiochi(conti = {}, n = IN_FILA){
  const list = SCAFFALI_PRONTI.flatMap(giochiDi).filter((g) => g.stato === 'gioca' && Number(conti[g.id]) > 0);
  return list.map((g, i) => ({ g, i, n: Number(conti[g.id]) })).sort((x, y) => y.n - x.n || x.i - y.i).slice(0, n).map((x) => x.g);
}
/** «Gioca a Tombola», «Gioca al Mercante in fiera». */
const CON_ARTICOLO = { oca: 'al Gioco dell’oca', quiz: 'al Quiz delle feste', 'mercante-in-rete': 'al Mercante in fiera', solitario: 'al Solitario', mimi: 'ai Mimi', cavadduzzu: 'al Cavadduzzu' };
export const giocaA = (g) => `Gioca ${CON_ARTICOLO[g.id] || `a ${g.name}`}`;
const fila = (id, titolo, list, href, link) => (list.length ? `<section class="striscia" data-fila="${id}" aria-labelledby="striscia-${id}"><div class="striscia-testa"><h2 class="striscia-titolo" id="striscia-${id}">${titolo}</h2>
    ${href ? `<a class="tutti-giochi" href="${href}" data-nav>${link}${ICON.avanti}</a>` : ''}</div>
    <div class="striscia-fila">${list.map((g) => tile(g, true, { h: 'h3' })).join('')}</div></section>` : '');
const pronti = (cat) => giochiDi(cat).filter((g) => g.stato === 'gioca');
/** Chi apre un tavolo con gli amici entra con l'account (G26): si dice prima, non al momento di giocare. */
export const notaAccount = () => (statoAccount() === 'accesi' && !schermoTV() && contoIo() === 'fuori');
const notaPassi = () => (notaAccount() ? '<p class="nota passi-nota">Per aprire un tavolo con gli amici serve un account. Chi entra con il QR o con il link gioca senza account.</p>' : '');
/** «Come si gioca» in tre passi con le schermate vere (racconto.js), poi le due strade per chi vuole di più: la TV di casa
 *  (sulla-tv.js) e la guida. */
const comeInizio = () => `<section class="come-inizio" aria-labelledby="come-t"><h2 class="vetrina-titolo" id="come-t">Come si gioca</h2>${passiVeri()}
    ${notaPassi()}
    ${invitoTvHTML()}
    <p class="come-guida"><a href="#/come" data-nav>${ICON.regole}<span>Leggi la guida</span></a></p></section>`;
const documenti = () => `<p><a href="${INFORMATIVA.completa}" target="_blank" rel="noopener">Privacy</a><a href="${INFORMATIVA.cookie}" target="_blank" rel="noopener">Cookie</a><a href="#/testi/termini" data-nav>Termini</a></p>`;
/** In fondo alle pagine d'inizio: dove si può andare, poi i documenti (Privacy e Cookie aprono Iubenda). */
const piede = () => `<footer class="piede-inizio"><nav aria-label="Altre pagine"><a href="#/gioca" data-nav>Tutti i giochi</a><a href="#/come" data-nav>Guida</a><a href="#/sulla-tv" data-nav>Gioca sulla TV</a><a href="#/leghe" data-nav>Leghe tra amici</a>${linguaHTML()}</nav>
    ${documenti()}<p class="motto">${MOTTO}</p></footer>`;
/** La testata dell'Inizio (Sergio, 22/12/2026: chi arriva deve capire subito che cos'è Desco): la famiglia davanti alla TV
 *  con i telefoni in mano (racconto.js), il titolo che lo dice, una frase, UNA azione principale (nelle feste «Gioca ora»,
 *  che scende ai giochi di Natale; fuori dalle feste, per chi torna, il gioco che gioca di più), poi «Collega la TV» (la guida per la
 *  TV di casa) e «Ho un codice» per chi è invitato (sul computer il codice è nel menu a sinistra). */
export const TITOLO_EROE = 'La TV diventa il tavolo da gioco';
export const FRASE_EROE = 'Il telefono è il tuo controller. Ognuno gioca dal proprio, in famiglia o con gli amici.';
function eroe(feste, mio, largo){
  // nelle feste il pulsante porta alla lista dei giochi di Natale (Sergio, 22/12); fuori, per chi torna, al suo gioco
  const primo = feste ? `<a class="bt gioca-home" href="#natale" data-salta="natale">${ICON.gioca}<span>Gioca ora</span></a>`
    : mio && !mio.nascosto ? `<a class="bt gioca-home" href="${percorsoGioco(mio.id)}" data-game="${mio.id}" data-apri="${mio.id}" data-nav>${ICON.gioca}<span>${giocaA(mio)}</span></a>`
      : `<a class="bt gioca-home" href="#/gioca" data-nav>${ICON.gioca}<span>Inizia a giocare</span></a>`;
  return `<section class="eroe eroe-racconto${feste ? ' eroe-feste' : ''}">
    <div class="eroe-scena">${scenaFamiglia({ feste })}</div>
    <div class="eroe-testo"><p class="eroe-genere">${feste ? 'Giochi di Natale, di carte e da tavolo' : 'Giochi di carte, da tavolo e di Natale'}</p><h1 class="eroe-titolo">${TITOLO_EROE}</h1><p class="eroe-frase">${FRASE_EROE}</p>
      <div class="eroe-azioni">${primo}<a class="btn secondario collega-home" href="#/sulla-tv" data-nav>${ICON.tv}<span>Collega la TV</span></a>${largo ? '' : `<a class="btn secondario ho-codice" href="#/entra" data-nav>${ICON.entra}<span>Ho un codice</span></a>`}</div></div>
  </section>`;
}
/** Quanti giochi di Natale prima di «Come si gioca», per chi arriva la prima volta: una fila piena a ogni larghezza. */
const PRIMI = 4;
function menuInizio(oggi, largo = false){
  const feste = stagioneFeste(oggi);
  const torna = ultimoTavolo(oggi.getTime());
  const tg = torna && gameInfo(torna.gioco);
  const chipTorna = torna ? `<a class="chip torna" href="#/t/${torna.codice}" data-nav aria-label="${tg ? `${tg.name} ` : ''}${CODE_VERO.test(torna.codice) ? `${torna.codice}: ` : ''}torna al tavolo">${ICON.entra}${tg ? `<span>${tg.name}</span>` : ''}${CODE_VERO.test(torna.codice) ? `<b>${torna.codice}</b>` : ''}</a>` : '';
  const miei = iTuoiGiochi(leggiCammino(ricordo).giochi);
  const natale = pronti('natale'), classici = pronti('classici');
  const locandine = (list, id, titolo, dopo = '') => (list.length ? `<section class="vetrina" id="${id}" aria-labelledby="${id}-t"><h2 class="vetrina-titolo" id="${id}-t">${titolo}</h2>
    <div class="griglia griglia-locandine${list.length === PRIMI ? ' primi' : ''}">${list.map((g) => tile(g, true, { h: 'h3' })).join('')}</div>${dopo}</section>` : '');
  const vetrina = locandine(natale, 'natale', 'I giochi di Natale');
  const filaClassici = fila('classici', 'Classici', classici.slice(0, IN_FILA), '#/gioca', 'Tutti i giochi');
  const filaTavolo = fila('tavolo', 'Da tavolo', pronti('tavolo').slice(0, IN_FILA), '#/gioca/tavolo', 'Tutti');
  // chi arriva la prima volta: i primi giochi, come si gioca, gli altri giochi, perché Desco. Chi ha già giocato trova
  // subito i suoi, e la spiegazione scende in fondo: la conosce già
  const filaMia = fila('tuoi', 'I tuoi giochi', miei, '', ''), come = comeInizio(), nuovo = !miei.length;
  const giochi = feste
    ? (nuovo ? [locandine(natale.slice(0, PRIMI), 'natale', 'I giochi di Natale', `<p class="altri-sotto"><a class="btn secondario" href="#altri-natale" data-salta="altri-natale"><span>Altri ${natale.length - PRIMI} giochi di Natale</span></a></p>`), come, locandine(natale.slice(PRIMI), 'altri-natale', 'Altri giochi di Natale'), percheHTML(), filaClassici, filaTavolo, modiHTML()] : [vetrina, filaMia, filaClassici, filaTavolo, come])
    : (nuovo ? [filaClassici, come, filaTavolo, percheHTML(), vetrina, modiHTML()] : [filaMia, filaClassici, filaTavolo, vetrina, come]);
  const leghe = `<a class="invito-leghe" href="#/leghe" data-nav><span class="invito-ico" aria-hidden="true">${ICON.coppa}</span><span><b>Leghe tra amici</b><span>I punti di ogni serata vanno in una classifica sola.</span></span>${ICON.avanti}</a>`;
  const barra = largo ? (chipTorna ? `<header class="barra barra-inizio">${chipTorna}</header>` : '')
    : `<header class="barra barra-inizio"><a class="marchio" href="#/" data-nav aria-label="Desco: pagina d’inizio"><span class="marchio-tondo">${LOGO}</span>${chipTorna ? '' : '<span class="marchio-nome" aria-hidden="true">Desco</span>'}</a>
    ${chipTorna}
    <span class="barra-tondi">${tondoBarra('#/sulla-tv', 'tv', 'Gioca sulla TV')}${tondoProfilo()}${tondoBarra('#/leghe', 'coppa', 'Leghe tra amici')}${tondoBarra('#/come', 'aiuto', 'Guida')}</span></header>`;
  return `<div class="pagina inizio${largo ? ' largo' : ''}${feste ? ' in-festa' : ''}">
  ${barra}
  <main class="contenuto inizio-corpo">
    ${invitoLinguaHTML()}
    ${eroe(feste, miei[0], largo)}
    ${annuncioHTML()}
    ${apertiHTML()}
    ${giochi.filter(Boolean).join('\n    ')}
    ${leghe}
    ${largo ? '' : pulsanteSchermo()}
    ${piede()}
  </main></div>`;
}
/** «Hai un codice?»: cinque caselle incassate (un campo solo sotto, le lettere le copia main.js) e il tasto rosso. */
export function moduloCodice(etichetta, id = 'codice-campo'){
  return `<form class="codice" data-form="codice" novalidate>
      <label class="codice-etichetta" for="${id}">${etichetta}</label>
      <div class="codice-riga"><div class="caselle"><input id="${id}" name="code" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" aria-label="Codice del tavolo, cinque lettere" required>${[0, 1, 2, 3, 4].map((i) => `<span class="casella${i ? '' : ' attiva'}" aria-hidden="true"></span>`).join('')}</div>
        <button class="bt rosso entra-codice" type="submit">${ICON.entra}<span>Entra</span></button></div>
      <p class="errore" role="alert" hidden></p>
    </form>`;
}

/** «Scegli il gioco» (#/gioca, e #/giochi di prima): tutti i giochi pronti, con i filtri; nelle feste il Natale è il
 *  primo scaffale. Il tocco su un gioco apre «Con gli amici» o «Contro il computer» (main.js). */
export const FILTRI = [['tutti', 'Tutti'], ['natale', 'Natale'], ['classici', 'Classici'], ['tavolo', 'Da tavolo'], ['due', 'In due'], ['tanti', 'In tanti'], ['soli', 'Da soli'], ['veloci', 'Veloci']];
export const TITOLO_FILTRO = { tutti: 'Scegli il gioco', natale: 'Giochi di Natale', classici: 'Classici', tavolo: 'Da tavolo', due: 'Da giocare in due', tanti: 'Da giocare in tanti', soli: 'Da giocare da soli', veloci: 'Giochi veloci' };
/** Il gioco passa il filtro? (lo stesso conto di `filtra` in main.js, qui per la prima schermata) */
export function passaFiltro(f, { cat, min, max, fine, solo }){
  return f === 'due' ? min <= 2 && max >= 2 : f === 'tanti' ? max >= 5 : f === 'veloci' ? (fine || 999) <= 25 : f === 'soli' ? solo : ['natale', 'classici', 'tavolo'].includes(f) ? cat === f : true;
}
function menuCatalogo(oggi, { largo = false, f = null } = {}){
  const feste = stagioneFeste(oggi);
  const scelto = FILTRI.find(([k]) => k === f);
  return `<div class="pagina catalogo${largo ? ' largo' : ''}"${scelto ? ` data-filtro="${scelto[0]}"` : ''}>${testa(TITOLO_FILTRO[f] || TITOLO_FILTRO.tutti, '#/', 'h1')}
  <main class="contenuto">
    <div class="filtri" role="group" aria-label="Filtra i giochi">${FILTRI.map(([k, t]) => `<button type="button" class="chip" data-act="filtro" data-f="${k}" aria-pressed="${k === (scelto ? scelto[0] : 'tutti')}">${t}</button>`).join('')}</div>
    ${apertiHTML()}
    ${scaffaliOra(oggi).map((c) => scaffale(c, feste)).join('\n    ')}
    <p class="nota filtro-vuoto" role="status" hidden>Non ci sono giochi con questi filtri.</p>
    ${presto()}
  </main></div>`;
}

/** Le pagine dei giochi a cui porta un annuncio a pagamento (Sergio, 01/01/2027: il Reel del Cucù). Le piattaforme guardano
 *  anche la pagina (docs/campagna/regole-annunci-piattaforme.md, L1 e L4): «Altri giochi» non mostra quelli che ricordano
 *  l'azzardo (gettoni, corse, aste) e in fondo ci sono privacy e contatti. */
export const PAGINE_ANNUNCI = Object.freeze({ cucu: Object.freeze(['scopa', 'dama', 'scacchi', 'quiz']) });
const piedeScheda = () => `<footer class="piede-inizio piede-scheda">${documenti()}
    <p class="piede-contatti"><span>Contatti:</span><a href="mailto:${INFORMATIVA.indirizzo}">${INFORMATIVA.indirizzo}</a></p></footer>`;

/** Pagina del gioco (08 S8), anche con il suo indirizzo (/tombola): la locandina o le sue carte, la frase, i dati,
 *  un'azione sola, «Gioca», che apre «Con gli amici» o «Contro il computer»; le schermate vere di una partita (la TV e il
 *  telefono); «Come si gioca» in pochi passi con «Tutte le regole» in alto a destra. In fondo altri giochi. */
function menuGioco(id){
  const g = gameInfo(id), ready = g.stato === 'gioca', scena = locandina(id);
  const azione = ready ? `<aside class="modi-pannello" aria-label="${giocaA(g)}"><button class="bt" type="button" data-act="scegli-modo" data-id="${g.id}">${ICON.gioca}<span>Gioca</span></button>
      <p class="errore" role="alert" hidden></p>${apertiHTML(id)}</aside>`
    : `<aside class="modi-pannello"><p class="modo-nota">${stato('in-arrivo')}</p></aside>`;
  const chi = g.solo ? null : { ico: g.computer ? 'bot' : 'persone', valore: g.computer ? 'Anche da soli' : 'Solo in gruppo' };
  const foto = ready && HA_FOTO.has(id) ? `<figure class="scheda-foto" data-gioco="${g.id}"><span class="foto-tv">${fotoTV(id, { subito: true, alt: `La TV durante una partita: ${g.name}.` })}</span><span class="foto-tel">${fotoTel(id, { alt: 'Il telefono di chi gioca, nella stessa partita.' })}</span>
      <figcaption>Una partita vera: il tavolo sulla TV e il telefono di chi gioca.</figcaption></figure>` : '';
  const vicini = giochiDi(g.categoria).filter((x) => x.stato === 'gioca' && x.id !== id);
  const da = Math.max(0, vicini.findIndex((x) => x.ordine > g.ordine));
  const altri = PAGINE_ANNUNCI[id]?.map(gameInfo) || [...vicini.slice(da), ...vicini.slice(0, da)].slice(0, 4);
  return `<div class="pagina scheda-gioco" data-famiglia="${tintaDi(g)}" data-gioco="${g.id}">${testa('', '#/gioca', 'p')}
  <main class="contenuto scheda-griglia${foto ? ' con-foto' : ''}">
    ${invitoLinguaHTML()}
    <div class="scheda-capire">
      <div class="scheda-fascia${scena ? ' con-locandina' : ''}" aria-hidden="true">${scena || mazzettoHTML(g)}</div>
      <h1>${g.name}</h1>
      <p class="scheda-frase">${esc(g.tagline)}</p>
      ${datiHTML([giocatori(g), ready && durata(g), ready && { ico: 'carte', valore: MAZZI[g.mazzo] }, ready && chi], { classe: 'dati dati-etichette', tag: 'ul' })}
    </div>
    ${azione}
    ${foto}
    ${ready ? sezioneHTML('come-si-gioca', 'Come si gioca', `${comeSiGiocaHTML(id)}${provaInvito(id)}`, { classe: 'scheda-dettagli',
      azione: `<a class="btn testo sezione-azione" href="#/gioco/${g.id}/regole" data-nav aria-label="Tutte le regole di ${g.name}">Tutte le regole</a>` }) : ''}
    ${altri.length ? `<section class="scheda-altri" aria-labelledby="altri-t"><h2 class="vetrina-titolo" id="altri-t">Altri giochi</h2><div class="griglia griglia-altri">${altri.map((x) => tile(x, false, { h: 'h3' })).join('')}</div></section>` : ''}
    ${PAGINE_ANNUNCI[id] ? piedeScheda() : ''}
  </main></div>`;
}

function menuRegole(id){
  const g = gameInfo(id);
  return `<div class="pagina pagina-regole" data-famiglia="${tintaDi(g)}">${testa(`Regole · ${g.name}`, `#/gioco/${id}`)}
    <main class="contenuto">${regoleHTML(id, { pre: 'pr' })}
    ${g.stato === 'gioca' ? `<p class="regole-piede"><a class="bt" href="#/gioco/${id}" data-nav>${ICON.gioca}<span>${giocaA(g)}</span></a></p>` : ''}</main></div>`;
}

// ---------- contro il computer ----------
/** I livelli del computer: si sceglie toccando il computer seduto al tavolo (menu-tavolo.js, livelloHTML). La nota non
 *  ripete il nome del livello. */
export const LIVELLI = [
  { id: 'facile', name: 'Facile', nota: 'Sbaglia spesso.' },
  { id: 'normale', name: 'Normale', nota: 'Gioca bene.' },
  { id: 'bravo', name: 'Esperto', nota: 'Ricorda le carte già uscite.' },
];
/** Il livello dell'ultima volta contro il computer in questo gioco (desco.computer.<id>), «normale» la prima volta. */
export function livelloComputer(id){
  const saved = ricordo.json(`desco.computer.${id}`, {}) || {};
  return LIVELLI.some((l) => l.id === saved.livello) ? saved.livello : 'normale';
}
export const ricordaLivello = (id, livello) => ricordo.set(`desco.computer.${id}`, JSON.stringify({ livello }));

function menuEntra(){
  return `<div class="pagina entra">${testa('Entra al tavolo')}<main class="contenuto stretto entra-corpo">
    ${moduloCodice('Il codice del tavolo')}</main></div>`;
}
function menuMazzo(){
  // ordine delle schermate (09/12): una sezione, «Che carte vedi», con dove vale in alto a destra; la regola dei
  // giochi francesi come nota in fondo
  return `<div class="pagina mazzo">${testa('Il tuo mazzo')}<main class="contenuto">
    ${sezioneHTML('mazzo-carte', 'Che carte vedi', `<div class="scelta-mazzo">${deckPickerHTML()}</div>
    `, { nota: puntoInfo('Questa scelta vale solo su questo telefono. Burraco, Scala 40 e Ramino si giocano sempre con il mazzo francese.', { di: 'Che carte vedi' }) })}</main></div>`;
}
/** «Come funziona»: la guida completa (guida.js), poi le altre domande e i collegamenti di servizio. */
function menuCome(){
  const dom = [
    ['Chi è il capotavola?', 'Chi apre il tavolo sceglie il gioco e le regole, dà il via e decide se giocare ancora. Se lascia il tavolo, il ruolo passa a chi è seduto da più tempo.'],
    ['Ho un iPhone: posso usare la TV?', 'Sì. Con AirPlay puoi mostrare sulla TV lo schermo dell’iPhone. Gli altri giocano dai loro telefoni.'],
    // vere nel codice (test/hub/muri.test.mjs): dopo 3 minuti senza mossa gioca il computer, una mossa sola
    // (table.js, TABLE_LIMITS.attesaMs) e il capotavola toglie solo i computer (via-bot)
    ['C’è un limite di tempo per ogni turno?', 'No, prenditi il tempo che ti serve. Nei giochi con il computer, però, dopo 3 minuti senza una mossa il computer gioca una volta al posto tuo, così gli altri non restano fermi.'],
    ['Si gioca con denaro vero?', 'No. Anche nei giochi con puntate si usano solo gettoni senza valore: non puoi comprarli né vincerli.'],
  ];
  const link = (href, ico, testo) => `<a class="voce-link" href="${href}" data-nav>${ICON[ico]}<span>${testo}</span></a>`;
  return `<div class="pagina come">${testa('Guida')}<main class="contenuto guida-corpo">
    ${guidaHTML({ nota: notaPassi() })}
    ${sezioneHTML('come-domande', 'Altre domande', `<div class="domande">${dom.map(([q, a], i) => apribile(`dom-${i}`, q, `<p>${a}</p>`)).join('')}</div>`)}
    ${sezioneHTML('come-altro', 'Altro', `<div class="voci-link">${link('#/sulla-tv', 'tv', 'Gioca sulla TV')}${link('#/cammino', 'medaglia', 'I tuoi progressi')}${link('#/mazzo', 'carte', 'Il tuo mazzo')}${link('#/gioca', 'regole', 'Tutti i giochi')}${statoAccount() === 'accesi' && !schermoTV() ? (typeof contoIo() === 'object' && contoIo() ? link('#/profilo', 'account', 'Profilo') : link('#/accedi', 'account', 'Accedi')) : ''}${link('#/testi/privacy', 'occhio', 'I tuoi dati in breve')}${voceEsterna(INFORMATIVA.completa, 'regole', 'Informativa completa')}${voceEsterna(INFORMATIVA.cookie, 'regole', 'Informativa sui cookie')}${link('#/testi/termini', 'spunta', 'Termini')}${globalThis.DescoApp?.cercaAggiornamenti ? `<button class="voce-link" type="button" data-act="aggiornamenti">${ICON.cambia}<span>Cerca aggiornamenti</span></button>` : ''}<button class="voce-link" type="button" data-act="rivedi-aiuti">${ICON.aiuto}<span>Rivedi i suggerimenti</span></button>${voceSchermoInteroHTML('voce-link')}</div>
      <p class="nota con-spunta" data-k="aiuti-ok" hidden>${ICON.spunta}<span>Fatto. Nella prossima partita rivedrai come si trascinano le carte e come si aprono i punteggi degli altri.</span></p>`)}
    <div class="azione-schermo"><a class="bt" href="#/gioca" data-nav>${ICON.gioca}<span>Inizia a giocare</span></a></div>
  </main></div>`;
}

/** Rotta del menu ({ view, cat, id }) → { key, html } da disegnare. oggi: la data (le prove la fissano). */
export function menuScreen(r, { oggi = new Date(), largo = false } = {}){
  const v = r.view;
  const html = v === 'gioca' ? menuCatalogo(oggi, { largo, f: r.f }) : v === 'inizio' ? menuInizio(oggi, largo) : v === 'gioco' ? menuGioco(r.id) : v === 'regole' ? menuRegole(r.id)
    : v === 'entra' ? menuEntra() : v === 'mazzo' ? menuMazzo()
      : v === 'come' ? menuCome() : v === 'sulla-tv' ? sullaTvHTML(testa('Gioca sulla TV')) : v === 'cammino' ? camminoHTML(leggiCammino(ricordo), riquadroCamminoHTML(), chiSono()) : menuInizio(oggi, largo);
  return { key: v === 'entra' ? 'fermo:entra' : `menu:${v}:${r.cat || r.id || r.f || ''}${largo ? ':largo' : ''}`, html };
}

export { CATALOG };
