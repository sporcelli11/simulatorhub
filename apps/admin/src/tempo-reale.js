// «Adesso» e «Come va» (docs/backoffice/12-tempo-reale.md). Adesso: chi c'è sul sito in questo momento e a che cosa gioca,
// si aggiorna da sola. Come va: i numeri del periodo con un giudizio in parole; i conti e le soglie sono in
// services/sala/src/giudizio.js, qui si disegna e basta. Pensate prima per il telefono di chi amministra (411 px).
import { el, numero, testa, barraDi, righeBarre, quando } from './dom.js';
import { api, testoErrore } from './api.js';
import { gameInfo } from '../../../games/catalog.js';
import { giudica, ospitiAPartita, RIFERIMENTI } from '../../../services/sala/src/giudizio.js';

const OGNI_MS = 5000, PAUSA_MS = 10 * 60_000;
export const CHIAVE_PROVA = 'desco.prova';   // la stessa di apps/hub/src/presenza.js: la console sta sullo stesso sito
export const nomeGioco = (id) => (id ? gameInfo(id)?.name || (id === 'altro' ? 'Altro' : id) : 'Gioco non ancora scelto');
export const piu = (n, uno, tanti) => `${numero(n)} ${n === 1 ? uno : tanti}`;
const ore = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
const oreSec = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Rome' });
const giornoIt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' });
function da(ms, ora){
  const m = Math.max(0, Math.round((ora - ms) / 60_000));
  return m < 1 ? 'da meno di un minuto' : m < 60 ? `da ${m} min` : `da ${Math.floor(m / 60)} h ${m % 60} min`;
}

const virgola = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
/** «2 ospiti, 1 con account». conAccount null: non si sa. */
export const ospitiInParole = (n, conAccount = null) => `${piu(n, 'ospite', 'ospiti')}${n && conAccount != null ? `, ${conAccount === 0 ? (n === 1 ? 'senza account' : 'tutti senza account') : conAccount === n ? (n === 1 ? 'con account' : 'tutti con account') : `${numero(conAccount)} con account`}` : ''}`;

// --- Adesso ----------------------------------------------------------------------------------------------------------

const STATI = [
  { id: 'gioca', titolo: 'Stanno giocando', segno: '●' },
  { id: 'attesa', titolo: 'Sono al tavolo e non hanno ancora cominciato', segno: '○' },
  { id: 'finita', titolo: 'Hanno finito la partita', segno: '✓' },
];

export async function adesso(){
  const corpo = el('div.blocco'), stato = el('span.dal-vivo', { role: 'status' });
  let ultimo = Date.now(), timer = null, inPausa = false;

  async function leggi(){
    clearTimeout(timer);
    try {
      const r = await api('/api/admin/adesso');
      corpo.replaceChildren(...(r.accesa ? vistaAdesso(r) : [el('div.banda', { role: 'note' }, 'Il conto in tempo reale non risponde. Riprovo ogni pochi secondi.')]));
      stato.className = 'dal-vivo'; stato.textContent = `Aggiornato alle ${oreSec.format(r.ora || Date.now())}`;
    } catch (e){
      if (e.status === 401) return;
      stato.className = 'dal-vivo fermo'; stato.textContent = 'Non riesco ad aggiornare i numeri. Riprovo tra poco.';
      if (!corpo.children.length) corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e)));
    }
    timer = setTimeout(passo, OGNI_MS);
  }
  // si legge solo se qualcuno guarda: pagina in vista e toccata negli ultimi dieci minuti (così la sessione può scadere)
  function passo(){
    if (!corpo.isConnected) return smetti();
    if (document.hidden){ timer = null; return; }
    if (Date.now() - ultimo > PAUSA_MS){
      inPausa = true; timer = null;
      stato.className = 'dal-vivo fermo'; stato.textContent = 'In pausa: tocca la pagina per riprendere.';
      return;
    }
    leggi();
  }
  function tocco(){ ultimo = Date.now(); if (inPausa){ inPausa = false; leggi(); } }
  function torna(){ if (!corpo.isConnected) return smetti(); if (!document.hidden && timer === null){ ultimo = Date.now(); inPausa = false; leggi(); } }
  function smetti(){ clearTimeout(timer); document.removeEventListener('visibilitychange', torna); window.removeEventListener('pointerdown', tocco); window.removeEventListener('keydown', tocco); }

  await leggi();
  document.addEventListener('visibilitychange', torna); window.addEventListener('pointerdown', tocco); window.addEventListener('keydown', tocco);
  return el('div.blocco', {}, testa('Adesso', null, stato), corpo, nonContarmi());
}

export function vistaAdesso(r){
  const pieni = r.tavoli.filter((t) => t.persone > 0), vuoti = r.tavoli.length - pieni.length, giocano = pieni.filter((t) => t.stato === 'gioca');
  const tv = pieni.reduce((s, t) => s + t.tv, 0), g = r.oggi, tot = (k) => Object.values(g.giochi).reduce((s, x) => s + (x.soli?.[k] || 0) + (x.insieme?.[k] || 0), 0);
  const nataOggi = giornoIt.format(r.nata) === r.giorno;
  return [
    el('section.vivo', { 'aria-label': 'Persone su Desco adesso' },
      el('p.vivo-numero', {}, numero(r.persone.tutte)),
      el('p.vivo-titolo', {}, r.persone.tutte === 1 ? 'persona su Desco adesso' : 'persone su Desco adesso'),
      el('dl.vivo-parti', {},
        el('div', {}, el('dd', {}, numero(giocano.reduce((s, t) => s + t.persone, 0))), el('dt', {}, 'giocano')),
        el('div', {}, el('dd', {}, numero(r.persone.tavoli - giocano.reduce((s, t) => s + t.persone, 0))), el('dt', {}, 'al tavolo, non giocano')),
        el('div', {}, el('dd', {}, numero(r.persone.pagine)), el('dt', {}, 'guardano le pagine')),
        el('div', {}, el('dd', {}, numero(tv)), el('dt', {}, tv === 1 ? 'TV collegata' : 'TV collegate')))),
    el('section.riquadro', {}, el('h2', {}, 'A che cosa giocano'),
      pieni.length ? STATI.map((s) => gruppo(s, pieni.filter((t) => t.stato === s.id), r.ora)) : el('p.vuoto', {}, 'Adesso non c’è nessuno ai tavoli.'),
      vuoti ? el('p.nota', {}, `${vuoti === 1 ? 'C’è anche 1 tavolo rimasto senza nessuno: si chiude' : `Ci sono anche ${vuoti} tavoli rimasti senza nessuno: si chiudono`} da ${vuoti === 1 ? 'solo' : 'soli'} dopo 5 minuti.`) : null),
    el('section.riquadro', {}, el('h2', {}, nataOggi ? `Oggi, dalle ${ore.format(r.nata)}` : 'Oggi'),
      el('dl.fila-numeri', {}, [['visite', g.visite + g.invitate], ['tavoli aperti', g.aperti], ['partite cominciate', tot('cominciate')], ['partite finite', tot('finite')],
        ...(g.inviti ? [['tavoli per giocare insieme', g.inviti.tavoli], [g.inviti.ospiti === 1 ? 'ospite si è unito' : 'ospiti si sono uniti', g.inviti.ospiti]] : []),
        ...(g.pubblici?.tavoli ? [[g.pubblici.tavoli === 1 ? 'tavolo aperto a tutti' : 'tavoli aperti a tutti', g.pubblici.tavoli], [g.pubblici.conOspiti === 1 ? 'di questi ha trovato qualcuno' : 'di questi hanno trovato qualcuno', g.pubblici.conOspiti]] : [])]
        .map(([k, v]) => el('div', {}, el('dd', {}, numero(v)), el('dt', {}, k)))),
      el('h3', {}, 'Quante persone insieme, ora per ora'),
      oreDelGiorno(g.ore, Number(ore.format(r.ora).slice(0, 2)))),
    el('p.nota', {}, `Le visite e le persone che guardano le pagine si contano solo se hanno accettato le statistiche. Le persone a un tavolo si contano sempre, senza sapere chi sono. ${r.prove ? `${r.prove === 1 ? 'C’è 1 tavolo di prova che non è contato' : `Ci sono ${r.prove} tavoli di prova che non sono contati`}.` : 'Le prove automatiche non sono contate.'}`),
  ];
}
/** «Aperto a tutti: è entrata 1 persona, 1 segnalazione». a: { ora, entrati, tolti, segnalati } (services/sala). */
export const apertoInParole = (a) => [`${a.ora ? 'Aperto a tutti' : 'È stato aperto a tutti'}: ${a.entrati ? (a.entrati === 1 ? 'è entrata 1 persona' : `sono entrate ${numero(a.entrati)} persone`) : 'non è ancora entrato nessuno'}`,
  a.tolti ? (a.tolti === 1 ? '1 è stata tolta' : `${numero(a.tolti)} sono state tolte`) : null, a.segnalati ? piu(a.segnalati, 'segnalazione', 'segnalazioni') : null].filter(Boolean).join(', ');
function gruppo(s, tavoli, ora){
  if (!tavoli.length) return null;
  return el('div.gruppo-tavoli', {}, el('h3', {}, s.titolo),
    el('ul.tavoli', {}, tavoli.map((t) => el(`li.${s.id}`, {},
      el('span.tavolo-segno', { 'aria-hidden': 'true' }, s.segno),
      el('span.tavolo-gioco', {}, nomeGioco(t.gioco)),
      el('span.tavolo-tempo', {}, da(s.id === 'gioca' && t.inizio ? t.inizio : t.nato, ora)),
      el('span.tavolo-chi', {}, [piu(t.persone, 'persona', 'persone'), t.computer ? `${numero(t.computer)} computer` : null, t.tv ? `${numero(t.tv)} TV` : null].filter(Boolean).join(' · ')),
      t.aperto ? el(`span.tavolo-ospiti${t.aperto.entrati ? '' : '.nessuno'}`, {}, apertoInParole(t.aperto)) : null,
      !t.aperto && (t.amici || t.ospiti) ? el(`span.tavolo-ospiti${t.ospiti ? '' : '.nessuno'}`, {}, t.ospiti ? ospitiInParole(t.ospiti, t.ospitiAccount) : 'Nessun ospite per ora',
        t.nonSeduti ? el('span.tavolo-link', {}, t.nonSeduti === 1 ? '1 persona ha aperto il link senza sedersi' : `${numero(t.nonSeduti)} persone hanno aperto il link senza sedersi`) : null) : null))));
}
function oreDelGiorno(valori, adessoOra){
  const max = Math.max(...valori), quando = valori.indexOf(max);
  if (!max) return el('p.vuoto', {}, 'Oggi non è ancora passato nessuno.');
  return el('figure.ore', {}, el('div.ore-barre', { role: 'img', 'aria-label': `Il massimo è stato ${piu(max, 'persona', 'persone')} insieme, tra le ${quando} e le ${quando + 1}` },
    valori.map((v, i) => { const b = barraDi('span.ora', v / max, 'height'); b.title = `Alle ${i}: ${piu(v, 'persona', 'persone')}`; if (i === quando) b.classList.add('massimo'); if (i > adessoOra) b.classList.add('dopo'); return b; })),
    el('div.ore-asse', { 'aria-hidden': 'true' }, ['0', '6', '12', '18', '24'].map((x) => el('span', {}, x))),
    el('figcaption.nota', {}, `Il massimo è stato ${piu(max, 'persona', 'persone')} insieme, tra le ${quando} e le ${quando + 1}.`));
}
/** Le partite di chi amministra non devono sembrare quelle dei giocatori. Vale per questo browser. */
function nonContarmi(){
  let attivo = false; try { attivo = localStorage.getItem(CHIAVE_PROVA) === '1'; } catch { return null; }
  const c = el('input', { type: 'checkbox', checked: attivo, on: { change: () => { try { if (c.checked) localStorage.setItem(CHIAVE_PROVA, '1'); else localStorage.removeItem(CHIAVE_PROVA); } catch { /* niente memoria */ } } } });
  return el('label.riquadro.interruttore', {}, c, el('span', {}, el('strong', {}, 'Non contare le mie partite'), el('span.nota', {}, 'Vale solo per questo dispositivo e questo browser, dal prossimo tavolo che apri.')));
}

// --- Come va ---------------------------------------------------------------------------------------------------------

const ESITI = { bene: ['✓', 'Va bene'], cosi: ['~', 'Così così'], male: ['!', 'Va male'], presto: ['…', 'È presto'] };
const bollo = (esito) => el(`span.bollo.${esito}`, {}, el('span', { 'aria-hidden': 'true' }, ESITI[esito][0]), ESITI[esito][1]);
const PERIODI = [[1, 'Oggi'], [7, '7 giorni'], [30, '30 giorni']];

export async function comeVa(){
  let giorni = 7;
  const corpo = el('div.blocco'), scelte = el('div.scelte', { role: 'group', 'aria-label': 'Periodo' });
  const disegnaScelte = () => scelte.replaceChildren(...PERIODI.map(([n, t]) => el('button.btn.piccolo.secondario', { type: 'button', 'aria-pressed': String(n === giorni), on: { click: () => { giorni = n; disegnaScelte(); carica(); } } }, t)));
  async function carica(){
    const chiesti = giorni;
    try { const r = await api(`/api/admin/analisi?giorni=${chiesti}`); if (chiesti === giorni) corpo.replaceChildren(...vistaComeVa(r, chiesti)); }
    catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }
  disegnaScelte(); await carica();
  return el('div.blocco', {}, testa('Come va', null, scelte), corpo);
}

export function vistaComeVa(r, giorni){
  if (!r.accesa && !r.contatori) return [el('div.banda', { role: 'note' }, 'Adesso non riesco a leggere i conti delle partite. Riprova fra poco.')];
  const g = giudica(r, giorni), s = g.ora, p = g.puntoPeggiore;
  const vecchi = r.giorni.some((d) => d.giorno >= r.dal && d.fonte === 'contatori');
  return [
    el(`section.verdetto.${g.inBreve.esito}`, {}, bollo(g.inBreve.esito), el('p', {}, g.inBreve.testo),
      p ? el('p', {}, `Il punto in cui se ne perdono di più: ${p.nome[0].toLowerCase()}${p.nome.slice(1)} (${Math.round(p.quota * 100)}%).`) : null),
    el('div.giudizi', {}, g.frasi.map((f) => el('section.riquadro.giudizio', {},
      el('div.giudizio-testa', {}, el('h2', {}, f.titolo), bollo(f.esito)),
      el('p.giudizio-valore', {}, f.valore, el('span', {}, f.base)),
      el('p', {}, f.testo), f.confronto ? el('p.confronta', {}, f.confronto) : null,
      f.nota && f.esito !== 'presto' ? el('details', {}, el('summary', {}, 'Con che cosa lo confrontiamo'), el('p.nota', {}, f.nota, ' ', ['arrivi', 'minuti'].includes(f.id) ? el('a', { href: RIFERIMENTI.poki.url, target: '_blank', rel: 'noopener noreferrer' }, 'Fonte: Poki') : null)) : null))),
    gliOspiti(r, s),
    iPubblici(s.pubblici),
    el('section.riquadro', {}, el('h2', {}, 'Dove si fermano'),
      g.dove.some((x) => x.valore) ? righeBarre(g.dove.map((x) => ({ nome: x.nome, valore: x.valore, testo: numero(x.valore), forte: x.id === p?.id }))) : el('p.vuoto', {}, 'Nessuno si è fermato a metà in questo periodo.'),
      s.arrivi.visite ? el('p.nota', {}, `Su ${piu(s.arrivi.visite, 'visita', 'visite')}, ${numero(Math.max(0, s.arrivi.visite - s.arrivi.tavolo))} non ${s.arrivi.visite - s.arrivi.tavolo === 1 ? 'ha' : 'hanno'} aperto un tavolo.`) : null,
      vecchi ? el('p.nota', {}, `Fino al ${dataLunga(r.nata || Date.now())} contavamo solo le partite cominciate e finite: per quei giorni non sappiamo quando le persone hanno lasciato, e nel conto ci sono anche le nostre prove.`) : null),
    el('section.riquadro', {}, el('h2', {}, 'Gioco per gioco'),
      g.giochi.length ? righeBarre(g.giochi.map((x) => ({ nome: nomeGioco(x.id), quota: x.chiuse ? x.finite / x.chiuse : 0, pochi: x.pochi,
        testo: x.chiuse ? `${numero(x.finite)} finite su ${numero(x.chiuse)}` : 'in corso', sotto: [x.soli ? `${numero(x.soli)} da soli` : null, x.insieme ? `${numero(x.insieme)} insieme, in media ${virgola(x.ospiti)} ${virgola(x.ospiti) === '1' ? 'ospite' : 'ospiti'}` : null].filter(Boolean).join(' · ') }))) : el('p.vuoto', {}, 'Nessuna partita nel periodo.'),
      g.giochi.length ? el('p.nota', {}, 'La barra piena è la parte di partite finite. È grigia dove ci sono meno di 10 partite: troppo poche per dire qualcosa.') : null),
    giorni > 1 ? giornoPerGiorno(r) : null,
    el('p.nota', {}, `Una partita è «lasciata» se si interrompe o se non c’è più nessuno collegato da 5 minuti; se qualcuno torna, il conto si corregge.${s.inCorso ? ` Adesso ${s.inCorso === 1 ? 'c’è 1 partita ancora in corso, che non è contata' : `ci sono ${s.inCorso} partite ancora in corso, che non sono contate`} tra le lasciate.` : ''}`),
  ].filter(Boolean);
}
/** Chi arriva ai tavoli aperti per giocare insieme. Le partite si contano anche per i giorni passati, i tavoli no. */
function gliOspiti(r, s){
  const i = s.inviti, media = ospitiAPartita(s.insieme), aspettano = Math.max(0, i.tavoli - i.conOspiti - i.senza);
  const righe = [
    ['Tavoli aperti per giocare insieme', i.tavoli], ['Con almeno un ospite', i.conOspiti], ['Chiusi senza nessun ospite', i.senza],
    ...(aspettano ? [['Ancora aperti, senza ospiti', aspettano]] : []),
    ['Ospiti che si sono seduti', i.ospiti, i.ospiti ? `${numero(i.account)} con account, ${numero(i.ospiti - i.account)} senza` : null],
    ['Hanno aperto il link o il QR e non si sono seduti', i.nonSeduti],
  ];
  const parziale = r.ospitiDal && giornoIt.format(r.ospitiDal) >= r.dal;
  return el('section.riquadro.ospiti', {}, el('h2', {}, 'Gli ospiti'),
    el('p.ospiti-media', {}, el('strong', {}, media == null ? '–' : virgola(media)), el('span', {}, media == null ? 'Nessuna partita giocata insieme in questo periodo.' : `${virgola(media) === '1' ? 'ospite' : 'ospiti'} in media per ogni partita giocata insieme (${piu(s.insieme.cominciate, 'partita', 'partite')})`)),
    i.tavoli ? el('dl.righe-numeri', {}, righe.map(([k, v, sotto]) => el('div', {}, el('dt', {}, k, sotto ? el('span', {}, sotto) : null), el('dd', {}, numero(v))))) : el('p.vuoto', {}, 'Nessun tavolo aperto per giocare insieme da quando li contiamo.'),
    el('p.nota', {}, `L’ospite è chi si siede oltre a chi ha aperto il tavolo. Il computer non conta.${parziale ? ` I tavoli e il link si contano dal ${dataLunga(r.ospitiDal)} alle ${ore.format(r.ospitiDal)}; la media delle partite vale anche per i giorni prima.` : ''}`),
    el('a.btn.secondario.piccolo', { href: '#/tavoli' }, 'Vedi gli ospiti partita per partita'));
}

/** I tavoli aperti a tutti (docs/gaming-hub/stanze-pubbliche.md): quanti se ne aprono e quanti trovano qualcuno. È il
 *  numero che dice se la funzione serve. Con pochi tavoli non si giudica. */
export function iPubblici(p){
  const righe = [['Tavoli aperti a tutti', p.tavoli], ['Hanno trovato almeno una persona', p.conOspiti, p.tavoli >= 20 ? `${Math.round((100 * p.conOspiti) / p.tavoli)} su 100` : null], ['Non hanno trovato nessuno', Math.max(0, p.tavoli - p.conOspiti)],
    ['Persone che si sono sedute', p.entrati, p.subentri ? `${numero(p.subentri)} a partita già cominciata, al posto del computer` : null], ['Persone tolte dal tavolo', p.tolti], ['Segnalazioni', p.segnalati]];
  return el('section.riquadro.ospiti', {}, el('h2', {}, 'I tavoli aperti a tutti'),
    p.tavoli ? el('dl.righe-numeri', {}, righe.map(([k, v, sotto]) => el('div', {}, el('dt', {}, k, sotto ? el('span', {}, sotto) : null), el('dd', {}, numero(v))))) : el('p.vuoto', {}, 'In questo periodo nessuno ha aperto un tavolo a tutti.'),
    p.tavoli && p.tavoli < 20 ? el('p.nota', {}, `È presto per dire se funziona: ${p.tavoli === 1 ? 'c’è solo 1 tavolo' : `ci sono solo ${numero(p.tavoli)} tavoli`}, ne servono almeno 20.`) : null);
}

/** «Partite, una per una»: quanti ospiti c'erano in ognuna (nella pagina «Tavoli e partite»). */
export async function partiteUnaPerUna(){
  const f = { giorni: 7, chi: 'insieme' }, corpo = el('div.blocco'), scelte = el('div.scelte', { role: 'group', 'aria-label': 'Quali partite' });
  const tasto = (campo, v, t) => el('button.btn.piccolo.secondario', { type: 'button', 'aria-pressed': String(f[campo] === v), on: { click: () => { f[campo] = v; disegna(); carica(); } } }, t);
  const disegna = () => scelte.replaceChildren(tasto('chi', 'insieme', 'Giocate insieme'), tasto('chi', 'tutte', 'Tutte'), el('span.scelte-spazio'), tasto('giorni', 7, '7 giorni'), tasto('giorni', 30, '30 giorni'), tasto('giorni', 90, '90 giorni'));
  async function carica(){
    const chiesto = `${f.giorni}${f.chi}`;
    let r; try { r = await api(`/api/admin/partite-cominciate?giorni=${f.giorni}&chi=${f.chi}`); } catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); return; }
    if (chiesto !== `${f.giorni}${f.chi}`) return;
    let quante = 10;
    const mostra = () => corpo.replaceChildren(...elencoCominciate(r, quante, () => { quante += 20; mostra(); }));
    mostra();
  }
  disegna(); await carica();
  return el('section.riquadro', {}, el('h2', {}, 'Quanti ospiti in ogni partita'), scelte, corpo);
}
export function elencoCominciate(r, quante, altre){
  if (!r.accesa) return [el('div.banda', { role: 'note' }, 'Adesso non riesco a leggere l’elenco delle partite. Riprova fra poco.')];
  if (!r.partite.length) return [el('p.vuoto', {}, 'Nessuna partita in questo periodo.')];
  return [
    el('ul.tavoli', {}, r.partite.slice(0, quante).map((p) => el('li', {}, el('span.tavolo-segno', { 'aria-hidden': 'true' }, p.ospiti ? '●' : '○'),
      el('span.tavolo-gioco', {}, nomeGioco(p.gioco)), el('span.tavolo-tempo', {}, quando(p.quando)),
      el('span.tavolo-ospiti', {}, p.ospiti ? ospitiInParole(p.ospiti, p.conAccount) : 'Da solo'),
      p.computer || p.tv ? el('span.tavolo-chi', {}, [p.computer ? `${numero(p.computer)} computer` : null, p.tv ? 'con la TV' : null].filter(Boolean).join(' · ')) : null))),
    r.partite.length > quante ? el('button.btn.secondario.piccolo', { type: 'button', on: { click: altre } }, 'Mostra altre partite') : null,
    el('p.nota', {}, `${r.tante ? 'Si vedono le ultime 500 partite. ' : ''}Sono le partite cominciate, anche se non sono finite. Fino al 31 dicembre 2026 ci sono anche le nostre prove. Dove non si parla di account, non sappiamo se gli ospiti ne avevano uno.`),
  ].filter(Boolean);
}

const dataLunga = (ms) => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' }).format(ms);
function giornoPerGiorno(r){
  const righe = r.giorni.filter((d) => d.giorno >= r.dal).map((d) => {
    const t = Object.values(d.giochi).reduce((s, x) => { for (const m of ['soli', 'insieme']){ s.c += x[m]?.cominciate || 0; s.f += x[m]?.finite || 0; } return s; }, { c: 0, f: 0 });
    return { nome: `${Number(d.giorno.slice(8))}/${Number(d.giorno.slice(5, 7))}`, valore: t.c, testo: `${numero(t.c)} cominciate, ${numero(t.f)} finite` };
  }).reverse();
  return el('section.riquadro.per-giorno', {}, el('h2', {}, 'Partite, giorno per giorno'), righe.length ? righeBarre(righe) : el('p.vuoto', {}, 'Nessuna partita nel periodo.'));
}
