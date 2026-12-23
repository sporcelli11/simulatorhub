# Come scrivono gli italiani le regole dei giochi e i testi brevi

Ricerca del 12/12/2026, chiesta da Sergio per la seconda revisione dei testi («sembrano scritti da un'intelligenza
artificiale»). Le pagine sono state lette con Apify (la rete delle sessioni blocca questi siti). Le citazioni sono
alla lettera.

**Che cosa è stato letto**: le voci di Wikipedia in italiano su Briscola, Scopa, Sette e mezzo, Tombola e Tressette
(`it.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=…`); Designers Italia, «Linguaggio» e
«Microtesti» (`designers.italia.it/design-system/fondamenti/…`); le domande frequenti dell'app IO
(`ioapp.it/domande-frequenti`); la pagina dell'assistenza di Satispay (`support.satispay.com/it`).

**Che cosa NON è stato letto**: nessun regolamento di federazione o di produttore di carte. `regole.dalnegro.com` è
un indice di PDF; di FIBUR esiste `fibur.it/codice_di_gara.php`, non letto. La parte sulle regole viene quindi solo
da Wikipedia, che è scritta a più mani e cambia registro dentro la stessa voce.

## Regole dei giochi

Citazioni:

- «Si gioca con un mazzo di 40 carte di semi italiani o francesi.» (Briscola)
- «Il mazziere distribuisce 3 carte ciascuno e lascia una carta sul tavolo» (Briscola)
- «ogni giocatore cala la carta che ritiene più opportuna, senza vincoli di seme.» (Briscola)
- «Il giocatore che vince la mano prende tutte le carte poste sul tavolo e le ripone coperte davanti a sé.» (Briscola)
- «Il mazziere distribuisce una carta a testa coperta fino ad arrivare a tre a ciascun giocatore, poi mette quattro
  carte scoperte in banco.» (Scopa)
- «I punteggi sono gli stessi della scopa e se si può prendere si è obbligati a farlo.» (Scopa)
- «Le figure valgono mezzo punto.» (Sette e mezzo)
- «Se lo vuole, può richiedere altre carte per migliorare il proprio punteggio.» (Sette e mezzo)
- «Quindi chi fa un ambo sulla prima riga non può fare terno sulla prima, ma solo sulla seconda o sulla terza»
  (Tombola)
- «Si gioca togliendo un 4 dal mazzo di quaranta carte e distribuendo tredici carte a testa.» (Tressette)
- «Chi raggiunge per primo i 31 punti vince.» (Tressette)
- «le scartine (quattro, cinque, sei e sette) non hanno valore.» (Tressette)

Che cosa si vede:

- **Due soli soggetti**: il «si» impersonale oppure un ruolo con l'articolo («Il mazziere», «Ogni giocatore», «Chi
  prende»). Il «tu» nelle regole non c'è mai.
- **Presente indicativo**, articoli sempre, frasi complete fra 8 e 25 parole. Il futuro è raro e pesa.
- **«vale / valgono»** per i punti; «a testa», «ciascuno», «ogni».
- **Condizioni** con «Se…» in testa; eccezioni con «a meno che non», «tranne», «altrimenti».
- **Numeri**: cifre per punti e valori, spesso lettere per le quantità piccole (ma anche «3 carte ciascuno»).
- **Non compaiono**: stile telegrafico nelle regole in prosa, imperativi al giocatore, punti esclamativi.
- **Compaiono, quindi non vanno vietate**: «distribuire», «avversario», «ciascuno», «il giocatore successivo», il
  passivo con «viene» («il relativo punto non viene assegnato»), «realizzare una scopa», e anche «totalizzare»,
  «valore nominale», «automaticamente» (più rare di «fare», «vale», «da solo»).
- **Da non imitare** (giudizio, non osservazione): «La vittoria nella partita è determinata dal giocatore o dalla
  coppia che ha accumulato il punteggio più alto, ottenuto mediante la somma dei punti derivanti dalle carte
  acquisite» (Briscola).

## Testi d'interfaccia e d'aiuto

Citazioni:

- Va bene «L’ente ha annullato la pratica.», non «Si è deciso di procedere all’annullamento della pratica.»
  (Designers Italia, Linguaggio)
- Va bene «Invia», non «OK»; va bene «Cerca un documento», non «Fai una ricerca fra i documenti» (Microtesti)
- Va bene «Hai salvato il documento. Vai alla sezione "..." per visualizzarlo», non «Il documento è stato salvato
  con successo nella sezione "..."» (Microtesti)
- «Preferisci la forma Vuoi + [Verbo dell'azione], evitando generici "Attenzione!" o "Sei sicuro di voler...?"»
  (Microtesti)
- «Prediligi l’uso delle cifre, soprattutto quando i numeri indicano un dato preciso» (Linguaggio)
- «Chi può usare l’app IO?» · «Che succede se mi rubano o perdo lo smartphone?» · «Puoi scaricare l’app IO da App
  Store o Google Play Store.» (IO)
- «Scegli una categoria per trovare l’assistenza che cerchi.» (Satispay)

Che cosa si vede: «tu» sempre; pulsanti con l'imperativo, da una a quattro parole; l'esito di un'azione al passato
prossimo attivo («Hai salvato…»); conferme «Vuoi + verbo?» con lo stesso verbo nel pulsante; domande dell'aiuto in
prima persona, risposta che comincia subito («Puoi…»); articoli presenti nelle frasi, assenti solo nelle etichette
brevissime; presente, futuro solo per una conseguenza vera; risposte di una-tre frasi. Le risposte lunghe (IO su
sicurezza e privacy) scivolano nel burocratico: il tetto di lunghezza conta più del divieto di singole parole.

## Che cosa cambia per Desco

- **Regole** (`games/guide.js`): «si» o il ruolo con l'articolo al posto del «tu»; il «tu» resta negli esempi con
  una scena e in tutto il resto dell'app.
- **Interfaccia**: resta com'è nella skill `scrittura-desco` (tu, imperativo, verbo nel pulsante).
- La lista delle parole «da evitare» della skill è un'indicazione, non un divieto: «distribuire», «avversario»,
  «ciascuno» sono italiano normale.

## Revisione del 23/12/2026 (G36)

Sergio: i testi «non sembrano scritti da un madrelingua». Letti 8.598 testi della versione 883f6dd3, 804 corretti.
Le pagine di Treccani, Designers Italia e Microsoft non si aprivano dalla sessione: lette negli estratti della ricerca
web e nelle citazioni qui sopra, non per intero.

- **Treccani, «chiudere»** (https://www.treccani.it/vocabolario/chiudere/): «questa porta non chiude» è attestato (non
  combacia). In «Cancello che non chiude» stona l'articolo mancante; la forma comune è «Il cancello non si chiude».
- **Treccani, «Ellissi», «Enunciati ellittici», «Lingua dei giornali»**: lo stile senza verbo è dei titoli. Va bene in
  un'etichetta, non in un'istruzione, in un errore o in una domanda.
- **Accademia della Crusca**, consulenza linguistica: usi del pronome «si» (n. 173), accordo (127), punteggiatura (143),
  due punti (246), virgola prima di «e» (148), «a me mi» (61): la ripetizione del pronome («le email le manda…») è del
  parlato e negli scritti brevi si evita.
- **Designers Italia, Microtesti**: conferme «Vuoi + verbo», pulsante con lo stesso verbo, errore = problema + rimedio.

**Da dove venivano i difetti**: la skill vietava «successivo», «precedente», «ottenere», «raggiungere», «in caso di» e il
futuro, dava come modello «Lasci la partita?» e metteva tetti rigidi di parole. Sono nati così «la domanda dopo», «la
password di adesso», «Il file non arriva», «Qui o lontani». I divieti sono tolti.
