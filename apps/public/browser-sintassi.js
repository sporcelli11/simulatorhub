/* Sintassi nuova che usa il resto di Tavolata: ?. ?? ||= &&= (build con target es2022, vite.config.js; Chromium 85).
   Un browser che non la capisce non fa girare questo file, e browser-vecchio.js lo vede (tavolataSintassi assente).
   File a parte, caricato prima di browser-vecchio.js: la Content-Security-Policy (apps/public/_headers) vieta eval e
   new Function, che prima servivano a questa prova. */
(function (w) { var a = {}; a ||= {}; a &&= a; w.tavolataSintassi = (a?.b ?? 1) === 1; })(window);
