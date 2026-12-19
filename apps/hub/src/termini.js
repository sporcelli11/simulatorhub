// Desco · i termini d'uso (versione del 19/12/2026, scritta da LEG per l'accensione degli account in produzione).
// Il testo è lo stesso di docs/legale/termini-d-uso.md, che dice anche le fonti lette, le scelte fatte, che cosa non è
// verificato e che cosa deve rileggere un avvocato. NON è un parere legale: è un testo di buona pratica da far
// rileggere. Il nome del titolare non sta qui: è nell'informativa di Iubenda (INFORMATIVA in conto.js), e la pagina
// che mostra questi termini deve avere in fondo i link all'informativa e alla cookie policy. L'indirizzo e la frase
// «possono giocare tutti, per registrarsi almeno 14 anni» li ha dati Sergio il 19/12/2026, dopo che un amico legale ha
// detto che per ora i testi vanno bene: aggiunte dello stesso giorno, che non cambiano che cosa si accetta, quindi la
// versione resta quella.
// Quando il testo cambia: nuova `versione` (la data) e lo stesso valore in services/api/src/consensi.js
// (VERSIONI_TESTI.termini), così chi ha un account li riaccetta.
export const TERMINI = Object.freeze({
  versione: '2026-12-19',
  aggiornati: '19 dicembre 2026',
  sezioni: Object.freeze([
    { titolo: 'Chi gestisce Desco', punti: [
      'Desco è il sito desco.games. Lo gestisce una persona: il titolare indicato nell’informativa sulla privacy, che trovi in fondo a questa pagina.',
      'L’indirizzo del titolare è piazza della Repubblica, 76125 Trani (BT), Italia.',
      'In questi termini «noi» è chi gestisce Desco e «tu» sei chi usa Desco, con un account o da ospite.',
      'Per una domanda, una segnalazione o una richiesta sui tuoi dati scrivi a privacy@desco.games. Le email le legge una persona, che ti risponde.',
    ] },
    { titolo: 'Che cos’è Desco', punti: [
      'Desco porta nel browser i giochi di carte e da tavolo della tradizione italiana. Non devi installare niente.',
      'La TV o il computer fa da tavolo e lo vedono tutti. Il telefono di ognuno tiene le sue carte.',
      'Puoi giocare con chi è nella stessa stanza, con chi è lontano oppure da solo contro il computer.',
      'Quando usi Desco accetti questi termini. Se crei un account, li accetti anche con la casella del modulo.',
      'Oggi su Desco si gioca senza pagare. Se un giorno alcune cose saranno a pagamento, lo diremo prima e in modo chiaro, e prima di pagare potrai leggere le condizioni di quell’acquisto.',
    ] },
    { titolo: 'Giocare da ospite', punti: [
      'Per sederti al tavolo di un altro, per giocare da solo e per fare un giro di prova non serve un account: scegli un nome e un animale.',
      'Il nome, l’animale e il tuo cammino restano sul tuo telefono. Se cancelli i dati del browser o cambi telefono, li perdi.',
      'Al tavolo gli altri giocatori vedono il nome e l’animale che hai scelto.',
      'A Desco possono giocare tutti, a ogni età. Per registrarti, cioè per creare un account, devi avere almeno 14 anni.',
    ] },
    { titolo: 'L’account', punti: [
      'L’account serve per aprire un tavolo con gli amici. Per entrare al tavolo di un altro e per giocare da solo non serve.',
      'Per creare un account devi avere almeno 14 anni. Se hai meno di 18 anni, leggi questi termini insieme a un genitore.',
      'Nel modulo scrivi i tuoi dati veri: nome, cognome, data di nascita e gli altri che il modulo chiede. Se cambiano, li correggi nel profilo.',
      'Ogni persona può avere un solo account. L’account è tuo e di nessun altro: non lo prestare, non lo vendere e non lo passare ad altri.',
      'Scegli una password che non usi su altri siti e non dirla a nessuno. Se pensi che qualcuno l’abbia scoperta, cambiala dal profilo e scrivici.',
      'Ti mandiamo un link per confermare l’email. Le tue partite entrano nelle statistiche, e nelle classifiche quando ci saranno, solo dopo la conferma. Un account che non conferma l’email entro 7 giorni si cancella da solo.',
      'Al tavolo gli altri vedono solo il tuo nome al tavolo e l’animale. Il cognome, la data di nascita, il sesso, la città e l’email non li vede nessun altro giocatore.',
    ] },
    { titolo: 'Come ci si comporta', punti: [
      'Scegli un nome che non offende nessuno. Non usare il nome di un’altra persona per farti passare per lei.',
      'Nei nomi, nelle leghe e nei giochi in cui si scrivono parole non mettere insulti, minacce, parole d’odio, contenuti sessuali, pubblicità o dati personali di altre persone.',
      'Non barare. Non usare programmi che giocano o suggeriscono al posto tuo, non accordarti con altri giocatori per far vincere qualcuno e non usare più di un account.',
      'Non provare a entrare dove non puoi, a vedere le carte degli altri, a bloccare il sito o a mandargli richieste con programmi automatici.',
      'Non usare Desco per giocare con una posta in denaro o in cose di valore, nemmeno con un accordo fatto fuori dal sito.',
      'Chi apre il tavolo, il capotavola, può cambiare un nome che non va, togliere un posto dal tavolo e spegnere le reazioni sulla TV.',
    ] },
    { titolo: 'Segnalazioni e decisioni', punti: [
      'Al tavolo un filtro automatico rifiuta i nomi che contengono le parole offensive più comuni. Non prende tutto: il resto lo decidono il capotavola al tavolo e una persona di Desco per le segnalazioni.',
      'Se vedi un nome offensivo o qualcosa di illegale, scrivi a privacy@desco.games. Dicci dove l’hai visto (il codice del tavolo o il nome della lega), che cosa hai visto e perché secondo te non va.',
      'Leggiamo ogni segnalazione, ti diciamo che l’abbiamo ricevuta e poi che cosa abbiamo deciso.',
      'Se togliamo un nome o limitiamo un account, lo facciamo in proporzione a quello che è successo. Se abbiamo un modo per scriverti, ti diciamo il perché, e puoi risponderci per chiederci di rivedere la decisione.',
    ] },
    { titolo: 'Gettoni e Descoin', punti: [
      'In alcuni giochi la tradizione vuole una posta. Su Desco al suo posto ci sono i gettoni: li dà il tavolo all’inizio e finiscono con la partita.',
      'I gettoni non valgono niente fuori dalla partita. Non si cambiano in denaro, in premi o in altre cose, e non passano a un’altra partita.',
      'Con l’account ricevi Descoin giocando. I Descoin servono solo dentro Desco: non sono denaro, non si cambiano in denaro o in premi veri e non si possono passare a un’altra persona.',
      'Come si ricevono i Descoin e a che cosa servono può cambiare quando cambia Desco. Se cancelli l’account, i Descoin e i traguardi dell’account si cancellano con lui.',
    ] },
    { titolo: 'Le regole dei giochi', punti: [
      'Le regole sono quelle della tradizione. Le varianti si scelgono prima del «Via!» e le trovi in «Tutte le regole» di ogni gioco.',
      'Le carte le dà il tavolo e i punti li conta il tavolo. Il telefono ti mostra le mosse che puoi fare.',
      'Se il capotavola lo sceglie prima del «Via!», chi resta scollegato per più di un minuto viene sostituito dal computer, e il posto resta suo. Se il tavolo ha un tempo per mossa e il tempo finisce, la mossa la fa il computer.',
      'A partita finita puoi aprire «Controlla la partita» e vedere il mazzo sigillato, con le mosse e le carte di tutti: così controlli che nessuno abbia cambiato le carte durante la partita.',
      'Se pensi che una regola sia sbagliata, scrivici e la controlliamo sulle fonti. Il risultato di una partita già finita resta com’è.',
    ] },
    { titolo: 'Il servizio e i cambiamenti', punti: [
      'Desco cambia nel tempo. Possiamo aggiungere, cambiare o togliere giochi e funzioni per migliorare il sito, per correggere errori, per la sicurezza o per seguire la legge.',
      'Facciamo il possibile perché Desco funzioni sempre, ma il sito si può fermare per lavori o per guasti, e una partita in corso può andare persa.',
      'Un tavolo si cancella da solo quando nessuno è più collegato e da 6 ore nessuno fa niente.',
      'Per giocare ti servono un browser aggiornato e una connessione. Per collegare la TV puoi usare Google Cast o AirPlay: sono servizi di Google e di Apple, con le loro condizioni, e non dipendono da noi.',
      'Se un giorno decidiamo di chiudere Desco, lo scriviamo sul sito almeno 30 giorni prima, tranne quando ce lo impedisce la legge o un motivo grave.',
    ] },
    { titolo: 'Chiudere l’account', punti: [
      'Puoi cancellare l’account quando vuoi, dal profilo, con la tua password.',
      'Quando lo cancelli se ne vanno i tuoi dati personali, i Descoin e i traguardi. Le partite giocate restano, ma senza il tuo nome. I dettagli sono nell’informativa sulla privacy.',
      'Possiamo sospendere o chiudere un account se chi lo usa non rispetta questi termini in modo grave o più volte: per esempio se bara, se offende o minaccia, se attacca il sito o se ha meno di 14 anni.',
      'Quando è possibile ti avvisiamo prima e ti diciamo il perché. Nei casi gravi possiamo chiudere subito. Puoi sempre risponderci per chiederci di rivedere la decisione.',
      'Se abbiamo chiuso il tuo account perché non hai rispettato questi termini, non puoi aprirne un altro senza il nostro permesso.',
    ] },
    { titolo: 'Responsabilità', punti: [
      'Rispondiamo dei danni che causiamo, come prevede la legge. Niente in questi termini toglie o riduce i diritti che la legge ti dà come consumatore.',
      'Nei limiti che la legge permette, non rispondiamo dei problemi che non dipendono da noi: la tua connessione, il tuo telefono o la tua TV, i servizi di altri e quello che altri giocatori fanno contro questi termini.',
      'Tu rispondi di quello che scrivi su Desco e di come usi il tuo account.',
    ] },
    { titolo: 'Che cosa è di Desco', punti: [
      'Le carte, le figure, i disegni, i suoni, i testi, il nome e il logo di Desco li abbiamo fatti noi o li usiamo con il permesso di chi li ha fatti. Non puoi copiarli o usarli fuori da Desco senza chiederci il permesso.',
      'I giochi della tradizione non sono di nessuno. Desco ne propone una sua versione, con carte disegnate da zero.',
      'Puoi fare foto, schermate e video delle tue partite e condividerli, anche sui social.',
      'I nomi che scrivi restano tuoi. Ci permetti di mostrarli agli altri giocatori, solo per far funzionare il tavolo, le leghe e, quando ci saranno, le classifiche.',
    ] },
    { titolo: 'I tuoi dati', punti: [
      'Che cosa facciamo con i tuoi dati lo spiega l’informativa sulla privacy. Che cosa resta nel browser lo spiega la cookie policy. Le trovi tutte e due in fondo a questa pagina.',
    ] },
    { titolo: 'Quando cambiano questi termini', punti: [
      'Quando cambiamo questi termini cambiamo anche la data in cima alla pagina. Le modifiche non valgono per il passato.',
      'Se hai un account, dopo un cambiamento ti chiediamo di leggerli e di accettarli di nuovo prima di continuare. Se non li accetti, puoi cancellare l’account.',
      'Se giochi da ospite, valgono i termini pubblicati il giorno in cui giochi.',
    ] },
    { titolo: 'Legge e giudice', punti: [
      'Questi termini seguono la legge italiana. Se vivi in un altro Paese dell’Unione europea, ti restano le tutele che ti dà la legge del tuo Paese.',
      'Se c’è un problema, scrivici prima a privacy@desco.games: proviamo a risolverlo insieme.',
      'Se non ci riusciamo e tu usi Desco come consumatore, il giudice è quello del luogo in cui vivi.',
    ] },
    { titolo: 'Contatti', punti: [
      'Per domande, segnalazioni, richieste sui tuoi dati e problemi con l’account scrivi a privacy@desco.games.',
    ] },
  ].map((s) => Object.freeze({ titolo: s.titolo, punti: Object.freeze(s.punti) }))),
});
