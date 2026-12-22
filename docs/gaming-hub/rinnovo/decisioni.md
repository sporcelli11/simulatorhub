# Decisioni del responsabile di prodotto · rinnovo dei giochi di Natale (22/12/2026)

Le proposte vengono dai rapporti degli specialisti (`giochi/*.md`, `ux-ui.md`); ogni specialista ha lavorato da solo.
Qui c'è la decisione su ognuna, con il motivo. Lo stato di realizzazione sta in `piano.md`, le prove in `qa.md`.

**Priorità**: P0 indispensabile · P1 alto impatto · P2 importante, non urgente · P3 più avanti.
**Esiti**: APPROVED · APPROVED WITH CHANGES · DEFERRED (rimandata) · REJECTED (scartata).
**Voti** (da 1 a 5, 5 è sempre il meglio, anche per i rischi), nell'ordine del brief: 1 regole originali · 2 valore per chi
gioca · 3 divertimento · 4 si capisce · 5 esperienza d'uso · 6 fattibilità · 7 semplicità di sviluppo · 8 prestazioni ·
9 equilibrio · 10 poche regressioni. I voti aiutano a confrontare, non decidono da soli: una perdita di privacy passa sempre.

## Regole che valgono per tutte
1. Le regole di base di oggi restano quelle predefinite. Una variante o una regola nostra è un'**opzione spenta**, con
   scritto nel testo da dove viene. Fanno eccezione gli errori (Trentuno a mazzo finito, riga pronta della Tombola).
2. Una regola tradizionale con la fonte non riletta sulla pagina **non entra nel motore**: da questa sessione Wikipedia e
   pagat non si aprono (rete dell'ambiente). Per il Cucù e il Trentuno valgono i testi già riletti nel repository e la
   pagina del Trentuno letta oggi.
3. Un'animazione usa solo dati che la TV ha già il diritto di mostrare. Mai una faccia triste che svela un asso.
4. Ciò che è automatico va da sé (Sergio, 20/12), con il tempo tenuto dal tavolo e non da un telefono.
5. Chi interviene sul risultato (il mazziere arbitro) lo fa solo con una mossa prevista dalle regole, che resta scritta.


## Cucù / Il Morto

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| CUC-1 | Tavolo sempre rotondo, mazzo davanti al mazziere | P0 | APPROVED | 5 5 5 5 5 4 5 4 5 5 | Richiesta esplicita di Sergio. Il mazzo davanti al mazziere dice chi è senza parole e lascia libero il centro. |
| CUC-2 | Scoperta con il fiato sospeso («chi rischia» al centro) | P0 | APPROVED WITH CHANGES | 5 5 5 4 4 4 4 4 5 4 | Succede a ogni mano per tutti. Modifica: tetto di 5 secondi, un tocco non serve; con meno movimento è subito. |
| CUC-3 | Tre regolamenti: Di casa, Il Morto, Classico | P0 | APPROVED WITH CHANGES | 5 4 5 4 5 4 4 5 5 4 | Le varianti non vanno mescolate. Modifica: «Di casa» resta identico alle regole di oggi, così nessuno trova cambiato il suo gioco; il meccanismo (`rules.regolamenti`) è comune e serve anche ad altri giochi. |
| CUC-4a | Chi rientra riceveva anche la carta ceduta dal vivo: perdita di privacy | P0 | APPROVED | 5 5 5 5 5 5 5 5 5 5 | È un difetto: una carta che non è mai stata sua arrivava nei suoi dati. |
| CUC-4b | «Mi ha parlato!»: accusa sulla TV, decide il mazziere | P0 | APPROVED WITH CHANGES | 5 5 5 4 4 4 3 4 4 3 | È la Situazione 2. Decide il mazziere di turno, come nella tradizione, e il capotavola solo se il mazziere è un computer o non risponde. Una accusa per morto a mano. Ogni rientro resta scritto con chi ha deciso. Scartata la parte «ogni reazione vale come risposta»: punirebbe chi usa le reazioni senza saperlo. |
| CUC-5 | Il mazziere bussa e si sbircia tenendo premuto | P1 | DEFERRED | 5 3 4 2 3 4 4 4 4 3 | Aggiunge un gesto e un'attesa a ogni mano. Da provare prima con persone vere. |
| CUC-6 | Lo scambio con il suo teatro (chiede, passa, cucù, cavallo, taglio) | P1 | APPROVED | 5 5 5 3 5 4 4 4 5 5 | Le carte che viaggiano e le pedine che reagiscono sono la richiesta C del brief. Dipende solo dalla mossa pubblica, mai dal valore. |
| CUC-7 | Pari finale: «Tutti in gioco!» oppure «Vince il mazziere» | P1 | APPROVED WITH CHANGES | 5 5 5 4 5 4 4 4 4 3 | È la Situazione 1. «Rientrano tutti con una vita» è la regola con più fonti e vale nel «Morto», una volta sola per partita (limite nostro). Il recupero di un solo eliminato non risulta in nessuna fonte: scartato. |
| CUC-8 | Il pronostico dei fantasmi | P1 | APPROVED | 3 4 4 4 5 4 4 4 5 5 | Chi esce per primo in 10 guarda 15 mani su 23. Alzata da P2 a P1: è la sola cosa che dà da fare a chi è fuori in ogni regolamento, senza toccare la partita. |
| CUC-9 | Il Mamone dichiarato o nascosto, come a Bari | P2 | DEFERRED | 4 3 4 3 3 4 3 4 3 3 | Una fonte sola, che da questa sessione non si può rileggere. Il testo dell'opzione dice già che cosa fa Desco. |
| CUC-10 | Il duello degli ultimi due | P2 | APPROVED WITH CHANGES | 5 4 4 4 4 4 4 5 5 5 | Solo grafica. Ridotta: le due pedine crescono e il resto si abbassa di luce, senza un secondo tavolo. |

## Tombola

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| TOM-A | «Ti serve il 37»: l'attesa si vede | P0 | APPROVED WITH CHANGES | 5 5 5 5 5 5 5 5 5 5 | Più di un'estrazione su quattro diventa un momento. Modifica: sul telefono di ognuno; sulla TV solo le pedine di chi è a un numero dal premio, senza numero e senza frase (Sergio aveva tolto la frase il 19/12). |
| TOM-B | La voce dice la figura («Novanta: la paura!»), colonna ferma | P0 | APPROVED | 5 5 5 5 5 5 4 5 5 5 | Tradizione viva: a Napoli il numero si chiama con la figura. |
| TOM-B2 | Prima la figura, poi il numero | P1 | APPROVED | 5 4 5 4 4 5 4 5 5 5 | Opzione spenta: fa indovinare la stanza. |
| TOM-C | Scene per i numeri famosi | P1 | APPROVED WITH CHANGES | 5 5 5 4 4 4 3 4 5 5 | Dodici scene disegnate da noi. Una alla volta, mai sopra il numero. |
| TOM-D | I fagioli con il dito e il grido «Ambo!» | P1 | APPROVED | 5 4 5 5 5 4 4 4 5 5 | Il gesto vero del gioco. Il tavolo sa comunque chi ha vinto: gridare non è obbligatorio. |
| TOM-E1 | La riga già pronta prende il premio quando entra in palio | P0 | APPROVED WITH CHANGES | 4 5 5 5 5 4 5 3 4 3 | Lettura della regola: entra come correzione e si dichiara nelle regole del gioco. |
| TOM-E2 | La decina | P1 | DEFERRED | 5 3 4 3 4 4 3 4 4 3 | La fonte va riletta prima di scrivere il motore, e da qui non si apre. |
| TOM-F1 | «Il mio numero» | P1 | APPROVED | 3 4 5 4 5 5 4 4 5 5 | Un momento per tutti, senza effetto sui premi. |
| TOM-F2 | Tre tavoli: Napoli, Sicilia, Casa nostra | P2 | DEFERRED | 4 3 4 3 4 3 3 4 5 5 | Prima si vede se le scene dei numeri piacciono. |
| TOM-G | Il cartellone che gioca, premi e poteri inventati | P3 | REJECTED | 2 2 3 2 2 3 3 3 1 3 | Il banco vincerebbe metà delle partite in quattro; i poteri cambiano le regole. |

## Sette e mezzo

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| SEM-1 | La carta si sfila | P0 | APPROVED | 5 5 5 4 4 4 4 4 5 5 | È il gesto che fa tacere la tavola. La durata dipende solo dai punti già scoperti, così non svela niente. |
| SEM-2 | La resa dei conti, prima il banco e poi uno alla volta | P0 | APPROVED | 5 5 5 4 5 4 4 4 5 4 | Oggi i risultati compaiono tutti insieme. |
| SEM-3 | Il banco gira | P0 | APPROVED WITH CHANGES | 5 4 5 4 4 4 4 4 3 3 | Regola documentata. Modifica: opzione, il predefinito resta quello di oggi. |
| SEM-4 | Chi aspetta è dentro la mano («Il banco ha 5, tu 6 e mezzo») | P1 | APPROVED | 5 4 5 5 4 5 4 4 5 5 | Solo dati già pubblici o propri. |
| SEM-5 | Momenti diversi per sballo, reale e matta | P1 | APPROVED | 5 5 5 4 5 5 4 4 5 5 | Oggi si somigliano tutti. |

## Trentuno

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| TRE-1a | L'ultimo giro si gioca intero anche a mazzo finito | P0 | APPROVED | 5 5 4 5 5 4 5 4 4 5 | È un errore nelle regole: chi veniva dopo perdeva il turno. |
| TRE-1b | Si bussa con due colpi e la stanza si ferma, candele accese | P0 | APPROVED | 5 5 5 4 5 4 4 4 5 5 | Il gesto vero del gioco; toglie i tocchi per sbaglio. |
| TRE-2 | La scoperta con il cuore che salta | P0 | APPROVED WITH CHANGES | 5 5 5 4 5 4 4 4 5 4 | Modifica: 4 secondi al massimo, poi la mano nuova parte da sola dopo 7. |
| TRE-3 | Mazzo e pozzo grandi sul panno del telefono | P0 | APPROVED | 5 5 4 5 5 4 4 4 5 4 | Oggi c'è un vuoto dove si dovrebbe giocare. |
| TRE-4 | Chi è fuori torna in vita se indovina il punteggio più basso | P1 | APPROVED | 4 4 5 4 4 4 3 4 3 3 | Variante descritta da Wikipedia, letta oggi sulla pagina. Opzione spenta. |
| TRE-5 | A zero vite si gioca ancora | P2 | DEFERRED | 4 3 4 3 4 4 3 4 3 3 | Allunga la partita di un terzo. |
| TRE-6 | Tris a 30 o 30 e mezzo | P3 | REJECTED | 4 2 1 2 3 2 4 4 4 4 | Tre volte su diecimila mani: una riga in più da spiegare per niente. |

## Asino

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| ASI-1 | Il dito sulla carta: la pesca in due tempi | P0 | APPROVED | 5 5 5 4 5 4 3 3 4 4 | Uno sceglie, l'altro sa, tutti guardano. Fa partecipare chi dà la carta. |
| ASI-2 | Il finale a due e la fine con il fiato sospeso | P0 | APPROVED | 5 5 5 4 5 4 4 4 5 4 | L'asino si scopriva nello stesso istante dell'ultima pesca. |
| ASI-3 | Spingi una carta | P1 | DEFERRED | 3 4 4 3 4 4 3 3 4 3 | Una fonte sola, da rileggere. |
| ASI-4 | La penitenza la scelgono i salvi | P1 | APPROVED | 4 4 5 4 5 4 4 4 5 5 | Dà un ruolo a chi è salvo. Opzione, penitenze scritte da noi e innocue. |
| ASI-5 | Partita lunga A-S-I-N-O | P2 | DEFERRED | 3 3 3 3 4 4 3 4 3 4 | In otto dura diciannove mani. |
| ASI-6 | L'asino veloce | P3 | REJECTED | 3 3 3 2 3 1 3 3 2 3 | Conta la velocità della rete, non quella delle mani. |

## Gioco dell'oca

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| OCA-1 | Il tabellone diventa una strada a spirale | P0 | APPROVED | 5 5 4 5 5 4 2 3 4 4 | È quello che tutti guardano per tutta la partita e oggi sembra un foglio di calcolo. |
| OCA-2 | Il tiro in tre tempi: dadi, passi, casella | P0 | APPROVED | 5 5 5 5 5 4 4 4 5 4 | Oggi i dadi e la pedina partono insieme e le tappe non si vedono. |
| OCA-3 | La strada davanti a te, sul telefono | P0 | APPROVED | 5 5 4 5 5 5 4 4 5 5 | Il telefono con la TV è quasi vuoto. |
| OCA-4 | I dadi si lanciano con il dito | P1 | APPROVED | 5 4 5 4 5 4 4 4 5 5 | Il numero lo decide sempre il server. |
| OCA-5 | Pozzo e prigione al più due giri; un dado solo dalla 53 | P1 | APPROVED WITH CHANGES | 4 5 4 4 5 4 4 4 4 3 | Due opzioni separate e spente, con l'etichetta «regola nostra» dove la fonte è parziale. |
| OCA-6 | Oca con le prove | P2 | DEFERRED | 2 3 4 3 3 3 3 4 3 3 | È un altro gioco: si decide dopo aver visto la strada. |

## Quiz delle feste

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| QUI-1 | Il tavolo tiene il tempo e il quiz va avanti da sé | P0 | APPROVED | 5 5 5 5 5 5 4 4 4 5 | Oggi il tempo lo tiene il telefono di una persona sola e quella può tagliare fuori gli altri. |
| QUI-2 | Ordine dei computer a caso e risposte in tempo | P0 | APPROVED | 5 5 4 5 5 5 5 4 5 5 | Rispondeva sempre per primo il posto più basso. |
| QUI-2b | Punti 3 al primo e 2 agli altri | P1 | DEFERRED | 3 4 4 3 5 4 4 4 4 3 | Cambia una scelta di Sergio di due giorni fa: la decide lui. |
| QUI-3 | La scoperta in tre colpi | P1 | APPROVED | 5 5 5 5 5 4 4 4 5 5 | Prima chi ha scelto che cosa, poi la risposta, poi i punti. |
| QUI-4 | L'argomento lo sceglie chi è ultimo | P1 | DEFERRED | 3 4 4 3 4 4 3 4 4 4 | Buona idea, ma ferma il ritmo appena reso automatico. |
| QUI-5 | Il jolly | P2 | DEFERRED | 3 3 3 2 3 3 4 4 3 4 | Una cosa in più da spiegare. |
| QUI-6 | A squadre | P2 | DEFERRED | 4 4 4 3 3 2 2 3 4 3 | Va fatta per tutti i giochi di gruppo insieme. |
| QUI-7 | Sei domande sbagliate, ambigue o che si rispondono da sole | P0 | APPROVED | 5 5 5 5 5 5 5 5 5 5 | Sono errori di contenuto controllati uno per uno. |

## Mimi

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| MIM-0 | Il turno non finisce mai a 0:00 | P0 | APPROVED | 5 5 5 5 5 5 5 5 5 5 | Bloccante: il gioco si ferma al primo turno. |
| MIM-1 | Il tempo lo tiene il tavolo | P0 | APPROVED | 5 5 4 5 5 5 4 4 4 5 | Uguale per tutti i telefoni e per la TV, anche per chi si collega dopo. |
| MIM-2 | Che cos'era? e l'ultima parola agli avversari | P0 | APPROVED WITH CHANGES | 4 5 5 4 5 4 4 4 4 4 | «Che cos'era?» sempre; la parola rubata è un'opzione spenta. |
| MIM-3 | La TV è il palcoscenico | P1 | APPROVED | 5 4 5 5 5 5 4 4 5 5 | Durante il mimo la TV mostra solo tempo, squadra e punti. |
| MIM-4 | Più parole e il mazzo di Natale | P1 | APPROVED | 5 5 5 5 5 5 5 5 5 5 | Alla terza partita le parole si ripetono. |
| MIM-5 | Ognuno per sé, da 3 a 8 | P1 | APPROVED | 4 4 5 4 4 4 4 3 4 4 | Oggi in tre non si può giocare. |
| MIM-6 | Squadre scelte e sfida finale | P2 | DEFERRED | 4 4 4 3 3 2 3 3 4 3 | La scelta delle squadre riguarda il salotto di tutti i giochi. |

## Nomi, cose, città

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| NOM-1 | Il conto finale di 20 secondi; una lettera sola non vale | P0 | APPROVED | 5 5 5 5 5 5 4 4 4 5 | Chi scriveva perdeva la parola a metà. |
| NOM-2 | La lettura in scena, una parola enorme alla volta | P0 | APPROVED | 5 5 5 5 5 4 4 4 4 4 | È il momento in cui si ride, e oggi è una tabella. |
| NOM-3 | Contestata! | P1 | APPROVED WITH CHANGES | 4 4 5 4 4 4 4 3 4 3 | Modifica: vota chi è collegato e non ha scritto quella parola; in due serve l'accordo. |
| NOM-4 | L'alfabeto che corre, «Non so altro», «Frutta e verdura» | P1 | APPROVED | 5 4 5 5 5 5 4 4 5 5 | Suspense all'inizio e nessuna manche bloccata. |
| NOM-5 | Le categorie di Natale | P1 | APPROVED | 4 4 5 5 5 5 4 5 5 5 | Opzione spenta. |
| NOM-6 | La parola della manche | P2 | DEFERRED | 3 4 4 3 4 4 3 4 4 4 | Un secondo punteggio accanto al primo. |

## Cavadduzzu

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| CAV-1 | Il fotofinish | P0 | APPROVED | 5 5 5 5 5 5 5 4 5 5 | L'arrivo non si vedeva mai: il foglio della fine lo copriva. |
| CAV-2 | L'ippodromo che si legge dal divano | P0 | APPROVED | 5 4 5 5 5 4 4 4 5 4 | Due cavalli su quattro correvano all'indietro. |
| CAV-3 | Il palio di 3 corse con la classifica | P1 | APPROVED WITH CHANGES | 4 4 5 4 5 4 4 4 4 4 | Opzione spenta. I punti 3, 2, 1 e 0 sono nostri e si dice. |
| CAV-4 | Le stazioni che si girano | P1 | APPROVED | 4 4 4 4 4 4 4 4 4 4 | Opzione spenta, mai presentata come siciliana. |
| CAV-5 | «Curri!»: il tifo dal telefono | P1 | APPROVED | 4 4 5 4 5 4 4 4 5 5 | Si vede sulla TV e non cambia la corsa. |
| CAV-6 | Il cambio di cavallo | P3 | REJECTED | 1 2 3 2 3 3 3 3 2 3 | Chi cambia al momento giusto vince sempre: toglie il senso della scelta. |

## Mercante in fiera

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| MER-1 | L'asta la batte il tavolo: «E uno… e due… e tre!» | P0 | APPROVED | 5 5 5 5 5 5 4 4 5 4 | Oggi il mercante può offrire 1 e chiudere subito. Il conto riparte a ogni rilancio e lo tiene il tavolo. |
| MER-2 | La fiera sulla TV: le figure ancora in gioco con la pedina del padrone | P0 | APPROVED WITH CHANGES | 4 5 4 4 4 4 4 3 5 5 | Sergio il 10/12 fece togliere le figure perché erano troppe. Modifica: durante l'asta e l'inizio la TV resta come oggi; le figure tornano solo nel finale, quando ne restano al massimo dodici, enormi. |
| MER-3 | Poche carte in mano e più carte all'asta; estrazione a ritmo variabile | P0 | APPROVED WITH CHANGES | 3 4 4 4 5 4 4 4 3 3 | Il ritmo variabile subito. La distribuzione ha una fonte sola: entra come opzione spenta e la decide Sergio. |
| MER-4 | «Me la vendi?»: si fa un'offerta sulla figura di un altro | P1 | APPROVED | 5 4 5 4 4 4 4 4 4 4 | È la trattativa vera della fiera, e «Compra» oggi sta sotto tutte le proprie carte. |
| MER-5 | Il gran finale: i premi si scoprono uno alla volta | P1 | APPROVED WITH CHANGES | 5 5 5 4 5 4 4 4 5 5 | Il primo premio non si vedeva mai. Rimandato il tifo di chi è senza carte: prima si guarda se il finale basta. |
| MER-6 | Scatola chiusa | P2 | DEFERRED | 4 4 4 3 3 4 3 3 4 3 | Bella, ma è una seconda asta da spiegare. |
| MER-7 | Il prezzo può cambiare mentre si compra; un'asta ferma blocca tutti | P0 | APPROVED | 5 5 5 5 5 5 5 4 5 5 | Difetti riprodotti sul motore. |

## Esperienza comune (telefono e TV)

| Cod. | Proposta | Pr. | Esito | Voti 1-10 | Perché |
|---|---|---|---|---|---|
| UX-1 | La scena lascia sempre il posto | P0 | APPROVED | 5 5 4 5 5 5 4 4 5 5 | Etichette sopra le carte e sopra la fine in cinque giochi. |
| UX-2 | Il foglio della fine entra sempre nella TV | P0 | APPROVED | 5 5 4 5 5 4 4 3 4 4 | «Ancora? Decide Anna» era tagliato. |
| UX-3 | Il tavolo non salta | P0 | APPROVED | 5 5 4 5 5 5 5 4 5 5 | Domande e carte che si spostano mentre si leggono. |
| UX-4 | TV pulita in partita (impronta e codice) | P1 | DEFERRED | 5 4 4 4 5 5 5 4 5 5 | L'impronta è una garanzia voluta da Sergio (G13): sceglie lui, con le schermate. |
| UX-5 | Intro di partita | P1 | APPROVED WITH CHANGES | 5 4 5 4 5 4 4 4 5 4 | 2,5 secondi solo alla prima partita del gioco, e non ferma mai una mossa. |
| UX-6 | Podio e festa finale | P1 | APPROVED | 5 5 5 4 5 4 4 4 4 4 | Ogni partita finiva con una tabella. |
| UX-7 | Vita persa, fuori, rientro: un modo solo | P1 | APPROVED | 5 5 4 5 5 4 4 4 5 4 | Cucù e Trentuno dicono la stessa cosa in due modi. |
| UX-8 | Telefono con la TV: niente panno vuoto | P1 | APPROVED | 5 5 4 5 5 5 4 4 4 4 | Si fa dentro Oca e Trentuno. |
| UX-9 | Vibrazione che rispetta «Silenzioso», suono della carta | P1 | APPROVED WITH CHANGES | 5 4 5 5 5 5 5 4 5 5 | Le correzioni subito; i suoni sulla TV li decide Sergio. |
| UX-10 | Tavolo intorno per tutti sulla TV | P2 | DEFERRED | 5 4 4 4 4 2 2 3 3 3 | Prima si guarda come va nel Cucù. |