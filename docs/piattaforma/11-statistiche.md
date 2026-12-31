# Piattaforma online · 11 · Statistiche del lancio

Scritto il 19/12/2026 (richiesta di Sergio: statistiche utili a capire il comportamento delle persone, senza dati che
non servono; collegate ai social con i parametri UTM). Codice: `services/api/src/statistiche.js`,
`apps/public/presto.js`, `apps/hub/src/net.js` (`createTableOnline`), `services/signal/src/worker.js`
(`INDIRIZZI_BREVI`, visita, tavolo), `services/table/src/durable.js` (`eventiStatistiche`, `osserva`),
`services/api/src/servizi.js` (registrazioni e conferme), `wrangler.jsonc` (`analytics_engine_datasets`). Prove:
`test/api/statistiche.test.mjs`, `test/hub/presto.test.mjs`. Lettura: `npm run statistiche`.

## 1. Che cosa si conta e che cosa no

Tre fonti, ognuna con il suo compito.

| Fonte | Che cosa dice | Dati personali | Dove si legge |
|---|---|---|---|
| **Contatori di Desco** (Workers Analytics Engine, dataset `desco_statistiche`; staging `desco_statistiche_staging`) | Visite per fonte, mezzo e campagna; arrivi con un invito; tavoli aperti; partite cominciate, finite e prime partite; gioco e modo; registrazioni ed email confermate | Nessuno (§2) | `npm run statistiche` |
| ~~Cloudflare Web Analytics~~ (aggiunto da Cloudflare il 18/12/2026, **bloccato dal 19/12 sera**, G28: manda i dati negli USA) | Pagine viste, siti di provenienza, paesi, dispositivi e browser, velocità della pagina | Non si usa più | Pannello di Cloudflare › Web Analytics (da spegnere, Sergio) |
| **Pannelli delle piattaforme** (Instagram, TikTok, Facebook) | Copertura, visualizzazioni, completamento dei video, interazioni, tocchi sul link | Dati delle piattaforme, con le loro regole | App delle piattaforme |

Che cosa i contatori di Desco **non** tengono mai: indirizzo IP, user agent, cookie, la chiave dell'ospite o un altro
codice del telefono, l'id dell'account, il codice del tavolo, nomi, email. Per questo non sanno dire quante **persone
diverse** arrivano né se una persona torna: per saperlo servirebbe un codice sul telefono, cioè un dato in più e, per la
legge sui cookie, probabilmente un consenso (§5). È una scelta: le domande del lancio si risolvono con i rapporti fra
numeri complessivi (§4).

## 2. Gli eventi

Ogni evento è un punto con: `blob1` evento · `blob2` fonte · `blob3` mezzo · `blob4` campagna · `blob5` etichetta ·
`blob6` gioco · `blob7` modo o arrivo · `blob8` dispositivo della visita (`telefono`, `tablet`, `computer`, `tv`; dal 20/12, dallo user agent, che non si salva); `double1` = 1 · `double2` persone al tavolo · `double3` computer · `double4` chi
apre il tavolo è entrato con l'account · `double5` prima partita della pagina · `double6` ospiti con un account più uno (solo `partita` e `fine`, dal 31/12; 0 = non si sa). Si sommano con `SUM(_sample_interval)`.

| Evento | Quando | Chi lo conta | Che cosa porta |
|---|---|---|---|
| `visita` | La pagina si apre da un link o scrivendo l'indirizzo; **non** se si ricarica o si torna indietro | Worker, su `GET /api/stato?v=1` che manda `presto.js` | Campagna del link (§3); arrivo: `invito` (link o QR di un tavolo, `#/t/CODICE`), `campagna` (link con utm), `diretto` |
| `tavolo` | Un tavolo nasce sul server (`POST /api/tavoli`) | Worker | Campagna della pagina; modo `amici`, `computer`, `da-soli` (ospite senza account contro il computer); account; primo tavolo della pagina |
| `partita` | Il tavolo passa a «partita» (anche la rivincita) | Durable Object del tavolo, al salvataggio | Campagna del tavolo; gioco; persone e computer; modo `da-soli` (una persona), `tv` (una TV collegata), `telefoni` (più persone senza TV: nella stessa stanza o lontane, non si distinguono); prima partita della pagina |
| `fine` | Cresce il numero delle partite giocate (una partita interrotta non finisce) | Durable Object | Come `partita` |
| `registrazione` | Un account nuovo (`modo`: `password`, `google`…) | API, a fine richiesta | Niente campagna |
| `conferma` | Un'email confermata con il link | API | Niente |

Non si contano: le partite al **tavolo di casa senza rete** (girano solo nella pagina), il ricevitore della TV
(`?ricevitore=`), i browser senza `fetch`.

## 3. Campagne, link e indirizzi brevi

`presto.js` legge `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` dalla barra, li tiene **solo nella memoria
della pagina** (`window.__descoCampagna`), li manda in breve (`s`, `m`, `c`, `x`) con `/api/stato?v=1` e quando si apre
un tavolo, e li **toglie dalla barra** (`history.replaceState`), così un link copiato non li porta con sé. Il resto della
barra e la rotta (`#/…`) restano. Gli altri parametri delle piattaforme (per esempio `fbclid`) non si leggono.

Il Worker accetta solo:

- **fonte**: `instagram`, `tiktok`, `facebook`, `youtube`, `whatsapp`, `telegram`, `google`, `qr`, `email` (ogni altro
  valore diventa `altro`, senza il nome);
- **mezzo**: `bio`, `post`, `storia`, `video`, `reel`, `messaggio`, `annuncio`, `invito`, `qr`, `email` (o `altro`);
- **campagna** ed **etichetta**: al massimo 24 caratteri fra lettere minuscole, cifre, `-` e `_` (un'email o un nome
  scritti nel link per sbaglio restano fuori).

Indirizzi brevi (302, `INDIRIZZI_BREVI` in `worker.js`), da mettere nelle bio:

| Indirizzo | Porta a |
|---|---|
| `desco.games/ig` | `/?utm_source=instagram&utm_medium=bio&utm_campaign=profilo` |
| `desco.games/tt` | `/?utm_source=tiktok&utm_medium=bio&utm_campaign=profilo` |
| `desco.games/fb` | `/?utm_source=facebook&utm_medium=bio&utm_campaign=profilo` |
| `desco.games/yt` | `/?utm_source=youtube&utm_medium=bio&utm_campaign=profilo` |
| `desco.games/wa` | `/?utm_source=whatsapp&utm_medium=messaggio&utm_campaign=passaparola` |

Per i post e le storie del lancio: `https://desco.games/?utm_source=<fonte>&utm_medium=<mezzo>&utm_campaign=lancio`
con `&utm_content=<pezzo>` se lo stesso giorno escono due pezzi (schema completo in
`docs/campagna/social/lancio-20-12.md` §A.7).

## 4. Come si leggono

Nella console di amministrazione, sezione **Statistiche** (`/admin/#/statistiche`, docs/backoffice/03-statistiche.md),
con il segreto `CF_STATISTICHE_TOKEN` nel Worker. Oppure da qui:

```sh
npm run statistiche                  # ultimi 7 giorni, produzione
npm run statistiche -- --giorni 30   # fino a 90
npm run statistiche -- --staging
```

Servono `CLOUDFLARE_API_TOKEN` con «Account Analytics: Read» (e `CLOUDFLARE_ACCOUNT_ID` se il token vede più
account). Nell'ambiente degli agenti il token lo mette il proxy:
`NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt npm run statistiche`. Le ore sono in UTC.

Le tabelle: eventi per giorno; da dove arrivano le visite; campagne dalla visita alla partita; giochi e modi.

- **Visita → prima partita** = prime partite ÷ visite della stessa campagna e fonte. Dice quante visite arrivano
  almeno a una partita. «Prima partita» = la prima partita del primo tavolo aperto da quella pagina (`p=1` nella
  campagna del tavolo, `table.primaContata`); se il primo tavolo non arriva mai a una partita e il secondo sì, quella
  visita non conta: il rapporto è un po' basso, mai gonfiato.
- **Partite finite ÷ partite cominciate**, per gioco e per modo.
- **Persone arrivate con un invito** = visite con arrivo `invito`: dice se la serata con gli altri succede davvero.
- Chi si siede con un invito gioca al tavolo di chi l'ha aperto: la partita conta una volta, con la campagna di chi
  l'ha aperto.

## 5. Privacy e punti per il legale

- Base: numeri complessivi senza identificativi; nessuna lettura di dati già salvati sul telefono per le statistiche
  (la campagna viene dal link che la persona ha aperto). Informativa in breve: due righe in `TESTI.privacy` e una in
  `TESTI_ACCOUNT.privacy` (`apps/hub/src/conto.js`).
- **Web Analytics** (G28, 19/12/2026 sera): **bloccato**. Lo script di Cloudflare (`static.cloudflareinsights.com`)
  manderebbe le visite negli USA; la CSP obbligatoria per gli script in `apps/public/_headers` non lo lascia partire
  (prova in `test/api/base.test.mjs`). Lo spegnimento nel pannello (Cloudflare › Web Analytics › desco.games › Manage
  site › Disable) lo fa Sergio: il permesso dell'API non basta («Authentication error» il 19/12).
- **Consenso** (G28): il legale chiede il banner dei cookie sempre. Riquadro «Cookie e statistiche»
  (`apps/hub/src/consenso.js`): senza «Accetta» il sito non manda la visita né la campagna (presto.js tiene la visita
  in memoria, `window.__descoVisita`, e la manda solo se la persona accetta); i conteggi dei tavoli e delle partite li
  fa il server senza leggere niente dal telefono, senza campagna. **Conseguenza per i numeri**: da sera del 19/12 le
  visite e le campagne contano solo chi accetta; i tavoli e le partite contano tutti. Prova nel browser:
  `node tools/e2e/hub-consenso.mjs` (in `npm run e2e:hub`).
- **Dove stanno i conteggi**: Cloudflare non dice in che paese tiene Analytics Engine (non verificato). Sono numeri
  senza dati personali; se Sergio vuole anche questi fuori dagli USA, l'alternativa è contarli in Postgres su Neon a
  Francoforte (fase 2 del backoffice, `docs/backoffice/03-statistiche.md`).
- Elenco completo per il legale: `docs/legale/punti-per-il-legale.md`.

## 6. Non verificato

- Che Cloudflare accetti il binding al primo rilascio: il dataset nasce da sé alla prima scrittura (documentazione di
  Cloudflare) e l'API SQL risponde sull'account; si controlla dopo il rilascio con `npm run statistiche`.
- I numeri veri: nessuno, prima del lancio.
- Il browser interno di Instagram e TikTok: se toglie o cambia i parametri del link, le visite arrivano come `diretto`.
