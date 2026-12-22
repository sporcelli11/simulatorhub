# Piano di realizzazione · rinnovo dei giochi di Natale (22/12/2026)

Ogni riga: che cosa, da che cosa dipende, quando è finita. Le decisioni con i motivi sono in `decisioni.md`, le prove in
`qa.md`, ciò che resta nella backlog unica (`docs/organizzazione/attivita/prodotto.json`, da PRD-25).

| Passo | Che cosa | Dipende da | È finito quando | Stato |
|---|---|---|---|---|
| 1 | Contratto del tavolo: tempi tenuti dal server (`automatica` con `chiave`, `fisso`, `conPersone`; `table.orologio`), mosse fuori dal giro (`aParte`, `fuoriGiro`), giro dei computer (`giroComputer`) | – | nessun gioco aspetta un telefono preciso; `test/table/orologio.test.mjs` verde | fatto |
| 2 | Regolamenti con un nome (`rules.regolamenti`) | – | il modo in uso si legge prima del via, nelle regole e sulla TV | fatto |
| 3 | Pezzi comuni: tavolo rotondo (`tondo.js`), orologio (`orologio-tavolo.js`), intro (`intro.js`), festa e foglio che entra (`festa.js`), scene che lasciano il posto (`scena.js`) | – | prove in `test/hub/` verdi, foto da 3 a 20 posti | fatto |
| 4 | Cucù e Il Morto | 1, 2, 3 | criteri di `giochi/cucu.md` | fatto |
| 5 | Gli altri dieci giochi, uno specialista per gioco, solo nei propri file | 1, 3 | criteri del rapporto di ogni gioco, sezione «Realizzato» | fatto |
| 6 | Voce della Tombola, prove e strumenti comuni | 5 | la TV dice numero, figura e premio una volta | fatto |
| 7 | Revisione indipendente: regole e privacy; esperienza nel browser | 4, 5 | nessun difetto P0 o P1 aperto (`qa.md`) | fatto |
| 8 | Prove complete, build, testi estratti | 7 | tutto verde | fatto (`rapporto.md` G) |
| 9 | Pubblicazione | 8 e il sì di Sergio con le schermate | sito aggiornato, `main` allineato | aspetta Sergio |

**Regola di lavoro usata**: un file lo tocca un agente solo; i file comuni li cambia solo il responsabile, su richiesta.

## Pubblicare senza rovinare una partita

Le partite in corso al momento della pubblicazione continuano (gli stati vecchi si leggono), ma «Controlla la partita»
può non riuscire a rifarle con le regole nuove (Trentuno, Quiz, Mimi, Mercante, Asino). Si pubblica quando non ci sono tavoli
aperti, di mattina.
