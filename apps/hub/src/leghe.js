// Leghe tra amici · le pagine fuori dal tavolo, il foglio «Lega» del capotavola e i punti a fine partita.
//   #/leghe              le tue leghe (ricordate da questo dispositivo), «Crea una lega», «Hai un codice?», la Lega
//                        Tavolata (in arrivo con l'account) e come funziona
//   #/leghe/nuova        crea: nome, il tuo nome, durata, giochi, punti
//   #/lega/<CODICE>      la lega: per chi non c'è ancora l'anteprima e «Entra»; per chi c'è la classifica, «Gioca per
//                        la lega», l'invito, le ultime partite, l'albo d'oro, gli strumenti di chi organizza
// Progetto: docs/gaming-hub/leghe/01-progetto.md §4 e §6. Niente account: la lega riconosce il dispositivo dalla sua
// chiave (tavolata.chiave), come il tavolo. I punti li scrive solo il server del tavolo.
// Solo HTML e richieste; main.js chiama schermoLeghe(), azioneLeghe() e moduloLeghe().
import { gameInfo } from '../../../games/catalog.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { ricordo } from './store.js';
import { guestKey, savedName, saveName } from './net.js';
import { qrSvg } from './salotto.js';
import { tondoBarra, cartaGioco } from './menu.js';
import { chiediConferma } from './menu-tavolo.js';
import { FORMATI } from '../../../packages/leghe/src/punti.js';
import { DURATE, GIOCHI_ABILITA, GIOCHI_SERATA, isCodiceLega, LEGA_LIMITI } from '../../../packages/leghe/src/privata.js';

export const VISTE_LEGHE = new Set(['leghe', 'lega-nuova', 'lega']);
export const CODICE_LEGA_RE = /^[A-HJ-NP-Z2-9]{6}$/;

// ---------- richieste ----------
async function chiama(path, body = {}){
  let r;
  try { r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: guestKey(), ...body }) }); }
  catch { throw new Error('Manca la rete: la lega non risponde.'); }
  let data = null; try { data = await r.json(); } catch { /* */ }
  if (!r.ok) throw Object.assign(new Error(data?.msg || (r.status === 404 ? 'Questa lega non c’è: controlla il codice.' : 'La lega non risponde: riprova tra poco.')), { code: data?.error || String(r.status), status: r.status });
  return data;
}

// ---------- le leghe di questo dispositivo ----------
const INDICE = 'tavolata.leghe';
export const mieLeghe = () => ricordo.json(INDICE, []).filter((x) => x && isCodiceLega(x.code));
function ricorda(l){
  const io = l.classifica?.find((r) => r.io);
  const voce = { code: l.code, nome: l.nome, pos: io?.pos ?? null, n: l.membri, stato: l.stato, giochi: l.giochi };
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
const testa = (titolo, back, destra = '') => `<header class="barra">${tondoBarra(back, 'indietro', 'Indietro')}<h1 class="barra-titolo">${titolo}</h1>${destra || '<span class="barra-vuoto"></span>'}</header>`;
const nomeGioco = (id) => gameInfo(id)?.name || id;
const chipGiochi = (giochi) => `<ul class="lega-giochi">${giochi.map((id) => `<li>${cartaGioco(gameInfo(id))}<span>${esc(nomeGioco(id))}</span></li>`).join('')}</ul>`;
const ROMA = { timeZone: 'Europe/Rome' };
const giorno = (ts) => new Date(ts).toLocaleDateString('it-IT', { ...ROMA, weekday: 'long', day: 'numeric', month: 'long' });
const quando = (ts, now = Date.now()) => {
  const d = new Date(ts), oggi = new Date(now).toLocaleDateString('it-IT', ROMA), ieri = new Date(now - 864e5).toLocaleDateString('it-IT', ROMA);
  const ora = d.toLocaleTimeString('it-IT', { ...ROMA, hour: '2-digit', minute: '2-digit' });
  const g = d.toLocaleDateString('it-IT', ROMA);
  return g === oggi ? `oggi, ${ora}` : g === ieri ? `ieri, ${ora}` : `${d.toLocaleDateString('it-IT', { ...ROMA, day: 'numeric', month: 'short' })}, ${ora}`;
};
const quanti = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
const persone = (n) => quanti(n, 'persona', 'persone');
/** «Anna», «Anna e Bruno», «Anna, Bruno e Carla» (i nomi già protetti). */
const nomiInFila = (vs) => { const n = vs.map((v) => esc(v.nome)); return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}` : n.join(''); };
/** «Finisce sabato 19 dicembre», «Edizione di dicembre: finisce il 31», «Finita». */
function scadenza(l){
  if (l.stato !== 'in-corso') return 'Finita';
  if (l.durata === 'serata') return `Si chiude ${giorno(l.fine)} alle ${new Date(l.fine).toLocaleTimeString('it-IT', { ...ROMA, hour: '2-digit', minute: '2-digit' })}`;
  if (l.durata === 'sempre'){
    const mese = new Date(l.inizio ?? Date.now()).toLocaleDateString('it-IT', { ...ROMA, month: 'long' });
    return `Classifica di ${mese}: si chiude ${giorno(l.fine - 1)}`;
  }
  return `Finisce ${giorno(l.fine - 1)} a mezzanotte`;
}
const puntiTesto = (p) => (p > 0 ? `+${p}` : '0');

/** Sei caselle per il codice della lega (lettere senza I e O, cifre da 2 a 9). */
const moduloCodice = (etichetta) => `<form class="codice codice-lega" data-form="lega-codice" novalidate>
  <label class="codice-etichetta" for="lega-campo">${etichetta}</label>
  <div class="codice-riga"><div class="caselle"><input id="lega-campo" name="code" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="6" aria-label="Codice della lega, sei caratteri" required>${[0, 1, 2, 3, 4, 5].map((i) => `<span class="casella${i ? '' : ' attiva'}" aria-hidden="true"></span>`).join('')}</div>
    <button class="bt rosso entra-codice" type="submit" aria-label="Apri la lega">${ICON.entra}</button></div>
  <p class="errore" role="alert" hidden></p></form>`;

// ---------- #/leghe ----------
function legheHTML(){
  const mie = mieLeghe();
  const voce = (x) => `<li><a class="lega-voce" href="#/lega/${x.code}" data-nav>
    <span class="lega-voce-coppa" aria-hidden="true">${ICON.coppa}</span>
    <span class="lega-voce-testo"><b>${esc(x.nome)}</b><small>${x.stato === 'finita' ? 'Finita' : x.pos ? `Sei ${x.pos}° su ${x.n}` : persone(x.n || 1)}</small></span>
    <span class="lega-voce-codice">${x.code}</span></a></li>`;
  return `<div class="pagina leghe">${testa('Leghe', '#/')}
  <main class="contenuto stretto">
    <p class="intro">Una classifica solo vostra, con le partite giocate al tavolo della lega.</p>
    ${mie.length ? `<h2 class="leghe-titolo">Le tue leghe</h2><ul class="leghe-elenco">${mie.map(voce).join('')}</ul>` : ''}
    <a class="bt" href="#/leghe/nuova" data-nav>${ICON.piu}<span>Crea una lega</span></a>
    ${moduloCodice('Hai il codice di una lega?')}
    <section class="lega-pubblica" aria-labelledby="lega-pubblica-t">
      <h2 id="lega-pubblica-t">${ICON.coppa}<span>Lega Tavolata</span></h2>
      <p>Gironi di 20 giocatori, promozioni ogni lunedì, stagioni di tre mesi. Arriva con l’account, che resterà facoltativo.</p>
      <span class="etichetta-presto">In arrivo</span>
    </section>
    <details class="leghe-come"><summary>Come funziona</summary>
      <ol class="passi-lega">
        <li><b>Crea la lega</b> e scegli giochi e durata.</li>
        <li><b>Manda il codice</b> agli amici: entrano con un nome, senza account.</li>
        <li><b>Giocate al tavolo della lega</b>: dalla pagina della lega tocca «Gioca per la lega».</li>
      </ol>
      <ul class="regole-lega">
        <li>Conta la partita con almeno due persone della lega, una contro l’altra. Il computer e gli ospiti possono sedersi, ma non prendono punti.</li>
        <li>In un giorno danno punti al massimo ${LEGA_LIMITI.alGiorno} partite a testa: le altre valgono 0.</li>
        <li>Chi organizza può annullare una partita o togliere qualcuno. Ogni intervento resta scritto nella lega.</li>
        <li>Mai denaro e mai premi: solo la classifica e l’albo d’oro.</li>
      </ul>
    </details>
  </main></div>`;
}

// ---------- #/leghe/nuova ----------
function nuovaHTML(){
  const scelta = (name, value, testo, { checked = false, type = 'radio', extra = '' } = {}) => `<label class="scelta-lega"><input type="${type}" name="${name}" value="${value}" ${checked ? 'checked' : ''} ${extra}><span>${testo}</span></label>`;
  return `<div class="pagina lega-nuova">${testa('Crea una lega', '#/leghe')}
  <main class="contenuto stretto">
    <form class="modulo-lega" data-form="lega-nuova" novalidate>
      <label class="campo"><span>Nome della lega</span><input name="nomeLega" maxlength="${LEGA_LIMITI.nomeLegaMax}" placeholder="La briscola del giovedì" autocomplete="off" required></label>
      <label class="campo"><span>Il tuo nome</span><input name="nome" maxlength="${LEGA_LIMITI.nomeMax}" value="${esc(savedName() || '')}" placeholder="Il tuo nome" autocomplete="nickname" required></label>
      <fieldset class="gruppo-lega"><legend>Quanto dura</legend>
        <div class="scelte-lega">${Object.entries(DURATE).map(([k, d]) => scelta('durata', k, d.nome, { checked: k === 's2' })).join('')}</div>
        <p class="nota" data-k="nota-durata">«Sempre aperta» ha una classifica al mese.</p></fieldset>
      <fieldset class="gruppo-lega"><legend>Giochi che contano</legend>
        <div class="scelte-lega">${GIOCHI_ABILITA.map((id) => scelta('giochi', id, esc(nomeGioco(id)), { type: 'checkbox', checked: id === 'briscola' })).join('')}</div>
        <div class="scelte-lega giochi-serata">${GIOCHI_SERATA.map((id) => scelta('giochi', id, esc(nomeGioco(id)), { type: 'checkbox', extra: 'disabled' })).join('')}</div>
        <p class="nota">I giochi di Natale contano solo in una lega di una serata.</p></fieldset>
      <fieldset class="gruppo-lega"><legend>Punti</legend>
        <div class="scelte-lega colonna">${Object.entries(FORMATI).map(([k, f]) => scelta('formato', k, `<b>${f.nome}</b><small>${f.spiega}</small>`, { checked: k === 'vittorie' })).join('')}</div></fieldset>
      <button class="bt" type="submit">${ICON.coppa}<span>Crea la lega</span></button>
      <p class="errore" role="alert" hidden></p>
    </form>
  </main></div>`;
}

// ---------- #/lega/<CODICE> ----------
function caricaHTML(code, testo = 'Apro la lega…'){
  return `<div class="pagina lega">${testa('Lega', '#/leghe', `<span class="chip chip-codice">${code}</span>`)}<main class="contenuto stretto"><p class="lega-attesa" role="status">${testo}</p></main></div>`;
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
  const chiusa = l.tolto ? 'Non fai più parte di questa lega: chiedi a chi la organizza di farti rientrare.'
    : l.stato !== 'in-corso' ? 'Questa lega è finita.' : !l.aperta ? 'Le iscrizioni sono chiuse.' : '';
  return `<div class="pagina lega">${testa(esc(l.nome), '#/leghe')}
  <main class="contenuto stretto">
    <section class="lega-testa"><p class="lega-sotto">Codice ${l.code} · ${persone(l.membri)} · ${esc(scadenza(l))}</p>${chipGiochi(l.giochi)}
      <p class="nota">${esc(FORMATI[l.formato]?.spiega || '')}</p></section>
    ${chiusa ? `<p class="lega-avviso">${chiusa}</p>` : `<form class="modulo-lega" data-form="lega-entra" data-code="${l.code}" novalidate>
      <label class="campo"><span>Il tuo nome nella lega</span><input name="nome" maxlength="${LEGA_LIMITI.nomeMax}" value="${esc(savedName() || '')}" placeholder="Il tuo nome" autocomplete="nickname" required></label>
      <button class="bt" type="submit">${ICON.entra}<span>Entra nella lega</span></button>
      <p class="nota">Il nome si vede in classifica e al tavolo, con i punti a fine partita.</p>
      <p class="errore" role="alert" hidden></p></form>`}
  </main></div>`;
}
function classificaHTML(l){
  if (!l.classifica.length) return '';
  const riga = (r) => `<li class="${r.io ? 'io' : ''}${r.pos === 1 && r.partite ? ' primo' : ''}" data-k="c${r.id}">
    <span class="cl-pos">${r.pos === 1 && r.partite ? `<span class="cl-corona" aria-hidden="true">${ICON.corona}</span>` : ''}${r.pos}</span>
    <span class="cl-nome">${esc(r.nome)}${r.io ? ' <small>(tu)</small>' : ''}</span>
    <span class="cl-dati">${r.partite ? `${r.vinte} ${r.vinte === 1 ? 'vinta' : 'vinte'} su ${r.partite}` : 'nessuna partita'}</span>
    <b class="cl-punti">${r.punti}</b></li>`;
  return `<section class="lega-sezione" aria-labelledby="cl-t"><h2 id="cl-t">Classifica</h2>
    <ol class="classifica-lega">${l.classifica.map(riga).join('')}</ol>
    <p class="nota">${esc(FORMATI[l.formato]?.spiega || '')} A pari punti: più vittorie, poi meno partite giocate.</p></section>`;
}
function partiteHTML(l){
  if (!l.partite.length) return `<p class="nota lega-vuota">${l.stato === 'in-corso' ? 'Ancora nessuna partita. Tocca «Gioca per la lega» e invita gli altri al tavolo.' : 'Nessuna partita giocata.'}</p>`;
  const admin = l.io.admin && l.stato === 'in-corso';
  const voce = (p) => `<li class="${p.annullata ? 'annullata' : ''}" data-k="p${p.id}">
    <span class="lp-testa">${cartaGioco(gameInfo(p.gioco))}<b>${esc(nomeGioco(p.gioco))}</b><small>${quando(p.at)}${p.annullata ? ' · annullata' : ''}</small></span>
    <span class="lp-righe">${p.righe.map((r) => `<span class="${r.io ? 'io' : ''}">${esc(r.nome)} <b>${puntiTesto(r.punti)}</b>${r.oltre ? '<small> (oltre il limite del giorno)</small>' : ''}</span>`).join('')}${p.altri ? `<small>e ${p.altri === 1 ? 'un altro giocatore' : `altri ${p.altri}`} fuori lega</small>` : ''}</span>
    ${admin && p.corrente ? `<button class="btn testo" type="button" data-act="lega-annulla" data-id="${esc(p.id)}">${p.annullata ? 'Rimetti' : 'Annulla'}</button>` : ''}</li>`;
  return `<section class="lega-sezione" aria-labelledby="lp-t"><h2 id="lp-t">Ultime partite</h2><ul class="partite-lega">${l.partite.slice(0, 12).map(voce).join('')}</ul></section>`;
}
function alboHTML(l){
  if (!l.albo.length) return '';
  const voce = (a) => `<li><span class="albo-quando">${a.mese ? new Date(a.dal).toLocaleDateString('it-IT', { ...ROMA, month: 'long', year: 'numeric' }) : `Edizione ${a.edizione}`}</span>
    <b>${nomiInFila(a.vincitori)}</b><small>${quanti(a.vincitori[0]?.punti ?? 0, 'punto', 'punti')} · ${quanti(a.partite, 'partita', 'partite')}</small></li>`;
  return `<section class="lega-sezione" aria-labelledby="albo-t"><h2 id="albo-t">${ICON.coppa}<span>Albo d’oro</span></h2><ul class="albo-lega">${l.albo.map(voce).join('')}</ul></section>`;
}
function invitoHTML(l){
  // con le iscrizioni chiuse il codice non fa entrare nessuno (privata.js, entra()): niente invito. Chi organizza può
  // ancora riammettere chi aveva tolto (riammetti()), quindi il testo parla del codice e non di «nessuno»
  if (!l.aperta) return `<p class="nota lega-chiusa">Iscrizioni chiuse: con il codice non entra nessuno.</p>`;
  return `<section class="lega-sezione lega-invito" aria-labelledby="inv-t"><h2 id="inv-t">Invita</h2>
    <p class="nota">Chi ha il codice entra con un nome. Niente account.</p>
    <div class="invito-riga"><p class="codice-grande" aria-label="Codice ${[...l.code].join(' ')}">${l.code}</p><div class="qr-lega" aria-hidden="true">${qrSvg(linkLega(l.code))}</div></div>
    <button class="bt vetro" type="button" data-act="lega-condividi" data-code="${l.code}">${ICON.condividi}<span>Manda il link</span></button></section>`;
}
// Una frase per ogni «cosa» che il server scrive nello storico (packages/leghe/src/privata.js, nota()).
const STORICO = { crea: 'ha creato la lega', entra: 'entra nella lega', rientra: 'rientra nella lega', esce: 'esce dalla lega', togli: 'ha tolto', riammetti: 'ha riammesso',
  passa: 'ha passato l’organizzazione a', apri: 'ha aperto le iscrizioni', chiudi: 'ha chiuso le iscrizioni', annulla: 'ha annullato una partita:',
  ripristina: 'ha rimesso una partita:', riparte: 'ha fatto ripartire la lega:', nome: 'ha cambiato nome: prima era' };
/** Una riga di «Che cosa è successo nella lega»: quando, chi (col nome di adesso), che cosa, il dettaglio. Per annulla e
 *  ripristina il server scrive «<id del gioco> · nomi»: qui l'id diventa il nome del gioco. Le voci che questa pagina non
 *  conosce non si mostrano (mai una chiave interna sullo schermo). */
export function rigaStoricoHTML(s){
  if (!STORICO[s.cosa]) return '';
  let det = s.dettaglio || '';
  if (s.cosa === 'annulla' || s.cosa === 'ripristina') det = det.replace(/^([a-z0-9-]+)(?= · |$)/, (id) => nomeGioco(id));
  return `<li><small>${quando(s.at)}</small> ${esc(s.chi)} ${STORICO[s.cosa]} ${esc(det)}</li>`;
}
function adminHTML(l){
  const altri = l.classifica.filter((r) => !r.io);
  return `<section class="lega-sezione lega-admin" aria-labelledby="adm-t"><h2 id="adm-t">${ICON.corona}<span>Organizzi tu</span></h2>
    <div class="pillole" role="group" aria-label="Iscrizioni">
      <button type="button" class="pillola" aria-pressed="${l.aperta}" data-act="lega-iscrizioni" data-val="${l.aperta ? '0' : '1'}">${l.aperta ? 'Iscrizioni aperte' : 'Iscrizioni chiuse'}</button></div>
    ${altri.length ? `<ul class="membri-lega">${altri.map((r) => `<li data-k="a${r.id}"><span>${esc(r.nome)}</span>
      <button class="btn testo" type="button" data-act="lega-passa" data-id="${r.id}" data-nome="${esc(r.nome)}">Passa il ruolo</button>
      <button class="btn testo" type="button" data-act="lega-togli" data-id="${r.id}" data-nome="${esc(r.nome)}">Togli</button></li>`).join('')}</ul>` : ''}
    ${l.tolti?.length ? `<p class="nota">Tolti dalla lega:</p><ul class="membri-lega">${l.tolti.map((r) => `<li><span>${esc(r.nome)}</span><button class="btn testo" type="button" data-act="lega-riammetti" data-id="${r.id}">Riammetti</button></li>`).join('')}</ul>` : ''}
    ${l.stato !== 'in-corso' ? `<button class="bt" type="button" data-act="lega-riparti">${ICON.gioca}<span>Fai ripartire la lega</span></button>` : ''}
    <button class="btn testo pericolo" type="button" data-act="lega-elimina">Elimina la lega</button></section>`;
}
function legaHTML(l){
  const inCorso = l.stato === 'in-corso';
  const vinto = l.albo[0]?.vincitori || [];
  const storico = (l.storico || []).map(rigaStoricoHTML).join('');
  return `<div class="pagina lega">${testa(esc(l.nome), '#/leghe')}
  <main class="contenuto stretto">
    <section class="lega-testa"><p class="lega-sotto">${persone(l.membri)} · ${esc(scadenza(l))}</p>${chipGiochi(l.giochi)}</section>
    ${inCorso ? `<button class="bt" type="button" data-act="lega-gioca" data-code="${l.code}">${ICON.gioca}<span>Gioca per la lega</span></button>`
      : `<p class="lega-avviso">La lega è finita${vinto.length ? `: ${vinto.length > 1 ? 'hanno' : 'ha'} vinto ${nomiInFila(vinto)}` : ''}.</p>`}
    ${classificaHTML(l)}
    ${inCorso ? invitoHTML(l) : ''}
    ${partiteHTML(l)}
    ${alboHTML(l)}
    ${l.io.admin ? adminHTML(l) : `<p class="nota">Organizza ${esc(l.admin)}.</p>`}
    ${storico ? `<details class="lega-storico"><summary>Che cosa è successo nella lega</summary><ul>${storico}</ul></details>` : ''}
    <button class="btn testo" type="button" data-act="lega-esci">Esci dalla lega</button>
  </main></div>`;
}

const linkLega = (code) => `${location.origin}${location.pathname}#/lega/${code}`;

/** La schermata di una rotta delle leghe. rid: come ridisegnare quando arrivano i dati. → { key, html } */
export function schermoLeghe(r, { rid } = {}){
  if (rid) ridisegna = rid;
  if (r.view === 'leghe') return { key: 'menu:leghe', html: legheHTML() };
  if (r.view === 'lega-nuova') return { key: 'fermo:lega-nuova', html: nuovaHTML() };
  const c = cache.get(r.code);
  if (!c){ carica(r.code); return { key: `menu:lega:${r.code}`, html: caricaHTML(r.code) }; }
  if (c.errore) return { key: `menu:lega:${r.code}`, html: erroreHTML(r.code, c) };
  if (c.visita !== visita) carica(r.code, { forza: true });   // visita nuova: intanto la copia di prima
  return { key: `${c.lega.io ? 'menu' : 'fermo'}:lega:${r.code}:${c.lega.io ? 'dentro' : 'fuori'}`, html: c.lega.io ? legaHTML(c.lega) : anteprimaHTML(c.lega) };
}

// ---------- azioni ----------
async function agisci(code, body, { ok } = {}){
  try {
    const d = await chiama(`/api/leghe/${code}`, body);
    if (d.eliminata){ cache.delete(code); dimentica(code); return d; }
    salva(code, d.lega);
    if (d.lega.io) ricorda(d.lega); else dimentica(code);
    ok?.(d);
    ridisegna();
    return d;
  } catch (e){ ctx.avviso?.(e.message); return null; }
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
      chiediConferma({ titolo: `Togli ${el.dataset.nome}?`, testo: 'Esce dalla classifica e da solo non può rientrare. Puoi riammetterlo tu, se c’è posto e il suo nome è ancora libero.', si: 'Togli', no: 'Annulla',
        onSi: () => agisci(code, { azione: 'togli', id: el.dataset.id }) });
      return true;
    case 'lega-passa':
      chiediConferma({ titolo: `Passi la lega a ${el.dataset.nome}?`, testo: 'Potrà annullare partite, togliere persone e chiudere le iscrizioni. Tu resti in classifica.', si: 'Passa il ruolo', no: 'Annulla',
        onSi: () => agisci(code, { azione: 'passa', id: el.dataset.id }) });
      return true;
    case 'lega-riparti': agisci(code, { azione: 'riparti' }); return true;
    case 'lega-esci':
      chiediConferma({ titolo: 'Esci dalla lega?', testo: testoEsci(cache.get(code)?.lega), si: 'Esci', no: 'Resta',
        onSi: () => agisci(code, { azione: 'esci' }).then((d) => { if (d) { dimentica(code); c.go('#/leghe'); } }) });
      return true;
    case 'lega-elimina':
      chiediConferma({ titolo: 'Elimini la lega?', testo: 'Classifica, partite e albo d’oro si cancellano per tutti. Non si torna indietro.', si: 'Elimina', no: 'Annulla',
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
  const via = 'Sparisci dalla classifica.';
  if (!l) return via;
  if (l.stato !== 'in-corso') return `${via} La lega è finita: con il codice rientri solo se riparte.`;
  if (!l.aperta) return `${via} Le iscrizioni sono chiuse: con il codice rientri solo se riaprono.`;
  if (l.durata === 'sempre') return `${via} Con il codice rientri finché le iscrizioni sono aperte: i tuoi punti li ritrovi fino a fine mese.`;
  return `${via} Con il codice rientri, con i tuoi punti, finché la lega è in corso e le iscrizioni sono aperte.`;
}

async function condividiLega(code){
  const l = cache.get(code)?.lega, url = linkLega(code);
  const text = `Entra nella lega «${l?.nome || code}» su Tavolata: ${url}`;
  try { if (navigator.share){ await navigator.share({ title: 'Tavolata', text, url }); return; } } catch (e){ if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); ctx.avviso?.('Link copiato: mandalo a chi vuoi.'); } catch { ctx.avviso?.(`Il codice della lega è ${code}.`); }
}

/** I moduli data-form="lega-…". err(testo) mostra l'errore nel modulo. Restituisce true se l'ha gestito. */
export function moduloLeghe(f, err, c){
  ctx = c;
  const tipo = f.dataset.form;
  if (tipo === 'lega-codice'){
    const code = f.elements.code.value.trim().toUpperCase();
    if (CODICE_LEGA_RE.test(code)){ cache.delete(code); c.go(`#/lega/${code}`); return true; }
    if (/[OI01]/.test(code)) err('Nei codici delle leghe non ci sono O, I, 0 e 1.');
    else err('Il codice della lega ha sei caratteri, come AB23CD.');
    return true;
  }
  if (tipo === 'lega-nuova'){
    const nome = f.elements.nome.value.trim(), nomeLega = f.elements.nomeLega.value.trim();
    if (!nomeLega){ f.elements.nomeLega.focus(); err('Dai un nome alla lega.'); return true; }
    if (!nome){ f.elements.nome.focus(); err('Scrivi il tuo nome.'); return true; }
    const giochi = [...f.querySelectorAll('input[name="giochi"]:checked:not(:disabled)')].map((x) => x.value);
    if (!giochi.length){ err('Scegli almeno un gioco.'); return true; }
    const durata = f.elements.durata.value, formato = f.elements.formato.value;
    const bt = f.querySelector('button[type="submit"]'); bt?.classList.add('carica');
    saveName(nome);
    chiama('/api/leghe', { nome, nomeLega, giochi, durata, formato })
      .then((d) => { salva(d.code, d.lega); ricorda(d.lega); c.go(`#/lega/${d.code}`); })
      .catch((e) => { bt?.classList.remove('carica'); err(e.message); });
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

// caselle del codice della lega e scelta «Una serata» (abilita i giochi di Natale)
if (typeof document !== 'undefined'){
  document.addEventListener('input', (e) => {
    const f = e.target.closest?.('[data-form="lega-codice"]');
    if (!f || e.target.name !== 'code') return;
    const v = e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6);
    if (e.target.value !== v) e.target.value = v;
    f.querySelectorAll('.casella').forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('attiva', i === Math.min(v.length, 5)); });
    const errBox = f.querySelector('.errore'); if (errBox) errBox.hidden = true;
  });
  document.addEventListener('change', (e) => {
    const f = e.target.closest?.('[data-form="lega-nuova"]');
    if (!f || e.target.name !== 'durata') return;
    const serata = e.target.value === 'serata';
    for (const x of f.querySelectorAll('.giochi-serata input')){ x.disabled = !serata; if (!serata) x.checked = false; }
  });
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
      : `<p>Non sei in nessuna lega. Creane una dalla pagina d’inizio: tocca la coppa in alto.</p>`}
    <p class="nota">Conta la partita con almeno due persone della lega, una contro l’altra.</p>`;
}
function apriFoglioLega(c){
  let d = document.getElementById('foglio-lega');
  if (!d){ d = document.createElement('dialog'); d.id = 'foglio-lega'; d.className = 'dialogo foglio foglio-lega'; d.setAttribute('aria-labelledby', 'foglio-lega-titolo'); document.body.append(d); }
  d.innerHTML = foglioLegaHTML(c.shown);
  if (!d.open){ try { d.showModal(); } catch { d.setAttribute('open', ''); } }
}
export const chiudiFoglioLega = () => { const d = document.getElementById('foglio-lega'); if (d?.open) d.close(); };

/** Nel salotto: per quale lega gioca il tavolo, e se il gioco scelto conta. '' se il tavolo non gioca per una lega. */
export function rigaLegaHTML(st){
  const l = st?.table?.lega;
  if (!l) return '';
  // senza gioco scelto non si sa ancora se conta: si dice solo per quale lega si gioca
  if (!st.table.game) return `<p class="riga-lega">${ICON.coppa}<span>Si gioca per la lega <b>${esc(l.nome)}</b></span></p>`;
  const g = gameInfo(st.table.game);
  return `<p class="riga-lega${l.conta ? '' : ' non-conta'}">${ICON.coppa}<span>${l.conta ? `Partita della lega <b>${esc(l.nome)}</b>` : `${g ? esc(g.name) : 'Questo gioco'} non conta per <b>${esc(l.nome)}</b>`}</span></p>`;
}
/** Il capotavola ha leghe su questo dispositivo? (allora nel salotto c'è il tondo «Lega»). */
export const haLeghe = () => mieLeghe().some((x) => x.stato !== 'finita');

/** A fine partita: i punti di lega di chi era al tavolo. tv: senza il collegamento alla classifica. */
export function esitoLegaHTML(st, { tv = false } = {}){
  const e = st?.table?.esitoLega;
  if (!e) return '';
  legaCambiata(e.code);
  const nome = esc(e.nome || st.table.lega?.nome || 'la lega');
  if (!e.contata){
    const perche = e.perche === 'pochi' ? 'servono due persone della lega, una contro l’altra' : e.perche === 'finita' ? 'la lega è finita' : '';
    return perche ? `<p class="esito-lega non-conta">${ICON.coppa}<span>Non conta per <b>${nome}</b>: ${perche}.</span></p>` : '';
  }
  // oltre il limite del giorno la partita vale 0: lo si dice, come nella pagina della lega
  const righe = e.righe.map((r) => `<span class="${r.id && r.id === st.me?.id ? 'io' : ''}">${esc(r.nome)} <b>${puntiTesto(r.punti)}</b>${r.oltre ? ' <small>(oltre il limite del giorno)</small>' : ''}</span>`).join('');
  return `<div class="esito-lega">${ICON.coppa}<div class="esito-lega-testo"><span class="esito-lega-nome">Lega <b>${nome}</b></span><span class="esito-lega-righe">${righe}</span></div>
    ${tv ? '' : `<a class="btn testo" href="#/lega/${e.code}" data-nav>Classifica</a>`}</div>`;
}
