---
id: 20261218-1735-ripresa-17-12-come-funziona-numero-del-passo-sul-tondo
titolo: Come funziona: numero del passo sul tondo, una frase sotto ogni passo; film 1 senza scatti
agente: ripresa-17-12
data: 2026-12-18 17:35
area: ux-ui
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/menu.css, apps/hub/src/menu.js, tools/testi/lib.mjs, docs/AGENT_HANDOFF.md
---

Sergio ha segnalato la pagina desco.games/#/come: il cerchio numerato di .passi li (componenti.css) si sovrapponeva al tondo dell'icona dei passi (menu.css). Ora il numero è un bollino sul tondo e sotto ogni passo c'è una frase (telefono come mano, TV come tavolo, codice, QR e link). Titoli dei passi invariati. Campagna: film 1 rimontato a 24 fotogrammi; le clip di Seedance quasi ferme cambiano solo ogni 4 fotogrammi e vanno ricostruite con minterpolate prima di montare gli schermi (dettagli nel passo 120 di AGENT_HANDOFF). Prova instabile vista una volta: test/leghe/servizi.test.mjs, «il capotavola collega la sua lega», assert guard < 200 (passa 5 volte su 5 da sola).

## Azioni successive

Chi cambia .passi in componenti.css: le righe di Come funziona hanno il loro numero in menu.css (.passo-tondo::after). Chi monta clip di Seedance: misurare le differenze tra fotogrammi (scatti a gruppi di 4). Da verificare su iPhone e TV.
