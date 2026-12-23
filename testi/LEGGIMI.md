# I testi di Desco

Qui ci sono tutti i testi in italiano che una persona vede o sente usando Desco: pulsanti, titoli, avvisi, errori,
regole dei giochi, voci per chi usa il lettore di schermo. Sono **7835 testi** in **98 file**, uno per
schermata o per gioco. Il file `tutti.csv` li contiene tutti insieme.

Questa cartella è una copia per lavorare: l'app non la legge. Quando hai scritto i testi nuovi, l'agente li porta
nell'app con un comando.

## Come sono fatti i file

Ogni file è una tabella. Ogni riga è un testo.

| Colonna | Che cosa c'è | Si tocca? |
|---|---|---|
| `id` | Il codice della riga. Serve a ritrovare il testo nell'app. | No |
| `dove` | La schermata o il gioco. | No |
| `tipo` | Pulsante, titolo, frase, avviso, errore, regola, voce per lettore di schermo… | No |
| `testo` | Il testo di oggi. | No |
| `nuovo` | **Il tuo testo.** Vuota vuol dire «resta com'è». | **Sì** |
| `note` | Avvisi per quella riga: segnaposto, lunghezza. | No |

## Come cambiare un testo

Scegli il modo più comodo.

**Su GitHub, senza scaricare niente**

1. Apri il file della schermata (per esempio `01-inizio-e-menu.csv`).
2. Tocca la matita in alto a destra.
3. Trova la riga. Le colonne sono separate da virgole: il testo nuovo va fra la penultima e l'ultima virgola della riga.
4. Se il testo nuovo contiene una virgola, mettilo fra virgolette doppie: `"Prima pesca, poi scarta."`
5. Tocca «Commit changes».

**Con un foglio di calcolo (più comodo per tanti testi)**

1. Apri il file su GitHub e tocca «Download raw file» (la freccia in giù).
2. Aprilo con Google Fogli (File → Importa) o con Excel.
3. Scrivi nella colonna `nuovo`.
4. Salva come CSV (in Google Fogli: File → Scarica → Valori separati da virgola).
5. Ricarica il file su GitHub («Add file» → «Upload files») oppure mandalo all'agente in chat.

**In chat**

Scrivi all'agente il testo di oggi e quello che vuoi al suo posto. Vale anche un elenco.

## Che cosa non toccare

- **La colonna `id`** e la colonna `testo`: servono a ritrovare la riga. Se cambiano, la riga viene rifiutata.
- **I segnaposto `{1}`, `{2}`…**: al loro posto il programma mette un nome o un numero. Per esempio in
  «Tocca a {1}» il programma scrive «Tocca a Lucia». Nel testo nuovo devono esserci tutti, una volta ciascuno. Puoi
  spostarli nella frase. La colonna `note` dice che cosa sono.
- **I segni fra `<` e `>`**, come `<b>` e `</b>` (grassetto): lasciali attorno alle parole giuste.
- Nelle regole `**parola**` vuol dire grassetto.

## Da sapere

- Lo stesso testo può comparire in più file (per esempio «Indietro»). Ogni file ha la sua riga: se vuoi cambiarlo
  dappertutto, cambialo in ogni file. Dentro lo stesso file compare una volta sola, e la nota dice quante volte è usato.
- Le parole dei conti hanno due righe, singolare e plurale: «carta» e «carte», «punto» e «punti».
- Una riga con la nota «DA CONTROLLARE» forse non è un testo che si vede: nel dubbio lasciala vuota.
- Il tipo «etichetta» vuol dire poche parole: spesso è un pulsante o un dato. Tienile corte come sono.
- Alcune frasi sono in pezzi, perché in mezzo c'è un link o un nome: «Ho letto» e «l’informativa» sono due righe.
- I pulsanti hanno poco spazio: di norma due o tre parole. Se la frase giusta è più lunga, scrivila: lo spazio si trova.
- L'apostrofo giusto è ’ (quello curvo). Se scrivi ' viene corretto da solo.

## Come arrivano nell'app

1. Tu riempi la colonna `nuovo` e lo dici all'agente.
2. L'agente lancia `npm run testi:applica -- --prova`: vede che cosa cambierebbe, senza toccare niente.
3. Poi `npm run testi:applica`: i testi entrano nell'app. Le righe che non vanno (un segnaposto mancante, un testo
   che nel frattempo è cambiato) restano fuori e l'agente ti dice quali e perché.
4. L'agente controlla che le prove passino e pubblica.
5. I file di questa cartella si rigenerano: il testo nuovo passa nella colonna `testo` e `nuovo` torna vuota.

Per rigenerare i file dopo che l'app è cambiata: `npm run testi:estrai`. I testi nuovi già scritti e non ancora
applicati restano al loro posto.

## I file

| File | Che cosa contiene | Righe |
|---|---|---|
| [`01-inizio-e-menu.csv`](01-inizio-e-menu.csv) | Inizio, menu, scelta del gioco, «Come funziona» | 170 |
| [`02-tavolo-prima-del-via.csv`](02-tavolo-prima-del-via.csv) | Il tavolo prima del via: nome, posti, invito, fogli e menu «⋯» | 232 |
| [`03-partita.csv`](03-partita.csv) | La partita: frasi comuni a tutti i giochi, conti, TV | 172 |
| [`04-fine-partita-e-cammino.csv`](04-fine-partita-e-cammino.csv) | Fine partita, «Controlla la partita», cammino, Descoin | 116 |
| [`05-pagina-delle-regole.csv`](05-pagina-delle-regole.csv) | La pagina delle regole (la cornice, non le regole) | 54 |
| [`06-leghe.csv`](06-leghe.csv) | Leghe tra amici | 315 |
| [`07-account.csv`](07-account.csv) | Account | 189 |
| [`08-tv-e-trasmissione.csv`](08-tv-e-trasmissione.csv) | Collega la TV | 26 |
| [`09-altre-schermate.csv`](09-altre-schermate.csv) | Altre schermate | 365 |
| [`10-gioco-asino.csv`](10-gioco-asino.csv) | Asino: partita, scelte prima del via, errori di mossa | 105 |
| [`10-gioco-backgammon.csv`](10-gioco-backgammon.csv) | Backgammon: partita, scelte prima del via, errori di mossa | 97 |
| [`10-gioco-briscola.csv`](10-gioco-briscola.csv) | Briscola: partita, scelte prima del via, errori di mossa | 55 |
| [`10-gioco-briscola-chiamata.csv`](10-gioco-briscola-chiamata.csv) | Briscola chiamata: partita, scelte prima del via, errori di mossa | 65 |
| [`10-gioco-burraco.csv`](10-gioco-burraco.csv) | Burraco: partita, scelte prima del via, errori di mossa | 148 |
| [`10-gioco-cavadduzzu.csv`](10-gioco-cavadduzzu.csv) | Cavadduzzu: partita, scelte prima del via, errori di mossa | 77 |
| [`10-gioco-cirulla.csv`](10-gioco-cirulla.csv) | Cirulla: partita, scelte prima del via, errori di mossa | 47 |
| [`10-gioco-cucu.csv`](10-gioco-cucu.csv) | Cucù: partita, scelte prima del via, errori di mossa | 234 |
| [`10-gioco-dama.csv`](10-gioco-dama.csv) | Dama: partita, scelte prima del via, errori di mossa | 52 |
| [`10-gioco-diecimila.csv`](10-gioco-diecimila.csv) | Diecimila: partita, scelte prima del via, errori di mossa | 60 |
| [`10-gioco-domino.csv`](10-gioco-domino.csv) | Domino: partita, scelte prima del via, errori di mossa | 68 |
| [`10-gioco-mercante-in-rete.csv`](10-gioco-mercante-in-rete.csv) | Mercante in fiera: partita, scelte prima del via, errori di mossa | 204 |
| [`10-gioco-mimi.csv`](10-gioco-mimi.csv) | Mimi: partita, scelte prima del via, errori di mossa | 722 |
| [`10-gioco-nomi-cose-citta.csv`](10-gioco-nomi-cose-citta.csv) | Nomi, cose, città: partita, scelte prima del via, errori di mossa | 146 |
| [`10-gioco-oca.csv`](10-gioco-oca.csv) | Gioco dell’oca: partita, scelte prima del via, errori di mossa | 80 |
| [`10-gioco-quiz.csv`](10-gioco-quiz.csv) | Quiz delle feste: partita, scelte prima del via, errori di mossa | 719 |
| [`10-gioco-ramino.csv`](10-gioco-ramino.csv) | Ramino: partita, scelte prima del via, errori di mossa | 53 |
| [`10-gioco-rubamazzo.csv`](10-gioco-rubamazzo.csv) | Rubamazzo: partita, scelte prima del via, errori di mossa | 50 |
| [`10-gioco-scacchi.csv`](10-gioco-scacchi.csv) | Scacchi: partita, scelte prima del via, errori di mossa | 67 |
| [`10-gioco-scala-40.csv`](10-gioco-scala-40.csv) | Scala 40: partita, scelte prima del via, errori di mossa | 129 |
| [`10-gioco-scopa.csv`](10-gioco-scopa.csv) | Scopa: partita, scelte prima del via, errori di mossa | 70 |
| [`10-gioco-scopa-15.csv`](10-gioco-scopa-15.csv) | Scopa a 15: partita, scelte prima del via, errori di mossa | 14 |
| [`10-gioco-scopone.csv`](10-gioco-scopone.csv) | Scopone: partita, scelte prima del via, errori di mossa | 71 |
| [`10-gioco-sette-e-mezzo.csv`](10-gioco-sette-e-mezzo.csv) | Sette e mezzo: partita, scelte prima del via, errori di mossa | 146 |
| [`10-gioco-solitario.csv`](10-gioco-solitario.csv) | Solitario: partita, scelte prima del via, errori di mossa | 54 |
| [`10-gioco-tombola.csv`](10-gioco-tombola.csv) | Tombola: partita, scelte prima del via, errori di mossa | 379 |
| [`10-gioco-traversone.csv`](10-gioco-traversone.csv) | Traversone: partita, scelte prima del via, errori di mossa | 72 |
| [`10-gioco-trentuno.csv`](10-gioco-trentuno.csv) | Trentuno: partita, scelte prima del via, errori di mossa | 132 |
| [`10-gioco-tressette.csv`](10-gioco-tressette.csv) | Tressette: partita, scelte prima del via, errori di mossa | 102 |
| [`20-catalogo.csv`](20-catalogo.csv) | Catalogo: nomi dei giochi, frasi brevi, famiglie | 254 |
| [`30-regole-asino.csv`](30-regole-asino.csv) | Regole di Asino | 34 |
| [`30-regole-backgammon.csv`](30-regole-backgammon.csv) | Regole di Backgammon | 57 |
| [`30-regole-briscola.csv`](30-regole-briscola.csv) | Regole di Briscola | 46 |
| [`30-regole-briscola-chiamata.csv`](30-regole-briscola-chiamata.csv) | Regole di Briscola chiamata | 57 |
| [`30-regole-burraco.csv`](30-regole-burraco.csv) | Regole di Burraco | 58 |
| [`30-regole-cavadduzzu.csv`](30-regole-cavadduzzu.csv) | Regole di Cavadduzzu | 35 |
| [`30-regole-cirulla.csv`](30-regole-cirulla.csv) | Regole di Cirulla | 60 |
| [`30-regole-comuni.csv`](30-regole-comuni.csv) | Regole: frasi comuni a più giochi | 9 |
| [`30-regole-cucu.csv`](30-regole-cucu.csv) | Regole di Cucù | 56 |
| [`30-regole-dama.csv`](30-regole-dama.csv) | Regole di Dama | 39 |
| [`30-regole-diecimila.csv`](30-regole-diecimila.csv) | Regole di Diecimila | 36 |
| [`30-regole-domino.csv`](30-regole-domino.csv) | Regole di Domino | 36 |
| [`30-regole-mercante-in-rete.csv`](30-regole-mercante-in-rete.csv) | Regole di Mercante in fiera | 38 |
| [`30-regole-mimi.csv`](30-regole-mimi.csv) | Regole di Mimi | 49 |
| [`30-regole-nomi-cose-citta.csv`](30-regole-nomi-cose-citta.csv) | Regole di Nomi, cose, città | 48 |
| [`30-regole-oca.csv`](30-regole-oca.csv) | Regole di Gioco dell’oca | 50 |
| [`30-regole-quiz.csv`](30-regole-quiz.csv) | Regole di Quiz delle feste | 41 |
| [`30-regole-ramino.csv`](30-regole-ramino.csv) | Regole di Ramino | 58 |
| [`30-regole-rubamazzo.csv`](30-regole-rubamazzo.csv) | Regole di Rubamazzo | 37 |
| [`30-regole-scacchi.csv`](30-regole-scacchi.csv) | Regole di Scacchi | 37 |
| [`30-regole-scala-40.csv`](30-regole-scala-40.csv) | Regole di Scala 40 | 53 |
| [`30-regole-scopa.csv`](30-regole-scopa.csv) | Regole di Scopa | 39 |
| [`30-regole-scopa-15.csv`](30-regole-scopa-15.csv) | Regole di Scopa a 15 | 36 |
| [`30-regole-scopone.csv`](30-regole-scopone.csv) | Regole di Scopone | 38 |
| [`30-regole-sette-e-mezzo.csv`](30-regole-sette-e-mezzo.csv) | Regole di Sette e mezzo | 46 |
| [`30-regole-solitario.csv`](30-regole-solitario.csv) | Regole di Solitario | 38 |
| [`30-regole-tombola.csv`](30-regole-tombola.csv) | Regole di Tombola | 46 |
| [`30-regole-traversone.csv`](30-regole-traversone.csv) | Regole di Traversone | 47 |
| [`30-regole-trentuno.csv`](30-regole-trentuno.csv) | Regole di Trentuno | 49 |
| [`30-regole-tressette.csv`](30-regole-tressette.csv) | Regole di Tressette | 52 |
| [`35-prova-asino.csv`](35-prova-asino.csv) | Giro di prova di Asino | 5 |
| [`35-prova-backgammon.csv`](35-prova-backgammon.csv) | Giro di prova di Backgammon | 5 |
| [`35-prova-briscola.csv`](35-prova-briscola.csv) | Giro di prova di Briscola | 9 |
| [`35-prova-burraco.csv`](35-prova-burraco.csv) | Giro di prova di Burraco | 6 |
| [`35-prova-cavadduzzu.csv`](35-prova-cavadduzzu.csv) | Giro di prova di Cavadduzzu | 5 |
| [`35-prova-cirulla.csv`](35-prova-cirulla.csv) | Giro di prova di Cirulla | 6 |
| [`35-prova-comune.csv`](35-prova-comune.csv) | Giro di prova di comune | 77 |
| [`35-prova-cucu.csv`](35-prova-cucu.csv) | Giro di prova di Cucù | 7 |
| [`35-prova-dama.csv`](35-prova-dama.csv) | Giro di prova di Dama | 4 |
| [`35-prova-diecimila.csv`](35-prova-diecimila.csv) | Giro di prova di Diecimila | 4 |
| [`35-prova-domino.csv`](35-prova-domino.csv) | Giro di prova di Domino | 5 |
| [`35-prova-mimi.csv`](35-prova-mimi.csv) | Giro di prova di Mimi | 5 |
| [`35-prova-oca.csv`](35-prova-oca.csv) | Giro di prova di Gioco dell’oca | 4 |
| [`35-prova-quiz.csv`](35-prova-quiz.csv) | Giro di prova di Quiz delle feste | 4 |
| [`35-prova-ramino.csv`](35-prova-ramino.csv) | Giro di prova di Ramino | 6 |
| [`35-prova-rubamazzo.csv`](35-prova-rubamazzo.csv) | Giro di prova di Rubamazzo | 10 |
| [`35-prova-scacchi.csv`](35-prova-scacchi.csv) | Giro di prova di Scacchi | 4 |
| [`35-prova-scopa.csv`](35-prova-scopa.csv) | Giro di prova di Scopa | 5 |
| [`35-prova-scopone.csv`](35-prova-scopone.csv) | Giro di prova di Scopone | 5 |
| [`35-prova-solitario.csv`](35-prova-solitario.csv) | Giro di prova di Solitario | 5 |
| [`35-prova-tombola.csv`](35-prova-tombola.csv) | Giro di prova di Tombola | 7 |
| [`35-prova-traversone.csv`](35-prova-traversone.csv) | Giro di prova di Traversone | 8 |
| [`35-prova-trentuno.csv`](35-prova-trentuno.csv) | Giro di prova di Trentuno | 5 |
| [`35-prova-tressette.csv`](35-prova-tressette.csv) | Giro di prova di Tressette | 8 |
| [`40-giocatore.csv`](40-giocatore.csv) | Giocatore: traguardi, reazioni, frasi pronte | 71 |
| [`50-app-android.csv`](50-app-android.csv) | App Android | 36 |
| [`51-app-tv-samsung.csv`](51-app-tv-samsung.csv) | App per la TV Samsung | 5 |
| [`90-errori-del-tavolo.csv`](90-errori-del-tavolo.csv) | Errori del tavolo e nomi dei computer | 77 |
| [`95-altro.csv`](95-altro.csv) | Altro | 1 |
| [`tutti.csv`](tutti.csv) | Tutto insieme | 7835 |
