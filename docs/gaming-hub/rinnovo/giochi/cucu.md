# Cucù / Gioco del morto · rapporto dello specialista (22/12/2026)
**Come sono state lette le fonti.** Da questo ambiente le pagine non si aprono (dominio non permesso: Wikipedia, pagat,
Studentville, RuvoLive, Narkive, YouTube). Ho letto gli **estratti** che dà la ricerca web, non le pagine intere, e le
citazioni già trascritte in `docs/gaming-hub/ricerca/`. Le frasi tra virgolette vengono da lì. Prima di scrivere il
motore, i punti con **[RILEGGERE]** vanno riletti sulla pagina. Nessun video trovato e visto.

**Che cosa ho provato.** `rules.js` e `ui.js` interi, la prova del gioco (58 su 58 verdi), un controllo di privacy su
1,5 milioni di viste, una simulazione di 400 partite per ogni numero di posti, le schermate di base (4 posti). Il film
con 10 posti si è fermato nel salotto (`hub-giochi.mjs` non trova più il pulsante «Computer»): **non ho visto film con
tanti posti**. Mentre lavoravo il responsabile stava già scrivendo il tavolo rotondo (`tondo.js`, `ui.js`, `style.css`
non ancora in un commit): l'ho riletto e misurato, §4.B.
## 1. Il gioco in tre righe
Una carta coperta a testa. A turno la tieni o la scambi con chi viene dopo; il re dice «cucù!» e ferma lo scambio, il
cavallo lo fa saltare. Chi ha la più bassa perde una vita e l'ultimo rimasto vince. In Puglia lo chiamano **il Morto**:
chi è fuori resta al tavolo e prova a farti parlare; se gli rispondi, ti prende una vita e torna in gioco.
Il bello è la faccia di chi riceve un asso, l'urlo «cucù!» e il morto che ti chiede «mi passi l'acqua?».
## 2. Regole e varianti
| Regola | Che cosa dicono le fonti | Etichetta | In Desco |
|---|---|---|---|
| Senso di gioco | carte e turni in senso antiorario, si scambia con chi sta a destra (Wikipedia, Ciccina, Salento) | DOCUMENTATO | sì |
| Pari sulla più bassa | perdono tutti una vita (pagat, Wikipedia) | DOCUMENTATO | sì |
| Re «cucù» | si mostra solo **quando** il vicino chiede lo scambio | DOCUMENTATO | solo se si cambia opzione |
| 9 salta, 10 blocca | Wikipedia (ponte); un messaggio su Narkive proprio per «il Morto»: «il dieci che blocca… il nove che permette di scambiarla tramite un salto» | DOCUMENTATO | sì, di base |
| Re e cavallo scoperti da subito | nessuna fonte: regola della casa (G23) | PROPOSTA NOSTRA | sì, di base |
| Due cavalli di fila | Wikipedia: salta ancora. Studentville e Board Games Francesco: lo scambio si blocca | DOCUMENTATO, divergono | salta ancora |
| Il morto | chi risponde a un morto gli cede una vita; se è l'ultima, anche la carta | DOCUMENTATO (Wikipedia, Studentville, Board Games Francesco, LeoVegas, Narkive) | opzione |
| Chi può parlare ai morti | solo il mazziere, senza pena (Wikipedia, Ciccina, Narkive) | DOCUMENTATO | sì |
| Il mazziere elenca i morti prima di dare le carte | altrimenti perde una vita (Wikipedia, Studentville, BariLive) | DOCUMENTATO | no |
| **Chi decide nel dubbio** | «sarà **il mazziere in corso** a fare da arbitro» (Wikipedia) [RILEGGERE] | UNA FONTE | **no** |
| Quando non vale | mentre si raccolgono e si mescolano le carte, e in due (Wikipedia, Board Games Francesco) | DOCUMENTATO | vale solo nel giro |
| **Pari finale: tutti in gioco** | «tutti i giocatori riprendono una vita… e tornano in gioco» (Wikipedia); «tutti rientrano con una sola vita» (Board Games Francesco); «rientriamo tutti in gioco» (Balarm, Sicilia) | DOCUMENTATO | **no** |
| Pari finale: vince il mazziere | «se due giocatori si contendono il premio finale… pari, vince il mazziere» (un estratto la attribuisce a RuvoLive 2017, una seconda ricerca non l'ha ritrovata) [RILEGGERE] | UNA FONTE, pugliese | **no** |
| Pari finale: si rigioca, o vincono insieme | pagat, regole 2 e 1 | UNA FONTE | sì |
| Mamone (3 di bastoni, Bari) | chi lo gira perde **subito** una vita e la carta **non conta** come più bassa; chi lo nasconde o lo scambia se lo riprende e perde **tutte** le vite (Wikipedia; Agimeg uguale) [RILEGGERE] | UNA FONTE (Agimeg può averla copiata) | diverso |
| Bussata | la carta non si tocca prima che il mazziere bussi, pena una vita (Wikipedia «molto diffusa», Board Games Francesco) | DOCUMENTATO | no |
| Vite | di solito tre; nel Saltacavallo pugliese due (BariLive) | DOCUMENTATO | da 1 a 10 |

**«Saltacavallo» è due giochi.** Per Wikipedia è il cucù con il cavallo che salta. Per BariLive e RuvoLive è un gioco
**scoperto e senza scelte** (re: prendi una vita dal piatto; asso: la metti; fante: la dai a sinistra; cavallo: al
secondo a destra). Se nel menu scriviamo «Saltacavallo», una parte dei pugliesi si aspetta l'altro.
«Cartaro»: nessuna fonte trovata con questa parola. **DA VERIFICARE** con Sergio; nei testi resta «mazziere».
### Situazione 1 · il cartaro e l'ultimo rimasto, tutti e due a una vita, finiscono pari
- **Il recupero di un solo eliminato non risulta in nessuna fonte.** Sarebbe una regola inventata: non la propongo.
- La regola più documentata è **«tutti in gioco»**: rientrano **tutti** con una vita, anche i morti. È anche la più
  bella da vedere: il tavolo spento si riaccende. Con una vita a testa aggiunge circa 3 mani in 4, 8 in 10 e 14 in 20.
- L'unica fonte che pare pugliese dice **«vince il mazziere»** (da rileggere): è il caso del cartaro e dà peso al ruolo.
- Succede in circa 5 partite su 100 (simulate): raro, quindi può essere grande.
- **Proposta**: di base nel regolamento «Il Morto» si usa «tutti in gioco», una sola volta per partita (il limite è
  nostro, evita la partita infinita: al secondo pari si rigioca). «Vince il mazziere» resta la scelta alternativa.
### Situazione 2 · il morto fa parlare un vivo e gli prende una vita
C'è già, ma **in una stanza vera oggi non funziona bene**. Giudizio pezzo per pezzo:

| Pezzo | Giudizio |
|---|---|
| Vita ceduta, ultima vita con la carta, stop in due, mazziere escluso | giusto, come le fonti |
| «Chiama» con frasi pronte e «Rispondi» | a distanza non è una trappola: nessuno tocca un pulsante che gli costa una vita |
| «X mi ha risposto», poi X conferma | decide **chi è accusato**: può dire no o non rispondere mai, e alla mano dopo l'accusa sparisce |
| Che cosa vede la TV | l'accusa e il no non compaiono: `voceText` finisce in `.cu-ultima`, nascosta (`style.css:178` prima, `solo-voce` ora). La stanza non sa che si sta discutendo |
| Pulsanti del morto | due per ogni vivo: in 20 sono fino a 36 pulsanti in colonna |
| Contro il computer | non chiama e non conferma mai: da soli l'opzione è morta, e un'accusa al computer resta appesa |
| Tempi | solo durante il giro; mentre le carte si girano (il momento in cui si parla di più) non vale |
| Dopo un no | si può riaccusare senza fine (provato: 50 volte di fila) |

**Serve la conferma dell'host?** No, dell'host no: la tradizione ha già l'arbitro, **il mazziere di turno**, che non può
essere accusato e quindi è neutrale. Il capotavola decide solo se il mazziere è un computer o è scollegato.
**Serve un tetto ai rientri?** No: chi rientra prende la vita di un altro, il totale delle vite cala quasi a ogni mano e
la partita finisce. Il tetto serve alle **accuse**, non ai rientri: una per morto a ogni mano.
## 3. Com'è oggi (schermate di base, 4 posti)
- **TV**: quattro colonne alte, metà panno vuoto. Non si capisce chi è vicino a chi. L'etichetta «Scambia con Bruno»
  copre la carta di Bruno. In basso, fissa, «Le vite sono segnalini senza valore». Alla fine «La più bassa» copre la
  classifica e l'ultima mano è tagliata a metà.
- **Telefono**: la carta, i pulsanti «Sto» e «Cambio», «Elena › Tu › Bruno»: chiaro. Chi aspetta legge e basta.
- **Chi è fuori** guarda. La simulazione dice quanto: in 6 il primo eliminato guarda **8 mani su 14**, in 10 **15 su
  23**, in 20 **29 su 37**. È il problema più grande del gioco dopo la suspense.
## 4. Verifiche e problemi, in ordine di gravità
### A. Privacy: «ognuno vede solo la sua carta»
Prova fatta: in ogni momento di 1.500 partite a caso ho rimescolato le carte che un posto non può conoscere e ho
confrontato vista e mosse (circa 1,5 milioni di confronti, TV compresa). Risultato:

| Dato | Esito |
|---|---|
| Vista della TV, `last`, `players[].card`, `blind`, `cut`, `stockCount`, `legal` | **nessuna carta altrui**, nemmeno in modo indiretto |
| `summary`, computer | il riepilogo solo a carte scoperte; il computer sceglie dalla propria vista |
| Sigillo | durante la partita esce solo l'impronta; la prova completa solo in fase `fine` (`table.js:1037`) |
| **`ceduta`** | **una perdita, P0** (sotto) |

1. **P0 · chi rientra vede una carta che non è mai stata sua.** `cedi` (`rules.js:277`) copia nel posto del morto anche
   `ceduta`, la carta che il vivo aveva appena dato via. Il morto riceve nei dati la carta che **adesso ha in mano il
   vicino**. Come si ripete: opzione `morto`; il posto 0, all'ultima vita, scambia con l'1 e poi parla con il 3;
   `view(3).ceduta` è `C2`, la carta vera dell'1. Rimedio: `s.ceduta[m] = null`, e una prova.
2. **Re e cavallo «si vedono subito»** è una regola scelta da Sergio (G23), non una perdita. Ma contraddice alla lettera
   la richiesta di oggi «ognuno vede solo la sua carta»: con il predefinito tutti vedono 8 carte su 40. Vedi E.
3. **In salotto la privacy è anche fisica**: sul telefono la carta resta scoperta e grande per tutta la mano, e chi
   siede accanto la legge. Vedi la proposta 5.
### B. Il tavolo: geometria
**Verso.** Visti dall'alto si gira in senso antiorario: chi siede in basso ha **alla sua destra** chi gioca dopo di lui
e riceve il suo scambio, **alla sua sinistra** chi può dargli la carta. Sulla TV il posto 0 sta in basso; sul telefono
io sto in basso. Il telefono è lo stesso tavolo **ruotato**, mai specchiato. I posti **non si spostano mai**: chi è
fuori resta dov'è, più piccolo e grigio, altrimenti nessuno si ritrova più. `tondo.js` è già così: giusto.

**Il mazzo va davanti al mazziere, non al centro.** È il consiglio principale per il lavoro in corso. Al centro toglie
spazio alle carte in alto e in basso: nella prima versione copriva la carta del posto 0, nella seconda le carte sono
state rimpicciolite per farcelo stare. Davanti al mazziere dice anche **chi è**, e lascia libero il centro (proposta 2).

Misure proposte per la TV a 1920×1080 (tavolo 1836×853 px, centro del tavolo = 0,0; carte 1:1,7). Le ho calcolate senza
sovrapposizioni, con nomi di 9 lettere e 420×150 px liberi al centro. Sono conti, non schermate: il mazzetto accanto alla
pedina del mazziere (circa 60 px) va ancora provato.

| Posti | Pedina | Nome | Carta | Raggi pedine | Raggi carte |
|---|---|---|---|---|---|
| 3 | 110 | 36 | 108×184 (200×340 se il centro è vuoto) | 806×351 | 576×176 |
| 6 | 100 | 34 | 116×197 | 812×357 | 587×182 |
| 10 | 90 | 30 | 104×177 | 825×364 | 500×204 |
| 14 | 78 | 27 | 90×153 | 834×372 | 429×232 |
| 20 | 68 | 24 | 70×119 | 843×379 | 713×219 |

- In 3 e 4 la carta può essere grande durante il giro; quando serve il centro, le carte si ritirano ai raggi piccoli.
- In 14 il lavoro in corso usa le misure dei 20 (carta 69 px): c'è posto per 90. Serve una misura in più, da 14 a 16.
- Misure in corso, ultimo controllo: il nome tocca la carta in 8, 10 e 13 posti (fino a 53×17 px); in 13 si toccano
  anche due carte sui lati. Serve più distanza fra pedina e carta nella diagonale.
- `RAPPORTO.tv` è fisso a 2,05, ma i raggi veri vanno da 1,57 (4 posti) a 2,24 (20): i posti non sono equidistanti. Il
  rapporto deve essere quello dei raggi della misura usata.
- In 20, a 3 metri, una carta da 70 px **non si legge**: il tavolo dice chi, dove, quante vite; che carta sia lo dice il
  centro, grande. È la ragione della proposta 2.

**Che cosa si legge a ogni posto** (sempre con forma e luce, mai solo con il colore):

| Stato | TV e telefono |
|---|---|
| Sceglie adesso | pedina più grande (×1,25), anello d'oro, freccia lungo il bordo verso chi viene dopo |
| Riceve lo scambio | nome chiaro, punta della freccia |
| Ha già giocato / deve giocare | carta con la spunta / carta senza segni |
| È il mazziere | il mazzo davanti a lui |
| Ultima vita | cuore rosso, con un battito quando arriva il suo turno |
| Fuori | pedina piccola e grigia, senza carta; con «Il Morto» diventa un fantasmino |

**Telefono 360 px.** Ellisse larga 352 px, alta 243 (schermo 640) o 281 (740). Io in basso con «Tu», senza carta: è
nella mano. Tutti i posti sempre in vista, senza scorrere.

| Posti | Pedina | Carta (640 / 740 di altezza) | Nomi |
|---|---|---|---|
| 3 | 44 | 44×75 | tutti |
| 6 | 38 | 24×41 / 32×54 | tutti |
| 10 | 32 | 24×41 / 30×51 | chi sceglie e i miei due vicini |
| 14 | 28 | 20×34 / 24×41 | come sopra |
| 20 | 26 | 16×27: non si disegna, un pallino pieno o vuoto | come sopra |

In 20 le carte di oggi (21×36) si toccano. Un tocco su una pedina apre nome, vite e stato (G22, non cambia).
### C. Scambi e suspense: rilettura del lavoro in corso
Il movimento usa solo `last`, che è pubblico: **non svela niente**. Bene l'incrocio delle due carte e la carta che torna
indietro. Mancano: il cavallo che salta (chi è saltato non reagisce), il fiato prima di sapere se lo scambio passa, il
taglio del mazzo. E il «cucù!» **con il predefinito non succede mai**: vedi E.
### D. Difetti di regole
4. **P1 · Mamone** (`rules.js:217`): paga chi ha il 3 di bastoni **alla fine** e la carta conta anche come più bassa. Le
   fonti dicono: paga **subito** chi lo riceve e la carta **non conta**. Oggi, se il 3 è anche la più bassa, si perdono
   due vite. O si corregge, o si dichiara nostra.
5. **P1 · pari finale**: manca «tutti in gioco», la più documentata; `rules.js:24` dice che Wikipedia tace: non è così.
6. **P1 · il morto**: accusa invisibile sulla TV, accusato che giudica sé stesso, accuse senza fine, computer muto.
7. **P2 · ogni mossa del morto rimanda la mossa del computer** (`afterMove` richiama `scheduleBot` e `puntaTempo`): con
   tanti morti il giro rallenta. Le mosse fuori turno non devono spostare le scadenze.
### E. Il «cucù!» che non c'è
Con «Si vedono subito» lo scambio verso un re **non si può chiedere**. Nelle partite simulate i «cucù!» detti in faccia
a chi chiede sono **zero**; con «Si mostrano allo scambio» sono 1 a partita in 4, 3 in 6, 9 in 10, 31 in 20. Il gioco si
chiama così per quel momento. La scritta «Cucù!» oggi esce appena si danno le carte, quando nessuno ha chiesto niente.
Sergio ha voluto le carte scoperte dopo una partita vera, quindi non si cambia di nascosto: **si decide con due
schermate a confronto**. La mia proposta è: scoperte nel regolamento «Di casa», coperte in «Il Morto» e nel «Classico».
## 5. Proposte
### 1 · Il tavolo rotondo, con il mazzo davanti al mazziere · P0 · M
- **TV e telefono**: come in 4.B. Via «Le vite sono segnalini senza valore» dalla TV: resta nelle regole.
- **Tradizione**: il verso è DOCUMENTATO. **File**: `tondo.js`, `games/cucu/ui.js`, `style.css`. **Rischi**: nomi lunghi, TV con Chromium 94.
- **Prove**: per n da 3 a 20, a 1920×1080, 360×640 e 360×740, nessun rettangolo di carta, nome o pedina si sovrappone;
  il posto dopo il mio è a destra (x > 0); chi esce non cambia le coordinate degli altri; il mazzo è al posto `dealer`.
### 2 · La scoperta con il fiato sospeso: «chi rischia» · P0 · M
- **TV**: finito il giro il tavolo si abbassa di luce. Le carte si girano in ordine di gioco. Al centro sta **la più
  bassa finora**, enorme (alta 300 px), con la pedina di chi ce l'ha. Se ne esce una più bassa, la nuova la scalza e la
  pedina di prima tira un sospiro. Chi pareggia si mette accanto. L'ultima carta aspetta 600 ms in più. Poi il cuore si
  stacca dalla pedina di chi perde e il fuoco divampa.
- **Telefono**: il mio schermo dice solo «Rischi tu» o «Sei salvo», con una vibrazione breve quando cambia.
- **Regola**: nessuna, è solo l'ordine in cui si mostra ciò che è già scoperto. **Beneficio**: anche in 20 e da lontano
  si capisce perché uno perde. Risolve anche la scena che oggi copre la classifica.
- **Rischi**: durata. Tetto 6 s in tutto (in 20 si girano a coppie), 0 con meno movimento, un tocco salta alla fine.
- **File**: `ui.js` (`frames`, `giroCarte`), `style.css`. **Prove**: nessun fotogramma mostra chi perde prima
  dell'ultima carta; la somma dei tempi sta sotto 6 s per ogni n; la più bassa mostrata è la minima già girata.
### 3 · I tre regolamenti al posto delle dieci opzioni · P0 · M
Si sceglie una **carta** grande con un disegno e una frase; «Cambia le regole» sotto apre le opzioni di oggi.

| | **Di casa** (predefinito) | **Il Morto** (Bari) | **Classico** |
|---|---|---|---|
| Frase | Il re blocca e il cavallo fa saltare. Tutti e due stanno scoperti. | Chi è fuori prova a farti parlare. Se gli rispondi, gli dai una vita. | Una carta a testa. Il re si mostra solo se qualcuno la chiede. |
| Re e cavallo | scoperti | allo scambio | allo scambio (solo il re) |
| Cavallo salta | sì | sì | no |
| Morti | no | sì, arbitra il mazziere | no |
| Mamone | no | spento, si accende | no |
| Pari finale | si rigioca | tutti in gioco | si rigioca |
| Vite | 3 (2 da 11 posti in su) | 3 (2 da 11 posti in su) | 3 |
| Etichetta | regola della casa, dichiarata | DOCUMENTATO nei pezzi | DOCUMENTATO |

- **Durata**: in 20 con 3 vite servono 37 mani e quasi 500 turni, circa un'ora di gioco vero (stima: 6-8 s a turno). Con
  2 vite 26 mani e 317 turni. Il catalogo promette 15-30 minuti.
- **Come**: `regolamenti: { id: { nome, frase, valori } }` in `rules.js`; il salotto scrive i `valori` nelle opzioni che
  ci sono già; se poi si tocca un'opzione diventa «Di casa, cambiato». Il contratto del motore non cambia.
- **File**: `rules.js`, `apps/hub/src/regole.js`, `games/guide.js`, `testi/`. **Prove**: ogni regolamento è accettato da
  `resolveOptions`; le partite salvate prima si riaprono; il nome del regolamento si legge nel salotto e in partita.
### 4 · Il Morto come si fa davvero · P0 la perdita, P1 il resto · L
- **Il morto (telefono)**: è un fantasmino al tavolo rotondo. **Un pulsante solo**, «Mi ha parlato!», poi tocca la
  pedina di chi ha parlato. Niente elenco di 36 pulsanti. Una accusa per mano (limite nostro).
- **TV**: il fantasmino vola accanto alla pedina e compare «Bruno ha parlato?». La stanza lo vede e si accende.
- **Chi è accusato** ha 10 secondi: «È vero» oppure «Non è vero». «È vero» chiude subito.
- **Se nega o tace decide il mazziere di turno** (UNA FONTE, Wikipedia): sul suo telefono «Anna dice che Bruno le ha
  parlato. Tu hai sentito?», «Sì» o «No», 15 secondi. Se non risponde vale il no. Mazziere computer o scollegato: decide
  il capotavola; se l'accusato è lui, il primo giocatore collegato che non c'entra (come le mosse di servizio).
- **Il gioco non si ferma**: si continua a tenere e scambiare. Solo la mano dopo aspetta la risposta.
- **Tracciabilità**: `s.rientri = [{ mano, morto, vivo, esito, chi }]`, dove `chi` è `vivo`, `mazziere` o `capotavola`.
  Si legge nel menu «⋯» («Mano 7 · Anna ha preso una vita a Bruno · ha deciso Carla»). Le mosse sono già nel registro.
- **Quando vale**: dalla distribuzione alla scoperta, girata compresa; mai mentre si mescola e mai in due.
- **L'appello**: all'inizio di ogni mano i fantasmini si alzano uno alla volta, 1,5 s in tutto. È il mazziere che
  «elenca i morti»: la pena non serve, il tavolo non sbaglia a dare le carte.
- **A distanza**: durante una chiamata, se il vivo manda **una reazione qualsiasi** entro 8 secondi, ha risposto. È una
  tentazione vera, al posto di un pulsante che nessuno tocca. Si dice nelle regole. PROPOSTA NOSTRA, solo a distanza.
- **Contro il computer**: i computer non si possono accusare (la loro pedina non si tocca). Da soli il regolamento «Il
  Morto» si vede spento, con il motivo.
- **Bilanciamento**: il rientro sposta una vita, non la crea. Il mazziere cambia a ogni mano, quindi nessuno arbitra
  sempre. Rischio: litigi. La TV mostra l'esito, non chi mente.
- **File**: `rules.js` (`mosseMorto`, `cedi`, vista), `ui.js`, `table.js` (l'arbitro di riserva; le mosse fuori turno
  non spostano le scadenze), `reazioni` per il gioco a distanza.
- **Prove**: `ceduta` nulla per chi rientra; una seconda accusa nella stessa mano rifiutata; un no del mazziere non
  muove vite; la TV mostra l'accusa; un rientro non cambia il totale delle vite; con due vivi nessuna mossa; ogni
  rientro è in `rientri`.
### 5 · Il mazziere bussa e tu sbirci · P1 · M
- **Telefono**: la carta arriva **coperta**. Il mazziere tocca «Bussa» (se è un computer, o dopo 5 secondi, il tavolo
  bussa da sé). Solo allora si può guardare: **si tiene premuto** e l'angolo si alza, si lascia e torna coperta.
- **TV**: la pedina del mazziere dà due colpi sul tavolo, le carte sobbalzano, suono di nocche.
- **Beneficio**: chi siede accanto non legge la mia carta; tutti guardano nello stesso istante; il mazziere ha un ruolo.
- **Regola**: la bussata è DOCUMENTATA. «Chi tocca prima perde una vita» resta un'opzione spenta. Lo sbirciare è
  interfaccia: si può scegliere «Carta sempre in vista» (utile per chi gioca da solo o ha difficoltà a tenere premuto).
- **File**: `rules.js` (fase `coperte`, `automatica`), `ui.js`, `gesti`. **Rischi**: un gesto in più a ogni mano.
- **Prove**: prima della bussata `view(posto).card` è nullo per tutti; il tavolo non resta mai fermo senza mazziere.
### 6 · Lo scambio con il suo teatro · P1 · M
Sequenza unica, solo da `last` (dati pubblici), carte sempre coperte. Tempi della TV:

| Momento | Che cosa si vede | Tempo |
|---|---|---|
| Chiede | la carta di chi scambia si alza e si affaccia sul vicino; il vicino fa gli occhi grandi | 400 ms |
| Fiato | tutto fermo: passa o non passa? | 300 ms, solo se il vicino è coperto |
| Passa | le due carte si incrociano lungo il bordo | 600 ms |
| **Re** | la carta rimbalza, il re si gira, «Cucù!» grande, l'orologio dell'arena apre lo sportello | 900 ms |
| **Cavallo** | si gira il cavallo, la carta **salta sopra** la pedina, che si abbassa; con due cavalli, due salti | 500 ms a salto |
| Mazziere | taglia il mazzo: metà pila si sposta, la carta scivola; se è un re si gira e la sua carta torna giù | 800 ms |

- L'etichetta «Scambia con Bruno» non serve più: lo si vede. Le reazioni dipendono **solo** dalla mossa, mai dal valore:
  una pedina triste perché ha preso un asso sarebbe una spia.
- **File**: `ui.js` (`movimento`, `reazione`), `style.css`; `rules.pausa` va allineata (re e cavallo 3200 ms).
- **Prove**: a parità di `last` l'HTML della TV è identico qualunque siano le carte coperte (la mia prova di privacy,
  portata in `test/games/cucu.test.mjs`); solo `transform` e `opacity`; con meno movimento niente attesa in più.
### 7 · Il pari finale: tutti in gioco · P1 · S
- **TV**: le due carte uguali si affiancano, un attimo di buio, poi tutte le pedine grigie si riaccendono in giro, una
  dopo l'altra: «Tutti in gioco!».
- **Regola**: `ultimaParita` prende due valori nuovi: «Rientrano tutti con una vita» (DOCUMENTATO, una volta per
  partita, limite nostro) e «Vince il mazziere» (UNA FONTE, pugliese).
- **File**: `rules.js` (`settle`, `outOrder`, `summary.rientrano`), `ui.js`, guida.
- **Prove**: dopo il pari tutti gli `n` posti hanno 1 vita e ricevono la carta; al secondo pari si rigioca; con «Vince
  il mazziere» vince `dealer` solo se è tra i pari, altrimenti si rigioca; la partita finisce sempre.
### 8 · Il pronostico dei fantasmi · P2 · S
- Chi è fuori tocca la pedina di chi, secondo lui, avrà la più bassa. Alla scoperta il fantasmino di chi ha indovinato
  fa un salto. A fine partita, «Il veggente: Anna, 5 giuste». Vale in ogni regolamento.
- PROPOSTA NOSTRA: non tocca la partita, niente in palio. Un fantasma non vede carte.
- **File**: `rules.js` (mossa fuori turno, cambiabile fino alla fine del giro), `ui.js`. **Rischio**: segreto fino alla
  scoperta, altrimenti suggerisce. **Prove**: la vista di chiunque altro non contiene i pronostici prima della scoperta.
### 9 · Il Mamone come a Bari · P2 · M
- Chi riceve il 3 di bastoni lo **dichiara** («Ho il Mamone»), perde subito una vita e la carta non conta. Se tace e lo
  passa, alla scoperta il Mamone torna da lui e perde tutte le vite. È un bluff vero: tacere e sperare.
- TV: un gattone nero disegnato da noi, il «mamone», attraversa il tavolo. Mai prima della dichiarazione.
- UNA FONTE [RILEGGERE]: opzione spenta. **Rischio**: durezza; con 3 vite uno può uscire alla prima mano.
- **Prove**: prima della dichiarazione nessuna vista altrui, né `legal` di altri, cambia per chi ha il 3 di bastoni.
### 10 · Ultimi due: il duello · P2 · S
- Quando restano in due, il tavolo si stringe: due pedine enormi faccia a faccia, i fantasmi attorno come pubblico, luce
  solo al centro. Dura in media una mano e mezza: è il finale da filmare. Solo grafica; i posti restano sull'asse che
  avevano. **File**: `ui.js`, `style.css`. **Prova**: compare solo con due vivi e nessuna informazione sparisce.
- **Eventi a sorpresa** (carte bonus, imprevisti): non li propongo, coprirebbero re, cavallo e Mamone.
## 6. La sola cosa da fare se se ne può fare una
**La scoperta con il fiato sospeso (2), sul tavolo rotondo (1)**: succede a ogni mano, per tutti, da 3 a 20, e non
cambia una regola. Prima però va chiusa la perdita di `ceduta`: è una riga.
## 7. Da chiedere a Sergio (con le schermate)
(1) Re e cavallo: scoperti da subito, o il «cucù!» quando qualcuno chiede (4.E)? (2) Pari finale nel «Morto»: rientrano
tutti, o vince il mazziere? (3) A casa sua chi è il «cartaro», e il Mamone si gioca?
## 8. Da cui imparare (solo la meccanica)
Trivia Murder Party: chi muore resta come fantasma e nel finale può prendere la vita dell'ultimo vivo. Skull: si gira
una carta alla volta e tutti guardano la stessa. Undercover: chi è eliminato, da fantasma, influenza ancora l'esito.
## 9. Fonti (estratti dalla ricerca web, 22/12/2026; pagine non aperte)
- https://it.wikipedia.org/wiki/Cucù_(gioco_di_carte) · copia: https://www.wikit.wiki/article/it/Cucù_(gioco_di_carte)
- https://www.pagat.com/cuckoo/cuckoo.html · https://www.pagat.com/cuckoo/cucu.html · https://www.studentville.it/guide/cucu-come-si-gioca-con-le-carte-napoletane/
- https://www.boardgamesfrancesco.it/cucu-7-varianti-video-tutorial/ (sette varianti; il video non è stato visto)
- https://www.ruvolive.it/news/spalla/670042/natale-e-anche-riunirsi-per-giocare-a-carte-lelenco-di-varianti-e-regole-ufficiali · stesso articolo su barilive.it e coratolive.it (14/12/2017): contano come una fonte
- https://www.balarm.it/news/per-le-feste-in-sicilia-torna-la-piaga-del-cucu-l-ultima-partita-che-non-finisce-mai-172331
- https://carte.giochi.narkive.it/8S1z9N1o/gioco-con-le-carte-il-morto-o-asso-che-sfugge · https://carte.giochi.narkive.it/EYax3zXx/gioco-del-morto
- https://www.agimeg.it/giochi-di-carte-italiani/cucu/ · https://www.leovegas.it/it-it/blog/casino-live/giochi-di-carte/cucu-regole
- https://www.ciccina.it/natale/altri_giochi.php · https://www.salentolive24.com/2023/12/22/i-giochi-di-carte-piu-popolari-in-salento/amp=1
- http://www.sedutocomodo.it/cucu/ · https://it.scribd.com/document/283319373/Cucu-gioco (testi quasi uguali: una fonte)
- Fantasmi: https://jackboxgames.fandom.com/wiki/Trivia_Murder_Party_2 · https://nerdbot.com/2020/01/20/jackbox-games-trivia-murder-party-is-to-die-for · https://en.wikipedia.org/wiki/Skull_(card_game)

## Realizzato (22/12/2026)

- **Tavolo sempre rotondo**, sulla TV e sul telefono, da 3 a 20 (`apps/hub/src/tondo.js`): i posti sono sempre nello
  stesso ordine; sul telefono chi viene dopo è sempre il primo alla tua destra. Un arco mostra chi scambia con chi.
- **Privacy**: chiusa la perdita di `ceduta` (la carta ceduta arrivava anche a chi non doveva vederla). Le prove cercano
  le carte degli altri nella vista della TV, di ogni telefono e in quello che esce dal tavolo.
- **Scambi**: le due carte si incrociano coperte lungo l'arco, le pedine reagiscono; il re che blocca e il cavallo che fa
  saltare hanno la loro scena. Nessuna animazione cambia lo stato: sono fotogrammi della stessa vista.
- **La scoperta**: le carte si girano una alla volta, al centro resta la più bassa finora («chi rischia»), poi il cuore si
  spezza. In tutto al più 5 secondi, anche in venti.
- **Tre regolamenti con un nome**: «Di casa», «Il Morto», «Classico». Quello in uso si legge prima del via, nel foglio delle
  regole e sulla TV; chi cambia una regola a mano gioca con «Regole vostre».
- **Il Morto**: «Mi ha parlato!» (una volta per mano) → l'accusato dice se è vero → altrimenti decide il mazziere → altrimenti
  chi ospita il tavolo. Ogni passo ha il suo tempo e ogni rientro resta scritto (chi, da chi, chi ha deciso). Nessuno può
  spostare una vita in un altro modo. **Una fonte** dice che il mazziere fa da arbitro: i tempi e il limite sono nostri.
- **Pari all'ultima vita**: quattro soluzioni documentate; «rientrano tutti» una volta sola per partita (scelta nostra).
- **Gli ultimi due**: le due pedine crescono e chi è fuori si abbassa di luce (solo grafica).
- **Il pronostico di chi è fuori**: idea nostra, dichiarata come tale nella guida. Non sposta vite.
- **Non fatto**: il Mamone dichiarato (bluff) e il mazziere che bussa, rimandati (`../decisioni.md`). Un rientro di un solo eliminato
  per pari con il cartaro (la «Situazione 1» del brief) non ha nessuna fonte: non c'è, e non lo abbiamo inventato.
- **Prove**: `test/games/cucu.test.mjs`, `test/hub/gesti-giochi.test.mjs`, `test/table/orologio.test.mjs`; partite vere nel
  browser con 5 e 10 posti. **Non provato** su telefoni, TV e iPhone veri.
