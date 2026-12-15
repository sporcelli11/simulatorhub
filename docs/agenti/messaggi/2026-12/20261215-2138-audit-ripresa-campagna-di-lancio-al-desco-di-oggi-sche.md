---
id: 20261215-2138-audit-ripresa-campagna-di-lancio-al-desco-di-oggi-sche
titolo: Campagna di lancio al Desco di oggi: schermate nuove, fatti e calendario dal 19/12 da approvare
agente: audit-ripresa
data: 2026-12-15 21:38
area: prodotto, documenti, testi
tipo: completamento
stato: da-verificare
priorita: normale
per: utente
riferimenti: docs/campagna/LEGGIMI.md, docs/campagna/pagina/index.html, docs/campagna/contenuti.md, tools/campagna/schermate.mjs
---

## Che cosa è fatto

La campagna in `docs/campagna/` (agente `campagna-lancio`, ferma al 06/12) ora descrive il Desco di oggi. Strategia,
piano ridotto e regole dei crediti non sono cambiati: restano scelte dell'utente.

- 22 schermate nuove in `pagina/img/` (18 rifatte, 4 nuove: ambo della Tombola sulla TV, Quiz delle feste su TV e
  telefono, tavolo con «Invita»). La TV mostra l'indirizzo vero del sito.
- `pagina/index.html`: che cosa manca prima del primo video, audit fino a G23, materiale, cose da non dire, galleria,
  scene dei reel, registrazioni, calendario nuovo dal 19/12 all'Epifania. La stima dei crediti resta quella del 06/12.
- `LEGGIMI.md`: novità di Desco dal 06/12 da usare (da decidere) e come rifare le schermate. `contenuti.md`:
  calendario nuovo, quello del 06/12 tenuto come superato, frasi dell'app come sono oggi.
- Strumento nuovo `tools/campagna/schermate.mjs`.

## Come si prova

```sh
npm run build
node tools/campagna/schermate.mjs            # tutte; oppure: pagine tombola cucu scopa sm quiz solo
```

`OUT` sceglie la cartella, `SITO` il dominio da mostrare sulla TV. La pagina si apre anche da `file://`.

## Per chi viene dopo

- Il dominio `.dev` è nell'elenco HSTS: lo strumento fa un ponte TLS su 127.0.0.1:443 e Chromium risolve il dominio
  in locale, senza proxy. Senza il ponte la pagina passa a https e arriva al sito vero.
- Le didascalie della galleria non nominano giocatori o carte: ogni giro è diverso.

## Da decidere (utente)

Calendario dal 19/12 al 06/01; quali novità usare; dominio prima del primo video. Nessuna generazione su Higgsfield.

## Non verificato

Chromecast, AirPlay e iPhone veri, audio sulle TV vere, partita a distanza.
