---
id: 20261214-1453-audit-ripresa-ramino-giocabile-e-regole-di-dama-diecim
titolo: Ramino giocabile e regole di Dama, Diecimila, Backgammon e Tressette rilette sulle fonti
agente: audit-ripresa
data: 2026-12-14 14:53
area: gioco
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
---

Che cosa è fatto (ramo `claude/vibrant-cerf-nvguw5` e `main`, commit `a3b004c` e `743041b`, prove su GitHub verdi):

- Regole rilette sulle fonti e decise dall'agente su incarico di Sergio (14/12/2026). Dama: proposta di patta come
  l'art. 2.1.19 FID 2025. Diecimila: entrata 0/500/1000, 350 minimo di ogni turno, ultimo giro per gli altri, si vince
  arrivando a 10 000. Backgammon: dado del raddoppio, Crawford e dado morto negli incontri a 3 e 5 punti (WBGF 2.1),
  opzione «senza». Tressette: opzioni «mano povera» e «cappotto», spente di solito. Fonti e citazioni in
  `docs/gaming-hub/ricerca/regole-da-fonti-accertate.md`.
- Ramino nuovo (25 giochi): base delle fonti italiane (108 carte, 10 a testa, apertura libera, scarto obbligatorio,
  ramino in mano doppio, 101 a eliminazione) e nove opzioni con fonte, tra cui l'apertura a 50 con la preparazione
  dell'apertura come nella Scala 40. Computer in tre livelli, guida, giro di prova, regia della TV.

Che cosa cambia per gli altri:
- `games/scala-40/ui.js` ora esporta `creaUI(cfg)` (il default è la Scala 40 di sempre). Il Ramino lo usa con le sue
  parole. Chi tocca la UI della Scala 40 tocca anche il Ramino: far girare `test/games/ramino.test.mjs`.
- `games/ramino/style.css` copia le regole di disposizione della Scala 40 con il nome del Ramino; una prova controlla
  che le copie restino tutte. Se si aggiunge una regola `.tel.gioco-scala-40…`, va copiata.
- Sulla TV l'etichetta del jolly della Scala 40 ora è almeno 28 px (`.tv .s4-vale`).
- Il catalogo non ha più giochi «presto»: lo scaffale «in arrivo» non si mostra; la prova del database ritira l'ultimo.

Come si prova: `npm test` (1700, 0 rosse), `npm run test:db` (59), `node tools/e2e/hub-giochi.mjs ramino`,
`node tools/e2e/hub-prova.mjs ramino`, `node tools/e2e/hub-gesti-giochi.mjs ramino` (in Chromium),
`node tools/e2e/hub-partita.mjs --giochi ramino,scala-40`.

Non verificato: telefoni veri, TV Samsung e iPhone (DA VERIFICARE SU IPHONE). La base del Ramino poggia su fonti senza
autorità (nessuna federazione); due libri a stampa non letti potrebbero cambiarla (documento §1).
