# Desco · catalogo unificato e prioritizzato

Stato: consolidamento del 03/12/2026 delle cinque ricerche in `ricerca/`. **Nessuna ricerca nuova**: qui si unisce, si
riconcilia e si ordina. Le fasce sono una proposta: decide l'utente. Le regole complete **non** sono ripetute: ogni
riga rimanda alla scheda. Dove un dato manca nelle ricerche c'è scritto «n.r.» (non rilevato).

## 1. Come leggere il catalogo

**Sigle delle schede**: `CI §n` = `ricerca/carte-italiane.md`, scheda n · `IT An/Bn/Cn` = `ricerca/internazionali-e-tavolo.md`
· `FE §n` = `ricerca/giochi-delle-feste.md` · `PI §n` = `ricerca/proprieta-intellettuale.md` · `FT §n` =
`ricerca/fattibilita-tecnica.md`.

**Criteri di priorità** (in quest'ordine di peso):

| Criterio | Come è stato usato |
|---|---|
| Popolarità in Italia | Giudizio qualitativo delle ricerche (nessun dato di mercato: CI §15.7, IT §G.9). Primo pubblico: Italia (`03-strategia.md` §2) |
| Valore del doppio schermo | Alto se c'è informazione privata (mano, dadi, parola, flotta). Basso per i giochi a informazione perfetta: il telefono è un telecomando (IT §0.6, premessa C) |
| Riuso di un motore già scritto | Un gioco che è un'opzione o una configurazione di un motore esistente sale di fascia (§3) |
| Giocatori e feste | Tavolate numerose ed età miste salgono; i giochi a due scendono |
| Rischio di proprietà intellettuale | Da PI §7. Se il gioco non è in PI §7 il rischio è **derivato** dalla colonna IP di IT §D: «ok» = basso, «att.» = basso-medio, «ver.» = medio. Vale solo se si seguono le raccomandazioni (nome descrittivo, disegni propri, gettoni senza valore) |
| Complessità | **Regole**: dalla complessità «giocatori» delle ricerche (B bassa, M media, A alta; per IT: 1–2 = B, 3 = M, 4–5 = A). **Interfaccia sul telefono**: stima di questo consolidamento, ricavata dalle «criticità» delle schede (mano grande, composizione di combinazioni, scrittura); non è una misura |
| Affidabilità delle fonti | Vedi sotto: un gioco con fonte debole non entra nelle fasce 1–2 senza dichiararlo |

**Stato delle fonti: i tre documenti usano la stessa parola con pesi diversi.** Qui sono distinti:

- **V** = regole lette in sessione su una fonte (CI, FE), però **attraverso uno strumento che riassume** (CI §15.5).
- **V\***, **P\***, **D\*** = stato dichiarato da IT, dove le regole sono **scritte a memoria** e della fonte è stato
  confermato solo che l'indirizzo esiste (IT §0.1). V\* vale meno di V.
- **P** = parziale (una sola fonte debole, fonti discordi, parti mancanti) · **D** = regole non lette.

**Altre sigle**: Categoria: CI carte italiane · CM carte dal mondo · SO solitari · TA tavolo (tavolieri e tessere) ·
DP dadi e percorso · PS parole e società · ES estrazione. Modi: **A** da soli contro il computer · **S** stessa stanza
· **O** online; tra parentesi se debole. **⚑** = il gioco ha bisogno dei gettoni · **⚐** = gettoni facoltativi (si
gioca anche a vite o a punti). Feste: potenziale nelle feste secondo le ricerche. Durate e complessità sono **stime
dei ricercatori**, non dati di fonte.

**Gettoni: decisione aperta.** I giochi ⚑ usano solo gettoni di partita senza valore, che non si comprano e non si
vincono (FE §1, PI §5.2). Che questi giochi stiano in un prodotto aperto ai minorenni è la **DECISIONE n. 2** di
`03-strategia.md` §8, **non ancora confermata dall'utente**, e l'impostazione va confermata da un legale (§8).

## 2. Stato attuale

| Gioco | Stato nel repository | Nota |
|---|---|---|
| Briscola | **giocabile** (`games/briscola`) | L1 nel browser; L2 su telefoni e TV veri da fare (`07-roadmap.md`) |
| Tombola | **giocabile** (`games/tombola`) | idem; il motore cita FE §2 come fonte |
| Scopa | giocabile (`games/scopa`), provata nel browser | fatta dal 03/12 |
| Sette e mezzo | costruito e provato nel browser, **spento nel catalogo** (`games/sette-e-mezzo`) | ⚑ dipende dalla decisione sui gettoni |
| Tutti gli altri | non iniziati | `games/catalog.js` ne annuncia 14 come «presto»: da riallineare a questo documento (§10) |

## 3. Famiglie di motori

Un motore = regole parametriche riusate da più giochi (CI §13, FT §C.3). Fascia tra parentesi.

| Famiglia | Che cosa parametrizza | Giochi coperti |
|---|---|---|
| **Presa a 40 carte** | carte in mano, tallone o tutto distribuito, briscola (nessuna / scoperta / scelta / dichiarata), obblighi (seme, superare, tagliare), punti, a vincere o a perdere, cappotto | Briscola (1) · Tressette, Traversone, Briscola chiamata (2) · Marafone, Trionfo, Madrasso, Marianna, Mariglia, Coteccio, Bestia, varianti minori, Trionfetti (3) · Tressette a due e col morto, Terziglio, Mediatore, Busche, Scartino/Cispa, tarocchi (4). Con mazzi da 52/32: Peppa/Cuori, Scommetti le prese (2), Whist, Spades, Euchre, Belote, Klaverjassen, Skat, Schnapsen, Tute, Pinochle, Bridge (3) |
| **Pesca dal tavolo** | regola di cattura (pari valore, somma, a 15/11), asso pigliatutto, scopa, punti di mazzo, dichiarazioni dalla mano, mazzetto rubabile | Scopa, Scopa d'assi, Scopone, Rubamazzo (1) · Cirulla, Scopa a 15 (2) · Sbarazzina/Bazzica/Tozzolo, Casino (3) · Scopa bugiarda, scope a 52, Spazzino/Spatola (4) |
| **Ramino / combinazioni** | pesca da tallone o scarti, validazione di scale e gruppi con matte, apertura, pozzetti, chiusura, punteggio positivo o a penalità | Scala 40, Burraco, Ramino, Gin Rummy (2) · Machiavelli, Canasta, Rummy 500, Mah Jong (3) · Pinnacola, Ramino pokerato (4) |
| **Banco con gettoni** | puntata, carta coperta/scoperta, chiedere o stare, confronto col banco, passaggio del banco, piatto | Sette e mezzo (1) · Bestia per il piatto (3) · Blackjack, Poker, Nove, Primiera, Stoppa, Pinguino, Trisac (4). Asta e scambi liberi: Mercante in fiera (1) |
| **Vite / eliminazione** | contatore di vite, perde il peggiore, pari merito, rientro, scambio col vicino, carte che bloccano | Cucù (1) · Trentuno/Petrangola (2) · Cuccù con mazzo dedicato, Coteccio (3) · Saltacavallo (4) |
| **Estrazione** | serie di cartelle, estrazione, premi in ordine, chiamata che ferma tutti | Tombola (1) · Bingo 90/75, Lotería (3) |
| **Scarto, bluff, coppie** | giocata per seme/valore, effetti delle carte, giocata coperta e contestazione con orario del server, scarto di coppie, richiesta di carte | Asino/Uomo nero (1) · Dubito, Otto pazzo, Presidente, Gioco delle famiglie, Sevens, Camicia, Guerra, Golf, Coppie (2) · Palace, Durak, Big Two (3) |
| **Tavoliere a informazione perfetta** | griglia, mosse legali, catture, patte; mini-tavoliere sul telefono; anche su un solo schermo | Dama italiana, Scacchi, Mulino, Tris, Punti e quadrati, Backgammon (2) · altre dame, Go, Gomoku, Mancala, Dama cinese, Shogi, Xiangqi (3) · Reversi, Quattro in fila, Hex (4). Con informazione privata: Domino, Battaglia navale, Tori e mucche (2) |
| **Dadi** | lanci con stato del generatore salvato, dadi da tenere, tabella o percorso | Gioco dell'oca (1) · Yacht, Dadi bugiardi, Diecimila, Maialino, Scale e serpenti, Ludo, Shut the Box, Poker di dadi (2) · Glückshaus, Dreidel (3) |
| **Parole** | scrittura privata, tempo, confronto e voto, contenuti scritti da noi | Nomi, cose, città (1) · Impiccato, Mimi, Quizzone (2) · Parole proibite, Disegna e indovina, Chi sono io?, Telefono senza fili (3) · Lupi e contadini (4) |
| **Solitari** | un giocatore, mazzo risolvibile, sfida sullo stesso mazzo | Klondike, Spider, Pyramid, Golf (2) · altri dieci (3) · FreeCell, TriPeaks, Solitario Mah Jong, Sudoku (4) |

Osservazione delle ricerche (CI §13): presa e pesca dal tavolo coprono circa 30 schede italiane su 61; il ramino ne
copre 6 ma è il motore più costoso; banco e vite coprono i giochi da tavolata con poco codice.

## 4. Le quattro fasce

### 4.1 Fascia 1 · primo rilascio (12 giochi)

| Gioco | Cat. | Giocatori | Materiali | Durata | Regole / interf. | Modi | TV mostra · telefono mostra | Banco o arbitro | Criticità tecniche | Rischio IP | Feste | Fonti | Scheda |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Briscola** (fatta) | CI presa | 2, 3, 4, 6 (in 5 è la chiamata) | 40 carte | 5–10' a smazzata | B / B | A S O | presa, briscola, tallone, punti · mano | no | segni tra compagni: dal vivo restano, online no; ordine di pesca | basso | alto | V | CI §1 |
| **Tombola** ⚐ (fatta) | ES | 2–30+ | 90 numeri, cartelle 3×9 in serie da 6, cartellone | 15–30' a giro | B / B | S O (A non serve) | cartellone, numero estratto, premi · cartelle (1–6), chiamata del premio | sì: tombolaro (giocatore o sistema) | serie valide; la chiamata ferma l'estrazione; 30 telefoni insieme | basso-medio (marchio UE: solo uso descrittivo) | massimo | V (cartelle, premi) · P (Smorfia, cartellone) | FE §2 · IT C35 |
| **Scopa** (giocabile) | CI pesca | 2, 3, 4 (6 a squadre) | 40 carte | 15–25' a 11 punti | B / B-M | A S O | tavolo, scope, carte prese, punti · mano, scelta fra prese | no | enumerazione delle prese per somma; primiera; dettaglio dei punti | basso | alto | V | CI §19 |
| **Sette e mezzo** ⚑ (costruito, spento) | CI banco | 2–12 | 40 carte, gettoni | 1–3' a mano | B / B | A S O | banco, carte scoperte, puntate · carta coperta, puntata, carta/sto, valore della matta | **sì: banco** (giocatore a turno o sistema) | passaggio del banco; «reale» definito in modo diverso dalle fonti; matta | basso-medio (possibile lettura «azzardo simulato») | altissimo | V | CI §35 · FE §3 |
| **Scopa d'assi / Asso pigliatutto** | CI pesca | 2–4 | 40 carte | come la scopa | B / B | A S O | come la scopa | no | solo opzioni: la presa con l'asso conta o no come scopa (fonti divergono) | basso | alto | V | CI §21 |
| **Scopone** (9+4 e 10 carte) | CI pesca | 4 in coppia | 40 carte | 30–40' | A / B | A S O | come la scopa; prese **coperte**, niente storico · mano | no | nessun aiuto che snaturi la memoria; nessun segnale | basso | alto | V (nomi discordi) | CI §20 |
| **Rubamazzo** | CI pesca | 2 (3–4) | 40 carte | 5–15' | B / B | A S O | tavolo, cima di ogni mazzetto · mano | no | nessuna | basso | alto (bambini) | P | CI §24 · FE §5.8 |
| **Cucù** ⚐ | CI vite | 2–20 | 40 carte, vite | 15–30' | B / B | A S O | vite, scambi, re scoperti, scoperta finale · la propria carta, tengo/scambio | no (mazziere a giro) | fino a 20 telefoni; ritmo | basso | altissimo (CI) · alto (FE) | V base · P varianti | CI §47 · FE §5.1 |
| **Mercante in fiera** ⚑ | CI asta | 4–30+ (da 3 per CI) | 2 mazzi da 40 figure **da disegnare**, gettoni | 20–40' a giro | B / M | S · O con voce · A poco sensato | premi coperti, carta scoperta, carte vive, lotto in asta · carte, gettoni, offerta, compravendita | **sì: banditore** (giocatore; sistema solo come ripiego) | asta in tempo reale; scambi liberi fra telefoni | **medio** (nome: marchio italiano 2023; figure) | altissimo | V a grandi linee · P distribuzione | CI §36 · FE §4 · PI §2.3, §3.4 |
| **Asino / Uomo nero** (opzione Peppa tencia) | CI coppie | 3–8 (2–20 per la fonte) | 40 o 52 carte meno una | 5–10' | B / B | A S O | carte di ciascuno, coppie scartate · mano, dorsi del vicino da cui pescare | no | nessuna | basso (niente mazzi illustrati altrui; sensibilità del nome) | alto (bambini) | P · V\* | CI §51–52 · IT A20 |
| **Nomi, cose, città** | PS | 2–10 (IT) · 2–20 (FE) | nessuno | 3–5' a lettera | B / M | S O | lettera, tempo, confronto delle risposte · griglia da scrivere, voto | arbitro: **voto dei giocatori** | doppioni (accenti, plurali); scrittura lenta per bambini e anziani | basso (contenuti nostri) | alto | V (FE) · P\* (IT) | IT C31 · FE §6 |
| **Gioco dell'oca** ⚐ | DP | 2–6 (FE) · 2–8 (IT) | tabellone da 63 caselle **da illustrare**, 2 dadi | 15–30' | B / B | S O | tabellone · dado | no | numerazione delle caselle da fissare su una fonte; 63 illustrazioni | basso | alto | V (FE) · P\* (IT) | IT C11 · FE §5.9 |

**Perché questi dodici** (una riga ciascuno):

1. **Briscola**: c'è già; il gioco più noto; fonda il motore di presa.
2. **Tombola**: c'è già; il gioco delle feste; regge 30 persone.
3. **Scopa**: giocabile; l'altro gioco che tutti sanno; fonda la pesca dal tavolo.
4. **Sette e mezzo** ⚑: costruito, spento nel catalogo; il gioco di Natale; motore piccolo; fino a 12. **Dipende dalla decisione sui gettoni.**
5. **Scopa d'assi**: un'opzione del motore scopa; molto amata in famiglia; costo quasi nullo.
6. **Scopone**: solo un'altra distribuzione della scopa; copre «siamo in quattro, a coppie».
7. **Rubamazzo**: scopa ridotta; porta dentro i bambini; costa poco se la scopa esiste (FE §5.8).
8. **Cucù**: 20 persone con un mazzo, regole in un minuto, senza gettoni; schema TV + telefono perfetto.
9. **Mercante in fiera** ⚑: il gioco da gruppo numeroso; il telefono fa ciò che a tavola è scomodo. **Due condizioni**: 40 figure originali e verifica del nome; senza gettoni non funziona (FE §8).
10. **Asino / Uomo nero**: tavolo dei piccoli; motore minimo; la pesca dal telefono del vicino conserva il momento divertente.
11. **Nomi, cose, città**: l'unico non di carte del pacchetto; scrittura privata; nessun contenuto da produrre.
12. **Gioco dell'oca**: riserva del Mercante se le figure non sono pronte (FE §9); il costo è l'illustrazione.

Insieme coprono: due giocatori, coppie, tavolate da 6 a 30, bambini, chi non gioca a carte. Motori nuovi: pesca dal
tavolo, banco, vite, asta, coppie, parole, dadi. Giochi ⚑ da segnalare all'utente: **Sette e mezzo, Mercante in fiera**.

### 4.2 Fascia 2 · seconda fase (44 giochi)

| Gioco | Cat. | Giocatori | Materiali | Durata | Regole / interf. | Modi | TV mostra · telefono mostra | Banco o arbitro | Criticità tecniche | Rischio IP | Feste | Fonti | Scheda |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tressette | CI presa | 4 in coppia | 40 | 20–40' | M-A / B | A S O | presa, accuse, punti · mano, segnali | no | segnali (busso, volo, striscio) come pulsanti pubblici; frazioni di punto; accuse | basso | medio-alto | V | CI §8 |
| Traversone / Rovescino / Ciapanò | CI presa a perdere | 3–5 (2–8) | 40 | 20–40' | M / B | A S O | presa, punteggi, eliminati · mano | no | carte variabili con i giocatori; arrotondamenti. **Si gioca dal 14/12/2026** (asso di bastoni a 11, sola, da 3 a 8) | basso | medio-alto | V | CI §13 · `ricerca/regole-da-fonti-accertate.md` §8 |
| Briscola chiamata | CI presa con asta | 5 | 40 | 5–8' a smazzata | M / M | A (non banale) S O | asta, briscola, carta chiamata, prese · mano, dichiarazioni | no | **compagno segreto**: la TV non deve rivelarlo; punteggi a scaglioni; servono 5 persone | basso | medio-alto | V | CI §2 |
| Scala 40 | CI ramino | 2–6 | 108 | 45–90' | M / A | A S O | combinazioni, pozzo, tallone · mano da 13, composizione | no | valore del jolly; verifica dei 40 punti; preimpostazioni di casa | basso | alto | V | CI §30 · PI §2.3 |
| Burraco | CI ramino | 4 in coppia (2, 3) | 108 | 60–90' | M / A | A (impegnativa) S O | combinazioni, scarti, pozzetti · mano da 11–20+ | no | **mano grande su schermo piccolo**; pozzetto al volo; pinella; scelta del codice federale | basso | alto | V base · D codice FIBUR | CI §29 · PI §2.3 |
| Ramino | CI/CM ramino | 2–6 | 52 o 108 | 5–10' a mano | B-M / M | A S O | combinazioni, scarti · mano | no | versione di riferimento scelta il 14/12/2026 (10 carte, apertura libera; le altre forme nelle opzioni) | basso | medio (CI) · alto (IT) | V (fonti italiane senza autorità) | CI §31 · IT A7 · `ricerca/regole-da-fonti-accertate.md` §1 |
| Cirulla | CI pesca | 2–4 | 40 | 30–45' | M / M | A S O | tavolo, carte «bussate» · mano | no | finestra del «bussare»; presa mancata evidenziata o no. **Si gioca dal 14/12/2026** (base di pagat, bussate con la matta) | basso | medio-alto (Liguria) | V | CI §23 · `ricerca/regole-da-fonti-accertate.md` §7 |
| Scopa a 15 (e a 11) | CI pesca | 2–4 | 40 | come la scopa | B-M / B | A S O | come la scopa | no | tre versioni da offrire come opzioni. **Si gioca dal 14/12/2026** (base: solo a 15, come sulle piattaforme; la presa con meno carte, le altre versioni di pagat e la scopa a 11 nelle opzioni) | basso | medio | V · P (a 11) | CI §22 · `ricerca/regole-da-fonti-accertate.md` §6 · `ricerca/regole-di-base-sulle-piattaforme.md` |
| Trentuno / Petrangola ⚐ | CI vite | 2–7 · 3–12 (Petrangola) · 2–9 (IT) | 40 (52 in IT), vite | 15–30' | B / B | A S O | scarti o monte scoperto, vite, bussata · tre carte | no | rientro con posta; scegliere la versione (Pagat: Petrangola) | basso | medio-alto | V (Petrangola) · P (Trentuno) · V\* | CI §40–41 · IT A37 · FE §5.2 |
| Dubito | CI/CM bluff | 3–8 | 52 o 40 | 10–20' | B / B | S O (A debole) | pila coperta, dichiarazione, carte di ciascuno · mano, «Dubito!» | arbitro: server (chi ha dubitato per primo) | **chiamata simultanea**; versione di riferimento non scelta | basso | alto | P · V\* (regole diverse) | CI §53 · IT A25 |
| Camicia (Straccia camicia) | CI bambini | 2 (fino a 6) | 40 o 52 | imprevedibile | B / B | S O | tutto · pulsante «gira» | no | durata senza limite (limite dichiarato come adattamento) | basso | medio (bambini) | V · P\* | CI §50 · IT A36 |
| Otto pazzo / Mau-Mau | CM scarto | 2–7 | 52 (32) | 5–10' a mano | B / B | A S O | carta in cima, seme, verso, carte di ciascuno · mano | no | solo profili nominati e documentati; accumulo delle penalità | basso-medio (derivato commerciale da non imitare) | alto | V\* · numeri P\* · Dernier P | IT A19 · CI §55 |
| Presidente | CM scalata | 3–7 | 52 | 5' a mano | B / B | A S O | ultima giocata, ruoli, classifica · mano, scambio segreto | no | regole di casa: profili nominati | basso-medio (nomi volgari da evitare) | alto | V\* | IT A23 |
| Peppa / Cuori | CM/CI presa a evitare | 4 (3–6) | 52 | 20–45' | B-M / B | A S O | presa, punti · mano, passaggio di 3 carte | no | scambio simultaneo; profilo «Peppa» torinese da fonte unica | basso | medio | V\* (Cuori) · P (Peppa) | IT A13 · CI §18 |
| Gioco delle famiglie | CM/CI richieste | 2–6 | 52 | 10–15' | B / B | A S O | quartetti, richieste · mano | no | nessuna | basso | alto (bambini) | V\* · P | IT A21 · CI §56 |
| Sevens (Domino di carte) | CM disposizione | 3–8 | 52 | 10–15' | B / B | A S O | le quattro file · mano | no | nessuna | basso | alto | V\* | IT A38 |
| Scommetti le prese | CM presa a previsione | 3–7 | 52 | 30–45' | B / B | A S O | dichiarazioni, prese, atout · mano, dichiarazione | no | nessuna; nome italiano proposto da IT | basso-medio (derivati commerciali) | alto | V\* | IT A15 |
| Gin Rummy | CM ramino | 2 | 52 | 15–30' | B / M | A O (S a due) | scarti, punteggi · mano | no | disposizione ottimale automatica | basso | medio | V\* | IT A8 |
| Guerra | CM fortuna | 2 (3–4) | 52 | 10–30' | B / B | S O | carte girate · pulsante | no | durata senza limite | basso | medio (bambini) | V\* | IT A22 |
| Coppie | CM memoria | 1–6 | 52 o parte | 10' | B / B | A S O | griglia · puntatore | no | leggibilità da lontano | basso-medio (nome: mai «Memory») | alto (bambini) | V\* | IT A43 |
| Golf (carte) | CM pesca e sostituisci | 2–6 | 52 | 30' | B / B | A S O | griglie di tutti, scarti · carte sbirciate | no | profilo di valori da scegliere; il telefono non deve ricordare al posto del giocatore | basso-medio (derivati commerciali) | alto | P\* | IT A42 |
| Solitario (Klondike) | SO | 1 | 52 | 5–10' | B / M | A | sfida sullo stesso mazzo · tutto il gioco | no | trascinamento su schermo piccolo; mescolate non tutte risolvibili | basso | basso | V\* | IT B1 |
| Spider | SO | 1 | 104 | 10–20' | M / M | A | idem | no | 10 colonne strette in verticale | basso | basso | V\* | IT B2 |
| Pyramid | SO | 1 | 52 | 5' | B / B | A | idem | no | nessuna | basso | basso | V\* | IT B4 |
| Golf (solitario) | SO | 1 | 52 | 3' | B / B | A | idem | no | nessuna | basso | basso | V\* | IT B6 |
| Dama italiana | TA | 2 | damiera 8×8 | 10–30' | B / B | A S O | damiera · mini-damiera | no (il motore impone la presa) | **gerarchia delle prese FID** da implementare e spiegare; orientamento | basso | alto | P\* | IT C2 |
| Scacchi | TA | 2 | scacchiera, orologio | 5–60' | A / M | A S O | scacchiera, orologi · mini-scacchiera | no | licenza del motore (molti sono GPL); computer debole «in modo umano» | basso | medio | V\* | IT C1 |
| Domino (Block, Draw) | TA tessere | 2–4 | 28 tessere | 10–20' | B / B | A S O | fila, mucchio, punti · le proprie tessere | no | fila lunga che gira; tessere per giocatore da fissare | basso | alto | V\* | IT C6 |
| Battaglia navale | TA | 2 | due griglie 10×10 | 10–20' | B / B | A S O | griglie dei colpi · la propria flotta, mirino | arbitro: server | disposizione delle navi; flotta senza standard unico | basso | alto | V\* | IT C19 |
| Backgammon | TA | 2 | tavoliere, 2 dadi | 10–20' | M / M | A S O | tavoliere, dadi · lancio, mosse, raddoppio | no | fiducia nei dadi; mosse composte | basso | medio | V\* | IT C5 |
| Mulino / Tria | TA | 2 | tavoliere a 24 punti | 10–20' | B / B | A S O | tavoliere · mini-tavoliere | no | patta per ripetizione | basso | medio | V\* | IT C10 |
| Tris | TA | 2 | griglia 3×3 | 1' | B / B | A S O | griglia · griglia | no | nessuna; utile come partita di prova | basso | basso | V\* | IT C8 |
| Ludo | TA percorso | 2–4 | tavoliere a croce, 1 dado | 30–45' | B / B | A S O | tavoliere · lancio, pedina | no | regole di casa: profili nominati | basso-medio (nome probabile libero; mai i nomi di prodotto) | alto | P\* | IT C13 · PI §2.3 |
| Punti e quadrati | TA | 2–4 | griglia di punti | 5–10' | B / B | A S O | griglia · mini-griglia | no | nessuna | basso | medio | V\* | IT C33 |
| Tori e mucche | TA deduzione | 2 | nessuno | 5–10' | B / B | A S O | tentativi e risposte · numero segreto | arbitro: sistema | nessuna | basso-medio (mai nome e pioli del prodotto) | medio | P\* | IT C34 |
| Yacht (poker di dadi a schede) | DP | 1–6 (2–10 FE) | 5 dadi, tabella | 15–30' | B / B | A S O | tabella di tutti, dadi · lancio, dadi da tenere, casella | no | fiducia nei dadi; tabella di **un** gioco tradizionale preciso | basso-medio (mai «Yahtzee» né la sua scheda) | alto (IT) · medio (FE) | V\* nomi · P | IT C20 · FE §6 |
| Dadi bugiardi (Dudo) | DP bluff | 2–6 | 5 dadi a testa | 15–30' | B / B | S O (A possibile) | dichiarazione, dadi rimasti, rivelazione · i propri dadi, «Dubito» | no | nessuna | basso (mai «Perudo») | alto | P\* | IT C23 |
| Diecimila | DP | 2–8 | 6 dadi | 20–30' | B / B | A S O | punteggi, dadi · lancio, «mi fermo» | no | fiducia nei dadi; profilo di punteggi da scegliere | basso (mai «Farkle») | alto | P\* | IT C22 |
| Maialino (Pig) | DP | 2–10 | 1 dado | 10' | B / B | A S O | punteggi, somma del turno · lancia / mi fermo | no | nessuna | basso | medio-alto | V\* · P | IT C24 · FE §6 |
| Scale e serpenti | DP percorso | 2–6 | tabellone 10×10, 1 dado | 10–20' | B / B | S O | tabellone · dado | no | disposizione non standard: va progettata | basso (mai «Chutes and Ladders») | alto (bambini) | P\* | IT C12 |
| Shut the Box | DP | 1–8 | tessere 1–9, 2 dadi | 2' a turno | B / B | A S O | scatola · lancio, scelta | no | nessuna | basso (nome non verificato su registro) | medio | P\* | IT C25 |
| Poker di dadi | DP | 2–6 | 5 dadi | 10' | B / B | A S O | dadi, graduatoria · lancio | no | regola del confronto da fissare | basso | medio | P\* | IT C21 |
| Impiccato | PS | 2+ | dizionario | 3–5' | B / B | A S O | trattini, lettere, disegno · parola segreta o tastiera | arbitro: sistema | **dizionario italiano con licenza**; filtro parole; figura al posto del patibolo (decisione) | basso | alto | V\* | IT C30 |
| Mimi / Sciarade | PS | 4–30 a squadre | parole nostre | 20–40' | B / B | S | tempo, punteggi · al mimo la parola | arbitro: squadra avversaria | contenuti da scrivere | basso | altissimo | P (nessuna fonte riletta) | FE §6 |
| Quizzone di casa | PS | 2–30 a squadre | domande nostre o della famiglia | 20–40' | B / M | S O | domanda, tempo, classifica · risposte, editor | sistema | domande da scrivere; nessun dato personale salvato | basso | altissimo | P | FE §6 |

Perché non subito: Tressette, Briscola chiamata, Scala 40 e Burraco sono già nelle fasi 7–8 di `07-roadmap.md` (fonti
federali da rileggere; prova della mano lunga su telefoni veri **prima** di scrivere le regole). I giochi da tavolo a
informazione perfetta danno poco al doppio schermo (roadmap, fase 12). I solitari aspettano il motore nel browser
(fase 6). Dubito e Trentuno aspettano la scelta della versione di riferimento. Il Ramino l'ha avuta il 14/12/2026
(`ricerca/regole-da-fonti-accertate.md` §1: 108 carte, 10 a testa, apertura libera, partita a 101) e si gioca.
Scopa a 15, Cirulla e Traversone si giocano dal 14/12/2026 (stesso documento, §6-§8).

### 4.3 Fascia 3 · espansioni successive (58 giochi)

| Gioco | Cat. | Giocatori | Materiali | Durata | Regole / interf. | Modi | TV mostra · telefono mostra | Banco o arbitro | Criticità tecniche | Rischio IP | Feste | Fonti | Scheda |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Marafone / Beccaccino | CI presa | 4 | 40 | 30–45' | M-A / B | A S O | presa · mano, scelta della briscola | no | segnali come nel tressette | basso | medio (Romagna) | V | CI §14 |
| Trionfo / Trionfino | CI presa con asta | 5 | 40 | 5' a smazzata | A / M | A S O | come briscola chiamata | no | compagno segreto; condizione del «maso» presa per presa | basso | basso | V | CI §15 |
| Madrasso | CI presa | 4 | 40 | 45–60' | M / B | A S O | presa · mano | no | partita lunga (salvataggio); «chiamarsi fuori» | basso | basso | V | CI §5 |
| Marianna / Cinquecento | CI presa | 4 (2) | 40 | 30–45' | M / B-M | A S O | presa, dichiarazioni · mano | no | momento della dichiarazione | basso | medio-basso | V | CI §4 |
| Mariglia (Maniglia) | CI presa | 4 | 40 | 30' | M / B | A S O | presa · mano | no | nessuna | basso | basso | V · P (maniglia) | CI §7 |
| Coteccio / Cotecchio ⚐ | CI a perdere, vite | fino a 7 | 40 | 20–30' | B-M / B | A S O | presa, vite · mano | no | rientro con posta; decisione del cappotto | basso | medio (locale) | V (Trieste) · P | CI §17 |
| Bestia ⚑ | CI presa con piatto | 3–10 | 40, gettoni | 2–4' a mano | M / M | A S O | briscola, piatto, chi è dentro · mano, decisione, scarti | no (mazziere a giro) | piatto senza limite (tetto); scegliere una versione | basso-medio (gioco di piatto) | medio-alto (CI) · medio (FE) | V (5 carte) · P (3 carte) | CI §6 · FE §5.3 |
| Varianti minori della briscola | CI presa | 2 / 6 | 40 (36) | 5–10' | B / B | A S O | scoperta: tutto sulla TV | no | schembil: comunicazione verbale regolata | basso | basso | V in sintesi | CI §3 |
| Machiavelli | CI combinazioni | 2–6 | 104 | 15–30' | M / **A** | A S O | tutto il tavolo · mano e tavolo da manipolare | no | **rimaneggiamento libero del tavolo**; annullamento del turno | basso | medio-alto | P | CI §33 · PI §2.3 |
| Sbarazzina / Bazzica / Tozzolo | CI pesca | 2–4 | 40 | 20–40' | B-M / B | A S O | tavolo, dichiarazioni · mano | no | dichiarazioni quasi simultanee | basso | medio (locale) | V · P (Tozzolo) | CI §25 · FE §5.7 |
| Trionfetti | CI presa a 3 carte | 4 | 52 o 40 | 20–30' | M / B | A (bluff) S O | presa, rilanci · mano | no | rilancio fuori turno | basso | basso | V | CI §46 |
| Cuccù con mazzo dedicato | CI vite | 2–20 | 40 carte Cuccù **da disegnare** | 20–40' | M / B | A S O | vite, effetti delle carte · la propria carta | no | casi non chiariti dalle regole; mazzo poco noto | basso (disegni nostri) | alto (Abruzzo) | V (Campli) · P | CI §48 · FE §7.5 |
| Canasta | CM ramino | 4 (2, 3, 6) | 108 | 60–90' | M / A | A S O | combinazioni, pozzo · mano grande | no | molte regole condizionali | basso | alto (adulti) | P\* | IT A10 |
| Rummy 500 | CM ramino | 2–8 | 52 (+jolly) | 30–60' | B / M | A S O | fila degli scarti, combinazioni · mano | no | a chi appartiene ogni carta attaccata | basso | medio-alto | P\* | IT A9 |
| Durak | CM attacco e difesa | 2–6 | 36 | 10–20' | M / B | A S O | attacchi e difese · mano | no | turni non sequenziali | basso | medio | V\* | IT A24 |
| Palace | CM scarto | 2–6 | 52 | 10–20' | B / B | A S O | mucchio, carte scoperte e coperte · mano | no | nessuno standard; «Spacca il mazzo» (CI §58) è D | basso-medio (nome volgare da evitare) | alto (giovani) | P\* · D | IT A39 · CI §58 |
| Whist (e Knock-out) | CM presa | 4 (2–7) | 52 | 5' a mano | B / B | A S O | presa, atout · mano | no | nessuna | basso | medio | V\* | IT A12 |
| Spades | CM presa | 4 | 52 | 30–45' | B / B | A S O | presa · mano, dichiarazione | no | nessuna | basso | basso | V\* | IT A14 |
| Euchre | CM presa | 4 | 24 | 20–30' | M / B | A S O | presa, atout · mano | no | il «left bower» cambia seme | basso | basso | V\* | IT A16 |
| Pinochle | CM presa | 2–4 | 48 | 45–60' | A / M | A S O | asta, combinazioni · mano | no | carte doppie; tabelle | basso | basso | P\* | IT A17 |
| Cribbage | CM somme | 2 (3–4) | 52 | 20–30' | M / B | A S O | tavoletta, conteggio · mano | no | conteggio automatico o manuale | basso | basso | V\* | IT A18 |
| Belote | CM presa | 4 | 32 | 30–45' | M / B | A S O | presa, atout · mano | no | obbligo di surtagliare | basso | basso (IT) | P\* | IT A29 |
| Skat | CM presa con asta | 3 | 32 | 5' a mano | A / M | A S O | asta, presa · mano, skat | no | valore del gioco | basso | basso (IT) | P\* | IT A30 |
| Tarot francese | CM tarocchi | 3–5 | 78 carte **da disegnare** | 10' a mano | A / A | A S O | presa, chien · mano da 18 | no | mazzo intero da disegnare | basso | basso (IT) | P\* | IT A31 |
| Mus | CM puntata a coppie | 4 | 40 spagnole | 30–60' | A / M | S O (A debole) | puntate · mano | no | segnali col viso: online si perdono | basso | basso (IT) | P\* | IT A32 |
| Tute | CM presa | 2–4 | 40 spagnole | 20–30' | M / B | A S O | presa, canti · mano | no | molte varianti con nome | basso | basso (IT) | P\* | IT A33 |
| Klaverjassen | CM presa | 4 | 32 | 45' | M / B | A S O | come Belote | no | «roem» nella presa | basso | basso (IT) | P\* | IT A34 |
| Schnapsen / Sessantasei | CM presa a due | 2 | 20 o 24 | 15–20' | M / B | A O | presa, atout · mano | no | contatore dei punti visibile o no | basso | basso | V\* | IT A35 |
| Big Two | CM scalata | 4 (2–3) | 52 | 5' a mano | M / M | A S O | come Presidente | no | combinazioni da 5 carte sul telefono | basso | basso | P\* | IT A40 |
| Casino | CM pesca | 2–4 | 52 | 15–20' | M / M | A S O | tavolo, costruzioni · mano | no | costruzioni multiple | basso | basso | P\* | IT A41 |
| Bridge (dal MiniBridge) | CM presa con licita | 4 | 52 | 6–8' a mano | A / M | S O (A difficile) | licita, morto, presa · mano | no | **computer**: senza compagno credibile non funziona | basso | basso | P\* | IT A11 |
| Yukon · Forty Thieves · Canfield · Clock · Scorpion · Aces Up · Accordion · Calculation · La Belle Lucie · Solitario della bastiglia (10 voci) | SO | 1 | 52 o 104; tavoliere a 33/37 fori | 3–20' | B–A / B-M | A | sfida sullo stesso mazzo · tutto il gioco | no | Accordion: 52 carte in fila sul telefono | basso | basso | V\* (P\* Scorpion, La Belle Lucie) | IT B7–B15, B17 |
| Dama internazionale | TA | 2 | 10×10 | 30–90' | M / B | A S O | damiera · mini-damiera | no | prese massime con dame volanti | basso | basso | V\* | IT C3 |
| Dama inglese | TA | 2 | 8×8 | 10–30' | B / B | A S O | idem | no | da tenere distinta per nome dalla dama italiana | basso | basso | V\* | IT C4 |
| Go | TA | 2 | 9, 13, 19 | 10'–2 h | A / M | A S O | goban · mini-goban (19×19 troppo fitto) | accordo sulle pietre morte | conteggio finale; computer | basso | basso | V\* | IT C15 |
| Gomoku / Renju | TA | 2 | 15×15 | 5–15' | B / B | A S O | griglia · mini-griglia | no | divieti del Renju | basso | medio | V\* | IT C16 |
| Mancala (Oware) | TA | 2 | 2×6 buche | 10–20' | B / B | A S O | tavoliere · buca da seminare | no | animare la semina; Kalah è d'autore | basso-medio | medio | P\* | IT C17 |
| Dama cinese | TA | 2–6 | stella a 121 fori | 20–30' | B / M | A S O | stella · mini-tavoliere fitto | no | regola anti-blocco non uniforme | medio (nome non interrogato sul registro) | alto | P\* | IT C18 |
| Mah Jong | TA tessere | 4 | 144 tessere **da disegnare** | 1–2 h | A / A | A S O | scarti, muro · mano, chiamate | no | finestra di chiamata; punteggio; un regolamento per volta | basso (mai l'americano) | basso (IT) | P\* | IT C26 |
| Shogi | TA | 2 | 9×9 | 30–60' | A / M | A O | tavoliere · pezzi in mano | no | pezzi con simboli internazionali | basso | basso | P\* | IT C27 |
| Xiangqi | TA | 2 | 9×10 | 20–60' | A / M | A O | idem | no | regole di ripetizione | basso | basso | P\* | IT C28 |
| Glückshaus ⚑ | DP | 2–10 | tabellone, 2 dadi, gettoni | 15–30' | B / B | S O | la casa con i gettoni · dadi | no | nessuna | basso-medio (sola sorte con gettoni) | medio (non verificato) | P | FE §7.4 |
| Dreidel ⚑ | DP | 2–10+ | trottola, gettoni | 10–20' | B / B | S O | trottola, piatto · tocco | no | presentarlo come gioco di Hanukkah | basso | alto per chi festeggia | V | FE §7.1 |
| Parole proibite | PS | 4–20 a squadre | parole nostre | 20–30' | B / B | S | tempo, punteggi · parola e vietate | controllore avversario | contenuti da scrivere | basso-medio (vicino a un prodotto) | alto | P | FE §6 |
| Disegna e indovina | PS | 4–20 a squadre | parole nostre | 20–30' | B / M | S O | disegno in diretta · tela o risposta | sistema | disegno in tempo reale | basso-medio | alto | P | FE §6 |
| Chi sono io? | PS | 3–12 | personaggi nostri | 15–30' | B / B | S | turni, domande · i personaggi degli altri | no | la TV non può mostrare i personaggi | basso-medio | alto | P | FE §6 |
| Telefono senza fili | PS | 5–12 | nessuno | 15–20' | B / M | S O | rivelazione delle catene · scrivere o disegnare | no | nessuna | basso | alto | P | FE §6 |
| Bingo 90 / 75 ⚐ | ES | 2–30+ | motore della tombola | 15–30' | B / B | S O | come la tombola | chiamante | secondo formato di cartella (5×5) | **medio** (in Italia è gioco in concessione) | medio | V (FE) | FE §2.6, §7.3 |
| Lotería / tombola figurata ⚐ | ES | 2–30 | 54 figure **da disegnare**, tavole 4×4 | 10–20' | B / B | S O | carta chiamata · tavola | sì: «cantor» | 54 soggetti originali | **medio** (mai le immagini classiche) | medio | V (regole) | FE §7.2 · PI §3.6 |

### 4.4 Fascia 4 · richiedono verifiche prima di entrare (35 voci)

Colonne come sopra, più **Verifica richiesta**. Tipo: **L** legale o decisione dell'utente · **R** regole · **T** tecnica.

| Gioco | Cat. | Giocatori | Materiali | Durata | Regole / interf. | Modi | TV mostra · telefono mostra | Banco o arbitro | Criticità tecniche | Rischio IP | Feste | Fonti | Scheda | Verifica richiesta |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Poker alla texana ⚑ | CM puntata | 2–10 | 52, gettoni | 2–3' a mano | B / M | A S O | carte comuni, piatto, puntate · 2 carte, puntata | no (mazziere automatico) | piatti laterali; tempo di decisione | **medio-alto** | alto (adulti) | V\* | IT A1 · PI §5.3, §7 | **L**: normativa italiana, PEGI 18, minorenni; decisione n. 2; scaffale separato |
| Altri poker ⚑ (Omaha, a 5 carte, stud) | CM puntata | 2–10 | 52, gettoni | 2–4' | M / M | A S O | come sopra | no | valutatore; mazzo insufficiente | medio-alto | medio / basso | V\* | IT A2–A4 | **L**: come sopra |
| Blackjack / Ventuno ⚑ | CM banco | 1–7 | 1–8 mazzi, gettoni | 1' | B / B | A S O | banco, mani, puntate · comandi | sì: banco automatico | pagamenti 3:2; divisioni | medio-alto | alto (adulti) | V\* | IT A5 | **L**: come sopra; mai puntate laterali |
| Primiera ⚑ | CI azzardo storico | 2–8 | 40, gettoni | 3–5' | M / M | A S O | puntate · mano | no | regole ricostruite | n.r. | basso | P | CI §38 | **L** + **R**: gioco di puntata; fonte senza riferimenti |
| Stoppa ⚑ | CI azzardo a fasi | 3–6 | 40, gettoni | 10–15' (CI) · 30–60' (FE) | M / M | S O | piatti, sequenze · mano, puntate | no | tre fasi diverse | basso-medio | medio-alto (Sud, non confermato) | P | CI §39 · FE §5.4 | **R**: seconda fonte; **L**: rilanci, tetto alle puntate |
| Nove ⚑ | CI banco | 2–12 | 40, gettoni | 1–2' | B / B | A S O | come sette e mezzo | sì: banco | — | n.r. | medio-basso | P | CI §42 | **R**: fonte unica; **L**: doppione di banco |
| Pinguino ⚑ · Trisac ⚑ (2 voci) | CI puntate | 2–12 · 2+ | 40 / 52 italiane, gettoni | 2–3' · n.r. | B-M / B | S O | carte comuni · mano | no | — | n.r. | basso | D | CI §44, §45 | **R**: fonti inaffidabili; **L**: puntate |
| Reversi | TA | 2 | 8×8, 64 dischi | 10–20' | B / B | A S O | tavoliere · mini-tavoliere | no | nessuna | **medio** | medio | V\* | IT C14 · PI §2.3 | **L**: marchio UE «Reversi» (Ravensburger, classe 28): verificare o rinominare |
| Quattro in fila | TA | 2 | griglia 7×6 | 5' | B / B | A S O | griglia · colonna | no | nessuna | basso (PI) · da verificare (IT) | alto (bambini) | D\* | IT C9 · PI §2.4, §7 | **L**: gioco d'autore del 1974: ammissibile? decisione n. 3 |
| Mexican Train | TA tessere | 2–8 | doppio-dodici (91) | 20' a mano | B / M | A S O | stella dei treni · tessere | no | stella con 8 treni | basso-medio | alto | P\* | IT C7 · PI §2.3 | **L**: domanda di marchio USA pendente; nome proprio («Treni» / «Trenino») |
| Hex | TA | 2 | 11×11 | 10–20' | B / B | A S O | rombo · mini-rombo | no | nessuna | medio | basso | D\* | IT C29 | **L**: gioco d'autore (1942), stato del nome |
| FreeCell | SO | 1 | 52 | 5–15' | M / M | A | — | no | spostamento massimo | basso (PI) | basso | P\* | IT B3 · PI §2.3 | **L**: gioco d'autore (1978); alternativa tradizionale: Baker's Game |
| TriPeaks | SO | 1 | 52 | 3–5' | B / B | A | — | no | nessuna | medio | basso | D\* | IT B5 | **L**: gioco d'autore (1989); alternativa: Golf |
| Solitario Mah Jong | SO | 1 | 144 tessere | 5–15' | B / M | A | catasta · tessere minuscole | no | disposizioni risolvibili | medio | basso | D\* | IT B16 | **L**: gioco d'autore (1981); stato della disposizione classica |
| Sudoku | SO rompicapo | 1 | griglia 9×9 | 5–30' | M / B | A | nessun valore di doppio schermo | no | generatore | medio | basso | P\* | IT C32 | **L**: nome in UE; pertinenza con il prodotto |
| Lupi e contadini | PS ruoli nascosti | 7–24 | ruoli nostri | 20–45' | B / B | S O | giorno/notte, votazioni · ruolo, scelte, voto | narratore (in parte il sistema) | — | **medio** | alto | V (regole) | FE §6 · PI §2.3, §7 | **L**: autore vivente che rivendica il diritto d'autore; mai «Lupus in Tabula» |
| Tressette a due | CI presa | 2 | 40 | 15–25' | M / B | A S O | carta pescata mostrata · mano | no | — | basso | medio-basso | P | CI §9 | **R**: pagina Pagat «Spizzichino» non letta |
| Tressette col morto | CI presa | 3 | 40 | 30–40' | M-A / M | S O | carte del morto · mano e mano del morto | no | un giocatore guida due mani | basso | medio | P | CI §10 | **R**: accuse del morto e punteggio non trovati su fonte autorevole |
| Terziglio / Calabresella | CI presa con asta | 3 | 40 | 30–45' | A / M | A S O | dichiarazioni, monte · mano, scarto segreto | no | scambio diretto di una carta | basso | basso | P | CI §11 | **R**: rileggere su Pagat (indirizzo non trovato) |
| Mediatore | CI presa | 3–6 | 40 | 30' | M-A / M | A S O | come Terziglio | no | — | basso | basso | D | CI §12 | **R**: identità del gioco incerta, fonti discordi |
| Busche / Pigugno | CI a perdere | 4–5 | 40 | 30' | M / B | A S O | presa · mano | no | — | basso | basso | P | CI §16 | **R**: tabelle discordi |
| Scopa bugiarda | CI pesca con bluff | n.r. | 40 | 15–25' | B-M / M | S O (A difficile) | carta coperta dichiarata · mano | server (contestazione) | finestra di contestazione | basso | medio | P | CI §26 | **R**: regole incomplete |
| Scope a 52 (Cicera bigia, Foracio, Dobellone) | CI pesca | 4 | 52 regionali | 30–60' | M-A / M | A S O | come la scopa | no | bonus poco documentati | basso | basso | P | CI §27 | **R**: testi locali |
| Spazzino / Spatola | CI pesca | 2 / 4 | 40 | 30' | M / B | A S O | come la scopa | no | — | basso | basso | D | CI §28 | **R**: nessuna seconda fonte |
| Pinnacola | CI ramino | 2–6 | 108 | 45–60' | M / A | A S O | combinazioni, pozzo a ventaglio · mano | no | regole non uniformi | basso | medio-alto | P | CI §32 · PI §2.3 | **R**: serve una fonte solida; nessuna federazione individuata |
| Ramino pokerato ⚑ | CI ramino con puntate | n.r. | 108 | n.r. | n.r. | n.r. | — | n.r. | — | n.r. | basso | D | CI §34 | **R**: il nome indica almeno tre giochi diversi |
| Saltacavallo ⚐ | CI vite, sola sorte | 2–20 | 40, vite | 10–20' | B / B | S O | tutto · solo «gira» | no | nome ambiguo | basso | alto (Sud) | P | CI §49 | **R**: una sola guida; è o non è il Cucù (§10) |
| Ti vitti | CI scarto | 2+ | 40 | 10–15' | B / B | S O | tutto | no | il motore non deve impedire l'errore | basso | medio-basso | P | CI §57 | **R**: fonte unica |
| Scartino / Cispa | CI presa | 2–6 | 40 | 15–20' | M / B | A S O | presa · mano | no | — | basso | basso | D | CI §59 | **R**: regole incomplete |
| Tarocchino bolognese | CI tarocchi | 4 | 62 carte **da disegnare** | 60'+ | A / A | S O (A difficile) | presa, dichiarazioni · mano | no | ordine dei trionfi; punteggi moltiplicativi | basso (mazzo ridisegnato) | basso | D | CI §60 · PI §3.3 | **R**: regole non lette; serve un consulente che lo giochi |
| Tarocchi piemontese e siciliano, Minchiate | CI tarocchi | 3–4 | 78 / 64 / 97 | 45–60' | A / A | n.r. | — | no | — | basso | basso | D | CI §61 | **R**: regole non lette; bacino minimo |
| Tappo (Pig / Spoons) | CI riflessi | 3–13 | 4 carte uguali a testa | 2–3' a giro | B / B | S (O difficile) | stato, chi ha preso · mano, pulsante | server (chi è ultimo) | **tempo reale e latenza**; si perde il gesto | basso | alto dal vivo · medio in digitale | P · P\* | CI §54 · IT A26 | **T**: equità con latenze diverse, prova con persone |
| Snap / Slapjack | CM riflessi | 2–6 | 52 | 5–10' | B / B | S | mucchio · pulsante | server (chi ha toccato per primo) | **latenza di rete e ritardo della TV** | basso | alto (bambini) | P\* | IT A27 | **T**: misurare (L1/L2) prima di promettere equità |
| Speed / Spit | CM tempo reale | 2 | 52 | 5' | B / M | S O (con riserva) | mucchi centrali · mano | server | tempo reale puro | basso | medio | P\* | IT A28 | **T**: come sopra |

## 5. Esclusi e perché

| Escluso | Motivo | Alternativa libera | Scheda |
|---|---|---|---|
| Zecchinetta (Lanzichenecco) | sola puntata, nessuna informazione privata; «la cosa più vicina a una simulazione d'azzardo»; rischio alto | nessuna: non fare (al più cenno storico) | CI §37 · FE §5.5 · PI §7 |
| Baccarà, Chemin de fer, Punto Banco | gioco da casinò di sola puntata; rischio alto | Sette e mezzo | IT A6 · FE §5.6 |
| Cinque più cinque meno | scommessa pura contro il piatto | — | CI §43 |
| Roulette, slot, puntate laterali dei casinò | sola puntata; marchi e brevetti | — | PI §5.2 · IT §F |
| Patruni e sutta / Passatella / Tocco | legato al bere alcolici, solo adulti | — | CI §10 |
| Tombola con premi fisici; ogni premio con valore | i concorsi a premio hanno una disciplina propria, non verificata | premi come punti-serata | FE §1, §2.5 |
| Mah Jong americano | scheda annuale protetta da diritto d'autore | regolamenti cinese, Hong Kong, MCR, Riichi | IT C26 |
| UNO | marchio (Mattel) | Otto pazzo / Mau-Mau con mazzo francese | IT A19 · PI §2.4 |
| Yahtzee · Kniffel | marchio (Hasbro) · nome di prodotto | Yacht, Yatzy, Generala | IT C20 |
| Connect Four / Forza 4 | marchio (Hasbro) | «Quattro in fila», **se ammesso** (fascia 4) | IT C9 |
| Othello | marchio (MegaHouse) | Reversi, **dopo verifica del nome** | IT C14 |
| Battleship | marchio (Hasbro) | Battaglia navale di carta e matita | IT C19 |
| Parcheesi · Mensch ärgere Dich nicht · Non t'arrabbiare | marchi o traduzione di un marchio | Ludo, Pachisi | IT C13 · PI §2.3 |
| Chutes and Ladders | marchio (Hasbro) | Scale e serpenti con tabellone proprio | IT C12 |
| Farkle · Perudo | depositi di marchio · nome di prodotto | Diecimila · Dudo / Dadi bugiardi | IT C22, C23 |
| Mastermind | marchio (Hasbro) | Tori e mucche | IT C34 |
| Memory | marchio (Ravensburger) | Coppie | IT A43 |
| Rummikub · Skip-Bo · Phase 10 | marchi | ramino con le carte; ramino a contratti (non schedato) | PI §2.4 |
| Scarabeo / Scrabble · Boggle / Paroliere | marchi | Impiccato, Nomi-cose-città | IT §F |
| Taboo / Tabù · Pictionary · Trivial Pursuit · Scattergories · Telestrations · Hedbanz · Indovina chi? | marchi | Parole proibite · Disegna e indovina · Quizzone · Nomi, cose, città · Telefono senza fili · Chi sono io? (contenuti nostri) | FE §6 · PI §2.4 |
| Lupus in Tabula · Werewolf | marchi | «Lupi e contadini», dopo verifica (fascia 4) | PI §2.4 |
| Monopoly, Risiko, Cluedo, Stratego, Jenga, Twister, Dobble | marchi; prodotti d'autore | nessuna: non si fanno | PI §2.4 · IT §F |
| Giochi moderni d'autore (Catan, Carcassonne, Dixit, Wizard, Sequence…) | opere e marchi degli editori | nessuna: fuori perimetro | IT §F |
| Lotería con le immagini classiche | marchi e diritti rivendicati sui disegni | tombola figurata con 54 soggetti nostri (fascia 3) | FE §7.2 |

Non esclusi ma **fuori ambito e non schedati**: Watten, Perlaggen, Bieten (Alto Adige); Canastone, Telesina, poker
all'italiana; i giochi di CI §10 solo nominati; Okey, Pachisi tradizionale, Halma, Tablut (IT §G.6).

## 6. Nomi da usare e nomi da evitare

Fonte: PI §2.3–2.4 (EUIPO e USPTO consultati; UIBM in parte; **TMview non consultato**) e IT (copie dei registri).
«Libero» significa «non trovato in quelle ricerche», non «libero con certezza» (PI §2.1).

| Nome da usare | Stato | Da evitare | Attenzione |
|---|---|---|---|
| briscola, scopa, tressette, rubamazzo, cucù, ramino | libero | loghi e nomi dei produttori di carte | — |
| scala 40, sette e mezzo | libero (probabile) | — | ricerca UIBM non conclusiva: rifare a mano |
| burraco | libero come nome comune | «Burraconline», nomi di federazioni e tornei | residuo incerto in classe 41 nazionale |
| machiavelli, pinnacola | libero | — | — |
| «la tombola», «tombola napoletana» | nome comune, **solo descrittivo** | «Tombola» da solo come nome, logo, dominio o app | marchio UE denominativo in classi 9 e 41 di un operatore di bingo online |
| bingo (solo variante di casa senza posta) | nome comune | — | in Italia è anche gioco pubblico in concessione |
| **mercante in fiera** | **incerto** | richiami al programma televisivo; uso in evidenza prima della verifica | marchio italiano del 2023, classi 38 e 41 |
| scopone («9 carte + 4 in tavola» / «10 carte») | libero | «scientifico» come unico nome (le fonti lo usano per forme opposte) | `games/catalog.js` oggi dice «Scopone scientifico» |
| asino, uomo nero | tradizionali | «Old Maid» | valutare la sensibilità di «Uomo nero» (IT A20) |
| otto pazzo, Mau-Mau | tradizionali | UNO; colori al posto dei semi; carte «+4» | — |
| presidente; scommetti le prese; palace | tradizionali | i nomi popolari volgari | — |
| coppie, gioco delle coppie | libero | Memory | — |
| battaglia navale | libero | Battleship; la frase pubblicitaria; la valigetta a pioli | — |
| **quattro in fila** | nome libero; **gioco da verificare** | Connect Four, Forza 4, «Forza quattro»; giallo/rosso su telaio blu | fascia 4 |
| **Ludo** (o Pachisi) | libero (probabile) | Non t'arrabbiare, Parcheesi, Mensch ärgere Dich nicht | tavoliere e colori originali |
| **Reversi** → nell'attesa «Gira-pedine» o simile (PI) | **incerto** | Othello; tavoliere verde identico al prodotto | marchio UE «Reversi», classe 28: IT lo dava per libero (§10) |
| Yacht, «poker di dadi a schede» | Yacht di dominio pubblico (Wikipedia); Yatzy incerto (basso) | Yahtzee, Kniffel, la scheda a 13 categorie | «poker di dadi» da solo è un altro gioco (IT C21) |
| diecimila; dadi bugiardi, Dudo; maialino | tradizionali | Farkle; Perudo; la versione con i maialini | — |
| scale e serpenti | uso generale | Chutes and Ladders | non verificato su registro |
| tori e mucche | tradizionale (noto, non verificato) | Mastermind; pioli colorati | — |
| «Treni» (IT) o «Trenino» (PI) | proposta, non scelta | Mexican Train finché la domanda USA è pendente | fascia 4 |
| dama a stella (proposta IT) | — | — | «dama cinese»: registro non interrogato |
| lupi e contadini | descrittivo | Mafia, Lupus in Tabula, Werewolf | una riga di riconoscimento all'autore |
| parole proibite · disegna e indovina · quizzone · chi sono io? | descrittivi | Taboo/Tabù · Pictionary · Trivial Pursuit · Hedbanz, Indovina chi? | contenuti scritti da noi |
| solitario, Klondike, Spider, Golf | generici | titoli di raccolte commerciali; numerazioni dei mazzi di un prodotto | FreeCell, TriPeaks: fascia 4 |
| Smorfia (parola descrittiva) | folclore | «Smorfia» come nome di prodotto; illustrazioni di un'edizione | — |

Regole generali (PI §2.4): nome comune italiano in minuscolo nel testo; mai «tipo X» o «stile X» con X marchio; il nome
del prodotto e degli scaffali non coincide mai con il nome di un gioco; «Desco» stesso **non è stato verificato**.

## 7. Giochi delle feste

**Pacchetto minimo** (FE §9, allineato a `03-strategia.md` §5):

| # | Gioco | Stato | Che cosa manca |
|---|---|---|---|
| 1 | Tombola | fatta | Smorfia di famiglia e voce del tombolaro, tombolino, opzione «il cartellone gioca» |
| 2 | Briscola | fatta | prova L2 |
| 3 | Scopa (+ Rubamazzo per i piccoli) | Scopa giocabile | Rubamazzo costa poco dopo la scopa |
| 4 | Sette e mezzo ⚑ | costruito, spento | gettoni di partita; opzioni su «reale» e passaggio del banco |
| 5 | Cucù | da fare | prova con 20 telefoni |
| 6 | Nomi, cose, città | da fare | confronto dei doppioni, voto |
| 7 | Mercante in fiera ⚑ | da fare | 40 figure originali + verifica del nome; se non pronte slitta a Capodanno e al suo posto entra il **Gioco dell'oca** con tabellone natalizio |

**Ordine di costruzione** (FE §9, con lo stato reale): Scopa e Sette e mezzo (in corso) → Cucù → Nomi, cose, città →
Mercante in fiera, con le figure disegnate in parallelo → Rubamazzo, Scopa d'assi, Scopone come opzioni della scopa.

**Che cosa serve, una volta per tutti i giochi**:

- **Gettoni di partita** (FE §1): stessa dotazione per tutti, azzerati a fine serata, non accumulabili, non
  trasferibili, mai in classifiche; nessun valore in euro, nessun conto «chi deve a chi»; chi apre il tavolo può
  spegnerli e giocare a punti o a vite. Lessico: gettoni, fagioli, noci, piatto. Avviso «si gioca con gettoni finti,
  senza denaro». **In attesa della decisione dell'utente e del parere legale.**
- **Figure originali**: 40 soggetti per il Mercante in fiera (soggetti nostri, non gli stessi dei mazzi noti);
  tabellone dell'oca a 63 caselle; in seguito 54 soggetti per la tombola figurata. Contratto con cessione dei diritti
  (PI §8.5); bozzetti datati conservati.
- **Voce e Smorfia**: Smorfia **di famiglia** attiva di default (le figure volgari o delicate sostituite o lasciate al
  solo numero), integrale solo a scelta di chi apre il tavolo. Il tombolaro è una persona; voce registrata con
  liberatoria o sintetica con licenza d'uso commerciale. L'elenco delle 90 figure è **PARZIALE**: solo 6 voci
  confrontate con una fonte (FE §2.4).
- **Strumenti, non giochi** (non contati nel catalogo): sorteggio segreto dei regali (FE: P1, utile da inizio
  dicembre), scambio dei regali, «cracker» d'apertura (FE §7.6–7.7).
- **Scaffale a tempo**: FE propone dall'8 dicembre al 6 gennaio; `03-strategia.md` §5 dice dal 1° dicembre: da decidere.

## 8. Che cosa è verificato e che cosa no

**Nessuna regola di questo catalogo è pronta per essere scritta in un motore.** In chiaro:

- **Carte italiane (CI)**: 27 schede su 61 lette su una fonte, ma attraverso uno strumento che riassume; 25 parziali;
  9 non lette. Non consultati: FIBUR, FIGB, Federazione Scopone, Treccani, regole di Modiano e Dal Negro, manuali classici.
- **Internazionali e tavolo (IT)**: tutte le 95 schede sono **sintesi a memoria**; è stato controllato solo che gli
  indirizzi esistano. I numeri (carte distribuite, punteggi, soglie, caselle) sono il punto più esposto a errore.
- **Feste (FE)**: Tombola, Sette e mezzo, Cucù, Oca, Nomi-cose-città letti in sessione; Smorfia, cartellone, Mimi,
  Quizzone, Trentuno, Rubamazzo, Bestia, Stoppa parziali.
- **Marchi (PI)**: EUIPO e USPTO consultati, UIBM in parte e in modo non conclusivo, **TMview e WIPO no**. Non è un
  parere legale.
- **Tecnica (FT)**: studio su documenti; **nessuna prova su dispositivi**. Nessun gioco è stato provato con persone.
- Durate, complessità, potenziale nelle feste, popolarità e fasce sono stime, non misure.

Regola (`CLAUDE.md`): prima di scrivere un motore le regole si rileggono sulla fonte originale, su almeno due fonti
indipendenti (PI §6.3), e si riscrivono con parole nostre.

**Verifiche prioritarie**:

| # | Verifica | Per che cosa | Chi |
|---|---|---|---|
| 1 | **Parere legale su gettoni e minorenni**: art. 721 c.p., d.lgs. 41/2024 (letto solo l'art. 1), posizione ADM sulla valuta virtuale, PEGI | Sette e mezzo e Mercante in fiera (fascia 1); Poker, Blackjack (fascia 4); decisione n. 2 | legale + utente |
| 2 | **Registri dei marchi a mano su TMview**: Mercante in fiera, Tombola, Reversi, Forza 4, Sette e mezzo, Scala 40, Burraco (classe 41), Non t'arrabbiare, Mafia, Yatzy; e il nome «Desco» | nomi dei giochi di fascia 1 e del prodotto | utente o consulente |
| 3 | Rilettura sulla fonte dei giochi di fascia 1 non ancora scritti: Cucù, Mercante in fiera (distribuzione iniziale), Rubamazzo, Asino, Oca (numerazione), Nomi-cose-città (punteggio: 20 punti solo in FE) | pacchetto delle feste | agente |
| 4 | **Codice di gara FIBUR** (non recuperato) e scelta del codice di riferimento | Burraco | agente |
| 5 | **Regolamento FID** (pagina non individuata): orientamento della damiera, gerarchia delle prese, «soffio» | Dama italiana | agente |
| 6 | Smorfia riga per riga su un'edizione a stampa; disposizione del cartellone | Tombola (voce) | agente |
| 7 | Pagine Pagat non trovate o non lette: Terziglio, Mediatore, Machiavelli, Spizzichino, Ottocento, Dubito (Cheat), Ramino pokerato | fasce 2–4 | agente |
| 8 | Prova della mano da 13 e più carte su telefoni veri | Scala 40, Burraco (roadmap, fase 8) | utente (L2) |
| 9 | Latenza di rete e ritardo dei televisori | Tappo, Snap, Speed; finestra del «Dubito!» | prova L1/L2 |
| 10 | Licenze: dizionario italiano, motore di scacchi (molti GPL), voci | Impiccato, Scacchi, Tombola | agente |
| 11 | Dati personali, DSA, gioco a distanza con minori; contratto con chi disegna | account e online | legale |

## 9. Conteggi

Unità di conto: una **voce** = una riga delle tabelle del §4 (149 in tutto). Le voci raggruppano circa 175 schede di
ricerca (61 CI + 95 IT + una ventina di FE), molte delle quali doppie fra i documenti. Gli esclusi del §5 non sono contati.

| Categoria | Fascia 1 | Fascia 2 | Fascia 3 | Fascia 4 | Totale |
|---|---|---|---|---|---|
| Carte italiane | 9 | 11 | 12 | 21 | 53 |
| Carte dal mondo | 0 | 9 | 19 | 5 | 33 |
| Solitari | 0 | 4 | 10 | 4 | 18 |
| Tavolo (tavolieri e tessere) | 0 | 10 | 9 | 4 | 23 |
| Dadi e percorso | 1 | 7 | 2 | 0 | 10 |
| Parole e società | 1 | 3 | 4 | 1 | 9 |
| Estrazione | 1 | 0 | 2 | 0 | 3 |
| **Totale** | **12** | **44** | **58** | **35** | **149** |

Giochi che hanno bisogno dei gettoni (⚑): 2 in fascia 1 (Sette e mezzo, Mercante in fiera), 0 in fascia 2, 3 in
fascia 3 (Bestia, Glückshaus, Dreidel), 9 voci in fascia 4. Già giocabili: 2. In costruzione: 2.

## 10. Incongruenze fra i documenti e come sono state riconciliate

| # | Incongruenza | Riconciliazione adottata qui |
|---|---|---|
| 1 | **Tombola schedata due volte**: IT C35 (PARZIALE, 2–20+) e FE §2 (VERIFICATO, 2–30+); CI la rimanda ad altri | Vale **FE §2**, che è letta su fonte ed è quella citata dal motore. Restano parziali Smorfia e cartellone |
| 2 | **Scopone / Scopone scientifico**: Pagat chiama «scientifico» la forma a 10 carte, Wikipedia quella a 9+4 | Un solo gioco, «Scopone», con le due distribuzioni nominate per esteso. `games/catalog.js` dice «Scopone scientifico»: da allineare |
| 3 | **Saltacavallo / Cucù**: per CI §49 sono giochi diversi (Saltacavallo = sola sorte, carte scoperte, una sola guida); per FE §5.1 e Wikipedia sono sinonimi, e «il cavallo fa saltare» è una variante del Cucù | In fascia 1 entra il **Cucù** (CI §47) con il «cavallo che salta» come opzione. Il Saltacavallo di CI §49 resta in fascia 4 e il nome non si usa come sinonimo finché non è chiarito |
| 4 | **Fasce diverse per lo stesso gioco**: Dubito (CI 2, IT 1), Ramino (CI 3, IT 1), Dernier/Otto pazzo (CI 4, IT 1), Peppa/Hearts (CI 4, IT 2), Famiglie/Go Fish (CI 3, IT 2), Palace/Spacca il mazzo (IT 3, CI 4), Cucù (CI fascia 1, FE P1), Yacht (IT 1, FE P2) | Una voce sola per gioco. Vale la fascia **più prudente** quando manca la versione di riferimento (Dubito, Ramino, Otto pazzo → 2), la più alta quando la differenza è solo di priorità (Cucù → 1). Le forme italiane da fonte debole (Dernier, Peppa torinese, Spacca il mazzo) restano **profili da verificare** dentro la voce |
| 5 | **Fascia 1 troppo larga**: CI ne propone 9, IT 16, FE un pacchetto di 5 | 12 giochi: quelli italiani del pacchetto delle feste e le opzioni della scopa. Dama, Domino, Battaglia navale, Dadi bugiardi, Yacht, Klondike, Presidente, Otto pazzo scendono in fascia 2 (scelta di questo consolidamento, coerente con `07-roadmap.md`) |
| 6 | **Poker e Blackjack**: IT fascia 1 «condizionata»; PI rischio medio-alto e scaffale separato; `games/catalog.js` annuncia il Poker come «presto» | **Fascia 4** fino al parere legale e alla decisione n. 2. Il catalogo dell'hub va allineato |
| 7 | **Baccarà e Zecchinetta**: IT e CI li mettono in fascia 3 e 4; FE e PI dicono «non fare» | **Esclusi** (§5) |
| 8 | **Reversi**: IT lo dà per nome libero (VERIFICATO); PI trova un marchio UE in classe 28 | Vale PI, che ha interrogato il registro: fascia 4 |
| 9 | **Quattro in fila**: IT «da verificare, gioco commerciale del 1974»; PI §7 «libero con questo nome, rischio basso» | Il **nome** è libero, il **gioco** no finché non si decide: fascia 4 (PI §6.1: autore recente → fermarsi e chiedere) |
| 10 | **FreeCell**: IT fascia 2 dopo verifica del nome; PI «libero (probabile)» | Fascia 4 per lo stesso criterio (gioco d'autore del 1978); alternativa tradizionale Baker's Game |
| 11 | **Mexican Train**: IT «nessuna registrazione emersa»; PI trova una domanda USA pendente | Vale PI: fascia 4; due nomi alternativi proposti, nessuno scelto |
| 12 | **«Poker di dadi»**: FE e PI chiamano così la famiglia Yacht («a schede»); IT C21 è un altro gioco | Due voci distinte: «Yacht (poker di dadi a schede)» e «Poker di dadi» |
| 13 | **Tarocchino bolognese**: CI lo mette in fascia 3 «patrimonio» ma con regole non lette | Fascia 4 finché le regole non sono lette |
| 14 | **Trentuno**: CI §40 (40 carte, PARZIALE), IT A37 (52 carte, VERIFICATO a memoria), FE §5.2; Petrangola (CI §41) è la sola versione letta su Pagat | Una voce «Trentuno / Petrangola»; riferimento Petrangola |
| 15 | **Bestia**: CI VERIFICATO sulla versione a 5 carte (Pagat); FE PARZIALE su quella a 3 carte (Wikipedia) | Riferimento: 5 carte; 3 carte come variante da verificare |
| 16 | **Numero di giocatori**: Mercante 3+ / 4–20+ / 4–30+; Nomi-cose-città 2–10 / 2–20; Oca 2–8 / 2–6; Asino 2–20 / 3–8 / 2–8 | Riportati entrambi; il limite vero lo dirà la prova. `games/catalog.js` ha valori propri (Briscola «2, 3 o 4», Cucù «da 3 a 20») |
| 17 | **Regole che divergono**: Nomi-cose-città (20 punti alla risposta unica nella categoria solo in FE; lettera Z esclusa solo in FE); Dubito (valore più alto in CI, sequenza fissa in IT); Straccia camicia (asso-due-tre in CI, figure in IT inglese); Sette e mezzo «reale» | Non risolte qui: sono varianti da fissare sulla fonte e offrire come opzioni |
| 18 | **«Sbarazzino»** (FE §5.7) | Identificato solo per ipotesi con la Sbarazzina di CI §25 |
| 19 | **«VERIFICATO» con tre significati** | Distinti in V e V\* (§1) |
| 20 | **Inizio dello scaffale delle feste**: 1° dicembre (strategia) o 8 dicembre (FE) | Non risolto: decisione dell'utente |

Questo documento non modifica altri file: `games/catalog.js` e `03-strategia.md` restano come sono.
