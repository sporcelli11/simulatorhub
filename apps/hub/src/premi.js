// Desco · Descoin, livello con l'account e classifiche (G14, «Poi»). Tutto quello che si vede qui lo scrive il server
// (services/api/src/partite.js e progressi.js): il telefono lo legge e basta. Con gli account spenti (GET /api/stato →
// «spenti», oggi) non si vede niente: la pagina del cammino resta quella del telefono e #/classifiche dice che arrivano.
// Prove: test/hub/premi.test.mjs.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { animaleSVG } from './animali.js';
import { gameInfo } from '../../../games/catalog.js';

/** I giochi con le classifiche: quelli in cui si vince per posto o per coppia (come la serata del tavolo). */
export const GIOCHI_CLASSIFICA = Object.freeze(['briscola', 'scopa', 'scopone', 'tressette', 'rubamazzo', 'burraco', 'scala-40']);
export const VISTE_PREMI = new Set(['classifiche']);

let ridisegna = () => {};
/** main.js: come ridisegnare la schermata quando arrivano i dati. */
export const impostaRidisegno = (fn) => { ridisegna = fn; };

// ---------- dati dal server ----------
const stato = { account: undefined, progressi: undefined, classifiche: new Map(), inCorso: new Set() };
/** Per le prove: dati finti al posto della rete. */
export function _imposta({ account, progressi, classifiche } = {}){
  stato.account = account; stato.progressi = progressi; stato.classifiche = new Map(Object.entries(classifiche || {})); stato.inCorso.clear();
}

async function leggi(chiave, url, salva){
  if (stato.inCorso.has(chiave)) return;
  stato.inCorso.add(chiave);
  try {
    const r = await fetch(url, { headers: { accept: 'application/json' } });
    salva(r.status === 401 ? 'fuori' : r.ok ? await r.json() : 'errore');
  } catch { salva('errore'); }
  stato.inCorso.delete(chiave);
  ridisegna();
}
/** «accesi», «spenti» o undefined (ancora da chiedere: si chiede adesso). */
function account(){
  if (stato.account === undefined) leggi('stato', '/api/stato', (d) => { stato.account = d?.account === 'accesi' ? 'accesi' : 'spenti'; });
  return stato.account;
}
/** I progressi dell'utente entrato: oggetto, «fuori» (non è entrato), «errore» o undefined (in arrivo). */
function progressi({ forza = false } = {}){
  if (account() !== 'accesi') return undefined;
  if (stato.progressi === undefined || forza) leggi('progressi', '/api/io/progressi', (d) => { stato.progressi = d; });
  return stato.progressi;
}

// ---------- cammino ----------
/** Il riquadro dell'account nella pagina «Il tuo cammino»: Descoin e livello scritti dal server, o l'invito. */
export function riquadroCamminoHTML(){
  if (account() !== 'accesi') return '';
  const p = progressi();
  if (p === 'fuori') return `<section class="premi-invito"><p>Con l’account ricevi Descoin giocando ed entri nelle classifiche.</p></section>`;
  if (!p || p === 'errore') return '';
  return `<section class="premi-conto" aria-label="Con l’account">
    <p class="premi-descoin"><b>${p.descoin}</b> Descoin</p>
    <p class="nota">Livello ${p.livello.livello} con l’account</p>
    <p class="altri-link"><a class="link" href="#/classifiche" data-nav>${ICON.medaglia}Classifiche</a><span class="link spento">Bottega: in arrivo</span></p>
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
  return `<p class="premi-fine">Hai ricevuto <b>${u.descoin}</b> Descoin</p>`;
}

// ---------- classifiche ----------
const PERIODI = [['settimana', 'Settimana'], ['mese', 'Mese']];
const testa = (titolo) => `<header class="barra"><a class="tondo tondo-barra" href="#/cammino" data-nav aria-label="Indietro"><span class="tondo-ico">${ICON.indietro}</span></a><h1 class="barra-titolo">${titolo}</h1></header>`;

function righeHTML(d){
  if (d === 'errore') return '<p class="nota">Le classifiche non si caricano. Riprova tra poco.</p>';
  if (!d) return '<p class="nota">Un momento…</p>';
  if (!d.righe.length) return `<p class="nota">Ancora nessuno: in classifica entra chi ha fatto almeno ${d.minimo} partite.</p>`;
  return `<ol class="classifica">${d.righe.map((x) => `<li><span class="classifica-posto">${x.posto}</span>${x.animale ? animaleSVG(x.animale, { classe: 'animale classifica-animale' }) : '<span class="classifica-animale"></span>'}<span class="classifica-nome">${esc(x.nome)}${x.ospite ? ' <span class="nota">ospite</span>' : ''}</span><span class="classifica-vinte"><b>${x.vinte}</b> su ${x.partite}</span></li>`).join('')}</ol>
    <p class="nota">Partite fra persone, almeno ${d.minimo}.</p>`;
}

/** La schermata #/classifiche[/gioco[/periodo]] → { key, html }. */
export function schermoPremi(r){
  const gioco = GIOCHI_CLASSIFICA.includes(r.id) ? r.id : GIOCHI_CLASSIFICA[0];
  const periodo = r.periodo === 'mese' ? 'mese' : 'settimana';
  const key = `menu:classifiche:${gioco}:${periodo}`;
  const a = account();
  if (a !== 'accesi'){
    return { key, html: `<div class="pagina classifiche">${testa('Classifiche')}<main class="contenuto stretto"><p class="nota">${a === undefined ? 'Un momento…' : 'Le classifiche arrivano con l’account.'}</p></main></div>` };
  }
  const k = `${gioco}:${periodo}`;
  if (!stato.classifiche.has(k)) leggi(`c:${k}`, `/api/classifiche?gioco=${gioco}&periodo=${periodo}`, (d) => { stato.classifiche.set(k, d === 'fuori' ? 'errore' : d); });
  const giochi = GIOCHI_CLASSIFICA.map((id) => `<a class="chip${id === gioco ? ' scelto' : ''}" href="#/classifiche/${id}/${periodo}" data-nav${id === gioco ? ' aria-current="page"' : ''}>${esc(gameInfo(id)?.name || id)}</a>`).join('');
  const periodi = PERIODI.map(([id, nome]) => `<a class="chip${id === periodo ? ' scelto' : ''}" href="#/classifiche/${gioco}/${id}" data-nav${id === periodo ? ' aria-current="page"' : ''}>${nome}</a>`).join('');
  return { key, html: `<div class="pagina classifiche">${testa('Classifiche')}<main class="contenuto stretto">
    <nav class="chip-riga" aria-label="Gioco">${giochi}</nav><nav class="chip-riga" aria-label="Periodo">${periodi}</nav>
    ${righeHTML(stato.classifiche.get(k))}</main></div>` };
}
