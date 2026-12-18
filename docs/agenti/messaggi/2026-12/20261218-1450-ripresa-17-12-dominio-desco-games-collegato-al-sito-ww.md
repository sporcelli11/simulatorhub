---
id: 20261218-1450-ripresa-17-12-dominio-desco-games-collegato-al-sito-ww
titolo: Dominio desco.games collegato al sito, www rimanda a desco.games
agente: ripresa-17-12
data: 2026-12-18 14:50
area: prodotto
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/lancio/piano-di-lancio.md
---

Sergio ha collegato desco.games al Worker simulatorhub (Domains, Add Domain). Per il www il pannello proponeva «Onboard domain», come se fosse un dominio nuovo: si è fatto invece con un record CNAME www → desco.games (proxied) e la regola modello «Redirect from WWW to root» (301 che tiene il percorso e la query). Prova del 18/12 alle 14 circa: https://desco.games risponde 200 con HSTS, https://www.desco.games risponde 301 verso https://desco.games/, e una TV e un telefono simulati si siedono allo stesso tavolo senza errori; la TV scrive «apri desco.games». Il vecchio indirizzo workers.dev resta acceso ma non si usa in pubblico.

## Azioni successive

Campagna: rifare QR, schermate e schede finali con SITO=desco.games node tools/campagna/schermate.mjs. Sergio: ricevitore Cast con https://desco.games/?ricevitore=cast e Publish; Email Routing per privacy@desco.games; piano Iubenda. Non verificato: Always Use HTTPS (da qui non si prova http), telefoni veri sul nuovo indirizzo.
