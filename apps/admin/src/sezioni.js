// Le sezioni della console. «attiva: false» = arriva con una fase successiva (docs/backoffice/01-analisi-e-piano.md
// §5): si vede nella barra, spenta, con il numero della fase, e non apre niente.
import { el, svg, numero, quando, tabella, conferma, avviso } from './dom.js';
import { api, aggiungiPasskey, scarica, testoErrore } from './api.js';

export const SEZIONI = [
  { id: 'panoramica', titolo: 'Panoramica', segno: '◆', attiva: true, disegna: panoramica },
  { id: 'statistiche', titolo: 'Statistiche', segno: '▤', fase: 2 },
  { id: 'giochi', titolo: 'Giochi', segno: '♠', fase: 3 },
  { id: 'account', titolo: 'Account e ospiti', segno: '☺', fase: 4 },
  { id: 'tavoli', titolo: 'Tavoli e partite', segno: '▣', fase: 5 },
  { id: 'impostazioni', titolo: 'Impostazioni', segno: '⚙', fase: 6 },
  { id: 'errori', titolo: 'Errori', segno: '!', fase: 7 },
  { id: 'contenuti', titolo: 'Contenuti', segno: '▧', fase: 8 },
  { id: 'monetizzazione', titolo: 'Valute e negozio', segno: '◎', fase: 9 },
  { id: 'registro', titolo: 'Registro', segno: '≡', attiva: true, disegna: registro,
    operazioni: [{ testo: 'Scarica il registro (CSV)' }, { testo: 'Accessi rifiutati' }] },
  { id: 'sicurezza', titolo: 'Sicurezza', segno: '⚿', attiva: true, disegna: sicurezza,
    operazioni: [{ testo: 'Aggiungi una passkey' }, { testo: 'Chiudi gli altri accessi' }, { testo: 'Togli una passkey' }] },
];
export const sezione = (id) => SEZIONI.find((s) => s.id === id && s.attiva);

const testa = (titolo, sotto, ...azioni) => el('header.testa', {}, el('div', {}, el('h1', {}, titolo), sotto ? el('p.sotto', {}, sotto) : null), el('div.azioni', {}, azioni));
const tessera = (titolo, valore, righe = []) => el('div.tessera', {}, el('span.tessera-titolo', {}, titolo), el('span.tessera-valore', {}, numero(valore)),
  righe.length ? el('dl.tessera-righe', {}, righe.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, numero(v))])) : null);

// --- Panoramica ----------------------------------------------------------------------------------------------------

async function panoramica(){
  const p = await api('/api/admin/panoramica');
  return el('div.blocco', {},
    testa('Panoramica', 'Numeri letti adesso dal database.'),
    el('div.tessere', {},
      tessera('Account', p.utenti.totali, [['confermati', p.utenti.confermati], ['nuovi oggi', p.utenti.nuovi1], ['nuovi in 7 giorni', p.utenti.nuovi7], ['nuovi in 30 giorni', p.utenti.nuovi30]]),
      tessera('Partite scritte', p.partite.totali, [['ultime 24 ore', p.partite.ultime1], ['ultimi 7 giorni', p.partite.ultime7], ['ultimi 30 giorni', p.partite.ultime30]]),
      tessera('Ospiti in classifica', p.ospiti.totali, [['giocato negli ultimi 30 giorni', p.ospiti.attivi30]])),
    el('section.riquadro', {}, el('h2', {}, 'Giochi negli ultimi 30 giorni'),
      barre(p.giochi), el('p.nota', {}, p.note.partite)),
    el('section.riquadro', {}, el('h2', {}, 'Sicurezza degli account, ultimi 7 giorni'),
      tabella([{ titolo: 'Evento', valore: (r) => r.kind.replace(/_/g, ' ') }, { titolo: 'Quante volte', valore: (r) => numero(r.n), classe: 'num' }], p.sicurezza, { vuota: 'Nessun evento.' })),
    el('section.riquadro.spento', {}, el('h2', {}, 'In arrivo con la fase 2'),
      el('p', {}, 'Attivi al giorno, alla settimana e al mese, ritorno, durata delle visite, tavoli aperti, partite abbandonate, dispositivi e provenienza. Servono gli eventi raccolti dal sito e dal tavolo, che oggi non ci sono: per questo qui non c’è nessun numero.')));
}

/** Barre orizzontali: una per gioco, con partite, posti medi e minuti medi. */
function barre(giochi){
  if (!giochi.length) return el('p.vuoto', {}, 'Nessuna partita scritta negli ultimi 30 giorni.');
  const max = Math.max(...giochi.map((g) => g.partite));
  const alt = 28, larg = 640, etichetta = 150, w = larg - etichetta - 60;
  return el('figure.grafico', {},
    svg('svg', { viewBox: `0 0 ${larg} ${giochi.length * alt}`, role: 'img', 'aria-label': 'Partite per gioco' },
      giochi.map((g, i) => svg('g', { transform: `translate(0 ${i * alt})` },
        svg('text', { x: etichetta - 10, y: alt / 2, 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'g-etichetta' }, g.name),
        svg('rect', { x: etichetta, y: 5, width: Math.max(2, (g.partite / max) * w), height: alt - 10, rx: 4, class: 'g-barra' }),
        svg('text', { x: etichetta + Math.max(2, (g.partite / max) * w) + 8, y: alt / 2, 'dominant-baseline': 'middle', class: 'g-valore' }, numero(g.partite)),
        svg('title', {}, `${g.name}: ${g.partite} partite, ${g.posti} posti in media, ${g.minuti} minuti in media`)))),
    tabella([
      { titolo: 'Gioco', valore: (g) => g.name },
      { titolo: 'Partite', valore: (g) => numero(g.partite), classe: 'num' },
      { titolo: 'Posti in media', valore: (g) => String(g.posti).replace('.', ','), classe: 'num' },
      { titolo: 'Minuti in media', valore: (g) => String(g.minuti).replace('.', ','), classe: 'num' },
    ], giochi));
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
          if (!(await conferma({ titolo: 'Chiudi gli altri accessi?', testo: 'Ogni altro dispositivo esce subito dalla console. Questo resta dentro.', azione: 'Chiudi' }))) return;
          try { const r = await api('/api/admin/sessioni/chiudi-altre', { metodo: 'POST', corpo: {} }); avviso(`Accessi chiusi: ${r.chiuse}.`); caricaAccessi(); }
          catch (e){ avviso(testoErrore(e), 'errore'); }
        } } }, 'Chiudi gli altri')),
      tabella([
        { titolo: 'Dispositivo', valore: (s) => [s.dispositivo || '–', s.corrente ? el('span.etichetta-qui', {}, 'questo') : null] },
        { titolo: 'Entrato', valore: (s) => quando(s.aperta) },
        { titolo: 'Ultimo uso', valore: (s) => quando(s.ultimoUso) },
        { titolo: 'Stato', valore: (s) => el(`span.stato.${s.stato === 'attiva' ? 'ok' : 'spento'}`, {}, s.stato === 'attiva' ? 'Aperto' : s.stato === 'chiusa' ? 'Chiuso' : 'Scaduto') },
        { titolo: '', valore: (s) => (s.stato === 'attiva' ? el('button.btn.secondario.piccolo', { type: 'button', on: { click: async () => {
          if (!(await conferma({ titolo: 'Chiudi questo accesso?', testo: s.corrente ? 'Esci dalla console su questo dispositivo.' : `${s.dispositivo} esce subito dalla console.`, azione: 'Chiudi' }))) return;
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
          if (!(await conferma({ titolo: 'Togli questa passkey?', testo: `«${p.nome}» non apre più la console e i suoi accessi si chiudono. Non si può annullare.`, azione: 'Togli', scrivi: p.nome }))) return;
          try { await api(`/api/admin/passkey/${encodeURIComponent(p.id)}`, { metodo: 'DELETE' }); avviso('Passkey tolta.'); caricaChiavi(); caricaAccessi(); }
          catch (e){ avviso(testoErrore(e), 'errore'); }
        } } }, 'Togli') : null) },
      ], passkey),
      el('p.nota', {}, 'Aggiungere o togliere una passkey chiede di confermare con una passkey se non l’hai fatto negli ultimi 5 minuti. L’ultima passkey attiva non si può togliere. Se le perdi tutte: cambia il segreto BACKOFFICE_CHIAVE in Cloudflare e attiva di nuovo la console.'));
  }

  await Promise.all([caricaAccessi(), caricaChiavi()]);
  return el('div.blocco', {}, testa('Sicurezza', 'Chi è dentro la console e con quali passkey.'), accessi, chiavi);
}
