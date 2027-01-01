// Salotto · le pagine del telefono al tavolo prima e intorno alla partita, sul panno: nome, il tavolo (studio «Dove e
// contro chi» del 07/12: chi c'è, ogni posto vuoto con «Invita» o «Computer», «Dove si vede il tavolo», Regole, «Via!»;
// l'unico posto dove si prepara la partita, anche contro il computer), chi arriva
// a partita iniziata, chi aspetta di sedersi, tavolo non trovato. Più i pezzi in comune con la TV (elenco dei seduti,
// QR). Solo HTML: eventi in main.js. Testi (09 §2): icona + una o due parole, una sola riga di stato.
// Testi: docs/gaming-hub/redesign/04-architettura-navigazione.md §3.7-3.9, §3.16, con le correzioni di 00 §5.
// Ogni fase ha un comando di almeno 44 × 44 verso «⋯» o verso l'inizio (00 §5.3, criterio A-5).
import qrcode from 'qrcode-generator';
import { GAMES } from '../../../games/index.js';
import { giocabili } from '../../../games/catalog.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { passoDelGioco, passoDopo, secondi } from './foglio-voce.js';
import { regoleRitoccate, rigaRegolamento, scelteBase, TEMPO_NOMI } from './regole.js';
import { cartaGioco } from './menu.js';
import { segnoArgomento } from '../../../games/quiz/segni.js';
import { locandina, personaggio } from './locandine.js';
import { dato, persona, segnoPersona, stato, soloVoce, ritmoTavolo, coloreMembro, dentroPedina, sezioneHTML } from './dati.js';
export { sezioneHTML };
import { testoVisibile } from './frasi.js';
import { miaPedina } from './giocatore.js';
import { onAir } from './cast.js';
import { tavoloSolo } from './net.js';
import { siApre } from '../../../services/table/src/aperti.js';
import { puntoInfo } from './info.js';

export function qrSvg(text){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
const ruolo = (m, st) => (m.capo ? 'capotavola' : m.bot ? `computer${m.bot !== 'normale' ? ` · ${m.bot}` : ''}` : m.on ? '' : 'scollegato');
export const memberList = (st) => st.table.members.map((m, i) => `<li class="riga ${m.on ? '' : 'via'}" data-k="m${m.id}"><span class="pallino avatar g${coloreMembro(m, i)}" aria-hidden="true">${dentroPedina({ nome: m.name, bot: m.bot, animale: m.animale })}</span><span class="riga-nome">${esc(m.name)}${m.id === st.me?.id ? ' (tu)' : ''}</span>
  <small class="ruolo">${ruolo(m, st)}</small>${m.id === st.me?.id ? '<button class="btn testo" type="button" data-act="cambia-nome" aria-label="Cambia il tuo nome">Cambia</button>' : ''}${m.bot && st.me?.capo && st.table.phase === 'salotto' ? `<button class="btn testo" type="button" data-act="via-bot" data-id="${m.id}" aria-label="Togli ${esc(m.name)}">Togli</button>` : ''}</li>`).join('');

/** Chi diventa capotavola se l'attuale lascia: il primo umano collegato in elenco, altrimenti il primo (table.js). */
export const altroCapo = (st) => st.table.members.find((m) => !m.bot && !m.capo && m.on) || st.table.members.find((m) => !m.bot && !m.capo) || null;
/** «A Scopone si gioca in 4», «da 3 a 20»: dalla frase del motore se c'è (seatsPhrase), altrimenti calcolata. */
export function siGioca(rules){
  const p = rules.players;
  if (p.allowed){ const l = p.allowed.map(String); return `in ${l.length > 1 ? `${l.slice(0, -1).join(', ')} o ${l.at(-1)}` : l[0]}`; }
  return p.min === p.max ? `in ${p.min}` : `da ${p.min} a ${p.max}`;
}
/** Quanti giocatori mancano, in parole brevi (08 S12; anche nel foglio «Cambia gioco»): «Manca 1 giocatore»,
 *  «Mancano 2 giocatori», «Siete troppi: si gioca in 4». Vuoto se il numero va bene. */
export function mancano(rules, n){
  if (!rules || seatsAllowed(rules, n)) return '';
  const ok = rules.players.allowed || Array.from({ length: rules.players.max - rules.players.min + 1 }, (_, i) => rules.players.min + i);
  const prossimo = ok.find((k) => k > n);
  if (prossimo == null) return Math.max(...ok) === 1 ? 'Si gioca da soli' : `Siete troppi: si gioca ${siGioca(rules)}`;
  return prossimo - n === 1 ? 'Manca 1 giocatore' : `Mancano ${prossimo - n} giocatori`;
}

/** Tondo della barra in alto: solo icona, con aria-label. */
const tondoBt = (act, icon, label, extra = '') => `<button class="tondo tondo-barra" type="button" data-act="${act}" aria-label="${label}" ${extra}><span class="tondo-ico">${ICON[icon]}</span></button>`;
/** Tondo con l'etichetta sotto (Invita · Regole · Computer · Lega). segno: una parola sotto l'etichetta (regole non
 *  classiche: «cambiate»), mai solo un pallino (14-informazioni-come-entita.md: uno stato si dice con la parola). */
const tondo = (act, icon, testo, { extra = '', segno = '' } = {}) => `<button class="tondo" type="button" data-act="${act}" ${extra}><span class="tondo-ico">${ICON[icon]}</span><span>${testo}</span>${segno ? `<small class="tondo-nota">${segno}</small>` : ''}</button>`;
/** L'insegna del tavolo (22/12/2026): la scena del gioco, la stessa della sua scheda e della sua pagina, accompagna chi
 *  gioca fino al tavolo. Dentro ci sono la barra (uscita, codice, «⋯») e il nome; per il capotavola «Cambia» cambia gioco
 *  (08 S27), per gli altri c'è solo il nome. h: il livello del nome (dove la pagina ha già il suo titolo è un paragrafo). */
const insegna = (g, barra, { capo = false, h = 'h1' } = {}) => `<div class="insegna" data-gioco="${g.id}" data-k="insegna-${g.id}"><span class="insegna-scena" aria-hidden="true">${locandina(g.id)}</span>${barra}
    <div class="insegna-piede"><${h} class="insegna-nome">${g.name}</${h}>${capo ? `<button class="chip chip-gioco" type="button" data-act="cambia-gioco" aria-label="Cambia gioco: ${g.name}">${ICON.cambia}<span>Cambia</span></button>` : ''}</div></div>`;
/** Barra del tavolo sul telefono: uscita, il codice, menu «⋯». Il codice c'è con gli amici, per chi lo dice a voce
 *  (studio «Dove e contro chi», 1b; letto lettera per lettera); contro il computer niente codice. */
function testa(r, g, capo, { codice = false } = {}){
  const cod = codice && r.code ? `<span class="testa-codice"><b aria-hidden="true">${r.code}</b>${soloVoce(`Codice del tavolo: ${[...r.code].join(' ')}`)}</span>` : '';
  const barra = `<header class="salotto-testa">
    ${tondoBt('esci', 'indietro', 'Lascia il tavolo')}<span class="barra-vuoto"></span>${cod}${r.code && onAir(r.code) ? tondoBt('foglio-tv', 'tv', 'TV collegata: scollega') : ''}${tondoBt('menu-tavolo', 'altro', 'Menu del tavolo')}</header>`;
  return g ? insegna(g, barra, { capo }) : barra;
}

/** Quanti posti intorno al tavolo: il massimo del gioco se è piccolo (fino a 6), altrimenti chi c'è più uno (fino a 8). */
export function postiTavolo(rules, n){
  const p = rules?.players;
  if (!p) return Math.max(n, 2);
  const max = p.allowed ? Math.max(...p.allowed) : p.max;
  return max <= 6 ? Math.max(max, n) : Math.min(Math.max(n + 1, 4), 8);
}
/** Le pedine intorno all'ovale (09 §4): corona sul capotavola, la propria pedina apre «Cambia nome», i computer si
 *  tolgono toccandoli (capotavola), i posti liberi tratteggiati con il «+» invitano. Oltre 8 persone: 7 pedine e «+N».
 *  Sul bordo in basso della pedina una parola: «Cambia» sulla tua (si tocca, backlog #15), «Computer» sul computer (il
 *  robot è nella pedina, #13), «Scollegato» su chi ha perso il collegamento, con la pedina spenta (#6). La parola è solo
 *  per l'occhio: il nome della pedina la dice già al lettore di schermo. */
export function pedineHTML(st, { posti, code = '', coppie = null, scambio = null } = {}){
  const ms = st.table.members, me = st.me, capoVede = !!me?.capo && st.table.phase === 'salotto';
  // nei giochi a coppie in quattro (backlog 3): la tua coppia a sinistra (in alto e in basso), l'altra a destra; il
  // colore della pedina resta quello d'arrivo. scambio: { primo } mentre il capotavola scambia (tocca due pedine)
  const lati = coppie && ms.length === 4 ? latiCoppie(st, coppie) : null;
  const scambia = lati && capoVede ? scambio : null;
  const mostra = lati ? [lati.noi[0], lati.loro[0], lati.loro[1], lati.noi[1]].map((id) => ms.find((m) => m.id === id))
    : ms.length > 8 ? ms.slice(0, 7) : ms;
  const altri = ms.length - mostra.length;
  const vuoti = Math.max(0, Math.min(posti, 8) - mostra.length - (altri ? 1 : 0));
  const k = mostra.length + (altri ? 1 : 0) + vuoti;
  const dove = (i) => { const a = (-90 - 180 / k + (360 * i) / k) * Math.PI / 180; return `left:${(50 + 40 * Math.cos(a)).toFixed(1)}%;top:${(50 + 42 * Math.sin(a)).toFixed(1)}%`; };
  const nome = (m) => esc(m.name);
  const pedina = (m, i) => {
    const io = m.id === me?.id, via = !m.bot && !m.on, colore = coloreMembro(m, lati ? ms.indexOf(m) : i) - 1;
    const scelta = !!scambia && scambia.primo === m.id;
    const cls = `pedina-tondo g${(colore % 8) + 1}${io ? ' io' : ''}${m.bot ? ' bot' : ''}${via ? ' assente' : ''}${scelta ? ' scelta' : ''}`;
    const corona = m.capo ? `<span class="corona" aria-hidden="true">${ICON.corona}</span>` : '';
    const dentro = dentroPedina({ nome: m.name, bot: m.bot, animale: m.animale });
    const chi = `${io ? 'tu, ' : ''}${nome(m)}${m.capo ? ', capotavola' : ''}${m.bot ? `, computer ${m.bot}` : ''}${via ? ', scollegato' : ''}`;
    // mentre il capotavola scambia, ogni pedina (anche la sua e i computer) si sceglie: niente «Cambia», niente foglio
    const tondo = scambia ? `<button type="button" class="${cls}" data-act="coppia" data-id="${m.id}" aria-pressed="${scelta}" aria-label="Scambia ${io ? 'te' : nome(m)}${m.bot ? ' (computer)' : ''}">${corona}${dentro}</button>`
      : io ? `<button type="button" class="${cls}" data-act="cambia-nome" aria-label="Cambia nome: ${chi}">${corona}${dentro}<span class="pedina-segno segno-cambia" aria-hidden="true">Cambia</span></button>`
        // il computer (studio «Dove e contro chi»): toccandolo si apre il suo foglio, con il livello e «Togli»
        : m.bot && capoVede ? `<button type="button" class="${cls}" data-act="foglio-computer" data-id="${m.id}" aria-label="${nome(m)}, computer ${(LIVELLO[m.bot] || '').toLowerCase()}: cambia livello o togli">${corona}${dentro}</button>`
          : `<span class="${cls}" role="img" aria-label="${chi.charAt(0).toUpperCase()}${chi.slice(1)}">${corona}${dentro}</span>`;
    // il segno della persona (segnoPersona di dati.js): la stessa forma e lo stesso colore dei posti della partita e della TV
    const scritta = io ? '' : m.bot ? segnoPersona('bot', 'computer', { nascosto: true, classe: 'pedina-segno' })
      : via ? segnoPersona('assente', 'scollegato', { nascosto: true, classe: 'pedina-segno' }) : '';
    return `<li class="pedina ${via ? 'via' : ''}" data-k="m${m.id}" style="${dove(i)}">${tondo}${scritta}<span class="pedina-nome" aria-hidden="true">${nome(m)}</span></li>`;
  };
  return `<ul class="membri pedine${scambia ? ' scambia' : ''}">${mostra.map(pedina).join('')}
    ${altri ? `<li class="pedina altri" style="${dove(mostra.length)}"><span class="pedina-tondo" role="img" aria-label="e altri ${altri}">+${altri}</span></li>` : ''}
    ${Array.from({ length: vuoti }, (_, j) => `<li class="pedina vuota" data-k="v${j}" style="${dove(mostra.length + (altri ? 1 : 0) + j)}"><button type="button" class="pedina-tondo" data-act="invita" data-code="${code}" aria-label="Invita">${ICON.piu}</button></li>`).join('')}</ul>`;
}

/**
 * L'elenco di chi è al tavolo sul telefono (revisione UX del 06/12, scelta D3): una riga per persona, al posto dell'ovale.
 * Essere in elenco vuol dire essere seduti (nessuna parola: con 8 persone sarebbero 8 parole, oltre il tetto del tavolo,
 * 09 §2.5); gli stati che cambiano le cose hanno la loro parola: «Pronto» (lo segna chi è seduto), «Scollegato»,
 * «Computer», «Sta entrando» per chi è collegato e non ha ancora il nome (st.table.entrando). Capotavola con la corona.
 * La propria riga ha «Cambia». L'iniziale della pedina è un attributo (data-i, disegnata dal CSS): non è una parola da
 * leggere né da contare.
 * Studio «Dove e contro chi» (07/12): per il capotavola nel salotto ogni posto vuoto ha «Invita» (con gli amici) e
 * «Computer» (nei giochi che lo hanno: un computer al livello dell'ultima volta); contro il computer un posto vuoto
 * solo, con «Computer». Il computer seduto mostra il suo livello: toccandolo si cambia (foglio-computer), e «Togli».
 * Per gli altri i posti vuoti sono righe tratteggiate con il «+» che invita.
 * opts: { posti, code, contro: 'amici' | 'computer', livello: il livello dei computer nuovi }
 */
export function elencoPosti(st, { posti, code = '', contro = 'amici', livello = 'normale' } = {}){
  const ms = st.table.members, me = st.me, capoVede = !!me?.capo && st.table.phase === 'salotto';
  const entrando = Math.max(0, Number(st.table.entrando) || 0);
  const conBot = !!GAMES[st.table.game]?.bot;
  // oltre gli otto posti (Cucù, Tombola e Cavadduzzu arrivano a 20) il capotavola ha ancora un posto da riempire: prima
  // con otto persone «Invita» e «Computer» sparivano
  const massimo = GAMES[st.table.game]?.rules?.players?.max || 0;
  const tutti = Math.max(0, capoVede && ms.length + entrando >= 8 && ms.length + entrando < massimo ? 1 : Math.min(posti, 8) - ms.length - entrando);
  // il capotavola vede al più due posti vuoti con le scelte (uno contro il computer): quando ne riempie uno, compare il
  // prossimo; la riga di stato dice quanti mancano (il tetto del tavolo, 09 §2.5)
  const vuoti = capoVede ? Math.min(tutti, contro === 'computer' ? (conBot ? 1 : 0) : 2) : tutti;
  const riga = (m, i) => {
    const io = m.id === me?.id, via = !m.bot && !m.on;
    const dentro = m.bot ? ICON.bot : m.animale ? dentroPedina(m) : '';
    const iniziale = m.bot || m.animale ? '' : ` data-i="${esc((m.name[0] || '?').toUpperCase())}"`;
    const tondoCl = `pedina-tondo g${coloreMembro(m, i)}${m.bot ? ' bot' : ''}${via ? ' assente' : ''}`;
    const lv = LIVELLO[m.bot] || 'Normale';
    // la riga (ordine delle schermate, 09/12): a sinistra chi è (nome, sotto il ruolo in piccolo), a destra una sola
    // cosa. Per il capotavola il livello del computer è il chip che apre il suo foglio (livello e «Togli»): niente
    // «Togli» in più sulla riga; gli altri leggono «Computer»
    const ruolo = m.capo ? `<small class="posto-ruolo">${ICON.corona}<span>Capotavola</span></small>` : '';
    const segno = m.bot ? (capoVede ? `<button class="chip chip-livello" type="button" data-act="foglio-computer" data-id="${m.id}" aria-label="${lv}: livello di ${esc(m.name)}, computer. Cambia">${ICON.bot}<span>${lv}</span></button>` : segnoPersona('bot', 'computer', {}))
      : via ? segnoPersona('assente', 'scollegato', {}) : m.capo || !m.pronto ? '' : stato('pronto');
    const azione = io ? `<button class="btn testo" type="button" data-act="cambia-nome" aria-label="${st.table.anonimo ? 'Cambia il tuo animale' : 'Cambia il tuo nome'}">Cambia</button>` : '';
    return `<li class="posto-riga${io ? ' io' : ''}${via ? ' via' : ''}" data-k="m${m.id}"><span class="${tondoCl}"${iniziale} aria-hidden="true">${dentro}</span>
      <span class="posto-testo"><b class="posto-nome">${esc(m.name)}${io ? ' <span class="solo-voce">(tu)</span>' : ''}</b>${ruolo}</span>${segno}${azione}</li>`;
  };
  const inArrivo = Array.from({ length: entrando }, (_, j) => `<li class="posto-riga entrando" data-k="e${j}"><span class="pedina-tondo" aria-hidden="true">${ICON.altro}</span><span class="posto-testo"><b class="posto-nome"></b></span>${stato('sta-entrando')}</li>`).join('');
  // il posto vuoto del capotavola: le due strade per riempirlo, una accanto all'altra
  const scelte = () => `<span class="posto-vuoto-scelte">${contro !== 'computer' ? `<button type="button" class="bt vetro posto-invita" data-act="invita" data-code="${code}">${ICON.condividi}<span>Invita</span></button>` : ''}${conBot ? `<button type="button" class="bt vetro posto-computer" data-act="bot" data-val="${livello}">${ICON.bot}<span>Computer</span></button>` : ''}</span>`;
  const liberi = Array.from({ length: vuoti }, (_, j) => (capoVede
    ? `<li class="posto-riga libero con-scelte" data-k="v${j}"><span class="pedina-tondo" aria-hidden="true"></span>${soloVoce('Posto libero')}${scelte()}</li>`
    : `<li class="posto-riga libero" data-k="v${j}"><button type="button" class="pedina-tondo" data-act="invita" data-code="${code}" aria-label="Posto libero: invita">${ICON.piu}</button></li>`)).join('');
  return `<div class="elenco-posti" role="group" aria-label="Al tavolo: ${ms.length} ${ms.length === 1 ? 'persona' : 'persone'}"><ul class="membri posti-lista">${ms.map(riga).join('')}${inArrivo}${liberi}</ul></div>`;
}
/** Il livello del computer, come si scrive sul suo posto. */
const LIVELLO = { facile: 'Facile', normale: 'Normale', bravo: 'Esperto' };
/** «Dove si vede il tavolo» (studio «Dove e contro chi»): su questo telefono o sulla TV, per il capotavola nel salotto.
 *  «Collega la TV» prova subito a collegarla (main.js, dove); finché la TV non c'è la pillola è tratteggiata e un altro
 *  tocco riprova; con la TV collegata, «TV collegata» (scelta dell'utente del 17/12: prima «TV»). tv: la TV scelta; tvOk: una TV è collegata al tavolo. */
export function doveHTML({ tv = false, tvOk = false } = {}){
  const su = tv || tvOk, attesa = tv && !tvOk;
  return sezioneHTML('dove', 'Dove si vede il tavolo', `<div class="pillole" role="radiogroup" aria-labelledby="sz-dove">
      <button type="button" class="pillola" role="radio" aria-checked="${!su}" data-act="dove" data-val="telefono"><span class="ico-telefono" aria-hidden="true">${ICON.telefono}</span><span class="ico-computer" aria-hidden="true">${ICON.computer}</span><span class="nome-telefono">Questo telefono</span><span class="nome-computer">Questo computer</span></button>
      <button type="button" class="pillola${attesa ? ' da-collegare' : ''}" role="radio" aria-checked="${su}" data-act="dove" data-val="tv">${ICON.tv}<span>${tvOk ? 'TV collegata' : 'Collega la TV'}</span>${attesa ? soloVoce(': non collegata, tocca per collegarla') : ''}</button></div>`, { classe: 'dove-tavolo' });
}
/** «Chi può entrare» (aperti.js; docs/gaming-hub/stanze-pubbliche.md): solo chi è invitato, che è sempre la scelta di
 *  partenza, o anche chi è su Desco. Solo per il capotavola, e solo nei giochi che si possono aprire a tutti. */
export function chiEntraHTML(st){
  const si = !!st.table.aperto;
  if (!st.me?.capo || !(si || st.table.siApre)) return '';
  const pill = (v, nome) => `<button type="button" class="pillola" role="radio" aria-checked="${si === v}" data-act="aperto" data-val="${v ? 'si' : 'no'}"><span>${nome}</span></button>`;
  return sezioneHTML('chi-entra', 'Chi può entrare', `<div class="pillole" role="radiogroup" aria-labelledby="sz-chi-entra">${pill(false, 'Solo chi inviti')}${pill(true, 'Tutti')}</div>`,
    { nota: puntoInfo(NOTA_APERTO, { di: 'Chi può entrare' }), classe: 'dove-tavolo chi-entra' });
}
export const NOTA_APERTO = 'Con «Tutti» chi è su Desco vede questo tavolo e può sedersi. Ognuno si chiama come il suo animale e per ogni mossa c’è un tempo.';
/** Le due coppie viste da chi guarda (backlog 3): «Noi» è la coppia di chi guarda (se non è in una coppia, la prima),
 *  «Loro» l'altra. coppie: st.table.coppie del tavolo (table.js, coppieOf). → { noi: [id, id], loro: [id, id] } */
export function latiCoppie(st, coppie){
  const i = Math.max(0, coppie.findIndex((p) => p.includes(st.me?.id)));
  return { noi: coppie[i], loro: coppie[1 - i] };
}
/** Il centro dell'ovale nei giochi a coppie: «Noi» a sinistra e «Loro» a destra, sopra le loro pedine; tra le due, per
 *  il capotavola nel salotto, «Scambia» (si preme: poi due tocchi sulle pedine scambiano due posti, anche di un
 *  computer). Le coppie intere al lettore di schermo. */
function centroCoppie(st, coppie, scambio){
  const { noi, loro } = latiCoppie(st, coppie);
  const nomi = (p) => p.map((id) => st.table.members.find((m) => m.id === id)?.name || '').join(' e ');
  const capo = !!st.me?.capo && st.table.phase === 'salotto';
  const bt = capo ? `<button class="chip chip-scambia" type="button" data-act="scambia-coppie" aria-pressed="${!!scambio}">Scambia</button>` : '';
  return `<div class="ovale-coppie"><span class="coppia-etichetta" aria-hidden="true">Noi</span>${bt}<span class="coppia-etichetta" aria-hidden="true">Loro</span>${soloVoce(`Noi: ${nomi(noi)}. Loro: ${nomi(loro)}.`)}</div>`;
}

/** La scelta che conta di più in un gioco (regole, `vetrina`: l'argomento del Quiz), tutta in vista e per prima: un
 *  pulsante per valore, con il disegno e il nome. Prima era una riga fra le regole, un valore alla volta, e non si vedeva
 *  (Sergio, 1/1/2027: «andrebbero messe per categorie»). Con `vetrina: 'riga'` (la difficoltà) i valori stanno in una
 *  riga sola, sopra, senza disegni: così sui telefoni piccoli si vedono tutte e due le scelte. Solo per il capotavola; gli altri leggono la riga nelle regole. */
function argomentiHTML(b){
  const scelta = (x, i) => `<button type="button" class="argomento${i || b.riga ? '' : ' argomento-largo'}" role="radio" aria-checked="${x.scelta}" data-k="arg-${esc(x.v)}" data-opt="${esc(b.k)}" data-val="${esc(JSON.stringify(x.v))}">${b.riga ? '' : segnoArgomento(x.v)}<span class="argomento-nome">${esc(x.nome)}</span></button>`;
  return sezioneHTML(`vetrina-${b.k}`, esc(b.label), `<div class="scelte-rapide argomenti${b.riga ? ' argomenti-riga' : ''}" role="radiogroup" aria-labelledby="sz-vetrina-${esc(b.k)}">${b.vetrina.map(scelta).join('')}</div>`, { classe: 'sezione-argomenti' });
}

/** Il tetto di parole del tavolo sul telefono (09 §2.5). */
export const TETTO_TAVOLO = 20;
const contaParole = (testo) => String(testo).split(/\s+/).filter((t) => /\p{L}/u.test(t)).length;
/** Le parole del tavolo che contano per il tetto (09 §2.5): il testo che si vede (senza il testo per il lettore di
 *  schermo), i pezzi con almeno una lettera; non contano i nomi di chi è al tavolo, le iniziali delle pedine e i segni
 *  accanto al nome («Computer», «Scollegato», segnoPersona di dati.js): dicono chi siede, come il nome; e il codice
 *  del tavolo in alto (cinque lettere da dire a voce, non una parola); e le scelte della partita in vista (G18, 09/12:
 *  «Si gioca fino a 11 punti»: sono valori, come i numeri con l'icona); e i titoli delle sezioni («Giocatori»,
 *  «Regole», «Dove si vede il tavolo») e il nome del gioco nell'insegna: ordinano la schermata, non spiegano (09/12). html: un pezzo
 *  del tavolo; st: lo stato (i nomi). → numero */
export function paroleTavolo(html, st){
  let t = ` ${testoVisibile(String(html).replace(/<span class="nome-computer">[^<]*<\/span>/g, ' ').replace(/<span class="persona-segno[^"]*"[^>]*>[\s\S]*?<\/span><\/span>/g, ' ').replace(/<span class="testa-codice">[\s\S]*?<\/span><\/span>/g, ' ').replace(/<div class="scelte-rapide[^"]*"[\s\S]*?<\/div>/g, ' ').replace(/<h2 class="sezione-titolo"[^>]*>[\s\S]*?<\/h2>|<h1 class="insegna-nome">[^<]*<\/h1>/g, ' '))} `;
  const via = (x) => { if (x) t = t.replace(new RegExp(`(?<=\\s)${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s)`, 'g'), ' '); };
  for (const m of st.table.members){ via(esc(m.name)); via(esc((m.name[0] || '').toUpperCase())); }
  return contaParole(t);
}
/** «Siete in 5: giocate a…» (backlog #14): i giochi che vanno con chi è al tavolo adesso, al massimo max, nell'ordine
 *  del catalogo (Classici prima del Natale), senza quello scelto. I computer contano solo nei giochi che li hanno: negli
 *  altri il tavolo li toglie (table.js, «gioco»). parole: quante parole possono avere in tutto i nomi dei giochi (il
 *  tetto del tavolo); un nome che non ci sta lascia il posto al gioco dopo. → [voci del catalogo] */
export function giochiPerVoi(st, { max = 3, parole = Infinity } = {}){
  const ms = st.table.members, persone = ms.filter((m) => !m.bot).length;
  const out = [];
  for (const g of giocabili()){
    if (out.length >= max) break;
    // un gioco da soli non si propone a un tavolo: chi lo vuole lo sceglie
    if (g.solo || g.id === st.table.game || (st.table.anonimo && !siApre(g.id)) || !GAMES[g.id] || !seatsAllowed(GAMES[g.id].rules, GAMES[g.id].bot ? ms.length : persone)) continue;
    const w = contaParole(g.name);
    if (w > parole) continue;
    out.push(g); parole -= w;
  }
  return out;
}
/** Quando il gioco scelto non va con chi c'è (o il gioco non c'è ancora), solo per il capotavola: fino a tre giochi
 *  che vanno, come chip con la carta del gioco: un tocco e il tavolo cambia gioco. Il computer non si propone qui: è
 *  sul posto vuoto (studio «Dove e contro chi»). parole: quante ne restano sotto il tetto del tavolo (09 §2.5) senza le
 *  proposte; i giochi entrano finché i loro nomi ci stanno. «Oppure giocate a» solo per il lettore di schermo, per lo
 *  stesso tetto. */
function proposteHTML(st, parole = TETTO_TAVOLO){
  const giochi = giochiPerVoi(st, { parole });
  return giochi.length ? `<p class="proposte">${soloVoce('Oppure giocate a')}${giochi.map((x) => `<button type="button" class="chip chip-proposta" data-act="gioco" data-id="${x.id}">${cartaGioco(x)}<span>${x.name}</span></button>`).join('')}</p>` : '';
}

/** Il tavolo sul telefono (08 S10-S14, 09 §4; studio «Dove e contro chi» del 07/12, proposta 1): l'unico posto dove si
 *  prepara la partita, con gli amici o contro il computer.
 *  opts: { bars, modo: 'tv' | 'telefoni' (dove si vede il tavolo), contro: 'amici' | 'computer', livello (dei
 *  computer nuovi), lega, tondoLega, scambio }
 *  - Il capotavola: i posti (ogni posto vuoto con «Invita» o «Computer»), una riga di stato (quanti mancano, S12),
 *    «Dove si vede il tavolo» (questo telefono o la TV), Regole (S13: il foglio con le scelte), «Via!». Con gli amici il
 *    codice piccolo in alto; il QR e il link stanno nel foglio «Invita» e, sul computer largo, accanto ai posti
 *    (invito: il riquadro di menu-tavolo.js, invitaQuiHTML).
 *  - Gli altri: i posti, chi dà il via, «Sono pronto», Invita e Regole. */
export function lobbyHTML(r, st, g, { bars = '', modo = null, contro: controChiesto = 'amici', livello = 'normale', lega = '', tondoLega = false, scambio = null, invito = '' } = {}){
  // un tavolo da soli (G26, net.js tavoloSolo): come contro il computer, niente codice e niente «Invita»
  const contro = tavoloSolo(st) ? 'computer' : controChiesto;
  const capo = st.me.capo;
  const rules = g ? GAMES[g.id].rules : null;
  const n = st.table.members.length;
  const ok = rules && seatsAllowed(rules, n);
  const tvOk = (st.table.tv || 0) > 0;
  const conTv = modo === 'tv';
  const nomeCapo = st.table.members.find((m) => m.capo)?.name || 'Il capotavola';
  const manca = mancano(rules, n);
  const posti = postiTavolo(rules, n);
  const pochi = rules && (rules.players.allowed ? Math.max(...rules.players.allowed) : rules.players.max) <= 6;
  // al centro quanti sono seduti: con pochi posti «2 di 4 posti» (sempre con la parola, mai «2 di 4»), altrimenti le
  // persone e il numero (la sola icona che va con un numero nudo)
  const quanti = `${n}${pochi ? ` di ${posti} posti` : ''}`;
  // nei giochi a coppie in quattro (backlog 3) al centro le due coppie, «Noi» e «Loro», al posto di quanti sono seduti
  const coppie = st.table.coppie && n === 4 ? st.table.coppie : null;
  const scambia = coppie && capo ? scambio : null;
  const centro = coppie ? centroCoppie(st, coppie, scambia) : `<p class="ovale-centro" aria-hidden="true">${ICON.persone}<span>${quanti}</span></p>`;
  const ovale = `<section class="ovale${coppie ? ' a-coppie' : ''}" aria-label="Al tavolo: ${quanti}">${pedineHTML(st, { posti, code: r.code, coppie, scambio: scambia })}
    ${centro}</section>`;
  // l'elenco di chi c'è (scelta D3) sta al posto dell'ovale; nei giochi a coppie in quattro resta l'ovale con «Noi» e «Loro»
  const elenco = coppie ? ovale : elencoPosti(st, { posti, code: r.code, contro, livello });
  const pronto = !!st.table.members.find((m) => m.id === st.me?.id)?.pronto;
  const cambiate = rules && regoleRitoccate(rules, st.table.options);
  // lega: la riga «Partita della lega …» (leghe.js); tondoLega: il capotavola ha leghe e può scegliere per quale si gioca
  // ridondanze (07/12): «Invita» sta sui posti vuoti (il «+») e nel menu «⋯», non anche fra i tondi
  // L'ordine del tavolo (ordine delle schermate, 09/12): tre sezioni con il titolo, dalla domanda più importante alla
  // meno, e una sola azione principale in fondo. 1 «Giocatori»: chi siede e i posti vuoti (in alto a destra quanti
  // mancano). 2 «Regole della partita»: le scelte di base come righe «etichetta · valore» (il capotavola le tocca e
  // passano al valore dopo; gli altri le leggono), il ritmo, la lega e, in alto a destra, «Tutte le regole» (il foglio).
  // 3 «Dove si vede il tavolo» (solo il capotavola). Poi «Via!» (o «Sono pronto»).
  const rt = ritmoTavolo(st.table.ritmo);
  const base = g ? scelteBase(rules, st.table.options, { seats: n }) : [];
  const voce = (b) => (capo
    ? `<button type="button" class="voce-regola" data-k="sr-${esc(b.k)}" data-opt="${esc(b.k)}" data-val="${esc(JSON.stringify(b.prossimo))}" aria-label="${esc(b.label)} ${esc(b.nome)}. Tocca per cambiare"><span class="voce-etichetta">${esc(b.label)}</span><span class="voce-valore">${esc(b.nome)}</span><span class="voce-segno" aria-hidden="true">${ICON.cambia}</span></button>`
    : `<p class="voce-regola ferma" data-k="sr-${esc(b.k)}"><span class="voce-etichetta">${esc(b.label)}</span><span class="voce-valore">${esc(b.nome)}</span></p>`);
  // il modo di giocare con un nome («Di casa», «Il Morto»): la prima riga, con una frase che dice che cosa cambia
  const reg = g ? rigaRegolamento(rules, st.table.options) : null;
  const corpoModo = reg ? `<span class="voce-etichetta">Si gioca<small class="voce-frase">${esc(reg.frase)}</small></span><span class="voce-valore">${esc(reg.nome)}</span>` : '';
  const rigaModo = !reg ? '' : capo
    ? `<button type="button" class="voce-regola voce-modo" data-k="sr-regolamento" data-act="regolamento" data-val="${esc(reg.prossimo)}" aria-label="Si gioca: ${esc(reg.nome)}. ${esc(reg.frase)} Tocca per cambiare">${corpoModo}<span class="voce-segno" aria-hidden="true">${ICON.cambia}</span></button>`
    : `<p class="voce-regola voce-modo ferma" data-k="sr-regolamento">${corpoModo}</p>`;
  // la Tombola: ogni quanti secondi esce un numero (un tocco passa al valore dopo) e la voce (foglio-voce.js)
  const passo = g && passoDelGioco(g.id);
  const righePasso = !passo ? '' : capo
    ? `<button type="button" class="voce-regola" data-k="sr-passo" data-act="voce-passo" data-val="${passoDopo(passo, st.table.passo)}" aria-label="Un numero ogni ${secondi(st.table.passo)}. Tocca per cambiare"><span class="voce-etichetta">Un numero ogni</span><span class="voce-valore">${secondi(st.table.passo)}</span><span class="voce-segno" aria-hidden="true">${ICON.cambia}</span></button>
      <button type="button" class="voce-regola" data-k="sr-voce" data-act="foglio-voce" aria-haspopup="dialog"><span class="voce-etichetta">Voce e ritmo</span><span class="voce-valore">${st.table.audio?.voce === false ? 'Voce spenta' : 'Voce accesa'}</span><span class="voce-segno" aria-hidden="true">${ICON.suono}</span></button>`
    : `<p class="voce-regola ferma" data-k="sr-passo"><span class="voce-etichetta">Un numero ogni</span><span class="voce-valore">${secondi(st.table.passo)}</span></p>`;
  const righeRegole = `${rigaModo}${base.filter((b) => !(capo && b.vetrina)).map(voce).join('')}${righePasso}${rt ? `<p class="voce-regola ferma"><span class="voce-etichetta">Ritmo</span><span class="voce-valore">Calmo</span></p>` : ''}${st.table.tempo && GAMES[st.table.game]?.bot ? `<p class="voce-regola ferma"><span class="voce-etichetta">Tempo per mossa</span><span class="voce-valore">${TEMPO_NOMI[st.table.tempo] || ''}</span></p>` : ''}`;
  const legaBt = capo && (tondoLega || st.table.lega) ? `<button type="button" class="voce-regola" data-act="lega-tavolo"><span class="voce-etichetta">Lega</span><span class="voce-valore">${st.table.lega ? 'Sì' : 'Nessuna'}</span><span class="voce-segno" aria-hidden="true">${ICON.coppa}</span></button>` : '';
  const regole = !g ? '' : sezioneHTML('regole', 'Regole',
    `${righeRegole ? `<div class="scelte-rapide voci-regole" role="group" aria-label="La partita">${righeRegole}</div>` : ''}${lega}${legaBt}`,
    { nota: cambiate ? 'cambiate' : '', azione: `<button class="btn testo sezione-azione" type="button" data-act="${capo ? 'regole-tavolo' : 'regole'}" aria-label="Tutte le regole">Tutte</button>` });
  const vetrina = capo ? base.filter((b) => b.vetrina).sort((x, y) => y.riga - x.riga).map(argomentiHTML).join('') : '';
  const giocatori = (nota, dopo = '') => sezioneHTML('giocatori', 'Giocatori', `${elenco}${dopo}`, { nota, classe: 'sezione-tavolo' });
  if (!capo){
    const frase = !g ? `${esc(nomeCapo)} sceglie il gioco` : ok ? `${esc(nomeCapo)} dà il via alla partita.` : `${esc(nomeCapo)} prepara il tavolo`;
    const prontoBt = g && ok ? `<button class="bt pronto-bt" type="button" data-act="pronto" data-val="${pronto ? 'no' : 'si'}" aria-pressed="${pronto}">${ICON.spunta}<span>Sono pronto</span></button>` : '';
    return `<div class="salotto salotto-tavolo">${bars}${testa(r, g, false)}
      <div class="colonna-tavolo">${giocatori(manca)}</div>
      ${regole}
      <div class="azione-schermo"><p class="stato" role="status">${frase}</p>${prontoBt}</div>
    </div>`;
  }
  const codice = contro !== 'computer';
  const dove = doveHTML({ tv: conTv, tvOk });
  // sfida del giorno (G14): gioco, regole e computer sono quelli di tutti. Niente posti da riempire, niente scelte:
  // il titolo, chi gioca, dove si vede, le regole da leggere e il via
  if (st.table.sfida){
    return `<div class="salotto salotto-tavolo salotto-sfida">${bars}${testa(r, g, true, { codice: false })}
      <h1 class="titolo-schermo sfida-titolo">${ICON.medaglia}<span>Sfida del giorno</span></h1>
      <p class="stato" role="status">Tutti ricevono le stesse carte. Per la classifica conta solo la prima partita di oggi.</p>
      ${dove}
      <div class="tondi">${tondo('regole', 'regole', 'Regole')}</div>
      <button class="bt rosso via-bt" type="button" data-act="via">${ICON.gioca}<span>Via!</span></button>
    </div>`;
  }
  // le proposte (backlog #14) entrano nelle parole che il resto del tavolo lascia libere (09 §2.5); le barre della
  // rete sono un avviso che passa e non tolgono le proposte
  const conProposte = (corpo) => `<div class="salotto salotto-tavolo">${bars}${corpo(proposteHTML(st, TETTO_TAVOLO - paroleTavolo(corpo(''), st)))}</div>`;
  if (!g) return conProposte((proposte) => `${testa(r, null, true, { codice })}${giocatori('', lega)}<h1 class="titolo-schermo">Scegli il gioco</h1>
    <button class="bt" type="button" data-act="cambia-gioco">${ICON.cambia}<span>Scegli il gioco</span></button>${proposte}`);
  // in alto a destra della sezione «Giocatori» quanti mancano; mentre scambia le coppie, l'unica cosa da fare
  const nota = scambia ? `<span id="via-perche"><span class="nota-scambia">${scambia.primo ? 'Tocca l’altro posto' : 'Tocca due posti'}</span></span>` : manca ? `<span id="via-perche">${manca}</span>` : '';
  const corpo = (proposte) => `${testa(r, g, true, { codice })}${vetrina}
    <div class="colonna-tavolo">${giocatori(nota, proposte)}${contro === 'computer' ? '' : invito}</div>
    ${regole}
    ${contro === 'computer' ? '' : chiEntraHTML(st)}
    ${dove}
    <div class="azione-schermo"><button class="bt rosso via-bt" type="button" data-act="via" ${ok ? '' : 'disabled'} ${ok || !manca ? '' : 'aria-describedby="via-perche"'}>${ICON.gioca}<span>Via!</span></button></div>
  `;
  return ok ? `<div class="salotto salotto-tavolo">${bars}${corpo('')}</div>` : conProposte(corpo);
}

/** I nomi con un tocco (backlog #15, P27 e P32: il primo nome non si scrive per forza con la tastiera). Se il nome c'è
 *  già al tavolo, il tavolo aggiunge un numero («Nonna 2», table.js nomeLibero). */
export const NOMI_PRONTI = Object.freeze(['Nonna', 'Nonno', 'Mamma', 'Papà', 'Zia', 'Zio', 'Ospite']);
/** Chi c'è già al tavolo, prima del nome (scelta D6, Ospite A): le pedine dei seduti, i posti che restano tratteggiati e
 *  «2 su 4 posti» (con la parola, mai «2 su 4»). Vuota se al tavolo non c'è nessuno. */
function anteprimaTavolo(st, g){
  const ms = st.table.members;
  if (!ms.length) return '';
  const posti = g && GAMES[g.id] ? postiTavolo(GAMES[g.id].rules, ms.length) : 0;
  const mostra = ms.slice(0, 6);
  const vuoti = posti ? Math.max(0, Math.min(posti, 6) - mostra.length) : 0;
  return `<ul class="anteprima-tavolo" aria-label="Chi c’è già al tavolo">${mostra.map((m, i) => `<li class="pedina-tondo g${coloreMembro(m, i)}${m.bot ? ' bot' : ''}"${m.bot || m.animale ? '' : ` data-i="${esc((m.name[0] || '?').toUpperCase())}"`} role="img" aria-label="${esc(m.name)}">${m.bot || m.animale ? dentroPedina(m) : ''}</li>`).join('')}${Array.from({ length: vuoti }, () => '<li class="pedina-tondo vuota" aria-hidden="true"></li>').join('')}</ul>${posti ? `<p class="anteprima-conta">${ms.length} su ${posti} posti</p>` : ''}`;
}

/** Nome (04 §3.7): chi apre il tavolo e chi entra. g: il gioco (scelto o in arrivo). Sopra il campo i nomi pronti:
 *  un tocco e ti siedi con quel nome (main.js, data-act="nome-pronto"). */
export function nomeHTML(r, st, g, { bars = '', apre = false, error = '', animale = null, colore = 0 } = {}){
  const i = st.table.members.findIndex((m) => m.capo), capo = st.table.members[i];
  // una riga sola (09 §2): chi apre sarà capotavola (la prima volta la frase, con la corona); chi entra vede, nella
  // sezione «Al tavolo», di chi è il tavolo: la sua pedina e il segno «capotavola» (il colore è quello dell'ovale)
  const frase = apre ? `${ICON.corona}<span>Sarai il capotavola</span>` : capo ? `${persona({ nome: capo.name, colore: coloreMembro(capo, i), animale: capo.animale, capo: true })}` : 'Le tue carte le vedi solo tu.';
  const indietro = `<header class="salotto-testa"><a class="tondo tondo-barra" href="#/" aria-label="Torna all’inizio"><span class="tondo-ico">${ICON.indietro}</span></a></header>`;
  return `<div class="salotto pagina-nome">${bars}
    ${g ? insegna(g, indietro, { h: 'p' }) : indietro}
    <form class="centro-modulo modulo-nome${apre ? '' : ' con-tavolo'}" data-form="nome" novalidate>
      <h1 class="titolo-schermo">Come ti chiami?</h1>
      ${apre ? `<p class="nota con-segni">${frase}</p>` : sezioneHTML('nome-tavolo', 'Al tavolo', `<p class="nota con-segni">${frase}</p>${anteprimaTavolo(st, g)}`)}
      ${sezioneHTML('nome-chi', 'Chi sei', `<div class="nomi-pronti" role="group" aria-label="Nomi pronti">${NOMI_PRONTI.map((n) => `<button class="chip" type="button" data-act="nome-pronto" data-nome="${n}">${n}</button>`).join('')}</div>
      <input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" aria-label="Il tuo nome" required>
      ${animale ? `<p class="riga-animale">${miaPedina({ animale, colore })}<button class="btn testo" type="button" data-act="scegli-animale">Cambia animale</button></p>` : ''}`)}
      <div class="azione-schermo"><button class="bt" type="submit">${ICON.entra}<span>Siediti</span></button></div>
      <p class="errore" role="alert" ${error ? '' : 'hidden'}>${esc(error)}</p></form></div>`;
}

/** Chi entra con il link a un tavolo aperto a tutti: niente nome da scrivere, ci si siede con il proprio animale. */
export function sieditiHTML(r, st, g, { bars = '', animale, colore = 0 } = {}){
  const indietro = `<header class="salotto-testa"><a class="tondo tondo-barra" href="#/" aria-label="Torna all’inizio"><span class="tondo-ico">${ICON.indietro}</span></a></header>`;
  return `<div class="salotto pagina-nome">${bars}
    ${g ? insegna(g, indietro, { h: 'p' }) : indietro}
    <div class="centro-modulo modulo-nome con-tavolo">
      <h1 class="titolo-schermo">Siediti al tavolo</h1>
      ${sezioneHTML('nome-tavolo', 'Al tavolo', anteprimaTavolo(st, g))}
      ${sezioneHTML('nome-chi', 'Chi sei', `<p class="riga-animale">${miaPedina({ animale, colore })}<button class="btn testo" type="button" data-act="scegli-animale">Cambia animale</button></p>
      <p class="nota">A questo tavolo ognuno si chiama come il suo animale.</p>`)}
      <div class="azione-schermo"><button class="bt" type="button" data-act="siediti-animale">${ICON.entra}<span>Siediti</span></button></div></div></div>`;
}

/** I posti che un telefono nuovo può riprendere (backlog 11): delle persone sedute alla partita in corso e scollegate,
 *  con il colore d'arrivo. st: la vista di chi non è al tavolo (come la TV). → [{ id, nome, colore }] */
export const postiDaRiprendere = (st) => (st.table.phase !== 'partita' || st.table.anonimo ? [] : st.table.members.map((m, i) => ({ m, i }))
  .filter(({ m }) => !m.bot && !m.on && m.seat != null).map(({ m, i }) => ({ id: m.id, nome: m.name, colore: coloreMembro(m, i), animale: m.animale })));
/** «Eri seduto qui?» (backlog 11, P10): i posti scollegati da toccare (la richiesta va al capotavola) e il codice del
 *  posto (4 cifre, nel menu «⋯» del telefono di prima). attesa: la richiesta è partita, decide il capotavola. */
function riprendiHTML(st, posti, attesa){
  const capo = st.table.members.find((m) => m.capo);
  if (attesa) return `<section class="riprendi" aria-labelledby="riprendi-titolo"><h2 id="riprendi-titolo" class="riprendi-titolo">Eri già a questo tavolo?</h2>
    <p class="nota con-segni" role="status">${stato('attesa')}<span>${capo ? `Decide ${esc(capo.name)}` : 'Decide il capotavola'}</span></p></section>`;
  // al tavolo aperto a tutti il posto si riprende solo con il suo codice: tra sconosciuti non si chiede quello di un altro
  const assente = st.table.anonimo && st.table.phase === 'partita' && st.table.members.some((m) => !m.bot && !m.on && m.seat != null);
  if (!posti.length && !assente) return '';
  return `<section class="riprendi" aria-labelledby="riprendi-titolo"><h2 id="riprendi-titolo" class="riprendi-titolo">Eri già a questo tavolo?</h2>
    ${!posti.length ? '' : `<div class="riprendi-posti">${posti.map((p) => `<button type="button" class="riprendi-posto" data-act="riprendi" data-id="${p.id}" data-k="r${p.id}">${persona({ nome: p.nome, colore: p.colore, animale: p.animale, assente: true })}</button>`).join('')}</div>`}
    <form class="riprendi-codice" data-form="codice-posto" novalidate><label class="campo"><span>Codice del posto</span>
      <input name="codice" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>
      <button class="bt vetro" type="submit">${ICON.entra}<span>Riprendi</span></button><p class="errore" role="alert" hidden></p></form></section>`;
}

/** Chi arriva a partita iniziata (00 §5.3, P4; 04 §3.16). nome: il nome salvato (se manca, lo si chiede qui).
 *  Una sola uscita, «Torna all'inizio» (08 S17, R11). Se un posto è scollegato, prima del nome «Eri seduto qui?»
 *  (riprendiHTML): attesa, la richiesta di questo telefono che aspetta il capotavola. */
export function iniziataHTML(r, st, g, { bars = '', nome = '', attesa = false } = {}){
  return `<div class="salotto pagina-attesa">${bars}
    ${g ? insegna(g, '', { h: 'p' }) : ''}
    <div class="centro-modulo"><h1 class="titolo-schermo">Partita in corso</h1>
      <p class="nota con-segni">${ICON.clessidra}<span>Entrerai alla prossima partita. Tieni aperta questa pagina.</span></p>
      ${riprendiHTML(st, postiDaRiprendere(st), attesa)}
      ${nome ? `<p class="nota chi-sei"><span class="chi-sei-parola">Entri come</span>${persona({ nome, colore: st.table.members.length + 1, io: true })}${st.table.anonimo ? '' : '<button class="btn testo" type="button" data-act="cambia-nome" aria-label="Cambia il tuo nome">Cambia</button>'}</p>` : `<form class="modulo-nome" data-form="nome" novalidate><label class="campo"><span>Intanto scrivi il tuo nome</span>
        <input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" required></label><button class="bt" type="submit">${ICON.entra}<span>Aspetta qui</span></button><p class="errore" role="alert" hidden></p></form>`}
      ${g ? `<button class="bt vetro" type="button" data-act="regole" aria-label="Regole di ${g.name}">${ICON.regole}<span>Regole</span></button>` : ''}
      <a class="btn testo" href="#/">Torna all’inizio</a></div></div>`;
}

/** Al tavolo ma senza posto: arrivato a partita finita, si siede alla prossima (server nuovo, PL-C). */
export function aspettaHTML(r, st, g, { bars = '' } = {}){
  return `<div class="salotto pagina-attesa">${bars}${testa(r, g, false)}
    <section class="ovale" aria-label="Al tavolo: ${st.table.members.length}">${pedineHTML(st, { posti: Math.min(st.table.members.length, 8) })}</section>
    <p class="stato" role="status">${ICON.clessidra}<span>Entrerai alla prossima partita.</span></p>
    ${g ? `<div class="tondi">${tondo('regole', 'regole', 'Regole')}</div>` : ''}</div>`;
}

/** Tavolo non trovato (04 §3.16): solo dopo un 404 vero del tavolo (net.js). Sulla TV niente «Riscrivi il codice»,
 *  che porta a sedersi come giocatore: si torna all'inizio. Il codice come dato, letto lettera per lettera. */
export const goneHTML = (code, { tv = false, chiuso = '' } = {}) => chiuso ? `<div class="salotto pagina-attesa"><div class="centro-modulo"><span class="perso" aria-hidden="true">${personaggio('asinello')}</span><h1 class="titolo-schermo">Il tavolo è chiuso</h1>
  <p class="nota">${chiuso.replace(/[<>&]/g, '')}</p>
  <a class="bt" href="#/">${ICON.indietro}<span>Torna all’inizio</span></a></div></div>` : `<div class="salotto pagina-attesa"><div class="centro-modulo"><span class="perso" aria-hidden="true">${personaggio('asinello')}</span><h1 class="titolo-schermo">Tavolo non trovato</h1>
  <p class="nota">Non c’è nessun tavolo con il codice ${dato({ valore: code, voce: [...String(code)].join(' '), classe: 'dato-codice' })}.</p>
  ${tv ? `<a class="bt" href="#/">${ICON.indietro}<span>Torna all’inizio</span></a>` : `<a class="bt" href="#/entra">${ICON.entra}<span>Riscrivi il codice</span></a><a class="btn testo" href="#/">Torna all’inizio</a>`}</div></div>`;

