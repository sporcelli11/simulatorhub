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

1. **Ospite, stessa stanza, con TV (F)**. TV: sito → «Usa questo schermo come tavolo» → codice di 5 lettere e QR.
   Telefono: QR (o sito + codice) → nome → salotto. Il primo che entra è il **capotavola**: sceglie gioco e varianti
   e dà il via. Fine partita: risultato su entrambi; «Un'altra partita» o «Cambia gioco».
2. **Stessa stanza, senza TV (F in parte)**. «Apri dal telefono» → codice da dire agli altri. Chi vuole può aprire
   il tavolo su un tablet con «Questo schermo è la TV». *P*: modalità tavolo su telefono appoggiato al centro.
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
| Partita | non è il tuo turno; mossa non valida; rete caduta | le carte non giocabili non rispondono; avviso «Collegamento perso: riprovo» e rientro automatico al proprio posto (F) |
| Telefono ricaricato o bloccato | | si ritrova il posto grazie alla chiave salvata sul telefono (F) |
| Giocatore che sparisce a metà | | *P*: dopo un'attesa il capotavola può far giocare il computer al suo posto o chiudere |
| Fine | parità, più vincitori | risultato per squadre, punti, vincitori (F) |

## 4. Punti dove ci si può confondere (e che cosa abbiamo fatto)

- **Chi decide?** Uno solo: il capotavola, indicato per nome su TV e telefoni.
- **Tocco sbagliato**: una carta si gioca con due tocchi (il primo la solleva, il secondo la gioca).
- **«Tocca a me?»**: frase sopra la mano, nome evidenziato sul tavolo, vibrazione al proprio turno (*P*).
- **La mano completa scompare subito**: la presa resta visibile un secondo e mezzo con il nome di chi prende.
- **Portare il tavolo sulla TV**: la strada sicura è il browser della TV o un computer collegato; il codice breve
  evita di scrivere indirizzi lunghi. Cast e mirroring sono fasi successive (vedi `06-architettura.md` §4).
- **Mani lunghe (Burraco, Scala 40: 11-20 carte)**: è il problema d'interfaccia più difficile del catalogo; va
  progettato e provato su telefoni veri prima di promettere quei giochi (ventaglio scorrevole, ordinamento automatico
  per seme o per valore, selezione multipla).

## 5. Accessibilità e tono

Testi in italiano semplice, frasi brevi, niente gergo tecnico. Contrasti alti, pulsanti di almeno 48 px, nomi delle
carte per i lettori di schermo, movimento ridotto se il sistema lo chiede. Le informazioni non dipendono mai solo dal
colore (i semi hanno forme diverse, i turni hanno una scritta).
