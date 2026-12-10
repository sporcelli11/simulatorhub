# 15 · Ordine delle schermate (09/12/2026)

Richiesta dell'utente (09/12, sul tavolo prima del «Via!»): le informazioni sono messe lì sparse, senza sezioni, senza
gerarchia, senza un perché per posizione, misura e grassetto. «11 punti» fa parte delle regole ma sta da solo.
Pagina privata con prima e dopo: «Desco · ordine nelle schermate» (https://claude.ai/artifact/GRjcMY8JBetbuUT23Mirmb).
L'utente ha scelto «Ok, applica a tutte» (09/12, 23:14).

## Le regole del sistema

1. **Una scheda per ogni domanda della schermata**, con il suo titolo: chi gioca, con quali regole, dove si vede. La
   scheda è incassata nel panno (`.sezione`, `sezioneHTML()` di `apps/hub/src/salotto.js`). Dentro, le righe non hanno
   un fondo loro: le divide un filo.
2. **Quattro misure di testo, ognuna con un compito**:
   1. titolo dello schermo (Lilita, `--fs-6`; sul tavolo è il gioco nella barra) · uno solo;
   2. titolo della scheda (Lilita 20, avorio) · dice la domanda;
   3. voce (Atkinson 700, 17) · un nome, un valore scelto · **il grassetto è solo qui**;
   4. nota (Atkinson 400, 15, `--testo-2`) · ruolo, etichetta, spiegazione.
3. **Una sola azione principale**, in fondo (`.azione-schermo`), piena di colore («Via!», «Gioca»). Le altre azioni
   hanno il contorno o sono una parola sottolineata (in alto a destra della scheda: `.sezione-azione`).
4. **Ogni riga: chi o che cosa a sinistra, una sola azione a destra.** Esempio: il computer ha il chip del livello, e
   «Togli» sta nel suo foglio, non sulla riga.
5. **L'oro ha tre usi soli**: chi decide (capotavola), la scelta fatta, l'azione principale.

I titoli delle schede non contano nel tetto delle parole del tavolo (09 §2.5): ordinano, non spiegano.

## Inventario (09/12) e stato

| Schermata | Problema | Stato |
| --- | --- | --- |
| Tavolo prima del «Via!» (capotavola, ospite) | niente sezioni; «11 punti» sembra un pulsante a sé; «Regole» tondo isolato; nomi grandi come titoli | fatto (passo 49) |
| Foglio «Regole» del tavolo | scegliere e leggere le regole mescolati; tre titoli di misura quasi uguale | fatto (passo 49) |
| Menu «⋯» del tavolo | cose del tavolo e del telefono insieme, senza titolo di gruppo | fatto (passo 49) |
| Scheda del gioco | «Regole» grande quasi come «Gioca» | fatto (passo 49) |
| Come funziona | domande come muro di grassetto; link in fondo sparsi | fatto (passo 49) |
| Il tuo mazzo | «Numero nell'angolo» in riga con i pulsanti | fatto (passo 49) |
| Come ti chiami? | chi c'è, nomi pronti, nome e animale centrati senza gruppi | fatto (passo 49) |
| Inizio, catalogo, categorie | hanno già gli scaffali con il titolo | da ritoccare poco |

Come è stato fatto: foglio Regole con «Le vostre regole» in una sezione (etichette come note, «Altre regole» con la
freccia); menu «⋯» con «Il tavolo» e «Questo telefono», «Lascia il tavolo» in fondo; scheda del gioco con «Come si
gioca» in una sezione e «Tutte le regole» come parola; Come funziona con «In tre passi», «Domande», «Altro» e «Gioca»
in fondo; Il tuo mazzo con «Che carte vedi»; Come ti chiami con «Al tavolo» (chi entra) e «Chi sei», «Siediti» in fondo.
`sezioneHTML()` sta in `apps/hub/src/dati.js`.

Il tavolo durante la partita resta al lavoro sul tavolo di gioco (thread «Rifare il tavolo di gioco sul telefono»).
