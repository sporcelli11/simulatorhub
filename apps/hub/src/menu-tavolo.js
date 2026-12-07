// Fogli del tavolo · tre finestre (<dialog class="dialogo">) che si aprono sopra il salotto, la partita e la fine senza
// cambiare rotta: il collegamento al tavolo resta aperto (00-direzione-creativa.md §5.2, 04-architettura §3.4, §3.12).
//   - menu «⋯» (#menu-tavolo, 08 S20): Regole, Invita, Conferma la carta, Quando tocca a te (Vibra · Silenzioso, solo
//     dove il telefono sa vibrare: turno.js), Il tuo mazzo, Lascia il tavolo, Interrompi (solo il capotavola, in
//     partita), «Ricollega la TV» solo con la TV e solo se la TV manca (table.tv 0);
//   - regole del gioco (#foglio-regole), con le varianti in uso al tavolo;
//   - conferma (#conferma): una domanda, un sì e un no;
//   - il nome (#foglio-nome): «Cambia» accanto al proprio nome (08 S16);
//   - come giocate (#foglio-modi): «Come giocate a …?» dal tocco su un gioco o da «Gioca» sulla sua scheda;
//   - cambia gioco (#foglio-giochi): il catalogo del modo, i giochi adatti in cima (08 S27);
//   - dal tavolo (09 §4): Invita (#foglio-invita: codice grande, QR, «Condividi il link»), Computer (#foglio-computer:
//     tre livelli, il conto dei posti), e per il capotavola le regole con le scelte in cima (#foglio-regole);
//   - le prese (#foglio-prese): a fine smazzata le carte prese da ognuno, per seme, e il contatore (prese.js);
//   - controlla la partita (#foglio-controlla): a partita finita le spunte del mazzo sigillato e le carte date
//     (controlla.js); nel menu «⋯» l'impronta del mazzo, in partita e alla fine.
// Le finestre stanno fuori da #app (il ridisegno del tavolo non le tocca). Solo HTML e apertura: i pulsanti hanno
// data-act e li gestisce main.js, come tutti gli altri.
import { gameInfo, giocabili } from '../../../games/catalog.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { deckPickerHTML, esc } from './cards.js';
import { ICON } from './icons.js';
import { regoleHTML, opzioniHTML, ritmoHTML, sostitutoHTML } from './regole.js';
import { conferma, silenzioso, suoni } from './store.js';
import { puoVibrare } from './turno.js';
import { MODI, cartaGioco, modoDelGioco } from './menu.js';
import { GAMES } from '../../../games/index.js';
import { qrSvg, postiTavolo, mancano } from './salotto.js';
import { dato, datiHTML, giocatori, durata, codice, stato, soloVoce } from './dati.js';
import { joinUrl } from './cast.js';
import { improntaCorta } from '../../../packages/engine/src/sigillo.js';
import { controllaHTML } from './controlla.js';

/** La finestra con quell'id (creata la prima volta, in fondo al body). */
function finestra(id, extra = ''){
  let d = document.getElementById(id);
  if (!d){
    d = document.createElement('dialog'); d.id = id; d.className = `dialogo foglio ${extra}`.trim();
    d.setAttribute('aria-labelledby', `${id}-titolo`);
    document.body.append(d);
  }
  return d;
}
// un foglio che si stava chiudendo (chiudiPiano) e si riapre resta aperto: via la classe, la chiusura non avviene
const apri = (d) => { d.classList.remove('chiude'); if (!d.open){ try { d.showModal(); } catch { d.setAttribute('open', ''); } } };
const chiudiX = `<form method="dialog" class="foglio-chiudi"><button class="btn icona" aria-label="Chiudi">${ICON.chiudi}</button></form>`;

/** Chiude tutti i fogli del tavolo (cambio di pagina). */
export function chiudiFogli(){
  for (const id of ['menu-tavolo', 'foglio-regole', 'conferma', 'foglio-nome', 'foglio-modi', 'foglio-giochi', 'foglio-invita', 'foglio-computer', 'foglio-lega', 'foglio-prese', 'foglio-controlla']){ const d = document.getElementById(id); if (d?.open) d.close(); }
}
export const aperto = (id) => !!document.getElementById(id)?.open;

// ---------- menu «⋯» ----------
const voce = (act, icon, testo, extra = '') => `<button type="button" class="voce" data-act="${act}" ${extra}>${ICON[icon] || ''}<span>${testo}</span></button>`;

/** Il codice del tuo posto (backlog 11): 4 cifre, solo tue e solo in partita (table.js lo manda solo a te). Da un
 *  altro telefono, con questo codice riprendi il posto mentre questo è scollegato. Le cifre una per una all'orecchio. */
export const codicePostoHTML = (c) => `<div class="voce-posto"><p class="voce-posto-riga"><span>Codice del posto</span>${dato({ valore: c, voce: [...String(c)].join(' '), classe: 'dato-codice' })}</p>
      <p class="nota">Se cambi telefono, con questo codice riprendi il posto.</p></div>`;

/** L'impronta del mazzo (mazzo sigillato, G13): le stesse 8 cifre su ogni telefono e sulla TV, dal «Via!». Le cifre
 *  una per una all'orecchio. */
export const improntaHTML = (imp) => `<div class="voce-posto voce-impronta"><p class="voce-posto-riga"><span>Impronta del mazzo</span>${dato({ valore: improntaCorta(imp), voce: [...improntaCorta(imp).replace(' ', '')].join(' '), classe: 'dato-codice' })}</p>
      <p class="nota">A fine partita controlli che il mazzo non è cambiato.</p></div>`;

/** ctx: { code, st (vista del tavolo), modo (tv · telefoni · computer), vibra (le prove lo fissano) } → html del menu.
 *  Niente TV fissa (08 R1). «Quando tocca a te» solo dove il telefono sa vibrare (puoVibrare in turno.js: non Safari
 *  su iPhone, DA VERIFICARE SU IPHONE, e non il computer): una scelta che non fa niente non si mostra. */
export function menuTavoloHTML({ code, st, modo, vibra = puoVibrare() }){
  const g = gameInfo(st?.table.game);
  const capo = !!st?.me?.capo, partita = st?.table.phase === 'partita';
  const uno = conferma() === 'uno', zitto = silenzioso(), conSuoni = suoni();
  // nel salotto c'è già il passo «Collega la TV» (S10): qui solo in partita e a fine partita (R1)
  const ricollega = modo === 'tv' && st && !(st.table.tv > 0) && st.table.phase !== 'salotto';
  // il titolo dice il gioco e il codice del tavolo, una volta sola: le voci sotto non li ripetono
  const titolo = g ? `${cartaGioco(g)}<span>${esc(g.name)}</span>` : '<span>Tavolo</span>';
  return `${chiudiX}<h2 id="menu-tavolo-titolo" class="titolo-tavolo">${titolo}${dato(codice(code))}</h2>
    <div class="voci">
      ${g ? voce('regole', 'regole', 'Regole') : ''}
      ${voce('condividi', 'condividi', 'Invita', `data-code="${code}"`)}
      <fieldset class="voce-conferma"><legend>Conferma la carta</legend>
        <div class="pillole" role="radiogroup" aria-label="Conferma la carta">
          <button type="button" class="pillola" role="radio" aria-checked="${uno}" data-act="conferma" data-val="uno">Un tocco</button>
          <button type="button" class="pillola" role="radio" aria-checked="${!uno}" data-act="conferma" data-val="due">Due tocchi</button></div>
        <p class="nota">${uno ? 'Un tocco gioca la carta, quando la mossa è una sola.' : 'Il primo tocco alza la carta, il secondo la gioca.'}</p></fieldset>
      <fieldset class="voce-conferma voce-suoni"><legend>Suoni</legend>
        <div class="pillole" role="radiogroup" aria-label="Suoni">
          <button type="button" class="pillola" role="radio" aria-checked="${conSuoni}" data-act="suoni" data-val="si">Sì</button>
          <button type="button" class="pillola" role="radio" aria-checked="${!conSuoni}" data-act="suoni" data-val="no">No</button></div></fieldset>
      ${vibra ? `<fieldset class="voce-conferma voce-turno"><legend>Quando tocca a te</legend>
        <div class="pillole" role="radiogroup" aria-label="Quando tocca a te">
          <button type="button" class="pillola" role="radio" aria-checked="${!zitto}" data-act="silenzioso" data-val="no">Vibra</button>
          <button type="button" class="pillola" role="radio" aria-checked="${zitto}" data-act="silenzioso" data-val="si">Silenzioso</button></div></fieldset>` : ''}
      <details class="voce-aperta" data-k="mt-mazzo"><summary>${ICON.carte}<span>Il tuo mazzo</span></summary><div class="scelta-mazzo">${deckPickerHTML()}</div></details>
      ${partita && st?.me?.codice ? codicePostoHTML(st.me.codice) : ''}
      ${st?.table.impronta && st.table.phase !== 'salotto' ? improntaHTML(st.table.impronta) : ''}
      ${st?.me ? voce('esci', 'esci', 'Lascia il tavolo') : ''}
      ${capo && partita ? voce('interrompi', 'ferma', 'Interrompi la partita') : ''}
      ${ricollega ? voce('cast', 'tv', 'Ricollega la TV') : ''}
    </div>`;
}
export function apriMenuTavolo(ctx){ const d = finestra('menu-tavolo', 'menu-tavolo'); d.innerHTML = menuTavoloHTML(ctx); apri(d); }
/** Ridisegna il menu se è aperto (cambio di mazzo, di conferma, della TV). */
export function aggiornaMenuTavolo(ctx){ const d = document.getElementById('menu-tavolo'); if (d?.open){ const det = d.querySelector('details')?.open; d.innerHTML = menuTavoloHTML(ctx); if (det) d.querySelector('details').open = true; } }

// ---------- regole ----------
/** Le scelte del capotavola in cima al foglio delle regole (08 S13), con il ritmo del tavolo e il computer al posto di chi manca in fondo (backlog 28, G13): si
 *  ridisegnano quando il tavolo cambia. */
const scelteHTML = (st) => `<section class="regole-scelte" aria-labelledby="regole-scelte-titolo"><h3 id="regole-scelte-titolo">Le vostre regole</h3>
  ${opzioniHTML(GAMES[st.table.game].rules, st.table.options, { seats: st.table.members.length })}${ritmoHTML(st.table.ritmo)}${GAMES[st.table.game]?.bot ? sostitutoHTML(!!st.table.sostituto) : ''}</section>`;
/** Il foglio delle regole del gioco id; opzioni: le varianti in uso al tavolo (null fuori dal tavolo). st: il tavolo,
 *  se a guardarlo è il capotavola nel salotto (con le scelte in cima). */
export function apriRegole(id, opzioni = null, st = null){
  const g = gameInfo(id);
  if (!g) return;
  const d = finestra('foglio-regole', 'foglio-regole');
  const scelte = st?.me?.capo && st.table.phase === 'salotto' && st.table.game === id;
  d.dataset.gioco = id;
  d.innerHTML = `${chiudiX}<h2 id="foglio-regole-titolo">Regole · ${esc(g.name)}</h2>${scelte ? scelteHTML(st) : ''}${regoleHTML(id, { pre: 'f', opzioni })}
    <form method="dialog" class="foglio-piede"><button class="bt vetro">${ICON.indietro}<span>Torna al tavolo</span></button></form>`;
  apri(d);
  d.scrollTop = 0;
}

// ---------- conferma ----------
let siFn = null, noFn = null;
/** { titolo, testo, si, no, onSi, onNo, tag } → apre la domanda. «No» e Esc chiudono; con onNo, chiudere senza il «sì»
 *  lo chiama (la richiesta di un posto, backlog 11: il telefono nuovo deve sapere il no). tag: chi ha aperto la domanda
 *  (chiudiConferma chiude solo la sua). */
export function chiediConferma({ titolo, testo, si = 'Sì', no = 'No', onSi, onNo = null, tag = '' }){
  const d = finestra('conferma', 'conferma');
  siFn = onSi; noFn = onNo;
  d.dataset.tag = tag;
  d.onclose = () => { const f = noFn; noFn = null; f?.(); };
  d.innerHTML = `<h2 id="conferma-titolo">${esc(titolo)}</h2>${(Array.isArray(testo) ? testo : [testo]).map((t) => `<p>${esc(t)}</p>`).join('')}
    <div class="barra-scelte"><button type="button" class="bt" data-act="conferma-si">${esc(si)}</button>
      <form method="dialog"><button class="bt vetro">${esc(no)}</button></form></div>`;
  apri(d);
}
/** Il «sì» della conferma: chiude e fa. */
export function confermato(){ const d = document.getElementById('conferma'); noFn = null; chiudiPiano(d); const f = siFn; siFn = null; f?.(); }
/** Chiude la domanda aperta da tag, senza «sì» né «no» (la richiesta non c'è più: risolta altrove o il posto è tornato). */
export function chiudiConferma(tag){
  const d = document.getElementById('conferma');
  if (!d?.open || d.dataset.tag !== tag) return;
  siFn = noFn = null; d.close();
}

// ---------- nome ----------
/** «Cambia» il nome (08 S16): il modulo data-form="rinomina" lo gestisce main.js. */
export function chiediNome(nome = ''){
  const d = finestra('foglio-nome', 'foglio-nome');
  d.innerHTML = `${chiudiX}<h2 id="foglio-nome-titolo">Il tuo nome</h2>
    <form class="modulo-nome" data-form="rinomina" novalidate>
      <label class="campo"><span>Come ti chiami?</span><input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" value="${esc(nome)}"></label>
      <button class="bt" type="submit">Salva</button>
      <p class="errore" role="alert" hidden></p></form>`;
  apri(d);
  d.querySelector('input')?.select();
}

// ---------- come giocate (Home ripensata del 07/12) ----------
/** «Come giocate a …?»: il tocco su un gioco di «Che gioco?» o «Gioca» sulla sua scheda. Quattro situazioni (MODI di
 *  menu.js) con una parola di spiegazione; quella dell'ultima volta per questo gioco è segnata «Ultima volta» (la prima
 *  volta, per la Tombola, «Consigliato» sulla TV: il tabellone). Contro il computer spento, con il motivo, nei giochi
 *  senza computer. scheda: il foglio si apre dalla scheda del gioco (non serve il collegamento «Come si gioca»). */
export function scegliModo(id, { scheda = false } = {}){
  const g = gameInfo(id);
  if (!g) return;
  const p = GAMES[id]?.rules.players, minimo = p ? (p.allowed ? Math.min(...p.allowed) : p.min) : 2;
  const ultimo = modoDelGioco(id), segnato = ultimo || (id === 'tombola' ? 'tv' : null);
  const d = finestra('foglio-modi', 'foglio-modi');
  const scelta = (m) => {
    const no = m.id === 'computer' && !g.computer;
    const segno = !no && m.id === segnato ? `<em class="modo-segno">${ultimo ? 'Ultima volta' : 'Consigliato'}</em>` : '';
    return `<button type="button" class="modo-scelta${m.id === segnato ? ' segnato' : ''}" data-act="modo-gioco" data-modo="${m.id}" data-id="${g.id}"${no ? ' disabled' : ''}>
      <span class="modo-tondo" data-modo="${m.id}">${ICON[m.icon]}</span><span class="modo-testo"><b>${m.nome}</b><small>${no ? `Da ${minimo} persone` : m.nota}</small></span>${segno}</button>`;
  };
  d.innerHTML = `${chiudiX}<h2 id="foglio-modi-titolo">Come giocate a ${esc(g.name)}?</h2>
    <div class="modi-scelta">${MODI.map(scelta).join('')}</div>
    ${scheda ? '' : `<p class="modi-piede"><a class="link" href="#/gioco/${g.id}" data-nav>${ICON.regole}Come si gioca</a></p>`}`;
  apri(d);
}

// ---------- cambia gioco (08 S27) ----------
/** Con p persone (i computer non contano): va, va con il computer (bot), o il motivo per cui no, con le parole del
 *  salotto («Manca 1 giocatore», «Siete troppi: si gioca in 4»). */
function adatto(id, p, computer){
  const rules = GAMES[id].rules, pl = rules.players;
  const ok = pl.allowed || Array.from({ length: pl.max - pl.min + 1 }, (_, i) => pl.min + i);
  if (computer || seatsAllowed(rules, p)) return { si: true };
  if (ok.some((k) => k > p) && GAMES[id].bot) return { si: true, bot: true };
  return { si: false, motivo: mancano(rules, p) };
}
/** Sotto il nome: «con il computer» (l'icona del computer e la parola) o il motivo per cui no (una frase). */
const notaRiga = (a) => (a.bot ? `<span class="gioco-riga-nota">${ICON.bot}<span>con il computer</span></span>`
  : a.motivo ? `<span class="gioco-riga-nota">${esc(a.motivo)}</span>` : '');
/** Il catalogo del modo per cambiare gioco: prima quelli che vanno, poi gli altri spenti con il motivo; in ogni gruppo
 *  i Classici prima del Natale. Contro il computer solo i giochi con il computer. ctx: { st, modo } → html. */
export function cambiaGiocoHTML({ st, modo }){
  const p = st.table.members.filter((m) => !m.bot).length;
  const computer = modo === 'computer';
  const lista = giocabili().filter((x) => x.id !== st.table.game && (!computer || x.computer))
    .sort((a, b) => (a.categoria === 'classici' ? 0 : 1) - (b.categoria === 'classici' ? 0 : 1))
    .map((x) => ({ x, a: adatto(x.id, p, computer) }));
  // la carta del gioco, il nome e le persone e i minuti come nel catalogo (solo per l'occhio: il nome del pulsante è
  // il gioco con la sua nota)
  const riga = ({ x, a }) => `<button type="button" class="gioco-riga${a.bot || a.motivo ? ' con-nota' : ''}" data-act="gioco" data-id="${x.id}" ${a.si ? '' : 'disabled'}>${cartaGioco(x)}<b>${esc(x.name)}</b>${datiHTML([giocatori(x), durata(x)], { classe: 'gioco-riga-dati', nascosta: true })}${notaRiga(a)}</button>`;
  const si = lista.filter((r) => r.a.si), no = lista.filter((r) => !r.a.si);
  return `${chiudiX}<h2 id="foglio-giochi-titolo">Cambia gioco</h2>
    <div class="scelta-gioco">${si.map(riga).join('')}</div>
    ${no.length ? `<h3>Altri giochi</h3><div class="scelta-gioco">${no.map(riga).join('')}</div>` : ''}`;
}
export function apriCambiaGioco(ctx){
  if (!ctx.st) return;
  const d = finestra('foglio-giochi', 'foglio-giochi');
  d.innerHTML = cambiaGiocoHTML(ctx);
  apri(d);
  d.scrollTop = 0;
}

// ---------- dal tavolo: Invita e Computer (09 §4) ----------
/** Invita (modo telefoni, «+» e «Invita»): il codice grande, il QR, il link da condividere. Il codice si vede grande e
 *  il lettore di schermo lo legge lettera per lettera (testo nascosto, come il codice della lega). */
export const invitaHTML = (code) => `${chiudiX}<h2 id="foglio-invita-titolo">Invita</h2>
    <div class="invita-corpo"><div class="invita-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(code))}</div>
      <p class="invita-codice"><b aria-hidden="true">${code}</b><span aria-hidden="true">${esc(location.host)}</span>${soloVoce(`Codice del tavolo: ${[...code].join(' ')}, su ${location.host}`)}</p></div>
    <button type="button" class="bt" data-act="condividi" data-code="${code}">${ICON.condividi}<span>Condividi il link</span></button>`;
/** Il testo dell'invito che parte con «Condividi il link» (main.js, condividi): basta toccare il link, niente da
 *  installare (01-voce-degli-utenti.md §6.1, voce 10; schema P27). nome: il gioco scelto, se c'è. */
export const testoInvito = (code, url, nome = '') => `${nome ? `Vieni a giocare a ${nome}` : `Vieni al tavolo ${code}`}: tocca il link, niente da installare. ${url}`;
export function apriInvita(code){
  const d = finestra('foglio-invita', 'foglio-invita');
  d.innerHTML = invitaHTML(code);
  apri(d);
}
/** Computer: un livello = un computer seduto in più. Il foglio resta aperto (per due computer due tocchi). */
export function computerHTML(st){
  const rules = GAMES[st.table.game]?.rules;
  const n = st.table.members.length;
  const pl = rules?.players, max = pl ? (pl.allowed ? Math.max(...pl.allowed) : pl.max) : n;
  const pieno = n >= max;
  // i posti: le persone e i computer seduti sui posti del tavolo, sempre con la parola («2 di 4 posti», mai «2 di 4»)
  const conta = dato({ ico: 'persone', valore: `${n} di ${postiTavolo(rules, n)} posti` });
  return `${chiudiX}<h2 id="foglio-computer-titolo">Computer</h2>
    <p class="computer-conta" role="status">${conta}</p>
    <div class="livelli">${[['facile', 'Facile'], ['normale', 'Normale'], ['bravo', 'Bravo']].map(([v, t]) => `<button type="button" class="bt vetro" data-act="bot" data-val="${v}" ${pieno ? 'disabled' : ''}>${ICON.bot}<span>${t}</span></button>`).join('')}</div>
    ${pieno ? `<p class="nota">${stato('pieno', { voce: 'Tavolo pieno' })}</p>` : ''}
    <form method="dialog" class="foglio-piede"><button class="bt"><span>Fatto</span></button></form>`;
}
export function apriComputer(ctx){
  if (!ctx.st?.table.game) return;
  const d = finestra('foglio-computer', 'foglio-computer');
  d.innerHTML = computerHTML(ctx.st);
  apri(d);
}
// ---------- «Controlla la partita» (mazzo sigillato, G13): i controlli li fa il telefono (controlla.js) ----------
export function apriControlla(st, calcola){
  if (!st?.prova) return;
  const d = finestra('foglio-controlla', 'foglio-controlla');
  let corpo;
  try { corpo = controllaHTML(st, calcola()); } catch { corpo = '<p class="nota">Questa partita non si riesce a controllare.</p>'; }
  d.innerHTML = `${chiudiX}<h2 id="foglio-controlla-titolo">Controlla la partita</h2>${corpo}
    <form method="dialog" class="foglio-piede"><button class="bt vetro">${ICON.indietro}<span>Torna al tavolo</span></button></form>`;
  d.dataset.impronta = st.table.impronta || '';
  apri(d);
}
// ---------- «Le prese» (backlog #7): il conto in chiaro a fine smazzata, html da ui.prese(st) del gioco ----------
let preseVista = '';
export function apriPrese(html){
  if (!html) return;
  const d = finestra('foglio-prese', 'foglio-prese');
  d.innerHTML = `${chiudiX}<h2 id="foglio-prese-titolo">Le prese</h2><div class="foglio-prese-corpo">${html}</div>
    <form method="dialog" class="foglio-piede"><button class="bt vetro">${ICON.indietro}<span>Torna al tavolo</span></button></form>`;
  preseVista = html;
  apri(d);
}
/** L'html senza lo stato delle pedine (spenta per chi è scollegato: solo per l'occhio, aria-hidden). */
function senzaStato(el){
  const c = el.cloneNode(true);
  for (const p of c.querySelectorAll('.pedina')) p.classList.remove('assente');
  return c.innerHTML;
}
/**
 * Il foglio aperto segue il tavolo: si chiude quando il conto non c'è più (le carte della smazzata dopo). Se cambia solo
 * chi è collegato, si accendono o si spengono le pedine al loro posto; se cambia il conto si rifà il corpo e basta. La
 * cornice («Chiudi», «Torna al tavolo») resta con il fuoco, e il foglio resta al punto in cui lo si leggeva.
 */
export function aggiornaPrese(html){
  const d = document.getElementById('foglio-prese');
  if (!d?.open) return;
  if (!html) return chiudiPiano(d);
  const corpo = d.querySelector('.foglio-prese-corpo');
  if (html === preseVista || !corpo) return;
  preseVista = html;
  const nuovo = document.createElement('div'); nuovo.innerHTML = html;
  const vecchie = corpo.querySelectorAll('.pedina'), nuove = nuovo.querySelectorAll('.pedina');
  if (vecchie.length === nuove.length && senzaStato(corpo) === senzaStato(nuovo)){
    vecchie.forEach((p, i) => { p.className = nuove[i].className; });
    return;
  }
  const su = d.scrollTop;
  corpo.replaceChildren(...nuovo.childNodes);
  d.scrollTop = su;
}

/** I fogli aperti seguono il tavolo: il conto del foglio Computer, le scelte delle regole del capotavola. */
export function aggiornaFogli(ctx){
  const st = ctx.st;
  if (!st) return;
  // il foglio dei controlli resta della sua partita: con la partita nuova si chiude
  const fc = document.getElementById('foglio-controlla');
  if (fc?.open && (!st.prova || fc.dataset.impronta !== (st.table.impronta || ''))) chiudiPiano(fc);
  const pc = document.getElementById('foglio-computer');
  if (pc?.open && st.table.game && st.me?.capo && st.table.phase === 'salotto') pc.innerHTML = computerHTML(st);
  else if (pc?.open) pc.close();
  const sc = document.querySelector('#foglio-regole[open] .regole-scelte');
  if (sc && st.me?.capo && st.table.phase === 'salotto' && st.table.game === sc.closest('dialog').dataset.gioco){
    const aperte = sc.querySelector('details')?.open;
    sc.outerHTML = scelteHTML(st);
    if (aperte) document.querySelector('#foglio-regole .regole-scelte details')?.setAttribute('open', '');
  }
}

// ---------- M6: il foglio scende chiudendo (13 §6: un solo comportamento per fogli, conferme e menu) ----------
/** Il tempo di un token in ms (0 se manca o con meno movimento). */
const tempo = (nome) => { try { const v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim(); const n = parseFloat(v); return Number.isFinite(n) ? (/ms$/.test(v) ? n : n * 1000) : 0; } catch { return 0; } };
/** Chiude un foglio con il movimento (classe .chiude, componenti.css: scende in --dur-base), poi davvero; con meno
 *  movimento (token a 0) chiude subito. Se nel frattempo il foglio si riapre (apri), resta aperto. */
export function chiudiPiano(d){
  if (!d?.open || d.classList.contains('chiude')) return;
  const ms = tempo('--dur-base');
  if (!ms){ d.close(); return; }
  let fatto = false;
  const fine = () => { if (fatto) return; fatto = true; if (!d.classList.contains('chiude')) return; d.classList.remove('chiude'); d.close(); };
  d.classList.add('chiude');
  d.addEventListener('animationend', (e) => { if (e.target === d) fine(); }, { once: true });
  setTimeout(fine, ms + 80);
}
