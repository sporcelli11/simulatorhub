// Desco · Descoin, livello con l'account e classifiche (G14, «Poi»). Tutto quello che si vede qui lo scrive il server
// (services/api/src/partite.js e progressi.js): il telefono lo legge e basta. Con gli account spenti (GET /api/stato →
// «spenti», oggi) non si vede niente: la pagina del cammino resta quella del telefono e #/classifiche dice che arrivano.
// Prove: test/hub/premi.test.mjs.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { animaleSVG } from './animali.js';
import { gameInfo } from '../../../games/catalog.js';
import { prendiPresto } from './presto.js';

/** I giochi con le classifiche: quelli in cui si vince per posto o per coppia (come la serata del tavolo). */
export const GIOCHI_CLASSIFICA = Object.freeze(['briscola', 'scopa', 'scopone', 'tressette', 'rubamazzo', 'burraco', 'scala-40']);
export const VISTE_PREMI = new Set(['classifiche', 'sfida']);

let ridisegna = () => {};
/** main.js: come ridisegnare la schermata quando arrivano i dati. */
export const impostaRidisegno = (fn) => { ridisegna = fn; };

// ---------- dati dal server ----------
const stato = { account: undefined, turnstile: null, tavoli: 'liberi', accessi: [], progressi: undefined, classifiche: new Map(), inCorso: new Set(), pronto: null };
/** Per le prove: dati finti al posto della rete. */
export function _imposta({ account, progressi, classifiche, tavoli = 'liberi', accessi = [], turnstile = null } = {}){
  stato.account = account; stato.progressi = progressi; stato.classifiche = new Map(Object.entries(classifiche || {})); stato.inCorso.clear();
  stato.tavoli = tavoli; stato.accessi = accessi; stato.turnstile = turnstile; stato.pronto = null;
}

async function leggi(chiave, url, salva){
  if (stato.inCorso.has(chiave)) return undefined;
  stato.inCorso.add(chiave);
  try {
    const r = await (prendiPresto(chiave) || fetch(url, { headers: { accept: 'application/json' } }));   // 'stato': già partita
    salva(r.status === 401 ? 'fuori' : r.ok ? await r.json() : 'errore');
  } catch { salva('errore'); }
  stato.inCorso.delete(chiave);
  ridisegna();
}
/** GET /api/stato, una volta: account accesi o spenti, i modi di entrare, Turnstile e, con G26, chi apre i tavoli
 *  («account»: con gli amici serve un account; «liberi» o niente: come oggi). → Promise che finisce quando lo sa. */
function chiediStato(){
  if (stato.account !== undefined) return Promise.resolve(stato.account);
  stato.pronto ||= leggi('stato', '/api/stato', (d) => {
    stato.account = d?.account === 'accesi' ? 'accesi' : 'spenti';
    stato.turnstile = d?.turnstile?.chiaveSito || null;
    stato.accessi = Array.isArray(d?.accessi) ? d.accessi : [];
    stato.tavoli = stato.account === 'accesi' && d?.tavoli === 'account' ? 'account' : 'liberi';
  }).then(() => stato.account);
  return stato.pronto;
}
/** «accesi», «spenti» o undefined (ancora da chiedere: si chiede adesso). */
function account(){
  if (stato.account === undefined) chiediStato();
  return stato.account;
}
/** Per le pagine dell'account (conto.js): account accesi o spenti, la chiave del widget Turnstile (o null). */
export const statoAccount = () => account();
export const chiaveTurnstile = () => stato.turnstile;
/** Aspetta la risposta di /api/stato (per una scelta che non può indovinare: la TV con o senza abbinamento). */
export const statoPronto = () => chiediStato();
/** G26 (docs/piattaforma/10-account-e-tavoli.md): per aprire un tavolo con gli amici serve un account. Solo con gli
 *  account accesi e il server che lo dice (tavoli: 'account'); senza risposta, o con «liberi», tutto come oggi. */
export const tavoliConAccount = () => account() === 'accesi' && stato.tavoli === 'account';
/** Un modo di entrare acceso sul server (password, google, apple). Senza elenco vale la password (G27: email e
 *  password, come in ogni piattaforma). */
export const accessoAcceso = (modo) => (stato.accessi.length ? stato.accessi.includes(modo) : modo === 'password');
/** conto.js, appena sa che si è entrati: i progressi si chiedono subito, così il profilo li ha già quando si apre (prima
 *  partivano solo dopo, una domanda dopo l'altra). */
export function preparaProgressi(){
  chiediStato().then((a) => { if (a === 'accesi' && stato.progressi === undefined) progressi(); }).catch(() => {});
}
/** Dopo un'entrata o un'uscita: progressi e classifiche degli amici da chiedere di nuovo. */
export function dimenticaProgressi(){ stato.progressi = undefined; for (const k of [...stato.classifiche.keys()]) if (k.startsWith('amici:')) stato.classifiche.delete(k); }
/** I progressi dell'utente entrato: oggetto, «fuori» (non è entrato), «errore» o undefined (in arrivo). */
function progressi({ forza = false } = {}){
  if (account() !== 'accesi') return undefined;
  if (stato.progressi === undefined || forza) leggi('progressi', '/api/io/progressi', (d) => { stato.progressi = d; });
  return stato.progressi;
}

// ---------- cammino ----------
/** Il riquadro dell'account nella pagina «Il tuo cammino»: Descoin e livello scritti dal server, o l'invito. */
export function riquadroCamminoHTML({ suAccount = false } = {}){
  if (account() !== 'accesi') return '';
  const p = progressi();
  if (p === 'fuori') return `<section class="premi-invito"><p>Con l’account ricevi Descoin giocando ed entri nelle classifiche.</p>
    <p class="altri-link"><a class="link" href="#/accedi" data-nav>${ICON.account}Accedi</a></p></section>`;
  if (!p || p === 'errore') return '';
  const sf = p.sfida;
  const sfida = !sf ? '' : sf.fatta
    ? `<a class="link" href="#/sfida" data-nav>Sfida di oggi: ${sf.esito === 'vinto' ? 'vinta' : sf.esito === 'pari' ? 'parità' : 'persa'}</a>`
    : `<button class="btn" type="button" data-act="sfida-gioca" data-gioco="${esc(sf.gioco)}">Sfida del giorno: ${esc(gameInfo(sf.gioco)?.name || sf.gioco)}</button>`;
  return `<section class="premi-conto" aria-label="Con l’account">
    <p class="premi-descoin"><b>${p.descoin}</b> Descoin</p>
    <p class="nota">Livello ${p.livello.livello} con l’account</p>
    ${sfida ? `<p class="premi-sfida">${sfida}</p>` : ''}
    <p class="altri-link"><a class="link" href="#/classifiche" data-nav>${ICON.medaglia}Classifiche</a>${suAccount ? '' : '<a class="link" href="#/profilo" data-nav>Profilo</a>'}<span class="link spento">Bottega: in arrivo</span></p>
  </section>`;
}

// ---------- fine partita ----------
let ultimaFine = null;
/** A fine partita, con l'account: «Hai ricevuto N Descoin». La partita la scrive il tavolo poco dopo la fine: si
 *  chiedono i progressi dopo qualche secondo e si mostra la riga se l'ultima partita scritta è di adesso. */
export function descoinFineHTML(st, { adesso = Date.now(), attesaMs = 4000 } = {}){
  if (st?.table?.phase !== 'fine' || st.me?.seat == null || account() !== 'accesi') return '';
  const chiave = `${st.table.code}:${st.table.played}`;
  if (ultimaFine !== chiave){
    ultimaFine = chiave;
    setTimeout(() => progressi({ forza: true }), attesaMs);
    return '';
  }
  const u = stato.progressi?.ultimaPartita;
  if (!u || u.gioco !== st.table.game || adesso - Date.parse(u.finita) > 10 * 60_000) return '';
  return `<p class="premi-fine">Hai ricevuto <b>${u.descoin}</b> Descoin</p>${st.table.sfida ? '<p class="premi-fine"><a class="link" href="#/sfida" data-nav>Classifica della sfida</a></p>' : ''}`;
}

// ---------- classifiche ----------
const PERIODI = [['settimana', 'Settimana'], ['mese', 'Mese']];
const testa = (titolo) => `<header class="barra"><a class="tondo tondo-barra" href="#/cammino" data-nav aria-label="Indietro"><span class="tondo-ico">${ICON.indietro}</span></a><h1 class="barra-titolo">${titolo}</h1></header>`;

function righeHTML(d, amici = false){
  if (d === 'errore') return '<p class="nota">Non siamo riusciti a caricare le classifiche. Riprova tra poco.</p>';
  if (!d) return '<p class="nota">Un momento…</p>';
  if (!d.righe.length) return amici ? '<p class="nota">Non c’è ancora nessuno. Gioca con qualcuno e lo troverai qui.</p>' : `<p class="nota">Non c’è ancora nessuno: in classifica entra chi ha giocato almeno ${d.minimo} partite.</p>`;
  return `<ol class="classifica">${d.righe.map((x) => `<li${x.io ? ' class="io"' : ''}><span class="classifica-posto">${x.posto}</span>${x.animale ? animaleSVG(x.animale, { classe: 'animale classifica-animale' }) : '<span class="classifica-animale"></span>'}<span class="classifica-nome">${esc(x.nome)}${x.ospite ? ' <span class="nota">ospite</span>' : ''}</span><span class="classifica-vinte"><b>${x.vinte}</b> su ${x.partite}</span></li>`).join('')}</ol>
    <p class="nota">${amici ? 'Tu e chi ha giocato con te negli ultimi 90 giorni.' : `Contano solo le partite tra persone. Per entrare in classifica servono almeno ${d.minimo} partite.`}</p>`;
}

const ESITI = { vinto: 'vinta', perso: 'persa', pari: 'pari' };
/** #/sfida: la classifica della sfida di oggi. */
function schermoSfida(){
  const key = 'menu:sfida';
  if (account() !== 'accesi') return { key, html: `<div class="pagina classifiche">${testa('Sfida di oggi')}<main class="contenuto stretto"><p class="nota">La sfida del giorno si gioca con l’account.</p></main></div>` };
  if (!stato.classifiche.has('sfida')) leggi('c:sfida', '/api/sfida', (d) => { stato.classifiche.set('sfida', d === 'fuori' ? 'errore' : d); });
  const d = stato.classifiche.get('sfida');
  const corpo = d === 'errore' ? '<p class="nota">Non siamo riusciti a caricare la classifica. Riprova tra poco.</p>' : !d ? '<p class="nota">Un momento…</p>'
    : `<p class="nota">${esc(gameInfo(d.gioco)?.name || d.gioco)} contro il computer, stesse carte per tutti.</p>${!d.righe.length ? '<p class="nota">Oggi non ha ancora giocato nessuno.</p>'
      : `<ol class="classifica">${d.righe.map((x) => `<li><span class="classifica-posto">${x.posto}</span>${x.animale ? animaleSVG(x.animale, { classe: 'animale classifica-animale' }) : '<span class="classifica-animale"></span>'}<span class="classifica-nome">${esc(x.nome)}</span><span class="classifica-vinte">${ESITI[x.esito] || ''}${x.punti != null ? ` · <b>${x.punti}</b>` : ''}</span></li>`).join('')}</ol>`}`;
  return { key, html: `<div class="pagina classifiche">${testa('Sfida di oggi')}<main class="contenuto stretto">${corpo}</main></div>` };
}

/** La schermata #/classifiche[/gioco[/periodo]] → { key, html }. */
export function schermoPremi(r){
  if (r.view === 'sfida') return schermoSfida();
  const gioco = GIOCHI_CLASSIFICA.includes(r.id) ? r.id : GIOCHI_CLASSIFICA[0];
  const periodo = r.periodo === 'mese' ? 'mese' : 'settimana';
  const dentro = typeof progressi() === 'object' && progressi() !== null;
  const amici = dentro && r.chi === 'amici';
  const key = `menu:classifiche:${gioco}:${periodo}:${amici ? 'amici' : 'tutti'}`;
  const a = account();
  if (a !== 'accesi'){
    return { key, html: `<div class="pagina classifiche">${testa('Classifiche')}<main class="contenuto stretto"><p class="nota">${a === undefined ? 'Un momento…' : 'Per vedere le classifiche serve un account.'}</p></main></div>` };
  }
  const k = `${amici ? 'amici:' : ''}${gioco}:${periodo}`;
  if (!stato.classifiche.has(k)) leggi(`c:${k}`, `/api/${amici ? 'io/amici' : 'classifiche'}?gioco=${gioco}&periodo=${periodo}`, (d) => { stato.classifiche.set(k, d === 'fuori' ? 'errore' : d); });
  const coda = amici ? '/amici' : '';
  const chip = (href, nome, si) => `<a class="chip" href="${href}" data-nav${si ? ' aria-current="page"' : ''}>${nome}</a>`;
  const giochi = GIOCHI_CLASSIFICA.map((id) => chip(`#/classifiche/${id}/${periodo}${coda}`, esc(gameInfo(id)?.name || id), id === gioco)).join('');
  const periodi = PERIODI.map(([id, nome]) => chip(`#/classifiche/${gioco}/${id}${coda}`, nome, id === periodo)).join('');
  const chi = dentro ? `<nav class="chip-riga" aria-label="Chi">${chip(`#/classifiche/${gioco}/${periodo}`, 'Tutti', !amici)}${chip(`#/classifiche/${gioco}/${periodo}/amici`, 'Amici', amici)}</nav>` : '';
  return { key, html: `<div class="pagina classifiche">${testa('Classifiche')}<main class="contenuto stretto">
    ${chi}<nav class="chip-riga" aria-label="Gioco">${giochi}</nav><nav class="chip-riga" aria-label="Periodo">${periodi}</nav>
    ${righeHTML(stato.classifiche.get(k), amici)}</main></div>` };
}
