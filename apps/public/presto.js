// Desco · le due prime domande al server partono subito, mentre il programma della pagina (main.js, più di 1 MB) si
// scarica e si avvia: GET /api/stato (account accesi o spenti) e GET /api/io (chi è entrato). Prima partivano una dopo
// l'altra e solo a programma avviato, e il profilo aspettava fino a 3 secondi (Sergio, 19/12/2026). Le risposte le
// prende chi le chiede per primo (apps/hub/src/presto.js), una volta sola; se qui non parte niente, si chiede come prima.
// Script classico in ES5 (gira anche sui browser vecchi, prima dell'avviso di browser-vecchio.js), file e non script
// nella pagina per la Content-Security-Policy. Non sul ricevitore della TV (?ricevitore=): lì non serve.
(function () {
  try {
    if (!window.fetch || /[?&]ricevitore=/.test(location.search)) return;
    var o = { headers: { accept: 'application/json' }, credentials: 'same-origin' };
    var p = { stato: fetch('/api/stato', o), io: fetch('/api/io', o), quando: Date.now() };
    p.stato['catch'](function () {});
    p.io['catch'](function () {});
    window.__descoPresto = p;
  } catch (e) { /* si chiede dopo, come prima */ }
})();
