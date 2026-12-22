# Verifica indipendente della logica dei giochi di Natale (22/12/2026)

Chi ha fatto la verifica non ha scritto il codice. Si sono usate le regole vere (`games/<id>/rules.js`) e il tavolo vero
(`services/table/src/table.js`), con semi fissi, tutti i posti dal minimo al massimo (nelle prove con il tavolo al più 12)
e tutti i valori di tutte le opzioni. File letti: `table.js` delle 10:35, regole tra le 9:51 e le 10:21, Sette e mezzo delle 10:02 (non è
cambiato fino alla fine delle prove).

**In breve**: nessuna perdita di segreti e nessun errore di regole, punti, vite o gettoni. I difetti trovati sono tutti nei
tempi del tavolo: due P1 da correggere prima di pubblicare, cinque P2, sei note P3.

## 1. Che cosa è stato eseguito

| Controllo | Numeri | Esito |
|---|---|---|
| Privacy: per ogni telefono e per la TV si cambia nello stato un segreto che chi guarda non può sapere; il messaggio di `stateFor` deve restare identico | 11 giochi, 777 partite, 81.383 stati, 457.894 viste, più 30 partite rifatte alla fine sul Sette e mezzo e 30 sulla Tombola | 0 perdite. Con una perdita messa apposta lo strumento la trova in tutti gli 11 giochi |
| Regole con un arbitro scritto dai documenti | circa 26.500 partite, comprese quelle rifatte alla fine: 4.055 di Sette e mezzo (533.821 mosse) e 1.280 di Cucù (511.229) | 0 difetti, tutte le opzioni coperte, nessuna partita senza fine, nessuno stato senza mosse |
| Mosse non valide mandate al tavolo (inventate, fuori turno, `daSe`, `tavolo`, mosse automatiche, chiavi come `__proto__`, valori nulli) | 237.240 tentativi | 0 accettate per errore, 0 eccezioni, 0 cambi dopo un rifiuto |
| Cucù con il Morto: `conferma`, `giudica`, `decidi`, `scade` e vite da chi non è autorizzato | 273 partite, 796.552 tentativi, 1.188 vite cedute | 0 accettate, vite sempre conservate |
| Collegamenti: scollegarsi, tornare con la stessa chiave, lasciare, capotavola via, tutti scollegati, sostituto, «calmo», tempo 30 s | 13.820 partite | 0 blocchi, ognuno ritrova il suo posto |
| Tutti collegati e nessuno tocca niente | 13.811 partite | si fermano Cucù, Mimi, «Nomi, cose, città» e Quiz (§2, D6, e §3) |
| Partite cominciate con il tavolo e le regole pubblicate e continuate con quelle nuove | 9.987 partite salvate | 0 errori; Mercante e Sette e mezzo si fermano (§2, D1) |
| `feste.mjs` aggiornato, 400 partite a gioco (Tombola, Oca, Quiz, Nomi cose città, Mimi) | 6.000 partite, 901.961 mosse, 744.633 mosse vietate rifiutate | 0 difetti |
| `prese-a-turno.mjs` aggiornato, 150 partite per politica (Sette e mezzo, Mercante) | 900 partite, 239.357 mosse, 164.441 mosse vietate rifiutate | 0 difetti |
| `pesca-e-scarto.mjs` aggiornato (Asino, Cucù 100 partite per configurazione, Trentuno 60) | 3.340 partite | 0 difetti |

La regola E1 della Tombola è quella scritta nella guida (`games/guide.js`: «una riga che ha già i suoi numeri lo prende
subito»). Con «stessa riga: no» succede in 727 partite su 3.000 in due con una cartella, in 185 su 3.000 in dieci con due.

## 2. Difetti

### P0
Nessuno.

### P1

**D1 · Una partita in corso al momento della pubblicazione può restare ferma.** `services/table/src/table.js`,
`puntaAutomatica` (chiamata solo da `afterMove`, riga 429). Nei tavoli salvati dalla versione di prima `table.auto` manca,
e si punta solo dopo una mossa. Intanto `legalAt` toglie ai telefoni la mossa che spetta al tavolo.
- Mercante: con un lotto che nessuno può superare non muove più nessuno (13 su 645 partite salvate). Se qualcuno può
  rilanciare, l'asta aspetta il primo rilancio, anche se nessuno lo vuole. Si ripete con `mig-mercante-in-rete-43`: 12 posti,
  50 gettoni, quota 5, 3 premi, in parti uguali con asta, 36 passi, fase `asta`.
- Sette e mezzo: nel riepilogo resta solo «Chiudi» (28 su 33 partite salvate in quella fase). `mig-sette-e-mezzo-50`.
- Quiz con il tempo: la domanda aperta non scade finché qualcuno non risponde.
- Correzione: ripuntare l'automatica quando il tavolo si carica (`durable.js`, riga 90) se la partita è in corso e
  `table.auto` manca. Provata su una copia: 0 blocchi su 3.614 partite salvate di Mercante, Sette e mezzo e Quiz.

**D2 · Nel Quiz i computer rispondono tutti insieme.** `table.js`, riga 434. `rispondi` è una mossa a parte, quindi si
tiene il `botAt` di prima, che però è appena scaduto: il computer dopo risponde subito e `pensa` non vale.
- Si ripete con 1 persona, 11 computer, tempo 30 s, seme `q111`: undici risposte in 10 millesimi di secondo (da 6.750 a
  6.760 ms). Con 3 computer: 6.003, 6.004 e 6.005 ms. Chi gioca vede sparire insieme i punti della velocità.
- Correzione: `else if (prima.botAt != null && prima.botAt > now && t.botAt != null)`. Provata su una copia: le risposte
  vanno da 6,7 a 22,9 secondi.

### P2

**D3 · Con tutti i telefoni scollegati il tavolo si sveglia e scrive ogni 5 secondi.** `table.js`, riga 991. Circa 720
sveglie e 720 scritture all'ora in otto giochi (Cucù, Trentuno, Asino, Mercante, Nomi cose città, Mimi, Quiz, Sette e
mezzo). Senza TV dura fino alla scadenza del tavolo. Con una TV accesa il tavolo non scade: sono circa 17.000 al giorno per
tavolo. La rete di sicurezza (120 sveglie al minuto) non scatta. Correzione: riguardare dopo 60 secondi o più, e in
`presence()` riavvicinare la scadenza quando torna qualcuno. Non provata.

**D4 · Cucù con il ritmo «calmo»: una mossa di chi è fuori ferma il computer.** `table.js`, righe 401 e 429. `chiama`,
`sentito` e `pronostico` sono mosse a parte, ma rimettono l'attesa di «Continua» mentre un computer sta per giocare. È
successo in 2.802 casi su 3.875. Seme `c40`, 3 persone e 3 computer, una vita, Morto. Chi è fuori può fermare la partita quante
volte vuole. Correzione: `scheduleBot` con `persona: false` quando `opts.turno` è il posto di turno. Provata: 0 casi.

**D5 · Cucù con il tempo per mossa: un'accusa che scade ridà tutto il tempo a chi gioca.** `table.js`, riga 996: la mossa
automatica chiama `afterMove` senza `{ turno }`. È successo in 2.535 accuse scadute su 2.546. Seme `c50`, 5 persone, tempo
30 s: mancavano 18,6 secondi e sono tornati 31,5. Correzione: passare `{ turno }` se la mossa è `aParte`, come per i
computer (riga 1035). Provata: 0 casi su 1.462.

**D6 · Cucù con «ognuno gira la sua»: una persona collegata ma distratta ferma il tavolo.** `games/cucu/rules.js`, riga 437.
Nella fase `girata` non c'è una mossa automatica, nemmeno con il tempo per mossa acceso. Va avanti solo se il capotavola gira
tutte le carte. `passivi-cucu-3`: 12 posti, tempo 30 s. C'era già nella versione pubblicata. Correzione: un'automatica
`giratutte` dopo qualche secondo.

**D7 · Due tocchi veloci valgono due mosse.** `apps/hub/src/main.js`, riga 757: `inviaMossa` manda la mossa e il pulsante
resta acceso finché non arriva la risposta. Il tavolo ha accettato due volte la stessa mossa dallo stesso telefono nello
stesso istante: `carta` nel Sette e mezzo (82 volte, e la seconda carta può far sballare), `avanti` nei Mimi (141), `lancia`
nell'Oca (5). Il tavolo fa bene ad accettarle, perché sono mosse valide. L'effetto sullo schermo è letto nel codice, non
provato nel browser. Correzione: dopo l'invio ignorare i tocchi fino al prossimo stato o per mezzo secondo.

### P3 (note)

- **Nomi, cose, città** (`rules.js`, righe 185 e 214): dopo «è la stessa» accettata, il gruppo unito si può contestare
  ancora. È al limite di «ogni parola si contesta una volta sola».
- **Nomi, cose, città** (`passoLettura`): quante parole si leggono insieme, e per quanto, fa capire quante parole diverse
  ci sono. Il commento di `view` dice «né quante sono».
- **Asino in due**: 42 partite su 20.000 finiscono appena si danno le carte. È giusto per le regole, ma si vede una partita
  senza mosse.
- **Quiz «Senza fretta»**: se una persona non risponde la domanda la chiude solo il capotavola. È scritto nell'aiuto.
- **Mimi, prima del «Via»**: non c'è un tempo; se chi mima è sparito serve il capotavola. È documentato.
- **Nomi, cose, città, mentre si scrive**: senza «Finito» la manche la ferma solo il capotavola.

## 3. Sospetti smentiti

- Trentuno: i numeri scelti dai fantasmi del computer non fanno giocare prima il computer di turno (522 mosse, mai sotto
  1,1 secondi).
- Uscire mentre scorre il proprio tempo non lascia la partita ferma.
- Nel Cucù con «vincono insieme» i vincitori arrivano in ordine di gioco e non di posto: l'insieme è giusto.

## 4. Strumenti aggiornati

- `tools/qa/audit-giochi/feste.mjs`: Tombola con la riga già pronta, Oca con `fermi` e `dado`, Quiz con categorie, tempo,
  velocità e spareggio, «Nomi, cose, città» rifatto (lettera, conto, contestazioni, voti, unioni).
- `tools/qa/audit-giochi/prese-a-turno.mjs`: Sette e mezzo con il banco che gira; Mercante con martelletto, richieste e
  prezzo visto.
- `tools/qa/audit-giochi/pesca-e-scarto.mjs`: l'Asino con il dito sulla carta (`punta`), che prima dava difetti falsi.
- I rapporti vecchi in `docs/qa/audit-giochi/` non sono stati riscritti: i loro numeri sono di prima del rinnovo.

## 5. Che cosa non è verificato

- Il browser, l'interfaccia, la regia sulla TV, i telefoni e le TV veri, l'iPhone (**DA VERIFICARE SU IPHONE**).
- Il Durable Object vero: sveglie e scritture di D3 sono contate sul tavolo in memoria e lette in `durable.js`.
- La suite completa (`npm test`): lanciate solo le prove di Cucù, Trentuno, Quiz, Tombola e Mimi, verdi.
- Le correzioni proposte per D3, D6 e D7. Quelle di D1, D2, D4 e D5 sono provate solo su una copia di `table.js`.
- Con il tavolo vero, più di 12 posti: oltre, solo le regole con l'arbitro.
- Mimi «ognuno per sé» in `feste.mjs`: coperto solo dall'arbitro scritto per questa verifica.
- «Penitenza» dell'Asino, rientro del Trentuno e regolamenti del Cucù in `pesca-e-scarto.mjs`: coperti solo dall'arbitro di
  questa verifica.
