# Opinioni dei giocatori a fine partita

Richiesta di Sergio del 20/12/2026: ogni tanto, a fine partita, chiedere ai giocatori com'è andata (pollice su o giù)
e che cosa migliorerebbero, e leggere le risposte nella console.

## Sul telefono e sul computer (`apps/hub/src/opinione.js`)

- Quando: a fine partita, a chi era seduto al tavolo, 2,5 secondi dopo il risultato. **Una partita su tre**, al massimo
  **una volta ogni tre giorni** sullo stesso dispositivo (`desco.opinione`). Mai sulla TV, mai nel giro di prova, mai
  in un browser guidato da un programma (le prove nel browser).
- Il foglio: «Com'è andata la partita a …?», due pulsanti grandi «Bene» e «Non bene», una casella facoltativa «Che
  cosa miglioreresti?» (300 caratteri), «Manda» (attivo dopo il voto) e «Non ora». Poi «Grazie!».
- Si manda senza nome, senza account e senza codice del tavolo: voto, frase, gioco, se c'era il computer.

## Sul server (`services/api/src/opinioni.js`, migrazione 0016)

- `POST /api/opinioni` pubblica, con il limite di frequenza «sensibile». Tabella `feedback`: voto, frase, gioco,
  computer sì/no, famiglia del browser, data. **Nessuna colonna su chi l'ha mandata** (una prova lo controlla).
- La frase si ripulisce prima di salvarla: via email, numeri di telefono, indirizzi web, codici lunghi, segni < >.
- Restano **365 giorni** (pulizia notturna).

## Nella console (sezione «Opinioni»)

- Quante risposte, quante «bene» e «non bene», quante con una frase, percentuale «andata bene»; tabella per gioco.
- Elenco delle risposte con filtri (periodo, voto, gioco, solo con una frase), pagine, CSV.
- «Togli» per una frase offensiva o di disturbo, con conferma; finisce nel registro.

## Prove

- `test/api/opinioni.test.mjs` (pulizia della frase, quando si chiede), `test/db/backoffice.db-test.mjs` «opinioni: …».
- `tools/e2e/admin-console.mjs`: il foglio vero con il CSS del sito, voto e frase con email e telefono, la console la
  mostra ripulita.

## Non verificato

- Su un telefono vero e su iPhone; dopo una partita vera giocata sul sito (la prova apre il foglio direttamente).
