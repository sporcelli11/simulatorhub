// DA CONVERTIRE (docs/gaming-hub/redesign/14-informazioni-come-entita.md §8): i posti già noti che non rispettano
// ancora le regole delle informazioni come entità. Sono il lavoro di chi converte gli schermi: chi converte uno schermo
// TOGLIE le sue righe da qui, e la lista deve arrivare vuota. Non si aggiungono righe: se un controllo scatta su una
// cosa nuova, si corregge la cosa.
//   DA_CONVERTIRE  controlli nella pagina (pageAudit/problemi di misure.mjs): problemi() non li segnala, li conta e a
//                  fine giro stampa quante volte ognuno è scattato («da convertire: …»)
//   STATICI        conteggi nei file (test/hub/informazioni.test.mjs): non possono crescere; chi converte abbassa il
//                  numero (o toglie la riga quando arriva a 0)
//   ECCEZIONI      cose che restano così per sempre, con il motivo (non sono da convertire)
// Uno schema vale se è un pezzo del percorso dell'elemento come lo scrive misure.mjs («div.tv-tavolo > span.conta»)
// oppure, per i controlli sulle icone, «ico:<chiave>».

/** regola → schemi. Le regole sono l'inizio dei messaggi di problemi(). */
export const DA_CONVERTIRE = Object.freeze({
  // TV a 1920×1080: testi informativi ≥ 28 px (prima la soglia era 24)
  'testo TV': [],
  // mai aria-label su p, span, div (e simili) senza un ruolo: il lettore di schermo lo ignora o lo legge a metà
  'aria-label senza ruolo': [
    'div.carta', 'span.carta',                   // cardHTML (cards.js): le carte div/span hanno il nome senza ruolo (role="img")
  ],
  // il nome di un collegamento o di un pulsante comincia con il testo che si vede (WCAG 2.5.3)
  'nome che non comincia dal testo visibile': [],
  // icona + solo numero: ammessa solo per persone e orologio (CON_NUMERO di icons.js). I conti della partita sono da
  // portare a numero + parola («12 prese», «3 punti») o alla parola sola, dove lo spazio c'è
  'icona e numero nudo': [],
  // accanto a un valore solo le icone di CON_VALORE (meno di 12)
  'icona fuori dal vocabolario dei valori': [],
  // i chip sono solo azioni e filtri: un chip che non si tocca diventa un'etichetta
  'chip che non si tocca': [],
  // le etichette non si toccano: niente cursore a mano, niente tabindex
  'etichetta che si tocca': [],
  // niente pallini senza parola: lo stato è una parola (stato() di dati.js); le coppie hanno forme diverse (● e ■)
  'pallino senza parola': [],
  // una scadenza non dice mai «mezzanotte» (formati.js, scadenza())
  mezzanotte: [],
});

/** regola → { file: quanti }. */
export const STATICI = Object.freeze({
  // tag di apertura <p|span|div|small|b|i|strong|em … aria-label=…> senza role, scritti nel sorgente: un ruolo
  // (role="img", role="group") o il testo nascosto (soloVoce() di dati.js)
  'aria-label senza ruolo': {},
});

/** regola → { schema: motivo }. Restano: non sono difetti. */
export const ECCEZIONI = Object.freeze({
  'icona e numero nudo': {
    'span.conta': 'i conti della partita (le pillole di conta(), frasi.js): icona e numero senza la parola valgono in tutti i giochi, scelta dell\u2019utente dell\u201911/12 dopo quella del 10/12 sui posti. La parola resta nell\u2019aria-label',
    'span.mr-gett': 'i gettoni dei premi del Mercante: icona e numero, stessa scelta dell\u201911/12',
    'span.sc-mazzo': 'il mazzo della Scopa sulla TV: il solo numero, richiesta dell\u2019utente del 10/12 notte («troppe informazioni, troppo testo»); sul telefono ha la parola',
    'conti-riga': 'i conti degli altri ai posti (.conti-riga): icona e numero senza la parola per scelta dell\u2019utente del 10/12 (con le parole erano troppi e ai lati uscivano dallo schermo; sulla TV «troppo testo»). Le parole restano nei tuoi conti, nella barra in alto, e nell\u2019aria-label della pillola',
  },
  'pallino senza parola': {
    'span.squadra': 'il segno della coppia (● la gialla, ■ l\u2019azzurra) accanto al nome: dice la coppia con la forma, non uno stato',
  },
});

const conteggi = new Map();
let stampa = false;
/** true se la regola ha uno schema che vale per la chiave (percorso + « ico:<chiave>»); conta le volte. */
export function daConvertire(regola, chiave){
  for (const [lista, tipo] of [[DA_CONVERTIRE[regola] || [], 'da convertire'], [Object.keys(ECCEZIONI[regola] || {}), 'eccezione']]){
    const s = lista.find((x) => chiave.includes(x));
    if (!s) continue;
    if (tipo === 'da convertire'){
      const k = `${regola} · ${s}`;
      conteggi.set(k, (conteggi.get(k) || 0) + 1);
      if (!stampa && typeof process !== 'undefined' && process.on){
        stampa = true;
        process.on('exit', () => { console.log(`da convertire (tools/e2e/lib/da-convertire.mjs): ${[...conteggi].map(([x, n]) => `${x} ×${n}`).join(' · ')}`); });
      }
    }
    return true;
  }
  return false;
}
/** I posti da convertire incontrati finora: [[«regola · schema», volte], …]. */
export const riepilogoDaConvertire = () => [...conteggi];
