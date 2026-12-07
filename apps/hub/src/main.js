// Tavolata · app del Gaming Hub. Una sola pagina con tre volti: menu (#/, #/giochi, #/gioco/ID…), telefono al tavolo
// (#/t/CODICE), TV come tavolo comune (#/tv/CODICE: la pagina che si trasmette). Le regole stanno sul tavolo
// autorevole: qui si disegna e si propone. Questo file tiene lo stato, i percorsi e gli eventi; le schermate sono in
// menu.js (fuori dal tavolo), salotto.js (nome, attesa e salotto sul telefono), partita.js (telefono in partita),
// tv.js (la TV), menu-tavolo.js (fogli sopra il tavolo: «⋯», regole, conferme), cast.js (trasmissione).
// Le carte in cards.js, il movimento in motion.js. Rotte e percorsi: docs/gaming-hub/redesign/00-direzione-creativa.md §5.
import '@fontsource/lilita-one';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './cards.css';
import { gameInfo } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import briscolaUI from '../../../games/briscola/ui.js';
import tombolaUI from '../../../games/tombola/ui.js';
import scopaUI from '../../../games/scopa/ui.js';
import '../../../games/scopa/style.css';
import setteEMezzoUI from '../../../games/sette-e-mezzo/ui.js';
import '../../../games/sette-e-mezzo/style.css';
import mercanteUI from '../../../games/mercante-in-rete/ui.js';
import '../../../games/mercante-in-rete/style.css';
import scoponeUI from '../../../games/scopone/ui.js';
import '../../../games/scopone/style.css';
import rubamazzoUI from '../../../games/rubamazzo/ui.js';
import '../../../games/rubamazzo/style.css';
import tressetteUI from '../../../games/tressette/ui.js';
import '../../../games/tressette/style.css';
import cucuUI from '../../../games/cucu/ui.js';
import '../../../games/cucu/style.css';
import scala40UI from '../../../games/scala-40/ui.js';
import '../../../games/scala-40/style.css';
import burracoUI from '../../../games/burraco/ui.js';
import '../../../games/burraco/style.css';
import { installCardSymbols, setDeck, setIndici } from './cards.js';
import { morph, snapshot, play } from './motion.js';
import { dopoDisegno as scene, azzeraScene, spazioScene } from './scena.js';
import { creaCoda, fattoreRitmo } from './coda.js';
import { avviso } from './avviso.js';   // avviso breve (toast) in basso
import { connectTable, createTableOnline, savedName, saveName, guestKey, AVVISI_RETE } from './net.js';
import { sveglia } from './sveglia.js';   // schermo acceso: TV e telefono seduto in partita
import { initCast, castTo, castHelp, prepareCast, stopCast, onAir, joinUrl } from './cast.js';
import { stagioneFeste, menuScreen, sceltaComputer, ricordaComputer, modoDi, modoScelto } from './menu.js';
import { pioggia } from './pioggia.js';
import { installaGesti } from './gesti.js';
import { opzioniValide, scelteTavolo } from './regole.js';
import { ICON } from './icons.js';
import { lobbyHTML, nomeHTML, iniziataHTML, aspettaHTML, goneHTML, altroCapo, postiDaRiprendere } from './salotto.js';
import { phoneGameHTML, adattaBarra } from './partita.js';
import { tvScreen } from './tv.js';
import { apriMenuTavolo, aggiornaMenuTavolo, apriRegole, chiediConferma, confermato, chiudiConferma, chiudiFogli, scegliModo, chiediNome, apriCambiaGioco, chiudiPiano, apriInvita, apriComputer, aggiornaFogli, testoInvito, apriPrese, aggiornaPrese, apriControlla } from './menu-tavolo.js';
import { rispondi, annota, esito as esitoControlli } from './controlla.js';
import { memo, ricordo, forgetSeat, ricordaPosto, ricordaTavolo, dimenticaTavolo, setConferma, annulla, setAnnulla, suoni, setSuoni, voce, rivediAiuti, silenzioso, setSilenzioso } from './store.js';
import { avvisoTurno, NASTRO } from './turno.js';
import { suona, leggi } from './suoni.js';
import { schermoLeghe, azioneLeghe, moduloLeghe, rigaLegaHTML, haLeghe, esitoLegaHTML, testoInterrompi, VISTE_LEGHE, CODICE_LEGA_RE } from './leghe.js';
import { dato } from './dati.js';

const UI = { briscola: briscolaUI, tombola: tombolaUI, scopa: scopaUI, 'sette-e-mezzo': setteEMezzoUI, 'mercante-in-rete': mercanteUI, scopone: scoponeUI, rubamazzo: rubamazzoUI, tressette: tressetteUI, cucu: cucuUI, 'scala-40': scala40UI, burraco: burracoUI };
const app = document.getElementById('app');
const CODE_RE = /^[A-HJ-NP-Z]{5}$/;
// la stagione delle feste cambia solo le decorazioni (bordo, stellina, nastrino): MAI l'ordine, Classici sempre prima
if (stagioneFeste()) document.documentElement.dataset.stagione = 'feste';
installCardSymbols();

let conn = null;            // collegamento al tavolo corrente
let shown = null;           // ultimo stato disegnato
let sel = null;             // carta scelta sul telefono
let link = 'ok', lastError = '', intent = null, screenKey = '', tvHint = false;
let prep = null;            // preparazione «contro il computer» della pagina aperta
let leaving = null;         // codice del tavolo che si sta lasciando (aspetta la conferma del server)
let leavingTo = '#/';       // dove si va dopo averlo lasciato (il catalogo, se il tavolo era vuoto: 08 S8)
let leavingModo = null, leavingTimer = null;   // il modo del tavolo da rimettere se l'uscita non c'è (restaSeduto)
let aperto = null;          // codice del tavolo di questa pagina (per chiudere il tavolo vuoto quando si torna indietro)
let nomeRifiutato = false;  // il saluto con il nome ricordato non è passato (tavolo pieno…): si chiede il nome
let aprendo = false;        // un tavolo si sta aprendo (niente doppio tocco)
let helloKey = null;        // fase del tavolo in cui ci si è già presentati (chi arriva tardi si ripresenta da solo)
let lastPhase = null;
let rinviato = false;       // un disegno chiesto durante un trascinamento: si fa quando il dito si alza
let scambio = null;         // il capotavola scambia le coppie (backlog 3): { primo: id della prima pedina toccata o null }
let riprendo = null;        // questo telefono riprende un posto (backlog 11): { id } chiesto al capotavola, { codice: true }
let chiesta = null;         // la richiesta di un posto che il capotavola sta guardando (backlog 11): «id:at»
// quando tocca a te (turno.js, backlog 25): vibrazione breve sul passaggio del turno e il titolo «Tocca a te · Tavolata»
const turno = avvisoTurno({ silenzioso, suono: () => suona('turno', suoni) });
// i gesti sulle carte (10, gesti.js): prima di ogni disegno, perché render() e mostra() li chiedono
const gesti = installaGesti({
  radice: app,
  // solo sul telefono seduto in partita; i giochi senza bersagli/lascia restano al solo tocco
  ui: () => (route().page === 'telefono' && shown?.view && shown.me?.seat != null && shown.table.phase === 'partita' ? UI[shown.table.game] : null),
  stato: () => shown,
  ultimo: () => coda.ultimo(),
  sel: () => sel,
  esegui,
  // a gesto finito: prima gli stati arrivati nel frattempo, altrimenti un disegno (riaccende i punti d'arrivo)
  riprendi: () => {
    rinviato = false;
    if (!coda.riprendi()) render();
  },
});
// la coda degli stati (coda.js, backlog 19 e 28): fotogrammi dall'ultimo stato in coda, scene in fila accorciate,
// pause raddoppiate con il ritmo «calmo». A metà trascinamento la mano non cambia: gli stati aspettano (10 §2).
const coda = creaCoda({ uiDi: (st) => UI[st.table.game], fermo: () => gesti.occupato(), mostra });

// ---------- percorso ----------
const route = () => {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] === 't' && CODE_RE.test(h[1] || '')) return { page: 'telefono', code: h[1] };
  if (h[0] === 'tv' && CODE_RE.test(h[1] || '')) return { page: 'tv', code: h[1] };
  if (h[0] === 'modo' && modoDi(h[1])) return { page: 'menu', view: 'modo', modo: h[1] };
  if (h[0] === 'giochi') return { page: 'menu', view: 'giochi', cat: ['classici', 'natale'].includes(h[1]) ? h[1] : null };
  if (h[0] === 'gioco' && gameInfo(h[1])){
    const g = gameInfo(h[1]);
    if (h[2] === 'regole' && GAMES[h[1]]) return { page: 'menu', view: 'regole', id: h[1] };
    if (h[2] === 'computer' && g.stato === 'gioca') return { page: 'menu', view: 'computer', id: h[1] };
    return { page: 'menu', view: 'gioco', id: h[1] };
  }
  if (['entra', 'mazzo', 'come'].includes(h[0])) return { page: 'menu', view: h[0] };
  if (h[0] === 'leghe') return { page: 'menu', view: h[1] === 'nuova' ? 'lega-nuova' : 'leghe' };
  if (h[0] === 'lega' && CODICE_LEGA_RE.test(h[1] || '')) return { page: 'menu', view: 'lega', code: h[1] };
  return { page: 'menu', view: 'inizio' };
};
const go = (hash) => { location.hash = hash; };
/** Disegna una schermata. Stessa schermata: si cambia solo ciò che è cambiato (e, in partita, le carte scorrono). */
function paint(key, html, moving = false){
  if (key === screenKey && key.startsWith('fermo:')) return;
  if (key === screenKey){
    const before = moving ? snapshot(app) : null;
    morph(app, html);
    // la scena prima del movimento: il suo posto si sceglie sulle posizioni finali (durante il volo le carte sono altrove)
    if (moving) scene(app, { ridotta: ridotta(), spazio: partitaDi(shown), ritmo: fattoreRitmo(shown) });
    if (moving) play(app, before);
    return;
  }
  const fresh = !screenKey.startsWith(key.split(':')[0]);
  screenKey = key;
  app.innerHTML = html;
  if (moving && fresh) play(app, null, { deal: true });
  // scene degli eventi (13 §5): su una schermata nuova gli eventi già successi si segnano come visti, senza scena
  scene(app, { nuova: true, spazio: partitaDi(shown) });
}
/** Quale partita del tavolo è (le chiavi delle scene ripartono a ogni partita): il gioco e quante partite sono
 *  cominciate in questa scheda (scena.js, spazioScene; anche dopo «Interrompi», un cambio di regole o un «Ancora» perso
 *  mentre la scheda era scollegata). Si conta a ogni stato mostrato, fotogrammi compresi (step): partitaDi(shown) dice
 *  lo spazio dell'ultimo. */
const contaPartite = spazioScene();
let spazio = '';
const partitaDi = (st) => (st ? spazio : '');
/** Al telefono, quando la partita è anche sulla TV (trasmessa o collegata in modo TV), le scene si fermano al livello 2. */
const ridotta = () => { const r = route(); return r.page === 'telefono' && !!r.code && (onAir(r.code) || (modoTavolo(r.code, shown) === 'tv' && shown?.table?.tv > 0)); };
function refresh(){ const r = route(); if (r.page === 'menu') renderMenu(r); else render(); aggiornaMenuTavolo(ctxTavolo()); aggiornaFogli(ctxTavolo()); aggiornaPrese(preseOra()); }
/** Le prese in chiaro a fine smazzata (backlog #7), per il foglio del telefono: '' se non c'è niente da contare. */
function preseOra(){ return route().page === 'telefono' && shown?.view ? UI[shown.table.game]?.prese?.(shown) || '' : ''; }
/** Il telefono ha un posto nella partita in corso: il tavolo non lo lascia uscire (cast.js: «Prima finisci la partita»). */
const inPartita = () => route().page === 'telefono' && shown?.table.phase === 'partita' && shown.me?.seat != null;
initCast({ refresh, route: () => ({ ...route(), inPartita: inPartita() }) });

// ---------- menu ----------
function renderMenu(r){
  // le leghe (leghe.js) arrivano dalla rete: quando ci sono si ridisegna la stessa pagina, se è ancora quella
  const { key, html } = VISTE_LEGHE.has(r.view) ? schermoLeghe(r, { rid: () => { const q = route(); if (q.view === r.view && q.code === r.code) renderMenu(q); } }) : menuScreen(r, { prep });
  paint(key, html);
}
/** Apre un tavolo nuovo e ci entra. extra: { game?, modo: 'tv' | 'telefoni' | 'computer', opzioni?, ritmo?, solo?: { posti, livello }, lega? }
 *  schermo: «Usa come tavolo» dalla pagina d'inizio, sugli schermi da 600 px in su (01-voce-degli-utenti.md §6.1,
 *  voce 5): questo schermo va dritto alla pagina della TV (#/tv/CODICE), senza nome e senza posto; il QR c'è subito e il
 *  primo telefono che entra è il capotavola (table.js, capoOf). Il tavolo non si ricorda tra gli ultimi: qui non c'è un
 *  posto. */
async function openTable(extra, { schermo = false } = {}){
  const box = app.querySelector('.errore');
  if (aprendo) return;
  aprendo = true;
  try {
    const code = await createTableOnline();
    if (schermo) return go(`#/tv/${code}`);
    intent = extra || null;
    tvHint = extra?.modo === 'tv';
    if (extra?.modo) memo.set(`tavolata.modo.${code}`, extra.modo);
    ricordaTavolo(code, extra?.game);
    go(`#/t/${code}`);
  } catch (e){
    if (box){ box.textContent = e.message; box.hidden = false; } else avviso(e.message);
  } finally { aprendo = false; }
}
/** Il tavolo è vuoto: solo il capotavola (i computer non contano), partita mai iniziata (08 S8). */
const tavoloVuoto = (st) => !!st?.me?.capo && st.table.phase === 'salotto' && !st.table.played && st.table.members.filter((m) => !m.bot).length === 1;
/** Il catalogo del modo di questo tavolo (o dell'ultimo scelto), per tornarci da un tavolo vuoto. */
const catalogo = (code) => { const m = modoDi(memo.get(`tavolata.modo.${code}`))?.id || modoScelto(); return m ? `#/modo/${m}` : '#/'; };

// ---------- tavolo: comune ----------
/** I suoni di uno stato disegnato (suoni.js): la nota di fine partita, una volta, sul telefono; sulla TV la voce che legge il
 *  numero della Tombola appena uscito. Mai sul primo stato dopo il collegamento: chi apre la pagina non ha visto cambiare niente. */
const visto = { fase: undefined, ultimo: undefined };
function suoniDelloStato(st){
  const tel = route().page === 'telefono', fase = st.table.phase, ultimo = st.view?.last ?? null;
  if (tel && visto.fase !== undefined && visto.fase !== 'fine' && fase === 'fine') suona('fine', suoni);
  if (!tel && st.table.game === 'tombola' && visto.ultimo !== undefined && ultimo != null && ultimo !== visto.ultimo && voce()) leggi(ultimo);
  visto.fase = fase; visto.ultimo = ultimo;
}
/** Uno stato (o un fotogramma) della coda diventa quello sullo schermo (coda.js). */
function mostra(st){
  shown = st;
  spazio = contaPartite(shown);
  // la scelta sopravvive all'aggiornamento solo se ha ancora senso; i giochi che scelgono più carte decidono da sé (keep)
  const kept = UI[shown.table.game]?.keep;
  if (kept) sel = kept(shown, sel);
  else if (sel && typeof sel === 'string' && !shown.legal?.some((a) => a.card === sel)) sel = null;
  render();
  // tocca a te (turno.js): lo stesso segnale del nastro «Tocca a te» appena disegnato; vibra sul passaggio del turno,
  // non a ogni disegno
  turno.mostra(shown, { telefono: route().page === 'telefono', nastro: !!app.querySelector(NASTRO) });
  if (mossaInAttesa) turno.giocata();   // uno stato arrivato nel secondo di «Annulla»: la carta è ancora giocata
  suoniDelloStato(shown);
  aggiornaMenuTavolo(ctxTavolo());
  aggiornaFogli(ctxTavolo());
  aggiornaPrese(preseOra());
}
function follow(st){
  const r = route();
  if (leaving && leaving === r.code){
    // «Lascia il tavolo» o questo schermo come tavolo: appena il server conferma (non c'è più il proprio posto) si esce
    if (!st.me) return esciDavvero();
    // il via è arrivato al tavolo prima dell'«esci»: il posto resta (table.js risponde 'iniziata'), il telefono pure
    if (st.table.phase === 'partita' && st.me.seat != null) restaSeduto();
  }
  // intenzione presa dal menu: il capotavola sceglie subito il gioco (con le regole scelte) e, contro il computer,
  // chiama i computer che servono con il livello scelto e dà il via (00 §5.3, P1)
  if (intent && st.me?.capo && st.table.phase === 'salotto'){
    const it = intent; intent = null;
    const opts = it.opzioni && Object.keys(it.opzioni).length ? { options: it.opzioni } : {};
    if (it.game) conn.send({ t: 'gioco', game: it.game, ...opts });
    if (it.lega) conn.send({ t: 'lega', code: it.lega });   // «Gioca per la lega» (leghe.js)
    if (it.ritmo && it.ritmo !== 'normale') conn.send({ t: 'ritmo', ritmo: it.ritmo });   // scelto contro il computer (backlog 28)
    if (it.solo){
      for (let i = 1; i < it.solo.posti; i++) conn.send({ t: 'bot', level: it.solo.livello });
      conn.send({ t: 'via' });
    }
  }
  // chi arriva tardi: quando la partita non è più in corso si ripresenta da solo (con il server di oggi entra nel
  // salotto; con quello nuovo anche a partita finita). Nella fase del primo stato il saluto l'ha già mandato net.js.
  const fase = `${st.table.phase}:${st.table.played}`;
  if (helloKey == null) helloKey = fase;
  else if (!st.me && st.table.phase !== 'partita' && savedName() && !leaving && helloKey !== fase){ helloKey = fase; conn.hello(savedName()); }
  if (st.me){
    ricordaTavolo(r.code, st.table.game);
    // ricordo della prima partita (04 §5.2: O1, O3): oggi nessun aiuto lo legge (01-voce-degli-utenti.md P15)
    if (st.table.phase === 'fine' && lastPhase === 'partita' && st.me.seat != null){
      ricordo.set('tavolata.intro', '1');
      ricordo.set(`tavolata.giocato.${st.table.game}`, (Number(ricordo.get(`tavolata.giocato.${st.table.game}`)) || 0) + 1);
    }
  }
  lastPhase = st.table.phase;
  // mazzo sigillato (controlla.js): al «Via!» il proprio numero per il mazzo; in partita le carte della propria mano
  rispondi(st, (m) => conn?.send(m));
  annota(st);
  riprendiPosto(st);
  richiestaCapo(st);
  coda.accoda(st);
}
/** Riprendi il tuo posto (backlog 11), sul telefono nuovo: il capotavola ha detto sì, ci si presenta con la propria
 *  chiave (che ora apre il posto) e senza nome (il posto tiene il suo); no, o il posto è tornato collegato: lo si dice.
 *  Seduto, il nome del posto diventa il nome di questo telefono, anche per il collegamento (conn.nome): i saluti dopo,
 *  a ogni ricollegamento, mandano quello e non rinominano il posto. Finita o interrotta la partita, la richiesta
 *  finisce con lei, senza avvisi. */
function riprendiPosto(st){
  if (st.me){ if (riprendo){ riprendo = null; conn?.nome(st.me.name); } return; }
  if (riprendo && st.table.phase !== 'partita'){ riprendo = null; return; }
  if (!riprendo?.id || st.posto?.id !== riprendo.id) return;
  if (st.posto.stato === 'si' && !riprendo.ciao){ riprendo.ciao = true; conn?.send({ t: 'ciao', name: '', key: guestKey() }); }
  if (st.posto.stato === 'no'){ riprendo = null; mostraErrore('Il posto resta all’altro telefono.'); }
}
/** Sul telefono del capotavola, in partita: un telefono nuovo chiede il posto di chi è scollegato (backlog 11). Una
 *  domanda alla volta; se la richiesta sparisce (risolta, il posto è tornato collegato) la domanda si chiude. */
function richiestaCapo(st){
  const rq = st.me?.capo ? (st.richieste || []) : [];
  const k = (x) => `${x.id}:${x.at}`;
  if (chiesta && !rq.some((x) => k(x) === chiesta)){ chiudiConferma(chiesta); chiesta = null; }
  if (chiesta || !rq.length) return;
  const x = rq[0], m = st.table.members.find((y) => y.id === x.id);
  if (!m) return;
  chiesta = k(x);
  // una conferma prima di una cosa che non si annulla (scrittura-tavolata): la domanda con il verbo, le conseguenze, il
  // pulsante con lo stesso verbo e «Annulla» (che dice no al telefono nuovo)
  const altro = x.nome && x.nome.toLowerCase() !== m.name.toLowerCase() ? [`Sul telefono nuovo c’è scritto ${x.nome}.`] : [];
  chiediConferma({ titolo: `Passi il posto di ${m.name} al telefono nuovo?`, testo: [...altro, `Le carte di ${m.name} vanno lì. Il telefono di prima non apre più il posto.`],
    si: 'Passa il posto', no: 'Annulla', tag: chiesta,
    onSi: () => conn?.send({ t: 'conferma-posto', id: x.id, si: true }),
    onNo: () => conn?.send({ t: 'conferma-posto', id: x.id, si: false }) });
}
function enter(r){
  // tornare indietro (anche con il tasto del telefono) da un tavolo vuoto lo chiude, senza domande (08 S8)
  if (conn && aperto && r.page === 'menu' && !leaving && tavoloVuoto(shown)) chiudiVuoto(aperto);
  aperto = r.page === 'telefono' ? r.code : null;
  nomeRifiutato = false;
  gesti.azzera();
  conn?.close(); conn = null; shown = null; coda.svuota(); sel = null; link = 'ok'; lastError = '';
  helloKey = null; lastPhase = null; scambio = null; riprendo = null; chiesta = null;
  turno.azzera();
  if (leaving && leaving !== r.code) leaving = null;
  document.getElementById('aiuto-tv')?.close?.();
  chiudiFogli();
  azzeraScene();
  // che schermo è: la pagina della TV (letta da lontano) o un telefono/computer in mano (05 §4.3, PL-B B7)
  document.documentElement.dataset.schermo = r.page === 'tv' ? 'tv' : 'telefono';
  if (r.page === 'menu'){
    document.body.dataset.pagina = 'menu';
    if (r.view === 'modo') ricordo.set('tavolata.modo', r.modo);   // l'ultimo modo scelto (08 S4)
    // la preparazione contro il computer: nella rotta /computer e nella scheda in modo computer (08 S9)
    prep = r.view === 'computer' || (r.view === 'gioco' && modoScelto() === 'computer') ? sceltaComputer(r.id) : null;
    screenKey = '';
    sveglia.vuoi(false);
    renderMenu(r);
    scrollTo(0, 0);
    return;
  }
  screenKey = '';
  document.body.dataset.pagina = r.page;
  conn = connectTable({
    code: r.code, role: r.page === 'tv' ? 'tv' : 'p', name: r.page === 'tv' ? '' : savedName(),
    onState: follow,
    onError: (e) => {
      // chi arriva tardi riceve «la partita è già iniziata»: la pagina lo dice già, niente avviso
      if (e.code === 'iniziata' && !shown?.me) return;
      // il nome ricordato non basta (tavolo pieno, nome vuoto): si mostra il modulo del nome con l'errore
      if (['pieno', 'nome', 'chiave'].includes(e.code) && !shown?.me) nomeRifiutato = true;
      if (['codice', 'posto'].includes(e.code) && !shown?.me) riprendo = null;   // il posto non si riprende (backlog 11)
      gesti.errore();   // una carta lasciata dal dito che aspettava il tavolo torna in mano
      turno.giocata(false);   // e se toccava a te, il titolo lo dice di nuovo
      mostraErrore(e.msg || 'Ora non si può.');
    },
    // 'assente' arriva solo dopo un 404 vero del tavolo (net.js); gli altri stati senza collegamento hanno una barra
    // (e il titolo torna «Tavolata»: niente «Tocca a te» per un tavolo che non c'è più)
    onLink: (s) => { link = s; if (s === 'assente'){ dimenticaTavolo(r.code); turno.azzera(); } render(); },
  });
  if (r.page === 'telefono') prepareCast(r.code);
  render();
}
/** La barra del collegamento: senza rete, tavolo che non risponde, tavolo già su 4 TV o pieno (net.js, AVVISI_RETE). */
const linkBar = () => (link !== 'ok' && link !== 'assente' && AVVISI_RETE[link] ? `<p class="avviso avviso-rete" role="status">${AVVISI_RETE[link]}</p>` : '');
/** Lo schermo resta acceso sulla TV del tavolo e sul telefono seduto in partita (sveglia.js). */
const schermoAcceso = () => { const r = route(); return link !== 'assente' && (r.page === 'tv' || (r.page === 'telefono' && shown?.me?.seat != null && shown.table.phase === 'partita')); };
const errBar = () => (lastError ? `<p class="avviso errore avviso-errore" role="alert">${lastError.replace(/[<>&]/g, '')}</p>` : '');
function mostraErrore(msg){ lastError = msg; render(); setTimeout(() => { lastError = ''; render(); }, 3500); }

function render(){
  if (gesti.occupato()){ rinviato = true; return; }
  disegna();
  adattaBarra();
  gesti.dopoDisegno();
  sveglia.vuoi(schermoAcceso());
}
/** Il codice del tavolo dentro una frase d'attesa: il codice come dato, letto lettera per lettera. */
const codiceInFrase = (code) => dato({ valore: code, voce: [...String(code)].join(' '), classe: 'dato-codice' });
function disegna(){
  const r = route();
  if (r.page === 'menu') return;
  if (link === 'assente') return paint('assente', goneHTML(r.code, { tv: r.page === 'tv' }));
  if (!shown) return paint('attesa', `<div class="centro su-tavolo">${linkBar()}<p class="marchio">Tavolata</p><p>Mi collego al tavolo ${codiceInFrase(r.code)}…</p></div>`);
  if (r.page === 'tv'){
    const { key, html, moving } = tvScreen(r, shown, UI[shown.table.game], { bars: linkBar(), esito: esitoLegaHTML(shown, { tv: true }) });
    return paint(key, html, moving);
  }
  return renderPhone(r, shown);
}

// ---------- telefono ----------
function renderPhone(r, st){
  const g = gameInfo(st.table.game), ui = UI[st.table.game];
  const bars = linkBar() + errBar();
  if (!st.me){
    // chi arriva a partita iniziata (00 §5.3, P4): testo onesto, regole e ritorno all'inizio; si siede da solo dopo
    // «Eri seduto qui?» (backlog 11): con un posto da riprendere la pagina segue il tavolo (il modulo del nome resta)
    if (st.table.phase !== 'salotto'){
      const attesa = st.posto?.stato === 'attesa';
      return paint(savedName() || attesa || postiDaRiprendere(st).length ? 'iniziata' : 'fermo:iniziata', iniziataHTML(r, st, g, { bars, nome: savedName(), attesa }));
    }
    // con il nome ricordato ci si siede da soli (il saluto parte con il collegamento): niente modulo che lampeggia (S16)
    if (savedName() && !nomeRifiutato) return paint('attesa', `<div class="centro su-tavolo"><p class="marchio">Tavolata</p><p>Ti siedi al tavolo ${codiceInFrase(r.code)} come <b>${savedName().replace(/[<>&]/g, '')}</b>…</p></div>`);
    return paint('fermo:nome', nomeHTML(r, st, intent ? gameInfo(intent.game) : g, { bars, apre: !!intent, error: lastError }));
  }
  // arrivato a partita finita (server nuovo): è al tavolo ma senza posto fino alla prossima partita
  if (st.me.seat == null && st.table.phase !== 'salotto') return paint('aspetta', aspettaHTML(r, st, g, { bars }));
  if (scambio && !(st.me.capo && st.table.phase === 'salotto' && st.table.coppie)) scambio = null;   // le coppie non si scambiano più
  if (st.table.phase === 'salotto' || !ui || !st.view){
    return paint('salotto', lobbyHTML(r, st, g, { bars, invite: tvHint, modo: modoTavolo(r.code, st), lega: rigaLegaHTML(st), tondoLega: haLeghe(), scambio }));
  }
  paint('gioco', phoneGameHTML(r, st, ui, sel, { bars, esito: esitoLegaHTML(st) }), true);
}

/** Il modo del tavolo (08 §3): quello con cui si è aperto; per chi è diventato capotavola entrando con il codice, «con
 *  la TV» se una TV è collegata, altrimenti «ognuno dal suo telefono» (codice e QR sul telefono). */
const modoTavolo = (code, st) => modoDi(memo.get(`tavolata.modo.${code}`))?.id || (st?.table.tv > 0 ? 'tv' : 'telefoni');
/** Quello che serve ai fogli del tavolo. */
const ctxTavolo = () => { const r = route(); return { code: r.code, st: shown, air: r.code ? onAir(r.code) : false, modo: r.code ? modoTavolo(r.code, shown) : null }; };

// ---------- uscire (00 §5.3, P5) ----------
function chiediUscita(){
  const r = route(), st = shown;
  if (r.page !== 'telefono' || !st?.me){ conn?.close(); return go('#/'); }
  if (tavoloVuoto(st)) return lascia(catalogo(r.code));
  if (st.table.phase === 'partita' && st.me.seat != null){
    return chiediConferma({ titolo: 'Esci dalla partita?', testo: `Il tuo posto resta e, quando tocca a te, gli altri ti aspettano. Rientri con il codice ${r.code} o dalla pagina d’inizio.`,
      si: 'Esci', no: 'Resta', onSi: () => go('#/') });
  }
  const next = st.me.capo ? altroCapo(st) : null;
  chiediConferma({ titolo: 'Lasci il tavolo?', testo: [`Potrai rientrare con il codice ${r.code}.`, ...(next ? [`Il capotavola diventa ${next.name}.`] : [])],
    si: 'Lascia', no: 'Resta', onSi: lascia });
}
/** Lascia il posto: «esci» al tavolo, posto e tavolo dimenticati; quando il tavolo conferma (follow) si va a dove.
 *  Senza conferma: dopo 1,5 s si esce lo stesso; con conferma: true (questo schermo come tavolo) si resta e si chiede di
 *  riprovare, perché passare alla TV con il posto ancora al tavolo lascerebbe un giocatore scollegato. */
function lascia(dove = '#/', { conferma = false } = {}){
  const code = route().code;
  leaving = code; leavingTo = dove; leavingModo = memo.get(`tavolata.modo.${code}`);
  conn?.send({ t: 'esci' });
  forgetSeat(code); dimenticaTavolo(code); memo.set(`tavolata.modo.${code}`, null);
  clearTimeout(leavingTimer);
  leavingTimer = setTimeout(() => { if (leaving === code) conferma ? restaSeduto(NON_RISPONDE) : esciDavvero(); }, conferma ? 4000 : 1500);
}
const NON_RISPONDE = 'Il tavolo non risponde: riprova tra poco.';
/** L'uscita non c'è stata: il tavolo ha dato il via prima dell'«esci», oppure non risponde (msg). Il telefono resta al
 *  suo posto e ricorda di nuovo il tavolo; se voleva fare da tavolo, il foglio dice «Prima finisci la partita». */
function restaSeduto(msg = ''){
  const code = leaving, tv = leavingTo === `#/tv/${code}`;
  leaving = null; leavingTo = '#/'; clearTimeout(leavingTimer);
  memo.set(`tavolata.modo.${code}`, leavingModo);
  ricordaPosto(code); ricordaTavolo(code, shown?.table.game);
  if (msg) mostraErrore(msg);
  else if (tv) setTimeout(() => { if (route().code === code) castHelp(code); });   // dopo il disegno della partita
}
function esciDavvero(){
  const dove = leavingTo, code = leaving;
  leaving = null; leavingTo = '#/'; clearTimeout(leavingTimer); conn?.close(); conn = null;
  if (code){ forgetSeat(code); dimenticaTavolo(code); }   // uno stato arrivato prima della conferma li avrebbe ricordati di nuovo (net.js, follow)
  go(dove);
}
/** «Usa questo schermo come tavolo» (cast.js): prima si lascia il posto, come con «Lascia il tavolo», e si passa alla
 *  pagina della TV solo quando il tavolo lo conferma. Niente giocatore fantasma, il capotavola passa subito a chi è
 *  collegato, e su quella pagina non c'è «Le mie carte». In partita il posto resta: il foglio lo spiega. */
function specchio(code){
  if (inPartita()) return castHelp(code);
  document.getElementById('aiuto-tv')?.close();
  if (route().page === 'telefono' && route().code === code && shown?.me && conn){
    return link === 'ok' ? lascia(`#/tv/${code}`, { conferma: true }) : mostraErrore(NON_RISPONDE);
  }
  go(`#/tv/${code}`);
}
/** Chiude il tavolo vuoto che si sta lasciando con «indietro» del browser: il capotavola se ne va e lo dimentica. */
function chiudiVuoto(code){
  conn?.send({ t: 'esci' });
  forgetSeat(code); dimenticaTavolo(code); memo.set(`tavolata.modo.${code}`, null);
}

/** Invita: il sistema di condivisione del telefono, oppure il link copiato. */
async function condividi(code){
  const g = gameInfo(shown?.table.game), url = joinUrl(code);
  const text = testoInvito(code, url, g?.name);
  try { if (navigator.share){ await navigator.share({ title: 'Tavolata', text, url }); return; } } catch (e){ if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); lastError = ''; avviso('Link copiato: mandalo a chi vuoi.'); } catch { avviso(`Il codice è ${code}: scrivilo su ${location.host}.`); }
}

// ---------- gesti sulle carte (10, gesti.js) ----------
/** La strada di ogni mossa sulle carte, toccata o trascinata: { action?, sel } → la mossa al tavolo, la scelta, il disegno. */
function esegui(res){
  sel = res.sel;
  if (res.action){ inviaMossa(res.action); navigator.vibrate?.(15); }
  render();
}
/** Annulla l'ultima carta (scelta D13, revisione UX del 06/12): la carta giocata (mossa «gioca») parte al tavolo dopo un
 *  secondo, con «Annulla» in vista; le altre mosse partono subito. Il tavolo non cambia: l'attesa è solo sul telefono. Una
 *  carta alla volta; se il turno è passato nel frattempo, il tavolo rifiuta la mossa come sempre. */
const ANNULLA_MS = 1000;
let mossaInAttesa = false;
function inviaMossa(action){
  if (!conn) return;
  if (action?.type === 'gioca') suona('carta', suoni);
  if (action?.type !== 'gioca' || !annulla()){ conn.send({ t: 'mossa', action }); return; }
  if (mossaInAttesa) return;
  mossaInAttesa = true;
  turno.giocata();   // per te hai già giocato: il titolo non dice più «Tocca a te» (turno.js)
  const barra = document.createElement('div');
  barra.className = 'annulla-mossa';
  barra.setAttribute('role', 'status');
  barra.style.setProperty('--annulla-ms', ANNULLA_MS + 'ms');
  barra.innerHTML = `<button type="button" class="annulla-bt">${ICON.indietro}<span>Annulla</span></button><span class="annulla-tempo" aria-hidden="true"></span>`;
  document.body.append(barra);
  const fine = (manda) => { clearTimeout(t); barra.remove(); mossaInAttesa = false; if (manda) conn?.send({ t: 'mossa', action }); };
  const t = setTimeout(() => fine(true), ANNULLA_MS);
  barra.querySelector('button').addEventListener('click', () => { fine(false); render(); turno.giocata(false); });
}

// ---------- eventi ----------
document.addEventListener('click', (e) => {
  if (shown && gesti.tocco(e)) return;   // tocco su un punto d'arrivo acceso con le carte alzate
  const pl = e.target.closest('[data-play]');
  if (pl && shown && app.contains(pl)){
    const res = UI[shown.table.game].tap(shown, pl.dataset.play, sel);
    gesti.toccata(pl.dataset.play, res);   // una mossa: la carta lascia subito la mano (torna se il tavolo rifiuta)
    return esegui(res);
  }
  const mz = e.target.closest('[data-mazzo]');
  if (mz){ setDeck(mz.dataset.mazzo); return refresh(); }
  const ix = e.target.closest('[data-indici]');
  if (ix){ setIndici(ix.dataset.indici); return refresh(); }
  const salta = e.target.closest('[data-salta]');
  if (salta){ document.getElementById(salta.dataset.salta)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  // catalogo con la TV o con i telefoni: il tocco sul gioco apre subito il tavolo (08 S8, R13)
  const gi = e.target.closest('a.gioco');
  const nuova = e.metaKey || e.ctrlKey || e.shiftKey;
  if (gi && route().page === 'menu' && !nuova) pioggia(gi.querySelector('.gioco-fascia') || gi);   // 09 §4
  const ap = e.target.closest('a[data-apri]');
  if (ap && route().page === 'menu' && !nuova && ['tv', 'telefoni'].includes(modoScelto())){
    e.preventDefault();
    return openTable({ game: ap.dataset.apri, modo: modoScelto() });
  }
  const op = e.target.closest('[data-opt]');
  if (op && !op.disabled) return sceltaRegola(op.dataset.opt, JSON.parse(op.dataset.val));
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const act = a.dataset.act, id = a.dataset.id, r = route();
  if (act.startsWith('lega-') && azioneLeghe(act, a, { route, go, avviso, openTable, conn, shown, modo: modoScelto() })) return;
  // dal menu «⋯» si chiude il menu prima di fare (tranne le scelte che restano lì)
  if (a.closest('#menu-tavolo') && act !== 'conferma' && act !== 'silenzioso' && act !== 'annulla-carta' && act !== 'suoni') chiudiPiano(document.getElementById('menu-tavolo'));
  switch (act){
    // la mano dei modi (09 §4): un tocco sceglie e porta al catalogo; da tastiera o telecomando (il click arriva con detail 0)
    // sceglie soltanto, e «Gioca …» va avanti
    case 'mano-modo': return manoModo(a, e.detail > 0);
    case 'filtro': return filtraCatalogo(a);
    case 'apri-tavolo': return openTable({ game: id, modo: modoScelto() });
    case 'schermo-tavolo': return openTable(null, { schermo: true });
    case 'scegli-modo': return scegliModo(id);
    case 'modo-gioco': {
      // dal foglio dei modi della scheda (link diretto, senza modo): si ricorda il modo e si va avanti
      const m = a.dataset.modo;
      chiudiPiano(document.getElementById('foglio-modi'));
      ricordo.set('tavolata.modo', m);
      if (m !== 'computer') return openTable({ game: id, modo: m });
      prep = sceltaComputer(id); renderMenu(r);
      return app.querySelector('.prepara-computer')?.scrollIntoView({ block: 'nearest' });
    }
    case 'nome-computer': if (prep){ prep.nome = true; renderMenu(r); app.querySelector('.prepara-computer input[name="name"]')?.focus(); } return;
    case 'cambia-nome': return chiediNome(shown?.me?.name || savedName());   // il nome al tavolo («Nonna 2»)
    case 'nome-pronto': return siediti(a.dataset.nome);   // un tocco e ti siedi con quel nome (backlog #15)
    case 'cambia-gioco': return apriCambiaGioco(ctxTavolo());
    case 'come-tv': return castHelp(r.code);
    case 'cast': return castTo(r.code);
    case 'ferma-tv': return stopCast();
    case 'specchio': return specchio(a.dataset.code);
    case 'pieno': return void document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    case 'ho-capito': ricordo.set('tavolata.intro', '1'); return refresh();
    case 'rivedi-aiuti': rivediAiuti(); app.querySelector('[data-k="aiuti-ok"]')?.removeAttribute('hidden'); return;
    case 'posti': if (prep){ prep.posti = Number(a.dataset.val); renderMenu(r); } return;
    case 'livello': if (prep){ prep.livello = a.dataset.val; renderMenu(r); } return;
    // il ritmo del tavolo (backlog 28): nella preparazione contro il computer resta qui; nel salotto lo manda il capotavola
    case 'ritmo':
      if (r.page === 'menu' && prep){ prep.ritmo = a.dataset.val; return renderMenu(r); }
      if (conn && shown?.me?.capo) conn.send({ t: 'ritmo', ritmo: a.dataset.val });
      return;
    // computer al posto di chi manca (G13): lo sceglie il capotavola nel salotto
    case 'sostituto': if (conn && shown?.me?.capo) conn.send({ t: 'sostituto', si: a.dataset.val === 'si' }); return;
    case 'regole-computer': if (prep){ prep.aperte = !prep.aperte; renderMenu(r); } return;
    case 'regole-classiche':
      // le scelte del tavolo che non sono regole (regola: false, regole.js) restano come sono
      if (r.page === 'menu' && prep){ prep.opzioni = scelteTavolo(GAMES[prep.id]?.rules, prep.opzioni); return renderMenu(r); }
      if (conn && shown?.me?.capo) conn.send({ t: 'gioco', game: shown.table.game, options: scelteTavolo(GAMES[shown.table.game]?.rules, shown.table.options) });
      return;
    case 'menu-tavolo': return apriMenuTavolo(ctxTavolo());
    case 'regole': {
      const gid = shown?.table.game || r.id;
      if (gid) apriRegole(gid, shown?.table.game ? shown.table.options : null);
      return;
    }
    case 'esci': return chiediUscita();
    case 'conferma-si': return confermato();
    case 'conferma': setConferma(a.dataset.val); return aggiornaMenuTavolo(ctxTavolo());
    case 'suoni': setSuoni(a.dataset.val === 'si'); suona('carta', suoni); return aggiornaMenuTavolo(ctxTavolo());
    case 'annulla-carta': setAnnulla(a.dataset.val === 'si'); return aggiornaMenuTavolo(ctxTavolo());
    case 'silenzioso': setSilenzioso(a.dataset.val === 'si'); return aggiornaMenuTavolo(ctxTavolo());
    case 'condividi': return condividi(a.dataset.code || r.code);
    case 'invita': return apriInvita(a.dataset.code || r.code);
    case 'foglio-computer': return apriComputer(ctxTavolo());
    case 'controlla': return shown?.prova && apriControlla(shown, () => esitoControlli(shown));   // mazzo sigillato
    case 'prese': return apriPrese(preseOra());   // le prese in chiaro a fine smazzata (prese.js)
    case 'regole-tavolo': return shown?.table.game && apriRegole(shown.table.game, shown.table.options, shown);
    case 'interrompi':
      // in una partita di lega (il gioco conta, la lega non è finita) la riga dice che resta scritto (leghe.js)
      return chiediConferma({ titolo: 'Interrompi la partita?', testo: testoInterrompi(shown),
        si: 'Interrompi', no: 'Continua', onSi: () => conn?.send({ t: 'salotto' }) });
  }
  if (!conn) return;
  if (act === 'gioco'){
    // dal foglio «Cambia gioco» (08 S27): tutti restano al tavolo con il gioco nuovo; contro il computer si torna al
    // riquadro della scheda del gioco nuovo (il tavolo di prima si lascia: lo vedeva solo chi giocava)
    chiudiPiano(document.getElementById('foglio-giochi'));
    if (modoTavolo(r.code, shown) === 'computer'){ ricordo.set('tavolata.modo', 'computer'); return lascia(`#/gioco/${id}`); }
    return conn.send({ t: 'gioco', game: id });
  }
  if (act === 'scambia-coppie'){ scambio = scambio ? null : { primo: null }; return render(); }
  if (act === 'coppia') return toccaCoppia(id);
  if (act === 'riprendi'){ riprendo = { id }; return conn.send({ t: 'posto', id, key: guestKey(), name: savedName() }); }
  if (act === 'bot') return conn.send({ t: 'bot', level: a.dataset.val || 'normale' });
  if (act === 'pronto') return conn.send({ t: 'pronto', on: a.dataset.val === 'si' });   // «Sono pronto» (salotto, scelta D3)
  if (act === 'via-bot') return conn.send({ t: 'via-bot', id });
  if (['via', 'ancora', 'salotto'].includes(act)) return conn.send({ t: act });
  // act(stato, nome, scelta) → mossa, oppure { action?, sel } per i giochi che scelgono più carte (es. «Cala»)
  const res = shown && UI[shown.table.game]?.act?.(shown, act, sel);
  if (!res) return;
  const wrapped = typeof res === 'object' && ('sel' in res || 'action' in res) && !res.type;
  const action = wrapped ? res.action : res;
  if (wrapped) sel = res.sel ?? null;
  if (action){ inviaMossa(action); navigator.vibrate?.(15); }
  if (wrapped) render();
});
/** «Scambia» le coppie (backlog 3): la prima pedina toccata si accende; la seconda, dell'altra coppia, prende il suo
 *  posto e il tavolo riceve le coppie nuove; una della stessa coppia diventa la prima; la stessa si spegne. */
function toccaCoppia(id){
  const cp = shown?.table.coppie;
  if (!scambio || !cp) return;
  const primo = scambio.primo, lato = (x) => cp.findIndex((p) => p.includes(x));
  if (!primo || primo === id || lato(primo) === lato(id)){ scambio.primo = primo === id ? null : id; return render(); }
  scambio = null;
  conn.send({ t: 'coppie', coppie: cp.map((p) => p.map((x) => (x === primo ? id : x === id ? primo : x))) });
  render();
}
/** Ci si siede con un nome (il modulo del nome o un nome pronto, backlog #15): il saluto al tavolo con il nome. */
function siediti(name){
  if (!conn) return;
  screenKey = ''; helloKey = shown ? `${shown.table.phase}:${shown.table.played}` : helloKey;
  conn.hello(name);
  if (shown && !shown.me && shown.table.phase !== 'salotto') render();
}
/** Filtri del catalogo (scelta D2): un tocco mostra solo i giochi che vanno («In due», «In tanti», «Veloci») o solo il Natale;
 *  gli scaffali senza giochi spariscono e, se non resta niente, una riga lo dice. */
function filtraCatalogo(chip){
  const barra = chip.closest('.filtri'), pagina = chip.closest('.catalogo');
  if (!barra || !pagina) return;
  const f = chip.dataset.f;
  for (const c of barra.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c === chip));
  const va = (g) => {
    const min = +g.dataset.min, max = +g.dataset.max, fine = +g.dataset.fine || 999;
    return f === 'due' ? min <= 2 && max >= 2 : f === 'tanti' ? max >= 5 : f === 'veloci' ? fine <= 25 : true;
  };
  let visibili = 0;
  for (const sc of pagina.querySelectorAll('.scaffale[data-scaffale]')){
    const mio = f !== 'natale' || sc.dataset.scaffale === 'natale';
    let n = 0;
    for (const g of sc.querySelectorAll('.gioco')){ const si = mio && va(g); g.hidden = !si; if (si) n++; }
    sc.hidden = !n; visibili += n;
  }
  const v = pagina.querySelector('.filtro-vuoto');
  if (v) v.hidden = visibili > 0;
}
/** Sceglie una carta della mano dei modi: anello, pioggia, «Gioca …» che cambia; avanti: va al catalogo dopo la pioggia. */
let manoTimer = null;
function manoModo(carta, avanti){
  const mano = carta.closest('.mano-modi'), m = modoDi(carta.dataset.modo);
  if (!mano || !m) return;
  for (const c of mano.querySelectorAll('.carta-modo')){ const si = c === carta; c.setAttribute('aria-checked', String(si)); c.tabIndex = si ? 0 : -1; }
  const bt = app.querySelector('.gioca-modo');
  if (bt){ bt.setAttribute('href', `#/modo/${m.id}`); bt.querySelector('span').textContent = m.gioca; }
  pioggia(carta);
  clearTimeout(manoTimer);
  if (avanti){
    const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    manoTimer = setTimeout(() => { if (route().view === 'inizio') go(`#/modo/${m.id}`); }, fermo ? 0 : 320);
  }
}
/** Le caselle del codice (09 §4): il campo vero è uno, sotto; le lettere si copiano nelle caselle, la prossima è accesa. */
document.addEventListener('input', (e) => {
  const f = e.target.closest?.('[data-form="codice"]');
  if (!f || e.target.name !== 'code') return;
  const v = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  if (e.target.value !== v) e.target.value = v;
  f.querySelectorAll('.casella').forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('attiva', i === Math.min(v.length, 4)); });
  const err = f.querySelector('.errore'); if (err) err.hidden = true;
});
/** Una scelta delle regole: nella preparazione contro il computer resta qui; nel salotto la manda il capotavola. */
function sceltaRegola(k, v){
  const r = route();
  if (r.page === 'menu' && prep){ prep.opzioni = opzioniValide(GAMES[prep.id]?.rules, { ...prep.opzioni, [k]: v }); return renderMenu(r); }
  if (conn && shown?.me?.capo && shown.table.game) conn.send({ t: 'gioco', game: shown.table.game, options: { ...shown.table.options, [k]: v } });
}
document.addEventListener('submit', (e) => {
  // «Chiudi» e «Torna al tavolo» dei fogli (form method="dialog"): il foglio scende, poi si chiude (M6)
  const d = e.target.method === 'dialog' && e.target.closest('dialog.dialogo');
  if (d){ e.preventDefault(); return chiudiPiano(d); }
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  const err = (t) => { const box = f.querySelector('.errore'); if (box){ box.textContent = t; box.hidden = false; } };
  if (f.dataset.form.startsWith('lega') && moduloLeghe(f, err, { route, go, avviso })) return;
  if (f.dataset.form === 'codice'){
    const code = f.elements.code.value.trim().toUpperCase();
    if (CODE_RE.test(code)) return go(`#/t/${code}`);
    if (/O/.test(code)) return err('Nei codici non c’è la lettera O: forse è una Q?');
    if (/I/.test(code)) return err('Nei codici non c’è la lettera I: forse è una J o una L?');
    return err('Il codice ha cinque lettere, come ABCDE.');
  }
  if (f.dataset.form === 'nome'){
    const name = f.elements.name.value.trim();
    if (!name) return err('Scrivi il tuo nome.');
    siediti(name);
  }
  if (f.dataset.form === 'codice-posto'){
    // il codice del posto (backlog 11): 4 cifre; se va, il tavolo siede subito questo telefono al posto
    const c = String(f.elements.codice.value || '').replace(/\D/g, '');
    if (c.length !== 4) return err('Il codice del posto ha 4 cifre.');
    if (!conn) return;
    riprendo = { codice: true };
    return conn.send({ t: 'codice', codice: c, key: guestKey() });
  }
  if (f.dataset.form === 'rinomina'){
    // «Cambia» il nome (08 S16): al tavolo il server lo aggiorna (ciao con il nome nuovo); fuori, si ricorda e basta
    const name = f.elements.name.value.trim();
    if (!name) return err('Scrivi il tuo nome.');
    chiudiPiano(f.closest('dialog'));
    if (conn && route().page === 'telefono') conn.hello(name); else saveName(name);
    return refresh();
  }
  if (f.dataset.form === 'computer' && prep){
    const field = f.elements.name;
    if (field){ const name = field.value.trim(); if (!name){ field.focus(); return err('Scrivi il tuo nome.'); } saveName(name); }
    ricordaComputer(prep);
    f.querySelector('button[type="submit"]')?.classList.add('carica');
    return openTable({ game: prep.id, modo: 'computer', opzioni: prep.opzioni, ritmo: prep.ritmo, solo: { posti: prep.posti, livello: prep.livello } });
  }
});
// nel menu le frecce (anche del telecomando) spostano la scelta, come nel menu di un videogioco; nella mano dei modi
// destra e sinistra cambiano la carta scelta (radiogroup), su e giù escono dalla mano. Nei campi le frecce restano al
// campo (cursore, scelte a gruppo come «Quanto dura», caselle, nomi), tranne su e giù nel codice (le cinque caselle):
// da lì con il telecomando si arriva a «Entra» e a «Usa come tavolo» dell'Inizio (prima restavano chiuse nel codice)
const nelCampo = (e) => e.target.matches?.('select, textarea') || (e.target.matches?.('input') && (/Left|Right/.test(e.key) || !e.target.matches('.caselle input')));
addEventListener('keydown', (e) => {
  if (route().page !== 'menu' || !/^Arrow(Up|Down|Left|Right)$/.test(e.key) || nelCampo(e) || document.querySelector('dialog[open]')) return;
  const carta = document.activeElement?.closest?.('.mano-modi .carta-modo');
  if (carta && /Left|Right/.test(e.key)){
    const carte = [...carta.parentElement.querySelectorAll('.carta-modo')];
    const prossima = carte[(carte.indexOf(carta) + (e.key === 'ArrowRight' ? 1 : -1) + carte.length) % carte.length];
    manoModo(prossima, false); prossima.focus(); e.preventDefault();
    return;
  }
  const items = [...app.querySelectorAll('[data-nav], .carta-modo[aria-checked="true"], .modo-scelta, .mazzo-scelta, .pillola, .chip, button.btn, button.bt, .caselle input')].filter((el) => el.offsetParent);
  if (!items.length) return;
  const i = items.indexOf(document.activeElement), d = /Down|Right/.test(e.key) ? 1 : -1;
  items[(i < 0 ? (d > 0 ? 0 : items.length - 1) : (i + d + items.length) % items.length)].focus();
  e.preventDefault();
});
// Esc sui fogli: scende anche così (M6). L'evento cancel non sale: si ascolta in cattura.
document.addEventListener('cancel', (e) => { if (e.target.matches?.('dialog.dialogo')){ e.preventDefault(); chiudiPiano(e.target); } }, true);
// M7: avanti o indietro? Indietro se si torna alla pagina di prima (freccia, tasto del telefono, uscita dal tavolo vuoto)
const storia = [location.hash.replace(/^#?\/?/, '')];
function verso(){
  const h = location.hash.replace(/^#?\/?/, '');
  const indietro = storia.length > 1 && storia[storia.length - 2] === h;
  if (indietro) storia.pop(); else { storia.push(h); if (storia.length > 40) storia.shift(); }
  document.documentElement.dataset.verso = indietro ? 'indietro' : 'avanti';
}
// browser troppo vecchio (controllo in index.html): resta il suo avviso e nessun tavolo si apre
const vecchio = document.documentElement.hasAttribute('data-vecchio');
if (!vecchio) addEventListener('hashchange', () => { verso(); enter(route()); });
addEventListener('resize', () => adattaBarra());   // il telefono girato: il nome del gioco si rimisura
if (!vecchio) enter(route());
