# Diario di PL-C · «Regole e tavolo»

Pacchetto del §9.4 di `00-direzione-creativa.md`. Ramo `redesign/pl-c`, worktree `/home/user/wt-pl-c`, partito da
`redesign/base` (`965d553`). Niente push: unisce l'orchestratore (ordine di unione: PL-C, poi PL-A, poi PL-B).

Base di partenza misurata il 04/12/2026: `npm test` 421 prove verdi in circa 10,3 s.

## Passi

### C1 · Burraco: premi di base `'semipulito'` (P0)

- **File**: `games/burraco/rules.js`, `test/games/burraco.test.mjs`, questo diario.
- **Che cosa**:
  - `options.premi.default` da `'base'` a `'semipulito'` (pulito 200, semipulito 150, sporco 100). Anche il valore di
    riserva di `burracoType(info, premi)` ora è `'semipulito'`, così la funzione e il gioco dicono la stessa cosa.
  - Commenti in testa: nuova fonte [FB] (codice F.I.Bur. 2019, letto per `02-benchmark-regole.md` §1.1) e [PIU]
    (Burraco Più); il vecchio «il codice FIBUR non si trova» è corretto; il semipulito è descritto come regola del
    codice ordinario, con le fonti che lo hanno e quelle che non lo hanno; la pinella a 20 anche per [FB]; la divergenza
    sul pozzetto non preso da nessuno ([FB] art. 18 contro [P] e [PIU]) è scritta, con l'opzione rimandata alla Fase 5;
    i traguardi con [PIU] e i tornei a smazzate di [FB].
  - Prove: la riga di `resolveOptions(burraco, {})` ora vuole `premi: 'semipulito'`; tre prove nuove sul conto della
    mano con le regole di base: scala di 7 naturali più la matta in fondo = semipulito 150 (con il totale della parte);
    gruppo di 7 naturali più la pinella = semipulito 150, con 6 resta sporco 100; pulito 200 e sporco 100, con la
    matta in mezzo che spezza 4 + 3.
- **Verifiche**: `node --test test/games/burraco.test.mjs` 31 su 31 (erano 28); `npm test` nel commit.
- **Non verificato**: il PDF FIBur non l'ho riletto io: mi fido della lettura riportata in `02` (marcata
  [verificato] da chi l'ha fatta).

## Richieste agli altri pacchetti

(nessuna per ora)

## Criteri di accettazione (§9.4)

| # | Stato |
|---|---|
| C-1 | fatto e verificato (C1) |
| C-2 | non ancora fatto |
| C-3 | non ancora fatto |
| C-4 | non ancora fatto (P1) |
| C-5 | non ancora fatto (P1) |
| C-6 | non ancora fatto (P1) |
| C-7 | non ancora fatto |
