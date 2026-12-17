# Farsi trovare: motori di ricerca, anteprima dei link, inserzioni

Scritto da SOC (specialista di ricerca e inserzioni) il 17/12/2026. Le richieste a PRD sono proposte: il sito lo
cambia PRD, con le sue prove. Nessuna spesa è stata fatta e nessuna inserzione è stata creata.

## 1. Com'è il sito oggi (letto in `apps/hub/index.html` il 17/12)

| Che cosa | Oggi | Problema |
|---|---|---|
| Titolo della pagina | «Desco» | Non dice che cos'è. Nei risultati di ricerca e nelle schede del browser resta una parola sola |
| Descrizione | «Briscola, scopa, tombola e tanti altri giochi italiani, direttamente dal browser. Gioca con gli amici, anche sulla TV, oppure contro il computer.» | Buona. Non dice l'idea del telefono |
| Titolo dell'anteprima (`og:title`) | «Desco» | Come sopra |
| Descrizione dell'anteprima | «Il telefono è la tua mano, la TV è il tavolo.» | Buona, ma a chi non conosce Desco manca di che cosa si parla |
| Immagine dell'anteprima (`og:image`) | Non c'è | Un link mandato su WhatsApp o messo in un post esce senza immagine. È il difetto più grave: gli inviti di Desco viaggiano con i link |
| Indirizzo ufficiale (`canonical`, `og:url`) | Non c'è | Con due indirizzi accesi (il provvisorio resta attivo) i motori possono scegliere quello sbagliato |
| `robots.txt`, mappa del sito | Non li ho trovati nel repository | Da confermare con PRD |
| Pagine | Una sola: le schermate cambiano con la parte dopo il cancelletto (`#/…`) | I motori vedono una pagina sola. Le regole dei giochi, che sono il testo più cercato, non hanno un indirizzo loro |

## 2. Titolo e descrizione proposti

Aspettano il sì di MKT, di LEG e di Sergio.

**Titolo (53 caratteri):**

> Desco · Carte e giochi italiani sulla TV, dal browser

**Descrizione per i motori di ricerca (154 caratteri):**

> Briscola, Scopa, Tombola, Burraco e altri giochi italiani dal browser. La TV è il tavolo, le tue carte stanno sul telefono. Insieme, a distanza o da soli.

**Titolo dell'anteprima dei link:**

> Desco · Il tuo tavolo da gioco

**Descrizione dell'anteprima dei link (105 caratteri):**

> La TV è il tavolo, le tue carte stanno sul telefono. Si gioca dal browser, insieme, a distanza o da soli.

Perché così: il titolo porta il nome e le tre parole che la gente scrive («carte», «giochi», «TV»); la descrizione
comincia con i nomi dei giochi, che sono le parole cercate, e chiude con i tre modi di giocare. Non c'è il prezzo: se
Sergio decide di dirlo, la parola più cercata accanto a ogni gioco è «gratis» (vedi sotto) e si può aggiungere «Oggi
si gioca gratis» (la frase proposta da MKT), senza promesse sul futuro.

## 3. Con che parole la gente cerca questi giochi

**Fonte**: i suggerimenti di completamento di Google per l'Italia, in italiano
(`https://suggestqueries.google.com/complete/search`, parametri `hl=it`, `gl=it`), letti il 17/12/2026. Sono le frasi
che Google propone mentre si scrive: dicono **che cosa** si cerca, non **quanto**. I volumi di ricerca non li ho: servono
gli strumenti delle piattaforme di inserzioni, che chiedono un conto. Ho tolto dall'elenco i suggerimenti sul gioco a
denaro, che compaiono per quasi ogni gioco e che Desco non usa mai.

| Si scrive | Google propone |
|---|---|
| briscola online | gratis · multiplayer · in 2 · con amici · in 4 · in 5 · in 3 · carte normali |
| giocare a scopa | online · regole · in 2 · gratis con il computer · contro il computer · online in 2 |
| tombola online | gratis · con amici · gratis per bambini · multiplayer · per bambini · app · napoletana · estrazione numeri |
| burraco online | gratis · gratis da scaricare · senza app · con amici · gratis senza registrazione · senza registrazione |
| scala 40 online | con amici · multiplayer · gratis con amici · o in solitario · download · pc |
| giochi di carte online | gratis · multiplayer · gratis in italiano · con chat · gratis scopa · con amici |
| giochi da fare a natale | in famiglia · adulti · con amici · con i bambini · in gruppo · senza materiale |
| tombola a distanza | nessun completamento: si cerca poco con queste parole |

Che cosa ne ricavo:

1. **«con amici»** compare per ogni gioco. È la promessa di Desco e va nel titolo delle pagine dei giochi.
2. **«senza app» e «senza registrazione»** (Burraco) sono due cose che Desco oggi fa: si possono dire così, con le
   parole di chi cerca.
3. **«contro il computer»** (Scopa) è il terzo modo di giocare: merita una riga nella descrizione.
4. **«in 2», «in 3», «in 4», «in 5»**: la gente cerca con il numero dei giocatori. Le pagine dei giochi lo devono
   dire a parole («Briscola in 2, in 3 o in 4»).
5. **«regole»**: chi scrive «giocare a scopa regole» è un lettore che Desco può servire con le regole che ha già
   (`games/guide.js`), se hanno una pagina con un indirizzo.
6. **«giochi da fare a natale in famiglia»**: è la ricerca della campagna. Nessuno ci cerca un sito: ci cerca
   un'idea. Serve una pagina che risponda («Tre giochi per la Vigilia») più del sito in sé.
7. **«gratis»** è la parola più frequente. Usarla è una decisione di Sergio (G19): mai con «per sempre».
8. «tombola napoletana» e «estrazione numeri»: c'è chi cerca solo un tabellone che estrae i numeri. Desco lo fa
   sulla TV. È un ingresso possibile, da verificare con PRD.

Non verificato: quanta gente cerca «desco» e che cosa trova oggi. La parola è comune e ha altri usi (un'azienda
americana ha `desco.com`): per un po' chi cerca solo «desco» non troverà il sito al primo posto. Nei materiali si
scrive sempre l'indirizzo intero.

## 4. Che cosa chiedere a PRD

In ordine di importanza. Le prime quattro servono prima del primo post.

1. **Immagine di anteprima dei link** (`og:image`): 1200×630, con il marchio, il motto e una schermata vera di TV e
   telefono. La disegna VIS. Indirizzo assoluto sul dominio nuovo, più `og:image:width`, `og:image:height`,
   `og:image:alt` e `twitter:card` con valore `summary_large_image`.
   Da controllare: il sito manda a tutte le risorse `Cross-Origin-Resource-Policy: same-origin`
   (`apps/public/_headers`). Le piattaforme di solito scaricano l'immagine dai loro server e non ne risentono, ma va
   provato con un link vero su WhatsApp, Facebook e Instagram. Non l'ho provato.
2. **Titolo, descrizione, `og:title`, `og:description`** come al punto 2, dopo il sì.
3. **`og:url` e `link rel="canonical"`** sul dominio nuovo, e una risposta chiara dall'indirizzo provvisorio: o
   rimanda al dominio nuovo, o dice ai motori di non entrare (`noindex`). Altrimenti l'indirizzo con il cognome di
   Sergio può finire nei risultati.
4. **L'anteprima del link d'invito**: quando qualcuno tocca «Manda il link», il messaggio che arriva deve avere
   immagine e titolo. È il canale più forte che abbiamo, più dei profili. Chiedo a PRD come esce oggi.
5. **`robots.txt` e mappa del sito** sul dominio nuovo.
6. **Dati strutturati** (JSON-LD) nella pagina: tipo `WebApplication` con `name`, `url`, `description`,
   `applicationCategory` uguale a `GameApplication`, `operatingSystem` «Qualsiasi browser», `inLanguage` «it»,
   `image`. Il campo del prezzo (`offers`) si mette solo se Sergio e LEG decidono di dichiarare il prezzo. La
   pagina manda una Content-Security-Policy: il blocco JSON-LD è dentro la pagina e PRD deve vedere se passa.
7. **Dopo il lancio: una pagina per ogni gioco**, con il suo indirizzo, il titolo «Briscola online con gli amici, dal
   browser · Desco», la frase del gioco, le regole di `games/guide.js` e il pulsante per giocare. Oggi tutto sta
   dietro il cancelletto e i motori non lo leggono. È il lavoro che porta più ricerche, ma non è per il lancio.
8. **Dopo il lancio: la pagina «Giochi da fare a Natale in famiglia»**, con i giochi per i gruppi grandi.
9. **Contare le visite**: oggi non c'è nessuna statistica, per scelta. SOC non la chiede per il lancio. Se PRD e LEG
   ne scelgono una che non usa cookie, SOC chiede solo due numeri: visite al giorno e da quale canale arrivano.
10. **Dopo il lancio**: iscrivere il dominio a Google Search Console e a Bing Webmaster Tools. Serve l'account di
    Sergio e una riga di verifica nel DNS: lo fa Sergio con PRD.

## 5. Inserzioni a pagamento: solo lo schema

**Non si spende niente e non si apre nessun conto pubblicitario.** Questo schema serve a decidere in fretta se un
giorno Sergio vorrà provarle. Ogni cifra la decide lui, scritta, dopo il sì di LEG.

### Vincoli che non si toccano

- **Sette e mezzo e Mercante in fiera restano fuori**: non compaiono nei video, nelle immagini, nei testi e nelle
  parole chiave delle inserzioni, e la pagina dove l'inserzione porta non li mette in primo piano.
- **Nessuna parola sul denaro**, in nessuna forma, nemmeno per negarlo. I gettoni non si nominano nelle inserzioni.
- Mai «gratis per sempre», «senza pubblicità», «niente acquisti». «Gratis» solo se Sergio lo approva per quella
  inserzione.
- **Parole escluse** (le parole per cui l'inserzione non deve uscire): tutte quelle del gioco a denaro e a premi.
  L'elenco lo compila LEG.
- **Pubblico**: adulti. Nessuna inserzione rivolta a minori. Soglia di età e regole le fissa LEG.
- **Regole delle piattaforme**: Google e Meta hanno regole sui giochi che somigliano al gioco a premi, e possono
  chiedere un'autorizzazione anche quando non si punta niente. **Non le ho rilette**: LEG le legge prima di qualsiasi
  inserzione.
- Solo materiale vero del prodotto, già approvato per i post.
- Le inserzioni portano dati a terzi (il «pixel»): **nessun codice di tracciamento sul sito** senza il sì di LEG e
  senza l'avviso dei cookie che a quel punto diventa obbligatorio. Si può partire misurando solo i tocchi, che la
  piattaforma conta da sola.

### Schema

| Voce | Proposta |
|---|---|
| Quando | Non prima che i post senza spesa abbiano mostrato quale video funziona. Non prima del sì di LEG |
| Dove | Instagram e Facebook (video), poi la ricerca di Google sui nomi dei giochi |
| Che cosa si mostra | Il video che ha avuto più salvataggi fra «Le tue carte» e «Come si comincia» |
| A chi | Adulti in Italia; interessi: giochi di carte, giochi da tavolo, serate in famiglia |
| Parole per la ricerca | «briscola online con amici», «scopa online con amici», «burraco online senza app», «tombola online con amici», «giochi di carte online con amici» |
| Testo dell'inserzione | «Briscola, Scopa e Tombola sulla TV. Le tue carte stanno sul telefono. Si gioca dal browser.» |
| Dove porta | `https://[dominio]` |
| Che cosa si misura | Tocchi sull'inserzione e costo di ogni tocco, letti dalla piattaforma |
| Spesa | Nessuna. Una prima prova, se mai si farà, ha un tetto scritto da Sergio e una data di fine |
| Quando si ferma | Alla data di fine, o subito se la piattaforma segnala l'inserzione o se LEG lo chiede |

## 6. Che cosa non è verificato

- I volumi di ricerca.
- Che cosa esce oggi cercando «desco» su Google.
- Le regole di Google e di Meta sulle inserzioni di giochi di carte.
- Come le piattaforme leggono l'anteprima del sito con le intestazioni di sicurezza di oggi.
- I limiti di lunghezza: 60 caratteri per il titolo e 155 per la descrizione sono la pratica comune, non una regola
  scritta dai motori.
