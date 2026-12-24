// Informazioni come entità (docs/gaming-hub/redesign/14-informazioni-come-entita.md): i pezzi comuni che disegnano i
// dati delle cose di Desco (persona, gioco, lega, partita, evento, tempo, stato). Ogni dato ha UNA funzione che lo
// disegna; la parola o il valore restano sempre visibili, l'icona li accompagna; la frase intera va al lettore di
// schermo (testo nascosto .solo-voce, mai aria-label su span o p). Solo HTML, niente DOM: lo usano pagine e prove.
//   dato() e datiHTML()  icona + valore breve, in fila (al massimo 3 coppie per voce di elenco)
//   persona()            pedina con l'iniziale + nome scritto + segni con la parola (capotavola, ospite, computer…)
//   stato()              etichetta di stato: 1-2 parole, sempre lo stesso colore, mai solo un colore o un pallino
//   eventoHTML()         una riga dello storico: resta una frase, un'icona di categoria davanti (3 categorie al massimo)
// (.storia e non .evento: .evento è il segno nascosto delle scene in partita.css.)
// Le etichette non si toccano: niente focus, niente spessore, niente anello d'oro (quello è dei .chip, le scelte).
// I conti dal vivo della partita restano conta() di frasi.js.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { animaleSVG } from './animali.js';
import { scadenza, inizioLega, quando, quandoVoce, minuti, minutiVoce, FUSO } from './formati.js';

/** Testo letto solo dal lettore di schermo (testo semplice). */
export const soloVoce = (t) => (t ? `<span class="solo-voce">${esc(t)}</span>` : '');

// ---------- (a) dati: icona + valore ----------
/**
 * Un dato: { ico, valore, voce, classe }. valore: breve e sempre visibile (testo semplice). ico: una chiave di icons.js
 * (facoltativa). voce: la frase intera, se il valore breve non basta a chi non vede («2-4» → «da 2 a 4 giocatori»,
 * «ven 18 dic» → «venerdì 18 dicembre»): allora il valore è nascosto al lettore e si legge la voce.
 * Icona + solo numero vale soltanto per persone e orologio (CON_NUMERO in icons.js): con le altre icone il valore ha
 * una parola («5 iscritti», «3 punti»).
 */
export function dato({ ico = '', valore, voce = '', classe = '' }){
  const v = esc(String(valore ?? ''));
  const testo = voce && voce !== String(valore) ? `<span aria-hidden="true">${v}</span>${soloVoce(voce)}` : `<span>${v}</span>`;
  return `<span class="dato${classe ? ` ${classe}` : ''}">${ico && ICON[ico] ? ICON[ico] : ''}${testo}</span>`;
}
/**
 * Una fila di dati, sempre gli stessi e nello stesso ordine in ogni voce di un elenco (al massimo 3). I valori falsi si
 * saltano. nascosta: la fila è solo per l'occhio perché la frase intera sta già nel nome del contenitore (la scheda
 * del catalogo, un collegamento con aria-label). tag: 'span' (dentro una riga), 'p', oppure 'ul' (ogni dato in un li).
 */
export function datiHTML(lista, { classe = '', nascosta = false, tag = 'span' } = {}){
  const d = (lista || []).filter(Boolean).map((x) => dato(nascosta ? { ...x, voce: '' } : x));
  if (!d.length) return '';
  const dentro = tag === 'ul' ? d.map((x) => `<li>${x}</li>`).join('') : d.join('');
  return `<${tag} class="dati-riga${classe ? ` ${classe}` : ''}"${nascosta ? ' aria-hidden="true"' : ''}>${dentro}</${tag}>`;
}

// I dati delle cose, uno per funzione: { ico, valore, voce } da passare a dato() o datiHTML().
/** Giocatori in parole: «2, 3 o 4 giocatori», «4 giocatori a coppie», «2 o 4 giocatori (in 4 a coppie)». */
export function giocatoriTesto(g){
  if (g.giocatori === '4 in coppia') return '4 giocatori a coppie';
  if (/ in coppia$/.test(g.giocatori)) return `${g.giocatori.replace(/ in coppia$/, '')} giocatori (in 4 a coppie)`;
  return g.giocatori === '1' ? '1 giocatore' : `${g.giocatori} giocatori`;
}
/** Giocatori in cifre, come sulle scatole dei giochi: «2-4», «2 o 4», «4», «2-30». */
export function giocatoriCifre(g){
  const t = String(g.giocatori).replace(/ in coppia$/, '');
  const da = t.match(/^da (\d+) a (\d+)$/);
  if (da) return `${da[1]}-${da[2]}`;
  const tutti = t.split(/, | o /);
  if (tutti.length > 2 && tutti.every((x, i) => i === 0 || Number(x) === Number(tutti[i - 1]) + 1)) return `${tutti[0]}-${tutti.at(-1)}`;
  return t;
}
/** Il gioco: quante persone. Breve negli elenchi («2-4»), per esteso nella pagina del gioco (lunga). */
export const giocatori = (g, { lunga = false } = {}) => ({ ico: 'persone', valore: lunga ? giocatoriTesto(g) : giocatoriCifre(g), voce: giocatoriTesto(g) });
/** Il gioco: quanto dura. «15'» negli elenchi, «circa 15 minuti» nella pagina del gioco (lunga). */
export const durata = (g, { lunga = false } = {}) => (g?.durata ? { ico: 'orologio', valore: lunga ? minutiVoce(g.durata) : minuti(g.durata), voce: minutiVoce(g.durata) } : null);
/** Quante persone in una lega: «5 iscritti», «1 iscritto». */
export const iscritti = (n) => ({ ico: 'persone', valore: `${n} ${n === 1 ? 'iscritto' : 'iscritti'}` });
/** Fino a quando conta una lega: «fino a ven 18 dic», «ultimo giorno», «fino alle 23:30». null se è finita. fuso:
 *  l'ora di chi guarda (le pagine delle leghe passano fusoLocale() di formati.js). */
export function scadenzaLega(l, now = Date.now(), fuso = FUSO){
  const s = scadenza(l, now, fuso);
  return s ? { ico: 'calendario', valore: s.breve, voce: s.voce } : null;
}
/** Quando comincia una lega a date che non è ancora cominciata: «inizia oggi, 21:15», «inizia sab 12 dic, 21:15».
 *  null se è già cominciata. */
export function inizioLegaDato(l, now = Date.now(), fuso = FUSO){
  const s = inizioLega(l, now, fuso);
  return s ? { ico: 'calendario', valore: s.breve, voce: s.voce } : null;
}
/** Quando è successo: «oggi, 21:30» (voce «oggi alle 21:30»). Senza icona: l'orologio vuol dire durata. */
export const quandoDato = (ts, now = Date.now()) => ({ valore: quando(ts, now), voce: quandoVoce(ts, now), classe: 'dato-quando' });
/** Un codice (della lega, del tavolo), lettere spaziate; la voce le legge una per una. */
export const codice = (c, { di = 'del tavolo' } = {}) => ({ valore: c, voce: `codice ${di} ${[...String(c)].join(' ')}`, classe: 'dato-codice' });
/** Punti: «3 punti», «1 punto». */
export const punti = (n) => ({ ico: 'punti', valore: `${n} ${n === 1 || n === -1 ? 'punto' : 'punti'}` });
/** Il ritmo del tavolo (backlog 28): «Ritmo calmo», null con il ritmo di sempre. È un'impostazione del tavolo, come il
 *  mazzo: un dato, non uno stato (i toni degli stati dicono come va una cosa). Senza icona: CON_VALORE è pieno (14 §1,
 *  regola 6), come per il traguardo. Il metronomo (ritmo) sta solo accanto alla parola «Ritmo», dove si sceglie. */
export const ritmoTavolo = (r) => (r === 'calmo' ? { valore: 'Ritmo calmo', classe: 'dato-ritmo' } : null);

// ---------- (b) persona ----------
/**
 * La pedina: un tondo con l'iniziale nel colore che la persona ha al tavolo (ordine di arrivo, 1-8), oppure il computer.
 * È solo per l'occhio (aria-hidden): il nome si scrive accanto. È la stessa pedina di frasi.js (pedina()) e degli
 * avatar del salotto; grande: il tondo dell'ovale (.pedina-tondo, 58 px). capo: la corona sopra (chi decide; solo sul
 * tondo grande, quello piccolo non ha posto). bot: il robot al posto dell'iniziale (il computer si riconosce sempre,
 * backlog #13); assente: chi è scollegato ha la pedina spenta (#6), la parola «Scollegato» la scrive chi la usa.
 */
/** Il colore di un membro del tavolo (G14): quello che gli ha dato il tavolo (il suo, se era libero), altrimenti l'ordine
 *  d'arrivo (viste vecchie). m: il membro di stateFor, i: la sua posizione. → 1-8 */
export const coloreMembro = (m, i = 0) => m?.colore || (Math.max(0, i) % 8) + 1;
/** Che cosa sta dentro la pedina (G14): il robot per il computer, l'animale scelto, altrimenti l'iniziale. HTML sicuro. */
export const dentroPedina = ({ nome = '?', bot = false, animale = null } = {}) => (bot ? ICON.bot : animale && animaleSVG(animale) ? animaleSVG(animale) : esc((String(nome)[0] || '?').toUpperCase()));

export function pedinaHTML({ nome = '?', colore = 1, bot = false, capo = false, io = false, grande = false, assente = false, classe = '', animale = null, chiId = null } = {}){
  const g = `g${((Math.max(1, colore) - 1) % 8) + 1}`;
  const cls = [grande ? 'pedina-tondo' : 'pedina avatar', g, io && grande ? 'io' : '', bot && grande ? 'bot' : '', assente ? 'assente' : '', !bot && animale ? 'con-animale' : '', classe].filter(Boolean).join(' ');
  const dentro = dentroPedina({ nome, bot, animale });
  return `<span class="${cls}"${chiId ? ` data-chi="${esc(chiId)}"` : ''} aria-hidden="true">${capo ? `<span class="corona" aria-hidden="true">${ICON.corona}</span>` : ''}${dentro}</span>`;
}
const LIVELLO = { facile: 'facile', normale: '', bravo: 'esperto' };
/** Le etichette scritte cominciano con la maiuscola, come gli stati (valutazione 13: «Capotavola», «Ospite»). */
const maiuscola = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
/**
 * Un segno di una persona (14 §2): la parola con la maiuscola in un rettangolo piatto, che non si tocca, con il colore
 * del suo significato (componenti.css, .persona-segno.segno-<k>: «Scollegato» rosso come lo stato, «Computer» spento).
 * Una sola funzione per tutti i posti: persona() (la TV in attesa, le leghe), segniPosto() di frasi.js (i posti della
 * partita, la riga del turno, le righe della fine) e l'ovale del salotto (pedineHTML, sul bordo della pedina).
 * ico: solo se la pedina non lo mostra già (il robot è nella pedina del computer, la corona sopra quella grande).
 * nascosto: solo per l'occhio, dove il nome della pedina dice già il segno al lettore di schermo. → HTML sicuro
 */
export function segnoPersona(k, parola, { ico = '', nascosto = false, classe = '' } = {}){
  return `<span class="persona-segno segno-${k}${classe ? ` ${classe}` : ''}"${nascosto ? ' aria-hidden="true"' : ''}>${ico ? ICON[ico] : ''}<span>${esc(maiuscola(parola))}</span></span>`;
}
/**
 * Una persona: pedina + nome scritto + i suoi segni, ognuno con la parola. p: { nome, colore, io, capo, ospite, bot,
 * assente, turno }. capo: true («capotavola») o la parola del ruolo («organizza»); bot: il livello del computer.
 * parole: false solo dove la pedina sta in un disegno (l'ovale) e le parole sono già sullo schermo: i segni passano
 * al lettore di schermo, resta la corona. Chi non è collegato ha la pedina spenta e il segno «Scollegato».
 */
export function persona(p, { parole = true, grande = false, classe = '' } = {}){
  const segni = [
    p.capo && { ico: 'corona', parola: typeof p.capo === 'string' ? p.capo : 'capotavola', k: 'capo' },
    p.ospite && { ico: 'ospite', parola: 'ospite', k: 'ospite' },
    // il robot è già nella pedina (pedinaHTML): accanto la parola sola, come nei posti della partita
    p.bot && { parola: `computer${LIVELLO[p.bot] ? ` ${LIVELLO[p.bot]}` : ''}`, k: 'bot' },
    p.assente && { parola: 'scollegato', k: 'assente' },
    p.turno && { parola: p.io ? 'tocca a te' : 'di turno', k: 'turno' },
  ].filter(Boolean);
  const cls = ['persona', p.io && 'io', p.assente && 'assente', p.turno && 'turno', grande && 'grande', classe].filter(Boolean).join(' ');
  // la corona sta sopra la pedina grande (come nell'ovale); accanto alla pedina piccola va con la parola
  const conIcona = (s) => s.ico && !(s.k === 'capo' && grande);
  const scritti = parole
    ? segni.map((s) => segnoPersona(s.k, s.parola, { ico: conIcona(s) ? s.ico : '' })).join('')
    : soloVoce(segni.map((s) => s.parola).join(', '));
  return `<span class="${cls}">${pedinaHTML({ ...p, capo: grande && !!p.capo, grande })}<span class="persona-nome">${esc(p.nome)}${p.io ? ' <span class="persona-tu">tu</span>' : ''}</span>${scritti}</span>`;
}

// ---------- (c) stato ----------
/**
 * Gli stati, una parola o due (un aggettivo), ognuno con il suo tono fisso: lo stesso colore in tutto il prodotto.
 * Toni: ok (va, è aperto), attenzione (manca qualcosa, chiuso), spento (finito, fuori uso), errore.
 */
export const STATI = Object.freeze({
  'in-corso': { testo: 'In corso', tono: 'ok' },
  finita: { testo: 'Finita', ico: 'traguardo', tono: 'spento' },
  'iscrizioni-aperte': { testo: 'Iscrizioni aperte', ico: 'lucchetto-aperto', tono: 'ok' },
  'iscrizioni-chiuse': { testo: 'Iscrizioni chiuse', ico: 'lucchetto', tono: 'attenzione' },
  conta: { testo: 'Conta', ico: 'spunta', tono: 'ok' },
  'non-conta': { testo: 'Non conta', tono: 'spento' },
  annullata: { testo: 'Annullata', ico: 'chiudi', tono: 'spento' },
  'in-arrivo': { testo: 'In arrivo', ico: 'clessidra', tono: 'spento' },
  'da-giocare': { testo: 'Da giocare', ico: 'clessidra', tono: 'attenzione' },
  pari: { testo: 'Parità', tono: 'spento' },
  attesa: { testo: 'In attesa', ico: 'clessidra', tono: 'attenzione' },
  pieno: { testo: 'Pieno', tono: 'attenzione' },
  pronti: { testo: 'Pronti', ico: 'spunta', tono: 'ok' },
  // i segni di chi è al tavolo nel salotto (revisione UX del 06/12): seduto, pronto, sta entrando
  seduto: { testo: 'Seduto', tono: 'spento' },
  pronto: { testo: 'Pronto', ico: 'spunta', tono: 'ok' },
  'sta-entrando': { testo: 'Sta entrando', ico: 'clessidra', tono: 'attenzione' },
  scollegato: { testo: 'Scollegato', tono: 'errore' },
  'tv-collegata': { testo: 'TV collegata', ico: 'tv', tono: 'ok' },
});
/** Un'etichetta di stato. voce: la frase intera se la parola sola non basta («Lega finita»). */
export function stato(chiave, { voce = '' } = {}){
  const s = STATI[chiave];
  if (!s) return '';
  const testo = voce ? `<span aria-hidden="true">${s.testo}</span>${soloVoce(voce)}` : `<span>${s.testo}</span>`;
  return `<span class="stato-etichetta tono-${s.tono}" data-stato="${chiave}">${s.ico ? ICON[s.ico] : ''}${testo}</span>`;
}

// ---------- (d) evento dello storico ----------
/** Al massimo tre categorie di eventi, ognuna con la sua icona (registro di icons.js). */
export const CATEGORIE_EVENTO = Object.freeze({
  persone: { ico: 'persone', nome: 'Persone' },
  partite: { ico: 'partita', nome: 'Partite' },
  lega: { ico: 'coppa', nome: 'Lega' },
});
/** Le voci dello storico della lega (packages/leghe/src/privata.js, nota()) nelle tre categorie. */
export const CATEGORIA_STORICO_LEGA = Object.freeze({
  crea: 'lega', apri: 'lega', chiudi: 'lega', riparte: 'lega', prepara: 'lega',
  entra: 'persone', rientra: 'persone', esce: 'persone', togli: 'persone', riammetti: 'persone', passa: 'persone', nome: 'persone',
  annulla: 'partite', ripristina: 'partite', interrompe: 'partite',
});
/**
 * Una riga dello storico: resta una frase (chi ha fatto che cosa a chi), con l'ora piccola e un'icona di categoria
 * davanti. frase: HTML già sicuro (i nomi passati da esc). at: l'istante; now: adesso (le prove lo fissano).
 */
export function eventoHTML({ categoria, frase, at, now = Date.now() }, { tag = 'li' } = {}){
  const c = CATEGORIE_EVENTO[categoria];
  const q = Number.isFinite(at) ? `<small class="storia-quando"><span aria-hidden="true">${esc(quando(at, now))}</span>${soloVoce(`${quandoVoce(at, now)}:`)}</small>` : '';
  return `<${tag} class="storia"${c ? ` data-categoria="${categoria}"` : ''}>${c ? `<span class="storia-cat">${ICON[c.ico]}</span>` : ''}${q}<span class="storia-frase">${frase}</span></${tag}>`;
}

// ---------- sezione ----------
/** Una sezione della schermata (ordine delle schermate, 09/12): una scheda incassata nel panno con il suo titolo, che
 *  risponde a una domanda sola (chi gioca, con quali regole, dove si vede). In alto a destra, se serve, un dato breve
 *  (nota) e una sola azione di testo. id: per aria-labelledby; corpo: l'HTML dentro. */
export function sezioneHTML(id, titolo, corpo, { nota = '', azione = '', classe = '' } = {}){
  return `<section class="sezione${classe ? ` ${classe}` : ''}" aria-labelledby="sz-${id}"><div class="sezione-testa"><h2 class="sezione-titolo" id="sz-${id}">${titolo}</h2>${nota ? `<span class="sezione-nota">${nota}</span>` : ''}${azione}</div>${corpo}</section>`;
}
