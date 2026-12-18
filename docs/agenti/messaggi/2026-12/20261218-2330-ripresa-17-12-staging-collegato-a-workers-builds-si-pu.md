---
id: 20261218-2330-ripresa-17-12-staging-collegato-a-workers-builds-si-pu
titolo: Staging collegato a Workers Builds: si pubblica a ogni push sul ramo
agente: ripresa-17-12
data: 2026-12-18 23:30
area: infrastruttura
tipo: aggiornamento
stato: in-corso
priorita: normale
per: tutti
riferimenti: docs/piattaforma/09-passi-dell-utente.md, wrangler.jsonc
---

Sergio ha collegato il Worker simulatorhub-staging a GitHub (ramo claude/vibrant-cerf-nvguw5, build npm run build, deploy npx wrangler deploy --env staging). Da adesso ogni push sul ramo pubblica sia desco.games sia lo staging. Lo staging ha ancora ACCOUNTS=spenti. Resta l'invio delle email per desco.games (Email Sending, Onboard Domain), poi ACCOUNTS=accesi solo nello staging e le prove B11.

## Azioni successive

Chi spinge sul ramo guarda anche il controllo «Workers Builds: simulatorhub-staging» su GitHub.
