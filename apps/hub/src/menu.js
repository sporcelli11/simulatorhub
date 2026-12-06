// Menu · le schermate fuori dal tavolo, sul panno (pelle «Sul tavolo», 09; percorso del documento 08: il modo prima del
// gioco): l'inizio (la mano dei tre modi, «Hai un codice?» con le caselle, «Torna al tavolo»), il catalogo del modo (#/modo/<modo>),
// tutti i giochi e le categorie (per leggere), la scheda del gioco, le regole, la preparazione contro il computer,
// «Entra con un codice», «Il tuo mazzo», «Come funziona». Solo HTML: gli eventi sono in main.js. I CLASSICI VENGONO SEMPRE PRIMA DEL NATALE, in ogni data (richiesta dell'utente, 04/12/2026): la
// stagione delle feste cambia solo le decorazioni (stellina sul logo e accanto a «Natale»).
// Testi (09 §2): un'azione = icona + una o due parole, i numeri con l'icona, niente paragrafi sugli schermi.
import { CATALOG, SCAFFALI, FAMIGLIE, MAZZI, gameInfo, giochiDi, tintaDi, durataTesto } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { cardHTML, backHTML, deckPickerHTML, esc } from './cards.js';
import { ICON, LOGO } from './icons.js';
import { datiHTML, giocatori, durata, giocatoriTesto, giocatoriCifre, stato, persona, soloVoce } from './dati.js';
import { minuti } from './formati.js';
import { ricordo, ultimoTavolo } from './store.js';
import { savedName } from './net.js';
import { regoleHTML, opzioniHTML, riassuntoRegole, regoleCambiate, opzioniValide, passiHTML, RITMO_NOTA } from './regole.js';

/** Stagione delle feste: dal 1° dicembre all'Epifania. Cambia solo le decorazioni, mai l'ordine. */
export const stagioneFeste = (d = new Date()) => { const m = d.getMonth() + 1; return m === 12 || (m === 1 && d.getDate() <= 6); };

/** Tondo della barra in alto (48 px, solo icona, con aria-label). */
export const tondoBarra = (href, icon, label) => `<a class="tondo tondo-barra" href="${href}" aria-label="${label}" data-nav><span class="tondo-ico">${ICON[icon]}</span></a>`;
/** Barra in alto delle pagine interne (09 §4): indietro, il titolo (h: 'h1' o 'p' quando il titolo vero è sotto), a
 *  destra il chip del modo (toccarlo = cambia modo) o niente. */
const testa = (title, back = '#/', h = 'h1', destra = '') => `<header class="barra">
  ${tondoBarra(back, 'indietro', 'Indietro')}${title ? `<${h} class="barra-titolo">${title}</${h}>` : '<span class="barra-vuoto"></span>'}${destra}</header>`;
/** Chip del modo scelto: icona e una parola; porta all'inizio, dove il modo si cambia. */
const chipModo = (m) => (m ? `<a class="chip chip-modo" href="#/" data-nav aria-label="${m.breve}: cambia modo">${ICON[m.icon]}<span>${m.breve}</span></a>` : '');

// giocatori e minuti stanno in dati.js (informazioni come entità, 14): qui restano per chi li prende dal menu
export { giocatoriTesto, giocatoriCifre };
/** I minuti in cifre: «10'», «15-25'». */
export const minutiCifre = (g) => minuti(g.durata);
/** Minimo di persone per i giochi senza computer: «servono almeno 3 persone». */
const minimo = (id) => { const p = GAMES[id]?.rules.players; return p ? (p.allowed ? Math.min(...p.allowed) : p.min) : 2; };

/** Emblema del gioco: carte vere disegnate da cardHTML (o il numero della tombola, o le figure del mercante). */
export function emblemaHTML(g){
  const e = g.emblema;
  if (Array.isArray(e)) return `<span class="emblema carte-${Math.min(e.length, 7)}">${e.map((c) => (c === 'dorso' ? backHTML({ extra: 'em-dorso' }) : cardHTML(c, { tag: 'span' }))).join('')}</span>`;
  if (e?.numero) return `<span class="emblema emblema-tombola"><span class="tombola-numero">${e.numero}</span><span class="tombola-riga"><i>7</i><i>23</i><i>48</i><i>61</i><i>90</i></span></span>`;
  if (e?.carte) return `<span class="emblema emblema-scritta">${e.carte.map((c) => cardHTML(c, { tag: 'span' })).join('')}<span class="scritta">${esc(e.scritta)}</span></span>`;
  if (e?.figure) return `<span class="emblema emblema-figure">${e.figure.map((f) => `<span class="figura-mini">${{ abete: '🎄', regalo: '🎁' }[f] || '🃏'}</span>`).join('')}</span>`;
  return '';
}

/** Due carte vere per la scheda del catalogo (09 §4: il gioco è il suo mazzo, −9° e +8°). Senza carte (Tombola,
 *  Mercante in rete) l'emblema. */
const MAZZETTO = { briscola: ['B1', 'D3'], scopa: ['D7', 'C1'], burraco: ['J1', 'H13'], 'scala-40': ['P1', 'Q12'], tressette: ['S1', 'B3'],
  scopone: ['D7', 'S7'], rubamazzo: ['B10', 'C10'], cucu: ['B10', 'C5'], 'sette-e-mezzo': ['D10', 'C7'] };
/** La carta che riconosce il gioco negli elenchi piccoli (il chip del tavolo, le righe del foglio dei giochi, le leghe):
 *  una per gioco, mai la stessa di un altro (Scopa e Scopone, Rubamazzo e Cucù avevano la stessa prima carta). */
const CARTA_GIOCO = { briscola: 'B1', scopa: 'D7', scopone: 'S7', rubamazzo: 'B10', cucu: 'C5', tressette: 'S1', 'sette-e-mezzo': 'D10',
  burraco: 'J1', 'scala-40': 'P1' };
/** Senza carte, il segno dell'emblema su una carta piccola: il numero della tombola, la figura del mercante. */
const SEGNO_GIOCO = { tombola: ['90', 'gm-numero'], 'mercante-in-rete': ['🎁', 'gm-figura'] };
/** La carta del gioco, piccola, accanto al suo nome (solo per l'occhio: il nome è scritto). Senza carta, niente. */
export function cartaGioco(g){
  if (CARTA_GIOCO[g?.id]) return cardHTML(CARTA_GIOCO[g.id], { tag: 'span', extra: 'carta-chip', attrs: 'aria-hidden="true"' });
  const s = SEGNO_GIOCO[g?.id];
  return s ? `<span class="carta carta-chip gioco-mini ${s[1]}" aria-hidden="true">${s[0]}</span>` : '';
}
export const mazzettoHTML = (g) => (MAZZETTO[g.id] ? `<span class="mazzetto">${MAZZETTO[g.id].map((c) => cardHTML(c, { tag: 'span' })).join('')}</span>` : emblemaHTML(g));

/** I tre modi di giocare (08 §3, S4-S5): si sceglie prima del gioco, si ricorda in tavolata.modo. Sulla mano dell'inizio
 *  una parola (breve) e il pulsante «Gioca …» (09 §4); quello che serve sta in «Come funziona». */
export const MODI = [
  { id: 'tv', icon: 'tv', nome: 'Con la TV', breve: 'TV', gioca: 'Gioca con la TV', serve: 'Chromecast o Google TV. Con iPhone si duplica lo schermo.' },
  { id: 'telefoni', icon: 'telefono', nome: 'Ognuno dal suo telefono', breve: 'Telefoni', gioca: 'Gioca sui telefoni', serve: 'Nella stessa stanza o a distanza, con un link.' },
  { id: 'computer', icon: 'bot', nome: 'Da solo contro il computer', breve: 'Da solo', gioca: 'Gioca da solo', serve: 'Contro il computer, subito.' },
];
export const modoDi = (id) => MODI.find((m) => m.id === id) || null;
/** L'ultimo modo scelto (tavolata.modo), se è ancora uno dei tre. */
export const modoScelto = () => modoDi(ricordo.get('tavolata.modo'))?.id || null;

/** Scheda-mazzo del catalogo (09 §4): fascia della famiglia con due carte vere, il nome, persone e minuti in icone.
 *  Niente descrizione (sta nella pagina del gioco). Tutta la scheda è un collegamento alla pagina del gioco; con la TV
 *  e con i telefoni main.js apre invece subito il tavolo (data-apri, 08 S8). */
function tile(g, modo = null){
  const apri = (modo === 'tv' || modo === 'telefoni') && g.stato === 'gioca' ? ` data-apri="${g.id}"` : '';
  // persone e minuti: solo per l'occhio, la frase intera è nel nome del collegamento
  const dati = g.stato === 'gioca' ? datiHTML([giocatori(g), durata(g)], { classe: 'gioco-dati', nascosta: true }) : '';
  return `<a class="gioco" href="#/gioco/${g.id}" data-game="${g.id}" data-famiglia="${tintaDi(g)}"${apri} data-nav aria-label="${g.name}: ${giocatoriTesto(g)}, ${durataTesto(g, true)}">
    <span class="gioco-fascia" aria-hidden="true">${mazzettoHTML(g)}</span>
    <span class="gioco-nome">${g.name}</span>${dati}
  </a>`;
}
const scaffaleDi = (id) => SCAFFALI.find((s) => s.id === id);
const BREVE = { classici: 'Classici', natale: 'Natale' };
/** Uno scaffale del catalogo del modo: i giochi della categoria che si giocano in quel modo. Nelle feste una stellina
 *  d'oro accanto a «Natale» (solo decorazione: l'ordine non cambia). */
function scaffale(id, feste, modo){
  const list = giochiDi(id).filter((g) => g.stato === 'gioca' && (modo !== 'computer' || g.computer));
  if (!list.length) return '';
  return `<section class="scaffale" data-scaffale="${id}" aria-labelledby="sc-${id}">
    <h2 class="scaffale-titolo" id="sc-${id}">${BREVE[id]}${feste && id === 'natale' ? `<span class="nastrino" role="img" aria-label="È tempo di feste">${ICON.feste}</span>` : ''}</h2>
    <div class="griglia">${list.map((g) => tile(g, modo)).join('')}</div></section>`;
}
/** In arrivo: per ogni gruppo un titolo e i giochi, ognuno con il nome e le sue persone e i minuti (come le schede). */
function presto(){
  const s = scaffaleDi('presto'), list = giochiDi('presto');
  const gruppi = [...new Set(list.map((g) => g.gruppo))];
  const gioco = (g) => `<li class="presto-gioco"><b>${esc(g.name)}</b>${datiHTML([giocatori(g), durata(g)])}</li>`;
  return `<section class="scaffale presto" data-scaffale="presto" aria-labelledby="sc-presto"><h2 id="sc-presto">${s.name}</h2><p class="nota">${s.nota}</p>
    ${gruppi.map((gr, i) => `<h3 class="presto-gruppo" id="presto-${i}">${gr}</h3><ul class="presto-giochi" aria-labelledby="presto-${i}">${list.filter((g) => g.gruppo === gr).map(gioco).join('')}</ul>`).join('')}</section>`;
}
/** Quello che è già vero, sotto il marchio (01-voce-degli-utenti.md §6.1, voce 10; schemi P35, P06): nessun prezzo,
 *  nessuna pubblicità (index.html non carica script di terzi), nessun account. La stessa frase nella descrizione della
 *  pagina (index.html); test/hub/muri.test.mjs controlla che ci sia. Sul telefono resta la prima parola, «Gratis»
 *  (menu.css): con la riga intera l'Inizio avrebbe 19 parole, oltre il tetto di 15 (09-pelle-sul-tavolo.md §2.5). Che
 *  non c'è pubblicità e non si chiede un account lo mostra la pagina stessa; che è gratis no. */
export const PROMESSA = 'Gratis, senza pubblicità, senza account';
const PROMESSA_TELEFONO = PROMESSA.split(',')[0];

/** Inizio (08 S1-S5, 09 §4): «Torna al tavolo» se c'è (chip nella barra), sotto il marchio la PROMESSA, «Come
 *  giocate?» con la mano dei tre modi e il pulsante «Gioca …», «Hai un codice?» con cinque caselle e il tasto rosso, e
 *  in fondo, discreto e solo da 600 px in su, «Usa come tavolo» (voce 5, schemi P25-P27: un tablet, un computer o il
 *  browser di una TV senza Chromecast apre un tavolo e ne è la TV, senza nome; main.js). Il modo scelto si ricorda
 *  entrando nel catalogo (#/modo/<modo>); la mano parte dall'ultimo modo scelto. Un tocco su una carta la sceglie e,
 *  dopo la pioggia di semi, porta al catalogo (08 §8: un tocco per il modo); con le frecce o il telecomando la scelta si
 *  sposta e «Gioca …» va avanti (main.js). */
function menuInizio(oggi){
  const torna = ultimoTavolo(oggi.getTime());
  const tg = torna && gameInfo(torna.gioco);
  const scelto = modoDi(modoScelto()) || MODI[0];
  const carta = (m) => `<button type="button" class="carta-modo" role="radio" aria-checked="${m === scelto}" tabindex="${m === scelto ? 0 : -1}" data-act="mano-modo" data-modo="${m.id}">
    <span class="carta-modo-tondo" aria-hidden="true">${ICON[m.icon]}</span><b>${m.breve}</b></button>`;
  return `<div class="pagina inizio">
  <header class="barra barra-inizio"><a class="marchio" href="#/" data-nav aria-label="Tavolata: pagina d'inizio"><span class="marchio-tondo">${LOGO}</span>${torna ? '' : '<span class="marchio-nome">Tavolata</span>'}</a>
    ${torna ? `<a class="chip torna" href="#/t/${torna.codice}" data-nav aria-label="${tg ? `${tg.name} ` : ''}${torna.codice}: torna al tavolo">${ICON.entra}${tg ? `<span>${tg.name}</span>` : ''}<b>${torna.codice}</b></a>` : ''}
    <span class="barra-tondi">${tondoBarra('#/leghe', 'coppa', 'Leghe tra amici')}${tondoBarra('#/come', 'aiuto', 'Come funziona')}</span>
    <p class="inizio-promessa">${PROMESSA_TELEFONO}<span class="promessa-resto">${PROMESSA.slice(PROMESSA_TELEFONO.length)}</span></p></header>
  <main class="contenuto inizio-corpo">
    <h1 class="titolo-schermo" id="come-giocate">Come giocate?</h1>
    <div class="mano-modi" role="radiogroup" aria-labelledby="come-giocate">${MODI.map(carta).join('')}</div>
    <a class="bt gioca-modo" href="#/modo/${scelto.id}" data-nav>${ICON.gioca}<span>${scelto.gioca}</span></a>
    ${moduloCodice('Hai un codice?')}
    <button type="button" class="btn testo schermo-tavolo" data-act="schermo-tavolo">${ICON.tv}<span>Usa come tavolo</span>${soloVoce(' questo schermo')}</button>
  </main></div>`;
}
/** «Hai un codice?»: cinque caselle incassate (un campo solo sotto, le lettere le copia main.js) e il tasto rosso. */
function moduloCodice(etichetta){
  return `<form class="codice" data-form="codice" novalidate>
      <label class="codice-etichetta" for="codice-campo">${etichetta}</label>
      <div class="codice-riga"><div class="caselle"><input id="codice-campo" name="code" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" aria-label="Codice del tavolo, cinque lettere" required>${[0, 1, 2, 3, 4].map((i) => `<span class="casella${i ? '' : ' attiva'}" aria-hidden="true"></span>`).join('')}</div>
        <button class="bt rosso entra-codice" type="submit" aria-label="Entra">${ICON.entra}</button></div>
      <p class="errore" role="alert" hidden></p>
    </form>`;
}

/** Catalogo del modo (08 S7): il modo in testa con «Cambia», poi Classici e Natale (contro il computer solo i giochi
 *  con il computer), In arrivo in fondo. */
function menuModo(id, oggi){
  const m = modoDi(id), feste = stagioneFeste(oggi);
  return `<div class="pagina catalogo" data-modo="${id}">${testa('Che gioco?', '#/', 'h1', chipModo(m))}
  <main class="contenuto">
    ${scaffale('classici', feste, id)}
    ${scaffale('natale', feste, id)}
    <p class="altri-giochi"><a class="link" href="#/giochi" data-nav>Tutti i giochi</a></p>
  </main></div>`;
}

/** Pagina di categoria (#/giochi/classici, #/giochi/natale) con le famiglie; #/giochi: tutti gli scaffali. */
function menuCategoria(id){
  const famiglie = (cat) => {
    const list = giochiDi(cat);
    return [...new Set(list.map((g) => g.famiglia))].map((f) => `<section class="famiglia" aria-labelledby="fam-${f}"><h2 id="fam-${f}">${FAMIGLIE[f].name}</h2><p class="nota">${FAMIGLIE[f].nota}</p>
      <div class="griglia">${list.filter((g) => g.famiglia === f).map((g) => tile(g)).join('')}</div></section>`).join('');
  };
  const parte = (cat, titolo) => { const s = scaffaleDi(cat); return `${titolo ? `<h2 class="titolo-scaffale">${s.name}</h2>` : ''}<p class="intro">${s.intro}</p>${famiglie(cat)}
    ${cat === 'classici' ? `<p class="nota presto-riga">${stato('in-arrivo')}<span>Ramino</span></p>` : ''}${s.piede ? `<p class="nota">${s.piede}</p>` : ''}`; };
  if (!id) return `<div class="pagina categoria">${testa('Tutti i giochi')}<main class="contenuto">${parte('classici', true)}${parte('natale', true)}${presto()}</main></div>`;
  return `<div class="pagina categoria" data-categoria="${id}">${testa(scaffaleDi(id).name)}<main class="contenuto">${parte(id, false)}</main></div>`;
}

/** Azione della scheda secondo il modo (08 S8, S9): con la TV e con i telefoni «Apri il tavolo»; contro il computer il
 *  riquadro della preparazione; senza modo (link diretto) «Gioca», che apre il foglio dei tre modi. */
function azioneScheda(g, modo, prep){
  const m = modoDi(modo);
  if (modo === 'computer' && g.computer && prep) return boxComputer(g.id, prep);
  if (modo === 'computer') return `<p class="modo-nota">${ICON.persone}<span>Senza computer: da ${minimo(g.id)} persone</span></p>
    <button class="bt" type="button" data-act="scegli-modo" data-id="${g.id}">${ICON.persone}<span>Gioca con altri</span></button>`;
  if (m) return `<button class="bt" type="button" data-act="apri-tavolo" data-id="${g.id}">${ICON.gioca}<span>Apri il tavolo</span></button>`;
  return `<button class="bt" type="button" data-act="scegli-modo" data-id="${g.id}">${ICON.gioca}<span>Gioca</span></button>`;
}

/** Scheda del gioco (08 S8): testata, frase, dati, 3 passi, «Regole complete» e un'azione sola secondo il modo.
 *  forza: la rotta #/gioco/<id>/computer mostra il riquadro del computer qualunque sia il modo. */
function menuGioco(id, { prep = null, forza = false } = {}){
  const g = gameInfo(id), ready = g.stato === 'gioca';
  const modo = forza ? 'computer' : modoScelto();
  if (modo === 'computer' && ready && !prep) prep = sceltaComputer(id);
  const azione = ready ? `<aside class="modi-pannello" aria-label="Gioca a ${g.name}">${azioneScheda(g, modo, prep)}
      <p class="errore" role="alert" hidden></p></aside>`
    : `<aside class="modi-pannello"><p class="modo-nota">${stato('in-arrivo')}</p></aside>`;
  const indietro = modoScelto() ? `#/modo/${modoScelto()}` : '#/giochi';
  // la pagina del gioco: qui sta la descrizione (09 §4); i numeri con l'icona, una sola azione secondo il modo
  return `<div class="pagina scheda-gioco" data-famiglia="${tintaDi(g)}">${testa('', indietro, 'p', chipModo(modoDi(modoScelto())))}
  <main class="contenuto scheda-griglia">
    <div class="scheda-capire">
      <div class="scheda-fascia" aria-hidden="true">${mazzettoHTML(g)}</div>
      <h1>${g.name}</h1>
      <p class="scheda-frase">${esc(g.tagline)}</p>
      ${datiHTML([giocatori(g, { lunga: true }), ready && durata(g, { lunga: true }), ready && { ico: 'carte', valore: MAZZI[g.mazzo] }], { classe: 'dati', tag: 'ul' })}
    </div>
    ${azione}
    ${ready ? `<section class="scheda-dettagli" aria-labelledby="come-si-gioca"><h2 id="come-si-gioca">Come si gioca</h2>${passiHTML(id)}
        <a class="bt vetro" href="#/gioco/${g.id}/regole" data-nav>${ICON.regole}<span>Regole</span></a></section>` : ''}
  </main></div>`;
}

function menuRegole(id){
  const g = gameInfo(id);
  return `<div class="pagina pagina-regole" data-famiglia="${tintaDi(g)}">${testa(`Regole · ${g.name}`, `#/gioco/${id}`)}
    <main class="contenuto">${regoleHTML(id, { pre: 'pr' })}
    ${g.stato === 'gioca' ? `<p class="regole-piede"><a class="bt" href="#/gioco/${id}" data-nav>${ICON.gioca}<span>Gioca a ${g.name}</span></a></p>` : ''}</main></div>`;
}

// ---------- contro il computer ----------
export const LIVELLI = [
  // la nota non ripete il nome del livello: è già scritto sul chip scelto, sopra
  { id: 'facile', name: 'Facile', nota: 'Sbaglia spesso, per imparare.' },
  { id: 'normale', name: 'Normale', nota: 'Gioca come una persona attenta.' },
  { id: 'bravo', name: 'Bravo', nota: 'Si ricorda le carte uscite.' },
];
// giochi in cui in quattro si gioca a coppie (Rubamazzo e Scala 40 restano ognuno per sé)
const COPPIE = new Set(['briscola', 'scopa', 'scopone', 'tressette', 'burraco']);
/** La scelta ricordata per questo gioco (tavolata.computer.<id>), controllata contro catalogo e regole. */
export function sceltaComputer(id){
  const g = gameInfo(id);
  if (!g?.computer) return null;
  const saved = ricordo.json(`tavolata.computer.${id}`, {}) || {};
  return {
    id,
    posti: g.computer.scelte.includes(saved.posti) ? saved.posti : g.computer.posti,
    livello: LIVELLI.some((l) => l.id === saved.livello) ? saved.livello : 'normale',
    ritmo: saved.ritmo === 'calmo' ? 'calmo' : 'normale',
    opzioni: opzioniValide(GAMES[id]?.rules, saved.opzioni),
    aperte: false,
    nome: false,   // «Cambia» accanto al nome: si riscrive
  };
}
export const ricordaComputer = (s) => ricordo.set(`tavolata.computer.${s.id}`, JSON.stringify({ posti: s.posti, livello: s.livello, ritmo: s.ritmo, opzioni: s.opzioni }));
const pill = (act, val, on, text) => `<button type="button" class="chip" role="radio" aria-checked="${on}" data-act="${act}" data-val="${val}">${text}</button>`;

/** Riquadro «contro il computer» (08 S9): posti, livello, ritmo (backlog 28; con «Calmo» la riga che dice che cosa
 *  cambia), regole («Regole classiche» o «2 regole cambiate», con l'icona delle regole; quali, il lettore di schermo le
 *  legge e «Cambia» le mostra), nome solo se manca (la pedina e il nome con «tu», «Cambia»), «Inizia». Sta nella scheda
 *  in modo computer e nella rotta #/gioco/<id>/computer. */
function boxComputer(id, prep){
  const g = gameInfo(id), rules = GAMES[id]?.rules;
  const coppia = (n) => n === 4 && COPPIE.has(id);
  const nome = savedName();
  const liv = LIVELLI.find((l) => l.id === prep.livello);
  const cambiate = regoleCambiate(rules, prep.opzioni);
  const regole = cambiate ? `${cambiate} ${cambiate === 1 ? 'regola cambiata' : 'regole cambiate'}` : 'Regole classiche';
  // 09 §2: icone e parole corte; i posti con l'icona delle persone, il livello in tre chip, una riga che dice il livello
  const scelte = g.computer.scelte.length > 1 ? `<div class="pc-riga"><span class="pc-etichetta" id="cp-posti">${ICON.persone}<span>Giocatori</span></span>
    <div class="pillole" role="radiogroup" aria-labelledby="cp-posti">${g.computer.scelte.map((n) => pill('posti', n, n === prep.posti, coppia(n) ? '4 in coppia' : String(n))).join('')}</div></div>` : '';
  return `<form class="prepara-computer" data-form="computer" novalidate>
    ${scelte}
    <div class="pc-riga"><span class="pc-etichetta" id="cp-livello">${ICON.bot}<span>Livello</span></span>
    <div class="pillole" role="radiogroup" aria-labelledby="cp-livello">${LIVELLI.map((l) => pill('livello', l.id, l.id === prep.livello, l.name)).join('')}</div></div>
    <p class="nota">${liv.nota}</p>
    <div class="pc-riga"><span class="pc-etichetta" id="cp-ritmo">${ICON.ritmo}<span>Ritmo</span></span>
    <div class="pillole" role="radiogroup" aria-labelledby="cp-ritmo">${pill('ritmo', 'normale', prep.ritmo !== 'calmo', 'Normale')}${pill('ritmo', 'calmo', prep.ritmo === 'calmo', 'Calmo')}</div></div>
    ${prep.ritmo === 'calmo' ? `<p class="nota">${RITMO_NOTA}</p>` : ''}
    <div class="regole-riga"><p class="regole-quali">${ICON.regole}<span>${regole}</span>${cambiate ? soloVoce(`: ${riassuntoRegole(rules, prep.opzioni)}`) : ''}</p>
      <button type="button" class="btn testo" data-act="regole-computer" aria-expanded="${prep.aperte}">${prep.aperte ? 'Chiudi' : 'Cambia'}</button></div>
    ${prep.aperte ? opzioniHTML(rules, prep.opzioni, { seats: prep.posti }) : ''}
    ${nome && !prep.nome ? `<p class="chi-sei">${soloVoce('Giochi come')}${persona({ nome, colore: 1, io: true })}<button type="button" class="btn testo" data-act="nome-computer" aria-label="Cambia il tuo nome">Cambia</button></p>`
    : `<label class="campo"><span>Come ti chiami?</span><input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" value="${esc(nome || '')}"></label>`}
    <button class="bt rosso" type="submit">${ICON.gioca}<span>Inizia</span></button>
  </form>`;
}

function menuEntra(){
  return `<div class="pagina entra">${testa('Entra al tavolo')}<main class="contenuto stretto entra-corpo">
    ${moduloCodice('Il codice del tavolo')}</main></div>`;
}
function menuMazzo(){
  return `<div class="pagina mazzo">${testa('Il tuo mazzo')}<main class="contenuto">
    <p>Scegli come vedere le carte. La scelta vale solo sul tuo schermo e puoi cambiarla anche durante la partita.</p>
    <div class="scelta-mazzo">${deckPickerHTML()}</div>
    <p class="nota">Burraco e Scala 40 si giocano sempre con il mazzo francese.</p></main></div>`;
}
function menuCome(){
  const dom = [
    ['Ho un iPhone: posso usare la TV?', 'Sì, con AirPlay duplichi lo schermo: il tuo iPhone diventa il tavolo e si gioca dagli altri telefoni.'],
    ['La TV non compare nell’elenco', 'TV e telefono devono essere sulla stessa rete Wi‑Fi. Con Chrome su Android va meglio.'],
    ['Qualcuno è uscito durante la partita', 'Il suo posto resta: può rientrare con il codice.'],
    // vere nel codice (test/hub/muri.test.mjs): il tavolo non ha sveglie sul turno di una persona (table.js, wakeAt) e
    // il capotavola toglie solo i computer (via-bot); nessuna pubblicità, niente da comprare
    ['C’è un tempo per il turno?', 'No: pensi quanto vuoi e nessuno può toglierti dal tavolo.'],
    ['Si paga qualcosa?', 'No: è tutto gratis e non c’è pubblicità.'],
    ['Si gioca con il denaro?', 'No, mai. Dove la tradizione usa una posta ci sono gettoni senza valore: non si comprano e non si vincono.'],
  ];
  return `<div class="pagina come">${testa('Come funziona')}<main class="contenuto stretto">
    <p class="intro">Tavolata è un tavolo da gioco che apri dal telefono. Niente account, niente da installare, niente denaro.</p>
    <h2>Tre modi di giocare</h2>
    <ul class="modi-lista">
      <li>${ICON.tv}<span><b>Con la TV</b>: chi apre il tavolo lo trasmette sulla TV (Chromecast o Google TV; con iPhone si duplica lo schermo). Gli altri inquadrano il QR. La TV mostra il tavolo, il telefono le tue carte.</span></li>
      <li>${ICON.telefono}<span><b>Ognuno dal suo telefono</b>: senza TV, ognuno vede il tavolo in piccolo e le sue carte. Si gioca anche a distanza: manda il codice o il link.</span></li>
      <li>${ICON.bot}<span><b>Da solo contro il computer</b>: scegli quanti avversari e quanto sono bravi.</span></li>
    </ul>
    <h2>Il capotavola</h2><p>Chi apre il tavolo è il capotavola: sceglie gioco e regole, dà il via e decide se si gioca ancora. Se lascia il tavolo, il ruolo passa a chi è al tavolo da più tempo.</p>
    <h2>Le tue carte le vedi solo tu</h2><p>La TV e gli altri telefoni non ricevono mai le tue carte.</p>
    <h2>I giochi</h2><p>Classici: briscola, scopa, burraco e gli altri giochi di carte italiani. Giochi di Natale: per le feste, in tanti. Ogni gioco ha le regole complete; le varianti si scelgono prima del via.</p>
    <h2>Domande</h2><dl class="parole">${dom.map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl>
    <h2>Altro</h2><p class="altri-link"><a class="link" href="#/mazzo" data-nav>${ICON.carte}Il tuo mazzo</a><a class="link" href="#/giochi" data-nav>${ICON.regole}Tutti i giochi e le regole</a></p>
    <div class="barra-scelte"><a class="bt" href="#/" data-nav>${ICON.gioca}<span>Inizia a giocare</span></a><button class="btn secondario" type="button" data-act="rivedi-aiuti">Rivedi i suggerimenti</button></div>
    <p class="nota con-spunta" data-k="aiuti-ok" hidden>${ICON.spunta}<span>Fatto: alla prossima partita torna la mano che mostra come trascinare le carte.</span></p>
  </main></div>`;
}

/** Rotta del menu ({ view, cat, id }) → { key, html } da disegnare. oggi: la data (le prove la fissano); prep: contro il computer. */
export function menuScreen(r, { oggi = new Date(), prep = null } = {}){
  const v = r.view;
  const html = v === 'modo' ? menuModo(r.modo, oggi) : v === 'giochi' ? menuCategoria(r.cat) : v === 'gioco' ? menuGioco(r.id, { prep }) : v === 'regole' ? menuRegole(r.id)
    : v === 'computer' ? menuGioco(r.id, { prep, forza: true }) : v === 'entra' ? menuEntra() : v === 'mazzo' ? menuMazzo()
      : v === 'come' ? menuCome() : menuInizio(oggi);
  return { key: v === 'entra' ? 'fermo:entra' : `menu:${v}:${r.cat || r.id || r.modo || ''}`, html };
}

/** Tutti i giochi che si giocano, per il foglio «Cambia gioco»: prima i Classici, poi Natale. */
export const elencoGiochi = () => ['classici', 'natale'].map((c) => ({ s: scaffaleDi(c), list: giochiDi(c).filter((g) => g.stato === 'gioca') }));
export { CATALOG };
