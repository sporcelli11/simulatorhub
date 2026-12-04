# 01a · Benchmark delle piattaforme italiane di giochi di carte tradizionali

Data: 04/12/2026. Autore: agente 1 della squadra del redesign (ricerca competitiva, parte A: piattaforme italiane).
Che cosa contiene: le 5 piattaforme più significative per Scopa, Briscola, Burraco, Scala 40 e Tressette, provate
davvero dove si poteva; che cosa fanno bene e male; le convenzioni che i giocatori italiani si aspettano; il confronto
con Tavolata di oggi; raccomandazioni con priorità e file da toccare. Nessun file di codice è stato modificato.

Documenti vicini: `02-benchmark-regole.md` (regole e varianti di ogni gioco) e `04-architettura-navigazione.md`
(rotte, scheda del gioco, regole, «Contro il computer»). Qui non si ripetono: si rimanda.

## Come leggere questo documento

- **[verificato]**: l'ho visto io in Chromium (Playwright), il 04/12/2026, su desktop 1366×768 o su telefono
  simulato Pixel 7. Accanto c'è il nome della schermata.
- **[da fonte]**: lo dicono la pagina dello store, il sito ufficiale o le immagini promozionali. C'è il link.
  Le immagini promozionali possono essere ritoccate: valgono meno di una prova.
- **non verificato**: non l'ho visto e non ho una fonte. Non va usato come prova.
- Le schermate dei concorrenti **non sono nel repository** (è pubblico). Stanno nella cartella di lavoro della squadra,
  `scratchpad/team/shots/<sito>/`, con l'indice `scratchpad/team/shots/INDICE-italia.md`. Qui scrivo solo il nome
  del file, per esempio `spaghetti-piu/14-…`.
- Le schermate di Tavolata citate sono quelle del repository, in `tools/e2e/out/`.

## In breve

- Le 5 piattaforme: **WhatWapp** (la più scaricata tra quelle viste, solo app), **Spaghetti Interactive «Più»** (tutti e cinque i
  giochi, si gioca nel browser come ospite), **Dal Negro** (app ufficiali del marchio storico delle carte),
  **cardgames.io** (Briscola nel browser senza account, molto pulita sul telefono), **Board Game Arena** (grande piattaforma
  web internazionale di giochi da tavolo; Scopa e Briscola con centinaia di migliaia di partite).
- Provate davvero: **7 partite o pezzi di partita** su 5 giochi. Spaghetti: Scopa (1 partita «veloce» intera, cioè una
  smazzata, su desktop; 10 turni su telefono), Burraco (1 partita intera, fino a «Partita completata»), Scala 40 (apertura con jolly e
  qualche giro), Tressette (qualche presa). cardgames.io: Briscola su telefono, 1 partita intera (vinta 70 a 50).
  Board Game Arena: replay di una partita vera di Scopa, da ospite. WhatWapp e Dal Negro: solo app, quindi solo
  store e sito.
- Le convenzioni più forti: contatori sempre visibili, mazzi regionali a scelta, carte italiane «come quelle di casa»,
  regole a un tocco, fine partita con tabella e un solo pulsante, difficoltà del computer a 3 livelli, configurazione
  in un pannello solo, turno scritto a parole, un tocco per giocare.
- I punti deboli più gravi di Tavolata: niente configurazione né difficoltà «Contro il computer», niente regole
  nel prodotto, varianti nascoste, difetti di impaginazione sul telefono, due tocchi anche quando la mossa è una sola.

---

## 1. Scelta delle 5 piattaforme

### 1.1 Criteri

1. **Popolarità**: download e recensioni sugli store, partite giocate dove il sito le pubblica. Numeri letti il
   04/12/2026 su Google Play Italia (`&hl=it&gl=IT`) e sulle schede pubbliche.
2. **Varietà di giochi italiani**: quanti dei cinque giochi di riferimento (Scopa, Briscola, Burraco, Scala 40,
   Tressette) ci sono.
3. **Qualità UX**: giudizio dopo la prova (o dalle immagini, se non si può provare).
4. **Accessibilità per la prova**: si gioca nel browser come ospite? Serve un account? Solo app?

### 1.2 Le scelte

| # | Piattaforma | Popolarità (fonte) | Giochi italiani | Accesso per la prova | Perché è nella lista |
|---|---|---|---|---|---|
| 1 | **WhatWapp** («la Sfida») | Scopa **10 mln+** download, 4,3★ su 229 mila recensioni ([Play][ww-scopa]); Briscola **5 mln+**, 3,8★, 83,9 mila ([Play][ww-bris]); Burraco **1 mln+**, 4,6★, 91,4 mila ([Play][ww-bur]); Tressette **1 mln+**, 4,2★, 26,5 mila ([Play][ww-tre]) | Scopa, Scopone, Briscola, Burraco, Tressette | Solo app. Il sito non ha giochi nel browser [verificato `whatwapp/00-…`] | È il riferimento del giocatore italiano medio: numeri dieci volte più alti degli altri |
| 2 | **Spaghetti Interactive «Più»** | Scopa Più **1 mln+**, 4,1★, 23,7 mila ([Play][sp-scopa]); Briscola Più **500 mila+**, 4,1★, 6,74 mila ([Play][sp-bris]); Tressette Più **500 mila+**, 4,2★, 12,2 mila ([Play][sp-tre]); Burraco Più **100 mila+**, 4,0★, 4,67 mila ([Play][sp-bur]); Scopone Più **100 mila+**, 4,0★, 7,29 mila ([Play][sp-scn]); Scala 40 Più **100 mila+**, 4,3★, 1,9 mila ([Play][sp-s40]) | **Tutti e cinque** più Scopone | Browser come ospite (nome automatico «Player…»), oltre alle app ([sito][sp-web]) | L'unica con tutti i giochi e provabile a fondo senza account: la fonte principale delle prove |
| 3 | **Dal Negro** (app di DigitalMoka) | Scopa **1 mln+**, 4,1★, 44,2 mila ([Play][dn-scopa]); Briscola **1 mln+**, 4,3★, 14,7 mila ([Play][dn-bris]) | Scopa, Briscola | Solo app ([DigitalMoka][dn-web]) | Le carte ufficiali del marchio storico: 16 mazzi regionali più francesi e spagnole. Mostra che cosa si aspetta chi cerca «le carte vere» |
| 4 | **cardgames.io** | Nessun numero pubblico trovato | Solo **Briscola** (il catalogo italiano non ha Scopa: `/it/scopa/` risponde 404) ([pagina][cg-bris]) | Browser, nessun account, si gioca subito | La Briscola web più pulita e leggibile sul telefono; buon modello di «si apre e si gioca» |
| 5 | **Board Game Arena** | Scopa **245.678** partite giocate, Briscola **185.945** (numeri letti nel testo delle schede pubbliche, [Scopa][bga-scopa], [Briscola][bga-bris]) [da fonte] | Scopa, Briscola (altri non verificati) | Per giocare serve un account; da ospite («Visitor») si vedono scheda e replay | Grande piattaforma web internazionale, con un catalogo molto ampio: modello di scheda del gioco, regole e tavolo «con le zone scritte» |

Il limite della scelta: due piattaforme su cinque (WhatWapp, Dal Negro) non si possono provare senza installare
un'app su un telefono vero. Le ho tenute perché sono quelle che gli italiani usano di più: tutto ciò che dico su di
loro è **[da fonte]**.

### 1.3 Scartate, e perché

| Piattaforma | Motivo | Prova |
|---|---|---|
| PlayOK | Nella versione italiana non ci sono più giochi di carte italiani (solo Barbu, Bridge, Canasta, Cuori, Gin Rummy, Picche); le vecchie pagine dei giochi italiani rispondono «Not Found» | [verificato `esclusi-italia/01-…`], [sito][playok] |
| VIP Games | Scopa, Briscola, Tressette ci sono, ma l'app chiede l'accesso con Facebook, Google o email | [verificato `esclusi-italia/03-…`], [sito][vip] |
| Giochi Stars | Ha Scopa, Briscola, Burraco, Scopone, Tressette, ma per giocare rimanda al login | [verificato `esclusi-italia/02-…`], [sito][gs] |
| Burraconline | Solo Burraco, e si gioca con un programma da scaricare | [verificato `esclusi-italia/04-…`], [sito][bol] |
| Jogatina Burraco | 1 mln+ download ma 3,6★ su 47,3 mila; solo Burraco; solo app | [da fonte][jog] |
| BurracoReale | Piccolo, solo Burraco | non approfondito |

---

## 2. Le piattaforme una per una

### 2.1 Spaghetti Interactive «Più» (scopapiu, burracopiu, scala40piu, tressettepiu…)

**Perché conta.** È l'unica piattaforma italiana con tutti i giochi di Tavolata che si può provare nel browser. Ha un
sito per gioco (per esempio `scopapiu.spaghetti-interactive.it`) e le stesse app sugli store.

**Accesso e che cosa ho provato davvero.** Browser come ospite, nome automatico («Player2388»). Modalità
«Allenamento» contro il computer.
- Scopa su desktop: una partita «veloce» intera (una smazzata) fino a «PARTITA FINITA».
- Scopa su Pixel 7: circa 10 turni.
- Burraco su desktop: una partita «veloce» intera, fino a «PARTITA COMPLETATA» (ha vinto il computer, 580 a −90).
- Scala 40 su desktop: apertura con il jolly e qualche giro.
- Tressette su desktop: qualche presa.

**Giochi in comune con Tavolata.** Scopa, Scopone, Briscola, Tressette, Burraco, Scala 40 (sei su sette Classici).

**Le 8 dimensioni**

- **Menu e organizzazione dei giochi.** Un sito per gioco; dal sito di un gioco si passa agli altri con dei link
  ([scopapiu.it][sp-web]: «Gioca online gratis a Burraco, Briscola, Tressette, Scopone…») [da fonte]. Dentro il gioco
  la sala ha icone di negozio e monete virtuali («PIGGY», «INCASSA», «SHOP», 25.000 gettoni) [verificato
  `spaghetti-piu/08-…`]. Il catalogo è ricco ma spezzato in tanti siti.
- **Configurazione della partita.** Un solo pannello «ALLENAMENTO» con quattro gruppi di pulsanti, tutti con un
  valore già scelto: **Livello** (Principianti, Bravi, Esperti), **Quanti giocatori** (1 contro 1, 2 contro 2),
  **Punti** (Veloce, 11, 21), **Variante** (Scopa classica, Scopa d'assi, Re bello, Napola, Scopa a 15); poi
  «CHIUDI» o «CONTINUA» [verificato `spaghetti-piu/08-…`]. Il mazzo si sceglie nelle opzioni con un selettore a
  frecce tra 16 mazzi regionali [verificato `spaghetti-piu/10-…`].
- **Preparazione.** Caricamento con barra di avanzamento e video pubblicitari a lato del tavolo [verificato
  `spaghetti-piu/02-…`]. Poi il tavolo è subito pronto: carte in tavola, mano in basso, mazzo con contatore.
- **Gameplay.** Un tocco (o un clic) su una carta la gioca subito, quando la mossa è una sola [verificato Scopa
  `spaghetti-piu/02-…`, Tressette `28-…`]. Nei giochi di combinazione si toccano più carte, diventano grigie, poi si
  tocca il tavolo per calare [verificato `13-…` → `14-…`].
- **Interazione con il tavolo.** Combinazioni in colonne di carte sfalsate, tutte leggibili [verificato `14-…`,
  `17-…`]. Pozzo degli scarti del Burraco aperto in verticale, tutte le carte leggibili [verificato `16-…`]. Scala 40:
  con il jolly compare «Seleziona» con le carte che può rappresentare [verificato `20-…`]; l'apertura resta
  provvisoria, con «ANNULLA» e «CONTINUA» [verificato `21-…`].
- **Gestione delle informazioni.** Una riga fissa in alto riassume la partita: livello · variante · vittoria ·
  round (es. «PRINCIPIANTI · SCOPA CLASSICA · VITTORIA: VELOCE · ROUND: 1») [verificato `02-…`, `13-…`, `27-…`].
  Contatore delle carte nel mazzo (30, 61, 79) [verificato `02-…`, `14-…`, `20-…`]. Punteggi «TU 50 · AVV 70» sul
  tavolo [verificato `14-…`]. Accanto al nome dell'avversario un numero che scende (5, poi 4, poi 2) insieme alle
  sue carte in mano [verificato `14-…`, `16-…`, `17-…`]. Nessun timer visto in allenamento.
- **Feedback visivi.** Scritta del turno sopra la mano («TOCCA A TE», «CALA O SCARTA UNA CARTA», «PESCA DAL MAZZO O
  DAGLI SCARTI») [verificato `02-…`, `13-…`, `16-…`]. Nome dell'avversario evidenziato in giallo quando tocca a lui
  [verificato `17-…`]. Etichetta «SPORCO» sotto le combinazioni con matta e «POZZETTO PRESO» accanto al punteggio
  [verificato `17-…`]. Tressette: bolla «0.7 Punti» sulla presa appena vinta [verificato `28-…`]. Carta non
  permessa: avviso **dopo** il tocco, «NON PUOI GIOCARE QUESTA CARTA»; prima le carte sembrano tutte giocabili
  [verificato `27-…`].
- **UX complessiva.** Il gioco al tavolo è il migliore che ho provato: chiaro, tradizionale, completo. Il contorno
  pesa: pubblicità video accanto al tavolo, monete virtuali e negozio, testi in inglese nelle pubblicità («Next»,
  «Stay») [verificato `02-…`, `08-…`]. Sul telefono la riga del riepilogo è tagliata a destra [verificato `24-…`].

**Simulazione in 10 punti**

*Scopa (desktop e Pixel 7)*

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | Pagina del gioco, caricamento, pannello «Allenamento» con valori già scelti, «CONTINUA» | [verificato `08-…`] |
| 2. Carte iniziali | 4 carte scoperte al centro, 3 in mano in basso un po' a ventaglio, avversario in alto con i dorsi, mazzo a sinistra con il contatore (30) | [verificato `02-…`] |
| 3. Selezione | Un tocco sulla carta la gioca e fa la presa | [verificato `02-…`] |
| 4. Più prese possibili | Non mi è capitato | non verificato |
| 5. Spostare le carte | Tocco o clic. Trascinamento e doppio tocco non provati | [verificato] solo tocco |
| 6. Annullare | Nessun pulsante per annullare | [verificato `02-…`] |
| 7. Pescate e scarti | Non previste; il contatore del mazzo scende (30 → 12) | [verificato `02-…`, `25-…`] |
| 8. Di chi è il turno | «TOCCA A TE» sopra la mano | [verificato `02-…`, `24-…`] |
| 9. Avversari | Il computer gioca dopo una pausa; le prese vanno sul suo mazzetto. Le **scope** restano come carte scoperte di traverso sul mazzetto | [verificato `25-…`] |
| 10. Fine | A fine smazzata le prese si aprono a ventaglio [verificato `04-…`]; poi «PARTITA FINITA» con la tabella Scope · Carte · Denari · Settebello · Primiera · Punti mano · Punti precedenti · TOTALE, asterisco su chi prende il punto, e «CONTINUA» | [verificato `05-…`] |

Sul telefono (Pixel 7, verticale) le carte sono grandi e si leggono bene; il tavolo occupa tutto lo schermo
[verificato `24-…`].

*Burraco (desktop)*

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | Ospite, allenamento «PRINCIPIANTI · ITALIANO · VITTORIA: VELOCE» | [verificato `13-…`] |
| 2. Carte iniziali | Mano in una riga ordinata per seme, tallone con contatore (61), pozzo al centro | [verificato `13-…`] |
| 3. Selezione | Più carte toccate una dopo l'altra: diventano grigie | [verificato `13-…`] |
| 4. Combinazioni | Con le carte scelte, un tocco sulla mia metà del tavolo cala la combinazione, che appare in colonna | [verificato `13-…` → `14-…`] |
| 5. Spostare le carte | Solo tocchi (scegli, poi tocca la destinazione). Trascinamento non provato | [verificato] |
| 6. Annullare | Non visto un annulla; togliere una carta scelta con un secondo tocco non provato | non verificato |
| 7. Pescate e scarti | «PESCA DAL MAZZO O DAGLI SCARTI», tocco sul tallone; per scartare si sceglie una carta e si tocca il pozzo. Il pozzo è aperto in verticale | [verificato `16-…`] |
| 8. Di chi è il turno | Scritta al centro in basso; nome dell'avversario in giallo nel suo turno | [verificato `16-…`, `17-…`] |
| 9. Avversari | Le sue combinazioni nella metà destra, con «SPORCO»; «AVV 470 - POZZETTO PRESO» | [verificato `17-…`] |
| 10. Fine | «PARTITA COMPLETATA»: tabella Burraco · Pozzetto · Tavolo · Mano · Chiusura · Punti round · Punti precedenti · TOTALE, poi «CONTINUA» | [verificato `18-…`] |

Ordinamento: un pulsante in basso a sinistra passa da «per seme» (icona ♠) a «per valore» (lettera «A») e la mano si
riordina [verificato `15-…`].

*Scala 40 (desktop)*

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | Ospite, «PRINCIPIANTI · CLASSICO · VITTORIA: VELOCE» | [verificato `20-…`] |
| 2. Carte iniziali | Dopo la pescata 14 carte in una riga; tallone in alto a destra (79), pozzo sotto con la carta in cima | [verificato `20-…`] |
| 3. Selezione | Cinque carte toccate (jolly, 10, 9, 8, 7 di picche) | [verificato `20-…`] |
| 4. Combinazioni | Tocco sul tavolo: il jolly apre «Seleziona» (vale 6♠ o J♠?); poi apertura **provvisoria** sul tavolo scurito | [verificato `20-…`, `21-…`] |
| 5. Spostare le carte | Tocchi. Trascinamento non provato | [verificato] |
| 6. Annullare | «ANNULLA» dell'apertura provvisoria: è l'unico annulla visto in tutte le prove | [verificato `21-…`] |
| 7. Pescate e scarti | «CALA O SCARTA UNA CARTA» sopra la mano | [verificato `20-…`] |
| 8. Di chi è il turno | Scritta al centro in basso | [verificato `21-…`] |
| 9. Avversari | Le sue combinazioni sul tavolo comune (tris di 7, coppia di donne con jolly) | [verificato `21-…`] |
| 10. Fine | Non raggiunta | non verificato |

Mano lunga: una freccia in basso a destra apre la mano **su due righe** [verificato `23-…`].

*Tressette (desktop)*

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | Ospite, «CON ACCUSI · VITTORIA: VELOCE» | [verificato `27-…`] |
| 2. Carte iniziali | 10 carte in una riga ordinate per seme; mazzo a sinistra con il contatore (20) | [verificato `27-…`] |
| 3. Selezione | Un tocco gioca la carta | [verificato `28-…`] |
| 4. Combinazioni | Accusi attivi nelle impostazioni, ma non visti in partita | non verificato |
| 5. Spostare le carte | Tocco | [verificato] |
| 6. Annullare | Nessun annulla | [verificato] |
| 7. Carta non permessa | Avviso dopo il tocco: «NON PUOI GIOCARE QUESTA CARTA»; nessuna carta spenta prima | [verificato `27-…`] |
| 8. Di chi è il turno | Non chiaro nella schermata (coperto dall'avviso) | non verificato |
| 9. Avversari | La sua carta al centro; prende chi vince la presa | [verificato `27-…`, `28-…`] |
| 10. Punti e fine | Bolla «0.7 Punti» sulla presa (due figure = 2/3 di punto, scritto in decimali). Fine non raggiunta | [verificato `28-…`] |

**Mazzo e carte.** Mazzi regionali a scelta (16, selettore a frecce) [verificato `10-…`]. Carte italiane come quelle
stampate, **senza indici agli angoli**, grandi e chiare sul telefono [verificato `24-…`]. Burraco e Scala 40 con
carte francesi con indici grandi [verificato `14-…`, `20-…`].

**Da adottare**
- Pannello di configurazione unico, quattro gruppi, valori già scelti (`08-…`).
- Riga di riepilogo fissa (gioco · variante · vittoria · smazzata).
- Combinazioni in colonne sfalsate leggibili; pozzo del Burraco aperto; etichette «SPORCO», «POZZETTO PRESO».
- Jolly: chiedere che cosa rappresenta solo quando è ambiguo; apertura provvisoria con «Annulla».
- Ordina per seme / per valore con un solo pulsante; mano lunga su due righe a richiesta.
- Scope come carte di traverso sul mazzetto.
- Punti della presa mostrati sul momento (ma in Tressette meglio «2 figure» o «2/3» che «0.7»).

**Da evitare**
- Monete virtuali, negozio, «piggy», incassi: contro la regola «mai denaro» di Tavolata.
- Pubblicità video accanto al tavolo; testi in inglese.
- Errore dopo il tocco invece di carte spente prima (Tavolata è già meglio).
- Riga di riepilogo tagliata sul telefono.

---

### 2.2 WhatWapp («Scopa: la Sfida», «Burraco: la Sfida», Briscola, Tressette)

**Perché conta.** È la più scaricata in Italia per Scopa (10 mln+) e Briscola (5 mln+) [da fonte][ww-scopa].

**Accesso e che cosa ho provato davvero.** Niente partita: si gioca solo con l'app, il sito è una pagina aziendale
[verificato `whatwapp/00-…`]. Ho letto le descrizioni degli store e guardato le immagini promozionali
[da fonte `whatwapp/01-…` … `04-…`].

**Giochi in comune con Tavolata.** Scopa, Scopone, Briscola, Tressette, Burraco.

**Le 8 dimensioni** (tutto [da fonte])

- **Menu.** Un'app per gioco. Menu della Briscola con tre voci grandi: «Giocatore singolo», «Multigiocatore»,
  «Istruzioni», più «Impostazioni» [da fonte `whatwapp/03-…`, [Play][ww-bris]].
- **Configurazione.** «Scegli la partita»: Veloce, A 120, Vinci 3; numero di giocatori 2, 3, 4; un pulsante «GIOCA»
  [da fonte `whatwapp/03-…`]. Difficoltà su 3 livelli (facile, medio, difficile) [da fonte][ww-bris]. Burraco: tavolo
  aperto o chiuso, partita veloce o a 2005 punti [da fonte][ww-bur]. Tressette: a 21 o a 31 punti, accuse attive
  [da fonte][ww-tre], `whatwapp/03-…`.
- **Preparazione.** non verificato.
- **Gameplay.** non verificato (nessun controllo provato).
- **Interazione con il tavolo.** Burraco a 4: combinazioni in colonne per coppia, tallone con contatore (31), pozzo
  con la carta in cima [da fonte `whatwapp/01-…`]. Scopone: 10 carte in mano su **due file sovrapposte** [da fonte
  `whatwapp/02-…`].
- **Informazioni.** Riga «RAPIDA - SCOPONE» sotto il mazzo; Tressette «TU: 0 · MANO: 1 · LUI: 0» in alto
  [da fonte `whatwapp/02-…`, `03-…`].
- **Feedback.** Fine Briscola «HAI VINTO! NOI 84 · LORO 36» con «Carichi» e «Briscole» presi [da fonte `03-…`].
  «Grafica accattivante, animazioni, effetti sonori» [da fonte][ww-bris]. Velocità delle animazioni regolabile
  [da fonte][ww-bris].
- **UX complessiva.** Tavolo pulito e carte grandi; intorno, molto metagioco: classifiche, traguardi, livelli,
  minigiochi, fattoria, gettoni e «puntate» sui tavoli [da fonte `whatwapp/04-…`]. Online si gioca «anche senza
  registrazione» [da fonte][ww-scopa].

**Simulazione in 10 punti.** Non possibile (solo app). Dalle immagini: mano in basso, avversari ai lati con avatar e
nome, carte in tavola al centro, contatore del mazzo, combinazioni del Burraco in colonne [da fonte]. Selezione,
spostamento, annulla, timer: **non verificato**.

**Mazzo e carte.** 11 mazzi: Bergamasche, Milanesi, Napoletane, Piacentine, Siciliane, Trevisane, Francesi, Sarde,
Toscane, Bresciane, Romagnole [da fonte][ww-scopa]. Nel Tressette la scelta è mostrata con tre carte: Francesi,
**Napoletane al centro**, Piacentine [da fonte `whatwapp/03-…`]. Carte italiane senza indici; francesi con indici
grandi [da fonte `01-…`, `02-…`].

**Da adottare:** menu con poche voci grandi; «Scegli la partita» in un solo schermo (durata + giocatori + Gioca);
Napoletane come mazzo in evidenza; riga che dice che partita è («Rapida - Scopone»).

**Da evitare:** metagioco (fattoria, minigiochi, ruote), gettoni e puntate, pressione a tornare ogni giorno; mano su
due file sovrapposte che coprono metà delle carte.

---

### 2.3 Dal Negro (app di DigitalMoka)

**Perché conta.** Le app ufficiali del marchio storico delle carte da gioco: Scopa e Briscola oltre 1 milione di
download ciascuna [da fonte][dn-scopa], [dn-bris].

**Accesso e che cosa ho provato davvero.** Solo app: niente partita. Store e immagini promozionali
[da fonte `dal-negro/01-…`].

**Giochi in comune con Tavolata.** Scopa, Briscola.

**Le 8 dimensioni** (tutto [da fonte])

- **Menu e configurazione.** Gioco da soli «alla Scopa tradizionale», sfida a personaggi («Il Maestro», «sblocca la
  sfida»), eventi a tema («Viaggio nella storia», «Sfida degli dei») [da fonte][dn-scopa]. Livelli e varianti:
  non verificato.
- **Preparazione e gameplay.** non verificato.
- **Interazione con il tavolo.** Carta giocata in grande al centro, mano di 3 carte molto grandi in basso, avversario
  a personaggio in alto [da fonte `dal-negro/01-…`].
- **Informazioni.** Contatori numerici ai lati del tavolo (carte e punti) [da fonte `01-…`]; significato non
  verificato.
- **Feedback.** Personaggi «che reagiscono come le emoji»; fine «HAI VINTO! 90-30» con coriandoli [da fonte].
- **UX complessiva.** «Si gioca senza registrazione»; «carte più grandi» [da fonte][dn-scopa]. Contorno con monete e
  gemme in alto [da fonte `01-…`].

**Simulazione in 10 punti.** Non possibile (solo app). **non verificato** in tutti i punti, tranne la disposizione
del tavolo vista nelle immagini.

**Mazzo e carte.** 16 mazzi regionali più francesi e spagnole (Napoletane per prime nell'elenco) [da fonte][dn-scopa].
Carte senza indici [da fonte `01-…`].

**Da adottare:** carte grandi, carta giocata in grande al centro, poche cose sul tavolo.

**Da evitare:** personaggi che deridono chi perde, monete e gemme, eventi a tempo.

---

### 2.4 cardgames.io (Briscola)

**Perché conta.** È il modello di «apri la pagina e giochi», con un tavolo leggibile sul telefono e le regole sotto
il gioco. Ha un solo gioco italiano (Briscola).

**Accesso e che cosa ho provato davvero.** Browser su Pixel 7, nessun account, nessun nome da scrivere. Una partita
intera di Briscola a 2 contro il computer, vinta 70 a 50 [verificato `cardgames-io/01-…` … `05-…`].

**Giochi in comune con Tavolata.** Briscola.

**Le 8 dimensioni**

- **Menu.** La pagina del gioco è il tavolo stesso; il menu ☰ porta agli altri giochi; sotto il tavolo «Briscola
  Regole» [verificato `01-…`].
- **Configurazione.** Al primo schermo solo «Distribuisci» e «Giocatori: 2 3 4» [verificato `01-…`]. Il resto nelle
  opzioni: computer facile, medio, difficile; usa il mazzo italiano; mostra i punti degli avversari; mostra i punti
  delle carte; suoni; **velocità di gioco** a 5 passi; tema scuro; modalità per fotosensibili [verificato `05-…`].
- **Preparazione.** Un tocco su «Distribuisci» e si gioca [verificato `01-…` → `02-…`].
- **Gameplay.** Un tocco sulla carta la gioca [verificato]. In Briscola ogni carta è giocabile.
- **Interazione con il tavolo.** Avversario in alto, mazzo con la briscola girata a sinistra, carte giocate al
  centro, mano in basso: zone fisse che non si sovrappongono [verificato `02-…`, `03-…`].
- **Informazioni.** Tabella «Punti delle carte» (Asso 11, Tre 10, Re 4, Cavallo 3, Fante 2, altre 0) sempre visibile
  in alto a sinistra [verificato `01-…`]. Contatore del mazzo (34 → 2) [verificato `02-…`, `03-…`]. Punti in corso di
  entrambi («Punti: 43», «Punti: 35») e tabella «Punteggio totale della partita» [verificato `03-…`].
- **Feedback.** Barra gialla con una frase: «È il tuo turno: cala una carta.» [verificato `02-…`]. Fine con
  coppe e faccina, «HAI VINTO!» [verificato `04-…`].
- **UX complessiva.** La più semplice e leggibile; banner pubblicitario in alto [verificato `03-…`]. Il tavolo è
  spoglio ma non ci si perde mai.

**Simulazione in 10 punti (Briscola, Pixel 7)**

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | Pagina aperta, «Distribuisci» e numero di giocatori | [verificato `01-…`] |
| 2. Carte iniziali | 3 carte in mano, briscola sotto il mazzo (34) | [verificato `02-…`] |
| 3. Selezione | Un tocco gioca la carta | [verificato] |
| 4. Combinazioni | Non previste | — |
| 5. Spostare le carte | Tocco. Trascinamento non provato in Briscola | [verificato] solo tocco |
| 6. Annullare | Nessun annulla | [verificato] |
| 7. Pescate | Automatiche dopo ogni presa; il contatore scende | [verificato `02-…`, `03-…`] |
| 8. Di chi è il turno | Barra gialla con la frase | [verificato `02-…`] |
| 9. Avversari | «Bill» in alto: dorsi delle sue carte e i suoi punti | [verificato `03-…`] |
| 10. Fine | «HAI VINTO!» con tabella Punti · Prese · Assi · Tre · Briscole (70-50) e «Inizia una nuova partita!» | [verificato `04-…`] |

**Mazzo e carte.** Con «Usa il mazzo italiano» attivo le carte hanno numeri agli angoli (1-7 e 10-12) e figure in
stile spagnolo [verificato `02-…`, `05-…`]. Leggibili, ma non hanno l'aspetto delle carte napoletane.

**Da adottare:** si gioca con un tocco dopo l'apertura; tabella dei valori delle carte a richiesta; punti in corso
visibili; barra del turno con una frase intera; fine con tabella dei conteggi classici e un solo pulsante; opzione di
velocità; tema scuro e modalità per fotosensibili.

**Da evitare:** banner pubblicitari; carte in stile spagnolo per giochi italiani.

---

### 2.5 Board Game Arena (Scopa, Briscola)

**Perché conta.** È una grande piattaforma web internazionale di giochi da tavolo. Scopa e Briscola contano centinaia di
migliaia di partite [da fonte][bga-scopa], [bga-bris].

**Accesso e che cosa ho provato davvero.** Per giocare serve un account (non l'ho creato). Da ospite («Visitor») ho
aperto la scheda pubblica della Scopa e il **replay di una partita vera** [verificato `01-…`, `02-…`].

**Giochi in comune con Tavolata.** Scopa, Briscola.

**Le 8 dimensioni**

- **Menu e scheda del gioco.** Scheda con titolo grande, etichette (Classico, Carte, Squadra, Gestione mano,
  Collezione, Storico), «2-6 giocatori», «14 minuti», descrizione breve e due pulsanti: **«Impara»** e **«Gioca»**
  [verificato `01-…`].
- **Configurazione.** Dietro l'account: non verificato.
- **Preparazione.** non verificato.
- **Gameplay.** Visto solo in replay: non verificato come si tocca.
- **Interazione con il tavolo.** Zone con il titolo scritto: «Carte sul tavolo», «Carta giocata», «Mazzo»,
  «La mia mano» [verificato `02-…`].
- **Informazioni.** Barra in alto con la frase «Tu devi giocare una carta»; a destra i giocatori con tre contatori
  ciascuno (significato non verificato); mazzo con contatore (30); registro delle mosse sotto il tavolo
  [verificato `02-…`].
- **Feedback.** non verificato (replay statico).
- **UX complessiva.** Regole sempre a portata: scheda «Come si gioca?» sotto il tavolo e pulsante «Come realizzare un
  tutorial?» [verificato `02-…`]. Interfaccia densa, pensata per il desktop; muro dell'account per giocare.

**Simulazione in 10 punti (Scopa, solo replay).** Avvio, selezione, annulla, avversari in azione e fine: **non
verificato**. Carte iniziali: 4 sul tavolo e 3 in mano, nelle zone con il titolo [verificato `02-…`]. Turno: frase in
alto [verificato `02-…`].

**Mazzo e carte.** Carte italiane a semi latini senza indici, piccole sul desktop [verificato `02-…`]. Scelta del mazzo:
non verificato.

**Da adottare:** scheda del gioco con etichette, giocatori, durata, «Impara» accanto a «Gioca»; regole dentro il
tavolo; zone con il nome scritto per chi è alle prime armi.

**Da evitare:** account obbligatorio; troppa densità per il telefono.

---

## 3. Matrice di valutazione (1 = scarso, 5 = ottimo)

«–» = non valutabile (non provato e senza fonte sufficiente). Le righe di WhatWapp e Dal Negro si basano solo sulle
fonti.

| Piattaforma | Menu/catalogo | Configurazione | Preparazione | Selezione e gioco delle carte | Combinazioni/pescate/scarti | Informazioni (turno, punti, tempo) | Feedback e animazioni | Regole e tutorial | Carte (mazzo, leggibilità) | UX complessiva |
|---|---|---|---|---|---|---|---|---|---|---|
| **Spaghetti «Più»** | 3 · ricco ma un sito per gioco, sala con negozio | 5 · un pannello, 4 gruppi, valori già scelti | 3 · subito pronto ma caricamento e video | 4 · un tocco gioca, selezione multipla chiara; errore solo dopo | 5 · colonne, pozzo aperto, jolly chiesto, apertura annullabile | 4 · riepilogo fisso, contatori, TU/AVV; nessun timer | 4 · frasi di turno, «Sporco», punti della presa | 3 · pagina «Regole» sul sito; in partita il tasto (i) non provato | 4 · 16 mazzi, carte grandi; niente indici | 3 · gioco ottimo, contorno pesante |
| **WhatWapp** | 4 · poche voci grandi (fonte) | 4 · durata + giocatori in uno schermo, 3 livelli (fonte) | – | – | 4 · colonne leggibili (fonte); mano su due file sovrapposte | 4 · riga «Rapida - Scopone», contatori (fonte) | 4 · animazioni ricche (fonte) | 3 · voce «Istruzioni» (fonte) | 5 · 11 mazzi, napoletane in evidenza (fonte) | 3 · tavolo pulito, metagioco invadente |
| **Dal Negro** | 3 · eventi e sfide a personaggio (fonte) | – | – | – | – (solo Scopa e Briscola viste) | 3 · contatori ai lati (fonte) | 4 · personaggi e coriandoli (fonte) | – | 5 · 18 mazzi originali, carte grandi (fonte) | 3 · semplice ma con monete e gemme |
| **cardgames.io** | 3 · la pagina è il tavolo; un solo gioco italiano | 4 · giocatori al via, il resto nelle opzioni, 3 livelli | 5 · «Distribuisci» e si gioca | 4 · un tocco gioca | – (Briscola) | 5 · valori delle carte, punti, mazzo, frase del turno | 3 · semplici, fine con coppe | 5 · regole sotto il gioco, valori sullo schermo | 3 · numeri agli angoli ma stile spagnolo | 4 · la più semplice; banner |
| **Board Game Arena** | 5 · scheda con etichette, giocatori, durata, «Impara»/«Gioca» | – (account) | – | – (solo replay) | – | 4 · frase di turno, zone scritte, registro | – | 5 · «Come si gioca?» nel tavolo, «Impara» | 3 · carte tradizionali ma piccole | 3 · densa, account obbligatorio |

---

## 4. Convenzioni ricorrenti che i giocatori italiani si aspettano

Conto su 5 piattaforme. «v» = verificato, «f» = da fonte, «n.a.» = non applicabile o non visto.

| # | Convenzione | Quante | Dove |
|---|---|---|---|
| C1 | **Contatori sempre visibili**: carte nel mazzo, punti in corso | **5/5** | Spaghetti v, cardgames.io v, BGA v, WhatWapp f, Dal Negro f |
| C2 | **Scelta del mazzo regionale**, con le Napoletane in evidenza e le Francesi come alternativa | **4/5** | Spaghetti v (16), cardgames.io v (italiano sì/no), WhatWapp f (11), Dal Negro f (18); BGA n.a. |
| C3 | **Carte italiane «come quelle di casa»**: senza indici agli angoli, figure tradizionali; carte francesi con indici grandi | **4/5** | Spaghetti v, BGA v, WhatWapp f, Dal Negro f; cardgames.io fa diversamente (numeri, stile spagnolo) |
| C4 | **Regole a un tocco** dal gioco (pagina, scheda o voce di menu) | **4/5** | BGA v («Come si gioca?», «Impara»), cardgames.io v (sotto il gioco), Spaghetti v (pagina «Regole» del sito), WhatWapp f («Istruzioni») |
| C5 | **Fine con risultato grande, tabella dei conteggi classici e un solo pulsante** | **4/5** | Spaghetti v (Scopa, Burraco), cardgames.io v (Briscola), WhatWapp f, Dal Negro f |
| C6 | **Difficoltà del computer a 3 livelli**, scelta prima di giocare | **3/5** | Spaghetti v, cardgames.io v, WhatWapp f |
| C7 | **Configurazione in un solo schermo**: pochi gruppi (livello, giocatori, durata o punti, variante) con i valori già scelti | **3/5** | Spaghetti v, cardgames.io v, WhatWapp f |
| C8 | **Turno detto con una frase in un posto fisso** («Tocca a te», «È il tuo turno: cala una carta», «Tu devi giocare una carta»), più il nome evidenziato | **3/5** | Spaghetti v, cardgames.io v, BGA v |
| C9 | **Un tocco gioca la carta** quando la mossa è una sola | **2/5** (le altre non verificate) | Spaghetti v (Scopa, Tressette), cardgames.io v (Briscola) |
| C10 | **Partita breve** («Veloce», «Rapida») accanto ai punti classici | **2/5** | Spaghetti v (Veloce, 11, 21), WhatWapp f (Veloce, A 120, Vinci 3; Burraco veloce o 2005) |
| C11 | **Riepilogo della partita sempre visibile** (variante, a quanti punti, smazzata) | **2/5** | Spaghetti v, WhatWapp f |
| C12 | **Mano ordinata da sola**, con pulsante seme/valore nei giochi di combinazione | **2/5** (+ n.a.) | Spaghetti v, WhatWapp f |
| C13 | **Combinazioni in colonne sfalsate leggibili** e **pozzo degli scarti aperto** | **2/2** dove c'è Burraco | Spaghetti v, WhatWapp f |
| C14 | **Scope segnate da una carta scoperta di traverso** sul mazzetto | 1/5 visto | Spaghetti v (è anche l'uso al tavolo vero) |
| C15 | **Jolly: si chiede che carta rappresenta**; apertura provvisoria con «Annulla» (Scala 40) | 1/1 dove l'ho provato | Spaghetti v |

Non c'è una convenzione unica sulla **mossa non permessa**: Spaghetti avvisa dopo il tocco [verificato `27-…`],
in Briscola il problema non c'è. Nessuna piattaforma provata mostra un **timer** nelle partite contro il computer.

---

## 5. Confronto con Tavolata oggi

Fonti per Tavolata: codice al commit `856beed` e schermate `tools/e2e/out/`.

| # | Convenzione | Tavolata oggi | Giudizio |
|---|---|---|---|
| C1 | Contatori sempre visibili | Ci sono («12 carte nel mazzo», «Tallone: 41», «0 punti»), ma sul telefono alcuni si sovrappongono ad altri testi (`giochi-scopa-telefono.png`) | **segue**, con difetti |
| C2 | Scelta del mazzo | Tre mazzi disegnati da noi: Napoletano, Moderno, Francese (`apps/hub/src/cards.js:32`). Ognuno sceglie il suo, anche in partita. Ma nel salotto la scelta è chiusa in `<details>` «Il tuo mazzo di carte» (`salotto.js:40`) | **segue in parte** (meglio per la scelta personale; meno mazzi regionali) |
| C3 | Carte «come quelle di casa» | Il Napoletano di Tavolata ha l'**indice nell'angolo** (numero o lettera della figura e seme piccolo, `cards.js:111`) | **fa diversamente**: più leggibile sul telefono, meno tradizionale |
| C4 | Regole a un tocco | Nessuna pagina di regole; per i giochi non pronti la scheda dice «le regole sono già studiate» (`menu.js:60`) | **non segue** |
| C5 | Fine con tabella e un pulsante | Scopa: tabella con le voci classiche (`games/scopa/ui.js:21-40`). Briscola e Burraco: classifica dei punti (`briscola/ui.js:59`, `burraco/ui.js:280`) | **segue in parte** |
| C6 | Difficoltà del computer | Il livello è fisso: `level: 'normale'` (`apps/hub/src/main.js:115` e `:190`), anche se il server accetta facile/normale/bravo (`services/table/src/table.js:110`) e i bot li sanno usare (`games/briscola/bot.js`, `games/burraco/bot.js`) | **non segue** |
| C7 | Configurazione in un solo schermo | «Contro il computer» parte subito senza chiedere nulla (`main.js:115`, `menu.js:59`). In compagnia le varianti sono in un `<details>` chiuso, solo per il capotavola (`salotto.js:34`) | **fa diversamente** (nascosta o assente) |
| C8 | Turno detto con una frase | «Tocca a te: scegli una carta», «Tocca a Nonna Ada», badge «tocca a …» (`scopa/ui.js:66`, `:98-99`) | **segue** |
| C9 | Un tocco gioca | Due tocchi anche quando la mossa è una sola: `sel === card ? { action } : { sel: card }` (`briscola/ui.js:53`, `scopa/ui.js:126`, `scopone/ui.js:134`, `tressette/ui.js:191`, `rubamazzo/ui.js:118`) | **non segue** (scelta voluta contro i tocchi sbagliati, ma diversa dal mercato) |
| C10 | Partita breve | Scopa a 11, 16 o 21 punti (`scopa/rules.js:142`); nessuna «veloce» a una smazzata | **non segue** (vedi `02-benchmark-regole.md`) |
| C11 | Riepilogo sempre visibile | Solo il Tressette: «Si vince a 31 · smazzata 1 · presa 6 di 10» (`giochi-tressette-telefono.png`) | **segue in parte** |
| C12 | Mano ordinata, seme/valore | Burraco sì: «Per seme» / «Per valore» (`burraco/ui.js:237-238`); Tressette ordinato per seme; Scala 40 nessun comando (`games/scala-40/ui.js`) | **segue in parte** |
| C13 | Colonne leggibili, pozzo aperto | Burraco: mano di 12 su due righe che si coprono; sulla TV grandi spazi vuoti «Nessun gioco calato» e pozzo come «Scarti: 0» (`giochi-burraco-telefono.png`, `giochi-burraco-tv.png`) | **fa diversamente** |
| C14 | Scope come carta di traverso | Scritta «Scopa di …!» per 2,2 secondi e conteggio «0 scope» (`scopa/ui.js:51`, `:70`, `:81`) | **fa diversamente** |
| C15 | Jolly e apertura provvisoria | Pulsanti «Cala il gioco con il jolly come …» e «Prepara per l'apertura», contatore «Apertura: 0 punti su 40» (`scala-40/ui.js:181-186`) | **segue** (anzi più chiaro: il contatore dei 40 punti è sempre visibile) |

**Dove Tavolata è già meglio.** Carte non giocabili spente prima del tocco (`tressette/ui.js:4`, `scopa/ui.js`
classi `gioca`/`ferma`), invece dell'errore dopo (Spaghetti `27-…`). Mazzo scelto da ognuno sul proprio schermo.
Contatore dell'apertura a 40 in Scala 40. Nessuna pubblicità, nessuna moneta.

**Difetti visti nelle schermate di Tavolata** (telefono 390 px circa)
- Scopa: «12 carte nel mazzo» sopra «4 carte prese · 0 scope» e «Bruno (tu)»; «Coppia blu» tagliato
  (`giochi-scopa-telefono.png`).
- Briscola: il mazzo copre il nome «Zio Pino»; le carte giocate coprono «Bruno» (`giochi-briscola-telefono.png`).
- Scala 40: metà schermo vuota («Nessun gioco in tavola…»); le schede dei giocatori escono a destra
  (`giochi-scala-40-telefono.png`).
- Burraco: tavolo schiacciato in alto e coperto dal pannello della mano; mano su due righe sovrapposte
  (`giochi-burraco-telefono.png`). Sulla TV le aree delle coppie sono vuote e le carte del centro piccole
  (`giochi-burraco-tv.png`).

---

## 6. Raccomandazioni

Ogni raccomandazione dice la prova e i file. Il CSS deve restare compatibile con Chromium 94-108 (niente nesting,
`:has()`, `color-mix()`, container query): bastano flex, grid e `clamp()`.

### P0 · subito

1. **Sistemare l'impaginazione del tavolo sul telefono.** Zone fisse che non si sovrappongono: avversari in alto,
   mazzo e scarti in una riga, tavolo al centro, frase del turno, mano in basso; testi su una riga con
   l'ellissi; nessun nome coperto da carte.
   *Prove:* cardgames.io `02-…`, `03-…` (zone fisse); Spaghetti `24-…` (carte grandi sul telefono); difetti di
   Tavolata al §5.
   *File:* `games/scopa/style.css`, `games/briscola/style.css`, `games/scala-40/style.css`,
   `games/burraco/style.css`, `apps/hub/src/partita.css`, `apps/hub/src/cards.css`; controllo con
   `npm run e2e:giochi` (schermate `giochi-*-telefono.png`).
2. **«Contro il computer» con una configurazione in un solo schermo.** Tre gruppi con i valori già scelti:
   **Difficoltà** (Facile · Normale · Bravo, default Normale), **Durata o punti** (default la variante più diffusa,
   vedi `02-benchmark-regole.md`), **Variante** quando il gioco ne ha. Un solo pulsante «Gioca».
   *Prove:* C6 e C7 (Spaghetti `08-…`, cardgames.io `05-…`, WhatWapp [da fonte][ww-bris]).
   *File:* `apps/hub/src/main.js:115` e `:190` (oggi `level: 'normale'` fisso), `apps/hub/src/menu.js`
   (`menuGioco`, pulsante `gioca-solo`), `apps/hub/src/salotto.js` (pulsante «Aggiungi il computer» con il
   livello). Il server è già pronto (`services/table/src/table.js:110`). Schermo descritto in
   `04-architettura-navigazione.md` §3.5.
3. **Regole a un tocco, nella scheda e durante la partita.** Nella scheda «Impara le regole» accanto a «Come
   giocate?»; al tavolo una voce «Regole» nel menu. Dentro: scopo, valori delle carte, come si gioca un turno,
   punteggio, varianti attive.
   *Prove:* C4 (BGA `01-…`, `02-…`; cardgames.io `01-…`).
   *File:* `apps/hub/src/menu.js` (`menuGioco`), una nuova rotta come in `04-architettura-navigazione.md` §3.4,
   testi per gioco in `games/<id>/` (fonti già in `docs/gaming-hub/ricerca/`), `apps/hub/src/partita.js` per la voce
   al tavolo.
4. **Varianti e mazzo non più nascosti.** Nel salotto il riepilogo delle regole scelte deve essere visibile a tutti
   («Scopa a 11 punti · con i tre re si ridà»); il capotavola lo cambia con un tocco. Il mazzo: una riga con le tre
   carte di esempio, non un `<details>` chiuso.
   *Prove:* C2, C7 (Spaghetti `08-…`, `10-…`; WhatWapp `03-…` [da fonte]).
   *File:* `apps/hub/src/salotto.js:34` e `:40`, `apps/hub/src/salotto.css`.

### P1 · dopo i P0

5. **Un tocco per giocare quando la mossa è una sola.** Briscola, Tressette senza segnali, Scopa con una sola presa
   possibile: la carta si gioca al primo tocco. Il secondo passaggio resta solo quando c'è da scegliere (più prese,
   segnali del Tressette, combinazioni). Per chi teme i tocchi sbagliati: un'opzione «Chiedi conferma» nel menu
   del tavolo.
   *Prove:* C9 (Spaghetti `02-…`, `28-…`; cardgames.io).
   *File:* `games/briscola/ui.js:53`, `games/tressette/ui.js:191`, `games/scopa/ui.js:126`,
   `games/scopone/ui.js:134`, `games/rubamazzo/ui.js:118`, più le prove dell'interfaccia in `test/games/`.
6. **Riga di riepilogo in tutti i giochi**, come già nel Tressette: variante · si vince a … · smazzata. Sul telefono
   deve stare in una riga, senza tagli.
   *Prove:* C11 (Spaghetti `02-…`, `13-…`; WhatWapp `02-…` [da fonte]).
   *File:* `table()` in `games/*/ui.js`, `apps/hub/src/partita.css`.
7. **Burraco e Scala 40 «da tavolo vero».** Combinazioni in colonne sfalsate con l'indice visibile di ogni carta;
   etichette «pulito»/«sporco» e «pozzetto preso»; pozzo degli scarti aperto (nel Burraco si raccoglie tutto: si
   deve vedere tutto); mano di 11-14 carte su due righe **senza sovrapposizione**, o in una riga con un pulsante
   per aprirla su due.
   *Prove:* C13 (Spaghetti `14-…`, `16-…`, `17-…`, `23-…`; WhatWapp `01-…` [da fonte]).
   *File:* `games/burraco/ui.js`, `games/burraco/style.css`, `games/scala-40/ui.js`, `games/scala-40/style.css`.
8. **Ordina per seme / per valore anche in Scala 40**, con lo stesso controllo del Burraco.
   *Prove:* C12 (Spaghetti `15-…`, `21-…`).
   *File:* `games/scala-40/ui.js` (stato di vista come `o:seme`/`o:valore` di `games/burraco/ui.js:6`).
9. **Scope come carta scoperta di traverso** sul mazzetto di chi l'ha fatta, sulla TV e sul telefono, oltre alla
   scritta «Scopa!».
   *Prove:* C14 (Spaghetti `25-…`), uso al tavolo vero.
   *File:* `games/scopa/ui.js`, `games/scopone/ui.js`, `games/scopa/style.css`, `games/scopone/style.css`.
10. **Fine smazzata e fine partita con i conteggi classici di ogni gioco**, e un solo pulsante grande
    («Continua» / «Un'altra partita»). Briscola: Punti, Prese, Assi, Tre, Briscole. Burraco: Burraco, Pozzetto,
    Tavolo, Mano, Chiusura.
    *Prove:* C5 (cardgames.io `04-…`; Spaghetti `05-…`, `18-…`).
    *File:* `result()` in `games/briscola/ui.js`, `games/burraco/ui.js`, `games/tressette/ui.js`,
    `games/scala-40/ui.js`.

### P2 · quando c'è tempo

11. **Valori delle carte a richiesta** (Briscola: Asso 11, Tre 10, Re 4, Cavallo 3, Fante 2; Tressette: Asso 1, Due,
    Tre e figure 1/3): un tasto che mostra la tabellina, spento di default.
    *Prove:* cardgames.io `01-…`, `05-…` («Mostra i punti delle carte»).
    *File:* `games/briscola/ui.js`, `games/tressette/ui.js`, `apps/hub/src/partita.js`.
12. **Punti della presa sul momento** nei giochi di prese («+11», «2 figure»): mai in decimali.
    *Prove:* Spaghetti `28-…` («0.7 Punti»).
    *File:* `games/briscola/ui.js`, `games/tressette/ui.js`.
13. **Velocità del computer** regolabile (Lenta · Normale · Veloce) nel menu del tavolo.
    *Prove:* cardgames.io `05-…`; WhatWapp [da fonte][ww-bris].
    *File:* `frames()` in `games/*/ui.js` (durate in ms), `apps/hub/src/motion.js`.
14. **Mazzi.** Tenere i tre mazzi disegnati da noi. Valutare un secondo mazzo regionale (Piacentine, presente in
    Spaghetti, WhatWapp e Dal Negro), disegnato da zero come vuole `docs/gaming-hub/ricerca/proprieta-intellettuale.md`.
    Valutare un'opzione «carte senza indici» per chi le vuole come quelle di casa; di default l'indice resta (si
    legge meglio sul telefono).
    *Prove:* C2, C3.
    *File:* `apps/hub/src/cards.js`, `apps/hub/src/cards.css`.

### Da non copiare mai (vale per tutte le raccomandazioni)

Monete virtuali, negozio, «piggy», ruote, minigiochi, puntate su tavoli (Spaghetti `08-…`, WhatWapp `04-…`,
Dal Negro `01-…`); pubblicità accanto al tavolo; personaggi che deridono chi perde; account obbligatorio.
Sono contro le regole di Tavolata (mai denaro, niente account) e contro il tono «luogo dove ritrovarsi».

---

## Fonti

- WhatWapp: [Scopa][ww-scopa], [Briscola][ww-bris], [Burraco][ww-bur], [Tressette][ww-tre], [sito][ww-web].
- Spaghetti Interactive: [sito della Scopa][sp-web], [Scopa Più][sp-scopa], [Briscola Più][sp-bris],
  [Tressette Più][sp-tre], [Burraco Più][sp-bur], [Scopone Più][sp-scn], [Scala 40 Più][sp-s40]. Pagine di gioco
  provate: `https://scopapiu.spaghetti-interactive.it/`, `https://burracopiu.spaghetti-interactive.it/`,
  `https://scala40piu.spaghetti-interactive.it/`, `https://tressettepiu.spaghetti-interactive.it/`.
- Dal Negro: [Scopa][dn-scopa], [Briscola][dn-bris], [DigitalMoka][dn-web].
- cardgames.io: [Briscola][cg-bris].
- Board Game Arena: [Scopa][bga-scopa], [Briscola][bga-bris].
- Scartate: [PlayOK][playok], [VIP Games][vip], [Giochi Stars][gs], [Burraconline][bol], [Jogatina Burraco][jog].

[ww-scopa]: https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT
[ww-bris]: https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT
[ww-bur]: https://play.google.com/store/apps/details?id=com.WhatWapp.BurracoOnline&hl=it&gl=IT
[ww-tre]: https://play.google.com/store/apps/details?id=com.WhatWapp.Tressette&hl=it&gl=IT
[ww-web]: https://whatwapp.com
[sp-web]: https://www.scopapiu.it
[sp-scopa]: https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scopapiu&hl=it&gl=IT
[sp-bris]: https://play.google.com/store/apps/details?id=it.spaghettiinteractive.briscolapiu&hl=it&gl=IT
[sp-tre]: https://play.google.com/store/apps/details?id=it.spaghettiinteractive.tressettepiu&hl=it&gl=IT
[sp-bur]: https://play.google.com/store/apps/details?id=it.spaghettiinteractive.burracopiu&hl=it&gl=IT
[sp-scn]: https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scoponepiu&hl=it&gl=IT
[sp-s40]: https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scala40piu&hl=it&gl=IT
[dn-scopa]: https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT
[dn-bris]: https://play.google.com/store/apps/details?id=com.digitalmoka.briscoladalnegro&hl=it&gl=IT
[dn-web]: https://www.digitalmoka.com
[cg-bris]: https://cardgames.io/it/briscola/
[bga-scopa]: https://it.boardgamearena.com/gamepanel?game=scopa
[bga-bris]: https://it.boardgamearena.com/gamepanel?game=briscola
[playok]: https://www.playok.com/it/
[vip]: https://vipgames.com/it/
[gs]: https://giochistars.it
[bol]: https://www.burraconline.com
[jog]: https://play.google.com/store/apps/details?id=com.jogatina.buracoitaliano&hl=it&gl=IT
