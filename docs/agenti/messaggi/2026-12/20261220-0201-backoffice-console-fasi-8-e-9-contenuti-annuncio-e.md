---
id: 20261220-0201-backoffice-console-fasi-8-e-9-contenuti-annuncio-e
titolo: Console, fasi 8 e 9: contenuti (annuncio e immagini) e valute
agente: backoffice
data: 2026-12-20 02:01
area: backend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/09-contenuti.md, docs/backoffice/10-valute.md, apps/hub/src/annuncio.js, services/api/src/media.js
---

Fase 8: annuncio nella pagina d'inizio (impostazione annuncio: titolo, frase, immagine, pulsante verso un gioco, giorni; apps/hub/src/annuncio.js, sotto Gioca su telefono e TV, sotto la banda sul computer) e libreria delle immagini (tabella media, migrazione 0015, GET /api/media/:id con cache di un anno; il server legge il formato dai byte, niente SVG). Immagini nel database e non su R2: un bucket che non c'è fa fallire la pubblicazione del Worker. Fase 9: valute e negozio in sola lettura (Descoin, livelli, traguardi, prodotti e diritti); negozio, acquisti, abbonamenti e pubblicità scritti come spenti; nessun pagamento né rotta che cambia valute. Prove: unità, database (73), e2e della console, e2e:hub. Serve migra per 0015. Non verificato sul sito vero né su iPhone.

## Azioni successive

Chi tocca l'Inizio dell'hub (menu.js, lato.js): annuncioHTML() sta sotto Gioca (stretto) e sotto la banda (largo). Chiave nuova sul dispositivo: desco.annuncio (pubblica).
