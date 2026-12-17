# Apertura dei canali e risposte ai commenti

Scritto da SOC il 17/12/2026. **Nessun profilo è stato aperto e nessuno è stato contattato.** I profili li apre
Sergio, con una sua casella di posta: SOC non ha e non deve avere le sue credenziali. Qui c'è tutto quello che gli
serve per farlo in mezz'ora.

## 1. Prima di aprire

1. **Il dominio è scelto.** Il nome dei profili segue il dominio, e il link del profilo è il dominio.
2. **Una casella di posta dedicata**, per esempio `social@[dominio]` inoltrata a Sergio con Cloudflare Email Routing
   (lo stesso sistema previsto per `privacy@[dominio]` nel piano di lancio). Così i profili non dipendono dalla
   casella personale e si possono passare a un'altra persona.
3. **La verifica in due passaggi** accesa su ogni profilo, con un'app di codici e non con gli SMS.
4. **Profili da azienda o da creatore**, non personali: servono per vedere i numeri e per mettere il link. Su
   Facebook si apre una Pagina, che richiede un profilo personale di chi la gestisce.
5. **Categoria**: «Sito web di giochi» o «Videogioco» dove la piattaforma la chiede. Mai categorie legate al gioco a
   premi.

## 2. Il nome dei profili

Lo stesso nome su tutti e quattro i canali. Si provano in quest'ordine e ci si ferma al primo che è libero ovunque.

| Ordine | Nome | Perché | Limiti |
|---|---|---|---|
| 1 | `desco.games` | È uguale al dominio proposto: chi legge il nome sa già l'indirizzo | Vale solo se il dominio scelto è questo. Su Facebook il punto non distingue due nomi: lì conta `descogames` |
| 2 | `giocadesco` | Solo lettere: va bene ovunque. È un verbo, e corrisponde al secondo dominio proposto (`giocadesco.it`) | Meno legato a `desco.games` |
| 3 | `descogames` | Solo lettere, vicino al dominio | Si legge meno bene in italiano |
| 4 | `desco.giochi` | Italiano e chiaro | Non corrisponde a nessun dominio |
| 5 | `ildesco` | Corto | Simile a `ildesco.it`, che è di altri ed è in vendita: meglio evitarlo se uno dei primi quattro è libero |

`desco` da solo quasi certamente è già preso (è una parola comune e un marchio di altri in altri settori): non l'ho
verificato. Se è libero su tutti e quattro, è la prima scelta.

Niente trattino basso nei nomi: Facebook non lo accetta nel nome della Pagina (lo ricordo dalle regole di Facebook,
non l'ho riletto oggi).

### Come si verifica se un nome è libero

Non l'ho fatto: Instagram e TikTok chiedono l'accesso e i servizi che controllano i nomi in blocco sono di terzi.
Lo fa Sergio così, in dieci minuti, da una finestra anonima del browser:

1. Apre `instagram.com/<nome>`, `tiktok.com/@<nome>`, `youtube.com/@<nome>` e `facebook.com/<nome>`. Se esce un
   profilo, il nome è preso.
2. Se esce «pagina non disponibile», il nome **può** essere libero, ma può anche essere di un profilo chiuso o
   sospeso. La prova vera è il modulo di iscrizione: si scrive il nome e la piattaforma dice subito se lo accetta.
3. Prima di confermare l'iscrizione su una piattaforma si controllano le altre tre. Si apre solo quando lo stesso
   nome passa in tutte.
4. Si annota in `apertura-canali.md` il nome scelto e la data, senza password.

Chi ha lo stesso nome o uno simile non si contatta: se serve, lo decide Sergio con LEG.

## 3. Immagine del profilo

- Il marchio di Desco su fondo verde del panno (`#0E5A4F`, il colore del sito), senza scritte piccole: su un telefono
  l'immagine del profilo è larga meno di un centimetro.
- Quadrata, almeno 1080×1080, con il segno dentro il cerchio centrale: tutte e quattro le piattaforme la ritagliano
  tonda.
- La stessa su tutti i canali.
- La prepara VIS partendo dall'icona del sito (`apps/public/icon-512.png`, `favicon.svg`). Non ho controllato come
  rende l'icona di oggi ritagliata tonda: lo guarda VIS.
- Copertina della Pagina Facebook e del canale YouTube: una schermata vera del tavolo sulla TV con il motto «Desco.
  Il tuo tavolo da gioco.». La prepara VIS.

## 4. Descrizione e link

I testi sono in [`testi-primi-post.md`](testi-primi-post.md), sezione «Descrizione del profilo».

- **Link**: uno solo, `https://[dominio]`. Niente pagine di terzi con l'elenco dei link: aggiungono un passaggio e un
  servizio esterno.
- Finché PRD e LEG non hanno deciso come contare le visite, al link non si aggiungono codici di tracciamento.
- Su YouTube e su Facebook, dove c'è spazio, si aggiunge una seconda riga: «Apri [dominio] sulla TV o sul computer,
  inquadra il QR con il telefono e gioca.»
- Contatto: `social@[dominio]`. Nessun numero di telefono e nessun indirizzo.

## 5. Risposte pronte alle 10 domande più probabili

Sono punti di partenza: chi risponde le adatta alla domanda. Aspettano il sì di LEG e di Sergio come gli altri testi.

**1. Che cos'è?**
> È un sito per giocare a carte e ai giochi da tavolo italiani. La TV o il computer è il tavolo, e ognuno ha le sue carte sul telefono. Si gioca insieme nella stessa stanza, a distanza o da soli contro il computer.

**2. Bisogna scaricare un'app?**
> No. Apri [dominio] dal browser, sulla TV o sul computer e poi sul telefono. Non installi niente.

**3. Si paga?**
> Oggi si gioca gratis.

È la frase proposta da MKT (`consegne/marketing/posizionamento.md`): solo così, al presente, senza aggiungere altro
sul futuro, e solo dopo il sì di LEG e di Sergio. Finché il sì non c'è si risponde: «Apri [dominio] e provalo:
bastano un nome e un QR.»

**4. Serve una smart TV? E se non ho la TV?**
> Basta uno schermo con un browser: una TV, oppure un computer, anche collegato alla TV con il cavo. Se giochi da solo contro il computer ti basta il telefono.

**5. Funziona con il Chromecast?**
> Dal computer sì: in Chrome scegli «Trasmetti» e mandi la pagina alla TV. Dal telefono Android ci stiamo lavorando.

La seconda frase si toglie quando PRD conferma che il ricevitore è pubblicato; allora diventa: «Dal telefono Android,
al tavolo tocchi "Collega la TV".» Il Chromecast vero non è ancora stato provato: fino ad allora non si promette di più.

**6. Funziona su iPhone?**
> Desco si apre dal browser del telefono. Su iPhone lo stiamo ancora provando: se qualcosa non va, scrivici qui che modello hai e che cosa succede.

Risposta prudente di proposito: l'iPhone non è stato provato («DA VERIFICARE SU IPHONE»).

**7. Si può giocare con chi è lontano?**
> Sì. Al tavolo tocchi «Invita» e mandi il link: chi lo riceve entra dal suo telefono. Per parlarvi tenete accesa una videochiamata a parte.

**8. Quali giochi ci sono? C'è il mio?**
> Oggi sono 28: Briscola, Scopa, Scopone, Tressette, Burraco, Scala 40, Tombola e altri. Se il tuo manca, dicci quale: ce lo segniamo.

Se il gioco richiesto è di un marchio (giochi in scatola con un nome registrato) si risponde solo: «Su Desco ci sono i
giochi della tradizione.» Non si promette nessun gioco nuovo.

**9. Devo registrarmi? Che dati prendete?**
> No. Scegli un nome e un animale per sederti al tavolo, e basta. Come trattiamo i dati lo trovi scritto sul sito: [dominio]

Il link porta all'informativa quando LEG e PRD l'hanno pubblicata. Altre domande sui dati non si improvvisano: si
passano a LEG.

**10. Ma da noi si gioca diversamente. Le regole sono giuste?**
> Sono le regole della tradizione, e le varianti più diffuse si scelgono prima di cominciare. Come si gioca da voi? Se una variante manca ce la segniamo.

Ogni segnalazione sulle regole si passa a PRD con il gioco, la regola e la regione.

### Altre tre che possono arrivare

- **«Si punta qualcosa?»** Risposta: «No. Dove la tradizione vuole una posta si usano gettoni di gioco, che nascono e
  finiscono con la partita.» Non si aggiunge altro e non si usano mai le parole vietate da `CLAUDE.md`, nemmeno per
  negarle.
- **«Come faccio a sapere che il computer non bara?»** Risposta: «A partita finita il tavolo manda a tutti la prova
  del mazzo: puoi controllare che le carte erano quelle fin dall'inizio.» Da confermare con PRD prima di usarla.
- **«I video sono fatti con l'AI?»** Risposta vera, concordata con VIS e LEG video per video. Oggi: «Quello che vedi
  sugli schermi è Desco, registrato mentre si gioca.»

## 6. Regole per rispondere

1. **Entro 24 ore**, di giorno. Di notte e a Natale non serve.
2. **Si risponde a tutti quelli che fanno una domanda.** A un complimento basta un segno di gradimento.
3. **Voce di Desco**: tu, frasi brevi, un amico che sa le regole. Niente punti esclamativi in fila, niente faccine
   al posto delle parole, niente formule da assistenza clienti («Gentile utente», «ci scusiamo per il disagio»).
4. **Mai promettere ciò che non è stato provato o deciso**: date di uscita, giochi nuovi, funzioni, iPhone,
   Chromecast dal telefono, prezzi futuri. Mai «gratis per sempre», «senza pubblicità», «niente acquisti».
5. **Mai le parole del gioco a denaro.** Se qualcuno le usa in una domanda, si risponde con «gettoni di gioco» e con
   la frase qui sopra.
6. **Un problema tecnico** si prende sul serio: si chiede telefono, browser e che cosa è successo, si ringrazia e si
   passa a PRD con una `richiesta` in bacheca, senza copiare il nome di chi ha scritto. Non si chiedono mai email,
   numeri o altri dati nei commenti.
7. **Una critica** riceve una risposta sola, educata e concreta. Non si discute.
8. **Si nascondono o si tolgono** solo insulti, offese a una persona, pubblicità di altri, link sospetti e dati
   personali di qualcuno. Una critica al prodotto non si toglie mai.
9. **I minori**: se dai commenti si capisce che scrive un bambino, si risponde con la stessa gentilezza e non si
   chiede niente. Ogni dubbio va a LEG.
10. **Non si contatta nessuno per primo**: niente messaggi privati a chi non ha scritto, niente commenti sotto i
    post di altri profili o dei concorrenti, niente accordi con creatori senza il sì di Sergio e di LEG.
11. **Non si parla dei concorrenti**, nemmeno se li nomina chi scrive.
12. **Le domande nuove** si aggiungono a questo file, con la risposta data, così la volta dopo la voce è la stessa.

## 7. Che cosa non è verificato

- La disponibilità di tutti i nomi.
- Le regole di oggi sui nomi e sui limiti di caratteri di ogni piattaforma: le ricordo, non le ho rilette.
- Come rende l'icona del sito ritagliata tonda.
- Le risposte 5, 6 e quella sul mazzo dipendono da prove e conferme di PRD che non ci sono ancora.
