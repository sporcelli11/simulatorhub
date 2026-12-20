# Backoffice · fase 8: contenuti

Sezione «Contenuti» della console (`/admin/`). Due cose, tutte e due vere sul sito:

1. **Annuncio nella pagina d'inizio**: titolo (fino a 60 caratteri), frase (fino a 200), immagine della libreria,
   pulsante «Gioca a …» verso un gioco del catalogo, giorno di inizio e di fine (giorni italiani). È l'impostazione
   `annuncio` di `services/api/src/impostazioni.js` (tabella `app_settings`); arriva al sito con `/api/catalogo`
   (`sito.annuncio`, già filtrato per giorni) e l'hub la disegna con `apps/hub/src/annuncio.js`, sotto «Gioca» su
   telefono e TV e sotto la banda sul computer. I testi passano sempre da `esc()`.
2. **Libreria delle immagini**: carica, descrivi (testo alternativo), cancella. Tabella `media` (migrazione 0015).

## Perché le immagini stanno nel database (e non su R2)

Il piano (§4.4 di `01-analisi-e-piano.md`) prevedeva un bucket R2. Un collegamento R2 in `wrangler.jsonc` verso un
bucket che non c'è ancora fa fallire la pubblicazione del Worker, e il bucket lo deve creare Sergio. Per avere la
funzione vera subito, senza servizi nuovi, le immagini stanno in Postgres:

- Poche e piccole: il browser della console le rimpicciolisce (al massimo 1600 px per lato, WebP o JPEG) e il server
  rifiuta oltre 600 kB. Con 50 immagini si resta sotto 30 MB.
- Il server non si fida del browser: legge il formato dai primi byte (`leggiImmagine` in `services/api/src/media.js`),
  accetta solo PNG, WebP e JPEG (niente SVG, che può contenere codice) e misura lui larghezza e altezza.
- L'id è l'impronta SHA-256 del contenuto: la stessa immagine non si duplica e `GET /api/media/:id` può stare in cache
  un anno (`immutable`); Cloudflare e i browser la servono senza tornare al database.
- Un'immagine usata dall'annuncio non si cancella (409) finché non la si toglie.

Se un giorno le immagini diventano tante o pesanti: si crea il bucket, si aggiunge `MEDIA` a `wrangler.jsonc` e si
spostano i byte su R2 tenendo la tabella per nome, descrizione e misure. Le rotte non cambiano.

## Che cosa non c'è (e perché)

- I testi dell'app non si cambiano dalla console: stanno nel codice e passano da `testi/` (CSV di Sergio, `npm run
  testi:applica`), con le prove. Cambiarli senza prove romperebbe le regole di scrittura.
- Copertine dei giochi: i giochi hanno i loro disegni nel codice; per ora la console non li sostituisce.

## Prove

- `test/api/media.test.mjs` (formato e misure dai byte, niente SVG), `test/api/impostazioni.test.mjs` (annuncio e giorni).
- `test/db/backoffice.db-test.mjs`, «contenuti: …» (carica, immagine pubblica con la cache, annuncio, 409, registro).
- `tools/e2e/admin-console.mjs`: carica un'immagine vera dal browser, la mette nell'annuncio e la vede sul sito.

## Non verificato

- Sul sito vero (serve «migra» per la tabella `media`).
- Su iPhone: Safari non sa salvare WebP dalla tela e la console usa JPEG; provato solo in Chromium.
