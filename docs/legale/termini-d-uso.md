# Termini d'uso di Desco: testo, fonti e punti da far rileggere

Scritto da LEG (Legale e conformità) il 19/12/2026 per l'accensione degli account in produzione su `desco.games`.
Il testo visibile nell'app sta in `apps/hub/src/termini.js` (`TERMINI`); la parte 2 di questo documento è lo stesso
testo, generato da quel file.

**Chi scrive non è un avvocato.** Questo è un testo di buona pratica, scritto leggendo il codice, le norme sulle fonti
ufficiali e i termini di altre piattaforme. Non dice che Desco «è a norma»: dice che cosa è stato controllato e che
cosa no. I punti segnati **SERVE UN PARERE** (parte 5) vanno chiesti a un legale, e i primi della lista prima possibile.

## 1. Iubenda: si possono generare i termini con il piano di oggi? No

Controllato il 19/12/2026 con gli strumenti di Iubenda sul sito «desco.games» (id 4806632):

- Il piano del sito è `PKG-TIER-1`, attivo dal 18/12/2026 (`get_pricing_package`). Che corrisponda a «Essentials» è
  una deduzione dal nome e dal piano proposto in G24: l'API non dà il nome commerciale.
- Un documento «Terms & Conditions» per il sito esiste già (`get_terms_conditions`, id `tc-4806632`, creato il
  18/12/2026), ma la sua pagina pubblica dice che «non sono più attivi» (pagina pubblica dei termini del sito su
  iubenda.com, letta il 19/12/2026). Il documento è disattivato perché il piano non comprende il generatore.
- Sulla pagina dei prezzi di Iubenda (https://www.iubenda.com/it/prezzi, letta il 19/12/2026) il generatore di Termini
  e Condizioni c'è da **Advanced**: 21,99 € al mese con il pagamento mensile o 19,99 € al mese con quello annuale, IVA
  esclusa, per un sito. **Essentials** (5,99 € o 4,99 € al mese) comprende solo privacy e cookie policy.
- Quindi a costo zero non si può: niente è stato comprato, cambiato o creato su Iubenda. I termini li ha scritti LEG
  (parte 2). Se Sergio un giorno passa ad Advanced, il generatore di Iubenda si può usare come controllo in più, ma il
  testo di Desco resta questo, perché descrive come funziona davvero il codice.
- **Da sapere**: la pagina pubblica del documento disattivato è raggiungibile da chiunque conosca l'indirizzo e mostra
  il nome del titolare e l'email. Non è collegata da Desco. Se Sergio non la vuole, può cancellare il documento dei
  termini dal pannello di Iubenda (cancellare non costa; LEG non l'ha fatto perché non era chiesto).

## 2. Il testo

Lo stesso testo di `apps/hub/src/termini.js`, versione `2026-12-19`.

*Versione 2026-12-19, aggiornati il 19 dicembre 2026.*

### Chi gestisce Desco

- Desco è il sito desco.games. Lo gestisce una persona: il titolare indicato nell’informativa sulla privacy, che trovi in fondo a questa pagina.
- L’indirizzo del titolare è piazza della Repubblica, 76125 Trani (BT), Italia.
- In questi termini «noi» è chi gestisce Desco e «tu» sei chi usa Desco, con un account o da ospite.
- Per una domanda, una segnalazione o una richiesta sui tuoi dati scrivi a privacy@desco.games. Le email le legge una persona, che ti risponde.

### Che cos’è Desco

- Desco porta nel browser i giochi di carte e da tavolo della tradizione italiana. Non devi installare niente.
- La TV o il computer fa da tavolo e lo vedono tutti. Il telefono di ognuno tiene le sue carte.
- Puoi giocare con chi è nella stessa stanza, con chi è lontano oppure da solo contro il computer.
- Quando usi Desco accetti questi termini. Se crei un account, li accetti anche con la casella del modulo.
- Oggi su Desco si gioca senza pagare. Se un giorno alcune cose saranno a pagamento, lo diremo prima e in modo chiaro, e prima di pagare potrai leggere le condizioni di quell’acquisto.

### Giocare da ospite

- Per sederti al tavolo di un altro, per giocare da solo e per fare un giro di prova non serve un account: scegli un nome e un animale.
- Il nome, l’animale e il tuo cammino restano sul tuo telefono. Se cancelli i dati del browser o cambi telefono, li perdi.
- Al tavolo gli altri giocatori vedono il nome e l’animale che hai scelto.
- A Desco possono giocare tutti, a ogni età. Per registrarti, cioè per creare un account, devi avere almeno 14 anni.

### L’account

- L’account serve per aprire un tavolo con gli amici. Per entrare al tavolo di un altro e per giocare da solo non serve.
- Per creare un account devi avere almeno 14 anni. Se hai meno di 18 anni, leggi questi termini insieme a un genitore.
- Nel modulo scrivi i tuoi dati veri: nome, cognome, data di nascita e gli altri che il modulo chiede. Se cambiano, li correggi nel profilo.
- Ogni persona può avere un solo account. L’account è tuo e di nessun altro: non lo prestare, non lo vendere e non lo passare ad altri.
- Scegli una password che non usi su altri siti e non dirla a nessuno. Se pensi che qualcuno l’abbia scoperta, cambiala dal profilo e scrivici.
- Ti mandiamo un link per confermare l’email. Le tue partite entrano nelle statistiche, e nelle classifiche quando ci saranno, solo dopo la conferma. Un account che non conferma l’email entro 7 giorni si cancella da solo.
- Al tavolo gli altri vedono solo il tuo nome al tavolo e l’animale. Il cognome, la data di nascita, il sesso, la città e l’email non li vede nessun altro giocatore.

### Come ci si comporta

- Scegli un nome che non offende nessuno. Non usare il nome di un’altra persona per farti passare per lei.
- Nei nomi, nelle leghe e nei giochi in cui si scrivono parole non mettere insulti, minacce, parole d’odio, contenuti sessuali, pubblicità o dati personali di altre persone.
- Non barare. Non usare programmi che giocano o suggeriscono al posto tuo, non accordarti con altri giocatori per far vincere qualcuno e non usare più di un account.
- Non provare a entrare dove non puoi, a vedere le carte degli altri, a bloccare il sito o a mandargli richieste con programmi automatici.
- Non usare Desco per giocare con una posta in denaro o in cose di valore, nemmeno con un accordo fatto fuori dal sito.
- Chi apre il tavolo, il capotavola, può cambiare un nome che non va, togliere un posto dal tavolo e spegnere le reazioni sulla TV.

### Segnalazioni e decisioni

- Al tavolo un filtro automatico rifiuta i nomi che contengono le parole offensive più comuni. Non prende tutto: il resto lo decidono il capotavola al tavolo e una persona di Desco per le segnalazioni.
- Se vedi un nome offensivo o qualcosa di illegale, scrivi a privacy@desco.games. Dicci dove l’hai visto (il codice del tavolo o il nome della lega), che cosa hai visto e perché secondo te non va.
- Leggiamo ogni segnalazione, ti diciamo che l’abbiamo ricevuta e poi che cosa abbiamo deciso.
- Se togliamo un nome o limitiamo un account, lo facciamo in proporzione a quello che è successo. Se abbiamo un modo per scriverti, ti diciamo il perché, e puoi risponderci per chiederci di rivedere la decisione.

### Gettoni e Descoin

- In alcuni giochi la tradizione vuole una posta. Su Desco al suo posto ci sono i gettoni: li dà il tavolo all’inizio e finiscono con la partita.
- I gettoni non valgono niente fuori dalla partita. Non si cambiano in denaro, in premi o in altre cose, e non passano a un’altra partita.
- Con l’account ricevi Descoin giocando. I Descoin servono solo dentro Desco: non sono denaro, non si cambiano in denaro o in premi veri e non si possono passare a un’altra persona.
- Come si ricevono i Descoin e a che cosa servono può cambiare quando cambia Desco. Se cancelli l’account, i Descoin e i traguardi dell’account si cancellano con lui.

### Le regole dei giochi

- Le regole sono quelle della tradizione. Le varianti si scelgono prima del «Via!» e le trovi in «Tutte le regole» di ogni gioco.
- Le carte le dà il tavolo e i punti li conta il tavolo. Il telefono ti mostra le mosse che puoi fare.
- Se il capotavola lo sceglie prima del «Via!», chi resta scollegato per più di un minuto viene sostituito dal computer, e il posto resta suo. Se il tavolo ha un tempo per mossa e il tempo finisce, la mossa la fa il computer.
- A partita finita puoi aprire «Controlla la partita» e vedere il mazzo sigillato, con le mosse e le carte di tutti: così controlli che nessuno abbia cambiato le carte durante la partita.
- Se pensi che una regola sia sbagliata, scrivici e la controlliamo sulle fonti. Il risultato di una partita già finita resta com’è.

### Il servizio e i cambiamenti

- Desco cambia nel tempo. Possiamo aggiungere, cambiare o togliere giochi e funzioni per migliorare il sito, per correggere errori, per la sicurezza o per seguire la legge.
- Facciamo il possibile perché Desco funzioni sempre, ma il sito si può fermare per lavori o per guasti, e una partita in corso può andare persa.
- Un tavolo si cancella da solo quando nessuno è più collegato e da 6 ore nessuno fa niente.
- Per giocare ti servono un browser aggiornato e una connessione. Per collegare la TV puoi usare Google Cast o AirPlay: sono servizi di Google e di Apple, con le loro condizioni, e non dipendono da noi.
- Se un giorno decidiamo di chiudere Desco, lo scriviamo sul sito almeno 30 giorni prima, tranne quando ce lo impedisce la legge o un motivo grave.

### Chiudere l’account

- Puoi cancellare l’account quando vuoi, dal profilo, con la tua password.
- Quando lo cancelli se ne vanno i tuoi dati personali, i Descoin e i traguardi. Le partite giocate restano, ma senza il tuo nome. I dettagli sono nell’informativa sulla privacy.
- Possiamo sospendere o chiudere un account se chi lo usa non rispetta questi termini in modo grave o più volte: per esempio se bara, se offende o minaccia, se attacca il sito o se ha meno di 14 anni.
- Quando è possibile ti avvisiamo prima e ti diciamo il perché. Nei casi gravi possiamo chiudere subito. Puoi sempre risponderci per chiederci di rivedere la decisione.
- Se abbiamo chiuso il tuo account perché non hai rispettato questi termini, non puoi aprirne un altro senza il nostro permesso.

### Responsabilità

- Rispondiamo dei danni che causiamo, come prevede la legge. Niente in questi termini toglie o riduce i diritti che la legge ti dà come consumatore.
- Nei limiti che la legge permette, non rispondiamo dei problemi che non dipendono da noi: la tua connessione, il tuo telefono o la tua TV, i servizi di altri e quello che altri giocatori fanno contro questi termini.
- Tu rispondi di quello che scrivi su Desco e di come usi il tuo account.

### Che cosa è di Desco

- Le carte, le figure, i disegni, i suoni, i testi, il nome e il logo di Desco li abbiamo fatti noi o li usiamo con il permesso di chi li ha fatti. Non puoi copiarli o usarli fuori da Desco senza chiederci il permesso.
- I giochi della tradizione non sono di nessuno. Desco ne propone una sua versione, con carte disegnate da zero.
- Puoi fare foto, schermate e video delle tue partite e condividerli, anche sui social.
- I nomi che scrivi restano tuoi. Ci permetti di mostrarli agli altri giocatori, solo per far funzionare il tavolo, le leghe e, quando ci saranno, le classifiche.

### I tuoi dati

- Che cosa facciamo con i tuoi dati lo spiega l’informativa sulla privacy. Che cosa resta nel browser lo spiega la cookie policy. Le trovi tutte e due in fondo a questa pagina.

### Quando cambiano questi termini

- Quando cambiamo questi termini cambiamo anche la data in cima alla pagina. Le modifiche non valgono per il passato.
- Se hai un account, dopo un cambiamento ti chiediamo di leggerli e di accettarli di nuovo prima di continuare. Se non li accetti, puoi cancellare l’account.
- Se giochi da ospite, valgono i termini pubblicati il giorno in cui giochi.

### Legge e giudice

- Questi termini seguono la legge italiana. Se vivi in un altro Paese dell’Unione europea, ti restano le tutele che ti dà la legge del tuo Paese.
- Se c’è un problema, scrivici prima a privacy@desco.games: proviamo a risolverlo insieme.
- Se non ci riusciamo e tu usi Desco come consumatore, il giudice è quello del luogo in cui vivi.

### Contatti

- Per domande, segnalazioni, richieste sui tuoi dati e problemi con l’account scrivi a privacy@desco.games.

## 3. Fonti lette (19/12/2026)

### Norme, su fonti ufficiali

| Norma | Che cosa dice per Desco | Fonte e stato |
|---|---|---|
| D.Lgs. 70/2003, art. 7 | Chi presta un servizio della società dell'informazione rende accessibili in modo diretto e permanente: nome, **domicilio o sede legale**, recapiti per contattarlo rapidamente **compresa l'email**, partita IVA se l'attività è soggetta a imposta, prezzi chiari. | Normattiva, https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2003-04-09;70~art7 (letta tramite un riassunto automatico della pagina, testo vigente). |
| Codice del consumo (D.Lgs. 206/2005), art. 33 | Sono presunte vessatorie, tra le altre, le clausole che escludono o limitano la responsabilità per morte o lesioni (lett. a) o le azioni del consumatore in caso di inadempimento (lett. b), che permettono di cambiare le condizioni senza un giustificato motivo indicato nel contratto (lett. m), che fissano un foro diverso dalla residenza o dal domicilio elettivo del consumatore (lett. u). | Normattiva, https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-06;206~art33 (riassunto automatico). Le altre lettere (per esempio il recesso senza preavviso) **non le ho lette**. |
| Codice privacy (D.Lgs. 196/2003), art. 2-quinquies | Dai 14 anni il minore dà da solo il consenso al trattamento per i servizi della società dell'informazione; sotto i 14 serve chi ha la responsabilità genitoriale; le informazioni ai minori in linguaggio chiaro e semplice. Riguarda il **consenso ai dati**, non la capacità di firmare un contratto. | Normattiva, https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2003-06-30;196~art2quinquies (riassunto automatico). |
| Reg. (UE) 2024/3228 (fine della piattaforma ODR) | La piattaforma europea per le controversie online è chiusa dal 20/07/2025: il link alla piattaforma ODR non va più messo nei termini. | Commissione europea, https://consumer-redress.ec.europa.eu/site-relocation_en («discontinued as of 20 July 2025»). Il testo del regolamento su EUR-Lex non si è aperto (la pagina chiede JavaScript): date confermate dalla Commissione e dal blog di Iubenda (https://www.iubenda.com/en/blog/discontinuation-of-the-european-online-dispute-resolution-odr-platform/, fonte non ufficiale). |
| Reg. (UE) 2022/2065 (DSA), art. 12, 14, 16, 19 | Art. 12: un punto di contatto unico per chi usa il servizio, per via elettronica, non solo automatico. Art. 14: i termini dicono quali restrizioni ci sono sui contenuti degli utenti e come si moderano, anche con strumenti automatici, in linguaggio chiaro; se il servizio è usato soprattutto da minori, in modo che i minori capiscano; le restrizioni si applicano in modo diligente e proporzionato. Art. 16: chi fa hosting permette a chiunque di segnalare contenuti illegali per via elettronica, conferma la ricezione e comunica la decisione. Art. 19: le micro e piccole imprese sono escluse dalla sezione 3 (obblighi delle piattaforme online), non dalle sezioni prima. | EUR-Lex non si è aperto. Testo letto su https://www.eu-digital-services-act.com (articoli 12, 14, 16 e 19), **fonte non ufficiale** che riproduce il regolamento. La pagina ufficiale della Commissione (https://digital-strategy.ec.europa.eu/it/policies/dsa-impact-platforms) conferma solo in generale segnalazioni, motivazioni e ricorsi. L'art. 17 (motivazione delle restrizioni) **non l'ho letto**: che valga per tutti i servizi di hosting lo so a memoria. |
| D.Lgs. 41/2024 (gioco pubblico a distanza) | Il gioco a distanza con vincita in denaro è riservato ai concessionari ADM. | Già verificato in `docs/gaming-hub/ricerca/proprieta-intellettuale.md` (riga 292); oggi non riletto. |

### Termini di altre piattaforme (solo per la struttura: nessuna frase copiata)

| Piattaforma | Che cosa ne ho preso | Letta |
|---|---|---|
| Board Game Arena (AD2G Studio, Francia), https://en.boardgamearena.com/legal?section=tos | Età minima 15 anni o permesso dei genitori; un account a persona e niente account nuovo dopo una chiusura; sanzioni a gradi (avviso, congelamento, azzeramento dei punteggi, sospensione, chiusura); disponibilità «con mezzi ragionevoli»; risponde dei danni diretti; modifiche con 15 giorni di avviso per le condizioni di servizio; mediazione per i consumatori e piattaforma ODR (link ormai superato). | 19/12/2026, riassunto automatico di parte della pagina (in francese) |
| Scala 40 Più (Spaghetti Interactive S.r.l., Roma), https://www.scala40piu.it/terms_conditions.html | Struttura italiana: servizi, condotta, proprietà intellettuale, pagamenti, sanzioni (niente account nuovi per aggirare un blocco), durata a tempo indeterminato con recesso del gestore con 30 giorni di preavviso, cancellazione dell'account dell'utente, legge italiana. Non indica età minima né foro. | 19/12/2026, riassunto automatico |
| PlayStrategy (servizio derivato dal software di Lichess), https://playstrategy.org/terms-of-service | Riassunto iniziale in tre regole (non barare, essere cortesi, un solo account); età minima 16; elenco dei comportamenti vietati; chiusura dell'account dalle impostazioni; modifiche non retroattive. | 19/12/2026, riassunto automatico |
| PlayOK, pagine di registrazione, privacy e aiuto | Nessuna pagina di termini trovata; vietato registrare account in massa. | 19/12/2026, risultati di ricerca, pagine non aperte |
| Lichess (https://lichess.org/terms-of-service) e chess.com (https://www.chess.com/legal/user-agreement) | **Non letti**: i siti rispondono 403 agli strumenti automatici. | tentativo del 19/12/2026 |

## 4. Le scelte fatte (e perché)

1. **Titolare senza nome nel repository.** «Chi gestisce Desco» rimanda all'informativa di Iubenda, che il nome lo
   mostra già. Così il repository non contiene i dati di Sergio (G25). Resta il problema dell'indirizzo (parte 5, P1).
2. **«Noi» e «tu».** Come nei testi dell'app di oggi (`TESTI_ACCOUNT` in `conto.js`) e come chiede l'art. 14 del DSA
   (linguaggio chiaro, e comprensibile ai minori se il servizio li raggiunge: da ospiti giocano anche i bambini).
3. **Nessuna promessa sul prezzo** (G19): «Oggi su Desco si gioca senza pagare» e, se un giorno ci saranno cose a
   pagamento, condizioni apposite lette prima di pagare. Niente «per sempre», niente esclusione di pubblicità, negozio
   o valuta acquistabile. Dei Descoin si dice solo che oggi si ricevono giocando e che non diventano denaro o premi
   veri (questo è legge, non stile).
4. **Moderazione descritta com'è nel codice**: filtro automatico dei nomi al tavolo (`packages/giocatore/src/nomi.js`,
   usato solo da `services/table/src/table.js`), poteri del capotavola (`rinomina`, `togli`, reazioni spente:
   `services/table/src/table.js` righe 687-711), segnalazioni per email decise da una persona (DSA art. 14 e 16).
5. **Fatti del codice usati nel testo**: un minuto prima che il computer prenda il posto (`sostitutoMs: 60 * 1000`,
   `services/table/src/table.js` riga 87); tavolo cancellato 6 ore dopo l'ultimo collegamento (informativa di oggi,
   `conto.js`); cancellazione dell'account con la password e partite che restano senza nome
   (`services/api/src/rotte-io.js` righe 151-170); account mai confermato cancellato dopo 7 giorni
   (`services/db/src/pulizia.js` righe 8-31); età minima 14 dalla data di nascita (`packages/giocatore/src/anagrafica.js`,
   `ETA_MINIMA`); nuova accettazione quando cambia la versione dei termini (`services/api/src/consensi.js`,
   `consensiMancanti`); Descoin scritti dal server (`apps/hub/src/premi.js`).
6. **Niente link ODR** (piattaforma chiusa) e niente clausole che escludono la responsabilità in generale: solo
   «nei limiti che la legge permette» per ciò che non dipende da Desco, e la frase che i diritti del consumatore
   restano tutti.
7. **Foro del consumatore** (art. 33 lett. u) e legge italiana con le tutele del Paese di residenza per chi vive in un
   altro Paese UE.
8. **Chiusura di Desco con 30 giorni di preavviso**, come fa Scala 40 Più: è una promessa che Sergio deve poter
   mantenere (un avviso sul sito).

## 5. Che cosa deve rileggere un avvocato (con priorità)

**P1 · prima possibile (idealmente prima o subito dopo l'accensione)**

> **Aggiornamento del 19/12/2026, sera.** Sergio ha fatto leggere i testi a un amico legale, che ha detto che **per ora
> vanno bene così** (non è un parere scritto). Sergio ha deciso due cose, già nel testo e su Iubenda:
> l'**indirizzo del titolare** è piazza della Repubblica, 76125 Trani (BT) (punto 1: c'è, senza numero civico, che
> Sergio non ha dato); **a Desco possono giocare tutti, per registrarsi servono almeno 14 anni** (punto 2: la riga
> «Se hai meno di 14 anni, gioca insieme a un adulto di casa» è tolta). La versione dei termini resta `2026-12-19`:
> sono aggiunte dello stesso giorno che non cambiano che cosa si accetta. Le domande qui sotto restano valide per una
> rilettura vera, quando ci sarà.

1. **SERVE UN PARERE: l'indirizzo del titolare.** L'art. 7 del D.Lgs. 70/2003 chiede il «domicilio o sede legale» di
   chi presta il servizio, accessibile in modo diretto e permanente. Domande: una persona fisica che gestisce un sito
   oggi senza ricavi, ma con la monetizzazione prevista (G19), è un «prestatore» tenuto a questa informazione? Basta
   l'email? Va bene un domicilio eletto presso un professionista o un altro recapito che non sia casa sua? Lo stesso
   per l'informativa (art. 13 GDPR: «identità e dati di contatto del titolare»).
2. **SERVE UN PARERE: i minori.** Account dai 14 anni (consenso ai dati, art. 2-quinquies), ma un minore di 18 anni
   può accettare da solo dei termini? Basta «leggi questi termini insieme a un genitore»? E per gli ospiti di ogni
   età, basta «gioca insieme a un adulto di casa»?
3. **SERVE UN PARERE: il DSA per Desco.** Desco ospita testi scritti da chi gioca (nomi al tavolo, nomi delle leghe,
   parole in Nomi cose città): è un servizio di hosting (art. 16 e 17)? È una «piattaforma online» esclusa dalla
   sezione 3 perché micro impresa (art. 19)? Bastano un indirizzo email come punto di contatto per chi usa il servizio
   (art. 12) e per le autorità (art. 11), e la procedura scritta nella sezione «Segnalazioni e decisioni»?
4. **SERVE UN PARERE: le clausole più delicate verso i consumatori**: «Responsabilità» (secondo punto), «Il servizio e
   i cambiamenti» (modifiche, interruzioni, chiusura con 30 giorni), «Chiudere l'account» (sospensione e chiusura
   decise da noi), «Quando cambiano questi termini» (nuova accettazione). Domanda: sono scritte in modo da non essere
   vessatorie (art. 33, lettere a, b, m, u e quelle che non ho letto)?

**P2 · entro le prime settimane**

5. **SERVE UN PARERE: accettazione da ospite.** «Quando usi Desco accetti questi termini» senza una casella: vincola
   l'ospite? Serve almeno un link visibile prima di sedersi al tavolo?
6. **SERVE UN PARERE: contratto di servizi digitali pagato con i dati.** L'account non costa ma chiede dati personali:
   si applicano le norme del Codice del consumo sui contenuti e servizi digitali (introdotte dal D.Lgs. 173/2021, **non
   lette**) su conformità, modifiche del servizio e recesso? Che cosa cambia nel testo?
7. **SERVE UN PARERE: gettoni e Descoin.** Il testo basta per tenere Desco fuori dal gioco con vincita in denaro?
   Che cosa va aggiunto il giorno in cui i Descoin si potranno comprare (G19)?
8. **SERVE UN PARERE: risoluzione delle controversie.** Dopo la fine della piattaforma ODR, serve indicare un
   organismo ADR o altre informazioni (Codice del consumo, parte sulle ADR, **non letta**)?

**P3 · con calma**

9. Licenza sulle schermate e sui video delle partite (anche per chi ci guadagna, come uno streamer); proprietà del
   nome «Desco», che oggi non è un marchio registrato (`docs/organizzazione/consegne/legale/ricerca-marchio-desco.md`).
10. Legge applicabile per chi vive in un altro Paese UE: la frase sulle tutele del proprio Paese viene dal regolamento
    Roma I, art. 6, **a memoria, non letto**.

## 6. Che cosa non è verificato

- **La pulizia ogni giorno in produzione.** La frase «un account che non conferma l'email entro 7 giorni si cancella da
  solo» è vera solo se il flusso `.github/workflows/database.yml` gira con `PULIZIA_ATTIVA=si` nell'ambiente GitHub
  «produzione». LEG non può leggere le variabili di GitHub: **da controllare prima di pubblicare**. Nel commento in cima
  a quel file c'è ancora «account non confermati dopo 1 giorno», ma il codice dice 7 (`pulizia.js` riga 8).
- **Google e Apple in produzione.** Il testo non li nomina per l'accesso, perché non so se le chiavi ci sono. Se si
  accendono, nella sezione «L'account» va una riga: «Se entri con Google o Apple, valgono anche le loro condizioni».
- **Il campo «sesso»** (maschio, femmina, preferisco non dichiararlo) lo aggiunge il coordinatore oggi: i termini non lo
  nominano (dicono «gli altri dati che il modulo chiede»). **L'informativa sì**: va aggiunto in Iubenda e in
  `TESTI_ACCOUNT.privacy`, con lo scopo e la conferma che è facoltativo o che ha la risposta «preferisco non
  dichiararlo». Senza uno scopo scritto, è un dato che il principio di minimizzazione (GDPR art. 5) rende difficile
  da giustificare: **SERVE UN PARERE** se non c'è un uso preciso.
- Che Sergio possa mantenere le promesse di processo: leggere ogni segnalazione, confermarne la ricezione, dire la
  decisione e il motivo, avvisare 30 giorni prima di chiudere. Non c'è uno strumento nel codice per sospendere un
  account: oggi sarebbe un'operazione a mano sul database.
- Il filtro dei nomi vale solo al tavolo: i nomi delle leghe e i nomi dell'account non passano dal filtro. Il testo
  dice «al tavolo» apposta.
- Nessuna prova su iPhone (L4) né con persone vere (L5) della pagina dei termini.

## 7. Per chi collega il testo all'app (coordinatore o PRD)

- La pagina `#/testi/termini` oggi mostra `testoPer('termini')` (`conto.js`), con la nota «Bozza: da rivedere con un
  legale». Con `TERMINI` la pagina dovrebbe mostrare: titolo «Termini d'uso», la riga «Aggiornati il 19 dicembre
  2026», le sezioni con il loro titolo, e in fondo i link all'informativa e alla cookie policy (`informativaCompleta()`,
  oggi mostrato solo per la privacy). La nota «Bozza» va tolta per i termini, ma il testo resta da far rileggere.
- `VERSIONI_TESTI.termini` in `services/api/src/consensi.js` va portato a `'2026-12-19'` (lo stesso valore di
  `TERMINI.versione`): gli account nati nello staging li riaccettano.
- Le righe vecchie `TESTI.termini` e `TESTI_ACCOUNT.termini` si possono togliere quando la pagina legge `TERMINI`:
  il nuovo testo le contiene tutte.
- I testi visibili vanno anche in `testi/` con `npm run testi:estrai`.
