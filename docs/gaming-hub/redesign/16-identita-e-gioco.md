# 16 · Identità comune e senso di gioco

Del 10/12/2026 (agente `evoluzione-prodotto`), su richiesta dell'utente: le sezioni sembrano statiche, piene di testo
e disegnate ognuna per conto suo. Questo documento fissa **una sola lingua visiva** per Home, scelta del gioco,
tavolo d'attesa, partita, fine partita, profilo, impostazioni e regole. Non sostituisce 05 (design system), 09
(pelle), 11 (tavolo), 13 (movimento) e 14 (entità): li lega e dice che cosa manca.

Vincoli che restano: CSS per le TV (Chromium 94-108), carte e figure disegnate da zero, testi corti
(`scrittura-desco`), mai «soldi», «scommessa», «vincita», G19 (niente che escluda la monetizzazione), movimento
ridotto rispettato (`prefers-reduced-motion`).

## 1. L'idea: tutto succede attorno a un tavolo

Desco è un tavolo. Ogni schermata è **un oggetto del tavolo**, fatto di quattro materie. Una materia vuol dire
sempre la stessa cosa.

| Materia | Token | Che cosa vuol dire | Dove |
|---|---|---|---|
| **Legno** | `--legno-tavolo`, `--legno-filo` | il bordo: qui finisce il tavolo | bordo del panno in partita, tavolo ovale d'attesa, cornice delle tessere dei giochi |
| **Panno** | `--tavolo`, `--tavolo-alto`, `--tavolo-basso` | qui si gioca | il tavolo, il fondo delle pagine |
| **Carta crema** | `--crema-50`, `--inchiostro-900` | qui si legge | fogli delle regole, schede, finestre |
| **Oro** | `--oro-400`, `--oro-200` | tocca a te, hai fatto qualcosa | pulsante principale, turno, nastri, premi, livello |

Regola: l'oro non decora. Se una cosa è d'oro, o si tocca o è appena successa.

## 2. I pezzi, uguali dappertutto

| Pezzo | Che cos'è | Stato |
|---|---|---|
| **Panno con il bordo** | il tavolo come oggetto: panno, filo avorio, bordo di legno, ombra | fatto (`tavolo.css` §2), su tutti i giochi |
| **Targa del posto** | pedina, nome, carte in mano, conti; bordo d'oro che respira quando tocca a lui | fatto (`.t-posto`), Briscola; gli altri giochi in corso |
| **Fila dei posti** | sul telefono, in tre e in quattro, gli altri stanno in fila in alto e il centro è tutto del gioco | fatto (`.t-fila`), Briscola |
| **Nastro** | il titolo di ciò che è successo: «Tocca a te», «Vince Anna», «Scopa!» | c'è (`scena.js`, `momento`) |
| **Tessera del gioco** | il gioco come carta da collezione: disegno con le sue carte, nome, persone e minuti, timbro | c'è in Home; da portare nella scelta del gioco e nella scheda |
| **Timbro** | un'etichetta corta e inclinata: «Nuovo», «Natale», «In coppia», «Con la TV» | da fare (`.timbro`) |
| **Etichetta-dato** | icona e valore: «2-4», «15'», «3 carte» | c'è (`dati.js`, doc 14) |
| **Medaglia** | un traguardo raggiunto: tondo d'oro con l'icona; grigio se manca | c'è nel cammino; da usare anche a fine partita e nel profilo |
| **Barra del cammino** | i punti verso il livello dopo, con il numero che sale | c'è (`cammino.js`) |
| **Foglio** | carta crema che sale dal basso | c'è (regole, «Chi sei») |
| **Esempio con le carte** | una regola mostrata con carte vere e una riga sola | da fare (regole, §5) |

## 3. Che cosa si muove (doc 13, senza aggiungere durate nuove)

| Quando | Che cosa succede | Livello di 13 |
|---|---|---|
| tocchi un pulsante | scende di 2 px (lo spessore) | 1 |
| tocca a qualcuno | la sua targa prende il bordo d'oro, l'alone respira ogni 1,8 s | 1 |
| qualcuno prende | lampo d'oro sulla targa, le carte volano da lui | 2 |
| cambia un conto | il numero fa un salto e torna | 1 |
| evento del gioco (Scopa, Burraco, chiusura) | nastro al centro, 1,2 s, poi sparisce | 2-3 |
| fine partita | nastro, pioggia per chi vince, punti che salgono nella barra | 3 |
| livello nuovo o traguardo | la medaglia entra con un giro, una volta sola | 3 |
| entri in una schermata | i pezzi salgono di 8 px in fila (40 ms uno dall'altro), una volta | 1 |

Con il movimento ridotto restano i cambi di colore e spariscono salti, respiri e pioggia.

## 4. Sezione per sezione

| Sezione | Oggi | Con l'identità comune |
|---|---|---|
| **Home** | logo, «Gioca», codice, tessere dei più giocati | resta; le tessere prendono la cornice di legno e il timbro |
| **Che gioco** | griglia di tessere | stesse tessere della Home; timbri («Natale», «In coppia»); filtro per persone |
| **Scheda del gioco** | disegno, tre righe, «Come si gioca» in elenco | disegno, etichette-dato, «Fai un giro di prova» in oro, regola da ricordare con un esempio di carte |
| **Tavolo d'attesa** | elenco dei giocatori in righe | il tavolo visto dall'alto: bordo di legno, le targhe ai posti, i posti liberi come sedie vuote con «Invita» |
| **Partita** | panno con il bordo, targhe, mano sotto | §2; gioco per gioco secondo 11 (T1-T9) |
| **Fine** | nastro, classifica, cammino | resta; le righe sono targhe; medaglie nuove in fila |
| **Profilo** | pedina, livello, traguardi | pedina grande su una targa, barra del cammino, medaglie (prese e da prendere) |
| **Impostazioni** | righe con «Sì / No» | restano righe, ma a gruppi con l'icona; niente frasi sotto ogni scelta se il nome basta |
| **Regole** | foglio di testo | §5 |

## 5. Le regole: meno testo, stessa sostanza

Ordine fisso, dal più importante: **in una riga → da ricordare → come si gioca → i punti → casi particolari →
varianti → fonti**. Niente regola si toglie: cambia la forma.

- **In testa, tre etichette**: persone, minuti, mazzo. Sotto, la frase del gioco.
- **«Da ricordare»**: una regola sola, con un **esempio di carte vere** accanto.
- **Passi**: al massimo cinque, una riga l'uno, ognuno con la sua icona (dare le carte, giocare, prendere, pescare,
  contare).
- **Punti**: una tabellina con le carte disegnate e il valore, non una frase.
- **Sezioni che si aprono**: «Casi particolari», «In quattro», «Parole del gioco», «Fonti». Chiuse all'inizio.
- **Varianti**: come etichette con il nome e il valore scelto al tavolo; il testo d'aiuto esce al tocco.
- **«Fai un giro di prova»** sempre in vista: è il tutorial, dentro il gioco vero (`games/prove.js`).

## 6. Che cosa è fatto, che cosa no

- Fatto e provato nel browser: panno con il bordo su tutti i giochi (telefono, computer, TV); targa e fila dei posti
  sulla Briscola. Schermate prima e dopo nella pagina privata del 10/12.
- In corso: targhe e fila per gli altri giochi; regole con esempi; tavolo d'attesa come tavolo.
- Non provato: telefoni e TV veri. DA VERIFICARE SU IPHONE.
