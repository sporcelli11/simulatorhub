import { creaDito } from './dito.js';
import './chiavi.js';   // per primo: le scelte salvate passano da desco.* a desco.*
// Desco · app del Gaming Hub. Una sola pagina con tre volti: menu (#/, #/giochi, #/gioco/ID…), telefono al tavolo
// (#/t/CODICE), TV come tavolo comune (#/tv/CODICE: la pagina che si trasmette). Le regole stanno sul tavolo
// autorevole: qui si disegna e si propone. Questo file tiene lo stato, i percorsi e gli eventi; le schermate sono in
// menu.js (fuori dal tavolo), salotto.js (nome, attesa e salotto sul telefono), partita.js (telefono in partita),
// tv.js (la TV), menu-tavolo.js (fogli sopra il tavolo: «⋯», regole, conferme), cast.js (trasmissione).
// Le carte in cards.js, il movimento in motion.js. Rotte e percorsi: docs/gaming-hub/redesign/00-direzione-creativa.md §5.
import './carattere.css';
import '@fontsource-variable/bricolage-grotesque';
import { installaInfo } from './info.js';
import './cards.css';
import { gameInfo } from '../../../games/catalog.js';
import { rottaDaPercorso } from '../../../games/indirizzi.js';
import { ascoltaErrori } from './errori-pagina.js';
import { segnaArrivo } from './orologio-tavolo.js';
import { avviaCatalogo } from './catalogo-vivo.js';
import { daChiedere, chiediOpinione } from './opinione.js';
import { GAMES } from '../../../games/index.js';
import briscolaUI from '../../../games/briscola/ui.js';
import tombolaUI from '../../../games/tombola/ui.js';
import cavadduzzuUI from '../../../games/cavadduzzu/ui.js';
import '../../../games/cavadduzzu/style.css';
import '../../../games/tombola/style.css';
import scopaUI from '../../../games/scopa/ui.js';
import '../../../games/scopa/style.css';
import setteEMezzoUI from '../../../games/sette-e-mezzo/ui.js';
import '../../../games/sette-e-mezzo/style.css';
import mercanteUI from '../../../games/mercante-in-rete/ui.js';
import '../../../games/mercante-in-rete/style.css';
import nomiCoseCittaUI from '../../../games/nomi-cose-citta/ui.js';
import '../../../games/nomi-cose-citta/style.css';
import scoponeUI from '../../../games/scopone/ui.js';
import '../../../games/scopone/style.css';
import rubamazzoUI from '../../../games/rubamazzo/ui.js';
import '../../../games/rubamazzo/style.css';
import tressetteUI from '../../../games/tressette/ui.js';
import '../../../games/tressette/style.css';
import cucuUI from '../../../games/cucu/ui.js';
import '../../../games/cucu/style.css';
import asinoUI from '../../../games/asino/ui.js';
import '../../../games/asino/style.css';
import scala40UI from '../../../games/scala-40/ui.js';
import '../../../games/scala-40/style.css';
import raminoUI from '../../../games/ramino/ui.js';
import '../../../games/ramino/style.css';
import trentunoUI from '../../../games/trentuno/ui.js';
import '../../../games/trentuno/style.css';
import burracoUI from '../../../games/burraco/ui.js';
import '../../../games/burraco/style.css';
import ocaUI from '../../../games/oca/ui.js';
import '../../../games/oca/style.css';
import quizUI from '../../../games/quiz/ui.js';
import '../../../games/quiz/style.css';
import mimiUI from '../../../games/mimi/ui.js';
import '../../../games/mimi/style.css';
import solitarioUI from '../../../games/solitario/ui.js';
import '../../../games/solitario/style.css';
import briscolaChiamataUI from '../../../games/briscola-chiamata/ui.js';
import '../../../games/briscola-chiamata/style.css';
import damaUI from '../../../games/dama/ui.js';
import '../../../games/dama/style.css';
import scacchiUI from '../../../games/scacchi/ui.js';
import '../../../games/scacchi/style.css';
import diecimilaUI from '../../../games/diecimila/ui.js';
import '../../../games/diecimila/style.css';
import backgammonUI from '../../../games/backgammon/ui.js';
import '../../../games/backgammon/style.css';
import dominoUI from '../../../games/domino/ui.js';
import '../../../games/domino/style.css';
// la Scopa a 15 ha il tavolo della Scopa (le regole di disposizione copiate con il suo nome nel suo style.css)
import scopa15UI from '../../../games/scopa-15/ui.js';
import '../../../games/scopa-15/style.css';
import cirullaUI from '../../../games/cirulla/ui.js';
import '../../../games/cirulla/style.css';
import traversoneUI from '../../../games/traversone/ui.js';
import '../../../games/traversone/style.css';
import './intro.css';
import { installCardSymbols, setDeck, setIndici } from './cards.js';
import { morph, snapshot, play } from './motion.js';
import { dopoDisegno as scene, azzeraScene, spazioScene } from './scena.js';
import { creaCoda, fattoreRitmo } from './coda.js';
import { avviso } from './avviso.js';   // avviso breve (toast) in basso
import { cambiaPosti, nomeToccato, suggerisciPosti } from './posti.js';   // posti compatti (G22)
import { connectTable, connectCasa, diUscita, azzeraCasa, senzaRete, CODICE_CASA, createTableOnline, tavoloSolo, savedName, saveName, guestKey, AVVISI_RETE, savedAnimale, saveAnimale, savedColore, saveColore } from './net.js';
import { segnaScelta } from './giocatore.js';
import { mostraReazioni } from './nuvolette.js';
import { registra as registraCammino, festaHTML, traguardoHTML, leggi as leggiCammino } from './cammino.js';
import { VISTE_PREMI, schermoPremi, descoinFineHTML, impostaRidisegno, tavoliConAccount, statoPronto } from './premi.js';
import { avviaConsenso, presenzaAccettata } from './consenso.js';
import { creaPresenza, eProva } from './presenza.js';
import { impostaUscitaTavolo, contoPronto, VISTE_CONTO, schermoConto, moduloConto, azioneConto, impostaRidisegnoConto, chiediAccount, impostaDopoAccesso, ritornoAccesso, invitoAccountHTML, contoIo, dimenticaAzione, rottaVecchiaAccount, ricordaPagina, schermoTV, PAGINE_PROFILO } from './conto.js';
import { avviaAbbina, fermaAbbina, abbinaHTML, collegaTv, testoErroreCollega, CODICE_TV_RE, CODICI_COLLEGA, VITA_CODICE_MS } from './abbina.js';
import { sveglia } from './sveglia.js';   // schermo acceso: TV e telefono seduto in partita
import { initCast, avviaRicevitoreCast, castTo, castHelp, prepareCast, stopCast, onAir, joinUrl, isReceiver } from './cast.js';
import { LINGUA, cambiaLingua, restaLingua, seguiCapotavola } from './lingua.js';
import { hostSito } from './indirizzo.js';
import { cambiaSchermoIntero } from './schermo-intero.js';
import { stagioneFeste, FILTRI, TITOLO_FILTRO, passaFiltro, menuScreen, ricordaModo, livelloComputer, ricordaLivello, vocePropria } from './menu.js';
import { titoloRotta } from './titoli.js';
import { largo as schermoLargo, latoHTML, conLato, LARGO, FILTRI_LATO, segnaLargo } from './lato.js';
import { pioggia } from './pioggia.js';
import { installaGesti } from './gesti.js';
import { scelteTavolo, conRegolamento, nomeRegolamento } from './regole.js';
import { ICON } from './icons.js';
import { lobbyHTML, nomeHTML, sieditiHTML, iniziataHTML, aspettaHTML, goneHTML, altroCapo, postiDaRiprendere } from './salotto.js';
import { phoneGameHTML, adattaBarra } from './partita.js';
import { adattaColonne } from './colonne.js';
import { adattaSchermo } from './schermo.js';
import { adattaFine, coriandoli, postiVincitori } from './festa.js';
import { apriIntro, introAperta, introDopoStato, chiudiIntro } from './intro.js';
import { segnaScorre } from './scorre.js';
import { tvScreen } from './tv.js';
import { applicaTovaglia } from './tovaglie.js';
import { CAPITOLI_GUIDA } from './guida.js';
import { apriMenuTavolo, apriFoglioVoce, aggiornaMenuTavolo, apriRegole, chiediConferma, confermato, chiudiConferma, chiudiFogli, scegliModo, chiediNome, apriCambiaGioco, chiudiPiano, apriInvita, chiediAnimale, apriReazioni, apriComputer, aggiornaFogli, testoInvito, apriPrese, aggiornaPrese, apriControlla, apriTraguardo, apriFoglioTv, apriCollegaTv, invitaQuiHTML } from './menu-tavolo.js';
import { creaAperti, mostraAperti, tavoliAperti, arrivoAperto, segnaAperto, nomeAlTavolo, novitaAperto } from './aperti.js';
import { nomeDi } from './parole-tavolo.js';
import { rispondi, annota, esito as esitoControlli } from './controlla.js';
import { memo, ricordo, seated, forgetSeat, ricordaPosto, ricordaTavolo, dimenticaTavolo, ultimoTavolo, tavoliVivi, segnaChiusi, scordaChiusi, setConferma, suoni, setSuoni, setVoceQui, rivediAiuti, silenzioso, setSilenzioso } from './store.js';
import { avvisoTurno, NASTRO } from './turno.js';
import { creaAncoraQui } from './ancora-qui.js';
import { creaGuardia, daGuardare } from './guardia.js';   // seduto in partita ma su un'altra schermata: «Tocca a te, torna al tavolo»
import { suona } from './suoni.js';
import { vocePerStato, vocePerScene, azzeraVoce, provaVoceQui, cambiaAudio, cambiaPasso, ridaiAudio } from './voce-tavolo.js';
import './voce.css';
import './schermo.css';
import { schermoLeghe, azioneLeghe, moduloLeghe, rigaLegaHTML, haLeghe, esitoLegaHTML, testoInterrompi, VISTE_LEGHE, CODICE_LEGA_RE } from './leghe.js';
import { dato } from './dati.js';
import { connettiProva, CODICE_PROVA } from './prova.js';
import { PROVE } from '../../../games/prove.js';

const UI = { briscola: briscolaUI, tombola: tombolaUI, cavadduzzu: cavadduzzuUI, scopa: scopaUI, 'sette-e-mezzo': setteEMezzoUI, 'mercante-in-rete': mercanteUI, scopone: scoponeUI, rubamazzo: rubamazzoUI, tressette: tressetteUI, cucu: cucuUI, asino: asinoUI, 'scala-40': scala40UI, ramino: raminoUI, burraco: burracoUI, trentuno: trentunoUI, oca: ocaUI, quiz: quizUI, 'nomi-cose-citta': nomiCoseCittaUI, mimi: mimiUI, solitario: solitarioUI, 'briscola-chiamata': briscolaChiamataUI, dama: damaUI, scacchi: scacchiUI, backgammon: backgammonUI, domino: dominoUI, diecimila: diecimilaUI, 'scopa-15': scopa15UI, cirulla: cirullaUI, traversone: traversoneUI };
// la guardia del tavolo (guardia.js): tocca a te vuol dire il nastro «Tocca a te» nella mano, come al tavolo (turno.js)
installaInfo();
const guardia = creaGuardia({
  connetti: ({ code, onState, onLink }) => connectTable({ games: GAMES, code, role: 'p', name: nomeAlTavolo(code), onError: () => {}, onLink,
    onState: (st) => { if (st.me) ricordaTavolo(code, st.table.game, Date.now(), comeResta(st)); onState(st); } }),
  tocca: (st) => /class="momento tocca/.test(UI[st.table.game]?.hand?.(st, null) || ''),
  silenzioso,
  suStato: (st) => ancoraQui.stato(st),
});
/** «C’è ancora qualcuno?» (ancora-qui.js), al tavolo e nelle altre schermate di chi è seduto in partita. */
const ancoraQui = creaAncoraQui({ manda: (m) => (conn ? conn.send(m) : guardia.manda(m)), vibra: () => { if (!silenzioso()) navigator.vibrate?.([80, 60, 80]); } });
addEventListener('pointerdown', () => { if (route().page === 'telefono' && shown?.me && !route().prova && !route().casa) ancoraQui.tocco(); }, { passive: true, capture: true });
/** Le persone sul sito adesso, per la console (presenza.js): a un tavolo le conta il tavolo. */
const presenza = creaPresenza({ accettata: () => !schermoTV() && document.documentElement.dataset.ricevitore !== '1' && presenzaAccettata(), alTavolo: () => { const r = route(); return r.page === 'tv' || r.page === 'abbina' || (r.page === 'telefono' && !r.prova && !r.casa) || !!guardia.codice(); } });
/** I tavoli aperti a tutti (aperti.js): un elenco vivo sull'Inizio, in «Scegli il gioco» e sulla pagina di un gioco. */
const aperti = creaAperti({ attivo: () => !schermoTV() && document.documentElement.dataset.ricevitore !== '1' && mostraAperti(route()), suCambio: () => { const r = route(); if (mostraAperti(r)) renderMenu(r); } });
const app = document.getElementById('app');
const CODE_RE = /^[A-HJ-NP-Z]{5}$/;
// la stagione delle feste: le decorazioni (bordo, stellina, nastrino) e i giochi di Natale per primi (menu.js)
if (stagioneFeste()) document.documentElement.dataset.stagione = 'feste';
installCardSymbols();
// i cambi del catalogo dalla console, prima del primo disegno (catalogo-vivo.js); refresh è più sotto (dichiarata)
avviaCatalogo(() => refresh());
ascoltaErrori();

let conn = null;            // collegamento al tavolo corrente
let shown = null;           // ultimo stato disegnato
let sel = null;             // carta scelta sul telefono
let link = 'ok', lastError = '', intent = null, screenKey = '';
let leaving = null;         // codice del tavolo che si sta lasciando (aspetta la conferma del server)
let leavingTo = '#/';       // dove si va dopo averlo lasciato (il catalogo, se il tavolo era vuoto: 08 S8)
let leavingModo = null, leavingContro = null, leavingTimer = null;   // dove e contro chi, da rimettere se l'uscita non c'è (restaSeduto)
let aperto = null;          // codice del tavolo di questa pagina (per chiudere il tavolo vuoto quando si torna indietro)
let nomeRifiutato = false;  // il saluto con il nome ricordato non è passato (tavolo pieno…): si chiede il nome
let aprendo = false;        // un tavolo si sta aprendo (niente doppio tocco)
let helloKey = null;        // fase del tavolo in cui ci si è già presentati (chi arriva tardi si ripresenta da solo)
let lastPhase = null;
let rinviato = false;       // un disegno chiesto durante un trascinamento: si fa quando il dito si alza
let scambio = null;         // il capotavola scambia le coppie (backlog 3): { primo: id della prima pedina toccata o null }
let riprendo = null;        // questo telefono riprende un posto (backlog 11): { id } chiesto al capotavola, { codice: true }
let chiesta = null;         // la richiesta di un posto che il capotavola sta guardando (backlog 11): «id:at»
let collega = null;         // G26: il codice di una TV da abbinare appena questo telefono è capotavola ({ schermo, code, mandato })
let rifiuto = null;         // il tavolo non fa sedere questo telefono: { titolo, testo, dove } (G26, da soli; tavoli aperti a tutti)
// quando tocca a te (turno.js, backlog 25): vibrazione breve sul passaggio del turno e il titolo «Tocca a te · Desco»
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
  // gli indirizzi dei giochi (desco.games/tombola, /natale: games/indirizzi.js): senza # la pagina è la loro
  if (!location.hash){ const p = rottaDaPercorso(location.pathname); if (p) return p; }
  // il tavolo di casa (net.js, connectCasa): contro il computer senza rete, dentro questa pagina
  if (h[0] === 't' && h[1] === CODICE_CASA) return { page: 'telefono', code: CODICE_CASA, casa: true };
  if (h[0] === 't' && CODE_RE.test(h[1] || '')) return { page: 'telefono', code: h[1] };
  if (h[0] === 'tv' && CODE_RE.test(h[1] || '')) return { page: 'tv', code: h[1] };
  // «Che gioco?» dopo «Gioca»; gli indirizzi vecchi per modo (#/modo/tv …) portano qui (Home ripensata del 07/12)
  // «Fai un giro di prova» (prova.js): il gioco vero su un tavolo che vive solo in questa pagina
  if (h[0] === 'prova' && PROVE[h[1]] && GAMES[h[1]]) return { page: 'telefono', code: CODICE_PROVA, prova: h[1] };
  // #/gioca/natale …: il catalogo con un filtro già scelto (le voci del menu a sinistra del computer, lato.js)
  if (h[0] === 'gioca') return { page: 'menu', view: 'gioca', ...(FILTRI.some(([f]) => f === h[1] && f !== 'tutti') ? { f: h[1] } : {}) };
  if (h[0] === 'modo') return { page: 'menu', view: 'gioca' };
  // l'elenco di prima (#/giochi, #/giochi/natale): i link restano, la pagina è una sola
  if (h[0] === 'giochi') return { page: 'menu', view: 'gioca', ...(['classici', 'tavolo', 'natale'].includes(h[1]) ? { f: h[1] } : {}) };
  if (h[0] === 'gioco' && gameInfo(h[1])){
    const g = gameInfo(h[1]);
    if (h[2] === 'regole' && GAMES[h[1]]) return { page: 'menu', view: 'regole', id: h[1] };
    // la rotta di prima contro il computer (08 §8.1, i link restano): apre il tavolo contro il computer (follow)
    if (h[2] === 'computer' && g.stato === 'gioca') return { page: 'menu', view: 'computer', id: h[1] };
    return { page: 'menu', view: 'gioco', id: h[1] };
  }
  if (h[0] === 'come') return { page: 'menu', view: 'come', capitolo: CAPITOLI_GUIDA.includes(h[1]) ? h[1] : null };   // la guida; #/come/tv scorre al capitolo
  if (['entra', 'mazzo', 'cammino'].includes(h[0])) return { page: 'menu', view: h[0] };
  if (h[0] === 'classifiche') return { page: 'menu', view: 'classifiche', id: h[1] || null, periodo: h[2] || null, chi: h[3] || null };
  if (h[0] === 'sfida') return { page: 'menu', view: h[0] };
  // l'account (G27): Accedi, Registrati, i link delle email, il Profilo; #/account[/…] è la strada di prima
  if (['accedi', 'registrati', 'password-dimenticata'].includes(h[0])) return { page: 'menu', view: h[0] };
  if (['nuova-password', 'conferma-email'].includes(h[0])) return { page: 'menu', view: h[0], id: h[1] || '' };
  if (h[0] === 'profilo') return { page: 'menu', view: 'profilo', id: PAGINE_PROFILO.includes(h[1]) ? h[1] : null };
  if (h[0] === 'account') return rottaVecchiaAccount(h[1] || null);
  // G26 (abbina.js): la TV aspetta il capotavola con un codice di 4 lettere; il telefono che inquadra il QR della TV
  if (h[0] === 'abbina') return { page: 'abbina' };
  if (h[0] === 'sulla-tv') return { page: 'menu', view: 'sulla-tv' };   // «Gioca sulla TV» (sulla-tv.js); desco.games/tv porta qui
  if (h[0] === 'collega' && CODICE_TV_RE.test(h[1] || '')) return { page: 'menu', view: 'collega', code: h[1] };
  if (h[0] === 'testi' && ['privacy', 'termini'].includes(h[1])) return { page: 'menu', view: 'testi', id: h[1] };
  if (h[0] === 'leghe' && h[1] === 'come') return { page: 'menu', view: 'leghe-come', passo: Math.min(4, Math.max(1, Number(h[2]) || 1)) };   // le schermate che spiegano le leghe
  if (h[0] === 'leghe') return { page: 'menu', view: h[1] === 'nuova' ? 'lega-nuova' : 'leghe' };
  if (h[0] === 'lega' && CODICE_LEGA_RE.test(h[1] || '')) return { page: 'menu', view: 'lega', code: h[1] };
  return { page: 'menu', view: 'inizio' };
};
const go = (hash) => { location.hash = hash; };
/** Disegna una schermata. Stessa schermata: si cambia solo ciò che è cambiato (e, in partita, le carte scorrono). */
/** Sul Chromecast il telefono ha chiesto l'altra lingua: nella stessa pagina ora comanda l'altro programma (cast.js). */
const ceduto = () => !!globalThis.__descoCeduto && globalThis.__descoCeduto !== LINGUA;
function paint(key, html, moving = false){
  if (ceduto()) return;
  if (key === screenKey && key.startsWith('fermo:')) return;
  if (key === screenKey){
    const before = moving ? snapshot(app) : null;
    morph(app, html); globalThis.descoAdesso?.();   // le TV del 2021: misure e spazi prima di misurare (browser-aggiunte.js)
    adattaSchermo(app, screenKey); adattaColonne(app);   // prima del movimento: le carte volano verso le misure finali
    adattaFine(app);
    // la scena prima del movimento: il suo posto si sceglie sulle posizioni finali (durante il volo le carte sono altrove)
    if (moving && !introAperta()) scene(app, { ridotta: ridotta(), spazio: partitaDi(shown), ritmo: fattoreRitmo(shown), voce: diScena });
    if (moving) play(app, before);
    return;
  }
  // la prima schermata l'ha già disegnata la build (pagine.js) e chi guarda la vede: si riprende quella, senza rifarla
  const pronta = !screenKey && app.dataset.pronta && !document.documentElement.classList.contains('attesa') && key.startsWith('menu:');
  delete app.dataset.pronta;
  document.documentElement.classList.remove('attesa');
  if (pronta){ screenKey = key; morph(app, html); document.getElementById('semi-statici')?.remove(); adattaSchermo(app, screenKey); adattaColonne(app); return; }
  document.getElementById('semi-statici')?.remove();
  const fresh = !screenKey.startsWith(key.split(':')[0]);
  // dal salotto alla partita, in questa scheda: la partita comincia adesso sotto gli occhi di chi guarda, quindi
  // l'avvio («Smazzata 1 · Comincia Anna», «Mazzo sigillato») si vede (regia del 13/12); prima si segnava come già visto
  const comincia = moving && /(^|-)salotto$/.test(screenKey);
  screenKey = key;
  app.innerHTML = html; globalThis.descoAdesso?.();
  adattaSchermo(app, screenKey); adattaColonne(app);
  adattaFine(app);
  if (moving && fresh) play(app, null, { deal: true });
  // scene degli eventi (13 §5): su una schermata nuova gli eventi già successi si segnano come visti, senza scena
  const avvio = () => scene(app, { ridotta: ridotta(), spazio: partitaDi(shown), ritmo: fattoreRitmo(shown), voce: diScena });
  // la prima partita di un gioco di Natale sulla TV: prima il nome e chi si siede (intro.js), poi le scene d'inizio
  if (comincia && key === 'tv-gioco' && UI[shown.table.game]?.arena && apriIntro(shown, { nome: gameInfo(shown.table.game)?.name,
    modo: nomeRegolamento(GAMES[shown.table.game]?.rules, shown.table.options), dopo: () => { if (app.querySelector('.tv-gioco')) avvio(); } })) return;
  if (comincia) avvio();
  else scene(app, { nuova: true, spazio: partitaDi(shown) });
}
/** Quale partita del tavolo è (le chiavi delle scene ripartono a ogni partita): il gioco e quante partite sono
 *  cominciate in questa scheda (scena.js, spazioScene; anche dopo «Interrompi», un cambio di regole o un «Ancora» perso
 *  mentre la scheda era scollegata). Si conta a ogni stato mostrato, fotogrammi compresi (step): partitaDi(shown) dice
 *  lo spazio dell'ultimo. */
const contaPartite = spazioScene();
let spazio = '';
const diScena = (scene) => vocePerScene(shown, scene);   // la targa si vede e si sente insieme (voce-tavolo.js)
const partitaDi = (st) => (st ? spazio : '');
/** Al telefono, quando la partita è anche sulla TV (trasmessa o collegata in modo TV), le scene si fermano al livello 2. */
const ridotta = () => { const r = route(); return r.page === 'telefono' && !!r.code && (onAir(r.code) || (modoTavolo(r.code, shown) === 'tv' && shown?.table?.tv > 0)); };
function refresh(){ const r = route(); if (r.page === 'menu') renderMenu(r); else render(); aggiornaMenuTavolo(ctxTavolo()); aggiornaFogli(ctxTavolo()); aggiornaPrese(preseOra()); }
/** Le prese in chiaro a fine smazzata (backlog #7), per il foglio del telefono: '' se non c'è niente da contare. */
function preseOra(){ return route().page === 'telefono' && shown?.view ? UI[shown.table.game]?.prese?.(shown) || '' : ''; }
/** Il telefono ha un posto nella partita in corso: il tavolo non lo lascia uscire (cast.js: «Prima finisci la partita»). */
const inPartita = () => route().page === 'telefono' && shown?.table.phase === 'partita' && shown.me?.seat != null;
impostaRidisegno(() => refresh());   // Descoin e classifiche dal server (premi.js), solo con gli account accesi
impostaRidisegnoConto(() => refresh());   // entrare con l'account (conto.js)
// G26: entrati con l'account, si fa quello che si voleva fare (aprire il tavolo con gli amici, tornare a una pagina)
impostaDopoAccesso((a) => {
  if (a?.tipo === 'apri') return openTable(a.extra || { contro: 'amici' });
  if (a?.tipo === 'vai' && typeof a.hash === 'string' && a.hash.startsWith('#/')) return go(a.hash);
});
// G28: il riquadro «Cookie e statistiche» se manca la scelta (non sulla TV né sul ricevitore); «Cambia la scelta»
// nell'informativa ridisegna la pagina
avviaConsenso({ tv: schermoTV() || /[?&]ricevitore=/.test(location.search), dopo: () => { presenza.aggiorna(); refresh(); } });
initCast({ refresh, route: () => ({ ...route(), inPartita: inPartita(), codiceTv: abbinaTv() }) });
avviaRicevitoreCast();   // solo sulla TV che apre /?ricevitore=cast (Chromecast, ricevitore registrato)

// ---------- menu ----------
function renderMenu(r){
  // la TV (il browser di una smart TV o della Fire TV Stick) non mostra il menu: va subito a «Collega questa TV»
  // (richiesta di Sergio del 22/12). Non il ricevitore Cast, che aspetta il codice del tavolo dal telefono.
  if (tvDaCollegare(r)) return void openTable(null, { schermo: true }).catch(() => {});
  if (r.view === 'collega') return paint(`menu:collega:${r.code}`, collegaHTML(r.code));
  // le leghe (leghe.js) arrivano dalla rete: quando ci sono si ridisegna la stessa pagina, se è ancora quella
  // sul computer (lato.js, proposta B del 19/12): il menu a sinistra dentro ogni pagina del menu; mai sulla TV
  const largo = schermoLargo();
  const { key, html } = VISTE_CONTO.has(r.view) ? schermoConto(r) : VISTE_PREMI.has(r.view) ? schermoPremi(r) : VISTE_LEGHE.has(r.view) ? schermoLeghe(r, { rid: () => { const q = route(); if (q.view === r.view && q.code === r.code) renderMenu(q); } }) : menuScreen(r, { largo });
  paint(largo && !key.endsWith(':largo') ? `${key}:largo` : key, largo ? conLato(html, latoHTML(r, { profilo: vocePropria() })) : html);
  if (!guardia.codice()) document.title = titoloRotta(r);
  if (r.view === 'gioca' && r.f){ const p = app.querySelector('.pagina.catalogo'); if (p) filtra(p, r.f); }
}
// lo schermo che passa sopra o sotto LARGO (la finestra del computer allargata o stretta): la pagina del menu si rifà
try {
  segnaLargo();
  matchMedia(`(min-width: ${LARGO}px)`).addEventListener?.('change', () => { segnaLargo(); const r = route(); if (r.page === 'menu'){ screenKey = ''; renderMenu(r); } });
} catch { /* browser vecchio: resta la pagina com'era */ }
/** Apre un tavolo nuovo e ci entra. extra: { game?, modo?: 'tv' | 'telefoni' (dove si vede il tavolo, di base questo
 *  telefono), contro?: 'amici' | 'computer', solo?: { posti, livello } (i computer da sedere subito), lega? }
 *  schermo: «Usa come tavolo» dalla pagina d'inizio, sugli schermi da 600 px in su (01-voce-degli-utenti.md §6.1,
 *  voce 5): questo schermo va dritto alla pagina della TV (#/tv/CODICE), senza nome e senza posto; il QR c'è subito e il
 *  primo telefono che entra è il capotavola (table.js, capoOf). Il tavolo non si ricorda tra gli ultimi: qui non c'è un
 *  posto. */
async function openTable(extra, { schermo = false, abbina = true } = {}){
  const box = app.querySelector('.errore');
  if (aprendo) return;
  const amici = !schermo && extra?.contro !== 'computer';
  if (schermo){
    // G26: con l'apertura per account la TV non apre tavoli, aspetta il capotavola con un codice (abbina.js)
    if (abbina && (await statoPronto()) === 'accesi' && tavoliConAccount()) return go('#/abbina');
  } else if (amici && tavoliConAccount() && contoIo() === 'fuori') return schermoTV() ? go('#/abbina') : chiediAccount({ tipo: 'apri', extra: { ...extra, contro: 'amici' } });
  aprendo = true;
  try {
    let code;
    try { code = await createTableOnline(amici || schermo ? 'amici' : 'computer'); }
    catch (e){
      // G26: il server dice che per aprire un tavolo con gli amici serve un account (lui decide, non la pagina)
      // (la TV non mostra le pagine per entrare: aspetta il capotavola con un codice)
      if (e.codice === 'serve-account' && !schermo) return schermoTV() ? go('#/abbina') : chiediAccount({ tipo: 'apri', extra: { ...extra, contro: 'amici' } });
      // senza rete, contro il computer, si gioca lo stesso: il tavolo gira in questa pagina (fase 6 della roadmap)
      if (schermo || extra?.contro !== 'computer' || extra.sfida || !senzaRete(e)) throw senzaRete(e) ? new Error('Senza connessione puoi giocare solo contro il computer.') : e;
      azzeraCasa(); code = CODICE_CASA;
    }
    if (schermo) return go(`#/tv/${code}`);
    dimenticaAzione();   // un tavolo è aperto: niente più tavoli da aprire dopo l'entrata
    intent = extra || null;
    memo.set(`desco.modo.${code}`, extra?.modo === 'tv' ? 'tv' : 'telefoni');
    memo.set(`desco.contro.${code}`, extra?.contro === 'computer' ? 'computer' : 'amici');
    if (extra?.aperto) segnaAperto(code, 'mio');
    ricordaTavolo(code, extra?.game);
    go(`#/t/${code}`);
  } catch (e){
    if (box){ box.textContent = e.message; box.hidden = false; } else avviso(e.message);
  } finally { aprendo = false; }
}
/** Il tavolo è vuoto: solo il capotavola (i computer non contano), partita mai iniziata (08 S8). */
const tavoloVuoto = (st) => !!st?.me?.capo && st.table.phase === 'salotto' && !st.table.played && st.table.members.filter((m) => !m.bot).length === 1;
/** «Che gioco?», per tornarci da un tavolo vuoto. */
const catalogo = () => '#/gioca';

// ---------- tavolo: comune ----------
/** I suoni di uno stato disegnato (suoni.js): la nota di fine partita, una volta, sul telefono; sulla TV la voce
 *  narrante e gli effetti. Mai sul primo stato dopo il collegamento: chi apre la pagina non ha visto cambiare niente. */
const visto = { fase: undefined, st: null };
function suoniDelloStato(st){
  const tel = route().page === 'telefono', fase = st.table.phase;
  if (visto.fase !== undefined && visto.fase !== 'fine' && fase === 'fine'){
    if (tel) suona('fine', suoni);
    // i semi cadono sulla TV e sul telefono di chi ha vinto, una volta (festa.js)
    const vincono = postiVincitori(st);
    if (vincono.length && (!tel || vincono.includes(st.me?.seat))) coriandoli({ pezzi: tel ? 14 : 24 });
  }
  vocePerStato(st, { tv: !tel });   // la voce narrante e gli effetti della TV (voce-tavolo.js)
  visto.fase = fase; visto.st = st;
}
/** Uno stato (o un fotogramma) della coda diventa quello sullo schermo (coda.js). */
function mostra(st){
  shown = st;
  introDopoStato(st);
  applicaTovaglia(st.table.tovaglia);   // la tovaglia scelta dal capotavola (tovaglie.js), uguale su TV e telefoni
  spazio = contaPartite(shown);
  // la scelta sopravvive all'aggiornamento solo se ha ancora senso; i giochi che scelgono più carte decidono da sé (keep)
  const kept = UI[shown.table.game]?.keep;
  if (kept) sel = kept(shown, sel);
  else if (sel && typeof sel === 'string' && !shown.legal?.some((a) => a.card === sel)) sel = null;
  render();
  // tocca a te (turno.js): lo stesso segnale del nastro «Tocca a te» appena disegnato; vibra sul passaggio del turno,
  // non a ogni disegno
  turno.mostra(shown, { telefono: route().page === 'telefono', nastro: !!app.querySelector(NASTRO) });
  mostraReazioni(shown, { tv: route().page === 'tv' });
  suoniDelloStato(shown);
  mosseDopo();
  aggiornaMenuTavolo(ctxTavolo());
  aggiornaFogli(ctxTavolo());
  aggiornaPrese(preseOra());
}
// Tempo per mossa: il tavolo dice quanti millisecondi restano; ogni schermo conta da quando riceve lo stato.
let scadutoVisto = null;
function segnaTempo(st){
  if (st.ricevuto == null) st.ricevuto = Date.now();
  const sc = st.table?.scaduto;
  const chiave = sc ? `${st.table.code}.${st.table.played}.${sc.n}` : null;
  const mio = sc && (sc.id === st.me?.id || sc.ids?.includes(st.me?.id));
  if (sc && chiave !== scadutoVisto && mio && scadutoVisto !== null) avviso(sc.lunga ? 'Sono passati 3 minuti: il computer ha fatto la tua mossa.' : 'Il tempo è scaduto: il computer ha fatto la tua mossa.');
  scadutoVisto = chiave ?? '';
}
// Chi ha lasciato la partita (table.js, «lascia»): ogni schermo lo dice una volta, con che cosa succede adesso.
let lasciatoVisto = null;
function segnaLasciato(st){
  const l = st.table?.lasciato;
  const chiave = l ? `${st.table.code}.${l.n}` : '';
  if (l && chiave !== lasciatoVisto && lasciatoVisto !== null && !leaving) avviso(`${l.nome} ha lasciato il tavolo: ${l.interrotta ? 'la partita è finita' : 'gioca il computer'}.`);
  lasciatoVisto = chiave;
}
setInterval(() => {
  for (const e of document.querySelectorAll('.tempo-mossa[data-fine]')){
    const s = Math.max(0, Math.ceil((Number(e.dataset.fine) - Date.now()) / 1000)), b = e.querySelector('b');
    if (b && b.textContent !== String(s)) b.textContent = String(s);
    e.classList.toggle('poco', s <= 10);
    if (e.dataset.vista) e.hidden = s > Number(e.dataset.vista);
  }
}, 500);
function follow(st){
  if (route().page === 'tv' && seguiCapotavola(st, { trasmessa: isReceiver })) return;   // la TV parla la lingua del capotavola
  segnaTempo(st);
  ancoraQui.stato(st, { tv: route().page === 'tv' });
  segnaArrivo(st);   // il tempo di un gioco tenuto dal tavolo (orologio-tavolo.js)
  segnaLasciato(st);
  const r = route();
  if (leaving && leaving === r.code){
    // «Lascia il tavolo» o questo schermo come tavolo: appena il server conferma (non c'è più il proprio posto) si esce
    if (!st.me) return esciDavvero();
    // il via è arrivato al tavolo prima dell'«esci»: il posto resta (table.js risponde 'iniziata'), il telefono pure
    if (st.table.phase === 'partita' && st.me.seat != null) restaSeduto();
  }
  // intenzione presa dal menu: il capotavola sceglie subito il gioco e, contro il computer, siede i computer del
  // catalogo al livello dell'ultima volta. Il via lo dà lui, dal tavolo (studio «Dove e contro chi»: il tavolo è
  // l'unico posto dove si prepara la partita)
  if (intent && st.me?.capo && st.table.phase === 'salotto'){
    const it = intent; intent = null;
    const opts = it.opzioni && Object.keys(it.opzioni).length ? { options: it.opzioni } : {};
    if (it.sfida) conn.send({ t: 'sfida' });
    else if (it.game) conn.send({ t: 'gioco', game: it.game, ...opts });
    if (it.lega) conn.send({ t: 'lega', code: it.lega });   // «Gioca per la lega» (leghe.js)
    if (it.solo) for (let i = 1; i < it.solo.posti; i++) conn.send({ t: 'bot', level: it.solo.livello });
    // «Con chi è su Desco»: il tavolo si apre a tutti e la partita comincia subito contro il computer; chi arriva subentra
    if (it.aperto){ conn.send({ t: 'aperto', si: true }); conn.send({ t: 'via' }); }
  }
  // chi arriva tardi: quando la partita non è più in corso si ripresenta da solo (con il server di oggi entra nel
  // salotto; con quello nuovo anche a partita finita). Nella fase del primo stato il saluto l'ha già mandato net.js.
  const fase = `${st.table.phase}:${st.table.played}`;
  if (helloKey == null) helloKey = fase;
  else if (!st.me && st.table.phase !== 'partita' && nomeAlTavolo(r.code) && !leaving && !rifiuto && helloKey !== fase){ helloKey = fase; conn.hello(nomeAlTavolo(r.code), { ricorda: !arrivoAperto(r.code) }); }
  const nuovoArrivo = r.page === 'telefono' && !r.prova && !r.casa ? novitaAperto(st, r.code) : '';
  if (nuovoArrivo) avviso(nuovoArrivo);
  if (st.me && !r.prova){
    ricordaTavolo(r.code, st.table.game, Date.now(), comeResta(st));
    liberaAltri(r.code);
    // ricordo della prima partita (04 §5.2: O1, O3): oggi nessun aiuto lo legge (01-voce-degli-utenti.md P15)
    if (st.table.phase === 'fine' && lastPhase === 'partita' && st.me.seat != null){
      ricordo.set('desco.intro', '1');
      ricordo.set(`desco.giocato.${st.table.game}`, (Number(ricordo.get(`desco.giocato.${st.table.game}`)) || 0) + 1);
      // ogni tanto «Com'è andata?» (opinione.js): dopo qualche secondo, per lasciare vedere il risultato
      if (daChiedere({ tv: schermoTV() })){
        const gioco = st.table.game, computer = (st.table.members || []).some((m) => m.bot);
        setTimeout(() => { if (route().code === r.code) chiediOpinione({ gioco, computer }); }, 2500);
      }
    }
  }
  ridaiAudio(st, (m) => conn?.send(m));   // le impostazioni della voce che questo telefono ricorda
  lastPhase = st.table.phase;
  // mazzo sigillato (controlla.js): al «Via!» il proprio numero per il mazzo; in partita le carte della propria mano
  rispondi(st, (m) => conn?.send(m));
  annota(st);
  collegaInAttesa(st);
  riprendiPosto(st);
  richiestaCapo(st);
  coda.accoda(st);
}
/** G26: la TV da abbinare (#/collega/CODICE o il foglio «Collega la TV»). Appena questo telefono è al tavolo come
 *  capotavola si manda il codice della TV (abbina.js, collegaTv); il tavolo risponde { t: 'tv-collegata' } (tvCollegata)
 *  o con un errore (onError, CODICI_COLLEGA). Chi non è capotavola non può: lo si dice e basta. */
function collegaInAttesa(st){
  if (!collega || collega.mandato || !st.me || route().code !== collega.code) return;
  if (!st.me.capo){ const attesa = collega.attesa; collega = null; if (attesa){ tvInAttesa(null); return; } return mostraErrore('Solo chi ha aperto il tavolo può collegare la TV.'); }
  collega.mandato = true;
  tvInAttesa(null);
  collegaTv((m) => conn?.send(m), collega.schermo);
}
/** I messaggi del tavolo che non sono stati né errori (net.js, onAltro): la TV abbinata. */
function tvCollegata(m){
  if (m.t === 'segnalato') return avviso('Grazie. Abbiamo ricevuto la segnalazione.');
  if (m.t !== 'tv-collegata') return;
  collega = null;
  avviso('TV collegata');
}
/** #/collega/CODICE: il telefono ha inquadrato il QR della TV. Se ha un tavolo aperto di recente ci va e, da
 *  capotavola, abbina la TV (collegaInAttesa); altrimenti dice di aprire prima un tavolo. */
function collegaHTML(schermo){
  const t = ultimoTavolo();
  if (t && CODE_RE.test(t.codice)){
    collega = { schermo, code: t.codice, mandato: false };
    setTimeout(() => go(`#/t/${t.codice}`));
    return `<div class="centro su-tavolo"><p class="marchio">Desco</p><p>Un momento…</p></div>`;
  }
  // nessun tavolo aperto (22/12): la TV aspetta e il telefono sceglie il gioco; il tavolo che apre va sulla TV da solo
  tvInAttesa(schermo);
  setTimeout(() => { go('#/gioca'); avviso('Scegli il gioco: il tavolo comparirà sulla TV'); });
  return `<div class="centro su-tavolo"><p class="marchio">Desco</p><p>Un momento…</p></div>`;
}
/** Il codice della TV inquadrata prima di aprire un tavolo: vale 10 minuti come il codice (VITA_CODICE_MS) e resta
 *  anche se la pagina si ricarica (entrata con l'account). tvInAttesa() lo legge, tvInAttesa(codice) lo scrive,
 *  tvInAttesa(null) lo toglie. */
function tvInAttesa(schermo){
  const k = 'desco.tvAttesa';
  try {
    if (schermo === null) return void sessionStorage.removeItem(k);
    if (schermo) return void sessionStorage.setItem(k, JSON.stringify({ schermo, scade: Date.now() + VITA_CODICE_MS }));
    const t = JSON.parse(sessionStorage.getItem(k) || 'null');
    return t && CODICE_TV_RE.test(t.schermo) && t.scade > Date.now() ? t : null;
  } catch { return null; }
}
/** Riprendi il tuo posto (backlog 11), sul telefono nuovo: il capotavola ha detto sì, ci si presenta con la propria
 *  chiave (che ora apre il posto) e senza nome (il posto tiene il suo); no, o il posto è tornato collegato: lo si dice.
 *  Seduto, il nome del posto diventa il nome di questo telefono, anche per il collegamento (conn.nome): i saluti dopo,
 *  a ogni ricollegamento, mandano quello e non rinominano il posto. Finita o interrotta la partita, la richiesta
 *  finisce con lei, senza avvisi. */
function riprendiPosto(st){
  if (st.me){ if (riprendo){ riprendo = null; if (!st.table.anonimo) conn?.nome(st.me.name); } return; }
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
  // una conferma prima di una cosa che non si annulla (scrittura-desco): la domanda con il verbo, le conseguenze, il
  // pulsante con lo stesso verbo e «Annulla» (che dice no al telefono nuovo)
  const altro = x.nome && x.nome.toLowerCase() !== m.name.toLowerCase() ? [`Sul telefono nuovo c’è scritto ${x.nome}.`] : [];
  chiediConferma({ titolo: `Vuoi passare il posto di ${m.name} al telefono nuovo?`, testo: [...altro, `Le carte di ${m.name} passano al telefono nuovo. Con quello vecchio non potrai più entrare al tavolo.`],
    si: 'Passa il posto', no: 'Annulla', tag: chiesta,
    onSi: () => conn?.send({ t: 'conferma-posto', id: x.id, si: true }),
    onNo: () => conn?.send({ t: 'conferma-posto', id: x.id, si: false }) });
}
function enter(r){
  if (ceduto()){ conn?.close(); conn = null; return; }
  // tornare indietro (anche con il tasto del telefono) da un tavolo vuoto lo chiude, senza domande (08 S8)
  if (conn && aperto && r.page === 'menu' && !leaving && tavoloVuoto(shown)) chiudiVuoto(aperto);
  // seduto in una partita e si passa a un'altra schermata di Desco: il posto resta e la guardia ascolta il tavolo
  const seduto = r.page === 'menu' && aperto && !leaving && aperto !== CODICE_CASA && aperto !== CODICE_PROVA && daGuardare(shown) ? aperto : null;   // non il tavolo di casa né il giro di prova: vivono su questo telefono
  aperto = r.page === 'telefono' ? r.code : null;
  nomeRifiutato = false;
  gesti.azzera();
  conn?.close(); conn = null; shown = null; coda.svuota(); sel = null; link = 'ok'; lastError = '';
  ancoraQui.togli(); tavoloChiuso = '';
  if (seduto) guardia.apri(seduto); else if (r.page !== 'menu') guardia.chiudi();
  presenza.aggiorna(); aperti.aggiorna();
  applicaTovaglia(null);
  helloKey = null; lastPhase = null; scambio = null; riprendo = null; chiesta = null;
  turno.azzera();
  if (leaving && leaving !== r.code) leaving = null;
  document.getElementById('aiuto-tv')?.close?.();
  chiudiFogli();
  chiudiIntro();
  azzeraScene(); azzeraVoce();
  rifiuto = null;
  if (collega && (r.page !== 'telefono' || r.code !== collega.code)) collega = null;
  // la TV inquadrata prima di aprire un tavolo (collegaHTML): il primo tavolo in cui questo telefono è capotavola
  if (!collega && r.page === 'telefono' && r.code && !r.prova && !r.casa){ const t = tvInAttesa(); if (t) collega = { schermo: t.schermo, code: r.code, mandato: false, attesa: true }; }
  if (r.page !== 'abbina') fermaAbbina();
  if (r.page === 'abbina'){
    // G26: la TV con il codice di abbinamento (abbina.js); passa al tavolo quando il capotavola scrive il codice
    document.documentElement.dataset.schermo = 'tv';
    document.body.dataset.pagina = 'tv';
    screenKey = '';
    sveglia.vuoi(true);
    avviaAbbina({ ridisegna: () => { if (route().page === 'abbina') paint('abbina', abbinaHTML()); }, vai: go,
      // l'abbinamento è spento sul server (503 'schermi-spenti'): la TV apre il tavolo come prima
      ripiego: () => { if (route().page === 'abbina') openTable(null, { schermo: true, abbina: false }); } });
    return paint('abbina', abbinaHTML());
  }
  // che schermo è: la pagina della TV (letta da lontano) o un telefono/computer in mano (05 §4.3, PL-B B7)
  document.documentElement.dataset.schermo = r.page === 'tv' ? 'tv' : 'telefono';
  if (r.page === 'menu'){
    document.body.dataset.pagina = 'menu';
    // la rotta di prima contro il computer: si apre il tavolo contro il computer, come dal foglio (resta per i link)
    const contro = r.view === 'computer' ? r.id : null;
    if (contro){ history.replaceState(null, '', `#/gioco/${contro}`); r = { page: 'menu', view: 'gioco', id: contro }; }
    screenKey = '';
    sveglia.vuoi(false);
    renderMenu(r);
    scrollTo(0, 0);
    if (r.capitolo) document.getElementById(`guida-${r.capitolo}`)?.scrollIntoView();   // un capitolo della guida (guida.js)
    if (contro) apriContro(contro, 'computer');
    return;
  }
  screenKey = '';
  document.body.dataset.pagina = r.page;
  if (r.prova){
    // niente rete e niente ricordi: il tavolo del giro di prova non è un tavolo vero
    conn = connettiProva({ games: GAMES, gioco: r.prova, prova: PROVE[r.prova], ui: UI[r.prova], nome: savedName() || 'Tu', animale: savedAnimale(), titolo: gameInfo(r.prova)?.name,
      onState: (st, o) => { if (o?.daCapo){ coda.svuota(); gesti.azzera(); sel = null; azzeraScene(); azzeraVoce(); } follow(st); },
      onError: (e) => { gesti.errore(); turno.giocata(false); mostraErrore(e.msg || 'Non puoi farlo in questo momento.'); },
      esci: () => go(`#/gioco/${r.prova}`), gioca: () => { go(`#/gioco/${r.prova}`); setTimeout(() => scegliModo(r.prova, { scheda: true })); } });
    return render();
  }
  conn = (r.casa ? connectCasa : connectTable)({
    games: GAMES,
    code: r.code, role: r.page === 'tv' ? 'tv' : 'p', name: r.page === 'tv' ? '' : nomeAlTavolo(r.code), elenco: r.page === 'telefono' && arrivoAperto(r.code) === 'elenco',
    // arriva da un link o da un QR: non l'ha aperto questa pagina, qui non si è mai seduto, e non è una prova
    arrivo: r.page === 'telefono' && !seated(r.code) && !arrivoAperto(r.code) && !memo.get(`desco.contro.${r.code}`) && !eProva(),
    onState: follow,
    onAltro: tvCollegata,
    onError: (e) => {
      // il tavolo si è chiuso (nessuno giocava più, o dalla console): la pagina dice perché, senza aspettare il 404
      if (e.code === 'chiuso'){ conn?.close(); return tavoloFinito(r.code, e.msg); }
      // il tavolo aperto a tutti (aperti.js): chi è stato tolto non rientra; dall'elenco il posto può essere già di un altro
      if (e.code === 'fuori') return nonCiSiSiede(r.code, 'Non sei più a questo tavolo', e.msg);
      if (!shown?.me && arrivoAperto(r.code) === 'elenco' && ['privato', 'pieno', 'iniziata'].includes(e.code)) return nonCiSiSiede(r.code, 'Il posto non è più libero', e.code === 'privato' ? e.msg : 'Un’altra persona si è seduta prima di te. Puoi scegliere un altro tavolo.');
      // chi arriva tardi riceve «la partita è già iniziata»: la pagina lo dice già, niente avviso
      if (e.code === 'iniziata' && !shown?.me) return;
      // G26: un tavolo da soli non fa sedere nessun altro: una pagina che lo dice (renderPhone)
      if (e.code === 'tavolo-solo' && !shown?.me){ rifiuto = { titolo: 'Tavolo da soli', testo: e.msg || 'A questo tavolo si gioca da soli contro il computer.' }; return render(); }
      // G26: la TV non si è abbinata (abbina.js): le parole del server per gli errori dell'abbinamento
      if (CODICI_COLLEGA.has(e.code)){ collega = null; return mostraErrore(testoErroreCollega(e)); }
      // il nome ricordato non basta (tavolo pieno, nome vuoto): si mostra il modulo del nome con l'errore
      if (['pieno', 'nome', 'chiave'].includes(e.code) && !shown?.me) nomeRifiutato = true;
      if (['codice', 'posto'].includes(e.code) && !shown?.me) riprendo = null;   // il posto non si riprende (backlog 11)
      gesti.errore();   // una carta lasciata dal dito che aspettava il tavolo torna in mano
      turno.giocata(false);   // e se toccava a te, il titolo lo dice di nuovo
      mostraErrore(e.msg || 'Non puoi farlo in questo momento.');
    },
    // 'assente' arriva solo dopo un 404 vero del tavolo (net.js); gli altri stati senza collegamento hanno una barra
    // (e il titolo torna «Desco»: niente «Tocca a te» per un tavolo che non c'è più)
    onLink: (s) => { link = s; if (s === 'assente') return tavoloFinito(r.code, shown || seated(r.code) ? CHIUSO_SENZA_NESSUNO : ''); render(); },
  });
  if (r.page === 'telefono'){ prepareCast(r.code); if (!r.casa) contoPronto(); }   // chi è entrato: la conferma prima di chiudere la pagina
  render();
}
/** Questo telefono non può sedersi a un tavolo aperto a tutti: una pagina che dice perché, e il tavolo si dimentica. */
function nonCiSiSiede(code, titolo, testo){
  conn?.close(); conn = null; link = 'ok';
  rifiuto = { titolo, testo, via: true };
  forgetSeat(code); dimenticaTavolo(code); segnaAperto(code, null);
  turno.azzera(); ancoraQui.togli(); chiudiFogli();
  render();
}
/** Il tavolo non c'è più. perche: la frase da leggere; vuota se questo telefono non ci si era mai seduto (codice sbagliato). */
const CHIUSO_SENZA_NESSUNO = 'Un tavolo si chiude dopo 5 minuti se nessuno è collegato.';
let tavoloChiuso = '';
function tavoloFinito(code, perche){
  link = 'assente'; tavoloChiuso = perche || '';
  dimenticaTavolo(code); forgetSeat(code); turno.azzera(); ancoraQui.togli();
  render();
}
/** La barra del collegamento: senza rete, tavolo che non risponde, tavolo già su 4 TV o pieno (net.js, AVVISI_RETE). */
const linkBar = () => (link !== 'ok' && link !== 'assente' && AVVISI_RETE[link] ? `<p class="avviso avviso-rete" role="status">${AVVISI_RETE[link]}</p>` : '');
/** Lo schermo resta acceso sulla TV del tavolo e sul telefono seduto in partita (sveglia.js). */
const schermoAcceso = () => { const r = route(); return r.page === 'abbina' || link !== 'assente' && (r.page === 'tv' || (r.page === 'telefono' && shown?.me?.seat != null && shown.table.phase === 'partita')); };
const errBar = () => (lastError ? `<p class="avviso errore avviso-errore" role="alert">${lastError.replace(/[<>&]/g, '')}</p>` : '');
function mostraErrore(msg){ lastError = msg; render(); setTimeout(() => { lastError = ''; render(); }, 3500); }

function render(){
  if (gesti.occupato()){ rinviato = true; return; }
  disegna();
  adattaBarra();
  segnaScorre(app);
  gesti.dopoDisegno();
  sveglia.vuoi(schermoAcceso());
}
/** Il codice del tavolo dentro una frase d'attesa: il codice come dato, letto lettera per lettera. */
const codiceInFrase = (code) => dato({ valore: code, voce: [...String(code)].join(' '), classe: 'dato-codice' });
function disegna(){
  const r = route();
  if (r.page === 'menu') return;
  if (r.page === 'abbina') return paint('abbina', abbinaHTML());
  if (link === 'assente') return paint('assente', goneHTML(r.code, { tv: r.page === 'tv', chiuso: tavoloChiuso }));
  if (!shown && !rifiuto) return paint('attesa', `<div class="centro su-tavolo">${linkBar()}<p class="marchio">Desco</p><p>Collegamento…</p></div>`);
  if (r.page === 'tv'){
    const { key, html, moving } = tvScreen(r, shown, UI[shown.table.game], { bars: linkBar(), esito: esitoLegaHTML(shown, { tv: true }) });
    return paint(key, html, moving);
  }
  return renderPhone(r, shown);
}

// ---------- telefono ----------
function renderPhone(r, st){
  if (rifiuto && (rifiuto.via || !st?.me)){
    return paint('fermo:solo', `<div class="salotto pagina-attesa"><div class="centro-modulo"><h1 class="titolo-schermo">${rifiuto.titolo}</h1>
      <p class="nota">${rifiuto.testo.replace(/[<>&]/g, '')}</p>
      <a class="bt" href="#/">${ICON.indietro}<span>Torna all’inizio</span></a></div></div>`);
  }
  const g = gameInfo(st.table.game), ui = UI[st.table.game];
  const bars = linkBar() + errBar();
  // al tavolo aperto a tutti il nome è quello dell'animale: non si chiede e quello scritto sul telefono non si mostra
  const ilNome = st.table.anonimo ? nomeDi(savedAnimale()) : nomeAlTavolo(r.code);
  if (!st.me){
    // chi arriva a partita iniziata (00 §5.3, P4): testo onesto, regole e ritorno all'inizio; si siede da solo dopo
    // «Eri seduto qui?» (backlog 11): con un posto da riprendere la pagina segue il tavolo (il modulo del nome resta)
    if (st.table.phase !== 'salotto'){
      const attesa = st.posto?.stato === 'attesa';
      return paint(ilNome || attesa || postiDaRiprendere(st).length ? 'iniziata' : 'fermo:iniziata', iniziataHTML(r, st, g, { bars, nome: ilNome, attesa }));
    }
    // con il nome ricordato ci si siede da soli (il saluto parte con il collegamento): niente modulo che lampeggia (S16)
    if (nomeAlTavolo(r.code) && !nomeRifiutato) return paint('attesa', `<div class="centro su-tavolo"><p class="marchio">Desco</p><p>Stai entrando al tavolo ${codiceInFrase(r.code)} come <b>${ilNome.replace(/[<>&]/g, '')}</b>…</p></div>`);
    if (st.table.anonimo) return paint('siediti', sieditiHTML(r, st, g, { bars, animale: savedAnimale(), colore: savedColore() }));
    return paint('fermo:nome', nomeHTML(r, st, intent ? gameInfo(intent.game) : g, { bars, apre: !!intent, error: lastError, animale: savedAnimale(), colore: savedColore() }));
  }
  // arrivato a partita finita (server nuovo): è al tavolo ma senza posto fino alla prossima partita
  if (st.me.seat == null && st.table.phase !== 'salotto') return paint('aspetta', aspettaHTML(r, st, g, { bars }));
  if (scambio && !(st.me.capo && st.table.phase === 'salotto' && st.table.coppie)) scambio = null;   // le coppie non si scambiano più
  if (st.table.phase === 'salotto' || !ui || !st.view){
    return paint('salotto', lobbyHTML(r, st, g, { bars, modo: modoTavolo(r.code, st), contro: controTavolo(r.code), livello: livelloComputer(st.table.game), lega: rigaLegaHTML(st), tondoLega: haLeghe(), scambio, invito: schermoLargo() ? invitaQuiHTML(r.code) : '' }));
  }
  paint('gioco', phoneGameHTML(r, st, ui, sel, { bars, esito: esitoLegaHTML(st), festa: r.prova ? '' : festaHTML(registraCammino(st, ricordo)) + descoinFineHTML(st) + invitoAccountHTML(st) }), true);
  if (!r.prova && !st.table.anonimo) suggerisciPosti(app, avviso);   // posti compatti (G22): la prima volta, «Tocca un nome…»
}

/** Dove si vede il tavolo (studio «Dove e contro chi»): 'tv' se il capotavola l'ha scelto in «Dove si vede il tavolo»
 *  o se una TV è collegata, altrimenti 'telefoni' (questo telefono). */
const modoTavolo = (code, st) => (memo.get(`desco.modo.${code}`) === 'tv' || st?.table.tv > 0 ? 'tv' : 'telefoni');
/** Contro chi si è aperto il tavolo: 'computer' (un posto vuoto solo, niente codice) o 'amici'. */
const controTavolo = (code) => (memo.get(`desco.contro.${code}`) === 'computer' ? 'computer' : 'amici');
/** Apre il tavolo di un gioco, con gli amici o contro il computer (i computer del catalogo, al livello dell'ultima
 *  volta per questo gioco). */
function apriContro(id, contro){
  const g = gameInfo(id);
  // un gioco da soli (catalogo: solo): un posto, niente codice né inviti, come contro il computer (va anche senza rete)
  if (g?.solo) return openTable({ game: id, contro: 'computer', solo: { posti: 1, livello: 'normale' } });
  // «Con chi è su Desco»: se c'è già un tavolo aperto di quel gioco ci si siede lì, altrimenti se ne apre uno
  if (contro === 'aperto' && g?.computer){
    const [gia] = tavoliAperti(id);
    return gia ? siediAperto(gia.codice) : openTable({ game: id, contro: 'amici', aperto: true, solo: { posti: g.computer.posti, livello: livelloComputer(id) } });
  }
  if (contro === 'computer' && g?.computer) return openTable({ game: id, contro, solo: { posti: g.computer.posti, livello: livelloComputer(id) } });
  return openTable({ game: id, contro: 'amici' });
}
/** Un tocco su un tavolo aperto a tutti: ci si siede subito, con il proprio animale e senza scrivere niente. */
function siediAperto(code){
  if (!CODE_RE.test(code)) return;
  segnaAperto(code, 'elenco');
  go(`#/t/${code}`);
}
/** «Fai un giro di prova» nel foglio delle regole: sul telefono e sul computer in un'altra scheda (chi è seduto non
 *  lascia il tavolo); sulla TV e dentro un giro di prova non c'è. */
const provaNelFoglio = () => { const r = route(); return r.page === 'tv' || r.prova ? false : 'nuova'; };
/** Questo schermo è il browser di una TV sull'Inizio o su «Gioca sulla TV»: la TV va al tavolo (#/abbina o il suo
 *  tavolo) e non mostra il menu. Il ricevitore Cast resta fermo ad aspettare il codice. */
const tvDaCollegare = (r) => schermoTV() && document.documentElement.dataset.ricevitore !== '1' && ['inizio', 'sulla-tv'].includes(r.view);
/** G26: la TV si abbina con il suo codice (la apre il capotavola, con l'apertura per account accesa). */
const abbinaTv = () => tavoliConAccount() && !!shown?.me?.capo && route().page === 'telefono' && !route().casa && !route().prova;
/** Quello che serve ai fogli del tavolo. */
const ctxTavolo = () => { const r = route(); return { code: r.code, st: shown, air: r.code ? onAir(r.code) : false, modo: r.code ? modoTavolo(r.code, shown) : null }; };

// ---------- uscire (00 §5.3, P5) ----------
function chiediUscita(){
  const r = route(), st = shown;
  if (r.prova) return go(`#/gioco/${r.prova}`);
  if (r.page !== 'telefono' || !st?.me){ conn?.close(); return go('#/'); }
  if (tavoloVuoto(st)) return lascia(catalogo(r.code));
  if (st.table.phase === 'partita' && st.me.seat != null){
    return chiediConferma({ titolo: 'Vuoi uscire dalla partita?', testo: `Il posto resta tuo. Quando tocca a te, gli altri ti aspettano. Puoi rientrare con il codice ${r.code} o dalla pagina d’inizio.`,
      si: 'Esci', no: 'Resta', onSi: () => go('#/') });
  }
  const next = st.me.capo ? altroCapo(st) : null;
  chiediConferma({ titolo: 'Vuoi lasciare il tavolo?', testo: [`Puoi tornare alla partita con il codice ${r.code}.`, ...(next ? [`${next.name} prende il posto del capotavola.`] : [])],
    si: 'Lascia', no: 'Resta', onSi: lascia });
}
/** «Lascia la partita»: si esce davvero. Dove c'è il computer e resta un'altra persona, il computer gioca al posto di
 *  chi lascia fino alla fine; altrimenti la partita finisce per tutti (table.js, «lascia»). La conferma lo dice. */
function chiediLascia(){
  const st = shown, r = route();
  if (r.page !== 'telefono' || !st?.me || st.table.phase !== 'partita' || st.me.seat == null) return chiediUscita();
  const continua = continuaSenza(st);
  chiediConferma({ titolo: 'Vuoi lasciare la partita?', testo: continua ? 'Se lasci la partita, il computer giocherà al posto tuo fino alla fine. Non potrai rientrare e non prenderai punti.' : 'La partita finisce per tutti.',
    si: 'Lascia', no: 'Resta', onSi: () => lascia('#/', { messaggio: 'lascia' }) });
}
/** Lascia il posto: «esci» al tavolo, posto e tavolo dimenticati; quando il tavolo conferma (follow) si va a dove.
 *  Senza conferma: dopo 1,5 s si esce lo stesso; con conferma: true (questo schermo come tavolo) si resta e si chiede di
 *  riprovare, perché passare alla TV con il posto ancora al tavolo lascerebbe un giocatore scollegato. */
function lascia(dove = '#/', { conferma = false, messaggio = 'esci' } = {}){
  const code = route().code;
  leaving = code; leavingTo = dove; leavingModo = memo.get(`desco.modo.${code}`); leavingContro = memo.get(`desco.contro.${code}`);
  conn?.send({ t: messaggio });
  forgetSeat(code); dimenticaTavolo(code); memo.set(`desco.modo.${code}`, null); memo.set(`desco.contro.${code}`, null); segnaAperto(code, null);
  clearTimeout(leavingTimer);
  leavingTimer = setTimeout(() => { if (leaving === code) conferma ? restaSeduto(NON_RISPONDE) : esciDavvero(); }, conferma ? 4000 : 1500);
}
const NON_RISPONDE = 'Connessione persa. Riprova tra poco.';
/** L'uscita non c'è stata: il tavolo ha dato il via prima dell'«esci», oppure non risponde (msg). Il telefono resta al
 *  suo posto e ricorda di nuovo il tavolo; se voleva fare da tavolo, il foglio dice «Prima finisci la partita». */
function restaSeduto(msg = ''){
  const code = leaving, tv = leavingTo === `#/tv/${code}`;
  leaving = null; leavingTo = '#/'; clearTimeout(leavingTimer);
  memo.set(`desco.modo.${code}`, leavingModo); memo.set(`desco.contro.${code}`, leavingContro);
  ricordaPosto(code); ricordaTavolo(code, shown?.table.game);
  if (msg) mostraErrore(msg);
  else if (tv) setTimeout(() => { if (route().code === code) castHelp(code); });   // dopo il disegno della partita
}
function esciDavvero(){
  const dove = leavingTo, code = leaving;
  leaving = null; leavingTo = '#/'; clearTimeout(leavingTimer); conn?.close(); conn = null;
  shown = null;   // il posto non c'è più: nessuna guardia del tavolo sulla pagina dove si va (enter)
  if (code){ forgetSeat(code); dimenticaTavolo(code); }   // uno stato arrivato prima della conferma li avrebbe ricordati di nuovo (net.js, follow)
  go(dove);
}
/** «Usa questo schermo come tavolo» (cast.js): prima si lascia il posto, come con «Lascia il tavolo», e si passa alla
 *  pagina della TV solo quando il tavolo lo conferma. Niente giocatore fantasma, il capotavola passa subito a chi è
 *  collegato, e su quella pagina non c'è «Le mie carte». In partita il posto resta: il foglio lo spiega. */
function specchio(code){
  if (inPartita()) return castHelp(code);
  document.getElementById('aiuto-tv')?.close(); document.getElementById('foglio-collega')?.close();
  if (route().page === 'telefono' && route().code === code && shown?.me && conn){
    return link === 'ok' ? lascia(`#/tv/${code}`, { conferma: true }) : mostraErrore(NON_RISPONDE);
  }
  go(`#/tv/${code}`);
}
// ---------- uscire dall'account, chiudere la pagina (Sergio, 23/12/2026) ----------
/** I tavoli in cui questo telefono ha ancora un posto: quello aperto, quello guardato, quelli di «Torna al tavolo». */
const mieiTavoli = () => tavoliVivi().map((t) => t.codice).filter(seated);
/** Al tavolo non c'è un'altra persona. */
const daSolo = (st) => st.table.members.filter((m) => !m.bot).length <= 1;
const comeResta = (st) => ({ solo: daSolo(st), tiene: daSolo(st) || (st.table.phase === 'partita' && !!GAMES[st.table.game]?.bot) });
/** Seduto a un tavolo, questo telefono libera quelli dove era da solo: non ci tornerà e nessuno lo aspetta (Sergio,
 *  30/12/2026). Dove ci sono altre persone il posto resta, come prima. */
function liberaAltri(code){
  if (code === CODICE_CASA) return;
  for (const t of tavoliVivi()){
    if (t.codice === code || !t.solo || t.codice === CODICE_CASA || !seated(t.codice)) continue;
    diUscita(t.codice); forgetSeat(t.codice); dimenticaTavolo(t.codice);
    memo.set(`desco.modo.${t.codice}`, null); memo.set(`desco.contro.${t.codice}`, null);
  }
}
/** Le conseguenze per la partita di chi lascia (le stesse di «Lascia la partita»). */
const continuaSenza = (st) => !!GAMES[st.table.game]?.bot && st.table.members.some((m) => m.id !== st.me.id && m.seat != null && !m.bot);
/** «Esci dall'account» con un tavolo aperto: che cosa succede al tavolo. null se non ce n'è. */
function domandaUscitaConto(){
  const [code] = mieiTavoli(), st = guardia.stato();
  if (!code) return null;
  const testo = st ? (continuaSenza(st) ? 'Se esci, lasci anche la partita: il computer giocherà al posto tuo fino alla fine e non potrai rientrare.' : 'Se esci, lasci anche la partita, che finisce per tutti.')
    : 'Se esci, lasci anche il tavolo a cui stai giocando.';
  return { titolo: 'Vuoi uscire dall’account?', testo };
}
/** Uscito dall'account: il telefono lascia i suoi tavoli e non li propone più. */
function lasciaTavoli(){
  const codici = mieiTavoli();
  guardia.chiudi();
  for (const code of codici){
    if (code === CODICE_CASA) azzeraCasa(); else diUscita(code);
    forgetSeat(code); dimenticaTavolo(code); memo.set(`desco.modo.${code}`, null); memo.set(`desco.contro.${code}`, null);
  }
}
impostaUscitaTavolo({ domanda: domandaUscitaConto, lascia: lasciaTavoli, conferma: chiediConferma });
/** Seduto adesso a un tavolo vero, in questa pagina: sulla pagina del tavolo o con la striscia «Torna al tavolo». */
const sedutoOra = () => { const r = route(); return !!guardia.codice() || (r.page === 'telefono' && !r.prova && !r.casa && !leaving && !!shown?.me); };
// Chi è entrato con l'account e chiude la pagina da seduto: il browser chiede conferma. Il testo è del browser e non si
// può cambiare; Safari su iPhone non lo mostra mai, Chrome su Android non lo mostra a chi toglie la scheda.
let inCambioLingua = false;   // cambiare lingua ricarica la pagina, ma nessuno se ne va
addEventListener('beforeunload', (e) => { if (inCambioLingua || !sedutoOra() || typeof contoIo() !== 'object') return; e.preventDefault(); e.returnValue = true; });
// La pagina se ne va: ogni tavolo lo sa e, se non torna in tempo, libera il posto (table.js, partenze; una ricarica torna subito).
addEventListener('pagehide', () => { for (const code of mieiTavoli()) if (code !== CODICE_CASA) diUscita(code, 'chiusa'); segnaChiusi(); });
/** Di nuovo su una pagina che non è il tavolo entro il minuto (ricaricata, riaperta, ripresa dalla cache del browser):
 *  la guardia si ricollega e il posto resta. */
function riprendiTavolo(){
  scordaChiusi();
  const t = ultimoTavolo();
  if (t?.chiuso != null && route().page === 'menu' && !guardia.codice() && t.codice !== CODICE_CASA && seated(t.codice)) guardia.apri(t.codice);
}
addEventListener('pageshow', (e) => { if (e.persisted) riprendiTavolo(); });

/** Chiude il tavolo vuoto che si sta lasciando con «indietro» del browser: il capotavola se ne va e lo dimentica. */
function chiudiVuoto(code){
  conn?.send({ t: 'esci' });
  forgetSeat(code); dimenticaTavolo(code); memo.set(`desco.modo.${code}`, null); memo.set(`desco.contro.${code}`, null);
}

/** Invita: il sistema di condivisione del telefono, oppure il link copiato. Il link sta già nel testo: passato anche
 *  come url, WhatsApp e gli altri lo mettevano due volte (segnalato dall'utente il 07/12). */
async function condividi(code){
  const g = gameInfo(shown?.table.game), url = joinUrl(code);
  const text = testoInvito(code, url, g?.name, shown?.table.anonimo ? savedName() : shown?.me?.name || savedName());
  try { if (navigator.share){ await navigator.share({ title: 'Desco', text }); return; } } catch (e){ if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); lastError = ''; avviso('Link copiato'); } catch { avviso(`Scrivi il codice ${code} su ${hostSito()}.`); }
}

// ---------- gesti sulle carte (10, gesti.js) ----------
/** Il tocco breve di una mossa fatta: rispetta «Vibra al tuo turno» spento, come ogni vibrazione. */
const tocco = () => { if (!silenzioso()) navigator.vibrate?.(15); };
/** La strada di ogni mossa sulle carte, toccata o trascinata: { action?, sel } → la mossa al tavolo, la scelta, il disegno. */
function esegui(res){
  sel = res.sel;
  if (res.action && !doppione(res.action)){ inviaMossa(res.action); tocco(); }
  render();
}
/** Due tocchi veloci sullo stesso pulsante sono un tocco solo: al tavolo sarebbero due mosse valide («Carta» nel Sette e
 *  mezzo farebbe sballare, «Avanti» nei Mimi salterebbe una squadra). La stessa mossa vale di nuovo dopo questo tempo. */
const DOPPIO_MS = 450;
let ultimaMossa = { testo: '', alle: 0 };
function doppione(action){
  const testo = JSON.stringify(action), ora = performance.now(), si = testo === ultimaMossa.testo && ora - ultimaMossa.alle < DOPPIO_MS;
  if (!si) ultimaMossa = { testo, alle: ora };
  return si;
}
/** Le mosse che muovono una carta: fanno il suono della carta. */
const CON_CARTA = new Set(['gioca', 'pesca', 'scarta', 'scambia', 'scambio', 'cambia', 'carta', 'mazzo', 'ponte-mazzo', 'scopri', 'gira']);
/** La mossa al tavolo, subito. Dal 07/12 non c'è più «Annulla la carta» (scelta dell'utente, docs/DECISIONI.md). */
function inviaMossa(action){
  if (!conn) return;
  if (CON_CARTA.has(action?.type)) suona('carta', suoni);
  if (action?.type === 'gioca') turno.giocata();   // per te hai già giocato: via «Tocca a te» dal titolo
  conn.send({ t: 'mossa', action });
}

// ---------- testo libero (mosse `libere` del motore: «Nomi, cose, città») ----------
/** Il telefono seduto in partita, con l'interfaccia del suo gioco; altrimenti null. */
const uiSeduto = () => (route().page === 'telefono' && shown?.view && shown.me?.seat != null && shown.table.phase === 'partita' ? UI[shown.table.game] : null);
/** Dopo ogni disegno il gioco può avere mosse da mandare da solo (ui.dopo: consegnare le parole a manche chiusa). */
function mosseDopo(){
  const ui = uiSeduto();
  if (ui?.dopo) for (const action of ui.dopo(shown, app) || []) inviaMossa(action);
}
/** Si lascia un campo di testo del gioco (data-campo): il gioco dice che cosa mandare al tavolo (ui.campo). */
document.addEventListener('change', (e) => {
  if (!e.target.matches?.('input[data-campo]') || !app.contains(e.target)) return;
  const action = uiSeduto()?.campo?.(shown, app);
  if (action) inviaMossa(action);
});
/** I cursori di «Voce e ritmo» (foglio-voce.js): il numero segue il dito, il tavolo lo sa quando il dito si alza. */
document.addEventListener('input', (e) => {
  const c = e.target.closest?.('input[data-volume]');
  if (!c) return;
  c.closest('dialog').dataset.muove = '1'; c.parentElement.querySelector('output').textContent = c.value;
});
document.addEventListener('change', (e) => {
  const c = e.target.closest?.('input[data-volume]');
  if (!c) return;
  delete c.closest('dialog').dataset.muove;
  if (conn && shown?.me?.capo) cambiaAudio({ [c.dataset.volume]: Number(c.value) }, shown, (m) => conn.send(m));
});
/** «Invio» in un campo del gioco: si passa al campo dopo (sull'ultimo la tastiera si chiude). */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.matches?.('input[data-campo]')) return;
  e.preventDefault();
  const campi = [...app.querySelectorAll('input[data-campo]')], dopo = campi[campi.indexOf(e.target) + 1];
  if (dopo) dopo.focus(); else e.target.blur();
});

// ---------- eventi ----------
const dito = creaDito();   // un pulsante che cambia mossa sotto il dito non si preme (dito.js)
document.addEventListener('pointerdown', dito.giu, true);
document.addEventListener('click', (e) => {
  if (dito.cambiato(e) && shown) return;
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
  if (salta){
    e.preventDefault();
    const dove = document.getElementById(salta.dataset.salta);
    dove?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (!e.detail) dove?.querySelector('a, button')?.focus({ preventScroll: true });   // dalla tastiera o dal telecomando
    return;
  }
  // «Che gioco?»: il tocco sul gioco apre il foglio «Come giocate a …?» (Home ripensata del 07/12)
  const gi = e.target.closest('a.gioco');
  const nuova = e.metaKey || e.ctrlKey || e.shiftKey;
  if (gi && route().page === 'menu' && !nuova) pioggia(gi.querySelector('.gioco-fascia') || gi);   // 09 §4
  const ap = e.target.closest('a[data-apri]');
  if (ap && route().page === 'menu' && !nuova){
    e.preventDefault();
    return gameInfo(ap.dataset.apri)?.solo ? apriContro(ap.dataset.apri, 'computer') : scegliModo(ap.dataset.apri);
  }
  // una scheda senza foglio («Altri giochi»): il collegamento vero è /cucu, dentro l'app si resta nella pagina
  if (gi && !nuova && gi.dataset.game){ e.preventDefault(); return go(`#/gioco/${gi.dataset.game}`); }
  const op = e.target.closest('[data-opt]');
  if (op && !op.disabled) return sceltaRegola(op.dataset.opt, JSON.parse(op.dataset.val));
  const a = e.target.closest('[data-act]');
  // posti compatti (G22): il tocco su un nome del tavolo apre o chiude i conti di tutti i posti
  if (!a){ if (shown && nomeToccato(e.target)) cambiaPosti(); return; }
  const act = a.dataset.act, id = a.dataset.id, r = route();
  if (act.startsWith('lega-') && azioneLeghe(act, a, { route, go, avviso, openTable, conn, shown, modo: null })) return;
  if (act.startsWith('conto-') && azioneConto(act, a, { avviso })) return;
  // sfida del giorno (G14): un tavolo da soli contro il computer; il tavolo mette gioco, regole e computer del giorno
  if (act === 'sfida-gioca') return openTable({ game: a.dataset.gioco, contro: 'computer', sfida: true });
  // dal menu «⋯» si chiude il menu prima di fare (tranne le scelte che restano lì)
  if (a.closest('#menu-tavolo') && act !== 'conferma' && act !== 'silenzioso' && act !== 'suoni' && act !== 'voce-qui' && act !== 'tovaglia' && act !== 'aperto') chiudiPiano(document.getElementById('menu-tavolo'));
  if (a.closest('#foglio-tv')) chiudiPiano(document.getElementById('foglio-tv'));
  switch (act){
    case 'filtro': return filtraCatalogo(a);
    case 'schermo-tavolo': return openTable(null, { schermo: true });
    case 'scegli-modo': return gameInfo(id)?.solo ? apriContro(id, 'computer') : scegliModo(id, { scheda: r.view === 'gioco' });
    case 'modo-gioco': {
      // dal foglio «Con gli amici» o «Contro il computer»: si ricorda la scelta per questo gioco e si apre il tavolo
      const m = ['computer', 'aperto'].includes(a.dataset.modo) ? a.dataset.modo : 'amici';
      chiudiPiano(document.getElementById('foglio-modi'));
      ricordaModo(id, m);
      return apriContro(id, m);
    }
    case 'siediti-aperto': return siediAperto(id);
    case 'siediti-animale': return siediti(nomeDi(savedAnimale()), { ricorda: false });
    // «Chi può entrare» (aperti.js): lo decide il capotavola, nel salotto o dal menu «⋯» anche in partita
    case 'aperto': if (conn && shown?.me?.capo) conn.send({ t: 'aperto', si: a.dataset.val === 'si' }); return;
    case 'togli': {
      const m = shown?.table.members.find((x) => x.id === id);
      return m && chiediConferma({ titolo: `Vuoi togliere ${m.name} dal tavolo?`, testo: 'Non potrà più rientrare a questo tavolo. Se la partita è in corso, il computer giocherà al suo posto.', si: 'Togli', no: 'Annulla', onSi: () => conn?.send({ t: 'togli', id }) });
    }
    case 'segnala': {
      const m = shown?.table.members.find((x) => x.id === id);
      return m && chiediConferma({ titolo: `Vuoi segnalare ${m.name}?`, testo: 'Se due persone segnalano lo stesso giocatore, il giocatore deve lasciare il tavolo. Nessuno vede chi ha segnalato.', si: 'Segnala', no: 'Annulla', onSi: () => conn?.send({ t: 'segnala', id }) });
    }
    case 'cambia-nome':
      if (shown?.table.anonimo) return chiediAnimale({ animale: savedAnimale(), colore: mioColore() });   // al tavolo aperto a tutti si cambia l'animale, non il nome
      return chiediNome(shown?.me?.name || savedName(), { animale: savedAnimale(), colore: mioColore() });   // il nome al tavolo («Nonna 2»)
    case 'reazioni': return apriReazioni();
    case 'reazione': if (conn) conn.send({ t: 'reazione', r: a.dataset.r }); if (!a.closest('dialog')) a.disabled = true; return chiudiPiano(a.closest('dialog'));
    case 'reazioni-si': if (conn && shown?.me?.capo) conn.send({ t: 'reazioni', si: a.dataset.val === 'si' }); return;
    case 'scegli-animale': return chiediAnimale({ animale: savedAnimale(), colore: savedColore() });
    case 'animale': case 'colore': {
      // G14: un tocco salva; al tavolo il saluto lo dice subito a tutti (il colore solo se nessun altro ce l'ha)
      if (act === 'animale') saveAnimale(a.dataset.id); else saveColore(a.dataset.val);
      segnaScelta(a.closest('.scelta-giocatore'), { animale: savedAnimale(), colore: savedColore() });
      if (conn && shown?.me) conn.hello(shown.me.name, { ricorda: !shown.table.anonimo });
      return;
    }
    case 'nome-pronto': return siediti(a.dataset.nome);   // un tocco e ti siedi con quel nome (backlog #15)
    case 'cambia-gioco': return apriCambiaGioco(ctxTavolo());
    case 'come-tv': return castHelp(r.code);
    case 'cast':
      // «Collega la TV» (22/12, Sergio): non tutte le TV hanno un browser, quindi il foglio offre le due strade, la
      // trasmissione (Chromecast, AirPlay) e la TV con il browser (desco.games/tv, QR o codice). Dal foglio, «Trasmetti».
      if (abbinaTv() && !a.closest('#foglio-collega')) return apriCollegaTv(r.code);
      chiudiPiano(document.getElementById('foglio-collega'));
      return castTo(r.code);
    case 'codice-tv': document.getElementById('aiuto-tv')?.close(); return apriCollegaTv(r.code);
    // app Desco per Android: l'app controlla la Release su GitHub e propone l'aggiornamento (apps/android, Aggiornamenti)
    case 'aggiornamenti': try { globalThis.DescoApp?.cercaAggiornamenti(); } catch { /* app vecchia */ } return;
    case 'ferma-tv': return stopCast();
    case 'specchio': return specchio(a.dataset.code);
    case 'pieno': return void document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    case 'schermo-intero': return void cambiaSchermoIntero();   // telefono e tablet (schermo-intero.js)
    case 'ho-capito': ricordo.set('desco.intro', '1'); return refresh();
    case 'rivedi-aiuti': rivediAiuti(); app.querySelector('[data-k="aiuti-ok"]')?.removeAttribute('hidden'); return;
    // con «calmo» il computer aspetta un tocco dopo una presa
    case 'continua': if (conn) conn.send({ t: 'continua' }); return;
    // il ritmo del tavolo (backlog 28): lo manda il capotavola
    case 'ritmo':
      if (conn && shown?.me?.capo) conn.send({ t: 'ritmo', ritmo: a.dataset.val });
      return;
    // la tovaglia del tavolo (tovaglie.js): la manda il capotavola, anche in partita
    case 'tovaglia': if (conn && shown?.me?.capo) conn.send({ t: 'tovaglia', tovaglia: a.dataset.val }); return;
    // «Dove si vede il tavolo»: la TV prova subito a collegarsi (il tocco è il gesto che il browser chiede)
    case 'dove':
      memo.set(`desco.modo.${r.code}`, a.dataset.val === 'tv' ? 'tv' : 'telefoni');
      if (a.dataset.val === 'tv' && !(shown?.table.tv > 0)){ if (abbinaTv()) apriCollegaTv(r.code); else castTo(r.code); }
      return render();
    // computer al posto di chi manca (G13): lo sceglie il capotavola nel salotto
    case 'sostituto': if (conn && shown?.me?.capo) conn.send({ t: 'sostituto', si: a.dataset.val === 'si' }); return;
    // il tempo per mossa (fase 10): lo manda il capotavola
    case 'tempo': if (conn && shown?.me?.capo) conn.send({ t: 'tempo', tempo: Number(a.dataset.val) }); return;
    case 'regole-classiche':
      // le scelte del tavolo che non sono regole (regola: false, regole.js) restano come sono
      if (conn && shown?.me?.capo) conn.send({ t: 'gioco', game: shown.table.game, options: scelteTavolo(GAMES[shown.table.game]?.rules, shown.table.options) });
      return;
    // un modo di giocare con un nome (rules.regolamenti): riempie le regole tutte insieme
    case 'regolamento':
      if (conn && shown?.me?.capo) conn.send({ t: 'gioco', game: shown.table.game, options: conRegolamento(GAMES[shown.table.game]?.rules, shown.table.options, a.dataset.val) });
      return;
    case 'menu-tavolo': return apriMenuTavolo(ctxTavolo());
    case 'regole': {
      const gid = shown?.table.game || r.id;
      if (gid) apriRegole(gid, shown?.table.game ? shown.table.options : null, null, { prova: provaNelFoglio() });
      return;
    }
    case 'esci': return chiediUscita();
    // in partita le azioni sono due (appunti di Sergio dell'11/12): cambiare schermata restando seduti, senza domande
    // (la guardia avvisa quando tocca a te), e lasciare davvero la partita
    case 'traguardo': return apriTraguardo(traguardoHTML(id, leggiCammino(ricordo)));   // «Il tuo cammino»: che cos'è, come si prende
    case 'inizio': return go('#/');
    case 'lingua': if (nuova) return; e.preventDefault(); inCambioLingua = true; return cambiaLingua();   // la stessa pagina (o lo stesso tavolo) nell'altra lingua, non l'Inizio dell'href
    case 'lingua-resta': restaLingua(); return refresh();
    case 'lascia-partita': return chiediLascia();
    case 'conferma-si': return confermato();
    case 'conferma': setConferma(a.dataset.val); return aggiornaMenuTavolo(ctxTavolo());
    case 'suoni': setSuoni(a.dataset.val === 'si'); suona('carta', suoni); return aggiornaMenuTavolo(ctxTavolo());
    // voce e ritmo (foglio-voce.js): le manda il capotavola e il suo telefono le ricorda
    case 'foglio-voce': return apriFoglioVoce(ctxTavolo());
    case 'voce-qui': setVoceQui(a.dataset.val === 'si'); if (a.dataset.val === 'si' && shown) provaVoceQui(shown); return aggiornaMenuTavolo(ctxTavolo());
    case 'voce-passo': if (conn && shown?.me?.capo) cambiaPasso(Number(a.dataset.val), shown, (m) => conn.send(m)); return;
    case 'voce-pausa': if (conn && shown?.me?.capo) conn.send({ t: 'pausa', si: a.dataset.val === 'si' }); return;
    case 'voce-tavolo': if (conn && shown?.me?.capo) cambiaAudio({ voce: a.dataset.val === 'si' }, shown, (m) => conn.send(m)); return;
    case 'voce-livello': if (conn && shown?.me?.capo) cambiaAudio({ livello: a.dataset.val }, shown, (m) => conn.send(m)); return;
    case 'voce-stile': if (conn && shown?.me?.capo) cambiaAudio({ stile: a.dataset.val }, shown, (m) => conn.send(m)); return;
    // «Ascolta»: parla la TV; senza una TV parla questo telefono
    case 'prova-voce': if (!conn || !shown?.me?.capo) return; return shown.table.tv > 0 ? conn.send({ t: 'prova-voce' }) : void provaVoceQui(shown);
    case 'silenzioso': setSilenzioso(a.dataset.val === 'si'); return aggiornaMenuTavolo(ctxTavolo());
    case 'condividi': return condividi(a.dataset.code || r.code);
    case 'invita': return apriInvita(a.dataset.code || r.code);
    case 'foglio-computer': return apriComputer(ctxTavolo(), id);   // il computer seduto: livello e «Togli»
    case 'controlla': return shown?.prova && apriControlla(shown, () => esitoControlli(shown));   // mazzo sigillato
    case 'prese': return apriPrese(preseOra());   // le prese in chiaro a fine smazzata (prese.js)
    case 'regole-tavolo': return shown?.table.game && apriRegole(shown.table.game, shown.table.options, shown, { prova: provaNelFoglio() });
    case 'foglio-tv': return apriFoglioTv(ctxTavolo());   // il tondo della TV: scollega o torna alla scelta del gioco
    case 'tv-salotto':
      // dal foglio «La TV»: il tavolo torna al salotto (la TV rimostra il QR); in partita è un'interruzione
      if (shown?.table.phase !== 'partita') return conn?.send({ t: 'salotto' });
      return chiediConferma({ titolo: 'Vuoi interrompere la partita?', testo: testoInterrompi(shown),
        si: 'Interrompi', no: 'Continua a giocare', onSi: () => conn?.send({ t: 'salotto' }) });
    case 'interrompi':
      // in una partita di lega (il gioco conta, la lega non è finita) la riga dice che resta scritto (leghe.js)
      return chiediConferma({ titolo: 'Vuoi interrompere la partita?', testo: testoInterrompi(shown),
        si: 'Interrompi', no: 'Continua a giocare', onSi: () => conn?.send({ t: 'salotto' }) });
  }
  if (!conn) return;
  if (act === 'gioco'){
    // dal foglio «Cambia gioco» (08 S27): tutti restano al tavolo con il gioco nuovo. Contro il computer i computer
    // diventano quelli del gioco nuovo (i posti del catalogo, allo stesso livello), nello stesso giro di messaggi
    chiudiPiano(document.getElementById('foglio-giochi'));
    const g = gameInfo(id);
    if (controTavolo(r.code) === 'computer' && shown && g?.computer){
      const bots = shown.table.members.filter((m) => m.bot), persone = shown.table.members.length - bots.length;
      const livello = bots[0]?.bot || livelloComputer(id);
      for (const b of bots) conn.send({ t: 'via-bot', id: b.id });
      conn.send({ t: 'gioco', game: id });
      for (let i = persone; i < g.computer.posti; i++) conn.send({ t: 'bot', level: livello });
      return;
    }
    return conn.send({ t: 'gioco', game: id });
  }
  if (act === 'scambia-coppie'){ scambio = scambio ? null : { primo: null }; return render(); }
  if (act === 'coppia') return toccaCoppia(id);
  if (act === 'riprendi'){ riprendo = { id }; return conn.send({ t: 'posto', id, key: guestKey(), name: savedName() }); }
  if (act === 'bot') return conn.send({ t: 'bot', level: a.dataset.val || 'normale' });
  // il livello del computer seduto (foglio-computer): al tavolo subito, e si ricorda per questo gioco
  if (act === 'bot-livello'){ if (shown?.table.game) ricordaLivello(shown.table.game, a.dataset.val); return conn.send({ t: 'livello', id, level: a.dataset.val }); }
  if (act === 'pronto') return conn.send({ t: 'pronto', on: a.dataset.val === 'si' });   // «Sono pronto» (salotto, scelta D3)
  if (act === 'via-bot') return conn.send({ t: 'via-bot', id });
  if (['via', 'ancora', 'salotto'].includes(act)) return conn.send({ t: act });
  // act(stato, nome, scelta) → mossa, oppure { action?, sel } per i giochi che scelgono più carte (es. «Cala»)
  const res = shown && UI[shown.table.game]?.act?.(shown, act, sel, app);
  if (!res) return;
  const wrapped = typeof res === 'object' && ('sel' in res || 'action' in res) && !res.type;
  const action = wrapped ? res.action : res;
  if (wrapped) sel = res.sel ?? null;
  if (action && !doppione(action)){ inviaMossa(action); tocco(); }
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
/** Il colore da segnare nel foglio «Chi sei al tavolo»: quello che il tavolo mi ha dato, se sono seduto (G14). */
const mioColore = () => shown?.table?.members?.find((m) => m.id === shown?.me?.id)?.colore || savedColore();
function siediti(name, o){
  if (!conn) return;
  screenKey = ''; helloKey = shown ? `${shown.table.phase}:${shown.table.played}` : helloKey;
  conn.hello(name, o);
  if (shown && !shown.me && shown.table.phase !== 'salotto') render();
}
/** Filtri del catalogo (scelta D2): un tocco mostra solo i giochi che vanno («In due», «In tanti», «Veloci») o solo il Natale;
 *  gli scaffali senza giochi spariscono e, se non resta niente, una riga lo dice. */
function filtraCatalogo(chip){
  const barra = chip.closest('.filtri'), pagina = chip.closest('.catalogo');
  if (!barra || !pagina) return;
  const f = chip.dataset.f;
  for (const c of barra.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c === chip));
  filtra(pagina, f);
  // il filtro resta nell'indirizzo: tornando da un gioco si ritrova, e il menu a sinistra del computer lo segue
  history.replaceState(history.state, '', `/${location.search}#/gioca${f === 'tutti' ? '' : `/${f}`}`);
  screenKey = `menu:gioca:${f === 'tutti' ? '' : f}${schermoLargo() ? ':largo' : ''}`;
  renderMenu(route());
}
/** Mostra nel catalogo solo i giochi del filtro f (anche da #/gioca/<f>, il menu a sinistra del computer). */
function filtra(pagina, f){
  pagina.dataset.filtro = f;
  const titolo = pagina.querySelector('.barra-titolo'); if (titolo) titolo.textContent = TITOLO_FILTRO[f] || TITOLO_FILTRO.tutti;
  let visibili = 0;
  for (const sc of pagina.querySelectorAll('.scaffale[data-scaffale]')){
    let n = 0;
    for (const g of sc.querySelectorAll('.gioco')){
      const si = passaFiltro(f, { cat: sc.dataset.scaffale, min: +g.dataset.min, max: +g.dataset.max, fine: +g.dataset.fine, solo: 'solo' in g.dataset });
      g.hidden = !si; if (si) n++;
    }
    sc.hidden = !n; visibili += n;
  }
  const v = pagina.querySelector('.filtro-vuoto');
  if (v) v.hidden = visibili > 0;
}
/** Le caselle del codice (09 §4): il campo vero è uno, sotto; le lettere si copiano nelle caselle, la prossima è accesa. */
document.addEventListener('input', (e) => {
  // anche il codice del tavolo sulla TV che aspetta (codice-tv) e il codice della TV, di 4 lettere (collega-tv, G26)
  const f = e.target.closest?.('[data-form="codice"], [data-form="codice-tv"], [data-form="collega-tv"]');
  if (!f || !['code', 'schermo'].includes(e.target.name)) return;
  const n = f.querySelectorAll('.casella').length || 5;
  const v = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, n);
  if (e.target.value !== v) e.target.value = v;
  f.querySelectorAll('.casella').forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('attiva', i === Math.min(v.length, n - 1)); });
  const err = f.querySelector('.errore'); if (err) err.hidden = true;
});
/** Una scelta delle regole: nel salotto la manda il capotavola. */
function sceltaRegola(k, v){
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
  if (f.dataset.form.startsWith('conto-') && moduloConto(f, err)) return;
  if (f.dataset.form === 'collega-tv'){
    // G26: il capotavola scrive il codice della TV (abbina.js); la risposta arriva dal tavolo (collegaInAttesa)
    const schermo = f.elements.schermo.value.trim().toUpperCase();
    if (!CODICE_TV_RE.test(schermo)) return err('Il codice della TV ha 4 lettere.');
    if (!conn || !shown?.me?.capo) return err('Solo chi ha aperto il tavolo può collegare la TV.');
    chiudiPiano(f.closest('dialog'));
    collega = { schermo, code: route().code, mandato: false };
    return collegaInAttesa(shown);
  }
  if (f.dataset.form === 'codice' || f.dataset.form === 'codice-tv'){
    const code = f.elements.code.value.trim().toUpperCase();
    if (CODE_RE.test(code)) return go(f.dataset.form === 'codice-tv' ? `#/tv/${code}` : `#/t/${code}`);
    // 4 lettere: il codice che mostra una TV («Collega questa TV», abbina.js) scritto dal telefono
    if (f.dataset.form === 'codice' && CODICE_TV_RE.test(code)) return go(`#/collega/${code}`);
    if (/O/.test(code)) return err('Nei codici non c’è la lettera O. Forse è una Q?');
    if (/I/.test(code)) return err('Nei codici non c’è la lettera I. Forse è una J o una L?');
    return err(f.dataset.form === 'codice' ? 'Il codice del tavolo ha 5 lettere, quello della TV 4.' : 'Il codice ha 5 lettere, per esempio ABCDE.');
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
});
// nel menu le frecce (anche del telecomando) spostano la scelta, come nel menu di un videogioco; nella mano dei modi
// destra e sinistra cambiano la carta scelta (radiogroup), su e giù escono dalla mano. Nei campi le frecce restano al
// campo (cursore, scelte a gruppo come «Quanto dura», caselle, nomi), tranne su e giù nel codice (le cinque caselle):
// da lì con il telecomando si arriva a «Entra» e a «Usa come tavolo» dell'Inizio (prima restavano chiuse nel codice)
const nelCampo = (e) => e.target.matches?.('select, textarea') || (e.target.matches?.('input') && (/Left|Right/.test(e.key) || !e.target.matches('.caselle input')));
addEventListener('keydown', (e) => {
  if (route().page !== 'menu' || !/^Arrow(Up|Down|Left|Right)$/.test(e.key) || nelCampo(e) || document.querySelector('dialog[open]')) return;
  const items = [...app.querySelectorAll('[data-nav], [data-salta], .modo-scelta, .mazzo-scelta, .pillola, .chip, button.btn, button.bt, .caselle input')].filter((el) => el.offsetParent);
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
// la pagina che si lascia: «Accedi» ci riporta lì dopo l'entrata (conto.js)
if (!vecchio) addEventListener('hashchange', (e) => {
  // dalla pagina di un gioco (/tombola) alle altre: la barra dice / e non /tombola#/gioca
  if (location.hash && rottaDaPercorso(location.pathname)) history.replaceState(history.state, '', `/${location.search}${location.hash}`);
  ricordaPagina(new URL(e.oldURL || location.href).hash); verso(); enter(route()); });
addEventListener('resize', () => { adattaBarra(); adattaSchermo(app, screenKey); adattaColonne(app); adattaFine(app); segnaScorre(app); });   // il telefono girato: il nome del gioco si rimisura
if (!vecchio) enter(route());
if (!vecchio) riprendiTavolo();   // ricaricata o riaperta entro il minuto: il posto resta
if (!vecchio) ritornoAccesso();   // G26: di ritorno da Google o Apple (conto.js)

// le altre due partite della testata si scaricano quando la pagina è pronta (locandine.css, .altre-foto)
const altreFoto = () => setTimeout(() => document.documentElement.classList.add('altre-foto'), 1500);
if (document.readyState === 'complete') altreFoto(); else window.addEventListener('load', altreFoto, { once: true });

// Senza rete dopo la prima visita (fase 6 della roadmap): il service worker (dist/sw.js, dal modello apps/hub/sw.modello.js)
// tiene la pagina e i suoi file. Non sul ricevitore Cast né dove il browser non lo sa fare (le TV vecchie).
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !/[?&]ricevitore=/.test(location.search)){
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* niente service worker: il sito funziona come prima */ }); });
}
