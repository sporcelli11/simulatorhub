# Ripartenza per gli agenti · Desco

> **17/12/2026: Desco passa a un nuovo account Claude. Si comincia da [`PASSAGGIO_NUOVO_AGENTE.md`](PASSAGGIO_NUOVO_AGENTE.md)**
> (stato, prossimi passi in ordine, dove sono le cose, che cosa non passa al nuovo account). Questo file resta per i
> rami salvati (§1) e il modo di lavorare (§6); il suo Registro (§8) è fermo: lo sostituisce la bacheca `docs/agenti/`.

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
     prova/sigillo:prova/sigillo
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
  `.claude/skills/scrittura-desco/SKILL.md`.
- Non toccare `sporcelli11/fitp-simulator`: da lì non si importa codice. `sporcelli11/super-shot` si legge e basta.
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

Dal passo 19 (06/12, pomeriggio) è pubblicata anche la **terza ondata** (`unione/ondata3`): coppie «Noi/Loro»,
«Eri seduto qui?» e codice del posto, foglio «Le prese», coda delle scene e «Ritmo calmo», più la correzione del
Mercante in fiera sulla TV con tante carte in vendita.

Dal passo 20 (06/12, sera) è pubblicata anche la **quarta ondata** (`unione/ondata4`): telefono sempre collegato
(`ci/rete2`), Cucù «Le carte a fine mano» (`ci/cucu-giro`), computer al posto di chi manca da oltre 1 minuto come
opzione del tavolo (`ci/sostituto`), più il Mercante in 8 sulla TV con tante vendite su una riga ciascuna.

Dal passo 21 (06/12, sera) sono pubblicate anche le **varianti delle regole** (`unione/ondata5`: `ci/varianti`,
`ci/varianti-a`, `ci/varianti-b`), scelte prima della partita con la regola delle fonti più sicure di base.

Dal passo 22 (06/12, sera) sono pubblicate anche la **piattaforma con gli account spenti** (`ci/piattaforma`) e le
**leghe con date, metalli e formati** (`ci/leghe2`), in `unione/ondata6`.

Dal passo 23 (07/12, notte) è pubblicata la **revisione UX/UI** (prima e seconda parte) con le prove adeguate. Dal
passo 24 (07/12, notte) è pubblicato anche il **mazzo sigillato** (`ci/sigillo`, in `unione/ondata8`): impronta al
«Via!», numeri dei telefoni, foglio «Controlla la partita».

Dettagli nel diario di `docs/AGENT_HANDOFF.md` (passi 16-24).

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
| `unione/ondata3` | pubblicato (passo 19) | Terza ondata | Batteria 17 su 18 verdi, il rosso (Mercante in 8 sulla TV) corretto; `npm test` 893 verdi | Niente: pubblicato |
| `unione/ondata4` | pubblicato (passo 20) | Quarta ondata | Batteria verde dopo due correzioni (trasmissione, Mercante B-7); `npm test` 933 | Niente: pubblicato |
| `ci/rete2` | pubblicato (passo 20) | Telefono sempre collegato | Unito in `unione/ondata4` | Niente: pubblicato |
| `ci/cucu-giro` | pubblicato (passo 20) | Cucù, «Le carte a fine mano» | Unito in `unione/ondata4`. Da chiedere all'utente: la scelta «Ognuno gira la sua» non si vede in partita | Niente: pubblicato |
| `ci/varianti` | pubblicato (passo 21) | Ricerca sulle varianti regionali più l'«ok» dell'utente alle quattro scelte (`docs/DECISIONI.md` G13) | Unita in `unione/ondata5` | Niente: pubblicato |
| `ci/varianti-a` | pubblicato (passo 21) | Opzioni Briscola `partita` (al meglio di 3 di base) e `primiPari`, Scopa `reBello`/`napola`, Scopone `primiera`, Rubamazzo `somma`/`obbligo` | Verificata; corretta la ripresa di una Briscola salvata prima delle smazzate e S28 di `hub-partita`. `npm test` 948 verdi, `hub-partita` 1414 verdi | Niente: pubblicato |
| `ci/varianti-b` | pubblicato (passo 21) | Opzioni Tressette `fuori`, Scala 40 `inManoSotto40`/`rientro`, Sette e mezzo `cambio`, Cucù `ponte`/`girata`, Tombola `stessaRiga` (Burraco saltato: manca la fonte) | Verificata (120 partite identiche con le scelte di base); seconda passata sui testi e le fonti. `npm test` 954 | Pubblicato. Da decidere con l'utente: «Cambia» del Sette e mezzo è un pulsante, G11 vorrebbe un gesto |
| `unione/ondata5` | pubblicato (passo 21) | `unione/ondata4` + le tre varianti | `npm test` 968 verdi | Niente: pubblicato |
| `ci/piattaforma` | pubblicato (passo 22) | Piattaforma (G10) con gli account spenti | Unita in `unione/ondata6` | Passi A dell'utente sullo staging (`docs/piattaforma/09-passi-dell-utente.md`). Punto aperto prima di accendere gli account: `table.posti` fissa l'account al via |
| `ci/leghe2` | pubblicato (passo 22) | Leghe con giorno e ora, «Sempre aperta», metalli, formati scontri / eliminazione / arena | Verificata, tre difetti corretti; unita in `unione/ondata6` | Da confermare con l'utente i nomi dei metalli («Legno» in fondo non è un metallo). Aperti: la lega non scrive il posto `sostituito`; una partita consegnata dopo la fine non conta; dopo «Fai ripartire» iscrizioni chiuse senza suggerimento |
| `ci/sigillo` | pubblicato (passo 24) | Mazzo sigillato A: impronta al «Via!», numeri dei telefoni entro 1,5 s, foglio «Controlla la partita» | Verificato (un difetto grave corretto), unito in `unione/ondata8` sopra il passo 23; batteria verde salvo Burraco tocchi a 360 (intermittente noto) | Niente: pubblicato. Limite noto: il tavolo può scegliere fra 2^k mazzi scartando numeri, e se ne accorgono solo i telefoni esclusi |
| `ci/tavolo-t0` | nessun commit | Tavolo leggibile, passo T0: componente `apps/hub/src/tavolo.js` più un gioco finto e la prova di geometria | In coda nel flusso al salvataggio (controlla `git log ci/tavolo-t0`) | Rilancia la voce `t0` di `ondata-5.js`. Poi T1-T9, un gioco alla volta (doc 11 §9.2), **dopo** le altre unioni Fermo per la grafica: l'utente fa disegnare nuove schermate con pen.dev (06/12) |
| `prova/sigillo` | `ce4d0dd` | Prototipo del mazzo sigillato | Ramo di prova | Non si unisce mai |
| `infra/fondamenta` | `5365f5e` | Piattaforma online (G10) | Contenuta in `ci/piattaforma` | Non serve più da solo |

| `ci/sostituto` | pubblicato (passo 20) | Computer al posto di chi manca | Unito in `unione/ondata4`. Manca: le leghe non mostrano il posto sostituito nello storico; il percorso con la sveglia del Durable Object non ha prove automatiche | Niente: pubblicato |

**Nuovi lavori segnalati dall'utente (06/12 pomeriggio):**
- **Numero di giocatori poco chiaro** (es. Tombola «da 2 a 30»: non si capisce come aggiungere le «sedie»). Oggi i posti
  sono le persone entrate col telefono più i computer; la Tombola non ha il computer. Da spiegare sullo schermo (salotto
  e catalogo), insieme al tavolo T0-T9 o prima se basta il testo.
- **La presa in tre tempi** (feedback di un amico: «quando prendo ho il feeling che manchi qualcosa»): la carta giocata
  si posa e le carte che prende si illuminano; scritta breve («Cristiano prende 3 + 4», «Scopa!»); le carte vanno al
  mazzetto una dopo l'altra; le prese hanno più tempo dei turni senza presa. Non rientra nel «Ritmo calmo». Da fare
  dopo la terza ondata e prima di T1, partendo dalla Scopa, con pagina privata prima/dopo.
- **Rosso intermittente nuovo**: `hub-partita` «B-11 tressette in 2 TV: il riepilogo non nasconde niente: 54 px
  nascosti», 1 volta su 3.

**Non ancora iniziati**, voce 4b, da fare dopo l'unione della terza ondata, perché toccano i posti di `table.js`:

1. **Computer al posto di chi manca** (voce 6, passo 2; scelta dell'utente in G13). **Fatto su `ci/sostituto`** (riga sopra).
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

> **Fermo al 10/12/2026.** Da allora gli aggiornamenti stanno nella bacheca degli agenti: `docs/agenti/` (`npm run agenti:leggi`).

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

### 2026-12-06 13:00 · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di pubblicazione del passo 19)
- Fatto: rami rimessi dal pacchetto; batteria intera su `unione/ondata3`; corretto il Mercante in 8 sulla TV
  (vendite sopra i posti); file della ripartenza uniti; terza ondata pubblicata. Verificatori indipendenti su
  `ci/rete2`, `ci/varianti`, `ci/cucu-giro`, seconde passate fatte (righe del §4). Fatto `ci/sostituto`.
- Prove: `npm test` 893 verdi su `unione/ondata3`; batteria 17 su 18 al primo giro, il rosso corretto; `hub-partita`
  intero 1395 verdi e 1 rosso intermittente (B-11 tressette in 2, poi 2 su 2 verdi).
- Non fatto / dubbi: `ci/rete2`, `ci/cucu-giro`, `ci/sostituto` non ancora uniti; `ci/piattaforma`, `ci/leghe2`,
  `ci/sigillo`, `ci/tavolo-t0` fermi. Domande all'utente sulle varianti da mostrare in una pagina privata.
- Prossimo passo: `unione/ondata4` con `ci/rete2`, `ci/cucu-giro` e `ci/sostituto` (dopo il verificatore di
  `ci/sostituto`), batteria, pubblicazione.

### 2026-12-06 sera · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: quarta ondata pubblicata (passo 20, diario di `AGENT_HANDOFF.md`); corretti `hub-trasmissione` (il secondo
  «esci» trattenuto aspetta il collegamento nuovo) e il Mercante in 8 sulla TV (B-7); `ci/varianti-a` e
  `ci/varianti-b` fatte, verificate e corrette; `unione/ondata5` con le varianti (`npm test` 968 verdi).
- Prove: `npm test` 933 verdi su `unione/ondata4`; batteria intera verde dopo le due correzioni; `hub-partita` intero
  1414 verdi.
- Non fatto / dubbi: batteria su `unione/ondata5` non ancora girata; `ci/piattaforma`, `ci/leghe2`, `ci/sigillo`,
  `ci/tavolo-t0` fermi.
- Prossimo passo: batteria su `unione/ondata5` e pubblicazione; poi la «presa in tre tempi» e il numero di giocatori
  chiaro, `ci/piattaforma`, `ci/leghe2`, `ci/sigillo`, T0.

### 2026-12-06 sera · agente leghe2 · ci/leghe2 (non pubblicato, niente push)
- Fatto:
  - riletto e provato `1e76070` (lavoro a metà): era quasi completo e con le prove verdi. Durata come in un calendario
    (giorno e ora di inizio e di fine, istanti nel server, ora di chi guarda nelle pagine), giochi di Natale solo in
    leghe di 12 ore al massimo, formati scontri diretti / eliminazione / arena a tempo, divisioni con i metalli,
    interruttore `CREA_SOLO_CON_ACCOUNT` spento;
  - corretti: testi dei formati con due «:» di fila; una lega che comincia fra molti giorni veniva cancellata prima di
    cominciare (`scadenzaDati`); nell'elenco «Le tue leghe» a 360 px «fino a domani, 20:56» faceva uscire la pagina di
    lato (398 px su 360 nella prova: ora il dato va a capo); in `hub-leghe.mjs` Bruno poteva arrivare al tavolo prima
    di Anna e diventare capotavola (rosso intermittente, ora si aspetta la riga della lega);
  - aggiornato `docs/gaming-hub/leghe/01-progetto.md` (§4.1, §4.3, §4.5 nuovo, §5, §7, §9, §10);
  - unito `claude/vibrant-cerf-nvguw5` (791ae96): un conflitto in `table.js`, tenute le due parti (`hashLega`, ritmo,
    sostituto; inizio, formula, esito del tabellone).
- Prove (dopo l'unione, build rifatta): `npm test` 968 (967 verdi, 1 da fare); `hub-leghe` verde 2 volte su 2 a 412
  px e 4 su 4 a 360 px dopo le correzioni (prima: 2 rossi su 10 a 360 px, le due cause sopra); `hub-tavolo` verde.
  `tools/e2e/out` ripristinato.
- Non fatto / dubbi:
  - nomi dei metalli (Legno, Ferro, Bronzo, Argento, Oro, Platino, Diamante) non riconfrontati con la pagina privata, che
    da questa sessione non si legge: «Legno» non è un metallo, da confermare con l'utente;
  - le leghe non usano ancora `sostituito` dei posti (arriva nel rapporto, la lega non lo scrive);
  - telefoni veri, TV col telecomando (campi data e ora), iPhone: DA VERIFICARE SU IPHONE.
- Prossimo passo: verificatore indipendente su `ci/leghe2`, poi unione con le altre voci della quinta ondata.

### 2026-12-06 · agente · ci/piattaforma @ (commit di questo file)
- Fatto:
  - controllato il lavoro interrotto (`95b1750`): numeri e passi dei documenti giusti;
  - unito il ramo pubblicato con la quarta ondata (`791ae96`); un conflitto in `services/table/src/table.js`, tenute
    tutte e due le parti (diario della piattaforma);
  - documenti: README (quarta ondata, numeri, «Da decidere prima di accendere gli account»), 06, diario.
- Prove: `npm test` 998 (997 verdi, 1 da fare; 906 prima della quarta ondata). `test:db` 46/46 con Postgres 16
  locale. `wrangler deploy --dry-run` di produzione, staging e sviluppo riusciti; la produzione ha solo ROOMS, TABLES,
  LEGHE, ASSETS e `ACCOUNTS=spenti`. csp-prova: nessuna violazione. E2E con la CSP applicata: hub-tavolo,
  hub-sostituto, hub-rete, hub-trasmissione, hub-leghe, hub-giochi OK; hub-partita 1413/1414 al primo giro (parole del
  Sette e mezzo mentre il banco passa, dipende dai tempi), 1414/1414 al secondo.
- Non fatto / dubbi: staging vero mai pubblicato; Neon, Hyperdrive, Rate Limiting nel piano gratuito, iPhone e TV non
  verificati. Il conto delle parole del Sette e mezzo con il banco che passa va guardato (rosso intermittente).
  `node_modules` di questa cartella è ora una cartella vera (`npm ci`): il collegamento a `wt-unione3` non aveva le
  dipendenze della piattaforma.
- Prossimo passo: unione nel ramo pubblicato con la batteria intera; poi i passi A dell'utente sullo staging.

### 2026-12-06 sera (2) · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: varianti delle regole pubblicate (passo 21); prove nel browser adeguate alla Briscola al meglio di 3
  (`hub-tavolo`, `hub-rete`, `hub-tocchi`, `hub-leghe`); `ci/piattaforma` finita e verificata da un agente (unione
  della quarta ondata, conflitti in `table.js` risolti tenendo le due parti).
- Prove: `npm test` 968; batteria verde dopo le correzioni; due rossi intermittenti del Burraco già presenti prima.
- Non fatto / dubbi: `ci/leghe2` in corso; `ci/sigillo` e `ci/tavolo-t0` non iniziati.
- Prossimo passo: `unione/ondata6` con `ci/piattaforma` (e `ci/leghe2` quando è verificata), batteria, pubblicazione.

### 2026-12-06 sera (3) · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: piattaforma e leghe nuove pubblicate (passo 22, `unione/ondata6`); verificatore indipendente su `ci/leghe2`
  (tre difetti corretti); prove nel browser adeguate (trasmissione, leghe, Mercante).
- Prove: `npm test` 1067; batteria verde dopo le correzioni; dry-run di produzione con gli account spenti.
- Non fatto / dubbi: staging mai pubblicato (passi A dell'utente); nomi dei metalli da confermare; `ci/sigillo` e
  `ci/tavolo-t0` non iniziati (T0-T9 fermo per le schermate di pen.dev).
- Prossimo passo: `ci/sigillo` (voce `sigillo` di `docs/handoff/flussi/ondata-5.js`), poi la presa in tre tempi solo
  come logica dei tempi, il numero di giocatori chiaro (testo), i rossi intermittenti.
### 2026-12-06 · revisione UX/UI · pubblicata su claude/vibrant-cerf-nvguw5 (`277137c` + unione `aaa2379`)
- Fatto (scritto su `4eb3018`, poi unito al ramo pubblicato `b4168d9` e pubblicato), su richiesta dell'utente dopo l'analisi di tutto il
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
- Unione con le ondate 3-5 già fatta (conflitti risolti in `main.js`, `salotto.js`, `tv-salotto.js`, `briscola/ui.js`, `table.js`, `durable.js`): nei giochi a coppie in quattro resta l'ovale con «Noi»/«Loro» e «Scambia», negli altri c'è l'elenco. Prove sul risultato: 1058 verdi su 1065; le rosse sono quelle del ramo pubblicato su questo computer (Windows: percorsi e JSON con commenti in `csp-pagine`, `ambienti`, `wrangler.jsonc`; due prove sul testo del codice). Non lanciate le prove nel browser. Prima della fusione, nota per chi unisce: `unione/ondata3` toccava gli stessi file (`main.js`, `salotto.js`, `tv-salotto.js`,
  `table.js`, `partita.js`, `hub-tavolo.mjs`): ci saranno conflitti. Le prove di `salotto.test.mjs` sono state riscritte
  per l'elenco al posto dell'ovale; `pedineHTML` resta (lo usano le prove e può servire alla TV).
- Prossimo passo: guardare il sito pubblicato su telefoni e TV veri (L2), poi le cose non fatte qui sopra.


### 2026-12-06 notte · agente · ci/sigillo @ (commit di questo file)
- Fatto (voce `sigillo` di `docs/handoff/flussi/ondata-5.js`, G13 «proposta A», dal ramo pubblicato `b4168d9`; dal
  prototipo `prova/sigillo` presi solo l'idea del foglio e di `controlla()`):
  - `packages/engine/src/sigillo.js`: SHA-256 sincrono (uguale a node:crypto nelle prove; niente crypto.subtle),
    impronta `SHA-256("tavolata-impronta-v1:<numero di partenza>")`, seme della partita = numero di partenza se nessun
    telefono risponde, altrimenti le prime 32 cifre di `SHA-256("tavolata-mazzo-v1:<numero>:<posto>=<numero>,…")`
    (posti in ordine). Tutte le mescolate di tutte le smazzate vengono da quel seme (stato del generatore nelle regole).
  - `table.js`: al «Via!» e ad «Ancora» `table.mescola` (impronta a tutti); messaggio `numero` dai telefoni seduti e
    collegati; attesa al più `TABLE_LIMITS.numeriMs` = 1500 ms (sveglia in `wakeAt`/`tick`), finisce prima se
    rispondono tutti; chi non risponde va in `saltati`. Un cambio al tavolo durante l'attesa annulla il via; chi arriva
    aspetta. A partita finita `out.prova` (numero di partenza, numeri, saltati, regole, mosse); il rapporto della lega e
    la partita della lega tengono l'impronta.
  - Telefono (`apps/hub/src/controlla.js`): numero da `crypto.getRandomValues`, impronta intera in sessionStorage
    (`desco.sigillo`), carte della propria mano annotate; foglio «Controlla la partita» dal pulsante «Controlla»
    accanto a «Le prese»: ✓ Impronta, ✓ Carte date (il tuo numero c'è, le mosse tornano, le carte che hai avuto sono
    del mazzo), ✓ Risultato, chi ha aggiunto un numero e chi no, le carte date, il numero di partenza. 8 cifre nel
    menu ⋯ («Impronta del mazzo») e sulla TV in basso a destra (nella testata coprivano «smazzata» del Tressette).
    Solo componenti che c'erano già (niente rifacimenti: schermate pen.dev in arrivo).
  - Parola per il seme: «numero di partenza» (al tavolo «seme» è denari, coppe, spade, bastoni); «il tuo numero» per
    il contributo, «impronta» per l'hash.
  - Carte date nel foglio (`games/carte-date.js`), smazzata per smazzata (o mano), le carte date all'inizio:
    Briscola mani + briscola; Scopa, Scopone, Rubamazzo mani + «In tavola»; Tressette, Scala 40, Burraco mani; Sette e
    mezzo la prima carta; Cucù la carta. Non mostrate (ma controllate dal rigioco): carte pescate dopo, ridate a metà
    smazzata (Scopa, Rubamazzo), pozzetti e scarti del Burraco. Tombola e Mercante: niente carte nel foglio (cartelle
    e figure), le tre spunte sì.
  - `CLAUDE.md` («… durante la partita»), commenti di `match.js` e `rng.js`, backlog 2 di
    `docs/gaming-hub/concorrenza/01-voce-degli-utenti.md` («Fatto» con che cosa è provato e che cosa no).
- Prove: `npm test` 1092 (1091 verdi, 1 da fare; 1067 prima): `test/table/sigillo.test.mjs` 23 (rigioco degli 11
  giochi, Briscola al meglio di 3 con «Dai le carte», telefono che non risponde, numeri falsi, «Ancora», privacy di
  viste e messaggi veri del server di sviluppo), lega. Build verde. Browser: `hub-sigillo` (nuova, in batteria) OK
  due volte, attesa dal «Via!» alle carte 66-73 ms in locale; `hub-tavolo` OK; `hub-giochi` OK (partita da soli sul
  telefono in 116-120 ms); `hub-partita` 1414/1414 dopo aver spostato l'impronta della TV (prima 1412: due
  sovrapposizioni nella testata del Tressette). `tools/e2e/out` ripristinato.
- Non fatto / dubbi:
  - reti vere: l'attesa di 1,5 s non è misurata su Wi-Fi e 4G; telefono in tasca o schermo spento al via = fuori;
  - sessionStorage nelle schede private e in generale su Safari: DA VERIFICARE SU IPHONE (senza, l'impronta resta in
    memoria finché la pagina è aperta: dopo un ricaricamento il foglio dice «Questo telefono non ha l'impronta»);
  - non provato che il computer non guardi le carte altrui durante la partita (solo il codice lo garantisce);
  - il foglio non è stato visto da un lettore di schermo vero; la pagina della lega non mostra ancora l'impronta;
  - la prova va in ogni stato della fine (mosse misurate: Briscola circa 3 kB, Burraco circa 8 kB, una partita
    lunga di più): da guardare se pesa sulle TV.
- Prossimo passo: verificatore indipendente su `ci/sigillo`, poi unione con la batteria intera.

### 2026-12-06 notte · verificatore · ci/sigillo @ (commit di questo file)
- Trovato e corretto:
  - un tavolo che mente passava tutte e tre le spunte: nella Briscola le mie ultime tre carte giocate in un altro
    ordine danno un registro valido, con le stesse carte in mano e un altro vincitore (prova
    `un tavolo che cambia le mosse…`). Ora il telefono tiene l'impronta (16 cifre) di ogni vista nuova del suo posto,
    fino alla vista della fine (`annota`, `improntaVista`); `controlla()` le cerca nel rigioco, nello stesso ordine.
    Se mancano: «Le mosse non sono quelle che hai visto.» (rosso);
  - `rifai()` accettava un registro tagliato prima della fine: ora la partita rifatta deve essere finita;
  - chi non è capotavola annullava il «Via!» con un messaggio rifiutato (per esempio `bot`): ora lo annulla solo chi
    può fare quel cambio («esci» chiunque);
  - il foglio: «Il tuo numero è arrivato tardi.» se il tavolo segna il posto fuori; un telefono che non ha visto il via
    tiene l'impronta vista in partita («la stessa vista in partita») e il controllo delle viste; senza il proprio
    numero la riga «Carte date» è rossa (prima era verde se il telefono non aveva mandato niente).
- Margine che resta (non si toglie senza un secondo giro di messaggi): il tavolo può lasciare fuori i numeri che
  vuole (arrivati tardi o mai chiesti), quindi scegliere fra 2^k mazzi con k telefoni; ogni telefono lasciato fuori
  vede la riga rossa, gli altri no. Un telefono lento su reti vere (oltre 1,5 s) vede rosso anche se il tavolo è onesto.

### 2026-12-06 sera · revisione UX/UI, seconda parte · ux/partita-briscola-seme
- Fatto, sopra `ce888c2` (la prima parte è già pubblicata):
  - **serata**: `table.serata` (partite giocate e vittorie di ognuno, solo nei giochi con i vincitori per posto o squadra:
    Briscola, Scopa, Scopone, Tressette, Rubamazzo, Burraco, Scala 40), nello stato come `serata: { partite, voci }`;
    sul telefono, a fine partita, la lista «Serata» dalla seconda partita (`serataHTML` in `partita.js`);
  - **annulla la carta** e **suoni** nel menu «⋯»: l'annullo è acceso di base (spento sotto automazione, `navigator.webdriver`,
    salvo scelta scritta); i suoni sono spenti di base (`apps/hub/src/suoni.js`: carta, tocca a te, fine; note Web Audio,
    nessun file); la TV legge a voce i numeri della Tombola (`desco.voce = 'no'` la spegne);
  - menu «⋯» nello stesso panno dell'app (solo `dialog#menu-tavolo`; gli altri fogli restano chiari);
  - Burraco in orizzontale: torna la colonna del verticale, l'avversario non è più schiacciato;
  - sito installabile: `manifest.webmanifest` in `standalone` con le icone PNG 192 e 512, `apple-touch-icon.png`;
  - prove: i test su testo del codice e percorsi (`turno`, `csp-pagine`, `ambienti`, `config`) leggono anche file con i finali di riga di
    Windows e percorsi `C:\\`; gli script di `tools/e2e/` fanno lo stesso (`OUT` e `QUI`) e seguono la lista di chi c'è
    (`.elenco-posti`, `.posto-riga`) al posto dell'ovale, e le Leghe si raggiungono dall'indirizzo (via il trofeo).
- Prove: `npm test` tutte verdi su Windows tranne eventuali test di velocità. Prove nel browser (Playwright con Chromium, installato fuori
  dal repository: `npm i playwright` in una cartella a parte e `NODE_PATH`): tavolo, trasmissione, tocchi, rete, ritmo, sostituto, giochi, leghe e partita (1414 controlli verdi, 0 rossi) escono con 0; `hub-gesti` (prova del lancio verso l'alto) è instabile su questa macchina: fallisce anche sul commit pubblicato `ce888c2` in 2 prove su 3, dunque non dipende da queste modifiche.
- Non fatto, e perché:
  - **Tombola con il computer**: provato e tolto. Contraddice 08 S7 («contro il computer solo i 9 giochi con il computer»), la scelta
    del 03/12 e una decina di prove; il banco è sempre il capotavola e il computer non avrebbe mosse. Va deciso dall'utente;
  - **Smorfia**: manca l'elenco verificato su un'edizione a stampa (`02-catalogo.md`, voce 6 dei lavori da fare);
  - **Home A completa** (titolo e selettore a tre voci): il tocco su una carta porta già al catalogo e il tetto è di 15 parole;
  - **dominio breve, immagine per l'anteprima dei link, misure anonime, «Da solo» senza rete**: servono un dominio, un indirizzo
    definitivo, un posto dove contare senza dati personali, il motore nel browser: decisioni e infrastruttura, non solo codice.

### 2026-12-07 notte · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: unite la revisione UX/UI (prima e seconda parte, `ce888c2` e `1e47d98`) con le prove nel browser adeguate e
  quattro difetti corretti (diario passo 23). `ci/sigillo` verificato (un difetto grave corretto: un tavolo che
  mentiva poteva avere tre spunte verdi) e unito in `unione/ondata8` sopra `ce888c2`, da riunire sopra questo passo.
- Prove: `npm test` 1077; batteria verde salvo intermittenti noti.
- Decisioni dell'utente: nome «Desco» (non ancora nel codice); schermate da pen.dev (niente rifacimenti grafici).
- Da chiedere: dove rimettere l'accesso alle Leghe (pagina visiva).
- Prossimo passo: mazzo sigillato sopra questo passo, batteria, pubblicazione.


### 2026-12-08 sera · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: trasmissione da Android (passo 36, G16): foglio onesto, ricevitore Cast e mittente pronti.
- Da chiedere: l'ID dell'app Cast dell'utente (registrazione su cast.google.com/publish), poi metterlo in
  `CAST_APP_ID`, provare sulla TV e pubblicare l'app nel Cast Console.

### 2026-12-08 pomeriggio · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: scelte della pagina «Ridondanze» (passo 35, DECISIONI G15): titolo «Scegli il gioco», cataloghi come sono;
  telefono essenziale con la TV nei giochi con le prese.
- Prove: vedi il diario del passo 35.
- Prossimo passo: «Poi» di G14 con l'account; ogni ritocco del tavolo con frontend-design.

### 2026-12-08 · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: lavoro «Ora» di G14 (passo 34 del diario): animale e colore del giocatore, filtro dei nomi, il capotavola
  rinomina o toglie, reazioni sulla TV, fine partita che festeggia, «Il tuo cammino» sul telefono, mazzo sigillato in
  vista. Regole aggiornate (CLAUDE.md, G5, G14).
- Prove: `npm test` 1127 verdi; nel browser verdi giochi (11), tavolo (con animale e reazione sulla TV), tocchi,
  partita, design (188 pagine).
- Prossimo passo: le scelte della pagina «Ridondanze: da decidere»; poi «Poi» di G14 con l'account (livelli e
  traguardi del server, Descoin, classifiche con gli ospiti).
### 2026-12-07 notte (2) · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: mazzo sigillato (`ci/sigillo`) riunito sopra il passo 23 in `unione/ondata8` e pubblicato (passo 24).
  `hub-sigillo` aggiornata al salotto a elenco (`.salotto` al posto di `.ovale`).
- Prove: `npm test` 1103 verdi, 1 da fare; batteria 12 verde salvo Burraco tocchi a 360 (intermittente noto).
  Dopo il push la prova del database del Durable Object era rossa in CI (il telefono finto non mandava il suo
  numero al via): corretta; `npm run test:db` 46 verdi su Postgres 16 locale.
- Da chiedere: accesso alle Leghe, pagina visiva mandata all'utente (proposta C+D: tondo «Lega» nel salotto per ogni
  capotavola più una riga in «Come funziona»; alternative A riga in Home, B trofeo in alto).
- Prossimo passo: la risposta sulle Leghe; poi solo logica (presa in tre tempi, testo dei posti / «sedie»,
  intermittenti) finché non arrivano le schermate di pen.dev.

### 2026-12-07 mattina · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: tolto «Annulla la carta» (pulsante, secondo di attesa, voce del menu) su richiesta dell'utente; scritto in
  `docs/DECISIONI.md`. Le prove nel browser non accendono più `desco.annulla`; `hub-ritmo` misura di nuovo dal
  tocco alla TV e controlla che la mossa parta subito.
- Prove: `npm test` 1103 verdi, 1 da fare; batteria 13 verde salvo un Burraco a 360 su due (intermittente noto).
  `hub-ritmo`: carta toccata → TV 14 ms al massimo, mossa mandata entro 3 ms dal tocco.
- Da chiedere: accesso alle Leghe (pagina visiva mandata, proposta C+D).

### 2026-12-07 mattina (2) · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: trofeo delle Leghe in alto nella Home (scelta B dell'utente); link d'invito non più doppio (`navigator.share`
  senza `url`, il link è nel testo). `hub-leghe` entra dalle Leghe toccando il trofeo.
- Prove: `npm test` 1104 verdi, 1 da fare; prove nel browser toccate (design, tocchi, tavolo, trasmissione, giochi,
  leghe 412 e 360) tutte verdi.
- Aperto: la Home da ripensare (l'utente vuole prima capire il sito, poi scegliere la modalità per ogni gioco): studio
  in un lavoro a parte, qui non si tocca.

### 2026-12-07 mattina (3) · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: Home ripensata (versione finale A) e nome «Desco» in testi, titoli, manifest, email (passo 27, DECISIONI).
- Prove: `npm test` 1104 verdi, 1 da fare; batteria 15 verde salvo intermittenti (Burraco a 360, gesti di Scala 40 e Scopa
  senza la mossa cercata, B-5 e B-11 di `hub-partita`). Nuovi intermittenti visti, legati ai semi casuali: Mercante in 8
  sulla TV con nomi lunghi e tante figure (riga del giocatore), Sette e mezzo sulla TV con «Vince …» sopra la nota.
  Corretta la nota del Mercante sulla TV che finiva sotto l’impronta del mazzo.
- Non fatto: il disegno del benvenuto è in CSS semplice, da rifare con le schermate di pen.dev; marchio e dominio
  «Desco» non verificati; il telecomando nel foglio «Come giocate a …?» usa il fuoco del foglio (non provato su TV vera).

### 2026-12-07 pomeriggio · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: cinque difetti della Scopa dallo studio «Dove e contro chi» (passo 28, diario di AGENT_HANDOFF): niente «Tocca
  a te» col pulsante «Dai le carte», «Prendi»/«Scopa!» per sé, carte in volo non più sopra la scritta, tavola che non si
  ridispone dopo una presa, «Scopa!» che non copre le carte prese. Controllato in Chromium a 390 px: posizione e misura
  delle carte rimaste identiche prima e dopo ogni presa (10 mosse).
- Prove: `npm test` 1107 verdi; nel browser verdi ritmo, gesti, gesti nei giochi (Scopa, Briscola, Tressette), giochi,
  tavolo, design. `hub-partita` due giri, ogni volta rosso su controlli diversi e di altri giochi, legati ai semi
  casuali (giro 1: Tressette «6 carte» fuori a 360, Scopone B-11, Sette e mezzo B-5 e B-7; giro 2: Burraco «6 carte»
  a 390): intermittenti da sistemare a parte, i controlli della Scopa sono verdi.
- Non fatto: la riorganizzazione della Home e dei modi (aspetta la scelta dell'utente sulla pagina «Dove e contro chi»);
  il sesto difetto (prima carta del computer già in tavola dopo la distribuzione) da riprodurre.

### 2026-12-07 sera · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: proposta 1 dello studio «Dove e contro chi» (passo 30 del diario): «Con gli amici» o «Contro il computer»,
  il tavolo unico con Invita e Computer sui posti vuoti, il livello del computer sul chip, «Dove si vede il tavolo»,
  il link nel foglio «Invita»; Tombola contro il computer; testi dell'inventario. DECISIONI aggiornate.
- Fatto anche: Scopa R1, P1, P2 e il tocco «Continua» con «calmo» (passo 31); `pausa` anche in Scopone e Rubamazzo;
  controllo del design rimesso a verde (posti vuoti su una riga, codice più piccolo e più chiaro, livelli del catalogo
  a 13 px, chip del livello con il nome che comincia dal testo visibile).
- Prove: `npm test` 1113 verdi; nel browser verdi giochi (11, anche da soli), gesti nei giochi, tavolo, tocchi,
  trasmissione, rete, sigillo, leghe, design (188 pagine). `hub-partita` non rigirato.
- Prossimo passo: intermittenti di `hub-partita`; verificare dal vivo il sesto difetto della Scopa; `pausa` per
  Briscola e Tressette se serve.

### 2026-12-07 notte · coordinatore · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: ridondanze ovvie (passo 33 del diario). Pagina privata «Ridondanze: da decidere» con due scelte di percorso.
- Prove: `npm test` 1117 verdi; nel browser verdi giochi (Scopa, Briscola), tavolo, tocchi, design.
- Prossimo passo: lavoro «Ora» del piano G14 (nome e animale, reazioni, fine partita che festeggia, cammino sul
  telefono, mazzo sigillato in vista).

### 2026-12-09 notte · thread «Rifare il tavolo di gioco sul telefono» · claude/vibrant-cerf-nvguw5 @ (commit di questo file)
- Fatto: Burraco sul telefono tutto in uno schermo, giochi calati in colonne (passo 37 del diario di AGENT_HANDOFF).
- Fatto: app Desco per Android con lista degli schermi e «Cerca aggiornamenti» dalla Release `desco-android` (passo 39, G17). Per pubblicare servono i segreti `DESCO_KEYSTORE_B64` e `DESCO_KEYSTORE_PASSWORD`.
- Fatto: TV Samsung fino al 2017, tavolo disegnato dal telefono e mandato come immagine (passo 41, G17). Da provare sulla UE32J6300 dell'utente.
- Fatto: nomi interni da Tavolata a Desco, chiavi `desco.*` con migrazione (chiavi.js), forum degli agenti `docs/FORUM_AGENTI.md`, ramo `main` allineato. Restano «tavolata», di proposito: repository, Worker/indirizzo del sito, ramo pubblicato (cambiarli rompe sito e link), database, cookie dell'account, prefissi del mazzo sigillato e delle impronte (cambiarli rompe dati e sessioni). Se l'utente vuole cambiarli: proposta a parte (dominio desco, nuovo Worker, migrazione del database).
- Fatto: piano B per la Samsung 2015 (`apps/tv-samsung`, app Tizen avviata dall'app Android) e Tressette in quattro a 360×640 nello schermo (passo 46).
- Fatto: Scopa e Rubamazzo in due a 360×640 nello schermo; Scopa in quattro corretta sui telefoni alti (passo 48). Resta la Scopa in quattro a 360×640 senza TV.
- Prove: `npm test` verdi; nel browser verdi hub-partita (burraco), gesti nei giochi (burraco), giochi (burraco), e2e:hub.
- Prossimo passo: lo stesso per Scala 40 (avversari tagliati di lato in 4) e per Tressette in 4, Scopa, Rubamazzo a
  360×640 (scorrono di poco). DA VERIFICARE SU IPHONE.
- Poi: Scala 40 compatta sul telefono (passo 38): posti a capo, numero sulle carte del centro.
- Poi: Burraco in 4 «La mano davanti» (passo 40): indici grandi sulle carte, mano in una fila, interruttore Seme/Valore piccolo.

### 2026-12-09 pomeriggio · thread «Evoluzione del prodotto» · claude/vibrant-cerf-nvguw5 · passo 42
- Fatto: Home nuova (nome, motto, disegno con carte vere, giochi in Home, animale e livello in alto), G18 in
  `docs/DECISIONI.md`, pagina privata con motto, prima e dopo, audit e piano (https://claude.ai/artifact/Tkr2k9yPHJfSbPB4GJyJZL).
- Prove: `npm test` 1143 verdi; `e2e:hub` e `e2e:giochi` verdi. DA VERIFICARE SU IPHONE.
- Motto dell'utente: «Il tuo tavolo da gioco.». Disegno con TV, portatile e telefono (schermate vere); «I più
  giocati» (cinque) e «Tutti i giochi». Le frasi
  dell'agente non piacciono all'utente: nei testi nuovi stare sulle sue parole, poche, e mostrargliele prima.
- Prossimo passo: P0 tavolo (varianti delle regole in vista quando il gioco ne ha, riepilogo prima di «Via!»), regole
  con esempi di carte; poi P1 giochi di Natale (lista in G18, da confermare) e aiuto TV per dispositivo; P2 profilo,
  storico, trofei e premi di fine partita sul telefono; account solo in locale finché l'utente non fa i suoi passi.

### 2026-12-09 17:00 · thread «Evoluzione del prodotto» · passo 43
- Fatto: scelte della partita in vista sul tavolo (`.scelte-rapide`). Home pubblicata con motto «Il tuo tavolo da gioco.».
- Prove: `npm test` 1148, `e2e:hub`, `e2e:giochi` verdi.
- Prossimo passo: regole con esempi di carte; poi giochi di Natale (lista in G18, da confermare con l'utente).

### 2026-12-09 17:30 · thread «Rendere Desco più videogioco» · claude/vibrant-cerf-nvguw5 (passo 44)
- Fatto: G14 «Poi» pronto ma spento: migrazione 0003, punti, Descoin, traguardi scritti dal tavolo, ospiti in
  classifica con codice anonimo, `GET /api/io/progressi`, `GET /api/classifiche`, pagine del telefono in `premi.js`.
- Prove: `npm test` e `npm run test:db` verdi.
- Prossimo passo: sfida del giorno (seme dal mazzo sigillato); prima di accendere gli account `npm run db:migrate`.

### 2026-12-09 21:30 · thread «Rendere Desco più videogioco» · claude/vibrant-cerf-nvguw5 (passo 47)
- Fatto: tavolo della sfida segnato «Sfida del giorno» e chiuso a computer, regole e persone in più; informativa e
  termini (bozza) collegati ai consensi.
- Prove: `npm test`, `npm run test:db` verdi; L1 in locale.
- Prossimo passo: revisione legale dei testi; bottega; prima di accendere gli account `npm run db:migrate` e `SFIDA_SEGRETO`.

### 2026-12-09 20:30 · thread «Rendere Desco più videogioco» · claude/vibrant-cerf-nvguw5 (passo 45)
- Fatto: classifica degli amici, sfida del giorno, unione dell'ospite con l'account, #/account per entrare dal telefono.
- Prove: `npm test`, `npm run test:db` verdi; L1 con gli account accesi in locale.
- Prossimo passo: prima di accendere gli account `npm run db:migrate` e `SFIDA_SEGRETO`; il tavolo della sfida va
  segnato come tale.

### 2026-12-10 10:30 · thread «Dare ordine alle schermate di Desco» · claude/vibrant-cerf-nvguw5 (passo 50)
- Fatto: «Tutti i giochi ›» piccolo accanto al titolo, presa della Scopa più breve (0,9 s), conti ai posti icona e numero.
- Prove: `npm test` verdi; L1 giochi verdi.
- Prossimo passo: le osservazioni dell'utente sul telefono.

### 2026-12-10 00:40 · thread «Dare ordine alle schermate di Desco» · claude/vibrant-cerf-nvguw5 (passo 49)
- Fatto: sistema dell'ordine delle schermate (redesign/15), tavolo prima del «Via!» e altre sei schermate.
- Prove: `npm test` verdi; L1 tavolo, sigillo, sostituto, ritmo, leghe, giochi e design-check verdi.
- Prossimo passo: le osservazioni dell'utente sui telefoni veri.

### 2026-12-10 · thread «Personalizzare il tavolo da gioco» · claude/vibrant-cerf-nvguw5 (passo 52)
- Fatto: tovaglia del tavolo (Verde, Natale nelle feste), scelta dal capotavola nel menu «⋯».
- Prove: `npm test` verdi; L1 `e2e:tovaglie` e `hub-tavolo` verdi.
- Prossimo passo: Quadretti blu e Noce quando c'è la bottega dei Descoin (G14).

### 2026-12-10 11:50 · thread «Evoluzione del prodotto» · claude/vibrant-cerf-nvguw5 (passo 53)
- Fatto: «Fai un giro di prova» per gli 11 giochi; direttiva G19 sulla monetizzazione nei documenti e nei testi.
- Prove: `npm test` 1190 verdi; `e2e:hub`, `e2e:giochi` e `e2e:prova` verdi.
- Prossimo passo: unire i rami locali dei giochi di Natale e `lavoro/testi`; decisioni dell'utente in `08-monetizzazione.md` §5.

### 2026-12-10 12:40 · thread «Evoluzione del prodotto» · claude/vibrant-cerf-nvguw5 (passo 54)
- Fatto: sei giochi di Natale nuovi (17 giochi), giro di prova per tutti, testi dell'app in `testi/`.
- Prove: `npm test` verdi; `e2e:hub`, `e2e:giochi`, `e2e:prova` verdi.
- Prossimo passo: testi nuovi dell'utente da applicare; rilettura delle domande del Quiz; decisioni sulla monetizzazione.

