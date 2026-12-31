// Fogli del tavolo · tre finestre (<dialog class="dialogo">) che si aprono sopra il salotto, la partita e la fine senza
// cambiare rotta: il collegamento al tavolo resta aperto (00-direzione-creativa.md §5.2, 04-architettura §3.4, §3.12).
//   - menu «⋯» (#menu-tavolo, 08 S20): Regole, Invita, Conferma la carta, Quando tocca a te (Vibra · Silenzioso, solo
//     dove il telefono sa vibrare: turno.js), Il tuo mazzo, Lascia il tavolo, Interrompi (solo il capotavola, in
//     partita), «Ricollega la TV» solo con la TV e solo se la TV manca (table.tv 0);
//   - regole del gioco (#foglio-regole), con le varianti in uso al tavolo;
//   - conferma (#conferma): una domanda, un sì e un no;
//   - il nome (#foglio-nome): «Cambia» accanto al proprio nome (08 S16);
//   - contro chi (#foglio-modi): «Con gli amici» o «Contro il computer», dal tocco su un gioco o da «Gioca» sulla sua
//     scheda (studio «Dove e contro chi» del 07/12);
//   - cambia gioco (#foglio-giochi): il catalogo, i giochi adatti in cima (08 S27);
//   - dal tavolo (09 §4): Invita (#foglio-invita: per chi è qui il QR e il codice, per chi è lontano «Manda il link»),
//     il computer seduto (#foglio-computer: il suo livello, «Togli»), e per il capotavola le regole con le scelte in
//     cima (#foglio-regole);
//   - le prese (#foglio-prese): a fine smazzata le carte prese da ognuno, per seme, e il contatore (prese.js);
//   - controlla la partita (#foglio-controlla): a partita finita le spunte del mazzo sigillato e le carte date
//     (controlla.js); nel menu «⋯» l'impronta del mazzo, in partita e alla fine.
// Le finestre stanno fuori da #app (il ridisegno del tavolo non le tocca). Solo HTML e apertura: i pulsanti hanno
// data-act e li gestisce main.js, come tutti gli altri.
import { linguaHTML } from './lingua.js';
import { CODICE_CASA, tavoloSolo } from './net.js';
import { gameInfo, giocabili, scaffaliOra } from '../../../games/catalog.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { deckPickerHTML, esc } from './cards.js';
import { ICON } from './icons.js';
import { regoleHTML, opzioniHTML, ritmoHTML, sostitutoHTML, tempoHTML } from './regole.js';
import { conferma, silenzioso, suoni, voceQui } from './store.js';
import { foglioVoceHTML, passoDelGioco } from './foglio-voce.js';
import { haVoce } from '../../../games/voce-racconto.js';
import { puoVibrare } from './turno.js';
import { contoPronto } from './conto.js';
import { locandina } from './locandine.js';
import { modiDi, LIVELLI, cartaGioco, modoDelGioco, notaAccount } from './menu.js';
import { GAMES } from '../../../games/index.js';
import { qrSvg, mancano, sezioneHTML, NOTA_APERTO } from './salotto.js';
import { siApre, tavoliAperti, MOTIVI_SEGNALA } from './aperti.js';
import { strisciaTV } from './partita.js';
import { persona, coloreMembro, dato, datiHTML, giocatori, durata, codice, soloVoce } from './dati.js';
import { joinUrl } from './cast.js';
import { hostSito } from './indirizzo.js';
import { castSupported } from './cast.js';
/** iPhone e iPad: lì il browser non trasmette una pagina sola, solo AirPlay («Duplica schermo»). */
const suIphone = () => /iPhone|iPad|iPod/.test(globalThis.navigator?.userAgent || '') || (globalThis.navigator?.platform === 'MacIntel' && globalThis.navigator?.maxTouchPoints > 1);
import { voceSchermoInteroHTML } from './schermo-intero.js';
import { improntaCorta } from '../../../packages/engine/src/sigillo.js';
import { controllaHTML } from './controlla.js';
import { sceltaGiocatoreHTML } from './giocatore.js';
import { REAZIONI, FRASI } from '../../../packages/giocatore/src/reazioni.js';
import { tovagliaHTML } from './tovaglie.js';
import { puntoInfo, interruttore } from './info.js';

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
  for (const id of ['menu-tavolo', 'foglio-tv', 'foglio-collega', 'foglio-regole', 'conferma', 'foglio-nome', 'foglio-modi', 'foglio-giochi', 'foglio-invita', 'foglio-computer', 'foglio-lega', 'foglio-prese', 'foglio-controlla', 'foglio-traguardo', 'foglio-voce', 'foglio-segnala', 'foglio-animale']){ const d = document.getElementById(id); if (d?.open) d.close(); }
}
export const aperto = (id) => !!document.getElementById(id)?.open;

// ---------- menu «⋯» ----------
const voce = (act, icon, testo, extra = '') => `<button type="button" class="voce" data-act="${act}" ${extra}>${ICON[icon] || ''}<span>${testo}</span></button>`;

// ---------- la TV (richiesta dell'utente del 14/12) ----------
/** Il foglio «La TV», dal tondo della TV in alto (partita.js, tondoTv; salotto.js): due azioni, ognuna solo a chi la
 *  può fare. «Torna alla scelta del gioco» (il capotavola, fuori dal salotto): il tavolo torna al salotto e la TV
 *  mostra di nuovo il QR e chi sceglie il gioco; in partita prima chiede «Interrompi la partita?» (main.js).
 *  «Scollega la TV» (il telefono che la trasmette, onAir di cast.js): chiude la trasmissione (Chromecast, Presentation
 *  API, app Desco per Android). ctx: { st, air } → html. */
export function foglioTvHTML({ st, air }){
  const scelta = !!st?.me?.capo && st.table.phase !== 'salotto';
  return `<header class="foglio-testa"><h2 id="foglio-tv-titolo" class="titolo-tavolo">${ICON.tv}<span>TV collegata</span></h2>${chiudiX}</header>
    <div class="voci">
      ${scelta ? `<div class="voce-con-i">${voce('tv-salotto', 'indietro', 'Torna alla scelta del gioco')}${puntoInfo('La TV mostra di nuovo il QR del tavolo e si sceglie di nuovo il gioco.', { di: 'Torna alla scelta del gioco' })}</div>` : ''}
      ${air ? `<div class="voce-con-i">${voce('ferma-tv', 'esci', 'Scollega la TV')}${puntoInfo('La TV smette di mostrare il tavolo. La partita continua sui telefoni.', { di: 'Scollega la TV' })}</div>` : ''}
    </div>`;
}
export function apriFoglioTv(ctx){ const d = finestra('foglio-tv', 'menu-tavolo'); d.innerHTML = foglioTvHTML(ctx); apri(d); }

/** «Collega la TV» (G26 e richiesta di Sergio del 22/12): non tutte le TV hanno un browser, quindi due strade. Prima la
 *  trasmissione (Chromecast con Chrome su Android e sul computer; AirPlay sull'iPhone), poi la TV con il browser
 *  (Samsung, LG, Fire TV Stick): sulla TV si apre desco.games/tv e qui si scrive il codice di 4 lettere, oppure si
 *  inquadra il QR. Tutte le strade: «Gioca sulla TV» (sulla-tv.js). */
export const collegaTvHTML = (code, { trasmette = false, iphone = false, mac = false } = {}) => {
  const lista = (l) => `<p class="dispositivi">${l.map((d) => `<span class="dispositivo">${d}</span>`).join('')}</p>`;
  const chromecast = trasmette
    ? `<div class="passo-tv"><h3>${ICON.tv}<span>Chromecast o Google TV</span></h3>${lista(['Chromecast', 'Google TV', 'TV Android'])}
      <button class="bt" type="button" data-act="cast" data-code="${code}">${ICON.tv}<span>Trasmetti</span></button></div>`
    : '';
  // AirPlay (Apple TV e TV con AirPlay): Safari duplica lo schermo intero, quindi questo schermo diventa il tavolo e le
  // carte si giocano dagli altri telefoni. Sul Mac si vede bene; sull'iPhone serve un secondo telefono per giocare.
  const airplay = iphone || mac
    ? `<div class="passo-tv"><h3>${ICON.specchio}<span>AirPlay</span></h3>${lista(['Apple TV', 'TV con AirPlay'])}
      <p>${iphone ? 'Apri il Centro di Controllo, tocca «Duplica schermo» e scegli la TV.' : 'Nella barra in alto del Mac apri il Centro di Controllo, tocca «Duplica schermo» e scegli la TV.'} Poi tocca qui sotto: questo schermo mostra il tavolo e le carte si giocano dai telefoni.</p>
      <button class="bt" type="button" data-act="specchio" data-code="${code}">${ICON.specchio}<span>Mostra il tavolo</span></button></div>`
    : '';
  const nessuna = !chromecast && !airplay
    ? `<div class="passo-tv"><h3>${ICON.tv}<span>Chromecast</span></h3>${lista(['Chromecast', 'Google TV'])}
      <p>Questo browser non permette di trasmettere sulla TV. Apri il tavolo con Chrome, oppure duplica lo schermo dalle impostazioni del telefono.</p>
      <p class="altri-link"><button class="link" type="button" data-act="cast" data-code="${code}">${ICON.aiuto}Come si fa</button></p></div>`
    : '';
  const trasmetti = chromecast + airplay + nessuna;
  return `<header class="foglio-testa"><h2 id="foglio-collega-titolo" class="titolo-tavolo">${ICON.tv}<span>Collega la TV</span></h2>${chiudiX}</header>
    ${trasmetti}
    <div class="passo-tv"><h3>${ICON.mondo}<span>TV con il browser</span></h3>${lista(['Samsung', 'LG', 'Fire TV Stick'])}
    <p>Sulla TV apri <b>${esc(hostSito())}/tv</b>. Poi inquadra il QR con la fotocamera, oppure scrivi qui il codice.</p>
    <form class="codice codice-collega" data-form="collega-tv" data-code="${code}" novalidate>
      <label class="codice-etichetta" for="collega-campo">Il codice della TV</label>
      <div class="codice-riga"><div class="caselle caselle-4"><input id="collega-campo" name="schermo" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" aria-label="Codice della TV, quattro lettere" required>${[0, 1, 2, 3].map((i) => `<span class="casella${i ? '' : ' attiva'}" aria-hidden="true"></span>`).join('')}</div>
        <button class="bt rosso" type="submit">${ICON.tv}<span>Collega</span></button></div>
      <p class="errore" role="alert" hidden></p>
    </form></div>
    <p class="altri-link"><a class="link" href="#/sulla-tv" data-nav>${ICON.aiuto}Tutti i modi per collegare la TV</a></p>`;
};
export function apriCollegaTv(code){ const d = finestra('foglio-collega', 'foglio-collega'); d.innerHTML = collegaTvHTML(code, { trasmette: castSupported(), iphone: suIphone(), mac: !suIphone() && /Macintosh/.test(globalThis.navigator?.userAgent || '') }); apri(d); }

/** Il codice del tuo posto (backlog 11): 4 cifre, solo tue e solo in partita (table.js lo manda solo a te). Da un
 *  altro telefono, con questo codice riprendi il posto mentre questo è scollegato. Le cifre una per una all'orecchio. */
export const codicePostoHTML = (c) => `<div class="voce-posto"><p class="voce-posto-riga"><span>Codice del posto${puntoInfo('Se cambi telefono, usa questo codice per riprendere il tuo posto al tavolo.', { di: 'Codice del posto' })}</span>${dato({ valore: c, voce: [...String(c)].join(' '), classe: 'dato-codice' })}</p></div>`;

/** L'impronta del mazzo (mazzo sigillato, G13): le stesse 8 cifre su ogni telefono e sulla TV, dal «Via!». Le cifre
 *  una per una all'orecchio. */
export const improntaHTML = (imp) => `<div class="voce-posto voce-impronta"><p class="voce-posto-riga"><span>Impronta del mazzo${puntoInfo('A fine partita puoi controllare che il mazzo sia rimasto lo stesso.', { di: 'Impronta del mazzo' })}</span>${dato({ valore: improntaCorta(imp), voce: [...improntaCorta(imp).replace(' ', '')].join(' '), classe: 'dato-codice' })}</p></div>`;

/** ctx: { code, st (vista del tavolo), modo (tv · telefoni · computer), vibra e oggi (le prove li fissano) } → html del menu.
 *  La tovaglia (tovaglie.js) solo per il capotavola e solo quando c'è da scegliere (nelle feste).
 *  Niente TV fissa (08 R1). «Quando tocca a te» solo dove il telefono sa vibrare (puoVibrare in turno.js: non Safari
 *  su iPhone, DA VERIFICARE SU IPHONE, e non il computer): una scelta che non fa niente non si mostra. */
export function menuTavoloHTML({ code, st, modo, vibra = puoVibrare(), oggi = new Date() }){
  const g = gameInfo(st?.table.game);
  const capo = !!st?.me?.capo, partita = st?.table.phase === 'partita';
  const uno = conferma() === 'uno', zitto = silenzioso(), conSuoni = suoni();
  // nel salotto c'è già il passo «Collega la TV» (S10): qui solo in partita e a fine partita (R1)
  // il capotavola che ha già la striscia «TV scollegata · Ricollega» sopra la mano non la ritrova anche qui (ridondanze)
  const ricollega = modo === 'tv' && st && !(st.table.tv > 0) && st.table.phase !== 'salotto' && !strisciaTV({ code }, st);
  // il titolo dice il gioco e il codice del tavolo, una volta sola: le voci sotto non li ripetono
  const titolo = g ? `${cartaGioco(g)}<span>${esc(g.name)}</span>` : '<span>Tavolo</span>';
  // ordine delle schermate (09/12, redesign/15): due sezioni con il titolo, «Il tavolo» (vale per tutti) e «Questo
  // telefono» (vale solo qui), poi «Lascia il tavolo» da solo in fondo; in partita, da seduti, le uscite sono due:
  // «Vai all'inizio» (il posto resta, guardia.js avvisa quando tocca a te) e «Lascia la partita» (si esce davvero)
  const tavolo = [
    g && st?.table.phase !== 'salotto' ? voce('regole', 'regole', 'Regole') : '',
    code === CODICE_CASA || tavoloSolo(st) ? '' : voce('invita', 'condividi', 'Invita', `data-code="${code}"`),   // al tavolo di casa (senza rete) e a un tavolo da soli (G26) non si invita nessuno
    st?.me && st.table.reazioni !== false && st.table.phase === 'salotto' && st.table.members.filter((m) => !m.bot).length > 1 ? voce('reazioni', 'reazione', 'Invia una reazione') : '',
    capo ? interruttore({ act: 'reazioni-si', acceso: st.table.reazioni !== false, val: st.table.reazioni !== false ? 'no' : 'si', icona: ICON.reazione, nome: 'Reazioni sulla TV', classe: 'voce-reazioni' }) : '',
    capo && haVoce(st.table.game) ? voce('foglio-voce', 'suono', passoDelGioco(st.table.game) ? 'Voce e ritmo' : 'Voce') : '',
    // «Chi può entrare» anche a partita cominciata (nel salotto c'è la sua sezione)
    capo && st.table.phase !== 'salotto' && (st.table.siApre || st.table.aperto) ? interruttore({ act: 'aperto', acceso: !!st.table.aperto, val: st.table.aperto ? 'no' : 'si', icona: ICON.mondo, nome: 'Aperto a tutti', info: NOTA_APERTO, classe: 'voce-aperto' }) : '',
    capo ? tovagliaHTML(st.table.tovaglia, oggi) : '',
    partita && st?.me?.codice ? codicePostoHTML(st.me.codice) : '',
    st?.table.impronta && st.table.phase !== 'salotto' ? improntaHTML(st.table.impronta) : '',
    ricollega ? voce('cast', 'tv', 'Ricollega la TV') : '',
    capo && partita ? voce('interrompi', 'ferma', 'Interrompi la partita') : '',
  ].join('');
  const telefono = `<fieldset class="voce-conferma"><legend><span>Conferma la carta</span>${puntoInfo('Con un tocco giochi la carta, se hai una sola mossa possibile. Con due tocchi prima scegli la carta e poi la giochi.', { di: 'Conferma la carta' })}</legend>
        <div class="pillole" role="radiogroup" aria-label="Conferma la carta">
          <button type="button" class="pillola" role="radio" aria-checked="${uno}" data-act="conferma" data-val="uno">Un tocco</button>
          <button type="button" class="pillola" role="radio" aria-checked="${!uno}" data-act="conferma" data-val="due">Due tocchi</button></div></fieldset>
      ${interruttore({ act: 'suoni', acceso: conSuoni, val: conSuoni ? 'no' : 'si', icona: ICON.suono, nome: 'Suoni', classe: 'voce-suoni' })}
      ${st?.table.audio?.voce && haVoce(st.table.game) && !(st.table.tv > 0) ? interruttore({ act: 'voce-qui', acceso: voceQui(), val: voceQui() ? 'no' : 'si', icona: ICON.voce, nome: 'La voce su questo telefono', classe: 'voce-qui' }) : ''}
      ${vibra ? interruttore({ act: 'silenzioso', acceso: !zitto, val: zitto ? 'no' : 'si', icona: ICON.vibra, nome: 'Vibra al tuo turno', classe: 'voce-turno' }) : ''}
      ${voceSchermoInteroHTML('voce')}
      ${code === CODICE_CASA ? '' : linguaHTML('voce')}
      <details class="voce-aperta" data-k="mt-mazzo"><summary>${ICON.carte}<span>Il tuo mazzo</span></summary><div class="scelta-mazzo">${deckPickerHTML()}</div></details>`;
  return `<header class="foglio-testa"><h2 id="menu-tavolo-titolo" class="titolo-tavolo">${titolo}${dato(codice(code))}</h2>${chiudiX}</header>
    <div class="voci">
      ${sezioneHTML('mt-tavolo', 'Il tavolo', tavolo)}
      ${personeHTML(st)}
      ${sezioneHTML('mt-telefono', 'Questo telefono', telefono)}
      ${!st?.me ? '' : partita && st.me.seat != null ? `<div class="voce-con-i">${voce('inizio', 'indietro', 'Vai all’inizio')}${puntoInfo('Il posto resta tuo. Ti avvisiamo quando tocca a te.', { di: 'Vai all’inizio' })}</div>${voce('lascia-partita', 'esci', 'Lascia la partita')}` : voce('esci', 'esci', 'Lascia il tavolo')}
    </div>`;
}
/** Le altre persone a un tavolo aperto a tutti: chiunque può segnalare, il capotavola può togliere. '' altrove. */
export function personeHTML(st){
  if (!st?.me || !st.table.anonimo) return '';
  const altri = st.table.members.map((m, i) => ({ m, i })).filter(({ m }) => !m.bot && m.id !== st.me.id);
  if (!altri.length) return '';
  const bt = (act, m, testo, voceIntera) => `<button type="button" class="btn testo" data-act="${act}" data-id="${m.id}" aria-label="${esc(voceIntera)}">${testo}</button>`;
  return sezioneHTML('mt-persone', 'Persone al tavolo', altri.map(({ m, i }) => `<div class="riga-persona">${persona({ nome: m.name, colore: coloreMembro(m, i), animale: m.animale })}<span class="riga-persona-azioni">${st.me.capo ? bt('togli', m, 'Togli', `Togli ${m.name}`) : ''}${bt('segnala', m, 'Segnala', `Segnala ${m.name}`)}</span></div>`).join(''));
}
/** «Segnala»: solo motivi pronti, niente da scrivere (services/table/src/table.js, «segnala»). */
export function segnalaHTML(m){
  return `${chiudiX}<h2 id="foglio-segnala-titolo">Perché vuoi segnalare ${esc(m.name)}?</h2>
    <div class="voci">${MOTIVI_SEGNALA.map(([k, testo]) => `<button type="button" class="voce" data-act="segnala-motivo" data-id="${m.id}" data-val="${k}"><span>${testo}</span></button>`).join('')}</div>
    <p class="nota">Chi viene segnalato da due persone deve lasciare il tavolo.</p>`;
}
export function apriSegnala(m){ if (!m || m.bot) return; const d = finestra('foglio-segnala', 'foglio-segnala'); d.innerHTML = segnalaHTML(m); apri(d); }
export function apriMenuTavolo(ctx){ const d = finestra('menu-tavolo', 'menu-tavolo'); d.innerHTML = menuTavoloHTML(ctx); apri(d); }
/** Ridisegna il menu se è aperto (cambio di mazzo, di conferma, della TV). */
export function aggiornaMenuTavolo(ctx){ const d = document.getElementById('menu-tavolo'); if (d?.open){ const det = d.querySelector('details')?.open; d.innerHTML = menuTavoloHTML(ctx); if (det) d.querySelector('details').open = true; } }

/** «Voce e ritmo» (foglio-voce.js): si ridisegna quando il tavolo cambia, tranne mentre si muove un cursore. */
export function apriFoglioVoce({ st }){ if (!st?.me?.capo) return; const d = finestra('foglio-voce', 'foglio-voce'); d.innerHTML = foglioVoceHTML(st, chiudiX); apri(d); }
function aggiornaFoglioVoce(st){
  const d = document.getElementById('foglio-voce');
  if (!d?.open || d.dataset.muove) return;
  if (!st?.me?.capo) return chiudiPiano(d);
  const html = foglioVoceHTML(st, chiudiX), ora = document.activeElement, k = d.contains(ora) ? [ora.dataset.act, ora.dataset.val, ora.dataset.volume] : null;
  if (d.dataset.html === html) return;
  d.innerHTML = html; d.dataset.html = html;
  if (k) [...d.querySelectorAll('button, input')].find((x) => x.dataset.act === k[0] && x.dataset.val === k[1] && x.dataset.volume === k[2])?.focus({ preventScroll: true });
}

/** Il foglio di un traguardo (cammino.js, traguardoHTML): si apre da «Il tuo cammino». */
export function apriTraguardo(html){ if (!html) return; const d = finestra('foglio-traguardo', 'foglio-traguardo'); d.innerHTML = `${chiudiX}${html}`; apri(d); }

// ---------- regole ----------
/** Le scelte del capotavola in cima al foglio delle regole (08 S13), con il ritmo del tavolo e il computer al posto di chi manca in fondo (backlog 28, G13): si
 *  ridisegnano quando il tavolo cambia. */
// ordine delle schermate (09/12, redesign/15): «Le vostre regole» è una sezione con il titolo (si sceglie); sotto, il
// testo delle regole (si legge), con i suoi titoli alla stessa misura
const scelteHTML = (st) => sezioneHTML('regole-scelte', 'Le vostre regole',
  `${opzioniHTML(GAMES[st.table.game].rules, st.table.options, { seats: st.table.members.length })}${passoDelGioco(st.table.game) ? '' : ritmoHTML(st.table.ritmo)}${GAMES[st.table.game]?.bot ? `${tempoHTML(st.table.tempo || 0, { aperto: !!st.table.aperto })}${sostitutoHTML(!!st.table.sostituto)}` : ''}`, { classe: 'regole-scelte' });
/** Il foglio delle regole del gioco id; opzioni: le varianti in uso al tavolo (null fuori dal tavolo). st: il tavolo,
 *  se a guardarlo è il capotavola nel salotto (con le scelte in cima). prova: «Fai un giro di prova» nel foglio
 *  ('nuova': in un'altra scheda, così chi è seduto non lascia il tavolo; false: niente, sulla TV). */
export function apriRegole(id, opzioni = null, st = null, { prova = 'nuova' } = {}){
  const g = gameInfo(id);
  if (!g) return;
  const d = finestra('foglio-regole', 'foglio-regole');
  const scelte = st?.me?.capo && st.table.phase === 'salotto' && st.table.game === id;
  d.dataset.gioco = id;
  // la testata resta ferma in cima mentre il foglio scorre: titolo a sinistra, chiusura a destra, niente sopra il testo
  d.innerHTML = `<header class="foglio-testa"><h2 id="foglio-regole-titolo">Regole · ${esc(g.name)}</h2>${chiudiX}</header>${scelte ? scelteHTML(st) : ''}${regoleHTML(id, { pre: 'f', opzioni, prova, frase: false })}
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
/** «Cambia» il nome (08 S16) e l'animale con il colore (G14): il modulo data-form="rinomina" lo gestisce main.js;
 *  animale e colore si salvano al tocco (main.js, data-act="animale" e "colore"). */
export function chiediNome(nome = '', { animale = null, colore = 0 } = {}){
  const d = finestra('foglio-nome', 'foglio-nome');
  d.innerHTML = `${chiudiX}<h2 id="foglio-nome-titolo">Chi sei al tavolo</h2>
    <form class="modulo-nome" data-form="rinomina" novalidate>
      <label class="campo"><span>Il tuo nome</span><input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" value="${esc(nome)}"></label>
      ${animale ? sceltaGiocatoreHTML({ animale, colore }) : ''}
      <button class="bt" type="submit">Salva</button>
      <p class="errore" role="alert" hidden></p></form>`;
  apri(d);
  d.querySelector('input')?.select();
}

/** Le reazioni rapide (G14): sei facce e sei frasi pronte; un tocco la manda e il foglio si chiude. */
export function apriReazioni(){
  const d = finestra('foglio-reazioni', 'foglio-reazioni');
  d.innerHTML = `${chiudiX}<h2 id="foglio-reazioni-titolo">Invia al tavolo</h2>
    <div class="reazioni-facce">${REAZIONI.map((r) => `<button type="button" class="reazione-faccia" data-act="reazione" data-r="${r.id}" aria-label="${r.voce}">${r.emoji}</button>`).join('')}</div>
    <div class="reazioni-frasi">${FRASI.map((r) => `<button type="button" class="chip" data-act="reazione" data-r="${r.id}">${esc(r.testo)}</button>`).join('')}</div>`;
  apri(d);
}

/** Solo l'animale e il colore (G14), dalla pagina del nome prima di sedersi: si salvano al tocco. */
export function chiediAnimale({ animale, colore = 0 }){
  const d = finestra('foglio-animale', 'foglio-animale');
  d.innerHTML = `${chiudiX}<h2 id="foglio-animale-titolo">Il tuo animale</h2>${sceltaGiocatoreHTML({ animale, colore })}
    <form method="dialog" class="foglio-piede"><button class="bt">Fatto</button></form>`;
  apri(d);
}

// ---------- contro chi (studio «Dove e contro chi», proposta 1) ----------
const CON_ACCOUNT = 'Potete giocare nella stessa stanza o a distanza. Per aprire il tavolo serve un account.';
const APERTO_CON_ACCOUNT = 'Per aprire il tavolo serve un account.';
/** «Con chi è su Desco»: se un tavolo c'è già lo si dice, così si sa che ci si siede con una persona. */
const notaAperto = (id, m) => (tavoliAperti(id).length ? 'Adesso c’è un tavolo con un posto libero' : notaAccount() ? `${m.nota}. ${APERTO_CON_ACCOUNT}` : m.nota);
/** Dopo il gioco una domanda sola: «Con gli amici» (qui o lontani) o «Contro il computer». Dove si vede il tavolo e
 *  gli inviti si scelgono poi nel tavolo, uguale nei due casi. La scelta dell'ultima volta per questo gioco è segnata
 *  «Ultima volta». Contro il computer spento, con il motivo, solo nei giochi senza computer (Mercante in fiera).
 *  scheda: il foglio si apre dalla scheda del gioco (non serve il collegamento alle regole). */
export function scegliModo(id, { scheda = false } = {}){
  const g = gameInfo(id);
  if (!g) return;
  const p = GAMES[id]?.rules.players, minimo = p ? (p.allowed ? Math.min(...p.allowed) : p.min) : 2;
  const ultimo = modoDelGioco(id);
  const d = finestra('foglio-modi', 'foglio-modi');
  const scelta = (m) => {
    const no = m.id === 'computer' && !g.computer;
    const segno = !no && m.id === ultimo ? '<em class="modo-segno">Ultima volta</em>' : '';
    // chi è fuori dall'account lo sa prima di toccare (G26): prima lo scopriva dopo, ed era il punto in cui si andava via
    const nota = no ? `Almeno ${minimo} persone` : m.id === 'amici' && notaAccount() ? CON_ACCOUNT : m.id === 'aperto' ? notaAperto(id, m) : m.nota;
    return `<button type="button" class="modo-scelta${m.id === ultimo ? ' segnato' : ''}" data-act="modo-gioco" data-modo="${m.id}" data-id="${g.id}"${no ? ' disabled' : ''}>
      <span class="modo-tondo" data-modo="${m.id}">${ICON[m.icon]}</span><span class="modo-testo"><b>${m.nome}</b>${nota ? `<small>${nota}</small>` : ''}</span>${segno}</button>`;
  };
  d.innerHTML = `${chiudiX}<span class="foglio-scena" data-gioco="${g.id}" aria-hidden="true">${locandina(g.id)}</span><h2 id="foglio-modi-titolo"><span>${esc(g.name)}</span></h2>
    ${scheda ? '' : `<p class="modi-frase">${esc(g.breve || g.tagline)}</p>`}
    <div class="modi-scelta">${modiDi(id).map(scelta).join('')}</div>
    ${scheda ? '' : `<p class="modi-piede"><a class="link" href="#/gioco/${g.id}" data-nav>${ICON.regole}Come si gioca</a></p>`}`;
  apri(d);
  // chi arriva da un link (/cucu) può toccare «Gioca» prima che si sappia chi è entrato: la nota arriva appena si sa
  contoPronto().then(() => { const n = d.querySelector('.modo-scelta[data-modo="amici"] small'); if (n && notaAccount()) n.textContent = CON_ACCOUNT; }).catch(() => {});
}

// ---------- cambia gioco (08 S27) ----------
/** Con p persone (i computer non contano): va, va con il computer (bot), o il motivo per cui no, con le parole del
 *  salotto («Manca 1 giocatore», «Siete troppi: si gioca in 4»). */
function adatto(id, p){
  const rules = GAMES[id].rules, pl = rules.players;
  const ok = pl.allowed || Array.from({ length: pl.max - pl.min + 1 }, (_, i) => pl.min + i);
  if (seatsAllowed(rules, p)) return { si: true };
  if (ok.some((k) => k > p) && GAMES[id].bot) return { si: true, bot: true };
  return { si: false, motivo: mancano(rules, p) };
}
/** Sotto il nome: «con il computer» (l'icona del computer e la parola) o il motivo per cui no (una frase). */
const notaRiga = (a) => (a.bot ? `<span class="gioco-riga-nota">${ICON.bot}<span>con il computer</span></span>`
  : a.motivo ? `<span class="gioco-riga-nota">${esc(a.motivo)}</span>` : '');
/** Il catalogo per cambiare gioco: prima quelli che vanno, poi gli altri spenti con il motivo; in ogni gruppo
 *  l'ordine del catalogo (nelle feste prima il Natale). Contro il computer (da soli) i giochi senza computer restano tra gli altri, con il
 *  motivo. ctx: { st } → html. */
export function cambiaGiocoHTML({ st, oggi = new Date() }){
  const p = st.table.members.filter((m) => !m.bot).length;
  const scaffali = scaffaliOra(oggi);
  const lista = giocabili().filter((x) => x.id !== st.table.game && (!st.table.anonimo || siApre(x.id)))
    .sort((a, b) => scaffali.indexOf(a.categoria) - scaffali.indexOf(b.categoria))
    .map((x) => ({ x, a: adatto(x.id, p) }));
  // la scena del gioco in piccolo, il nome e le persone e i minuti come nel catalogo (solo per l'occhio: il nome del pulsante è
  // il gioco con la sua nota)
  const riga = ({ x, a }) => `<button type="button" class="gioco-riga${a.bot || a.motivo ? ' con-nota' : ''}" data-act="gioco" data-id="${x.id}" ${a.si ? '' : 'disabled'}><span class="gioco-miniatura" data-gioco="${x.id}" aria-hidden="true">${locandina(x.id)}</span><b>${esc(x.name)}</b>${datiHTML([giocatori(x), durata(x)], { classe: 'gioco-riga-dati', nascosta: true })}${notaRiga(a)}</button>`;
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

// ---------- dal tavolo: Invita e il computer seduto (09 §4, studio «Dove e contro chi») ----------
/** Invita (il posto vuoto, «Invita» nel menu «⋯»): «A distanza» è diventato questo foglio. Per chi è qui il QR e il
 *  codice (il lettore di schermo lo legge lettera per lettera), per chi è lontano «Manda il link». */
export const invitaHTML = (code) => `${chiudiX}<h2 id="foglio-invita-titolo">Invita</h2>
    <section class="invita-parte" aria-labelledby="invita-qui"><h3 id="invita-qui">Per chi è qui</h3>
      <div class="invita-corpo"><div class="invita-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(code))}</div>
      <p class="invita-codice"><b aria-hidden="true">${code}</b><span aria-hidden="true">${esc(hostSito())}</span>${soloVoce(`Codice del tavolo: ${[...code].join(' ')}. Apri ${hostSito()} per entrare.`)}</p></div></section>
    <section class="invita-parte" aria-labelledby="invita-lontano"><h3 id="invita-lontano">Per chi è lontano</h3>
      <button type="button" class="bt" data-act="condividi" data-code="${code}">${ICON.condividi}<span>Invia il link</span></button></section>`;
/** Lo stesso invito dentro il tavolo, sul computer largo: il codice QR da inquadrare subito, senza aprire il foglio. */
export const invitaQuiHTML = (code) => `<section class="sezione invita-qui" aria-labelledby="sz-invita-qui"><div class="invita-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(code))}</div>
    <div class="invita-qui-testo"><h2 class="sezione-titolo" id="sz-invita-qui">Fai entrare gli altri</h2><p>Inquadrano il codice QR con il telefono, oppure aprono <b>${esc(hostSito())}</b> e scrivono <b class="invita-qui-codice">${code}</b>.</p>
    <button type="button" class="bt vetro" data-act="condividi" data-code="${code}">${ICON.condividi}<span>Invia il link</span></button></div></section>`;
/** Il messaggio che parte con «Manda il link» (main.js, condividi): chi aspetta, il gioco, il link e il codice per chi
 *  lo scrive a mano. chi: il nome di chi invita; nome: il gioco scelto, se c'è. */
export const testoInvito = (code, url, nome = '', chi = '') => `${chi ? `${chi} ti aspetta` : 'Ti aspettano'} ${nome ? `a ${nome}` : 'al tavolo'}. ${url} · codice ${code}`;
export function apriInvita(code){
  const d = finestra('foglio-invita', 'foglio-invita');
  d.innerHTML = invitaHTML(code);
  apri(d);
}
/** Il computer seduto, toccato dal capotavola nel salotto: il suo livello (tre scelte con una riga ciascuna) e
 *  «Togli». Il livello cambia subito al tavolo; il foglio resta aperto. m: il computer al tavolo. */
export function livelloHTML(m){
  return `${chiudiX}<h2 id="foglio-computer-titolo">${ICON.bot}<span>${esc(m.name)}</span></h2>
    <div class="livelli" role="radiogroup" aria-label="Livello">${LIVELLI.map((l, i) => `<button type="button" class="livello-scelta" role="radio" aria-checked="${m.bot === l.id}" data-act="bot-livello" data-id="${m.id}" data-val="${l.id}" aria-label="${esc(`${l.name}. ${l.nota}`)}"><span class="forza" aria-hidden="true">${[0, 1, 2].map((n) => `<i${n <= i ? ' class="si"' : ''}></i>`).join('')}</span><b>${l.name}</b></button>`).join('')}</div>
    <div class="barra-scelte"><button type="button" class="bt vetro" data-act="via-bot" data-id="${m.id}">${ICON.chiudi}<span>Togli</span></button>
      <form method="dialog"><button class="bt"><span>Fatto</span></button></form></div>`;
}
/** Apre il foglio del computer id (solo il capotavola, nel salotto). */
export function apriComputer(ctx, id){
  const m = ctx.st?.table.members.find((x) => x.id === id && x.bot);
  if (!m || !ctx.st.me?.capo || ctx.st.table.phase !== 'salotto') return;
  const d = finestra('foglio-computer', 'foglio-computer');
  d.dataset.id = id;
  d.innerHTML = livelloHTML(m);
  apri(d);
}
// ---------- «Controlla la partita» (mazzo sigillato, G13): i controlli li fa il telefono (controlla.js) ----------
export function apriControlla(st, calcola){
  if (!st?.prova) return;
  const d = finestra('foglio-controlla', 'foglio-controlla');
  let corpo;
  try { corpo = controllaHTML(st, calcola()); } catch { corpo = '<p class="nota">Questa partita non si può controllare.</p>'; }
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

/** I fogli aperti seguono il tavolo: il livello del computer, le scelte delle regole del capotavola. */
export function aggiornaFogli(ctx){
  aggiornaFoglioVoce(ctx?.st);
  const st = ctx.st;
  if (!st) return;
  // il foglio dei controlli resta della sua partita: con la partita nuova si chiude
  const fc = document.getElementById('foglio-controlla');
  if (fc?.open && (!st.prova || fc.dataset.impronta !== (st.table.impronta || ''))) chiudiPiano(fc);
  // il foglio del computer segue il suo livello; si chiude se il computer non c'è più (Togli) o la partita parte
  const pc = document.getElementById('foglio-computer');
  const bot = pc?.open && st.table.members.find((m) => m.bot && m.id === pc.dataset.id);
  if (bot && st.me?.capo && st.table.phase === 'salotto') pc.innerHTML = livelloHTML(bot);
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
