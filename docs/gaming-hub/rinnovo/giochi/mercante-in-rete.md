# Mercante in fiera (`mercante-in-rete`) · rapporto dello specialista (22/12/2026)

Etichette: **DOCUMENTATO** (due fonti indipendenti), **UNA FONTE**, **DA VERIFICARE**, **PROPOSTA NOSTRA**.
Attenzione alle fonti: oggi Wikipedia, Studentville e comesigioca **non si aprono** da questa sessione (rete chiusa). Ho
letto solo gli estratti dei risultati di ricerca; per il resto valgono le letture già fatte dal progetto (§7).

## 1. Il gioco in tre righe

Due mazzi uguali di figure: uno va ai giocatori (poche carte in mano, il resto all'asta), l'altro resta al mercante.
Il mercante scopre le sue carte: chi ha la figura uguale la perde. Le figure che restano prendono i premi coperti.
In famiglia il divertimento è la voce del mercante, l'asta e le trattative («dammi la Gondola!»), non la conta finale.

## 2. Regole e varianti

| Regola | Fonti | Etichetta | Desco oggi |
|---|---|---|---|
| Due mazzi uguali di 40 figure, un mercante | Wikipedia, Eroica Fenice | DOCUMENTATO | sì |
| Le carte non date vanno all'asta, una o più alla volta | Wikipedia, Studentville | DOCUMENTATO | sì, ma quasi vuota |
| Vendita «al buio», senza dire quante carte sono | Wikipedia, Studentville | DOCUMENTATO | no |
| Il mercante batte il prezzo tre volte prima di aggiudicare | Wikipedia (`giochi-delle-feste.md` §4) | UNA FONTE | no |
| Le parole esatte «e uno, e due, e tre» | nessuna trovata per questo gioco | DA VERIFICARE | no |
| Da 1 a 3 carte a testa, 3/4 del mazzo all'asta | Studentville (letta dal progetto); l'app iMercanteInFiera ne dà 2 (scheda dello store) | UNA FONTE più un'app | no: parti uguali, **senza alcuna fonte** |
| Il mercante si ferma e i giocatori comprano, vendono, barattano | Wikipedia, Studentville | DOCUMENTATO | vendita a prezzo fisso, niente pausa |
| Da 3 a 6 premi, scoperti per ultimi, dal più piccolo | Wikipedia, Studentville | DOCUMENTATO | 3, 4 o 5 |
| Il mercante amministra e non gioca | ricerca del progetto | UNA FONTE | gioca anche lui (adattamento dichiarato) |
| «Premio Esposito», carta senza premio scoperta per ultima | Wikipedia | UNA FONTE | no |

## 3. Com'è oggi (film di base, più due miei film a 3 posti, uno fino alla fine)

- **TV**: due terzi del panno sono verdi e vuoti. In alto cinque riquadri di numeri, a destra una sola carta piccola, in
  basso i posti con due numeri. Le 40 figure, la cosa più bella del gioco, non si vedono mai insieme. Un cerchio dice
  «4 · In vendita» ma non che cosa, né di chi, né a quanto. I premi sono riquadri vuoti con un numero.
- **Telefono**: le tue figure sono grandi e belle. Le carte in vendita degli altri stanno sotto tutte le tue.
- **Asta**: in 3 si vende **una** carta, in 4 quattro. Poi 37 carte escono ogni 12 secondi: 7 minuti e mezzo uguali.
- **Chi aspetta** guarda. **Chi è fuori** può solo comprare. Se nessuno offre e nessuno compra, resta senza carte prima
  dei premi il 46% dei giocatori in 4, il 61% in 6 e il 72% in 8 (400 partite simulate per ogni numero di posti).
- **Fine**: il primo premio, il momento più atteso, non si vede: arriva subito il pannello con la classifica.

## 4. Problemi, in ordine di gravità

Privacy: nessun difetto trovato. Le prove del gioco sono verdi (24 su 24). I difetti 1-4 sono riprodotti con uno script
sul motore (il 4 con i conti); il 5 e il 6 sono letti nel codice del tavolo.

1. **Chi compra può pagare un prezzo che non ha visto.** La mossa `compra` porta la carta e non il prezzo
   (`rules.js`, `legal` e ramo `compra`). Se il venditore ritira e rimette in vendita un attimo prima del tocco, si paga
   il prezzo nuovo: nella prova 30 gettoni invece di 1.
2. **Il mercante può regalarsi le carte.** Gioca anche lui, offre 1 e un istante dopo tocca «Aggiudica»: tre carte per 1
   gettone, gli altri non hanno il tempo di rispondere. Può anche ritirare subito un lotto (`legal`, fase `asta`).
3. **La frase del catalogo dice il contrario della regola**: «I premi vanno a chi ha le carte estratte»
   (`games/catalog.js:118`, anche in `testi/20-catalogo.csv`). Chi ha una carta estratta la **perde**.
4. **L'asta non conviene quasi mai.** Prima dell'estrazione tutte le figure hanno la stessa probabilità, quindi una carta
   vale in media i gettoni in tavola diviso 40. Il prezzo di pareggio è quota diviso carte date a testa: 0,4 gettoni in
   3, 0,6 in 4, 0,8 in 6. L'offerta minima è 1: chi offre, in media, ci rimette. Il gioco dell'asta premia chi non offre.
5. **L'asta può restare ferma per sempre.** `automatica` in asta è `null` e il gioco non ha computer, quindi non valgono
   né il tempo per mossa né i 3 minuti (`table.js`, `puntaTempo`). Se il mercante posa il telefono, tutti aspettano.
6. **Se uno solo lascia, la partita finisce per tutti** (`table.js`, caso `lascia`, giochi senza computer). Con 20
   persone a tavola è un rischio serio. Nel Mercante nessuno sarebbe indispensabile.
7. **Il primo premio non va in scena.** Con l'ultimo premio la partita è finita, il pannello copre tutto e la scena con la
   coppa (`ui.js`, `centre`, livello 3) è codice che non parte mai. Anche la festa di luci dell'arena resta coperta.
8. **Sul telefono «Compra» è in fondo**, dopo tutte le proprie carte (`ui.js`, `hand`: `${grid}${market}`). Con 13 carte
   non si vede; la TV rimanda al telefono e il telefono lo nasconde. Il mercato, di fatto, non esiste.
9. **La TV scrive 232 KB di disegni che nessuno vede**: `.mr-minis` è in `display:none` (`style.css:425`) ma `table()` lo
   disegna a ogni stato (240 KB in tutto, in 4 posti). Pesa sulle TV vecchie.
10. **Giro di prova**: mostra il codice della figura al posto del nome («È uscita la figura «caravella»»,
    `games/prove.js:226`; deve usare `nomeFigura`). «Fungo e Carote» diventa «fungo».
11. **Sovrapposizioni sulla TV**: «Le carte escono da sole · intanto si compra e si vende» tocca «Impronta»; «Persa» copre
    «In vendita»; «Venduta» copre «Asta finita»; «Bruno incassa» è attaccato ai gettoni; «La Giapponesina» perde l'ultima
    lettera contro la cornice.
12. **Parole**: «In vendita» indica sia il lotto all'asta sia le vendite tra giocatori; «Offerta arrivata tardi» riceve
    «Si rilancia di 1, 2 o 5 gettoni» (non spiega che un altro è stato più veloce); «Anna compra Il Guerriero» ha la
    maiuscola in mezzo; «incassa» sa di denaro, meglio «prende»; la nota «senza valore» occupa la TV per tutta la partita.

## 5. Proposte

I difetti 1, 3, 10, 11 e 12 sono correzioni da fare comunque (S), fuori dal conto delle sei. I testi qui sotto sono
bozze: vanno passati con la skill `scrittura-desco`.

### P-1 · L'asta battuta dal tavolo: «E uno… e due… e tre!» · **P0** · M

- **TV**: la figura all'asta è enorme al centro, sotto c'è chi offre di più con la pedina e il numero. Dopo 4 secondi senza
  rilanci il martelletto batte e compare **UNO**, poi **DUE**, poi **TRE** e «Venduta». Ogni rilancio cancella il conto.
- **Telefono**: tre pulsanti grandi, +1, +2 e +5, con il totale; il conto si vede anche lì. Chi è in testa legge «Sei in
  testa». Il mercante sceglie solo quante carte mettere; se non sceglie entro 15 secondi il tavolo ne mette una da 3.
- **Regola**: i tre colpi sono di Wikipedia (UNA FONTE); che li batta il tavolo è un ADATTAMENTO. Il mercante non può più
  chiudere né ritirare da solo: spariscono i difetti 2 e 5. Per questo non serve un'opzione.
- **Come**: `lot.conto` (0-2) nello stato, mossa `batti` data da `rules.automatica`; al terzo colpo aggiudica, o ritira se
  nessuno ha offerto. File: `rules.js`, `ui.js`, `style.css`, `prove.js`, `guide.js`, `services/table/src/table.js`.
- **Rischio vero, da non perdere**: `puntaAutomatica` tiene la sveglia già puntata quando posto e tipo sono uguali
  (`table.js:359`). Senza una chiave in più (`automatica` → `chiave: lotto-offerta-conto`) un rilancio **non** farebbe
  ripartire i secondi e l'asta si chiuderebbe in faccia a chi rilancia. La Tombola e il Cavadduzzu non cambiano.
- **In più**: nessuno è più indispensabile: chi lascia resta come posto fermo e la partita continua (difetto 6).
- **Bilanciamento**: dopo un rilancio ci sono sempre 3 colpi per rispondere; con il ritmo «calmo» i tempi raddoppiano già.
- **Accettazione**: il mercante non ha `aggiudica` né `ritira` in `legal`; un'offerta riporta `conto` a 0; un rilancio a 100
  ms dal colpo sposta la sveglia di almeno 4 secondi (prova sul tavolo); un'asta senza alcun tocco arriva all'estrazione;
  se un posto su cinque lascia, la partita arriva alla fine e il totale dei gettoni non cambia.

### P-2 · La fiera si vede: la bacheca delle figure vive · **P0** · M

- **TV, asta**: solo la figura in vendita, grande, e i premi. **TV, estrazione**: a sinistra l'ultima carta uscita, alta
  mezzo schermo; a destra la bacheca con **tutte le figure ancora in gioco**, senza nome, con la pedina di chi le ha.
  Quando una esce si gira e resta un posto vuoto. Quando ne restano 24, 12 e 6 la bacheca si ridisegna più grande: alla
  fine ci sono poche figure enormi. È il conto alla rovescia del gioco, senza una parola.
- **In vendita**: la figura sulla bacheca prende un cartellino con il prezzo. Il cerchio «4 · In vendita» sparisce.
- **Premi**: pacchetti disegnati (nastro e fiocco) di tre grandezze, con il numero. Via «In tavola» (è la somma dei premi),
  «Asta finita» e la nota fissa. Una frase sola in basso, corta: «Escono le carte».
- **Telefono**: se la carta uscita era tua, si gira anche nella tua mano, con «Persa».
- **Regola**: tradizionale, le carte di tutti sono scoperte per regola (Wikipedia); la vista le ha già, la privacy è uguale.
- **Beneficio**: chi guarda la TV tifa per una figura, e «chi ha la Gondola?» ha una risposta sullo schermo.
- **Rischi**: Sergio il 10/12 ha chiesto meno informazioni e le figure furono tolte per questo. Qui sono immagini senza
  testo e diminuiscono, ma **la scelta va mostrata a Sergio con le due schermate**. Con 40 figure su 1920×1080 ognuna è
  circa 140 px: si riconosce, ma va guardata da 3 metri. Da 13 a 20 giocatori i posti si stringono: da provare.
- **File**: `ui.js`, `style.css`, `figure.js` (ogni disegno una volta sola come `<symbol>`, poi `<use>`; via `.mr-minis`).
- **Accettazione**: la bacheca ha tante figure quante le carte vive della vista; nessuna carta premio coperta è marcata;
  l'HTML della TV sta sotto 60 KB; nessuna sovrapposizione a 3, 8 e 20 posti nel film; Chromium 94.

### P-3 · Poche carte in mano, tante all'asta, e un ritmo che cambia · **P0** · S

- **Carte**: 3 a testa in 3, 2 in 4 e 5, 1 da 6 in su; all'asta ne vanno da 20 a 34 (in 6 sono 34, oggi 4). È la regola di
  Studentville (UNA FONTE, più un'app); quella di oggi non ne ha nessuna e resta come opzione.
- **Perché cambia tutto**: il prezzo di pareggio sale da 0,4-0,8 a 1,7-5 gettoni. Rilanciare ha senso, sbagliare costa, e i
  gettoni offerti fanno crescere i premi sotto gli occhi di tutti.
- **Ritmo**: 5 secondi a carta, due pause di 25 secondi («Il mercante si ferma»: si tratta) e 10 secondi per le ultime
  cinque. Sono circa 4 minuti invece di 7 e mezzo. L'asta, con lotti da 3, è di 10-12 lotti: circa 3-4 minuti.
- **Rischi**: il benchmark aveva **rimandato** la proposta per «fonti deboli» (`00-direzione-creativa.md`, voce 36): la
  decisione è di Sergio. Con 1 carta a testa chi non compra può uscire presto: serve la P-5.
- **File**: `rules.js` (`cardsEach`, `automatica.ms` secondo le carte rimaste), `guide.js`, `prove.js`, le prove del gioco.
- **Accettazione**: carte a testa e all'asta corrette da 3 a 20; almeno 20 carte all'asta; la somma dei tempi
  dell'estrazione sta tra 3 e 5 minuti; il totale dei gettoni non cambia mai; la vecchia divisione resta scelta.

### P-4 · Il mercato vero: «Me la vendi?» · **P1** · M

- **Telefono**: durante l'estrazione «Compra» sta **sopra** le proprie carte. Si tocca una figura viva di un altro e si fa
  un'offerta. Chi la possiede legge «Bruno ti offre 8 gettoni per la Gondola» con «Vendi» e «Tieni». Resta il prezzo fisso.
- **TV**: un fumetto dalla pedina di chi offre alla figura; se si chiude, la figura cambia pedina e i gettoni volano.
- **Regola**: comprare e vendere durante la scoperta è DOCUMENTATO; che l'offerta parta da chi compra è un modo di farlo.
- **Beneficio**: chi è senza carte rientra davvero. Il bluff c'è già: chi rifiuta troppo fa capire che ci tiene.
- **Rischi**: troppe richieste. Una sola aperta per giocatore, scade alla carta dopo. I gettoni si controllano al «Vendi».
- **Accettazione**: `compra` e `accetta` portano il prezzo e il motore rifiuta un prezzo diverso da quello corrente; una
  richiesta su una carta estratta sparisce; mai gettoni sotto zero; «Compra» visibile senza scorrere con 13 carte in mano.

### P-5 · Il gran finale, e qualcosa da fare per chi è fuori · **P1** · M

- **TV**: finita l'estrazione restano 3 figure e 3 pacchetti. Buio intorno, i pacchetti si aprono dal più piccolo: trema,
  si solleva il coperchio, esce la figura, la pedina del padrone salta. Il **primo premio si vede per 6 secondi** prima
  della classifica. Prima di ogni pacchetto si può ancora trattare.
- **Chi non ha carte**: sul telefono «Per chi fai il tifo?». Sceglie una figura viva; la sua pedina, piccola, compare lì
  vicino sulla TV. Se la figura prende il primo premio, a fine partita ha la stella «Ci ha visto giusto».
- **Regola**: ordine dei premi DOCUMENTATO; il tifo è PROPOSTA NOSTRA, **opzione spenta** di partenza, senza gettoni,
  senza punti e senza niente in palio, così non assomiglia a una puntata.
- **Come**: dopo l'ultimo `scopri` una fase `finale` che il tavolo chiude da solo (`automatica`). File: `rules.js`, `ui.js`,
  `style.css`, `arene.js`.
- **Accettazione**: tra l'ultimo premio e `over` passano almeno 6 secondi; la scena del primo premio parte nel film; il
  tifo non cambia gettoni, `ranking` e `winners`; chi ha carte non può tifare.

### P-6 · La scatola chiusa e la voce del mercante · **P2** · M

- **TV**: una scatola con il punto interrogativo. Dentro ci sono da 1 a 3 carte e nessuno sa quante. Accanto, in un fumetto,
  la frase scelta dal mercante. Quando è venduta si apre davanti a tutti.
- **Telefono del mercante**: vede quante carte ci sono e sceglie tra quattro frasi pronte («È pesante!», «Ne resta una
  sola?»…). Può dire il vero o bluffare. Sulla scatola chiusa **non può offrire**, perché sa che cosa c'è dentro.
- **Regola**: la vendita al buio è DOCUMENTATA; opzione. Il bluff utile è sul **numero**: prima dell'estrazione ogni figura
  ha la stessa probabilità di essere un premio.
- **Rischi**: è la prima informazione privata del gioco (chiede la prova di privacy per posto). Mai testo libero.
- **Accettazione**: nessuna vista tranne quella del mercante contiene numero e figure della scatola; il mercante non ha
  `offri` sulla scatola; il numero di carte ancora da vendere, visibile a tutti, non fa indovinare la scatola.

### Che cosa non consiglio adesso
- **Il computer come avversario.** Il tavolo obbliga il computer a muovere: se `bot` non sceglie, vale `legal[0]`
  (`table.js`, `tick`). In un'asta rilancerebbe sempre. Prima serve la mossa «aspetto». P3.
- **Premio Esposito**: una fonte sola e toglie valore al finale. **Foto o figure nuove**: già deciso (G21).

### Proprietà intellettuale
- Nome: marchio del 2023 di un programma TV (classi 38 e 41), ancora **da verificare con un legale**. Niente richiami: no
  alla «Gatta Nera», no a valletti, scenografie o frasi del programma. «Il Gatto» resta una figura come le altre.
- Le 40 figure sono disegni nostri; gli stessi 40 soggetti del mazzo tradizionale sono un rischio accettato, da verificare.
- I pacchetti e la scatola si disegnano da zero, senza numeri sopra e senza la parola «pacchi»: ricorda un altro programma.

### Giochi da cui imparare (solo la meccanica; estratti di ricerca letti oggi)

- **Modern Art** (Knizia): aste di tipo diverso nella stessa partita tengono viva l'attenzione → lotto aperto e scatola.
- **For Sale**: si compra in una fase e si usa nell'altra, circa 15-20 minuti → asta breve, poi mercato breve.
- **Bidiots** (Jackbox): aste con telefono e TV, ogni telefono ha un'informazione sua → la voce del mercante.

## 6. La sola cosa da fare

**P-1, l'asta battuta dal tavolo**, insieme alla riga di P-3 che riempie l'asta: senza carte da vendere il martelletto
batterebbe una volta sola. Se ne resta proprio una, P-1: chiude anche i due difetti più ingiusti dell'asta (2 e 5).

## 7. Fonti

- Wikipedia: https://it.wikipedia.org/wiki/Mercante_in_fiera · letta dal progetto il 03/12/2026, **oggi non raggiungibile**.
- Studentville: https://www.studentville.it/guide/mercante-in-fiera-regole-del-gioco/ · letta dal progetto; oggi solo
  l'estratto (una o più carte, somma di partenza, vendite al buio, premi per ultimi). L'estratto non dice «da 1 a 3 carte».
- Eroica Fenice: https://www.eroicafenice.com/giochi-da-tavolo/mercante-in-fiera-come-si-gioca-regole-e-storia-di-un-classico/
  · solo estratti (due mazzi da 40, persuasione del mercante, scambi, scoperta finale).
- WOPC: https://wopc.co.uk/italy/modiano/mercante-in-fiera-di-jacovitti · mazzo d'autore del 1975, due mazzi da 40.
- Modern Art: https://en.wikipedia.org/wiki/Modern_Art_(game) · For Sale: https://gamerules.com/rules/for-sale/ ·
  Bidiots: https://jackboxgames.com/bidiots · solo estratti.
- Non verificato: TV e telefoni veri, partite con persone, tempi e prezzi proposti (calcolati, mai giocati), film oltre 3
  posti (nei giochi senza computer `tools/e2e/hub-giochi.mjs:43` ignora `POSTI`).

## Realizzato (22/12/2026)

Le decisioni di `../decisioni.md` valgono più del rapporto qui sopra. File: `games/mercante-in-rete/` (`rules.js`,
`ui.js`, `style.css`, `figure.js` e il nuovo `pacchi.js`), `test/games/mercante-in-rete.test.mjs` e le voci del gioco in
`games/catalog.js`, `games/guide.js`, `games/prove.js`.

**Che cosa c'è**

- **MER-1, l'asta la batte il tavolo.** Il mercante apre un lotto (se non fa niente per 15 secondi lo apre il tavolo; dalla
  volta dopo ne aspetta 6). Si aspetta la prima offerta 8 secondi, poi «E uno…», «E due…», «E tre!» ogni 3 secondi. Un
  rilancio fa ripartire il conto dopo 4 secondi (`automatica.chiave`). Un lotto senza offerte resta di nessuno. Le mosse
  `aggiudica` e `ritira` non esistono più.
- **MER-7, il prezzo visto.** `compra`, `offri` e le altre mosse portano il prezzo che la persona aveva davanti. Se è
  cambiato, il tavolo rifiuta e dice il prezzo nuovo. Nessuna fase resta ferma se qualcuno non fa niente.
- **MER-3, il ritmo.** Una carta esce ogni 5 secondi, le ultime cinque ogni 10. In mezzo ci sono due pause di 25 secondi con
  l'orologio, per vendere e comprare. L'opzione «Poche a testa, il resto all'asta» è **spenta**: 3 carte in tre, 2 in
  quattro o cinque, 1 da sei in su.
- **MER-4, il mercato.** Sul telefono ci sono «Le tue» e «Degli altri». «Compra» sta sopra le proprie carte. È una fila sola che
  scorre di lato e, quando c'è un'offerta da decidere, aspetta: prima si risponde (in «Degli altri» si compra sempre). A chi ha una
  figura si offrono 2, 5, 10, 20 o 30 gettoni: lui sceglie «Vendi» o «Tieni».
- **MER-5, i premi.** Si aprono uno alla volta, dall'ultimo al primo. Anche il primo si apre sulla TV,
  che prima passava senza farsi vedere.
- **MER-2, la TV.** Le figure tornano sulla TV, grandi, solo quando ne restano 12 o meno. I posti reggono fino a 20 persone.
- **Altri difetti.** I disegni stanno una volta sola nella pagina (`<symbol>` e `<use>`), le sovrapposizioni sulla TV sono
  tolte, catalogo, regole e giro di prova sono riscritti sulle regole nuove.

**Scelte da confermare**

- Un'offerta a un altro scade dopo 3 carte uscite, non alla prossima: con una carta ogni 5 secondi non si farebbe in
  tempo a leggerla.
- «E uno, e due, e tre» è l'uso delle aste in generale: non c'è una fonte per questo gioco. La distribuzione nuova ha una
  fonte sola (per questo è spenta).

**Che cosa non c'è**: il tifo di chi è fuori (rimandato), la scatola chiusa (MER-6, rimandata), l'uscita di un giocatore
senza chiudere la partita (è in `services/table/src/table.js`).

**Prove**: 33 prove del gioco verdi. Tre prove comuni parlano ancora delle mosse vecchie: `test/table/tempo.test.mjs`,
`test/table/sostituto.test.mjs`, `test/hub/gesti-giochi.test.mjs` (una ciascuna).

**Non verificato**: Chromium 94 (il CSS è stato solo riletto), WebKit e iPhone, TV e telefoni veri, il film di
`tools/e2e/hub-giochi.mjs`, partite con persone. Tempi e prezzi sono calcolati, mai giocati.
