# Tavolata (repository SimulatorHub)

Gaming hub web di giochi di carte e da tavolo tradizionali: **il telefono è la tua mano, la TV è il tavolo**.
Si apre il sito su una TV o un computer, compare un codice; ognuno entra dal proprio telefono, senza installare niente.
Oggi si gioca a Briscola e Tombola. Progetto, catalogo e roadmap: `docs/gaming-hub/`. Istruzioni per chi sviluppa:
`CLAUDE.md`. Il testo che segue descrive il vecchio concept sportivo, conservato come archivio.

---

# SimulatorHub

Piattaforma **web** di giochi sportivi in cui lo **smartphone è il controller di movimento**. Si gioca da casa: il
computer (anche collegato alla TV) apre il sito, il telefono inquadra un QR e, dal browser, diventa racchetta, pala,
mazza o braccio del bowling. Niente da installare, nessuna app, nessun account per giocare.

Primi giochi in progetto: **tennis tavolo, pickleball, golf, bowling**. Il primo da sviluppare si sceglie con i dati
delle prove sul telefono (`docs/SPORTS_COMPARISON.md` §4.1).

## Stato (29/11/2026)

| Parte | Stato | Validazione |
|---|---|---|
| Base comune del movimento (`packages/platform/`): contratti, riferimenti e assi, 3 primitive, sessione del controller, parametri a strati, replay | scritta e provata (55 prove, dati veri Android come riferimento) | L0 |
| Protocollo dei messaggi, servizio di abbinamento (locale e Cloudflare), rete del browser (WebRTC) | scritti e provati | L0 · L1 |
| Pagina del telefono (avviso di sicurezza, sensori, rilevazione degli assi) e pagina dello schermo (QR, dati in tempo reale) | scritte e provate nel browser con un telefono **simulato** | L1 |
| Sito online su Cloudflare | configurazione pronta, non ancora pubblicato (`docs/PUBBLICAZIONE.md`) | — |
| Giochi | progetto (`docs/*_GAME_DESIGN.md`) | — |

Livelli di validazione: L0 prove automatiche · L1 browser in sviluppo · L2 Android dell'utente a casa · L3 altri
Android · L4 iPhone (in attesa di un dispositivo) · L5 altre persone. Dettaglio e diario in `docs/VALIDAZIONE.md`.
**Niente è considerato validato perché funziona in sviluppo.**

## Come provare

Serve Node.js 22.12 o successivo.

```bash
npm ci
```

```bash
npm test
```

```bash
npm run dev
```

```bash
npm run e2e
```

`npm test` esegue le prove automatiche (L0); `npm run dev` costruisce le pagine e apre il sito in locale su
`http://127.0.0.1:8787` (il telefono vero ha bisogno dell'HTTPS: usa il sito online); `npm run e2e` prova nel browser
lo schermo con due telefoni simulati (L1, serve Chromium con Playwright).

## Struttura

```text
packages/platform/   base comune (moduli puri, senza DOM)    → README del pacchetto
test/                prove e dati veri di riferimento
docs/                progetto, decisioni, validazione, giochi → docs/README.md
```

Inoltre: `packages/protocol` (messaggi), `packages/net` (collegamento nel browser), `apps/controller` (pagina del
telefono), `apps/screen` (pagina dello schermo), `services/signal` (abbinamento), `tools/e2e` (prove nel browser),
`wrangler.jsonc` (Cloudflare).

## Principi

- Il telefono decide, lo schermo mostra: i gesti si riconoscono sul telefono con tutti i campioni a 60 Hz.
- Nessuna supposizione sui dispositivi: ordine degli assi e segno si rilevano dai dati; iPhone progettato dalle
  specifiche e dichiarato «in prova» finché non è verificato.
- Sicurezza d'uso: laccio da polso sempre raccomandato con un avviso chiaro, mai un blocco; nessun gioco chiede di
  lanciare il telefono.
- Privacy: nessun dato personale per giocare; telemetria anonima e solo con consenso.

Per chi sviluppa (persone o agenti): `CLAUDE.md` e `docs/AGENT_HANDOFF.md`.

## Rapporto con il simulatore di tennis

SimulatorHub è un progetto **indipendente** dal simulatore di tennis NATPF (`sporcellifitp/fitp-simulator`, prodotto per
la fiera): non ne importa codice e non lo modifica. Da quel progetto vengono solo lezioni, misure e alcuni campioni veri
dei sensori, riscritti qui con la provenienza (`docs/MULTISPORT_AUDIT.md`).
