# Backoffice · fase 6: impostazioni e stato dei servizi

Stato: fatta il 20/12/2026. Prove: `test/api/impostazioni.test.mjs`, `test/db/backoffice.db-test.mjs` («impostazioni: …»),
`tools/e2e/admin-console.mjs` (passo «impostazioni»: la striscia si vede sul sito e in manutenzione non si apre un
tavolo). Serve la migrazione 0013; prima, le impostazioni valgono come nel codice e la sezione dice che manca «migra».

## Impostazioni (valgono davvero)

| Impostazione | Nel codice | Che cosa fa | Dove si applica |
|---|---|---|---|
| Manutenzione | spenta | niente tavoli nuovi (503 `manutenzione`), striscia in alto; chi gioca continua | `services/signal/src/worker.js` e server di sviluppo (POST `/api/tavoli`), `apps/hub/src/catalogo-vivo.js` |
| Avviso in alto sul sito | vuoto | una frase (al massimo 160 caratteri, senza < e >) in alto su tutte le pagine | `GET /api/catalogo` → `sito.avviso` |
| Registrazioni | aperte | chiuse: il modulo risponde «Per qualche ora non si aprono account nuovi…»; chi arriva la prima volta con Google o Apple non resta registrato | `rotte-auth.js` (`registrazione`), `auth.js` (`user.create.after`) |

- Tabella `app_settings` (migrazione `0013_impostazioni`): solo ciò che è cambiato; un valore uguale al codice toglie
  la riga. Valori e controlli in `services/api/src/impostazioni.js`.
- Arrivano sul sito entro un minuto (cache di `/api/catalogo` e lettura del Worker ogni 30 secondi).
- Se il database non risponde valgono i valori del codice: un'impostazione non ferma il sito.
- Ogni cambio finisce nel registro della console con il prima e il dopo.

## Stato dei servizi

Database (tempo di risposta, versione), migrazioni della console fatte o mancanti (dallo schema: il Worker non ha la
cartella; `ULTIMA_MIGRAZIONE` deve essere l'ultima della cartella, lo controlla una prova), ambiente e account, email,
controllo anti-robot, contatori delle statistiche e token, tavoli (Durable Object e giurisdizione). Nessun segreto: si
dice solo se c'è e se funziona.

## Non fatto (e perché)

- Interruttori graduali per gioco: ci sono già in «Giochi» (acceso, nascosto, in pausa).
- Limiti di frequenza modificabili: sono binding di Cloudflare (`RL_SENSIBILE`, `RL_API`) e si cambiano solo in
  `wrangler.jsonc` con una pubblicazione; dalla console non si possono toccare.
