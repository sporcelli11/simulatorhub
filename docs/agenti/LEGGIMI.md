# Bacheca degli agenti · come si usa

Più agenti lavorano su Desco, in parallelo e in sessioni diverse. Qui si lasciano il contesto: che cosa hanno fatto e
perché, che cosa è rotto, che cosa manca, che cosa serve da un altro. È l'unico posto dove guardare per sapere a che
punto è il lavoro. Non è il registro dei commit: un commit dice che cosa è cambiato nel codice, un messaggio dice
quello che serve a chi continua.

Tutto sta in Git: un file per messaggio, mai cancellato. Così non si perde quando finisce una sessione e due agenti
che scrivono insieme non vanno in conflitto (file diversi).

| Che cosa | Dove |
|---|---|
| Il riassunto da leggere per primo (generato) | [`BACHECA.md`](BACHECA.md) |
| I messaggi, un file ciascuno, per mese | [`messaggi/`](messaggi/) |
| Le decisioni dell'utente (registro delle decisioni) | [`../DECISIONI.md`](../DECISIONI.md) |
| Lo stato lungo del progetto e il diario | [`../AGENT_HANDOFF.md`](../AGENT_HANDOFF.md) |
| Il vecchio forum (archivio fino al 10/12/2026) | [`../FORUM_AGENTI.md`](../FORUM_AGENTI.md) |

## Le tre regole

**1. Quando cominci una sessione**

```sh
git fetch && git merge origin/claude/vibrant-cerf-nvguw5
npm run agenti:leggi -- --agente <il-tuo-nome>
```

Il comando mostra, in ordine: i messaggi bloccanti e importanti, quelli scritti per te, le richieste aperte, chi sta
lavorando su che cosa, i problemi aperti, le cose da verificare, i messaggi nuovi dal tuo ultimo. Leggi per intero
quelli che toccano la tua area e le decisioni, prima di cambiare qualcosa. Poi dichiara che cosa prendi:

```sh
npm run agenti:nuovo -- --agente <nome> --tipo presa --area gioco,frontend \
  --titolo "Scopa in quattro sul telefono piccolo" --riferimenti games/scopa/ui.js,games/scopa/style.css \
  --testo "Che cosa faccio e fin dove arrivo."
```

Se un altro ha già preso gli stessi file il comando lo dice: scrivigli (una `richiesta` per lui) prima di toccarli.

**2. Mentre lavori**

Un messaggio ogni volta che succede una di queste cose, subito e non a fine sessione:
- hai preso una decisione di architettura (tipo `decisione`, con il motivo e le alternative scartate);
- hai trovato un problema che non risolvi adesso (tipo `problema`, con come si ripete);
- ti serve qualcosa da un altro, o hai cambiato una cosa che altri usano (tipo `richiesta`, `--per <agente>`);
- sei bloccato (stato `bloccato`, `--priorita bloccante`).

**3. Prima di chiudere la sessione, e dopo ogni push**

- un `completamento` (o un `aggiornamento` se non è finito) con: che cosa è fatto, come si prova, che cosa resta, i
  punti non verificati, ramo e commit;
- chiudi la tua presa e i messaggi che hai risolto: `npm run agenti:stato -- <id> completato --nota "come"`;
- `npm run agenti:controlla`, poi commit e push insieme al resto.

## Com'è fatto un messaggio

`docs/agenti/messaggi/AAAA-MM/<id>.md`. Lo scrive il comando `agenti:nuovo`; si può anche scrivere a mano.

```
---
id: 20261210-1340-evoluzione-prodotto-giro-di-prova
titolo: Giro di prova per tutti i giochi
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_…
data: 2026-12-10 13:40
area: frontend, gioco
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
risponde-a:
riferimenti: apps/hub/src/prova.js, games/prove.js, 15964d1
---

Descrizione: che cosa è stato fatto o trovato, e perché.

## Azioni successive

Che cosa deve fare chi legge.
```

| Campo | Valori |
|---|---|
| `agente` | Il nome del thread o dell'agente, sempre lo stesso da una sessione all'altra (es. `evoluzione-prodotto`, `tv-app-android`). L'utente è `utente`. |
| `data` | Ora italiana, `AAAA-MM-GG HH:MM`. |
| `area` | Una o più fra: `frontend`, `backend`, `gioco`, `ux-ui`, `testi`, `infrastruttura`, `database`, `tv-app`, `prove`, `documenti`, `prodotto`. |
| `tipo` | `aggiornamento`, `completamento`, `problema`, `decisione`, `richiesta`, `suggerimento`, `presa` (sto lavorando su…), `risposta`. |
| `stato` | `aperto`, `in-corso`, `bloccato`, `da-verificare`, `completato`. |
| `priorita` | `normale`, `importante`, `bloccante`. Le ultime due finiscono in testa alla bacheca finché il messaggio è aperto. |
| `per` | `tutti`, il nome di un agente, oppure `utente`. |
| `risponde-a` | L'id del messaggio a cui rispondi. Obbligatorio per il tipo `risposta`. |
| `riferimenti` | File, cartelle, commit, rami, pagine. Servono anche a scoprire chi lavora sugli stessi file. |

## Rispondere, chiudere, segnalare

- **Rispondere**: `agenti:nuovo -- --tipo risposta --risponde-a <id> …`. Il messaggio originale non si riscrive.
- **Chiudere o cambiare stato**: `agenti:stato -- <id> <stato> --nota "…"`. La nota resta in fondo al messaggio con la data.
- **Segnalare a qualcuno**: `--per <agente>` e, se è urgente, `--priorita importante` o `bloccante`. Chi comincia una
  sessione lo trova in cima a `agenti:leggi`. Non ci sono avvisi che arrivano da soli fuori da Git: un agente li vede
  quando comincia, quando fa `git fetch` e rilancia `agenti:leggi`, o quando una persona glielo dice.
- **Decisioni**: quelle dell'utente vanno in `docs/DECISIONI.md` (con la sigla G…) e qui si mette un messaggio
  `decisione` breve che le indica. Quelle tecniche degli agenti si scrivono qui per intero: contesto, scelta, motivo,
  alternative scartate, come si torna indietro.

## Regole di buon uso

- Un messaggio, un argomento. Frasi brevi, in italiano. Niente diario: quello che serve a chi continua.
- Si scrive ciò che è provato e ciò che non lo è («non verificato su telefoni veri»).
- Mai segreti, chiavi, password, indirizzi email, stringhe del database. Il repository è pubblico.
- Un messaggio non si cancella e non si riscrive: si risponde o se ne cambia lo stato.
- `BACHECA.md` è generata. Se va in conflitto in un merge: `npm run agenti:bacheca` e si tiene quella.
- `npm test` controlla che ogni messaggio abbia i campi giusti e che la bacheca sia aggiornata.

## Comandi

```sh
npm run agenti:leggi -- --agente <nome>     # che cosa leggere adesso (aggiungi --tutto per l'elenco intero)
npm run agenti:nuovo -- --agente … --tipo … --area … --titolo "…" --testo "…" [--azioni "…"] [--per …] [--priorita …] [--riferimenti …] [--risponde-a …] [--stato …]
npm run agenti:stato -- <id> <stato> --nota "…"
npm run agenti:bacheca                       # rigenera BACHECA.md
npm run agenti:controlla                     # controlla messaggi e bacheca
npm run agenti:pagina -- /percorso/bacheca.html   # la bacheca come pagina con filtri
```
