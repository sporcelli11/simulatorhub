// I tavoli aperti a tutti, nelle pagine di Desco (Sergio, 31/12/2026; docs/gaming-hub/stanze-pubbliche.md). Chi è
// sull'Inizio, su «Scegli il gioco» o sulla pagina di un gioco vede da solo i tavoli in cui può sedersi adesso: l'elenco
// arriva dalla Sala (/api/aperti) e cambia mentre lo si guarda. Se non ce n'è nessuno non si vede niente: nessun
// tavolo finto e nessun «0 tavoli». Il collegamento c'è solo a pagina visibile, su quelle pagine e mai sulla TV; non
// manda niente di chi guarda. Al tavolo ci si chiama come il proprio animale (services/table/src/aperti.js).
import { siApre } from '../../../services/table/src/aperti.js';
import { gameInfo } from '../../../games/catalog.js';
import { locandina } from './locandine.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { sezioneHTML } from './dati.js';
import { eProva } from './presenza.js';
import { memo } from './store.js';
import { savedAnimale, savedName } from './net.js';
import { nomeDi } from './parole-tavolo.js';
export { siApre };

export const ELENCO = Object.freeze({ battitoMs: 45_000, nascostaMs: 60_000, attese: [15_000, 60_000, 300_000] });
const VISTE = new Set(['inizio', 'gioca', 'gioco']);
/** Le pagine del menu dove i tavoli aperti si vedono. */
export const mostraAperti = (r) => r?.page === 'menu' && VISTE.has(r.view);
const CODICE = /^[A-HJ-NP-Z]{5}$/;

let elenco = [];
/** I tavoli aperti adesso, quelli in cui c'è un posto e di un gioco che questa pagina conosce. */
export const tavoliAperti = (gioco = null) => (gioco ? elenco.filter((t) => t.gioco === gioco) : elenco);
/** Quello che arriva dalla Sala, controllato: la pagina non si fida di un messaggio strano. */
export const leggiElenco = (m) => (Array.isArray(m?.tavoli) ? m.tavoli : []).filter((t) => t && CODICE.test(t.codice) && siApre(t.gioco) && gameInfo(t.gioco) && !gameInfo(t.gioco).nascosto && t.liberi > 0 && t.persone > 0);

/** attivo(): questa pagina deve vedere l'elenco? suCambio(): è arrivato un elenco diverso. → { aggiorna() } */
export function creaAperti({ attivo, suCambio, prova = eProva, doc = globalThis.document, Socket = globalThis.WebSocket, indirizzo = globalThis.location?.origin || '' }){
  let ws = null, battito = null, attesa = null, nascosta = null, cadute = 0;
  const serve = () => attivo() && doc?.visibilityState !== 'hidden';
  function metti(nuovo){
    if (JSON.stringify(nuovo) === JSON.stringify(elenco)) return;
    elenco = nuovo; suCambio();
  }
  function chiudi(){
    clearInterval(battito); clearTimeout(attesa); battito = attesa = null;
    const s = ws; ws = null;
    try { s?.close(1000); } catch { /* già chiuso */ }
    elenco = [];   // un elenco vecchio porterebbe a tavoli che non ci sono più
  }
  function apri(){
    attesa = null;
    if (ws || !serve() || typeof Socket !== 'function') return;
    let s; try { s = ws = new Socket(`${indirizzo.replace(/^http/, 'ws')}/api/aperti${prova() ? '?prova=1' : ''}`); } catch { return; }
    s.onopen = () => { if (s !== ws) return; battito = setInterval(() => { try { s.send('ping'); } catch { /* onclose */ } }, ELENCO.battitoMs); };
    s.onmessage = (e) => {
      if (s !== ws || e.data === 'pong') return;
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m?.t === 'aperti'){ cadute = 0; metti(leggiElenco(m)); }
    };
    s.onclose = () => {
      if (s !== ws) return;
      ws = null; clearInterval(battito); battito = null; metti([]);
      if (cadute < ELENCO.attese.length) attesa = setTimeout(apri, ELENCO.attese[cadute++]);
    };
  }
  function aggiorna(){ if (attivo()){ if (!attesa) apri(); } else { cadute = 0; chiudi(); } }
  doc?.addEventListener?.('visibilitychange', () => {
    clearTimeout(nascosta);
    if (doc.visibilityState === 'hidden') nascosta = setTimeout(() => { chiudi(); suCambio(); }, ELENCO.nascostaMs);
    else { cadute = 0; aggiorna(); }
  });
  return { aggiorna, chiudi };
}

/** Che cosa succede a quel tavolo, in una riga. */
export const statoAperto = (t) => (!t.gioca ? (t.persone === 1 ? 'Una persona aspetta' : `${t.persone} persone aspettano`)
  : t.persone === 1 ? 'Una persona gioca contro il computer' : `${t.persone} persone stanno giocando`);
export const postiAperto = (n) => (n === 1 ? '1 posto libero' : `${n} posti liberi`);
const riga = (t) => {
  const g = gameInfo(t.gioco);
  return `<li data-k="ta-${t.codice}"><button type="button" class="tavolo-aperto" data-act="siediti-aperto" data-id="${t.codice}" data-gioco="${t.gioco}" aria-label="${esc(`${g.name}: ${statoAperto(t)}, ${postiAperto(t.liberi)}. Siediti`)}">
    <span class="gioco-miniatura" data-gioco="${t.gioco}" aria-hidden="true">${locandina(t.gioco)}</span>
    <span class="ta-testo"><b>${esc(g.name)}</b><span>${statoAperto(t)}</span><span class="ta-posti">${ICON.persone}<span>${postiAperto(t.liberi)}</span></span></span>
    <span class="ta-siediti" aria-hidden="true">${ICON.entra}<span>Siediti</span></span></button></li>`;
};
/** Quanti se ne vedono: l'elenco è un invito, non un catalogo. */
export const IN_VISTA = 6;
/** «Tavoli aperti adesso»: vuoto se non c'è nessun tavolo. gioco: solo quelli di quel gioco (la sua pagina). */
export function apertiHTML(gioco = null){
  const l = tavoliAperti(gioco).slice(0, IN_VISTA);
  return l.length ? sezioneHTML('tavoli-aperti', 'Tavoli aperti adesso', `<ul class="tavoli-aperti">${l.map(riga).join('')}</ul>`, { classe: 'sezione-aperti' }) : '';
}

// ---------- al tavolo aperto a tutti ----------
/** Come questo telefono è arrivato a un tavolo aperto: 'elenco' (si è seduto dall'elenco), 'mio' (l'ha aperto lui). */
export const arrivoAperto = (code) => memo.get(`desco.aperto.${code}`);
export const segnaAperto = (code, come) => memo.set(`desco.aperto.${code}`, come);
/** Il nome del saluto: dall'elenco parte solo l'animale, il nome scritto su questo telefono non esce. */
export const nomeAlTavolo = (code) => {
  const come = code ? arrivoAperto(code) : null, animale = () => nomeDi(savedAnimale());
  return come === 'elenco' ? animale() : savedName() || (come === 'mio' ? animale() : '');
};

let presenti = null;   // chi c'era all'ultimo stato: { code, id: Set }
/** Che cosa è cambiato a un tavolo aperto, da dire una volta: chi è arrivato, o (al primo stato) come si gioca qui. */
export function novitaAperto(st, code){
  const t = st?.table;
  if (!t?.anonimo || !st.me) return '';
  const ora = t.members.filter((m) => !m.bot), prima = presenti?.code === code ? presenti.id : null;
  presenti = { code, id: new Set(ora.map((m) => m.id)) };
  if (!prima) return t.phase === 'partita' ? benvenuto(code) : '';
  const nuovo = ora.find((m) => m.id !== st.me.id && !prima.has(m.id));
  if (!nuovo || t.phase === 'salotto') return '';
  return t.phase === 'partita' ? `Arriva ${nuovo.name}: gioca al posto del computer.` : `Arriva ${nuovo.name}: giocherà la prossima partita.`;
}
/** Una volta per scheda e per tavolo: una pagina ricaricata non lo ripete. */
function benvenuto(code){
  const k = `desco.aperto.visto.${code}`, come = arrivoAperto(code);
  if (!come || memo.get(k)) return '';
  memo.set(k, '1');
  return come === 'mio' ? 'Il tavolo è aperto a tutti: chi arriva prende il posto del computer.' : 'Hai preso il posto del computer. La partita è già cominciata.';
}

/** I motivi pronti di «Segnala» (services/table/src/aperti.js, MOTIVI). */
export const MOTIVI_SEGNALA = Object.freeze([['fermo', 'Non gioca'], ['disturba', 'Disturba con le reazioni'], ['altro', 'Un altro motivo']]);
