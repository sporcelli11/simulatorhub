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
  'testo TV': [
    'li.riga > small.ruolo',                     // TV in attesa: «capotavola» accanto al nome (26 px)
    'div.tv-trasmetti > button.btn',             // TV in attesa: «Come si fa», «Schermo intero» (27 px)
    'header.tv-barra > span.tv-codicino',        // barra della TV in partita: «Tavolo ABCDE» (27 px)
    'div.ts-punteggio >',                        // Tressette: «4 prese», «Si vince a 21 · smazzata 1 · …» (24 px)
    'span.s4-etichetta',                         // Scala 40: «Mazziere» (24 px)
    'div.sn-info > span',                        // Scopone: «Smazzata 1» (24 px)
    'span.sc-punto', 'span.sn-punto',            // Scopa e Scopone, tabella della smazzata: «+1» (24 px)
    'td > small', 'th > small',                  // tabelle dei punti a fine smazzata (24 px)
    'span.mr-mini.mr-vende > small',             // Mercante in rete: il prezzo sotto la figura (24 px)
  ],
  // mai aria-label su p, span, div (e simili) senza un ruolo: il lettore di schermo lo ignora o lo legge a metà
  'aria-label senza ruolo': [
    'div.carta', 'span.carta',                   // cardHTML (cards.js): le carte div/span hanno il nome senza ruolo (role="img")
    'div.bu-gioco', 'span.bu-fila-scarti',       // Burraco: i giochi calati, il monte degli scarti
    'div.cartella',                              // Tombola: la cartella
    'div.mr-monte', 'div.mr-premi', 'span.mr-chi.chi > span.chi-nome', 'span.mr-minis',   // Mercante in rete
    'div.rm-mazzetto', 'div.rm-tavola',          // Rubamazzo
    'div.s4-calate', 'div.s4-mazzo.s4-pozzo',    // Scala 40
    'div.sc-tavola', 'div.sn-tavola',            // Scopa, Scopone: «Carte in tavola»
    'span.ts-pila',                              // Tressette: «Ultima presa»
  ],
  // il nome di un collegamento o di un pulsante comincia con il testo che si vede (WCAG 2.5.3)
  'nome che non comincia dal testo visibile': [
    'button.bu-mucchio.bu-tallone',              // Burraco: si vede «Tallone 36», si legge «Pesca dal tallone: 36 carte»
    'button.bu-pillola',                         // Burraco: si vede «Valore», si legge «Ordina per valore»
    'button.btn.mr-btn',                         // Mercante in rete: si vede «15», si legge «Compra … per 15 gettoni»
  ],
  // icona + solo numero: ammessa solo per persone e orologio (CON_NUMERO di icons.js). I conti della partita sono da
  // portare a numero + parola («12 prese», «3 punti») o alla parola sola, dove lo spazio c'è
  'icona e numero nudo': [
    'span.conta',                                // conta() di frasi.js: tutti i conti dei giochi, sul telefono e sulla TV
    'ol.fine-punti',                             // la classifica di fine partita (icona + numero in <b>)
    'div.mr-premio', 'div.mr-monte', 'span.mr-cartellino', 'span.mr-caro', 'button.btn.mr-btn',   // Mercante in rete
    'span.sm-delta',                             // Sette e mezzo: i gettoni vinti o persi nella mano
  ],
  // accanto a un valore solo le icone di CON_VALORE (meno di 12)
  'icona fuori dal vocabolario dei valori': [],
  // i chip sono solo azioni e filtri: un chip che non si tocca diventa un'etichetta
  'chip che non si tocca': [],
  // le etichette non si toccano: niente cursore a mano, niente tabindex
  'etichetta che si tocca': [],
  // niente pallini senza parola: lo stato è una parola (stato() di dati.js); le coppie hanno forme diverse (● e ■)
  'pallino senza parola': [
    'i.sn-pallino',                              // Scopone: le due coppie sono due tondi di colore diverso: usare .squadra (● e ■)
  ],
  // una scadenza non dice mai «mezzanotte» (formati.js, scadenza())
  mezzanotte: [],
});

/** regola → { file: quanti }. */
export const STATICI = Object.freeze({
  // tag di apertura <p|span|div|small|b|i|strong|em … aria-label=…> senza role, scritti nel sorgente: un ruolo
  // (role="img", role="group") o il testo nascosto (soloVoce() di dati.js)
  'aria-label senza ruolo': {
    'games/burraco/ui.js': 2,
    'games/mercante-in-rete/ui.js': 8,
    'games/rubamazzo/ui.js': 1,
    'games/scala-40/ui.js': 3,
    'games/scopa/ui.js': 1,
    'games/scopone/ui.js': 1,
    'games/tombola/ui.js': 1,
    'games/tressette/ui.js': 1,
  },
});

/** regola → { schema: motivo }. Restano: non sono difetti. */
export const ECCEZIONI = Object.freeze({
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
