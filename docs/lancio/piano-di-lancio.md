# Piano di lancio di Desco (aggiornato il 17/12/2026)

Vale dal 17/12/2026. Sostituisce la sezione «Prima di pubblicare» di `docs/campagna/LEGGIMI.md` per tutto ciò che non
è la produzione dei video (per quella valgono ancora `docs/campagna/strategia-video.md` e `direzione-creativa.md`).
Pagina privata con le scelte da fare, in forma visiva: vedi il diario di `docs/AGENT_HANDOFF.md`, passo 104.

## 1. La scelta di fondo: si lancia il sito, non le app

Sergio, 17/12: «non ho tempo per far pubblicare l'app». **Desco si lancia solo come sito**, aperto dal browser:

- nessuna app nel Play Store o nell'App Store; l'app Android (`apps/android`) e quella della TV Samsung
  (`apps/tv-samsung`) restano nel repository, ferme, e non compaiono nella campagna;
- il telefono apre l'indirizzo del sito (QR sulla TV, link nell'invito, link nella bio dei social);
- la TV mostra il tavolo in uno di questi modi, tutti già nel codice:

| Come arriva il tavolo sulla TV | Che cosa serve | Stato oggi |
|---|---|---|
| Browser della TV (smart TV): si apre il sito e si tocca «Usa questo schermo come TV» | una TV con il browser | provato da Sergio su una TV vera il 14/12 («si vede bene») |
| Computer collegato alla TV (cavo HDMI) | un computer | come sopra, è la stessa pagina |
| Chromecast o Google TV da **Chrome sul computer** | Chrome, stessa rete Wi‑Fi | funziona con qualsiasi pagina (Presentation API); provato solo con una TV finta nelle prove |
| Chromecast o Google TV da **Chrome su Android**: al tavolo si tocca «Collega la TV» | il ricevitore «Desco» registrato da Google (`CAST_APP_ID` 6FCB88E9, G16) | **oggi funziona solo sui dispositivi registrati come prova**: il ricevitore non è pubblicato e punta ancora all'indirizzo workers.dev (§3, passo A3). Dal 18/12 la TV scrive comunque «apri desco.games» e il suo QR porta lì |
| iPhone e iPad: AirPlay, «Duplica schermo» | una Apple TV o una TV con AirPlay | quel telefono diventa il tavolo; le carte stanno sugli altri telefoni. DA VERIFICARE SU IPHONE |

Senza il ricevitore pubblicato, chi ha un telefono Android e un Chromecast (il caso più comune in Italia) non riesce a
collegare la TV dal telefono: è la cosa che la campagna promette. Per questo la pubblicazione del ricevitore è un
passo obbligatorio prima del primo post.

**Scritta della TV al tavolo** (scelta di Sergio del 17/12, fatta): la pillola in «Dove si vede il tavolo» dice
«Collega la TV» finché la TV non è collegata, poi «TV collegata». Fino a 410 px di larghezza le due pillole non hanno
l'icona, perché altrimenti «Collega la TV» usciva dal riquadro (provato a 360, 390 e 412 px).

## 2. Il dominio

Ricerca del 17/12 nei registri (RDAP), nel DNS pubblico e sulle pagine dei domini. «Libero» vuol dire che il registro
non lo conosce: il prezzo vero (e se è un nome «premium», più caro) si vede solo al momento dell'acquisto.

| Dominio | Stato il 17/12 | Prezzo indicativo | Note |
|---|---|---|---|
| **desco.games** | **libero** | circa 29 $ l'anno su Cloudflare Registrar (listino di terzi, da confermare) | si compra nello stesso account Cloudflare del sito: collegamento al Worker in pochi minuti |
| giocadesco.it | libero | circa 10-15 € l'anno da un registrar italiano | .it non si compra su Cloudflare: si compra altrove e si punta a Cloudflare |
| desco.casa | libero | circa 10 $ l'anno su Cloudflare | suona italiano («a casa»), poco conosciuto come estensione |
| desco.club, desco.party, desco.fun, desco.cards | liberi | da 5 a 33 $ | meno adatti |
| desco.it | registrato, parcheggiato (parklogic) | sconosciuto | forse in vendita: si può chiedere un prezzo, tempi lunghi |
| desco.io | registrato, in vendita su Afternic | 6.988 $ | troppo caro per il lancio |
| desco.app | registrato nel 2025, in vendita come «premium» | sconosciuto | |
| ildesco.it | registrato, in vendita su Nidoma | sconosciuto | |
| desco.com, desco.net, desco.org, desco.eu, desco.tv, desco.online | registrati e in uso | — | desco.com è di Desco Industries (prodotti antistatici, USA) |

**Proposta**: **desco.games** come indirizzo del sito (libero, si compra e si collega subito su Cloudflare, dice
«giochi» anche a chi non conosce la parola «desco»). In più, se si vuole un indirizzo italiano da dire a voce,
**giocadesco.it** che rimanda a desco.games (un secondo dominio costa poco e non cambia niente nel codice).

**Marchio**: una ricerca sul web non trova un marchio «Desco» per giochi o app. Esistono un piccolo gioco «Desco» su
Steam (un clicker, uscito l'11/11/2025) e un'app di una catena di negozi brasiliana, «Clube Desco». La ricerca nelle
banche dati ufficiali (EUIPO eSearch, UIBM, classi 9, 28, 41 e 42) non è stata fatta: dal nostro ambiente le banche
dati rifiutano le richieste automatiche. Sergio la fa in 5 minuti su https://euipo.europa.eu/eSearch e
https://uibm.mise.gov.it/bancadati, oppure la chiede a un consulente insieme al deposito.

**Che cosa è cambiato nel codice con il dominio nuovo** (18/12, dopo la foto della TV di Sergio: la TV diceva ancora
«apri simulatorhub…» e il QR portava lì, perché il ricevitore Cast apre la pagina dal vecchio indirizzo):

- il Worker rimanda con un 301 a `https://desco.games` le pagine chieste sul vecchio indirizzo `*.workers.dev`, con lo
  stesso percorso, la stessa query e lo stesso `#/t/CODICE`: i link e i QR già mandati portano sul dominio. Vale solo in
  produzione (variabile `INDIRIZZO_PUBBLICO` in `wrangler.jsonc`); staging, anteprime e sviluppo non cambiano. Restano
  sul vecchio indirizzo l'API, i WebSocket, i file della pagina, il ricevitore Cast (`/?ricevitore=cast`: non è
  verificato che il Chromecast segua un 301) e l'app Android già installata (`services/signal/src/worker.js`,
  `versoIlDominio`; prove in `test/signal/dominio.test.mjs`);
- le pagine danno agli altri sempre `desco.games`: QR della TV e di «Invita», link d'invito, link delle leghe, QR
  dell'abbinamento della TV, frasi «apri …», anche quando la pagina è aperta dal vecchio indirizzo (ricevitore Cast,
  pagina dal service worker). In sviluppo il QR porta ancora al server locale (`apps/hub/src/indirizzo.js`; prove in
  `test/hub/indirizzo.test.mjs`);
- l'app Android (ferma) apre `https://desco.games/` dalla prossima build; le schermate della campagna escono con
  `desco.games` sulla TV senza scrivere `SITO`.

Cambiano fuori dal codice: il ricevitore Cast (§3, passo A3), il QR delle grafiche.

## 3. I passi prima del primo post

Chi fa che cosa. «Sergio» vuol dire che serve il suo account o una sua decisione; «agente» che lo fa un agente nel
repository.

### A. Sito e TV (Sergio, circa un'ora)

1. **Comprare il dominio**: fatto il 18/12. desco.games è comprato su Sav.com, con i nameserver di Cloudflare.
2. **Collegarlo al Worker**: fatto il 18/12. Workers & Pages → `simulatorhub` → **Domains** → **+ Add Domain** →
   `desco.games`. Il www non si aggiunge lì, perché il pannello lo prende per un dominio nuovo («Onboard domain»): si fa
   con un record DNS `CNAME www → desco.games` (proxied) e la regola **Rules → Templates → Redirect from WWW to root**,
   che manda `www.desco.games/…` su `desco.games/…` con un 301. Provato il 18/12: TV e telefono si siedono allo stesso
   tavolo su https://desco.games, e la TV scrive «apri desco.games». Il vecchio indirizzo workers.dev resta acceso,
   così i link già mandati funzionano, ma non si usa in pubblico; dal 18/12 le sue pagine passano da sole su
   desco.games (§2).
3. **Ricevitore Cast** (Sergio, circa 15 minuti, più l'attesa di Google che nessuno dichiara: va fatto per primo).
   Oggi il ricevitore «Desco» apre la pagina dal vecchio indirizzo workers.dev. Dal 18/12 la TV scrive comunque
   «apri desco.games» e il QR porta lì, ma il ricevitore va spostato sul dominio e pubblicato: solo un'app pubblicata
   funziona su tutti i Chromecast, non solo su quelli registrati come prova. I passi, in ordine:
   1. Apri https://cast.google.com/publish con l'account Google con cui hai registrato «Desco» l'08/12.
   2. Nella pagina **Overview** (o **Applications**) tocca l'**Application ID** di «Desco», `6FCB88E9`, oppure
      **Edit** sulla sua riga.
   3. Nel campo **URL** cancella l'indirizzo vecchio e scrivi `https://desco.games/?ricevitore=cast`. Il pezzo
      `?ricevitore=cast` serve: senza, la TV apre la pagina normale e non riceve il tavolo dal telefono.
   4. Completa le informazioni che servono per pubblicare: in **Sender Details** il **Web site URL**
      `https://desco.games`; in **Listing Details** la **Category** (per esempio Games) e i paesi (**All countries**,
      oppure **Only in selected countries** con l'Italia); il **Title** (al massimo 50 caratteri: «Desco»); la
      **Description** (al massimo 80 caratteri, proposta: «I giochi di carte di sempre: le carte sul telefono, il
      tavolo sulla TV.»); in **Graphics** l'icona da 512 × 512 pixel (`apps/public/icon-512.png`). Mettere l'app
      nell'elenco di Google (chromecast.com/apps) è una scelta tua: per far funzionare «Collega la TV» non serve.
   5. Tocca **Save**.
   6. Torna su **Overview** e tocca **Publish** sulla riga di «Desco». Se manca qualcosa, la pagina dice che cosa:
      tocca **Edit**, completa, **Save** e di nuovo **Publish**. Nell'anteprima tocca **Publish**.
   7. Prova: Chrome su Android, apri https://desco.games, apri un tavolo, tocca «Collega la TV» e scegli la TV. La TV
      mostra il tavolo con «apri desco.games». Se dopo qualche ora la TV non si collega, dillo all'agente.

   Nomi dei campi e dei pulsanti dalla guida di Google «Registration» (riletta il 18/12/2026, link in fondo); le
   schermate della console non le ha viste nessun agente, quindi possono avere parole un po' diverse. Secondo la
   guida le modifiche valgono solo dopo **Publish** (o una nuova pubblicazione), e Google non dice quanto tempo serve.
   Non è verificato se un dispositivo registrato come prova vede l'indirizzo nuovo prima della pubblicazione.
4. **Piano di Cloudflare**: con il piano gratuito il sito regge 100.000 richieste al giorno, e i tavoli 100.000 righe
   scritte al giorno. Oltre, le operazioni dei tavoli possono fallire fino alla mezzanotte UTC (pagina dei prezzi dei
   Durable Objects, letta il 17/12). Un lancio che va bene ci arriva. **Proposta: Workers Paid (5 $ al mese) prima del
   primo post.** La decisione e la spesa sono di Sergio.
5. **Indirizzo email di contatto** sul dominio (per la privacy): Cloudflare Email Routing (gratuito) inoltra per
   esempio `privacy@<dominio>` alla casella di Sergio.

### B. Privacy e cookie con Iubenda (Sergio sceglie, l'agente prepara)

Decisione di Sergio del 17/12: informativa privacy e cookie policy si fanno con **Iubenda**.

1. **Chi è il titolare del trattamento** (persona fisica o società o ente, con nome, indirizzo ed email): senza questo
   Iubenda non genera niente. Se è un'impresa, nel sito vanno anche partita IVA e i dati dell'art. 7 del D.Lgs.
   70/2003 (nome, indirizzo, email).
2. **Piano di Iubenda: Essentials** (circa 5-6 € al mese, 25.000 pagine viste, fino a 20 servizi, prova di 14 giorni).
   Il piano Free non basta: non dà il «link diretto» alla privacy policy (solo il pulsante con la finestra di Iubenda,
   cioè uno script nel sito), tiene al massimo 3 servizi e porta il marchio di Iubenda. Advanced (circa 20-22 € al
   mese) serve solo per i Termini generati da Iubenda. Letto sulle guide di Iubenda il 18/12/2026
   (help 1087 «Integrazione della privacy policy via link diretto», 604 «Limitazioni del piano Free», pagina prezzi).
   **Passi per Sergio** (nomi dei pulsanti dalle guide; le schermate per aggiungere il sito e il campo del titolare
   non sono state viste): «Inizia gratis» e account → «Inizia la generazione» (Desco, `https://desco.games`,
   italiano) → piano Essentials → «Modifica» sulla privacy policy: dati del titolare ed email → servizi: Cloudflare
   (e Google Cast se c'è nell'elenco; se no il testo lo scrive l'agente) → riquadro Cookie Policy: «Attiva cookie
   policy», solo cookie tecnici, «Salva le modifiche», **nessun banner** → «Integra» → «Link diretto» su privacy e
   cookie policy → i due indirizzi all'agente, che li mette nell'app.
3. **Che cosa dichiarare a Iubenda** (inventario fatto sul codice il 17/12, con gli account spenti):
   - **Hosting e rete: Cloudflare** (Workers, Durable Objects, log di Workers Logs). Cloudflare è responsabile del
     trattamento: il suo DPA si accetta dal pannello. I dati possono passare fuori dall'UE (Cloudflare aderisce al Data
     Privacy Framework).
   - **Tavolo**: nome scelto, animale, colore e un codice del telefono reso irriconoscibile (impronta SHA-256), solo
     per giocare; si cancellano 6 ore dopo l'ultima mossa senza nessuno collegato. Niente IP, niente posizione.
   - **Leghe tra amici**: nome, punti e partite di ognuno; si cancellano 30 giorni dopo la fine o dopo 90 giorni
     senza partite; chi apre la lega la può cancellare subito.
   - **Google Cast**: solo quando si tocca «Collega la TV» con Chrome su Android, il browser scarica la libreria di
     Google (Google vede l'indirizzo IP del telefono).
   - **Memoria del telefono** (localStorage, sessionStorage, cache del sito): solo tecnica e di funzionamento (nome,
     animale, preferenze, posto al tavolo, cammino, sito senza rete). **Nessun cookie, nessuna statistica, nessuna
     pubblicità, nessun tracciamento.**
   - **Età**: gli ospiti non danno l'età; non c'è una chat libera; i nomi passano da un filtro.
4. **Banner dei cookie**: con soli strumenti tecnici le linee guida del Garante (10/06/2021) chiedono un'informativa,
   non un banner. Quindi **niente Cookie Solution di Iubenda** finché non si accendono statistiche o pubblicità. Da
   controllare prima: che nel pannello di Cloudflare non siano accesi Web Analytics o Zaraz sul dominio.
5. **Dove si mettono i testi**: link alle pagine di Iubenda (nessuno script di Iubenda nel sito, così non si
   aggiunge un servizio esterno) dal menu «?» → «Come funziona» → «Altro» e dall'Inizio. L'agente sostituisce i link.
6. **Da sistemare subito (agente)**: la bozza dentro l'app (`apps/hub/src/conto.js`, `TESTI.privacy`, raggiungibile da
   «Come funziona») dice cose che oggi **non sono vere** per gli ospiti: «il nome e l'animale restano salvati solo sul
   tuo telefono» (vanno al tavolo e agli altri giocatori), «I dati stanno in Europa» (la produzione non ha la
   giurisdizione UE), «conserviamo un codice anonimo… 12 mesi» (con gli account spenti non si conserva niente).
   Proposta: finché non ci sono i testi di Iubenda, l'app mostra un riassunto corretto (sopra) oppure niente.
7. **Da controllare nel pannello (Sergio)**: che cosa scrive Cloudflare in Workers Logs a ogni richiesta (c'è l'IP?).
   Se c'è e non serve, si spengono i log delle richieste e restano solo le righe nostre, già ripulite.
8. **Pagine vecchie (agente)**: `/screen/` e `/controller/` del vecchio progetto sportivo sono ancora pubblicate (non
   collegate dall'app) e usano WebRTC con il server STUN di Cloudflare. Si tolgono dalla build prima del lancio.
9. **Parere di un legale**: consigliato prima del lancio pubblico, soprattutto per i minori. Obbligatorio prima di
   accendere account, negozio o qualsiasi cosa che muova denaro (G10, G19).

### C. Prove sui dispositivi veri (Sergio, mezz'ora)

Niente è stato provato su telefoni veri oltre al telefono Android di Sergio. Il minimo, con il dominio nuovo:

1. Android con Chrome → «Collega la TV» → Chromecast (dopo la pubblicazione del ricevitore).
2. Computer con Chrome → ⋮ → Trasmetti → Chromecast.
3. TV con il browser → «Usa questo schermo come TV» → QR → due telefoni.
4. iPhone: entrare al tavolo dal QR e giocare una mano (DA VERIFICARE SU IPHONE).
5. Un invito da lontano con «Manda il link», da una rete diversa.

### D. Campagna (agente, dopo A)

- Rifare schermate e video a 0 crediti (`tools/campagna/registra.mjs`, `monta.mjs`, `schermate.mjs`) con il dominio
  vero sulla TV: oggi si sfoca l'indirizzo provvisorio.
- Nei testi della campagna «apri <dominio> dal browser»: niente «scarica l'app».
- Restano valide le regole di `docs/campagna/LEGGIMI.md`: mai «soldi», «scommessa», «vincita»; «gratis» solo come
  scelta di lancio, mai «per sempre» (G19).

## 4. Calendario proposto (da approvare)

| Giorno | Che cosa |
|---|---|
| gio 17, ven 18 dic | Scelte di Sergio (dominio, titolare, piano Cloudflare, piano Iubenda); dominio comprato e collegato; ricevitore Cast aggiornato e pubblicato; Iubenda compilato |
| sab 19 dic | Link di Iubenda nell'app e bozza corretta, pagine vecchie tolte (agente); prove C (Sergio); schermate e video rifatti con il dominio (agente) |
| dom 20 dic | Primo post: «Come si comincia» (video a 0 crediti, scheda 9 di `strategia-video.md`), link nella bio |
| lun 21 dic | Lancio: trailer o pilota, se Sergio dà il via (`strategia-video.md`) |
| dal 22 dic | Il calendario del 15/12 di `docs/campagna/contenuti.md`, spostato di uno o due giorni, con i contenuti scelti da `strategia-video.md` |

Se il ricevitore Cast non è pubblicato entro il 19, la campagna parte lo stesso ma i video non mostrano «Collega la
TV» dal telefono Android: mostrano la TV con il browser o il computer.

## 5. Che cosa non è verificato

- Prezzi dei domini (listino di terzi) e di Iubenda (pagine del listino lette il 17/12): si vedono al momento
  dell'acquisto.
- Marchio «Desco» nelle banche dati ufficiali.
- Tempi di pubblicazione del ricevitore Cast, e se il Chromecast segue un 301 quando apre il ricevitore (per questo
  il Worker non rimanda `/?ricevitore=cast` al dominio).
- Che cosa registra Cloudflare nei log e se Web Analytics o Zaraz sono accesi.
- Dove stanno davvero i tavoli e le leghe (senza giurisdizione: Cloudflare li crea vicino a chi apre).
- Tutto il resto del «Non verificato» di `docs/AGENT_HANDOFF.md`: iPhone, Chromecast vero, reti diverse.

## Fonti (lette il 17/12/2026)

- Google Cast, registrazione e pubblicazione (riletta il 18/12/2026 per i passi A3):
  https://developers.google.com/cast/docs/registration
- Cloudflare, limiti del piano gratuito dei Durable Objects: https://developers.cloudflare.com/durable-objects/platform/pricing/
- Cloudflare Registrar, estensioni vendute: https://www.cloudflare.com/tld-policies/ ; prezzi (listino di terzi):
  https://cfdomainpricing.com/
- Afternic, desco.io: https://www.afternic.com/domain/desco.io
- Garante privacy, linee guida cookie e altri strumenti di tracciamento del 10/06/2021:
  https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876
- Iubenda, prezzi: https://www.iubenda.com/it/prezzi/ ; FAQ: https://www.iubenda.com/it/help/7636-pricing-faqs/
- Gioco «Desco» su Steam: https://steambase.io/games/desco/info ; «Clube Desco»: https://apps.apple.com/app/id1645112759
