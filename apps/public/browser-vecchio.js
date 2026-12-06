/* Browser troppo vecchi (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 32): invece della pagina
   bianca o di un menu che non risponde, un avviso. Script classico in ES5: deve girare proprio dove il resto non
   parte. Che cosa serve a Tavolata, letto dal codice (prima versione di Chromium in parentesi):
     moduli    la pagina è uno script di tipo module (61)
     sintassi  ?. ?? ||= &&=: build con target es2022 (vite.config.js), il minificatore scrive anche &&= (85);
               lo prova browser-sintassi.js, caricato prima di questo
     at        Array.prototype.at: menu.js, salotto.js, packages/engine/src/match.js (92)
     websocket il collegamento al tavolo, net.js (16)
     css       le proprietà personalizzate CSS: colori e misure in tokens.css (49)
   Le TV con Chromium 94-108 passano tutte (test/hub/browser-vecchio.test.mjs). structuredClone (98) sta solo nei
   motori, che girano sul server. Se il controllo fallisce, main.js non parte (data-vecchio). File e non script dentro
   la pagina: la Content-Security-Policy (apps/public/_headers) ammette solo script del sito (test/hub/csp-pagine). */
function browserMancano(w){
  var m = [], d = w.document, s = d && d.createElement ? d.createElement('script') : null;
  if (!s || !('noModule' in s)) m.push('moduli');
  var at = !!(w.Array && w.Array.prototype && typeof w.Array.prototype.at === 'function');
  /* Ogni browser con Array.prototype.at (Chromium 92, Firefox 90, Safari 15.4) capisce già ?. ?? ||= &&= (Chromium 85,
     Firefox 79, Safari 14): senza il segno di browser-sintassi.js ma con at, quel file non è arrivato (rete) e la
     pagina non si ferma per questo. */
  if (w.tavolataSintassi !== true && !at) m.push('sintassi');
  if (!at) m.push('at');
  if (!w.WebSocket) m.push('websocket');
  if (!w.CSS || typeof w.CSS.supports !== 'function' || !w.CSS.supports('color', 'var(--prova)')) m.push('css');
  return m;
}
(function (w) {
  var m = browserMancano(w), d = w.document, app = d.getElementById('app');
  if (!m.length || !app) return;
  d.documentElement.setAttribute('data-vecchio', m.join(' '));
  var tv = /^#\/?tv\//.test(w.location && w.location.hash || '');
  app.innerHTML = '<div class="vecchio" role="alert" style="padding:12vh 1em 0"><div style="max-width:34em;margin:0 auto;'
    + 'padding:1.5em;font:1.25em/1.5 sans-serif;color:#1D2320;background:#FAF5EA;border-radius:.5em">'
    + '<h1 style="margin:0 0 .5em;font-size:1.6em">Browser troppo vecchio</h1>'
    + (tv
      ? '<p>Tavolata non funziona con il browser di questa TV. Aggiorna il software della TV, oppure giocate dai telefoni: il tavolo si vede anche lì.</p>'
      : '<p>Tavolata non funziona con questo browser. Aggiornalo, oppure apri la pagina con un altro browser aggiornato: Chrome, Firefox, Safari o Edge.</p>')
    + '</div></div>';
})(window);
