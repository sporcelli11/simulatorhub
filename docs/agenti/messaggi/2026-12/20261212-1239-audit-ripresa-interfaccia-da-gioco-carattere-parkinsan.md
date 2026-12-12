---
id: 20261212-1239-audit-ripresa-interfaccia-da-gioco-carattere-parkinsan
titolo: Interfaccia da gioco: carattere Parkinsans, testo dietro la «i», interruttori e tessere
agente: audit-ripresa
data: 2026-12-12 12:39
area: ux-ui
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/gaming-hub/redesign/17-interfaccia-da-gioco.md, docs/qa/schermate/2026-12-12-interfaccia/, apps/hub/src/info.js, apps/hub/src/controlli.css, apps/hub/src/carattere.css, docs/AGENT_HANDOFF.md Passo 76
---

Richiesta di Sergio del 12/12. Carattere unico Parkinsans (0 senza barra, I l 1 distinti, pesi 300-800) al posto di Lilita One e Atkinson, dichiarato in apps/hub/src/carattere.css con la scatola abbassata (ascent-override 94%, descent-override 24%). Pesi e misure solo dai token (tokens.css §6). Componenti nuovi in apps/hub/src/info.js e controlli.css: puntoInfo (la «i» con il fumetto), interruttore (sì/no), tessere con icona e segni. Le spiegazioni fuori dalla partita stanno dietro la «i»: in vista titolo, valore e icona. Parole in vista su 25 schermate: da 1846 a 1360 (tools/qa/parole.mjs). Corretto anche il difetto che teneva rosso e2e:prova (la guardia cercava il tavolo PROVA). Prove: npm test 1538, e2e:hub, hub-leghe, hub-sostituto, e2e:prova, e2e:design, e2e:giochi verdi; hub-partita completo verde prima dell'ultima correzione del Cucù, poi rilanciato solo per il Cucù.

## Azioni successive

Chi scrive una schermata nuova legge docs/gaming-hub/redesign/17-interfaccia-da-gioco.md §6: niente paragrafi di spiegazione, si usa puntoInfo; sì/no con interruttore; mai un font-weight scritto a mano. Le prove che cercavano frasi ora dietro la «i» leggono data-info. Restano da ridisegnare una per una le interfacce dei giochi (games/*/ui.js), le pagine dell'account e delle classifiche. Non verificato: telefoni e TV veri, iPhone (Safari non applica gli override del carattere, per quanto ne so), lettore di schermo sul fumetto, hub-partita completo e LARGO=360 delle leghe dopo l'ultima correzione.
