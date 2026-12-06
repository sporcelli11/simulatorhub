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
import { meseLungo, scadenza as scadenzaDi } from './formati.js';
import { dato, datiHTML, codice, soloVoce, iscritti, scadenzaLega, quandoDato, punti, stato, persona, eventoHTML, CATEGORIA_STORICO_LEGA } from './dati.js';
import { ricordo } from './store.js';
import { guestKey, savedName, saveName } from './net.js';
import { qrSvg } from './salotto.js';
import { tondoBarra, cartaGioco } from './menu.js';
import { esitoLegaTV, righeEsitoLega } from './tv.js';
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
  // fine e durata: per scrivere nell'elenco fino a quando si gioca («fino a ven 18 dic»), come in testa alla lega
  const voce = { code: l.code, nome: l.nome, pos: io?.pos ?? null, n: l.membri, stato: l.stato, giochi: l.giochi, fine: l.fine, durata: l.durata };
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
  const s = scadenzaLega(l);
  return `<p class="dati-riga lega-sotto">${conCodice ? dato(codice(l.code, { di: 'della lega' })) : ''}${dato(iscritti(l.membri))}${s ? dato(s) : stato('finita', { voce: 'Lega finita' })}</p>`;
}
/** La chiusura esatta, scritta una volta sola nella pagina della lega: decide se conta una partita finita a tarda sera.
 *  «Contano le partite finite fino alle 23:59 di venerdì 18 dicembre.» (mai «mezzanotte»). '' se la lega è finita. */
function chiusuraHTML(l){
  const s = scadenzaDi(l);
  return s ? `<p class="nota lega-chiusura">${s.mese ? `Classifica di ${s.mese}: contano` : 'Contano'} le partite finite ${s.esatta}.</p>` : '';
}
/** «Iscrizioni chiuse» (l'etichetta di stato) e la conseguenza, che resta una frase. */
const chiuseHTML = (cls = '') => `<p class="lega-chiusa${cls ? ` ${cls}` : ''}">${stato('iscrizioni-chiuse')}<span>Con il codice non entra nessuno.</span></p>`;
/** I punti di lega di una persona in una partita, una forma sola (valutazione 9): «+3 punti», «0 punti»; oltre il limite
 *  del giorno lo «0» dice perché, accanto: «0 punti · oltre il limite del giorno». */
const puntiLega = (r) => `<b>${r.punti > 0 ? '+' : ''}${r.punti}</b> ${r.punti === 1 ? 'punto' : 'punti'}${r.oltre ? '<small> · oltre il limite del giorno</small>' : ''}`;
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
export const LEGA_PUBBLICA = 'Non ha una data. Prima servono l’account, che resterà facoltativo, e regole contro chi gioca con due nomi o si accorda con l’avversario.';
function legheHTML(){
  const mie = mieLeghe();
  // ogni voce: il nome, poi gli stessi dati nello stesso ordine (posizione, iscritti, fino a quando o «Finita»), il codice
  const voce = (x) => {
    const fine = x.stato === 'finita' ? stato('finita', { voce: 'Lega finita' }) : (x.stato === 'in-corso' && scadenzaLega(x)) ? dato(scadenzaLega(x)) : '';
    const pos = x.pos ? dato({ valore: `${x.pos}° in classifica`, voce: `posizione ${x.pos} in classifica` }) : '';
    return `<li><a class="lega-voce" href="#/lega/${x.code}" data-nav>
    <span class="lega-voce-coppa" aria-hidden="true">${ICON.coppa}</span>
    <span class="lega-voce-testo"><b>${esc(x.nome)}</b><span class="dati-riga">${pos}${dato(iscritti(x.n || 1))}${fine}</span></span>
    ${dato({ ...codice(x.code, { di: 'della lega' }), classe: 'dato-codice lega-voce-codice' })}</a></li>`;
  };
  return `<div class="pagina leghe">${testa('Leghe', '#/')}
  <main class="contenuto stretto">
    <p class="intro">Una classifica solo vostra, con le partite giocate al tavolo della lega.</p>
    ${mie.length ? `<h2 class="leghe-titolo">Le tue leghe</h2><ul class="leghe-elenco">${mie.map(voce).join('')}</ul>` : ''}
    <a class="bt" href="#/leghe/nuova" data-nav>${ICON.piu}<span>Crea una lega</span></a>
    ${moduloCodice('Hai il codice di una lega?')}
    <section class="lega-pubblica" aria-labelledby="lega-pubblica-t">
      <h2 id="lega-pubblica-t">${ICON.coppa}<span>Lega Tavolata</span></h2>${stato('in-arrivo')}
      <p>${LEGA_PUBBLICA}</p>
    </section>
    <details class="leghe-come dettagli"><summary>Come funziona</summary>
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
  const scelta = (name, value, testo, { checked = false, type = 'radio', extra = '', cls = '' } = {}) => `<label class="scelta-lega"><input type="${type}" name="${name}" value="${value}" ${checked ? 'checked' : ''} ${extra}><span${cls ? ` class="${cls}"` : ''}>${testo}</span></label>`;
  // il gioco si riconosce dalla sua carta (la stessa delle leghe e del tavolo), con il nome scritto accanto
  const gioco = (id) => `${cartaGioco(gameInfo(id))}<span>${esc(nomeGioco(id))}</span>`;
  return `<div class="pagina lega-nuova">${testa('Crea una lega', '#/leghe')}
  <main class="contenuto stretto">
    <form class="modulo-lega" data-form="lega-nuova" novalidate>
      <label class="campo"><span>Nome della lega</span><input name="nomeLega" maxlength="${LEGA_LIMITI.nomeLegaMax}" placeholder="La briscola del giovedì" autocomplete="off" required></label>
      <label class="campo"><span>Il tuo nome</span><input name="nome" maxlength="${LEGA_LIMITI.nomeMax}" value="${esc(savedName() || '')}" placeholder="Il tuo nome" autocomplete="nickname" required></label>
      <fieldset class="gruppo-lega"><legend>Quanto dura</legend>
        <div class="scelte-lega">${Object.entries(DURATE).map(([k, d]) => scelta('durata', k, d.nome, { checked: k === 's2' })).join('')}</div>
        <p class="nota" data-k="nota-durata">«Sempre aperta» ha una classifica al mese.</p></fieldset>
      <fieldset class="gruppo-lega"><legend>Giochi che contano</legend>
        <div class="scelte-lega">${GIOCHI_ABILITA.map((id) => scelta('giochi', id, gioco(id), { type: 'checkbox', checked: id === 'briscola', cls: 'con-carta' })).join('')}</div>
        <div class="scelte-lega giochi-serata">${GIOCHI_SERATA.map((id) => scelta('giochi', id, gioco(id), { type: 'checkbox', extra: 'disabled', cls: 'con-carta' })).join('')}</div>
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
  const chiusa = l.tolto ? '<p class="lega-avviso">Non fai più parte di questa lega: chiedi a chi la organizza di farti rientrare.</p>'
    : !l.aperta && l.stato === 'in-corso' ? chiuseHTML() : '';
  const entra = !chiusa && l.stato === 'in-corso';
  return `<div class="pagina lega">${testa(esc(l.nome), '#/leghe')}
  <main class="contenuto stretto">
    <section class="lega-testa">${testaDati(l, { conCodice: true })}${chipGiochi(l.giochi)}
      <p class="nota">${esc(FORMATI[l.formato]?.spiega || '')}</p>${chiusuraHTML(l)}</section>
    ${chiusa}${!entra ? '' : `<form class="modulo-lega" data-form="lega-entra" data-code="${l.code}" novalidate>
      <label class="campo"><span>Il tuo nome nella lega</span><input name="nome" maxlength="${LEGA_LIMITI.nomeMax}" value="${esc(savedName() || '')}" placeholder="Il tuo nome" autocomplete="nickname" required></label>
      <button class="bt" type="submit">${ICON.entra}<span>Entra nella lega</span></button>
      <p class="nota">Il nome si vede in classifica e al tavolo, con i punti a fine partita.</p>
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
  return `<section class="lega-sezione" aria-labelledby="cl-t"><h2 id="cl-t">Classifica</h2>
    <ol class="classifica-lega">${l.classifica.map(riga).join('')}</ol>
    <p class="nota">${esc(FORMATI[l.formato]?.spiega || '')} A pari punti: più vittorie, poi meno partite giocate.</p></section>`;
}
function partiteHTML(l){
  if (!l.partite.length) return `<p class="nota lega-vuota">${l.stato === 'in-corso' ? 'Ancora nessuna partita. Tocca «Gioca per la lega» e invita gli altri al tavolo.' : 'Nessuna partita giocata.'}</p>`;
  const admin = l.io.admin && l.stato === 'in-corso';
  // il gioco (carta e nome), quando (senza icona: l'orologio è la durata), «Annullata»; chi ha giocato con i punti; chi
  // non è nella lega resta una frase, con la persona tratteggiata (ospite)
  const voce = (p) => `<li class="${p.annullata ? 'annullata' : ''}" data-k="p${p.id}">
    <span class="lp-testa">${cartaGioco(gameInfo(p.gioco))}<b>${esc(nomeGioco(p.gioco))}</b>${dato(quandoDato(p.at))}${p.annullata ? stato('annullata', { voce: 'Partita annullata' }) : ''}</span>
    <span class="lp-righe">${p.righe.map((r) => `<span class="${r.io ? 'io' : ''}">${nomeTu(r)} ${puntiLega(r)}</span>`).join('')}${p.altri ? `<small class="lp-altri">${ICON.ospite}<span>e ${p.altri === 1 ? 'un altro giocatore' : `altri ${p.altri}`} fuori lega</span></small>` : ''}</span>
    ${admin && p.corrente ? `<button class="btn testo" type="button" data-act="lega-annulla" data-id="${esc(p.id)}">${p.annullata ? 'Rimetti' : 'Annulla'}</button>` : ''}</li>`;
  return `<section class="lega-sezione" aria-labelledby="lp-t"><h2 id="lp-t">Ultime partite</h2><ul class="partite-lega">${l.partite.slice(0, 12).map(voce).join('')}</ul></section>`;
}
function alboHTML(l){
  if (!l.albo.length) return '';
  // il mese (lega sempre aperta) o l'edizione; chi ha vinto; punti e partite contate, ognuno con la sua parola
  const voce = (a) => `<li>${a.mese ? dato({ ico: 'calendario', valore: meseLungo(a.dal), classe: 'albo-quando' }) : `<span class="albo-quando">Edizione ${a.edizione}</span>`}
    <b>${nomiInFila(a.vincitori)}</b>${datiHTML([punti(a.vincitori[0]?.punti ?? 0), { valore: quanti(a.partite, 'partita', 'partite') }])}</li>`;
  return `<section class="lega-sezione" aria-labelledby="albo-t"><h2 id="albo-t">${ICON.coppa}<span>Albo d’oro</span></h2><ul class="albo-lega">${l.albo.map(voce).join('')}</ul></section>`;
}
function invitoHTML(l){
  // con le iscrizioni chiuse il codice non fa entrare nessuno (privata.js, entra()): niente invito. Chi organizza può
  // ancora riammettere chi aveva tolto (riammetti()), quindi il testo parla del codice e non di «nessuno»
  if (!l.aperta) return chiuseHTML('nota');
  return `<section class="lega-sezione lega-invito" aria-labelledby="inv-t"><h2 id="inv-t">Invita</h2>
    <p class="nota">Chi ha il codice entra con un nome. Niente account.</p>
    <div class="invito-riga"><p class="codice-grande" aria-hidden="true">${l.code}</p>${soloVoce(`Codice della lega: ${[...l.code].join(' ')}`)}<div class="qr-lega" aria-hidden="true">${qrSvg(linkLega(l.code))}</div></div>
    <button class="bt vetro" type="button" data-act="lega-condividi" data-code="${l.code}">${ICON.condividi}<span>Manda il link</span></button></section>`;
}
// Una frase per ogni «cosa» che il server scrive nello storico (packages/leghe/src/privata.js, nota()).
const STORICO = { crea: 'ha creato la lega', entra: 'entra nella lega', rientra: 'rientra nella lega', esce: 'esce dalla lega', togli: 'ha tolto', riammetti: 'ha riammesso',
  passa: 'ha passato l’organizzazione a', apri: 'ha aperto le iscrizioni', chiudi: 'ha chiuso le iscrizioni', annulla: 'ha annullato una partita:',
  ripristina: 'ha rimesso una partita:', riparte: 'ha fatto ripartire la lega:', nome: 'ha cambiato nome: prima era',
  interrompe: 'ha interrotto una partita:' };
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
    ${l.stato !== 'in-corso' ? `<button class="bt" type="button" data-act="lega-riparti">${ICON.gioca}<span>Fai ripartire la lega</span></button>` : ''}
    <button class="btn testo pericolo" type="button" data-act="lega-elimina">Elimina la lega</button></section>`;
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
    <section class="lega-testa">${testaDati(l)}${chipGiochi(l.giochi)}</section>
    ${inCorso ? `<button class="bt" type="button" data-act="lega-gioca" data-code="${l.code}">${ICON.gioca}<span>Gioca per la lega</span></button>${chiusuraHTML(l)}`
      : vinto.length ? `<p class="lega-avviso">${vinto.length > 1 ? 'Hanno' : 'Ha'} vinto ${nomiInFila(vinto)}.</p>` : ''}
    ${classificaHTML(l)}
    ${inCorso ? invitoHTML(l) : ''}
    ${partiteHTML(l)}
    ${alboHTML(l)}
    ${l.io.admin ? adminHTML(l) : `<p class="lega-organizza">${persona({ nome: l.admin, colore: coloreDi(capo?.id), capo: 'organizza' })}</p>`}
    ${storico ? `<details class="lega-storico dettagli"><summary>Che cosa è successo</summary><ul>${storico}</ul></details>` : ''}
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
  // la lega è la coppa con il nome; se conta lo dice l'etichetta di stato (il gioco è già nella barra). Il lettore di
  // schermo legge la frase intera
  if (!st.table.game) return `<p class="riga-lega">${ICON.coppa}<span>${soloVoce('Si gioca per la lega')} <b>${esc(l.nome)}</b></span></p>`;
  const g = gameInfo(st.table.game);
  const voce = l.conta ? `Partita della lega ${l.nome}: conta` : `${g ? g.name : 'Questo gioco'} non conta per ${l.nome}`;
  return `<p class="riga-lega${l.conta ? '' : ' non-conta'}">${ICON.coppa}<span aria-hidden="true"><b>${esc(l.nome)}</b></span>${stato(l.conta ? 'conta' : 'non-conta', { voce })}</p>`;
}
/** «Interrompi la partita?»: la riga sulle conseguenze (backlog 31, una riga sola). In una partita di lega che conta il
 *  tavolo manda alla lega il rapporto «interrotta» e la lega lo scrive nel suo storico (registra() in
 *  packages/leghe/src/privata.js), ma solo se la lega è ancora in corso: a lega finita non scrive niente, e la conferma
 *  non lo promette. table.lega.fine: quando la lega finisce (null per «Sempre aperta», che non finisce; manca per i
 *  tavoli entrati nella lega prima di questo campo). now: adesso (le prove lo fissano). */
export const INTERROMPI = 'La partita finisce per tutti e tornate al tavolo.';
export const INTERROMPI_LEGA = 'La partita finisce per tutti e non conta per la lega: nel suo storico resta scritto che l’hai interrotta.';
export function testoInterrompi(st, now = Date.now()){
  const l = st?.table?.lega;
  return l?.conta && !(l.fine && now >= l.fine) ? INTERROMPI_LEGA : INTERROMPI;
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
    const perche = e.perche === 'pochi' ? 'servono due persone della lega, una contro l’altra' : e.perche === 'finita' ? 'la lega è finita' : '';
    return perche ? `<p class="esito-lega non-conta">${ICON.coppa}<span>Non conta per <b>${nome}</b>: ${perche}.</span></p>` : '';
  }
  // la stessa forma della TV (valutazione 54): ognuno con la pedina e «+3 punti di lega»; oltre il limite del giorno lo
  // «0» dice perché, come nella pagina della lega. La lega è la coppa con il nome; il lettore di schermo sente «Lega …»
  return `<div class="esito-lega">${ICON.coppa}<div class="esito-lega-testo"><span class="esito-lega-nome">${soloVoce('Lega')} <b>${nome}</b></span>${righeEsitoLega(st, e, { classe: 'esito-lega-righe' })}</div>
    ${tv ? '' : `<a class="btn testo" href="#/lega/${e.code}" data-nav>Classifica</a>`}</div>`;
}
