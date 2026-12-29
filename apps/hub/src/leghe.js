// Leghe tra amici · le pagine fuori dal tavolo, il foglio «Lega» del capotavola e i punti a fine partita.
//   #/leghe              le tue leghe (ricordate da questo dispositivo), «Crea una lega», «Hai un codice?», la Lega
//                        Desco (in arrivo con l'account) e come funziona
//   #/leghe/nuova        crea: nome, il tuo nome, quando si gioca (giorno e ora di inizio e di fine, come in un
//                        calendario, oppure «Sempre aperta»), giochi, formato (classifica a punti, scontri diretti,
//                        eliminazione, arena a tempo), punti
//   #/lega/<CODICE>      la lega: per chi non c'è ancora l'anteprima e «Entra»; per chi c'è la classifica, «Gioca per
//                        la lega», l'invito, le ultime partite, l'albo d'oro, gli strumenti di chi organizza
// Progetto: docs/gaming-hub/leghe/01-progetto.md §4 e §6. Niente account: la lega riconosce il dispositivo dalla sua
// chiave (desco.chiave), come il tavolo. I punti li scrive solo il server del tavolo.
// Solo HTML e richieste; main.js chiama schermoLeghe(), azioneLeghe() e moduloLeghe().
import { gameInfo } from '../../../games/catalog.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { puntoInfo } from './info.js';
import { meseLungo, scadenza as scadenzaDi, inizioLega, fusoLocale, campiDa, istanteDa, quartoInCorso, quantoDura } from './formati.js';
import { dato, datiHTML, sezioneHTML, codice, soloVoce, iscritti, scadenzaLega, inizioLegaDato, quandoDato, punti, stato, persona, segnoPersona, eventoHTML, CATEGORIA_STORICO_LEGA } from './dati.js';
import { ricordo } from './store.js';
import { guestKey, savedName, saveName } from './net.js';
import { qrSvg } from './salotto.js';
import { indirizzoSito } from './indirizzo.js';
import { tondoBarra, cartaGioco } from './menu.js';
import { esitoLegaTV, righeEsitoLega } from './tv.js';
import { chiediConferma } from './menu-tavolo.js';
import { paroleTavolo, daTavolo } from './parole-tavolo.js';
import { FORMATI } from '../../../packages/leghe/src/punti.js';
import { FORMULE, BYE, nomeTurno } from '../../../packages/leghe/src/formule.js';
import { GIOCHI_ABILITA, GIOCHI_SERATA, isCodiceLega, LEGA_LIMITI, CALENDARIO, sorteAmmessi, PERCHE } from '../../../packages/leghe/src/privata.js';

export const VISTE_LEGHE = new Set(['leghe', 'leghe-come', 'lega-nuova', 'lega']);
export const CODICE_LEGA_RE = /^[A-HJ-NP-Z2-9]{6}$/;

// ---------- richieste ----------
async function chiama(path, body = {}){
  let r;
  try { r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: guestKey(), ...body }) }); }
  catch { throw new Error('Non c’è connessione: non riusciamo ad aprire la lega.'); }
  let data = null; try { data = await r.json(); } catch { /* */ }
  if (!r.ok) await paroleTavolo();
  if (!r.ok) throw Object.assign(new Error(daTavolo(data?.msg) || (r.status === 404 ? 'Non abbiamo trovato questa lega. Controlla il codice.' : 'Non siamo riusciti ad aprire la lega. Riprova tra poco.')), { code: data?.error || String(r.status), status: r.status });
  return data;
}

// ---------- le leghe di questo dispositivo ----------
const INDICE = 'desco.leghe';
export const mieLeghe = () => ricordo.json(INDICE, []).filter((x) => x && isCodiceLega(x.code));
function ricorda(l){
  const io = l.classifica?.find((r) => r.io);
  // inizio, fine e durata: per scrivere nell'elenco quando comincia o fino a quando si gioca («inizia sab 12 dic,
  // 21:15», «fino a ven 18 dic»), come in testa alla lega. Nell'eliminazione la posizione non c'è (c'è il tabellone)
  const voce = { code: l.code, nome: l.nome, pos: formulaDi(l) === 'eliminazione' ? null : io?.pos ?? null, n: l.membri, stato: l.stato, giochi: l.giochi,
    inizio: l.inizio, fine: l.fine, durata: l.durata, formula: formulaDi(l) };
  ricordo.set(INDICE, JSON.stringify([voce, ...mieLeghe().filter((x) => x.code !== l.code)].slice(0, 20)));
}
const dimentica = (code) => ricordo.set(INDICE, JSON.stringify(mieLeghe().filter((x) => x.code !== code)));

// stato delle pagine: la lega caricata per codice, un caricamento alla volta. visita cresce a ogni cambio di pagina:
// tornando su una lega già vista se ne mostra subito la copia e la si chiede di nuovo al server (le partite giocate
// intanto, anche agli altri tavoli, cambiano la classifica).
const cache = new Map();      // codice → { lega, visita } | { errore, status }
const inCorso = new Set();
let visita = 0;
let ridisegna = () => {};
const salva = (code, lega) => cache.set(code, { lega, visita });
function carica(code, { forza = false } = {}){
  if (inCorso.has(code) || (!forza && cache.has(code))) return;
  inCorso.add(code);
  const v = visita;
  chiama(`/api/leghe/${code}`, { azione: 'vedi' })
    .then((d) => { cache.set(code, { lega: d.lega, visita: v }); if (d.lega.io) ricorda(d.lega); else if (d.lega.tolto) dimentica(code); })
    .catch((e) => {
      const prima = cache.get(code);
      // senza rete, la lega già vista resta (e non si richiede fino alla prossima visita); se non c'è più, l'errore
      if (prima?.lega && e.status !== 404) prima.visita = v;
      else cache.set(code, { errore: e.message, status: e.status });
      if (e.status === 404) dimentica(code);
    })
    .finally(() => { inCorso.delete(code); ridisegna(); });
}
if (typeof addEventListener === 'function') addEventListener('hashchange', () => { visita++; });
/** Dopo una partita di lega i dati della lega sono cambiati: la prossima visita li ricarica. */
export const legaCambiata = (code) => cache.delete(code);

// ---------- pezzi ----------
/** Il formato della gara (le leghe di prima e le voci ricordate prima dei formati sono a punti). */
const formulaDi = (l) => (l && Object.hasOwn(FORMULE, l.formula ?? '') ? l.formula : 'punti');
/** Le date scelte si mostrano all'ora di chi guarda (formati.js). */
const FUSO_QUI = () => fusoLocale();
/** Quando si gioca, in testa alla lega e nell'elenco: prima dell'inizio «inizia …», poi «fino a …», alla fine
 *  l'etichetta «Finita». */
function quandoLega(l, now = Date.now()){
  const i = inizioLegaDato(l, now, FUSO_QUI());
  if (i) return dato(i);
  const s = scadenzaLega(l, now, FUSO_QUI());
  return s ? dato(s) : l.stato === 'finita' ? stato('finita', { voce: 'Lega finita' }) : '';
}
const testa = (titolo, back, destra = '') => `<header class="barra">${tondoBarra(back, 'indietro', 'Indietro')}<h1 class="barra-titolo">${titolo}</h1>${destra || '<span class="barra-vuoto"></span>'}</header>`;
const nomeGioco = (id) => gameInfo(id)?.name || id;
const chipGiochi = (giochi) => `<ul class="lega-giochi">${giochi.map((id) => `<li>${cartaGioco(gameInfo(id))}<span>${esc(nomeGioco(id))}</span></li>`).join('')}</ul>`;
// Informazioni come entità (docs/gaming-hub/redesign/14-informazioni-come-entita.md): i dati della lega li disegnano
// dati.js e formati.js (iscritti, scadenza, codice, punti, stati, persone, righe dello storico); qui restano frasi solo
// regole, condizioni, motivi, errori e conferme.
const quanti = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
/** «Anna», «Anna e Bruno», «Anna, Bruno e Carla» (i nomi già protetti). */
const nomiInFila = (vs) => { const n = vs.map((v) => esc(v.nome)); return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}` : n.join(''); };
/** Il colore della pedina di una persona nella lega: l'ordine di arrivo (m1, m2…), come al tavolo. */
const coloreDi = (id) => Number(String(id || '').replace(/\D/g, '')) || 1;
/**
 * I dati in testa alla lega, sempre gli stessi e nello stesso ordine: (il codice, per chi non c'è ancora), gli iscritti,
 * fino a quando si gioca («fino a ven 18 dic», «ultimo giorno»; formati.js, da fine - 1) oppure l'etichetta «Finita».
 */
function testaDati(l, { conCodice = false } = {}){
  return `<p class="dati-riga lega-sotto">${conCodice ? dato(codice(l.code, { di: 'della lega' })) : ''}${dato(iscritti(l.membri))}${quandoLega(l) || stato('finita', { voce: 'Lega finita' })}</p>`;
}
/** La chiusura esatta, scritta una volta sola nella pagina della lega: decide se conta una partita finita a tarda sera.
 *  «Contano le partite finite fino alle 23:59 di venerdì 18 dicembre.» (mai «mezzanotte»). Prima dell'inizio anche da
 *  quando: «Contano le partite finite dalle 21:15 di sabato 12 dicembre fino alle 00:15 di domenica 13 dicembre.»
 *  '' se la lega è finita. */
function chiusuraHTML(l, now = Date.now()){
  const s = scadenzaDi(l, now, FUSO_QUI()), i = inizioLega(l, now, FUSO_QUI());
  if (!s) return '';
  const da = i ? `dalle ${i.esatta.replace(/^alle /, '')} ` : '';
  return `<p class="nota lega-chiusura">${s.mese ? `Classifica di ${s.mese}: contano` : 'Contano'} le partite finite ${da}${s.esatta}.</p>`;
}
/** Il formato della gara, con la sua regola in una riga: «Scontri diretti: un calendario…». */
const formulaHTML = (l) => `<p class="nota lega-formula"><b>${FORMULE[formulaDi(l)].nome}</b>: ${esc(FORMULE[formulaDi(l)].spiega.replace(/^./, (c) => c.toLowerCase()))}</p>`;
/** «Iscrizioni chiuse» (l'etichetta di stato) e la conseguenza, che resta una frase. */
const chiuseHTML = (cls = '') => `<p class="lega-chiusa${cls ? ` ${cls}` : ''}">${stato('iscrizioni-chiuse')}<span>Per ora non si può entrare con il codice.</span></p>`;
/** I punti di lega di una persona in una partita, una forma sola (valutazione 9): «+3 punti», «0 punti»; oltre il limite
 *  del giorno lo «0» dice perché, accanto: «0 punti · oltre il limite del giorno». */
const puntiLega = (r) => `<b>${r.punti > 0 ? '+' : ''}${r.punti}</b> ${r.punti === 1 ? 'punto' : 'punti'}${r.oltre ? '<small> · oltre il limite giornaliero</small>' : ''}`;
/** Il nome di chi ha giocato, con «tu» scritto per chi guarda (mai solo il colore o la sottolineatura). */
const nomeTu = (r) => `${esc(r.nome)}${r.io ? ' <span class="persona-tu">tu</span>' : ''}`;

/** Sei caselle per il codice della lega (lettere senza I e O, cifre da 2 a 9). */
const moduloCodice = (etichetta) => `<form class="codice codice-lega" data-form="lega-codice" novalidate>
  <label class="codice-etichetta" for="lega-campo">${etichetta}</label>
  <div class="codice-riga"><div class="caselle"><input id="lega-campo" name="code" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="6" aria-label="Codice della lega, sei caratteri" required>${[0, 1, 2, 3, 4, 5].map((i) => `<span class="casella${i ? '' : ' attiva'}" aria-hidden="true"></span>`).join('')}</div>
    <button class="bt rosso entra-codice" type="submit" aria-label="Apri la lega">${ICON.entra}</button></div>
  <p class="errore" role="alert" hidden></p></form>`;

// ---------- #/leghe ----------
/** La lega aperta a tutti (backlog 31, P22): solo ciò che il codice garantisce. Le sue regole (gironi, promozioni,
 *  stagioni in packages/leghe/src/pubblica.js) non sono collegate a nessun server e chiedono l'account (G10) e
 *  l'abbinamento, che non ci sono: niente numeri promessi e niente data. Prima di aprirla va scritto il piano contro gli
 *  account doppi e gli accordi tra avversari (01-voce-degli-utenti.md, raccomandazioni). */
export const LEGA_PUBBLICA = 'Non c’è ancora una data. Prima servono gli account, che restano facoltativi, e le regole contro chi gioca con più nomi o si accorda con l’avversario.';
// ---------- le schermate che spiegano le leghe (appunti di Sergio dell'11/12/2026, punto 6) ----------
// Quattro schermate, una domanda l'una: che cos'è una lega, come funziona, che cosa ci si fa, perché entrarci. Ognuna
// ha un disegno (l'icona grande), un titolo, una frase e tre o quattro schede con una voce e una nota (ordine delle
// schermate, redesign/15: una sola azione principale in fondo). Si vedono al primo tocco su «Leghe» di chi non ha
// ancora una lega (desco.leghe.spiegate lo ricorda) e si riaprono dal «?» in alto. I fatti vengono dai limiti e dai
// formati veri (packages/leghe): niente promesse.
const SPIEGATE = 'desco.leghe.spiegate';
export const SPIEGA_LEGHE = Object.freeze([
  { ico: 'coppa', titolo: 'Che cos’è', frase: 'Una classifica solo vostra.', schede: [
    ['persone', 'Tra amici', `Si entra con un codice, senza account. Fino a ${LEGA_LIMITI.membri} persone.`],
    ['carte', 'I vostri giochi', 'Li sceglie chi crea la lega.'],
    ['calendario', 'Da una serata a tre mesi', 'L’inizio e la fine li decidete voi.'],
  ] },
  { ico: 'gioca', titolo: 'Come funziona', frase: '', numeri: true, schede: [
    ['piu', 'Crea la lega', 'Scegli giochi, formato, inizio e fine.'],
    ['condividi', 'Invia il codice', 'Gli amici entrano con un nome.'],
    ['partita', 'Giocate per la lega', 'Chi apre il tavolo usa il suo account. A fine partita arrivano i punti.'],
  ] },
  { ico: 'traguardo', titolo: 'I formati', frase: '', schede: [
    ['podio', FORMULE.punti.nome, 'Vince chi fa più punti.'],
    ['scontro', FORMULE.scontri.nome, 'Ognuno gioca una volta contro tutti gli altri.'],
    ['tabellone', FORMULE.eliminazione.nome, 'Chi perde esce e si va avanti fino alla finale.'],
    ['lampo', FORMULE.arena.nome, 'Una partita dopo l’altra.'],
  ] },
  { ico: 'medaglia', titolo: 'Perché entrare', frase: '', schede: [
    ['partita', 'Ogni partita conta', 'Ogni partita dà punti di lega.'],
    ['coppa', 'L’albo d’oro', 'Il nome di chi vince entra nell’albo d’oro.'],
    ['spunta', 'Solo per gioco', 'Conta solo la classifica.'],
  ] },
]);
/** Una schermata che spiega (n da 1 a 4): i pallini dicono a che punto sei; «Avanti» è l'azione principale, «Salta»
 *  una parola in alto. L'ultima porta a creare una lega o a scrivere un codice. */
export function spiegaLegheHTML(n = 1){
  const tot = SPIEGA_LEGHE.length, k = Math.min(tot, Math.max(1, n)), x = SPIEGA_LEGHE[k - 1], ultima = k === tot;
  const scheda = ([ico, voce, nota], i) => `<li class="spiega-scheda"><span class="spiega-ico" aria-hidden="true">${x.numeri ? `<b>${i + 1}</b>` : ICON[ico] || ''}</span><span class="spiega-testo"><b>${esc(voce)}</b><span>${esc(nota)}</span></span></li>`;
  const pallini = `<p class="spiega-pallini" role="img" aria-label="Schermata ${k} di ${tot}">${SPIEGA_LEGHE.map((_, i) => `<i${i === k - 1 ? ' class="qui"' : ''}></i>`).join('')}</p>`;
  const salta = ultima ? '' : '<button class="btn testo spiega-salta" type="button" data-act="lega-spiegata" data-dove="#/leghe">Salta</button>';
  const azioni = ultima
    ? `<button class="bt" type="button" data-act="lega-spiegata" data-dove="#/leghe/nuova">${ICON.piu}<span>Crea una lega</span></button><button class="bt vetro" type="button" data-act="lega-spiegata" data-dove="#/leghe">${ICON.entra}<span>Ho un codice</span></button>`
    : `<a class="bt" href="#/leghe/come/${k + 1}" data-nav>${ICON.avanti}<span>Avanti</span></a>`;
  return `<div class="pagina leghe leghe-spiega">${testa('Leghe', k > 1 ? `#/leghe/come/${k - 1}` : '#/', salta)}
  <main class="contenuto stretto">
    <div class="spiega-disegno" aria-hidden="true">${ICON[x.ico] || ICON.coppa}</div>
    <h2 class="spiega-titolo">${esc(x.titolo)}</h2>
    ${x.frase ? `<p class="spiega-frase">${esc(x.frase)}</p>` : ''}
    <ul class="spiega-schede">${x.schede.map(scheda).join('')}</ul>
    ${pallini}
    <div class="azione-schermo">${azioni}</div>
  </main></div>`;
}
/** Le schermate sono già state viste (o saltate) su questo telefono? */
const spiegate = () => !!ricordo.get(SPIEGATE);

function legheHTML(){
  const mie = mieLeghe();
  // ogni voce: il nome, poi gli stessi dati nello stesso ordine (posizione, iscritti, fino a quando o «Finita»), il codice
  const voce = (x) => {
    const fine = quandoLega(x);
    const pos = x.pos ? dato({ valore: `${x.pos}° in classifica`, voce: `posizione ${x.pos} in classifica` }) : '';
    return `<li><a class="lega-voce" href="#/lega/${x.code}" data-nav>
    <span class="lega-voce-coppa" aria-hidden="true">${ICON.coppa}</span>
    <span class="lega-voce-testo"><b>${esc(x.nome)}</b><span class="dati-riga">${pos}${dato(iscritti(x.n || 1))}${fine}</span></span>
    ${dato({ ...codice(x.code, { di: 'della lega' }), classe: 'dato-codice lega-voce-codice' })}</a></li>`;
  };
  // ordine delle schermate (redesign/15): una scheda per domanda (le tue leghe, entrare con un codice, la Lega Desco,
  // le regole), poche parole in vista, una sola azione principale in fondo. Il «?» in alto riapre le schermate che spiegano.
  const aiuto = `<a class="tondo tondo-barra" href="#/leghe/come/1" data-nav aria-label="Come funzionano le leghe"><span class="tondo-ico">${ICON.aiuto}</span></a>`;
  return `<div class="pagina leghe">${testa('Leghe', '#/', aiuto)}
  <main class="contenuto stretto">
    ${mie.length ? sezioneHTML('leghe-mie', 'Le tue leghe', `<ul class="leghe-elenco">${mie.map(voce).join('')}</ul>`, { nota: String(mie.length) })
      : `<a class="leghe-invito" href="#/leghe/come/1" data-nav><span class="leghe-invito-ico" aria-hidden="true">${ICON.coppa}</span><span class="leghe-invito-testo"><b>Una classifica solo vostra</b><span>Guarda come funziona</span></span>${ICON.avanti}</a>`}
    ${sezioneHTML('leghe-entra', 'Hai un codice?', moduloCodice('Codice della lega'))}
    ${sezioneHTML('leghe-desco', `Lega Desco${puntoInfo(LEGA_PUBBLICA, { di: 'Lega Desco' })}`, '', { nota: stato('in-arrivo'), classe: 'lega-pubblica' })}
    ${sezioneHTML('leghe-regole', 'Le regole', `<details class="leghe-come dettagli"><summary>Leggi le 4 regole</summary>
      <ul class="regole-lega">
        <li>Una partita conta per la lega solo se giocano almeno due persone della lega, una contro l’altra. Gli ospiti e il computer possono sedersi al tavolo, ma non prendono punti.</li>
        <li>Ogni giocatore prende punti in ${LEGA_LIMITI.alGiorno} partite al giorno al massimo. Le altre valgono 0 punti.</li>
        <li>Chi organizza può annullare una partita o togliere un giocatore. Ogni intervento resta scritto nella lega.</li>
        <li>Si gioca per il piacere di giocare: contano solo la classifica e l’albo d’oro.</li>
      </ul></details>`)}
    <div class="azione-schermo"><a class="bt" href="#/leghe/nuova" data-nav>${ICON.piu}<span>Crea una lega</span></a></div>
  </main></div>`;
}

// ---------- #/leghe/nuova ----------
/** Quanto dura la lega proposta nel modulo: 3 ore, una serata (si cambia toccando giorno e ora di fine). */
export const DURATA_PROPOSTA = 3 * 3600e3;
/**
 * Che cosa permette il modulo con queste date: le stesse regole di privata.js (sorteAmmessi per i giochi di Natale;
 * scontri, eliminazione e arena vogliono una fine; l'arena al massimo CALENDARIO.serataMax). Il server le controlla di
 * nuovo: qui servono solo a spegnere le scelte che non passerebbero. → { sorte, formule: { punti, scontri, … } }
 */
export function permessiModulo({ sempre, inizio, fine }){
  const lunga = fine - inizio;
  return { sorte: !sempre && sorteAmmessi({ durata: 'calendario', inizio, fine }),
    formule: { punti: true, scontri: !sempre, eliminazione: !sempre, arena: !sempre && lunga > 0 && lunga <= CALENDARIO.serataMax } };
}
/** La riga sotto le date: quanto dura, oppure che cosa non va. */
export function notaDurata({ sempre, inizio, fine }){
  if (sempre) return 'Ogni mese si fa una classifica, che poi entra nell’albo d’oro.';
  if (!Number.isFinite(inizio) || !Number.isFinite(fine)) return 'Scegli giorno e ora di inizio e di fine.';
  if (fine <= inizio) return 'La fine viene prima dell’inizio: controlla i giorni e le ore.';
  return `Dura ${quantoDura(fine - inizio)}.`;
}
/**
 * Una riga di date del modulo: il nome («Inizio», «Fine») e due campi del browser, giorno e ora, che si usano con il
 * dito, con la tastiera e con il telecomando. I valori sono nell'ora di chi compila (fusoLocale). Il nome dei campi per
 * il lettore di schermo comincia con la parola che si vede: «Giorno di inizio», «Ora di fine».
 */
function rigaData(nome, prefisso, ts, { min = '', spenta = false } = {}){
  const c = campiDa(ts, FUSO_QUI()), di = ` di ${nome.toLowerCase()}`;
  return `<div class="riga-data" data-k="${prefisso}"><span class="riga-data-nome" aria-hidden="true">${nome}</span>
    <label class="campo campo-giorno"><span>Giorno${soloVoce(di)}</span><input type="date" name="${prefisso}Giorno" value="${c.giorno}"${min ? ` min="${min}"` : ''} required${spenta ? ' disabled' : ''}></label>
    <label class="campo campo-ora"><span>Ora${soloVoce(di)}</span><input type="time" name="${prefisso}Ora" value="${c.ora}" required${spenta ? ' disabled' : ''}></label></div>`;
}
/** Le due righe di date (inizio e fine) con la nota; now: adesso (le prove lo fissano). */
function dateHTML({ inizio, fine, now = Date.now(), sempre = null }){
  const min = campiDa(now, FUSO_QUI()).giorno;
  return `${rigaData('Inizio', 'inizio', inizio, { min })}${rigaData('Fine', 'fine', fine, { min })}
    ${sempre ?? ''}<p class="nota nota-durata" data-k="nota-durata" aria-live="polite">${notaDurata({ inizio, fine })}</p>`;
}
/** Come si riconosce un formato senza leggerne la frase (redesign/17 §4): un disegno e i suoi numeri in etichette.
 *  La frase intera (FORMULE, FORMATI: spiega) resta dietro la «i» della tessera. */
export const SEGNI_FORMULA = Object.freeze({
  punti: { ico: 'podio', segni: ['Somma i punti'] },
  scontri: { ico: 'scontro', segni: ['Vittoria +3', 'Pareggio +1'] },
  eliminazione: { ico: 'tabellone', segni: ['Chi perde esce'] },
  arena: { ico: 'lampo', segni: ['Vittoria +2', 'Pareggio +1'] },
});
export const SEGNI_FORMATO = Object.freeze({
  vittorie: { ico: 'coppa', segni: ['Vittoria +3', 'Pareggio +1', 'Gli altri 0'] },
  posizione: { ico: 'podio', segni: ['Ultimo +1', 'Ogni posto +1'] },
});
/** Una scelta come tessera: disegno, nome, etichette con i numeri, la «i» con la frase intera. */
function tessera(name, value, { nome, spiega, ico, segni = [] }, { checked = false, extra = '' } = {}){
  return `<label class="tessera"><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''} ${extra}><span class="tessera-faccia"><span class="tessera-ico" aria-hidden="true">${ICON[ico] || ''}</span><b>${esc(nome)}</b><span class="tessera-segni">${segni.map((x) => `<span class="segno">${esc(x)}</span>`).join('')}</span></span>${puntoInfo(spiega, { di: nome })}</label>`;
}
export function nuovaHTML(now = Date.now()){
  const scelta = (name, value, testo, { checked = false, type = 'radio', extra = '', cls = '' } = {}) => `<label class="scelta-lega"><input type="${type}" name="${name}" value="${value}" ${checked ? 'checked' : ''} ${extra}><span${cls ? ` class="${cls}"` : ''}>${testo}</span></label>`;
  // il gioco si riconosce dalla sua carta (la stessa delle leghe e del tavolo), con il nome scritto accanto
  const gioco = (id) => `${cartaGioco(gameInfo(id))}<span>${esc(nomeGioco(id))}</span>`;
  // la proposta: dal quarto d'ora in corso (si gioca subito) per 3 ore; si cambia toccando giorno e ora
  const inizio = quartoInCorso(now), fine = inizio + DURATA_PROPOSTA;
  const ok = permessiModulo({ sempre: false, inizio, fine });
  const sempre = `<div class="scelte-lega">${scelta('sempre', '1', 'Senza scadenza', { type: 'checkbox' })}</div>`;
  return `<div class="pagina lega-nuova">${testa('Crea una lega', '#/leghe')}
  <main class="contenuto stretto">
    <form class="modulo-lega" data-form="lega-nuova" novalidate>
      <label class="campo"><span>Nome della lega</span><input name="nomeLega" maxlength="${LEGA_LIMITI.nomeLegaMax}" placeholder="La briscola del giovedì" autocomplete="off" required></label>
      <label class="campo"><span>Il tuo nome</span><input name="nome" maxlength="${LEGA_LIMITI.nomeMax}" value="${esc(savedName() || '')}" placeholder="Il tuo nome" autocomplete="nickname" required></label>
      <fieldset class="gruppo-lega quando-lega"><legend>Quando si gioca</legend>
        ${dateHTML({ inizio, fine, now, sempre })}</fieldset>
      <fieldset class="gruppo-lega"><legend><span>Giochi che contano</span>${puntoInfo(`I giochi di Natale contano solo nelle leghe che durano al massimo ${CALENDARIO.serataMax / 3600e3} ore.`, { di: 'Giochi che contano' })}</legend>
        <div class="scelte-lega">${GIOCHI_ABILITA.map((id) => scelta('giochi', id, gioco(id), { type: 'checkbox', checked: id === 'briscola', cls: 'con-carta' })).join('')}</div>
        <div class="scelte-lega giochi-serata">${GIOCHI_SERATA.map((id) => scelta('giochi', id, gioco(id), { type: 'checkbox', extra: ok.sorte ? '' : 'disabled', cls: 'con-carta' })).join('')}</div></fieldset>
      <fieldset class="gruppo-lega"><legend><span>Formato</span>${puntoInfo(`Per scontri diretti, eliminazione e arena devi scegliere una fine. L’arena dura al massimo ${CALENDARIO.serataMax / 3600e3} ore.`, { di: 'Formato' })}</legend>
        <div class="tessere">${Object.entries(FORMULE).map(([k, f]) => tessera('formula', k, { ...f, ...SEGNI_FORMULA[k] }, { checked: k === 'punti', extra: ok.formule[k] ? '' : 'disabled' })).join('')}</div></fieldset>
      <fieldset class="gruppo-lega" data-k="gruppo-punti"><legend>Punti</legend>
        <div class="tessere">${Object.entries(FORMATI).map(([k, f]) => tessera('formato', k, { ...f, ...SEGNI_FORMATO[k] }, { checked: k === 'vittorie' })).join('')}</div></fieldset>
      <button class="bt" type="submit">${ICON.coppa}<span>Crea la lega</span></button>
      <p class="errore" role="alert" hidden></p>
    </form>
  </main></div>`;
}

/** Le date del modulo come istanti, nell'ora di chi compila. */
function dateDi(f){
  const v = (n) => f.elements[n]?.value;
  return { sempre: !!f.elements.sempre?.checked, inizio: istanteDa(v('inizioGiorno'), v('inizioOra'), FUSO_QUI()), fine: istanteDa(v('fineGiorno'), v('fineOra'), FUSO_QUI()) };
}
/** Dopo ogni cambio nel modulo: la nota della durata, i campi della fine (spenti con «Sempre aperta»), i giochi di
 *  Natale, i formati che le date permettono e i punti (solo nella classifica a punti). */
export function aggiornaModulo(f){
  const d = dateDi(f);
  for (const x of f.querySelectorAll('[name="fineGiorno"], [name="fineOra"]')) x.disabled = d.sempre;
  const fineRiga = f.querySelector('.riga-data[data-k="fine"]'); if (fineRiga) fineRiga.hidden = d.sempre;
  const nota = f.querySelector('[data-k="nota-durata"]'); if (nota) nota.textContent = notaDurata(d);
  const ok = permessiModulo(d);
  for (const x of f.querySelectorAll('.giochi-serata input')){ x.disabled = !ok.sorte; if (!ok.sorte) x.checked = false; }
  for (const x of f.querySelectorAll('input[name="formula"]')) x.disabled = !ok.formule[x.value];
  if (f.querySelector('input[name="formula"]:checked:disabled') || !f.querySelector('input[name="formula"]:checked')){
    const punti = f.querySelector('input[name="formula"][value="punti"]'); if (punti) punti.checked = true;
  }
  const punti = f.querySelector('[data-k="gruppo-punti"]');
  if (punti) punti.hidden = (f.querySelector('input[name="formula"]:checked')?.value || 'punti') !== 'punti';
}

// ---------- #/lega/<CODICE> ----------
function caricaHTML(code, testo = 'Stiamo aprendo la lega…'){
  return `<div class="pagina lega">${testa('Lega', '#/leghe', dato(codice(code, { di: 'della lega' })))}<main class="contenuto stretto"><p class="lega-attesa" role="status">${testo}</p></main></div>`;
}
function erroreHTML(code, e){
  const via = e.status === 404;
  return `<div class="pagina lega">${testa(via ? 'Lega non trovata' : 'Lega', '#/leghe')}<main class="contenuto stretto">
    <p class="intro">${esc(e.errore)}</p>
    ${via ? `<a class="bt" href="#/leghe" data-nav>${ICON.entra}<span>Riscrivi il codice</span></a>` : `<button class="bt" type="button" data-act="lega-ricarica" data-code="${code}">${ICON.entra}<span>Riprova</span></button>`}
  </main></div>`;
}
/** Chi non è ancora nella lega: che lega è (senza i nomi di chi c'è) e «Entra». */
function anteprimaHTML(l){
  // finita: lo dice l'etichetta in testa e il modulo non c'è; chiusa: l'etichetta e la conseguenza; tolto: la frase
  const chiusa = l.tolto ? '<p class="lega-avviso">Non fai più parte di questa lega. Chiedi a chi la organizza di farti rientrare.</p>'
    : !l.aperta && l.stato === 'in-corso' ? chiuseHTML() : '';
  const entra = !chiusa && l.stato === 'in-corso';
  return `<div class="pagina lega">${testa(esc(l.nome), '#/leghe')}
  <main class="contenuto stretto">
    <section class="lega-testa">${testaDati(l, { conCodice: true })}${chipGiochi(l.giochi)}
      ${formulaHTML(l)}${formulaDi(l) === 'punti' ? `<p class="nota">${esc(FORMATI[l.formato]?.spiega || '')}</p>` : ''}${chiusuraHTML(l)}</section>
    ${chiusa}${!entra ? '' : `<form class="modulo-lega" data-form="lega-entra" data-code="${l.code}" novalidate>
      <label class="campo"><span>Il tuo nome nella lega</span><input name="nome" maxlength="${LEGA_LIMITI.nomeMax}" value="${esc(savedName() || '')}" placeholder="Il tuo nome" autocomplete="nickname" required></label>
      <button class="bt" type="submit">${ICON.entra}<span>Entra nella lega</span></button>
      <p class="nota">Il nome si vede al tavolo e in classifica. I punti arrivano alla fine di ogni partita.</p>
      <p class="errore" role="alert" hidden></p></form>`}
  </main></div>`;
}
function classificaHTML(l){
  if (!l.classifica.length) return '';
  // la persona (pedina, nome, «tu»), vinte e partite con la loro parola (senza partite: «nessuna partita»), i punti
  const riga = (r) => `<li class="${r.io ? 'io' : ''}${r.pos === 1 && r.partite ? ' primo' : ''}" data-k="c${r.id}">
    <span class="cl-pos">${r.pos}</span>
    ${persona({ nome: r.nome, colore: coloreDi(r.id), io: r.io }, { classe: 'cl-nome' })}
    ${datiHTML(r.partite ? [{ valore: quanti(r.vinte, 'vinta', 'vinte') }, { valore: quanti(r.partite, 'partita', 'partite') }] : [{ valore: 'nessuna partita' }], { classe: 'cl-dati con-punti' })}
    <span class="cl-punti"><b>${r.punti}</b><small>${r.punti === 1 ? 'punto' : 'punti'}</small></span></li>`;
  return `<section class="lega-sezione" aria-labelledby="cl-t"><h2 id="cl-t">Classifica${puntoInfo(regolaClassifica(l), { di: 'Classifica' })}</h2>
    <ol class="classifica-lega">${l.classifica.map(riga).join('')}</ol></section>`;
}
/** Sotto la classifica: come si prendono i punti e chi va avanti a pari punti (criteri fissi, uguali per tutti). */
export function regolaClassifica(l){
  const f = formulaDi(l);
  if (f === 'scontri') return 'Chi vince prende 3 punti, chi perde 0. Se finisce pari, 1 punto a testa. A pari punti in classifica contano prima i punti negli scontri diretti, poi le vittorie.';
  if (f === 'arena') return 'Chi vince prende 2 punti, chi perde 0. Se finisce pari, 1 punto a testa. A pari punti in classifica contano prima le vittorie, poi chi ha giocato meno partite.';
  return `${esc(FORMATI[l.formato]?.spiega || '')} A pari punti contano le vittorie, poi chi ha giocato meno.`;
}

// ---------- calendario, tabellone, sfide (formati della gara, packages/leghe/src/formule.js) ----------
/** Una persona del calendario o del tabellone, con il segno che dice com'è andata («Vince», «Passa»…). Chi non è più
 *  nella lega ha il segno «Fuori». */
function chiGara(x, segno = ''){
  if (!x || x === BYE) return '';
  const segni = [x.via ? segnoPersona('spento', 'fuori') : '', segno].join('');
  return `<span class="inc-lato${segno ? ' vince' : ''}">${persona({ nome: x.nome, colore: coloreDi(x.id), io: x.io })}${segni}</span>`;
}
/** Il calendario degli scontri diretti: le giornate, ognuna con i suoi incontri; la giornata in corso è aperta. */
function calendarioHTML(l){
  const g = l.gara;
  const incontro = (x) => {
    if (!x.b) return `<li class="incontro riposa">${chiGara(x.a, segnoPersona('spento', 'riposa'))}</li>`;
    const vince = (k) => (x.esito === k ? segnoPersona('vince', 'vince') : '');
    const mezzo = x.esito == null ? stato('da-giocare') : x.esito === 'pari' ? stato('pari') : '';
    return `<li class="incontro${x.esito == null ? ' da-giocare' : ''}${x.a.io || x.b.io ? ' io' : ''}">${chiGara(x.a, vince('a'))}${mezzo}${chiGara(x.b, vince('b'))}</li>`;
  };
  const giornata = (giro, i) => `<details class="giornata dettagli"${i === g.corrente ? ' open' : ''}><summary>Giornata ${i + 1}${i === g.corrente ? ` ${stato('in-corso')}` : ''}</summary>
    <ul class="incontri">${giro.map(incontro).join('')}</ul></details>`;
  return `<section class="lega-sezione lega-calendario" aria-labelledby="cal-t"><h2 id="cal-t">Calendario${puntoInfo('Conta la partita a due tra chi si incontra nel calendario, anche se la giocano in un’altra giornata.', { di: 'Calendario' })}</h2>
    ${g.giornate.map(giornata).join('')}</section>`;
}
/** Il tabellone dell'eliminazione: i turni dal primo alla finale. Chi passa ha il segno «Passa» («Vince» nella
 *  finale); chi incontra il posto vuoto passa senza giocare; chi non è ancora noto è «Da decidere». */
function tabelloneHTML(l){
  const g = l.gara, ultimo = g.turni.length - 1;
  const incontro = (x, t) => {
    const parola = t === ultimo ? 'vince' : 'passa';
    const lato = (k) => {
      const p = x[k];
      if (p == null) return '<span class="inc-lato da-decidere">Da decidere</span>';
      if (p === BYE) return '';
      return chiGara(p, x.vince && x.vince === p.id ? segnoPersona('vince', x.b === BYE || x.a === BYE ? 'passa senza giocare' : parola) : '');
    };
    const mezzo = x.vince == null && x.a && x.b && x.a !== BYE && x.b !== BYE ? `${stato('da-giocare')}${x.pari ? `<small class="inc-pari">${x.pari === 1 ? 'finita pari una volta' : `finita pari ${x.pari} volte`}: si rigioca</small>` : ''}` : '';
    return `<li class="incontro${x.vince == null ? ' da-giocare' : ''}${x.a?.io || x.b?.io ? ' io' : ''}">${lato('a')}${mezzo}${lato('b')}</li>`;
  };
  const turno = (partite, t) => `<details class="giornata dettagli"${t === g.corrente || (g.corrente == null && t === ultimo) ? ' open' : ''}><summary>${nomeTurno(partite.length)}${t === g.corrente ? ` ${stato('in-corso')}` : ''}</summary>
    <ul class="incontri">${partite.map((x) => incontro(x, t)).join('')}</ul></details>`;
  return `<section class="lega-sezione lega-tabellone" aria-labelledby="tab-t"><h2 id="tab-t">Tabellone${puntoInfo('Conta la partita a due tra chi si incontra nel tabellone. Se finisce pari, si rigioca.', { di: 'Tabellone' })}</h2>
    ${g.turni.map(turno).join('')}</section>`;
}
/** Le prossime sfide dell'arena (durante la lega): chi è vicino in classifica, a due a due. */
function sfideHTML(l){
  const s = l.gara?.sfide;
  if (!s || !s.coppie.length) return '';
  return `<section class="lega-sezione lega-sfide" aria-labelledby="sf-t"><h2 id="sf-t">Prossime sfide${puntoInfo('Appena finisci una partita ne inizi un’altra, contro chi ti è più vicino in classifica.', { di: 'Prossime sfide' })}</h2>
    <ul class="incontri">${s.coppie.map(([a, b]) => `<li class="incontro${a.io || b.io ? ' io' : ''}">${chiGara(a)}${chiGara(b)}</li>`).join('')}</ul>
    ${s.aspetta ? `<p class="incontro riposa">${chiGara(s.aspetta, segnoPersona('spento', 'aspetta'))}</p>` : ''}</section>`;
}
/** Prima del calendario o del tabellone: chi organizza lo prepara (le iscrizioni si chiudono), gli altri aspettano. */
function preparaHTML(l){
  const f = formulaDi(l), cosa = f === 'scontri' ? 'il calendario' : 'il tabellone';
  if (l.stato !== 'in-corso') return '';
  if (!l.io.admin) return `<p class="nota lega-prepara">${cosa[0].toUpperCase()}${cosa.slice(1)} lo prepara chi organizza, quando ci siete tutti.</p>`;
  const max = f === 'scontri' ? 12 : 32;
  return `<section class="lega-sezione lega-prepara" aria-labelledby="prep-t"><h2 id="prep-t">${f === 'scontri' ? 'Calendario' : 'Tabellone'}</h2>
    <button class="bt" type="button" data-act="lega-prepara">${ICON.gioca}<span>Prepara ${cosa}</span></button>
    <p class="nota">Preparalo quando ci siete tutti, da 2 a ${max} persone. Poi le iscrizioni si chiudono e non entra più nessuno.</p></section>`;
}
/** La gara secondo il formato: classifica (punti, arena, scontri), calendario, tabellone, sfide. */
function garaHTML(l){
  const f = formulaDi(l);
  if (f === 'eliminazione') return l.gara ? tabelloneHTML(l) : preparaHTML(l);
  if (f === 'scontri') return `${classificaHTML(l)}${l.gara ? calendarioHTML(l) : preparaHTML(l)}`;
  if (f === 'arena') return `${sfideHTML(l)}${classificaHTML(l)}`;
  return classificaHTML(l);
}
function partiteHTML(l){
  if (!l.partite.length) return `<p class="nota lega-vuota">${l.stato === 'in-corso' ? 'Non avete ancora giocato. Tocca «Gioca per la lega» e invita gli altri al tavolo.' : 'Nessuna partita giocata.'}</p>`;
  const admin = l.io.admin && l.stato === 'in-corso';
  // il gioco (carta e nome), quando (senza icona: l'orologio è la durata), «Annullata»; chi ha giocato con i punti; chi
  // non è nella lega resta una frase, con la persona tratteggiata (ospite)
  const voce = (p) => `<li class="${p.annullata ? 'annullata' : ''}" data-k="p${p.id}">
    <span class="lp-testa">${cartaGioco(gameInfo(p.gioco))}<b>${esc(nomeGioco(p.gioco))}</b>${dato(quandoDato(p.at))}${p.annullata ? stato('annullata', { voce: 'Partita annullata' }) : p.rigioca ? stato('pari', { voce: 'Finita pari: si rigioca' }) : ''}</span>
    <span class="lp-righe">${p.righe.map((r) => `<span class="${r.io ? 'io' : ''}">${nomeTu(r)} ${formulaDi(l) === 'eliminazione' ? (p.rigioca ? '' : `<b>${r.esito === 'vinta' ? 'passa' : 'esce'}</b>`) : puntiLega(r)}</span>`).join('')}${p.altri ? `<small class="lp-altri">${ICON.ospite}<span>e ${p.altri === 1 ? 'un altro giocatore' : `altri ${p.altri}`} fuori lega</span></small>` : ''}</span>
    ${admin && p.corrente ? `<button class="btn testo" type="button" data-act="lega-annulla" data-id="${esc(p.id)}">${p.annullata ? 'Ripristina' : 'Annulla'}</button>` : ''}</li>`;
  return `<section class="lega-sezione" aria-labelledby="lp-t"><h2 id="lp-t">Ultime partite</h2><ul class="partite-lega">${l.partite.slice(0, 12).map(voce).join('')}</ul></section>`;
}
function alboHTML(l){
  if (!l.albo.length) return '';
  // il mese (lega sempre aperta) o l'edizione; chi ha vinto; punti e partite contate, ognuno con la sua parola
  const voce = (a) => `<li>${a.mese ? dato({ ico: 'calendario', valore: meseLungo(a.dal), classe: 'albo-quando' }) : `<span class="albo-quando">Edizione ${a.edizione}</span>`}
    <b>${nomiInFila(a.vincitori)}</b>${datiHTML([a.vincitori[0]?.punti == null ? null : punti(a.vincitori[0].punti), { valore: quanti(a.partite, 'partita', 'partite') }])}</li>`;
  return `<section class="lega-sezione" aria-labelledby="albo-t"><h2 id="albo-t">${ICON.coppa}<span>Albo d’oro</span></h2><ul class="albo-lega">${l.albo.map(voce).join('')}</ul></section>`;
}
function invitoHTML(l){
  // con le iscrizioni chiuse il codice non fa entrare nessuno (privata.js, entra()): niente invito. Chi organizza può
  // ancora riammettere chi aveva tolto (riammetti()), quindi il testo parla del codice e non di «nessuno»
  if (!l.aperta) return chiuseHTML('nota');
  return `<section class="lega-sezione lega-invito" aria-labelledby="inv-t"><h2 id="inv-t">Invita${puntoInfo('Chi ha il codice entra con un nome, senza account.', { di: 'Invita' })}</h2>
    <div class="invito-riga"><p class="codice-grande" aria-hidden="true">${l.code}</p>${soloVoce(`Codice della lega: ${[...l.code].join(' ')}`)}<div class="qr-lega" aria-hidden="true">${qrSvg(linkLega(l.code))}</div></div>
    <button class="bt vetro" type="button" data-act="lega-condividi" data-code="${l.code}">${ICON.condividi}<span>Invia il link</span></button></section>`;
}
// Una frase per ogni «cosa» che il server scrive nello storico (packages/leghe/src/privata.js, nota()).
const STORICO = { crea: 'ha creato la lega', entra: 'entra nella lega', rientra: 'rientra nella lega', esce: 'esce dalla lega', togli: 'ha tolto', riammetti: 'ha riammesso',
  passa: 'ha passato l’organizzazione a', apri: 'ha aperto le iscrizioni', chiudi: 'ha chiuso le iscrizioni', annulla: 'ha annullato una partita:',
  ripristina: 'ha ripristinato una partita:', riparte: 'ha fatto ripartire la lega:', nome: 'ha cambiato nome: prima era',
  interrompe: 'ha interrotto una partita:', prepara: 'ha preparato' };
/** Una riga di «Che cosa è successo»: resta una frase (chi, col nome di adesso, che cosa, il dettaglio), con l'icona
 *  della categoria e l'ora piccola (eventoHTML di dati.js). Per annulla, ripristina e interrompe il server scrive
 *  «<id del gioco> · nomi»: qui l'id diventa il nome del gioco. Una partita interrotta da chi non è nella lega (un
 *  ospite diventato capotavola) arriva senza nome (chi null): la lega non tiene i nomi degli ospiti. Le interruzioni
 *  ripetute della stessa partita, nello stesso giorno e dalla stessa persona, arrivano in una riga con volte. Le voci
 *  che questa pagina non conosce non si mostrano (mai una chiave interna sullo schermo). now: adesso (le prove lo
 *  fissano). */
export function rigaStoricoHTML(s, now = Date.now()){
  if (!STORICO[s.cosa]) return '';
  let det = s.dettaglio || '';
  if (['annulla', 'ripristina', 'interrompe'].includes(s.cosa)) det = det.replace(/^([a-z0-9-]+)(?= · |$)/, (id) => nomeGioco(id));
  const chi = s.chi == null ? 'Un ospite del tavolo' : esc(s.chi);
  // la stessa partita interrotta più volte nello stesso giorno dalla stessa persona è una riga sola, con quante volte
  const volte = Number.isInteger(s.volte) && s.volte > 1 ? s.volte : 1;
  const cosa = s.cosa === 'interrompe' && volte > 1 ? `ha interrotto ${volte} partite:` : STORICO[s.cosa];
  return eventoHTML({ categoria: CATEGORIA_STORICO_LEGA[s.cosa], frase: `${chi} ${cosa}${det ? ` ${esc(det)}` : ''}`, at: s.at, now });
}
function adminHTML(l){
  const altri = l.classifica.filter((r) => !r.io);
  return `<section class="lega-sezione lega-admin" aria-labelledby="adm-t"><h2 id="adm-t">${ICON.corona}<span>Organizzi tu</span></h2>
    <div class="pillole" role="group" aria-label="Iscrizioni">
      <button type="button" class="pillola senza-spunta" aria-pressed="${l.aperta}" data-act="lega-iscrizioni" data-val="${l.aperta ? '0' : '1'}">${ICON[l.aperta ? 'lucchetto-aperto' : 'lucchetto']}<span>${l.aperta ? 'Iscrizioni aperte' : 'Iscrizioni chiuse'}</span></button></div>
    ${altri.length ? `<ul class="membri-lega">${altri.map((r) => `<li data-k="a${r.id}">${persona({ nome: r.nome, colore: coloreDi(r.id) })}
      <button class="btn testo" type="button" data-act="lega-passa" data-id="${r.id}" data-nome="${esc(r.nome)}">Passa il ruolo</button>
      <button class="btn testo" type="button" data-act="lega-togli" data-id="${r.id}" data-nome="${esc(r.nome)}">Togli</button></li>`).join('')}</ul>` : ''}
    ${l.tolti?.length ? `<h3 class="membri-titolo">Tolti dalla lega</h3><ul class="membri-lega">${l.tolti.map((r) => `<li>${persona({ nome: r.nome, colore: coloreDi(r.id) })}<button class="btn testo" type="button" data-act="lega-riammetti" data-id="${r.id}">Riammetti</button></li>`).join('')}</ul>` : ''}
    ${l.stato !== 'in-corso' ? ripartiHTML(l) : ''}
    <button class="btn testo pericolo" type="button" data-act="lega-elimina">Elimina la lega</button></section>`;
}
/** «Fai ripartire la lega»: con le date scelte, giorno e ora nuovi (la proposta: dal prossimo quarto d'ora, lunga come
 *  la prima edizione); le altre durate ripartono da adesso. now: adesso (le prove lo fissano). */
export function ripartiHTML(l, now = Date.now()){
  const bt = `<button class="bt" type="submit">${ICON.gioca}<span>Fai ripartire la lega</span></button>`;
  if (l.durata !== 'calendario') return `<button class="bt" type="button" data-act="lega-riparti">${ICON.gioca}<span>Fai ripartire la lega</span></button>`;
  // lunga come la prima (lunghezza: quella scelta, anche se la finale dell'eliminazione l'ha chiusa prima)
  const inizio = quartoInCorso(now), lunga = Math.max(l.lunghezza || l.fine - l.inizio, CALENDARIO.durataMin);
  return `<form class="modulo-lega modulo-riparti" data-form="lega-riparti" data-code="${l.code}" novalidate>
    <fieldset class="gruppo-lega quando-lega"><legend>Quando si gioca di nuovo</legend>${dateHTML({ inizio, fine: inizio + lunga, now })}</fieldset>
    ${bt}<p class="errore" role="alert" hidden></p></form>`;
}
function legaHTML(l){
  const inCorso = l.stato === 'in-corso';
  const vinto = l.albo[0]?.vincitori || [];
  const storico = (l.storico || []).map((s) => rigaStoricoHTML(s)).join('');
  // chi organizza: la sua pedina, il nome e il segno «organizza» (con la corona: chi decide)
  const capo = l.classifica.find((r) => r.nome === l.admin);
  // finita: lo dice l'etichetta in testa; qui resta chi ha vinto
  return `<div class="pagina lega">${testa(esc(l.nome), '#/leghe')}
  <main class="contenuto stretto">
    <section class="lega-testa">${testaDati(l)}${chipGiochi(l.giochi)}${formulaDi(l) !== 'punti' ? formulaHTML(l) : ''}</section>
    ${inCorso ? `<button class="bt" type="button" data-act="lega-gioca" data-code="${l.code}">${ICON.gioca}<span>Gioca per la lega</span></button>${chiusuraHTML(l)}`
      : vinto.length ? `<p class="lega-avviso">${vinto.length > 1 ? 'Hanno' : 'Ha'} vinto ${nomiInFila(vinto)}.</p>` : ''}
    ${garaHTML(l)}
    ${inCorso ? invitoHTML(l) : ''}
    ${partiteHTML(l)}
    ${alboHTML(l)}
    ${l.io.admin ? adminHTML(l) : `<p class="lega-organizza">${persona({ nome: l.admin, colore: coloreDi(capo?.id), capo: 'organizza' })}</p>`}
    ${storico ? `<details class="lega-storico dettagli"><summary>Che cosa è successo</summary><ul>${storico}</ul></details>` : ''}
    <button class="btn testo" type="button" data-act="lega-esci">Esci dalla lega</button>
  </main></div>`;
}

const linkLega = (code) => indirizzoSito(`#/lega/${code}`);

/** La schermata di una rotta delle leghe. rid: come ridisegnare quando arrivano i dati. → { key, html } */
export function schermoLeghe(r, { rid } = {}){
  if (rid) ridisegna = rid;
  if (r.view === 'leghe-come') return { key: `menu:leghe-come:${r.passo}`, html: spiegaLegheHTML(r.passo) };
  // il primo tocco su «Leghe» di chi non ha ancora una lega: prima le schermate che spiegano
  if (r.view === 'leghe' && !mieLeghe().length && !spiegate()) return { key: 'menu:leghe-come:1', html: spiegaLegheHTML(1) };
  if (r.view === 'leghe') return { key: 'menu:leghe', html: legheHTML() };
  if (r.view === 'lega-nuova') return { key: 'fermo:lega-nuova', html: nuovaHTML() };
  const c = cache.get(r.code);
  if (!c){ carica(r.code); return { key: `menu:lega:${r.code}`, html: caricaHTML(r.code) }; }
  if (c.errore) return { key: `menu:lega:${r.code}`, html: erroreHTML(r.code, c) };
  if (c.visita !== visita) carica(r.code, { forza: true });   // visita nuova: intanto la copia di prima
  return { key: `${c.lega.io ? 'menu' : 'fermo'}:lega:${r.code}:${c.lega.io ? 'dentro' : 'fuori'}`, html: c.lega.io ? legaHTML(c.lega) : anteprimaHTML(c.lega) };
}

// ---------- azioni ----------
async function agisci(code, body, { ok, errore } = {}){
  try {
    const d = await chiama(`/api/leghe/${code}`, body);
    if (d.eliminata){ cache.delete(code); dimentica(code); return d; }
    salva(code, d.lega);
    if (d.lega.io) ricorda(d.lega); else dimentica(code);
    ok?.(d);
    ridisegna();
    return d;
  } catch (e){ if (errore) errore(e.message); else ctx.avviso?.(e.message); return null; }
}
let ctx = {};
/**
 * Un pulsante data-act="lega-…". c: { route, go, avviso, openTable, conn, shown, modo }. Restituisce true se l'ha gestito.
 */
export function azioneLeghe(act, el, c){
  ctx = c;
  const r = c.route();
  const code = el.dataset.code || r.code;
  switch (act){
    // le schermate che spiegano sono state viste o saltate: non tornano da sole (si riaprono dal «?»)
    case 'lega-spiegata': ricordo.set(SPIEGATE, '1'); c.go(el.dataset.dove === '#/leghe/nuova' ? '#/leghe/nuova' : '#/leghe'); if (c.route().view === 'leghe') ridisegna(); return true;
    case 'lega-ricarica': cache.delete(code); carica(code, { forza: true }); ridisegna(); return true;
    case 'lega-condividi': condividiLega(code); return true;
    case 'lega-gioca': {
      const l = cache.get(code)?.lega;
      if (!l) return true;
      c.openTable({ modo: c.modo === 'tv' ? 'tv' : 'telefoni', lega: code, ...(l.giochi.length === 1 ? { game: l.giochi[0] } : {}) });
      return true;
    }
    case 'lega-iscrizioni': agisci(code, { azione: 'iscrizioni', aperte: el.dataset.val === '1' }); return true;
    case 'lega-annulla': agisci(code, { azione: 'annulla', partita: el.dataset.id }); return true;
    case 'lega-riammetti': agisci(code, { azione: 'riammetti', id: el.dataset.id }); return true;
    case 'lega-togli':
      chiediConferma({ titolo: `Vuoi togliere ${el.dataset.nome} dalla lega?`, testo: 'Uscirà dalla classifica e non potrà rientrare da solo. Potrai riammetterlo tu, se c’è posto e il suo nome è ancora libero.', si: 'Togli', no: 'Annulla',
        onSi: () => agisci(code, { azione: 'togli', id: el.dataset.id }) });
      return true;
    case 'lega-passa':
      chiediConferma({ titolo: `Vuoi passare la lega a ${el.dataset.nome}?`, testo: 'Chi organizza può annullare le partite, togliere i giocatori e chiudere le iscrizioni. Tu resti in classifica.', si: 'Passa il ruolo', no: 'Annulla',
        onSi: () => agisci(code, { azione: 'passa', id: el.dataset.id }) });
      return true;
    case 'lega-riparti': agisci(code, { azione: 'riparti' }); return true;
    case 'lega-prepara': {
      const f = formulaDi(cache.get(code)?.lega), cosa = f === 'scontri' ? 'il calendario' : 'il tabellone';
      chiediConferma({ titolo: `Vuoi preparare ${cosa}?`, testo: `Parteciperanno tutti quelli che sono nella lega adesso. Poi le iscrizioni si chiuderanno e non potrà entrare più nessuno.`, si: 'Prepara', no: 'Annulla',
        onSi: () => agisci(code, { azione: 'prepara' }) });
      return true;
    }
    case 'lega-esci':
      chiediConferma({ titolo: 'Vuoi uscire dalla lega?', testo: testoEsci(cache.get(code)?.lega), si: 'Esci', no: 'Resta',
        onSi: () => agisci(code, { azione: 'esci' }).then((d) => { if (d) { dimentica(code); c.go('#/leghe'); } }) });
      return true;
    case 'lega-elimina':
      chiediConferma({ titolo: 'Vuoi eliminare la lega?', testo: 'La classifica, le partite e l’albo d’oro si cancelleranno per tutti. Non potrai recuperarli.', si: 'Elimina', no: 'Annulla',
        onSi: () => agisci(code, { azione: 'elimina' }).then((d) => { if (d?.eliminata) c.go('#/leghe'); }) });
      return true;
    case 'lega-tavolo': apriFoglioLega(c); return true;
    case 'lega-scegli': {
      document.getElementById('foglio-lega')?.close();
      const scelta = el.dataset.code || null;
      // la lega già in uso resta com'è: niente richiesta (il capotavola nuovo può non essere nella lega)
      if (scelta !== (c.shown?.table?.lega?.code || null)) c.conn?.send({ t: 'lega', code: scelta });
      return true;
    }
  }
  return false;
}

/**
 * Le conseguenze di «Esci dalla lega», come le applica entra() in privata.js: chi è uscito rientra con il codice solo
 * se la lega è in corso e le iscrizioni sono aperte, e ritrova i punti della classifica in corso (nella lega sempre
 * aperta la classifica riparte da zero ogni mese).
 */
export function testoEsci(l){
  const via = 'Non sarai più in classifica.';
  if (!l) return via;
  if (l.stato !== 'in-corso') return `${via} La lega è finita: potrai rientrare con il codice solo se riparte.`;
  if (!l.aperta) return `${via} Le iscrizioni sono chiuse: potrai rientrare con il codice solo se riaprono.`;
  if (l.durata === 'sempre') return `${via} Potrai rientrare con il codice finché le iscrizioni sono aperte e ritroverai i tuoi punti fino alla fine del mese.`;
  return `${via} Puoi rientrare con il codice e ritrovare i tuoi punti finché la lega è in corso e le iscrizioni sono aperte.`;
}

async function condividiLega(code){
  const l = cache.get(code)?.lega, url = linkLega(code);
  const text = `Entra nella lega «${l?.nome || code}» su Desco: ${url}`;
  // il link sta già nel testo: anche come url, molte app lo mettevano due volte (come condividi() di main.js)
  try { if (navigator.share){ await navigator.share({ title: 'Desco', text }); return; } } catch (e){ if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); ctx.avviso?.('Link copiato'); } catch { ctx.avviso?.(`Il codice della lega è ${code}.`); }
}

/** I moduli data-form="lega-…". err(testo) mostra l'errore nel modulo. Restituisce true se l'ha gestito. */
export function moduloLeghe(f, err, c){
  ctx = c;
  const tipo = f.dataset.form;
  if (tipo === 'lega-codice'){
    const code = f.elements.code.value.trim().toUpperCase();
    if (CODICE_LEGA_RE.test(code)){ cache.delete(code); c.go(`#/lega/${code}`); return true; }
    if (/[OI01]/.test(code)) err('Nei codici delle leghe non ci sono le lettere O e I né i numeri 0 e 1.');
    else err('Il codice della lega ha sei caratteri, come AB23CD.');
    return true;
  }
  if (tipo === 'lega-nuova'){
    const nome = f.elements.nome.value.trim(), nomeLega = f.elements.nomeLega.value.trim();
    if (!nomeLega){ f.elements.nomeLega.focus(); err('Dai un nome alla lega.'); return true; }
    if (!nome){ f.elements.nome.focus(); err('Scrivi il tuo nome.'); return true; }
    const giochi = [...f.querySelectorAll('input[name="giochi"]:checked:not(:disabled)')].map((x) => x.value);
    if (!giochi.length){ err('Scegli almeno un gioco.'); return true; }
    const d = dateDi(f);
    if (!Number.isFinite(d.inizio)){ f.elements.inizioGiorno.focus(); err('Scegli giorno e ora di inizio.'); return true; }
    if (!d.sempre && !Number.isFinite(d.fine)){ f.elements.fineGiorno.focus(); err('Scegli giorno e ora di fine.'); return true; }
    const formula = f.querySelector('input[name="formula"]:checked:not(:disabled)')?.value || 'punti', formato = f.elements.formato.value;
    const bt = f.querySelector('button[type="submit"]'); bt?.classList.add('carica');
    saveName(nome);
    chiama('/api/leghe', { nome, nomeLega, giochi, ...(d.sempre ? { durata: 'sempre', inizio: d.inizio } : { durata: 'calendario', inizio: d.inizio, fine: d.fine }), formula, formato })
      .then((d) => { salva(d.code, d.lega); ricorda(d.lega); c.go(`#/lega/${d.code}`); })
      .catch((e) => { bt?.classList.remove('carica'); err(e.message); });
    return true;
  }
  if (tipo === 'lega-riparti'){
    const d = dateDi(f);
    if (!Number.isFinite(d.inizio) || !Number.isFinite(d.fine)){ err('Scegli giorno e ora di inizio e di fine.'); return true; }
    const bt = f.querySelector('button[type="submit"]'); bt?.classList.add('carica');
    agisci(f.dataset.code, { azione: 'riparti', inizio: d.inizio, fine: d.fine }, { errore: (m) => { bt?.classList.remove('carica'); err(m); } });
    return true;
  }
  if (tipo === 'lega-entra'){
    const nome = f.elements.nome.value.trim();
    if (!nome){ err('Scrivi il tuo nome.'); return true; }
    saveName(nome);
    const bt = f.querySelector('button[type="submit"]'); bt?.classList.add('carica');
    chiama(`/api/leghe/${f.dataset.code}`, { azione: 'entra', nome })
      .then((d) => { salva(f.dataset.code, d.lega); ricorda(d.lega); ridisegna(); })
      .catch((e) => { bt?.classList.remove('carica'); err(e.message); });
    return true;
  }
  return false;
}

// caselle del codice della lega; date, «Sempre aperta» e formato nel modulo della lega (aggiornaModulo)
if (typeof document !== 'undefined'){
  document.addEventListener('input', (e) => {
    const f = e.target.closest?.('[data-form="lega-codice"]');
    if (!f || e.target.name !== 'code') return;
    const v = e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6);
    if (e.target.value !== v) e.target.value = v;
    f.querySelectorAll('.casella').forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('attiva', i === Math.min(v.length, 5)); });
    const errBox = f.querySelector('.errore'); if (errBox) errBox.hidden = true;
  });
  const cambio = (e) => {
    const f = e.target.closest?.('[data-form="lega-nuova"], [data-form="lega-riparti"]');
    if (!f || !/Giorno$|Ora$|^sempre$|^formula$/.test(e.target.name || '')) return;
    if (f.dataset.form === 'lega-nuova') aggiornaModulo(f);
    else { const n = f.querySelector('[data-k="nota-durata"]'); if (n) n.textContent = notaDurata(dateDi(f)); }
  };
  document.addEventListener('change', cambio);
  document.addEventListener('input', cambio);
}

// ---------- al tavolo ----------
/**
 * Il foglio «Lega» del capotavola: le sue leghe in corso e «Nessuna lega». La lega in uso al tavolo c'è sempre, anche se
 * questo dispositivo non la ricorda: chi diventa capotavola quando l'altro si scollega (presence() nel server) la vede
 * e la può togliere.
 */
export function foglioLegaHTML(st){
  const inUso = st?.table?.lega || null, ora = inUso?.code || null;
  const mie = mieLeghe().filter((x) => x.stato !== 'finita');
  const voci = inUso && !mie.some((x) => x.code === ora) ? [{ code: inUso.code, nome: inUso.nome }, ...mie] : mie;
  return `<form method="dialog" class="foglio-chiudi"><button class="btn icona" aria-label="Chiudi">${ICON.chiudi}</button></form>
    <h2 id="foglio-lega-titolo">Per quale lega giocate?</h2>
    ${voci.length ? `<div class="voci">${voci.map((x) => `<button type="button" class="voce${x.code === ora ? ' attiva' : ''}" data-act="lega-scegli" data-code="${x.code}" aria-pressed="${x.code === ora}">${ICON.coppa}<span>${esc(x.nome)}</span></button>`).join('')}
      <button type="button" class="voce" data-act="lega-scegli" data-code="" aria-pressed="${!ora}">${ICON.chiudi}<span>Nessuna lega</span></button></div>`
      : `<p>Non fai parte di nessuna lega. Creane una dalla pagina iniziale: tocca la coppa in alto.</p>`}
    <p class="nota">La partita conta se giocano almeno due persone della lega, una contro l’altra.</p>`;
}
function apriFoglioLega(c){
  let d = document.getElementById('foglio-lega');
  if (!d){ d = document.createElement('dialog'); d.id = 'foglio-lega'; d.className = 'dialogo foglio foglio-lega'; d.setAttribute('aria-labelledby', 'foglio-lega-titolo'); document.body.append(d); }
  d.innerHTML = foglioLegaHTML(c.shown);
  if (!d.open){ try { d.showModal(); } catch { d.setAttribute('open', ''); } }
}
export const chiudiFoglioLega = () => { const d = document.getElementById('foglio-lega'); if (d?.open) d.close(); };

/** Nel salotto: per quale lega gioca il tavolo, e se il gioco scelto conta. '' se il tavolo non gioca per una lega. */
export function rigaLegaHTML(st, now = Date.now()){
  const l = st?.table?.lega;
  if (!l) return '';
  // senza gioco scelto non si sa ancora se conta: si dice solo per quale lega si gioca
  // la lega è la coppa con il nome; se conta lo dice l'etichetta di stato (il gioco è già nella barra). Il lettore di
  // schermo legge la frase intera
  if (!st.table.game) return `<p class="riga-lega">${ICON.coppa}<span>${soloVoce('Si gioca per la lega')} <b>${esc(l.nome)}</b></span></p>`;
  const g = gameInfo(st.table.game);
  // prima dell'inizio (le date scelte) la partita non conta ancora: si dice quando comincia
  const presto = l.conta && inizioLega({ stato: 'in-corso', inizio: l.inizio }, now, FUSO_QUI());
  if (presto) return `<p class="riga-lega non-conta">${ICON.coppa}<span aria-hidden="true"><b>${esc(l.nome)}</b></span>${dato({ ico: 'calendario', valore: presto.breve, voce: `Lega ${l.nome}: ${presto.voce}` })}</p>`;
  const voce = l.conta ? `Partita della lega ${l.nome}: conta` : `${g ? g.name : 'Questo gioco'} non conta per ${l.nome}`;
  // negli scontri diretti e nell'eliminazione conta solo la partita a due del calendario o del tabellone: la condizione
  const se = l.conta && (l.formula === 'scontri' || l.formula === 'eliminazione') ? `<small class="riga-lega-se">solo la partita del ${l.formula === 'scontri' ? 'calendario' : 'tabellone'}</small>` : '';
  return `<p class="riga-lega${l.conta ? '' : ' non-conta'}">${ICON.coppa}<span aria-hidden="true"><b>${esc(l.nome)}</b></span>${stato(l.conta ? 'conta' : 'non-conta', { voce })}${se}</p>`;
}
/** «Interrompi la partita?»: la riga sulle conseguenze (backlog 31, una riga sola). In una partita di lega che conta il
 *  tavolo manda alla lega il rapporto «interrotta» e la lega lo scrive nel suo storico (registra() in
 *  packages/leghe/src/privata.js), ma solo se la lega è ancora in corso: a lega finita non scrive niente, e la conferma
 *  non lo promette. table.lega.fine: quando la lega finisce (null per «Sempre aperta», che non finisce; manca per i
 *  tavoli entrati nella lega prima di questo campo). now: adesso (le prove lo fissano). */
export const INTERROMPI = 'La partita finisce per tutti e tornate al tavolo.';
export const INTERROMPI_LEGA = 'La partita finisce per tutti e non conta per la lega. Nello storico resta scritto che l’hai interrotta.';
export function testoInterrompi(st, now = Date.now()){
  const l = st?.table?.lega;
  return l?.conta && !(l.fine && now >= l.fine) && !(l.inizio && now < l.inizio) ? INTERROMPI_LEGA : INTERROMPI;
}
/** Il capotavola ha leghe su questo dispositivo? (allora nel salotto c'è il tondo «Lega»). */
export const haLeghe = () => mieLeghe().some((x) => x.stato !== 'finita');

/** A fine partita: i punti di lega di chi era al tavolo. tv: senza il collegamento alla classifica. */
export function esitoLegaHTML(st, { tv = false } = {}){
  const e = st?.table?.esitoLega;
  if (!e) return '';
  legaCambiata(e.code);
  if (tv) return esitoLegaTV(st);   // la TV (tv.js): persone con la pedina e punti con la parola, senza la classifica
  const nome = esc(e.nome || st.table.lega?.nome || 'la lega');
  if (!e.contata){
    const perche = PERCHE[e.perche] || '';
    return perche ? `<p class="esito-lega non-conta">${ICON.coppa}<span>Non conta per <b>${nome}</b>: ${perche}.</span></p>` : '';
  }
  // la stessa forma della TV (valutazione 54): ognuno con la pedina e «+3 punti di lega»; oltre il limite del giorno lo
  // «0» dice perché, come nella pagina della lega. La lega è la coppa con il nome; il lettore di schermo sente «Lega …»
  return `<div class="esito-lega">${ICON.coppa}<div class="esito-lega-testo"><span class="esito-lega-nome">${soloVoce('Lega')} <b>${nome}</b></span>${righeEsitoLega(st, e, { classe: 'esito-lega-righe' })}</div>
    ${tv ? '' : `<a class="btn testo" href="#/lega/${e.code}" data-nav>Classifica</a>`}</div>`;
}
