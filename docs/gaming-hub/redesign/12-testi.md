# 12 · Testi: revisione di tutte le scritte in italiano

Richiesta dell'utente del 05/12/2026: rivedere tutti i testi dell'interfaccia perché siano naturali, chiari e
coerenti, e rendere le regole dei giochi facili da consultare. Ramo locale `redesign/testi`.

Il metodo completo sta nella skill di progetto `.claude/skills/scrittura-desco/SKILL.md`: va letta prima di
scrivere o correggere un testo visibile. Qui c'è il riassunto, le fonti e il registro delle modifiche.

## 1. Il metodo in breve

1. **Prima il senso, poi la forma.** Si legge il testo nel suo schermo (pulsante, momento, foglio, regola) e si
   controlla che cosa deve far fare. Nelle regole la sostanza non cambia: si confronta con `games/guide.js`
   precedente, con il motore del gioco (`games/<id>/rules.js`) e con le fonti citate.
2. **Si tolgono i segni della scrittura automatica**: aperture del tipo «Ecco…», «non solo… ma anche», chiuse a effetto,
   triadi messe lì per ritmo, trattino lungo, esclamativi, parole gonfie («fondamentale», «esperienza»), verbi lunghi
   al posto di «è» e «ha», nominalizzazioni, passivi, calchi dall'inglese. Esempi prima/dopo nella skill.
3. **Voce di Desco**: si dà del tu, frasi corte con soggetto e verbo, parole di casa («dai le carte», «tocca a te»),
   nessun tono da ufficio, nessuna promessa. Numeri in cifre quando contano (2 mazzi, 40 punti).
4. **Tetti di parole** (09-pelle-sul-tavolo.md §2): di norma due o tre parole nei pulsanti, cinque nella riga di stato, tre
   nei titoli; niente paragrafi sugli schermi di gioco. Dal 23/12/2026 (G36) la frase corretta viene prima del numero.
5. **Glossario**: una parola per ogni cosa (tabella nella skill e §3 qui sotto).
6. **Controllo finale**: lista di spunta nella skill, poi `npm test`, le due prove nel browser e la ricerca delle parole
   vietate.

### Come si scrivono adesso le regole

Ogni gioco ha la stessa struttura (`games/guide.js`, disegnata da `apps/hub/src/regole.js`):

- **In breve**: la frase del catalogo, il riquadro **Da ricordare** (la regola che si sbaglia più spesso, al più 22
  parole) e **3 passi** numerati.
- **Sezioni** con titoli corti e descrittivi (Preparazione, Il turno, Chi prende, Punti e fine…), punti brevi, passi
  numerati per le sequenze e, dove serve, un **esempio con le carte vere** disegnate da `cardHTML`.
- **Le carte**, **Varianti** (scelte prima del via, con «(regola più comune)» accanto a quella di base), **Parole**, **Fonti**.
- Un indice a pillole in alto (sul telefono resta fermo in cima; sulla TV e sullo schermo largo sta in una colonna a
  sinistra) porta a ogni sezione.
- `**parola**` in guide.js diventa grassetto: si usa solo per il punto che decide la regola (es. «almeno **40 punti**»).

Le prove (`test/hub/catalogo.test.mjs`) controllano la struttura: regola da ricordare ≤ 22 parole, titoli ≤ 3 parole,
punti ≤ 30 parole (tranne la tabella della primiera), una pillola dell'indice per ogni sezione.

## 2. Fonti lette (05/12/2026)

- Skill «humanizer» (v4.0.0): https://github.com/blader/humanizer (SKILL.md: i 24 segni della scrittura AI).
- Wikipedia, «Signs of AI writing»: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- Designers Italia, microtesti: https://designers.italia.it/design-system/fondamenti/microtesti/
- Designers Italia, linguaggio: https://designers.italia.it/design-system/fondamenti/linguaggio/
- Designers Italia, tono di voce: https://designers.italia.it/design-system/fondamenti/tono-di-voce/
- Microsoft, guida di stile italiana:
  https://download.microsoft.com/download/f/f/7/ff70427c-1f7e-429f-96be-724d2e49cd47/ita-ita-StyleGuide.pdf
- Fastweb Plus, come riconoscere un testo generato dall'IA:
  https://www.fastweb.it/fastweb-plus/intelligenza-artificiale/come-riconoscere-testo-generato-da-ia/

Dalle fonti inglesi sono presi i segni; gli esempi e le correzioni sono stati riscritti per l'italiano (ad esempio
«andare a + infinito», «effettuare», «risulta», le maiuscole nei titoli all'inglese, il «tu» costante).

## 3. Glossario (sintesi)

| Si dice | Non si dice |
|---|---|
| tavolo, capotavola, posto, codice | stanza, host, slot, PIN |
| partita · smazzata · mano (secondo il gioco) | match, round |
| presa, «in tavola» | trick, campo |
| mazzo (giochi italiani) · tallone e pozzo (Scala 40) · tallone e scarti (Burraco) · pozzetto | deck, monte (nei testi nuovi) |
| mazziere · banco (Sette e mezzo, Tombola) | dealer, croupier |
| gettoni, senza valore | soldi, scommessa, vincita, crediti, fiches |
| computer | bot, CPU, IA |
| Coppia gialla · Coppia azzurra | Coppia blu, squadra, team |
| regole classiche · «(di solito)» | default, standard |
| Collega la TV | Trasmetti, In onda |

Tipografia: virgolette «», apostrofo ’, puntini … in un solo carattere, niente trattino lungo, · come separatore.

## 4. Registro delle modifiche

| File | Che cosa cambia |
|---|---|
| `.claude/skills/scrittura-desco/SKILL.md` | nuova skill: metodo, segni AI in italiano con esempi, voce, glossario, tetti di parole, regole, lista finale, fonti |
| `games/guide.js` | regole degli 11 giochi riscritte con la struttura del §1; tolti `inBreve` e `punti` (doppioni dei passi), nuovi `chiave` e `sezioni` con esempi; stesse regole, stesse fonti |
| `apps/hub/src/regole.js` | disegna «Da ricordare», sezioni, elenchi, esempi con le carte; indice a pillole per ogni sezione; testi di Varianti e Fonti più corti |
| `apps/hub/src/menu.css` | stile delle regole: indice fermo in cima, riquadro «Da ricordare», esempio tratteggiato, due colonne da 900 px (CSS adatto a Chromium 94) |
| `games/catalog.js` | frasi dei giochi, delle famiglie, delle difficoltà e delle categorie |
| `apps/hub/src/menu.js` | «Il codice del tavolo», pagina del mazzo, «Come funziona», domande frequenti |
| `apps/hub/src/main.js` | conferme a domanda con pulsanti di una parola; errori più corti |
| `apps/hub/src/salotto.js` | «Ti siedi alla prossima partita» |
| `apps/hub/src/frasi.js` | «Ora non puoi giocarla» |
| `apps/hub/src/cast.js` | «Collega la TV»; tolta la riga sull'app per iPhone (G6: è solo un'idea) |
| `games/{briscola,scopa,scopone,tressette}/ui.js` | «Coppia azzurra» al posto di «Coppia blu» |
| `games/tressette/rules.js` | opzione «Le accuse»: etichetta corta, l'elenco passa nella spiegazione |
| prove | `catalogo.test.mjs` (struttura delle regole), `frasi.test.mjs`, `scopone.test.mjs`, `tools/e2e/hub-tavolo.mjs` (testi attesi) |

Rivisti e lasciati come erano, perché già corti e chiari: `menu-tavolo.js`, `partita.js`, `tv.js`, `tv-salotto.js`,
`index.html`, i messaggi di errore del tavolo (`services/table/src/table.js`), le scritte di gioco di Cucù, Scala 40,
Burraco, Rubamazzo, Tombola, Sette e mezzo e Mercante in rete.

### Esempi prima/dopo

| Prima | Dopo |
|---|---|
| Lasci la partita? … «Esci lo stesso» | Esci dalla partita? … «Esci» |
| Lasci il tavolo ABCDE? Potrai rientrare con il codice. Il ruolo di capotavola passa a Bruno. | Lasci il tavolo? Potrai rientrare con il codice ABCDE. Il capotavola diventa Bruno. |
| Aspetti di sederti: entri alla prossima partita | Ti siedi alla prossima partita |
| Ora non si può giocare | Ora non puoi giocarla |
| Si gioca a prese · Ognuno cala una carta: la più forte prende la mano. | Giochi a prese · Ognuno gioca una carta: la più forte fa la presa. |
| Prendi le carte dal tavolo: settebello, primiera, denari e scope. | Prendi le carte in tavola con la carta uguale o con la somma. Si arriva a 11. |
| Senza briscola: rispondi al seme, conta i terzi e accusa il buon gioco. | Niente briscola: si risponde al seme e i punti si contano a terzi. Si arriva a 31. |
| C’è denaro in gioco? | Si gioca con il denaro? |
| Burraco pulito (senza matte) 200; semipulito (…) 150; sporco 100. Chiusura 100. | tre punti separati in «Punti e fine», uno per tipo di burraco, poi «La chiusura vale 100.» |
| Rubamazzo: un paragrafo unico con presa, furto e obbligo | «Da ricordare: qui si prende solo la carta uguale, non la somma. Se si può prendere dalla tavola, si deve fare una presa.» (dal 06/12, con l’opzione «Si può prendere la somma?») + sezioni «Come si prende» e «Rubare» con esempio (frase corretta nel terzo giro, §7) |

## 5. Secondo giro: le scritte delle partite (05/12/2026)

Prima si è unito `unione/scala40` (Scala 40 con i gesti, `momento(testo, { turno, alto })`): nessun conflitto. Poi
stesso metodo su tutto ciò che si legge giocando: il momento sopra la mano, le righe piccole sotto «Tocca a te», i
riepiloghi, le etichette per chi legge con la voce, i messaggi dei motori e del tavolo. Criterio in più: a 360 px una
riga lunga va a capo e sposta la mano, quindi il momento resta entro cinque parole e la riga piccola entro dieci circa.

| File | Che cosa cambia |
|---|---|
| `games/scala-40/rules.js` | vincoli più corti: «Lo scarto si prende solo se lo usi subito.», «Devi usare subito la carta del pozzo: calala o attaccala.», «Non puoi scartare una carta che si attacca.» |
| `games/burraco/rules.js` | «Prima pesca una carta o prendi gli scarti.», «Non ci sono scarti da prendere.», «Un tris di questo valore c’è già: attacca lì le carte.», «Non puoi scartare la carta appena presa dagli scarti.», errori senza parentesi |
| `games/{briscola,rubamazzo,scopa,scopone,tressette}/rules.js` | «Non hai questa carta in mano.», «Con questa carta non puoi prendere così.»; Tressette: «In questa partita le accuse non si dichiarano.» |
| `games/sette-e-mezzo/rules.js` | «In questa mano non metti gettoni.», «Scegli tra i gettoni proposti.» |
| `services/table/src/table.js` | «La partita è già iniziata: ti siedi appena finisce.» |
| `games/scala-40/ui.js` | «Servono almeno 3 carte», «Né scala né tris», «Tallone finito: si rimescola il pozzo.», «fuori» al posto di «eliminato» |
| `games/burraco/ui.js` | all'unione con il Burraco a gesti (commit 4e5ef4e): «Servono almeno 3 carte», «Né scala né tris», «Stai guardando la partita» senza punto (dal 06/12/2026 è una sola per tutti i giochi, `GUARDI` in `apps/hub/src/frasi.js`, con l'occhio); la frase breve «Non scartare la carta presa» ora segue il nuovo errore del motore |
| `games/{briscola,scopa,scopone,rubamazzo,tressette}/ui.js`, `games/cucu/ui.js` | «Tocca ancora per giocarla» / «Tocca ancora per tenerla» al posto di «Tocca di nuovo» |
| `games/scopa/ui.js`, `games/scopone/ui.js`, `games/rubamazzo/ui.js` | «L’ultima carta in tavola va ad Anna, che ha preso per ultimo.»; Rubamazzo: «Scegli che cosa prendere» |
| `games/tressette/ui.js` | «Accusa prima di giocare» al posto di «Prima accusa»; nota dei terzi con il punto e virgola |
| `games/tombola/ui.js` | «ne manca 1» (prima «ne mancano 1») |
| `games/cucu/ui.js` | «Tutti all’ultima vita e pari: si rigioca la mano.», «tiene o cambia con il mazzo», «segnalini senza valore» |
| `games/mercante-in-rete/ui.js` | «gettoni divisi tra tutti» (prima «divise»), «Nessuno le vuole: restano fuori dal gioco» quando le carte sono più di una |
| `games/{scala-40,cucu,sette-e-mezzo,mercante-in-rete}/ui.js` | «Guardi la partita» senza punto, come gli altri momenti |
| `apps/hub/src/partita.js`, `salotto.js` | «Ti siedi alla prossima» a fine partita; apostrofo tipografico in «Torna all’inizio» |

Rivisti e lasciati: `frasi.js`, `gesti.js` (nessun testo visibile), `tv.js`, `tv-salotto.js`, `menu-tavolo.js`, le
scritte di Briscola, Sette e mezzo e gran parte di Mercante, i messaggi del Mercante e della Tombola.
**Burraco**: `games/burraco/ui.js` e `games/burraco/style.css` sono rimasti fuori da questo giro per accordo, perché il
Burraco riceveva i gesti su un altro ramo. All'unione dei due rami (commit 4e5ef4e) `games/burraco/ui.js` è stato
allineato come la Scala 40 (riga nella tabella qui sopra); `style.css` non ha scritte.

Una prova della Scala 40 vieta nel testo visibile le parole dei pulsanti di mossa (Pesca, Prendi, Cala, Scarta…, 10 §1):
per questo i vincoli non cominciano con un imperativo come «Prendi lo scarto…» o «Cala o attacca…».

### Esempi prima/dopo (partita)

| Prima | Dopo |
|---|---|
| Tocca di nuovo | Tocca ancora per giocarla |
| Servono tre carte · Non è un gioco | Servono almeno 3 carte · Né scala né tris |
| Lo scarto si prende solo se lo usi subito in un gioco. | Lo scarto si prende solo se lo usi subito. |
| Non si scarta una carta che si attacca a un gioco in tavola. | Non puoi scartare una carta che si attacca. |
| Prima peschi una carta o raccogli gli scarti. | Prima pesca una carta o prendi gli scarti. |
| Avete già un gruppo di questo valore: attacca le carte a quello. | Un tris di questo valore c’è già: attacca lì le carte. |
| Tocca a te · Prima accusa | Tocca a te · Accusa prima di giocare |
| Le ultime 3 carte in tavola: ad Anna, che ha preso per ultimo. | Le ultime 3 carte in tavola vanno ad Anna, che ha preso per ultimo. |
| Il tallone è finito: il pozzo è stato rimescolato. | Tallone finito: si rimescola il pozzo. |
| ne mancano 1 · 10 gettoni divise tra tutti | ne manca 1 · 10 gettoni divisi tra tutti |

## 6. Dubbi e cose da controllare

- **Aggiunte alle regole prese dal motore**, non dal vecchio testo: Rubamazzo (rubare basta a fare la presa obbligatoria
  e non è mai obbligatorio: frasi riscritte nel terzo giro, §7), Scala 40 (il jolly preso dalla tavola va usato subito; la carta che si attacca
  non si scarta, tranne in chiusura e, in due, dopo aver aperto), Scopa e Scopone (valori della primiera). Sono scritte
  come fanno già i motori e come dicono le fonti nei commenti di `rules.js`, ma conviene rileggerle.
- Burraco: «In 4 c’è un pozzetto per coppia» riprende «uno per coppia» del testo di prima.
- Tressette: «chi gioca per primo in una presa» al posto di «chi ha cominciato»: stesso senso, da rileggere.
- Mercante in rete: i nomi delle figure restano con l'iniziale maiuscola, come nel codice del gioco.
- `cast.js`: tolta la riga «In arrivo l'app Desco…». Se l'utente vuole annunciare l'app, va rimessa con il suo
  consenso (G6 la tratta come idea).
- Non verificato su TV vere né su iPhone: le regole sono state viste solo nel Chromium delle prove.
- Secondo giro: «Né scala né tris» copre anche il poker (4 carte dello stesso valore), che è un tris più lungo;
  «Un tris di questo valore c’è già» vale per i giochi della propria parte (in 4, anche del compagno).
- «Bruno ruba a Lella» (Rubamazzo) resta così: con «il mazzetto» il momento passerebbe le cinque parole.

## 7. Terzo giro: le regole scritte contro i motori (05/12/2026)

Un controllo a parte ha trovato frasi delle regole che non dicevano quello che fa il motore, o che si
contraddicevano tra loro. In questo giro i motori non sono stati toccati: si è corretto il testo. Le regole seguono la
tradizione (CLAUDE.md): se un motore si allontana dalle fonti, si corregge il motore (vedi i dubbi rimasti qui sotto).
La prova `test/games/guide.test.mjs` chiede al motore (mosse valide, `status`, finestra delle accuse, pila del pozzo)
e controlla le frasi di `games/guide.js`, la frase del catalogo e la spiegazione dell'opzione.

| Gioco | Prima | Dopo | Che cosa fa il motore |
|---|---|---|---|
| Rubamazzo | «Se puoi prendere, devi prendere.» (da ricordare), «Anche rubare un mazzetto conta come presa», «Rubare non è obbligatorio»: lette insieme, chi può solo rubare dovrebbe rubare | «Se puoi prendere dalla tavola, devi fare una presa» (da ricordare), «…: dalla tavola oppure rubando un mazzetto», «Rubare non è mai obbligatorio. Se nessuna tua carta prende dalla tavola, puoi lasciare in tavola quella che vuoi.» | `movesFor`: l'obbligo nasce solo da una carta che prende dalla tavola; allora vale anche un furto, con qualunque carta; senza presa dalla tavola si può lasciare in tavola qualunque carta, anche quella che ruberebbe |
| Briscola | «vince chi ha più di 60 punti» (passi, «Punti e fine», frase del catalogo); a fine partita «Patta: 60 pari» anche in 3 | «vince chi ha più punti»; «In 2 e in 4 vince chi fa più di 60 punti…»; «In 3 ognuno conta i suoi: vince chi ne ha di più, anche meno di 61. Se i primi sono pari, è patta.»; catalogo: «vince chi fa più punti»; il titolo della patta dice i punti dei primi: «Patta: 60 pari» in 2 e in 4, «Patta: 50 pari» in 3 con 50, 50 e 20 (`games/briscola/ui.js`) | `status`: vince l'unico con più punti; in 3 non c'è la soglia di 61, e due primi pari fanno patta |
| Tressette | «Si fanno alla prima presa» | «In 4 si fanno solo alla prima presa.» · «In 2 si fanno alla prima presa. Poi, dopo ogni pesca, valgono solo le accuse con la carta appena pescata.»; spiegazione dell'opzione «Le accuse» con la pesca in 2 | `finishTrick`: in 2 a ogni pesca la finestra si riapre per le accuse che comprendono la carta pescata ([PS]); in 4 si chiude alla prima carta |
| Scala 40 | Pozzo: «l’ultima carta scartata»; «prendere invece l’ultimo scarto (il pozzo)» | Pozzo: «la pila degli scarti. Si prende solo la carta in cima, dopo aver aperto.»; «prendere invece la carta in cima al pozzo» | `s.pozzo` è una pila: si vede e si prende solo la carta in cima; finito il tallone si rimescola; come nel glossario della skill |

Dubbi rimasti, riletti sulle fonti il 05/12 (`docs/gaming-hub/ricerca/dubbi-regole.md`, con citazioni e
contro-verifica):

- Briscola in 3: il motore segue le fonti (pagat: «All three players try to gain the highest number of points»;
  denexa e catsatcards: vince chi ha più punti). La soglia di 61 vale per due parti. Resta **una scelta dell'utente**:
  i primi pari in 3 (oggi patta; due fonti inglesi secondarie dicono un'altra smazzata di spareggio; nessuna fonte
  italiana).
- Rubamazzo: non esiste una regola codificata. Il motore segue una delle letture riconosciute (obbligo di prendere
  dalla tavola, furto facoltativo, niente somma). Che un furto con un'altra carta basti per l'obbligo non lo dice
  nessuna fonte: è una scelta del motore, scritta come tale in `rules.js`. Varianti con fonte da offrire come opzioni:
  somma (molte fonti), obbligo della carta giocata invece che del giocatore (pagat).
