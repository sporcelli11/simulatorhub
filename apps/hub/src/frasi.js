// Frasi e tocchi comuni a tutti i giochi (00-direzione-creativa §6.1, §6.3). Solo testo e conteggi: l'interfaccia non
// applica regole, conta le mosse che il tavolo ha già dichiarato valide in st.legal.
import { esc } from './cards.js';
import { icona } from './icone-partita.js';
import { scena } from './scena.js';
import { pedinaHTML, segnoPersona, soloVoce, coloreMembro } from './dati.js';

export { scena };

/** Riserva quando la vista non dice perché una carta è ferma (view.vincolo, dal tavolo). */
export const FERMA = 'Ora non puoi giocare questa carta';

/**
 * «Conferma la carta» del dispositivo (desco.conferma, la scrive il menu «⋯»): 'uno' (di base) o 'due'.
 * Nel browser la chiave assente vale 'uno'; se la memoria non si può leggere (navigazione privata) vale 'uno'.
 * Fuori dal browser (le prove in node, dove non c'è un dispositivo) vale la forma esplicita, 'due'.
 */
export function conferma(){
  if (typeof window === 'undefined') return 'due';
  try { return window.localStorage?.getItem('desco.conferma') === 'due' ? 'due' : 'uno'; } catch { return 'uno'; }
}

/** Le mosse valide di una carta, così come le ha date il tavolo. */
export const mosseDi = (st, card) => (st?.legal || []).filter((a) => a.card === card);

/** Un tocco gioca la carta: conferma a un tocco e una sola mossa valida per quella carta. */
export const unTocco = (st, card, mosse = mosseDi(st, card)) => conferma() === 'uno' && mosse.length === 1;

/** È il tuo turno di giocare una carta: il tavolo ti ha dato almeno una mossa con una carta. */
export const turnoCarta = (st) => (st?.legal || []).some((a) => a.card != null);

/**
 * Classi e attributi di una carta della mano nei giochi di prese (§6.3), da passare a cardHTML con tag 'button'.
 * .gioca se ha mosse in st.legal; .ferma e aria-disabled solo nel tuo turno, se non ne ha; .scelta se è alzata.
 */
export function cartaMano(st, card, sel, mosse = mosseDi(st, card)){
  const ferma = !mosse.length && turnoCarta(st);
  const extra = [mosse.length ? 'gioca' : '', ferma ? 'ferma' : '', sel === card ? 'scelta' : ''].filter(Boolean).join(' ');
  return { extra, attrs: `type="button" data-play="${esc(card)}"${ferma ? ' aria-disabled="true"' : ''}` };
}

/**
 * Tocco su una carta della mano nei giochi di prese (§6.3). Restituisce { sel } oppure { action, sel: null }.
 * - carta che non hai in mano: niente;
 * - carta ferma nel tuo turno: si alza (il momento dice perché), un altro tocco la abbassa; nessuna mossa;
 * - una sola mossa: con «Un tocco» gioca subito, con «Due tocchi» il primo la alza e il secondo gioca;
 * - più mosse (prese diverse, segnali): si alza e compaiono le scelte; secondo: la mossa del secondo tocco, se c'è.
 * mano: le carte in mano (di base view.hand); mosse: le mosse valide della carta (di base da st.legal).
 */
export function toccoCarta(st, card, sel, { mano = st?.view?.hand || [], mosse = mosseDi(st, card), secondo = null } = {}){
  if (!mano.includes(card)) return { sel: null };
  if (!mosse.length) return { sel: turnoCarta(st) && sel !== card ? card : null };
  if (mosse.length === 1 && (unTocco(st, card, mosse) || sel === card)) return { action: mosse[0], sel: null };
  if (sel === card && secondo) return { action: secondo, sel: null };
  return { sel: card };
}

/** Il momento del tuo turno: il nastro «Tocca a te» (09 §4). Che cosa fare lo dicono le carte che si possono toccare;
 *  come si gioca sta nel foglio «?» e nelle regole (09 §2.2: niente frasi di spiegazione). */
export const tuoTurno = () => 'Tocca a te';

/** Nome del giocatore seduto in un posto (testo semplice, da passare a esc). */
export const nomeDi = (st, seat) => st?.table?.members?.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;

/** «Comincia Bruno» nell'avvio della mano; sul telefono di chi comincia «Cominci tu», come «Tocca a te». Sulla TV
 *  (`st.me` senza posto) sempre il nome. Testo semplice. */
export const comincia = (st, seat) => (st?.me?.seat != null && st.me.seat === seat ? 'Cominci tu' : `Comincia ${nomeDi(st, seat)}`);

/** «ad Anna», «a Bruno»: la d eufonica davanti a vocale (anche accentata). Testo semplice. */
export const aNome = (nome) => (/^[aeiouàèéìòóù]/i.test(nome) ? 'ad ' : 'a ') + nome;

/** Il colore della pedina di un posto: l'ordine di arrivo al tavolo (1-8), come nel salotto. */
export const coloreDi = (st, seat) => { const ms = st?.table?.members || [], i = ms.findIndex((m) => m.seat === seat); return coloreMembro(ms[i], i); };
/** L'animale di chi siede in un posto (G14), o null. */
export const animaleDi = (st, seat) => st?.table?.members?.find((m) => m.seat === seat)?.animale || null;
/** Chi siede in un posto (il membro del tavolo), oppure undefined. */
const membroDi = (st, seat) => st?.table?.members?.find((m) => m.seat === seat);
/** Il posto è del computer (backlog #13: il computer si riconosce sempre). */
export const computerDi = (st, seat) => !!membroDi(st, seat)?.bot;
/** Chi siede nel posto è scollegato (backlog #6, passo 1): il tavolo lo dice con on (stateFor di table.js). Il computer
 *  è sempre collegato; senza on (prove, viste vecchie) vale collegato. */
export const scollegatoDi = (st, seat) => { const m = membroDi(st, seat); return !!m && !m.bot && m.on === false; };
/** Il computer gioca al posto di chi siede qui, scollegato da più di un minuto (G13, sost di stateFor). */
export const sostituitoDi = (st, seat) => !!membroDi(st, seat)?.sost;
/** Chi siede in un posto, per le scene e le righe dei conti: { nome, colore, bot, assente } (testo semplice). */
export const chi = (st, seat) => ({ nome: nomeDi(st, seat), colore: coloreDi(st, seat), animale: animaleDi(st, seat), bot: computerDi(st, seat), assente: scollegatoDi(st, seat) });
/** I segni di chi siede in un posto, accanto al nome (sul telefono e sulla TV): «Computer» per il computer (il robot
 *  è già nella pedina), «Scollegato» per chi ha perso il collegamento (la pedina è spenta), «Gioca il computer» accanto al nome quando il
 *  computer gioca per chi è scollegato da più di un minuto (G13). È il segno della persona di
 *  segnoPersona() (dati.js, 14 §2): la stessa forma e lo stesso colore della TV in attesa e dell'ovale; il lettore di
 *  schermo lo legge dopo il nome. HTML sicuro, '' se non c'è niente. */
export function segniPosto(st, seat){
  if (computerDi(st, seat)) return segnoPersona('bot', 'computer', { classe: 'segno-posto segno-computer' });
  if (sostituitoDi(st, seat)) return segnoPersona('bot', 'gioca il computer', { classe: 'segno-posto' });
  if (scollegatoDi(st, seat)) return segnoPersona('assente', 'scollegato', { classe: 'segno-posto' });
  return '';
}
/** La classe del contenitore .chi quando il posto ha un segno (segniPosto): il nome resta intero e il segno, se accanto
 *  non c'è posto, va sotto il nome (partita.css). ' con-segno' o ''. */
export const conSegno = (st, seat) => (computerDi(st, seat) || scollegatoDi(st, seat) ? ' con-segno' : '');
/** Il nome per il lettore di schermo nelle righe dei risultati: «Anna e Nonna Ada (computer)». Testo già sicuro. */
export const voceChi = (st, seats) => seats.map((s) => `${esc(nomeDi(st, s))}${computerDi(st, s) ? ' (computer)' : ''}`).join(' e ');

// Informazioni come entità (14-informazioni-come-entita.md): nel momento una persona ha la sua pedina (lo stesso
// colore del suo posto al tavolo) davanti alla frase. La frase resta scritta: le parole già imparate restano accanto
// alla forma nuova finché il test con le persone non dice che si può fare a meno (14 §9, L5). La pedina è solo per
// l'occhio (aria-hidden): la regione aria-live del momento legge la frase.
/**
 * Una persona nel momento: pedina + frase. p: { nome, colore } (testo semplice); testo: la frase, HTML già sicuro
 * (di base il nome); ico: un'icona di icons.js davanti (sempre accanto alla frase); anello: la classe della pedina
 * ('turno', 'prende'). → HTML
 */
export function chiFa(p, { testo, ico = '', anello = '' } = {}){
  return `<span class="chi-fa">${ico ? icona(ico) : ''}${pedinaHTML({ nome: p.nome, colore: p.colore, animale: p.animale, bot: !!p.bot, assente: !!p.assente, classe: anello })}<span class="chi-fa-testo">${testo ?? esc(p.nome)}</span></span>`;
}
/** Il testo visibile di un pezzo di HTML (per le prove e per le etichette): senza tag, senza il testo solo per la voce. */
export const testoVisibile = (html) => String(html).replace(/<span class="solo-voce">[\s\S]*?<\/span>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** «Tocca a te» (il nastro); per gli altri la pedina con l'anello del turno e «Tocca ad Anna». Se tocca a chi è
 *  scollegato, accanto l'etichetta «Scollegato» (backlog #6: si capisce perché il tavolo aspetta, anche dalla TV); se
 *  tocca al computer, il robot nella pedina e «computer» per il lettore di schermo (#13). HTML sicuro. */
export function tocca(st, seat){
  if (seat == null) return '';
  if (st?.me?.seat != null && st.me.seat === seat) return 'Tocca a te';
  const p = chi(st, seat);
  const frase = chiFa(p, { testo: `Tocca ${esc(aNome(p.nome))}${p.bot ? soloVoce(', computer') : ''}`, anello: 'turno' });
  return p.assente ? `${frase}${segniPosto(st, seat)}` : frase;
}

/** «Prende Bruno»: la pedina con l'anello di chi prende e la frase; a chi ha preso, sul suo telefono, «Prendi» (mai il
 *  proprio nome in terza persona, studio della Scopa del 07/12). HTML sicuro. */
export function prende(st, seat){
  const p = chi(st, seat);
  return chiFa(p, { testo: st?.me?.seat != null && st.me.seat === seat ? 'Prendi' : `Prende ${esc(p.nome)}`, anello: 'prende' });
}

/** «Un attimo…»: si aspetta il tavolo (la clessidra accanto alla parola). */
export const unAttimo = () => `<span class="chi-fa">${icona('clessidra')}<span class="chi-fa-testo">Un momento…</span></span>`;

/** Chi è al tavolo senza posto (arrivato a partita finita, o in più): guarda, come la TV. Una sola forma per tutti i
 *  giochi (prima sei copie della frase): l'occhio e «Guardi la partita». */
export const GUARDI = `<span class="chi-fa">${icona('occhio')}<span class="chi-fa-testo">Stai guardando la partita</span></span>`;

/** Il capotavola collegato (o chi ne fa le veci): il membro del tavolo, oppure null. */
function capo(st){
  const ms = st?.table?.members || [];
  return ms.find((m) => m.capo && m.on !== false) || ms.find((m) => !m.bot && m.on !== false && m.seat != null) || ms.find((m) => m.capo) || null;
}

/**
 * Chi ridà le carte alla fine della mano (la regola del tavolo, PL-C C6): il capotavola se è collegato, altrimenti il
 * primo giocatore collegato, non computer, con un posto. HTML sicuro.
 */
export function capotavola(st){
  const c = capo(st);
  return c ? esc(c.name) : 'il capotavola';
}

/** Il capotavola come persona: { nome, colore }, oppure null. */
export function capoChi(st){
  const c = capo(st);
  if (!c) return null;
  const i = (st.table.members || []).indexOf(c);
  return { nome: c.name, colore: coloreMembro(c, i), animale: c.animale || null };
}

/** Riepilogo della mano: chi dà le carte, per chi non ha «Dai le carte» tra le mosse. L'icona del mazziere (la stessa
 *  del pulsante «Dai le carte»), la pedina e «Dà le carte Anna». HTML sicuro. */
export function daLeCarte(st){
  const p = capoChi(st);
  return p ? chiFa(p, { ico: 'mazziere', testo: `Dà le carte ${esc(p.nome)}` }) : 'Il capotavola dà le carte.';
}

/** A fine mano, chi fa partire la prossima (il capotavola, che ha il pulsante «Prossima mano»): la corona di chi decide,
 *  la pedina e «Prossima mano: decide Anna», come «Ancora? Decide Anna» alla fine. Non è il mazziere della mano dopo
 *  (che ha la sua targhetta): per questo niente icona del mazziere. HTML sicuro. */
export function prossimaMano(st){
  const p = capoChi(st);
  return p ? chiFa(p, { ico: 'corona', testo: `Prossima mano: decide ${esc(p.nome)}` }) : 'Per la prossima mano decide il capotavola.';
}

/** «Vince Anna», «Vincono Bruno e Dario»: il verbo al plurale quando chi vince sono due o più. nomi: testo semplice
 *  (un nome, o un elenco). → HTML sicuro */
export const vinceChi = (nomi) => { const l = [].concat(nomi).filter(Boolean); return `${l.length > 1 ? 'Vincono' : 'Vince'} ${l.map(esc).join(' e ')}`; };

/** Nome di una coppia per chi guarda: «Noi» e «Loro» se sei seduto, altrimenti i nomi dei due giocatori. HTML sicuro. */
export function coppia(st, team, teamOf){
  const me = st?.me?.seat;
  if (me != null && teamOf) return teamOf(me) === team ? 'Noi' : 'Loro';
  const names = (st?.table?.members || []).filter((m) => m.seat != null && teamOf && teamOf(m.seat) === team).map((m) => esc(m.name));
  return names.length ? names.join(' e ') : (team === 0 ? 'Coppia gialla' : 'Coppia azzurra');
}

/** Perché una carta è ferma: la frase del tavolo, oppure la riserva. HTML sicuro. */
export const perche = (st) => esc(st?.view?.vincolo || FERMA);

/**
 * Il momento: una sola scritta di stato, sempre allo stesso posto sopra la mano (classe .momento, aria-live), al più
 * cinque parole. turno: è il tuo turno (titolo e vibrazione, turno.js), e la scritta è il nastro d'oro (.nastro, 09 §4)
 * se non si passa nastro: false. testo è già HTML sicuro.
 */
// alto: nei giochi in cui sotto la scritta può comparire una seconda riga piccola (<small>, la regola che ferma una
// mossa), il posto per le due righe c'è sempre, così la mano sotto non salta quando la riga compare o sparisce
export const momento = (testo, { turno = false, alto = false, nastro = turno } = {}) => `<p class="momento${turno ? ' tocca' : ''}${alto ? ' momento-alto' : ''}" aria-live="polite"><span${nastro ? ' class="nastro"' : ''}>${testo}</span></p>`;

/** Le parole dei conti, al singolare e al plurale, secondo l'icona (14 §1: icona + numero + parola). */
const UNITA = { carte: ['carta', 'carte'], prese: ['presa', 'prese'], mazzo: ['carta', 'carte'], punti: ['punto', 'punti'],
  gettone: ['gettone', 'gettoni'], vita: ['vita', 'vite'], scopa: ['scopa', 'scope'], giro: ['mano', 'mani'] };
/** Le carte prese (il mazzetto di Briscola, Scopa, Rubamazzo): «carte prese», «1 carta presa», anche nella barra del
 *  telefono. «Prese» da sola (la parola di default dell'icona prese) è solo del Tressette, dove conta le prese vinte:
 *  in italiano la presa è la mano vinta, non la carta (revisione del 06/12). */
export function parolaPrese(n){
  const x = Math.abs(parseFloat(String(n).replace('−', '-')));
  return x === 1 ? 'carta presa' : 'carte prese';
}
/** La parola di un conto per n: «prese», «1 punto»… (n può essere «+3», «−2», «5½»). */
export function parolaDi(ico, n){
  const u = UNITA[ico];
  if (!u) return '';
  const x = Math.abs(parseFloat(String(n).replace('−', '-').replace('½', '.5')));
  return x === 1 ? u[0] : u[1];
}

/** La chiave della pillola, data-k="conta-<icona>" (o della parola, per contaParola): tiene la pillola la stessa da un
 *  disegno all'altro (morph, motion.js) anche quando un'altra le entra davanti, così salta (L1) proprio il conto che
 *  cresce. Due pillole sorelle non hanno la stessa icona. */
const chiaveConta = (x) => `data-k="conta-${String(x).replace(/[^\w-]+/g, '_')}"`;

/**
 * Un conto con la sua icona (09 §2.3, «pillola dei conti»; 14 §1): l'icona, il numero e la sua parola («12 prese»,
 * «2 scope», «mano 4»). Icona + solo numero vale per persone e orologio, e sul telefono per i conti degli altri ai posti (.tel-tavolo .conti-riga, 10/12): la parola resta nell’HTML e nei tuoi conti.
 * Per chi non la vede c'è etichetta (role="img" con aria-label, testo semplice: «12 carte prese»). ico: un nome di
 * icons.js fra quelli dei valori (CON_VALORE: carte, prese, scopa, punti, gettone, vita, mazzo, giro…). piccola: nei
 * posti degli altri. parola: la parola del conto se non è quella dell'icona (UNITA); prima: la parola va davanti
 * («mano 4»). nascosta: dentro un pulsante che ha già il nome (aria-hidden, senza etichetta). tono: 'piu' (verde, si
 * guadagna) o 'meno' (rosso, si perde), per le variazioni («+1 vita», «−2 gettoni»).
 */
export function conta(ico, n, etichetta, { piccola = false, classe = '', parola, prima = false, nascosta = false, tono = '' } = {}){
  const w = parola ?? parolaDi(ico, n);
  // conta-lunga: la parola ha due parole («carte prese»): nella barra stretta del telefono va su due righe accanto al
  // numero, invece che sotto (partita.css)
  const c = ['conta', piccola && 'piccola', tono && `conta-${tono}`, / /.test(w) && 'conta-lunga', classe].filter(Boolean).join(' ');
  const num = `<b class="conta-n">${esc(String(n))}</b>`, par = w ? `<span class="conta-parola">${esc(w)}</span>` : '';
  const testo = `<span class="conta-v">${prima ? `${par} ${num}` : `${num} ${par}`}</span>`;
  const k = chiaveConta(ico);
  return nascosta ? `<span class="${c}" ${k} aria-hidden="true">${icona(ico)}${testo}</span>` : `<span class="${c}" ${k} role="img" aria-label="${esc(etichetta)}">${icona(ico)}${testo}</span>`;
}

/** Un conto senza icona, quando nessuna icona del vocabolario dice quella cosa (CON_VALORE resta sotto 12): il sacchetto
 *  della Tombola («76 nel sacchetto»), i pozzetti del Burraco («2 da prendere»). La stessa pillola: il numero e la parola. */
export function contaParola(n, parola, etichetta, { piccola = false, classe = '', nascosta = false } = {}){
  const c = ['conta', 'conta-senza', piccola && 'piccola', classe].filter(Boolean).join(' ');
  const testo = `<span class="conta-v"><b class="conta-n">${esc(String(n))}</b> <span class="conta-parola">${esc(parola)}</span></span>`;
  const k = chiaveConta(parola);
  return nascosta ? `<span class="${c}" ${k} aria-hidden="true">${testo}</span>` : `<span class="${c}" ${k} role="img" aria-label="${esc(etichetta)}">${testo}</span>`;
}

/** Il tono di una variazione: 'piu' sopra lo zero, 'meno' sotto. n: numero o testo («+3», «−2»). */
export const tonoDi = (n) => { const x = parseFloat(String(n).replace('−', '-')); return x > 0 ? 'piu' : x < 0 ? 'meno' : ''; };

/**
 * Il valore di una riga della fine (.fine-punti li) e dei riepiloghi: l'icona, il numero e la parola («75 punti»,
 * «12 gettoni»). Il numero sta in .fine-n (rigaRisultato di partita.js lo legge). ico: chiave di icons.js; parola: di
 * base quella dell'icona. La riga ha già il nome intero per il lettore di schermo (aria-label del li).
 */
export function valoreFine(n, { ico = 'punti', parola } = {}){
  const w = parola ?? parolaDi(ico, n);
  return `<b class="fine-valore">${icona(ico)}<span class="fine-n">${esc(String(n))}</span>${w ? ` <span class="fine-parola">${esc(w)}</span>` : ''}</b>`;
}

/**
 * Una targhetta della partita (14 §1, regola 3): un ruolo o uno stato in una parola o due («Mazziere», «Fuori», «Ultimo
 * giro»), piatta come le etichette di stato (.stato-etichetta di dati.js): non si tocca, non ha il filo d'oro né lo
 * spessore. L'icona, se c'è, accompagna la parola. tono: ok, attenzione, spento, errore (gli stessi colori degli stati);
 * voce: la frase intera, se la parola non basta a chi non vede.
 */
export function targhetta(parola, { ico = '', tono = 'spento', voce = '', classe = '' } = {}){
  const t = voce ? `<span aria-hidden="true">${esc(parola)}</span>${soloVoce(voce)}` : `<span>${esc(parola)}</span>`;
  return `<span class="stato-etichetta tono-${tono} targhetta${classe ? ` ${classe}` : ''}">${ico ? icona(ico) : ''}${t}</span>`;
}

/** Il segno della coppia (● la gialla, ■ l'azzurra; span.squadra, partita.css): dice la coppia con la forma, non solo
 *  con il colore. Una sola forma per Briscola, Scopa, Scopone, Tressette e Burraco. */
export const squadra = (team) => `<span class="squadra${team ? ' b' : ''}" role="img" aria-label="${team ? 'Coppia azzurra' : 'Coppia gialla'}"></span>`;

/**
 * Chi è in una riga della fine (una sola forma in tutti i giochi, 14 §2): una persona è la sua pedina e il nome; una
 * coppia sono le due pedine sovrapposte e «Anna e Carla» su una riga (prima Burraco metteva due persone una sotto
 * l'altra e lo Scopone solo il segno della coppia). Il computer ha il robot nella pedina e «Computer» dopo il nome
 * (backlog #13); il nome della riga per il lettore di schermo è voceChi(). seats: i posti. HTML sicuro.
 */
export const chiRiga = (st, seats) => `<span class="chi-riga${seats.length > 1 ? ' chi-insieme' : ''}"><span class="chi-pedine">${seats.map((s) => pedina(st, s)).join('')}</span><span class="chi-riga-nomi">${seats.map((s) => `${esc(nomeDi(st, s))}${computerDi(st, s) ? segniPosto(st, s) : ''}`).join(' e ')}</span></span>`;

/** Le persone di una riga (fine, riepiloghi): pedina e nome di ognuno, in fila; il computer con «Computer» dopo il
 *  nome, come in chiRiga (backlog #13: anche il lettore di schermo lo sente). seats: i posti; HTML sicuro. */
export const persone = (st, seats) => seats.map((s) => `<span class="chi-riga">${pedina(st, s)}<span>${esc(nomeDi(st, s))}${computerDi(st, s) ? segniPosto(st, s) : ''}</span></span>`).join('');

/**
 * La pedina di un giocatore (09 §4): un tondo con l'iniziale, nel colore che ha nel salotto (l'ordine di arrivo al
 * tavolo, come le pedine dell'ovale di salotto.js); il robot per il computer (#13), spenta per chi è scollegato (#6).
 * Il nome si scrive accanto: la pedina è solo per l'occhio (aria-hidden).
 */
export function pedina(st, seat, { classe = '' } = {}){
  const ms = st?.table?.members || [];
  const i = Math.max(0, ms.findIndex((m) => m.seat === seat));
  return pedinaHTML({ nome: ms[i]?.name || '?', colore: coloreMembro(ms[i], i), animale: ms[i]?.animale, chiId: ms[i]?.id, bot: computerDi(st, seat), assente: scollegatoDi(st, seat), classe });
}

/**
 * I conti di dettaglio (punti della smazzata, tabelle): sul telefono stanno chiusi sotto una parola («Punti») e si
 * aprono toccandola (09 §2.2: niente da leggere che non si è chiesto); la TV li mostra aperti (tv.js). titolo: testo
 * semplice, una o due parole. aperta: aperti anche sul telefono (i punti a fine smazzata, backlog #7: il conto si
 * controlla senza cercarlo).
 */
export const dettagli = (titolo, html, { aperta = false } = {}) => `<details class="dettagli"${aperta ? ' open' : ''}><summary>${esc(titolo)}</summary>${html}</details>`;

/**
 * M9 · un evento del gioco («Scopa!», «Burraco!»): una scena (scena.js, 13 §5). Questo è l'alias di prima, di livello 2
 * (etichetta vicino a dove è successo); per scegliere livello, chi e carte si usa scena(). testo: una o due parole,
 * testo semplice. chiave: unica per quell'evento (es. il numero della mossa), così la scena si vede una volta sola
 * anche se il tavolo si ridisegna. Il momento dice già che cosa è successo: per i lettori di schermo è nascosta.
 */
export const evento = (testo, chiave, opzioni = {}) => scena({ livello: 2, titolo: testo, chiave, classe: 'evento', ...opzioni });

/** Barra delle azioni: al massimo due pulsanti, gli altri dietro «Altro…» (un <details>). html: pulsanti già pronti. */
export function azioni(btns = []){
  const list = btns.filter(Boolean);
  if (list.length <= 2) return `<div class="barra-azioni">${list.join('')}</div>`;
  return `<div class="barra-azioni">${list[0]}${list[1]}<details class="altro"><summary class="btn chiaro">Altro…</summary><div class="altro-lista">${list.slice(2).join('')}</div></details></div>`;
}

/**
 * Riepilogo della mano nel cassetto (§6.3): chi ridà le carte («avanti» in st.legal) legge «Fine della smazzata» e ha il pulsante (niente
 * «Tocca a te» sopra: la mossa è una sola, e il nastro diceva due cose da fare; studio della Scopa del 07/12), gli altri
 * leggono «Dà le carte Anna». I punti della smazzata li disegna il tavolo del gioco. altri: pulsanti in più
 * («Le prese», prese.js), dopo quello del mazziere.
 */
export function fineMano(st, { pulsante = 'Dai le carte', altri = [] } = {}){
  const puoi = (st?.legal || []).some((a) => a.type === 'avanti');
  // tocca a te (titolo e vibrazione, turno.js), ma senza il nastro «Tocca a te»: la cosa da fare è il pulsante
  if (puoi) return `${momento('Fine della smazzata', { turno: true, nastro: false })}${azioni([`<button class="btn" type="button" data-act="avanti">${icona('mazziere')}${pulsante}</button>`, ...altri])}`;
  return `${momento(daLeCarte(st))}${azioni(altri)}`;
}

/**
 * R12 (08 §6) · i contatori di un posto in una riga, solo quelli che valgono più di 0: di solito conta() con l'icona.
 * parti: html già pronto, oppure un valore falso per «non c'è». Nessuna parte: nessun elemento.
 */
export function conti(parti, classe){
  const p = parti.filter(Boolean);
  return p.length ? `<span class="${classe} conti-riga">${p.join('')}</span>` : '';
}

/**
 * A che punto è la partita, sulla TV (tv.js lo mette nella barra in alto, lo stesso posto per ogni gioco): le stesse
 * pillole della barra del telefono, con la parola davanti al numero («mano 4 di 10», «smazzata 1», «presa 8 di 20»).
 * Il traguardo resta scritto («si vince a 21»: una condizione, non un conto; il vocabolario delle icone dei valori è
 * pieno, CON_VALORE di icons.js). Ogni gioco dà le sue parti con avanza(st) della sua interfaccia.
 */
export const manoN = (n, tot = 0) => conta('giro', tot ? `${n} di ${tot}` : n, tot ? `Mano ${n} di ${tot}` : `Mano ${n}`, { parola: 'mano', prima: true });
export const smazzataN = (n) => conta('giro', n, `Smazzata ${n}`, { parola: 'smazzata', prima: true });
// la presa che si sta giocando (Tressette) ha l'icona del giro, come mano e smazzata: è a che punto è la partita.
// L'icona delle prese resta a quello che si è vinto (revisione del 06/12: un'icona, un significato)
export const presaN = (n, tot) => conta('giro', `${n} di ${tot}`, `Presa ${n} di ${tot}`, { parola: 'presa', prima: true });
export const siVinceA = (n, parola = 'si vince a') => `<span class="avanza-traguardo">${esc(parola)} ${esc(String(n))}</span>`;

/**
 * Le classi di una riga della fine (.fine-punti li): vince (M10: la riga si accende) e mio (S28: il tuo risultato in
 * una riga sul telefono quando la classifica è sulla TV). → ' class="vince mio"' oppure ''
 */
export function rigaFine({ vince = false, mio = false } = {}){
  const c = [vince && 'vince', mio && 'mio'].filter(Boolean).join(' ');
  return c ? ` class="${c}"` : '';
}
