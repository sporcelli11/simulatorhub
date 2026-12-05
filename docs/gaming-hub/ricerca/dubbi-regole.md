# Dubbi sulle regole riletti sulle fonti (05/12/2026)

Due dubbi emersi allineando le regole scritte ai motori (`docs/gaming-hub/redesign/12-testi.md` §7). Per ognuno:
una ricerca sulle fonti e una contro-verifica indipendente che ha riaperto i link e cercato smentite. Qui sotto la
conclusione della contro-verifica. Citazioni brevi nella lingua originale; i libri citati da Wikipedia non sono stati
letti direttamente. Le scelte che restano all'utente sono marcate **Scelta dell'utente**.

## Briscola in 3 · chi vince (più punti o soglia 61)? · pari in testa? · quale carta si toglie? · quante carte si danno?

Confidenza: **media** · il motore segue la tradizione: **si**.

### Regola tradizionale

VITTORIA in 3: vince chi fa più punti, ognuno per sé. Non c'è soglia di 61.
· pagat: dice l'obiettivo («try to gain the highest number of points»), ma non scrive chi vince.
· denexa e catsatcards: lo scrivono in modo esplicito («most points», «highest score»).
· it.wiki: ambigua. Dice «punteggio più alto», ma anche «Scopo del gioco è totalizzare almeno 61 punti», senza distinguere il gioco in 3.
· In 3 una soglia di 61 può lasciare la partita senza vincitore (55/37/28): «più punti» è l'unica lettura che regge.
SOGLIA 61: vale per 2 parti (in 2, e in 4 a coppie). Lì «più punti» = «almeno 61». Sky TG24 scrive «più di 60», che è lo stesso.
PARI IN TESTA in 3 (CORRETTO: le fonti ci sono):
· catsatcards e denexa: si gioca un'altra smazzata di spareggio tra tutti e tre.
· Nessuna fonte italiana trovata. Nessuna fonte dice «patta».
PARI 60-60 in 2 parti: pagat e it.wiki dicono patta. en.wiki dice anche «another game is played».
MAZZO in 3: si toglie un 2, restano 39 carte.
· it.wiki: il 2 di coppe (semi italiani) o di fiori (francesi).
· pagat, en.wiki, catsatcards: «un 2».
· denexa: «quale non conta», basta dirlo a tutti.
DISTRIBUZIONE: 3 carte a testa. La carta dopo va scoperta sotto il tallone: è la briscola e l'ultima che si pesca. Tallone di 30 carte (briscola compresa), poi 13 prese.
CONFIDENZA per parte:
· vittoria: media-alta
· mazzo e distribuzione: alta
· pari in testa: bassa-media (2 fonti secondarie in inglese, concordi)

### Che cosa fa il motore

FILE: /home/user/wt-scene/games/briscola/rules.js (verificato, sola lettura)
SETUP n=3 (righe 61-71):
· toglie `${options.dueTolto}2`; default 'C' = 2 di coppe (opzione D/C/S/B, righe 46-50)
· prova con node e createRng: mani [3,3,3] · tallone 30, ultima carta = briscola · 39 carte tutte diverse · C2 assente
· partita intera: 13 prese, punti 47/59/14, vince il posto 1
STATUS (righe 108-114): vince chi ha più punti, senza soglia.
· un solo primo: winners [i]
· più primi pari: winners [], draw true
PROVE:
· 2 giocatori 60/60: patta
· 3 giocatori 41/41/38: winners [] e draw true. Chi ha 38 non risulta perdente.
· ui.js riga 96: titolo «Patta: N pari» per tutti
PARI IN TESTA: il motore dà patta. Le 2 fonti trovate dicono spareggio, nessuna fonte dice patta.
INCOERENZA (confermata):
· burraco (rules.js 665-670), mercante-in-rete (290-295) e cucu (220-226) mettono i primi pari in winners con draw true
· briscola lascia winners vuoto

### Raccomandazione

MOTORE · vittoria, mazzo, distribuzione: lasciare come sono. In 3 vince chi ha più punti, senza il 61. Base: pagat (obiettivo), denexa e catsatcards (regola esplicita).
PARI IN TESTA in 3 (decisione dell'utente, da mostrare con le immagini come chiede CLAUDE.md):
· A, ha fonti: spareggio con un'altra smazzata in 3 (catsatcards, denexa). Fonti secondarie in inglese.
· B, scelta di prodotto: patta tra i primi. I primi vanno in winners con draw true, come burraco, mercante e cucu.
· Passo minimo subito: mettere i primi pari in winners. Va bene con A e con B, e chi ha meno punti vede «Hai perso» e non «Patta».
· Da dire all'utente: nessuna fonte italiana copre questo caso.
DOCUMENTI (fuori dal motore):
· scheda 1 di /home/user/wt-scene/docs/gaming-hub/ricerca/carte-italiane.md (righe 92 e 101): aggiungere la regola del gioco in 3
· §3.1 di /home/user/wt-scene/docs/gaming-hub/redesign/02-benchmark-regole.md (righe 146 e 167): stessa aggiunta
· oggi i due file dicono «vince chi supera 60» per tutti
· dubbio in §7 di /home/user/wt-scene/docs/gaming-hub/redesign/12-testi.md (riga 192): chiuderlo con queste fonti
· annotare che it.wiki scrive «almeno 61» senza distinguere il gioco in 3
OPZIONE FUTURA (P2): partita su più smazzate in 3 (denexa: 3 smazzate; Pennycook: punti-gioco fino a 12), solo insieme a P1-2 (al meglio di).
FONTI NON RAGGIUNTE:
· sisal.it: 503
· tattoomuse.it: 403; parla di 41 in 3, non verificato
· officialgamerules.org: 403
· Parlett
· Pennycook 1982, Bono 2010, Angiolino e Sidoti 2010: letti solo tramite Wikipedia
· foglietti Dal Negro e Modiano: nessuno pubblico

### Varianti

- Quale 2 si toglie in 3: coppe (italiane) o fiori (francesi), oppure un 2 qualunque, detto prima a tutti. Il motore lo copre con l'opzione dueTolto (default coppe). (https://it.wikipedia.org/wiki/Briscola, https://www.pagat.com/aceten/briscola.html, https://en.wikipedia.org/wiki/Briscola, https://www.denexa.com/blog/briscola/, https://catsatcards.com/Games/Briscola.htm)
- Pari in testa in 3: si gioca un'altra smazzata di spareggio tra tutti e tre. Fonti secondarie in inglese, nessuna italiana. (https://catsatcards.com/Games/Briscola.htm, https://www.denexa.com/blog/briscola/)
- Pari 60-60 in 2 parti: patta (pagat, it.wiki), oppure si gioca un'altra partita (en.wiki). (https://www.pagat.com/aceten/briscola.html, https://it.wikipedia.org/wiki/Briscola, https://en.wikipedia.org/wiki/Briscola)
- Partita in 3 su più smazzate: 3 smazzate, una per mazziere, vince chi ha più punti in totale (denexa). In alternativa i punti-gioco di Pennycook: più di 40 punti = 1 punto-gioco se ci riescono in due, 2 se ci riesce uno solo, 3 con 120; si gioca fino a 12. (https://www.denexa.com/blog/briscola/, https://en.wikipedia.org/wiki/Briscola)
- Briscola Venceslao: variante del Triveneto solo in 3 (131 punti con la primiera, briscola che cambia). È un altro gioco, non vale per la briscola classica in 3. (https://it.wikipedia.org/wiki/Varianti_della_briscola, https://www.briscolavenceslao.it/)

### Fonti

- <https://www.pagat.com/aceten/briscola.html> · «It's played the same as the two player version, and the deck is reduced to 39 cards by taking away a 2.» · In 3: 39 carte, si toglie un 2 (seme non indicato).
- <https://www.pagat.com/aceten/briscola.html> · «All three players try to gain the highest number of points.» · In 3 l'obiettivo è fare più punti. Non scrive chi vince e non parla di pareggi in 3. Non cita il 61. È una frase separata dalla precedente: prima erano unite in una sola citazione.
- <https://www.pagat.com/aceten/briscola.html> · «Games can end in a draw when both reach the same point total (60)» · Sezione generale. Il pareggio è pensato per 2 parti («both»). La stessa sezione dice «The player (or team) which scores at least 61 points in a game wins».
- <https://www.pagat.com/it/aceten/briscola.html> · «Tutti e tre i giocatori cercano di guadagnare il maggior numero di punti.» · Versione italiana di pagat: stesso contenuto. Dice l'obiettivo, non la regola di vittoria.
- <https://it.wikipedia.org/wiki/Briscola> · «in tre eliminando il 2 di coppe o fiori, secondo il mazzo usato» · Carta tolta in 3. Note: Bono 2010 p. 48 e Angiolino e Sidoti 2010 p. 161 (libri non letti).
- <https://it.wikipedia.org/wiki/Briscola> · «La vittoria nella partita è determinata dal giocatore o dalla coppia che ha accumulato il punteggio più alto» · Principio: vince il punteggio più alto. Poi la stessa pagina: «almeno 61 punti per garantirsi la vittoria», «60 per entrambe le parti… pareggio».
- <https://it.wikipedia.org/wiki/Briscola> · «Scopo del gioco è totalizzare almeno 61 punti, dei 120 disponibili.» · CONTRO: frase generale sul 61, non separa il gioco in 3. Anche la sezione varianti dice «vince chi ne realizza almeno 61». Wikipedia quindi non sostiene da sola «più punti» in 3.
- <https://it.wikipedia.org/wiki/Briscola> · «Il mazziere distribuisce 3 carte ciascuno» · 3 carte a testa. La carta scoperta indica la briscola e «sarà l'ultima carta ad essere pescata».
- <https://en.wikipedia.org/wiki/Briscola> · «a single two for three players and all four twos for six players» · In 3 si toglie un solo 2, seme non indicato.
- <https://en.wikipedia.org/wiki/Briscola> · «In a three-hand game, if two players score over 40, they each score 1 game point.» · Variante Pennycook 1982 (pp. 231-233, letta solo tramite en.wiki). Se ci riesce uno solo: 2 punti-gioco. 120 punti: 3. Si gioca fino a 12. Pari a tre: si continua. Pari a due: il terzo esce.
- <https://en.wikipedia.org/wiki/Briscola> · «If two players (teams) have the same number of points (60) another game is played to determine the winner.» · Per 2 parti, a 60-60 c'è anche lo spareggio. Quindi «60-60 = patta» non è l'unica regola.
- <https://catsatcards.com/Games/Briscola.htm> · «a replacement hand should be played out amongst all three players to determine the winner» · NUOVA. In 3, con più giocatori pari al punteggio più alto, si gioca un'altra smazzata. Altrove: «any one card of rank two is removed». Sito amatoriale inglese (© 2015), autore non indicato.
- <https://www.denexa.com/blog/briscola/> · «in the event of a tie, the winner of a tie-breaker hand wins the game» · NUOVA. Spareggio con un'altra smazzata. Struttura: in 3 ognuno fa il mazziere una volta (3 smazzate) e vince chi ha più punti in totale («Whichever player or partnership scored the most points across all of the hands is the winner»). Sul 2: «which one doesn't matter». Blog di un produttore di carte americano.
- <https://www.briscolapiu.it/regole-del-gioco-della-briscola> · «Vince la smazzata il giocatore o la coppia di giocatori che totalizzano il punteggio maggiore» · Criterio: punteggio maggiore. Dice anche «almeno 61» e «60… pari». Il gioco in 3 non è descritto.
- <https://en.doc.boardgamearena.com/Gamehelpbriscola> · «Winning 61 or more points wins the round» · Si può scegliere 2, 3 o 4 giocatori, ma la pagina non dice come si gioca e come si vince in 3.
- <https://tg24.sky.it/spettacolo/approfondimenti/briscola-come-si-gioca-regole> · «Ogni round viene vinto dalla squadra o dal giocatore che colleziona più di 60 punti.» · Scrive «più di 60», non «almeno 61» (stesso significato). Cita le varianti in 3, 5 e 6 ma non le descrive.

## Rubamazzo: chi ha una carta che prende dalla tavola deve prendere? Un furto (con la stessa carta o con un'altra) vale come presa? Il furto è mai obbligatorio? Nel gioco base si prende per somma?

Confidenza: **bassa** · il motore segue la tradizione: **variante riconosciuta**.

### Regola tradizionale

Non esiste una regola codificata: nessuna federazione e nessun foglietto Modiano o Dal Negro trovato. Le due fonti italiane su cui poggiava la «base» sono più deboli di quanto sembrava.

▌PERCHÉ LE FONTI DI RIFERIMENTO VALGONO MENO
• WIKIPEDIA · testo instabile, scritto da modifiche anonime senza fonti.
  2016-2019 · c'era la somma: furto per somma nella base, presa per somma come variante «nord Italia».
  2019 · «bisogna prendere quella sul tavolo», poi a dic. 2019 «si prende quella che si preferisce».
  6/9/2020 · un IP anonimo aggiunge «obbligatoriamente» e la frase del «doppione».
• TICINO · non è indipendente. Riprende quasi alla lettera regoledelgioco.com (2011), che però mette quel testo nella versione del sud, con il furto per somma. Il Ticino toglie le somme.

▌IL QUADRO CORRETTO
• OBBLIGO DI PRENDERE · le fonti si dividono.
  (G) obbligo del giocatore: regoledelgioco e Ticino (un solo filone), Wikipedia (dal 2020). Implicito in comesigioca, betflag e assopoker: «se non puoi prendere, lasci una carta».
  (C) obbligo della carta giocata: pagat; agimeg e assopoker sono deboli.
  Presa facoltativa detta in chiaro: solo gamerules.com (inglese, fonte minore). Il «lo può fare» di Rubamazzo Più non basta.
• FURTO AL POSTO DELLA PRESA
  Con la stessa carta · si sceglie (Wikipedia dal 2019, cavallore, agimeg, assopoker).
  Prima la tavola · Wikipedia nel 2019; variante di casa per agimeg e assopoker.
  Con un'altra carta · nessuna fonte lo dice. Lo schema «tre azioni, se non ne puoi fare nessuna lasci una carta» (betflag, assopoker) lo permetterebbe.
• FURTO OBBLIGATORIO · di solito no: le fonti italiane dicono «può rubare». Una sola voce contraria, debole: per betflag lasci una carta solo se non puoi né prendere né rubare.
• SOMMA NEL GIOCO BASE · le fonti si dividono (non è un «no»).
  Con la somma: regoledelgioco (tutte e due le versioni), comesigioca (tutte e due), Wikipedia 2016-2019, cavallore, Rubamazzo Più, Sky TG24, betflag.
  Senza la somma: Wikipedia di oggi, pagat, Ticino, digitalmoka (base), agimeg, assopoker.
  Punto comune: tutte prendono per pari valore. La somma è la variante più diffusa.

### Che cosa fa il motore

RICONTROLLATO, ESITO CONFERMATO. Codice: /home/user/wt-scene/games/rubamazzo/rules.js, movesFor (righe 51-65), usata da legal e da apply. Prove con node: /tmp/claude-0/s/579637445835/scratchpad/rm_probe.mjs e /tmp/claude-0/s/579637445835/scratchpad/rm_probe2.mjs.
• OBBLIGO · mustTake è vero se una carta della mano è uguale a una della tavola (lettura G). Conta solo la tavola, non le cime dei mazzetti.
• FURTO COME PRESA · se l'obbligo è attivo valgono tutte le prese dalla tavola e tutti i furti, con qualunque carta.
  Prova A: mano 5, cavallo, re; tavola 5, 2, 3, 7; cima re → «5 prende 5 · re RUBA». Il cavallo in tavola viene rifiutato («Con questa carta non puoi prendere così.»).
• FURTO OBBLIGATORIO · mai.
  Prova B: nessuna presa dalla tavola → «4 in tavola · 6 in tavola · re RUBA · re in tavola».
• STESSA CARTA PER TAVOLA E MAZZETTO · si sceglie (prova D).
• PIÙ MAZZETTI RUBABILI · se ne sceglie uno (prova H, in 3: «re RUBA 1 · re RUBA 2»).
• SOMMA · mai (prova C: 5 in mano, 2 e 3 in tavola → solo carte lasciate in tavola).
• PIÙ CARTE UGUALI · se ne prende una; con prendeTutte (spenta di base) tutte (prova E).
• TESTO VISIBILE · /home/user/wt-scene/games/guide.js dice la stessa cosa del motore. Due punti però stonano:
  chiave · «Si prende solo la carta di pari valore, mai per somma.»
  fonti · cita Rubamazzo Più, che nella «versione classica» prende per somma.

### Raccomandazione

ESITO · tenere il motore, ma come una delle letture riconosciute, non come «la» tradizione. Segue l'obbligo (G), il furto facoltativo e la presa senza somma. Le fonti che lo sostengono sono più deboli di quanto diceva la conclusione precedente.

1. COMMENTO DI rules.js (righe 2-9 e 32-35)
   • Wikipedia · l'obbligo viene da una sola modifica anonima del 6/9/2020. La «scelta» fra tavola e mazzetto ha preso il posto, nel 2019, di «bisogna prendere quella sul tavolo». Va scritto così, non come regola solida.
   • Ticino · citare come origine regoledelgioco.com (2011). Quel testo è della versione del sud, con il furto per somma: il Ticino toglie le somme.
   • pagat · togliere dalle fonti dell'obbligo (G): il suo «must» riguarda la carta giocata (C).
   • «Anche il furto è una presa» · nessuna fonte lo dice: è una scelta del motore. Lo schema di betflag e assopoker («se non puoi fare niente, lasci una carta») la sostiene solo in modo implicito.
2. TESTO VISIBILE (games/guide.js)
   • chiave · «mai per somma» → «Qui non si prende per somma». La somma ha molte fonti.
   • fonti · Rubamazzo Più contraddice la chiave. Toglierla, oppure citarla quando arriva la variante somma.
3. OPZIONI CON FONTE · priorità aggiornata
   • ALTA · somma (P1-3). Ha più fonti di quante ne avesse il «no»: regoledelgioco, comesigioca, Wikipedia 2016-2019, cavallore, Rubamazzo Più, Sky TG24.
   • MEDIA · obbligo «giocatore» (base) o «carta giocata» (pagat, agimeg, assopoker).
   • MEDIA · furto per somma, solo al sud (regoledelgioco, comesigioca, digitalmoka, Wikipedia 2016-2018).
   • BASSA · «prima la tavola» (Wikipedia 2019, agimeg, assopoker).
4. NON FARE · il furto obbligatorio. Lo sostiene solo betflag, in modo implicito e con una fonte molto debole.
5. LIMITI DELLA RICERCA
   • Libri (Dossena, Parlett) non consultati. Nessun foglietto Modiano o Dal Negro trovato.
   • agimeg (ottobre 2026) e assopoker (rivisto a giugno 2026) sono recenti, forse generati, su siti legati al gioco d'azzardo. Sono il sostegno principale della lettura (C) dopo pagat.
   • Storia di Wikipedia ricostruita con 15 revisioni (2014-2025). L'API era limitata: usate le pagine HTML e action=raw.
6. FIDUCIA · bassa per le regole della «base» (obbligo e somma), perché le fonti si dividono. Alta per il comportamento del motore, verificato con le prove.

### Varianti

- OBBLIGO SULLA CARTA GIOCATA · scegli liberamente la carta; se trova la sua uguale in tavola deve prendere (o rubare con quella stessa carta). Puoi giocare una carta che non prende anche se un'altra prenderebbe. (https://www.pagat.com/fishing/bundle.html, https://www.agimeg.it/giochi-di-carte-italiani/rubamazzo/, https://www.assopoker.com/giochi-di-carte/rubamazzo-regole-come-giocare/)
- PRESA FACOLTATIVA · prendi dalla tavola solo se vuoi. Detto in chiaro solo da una fonte inglese minore. (https://gamerules.com/rules/stealing-bundles/)
- PRESA PER SOMMA (centro-nord) · si prende dalla tavola anche per somma, come a scopa. La carta uguale ha la precedenza; si ruba solo con la carta uguale. (https://regoledelgioco.com/giochi-di-carte/rubamazzo/, https://comesigioca.net/rubamazzo-come-si-gioca-regole-e-consigli, https://it.wikipedia.org/w/index.php?oldid=93476105, https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto, https://www.cavallore.it/index.php/giochi/giochi-di-prese/122-rubamazzo, https://www.digitalmoka.com/rubamazzetto-regole-come-giocare, https://tg24.sky.it/spettacolo/approfondimenti/giochi-carte-napoletane)
- FURTO PER SOMMA (sud) · la carta della tavola più la cima del mazzetto fanno il valore della carta giocata: si prendono tutte e due. (https://regoledelgioco.com/giochi-di-carte/rubamazzo/, https://comesigioca.net/rubamazzo-come-si-gioca-regole-e-consigli, https://www.digitalmoka.com/rubamazzetto-regole-come-giocare, https://it.wikipedia.org/w/index.php?oldid=93476105)
- PRIMA LA TAVOLA · se la stessa carta può prendere in tavola e rubare, deve prendere in tavola. (https://it.wikipedia.org/w/index.php?oldid=109020902, https://www.assopoker.com/giochi-di-carte/rubamazzo-regole-come-giocare/, https://www.agimeg.it/giochi-di-carte-italiani/rubamazzo/)
- FURTO OBBLIGATORIO QUANDO È L'UNICA PRESA · lasci una carta in tavola solo se non puoi né prendere né rubare. Una fonte sola, molto debole: da non realizzare. (https://sportnews.betflag.it/rubamazzo-come-giocare/)
- PIÙ CARTE UGUALI IN TAVOLA · si prendono tutte (opzione prendeTutte già presente). agimeg invece ne fa prendere una. (https://www.pagat.com/fishing/bundle.html, https://www.assopoker.com/giochi-di-carte/rubamazzo-regole-come-giocare/)

### Fonti

- <https://it.wikipedia.org/wiki/Rubamazzetto> · «Ogni giocatore nel rispettivo turno può prendere esclusivamente una carta dello stesso valore dal tavolo obbligatoriamente» · VERIFICATA. Obbligo del giocatore (G), solo pari valore. Voce «senza fonti» da dic. 2022.
- <https://it.wikipedia.org/wiki/Rubamazzetto> · «(È obbligatorio prendere se una carta è la "doppione" sia del mazzo sia del tavolo)» · VERIFICATA. Ambigua. Aggiunta insieme a «obbligatoriamente», subito prima della frase sulla scelta: probabilmente vuol dire «anche se la carta va bene per tavola e mazzetto, devi prendere».
- <https://it.wikipedia.org/wiki/Rubamazzetto> · «Se la carta in tavola è la stessa del mazzo dell'avversario si prende quella che si preferisce.» · VERIFICATA. Con la stessa carta si sceglie. Testo dal 21/12/2019 (IP anonimo).
- <https://it.wikipedia.org/wiki/Rubamazzetto> · «se l'avversario ne ha una dello stesso valore in mano può "rubare" il suo mazzo» · VERIFICATA. Furto facoltativo. Frase presente fin dal 2016.
- <https://it.wikipedia.org/w/index.php?oldid=115371459> · «dal tavolo obbligatoriamente» · NUOVA. L'obbligo e la frase del «doppione» arrivano il 6/9/2020 con due modifiche dell'IP 62.94.198.128, senza fonti. La revisione prima (oldid 114656267) non le ha.
- <https://it.wikipedia.org/w/index.php?oldid=109020902> · «Se la carta in tavola è la stessa del mazzo dell avversario bisogna prendere quella sul tavolo.» · NUOVA. Nel 2019 Wikipedia diceva «prima la tavola». A dicembre 2019 un'altra modifica anonima la cambia in «si sceglie».
- <https://it.wikipedia.org/w/index.php?oldid=93476105> · «Si può anche sommare una carta del tavolo con la prima carta del mazzo.» · NUOVA. Nel 2016-2018 il furto per somma faceva parte della base. Tolto nel 2019 senza spiegazioni.
- <https://it.wikipedia.org/w/index.php?oldid=93476105> · «la carta giocata può essere la somma di 2 o più carte sul tavolo» · NUOVA. Variante «conosciuta soprattutto nelle regioni del nord Italia»: presa per somma, furto solo con il valore esatto. Rimossa fra luglio e ottobre 2019.
- <https://www.pagat.com/fishing/bundle.html> · «If the card you play matches the rank of any of the face up centre cards, you must take the card you played and any matched cards» · VERIFICATA. Obbligo sulla carta giocata (C); prima «you must play one card», scelta libera. Si prendono tutte le carte uguali.
- <https://www.pagat.com/fishing/bundle.html> · «If you play a card that matches the top card of an opponent's bundle, you steal their whole of their bundle» · VERIFICATA. La carta uguale alla cima ruba da sola. Non dice che cosa succede se la carta va bene sia per la tavola sia per un mazzetto.
- <https://www.pagat.com/fishing/bundle.html> · «The Italian game Rubamazzo is the same game played counter-clockwise with an Italian 40-card pack.» · VERIFICATA. Pagina aggiornata nel 2011: non parla di somma.
- <https://mama.edu.ti.ch/wp-content/uploads/2021/11/MD_Pratiche-didattiche_I-V_Giochiamo-con-le-carte.pdf> · «Il primo giocatore osserva se tra le sue carte ce n’è almeno una dello stesso valore di una di quelle presenti sul tavolo. In questo caso la prende» · VERIFICATA. Obbligo (G), niente somma. Il testo però parafrasa regoledelgioco.com (2011): non è una fonte indipendente.
- <https://mama.edu.ti.ch/wp-content/uploads/2021/11/MD_Pratiche-didattiche_I-V_Giochiamo-con-le-carte.pdf> · «può rubare il mazzo e metterlo davanti a sé» · VERIFICATA. Furto facoltativo.
- <https://regoledelgioco.com/giochi-di-carte/rubamazzo/> · «il giocatore deve vedere se tra le proprie carte ce n'è almeno una dello stesso valore» · VERIFICATA, CONTESTO CORRETTO. Pubblicata il 25/3/2011: è l'origine del testo del Ticino. Questa frase descrive la versione del sud («principalmente giocata nel meridione»).
- <https://regoledelgioco.com/giochi-di-carte/rubamazzo/> · «In questa versione è possibile rubare il mazzo anche attraverso una addizione» · NUOVA. La stessa versione con l'obbligo (G) ammette il furto per somma: la somma c'è in tutte e due le versioni.
- <https://regoledelgioco.com/giochi-di-carte/rubamazzo/> · «si possono svolgere delle addizioni solo per prendere le carte in tavola, mentre per rubare il mazzo è necessario avere lo stesso valore» · VERIFICATA. Centro-nord: «le regole sono le stesse», con la presa per somma dalla tavola.
- <https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto> · «Questo lo può fare se una delle carte che ha in mano è dello stesso valore di una carta sul tavolo oppure se può fare la combinazione per arrivare a quel valore con la somma di diverse carte sul tavolo.» · VERIFICATA. «Versione classica» con la somma. «Lo può fare» indica quando si prende, non che prendere sia facoltativo.
- <https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto> · «sarai obbligato a prendere la carta dello stesso valore della tua in mano.» · VERIFICATA. Precedenza della carta uguale sulla somma.
- <https://comesigioca.net/rubamazzo-come-si-gioca-regole-e-consigli> · «Se non ha una carta in grado di rubare, allora ne appoggia una sul tavolo tra quelle che ha in mano.» · NUOVA, CLASSIFICAZIONE CORRETTA. Qui «rubare» vuol dire prendere. Lasci una carta solo se non puoi prendere: obbligo implicito (G), malgrado il «la può prendere» detto prima. Somma in tutte e due le versioni (2020).
- <https://www.agimeg.it/giochi-di-carte-italiani/rubamazzo/> · «Una carta che trova la sua uguale in tavola non si può lasciare lì: la prende, a meno che non la usi per rubare un mazzetto. Si sceglie però quale carta calare, e chi ha un 5 in mano può tenerlo per dopo e giocare un’altra carta.» · VERIFICATA. Lettura (C). Pubblicata il 29/10/2026 e modificata il 20/11/2026 su un sito legato al gioco d'azzardo: recente, forse generata, peso basso.
- <https://www.agimeg.it/giochi-di-carte-italiani/rubamazzo/> · «Tavola o mazzetto: quando la stessa carta può prendere in tavola e rubare, si sceglie, oppure si deve prendere in tavola.» · VERIFICATA. Nella base si sceglie; «prima la tavola» è una variante. «Niente somme nel rubamazzo classico». Prende una carta sola.
- <https://www.assopoker.com/giochi-di-carte/rubamazzo-regole-come-giocare/> · «Alcune compagnie obbligano prima la presa dal tavolo, ma è una variante.» · VERIFICATA (WebFetch ha dato 503, letta con curl). Con la stessa carta si sceglie. Testo rivisto il 22/6/2026, scrive «nella baseline»: peso basso.
- <https://www.assopoker.com/giochi-di-carte/rubamazzo-regole-come-giocare/> · «se le carte uguali sono più di una, le prendi tutte» · VERIFICATA. Si prendono tutte. Anche: «Se non puoi prendere nulla, lasci la carta scoperta al centro.»
- <https://sportnews.betflag.it/rubamazzo-come-giocare/> · «Qualora non sia possibile compiere nessuna delle azioni precedenti, il giocatore deve calare una carta dalla propria mano sul tavolo» · NUOVA, CONTRARIA. Le «azioni precedenti» comprendono il furto: lasci una carta solo se non puoi né prendere né rubare, quindi il furto diventa obbligatorio quando è l'unica presa. Allo stesso modo un furto con un'altra carta varrebbe come presa. Sito di un operatore di giochi (2025), descrizione confusa: peso molto basso.
- <https://www.cavallore.it/index.php/giochi/giochi-di-prese/122-rubamazzo> · «il giocatore di turno può scegliere se rubare il mazzo o prendere la carta dal tavolo, a suo piacere.» · VERIFICATA. Risposta dell'autore del 5/7/2017, «per come gioco io». Il sito dà la somma nella base.
- <https://www.digitalmoka.com/rubamazzetto-regole-come-giocare> · «A Rubamazzo, a dispetto di quanto accade nella Scopa, è possibile prendere solo le carte dello stesso valore» · VERIFICATA. Base senza somma; somma nella variante del centro-nord; furto per somma al sud. Non parla di obbligo.
- <https://tg24.sky.it/spettacolo/approfondimenti/giochi-carte-napoletane> · «Si prende con carte dello stesso valore o la somma delle carte, come a scopa» · VERIFICATA. Fonte giornalistica: somma ammessa.
- <https://gamerules.com/rules/stealing-bundles/> · «they may either capture a card from the center layout by matching the card’s rank or they can place one of their cards from hand to the center.» · VERIFICATA. L'unica fonte che dice in chiaro che la presa è facoltativa (Stealing Bundles, fonte minore).
