# Controllo dei materiali prima che escano (17/12/2026)

Lista da applicare a **ogni** post, video, storia, carosello e inserzione. La compila chi prepara il materiale (VIS o
SOC), LEG dà l'esito, poi decide Sergio (`docs/organizzazione/LEGGIMI.md`, «Chi approva che cosa»). Un «no» in una
riga segnata **blocca** ferma l'uscita. Non è un parere legale: per le inserzioni a pagamento alcune righe chiedono
un legale (`registro-rischi.md`, R13, R16, R17).

Questa lista guarda la legge e le nostre regole. **Le regole di TikTok e Meta** (codici QR, giochi che sembrano d'azzardo, pagina del link)
stanno in `docs/campagna/regole-annunci-piattaforme.md` e si passano anche quelle, per ogni post e prima di montare (richiesta di Sergio, 25/12/2026).

## 1. La lista

### A. Parole e promesse

| N. | Domanda | Se la risposta è no |
|---|---|---|
| A1 | Nel testo, nei cartelli, nell'audio e negli hashtag mancano «soldi», «scommessa», «vincita» e le parole vicine (puntata in denaro, montepremi, jackpot, casinò, «vinci» come promessa)? | **blocca** |
| A2 | Mancano «gratis per sempre», «senza pubblicità», «niente acquisti», «sempre gratis», «100% gratis»? | **blocca** (G19) |
| A3 | Se compare «gratis» o «gratuito», c'è il via scritto di Sergio per quel materiale? | **blocca** |
| A4 | Si dice «apri il sito dal browser» e mai «scarica l'app», senza nominare Play Store e App Store? | **blocca** (G24) |
| A5 | Ogni cosa che il materiale dice di Desco è vera oggi e provata? In particolare: numero dei giochi (28 in `games/index.js` il 17/12), «non installi niente», «non ti registri», giocatori per gioco (da `games/catalog.js`). | **blocca** |
| A6 | Sulla TV non si promette più di ciò che è provato? Vietato «funziona su tutte le TV» e «su ogni telefono». «Collega la TV dal telefono» con Chromecast si dice solo dopo che il ricevitore Cast è pubblicato e provato; AirPlay e iPhone solo dopo la prova (oggi: DA VERIFICARE SU IPHONE). | **blocca** |
| A7 | Mancano promesse sulla sicurezza e sui dati che non possiamo dimostrare («sicuro per i bambini», «non raccogliamo dati», «dati in Europa», «anonimo»)? Si può dire: «senza account», «scegli un nome e un animale». | **blocca** |
| A8 | Mancano confronti con concorrenti chiamati per nome e superlativi non dimostrabili («il migliore», «il primo in Italia»)? | **blocca** |
| A9 | Nelle leghe e nelle classifiche non si parla di denaro, monete o premi, nemmeno per negarlo? | **blocca** (`CLAUDE.md`) |
| A10 | Il testo è scritto con la skill `scrittura-desco`, senza trattino lungo? | si corregge |

### B. Giochi con posta e nomi dei giochi

| N. | Domanda | Se la risposta è no |
|---|---|---|
| B1 | In scena non ci sono monete, banconote, fiches da casinò, tavoli verdi da sala da gioco? I gettoni di Desco si vedono solo nelle schermate vere. | **blocca** |
| B2 | Se è un'inserzione a pagamento: non ci sono Sette e mezzo né Mercante in fiera? | **blocca** |
| B3 | «Tombola» compare come nome comune del gioco («la tombola», in un elenco di giochi) e mai da sola come titolo, marchio o nome del prodotto? Nessun richiamo a programmi televisivi? | si corregge; **blocca** nelle inserzioni |
| B4 | Non compaiono nomi di giochi proprietari o marchi (controllo in `docs/gaming-hub/ricerca/proprieta-intellettuale.md` §2.4)? | **blocca** |

### C. Persone generate con l'AI e trasparenza

| N. | Domanda | Se la risposta è no |
|---|---|---|
| C1 | Se ci sono persone, voci o ambienti realistici generati con l'AI: il post ha l'etichetta della piattaforma per i contenuti fatti con l'AI e la descrizione dice «Scene create con l'AI. Le schermate di Desco sono vere.»? | **blocca** (scelta prudente: art. 50 del regolamento europeo sull'AI, in vigore dal 02/08/2026; condizioni di Higgsfield §5.5) |
| C2 | Nessuna persona generata parla o scrive come un cliente vero («l'ho provato», «a casa mia», diario in prima persona)? Le storie con persone generate sono chiaramente una scenetta. | **blocca** (condizioni di Higgsfield §5.2 xi; finta testimonianza) |
| C3 | Se il materiale dice «persone vere», «nessun attore», «nessuna AI», è vero alla lettera per ogni fotogramma e ogni voce? | **blocca** |
| C4 | Nessuna persona generata somiglia a una persona nota o a una persona vera che conosciamo? Nessun personaggio porta i nomi dei giocatori-computer (Nonna Ada, Zio Pino, Lella, Tonino, Rosa, Gigi)? | **blocca** |
| C5 | Schermi, telefoni e TV accesi vengono solo da registrazioni vere di Desco, non dall'AI? (Un'interfaccia inventata mostra un prodotto che non esiste.) | **blocca** |
| C6 | Se è un contenuto pagato, sponsorizzato o fatto con un creator, è riconoscibile come pubblicità (strumento della piattaforma per i contenuti sponsorizzati, dicitura chiara)? | **blocca**; regole da far confermare a un legale |
| C7 | Le regole di TikTok, Instagram e YouTube sui contenuti generati con l'AI sono state rilette da SOC sul sito della piattaforma nel giorno dell'apertura del canale? (LEG non è riuscito a leggerle il 17/12.) | si verifica prima del primo post con persone generate |

### D. Persone vere e minori

| N. | Domanda | Se la risposta è no |
|---|---|---|
| D1 | Ogni persona vera riconoscibile (viso, voce) ha firmato una liberatoria per l'uso sui social e nelle inserzioni? La liberatoria sta fuori dal repository. | **blocca** |
| D2 | Non ci sono minori veri riconoscibili? Se ci sono, c'è il consenso scritto di chi ne ha la responsabilità, e Sergio ha detto sì per quel materiale? | **blocca** |
| D3 | Non ci sono bambini generati con l'AI? Scelta prudente di LEG: nei materiali generati solo adulti, finché un legale non dice altro. | **blocca** per le inserzioni; per i post decide Sergio |
| D4 | Il materiale non si rivolge ai bambini (linguaggio, personaggi, invito a giocare senza un adulto) e l'inserzione ha come pubblico solo persone dai 18 anni? | **blocca** |
| D5 | Nei repost di chi gioca: la persona ha detto sì, e nelle schermate non si leggono nomi di altre persone che non l'hanno detto? | **blocca** |
| D6 | Nelle foto mandate come riferimento a Higgsfield non ci sono visi né altri segni che identificano una persona? | **blocca** (condizioni di Higgsfield §5.3; ciò che si carica può servire ad addestrare i modelli, §4.4) |

### E. Diritti su musica, suoni, immagini e caratteri

| N. | Domanda | Se la risposta è no |
|---|---|---|
| E1 | Ogni suono e ogni musica ha una riga nel registro delle risorse con origine, licenza e data? | **blocca** |
| E2 | Nessuna canzone nota, nemmeno pochi secondi, nemmeno canticchiata? Le canzoni di Natale del Novecento non sono libere. | **blocca** |
| E3 | Per i suoni di Epidemic Sound presi dalla libreria di Higgsfield: c'è la risposta scritta su quale licenza copre post e inserzioni? | **blocca** per le inserzioni; per i post decide Sergio sapendo che non è verificato |
| E4 | La musica presa dalla libreria della piattaforma (TikTok, Instagram) si usa solo nei post e mai nelle inserzioni, e solo se l'account lo permette? | **blocca**; non verificato: SOC rilegge le regole della piattaforma |
| E5 | Ogni voce sintetica viene da uno strumento che permette l'uso commerciale, e non imita una voce nota? Ogni voce vera ha una liberatoria? | **blocca** |
| E6 | Ogni immagine generata ha il suo job annotato, ed è stata guardata al 200% per marchi, loghi, scritte, prodotti riconoscibili, mazzi di carte di marca? | **blocca** |
| E7 | Carte e figure in scena sono quelle di Desco o carte generiche, senza il nome di un editore? | si corregge |
| E8 | I caratteri dei cartelli sono quelli di Desco (licenza SIL Open Font License 1.1) o altri con una licenza che permette l'uso commerciale? | **blocca** |

### F. Dati e indirizzi

| N. | Domanda | Se la risposta è no |
|---|---|---|
| F1 | L'indirizzo provvisorio `workers.dev` non si vede e non si legge in nessun fotogramma (nemmeno sfocato male)? | **blocca** |
| F2 | Nelle schermate i nomi al tavolo sono inventati e non sono quelli dei giocatori-computer usati per persone? | si corregge |
| F3 | Il link porta al dominio nuovo, e sul sito l'informativa corretta è già al suo posto? | **blocca** il primo post |
| F4 | Il materiale non porta nel sito pulsanti, pixel o codici di tracciamento delle piattaforme? (Servirebbe il banner.) | **blocca** finché LEG e Sergio non dicono sì |

## 2. Esito per i materiali che esistono oggi

Valutati **solo dai documenti** (`docs/campagna/`, `docs/organizzazione/consegne/social/`): LEG non ha visto i video
né ascoltato l'audio. Dove serve guardare il file lo diciamo.

| Materiale | Esito | Che cosa manca |
|---|---|---|
| Video V9 «Come si comincia» (29 s, registrazioni vere) | **Può uscire dopo tre correzioni.** Nessuna persona, nessuna AI, frasi vere. | F1: rifarlo con il dominio nuovo. E3: dire quali suoni contiene e con quale licenza (il documento dice «Epidemic Sound dalla libreria di Higgsfield»). A6: il passo «TV» non deve far credere che il Chromecast dal telefono funzioni prima della pubblicazione del ricevitore. |
| Video V7 «Le tue carte» (11 s) | **Può uscire dopo le stesse correzioni** (F1, E3). | Come sopra. |
| Video V10 «Da lontano» (16 s) | **Fermo.** | Il gioco da case diverse non è stato provato su reti vere (prova C5 del piano di lancio): A5. Poi F1 ed E3. |
| Fotogrammi del pilota A1, A2, B, C | **Scartati** da Sergio e dalla revisione del 17/12. Non escono. | Nei prossimi: C1, C5, D3, E6. |
| Testi dei primi post (`consegne/social/testi-primi-post.md`) | **Frasi a posto per A1-A4.** «I giochi sono 28» verificato in `games/index.js`. «Non installi niente e non ti registri» vero con gli account spenti. | «Tombola» negli elenchi e negli hashtag è uso comune del nome: accettabile nei post, da togliere dalle inserzioni (B3). «Nessuno vede le carte di un altro, nemmeno per sbaglio» è vero durante la partita; a fine partita il foglio «Controlla la partita» mostra le carte (G13): frase accettabile. Il Post 4 resta fermo come V10. |
| Trailer «A Natale c'è posto per tutti» (`contenuti.md`, righe 48-65) | **Fermo, da rifare.** | Quasi tutto generato con l'AI con schermi accesi (C5), nessuna etichetta prevista (C1), musica non indicata (E1), scena con il bambino LEO di 9 anni nei prompt (D3). |
| Reel R1-R19 con clip AI (`contenuti.md`) | **Fermi finché le clip non sono rifatte con il metodo nuovo.** | C1 su tutti. R13 e R14 hanno la tombola nel titolo: bene nei post, fuori dalle inserzioni (B3). R15 «Nonna Ada»: è il nome di un giocatore-computer, va bene solo riferito al computer, mai a una persona in scena (C4). |
| R17 «Quando scopri che puoi giocare sulla TV» | **Esce solo se è vero.** | La didascalia dice «Nessun attore, nessuna AI: la prima volta di un gruppo vero»: serve una ripresa vera con le liberatorie (C3, D1). |
| UGC U1 «Il diario della padrona di casa», U3, U4, U5 | **No così come sono.** | Racconto in prima persona fatto con clip generate: è la finta testimonianza della riga C2. Si possono fare come scenette dichiarate, oppure con persone vere e liberatoria. |
| UGC U2 «Nonno contro la TV» | **Solo con liberatoria.** | Ripresa vera di una persona anziana riconoscibile: D1. «90 anni» deve essere vero (A5). |
| Prompt in `docs/campagna/prompt-higgsfield.md` | **Da rivedere prima di generare.** | Il personaggio LEO è un bambino di 9 anni: D3. |
| Voce «Bram» e le tre voci AI di prova | **Non verificato.** | E5: VIS annota da quale strumento vengono e che cosa permette la sua licenza. |
| Biografia dei profili | **A posto** per A1-A9. | Il link aspetta il dominio (F3). |

## 3. Come si usa

1. Chi prepara il materiale copia la lista, risponde riga per riga e la mette accanto al materiale.
2. LEG scrive l'esito in una riga: «può uscire», «può uscire dopo …», «fermo».
3. Per le inserzioni a pagamento, in più: pubblico dai 18 anni, niente B2 e B3, e Sergio decide se sentire prima un
   legale (R16, R17).
4. Dopo l'uscita, se arriva una contestazione (diritti, persona ritratta, piattaforma), il post si toglie subito e si
   scrive un `problema` in bacheca.
