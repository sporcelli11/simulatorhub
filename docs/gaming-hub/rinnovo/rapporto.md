# Rapporto finale · rinnovo dei giochi di Natale (22/12/2026)

Ramo `claude/project-thread-0xr3md`. **Niente è pubblicato**: il sito resta quello di prima finché Sergio non dice di sì.
Il piano editoriale (sezione 9 del brief) è di un altro gruppo di lavoro.

## A. In breve

- Gli 11 giochi di Natale sono stati studiati ognuno da uno specialista. Su 89 proposte: 49 approvate, 19 approvate con
  modifiche, 17 rimandate, 4 scartate, ognuna con il motivo (`decisioni.md`). Le 68 approvate sono realizzate.
- Il **Cucù** ha un tavolo sempre rotondo, scambi che si vedono, una scoperta con il fiato sospeso, tre regolamenti con un
  nome e il **Morto** completo: chi è fuori prova a far parlare i vivi e può rientrare, con un arbitro e tutto scritto.
- Il tempo lo tiene il tavolo: nessuna partita resta ferma ad aspettare un telefono preciso.
- La revisione indipendente non ha trovato una sola carta altrui in 457.894 viste.

## B. I giochi

| Gioco | Che cosa non andava | Che cosa c'è adesso |
|---|---|---|
| Cucù / Il Morto | Posti in griglia; il Morto si evitava negando; chi rientrava vedeva una carta non sua | Tavolo rotondo da 3 a 20; accusa, risposta, arbitro; «Di casa», «Il Morto», «Classico»; pari finale; pronostico di chi è fuori |
| Tombola | Voce che diceva solo il numero; riga pronta senza premio | «Novanta: la paura!», dodici scene, «Ti serve il 37», fagioli con il dito, grido, «Il mio numero» |
| Sette e mezzo | Risultati tutti insieme; «Carta» era un gesto nascosto | La carta si sfila, resa dei conti uno alla volta, banco che gira (opzione), pulsante «Carta», chi aspetta grida «Carta!» o «Stai!» |
| Trentuno | A mazzo finito qualcuno perdeva il turno; si bussava per sbaglio | Ultimo giro intero, due colpi per bussare, candele, scoperta con il cuore, mazzo e pozzo sul panno, rientro (opzione) |
| Asino | L'asino si scopriva in un istante | Il dito sulla carta, finale a due, penitenza scelta da chi si salva (opzione) |
| Oca | Un tabellone come un foglio di calcolo; telefono vuoto | Una strada a spirale disegnata, tiro in tre tempi, la strada davanti a te, dadi con il dito |
| Quiz delle feste | Il tempo lo teneva un telefono; sei domande sbagliate | Va avanti da sé, scoperta in tre colpi, domande corrette e 19 nuove |
| Mimi | Il turno non finiva mai a 0:00 | Tempo del tavolo, teatrino, 614 parole (153 di Natale), da 3 a 8 ognuno per sé |
| Nomi, cose, città | Parole tagliate a metà; tabella finale | Conto di 20 secondi, una parola enorme alla volta, «Contestata!», categorie di Natale (opzione) |
| Cavadduzzu | L'arrivo non si vedeva; due cavalli all'indietro | Ippodromo con cavalli disegnati, fotofinish, palio di tre corse (opzione), «Curri!» |
| Mercante in fiera | Il mercante chiudeva l'asta quando voleva; il primo premio non si vedeva | «E uno… e due… e tre!» battuto dal tavolo, «Me la vendi?», premi uno alla volta |

## C. Telefono e TV
Scene che non coprono le carte, foglio della fine sempre intero, misure ferme mentre si legge, telefono che usa tutto il
panno, «Silenzioso» che spegne ogni vibrazione, doppio tocco ignorato, regole attive dette con un nome (`ux-ui.md` §11).

## D. Regole nuove
Le regole di base sono quelle di prima. Ogni variante è un'opzione spenta con scritto da dove viene. Due correzioni valgono
per tutti: l'ultimo giro del Trentuno e la riga già pronta della Tombola. Le situazioni del brief:
- **Situazione 2, il morto che fa parlare**: documentata a Bari, realizzata. Decide l'accusato, poi il mazziere, poi chi ha
  aperto il tavolo. Un'accusa per mano, tempi del tavolo, ogni rientro resta scritto con chi ha deciso.
- **Situazione 1, il pari finale**: le fonti danno quattro soluzioni e ci sono tutte. Il rientro di un solo eliminato non ha
  fonti e non c'è: non l'abbiamo inventato.

## E. Movimento ed effetti
Presentazione, podio e coriandoli comuni; in ogni gioco i suoi momenti (sezioni «Realizzato»). Tutto è disegnato nel codice,
senza librerie nuove, con «meno movimento» rispettato. Da fare: suoni sulla TV (PRD-28), li sceglie Sergio.

## F. Piano editoriale
Lo cura l'altro gruppo. Dopo la pubblicazione vanno rifatti i video di Tombola, Cavadduzzu e Cucù, che mostrano le schermate vecchie.

## G. Prove
Tutto in sviluppo (L0 e L1), sulla versione finale del 22/12:

| Prova | Esito |
|---|---|
| `npm test` | 2186 prove: 2184 verdi, 0 rosse, 1 saltata, 1 «da fare», 97 secondi |
| `npm run build` | riuscita |
| `hub-giochi` (partita intera con TV, telefoni e computer) | 12 giochi, 0 errori; rifatta dopo le ultime correzioni per Cucù, Tombola, Mercante, Sette e mezzo, Trentuno e Quiz |
| `hub-prova` (giro di prova su telefono, telefono piccolo e computer) | 11 giochi di Natale, 0 errori |
| `hub-partita` (parole, misure, contrasti, sovrapposizioni, fine partita) | 1014 controlli verdi, 0 rossi |
| `hub-regole` (foglio «Regole» del salotto, ogni gioco, tre schermi) | 156 controlli verdi, 0 rossi |
| `hub-gesti-giochi` (solo toccando e solo trascinando) | tutti i giochi della prova finiscono la partita |
| Leghe, tavolo, trasmissione, rete, uscita, sostituto, sigillo, consenso | verdi |
| Privacy, due revisioni indipendenti | 777 partite, 457.894 viste, nessuna carta altrui; 717.292 vite o rientri chiesti da chi non può, 0 accettati |
| Fluidità con il processore rallentato di quattro volte | Cucù sulla TV 57 fotogrammi al secondo; un tocco risponde in 84 ms |

Gli ultimi difetti veri, chiusi oggi: il trascinamento del Cucù (D23), l'acquisto sbagliato nel Mercante (D26) e la scelta del
regolamento del Cucù, che non si vedeva (D28: le prove di prima non aprivano quel foglio, ora sì). Elenco completo in `qa.md`.

Lint e controllo dei tipi: il progetto non li ha. Al loro posto c'è il controllo della sintassi di tutti i sorgenti (verde).

## H. Backlog
`docs/organizzazione/attivita/prodotto.json`: PRD-25 (questo lavoro, aspetta il sì), PRD-26 (telefoni e TV veri, alta), da
PRD-27 a PRD-33 (rimandate, con il criterio di fine).

## I. Che cosa resta aperto
- **Niente è stato provato su telefoni, TV o iPhone veri**, né con persone vere: durate e divertimento sono stime.
- «Controlla la partita» può non tornare per le partite in corso mentre si pubblica: si pubblica senza tavoli aperti.
- «Curri!» in 20 fa circa 410 salvataggi a corsa invece di 40: da guardare nei consumi di Cloudflare.
- Molte fonti sono state lette come estratti dei motori di ricerca: le regole con una fonte sola sono opzioni spente.
- Se una persona lascia il Mercante in fiera la partita si chiude per tutti (non c'è il computer che la sostituisce).
- Difetti piccoli lasciati: `qa.md`, ultima parte (PRD-33).
- Finali non visti fino in fondo nella revisione: Tombola e Oca con la partita intera, i Mimi a squadre, il Quiz in 30.
