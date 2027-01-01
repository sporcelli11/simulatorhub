// Le sezioni della console. «attiva: false» = arriva con una fase successiva (docs/backoffice/01-analisi-e-piano.md
// §5): si vede nella barra, spenta, con il numero della fase, e non apre niente.
import { el, svg, numero, quando, tabella, conferma, avviso, testa, righeBarre } from './dom.js';
import { adesso, comeVa, nomeGioco, partiteUnaPerUna } from './tempo-reale.js';
import { api, aggiungiPasskey, scarica, testoErrore } from './api.js';

export const SEZIONI = [
  { id: 'adesso', titolo: 'Adesso', segno: '●', attiva: true, disegna: adesso,
    operazioni: [{ testo: 'Chi sta giocando adesso' }, { testo: 'Non contare le mie partite' }] },
  { id: 'analisi', titolo: 'Come va', segno: '✓', attiva: true, disegna: comeVa,
    operazioni: [{ testo: 'Partite finite e lasciate' }, { testo: 'Dove si fermano le persone' }] },
  { id: 'panoramica', titolo: 'Panoramica', segno: '◆', attiva: true, disegna: panoramica },
  { id: 'statistiche', titolo: 'Statistiche', segno: '▤', attiva: true, disegna: statistiche,
    operazioni: [{ testo: 'Scarica le statistiche (CSV)' }, { testo: 'Campagne e provenienza' }, { testo: 'Account attivi e ritorno' }] },
  { id: 'giochi', titolo: 'Giochi', segno: '♠', attiva: true, disegna: giochi,
    operazioni: [{ testo: 'Metti in pausa un gioco' }, { testo: 'Nascondi un gioco' }, { testo: 'Cambia nome o frase di un gioco' }] },
  { id: 'account', titolo: 'Account', segno: '☺', attiva: true, disegna: account,
    operazioni: [{ testo: 'Cerca un account' }, { testo: 'Età, sesso, nazionalità e città' }, { testo: 'Sospendi un account' }, { testo: 'Scarica i dati di un account' }, { testo: 'Cancella un account' }, { testo: 'Scarica gli account (CSV)' }] },
  { id: 'tavoli', titolo: 'Tavoli e partite', segno: '▣', attiva: true, disegna: tavoli,
    operazioni: [{ testo: 'Tavoli aperti adesso' }, { testo: 'Chiudi un tavolo' }, { testo: 'Scarica le partite (CSV)' }] },
  { id: 'impostazioni', titolo: 'Impostazioni', segno: '⚙', attiva: true, disegna: impostazioniSito,
    operazioni: [{ testo: 'Metti il sito in manutenzione' }, { testo: 'Scrivi un avviso sul sito' }, { testo: 'Chiudi le registrazioni' }, { testo: 'Stato dei servizi' }] },
  { id: 'errori', titolo: 'Errori', segno: '!', attiva: true, disegna: errori,
    operazioni: [{ testo: 'Errori del server' }, { testo: 'Errori nelle pagine' }, { testo: 'Richieste lente' }] },
  { id: 'opinioni', titolo: 'Opinioni', segno: '✎', attiva: true, disegna: opinioni,
    operazioni: [{ testo: 'Com’è andata la partita' }, { testo: 'Che cosa migliorerebbero' }, { testo: 'Scarica le opinioni (CSV)' }] },
  { id: 'contenuti', titolo: 'Contenuti', segno: '▧', attiva: true, disegna: contenuti,
    operazioni: [{ testo: 'Annuncio nella pagina d’inizio' }, { testo: 'Carica un’immagine' }, { testo: 'Libreria delle immagini' }] },
  { id: 'monetizzazione', titolo: 'Valute e negozio', segno: '◎', attiva: true, disegna: valute,
    operazioni: [{ testo: 'Descoin in circolo' }, { testo: 'Livelli e traguardi' }, { testo: 'Prodotti e diritti' }] },
  { id: 'registro', titolo: 'Registro', segno: '≡', attiva: true, disegna: registro,
    operazioni: [{ testo: 'Scarica il registro (CSV)' }, { testo: 'Accessi rifiutati' }] },
  { id: 'sicurezza', titolo: 'Sicurezza', segno: '⚿', attiva: true, disegna: sicurezza,
    operazioni: [{ testo: 'Aggiungi una passkey' }, { testo: 'Chiudi gli altri accessi' }, { testo: 'Togli una passkey' }] },
];
export const sezione = (id) => SEZIONI.find((s) => s.id === id && s.attiva);

const tessera = (titolo, valore, righe = []) => el('div.tessera', {}, el('span.tessera-titolo', {}, titolo), el('span.tessera-valore', {}, numero(valore)),
  righe.length ? el('dl.tessera-righe', {}, righe.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, numero(v))])) : null);

// --- Panoramica ----------------------------------------------------------------------------------------------------

async function panoramica(){
  const p = await api('/api/admin/panoramica');
  return el('div.blocco', {},
    testa('Panoramica', 'Numeri letti adesso dal database.'),
    el('div.tessere', {},
      tessera('Account', p.utenti.totali, [['confermati', p.utenti.confermati], ['nuovi oggi', p.utenti.nuovi1], ['nuovi in 7 giorni', p.utenti.nuovi7], ['nuovi in 30 giorni', p.utenti.nuovi30]]),
      tessera('Partite scritte', p.partite.totali, [['ultime 24 ore', p.partite.ultime1], ['ultimi 7 giorni', p.partite.ultime7], ['ultimi 30 giorni', p.partite.ultime30]])),
    el('section.riquadro', {}, el('h2', {}, 'Giochi negli ultimi 30 giorni'),
      barre(p.giochi), el('p.nota', {}, p.note.partite)),
    el('section.riquadro', {}, el('h2', {}, 'Sicurezza degli account, ultimi 7 giorni'),
      tabella([{ titolo: 'Evento', valore: (r) => r.kind.replace(/_/g, ' ') }, { titolo: 'Quante volte', valore: (r) => numero(r.n), classe: 'num' }], p.sicurezza, { vuota: 'Nessun evento.' })),
    el('p.nota', {}, 'Visite, tavoli, partite cominciate e abbandonate, account attivi e ritorno sono in ', el('a', { href: '#/statistiche' }, 'Statistiche'), '.'));
}

/** Barre orizzontali: una per gioco, con partite, posti medi e minuti medi. */
function barre(giochi){
  if (!giochi.length) return el('p.vuoto', {}, 'Nessuna partita scritta negli ultimi 30 giorni.');
  return el('figure.grafico', {},
    righeBarre(giochi.map((g) => ({ nome: g.name, valore: g.partite, testo: numero(g.partite) }))),
    tabella([
      { titolo: 'Gioco', valore: (g) => g.name },
      { titolo: 'Partite', valore: (g) => numero(g.partite), classe: 'num' },
      { titolo: 'Posti in media', valore: (g) => String(g.posti).replace('.', ','), classe: 'num' },
      { titolo: 'Minuti in media', valore: (g) => String(g.minuti).replace('.', ','), classe: 'num' },
    ], giochi));
}

// --- Statistiche -----------------------------------------------------------------------------------------------------

const PERCHE_SPENTI = {
  token: 'I contatori del sito non sono ancora collegati alla console: manca il token di Cloudflare. Qui sotto ci sono solo i numeri del database.',
  'token-rifiutato': 'Cloudflare ha rifiutato il token delle statistiche: va rifatto con il permesso «Account Analytics: Read». Qui sotto ci sono solo i numeri del database.',
  vuoto: 'Il sito non ha ancora contato nessuna visita.',
  ambiente: 'In questo ambiente i contatori del sito non ci sono (solo in produzione e nello staging).',
  errore: 'Adesso non riesco a leggere i contatori del sito da Cloudflare. Riprova fra poco.',
};
const NOMI_FONTI = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube', whatsapp: 'WhatsApp', telegram: 'Telegram',
  google: 'Google', qr: 'QR', email: 'Email', altro: 'Altro', invito: 'Invito a un tavolo', diretto: 'Diretto (senza link)' };
const NOMI_DISPOSITIVI = { telefono: 'Telefono', tablet: 'Tablet', computer: 'Computer', tv: 'TV', 'non noto': 'Non rilevato' };
const NOMI_MODI = { 'da-soli': 'da solo', tv: 'con la TV', telefoni: 'solo telefoni', amici: 'amici', computer: 'contro il computer' };
const percento = (a, b) => (b > 0 ? `${Math.round((100 * a) / b)}%` : '–');

/** «+12% sul periodo prima», «uguale», «prima: 0» */
function confronto(ora, prima){
  if (prima == null) return null;
  if (!prima) return el('span.confronto', {}, ora ? 'prima: 0' : 'uguale');
  const d = Math.round(((ora - prima) / prima) * 100);
  return el(`span.confronto.${d > 0 ? 'su' : d < 0 ? 'giu' : 'pari'}`, { title: `Periodo precedente: ${numero(prima)}` }, d === 0 ? 'uguale' : `${d > 0 ? '+' : ''}${d}% rispetto al periodo precedente`);
}
const tesseraC = (titolo, valore, prima, righe = []) => {
  const t = tessera(titolo, valore, righe);
  const c = confronto(valore, prima);
  if (c) t.insertBefore(c, t.children[2] || null);
  return t;
};

/** Linee per giorno. serie: [{ nome, classe, valori: [n…] }]; giorni: ['AAAA-MM-GG'…] */
function linee(giorni, serie, etichetta){
  // sul telefono il disegno è stretto, così le scritte restano grandi come nel resto della pagina
  const larg = window.innerWidth < 700 ? 350 : 760, alt = 220, sx = 44, dx = 12, su = 12, giu = 28;
  const max = Math.max(1, ...serie.flatMap((s) => s.valori));
  const passo = (larg - sx - dx) / Math.max(1, giorni.length - 1);
  const x = (i) => sx + i * passo, y = (v) => su + (alt - su - giu) * (1 - v / max);
  const tacche = [0, Math.round(max / 2), max];
  const ogni = Math.max(1, Math.ceil(giorni.length / (larg < 700 ? 4 : 8)));
  const dataBreve = (g) => `${Number(g.slice(8))}/${Number(g.slice(5, 7))}`;
  return el('figure.grafico', {},
    svg('svg', { viewBox: `0 0 ${larg} ${alt}`, role: 'img', 'aria-label': etichetta },
      tacche.map((t) => svg('g', {}, svg('line', { x1: sx, x2: larg - dx, y1: y(t), y2: y(t), class: 'g-griglia' }),
        svg('text', { x: sx - 8, y: y(t), 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'g-valore' }, numero(t)))),
      giorni.map((g, i) => ((i % ogni === 0 && giorni.length - 1 - i >= ogni * 0.8) || i === giorni.length - 1) ? svg('text', { x: x(i), y: alt - 8, 'text-anchor': i === giorni.length - 1 ? 'end' : i === 0 ? 'start' : 'middle', class: 'g-valore' }, dataBreve(g)) : null),
      serie.map((s) => svg('g', { class: s.classe },
        svg('polyline', { points: s.valori.map((v, i) => `${x(i)},${y(v)}`).join(' '), class: 'g-linea' }),
        s.valori.map((v, i) => svg('circle', { cx: x(i), cy: y(v), r: giorni.length > 40 ? 2 : 3.5, class: 'g-punto' }, svg('title', {}, `${dataBreve(giorni[i])}: ${numero(v)} ${s.nome.toLowerCase()}`)))))),
    el('figcaption.legenda', {}, serie.map((s) => el(`span.voce-legenda.${s.classe}`, {}, s.nome))));
}

/** Barre orizzontali semplici: righe [{ nome, valore, titolo? }] */
function barreSemplici(righe, vuota){
  if (!righe.length) return el('p.vuoto', {}, vuota);
  const tot = righe.reduce((s, r) => s + r.valore, 0);
  return righeBarre(righe.map((r) => ({ ...r, testo: `${numero(r.valore)} · ${percento(r.valore, tot)}` })));
}

async function statistiche(){
  let giorni = Number(new URLSearchParams(location.hash.split('?')[1] || '').get('giorni')) || 30;
  const corpo = el('div.blocco');
  const scelte = el('div.scelte', { role: 'group', 'aria-label': 'Periodo' });
  const csvMenu = el('select.campo', { 'aria-label': 'Scarica CSV', on: { change: (e) => {
    const t = e.target.value; e.target.value = '';
    if (t) scarica(`/api/admin/statistiche?giorni=${giorni}&formato=csv&tabella=${t}`, `${t}-${giorni}g.csv`).catch((er) => avviso(testoErrore(er), 'errore'));
  } } }, el('option', { value: '' }, 'Scarica CSV…'), el('option', { value: 'giorni' }, 'Giorno per giorno'), el('option', { value: 'campagne' }, 'Campagne'),
    el('option', { value: 'giochi' }, 'Giochi e modi'), el('option', { value: 'partite' }, 'Partite scritte per gioco'));
  const disegnaScelte = () => scelte.replaceChildren(...[7, 30, 90].map((n) => el('button.btn.piccolo.secondario', { type: 'button', 'aria-pressed': String(n === giorni), on: { click: () => { giorni = n; disegnaScelte(); carica(); } } }, `${n} giorni`)));
  disegnaScelte();

  async function carica(){
    corpo.replaceChildren(el('p.carica', {}, 'Leggo i numeri…'));
    try {
      const r = await api(`/api/admin/statistiche?giorni=${giorni}`);
      corpo.replaceChildren(...vista(r));
    } catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }

  function vista({ contatori: c, database: d }){
    const parti = [];
    if (!c.acceso) parti.push(el('div.banda', { role: 'note' }, PERCHE_SPENTI[c.motivo] || PERCHE_SPENTI.errore));
    if (c.acceso){
      const abbandonate = Math.max(0, c.totali.partita - c.totali.fine), abbPrima = Math.max(0, c.precedenti.partita - c.precedenti.fine);
      parti.push(el('div.tessere', {},
        tesseraC('Visite', c.totali.visita, c.precedenti.visita, [['arrivate con un invito', c.arrivi.filter((a) => a.arrivo === 'invito').reduce((s, a) => s + a.visite, 0)]]),
        tesseraC('Tavoli aperti', c.totali.tavolo, c.precedenti.tavolo, [['tavoli per 100 visite', c.totali.visita ? Math.round((100 * c.totali.tavolo) / c.totali.visita) : null]]),
        tesseraC('Partite cominciate', c.totali.partita, c.precedenti.partita, [['finite', c.totali.fine], ['abbandonate', abbandonate], ['abbandonate nel periodo precedente', abbPrima]]),
        tesseraC('Registrazioni', c.totali.registrazione, c.precedenti.registrazione, [['email confermate', c.totali.conferma]])));
      parti.push(el('section.riquadro', {}, el('h2', {}, 'Giorno per giorno'),
        linee(c.giorni.map((g) => g.giorno), [
          { nome: 'Visite', classe: 's1', valori: c.giorni.map((g) => g.visita) },
          { nome: 'Partite cominciate', classe: 's2', valori: c.giorni.map((g) => g.partita) },
          { nome: 'Partite finite', classe: 's3', valori: c.giorni.map((g) => g.fine) },
        ], 'Visite e partite per giorno'),
        el('p.nota', {}, 'Le visite e la loro provenienza contano solo chi ha toccato «Accetta» nel banner «Cookie e statistiche»; tavoli e partite contano tutti, senza dati personali. Giorni in ora UTC (in Italia, d’inverno, un’ora in più). «Abbandonate» sono le partite cominciate e non finite: una partita lasciata a metà o ancora in corso.')));
      parti.push(el('div.due', {},
        el('section.riquadro', {}, el('h2', {}, 'Da dove arrivano le visite'),
          barreSemplici(c.fonti.map((f) => ({ nome: NOMI_FONTI[f.fonte] || f.fonte, valore: f.visite })), 'Nessuna visita nel periodo.')),
        el('section.riquadro', {}, el('h2', {}, 'Dispositivi'),
          barreSemplici(c.dispositivi.filter((x) => x.visite > 0).map((x) => ({ nome: NOMI_DISPOSITIVI[x.dispositivo] || x.dispositivo, valore: x.visite })), 'Ancora nessuna visita con il dispositivo.'),
          el('p.nota', {}, 'Dal tipo di browser, senza salvarlo. Le visite contate prima del 20/12 sono «Non rilevato».'))));
      parti.push(el('section.riquadro', {}, el('h2', {}, 'Campagne: dalla visita alla partita'),
        tabella([
          { titolo: 'Fonte', valore: (r) => NOMI_FONTI[r.fonte] || r.fonte || '–' },
          { titolo: 'Campagna', valore: (r) => r.campagna || '–' },
          { titolo: 'Visite', valore: (r) => numero(r.visita), classe: 'num' },
          { titolo: 'Tavoli', valore: (r) => numero(r.tavolo), classe: 'num' },
          { titolo: 'Partite', valore: (r) => numero(r.partita), classe: 'num' },
          { titolo: 'Visita → prima partita', valore: (r) => percento(r.prime, r.visita), classe: 'num' },
          { titolo: 'Finite', valore: (r) => percento(r.fine, r.partita), classe: 'num' },
        ], c.campagne.filter((r) => r.visita || r.tavolo || r.partita), { vuota: 'Nessuna campagna nel periodo.' }),
        el('p.nota', {}, '«Visita → prima partita»: quante visite arrivano almeno a una partita (la prima partita del primo tavolo aperto dalla pagina).')));
      parti.push(el('section.riquadro', {}, el('h2', {}, 'Giochi e modi'),
        tabella([
          { titolo: 'Gioco', valore: (r) => r.gioco || '–' },
          { titolo: 'Modo', valore: (r) => NOMI_MODI[r.modo] || r.modo || '–' },
          { titolo: 'Cominciate', valore: (r) => numero(r.partita), classe: 'num' },
          { titolo: 'Finite', valore: (r) => `${numero(r.fine)} (${percento(r.fine, r.partita)})`, classe: 'num' },
          { titolo: 'Persone per partita', valore: (r) => (r.partita ? String(Math.round((10 * r.persone) / r.partita) / 10).replace('.', ',') : '–'), classe: 'num' },
          { titolo: 'Computer per partita', valore: (r) => (r.partita ? String(Math.round((10 * r.computer) / r.partita) / 10).replace('.', ',') : '–'), classe: 'num' },
        ], c.giochi, { vuota: 'Nessuna partita nel periodo.' })));
    }
    if (!d) parti.push(el('div.banda', { role: 'note' }, 'Adesso non riesco a leggere il database.'));
    else {
      const rit = (n) => d.ritorno.find((x) => x.dopo === n);
      parti.push(el('h2.titolo-parte', {}, 'Account'));
      parti.push(el('div.tessere', {},
        tessera('Account attivi oggi', d.attivi.oggi, [['negli ultimi 7 giorni', d.attivi.settimana], ['negli ultimi 30 giorni', d.attivi.mese]]),
        tesseraC(`Attivi nei ${giorni} giorni`, d.totali.attivi, d.precedenti.attivi),
        tesseraC('Account nuovi', d.totali.registrati, d.precedenti.registrati, [['con l’email confermata', d.totali.confermati]]),
        el('div.tessera', {}, el('span.tessera-titolo', {}, 'Ritorno'),
          el('dl.tessera-righe.larghe', {}, [1, 7, 30].flatMap((n) => { const x = rit(n); return [el('dt', {}, `dopo ${n} ${n === 1 ? 'giorno' : 'giorni'}`), el('dd', { title: x ? `${x.tornati} su ${x.coorte}` : '' }, x?.coorte ? `${percento(x.tornati, x.coorte)} di ${numero(x.coorte)}` : '–')]; })),
          el('span.nota', {}, 'Account creati negli ultimi 90 giorni e tornati attivi esattamente dopo quel numero di giorni.'))));
      parti.push(el('section.riquadro', {}, el('h2', {}, 'Account e partite scritte, giorno per giorno'),
        linee(d.giorni.map((g) => g.giorno), [
          { nome: 'Account attivi', classe: 's1', valori: d.giorni.map((g) => g.attivi) },
          { nome: 'Account nuovi', classe: 's2', valori: d.giorni.map((g) => g.registrati) },
          { nome: 'Partite scritte', classe: 's3', valori: d.giorni.map((g) => g.partite) },
        ], 'Account e partite per giorno'),
        el('p.nota', {}, 'Un account è attivo in un giorno se apre Desco con l’accesso fatto o gioca una partita. I giorni di uso si contano dal 20/12/2026.')));
      parti.push(el('section.riquadro', {}, el('h2', {}, 'Partite scritte per gioco'),
        tabella([
          { titolo: 'Gioco', valore: (g) => g.nome },
          { titolo: 'Partite', valore: (g) => numero(g.partite), classe: 'num' },
          { titolo: 'Con almeno un account', valore: (g) => numero(g.conAccount), classe: 'num' },
          { titolo: 'Posti in media', valore: (g) => String(g.posti).replace('.', ','), classe: 'num' },
          { titolo: 'Minuti in media', valore: (g) => String(g.minuti).replace('.', ','), classe: 'num' },
        ], d.giochi, { vuota: 'Nessuna partita scritta nel periodo.' }),
        el('p.nota', {}, `Il tavolo scrive solo le partite con almeno un account confermato.${c.acceso ? ' Tutte le partite, anche le altre, sono in «Giochi e modi» qui sopra.' : ''}`)));
    }
    parti.push(el('p.nota', {}, 'Gli ospiti non si contano come persone (scelta del 19/12): ci sono solo nelle visite, se accettano il banner, e nelle partite cominciate e finite, senza sapere chi sono.'));
    return parti;
  }

  carica();
  return el('div.blocco', {},
    testa('Statistiche', 'Contatori del sito senza dati personali e numeri del database.', scelte, csvMenu),
    corpo);
}

// --- Giochi -----------------------------------------------------------------------------------------------------------

const STATI_GIOCO = [['acceso', 'Acceso'], ['nascosto', 'Nascosto'], ['pausa', 'In pausa']];
const ETICHETTE_GIOCO = [['', 'Nessuna'], ['nuovo', 'Nuovo'], ['consigliato', 'Consigliato'], ['stagione', 'Di stagione']];
const SPIEGA_STATO = {
  acceso: 'Si vede nel catalogo e si gioca.',
  nascosto: 'Non si vede nel catalogo. I tavoli aperti e i link continuano.',
  pausa: 'Non si vede e non si comincia nessuna partita nuova. Le partite in corso finiscono.',
};

async function giochi(){
  const corpo = el('div');
  let elenco = [];
  const cambia = async (g, cambio, messaggio) => {
    try {
      await api(`/api/admin/giochi/${encodeURIComponent(g.id)}`, { metodo: 'PATCH', corpo: cambio });
      avviso(messaggio);
    } catch (e){ avviso(testoErrore(e), 'errore'); }
    await carica();
  };
  async function scegliStato(g, nuovo, select){
    if (nuovo === g.stato) return;
    const nome = g.nome || g.codice.nome;
    if (nuovo === 'pausa'){
      const ok = await conferma({ titolo: `Vuoi mettere in pausa ${nome}?`, testo: `${SPIEGA_STATO.pausa} Lo riaccendi quando vuoi.`, azione: 'Metti in pausa' });
      if (!ok){ select.value = g.stato; return; }
    }
    await cambia(g, { stato: nuovo }, nuovo === 'acceso' ? `${nome} è di nuovo acceso.` : nuovo === 'pausa' ? `${nome} è in pausa.` : `${nome} è nascosto.`);
  }
  function modifica(g){
    const nome = el('input.campo', { type: 'text', maxLength: 40, value: g.nome || g.codice.nome });
    const frase = el('textarea.campo.area', { maxLength: 200, rows: 3 }, g.frase || g.codice.frase);
    const ordine = el('input.campo', { type: 'number', min: 1, max: 999, value: g.ordine ?? g.codice.ordine });
    const salva = el('button.btn', { type: 'button' }, 'Salva');
    const no = el('button.btn.secondario', { type: 'button' }, 'Annulla');
    const torna = el('button.btn.secondario', { type: 'button' }, 'Torna come nel codice');
    const d = el('dialog.dialogo', {}, el('h2', {}, `Cambia ${g.codice.nome}`),
      el('label.etichetta', {}, 'Nome', nome), el('p.nota', {}, `Nel codice: ${g.codice.nome}`),
      el('label.etichetta', {}, 'Frase del catalogo', frase), el('p.nota', {}, 'Si scrive con «si» o un ruolo: «Ognuno ha 3 carte».'),
      el('label.etichetta', {}, `Posto nello scaffale ${g.scaffale}`, ordine), el('p.nota', {}, `Nel codice: ${g.codice.ordine}. Numeri più bassi vengono prima.`),
      el('div.azioni', {}, torna, no, salva));
    const chiudi = () => { d.close(); d.remove(); };
    no.addEventListener('click', chiudi);
    d.addEventListener('cancel', (e) => { e.preventDefault(); chiudi(); });
    salva.addEventListener('click', async () => {
      const n = Number(ordine.value);
      if (!nome.value.trim() || !frase.value.trim() || !Number.isInteger(n) || n < 1 || n > 999){ avviso('Controlla nome, frase e posto: nessuno può restare vuoto.', 'errore'); return; }
      chiudi();
      await cambia(g, { nome: nome.value.trim(), frase: frase.value.trim(), ordine: n }, 'Salvato. Sul sito si vede entro un minuto.');
    });
    torna.addEventListener('click', async () => { chiudi(); await cambia(g, { nome: null, frase: null, ordine: null }, 'Tornato come nel codice.'); });
    document.body.append(d);
    d.showModal();
    nome.focus();
  }
  async function carica(){
    try { elenco = (await api('/api/admin/giochi')).giochi; }
    catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); return; }
    const SCAFFALI_ORDINE = ['classici', 'natale', 'tavolo'];
    const pronti = elenco.filter((g) => g.prontoNelCodice)
      .sort((a, b) => SCAFFALI_ORDINE.indexOf(a.categoria) - SCAFFALI_ORDINE.indexOf(b.categoria) || (a.ordine ?? a.codice.ordine) - (b.ordine ?? b.codice.ordine));
    const spenti = pronti.filter((g) => g.stato !== 'acceso').length;
    corpo.replaceChildren(
      el('div.tessere', {},
        tessera('Giochi', pronti.length, [['accesi', pronti.length - spenti], ['nascosti o in pausa', spenti]]),
        tessera('Partite scritte in 30 giorni', pronti.reduce((s, g) => s + g.partite30, 0))),
      el('section.riquadro', {},
        tabella([
          { titolo: 'Gioco', valore: (g) => el('div', {}, el('strong', {}, g.nome || g.codice.nome), g.nome ? el('div.tenue', {}, `nel codice: ${g.codice.nome}`) : null, g.frase ? el('div.tenue', {}, 'frase cambiata') : null) },
          { titolo: 'Scaffale', valore: (g) => g.scaffale },
          { titolo: 'Posto', valore: (g) => numero(g.ordine ?? g.codice.ordine), classe: 'num' },
          { titolo: 'Stato', valore: (g) => { const sel = el('select.campo', { 'aria-label': `Stato di ${g.codice.nome}`, title: SPIEGA_STATO[g.stato] }, STATI_GIOCO.map(([v, t]) => el('option', { value: v, selected: v === g.stato }, t))); sel.addEventListener('change', () => scegliStato(g, sel.value, sel)); return sel; } },
          { titolo: 'Etichetta', valore: (g) => { const sel = el('select.campo', { 'aria-label': `Etichetta di ${g.codice.nome}` }, ETICHETTE_GIOCO.map(([v, t]) => el('option', { value: v, selected: v === (g.etichetta || '') }, t))); sel.addEventListener('change', () => cambia(g, { etichetta: sel.value || null }, 'Etichetta salvata.')); return sel; } },
          { titolo: 'Partite (30 g)', valore: (g) => numero(g.partite30), classe: 'num' },
          { titolo: 'Minuti medi', valore: (g) => (g.minuti30 == null ? '–' : String(g.minuti30).replace('.', ',')), classe: 'num' },
          { titolo: '', valore: (g) => el('button.btn.piccolo.secondario', { type: 'button', on: { click: () => modifica(g) } }, 'Cambia') },
        ], pronti, { vuota: 'Nessun gioco.' }),
        el('p.nota', {}, 'Acceso: ', SPIEGA_STATO.acceso, ' Nascosto: ', SPIEGA_STATO.nascosto, ' In pausa: ', SPIEGA_STATO.pausa, ' I cambi arrivano sul sito entro un minuto. Regole, varianti e disegni restano nel codice.')));
  }
  await carica();
  return el('div.blocco', {}, testa('Giochi', 'Che cosa si vede nel catalogo di Desco e che cosa si gioca.'), corpo);
}

// --- Account ---------------------------------------------------------------------------------------------------------

const FILTRI_ACCOUNT = [['tutti', 'Tutti'], ['nuovi', 'Nuovi in 7 giorni'], ['da-confermare', 'Email da confermare'], ['sospesi', 'Sospesi']];
const NOMI_CONSENSI = { privacy: 'Informativa', termini: 'Termini', marketing: 'Novità per email' };
const NOMI_MODI_ACCESSO = { credential: 'password', google: 'Google', microsoft: 'Microsoft', apple: 'Apple' };
const NOMI_DATI = { nome: 'nome', cognome: 'cognome', nascita: 'data di nascita', sesso: 'sesso', nazionalita: 'nazionalità', citta: 'città' };
const NOMI_SESSO = { maschio: 'Maschio', femmina: 'Femmina', non_dichiarato: 'Preferisce non dichiararlo' };
const nomeIntero = (u) => (u.cognome ? [u.battesimo, u.cognome].filter(Boolean).join(' ') : '');
const nomePaese = (c) => { try { return new Intl.DisplayNames('it', { type: 'region' }).of(c); } catch { return c; } };
/** «1980-05-14» → «14 maggio 1980 (46 anni)». */
function nascitaInParole(d){
  const [a, m, g] = d.split('-').map(Number), oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const [oa, om, og] = oggi.split('-').map(Number);
  return `${new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`))} (${oa - a - (om < m || (om === m && og < g) ? 1 : 0)} anni)`;
}
/** I totali della registrazione, senza nomi: età, sesso, nazionalità, città (le prime 10). */
function chiSono(r){
  const parte = (titolo, righe) => el('div', {}, el('h3', {}, titolo), righe.length ? righeBarre(righe.map(([nome, n]) => ({ nome, testo: numero(n), valore: n }))) : el('p.tenue', {}, 'Nessun dato.'));
  const altre = r.citta.slice(10).reduce((s, x) => s + x.n, 0);
  return el('section.riquadro', {}, el('h2', {}, 'Chi sono, senza nomi'),
    el('p.nota', {}, r.completi === r.account ? 'Tutti gli account hanno i dati completi.' : `Account con i dati completi: ${numero(r.completi)} su ${numero(r.account)}. Gli altri non hanno finito di scriverli.`),
    el('div.due.chi-sono', {},
      parte('Età', r.eta.filter((x) => x.n).map((x) => [x.a ? `${x.da}-${x.a} anni` : `Da ${x.da} anni in su`, x.n])),
      parte('Sesso', r.sesso.map((x) => [NOMI_SESSO[x.voce] || x.voce, x.n])),
      parte('Nazionalità', r.nazionalita.map((x) => [nomePaese(x.voce), x.n])),
      parte('Città', [...r.citta.slice(0, 10).map((x) => [x.voce, x.n]), ...(altre ? [['Altre città', altre]] : [])])),
    el('p.nota', {}, 'Nell’informativa diciamo che sesso, nazionalità e città servono solo per statistiche senza nomi: per questo qui ci sono i totali.'));
}
const ESITI = { vinto: 'vinta', perso: 'persa', pari: 'pari' };
const giornoBreve = (v) => (v ? new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(v)) : '–');

async function account(){
  const filtri = { q: '', filtro: 'tutti', pagina: 1 };
  const corpo = el('div'), tessere = el('div.tessere');
  const qs = (extra = {}) => new URLSearchParams(Object.entries({ ...filtri, ...extra }).filter(([, v]) => v !== '' && v != null)).toString();
  let attesa;
  const cerca = el('input.campo', { type: 'search', placeholder: 'Nome, cognome o email', 'aria-label': 'Cerca un account',
    on: { input: (e) => { clearTimeout(attesa); attesa = setTimeout(() => { filtri.q = e.target.value.trim(); filtri.pagina = 1; carica(); }, 300); } } });
  const filtro = el('select.campo', { 'aria-label': 'Quali account', on: { change: (e) => { filtri.filtro = e.target.value; filtri.pagina = 1; carica(); } } },
    FILTRI_ACCOUNT.map(([v, t]) => el('option', { value: v }, t)));

  async function carica(){
    try {
      const r = await api(`/api/admin/utenti?${qs()}`);
      tessere.replaceChildren(tessera('Account', r.totali.tutti, [['email da confermare', r.totali.daConfermare], ['sospesi', r.totali.sospesi]]));
      corpo.replaceChildren(
        tabella([
          { titolo: 'Account', valore: (u) => el('div', {}, el('strong', {}, nomeIntero(u) || u.nome || u.battesimo || '–'), el('div.tenue', {}, u.email),
            u.nome && u.cognome ? el('div.tenue', {}, `Al tavolo: ${u.nome}`) : null, u.cognome ? null : el('div.tenue', {}, 'Non ha completato i dati')) },
          { titolo: 'Registrato', valore: (u) => giornoBreve(u.registrato) },
          { titolo: 'Email', valore: (u) => (u.confermato ? 'confermata' : el('span.stato.rifiutato', {}, 'da confermare')) },
          { titolo: 'Ultimo giorno', valore: (u) => giornoBreve(u.ultimoGiorno) },
          { titolo: 'Partite', valore: (u) => numero(u.partite), classe: 'num' },
          { titolo: 'Stato', valore: (u) => (u.sospeso ? el('span.stato.errore', {}, 'sospeso') : el('span.stato.ok', {}, 'attivo')) },
          { titolo: '', valore: (u) => el('button.btn.piccolo.secondario', { type: 'button', on: { click: () => scheda(u.id) } }, 'Apri') },
        ], r.utenti, { carte: true, vuota: filtri.q ? 'Nessun account con questa ricerca.' : 'Nessun account.' }),
        el('div.pagine', {},
          el('button.btn.secondario.piccolo', { type: 'button', disabled: filtri.pagina <= 1, on: { click: () => { filtri.pagina--; carica(); } } }, 'Indietro'),
          el('span', {}, `Pagina ${filtri.pagina}`),
          el('button.btn.secondario.piccolo', { type: 'button', disabled: !r.altre, on: { click: () => { filtri.pagina++; carica(); } } }, 'Avanti')));
    } catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }

  async function scheda(id){
    let u;
    try { u = await api(`/api/admin/utenti/${encodeURIComponent(id)}`); } catch (e){ avviso(testoErrore(e), 'errore'); return; }
    const d = el('dialog.dialogo.largo', { 'aria-label': 'Scheda dell’account' });
    const chiudi = () => { d.close(); d.remove(); };
    const dopo = async (messaggio) => { avviso(messaggio); chiudi(); await carica(); };
    const fai = async (f) => { try { await f(); } catch (e){ avviso(testoErrore(e), 'errore'); } };
    const riga = (k, v) => el('div.coppia', {}, el('span.tenue', {}, k), el('span', {}, v));
    const azioni = el('div.azioni',
      {},
      el('button.btn.secondario', { type: 'button', on: { click: () => fai(async () => {
        const dati = await api(`/api/admin/utenti/${encodeURIComponent(id)}/dati`);
        const url = URL.createObjectURL(new Blob([JSON.stringify(dati, null, 2)], { type: 'application/json' }));
        const a = el('a', { href: url, download: `desco-dati-${id.slice(0, 8)}.json` }); document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        avviso('Dati scaricati.');
      }) } }, 'Scarica i dati'),
      el('button.btn.secondario', { type: 'button', disabled: !u.sessioni.attive, on: { click: () => fai(async () => {
        if (!(await conferma({ titolo: 'Vuoi far uscire questo account da tutti i dispositivi?', testo: 'Il giocatore rientra con la sua password o con Google o Apple.', azione: 'Fai uscire', pericolo: false }))) return;
        await api(`/api/admin/utenti/${encodeURIComponent(id)}/esci`, { metodo: 'POST', corpo: {} });
        await dopo('Fatto: l’account è uscito da tutti i dispositivi.');
      }) } }, 'Fai uscire'),
      u.sospeso
        ? el('button.btn', { type: 'button', on: { click: () => fai(async () => {
          await api(`/api/admin/utenti/${encodeURIComponent(id)}/riattiva`, { metodo: 'POST', corpo: {} });
          await dopo('Account riattivato.');
        }) } }, 'Riattiva')
        : el('button.btn.pericolo', { type: 'button', on: { click: () => sospendiConMotivo(u, dopo, fai) } }, 'Sospendi'),
      el('button.btn.pericolo', { type: 'button', on: { click: () => fai(async () => {
        if (!(await conferma({ titolo: 'Vuoi cancellare questo account?', testo: 'Si cancellano l’account, il profilo, i progressi e i Descoin. Le partite restano senza il nome. Non si torna indietro.', azione: 'Cancella', scrivi: u.email }))) return;
        await api(`/api/admin/utenti/${encodeURIComponent(id)}`, { metodo: 'DELETE', corpo: { conferma: u.email } });
        await dopo('Account cancellato.');
      }) } }, 'Cancella'),
      el('button.btn.secondario', { type: 'button', on: { click: chiudi } }, 'Chiudi'));
    d.append(
      el('h2', {}, nomeIntero(u) || u.profilo?.nome || 'Account senza profilo'),
      el('p.tenue', {}, u.email),
      u.sospeso ? el('p.banda', {}, `Sospeso ${quando(u.sospeso)}${u.motivo ? `: ${u.motivo}` : ''}.`) : '',
      el('div.griglia-due', {},
        el('div', {},
          riga('Nome', u.battesimo || 'non indicato'),
          riga('Cognome', u.cognome || 'non indicato'),
          riga('Data di nascita', u.nascita ? nascitaInParole(u.nascita) : 'non indicata'),
          u.mancano.length ? riga('Dati che mancano', u.mancano.map((k) => NOMI_DATI[k]).join(', ')) : null,
          riga('Nome al tavolo', u.profilo?.nome || '–'),
          riga('Registrato', quando(u.registrato)),
          riga('Email', u.confermato ? 'confermata' : 'da confermare'),
          riga('Entra con', u.modi.map((m) => NOMI_MODI_ACCESSO[m] || m).join(', ') || '–'),
          riga('Dispositivi collegati', numero(u.sessioni.attive)),
          riga('Livello e Descoin', u.progressi ? `${numero(u.progressi.xp)} punti esperienza · ${numero(u.progressi.descoin)} Descoin` : '–'),
          riga('Ruoli', u.ruoli.join(', ') || 'giocatore'),
          riga('Codice', u.id)),
        el('div', {},
          el('h3', {}, 'Consensi'),
          u.consensi.length ? u.consensi.map((x) => riga(`${NOMI_CONSENSI[x.tipo] || x.tipo} (${x.versione})`, x.ritirato ? `ritirato ${giornoBreve(x.ritirato)}` : `dato ${giornoBreve(x.dato)}`)) : el('p.tenue', {}, 'Nessuno.'))),
      el('h3', {}, 'Giochi'),
      tabella([
        { titolo: 'Gioco', valore: (s) => s.nome }, { titolo: 'Giocate', valore: (s) => numero(s.giocate), classe: 'num' },
        { titolo: 'Vinte', valore: (s) => numero(s.vinte), classe: 'num' }, { titolo: 'Ultima', valore: (s) => giornoBreve(s.ultima) },
      ], u.statistiche, { vuota: 'Nessuna partita scritta.' }),
      el('h3', {}, 'Ultime partite'),
      tabella([
        { titolo: 'Quando', valore: (p) => quando(p.finita) }, { titolo: 'Gioco', valore: (p) => p.nome },
        { titolo: 'Posti', valore: (p) => numero(p.posti), classe: 'num' }, { titolo: 'Esito', valore: (p) => ESITI[p.esito] || '–' },
      ], u.partite, { vuota: 'Nessuna.' }),
      el('h3', {}, 'Eventi di sicurezza'),
      tabella([{ titolo: 'Quando', valore: (e) => quando(e.quando) }, { titolo: 'Evento', valore: (e) => e.tipo.replace(/_/g, ' ') }], u.eventi, { vuota: 'Nessuno.' }),
      azioni);
    d.addEventListener('cancel', (e) => { e.preventDefault(); chiudi(); });
    document.body.append(d);
    d.showModal();
  }

  function sospendiConMotivo(u, dopo, fai){
    const motivo = el('input.campo', { type: 'text', maxLength: 200, placeholder: 'Per esempio: nomi offensivi al tavolo' });
    const si = el('button.btn.pericolo', { type: 'button' }, 'Sospendi');
    const no = el('button.btn.secondario', { type: 'button' }, 'Annulla');
    const d = el('dialog.dialogo', {}, el('h2', {}, 'Vuoi sospendere questo account?'),
      el('p', {}, 'Il giocatore esce da tutti i dispositivi e non può più entrare finché non lo riattivi. I suoi dati restano.'),
      el('label.etichetta', {}, 'Motivo (lo vedi solo tu)', motivo), el('div.azioni', {}, no, si));
    const chiudi = () => { d.close(); d.remove(); };
    no.addEventListener('click', chiudi);
    d.addEventListener('cancel', (e) => { e.preventDefault(); chiudi(); });
    si.addEventListener('click', () => fai(async () => {
      if (!motivo.value.trim()){ avviso('Scrivi il motivo.', 'errore'); return; }
      await api(`/api/admin/utenti/${encodeURIComponent(u.id)}/sospendi`, { metodo: 'POST', corpo: { motivo: motivo.value.trim() } });
      chiudi();
      await dopo('Account sospeso.');
    }));
    document.body.append(d);
    d.showModal();
    motivo.focus();
  }

  const numeri = el('div');
  await Promise.all([carica(), api('/api/admin/anagrafiche').then((r) => numeri.replaceChildren(chiSono(r)), (e) => numeri.replaceChildren(el('p.errore-riga', {}, testoErrore(e))))]);
  return el('div.blocco', {},
    testa('Account', 'Chi ha un account su Desco. Gli ospiti non si tracciano, quindi qui non ci sono.',
      el('button.btn.secondario', { type: 'button', on: { click: () => scarica(`/api/admin/utenti?${qs({ formato: 'csv', pagina: '' })}`, 'account.csv').catch((e) => avviso(testoErrore(e), 'errore')) } }, 'Scarica CSV')),
    tessere,
    el('div.filtri', {}, cerca, filtro),
    el('section.riquadro', {}, corpo), numeri);
}

// --- Tavoli e partite ---------------------------------------------------------------------------------------------

const FASI = { salotto: 'nel salotto', partita: 'in partita', fine: 'partita finita' };
const PERCHE_FINE = { scaduto: 'scaduto', chiuso: 'chiuso dalla console' };

async function tavoli(){
  const vivi = el('div.blocco'), partiteBox = el('div');
  const filtri = { giorni: 7, gioco: '', pagina: 1 };
  const qs = (extra = {}) => new URLSearchParams(Object.entries({ ...filtri, ...extra }).filter(([, v]) => v !== '' && v != null)).toString();
  let giochiNoti = [];

  async function chiudi(t){
    const ok = await conferma({ titolo: `Vuoi chiudere il tavolo ${t.codice}?`, testo: 'Chi è al tavolo legge «Questo tavolo è stato chiuso» e la partita in corso finisce senza risultato. Gli altri tavoli non cambiano.', azione: 'Chiudi il tavolo' });
    if (!ok) return;
    try {
      const r = await api(`/api/admin/tavoli/${encodeURIComponent(t.codice)}/chiudi`, { metodo: 'POST', corpo: {} });
      avviso(r.esito === 'chiuso' ? `Tavolo ${t.codice} chiuso.` : `Il tavolo ${t.codice} non c’era più: l’ho segnato come scaduto.`);
    } catch (e){ avviso(testoErrore(e), 'errore'); }
    await caricaTavoli();
  }

  async function caricaTavoli(){
    try {
      const r = await api('/api/admin/tavoli');
      vivi.replaceChildren(
        el('div.tessere', {},
          r.vivo ? tessera('Tavoli con qualcuno adesso', r.vivo.tavoli, [['in partita', r.vivo.inPartita], ['persone collegate', r.vivo.persone], ['TV collegate', r.vivo.tv], ['tavoli rimasti senza nessuno', r.vivo.vuoti]])
            : tessera('Tavoli aperti adesso', r.adesso.tavoli, [['in partita', r.adesso.inPartita], ['posti occupati', r.adesso.persone], ['TV collegate', r.adesso.tv]]),
          tessera('Tavoli aperti oggi', r.oggi.aperti_oggi, [['con almeno una partita', r.oggi.con_partite], ['partite finite', r.oggi.partite], ['minuti in media', r.oggi.minuti], ['chiusi dalla console', r.oggi.chiusi]])),
        el('section.riquadro', {},
          el('div.riquadro-testa', {}, el('h2', {}, 'Aperti adesso'),
            el('button.btn.secondario.piccolo', { type: 'button', on: { click: caricaTavoli } }, 'Aggiorna')),
          tabella([
            { titolo: 'Codice', valore: (t) => el('strong', {}, t.codice) },
            { titolo: 'Gioco', valore: (t) => t.nome || nomeGioco(t.gioco) },
            { titolo: 'Dove', valore: (t) => (t.fermo ? el('span.stato.rifiutato', {}, 'fermo da ore') : t.stato === 'vuoto' ? 'nessuno collegato' : FASI[t.fase] || t.fase) },
            { titolo: 'Persone', valore: (t) => (t.collegate == null || t.collegate === t.persone ? numero(t.persone) : `${numero(t.collegate)} su ${numero(t.persone)}`), classe: 'num' },
            { titolo: 'Ospiti', valore: (t) => numero(t.ospiti), classe: 'num' },
            { titolo: 'Computer', valore: (t) => numero(t.computer), classe: 'num' },
            { titolo: 'TV', valore: (t) => numero(t.tv), classe: 'num' },
            { titolo: 'Partite', valore: (t) => numero(t.partite), classe: 'num' },
            { titolo: 'Aperto', valore: (t) => quando(t.nato) },
            { titolo: '', valore: (t) => el('button.btn.piccolo.pericolo', { type: 'button', on: { click: () => chiudi(t) } }, 'Chiudi') },
          ], r.aperti, { vuota: 'Nessun tavolo aperto adesso.' }),
          el('p.nota', {}, 'Ogni tavolo scrive qui solo numeri: niente nomi e niente carte. «1 su 2» vuol dire che una persona è collegata e l’altra ha lasciato il posto occupato. Un tavolo dove nessuno gioca più si chiude da solo. Un tavolo «fermo da ore» non ha più dato notizie: con «Chiudi» si toglie dall’elenco.')),
        el('section.riquadro', {},
          el('h2', {}, 'Finiti nelle ultime 24 ore'),
          tabella([
            { titolo: 'Codice', valore: (t) => t.codice }, { titolo: 'Gioco', valore: (t) => t.nome || '–' },
            { titolo: 'Persone', valore: (t) => numero(t.persone), classe: 'num' }, { titolo: 'Partite', valore: (t) => numero(t.partite), classe: 'num' },
            { titolo: 'Finito', valore: (t) => quando(t.finito) }, { titolo: 'Perché', valore: (t) => PERCHE_FINE[t.perche] || t.perche },
          ], r.finiti, { vuota: 'Nessuno.' })));
    } catch (e){ vivi.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }

  async function caricaPartite(){
    try {
      if (!giochiNoti.length) giochiNoti = (await api('/api/admin/giochi')).giochi.filter((g) => g.prontoNelCodice);
      const r = await api(`/api/admin/partite?${qs()}`);
      partiteBox.replaceChildren(
        tabella([
          { titolo: 'Finita', valore: (p) => quando(p.fine) }, { titolo: 'Gioco', valore: (p) => p.nome },
          { titolo: 'Minuti', valore: (p) => numero(p.minuti), classe: 'num' }, { titolo: 'Mosse', valore: (p) => numero(p.mosse), classe: 'num' },
          { titolo: 'Ospiti', valore: (p) => numero(Math.max(0, p.account + p.ospiti - 1)), classe: 'num' },
          { titolo: 'Con account', valore: (p) => numero(p.account), classe: 'num' }, { titolo: 'Senza account', valore: (p) => numero(p.ospiti), classe: 'num' },
          { titolo: 'Computer', valore: (p) => numero(p.computer), classe: 'num' },
        ], r.partite, { vuota: 'Nessuna partita scritta in questo periodo.' }),
        el('div.pagine', {},
          el('button.btn.secondario.piccolo', { type: 'button', disabled: filtri.pagina <= 1, on: { click: () => { filtri.pagina--; caricaPartite(); } } }, 'Indietro'),
          el('span', {}, `Pagina ${filtri.pagina}`),
          el('button.btn.secondario.piccolo', { type: 'button', disabled: !r.altre, on: { click: () => { filtri.pagina++; caricaPartite(); } } }, 'Avanti')));
      if (!selGioco.options.length || selGioco.options.length === 1) selGioco.replaceChildren(el('option', { value: '' }, 'Tutti i giochi'), ...giochiNoti.map((g) => el('option', { value: g.id }, g.nome || g.codice.nome)));
    } catch (e){ partiteBox.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }
  const selGioco = el('select.campo', { 'aria-label': 'Gioco', on: { change: (e) => { filtri.gioco = e.target.value; filtri.pagina = 1; caricaPartite(); } } }, el('option', { value: '' }, 'Tutti i giochi'));
  const selGiorni = el('select.campo', { 'aria-label': 'Periodo', on: { change: (e) => { filtri.giorni = Number(e.target.value); filtri.pagina = 1; caricaPartite(); } } },
    [[1, 'Ultimo giorno'], [7, 'Ultimi 7 giorni'], [30, 'Ultimi 30 giorni'], [90, 'Ultimi 90 giorni']].map(([v, t]) => el('option', { value: v, selected: v === 7 }, t)));

  const [unaPerUna] = await Promise.all([partiteUnaPerUna(), caricaTavoli(), caricaPartite()]);
  return el('div.blocco', {},
    testa('Tavoli e partite', 'I tavoli aperti in questo momento e le partite, con gli ospiti di ognuna.'),
    unaPerUna,
    vivi,
    el('section.riquadro', {},
      el('div.riquadro-testa', {}, el('h2', {}, 'Partite scritte'),
        el('button.btn.secondario.piccolo', { type: 'button', on: { click: () => scarica(`/api/admin/partite?${qs({ formato: 'csv', pagina: '' })}`, 'partite.csv').catch((e) => avviso(testoErrore(e), 'errore')) } }, 'Scarica CSV')),
      el('div.filtri', {}, selGioco, selGiorni),
      partiteBox,
      el('p.nota', {}, 'Qui ci sono solo le partite finite con almeno un account confermato. Gli ospiti sono le persone oltre a chi ha aperto il tavolo, con o senza account.')));
}

// --- Impostazioni ----------------------------------------------------------------------------------------------------

const SPIEGA_IMPOSTAZIONI = {
  manutenzione: { titolo: 'Manutenzione', testo: 'In manutenzione non si aprono tavoli nuovi e il sito mostra una striscia in alto. Chi sta giocando continua.', si: 'Metti in manutenzione', no: 'Togli la manutenzione' },
  registrazioni: { titolo: 'Registrazioni', testo: 'Quando sono chiuse nessuno apre un account nuovo, né con il modulo né con Google o Apple. Chi ha già un account entra come sempre, e tutti possono giocare come ospiti.', si: 'Riapri le registrazioni', no: 'Chiudi le registrazioni' },
  avviso: { titolo: 'Avviso in alto sul sito', testo: 'Una frase che vedono tutti, in alto, finché non la togli. Per esempio: «Stasera alle 21 si gioca a Tombola tutti insieme».' },
};
const STATI_SERVIZIO = { ok: 'Funziona', attenzione: 'Da controllare', errore: 'Non funziona', spento: 'Spento' };

async function impostazioniSito(){
  const corpo = el('div');
  const salva = async (chiave, valore, messaggio) => {
    try { await api('/api/admin/impostazioni', { metodo: 'PATCH', corpo: { chiave, valore } }); avviso(messaggio); }
    catch (e){ avviso(testoErrore(e), 'errore'); }
    await carica();
  };
  async function carica(){
    let r;
    try { r = await api('/api/admin/impostazioni'); } catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); return; }
    const v = Object.fromEntries(r.impostazioni.map((x) => [x.chiave, x]));
    const interruttore = (chiave) => {
      const d = SPIEGA_IMPOSTAZIONI[chiave], acceso = v[chiave].valore === true;
      const etichetta = chiave === 'manutenzione' ? (acceso ? 'In manutenzione' : 'Aperto') : (acceso ? 'Aperte' : 'Chiuse');
      const azione = chiave === 'manutenzione' ? (acceso ? d.no : d.si) : (acceso ? d.no : d.si);
      const pericolo = chiave === 'manutenzione' ? !acceso : acceso;
      return el('section.riquadro', {},
        el('div.riquadro-testa', {}, el('h2', {}, d.titolo), el(`span.stato.${(chiave === 'manutenzione' ? acceso : !acceso) ? 'rifiutato' : 'ok'}`, {}, etichetta)),
        el('p', {}, d.testo),
        el('div.azioni', {}, el(`button.btn${pericolo ? '.pericolo' : ''}`, { type: 'button', on: { click: async () => {
          if (pericolo && !(await conferma({ titolo: `${azione}?`, testo: d.testo, azione }))) return;
          await salva(chiave, !acceso, `${azione}: fatto. Sul sito si vede entro un minuto.`);
        } } }, azione)));
    };
    const testo = el('input.campo', { type: 'text', maxLength: v.avviso.max, value: v.avviso.valore, placeholder: 'Nessun avviso', 'aria-label': 'Avviso in alto sul sito' });
    const servizi = el('section.riquadro', {}, el('h2', {}, 'Stato dei servizi'),
      tabella([
        { titolo: 'Servizio', valore: (x) => el('strong', {}, x.nome) },
        { titolo: 'Stato', valore: (x) => el(`span.stato.${x.stato === 'ok' ? 'ok' : x.stato === 'errore' ? 'errore' : 'rifiutato'}`, {}, STATI_SERVIZIO[x.stato] || x.stato) },
        { titolo: 'Dettaglio', valore: (x) => x.dettaglio, classe: 'tenue' },
      ], r.servizi),
      el('p.nota', {}, 'Nessun segreto qui: solo se c’è e se funziona.'));
    corpo.replaceChildren(
      el('div.griglia-due', {}, interruttore('manutenzione'), interruttore('registrazioni')),
      el('section.riquadro', {}, el('h2', {}, SPIEGA_IMPOSTAZIONI.avviso.titolo), el('p', {}, SPIEGA_IMPOSTAZIONI.avviso.testo),
        el('div.filtri', {}, testo,
          el('button.btn', { type: 'button', on: { click: () => salva('avviso', testo.value.trim(), testo.value.trim() ? 'Avviso salvato. Sul sito si vede entro un minuto.' : 'Avviso tolto.') } }, 'Salva'),
          v.avviso.valore ? el('button.btn.secondario', { type: 'button', on: { click: () => salva('avviso', '', 'Avviso tolto.') } }, 'Togli') : null)),
      servizi);
  }
  await carica();
  return el('div.blocco', {}, testa('Impostazioni', 'Che cosa vale per tutto il sito, e se i servizi funzionano.'), corpo);
}

// --- Errori ----------------------------------------------------------------------------------------------------------

const TIPI_ERRORE = { server: 'Errori del server', browser: 'Errori nelle pagine', lento: 'Richieste lente' };
const STATI_ERRORE = { aperto: 'Da controllare', visto: 'Visto', risolto: 'Risolto' };

async function errori(){
  const filtri = { tipo: '', stato: 'aperto' };
  const corpo = el('div');
  const qs = () => new URLSearchParams(Object.entries(filtri).filter(([, v]) => v !== '')).toString();
  async function cambia(e, stato){
    try { await api(`/api/admin/errori/${e.id}`, { metodo: 'PATCH', corpo: { stato } }); avviso(stato === 'risolto' ? 'Segnato come risolto. Se torna, si riapre da solo.' : `Segnato come «${STATI_ERRORE[stato]}».`); }
    catch (x){ avviso(testoErrore(x), 'errore'); }
    await carica();
  }
  async function carica(){
    try {
      const r = await api(`/api/admin/errori?${qs()}`);
      corpo.replaceChildren(
        el('div.tessere', {}, ...Object.entries(TIPI_ERRORE).map(([k, t]) => tessera(t, r.numeri[k].aperti, [['da controllare', r.numeri[k].aperti], ['visti nelle ultime 24 ore', r.numeri[k].giorno], ['negli ultimi 7 giorni', r.numeri[k].settimana]]))),
        el('section.riquadro', {},
          tabella([
            { titolo: 'Ultima volta', valore: (e) => quando(e.ultima) },
            { titolo: 'Tipo', valore: (e) => TIPI_ERRORE[e.tipo] || e.tipo },
            { titolo: 'Che cosa', valore: (e) => el('div', {}, el('strong', {}, e.messaggio), e.dove ? el('div.tenue', {}, e.dove) : null) },
            { titolo: 'Volte', valore: (e) => numero(e.volte), classe: 'num' },
            { titolo: 'Stato', valore: (e) => el(`span.stato.${e.stato === 'aperto' ? 'rifiutato' : 'ok'}`, {}, STATI_ERRORE[e.stato]) },
            { titolo: '', valore: (e) => el('div.azioni', {},
              e.stato === 'aperto' ? el('button.btn.secondario.piccolo', { type: 'button', on: { click: () => cambia(e, 'visto') } }, 'Visto') : null,
              e.stato !== 'risolto' ? el('button.btn.piccolo', { type: 'button', on: { click: () => cambia(e, 'risolto') } }, 'Risolto') : el('button.btn.secondario.piccolo', { type: 'button', on: { click: () => cambia(e, 'aperto') } }, 'Riapri')) },
          ], r.errori, { vuota: 'Nessun errore con questi filtri.' }),
          el('p.nota', {}, 'Errori uguali si contano in una riga sola. Il testo si pulisce prima di salvarlo: niente email, niente codici dei tavoli, niente indirizzi completi. Le righe si cancellano dopo 90 giorni.')));
    } catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }
  const sel = (nome, opzioni, valore) => el('select.campo', { 'aria-label': nome, on: { change: (e) => { filtri[nome] = e.target.value; carica(); } } },
    opzioni.map(([v, t]) => el('option', { value: v, selected: v === valore }, t)));
  await carica();
  return el('div.blocco', {},
    testa('Errori', 'Gli errori del server, quelli che capitano nelle pagine dei giocatori e le richieste che hanno impiegato più di 3 secondi.'),
    el('div.filtri', {}, sel('tipo', [['', 'Ogni tipo'], ...Object.entries(TIPI_ERRORE)], ''), sel('stato', [['aperto', 'Da controllare'], ['visto', 'Visti'], ['risolto', 'Risolti'], ['tutti', 'Tutti']], 'aperto')),
    corpo);
}

// --- Opinioni --------------------------------------------------------------------------------------------------------

async function opinioni(){
  const filtri = { giorni: 30, voto: '', gioco: '', frase: '', pagina: 1 };
  const corpo = el('div');
  const qs = (extra = {}) => new URLSearchParams(Object.entries({ ...filtri, ...extra }).filter(([, v]) => v !== '' && v != null)).toString();
  const percento = (a, b) => (a + b ? `${Math.round((a / (a + b)) * 100)}%` : '–');
  let giochiNoti = null;
  const selGioco = el('select.campo', { 'aria-label': 'Gioco', on: { change: (e) => { filtri.gioco = e.target.value; filtri.pagina = 1; carica(); } } }, el('option', { value: '' }, 'Tutti i giochi'));
  async function cancella(o){
    if (!(await conferma({ titolo: 'Vuoi togliere questa opinione?', testo: 'Serve per le frasi offensive o di disturbo. Non si può tornare indietro.', azione: 'Togli l’opinione' }))) return;
    try { await api(`/api/admin/opinioni/${o.id}`, { metodo: 'DELETE' }); avviso('Opinione tolta.'); } catch (e){ avviso(testoErrore(e), 'errore'); }
    await carica();
  }
  async function carica(){
    try {
      const r = await api(`/api/admin/opinioni?${qs()}`);
      if (!giochiNoti){ giochiNoti = (await api('/api/admin/giochi')).giochi.filter((g) => g.prontoNelCodice); selGioco.append(...giochiNoti.map((g) => el('option', { value: g.id }, g.nome || g.codice.nome))); }
      const n = r.numeri;
      corpo.replaceChildren(
        el('div.tessere', {},
          tessera('Risposte', n.su + n.giu, [['bene', n.su], ['negative', n.giu], ['con una frase', n.frasi]]),
          el('div.tessera', {}, el('span.tessera-titolo', {}, 'Andata bene'), el('span.tessera-valore', {}, percento(n.su, n.giu)), el('p.tenue', {}, `negli ultimi ${r.giorni} giorni`))),
        el('section.riquadro', {}, el('h2', {}, 'Per gioco'),
          tabella([
            { titolo: 'Gioco', valore: (g) => g.nome },
            { titolo: 'Positive', valore: (g) => numero(g.su), classe: 'num' },
            { titolo: 'Negative', valore: (g) => numero(g.giu), classe: 'num' },
            { titolo: 'Andata bene', valore: (g) => percento(g.su, g.giu), classe: 'num' },
          ], r.perGioco, { vuota: 'Ancora nessuna risposta.' })),
        el('section.riquadro', {},
          el('div.riquadro-testa', {}, el('h2', {}, 'Le risposte'),
            el('button.btn.secondario.piccolo', { type: 'button', on: { click: () => scarica(`/api/admin/opinioni?${qs({ formato: 'csv', pagina: '' })}`, 'opinioni.csv').catch((e) => avviso(testoErrore(e), 'errore')) } }, 'Scarica CSV')),
          tabella([
            { titolo: 'Quando', valore: (o) => quando(o.quando) },
            { titolo: 'Gioco', valore: (o) => o.nome || '–' },
            { titolo: 'Com’è andata', valore: (o) => el(`span.stato.${o.voto === 'su' ? 'ok' : 'rifiutato'}`, {}, o.voto === 'su' ? 'Positive' : 'Negative') },
            { titolo: 'Che cosa migliorerebbe', valore: (o) => o.frase || el('span.tenue', {}, '–') },
            { titolo: 'Dispositivo', valore: (o) => `${o.dispositivo}${o.computer ? ' · contro il computer' : ''}`, classe: 'tenue' },
            { titolo: '', valore: (o) => el('button.btn.piccolo.secondario', { type: 'button', on: { click: () => cancella(o) } }, 'Togli') },
          ], r.opinioni, { vuota: 'Nessuna risposta con questi filtri.' }),
          el('div.pagine', {},
            el('button.btn.secondario.piccolo', { type: 'button', disabled: filtri.pagina <= 1, on: { click: () => { filtri.pagina--; carica(); } } }, 'Indietro'),
            el('span', {}, `Pagina ${filtri.pagina}`),
            el('button.btn.secondario.piccolo', { type: 'button', disabled: !r.altre, on: { click: () => { filtri.pagina++; carica(); } } }, 'Avanti')),
          el('p.nota', {}, 'Ogni tanto, a fine partita, il telefono o il computer chiede «Com’è andata?» (una partita su tre, al massimo una volta ogni tre giorni, mai sulla TV). Le risposte arrivano senza nome e senza account; dalla frase si tolgono email e numeri di telefono. Restano un anno.')));
    } catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }
  const sel = (nome, opzioni, valore) => el('select.campo', { 'aria-label': nome, on: { change: (e) => { filtri[nome] = e.target.value; filtri.pagina = 1; carica(); } } },
    opzioni.map(([v, t]) => el('option', { value: v, selected: String(v) === String(valore) }, t)));
  await carica();
  return el('div.blocco', {}, testa('Opinioni', 'Che cosa dicono i giocatori a fine partita.'),
    el('div.filtri', {}, sel('giorni', [[7, 'Ultimi 7 giorni'], [30, 'Ultimi 30 giorni'], [90, 'Ultimi 90 giorni'], [365, 'Ultimo anno']], 30),
      sel('voto', [['', 'Positive e negative'], ['su', 'Solo positive'], ['giu', 'Solo negative']], ''), selGioco, sel('frase', [['', 'Con e senza frase'], ['si', 'Solo con una frase']], '')),
    corpo);
}

// --- Contenuti -------------------------------------------------------------------------------------------------------

const MAX_LATO = 1600;
const kB = (n) => `${numero(Math.round(n / 1000))} kB`;
const nomeFile = (n) => String(n || 'immagine').replace(/\.[a-z0-9]+$/i, '').replace(/[<>\x00-\x1f]/g, '').slice(0, 80) || 'immagine';

/** Il file scelto, rimpicciolito nel browser (al massimo 1600 px per lato) e salvato in WebP (JPEG se il browser non sa
 *  fare WebP), sotto il peso massimo. → base64 */
async function preparaImmagine(file, max){
  const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('file')); r.readAsDataURL(file); });
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Il browser non riesce ad aprire questo file come immagine.')); i.src = url; });
  let lato = Math.min(MAX_LATO, Math.max(img.naturalWidth, img.naturalHeight)), qualita = 0.86;
  for (let giro = 0; giro < 8; giro++){
    const f = lato / Math.max(img.naturalWidth, img.naturalHeight);
    const c = el('canvas', { width: Math.max(1, Math.round(img.naturalWidth * f)), height: Math.max(1, Math.round(img.naturalHeight * f)) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let dati = c.toDataURL('image/webp', qualita);
    if (!dati.startsWith('data:image/webp')) dati = c.toDataURL('image/jpeg', qualita);
    const b64 = dati.slice(dati.indexOf(',') + 1);
    if (b64.length * 0.75 <= max) return b64;
    if (qualita > 0.6) qualita -= 0.12; else lato = Math.round(lato * 0.8);
  }
  throw new Error('L’immagine resta troppo pesante anche rimpicciolita.');
}

async function contenuti(){
  const box = el('div');
  async function carica(){
    let m, imp, gio;
    try { [m, imp, gio] = await Promise.all([api('/api/admin/media'), api('/api/admin/impostazioni'), api('/api/admin/giochi')]); }
    catch (e){ box.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); return; }
    const a = imp.impostazioni.find((x) => x.chiave === 'annuncio')?.valore || null;
    const giochi = gio.giochi.filter((g) => g.prontoNelCodice);

    // annuncio
    const campo = (etichetta, input) => { input.setAttribute('aria-label', etichetta); return el('label.campo-etichetta', {}, el('span', { 'aria-hidden': 'true' }, etichetta), input); };
    const titolo = el('input.campo', { type: 'text', maxLength: 60, value: a?.titolo || '', placeholder: 'Per esempio: Stasera Tombola tutti insieme' });
    const frase = el('input.campo', { type: 'text', maxLength: 200, value: a?.testo || '', placeholder: 'Una frase, facoltativa' });
    const immagine = el('select.campo', {}, el('option', { value: '' }, 'Nessuna immagine'), ...m.immagini.map((x) => el('option', { value: x.id, selected: a?.immagine === x.id }, x.nome)));
    const gioco = el('select.campo', {}, el('option', { value: '' }, 'Nessun pulsante'), ...giochi.map((g) => el('option', { value: g.id, selected: a?.gioco === g.id }, `Gioca a ${g.nome || g.codice.nome}`)));
    const dal = el('input.campo', { type: 'date', value: a?.dal || '' }), al = el('input.campo', { type: 'date', value: a?.al || '' });
    const salvaAnnuncio = async (valore, msg) => {
      try { await api('/api/admin/impostazioni', { metodo: 'PATCH', corpo: { chiave: 'annuncio', valore } }); avviso(msg); }
      catch (e){ avviso(testoErrore(e), 'errore'); }
      await carica();
    };
    const annuncio = el('section.riquadro', {},
      el('div.riquadro-testa', {}, el('h2', {}, 'Annuncio nella pagina d’inizio'), el(`span.stato.${a ? 'ok' : 'rifiutato'}`, {}, a ? 'Acceso' : 'Spento')),
      el('p', {}, 'Un riquadro sotto «Gioca», sul telefono, sul computer e sulla TV. Si vede solo fra i due giorni, se li scrivi.'),
      el('div.modulo-annuncio', {},
        campo('Titolo', titolo), campo('Frase', frase), campo('Immagine', immagine), campo('Pulsante', gioco), campo('Dal giorno', dal), campo('Al giorno', al)),
      el('div.azioni', {},
        el('button.btn', { type: 'button', on: { click: () => salvaAnnuncio({ titolo: titolo.value.trim(), testo: frase.value.trim(), immagine: immagine.value, gioco: gioco.value, dal: dal.value, al: al.value }, 'Annuncio salvato. Sul sito si vede entro un minuto.') } }, 'Salva l’annuncio'),
        a ? el('button.btn.secondario', { type: 'button', on: { click: async () => { if (await conferma({ titolo: 'Vuoi togliere l’annuncio?', testo: 'Il riquadro sparisce dalla pagina d’inizio entro un minuto.', azione: 'Togli l’annuncio' })) await salvaAnnuncio(null, 'Annuncio tolto.'); } } }, 'Togli') : null));

    // libreria
    const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', 'aria-label': 'Scegli un’immagine', hidden: true });
    const alt = el('input.campo', { type: 'text', maxLength: 150, placeholder: 'Che cosa si vede (per chi non vede l’immagine)', 'aria-label': 'Descrizione dell’immagine' });
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (!f) return;
      try {
        avviso('Preparo l’immagine…');
        const dati = await preparaImmagine(f, m.maxByte);
        const r = await api('/api/admin/media', { metodo: 'POST', corpo: { nome: nomeFile(f.name), alt: alt.value.trim(), dati } });
        avviso(r.nuova ? `Immagine caricata: ${r.larghezza}×${r.altezza}, ${kB(r.byte)}.` : 'Questa immagine c’era già nella libreria.');
      } catch (e){ avviso(e?.codice ? testoErrore(e) : (e?.message || 'Caricamento non riuscito.'), 'errore'); }
      file.value = '';
      await carica();
    });
    const scheda = (x) => {
      const descr = el('input.campo', { type: 'text', maxLength: 150, value: x.alt, 'aria-label': `Descrizione di ${x.nome}` });
      return el('figure.immagine', {},
        el('img', { src: `/api/media/${x.id}`, alt: x.alt, loading: 'lazy', width: x.larghezza, height: x.altezza }),
        el('figcaption', {},
          el('strong', {}, x.nome),
          el('span.tenue', {}, `${x.larghezza}×${x.altezza} · ${kB(x.byte)} · ${quando(x.caricata)}`),
          x.usata.length ? el('span.stato.ok', {}, `Si vede: ${x.usata.join(', ')}`) : null,
          descr,
          el('div.azioni', {},
            el('button.btn.secondario.piccolo', { type: 'button', on: { click: async () => {
              try { await api(`/api/admin/media/${x.id}`, { metodo: 'PATCH', corpo: { alt: descr.value.trim() } }); avviso('Descrizione salvata.'); }
              catch (e){ avviso(testoErrore(e), 'errore'); }
            } } }, 'Salva la descrizione'),
            el('button.btn.piccolo.pericolo', { type: 'button', disabled: x.usata.length > 0, title: x.usata.length ? 'Prima toglila da dove si vede' : null, on: { click: async () => {
              if (!(await conferma({ titolo: `Vuoi cancellare «${x.nome}»?`, testo: 'L’immagine sparisce dalla libreria. Non si può tornare indietro.', azione: 'Cancella l’immagine' }))) return;
              try { await api(`/api/admin/media/${x.id}`, { metodo: 'DELETE' }); avviso('Immagine cancellata.'); }
              catch (e){ avviso(testoErrore(e), 'errore'); }
              await carica();
            } } }, 'Cancella'))));
    };
    const libreria = el('section.riquadro', {},
      el('div.riquadro-testa', {}, el('h2', {}, 'Libreria delle immagini'), el('span.tenue', {}, `${numero(m.immagini.length)} immagini · ${kB(m.totaleByte)}`)),
      el('div.filtri', {}, alt, file, el('button.btn', { type: 'button', on: { click: () => file.click() } }, 'Carica un’immagine')),
      m.immagini.length ? el('div.galleria', {}, m.immagini.map(scheda)) : el('p.tenue', {}, 'La libreria è vuota.'),
      el('p.nota', {}, `Ogni immagine si rimpicciolisce qui nel browser (al massimo ${MAX_LATO} pixel per lato, fino a ${kB(m.maxByte)}) e il server ricontrolla il formato. Niente foto di persone riconoscibili senza il loro permesso.`));
    box.replaceChildren(annuncio, libreria);
  }
  await carica();
  return el('div.blocco', {}, testa('Contenuti', 'L’annuncio nella pagina d’inizio e le immagini che usa.'), box);
}

// --- Valute e negozio ------------------------------------------------------------------------------------------------

const MOTIVI_DESCOIN = { inizio: 'Regalo dell’account nuovo', partita: 'Partite finite', vittoria: 'Vittorie', traguardo: 'Traguardi' };
const TIPI_PRODOTTO = { gioco: 'Giochi', mazzo: 'Mazzi', tovaglia: 'Tovaglie', animale: 'Animali', colore: 'Colori' };

async function valute(){
  const box = el('div');
  let giorni = 30;
  async function carica(){
    let r;
    try { r = await api(`/api/admin/valute?giorni=${giorni}`); } catch (e){ box.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); return; }
    const entrati = r.movimenti.reduce((a, m) => a + m.descoin, 0);
    const perTipo = Object.keys(TIPI_PRODOTTO).map((t) => {
      const p = r.prodotti.filter((x) => x.tipo === t);
      return { tipo: t, tutti: p.length, riservati: p.filter((x) => x.accesso === 'riservato').length, ritirati: p.filter((x) => x.stato === 'ritirato').length, diritti: p.reduce((a, x) => a + x.diritti, 0) };
    });
    box.replaceChildren(
      el('div.tessere', {},
        tessera('Descoin in circolo', r.descoin.inCircolo, [['account con l’email confermata', r.descoin.account], ['saldo più alto', r.descoin.massimo], ['saldo mediano', r.descoin.mediana]]),
        tessera(`Descoin dati in ${giorni} giorni`, entrati, r.movimenti.map((m) => [MOTIVI_DESCOIN[m.motivo], m.descoin])),
        tessera('Prodotti', r.prodotti.length, [['riservati', r.prodotti.filter((x) => x.accesso === 'riservato').length], ['diritti attivi', r.prodotti.reduce((a, x) => a + x.diritti, 0)]])),
      el('section.riquadro', {}, el('h2', {}, 'Da dove arrivano i Descoin'),
        tabella([
          { titolo: 'Motivo', valore: (m) => MOTIVI_DESCOIN[m.motivo] },
          { titolo: 'Volte', valore: (m) => numero(m.volte), classe: 'num' },
          { titolo: 'Descoin', valore: (m) => numero(m.descoin), classe: 'num' },
          { titolo: 'contro il computer', valore: (m) => numero(m.controComputer), classe: 'num' },
        ], r.movimenti),
        el('p.nota', {}, `Oggi i Descoin si possono solo guadagnare: ${numero(r.descoin.regole.inizio)} all’account nuovo, poi partite, vittorie e traguardi, con un tetto a settimana (${numero(r.descoin.regole.tetto.persone)} con altre persone, ${numero(r.descoin.regole.tetto.computer)} contro il computer). Li scrive solo il server, e contano solo con l’email confermata.`)),
      el('div.griglia-due', {},
        el('section.riquadro', {}, el('h2', {}, 'Livelli degli account'),
          tabella([{ titolo: 'Livello', valore: (l) => l.livello }, { titolo: 'Account', valore: (l) => numero(l.account), classe: 'num' }], r.livelli),
          el('p.nota', {}, 'Il livello si ricava dai punti, come nell’app. Contano solo gli account con l’email confermata.')),
        el('section.riquadro', {}, el('h2', {}, 'Traguardi raggiunti'),
          tabella([
            { titolo: 'Traguardo', valore: (t) => t.nome },
            { titolo: 'Descoin', valore: (t) => numero(t.premio), classe: 'num' },
            { titolo: 'Account', valore: (t) => numero(t.presi), classe: 'num' },
          ], r.traguardi))),
      el('section.riquadro', {}, el('h2', {}, 'Prodotti e diritti'),
        tabella([
          { titolo: 'Tipo', valore: (p) => TIPI_PRODOTTO[p.tipo] },
          { titolo: 'Prodotti', valore: (p) => numero(p.tutti), classe: 'num' },
          { titolo: 'Riservati', valore: (p) => numero(p.riservati), classe: 'num' },
          { titolo: 'Ritirati', valore: (p) => numero(p.ritirati), classe: 'num' },
          { titolo: 'Diritti attivi', valore: (p) => numero(p.diritti), classe: 'num' },
        ], perTipo),
        el('p.nota', {}, 'Oggi ogni prodotto è libero: tutti possono usare tutti i giochi, i mazzi, le tovaglie, gli animali e i colori. Un prodotto «riservato» si usa solo con un diritto.')),
      el('section.riquadro', {}, el('div.riquadro-testa', {}, el('h2', {}, 'Spenti per ora'), el('span.stato.rifiutato', {}, 'Spenti')),
        el('p', {}, `${r.spenti.map((x, i) => (i ? x : x[0].toUpperCase() + x.slice(1))).join(', ')}.`),
        el('p.nota', {}, 'Le tabelle per prodotti e diritti ci sono già. Che cosa si accende e quando lo decide Sergio; tutto ciò che muove denaro vero passa prima da un legale (G19). Niente pagamenti di prova in questa console.')));
  }
  const sel = el('select.campo', { 'aria-label': 'Periodo', on: { change: (e) => { giorni = Number(e.target.value); carica(); } } },
    [[7, 'Ultimi 7 giorni'], [30, 'Ultimi 30 giorni'], [90, 'Ultimi 90 giorni']].map(([v, t]) => el('option', { value: v, selected: v === 30 }, t)));
  await carica();
  return el('div.blocco', {}, testa('Valute e negozio', 'Descoin, livelli, traguardi e prodotti, con i numeri veri del database.'), el('div.filtri', {}, sel), box);
}

// --- Registro --------------------------------------------------------------------------------------------------------

const AZIONI = [['', 'Tutte'], ['accesso', 'Accessi'], ['uscita', 'Uscite'], ['attivazione', 'Attivazione'], ['passkey', 'Passkey'],
  ['sessione', 'Sessioni'], ['conferma', 'Conferme'], ['registro', 'Registro']];

async function registro(){
  const filtri = { azione: '', esito: '', da: '', a: '', pagina: 1 };
  const corpo = el('div');
  const qs = (extra = {}) => new URLSearchParams(Object.entries({ ...filtri, ...extra }).filter(([, v]) => v !== '' && v != null)).toString();
  const seleziona = (nome, opzioni) => el('select.campo', { 'aria-label': nome, on: { change: (e) => { filtri[nome] = e.target.value; filtri.pagina = 1; carica(); } } },
    opzioni.map(([v, t]) => el('option', { value: v }, t)));
  const data = (nome, etichetta) => el('label.filtro', {}, etichetta, el('input.campo', { type: 'date', on: { change: (e) => { filtri[nome] = e.target.value; filtri.pagina = 1; carica(); } } }));

  async function carica(){
    try {
      const r = await api(`/api/admin/registro?${qs()}`);
      corpo.replaceChildren(
        tabella([
          { titolo: 'Quando', valore: (v) => quando(v.quando) },
          { titolo: 'Azione', valore: (v) => v.azione },
          { titolo: 'Oggetto', valore: (v) => (v.oggetto ? `${v.oggetto}${v.idOggetto ? ` · ${v.idOggetto}` : ''}` : '–') },
          { titolo: 'Esito', valore: (v) => el(`span.stato.${v.esito}`, {}, v.esito === 'ok' ? 'Riuscita' : v.esito === 'rifiutato' ? 'Rifiutata' : 'Errore') },
          { titolo: 'Dettaglio', valore: (v) => (Object.keys(v.dettaglio || {}).length ? JSON.stringify(v.dettaglio) : ''), classe: 'tenue' },
        ], r.voci, { vuota: 'Nessuna voce con questi filtri.' }),
        el('div.pagine', {},
          el('button.btn.secondario.piccolo', { type: 'button', disabled: filtri.pagina <= 1, on: { click: () => { filtri.pagina--; carica(); } } }, 'Indietro'),
          el('span', {}, `Pagina ${filtri.pagina}`),
          el('button.btn.secondario.piccolo', { type: 'button', disabled: !r.altre, on: { click: () => { filtri.pagina++; carica(); } } }, 'Avanti')));
    } catch (e){ corpo.replaceChildren(el('p.errore-riga', {}, testoErrore(e))); }
  }
  await carica();
  return el('div.blocco', {},
    testa('Registro', 'Ogni accesso e ogni operazione della console, anche quelle rifiutate. Le voci non si cambiano e non si cancellano.',
      el('button.btn.secondario', { type: 'button', on: { click: () => scarica(`/api/admin/registro?${qs({ formato: 'csv', pagina: '' })}`, 'registro-console.csv').catch((e) => avviso(testoErrore(e), 'errore')) } }, 'Scarica CSV')),
    el('div.filtri', {}, seleziona('azione', AZIONI), seleziona('esito', [['', 'Ogni esito'], ['ok', 'Riuscite'], ['rifiutato', 'Rifiutate'], ['errore', 'Errori']]),
      data('da', 'Dal'), data('a', 'Al')),
    corpo);
}

// --- Sicurezza -------------------------------------------------------------------------------------------------------

async function sicurezza(){
  const accessi = el('section.riquadro'), chiavi = el('section.riquadro');

  async function caricaAccessi(){
    const { sessioni } = await api('/api/admin/sessioni');
    const altreAperte = sessioni.some((s) => s.stato === 'attiva' && !s.corrente);
    accessi.replaceChildren(
      el('div.riquadro-testa', {}, el('h2', {}, 'Accessi'),
        el('button.btn.secondario.piccolo', { type: 'button', disabled: !altreAperte, on: { click: async () => {
          if (!(await conferma({ titolo: 'Vuoi chiudere gli altri accessi?', testo: 'Ogni altro dispositivo esce subito dalla console. Questo resta dentro.', azione: 'Chiudi' }))) return;
          try { const r = await api('/api/admin/sessioni/chiudi-altre', { metodo: 'POST', corpo: {} }); avviso(`Accessi chiusi: ${r.chiuse}.`); caricaAccessi(); }
          catch (e){ avviso(testoErrore(e), 'errore'); }
        } } }, 'Chiudi gli altri')),
      tabella([
        { titolo: 'Dispositivo', valore: (s) => [s.dispositivo || '–', s.corrente ? el('span.etichetta-qui', {}, 'questo') : null] },
        { titolo: 'Entrato', valore: (s) => quando(s.aperta) },
        { titolo: 'Ultimo uso', valore: (s) => quando(s.ultimoUso) },
        { titolo: 'Stato', valore: (s) => el(`span.stato.${s.stato === 'attiva' ? 'ok' : 'spento'}`, {}, s.stato === 'attiva' ? 'Aperto' : s.stato === 'chiusa' ? 'Chiuso' : 'Scaduto') },
        { titolo: '', valore: (s) => (s.stato === 'attiva' ? el('button.btn.secondario.piccolo', { type: 'button', on: { click: async () => {
          if (!(await conferma({ titolo: 'Vuoi chiudere questo accesso?', testo: s.corrente ? 'Esci dalla console su questo dispositivo.' : `${s.dispositivo} esce subito dalla console.`, azione: 'Chiudi' }))) return;
          try { const r = await api(`/api/admin/sessioni/${encodeURIComponent(s.id)}`, { metodo: 'DELETE' }); if (r.uscito) location.reload(); else { avviso('Accesso chiuso.'); caricaAccessi(); } }
          catch (e){ avviso(testoErrore(e), 'errore'); }
        } } }, 'Chiudi') : null) },
      ], sessioni),
      el('p.nota', {}, 'Un accesso si chiude da solo dopo 30 minuti senza usare la console e comunque dopo 8 ore. Vale solo sul browser dove è stato aperto.'));
  }

  async function caricaChiavi(){
    const { passkey } = await api('/api/admin/passkey');
    const attive = passkey.filter((p) => !p.revocata);
    const nome = el('input.campo', { type: 'text', maxlength: 40, placeholder: 'Nome (es. Telefono)', 'aria-label': 'Nome della passkey nuova' });
    chiavi.replaceChildren(
      el('div.riquadro-testa', {}, el('h2', {}, 'Passkey'),
        el('form.in-riga', { on: { submit: async (e) => {
          e.preventDefault();
          try { await aggiungiPasskey(nome.value.trim() || 'Passkey'); avviso('Passkey aggiunta.'); caricaChiavi(); }
          catch (err){ avviso(testoErrore(err), 'errore'); }
        } } }, nome, el('button.btn.piccolo', { type: 'submit' }, 'Aggiungi'))),
      tabella([
        { titolo: 'Nome', valore: (p) => p.nome },
        { titolo: 'Creata', valore: (p) => quando(p.creata) },
        { titolo: 'Ultimo uso', valore: (p) => quando(p.ultimoUso) },
        { titolo: 'Copia sul cloud', valore: (p) => (p.sincronizzata ? 'Sì' : 'No') },
        { titolo: 'Stato', valore: (p) => el(`span.stato.${p.revocata ? 'spento' : 'ok'}`, {}, p.revocata ? 'Tolta' : 'Attiva') },
        { titolo: '', valore: (p) => (!p.revocata && attive.length > 1 ? el('button.btn.secondario.piccolo', { type: 'button', on: { click: async () => {
          if (!(await conferma({ titolo: 'Vuoi togliere questa passkey?', testo: `«${p.nome}» non apre più la console e i suoi accessi si chiudono. Non si può annullare.`, azione: 'Togli', scrivi: p.nome }))) return;
          try { await api(`/api/admin/passkey/${encodeURIComponent(p.id)}`, { metodo: 'DELETE' }); avviso('Passkey tolta.'); caricaChiavi(); caricaAccessi(); }
          catch (e){ avviso(testoErrore(e), 'errore'); }
        } } }, 'Togli') : null) },
      ], passkey),
      el('p.nota', {}, 'Aggiungere o togliere una passkey chiede di confermare con una passkey se non l’hai fatto negli ultimi 5 minuti. L’ultima passkey attiva non si può togliere. Se le perdi tutte: cambia il segreto BACKOFFICE_CHIAVE in Cloudflare e attiva di nuovo la console.'));
  }

  await Promise.all([caricaAccessi(), caricaChiavi()]);
  return el('div.blocco', {}, testa('Sicurezza', 'Chi è dentro la console e con quali passkey.'), accessi, chiavi);
}
