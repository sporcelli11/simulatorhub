// Desco · termini e condizioni d'uso (versione del 23/12/2026: articoli e punti numerati, riassunto in cima).
// Riscritti su richiesta dell'utente guardando i termini di altri giochi online, solo per la struttura e per i temi:
// nessuna frase è copiata. Lo stesso testo è in docs/legale/termini-d-uso.md, con le fonti, le scelte fatte, ciò che non
// è verificato e i punti per un avvocato. NON è un parere legale. Il nome del titolare non sta qui: è nell'informativa di
// Iubenda (INFORMATIVA in conto.js), e la pagina ha in fondo i link all'informativa e alla cookie policy.
// Quando il testo cambia: nuova `versione` (la data, e «.2» se è la seconda dello stesso giorno) e lo stesso valore in services/api/src/consensi.js
// (VERSIONI_TESTI.termini), così chi ha un account li riaccetta.
// I numeri («4», «4.2») li mette la pagina (conto.js). Un punto è una frase, oppure { testo, voci } per un elenco a), b)…
// `id` serve al codice: l'articolo «account» riceve la riga dei fornitori accesi (Google…). «{art:id}» diventa il numero.
export const TERMINI = Object.freeze({
  versione: '2026-12-31',
  aggiornati: '31 dicembre 2026',
  breve: Object.freeze([
    'Per giocare non serve un account. Per crearne uno devi avere almeno 14 anni.',
    'Gioca pulito: niente imbrogli, niente offese e nessuna posta in denaro.',
    'I gettoni e i Descoin servono solo dentro Desco. Non sono denaro.',
    'Se non rispetti i termini possiamo limitare o chiudere il tuo account. Ti diciamo il perché e puoi chiederci di rivedere la decisione.',
    'Puoi cancellare il tuo account quando vuoi, dal profilo.',
  ]),
  sezioni: Object.freeze([
    { id: 'chi', titolo: 'Chi siamo e a che cosa servono i termini', punti: [
      'Desco è il servizio di giochi che trovi sul sito desco.games. Lo gestisce una persona: è il titolare indicato nell’informativa sulla privacy, che trovi in fondo a questa pagina. Il suo indirizzo è piazza della Repubblica, 76125 Trani (BT), Italia.',
      'Questi termini sono il contratto fra te e chi gestisce Desco. «Noi» è chi gestisce Desco, «tu» sei chi lo usa, con un account o da ospite.',
      'Quando usi Desco accetti questi termini. Se crei un account, li accetti anche con la casella del modulo.',
    ] },
    { id: 'servizio', titolo: 'Che cosa puoi fare su Desco', punti: [
      'Desco porta nel browser i giochi di carte e da tavolo della tradizione. La TV o il computer fa da tavolo e lo vedono tutti, il telefono di ognuno tiene le sue carte.',
      'Puoi giocare con chi è nella stessa stanza, con chi è lontano oppure da solo contro il computer. Puoi anche organizzare una lega con i tuoi amici.',
      'Puoi anche aprire un tavolo a tutti: chi è su Desco in quel momento lo vede e può sedersi. Un tavolo è aperto a tutti solo se lo sceglie chi l’ha aperto.',
      'Ti servono un browser aggiornato e una connessione a internet. Il costo della connessione è quello del tuo operatore.',
      'Oggi su Desco si gioca senza pagare. Se un giorno qualcosa sarà a pagamento, lo diremo prima e in modo chiaro, e potrai leggere le condizioni di quell’acquisto prima di pagare.',
      'Desco è fatto per giocare in famiglia, con gli amici e da soli. Se vuoi usarlo per la tua attività o per un evento a pagamento, scrivici prima.',
    ] },
    { id: 'ospite', titolo: 'Giocare da ospite', punti: [
      'Per sederti al tavolo di un altro, per giocare da solo e per fare un giro di prova non serve un account: scegli un nome e un animale.',
      'Il nome, l’animale e i tuoi progressi da ospite restano sul tuo telefono. Se cancelli i dati del browser o cambi telefono, li perdi e noi non possiamo recuperarli.',
      'Anche chi gioca da ospite rispetta questi termini.',
    ] },
    { id: 'account', titolo: 'L’account', punti: [
      'L’account serve per aprire un tavolo con gli amici, per ricevere Descoin e per entrare nelle classifiche.',
      'Quando ti registri scrivi dati veri. Se cambiano, li correggi nel profilo.',
      'Ogni persona può avere un solo account. L’account è personale: non lo puoi prestare, vendere o passare a un’altra persona.',
      'Scegli una password che non usi su altri siti e non dirla a nessuno. Se pensi che qualcuno sia entrato nel tuo account, cambia la password e scrivici subito.',
      'Se ti registri con l’email, ti mandiamo un link per confermarla. Le tue partite entrano nelle statistiche e nelle classifiche solo dopo la conferma. Se non confermi l’email entro 7 giorni, l’account si cancella.',
      'Al tavolo e nelle classifiche gli altri vedono il tuo nome al tavolo e il tuo animale. Il cognome, l’email, la data di nascita e gli altri dati della registrazione non li vede nessun altro giocatore.',
    ] },
    { id: 'minori', titolo: 'Minori e genitori', punti: [
      'A Desco possono giocare tutti, a ogni età. Per creare un account devi avere almeno 14 anni.',
      'Se hai meno di 18 anni, leggi questi termini con un genitore o con chi si prende cura di te prima di creare l’account.',
      'Ai genitori chiediamo di sapere con chi giocano i figli, soprattutto quando giocano a distanza.',
      'Ai tavoli aperti a tutti si può giocare con persone che non si conoscono. Non si può scrivere agli altri, e ognuno si chiama come il suo animale.',
      'Se sei un genitore e tuo figlio ha creato un account senza avere 14 anni, scrivici a privacy@desco.games. Controlliamo e lo cancelliamo. Per i figli fra i 14 e i 17 anni puoi scriverci allo stesso indirizzo se qualcosa ti preoccupa.',
    ] },
    { id: 'gioco', titolo: 'Giocare pulito', punti: [
      { testo: 'Su Desco si gioca in modo leale. Non puoi:', voci: [
        'usare programmi che giocano al posto tuo o ti suggeriscono le mosse;',
        'metterti d’accordo con altri per far vincere qualcuno o per salire in classifica;',
        'usare più account, o l’account di un altro, per avere un vantaggio;',
        'guardare le carte degli altri o provare a scoprirle con mezzi tecnici;',
        'approfittare di un errore di Desco: se ne trovi uno, scrivici.',
      ] },
      'Se devi lasciare una partita, avvisa gli altri al tavolo. Chi lascia apposta le partite per rovinarle agli altri non rispetta questi termini.',
      'Non puoi usare Desco per giocare con una posta in denaro o in cose di valore, nemmeno con un accordo fatto fuori dal sito.',
    ] },
    { id: 'condotta', titolo: 'Rispettare gli altri e il sito', punti: [
      { testo: 'Nei nomi, nelle leghe, nelle parole che scrivi durante i giochi e nei messaggi che ci mandi non puoi mettere:', voci: [
        'insulti, minacce, molestie o parole d’odio contro una persona o un gruppo;',
        'contenuti sessuali o violenti, o qualsiasi cosa vietata dalla legge;',
        'dati personali di altre persone, come cognome, indirizzo o numero di telefono;',
        'il nome di un’altra persona o di un’azienda per farti passare per lei;',
        'pubblicità o link ad altri siti.',
      ] },
      { testo: 'Per proteggere Desco e chi ci gioca, non puoi:', voci: [
        'entrare in parti del sito, in tavoli o in account che non sono aperti a te;',
        'bloccare o rallentare il sito, o aggirare le sue protezioni;',
        'copiare i dati di Desco o creare account con programmi automatici.',
      ] },
      'Se vuoi segnalarci un problema di sicurezza, scrivici senza provarlo sugli altri giocatori e senza raccontarlo in pubblico prima che l’abbiamo risolto.',
    ] },
    { id: 'testi', titolo: 'I nomi e i testi che scrivi', punti: [
      'I nomi e i testi che scrivi restano tuoi e ne sei responsabile tu.',
      'Ci permetti di salvarli e di mostrarli agli altri giocatori solo per far funzionare i tavoli, le leghe e le classifiche, e solo finché servono a questo.',
      'Se ci mandi un’idea o un’opinione su Desco, possiamo usarla per migliorare il servizio senza doverti un compenso.',
    ] },
    { id: 'decisioni', titolo: 'Segnalazioni e decisioni', punti: [
      'Al tavolo un filtro automatico rifiuta i nomi con le parole offensive più comuni. Il capotavola, cioè chi apre il tavolo, può cambiare un nome che non va, togliere un posto e spegnere le reazioni.',
      'Se vedi un’offesa, un imbroglio o qualcosa di illegale, scrivi a privacy@desco.games. Dicci dove l’hai visto (il codice del tavolo o il nome della lega), che cosa hai visto e perché secondo te non va.',
      'Una persona legge ogni segnalazione. Ti scriviamo che l’abbiamo ricevuta e poi che cosa abbiamo deciso.',
      'A un tavolo aperto a tutti puoi segnalare un giocatore anche dal menu del tavolo. Queste segnalazioni non le legge una persona: le conta il tavolo. Se un giocatore è segnalato da due persone, o se lo toglie il capotavola, lascia quel tavolo e non può rientrare. Può sedersi agli altri tavoli.',
      { testo: 'Se qualcuno non rispetta questi termini, guardiamo quanto è grave, se è già successo e se l’ha fatto apposta. Poi possiamo:', voci: [
        'avvisarlo;',
        'cambiare o togliere un nome o un testo;',
        'sospendere il suo account;',
        'chiudere il suo account.',
      ] },
      'Prima di chiudere un account avvisiamo chi lo usa, quando è possibile. Possiamo sospenderlo o chiuderlo subito nei casi gravi: per esempio minacce, attacchi al sito, imbrogli ripetuti o un’età sotto i 14 anni.',
      'Se limitiamo il tuo account ti diciamo il perché. Se non sei d’accordo rispondici: una persona riguarda la decisione e ti scrive l’esito. Puoi sempre rivolgerti anche a un giudice.',
      'Chi ha un account sospeso o chiuso per questi motivi non può aprirne un altro senza il nostro permesso.',
    ] },
    { id: 'regole', titolo: 'Regole, risultati e computer', punti: [
      'Le regole sono quelle della tradizione. Le varianti si scelgono prima del «Via!» e si leggono in «Tutte le regole» di ogni gioco.',
      'Le carte le dà il tavolo, a caso, e i punti li conta il tavolo. A partita finita puoi aprire «Controlla la partita» e vedere che nessuno ha cambiato le carte.',
      'Quando giochi contro il computer, il computer segue le stesse regole tue e non vede le tue carte.',
      { testo: 'Per non fermare il tavolo, il computer può giocare al posto di una persona:', voci: [
        'se il capotavola ha scelto questa opzione e la persona resta scollegata per più di un minuto: il posto resta suo e quando torna riprende a giocare;',
        'se il tavolo ha un tempo per ogni mossa e il tempo finisce;',
        'nei giochi con il computer, se il tavolo non ha un tempo e chi deve giocare non fa niente per 3 minuti.',
      ] },
      'Se chiudi la pagina, dopo un minuto il computer comincia a giocare al posto tuo. Se torni entro 5 minuti riprendi il posto, altrimenti lasci la partita. Nei giochi senza il computer, se ci sono altre persone al tavolo, la lasci dopo un minuto.',
      'Se pensi che una regola sia sbagliata, scrivici e la controlliamo sulle fonti. Il risultato di una partita finita resta com’è, tranne quando dobbiamo toglierlo per un imbroglio o per un errore di Desco.',
    ] },
    { id: 'descoin', titolo: 'Gettoni e Descoin', punti: [
      'In alcuni giochi la tradizione vuole una posta. Su Desco al suo posto ci sono i gettoni: li dà il tavolo all’inizio e finiscono con la partita.',
      'I Descoin sono i punti che ricevi giocando con un account. Servono solo dentro Desco.',
      'I gettoni e i Descoin non sono denaro. Non si cambiano in denaro, in premi o in altre cose di valore, e non si possono vendere o passare a un’altra persona.',
      'Possiamo cambiare come si ricevono i Descoin e a che cosa servono, per tenere il gioco equilibrato o perché cambia Desco. Se il cambiamento è importante, lo diciamo prima sul sito.',
      'Se cancelli l’account, i Descoin e i traguardi si cancellano con lui.',
    ] },
    { id: 'proprieta', titolo: 'Che cosa è di Desco e che cosa puoi farne', punti: [
      'Il nome e il logo di Desco, le carte, i disegni, i suoni, i testi e i programmi sono nostri o li usiamo con il permesso di chi li ha fatti. I giochi della tradizione, invece, non sono di nessuno.',
      'Ti diamo il permesso di usare Desco per giocare. Il permesso è personale e vale finché rispetti questi termini.',
      'Senza il nostro permesso scritto non puoi copiare Desco, venderlo, modificarlo o usare le sue carte e i suoi disegni in un altro prodotto, tranne quando la legge te lo permette.',
      'Puoi fare foto, schermate e video delle tue partite e pubblicarli, anche sui social e nelle dirette. Prima chiedi il permesso alle persone che si vedono o si sentono, e non far credere che il video sia nostro.',
    ] },
    { id: 'altri', titolo: 'Servizi di altri', punti: [
      'Per collegare la TV puoi usare Google Cast, che è di Google, o AirPlay, che è di Apple. Quando li usi valgono anche le loro condizioni.',
      'Non gestiamo questi servizi. Se uno smette di funzionare, proviamo a darti un altro modo per giocare: per esempio puoi aprire desco.games nel browser della TV.',
    ] },
    { id: 'cambiamenti', titolo: 'Come cambia Desco', punti: [
      'Ci impegniamo a far funzionare bene Desco, ma non possiamo promettere che sia sempre raggiungibile. Il sito si può fermare per lavori o per un guasto, e una partita in corso può andare persa.',
      'Un tavolo si chiude e si cancella da solo quando nessuno è collegato da 5 minuti, oppure quando per almeno 10 minuti nessuno gioca e nessuno risponde all’avviso che compare sullo schermo. Se è collegata solo una TV, il tavolo può restare aperto fino a 30 minuti.',
      'Possiamo aggiungere, cambiare o togliere giochi e funzioni per migliorare il servizio, correggere errori, proteggere il sito o seguire la legge. Per te questi cambiamenti non hanno un costo.',
      'Se un cambiamento toglie qualcosa di importante a chi ha un account, lo diciamo prima, con un anticipo ragionevole. Se non ti va bene, puoi cancellare l’account.',
      'Se decidiamo di chiudere Desco, lo diciamo almeno 30 giorni prima, così hai il tempo di scaricare i tuoi dati. Il preavviso può essere più breve solo se ce lo impone la legge o per un motivo grave.',
    ] },
    { id: 'chiusura', titolo: 'Quanto dura e come si chiude l’account', punti: [
      'Il contratto non ha una scadenza. Se giochi da ospite, finisce quando smetti di usare Desco.',
      'Puoi cancellare l’account quando vuoi, senza dare un motivo e senza costi: apri il profilo e scegli «Cancella l’account». Ti chiediamo la password o, se entri con un altro servizio e non hai una password, di accedere di nuovo.',
      'Prima di cancellarlo puoi scaricare i tuoi dati dal profilo.',
      'Quando l’account si chiude cancelliamo i tuoi dati personali, i Descoin e i traguardi. I risultati delle partite restano, ma senza il tuo nome. I dettagli sono nell’informativa sulla privacy.',
      'Noi possiamo chiudere un account solo nei casi scritti nell’articolo {art:decisioni} o quando chiudiamo Desco.',
    ] },
    { id: 'responsabilita', titolo: 'Responsabilità', punti: [
      'Rispondiamo dei danni che causiamo, come prevede la legge. Niente in questi termini toglie o riduce i diritti che la legge ti dà come consumatore.',
      'Non rispondiamo di quello che non dipende da noi, nei limiti che la legge permette: un guasto della tua connessione o dei tuoi dispositivi, un servizio di altri che non funziona, quello che fanno gli altri giocatori o un fatto che non potevamo prevedere né evitare.',
      'Tu rispondi di quello che scrivi su Desco e di come usi il tuo account.',
    ] },
    { id: 'dati', titolo: 'I tuoi dati', punti: [
      'L’informativa sulla privacy spiega quali dati usiamo, perché e per quanto tempo. La cookie policy spiega che cosa resta nel browser. Le trovi tutte e due in fondo a questa pagina.',
    ] },
    { id: 'modifiche', titolo: 'Quando cambiano questi termini', punti: [
      'Possiamo cambiare questi termini quando cambia Desco, quando cambia la legge, per la sicurezza o per spiegare meglio una cosa. In cima alla pagina trovi la data dell’ultima versione.',
      'I cambiamenti non valgono per il passato.',
      'Se hai un account, ti chiediamo di leggere e accettare i nuovi termini prima di continuare a usarlo. Se non li accetti, puoi scaricare i tuoi dati e cancellare l’account.',
      'Se giochi da ospite, valgono i termini pubblicati il giorno in cui giochi.',
    ] },
    { id: 'legge', titolo: 'Legge e giudice', punti: [
      'Questi termini seguono la legge italiana. Se vivi in un altro Paese dell’Unione europea, ti restano le tutele che la legge del tuo Paese ti dà.',
      'Se c’è un problema scrivici: proviamo a risolverlo insieme. Se non ci riusciamo e usi Desco come consumatore, decide il giudice del luogo in cui vivi.',
      'Se una parte di questi termini non è valida, le altre parti restano valide.',
    ] },
    { id: 'contatti', titolo: 'Contatti', punti: [
      'Per domande, segnalazioni, richieste sui tuoi dati e problemi con l’account scrivi a privacy@desco.games. Le email le legge una persona, che ti risponde in italiano.',
    ] },
  ].map((s) => Object.freeze({ ...s, punti: Object.freeze(s.punti.map((p) => (typeof p === 'string' ? p : Object.freeze({ testo: p.testo, voci: Object.freeze(p.voci) })))) }))),
});
/** Tutte le frasi di una sezione, comprese le voci degli elenchi. */
export const frasiDi = (s) => s.punti.flatMap((p) => (typeof p === 'string' ? [p] : [p.testo, ...p.voci]));
