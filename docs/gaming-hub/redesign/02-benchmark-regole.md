# 02 · Benchmark delle regole e delle configurazioni

Data: 04/12/2026. Autore: agente 1 della squadra del redesign (ricerca competitiva, parte C: regole e configurazioni).
Che cosa contiene: per ognuno degli 11 giochi giocabili, il confronto tra **come lo fa Tavolata oggi**
(`games/<id>/rules.js`) e **le regole e le opzioni più diffuse** nelle fonti e sulle piattaforme digitali.
Nessun file di codice è stato modificato: qui ci sono solo proposte, con il file, la riga e le prove da aggiungere.

Principio dell'utente: **il default è la variante più diffusa, le altre si scelgono**. Non si cambia la logica a caso.

Legenda delle marche:
- **[verificato]**: ho letto io il testo della pagina il 04/12/2026 (aperta o scaricata). In questa parte **non** ho
  giocato partite sulle piattaforme: le regole sono lette, non osservate in partita.
- **[da fonte]**: descrizione di uno store o fonte riportata da altri (un commento del codice, una ricerca interna) che
  non ho riletto io. Va presa con più cautela.
- Le durate e le difficoltà senza fonte sono **stime** e lo scrivo.

---

## 1. Fonti consultate

### 1.1 Regolamenti, enciclopedie e pagine di regole

| Sigla | Fonte | Indirizzo | Stato |
|---|---|---|---|
| PG-BR | pagat, Briscola | https://www.pagat.com/aceten/briscola.html | [verificato] |
| PG-SC | pagat, Scopa | https://www.pagat.com/fishing/scopa.html | [verificato] |
| PG-SN | pagat, Scopone | https://www.pagat.com/fishing/scopone.html | [verificato] |
| PG-TR | pagat, Tressette | https://www.pagat.com/tressette/tressette.html | [verificato] |
| PG-BU | pagat, Burraco | https://www.pagat.com/rummy/burraco.html | [verificato] |
| PG-40 | pagat, Scala 40 | https://www.pagat.com/rummy/scala40.html | [verificato] |
| PG-RB | pagat, Stealing Bundles (Rubamazzo) | https://www.pagat.com/fishing/bundle.html | [verificato] |
| PG-7M | pagat, Sette e mezzo | https://www.pagat.com/banking/sette_e_mezzo.html | [verificato] |
| PG-CU | pagat, Cuckoo (Cucù con le carte francesi) | https://www.pagat.com/cuckoo/cuckoo.html | [verificato] |
| WP-* | Wikipedia italiana: Briscola, Scopa (gioco), Scopone, Tressette, Burraco, Scala 40, Rubamazzetto, Tombola, Sette e mezzo, Mercante in fiera, Cucù (gioco di carte) | https://it.wikipedia.org/wiki/Briscola (e così via; letto il testo sorgente con `action=raw`) | [verificato] |
| PIU-BR | Briscola Più, regole | https://www.briscolapiu.it/regole-del-gioco-della-briscola | [verificato] |
| PIU-SC | Scopa Più, regole | https://www.scopapiu.it/regole-del-gioco-scopa | [verificato] |
| PIU-SN | Scopone Più, regole | https://www.scoponepiu.it/regole-del-gioco-scopone | [verificato] |
| PIU-TR | Tressette Più, regole | https://www.tressettepiu.it/regole-del-gioco-tressette | [verificato] |
| PIU-BU | Burraco Più, regole | https://www.burracopiu.it/regole-del-gioco-del-burraco | [verificato] |
| PIU-40 | Scala 40 Più, regole | https://www.scala40piu.it/regole-del-gioco-di-scala-40 | [verificato] |
| PIU-RB | Rubamazzo Più, regole («versione classica») | https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto | [verificato] |
| BGA-BR | Board Game Arena, aiuto Briscola | https://en.doc.boardgamearena.com/Gamehelpbriscola | [verificato] |
| BGA-SC | Board Game Arena, aiuto Scopa | https://en.doc.boardgamearena.com/Gamehelpscopa | [verificato] |
| FISCA | Federazione Italiana Scala 40, regolamento (artt. 1-9) | https://www.fisca.it/regolamento_scala.html | [verificato] |
| FIBUR | Codice di gara F.I.Bur., edizione in vigore dal 1° marzo 2019 (aggiornato al 15/05/2019), PDF | https://www.burraconetwork.com/file/fibur/upload_documenti/MVA4bGMxdFhcPjpcYHVHOzcoRV4I.pdf | [verificato] (testo estratto e letto) |
| FITAB | Codice di gara FITAB 2017 | citato in testa a `games/burraco/rules.js` | [da fonte] (non riletto da me) |
| BOL | Burraconline, regole | https://www.burraconline.com/en/how-to-play/ | [verificato] |
| STV | Studentville, Mercante in fiera | https://www.studentville.it/guide/mercante-in-fiera-regole-del-gioco/ | [verificato] |

Nota del 05/12/2026 (backlog 33 di `docs/gaming-hub/concorrenza/01-voce-degli-utenti.md` §6.1, schema P05): le fonti
**PIU-\*** (siti delle app «Più» di Spaghetti Interactive) e **STV** (Studentville) sono siti commerciali e non si
mostrano più ai giocatori nel blocco «Fonti» delle regole (`games/guide.js`). Restano qui, e nei commenti dei motori,
come riscontro delle scelte: dicono come gioca un'app molto usata, non che cosa dice la tradizione. Nelle regole
visibili restano Wikipedia, pagat, F.I.Bur. e F.I.S.C.A.; la prova `test/hub/fonti.test.mjs` controlla che nessuna
fonte visibile stia nell'elenco dei domini commerciali (anche BOL e le altre piattaforme di gioco).

### 1.2 Piattaforme controllate

| Piattaforma | Esito | Stato |
|---|---|---|
| PlayOK (playok.com/it e /en) | Nessun gioco di carte italiano in elenco; /it/briscola/, /it/scopa/, /it/burraco/, /it/scala40/, /it/tressette/, /it/scopone/ danno 404 | [verificato] |
| Sisal (pagine delle regole) | Non leggibili (errore 503, risposta vuota): **non citate** | non verificato |
| BGA, aiuto Tressette e Scopone | 404 | [verificato] |

### 1.3 App più valutate nell'App Store italiano (API di ricerca iTunes, 04/12/2026)

Tutte **[da fonte]**: descrizione dello store, numero di valutazioni del momento.

| Gioco | App (valutazioni) e indirizzo | Cosa dice sulle regole |
|---|---|---|
| Scopa | WhatWapp «Scopa: la Sfida» (91.759) https://apps.apple.com/it/app/id827784354 · EpochalStorm «Scopa Online» (53.181) https://apps.apple.com/it/app/id1461777990 · OutOfTheBit «La Scopa» (33.599) https://apps.apple.com/it/app/id376825329 · Scopa Più (8.927) https://apps.apple.com/it/app/id718081110 | WhatWapp: «Scopa a 2 o Scopone scientifico»; Scopa Più: 16 mazzi |
| Briscola | OutOfTheBit «La Briscola» (36.255) https://apps.apple.com/it/app/id395480192 · Briscola Dal Negro (12.633) https://apps.apple.com/it/app/id1047662252 · Briscola Più (7.313) https://apps.apple.com/it/app/id948623638 | mazzi regionali, francesi, spagnoli |
| Scopone | Scopone Più (7.771) https://apps.apple.com/it/app/id1085488832 | «variante a 4 giocatori e 10 carte» |
| Tressette | Tressette Più (13.721) https://apps.apple.com/it/app/id1085489362 · OutOfTheBit (10.272) https://apps.apple.com/it/app/id1010617486 · WhatWapp «Tressette Online» (67) https://apps.apple.com/it/app/id1441131710 · Gsoftware (79) https://apps.apple.com/it/app/id1599738176 | WhatWapp: «terminare una partita con 21 o 31 punti»; Gsoftware: partita singola o 31 |
| Burraco | WhatWapp «Burraco Italiano: la sfida» (74.021) https://apps.apple.com/it/app/id1019117289 · EpochalStorm «Burraco e Pinelle» (46.972) https://apps.apple.com/it/app/id467578551 · Burraco Più (5.320) https://apps.apple.com/it/app/id1282977975 | WhatWapp: «aperto o chiuso, gioco veloce o a 2005 punti», 2 o 4 giocatori |
| Scala 40 | Ferraioli «Scala 40 Online» (28.923) https://apps.apple.com/it/app/id650374866 · Megajogos (4.510) https://apps.apple.com/it/app/id1503209088 · Scala 40 Più (932) https://apps.apple.com/it/app/id1488633030 · WhatWapp «Scala 40: la sfida!» (178) https://apps.apple.com/it/app/id1067271144 | WhatWapp: regolamento FISCA, «partita veloce o a 101 punti», 2 o 4 giocatori |
| Rubamazzo | OutOfTheBit Rubamazzo (924) https://apps.apple.com/it/app/id980540614 · Rubamazzo Più (173) https://apps.apple.com/it/app/id1123583856 | OutOfTheBit: «Puoi giocare sommando le carte, o in modo più semplice solo associando il valore» |
| Tombola | Tombola Online (717) https://apps.apple.com/it/app/id1602110165 · «La Tombola!» (9) https://apps.apple.com/it/app/id1545819848 · MyTombola (90) https://apps.apple.com/it/app/id588330316 | «La Tombola!»: da una a tre cartelle, tombolino opzionale, smorfie, chi tiene il tabellone estrae |
| Sette e mezzo | Zavatta «Sette e Mezzo» (193) https://apps.apple.com/it/app/id6753985213 | tavoli da 2, 4 e 6; napoletane e romagnole; monete virtuali |
| Mercante | Capone «Il Mercante in Fiera» (18) https://apps.apple.com/it/app/id513765161 · Zavatta «Mercante in Fiera» (0) https://apps.apple.com/it/app/id6816105382 · «iMercanteInFiera» (0) https://apps.apple.com/it/app/id6826940253 | Capone: 6 carte premio; Zavatta: 5 premi; iMercante: due carte a testa, il resto in «scatole» al buio, 5 premi, mercato ogni dieci carte |
| Cucù | solo «iCucu» (6) https://apps.apple.com/it/app/id415488842 | nessuna app rilevante |

Nota: non esiste una piattaforma che offra tutti questi giochi insieme con regole scritte complete. I riferimenti
più completi sono pagat, Wikipedia, i siti «Più» (Spaghetti Interactive, una pagina di regole per gioco) e i
regolamenti federali (FISCA per la scala 40, FIBur e FITAB per il burraco).

---

## 2. Sintesi

### 2.1 Esito per gioco

| Gioco | Esito | Differenze principali | Proposte |
|---|---|---|---|
| Briscola | conforme nelle regole | si gioca una sola smazzata; tutte le fonti giocano **al meglio di 3 o 5** | P1-2 |
| Scopa | conforme | mancano re bello e napola (già scritti per lo scopone); manca la presa «con meno carte» di Più e BGA | P1-6, P2 |
| Scopone | conforme, default discusso | default 10 carte; per pagat, Wikipedia, Chitarrella e Scopone Più (regole) il classico è **9 a testa e 4 in tavola** | P1-4 |
| Tressette | conforme | 31 punti: le fonti si dividono tra 21 e 31; niente cappotto; per Più e Wikipedia (coppie tirate a sorte) esce chi ha il 4 di denari | P2 |
| Burraco | **default insolito** | premi «base» senza semipulito; per **FIBur 2019** il semipulito 150 è nel codice ordinario; penalità del pozzetto anche quando nessuno l'ha preso | **P0-1**, P1-1 |
| Scala 40 | conforme (FISCA) | mancano la chiusura in mano sotto i 40 (Wikipedia, Più), il rientro, le coppie in quattro | P2 |
| Rubamazzo | conforme alle fonti scritte | manca l'opzione **«si prende anche per somma»** (Rubamazzo Più «versione classica», app OutOfTheBit) | P1-3 |
| Tombola | conforme | il tabellone non gioca (Wikipedia è ambigua); niente decina | P2 |
| Sette e mezzo | conforme (pagat) | matta da sola: Wikipedia mezzo punto, qui da 1 a 7 (come pagat) | P2 |
| Mercante in rete | default discutibile | carte divise in parti uguali, l'asta resta piccola; per Studentville e iMercanteInFiera poche carte a testa e **quasi tutto all'asta** | P1-5, P2 |
| Cucù | conforme | varianti locali non fatte (ponte, bussata) | P2 |

**Errori di regola: nessuno trovato.** Una sola proposta P0: il default dei premi del burraco.

### 2.2 Mazzi per gioco (per chi disegna le carte)

| Gioco | Mazzo della tradizione | Le piattaforme fanno scegliere il mazzo? |
|---|---|---|
| Briscola, Scopa, Scopone, Tressette, Rubamazzo | 40 carte italiane, semi denari, coppe, spade, bastoni; nel Sud napoletane (lo Scopone nasce a Napoli: Chitarrella). Wikipedia e pagat ammettono anche il mazzo francese senza 8, 9, 10 | Sì, sempre. Scopa Più 16 mazzi; WhatWapp 11 regionali più francesi; OutOfTheBit 12 regionali più poker e spagnole; Dal Negro 16 regionali più francesi e spagnole [da fonte]. Le **napoletane sono sempre le prime** dell'elenco |
| Sette e mezzo | 40 carte italiane (o francesi senza 8, 9, 10: WP-7M, PG-7M) | Zavatta: napoletane e romagnole [da fonte] |
| Cucù | 40 carte italiane o francesi (WP). Esiste un mazzo dedicato di Campli (Abruzzo), ma è **un altro gioco** (WP, sezione Campli) | nessuna app rilevante |
| Burraco, Scala 40 | 2 mazzi francesi da 52 più 4 jolly = 108 carte (FIBur art. 1, FISCA, PG-BU, PG-40) | carte francesi; non si forza il mazzo italiano (vedi BRIEF) |
| Tombola | non è un mazzo: tabellone 1-90, cartelle 3×9 con 15 numeri, in serie da 6 | segnalini, «smorfie» (La Tombola!) [da fonte] |
| Mercante | due mazzi **identici** da 40 figure, dorsi di colore diverso (WP) | figure proprie di ogni app; da noi figure originali (`games/mercante-in-rete/figure.js`) |

### 2.3 Durata e difficoltà

Fonti: minuti di `games/catalog.js`; stime della ricerca interna (`docs/gaming-hub/ricerca/carte-italiane.md`, che
dichiara le durate «stime del ricercatore»); Wikipedia solo dove dà la durata.

| Gioco | Catalogo oggi | Ricerca interna (stima) | Altre fonti | Difficoltà (stima) | Nota |
|---|---|---|---|---|---|
| Briscola | 10 min | 5-10 min a smazzata; partita al meglio di 3 o 5 | — | bassa | al meglio di 3: circa 20-25 min |
| Scopa | 15 | 15-25 min (a 11) | — | bassa | |
| Scopone | 25 | 30-40 min | — | alta (memoria) | il catalogo forse è basso |
| Tressette | 25 | 20-40 min (a 21 o 31); in due 15-25 | WP: fortuna «bassa» | media-alta (segnali, memoria) | |
| Burraco | 40 | 15-20 min a smazzata; a 2005: 60-90 min | — | media | a 1005 servono di solito più smazzate: **40 min è ottimista** |
| Scala 40 | 30 | 10 min a smazzata; partita 45-90 min | — | media | a 101 con eliminazione: 30 min è ottimista |
| Rubamazzo | 10 | 5-10 min | — | bassa (per bambini) | |
| Tombola | 20 | 15-30 min a giro | WP: fortuna «totale» | nessuna | |
| Sette e mezzo | 15 | 1-2 min a mano | WP: durata «10 minuti», età 7+, fortuna «media» | bassa | 10 mani ≈ 15 min |
| Mercante | 30 | 20-40 min a giro | — | bassa | |
| Cucù | 15 | 15-30 min | — | bassa | |

Le durate del burraco e della scala 40 nel catalogo andrebbero riviste con prove a tempo (P2-14): non le ho misurate.

---

## 3. Gioco per gioco

### 3.1 Briscola

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | 2, 3, 4 (`rules.js` riga 43) | PG-BR: 2, 3, 4, 6 (5 = chiamata); WP: 2-6; BGA-BR: 2-5; PIU-BR: 2 o 4 | 2 e 4 | tenere; a 6 è P2 |
| Mazzo | 40; in tre si toglie un due, default coppe (`dueTolto`, riga 46) | WP: in tre «il 2 di coppe o fiori»; PG-BR: si toglie un 2 | 40 carte | tenere |
| Distribuzione | 3 a testa, briscola scoperta sotto il mazzo | PG-BR, WP, PIU-BR uguali | uguale | tenere |
| Chi comincia | posto 0, poi in ordine di gioco | PIU-BR e WP: alla destra del mazziere, senso antiorario | uguale (ordine dei posti) | tenere |
| Punteggio | A 11, 3 10, R 4, C 3, F 2; in 2 e a coppie vince chi supera 60, 60 pari è patta; in 3 vince chi ha più punti (05/12, `ricerca/dubbi-regole.md`) | PG-BR, WP, PIU-BR uguali | uguale | tenere |
| Traguardo | **una sola smazzata** | PG-BR: «played to the best of three or five games»; PIU-BR: «al meglio di 3 o 5 smazzate»; BGA-BR: vince chi vince 3 smazzate, con opzione durata breve o lunga; WP: «una singola partita o una serie», in Romagna 3 o 5 | al meglio di 3 o di 5 | **P1-2**: aggiungere l'opzione |
| Ultima mano in quattro | i compagni vedono le carte l'uno dell'altro (`carteDelCompagno`, default sì, riga 48) | PIU-BR: «i compagni si scambiano le carte per qualche istante»; WP: secondo gli usi, silenzio oppure scambio | uso diffuso, non universale | tenere |
| Varianti | — | PG-BR: 120 punti in due smazzate; WP: accusi (rari), «regola Bini», briscola a quattro carte; BGA-BR: scambio della briscola, modalità scoperta, bonus 91+ | — | P2 solo se richieste |
| Segnali tra compagni | nessuno | PG-BR: «most groups allow some communication»; WP: gesti | dal vivo sì | nessuna (al tavolo digitale c'è la voce) |

**Differenze**
- Traguardo a una smazzata: **opzione mancante richiesta spesso** (tre fonti indipendenti e BGA).

**Proposte**: P1-2 (sezione 4), P2-1 (briscola a 6).

**Mazzo**: 40 carte italiane; le app fanno scegliere tra 12-16 mazzi regionali più francesi e spagnoli [da fonte].

**Durata e difficoltà**: 10 minuti a smazzata; difficoltà bassa (stima).

**Regole in un minuto (come le fa Tavolata oggi)**
1. Si gioca con 40 carte: in due, in tre (si toglie il due di coppe) o in quattro a coppie, con il compagno di fronte.
2. Ognuno ha tre carte. La carta scoperta sotto il mazzo dice il seme di briscola: è l'ultima che si pesca.
3. A turno ognuno gioca una carta, senza obbligo di rispondere al seme.
4. Prende la briscola più alta; senza briscole, la carta più alta del seme giocato per primo (asso, tre, re, cavallo, fante, 7…2).
5. Chi prende pesca per primo e comincia la mano dopo.
6. Punti: asso 11, tre 10, re 4, cavallo 3, fante 2. In due e a coppie vince chi supera 60 punti; 60 a 60 è pari. In tre
   vince chi ha più punti. Si gioca una smazzata.
7. In quattro, a mazzo finito, i compagni vedono le carte l'uno dell'altro.

Varianti del salotto: in tre, quale due togliere; in quattro, vedere o no le carte del compagno all'ultima mano.

---

### 3.2 Scopa

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | 2, 3, 4 (in 4 a coppie), riga 140 | PIU-SC: «di solito 2 o 4»; WP: da 2 a 4; PG-SC: 2 o 4 (anche 6) | 2 e 4 | tenere |
| Distribuzione | 3 a testa, 4 in tavola; poi altre 3 | PG-SC, WP, PIU-SC uguali | uguale | tenere |
| Tre o quattro re in tavola | si ridanno le carte (`treRe`, default sì, riga 143) | PG-SC sì; WP sì (Farina) | sì | tenere |
| Presa | carta uguale, altrimenti somma; la carta uguale ha la precedenza; presa obbligatoria per la carta giocata | PG-SC uguale; PIU-SC: carta uguale obbligatoria | uguale | tenere |
| Tra più somme | scelta libera | PG-SC: «player chooses which set»; WP: scelta libera; PIU-SC: «obbligatorio prendere la combinazione che ha il minor numero di carte»; BGA-SC: regola del minor numero di carte, con opzione | divise | P2-2: opzione |
| Punti | carte, denari, settebello, primiera, scope; in parità nessuno | PG-SC, WP, PIU-SC uguali | uguale | tenere |
| Traguardo | 11, 16, 21 (default 11, riga 142) | PG-SC: 11, per accordo 16 o 21, 31-41 con le varianti; PIU-SC: «di solito 11», anche 16 o 21; BGA-SC: 11, 16, 21, 31; WP: 11 in due, 16 in tre, 21 a squadre (Farina) | 11 | tenere; P2-3: 31 e default per numero di giocatori da valutare |
| Varianti | nessuna | PG-SC: re bello, napola, scopa d'assi; PIU-SC: re bello, napola, scopa a 15, scopa d'assi; BGA-SC: dieci varianti (napola, re bello, scopa a 15, scopa d'assi, cirulla…) | re bello e napola | **P1-6**: re bello e napola come opzioni (codice già nello scopone) |

**Differenze**
- Re bello e napola: **opzioni mancanti richieste spesso** (PG-SC, PIU-SC, BGA-SC, WP). Sono già scritte in
  `games/scopone/rules.js` (opzioni righe 127-128).
- Presa con meno carte: **opzione mancante** (PIU-SC, BGA-SC); default libero come pagat e Wikipedia.
- Traguardo secondo i giocatori (WP/Farina): **scelta nostra dove le fonti divergono**; le piattaforme usano 11.

**Proposte**: P1-6, P2-2, P2-3.

**Mazzo**: 40 italiane, napoletane per prime; WhatWapp 11 regionali più francesi, Scopa Più 16 mazzi [da fonte].

**Durata e difficoltà**: 15-25 minuti a 11; bassa (stima).

**Regole in un minuto**
1. 40 carte, in due, in tre ognuno per sé o in quattro a coppie. Tre carte a testa e quattro scoperte in tavola.
2. Al tuo turno giochi una carta: prende la carta di pari valore (fante 8, cavallo 9, re 10) oppure carte che sommate fanno il suo valore. Se può prendere, deve prendere.
3. Se in tavola c'è la carta uguale si prende quella, non la somma. Tra somme diverse scegli tu.
4. Se svuoti la tavola fai scopa: 1 punto, ma non con l'ultima carta. Le carte rimaste vanno a chi ha preso per ultimo.
5. A fine smazzata: un punto per le carte, i denari, il settebello e la primiera; in parità il punto non va a nessuno.
6. Vince chi arriva a 11 con più punti degli altri; se sono pari si gioca un'altra smazzata.
7. Se all'inizio ci sono tre o quattro re in tavola, si ridanno le carte.

Varianti del salotto: si gioca a 16 o a 21; molti contano anche il re bello e la napola (oggi non disponibili).

---

### 3.3 Scopone

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | 4 a coppie | tutte | 4 | tenere |
| Carte a testa | **10, tavola vuota** (default, riga 125); variante 9 + 4 in tavola | PG-SN: forma principale 9 + 4, il 10 è «10-card Scopone (Scopone Scientifico)»; WP: 9 + 4 è la forma «più antica» e si chiama scientifico, 10 carte variante; PIU-SN: «classico» 9 + 4, «scientifico» 10; Chitarrella (regola 8): 9 + 4; app Scopone Più: «variante a 4 giocatori e 10 carte» [da fonte]; BGA-SC: entrambe | nelle regole scritte 9 + 4; nelle app il 10 è molto presente | **P1-4**: da decidere |
| Presa e scope | come la scopa; presa obbligatoria; niente scopa con l'ultima carta | Chitarrella 11 e 15, PG-SN | uguale | tenere |
| Punti | carte (21 almeno), denari (6 almeno), settebello, primiera, scope | WP, PIU-SN, PG-SN uguali | uguale | tenere |
| Traguardo | 11 (riga 126) | PG-SN: 11, 21 «con le varianti»; Chitarrella 24: 11; BGA-SC: 21; WP: 21 solo nella variante a cinque | 11 | tenere |
| Varianti | re bello, napola, napoleone (spente), tre re (con 9 carte) | PG-SN, WP, PIU-SN (anche «scopone con ori») | spente | tenere; P2-4: scopone con ori |
| Prese coperte | la vista non dà il numero di carte prese | scelta della ricerca interna («la memoria è il gioco») | — | tenere |

**Differenze**
- Default a 10 carte: **default insolito rispetto ai regolamenti** (pagat, Wikipedia, Chitarrella e le regole di
  Scopone Più descrivono il 9 + 4 come forma classica). Le app però spingono il 10 («scopone scientifico» di WhatWapp e
  Scopone Più). I nomi sono discordi: Wikipedia chiama «scientifico» il 9 + 4, pagat e Più il 10.

**Proposte**: P1-4, P2-4.

**Mazzo**: 40 italiane; per tradizione napoletane (il Chitarrella è napoletano).

**Durata e difficoltà**: 30-40 minuti (stima); alta (memoria e convenzioni).

**Regole in un minuto**
1. Quattro giocatori a coppie fisse, il compagno di fronte.
2. Si danno 10 carte a testa e la tavola resta vuota.
3. Si prende come nella scopa: la carta uguale, altrimenti la somma. La carta uguale ha la precedenza e la presa è obbligatoria.
4. Chi svuota la tavola fa scopa (1 punto), ma non con l'ultima carta. Le carte rimaste vanno a chi ha preso per ultimo.
5. Punti: carte, denari, settebello, primiera e scope. Le prese restano coperte: conta la memoria.
6. Vince la coppia che arriva a 11 con più punti; in parità si gioca ancora.

Varianti del salotto: 9 carte e 4 in tavola; re bello, napola, napoleone; 16 o 21 punti.

---

### 3.4 Tressette

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | 2 (con il monte) o 4 a coppie (riga 197) | WP: 2 o 4; PIU-TR: in quattro a coppie, in due a pizzico; PG-TR: 4 | 4 a coppie | tenere |
| Chi comincia | chi segue il mazziere | PG-TR: «the player to dealer's right leads first»; WP: chi ha il 4 di denari se le coppie si tirano a sorte con il 4 e il 5 di denari, altrimenti chi segue il mazziere; PIU-TR: «inizia quello che ha il 4 di denari» | divise | tenere; P2-5: opzione «esce chi ha il 4 di denari» |
| Gioco | obbligo di seme, niente briscola, forza 3-2-A-R-C-F-7-6-5-4 | tutte uguali | uguale | tenere |
| Punti | 11 a smazzata, in terzi | PG-TR, WP, PIU-TR uguali | uguale | tenere |
| Traguardo | 31 (riga 199; valori 21, 31, 41) | PG-TR: 21; WP: «di solito 21, 31 oppure 41» e un paragrafo sul perché si vince a 31; PIU-TR: «di solito 11, 21 o 31»; WhatWapp: 21 o 31; Gsoftware: partita singola o 31 [da fonte] | 21 e 31 alla pari | tenere 31; P2-6: aggiungere 11 |
| Accuse | obbligatorie, le segna il tavolo (riga 200) | PG-TR: nella regola base, alla prima presa; WP: obbligatorie o facoltative secondo la regione; PIU-TR: «un modo molto diffuso», solo alla prima mano; OutOfTheBit «con le Accuse» [da fonte] | con accuse | tenere |
| Segnali | busso, striscio, volo; solo chi esce; anche alla prima presa (riga 201) | PG-TR e WP: busso, striscio, volo; PIU-TR: «solo dalla seconda mano in poi e solo chi lancia la prima carta»; WP: in due niente busso | con segnali | tenere; P2-7: «dalla seconda mano» come opzione |
| Cappotto | non c'è | PG-TR: chi fa tutte le prese vince due partite; PIU-TR: cappotto = tutti gli 11 punti, chi lo subisce perde le accuse; WP: 17 punti (senza fonte) | c'è, ma con valori diversi | P2-8: da verificare |
| Chiamarsi fuori | no | WP, PG-TR: si può fermare il gioco e dichiarare di aver raggiunto il traguardo | uso diffuso | P2-8 |

**Differenze**
- Traguardo: **scelta nostra dove le fonti divergono** (31 ha una motivazione in Wikipedia; 21 è in pagat).
- Primo di mano con il 4 di denari: **scelta nostra**; da noi le coppie le decide il tavolo, quindi la regola di
  Wikipedia porta a «chi segue il mazziere». Più usa il 4 di denari sempre.
- Segnali alla prima presa: **scelta nostra dove le fonti divergono** (Più li vieta alla prima mano).
- Cappotto: **opzione mancante**, ma le fonti non concordano sul valore.

**Proposte**: P2-5, P2-6, P2-7, P2-8.

**Mazzo**: 40 italiane, napoletane per tradizione; in Piemonte anche le piemontesi da 36 (WP). WhatWapp offre 9
regionali più francesi [da fonte].

**Durata e difficoltà**: 20-40 minuti in quattro (stima); media-alta.

**Regole in un minuto**
1. 40 carte. In quattro a coppie fisse, 10 carte a testa; in due, 10 a testa e un monte da cui si pesca dopo ogni presa.
2. Comincia chi segue il mazziere. Si risponde al seme; chi non ce l'ha gioca quello che vuole ma non prende.
3. Non c'è briscola: prende la carta più alta del seme giocato per primo. Ordine: 3, 2, asso, re, cavallo, fante, 7, 6, 5, 4.
4. Punti: asso 1; tre, due e figure un terzo; l'ultima presa 1 punto. Fanno 11 a smazzata.
5. Accuse alla prima presa, segnate dal tavolo: tre assi, tre due o tre tre (3 punti; tutti e quattro 4 punti) e la napoletana (asso, due e tre dello stesso seme, 3 punti).
6. In quattro chi esce può dire «busso», «striscio» o «volo».
7. Vince chi arriva a 31.

Varianti del salotto: 21 o 41 punti; accuse facoltative o niente accuse; senza striscio o senza segnali.

---

### 3.5 Burraco

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | 2 o 4 a coppie (riga 455) | PG-BU: «usual game is four players in fixed partnerships»; PIU-BU: 2, 4, 6 a coppie, 2, 3, 5 senza coppie; WhatWapp: 2 o 4 [da fonte]; WP: 2-5 | 4 a coppie, poi 2 | tenere; P2-9: 3 giocatori |
| Mazzo e distribuzione | 108 carte, 11 a testa, 2 pozzetti da 11 | FIBUR art. 1, PG-BU, WP, PIU-BU | uguale | tenere |
| Turno | pesca o raccoglie tutto il monte, cala, attacca, scarta | FIBUR, PG-BU, PIU-BU | uguale | tenere |
| Monte di una carta | non si scarta subito la carta raccolta, salvo la gemella | FIBUR art. 9 [verificato], PG-BU | uguale | tenere |
| Burraco pulito e sporco | 200 e 100 | FIBUR art. 13 e 18; PG-BU; PIU-BU; BOL | uguale | tenere |
| **Semipulito** | **spento** (`premi` default `'base'`, riga 458) | **FIBUR art. 13 e 18: semipulito 150 nel codice ordinario** [verificato]; PIU-BU: 150 nell'elenco dei punti standard [verificato]; WP: «la più diffusa [tipologia aggiuntiva] è il Burraco semipulito, ammesso nel codice di gara ordinario della F.I.Bur.» [verificato]; FITAB: anche lui lo conta, secondo il commento del codice [da fonte]; PG-BU: «Some play» (variante); BOL: assente | **con il semipulito** | **P0-1**: default `'semipulito'` |
| Definizione del semipulito | scala: almeno 7 naturali di fila più la matta (`info.longest >= 7`, riga 202); gruppo: 7 naturali più la matta | FIBUR art. 13: «la sequenza comprende una matta che preceda o segua almeno sette carte; la combinazione è composta da almeno 8 carte compresa la matta» | uguale | tenere (coincide) |
| Valore della pinella | 20 | FIBUR art. 1: 20 [verificato]; FITAB art. 1: 5 (secondo il commento, riga 55) | 20 | tenere; aggiornare il commento |
| Pozzetto non preso | −100 a chi non l'ha preso, **anche se nessuno dei due l'ha preso** (riga 420) | **FIBUR art. 18: «Se entrambe le linee non hanno preso il pozzo, questo non sarà conteggiato»** [verificato]; PG-BU: −100 sempre; PIU-BU: −100 | FIBur (federazione più diffusa per WP) | **P1-1** |
| Chiusura | serve il pozzetto e un burraco; scarto finale non matta; non al primo giro; +100 | FIBUR art. 14 e 17; BOL; PIU-BU | uguale | tenere |
| Traguardo | 1005 (riga 457; anche 505, 1505, 2005, una mano) | WP: «505, 1005 e, nelle partite più lunghe, 2005»; PIU-BU: 505, 1005 o 2005; WhatWapp: veloce o 2005 [da fonte]; PG-BU: «more than 2000»; BOL: numero di mani, 505/1005/2005 tradizionali; FIBUR: i tornei si giocano a smazzate e victory points | 1005 o 2005 | tenere 1005 (durata) |

**Differenze**
- Semipulito spento: **default insolito**. Il codice FIBur in vigore e Burraco Più lo contano nel punteggio normale;
  Wikipedia lo dà come aggiunta più diffusa e presente nei codici di quasi tutte le federazioni.
- Pozzetto non preso da nessuno: **scelta nostra dove le fonti divergono** (FIBur contro pagat).
- Commenti superati: riga 9 «Il codice di gara FIBUR NON si trova in rete» e riga 61: oggi il PDF ufficiale si trova
  (sezione 1.1).

**Proposte**: P0-1, P1-1, P2-9, P2-15 (commenti).

**Mazzo**: due mazzi francesi da 52 più 4 jolly (108). Nessuna piattaforma usa carte italiane per il burraco.

**Durata e difficoltà**: 15-20 minuti a smazzata; a 1005 di solito 45-90 minuti (stima); media.

**Regole in un minuto (default di oggi)**
1. In due, oppure in quattro a coppie; 108 carte (due mazzi francesi e 4 jolly). 11 carte a testa e due pozzetti da 11.
2. Al tuo turno peschi una carta dal tallone oppure raccogli tutto il monte degli scarti; poi cali o attacchi; alla fine scarti una carta.
3. Si calano scale dello stesso seme o gruppi dello stesso valore, da 3 carte in su, con al massimo una matta (jolly o 2).
4. Chi finisce le carte prende il pozzetto (uno per coppia).
5. Un gioco di 7 carte o più è un burraco: pulito 200 punti, sporco 100.
6. Per chiudere servono il pozzetto e almeno un burraco; si chiude scartando l'ultima carta, che non può essere una matta (+100).
7. Si contano carte calate e premi, meno le carte in mano e 100 per chi non ha preso il pozzetto. Vince chi arriva a 1005.

Varianti del salotto: semipulito 150 (oggi spento, ma è la regola federale), super burraco e burraco reale; 505, 1505,
2005 o una mano sola.

---

### 3.6 Scala 40

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | da 2 a 6, ognuno per sé (riga 403) | PG-40, WP, PIU-40: da 2 a 6; WhatWapp: 2 o 4; Scala 40 Più (app): fino a 4 [da fonte]; FISCA non lo dice | da 2 a 6 | tenere |
| Mazzo e distribuzione | 108 carte, 13 a testa | FISCA art. 2.1, PG-40, WP, PIU-40 | uguale | tenere |
| Apertura | 40 punti | FISCA art. 4.1, tutte | uguale | tenere |
| Pozzo | solo dopo l'apertura, da usare subito | FISCA art. 5.4, PG-40, PIU-40, WP | uguale | tenere |
| Scarto che si attacca | vietato (salvo in due o per chiudere) | FISCA art. 5.4, PIU-40 | uguale | tenere |
| Chiusura | sempre con 40 punti; non al primo giro | FISCA art. 6.5; **WP e PIU-40: «chiusura in mano» anche sotto i 40** | divise | P2-10: opzione |
| Punti e uscita | jolly 25, asso 11, figure 10; fuori a 101 (riga 405; anche 201 e una mano) | FISCA art. 7 e 8 («di norma» 101); WhatWapp: «partita veloce o a 101 punti»; PIU-40: 101 o 201; WP: 101/201 | 101 | tenere |
| Varianti | apertura con lo scarto, chiusura in mano doppia, apertura senza jolly, 100 a chi non apre (tutte spente) | FISCA art. 9 a-c; PG-40; WP | spente | tenere |
| Varianti non fatte | rientro, 151, coppie in quattro | PG-40: rientro, 151; Ferraioli: rientro con penalità [da fonte]; WP e PIU-40: coppie in quattro | — | P2-11 |

**Differenze**
- Chiusura in mano sotto i 40: **opzione mancante** (Wikipedia, Scala 40 Più); il default FISCA resta giusto.
- Rientro e coppie in quattro: **opzioni mancanti** citate da 2-3 fonti.

**Proposte**: P2-10, P2-11.

**Mazzo**: due mazzi francesi più 4 jolly.

**Durata e difficoltà**: 10 minuti a smazzata, 45-90 a partita (stima); media.

**Regole in un minuto**
1. Da 2 a 6, ognuno per sé; 108 carte, 13 a testa.
2. Al tuo turno peschi dal tallone; se hai già aperto puoi prendere l'ultimo scarto, ma devi usarlo subito. Poi cali e scarti.
3. Giochi: scale dello stesso seme da 3 carte, oppure 3 o 4 carte dello stesso valore e di semi diversi; un jolly al massimo per gioco.
4. La prima volta devi calare giochi che valgono almeno 40 punti. Dopo puoi attaccare ai giochi di tutti e prendere i jolly sostituendoli con la carta vera.
5. Non puoi scartare una carta che si attacca, salvo per chiudere. Chi scarta l'ultima carta chiude (non al primo giro).
6. Gli altri contano le carte in mano (jolly 25, asso 11, figure 10): chi arriva a 101 è fuori. Vince l'ultimo rimasto.

Varianti del salotto: 201 o una mano sola; apertura con lo scarto; chiusura in mano doppia; apertura senza jolly;
100 punti a chi non ha aperto.

---

### 3.7 Rubamazzo

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | da 2 a 4 | WP: «spesso solo da 2 persone, ma si può giocare anche in 3 e in 4»; PG-RB: 2, 3 o 4; PIU-RB: «di solito in due… fino a 10» | 2 | tenere; P2-12: più giocatori da verificare |
| Distribuzione | 3 a testa, 4 in tavola | WP, PIU-RB: 3 + 4; PG-RB: 4 a testa nel gioco a 52 | 3 + 4 | tenere |
| Presa | **solo la carta di pari valore**, obbligatoria | WP: «esclusivamente una carta dello stesso valore»; PG-RB: rank uguale; **PIU-RB («versione classica»): anche per somma, come la scopa, con la carta uguale obbligatoria**; OutOfTheBit: somma o solo valore [da fonte] | carta uguale nelle regole scritte; somma offerta da due app | **P1-3**: opzione «anche per somma» |
| Più carte uguali | se ne prende una (`prendeTutte` false, riga 83) | WP: una a scelta; PG-RB: tutte | una | tenere |
| Rubare | facoltativo, con la carta uguale alla cima del mazzetto | WP, PG-RB, PIU-RB | uguale | tenere |
| Fine | carte rimaste a chi ha preso per ultimo; vince chi ha più carte | WP, PG-RB, PIU-RB | uguale | tenere |
| Varianti | — | WP: «asso piglia tutto» (segnala il problema dell'ultima mano) | — | P2-12 |

**Differenze**
- Presa per somma: **opzione mancante richiesta spesso**. Il commento di `rules.js` (righe 16-18 e 37) dice che la
  variante «non ha una fonte»: oggi le fonti ci sono (Rubamazzo Più, OutOfTheBit).

**Proposte**: P1-3, P2-12.

**Mazzo**: 40 italiane; PIU-RB cita romagnole, piacentine o napoletane; OutOfTheBit offre 12 regionali più poker e
spagnole [da fonte].

**Durata e difficoltà**: 5-10 minuti; bassa, adatto ai bambini (stima).

**Regole in un minuto**
1. Da 2 a 4, ognuno per sé. Tre carte a testa e quattro scoperte in tavola.
2. Giochi una carta: se in tavola c'è una carta di pari valore la prendi, ed è obbligatorio. Non si prende per somma.
3. Le prese formano il tuo mazzetto, con la carta giocata scoperta in cima.
4. Se la tua carta è uguale alla cima del mazzetto di un avversario, puoi rubargli tutto il mazzetto.
5. Finite le carte se ne danno altre tre. Alla fine le carte rimaste vanno a chi ha preso per ultimo.
6. Vince chi ha più carte.

Varianti del salotto: con più carte uguali in tavola si prendono tutte; in molte case si prende anche per somma (oggi
non disponibile).

---

### 3.8 Tombola

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | da 2 a 30 (riga 89) | WP: da 2 a illimitati | molti | tenere |
| Cartelle | 2 a testa (riga 92; 1, 2, 3, 4, 6) | «La Tombola!»: da una a tre [da fonte]; WP: numero variabile | 1-3 | tenere |
| Premi | ambo, terno, quaterna, cinquina, tombola; divisi se fatti con lo stesso numero | WP; «La Tombola!» [da fonte] | uguale | tenere |
| Tombolino | opzione, spento (riga 94) | «La Tombola!»: opzionale [da fonte] | facoltativo | tenere |
| Stessa riga | più premi sulla stessa riga ammessi | WP: il divieto «non trova riscontro nelle regole ufficiali» | ammessi | tenere |
| Banco e tabellone | il banco estrae e ha le sue cartelle; il tabellone non gioca | WP: chi tiene il tabellone «versa l'importo relativo alle sei cartelle virtuali»; nello stesso testo: «Il banco non può vincere con la cartella dei numeri» | ambiguo | P2-13: opzione «il tabellone gioca», da verificare |
| Decina | no | WP: «decina o rampazzo» tra i premi | raro | P2-13 |

**Differenze**: solo **opzioni mancanti** poco richieste (tabellone che gioca, decina).

**Proposte**: P2-13.

**Mazzo**: tabellone 1-90 e cartelle 3×9 in serie da sei.

**Durata e difficoltà**: 15-30 minuti a giro (stima); nessuna abilità (WP: fortuna «totale»).

**Regole in un minuto**
1. Da 2 a 30 giocatori; ognuno ha due cartelle da 15 numeri su tre righe.
2. Chi tiene il banco (il capotavola, che ha anche lui le cartelle) estrae i numeri da 1 a 90; gli altri li segnano.
3. Premi, in ordine: ambo, terno, quaterna e cinquina (numeri sulla stessa riga), poi tombola (tutta la cartella).
4. Ogni premio va al primo che lo fa; se lo fanno in più con lo stesso numero, lo dividono.
5. Il tabellone serve solo a vedere i numeri usciti: non gioca.

Varianti del salotto: da una a sei cartelle; dopo la tombola si continua per il tombolino.

---

### 3.9 Sette e mezzo

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | da 2 a 12 | WP: 2-12, ideale 4-6; PG-7M: limitato solo dal mazzo; Zavatta: tavoli da 2, 4 e 6 [da fonte] | 4-6 | tenere |
| Valori | asso 1, 2-7, figure mezzo punto | PG-7M, WP | uguale | tenere |
| Matta | re di denari; da sola vale da 1 a 7 (`mattaDaSola`, default «da 1 a 7») | PG-7M: a scelta «one half or any whole number value from 1 to 7»; WP: «da sola assume il valore di mezzo punto» | divise | tenere; P2-16: da verificare |
| Turno | carta coperta, poi carte scoperte; chi sballa paga subito | PG-7M, WP | uguale | tenere |
| Parità | vince il banco (`pari`) | PG-7M: «the dealer wins all ties»; WP: il banco incassa da chi ha «inferiore o uguale» | banco | tenere |
| Reale | sette e figura qualsiasi, doppio, dà il banco | PG-7M: un sette e una figura; WP: dello stesso seme | divise | tenere (c'è l'opzione) |
| Posta | 1 moneta virtuale fissa a mano | PG-7M e WP: posta libera tra minimo e massimo | — | **adattamento del progetto** (mai denaro): tenere |
| Fine | 10 mani (o 20, o a oltranza) | WP: il banco passa a mazzo finito; partita a oltranza | — | tenere |
| Varianti non fatte | coppia di sette, 3 o 4 «bruciabile», asso a mezzo punto | PG-7M; WP | — | P2-16 |

**Differenze**: la matta da sola segue pagat contro Wikipedia (**scelta nostra dove le fonti divergono**); il resto è
conforme. La posta fissa è una decisione dell'utente, non una differenza di regola.

Nota: il commento in testa a `games/catalog.js` (righe 1-2) dice che Sette e mezzo «resta 'presto'», ma la riga 19
ha `stato: 'gioca'`. Commento superato (P2-15).

**Proposte**: P2-15, P2-16.

**Mazzo**: 40 italiane (o francesi senza 8, 9, 10). Zavatta: napoletane e romagnole [da fonte].

**Durata e difficoltà**: WP: «10 minuti»; 1-2 minuti a mano (stima); bassa.

**Regole in un minuto**
1. Da 2 a 12 giocatori; uno tiene il banco e ognuno gioca contro di lui.
2. Asso 1 punto, dal 2 al 7 il loro numero, figure mezzo punto. Il re di denari è la matta: vale quanto ti conviene.
3. Ognuno riceve una carta coperta e mette 1 moneta virtuale (senza alcun valore).
4. A turno chiedi carta (arriva scoperta) o stai. Se superi sette e mezzo sballi e perdi la moneta.
5. Il banco gioca per ultimo. Se sballa paga tutti; se no incassa da chi ha uguale o meno e paga chi ha di più.
6. Sette e mezzo con due carte (un sette e una figura) è «reale»: vale doppio e prende il banco.
7. Si giocano 10 mani; vince chi ha più monete.

Varianti del salotto: a parità rimborso invece del banco che vince; reale solo dello stesso seme; matta da sola
mezzo punto.

---

### 3.10 Mercante in rete

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | da 3 a 20 (riga 99) | WP: «un numero qualsiasi»; ricerca interna: 4-30 | molti | tenere |
| Mazzi | due mazzi identici da 40 figure, dorsi diversi | WP; Capone [da fonte] | uguale | tenere |
| Carte a testa | **in parti uguali, il più possibile**; una in meno se non avanza niente per l'asta (`cardsEach`, riga 61; in 4: 9 a testa e 4 all'asta) | **STV: il mercante dà a ognuno da 1 a 3 carte e «3/4 del mazzo» restano per l'asta** [verificato]; **iMercanteInFiera: due carte a testa, il resto all'asta in «scatole» al buio** [da fonte]; Capone: il mazzo «è diviso fra il mercante e i giocatori» [da fonte]; WP: non lo dice | **poche carte a testa, quasi tutto all'asta** | **P1-5** |
| Asta | lotti da 1 a 3 carte, visibili; rilanci 1, 2, 5 | WP: «una o più carte alla volta», anche **al buio**; STV: prezzo minimo e vendite al buio; iMercante: scatole al buio | si vende anche al buio | P2-17 |
| Carte premio | 3 (riga 104; anche 4 e 5) | WP: «da 3 a 6 … in base al numero di partecipanti»; STV: da 3 a 6; Capone: 6; Zavatta e iMercante: 5 [da fonte] | 5-6 nelle app; dipende dai giocatori | P2-18 |
| Riparto del montepremi | 1 : 2 : 3 (scelta nostra) | WP: «un primo premio più importante e gli altri via via inferiori»; STV: scoperta «dal più basso al più alto» | crescente | tenere |
| Compravendite | vendita di una carta a un prezzo fisso | WP: baratti e compravendite durante la scoperta; STV: aste lampo e baratti; iMercante: mercato ogni dieci carte | sì | tenere; baratto P2-17 |
| Variante | — | WP: «Premio Esposito» (una carta coperta senza premio scoperta per ultima) | — | P2-17 |

**Differenze**
- Carte a testa: oggi l'asta è piccola (4 carte su 40 in quattro giocatori). Per Studentville e per l'app più
  recente l'asta è il cuore del gioco. Il commento alla riga 23 dice «nessuna fonte lo dice»: oggi ce ne sono due.
  **Default discutibile**, da decidere (le fonti sono poche e non ufficiali).
- Numero di premi secondo i giocatori: **scelta nostra dove le fonti tacciono sulla tabella**.

**Proposte**: P1-5, P2-17, P2-18.

**Mazzo**: due mazzi da 40 figure; le nostre figure sono originali.

**Durata e difficoltà**: 20-40 minuti a giro (stima); bassa.

**Regole in un minuto**
1. Da 3 a 20 giocatori; due mazzi uguali di 40 figure. Ognuno versa 5 monete virtuali (senza alcun valore) e riceve lo stesso numero di carte, che tiene scoperte.
2. Le carte avanzate si vendono all'asta in lotti da 1 a 3; si rilancia di 1, 2 o 5 monete. Il ricavato va nel montepremi.
3. Dal secondo mazzo si mettono da parte, coperte, 3 carte premio.
4. Il mercante scopre una alla volta le altre carte: chi ha la figura uguale la perde.
5. Durante la scoperta si possono vendere le proprie carte agli altri.
6. Alla fine si scoprono le carte premio, dalla più piccola alla più ricca: chi ha la gemella prende il premio (una, due o tre parti del montepremi).

Varianti del salotto: 4 o 5 premi; tutte le carte distribuite, senza asta.

---

### 3.11 Cucù

| Aspetto | Tavolata oggi | Fonti | Più diffuso | Proposta |
|---|---|---|---|---|
| Giocatori | da 3 a 20 (riga 117) | WP: «da 2 a 20», oltre con più mazzi; PG-CU: 3 o più | molti | tenere |
| Carte | una coperta a testa; asso la più bassa, re la più alta | WP, PG-CU | uguale | tenere |
| Turno | tieni o scambi con il successivo; il re blocca («cucù») | WP, PG-CU | uguale | tenere |
| Mazziere | per ultimo; tiene o prende dal mazzo; se pesca un re tiene la sua; non guarda la sua carta finché non tocca a lui | WP («ferma restando la clausola del cucù»; non guarda la carta); PG-CU (re pescato: tiene la sua) | uguale | tenere |
| Fine della mano | la carta più bassa perde una vita; in parità tutti i più bassi | WP, PG-CU | uguale | tenere |
| Vite | 3 (riga 119; anche 5) | PG-CU: «say 3»; varianti USA 4; WP: si stabilisce prima | 3 | tenere |
| Parità finale | si rigioca (`ultimaParita`) | PG-CU: cinque soluzioni, tra cui questa; WP non lo dice | — | tenere |
| Varianti | re del mazziere, asso di denari, re (dieci) di denari: spente | WP, «Situazioni limite e varianti» | spente | tenere |
| Varianti non fatte | ponte o saltacavallo, bussata, morto, Mamone | WP | — | P2-19 (ponte) |

**Differenze**: nessuna di sostanza. Conforme a Wikipedia e a pagat.

**Proposte**: P2-19.

**Mazzo**: 40 italiane o francesi. Il mazzo dedicato di Campli serve a un gioco diverso (WP).

**Durata e difficoltà**: 15-30 minuti (stima); bassa.

**Regole in un minuto**
1. Da 3 a 20 giocatori, mazzo da 40; una carta coperta a testa e tre vite.
2. A turno tieni la tua carta o la scambi con chi viene dopo di te. Chi ha un re dice «cucù» e non scambia.
3. Il mazziere gioca per ultimo: tiene la sua carta o ne prende una dal mazzo (se è un re, tiene la sua).
4. Si scoprono tutte le carte: chi ha la più bassa perde una vita; se sono più d'uno, la perdono tutti.
5. Chi resta senza vite esce; vince l'ultimo rimasto.
6. Se tutti quelli rimasti perderebbero l'ultima vita insieme, si rigioca la mano.

Varianti del salotto: 5 vite; il re del mazziere chiude la mano; l'asso di denari toglie due vite; il re di denari
regala una vita.

---

## 4. Proposte di cambiamento al codice, in ordine di priorità

Nessuna è stata fatta. Ogni proposta cambia un default o aggiunge un'opzione: le regole che oggi funzionano restano.
Dopo ogni cambiamento: `npm test`, e le schede delle regole del gioco (testi dell'hub) vanno allineate al nuovo default.

### P0 · subito

| ID | Gioco | Cambiamento | Tipo | Fonti | File e righe | Prove da aggiungere o cambiare in `test/games/<id>.test.mjs` |
|---|---|---|---|---|---|---|
| P0-1 | Burraco | Default dei premi da `'base'` a `'semipulito'` (pulito 200, semipulito 150, sporco 100). Aggiornare i commenti: riga 9 (il codice FIBur ora si trova), righe 36-40 (semipulito nel codice ordinario FIBur, non solo variante), riga 55 (FIBur dà 20 alla pinella, come le altre fonti), riga 61 | default insolito | FIBUR art. 13 e 18 [verificato]; PIU-BU [verificato]; WP [verificato]; FITAB [da fonte] | `games/burraco/rules.js` riga 458 (`premi.default`) e `names` riga 459; commenti righe 9, 36-40, 55, 61 | burraco: cambiare riga 428 (`resolveOptions(burraco, {})` deve dare `premi: 'semipulito'`); nuova prova «default: scala di 7 naturali più la matta in fondo vale 150 nel conto della mano (`finishHand`)»; nuova prova «default: gruppo di 7 naturali più la matta vale 150»; nuova prova «default: matta in mezzo che spezza i naturali (4 + 3) resta sporco»; le prove con `premi: 'base'` esplicito restano |

### P1 · prossimo passo

| ID | Gioco | Cambiamento | Tipo | Fonti | File e righe | Prove |
|---|---|---|---|---|---|---|
| P1-1 | Burraco | Se **nessuna** delle due parti ha preso il pozzetto, nessuna penalità (regola FIBur). Proposta: farlo default, oppure opzione `pozzettoNonPreso` con i valori «non conta se nessuno l'ha preso» (FIBur) e «−100 sempre» (pagat) | scelta nostra dove le fonti divergono | FIBUR art. 18 [verificato]; PG-BU, PIU-BU [verificato] per il −100 | `games/burraco/rules.js` riga 420 (`rows.forEach … r.pozzetto = -NO_POZZETTO`); commento righe 52-53 | nuova prova «la mano finisce con il tallone e nessuno ha preso il pozzetto: pozzetto 0 per tutte e due le parti»; prova esistente riga 403 (una parte l'ha preso, l'altra −100) resta |
| P1-2 | Briscola | Opzione `partita`: una smazzata, al meglio di 3, al meglio di 5. Serve la fase `smazzata` come nella scopa; 60 pari non dà la smazzata a nessuno. Default da decidere: le fonti dicono «al meglio di 3 o 5» (proposta: 3); se si vuole tenere la partita breve, default 1 e 3 come prima scelta. Aggiornare i minuti in `games/catalog.js` riga 14 | opzione mancante richiesta spesso | PG-BR, PIU-BR, BGA-BR, WP [verificato] | `games/briscola/rules.js` righe 44-49 (`options`), riga 38 (fine smazzata: oggi `phase = 'over'`), righe 98-104 (`status`); modello: `games/scopa/rules.js` righe 135, 155, 164 | nuove prove «al meglio di 3: la partita finisce quando una parte vince 2 smazzate»; «una smazzata pari a 60 non conta»; «tra una smazzata e l'altra il mazziere gira e le carte si rimescolano»; «una smazzata: comportamento di oggi invariato»; prova di privacy della vista anche nella fase `smazzata` |
| P1-3 | Rubamazzo | Opzione `somma` (default spento): si prende anche per somma come nella scopa; la carta uguale ha la precedenza; il furto resta solo con la carta uguale. Aggiornare il commento (righe 16-18 e 37): la variante ha due fonti | opzione mancante richiesta spesso | PIU-RB [verificato]; OutOfTheBit [da fonte] | `games/rubamazzo/rules.js` riga 56 (mosse di presa), righe 82-84 (`options`); si può riusare `captures` di `games/scopa/rules.js` | nuove prove «con somma: un re prende 7 + 3»; «con somma: se c'è la carta uguale non si può prendere la somma»; «con somma: rubare il mazzetto solo con la carta uguale»; «senza somma: nessuna presa per somma (oggi)» |
| P1-4 | Scopone | Decidere il default delle carte: **9 a testa e 4 in tavola** secondo i regolamenti, oppure tenere 10 come le app. Se resta 10, scrivere nell'etichetta «10 carte (scopone scientifico)» e spiegare nella scheda del gioco che il 9 + 4 è il classico | default insolito (da verificare) | PG-SN, WP, PIU-SN [verificato]; Chitarrella via PG-SN; app Scopone Più e WhatWapp [da fonte] | `games/scopone/rules.js` riga 125 (`carte.default`), commento righe 11-14 | se cambia: prova «default: 9 carte a testa e 4 in tavola, con la regola dei tre re attiva»; controllare le prove che usano il default senza opzioni |
| P1-5 | Mercante | Nuovo valore di `carte`: «poche a testa, il resto all'asta» (per esempio 2 a testa; con molti giocatori almeno 1), e decidere se farlo default. Aggiornare il commento riga 23 | default discutibile | STV [verificato]; iMercanteInFiera e Capone [da fonte] | `games/mercante-in-rete/rules.js` righe 58-64 (`CARTE`, `cardsEach`), riga 105 (`options.carte`), riga 109 (setup) | mercante: nuova prova «con "poche a testa": 2 carte a ognuno e le altre all'asta»; adeguare riga 95 (`cardsEach(3) === 13` ecc.) se cambia il default; prova «il totale delle monete non cambia» con il nuovo valore |
| P1-6 | Scopa | Opzioni `reBello` e `napola` anche nella scopa (default spente), riusando il codice dello scopone | opzione mancante richiesta spesso | PG-SC, PIU-SC, BGA-SC, WP [verificato] | `games/scopa/rules.js` righe 141-144 (`options`) e il conto della smazzata; codice in `games/scopone/rules.js` righe 127-128 e relativo conto | scopa: «re bello: il re di denari vale un punto»; «napola: asso, due e tre di denari valgono 3, con il quattro 4»; «senza opzioni il punteggio non cambia» |

### P2 · più avanti

| ID | Gioco | Cambiamento | Tipo | Fonti | File |
|---|---|---|---|---|---|
| P2-1 | Briscola | Briscola a sei (tre contro tre, si tolgono i quattro due) | opzione mancante | PG-BR, WP | `games/briscola/rules.js` riga 43 |
| P2-2 | Scopa | Opzione «tra più somme si prende quella con meno carte» | opzione mancante | PIU-SC, BGA-SC | `games/scopa/rules.js` (mosse di presa), riga 141 |
| P2-3 | Scopa | Traguardo 31 (con re bello e napola); valutare il default secondo i giocatori (11 in due, 16 in tre, 21 in quattro) | da verificare | BGA-SC, PG-SC; WP (Farina) | `games/scopa/rules.js` riga 142 |
| P2-4 | Scopone | «Scopone con ori» (ogni denaro vale un punto) | opzione mancante | PIU-SN | `games/scopone/rules.js` righe 124-131 |
| P2-5 | Tressette | Opzione «esce chi ha il 4 di denari» | scelta nostra | PIU-TR, WP | `games/tressette/rules.js` riga 198 e setup |
| P2-6 | Tressette | Traguardo 11 (partita breve) | opzione mancante | PIU-TR | `games/tressette/rules.js` riga 199 |
| P2-7 | Tressette | Opzione «segnali solo dalla seconda mano» | scelta nostra | PIU-TR | `games/tressette/rules.js` riga 201 |
| P2-8 | Tressette | Cappotto e «chiamarsi fuori» (valori da verificare: le fonti non concordano) | da verificare | PG-TR, PIU-TR, WP | `games/tressette/rules.js` |
| P2-9 | Burraco | Tre giocatori (traguardo 1505) | opzione mancante | PIU-BU, WP | `games/burraco/rules.js` riga 455 |
| P2-10 | Scala 40 | Opzione «chiusura in mano anche sotto i 40» | opzione mancante | WP, PIU-40 | `games/scala-40/rules.js` righe 404-410 |
| P2-11 | Scala 40 | Rientro dell'eliminato, 151, coppie in quattro | opzione mancante | PG-40, WP, PIU-40, Ferraioli | `games/scala-40/rules.js` |
| P2-12 | Rubamazzo | «Asso piglia tutto»; più di 4 giocatori (da verificare: Più arriva a 10) | opzione mancante | WP, PIU-RB | `games/rubamazzo/rules.js` |
| P2-13 | Tombola | Opzione «il tabellone gioca» (sei cartelle del banco); premio della decina | da verificare | WP | `games/tombola/rules.js` righe 91-95 |
| P2-14 | Catalogo | Rivedere i minuti di burraco (40) e scala 40 (30) con partite a tempo; scopone forse 30-40 | stima da misurare | ricerca interna | `games/catalog.js` righe 21, 23, 24 |
| P2-15 | Commenti | Commenti superati: burraco righe 9 e 61 (se non già fatti con P0-1); rubamazzo righe 16-18 e 37; mercante riga 23; `games/catalog.js` righe 1-2 (Sette e mezzo non è più «presto») | documentazione | sezione 1 | file indicati |
| P2-16 | Sette e mezzo | Valutare il default della matta da sola (Wikipedia: mezzo punto); coppia di sette pagata tripla; 3 o 4 «bruciabile» | da verificare | PG-7M, WP | `games/sette-e-mezzo/rules.js` riga 166 |
| P2-17 | Mercante | Vendita al buio; baratto; «Premio Esposito» | opzione mancante | WP, STV, iMercanteInFiera | `games/mercante-in-rete/rules.js` |
| P2-18 | Mercante | Aggiungere 6 premi; valutare il numero di premi secondo i giocatori (tabella da decidere: le fonti non la danno) | scelta nostra | WP, STV, app | `games/mercante-in-rete/rules.js` riga 104 |
| P2-19 | Cucù | «Ponte» o saltacavallo (il cavallo fa saltare lo scambio) | opzione mancante | WP | `games/cucu/rules.js` righe 118-124 |

### Che cosa resta non verificato

- Nessuna partita giocata sulle piattaforme in questa parte: le regole delle app sono quelle dichiarate nello store.
- Il codice FITAB 2017 non l'ho riletto: le affermazioni su FITAB vengono dal commento di `games/burraco/rules.js`.
- Le pagine Sisal non si aprono: non sono state usate.
- Quale tra 9 e 10 carte sia la forma di scopone più giocata oggi non si può misurare dalle fonti lette.
- Le durate sono stime, non misure.
