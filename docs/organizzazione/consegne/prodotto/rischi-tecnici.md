# Rischi tecnici del giorno del lancio (PRD)

Scritto il 17/12/2026. In ordine di gravità: prima ciò che ferma tutti, poi ciò che ferma una parte delle persone.
Per ogni rischio: che cosa ho **verificato** (nel codice letto oggi o sulla pagina citata), che cosa **suppongo**, il
segnale che lo rivela e la contromisura. I numeri delle voci rimandano a `pronti-al-lancio.md`.

Fonti lette oggi: limiti dei Durable Object, https://developers.cloudflare.com/durable-objects/platform/pricing/ ;
limiti dei Workers, https://developers.cloudflare.com/workers/platform/limits/ .

## 1. Limiti del piano gratuito superati (gravità: altissima)

- **Verificato**: 100.000 righe scritte al giorno dai Durable Object, 100.000 richieste al giorno al Worker per tutto
  l'account, ripartenza alle 00:00 UTC; oltre, le operazioni «possono fallire con un errore» e il Worker risponde 1027.
  Ogni mossa scrive il tavolo intero e quasi sempre sposta la sveglia (`services/table/src/durable.js`, `save`): fino a
  due righe per mossa. Anche le partite da soli contro il computer passano dal server (`apps/hub/src/main.js`,
  `openTable`). L'account è lo stesso del simulatore di tennis (`docs/PUBBLICAZIONE.md`). Il 15/12 un solo tavolo con
  una TV lasciata accesa ha superato le 100.000 scritture; la correzione è nel codice e la sua prova è verde oggi
  (`test/table/sveglia.test.mjs`).
- **Suppongo**: circa 220 righe per una Briscola e quindi circa 450 partite al giorno prima del blocco; meno di venti
  partite di Mercante in rete. È un conto fatto sulle medie delle partite simulate, non una misura in produzione. Non
  so che cosa vede di preciso una persona a metà partita quando la scrittura fallisce: mi aspetto che la mossa non
  passi e che il tavolo resti fermo fino all'una di notte.
- **Segnale**: nel pannello di Cloudflare le righe scritte del giorno salgono oltre 60.000 prima di sera; nei log
  compaiono errori dei Durable Object; le persone scrivono «Non riesco ad aprire il tavolo».
- **Contromisura**: Workers Paid prima del primo post (scelta di Sergio, voce 2). Se si resta sul piano gratuito:
  voce 13 prima del lancio (da soli si gioca nel browser quando il server non apre il tavolo) e Mercante in rete
  guardato a parte. Nel giorno del lancio qualcuno legge le metriche ogni ora (voce 8).

## 2. Una pubblicazione sbagliata nel giorno del lancio (gravità: alta)

- **Verificato**: ogni push sul ramo `claude/vibrant-cerf-nvguw5` va in produzione da solo (`CLAUDE.md`,
  `docs/PUBBLICAZIONE.md`). Più agenti lavorano sullo stesso ramo. Dal sito non si legge quale commit è pubblicato.
- **Suppongo**: il ritorno alla versione di prima dal pannello di Cloudflare funziona anche con i Durable Object, finché
  la versione nuova non ha cambiato le loro migrazioni. Non l'ho provato.
- **Segnale**: il comando di controllo (voce 8) fallisce subito dopo un push; schermata bianca; errori nei log.
- **Contromisura**: ramo fermo dal 19/12 sera (voce 12), solo correzioni con prove verdi; procedura di ritorno scritta
  e provata una volta fuori dalla produzione.

## 3. Tavoli aperti a ripetizione da un programma (gravità: alta sul piano gratuito, media su quello a consumo)

- **Verificato**: in produzione l'apertura dei tavoli non ha un limite di frequenza (`wrangler.jsonc` non ha binding
  di limite al livello principale; `services/signal/src/worker.js` controlla solo l'origine, che un programma può
  scrivere a mano). Ogni tavolo aperto scrive almeno due righe e resta 6 ore.
- **Suppongo**: che qualcuno lo faccia davvero nei primi giorni è poco probabile. Sul piano a consumo diventerebbe una
  spesa piccola, non un blocco.
- **Segnale**: richieste a `/api/tavoli` molto sopra il numero delle visite; righe scritte che salgono senza partite.
- **Contromisura**: voce 14 (limite di frequenza); nell'emergenza una regola dal pannello di Cloudflare sul dominio.

## 4. Browser delle TV (gravità: alta per la promessa, perché la TV è il cuore del prodotto)

- **Verificato**: il CSS è scritto per Chromium 94-108 e c'è un avviso per i browser troppo vecchi
  (`apps/hub/index.html`, `browser-vecchio.js`); le prove nel browser possono usare Chromium 94 per la TV. Sergio ha
  visto il tavolo su una TV vera il 14/12 (piano di lancio §1). Lo script dell'hub pesa 1,19 MB in un file solo.
- **Suppongo**: su TV Samsung e LG più vecchie del 2021 il sito non parte o parte lento; la Samsung UE32J6300 del 2015
  di Sergio probabilmente non lo apre (`docs/qa/prova-su-telefoni-e-tv.md`). Scrivere un indirizzo con il telecomando
  è faticoso: molte persone rinunceranno lì. Non ho misure dei tempi di avvio su nessuna TV.
- **Segnale**: segnalazioni «pagina bianca sulla TV», «si vede a metà», «è lento».
- **Contromisura**: dominio corto (voce 1); nei contenuti le tre strade in ordine (Chromecast, computer con HDMI,
  browser della TV); una risposta pronta per SOC con le strade alternative; raccolta di marca e anno della TV in ogni
  segnalazione (`priorita.md`).

## 5. Cast: «Collega la TV» non trova la TV (gravità: alta se la campagna lo mostra)

- **Verificato**: su Android si usa il Cast SDK con l'identificativo `6FCB88E9`; il ricevitore è la stessa pagina con
  `?ricevitore=cast`; il ricevitore tiene acceso lo schermo senza video con `disableIdleTimeout`
  (`apps/hub/src/cast.js`). Da iPhone Chromecast non si può usare dal web. Il ricevitore oggi non è pubblicato e punta
  al vecchio indirizzo (piano di lancio §1 e §3).
- **Suppongo**: la pubblicazione di Google richiede da ore a giorni; il Chromecast non chiude il ricevitore dopo
  qualche minuto (il codice lo chiede, ma su un Chromecast vero non è mai stato provato); i Chromecast di prima
  generazione e alcune TV con Google TV potrebbero comportarsi in modo diverso; Samsung Internet e Firefox su Android
  non hanno Cast e ricadono sulla spiegazione del computer.
- **Segnale**: «nessuna TV trovata» da telefoni non registrati come prova; TV che torna alla schermata iniziale a metà
  partita.
- **Contromisura**: voce 3 per prima; prova C1 su un telefono non registrato; se il 19/12 non è pubblicato, i contenuti
  mostrano la TV col browser o col computer (ripiego del piano di lancio).

## 6. iPhone (gravità: alta per numero di persone, sconosciuta per probabilità)

- **Verificato**: nessuna prova su un iPhone vero, mai. Esistono solo le prove in WebKit simulato. Su iPhone non c'è
  «Collega la TV» con Chromecast, c'è lo schermo duplicato.
- **Suppongo**: i punti deboli tipici di Safari che potrebbero toccarci sono la barra che copre i tasti in basso, il
  trascinamento delle carte che fa scorrere la pagina, lo schermo che si spegne, l'audio che parte solo dopo un tocco,
  il WebSocket chiuso quando Safari va in secondo piano (il rientro automatico c'è nel codice, non è provato lì).
- **Segnale**: segnalazioni da iPhone; nelle prime ore, una persona con un iPhone che prova davanti a noi.
- **Contromisura**: voce 11 prima del primo post; finché manca, MKT e SOC non promettono l'iPhone; nelle segnalazioni
  si chiede sempre il modello del telefono.

## 7. Durable Object: partite che si fermano o si perdono (gravità: media)

- **Verificato**: un tavolo è un Durable Object con stato nello storage, WebSocket in ibernazione, una sola sveglia
  (`services/table/src/durable.js`); lo stato intero è riscritto a ogni mossa e mandato a tutti a ogni cambiamento; i
  messaggi oltre 4.096 caratteri chiudono il collegamento; un tavolo regge 30 persone e 4 TV (`TABLE_LIMITS`); 5.100
  simulazioni del 10/12 senza difetti (`docs/qa/partite-simulate.md`); la rete di sicurezza ferma una sveglia che suona
  più di 120 volte in un minuto.
- **Suppongo**: le partite lunghe (Scala 40, Burraco, Mercante in rete) hanno stati grandi: non ho misurato quanto
  pesano né quanto tempo di calcolo usa una mossa, e sul piano gratuito il tetto è 10 ms per richiesta. Una
  pubblicazione nuova riavvia i Durable Object: le partite dovrebbero riprendere dallo storage, non l'ho provato in
  produzione. Senza giurisdizione il tavolo nasce vicino a chi lo apre: per chi gioca dall'Italia mi aspetto ritardi
  bassi, non misurati.
- **Segnale**: avvisi «la sveglia si ferma» nei log; errori di tempo di calcolo superato; «la partita si è bloccata».
- **Contromisura**: niente pubblicazioni nelle ore dei post; una partita lunga di Scala 40 e una di Mercante in rete
  giocate sul sito vero prima del lancio guardando le metriche; Workers Paid alza anche il tetto del tempo di calcolo
  (da confermare sul listino).

## 8. Carico sulle pagine (gravità: bassa)

- **Verificato**: le pagine sono file statici serviti da Cloudflare; la pagina principale passa dal Worker una volta
  (`services/signal/src/worker.js`); dopo la prima visita il service worker tiene i file sul telefono.
- **Suppongo**: i file statici reggono qualsiasi traffico realistico del lancio; ogni visita costa almeno una richiesta
  al Worker, quindi 100.000 visite al giorno toccherebbero il limite gratuito anche senza partite.
- **Segnale**: richieste al Worker vicine al limite; errore 1027.
- **Contromisura**: la stessa del rischio 1.

## 9. Informazioni sbagliate sui dati (gravità: alta per la conformità, nessun effetto sul gioco)

- **Verificato**: la bozza dell'informativa nell'app dice tre cose non vere (voce 5); le pagine vecchie pubblicate usano
  un server STUN che nessun testo nomina (voce 4).
- **Segnale**: non ce n'è uno automatico. Lo trova chi legge.
- **Contromisura**: voci 4, 5, 6 e 9 prima del primo post, con il sì di LEG.

## Che cosa non ho verificato in nessun modo

Il comportamento vero di Cloudflare oltre i limiti; le quantità comprese in Workers Paid; i tempi di Google per il
ricevitore; qualsiasi dispositivo vero (iPhone, Chromecast, TV, reti diverse); i tempi di avvio della pagina; che cosa
scrivono i log di Cloudflare; le prove nel browser di oggi (`npm run e2e:hub` non lanciato, motivo in
`pronti-al-lancio.md`).
