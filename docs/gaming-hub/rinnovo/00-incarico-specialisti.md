# Rinnovo dei giochi di Natale · incarico degli specialisti (22/12/2026)

Richiesta di Sergio: i giochi di Natale non devono essere «versioni digitali» dei giochi di sempre, ma giochi con una
personalità propria: divertimento, interazione, suspense, competizione, momenti da condividere, qualcosa da fare anche
per chi è eliminato. Il telefono è la mano privata, la TV è il tavolo di tutti. Regole giuste prima degli effetti;
niente complicazioni; chi gioca capisce sempre che cosa succede e perché.

Uno specialista per gioco, indipendente. **Sola lettura sul codice**: scrive solo il suo rapporto,
`docs/gaming-hub/rinnovo/giochi/<id>.md`. Niente commit, niente push, niente bacheca: li fa il responsabile di prodotto,
che può contestare o scartare ogni proposta.

## Che cosa si legge

- `CLAUDE.md` (regole di prodotto: non negoziabili), `games/<id>/` per intero, `test/games/<id>*.test.mjs`,
  `games/guide.js` e `games/catalog.js` alla voce del gioco, `packages/engine/src/match.js` (il contratto).
- `docs/gaming-hub/redesign/18-arene.md`, `13-movimento-e-feedback.md` (§5 scene, §12 regia della TV),
  `docs/qa/audit-giochi/feste.md`, `docs/gaming-hub/ricerca/giochi-delle-feste.md`, `tombole-regionali.md`,
  `varianti-regionali.md`, `proprieta-intellettuale.md`: solo le parti del proprio gioco (grep).
- Pezzi comuni già pronti: `apps/hub/src/frasi.js` (scene, targhette, conti), `figurine.js` (`unaVolta`), `arene.js`,
  `motion.js` (carte che volano), `reazioni.js`, `suoni.js`, `rules.automatica`, `rules.pausa`, `rules.pensa`.

## Come si guarda il gioco

Film della TV e del telefono, in una cartella propria (mai `tools/e2e/out`, che è nel repository):
`OUT=<cartella> FILM=3 MOVES=30 DURATA=60000 node tools/e2e/hub-giochi.mjs <id>` (serve `dist/`, già costruita: non
rilanciare `vite build`). POSTI=n cambia il numero di posti. Il computer ha 4 processori e 12 specialisti: al massimo
due film, uno alla volta, e niente `npm test` intero (solo la prova del gioco).

## Ricerca

Almeno 4 fonti lette davvero (WebSearch, WebFetch; se un sito non si apre se ne prova un altro; niente strumenti a
pagamento). Per ogni informazione: **DOCUMENTATO** (due fonti indipendenti), **UNA FONTE**, **DA VERIFICARE**,
**PROPOSTA NOSTRA**. Mai inventare tradizioni. Poi 2-3 giochi digitali o da salotto da cui imparare una meccanica (mai
nomi, grafica o testi altrui).

## Il rapporto (al massimo 200 righe, italiano semplice)

1. Il gioco in tre righe e com'è giocato davvero, in famiglia.
2. Regole e varianti, con fonte ed etichetta.
3. Com'è oggi in Desco: che cosa si vede sulla TV e sul telefono (dalle schermate), che cosa fa chi aspetta e chi è fuori.
4. Problemi, in ordine di gravità, con file e riga o schermata. Un difetto di regole o di privacy va in cima.
5. Proposte, **al massimo sei**, dalla più importante. Per ognuna: che cosa succede sulla TV e sul telefono; regola
   tradizionale, variante o proposta nostra (una regola nostra è sempre un'opzione spenta o un modo a parte, dichiarato);
   beneficio; complessità (S/M/L) e file toccati; rischi; bilanciamento; priorità consigliata P0-P3; criteri di
   accettazione che una prova può controllare.
6. **La sola cosa da fare se se ne può fare una.**
7. Fonti con indirizzo.

## Gusti di Sergio (vincolano le proposte)

TV con pochissimo testo e cose enormi («un nonno miope deve leggerle»); dire sempre a chi gioca che cosa fare; disegni
originali fatti in codice (SVG/CSS), niente immagini generate; niente «Estrai» da toccare: ciò che è automatico va da
sé; niente che copra le informazioni che servono; sul telefono niente aree vuote. Mai denaro, scommesse, vincite.
Animazioni leggere (transform e opacity, Chromium 94), che non rallentano la partita e non cambiano lo stato.
