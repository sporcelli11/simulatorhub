// Salotto · le pagine del telefono al tavolo prima e intorno alla partita, sul panno: nome, salotto («Prepara il
// tavolo» a passi per il capotavola, attesa per l'ospite), chi arriva a partita iniziata, chi aspetta di sedersi,
// tavolo non trovato. Più i pezzi in comune con la TV (elenco dei seduti, QR). Solo HTML: eventi in main.js.
// Testi: docs/gaming-hub/redesign/04-architettura-navigazione.md §3.7-3.9, §3.16, con le correzioni di 00 §5.
// Ogni fase ha un comando di almeno 44 × 44 verso «⋯» o verso l'inizio (00 §5.3, criterio A-5).
import qrcode from 'qrcode-generator';
import { giocabili } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { joinUrl } from './cast.js';
import { ricordo } from './store.js';
import { opzioniHTML, riassuntoRegole, passiHTML } from './regole.js';
import { emblemaHTML } from './menu.js';

export function qrSvg(text){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
const ruolo = (m, st) => (m.capo ? 'capotavola' : m.bot ? `computer${m.bot !== 'normale' ? ` · ${m.bot}` : ''}` : m.on ? '' : 'non collegato');
export const memberList = (st) => st.table.members.map((m, i) => `<li class="riga ${m.on ? '' : 'via'}" data-k="m${m.id}"><span class="pallino avatar g${(i % 8) + 1}" aria-hidden="true">${esc(m.name[0] || '?').toUpperCase()}</span><span class="riga-nome">${esc(m.name)}${m.id === st.me?.id ? ' (tu)' : ''}</span>
  <small class="ruolo">${ruolo(m, st)}</small>${m.id === st.me?.id ? '<button class="btn testo" type="button" data-act="cambia-nome" aria-label="Cambia il tuo nome">Cambia</button>' : ''}${m.bot && st.me?.capo && st.table.phase === 'salotto' ? `<button class="btn testo" type="button" data-act="via-bot" data-id="${m.id}" aria-label="Togli ${esc(m.name)}">Togli</button>` : ''}</li>`).join('');

/** Chi diventa capotavola se l'attuale lascia: il primo umano dopo di lui. */
export const altroCapo = (st) => st.table.members.find((m) => !m.bot && !m.capo) || null;
/** «A Scopone si gioca in 4», «da 3 a 20»: dalla frase del motore se c'è (seatsPhrase), altrimenti calcolata. */
export function siGioca(rules){
  const p = rules.players;
  if (p.allowed){ const l = p.allowed.map(String); return `in ${l.length > 1 ? `${l.slice(0, -1).join(', ')} o ${l.at(-1)}` : l[0]}`; }
  return p.min === p.max ? `in ${p.min}` : `da ${p.min} a ${p.max}`;
}
/** Quanti giocatori mancano, in parole (08 S12; la usa anche la TV in attesa). Vuoto se il numero va bene. */
export function mancano(rules, n){
  if (!rules || seatsAllowed(rules, n)) return '';
  const ok = rules.players.allowed || Array.from({ length: rules.players.max - rules.players.min + 1 }, (_, i) => rules.players.min + i);
  const prossimo = ok.find((k) => k > n);
  if (prossimo == null) return `Siete troppi: si gioca ${siGioca(rules)}`;
  return prossimo - n === 1 ? 'Serve ancora 1 giocatore' : `Servono ancora ${prossimo - n} giocatori`;
}

/** Testata del tavolo sul telefono: uscita, codice piccolo, menu «⋯». Niente TV qui (08 R1, R4). */
function testa(r){
  return `<header class="salotto-testa">
    <button class="btn icona" type="button" data-act="esci" aria-label="Lascia il tavolo">${ICON.indietro}</button>
    <p class="salotto-codice">Tavolo <b>${r.code}</b></p>
    <button class="btn icona" type="button" data-act="menu-tavolo" aria-label="Menu del tavolo">${ICON.altro}</button></header>`;
}
/** Il gioco in una riga: emblema e nome (08 R3: giocatori e durata stanno nella scheda e in «Servono ancora…»). */
const fascia = (g) => `<section class="salotto-gioco" data-famiglia="${g.categoria === 'natale' ? 'natale' : g.famiglia}">
  <span class="salotto-emblema" aria-hidden="true">${emblemaHTML(g)}</span><h1>${g.name}</h1></section>`;

/** Come si gioca: aperto la prima volta con questo gioco (04 §5.2, O3). */
const comeSiGioca = (g, ospite) => {
  const prima = !Number(ricordo.get(`tavolata.giocato.${g.id}`));
  return `<details class="pannello-tavolo come-si-gioca" data-k="come-${g.id}" ${prima ? 'open' : ''}><summary>Come si gioca a ${g.name}</summary>
    ${ospite && prima ? '<p class="nota">Mentre aspetti, ecco come si gioca.</p>' : ''}${passiHTML(g.id, 'passi passi-tavolo')}
    <button class="btn secondario" type="button" data-act="regole">${ICON.regole}Regole complete</button></details>`;
};
/** Cambia gioco (04 §3.11): Classici prima, poi Natale; segnati quelli adatti alle persone sedute. */
function cambiaGioco(g, n){
  const riga = (x) => { const ok = seatsAllowed(GAMES[x.id].rules, n);
    return `<button type="button" class="gioco-riga ${x.id === g?.id ? 'attiva' : ''}" data-act="gioco" data-id="${x.id}" aria-pressed="${x.id === g?.id}"><b>${x.name}</b><span>${ok ? '✓ Adatto a voi' : `A ${x.name} si gioca ${siGioca(GAMES[x.id].rules)}`}</span></button>`; };
  const cl = giocabili().filter((x) => x.categoria === 'classici'), na = giocabili().filter((x) => x.categoria === 'natale');
  return `<details class="pannello-tavolo cambia" data-k="cambia"><summary>Cambia gioco</summary><p class="nota">Siete ${n}: i giochi adatti sono segnati.</p>
    <h3>Classici</h3><div class="scelta-gioco">${cl.map(riga).join('')}</div><h3>Giochi di Natale</h3><div class="scelta-gioco">${na.map(riga).join('')}</div></details>`;
}

/** Il salotto sul telefono (08 S10-S14). invite: «Collega la TV» chiama l'attenzione; modo: tv · telefoni · computer
 *  (main.js lo ricava anche per chi è diventato capotavola entrando con il codice).
 *  - Con la TV: «Collega la TV» finché st.table.tv è 0, poi «TV collegata»; per invitare solo «Condividi il link»
 *    (codice e QR sono sulla TV).
 *  - Con i telefoni: codice grande, QR e «Condividi il link» insieme.
 *  - Dalla seconda partita, con la TV collegata (o senza TV): niente passi, una riga «✓ TV collegata · 4 al tavolo · Invita».
 *  Sempre: chi c'è, quanti mancano, «Aggiungi il computer», «Regole: … · Cambia» sopra «Dai il via». */
export function lobbyHTML(r, st, g, { bars = '', invite = false, modo = null } = {}){
  const capo = st.me.capo;
  const rules = g ? GAMES[g.id].rules : null;
  const n = st.table.members.length;
  const ok = rules && seatsAllowed(rules, n);
  const tvOk = (st.table.tv || 0) > 0;
  const conTv = modo === 'tv';
  const nomeCapo = st.table.members.find((m) => m.capo)?.name || 'Il capotavola';
  const riass = rules ? riassuntoRegole(rules, st.table.options) : '';
  const manca = mancano(rules, n);
  const condividi = `<button class="btn secondario" type="button" data-act="condividi" data-code="${r.code}">${ICON.condividi}Condividi il link</button>`;
  const livelli = capo && GAMES[g?.id]?.bot ? `<div class="aggiungi-computer"><span>Aggiungi il computer</span><div class="pillole">${[['facile', 'Facile'], ['normale', 'Normale'], ['bravo', 'Bravo']].map(([v, t]) => `<button type="button" class="pillola" data-act="bot" data-val="${v}">+ ${t}</button>`).join('')}</div></div>` : '';
  const seduti = `<section class="pannello-tavolo seduti"><h3>Al tavolo (${n})</h3><ul class="membri">${memberList(st)}</ul>
    ${manca ? `<p class="nota via-perche" id="via-perche">${esc(manca)}</p>` : ''}${livelli}</section>`;
  if (!capo){
    return `<div class="salotto">${bars}${testa(r)}
      ${g ? fascia(g) : '<h1>Tra poco si gioca</h1>'}
      <p class="salotto-frase" role="status">${!g ? `${esc(nomeCapo)} sceglie il gioco` : ok ? `Pronti: il via lo dà ${esc(nomeCapo)}` : `${esc(nomeCapo)} prepara il tavolo`}</p>
      ${seduti}
      ${rules ? `<p class="regole-riga">Regole: <b>${esc(riass)}</b></p>` : ''}
      ${g ? comeSiGioca(g, true) : ''}
    </div>`;
  }
  if (!g) return `<div class="salotto">${bars}${testa(r)}<h1>Scegli il gioco</h1>${cambiaGioco(g, n)}</div>`;
  // il secondo gioco salta la preparazione (S14)
  const rapido = st.table.played > 0 && (!conTv || tvOk);
  const passoTv = `<li class="passo ${tvOk ? 'fatto' : ''}" data-k="passo-tv">${tvOk ? '<h3>TV collegata</h3>'
    : `<h3>Collega la TV</h3><button class="btn grande btn-tv ${invite ? 'invito' : ''}" type="button" data-act="cast">${ICON.tv}<span>Collega</span></button>`}</li>`;
  const passoInvita = `<li class="passo ${n > 1 ? 'fatto' : ''}" data-k="passo-invita"><h3>Invita</h3>
    ${conTv ? '' : `<div class="invita-corpo"><div class="invita-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(r.code))}</div>
      <p class="invita-codice"><b>${r.code}</b><span>${location.host}</span></p></div>`}${condividi}</li>`;
  const regole = Object.keys(rules.options || {}).length
    ? `<details class="regole-partita" data-k="regole-partita"><summary>Regole: ${esc(riass)} · Cambia</summary>${opzioniHTML(rules, st.table.options, { seats: n })}</details>`
    : `<p class="regole-riga">Regole: <b>${esc(riass)}</b></p>`;
  return `<div class="salotto">${bars}${testa(r)}
    ${fascia(g)}
    ${rapido ? `<p class="riassunto-tavolo" role="status">${conTv ? '✓ TV collegata · ' : ''}${n} al tavolo · <button class="btn testo" type="button" data-act="condividi" data-code="${r.code}">Invita</button></p>`
    : `<ol class="passi-tavolo">${conTv ? passoTv : ''}${passoInvita}</ol>`}
    ${seduti}
    ${regole}
    <div class="via"><button class="btn grande" type="button" data-act="via" ${ok ? '' : 'disabled'} ${ok || !manca ? '' : 'aria-describedby="via-perche"'}>Dai il via</button></div>
    ${comeSiGioca(g, false)}
    ${cambiaGioco(g, n)}
  </div>`;
}

/** Nome (04 §3.7): chi apre il tavolo e chi entra. g: il gioco (scelto o in arrivo). */
export function nomeHTML(r, st, g, { bars = '', apre = false, error = '' } = {}){
  const capo = st.table.members.find((m) => m.capo);
  const frase = apre ? (g ? `Stai aprendo un tavolo di ${g.name}. Sarai il capotavola: scegli le regole e dai il via.` : 'Stai aprendo un tavolo. Sarai il capotavola: scegli il gioco e dai il via.')
    : capo ? (g ? `Si gioca a ${g.name} con ${esc(capo.name)}. Il nome lo vedono tutti; le tue carte le vedi solo tu.` : `${esc(capo.name)} sta scegliendo il gioco. Il nome lo vedono tutti; le tue carte le vedi solo tu.`)
      : 'Il nome lo vedono tutti; le tue carte le vedi solo tu.';
  return `<div class="salotto pagina-nome">${bars}
    <header class="salotto-testa"><a class="btn icona" href="#/" aria-label="Torna all'inizio">${ICON.indietro}</a><p class="salotto-codice">Tavolo <b>${r.code}</b>${g && !apre ? ` · ${g.name}` : ''}</p></header>
    <form class="centro-modulo" data-form="nome" novalidate>
      <h1>Come ti chiami?</h1><p>${frase}</p>
      <input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" aria-label="Il tuo nome" required>
      <button class="btn grande" type="submit">${apre ? 'Apri il tavolo' : 'Siediti'}</button>
      <p class="errore" role="alert" ${error ? '' : 'hidden'}>${esc(error)}</p></form></div>`;
}

/** Chi arriva a partita iniziata (00 §5.3, P4; 04 §3.16). nome: il nome salvato (se manca, lo si chiede qui). */
export function iniziataHTML(r, st, g, { bars = '', nome = '' } = {}){
  return `<div class="salotto pagina-attesa">${bars}
    <header class="salotto-testa"><a class="btn icona" href="#/" aria-label="Torna all'inizio">${ICON.indietro}</a><p class="salotto-codice">Tavolo <b>${r.code}</b></p></header>
    <div class="centro-modulo"><h1>Partita in corso</h1>
      <p>Al tavolo ${r.code} si gioca${g ? ` a ${g.name}` : ''}. Ti siedi appena finisce questa partita: lascia aperta questa pagina.</p>
      ${nome ? `<p class="nota chi-sei">Entrerai come <b>${esc(nome)}</b> · <button class="btn testo" type="button" data-act="cambia-nome">Cambia</button></p>` : `<form class="modulo-nome" data-form="nome" novalidate><label class="campo"><span>Intanto scrivi il tuo nome</span>
        <input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" required></label><button class="btn" type="submit">Aspetto qui</button><p class="errore" role="alert" hidden></p></form>`}
      ${g ? `<button class="btn secondario" type="button" data-act="regole">${ICON.regole}Regole di ${g.name}</button>` : ''}
      <a class="btn testo" href="#/">Torna all’inizio</a></div></div>`;
}

/** Al tavolo ma senza posto: arrivato a partita finita, si siede alla prossima (server nuovo, PL-C). */
export function aspettaHTML(r, st, g, { bars = '' } = {}){
  const capo = st.table.members.find((m) => m.capo);
  return `<div class="salotto pagina-attesa">${bars}${testa(r)}
    ${g ? fascia(g) : ''}
    <p class="salotto-frase" role="status">Aspetti di sederti: entri alla prossima partita, quando ${capo ? esc(capo.name) : 'il capotavola'} ridà le carte.</p>
    <section class="pannello-tavolo"><h3>Al tavolo (${st.table.members.length})</h3><ul class="membri">${memberList(st)}</ul></section>
    ${g ? comeSiGioca(g, true) : ''}
    <button class="btn testo esci-testo" type="button" data-act="esci">Lascia il tavolo</button></div>`;
}

/** Tavolo non trovato (04 §3.16). */
export const goneHTML = (code) => `<div class="salotto pagina-attesa"><div class="centro-modulo"><h1>Tavolo non trovato</h1>
  <p>Nessun tavolo aperto ha il codice ${code}. Controlla le lettere sulla TV: i tavoli si chiudono dopo 6 ore senza giocare.</p>
  <a class="btn" href="#/entra">Riscrivi il codice</a><a class="btn secondario" href="#/">Torna all’inizio</a></div></div>`;

