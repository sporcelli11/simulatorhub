// Menu · le schermate fuori dal tavolo, sulla «tovaglia» crema (percorso del documento 08: il modo prima del gioco):
// l'inizio («Torna al tavolo», «Come giocate?» con i tre modi, «Hai un codice?»), il catalogo del modo (#/modo/<modo>),
// tutti i giochi e le categorie (per leggere), la scheda del gioco, le regole, la preparazione contro il computer,
// «Entra con un codice», «Il tuo mazzo», «Come funziona». Solo HTML: gli eventi sono in main.js. I CLASSICI VENGONO SEMPRE PRIMA DEL NATALE, in ogni data (richiesta dell'utente, 04/12/2026): la
// stagione delle feste cambia solo le decorazioni (bordo rosso e verde, stellina sul logo, nastrino sullo scaffale).
import { CATALOG, SCAFFALI, FAMIGLIE, DIFFICOLTA, MAZZI, gameInfo, giochiDi, tintaDi, durataTesto } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { cardHTML, backHTML, deckPickerHTML, esc } from './cards.js';
import { ICON, LOGO } from './icons.js';
import { ricordo, ultimoTavolo } from './store.js';
import { savedName } from './net.js';
import { regoleHTML, opzioniHTML, riassuntoRegole, opzioniValide, optLabel, optName, passiHTML } from './regole.js';

/** Stagione delle feste: dal 1° dicembre all'Epifania. Cambia solo le decorazioni, mai l'ordine. */
export const stagioneFeste = (d = new Date()) => { const m = d.getMonth() + 1; return m === 12 || (m === 1 && d.getDate() <= 6); };

const bordo = '<div class="tovaglia-bordo" aria-hidden="true"></div>';
/** Testata delle pagine interne: freccia, titolo, logo verso l'inizio. h: 'h1' o 'p' (quando il titolo vero è sotto). */
const testa = (title, back = '#/', h = 'h1') => `${bordo}<header class="testata">
  <a class="btn icona" href="${back}" aria-label="Indietro" data-nav>${ICON.indietro}</a><${h} class="testata-titolo">${title}</${h}>
  <a class="marchio-mini" href="#/" aria-label="Tavolata: pagina d'inizio" data-nav>${LOGO}</a></header>`;

/** Giocatori in parole per la scheda: «2, 3 o 4 giocatori», «4 giocatori a coppie», «2 o 4 giocatori (in 4 a coppie)». */
export function giocatoriTesto(g){
  if (g.giocatori === '4 in coppia') return '4 giocatori a coppie';
  if (/ in coppia$/.test(g.giocatori)) return `${g.giocatori.replace(/ in coppia$/, '')} giocatori (in 4 a coppie)`;
  return g.giocatori === '1' ? '1 giocatore' : `${g.giocatori} giocatori`;
}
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

/** I tre modi di giocare (08 §3, S4-S5): si sceglie prima del gioco, si ricorda in tavolata.modo. */
export const MODI = [
  { id: 'tv', icon: 'tv', nome: 'Con la TV', serve: 'Chromecast o Google TV. Con iPhone si duplica lo schermo.' },
  { id: 'telefoni', icon: 'specchio', nome: 'Ognuno dal suo telefono', serve: 'Nella stessa stanza o a distanza, con un link.' },
  { id: 'computer', icon: 'computer', nome: 'Da solo contro il computer', serve: 'Giochi contro il computer, subito.' },
];
export const modoDi = (id) => MODI.find((m) => m.id === id) || null;
/** L'ultimo modo scelto (tavolata.modo), se è ancora uno dei tre. */
export const modoScelto = () => modoDi(ricordo.get('tavolata.modo'))?.id || null;

/** Carta del gioco nel catalogo: fascia con la tinta e l'emblema, nome, frase, dati. Tutta la carta è un collegamento
 *  alla scheda; con la TV e con i telefoni main.js apre invece subito il tavolo (data-apri, 08 S8). */
function tile(g, modo = null){
  const apri = (modo === 'tv' || modo === 'telefoni') && g.stato === 'gioca' ? ` data-apri="${g.id}"` : '';
  return `<a class="gioco" href="#/gioco/${g.id}" data-game="${g.id}" data-famiglia="${tintaDi(g)}"${apri} data-nav>
    <span class="gioco-fascia" aria-hidden="true">${emblemaHTML(g)}</span>
    <span class="gioco-nome">${g.name}</span>
    <span class="gioco-frase">${esc(g.tagline)}</span>
    <span class="gioco-dati"><span>${g.giocatori}</span><span>${durataTesto(g)}</span><span>${DIFFICOLTA[g.difficolta].name}</span></span>
  </a>`;
}
const scaffaleDi = (id) => SCAFFALI.find((s) => s.id === id);
/** Uno scaffale del catalogo del modo: i giochi della categoria che si giocano in quel modo. */
function scaffale(id, feste, modo){
  const s = scaffaleDi(id), list = giochiDi(id).filter((g) => g.stato === 'gioca' && (modo !== 'computer' || g.computer));
  if (!list.length) return '';
  return `<section class="scaffale" data-scaffale="${id}" aria-labelledby="sc-${id}">
    <div class="scaffale-testa"><h2 id="sc-${id}">${s.name}</h2>${feste && id === 'natale' ? '<span class="nastrino">È tempo di feste</span>' : ''}</div>
    <p class="nota">${s.nota}</p>
    <div class="griglia">${list.map((g) => tile(g, modo)).join('')}</div></section>`;
}
function presto(){
  const s = scaffaleDi('presto'), list = giochiDi('presto');
  const gruppi = [...new Set(list.map((g) => g.gruppo))];
  return `<section class="scaffale presto" data-scaffale="presto" aria-labelledby="sc-presto"><h2 id="sc-presto">${s.name}</h2><p class="nota">${s.nota}</p>
    ${gruppi.map((gr) => `<p class="presto-gruppo"><b>${gr}:</b> ${list.filter((g) => g.gruppo === gr).map((g) => g.name).join(' · ')}</p>`).join('')}</section>`;
}
/** Piede delle pagine del menu: aiuto, mazzo, tutti i giochi (per leggere le regole), e la promessa. */
const piede = () => `<footer class="piede"><nav class="piede-nav" aria-label="Altro"><a href="#/come" data-nav>Come funziona</a><a href="#/mazzo" data-nav>Il tuo mazzo</a><a href="#/giochi" data-nav>Tutti i giochi e le regole</a></nav>
  <p>Niente denaro, mai: si gioca per il gusto di giocare.</p></footer>`;

/** Inizio (08 S1-S5): «Torna al tavolo» se c'è, «Come giocate?» con i tre modi, «Hai un codice?», piede. */
function menuInizio(oggi){
  const torna = ultimoTavolo(oggi.getTime());
  const tg = torna && gameInfo(torna.gioco);
  return `<div class="pagina inizio">${bordo}
  <header class="testata testata-inizio"><a class="marchio" href="#/" data-nav aria-label="Tavolata: pagina d'inizio">${LOGO}<span>Tavolata</span></a>
    <div class="eroe-motto"><div class="ventaglio" aria-hidden="true">${['D1', 'C10', 'S3', 'B9'].map((c) => cardHTML(c, { tag: 'span' })).join('')}</div>
      <p class="motto">I giochi di carte di sempre, al tavolo di casa.</p></div></header>
  <main class="contenuto">
    ${torna ? `<a class="torna" href="#/t/${torna.codice}" data-nav>${ICON.avanti}<span>Torna al tavolo <b>${torna.codice}</b>${tg ? ` · ${tg.name}` : ''}</span></a>` : ''}
    <section class="come-giocate" aria-labelledby="come-giocate"><h1 id="come-giocate">Come giocate?</h1>
      <div class="modi-scelta">${MODI.map((m) => `<a class="modo-scelta" href="#/modo/${m.id}" data-modo="${m.id}" data-nav>${ICON[m.icon]}<b>${m.nome}</b><span>${m.serve}</span></a>`).join('')}</div>
    </section>
    <form class="pannello codice" data-form="codice" aria-labelledby="hai-codice">
      <h2 id="hai-codice">Hai un codice?</h2>
      <div class="codice-riga"><input name="code" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" placeholder="ABCDE" aria-label="Codice del tavolo" required>
        <button class="btn" type="submit">Entra</button></div>
      <p class="nota">Sono le cinque lettere sulla TV o sul telefono di chi ha aperto il tavolo.</p>
      <p class="errore" role="alert" hidden></p>
    </form>
    ${piede()}
  </main></div>`;
}

/** Catalogo del modo (08 S7): il modo in testa con «Cambia», poi Classici e Natale (contro il computer solo i giochi
 *  con il computer), In arrivo in fondo. */
function menuModo(id, oggi){
  const m = modoDi(id), feste = stagioneFeste(oggi);
  const frase = id === 'computer' ? 'Tocca un gioco: scegli gli avversari e inizi.' : 'Tocca un gioco: il tavolo si apre subito.';
  return `<div class="pagina catalogo" data-modo="${id}">${testa('Che gioco?')}
  <main class="contenuto">
    <p class="modo-testa">${ICON[m.icon]}<span><b>${m.nome}</b> · <a href="#/" data-nav>Cambia</a></span></p>
    <p class="nota">${frase}</p>
    ${scaffale('classici', feste, id)}
    ${scaffale('natale', feste, id)}
    ${presto()}
    ${piede()}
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
    ${cat === 'classici' ? '<p class="nota">In arrivo tra i Classici: Ramino.</p>' : ''}${s.piede ? `<p class="nota">${s.piede}</p>` : ''}`; };
  if (!id) return `<div class="pagina categoria">${testa('Tutti i giochi')}<main class="contenuto">${parte('classici', true)}${parte('natale', true)}${presto()}</main></div>`;
  return `<div class="pagina categoria" data-categoria="${id}">${testa(scaffaleDi(id).name)}<main class="contenuto">${parte(id, false)}</main></div>`;
}

/** Azione della scheda secondo il modo (08 S8, S9): con la TV e con i telefoni «Apri il tavolo»; contro il computer il
 *  riquadro della preparazione; senza modo (link diretto) «Gioca», che apre il foglio dei tre modi. */
function azioneScheda(g, modo, prep){
  const m = modoDi(modo);
  const cambia = '<a class="btn testo" href="#/" data-nav>Cambia modo</a>';
  if (modo === 'computer' && g.computer && prep) return boxComputer(g.id, prep);
  if (modo === 'computer') return `<p class="modo-nota">Qui il computer non gioca: servono almeno ${minimo(g.id)} persone.</p>
    <button class="btn grande" type="button" data-act="scegli-modo" data-id="${g.id}">Gioca con altre persone</button>`;
  if (m) return `<p class="modo-attivo">${ICON[m.icon]}<span><b>${m.nome}</b></span>${cambia}</p>
    <button class="btn grande" type="button" data-act="apri-tavolo" data-id="${g.id}">Apri il tavolo</button>
    <p class="nota">${modo === 'tv' ? 'Il tavolo si apre sul tuo telefono; poi colleghi la TV e gli altri entrano con il codice.' : 'Il tavolo si apre sul tuo telefono; gli altri entrano con il codice o il link.'}</p>`;
  return '<button class="btn grande" type="button" data-act="scegli-modo" data-id="' + g.id + '">Gioca</button>';
}

/** Scheda del gioco (08 S8): testata, frase, dati, 3 passi, «Regole complete» e un'azione sola secondo il modo.
 *  forza: la rotta #/gioco/<id>/computer mostra il riquadro del computer qualunque sia il modo. */
function menuGioco(id, { prep = null, forza = false } = {}){
  const g = gameInfo(id), ready = g.stato === 'gioca', rules = GAMES[id]?.rules;
  const cat = scaffaleDi(g.categoria);
  const base = Object.entries(rules?.options || {}).filter(([, o]) => !o.advanced);
  const modo = forza ? 'computer' : modoScelto();
  if (modo === 'computer' && ready && !prep) prep = sceltaComputer(id);
  const azione = ready ? `<aside class="pannello modi-pannello" aria-label="Gioca a ${g.name}">${azioneScheda(g, modo, prep)}
      <p class="errore" role="alert" hidden></p></aside>`
    : '<aside class="pannello modi-pannello"><p>In arrivo: le regole sono già studiate, stiamo preparando il tavolo.</p></aside>';
  const indietro = modoScelto() ? `#/modo/${modoScelto()}` : '#/giochi';
  return `<div class="pagina scheda-gioco" data-famiglia="${tintaDi(g)}">${testa(modoScelto() ? 'Che gioco?' : cat.name, indietro, 'p')}
  <main class="contenuto scheda-griglia">
    <div class="scheda-capire">
      <div class="scheda-fascia" aria-hidden="true">${emblemaHTML(g)}</div>
      <h1>${g.name}</h1>
      <p class="scheda-frase">${esc(g.tagline)}</p>
      <ul class="dati"><li>${giocatoriTesto(g)}</li>${ready ? `<li>${durataTesto(g, true)}</li><li>${DIFFICOLTA[g.difficolta].name}</li><li>${MAZZI[g.mazzo]}</li>` : ''}</ul>
    </div>
    ${azione}
    ${ready ? `<div class="scheda-dettagli">
      <section aria-labelledby="come-si-gioca"><h2 id="come-si-gioca">Come si gioca</h2>${passiHTML(id)}
        <a class="btn secondario" href="#/gioco/${g.id}/regole" data-nav>${ICON.regole}Regole complete</a></section>
      <section aria-labelledby="regole-partita"><h2 id="regole-partita">Regole della partita</h2>
        <p>Si gioca con le regole più diffuse. Il capotavola può cambiarle al tavolo, prima del via.</p>
        ${base.length ? `<ul class="elenco">${base.map(([k, o]) => `<li>${esc(optLabel(o, k))} ${esc(optName(o, o.default))}</li>`).join('')}</ul>` : ''}</section>
      <section aria-labelledby="il-mazzo"><h2 id="il-mazzo">Il mazzo</h2>
        <p>${g.mazzo === 'francese2' ? 'Si gioca con due mazzi francesi e quattro jolly.' : g.mazzo === 'napoletano' ? 'Le carte si vedono con il mazzo che hai scelto in «Il tuo mazzo».' : g.mazzo === 'numeri' ? 'Si gioca con i 90 numeri e le cartelle: niente carte.' : 'Due mazzi uguali di 40 figure disegnate per Tavolata.'}</p>
        ${g.mazzo === 'napoletano' ? '<a class="btn testo" href="#/mazzo" data-nav>Il tuo mazzo</a>' : ''}</section>
    </div>` : ''}
  </main></div>`;
}

function menuRegole(id){
  const g = gameInfo(id);
  return `<div class="pagina pagina-regole" data-famiglia="${tintaDi(g)}">${testa(`Regole · ${g.name}`, `#/gioco/${id}`)}
    <main class="contenuto">${regoleHTML(id, { pre: 'pr' })}
    ${g.stato === 'gioca' ? `<p class="regole-piede"><a class="btn" href="#/gioco/${id}" data-nav>Gioca a ${g.name}</a></p>` : ''}</main></div>`;
}

// ---------- contro il computer ----------
export const LIVELLI = [
  { id: 'facile', name: 'Facile', nota: 'Facile: sbaglia spesso, per imparare.' },
  { id: 'normale', name: 'Normale', nota: 'Normale: gioca come una persona attenta.' },
  { id: 'bravo', name: 'Bravo', nota: 'Bravo: si ricorda le carte uscite.' },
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
    opzioni: opzioniValide(GAMES[id]?.rules, saved.opzioni),
    aperte: false,
    nome: false,   // «Cambia» accanto al nome: si riscrive
  };
}
export const ricordaComputer = (s) => ricordo.set(`tavolata.computer.${s.id}`, JSON.stringify({ posti: s.posti, livello: s.livello, opzioni: s.opzioni }));
const pill = (act, val, on, text) => `<button type="button" class="pillola" role="radio" aria-checked="${on}" data-act="${act}" data-val="${val}">${text}</button>`;

/** Riquadro «contro il computer» (08 S9): posti, livello, regole, nome solo se manca («Giochi come Sara · Cambia»),
 *  «Inizia». Sta nella scheda in modo computer e nella rotta #/gioco/<id>/computer. */
function boxComputer(id, prep){
  const g = gameInfo(id), rules = GAMES[id]?.rules;
  const coppia = (n) => n === 4 && COPPIE.has(id);
  const nome = savedName();
  const liv = LIVELLI.find((l) => l.id === prep.livello);
  const scelte = g.computer.scelte.length > 1 ? `<h2 id="cp-posti">Quanti giocatori?</h2>
    <div class="pillole" role="radiogroup" aria-labelledby="cp-posti">${g.computer.scelte.map((n) => pill('posti', n, n === prep.posti, coppia(n) ? '4 in coppia' : String(n))).join('')}</div>` : '<h2 id="cp-posti">Giocatori</h2>';
  return `<form class="prepara-computer" data-form="computer" novalidate>
    ${scelte}
    <p class="frase-posti">${coppia(prep.posti) ? 'In coppia: il tuo compagno è un computer.' : `Tu e ${prep.posti - 1} computer.`}</p>
    <h2 id="cp-livello">Quanto è bravo?</h2>
    <div class="pillole" role="radiogroup" aria-labelledby="cp-livello">${LIVELLI.map((l) => pill('livello', l.id, l.id === prep.livello, l.name)).join('')}</div>
    <p class="nota">${liv.nota}</p>
    <div class="regole-riga"><p>Regole: <b>${esc(riassuntoRegole(rules, prep.opzioni))}</b></p>
      <button type="button" class="btn testo" data-act="regole-computer" aria-expanded="${prep.aperte}">${prep.aperte ? 'Chiudi' : 'Cambia'}</button></div>
    ${prep.aperte ? opzioniHTML(rules, prep.opzioni, { seats: prep.posti }) : ''}
    ${nome && !prep.nome ? `<p class="chi-sei">Giochi come <b>${esc(nome)}</b> · <button type="button" class="btn testo" data-act="nome-computer">Cambia</button></p>`
    : `<label class="campo"><span>Come ti chiami?</span><input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" value="${esc(nome || '')}"></label>`}
    <button class="btn grande" type="submit">Inizia</button>
  </form>`;
}

function menuEntra(){
  return `<div class="pagina entra">${testa('Entra al tavolo')}<main class="contenuto stretto">
    <form class="pannello entra-modulo" data-form="codice">
      <p>Scrivi le cinque lettere che vedi sulla TV, oppure inquadra il QR con la fotocamera del telefono.</p>
      <input name="code" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" placeholder="ABCDE" aria-label="Codice del tavolo" required>
      <button class="btn grande" type="submit">Entra</button>
      <p class="errore" role="alert" hidden></p>
    </form></main></div>`;
}
function menuMazzo(){
  return `<div class="pagina mazzo">${testa('Il tuo mazzo')}<main class="contenuto">
    <p>Ognuno vede le carte come preferisce, sul proprio schermo. Si cambia quando si vuole, anche durante la partita.</p>
    <div class="scelta-mazzo">${deckPickerHTML()}</div>
    <p class="nota">Burraco e Scala 40 si giocano sempre con il mazzo francese.</p></main></div>`;
}
function menuCome(){
  const dom = [
    ['Ho un iPhone: posso usare la TV?', 'Sì, duplicando lo schermo con AirPlay: quel telefono diventa il tavolo e si gioca dagli altri.'],
    ['La TV non compare nell’elenco', 'TV e telefono devono essere sulla stessa rete Wi‑Fi; con Chrome su Android funziona meglio.'],
    ['Qualcuno è uscito durante la partita', 'Il suo posto resta: può rientrare con il codice.'],
    ['C’è denaro in gioco?', 'No, mai. Dove la tradizione usa una posta, qui ci sono gettoni di gioco senza valore: non si comprano e non si vincono.'],
  ];
  return `<div class="pagina come">${testa('Come funziona')}<main class="contenuto stretto">
    <p class="intro">Tavolata è un tavolo da gioco che si apre sul telefono. Niente account, niente da installare, niente denaro.</p>
    <h2>Tre modi di giocare</h2>
    <ul class="modi-lista">
      <li>${ICON.tv}<span><b>Con la TV</b>: chi apre il tavolo lo trasmette sulla TV. Gli altri inquadrano il QR. Sulla TV si vede il tavolo, sul telefono le tue carte.</span></li>
      <li>${ICON.specchio}<span><b>Ognuno dal suo telefono</b>: senza TV, ognuno vede il tavolo in piccolo e le sue carte. Funziona anche a distanza: basta mandare il codice o il link.</span></li>
      <li>${ICON.computer}<span><b>Contro il computer</b>: da solo, scegli quanti avversari e quanto sono bravi.</span></li>
    </ul>
    <h2>Il capotavola</h2><p>Chi apre il tavolo è il capotavola: sceglie il gioco e le regole, dà il via e decide se giocare ancora. Se lascia il tavolo, il ruolo passa a chi è entrato dopo.</p>
    <h2>Le tue carte restano tue</h2><p>La TV e gli altri telefoni non ricevono mai le tue carte: le vede solo il tuo telefono.</p>
    <h2>I giochi</h2><p>Classici: i giochi di carte di sempre. Giochi di Natale: per le feste, in tanti. Ogni gioco ha le sue regole complete, con le varianti da scegliere prima del via.</p>
    <h2>Domande</h2><dl class="parole">${dom.map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl>
    <div class="barra-scelte"><a class="btn" href="#/" data-nav>Inizia a giocare</a><button class="btn secondario" type="button" data-act="rivedi-aiuti">Rivedi i suggerimenti</button></div>
    <p class="nota" data-k="aiuti-ok" hidden>Fatto: i suggerimenti ricompaiono.</p>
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
