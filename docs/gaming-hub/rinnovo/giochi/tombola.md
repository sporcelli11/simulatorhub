# Tombola · rapporto dello specialista (22/12/2026)
Sola lettura sul codice. Prove del gioco: 22 su 22 verdi. Film: 5 schermate della TV e 1 del telefono in 4 posti (15
estrazioni). Numeri del §3 e del §5: simulazioni con il motore vero (300 e 1.000 partite per caso).

## 1. Il gioco in tre righe
Si estraggono i numeri da 1 a 90 e ognuno li segna sulle sue cartelle. Non c'è una scelta da fare: il divertimento sta in
**chi chiama i numeri**, nell'attesa («mi manca il 37!»), nei fagioli e nel grido di chi fa il premio. Desco fa benissimo
la parte noiosa (segnare e controllare), ma ha tolto anche le cose che si fanno con le mani e con la voce.

## 2. Regole e varianti
**La rete di questa sessione non apre le pagine** (provate Wikipedia e lifeinitaly). (E) = letta solo negli estratti del
motore di ricerca; (R) = letta dalla ricerca già nel repository. Quindi le quattro fonti lette per intero chieste
dall'incarico **non ci sono**: prima di scrivere una regola nuova la si rilegge sulla pagina.

| Voce | Che cosa risulta | Etichetta |
|---|---|---|
| Cartella 3×9, 15 numeri, 5 per riga; cinque premi in ordine | Wikipedia (R), Sisal (E), Napolike (E) | DOCUMENTATO |
| Premio diviso se fatto con lo stesso numero | Wikipedia (R) | UNA FONTE |
| Dopo un premio il successivo va su un'altra riga (di base: chi fa ambo salta il terno e può fare la quaterna, Sergio 22/12), oppure no | Wikipedia (R) e Filmora (E): le famiglie fanno in tutti e due i modi, si decide prima | DOCUMENTATO, opzione che c'è |
| **Tombolino** (seconda tombola) | «La Tombola!» in `02-benchmark-regole.md` §3.8 (R); Il Fatto Quotidiano (E): premio aggiunto alla corte di Francia, «una seconda tombola, chiamata tombolino»; Filmora (E): «un secondo premio finale» se il gruppo lo decide | DOCUMENTATO, opzione che c'è |
| **Decina** (rampazzo): due righe complete della stessa cartella, tra cinquina e tombola | Wikipedia (R) e lifeinitaly (E). Il nome «rampazzo» solo Wikipedia | DOCUMENTATO la decina; «rampazzo» UNA FONTE |
| **Il cartellone gioca** come sei cartelle | Wikipedia (R) dice le due cose; italyheritage (E): «uno dei giocatori compra il cartellone» | DOCUMENTATO che si usa, non che sia la regola |
| Chi chiama commenta, scherza, aggiunge una storia a ogni numero | Napolike (E), Balarm (R): c'è sempre «il parente che conosce i doppi sensi» | DOCUMENTATO |
| Nella tombola dei femminielli il numero non si dice mai nudo: si dice la figura | Yahoo News e una tesi (E), gaynews (R) | UNA FONTE sul «mai nudo»; DOCUMENTATO lo spettacolo |
| Storia in rima o che lega un numero all'altro | cercata due volte, nessuna fonte la descrive | DA VERIFICARE: non si presenta come tradizione |
| Segnalini: fagioli, ceci, lenticchie, bucce di mandarino, gusci di noce | italyheritage, ilsussidiario (E), Balarm (R) | DOCUMENTATO |
| Regole siciliane diverse | nessuna trovata: cambia la Smorfia, non il gioco | — |

**Femminiello.** È una persona vera e una cultura viva, non un costume. Per una famiglia si prende solo la lezione: la
figura detta prima del numero, il commento, il coro. Niente personaggio, niente imitazione, niente doppi sensi.
**Correzione alla nostra ricerca.** `giochi-delle-feste.md` §2.2 dice che il cartellone fa ambo e terno più facilmente: non è
così, una riga di 5 numeri vale come un'altra (contato in 15: ambo nel 19% delle partite, con il 18% delle righe).

## 3. Com'è oggi in Desco
**TV** (`base/giochi-tombola-tv.png`): il tabellone è ottimo, si legge da lontano. A sinistra il disco con il numero, la
carta della figura e «Prima»; a destra premi e «Mancano alla tombola». Il panariello si scuote a ogni numero.
**Telefono**: numero, figura, «In palio», cartelle che si segnano da sole, «Smorfia di casa» chiusa in fondo. Sotto, un
quinto dello schermo è vuoto. Solo il banco ha «Leggi agli altri».

Che cosa fa chi gioca fra un numero e l'altro: **niente**. In 4 con 2 cartelle una partita dura 76 estrazioni e 9 minuti:

| Misura (4 persone, 2 cartelle, regole di base) | Valore |
|---|---|
| Ambo · terno · quaterna · cinquina · tombola | estrazione 6 · 17 · 31 · 49 · 76 |
| Il vuoto più lungo: dalla cinquina alla tombola | **28 estrazioni, oltre 3 minuti senza un premio** |
| Serie più lunga di numeri che non ho | 9 di fila, circa un minuto (16 con una cartella) |
| Estrazioni in cui **sono a un numero dal premio** (dal terno in poi) e il telefono non lo dice | **21 su 76, più di una su quattro** |
| Numeri senza nome (solo il numero) · con nome ma senza disegno | Napoli 18 e 20; Sicilia 10 e 38 |

Nessuno è mai eliminato: il problema non è chi è fuori, è chi è dentro e guarda.

## 4. Problemi, in ordine di gravità
**Regole**
1. **Una riga pronta può restare senza premio** (`rules.js:114-115`): il premio va solo a chi ha il numero appena uscito.
   Con «No» (la regola di base dal 20/12) una riga non bloccata può avere già i 4 numeri quando la quaterna entra in
   palio: non la prende, e la può prendere un altro. Contando tutti i premi, succede nell'**11% delle partite in 4** e nel 24% in 2 con una
   cartella. Se la riga è già piena non può più fare la cinquina (4% e 10%). È il dubbio 1 dell'audit
   (`feste.md`), ancora aperto: allora era una variante, adesso è la regola di tutti. Privacy: nessun difetto trovato.
**Esperienza**
2. **La voce della TV legge solo la cifra** (`apps/hub/src/main.js:325`, `leggi(ultimo)`): dice «novanta» e mai «la paura».
   E non c'è un interruttore per spegnerla: solo `desco.voce` scritto a mano (`store.js:77`). Sulle TV vere: NON VERIFICATA.
3. **L'attesa è calcolata e nessuno la vede**: `view.vicini` (`rules.js:134-145`) non è più usato da `ui.js` dal 19/12.
   A destra si legge «Mancano alla tombola 14, 14, 14» mentre si gioca per l'ambo: all'inizio non dice niente.
4. **La colonna di sinistra salta**: il disco è grande (5,6 rem) quando il numero non ha figura, piccolo (4,4 rem) quando
   ce l'ha, e la carta è bassa o alta: il pezzo da leggere cambia posto e misura a ogni estrazione (film 01, 03, 05).
5. **Un numero su cinque è muto** a Napoli (18 su 90): nessuna carta, solo la cifra. Il 22 e il 23, il 46, il 71…
6. **Le istruzioni sono di prima**: «Il capotavola tiene il banco ed estrae i numeri» (`games/guide.js:555, 568, 576,
   579`), ma i numeri escono da soli dal 20/12.
7. **Gli effetti seguono il numero e non la figura** (`ui.js:75`, `smorfie.js:229`): se in casa il 90 è «Nonna Pina», la
   sua carta trema di paura (provato).
8. **Due voci insieme**: il telefono del banco dice «Leggi agli altri» mentre la TV legge già il numero.
9. **La pallina del panariello esce dallo schermo** (`arene.css:16, 46`; film 05 e `giochi-tombola-tv.png`).
10. **Testi della Smorfia da ricontrollare**: 12 «’E surdate» (plurale) con «il soldato» (singolare; la nostra ricerca ha
    «’O surdato»); 40 «’A paposcia» tradotta «la noia», mentre la nostra ricerca dice «l'ernia»: se è l'ernia, nella
    versione di famiglia resta solo il numero. In Sicilia 16 «si dice e non si fa» e 11 «le corna» sono allusivi: decide
    Sergio. DA VERIFICARE su un'edizione a stampa.
11. **In 30** un ambo può essere di 5 persone insieme: 5 pedine sulla riga del premio (`style.css:109-110`, `nowrap`) dal
    calcolo non ci stanno. Non guardato su una TV.
12. La durata nel catalogo (15-30 minuti, `catalog.js:107`) è il doppio di quella vera (8-9). Commento vecchio in
    `rules.js:10-11` («Sì, tutti» come regola di base).

## 5. Proposte
### A · «Ti serve il 37» · l'attesa si vede · **P0**
- **Telefono**: dal terno in poi, le caselle che darebbero il premio in palio respirano piano; se il numero è uno solo,
  sopra le cartelle si legge grande «Ti serve il 37». Quando esce: la casella scatta e il telefono, se può, vibra.
- **TV**: sparisce «Mancano alla tombola». Le pedine di chi è a un numero stanno accanto al premio in palio (al più 4, poi
  «+3»); nessuna frase. Sergio il 19/12 ha tolto la frase scritta: qui restano solo le pedine, da fargli vedere.
- **Finale**: se si gioca per la tombola e qualcuno è a un numero, la stanza si abbassa, il panariello si scuote più a
  lungo e il numero esce dopo 9 secondi invece di 7. Succede circa 8 volte a partita: 16 secondi in più in tutto.
- **Tipo**: solo messa in scena, regole uguali. **Beneficio**: più di una estrazione su quattro diventa un momento per chi gioca.
- **Lavoro**: S/M. `rules.js` (i numeri attesi nella vista del solo posto, il tempo in `automatica`), `ui.js`,
  `style.css`, `arene.css`. **Rischi**: i numeri attesi non devono finire sulla TV. **Bilanciamento**: nessun effetto.
- **Si accetta se**: `view(null)` e le viste degli altri non hanno i numeri attesi; per ogni posto l'elenco è uguale a
  quello trovato provando tutti i numeri rimasti; con l'ambo in palio non compare niente; attesa di 9000 ms solo con la
  tombola in palio e qualcuno a un numero; con «meno movimento» niente respiro, resta il bordo.
### B · Il numero si chiama, non si legge · **P0 la voce, P1 il resto**
- **Voce**: «Novanta: la paura!», «Ventidue: zio Peppe!», poi il premio: «Ambo di Anna!». La voce di sistema è italiana: legge
  l'italiano, il dialetto resta scritto. Interruttore «Voce dei numeri» nel menu del capotavola.
- **Chi chiama i numeri?** (scelta del tavolo, `regola: false`): «La TV» (base) · «Una persona». Con una persona la TV tace e
  il suo telefono mostra la frase; il compito può passare a un altro dopo ogni premio, così tocca a tutti.
- **«Prima la figura, poi il numero»** (scelta, spenta): per 2 secondi e mezzo TV e telefoni mostrano solo la gatta che
  arriva, e la stanza grida «Tre!». Viene dalla chiamata napoletana e insegna la Smorfia ai bambini. I numeri muti
  si mostrano subito.
- **Colonna ferma**: disco e riquadro della figura sempre nello stesso posto e della stessa misura.
- **Lavoro**: voce S (`main.js`, `smorfie.js`, `store.js`, `menu-tavolo.js`); il resto M (`rules.js`, `ui.js`,
  `style.css`). **Rischi**: TV senza voce (il gioco resta intero); nella seconda modalità il numero non si deve leggere
  prima da un telefono; voci registrate solo con licenza.
- **Si accetta se**: la frase letta per 90, 25, un nome di casa e un numero muto è quella attesa; con «Una persona» `leggi`
  non parte; il disco ha la stessa posizione e misura con e senza figura (prova nel browser); con «Prima la figura» il
  numero compare insieme su TV e telefoni e nessun testo per il lettore di schermo lo anticipa.
### C · I numeri che fanno succedere qualcosa · **P1**
Dodici numeri hanno una scena di 1,8 secondi: circa 10 a partita, una ogni 7 o 8 numeri. Le scene passano sui bordi e
nella colonna di sinistra, mai sopra le caselle.

| Numero (Napoli) | Che cosa succede sulla TV |
|---|---|
| 90 la paura | la luce si spegne, resta acceso solo il 90, il tabellone trema una volta |
| 25 Natale | nevica in tutta la stanza e la neve resta sulla mantovana fino alla fine |
| 47 il morto · 48 il morto che parla | la candela si accende · il fantasmino si affaccia e «dice» il numero uscito prima |
| 77 i diavoletti | due diavoletti portano via il disco e lo rimettono a posto |
| 3 la gatta · 75 Pulcinella | cammina sul bordo e si siede accanto al panariello, dove resta · si affaccia dalla tenda |
| 19 la risata · 20 la festa · 32 il capitone | le caselle accese fanno l'onda · coriandoli · scivola lungo il bordo basso |
| 42 il caffè · 83 il maltempo | la tazzina fuma: pausa caffè, il numero dopo tarda di 4 secondi · un lampo e la pioggia |

Sicilia: 13 Santa Lucia, 24 la vigilia, 25 Natale, 37 la trottola, 45 la Befana che attraversa sulla scopa, 47 il morto
che parla, 77 il diavolo, 83 la cuccìa, 90 lo spavento. **Il filo della serata**: gatta, candela e neve restano nella stanza;
alla fine la scena dice com'è andata («La tombola l'ha fatta la paura»), con le figure dei cinque numeri dei premi.
- **Il coro**: quando esce uno di questi numeri, il telefono mostra per 4 secondi un pulsante solo («Uuuh!» per il 90,
  «Ah ah!» per il 19): la pedina di chi lo tocca salta sulla TV. PROPOSTA NOSTRA, dal pubblico dei bingo inglesi (E).
- **Lavoro**: M. `smorfie.js` (l'effetto legato alla **figura**, non al numero: chiude il difetto 7), `arene.js` e
  `arene.css`, `ui.js`; per il coro `packages/giocatore/src/reazioni.js`. Prima ondata: 90, 25, 48, 77, 3, 42.
- **Rischi**: la regola delle arene dice «un oggetto che si muove»: serve il sì di Sergio. Se nello stesso momento c'è un
  premio, si vede il premio e la scena si salta. Il fantasma buffo, mai macabro.
- **Si accetta se**: nessuna scena copre una casella o il disco (misura nel browser); una sola volta per numero; con un
  nome di casa sul 90 niente paura; solo `transform` e `opacity`; con «meno movimento» resta l'oggetto fermo.
### D · Le mani: i fagioli e il grido · **P1**
- **Telefono**: quando esce un tuo numero la casella pulsa e tu ci metti il **fagiolo** (oppure lenticchia, buccia di
  mandarino, guscio di noce: si sceglie dal piattino, che riempie la parte vuota in basso). Se non lo metti, al numero
  dopo il fagiolo cade da solo: **nessuno perde un premio** perché è lento o distratto.
- **Il grido**: quando fai un premio il telefono diventa un pulsante, «Grida: AMBO!». Lo tocchi e sulla TV la tua pedina lo
  grida; se non lo tocchi in 3 secondi la scena parte da sola. Il premio è già tuo in ogni caso.
- **Tipo**: gesto della tradizione, regole uguali. La versione severa (chi non grida perde il premio) non la propongo: è
  da verificare e punisce i bambini. **Lavoro**: M. `ui.js`, `style.css`, `main.js`; i fagioli restano sul telefono.
- **Rischi**: con 6 cartelle si scorre, quindi la cartella con il numero va portata in vista. **Si accetta se**: a parità di
  seme i premi sono identici con e senza tocchi; al numero dopo tutte le caselle uscite sono coperte; casella di almeno
  44 px; il piattino non spinge le cartelle fuori vista su 360×640.
### E · La decina (e il premio a chi ha già la riga) · **P0 la correzione, P1 la decina**
- **Correzione** (difetto 1): quando un premio entra in palio, una riga valida che ha già i numeri lo prende subito, con
  lo stesso numero; se sono più di una, lo dividono. È la proposta (b) dell'audit. La TV fa vedere i due premi in fila: oggi
  mostra solo l'ultimo (`ui.js:129`). Serve il sì di Sergio perché è una lettura della regola.
- **Decina**: opzione «Premi: con la decina», spenta di base: due righe complete della stessa cartella, tra cinquina e
  tombola. In 4 cade all'estrazione 64: divide il vuoto di 28 estrazioni in **15 e 12**. Il blocco della riga non vale per la
  decina, che riguarda la cartella.
- **Tipo**: variante tradizionale (§2). **Lavoro**: S/M. `rules.js`, `ui.js`, `guide.js`, prove. **Rischi**: rileggere la
  fonte prima di scriverla; la classifica guarda solo chi fa tombola (`packages/leghe/src/punti.js:9`) e non cambia.
- **Si accetta se**: su 20.000 partite nessuna riga valida e pronta resta senza premio; la decina non viene mai prima
  della cinquina né dopo la tombola; con l'opzione spenta le partite sono identiche a oggi.
### F · Il tabellone di casa · **P2** («Il mio numero» P1)
- **Il mio numero**: ognuno sceglie dal telefono un numero (la maglia, il numero di casa). Sul tabellone quella casella ha la sua
  pedina nell'angolo; quando esce, l'animale salta fuori e la voce dice «Trentuno: Anna!». Non dà premi: dà a tutti un
  momento, e la famiglia fa il tifo. Anche i numeri della Smorfia di casa hanno un segno, così si aspetta zio Peppe.
- **Tre tavoli, tre case**: un tocco solo cambia Smorfia, tabellone, scene e piattino insieme. **Napoli** (legno, panariello,
  fagioli) · **Sicilia** (maiolica blu e gialla, bucce di mandarino) · **Casa nostra** (la cartella della nonna, di carta,
  con i nomi scritti a mano). Le Smorfie di altre città solo quando se ne legge l'elenco.
- **Tipo**: PROPOSTA NOSTRA, senza effetto sulle regole. **Lavoro**: numero S/M (`rules.js`, mossa libera come `casa`),
  tavoli M (`style.css`, `arene.css`). **Rischi**: con 30 persone due sullo stesso numero (due pedine, al più «+3»);
  non si chiede mai perché quel numero, è un dato personale. **Bilanciamento**: nessun effetto.
- **Si accetta se**: un numero per posto; le cifre si leggono come prima (stessa misura, contrasto almeno 4,5:1); i premi
  non cambiano a parità di seme.
### Scartate, con il motivo
- **Il cartellone che gioca**: vero, ma in casa pesa per sei cartelle. In 4, con 2 cartelle a testa, il banco farebbe la
  tombola nel **49%** delle partite, in 8 nel 29%, in 15 nel 17%. La tradizione lo pareggia facendogli pagare sei quote;
  senza posta è solo ingiusto. P3, eventualmente da 12 persone in su.
- **Premi inventati, poteri, carte «raddoppia»**: funzionano nei bingo digitali, ma qui cambierebbero le regole.

**Da chi si impara**: le sale da bingo inglesi (il pubblico risponde al numero, E); Bingo Blitz (si segna con il dito e
si parla fra un numero e l'altro, E; non se ne prendono poteri e acquisti); le app «Tombola parlante» (la voce dice la
figura, E: nome e testi non si usano).

## 6. La sola cosa da fare se se ne può fare una
**A, «Ti serve il 37».** Lavoro piccolo, nessuna regola toccata, vale per tutti e a ogni partita: più di una estrazione
su quattro smette di essere un numero qualsiasi. La voce che dice la figura (B) e la correzione della riga pronta (E) sono riparazioni e vanno fatte comunque.

## 7. Fonti
Estratti del motore di ricerca, 22/12/2026 (E):
- https://www.napolike.it/gossip/2026/tombola-smorfia-natale-napoletano-giochi-estrazione-361564
- https://lifeinitaly.com/?p=99315 (decina) · https://www.italyheritage.com/traditions/christmas/tombola.htm
- https://filmora.wondershare.it/christmas/come-si-gioca-tombola.html (righe, varianti, secondo premio finale)
- https://www.ilfattoquotidiano.it/2013/12/19/giochi-la-paura-fa-90-la-tombola-pure/820070/ (tombolino)
- https://ca.news.yahoo.com/shadowy-underground-origins-italian-tombola-090000197.html (tombola dei femminielli)
- https://www.ilsussidiario.net/?p=2917984 (segnalini) · https://www.sisal.it/bingo/tombola (solo per i cinque premi)
- https://www.h2g2.com/edited_entry/A3356499 (risposte del pubblico) · https://apps.apple.com/us/app/id529996768 (Bingo Blitz)
- https://apps.apple.com/us/app/id1600502587 (Tombola parlante TV)

Dalle ricerche nel repository (R): https://it.wikipedia.org/wiki/Tombola · https://it.wikipedia.org/wiki/La_smorfia ·
Balarm 21/12/2022 · https://gaynews.it/2019/12/10/napoli-tombola-dei-femminielli-loredana-rossi-samantha-showcabaret-lgbt
(`giochi-delle-feste.md` §2, `tombole-regionali.md` §1-3, `varianti-regionali.md` §2.10, `qa/audit-giochi/feste.md`).
Non verificato: voce e scene su TV vere, telefoni veri, partite con 30 persone, iPhone.

## Realizzato (22/12/2026)

**Che cosa c'è adesso**
- **TOM-A.** Sulla TV, accanto al premio in palio, le sole pedine di chi è a un numero (al più 4, poi «+3»; con l'ambo in
  palio nessuna, sarebbero quasi tutti). Il telefono di ognuno dice «Ti serve il 37», o due o tre numeri; se sono di più
  li mostrano le caselle con il bordo d'oro. `view.attesi` c'è solo nella propria vista. Quando si gioca per la tombola e
  qualcuno è vicino, la stanza si abbassa, il panariello si scuote tre volte e il numero esce dopo 9 secondi. Tolto
  «Mancano alla tombola» (`missing`).
- **TOM-B.** `annuncio(st, prima)` di `ui.js`: «Novanta: la paura!», il padrone del numero, i premi. La carta della figura
  sta sempre nello stesso posto (anche il numero senza nome ha la sua, con il numero in lettere).
- **TOM-B2.** Opzione «Come esce il numero?»: di base «Subito»; «Prima la figura, poi il numero» mostra per 2,5 secondi la
  figura con un «?» nel disco. In quel tempo il numero non è nella pagina, né sulla TV né sui telefoni.
- **TOM-C.** Dodici scene (`scene.js`) legate alla figura, non al numero: 3, 19, 20, 25, 32, 42, 47, 48, 75, 77, 83, 90 a
  Napoli; in Sicilia quelle che ci sono. Stanno dietro il disco, il tabellone e i premi. La gatta, la candela e la neve
  restano nella stanza. Un nome di casa toglie la scena; se il numero fa un premio si vede il premio. Con il caffè 4
  secondi in più.
- **TOM-D.** Il numero uscito aspetta il dito; al numero dopo il segno cade da solo. Fagioli, lenticchie, bucce di
  mandarino, gusci di noce (scelta sul telefono). Chi fa un premio lo grida: la TV aspetta al più 3 secondi, poi lo dice da
  sé. Il premio è del motore, il grido non lo cambia.
- **TOM-E1.** Quando un premio entra in palio, una riga valida che ha già i numeri lo prende subito; se sono più di una lo
  dividono. La TV mostra i due premi in fila (2,2 secondi, e 2 in più di attesa). Da qui la cinquina arriva sempre prima
  della tombola, anche con «No». Scritto nelle regole del gioco.
- **TOM-F1.** «Il mio numero»: la pedina sul tabellone, che salta accanto al disco quando il numero esce. Alla fine «L'ha
  fatta la paura, con il 90».
- **Correzioni.** Il 12 è «'O surdato»; il 40 non ha nome (la ricerca del progetto dice «l'ernia»); la pallina del panariello
  non esce più dallo schermo; in 30 la colonna dei premi non esce più a destra; durata nel catalogo da 10 a 15 minuti.

**Che cosa non c'è, e perché**
- Il «coro» (un pulsante per dire il numero tutti insieme) e la voce con un suo interruttore: servono file comuni.
- «Chi chiama i numeri: una persona»: non è tra le proposte approvate.
- Scene solo siciliane (la Befana, la trottola): prima vanno verificati i nomi su un'edizione stampata.
- 11 e 16 della Smorfia siciliana hanno nomi con un doppio senso: decide Sergio.

**Che cosa non è verificato**
- La voce su una TV vera (e la pronuncia dei nomi di casa), i telefoni veri, l'iPhone (DA VERIFICARE SU IPHONE).
- Le scene viste di seguito in una partita nel browser: qui si sono guardati i fotogrammi, uno per uno, con
  `foto-viste.mjs`. Le partite in 30 sono state giocate dal motore, non da 30 telefoni.
- I nomi della Smorfia sono quelli della ricerca del progetto, non di un'edizione stampata.
