# Lancio sui social di domenica 20/12/2026: strategia, calendario, primo annuncio, misure

Bozza di SOC del 19/12/2026 sera, per il coordinatore che la rivede e la porta a Sergio. **Stato: da approvare.**
Niente di questo documento è stato pubblicato, generato, speso o mandato a un servizio esterno. I profili li tocca solo
Sergio, o chi lui autorizza per scritto: cambiare la bio, pubblicare, aprire la pagina Facebook e mandare il messaggio
su WhatsApp sono azioni sue.

Da dove vengono i fatti: `docs/campagna/social/funzioni-reali.md` (il §1 è aggiornato oggi con gli account accesi) e il
codice del ramo `claude/zealous-cannon-z8icw1` (HEAD `6501bca`). Un testo che non trova lì la sua prova non esce.
Struttura presa dalle skill `campaign-plan`, `draft-content`, `brand-review` e `performance-report`; dove contrastano
vale `scrittura-desco`.

Rapporto con i documenti che ci sono già:

- Aggiorna `docs/campagna/social/strategia-instagram.md` (stamattina): il calendario del §12 per i giorni dal 20/12 al
  2/1, il cartello 5 del §8 (ora c'è la versione con l'account e il codice della TV), il primo commento del §10.3, il
  link del profilo del §13 (ora con l'indirizzo breve e i parametri della campagna) e le misure del §14. Il resto di
  quel documento (pilastri, rubriche, carosello, regole creative) resta valido.
- `docs/organizzazione/consegne/social/piano-editoriale.md` e `testi-primi-post.md` sono del 17/12 e dicono ancora
  «non ti registri» e `[dominio]`: dopo il sì di Sergio il coordinatore li segna come superati da questo file.

## 0. In breve

1. **Il primo annuncio spiega**, non annuncia. Dice perché Desco esiste (al tavolo di casa qualcosa va sempre storto),
   che cosa permette di fare (la TV è il tavolo, il telefono è la tua mano, 28 giochi con le regole di casa) e perché
   provarlo adesso (si apre dal browser e contro il computer si gioca subito, senza account).
2. **Formato del 20/12**: il Reel del film 1 «Ne manca una» (20 s, approvato da Sergio il 18/12), con una didascalia
   che spiega, un primo commento sui passi e sei storie con le schermate vere. Il carosello di spiegazione esce
   martedì 22/12, perché va prodotto e LEG deve leggerlo un giorno prima.
3. **Il vincolo nuovo**: dal 19/12 gli account sono accesi. Chi apre un tavolo con gli amici deve avere un account;
   chi gioca da solo o si siede al tavolo di un altro no. La TV con il browser si collega con un codice di 4 lettere.
   Questo percorso **non è ancora stato provato su una TV vera**: è la prima cosa che Sergio fa stasera (§E).
4. **Instagram dal 2/12/2026** toglie dai consigliati i contenuti realistici fatti con l'AI senza etichetta: il film 1
   esce solo con l'etichetta AI della piattaforma accesa e la riga in didascalia.
5. **Misure**: i pannelli delle piattaforme, Cloudflare Web Analytics e i contatori di Desco per fonte e campagna,
   pubblicati il 19/12 sera (`npm run statistiche`). Nessuna cifra di obiettivo prima della lettura di lunedì 28/12.

## A. Strategia

### A.1 Posizionamento e messaggio principale

**Il messaggio principale**: «La TV è il tavolo. Il telefono è la tua mano.» È la frase di MKT, già nei video approvati,
e dice in sette parole la cosa che nessun altro offre bene (ricerca sui concorrenti, `posizionamento.md` §3, P25).

**Perché Desco esiste**, detto come lo direbbe una persona: per giocare a carte in compagnia senza le cose che rovinano
la partita. Nel mazzo manca una carta, chi è in fondo non vede le carte in tavola, qualcuno sbircia, i punti sul
foglietto non tornano, si discute su come si gioca.

**Che cosa permette di fare** (ogni riga ha la prova in `funzioni-reali.md`):

| Che cosa | Prova |
|---|---|
| La TV o il computer è il tavolo che vedono tutti; il telefono di ognuno tiene le sue carte | §2, §4 |
| Le carte le dà il tavolo e i punti li conta il tavolo | §6 |
| 28 giochi della tradizione, da 1 a 30 persone | §6 |
| Le varianti di casa si scelgono prima del «Via!» | §6 |
| Contro il computer si gioca subito, senza account, a tre livelli | §1, §7 |
| Si apre dal browser: non si installa niente | §2 |

**Perché provarlo adesso**: basta il telefono, non si installa niente e contro il computer non serve l'account. La
serata con la TV viene dopo, ed è lì che Desco si capisce davvero.

**Posizionamento in una frase** (per uso interno, non si pubblica così): per chi in casa vuole fare una partita a carte
in compagnia, Desco è il tavolo da gioco che si apre dal browser: la TV fa da tavolo per tutti e il telefono di ognuno
tiene le sue carte, con i giochi italiani di sempre e le regole di casa.

**Correzione da chiedere a MKT** (tramite il coordinatore): `posizionamento.md` §1 e la riga «Scrivi il tuo nome e ti
siedi: non serve un account» del §4 oggi sono vere solo per chi si siede al tavolo di un altro, non per chi lo apre.

**Che cosa non si dice**: tutto l'elenco del §13 di `funzioni-reali.md`, più le correzioni del suo §1. In breve: niente
Chromecast dal telefono, niente iPhone, niente «da lontano» prima della prova fra reti diverse (C5), niente «senza
account» per tutti, niente prezzo senza la frase approvata, niente Sette e mezzo e Mercante in fiera.

### A.2 Pubblico

Le persone sono quelle di MKT (`posizionamento.md` §2) e di `strategia-instagram.md` §3. **Età e abitudini sono
ipotesi**: nessuna ricerca sul pubblico di Desco è stata fatta e i profili non hanno ancora numeri.

| Chi | Ipotesi sul canale dove lo troviamo | Che cosa gli serve sentire domani |
|---|---|---|
| **Chi organizza la serata delle feste** (la persona da convincere: gli altri li porta lei) | Facebook, Instagram, i gruppi di famiglia su WhatsApp | Che basta una TV con il browser o un computer e un telefono a testa, che ci sono la Tombola e la Briscola |
| **Il gruppo di amici** che gioca già a carte | Instagram, TikTok | Che le regole di casa si scelgono prima e che non si installa niente |
| **Chi gioca da solo** (la porta d'ingresso: chi tocca il link è da solo con il telefono) | Tutti | Che può provare adesso, contro il computer, senza account |
| **Chi ha qualcuno lontano** | Instagram, Facebook | Domani niente: il gioco fra reti diverse non è provato (C5) |

**Che cosa dicono i dati pubblici sull'Italia** (non sono dati di Desco e non dicono niente sul suo pubblico):

- DataReportal, «Digital 2027: Italy» (pubblicato il 4/11/2026, numeri delle piattaforme per gli inserzionisti, non
  persone uniche): 44,1 milioni di identità sui social a ottobre 2026 (74,9% della popolazione); a fine 2026 YouTube
  raggiunge 44,1 milioni di persone, Facebook 28,3 milioni (48,1%), Instagram 28,2 milioni (47,9%), TikTok 23,5
  milioni di adulti (46,5% dei maggiorenni).
- Audicom-Audiweb, letti nell'articolo di Sky TG24 del 1/12/2025 (gennaio-settembre 2025): Facebook circa 35,8 milioni
  di utenti al mese con 13 ore e 29 minuti al mese a testa, Instagram circa 32,9 milioni con 8 ore e 52 minuti, TikTok
  22,4 milioni.
- WhatsApp: non ho trovato un dato recente e verificabile sull'Italia. Che sia il canale del passaparola in famiglia è
  un'ipotesi.

Che cosa ne ricavo: Facebook, Instagram e TikTok raggiungono ognuno circa metà degli italiani, quindi la scelta fra i
canali si fa sul ruolo di ognuno, non sulla grandezza. Le età per canale non le ho lette su una fonte: si controllano
nei pannelli di Instagram e TikTok quando i profili avranno abbastanza seguaci per mostrarle (soglia ricordata a
memoria, da controllare nell'app).

### A.3 Canali e ruolo di ognuno

Non tutti uguali: ogni canale ha un compito e un formato.

| Canale | Ruolo | Che cosa ci va | Link | Stato |
|---|---|---|---|---|
| **Instagram** | La casa di Desco: spiega, fa salvare, porta al sito. Primo canale per scelta di Sergio del 15/12 | Reel per arrivare a chi non ci conosce; caroselli per spiegare e farsi salvare; storie ogni giorno di uscita, con l'adesivo del link; storie in evidenza | Bio `desco.games/ig`; adesivo del link nelle storie con i parametri della campagna | Aperto il 18/12 |
| **TikTok** | Arrivare a chi non ci conosce e capire quale attacco ferma di più | Solo video verticali, corti; gli annunci «mazzo» e «natale-tombola» servono a confrontare due attacchi | Solo nella bio (`desco.games/tt`), se il campo del sito c'è (§C.9); nelle didascalie i link non si toccano | Aperto il 18/12 |
| **Facebook** | Chi organizza in famiglia e i gruppi: è il canale dove un post si condivide più facilmente con i parenti (ipotesi) | Gli stessi video e caroselli, con testi più distesi e il link cliccabile nel post | Bio `desco.games/fb`; link nei post con i parametri | **Non si sa se la pagina c'è**: che cosa serve per aprirla in §C.9 |
| **WhatsApp** | Passaparola, non un canale di Desco | Il messaggio di Sergio alle persone che conosce, se vuole mandarlo; gli inviti «mandalo a chi apparecchia la tavola» nei post | Link con `utm_source=whatsapp` | Lo decide Sergio |
| **YouTube Shorts** | Archivio dei video e ricerca, più avanti | Gli stessi video verticali | `desco.games/yt` | **Proposta: dopo il 6/1**, quando ci sono almeno cinque video. Un profilo in più da curare nelle feste toglie tempo alle risposte, e nelle descrizioni degli Shorts i link non si toccano (ricordato a memoria, non riletto) |

Non ora: X, Threads, Pinterest. Le comunità di giochi su Reddit e simili restano una proposta di MKT per la seconda
settimana, solo come presentazione scritta da Sergio in prima persona e dopo aver letto le regole di ogni comunità.

### A.4 Giorni e orari

**Che cosa dicono gli studi generali.** Sprout Social, «Best times to post on social media in 2026» (pubblicato il
31/03/2026; circa 2 miliardi di interazioni di circa 307.000 profili fra il 27/11/2025 e il 27/02/2026; ore locali):

- Instagram: martedì 13-19, mercoledì 12-21;
- TikTok: da martedì a venerdì 14-18;
- Facebook: martedì e mercoledì 12-20;
- la domenica è il giorno più debole su tutte le reti; fine settimana e prima mattina sono le fasce peggiori.

**Non sono dati di Desco**: sono medie di profili di marchi di ogni tipo e di ogni paese, non dicono niente
dell'Italia, delle feste e di chi gioca a carte la sera.

**Che cosa proponiamo e perché.**

- **Uscite alle 18:30** nei giorni normali, **alle 17:00 a Santo Stefano**, **storie del pomeriggio (16:00-16:30)** la
  Vigilia e il 31/12. Desco si usa la sera: l'invito «stasera aprilo sulla TV» funziona se arriva prima di cena.
- **Domenica 20/12**: il giorno l'ha scelto Sergio. Lo studio dice che la domenica rende meno; va bene lo stesso,
  perché il primo post serve soprattutto a chi arriva sul profilo nei giorni dopo. Il pezzo che spiega di più, il
  carosello, esce **martedì 22/12**, il giorno migliore secondo lo studio.
- **Natale e Capodanno senza uscite nel feed**: si risponde solo alle domande urgenti.
- **Dal 28/12** le ore si correggono con i numeri veri: i pannelli di Instagram e TikTok mostrano quando i seguaci
  sono attivi, ma solo dopo un certo numero di seguaci (da controllare nell'app).

### A.5 Racconto

Ogni pezzo risponde alla domanda che una persona ha in quel momento. In ordine:

1. **«Ne manca una»** (20/12): perché esiste Desco. Il mazzo di casa perde sempre una carta; al tavolo di Desco le
   carte ci sono tutte e i conti tornano.
2. **«Stasera il tavolo è la TV»** (22/12): che cos'è e come si comincia.
3. **Le feste** (23, 24, 30, 31/12): la Tombola sulla TV, i giochi della Vigilia e di Capodanno.
4. **Le regole di casa tua** (26/12): ognuno ha le sue, e su Desco si scelgono prima. Fa parlare nei commenti.
5. **Il gesto** (28/12): tocchi la carta sul telefono e la TV la mette in tavola.
6. **Si comincia così** (29/12): il percorso vero, in un video, per chi prepara Capodanno.
7. **Da solo** (2/1): quando le feste finiscono, si gioca anche contro il computer.

Niente testimonianze inventate, niente persone generate che parlano come clienti (LEG C2). Parla sempre Desco, con il
«tu».

### A.6 Identità visiva

Vale `strategia-instagram.md` §6, in breve:

- **Colori**: verde del panno `#12594A` con i suoi scuri `#0C4136` e `#072B24`; oro `#F2B33D` per il bordo delle card e
  la parola che conta; avorio `#FFF8EA` per il testo; rosso del «Via!» `#C8362B` solo dove c'è un'azione; rosso delle
  feste `#7E211B` solo fino al 6/1.
- **Caratteri**: Parkinsans per titoli e testi; Bricolage Grotesque solo dentro le carte.
- **Titoli** in stampatello maiuscolo su una card scura con il bordo d'oro (Sergio, 18/12); il testo sotto in
  minuscolo. Un'idea per cartello o per storia, al massimo 25 parole.
- **Logo**: il tavolino corallo che sorride, con l'occhiolino nella chiusura dei video (`lib.js`, `chiusura()`, che dal
  18/12 scrive «desco.games»).
- **Dentro TV e telefoni solo schermate vere** di Desco, catturate da partite vere. Un telefono per persona, tenuto come
  una mano di carte, con lo schermo verso chi lo tiene.

**Come si evita l'aspetto da foto di repertorio o artificiale.**

| Sì | No |
|---|---|
| Case italiane vissute, di sera, luce di lampada, un po' di disordine | Salotti da catalogo, luci al neon, fondi sfumati viola e blu |
| Persone comuni di età diverse, pelle vera, vestiti di casa, sguardi alla TV, al telefono o fra loro | Sorrisi in camera, modelli, facce famose o somiglianti a persone vere |
| Schermate vere montate sugli schermi verdi (`tools/campagna/schermo.py`, `tools/campagna/film/`) | Interfacce, numeri o carte disegnati dal generatore |
| Carte napoletane e francesi di Desco (`carte.mjs`) montate sopra | Figure di carte generate, mazzi in commercio |
| Testo in una fascia a parte | Scritte sopra le persone; etichette sull'AI sovrapposte all'immagine (l'etichetta la mette la piattaforma) |
| Dopo Desco sul tavolo niente carte di carta, gettoni o foglietti (regola V5 del 18/12) | Monete, fiches, tavoli da sala da gioco |
| Natale leggero, solo fino al 6/1, senza albero | Neve, alberi, bambini generati nei materiali nuovi (LEG D3) |

### A.7 Inviti all'azione e link

Sempre uno di questi, con le stesse parole, così la gente li riconosce:

| Per chi | Invito |
|---|---|
| Chi è da solo adesso | «Apri desco.games dal telefono e gioca una partita contro il computer.» |
| La serata | «Stasera aprilo sulla TV e giocate tutti.» |
| Chi organizza | «Salva il post e mandalo a chi apparecchia la tavola delle feste.» (dopo il 6/1: «…a chi organizza la serata.») |
| Chi non conosce un gioco | «Fai un giro di prova.» |

Quando l'invito parla della serata, si aggiunge una riga sola: «Per aprire il tavolo con gli amici serve un account,
per sedersi bastano un nome e un animale.»

**Link** (schema fisso del coordinatore). L'indirizzo si scrive sempre per intero, «desco.games», anche dove c'è il
link: chi vede il video fuori dal profilo deve poterlo scrivere a mano.

| Dove | Link |
|---|---|
| Bio di Instagram | `desco.games/ig` (rimanda a `desco.games/?utm_source=instagram&utm_medium=bio&utm_campaign=profilo`) |
| Bio di TikTok | `desco.games/tt` |
| Bio di Facebook | `desco.games/fb` |
| Canale YouTube (più avanti) | `desco.games/yt` |
| Storie di Instagram del 20/12 | `https://desco.games/?utm_source=instagram&utm_medium=storia&utm_campaign=lancio&utm_content=prova-ora` e `…&utm_content=stasera-tv` |
| Post di Facebook del 20/12 | `https://desco.games/?utm_source=facebook&utm_medium=video&utm_campaign=lancio&utm_content=film1` |
| Messaggio WhatsApp | `desco.games/wa` (rimanda a `desco.games/?utm_source=whatsapp&utm_medium=messaggio&utm_campaign=passaparola`) |
| Didascalie di Instagram e TikTok | Solo «desco.games» scritto: lì i link non si toccano |

Regole: niente accorciatori di link di altri servizi; `utm_content` solo con lettere minuscole, cifre e trattino, e il
nome del pezzo (`film1`, `prova-ora`, `stasera-tv`, `vigilia`, `capodanno`). L'indirizzo breve per WhatsApp
(`desco.games/wa`) c'è dal 19/12 sera, perché il link lungo in un messaggio personale si legge male.

## B. Calendario di 14 giorni (dom 20/12 → sab 2/1)

Stato del materiale: **pronto** (esiste ed è approvato), **da produrre** (VIS o il coordinatore, a 0 crediti salvo dove
scritto), **aspetta Sergio** (un suo sì sul pezzo, sui crediti o sulla pagina Facebook). Ogni uscita aspetta anche il
controllo di LEG sui testi, un giorno prima. Se un materiale non è pronto, quel giorno non esce niente: i giorni non si
riempiono. Le ore sono ipotesi (§A.4).

| Giorno | Ora | Piattaforma | Formato | Pezzo | Materiale |
|---|---|---|---|---|---|
| **dom 20/12** | 18:30 | Instagram | Reel 20 s, fissato in alto | Film 1 «Ne manca una», testi del §C | **Pronto** (v8 approvato il 18/12); **aspetta Sergio**: sì con l'etichetta AI e il bambino generato (§E punto 3) |
| | 18:30-19:00 | Instagram | 6 storie | «Che cos'è Desco» (§C.6) | **Da produrre** (schermate vere); la 6 solo dopo la prova della TV |
| | 18:45 | TikTok | Video 20 s, fissato in alto | Film 1 | Come sopra |
| | 19:00 | Facebook | Video e testo | Film 1 | **Aspetta Sergio** (la pagina) |
| | dalle 19:30 | WhatsApp | Messaggio | §C.4 | Testo pronto; **aspetta Sergio** (lo manda lui, se vuole) |
| lun 21/12 | 18:30 | Instagram | 2 storie | Le risposte alle prime domande vere (se arrivano); sondaggio «Stasera con chi giochi?» «In famiglia» · «Con gli amici» | **Da produrre** |
| | 18:30 | TikTok | Video 11,6 s | Annuncio «mazzo» («Il mazzo è rimasto a casa.») | **Aspetta Sergio** (giudizio); **da rifare** con la chiusura che scrive desco.games |
| **mar 22/12** | 18:30 | Instagram | Carosello di 10 cartelli 4:5, fissato in alto | «Stasera il tavolo è la TV» (`strategia-instagram.md` §8, cartello 5 nella versione del §C.6 storia 6) | **Da produrre**; versione grafica a 0 crediti, con le foto **aspetta Sergio** (crediti, §C.8); testi a LEG entro il 21/12 |
| | 18:30 | Instagram | 9 storie | Le storie del carosello (`strategia-instagram.md` §9) | **Da produrre** |
| | 18:45 | TikTok | Post di foto | Il carosello | **Da produrre**; il formato si controlla nell'app |
| | 19:00 | Facebook | Carosello | Il carosello | **Aspetta Sergio** (la pagina) |
| mer 23/12 | 18:00 | Instagram, Facebook | Carosello di 5 | «Tre giochi per la Vigilia»: Tombola, Cucù, Quiz delle feste (`testi-primi-post.md`, post 3, con «desco.games») | **Da produrre** (schermate da rifare su desco.games) |
| | 18:00 | Instagram | Storia | Conto alla rovescia «Tombola della Vigilia» | **Da produrre** |
| | 18:15 | TikTok | Video 12,5 s | Annuncio «natale-tombola» | **Aspetta Sergio** (giudizio) |
| **gio 24/12** | 11:00 | Instagram, Facebook | Reel | Film 3 «Il tabellone» **solo** se è pronto e approvato entro il 23/12 sera; altrimenti l'annuncio «natale-tombola» | Film 3: **non pronto**, non si annuncia; annuncio: **aspetta Sergio** |
| | 16:30 | Instagram (e storie di Facebook) | Storia con il link | «Stasera tieni pronta la TV» (`utm_content=vigilia`) | **Da produrre** |
| ven 25/12 | | | | Nessuna uscita. Una storia di auguri solo se il cartello è pronto, altrimenti niente | **Da produrre** o niente |
| **sab 26/12** | 17:00 | Instagram, Facebook | Carosello di 4 | «Le regole di casa tua» (Scopa: re bello, napola, a quanti punti) | **Da produrre** (la schermata delle regole va rifatta) |
| | 17:00 | Instagram | Storia | Riquadro delle domande «Da voi come si gioca la Scopa?» | **Da produrre** |
| dom 27/12 | sera | Instagram | Storie | Le risposte, senza nome e senza foto di chi ha scritto | **Da produrre** la sera stessa, se ci sono risposte |
| **lun 28/12** | mattina | | | Lettura della prima settimana con MKT (§D.4) | |
| | 18:30 | Instagram, TikTok, Facebook | Reel 8-15 s | «Tocchi la carta, la TV la mette in tavola» (R19) | **Da produrre** (`schermate.mjs sincro`, 0 crediti) |
| mar 29/12 | 18:30 | Instagram, TikTok, Facebook | Reel 18-20 s, fissato in alto | «Si comincia così», rifatto con il percorso vero: account, codice della TV, QR | **Da produrre**; solo dopo la prova vera della TV. Il video «Come si comincia» del 17/12 non vale: salta il codice della TV e mostra il Chromecast |
| mer 30/12 | 18:00 | Instagram, Facebook | Carosello di 4 | «La tombola di Capodanno» | **Da produrre** (schermate da rifare) |
| | 18:15 | TikTok | Video 16,8 s | «Le tue carte» | **Aspetta Sergio** (giudizio) |
| gio 31/12 | 16:00 | Instagram (e storie di Facebook) | Storia con il link | «Stasera la tombola sulla TV» (`utm_content=capodanno`) | **Da produrre** |
| ven 1/1 | | | | Nessuna uscita | |
| **sab 2/1** | 18:30 | Instagram, TikTok, Facebook | Reel o carosello di 3 | «Da solo contro il computer»: Facile, Normale, Bravo | **Da produrre**; piano B con le schermate `solo-prep` e `solo-briscola` rifatte |
| | 18:30 | Instagram | Storia | Sondaggio «Facile, Normale o Bravo?» | **Da produrre** |

Nel feed di Instagram: nove uscite in quattordici giorni. Fissati in alto (Instagram ne tiene tre, ricordato a memoria):
dal 22/12 il carosello e il film 1; dal 29/12 anche «Si comincia così».

Regole del calendario:

- **Sette e mezzo e Mercante in fiera** non compaiono mai, nemmeno nei nomi che passano nei video (controllare il tunnel
  dei giochi di `demo2` e la griglia del carosello grafico).
- **I giochi delle feste** escono nei post solo fino al 6/1.
- **«Da lontano»** (video e annuncio) entra solo dopo la prova C5 fra reti diverse: in questi 14 giorni non c'è.
- **Film 3** non si annuncia e non si mette in calendario finché non è pronto e approvato: il 24/12 è solo un posto
  libero.
- **Nei materiali nuovi** solo adulti generati (LEG D3); il film 1 è una scelta di Sergio.

## C. Pacchetto di domenica 20/12

### C.1 Concetto creativo: «Ne manca una»

Al tavolo di casa manca sempre qualcosa: una carta nel mazzo, la vista delle carte per chi è in fondo, un conto che
torni. Desco nasce per questo: la TV fa da tavolo per tutti, il telefono di ognuno tiene le sue carte, e le carte e i
punti li tiene il tavolo. Il film 1 mostra il problema e la serata; la didascalia, il primo commento e le storie dicono
che cos'è, che cosa fa e come lo provi adesso.

Perché questo concetto: parte da una cosa che ogni famiglia italiana ha vissuto (il mazzo da 38 carte), non da una
promessa; mostra il prodotto vero (schermate vere dentro la TV e i telefoni); e non dice «È arrivato Desco», dice
perché serve.

### C.2 Formato consigliato

| Pezzo | Formato | Perché |
|---|---|---|
| **Film 1 «Ne manca una»** | Reel 9:16, 1080 × 1920, 20 s, con la copertina pensata per la griglia 3:4 | È l'unico pezzo finito e approvato da Sergio. Su un profilo nuovo, senza seguaci, i Reel sono il formato che le piattaforme mostrano a chi non ci segue (pratica comune, non verificata su numeri di Desco). Fa sentire il «perché» meglio di un cartello |
| Didascalia lunga | Testo sotto il Reel | La spiegazione sta qui: che cos'è, che cosa fa, come lo provi adesso |
| Primo commento | Commento di Desco, fissato | I passi per la TV, così la didascalia resta leggibile |
| 6 storie | 9:16 con le schermate vere | Spiegano una cosa alla volta e portano il link con i parametri della campagna |

**Perché non il carosello domani**: va prodotto (schermate su desco.games, foto o piano grafico), i suoi testi devono
arrivare a LEG un giorno prima, e il cartello «Si comincia» dipende dalla prova della TV di stasera. Esce martedì.

**Piano B**, se Sergio non vuole il film 1 domani (bambino generato, voce generata, parere di un legale): il Reel
dell'annuncio «mazzo» (11,6 s, solo grafica e schermate vere, nessuna persona generata), **rifatto** con la chiusura
che scrive desco.games (era del 18/12 mattina, prima del cambio di `lib.js`: va controllato anche il QR). Stessa
didascalia senza la riga sull'AI. Serve il giudizio di Sergio sul video stasera.

### C.3 Titolo e invito all'azione

- **Titolo sulla copertina del Reel**: «LA **TV** È IL TAVOLO.» e sotto, più piccolo, «Il telefono è la tua mano.» Il
  titolo dice che cos'è anche a chi vede solo la griglia del profilo. «Ne manca una» resta il nome del film, non il
  titolo: da solo non spiega.
- **Prima riga della didascalia**: «Desco è un sito per giocare a carte e ai giochi da tavolo italiani: la TV fa da
  tavolo e il telefono di ognuno tiene le sue carte.»
- **Invito principale**: «Apri desco.games dal telefono e gioca una partita contro il computer.»
- **Invito per la sera**: «Stasera aprilo anche sulla TV e giocate tutti.»
- **Invito a far girare**: «Salva il video e mandalo a chi apparecchia la tavola delle feste.»

### C.4 Testi finali per piattaforma

Scritti con la skill `scrittura-desco`. Aspettano LEG e poi Sergio. Le parti fra parentesi quadre sono istruzioni, non
testo da pubblicare.

**Instagram, didascalia del Reel** (circa 1.080 caratteri, il limite è 2.200)

> Desco è un sito per giocare a carte e ai giochi da tavolo italiani: la TV fa da tavolo e il telefono di ognuno tiene le sue carte.
>
> L’abbiamo fatto per le serate in cui si gioca in tanti e qualcosa va sempre storto: nel mazzo manca una carta, chi è in fondo non vede le carte in tavola e i punti sul foglietto non tornano. Su Desco le carte le dà il tavolo e ci sono tutte, i punti li conta il tavolo, e sulla TV tutti vedono le carte giocate e a chi tocca. Le tue carte le vedi solo tu.
>
> Ci sono 28 giochi della tradizione, dalla Briscola alla Tombola, e le regole di casa tua si scelgono prima del via.
>
> Prova adesso: apri desco.games dal telefono e gioca una partita contro il computer. Non installi niente e non serve un account. Il link è nella bio.
>
> Stasera aprilo anche sulla TV e giocate tutti. Per aprire il tavolo con gli amici serve un account, per sedersi bastano un nome e un animale.
>
> Salva il video e mandalo a chi apparecchia la tavola delle feste.
>
> Scene create con l’AI. Le schermate di Desco sono vere.
>
> #giochidicarte #briscola #scopa #tombola #giochidatavolo

Al momento di pubblicare: **etichetta AI di Instagram accesa** (in «Impostazioni avanzate», ricordato a memoria);
copertina del §C.7; testo alternativo: «Una famiglia gioca a carte in salotto: sulla TV c’è il tavolo della Scopa, ognuno
ha le sue carte sul telefono.» [da adattare al film: SOC non l'ha visto].

**Instagram, primo commento** di Desco, da fissare [solo dopo la prova della TV di stasera]

> Come si gioca insieme. Serve una TV con il browser oppure un computer collegato alla TV, e un telefono a testa. Sulla TV apri desco.games e tocca «Usa questo schermo come TV»: compare un codice. Chi apre il tavolo lo scrive sul telefono in «Collega la TV». Gli altri inquadrano il QR sulla TV e si siedono.

Se la prova della TV non riesce, il primo commento diventa:

> Contro il computer giochi subito dal telefono, senza account: apri desco.games e scegli un gioco. Molti giochi sono anche per due.

**TikTok, didascalia** (la prima riga è quella che si legge senza toccare «altro»)

> Desco è un sito per giocare a carte italiane: la TV fa da tavolo, il telefono tiene le tue carte. Si apre dal browser e non installi niente. Prova una partita contro il computer su desco.games (link nel profilo).
>
> Scene create con l’AI. Le schermate di Desco sono vere.
>
> #giochidicarte #briscola #scopa #tombola #giochidatavolo

Se nella bio di TikTok il link non c'è (§C.9), «(link nel profilo)» diventa «(scrivilo nel browser)». Al momento di
pubblicare: **«Contenuto generato dall’AI» acceso** (TikTok chiede l'etichetta sui contenuti realistici fatti con l'AI e
può togliere quelli senza: pagina di aiuto di TikTok, letta oggi).

**Facebook, post con il video** [solo se Sergio apre la pagina; niente hashtag]

> Desco è un sito per giocare a carte e ai giochi da tavolo italiani con la famiglia e gli amici: la TV fa da tavolo e ognuno tiene le sue carte sul telefono.
>
> L’abbiamo fatto per le serate in cui si gioca in tanti e qualcosa va sempre storto: nel mazzo manca una carta, chi è in fondo non vede le carte in tavola e i punti sul foglietto non tornano. Su Desco le carte le dà il tavolo, i punti li conta il tavolo e sulla TV tutti vedono la partita. Le tue carte le vedi solo tu.
>
> Ci sono Briscola, Scopa, Burraco, Scala 40, Tombola e altri giochi della tradizione, 28 in tutto, con le regole di casa tua da scegliere prima del via.
>
> Per provarlo basta il telefono: apri il link e gioca una partita contro il computer. Non installi niente.
> https://desco.games/?utm_source=facebook&utm_medium=video&utm_campaign=lancio&utm_content=film1
>
> Per le feste aprilo sulla TV o su un computer collegato alla TV. Per aprire il tavolo con gli amici serve un account, per sedersi bastano un nome e un animale.
>
> Se in famiglia c’è chi organizza la tombola, mandaglielo.
>
> Scene create con l’AI. Le schermate di Desco sono vere.

Anche qui l'etichetta AI di Meta accesa.

**WhatsApp, messaggio di Sergio** alle persone che conosce [in prima persona, lo manda lui se vuole; nessun nome nel
repository]

> Vi faccio vedere una cosa a cui lavoro da un po’. Si chiama Desco ed è un sito per giocare a carte e ai giochi da tavolo italiani: la TV fa da tavolo e ognuno tiene le sue carte sul telefono. Ci sono Briscola, Scopa, Burraco, Tombola e altri 24 giochi.
>
> Potete provarlo subito dal telefono, contro il computer, senza installare niente:
> https://desco.games/wa
>
> Alle feste lo apriamo sulla TV e giochiamo tutti insieme. Se qualcosa non va, ditemi che telefono avete e che cosa è successo. Mi serve soprattutto sapere com’è andata a chi ha un iPhone.

**WhatsApp, versione da inoltrare** (per chi lo gira ad altri)

> Desco è un sito per giocare a carte con la TV: la TV fa da tavolo e ognuno ha le sue carte sul telefono. Briscola, Scopa, Tombola e altri giochi, dal browser, senza installare niente. Provalo contro il computer: https://desco.games/wa

Dal 19/12 sera l'anteprima del link ha l'immagine (`apps/public/anteprima.jpg`, 1200 × 630: il logo, «La TV è il
tavolo. Il telefono è la tua mano.» e una schermata vera della Briscola sulla TV). WhatsApp e Facebook tengono in
memoria le anteprime vecchie: se esce ancora senza immagine, si prova con un link mai mandato prima.

### C.5 Hashtag

`#giochidicarte #briscola #scopa #tombola #giochidatavolo`, gli stessi su Instagram e TikTok; su Facebook nessuno.

- **Perché questi**: sono i nomi che la gente usa per questi giochi (suggerimenti di Google per l'Italia letti da SOC
  il 17/12, `ricerca-e-sito.md` §3: dicono che cosa si cerca, non quanto). Due nomi di giochi classici, uno delle
  feste, due della categoria.
- **Perché cinque**: è il limite di Instagram nel 2026 (Metricool, pagina del 21/01/2026, citata in
  `strategia-instagram.md` §17).
- **Nessun volume**: non abbiamo una fonte sul numero di post o di ricerche per hashtag.
- **Non si usano**: `#gratis` (LEG A3), `#natale` (generico, non porta chi gioca a carte: ipotesi), `#desco` (parola
  comune e nome di altri), nomi di concorrenti. Dal 7/1 `#burraco` prende il posto di `#tombola`.

### C.6 Storie di Instagram del 20/12, una per una

1080 × 1920. Testo nella fascia fra 270 e 1.580 px dall'alto, lasciando libere le fasce alta e bassa (pratica comune,
non regola ufficiale: si controlla nell'anteprima). Ogni storia è una card scura con il bordo d'oro sopra una
schermata vera o un fotogramma del film. Il testo degli adesivi si scrive nell'app.

| N. | Fondo | Titolo della card | Testo sotto | Adesivo | Materiale |
|---|---|---|---|---|---|
| 1 | Il Reel del film 1 condiviso nella storia | NE MANCA UNA. | Il nostro primo video: perché esiste Desco. | Nessuno | Pronto con il Reel |
| 2 | Le carte napoletane di Desco aperte a ventaglio (`carte.mjs`, 0 crediti), una carta che manca | IL MAZZO HA **38** CARTE. | Due sono sparite, e i punti sul foglietto non tornano. | **Quiz**: «Quante carte ha il mazzo napoletano?» 40 · 38 · 52 (giusta: 40) | Da produrre |
| 3 | La TV con il tavolo della Scopa, schermata vera su desco.games | LA **TV** È IL TAVOLO. | Tutti vedono le carte giocate, i punti e a chi tocca. | Nessuno | Da produrre |
| 4 | Il telefono con la mano della stessa smazzata | IL TELEFONO È LA TUA **MANO**. | Le tue carte le vedi solo tu. Tocchi una carta e va in tavola. | **Sondaggio**: «Stasera a che cosa giocate?» «Briscola» · «Scopa» | Da produrre |
| 5 | «Scegli il gioco» sul telefono, senza le tessere di Sette e mezzo e Mercante in fiera | PROVA **ADESSO**. | Apri desco.games dal telefono, scegli un gioco e tocca «Contro il computer». Non serve un account. | **Link** «Gioca dal browser» → `https://desco.games/?utm_source=instagram&utm_medium=storia&utm_campaign=lancio&utm_content=prova-ora` | Da produrre |
| 6 | Tre riquadri: la TV con «Collega questa TV» e il codice; il telefono con «Collega la TV»; la TV con il QR del tavolo | STASERA SULLA **TV**. | Chi apre il tavolo entra con il suo account e scrive il codice della TV. Gli altri inquadrano il QR e si siedono. | **Link** «Apri Desco» → `…&utm_content=stasera-tv` | Da produrre; **esce solo se la prova della TV di stasera riesce** |

Il testo della storia 1 «Il nostro primo video» si toglie se a Sergio suona come un annuncio; resta «perché esiste
Desco». Le storie 5 e 6 vanno nella storia in evidenza «Si comincia». Le risposte al quiz e al sondaggio non si
mostrano con i nomi di chi ha risposto.

### C.7 Istruzioni per grafica e video

**Copertina del Reel** (VIS o il coordinatore, 0 crediti)

- File 1080 × 1920; nella griglia del profilo si vede il centro a 3:4 (1080 × 1440, dai 240 px dall'alto): titolo e
  logo stanno dentro e ad almeno 70 px dai bordi laterali.
- Fondo: il fotogramma del film 1 in cui si vedono la TV con il tavolo vero e almeno una persona con il telefono in
  mano. Niente fotogrammi con la bocca aperta o con le mani sfocate.
- Card in basso, sopra la fascia verde `#072B24` con il bordo d'oro di 4 px: «LA **TV** È IL TAVOLO.» in Parkinsans
  avorio, «TV» in oro; sotto «Il telefono è la tua mano.». La card non copre volti né lo schermo della TV.

**Storie** (0 crediti)

1. Schermate su desco.games: `npm run build`, poi `SITO=desco.games node tools/campagna/schermate.mjs scopa solo pagine`
   (TV a 1600 × 900, telefoni a 600 × 1290). Le schermate di oggi in `docs/campagna/pagina/img/` sono del 15/12 e
   non valgono.
2. **Il percorso con l'account** (storia 6: «Collega questa TV», «Collega la TV» con il codice): `schermate.mjs` usa il
   server di sviluppo, che per quanto ho letto non accende gli account (da controllare). Le schermate si prendono con
   `OUT=<cartella fuori dal repository> node tools/e2e/hub-account-vero.mjs` (TV simulata, server e database veri),
   controllando che l'indirizzo scritto sulla TV sia desco.games e non 127.0.0.1; se non lo è, si rifà la schermata,
   non si ritocca. Richiesta a VIS e PRD: un modo con gli account accesi in `schermate.mjs`.
3. Storia 2: le carte di Desco in PNG (`tools/campagna/movimento/carte.mjs`) aperte a ventaglio in una scena di
   `lib.js`, fotografata con `rendi.mjs` (solo i fermi). Nessuna carta generata.
4. Card: lo stile di `tools/campagna/movimento/carosello.html` (card scura, bordo d'oro, stampatello maiuscolo),
   portato a 1080 × 1920.
5. Prima di consegnare: nessun pezzo del vecchio indirizzo provvisorio in nessun pixel; nessun nome dei giocatori del computer usato come persona
   (nelle partite da soli compaiono come computer, va bene); nessuna tessera di Sette e mezzo o Mercante in fiera; al
   massimo 25 parole per storia; ogni immagine guardata al 200%.

**Video**

- Film 1: si pubblica il file approvato, senza toccarlo. Prima di caricarlo, il coordinatore controlla con un
  fotogramma per secondo che la chiusura scriva desco.games e che non ci sia un QR verso il vecchio indirizzo (il
  film è del 18/12 pomeriggio, dopo il cambio di `lib.js` delle 14:43, ma SOC non l'ha visto).
- Lo stesso file su Instagram, TikTok e Facebook, senza il marchio di un'altra piattaforma sopra. La musica è quella
  del film (registro di VIS, LEG E1); niente brani della libreria delle piattaforme.
- Piano B: `ad.html?v=a` rifatto con `fai.sh` e la chiusura di oggi (§C.2).

### C.8 Prompt per Higgsfield

**Per domani non serve nessuna generazione.** I prompt qui sotto sono per le foto del carosello di martedì 22/12
(`strategia-instagram.md` §8, cartelli 1, 2 e 4) e per la sua storia 1. Sono in inglese perché i modelli rendono meglio
così, con i blocchi comuni di `docs/campagna/prompt-produzione.md` (STILE, TV, TELEFONI). La stima dei crediti la fa il
coordinatore. Nessun prompt nomina persone vere, nessuno chiede bambini, nessuno chiede carte, interfacce, numeri o
scritte. Voci: nessuna (le voci personalizzate «flavio», «ANDRE-1», «Roger» e l'avatar «Sergio» non si usano).

**H1 · Cartello 1 «Stasera il tavolo è la TV»** · DA APPROVARE: NESSUNA GENERAZIONE
Modello consigliato: Nano Banana Pro, immagine 4:5 (2k), 1 immagine e 2 varianti. Riferimenti facoltativi: fotogrammi
del film 1, se Sergio e LEG vogliono le stesse facce.

```
[STILE] Evening in a lived-in Italian living room, seen from behind and slightly to the side of an old fabric sofa,
three-quarter view, so that the wall-mounted TV is large and readable in the frame. Four adults of different ages
(around 30, 45, 60 and 70), ordinary faces, everyday home clothes, two on the sofa, one on a dining chair pulled close,
one in an armchair. A woman around 60 laughs while looking at the TV; a man around 45 thinks with his phone held close
to his chest. Warm floor lamp, a knitted throw, a low coffee table with two glasses and a small plate of biscuits.
Nothing else on the table: no playing cards, no paper, no coins, no chips. [TV] [TELEFONI] Each person holds exactly
one phone. Nobody looks at the camera. No children. No Christmas tree. No text, no numbers, no logos.
```

**H2 · Cartello 4 «Le tue carte le vedi solo tu»** · DA APPROVARE: NESSUNA GENERAZIONE
Modello consigliato: Nano Banana Pro, immagine 4:5 (2k), 1 immagine e 2 varianti.

```
[STILE] Over-the-shoulder close shot of a woman around 60 sitting on a sofa in the evening, holding her smartphone
close to her chest with both hands like a hand of cards, slightly tilted toward herself. The phone screen is in sharp
focus at a steep angle and shows a flat, perfectly uniform bright green colour (#1AA370) from edge to edge, no
interface, no reflections; her thumbs rest on the sides, never covering the centre of the screen. In the background,
out of focus, a wall-mounted TV that is ON with the same uniform green screen, all four corners visible, nobody in
front of it. Warm lamp light, reading glasses on her nose, a cardigan. No playing cards, no text, no numbers, no logos.
She does not look at the camera.
```

**H3 · Cartello 2 «Il mazzo ha 38 carte»** · DA APPROVARE: NESSUNA GENERAZIONE · **Proposta: farlo a 0 crediti** con
le carte di Desco in 3D (`carte.mjs`, `lib.js`). Se Sergio vuole la foto: Nano Banana Pro, 4:5 (2k), 1 immagine.

```
[STILE] Top-down still life on a wooden kitchen table after dinner: a small stack of plain playing cards held by a
rubber band, all cards face down with completely blank, plain cream backs (no pattern, no figures, no numbers), a
small sheet of paper with a few faint pencil scribbles that are not readable, a pencil, two empty glasses, a few
bread crumbs, a folded napkin. Warm overhead light, natural shadows. No people, no phones, no text, no numbers,
no logos.
```

Sulle carte si montano i PNG di Desco: il generatore non disegna mai le figure delle carte.

**H4 · Storia 1 del carosello, verticale** · DA APPROVARE: NESSUNA GENERAZIONE
Strumento consigliato: allargamento a 9:16 (reframe o outpaint di Higgsfield) dell'immagine scelta di H1, senza
rigenerare le persone. Istruzione: «Extend the room above and below: ceiling with a pendant lamp, floor with a rug.
Keep people, TV and phones unchanged.»

**H5 · Movimento per la storia 1 (facoltativo)** · DA APPROVARE: NESSUNA GENERAZIONE
Modello consigliato: Seedance 2.6, 5 s, 1080p, 9:16, partendo dall'immagine di H4. Camera ferma (serve per montare la
partita vera sulla TV verde).

```
Locked-off camera, no camera movement. The woman around 60 laughs softly and leans back; the man around 45 looks
from his phone to the TV and back; the others shift naturally. The TV screen stays perfectly uniform green for the
whole shot and nobody passes in front of it. Phone screens stay facing their owners. No new objects appear.
```

Ogni immagine e ogni clip passa il controllo del §10 di `direzione-creativa.md` (mani, telefoni, TV, sguardi, volti)
e le righe C, D ed E di `consegne/legale/controllo-materiali.md`. Sulle foto con persone generate: etichetta AI della
piattaforma e riga in didascalia.

### C.9 Bio e link nella bio

Cambiare la bio è un'azione sul profilo: la fa Sergio. Gli indirizzi brevi (`services/signal/src/worker.js`,
`INDIRIZZI_BREVI`: `/ig`, `/tt`, `/fb`, `/yt`, `/wa`) sono pubblicati e il 19/12 sera rispondono tutti con un
rimando al sito con i parametri giusti (provato con `curl`). Prima di cambiare la bio basta aprirne uno dal telefono.

**Instagram**

- Nome: «Desco · Il tuo tavolo da gioco» (30 caratteri; il limite del nome si controlla nell'app).
- Bio (126 caratteri su 150): «Carte e giochi da tavolo italiani, dal browser. La TV è il tavolo, il telefono è la tua
  mano. Prova subito contro il computer.»
- Link: `desco.games/ig`, con il titolo «Gioca dal browser».
- Categoria: «Videogioco» o «Sito web di giochi»; mai categorie del gioco a premi.

**TikTok**

- Nome: «Desco».
- Bio (78 caratteri su 80): «Carte e giochi italiani dal browser. La TV è il tavolo, il telefono è la mano.»
- Link: `desco.games/tt`. **Da controllare**: secondo guide di terzi (Buffer, Linktree, lette oggi) il campo del sito
  compare ai profili personali dopo 1.000 seguaci e ai profili aziendali subito, a volte con una prova di registrazione
  dell'impresa. La pagina di TikTok non l'ho letta. Se il campo non c'è, la bio diventa (73 caratteri): «Carte e giochi
  italiani sulla TV, le carte sul telefono. Apri desco.games».

**Facebook** (se Sergio apre la pagina)

- Che cosa serve: un profilo personale di Facebook da cui creare la **Pagina** (non un secondo profilo), la verifica in
  due passaggi con un'app di codici, e il collegamento della Pagina a Instagram @desco.games in Meta Business Suite, per
  vedere i numeri insieme. Il nome utente si prova come `descogames` (su Facebook il punto non distingue due nomi).
- Nome della pagina: «Desco». Categoria: «Videogioco» o «Sito web di giochi».
- Presentazione (92 caratteri): «Carte e giochi da tavolo italiani dal browser. La TV è il tavolo, il telefono è la tua
  mano.»
- Sito web: `desco.games/fb`. Se Facebook propone un pulsante con il link, si sceglie quello che apre il sito.
- Immagine del profilo e copertina: le prepara VIS (marchio sul verde, schermata vera della TV con il motto); le misure
  si controllano nell'app.
- Attenzione: Meta etichetta come «AI-generated Page» le pagine che pubblicano persone generate con l'AI (TechCrunch,
  2/12/2026). Sulla pagina Facebook conviene che la maggior parte dei post sia fatta di schermate vere.

### C.10 Risposte pronte ai primi commenti

Punti di partenza: chi risponde li adatta alla domanda, con le stesse parole. Aspettano LEG e Sergio.

| Domanda | Risposta |
|---|---|
| Serve un’app? | No. Apri desco.games dal browser, sul telefono e sulla TV o sul computer. Non installi niente. |
| Come si gioca con la TV? | Serve una TV con il browser oppure un computer collegato alla TV. Sulla TV apri desco.games e tocca «Usa questo schermo come TV»: compare un codice. Chi apre il tavolo lo scrive sul telefono in «Collega la TV». Poi gli altri inquadrano il QR e si siedono. [solo dopo la prova della TV] |
| E con il Chromecast? | Oggi il modo provato è una TV con il browser, o un computer collegato alla TV con il cavo. Con il Chromecast lo stiamo ancora provando. |
| Quanto costa? | «Oggi si gioca gratis.» [**solo con il sì di LEG e di Sergio**, al presente, senza aggiungere niente sul futuro]. Finché il sì non c'è: «Apri desco.games e provalo: contro il computer giochi subito, senza account.» |
| Quali giochi ci sono? | Oggi sono 28: Briscola, Scopa, Scopone, Tressette, Burraco, Scala 40, Ramino, Tombola, Cucù, Dama, Scacchi e altri. Se il tuo manca, dicci quale: ce lo segniamo. |
| Funziona su iPhone? | Desco si apre dal browser del telefono. Su iPhone lo stiamo ancora provando: se qualcosa non va, scrivici il modello e che cosa succede. |
| Serve registrarsi? | Per giocare no: contro il computer giochi subito, e per sederti al tavolo di un altro bastano un nome e un animale. Per aprire un tavolo con gli amici serve un account, e per crearlo devi avere almeno 14 anni. |
| È sicuro? | Al tavolo entra chi ha il codice o il link che mandi tu. Non c’è una chat libera: ci sono reazioni e frasi pronte. Le tue carte le vedi solo tu. |
| I miei dati? | Per giocare da ospite scegli un nome e un animale. Se crei un account ti chiediamo i dati del modulo: a che cosa servono lo trovi in «I tuoi dati in breve» e nell’informativa sul sito. Per domande scrivi a privacy@desco.games. |
| Si può giocare con chi è lontano? | Al tavolo tocchi «Invita» e «Manda il link»: chi lo riceve entra dal suo telefono. Per parlarvi serve una videochiamata a parte. Il gioco da case diverse lo stiamo ancora provando: se lo fate, diteci com’è andata. [LEG: risposta a una domanda, non promessa; prova C5 non fatta] |
| Si punta qualcosa? | No. Dove la tradizione vuole una posta si usano gettoni di gioco, che nascono e finiscono con la partita. |
| Il computer bara? / È truccato? | A partita finita, in «Controlla la partita», tutti vedono il mazzo sigillato e possono controllare che le carte non sono state cambiate. |
| Il video è fatto con l’AI? | Le scene con le persone sono create con l’AI. Quello che vedi sulla TV e sui telefoni è Desco vero, registrato mentre si gioca. |
| Possono giocare i bambini? | A Desco possono giocare tutti. Per creare un account servono almeno 14 anni. |
| Da noi si gioca diversamente. | Sono le regole della tradizione, e le varianti più diffuse si scelgono prima di cominciare. Come si gioca da voi? Se una variante manca ce la segniamo. |

**Regole di moderazione** (aggiornano `apertura-canali.md` §6)

1. Si risponde entro 24 ore, di giorno. La sera del 20/12 si guarda due ore dopo l'uscita, per i problemi del link. Il
   25/12 e il 1/1 solo le domande urgenti.
2. Si risponde a ogni domanda; a un complimento basta un segno di gradimento.
3. Voce di Desco: tu, frasi brevi, niente faccine al posto delle parole, niente formule da assistenza clienti.
4. Mai promettere ciò che non è provato o deciso: date, giochi nuovi, iPhone, Chromecast, gioco a distanza, prezzi
   futuri. Mai «gratis per sempre», «senza pubblicità», «niente acquisti».
5. Mai le parole del gioco a denaro, nemmeno per negarle: si risponde con i gettoni di gioco.
6. Un problema tecnico: si chiede telefono, browser e che cosa è successo, si ringrazia e si passa a PRD con una
   richiesta in bacheca, senza il nome di chi ha scritto. Le segnalazioni da iPhone valgono doppio: sono le prime prove
   su iPhone (L5), si passano a PRD con il modello.
7. Mai chiedere email, numeri o altri dati nei commenti. Chi scrive i suoi dati in un commento: si nasconde il commento
   e gli si risponde in pubblico di scrivere a privacy@desco.games se la domanda è sui dati.
8. Una critica riceve una risposta sola, educata e concreta, e non si toglie mai. Anche la critica all'account
   obbligatorio per aprire un tavolo: «Per giocare contro il computer e per sederti al tavolo di un altro l’account non
   serve. Per aprire un tavolo con gli amici sì: così il tavolo resta tuo anche se cambi telefono.» [LEG controlla
   la seconda frase]
9. Si nascondono solo insulti, offese, pubblicità di altri, link sospetti e dati personali di qualcuno.
10. Se si capisce che scrive un bambino: stessa gentilezza, nessuna domanda. Ogni dubbio su minori e dati va a LEG.
11. Non si scrive per primi a nessuno, non si commentano i profili di altri, non si parla dei concorrenti.
12. Le domande nuove si aggiungono a questa tabella con la risposta data.

### C.11 Controllo prima dell'uscita (con la lista di LEG)

Controllo fatto da SOC sui testi di questo pacchetto con `controllo-materiali.md` e la skill `brand-review`. L'esito
lo dà LEG.

| Riga | Esito di SOC | Che cosa resta a LEG o a Sergio |
|---|---|---|
| A1 parole del denaro | Nessuna | |
| A2, A3 prezzo | Nessun «gratis» nei post; solo nella risposta «Quanto costa?», marcata | Sì o no alla frase |
| A4 «apri il sito» | Sì, mai «scarica» | |
| A5 vero oggi | 28 giochi, «non installi niente», «non serve un account» solo per chi gioca da solo e chi si siede | Il percorso della TV con il codice va provato stasera |
| A6 TV | Solo TV con il browser o computer collegato; niente Chromecast, niente iPhone | |
| A7 sicurezza e dati | «Le tue carte le vedi solo tu»; «Al tavolo entra chi ha il codice o il link che mandi tu» | LEG controlla le due frasi |
| A8 confronti | Nessuno | |
| B2 Sette e mezzo, Mercante | Fuori da testi e schermate | Controllo del tunnel dei giochi nei video |
| C1 etichetta AI | Riga in didascalia ed etichetta della piattaforma nel film 1 | |
| C2 finte testimonianze | Il film 1 non le ha, per quanto se ne sa | SOC non ha visto il film |
| D3 bambini generati | Nel film 1 c'è un bambino generato (G25) | **Decide Sergio** per i post; un legale è consigliato (G25, `cosa-manca.md` 1.6) |
| E1, E5 musica e voce | Musica e voce del film 1 generate con Higgsfield | Registro di VIS e controllo di LEG |
| F1 vecchio indirizzo | Da controllare nel film e nelle storie | Coordinatore, fotogramma per fotogramma |
| F4 tracciamento | I parametri nel link non sono pixel né codici delle piattaforme | LEG conferma. «I tuoi dati in breve» ha le due frasi sui conteggi e su Web Analytics (pubblicate il 19/12 sera); la domanda sul consenso per Web Analytics è in `docs/legale/punti-per-il-legale.md`, punto A1 |

## D. Misure

### D.1 Principi

- Si contano solo **numeri complessivi**: niente cookie, niente codici delle persone, niente indirizzi IP (schema del
  coordinatore). I pannelli delle piattaforme sono dati delle piattaforme, con le loro regole.
- **I contatori di Desco** sono pubblicati dal 19/12 sera (commit `71eed74`) e provati su desco.games: una visita da
  un link con i parametri compare in `npm run statistiche` dopo circa un minuto. Codice: `services/api/src/statistiche.js`, `apps/public/presto.js`, `services/signal/src/worker.js`,
  `services/table/src/durable.js`; si leggono con `npm run statistiche` (`tools/statistiche/leggi.mjs`, ore in UTC).
  Contano sei eventi: **visita** (pagina aperta da un link o scrivendo l'indirizzo, non ricaricata, con fonte, mezzo,
  campagna ed etichetta del link, e se si arriva da un invito a un tavolo), **tavolo** (aperto, con la campagna della
  pagina e il modo), **partita** (cominciata), **fine** (partita finita), **registrazione**, **conferma**
  (dell'email). Restano 3 mesi su Cloudflare (Workers Analytics Engine). Schema e limiti:
  `docs/piattaforma/11-statistiche.md`. Due visite di prova del 19/12 hanno la campagna `prova-agente`: non contano.
- **Nessuna cifra di obiettivo oggi.** Non esiste un punto di partenza: le soglie si fissano alla lettura di lunedì
  28/12, con i numeri della prima settimana.
- I nomi dei campi dei pannelli qui sotto sono quelli che ricordo: si controllano nell'app la prima volta.

### D.2 Che cosa si legge, dove e quando

| Misura chiesta da Sergio | Che cosa si legge | Dove | Ogni quanto |
|---|---|---|---|
| Copertura | Account raggiunti (Instagram), spettatori del post (TikTok), copertura (Facebook) | Pannelli delle piattaforme | Per ogni post a 24 ore e a 7 giorni; il profilo ogni lunedì |
| Visualizzazioni | Visualizzazioni del post | Pannelli | Come sopra |
| Visualizzazioni e completamento dei video | TikTok: tempo medio e percentuale di chi guarda fino alla fine; Instagram: tempo medio di visualizzazione e grafico di permanenza; Facebook: tempo medio | Pannelli | A 24 ore e a 7 giorni. Su Instagram il completamento è una stima: tempo medio diviso la durata del video |
| Interazioni | Mi piace, commenti, condivisioni, salvataggi, risposte a quiz, sondaggi e domande. Tasso = interazioni diviso account raggiunti | Pannelli | A 24 ore e a 7 giorni |
| Clic verso il sito | Instagram: tocchi sul link del profilo e sull'adesivo del link; TikTok: tocchi sul link del profilo, se il pannello li dà; Facebook: clic sul link | Pannelli, confrontati con le aperture del sito per fonte (sotto) | Ogni giorno |
| Nuovi visitatori | **Non si contano**: senza un codice sul telefono non si distingue chi arriva la prima volta da chi torna. Al loro posto: le **visite** di Cloudflare Web Analytics (pagine viste arrivate da un altro sito o da un link diretto, senza cookie) e l'evento **visita** di Desco, diviso per arrivo (campagna, invito, diretto), fonte e mezzo | Web Analytics; `npm run statistiche`, tabella «Da dove arrivano le visite» | Ogni giorno |
| Provenienza e dispositivi | Siti di provenienza, paesi, tipo di dispositivo e browser | Web Analytics | Ogni lunedì |
| Tavoli aperti | Evento **tavolo**, con la campagna della pagina di chi lo apre e il modo («amici», «computer», «da-soli» per l'ospite senza account) | `npm run statistiche`, tabella «Campagne» | Ogni giorno |
| Persone arrivate con un invito | Visite con arrivo «invito»: chi ha aperto il link o il QR di un tavolo. Dice se la serata con gli altri succede davvero | `npm run statistiche`, «Da dove arrivano le visite» | Ogni giorno |
| Partite cominciate e finite | Per gioco e per modo, con la campagna del tavolo. **I modi contati sono tre**: «da-soli» (una persona sola, con il computer), «tv» (una TV collegata al tavolo quando la partita comincia), «telefoni» (più persone senza TV: insieme nella stessa stanza o a distanza, il contatore non li distingue) | `npm run statistiche`, «Giochi e modi» e «Campagne» | Ogni giorno |
| Registrazioni ed email confermate | Totali del giorno, **senza** la campagna | `npm run statistiche`, «Ogni giorno» | Ogni giorno |
| Il sito regge | Richieste ed errori del Worker | Pannello di Cloudflare (MKT, `lancio-e-misure.md` §3.2) | Ogni giorno, e la sera di ogni uscita |

Cloudflare Web Analytics risulta acceso sul dominio (`cosa-manca.md` 1.3). La CSP è in sola segnalazione e dal 19/12
sera ammette `static.cloudflareinsights.com`; Web Analytics è dichiarato nell'informativa e su Iubenda. Tenerlo o
spegnerlo lo decide Sergio dopo il punto A1 di `docs/legale/punti-per-il-legale.md`. **Che conti davvero si guarda nel
pannello la mattina del 20/12.**

### D.3 Il percorso, fonte per fonte

Per ogni fonte (Instagram, TikTok, Facebook, WhatsApp) e per la bio separata dai post:

| Passo | Numero | Da dove |
|---|---|---|
| 1. Vede | Visualizzazioni, account raggiunti | Pannello |
| 2. Tocca il link | Tocchi sul link | Pannello |
| 3. Arriva sul sito | Visite con quella fonte | Contatori di Desco |
| 4. Apre un tavolo | Tavoli con quella fonte | Contatori di Desco |
| 5. Comincia una partita | Partite cominciate con quella campagna e fonte | Contatori di Desco |
| 6. Finisce la partita | Partite finite | Contatori di Desco |

Rapporti che si guardano:

- **Tocchi sul link ÷ account raggiunti**: il post fa venire voglia di provare?
- **Visite ÷ tocchi sul link**: se è molto sotto 1, il link o il browser interno di Instagram e TikTok perdono gente
  (da provare stasera, §E punto 2). Non torna mai preciso: i due numeri li contano sistemi diversi.
- **Conversione da visita a prima partita** (sotto).
- **Partite finite ÷ partite cominciate**, per gioco e per modo: chi comincia arriva in fondo?

### D.4 La conversione da visita a prima partita, con i numeri complessivi

Per ogni giorno e per ogni fonte F:

> conversione(F) = partite cominciate con `utm_campaign=lancio` e fonte F ÷ visite con `utm_campaign=lancio` e fonte F

Il numeratore giusto è la colonna «prime» (sotto), e il rapporto è già la colonna «visita→prima partita» di
`npm run statistiche`. La stessa formula con `utm_campaign=profilo` dà la
conversione di chi arriva dalla bio. Il totale della campagna è la somma dei numeratori diviso la somma dei
denominatori, non la media dei rapporti. Accanto si guarda **tavoli ÷ visite**, che risente meno delle partite giocate una dopo l'altra allo stesso tavolo.

Che cosa non dice, e va scritto accanto a ogni numero:

- Conta **partite, non persone**. La campagna resta nella memoria della pagina finché non si chiude: tutti i tavoli
  aperti da quella pagina la portano, e ogni partita di quei tavoli conta, anche la seconda e la terza allo stesso tavolo. Chi gioca tre partite
  di fila contro il computer pesa tre volte. Per questo dal 19/12 sera si conta a parte la **prima** partita di ogni
  pagina (colonna «prime»: la prima partita del primo tavolo aperto da quella pagina), e «visita→prima partita» dice
  quante visite arrivano almeno a una partita.
- Chi si siede con il QR o con il link dell'invito arriva come «invito» e gioca al tavolo di chi l'ha aperto: la
  partita conta una volta, con la campagna di chi ha aperto il tavolo. Gli ospiti si vedono solo nelle visite con
  arrivo «invito».
- Chi vede il post, salva e la sera scrive desco.games a mano arriva come «diretto», senza fonte: le visite dirette nei
  giorni delle uscite danno solo un'idea di quanti sono.
- Un link con i parametri inoltrato su WhatsApp porta con sé la fonte di partenza (il contatore toglie i parametri
  dalla barra dopo averli letti, ma chi copia il link dal post li copia tutti).
- Le registrazioni non portano la campagna: quante registrazioni vengono da un post non si sa.

**Che cosa fa già il contatore del coordinatore** (letto nel codice non pubblicato, da far vedere a LEG con il resto):

1. Legge i parametri una volta e li toglie dalla barra; un ricaricamento o il tasto «indietro» non contano come visita.
2. Non legge i codici che le piattaforme aggiungono ai link (per esempio `fbclid`): restano nella barra ma non entrano
   nelle statistiche, e il registro del Worker oscura i valori della parte «?…» degli indirizzi (`wrangler.jsonc`,
   `redact_query_string`).
3. Conta a parte le partite con una TV collegata (modo «tv»): dice se la promessa dei due schermi si usa.
4. Accetta solo fonti e mezzi di un elenco chiuso (`instagram`, `tiktok`, `facebook`, `youtube`, `whatsapp`…; `bio`,
   `post`, `storia`, `video`, `reel`, `messaggio`…) e campagna ed etichetta di al massimo 24 caratteri fra lettere
   minuscole, cifre, `-` e `_`: i link del §A.7 rispettano queste regole.

**Che cosa resta da chiedere**: la campagna anche sulle registrazioni, se LEG è d'accordo (oggi no: si contano solo i
totali). La prima partita contata a parte e `desco.games/wa` ci sono dal 19/12 sera.

### D.5 Come si legge e che cosa fa cambiare piano

- **Ogni mattina alle 10** (dal 21/12 al 3/1, tranne il 25/12 e il 1/1): una riga nel foglio di MKT con i numeri del
  giorno prima per fonte e i numeri a 24 ore dell'ultimo post. Senza giudizi.
- **Lunedì 28/12 e lunedì 4/1**: lettura con MKT nel formato settimanale di `performance-report` (i tre numeri
  principali, che cosa ha funzionato, che cosa va guardato, le priorità della settimana). Il 28/12 si fissano le
  soglie e si decide se riparlare di inserzioni (oggi nessuna).

| Se succede | Allora |
|---|---|
| Tante visualizzazioni e pochi tocchi sul link | Si cambiano l'apertura del video e l'invito (SOC, VIS) |
| Tanti tocchi e poche aperture del sito | Il link o il browser interno non funzionano: si avvisa subito PRD |
| Tante aperture e poche partite | La pagina d'inizio dal telefono non porta a giocare (PRD) |
| Tanti tavoli con gli amici e poche TV collegate | Il codice della TV non si capisce: si anticipa «Si comincia così» |
| Molti commenti contro l'account per aprire un tavolo | Si risponde con la regola 8 e si passa il conto a Sergio, che decide |
| Errori del sito in crescita | Si fermano le uscite finché PRD non dice che regge |

## E. Che cosa deve approvare o fare Sergio, in ordine

1. **Stasera, prova su desco.games con gli account accesi** (15 minuti): dal telefono registrati e apri un tavolo
   «Con gli amici»; sulla TV con il browser apri desco.games, tocca «Usa questo schermo come TV» e scrivi il codice in
   «Collega la TV»; con un secondo telefono inquadra il QR ed entra da ospite; gioca una mano. Poi, da ospite, una
   partita contro il computer. Se la TV non si collega, domani non escono la storia 6 e il primo commento con i passi.
2. **Dentro Instagram e TikTok**: tocca il link della bio dal telefono e gioca una mano contro il computer nel browser
   interno dell'app. Non l'ha mai provato nessuno.
3. **Film 1 domani: sì o no.** Esce solo con l'etichetta AI di Instagram, TikTok e Facebook accesa e la riga in
   didascalia. Contiene un bambino generato: per i post decidi tu (LEG D3); un legale è consigliato (G25). Se no, piano
   B: l'annuncio «mazzo» rifatto con desco.games (guardalo stasera).
4. **Testi**: didascalie, primo commento, storie, bio e messaggio WhatsApp, dopo la lettura di LEG stasera.
5. **Prezzo**: sì o no a «Oggi si gioca gratis.», solo nelle risposte ai commenti.
6. **Bio e link**: li cambi tu, dopo che `desco.games/ig` e `/tt` rispondono. Su TikTok guarda se c'è il campo del
   sito.
7. **Facebook**: apri la pagina o no (che cosa serve in §C.9).
8. **Pubblicazione**: la fai tu, alle 18:30, con l'etichetta AI accesa e il primo commento fissato.
9. **WhatsApp**: se mandare il messaggio e a chi.
10. **Il resto del calendario** (dal 21/12 al 2/1) e il giudizio sui video che aspettano: annunci «mazzo» e
    «natale-tombola», «Le tue carte».
11. **Crediti** per le foto del carosello di martedì (H1, H2, H4; facoltativi H3 e H5), con la stima del coordinatore.
    Se no, il carosello esce nella versione grafica a 0 crediti.

## F. Che cosa non è verificato

- **Il percorso con gli account accesi su dispositivi veri**: registrazione con Turnstile ed email di conferma, apertura
  del tavolo con l'account, abbinamento della TV con il codice, ospite che entra con il QR. Provato solo nel browser
  di prova (`hub-account-vero.mjs`).
- Desco dentro il browser interno di Instagram e di TikTok.
- Il film 1: SOC non l'ha visto (il file è fuori dal repository). Non so che cosa dice la voce, se la chiusura scrive
  desco.games e se ci sono scritte.
- Il ricevitore Chromecast: nel diario fino al passo 131 non risulta pubblicato. Non si promette.
- iPhone, TV diverse da quella di Sergio, reti diverse (C5).
- Se Cloudflare Web Analytics conta davvero (§D.2). I contatori di Desco e gli indirizzi brevi sono pubblicati e
  provati su desco.games il 19/12 sera (visita, link brevi); tavolo, partita, fine e registrazione sono provati solo
  nelle prove automatiche.
- Il campo del sito nella bio di TikTok per un profilo nuovo; le fasce sicure delle storie; il testo dell'adesivo del
  link; i tre post fissati; i post di foto su TikTok; i nomi dei campi dei pannelli; le soglie di seguaci per vedere età
  e orari: tutto ricordato a memoria o letto su guide di terzi, da controllare nell'app.
- Le età del pubblico per canale: nessuna fonte letta.
- Quanto regge il piano gratuito di Neon con molte registrazioni la stessa sera (passo 131: il database si ferma dopo
  5 minuti senza domande; il primo che arriva aspetta circa 1 secondo).
- Leghe tra amici con gli account accesi: non ricontrollate (non sono in questo pacchetto).

## Fonti web (lette il 19/12/2026)

- DataReportal, «Digital 2027: Italy», 4/11/2026: https://datareportal.com/reports/digital-2027-italy ; «Digital 2026:
  Italy», 5/11/2025: https://datareportal.com/reports/digital-2026-italy
- Sky TG24, «Diminuisce l’uso dei social network in Italia: crolla X, tiene TikTok», 1/12/2025 (dati Audicom-Audiweb):
  https://tg24.sky.it/tecnologia/2025/12/01/uso-social-network-italia
- Sprout Social, «Best times to post on social media in 2026», 31/03/2026:
  https://sproutsocial.com/insights/best-times-to-post-on-social-media/
- Cloudflare, Web Analytics, metriche principali e pagina «About» (visite, pagine viste, niente cookie):
  https://developers.cloudflare.com/web-analytics/data-metrics/high-level-metrics/ e
  https://developers.cloudflare.com/web-analytics/about/
- TikTok, «About AI-generated content»: https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content
- TechCrunch, «Instagram cracks down on undisclosed realistic AI-generated content», 2/12/2026:
  https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/
- Meta, «AI content identification and labeling» (etichetta «AI info»):
  https://www.meta.com/help/artificial-intelligence/1783222608822690/
- Link nella bio di TikTok, guide di terzi (non TikTok): Buffer, https://buffer.com/resources/how-to-put-a-link-in-tiktok-bio ;
  Linktree, https://linktr.ee/blog/how-to-add-a-linktree-to-your-tiktok-bio
- Limite di 5 hashtag su Instagram: Metricool, 21/01/2026, https://metricool.com/instagram-limits/ (letta da SOC
  stamattina, `strategia-instagram.md` §17)
