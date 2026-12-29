/* Browser troppo vecchi (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 32): invece della pagina
   bianca o di un menu che non risponde, un avviso. Script classico in ES5: deve girare proprio dove il resto non
   parte. Che cosa serve a Desco, letto dal codice (prima versione di Chromium in parentesi):
     moduli    la pagina è uno script di tipo module (61)
     sintassi  async, generatori async, «...», catch senza variabile (66): il build (vite.config.js, es2022 e
               chrome76) riscrive ?. ?? ||= &&= per le TV del 2021 (Chromium 76 e 79);
               lo prova browser-sintassi.js, caricato prima di questo
     at        Array.prototype.at: menu.js, salotto.js, packages/engine/src/match.js (92); se manca la mette
               browser-aggiunte.js, caricato per primo, con Object.hasOwn (93) e structuredClone (98): così passa
               anche il Chromecast di seconda e terza generazione, che ha Chromium 90
     websocket il collegamento al tavolo, net.js (16)
     css       le proprietà personalizzate CSS: colori e misure in tokens.css (49)
   Le TV con Chromium 94-108 e il Chromecast (Chromium 90) passano tutti (test/hub/browser-vecchio.test.mjs). structuredClone (98) sta solo nei
   motori, che girano sul server. Se il controllo fallisce, main.js non parte (data-vecchio). File e non script dentro
   la pagina: la Content-Security-Policy (apps/public/_headers) ammette solo script del sito (test/hub/csp-pagine). */
function browserMancano(w){
  var m = [], d = w.document, s = d && d.createElement ? d.createElement('script') : null;
  if (!s || !('noModule' in s)) m.push('moduli');
  var at = !!(w.Array && w.Array.prototype && typeof w.Array.prototype.at === 'function');
  var aggiunte = w.descoAggiunte, atNativo = at && !(aggiunte && aggiunte.indexOf && aggiunte.indexOf('at') >= 0);
  /* Ogni browser con Array.prototype.at suo (Chromium 92, Firefox 90, Safari 15.4) capisce già ?. ?? ||= &&= (Chromium
     85, Firefox 79, Safari 14): senza il segno di browser-sintassi.js ma con at, quel file non è arrivato (rete) e la
     pagina non si ferma per questo. Un at messo da browser-aggiunte.js non dice niente della sintassi. */
  if (w.descoSintassi !== true && !atNativo) m.push('sintassi');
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
  var en = d.documentElement.lang === 'en';   /* le pagine in inglese (/en/) */
  app.innerHTML = '<div class="vecchio" role="alert" style="padding:12vh 1em 0"><div style="max-width:34em;margin:0 auto;'
    + 'padding:1.5em;font:1.25em/1.5 sans-serif;color:#1D2320;background:#FAF5EA;border-radius:.5em">'
    + '<h1 style="margin:0 0 .5em;font-size:1.6em">' + (en ? 'This browser is too old' : 'Browser troppo vecchio') + '</h1>'
    + (en ? (tv
      ? '<p>Desco doesn’t work with this TV’s browser. Update the TV’s software, or carry on playing on your phones: you can see the table there too.</p>'
      : '<p>Desco doesn’t work with this browser. Update it, or open Desco in a more recent one, such as Chrome, Firefox, Safari or Edge.</p>')
      : tv
      ? '<p>Desco non funziona con il browser di questa TV. Aggiorna il software della TV oppure continua a giocare dai telefoni: puoi vedere il tavolo anche lì.</p>'
      : '<p>Desco non funziona con questo browser. Aggiornalo oppure apri Desco con un browser più recente, come Chrome, Firefox, Safari o Edge.</p>')
    + '</div></div>';
})(window);
