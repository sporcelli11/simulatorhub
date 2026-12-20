// Menu · le schermate fuori dal tavolo, sul panno (pelle «Sul tavolo», 09). Percorso della Home ripensata del 07/12:
// prima si capisce, poi il gioco, poi contro chi (studio «Dove e contro chi» del 07/12). L'inizio (il benvenuto con
// «Gioca», «Hai un codice?» con le caselle, «Torna al tavolo»), «Che gioco?» (#/gioca; il foglio «Con gli amici» o
// «Contro il computer»), tutti i giochi e le categorie (per leggere), la scheda del gioco, le regole,
// «Entra con un codice», «Il tuo mazzo», «Come funziona». Solo HTML: gli eventi sono in main.js. I CLASSICI VENGONO SEMPRE PRIMA DEL NATALE, in ogni data (richiesta dell'utente, 04/12/2026): la
// stagione delle feste cambia solo le decorazioni (stellina sul logo e accanto a «Natale»).
// Testi (09 §2): un'azione = icona + una o due parole, i numeri con l'icona, niente paragrafi sugli schermi.
import { CATALOG, SCAFFALI, SCAFFALI_PRONTI, FAMIGLIE, MAZZI, ETICHETTE, gameInfo, giochiDi, tintaDi, durataTesto } from '../../../games/catalog.js';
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

/** Stagione delle feste: dal 1° dicembre all'Epifania. Cambia solo le decorazioni, mai l'ordine. */
/** Un codice di tavolo vero (senza I e O): il tavolo di casa, contro il computer senza rete, non ha un codice da mostrare. */
const CODE_VERO = /^[A-HJ-NP-Z]{5}$/;
export const stagioneFeste = (d = new Date()) => { const m = d.getMonth() + 1; return m === 12 || (m === 1 && d.getDate() <= 6); };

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
  { id: 'amici', icon: 'persone', nome: 'Con gli amici', nota: 'Qui o lontani' },
  { id: 'computer', icon: 'bot', nome: 'Contro il computer', nota: '' },
];
export const modoDi = (id) => MODI.find((m) => m.id === id) || null;
/** Contro chi l'ultima volta per questo gioco, se c'è. */
export const modoDelGioco = (id) => { const v = ricordo.get(`desco.modo.gioco.${id}`); return v === 'computer' ? 'computer' : v ? 'amici' : null; };
export const ricordaModo = (id, modo) => ricordo.set(`desco.modo.gioco.${id}`, modo);

/** Scheda-mazzo del catalogo (09 §4): fascia della famiglia con due carte vere, il nome, persone e minuti in icone.
 *  Niente descrizione (sta nella pagina del gioco). La scheda è un collegamento alla pagina del gioco; nel catalogo
 *  «Che gioco?» main.js apre invece il foglio «Come giocate a …?» (data-apri). */
const LIVELLO_GIOCO = { facile: 'Facile', media: 'Medio' };
function tile(g, apre = false){
  const apri = apre && g.stato === 'gioca' ? ` data-apri="${g.id}"` : '';
  // persone e minuti: solo per l'occhio, la frase intera è nel nome del collegamento
  const dati = g.stato === 'gioca' ? datiHTML([giocatori(g), durata(g)], { classe: 'gioco-dati', nascosta: true }) : '';
  const n = String(g.giocatori || '').match(/\d+/g)?.map(Number) || [2];
  const numeri = ` data-min="${Math.min(...n)}" data-max="${Math.max(...n)}" data-fine="${g.durata?.[1] ?? ''}"`;
  const livello = g.stato === 'gioca' && LIVELLO_GIOCO[g.difficolta] ? `<span class="gioco-livello" data-livello="${g.difficolta}" aria-hidden="true">${LIVELLO_GIOCO[g.difficolta]}</span>` : '';
  // il timbro (16 §2): su questo telefono l'hai già giocato (spunta) o vinto (coppa e quante volte)
  const mio = leggiCammino(ricordo), giocate = mio.giochi[g.id] || 0, vinte = mio.vinteGiochi?.[g.id] || 0;
  const timbro = giocate ? `<span class="timbro${vinte ? ' timbro-vinto' : ''}" aria-hidden="true">${vinte ? `${ICON.coppa}<b>${vinte}</b>` : ICON.spunta}</span>` : '';
  const mioTesto = giocate ? `. ${vinte ? `Vinto ${vinte} ${vinte === 1 ? 'volta' : 'volte'}` : 'Già giocato'}` : '';
  // l'etichetta messa dalla console (Nuovo, Consigliato, Di stagione): solo nel catalogo
  const etichetta = g.stato === 'gioca' && ETICHETTE[g.etichetta] ? `<span class="gioco-etichetta" data-etichetta="${g.etichetta}">${ETICHETTE[g.etichetta]}</span>` : '';
  return `<a class="gioco" href="#/gioco/${g.id}" data-game="${g.id}" data-famiglia="${tintaDi(g)}"${numeri}${apri} data-nav aria-label="${g.name}${etichetta ? `, ${ETICHETTE[g.etichetta].toLowerCase()}` : ''}: ${giocatoriTesto(g)}, ${durataTesto(g, true)}${mioTesto}">
    <span class="gioco-fascia" aria-hidden="true">${mazzettoHTML(g)}</span>${timbro}
    <span class="gioco-nome">${g.name}</span>${etichetta}${dati}${livello}
  </a>`;
}
const scaffaleDi = (id) => SCAFFALI.find((s) => s.id === id);
const BREVE = { classici: 'Classici', tavolo: 'Da tavolo', natale: 'Natale' };
/** Uno scaffale del catalogo: tutti i giochi pronti della categoria (nessuno sparisce: il modo si sceglie dopo). Nelle
 *  feste una stellina d'oro accanto a «Natale» (solo decorazione: l'ordine non cambia). */
function scaffale(id, feste){
  const list = giochiDi(id).filter((g) => g.stato === 'gioca');
  if (!list.length) return '';
  return `<section class="scaffale" data-scaffale="${id}" aria-labelledby="sc-${id}">
    <h2 class="scaffale-titolo" id="sc-${id}">${BREVE[id]}${feste && id === 'natale' ? `<span class="nastrino" role="img" aria-label="È tempo di feste">${ICON.feste}</span>` : ''}</h2>
    <div class="griglia">${list.map((g) => tile(g, true)).join('')}</div></section>`;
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
/** Inizio: il benvenuto (Home ripensata del 07/12, versione finale A). «Torna al tavolo» se c'è (chip nella barra), il
 *  trofeo delle Leghe e «Come funziona»; il disegno (la TV in mezzo, i telefoni ai lati), una frase che dice che cosa
 *  c'è (studio «Dove e contro chi»: niente slogan, niente icone dei modi), «Gioca» verso «Che gioco?», «Hai un codice?» per chi è invitato a voce. In fondo, discreto e solo
 *  da 600 px in su, «Usa come tavolo» (un tablet, un computer o il browser di una TV apre un tavolo e ne è la TV). */
/** Il disegno che spiega Desco senza parole (brief del 09/12 e commenti dell'utente sulla pagina privata): tre schermi
 *  diversi e vicini con schermate vere di Desco, la stessa partita di Briscola. La TV dietro e il portatile mostrano il
 *  tavolo, il telefono la mano. Le immagini (apps/public/scena-*.webp) vengono dalle schermate di `npm run e2e:hub`
 *  (hub-07-tavolo-tv, hub-06-mano-telefono): quando il tavolo cambia aspetto si rifanno da lì. */
const SCENA = `<div class="scena-benvenuto" aria-hidden="true"><span class="sb-tv"><img src="/scena-tv.webp" alt="" width="560" height="315" decoding="async"></span><span class="sb-pc"><img src="/scena-tv.webp" alt="" width="560" height="315" decoding="async"></span><span class="sb-tel"><img src="/scena-tel.webp" alt="" width="240" height="488" decoding="async"></span></div>`;
// Home del 09/12 (brief «Desco, Product & UX/UI Evolution», G18): il nome grande e un motto, sulla linea chiesta
// dall'utente il 09/12 («il tuo tavolo da gioco», «il tuo mazzo di carte»: il mazzo che porti con te, il tavolo sulla
// TV). Niente frasi che spiegano o promettono: spiega il disegno. «Il tuo tavolo da gioco.»: l'utente il 09/12 ha prima scelto C («Il mazzo in tasca…»), poi, vista la schermata, è tornato a questa.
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
/** Quanti giochi mostra la Home. */
export const IN_HOME = 5;
/** «I più giocati» in Home (commento dell'utente del 09/12): prima i giochi più giocati su questo dispositivo (i conti
 *  del cammino), poi l'ordine del catalogo (Classici, poi Natale). Il conto di tutto il sito non c'è ancora: quando il
 *  tavolo conterà le partite per gioco, l'ordine verrà da lì. Un tocco apre «Con gli amici» o «Contro il computer»;
 *  accanto al titolo, a destra, il link piccolo «Tutti i giochi ›» verso «Scegli il gioco» (commento del 10/12). */
export function piuGiocati(conti = {}, n = IN_HOME){
  const list = SCAFFALI_PRONTI.flatMap(giochiDi).filter((g) => g.stato === 'gioca');
  return list.map((g, i) => ({ g, i, n: Number(conti[g.id]) || 0 })).sort((x, y) => y.n - x.n || x.i - y.i).slice(0, n).map((x) => x.g);
}
function striscia(n = IN_HOME){
  return `<section class="striscia" aria-labelledby="striscia-t"><div class="striscia-testa"><h2 class="striscia-titolo" id="striscia-t">I più giocati</h2>
    <a class="tutti-giochi" href="#/gioca" data-nav>Tutti i giochi${ICON.avanti}</a></div>
    <div class="striscia-fila">${piuGiocati(leggiCammino(ricordo).giochi, n).map((g) => tile(g, true)).join('')}</div></section>`;
}
/** Sul computer (lato.js): sotto «I più giocati» uno scaffale in più, Natale nelle feste e Da tavolo nel resto dell'anno,
 *  con il link al catalogo già filtrato. */
function strisciaLarga(oggi){
  const id = stagioneFeste(oggi) ? 'natale' : 'tavolo';
  const list = giochiDi(id).filter((g) => g.stato === 'gioca').slice(0, IN_LARGO);
  if (!list.length) return '';
  return `<section class="striscia" aria-labelledby="striscia-${id}"><div class="striscia-testa"><h2 class="striscia-titolo" id="striscia-${id}">${BREVE[id]}</h2>
    <a class="tutti-giochi" href="${id === 'natale' ? '#/gioca/natale' : '#/giochi/tavolo'}" data-nav>Tutti${ICON.avanti}</a></div>
    <div class="striscia-fila">${list.map((g) => tile(g, true)).join('')}</div></section>`;
}
/** Quanti giochi per scaffale sull'Inizio del computer (una riga di sei). */
export const IN_LARGO = 6;
function menuInizio(oggi, largo = false){
  const torna = ultimoTavolo(oggi.getTime());
  const tg = torna && gameInfo(torna.gioco);
  const chipTorna = torna ? `<a class="chip torna" href="#/t/${torna.codice}" data-nav aria-label="${tg ? `${tg.name} ` : ''}${CODE_VERO.test(torna.codice) ? `${torna.codice}: ` : ''}torna al tavolo">${ICON.entra}${tg ? `<span>${tg.name}</span>` : ''}${CODE_VERO.test(torna.codice) ? `<b>${torna.codice}</b>` : ''}</a>` : '';
  const motto = `<p class="motto">${MOTTO.split(/(?<=\.) /).map((f) => `<span>${f}</span>`).join(' ')}</p>`;
  const gioca = `<a class="bt gioca-home" href="#/gioca" data-nav>${ICON.gioca}<span>Gioca</span></a>`;
  // sul computer (lato.js): marchio, tondi, codice e «Usa questo schermo come TV» stanno nel menu a sinistra; qui la
  // banda con il motto, «Gioca» e il disegno, poi due scaffali di sei
  if (largo) return `<div class="pagina inizio largo">
  ${chipTorna ? `<header class="barra barra-inizio">${chipTorna}</header>` : ''}
  <main class="contenuto inizio-corpo benvenuto">
    <section class="banda-inizio"><div class="banda-testo"><h1 class="titolo-schermo nome-benvenuto">Desco</h1>${motto}${gioca}</div>${SCENA}</section>
    ${annuncioHTML()}
    ${striscia(IN_LARGO)}
    ${strisciaLarga(oggi)}
    <p class="piede-inizio"><a href="${INFORMATIVA.completa}" target="_blank" rel="noopener">Privacy</a><a href="${INFORMATIVA.cookie}" target="_blank" rel="noopener">Cookie</a><a href="#/testi/termini" data-nav>Termini</a></p>
  </main></div>`;
  return `<div class="pagina inizio">
  <header class="barra barra-inizio"><a class="marchio" href="#/" data-nav aria-label="Desco: pagina d’inizio"><span class="marchio-tondo">${LOGO}</span></a>
    ${chipTorna}
    <span class="barra-tondi">${tondoProfilo()}${tondoBarra('#/leghe', 'coppa', 'Leghe tra amici')}${tondoBarra('#/come', 'aiuto', 'Come funziona')}</span></header>
  <main class="contenuto inizio-corpo benvenuto">
    ${SCENA}
    <h1 class="titolo-schermo nome-benvenuto">Desco</h1>
    ${motto}
    ${gioca}
    ${moduloCodice(HAI_CODICE)}
    ${pulsanteSchermo()}
    ${annuncioHTML()}
    ${striscia()}
    <p class="piede-inizio"><a href="${INFORMATIVA.completa}" target="_blank" rel="noopener">Privacy</a><a href="${INFORMATIVA.cookie}" target="_blank" rel="noopener">Cookie</a><a href="#/testi/termini" data-nav>Termini</a></p>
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

/** «Scegli il gioco» (era «Che gioco?» fino all'08/12) (dopo «Gioca»): Classici e Natale, tutti i giochi pronti, con i filtri. Il tocco su un gioco apre il
 *  foglio «Come giocate a …?» (main.js). Gli indirizzi vecchi #/modo/<modo> portano qui. */
const FILTRI = [['tutti', 'Tutti'], ['natale', 'Natale'], ['due', 'In due'], ['tanti', 'In tanti'], ['veloci', 'Veloci']];
function menuCatalogo(oggi, { largo = false, f = null } = {}){
  const feste = stagioneFeste(oggi);
  const scelto = FILTRI.find(([k]) => k === f);
  // sul computer i filtri sono voci del menu a sinistra (#/gioca/natale …): il titolo dice quello scelto
  return `<div class="pagina catalogo${largo ? ' largo' : ''}"${scelto ? ` data-filtro="${scelto[0]}"` : ''}>${testa(largo && scelto ? scelto[1] : 'Scegli il gioco', '#/', 'h1')}
  <main class="contenuto">
    ${largo ? '' : `<div class="filtri" role="group" aria-label="Filtra i giochi">${FILTRI.map(([k, t]) => `<button type="button" class="chip" data-act="filtro" data-f="${k}" aria-pressed="${k === (scelto ? scelto[0] : 'tutti')}">${t}</button>`).join('')}</div>`}
    ${SCAFFALI_PRONTI.map((c) => scaffale(c, feste)).join('\n    ')}
    <p class="nota filtro-vuoto" role="status" hidden>Non ci sono giochi con questi filtri.</p>
    <p class="altri-giochi"><a class="link" href="#/giochi" data-nav>Tutti i giochi</a></p>
  </main></div>`;
}

/** Pagina di categoria (#/giochi/classici, #/giochi/natale) con le famiglie; #/giochi: tutti gli scaffali. */
function menuCategoria(id){
  const famiglie = (cat) => {
    const list = giochiDi(cat);
    return [...new Set(list.map((g) => g.famiglia))].map((f) => `<section class="famiglia" aria-labelledby="fam-${f}"><h2 id="fam-${f}"><span>${FAMIGLIE[f].name}</span>${puntoInfo(FAMIGLIE[f].nota, { di: FAMIGLIE[f].name })}</h2>
      <div class="griglia">${list.filter((g) => g.famiglia === f).map((g) => tile(g)).join('')}</div></section>`).join('');
  };
  const parte = (cat, titolo) => { const s = scaffaleDi(cat); return `${titolo ? `<h2 class="titolo-scaffale">${s.name}</h2>` : ''}${famiglie(cat)}
    ${s.piede ? `<p class="nota">${s.piede}</p>` : ''}`; };
  if (!id) return `<div class="pagina categoria">${testa('Tutti i giochi')}<main class="contenuto">${SCAFFALI_PRONTI.map((c) => parte(c, true)).join('')}${presto()}</main></div>`;
  return `<div class="pagina categoria" data-categoria="${id}">${testa(scaffaleDi(id).name)}<main class="contenuto">${parte(id, false)}</main></div>`;
}

/** Scheda del gioco (08 S8): testata, frase, dati, un'azione sola, «Gioca», che apre il foglio «Con gli amici» o
 *  «Contro il computer»; sotto la sezione «Come si gioca» (3 passi) con «Tutte le regole» in alto a destra (ordine
 *  delle schermate, 09/12: una sola azione principale, le altre sono parole). */
function menuGioco(id){
  const g = gameInfo(id), ready = g.stato === 'gioca';
  const azione = ready ? `<aside class="modi-pannello" aria-label="Gioca a ${g.name}"><button class="bt" type="button" data-act="scegli-modo" data-id="${g.id}">${ICON.gioca}<span>Gioca</span></button>
      <p class="errore" role="alert" hidden></p></aside>`
    : `<aside class="modi-pannello"><p class="modo-nota">${stato('in-arrivo')}</p></aside>`;
  // la pagina del gioco: qui sta la descrizione (09 §4); i numeri con l'icona, una sola azione
  return `<div class="pagina scheda-gioco" data-famiglia="${tintaDi(g)}">${testa('', '#/gioca', 'p')}
  <main class="contenuto scheda-griglia">
    <div class="scheda-capire">
      <div class="scheda-fascia" aria-hidden="true">${mazzettoHTML(g)}</div>
      <h1>${g.name}</h1>
      <p class="scheda-frase">${esc(g.tagline)}</p>
      ${datiHTML([giocatori(g), ready && durata(g), ready && { ico: 'carte', valore: MAZZI[g.mazzo] }], { classe: 'dati dati-etichette', tag: 'ul' })}
    </div>
    ${azione}
    ${ready ? sezioneHTML('come-si-gioca', 'Come si gioca', `${comeSiGiocaHTML(id)}${provaInvito(id)}`, { classe: 'scheda-dettagli',
      azione: `<a class="btn testo sezione-azione" href="#/gioco/${g.id}/regole" data-nav aria-label="Tutte le regole di ${g.name}">Tutte le regole</a>` }) : ''}
  </main></div>`;
}

function menuRegole(id){
  const g = gameInfo(id);
  return `<div class="pagina pagina-regole" data-famiglia="${tintaDi(g)}">${testa(`Regole · ${g.name}`, `#/gioco/${id}`)}
    <main class="contenuto">${regoleHTML(id, { pre: 'pr' })}
    ${g.stato === 'gioca' ? `<p class="regole-piede"><a class="bt" href="#/gioco/${id}" data-nav>${ICON.gioca}<span>Gioca a ${g.name}</span></a></p>` : ''}</main></div>`;
}

// ---------- contro il computer ----------
/** I livelli del computer: si sceglie toccando il computer seduto al tavolo (menu-tavolo.js, livelloHTML). La nota non
 *  ripete il nome del livello. */
export const LIVELLI = [
  { id: 'facile', name: 'Facile', nota: 'Sbaglia spesso.' },
  { id: 'normale', name: 'Normale', nota: 'Gioca bene.' },
  { id: 'bravo', name: 'Bravo', nota: 'Tiene a mente le carte già uscite.' },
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
// Come funziona (scelta D9, passi della Home ripensata del 07/12): tre passi con icone, poi le domande vere (revisione UX del 06/12)
const PASSI = [
  ['carte', 'Scegli il gioco', 'Dopo «Gioca» ci sono tutti i giochi, ognuno con le sue regole.'],
  ['persone', 'Con gli amici o contro il computer', 'Ognuno ha le sue carte sul telefono. Il tavolo si vede anche sulla TV.'],
  ['condividi', 'Invita', 'Chi è qui entra con il codice o il QR, chi è lontano con il link.'],
];
function menuCome(){
  const dom = [
    ['Chi è il capotavola?', 'Chi apre il tavolo sceglie il gioco e le regole, dà il via e decide se giocare ancora. Se se ne va, il ruolo passa a chi è al tavolo da più tempo.'],
    ['Ho un iPhone: posso usare la TV?', 'Sì. Con AirPlay mandi sulla TV lo schermo dell’iPhone. Gli altri giocano dai loro telefoni.'],
    ['La TV non compare nell’elenco', 'Collega la TV e il telefono alla stessa rete Wi‑Fi. Il collegamento va meglio con Chrome su Android.'],
    ['Qualcuno si è scollegato durante la partita', 'Il posto resta suo e può rientrare con il codice.'],
    // vere nel codice (test/hub/muri.test.mjs): dopo 3 minuti senza mossa gioca il computer, una mossa sola
    // (table.js, TABLE_LIMITS.attesaMs) e il capotavola toglie solo i computer (via-bot)
    ['C’è un limite di tempo per ogni turno?', 'No, prenditi il tempo che ti serve. Nei giochi con il computer, però, dopo 3 minuti senza una mossa il computer gioca una volta al posto tuo, così gli altri non restano fermi.'],
    ['Si gioca con il denaro?', 'No. Anche nei giochi con puntate si usano solo gettoni senza valore: non puoi comprarli né vincerli.'],
  ];
  // ordine delle schermate (09/12, redesign/15): tre sezioni con il titolo, «Gioca» da solo in fondo
  const link = (href, ico, testo) => `<a class="voce-link" href="${href}" data-nav>${ICON[ico]}<span>${testo}</span></a>`;
  return `<div class="pagina come">${testa('Come funziona')}<main class="contenuto stretto">
    ${sezioneHTML('come-passi', 'In tre passi', `<ol class="passi">${PASSI.map(([ico, titolo, testo]) => `<li class="passo"><span class="passo-tondo" aria-hidden="true">${ICON[ico]}</span><span class="passo-testo"><b>${titolo}</b>${testo ? `<span>${testo}</span>` : ''}</span></li>`).join('')}</ol>`)}
    ${sezioneHTML('come-domande', 'Domande', `<div class="domande">${dom.map(([q, a], i) => apribile(`dom-${i}`, q, `<p>${a}</p>`)).join('')}</div>`)}
    ${sezioneHTML('come-altro', 'Altro', `<div class="voci-link">${link('#/cammino', 'medaglia', 'I tuoi progressi')}${link('#/mazzo', 'carte', 'Il tuo mazzo')}${link('#/giochi', 'regole', 'Tutti i giochi e le regole')}${statoAccount() === 'accesi' && !schermoTV() ? (typeof contoIo() === 'object' && contoIo() ? link('#/profilo', 'account', 'Profilo') : link('#/accedi', 'account', 'Accedi')) : ''}${link('#/testi/privacy', 'occhio', 'I tuoi dati in breve')}${voceEsterna(INFORMATIVA.completa, 'regole', 'Informativa completa')}${voceEsterna(INFORMATIVA.cookie, 'regole', 'Informativa sui cookie')}${link('#/testi/termini', 'spunta', 'Termini')}${globalThis.DescoApp?.cercaAggiornamenti ? `<button class="voce-link" type="button" data-act="aggiornamenti">${ICON.cambia}<span>Cerca aggiornamenti</span></button>` : ''}<button class="voce-link" type="button" data-act="rivedi-aiuti">${ICON.aiuto}<span>Rivedi i suggerimenti</span></button>${voceSchermoInteroHTML('voce-link')}</div>
      <p class="nota con-spunta" data-k="aiuti-ok" hidden>${ICON.spunta}<span>Fatto. Alla prossima partita rivedi come si trascinano le carte e come si aprono i conti degli altri.</span></p>`)}
    <div class="azione-schermo"><a class="bt" href="#/" data-nav>${ICON.gioca}<span>Gioca</span></a></div>
  </main></div>`;
}

/** Rotta del menu ({ view, cat, id }) → { key, html } da disegnare. oggi: la data (le prove la fissano). */
export function menuScreen(r, { oggi = new Date(), largo = false } = {}){
  const v = r.view;
  const html = v === 'gioca' ? menuCatalogo(oggi, { largo, f: r.f }) : v === 'inizio' ? menuInizio(oggi, largo) : v === 'giochi' ? menuCategoria(r.cat) : v === 'gioco' ? menuGioco(r.id) : v === 'regole' ? menuRegole(r.id)
    : v === 'entra' ? menuEntra() : v === 'mazzo' ? menuMazzo()
      : v === 'come' ? menuCome() : v === 'cammino' ? camminoHTML(leggiCammino(ricordo), riquadroCamminoHTML(), chiSono()) : menuInizio(oggi);
  return { key: v === 'entra' ? 'fermo:entra' : `menu:${v}:${r.cat || r.id || r.f || ''}${largo ? ':largo' : ''}`, html };
}

/** Tutti i giochi che si giocano, per il foglio «Cambia gioco»: prima i Classici, poi Natale. */
export const elencoGiochi = () => SCAFFALI_PRONTI.map((c) => ({ s: scaffaleDi(c), list: giochiDi(c).filter((g) => g.stato === 'gioca') }));
export { CATALOG };
