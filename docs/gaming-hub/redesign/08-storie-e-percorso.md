# 08 · Storie utente, mappa delle storie e percorso: il modo si sceglie prima del gioco

Data: 04/12/2026. Autore: orchestratore (supervisore del redesign).
Origine: richiesta dell'utente del 04/12/2026 (decisione **G8** in `docs/DECISIONI.md`):

> «Secondo me il "come giocate" deve essere scelto prima e non dopo. Quindi una volta che scelgo il come, una volta
> iniziato il match, non ha senso vedere il tasto TV. Lavora sulle user stories e user story map oltre che tutta la
> user journey. Evitiamo ridondanze, miglioriamo le animazioni e gli effetti visivi, sempre minimal.»

**Questo documento vale sopra `00-direzione-creativa.md` §5 (mappa, rotte, percorsi, pulsante TV) e sopra
`04-architettura-navigazione.md` dove dicono altro.** Il resto di 00 (identità, carte, regole, contratti del §9.1)
resta valido. Le schermate di riferimento di oggi sono quelle dei rami di lavoro del 04/12 (PL-A dopo A13, PL-B dopo
B7).

---

## 1. In sintesi

1. **Prima il modo, poi il gioco.** L'Inizio chiede «Come giocate?»: Con la TV · Ognuno dal suo telefono · Da solo
   contro il computer. Chi ha un codice entra direttamente.
2. **Il tavolo è la serata.** Il modo, la TV collegata e le persone sedute restano da un gioco all'altro. A fine
   partita si sceglie «Un'altra partita» o «Cambia gioco»: non si ricollega la TV e non si reinvita nessuno.
3. **In partita niente pulsante TV.** La TV compare solo se si scollega (una striscia «La TV si è scollegata ·
   Ricollega», per il capotavola). Il server lo sa con il nuovo campo `table.tv` (commit `d9b436f`).
4. **Ogni cosa si dice una volta sola.** Tredici ridondanze trovate nelle schermate di oggi, ognuna con la correzione
   (§6). La più grande: con la TV o con i telefoni, dal catalogo si va **dritti al tavolo**; la scheda del gioco non
   sta più in mezzo, perché il tavolo e la TV in attesa mostrano già il gioco, i 3 passi e le regole.
5. **Movimento minimo e utile.** Dieci momenti animati, tutti brevi, solo `transform` e `opacity`, nessuna animazione
   infinita, niente coriandoli (§7).

---

## 2. Chi usa Tavolata

| Persona | Situazione | Che cosa le importa | Che cosa la blocca |
|---|---|---|---|
| **Anna, la capotavola** | Pranzo di Natale, 6-8 persone in salotto, una TV con Chromecast | Partire in fretta, che tutti capiscano, cambiare gioco senza ricominciare | Collegare la TV, spiegare le regole, i nonni che non trovano il codice |
| **Nonno Pino, l'ospite** | Ha un telefono Android, non scarica app | Vedere le sue carte grandi, sapere quando tocca a lui | Testi piccoli, troppi pulsanti, «dove devo toccare?» |
| **Luca, a distanza** | Amici in tre città, in videochiamata | Un link che funziona, la partita uguale per tutti | Spiegare a voce il modo di entrare |
| **Sara, da sola** | Pausa pranzo, 10 minuti | Iniziare in 3 tocchi, un avversario alla sua altezza | Schermate di preparazione inutili quando gioca da sola |

---

## 3. Il modello: il tavolo è la serata

```
 Inizio ──► Come giocate? ──► Che gioco? ──► Al tavolo ──► Partita ──► Fine
   │            (una volta)      (ogni volta)    (prepara una volta)       │
   │                                 ▲                                   │
   │                                 └──────── «Cambia gioco» ───────────┤
   │                                           «Un'altra partita» ───► Partita
   └─ Hai un codice? ──► Al tavolo (ospite) ──► Partita ──► Fine
```

- **Modo** (`'tv' | 'telefoni' | 'computer'`): si sceglie una volta all'apertura del tavolo. Decide quali giochi si
  vedono (contro il computer solo i 9 con il computer), quali passi ha il tavolo e che cosa mostra la partita.
- **Tavolo**: codice di 5 lettere, persone, TV. Resta finché qualcuno è collegato; cambia solo il gioco (messaggio
  `gioco`, già accettato dal server in `salotto` e in `fine`).
- **Capotavola**: chi apre il tavolo; sceglie gioco e regole e dà il via. Il ruolo passa se esce (PL-C, C7).
- **Ospite**: entra con codice, link o QR. Non sceglie il modo: lo trova.

---

## 4. Mappa delle storie

Le colonne sono le attività di chi usa Tavolata, da sinistra a destra nell'ordine della serata. Le righe sono i
rilasci: **R1** = unione del redesign (adesso), **R2** = Fase 5 e dopo. I codici rimandano alle storie del §5.

| Arrivare | Scegliere come | Scegliere il gioco | Preparare il tavolo | Entrare (ospite) | Imparare | Giocare | Finire e rigiocare | Uscire e tornare |
|---|---|---|---|---|---|---|---|---|
| **R1** S1 L'Inizio dice che cosa si può fare | **R1** S4 Tre modi, prima del gioco | **R1** S7 Catalogo del modo | **R1** S10 Collega la TV, una volta | **R1** S15 Entra con codice, link o QR | **R1** S18 Tre passi nella scheda | **R1** S20 Barra senza TV | **R1** S26 Un'altra partita | **R1** S29 Lascia il tavolo, onesto |
| **R1** S2 Hai un codice? | **R1** S5 Che cosa serve, prima | **R1** S8 Dal catalogo al tavolo, senza scheda in mezzo | **R1** S11 Invita | **R1** S16 Nome una volta sola | **R1** S19 Regole senza perdere il posto | **R1** S21 TV scollegata: solo allora | **R1** S27 Cambia gioco, stesso tavolo | **R1** S30 Interrompi (capotavola) |
| **R1** S3 Torna al tavolo | **R1** S6 Da solo: subito | **R1** S9 Da solo: scegli e inizia nella scheda | **R1** S12 Chi c'è e chi manca | **R1** S17 Arrivato a partita iniziata | | **R1** S22 Un tocco, carte ferme | **R1** S28 Il risultato giusto sullo schermo giusto | |
| | | | **R1** S13 Regole in una riga | | | **R1** S23 A chi tocca, una volta | | |
| | | | **R1** S14 Il secondo gioco salta la preparazione | | | **R1** S24 Le mosse si vedono | | |
| | | | | | | **R1** S25 Eventi del gioco, brevi | | |
| **R2** S31 Ultimo modo già evidenziato | **R2** S32 Aggiungere la TV tra due partite | **R2** S33 Filtro «Quanti siete?» | | | **R2** S34 Suggerimenti alla prima partita | **R2** S35 Carta che si gira | **R2** S36 Briscola al meglio di 3 (G7) | **R2** S37 Storico delle serate |

---

## 5. Storie utente

Forma: *Come …, voglio …, per …* Poi i criteri di accettazione (verificabili) e chi la fa: **A2** = hub (agente
PL-A), **B2** = partita (agente PL-B), **base** = orchestratore, **fatto** = già nei rami.

### Arrivare

**S1 · L'Inizio dice che cosa si può fare** (R1, A2)
Come chi apre Tavolata la prima volta, voglio capire in un colpo d'occhio come si gioca, per scegliere senza leggere
istruzioni.
- A 360 × 640 sopra la piega: logo, «Come giocate?» e le tre scelte, ognuna con una riga su che cosa serve.
- Niente altro pulsante principale. «Come funziona» e «Il tuo mazzo» vanno nel piede.
- Il motto e il ventaglio restano, più piccoli: non ripetono le tre scelte.

**S2 · Hai un codice?** (R1, A2)
Come ospite, voglio entrare al tavolo senza passare dal catalogo.
- Sull'Inizio, sotto i tre modi: campo di 5 lettere ed «Entra» (già fatto in PL-A).
- QR e link portano dritti a `#/t/CODICE`.

**S3 · Torna al tavolo** (R1, A2)
Come capotavola che ha chiuso la pagina per sbaglio, voglio tornare al mio tavolo con un tocco.
- Se `tavolata.tavoli` ha un tavolo vivo, in cima all'Inizio: «Torna al tavolo ABCDE · Briscola».

### Scegliere come

**S4 · Tre modi, prima del gioco** (R1, A2)
Come capotavola, voglio dire subito come giochiamo, così il resto si adatta.
- Tre scelte grandi: **Con la TV** · **Ognuno dal suo telefono** · **Da solo contro il computer**.
- La scelta si ricorda in `tavolata.modo` (localStorage) e porta a `#/modo/<modo>`.
- Il catalogo ha in testa il modo scelto con «Cambia» (torna all'Inizio).

**S5 · Che cosa serve, prima** (R1, A2)
Come capotavola con la TV, voglio sapere prima che cosa mi serve, per non scoprirlo a metà.
- Sotto «Con la TV»: «Chromecast o Google TV. Con iPhone si duplica lo schermo.»
- Sotto «Ognuno dal suo telefono»: «Nella stessa stanza o a distanza, con un link.»
- Sotto «Da solo»: «Giochi contro il computer, subito.»

**S6 · Da solo: subito** (R1, A2)
Come Sara, voglio iniziare in 3 tocchi.
- Inizio → «Da solo» → gioco → «Inizia» = 3 tocchi (§8).

### Scegliere il gioco

**S7 · Catalogo del modo** (R1, A2)
Come capotavola, voglio vedere solo i giochi che funzionano nel modo scelto.
- `#/modo/<modo>`: scaffali Classici poi Natale, con giocatori, durata, difficoltà.
- Contro il computer: solo i 9 giochi con il computer (non Tombola e Mercante in rete).
- Le schede «In arrivo» restano in fondo, senza azione.

**S8 · Dal catalogo al tavolo, senza scheda in mezzo** (R1, A2)
Come capotavola, voglio arrivare al tavolo con un tocco sul gioco.
- In modo TV e telefoni il tocco su un gioco del catalogo **apre subito il tavolo** con quel gioco. Il tavolo e la TV
  in attesa (A13) mostrano già il gioco, i 3 passi e «Regole di {Gioco}». La scheda direbbe le stesse cose (R13).
- Tornare indietro dal tavolo vuoto (solo il capotavola, partita mai iniziata) lo chiude senza chiedere conferma e
  riporta al catalogo.
- La scheda `#/gioco/<id>` resta per chi legge senza giocare (`#/giochi`, dal piede) e per i link diretti:
  - testata, frase, dati, 3 passi, «Regole complete»;
  - **niente «Come giocate?»**;
  - un solo pulsante principale, che segue `tavolata.modo`;
  - senza modo il pulsante è «Gioca» e apre un foglio con i tre modi: è l'unico caso in cui il modo si sceglie dopo
    il gioco.

**S9 · Da solo: scegli e inizia nella scheda** (R1, A2)
Come Sara, voglio scegliere avversari e livello senza una pagina in più.
- In modo computer il tocco sul gioco apre la scheda, che mostra in alto il riquadro di oggi di `#/gioco/<id>/computer`: posti, livello (Facile,
  Normale, Bravo), «Regole: classiche · Cambia», «Inizia».
- Il nome si chiede solo se manca. Se c'è, la scheda dice «Giochi come Sara · Cambia».
- La rotta `#/gioco/<id>/computer` resta per i link e mostra la stessa cosa.

### Preparare il tavolo

**S10 · Collega la TV, una volta** (R1, A2)
Come Anna, voglio collegare la TV una volta per tutta la serata.
- Modo TV, primo passo del tavolo: «Collega la TV», con lo stesso comportamento di `cast.js` di oggi (Presentation API;
  su iPhone la finestra d'aiuto con la duplicazione).
- Appena `table.tv > 0` il passo si chiude in una riga: «✓ TV collegata».
- **Il passo esiste solo in modo TV.**

**S11 · Invita** (R1, A2)
Come capotavola, voglio far entrare gli altri senza dettare niente.
- Modo TV: codice e QR sono sulla TV. Sul telefono resta solo «Condividi il link».
- Modo telefoni: sul telefono codice grande, QR e «Condividi il link», in un solo riquadro.

**S12 · Chi c'è e chi manca** (R1, A2)
Come capotavola, voglio vedere chi è seduto e quanti mancano.
- Elenco delle persone con «capotavola» e il pallino del collegamento.
- Il numero che manca è scritto in parole: «Servono ancora 2 giocatori». «Aggiungi il computer» compare dove il gioco lo
  ha.

**S13 · Regole in una riga** (R1, A2)
Come capotavola, voglio vedere le regole in uso e cambiarle se serve.
- Una riga «Regole: classiche · Cambia» sopra «Dai il via». Il foglio a pulsanti viene da A12 (campi di PL-C).

**S14 · Il secondo gioco salta la preparazione** (R1, A2)
Come Anna, dopo la prima partita voglio cambiare gioco e ripartire senza rifare i passi.
- Se la TV è collegata e le persone ci sono, il tavolo mostra solo: gioco (una riga), chi c'è, regole e «Dai il via».
- I passi già fatti si riassumono in una riga: «✓ TV collegata · 4 al tavolo · Invita».

### Entrare (ospite)

**S15 · Entra con codice, link o QR** (R1, fatto in PL-A)
Come ospite, voglio arrivare al tavolo con un gesto.
- `#/t/CODICE` dal QR o dal link. Il codice si scrive sull'Inizio.

**S16 · Nome una volta sola** (R1, A2)
Come nonno Pino, non voglio riscrivere il nome a ogni tavolo.
- Il nome si chiede la prima volta e si ricorda. Dopo: «Entri come Pino · Cambia».

**S17 · Arrivato a partita iniziata** (R1, fatto in PL-A A8 e PL-C C2)
Come ospite in ritardo, voglio sapere quando entro.
- «Partita in corso. Al tavolo ABCDE si gioca a Scopa. Ti siedi appena finisce.»
- Una sola via d'uscita: «Torna all'inizio». Oggi ci sono la freccia e il collegamento: ne resta uno (§6, R11).

### Imparare

**S18 · Tre passi nella scheda** (R1, fatto in PL-A A7)
Come chi non conosce il gioco, voglio l'essenziale prima di sedermi.

**S19 · Regole senza perdere il posto** (R1, fatto in PL-A A6)
Come giocatore, voglio rileggere una regola in partita.
- «⋯ › Regole di Scopa» apre un foglio. Il collegamento resta aperto.

### Giocare

**S20 · Barra senza TV** (R1, B2)
Come giocatore, voglio una barra con il minimo indispensabile.
- Sul telefono, in partita e a fine partita: «⋯» a sinistra; il nome del gioco con il codice sotto.
- **Nessun pulsante TV.**
- Il menu «⋯» contiene (A2):
  - Regole di {Gioco};
  - Invita (ABCDE);
  - Conferma la carta;
  - Il tuo mazzo;
  - Lascia il tavolo;
  - Interrompi la partita (solo il capotavola);
  - «Ricollega la TV», solo in modo TV e solo se la TV manca.

**S21 · TV scollegata: solo allora** (R1, B2 + A2)
Come Anna, voglio sapere se la TV si è spenta, senza un pulsante TV sempre acceso.
- In modo TV, se `table.tv` passa da più di 0 a 0, il telefono del capotavola mostra una striscia sopra il momento:
  «La TV si è scollegata · Ricollega».
- Quando la TV torna, la striscia sparisce. Gli ospiti non la vedono.

**S22 · Un tocco, carte ferme** (R1, fatto in PL-B B4 e B5)

**S23 · A chi tocca, una volta** (R1, fatto in PL-B B6)
Una sola frase, il momento, in basso. Niente «tocca a» sotto i nomi.

**S24 · Le mosse si vedono** (R1, B2)
Come giocatore, voglio vedere che cosa ha giocato l'altro, senza che lo schermo salti.
- Momenti M1-M3 del §7. Su TV e telefono, le prese restano visibili un attimo prima di sparire.

**S25 · Eventi del gioco, brevi** (R1, B2)
Come giocatore, voglio che «Scopa!» o «Burraco!» si notino senza fermare il gioco.
- Momento M9 del §7: un'etichetta sul tavolo, meno di un secondo, mai coriandoli.

### Finire e rigiocare

**S26 · Un'altra partita** (R1, fatto)
Stesso gioco, stesse persone, stesse regole: il capotavola tocca «Un'altra partita».

**S27 · Cambia gioco, stesso tavolo** (R1, A2)
Come Anna, voglio passare dalla Briscola alla Scopa senza perdere nessuno.
- A fine partita: «Cambia gioco» apre un foglio con il catalogo del modo.
  - In cima: i giochi adatti al numero di persone sedute.
  - Gli altri giochi sono spenti, con il motivo: «Servono 4 giocatori».
- Scelto il gioco, il telefono manda `gioco`: tutti tornano al tavolo con il gioco nuovo.
- Contro il computer, si torna al riquadro di S9 del gioco nuovo. Per il codice c'è libertà: si può aprire un tavolo
  nuovo, che chi gioca non vede.

**S28 · Il risultato giusto sullo schermo giusto** (R1, B2)
- Modo TV:
  - la TV mostra la classifica completa;
  - il telefono il tuo risultato in una riga («Hai vinto», «Avete perso 31 a 89») e le azioni.
- Modo telefoni e computer: il telefono mostra tutto.

### Uscire e tornare

**S29 · Lascia il tavolo, onesto** (R1, fatto in PL-A A5) · **S30 · Interrompi** (R1, fatto)

### R2 (dopo l'unione)

- **S31 · Ultimo modo già evidenziato.** L'Inizio mette in evidenza il modo dell'ultima volta, senza saltare la
  scelta.
- **S32 · Aggiungere la TV tra due partite.** In modo telefoni il tavolo offre, solo fuori dalla partita, «Usa anche
  la TV».
- **S33 · Filtro «Quanti siete?»** nel catalogo.
- **S34 · Suggerimenti alla prima partita.** Aiuti O1, O3, O7 e O10, ognuno una volta sola.
- **S35 · Carta che si gira.** La briscola scoperta e la carta pescata.
- **S36 · Briscola al meglio di 3** (decisione G7).
- **S37 · Storico delle serate.** Solo sul dispositivo.

---

## 6. Ridondanze trovate nelle schermate di oggi e come si tolgono

| # | Dove | Oggi | Dopo |
|---|---|---|---|
| R1 | Tavolo, modo TV | La TV compare 4 volte: pulsante «TV» nella barra, passo «Trasmetti sulla TV» con il pulsante giallo, «⋯ › Trasmetti sulla TV», finestra d'aiuto | Solo il passo «Collega la TV» (S10); poi «Ricollega» solo se serve (S21) |
| R2 | Scheda → tavolo | Il modo si sceglie nella scheda e il tavolo lo rispiega a passi | Il modo si sceglie una volta, all'Inizio (S4) |
| R3 | Tavolo | Riquadro «Briscola · In 2, 3 o 4 · circa 10 minuti», uguale alla scheda | Una riga: «Briscola · Regole: classiche · Cambia» |
| R4 | Tavolo, modo TV | Codice nella barra, nel testo del passo, in «⋯ › Invita» e sulla TV | Piccolo nella barra e in «Invita»; grande solo sulla TV |
| R5 | Partita | «tocca a Anna» sotto il posto, fascia «Tocca a Anna», nome evidenziato | Solo il momento (fatto in B6) |
| R6 | Inizio | Il motto «Il telefono è la tua mano. La TV è il tavolo.», il collegamento «Come funziona» e le schede dei modi dicono la stessa cosa | Le tre scelte spiegano da sole; «Come funziona» nel piede |
| R7 | Scheda | Etichetta «Facile» e riga «Facile: si impara in due minuti» | Solo l'etichetta; la frase va nelle Regole |
| R8 | Inizio e categorie | Scaffale «Classici» con «Tutti ›» e poi la pagina «Classici» con le stesse schede | Il catalogo del modo mostra già tutti i giochi; le pagine di categoria escono dal percorso principale |
| R9 | Computer e tavolo | «Come ti chiami?» a ogni pagina | Una volta sola, poi «Giochi come Sara · Cambia» (S9, S16) |
| R10 | Fine, modo TV | Classifica completa sulla TV e sul telefono | TV: classifica; telefono: il tuo risultato in una riga e le azioni (S28) |
| R11 | Partita in corso (ospite) | Freccia indietro e «Torna all'inizio» | Uno solo: «Torna all'inizio» |
| R12 | Partita | «0 carte prese · 0 scope» e «0 punti» sotto ogni nome fin dalla prima mano | Contatori solo quando valgono più di 0, i punti una volta (B8 e B9) |
| R13 | Scheda → tavolo | La scheda mostra gioco, dati e 3 passi; il tavolo e la TV in attesa li ripetono subito dopo | Con la TV e con i telefoni dal catalogo si va dritti al tavolo (S8); la scheda resta per leggere |

---

## 7. Movimento ed effetti visivi: minimo e utile

### 7.1 Principi

1. **Ogni movimento spiega qualcosa**: da dove viene una carta, dove va, di chi è il turno. Nessun movimento
   decorativo.
2. **Breve**: si usano i token di `tokens.css`:
   - `--dur-1` 120 ms;
   - `--dur-2` 200 ms;
   - `--dur-3` 320 ms;
   - `--dur-4` 480 ms.

   Sulla TV i tempi crescono di un quarto (`html[data-schermo="tv"]`: `--dur-3: 400ms`, `--dur-4: 600ms`): si guarda
   da lontano.
3. **Solo `transform` e `opacity`**, con la Web Animations API o le transizioni CSS:
   - niente `margin`, `top`, `box-shadow` o `filter` animati;
   - al massimo 12 elementi in movimento insieme;
   - niente proprietà `translate`/`scale`/`rotate` separate (Chromium 94).
4. **Nessuna animazione infinita.** Al massimo un impulso, poi fermo.
5. **Meno movimento a richiesta**: con `prefers-reduced-motion` i token vanno a 0 (già così).
   - Restano le pause che portano informazione: la presa resta visibile 400 ms.
   - Restano le dissolvenze fino a 100 ms.
6. **Curva unica**: `--curva: cubic-bezier(.2, .8, .2, 1)` per entrare e muovere; `ease-in` solo per uscire.

### 7.2 I dieci momenti

| # | Momento | Che cosa si muove | Tempo | Dove |
|---|---|---|---|---|
| M1 | Carta giocata | Dalla mano (o dal posto dell'altro) al tavolo, con la tecnica FLIP di `motion.js`; la mano chiude il vuoto | `--dur-3`; la mano `--dur-2` | Telefono e TV |
| M2 | Presa | Le carte prese restano ferme 400 ms (si vede che cosa è stato preso), poi scivolano verso il posto di chi prende e svaniscono; il contatore sale | 400 ms + `--dur-4` | Telefono e TV |
| M3 | Distribuzione | Le carte nuove entrano dalla direzione del mazzo, a ondate di 40 ms | `--dur-3` | Telefono e TV |
| M4 | Tocca a te | Il momento cambia testo con una dissolvenza; quando tocca a te, un solo impulso della fascia (scala 1 → 1,02 → 1) | `--dur-2` | Telefono |
| M5 | Carta scelta / ferma | Scelta: si alza del 10 % della sua altezza. Ferma: si alza di 4 px e torna, e il momento dice perché | `--dur-1` / `--dur-2` | Telefono |
| M6 | Fogli e menu | Il foglio sale dal basso, lo sfondo si scurisce; chiudendo scende | `--dur-2` | Telefono |
| M7 | Pagine dell'hub | Avanti: entra da destra di 18 px con dissolvenza; indietro: da sinistra (oggi c'è solo «entra») | `--dur-2` | Hub |
| M8 | Pressione | Pulsanti e schede: scala .97 alla pressione | `--dur-1` | Tutto |
| M9 | Eventi del gioco | «Scopa!», «Settebello», «Burraco!», «Cucù!», «Sette e mezzo!»: etichetta sul tavolo che entra in 150 ms, resta 600 ms ed esce in 200 ms; più grande sulla TV; mai coriandoli | ≈ 950 ms | TV, e tavolo del telefono in modo telefoni |
| M10 | Fine partita | Il risultato sale dal basso; dopo 200 ms la riga di chi ha vinto si accende | `--dur-3` | Telefono e TV |

### 7.3 Da togliere o correggere (oggi nel CSS)

| Dove | Oggi | Dopo |
|---|---|---|
| `menu.css` `galleggia` | Il ventaglio dell'Inizio galleggia per sempre animando `margin-top` | Fermo. Al massimo un'apertura del ventaglio all'arrivo (`transform`, `--dur-4`, una volta) |
| `trasmissione.css` `spia` | Pallino rosso che lampeggia per sempre (In onda) | Esce con il pulsante TV. Nel passo «✓ TV collegata» il pallino è fermo |
| `trasmissione.css` `chiama` | Alone sul pulsante TV, 3 volte | Una volta sola, sul pulsante del passo «Collega la TV» |
| `partita.css` `batte` | Opacità che pulsa all'infinito | Sostituita da M4 (un impulso) |

---

## 8. Percorsi nuovi, passo per passo

Conto dei tocchi dall'Inizio alla prima carta giocabile, senza contare il nome (chiesto una volta sola).

**P1 · Da solo contro il computer** — 3 tocchi (oggi in PL-A: 3)
1. Inizio → «Da solo contro il computer».
2. Catalogo del modo (9 giochi) → «Briscola».
3. Scheda con il riquadro: posti, livello e regole già scelti → «Inizia».

Fine partita: «Un'altra partita» (1 tocco) · «Cambia gioco» → gioco → «Inizia» (3 tocchi).

**P2 · Con la TV (capotavola)** — prima partita 3 tocchi più la TV (oggi in PL-A: 3 più la TV); dalla seconda 3 (oggi: 4)
1. Inizio → «Con la TV».
2. Catalogo → «Briscola»: si apre il tavolo.
3. Tavolo: «Collega la TV». La TV mostra codice, QR e i 3 passi. Arrivano gli altri.
4. «Dai il via».
5. Fine partita: «Cambia gioco» → «Scopa» → «Dai il via». TV e persone restano. Oggi: «Cambia gioco» porta al
   salotto, dove si apre il pannello «Cambia gioco», si sceglie e si dà il via.

**P2b · Ospite** — 1 gesto (QR o link) o 5 lettere + «Entra»
1. `#/t/CODICE` → nome (solo la prima volta).
2. Tavolo dell'ospite: il gioco, chi c'è, «Come si gioca», «⋯».
3. Partita; fine; il capotavola sceglie che cosa si fa dopo.

**P3 · Ognuno dal suo telefono** — come P2, senza TV
- Il tavolo ha: ① Invita (codice, QR, «Condividi il link»), poi chi c'è, regole, «Dai il via».
- Ogni telefono mostra il tavolo in piccolo e la mano.

**P4 · Chi arriva a partita iniziata**, **P5 · Uscire**: come 00 §5.3, con la correzione R11.

### 8.1 Mappa delle rotte

```
#/                       Inizio: «Torna al tavolo» (se c'è) · Come giocate? (3) · Hai un codice? · piede
├─ #/modo/tv · #/modo/telefoni · #/modo/computer     catalogo del modo (Classici, poi Natale)
├─ (modo TV o telefoni) tocco sul gioco → #/t/CODICE, il tavolo si apre subito (S8)
├─ #/gioco/<id>          scheda: in modo computer con il riquadro (S9); per leggere e per i link; senza modo: «Gioca» → foglio dei modi
│   ├─ #/gioco/<id>/regole
│   └─ #/gioco/<id>/computer   lo stesso riquadro di S9 (resta per i link)
├─ #/giochi              tutti i giochi, per leggere le regole senza giocare (dal piede)
├─ #/entra · #/mazzo · #/come
├─ #/t/CODICE            tavolo → partita → fine (stesso tavolo per più giochi)
└─ #/tv/CODICE           TV: attesa con QR → tavolo → fine
```

Escono dal percorso principale: `#/giochi/classici` e `#/giochi/natale` (restano raggiungibili da `#/giochi`).

### 8.2 Contratti nuovi o cambiati

| Contratto | Prima | Dopo | Chi |
|---|---|---|---|
| `stateFor().table.tv` | — | Numero di TV collegate; il server manda lo stato a tutti quando una TV arriva o va via | base, **fatto** (`d9b436f`) |
| `tavolata.modo` (localStorage) | — | `'tv' \| 'telefoni' \| 'computer'`, l'ultimo modo scelto | A2 |
| `tavolata.modo.<CODICE>` (sessionStorage) | Modo del tavolo | Uguale: lo scrive l'Inizio quando apre il tavolo, lo leggono il tavolo e la partita (S14, S21) | A2, B2 |
| `data-act` | `cast`, `ferma-tv` nella barra | `cast` solo nel passo «Collega la TV», nella striscia di S21 e in «⋯ › Ricollega la TV». Nuovo `cambia-gioco` (foglio di S27) | A2, B2 |
| 00 §5.4 «Il pulsante TV sta sempre nella barra» | Vale | **Non vale più** | — |

---

## 9. Lavoro e verifica

**A2 · Hub (agente PL-A), in quest'ordine, un commit per passo:**
1. S4-S5 Inizio con i tre modi, `tavolata.modo`, `#/modo/<modo>` (S7). Toglie R6 e R8.
2. S8-S9 Dal catalogo dritti al tavolo (TV, telefoni); scheda con il riquadro del computer; scheda senza «Come
   giocate?»; nome una volta (S16). Toglie R7, R9 e R13.
3. S10-S14 Tavolo per modo, «Collega la TV» con `table.tv`, il secondo gioco salta la preparazione. Toglie R1, R3 e
   R4.
4. S27 «Cambia gioco» come foglio, che manda `gioco`. S3 «Torna al tavolo».
5. Menu «⋯» di S20; R11; M6, M7 e M8 nell'hub; tolte `galleggia`, `spia` e `chiama` (§7.3).
6. e2e aggiornati: `hub-tavolo.mjs` e `hub-giochi.mjs` sui percorsi nuovi; conto dei tocchi di §8 in una prova.

**B2 · Partita (agente PL-B), dopo B8-B10:**
1. S20: barra senza TV.
2. S21: striscia «La TV si è scollegata · Ricollega», solo per il capotavola in modo TV.
3. M1-M5, M9 e M10 in `motion.js`, `partita.css`, `tv.css`, con prove di `prefers-reduced-motion`.
4. S28: fine con il risultato giusto sullo schermo giusto. R12.

**Verifica (Fase 4):**
- Le quattro viste di 00 §10.
- I percorsi P1-P3 fatti nel browser con il conto dei tocchi.
- Un controllo che in partita non ci sia nessun `[data-act="cast"]` fuori dalla striscia di S21.
- `design-check.mjs` verde.
- Movimento: registrazione dei tempi con `performance` in una prova e2e. Nessuna animazione deve superare 1 s, salvo M9.

**Non verificabile qui:**
- Chromecast vero e TV vera (L2).
- iPhone: DA VERIFICARE SU IPHONE.
- Fluidità sui telefoni Android economici (L2).
