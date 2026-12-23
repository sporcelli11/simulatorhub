# Punti per il legale (elenco unico)

Ultimo aggiornamento: 19/12/2026 sera (G28). Questo file raccoglie in un posto solo le domande che un avvocato deve guardare.
Non è un parere: chi lo ha scritto non è un avvocato. Ogni punto dice che cosa fa Desco oggi (verificato nel codice o
sul sito pubblicato), che cosa chiedere e dove sono i dettagli.

Stato: il 19/12/2026 un amico legale di Sergio ha letto informativa e termini e ha detto che **per ora vanno bene
così** (a voce, non per iscritto). Le domande qui sotto restano aperte per una rilettura vera.

**Risposte del legale riportate da Sergio la sera del 19/12/2026 (G28 in `docs/DECISIONI.md`)**, a voce:

- **Punti 1 e 4**: per gli strumenti che tracciano le visite serve il consenso, e il banner dei cookie ci vuole sempre.
  Il banner deve dire con quali strumenti e come si contano le visite. Fatto il 19/12 sera: riquadro «Cookie e
  statistiche» di Desco, senza script esterni, con «Rifiuta» e «Accetta» grandi uguali e il link all'informativa sui
  cookie di Iubenda; nomina lo strumento (Workers Analytics Engine di Cloudflare) e che cosa conta (visita, tipo di
  dispositivo, link da cui si arriva). Senza «Accetta» il sito non manda niente di tutto questo. Da far rileggere: il
  testo del riquadro (`apps/hub/src/consenso.js`, TESTI_CONSENSO) e il fatto che sulla TV, dove niente si conta, il
  riquadro non c'è. L'informativa sui cookie di Iubenda non elenca Analytics Engine (il piano Essentials non permette
  servizi personalizzati, punto 13).
- **Punti 1 e 3, niente dati negli USA**: Web Analytics è bloccato dal 19/12 sera (CSP obbligatoria per gli script,
  `apps/public/_headers`; resta da spegnere nel pannello di Cloudflare, lo fa Sergio) e il registro delle richieste con
  IP e posizione è spento (`invocation_logs: false` in `wrangler.jsonc`). Restano Cloudflare come rete e server (società
  USA, server anche fuori dall'UE: inevitabile finché il sito sta su Cloudflare) e i servizi elencati in
  `docs/piattaforma/12-fornitori-e-spegnimento.md`.
- **Punto 7, minori**: chi ha meno di 14 anni gioca come ospite e **non si traccia**. Dal 19/12 sera l'ospite non lascia
  sul server nessun codice che lo riconosce (G28.7).
- **Punti 14-17, fornitori e documenti**: per ora non servono, ma ogni fornitore va tenuto in un elenco con il modo di
  spegnerlo: `docs/piattaforma/12-fornitori-e-spegnimento.md`.
- **Punto 18**: il film 1 esce **senza** etichetta AI; per Sergio non c'è problema con il bambino e con le persone
  generate. Rischio scritto nel pacchetto del 20/12 (§0 e §C.11): le regole di TikTok e Meta chiedono l'etichetta e le
  piattaforme possono metterla da sole o togliere il video.
- **Punto 19**: la frase «Oggi si gioca gratis.» non si usa (non piace a Sergio).

## A. Statistiche, cookie e strumenti di misura (nuovi del 19/12/2026)

1. **Cloudflare Web Analytics: serve il consenso?**
   - Che cosa fa: Cloudflare lo ha acceso da solo sul dominio dal 18/12/2026. Una riga di script
     (`static.cloudflareinsights.com/beacon.min.js`) gira nella pagina, legge i tempi di caricamento del browser e manda
     a `desco.games/cdn-cgi/rum` le pagine viste, il sito di provenienza, il paese, il tipo di dispositivo e di browser.
   - Verificato sul sito il 19/12: non scrive cookie, localStorage, sessionStorage né IndexedDB. Cloudflare dichiara
     che non raccoglie dati personali dei visitatori e che non registra la parte dell'indirizzo dopo il «?»
     (documentazione di Cloudflare, non verificabile da qui).
   - Oggi è dichiarato nell'informativa dell'app («I tuoi dati in breve») e su Iubenda (servizio «Cloudflare Web
     Analytics», luogo del trattamento USA).
   - **Domanda**: basta l'informativa (strumento di misura senza identificativi, come le statistiche aggregate delle
     linee guida del Garante del 10/06/2021) o serve un consenso prima di caricarlo (art. 122 del Codice privacy;
     linee guida EDPB 2/2023 sull'art. 5(3) della direttiva ePrivacy, che considerano anche gli script che leggono dati
     dal dispositivo)? Se serve il consenso, la scelta più semplice è spegnerlo (pannello di Cloudflare, un clic, si può
     riaccendere): i conteggi del punto 2 bastano per la campagna.
2. **Conteggi di Desco (Workers Analytics Engine): sono davvero fuori dal GDPR?**
   - Che cosa fa: il server conta visite, social o invito da cui si arriva, tavoli aperti, partite cominciate e finite,
     gioco, numero di persone e di computer al tavolo, registrazioni ed email confermate. Ogni conteggio è un punto con
     parole fisse e numeri; **niente** IP, user agent, nome, id dell'account, codice del tavolo o identificativo della
     persona. Restano 3 mesi su Cloudflare. Sul telefono non si salva niente: la campagna arriva dal link (`utm_*`) e
     resta nella memoria della pagina finché è aperta.
   - Dettagli: `docs/piattaforma/11-statistiche.md` §2 e §5, codice in `services/api/src/statistiche.js`.
   - **Domanda**: con questi campi i dati sono anonimi (considerando 26 del GDPR) anche quando i numeri sono piccoli
     (per esempio una sola registrazione in un giorno da un certo link)? Serve dirlo nell'informativa come oggi o basta
     meno?
3. **Registro delle richieste (Workers Logs, 7 giorni): base giuridica e trasferimento.**
   - Che cosa fa: Cloudflare tiene per 7 giorni ogni richiesta al server con indirizzo IP, città e coordinate
     approssimate, rete (ASN), user agent e indirizzo. Dal 19/12/2026 la parte dopo il «?» degli indirizzi è nascosta
     (`redact_query_string`). Serve per trovare errori e abusi. È nell'informativa dell'app.
   - **Domande**: va bene l'interesse legittimo alla sicurezza (art. 6.1.f) per 7 giorni? Il trasferimento negli USA è
     coperto dal DPA di Cloudflare e dal Data Privacy Framework (da verificare: Cloudflare risulta certificata, non
     controllato da qui)? Va scritto altro nell'informativa?
4. **Banner dei cookie: serve?**
   - Oggi Desco **non ha** un banner: i cookie sono solo quelli tecnici dell'account (`tavolata.session_token`, HttpOnly,
     Secure, SameSite=Lax); nella pagina per registrarsi gira Turnstile di Cloudflare contro i robot (che cosa scrive nel
     browser non è controllato); sul telefono restano nome, animale, preferenze e cammino, tutto per far funzionare il
     gioco. Iubenda ha la «cookie solution» ma non è installata sul sito.
   - **Domanda**: con quello che c'è oggi (e con Web Analytics, punto 1) basta l'informativa estesa senza banner?
5. **Link brevi per i profili social** (`desco.games/ig`, `/tt`, `/fb`, `/yt`, `/wa`): rimandano alla pagina con la
   campagna nel link e non scrivono niente. **Domanda**: nessuna nuova, salvo il punto 2.
6. **Statistiche della console di amministrazione** (nuove del 19/12 sera, `docs/backoffice/03-statistiche.md`).
   - Che cosa fa: (a) ai conteggi del punto 2 si aggiunge una parola sul tipo di dispositivo della visita (telefono,
     tablet, computer, TV), ricavata dallo user agent, che non si salva; (b) per gli **account** il database tiene i
     giorni in cui l'account ha aperto Desco (id dell'account e data, nient'altro), per contare gli attivi e quanti
     tornano. Si cancellano con l'account e dopo 13 mesi. Gli ospiti come persone non si contano mai (G28); il
     dispositivo si aggiunge solo alle visite, che si contano solo con «Accetta» nel banner.
   - **Domande**: per (b) basta l'interesse legittimo (statistiche interne del servizio) con una riga nell'informativa
     degli account? 13 mesi vanno bene?

## B. Account, minori e termini d'uso

Già scritti per esteso in `docs/legale/termini-d-uso.md` §5 (P1, P2, P3). In breve:

6. **Indirizzo del titolare** (art. 7 D.Lgs. 70/2003, art. 13 GDPR): oggi è piazza della Repubblica, 76125 Trani (BT),
   senza numero civico. Va bene così o serve l'indirizzo completo o un domicilio eletto?
7. **Minori**: giocano tutti, per registrarsi servono almeno 14 anni (art. 2-quinquies del Codice privacy). Un minore
   di 18 anni può accettare da solo i termini? L'ospite di ogni età senza account va bene così?
8. **DSA**: Desco ospita nomi al tavolo, nomi delle leghe e parole scritte da chi gioca. Bastano l'email come punto di
   contatto e la procedura «Segnalazioni e decisioni» dei termini?
9. **Clausole verso i consumatori** (art. 33 del Codice del consumo): responsabilità, modifiche e chiusura del servizio,
   sospensione dell'account, nuova accettazione quando cambiano i termini.
10. **Contratto di servizi digitali pagato con i dati** (D.Lgs. 173/2021, non letto): che cosa cambia nei termini?
11. **Gettoni e Descoin**: il testo tiene Desco fuori dal gioco con vincita in denaro? Che cosa va aggiunto prima di
    vendere qualcosa (G19: qualsiasi cosa che muove denaro passa prima da un legale)?
12. **Risoluzione delle controversie** dopo la fine della piattaforma ODR.
13. **Iubenda**: con il piano di oggi (Essentials) non si possono generare i termini (serve Advanced) né aggiungere
    servizi personalizzati (Neon, email di Cloudflare, controllo delle password su HIBP), che oggi sono scritti solo
    nell'informativa dell'app. **Domanda**: basta così o serve il piano superiore?

**Dal 23/12/2026** i termini sono riscritti in articoli numerati (`docs/legale/termini-d-uso.md` parte 2). I punti nuovi
(servizi digitali e preavviso delle modifiche, recesso online dell'art. 54-bis, provvedimenti e DSA, genitori, uso per
un'attività o un evento a pagamento) sono nella parte 8 di quel file. Il punto 10 ora ha gli articoli letti.

**Banner di Iubenda (22/12/2026)**: non si installa. Desco ha già il suo riquadro «Cookie e statistiche»; con quello di
Iubenda i riquadri sarebbero due, uno script esterno su ogni pagina (TV comprese) e il blocco automatico potrebbe fermare
Turnstile e Google Cast. **Domanda**: il riquadro di Desco salva la scelta solo sul dispositivo e non tiene un registro
dei consensi: basta, visto che le statistiche non riconoscono le persone?

## C. Fornitori e documenti del titolare

14. **Contratti con i fornitori (art. 28 GDPR)**: Cloudflare (sito, server, tavoli in UE, email, Turnstile, statistiche,
    registro), Neon (database in UE), GitHub (backup cifrati, pulizia notturna). Sergio deve accettare o scaricare i
    loro DPA? Elenco in `docs/piattaforma/07-dati-personali.md` §5.
15. **Registro dei trattamenti (art. 30)**: per una persona sola senza dipendenti serve? Il file
    `docs/piattaforma/07-dati-personali.md` può fare da base.
16. **Spegnimento di Desco**: sette domande (preavviso di 30 giorni promesso dai termini, email agli iscritti, che cosa
    tenere e per quanto, quanto restano informativa e privacy@, DPA, registro, profili social) in
    `docs/piattaforma/12-fornitori-e-spegnimento.md` §3.
17. **Valutazione d'impatto**: non sembra necessaria (niente dati particolari, niente profilazione, niente decisioni
    automatiche), ma va confermato, anche per i minori dai 14 anni.

## D. Campagna social (primo post previsto domenica 20/12/2026)

Dettagli in `docs/campagna/social/lancio-20-12.md` §C.11 e in
`docs/organizzazione/consegne/legale/controllo-materiali.md`.

18. **Persone generate con l'AI nei video** (G25): il film 1 «Ne manca una» ha adulti e un bambino generati, voce e
    musica generate. Esce con l'etichetta AI della piattaforma e la riga «Scene create con l’AI. Le schermate di Desco
    sono vere.». **Domande**: va bene il bambino generato in un video promozionale? L'etichetta e la riga bastano
    (AI Act, art. 50, obblighi di trasparenza in vigore dal 2/8/2026, da verificare sul testo; regole delle
    piattaforme)? Per i materiali nuovi è già deciso: solo adulti generati.
19. **«Oggi si gioca gratis.»**: la frase è ammessa solo nella risposta al commento «Quanto costa?» e solo con il sì di
    un legale e di Sergio. Con la monetizzazione prevista (G19), al presente e senza promesse sul futuro, è corretta
    verso i consumatori (pratiche commerciali, art. 20-23 del Codice del consumo; l'elenco nero vieta «gratuito» se poi
    si paga per l'essenziale)?
20. **Risposte ai commenti** su sicurezza e dati: «Le tue carte le vedi solo tu», «Al tavolo entra chi ha il codice o
    il link che mandi tu». Sono vere (controllate nel codice e nelle prove), ma vanno lette come affermazioni
    pubblicitarie.
21. **Musica e voce generate** con Higgsfield: licenza d'uso commerciale secondo i termini di Higgsfield (registro di
    VIS). Da confermare con il piano di Sergio.

## E. Che cosa NON è stato fatto (e perché)

- Nessuna clausola nuova inventata: i testi aggiunti il 19/12 descrivono solo quello che fa il codice.
- Nessuna certificazione o garanzia di conformità è scritta da nessuna parte.
- La Content Security Policy completa resta in prova (`Report-Only`); dal 19/12 sera è obbligatoria la parte sugli
  script (`script-src`, `object-src`, `base-uri`), che ferma Web Analytics. Il resto va provato prima sulla TV e su Cast.
- Web Analytics è bloccato dalla CSP; lo spegnimento nel pannello di Cloudflare è un clic di Sergio (il permesso
  dell'API non basta).
