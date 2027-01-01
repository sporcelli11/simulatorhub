# Le parole di «Nomi, cose, città»

Dall'1/1/2027 il tavolo controlla se le parole esistono e se sono della categoria giusta. Gli elenchi stanno **solo sul
server** (il Worker e il server di sviluppo): i telefoni ricevono il giudizio già fatto. Una prova controlla che nessuna
pagina li importi (`test/table/parole.test.mjs`).

- `src/guarda.js`: `guarda(categoria, parola, lingue)` risponde `si`, `forse`, `altrove` o `no` (in testa al file che cosa
  vogliono dire). `prepara()` mette i giudizi nella mossa `controlla`, che entra nel registro della partita: il rigioco e il
  mazzo sigillato non hanno bisogno degli elenchi, e cambiare un elenco non tocca le partite già giocate.
- `dati/it.js`, `en.js`, `comune.js`: gli elenchi, scritti da `tools/parole/costruisci.mjs`. Non si cambiano a mano.
- `tools/parole/aggiunte/*.txt`: le parole scritte da noi. **Manca una parola giusta?** Si aggiunge qui e si ricostruisce.

Le regole del voto sono in `games/nomi-cose-citta/rules.js`. Nessun servizio esterno: non c'è niente da spegnere né da
pagare. Peso: circa 0,9 MB compressi nel Worker (il piano gratuito ne ammette 3). Calcolo misurato su un computer di sviluppo:
da 3 a 10 ms nel caso peggiore (20 persone, 7 categorie, tutte le parole sbagliate), una volta per manche.

## Fonti e licenze

Tutte permettono l'uso commerciale e la modifica. Abbiamo tenuto solo le parole, senza accenti e maiuscole, divise per
categoria e per lettera.

| Che cosa | Fonte | Licenza |
|---|---|---|
| Nomi di cose, animali, cibi, mestieri in inglese | WordNet 3.0, Princeton University | WordNet 3.0 License (avviso qui sotto) |
| Gli stessi in italiano | MultiWordNet 1.5, Fondazione Bruno Kessler: E. Pianta, L. Bentivogli, C. Girardi, «MultiWordNet: Developing an Aligned Multilingual Database», Global WordNet Conference, 2002, pp. 293-302 (dall'Open Multilingual Wordnet) | CC BY 3.0 |
| Città del mondo | GeoNames (www.geonames.org), dal pacchetto npm `all-the-cities` 3.1.0 | dati CC BY 4.0, pacchetto MIT |
| Comuni italiani | ISTAT, dal pacchetto npm `comuni-json` 1.0.0 (solo i nomi, non i CAP) | CC BY 3.0 IT |
| Nomi di persona | pacchetti npm `random-italian-names` 1.1.0 e `@faker-js/faker` 10.6.0 | MIT |
| Il resto | scritto da noi, `tools/parole/aggiunte/` | nostro |

**Scartati**: Morph-it (CC BY-SA e LGPL: obbligherebbe a dare la stessa licenza agli elenchi che ne derivano; provato, non
aggiungeva risposte), i dizionari di LibreOffice (GPL), `an-array-of-italian-words` (troppi errori).

Avviso di WordNet, da tenere con ogni copia dei dati: «WordNet 3.0 Copyright 2006 by Princeton University. All rights
reserved. THIS SOFTWARE AND DATABASE IS PROVIDED "AS IS" AND PRINCETON UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES,
EXPRESS OR IMPLIED. BY WAY OF EXAMPLE, BUT NOT LIMITATION, PRINCETON UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES OF
MERCHANTABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE OF THE LICENSED SOFTWARE, DATABASE OR DOCUMENTATION
WILL NOT INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR OTHER RIGHTS. The name of Princeton University or
Princeton may not be used in advertising or publicity pertaining to distribution of the software and/or database. Title to
copyright in this software, database and any associated documentation shall at all times remain with Princeton University and
LICENSEE agrees to preserve same.» Testo intero: https://wordnet.princeton.edu/license-and-commercial-use

## Ricostruire gli elenchi

In una cartella vuota fuori dal repository:

```sh
mkdir fonti && cd fonti
for p in all-the-cities@3.1.0 comuni-json@1.0.0 random-italian-names@1.1.0 @faker-js/faker@10.6.0; do
  n=$(echo ${p%@*} | tr -d '@/'); mkdir -p $n && tar xzf $(npm pack $p --silent) -C $n; done
(cd all-the-cities/package && npm i --no-save pbf@3)
# WordNet 3.0 e MultiWordNet: il pacchetto nltk_data di conda-forge, da estrarre in fonti/nltk
#   https://conda.anaconda.org/conda-forge/noarch/nltk_data-2019.07.04-0.tar.bz2
cd - && node tools/parole/costruisci.mjs fonti && node --test test/table/parole.test.mjs
```

## Limiti noti

- Le parole nuove, le marche e i modi di dire regionali possono mancare: per questo decide il tavolo e non l'elenco.
- Qualche parola passa in più categorie di quante dovrebbe («gatto» tra le cose, perché c'è anche il gattò): una parola
  sbagliata accettata dà meno fastidio di una giusta rifiutata.
- «Dog» scritto da chi gioca in italiano va al voto; se al tavolo c'è qualcuno con la pagina in inglese vale.
