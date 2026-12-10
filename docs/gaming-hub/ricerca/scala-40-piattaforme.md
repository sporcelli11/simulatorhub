# Scala 40: regole e piattaforme a confronto

Ricerca del 10/12/2026 (agente `evoluzione-prodotto`). Serve a controllare che la Scala 40 di Desco dica in modo
esplicito quale regola applica, e a documentare la scelta sulla «mano ferma».

## 1. Metodo e limiti

- **Letto per intero**: le pagine dell'elenco al §2, scaricate il 10/12/2026. La pagina di pagat.com è stata letta
  con Apify (`apify/web-fetch`); le ricerche sono state fatte con Apify (`apify/web-search`) e con la ricerca web.
  Il sito della federazione rifiuta la lettura da Apify (errore 403): il codice di gara è stato scaricato in modo
  diretto. Il regolamento FISCA (artt. 1-9) era già stato letto il 04/12/2026 ed è citato in `games/scala-40/rules.js`.
- **Non osservato**: nessuna partita vera sulle piattaforme degli altri. Chiedono un'iscrizione o un'app da
  installare, e qui non si creano account né si mandano dati personali. Quello che si dice del loro comportamento
  viene dalle loro pagine di regole, dalle domande frequenti e dalle schede degli store. Va letto come «dichiarato»,
  non come «visto».
- **Osservato davvero**: le partite di Desco. 5.100 partite simulate al tavolo vero (300 per gioco, di cui 300 di
  Scala 40 con posti e varianti a caso): `docs/qa/partite-simulate.md`.
- Nel repository non entra nessuna schermata degli altri prodotti.

## 2. Fonti lette

| Fonte | Pagina | Che cos'è |
|---|---|---|
| FISCA, regolamento | fisca.it/regolamento_scala.html (letto il 04/12) | regole ufficiali, artt. 1-9 |
| FISCA, codice di gara | fisca.it, «Codice di gara» | tornei: posti, mazziere, tempi, irregolarità, coppie |
| FISCA, «Scala40 Online» | fisca.it | indica Ludopoli come sito che segue il regolamento |
| pagat.com | pagat.com/rummy/scala40.html | regole e 14 varianti, in inglese |
| Wikipedia | it.wikipedia.org/wiki/Scala_40 | riassume la FISCA, con varianti |
| Giochi Più (Spaghetti Interactive) | giochipiu.it/giochi/scala40/regole · scala40piu.it/faq · scheda Google Play | regole e domande frequenti dell'app |
| Ludopoli | pagina del gioco e domande frequenti | disconnessioni, abbandoni, classifiche |
| Scala 40 La Sfida (Whatwapp) | scheda App Store | modi di gioco e recensioni |
| Scala 40 (app66studios) | scheda Google Play | gioco senza iscrizione |
| BetFlag | info.betflag.it, scheda Scala 40 | regole del tavolo in rete |
| Eurobet | eurobet.it, scheda Scala 40 | regole del tavolo in rete |
| Assopoker, Betnero, Playiro, FantaCarte | pagine di regole | guide |

Pagine scaricate ma vuote o inutili (solo menu o pagina bloccata): Lottomatica, ePlay24, DimPoker.

## 3. Regola per regola

«Tutte» vuol dire: FISCA, pagat, Wikipedia e le piattaforme lette sono d'accordo.

| Punto | Che cosa dicono le fonti | Desco |
|---|---|---|
| Carte | Tutte: due mazzi francesi, 108 carte con 4 jolly | uguale |
| Giocatori | FISCA e pagat: da 2 a 6. Codice di gara: tavoli da 4. In rete quasi sempre 2 o 4 (Whatwapp, Giochi Più, Eurobet «fino a 4»); Ludopoli da 2 a 6 | da 2 a 6, ognuno per sé |
| Coppie | Codice di gara, allegato A: tornei a coppie a «punti partita». Eurobet: coppie in 4 | **non c'è** (dichiarato in `rules.js`) |
| Distribuzione | Tutte: 13 carte a testa, una alla volta, in senso orario; una carta scoperta apre il pozzo, il resto è il tallone. Wikipedia: se la carta scoperta è un jolly si rimette nel mazzo | uguale, con la regola del jolly di Wikipedia |
| Mazziere | Codice di gara: comincia chi ha estratto la carta più alta, il mazziere è alla sua destra, poi il mazzo gira. pagat: il mazzo passa a sinistra | a sorte il primo, poi a sinistra |
| Pesca | Tutte: dal tallone. Dal pozzo solo chi ha aperto, e la carta va usata subito | uguale (FISCA art. 5.4) |
| Scarto per aprire | FISCA art. 9a, pagat, BetFlag, Giochi Più, Ludopoli: variante. Chi non ha aperto prende lo scarto solo se apre subito usandolo | variante «Prendere lo scarto per aprire?», di solito No |
| Scala | Tutte: da 3 carte dello stesso seme in fila; asso prima del 2 o dopo il re, mai in mezzo. BetFlag, Giochi Più: fino a 14 carte con il jolly | uguale |
| Tris | Tutte: 3 o 4 carte uguali di semi diversi | uguale |
| Jolly | FISCA, pagat, Wikipedia, FantaCarte: uno solo per gioco, dichiara la carta che sostituisce. pagat cita la variante con più jolly | uno per gioco |
| Jolly sostituito | FISCA ed Eurobet: va usato subito in un gioco. pagat: si può anche tenere in mano | FISCA |
| Apertura | Tutte: almeno 40 punti nello stesso turno, con giochi nuovi (Playiro: non valgono le carte attaccate) | uguale |
| Apertura senza jolly | FISCA art. 9c: variante | variante, di solito No |
| Attaccare | Tutte: solo dopo l'apertura, ai giochi di chiunque | uguale |
| Scarto che si attacca | FISCA art. 5.4 e Playiro: vietato, salvo per chiudere; in due chi ha aperto può. pagat: vietato solo a chi non ha aperto. Codice di gara: 10 o 30 punti di penalità | FISCA: la mossa non è permessa |
| Chiusura | Tutte: si scarta l'ultima carta. FISCA art. 6.2, BetFlag, codice di gara: mai senza scarto. pagat cita la variante senza scarto | con lo scarto |
| Primo giro | FISCA art. 6.5, BetFlag, pagat: non si chiude. pagat cita la variante opposta | non si chiude |
| Chiusura in mano | FISCA art. 9b, Betnero, FantaCarte, pagat: variante, gli altri contano doppio. Wikipedia e Giochi Più: vale anche sotto i 40 punti | due varianti separate, di solito No |
| Punti | Tutte: carte rimaste in mano; jolly 25, asso 11, figure 10. pagat cita la variante J 11, Q 12, K 13, A 14 | uguale; la variante non c'è |
| Chi non ha aperto | pagat, Wikipedia: variante, conta 100 | variante, di solito No |
| Fine partita | Tutte: a 101 si esce, vince l'ultimo. Varianti: 151 (pagat, Eurobet), 201 (FISCA art. 8), una mano sola (pagat; Whatwapp «partita veloce») | 101 (di solito), 201, una mano sola. **151 non c'è** |
| Rientro | pagat: «molti» fanno rientrare chi arriva al limite con i punti del più alto | variante, di solito «Esce» |
| Tallone finito | Tutte (FISCA art. 6.4, pagat, Wikipedia, BetFlag, Eurobet, FantaCarte): il pozzo, tranne l'ultimo scarto, si rimescola e torna tallone | uguale |
| Tempo per la mossa | Codice di gara: 30 secondi con meno di 4 carte, 1 minuto con meno di 8, 2 minuti con 8 o più | nessun tempo al tavolo fra amici |

## 4. La mano che non finisce

- **Nessuna fonte dà una regola.** FISCA, pagat, Wikipedia e le piattaforme dicono solo che il pozzo si rimescola,
  senza dire quante volte.
- **Il caso esiste anche altrove.** Una recensione sull'App Store di un'altra app racconta una «partita infinita, con
  combinazioni che impedivano la chiusura, mazzo terminato 3 volte». È una voce sola, di un giocatore: vale come
  indizio.
- **Due regole vicine**, tutte e due lette:
  - codice di gara FISCA art. 8: quando il tempo del torneo finisce si completa il giro e «si contano i punti
    realizzati sino a quel momento». È il modello di una mano che finisce senza chiusura, con le carte in mano che
    si pagano;
  - pagat, variante «Four of a kind is discarded»: il tris completo di quattro carte va nel pozzo, così le sue carte
    tornano nel tallone quando si rimescola. Toglie una parte del problema, perché la mano ferma nasce proprio dai
    tris completi a cui non si attacca niente.
- **Desco** (decisione dell'utente del 10/12/2026, scelta 1): se il pozzo è stato rimescolato due volte di fila senza
  che nessuno abbia calato, attaccato o sostituito un jolly, alla terza la mano finisce e ognuno conta le carte in
  mano. Nessuno ha chiuso, quindi nessuno segna zero per la chiusura.
- **Misurato**: prima della regola 2 partite su 120 fra computer non finivano; dopo, 0 su 120 e 0 su 300 nel
  simulatore.

## 5. Dove Desco è diverso, e che cosa si può fare

Sono proposte. Aggiungere una variante è una decisione dell'utente.

1. **Limite a 151 punti.** Lo citano pagat ed Eurobet. Oggi ci sono 101, 201 e una mano sola. Costa poco: un valore
   in più nella variante «Si esce a».
2. **Coppie in quattro.** C'è nel codice di gara FISCA (allegato A) e su Eurobet. È un lavoro vero: punti partita,
   compagno di fronte, fine a 3 punti vittoria.
3. **Tempo per la mossa.** In torneo c'è. Fra amici al tavolo non serve; servirà se arrivano tavoli con sconosciuti.
4. **Poker scartato nel pozzo** (pagat). Sarebbe un'alternativa alla regola della mano ferma. Non serve più.

Tutto il resto coincide con la FISCA, e dove le fonti differiscono `rules.js` dice quale lettura è stata scelta.

## 6. Come si comportano le piattaforme (dichiarato da loro)

- **Scelte prima della partita**: numero di giocatori (2 o 4), partita breve o a 101, tavolo privato con gli amici,
  partita contro il computer. Ludopoli aggiunge la variante dell'apertura con lo scarto.
- **Senza iscrizione**: Whatwapp e app66studios fanno giocare scrivendo solo un nome; Giochi Più lascia il modo
  «gioca singolo».
- **Disconnessione**: Ludopoli tiene la partita ferma per circa 5 minuti e poi la considera abbandonata.
- **Abbandoni**: Giochi Più blocca per un po' chi lascia troppe partite; Ludopoli sospende chi supera il 25% di
  abbandoni in un mese.
- **Schermo**: Whatwapp dichiara il gioco sia in verticale sia in orizzontale.

Che cosa ne viene per Desco: le scelte della partita sono già in vista prima del via; il posto resta a chi si
disconnette e il computer gioca al suo posto finché non torna. Niente da cambiare qui.

## 7. Configurazione di Desco, in una riga

Regolamento FISCA, da 2 a 6 giocatori, ognuno per sé. Varianti, tutte spente di solito: uscita a 201 o una mano
sola, scarto per aprire, chiusura in mano doppia, apertura senza jolly, chiusura in mano sotto i 40, rientro, 100
punti a chi non ha aperto. Mano ferma: finisce dopo due rimescolate di fila senza giochi nuovi.
