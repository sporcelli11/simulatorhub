# Backoffice · 03 · Statistiche (fase 2)

Scritto il 19/12/2026. Sezione «Statistiche» della console (`/admin/#/statistiche`). Codice:
`services/api/src/admin/statistiche.js` (lettura), `services/api/src/admin/rotte.js` (`GET /api/admin/statistiche`),
`apps/admin/src/sezioni.js` (pagina), `services/api/src/statistiche.js` (`dispositivoDa`, blob8),
`services/db/migrations/0009_giorni_attivi.js`, `services/api/src/rotte-io.js` (giorno di uso). Prove:
`test/api/admin-statistiche.test.mjs`, `test/db/backoffice.db-test.mjs` («statistiche»), `test/db/schema.db-test.mjs`,
`tools/e2e/admin-console.mjs` (schermata `06-statistiche.png`).

## 1. Da dove vengono i numeri

Nessun evento nuovo in parallelo (richiesta in bacheca `20261219-1754`): la console legge ciò che c'è già.

| Parte della pagina | Fonte | Che cosa dice |
|---|---|---|
| Visite, tavoli, partite cominciate, finite, abbandonate, registrazioni | Contatori del sito (`conta()`, Workers Analytics Engine, dataset `desco_statistiche`, 3 mesi) | Tutto il sito, ospiti compresi, senza sapere chi |
| Da dove arrivano le visite, campagne, «visita → prima partita» | Contatori | Fonte, mezzo e campagna dei link (utm) |
| Dispositivi | Contatori, nuovo `blob8` della visita | Telefono, tablet, computer o TV, dal tipo di browser; lo user agent non si salva |
| Giochi e modi | Contatori | Partite cominciate e finite per gioco e modo, persone e computer per partita |
| Account attivi oggi, in 7 e in 30 giorni; attivi nel periodo | Database: `user_activity_days` più le partite scritte | Solo account |
| Account nuovi e confermati | Database: `users` | |
| Ritorno dopo 1, 7, 30 giorni | Database | Fra gli account nati negli ultimi 90 giorni, quanti sono attivi esattamente quel giorno dopo |
| Partite scritte per gioco | Database: `matches` | Solo le partite che il tavolo scrive (almeno un account confermato) |

Periodi: 7, 30 o 90 giorni, ognuno confrontato con il periodo uguale prima. Giorni in UTC. CSV: giorno per giorno,
campagne, giochi e modi, partite scritte; ogni esportazione va nel registro.

**Abbandonate** = partite cominciate meno partite finite (lasciate a metà o ancora in corso alla fine del periodo).

**Account attivo** in un giorno: ha aperto Desco con l'accesso fatto (`GET /api/io`, una riga per giorno) o ha giocato
una partita scritta. I giorni di uso si contano dal rilascio della fase 2 (20/12/2026): prima di allora il ritorno è
basso per costruzione.

## 2. Che cosa resta fuori, e perché

- **Ospiti come persone diverse**: mai. Sergio il 19/12 sera (G28): gli ospiti, anche sotto i 14 anni, non si
  tracciano; la scelta B2 è superata. Gli ospiti ci sono solo nei contatori senza codici (visite, se accettano il
  banner; tavoli e partite).
- **Visite e provenienza**: dal 19/12 sera (banner «Cookie e statistiche», `apps/hub/src/consenso.js`) si contano solo
  per chi tocca «Accetta». La pagina della console lo scrive sotto il grafico. I numeri delle visite quindi sono più
  bassi delle visite vere; il rapporto «visita → prima partita» può superare il vero.
- **Partite scritte**: solo quelle con almeno un account confermato (G28).
- **Durata delle visite e delle sessioni**: richiederebbe un codice per pagina o per persona; non c'è.
- **Imbuto completo** (visita → tavolo → partita → fine): c'è per campagna, con numeri complessivi; non segue persone.
- Partite al tavolo di casa senza rete: girano solo nella pagina, non si contano.

## 3. Che cosa serve da Sergio

Il token per leggere i contatori, come segreto del Worker `simulatorhub`:

1. Cloudflare › My Profile › API Tokens › Create Token › Custom token, permesso **Account › Account Analytics › Read**,
   solo l'account di Desco.
2. Worker `simulatorhub` › Settings › Variables and Secrets › Add › Secret `CF_STATISTICHE_TOKEN`.
3. Se il token vede più account: anche `CF_ACCOUNT_ID` (variabile). Altrimenti la console prende il primo.

Senza token la sezione mostra solo i numeri del database e dice perché.

## 4. Privacy

- Nessun dato nuovo nei contatori, a parte la parola del dispositivo (non identifica nessuno).
- `user_activity_days`: id dell'account e giorno. Niente ora, pagina, IP o dispositivo. Si cancella con l'account e
  dopo 13 mesi (`npm run db:pulizia`, `giorniAttiviGiorni: 400`). Va dichiarata nell'informativa con le statistiche
  degli account (punto per il legale).
- Il token sta solo nel Worker; la console non lo vede e non lo manda al browser.

## 5. Non verificato

- La lettura vera da Analytics Engine: verificata da Sergio il 19/12 alle 19:56 sul telefono (migrazione 0009 e
  token messi, le visite compaiono in «Statistiche»). I singoli numeri non sono stati confrontati con `npm run statistiche`.
- Il riconoscimento della TV dallo user agent: provato su stringhe note (Tizen, webOS, Fire TV, Bravia), non sulla TV
  Samsung vera.
- La pagina su telefono: pensata per il computer; sotto 900 px la barra va sopra, i grafici si stringono.
