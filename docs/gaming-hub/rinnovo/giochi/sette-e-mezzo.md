# Sette e mezzo · rapporto dello specialista (22/12/2026)

## 1. Il gioco

Uno tiene il banco, gli altri giocano ognuno contro di lui. Ognuno ha una carta coperta e chiede carte scoperte per
avvicinarsi a sette e mezzo; chi lo supera sballa. Il banco gioca per ultimo, a carte scoperte, e vince i pari.

In famiglia il bello sta in tre cose: la carta che si scopre piano, la tavola che grida «carta!» o «stai!», il banco che
passa di mano. (Le prime due sono esperienza comune: **DA VERIFICARE**, nessuna fonte trovata le descrive. La terza è
documentata, §2.) Oggi Desco ha le regole giuste, ma di queste tre cose rende solo la terza, e di rado.

## 2. Regole e varianti

**Limite della ricerca.** Oggi questa macchina non apre né pagat.com né it.wikipedia.org (nome del sito non risolto),
quindi **non ho letto pagine intere**. Uso: [R] le citazioni di pagat e Wikipedia già lette dal progetto il 3 e il 6
dicembre (`rules.js`, `varianti-regionali.md` §2.8); [E] gli estratti del motore di ricerca di oggi. Le quattro letture
dirette chieste dall'incarico **non ci sono**. Prima di scrivere una regola nuova si rilegge la pagina.

| Regola | Etichetta | Fonti |
|---|---|---|
| Asso 1, 2-7 il numero, figure mezzo; una coperta, le altre scoperte; il banco gioca ultimo e vince i pari | DOCUMENTATO | pagat, Wikipedia [R]; Agimeg [E] |
| Reale: 7½ con due carte, vale doppio e fa prendere il banco; se più d'uno, al primo di turno | DOCUMENTATO | pagat, Wikipedia [R]; Agimeg, MarsicaLive [E] |
| Se nessuno fa il reale il banco passa **a fine mazzo** | DOCUMENTATO | Wikipedia [R]; Agimeg [E] |
| Il banco passa **a ogni mano**, nel verso del gioco | DOCUMENTATO | Wikipedia inglese, Agimeg [E] |
| Basta un 7½ qualunque per prendere il banco | UNA FONTE | pagat, regola di base [R] |
| Matta: re di denari, vale quanto conviene; per alcune case è una figura normale | DOCUMENTATO; «normale» UNA FONTE | pagat, Wikipedia [R]; MarsicaLive [E] |
| Matta da sola: mezzo punto | UNA FONTE | Wikipedia [R]; già opzione |
| Prima carta 4 (o 3) che si cambia; al sud il 4 è «barella» | DOCUMENTATO; il nome UNA FONTE | pagat, Wikipedia [R]; già opzione |
| Due sette pagano triplo («triplé»). Novara: il banco non passa; pagat: passa | DOCUMENTATO, fonti discordi sul banco | pagat, Wikipedia [R]; Fatto Quotidiano [E] |
| Marsica: il primo banco al più anziano; fagioli o ceci come gettoni | UNA FONTE | MarsicaLive [E] |
| Sicilia: si alterna chi fa il mazziere | UNA FONTE | Balarm [E] |

**Una regola che oggi manca.** Desco rimescola il mazzo a ogni mano (scelta dichiarata, `rules.js:28`). Così il «fine
mazzo» non arriva mai e il banco passa **solo** con il reale o se chi lo tiene resta senza gettoni. È tradizione per
metà, e ha un effetto grosso (§4, D1).

**Da altri giochi, solo la meccanica.** Baccarat dal vivo: la carta piegata poco alla volta, e nelle versioni digitali la
scopre chi gioca [E]; è un gioco da casinò, si prende il gesto e mai l'aspetto. Flip 7: «ancora una o mi fermo», chi
sballa esce solo per quel giro [E]. Jackbox: chi non gioca partecipa dal telefono [E].

## 3. Com'è oggi

Guardati: le schermate di partenza; un film della TV in 4 (otto quadri); una partita in 4 con TV e due telefoni da
390×844, un passo alla volta. Le 38 prove del gioco sono verdi. Non guardati: 8-12 posti, telefoni veri, TV vera.

- **TV**: banco in alto, posti sotto, carte grandi, frase «Tocca a Bruno · carta o sta». Si legge bene **durante** il
  giro, male **a mano finita**.
- **Telefono di chi gioca**: coperta grande con il bordo d'oro, mazzo da toccare o trascinare, totale, «Sto».
- **Chi aspetta**: vede «Tocca a Nonna Ada» e le proprie carte ferme. Niente da fare. In 8 una mano ha circa 15 mosse.
- **Il banco**: è il protagonista, ma aspetta tutta la mano come gli altri.
- **Chi ha sballato**: «Hai sballato» e la carta ancora con la parola «Coperta», finché la mano finisce.
- **Chi è senza gettoni**: quasi non esiste. Con 20 gettoni sono da 0 a 0,18 eliminati a partita: niente lavoro qui.

**Numeri** (computer contro computer; 600 partite per caso, 1500 per la tabella di D1). Reale 3,5% delle mani di un
giocatore; 7½ in tutto 8%; sballa il 25% (computer normale) o il 34% (bravo); il banco sballa nel 24-32% delle mani.

## 4. Problemi, dal più grave

Nessuna carta privata esce dalla vista: ho riletto `view()` e guardato i telefoni, e le prove sulla privacy passano.

- **D1 · Chi apre il tavolo vince quasi il doppio (equilibrio).** Il banco guadagna in media (+0,42 gettoni a mano in 4,
  +0,98 in 8), parte sempre dal posto 0 e quasi non si muove. In 4, 10 mani: vittorie **47 · 18 · 17 · 18%** (equo 25).
  In 8: 32% contro 9-10%. Nel 38% delle partite in 4 il banco non cambia mai. `rules.js:220, 290-292`.
- **D2 · Il computer che tiene il banco sbaglia con la matta scoperta.** Ha 7; un avversario ferma con la matta scoperta:
  chiede carta a tutti e tre i livelli, e circa 7 volte su 10 sballa. Causa: `bot.js:48` somma mezzo punto ai punti
  scoperti, ma con la matta quei punti sono già «7» per convenienza, e il totale vero è 7 circa 6 volte su 10 (il banco vincerebbe).
- **D3 · «7 scoperti» con la matta è fuorviante.** `rules.js:311`: `open` calcola la matta come se la coperta non ci
  fosse. La TV scrive «7 scoperti» qualunque carta ci sia sotto; con l'opzione «da sola vale mezzo» scrive «½» anche se
  la matta sola non è.
- **D4 · TV a mano finita, scritte una sull'altra** (in 4). «Sballato −1» copre la pedina e i punti finiscono sotto le
  carte; «il reale dà il doppio: 2 gettoni» copre pedina e nome, e il «7½» è mezzo nascosto. Succede proprio nei due
  momenti da ricordare. `ui.js:182`, `style.css:60-66`: la forma breve c'è solo da 8 posti in su e sul telefono.
- **D5 · Il finale è tutto in un colpo.** Con l'ultima mossa del banco, nello stesso disegno: carte scoperte, esiti,
  gettoni, scena. `settle()` è giusto; manca la regia (`frames` di `ui.js:135` ferma solo il riepilogo del computer).
- **D6 · La carta arriva già scoperta.** TV e telefono la mostrano insieme al nuovo totale: zero suspense. Quando uno
  sballa, dopo 1,1 secondi il computer accanto ha già mosso.
- **D7 · La matta non si spiega.** In `base/film-sette-e-mezzo-04.png` Zio Pino vince con un re e «7», senza un perché.
- **D8 · «Sballato» ha la stessa pillola d'oro di «Sette e mezzo!»**: sembra una festa. In più copre la pedina di chi ha
  sballato e il bordo del banco (`base/giochi-sette-e-mezzo-tv.png`).
- **D9 · La lampada si accende in ritardo**: `ui.js:162` aspetta `v.summary`, quindi la luce arriva a fine mano e non
  quando esce il sette e mezzo.
- **D10 · Mano nuova sporca**: per circa mezzo secondo le carte vecchie, anche quelle grigie, stanno sopra le nuove.
- **D11 · La mano nuova aspetta un tocco del banco**, sotto gli occhi di tutti. Se il banco è una persona che si è
  allontanata non la fa partire nessuno: l'attesa lunga salta i riepiloghi (`services/table/src/table.js:444`).
- **D12 · Telefono 390×844, sei carte o più**: il mazzo va a capo e «Sto» esce in basso dallo schermo.
- **D13 · Telefono di chi ha aperto il tavolo, con la TV accesa**: il pulsante della TV esce a destra dalla barra. La
  barra è comune: va controllata anche negli altri giochi.
- **D14 · Piccoli**: «Coperta» resta scritta dopo lo sballo, quando la vedono tutti (`ui.js:227`); sul telefono le carte
  proprie sballate non si spengono, sulla TV sì; la nota sulla TV («1 gettone a mano. Gettoni di gioco, senza valore.»)
  resta tutta la partita: basta alla prima mano.

## 5. Proposte

### P1 · La carta si sfila — priorità P0, complessità M

- **TV**: la carta chiesta arriva coperta al posto di chi gioca, scivola di lato da sotto un dorso e si scopre. Totale,
  frase ed eventuale scena cambiano solo dopo.
- **Telefono**: la stessa carta arriva coperta e grande. Chi vuole la scopre con il dito, poco alla volta; se non la tocca
  si sfila da sola. Il totale appare a carta scoperta. Alla fine del tempo è scoperta per tutti, dito o no.
- **Tempo**: 0,9 s; 1,5 s quando i punti **scoperti** sono 5 o più e per le carte del banco; 0,6 s da 8 posti in su.
  Stima: 4-5 secondi in più a mano in 4, 9 in 12.
- **Privacy, il punto delicato**: la durata dipende **solo** dai punti scoperti, che vedono tutti. Se dipendesse dal
  totale vero, una carta lenta direbbe alla stanza che cosa c'è sotto.
- **Tipo**: proposta nostra di presentazione; la regola non cambia (la carta chiesta resta scoperta).
- **Come**: `frames()` mette prima un fotogramma con la carta coperta e nessuna mossa; `rules.pausa` fa aspettare il
  computer (serve nello stato chi ha appena avuto una carta); gesto e CSS solo del gioco. File: `ui.js`, `rules.js`,
  `style.css`, forse `gesti.js`.
- **Rischi**: può ricordare un casinò, quindi niente luci, niente nomi, niente fiches. Il dito non deve mandare mosse.
- **Accettazione**: nel fotogramma coperto la carta e il totale nuovo non sono nell'HTML di TV e telefono; stessa durata
  con coperta diversa e scoperte uguali; con «meno movimento» la pausa resta e il movimento no; il computer non muove
  durante la pausa; stato e registro delle mosse identici a oggi.

### P2 · La resa dei conti — priorità P0, complessità M

- **TV**: finito il banco, prima il suo numero enorme («Banco 6½»); poi, posto per posto nell'ordine di gioco, si gira la
  coperta e **un gettone vola** verso il banco o verso il giocatore. Al massimo 3,5 secondi in tutto, anche in 12 (a
  gruppi). A ogni posto restano **due** cose: i punti e «+1», «−1» o «+2», mai quattro pillole. Ripara D4, D5 e D10.
- **Il gettone in gioco si vede**: un gettone grande davanti a ogni posto durante la mano. Chi sballa lo vede partire
  subito, come vuole la regola.
- **Telefono**: la propria riga («Hai 7, il banco 6½: +1») quando tocca al proprio posto.
- **La mano nuova parte da sé** dopo circa 5 secondi (`rules.automatica`, come nella Tombola); al banco non resta niente
  da premere. Ripara D11. «Chiudi la partita» resta dov'è.
- **Tipo**: presentazione; i pagamenti non cambiano. **File**: `ui.js`, `style.css`, `rules.js`, `games/prove.js`.
- **Rischi**: troppo lenta alla decima mano, da cui il tetto; con «Finché volete» serve il tempo di premere «Chiudi».
- **Accettazione**: TV in 2, 4, 6, 8 e 12, con reale e sballati insieme: nessun riquadro di testo tocca un altro, la
  pedina o una carta; durata entro 3,5 s; la somma dei gettoni non cambia; la mano nuova parte senza tocchi anche se il
  banco è scollegato.

### P3 · Il banco gira — priorità P0, complessità S-M

- **Opzione** «Chi tiene il banco?»: «Passa con il reale» (oggi) · «Passa a ogni mano». È **variante documentata** (§2).
  Con la seconda il reale vale sempre doppio, ma non sposta il banco. Si finisce il giro: le mani si arrotondano in su
  al multiplo dei giocatori ancora in gioco, così tutti tengono il banco le stesse volte.
- **TV**: la targa del banco va da un posto all'altro con «Il banco passa a Bruno» (scena già pronta). **Telefono**:
  «Tieni tu il banco: giochi per ultimo e vinci i pari».
- **Beneficio**: tutti provano il ruolo più bello e la classifica diventa onesta. Provato sulle regole di oggi:

| Vittorie per posto (%) | oggi | il banco gira |
|---|---|---|
| in 4, 12 mani | 46 20 19 15 | 27 22 26 25 |
| in 6, 12 mani | 36 13 14 13 14 11 | 17 17 16 17 16 17 |
| in 8, 16 mani | 27 10 11 11 10 10 10 11 | 13 12 13 11 13 14 12 12 |

- **Il predefinito**: consiglio «Passa a ogni mano». Cambia una regola di partenza, quindi **decide Sergio**, con le due
  schermate. Senza il giro completo il difetto resta in parte (in 8, 10 mani: 19 e 20% ai primi due posti).
- **File**: `rules.js`, `guide.js`, `prove.js`, testi, prove. **Rischi**: il reale perde un premio (resta il doppio); le
  partite in 12 si allungano di due mani; partite salvate e rigioco devono valere senza la nuova opzione.
- **Accettazione**: con la nuova scelta ognuno tiene il banco lo stesso numero di volte (se nessuno esce); chi è senza
  gettoni si salta; su 1500 partite in 4 nessun posto si allontana più di 5 punti dal 25%.

### P4 · Chi aspetta è dentro la mano — priorità P1, complessità M

- **Contro il banco**: quando gioca il banco le sue carte sono pubbliche. Il telefono di chi è rimasto dice, grande e solo
  a lui: «Il banco ha 5. Tu hai 6½: per ora vinci». A ogni carta del banco cambia: è il momento migliore della mano e
  oggi il telefono scrive soltanto «Gioca il banco». Il confronto lo calcolano le regole nella vista di quel posto, non
  l'interfaccia. Da solo è S.
- **Il coro**: chi non è di turno, anche sballato o senza gettoni, ha due pulsanti grandi, «Carta!» e «Stai!». Sulla TV,
  vicino a chi gioca, due mani con il numero («3 carta, 1 stai»). **Niente punti, niente gettoni, niente «indovina»**:
  è tifo, altrimenti diventa una posta sulla mano di un altro. Usa la strada delle reazioni, fuori dalle regole.
- **Tipo**: proposta nostra; il coro si può spegnere. **File**: `rules.js` (vista), `ui.js`, `reazioni.js`, `table.js`.
- **Rischi**: chi tifa conosce la propria carta, come al tavolo vero; il tasto non deve sembrare la propria mossa.
- **Accettazione**: il confronto c'è solo nella vista del proprio posto, mai in quella della TV o degli altri; il coro non
  entra nel registro delle mosse; si azzera quando cambia chi gioca; un voto a testa, che si può cambiare.

### P5 · Tre momenti diversi, e la matta che parla — priorità P1, complessità S

- **Sballo**: niente oro. Le carte tremano e si spengono, la lampada ha un guizzo, sul posto un «8½» rosso.
- **Sette e mezzo**: la luce piena arriva **subito** (D9). **Reale**: scena grande con le due carte e «Vale doppio».
- **La matta**: quando è scoperta per tutti porta un cartellino grande «vale 7»; sul telefono di chi ce l'ha, subito. Con
  la matta scoperta e la coperta ancora nascosta la TV scrive solo «matta», non «7 scoperti» (D3, D7).
- **Tipo**: presentazione. **File**: `ui.js`, `rules.js` (`mattaVale`, `open`), `bot.js`, `style.css`, `arene.css`.
- **Rischi**: il valore della matta, detto alla TV prima del tempo, rivela la coperta: solo quando le carte sono scoperte.
- **Accettazione**: `mattaVale` è null nella vista altrui finché c'è la coperta; la chiave della luce cambia nello stato in
  cui esce il 7½; le scene non coprono pedina e nome.

**Fuori dalle proposte, da riparare comunque**: D2 e D3 (S, poche righe e una prova), D12, D13, D14.
**Scartate**: triplé (due sette capitano di partenza meno dell'1% delle volte, e le fonti non concordano sul banco); posta
libera, raddoppi, piatto (lontani dalla linea del progetto); aiuti o vite per chi sballa (regola inventata).

## 6. La sola cosa da fare

**P1, la carta che si sfila.** È il gesto che fa tacere la tavola, si ripete a ogni carta e non tocca le regole. P3 però
costa poco e ripara un'ingiustizia misurata: se si può fare una cosa e mezza, è quella la mezza.

## 7. Fonti

Lette dal progetto nei giorni scorsi [R]: https://www.pagat.com/banking/sette_e_mezzo.html ·
https://it.wikipedia.org/wiki/Sette_e_mezzo

Solo estratti del motore di ricerca, oggi [E]: https://en.wikipedia.org/wiki/Sette_e_mezzo ·
https://www.agimeg.it/sette-e-mezzo-banco-piatto/ ·
https://marsicalive.it/come-si-gioca-a-sette-e-mezzo-regole-e-tradizioni-del-classico-delle-feste-in-abruzzo/ ·
https://www.balarm.it/news/ti-vitti-cucu-sette-e-mezzo-e-cavadduzzo-in-sicilia-se-non-giochi-a-carte-non-e-natale-133656 ·
https://www.ilfattoquotidiano.it/2013/12/28/giochi-sette-e-mezzo-il-banco-e-mio-no-tuo-no/826488/ ·
https://theop.games/pages/flip-7-faqs ·
https://www.jackboxgames.com/how-audience-play-along-differs-in-each-jackbox-game ·
https://igamingbusiness.com/company-news/iconic21-launches-squeeze-baccarat-bringing-the-ritual-of-the-reveal-to-the-rng-format/

## Realizzato (22/12/2026)

**Regole** (`rules.js`, `bot.js`)
- La mano nuova parte da sola circa 6 secondi dopo la resa dei conti (`automatica`), anche se chi tiene il banco è
  scollegato; se si scollegano tutti, il tavolo aspetta. «Chiudi» resta al banco e al capotavola, con la conferma.
- Opzione «Chi tiene il banco?» (`giroBanco`): «Passa con il reale» (predefinita, come prima) o «Passa a ogni mano». Con
  la seconda il reale vale doppio ma non sposta il banco, chi è senza gettoni si salta e le mani scelte sono un minimo:
  si finisce il giro (in 4, 10 mani diventano 12). Misura su 1500 partite fra computer in 4: 24,2 · 26,7 · 23,8 · 25,2%
  (con il reale: 48,2 · 16,5 · 17,3 · 18,0%).
- `pausa`: i computer aspettano che carta, sballo, reale e resa dei conti si siano visti.
- La matta: `mattaVale` solo a chi vede tutta la mano; nei punti scoperti non si conta più (D3); il computer di banco sa
  che chi ha la matta scoperta ha almeno 7 (D2). `confronto` c'è solo nella vista del proprio posto.
- Le partite salvate prima continuano: i campi nuovi mancano e valgono come prima.

**TV**: la carta chiesta si sfila da sotto il dorso (900 ms, 1500 quando si rischia; da 8 giocatori 600 e 1000): intanto
nella pagina c'è una carta bianca, non quella vera. Il gettone in gioco sta accanto alle carte e vola via appena si sballa. La
resa dei conti: il banco con il numero enorme, poi un posto alla volta con punti e «+1», «−1» o «+2»; al massimo 3,31
secondi, anche in 12. Il reale ha la scena grande con le due carte; chi sballa non ha una scena, solo le carte che
tremano, il numero rosso e un guizzo della luce. La luce piena arriva subito (D9). Le quattro pillole per posto non ci
sono più (D4). La nota sui gettoni c'è solo alla prima mano. Fra una mano e l'altra le carte tornano al banco (700 ms, D10).

**Telefono**: chi chiede carta vede la sua mentre il dorso scivola via, e può spostarlo prima con il dito. Mentre gioca il
banco si leggono «Per ora vinci» e i due punteggi; alla fine i punteggi e i gettoni. Le carte stanno sempre in una riga,
anche sette (D12); «Coperta» sparisce quando la carta è scoperta e le carte di chi sballa si spengono (D14); la barra ci sta
a 360 px (D13).

**Non fatto, e perché**
- (Fatto dopo dal responsabile di prodotto: il coro «Carta!» e «Stai!» di chi aspetta, due reazioni pronte che si spengono
  con le altre; il pulsante «Carta» accanto a «Sto», perché il solo gesto sul mazzo non si capiva.)
- `guide.js`, `catalog.js`, `prove.js`, `carte-date.js` e le arene non sono cambiati: i testi restano veri con le scelte
  predefinite. Il cartellino «vale 7» e il guizzo della luce sono nel CSS del gioco.

**Non verificato**
- Nessuna prova nel browser con server, gesti e scene vere (`hub-giochi`, `hub-partita`): solo prove automatiche e foto
  delle viste a tempi fermi in Chromium, con 2, 3, 4, 6, 7, 8 e 12 giocatori.
- Chromium 94, WebKit, telefoni e TV veri: mai. Lo spostamento del dorso con il dito non è stato provato su un telefono.
- Se 6 secondi bastano per leggere, e se la sfilata lunga stanca dopo dieci mani, si capisce solo giocando.
