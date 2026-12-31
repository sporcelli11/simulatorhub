# Storyboard: Reel, caroselli, storie

Regole comuni: 1080 × 1920, 30 fotogrammi al secondo; testo fra 220 e 1.560 dall'alto; suoni sintetizzati da
`tools/campagna/nativo/suono.py`; la chiusura porta `desco.games`. Gli schermi sono registrazioni vere del codice, girate al
rallentatore con `registra.mjs`. I tempi dei Reel fatti sono quelli del montaggio: con una voce nuova cambiano da soli.

## Fatti

### N1 · In famiglia si gioca a carte dopo cena (F1, 44 s)

- **Per chi**: famiglie e gruppi che giocano già a carte e non conoscono Desco. **Funzioni**: TV come tavolo, telefono come mano,
  regole scelte prima, «Tocca a te», conto dei punti.
- **Attacco**: quattro animali arrabbiati sotto la lampada, le carte in mano; «In famiglia si gioca a carte dopo cena. Mai prima.»

| Scena | Che cosa si vede | Schermo vero | Suono |
|---|---|---|---|
| 1. L'avviso | La tavolata si fissa; le carte cadono, resta un piatto fumante | · | Pizzicati sospesi, colpo sul punto |
| 2. Che cos'è | Il tavolino di Desco diventa TV, sale il telefono; la scimmia sbircia e non vede niente | Mano di Scopa, TV e telefono di Marta | Tarantella |
| 3. Che cosa si gioca | Scopa, Briscola, Burraco, un taglio per parola; 2, 4, 30 animali | Carte dei mazzi di Desco | Una carta per taglio |
| 4. «Fin qui, tutti amici» | Cuori, abbraccio | · | Festa, poi stop |
| 5. Lo zio | «Eh no. Da noi si fa in un altro modo.» Il dito sceglie 16 punti e apre «Altre regole» | Foglio «Regole · Scopa» | Tocchi |
| 6. La nonna | Fa scopa e guarda in camera, senza battere ciglio | · | Campana, silenzio |
| 7. Il cugino | «Tocca a me?», l'orologio gira, arrivano le ragnatele | «Tocca a te» sul telefono | Ticchettio |
| 8. I punti | La TV fa il conto; tutti si indicano a vicenda | Fine smazzata vera | Accordo |
| 9. Chiusura | Tavolino, motto, `desco.games` | · | Quattro note |

### N2 · Che animale sei al tavolo? (F2, 37 s)

- **Per chi**: chi ha una famiglia da prendere in giro. **Funzione**: la scelta dell'animale fra 24.
- **Attacco**: i 24 animali che ballano sotto «Che animale sei al tavolo?»; sei fanno un passo avanti.
- **Scene**: sei figurine da album (tartaruga, gufo, pulcino, lupo, scimmia, ape), ognuna con il suo colore, la battuta e due barre;
  sul telefono vero il dito prova gli stessi sei animali; «Tu quale sei?». I numeri sulle figurine sono i posti veri nella griglia.
- **Suono**: tarantella, silenzio sul lupo, campana sulla scopa, festa sulla scelta.

### N3 · La telecronaca (F3, 45 s)

- **Per chi**: chi sa giocare a Scopa. **Funzione**: una partita vera, tavola sulla TV e mano sul telefono.
- **Attacco**: manifesto da incontro, Nonno contro Marta, il pubblico degli animali; «Buonasera dal salotto di casa!»
- **La mano è giocata con le regole vere**, scelta fra tante con il motore (`copioni/telecronaca.mjs`); le mosse sono quelle del computer
  «Bravo». Il nonno prende il tre, il settebello resta in tavola perché non ha il sette, Marta lo prende, il nonno fa scopa con 4 + 1 = 5, Marta risponde con 3 + 2 = 5.
- **Suono**: pubblico sintetizzato, fischi di carta, colpo sulle due scope, silenzio prima dell'ultima carta.

## Da produrre

### N4 · Tu che cosa giochi? (F4, 21 s, con voce)

**Fatto** (22/12): vale il film `film/che-cosa-giochi.html`; lo schema qui sotto è l'idea di partenza.

- **Funzione**: Scopa (la registrazione è fra due telefoni: non si presenta come partita contro il computer). **Attacco**: la mano già aperta, «Hai un sette, un cinque e un tre.»
- **Materiale**: già registrato (`telecronaca-lento`, turno di Marta): in tavola 4 e 7 di denari e asso di coppe, in mano 7 di
  spade, 3 di bastoni e 5 di denari.

| s | Inquadratura | Scritta |
|---|---|---|
| 0-2 | Telefono pieno schermo, il dito esita fra due carte | «Hai un sette, un cinque e un tre.» |
| 2-5 | Vicino alla tavola: si accendono prima il settebello, poi quattro e asso | «Il settebello, o due carte insieme?» |
| 5-7 | Tre battiti, lo schermo si stringe | «3, 2, 1» |
| 7-10 | Marta gioca il sette: settebello | «Marta ha preso il settebello.» |
| 10-11 | Le carte tornano indietro nella mano, uguale al primo fotogramma | «E tu?» |

### N5 · Chi ha preso il settebello? (F5, 28 s, con voce)

**Fatto** (22/12): vale il film `film/settebello.html`; lo schema qui sotto è l'idea di partenza.

- **Funzione**: Scopa in quattro sulla TV. **Attacco**: quattro animali in fila contro il muro dei sospetti, «Uno di loro ha il settebello.»
- **Da registrare**: una smazzata di Scopa a coppie, TV e quattro telefoni, con la presa del settebello a metà.

| s | Inquadratura | Scritta |
|---|---|---|
| 0-3 | I quattro sospetti, luce dall'alto | «Uno di loro ha il settebello.» |
| 3-10 | La TV vera: quattro prese di fila, a velocità normale | «Guarda bene.» |
| 10-13 | Di nuovo i sospetti, uno fischietta | «Chi è stato?» |
| 13-16 | Replica rallentata, un cerchio sulla carta | «Eccolo.» |
| 16-18 | La lente, `desco.games` | «L'avevi visto?» |

### N6 · Minuti senza litigare (F6, 35 s, con voce)

**Fatto** (22/12): vale il film `film/minuti.html`; lo schema qui sotto è l'idea di partenza.

- **Funzione**: Briscola a coppie, conto dei punti. **Attacco**: un cronometro da cucina, «Quattro persone, una Briscola. Vediamo quanti minuti passano senza litigare.»
- Niente barra che scende: quella è un'immagine loro. Il cronometro «Minuti senza litigare» riparte da zero a ogni battuta.
- **Da registrare**: Briscola in quattro con un carico perso e una presa grossa della coppia avversaria.

| s | Che cosa succede | Cronometro |
|---|---|---|
| 0-4 | Si danno le carte, tutti sorridono | 00:00, parte |
| 4-9 | «Tuo papà gioca il tre senza briscola.» Presa vera degli altri | 02:10, torna a zero |
| 9-14 | «Mamma non dice niente. È peggio.» | 00:40, torna a zero |
| 14-20 | «Vostra zia aveva l'asso. Dall'inizio.» Presa vera | 00:05, torna a zero |
| 20-26 | «Il tavolo conta i punti.» Fine vera sulla TV | si ferma |
| 26-30 | «Ancora una?» Una mano ricarica il cronometro | 00:00 |

Il punteggio vero decide le battute: se la mano registrata va in un altro modo, si riscrive il testo.

### N7 · La primiera in trenta secondi (F7, 32 s, con voce)

**Fatto** (22/12): vale il film `film/primiera.html`; lo schema qui sotto è l'idea di partenza.

- **Funzione**: il conto lo fa il tavolo. **Per chi**: chi dice «la primiera non l'ho mai capita». **Attacco**: il pulcino davanti alla lavagna,
  «La primiera, spiegata una volta sola.»

| s | Disegno sulla lavagna | Voce |
|---|---|---|
| 0-3 | Il pulcino alza la mano | «La primiera, spiegata una volta sola.» |
| 3-8 | Quattro caselle con i semi | «Prendi la tua carta migliore di ogni seme. Una sola per seme.» |
| 8-17 | I valori appaiono accanto alle carte | «Il sette vale 21. Il sei 18. L'asso 16. Poi il cinque, 15, e giù fino alle figure, che valgono 10.» |
| 17-23 | 21 + 21 + 18 + 16 = 76 | «Due sette, un sei e un asso fanno 76. Chi ha di più prende il punto.» |
| 23-27 | La TV vera con «Primiera» accanto alla coppia | «In Desco il conto lo fa il tavolo.» |
| 27-30 | Il pulcino, sicuro: «Quindi… come si gioca?» | · |

### N8 · Scegliere un film, scegliere un gioco (F8, 23 s, con voce)

**Fatto** (22/12): vale il film `film/film-o-gioco.html`; lo schema qui sotto è l'idea di partenza.

- **Funzione**: «Scegli il gioco» e Via! **Attacco**: schermo diviso, sopra «Scegliere un film in quattro», sotto «Scegliere un gioco in quattro».
- A sinistra quattro animali discutono, un orologio gira, uno si addormenta (cartone, nessun titolo e nessun servizio nominato). A
  destra lo schermo vero: Scegli il gioco, Briscola, Via!, si danno le carte. La metà di sinistra resta indietro. Fine: «Il film? Domani.»
- Non si scrive quanti secondi ci vogliono, finché non è misurato su un telefono vero.

### N9 · Serata vera (F9, 10-20 s): da girare

È il format più visto nei confronti e l'unico che da qui non si può fare. Istruzioni per chi gira:

1. Tre o quattro adulti, una TV con Desco, telefono in verticale su un appoggio **accanto alla TV, girato verso le facce**.
2. Si gioca una Scopa intera senza fermarsi e si riprende tutto, 10-15 minuti. Niente battute scritte.
3. Un secondo telefono riprende la TV solo quando qualcuno fa scopa.
4. Luce accesa davanti alle persone, TV a metà luminosità, niente musica nella stanza.
5. Chi si vede dà il permesso scritto per la pubblicazione. Niente minorenni.
6. Al montaggio: la faccia prima, poi la carta, poi di nuovo la faccia. Una scritta sola: «Il momento in cui tua zia fa scopa».

## Caroselli (1080 × 1350)

| Pezzo | Tavole | Stato |
|---|---|---|
| **C4 «Che animale sei al tavolo?»** | Copertina · Tartaruga · Gufo · Pulcino · Lupo · Scimmia · Ape · «Tu quale sei?» con la scelta vera | **Fatto**, 8 tavole |
| **C5 «La primiera, una volta per tutte»** | Copertina con il pulcino · Una carta per seme · 7 = 21, 6 = 18, asso = 16 · 5 = 15, 4 = 14, 3 = 13, 2 = 12, figure = 10 · Esempio: 21 + 21 + 18 + 16 = 76 · Il conto vero sulla TV · «Salvalo per la prossima partita» | **Fatto**, 7 tavole |
| **C6 «Le frasi che si dicono al tavolo»** | Copertina · «Non guardarmi le carte» → «Nella Scopa le tue carte le vedi solo tu» · «Da noi si fa così» → si sceglie prima · «Tocca a me?» → «Tocca a te» sul telefono · «Quanto stiamo?» → i punti sulla TV · «L'ultima» → «Ancora una» · «A casa tua quale si dice?» | **Fatto**, 7 tavole |

## Storie: cinque sequenze da tre tavole (1080 × 1920)

Sono in `storie/`. L'adesivo si mette dall'app di Instagram nello spazio vuoto.

| Sequenza | 1 | 2 | 3 | Scopo |
|---|---|---|---|---|
| **SQ1 Da soli, adesso** | «Il treno è in ritardo. Tu hai le carte in tasca.» | Scegli il gioco, «Contro il computer» | «Da solo si gioca senza account.» Adesivo **link** | Prima partita |
| **SQ2 Il tribunale delle regole** | Orso e gufo litigano. **Sondaggio**: Vale un punto · Non vale niente | Che cos'è il re bello | Il foglio delle regole. **Link** | Commenti e idee per F10 |
| **SQ3 Chi è?** | «Chi chiede «Come si gioca?» alla quinta partita?» **Quiz**: lupo · ape · gufo · **pulcino** | «Il pulcino. Ogni famiglia ne ha uno.» | «E tu quale sei?» **Domande** | Rilancia N2 |
| **SQ4 Tocca a te** | Tavola e mano vere di N3. **Quiz**: Gioco il due · **Gioco il cinque** | «Scopa!» 4 + 1 = 5 | «La prossima la giochi tu.» **Link** | Rilancia N3 |
| **SQ5 Chi conta i punti?** | **Sondaggio**: Sempre lo stesso · Nessuno, si litiga | Il conto vero sulla TV | «Così stasera gioca anche chi contava.» **Link** | Tavolo con gli amici |
