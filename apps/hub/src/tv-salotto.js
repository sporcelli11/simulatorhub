// TV in attesa · la pagina del tavolo prima della partita (A13): il gioco scelto nella sua fascia, il codice e il QR per
// entrare, i tre passi per chi arriva, chi è seduto e come sta il tavolo (pronti, quanti mancano), e sul computer che
// fa da tavolo le istruzioni per duplicarlo sulla TV. Solo HTML. La chiama tvScreen (tv.js).
// Informazioni come entità (docs/gaming-hub/redesign/14-informazioni-come-entita.md): le persone sono persona() di
// dati.js (pedina, nome, segni con la parola), il gioco ha i dati della scheda del catalogo, lo stato del tavolo è
// un'etichetta di stato o la frase di quanti mancano con i posti liberi tratteggiati; ogni dato una volta sola (le
// persone che il gioco vuole sono nella fascia, chi è seduto è nell'elenco). La frase intera va al lettore di schermo.
import { gameInfo } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { esc } from './cards.js';
import { nomeRegolamento } from './regole.js';
import { ICON, LOGO } from './icons.js';
import { isReceiver, joinUrl } from './cast.js';
import { hostSito } from './indirizzo.js';
import { schermoTV } from './conto.js';   // sulla TV con il browser non si dice di trasmettere: è già la TV
import { tavoloSolo } from './net.js';
import { seated } from './store.js';
import { qrSvg, mancano as mancanoTesto } from './salotto.js';
import { emblemaHTML } from './menu.js';
import { soloVoce, datiHTML, giocatori, durata, persona, pedinaHTML, stato, dato, ritmoTavolo, coloreMembro } from './dati.js';

/** «Le mie carte»: dal computer che fa da tavolo torna al proprio telefono (mai sul ricevitore della TV). */
export const mineLink = (code) => (!isReceiver && seated(code) ? `<a class="tv-mie" href="#/t/${code}">${ICON.carte}<span>Le mie carte</span></a>` : '');

/** Lo schermo stretto in verticale: un elemento vero (non un ::before, che i lettori di schermo possono saltare),
 *  acceso solo dal CSS (trasmissione.css). La TV, larga, è come deve diventare lo schermo. */
export const giraHTML = () => `<div class="tv-gira">${ICON.tv}<p>Ruota lo schermo in orizzontale.</p></div>`;

/** Una persona al tavolo: la pedina nel colore d'arrivo (lo stesso del telefono e della partita), il nome e i segni
 *  con la parola: capotavola, computer e livello, scollegato. */
const seduto = (m, i) => `<li class="tv-seduto${m.on ? '' : ' via'}" data-k="m${m.id}">${persona({ nome: m.name, colore: coloreMembro(m, i), animale: m.animale, chiId: m.id, capo: !!m.capo, bot: m.bot || false, assente: !m.bot && !m.on })}${m.pronto && !m.capo ? stato('pronto') : ''}</li>`;
/** Chi è collegato e non ha ancora il nome (st.table.entrando): una riga tratteggiata con «Sta entrando», in diretta. */
const entrando = (n) => Array.from({ length: Math.max(0, Number(n) || 0) }, (_, j) => `<li class="tv-seduto tv-entrando" data-k="e${j}"><span class="tv-libero" aria-hidden="true">${ICON.altro}</span>${stato('sta-entrando')}</li>`).join('');

/** Tanta gente (23/12/2026): fino a FOLLA persone l'elenco sta nella colonna accanto al QR, una riga a testa. Oltre, la
 *  colonna si allungava e spingeva fuori dallo schermo il codice e il QR (da 16 persone il QR era tagliato): l'elenco
 *  passa sotto, largo quanto lo schermo, su più colonne, e codice e QR restano interi fino a 30 persone. */
export const FOLLA = 5;
/** Una persona nella folla: pedina e nome, e la spunta se è pronta. I segni con la parola (capotavola, computer,
 *  scollegato) vanno al lettore di schermo, come nell'ovale: chi dà il via è scritto accanto, chi è scollegato è spento. */
const nellaFolla = (m, i) => `<li class="tv-seduto${m.on ? '' : ' via'}" data-k="m${m.id}">${persona({ nome: m.name, colore: coloreMembro(m, i), animale: m.animale, chiId: m.id, capo: !!m.capo, bot: m.bot || false, assente: !m.bot && !m.on }, { parole: false })}${m.pronto && !m.capo ? `<span class="tv-spunta">${ICON.spunta}${soloVoce('Pronto')}</span>` : ''}</li>`;
/** Le larghezze delle lettere del codice (CODE_ALPHABET di table.js) nel carattere dei titoli, in centesimi di em con lo
 *  spazio fra le lettere, misurate nel browser. Un codice largo («WMQNA») allargherebbe la sua colonna fin sopra il QR:
 *  si scrive un po' più piccolo, quel tanto che basta a stare nei 3,66 em della colonna (35,5vw a 6,2em). */
const LARGHEZZE = { A: 82, B: 73, C: 81, D: 80, E: 61, F: 62, G: 82, H: 81, J: 64, K: 78, L: 55, M: 100, N: 83, P: 70, Q: 85, R: 76, S: 70, T: 68, U: 77, V: 81, W: 114, X: 80, Y: 76, Z: 67 };
export const misuraCodice = (code) => Math.floor(62 * Math.min(1, 366 / [...code].reduce((s, x) => s + (LARGHEZZE[x] || 82), 0))) / 10;

/** Nei giochi a coppie in quattro (backlog 3): le due coppie, ognuna nel suo riquadro, e «contro» tra le due. Sulla TV
 *  non c'è «Noi»: i nomi dicono chi gioca con chi (le pedine nel colore d'arrivo, come sul telefono). */
function coppieTV(st){
  const ms = st.table.members, cp = st.table.coppie;
  if (!cp || ms.length !== 4) return '';
  const coppia = (p) => `<ul class="membri tv-membri tv-coppia">${p.map((id) => { const i = ms.findIndex((m) => m.id === id); return i < 0 ? '' : seduto(ms[i], i); }).join('')}</ul>`;
  return `<div class="tv-coppie">${coppia(cp[0])}<p class="tv-contro">contro</p>${coppia(cp[1])}</div>`;
}

/** Un posto libero: il tondo tratteggiato con il «+», come i posti vuoti dell'ovale del telefono. */
const libero = () => `<span class="tv-libero">${ICON.piu}</span>`;

/** Come sta il tavolo (08 S12, lo stesso testo del telefono): «Pronti» se il numero va bene (chi dà il via lo dice il
 *  passo 3); altrimenti quanti mancano, con un posto tratteggiato per ognuno e il computer se il gioco lo ha; troppi:
 *  la frase corta (quanti ne vuole il gioco è nella fascia). */
function statoTavolo(id, rules, n){
  if (!rules) return '';
  const max = rules.players.allowed ? Math.max(...rules.players.allowed) : rules.players.max;
  if (seatsAllowed(rules, n)) return `<p class="tv-stato-tavolo">${stato('pronti', { voce: `Al tavolo ci sono ${n} giocatori su ${max} posti: si può cominciare.` })}</p>`;
  const t = mancanoTesto(rules, n);
  if (n > max) return `<p class="tv-stato-tavolo tv-troppi">${ICON.persone}<span aria-hidden="true">Siete troppi</span>${soloVoce(t)}</p>`;
  const ok = rules.players.allowed || Array.from({ length: max - rules.players.min + 1 }, (_, i) => rules.players.min + i);
  const k = ok.find((x) => x > n) - n;
  const pc = GAMES[id]?.bot ? `<span class="tv-etichetta">${ICON.bot}<span>o il computer</span></span>` : '';
  return `<p class="tv-stato-tavolo tv-manca">${n ? '' : soloVoce('Al tavolo non c’è ancora nessuno.')}<span class="tv-liberi" aria-hidden="true">${Array.from({ length: k }, libero).join('')}</span><span>${t}</span>${pc}</p>`;
}

/** La lega per cui gioca il tavolo: la coppa e il nome; «Non conta» se il gioco scelto non vale per la lega. */
function legaTV(st, g){
  const l = st.table.lega;
  if (!l) return '';
  const nome = esc(l.nome);
  const voce = !g ? `Questa partita vale per la lega ${l.nome}.` : l.conta ? `Partita della lega ${l.nome}` : `${g.name} non dà punti per la lega ${l.nome}.`;
  return `<p class="tv-lega"><span class="tv-lega-vista" aria-hidden="true">${ICON.coppa}<span>${nome}</span>${g && !l.conta ? stato('non-conta') : ''}</span>${soloVoce(voce)}</p>`;
}

/** I tre passi per chi arriva: icona o pedina accanto a poche parole; la frase intera va al lettore di schermo (e il
 *  codice da scrivere si legge anche sotto il primo passo: valutazione dopo l'unione, 12). Il
 *  primo ha la freccia di «entra», che punta al QR (il telefono somiglia troppo allo specchio della striscia sotto); il
 *  secondo la matita in un posto vuoto tratteggiato (valutazione 14/48: il «?» nella pedina non diceva «scrivi»). */
function passi(capo, iCapo, folla = false){
  const entrare = `<span class="tv-passo" aria-hidden="true">Inquadra il codice QR<small>oppure apri <b>${esc(hostSito())}</b> e scrivi il codice</small></span>${soloVoce(`Inquadra il codice QR oppure apri ${hostSito()} e scrivi il codice.`)}`;
  const via = capo
    ? `${pedinaHTML({ nome: capo.name, colore: coloreMembro(capo, iCapo), animale: capo.animale })}<span aria-hidden="true"><b>${esc(capo.name)}</b> dà il via</span>${soloVoce(`${capo.name} dà il via dal suo telefono.`)}`
    : `${ICON.corona}<span aria-hidden="true">Il capotavola dà il via.</span>${soloVoce('Il capotavola dà il via dal telefono')}`;
  // con tanta gente resta il passo che serve a chi non è ancora entrato; chi dà il via è accanto all'elenco (daIlVia)
  if (folla) return `<p class="tv-passi">${entrare}</p>`;
  return `<ol class="tv-passi tv-passi-lista">
          <li>${ICON.entra}${entrare}</li>
          <li><span class="tv-posto-nuovo" aria-hidden="true">${ICON.matita}</span><span>Scrivi il tuo nome</span></li>
          <li>${via}</li></ol>`;
}
/** Con tanta gente chi dà il via sta accanto allo stato del tavolo (il passo 3 non c'è). */
const daIlVia = (capo, iCapo) => (capo ? `<p class="tv-via">${pedinaHTML({ nome: capo.name, colore: coloreMembro(capo, iCapo), animale: capo.animale })}<span><b>${esc(capo.name)}</b> dà il via</span></p>` : '');

/** r: rotta { code }, st: vista della TV. → html */
export function tvSalottoHTML(r, st, { bars = '' } = {}){
  const g = gameInfo(st.table.game);
  const rules = g ? GAMES[g.id]?.rules : null;
  const ms = st.table.members;
  const solo = tavoloSolo(st);   // un tavolo da soli (G26): nessuno entra, niente codice né QR
  const iCapo = ms.findIndex((m) => m.capo), capo = ms[iCapo] || null;
  const arrivi = Math.max(0, Number(st.table.entrando) || 0);
  // la riga della lega e quella del ritmo prendono il posto di una persona; le due coppie restano sempre disegnate
  const rt = ritmoTavolo(st.table.ritmo);   // il ritmo scelto dal capotavola (backlog 28), un dato: solo «Ritmo calmo»
  const coppie = coppieTV(st);
  const folla = !coppie && ms.length + arrivi + (rt ? 1 : 0) + (st.table.lega ? 1 : 0) > FOLLA;
  // quante colonne: poche persone, righe più grandi
  const colonne = ms.length + arrivi <= 9 ? 3 : ms.length + arrivi <= 16 ? 4 : 5;
  const modo = g ? nomeRegolamento(GAMES[st.table.game]?.rules, st.table.options) : '';
  const fascia = g ? `<div class="tv-gioco-fascia" data-famiglia="${g.categoria === 'natale' ? 'natale' : g.famiglia}"><span aria-hidden="true">${emblemaHTML(g)}</span>
      <div><h2>${g.name}${modo ? ` <small>${esc(modo)}</small>` : ''}</h2>${datiHTML([giocatori(g), durata(g)], { classe: 'tv-gioco-dati', tag: 'p' })}</div></div>` : '';
  // senza gioco: chi lo sceglie (il capotavola; se non c'è ancora nessuno, il primo che entra)
  const sceglie = capo
    ? `<p class="tv-gioco">${pedinaHTML({ nome: capo.name, colore: coloreMembro(capo, iCapo), animale: capo.animale })}<span><b>${esc(capo.name)}</b> sceglie il gioco</span></p>`
    : `<p class="tv-gioco">${ICON.corona}<span>Chi entra per primo diventa capotavola e sceglie il gioco.</span></p>`;
  const elenco = folla
    ? `<ul class="membri tv-membri tv-folla-elenco tv-in-${colonne}">${ms.map(nellaFolla).join('')}${entrando(Math.min(arrivi, Math.max(0, 30 - ms.length)))}</ul>`
    : coppie || `<ul class="membri tv-membri">${ms.map(seduto).join('')}${entrando(arrivi)}</ul>`;
  const quanti = folla ? ` ${dato({ ico: 'persone', valore: String(ms.length), voce: ms.length === 1 ? 'una persona' : `${ms.length} persone` })}` : '';
  return `<div class="tv tv-salotto${folla ? ' tv-folla' : ''}">${bars}${giraHTML()}
      <div class="tv-invito">
        <p class="marchio">${LOGO}Desco</p>
        ${solo ? `<h1>Contro il computer</h1>` : `<h1>Siediti al tavolo</h1>
        <p class="tv-codice" style="--codice:${misuraCodice(r.code)}em" aria-hidden="true">${r.code}</p>${soloVoce(`Codice del tavolo: ${r.code.split('').join(' ')}`)}
        ${passi(capo, iCapo, folla)}`}
      </div>
      ${solo ? '<div class="tv-qr tv-qr-vuoto" aria-hidden="true"></div>' : `<div class="tv-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(r.code))}</div>`}
      <div class="tv-seduti">${fascia}${legaTV(st, g)}
        <h2>Al tavolo${quanti}</h2>${folla ? '' : elenco}
        ${g ? statoTavolo(g.id, rules, ms.length) + (folla ? daIlVia(capo, iCapo) : '') : sceglie}${rt ? `<p class="tv-stato-tavolo tv-ritmo">${dato(rt)}</p>` : ''}</div>${folla ? `
      ${elenco}` : ''}
      ${isReceiver ? '' : `<div class="tv-trasmetti"><div class="tv-trasmetti-cosa">${schermoTV() ? '' : `<p>${ICON.specchio}<span><b>Questo schermo mostra il tavolo:</b> trasmetti lo schermo alla TV.</span></p>`}
        <p class="tv-promessa">${ICON.carte}<span>Ognuno vede le sue carte sul telefono.</span>${soloVoce('Su questo schermo non si vedono le carte dei giocatori.')}</p></div>
        <button class="btn chiaro" type="button" data-act="come-tv">${ICON.aiuto}<span>Come si fa</span></button>
        ${document.documentElement.requestFullscreen ? `<button class="btn chiaro" type="button" data-act="pieno">${ICON['schermo-intero']}<span>Schermo intero</span></button>` : ''}${mineLink(r.code)}</div>`}
    </div>`;
}
