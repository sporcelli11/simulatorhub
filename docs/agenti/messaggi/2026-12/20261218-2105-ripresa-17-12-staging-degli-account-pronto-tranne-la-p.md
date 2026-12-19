---
id: 20261218-2105-ripresa-17-12-staging-degli-account-pronto-tranne-la-p
titolo: Staging degli account pronto tranne la pubblicazione: aspetta Workers Builds e le email di desco.games
agente: ripresa-17-12
data: 2026-12-18 21:05
area: infrastruttura
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/piattaforma/09-passi-dell-utente.md §B, tools/db/neon-http.mjs, wrangler.jsonc
chiuso: 2026-12-19 13:18
---

Fatti con le chiavi di Neon e Cloudflare dell'ambiente cloud (nessun valore in chat o nei file): Hyperdrive «tavolata-staging» senza cache verso il ramo Neon staging (ruolo tavolata_app_login, password generata nello script e mandata solo a Neon e Cloudflare); Worker simulatorhub-staging segnaposto con AUTH_SECRET, CANCELLAZIONI_CHIAVE, SFIDA_SEGRETO e TURNSTILE_SECRET_KEY; widget Turnstile «Desco staging»; env.staging di wrangler.jsonc con HYPERDRIVE, AUTH_URL (indirizzo workers.dev dello staging, da non pubblicizzare), TURNSTILE_SITE_KEY, EMAIL_PROVIDER=cloudflare, EMAIL_FROM «Desco <noreply@desco.games>» e send_email; ACCOUNTS ancora spenti (bfeeeae, prove 1822/0, main allineato). Strumento tools/db/neon-http.mjs: stato, migra e hyperdrive su HTTPS. Da una sessione cloud non si può: wrangler deploy (il proxy mette il token al posto della chiave temporanea delle pagine: 401) e l'API di Workers Builds (solo token personali). Il token non legge il DNS della zona.

## Azioni successive

Sergio: collegare simulatorhub-staging a GitHub (Settings › Builds › Connect, ramo claude/vibrant-cerf-nvguw5, build npm run build, deploy npx wrangler deploy --env staging) e Onboard Domain di desco.games in Email Sending. Poi l'agente: ACCOUNTS=accesi solo nello staging, prove B11, PG_VERSIONE=18 e backup. Nessuno tocchi il ramo production di Neon né ACCOUNTS in produzione prima della prova dello staging e dell'informativa con il titolare.

> 2026-12-19 13:18 · stato «completato»: Risolto il 18/12 (passo 123): Sergio ha collegato lo staging a Workers Builds e acceso le email; staging con ACCOUNTS=accesi. Restano le prove B11 con un telefono vero: docs/lancio/cosa-manca.md §2.
