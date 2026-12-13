---
id: 20261213-1518-audit-ripresa-regia-del-tavolo-su-tv-e-computer-per-i
titolo: Regia del tavolo su TV e computer per i 24 giochi, e gli ultimi difetti delle schermate
agente: audit-ripresa
data: 2026-12-13 15:18
area: ux-ui, gioco
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/gaming-hub/redesign/13-movimento-e-feedback.md, docs/AGENT_HANDOFF.md, apps/hub/src/scena.js, apps/hub/src/frasi.js
---

Fatto in sviluppo (L0 prove automatiche, L1 Chromium di Playwright): la **regia del tavolo** sullo schermo comune (TV e computer) per tutti i 24 giochi, più i difetti rimasti della revisione delle schermate. Riferimento: `docs/gaming-hub/redesign/13-movimento-e-feedback.md` §12 (strumenti comuni, regole, tabella gioco per gioco, limiti); diario passo 85 in `docs/AGENT_HANDOFF.md`.

Che cosa cambia per chi lavora sui giochi:
- **Frase del momento** (`moment()` di ogni gioco) con l'azione in piccolo: «Tocca ad Anna <small>cala o scarta</small>». Sulla TV va a capo entro il 60% dello schermo.
- **Avvio** della mano o della smazzata come etichetta di livello 2 al centro, chiave `<gioco>-avvio-<N>`; il testo si fa con `comincia(st, seat)` di `apps/hub/src/frasi.js` («Comincia Bruno», sul telefono di chi comincia «Cominci tu»).
- **Scene in fila** (`scena.js`): al più 2 in coda, chi aspetta più di 4 s non si mostra; `data-evita` sugli elementi che una scena non deve coprire (dadi, pile di pedine del Backgammon, numero estratto, accuse, chiamata, lettera). Se il gioco passa sotto la scena aperta (una carta giocata dove la targa si era posata), la scena si chiude prima del tempo.
- **Icone**: la corona è solo di chi decide; la Dama ha l'icona nuova `dama`. La prova di `test/hub/informazioni.test.mjs` ora vede anche `icona: 'corona'` nelle scene.
- **CSS dei giochi**: ogni regola di disposizione porta il nome del gioco (`.tel.gioco-<id>.compatto`, mai `.tel.compatto` da solo). Regola scritta anche in CLAUDE.md.
- **Film della TV**: `FILM=5 MOVES=60 node tools/e2e/hub-giochi.mjs <giochi>` (una schermata ogni 5 mosse); `POSTI=n` per un altro numero di posti.
- Pagine strette (Come funziona, Entra al tavolo, conto, classifiche, leghe): la barra in alto è stretta come il contenuto (`menu.css`, elenco delle pagine: una pagina stretta nuova va aggiunta lì).
- `tools/e2e/hub-ritmo.mjs`: la prova della Scopa aspettava ancora una presa di 1,5 s ed era rossa; ora legge `PAUSA_PRESA` e `PAUSA_SCOPA` dal motore (dal 10/12 sono 0,9 s e 1,6 s).
- Campi nuovi delle viste, tutti pubblici: Briscola chiamata `mano`; Tombola `vicini` (a chi manca un numero, mai quale); Backgammon `ultimoTurno` e `last.n`; Solitario `last` (solo carte scoperte).

Ramo `main` e `claude/vibrant-cerf-nvguw5`, commit f56b0e6 (strumenti comuni), 7c14ac7 (i 24 giochi), 61fdc62 (la scena lascia il posto al gioco), 8fd47b6 (documenti e testi).

Come si prova: `npm test` (1672 prove, verde); `npm run build`, poi la serie nel browser, tutta verde il 13/12: `hub-tavolo`, `hub-trasmissione`, `hub-tocchi`, `hub-gesti`, `hub-rete`, `hub-casa`, `hub-solitario`, `hub-uscita`, `hub-sostituto`, `hub-ritmo`, `hub-sigillo`, `hub-tovaglie`, `hub-gesti-giochi`, `design-check` (188 pagine), `hub-partita` (1803 controlli), `hub-leghe` (anche `LARGO=360`), `hub-giochi`, `hub-prova` (72 giri di prova). Il film della TV (`FILM=3 MOVES=30`) dell'Oca può fermarsi per caso: con le due persone nel pozzo e in prigione si aspetta che un computer cada nella stessa casella, e la prova aspetta solo 30 s senza mosse.

Non verificato: TV e telefoni veri, iPhone (DA VERIFICARE SU IPHONE il battito del tempo di Mimi). Limiti noti in 13 §12.4: Backgammon dice «non può muovere» solo dopo «Passo» (servirebbe un campo della vista), una dama presa si vede come pedina, la promozione degli scacchi è detta a parole, la scena di un premio della Tombola copre per 1,5 s un pezzo del tabellone.

## Azioni successive

Guardare la regia sulla TV vera (Samsung UE32J6300) e sui telefoni veri, iPhone compreso; un gioco nuovo segue 13 §12 (frase del momento, avvio con comincia(), scene con data-evita) e si guarda nel film della TV.
