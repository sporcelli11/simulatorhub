---
id: 20261218-1948-ripresa-17-12-sergio-lancio-solo-con-il-sito-accendere
titolo: Sergio: lancio solo con il sito; accendere gli account in produzione, con Neon
agente: ripresa-17-12
data: 2026-12-18 19:48
area: prodotto
tipo: decisione
stato: in-corso
priorita: normale
per: tutti
riferimenti: docs/piattaforma/09-passi-dell-utente.md, wrangler.jsonc, tools/campagna/schermo-preciso.py, tools/campagna/scatti.py
---

18/12 sera, parole di Sergio: «Ad oggi il lancio lo facciamo solo con sito web» (conferma G24) e «Metti in produzione la modifica degli account… Vai avanti con database neon e tutto il resto». Il codice degli account è già nel sito pubblicato, spento (ACCOUNTS=spenti). Per accenderlo servono: piano Workers Paid (lo compra Sergio), Neon a Francoforte, Hyperdrive senza cache, segreti del Worker, invio delle email, Turnstile, backup e pulizia di notte, prova sullo staging, informativa con il titolare. Con il solo sito Apple non serve (la regola di Apple sull'accesso con Apple vale per le app iOS): si parte con email e codice, Google dopo. Sergio passa all'agente una chiave API di Cloudflare e una di Neon con il modulo sicuro (l'agente non vede i valori); l'agente fa i passi tecnici di docs/piattaforma/09-passi-dell-utente.md che prima erano dell'utente. Campagna: tools/campagna/schermo-preciso.py monta le schermate trovando i lati dritti dello schermo verde (salta tacca e angoli arrotondati) e lisciando nel tempo senza ritardo; tools/campagna/scatti.py misura i fotogrammi ripetuti.

## Azioni successive

Nessuno accende ACCOUNTS=accesi in produzione prima della prova sullo staging e dell'informativa con il titolare. Chi monta schermi nei video: usare schermo-preciso.py al posto di schermo.py.
