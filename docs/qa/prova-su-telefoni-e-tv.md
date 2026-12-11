# Prova su telefoni e TV veri · la lista per l'utente (L2 e L4)

Scritta l'11/12/2026. Finora Desco è stato provato solo nel browser di prova (Chromium su un computer): nessuna
riga qui sotto è stata verificata su un dispositivo vero. Serve una mezz'ora, due telefoni (meglio se uno è un
iPhone), la TV e la stessa rete Wi‑Fi. Per ogni riga basta scrivere «va» o che cosa succede; le schermate aiutano.

Indirizzo: `simulatorhub.s-porcelli.workers.dev`

## 0. Il sito è quello nuovo (1 minuto)

- [ ] In fondo a una partita di Briscola contro il computer compare la coppa sopra il risultato (passo 66).
- [ ] «Come funziona» › «Altro» mostra le voci «Informativa sui dati» e «Termini».

Se mancano, il sito non si è aggiornato: dirlo a un agente (il problema è nella bacheca, `Il sito non si aggiorna`).

## 1. Da soli sul telefono (5 minuti, su ogni telefono)

- [ ] La pagina d'inizio entra nello schermo senza scorrere di lato.
- [ ] «Gioca» › Briscola › «Contro il computer»: le carte si trascinano sul tavolo con il dito, senza scatti.
- [ ] La carta si può giocare anche con due tocchi (tocco, poi tocco sul tavolo).
- [ ] I suoni si sentono; con il telefono in silenzioso non suona niente.
- [ ] A fine partita: coppa, punti, «Controlla la partita» apre il foglio con le tre spunte.
- [ ] «Fai un giro di prova» nelle regole di un gioco parte e si chiude.
- [ ] Chiudi il browser e riaprilo: nome e animale sono ancora lì.

**DA VERIFICARE SU IPHONE** (Safari): tutte le righe sopra, e in più Burraco e Scala 40 (tante carte in mano:
si leggono? si trascinano?), la barra di Safari non copre i tasti in basso, il telefono non si spegne durante la partita.

## 2. Due telefoni, senza TV (5 minuti)

- [ ] Sul primo telefono: «Gioca» › Scopa › «Con gli amici». Compare il codice di cinque lettere e il QR.
- [ ] Il secondo telefono entra con il QR; poi di nuovo con «Hai un codice?».
- [ ] Ognuno vede solo le sue carte. Il turno si capisce.
- [ ] Blocca lo schermo del secondo telefono per un minuto e riaprilo: rientra al suo posto da solo.
- [ ] Spegni il Wi‑Fi del secondo telefono a metà partita e riaccendilo: rientra.
- [ ] Una reazione (la faccina) arriva sull'altro telefono.

## 3. Con la TV (10 minuti)

Ci sono tre strade. Provarle nell'ordine: la prima che funziona è quella buona per quella TV.

| Strada | Come | Che cosa aspettarsi |
|---|---|---|
| A. Il browser della TV | Sulla TV apri il browser, scrivi l'indirizzo, «Usa questo schermo come TV» | La TV mostra il codice e il QR; i telefoni entrano |
| B. Chromecast o Google TV | Sul telefono Android con Chrome: «Gioca» › il gioco › «Con gli amici», poi nel salotto «Collega la TV» | La TV apre il tavolo, il telefono tiene le carte |
| C. Schermo duplicato | iPhone: Centro di Controllo › Duplica schermo. Android: Impostazioni rapide › Trasmetti. Poi «Usa questo schermo come tavolo» | La TV mostra lo schermo del telefono, che fa da tavolo; si gioca dagli altri telefoni |

Per ogni strada:

- [ ] La TV arriva al tavolo (se no: dove si ferma? che cosa scrive?).
- [ ] Da tre metri si leggono nomi, punti e carte.
- [ ] Niente è tagliato ai bordi dello schermo.
- [ ] Le carte si muovono senza scatti; se scattano, dirlo .
- [ ] Una partita intera di Briscola in due e una di Tombola arrivano alla fine con la classifica.
- [ ] Sulla TV non compare mai una carta in mano a un giocatore.

**TV Samsung UE32J6300 (2015)**: il suo browser è vecchio e la strada A può non partire. Se non parte, scrivere
che cosa si vede (pagina bianca, errore, pagina a metà). Il piano B è l'app in `apps/tv-samsung` (serve un computer
con Tizen Studio: `apps/tv-samsung/LEGGIMI.md`), anche lei mai provata su una TV vera.

## 4. Tanti giocatori (quando capita)

- [ ] Sette e mezzo o Cucù con sei o più telefoni: sul telefono piccolo nessun tasto esce dallo schermo.
- [ ] Scopa in quattro senza TV su un telefono piccolo: il tavolo oggi non entra tutto (problema noto, in attesa
  di una scelta di disegno).

## Dove scrivere i risultati

A un agente, a parole: li riporta nella bacheca come risposta alla richiesta «Prova sulla TV Samsung UE32J6300 e
sui telefoni veri».
