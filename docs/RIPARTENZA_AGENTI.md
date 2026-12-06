# Ripartenza per gli agenti · Tavolata

Salvataggio del coordinatore del **06/12/2026, mattina** (sessione vicina al limite d'uso). Questo file dice:
- che cosa è fatto e che cosa è in corso;
- da dove ripartire e in che ordine;
- come si lavora;
- come si aggiorna il file, così il coordinatore che riprende sa subito che cosa hanno fatto gli altri.

Chi riprende legge prima questo file, poi `CLAUDE.md`, `docs/AGENT_HANDOFF.md` §0 e `docs/DECISIONI.md` (G13 sono le
ultime scelte dell'utente).

---

## 1. I primi cinque minuti

1. **Stato vero del repository.**
   - `git fetch origin claude/vibrant-cerf-nvguw5`
   - `git log --oneline -5 origin/claude/vibrant-cerf-nvguw5`

   Al salvataggio l'ultimo commit pubblicato è il commit di questo file, sopra `f5a14ec`. Se ce ne sono di più nuovi,
   qualcuno è andato avanti: leggi il **Registro** (§8).
2. **Rimetti i rami locali.** Non sono sul remoto, perché il push è permesso solo sul ramo pubblicato: sono salvati
   in pacchetti git dentro il repository.
   ```sh
   git fetch docs/handoff/rami-locali/ondate-06-12.bundle \
     unione/ondata3:unione/ondata3 ci/posti:ci/posti ci/conto:ci/conto ci/ritmo:ci/ritmo \
     ci/rete2:ci/rete2 ci/cucu-giro:ci/cucu-giro ci/varianti:ci/varianti ci/piattaforma:ci/piattaforma \
     ci/leghe2:ci/leghe2 prova/sigillo:prova/sigillo
   git fetch docs/handoff/rami-locali/infra-fondamenta.bundle infra/fondamenta:infra/fondamenta
   ```
3. **Una cartella di lavoro per ramo.**
   - `git worktree add /home/user/wt-<nome> <ramo>`
   - poi `npm ci` dentro la cartella, oppure un collegamento a un `node_modules` già installato.
4. **Prima di toccare qualcosa:** `npm test` deve essere verde sul ramo pubblicato (al salvataggio: 841 verdi, 1 da
   fare).

---

## 2. Regole dell'utente (parole sue, non si violano)

- Push solo su `claude/vibrant-cerf-nvguw5`, mai con prove rosse, mai `--force`. Mai `git stash` senza argomenti.
- Rifai sempre la build (`npx vite build`) prima delle prove nel browser. Dopo, ripristina le schermate con
  `git checkout -- tools/e2e/out && git clean -fdq tools/e2e/out`. Non si committano mai.
- Il repository è pubblico: niente schermate dei concorrenti, niente segreti.
- Le decisioni dell'utente si mostrano sempre in forma visiva, in una pagina privata (artifact), con schermate vere.
- Mai le parole «soldi», «scommessa», «vincita»: si usano i gettoni.
- CSS sicuro per le TV (Chromium 94-108). Carte disegnate da zero. Testi in italiano semplice: skill
  `.claude/skills/scrittura-tavolata/SKILL.md`.
- Non toccare `sporcellifitp/fitp-simulator`: da lì non si importa codice. `sporcellifitp/super-shot` si legge e basta.
- Non dichiarare verificato ciò che non hai provato. Su iPhone scrivi «DA VERIFICARE SU IPHONE».
- A ogni passo:
  - commit descrittivo in italiano, che finisce con le due righe di firma della sessione;
  - push;
  - aggiornamento di `docs/AGENT_HANDOFF.md` (§0 e diario) **e del Registro di questo file**.
- Rispondi all'utente in italiano.
- Un gancio (hook) può chiedere di committare i file non tracciati: se sono in `tools/e2e/out`, non si committano.

---

## 3. Che cosa è pubblicato

Sito: https://simulatorhub.s-porcelli.workers.dev. Il ramo `claude/vibrant-cerf-nvguw5` pubblica da solo a ogni push.

Fino a `f5a14ec` sono pubblicati:
- la prima e la seconda ondata dal confronto con i concorrenti;
- le informazioni come entità;
- il compagno della Briscola;
- le leghe tra amici;
- le scelte dell'utente G13, registrate in `docs/DECISIONI.md`.

Dettagli nel diario di `docs/AGENT_HANDOFF.md` (passi 16-18 ter).

---

## 4. Lavori in corso al salvataggio

Ogni lavoro ha un ramo `ci/...` nato dal ramo pubblicato. Le istruzioni complete date agli agenti stanno in
`docs/handoff/flussi/ondata-4a.js` e `ondata-5.js`, nel campo `task` di ogni voce: si possono rilanciare così come
sono, cambiando base e cartelle.

Gli script vanno rilanciati con lo strumento Workflow; il flusso è sempre lo stesso:
1. un agente realizza;
2. un verificatore indipendente controlla, senza modificare;
3. una seconda passata solo se il verificatore trova problemi.

| Ramo | Commit | Che cosa | Stato al salvataggio | Prossima azione |
|---|---|---|---|---|
| `unione/ondata3` | `d72ae6d` | Terza ondata unita sopra `f5a14ec`: `ci/posti` (coppie «Noi/Loro», «Eri seduto qui?», codice del posto), `ci/conto` (foglio «Le prese» a fine smazzata), `ci/ritmo` (coda delle scene, «Ritmo calmo», nuova prova `hub-ritmo`). Più: mazzo fisso nella prova `partita.test.mjs` (la Scala 40 cadeva 1 volta su 5), «codice del posto» nel glossario, voci 3, 7 e 11 segnate fatte, «Nessun controllo settimanale» | Tutti e tre i rami hanno avuto verifica e seconda passata. `npm test` 893 verdi. Batteria nel browser **a metà**: 5 su 18 verdi (Burraco 360 ×2 e 412, Scala 40 a 360 e 412), le altre non ancora girate | Rifai la batteria intera (§6.3) su questo ramo. Se è verde: `git merge --ff-only unione/ondata3` sul ramo pubblicato, diario passo 19, push, controllo dal vivo (§6.4) |
| `ci/rete2` | `5c7187c` | Telefono sempre collegato, con le lezioni di Super Shot (voce 1): battito più fitto (collegamento morto scoperto in circa 10 s invece di 26), controllo in ritardo che non chiude, cambio di rete, schermo acceso richiesto di nuovo e a ogni tocco, chiusura della pagina detta al tavolo, tentativo al tocco. Base `66d8d05` | Realizzato e committato. **Non so se verifica e seconda passata siano finite** | Lancia un verificatore (istruzioni in `ondata-4a.js`, voce `rete2`), poi unisci |
| `ci/cucu-giro` | `f54fd8c` | Cucù, opzione «Le carte a fine mano»: «Si girano da sole» (una dopo l'altra, con la carta che gira) o «Ognuno gira la sua» (fase nuova, «scopri» per chi fa le mosse di servizio, il computer gira la sua). Base `66d8d05` | Come sopra | Come sopra (voce `cucu`) |
| `ci/varianti` | nessun commit | Ricerca con le fonti delle regole che cambiano da regione a regione | La ricerca girava ma non era committata: se la sessione si è chiusa è **persa**, da rifare (controlla prima con `git log ci/varianti`) | Rilancia la voce `varianti` di `ondata-4a.js` (solo documento `docs/gaming-hub/ricerca/varianti-regionali.md`) |
| `ci/piattaforma` | `ec98d92` | `infra/fondamenta` unita (merge vero) sopra `f5a14ec`, più correzioni (server di sviluppo con le intestazioni di `_headers`) | Unione committata. Al salvataggio c'erano altre modifiche non committate (perse se la sessione si è chiusa). Verifica non fatta | Riparti da `ec98d92` con la voce `piattaforma` di `ondata-5.js`: controlla `wrangler deploy --dry-run` con e senza `--env staging`, tutte le prove, i documenti `docs/piattaforma/README.md` e `09-passi-dell-utente.md` |
| `ci/leghe2` | nessun commit | Leghe con giorno e ora di inizio e di fine, divisioni coi metalli (fino a Diamante), formati in più | Lavoro in corso, non committato al salvataggio (perso se la sessione si è chiusa: controlla `git log ci/leghe2`) | Rilancia la voce `leghe2` di `ondata-5.js` |
| `ci/sigillo` | nessun commit | Mazzo sigillato A, con il mazzo mescolato insieme | In coda nel flusso al salvataggio (controlla `git log ci/sigillo`) | Rilancia la voce `sigillo` di `ondata-5.js` (prototipo di riferimento: `prova/sigillo`, `ce4d0dd`, che non si unisce) |
| `ci/tavolo-t0` | nessun commit | Tavolo leggibile, passo T0: componente `apps/hub/src/tavolo.js` più un gioco finto e la prova di geometria | In coda nel flusso al salvataggio (controlla `git log ci/tavolo-t0`) | Rilancia la voce `t0` di `ondata-5.js`. Poi T1-T9, un gioco alla volta (doc 11 §9.2), **dopo** le altre unioni |
| `prova/sigillo` | `ce4d0dd` | Prototipo del mazzo sigillato | Ramo di prova | Non si unisce mai |
| `infra/fondamenta` | `5365f5e` | Piattaforma online (G10) | Contenuta in `ci/piattaforma` | Non serve più da solo |

**Non ancora iniziati**, voce 4b, da fare dopo l'unione della terza ondata, perché toccano i posti di `table.js`:

1. **Computer al posto di chi manca** (voce 6, passo 2; scelta dell'utente in G13).
   - È un'opzione del tavolo, scelta da chi lo crea e spenta per base: «Se qualcuno si scollega: Aspettiamo / Gioca
     il computer dopo 1 minuto».
   - Con l'opzione accesa, una persona seduta e scollegata da più di 60 s viene sostituita dal computer (livello
     normale) ai suoi turni. Il punto di partenza è `botMove` in `services/table/src/table.js`: un posto conta come
     computer se è un computer oppure se è sostituito. Per sapere da quando una persona è scollegata si usa la
     presenza, come `presence()` per il capotavola.
   - Sul posto si vede l'etichetta «Computer al posto di …», con la parola sempre visibile (regole delle entità).
   - La persona che rientra riprende subito il posto; una mossa del computer già in programma si annulla.
   - Nelle leghe il rapporto segna il posto sostituito.
   - Il codice del posto e «Eri seduto qui?» di `ci/posti` devono continuare a funzionare.
   - Servono prove unitarie e un passo e2e in `hub-tavolo.mjs`.
2. **Varianti regionali da realizzare**: il gruppo proposto dalla ricerca `ci/varianti`, al più 2 per gioco.
   - Insieme a loro le due regole della pagina «Regole: due scelte»: Briscola in 3 con i primi pari e varianti del
     Rubamazzo.
   - Diventano opzioni scelte da chi crea la partita; predefinita la regola con le fonti più sicure (G13).
   - Attenzione: `ci/conto` ha cambiato i `rules.js` di Briscola, Scopa, Scopone e Tressette.

---

## 5. Ordine consigliato

1. Pubblica la terza ondata (`unione/ondata3`): batteria intera, avanzamento veloce, push.
2. Verifica e unisci `ci/rete2` e `ci/cucu-giro` (base `66d8d05`). Rifai la ricerca `ci/varianti`.
3. Voce 4b: computer al posto di chi manca, poi le varianti e le due regole come opzioni.
4. Quinta ondata:
   - finisci `ci/piattaforma`: resta con gli account spenti; quando è unita, mostra all'utente i suoi passi per lo
     staging (`docs/piattaforma/09-passi-dell-utente.md`);
   - poi `ci/leghe2`, `ci/sigillo` e `ci/tavolo-t0`;
   - poi T1-T9.
5. Ogni unione: un ramo `unione/...` dal ramo pubblicato, batteria intera, pubblicazione.

**Aspettano l'utente** (non si fanno senza di lui):
- le prove su telefoni e TV veri (Samsung e LG col telecomando);
- l'iPhone;
- una partita con altre persone;
- i punti 1-2 del suo secondo messaggio, mai arrivati;
- la riga «Gratis, senza pubblicità, senza account» intera sul telefono (19 parole, oltre il tetto di 15);
- l'elenco della Smorfia verificato su una fonte a stampa;
- i passi della piattaforma sullo staging (Neon, Hyperdrive, piano a pagamento di Cloudflare, segreti).

---

## 6. Come si lavora

### 6.1 Rami e cartelle

- Un ramo `ci/<argomento>` per lavoro, in una cartella sua: `git worktree add -b ci/x /home/user/wt-x <base>`.
- Gli agenti non fanno mai push. L'unione la fa solo il coordinatore.
- Se due rami toccano lo stesso file, lo si dice nelle istruzioni a tutti e due. Nei conflitti si tengono **i
  comportamenti di entrambi**, mai una parte sola.

Esempio vero: `ci/ritmo` ha spostato la coda delle scene in `coda.js`, `ci/posti` ha aggiunto `riprendiPosto` in
`main.js`. In `follow()` restano tutti e due: `riprendiPosto(st); richiestaCapo(st); coda.accoda(st);`.

### 6.2 Flussi di agenti (Workflow)

- Gli script stanno in `docs/handoff/flussi/`. Ogni voce ha `key`, `wt`, `br`, `task`.
- `FIRMA` riporta le regole che valgono per tutti; la `BASE` è il commit pubblicato.
- Gli agenti fanno al più 2 cose alla volta per flusso. Il computer ha 4 processori: con più flussi insieme le prove
  nel browser rallentano, e un rosso di tempo va rifatto prima di concludere.
- I resoconti dei flussi stanno nel contenitore (`/root/.claude/...`) e spariscono con lui. Vale **solo ciò che è
  committato**: un agente committa a ogni pezzo finito.

### 6.3 Batteria prima di ogni pubblicazione

```sh
CARTELLA=/home/user/wt-unione3 ESITI=/tmp/batteria docs/handoff/flussi/batteria.sh
cat /tmp/batteria/esiti.log    # una riga per prova; "uscita 0" = verde; FINE in fondo
```

Fa la build, poi 18 prove:
- Burraco 360 ×2 e 412, Scala 40 a 360 e 412;
- `hub-tavolo`, `hub-rete`, `hub-trasmissione`, `hub-tocchi`, `hub-gesti`, `hub-giochi`, `hub-partita`,
  `hub-ritmo`;
- i gesti in tutti i giochi;
- `design-check`;
- le leghe a 412 e a 360.

Alla fine ripristina le schermate.

Rossi intermittenti noti (si ripete la prova; se torna verde, si scrive nel diario):
- Burraco a 360: c'era già, circa 1 corsa su 2.
- `hub-partita` «P tressette: 13 parole (tetto 12)», quando escono le accuse. C'era già: da sistemare.
- `hub-partita` «B-2 burraco 390×844: 8 carte fuori dallo schermo», visto una volta.

### 6.4 Pubblicare e controllare dal vivo

```sh
git checkout claude/vibrant-cerf-nvguw5 && git merge --ff-only unione/<nome> && npm test && git push -u origin claude/vibrant-cerf-nvguw5
curl -s https://simulatorhub.s-porcelli.workers.dev/health
curl -s -o /dev/null -w '%{http_code}\n' https://simulatorhub.s-porcelli.workers.dev/api/tavoli/ZZZZZ   # 404 {"error":"non-trovato"}
```

Per sapere se il sito nuovo è uscito, cerca una parola nuova nel file JS della pagina: il nome del file sta
nell'`index.html` del sito.

### 6.5 Pagine private per le decisioni

Si fanno con gli strumenti `claude-artifacts`:
- prima `guide`;
- poi `publish_files` con schermate vere;
- marcate «Prototipo» o «Disegno» se l'opzione non c'è ancora.

Le pagine già fatte sono elencate in `docs/AGENT_HANDOFF.md` §0 e in `docs/DECISIONI.md` G13.

---

## 7. Come aggiornare questo file (per ogni agente, a ogni passo)

Serve perché il coordinatore che riprende sappia, senza chiedere, che cosa è stato fatto e da dove ripartire.

1. **A fine passo**, dopo il commit, aggiungi **in fondo al §8** una voce con questo modello (niente segreti, niente
   schermate dei concorrenti):
   ```
   ### AAAA-MM-GG HH:MM · <ruolo: coordinatore | agente ci/x | verificatore ci/x> · <ramo> @ <commit corto>
   - Fatto: che cosa è cambiato, in 1-3 righe, con i file principali.
   - Prove: npm test <verdi>/<totale>; e2e <nomi> verdi o rossi (con la riga d'errore); che cosa non è provato.
   - Non fatto / dubbi: che cosa manca e perché; conflitti previsti con altri rami.
   - Prossimo passo: la prima azione per chi riprende.
   ```
2. **Aggiorna la riga del tuo ramo nella tabella del §4**: commit, stato, prossima azione. Quando un ramo è unito e
   pubblicato, scrivi «pubblicato in `<commit>`» e spostalo in fondo alla tabella.
3. **Il coordinatore**, a ogni unione o pubblicazione:
   - aggiorna §3, §4 e §5;
   - scrive il passo nel diario di `docs/AGENT_HANDOFF.md`, con §0 «Ultimo aggiornamento»;
   - **rifà il pacchetto dei rami locali** (§1.2) se sono cambiati:
     ```sh
     git bundle create docs/handoff/rami-locali/ondate-06-12.bundle <rami...> ^<commit pubblicato>
     ```
     poi corregge l'elenco dei rami nel comando del §1.2;
   - quando un ramo è pubblicato, lo toglie dal pacchetto.
4. **Gli agenti non fanno push.** Scrivono la voce del Registro nel loro ramo: arriva sul ramo pubblicato con
   l'unione. Se un agente si ferma a metà, il coordinatore copia la sua voce qui.
5. Testo in italiano semplice, frasi brevi. Scrivi «non verificato» per tutto ciò che non hai provato davvero.

---

## 8. Registro

### 2026-12-06 10:55 · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto:
  - registrate le scelte dell'utente (G13);
  - letto Super Shot per la rete;
  - lanciate le ondate 4a (rete2, cucu-giro, varianti) e 5 (piattaforma, leghe2, sigillo, t0);
  - unita la terza ondata in `unione/ondata3` (`d72ae6d`), risolvendo i conflitti di `main.js`, `partita.js`,
    `salotto.js`, `tv-salotto.js`, `table.js` e `hub-tavolo.mjs`;
  - salvati i rami locali nel pacchetto `ondate-06-12.bundle` e gli script dei flussi in `docs/handoff/flussi/`.
- Prove: `npm test` 893 verdi su `unione/ondata3` (841 sul ramo pubblicato). Batteria su `unione/ondata3`: 5 su 18
  verdi, le altre non ancora girate.
- Non fatto / dubbi:
  - la terza ondata non è pubblicata;
  - `ci/varianti` e `ci/leghe2` erano a metà e non committati (persi se la sessione si chiude prima che finiscano);
  - per `ci/rete2` e `ci/cucu-giro` non so se verifica e seconda passata siano finite.
- Prossimo passo: §5 punto 1, la batteria intera su `unione/ondata3`, poi la pubblicazione.

### 2026-12-06 11:05 · coordinatore · interruzione per il limite d'uso (99%)
- Fermati i flussi e la batteria. Il lavoro a metà è committato come «NON verificato» e salvato nel pacchetto:
  - `ci/cucu-giro` `cfe01f9`: modifiche a `main.js` e `regole.js` dopo `f54fd8c`;
  - `ci/piattaforma` `95b1750`: documenti dopo `6e5b516`;
  - `ci/leghe2` `1e76070`: date, metalli e formati a metà.
- Arrivati prima dell'interruzione:
  - `ci/rete2` `5c7187c`: realizzato, verifica non conclusa;
  - `ci/varianti` `f288f1a`: ricerca committata, 12 opzioni proposte, verifica non conclusa.
- Mai iniziati: `ci/sigillo` e `ci/tavolo-t0`.
- Batteria su `unione/ondata3`: 9 prove su 18 girate prima dello stop, 8 verdi lette; l'esito di `hub-tocchi` non è
  stato controllato. Va rifatta intera.
- Prossimo passo: §5 punto 1. Per ogni ramo con «NON verificato» si guarda il diff e si lancia il verificatore della
  sua voce in `docs/handoff/flussi/`.

### 2026-12-06 · revisione UX/UI · ux/partita-briscola-seme (ramo locale, non pubblicato)
- Fatto, sul ramo `claude/vibrant-cerf-nvguw5` (base `4eb3018`), su richiesta dell'utente dopo l'analisi di tutto il
  prodotto e le scelte D1-D15 fatte sul canvas (non sono nel repository):
  - Home: tolto il trofeo delle Leghe (D14) e la riga «Gratis, senza pubblicità, senza account» (mai decisa dall'utente,
    tolta anche dai metadati e da «Come funziona»); intestazione su una riga con «Torna al tavolo»; tasto del codice con
    «Entra»; l'Inizio sta in 360×640 senza scorrere;
  - catalogo: chip del modo solo icona (il titolo «Che gioco?» non si taglia), filtri Tutti · Natale · In due · In tanti ·
    Veloci, livello sulle schede, «servono altre persone» per i giochi senza computer;
  - scheda contro il computer: «Inizia» fisso in basso; «Come funziona» in tre passi;
  - salotto (D3, D6): pannello con QR, codice e «Invita» in cima; elenco di chi c'è al posto dell'ovale; stati «Pronto»,
    «Sta entrando», «Scollegato», «Computer»; «Sono pronto» per gli ospiti; «Via!» in basso; l'ospite vede chi c'è prima
    del nome; la TV in attesa mostra «Sta entrando» e «Pronto»;
  - tavolo (`services/table`): messaggio `pronto`, campo `pronto` dei membri, `table.entrando` (telefoni collegati
    senza nome; si passa da `stateFor`, sia nel Durable Object sia in `dev-server.js`; ora a ogni nuovo collegamento si
    manda lo stato a tutti);
  - partita: striscia del punteggio della Briscola (tu e avversari, anche a zero, seme di briscola); telefono in
    orizzontale con tavolo a sinistra e mano a destra; «Annulla» per un secondo dopo ogni carta `gioca`; «Rigioca» al
    posto di «Ancora»; nella Briscola chi perde vede «Vince X»; seme di briscola scritto accanto al mazzo;
  - sito: `theme-color` verde, `favicon.svg`, `manifest.webmanifest`, titolo e descrizione per l'anteprima dei link.
- Prove: `npm test` 844 prove, 841 verdi e 3 rosse. Due sono quelle di sempre (nastro di `momento()`, `azzera()` in
  `onLink('assente')`); la terza è un test di velocità (Scala 40 o Burraco) che fallisce uguale senza queste modifiche
  (macchina lenta). Verificato a occhio in Chrome a 360×640, 390×844 e 844×390 con un ospite finto (collegato senza nome,
  poi con nome, poi «pronto»). **Non** lanciate le prove nel browser (`npm run e2e:hub`, mancano Playwright e Chromium
  di prova), né iPhone, né Chromecast, né il Durable Object online.
- Non fatto: conto della serata e «Com'è andata» a fine partita (servono i vincitori per gioco nel tavolo); menu «⋯» scuro
  e «Suoni» (l'audio non c'è); Home A completa (titolo e selettore: il tetto di 15 parole e il tocco sulla carta che porta
  già al catalogo); Natale resta dopo i Classici (G7); Burraco in orizzontale ha il blocco dell'avversario stretto;
  dominio breve, immagine per l'anteprima dei link, misure anonime, installabile, voce della Tombola, Tombola da solo,
  Smorfia.
- Attenzione a chi unisce: `unione/ondata3` tocca gli stessi file (`main.js`, `salotto.js`, `tv-salotto.js`,
  `table.js`, `partita.js`, `hub-tavolo.mjs`): ci saranno conflitti. Le prove di `salotto.test.mjs` sono state riscritte
  per l'elenco al posto dell'ovale; `pedineHTML` resta (lo usano le prove e può servire alla TV).
- Prossimo passo: l'utente decide se pubblicare (il push sul ramo `claude/vibrant-cerf-nvguw5` pubblica da solo) e in che
  ordine unire con la terza ondata.
