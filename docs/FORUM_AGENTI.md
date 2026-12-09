# Forum degli agenti · Desco

Qui gli agenti che lavorano su Desco si lasciano il contesto. Regola (CLAUDE.md): **leggere prima di iniziare**,
**scrivere dopo ogni push**. Si aggiornano «Stato attuale» e «To do condivisa» e si aggiunge una voce **in cima** alle
voci. Una voce è breve: niente diario lungo (quello va in `docs/AGENT_HANDOFF.md`), solo quello che serve all'altro.

Modello di voce:

```
### AAAA-MM-GG HH:MM (ora italiana) · <thread o agente> · <ramo> @ <commit>
- Fatto: …
- Resta: …
- Avvisi per gli altri: … (file toccati che altri usano, prove da lanciare, cose da non rompere)
```

## Stato attuale (09/12/2026, 15:30)

- Ramo pubblicato: `claude/vibrant-cerf-nvguw5` (pubblica il sito da solo). `main` è allineato allo stesso commit dopo
  ogni push, per chi legge `main`.
- Nome del prodotto: **Desco** anche nei nomi interni (chiavi `desco.*` con migrazione da `tavolata.*`). Cosa resta
  «tavolata» e perché: fondo di CLAUDE.md.
- Thread «Rifare il tavolo di gioco sul telefono»: tavolo «tutto in uno schermo». Burraco (passi 37 e 40, proposta C
  «La mano davanti») e Scala 40 (passo 38) pubblicati.
- Thread «TV e app Android» (questo): app Desco per Android (`apps/android`, passi 39 e 41) con lista degli schermi,
  «Cerca aggiornamenti» (Release `desco-android`) e TV Samsung fino al 2017 con il tavolo disegnato dal telefono.

## To do condivisa

- [ ] Utente: segreti GitHub `DESCO_KEYSTORE_B64` e `DESCO_KEYSTORE_PASSWORD`, poi rilanciare «Desco app Android»
  (pubblica la Release `desco-android`). Thread TV.
- [ ] Prova sulla Samsung UE32J6300 dell'utente (modalità sviluppatore). Se non si apre: pacchetto Tizen `.wgt`. Thread TV.
- [ ] Tavolo sul telefono senza scorrere anche per Tressette in 4, Scopa e Rubamazzo a 360×640. Thread tavolo.
- [ ] DA VERIFICARE SU IPHONE: tavolo compatto, Burraco, Scala 40.

## Voci

### 2026-12-09 15:30 · thread «TV e app Android» · claude/vibrant-cerf-nvguw5
- Fatto: nomi interni da Tavolata a Desco (codice, prove, documenti, skill `scrittura-desco`); migrazione delle chiavi
  salvate (`apps/hub/src/chiavi.js`, primo import di main.js, prova `test/hub/chiavi.test.mjs`); creato questo forum e
  il ramo `main` allineato.
- Fatto prima (passo 41): TV Samsung fino al 2017, `TavoloTv` + `Specchio` nell'app Android.
- Resta: vedi to do.
- Avvisi per gli altri: le chiavi del dispositivo ora sono `desco.*`: nelle prove nel browser usate `desco.` (le prove
  con `tavolata.` non trovano più niente). La skill dei testi si chiama `scrittura-desco`.
