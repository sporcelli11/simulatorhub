# Gaming Hub · ricerca: giochi di carte internazionali, solitari, giochi da tavolo classici

Data della ricerca: 03/12/2026. Documento di sola ricerca: nessuna decisione di prodotto è presa qui.
Contesto: «Gaming Hub» web in cui la **TV mostra il tavolo condiviso** e **ogni smartphone mostra l'area privata**
del giocatore. Regola di prodotto: regole tradizionali riconosciute, nessuna regola inventata, varianti riconosciute
documentate e selezionabili prima della partita, nessun gioco commerciale proprietario.

## 0. Come leggere il documento

### 0.1 Che cosa è stato davvero verificato (leggere prima di tutto)

- **Regole**: le sintesi sono scritte a partire dalla conoscenza consolidata del ricercatore (un modello linguistico) e
  **non sono state rilette riga per riga sulle fonti in questa sessione**. Per ogni gioco di carte l'URL di Pagat.com
  citato è stato **confermato esistente** nell'indice alfabetico di Pagat scaricato il 03/12/2026
  (`https://www.pagat.com/alpha.html`); il contenuto della pagina non è stato confrontato parola per parola.
  **Prima di implementare un gioco, la fonte indicata va riletta regola per regola** e i numeri (carte distribuite,
  punteggi, soglie) vanno confermati.
- **Marchi**: sono state fatte ricerche web mirate il 03/12/2026 sui casi critici (FreeCell, TriPeaks, Mexican Train,
  Connect Four/Forza 4, Othello, Yahtzee, Farkle, Parcheesi, Mensch ärgere Dich nicht, Non t'arrabbiare, Battleship,
  Chinese checkers, Sudoku, Chutes and Ladders, Kalah, Hex, Rummikub, UNO). Le fonti raggiunte sono soprattutto
  **copie dei registri** (Justia per USPTO, pagina DPMA) e Wikipedia. **Non è stato interrogato direttamente né
  EUIPO/TMview né UIBM**: dove serve, è scritto «DA VERIFICARE SU REGISTRO».
- **URL di Wikipedia**: costruiti dal titolo noto della voce, non aperti uno per uno.
- Siti di federazione controllati come raggiungibili il 03/12/2026: FIDE handbook, federdama.org (FID), fmjd.org,
  wbgf.info, britgo.org, worldothello.org, bicyclecards.com/how-to-play. `worldbridge.org` ha risposto 403 al controllo
  automatico e `figb.it` non ha risposto: citati ma **non verificati**.
- Questo documento **non è un parere legale**. Le valutazioni di proprietà intellettuale vanno confermate da un
  consulente prima della pubblicazione.

### 0.2 Stato di ogni scheda

- **VERIFICATO**: gioco tradizionale con regole stabili e standardizzate; URL di fonte confermato esistente; nessuna
  criticità di nome nota, oppure criticità controllata con ricerca in sessione. Resta l'obbligo di rilettura della fonte.
- **PARZIALE**: regole note ma con varianti regionali o numeri da ricontrollare, oppure questione di nome/marchio
  controllata solo su fonti secondarie.
- **DA VERIFICARE**: un punto chiave (nome libero, origine, regola standard) non è stato verificato.

### 0.3 Legenda

- **Complessità** su scala 1–5: **G** per i giocatori, **M** per il motore delle regole, **AI** per un avversario
  artificiale decente (non da campione).
- **Modalità**: **S** = da soli contro AI · **L** = locale (stessa stanza, TV + telefoni) · **O** = online.
- **Festività**: potenziale d'uso nelle feste (Natale, Capodanno, serate in famiglia): alto / medio / basso.
- **Fiches**: nei giochi di puntata si intendono sempre **fiches virtuali senza valore, non acquistabili e non
  convertibili** (vedi §0.5).

### 0.4 Principio generale sulla proprietà intellettuale

- Le **regole** di un gioco, come idea e meccanica, in generale non sono protette dal diritto d'autore; sono protetti
  il **testo** del regolamento, la **grafica**, i **nomi registrati come marchio** e, per un periodo limitato, i
  brevetti. Riferimento statunitense: U.S. Copyright Office, circolare «Games»
  (`https://www.copyright.gov/fls/fl108.pdf`, URL non riaperto in sessione). Per l'Unione europea il principio è
  analogo ma va confermato da un legale.
- Conseguenze pratiche per tutte le schede: **scrivere i testi delle regole con parole proprie**, disegnare **carte,
  tavolieri e pedine originali** (o con licenza verificata), usare **nomi generici** e non citare i marchi nemmeno
  come «tipo X».
- Le facce delle carte francesi standard sono di dominio pubblico come disegno tradizionale, ma **ogni mazzo
  moderno è un'opera grafica del suo editore**: non copiare le figure di un produttore.

### 0.5 Giochi di puntata (poker, blackjack, baccarat)

- Solo fiches virtuali: nessun acquisto, nessun premio, nessuna conversione. Così il gioco non è gioco d'azzardo
  regolamentato, ma **va verificato con un legale rispetto alla normativa italiana (ADM)**: non verificato qui.
- **Minorenni**: la piattaforma è aperta anche a minorenni (`CLAUDE.md`). Il sistema PEGI dal 2020 assegna PEGI 18 ai
  nuovi giochi che «insegnano o incoraggiano» il gioco d'azzardo simulato (`https://pegi.info`, criterio **ricordato,
  non riletto in sessione: DA VERIFICARE**). Per un sito web il PEGI non è obbligatorio, ma è un segnale: valutare un
  avviso, un interruttore dei genitori o il rinvio di questi giochi.

### 0.6 Schemi ricorrenti per TV + smartphone

| Schema | Esempi | TV | Smartphone | Valore del doppio schermo |
|---|---|---|---|---|
| **Mano nascosta** | Ramino, Poker, Presidente, Hearts | tavolo, scarti, prese, punteggi, turno | la propria mano, i comandi | **Alto**: è il caso per cui il prodotto esiste |
| **Scelta simultanea segreta** | passaggio carte a Hearts, dichiarazioni a Oh Hell, flotta a Battaglia navale | attesa e rivelazione | scelta privata | **Alto** |
| **Informazione perfetta** | Scacchi, Dama, Reversi, Tris | tavoliere | solo comando (tocco su mini-tavoliere) | **Basso**: il telefono è un telecomando; conviene offrire anche la partita su un solo schermo |
| **Dadi e percorso** | Oca, Ludo, Yacht | tavoliere, tabellone | pulsante/gesto di lancio, scelte | **Medio**: il lancio col telefono è divertente, non necessario |
| **Tempo reale** | Speed/Spit, Snap, Pig | tavolo | tocco veloce | **Rischioso**: la latenza decide chi vince |

Regole tecniche comuni: la TV non mostra mai informazione privata; lo stato autorevole sta sul server (o sull'host);
riconnessione del telefono senza perdere la mano; lo schermo del telefono non va in standby durante il turno;
mescolata con generatore casuale di qualità e, per l'online, non prevedibile dal client.

---

# A. Giochi di carte internazionali

Nota: i giochi italiani (Scopa, Briscola, Tressette, Burraco, Scala 40, Sette e mezzo, Machiavelli…) non sono
schedati qui; quando sono parenti stretti di un gioco schedato è indicato nel testo.

## A1. Texas Hold'em

- **Nome e alternativi**: Texas Hold'em, Hold'em. **Categoria**: poker a carte comuni (puntata).
- **Descrizione**: ogni giocatore ha 2 carte coperte e combina la miglior mano di 5 con 5 carte comuni.
- **Giocatori**: 2–10. **Materiali**: 52 carte, fiches virtuali, bottone del mazziere. **Durata**: 2–3 min a mano;
  torneo 30–90 min.
- **Complessità**: G 2 (regole) / 4 (strategia) · M 3 (piatti laterali, all-in, parità) · AI 3 (credibile), 5 (forte).
- **Regole**: bui piccolo e grande; 2 carte coperte a testa; 4 giri di puntata (pre-flop, flop di 3 carte, turn, river);
  si passa, si vede, si rilancia o si lascia; allo showdown vince la miglior mano di 5 su 7; piatti laterali se
  qualcuno è all-in con meno fiches; mani uguali dividono il piatto.
- **Varianti selezionabili**: no-limit (standard), pot-limit, limit; torneo con bui crescenti o partita libera; ante.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = carte comuni, piatto, puntate, fiches di tutti, turno, showdown. Telefono = le 2 carte
  coperte, i comandi di puntata (cursore del rilancio). **Informazione privata: sì**, valore alto.
- **Banco/mazziere/arbitro**: mazziere automatico; nessun banco. Serve un orologio dei bui nei tornei.
- **Criticità tecniche**: piatti laterali multipli; divisione delle fiches dispari; tempo massimo per decidere;
  disconnessioni (mano lasciata o in pausa); valutatore di mani corretto ed efficiente.
- **IP**: nome generico, regole tradizionali. Evitare marchi di circuiti e sale. Vedi §0.5 per il gioco simulato.
- **Festività**: alto fra adulti (serate, Capodanno); delicato in famiglia con minorenni.
- **Fonti**: https://www.pagat.com/poker/variants/texasholdem.html · https://www.pagat.com/poker/rules/ ·
  https://en.wikipedia.org/wiki/Texas_hold_%27em
- **Stato**: VERIFICATO (regole) · questione minorenni DA VERIFICARE.

## A2. Omaha

- **Nome e alternativi**: Omaha, Omaha Hold'em; Omaha Hi-Lo (Omaha 8). **Categoria**: poker a carte comuni.
- **Descrizione**: come il Texas Hold'em ma con 4 carte coperte, di cui se ne usano esattamente 2.
- **Giocatori**: 2–10 (pratico 2–9). **Materiali**: 52 carte, fiches. **Durata**: come A1.
- **Complessità**: G 3 · M 3 (una regola in più nel valutatore) · AI 4.
- **Regole**: 4 carte coperte a testa; stessi giri del Texas; la mano finale usa **esattamente 2** carte proprie e
  **esattamente 3** comuni.
- **Varianti**: pot-limit (la più diffusa), limit, no-limit; Hi-Lo con il «basso» a 8 o meglio; 5 carte coperte.
- **Modalità**: S, L, O.
- **Dual-screen**: come A1; sul telefono 4 carte e, utile, l'evidenza delle 2 usate. Informazione privata: sì.
- **Banco**: mazziere automatico.
- **Criticità tecniche**: valutatore con vincolo 2+3; divisione alto/basso nel Hi-Lo.
- **IP**: nome generico. Vedi §0.5.
- **Festività**: medio (per chi conosce già il Texas).
- **Fonti**: https://www.pagat.com/poker/variants/omaha.html · https://en.wikipedia.org/wiki/Omaha_hold_%27em
- **Stato**: VERIFICATO.

## A3. Five-card draw

- **Nome e alternativi**: poker a 5 carte con cambio, draw poker; in Italia il «poker all'italiana» è un parente
  (mazzo ridotto: scheda nel documento sui giochi italiani, se previsto). **Categoria**: poker chiuso.
- **Descrizione**: 5 carte coperte, un giro di puntata, un cambio, secondo giro e showdown.
- **Giocatori**: 2–6. **Materiali**: 52 carte, fiches. **Durata**: 2 min a mano.
- **Complessità**: G 2 · M 2 · AI 3.
- **Regole**: ante (o bui); 5 carte a testa; puntata; ognuno scarta e riceve da 0 a un massimo di carte fissato dalla
  regola scelta; seconda puntata; showdown.
- **Varianti**: massimo 3 carte cambiate (4 con un asso) oppure libero; «jacks or better» per aprire; jolly; lowball.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = piatto, puntate, numero di carte cambiate da ciascuno. Telefono = mano, scelta degli scarti.
  Informazione privata: sì (tutto è coperto: sulla TV c'è poco da vedere, il che è corretto).
- **Banco**: mazziere automatico.
- **Criticità tecniche**: mazzo insufficiente con molti giocatori e molti cambi (rimescolare gli scarti: regola da
  fissare).
- **IP**: generico. Vedi §0.5.
- **Festività**: medio (è il poker «di casa» di molte famiglie).
- **Fonti**: https://www.pagat.com/poker/variants/draw.html · https://en.wikipedia.org/wiki/Five-card_draw
- **Stato**: VERIFICATO; il limite di carte cambiabili è una variante da far scegliere.

## A4. Seven-card stud

- **Nome e alternativi**: stud a sette carte. **Categoria**: poker con carte scoperte.
- **Descrizione**: ogni giocatore riceve 7 carte proprie, 3 coperte e 4 scoperte, e usa le migliori 5.
- **Giocatori**: 2–8. **Materiali**: 52 carte, fiches. **Durata**: 3–4 min a mano.
- **Complessità**: G 3 · M 3 · AI 4 (conta le carte scoperte).
- **Regole**: ante; 2 coperte + 1 scoperta; la carta scoperta più bassa paga il «bring-in»; poi tre carte scoperte
  una alla volta e l'ultima coperta, con un giro di puntata dopo ogni distribuzione (5 giri); dal secondo giro
  parla la mano scoperta più alta.
- **Varianti**: limit (classico), Hi-Lo, Razz (vince la mano bassa); stud a 5 carte.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = le carte scoperte di tutti (essenziali), piatto. Telefono = le 3 coperte e i comandi.
  Informazione privata: sì; ottimo esempio di informazione mista.
- **Banco**: mazziere automatico.
- **Criticità tecniche**: con 8 giocatori le carte possono finire (ultima carta comune: regola standard da codificare).
- **IP**: generico. Vedi §0.5.
- **Festività**: basso–medio (poco noto in Italia).
- **Fonti**: https://www.pagat.com/poker/variants/7stud.html · https://en.wikipedia.org/wiki/Seven-card_stud
- **Stato**: VERIFICATO.

## A5. Blackjack / Ventuno

- **Nome e alternativi**: Blackjack, Ventuno, Vingt-et-un; Pontoon (variante britannica con regole proprie).
  **Categoria**: gioco di banco.
- **Descrizione**: ogni giocatore sfida il banco cercando di avvicinarsi a 21 senza superarlo.
- **Giocatori**: 1–7 contro il banco. **Materiali**: da 1 a 8 mazzi da 52, fiches. **Durata**: 1 min a mano.
- **Complessità**: G 1 · M 2 · AI 1 (il banco segue una regola fissa; strategia di base nota).
- **Regole**: figure 10, asso 1 o 11; due carte a testa, il banco ne mostra una; carta, stare, raddoppio, divisione
  delle coppie; blackjack naturale (asso + 10) pagato 3:2; il banco tira fino a 16 e sta da 17; chi sballa perde.
- **Varianti**: banco che tira o sta sul 17 «morbido»; resa; assicurazione; raddoppio dopo divisione; numero di
  mazzi; versione casalinga con **banco a rotazione fra i giocatori**; Pontoon.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = banco, mani di tutti (sono scoperte), puntate. Telefono = comandi e la propria puntata.
  **Informazione privata: quasi nessuna** (solo la carta coperta del banco): il telefono serve da telecomando
  personale, valore medio.
- **Banco**: **sì**, automatico (regola fissa) oppure un giocatore a turno nella variante casalinga.
- **Criticità tecniche**: poche; pagamenti frazionari (3:2); asso morbido; divisioni multiple.
- **IP**: nome generico; alcune **puntate laterali** dei casinò sono marchi/brevetti: non includerle. Vedi §0.5.
- **Festività**: alto fra adulti; con minorenni vedi §0.5. Parente italiano natalizio: Sette e mezzo.
- **Fonti**: https://www.pagat.com/banking/blackjack.html · https://www.pagat.com/banking/pontoon.html ·
  https://en.wikipedia.org/wiki/Blackjack
- **Stato**: VERIFICATO.

## A6. Baccarat

- **Nome e alternativi**: Baccarat, Baccarà; Punto Banco, Chemin de fer, Baccarat banque. **Categoria**: banco.
- **Descrizione**: si scommette su quale fra «punto» e «banco» arriverà più vicino a 9.
- **Giocatori**: 1–14 scommettitori. **Materiali**: 6–8 mazzi, fiches. **Durata**: 1 min a colpo.
- **Complessità**: G 1 (Punto Banco: nessuna decisione) · M 2 (tabella della terza carta) · AI 1.
- **Regole (Punto Banco)**: figure e 10 valgono 0, si conta l'unità della somma; 8 o 9 naturale chiude; il punto
  tira con 0–5 e sta con 6–7; il banco tira secondo una tabella fissa che dipende dalla terza carta del punto;
  vincita 1:1 sul punto, 1:1 meno commissione del 5% sul banco, pareggio di solito 8:1.
- **Varianti**: Chemin de fer (il banco gira fra i giocatori, che decidono se tirare a 5), Baccarat banque;
  senza commissione.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = tutto. Telefono = solo la puntata. Informazione privata: no. **Valore basso** e poco gioco:
  nel Punto Banco il giocatore non decide nulla dopo la puntata.
- **Banco**: sì, automatico.
- **Criticità tecniche**: nessuna di rilievo.
- **IP**: generico. Vedi §0.5.
- **Festività**: basso (gioco da casinò, non da famiglia).
- **Fonti**: https://www.pagat.com/banking/baccarat.html · https://en.wikipedia.org/wiki/Baccarat
- **Stato**: PARZIALE (tabella della terza carta da ricopiare dalla fonte; pagamenti del pareggio variabili).

## A7. Rummy / Ramino base

- **Nome e alternativi**: Rummy, Straight Rummy, Ramino. **Categoria**: famiglia del ramino (pesca e scarta).
- **Descrizione**: si pesca e si scarta per formare tris/poker e scale dello stesso seme e restare senza carte.
- **Giocatori**: 2–6. **Materiali**: 52 carte (2 mazzi con molti giocatori). **Durata**: 5–10 min a mano.
- **Complessità**: G 1–2 · M 2 · AI 2.
- **Regole**: secondo Pagat 10 carte a testa in 2, 7 in 3–4, 6 in 5–6 (**da riconfermare**); nel turno si pesca dal
  tallone o dagli scarti, si calano combinazioni e si attaccano carte a quelle sul tavolo, si scarta; chi resta senza
  carte vince e segna il valore delle carte rimaste agli altri (figure 10, asso 1).
- **Varianti**: asso alto/basso/«giro»; obbligo di scartare per chiudere; chiusura in mano con punteggio doppio;
  rimescolare o no gli scarti; jolly.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = combinazioni calate, cima degli scarti, tallone, punteggi. Telefono = mano (ordinabile),
  pesca/cala/attacca/scarta. Informazione privata: sì, valore alto.
- **Banco**: no.
- **Criticità tecniche**: interfaccia per comporre combinazioni sul telefono; validazione delle scale con asso;
  scelta ambigua di dove attaccare.
- **IP**: generico. In Italia esistono molte varianti con nome proprio (Scala 40, Ramino pokerato): non confonderle.
- **Festività**: alto (gioco familiare classico).
- **Fonti**: https://www.pagat.com/rummy/rummy.html · https://en.wikipedia.org/wiki/Rummy
- **Stato**: PARZIALE (numero di carte e opzioni da fissare sulla fonte).

## A8. Gin Rummy

- **Nome e alternativi**: Gin Rummy, Gin. **Categoria**: ramino a due.
- **Descrizione**: ramino per due senza calate intermedie: si «bussa» quando le carte spaiate valgono 10 o meno.
- **Giocatori**: 2. **Materiali**: 52 carte. **Durata**: 15–30 min a partita.
- **Complessità**: G 2 · M 2 · AI 3.
- **Regole**: 10 carte a testa; pesca e scarta; si bussa con «legno morto» ≤ 10; l'avversario cala e attacca alle
  combinazioni di chi ha bussato; differenza dei punti a chi bussa; gin (zero spaiate) dà un premio; se l'avversario
  ha meno punti «sottotaglia» e prende lui il premio; partita a 100.
- **Varianti**: valore dei premi (gin 25 o 20, sottotaglio 25, 20 o 10); Oklahoma Gin (la carta girata fissa il
  limite per bussare); premi di partita e «box».
- **Modalità**: S, O; L a due.
- **Dual-screen**: TV = scarti, punteggi, rivelazione finale. Telefono = mano. Informazione privata: sì, valore alto.
- **Banco**: no.
- **Criticità tecniche**: calcolo della disposizione ottimale delle combinazioni (minimo legno morto) automatico.
- **IP**: generico.
- **Festività**: medio (solo due giocatori).
- **Fonti**: https://www.pagat.com/rummy/ginrummy.html · https://en.wikipedia.org/wiki/Gin_rummy
- **Stato**: VERIFICATO; i premi sono varianti da far scegliere.

## A9. Rummy 500

- **Nome e alternativi**: 500 Rum, Rummy 500, Pinochle Rummy. **Categoria**: ramino a punti positivi.
- **Descrizione**: ramino in cui le carte calate danno punti e si può pescare in profondità dagli scarti.
- **Giocatori**: 2–8 (meglio 3–5). **Materiali**: 52 carte + jolly facoltativi; 2 mazzi da 5 in su. **Durata**: 30–60 min.
- **Complessità**: G 2 · M 3 (scarti a ventaglio) · AI 3.
- **Regole**: 7 carte a testa (13 in due); gli scarti restano tutti visibili; si può prendere una carta qualsiasi
  degli scarti prendendo anche tutte quelle sopra, purché quella più profonda sia usata subito; ognuno segna le
  proprie carte calate e sottrae quelle rimaste in mano; vince chi arriva a 500.
- **Varianti**: valore dell'asso (15 alto, 1 in scala bassa); jolly; obbligo di scarto finale; «rummy!» sugli scarti
  giocabili.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = fila completa degli scarti, combinazioni di ciascuno, punteggi. Telefono = mano e scelte.
  Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: attribuire a chi appartiene ogni carta attaccata (conta per il punteggio).
- **IP**: generico.
- **Festività**: medio–alto.
- **Fonti**: https://www.pagat.com/rummy/500rum.html · https://en.wikipedia.org/wiki/500_rum
- **Stato**: PARZIALE.

## A10. Canasta

- **Nome e alternativi**: Canasta (classica); Samba, Canasta moderna americana, Hand and Foot sono parenti.
  **Categoria**: ramino a coppie con combinazioni di pari valore.
- **Descrizione**: a coppie si formano gruppi di carte dello stesso valore; 7 carte fanno una «canasta».
- **Giocatori**: 4 in coppie (versioni a 2, 3, 6). **Materiali**: 2 mazzi + 4 jolly (108 carte). **Durata**: 60–90 min.
- **Complessità**: G 3 · M 4 (pozzo congelato, apertura minima, tre rossi/neri) · AI 4.
- **Regole**: 11 carte a testa; jolly e 2 sono matte; solo gruppi di pari valore (niente scale); apertura minima
  crescente con il punteggio (15/50/90/120); il pozzo si prende solo con una coppia naturale quando è congelato; tre
  rossi premio, tre neri bloccano; canasta pura 500, mista 300; chiusura 100 (200 in mano); partita a 5000.
- **Varianti**: classica internazionale (consigliata); a due giocatori; Samba (3 mazzi, scale); canasta moderna
  americana (regole molto diverse: non mescolarle).
- **Modalità**: S, L, O.
- **Dual-screen**: TV = combinazioni delle due coppie, pozzo, stato «congelato», punteggi. Telefono = mano (molte
  carte: serve una buona ordinazione). Informazione privata: sì, valore alto.
- **Banco**: no.
- **Criticità tecniche**: molte regole condizionali; mani grandi sul telefono; chiedere al compagno «posso chiudere?».
- **IP**: generico (nata in Uruguay negli anni '40). Il Burraco italiano è un discendente: scheda altrove.
- **Festività**: alto per un pubblico adulto/anziano.
- **Fonti**: https://www.pagat.com/rummy/canasta.html · https://en.wikipedia.org/wiki/Canasta
- **Stato**: PARZIALE (valori e soglie da ricopiare dalla fonte).

## A11. Bridge (contract)

- **Nome e alternativi**: Bridge, Contract Bridge; Rubber, Duplicate, Chicago. **Categoria**: prese con licita.
- **Descrizione**: due coppie; una licita fissa il contratto, poi il dichiarante gioca anche le carte del «morto».
- **Giocatori**: 4. **Materiali**: 52 carte. **Durata**: 6–8 min a mano; sessione 1–3 ore.
- **Complessità**: G 5 · M 3 (licita e punteggio sono precisi ma ben specificati) · AI 5 (licita con sistemi
  convenzionali e gioco della carta a informazione imperfetta).
- **Regole**: 13 carte a testa; licita a livelli 1–7 per seme o senza atout, con contro e surcontro; la coppia che
  vince la licita deve fare 6 + livello prese; il compagno del dichiarante scopre le carte; obbligo di rispondere al
  seme; punteggio con manche, zona, slam, penalità.
- **Varianti**: Rubber, Chicago (4 mani), Duplicate (punteggio per smazzata), MiniBridge (senza licita, per imparare).
- **Modalità**: S (difficile da fare bene), L, O.
- **Dual-screen**: TV = licita, morto, presa in corso, contratto, prese fatte. Telefono = mano, tabellina di licita;
  il dichiarante comanda anche il morto. Informazione privata: sì, valore alto. È il caso ideale del doppio schermo.
- **Banco/arbitro**: no; nel duplicato serve la gestione delle smazzate.
- **Criticità tecniche**: **AI**: è il punto debole; senza un compagno artificiale credibile il gioco non funziona
  in meno di quattro. Spiegazione delle convenzioni (alert). Leggi ufficiali lunghe.
- **IP**: nome generico. Il testo delle «Laws of Duplicate Bridge» è della WBF: citare, non copiare.
- **Festività**: basso per famiglie; alto per i circoli.
- **Fonti**: https://www.pagat.com/auctionwhist/bridge.html · https://www.worldbridge.org (non raggiunto: 403) ·
  https://www.figb.it (non raggiunto) · https://en.wikipedia.org/wiki/Contract_bridge
- **Stato**: PARZIALE. **Valutazione**: da rinviare; eventualmente cominciare dal MiniBridge.

## A12. Whist

- **Nome e alternativi**: Whist; Knock-out Whist, German Whist, Bid Whist, Solo Whist sono giochi diversi della
  stessa famiglia. **Categoria**: prese semplici a coppie.
- **Descrizione**: antenato del Bridge senza licita: l'ultima carta distribuita fissa l'atout.
- **Giocatori**: 4 in coppie. **Materiali**: 52 carte. **Durata**: 5 min a mano.
- **Complessità**: G 2 · M 1 · AI 3.
- **Regole**: 13 carte; atout dall'ultima carta del mazziere; obbligo di rispondere al seme; la coppia segna 1 punto
  per ogni presa oltre la sesta; partita a 5 (inglese) o 7 (americano).
- **Varianti**: onori; Knock-out Whist (a eliminazione, 2–7 giocatori, ottimo per famiglie); German Whist (a due).
- **Modalità**: S, L, O.
- **Dual-screen**: TV = presa, atout, prese fatte. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: nessuna; è la base riusabile per tutti i giochi di prese.
- **IP**: generico.
- **Festività**: medio (Knock-out Whist alto).
- **Fonti**: https://www.pagat.com/whist/whist.html · https://www.pagat.com/whist/german_whist.html ·
  https://en.wikipedia.org/wiki/Whist
- **Stato**: VERIFICATO.

## A13. Hearts

- **Nome e alternativi**: Hearts, Cuori; Black Lady, Black Maria; parente italiano: Peppa/Peppa scivolosa.
  **Categoria**: prese «a evitare».
- **Descrizione**: si cerca di non prendere cuori né la donna di picche.
- **Giocatori**: 4 (3–6 con aggiustamenti). **Materiali**: 52 carte. **Durata**: 20–40 min.
- **Complessità**: G 2 · M 2 · AI 3.
- **Regole**: 13 carte; passaggio di 3 carte (sinistra, destra, di fronte, nessuno, a rotazione); apre il 2 di fiori;
  obbligo di seme; nessun atout; ogni cuore 1 punto, donna di picche 13; chi prende tutto dà 26 agli altri
  («sparare alla luna»); la partita finisce quando qualcuno arriva a 100, vince chi ha meno.
- **Varianti**: cuori «da rompere» prima di aprirli; niente punti alla prima presa; fante di quadri −10 (Omnibus);
  Black Maria; soglia della partita.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = presa, punti presi, punteggi. Telefono = mano, scelta delle 3 carte da passare (scelta
  simultanea segreta). Informazione privata: sì, valore alto.
- **Banco**: no.
- **Criticità tecniche**: poche. Molto noto dalle versioni per computer.
- **IP**: nome generico (non usare titoli di prodotti software).
- **Festività**: medio–alto.
- **Fonti**: https://www.pagat.com/reverse/hearts.html · https://en.wikipedia.org/wiki/Hearts_(card_game)
- **Stato**: VERIFICATO.

## A14. Spades

- **Nome e alternativi**: Spades. **Categoria**: prese a coppie con dichiarazione.
- **Descrizione**: le picche sono sempre atout; ogni coppia dichiara quante prese farà.
- **Giocatori**: 4 in coppie (versioni individuali). **Materiali**: 52 carte. **Durata**: 30–45 min.
- **Complessità**: G 2 · M 2 · AI 3.
- **Regole**: 13 carte; dichiarazioni sommate per coppia; 10 punti per presa dichiarata se il contratto riesce,
  1 punto per ogni presa in più («bag»), 10 bag = −100; contratto fallito = −10 per presa dichiarata; «nil» (zero
  prese) ±100; picche non apribili finché non «rotte»; partita a 500.
- **Varianti**: blind nil; jolly come atout più alti; soglia 200/300/500; senza penalità per le bag.
- **Modalità**: S, L, O.
- **Dual-screen**: come A13 con dichiarazione dal telefono. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: nessuna di rilievo.
- **IP**: generico.
- **Festività**: basso in Italia (gioco soprattutto statunitense).
- **Fonti**: https://www.pagat.com/auctionwhist/spades.html · https://en.wikipedia.org/wiki/Spades_(card_game)
- **Stato**: VERIFICATO.

## A15. Oh Hell

- **Nome e alternativi**: Oh Hell, Oh Pshaw, Blackout, Nomination Whist, Contract Whist, Boerenbridge (Paesi Bassi),
  «Rikiki» (Ungheria). Alcuni nomi popolari sono volgari: scegliere un nome italiano neutro («Scommetti le prese»)
  dichiarando l'origine. **Categoria**: prese a previsione esatta.
- **Descrizione**: ognuno dichiara quante prese farà e segna solo se le fa esattamente.
- **Giocatori**: 3–7. **Materiali**: 52 carte. **Durata**: 30–45 min.
- **Complessità**: G 2 · M 2 · AI 3.
- **Regole**: mani di grandezza variabile (da 1 carta a salire, o a scendere e risalire); atout dalla carta girata;
  dichiarazioni a giro; regola dell'«uncino»: il totale delle dichiarazioni non può uguagliare le prese disponibili
  (l'ultimo ha un vincolo); punteggio tipico 10 + prese per chi indovina.
- **Varianti**: con o senza uncino; dichiarazioni simultanee; schemi di punteggio; sequenza delle mani.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = dichiarazioni, prese, atout. Telefono = mano e dichiarazione (anche simultanea, che sul
  telefono riesce meglio che al tavolo). Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: nessuna.
- **IP**: gioco tradizionale; **esistono giochi commerciali derivati con mazzi propri** (da non imitare nei nomi e
  nelle carte speciali).
- **Festività**: alto (numero di giocatori flessibile, regole in due minuti).
- **Fonti**: https://www.pagat.com/exact/ohhell.html · https://en.wikipedia.org/wiki/Oh_hell
- **Stato**: VERIFICATO; punteggio e sequenza sono varianti da scegliere.

## A16. Euchre

- **Nome e alternativi**: Euchre. **Categoria**: prese a coppie con mazzo corto.
- **Descrizione**: 5 carte a testa; la coppia che sceglie l'atout deve fare almeno 3 prese su 5.
- **Giocatori**: 4 in coppie. **Materiali**: 24 carte (9–asso); varianti a 32 o con jolly. **Durata**: 20–30 min.
- **Complessità**: G 3 (i «bower») · M 2 · AI 3.
- **Regole**: il fante di atout («right bower») è la carta più alta, il fante dell'altro seme dello stesso colore
  («left bower») la seconda e conta come atout; si accetta o si rifiuta la carta girata, poi si può nominare un
  altro seme; 1 punto per 3–4 prese, 2 per 5; «euchre» (meno di 3) = 2 agli avversari; da soli 4 punti con 5 prese;
  partita a 10.
- **Varianti**: «stick the dealer»; jolly («benny»); Euchre britannico; a 2, 3, 6 giocatori.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = presa, carta girata, atout, chi «va da solo». Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: il left bower cambia seme (attenzione nella validazione dell'obbligo di seme).
- **IP**: generico.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/euchre/ (indice della famiglia, non controllato) ·
  https://en.wikipedia.org/wiki/Euchre
- **Stato**: PARZIALE (URL esatto della pagina Pagat di Euchre non confermato in sessione).

## A17. Pinochle

- **Nome e alternativi**: Pinochle, Pinocle; parente del Bezique e del Binokel. **Categoria**: prese con
  combinazioni (famiglia «matrimonio»).
- **Descrizione**: mazzo doppio da 48 carte; si segnano combinazioni dichiarate e punti nelle prese.
- **Giocatori**: 4 in coppie; 3 nell'Auction Pinochle; 2. **Materiali**: 48 carte (due volte 9–asso). **Durata**: 45–60 min.
- **Complessità**: G 4 · M 3 · AI 4.
- **Regole**: ordine A, 10, K, Q, J, 9; asta per il diritto di nominare l'atout; si dichiarano le combinazioni
  (matrimoni, «pinochle» = donna di picche + fante di quadri, sequenze, quattro uguali); poi prese con obbligo di
  seme e di superare; la coppia che ha vinto l'asta deve raggiungere la dichiarazione.
- **Varianti**: mazzo singolo o doppio; conteggio dei punti «vecchio» o semplificato; passaggio di carte al compagno.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = asta, combinazioni dichiarate, prese. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: carte duplicate identiche (ordine di giocata come spareggio); molte tabelle.
- **IP**: generico.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/marriage/auction_pinochle.html · https://en.wikipedia.org/wiki/Pinochle
- **Stato**: PARZIALE (molte varianti regionali; tabelle da ricopiare).

## A18. Cribbage

- **Nome e alternativi**: Cribbage, Crib. **Categoria**: gioco di somme e combinazioni con segnapunti.
- **Descrizione**: si segnano punti per quindici, coppie e scale, giocando le carte a turno e poi contando le mani.
- **Giocatori**: 2 (3–4). **Materiali**: 52 carte, tavoletta segnapunti (virtuale). **Durata**: 20–30 min.
- **Complessità**: G 3 · M 3 (conteggio esatto) · AI 3.
- **Regole**: 6 carte a testa, 2 scartate nel «crib» del mazziere; carta girata; fase di gioco a somma fino a 31
  (punti per 15, 31, coppie, scale, ultima carta); poi conteggio di mani e crib con la carta girata (15 = 2, coppia
  = 2, scale, colore, fante del seme girato); vince chi arriva a 121.
- **Varianti**: a 5 carte; a 3–4 giocatori; «muggins» (rubare i punti non contati); partita a 61.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = tavoletta, carte giocate, conteggio animato. Telefono = mano, scelta degli scarti.
  Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: conteggio automatico contro conteggio manuale (il «muggins» richiede quello manuale).
- **IP**: generico.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/adders/cribbage.html · https://en.wikipedia.org/wiki/Cribbage
- **Stato**: VERIFICATO.

## A19. Crazy Eights (e Mau-Mau, Switch)

- **Nome e alternativi**: Crazy Eights, Eights, Otto pazzo; Mau-Mau (Germania, Austria), Switch (Regno Unito),
  Macao; in Italia è spesso chiamato con il nome del prodotto commerciale derivato, che **non va usato**.
  **Categoria**: scarto per seme o valore.
- **Descrizione**: ci si libera delle carte giocandone una dello stesso seme o valore di quella in cima.
- **Giocatori**: 2–7. **Materiali**: 52 carte (2 mazzi oltre 5 giocatori); Mau-Mau con 32. **Durata**: 5–10 min a mano.
- **Complessità**: G 1 · M 2 (effetti delle carte speciali) · AI 1.
- **Regole (Crazy Eights base)**: 5 carte a testa (7 in due, **da riconfermare**); si gioca una carta di pari seme o
  valore; gli 8 sono matti e chi li gioca nomina il seme; chi non può giocare pesca; vince chi finisce, gli altri
  pagano le carte in mano (8 = 50, figure 10).
- **Varianti (tradizionali, documentate da Pagat)**: carte speciali: 2 = pesca due (accumulabile), salta turno,
  inverti il giro; obbligo di annunciare l'ultima carta; pesca una sola carta o fino a poter giocare; **Mau-Mau**
  (7 = pesca due, 8 = salta, fante = matto); **Switch**.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = carta in cima, seme richiesto, numero di carte di ciascuno, verso del giro. Telefono = mano
  (carte giocabili evidenziate), scelta del seme. Informazione privata: sì, valore alto.
- **Banco**: no.
- **Criticità tecniche**: le regole di casa sono infinite: offrire **solo profili nominati e documentati** (Crazy
  Eights, Mau-Mau, Switch) anziché interruttori liberi; accumulo delle penalità.
- **IP**: Crazy Eights e Mau-Mau sono giochi tradizionali per mazzo normale. Il gioco commerciale del 1971 con mazzo
  dedicato è nato come derivato (ricerca del 03/12/2026: creato da Merle Robbins dopo una discussione sulle regole
  di Crazy Eights; marchio oggi di Mattel). **Non usare quel nome, i colori al posto dei semi, le carte «+4», né
  l'annuncio a voce tipico del prodotto**; usare il mazzo francese e i nomi tradizionali.
- **Festività**: alto (tutti lo sanno giocare in qualche forma).
- **Fonti**: https://www.pagat.com/eights/crazy8s.html · https://en.wikipedia.org/wiki/Crazy_Eights ·
  https://en.wikipedia.org/wiki/Mau-Mau_(card_game) · https://en.wikipedia.org/wiki/Uno_(card_game)
- **Stato**: VERIFICATO (tradizione e distinzione dal prodotto) · numeri della distribuzione PARZIALI.

## A20. Old Maid

- **Nome e alternativi**: Old Maid; in Italia **Uomo nero**, Asino; Schwarzer Peter (Germania), Vieux garçon
  (Francia). **Categoria**: scarto di coppie con carta «perdente».
- **Descrizione**: si scartano le coppie pescando alla cieca dal vicino; perde chi resta con la carta spaiata.
- **Giocatori**: 2–8. **Materiali**: 52 carte meno una donna (o un mazzo più una carta speciale). **Durata**: 5–10 min.
- **Complessità**: G 1 · M 1 · AI 1.
- **Regole**: distribuite tutte le carte, ognuno scarta le coppie; a turno si pesca una carta coperta dalla mano del
  vicino e si scartano le nuove coppie; chi resta con la carta spaiata perde.
- **Varianti**: quale carta resta spaiata (donna, fante di picche, jolly); coppie per valore o per valore e colore.
- **Modalità**: S (poco senso), L, O.
- **Dual-screen**: TV = numero di carte di ciascuno, coppie scartate, animazione della pesca. Telefono = mano; il
  vicino sceglie fra i dorsi sul proprio telefono; il proprietario può **riordinare le carte** per bluffare.
  Informazione privata: sì; il doppio schermo conserva il momento divertente della pesca.
- **Banco**: no.
- **Criticità tecniche**: nessuna.
- **IP**: generico; il nome inglese è datato e poco felice: in italiano «Uomo nero» o «Asino» sono tradizionali
  (valutare la sensibilità del nome). Non copiare mazzi illustrati commerciali.
- **Festività**: alto con bambini.
- **Fonti**: https://www.pagat.com/passing/oldmaid.html · https://en.wikipedia.org/wiki/Old_maid_(card_game)
- **Stato**: VERIFICATO.

## A21. Go Fish

- **Nome e alternativi**: Go Fish, Fish; parenti: Authors, Happy Families (Regno Unito), Quartetto / gioco delle
  famiglie. **Categoria**: richiesta di carte per formare quartetti.
- **Descrizione**: si chiedono carte agli altri per completare gruppi di quattro dello stesso valore.
- **Giocatori**: 2–6. **Materiali**: 52 carte. **Durata**: 10–15 min.
- **Complessità**: G 1 · M 1 · AI 2 (memoria delle richieste).
- **Regole**: 5 carte a testa (7 in due secondo alcune regole, **da riconfermare**); si chiede a un giocatore un
  valore che si possiede; se lo ha lo consegna e si continua, altrimenti si pesca; quattro uguali si calano; vince
  chi ha più quartetti.
- **Varianti**: si chiede il valore o la carta precisa; si continua se si pesca la carta chiesta; coppie invece di
  quartetti (per i più piccoli).
- **Modalità**: S, L, O.
- **Dual-screen**: TV = quartetti calati, tallone, cronaca delle richieste. Telefono = mano, scelta di giocatore e
  valore. Informazione privata: sì, valore alto.
- **Banco**: no.
- **Criticità tecniche**: nessuna.
- **IP**: generico; i mazzi illustrati «famiglie» sono opere dei rispettivi editori.
- **Festività**: alto con bambini.
- **Fonti**: https://www.pagat.com/quartet/gofish.html · https://en.wikipedia.org/wiki/Go_Fish
- **Stato**: VERIFICATO.

## A22. War

- **Nome e alternativi**: War, Guerra, Battaglia (Bataille). **Categoria**: confronto di carte, pura fortuna.
- **Descrizione**: ognuno gira una carta; la più alta prende tutto.
- **Giocatori**: 2 (3–4). **Materiali**: 52 carte. **Durata**: 10–30 min (imprevedibile, anche molto lunga).
- **Complessità**: G 1 · M 1 · AI non serve (nessuna decisione).
- **Regole**: mazzo diviso; si gira una carta a testa, la più alta vince entrambe; in caso di parità «guerra»: carte
  coperte più una scoperta che decide; vince chi prende tutte le carte.
- **Varianti**: 1 o 3 carte coperte in guerra; chi non ha carte per la guerra perde o gioca l'ultima; durata limitata.
- **Modalità**: L, O (S è guardare un'animazione).
- **Dual-screen**: TV = le carte girate. Telefono = un pulsante «gira». Informazione privata: no. **Valore basso**,
  ma è un buon gioco d'ingresso per bambini piccoli.
- **Banco**: no.
- **Criticità tecniche**: partite potenzialmente interminabili (offrire un limite di tempo come variante dichiarata).
- **IP**: generico.
- **Festività**: medio con bambini piccoli.
- **Fonti**: https://www.pagat.com/war/war.html · https://en.wikipedia.org/wiki/War_(card_game)
- **Stato**: VERIFICATO.

## A23. President / Presidente

- **Nome e alternativi**: President, Presidente; nomi popolari spesso volgari in molte lingue; Daifugō/Daihinmin
  (Giappone); parente del Big Two. **Categoria**: scalata (climbing).
- **Descrizione**: ci si libera delle carte giocando combinazioni sempre più alte; l'ordine d'arrivo assegna ruoli.
- **Giocatori**: 3–7 (meglio 4–6). **Materiali**: 52 carte (+ jolly facoltativi). **Durata**: 5 min a mano.
- **Complessità**: G 2 · M 2 · AI 2.
- **Regole**: ordine dal 3 (basso) al 2 (alto); chi apre gioca una carta o un gruppo di pari valore, gli altri
  devono superare con lo stesso numero di carte o passare; quando tutti passano, chi ha giocato per ultimo apre;
  il primo che finisce è Presidente, l'ultimo ha il ruolo più basso; nella mano dopo i ruoli bassi cedono le carte
  migliori ai ruoli alti, che ne restituiscono a scelta.
- **Varianti**: scale; «rivoluzione» con quattro uguali; jolly; chi passa può rientrare o no; carta di pari valore
  che fa saltare il turno. Usare nomi di ruolo neutri (Presidente, Vice, Cittadino, Ultimo).
- **Modalità**: S, L, O.
- **Dual-screen**: TV = ultima giocata, carte rimaste, ruoli, classifica. Telefono = mano, scambio segreto di carte
  fra ruoli. Informazione privata: sì, valore alto.
- **Banco**: no.
- **Criticità tecniche**: regole di casa numerose (stesso approccio dei profili nominati di A19).
- **IP**: tradizionale; esistono edizioni commerciali con mazzo proprio (non imitarle).
- **Festività**: alto fra amici e ragazzi.
- **Fonti**: https://www.pagat.com/climbing/president.html · https://en.wikipedia.org/wiki/President_(card_game)
- **Stato**: VERIFICATO.

## A24. Durak

- **Nome e alternativi**: Durak («lo sciocco»); Podkidnoy Durak, Perevodnoy Durak. **Categoria**: attacco e difesa
  (beating game).
- **Descrizione**: non c'è un vincitore ma un perdente: l'ultimo con carte in mano.
- **Giocatori**: 2–6. **Materiali**: 36 carte (6–asso). **Durata**: 10–20 min.
- **Complessità**: G 3 · M 3 · AI 3.
- **Regole**: 6 carte a testa, l'ultima del tallone fissa l'atout; l'attaccante gioca una carta, il difensore la
  batte con una più alta dello stesso seme o con un atout; gli attaccanti possono aggiungere carte dei valori già
  sul tavolo (fino a 6 o alle carte del difensore); se il difensore non batte tutto raccoglie e salta l'attacco;
  si ripesca fino a 6; chi resta con carte a tallone finito è il «durak».
- **Varianti**: Podkidnoy (base), Perevodnoy (il difensore può «passare» l'attacco con una carta di pari valore), a
  coppie, mazzo da 52.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = attacchi e difese sul tavolo, atout, tallone. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: turni non strettamente sequenziali (più attaccanti possono aggiungere): serve un
  protocollo chiaro di «aggiungo / ho finito».
- **IP**: generico.
- **Festività**: medio (poco noto in Italia ma molto giocato da comunità dell'Est Europa).
- **Fonti**: https://www.pagat.com/beating/podkidnoy_durak.html ·
  https://www.pagat.com/beating/perevodnoy_durak.html · https://en.wikipedia.org/wiki/Durak
- **Stato**: VERIFICATO.

## A25. Cheat / Dubito

- **Nome e alternativi**: Cheat, I Doubt It, **Dubito**; nome statunitense volgare da evitare. **Categoria**: bluff.
- **Descrizione**: si calano carte coperte dichiarandone il valore; chiunque può dubitare.
- **Giocatori**: 3–8. **Materiali**: 52 carte (2 mazzi con molti giocatori). **Durata**: 10–20 min.
- **Complessità**: G 1 · M 1 · AI 3 (bluffare in modo credibile).
- **Regole**: distribuite tutte le carte; a turno si calano coperte una o più carte dichiarando il valore dovuto
  (in sequenza: assi, due, tre…); chi dubita fa girare le carte: se la dichiarazione era falsa il bugiardo prende
  tutto il mucchio, altrimenti lo prende chi ha dubitato; vince chi finisce le carte.
- **Varianti**: valore libero, uguale o adiacente al precedente; numero massimo di carte; versione italiana del
  Dubito con mazzo da 40 (**da allineare al documento sui giochi italiani**).
- **Modalità**: L, O; S debole.
- **Dual-screen**: TV = mucchio coperto, dichiarazione, carte di ciascuno, rivelazione. Telefono = mano, scelta di
  carte e dichiarazione, pulsante «Dubito!». Informazione privata: sì, valore alto e molto scenico.
- **Banco**: no.
- **Criticità tecniche**: finestra di tempo per dubitare e gara fra più dubbiosi (vince il primo arrivato al server).
- **IP**: generico.
- **Festività**: alto.
- **Fonti**: https://www.pagat.com/beating/cheat.html · https://en.wikipedia.org/wiki/Cheat_(game)
- **Stato**: VERIFICATO.

## A26. Pig (carte) e Spoons

- **Nome e alternativi**: Pig, Donkey, Spoons («cucchiai»). Da non confondere con il Pig dei dadi (C24).
  **Categoria**: passaggio simultaneo e riflessi.
- **Descrizione**: si passano carte tutti insieme cercando quattro uguali; chi ci riesce fa un segnale e l'ultimo
  ad accorgersene perde.
- **Giocatori**: 3–13. **Materiali**: quattro carte uguali per giocatore. **Durata**: 2 min a mano.
- **Complessità**: G 1 · M 2 (simultaneità) · AI 1.
- **Regole**: 4 carte a testa; tutti passano una carta a sinistra nello stesso momento; chi ha quattro uguali tocca
  il naso (Pig) o prende un cucchiaio (Spoons); gli altri devono imitarlo; l'ultimo prende una lettera della parola.
- **Varianti**: Spoons con tallone che scorre; parola da completare.
- **Modalità**: L (O possibile ma perde il gesto fisico).
- **Dual-screen**: TV = stato e chi ha «toccato il naso». Telefono = mano, passaggio, pulsante del segnale.
  Informazione privata: sì. Il gesto fisico è sostituito da un tocco: **parte del divertimento si perde**.
- **Banco**: no.
- **Criticità tecniche**: **tempo reale e latenza**; equità del «chi è ultimo» (misurare sul server).
- **IP**: generico.
- **Festività**: alto dal vivo; in versione digitale da provare.
- **Fonti**: https://www.pagat.com/passing/pig.html · https://www.pagat.com/eights/spoons.html
- **Stato**: PARZIALE (adattamento digitale da provare con persone).

## A27. Snap e Slapjack

- **Nome e alternativi**: Snap; Slapjack; Egyptian Ratscrew (nome popolare). **Categoria**: riflessi.
- **Descrizione**: si girano carte a turno e si reagisce per primi a una coppia (Snap) o a un fante (Slapjack).
- **Giocatori**: 2–6. **Materiali**: 52 carte. **Durata**: 5–10 min.
- **Complessità**: G 1 · M 2 (arbitraggio dei tempi) · AI 1 (tempo di reazione simulato).
- **Regole**: mazzo diviso; a turno si gira una carta al centro; Snap: quando due carte consecutive hanno lo stesso
  valore il primo che chiama prende il mucchio; Slapjack: si «schiaccia» il fante; errore = penalità.
- **Varianti**: mucchi individuali (Snap classico) o centrale; combinazioni aggiuntive (sandwich) dell'Egyptian
  Ratscrew.
- **Modalità**: L soprattutto.
- **Dual-screen**: TV = mucchio. Telefono = pulsante grande. Informazione privata: no.
- **Banco/arbitro**: l'arbitro è il server (chi ha toccato per primo).
- **Criticità tecniche**: **latenza di rete e della TV** (i televisori ritardano l'immagine di decine di
  millisecondi, in modo diverso da casa a casa): l'equità non è garantita. Possibile compensazione misurando il
  tempo di reazione sul telefono a partire dall'istante in cui il telefono stesso mostra la carta.
- **IP**: generico.
- **Festività**: alto con bambini, se la tecnica regge.
- **Fonti**: https://www.pagat.com/war/slapjack.html · https://www.pagat.com/war/egyptrat.html ·
  https://en.wikipedia.org/wiki/Snap_(card_game)
- **Stato**: PARZIALE (pagina Pagat specifica di Snap non individuata; fattibilità tecnica da misurare).

## A28. Speed / Spit

- **Nome e alternativi**: Spit, Speed, Slam. **Categoria**: scarto in tempo reale a due.
- **Descrizione**: i due giocano contemporaneamente, senza turni, carte adiacenti a quelle dei due mucchi centrali.
- **Giocatori**: 2. **Materiali**: 52 carte. **Durata**: 5 min.
- **Complessità**: G 2 · M 3 (concorrenza) · AI 2.
- **Regole (Speed)**: 5 carte in mano, tallone personale, due mucchi centrali; si gioca una carta di valore
  immediatamente superiore o inferiore a quella in cima; si ripesca fino a 5; se nessuno può giocare si girano
  nuove carte centrali; vince chi finisce. Spit ha in più una disposizione di cinque pile a testa.
- **Varianti**: Spit classico, Speed, California Speed.
- **Modalità**: L, O (con riserva).
- **Dual-screen**: TV = mucchi centrali. Telefono = mano. Informazione privata: debole.
- **Banco**: no; server come arbitro.
- **Criticità tecniche**: **tempo reale puro**: due mosse quasi simultanee sullo stesso mucchio vanno ordinate dal
  server; la latenza decide il vincitore; guardare TV e telefono insieme a velocità è scomodo.
- **IP**: generico.
- **Festività**: medio.
- **Fonti**: https://www.pagat.com/patience/spit.html · https://www.pagat.com/patience/california_speed.html
- **Stato**: PARZIALE (fattibilità tecnica da misurare).

## A29. Belote

- **Nome e alternativi**: Belote; Coinche / Contrée (con asta); parente di Klaverjassen e Jass. **Categoria**: prese
  a coppie (famiglia Jass).
- **Descrizione**: gioco nazionale francese: 32 carte, in atout fante e 9 sono le carte più alte.
- **Giocatori**: 4 in coppie (versioni a 2 e 3). **Materiali**: 32 carte. **Durata**: 30–45 min.
- **Complessità**: G 3 · M 3 · AI 3.
- **Regole**: 5 carte, si gira una carta proposta come atout in due giri di parola, poi altre 3 (8 in tutto); in
  atout: fante 20, 9 14, asso 11, dieci 10, re 4, donna 3; fuori atout asso 11, dieci 10, re 4, donna 3, fante 2;
  ultima presa 10 (totale 162); obbligo di seme, di tagliare e di surtagliare con eccezioni per il compagno;
  «belote-rebelote» (re e donna di atout) 20; la coppia che ha preso deve fare più punti dell'altra.
- **Varianti**: con o senza annunci (terze, cinquantine, quattro uguali); Coinche/Contrée con asta e contro; «tout
  atout» e «sans atout».
- **Modalità**: S, L, O.
- **Dual-screen**: TV = presa, atout, chi ha preso, punti. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: regole sull'obbligo di surtagliare e sul compagno «maestro».
- **IP**: generico.
- **Festività**: basso in Italia; alto per utenti francesi.
- **Fonti**: https://www.pagat.com/jass/belote.html · https://www.pagat.com/jass/coinche.html ·
  https://en.wikipedia.org/wiki/Belote
- **Stato**: PARZIALE.

## A30. Skat

- **Nome e alternativi**: Skat. **Categoria**: prese a tre con asta.
- **Descrizione**: gioco nazionale tedesco: un solista contro due difensori, 32 carte, i fanti sono atout fissi.
- **Giocatori**: 3 (4 con il mazziere che riposa). **Materiali**: 32 carte. **Durata**: 5 min a mano; serata lunga.
- **Complessità**: G 5 (asta a valori calcolati) · M 4 · AI 4.
- **Regole**: 10 carte a testa e 2 nello «skat»; asta sul valore del gioco (moltiplicatori per fanti consecutivi,
  mano, schneider, schwarz × valore del seme); il solista sceglie gioco a seme, Grand (solo i fanti sono atout) o
  Null (non fare prese); 120 punti di carte, servono 61.
- **Varianti**: regolamento internazionale (consigliato, unico); Ramsch e Bock sono regole di casa.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = asta, presa, gioco dichiarato. Telefono = mano, skat. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: calcolo del valore del gioco e delle dichiarazioni superate («überreizt»).
- **IP**: generico; il testo dell'ordinamento internazionale è delle federazioni (DSkV/ISPA): riscrivere.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/schafkopf/skat.html · https://en.wikipedia.org/wiki/Skat_(card_game)
- **Stato**: PARZIALE.

## A31. Tarot francese

- **Nome e alternativi**: Tarot, Jeu de tarot. (I tarocchi italiani, come il Tarocchino bolognese, sono altri
  giochi.) **Categoria**: prese con tarocchi.
- **Descrizione**: 78 carte; un dichiarante contro gli altri deve raggiungere un punteggio che dipende da quanti
  «bouts» possiede.
- **Giocatori**: 4 (3 o 5). **Materiali**: mazzo di tarocchi da gioco da 78 carte (21 trionfi, Excuse, 56 carte).
  **Durata**: 10 min a mano.
- **Complessità**: G 4 · M 4 · AI 4.
- **Regole**: in 4, 18 carte a testa e 6 al «chien»; dichiarazioni crescenti (prise, garde, garde sans, garde
  contre); i tre bouts sono il 21, l'1 e l'Excuse; obiettivo 56, 51, 41 o 36 punti con 0, 1, 2 o 3 bouts; obbligo di
  seme e di salire in atout; premi (poignée, petit au bout, chelem).
- **Varianti**: a 3 e a 5 giocatori (con chiamata del re); regolamento della federazione francese come riferimento.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = presa, chien (quando è pubblico), contratto. Telefono = mano (18 carte: serve una buona
  ordinazione). Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: **serve la grafica di un mazzo intero di 78 carte**; conteggio a mezze unità; Excuse.
- **IP**: gioco tradizionale; il disegno dei mazzi «Tarot nouveau» moderni è degli editori: mazzo originale.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/tarot/frtarot.html · https://en.wikipedia.org/wiki/French_Tarot
- **Stato**: PARZIALE.

## A32. Mus

- **Nome e alternativi**: Mus. **Categoria**: puntata a coppie (vying) con segnali.
- **Descrizione**: gioco basco-spagnolo: quattro «lances» di puntata per mano e segnali convenzionali fra compagni.
- **Giocatori**: 4 in coppie. **Materiali**: mazzo spagnolo da 40 carte, sassolini segnapunti. **Durata**: 30–60 min.
- **Complessità**: G 4 · M 3 · AI 4 (bluff e coppia).
- **Regole**: 4 carte; fase di «mus» (scarto e cambio se tutti sono d'accordo); quattro puntate in ordine: Grande,
  Chica, Pares, Juego (o Punto se nessuno ha 31); «envido» e rilanci, «órdago» per tutta la partita; nella forma
  più diffusa i 3 valgono come re e i 2 come assi; partita a 30 o 40 punti, al meglio di più giochi.
- **Varianti**: a 4 re o a 8 re; soglia 30/40; segnali ammessi (elenco convenzionale).
- **Modalità**: L, O; S debole.
- **Dual-screen**: TV = puntate, sassolini. Telefono = mano. Informazione privata: sì. **I segnali con il viso fra
  compagni sono parte delle regole**: in presenza funzionano dal vivo; online si perdono (o vanno sostituiti da un
  canale di segnali, che sarebbe un'aggiunta da valutare rispetto alla regola «non inventare»).
- **Banco**: no.
- **Criticità tecniche**: mazzo spagnolo da disegnare; sequenza di puntate differite e risolte a fine mano.
- **IP**: generico.
- **Festività**: basso in Italia; alto per utenti spagnoli.
- **Fonti**: https://www.pagat.com/vying/mus.html · https://en.wikipedia.org/wiki/Mus_(card_game)
- **Stato**: PARZIALE.

## A33. Tute

- **Nome e alternativi**: Tute. **Categoria**: prese con «canti» (famiglia matrimonio); parente della Briscola.
- **Descrizione**: gioco spagnolo: stessi valori della Briscola, in più i canti di re e cavallo e l'obbligo di seme.
- **Giocatori**: 2–4. **Materiali**: mazzo spagnolo da 40. **Durata**: 20–30 min.
- **Complessità**: G 3 · M 3 · AI 3.
- **Regole**: asso 11, tre 10, re 4, cavallo 3, fante 2; canto di re e cavallo dello stesso seme 20 (40 in atout);
  quattro re o quattro cavalli = «tute» e vittoria immediata; ultima presa 10; obbligo di seme e di superare
  (sempre o a tallone finito secondo la variante).
- **Varianti**: Tute a due (habanero), a coppie, subastado (con asta), arrastrado, cabrón.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = presa, atout, canti. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: molte varianti con nome: sceglierne due.
- **IP**: generico.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/marriage/tute.html · https://en.wikipedia.org/wiki/Tute
- **Stato**: PARZIALE.

## A34. Klaverjassen

- **Nome e alternativi**: Klaverjassen, Klaverjas. **Categoria**: prese a coppie (famiglia Jass).
- **Descrizione**: gioco nazionale olandese, molto simile alla Belote, con premi «roem» per le combinazioni in presa.
- **Giocatori**: 4 in coppie. **Materiali**: 32 carte. **Durata**: 45 min (16 mani).
- **Complessità**: G 3 · M 3 · AI 3.
- **Regole**: 8 carte; valori come nella Belote (fante di atout 20, nove 14), 162 punti con l'ultima presa; «roem»
  per sequenze e quattro uguali nella presa, «stuk» (re e donna di atout) 20; chi sceglie l'atout deve fare più
  della metà, altrimenti è «nat» e tutti i punti vanno agli avversari; cappotto («pit») 100.
- **Varianti**: regole di **Amsterdam** e di **Rotterdam** (diverso obbligo di tagliare quando il compagno è
  maestro); atout scelto o obbligato.
- **Modalità**: S, L, O.
- **Dual-screen**: come A29.
- **Banco**: no.
- **Criticità tecniche**: riconoscimento del roem nella presa.
- **IP**: generico.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/jass/klaverjassen.html · https://en.wikipedia.org/wiki/Klaverjas
- **Stato**: PARZIALE.

## A35. Schnapsen / Sessantasei

- **Nome e alternativi**: Schnapsen (Austria), Sechsundsechzig / Sixty-six / Sessantasei. **Categoria**: prese a
  due con matrimoni.
- **Descrizione**: duello rapido: il primo che dichiara correttamente di avere 66 punti vince la mano.
- **Giocatori**: 2. **Materiali**: 20 carte (Schnapsen) o 24 (Sessantasei). **Durata**: 15–20 min.
- **Complessità**: G 3 · M 2 · AI 3 (molto studiato, AI forte realizzabile).
- **Regole**: 5 carte a testa (6 nel Sessantasei); asso 11, dieci 10, re 4, donna 3, fante 2; finché c'è il tallone
  non c'è obbligo di seme; matrimonio 20 (40 in atout); scambio del fante di atout con la carta girata; si può
  «chiudere» il tallone, da lì obbligo di seme e di presa; punti partita 1–3 secondo i punti dell'avversario;
  si gioca a 7 punti partita.
- **Varianti**: Schnapsen (20 carte) o Sessantasei (24 carte); Bauernschnapsen a 4.
- **Modalità**: S, O; L a due.
- **Dual-screen**: TV = presa, atout, tallone. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: il giocatore deve **ricordare** i propri punti (la regola vieta di ricontare le prese):
  decidere se mostrare o no il contatore (variante «con aiuto»).
- **IP**: generico.
- **Festività**: basso in Italia (noto in Alto Adige).
- **Fonti**: https://www.pagat.com/marriage/schnaps.html · https://www.pagat.com/marriage/66.html ·
  https://en.wikipedia.org/wiki/Schnapsen
- **Stato**: VERIFICATO.

## A36. Beggar-my-neighbour / Straccia camicia

- **Nome e alternativi**: Beggar-my-neighbour, Strip Jack Naked; in Italia **Straccia camicia**, Cavacamisa,
  Pelagallina. **Categoria**: fortuna pura.
- **Descrizione**: si gira una carta a testa; le carte «di pagamento» obbligano l'avversario a pagarne alcune.
- **Giocatori**: 2 (fino a 6). **Materiali**: 52 carte; in Italia mazzo da 40. **Durata**: 10–20 min, imprevedibile.
- **Complessità**: G 1 · M 1 · AI non serve.
- **Regole (inglese)**: asso chiede 4 carte, re 3, donna 2, fante 1; se nel pagamento esce un'altra carta di
  pagamento l'obbligo passa all'altro; chi completa il pagamento senza figure cede il mucchio. Nella versione
  italiana pagano asso, due e tre (1, 2 e 3 carte): **da confermare su fonte italiana**.
- **Varianti**: inglese (52 carte) / italiana (40 carte).
- **Modalità**: L, O.
- **Dual-screen**: TV = tutto. Telefono = pulsante «gira». Informazione privata: no. Valore basso.
- **Banco**: no.
- **Criticità tecniche**: durata non limitata.
- **IP**: generico.
- **Festività**: medio con bambini.
- **Fonti**: https://www.pagat.com/war/beggar_my_neighbour.html ·
  https://en.wikipedia.org/wiki/Beggar-my-neighbour · https://it.wikipedia.org/wiki/Straccia_camicia
- **Stato**: PARZIALE.

## A37. Trentuno (Thirty-one, Scat)

- **Nome e alternativi**: Thirty-one, Scat, Blitz, Schwimmen (Germania), Trentuno. **Categoria**: pesca e scarta a
  tre carte.
- **Descrizione**: con tre carte si cerca il totale più alto nello stesso seme, al massimo 31.
- **Giocatori**: 2–9. **Materiali**: 52 carte (32 nello Schwimmen), tre «vite» a testa. **Durata**: 15–20 min.
- **Complessità**: G 1 · M 1 · AI 2.
- **Regole**: 3 carte a testa; asso 11, figure 10; a turno si pesca dal tallone o dagli scarti e si scarta; si può
  «bussare»: gli altri hanno un ultimo turno, poi chi ha il totale più basso perde una vita; 31 esatto si mostra
  subito e tutti gli altri perdono una vita.
- **Varianti**: tre carte uguali = 30 e mezzo; Schwimmen con tre carte scoperte al centro da scambiare.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = scarti, vite, chi ha bussato. Telefono = le tre carte. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: nessuna.
- **IP**: generico.
- **Festività**: alto (semplice, a eliminazione, molti giocatori).
- **Fonti**: https://www.pagat.com/draw/scat.html · https://www.pagat.com/banking/31.html ·
  https://en.wikipedia.org/wiki/Thirty-one_(card_game)
- **Stato**: VERIFICATO.

## A38. Sevens (Sette, Domino di carte)

- **Nome e alternativi**: Sevens, Fan Tan, Parliament, Domino (carte). **Categoria**: disposizione in tavola (stops).
- **Descrizione**: si costruiscono sul tavolo le quattro file dei semi a partire dai 7, verso l'alto e verso il basso.
- **Giocatori**: 3–8. **Materiali**: 52 carte. **Durata**: 10–15 min.
- **Complessità**: G 1 · M 1 · AI 2.
- **Regole**: distribuite tutte le carte; apre il 7 di quadri; a turno si gioca un 7 o una carta adiacente a una
  già in tavola nello stesso seme; chi non può passa (non si può passare potendo giocare); vince chi finisce.
- **Varianti**: passaggio volontario limitato a 3 volte; gettoni di penalità per chi passa.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = le quattro file. Telefono = mano con le carte giocabili evidenziate. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: nessuna.
- **IP**: generico.
- **Festività**: alto con bambini e famiglie.
- **Fonti**: https://www.pagat.com/layout/sevens.html · https://en.wikipedia.org/wiki/Sevens_(card_game)
- **Stato**: VERIFICATO.

## A39. Shithead / Palace

- **Nome e alternativi**: nome inglese volgare; nomi neutri: Palace, Karma, Shed. **Categoria**: scarto (beating).
- **Descrizione**: senza vincitore: perde l'ultimo che resta con carte, dopo aver giocato mano, carte scoperte e
  carte coperte.
- **Giocatori**: 2–6. **Materiali**: 52 carte. **Durata**: 10–20 min.
- **Complessità**: G 2 · M 2 · AI 2.
- **Regole**: 3 carte coperte, 3 scoperte sopra e 3 in mano; si gioca una carta di valore uguale o superiore a
  quella in cima, altrimenti si raccoglie il mucchio; alcune carte hanno effetti (tipicamente il 2 azzera, il 10
  «brucia» il mucchio, quattro uguali bruciano); finita la mano si giocano le scoperte e poi le coperte alla cieca.
- **Varianti**: le carte speciali variano molto: **non esiste uno standard unico**; Pagat documenta la forma base.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = mucchio, carte scoperte e coperte di ciascuno. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: scegliere un profilo di regole documentato.
- **IP**: tradizionale recente; il nome va sostituito con uno neutro.
- **Festività**: alto fra giovani.
- **Fonti**: https://www.pagat.com/beating/shithead.html · https://en.wikipedia.org/wiki/Shithead_(card_game)
- **Stato**: PARZIALE.

## A40. Big Two

- **Nome e alternativi**: Big Two, Deuces, Dà Lǎo Èr, Choh Dai Di. **Categoria**: scalata.
- **Descrizione**: gioco di scalata molto diffuso in Asia: singole, coppie, tris e combinazioni di poker da 5 carte.
- **Giocatori**: 4 (2–3). **Materiali**: 52 carte. **Durata**: 5 min a mano.
- **Complessità**: G 3 · M 3 · AI 3.
- **Regole**: 13 carte; ordine dal 3 al 2; i semi hanno un ordine (quadri, fiori, cuori, picche dal basso); apre il
  3 di quadri; si supera con lo stesso tipo di combinazione; chi finisce vince, gli altri pagano per carta rimasta.
- **Varianti**: ordine dei semi regionale; combinazioni ammesse; penalità raddoppiate.
- **Modalità**: S, L, O.
- **Dual-screen**: come A23. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: selezione di combinazioni da 5 carte sul telefono.
- **IP**: generico.
- **Festività**: basso in Italia.
- **Fonti**: https://www.pagat.com/climbing/bigtwo.html · https://en.wikipedia.org/wiki/Big_two
- **Stato**: PARZIALE.

## A41. Casino (Cassino)

- **Nome e alternativi**: Casino, Cassino; Royal Casino. Parente anglosassone della Scopa. **Categoria**: pesca dal
  tavolo (fishing).
- **Descrizione**: si prendono carte dal tavolo per valore uguale o per somma, con la possibilità di «costruire».
- **Giocatori**: 2–4. **Materiali**: 52 carte. **Durata**: 15–20 min.
- **Complessità**: G 3 (le costruzioni) · M 3 · AI 3.
- **Regole**: 4 carte a testa e 4 in tavola; presa per pari valore o somma; «build»: si combinano carte annunciando
  il valore da prendere al turno successivo; punti: più carte 3, più picche 1, 10 di quadri 2, 2 di picche 1, ogni
  asso 1; scope 1 se concordate.
- **Varianti**: Royal Casino (le figure valgono 11–13); con o senza scope; partita a 11 o a 21.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = tavolo e costruzioni. Telefono = mano. Informazione privata: sì.
- **Banco**: no.
- **Criticità tecniche**: interfaccia delle costruzioni multiple.
- **IP**: generico.
- **Festività**: basso (in Italia la Scopa occupa lo stesso posto).
- **Fonti**: https://www.pagat.com/fishing/casino.html · https://en.wikipedia.org/wiki/Cassino_(card_game)
- **Stato**: PARZIALE.

## A42. Golf (gioco di carte)

- **Nome e alternativi**: Golf, Polish Polka, Turtle; a 4, 6 o 9 carte. Da non confondere con il solitario Golf (B6).
  **Categoria**: pesca e sostituisci con carte coperte.
- **Descrizione**: ognuno ha una griglia di carte coperte e cerca il totale più basso sostituendole.
- **Giocatori**: 2–6. **Materiali**: 52 carte (2 mazzi oltre 4 giocatori). **Durata**: 30 min (9 «buche»).
- **Complessità**: G 1 · M 2 · AI 2.
- **Regole (4 carte)**: griglia 2×2 coperta, si guardano una volta le due carte vicine a sé; a turno si pesca dal
  tallone o dagli scarti e si sostituisce una carta della griglia oppure si scarta; chi «bussa» dà un ultimo giro;
  vince il totale più basso dopo 9 mani.
- **Varianti**: 4, 6 o 9 carte; valore di re, jolly e coppie in colonna (variano: **scegliere un profilo dalla fonte**).
- **Modalità**: S, L, O.
- **Dual-screen**: TV = griglie di tutti (dorsi e carte scoperte), scarti. Telefono = le proprie carte sbirciate.
  Informazione privata: sì (parziale e di memoria); il telefono non deve «ricordare al posto del giocatore» se si
  vuole rispettare lo spirito del gioco (variante con aiuto).
- **Banco**: no.
- **Criticità tecniche**: nessuna.
- **IP**: gioco tradizionale; esistono **prodotti commerciali derivati con mazzi propri**: non imitarli.
- **Festività**: alto in famiglia.
- **Fonti**: https://www.pagat.com/draw/golf.html · https://en.wikipedia.org/wiki/Golf_(card_game)
- **Stato**: PARZIALE.

## A43. Memory / Concentration

- **Nome e alternativi**: Concentration, Pairs, Pelmanism; «Memory» è usato in italiano come nome comune ma **è un
  marchio di un editore tedesco di giochi (DA VERIFICARE SU REGISTRO)**: preferire «Coppie» o «Memoria».
  **Categoria**: memoria.
- **Descrizione**: carte coperte in tavola; si girano due carte per volta cercando le coppie.
- **Giocatori**: 1–6. **Materiali**: 52 carte o un sottoinsieme. **Durata**: 10 min.
- **Complessità**: G 1 · M 1 · AI 2 (memoria imperfetta regolabile).
- **Regole**: a turno si girano due carte; se formano una coppia si tengono e si rigioca; altrimenti si ricoprono;
  vince chi ha più coppie.
- **Varianti**: coppie per valore o per valore e colore; numero di carte.
- **Modalità**: S, L, O.
- **Dual-screen**: TV = la griglia. Telefono = puntatore sulla griglia. Informazione privata: no. Valore basso ma
  gioco adatto ai più piccoli.
- **Banco**: no.
- **Criticità tecniche**: leggibilità di molte carte sulla TV da lontano.
- **IP**: meccanica tradizionale; **nome da verificare** come detto.
- **Festività**: alto con bambini.
- **Fonti**: https://en.wikipedia.org/wiki/Concentration_(card_game)
- **Stato**: DA VERIFICARE (il nome).

### Altri giochi di carte individuati e non schedati

Presenti nell'indice di Pagat e candidati a ricerche successive: Piquet, Bezique, Écarté, Truco, Sueca, Kaluki,
Conquian, Contract Rummy / Liverpool, Hand and Foot, Samba, Michigan / Newmarket, Kings Corners, Nerts (tempo reale),
Barbu e Trex (compendi), Tarneeb, Jass svizzero, Doppelkopf, Seep, Basra, Brag, 500, Pitch. Fonte:
https://www.pagat.com/alpha.html

