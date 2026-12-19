# Audit dei giochi di pesca e scarto: Scala 40, Ramino, Asino, Cucù, Trentuno (e Burraco in lettura)

Data: 18/12/2026. Scrive il dipartimento Prodotto, ingegneria e IT (PRD): il responsabile delle prove e della qualità
per le partite simulate, l'architetto per le correzioni al computer. Base: commit `fa964a2`.

Perché: giocando a Burraco sulla TV, Sergio ha visto finire la mano con «Stallo: tutti hanno solo cambiato la carta
degli scarti» subito dopo che tutti e due avevano preso dagli scarti. Ha chiesto di controllare tutti i giochi con due
giocatori che giocano come esperti, per trovare comportamenti di questo tipo. Questo rapporto copre Scala 40, Ramino,
Asino, Cucù e Trentuno. Il Burraco l'ho solo letto, perché un altro agente lo sta correggendo (§3.6).

## 1. In breve

- **Nei cinque motori non ho trovato errori di regola.** In 10.900 partite intere simulate con il codice finale (più
  6.100 con il computer di prima) nessuna carta si perde o si duplica, c'è sempre una mossa valida finché la partita
  non è finita, ogni mano finisce per una causa prevista dalle fonti o da una decisione scritta di Sergio, e punti e vite
  ricalcolati a parte sono sempre uguali a quelli del motore.
- **Nessuna fine di mano come lo stallo del Burraco.** L'unica fine «senza chiusura» della Scala 40 e del Ramino è la
  «mano ferma» decisa da Sergio il 10/12/2026: fra giocatori che non giocano a caso scatta solo quando nessuno può più
  chiudere davvero (rigiocando quelle mani senza la regola, in 6.000 mosse non chiude nessuno, tranne una mano su 24;
  §3.1).
- **Il computer sbagliava in quattro modi, ora corretti** (con prove che prima fallivano e ora passano):
  1. Ramino: due computer potevano passarsi la carta degli scarti per sempre, e la mano non finiva più. Succede quando
     a tutti e due resta un tris possibile in tre carte: prendevano lo scarto per il tris, ma calarlo li avrebbe lasciati
     senza carta da scartare. In 200 partite fra due computer è successo una volta, e può succedere anche in quattro
     quando due giocatori sono già eliminati. È il caso più vicino allo stallo del Burraco.
  2. Scala 40 e Ramino: non chiudeva quando poteva, circa una volta su tre (soprattutto quando la chiusura chiedeva di
     attaccare il jolly): 1.019 volte su 2.899 nella Scala 40 e 1.829 su 4.885 nel Ramino (seme a). Ora 34 volte su
     5.768 e 31 su 9.562 (semi a e b), per lo più quando per chiudere bisogna prima sostituire un jolly in tavola.
  3. Scala 40 e Ramino: scartava la carta che un avversario con poche carte poteva attaccare per chiudere, anche quando
     aveva scarti innocui. Ora lo evita.
  4. Cucù: cambiava la carta anche quando sapeva di essere salvo (chi gli aveva appena preso la carta ne aveva una più
     bassa). Succedeva dal 4 al 12% delle scelte. Ora mai.
- **Restano scelte per Sergio** (§5): la regola dello stallo del Burraco in due giocatori; lo scambio senza fine degli
  scarti fra due persone nel Ramino e nel Trentuno (nessuna fonte lo regola, il computer ora non lo fa); la versione
  italiana del Trentuno descritta da pagat, che il motore non ha.

## 2. Come è fatto l'audit

Lo strumento è `tools/qa/audit-giochi/pesca-e-scarto.mjs`. Gioca partite intere direttamente sul motore
(`packages/engine/src/match.js`), senza browser e senza tavolo. Ogni partita ha un seme suo (per esempio `a-13`), quindi
si rifà uguale.

```sh
node tools/qa/audit-giochi/pesca-e-scarto.mjs --partite 100 --seme a              # tutti i giochi
node tools/qa/audit-giochi/pesca-e-scarto.mjs --partite 200 --seme b --giochi scala-40,ramino
node tools/qa/audit-giochi/pesca-e-scarto.mjs --rifai scala-40:computer-2:a-13     # una partita, con il registro
```

Esce con 1 se trova un'anomalia. Le cause di fine mano e gli errori del computer sono misure, non anomalie.

**I giocatori.** In ogni gioco giocano il computer del gioco (`bot.js`, livelli «normale» e «bravo») e giocatori scritti
nello strumento:

- **campione**: gioca come un esperto. Nella Scala 40 e nel Ramino cerca a ogni turno, provando le mosse sul motore, una
  fila di calate, attacchi e sostituzioni del jolly che chiude la mano; apre appena arriva alla soglia; scarta la carta
  che serve meno e non dà agli avversari la carta che attaccano. Nel Cucù tiene la carta quando sa di essere salvo e
  cambia sotto una soglia che dipende da quanti sono rimasti. Nel Trentuno prende lo scarto quando alza il punteggio e
  bussa sopra 25, 23 o 21 secondo quanti sono.
- **casi estremi**: «pozzo» (prende sempre lo scarto), «trattiene» (tiene tutto per chiudere in mano in un colpo
  solo), «caso» (mosse a caso tra quelle valide), «scambia-sempre» e «tiene-sempre» nel Cucù, «bussa-subito»,
  «mai-bussa» e «pozzo-sempre» nel Trentuno, «primo» e «ultimo» nell'Asino (pescano sempre la prima o l'ultima carta).
- Da 2 a 6 giocatori nella Scala 40 e nel Ramino, da 2 a 8 nell'Asino e nel Trentuno, da 3 a 20 nel Cucù, con le
  varianti principali di ogni gioco.

**I controlli, a ogni mossa, con conti fatti nello strumento e non con le funzioni del motore:**

- le carte sono sempre quelle del mazzo (108 o 106 nei giochi francesi, 40 nei giochi italiani, contando anche le carte
  scartate dal mazziere nel Cucù): nessuna sparisce, nessuna si duplica, le gemelle restano distinte;
- ogni gioco in tavola è valido (scala in fila dello stesso seme, tris di semi diversi, al più un jolly);
- c'è sempre una mossa valida finché la partita non è finita, e ogni mossa presa dall'elenco viene accettata;
- la partita finisce sotto un tetto alto di mosse (oltre il tetto è un errore, tranne nelle prove fatte apposta per
  vedere se uno scambio continua per sempre);
- le regole delle fonti: apertura a 40 (o alla soglia del Ramino) ricontata, il pozzo solo dopo l'apertura, la carta
  del pozzo e il jolly sostituito usati subito, lo scarto di una carta che si attacca (FISCA art. 5.4), la chiusura al
  primo giro, la carta del pozzo riscartata, la rimescolata, il 31 che chiude, la bussata;
- la mano finisce solo per una causa prevista: chiusura, tallone e pozzo finiti, mano ferma (Scala 40 e Ramino); 31,
  bussata, mazzo finito (Trentuno); ultima coppia (Asino); scoperta delle carte (Cucù);
- punti, vite, eliminati e vincitore ricalcolati a parte dalle regole delle fonti e confrontati con il motore.

**Le partite giocate con il codice finale:**

| Gioco | Partite | Mosse | Configurazioni | Anomalie |
| --- | --- | --- | --- | --- |
| Scala 40 | 3.600 | 1.162.969 | 12 (seme a 100, seme b 200 ciascuna) | 0 |
| Ramino | 3.600 | 2.147.723 | 12 (seme a 100, seme b 200 ciascuna) | 0 |
| Asino | 2.000 | 53.249 | 20 (2, 3, 4, 5, 8 giocatori per 4 varianti) | 0 |
| Cucù | 800 | 68.191 | 8 (da 3 a 20 giocatori) | 0 |
| Trentuno | 900 | 351.784 | 9 (da 2 a 8 giocatori) | 0 |

## 3. Gioco per gioco

### 3.1 Scala 40

**Regole controllate.** Fonte principale il regolamento FISCA (https://www.fisca.it/regolamento_scala.html, artt. 4-9,
riletto il 18/12/2026); poi Wikipedia, pagat e `docs/gaming-hub/ricerca/scala-40-piattaforme.md`.

- 108 carte (due mazzi e 4 jolly), 13 carte a testa, una carta scoperta apre il pozzo, il resto è il tallone.
- Al turno si pesca dal tallone. Chi ha aperto può prendere l'ultima carta del pozzo, ma la usa subito (art. 5.4).
- Si apre con almeno 40 punti di giochi propri (art. 4). Prima di aprire non si attacca e non si sostituisce il jolly.
- Il jolly sostituito con la carta vera si usa subito (art. 5.3).
- Il turno finisce con uno scarto. Non si scarta una carta che si attacca, salvo chiudere; in due, chi ha aperto può
  (art. 5.4). Se tutte le carte si attaccano, il motore lascia scartare qualunque carta (caso scritto in `rules.js`).
- Si chiude scartando l'ultima carta, non al primo giro (art. 6.5). Finito il tallone si rimescola il pozzo tranne
  l'ultima carta (art. 6.4).
- Chi non chiude paga le carte in mano: jolly 25, asso 11, figure 10 (art. 7). A 101 (o 201) si esce, vince l'ultimo
  (art. 8). Varianti dell'art. 9 come opzioni.

Il motore le rispetta tutte. Verificato nel codice e nelle partite.

**Partite.** 12 configurazioni: computer contro computer in 2 e in 4, campioni in 2, 4 e 6, campione contro computer,
pozzo con apertura con lo scarto (art. 9a), trattiene contro campione, trattiene contro trattiene, varianti dell'art. 9
in 3, apertura senza jolly a 201, giocatori a caso in 3.

**Errori del motore: nessuno.** Un solo caso particolare misurato: in una partita a caso tutte le carte che si potevano
scartare si attaccavano, e il motore ha lasciato scartare (è la scelta scritta in `rules.js`).

**Mano ferma.** È la regola decisa da Sergio il 10/12/2026: se il pozzo è stato rimescolato due volte di fila senza che
nessuno abbia calato, attaccato o sostituito un jolly, alla terza volta la mano finisce e ognuno paga le carte che ha in
mano. Le fonti lette tacciono. Lo strumento rigioca ogni mano ferma senza la regola, fino a 6.000 mosse:

| Gioco e configurazione | Mani finite «ferme» (semi) | Senza la regola qualcuno chiude? |
| --- | --- | --- |
| Scala 40, computer-2 | 2 (`a-13`, `a-48`) | no |
| Scala 40, pozzo-2 | 3 (`a-26`, `b-116`, `b-129`) | no |
| Scala 40, senza-jolly-2 | 9 (`a-72`, `b-44`, `b-74`, `b-75`, `b-78`, `b-142`, `b-147`, `b-174`, `b-194`) | solo `b-78`, dopo 1.402 mosse: nessuno aveva aperto |
| Scala 40, campioni-2 e campione-computer-2 | 2 (`b-165`, `b-108`) | no |
| Ramino, tutte le configurazioni | 8 (computer-2 `b-8`; campioni-2 `b-61`, `b-65`, `b-187`; campione-computer-2 `b-38`, `b-69`, `b-72`; campioni-4 `b-147`) | no |
| Scala 40, caso-3 (mosse a caso) | 227 su 300 mani | 215 chiudono, in media dopo 1.700-1.900 mosse; 12 mai |

In tutto, fra i giocatori che non giocano a caso: 16 mani ferme su 17.180 nella Scala 40 e 8 su 21.516 nel Ramino.
Quasi tutte sono bloccate per costruzione: ognuno ha una o due carte, in tavola non c'è un posto dove attaccarle, e per
chiudere bisogna calare tutte le carte tranne una, mentre un gioco nuovo chiede almeno tre carte. Pescando e scartando
le carte in mano restano sempre quelle, quindi nessuno chiuderà mai.

Con mosse a caso, invece, la regola scatta quasi sempre, di solito quando nessuno ha ancora aperto: senza la regola
quelle mani finirebbero dopo quasi duemila mosse. Le persone non giocano a caso, ma un principiante che non trova
l'apertura (o due giocatori con l'apertura senza jolly, come in `b-78`) può far scattare la regola prima che qualcuno
chiuda (§5, punto 2).

**Computer.** Misura: nei turni in cui una fila di mosse valide chiudeva la mano (trovata provando sul motore), il
computer ha chiuso? E quando un avversario aveva da 1 a 3 carte, ha scartato una carta che quello poteva attaccare,
avendo scarti innocui?

| Configurazione (seme a) | Prima: poteva chiudere / non ha chiuso / regali | Dopo |
| --- | --- | --- |
| computer-2 («bravo») | 880 / 293 / 7 | 607 / 2 / 0 |
| computer-normale-4 | 825 / 239 / 0 | 579 / 7 / 0 |
| campione-computer-2 | 357 / 98 / 3 | 278 / 1 / 0 |
| varianti-3 | 262 / 87 / 0 | 188 / 0 / 0 |
| senza-jolly-2 | 575 / 302 / 4 | 287 / 1 / 1 (un jolly, senza altre scelte) |

Il numero dei turni con la chiusura possibile scende perché ora il computer chiude alla prima occasione.

Che cosa sbagliava, con l'esempio che si rifà con il computer di prima (commit `fa964a2`):

- con il jolly e un'altra carta in mano teneva il jolly invece di attaccarlo e chiudere: `scala-40:computer-2`, seme
  `a-2`, mossa 92, in mano il 4 di quadri e un jolly; il jolly attaccato come 7 di quadri e lo scarto del 4 chiudevano.
  Il computer scarta il 4; quattro mosse dopo, con due jolly in mano, scarta un jolly invece di attaccarne uno e
  chiudere;
- dopo aver sostituito un jolly, lo attaccava al primo gioco dell'elenco e non dove gli faceva chiudere (con il
  computer intermedio, `scala-40:computer-normale-4` seme `a-18`, mossa 123);
- il livello «bravo» preferiva calare il gioco che vale più punti anche quando una calata più piccola chiudeva la mano
  (`scala-40:computer-2`, seme `b-0`, mossa 233).

Restano pochi casi in cui la chiusura chiede di sostituire un jolly in tavola e poi usarlo (per esempio
`scala-40:computer-normale-4`, seme `a-9`, mossa 54: sostituire il jolly del 3 di quadri, attaccarlo come 2 e attaccare
l'asso). Il computer non cerca queste file: è un limite di bravura, non un errore di regola. Non l'ho corretto.

### 3.2 Ramino

**Regole controllate.** Il Ramino non ha un regolamento ufficiale. Fonti in
`docs/gaming-hub/ricerca/regole-da-fonti-accertate.md` §1 (Brombal, Giochi Più, Agimeg, Wikipedia, Treccani, pagat,
lette il 14/12/2026). Non le ho riaperte oggi: ho controllato il motore su quel documento.

- 108 carte, 10 carte a testa (opzione 7 o 13), apertura libera (opzione 50).
- Si pesca dal tallone o dal pozzo. La carta presa dal pozzo non si riscarta nello stesso turno; con l'apertura a 50,
  prima di aprire la carta del pozzo si usa subito.
- Il jolly sostituito si usa subito. Si chiude scartando l'ultima carta (opzione: anche senza scarto). Il ramino in mano
  vale doppio (opzione). Finito il tallone si rimescola il pozzo tranne l'ultima.
- Mano ferma come nella Scala 40 (stessa decisione di Sergio).

**Partite.** 12 configurazioni: computer in 2 e in 4, campioni in 2 e 4, campione contro computer, pozzo in 2 (per
vedere se lo scambio degli scarti finisce), trattiene, apertura a 50 in 2 e in 3, 13 carte con chiusura libera, varianti
in 4 (7 carte, 106 carte, una sola carta del pozzo per tris, primo giro), mosse a caso.

**Errori del motore: nessuno.** Le 8 mani ferme sono tutte bloccate per costruzione (§3.1).

**Lo scambio senza fine.** Con due giocatori che prendono sempre lo scarto e scartano un'altra carta, la mano non
finisce mai: 100 partite su 100 oltre 3.000 mosse, il tallone resta di 87 carte. È lo stesso caso dello stallo del
Burraco, ma nel Ramino nessuna fonte letta ha una regola per questo (§5, punto 3).

**Il computer lo faceva.** Con il computer di prima (commit `fa964a2`), `ramino:computer-2` seme `b-8`: a un certo
punto un computer ha in mano un jolly e un 3, l'altro due 3. Il 3 negli scarti fa un tris con le loro carte, quindi
tutti e due lo prendono; ma il tris si cala solo con tutte e tre le carte, e senza una carta da scartare non si chiude.
Allora scartano l'altro 3, e l'avversario fa lo stesso: oltre 3.000 mosse con il tallone fermo a 44 carte. La regola
della mano ferma non scatta, perché il tallone non finisce mai. Con il computer intermedio di questo lavoro è successo
anche in `computer-2` seme `b-85` e in `computer-normale-4` seme `b-124` (due giocatori già eliminati, restano due
computer). Al tavolo vero basta che a giocare siano rimasti due computer. Ora il computer prende lo scarto per un gioco
solo se, calato il gioco, gli resta la carta da scartare (con la chiusura senza scarto, anche nessuna). Corretto, con la
prova «due computer non si passano lo scarto per sempre».

**Computer.**

| Configurazione (seme a) | Prima: poteva chiudere / non ha chiuso / regali | Dopo |
| --- | --- | --- |
| computer-2 | 1.791 / 831 / 17 | 944 / 3 / 0 |
| computer-normale-4 | 1.235 / 404 / 7 | 851 / 1 / 0 |
| campione-computer-2 | 743 / 242 / 6 | 529 / 0 / 0 |
| apertura50-2 | 432 / 212 / 25 | 268 / 0 / 1 |
| libera-13-3 | 570 / 121 / 1 | 473 / 2 / 0 |
| varianti-4 | 114 / 19 / 0 | 100 / 0 / 0 |

Esempio di regalo con il computer di prima: `ramino:apertura50-2`, seme `a-1`, mossa 500, scarta il 10 di cuori che
l'avversario con una carta attacca alla sua scala, avendo nove altre carte da scartare. Il regalo che resta
(`ramino:apertura50-2`, seme `a-40`, mossa 629) è discutibile: per non dare il fante di quadri il computer avrebbe dovuto
rompere una delle sue tre scale, e non è chiaro che un esperto lo farebbe.

### 3.3 Asino

**Regole controllate.** Wikipedia in italiano (https://it.wikipedia.org/wiki/Asino_(gioco_di_carte)), letta il
10/12/2026 da chi ha scritto il motore e citata in `games/asino/rules.js`. Non l'ho riaperta oggi.

- 40 carte meno una tolta senza guardarla; si danno tutte, una alla volta.
- Si scartano le coppie dello stesso valore, all'inizio e dopo ogni pesca.
- Comincia chi ha più carte. Si pesca a caso dal giocatore a sinistra, il turno passa a destra; chi non ha più carte è
  salvo. Chi resta con l'ultima carta spaiata è l'asino.
- Varianti: «vecia» (fante di spade), «gatto» (tre di bastoni), «ciuccio» (cavallo).

**Partite.** 2.000: 2, 3, 4, 5 e 8 giocatori per le 4 varianti, con il computer e con chi pesca sempre la prima o
l'ultima carta.

**Errori: nessuno.** In ogni partita resta una sola carta spaiata, quella giusta per la variante, e l'asino è chi la
tiene. Nell'Asino non c'è bravura: si pesca senza vedere, e il motore rimescola la mano di chi offre a ogni turno, quindi
la posizione non dice niente. Un «campione» non giocherebbe diverso dal computer.

### 3.4 Cucù

**Regole controllate.** Wikipedia in italiano (https://it.wikipedia.org/wiki/Cucù_(gioco_di_carte), riletta il
18/12/2026) e pagat (cuckoo).

- Una carta a testa. Al turno si tiene la carta o la si cambia con il giocatore dopo, che non può rifiutare, salvo che
  abbia il re: lo mostra («cucù») e lo scambio non si fa.
- Il mazziere gioca per ultimo: tiene la sua o ne prende una dal mazzo; se dal mazzo esce un re, tiene la sua.
- Si scoprono le carte: chi ha la più bassa perde una vita, a pari merito tutti. Vince l'ultimo rimasto.
- Le regole della casa di Sergio (G23): il cavallo «salta» allo scambio e re e cavallo stanno scoperti dall'inizio.
  Le varianti (mazziere con il re, asso di denari, re di denari, ultima parità, girata) sono opzioni.

**Partite.** 800 in 8 configurazioni, da 3 a 20 giocatori, con le regole di Wikipedia e con quelle della casa.

**Errori del motore: nessuno.** Vite, eliminati e vincitore ricalcolati sono sempre uguali; anche la mano chiusa subito
dal mazziere con il re e lo scambio che salta i cavalli.

**Computer.** Cambiava la carta anche quando sapeva di essere salvo. Esempio: il posto prima gli cambia la carta, gli
lascia un 4 e si prende il suo 2. Chi ha già giocato non cambia più carta, quindi il 2 resta lì fino alla fine e il 4
non può essere la carta più bassa. Un esperto tiene; il computer, che cambia dal 5 in giù, cambiava e rischiava. Con il
computer di prima (seme a): 133 scelte su 1.673 (8%) in 3 giocatori, 1.205 su 9.984 (12%) in 8, 133 su 3.525 (4%) nel
tavolo misto da 20. Esempio: `cucu:computer-3`, seme `a-1`, mossa 7, con il 4 di spade in mano dopo aver ceduto un 2.
Dopo la correzione: nessuna. Il livello «facile» resta com'era, perché deve restare battibile.

### 3.5 Trentuno

**Regole controllate.** pagat (https://www.pagat.com/draw/scat.html) e Wikipedia in italiano
(https://it.wikipedia.org/wiki/Trentuno_(gioco)), rilette il 18/12/2026.

- 40 carte, tre a testa, una scoperta sul pozzo. Asso 11, figure 10, le altre il loro numero; conta la somma più alta
  di un solo seme.
- Al turno si pesca dal mazzo o dal pozzo e si scarta; la carta presa dal pozzo non si riscarta subito (pagat).
- Chi fa 31 lo mostra e la mano finisce. Invece di pescare si può bussare: gli altri giocano ancora un turno, poi chi ha
  il punteggio più basso perde una vita (a pari, tutti). Tre vite; vince l'ultimo.
- Mazzo finito (pagat): si va avanti finché ognuno vuole lo scarto di chi lo precede; quando chi è di turno non lo
  vuole, la mano finisce e il più basso perde una vita.
- Dove le fonti differiscono, opzioni già nel motore: bussare al primo giro, durata dell'ultimo giro, pari con chi ha
  bussato, chi ha bussato più basso da solo, 31 dopo la bussata.

**Partite.** 900 in 9 configurazioni, da 2 a 8 giocatori, con le regole predefinite e con tutte le opzioni di pagat.

**Errori del motore: nessuno.** Il 31 chiude sempre la mano, chi ha bussato non gioca più, l'ultimo giro segue l'ordine
giusto, le vite ricalcolate sono uguali.

**Lo scambio senza fine.** Due giocatori che prendono sempre dal pozzo finché c'è il mazzo, e bussano solo sopra la
soglia, non finiscono la mano in 98 partite su 100. Le fonti fermano lo scambio solo a mazzo finito. Il computer non può farlo: prende dal pozzo solo quando il
punteggio sale, e il punteggio non sale per sempre. Scelta per Sergio insieme al Ramino (§5, punto 3).

**Computer.** Nessun errore chiaro trovato: prende dal pozzo il 31 quando c'è, bussa sopra la soglia, scarta la carta
che lascia il punteggio più alto.

### 3.6 Burraco (solo lettura: lo corregge un altro agente)

Verificato nel codice (`games/burraco/rules.js` al commit `fa964a2`): il tallone degli scarti comincia con una carta.
`took1` dice se chi è di turno ha preso dagli scarti una carta sola; se non cala niente, `stall` cresce di uno, e quando
arriva al numero dei giocatori la mano finisce con «stallo». In due giocatori basta quindi che tutti e due prendano la
carta singola degli scarti una volta, anche alla prima mossa della mano. È quello che ha visto Sergio.

Verificato sulla fonte (pagat, https://www.pagat.com/rummy/burraco.html, 18/12/2026):

- la regola c'è, sotto «The Play»: «Stalemate. If the discard pile contains just one card and all four players choose
  to take the discard …» e «When this happens the play ends and the hand is scored». Vale in qualunque momento, non
  solo a tallone finito;
- tra le varianti: «Some play that in case of a stalemate … the play does not end. Instead, the next player in turn must
  end the stalemate by drawing a card from the draw pile»;
- per due giocatori pagat dice solo «The play and scoring are exactly as in the four-player game». La regola è scritta
  per quattro.

Quindi il motore non inventa la regola, ma in due la applica dopo appena due turni. La variante di pagat fa quello che
si aspetta Sergio (la partita va avanti e chi tocca pesca dal tallone). Lo segnalo all'agente del Burraco (§5, punto 1).

## 4. Correzioni fatte

Tutte nel computer, nessuna nelle regole. Commit `1ac86d7`.

- `games/scala-40/bot.js`: `pianoChiusura` cerca una fila di calate e attacchi (jolly compreso) che chiude la mano;
  il computer «normale» e «bravo» la segue prima di ogni altra scelta, anche quando deve usare subito il jolly
  sostituito o la carta del pozzo. Lo scarto evita la carta che un avversario con 1-3 carte può attaccare.
- `games/ramino/bot.js`: le stesse due cose (usa `pianoChiusura` della Scala 40, con la carta del pozzo che non si
  riscarta); in più prende lo scarto per un gioco solo se, calato il gioco, gli resta la carta da scartare.
- `games/cucu/bot.js`: «normale» e «bravo» tengono la carta quando chi gliel'ha appena presa ne ha una più bassa.
- `games/trentuno/rules.js`: solo il commento in testa, che ora dichiara non realizzata la versione italiana descritta
  da pagat (§5, punto 4).
- Prove nuove, che falliscono con il computer di prima e passano ora: in `test/games/scala-40.test.mjs` e
  `test/games/ramino.test.mjs` «il computer chiude quando può», «il computer usa per chiudere il jolly appena
  sostituito», nel Ramino «il computer non scarta la carta che si attacca quando un altro ha poche carte» e «due
  computer non si passano lo scarto per sempre»; in
  `test/games/cucu.test.mjs` «il computer tiene la carta quando sa di essere salvo».
- `npm test` dopo le correzioni (19/12/2026): 1.831 prove, 1.830 passate, 0 fallite, 1 da fare. Lo strumento
  dell'audit, rilanciato con il codice finale, esce con 0 (nessuna anomalia).

## 5. Scelte per Sergio

1. **Burraco, lo stallo in due giocatori** (lo cambia l'agente del Burraco). Oggi: in due la mano finisce appena tutti e
   due prendono la carta singola degli scarti senza calare (regola di pagat, scritta per quattro). Le alternative:
   la variante di pagat (la partita continua e chi tocca deve pescare dal tallone), oppure la regola solo in quattro.
   Proposta: la variante di pagat, che è quello che Sergio si aspettava al tavolo.
2. **Mano ferma della Scala 40 e del Ramino.** Fra giocatori che non giocano a caso scatta solo nelle mani bloccate:
   24 mani ferme su 38.696, e solo una avrebbe chiuso senza la regola, dopo 1.402 mosse. Con giocatori che non riescono
   ad aprire può chiudere una mano che sarebbe andata avanti. Proposta: lasciarla com'è.
3. **Ramino e Trentuno, lo scambio senza fine degli scarti.** Due persone che prendono sempre lo scarto possono non
   finire mai la mano. Nessuna fonte letta ha una regola. Il computer ora non lo fa (nel Ramino lo faceva, §3.2; nel
   Trentuno non può, perché prende lo scarto solo quando il punteggio sale). Proposta: non aggiungere regole adesso, e
   riparlarne se una persona lo segnala. Se Sergio vuole una regola, la più vicina alle fonti è la variante di pagat
   per il Burraco (dopo un giro di soli scambi, chi tocca pesca dal mazzo).
4. **Trentuno, la versione italiana di pagat.** Una nota di pagat sulla versione italiana dice che tre carte uguali
   battono il 31 (tre assi imbattibili) e che chi ha 31 non chiude la mano ma bussa come gli altri. Wikipedia, che
   descrive il gioco italiano, non la conosce, e il motore segue Wikipedia. Proposta: lasciarla fuori; se piace, si fa
   come opzione.

## 6. Che cosa non è verificato

- Niente è provato su telefoni o TV: l'audit gioca sul motore, senza interfaccia (livello L0 di `docs/VALIDAZIONE.md`).
- Le fonti dell'Asino e del Ramino non le ho riaperte oggi: ho controllato il motore sui documenti e sui commenti che le
  citano (letti il 10/12 e il 14/12/2026).
- Il giocatore «campione» è scritto da me: gioca bene ma non è un campione vero. Le misure sul computer dicono che
  cosa sbaglia rispetto a lui, non quanto è forte rispetto a una persona.
- Il Burraco l'ho solo letto: nessuna partita simulata, nessuna modifica.
- Nei file condivisi (`packages/engine`, `games/index.js`, `apps/hub`) non ho trovato errori legati a questi giochi.
