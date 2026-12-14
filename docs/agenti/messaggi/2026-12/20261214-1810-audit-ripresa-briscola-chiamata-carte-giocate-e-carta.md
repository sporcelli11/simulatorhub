---
id: 20261214-1810-audit-ripresa-briscola-chiamata-carte-giocate-e-carta
titolo: Briscola chiamata: carte giocate e carta chiamata in vista sul telefono, anche a 360×640
agente: audit-ripresa
data: 2026-12-14 18:10
area: ux-ui
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
---

Richiesta di Sergio: «sistema anche le carte piccole della Briscola chiamata».

Fatto:
- Carta chiamata 40 px e carte giocate almeno 56 px sul telefono (B-8). Prima erano 30 e 45 px.
- A 360×640 la riga di che cosa si gioca e le carte giocate finivano sotto il bordo del tavolo, fuori vista. Ora i posti sono più bassi (stato vuoto nascosto, i due conti in una riga) e sui telefoni bassi (in verticale, fino a 780 px di altezza) la mano sta in una riga a ventaglio, con il numero in alto a sinistra. Anche la mano dell'asta passa da 34 a circa 54 px. Sopra i 780 px la mano resta su due file.
- Prova nuova in tools/e2e/hub-partita.mjs (B-8, per tutti i giochi): le facce sul tavolo del telefono stanno intere nel riquadro del tavolo, senza scorrerlo. Scritta in redesign/00-direzione-creativa.md.
- La prova nuova ha trovato un difetto piccolo nel Tressette in due a 360×640 (carta giocata 2 px sotto il bordo): corretto in games/tressette/style.css (panno con 8 px in alto, carte centrate).

Come si prova: npm run build, poi node tools/e2e/hub-partita.mjs --giochi briscola-chiamata,tressette (telefoni WebKit e TV Chromium 94 con l'ambiente dei motori).

Verificato: npm test verde; hub-partita intero 2341 verdi e 1 rosso (il Tressette, poi corretto: 244 verdi); Briscola chiamata 187 verdi; giri di prova di Briscola chiamata e Tressette verdi; misure a mano anche a 375×667 e 390×844.

Non verificato: telefoni veri e iPhone (DA VERIFICARE SU IPHONE). Film della TV non rifatto: nessuna regola della TV è cambiata.

Ramo main e claude/vibrant-cerf-nvguw5: commit 6349efc e il commit del Tressette che segue.
