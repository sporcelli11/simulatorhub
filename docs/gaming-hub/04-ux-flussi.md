# Tavolata · esperienza d'uso e percorsi

Stato dei percorsi: **F** = fatto e provato nel browser (L1, `npm run e2e:hub`), **P** = progettato, non costruito.
Nulla è stato ancora provato su telefoni e TV veri (L2).

## 1. Principio dei due schermi

| | TV (tavolo comune) | Telefono (area personale) |
|---|---|---|
| Mostra | ciò che al tavolo vedrebbero tutti: carte giocate, mazzo, tabellone, punti, di chi è il turno | ciò che terresti in mano: carte, cartelle, puntate, le tue mosse possibili |
| Non mostra mai | carte in mano, cartelle, informazioni di un solo giocatore | le carte degli altri |
| Si legge da | 3 metri: caratteri grandi, poche cose | 30 centimetri: una mano, il pollice |
| Si comanda | no: è passiva (un telecomando non serve) | sì: tutte le mosse |

Il telefono mostra sempre anche un **tavolo in piccolo**: così si gioca anche senza TV e a distanza.

## 2. Percorsi

0. **Menu (F, 04/12)**. «Inizia a giocare» → due mondi: **Giochi di Natale** (tutti i giochi delle feste insieme) e
   **Classici** → scheda del gioco → «Come giocate?»: *Con la TV*, *Solo telefoni*, *Contro il computer*. Dal menu
   anche «Entra con un codice», «Il tuo mazzo», «Come funziona». Si naviga anche con le frecce (telecomando).
1. **Stessa stanza, con la TV (F; decisione G6)**. Un telefono apre il tavolo («Con la TV») → nome → salotto con il
   grande pulsante **«Trasmetti sulla TV»**: con Chromecast / Google TV (Presentation API di Chrome) la TV mostra il
   tavolo e il telefono resta la mano privata. Dove l'API non c'è (iPhone, Firefox) la finestra «Trasmetti il tavolo
   sulla TV» spiega AirPlay / Duplica schermo e porta **questo** schermo al tavolo, dove non si vedono le carte di
   nessuno: si gioca dagli altri telefoni. Il pulsante TV resta anche durante la partita. Gli altri entrano con QR o
   codice di 5 lettere. Il primo è il **capotavola**: sceglie varianti e dà il via. Non si propongono più il browser
   della smart TV né il computer con il cavo. *Futuro*: app dedicata (ricevitore Google Cast registrato, app iPhone).
2. **Stessa stanza, senza TV (F)**. «Solo telefoni»: ognuno vede il tavolo in piccolo e le sue carte.
3. **Da soli contro il computer (F)**. Scheda del gioco → «Gioca contro il computer» → nome → si gioca subito.
   *P*: senza rete, con il motore nel browser.
4. **Privata a distanza (F tecnicamente, P come percorso)**. È lo stesso tavolo: si manda il codice o il link.
   Mancano: pulsante «Condividi», avviso di chi non è collegato, turno a tempo.
5. **Pubblica con abbinamento automatico (P)**. «Trova avversari» → scelta di gioco e variante → attesa → tavolo.
   Richiede account, tempi di mossa, abbandoni, segnalazioni.
6. **Utente registrato (P)**. Accesso con codice via email, Google o passkey; il profilo eredita l'identità ospite
   del dispositivo; statistiche e storico.
7. **Classifiche (P)**. Solo partite online classificate; pagina per gioco, tra amici, generale.
8. **Giochi delle feste (F)**. Scaffale in cima e tovaglia rossa da dicembre all'Epifania.

## 3. Schermate, stati, errori

| Schermata | Stati previsti | Che cosa succede se va storto |
|---|---|---|
| Ingresso con codice | codice sbagliato; tavolo inesistente | «Il codice ha cinque lettere»; «Tavolo non trovato» con ritorno ai giochi (F) |
| Nome | vuoto; partita già iniziata | resta sulla domanda; «Partita in corso: entrerai alla prossima» (F) |
| Salotto | pochi o troppi giocatori; capotavola assente | il via è spento con la frase che dice quanti servono (F); il capotavola passa al successivo se esce (F) |
| Partita | non è il tuo turno; mossa non valida; rete caduta | le carte non giocabili non rispondono; barra «Sei senza rete: riprendo appena torna» sul telefono e sulla TV, nuovi tentativi senza fine (al più ogni 8 s, subito quando tornano la rete o la pagina) e rientro automatico al proprio posto; «Tavolo non trovato» solo dopo un 404 vero del tavolo; la quinta TV legge «Ci sono già 4 TV: spegnine una» ed entra appena una si spegne (F, `apps/hub/src/net.js`, `tools/e2e/hub-rete.mjs`); se la rete c'è ma il collegamento non si apre, «Il tavolo non risponde: riprovo» (solo prove automatiche, `test/hub/rete.test.mjs`) |
| Telefono ricaricato o bloccato | | si ritrova il posto grazie alla chiave salvata sul telefono (F) |
| Giocatore che sparisce a metà | | *P*: dopo un'attesa il capotavola può far giocare il computer al suo posto o chiudere |
| Fine | parità, più vincitori | risultato per squadre, punti, vincitori (F) |

## 4. Punti dove ci si può confondere (e che cosa abbiamo fatto)

- **Chi decide?** Uno solo: il capotavola, indicato per nome su TV e telefoni.
- **Tocco sbagliato**: una carta si gioca con due tocchi (il primo la solleva, il secondo la gioca).
- **«Tocca a me?»**: frase sopra la mano, nome evidenziato sul tavolo, vibrazione al proprio turno (*P*).
- **La mano completa scompare subito**: la presa resta visibile un secondo e mezzo con il nome di chi prende.
- **Portare il tavolo sulla TV** (G6, 04/12): pulsante «Trasmetti sulla TV» sempre a portata; se il telefono non
  trova la TV, la finestra d'aiuto spiega le due strade (Chromecast con Chrome; AirPlay / Duplica schermo) senza
  parole tecniche. **DA VERIFICARE** con un Chromecast vero e su iPhone.
- **Mani lunghe (Burraco, Scala 40: 11-20 carte)**: è il problema d'interfaccia più difficile del catalogo; va
  progettato e provato su telefoni veri prima di promettere quei giochi (ventaglio scorrevole, ordinamento automatico
  per seme o per valore, selezione multipla).

## 5. Accessibilità e tono

Testi in italiano semplice, frasi brevi, niente gergo tecnico. Contrasti alti, pulsanti di almeno 48 px, nomi delle
carte per i lettori di schermo, movimento ridotto se il sistema lo chiede. Le informazioni non dipendono mai solo dal
colore (i semi hanno forme diverse, i turni hanno una scritta).
