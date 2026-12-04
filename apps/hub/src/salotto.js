// Salotto · le pagine del telefono al tavolo prima e intorno alla partita, sul panno: nome, salotto («Prepara il
// tavolo» a passi per il capotavola, attesa per l'ospite), chi arriva a partita iniziata, chi aspetta di sedersi,
// tavolo non trovato. Più i pezzi in comune con la TV (elenco dei seduti, QR). Solo HTML: eventi in main.js.
// Testi: docs/gaming-hub/redesign/04-architettura-navigazione.md §3.7-3.9, §3.16, con le correzioni di 00 §5.
// Ogni fase ha un comando di almeno 44 × 44 verso «⋯» o verso l'inizio (00 §5.3, criterio A-5).
import qrcode from 'qrcode-generator';
import { giocabili, durataTesto } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { joinUrl, onAir } from './cast.js';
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
/** Perché «Dai il via» è spento, in parole (04 §3.8). */
function perche(g, rules, n){
  const allowed = rules.players.allowed || null, max = allowed ? Math.max(...allowed) : rules.players.max;
  const ora = n === 1 ? 'ora ci sei solo tu' : `ora siete ${n}`;
  const cosa = n > max ? 'Qualcuno deve lasciare il tavolo, oppure cambiate gioco.' : GAMES[g.id].bot ? 'Aggiungi il computer o aspetta gli altri.' : 'Aspetta gli altri.';
  return `A ${g.name} si gioca ${siGioca(rules)}: ${ora}. ${cosa}`;
}

/** Testata del tavolo sul telefono: uscita, codice, TV, menu «⋯». */
function testa(r){
  const air = onAir(r.code);
  return `<header class="salotto-testa">
    <button class="btn icona" type="button" data-act="esci" aria-label="Lascia il tavolo">${ICON.indietro}</button>
    <p class="salotto-codice">Tavolo <b>${r.code}</b></p>
    <button class="tel-tv ${air ? 'acceso' : ''}" type="button" data-act="${air ? 'ferma-tv' : 'cast'}" aria-label="${air ? 'In onda sulla TV: tocca per fermare' : 'Trasmetti sulla TV'}">${ICON.tv}<span>${air ? 'In onda' : 'TV'}</span></button>
    <button class="btn icona" type="button" data-act="menu-tavolo" aria-label="Menu del tavolo">${ICON.altro}</button></header>`;
}
/** Fascia del gioco: emblema, nome, giocatori e durata. */
const fascia = (g, rules) => `<section class="salotto-gioco" data-famiglia="${g.categoria === 'natale' ? 'natale' : g.famiglia}">
  <span class="salotto-emblema" aria-hidden="true">${emblemaHTML(g)}</span>
  <div><h1>${g.name}</h1><p class="salotto-dati">${rules ? siGioca(rules).replace(/^in /, 'In ').replace(/^da /, 'Da ') : g.giocatori} · ${durataTesto(g, true)}</p></div></section>`;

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

/** Il salotto sul telefono. bars: avvisi già pronti; invite: il pulsante TV chiama l'attenzione; modo: tv · telefoni · computer
 *  (08 §3; senza modo, per chi è diventato capotavola entrando con il codice, come con la TV). */
export function lobbyHTML(r, st, g, { bars = '', invite = false, modo = null } = {}){
  const capo = st.me.capo;
  const rules = g ? GAMES[g.id].rules : null;
  const n = st.table.members.length;
  const ok = rules && seatsAllowed(rules, n);
  const air = onAir(r.code);
  const conTv = modo !== 'telefoni' && modo !== 'computer';
  const nomeCapo = st.table.members.find((m) => m.capo)?.name || 'Il capotavola';
  const riass = rules ? riassuntoRegole(rules, st.table.options) : '';
  const seduti = `<h3>Al tavolo (${n})</h3><ul class="membri">${memberList(st)}</ul>`;
  const qr = `<div class="invita-corpo"><div class="invita-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(r.code))}</div>
    <p>Fagli inquadrare questo QR, oppure aprono <b>${location.host}</b> e scrivono <b>${r.code}</b>.</p></div>`;
  const condividi = `<button class="btn secondario" type="button" data-act="condividi" data-code="${r.code}">${ICON.condividi}Condividi il link</button>`;
  if (!capo){
    const pronti = ok ? `Siete pronti: aspettate il via di ${esc(nomeCapo)}.` : `${esc(nomeCapo)} sta preparando il tavolo: si comincia quando dà il via.`;
    return `<div class="salotto">${bars}${testa(r)}
      ${g ? fascia(g, rules) : '<h1>Tra poco si gioca</h1>'}
      <p class="salotto-frase" role="status">${g ? pronti : `${esc(nomeCapo)} sta scegliendo il gioco.`}</p>
      <section class="pannello-tavolo">${seduti}</section>
      ${rules ? `<section class="pannello-tavolo"><h3>Regole della partita</h3><p>${riass === 'classiche' ? 'Classiche.' : `${esc(riass)}.`}</p></section>` : ''}
      ${g ? comeSiGioca(g, true) : ''}
      <button class="btn testo esci-testo" type="button" data-act="esci">Lascia il tavolo</button>
    </div>`;
  }
  const livelli = GAMES[g?.id]?.bot ? `<div class="aggiungi-computer"><span>Aggiungi il computer</span><div class="pillole">${[['facile', 'Facile'], ['normale', 'Normale'], ['bravo', 'Bravo']].map(([v, t]) => `<button type="button" class="pillola" data-act="bot" data-val="${v}">+ ${t}</button>`).join('')}</div></div>` : '';
  const passoTv = `<li class="passo ${air ? 'fatto' : ''}"><h3>Trasmetti sulla TV</h3>
    ${air ? `<div class="in-onda" role="status"><span class="spia" aria-hidden="true"></span><span>In onda sulla TV: il tavolo è lì, le tue carte qui.</span><button class="btn testo" type="button" data-act="ferma-tv">Ferma</button></div>`
    : `<button class="btn grande btn-tv ${invite ? 'invito' : ''}" type="button" data-act="cast">${ICON.tv}<span>Trasmetti sulla TV</span></button><p class="nota">La TV diventa il tavolo. Le tue carte restano su questo telefono.</p>`}</li>`;
  const passoAltri = `<li class="passo ${n > 1 ? 'fatto' : ''}"><h3>Fai sedere gli altri</h3>
    ${conTv ? `<p>Inquadrano il QR sulla TV, oppure aprono <b>${location.host}</b> e scrivono <b>${r.code}</b>.</p>
      <details class="mostra-qr" data-k="mostra-qr"><summary>Mostra il QR qui</summary>${qr}</details>` : qr}
    ${condividi}${seduti}${livelli}</li>`;
  const passoRegole = rules ? `<li class="passo"><h3>Regole della partita</h3>
    <p>${riass === 'classiche' ? 'Classiche.' : `${esc(riass)}.`}</p>
    ${Object.keys(rules.options || {}).length ? `<details class="regole-partita" data-k="regole-partita"><summary>Cambia</summary>${opzioniHTML(rules, st.table.options, { seats: n })}</details>` : ''}</li>` : '';
  return `<div class="salotto">${bars}${testa(r)}
    ${g ? fascia(g, rules) : '<h1>Scegli il gioco</h1>'}
    ${g ? `<section class="prepara"><h2>Prepara il tavolo</h2><ol class="passi-tavolo">${conTv ? passoTv : ''}${passoAltri}${passoRegole}</ol></section>
      <div class="via"><button class="btn grande" type="button" data-act="via" ${ok ? '' : 'disabled'} ${ok ? '' : 'aria-describedby="via-perche"'}>Dai il via</button>
      ${ok ? '' : `<p class="nota via-perche" id="via-perche">${esc(perche(g, rules, n))}</p>`}</div>
      ${comeSiGioca(g, false)}` : ''}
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
    ${g ? fascia(g, GAMES[g.id]?.rules) : ''}
    <p class="salotto-frase" role="status">Aspetti di sederti: entri alla prossima partita, quando ${capo ? esc(capo.name) : 'il capotavola'} ridà le carte.</p>
    <section class="pannello-tavolo"><h3>Al tavolo (${st.table.members.length})</h3><ul class="membri">${memberList(st)}</ul></section>
    ${g ? comeSiGioca(g, true) : ''}
    <button class="btn testo esci-testo" type="button" data-act="esci">Lascia il tavolo</button></div>`;
}

/** Tavolo non trovato (04 §3.16). */
export const goneHTML = (code) => `<div class="salotto pagina-attesa"><div class="centro-modulo"><h1>Tavolo non trovato</h1>
  <p>Nessun tavolo aperto ha il codice ${code}. Controlla le lettere sulla TV: i tavoli si chiudono dopo 6 ore senza giocare.</p>
  <a class="btn" href="#/entra">Riscrivi il codice</a><a class="btn secondario" href="#/">Torna all’inizio</a></div></div>`;

