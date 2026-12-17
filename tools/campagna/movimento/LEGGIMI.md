# Video in grafica animata (prova del 17/12/2026)

Gli strumenti della sequenza dimostrativa di 20 secondi (`docs/campagna/stato-strategia-video.md` §10). Qui ci sono solo
gli script: schermate, video e suoni non entrano nel repository.

1. `cattura.mjs` gioca una Briscola in quattro sul sito in locale (`npm run dev`) e salva le schermate vere della TV e
   dei telefoni prima e dopo ogni carta, con la posizione delle carte (`meta.json`).
2. `scena.html` è la scena in Three.js: si apre da una cartella servita in locale che contiene `index.html` (questo
   file), `a/` (le schermate preparate, `giocate.json`, `logo.svg`), `three/` (collegamento a `node_modules/three`) e
   `p.woff2` (il carattere Parkinsans). La pagina espone `window.frame(t)` e `window.DURATA`.
3. `rendi.mjs <uscita.mp4> [fps] [da] [a]` apre la scena in Chromium senza scheda grafica, fotografa ogni fotogramma e
   lo passa a FFmpeg. Si rende a 60 fotogrammi e si porta a 30 con `tmix=frames=2` per la scia del movimento.

Le posizioni di partenza e di arrivo delle carte vengono dalla pagina vera: se cambia il tavolo della Briscola si
rifà la cattura. Nessuna schermata si disegna a mano.
