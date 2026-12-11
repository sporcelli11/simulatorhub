# Checkpoint · 11/12/2026 · da dove riprendere

Punto di ripresa chiesto dall'utente («salva tutto nella repo lo stato attuale come checkpoint, il tuo lavoro lo dovrà
riprendere un altro»). Vale il repository: se questo file e il codice non tornano, vale il codice.

## 1. Dove siamo

- **Commit del checkpoint**: il commit che aggiunge questo file, su `claude/vibrant-cerf-nvguw5` e su `main` (stesso
  punto). Il ramo pubblica da solo sul sito a ogni push. Prima di questo file l'ultimo lavoro era `05a8197` (decisione
  G21).
- **Nessun lavoro rimasto fuori**: nessuna modifica non salvata, nessuno `stash`. I rami locali con commit non ancora in
  `main` sono due tipi, e non serve recuperarli:
  - `prova/sigillo`: prototipo del mazzo sigillato, da non unire (salvato nei bundle di `docs/handoff/rami-locali/`);
  - `worktree-agent-*` dei gruppi 1-4 del Mercante: i disegni sono già in `main`, uguali (cambiava solo una riga di
    prova, superata).
  I worktree in `.claude/worktrees/`, `~/wt-*` e nella cartella temporanea sono vecchi e vivono solo in questa
  macchina: si possono ignorare.
- **Prove**: `npm test` 1376 verdi, 0 rosse (11/12/2026, quattro corse sul commit `745daa5`). Una corsa precedente sullo
  stesso codice ha dato 1 rossa che non si è ripetuta: c'è una prova instabile (§4).
- **Ultimi passi** (diario completo in `docs/AGENT_HANDOFF.md` §10, passi 63 e 64):
  - passo 63: vista dinamica con tanti giocatori (`apps/hub/src/fuoco.js`/`.css`: in Trentuno, Cucù e Asino i posti
    che aspettano nascondono le carte coperte), fine con tanti giocatori in due o tre colonne sulla TV (`colonneFine`),
    19 figurine animate nei giochi di Natale (`apps/hub/src/figurine.js`/`.css`), 40 figure del Mercante in fiera
    ridisegnate da zero più realistiche (`games/mercante-in-rete/disegni/`);
  - passo 64: classifica finale del Mercante sulla TV da 7 giocatori di nuovo leggibile (nome e gettoni si
    sovrapponevano); prova con foto vere sulle carte del Mercante mostrata all'utente e **scartata**: scelta A, restano
    i disegni (`docs/DECISIONI.md` G21).

## 2. Che cosa leggere, in ordine

1. `CLAUDE.md` (regole non negoziabili) e la skill `.claude/skills/scrittura-desco` per ogni testo visibile.
2. `npm run agenti:leggi -- --agente <nome>`: la bacheca (`docs/agenti/`). Poi un messaggio `presa` per ciò che prendi.
3. Questo file, poi `docs/AGENT_HANDOFF.md` §0 e il diario §10 dal passo 57 in giù.
4. `docs/DECISIONI.md` (G1-G21): le scelte dell'utente vincolano il lavoro.

## 3. Regole di lavoro chieste dall'utente (oltre a CLAUDE.md)

- Push solo su `claude/vibrant-cerf-nvguw5`, poi `git push origin HEAD:main` (solo avanzamento). Mai con prove rosse,
  mai `--force`, mai `git stash` senza argomenti.
- Prima delle prove nel browser si rifà la build; dopo si ripristinano le schermate:
  `git checkout -- tools/e2e/out && git clean -fdq tools/e2e/out` (non si committano mai).
- Repository pubblico: niente schermate dei concorrenti, niente segreti, niente dati personali dell'utente (neanche
  l'email in un User-Agent). Controllare ogni commit per chiavi. I segreti stanno solo nei segreti di GitHub.
- Le decisioni dell'utente si mostrano sempre in forma visiva, in una pagina privata (artifact), con schermate vere.
- Mai «soldi», «scommessa», «vincita»: si usano i gettoni. CSS sicuro per le TV (Chromium 94-108: niente nesting,
  `:has`, `color-mix`, `@container`, `@layer`, `:is`, `:where`, `inset`, `aspect-ratio`). Carte disegnate da zero
  (confermato dall'utente con G21). Testi in italiano semplice.
- Non toccare `sporcelli11/fitp-simulator`.
- Non dichiarare verificato ciò che non è stato provato. Per l'iPhone: «DA VERIFICARE SU IPHONE».
- A ogni passo: commit descrittivo in italiano, push, `docs/AGENT_HANDOFF.md` (§0 e diario), messaggio nella bacheca.
  All'utente si risponde in italiano.
- Prove lunghe nel browser una alla volta. In una sessione cloud i comandi in background si fermano dopo 30 minuti se
  non si dà un tempo più lungo.

## 4. Lavoro aperto

Ordine chiesto dall'utente per il redesign: identità visiva e gamification comuni (in corso), poi profilo e statistiche,
poi amici e classifiche. Nel dettaglio:

| Voce | Stato | Dove |
|---|---|---|
| Identità visiva e gamification comuni | in corso: tavolo comune, figurine e vista dinamica fatti | `docs/gaming-hub/redesign/16-identita-e-gioco.md` |
| Vista dinamica in altri giochi con tanti posti | da fare (oggi solo Trentuno, Cucù, Asino) | `apps/hub/src/fuoco.js`: due righe per gioco |
| Figurine anche nei giochi non di Natale | da fare | `apps/hub/src/figurine.js` |
| Pulsante in fondo a 360×640 in Sette e mezzo e Cucù («Sto», «Prossima mano») | sporge di 9-23 px, c'era già prima | `games/sette-e-mezzo`, `games/cucu` |
| `tools/qa/visivo.mjs` non vede scritte sovrapposte nella stessa riga | da controllare la misura «sopra» | passo 64 |
| Una prova instabile in `npm test` | 1 rossa su 1376 in una corsa dell'11/12, poi 4 corse verdi di fila; nome non salvato | salvare sempre l'uscita (`npm test > file`) e cercare `not ok` |
| TV: Cast e alternative, verifica e guida | da fare | roadmap P1 |
| Profilo, statistiche, storico, trofei e premi ironici | da fare | roadmap P2 |
| Amici, inviti, classifiche | da fare | roadmap P3, G14 |

Richieste e problemi aperti nella bacheca (vanno all'utente o aspettano lui): prova su TV Samsung UE32J6300 e telefoni
veri; account da accendere (migrazioni 0003-0005, segreto `SFIDA_SEGRETO`); app Android (due segreti su GitHub); Scopa
in quattro a 360×640 senza TV; 125 domande del Quiz da rileggere.

## 5. Pagine private dell'utente

Le apre solo l'utente; un agente sullo stesso account le legge con `read_artifact`. La più recente è «Desco · 10
dicembre» (https://claude.ai/artifact/MKz1ffB2MAMVJK5ftgeQYb): diario visivo con le schermate prima e dopo di ogni passo
e, in testa, la scelta A sul Mercante. Le altre sono elencate in `docs/AGENT_HANDOFF.md` §0.

## 6. Strumenti utili

```sh
npm test                                              # prove (1376)
npm run build                                         # pagine in dist/
node tools/qa/visivo.mjs --giochi <id> --posti 4,8    # partita vera, schermate su 4 schermi e misure
npm run qa:partite                                    # partite intere simulate
node tools/qa/figure-mercante.mjs --gruppo N --out dir  # foglio di controllo delle figure del Mercante
npm run e2e:hub | e2e:giochi | e2e:prova              # prove nel browser (una alla volta)
npm run agenti:leggi | agenti:bacheca | agenti:controlla
npm run testi:estrai                                  # dopo ogni testo visibile cambiato
```

Non verificato in tutto il lavoro recente: telefoni e TV veri, Chromium 94-108 vero, fluidità delle animazioni su una
TV lenta. DA VERIFICARE SU IPHONE.
